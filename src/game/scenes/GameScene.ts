import Phaser from 'phaser';
import { LEVEL_MAP } from '../data/levels';
import { POWERUP_MAP } from '../data/powerups';
import { generateWorldThemeAssets } from '../graphics/WorldAssetGenerator';
import { AudioManager } from '../systems/AudioManager';
import { BossController } from '../systems/BossController';
import { CameraSystem } from '../systems/CameraSystem';
import { EnemyController } from '../systems/EnemyController';
import { GameBridge } from '../systems/InputBridge';
import { LevelManager } from '../systems/LevelManager';
import { ParticlePool } from '../systems/ParticlePool';
import { PerformanceMonitor } from '../systems/PerformanceMonitor';
import { PhysicsManager } from '../systems/PhysicsManager';
import { PlayerController } from '../systems/PlayerController';
import { PowerUpManager } from '../systems/PowerUpManager';
import { SaveManager } from '../systems/SaveManager';
import { BossId, HudSnapshot, LevelBlueprint } from '../types';

export interface GameSceneInitData {
  levelId: string;
}

export class GameScene extends Phaser.Scene {
  private level!: LevelBlueprint;
  private cameraSystem!: CameraSystem;
  private particles!: ParticlePool;
  private powerUps!: PowerUpManager;
  private physicsMgr!: PhysicsManager;
  private player!: PlayerController;
  private enemies!: EnemyController;
  private levelMgr!: LevelManager;
  private boss: BossController | null = null;

  private elapsedSec = 0;
  private hudEmitTimer = 0;
  private lastHud: HudSnapshot | null = null;
  private finished = false;
  private bannerText: string | null = null;
  private bannerTimer = 0;
  private escKey!: Phaser.Input.Keyboard.Key;

  constructor() {
    super('GameScene');
  }

  public init(data: GameSceneInitData): void {
    this.level = LEVEL_MAP[data?.levelId || '1-1'] || LEVEL_MAP['1-1'];
    this.elapsedSec = 0;
    this.hudEmitTimer = 0;
    this.lastHud = null;
    this.finished = false;
    this.bannerText = `${this.level.worldId}-${this.level.levelNum}: ${this.level.name}`;
    this.bannerTimer = 2.6;
    this.boss = null;
  }

