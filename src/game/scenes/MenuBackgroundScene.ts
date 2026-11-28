import Phaser from 'phaser';
import { PerformanceMonitor } from '../systems/PerformanceMonitor';
import { SaveManager } from '../systems/SaveManager';
import { HeroId } from '../types';

export class MenuBackgroundScene extends Phaser.Scene {
  private heroSprite: Phaser.GameObjects.Sprite | null = null;
  private particles: { img: Phaser.GameObjects.Image; vx: number; vy: number; phase: number }[] = [];
  private unsubSave: (() => void) | null = null;

  constructor() {
    super('MenuBackgroundScene');
  }

  private getHeroTextureKey(heroId: HeroId): string {
    const hdKey = `hd_hero_${heroId}`;
    return this.textures.exists(hdKey) ? hdKey : `hero_${heroId}`;
  }

  private layoutHero(): void {
    if (!this.heroSprite) return;
    const cam = this.cameras.main;
    const x = Math.max(cam.width * 0.73, cam.width - 360);
    const y = cam.height * 0.70;
    this.heroSprite.setPosition(x, y);
  }

  public create(): void {
    const cam = this.cameras.main;
    cam.setBackgroundColor('rgba(0,0,0,0)');

    const heroId = SaveManager.getReadOnlyData().selectedCharacter;
    const texKey = this.getHeroTextureKey(heroId);
    const baseScale = texKey.startsWith('hd_') ? 1.28 : 1.38;
    this.heroSprite = this.add.sprite(cam.width * 0.73, cam.height * 0.70, texKey, 0).setScale(baseScale).setDepth(5);
    this.heroSprite.setFlipX(true);
    this.heroSprite.play(`${texKey}_idle`);
    this.layoutHero();

    const pCount = PerformanceMonitor.getWeatherParticleCount();
    const spawnW = Math.max(1280, cam.width);
    const spawnH = Math.max(720, cam.height);

    for (let i = 0; i < pCount; i++) {
      const isLeaf = i % 3 === 0;
      const img = this.add
        .image(
          Math.random() * spawnW,
          Math.random() * spawnH,
          isLeaf ? 'particle_leaf' : 'particle_soft'
        )
        .setTint(isLeaf ? 0x86efac : 0xfef08a)
        .setAlpha(isLeaf ? 0.72 : 0.65)
        .setScale(isLeaf ? 0.65 : 0.42);
      this.particles.push({
        img,
        vx: isLeaf ? -32 - Math.random() * 25 : -10 + Math.random() * 20,
        vy: isLeaf ? 24 + Math.random() * 22 : -14 + Math.random() * 22,
        phase: Math.random() * Math.PI * 2,
      });
    }

    const onResize = () => this.layoutHero();
    this.scale.on('resize', onResize);

    this.unsubSave = SaveManager.subscribe((s) => {
      if (!this.heroSprite || !this.scene.isActive()) return;
      const key = this.getHeroTextureKey(s.selectedCharacter);
      if (this.textures.exists(key)) {
        this.heroSprite.setTexture(key, 0);
        this.heroSprite.setScale(key.startsWith('hd_') ? 1.28 : 1.38);
        this.heroSprite.play(`${key}_idle`);
      }
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', onResize);
      this.unsubSave?.();
      this.unsubSave = null;
      this.particles = [];
    });
  }

  public update(time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    const maxX = Math.max(1280, this.cameras.main.width) + 30;
    const maxY = Math.max(720, this.cameras.main.height) + 30;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.img.x += p.vx * dt;
      p.img.y += p.vy * dt + Math.sin(time * 0.002 + p.phase) * 0.3;
      if (p.img.x < -30) p.img.x = maxX;
      if (p.img.x > maxX) p.img.x = -30;
      if (p.img.y < -30) p.img.y = maxY;
      if (p.img.y > maxY) p.img.y = -30;
    }
  }
}
