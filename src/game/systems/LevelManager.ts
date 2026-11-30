import Phaser from 'phaser';
import { POWERUP_MAP } from '../data/powerups';
import { WORLD_MAP } from '../data/worlds';
import { LevelBlueprint, PowerUpType, WorldThemePalette } from '../types';
import { AudioManager } from './AudioManager';
import { CameraSystem } from './CameraSystem';
import { EnemyController } from './EnemyController';
import { GameBridge } from './InputBridge';
import { McqManager } from './McqManager';
import { ParticlePool } from './ParticlePool';
import { PerformanceMonitor } from './PerformanceMonitor';
import { PhysicsManager } from './PhysicsManager';
import { PlayerController, RopeAnchor } from './PlayerController';
import { PowerUpManager } from './PowerUpManager';

interface CollectibleItem {
  sprite: Phaser.Physics.Arcade.Image;
  halo?: Phaser.GameObjects.Image;
  kind: 'gem' | 'rare_gem' | 'crystal' | 'heart' | 'powerup';
  powerUp?: PowerUpType;
  baseY: number;
}

interface SwitchLink {
  sprite: Phaser.Physics.Arcade.Image;
  linkId: string;
  activated: boolean;
}

export class LevelManager {
  private scene: Phaser.Scene;
  private level: LevelBlueprint;
  private palette: WorldThemePalette;
  private physics: PhysicsManager;
  private player: PlayerController;
  private powerUps: PowerUpManager;
  private camera: CameraSystem;
  private particles: ParticlePool;

  private waterColorNum: number;
  private particleColorNum: number;
  private ambientLightNum: number;

  private collectibles: CollectibleItem[] = [];
  private collectiblesGroup: Phaser.Physics.Arcade.Group;
  private chestsGroup: Phaser.Physics.Arcade.StaticGroup;
  private checkpointsGroup: Phaser.Physics.Arcade.StaticGroup;
  private switchesGroup: Phaser.Physics.Arcade.StaticGroup;
  private ropes: RopeAnchor[] = [];
  private doors: Map<string, Phaser.Physics.Arcade.Image> = new Map();
  private breakCrates: Phaser.Physics.Arcade.StaticGroup;
  private questionBoxes: Phaser.Physics.Arcade.StaticGroup;
  private hazardsGroup: Phaser.Physics.Arcade.StaticGroup;
  private fallingHazards: { sprite: Phaser.Physics.Arcade.Image; originY: number; triggered: boolean; timer: number }[] = [];
  private windZones: Phaser.Geom.Rectangle[] = [];
  private waterRects: Phaser.Geom.Rectangle[] = [];
  private waterfalls: { stream: Phaser.GameObjects.TileSprite; foam: Phaser.GameObjects.Image; x: number; scale: number }[] = [];
  private swayingProps: { obj: Phaser.GameObjects.Image; phase: number; amp: number; isSmallTuft?: boolean }[] = [];
  private cullableVisuals: { obj: Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite; minX: number; maxX: number }[] = [];
  private tileParallax: { sprite: Phaser.GameObjects.TileSprite; factor: number; driftSpeed?: number; centerY: number }[] = [];
  private skyImg: Phaser.GameObjects.Image | null = null;
  private sunRays: Phaser.GameObjects.Graphics | null = null;
  private glowHalos: Phaser.GameObjects.Image[] = [];
  private weatherParticles: { img: Phaser.GameObjects.Image; vx: number; vy: number }[] = [];
  private goalPortal: Phaser.Physics.Arcade.Image | null = null;
  private sandstormTimer = 0;
  private resizeListener: (() => void) | null = null;

  public gemsCollected = 0;
  public crystalsCollected = 0;
  public totalCrystals = 0;
  private levelCompleted = false;

  private onGoalReached: () => void;
  private onBanner: (text: string) => void;

  constructor(
    scene: Phaser.Scene,
    level: LevelBlueprint,
    physics: PhysicsManager,
    player: PlayerController,
    powerUps: PowerUpManager,
    camera: CameraSystem,
    particles: ParticlePool,
    onGoalReached: () => void,
    onBanner: (text: string) => void
  ) {
    this.scene = scene;
    this.level = level;
    this.palette = WORLD_MAP[level.worldId].palette;
    this.physics = physics;
    this.player = player;
    this.powerUps = powerUps;
    this.camera = camera;
    this.particles = particles;
    this.onGoalReached = onGoalReached;
    this.onBanner = onBanner;

    this.waterColorNum = Phaser.Display.Color.HexStringToColor(this.palette.waterColor).color;
    this.particleColorNum = Phaser.Display.Color.HexStringToColor(this.palette.particleColor).color;
    this.ambientLightNum = Phaser.Display.Color.HexStringToColor(this.palette.ambientLight).color;

    this.breakCrates = scene.physics.add.staticGroup();
    this.questionBoxes = scene.physics.add.staticGroup();
    this.hazardsGroup = scene.physics.add.staticGroup();
    this.collectiblesGroup = scene.physics.add.group({ allowGravity: false, immovable: true });
    this.chestsGroup = scene.physics.add.staticGroup();
    this.checkpointsGroup = scene.physics.add.staticGroup();
    this.switchesGroup = scene.physics.add.staticGroup();
  }

  public build(enemyController: EnemyController): void {
    this.buildSkyAndParallax();
    this.buildDecorations();
    this.buildPlatforms();
    this.buildEnvironmentalDressing();
    this.buildHazards();
    this.buildInteractives();
    this.buildCollectibles();
    this.buildWeather();

    for (const esp of this.level.enemies) {
      enemyController.spawn(
        esp.x,
        esp.y,
        esp.enemyId,
        esp.patrolRange ?? 120,
        esp.difficultyTier ?? 1
      );
    }

    if (!this.level.isBossLevel) {
      this.spawnGoalPortal(this.level.goalX, this.level.goalY);
    }
  }

  public spawnGoalPortal(x: number, y: number): void {
    if (this.goalPortal) return;
    if (this.scene.textures.exists('fx_sunbeam_glow')) {
      const portalGlow = this.scene.add
        .image(x, y, 'fx_sunbeam_glow')
        .setTint(this.ambientLightNum)
        .setScale(1.8)
        .setAlpha(0.55)
        .setDepth(11)
        .setVisible(PerformanceMonitor.shouldShowGlowHalos());
      this.glowHalos.push(portalGlow);
    }
    const portal = this.scene.physics.add.staticImage(x, y, 'obj_goal_portal').setDepth(12);
    this.goalPortal = portal;
    this.scene.tweens.add({
      targets: portal,
      scaleX: 1.05,
      scaleY: 1.05,
      yoyo: true,
      repeat: -1,
      duration: 900,
    });
    this.scene.physics.add.overlap(this.player.sprite, portal, () => {
      if (!this.levelCompleted) {
        this.levelCompleted = true;
        this.onGoalReached();
      }
    });
  }

  private hasWorld1Hd(): boolean {
    return this.level.worldId === 1 && this.scene.textures.exists('hd_w1_panorama');
  }

  private syncParallaxSizes(): void {
    const cam = this.scene.cameras.main;
    const zoom = Math.max(0.5, cam.zoom);
    const viewW = Math.ceil(cam.width / zoom);
    const viewH = Math.ceil(cam.height / zoom);
    const spanW = Math.max(1600, viewW + 240);
    const centerX = cam.width * 0.5;
    if (this.skyImg) {
      this.skyImg.setPosition(centerX, cam.height * 0.5);
      this.skyImg.setDisplaySize(viewW + 120, viewH + 120);
    }
    for (const tp of this.tileParallax) {
      tp.sprite.setPosition(centerX, tp.centerY);
      tp.sprite.width = spanW;
    }
  }