  public create(): void {
    const save = SaveManager.getReadOnlyData();
    PerformanceMonitor.resetRuntimeMetrics();

    this.physics.world.setBounds(0, 0, this.level.width, this.level.height);
    this.physics.world.gravity.y = this.level.hasLowGravityWind ? 1050 : 1320;

    AudioManager.playMusic(`world_${this.level.worldId}`);

    this.cameraSystem = new CameraSystem(this, this.level.width, this.level.height);
    this.particles = new ParticlePool(this, PerformanceMonitor.getParticlePoolSize());
    this.powerUps = new PowerUpManager(this);
    this.physicsMgr = new PhysicsManager(this);

    this.player = new PlayerController(
      this,
      save.selectedCharacter,
      this.level.spawnX,
      this.level.spawnY,
      this.cameraSystem,
      this.powerUps,
      this.particles,
      () => this.handlePlayerDead(),
      (cx, cy, radius) => {
        this.enemies.damageNear(cx, cy, radius, 4);
        this.levelMgr.smashCratesNear(cx, cy, radius);
      },
      this.physicsMgr
    );

    this.physicsMgr.registerColliders(this.player.sprite, () => {
      this.player.notifyStandingOnIce();
    });

    this.enemies = new EnemyController(
      this,
      this.cameraSystem,
      this.player,
      this.powerUps,
      this.particles,
      this.physicsMgr.solidPlatforms,
      this.physicsMgr.oneWayPlatforms
    );

    this.levelMgr = new LevelManager(
      this,
      this.level,
      this.physicsMgr,
      this.player,
      this.powerUps,
      this.cameraSystem,
      this.particles,
      () => this.handleVictory(),
      (txt) => this.showBanner(txt)
    );

    generateWorldThemeAssets(this, this.level.worldId);
    this.levelMgr.build(this.enemies);

    // Spawn Boss on Level 10
    if (this.level.isBossLevel && this.level.bossId) {
      const arenaStart = this.level.width - 1120;
      this.boss = new BossController(
        this,
        this.level.bossId,
        this.level.width - 260,
        660,
        arenaStart + 80,
        this.level.width - 90,
        this.cameraSystem,
        this.player,
        this.powerUps,
        this.particles,
        this.physicsMgr.solidPlatforms,
        (txt) => this.showBanner(txt),
        (bossId: BossId, dropX: number, dropY: number) => {
          this.showBanner(`Boss Defeated! Enter the Portal!`);
          const portalY = Math.max(580, Math.min(dropY - 24, 724));
          this.levelMgr.spawnGoalPortal(dropX, portalY);
          this.levelMgr.gemsCollected += 50;
          this.data.set('bossDefeatedId', bossId);
        }
      );
    }

    this.cameraSystem.snapTo(this.player.sprite.x, this.player.sprite.y);
    this.escKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    const unsubMcqResolved = GameBridge.onMcqResolved((res) => {
      if (this.finished) return;
      this.player.resetInputs();
      if (res.correct) {
        this.powerUps.activate(res.powerUp);
        const powerDef = POWERUP_MAP[res.powerUp];
        this.showBanner(`Correct! ${powerDef.name} Activated!`);
        const col = Phaser.Display.Color.HexStringToColor(powerDef.color).color;
        this.particles.burstRadial(this.player.sprite.x, this.player.sprite.y, col, 14, 110, 210, 0.42, 0.68, 0.14, 26);
      } else {
        this.showBanner('Keep Exploring! Find the next Question Box!');
      }
      this.emitHudSnapshot();
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      unsubMcqResolved();
      SaveManager.flushPendingPersist();
      this.player.destroy();
      this.enemies.destroy();
      this.boss?.destroy();
      this.powerUps.destroy();
      this.levelMgr.destroy();
      this.physicsMgr.destroy();
      this.cameraSystem.destroy();
      this.particles.destroy();
    });

    this.emitHudSnapshot(true);
  }

  private showBanner(text: string): void {
    this.bannerText = text;
    this.bannerTimer = 2.6;
  }

  private handlePlayerDead(): void {
    if (this.finished) return;
    this.finished = true;
    SaveManager.recordLevelFailureGems(this.levelMgr.gemsCollected);
    GameBridge.emitGameOver(this.levelMgr.gemsCollected);
  }

  private handleVictory(): void {
    if (this.finished) return;
    this.finished = true;
    this.player.triggerVictoryPose();
    AudioManager.playVictory();

    let stars = 1;
    if (this.levelMgr.crystalsCollected >= 2) stars++;
    if (this.elapsedSec <= this.level.parTimeSec && this.levelMgr.crystalsCollected >= this.levelMgr.totalCrystals) {
      stars = 3;
    } else if (this.elapsedSec <= this.level.parTimeSec * 1.3 && stars < 3) {
      stars = Math.max(stars, 2);
    }

    const bossDefeated = this.data.get('bossDefeatedId') as BossId | undefined;
    const savedResult = SaveManager.recordLevelVictory({
      worldId: this.level.worldId,
      levelNum: this.level.levelNum,
      levelName: this.level.name,
      won: true,
      stars,
      gemsEarned: this.levelMgr.gemsCollected,
      crystalsFound: this.levelMgr.crystalsCollected,
      totalCrystals: this.levelMgr.totalCrystals,
      elapsedSec: Math.round(this.elapsedSec),
      enemiesDefeated: this.enemies.defeatedCount,
      bossDefeated,
    });

    this.time.delayedCall(650, () => {
      GameBridge.emitVictory(savedResult);
    });
  }

