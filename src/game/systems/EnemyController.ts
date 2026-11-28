import Phaser from 'phaser';
import { ENEMY_MAP } from '../data/enemies';
import { EnemyDefinition, EnemyId } from '../types';
import { AudioManager } from './AudioManager';
import { CameraSystem } from './CameraSystem';
import { ParticlePool } from './ParticlePool';
import { PlayerController } from './PlayerController';
import { PowerUpManager } from './PowerUpManager';
import { SaveManager } from './SaveManager';

interface ActiveEnemy {
  sprite: Phaser.Physics.Arcade.Sprite;
  def: EnemyDefinition;
  texKey: string;
  eyeColorNum: number;
  hp: number;
  maxHp: number;
  lastRenderedHp: number;
  difficultyTier: 1 | 2 | 3;
  speedMult: number;
  hpBar: Phaser.GameObjects.Graphics;
  hpBarOffsetY: number;
  originX: number;
  originY: number;
  patrolRange: number;
  dir: number;
  aiTimer: number;
  hurtTimer: number;
  alive: boolean;
  dropped: boolean;
  awake: boolean;
}

interface PooledProjectile {
  sprite: Phaser.Physics.Arcade.Image;
  life: number;
}

export class EnemyController {
  private scene: Phaser.Scene;
  private camera: CameraSystem;
  private player: PlayerController;
  private powerUps: PowerUpManager;
  private particles: ParticlePool;
  public enemiesGroup: Phaser.Physics.Arcade.Group;
  public projectilesGroup: Phaser.Physics.Arcade.Group;
  private list: ActiveEnemy[] = [];
  private projectilePool: PooledProjectile[] = [];
  public defeatedCount = 0;

  constructor(
    scene: Phaser.Scene,
    camera: CameraSystem,
    player: PlayerController,
    powerUps: PowerUpManager,
    particles: ParticlePool,
    solidPlatforms: Phaser.Physics.Arcade.StaticGroup,
    onewayPlatforms?: Phaser.Physics.Arcade.StaticGroup
  ) {
    this.scene = scene;
    this.camera = camera;
    this.player = player;
    this.powerUps = powerUps;
    this.particles = particles;
    this.enemiesGroup = scene.physics.add.group({ allowGravity: true });
    this.projectilesGroup = scene.physics.add.group({ allowGravity: false });

    scene.physics.add.collider(this.enemiesGroup, solidPlatforms);
    if (onewayPlatforms) {
      scene.physics.add.collider(
        this.enemiesGroup,
        onewayPlatforms,
        undefined,
        (enemyObj, platObj) => {
          const eBody = (enemyObj as Phaser.Physics.Arcade.Sprite).body as Phaser.Physics.Arcade.Body;
          const pBody = (platObj as Phaser.Physics.Arcade.Image).body as Phaser.Physics.Arcade.StaticBody;
          if (!eBody || !pBody) return false;
          const prevBottom = eBody.prev.y + eBody.height;
          return eBody.velocity.y >= 0 && prevBottom <= pBody.top + 16;
        }
      );
    }
    scene.physics.add.collider(this.projectilesGroup, solidPlatforms, (projObj) => {
      this.deactivateProjectile(projObj as Phaser.Physics.Arcade.Image);
    });

    // Player contact with enemy (stomp vs hurt vs invincibility)
    scene.physics.add.overlap(player.sprite, this.enemiesGroup, (_p, eObj) => {
      const eSprite = eObj as Phaser.Physics.Arcade.Sprite;
      const entry = this.list.find((x) => x.sprite === eSprite);
      if (!entry || !entry.alive) return;

      SaveManager.recordEnemyDiscovery(entry.def.id);

      if (this.powerUps.has('invincibility') || player.isDashing) {
        this.damageEnemy(entry, 3);
        return;
      }

      const pBody = player.sprite.body as Phaser.Physics.Arcade.Body;
      const eBody = eSprite.body as Phaser.Physics.Arcade.Body;
      const isStomp = pBody.velocity.y > 40 && pBody.bottom <= eBody.top + 22;

      if (isStomp && entry.def.ai !== 'turret_spit') {
        player.bounceFromStomp();
        this.damageEnemy(entry, 2);
      } else {
        player.takeDamage(entry.def.damage, eSprite.x);
      }
    });

    // Player weapon / dash hitbox vs enemy
    scene.physics.add.overlap(player.attackHitbox, this.enemiesGroup, (_z, eObj) => {
      const eSprite = eObj as Phaser.Physics.Arcade.Sprite;
      const entry = this.list.find((x) => x.sprite === eSprite);
      if (!entry || !entry.alive || entry.hurtTimer > 0) return;
      let dmg = player.hero.specialType === 'super_strength' ? 3 : 2;
      if (entry.def.ai === 'shield_guard' && !player.isDashing) {
        const playerInFront =
          (entry.dir > 0 && player.sprite.x > eSprite.x) ||
          (entry.dir < 0 && player.sprite.x < eSprite.x);
        if (playerInFront) {
          dmg = Math.max(1, Math.floor(dmg * 0.5));
        }
      }
      this.damageEnemy(entry, dmg);
    });

    // Enemy projectiles vs player
    scene.physics.add.overlap(player.sprite, this.projectilesGroup, (_p, projObj) => {
      const proj = projObj as Phaser.Physics.Arcade.Image;
      if (!proj.active) return;
      const px = proj.x;
      this.deactivateProjectile(proj);
      player.takeDamage(1, px);
    });
  }

