import Phaser from 'phaser';
import { POWERUP_MAP } from '../data/powerups';
import { PowerUpType } from '../types';
import { AudioManager } from './AudioManager';

const POWERUP_COLOR_CACHE: Partial<Record<PowerUpType, number>> = {};

function getPowerUpColorNum(type: PowerUpType, hex: string): number {
  let col = POWERUP_COLOR_CACHE[type];
  if (col === undefined) {
    col = Phaser.Display.Color.HexStringToColor(hex).color;
    POWERUP_COLOR_CACHE[type] = col;
  }
  return col;
}

export class PowerUpManager {
  private scene: Phaser.Scene;
  public activePower: PowerUpType | null = null;
  public remainingSec = 0;
  public totalDurationSec = 0;
  public shieldHits = 0;
  private auraGfx: Phaser.GameObjects.Graphics;
  private pulseTime = 0;
  private auraDrawn = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.auraGfx = scene.add.graphics().setDepth(18);
  }

  public activate(type: PowerUpType, silent = false): void {
    const def = POWERUP_MAP[type];
    if (!def) return;
    this.activePower = type;
    this.remainingSec = def.durationSec;
    this.totalDurationSec = def.durationSec;
    if (type === 'magic_shield') {
      this.shieldHits = 1;
    }
    if (!silent) {
      AudioManager.playPowerUp();
    }
  }

  public has(type: PowerUpType): boolean {
    return this.activePower === type && this.remainingSec > 0;
  }

  public consumeShieldHit(): boolean {
    if (this.shieldHits > 0) {
      this.shieldHits--;
      if (this.activePower === 'magic_shield' && this.shieldHits <= 0) {
        this.activePower = null;
        this.remainingSec = 0;
      }
      return true;
    }
    return false;
  }

  public update(dt: number, playerX: number, playerY: number): void {
    this.pulseTime += dt;

    if (this.activePower && this.remainingSec > 0) {
      this.remainingSec = Math.max(0, this.remainingSec - dt);
      if (this.remainingSec <= 0) {
        this.activePower = null;
        this.shieldHits = 0;
      }
    }

    if (this.activePower) {
      this.auraGfx.clear();
      const def = POWERUP_MAP[this.activePower];
      const colorNum = getPowerUpColorNum(this.activePower, def.color);
      const r = 34 + Math.sin(this.pulseTime * 7) * 4;
      this.auraGfx.lineStyle(3, colorNum, 0.72);
      this.auraGfx.strokeCircle(playerX, playerY, r);
      this.auraGfx.fillStyle(colorNum, 0.14);
      this.auraGfx.fillCircle(playerX, playerY, r);
      this.auraDrawn = true;
    } else if (this.shieldHits > 0) {
      this.auraGfx.clear();
      this.auraGfx.lineStyle(3, 0xa855f7, 0.8);
      this.auraGfx.strokeCircle(playerX, playerY, 36);
      this.auraDrawn = true;
    } else if (this.auraDrawn) {
      this.auraGfx.clear();
      this.auraDrawn = false;
    }
  }

  public destroy(): void {
    this.auraGfx.destroy();
  }
}