  private emitHudSnapshot(force = false): void {
    const save = SaveManager.getReadOnlyData();
    const progress = Math.max(
      0,
      Math.min(100, Math.round((this.player.sprite.x / Math.max(1, this.level.goalX)) * 100))
    );
    const powerRem = Math.ceil(this.powerUps.remainingSec * 4) * 0.25;
    const specialCd = Math.round(this.player.getSpecialCooldownPct() * 20) / 20;
    const bossActive = Boolean(this.boss && this.boss.active && !this.boss.defeated);
    const bossHp = this.boss?.hp ?? 0;
    const bossPhase = this.boss?.phase ?? 1;
    const banner = this.bannerTimer > 0 ? this.bannerText : null;
    const gemsRun = this.levelMgr.gemsCollected;
    const crystals = this.levelMgr.crystalsCollected;
    const hp = this.player.hp;
    const maxHp = this.player.maxHp;
    const activePower = this.powerUps.activePower;

    const prev = this.lastHud;
    if (
      !force &&
      prev &&
      prev.hp === hp &&
      prev.maxHp === maxHp &&
      prev.gemsThisRun === gemsRun &&
      prev.crystalsFound === crystals &&
      prev.progressPct === progress &&
      prev.activePowerUp === activePower &&
      prev.powerUpRemainingSec === powerRem &&
      prev.specialCooldownPct === specialCd &&
      prev.bossActive === bossActive &&
      prev.bossHp === bossHp &&
      prev.bossPhase === bossPhase &&
      prev.bannerText === banner &&
      prev.heroId === save.selectedCharacter
    ) {
      return;
    }

    const next: HudSnapshot = {
      worldId: this.level.worldId,
      levelNum: this.level.levelNum,
      levelName: this.level.name,
      heroId: save.selectedCharacter,
      hp,
      maxHp,
      gemsThisRun: gemsRun,
      totalGems: save.gems + gemsRun,
      crystalsFound: crystals,
      totalCrystals: this.levelMgr.totalCrystals,
      progressPct: progress,
      elapsedSec: Math.floor(this.elapsedSec),
      activePowerUp: activePower,
      powerUpRemainingSec: powerRem,
      powerUpDurationSec: this.powerUps.totalDurationSec,
      specialCooldownPct: specialCd,
      bossActive,
      bossName: this.boss?.def.name ?? '',
      bossTitle: this.boss?.def.title ?? '',
      bossHp,
      bossMaxHp: this.boss?.maxHp ?? 1,
      bossPhase,
      bannerText: banner,
    };
    this.lastHud = next;
    GameBridge.emitHud(next);
  }

  public update(time: number, delta: number): void {
    if (Phaser.Input.Keyboard.JustDown(this.escKey)) {
      GameBridge.emitPauseRequest();
      return;
    }

    if (this.finished) return;
    PerformanceMonitor.sampleFrame(delta);
    const dt = Math.min(Math.max(delta, 1) / 1000, 0.033);
    this.elapsedSec += dt;

    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    }

    this.physicsMgr.update(dt, this.player.sprite);
    this.player.update(dt);
    this.enemies.update(dt);
    if (this.boss && !this.boss.defeated) {
      if (!this.boss.active && this.player.sprite.x > this.level.width - 1100) {
        this.boss.startEncounter();
      }
      this.boss.update(dt);
    }

    // Single synchronized Arcade Physics step immediately after inputs/AI (zero 1-frame lag, zero catchup spiral)
    this.physics.world.update(time, dt * 1000);
    this.physics.world.postUpdate();

    this.levelMgr.update(dt, this.elapsedSec);
    this.powerUps.update(dt, this.player.sprite.x, this.player.sprite.y);
    this.particles.update(dt);

    // Bottom pit check
    if (this.player.sprite.y > this.level.height - 20) {
      this.player.takeDamage(1);
      this.player.respawnAtCheckpoint();
    }

    this.player.syncPostPhysicsVisuals();
    this.cameraSystem.update(dt, this.player.sprite.x, this.player.sprite.y, this.player.facingRight);

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHudSnapshot();
    }
  }
}
