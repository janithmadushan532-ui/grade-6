import Phaser from 'phaser';
import { HERO_MAP } from '../data/characters';
import { HeroDefinition, HeroId } from '../types';
import { AudioManager } from './AudioManager';
import { CameraSystem } from './CameraSystem';
import { GameBridge } from './InputBridge';
import { ParticlePool } from './ParticlePool';
import { PerformanceMonitor } from './PerformanceMonitor';
import { PhysicsManager } from './PhysicsManager';
import { PowerUpManager } from './PowerUpManager';
import { SaveManager } from './SaveManager';

export interface RopeAnchor {
  x: number;
  y: number;
  length: number;
  angle: number;
  angVel: number;
  sprite: Phaser.GameObjects.Image;
}

export class PlayerController {
  public sprite: Phaser.Physics.Arcade.Sprite;
  public hero: HeroDefinition;
  public hp: number;
  public maxHp: number;
  public facingRight = true;
  public attackHitbox: Phaser.GameObjects.Zone;
  public isAttacking = false;
  public isDashing = false;
  public isGroundSmashing = false;

  private scene: Phaser.Scene;
  private camera: CameraSystem;
  private powerUps: PowerUpManager;
  private particles: ParticlePool;
  private physicsMgr: PhysicsManager | null;
  private groundShadow: Phaser.GameObjects.Image | null = null;
  private accentColorNum: number;
  private equippedAura: string | null = null;
  private unsubSave: (() => void) | null = null;

  private cursors: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA: Phaser.Input.Keyboard.Key;
  private keyD: Phaser.Input.Keyboard.Key;
  private keyW: Phaser.Input.Keyboard.Key;
  private keyS: Phaser.Input.Keyboard.Key;
  private keySpace: Phaser.Input.Keyboard.Key;
  private keyShift: Phaser.Input.Keyboard.Key;
  private keyJ: Phaser.Input.Keyboard.Key;
  private keyK: Phaser.Input.Keyboard.Key;

  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private minJumpHoldTimer = 0;
  private airJumpsRemaining = 1;
  private wasOnGround = false;
  private landTimer = 0;
  private invulnTimer = 0;
  private dashTimer = 0;
  private specialCooldown = 0;
  private readonly specialMaxCooldown = 2.4;
  private attackTimer = 0;
  private standingOnIce = false;
  private inWindUpdraft = false;
  private sandstormPush = 0;
  private runDustTimer = 0;

  private attachedRope: RopeAnchor | null = null;
  private ropeCooldown = 0;

  private checkpointX: number;
  private checkpointGroundY: number;

  private currentAnim = '';
  private texPrefix: string;
  private isHdSprite: boolean;
  private trailTimer = 0;
  private onGroundSmashImpact?: (x: number, y: number, radius: number) => void;
  private onDead: () => void;