  private deactivateProjectile(proj: Phaser.Physics.Arcade.Image): void {
    proj.setActive(false).setVisible(false);
    const body = proj.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.stop();
      body.enable = false;
    }
    const slot = this.projectilePool.find((x) => x.sprite === proj);
    if (slot) slot.life = 0;
  }

  public spawn(
    x: number,
    y: number,
    enemyId: EnemyId,
    patrolRange = 120,
    difficultyTier: 1 | 2 | 3 = 1
  ): void {
    const def = ENEMY_MAP[enemyId];
    if (!def) return;
    const hdKey = `hd_enemy_${enemyId}`;
    const isHd = this.scene.textures.exists(hdKey);
    const key = isHd ? hdKey : `enemy_${enemyId}`;
    const spawnY = isHd && def.ai !== 'fly_swoop' && def.ai !== 'ceiling_drop' ? y - 14 : y;
    const sprite = this.enemiesGroup.create(x, spawnY, key, 0) as Phaser.Physics.Arcade.Sprite;
    sprite.setDepth(15);
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setSize(def.size.w, def.size.h);
    if (isHd) {
      body.setOffset((128 - def.size.w) / 2, 122 - def.size.h);
    } else {
      body.setOffset((112 - def.size.w) / 2, 100 - def.size.h);
    }

    if (def.ai === 'fly_swoop' || def.ai === 'ceiling_drop') {
      body.setAllowGravity(false);
    }

    sprite.play(`${key}_move`);

    const maxHp = def.hp + (difficultyTier - 1);
    const speedMult = 1 + (difficultyTier - 1) * 0.12;
    const hpBar = this.scene.add.graphics().setDepth(19).setVisible(false);
    const eyeColorNum = Phaser.Display.Color.HexStringToColor(def.eyeColor).color;

    this.list.push({
      sprite,
      def,
      texKey: key,
      eyeColorNum,
      hp: maxHp,
      maxHp,
      lastRenderedHp: maxHp,
      difficultyTier,
      speedMult,
      hpBar,
      hpBarOffsetY: def.size.h * 0.72 + 12,
      originX: x,
      originY: spawnY,
      patrolRange,
      dir: 1,
      aiTimer: Math.random() * 2,
      hurtTimer: 0,
      alive: true,
      dropped: false,
      awake: true,
    });
  }

  private redrawHpBar(e: ActiveEnemy): void {
    e.lastRenderedHp = e.hp;
    if (e.hp >= e.maxHp || e.hp <= 0) {
      e.hpBar.setVisible(false);
      return;
    }
    const bw = 38;
    e.hpBar.clear();
    e.hpBar.fillStyle(0x090d0b, 0.8);
    e.hpBar.fillRoundedRect(-bw / 2 - 1, -1, bw + 2, 7, 2);
    e.hpBar.fillStyle(0xef4444, 1);
    e.hpBar.fillRect(-bw / 2, 0, bw * Math.max(0, e.hp / e.maxHp), 5);
    e.hpBar.setVisible(true);
  }

  public damageNear(cx: number, cy: number, radius: number, dmg: number): void {
    const rSq = radius * radius;
    for (let i = 0; i < this.list.length; i++) {
      const e = this.list[i];
      if (!e.alive) continue;
      const dx = cx - e.sprite.x;
      const dy = cy - e.sprite.y;
      if (dx * dx + dy * dy <= rSq) {
        this.damageEnemy(e, dmg);
      }
    }
  }

  private damageEnemy(entry: ActiveEnemy, dmg: number): void {
    if (!entry.alive || entry.hurtTimer > 0) return;
    entry.hp -= dmg;
    entry.hurtTimer = 0.25;
    SaveManager.recordEnemyDiscovery(entry.def.id);

    const key = entry.texKey;
    entry.sprite.play(`${key}_hurt`);
    entry.sprite.setTint(0xffcccc);

    const body = entry.sprite.body as Phaser.Physics.Arcade.Body;
    const pushDir = entry.sprite.x < this.player.sprite.x ? -1 : 1;
    body.setVelocityX(pushDir * 140);

    if (entry.hp <= 0) {
      entry.alive = false;
      entry.hpBar.destroy();
      this.defeatedCount++;
      AudioManager.playEnemyDefeat();
      this.camera.triggerHitstop(32);

      this.particles.burstRadial(entry.sprite.x, entry.sprite.y, 0xfef08a, 8, 95, 175, 0.32, 0.55, 0.15, 22);

      this.scene.tweens.add({
        targets: entry.sprite,
        scaleX: 1.4,
        scaleY: 0.2,
        alpha: 0,
        duration: 200,
        onComplete: () => entry.sprite.destroy(),
      });
    } else {
      this.redrawHpBar(entry);
      AudioManager.playEnemyHit();
      this.scene.time.delayedCall(200, () => {
        if (entry.alive && entry.sprite.active) {
          entry.sprite.clearTint();
          entry.sprite.play(`${key}_move`);
        }
      });
    }
  }

  private fireSpore(x: number, y: number, vx: number, vy: number, colorNum: number): void {
    let slot = this.projectilePool.find((p) => !p.sprite.active);
    let p: Phaser.Physics.Arcade.Image;
    if (slot) {
      p = slot.sprite;
      p.setPosition(x, y).setActive(true).setVisible(true);
      slot.life = 2.6;
    } else {
      p = this.projectilesGroup.create(x, y, 'particle_soft') as Phaser.Physics.Arcade.Image;
      slot = { sprite: p, life: 2.6 };
      this.projectilePool.push(slot);
    }
    p.setTint(colorNum).setScale(0.95).setDepth(16);
    const b = p.body as Phaser.Physics.Arcade.Body;
    b.enable = true;
    b.setCircle(10, 2, 2);
    b.setVelocity(vx, vy);
  }

  public update(dt: number): void {
    // Update pooled projectiles lifespan
    for (let i = 0; i < this.projectilePool.length; i++) {
      const slot = this.projectilePool[i];
      if (!slot.sprite.active) continue;
      slot.life -= dt;
      if (slot.life <= 0) {
        this.deactivateProjectile(slot.sprite);
      }
    }

    const px = this.player.sprite.x;
    const py = this.player.sprite.y;
    const worldView = this.scene.cameras.main.worldView;
    const activeLeft = worldView.x - 380;
    const activeRight = worldView.x + worldView.width + 380;

    for (let i = 0; i < this.list.length; i++) {
      const e = this.list[i];
      if (!e.alive || !e.sprite.active) continue;

      const body = e.sprite.body as Phaser.Physics.Arcade.Body;
      const inActiveWindow = e.sprite.x >= activeLeft && e.sprite.x <= activeRight;

      if (!inActiveWindow) {
        if (e.awake) {
          e.awake = false;
          body.setVelocity(0, 0);
          body.enable = false;
          e.sprite.setVisible(false);
          e.hpBar.setVisible(false);
        }
        continue;
      }

      if (!e.awake) {
        e.awake = true;
        body.enable = true;
        e.sprite.setVisible(true);
        if (e.hp < e.maxHp) e.hpBar.setVisible(true);
      }

      if (e.hp < e.maxHp) {
        if (e.lastRenderedHp !== e.hp) {
          this.redrawHpBar(e);
        }
        e.hpBar.setPosition(e.sprite.x, e.sprite.y - e.hpBarOffsetY);
      }

      if (e.hurtTimer > 0) {
        e.hurtTimer -= dt;
        continue;
      }

      e.aiTimer += dt;
      const distX = px - e.sprite.x;
      const distY = py - e.sprite.y;
      const distSq = distX * distX + distY * distY;
      const key = e.texKey;
      const spd = e.def.speed * e.speedMult;

      switch (e.def.ai) {
        case 'patrol': {
          if (e.sprite.x > e.originX + e.patrolRange || body.blocked.right) e.dir = -1;
          if (e.sprite.x < e.originX - e.patrolRange || body.blocked.left) e.dir = 1;
          body.setVelocityX(e.dir * spd);
          break;
        }
        case 'fly_swoop': {
          if (e.sprite.x > e.originX + e.patrolRange) e.dir = -1;
          if (e.sprite.x < e.originX - e.patrolRange) e.dir = 1;
          body.setVelocityX(e.dir * spd);
          const swoopY = e.originY + Math.sin(e.aiTimer * 3.1) * 42 + (distSq < 67600 ? 34 : 0);
          body.setVelocityY((swoopY - e.sprite.y) * 4.4);
          break;
        }
        case 'turret_spit': {
          body.setVelocityX(0);
          e.dir = distX >= 0 ? 1 : -1;
          const fireCd = e.difficultyTier >= 3 ? 1.7 : 1.95;
          if (distSq < 211600 && e.aiTimer >= fireCd) {
            e.aiTimer = 0;
            e.sprite.play(`${key}_attack`);
            const angle = Math.atan2(distY, distX);
            if (e.difficultyTier >= 2) {
              this.fireSpore(e.sprite.x + e.dir * 18, e.sprite.y - 6, Math.cos(angle - 0.18) * 265, Math.sin(angle - 0.18) * 265, e.eyeColorNum);
              this.fireSpore(e.sprite.x + e.dir * 18, e.sprite.y - 6, Math.cos(angle + 0.18) * 265, Math.sin(angle + 0.18) * 265, e.eyeColorNum);
              if (e.difficultyTier === 3) {
                this.fireSpore(e.sprite.x + e.dir * 18, e.sprite.y - 6, Math.cos(angle) * 265, Math.sin(angle) * 265, e.eyeColorNum);
              }
            } else {
              this.fireSpore(e.sprite.x + e.dir * 18, e.sprite.y - 6, Math.cos(angle) * 265, Math.sin(angle) * 265, e.eyeColorNum);
            }
            this.scene.time.delayedCall(260, () => {
              if (e.alive && e.sprite.active) e.sprite.play(`${key}_move`);
            });
          }
          break;
        }
        case 'armored_charge': {
          const seesPlayer = distSq < 122500 && Math.abs(distY) < 105;
          if (seesPlayer) {
            e.dir = distX >= 0 ? 1 : -1;
            body.setVelocityX(e.dir * spd * 1.6);
          } else {
            if (e.sprite.x > e.originX + e.patrolRange || body.blocked.right) e.dir = -1;
            if (e.sprite.x < e.originX - e.patrolRange || body.blocked.left) e.dir = 1;
            body.setVelocityX(e.dir * spd * 0.7);
          }
          break;
        }
        case 'ceiling_drop': {
          if (!e.dropped) {
            if (Math.abs(distX) < 130 && distY > 0 && distY < 350) {
              e.dropped = true;
              body.setAllowGravity(true);
            } else {
              body.setVelocity(0, 0);
            }
          } else {
            if (e.sprite.x > e.originX + e.patrolRange || body.blocked.right) e.dir = -1;
            if (e.sprite.x < e.originX - e.patrolRange || body.blocked.left) e.dir = 1;
            body.setVelocityX(e.dir * spd);
          }
          break;
        }
        case 'leap_chase': {
          if (distSq < 129600) {
            e.dir = distX >= 0 ? 1 : -1;
            body.setVelocityX(e.dir * spd);
            if (body.blocked.down && e.aiTimer > 1.2) {
              e.aiTimer = 0;
              body.setVelocityY(-455);
            }
          } else {
            if (e.sprite.x > e.originX + e.patrolRange) e.dir = -1;
            if (e.sprite.x < e.originX - e.patrolRange) e.dir = 1;
            body.setVelocityX(e.dir * spd * 0.55);
          }
          break;
        }
        case 'shield_guard': {
          if (distSq < 78400) e.dir = distX >= 0 ? 1 : -1;
          else if (e.sprite.x > e.originX + e.patrolRange || body.blocked.right) e.dir = -1;
          else if (e.sprite.x < e.originX - e.patrolRange || body.blocked.left) e.dir = 1;
          body.setVelocityX(e.dir * spd);
          break;
        }
        case 'teleport_ambush': {
          if (distSq < 160000 && e.aiTimer > 2.35) {
            e.aiTimer = 0;
            const targetX = Phaser.Math.Clamp(
              px + (px > e.sprite.x ? -105 : 105),
              e.originX - 260,
              e.originX + 260
            );
            e.sprite.setTint(0xc084fc).setAlpha(0.3);
            this.scene.tweens.add({
              targets: e.sprite,
              x: targetX,
              alpha: 1,
              duration: 220,
              onComplete: () => {
                if (!e.alive || !e.sprite.active) return;
                e.sprite.clearTint();
                if (e.difficultyTier >= 2) {
                  const ang = Math.atan2(this.player.sprite.y - e.sprite.y, this.player.sprite.x - e.sprite.x);
                  this.fireSpore(
                    e.sprite.x,
                    e.sprite.y - 6,
                    Math.cos(ang) * 240,
                    Math.sin(ang) * 240,
                    e.eyeColorNum
                  );
                }
              },
            });
          } else {
            e.dir = distX >= 0 ? 1 : -1;
            body.setVelocityX(e.dir * spd * 0.78);
          }
          break;
        }
      }

      e.sprite.setFlipX(e.dir < 0);
    }
  }
}
