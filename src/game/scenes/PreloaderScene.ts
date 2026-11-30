import Phaser from 'phaser';
import { generateAllBossTextures } from '../graphics/BossSpriteGenerator';
import { generateAllEnemyTextures } from '../graphics/EnemySpriteGenerator';
import { generateAllHeroTextures } from '../graphics/HeroSpriteGenerator';
import {
  processIllustratedAssets,
  queueIllustratedAssets,
} from '../graphics/IllustratedAssetPipeline';
import {
  generateCommonWorldAssets,
  generateWorldThemeAssets,
} from '../graphics/WorldAssetGenerator';
import { GameBridge } from '../systems/InputBridge';

export class PreloaderScene extends Phaser.Scene {
  private failedFiles: string[] = [];
  private disposed = false;

  constructor() {
    super('PreloaderScene');
  }

  public preload(): void {
    this.failedFiles = [];
    this.disposed = false;
    queueIllustratedAssets(this);

    this.load.on('progress', (val: number) => {
      GameBridge.emitAssetProgress(Math.min(0.45, val * 0.45));
    });

    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      this.failedFiles.push(`${file.key} (${file.src})`);
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.disposed = true;
    });
  }

  private yieldFrame(): Promise<void> {
    return new Promise((resolve) => {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => resolve());
      } else {
        setTimeout(resolve, 0);
      }
    });
  }

  public create(): void {
    if (this.failedFiles.length > 0) {
      GameBridge.emitAssetError(
        `Failed to load illustrated game assets: ${this.failedFiles.join(', ')}`
      );
      return;
    }
    void this.runPipelineAsync();
  }

  private async runPipelineAsync(): Promise<void> {
    GameBridge.emitAssetProgress(0.52);
    await this.yieldFrame();
    if (this.disposed) return;

    const missing = processIllustratedAssets(this);
    if (missing.length > 0) {
      GameBridge.emitAssetError(
        `Missing required illustrated textures: ${missing.join(', ')}`
      );
      return;
    }

    GameBridge.emitAssetProgress(0.66);
    await this.yieldFrame();
    if (this.disposed) return;
    generateCommonWorldAssets(this);
    generateWorldThemeAssets(this, 1);

    GameBridge.emitAssetProgress(0.76);
    await this.yieldFrame();
    if (this.disposed) return;
    generateAllHeroTextures(this);

    GameBridge.emitAssetProgress(0.88);
    await this.yieldFrame();
    if (this.disposed) return;
    generateAllEnemyTextures(this);

    GameBridge.emitAssetProgress(0.95);
    await this.yieldFrame();
    if (this.disposed) return;
    generateAllBossTextures(this);

    GameBridge.emitAssetProgress(1.0);
    this.scene.start('MenuBackgroundScene');
  }
}