  constructor(
    scene: Phaser.Scene,
    heroId: HeroId,
    spawnX: number,
    spawnY: number,
    camera: CameraSystem,
    powerUps: PowerUpManager,
    particles: ParticlePool,
    onDead: () => void,
    onGroundSmashImpact?: (x: number, y: number, radius: number) => void,
    physicsMgr?: PhysicsManager
  ) {
    this.scene = scene;
    this.hero = HERO_MAP[heroId];
    this.camera = camera;
    this.powerUps = powerUps;
    this.particles = particles;
    this.physicsMgr = physicsMgr ?? null;
    this.accentColorNum = Phaser.Display.Color.HexStringToColor(this.hero.accentColor).color;
    this.onDead = onDead;
    this.onGroundSmashImpact = onGroundSmashImpact;
    this.checkpointX = spawnX;
    this.checkpointGroundY = spawnY + 48;

    const saveRo = SaveManager.getReadOnlyData();
    this.equippedAura = saveRo.equippedAura;
    this.unsubSave = SaveManager.subscribe((s) => {
      this.equippedAura = s.equippedAura;
    });

    this.maxHp = 4 + this.hero.maxHealthBonus + SaveManager.getBonusMaxHearts();
    this.hp = this.maxHp;

    const hdKey = `hd_hero_${heroId}`;
    this.isHdSprite = scene.textures.exists(hdKey);
    this.texPrefix = this.isHdSprite ? hdKey : `hero_${heroId}`;
    this.sprite = scene.physics.add.sprite(spawnX, spawnY, this.texPrefix, 0);
    this.sprite.setDepth(20);
    if (scene.textures.exists('fx_ground_shadow')) {
      this.groundShadow = scene.add
        .image(spawnX, spawnY + 60, 'fx_ground_shadow')
        .setDepth(13)
        .setAlpha(0.7);
    }
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    if (this.isHdSprite) {
      // 144x144 illustrated frame has boots bottom-aligned at y = 138
      body.setSize(40, 86);
      body.setOffset(52, 52);
    } else {
      body.setSize(38, 76);
      body.setOffset(45, 36);
    }
    body.setMaxVelocity(600, 920);
    body.setCollideWorldBounds(true);

    this.attackHitbox = scene.add.zone(spawnX, spawnY, 68, 60);
    scene.physics.add.existing(this.attackHitbox, false);
    const atkBody = this.attackHitbox.body as Phaser.Physics.Arcade.Body;
    atkBody.setAllowGravity(false);
    atkBody.enable = false;

    const kb = scene.input.keyboard!;
    this.cursors = kb.createCursorKeys();
    this.keyA = kb.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD = kb.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keyW = kb.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keyS = kb.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.keySpace = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.keyShift = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.keyJ = kb.addKey(Phaser.Input.Keyboard.KeyCodes.J);
    this.keyK = kb.addKey(Phaser.Input.Keyboard.KeyCodes.K);

    window.addEventListener('blur', this.handleWindowBlur);

    const charm = saveRo.equippedCharm;
    if (charm === 'charm_magnet') this.powerUps.activate('gem_magnet', true);
    else if (charm === 'charm_shield') this.powerUps.activate('magic_shield', true);
    else if (charm === 'charm_speed') this.powerUps.activate('speed_boost', true);
  }

  public resetInputs(): void {
    this.handleWindowBlur();
  }

  private handleWindowBlur = (): void => {
    GameBridge.clearAllTouch();
    this.cursors.left.reset();
    this.cursors.right.reset();
    this.cursors.up.reset();
    this.cursors.down.reset();
    this.keyA.reset();
    this.keyD.reset();
    this.keyW.reset();
    this.keyS.reset();
    this.keySpace.reset();
    this.keyShift.reset();
    this.keyJ.reset();
    this.keyK.reset();
  };

  public setCheckpoint(x: number, groundTopY: number): void {
    this.checkpointX = x;
    this.checkpointGroundY = groundTopY;
  }

  public notifyStandingOnIce(): void {
    this.standingOnIce = true;
  }

  public notifyInWindUpdraft(): void {
    this.inWindUpdraft = true;
  }

  public setSandstormPush(pxPerSec: number): void {
    this.sandstormPush = pxPerSec;
  }

  public tryAttachRope(rope: RopeAnchor): void {
    if (this.attachedRope || this.ropeCooldown > 0 || this.minJumpHoldTimer > 0) return;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    if (body.blocked.down || body.velocity.y < -85) return;
    this.attachedRope = rope;
    rope.angVel = (body.velocity.x / rope.length) * 1.1;
    body.setAllowGravity(false);
    body.setVelocity(0, 0);
  }

  public heal(amount = 1): void {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  public bounceFromStomp(): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocityY(-480);
    this.airJumpsRemaining = this.hero.specialType === 'double_jump' ? 2 : 1;
    this.spawnBurst(0xfef08a, 8);
  }

  public takeDamage(amount = 1, knockFromX?: number): void {
    if (this.invulnTimer > 0 || this.isDashing || this.powerUps.has('invincibility')) return;

    if (this.powerUps.consumeShieldHit()) {
      this.invulnTimer = 1.0;
      AudioManager.playPowerUp();
      this.spawnBurst(0xc084fc, 12);
      this.camera.triggerShake(0.3);
      return;
    }

    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 1.25;
    this.attachedRope = null;
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(true);

    if (knockFromX !== undefined) {
      const dir = this.sprite.x < knockFromX ? -1 : 1;
      body.setVelocity(dir * 260, -340);
    } else {
      body.setVelocity(0, -240);
    }

    AudioManager.playHurt();
    this.camera.triggerShake(0.55);
    this.camera.triggerHitstop(55);
    this.playAnim('hurt');
    this.spawnBurst(0xef4444, 10);

    if (this.hp <= 0) {
      this.onDead();
    }
  }

