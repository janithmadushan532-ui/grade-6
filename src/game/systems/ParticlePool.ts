import Phaser from 'phaser';

interface PooledParticle {
  img: Phaser.GameObjects.Image;
  active: boolean;
  vx: number;
  vy: number;
  gravity: number;
  age: number;
  duration: number;
  startScale: number;
  endScale: number;
  startAlpha: number;
  isDefaultTexture: boolean;
}

export class ParticlePool {
  private pool: PooledParticle[] = [];
  private cursor = 0;

  constructor(scene: Phaser.Scene, capacity = 72) {
    for (let i = 0; i < capacity; i++) {
      const img = scene.add
        .image(-9999, -9999, 'particle_soft')
        .setVisible(false)
        .setActive(false)
        .setDepth(24);
      this.pool.push({
        img,
        active: false,
        vx: 0,
        vy: 0,
        gravity: 0,
        age: 0,
        duration: 0.3,
        startScale: 0.5,
        endScale: 0.1,
        startAlpha: 1,
        isDefaultTexture: true,
      });
    }
  }

  private acquire(): PooledParticle {
    const len = this.pool.length;
    for (let i = 0; i < len; i++) {
      const idx = (this.cursor + i) % len;
      if (!this.pool[idx].active) {
        this.cursor = (idx + 1) % len;
        return this.pool[idx];
      }
    }
    // Pool saturated: recycle oldest slot cleanly instead of allocating new sprites
    const slot = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % len;
    return slot;
  }

  public emitOne(
    x: number,
    y: number,
    vx: number,
    vy: number,
    tint: number,
    scaleStart = 0.5,
    scaleEnd = 0.1,
    durationSec = 0.34,
    options?: {
      texture?: string;
      alpha?: number;
      depth?: number;
      gravity?: number;
    }
  ): void {
    if (this.pool.length === 0) return;
    const slot = this.acquire();
    const tex = options?.texture ?? 'particle_soft';
    const wantDefault = tex === 'particle_soft';

    if (wantDefault && !slot.isDefaultTexture) {
      slot.img.setTexture('particle_soft');
      slot.isDefaultTexture = true;
    } else if (!wantDefault) {
      slot.img.setTexture(tex);
      slot.isDefaultTexture = false;
    }

    slot.active = true;
    slot.vx = vx;
    slot.vy = vy;
    slot.gravity = options?.gravity ?? 0;
    slot.age = 0;
    slot.duration = Math.max(0.05, durationSec);
    slot.startScale = scaleStart;
    slot.endScale = scaleEnd;
    slot.startAlpha = options?.alpha ?? 1;

    slot.img.setPosition(x, y);
    if (wantDefault) {
      slot.img.setTint(tint);
    } else {
      slot.img.clearTint();
    }
    slot.img.setScale(scaleStart);
    slot.img.setAlpha(slot.startAlpha);
    slot.img.setDepth(options?.depth ?? 24);
    slot.img.setVisible(true).setActive(true);
  }

  public burstRadial(
    x: number,
    y: number,
    tint: number,
    count = 8,
    minSpeed = 60,
    maxSpeed = 160,
    durationSec = 0.34,
    scaleStart = 0.55,
    scaleEnd = 0.1,
    depth = 24
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = minSpeed + Math.random() * (maxSpeed - minSpeed);
      this.emitOne(
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        tint,
        scaleStart + Math.random() * 0.15,
        scaleEnd,
        durationSec,
        { depth }
      );
    }
  }

  public update(dt: number): void {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      p.age += dt;
      if (p.age >= p.duration) {
        p.active = false;
        p.img.setVisible(false).setActive(false);
        continue;
      }

      const t = p.age / p.duration;
      p.vy += p.gravity * dt;
      p.img.x += p.vx * dt;
      p.img.y += p.vy * dt;
      p.img.setAlpha(p.startAlpha * (1 - t));
      const sc = p.startScale + (p.endScale - p.startScale) * t;
      p.img.setScale(sc);
    }
  }

  public destroy(): void {
    for (const p of this.pool) {
      if (p.img && p.img.scene) {
        p.img.destroy();
      }
    }
    this.pool = [];
  }
}