  private buildSkyAndParallax(): void {
    const p = this.palette;
    const wid = this.level.worldId;
    const cam = this.scene.cameras.main;
    const spanW = Math.max(1600, Math.ceil(cam.width) + 240);
    const centerX = cam.width * 0.5;

    // 1. Camera-fitted Sky Gradient Image (eliminates giant off-screen Graphics fillRect overdraw)
    const skyKey = `fx_sky_w${wid}`;
    if (this.scene.textures.exists(skyKey)) {
      this.skyImg = this.scene.add
        .image(centerX, cam.height * 0.5, skyKey)
        .setDisplaySize(cam.width + 120, cam.height + 120)
        .setScrollFactor(0)
        .setDepth(-35);
    } else {
      const sky = this.scene.add.graphics().setScrollFactor(0).setDepth(-35);
      const topC = Phaser.Display.Color.HexStringToColor(p.skyTop).color;
      const botC = Phaser.Display.Color.HexStringToColor(p.skyBottom).color;
      sky.fillGradientStyle(topC, topC, botC, botC, 1);
      sky.fillRect(-100, -100, cam.width + 200, cam.height + 200);
    }
    const botC = Phaser.Display.Color.HexStringToColor(p.skyBottom).color;

    this.resizeListener = () => this.syncParallaxSizes();
    this.scene.scale.on('resize', this.resizeListener);

    if (this.hasWorld1Hd()) {
      const panorama = this.scene.add
        .tileSprite(centerX, 360, spanW, 760, 'hd_w1_panorama')
        .setScrollFactor(0)
        .setDepth(-30);
      this.tileParallax.push({ sprite: panorama, factor: 0.22, centerY: 360 });

      const clouds = this.scene.add
        .tileSprite(centerX, 125, spanW, 260, 'bg_clouds_w1')
        .setScrollFactor(0)
        .setDepth(-28)
        .setAlpha(0.36);
      this.tileParallax.push({ sprite: clouds, factor: 0.08, driftSpeed: 12, centerY: 125 });

      this.sunRays = this.scene.add.graphics().setScrollFactor(0.05).setDepth(-26);
      for (let i = 0; i < 5; i++) {
        this.sunRays.fillStyle(this.ambientLightNum, 0.085);
        this.sunRays.fillTriangle(1040, 80, 260 + i * 260, 840, 440 + i * 260, 840);
      }

      const midCanopy = this.scene.add
        .tileSprite(centerX, 520, spanW, 480, 'bg_mid_w1')
        .setScrollFactor(0)
        .setDepth(-22)
        .setAlpha(0.34);
      this.tileParallax.push({ sprite: midCanopy, factor: 0.42, centerY: 520 });

      const fgY = this.level.height - 110;
      const fgFoliage = this.scene.add
        .tileSprite(centerX, fgY, spanW, 260, 'hd_w1_foreground')
        .setScrollFactor(0, 1)
        .setDepth(27)
        .setAlpha(0.92);
      this.tileParallax.push({ sprite: fgFoliage, factor: 1.24, centerY: fgY });
      return;
    }

    // 2. Radiant Sun / Moon Halo & Soft Diagonal Sunbeams (Worlds 2-7)
    const sunGfx = this.scene.add.graphics().setScrollFactor(0.03).setDepth(-32);
    sunGfx.fillStyle(this.ambientLightNum, 0.22);
    sunGfx.fillCircle(980, 145, 118);
    sunGfx.fillStyle(this.ambientLightNum, 0.55);
    sunGfx.fillCircle(980, 145, 52);

    this.sunRays = this.scene.add.graphics().setScrollFactor(0.06).setDepth(-31);
    for (let i = 0; i < 5; i++) {
      this.sunRays.fillStyle(this.ambientLightNum, 0.08);
      this.sunRays.fillTriangle(980, 145, 360 + i * 250, 820, 540 + i * 250, 820);
    }

    // 3. Drifting Clouds Layer
    const clouds = this.scene.add
      .tileSprite(centerX, 145, spanW, 280, `bg_clouds_w${wid}`)
      .setScrollFactor(0)
      .setDepth(-29)
      .setAlpha(0.85);
    this.tileParallax.push({ sprite: clouds, factor: 0.08, driftSpeed: 12, centerY: 145 });

    // 4. Far Mountain Range + Distant Cliff Waterfalls + Mist
    const farMountains = this.scene.add
      .tileSprite(centerX, 440, spanW, 520, `bg_far_w${wid}`)
      .setScrollFactor(0)
      .setDepth(-26);
    this.tileParallax.push({ sprite: farMountains, factor: 0.18, centerY: 440 });

    // Soft atmospheric horizon mist blending distant peaks into mid canopy
    const mistGfx = this.scene.add.graphics().setScrollFactor(0).setDepth(-24);
    mistGfx.fillGradientStyle(this.ambientLightNum, this.ambientLightNum, botC, botC, 0.02, 0.02, 0.22, 0.22);
    mistGfx.fillRect(-300, 340, 3200, 260);

    // 5. Mid Jungle Canopy / Biome Ridges + Hanging Vines
    const midCanopy = this.scene.add
      .tileSprite(centerX, 500, spanW, 480, `bg_mid_w${wid}`)
      .setScrollFactor(0)
      .setDepth(-22);
    this.tileParallax.push({ sprite: midCanopy, factor: 0.42, centerY: 500 });

    // 6. Foreground Foliage Depth Border
    const fgFoliage = this.scene.add
      .tileSprite(centerX, 875, spanW, 180, `fg_foliage_w${wid}`)
      .setScrollFactor(0, 1)
      .setDepth(27)
      .setAlpha(0.75);
    this.tileParallax.push({ sprite: fgFoliage, factor: 1.24, centerY: 875 });
  }

  private addScaledProp(
    x: number,
    y: number,
    key: string,
    targetHeight: number,
    depth: number,
    flipX = false
  ): Phaser.GameObjects.Image {
    const img = this.scene.add.image(x, y, key);
    const ratio = targetHeight / Math.max(1, img.height);
    img.setOrigin(0.5, 1).setScale(ratio).setFlipX(flipX).setDepth(depth);
    return img;
  }