  public respawnAtCheckpoint(): void {
    if (this.hp <= 0) return;
    this.attachedRope = null;
    this.isDashing = false;
    this.isGroundSmashing = false;
    this.dashTimer = 0;
    this.attackTimer = 0;
    this.isAttacking = false;
    this.airJumpsRemaining = this.hero.specialType === 'double_jump' ? 2 : 1;

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(true);
    // Position sprite cleanly above checkpoint surface so boots rest on solid ground without clipping
    const safeOffset = this.isHdSprite ? 72 : 56;
    body.reset(this.checkpointX, this.checkpointGroundY - safeOffset);
    this.invulnTimer = 1.65;
    this.spawnBurst(0x34d399, 10);
  }

  public getSpecialCooldownPct(): number {
    return Math.max(0, Math.min(1, this.specialCooldown / this.specialMaxCooldown));
  }

  private playAnim(state: string): void {
    const key = `${this.texPrefix}_${state}`;
    if (this.currentAnim !== key && this.scene.anims.exists(key)) {
      this.currentAnim = key;
      this.sprite.play(key, true);
    }
  }

  private spawnBurst(colorNum: number, count = 8): void {
    this.particles.burstRadial(this.sprite.x, this.sprite.y + 8, colorNum, count, 45, 130, 0.36, 0.55, 0.1, 25);
  }

