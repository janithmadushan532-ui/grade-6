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
  public activePower: PowerUpType | null = null;
  public remainingSec = 0;
  public totalDurationSec = 0;
  public shieldHits = 0;
  private auraSprite: Phaser.GameObjects.Image | null = null;
  private pulseTime = 0;
  private lastTint = -1;

  constructor(scene: Phaser.Scene) {
    if (scene.textures.exists('fx_power_aura')) {
      this.auraSprite = scene.add
        .image(0, 0, 'fx_power_aura')
        .setDepth(18)
        .setVisible(false);
    }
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

    if (!this.auraSprite) return;

    if (this.activePower) {
      const def = POWERUP_MAP[this.activePower];
      const colorNum = getPowerUpColorNum(this.activePower, def.color);
      const pulse = 0.96 + Math.sin(this.pulseTime * 7) * 0.1;
      if (this.lastTint !== colorNum) {
        this.lastTint = colorNum;
        this.auraSprite.setTint(colorNum);
      }
      if (!this.auraSprite.visible) this.auraSprite.setVisible(true);
      this.auraSprite.setPosition(playerX, playerY).setScale(pulse);
    } else if (this.shieldHits > 0) {
      if (this.lastTint !== 0xa855f7) {
        this.lastTint = 0xa855f7;
        this.auraSprite.setTint(0xa855f7);
      }
      if (!this.auraSprite.visible) this.auraSprite.setVisible(true);
      this.auraSprite.setPosition(playerX, playerY).setScale(1.0);
    } else if (this.auraSprite.visible) {
      this.auraSprite.setVisible(false);
    }
  }

  public destroy(): void {
    if (this.auraSprite && this.auraSprite.scene) {
      this.auraSprite.destroy();
      this.auraSprite = null;
    }
  }
}
