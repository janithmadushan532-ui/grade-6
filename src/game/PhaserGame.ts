import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { MenuBackgroundScene } from './scenes/MenuBackgroundScene';
import { PreloaderScene } from './scenes/PreloaderScene';
import { SaveManager } from './systems/SaveManager';

class PhaserGameController {
  private game: Phaser.Game | null = null;

  public mount(container: HTMLElement): void {
    if (this.game) return;
    const quality = SaveManager.getReadOnlyData().settings.quality;
    const useAntialias = quality !== 'performance';

    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: container,
      width: 1280,
      height: 720,
      transparent: true,
      antialias: useAntialias,
      antialiasGL: false,
      desynchronized: true,
      roundPixels: false,
      powerPreference: 'high-performance',
      batchSize: 2048,
      fps: {
        smoothStep: false,
      },
      scale: {
        mode: Phaser.Scale.EXPAND,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        expandParent: true,
      },
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { x: 0, y: 1320 },
          fixedStep: false,
          customUpdate: true,
          debug: false,
        },
      },
      scene: [BootScene, PreloaderScene, MenuBackgroundScene, GameScene],
    });
  }

  public refreshScale(): void {
    if (!this.game) return;
    this.game.scale.refresh();
  }

  public startLevel(levelId: string): void {
    if (!this.game) return;
    if (this.game.scene.isActive('MenuBackgroundScene') || this.game.scene.isPaused('MenuBackgroundScene')) {
      this.game.scene.stop('MenuBackgroundScene');
    }
    if (this.game.scene.isActive('GameScene') || this.game.scene.isPaused('GameScene')) {
      this.game.scene.stop('GameScene');
    }
    this.game.scene.start('GameScene', { levelId });
  }

  public showMenuBackground(): void {
    if (!this.game) return;
    if (this.game.scene.isActive('GameScene') || this.game.scene.isPaused('GameScene')) {
      this.game.scene.stop('GameScene');
    }
    if (this.game.scene.isPaused('MenuBackgroundScene')) {
      this.game.scene.resume('MenuBackgroundScene');
    } else if (!this.game.scene.isActive('MenuBackgroundScene')) {
      this.game.scene.start('MenuBackgroundScene');
    }
  }

  public stopMenuBackground(): void {
    if (!this.game) return;
    if (this.game.scene.isActive('MenuBackgroundScene') || this.game.scene.isPaused('MenuBackgroundScene')) {
      this.game.scene.stop('MenuBackgroundScene');
    }
  }

  public pauseGameplay(): void {
    if (!this.game) return;
    const gs = this.game.scene.getScene('GameScene');
    if (gs && this.game.scene.isActive('GameScene')) {
      gs.scene.pause();
    }
  }

  public resumeGameplay(): void {
    if (!this.game) return;
    const gs = this.game.scene.getScene('GameScene');
    if (gs && this.game.scene.isPaused('GameScene')) {
      gs.scene.resume();
    }
  }

  public stopGameplay(): void {
    if (!this.game) return;
    if (this.game.scene.isActive('GameScene') || this.game.scene.isPaused('GameScene')) {
      this.game.scene.stop('GameScene');
    }
  }

  public destroy(): void {
    if (this.game) {
      this.game.destroy(true);
      this.game = null;
    }
  }
}

export const PhaserController = new PhaserGameController();