  public triggerVictoryPose(): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    this.playAnim('victory');
  }

  public update(dt: number): void {
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const touchJust = GameBridge.consumeJustPressed();

    // Cooldowns & timers
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      this.sprite.setAlpha(Math.sin(this.invulnTimer * 28) > 0 ? 0.45 : 1);
    } else {
      this.sprite.setAlpha(1);
    }
    if (this.ropeCooldown > 0) this.ropeCooldown -= dt;
    if (this.specialCooldown > 0) this.specialCooldown = Math.max(0, this.specialCooldown - dt);
    if (this.landTimer > 0) this.landTimer -= dt;
    if (this.minJumpHoldTimer > 0) this.minJumpHoldTimer = Math.max(0, this.minJumpHoldTimer - dt);

    // Input aggregation (Keyboard + Virtual Joystick & Touch Buttons)
    const kbLeft = this.cursors.left.isDown || this.keyA.isDown;
    const kbRight = this.cursors.right.isDown || this.keyD.isDown;
    let inputX = 0;
    if (kbLeft && !kbRight) inputX = -1;
    else if (kbRight && !kbLeft) inputX = 1;
    else if (!kbLeft && !kbRight) inputX = GameBridge.touch.moveX;

    const moveLeft = inputX < -0.15;
    const moveRight = inputX > 0.15;

    const jumpHeld =
      this.cursors.up.isDown || this.keyW.isDown || this.keySpace.isDown || GameBridge.touch.jump;
    const jumpJust =
      Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      Phaser.Input.Keyboard.JustDown(this.keyW) ||
      Phaser.Input.Keyboard.JustDown(this.keySpace) ||
      touchJust.jump;
    const doubleJumpJust = touchJust.doubleJump;

    const specialJust =
      Phaser.Input.Keyboard.JustDown(this.keyShift) ||
      Phaser.Input.Keyboard.JustDown(this.keyK) ||
      touchJust.special;

    const attackJust =
      Phaser.Input.Keyboard.JustDown(this.keyJ) ||
      touchJust.attack ||
      (specialJust && (this.hero.specialType === 'double_jump' || this.hero.specialType === 'temp_flight'));

    // Rope Swinging Physics
    if (this.attachedRope) {
      const r = this.attachedRope;
      const accel = -0.025 * Math.sin(r.angle);
      if (moveLeft) r.angVel -= 2.4 * dt;
      if (moveRight) r.angVel += 2.4 * dt;
      r.angVel += accel;
      r.angVel *= 0.992;
      r.angle += r.angVel * dt * 2.1;

      const hx = r.x + Math.sin(r.angle) * r.length;
      const hy = r.y + Math.cos(r.angle) * r.length;
      this.sprite.setPosition(hx, hy);
      if (moveLeft) this.facingRight = false;
      if (moveRight) this.facingRight = true;
      this.sprite.setFlipX(!this.facingRight);
      this.playAnim('jump');

      if (jumpJust || doubleJumpJust) {
        this.attachedRope = null;
        this.ropeCooldown = 0.45;
        body.setAllowGravity(true);
        body.setVelocity(r.angVel * r.length * 1.45, -550);
        this.airJumpsRemaining = this.hero.specialType === 'double_jump' ? 2 : 1;
        AudioManager.playJump(false);
      }
      this.standingOnIce = false;
      this.inWindUpdraft = false;
      return;
    }

    const onGround = body.blocked.down || (body.touching.down && body.velocity.y >= -10);
    if (onGround) {
      if (!this.wasOnGround) {
        AudioManager.playLand();
        this.landTimer = 0.075;
        const dustY = this.sprite.y + (this.isHdSprite ? 58 : 42);
        this.particles.emitOne(this.sprite.x - 10, dustY, -108, -34, 0xfde68a, 0.5, 0.16, 0.24, { alpha: 0.7, depth: 19 });
        this.particles.emitOne(this.sprite.x + 10, dustY, 108, -34, 0xfde68a, 0.5, 0.16, 0.24, { alpha: 0.7, depth: 19 });

        if (this.isGroundSmashing || this.powerUps.has('ground_smash')) {
          this.isGroundSmashing = false;
          this.triggerSmashShockwave();
        }
      }
      this.coyoteTimer = 0.145;
      this.airJumpsRemaining = this.hero.specialType === 'double_jump' ? 2 : 1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    this.wasOnGround = onGround;

    if (jumpJust) {
      this.jumpBufferTimer = 0.16;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Attack Execution
    if (attackJust && this.attackTimer <= 0) {
      this.isAttacking = true;
      this.attackTimer = 0.24;
      AudioManager.playAttack();
      this.playAnim('attack');
    }

    if (this.attackTimer > 0) {
      this.attackTimer -= dt;
      const atkBody = this.attackHitbox.body as Phaser.Physics.Arcade.Body;
      atkBody.enable = true;
      this.attackHitbox.setPosition(
        this.sprite.x + (this.facingRight ? 38 : -38),
        this.sprite.y
      );
      if (this.attackTimer <= 0) {
        this.isAttacking = false;
        atkBody.enable = false;
      }
    }

    // Special Ability Trigger
    if (specialJust && this.specialCooldown <= 0) {
      const cdScale = this.powerUps.has('double_dash') ? 0.45 : 1.0;
      this.specialCooldown = this.specialMaxCooldown * cdScale;

      if (this.hero.specialType === 'quick_dash' || this.powerUps.has('double_dash')) {
        this.isDashing = true;
        this.dashTimer = 0.22;
        const dir = this.facingRight ? 1 : -1;
        body.setVelocity(dir * 620, -40);
        AudioManager.playAttack();
        this.playAnim('special');
        this.spawnBurst(this.accentColorNum, 10);
      } else if (this.hero.specialType === 'ground_smash' || this.powerUps.has('ground_smash')) {
        if (onGround) {
          this.triggerSmashShockwave();
        } else {
          this.isGroundSmashing = true;
          body.setVelocityY(780);
          this.playAnim('special');
        }
      } else if (this.hero.specialType === 'magic_shield') {
        this.powerUps.activate('magic_shield');
        this.playAnim('special');
      } else if (this.hero.specialType === 'super_strength') {
        this.isDashing = true;
        this.dashTimer = 0.26;
        body.setVelocity((this.facingRight ? 1 : -1) * 520, -90);
        this.triggerSmashShockwave(130);
        this.playAnim('special');
      } else if (this.hero.specialType === 'temp_flight') {
        this.powerUps.activate('temp_flight');
        body.setVelocityY(-340);
        this.playAnim('special');
      }
    }

    // Dash Timer & Frame-Rate-Independent Horizontal Movement
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      const atkBody = this.attackHitbox.body as Phaser.Physics.Arcade.Body;
      atkBody.enable = true;
      this.attackHitbox.setPosition(this.sprite.x, this.sprite.y);
      if (this.dashTimer <= 0) {
        this.isDashing = false;
        if (!this.isAttacking) atkBody.enable = false;
      }
    } else {
      const speedMult =
        this.hero.speedMultiplier * (this.powerUps.has('speed_boost') ? 1.38 : 1.0);
      const maxSpeed = 335 * speedMult;
      const targetVx = inputX * maxSpeed;

      const accel = this.standingOnIce ? 780 : onGround ? 3150 : 2350;
      const decel = this.standingOnIce ? 240 : onGround ? 3650 : 1250;

      if (Math.abs(inputX) > 0.15) {
        this.facingRight = inputX > 0;
        // Snappy directional change without awkward skating
        const rate = Math.sign(targetVx) !== Math.sign(body.velocity.x) && body.velocity.x !== 0
          ? accel * 1.85
          : accel;
        if (body.velocity.x < targetVx) {
          body.setVelocityX(Math.min(targetVx, body.velocity.x + rate * dt));
        } else if (body.velocity.x > targetVx) {
          body.setVelocityX(Math.max(targetVx, body.velocity.x - rate * dt));
        }
      } else {
        if (Math.abs(body.velocity.x) <= decel * dt) {
          body.setVelocityX(0);
        } else {
          body.setVelocityX(body.velocity.x - Math.sign(body.velocity.x) * decel * dt);
        }
      }

      if (this.sandstormPush !== 0) {
        body.velocity.x += this.sandstormPush * dt;
      }
    }

    // Jump + Dedicated Double Jump + Wall Jump + Flight
    const jumpPower =
      -635 *
      this.hero.jumpMultiplier *
      (this.powerUps.has('super_jump') ? 1.32 : 1.0);

    const touchingWall = !onGround && (body.blocked.left || body.blocked.right);
    if (touchingWall && body.velocity.y > 140) {
      body.setVelocityY(140);
    }

    const executePrimaryJump = () => {
      body.setVelocityY(jumpPower);
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.minJumpHoldTimer = 0.095;
      AudioManager.playJump(false);
      this.spawnBurst(0xffffff, 5);
    };

    const executeAirJump = () => {
      this.airJumpsRemaining--;
      body.setVelocityY(jumpPower * 0.96);
      this.jumpBufferTimer = 0;
      this.minJumpHoldTimer = 0.085;
      AudioManager.playJump(true);
      this.playAnim('doubleJump');
      this.spawnBurst(this.accentColorNum, 8);
    };

    if (doubleJumpJust) {
      if (this.coyoteTimer > 0) {
        executePrimaryJump();
      } else if (this.airJumpsRemaining > 0) {
        executeAirJump();
      }
    } else if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        executePrimaryJump();
      } else if (touchingWall) {
        const away = body.blocked.left ? 1 : -1;
        body.setVelocity(away * 340, jumpPower * 0.95);
        this.facingRight = away > 0;
        this.jumpBufferTimer = 0;
        this.minJumpHoldTimer = 0.09;
        AudioManager.playJump(true);
        this.spawnBurst(0xe2e8f0, 6);
      } else if (this.airJumpsRemaining > 0) {
        executeAirJump();
      }
    }

    // Temporary Flight Power-Up / Upward Wind Currents
    if (this.powerUps.has('temp_flight') && jumpHeld && !onGround) {
      body.setVelocityY(Math.max(body.velocity.y - 1650 * dt, -340));
    }
    if (this.inWindUpdraft) {
      body.setVelocityY(Math.max(body.velocity.y - 2100 * dt, -460));
    }

    // Frame-rate-independent variable jump height cut (respects minimum tap hold so quick taps never feel stunted)
    if (
      !jumpHeld &&
      this.minJumpHoldTimer <= 0 &&
      body.velocity.y < -190 &&
      !this.inWindUpdraft &&
      !this.powerUps.has('temp_flight')
    ) {
      body.setVelocityY(Math.max(-190, body.velocity.y * Math.pow(0.05, dt)));
    }

    // Responsive jump arc gravity shaping: slight apex control + crisp snappy fall
    if (!onGround && !this.isDashing && !this.isGroundSmashing && !this.inWindUpdraft && !this.powerUps.has('temp_flight')) {
      if (Math.abs(body.velocity.y) < 95 && jumpHeld) {
        body.setGravityY(-300);
      } else if (body.velocity.y > 75) {
        body.setGravityY(360);
      } else {
        body.setGravityY(0);
      }
    } else {
      body.setGravityY(0);
    }

    // Visual orientation, subtle sprint lean, & animation selection
    this.sprite.setFlipX(!this.facingRight);
    const leanTarget =
      onGround && Math.abs(body.velocity.x) > 200 ? (this.facingRight ? 0.045 : -0.045) : 0;
    this.sprite.rotation += (leanTarget - this.sprite.rotation) * (1 - Math.exp(-16 * dt));

    if (this.invulnTimer > 1.0) {
      this.playAnim('hurt');
    } else if (this.isAttacking) {
      this.playAnim('attack');
    } else if (this.isDashing || this.isGroundSmashing) {
      this.playAnim('special');
    } else if (!onGround) {
      if (body.velocity.y < -80) {
        if (this.currentAnim !== `${this.texPrefix}_doubleJump`) {
          this.playAnim('jump');
        }
      } else {
        this.playAnim('fall');
      }
    } else if (this.landTimer > 0) {
      this.playAnim('land');
    } else if (Math.abs(body.velocity.x) > 225) {
      this.playAnim('run');
    } else if (Math.abs(body.velocity.x) > 18) {
      this.playAnim('walk');
    } else {
      this.playAnim('idle');
    }

    // Lightweight running dust puffs (High adaptive quality only)
    if (onGround && Math.abs(body.velocity.x) > 235 && PerformanceMonitor.shouldEmitFootstepDust()) {
      this.runDustTimer += dt;
      if (this.runDustTimer >= 0.19) {
        this.runDustTimer = 0;
        const dustY = this.sprite.y + (this.isHdSprite ? 58 : 42);
        this.particles.emitOne(
          this.sprite.x - (this.facingRight ? 12 : -12),
          dustY,
          this.facingRight ? -48 : 48,
          -22,
          0xe7e5e4,
          0.34,
          0.08,
          0.22,
          { alpha: 0.45, depth: 18 }
        );
      }
    } else {
      this.runDustTimer = 0.12;
    }

    // Aura Trail Cosmetic (pooled, zero-allocation)
    const aura = this.equippedAura;
    if (aura && (Math.abs(body.velocity.x) > 60 || !onGround)) {
      this.trailTimer += dt;
      if (this.trailTimer >= 0.08) {
        this.trailTimer = 0;
        const tint =
          aura === 'aura_emerald' ? 0x22c55e : aura === 'aura_solar' ? 0xeab308 : 0x38bdf8;
        this.particles.emitOne(this.sprite.x, this.sprite.y + 18, 0, -10, tint, 0.45, 0.1, 0.32, { depth: 17 });
      }
    }

    this.standingOnIce = false;
    this.inWindUpdraft = false;
    this.sandstormPush = 0;
  }

  public syncPostPhysicsVisuals(): void {
    if (!this.groundShadow) return;
    if (!PerformanceMonitor.shouldShowContactShadows() || !this.physicsMgr || this.attachedRope) {
      if (this.groundShadow.visible) this.groundShadow.setVisible(false);
      return;
    }
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || (body.touching.down && body.velocity.y >= -10);
    const footY = body.bottom;
    const groundY = onGround ? footY : this.physicsMgr.findGroundYBelow(this.sprite.x, footY, 240);
    if (groundY !== null) {
      const dist = Math.max(0, groundY - footY);
      const factor = 1 - Math.min(1, dist / 240);
      this.groundShadow
        .setVisible(true)
        .setPosition(this.sprite.x, groundY - 1)
        .setScale(0.62 + 0.36 * factor, 0.68 + 0.32 * factor)
        .setAlpha(0.14 + 0.56 * factor * factor);
    } else if (this.groundShadow.visible) {
      this.groundShadow.setVisible(false);
    }
  }

  private triggerSmashShockwave(radius = 145): void {
    AudioManager.playSmash();
    this.camera.triggerShake(0.6);
    this.camera.triggerHitstop(50);

    const ring = this.scene.add.circle(this.sprite.x, this.sprite.y + 24, 16, 0xfacc15, 0.35);
    ring.setStrokeStyle(4, 0xf97316).setDepth(24);
    this.scene.tweens.add({
      targets: ring,
      radius,
      alpha: 0,
      duration: 280,
      onComplete: () => ring.destroy(),
    });

    this.onGroundSmashImpact?.(this.sprite.x, this.sprite.y + 16, radius);
  }

  public destroy(): void {
    window.removeEventListener('blur', this.handleWindowBlur);
    this.unsubSave?.();
    this.unsubSave = null;
    if (this.groundShadow && this.groundShadow.scene) {
      this.groundShadow.destroy();
      this.groundShadow = null;
    }
  }
}
