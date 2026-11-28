import { ActiveMcqPrompt, HudSnapshot, LevelResultSummary, PowerUpType, TouchInputState } from '../types';

export interface McqResolution {
  correct: boolean;
  powerUp: PowerUpType;
}

class GameBridgeImpl {
  public touch: TouchInputState = {
    left: false,
    right: false,
    moveX: 0,
    jump: false,
    jumpJustPressed: false,
    doubleJumpJustPressed: false,
    special: false,
    specialJustPressed: false,
    attackJustPressed: false,
  };

  private jumpBtnHeld = false;
  private doubleJumpHeld = false;
  private attackHeld = false;

  private hudListeners = new Set<(hud: HudSnapshot) => void>();
  private victoryListeners = new Set<(res: LevelResultSummary) => void>();
  private gameOverListeners = new Set<(gemsLostOrEarned: number) => void>();
  private pauseListeners = new Set<() => void>();
  private readyListeners = new Set<(progress: number) => void>();
  private errorListeners = new Set<(message: string) => void>();
  private mcqPromptListeners = new Set<(prompt: ActiveMcqPrompt) => void>();
  private mcqResolvedListeners = new Set<(res: McqResolution) => void>();

  public setJoystickAxis(axisX: number): void {
    const clamped = Math.max(-1, Math.min(1, axisX));
    if (Math.abs(clamped) < 0.16) {
      this.touch.moveX = 0;
      this.touch.left = false;
      this.touch.right = false;
    } else {
      this.touch.moveX = clamped;
      this.touch.left = clamped < 0;
      this.touch.right = clamped > 0;
    }
  }

  public setTouchButton(
    btn: 'left' | 'right' | 'jump' | 'doubleJump' | 'special' | 'attack',
    pressed: boolean
  ): void {
    if (btn === 'left') {
      this.touch.left = pressed;
      this.touch.moveX = pressed ? -1 : this.touch.right ? 1 : 0;
    } else if (btn === 'right') {
      this.touch.right = pressed;
      this.touch.moveX = pressed ? 1 : this.touch.left ? -1 : 0;
    } else if (btn === 'jump') {
      if (pressed && !this.jumpBtnHeld) this.touch.jumpJustPressed = true;
      this.jumpBtnHeld = pressed;
      this.touch.jump = this.jumpBtnHeld || this.doubleJumpHeld;
    } else if (btn === 'doubleJump') {
      if (pressed && !this.doubleJumpHeld) this.touch.doubleJumpJustPressed = true;
      this.doubleJumpHeld = pressed;
      this.touch.jump = this.jumpBtnHeld || this.doubleJumpHeld;
    } else if (btn === 'special') {
      if (pressed && !this.touch.special) this.touch.specialJustPressed = true;
      this.touch.special = pressed;
    } else if (btn === 'attack') {
      if (pressed && !this.attackHeld) this.touch.attackJustPressed = true;
      this.attackHeld = pressed;
    }
  }

  public consumeJustPressed(): {
    jump: boolean;
    doubleJump: boolean;
    special: boolean;
    attack: boolean;
  } {
    const out = {
      jump: this.touch.jumpJustPressed,
      doubleJump: this.touch.doubleJumpJustPressed,
      special: this.touch.specialJustPressed,
      attack: this.touch.attackJustPressed,
    };
    this.touch.jumpJustPressed = false;
    this.touch.doubleJumpJustPressed = false;
    this.touch.specialJustPressed = false;
    this.touch.attackJustPressed = false;
    return out;
  }

  public clearAllTouch(): void {
    this.touch.left = false;
    this.touch.right = false;
    this.touch.moveX = 0;
    this.touch.jump = false;
    this.touch.jumpJustPressed = false;
    this.touch.doubleJumpJustPressed = false;
    this.touch.special = false;
    this.touch.specialJustPressed = false;
    this.touch.attackJustPressed = false;
    this.jumpBtnHeld = false;
    this.doubleJumpHeld = false;
    this.attackHeld = false;
  }

  public onHud(cb: (hud: HudSnapshot) => void): () => void {
    this.hudListeners.add(cb);
    return () => this.hudListeners.delete(cb);
  }

  public emitHud(hud: HudSnapshot): void {
    this.hudListeners.forEach((cb) => cb(hud));
  }

  public onVictory(cb: (res: LevelResultSummary) => void): () => void {
    this.victoryListeners.add(cb);
    return () => this.victoryListeners.delete(cb);
  }

  public emitVictory(res: LevelResultSummary): void {
    this.victoryListeners.forEach((cb) => cb(res));
  }

  public onGameOver(cb: (gems: number) => void): () => void {
    this.gameOverListeners.add(cb);
    return () => this.gameOverListeners.delete(cb);
  }

  public emitGameOver(gems: number): void {
    this.gameOverListeners.forEach((cb) => cb(gems));
  }

  public onPauseRequest(cb: () => void): () => void {
    this.pauseListeners.add(cb);
    return () => this.pauseListeners.delete(cb);
  }

  public emitPauseRequest(): void {
    this.pauseListeners.forEach((cb) => cb());
  }

  public onAssetProgress(cb: (progress: number) => void): () => void {
    this.readyListeners.add(cb);
    return () => this.readyListeners.delete(cb);
  }

  public emitAssetProgress(progress: number): void {
    this.readyListeners.forEach((cb) => cb(progress));
  }

  public onAssetError(cb: (message: string) => void): () => void {
    this.errorListeners.add(cb);
    return () => this.errorListeners.delete(cb);
  }

  public emitAssetError(message: string): void {
    this.errorListeners.forEach((cb) => cb(message));
  }

  public onMcqPrompt(cb: (prompt: ActiveMcqPrompt) => void): () => void {
    this.mcqPromptListeners.add(cb);
    return () => this.mcqPromptListeners.delete(cb);
  }

  public emitMcqPrompt(prompt: ActiveMcqPrompt): void {
    this.mcqPromptListeners.forEach((cb) => cb(prompt));
  }

  public onMcqResolved(cb: (res: McqResolution) => void): () => void {
    this.mcqResolvedListeners.add(cb);
    return () => this.mcqResolvedListeners.delete(cb);
  }

  public emitMcqResolved(res: McqResolution): void {
    this.mcqResolvedListeners.forEach((cb) => cb(res));
  }
}

export const GameBridge = new GameBridgeImpl();
