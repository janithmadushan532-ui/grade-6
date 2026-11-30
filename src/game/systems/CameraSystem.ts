import Phaser from 'phaser';

export class CameraSystem {
  private scene: Phaser.Scene;
  private cam: Phaser.Cameras.Scene2D.Camera;
  private worldWidth: number;
  private worldHeight: number;
  private shakeTrauma = 0;
  private cinematicOverride = false;
  private focusX = 0;
  private focusY = 0;
  private currentLookAhead = 110;
  private punchScale = 0;
  private panTimer: Phaser.Time.TimerEvent | null = null;

  constructor(scene: Phaser.Scene, worldWidth: number, worldHeight: number) {
    this.scene = scene;
    this.cam = scene.cameras.main;
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.cam.setBounds(0, 0, worldWidth, worldHeight);
    this.cam.setRoundPixels(false);
    this.cam.fadeIn(350, 8, 22, 14);
  }

  private clampFocus(): void {
    const viewW = this.cam.width / this.cam.zoom;
    const viewH = this.cam.height / this.cam.zoom;
    const halfW = viewW * 0.5;
    const halfH = viewH * 0.5;
    const minX = Math.min(halfW, this.worldWidth * 0.5);
    const maxX = Math.max(halfW, this.worldWidth - halfW);
    const minY = Math.min(halfH, this.worldHeight * 0.5);
    const maxY = Math.max(halfH, this.worldHeight - halfH);

    this.focusX = Phaser.Math.Clamp(this.focusX, minX, maxX);
    this.focusY = Phaser.Math.Clamp(this.focusY, minY, maxY);
  }

  public snapTo(x: number, y: number): void {
    this.currentLookAhead = 120;
    this.focusX = x + this.currentLookAhead;
    this.focusY = y - 55;
    this.clampFocus();
    this.cam.centerOn(this.focusX, this.focusY);
  }

  public triggerShake(amount: number): void {
    this.shakeTrauma = Math.min(1, this.shakeTrauma + amount);
  }

  public triggerHitstop(durationMs = 45): void {
    // Non-blocking impact punch: never freezes physics/inputs or causes jump micro-stutters
    this.punchScale = Math.min(0.018, this.punchScale + Math.min(0.016, durationMs * 0.00028));
    this.triggerShake(Math.min(0.22, durationMs * 0.004));
  }

  public panTo(x: number, y: number, holdMs = 1300, onComplete?: () => void): void {
    this.cinematicOverride = true;
    this.cam.pan(x, y, 520, 'Sine.easeInOut', true);
    if (this.panTimer) {
      this.panTimer.remove(false);
    }
    this.panTimer = this.scene.time.delayedCall(520 + holdMs, () => {
      this.panTimer = null;
      this.cinematicOverride = false;
      onComplete?.();
    });
  }

  public update(dt: number, targetX: number, targetY: number, facingRight: boolean): void {
    // Ensure camera viewport never exceeds world bounds on ultra-wide or tall screens while preserving 1:1 aspect ratio
    const zoomY = this.cam.height > this.worldHeight ? this.cam.height / this.worldHeight : 1;
    const zoomX = this.cam.width > this.worldWidth ? this.cam.width / this.worldWidth : 1;
    if (this.punchScale > 0.0002) {
      this.punchScale = Math.max(0, this.punchScale - dt * 0.12);
    } else {
      this.punchScale = 0;
    }
    const targetZoom = Math.max(zoomX, zoomY) + this.punchScale;
    if (Math.abs(this.cam.zoom - targetZoom) > 0.0008) {
      this.cam.setZoom(targetZoom);
    }

    if (!this.cinematicOverride) {
      const desiredLookAhead = facingRight ? 125 : -125;
      const lookLerp = 1 - Math.exp(-4.5 * dt);
      this.currentLookAhead += (desiredLookAhead - this.currentLookAhead) * lookLerp;

      const desiredX = targetX + this.currentLookAhead;
      const desiredY = targetY - 58;
      const posLerpX = 1 - Math.exp(-9.2 * dt);
      const posLerpY = 1 - Math.exp(-7.0 * dt);

      this.focusX += (desiredX - this.focusX) * posLerpX;
      this.focusY += (desiredY - this.focusY) * posLerpY;
      this.clampFocus();
      this.cam.centerOn(this.focusX, this.focusY);
    }

    if (this.shakeTrauma > 0) {
      const intensity = this.shakeTrauma * this.shakeTrauma * 11;
      this.cam.setScroll(
        this.cam.scrollX + (Math.random() * 2 - 1) * intensity,
        this.cam.scrollY + (Math.random() * 2 - 1) * intensity
      );
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.8);
    }
  }

  public destroy(): void {
    if (this.panTimer) {
      this.panTimer.remove(false);
      this.panTimer = null;
    }
  }
}
