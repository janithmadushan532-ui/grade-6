import Phaser from 'phaser';
import { BOSS_MAP } from '../data/bosses';
import { BossDefinition, BossId } from '../types';
import { AudioManager } from './AudioManager';
import { CameraSystem } from './CameraSystem';
import { ParticlePool } from './ParticlePool';
import { PerformanceMonitor } from './PerformanceMonitor';
import { PlayerController } from './PlayerController';
import { PowerUpManager } from './PowerUpManager';

interface PooledOrb {
  sprite: Phaser.Physics.Arcade.Image;
  life: number;
}

export class BossController {
  public def: BossDefinition;
  public sprite: Phaser.Physics.Arcade.Sprite;
  public hp: number;
  public maxHp: number;
  public phase = 1;
  public active = false;
  public defeated = false;

  private scene: Phaser.Scene;
  private camera: CameraSystem;
  private player: PlayerController;
  private powerUps: PowerUpManager;
  private particles: ParticlePool;
  private accentColorNum: number;
  private projectiles: Phaser.Physics.Arcade.Group;
  private orbPool: PooledOrb[] = [];
  private arenaMinX: number;
  private arenaMaxX: number;
  private hurtTimer = 0;
  private hurtVisualTimer = 0;
  private actionTimer = 1.6;
  private state: 'idle' | 'windup' | 'charge' | 'leap' = 'idle';
  private stateTimer = 0;
  private dir = -1;
  private groundShadow: Phaser.GameObjects.Image | null = null;
  private onBanner: (text: string) => void;
  private onBossDefeated: (bossId: BossId, dropX: number, dropY: number) => void;

  constructor(
    scene: Phaser.Scene,
    bossId: BossId,
    spawnX: number,
    spawnY: number,
    arenaMinX: number,
    arenaMaxX: number,
    camera: CameraSystem,
    player: PlayerController,
    powerUps: PowerUpManager,
    particles: ParticlePool,
    solidPlatforms: Phaser.Physics.Arcade.StaticGroup,
    onBanner: (text: string) => void,
    onBossDefeated: (bossId: BossId, dropX: number, dropY: number) => void
  ) {
    this.scene = scene;
    this.def = BOSS_MAP[bossId];
    this.accentColorNum = Phaser.Display.Color.HexStringToColor(this.def.accentColor).color;
    this.maxHp = this.def.maxHp;
    this.hp = this.maxHp;
    this.arenaMinX = arenaMinX;
    this.arenaMaxX = arenaMaxX;
    this.camera = camera;
    this.player = player;
    this.powerUps = powerUps;
    this.particles = particles;
    this.onBanner = onBanner;
    this.onBossDefeated = onBossDefeated;

    const key = `boss_${bossId}`;
    this.sprite = scene.physics.add.sprite(spawnX, spawnY, key, 0);
    this.sprite.setDepth(17);
    if (scene.textures.exists('fx_ground_shadow')) {
      this.groundShadow = scene.add
        .image(spawnX, spawnY + 66, 'fx_ground_shadow')
        .setDepth(13)
        .setScale(1.85, 1.15)
        .setAlpha(0.58)
        .setVisible(false);
    }
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setSize(96, 132);
    body.setOffset(42, 40);
    body.setCollideWorldBounds(true);

    this.projectiles = scene.physics.add.group({ allowGravity: false });
    scene.physics.add.collider(this.sprite, solidPlatforms);
    scene.physics.add.collider(this.projectiles, solidPlatforms, (projObj) => {
      this.deactivateOrb(projObj as Phaser.Physics.Arcade.Image);
    });

    // Player contact with boss
    scene.physics.add.overlap(player.sprite, this.sprite, () => {
      if (!this.active || this.defeated) return;
      if (this.powerUps.has('invincibility') || player.isDashing) {
        this.takeDamage(2);
        return;
      }
      const pBody = player.sprite.body as Phaser.Physics.Arcade.Body;
      const bBody = this.sprite.body as Phaser.Physics.Arcade.Body;
      if (pBody.velocity.y > 40 && pBody.bottom <= bBody.top + 32) {
        player.bounceFromStomp();
        this.takeDamage(2);
      } else {
        player.takeDamage(1, this.sprite.x);
      }
    });

    // Player attack hitbox vs boss
    scene.physics.add.overlap(player.attackHitbox, this.sprite, () => {
      if (!this.active || this.defeated || this.hurtTimer > 0) return;
      const dmg = player.hero.specialType === 'super_strength' ? 3 : 2;
      this.takeDamage(dmg);
    });

    // Boss projectiles vs player
    scene.physics.add.overlap(player.sprite, this.projectiles, (_p, projObj) => {
      const proj = projObj as Phaser.Physics.Arcade.Image;
      if (!proj.active) return;
      const px = proj.x;
      this.deactivateOrb(proj);
      player.takeDamage(1, px);
    });

    this.sprite.play(`${key}_idle`);
  }