  private buildDecorations(): void {
    const wid = this.level.worldId;
    const useHd = this.hasWorld1Hd();
    let staticFlowerGfx: Phaser.GameObjects.Graphics | null = null;

    for (const d of this.level.decorations) {
      if (d.kind === 'tree') {
        if (useHd) {
          const img = this.addScaledProp(
            d.x,
            d.y + 18,
            'hd_w1_tree',
            290 * (d.scale ?? 1),
            2,
            Math.round(d.x) % 2 === 0
          );
          this.swayingProps.push({ obj: img, phase: d.x * 0.01, amp: 0.012 });
        } else {
          const img = this.scene.add.image(d.x, d.y + 8, `prop_tree_w${wid}`);
          img.setOrigin(0.5, 1).setScale(d.scale ?? 1).setDepth(2);
          this.swayingProps.push({ obj: img, phase: d.x * 0.01, amp: 0.014 });
        }
      } else if (d.kind === 'ancient_pillar') {
        if (useHd) {
          const img = this.addScaledProp(
            d.x,
            d.y + 10,
            'hd_w1_ruin',
            205 * (d.scale ?? 1),
            2,
            Math.round(d.x) % 2 === 1
          );
          this.cullableVisuals.push({ obj: img, minX: d.x - 140, maxX: d.x + 140 });
        } else {
          const img = this.scene.add.image(d.x, d.y + 4, `prop_ruins_w${wid}`);
          img.setOrigin(0.5, 1).setScale(d.scale ?? 1).setDepth(2);
          this.cullableVisuals.push({ obj: img, minX: d.x - 130, maxX: d.x + 130 });
        }
      } else if (d.kind === 'waterfall') {
        const sc = d.scale ?? 1;
        const streamKey = `fx_waterfall_w${wid}`;
        if (this.scene.textures.exists(streamKey)) {
          const stream = this.scene.add
            .tileSprite(d.x, d.y - 92 * sc, 68 * sc, 212 * sc, streamKey)
            .setDepth(1);
          const foam = this.scene.add
            .image(d.x, d.y + 12, 'fx_waterfall_foam')
            .setScale(sc)
            .setDepth(2);
          this.waterfalls.push({ stream, foam, x: d.x, scale: sc });
        }
      } else if (d.kind === 'flower_patch' || d.kind === 'glow_mushroom' || d.kind === 'crystal_cluster') {
        if (useHd) {
          const bush = this.addScaledProp(
            d.x,
            d.y + 10,
            'hd_w1_bush',
            78 * (d.scale ?? 1),
            4,
            Math.round(d.x) % 2 === 0
          );
          this.swayingProps.push({ obj: bush, phase: d.x * 0.02, amp: 0.018 });
        } else {
          if (!staticFlowerGfx) {
            staticFlowerGfx = this.scene.add.graphics().setDepth(4);
          }
          const col =
            d.kind === 'glow_mushroom'
              ? 0x22d3ee
              : d.kind === 'crystal_cluster'
                ? 0xa855f7
                : 0xf472b6;
          for (let i = -2; i <= 2; i++) {
            staticFlowerGfx.fillStyle(0x166534, 1);
            staticFlowerGfx.fillRect(d.x + i * 16 - 2, d.y - 18, 4, 18);
            staticFlowerGfx.fillStyle(col, 1);
            staticFlowerGfx.fillCircle(d.x + i * 16, d.y - 20, 7);
            staticFlowerGfx.fillStyle(0xfef08a, 1);
            staticFlowerGfx.fillCircle(d.x + i * 16, d.y - 20, 2.5);
          }
        }
      }
    }
  }

  private buildEnvironmentalDressing(): void {
    const wid = this.level.worldId;
    const useHd = this.hasWorld1Hd();

    for (const pl of this.level.platforms) {
      if (pl.kind !== 'solid' || pl.w < 200 || pl.y < 480) continue;

      if (useHd) {
        if (pl.w >= 320) {
          const bush = this.addScaledProp(
            pl.x + pl.w * 0.25,
            pl.y + 12,
            'hd_w1_bush',
            92,
            4,
            Math.round(pl.x) % 2 === 0
          );
          this.swayingProps.push({ obj: bush, phase: pl.x * 0.02, amp: 0.018 });
        }
        if (pl.w >= 620) {
          const bush2 = this.addScaledProp(
            pl.x + pl.w * 0.78,
            pl.y + 12,
            'hd_w1_bush',
            82,
            4,
            Math.round(pl.x) % 2 === 1
          );
          this.swayingProps.push({ obj: bush2, phase: pl.x * 0.03 + 1, amp: 0.018 });
        }
        continue;
      }

      if (pl.w >= 340) {
        const bush = this.scene.add
          .image(pl.x + pl.w * 0.28, pl.y + 8, `prop_bush_w${wid}`)
          .setOrigin(0.5, 1)
          .setDepth(4)
          .setScale(0.95);
        this.swayingProps.push({ obj: bush, phase: pl.x * 0.02, amp: 0.022 });
      }

      if (pl.w >= 260) {
        const rock = this.scene.add
          .image(pl.x + pl.w * 0.74, pl.y + 6, `prop_rock_w${wid}`)
          .setOrigin(0.5, 1)
          .setDepth(4)
          .setScale(0.85);
        this.cullableVisuals.push({ obj: rock, minX: rock.x - 70, maxX: rock.x + 70 });
      }

      // Cached swaying grass blades along top edge (Worlds 2-7, zero Graphics.clear() per frame)
      const grassKey = `fx_grass_w${wid}`;
      if (this.scene.textures.exists(grassKey)) {
        for (let gx = pl.x + 24; gx < pl.x + pl.w - 24; gx += 46) {
          const tuft = this.scene.add
            .image(gx, pl.y + 2, grassKey)
            .setOrigin(0.5, 1)
            .setDepth(8);
          this.swayingProps.push({ obj: tuft, phase: gx * 0.05, amp: 0.14, isSmallTuft: true });
        }
      }
    }
  }

  private getOrCreatePlatformTexture(
    key: string,
    w: number,
    h: number,
    drawFn: (ctx: CanvasRenderingContext2D) => void
  ): string {
    if (!this.scene.textures.exists(key)) {
      const tex = this.scene.textures.createCanvas(key, w, h);
      if (tex) {
        const ctx = tex.getContext();
        ctx.clearRect(0, 0, w, h);
        drawFn(ctx);
        tex.refresh();
      }
    }
    return key;
  }

  private drawHdTextureToPlatform(
    ctx: CanvasRenderingContext2D,
    texKey: string,
    w: number,
    h: number
  ): void {
    const src = this.scene.textures.get(texKey).getSourceImage() as HTMLCanvasElement;
    ctx.drawImage(src, 0, 0, w, h);
  }

