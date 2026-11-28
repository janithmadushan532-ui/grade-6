import Phaser from 'phaser';
import { generateAllBossTextures } from '../graphics/BossSpriteGenerator';
import { generateAllEnemyTextures } from '../graphics/EnemySpriteGenerator';
import { generateAllHeroTextures } from '../graphics/HeroSpriteGenerator';
import {
  processIllustratedAssets,
  queueIllustratedAssets,
} from '../graphics/IllustratedAssetPipeline';
import { generateWorldAssets } from '../graphics/WorldAssetGenerator';
import { GameBridge } from '../systems/InputBridge';

export class PreloaderScene extends Phaser.Scene {
  private failedFiles: string[] = [];

  constructor() {
    super('PreloaderScene');
  }

  public preload(): void {
    this.failedFiles = [];
    queueIllustratedAssets(this);

    this.load.on('progress', (val: number) => {
      GameBridge.emitAssetProgress(Math.min(0.45, val * 0.45));
    });

    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      this.failedFiles.push(`${file.key} (${file.src})`);
    });
  }

  public create(): void {
    if (this.failedFiles.length > 0) {
      GameBridge.emitAssetError(
        `Failed to load illustrated game assets: ${this.failedFiles.join(', ')}`
      );
      return;
    }

    GameBridge.emitAssetProgress(0.55);
    const missing = processIllustratedAssets(this);
    if (missing.length > 0) {
      GameBridge.emitAssetError(
        `Missing required illustrated textures: ${missing.join(', ')}`
      );
      return;
    }

    GameBridge.emitAssetProgress(0.68);
    generateWorldAssets(this);
    GameBridge.emitAssetProgress(0.78);
    generateAllHeroTextures(this);
    GameBridge.emitAssetProgress(0.88);
    generateAllEnemyTextures(this);
    GameBridge.emitAssetProgress(0.95);
    generateAllBossTextures(this);
    GameBridge.emitAssetProgress(1.0);
    this.scene.start('MenuBackgroundScene');
  }
}