  private deactivateOrb(orb: Phaser.Physics.Arcade.Image): void {
    orb.setActive(false).setVisible(false);
    const body = orb.body as Phaser.Physics.Arcade.Body | null;
    if (body) {
      body.stop();
      body.enable = false;
    }
    const slot = orb.getData('slot') as PooledOrb | undefined;
    if (slot) slot.life = 0;
  }

  public startEncounter(): void {
    if (this.active || this.defeated) return;
    this.active = true;
    AudioManager.playMusic('boss');
    this.onBanner(`${this.def.name} — ${this.def.title}`);
    this.camera.panTo(this.sprite.x, this.sprite.y - 40, 1350);
  }

  public takeDamage(amount: number): void {
    if (!this.active || this.defeated || this.hurtTimer > 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.hurtTimer = 0.35;
    AudioManager.playEnemyHit();
    this.camera.triggerShake(0.42);
    this.camera.triggerHitstop(40);

    const key = `boss_${this.def.id}`;
    this.sprite.play(`${key}_hurt`);
    this.sprite.setTint(0xffffff);

    // Phase checks
    const ratio = this.hp / this.maxHp;
    if (ratio <= 0.35 && this.phase < 3) {
      this.phase = 3;
      this.onBanner(`${this.def.name} enters Final Fury!`);
    } else if (ratio <= 0.70 && this.phase < 2) {
      this.phase = 2;
      this.onBanner(`${this.def.name} Unleashes Phase 2!`);
    }

    if (this.hp <= 0) {
      this.defeated = true;
      this.active = false;
      this.hurtVisualTimer = 0;
      if (this.groundShadow) {
        this.groundShadow.destroy();
        this.groundShadow = null;
      }
      this.projectiles.clear(true, true);
      AudioManager.playVictory();
      this.camera.triggerShake(0.8);

      // Dramatic cartoon defeat burst (pooled)
      this.particles.burstRadial(this.sprite.x, this.sprite.y, 0xfde047, 16, 140, 250, 0.6, 0.9, 0.15, 25);

      const dropX = this.sprite.x;
      const dropY = this.sprite.y + 40;
      this.scene.tweens.add({
        targets: this.sprite,
        alpha: 0,
        scaleX: 1.4,
        scaleY: 0.3,
        duration: 500,
        onComplete: () => {
          this.sprite.destroy();
          this.onBossDefeated(this.def.id, dropX, dropY);
        },
      });
    } else {
      this.hurtVisualTimer = 0.26;
    }
  }

  private fireOrb(vx: number, vy: number, scale = 1.25): void {
    const ox = this.sprite.x + this.dir * 32;
    const oy = this.sprite.y - 12;
    let slot = this.orbPool.find((o) => !o.sprite.active);
    let orb: Phaser.Physics.Arcade.Image;
    if (slot) {
      orb = slot.sprite;
      orb.setPosition(ox, oy).setActive(true).setVisible(true);
      slot.life = 3.2;
    } else {
      orb = this.projectiles.create(ox, oy, 'particle_soft') as Phaser.Physics.Arcade.Image;
      slot = { sprite: orb, life: 3.2 };
      orb.setData('slot', slot);
      this.orbPool.push(slot);
    }
    orb.setTint(this.accentColorNum).setScale(scale).setDepth(18);
    const body = orb.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.setCircle(11, 1, 1);
    body.setVelocity(vx, vy);
  }

  public update(dt: number): void {
    for (let i = 0; i < this.orbPool.length; i++) {
      const slot = this.orbPool[i];
      if (!slot.sprite.active) continue;
      slot.life -= dt;
      if (slot.life <= 0) {
        this.deactivateOrb(slot.sprite);
      }
    }
    if (!this.active || this.defeated || !this.sprite.active) return;

    if (this.hurtTimer > 0) this.hurtTimer -= dt;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const key = `boss_${this.def.id}`;

    if (this.hurtVisualTimer > 0) {
      this.hurtVisualTimer -= dt;
      if (this.hurtVisualTimer <= 0) {
        this.sprite.clearTint();
        this.sprite.play(this.phase === 3 ? `${key}_rage` : `${key}_idle`);
      }
    }

    if (this.groundShadow) {
      if (PerformanceMonitor.shouldShowContactShadows()) {
        const groundY = 720;
        const heightAbove = Math.max(0, groundY - body.bottom);
        const factor = 1 - Math.min(1, heightAbove / 260);
        this.groundShadow
          .setVisible(true)
          .setPosition(this.sprite.x, Math.min(groundY, body.bottom) - 2)
          .setScale(1.85 * (0.68 + 0.32 * factor), 1.15 * (0.68 + 0.32 * factor))
          .setAlpha(0.18 + 0.42 * factor);
      } else if (this.groundShadow.visible) {
        this.groundShadow.setVisible(false);
      }
    }

    // Clamp inside arena
    if (this.sprite.x < this.arenaMinX) {
      this.sprite.x = this.arenaMinX;
      body.setVelocityX(Math.abs(body.velocity.x));
    } else if (this.sprite.x > this.arenaMaxX) {
      this.sprite.x = this.arenaMaxX;
      body.setVelocityX(-Math.abs(body.velocity.x));
    }

    const px = this.player.sprite.x;
    const py = this.player.sprite.y;
    const paceMult = this.phase === 3 ? 0.56 : this.phase === 2 ? 0.76 : 1.0;

    if (this.state === 'idle') {
      this.dir = px >= this.sprite.x ? 1 : -1;
      this.sprite.setFlipX(this.dir < 0);
      body.setVelocityX(this.dir * (112 + this.phase * 32));

      this.actionTimer -= dt;
      if (this.actionTimer <= 0) {
        this.state = 'windup';
        this.stateTimer = 0.52 * paceMult;
        body.setVelocityX(0);
        this.sprite.play(`${key}_attack`);
        // Telegraph tint pulse
        this.sprite.setTint(0xfde047);
      }
    } else if (this.state === 'windup') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.sprite.clearTint();
        const roll = Math.random();
        if (roll < 0.34) {
          // Charge attack
          this.state = 'charge';
          this.stateTimer = 0.92;
          this.dir = px >= this.sprite.x ? 1 : -1;
          this.sprite.setFlipX(this.dir < 0);
          body.setVelocityX(this.dir * (340 + this.phase * 60));
        } else if (roll < 0.68) {
          // Aimed projectile fan volley
          const baseAng = Math.atan2(py - this.sprite.y, px - this.sprite.x);
          const count = this.phase + 2;
          for (let i = 0; i < count; i++) {
            const offset = (i - (count - 1) / 2) * 0.22;
            const spd = 265 + this.phase * 40;
            this.fireOrb(Math.cos(baseAng + offset) * spd, Math.sin(baseAng + offset) * spd);
          }
          AudioManager.playAttack();
          this.state = 'idle';
          this.actionTimer = 1.5 * paceMult;
          this.sprite.play(this.phase === 3 ? `${key}_rage` : `${key}_idle`);
        } else if (this.phase >= 2 && roll < 0.84) {
          // Radial burst arc
          const count = this.phase === 3 ? 7 : 5;
          for (let i = 0; i < count; i++) {
            const ang = -Math.PI + (i / (count - 1)) * Math.PI;
            const spd = 230 + this.phase * 30;
            this.fireOrb(Math.cos(ang) * spd, Math.sin(ang) * spd, 1.1);
          }
          AudioManager.playAttack();
          this.state = 'idle';
          this.actionTimer = 1.45 * paceMult;
          this.sprite.play(this.phase === 3 ? `${key}_rage` : `${key}_idle`);
        } else {
          // Leap slam shockwave
          this.state = 'leap';
          this.stateTimer = 1.2;
          body.setVelocity(this.dir * 235, -580);
        }
      }
    } else if (this.state === 'charge') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0 || this.sprite.x <= this.arenaMinX + 4 || this.sprite.x >= this.arenaMaxX - 4) {
        this.state = 'idle';
        this.actionTimer = 1.35 * paceMult;
        this.sprite.play(this.phase === 3 ? `${key}_rage` : `${key}_idle`);
      }
    } else if (this.state === 'leap') {
      this.stateTimer -= dt;
      if (body.blocked.down && this.stateTimer < 0.9) {
        AudioManager.playSmash();
        this.camera.triggerShake(0.55);
        this.fireOrb(-270, 0, 1.05);
        this.fireOrb(270, 0, 1.05);
        if (this.phase >= 2) {
          this.fireOrb(-200, -160, 0.95);
          this.fireOrb(200, -160, 0.95);
        }
        this.state = 'idle';
        this.actionTimer = 1.45 * paceMult;
        this.sprite.play(this.phase === 3 ? `${key}_rage` : `${key}_idle`);
      }
    }
  }

  public destroy(): void {
    if (this.groundShadow && this.groundShadow.scene) {
      this.groundShadow.destroy();
      this.groundShadow = null;
    }
    this.orbPool = [];
  }
}