  private buildPlatforms(): void {
    const wid = this.level.worldId;
    const texKey = `terrain_w${wid}`;
    const p = this.palette;
    const useHd = this.hasWorld1Hd();

    for (const pl of this.level.platforms) {
      if (pl.kind === 'solid') {
        if (useHd) {
          if (pl.h > 56) {
            const sub = this.scene.add
              .tileSprite(
                pl.x + pl.w / 2,
                pl.y + 42 + (pl.h - 42) / 2,
                pl.w,
                pl.h - 42,
                'hd_w1_subsoil'
              )
              .setDepth(5);
            this.cullableVisuals.push({ obj: sub, minX: pl.x, maxX: pl.x + pl.w });
          }
          const strip = this.scene.add
            .tileSprite(pl.x + pl.w / 2, pl.y + 27, pl.w, 96, 'hd_w1_plat_grass_strip')
            .setDepth(7);
          this.cullableVisuals.push({ obj: strip, minX: pl.x, maxX: pl.x + pl.w });
        } else {
          const tile = this.scene.add.tileSprite(
            pl.x + pl.w / 2,
            pl.y + pl.h / 2,
            pl.w,
            pl.h,
            texKey
          );
          tile.setDepth(6);
          this.cullableVisuals.push({ obj: tile, minX: pl.x, maxX: pl.x + pl.w });
        }
        const collider = this.physics.solidPlatforms.create(
          pl.x + pl.w / 2,
          pl.y + pl.h / 2,
          undefined
        ) as Phaser.Physics.Arcade.Image;
        collider.setVisible(false).setDisplaySize(pl.w, pl.h).refreshBody();
        this.physics.registerSurfaceSpan(pl.x, pl.x + pl.w, pl.y);
      } else if (pl.kind === 'oneway') {
        if (useHd) {
          const hdKey = Math.round(pl.x / 100) % 2 === 0 ? 'hd_w1_plat_grass' : 'hd_w1_plat_stone';
          const visW = pl.w + 16;
          const visH = Math.max(pl.h + 44, 68);
          const vis = this.scene.add
            .image(pl.x + pl.w / 2, pl.y + visH / 2 - 14, hdKey)
            .setDisplaySize(visW, visH)
            .setDepth(7);
          this.cullableVisuals.push({ obj: vis, minX: pl.x - 16, maxX: pl.x + pl.w + 16 });
        } else {
          const texH = pl.h + 18;
          const pKey = this.getOrCreatePlatformTexture(`plat_oneway_${pl.w}_${wid}`, pl.w, texH, (ctx) => {
            ctx.fillStyle = 'rgba(0,0,0,0.28)';
            ctx.beginPath();
            ctx.roundRect(4, 6, pl.w - 8, pl.h, 8);
            ctx.fill();

            const bg = ctx.createLinearGradient(0, 0, 0, pl.h);
            bg.addColorStop(0, p.platformWood);
            bg.addColorStop(1, p.groundBody);
            ctx.fillStyle = bg;
            ctx.strokeStyle = '#18100c';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.roundRect(2, 2, pl.w - 4, pl.h - 2, 8);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = p.groundTop;
            ctx.beginPath();
            ctx.roundRect(2, 1, pl.w - 4, 10, [8, 8, 2, 2]);
            ctx.fill();

            ctx.strokeStyle = p.groundTrim;
            ctx.lineWidth = 2.5;
            for (let vx = 24; vx < pl.w - 20; vx += 44) {
              ctx.beginPath();
              ctx.moveTo(vx, pl.h);
              ctx.quadraticCurveTo(vx + 5, pl.h + 8, vx - 2, pl.h + 14);
              ctx.stroke();
            }
          });
          const vis = this.scene.add.image(pl.x + pl.w / 2, pl.y + texH / 2 - 2, pKey).setDepth(7);
          this.cullableVisuals.push({ obj: vis, minX: pl.x, maxX: pl.x + pl.w });
        }

        const col = this.physics.oneWayPlatforms.create(
          pl.x + pl.w / 2,
          pl.y + pl.h / 2,
          undefined
        ) as Phaser.Physics.Arcade.Image;
        col.setVisible(false).setDisplaySize(pl.w, pl.h).refreshBody();
        this.physics.registerSurfaceSpan(pl.x, pl.x + pl.w, pl.y);
      } else if (pl.kind === 'bridge') {
        if (useHd) {
          // Wooden plank deck sits at ~72% down the bridge art -> center at pl.y - 20 aligns deck with pl.y
          const vis = this.scene.add
            .image(pl.x + pl.w / 2, pl.y - 20, 'hd_w1_plat_bridge')
            .setDisplaySize(pl.w + 18, 92)
            .setDepth(7);
          this.cullableVisuals.push({ obj: vis, minX: pl.x - 18, maxX: pl.x + pl.w + 18 });
        } else {
          const pKey = this.getOrCreatePlatformTexture(`plat_bridge_${pl.w}_${wid}`, pl.w, pl.h + 8, (ctx) => {
            const plankW = 26;
            for (let px = 2; px < pl.w - 4; px += plankW) {
              const wHere = Math.min(plankW - 2, pl.w - px - 2);
              const pg = ctx.createLinearGradient(px, 2, px, pl.h);
              pg.addColorStop(0, '#c27c43');
              pg.addColorStop(1, '#783f15');
              ctx.fillStyle = pg;
              ctx.strokeStyle = '#291404';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.roundRect(px, 2, wHere, pl.h - 2, 4);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#e2e8f0';
              ctx.beginPath();
              ctx.arc(px + wHere / 2, 7, 1.8, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(2, pl.h - 4);
            ctx.lineTo(pl.w - 2, pl.h - 4);
            ctx.stroke();
          });
          const vis = this.scene.add.image(pl.x + pl.w / 2, pl.y + pl.h / 2 + 2, pKey).setDepth(7);
          this.cullableVisuals.push({ obj: vis, minX: pl.x, maxX: pl.x + pl.w });
        }
        const col = this.physics.oneWayPlatforms.create(
          pl.x + pl.w / 2,
          pl.y + pl.h / 2,
          undefined
        ) as Phaser.Physics.Arcade.Image;
        col.setVisible(false).setDisplaySize(pl.w, pl.h).refreshBody();
        this.physics.registerSurfaceSpan(pl.x, pl.x + pl.w, pl.y);
      } else if (pl.kind === 'ice') {
        const pKey = this.getOrCreatePlatformTexture(`plat_ice_${pl.w}`, pl.w, pl.h + 10, (ctx) => {
          const ig = ctx.createLinearGradient(0, 0, 0, pl.h);
          ig.addColorStop(0, '#e0f2fe');
          ig.addColorStop(1, '#38bdf8');
          ctx.fillStyle = ig;
          ctx.strokeStyle = '#0369a1';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(2, 2, pl.w - 4, pl.h - 2, 7);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          for (let rx = 18; rx < pl.w - 26; rx += 46) {
            ctx.beginPath();
            ctx.moveTo(rx, 4);
            ctx.lineTo(rx + 14, 4);
            ctx.lineTo(rx + 4, pl.h - 4);
            ctx.lineTo(rx - 8, pl.h - 4);
            ctx.closePath();
            ctx.fill();
          }
        });
        const vis = this.scene.add.image(pl.x + pl.w / 2, pl.y + pl.h / 2 + 2, pKey).setDepth(7);
        this.cullableVisuals.push({ obj: vis, minX: pl.x, maxX: pl.x + pl.w });
        const col = this.physics.icePlatforms.create(
          pl.x + pl.w / 2,
          pl.y + pl.h / 2,
          undefined
        ) as Phaser.Physics.Arcade.Image;
        col.setVisible(false).setDisplaySize(pl.w, pl.h).refreshBody();
        this.physics.registerSurfaceSpan(pl.x, pl.x + pl.w, pl.y);
      } else if (pl.kind === 'moving' || pl.kind === 'elevator') {
        const visH = useHd ? Math.max(pl.h + 26, 50) : pl.h + 12;
        const topPad = useHd ? 9 : 2;
        const rtKey = useHd
          ? this.getOrCreatePlatformTexture(
              `hd_plat_mov_${pl.w}_${pl.h}`,
              pl.w,
              visH,
              (ctx) => this.drawHdTextureToPlatform(ctx, 'hd_w1_plat_stone', pl.w, visH)
            )
          : this.getOrCreatePlatformTexture(
              `plat_mov_${pl.w}_${pl.h}_${wid}`,
              pl.w,
              visH,
              (ctx) => {
                const sg = ctx.createLinearGradient(0, 0, 0, pl.h);
                sg.addColorStop(0, pl.kind === 'elevator' ? '#cbd5e1' : '#94a3b8');
                sg.addColorStop(1, '#334155');
                ctx.fillStyle = sg;
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 2.8;
                ctx.beginPath();
                ctx.roundRect(2, 2, pl.w - 4, pl.h - 2, 8);
                ctx.fill();
                ctx.stroke();

                ctx.fillStyle = pl.kind === 'elevator' ? '#fbbf24' : '#22d3ee';
                ctx.fillRect(16, pl.h / 2 - 2, pl.w - 32, 4);
                for (const cx of [24, pl.w / 2, pl.w - 24]) {
                  ctx.beginPath();
                  ctx.moveTo(cx - 8, pl.h);
                  ctx.lineTo(cx, pl.h + 10);
                  ctx.lineTo(cx + 8, pl.h);
                  ctx.closePath();
                  ctx.fill();
                }
              }
            );
        const sp = this.physics.movingGroup.create(
          pl.x + pl.w / 2,
          pl.y + visH / 2 - topPad,
          rtKey
        ) as Phaser.Physics.Arcade.Image;
        sp.setDepth(8).setImmovable(true);
        const mBody = sp.body as Phaser.Physics.Arcade.Body;
        mBody.setAllowGravity(false);
        mBody.setSize(pl.w, pl.h, false);
        mBody.setOffset(0, topPad);
        this.physics.movingPlatforms.push({
          sprite: sp,
          startX: sp.x,
          startY: sp.y,
          dx: pl.moveDx ?? 80,
          dy: pl.moveDy ?? 0,
          speed: pl.moveSpeed ?? 1.1,
          phase: 0,
          prevX: sp.x,
          prevY: sp.y,
        });
      } else if (pl.kind === 'falling' || pl.kind === 'sand_crumble') {
        const visH = useHd ? Math.max(pl.h + 24, 50) : pl.h;
        const topPad = useHd ? 10 : 0;
        const rtKey = useHd
          ? this.getOrCreatePlatformTexture(
              `hd_plat_fall_${pl.w}_${pl.h}`,
              pl.w,
              visH,
              (ctx) => this.drawHdTextureToPlatform(ctx, 'hd_w1_plat_grass', pl.w, visH)
            )
          : this.getOrCreatePlatformTexture(
              `plat_fall_${pl.w}_${pl.h}_${pl.kind}`,
              pl.w,
              visH,
              (ctx) => {
                const fg = ctx.createLinearGradient(0, 0, 0, pl.h);
                fg.addColorStop(0, pl.kind === 'sand_crumble' ? '#fbbf24' : '#b46f3c');
                fg.addColorStop(1, pl.kind === 'sand_crumble' ? '#b45309' : '#6c3c19');
                ctx.fillStyle = fg;
                ctx.strokeStyle = '#3b1c06';
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.roundRect(2, 2, pl.w - 4, pl.h - 4, 6);
                ctx.fill();
                ctx.stroke();
                ctx.strokeStyle = '#291203';
                ctx.beginPath();
                ctx.moveTo(pl.w * 0.34, 3);
                ctx.lineTo(pl.w * 0.41, pl.h * 0.55);
                ctx.lineTo(pl.w * 0.37, pl.h - 3);
                ctx.moveTo(pl.w * 0.68, 3);
                ctx.lineTo(pl.w * 0.62, pl.h - 3);
                ctx.stroke();
              }
            );
        const sp = this.physics.movingGroup.create(
          pl.x + pl.w / 2,
          pl.y + visH / 2 - topPad,
          rtKey
        ) as Phaser.Physics.Arcade.Image;
        sp.setDepth(8).setImmovable(true);
        const fBody = sp.body as Phaser.Physics.Arcade.Body;
        fBody.setAllowGravity(false);
        fBody.setSize(pl.w, pl.h, false);
        fBody.setOffset(0, topPad);
        this.physics.fallingPlatforms.push({
          sprite: sp,
          originX: sp.x,
          originY: sp.y,
          triggered: false,
          timer: 0,
          respawnTimer: 0,
        });
      } else if (pl.kind === 'rotating') {
        const rtKey = useHd
          ? this.getOrCreatePlatformTexture(
              `hd_plat_rot_${pl.w}_${pl.h}`,
              pl.w,
              Math.max(pl.h + 24, 48),
              (ctx) => this.drawHdTextureToPlatform(ctx, 'hd_w1_plat_stone', pl.w, Math.max(pl.h + 24, 48))
            )
          : this.getOrCreatePlatformTexture(`plat_rot_${pl.w}_${pl.h}`, pl.w, pl.h, (ctx) => {
              const rg = ctx.createLinearGradient(0, 0, 0, pl.h);
              rg.addColorStop(0, '#cbd5e1');
              rg.addColorStop(1, '#475569');
              ctx.fillStyle = rg;
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.roundRect(2, 2, pl.w - 4, pl.h - 4, 7);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#fbbf24';
              ctx.beginPath();
              ctx.arc(pl.w / 2, pl.h / 2, 6, 0, Math.PI * 2);
              ctx.fill();
            });
        const sp = this.physics.movingGroup.create(
          pl.x + pl.w / 2,
          pl.y + pl.h / 2,
          rtKey
        ) as Phaser.Physics.Arcade.Image;
        sp.setDepth(8).setImmovable(true);
        const rBody = sp.body as Phaser.Physics.Arcade.Body;
        rBody.setAllowGravity(false);
        rBody.setSize(pl.w, pl.h);
        this.physics.rotatingPlatforms.push(sp);
      }
    }
    this.physics.finalizeSurfaceSpans();
  }

  private buildHazards(): void {
    if (this.level.hazards.length === 0) return;
    const g = this.scene.add.graphics().setDepth(9);
    for (const h of this.level.hazards) {
      if (h.kind === 'lava') {
        g.fillGradientStyle(0xea580c, 0xea580c, 0x7c2d12, 0x7c2d12, 0.94);
        g.fillRect(h.x, h.y, h.w, h.h);
        g.fillStyle(0xfef08a, 0.8);
        for (let wx = h.x + 12; wx < h.x + h.w - 16; wx += 36) {
          g.fillRoundedRect(wx, h.y + 2, 22, 6, 3);
        }
      } else {
        g.fillGradientStyle(this.waterColorNum, this.waterColorNum, 0x062f40, 0x062f40, 0.85);
        g.fillRect(h.x, h.y, h.w, h.h);
        g.fillStyle(0xbae6fd, 0.55);
        g.fillRect(h.x, h.y, h.w, 5);
        g.fillStyle(0xffffff, 0.65);
        for (let wx = h.x + 10; wx < h.x + h.w - 20; wx += 42) {
          g.fillRoundedRect(wx, h.y + 3, 24, 4, 2);
        }
      }
      this.waterRects.push(new Phaser.Geom.Rectangle(h.x, h.y + 10, h.w, h.h));
    }
  }

  private buildInteractives(): void {
    let staticWindGfx: Phaser.GameObjects.Graphics | null = null;
    let staticCaveGfx: Phaser.GameObjects.Graphics | null = null;
    for (const inter of this.level.interactives) {
      if (inter.kind === 'push_box' || inter.kind === 'move_stone') {
        const box = this.physics.pushBoxes.create(inter.x, inter.y - 27, 'obj_push_box') as Phaser.Physics.Arcade.Image;
        box.setDepth(10);
        const body = box.body as Phaser.Physics.Arcade.Body;
        body.setCollideWorldBounds(true);
      } else if (inter.kind === 'break_crate') {
        const crate = this.breakCrates.create(inter.x, inter.y - 25, 'obj_break_crate') as Phaser.Physics.Arcade.Image;
        crate.setDepth(10).setData('gems', inter.rewardGems ?? 10);
      } else if (inter.kind === 'spikes') {
        const sp = this.hazardsGroup.create(inter.x, inter.y - 10, 'obj_spikes') as Phaser.Physics.Arcade.Image;
        sp.setDepth(10);
      } else if (inter.kind === 'icicle' || inter.kind === 'falling_rock') {
        const sp = this.scene.physics.add.image(inter.x, inter.y, 'obj_icicle').setDepth(11);
        (sp.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
        this.fallingHazards.push({ sprite: sp, originY: inter.y, triggered: false, timer: 0 });
      } else if (inter.kind === 'rope') {
        const len = inter.length ?? 180;
        const sprite = this.scene.add
          .image(inter.x, inter.y, 'fx_rope_vine')
          .setOrigin(0.5, 0)
          .setScale(1, len / 188)
          .setDepth(11);
        this.ropes.push({
          x: inter.x,
          y: inter.y,
          length: len,
          angle: 0.25,
          angVel: 0,
          sprite,
        });
      } else if (inter.kind === 'wind_up') {
        this.windZones.push(new Phaser.Geom.Rectangle(inter.x - 45, inter.y - 260, 90, 260));
        if (!staticWindGfx) {
          staticWindGfx = this.scene.add.graphics().setDepth(5);
          staticWindGfx.lineStyle(3, 0xe0f2fe, 0.48);
        }
        for (let i = -2; i <= 2; i++) {
          staticWindGfx.lineBetween(inter.x + i * 16, inter.y, inter.x + i * 16, inter.y - 230);
        }
      } else if (inter.kind === 'switch' && inter.linkId) {
        const sw = this.switchesGroup.create(inter.x, inter.y - 17, 'obj_switch_off') as Phaser.Physics.Arcade.Image;
        sw.setDepth(10);
        const link: SwitchLink = { sprite: sw, linkId: inter.linkId, activated: false };
        sw.setData('switchLink', link);
      } else if (inter.kind === 'hidden_door' && inter.linkId) {
        const rtKey = this.getOrCreatePlatformTexture('obj_stone_door_168', 40, 168, (ctx) => {
          ctx.fillStyle = '#475569';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3;
          ctx.fillRect(2, 2, 36, 164);
          ctx.strokeRect(2, 2, 36, 164);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(16, 62, 8, 44);
        });
        const door = this.physics.hiddenDoors.create(inter.x, inter.y - 84, rtKey) as Phaser.Physics.Arcade.Image;
        door.setDepth(10);
        this.doors.set(inter.linkId, door);
      } else if (inter.kind === 'chest') {
        const useHdChest = this.hasWorld1Hd() && this.scene.textures.exists('hd_w1_chest');
        const chest = this.chestsGroup.create(
          inter.x,
          inter.y - 25,
          useHdChest ? 'hd_w1_chest' : 'obj_chest_closed'
        ) as Phaser.Physics.Arcade.Image;
        chest.setDepth(10);
        if (useHdChest) {
          const ratio = 52 / Math.max(1, chest.height);
          chest.setScale(ratio).refreshBody();
        }
        chest.setData('opened', false);
        chest.setData('useHdChest', useHdChest);
        chest.setData('rewardGems', inter.rewardGems ?? 25);
        if (inter.powerUp) chest.setData('powerUp', inter.powerUp);
      } else if (inter.kind === 'checkpoint') {
        const cp = this.checkpointsGroup.create(inter.x, inter.y - 42, 'obj_checkpoint') as Phaser.Physics.Arcade.Image;
        cp.setDepth(10);
        cp.setData('activeCp', false);
        cp.setData('groundY', inter.y);
      } else if (inter.kind === 'question_box') {
        const qBox = this.questionBoxes.create(
          inter.x,
          inter.y - 26,
          'obj_question_box'
        ) as Phaser.Physics.Arcade.Image;
        qBox.setDepth(11);
        qBox.setData('opened', false);
        if (inter.powerUp) qBox.setData('powerUp', inter.powerUp);

        const glow = this.scene.add
          .image(inter.x, inter.y - 26, 'particle_soft')
          .setTint(0xfef08a)
          .setAlpha(0.32)
          .setScale(2.8)
          .setDepth(10);
        qBox.setData('glow', glow);
        this.scene.tweens.add({
          targets: glow,
          alpha: 0.62,
          scale: 3.3,
          yoyo: true,
          repeat: -1,
          duration: 850,
        });
      } else if (inter.kind === 'cave_entrance') {
        if (!staticCaveGfx) {
          staticCaveGfx = this.scene.add.graphics().setDepth(3);
        }
        staticCaveGfx.fillStyle(0x090d16, 0.88);
        staticCaveGfx.fillRoundedRect(inter.x - 32, inter.y - 72, 64, 74, { tl: 32, tr: 32, bl: 0, br: 0 });
        staticCaveGfx.lineStyle(4, 0x475569, 1);
        staticCaveGfx.strokeRoundedRect(inter.x - 32, inter.y - 72, 64, 74, { tl: 32, tr: 32, bl: 0, br: 0 });
      }
    }

    this.scene.physics.add.collider(this.player.sprite, this.breakCrates);
    this.scene.physics.add.overlap(this.player.attackHitbox, this.breakCrates, (_z, cObj) => {
      this.shatterCrate(cObj as Phaser.Physics.Arcade.Image);
    });

    this.scene.physics.add.collider(this.player.sprite, this.questionBoxes, (_p, bObj) => {
      this.triggerQuestionBox(bObj as Phaser.Physics.Arcade.Image);
    });
    this.scene.physics.add.overlap(this.player.attackHitbox, this.questionBoxes, (_z, bObj) => {
      this.triggerQuestionBox(bObj as Phaser.Physics.Arcade.Image);
    });

    this.scene.physics.add.overlap(this.player.sprite, this.hazardsGroup, (_p, sObj) => {
      const sp = sObj as Phaser.Physics.Arcade.Image;
      this.player.takeDamage(1, sp.x);
    });

    this.scene.physics.add.overlap(this.player.sprite, this.chestsGroup, (_p, chObj) => {
      const chest = chObj as Phaser.Physics.Arcade.Image;
      if (!chest.active || chest.getData('opened')) return;
      chest.setData('opened', true);
      const useHdChest = Boolean(chest.getData('useHdChest'));
      if (useHdChest) {
        chest.setTint(0xfef08a).setAlpha(0.75);
        this.scene.tweens.add({
          targets: chest,
          scaleX: chest.scaleX * 1.15,
          scaleY: chest.scaleY * 0.85,
          yoyo: true,
          duration: 140,
        });
      } else {
        chest.setTexture('obj_chest_open');
      }
      AudioManager.playChest();
      const reward = Number(chest.getData('rewardGems')) || 25;
      this.gemsCollected += reward;
      this.onBanner(`Treasure Chest! +${reward} Gems`);
      const powerUp = chest.getData('powerUp') as PowerUpType | undefined;
      if (powerUp) {
        this.powerUps.activate(powerUp);
      }
      for (let i = 0; i < 10; i++) {
        this.particles.emitOne(
          chest.x,
          chest.y - 12,
          (Math.random() - 0.5) * 185,
          -85 - Math.random() * 110,
          0xffffff,
          0.55,
          0.3,
          0.58,
          { texture: 'collect_rare_gem', depth: 24, gravity: 240 }
        );
      }
    });

    this.scene.physics.add.overlap(this.player.sprite, this.checkpointsGroup, (_p, cpObj) => {
      const cp = cpObj as Phaser.Physics.Arcade.Image;
      if (!cp.active || cp.getData('activeCp')) return;
      cp.setData('activeCp', true);
      cp.setTexture('obj_checkpoint_active');
      this.player.setCheckpoint(cp.x, Number(cp.getData('groundY')) || cp.y + 42);
      AudioManager.playCheckpoint();
      this.onBanner('Checkpoint Reached');
    });

    this.scene.physics.add.overlap(this.player.sprite, this.switchesGroup, (_p, swObj) => {
      const swSprite = swObj as Phaser.Physics.Arcade.Image;
      const sw = swSprite.getData('switchLink') as SwitchLink | undefined;
      if (!sw || sw.activated) return;
      sw.activated = true;
      sw.sprite.setTexture('obj_switch_on');
      AudioManager.playSwitch();
      const door = this.doors.get(sw.linkId);
      if (door) {
        this.onBanner('Secret Vault Opened!');
        this.camera.panTo(door.x, door.y, 900);
        this.scene.tweens.add({
          targets: door,
          y: door.y - 165,
          alpha: 0,
          duration: 650,
          onComplete: () => door.destroy(),
        });
      }
    });
  }

  private triggerQuestionBox(box: Phaser.Physics.Arcade.Image): void {
    if (!box.active || box.getData('opened')) return;
    box.setData('opened', true);
    box.setTexture('obj_question_box_used');

    const glow = box.getData('glow') as Phaser.GameObjects.Image | undefined;
    if (glow && glow.active) {
      this.scene.tweens.killTweensOf(glow);
      glow.destroy();
    }

    AudioManager.playChest();
    this.camera.triggerShake(0.25);

    this.scene.tweens.add({
      targets: box,
      scaleX: 1.18,
      scaleY: 0.84,
      yoyo: true,
      duration: 100,
    });

    this.particles.burstRadial(box.x, box.y - 16, 0xfde047, 8, 95, 165, 0.28, 0.55, 0.15, 24);

    const preferredPowerUp = box.getData('powerUp') as PowerUpType | undefined;
    this.player.resetInputs();
    const prompt = McqManager.serveNextPrompt(preferredPowerUp);
    GameBridge.emitMcqPrompt(prompt);
  }

  public shatterCrate(crate: Phaser.Physics.Arcade.Image): void {
    if (!crate.active) return;
    const reward = Number(crate.getData('gems')) || 10;
    this.gemsCollected += reward;
    AudioManager.playGem(false);
    this.particles.burstRadial(crate.x, crate.y, 0xd97706, 7, 75, 150, 0.32, 0.55, 0.15, 22);
    crate.destroy();
  }

  public smashCratesNear(x: number, y: number, radius: number): void {
    const rSq = radius * radius;
    const children = this.breakCrates.getChildren();
    for (let i = children.length - 1; i >= 0; i--) {
      const c = children[i] as Phaser.Physics.Arcade.Image;
      const dx = x - c.x;
      const dy = y - c.y;
      if (dx * dx + dy * dy <= rSq) {
        this.shatterCrate(c);
      }
    }
  }

  private buildCollectibles(): void {
    for (const c of this.level.collectibles) {
      let tex = 'collect_gem';
      if (c.kind === 'rare_gem') tex = 'collect_rare_gem';
      else if (c.kind === 'crystal') {
        tex = 'collect_crystal';
        this.totalCrystals++;
      } else if (c.kind === 'heart') tex = 'collect_heart';
      else if (c.kind === 'powerup' && c.powerUp) {
        tex = POWERUP_MAP[c.powerUp].iconKey;
      }

      const sp = this.collectiblesGroup.create(c.x, c.y, tex) as Phaser.Physics.Arcade.Image;
      sp.setDepth(14);
      const cBody = sp.body as Phaser.Physics.Arcade.Body;
      cBody.setAllowGravity(false);
      cBody.moves = false;

      let halo: Phaser.GameObjects.Image | undefined;
      if (c.kind === 'crystal' && this.scene.textures.exists('fx_sunbeam_glow')) {
        halo = this.scene.add
          .image(c.x, c.y, 'fx_sunbeam_glow')
          .setTint(0x38bdf8)
          .setScale(0.75)
          .setAlpha(0.45)
          .setDepth(13)
          .setVisible(PerformanceMonitor.shouldShowGlowHalos());
        this.glowHalos.push(halo);
      }
      const item: CollectibleItem = {
        sprite: sp,
        halo,
        kind: c.kind,
        powerUp: c.powerUp,
        baseY: c.y,
      };
      sp.setData('item', item);
      this.collectibles.push(item);
    }

    this.scene.physics.add.overlap(this.player.sprite, this.collectiblesGroup, (_p, cObj) => {
      const sp = cObj as Phaser.Physics.Arcade.Image;
      if (!sp.active) return;
      const item = sp.getData('item') as CollectibleItem | undefined;
      if (item) this.collectItem(item);
    });
  }

  private collectItem(item: CollectibleItem): void {
    if (!item.sprite.active) return;
    const x = item.sprite.x;
    const y = item.sprite.y;
    item.sprite.destroy();
    if (item.halo && item.halo.active) {
      item.halo.destroy();
      item.halo = undefined;
    }

    if (item.kind === 'gem') {
      this.gemsCollected += 5;
      AudioManager.playGem(false);
    } else if (item.kind === 'rare_gem') {
      this.gemsCollected += 15;
      AudioManager.playGem(true);
    } else if (item.kind === 'crystal') {
      this.crystalsCollected++;
      this.gemsCollected += 25;
      AudioManager.playCrystal();
      this.onBanner(`Crystal Found (${this.crystalsCollected}/${this.totalCrystals})`);
    } else if (item.kind === 'heart') {
      this.player.heal(1);
      AudioManager.playPowerUp();
    } else if (item.kind === 'powerup' && item.powerUp) {
      this.powerUps.activate(item.powerUp);
      this.onBanner(`${POWERUP_MAP[item.powerUp].name} Activated!`);
    }

    this.particles.burstRadial(x, y, 0xfef08a, 7, 85, 145, 0.28, 0.48, 0.12, 22);
  }

  private buildWeather(): void {
    const count = PerformanceMonitor.getWeatherParticleCount();
    const camW = Math.max(1400, this.scene.cameras.main.width + 60);
    const camH = Math.max(760, this.scene.cameras.main.height + 40);
    for (let i = 0; i < count; i++) {
      const isLeaf = this.palette.weather === 'fireflies' && i % 3 === 0;
      const img = this.scene.add
        .image(Math.random() * camW, Math.random() * camH, isLeaf ? 'particle_leaf' : 'particle_soft')
        .setScrollFactor(0)
        .setDepth(26)
        .setTint(this.particleColorNum)
        .setAlpha(isLeaf ? 0.78 : 0.65)
        .setScale(isLeaf ? 0.55 : 0.36 + Math.random() * 0.4);
      const vx =
        this.palette.weather === 'sand'
          ? -180 - Math.random() * 120
          : isLeaf
            ? -28 - Math.random() * 25
            : -30 + Math.random() * 60;
      const vy =
        this.palette.weather === 'snow' || this.palette.weather === 'ash' || isLeaf
          ? 38 + Math.random() * 48
          : this.palette.weather === 'embers'
            ? -45 - Math.random() * 45
            : -14 + Math.random() * 28;
      this.weatherParticles.push({ img, vx, vy });
    }
  }

  public update(dt: number, elapsedSec: number): void {
    const cam = this.scene.cameras.main;
    const camX = cam.scrollX;
    const viewLeft = cam.worldView.x;
    const viewRight = viewLeft + cam.worldView.width;

    // Seamless Parallax TileSprites + Cloud Drift
    for (let i = 0; i < this.tileParallax.length; i++) {
      const tp = this.tileParallax[i];
      const drift = tp.driftSpeed ? elapsedSec * tp.driftSpeed : 0;
      tp.sprite.tilePositionX = camX * tp.factor + drift;
    }

    const tier = PerformanceMonitor.getQualityTier();
    const reducedEffects = tier === 'low';
    if (this.sunRays && !reducedEffects) {
      this.sunRays.setAlpha(0.72 + Math.sin(elapsedSec * 1.4) * 0.22);
    }

    const showHalos = PerformanceMonitor.shouldShowGlowHalos();
    for (let i = 0; i < this.glowHalos.length; i++) {
      const h = this.glowHalos[i];
      if (!h.active) continue;
      const inView = showHalos && h.x >= viewLeft - 140 && h.x <= viewRight + 140;
      if (h.visible !== inView) h.setVisible(inView);
      if (inView) {
        const pulse = 1 + Math.sin(elapsedSec * 2.8 + i) * 0.08;
        h.setScale(1.65 * pulse);
      }
    }

    // Viewport-culled static platform & decoration visuals (cuts off-screen draw calls)
    const visMinX = viewLeft - 240;
    const visMaxX = viewRight + 240;
    for (let i = 0; i < this.cullableVisuals.length; i++) {
      const cv = this.cullableVisuals[i];
      const vis = cv.maxX >= visMinX && cv.minX <= visMaxX;
      if (cv.obj.visible !== vis) cv.obj.setVisible(vis);
    }

    // Viewport-culled breeze sway on trees, bushes & grass tufts
    const propMinX = viewLeft - 240;
    const propMaxX = viewRight + 240;
    const swayBase = elapsedSec * 1.6;
    for (let i = 0; i < this.swayingProps.length; i++) {
      const sp = this.swayingProps[i];
      const vis = (!reducedEffects || !sp.isSmallTuft) && sp.obj.x >= propMinX && sp.obj.x <= propMaxX;
      if (sp.obj.visible !== vis) sp.obj.setVisible(vis);
      if (vis && (!reducedEffects || !sp.isSmallTuft)) {
        sp.obj.rotation = Math.sin(swayBase + sp.phase) * sp.amp;
      }
    }

    // Viewport-culled animated waterfalls (TileSprite scroll, zero Graphics.clear())
    const wfMinX = viewLeft - 140;
    const wfMaxX = viewRight + 140;
    const wfScrollY = -elapsedSec * 120;
    for (let i = 0; i < this.waterfalls.length; i++) {
      const wf = this.waterfalls[i];
      const inView = wf.x >= wfMinX && wf.x <= wfMaxX;
      if (wf.stream.visible !== inView) {
        wf.stream.setVisible(inView);
        wf.foam.setVisible(inView);
      }
      if (inView) {
        wf.stream.tilePositionY = wfScrollY;
      }
    }

    // Weather particles wrap dynamically to active viewport dimensions & adaptive quality tier
    const wMaxX = Math.max(1430, cam.width + 40);
    const wMaxY = Math.max(770, cam.height + 40);
    const activeWeatherCount =
      tier === 'low'
        ? Math.min(this.weatherParticles.length, 10)
        : tier === 'medium'
          ? Math.min(this.weatherParticles.length, 18)
          : this.weatherParticles.length;
    for (let i = 0; i < this.weatherParticles.length; i++) {
      const wp = this.weatherParticles[i];
      if (i >= activeWeatherCount) {
        if (wp.img.visible) wp.img.setVisible(false);
        continue;
      }
      if (!wp.img.visible) wp.img.setVisible(true);
      wp.img.x += wp.vx * dt;
      wp.img.y += wp.vy * dt;
      if (wp.img.x < -30) wp.img.x = wMaxX;
      if (wp.img.x > wMaxX) wp.img.x = -30;
      if (wp.img.y < -30) wp.img.y = wMaxY;
      if (wp.img.y > wMaxY) wp.img.y = -30;
    }

    // Viewport-culled Collectibles float + Gem Magnet attraction
    const hasMagnet = this.powerUps.has('gem_magnet');
    const px = this.player.sprite.x;
    const py = this.player.sprite.y;
    const cMinX = viewLeft - 140;
    const cMaxX = viewRight + 140;
    const magnetRadiusSq = 290 * 290;
    const bobTime = elapsedSec * 3.4;

    for (let i = 0; i < this.collectibles.length; i++) {
      const c = this.collectibles[i];
      if (!c.sprite.active) continue;
      if (hasMagnet && (c.kind === 'gem' || c.kind === 'rare_gem' || c.kind === 'crystal')) {
        const dx = px - c.sprite.x;
        const dy = py - c.sprite.y;
        if (dx * dx + dy * dy < magnetRadiusSq) {
          if (!c.sprite.visible) c.sprite.setVisible(true);
          const ang = Math.atan2(dy, dx);
          c.sprite.x += Math.cos(ang) * 440 * dt;
          c.sprite.y += Math.sin(ang) * 440 * dt;
          if (c.halo && c.halo.active) {
            c.halo.setPosition(c.sprite.x, c.sprite.y);
          }
          continue;
        }
      }
      const inView = c.sprite.x >= cMinX && c.sprite.x <= cMaxX;
      if (c.sprite.visible !== inView) c.sprite.setVisible(inView);
      if (inView && !reducedEffects) {
        c.sprite.y = c.baseY + Math.sin(bobTime + c.sprite.x * 0.02) * 6;
      }
    }

    // Viewport-culled Ropes pendulum & grab check (zero Graphics.clear())
    for (let i = 0; i < this.ropes.length; i++) {
      const r = this.ropes[i];
      const inView = r.x >= viewLeft - r.length - 60 && r.x <= viewRight + r.length + 60;
      if (!inView) {
        if (r.sprite.visible) r.sprite.setVisible(false);
        continue;
      }
      if (!r.sprite.visible) r.sprite.setVisible(true);

      r.angVel += -0.9 * Math.sin(r.angle) * dt;
      r.angle += r.angVel * dt;
      r.sprite.rotation = -r.angle;

      const tipX = r.x + Math.sin(r.angle) * r.length;
      const tipY = r.y + Math.cos(r.angle) * r.length;
      const dx = px - tipX;
      const dy = py - tipY;
      if (dx * dx + dy * dy < 1936) {
        this.player.tryAttachRope(r);
      }
    }

    for (let i = 0; i < this.windZones.length; i++) {
      if (this.windZones[i].contains(px, py)) {
        this.player.notifyInWindUpdraft();
      }
    }

    if (this.level.hasSandstorm) {
      this.sandstormTimer += dt;
      if (Math.sin(this.sandstormTimer * 0.9) > 0.35) {
        this.player.setSandstormPush(-95);
      }
    }

    for (let i = 0; i < this.fallingHazards.length; i++) {
      const fh = this.fallingHazards[i];
      if (!fh.sprite.active) continue;
      if (!fh.triggered) {
        if (Math.abs(px - fh.sprite.x) < 65 && py > fh.sprite.y) {
          fh.triggered = true;
          fh.timer = 0.25;
        }
      } else {
        if (fh.timer > 0) {
          fh.timer -= dt;
          if (fh.timer <= 0) {
            (fh.sprite.body as Phaser.Physics.Arcade.Body).setAllowGravity(true);
          }
        } else {
          const dx = px - fh.sprite.x;
          const dy = py - fh.sprite.y;
          if (dx * dx + dy * dy < 1156) {
            this.player.takeDamage(1, fh.sprite.x);
            fh.sprite.destroy();
          } else if (fh.sprite.y > this.level.height - 40) {
            fh.sprite.destroy();
          }
        }
      }
    }

    const pBody = this.player.sprite.body as Phaser.Physics.Arcade.Body;
    for (let i = 0; i < this.waterRects.length; i++) {
      if (this.waterRects[i].contains(px, pBody.bottom - 12)) {
        this.player.takeDamage(1);
        this.player.respawnAtCheckpoint();
        break;
      }
    }
  }

  public destroy(): void {
    if (this.resizeListener) {
      this.scene.scale.off('resize', this.resizeListener);
      this.resizeListener = null;
    }
    if (this.goalPortal) {
      this.scene.tweens.killTweensOf(this.goalPortal);
    }
    this.collectibles = [];
    this.ropes = [];
    this.doors.clear();
    this.fallingHazards = [];
    this.windZones = [];
    this.waterRects = [];
    this.waterfalls = [];
    this.swayingProps = [];
    this.cullableVisuals = [];
    this.tileParallax = [];
    this.skyImg = null;
    this.glowHalos = [];
    this.weatherParticles = [];
    this.goalPortal = null;
  }
}
