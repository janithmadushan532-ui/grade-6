import Phaser from 'phaser';

export interface MovingPlatformEntry {
  sprite: Phaser.Physics.Arcade.Image;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  speed: number;
  phase: number;
  prevX: number;
  prevY: number;
}

export interface FallingPlatformEntry {
  sprite: Phaser.Physics.Arcade.Image;
  originX: number;
  originY: number;
  triggered: boolean;
  timer: number;
  respawnTimer: number;
}

export interface SurfaceSpan {
  left: number;
  right: number;
  top: number;
}

export class PhysicsManager {
  private scene: Phaser.Scene;
  public solidPlatforms: Phaser.Physics.Arcade.StaticGroup;
  public oneWayPlatforms: Phaser.Physics.Arcade.StaticGroup;
  public icePlatforms: Phaser.Physics.Arcade.StaticGroup;
  public movingGroup: Phaser.Physics.Arcade.Group;
  public pushBoxes: Phaser.Physics.Arcade.Group;
  public hiddenDoors: Phaser.Physics.Arcade.StaticGroup;

  public movingPlatforms: MovingPlatformEntry[] = [];
  public fallingPlatforms: FallingPlatformEntry[] = [];
  public rotatingPlatforms: Phaser.Physics.Arcade.Image[] = [];
  private surfaceSpans: SurfaceSpan[] = [];
  private rotTime = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.solidPlatforms = scene.physics.add.staticGroup();
    this.oneWayPlatforms = scene.physics.add.staticGroup();
    this.icePlatforms = scene.physics.add.staticGroup();
    this.movingGroup = scene.physics.add.group({ allowGravity: false, immovable: true });
    this.pushBoxes = scene.physics.add.group({ bounceX: 0, bounceY: 0, dragX: 900 });
    this.hiddenDoors = scene.physics.add.staticGroup();
  }

  public registerSurfaceSpan(left: number, right: number, top: number): void {
    this.surfaceSpans.push({ left, right, top });
  }

  public finalizeSurfaceSpans(): void {
    this.surfaceSpans.sort((a, b) => a.left - b.left);
  }

  public findGroundYBelow(x: number, footY: number, maxDist = 260): number | null {
    let bestY: number | null = null;
    const minTop = footY - 12;
    const maxTop = footY + maxDist;

    for (let i = 0; i < this.surfaceSpans.length; i++) {
      const span = this.surfaceSpans[i];
      if (span.left > x) break;
      if (x <= span.right && span.top >= minTop && span.top <= maxTop) {
        if (bestY === null || span.top < bestY) {
          bestY = span.top;
        }
      }
    }

    for (let i = 0; i < this.movingPlatforms.length; i++) {
      const body = this.movingPlatforms[i].sprite.body as Phaser.Physics.Arcade.Body;
      if (x >= body.left && x <= body.right && body.top >= minTop && body.top <= maxTop) {
        if (bestY === null || body.top < bestY) {
          bestY = body.top;
        }
      }
    }

    for (let i = 0; i < this.fallingPlatforms.length; i++) {
      const fp = this.fallingPlatforms[i];
      if (!fp.sprite.visible) continue;
      const body = fp.sprite.body as Phaser.Physics.Arcade.Body;
      if (x >= body.left && x <= body.right && body.top >= minTop && body.top <= maxTop) {
        if (bestY === null || body.top < bestY) {
          bestY = body.top;
        }
      }
    }

    return bestY;
  }

  public registerColliders(
    playerSprite: Phaser.Physics.Arcade.Sprite,
    onStandingIce: () => void
  ): void {
    this.scene.physics.add.collider(playerSprite, this.solidPlatforms);
    this.scene.physics.add.collider(playerSprite, this.hiddenDoors);
    this.scene.physics.add.collider(playerSprite, this.icePlatforms, () => {
      const body = playerSprite.body as Phaser.Physics.Arcade.Body;
      if (body.blocked.down || body.touching.down) onStandingIce();
    });

    // Zero-tunneling one-way collision check (prevents falling through bridges/ledges at high speed or low FPS)
    this.scene.physics.add.collider(
      playerSprite,
      this.oneWayPlatforms,
      undefined,
      (pObj, platObj) => {
        const pBody = (pObj as Phaser.Physics.Arcade.Sprite).body as Phaser.Physics.Arcade.Body;
        const platBody = (platObj as Phaser.Physics.Arcade.Image).body as Phaser.Physics.Arcade.StaticBody;
        const prevBottom = pBody.prev.y + pBody.height;
        const tolerance = Math.max(16, Math.abs(pBody.velocity.y) * 0.045 + 8);
        return pBody.velocity.y >= 0 && prevBottom <= platBody.top + tolerance;
      }
    );

    // Moving & falling platforms: one-way top landing for non-vertical walls, full carry when riding
    this.scene.physics.add.collider(
      playerSprite,
      this.movingGroup,
      undefined,
      (pObj, platObj) => {
        const pBody = (pObj as Phaser.Physics.Arcade.Sprite).body as Phaser.Physics.Arcade.Body;
        const platBody = (platObj as Phaser.Physics.Arcade.Image).body as Phaser.Physics.Arcade.Body;
        const prevBottom = pBody.prev.y + pBody.height;
        const tolerance = Math.max(18, Math.abs(pBody.velocity.y - platBody.velocity.y) * 0.05 + 10);
        return pBody.velocity.y >= platBody.velocity.y - 45 && prevBottom <= platBody.top + tolerance;
      }
    );

    this.scene.physics.add.collider(playerSprite, this.pushBoxes);
    this.scene.physics.add.collider(this.pushBoxes, this.solidPlatforms);
    this.scene.physics.add.collider(this.pushBoxes, this.oneWayPlatforms);
  }

  public update(dt: number, playerSprite: Phaser.Physics.Arcade.Sprite): void {
    const pBody = playerSprite.body as Phaser.Physics.Arcade.Body;
    const worldView = this.scene.cameras.main.worldView;
    const viewMinX = worldView.x - 320;
    const viewMaxX = worldView.x + worldView.width + 320;

    // Update moving & elevator platforms and carry player cleanly horizontally AND vertically
    const camMidX = worldView.x + worldView.width * 0.5;
    const activeHalfSpan = worldView.width + 420;
    for (let i = 0; i < this.movingPlatforms.length; i++) {
      const mp = this.movingPlatforms[i];
      mp.phase += dt * mp.speed;
      const t = (Math.sin(mp.phase) + 1) * 0.5;
      const nx = mp.startX + mp.dx * t;
      const ny = mp.startY + mp.dy * t;

      if (Math.abs(nx - camMidX) > activeHalfSpan && Math.abs(mp.prevX - camMidX) > activeHalfSpan) {
        mp.prevX = nx;
        mp.prevY = ny;
        continue;
      }

      const deltaX = nx - mp.prevX;
      const deltaY = ny - mp.prevY;
      mp.prevX = nx;
      mp.prevY = ny;

      const body = mp.sprite.body as Phaser.Physics.Arcade.Body;
      const playerStandingOn =
        (pBody.blocked.down || pBody.touching.down || pBody.velocity.y >= -30) &&
        Math.abs(pBody.bottom - body.top) <= 18 &&
        pBody.right > body.left + 2 &&
        pBody.left < body.right - 2;

      mp.sprite.setPosition(nx, ny);
      body.updateFromGameObject();
      body.setVelocity(deltaX / Math.max(dt, 0.001), deltaY / Math.max(dt, 0.001));

      if (playerStandingOn) {
        playerSprite.x += deltaX;
        if (deltaY !== 0) {
          playerSprite.y += deltaY;
          pBody.updateFromGameObject();
        }
      }
    }

    // Update gently tilting platforms using delta time (culled off-screen)
    this.rotTime += dt;
    const rotAngle = Math.sin(this.rotTime * 1.8) * 0.09;
    for (let i = 0; i < this.rotatingPlatforms.length; i++) {
      const rp = this.rotatingPlatforms[i];
      if (rp.x >= viewMinX && rp.x <= viewMaxX) {
        rp.rotation = rotAngle;
      }
    }

    // Update falling / crumbling platforms
    for (let i = 0; i < this.fallingPlatforms.length; i++) {
      const fp = this.fallingPlatforms[i];
      const fBody = fp.sprite.body as Phaser.Physics.Arcade.Body;
      if (!fp.triggered) {
        if (fp.originX < viewMinX || fp.originX > viewMaxX) continue;
        if (
          (pBody.blocked.down || pBody.touching.down) &&
          Math.abs(pBody.bottom - fBody.top) <= 15 &&
          pBody.right > fBody.left + 2 &&
          pBody.left < fBody.right - 2
        ) {
          fp.triggered = true;
          fp.timer = 0.65;
        }
      } else if (fp.timer > 0) {
        fp.timer -= dt;
        fp.sprite.x = fp.originX + (Math.random() * 4 - 2);
        if (fp.timer <= 0) {
          fp.sprite.setVisible(false);
          fBody.enable = false;
          fp.respawnTimer = 2.8;
        }
      } else if (fp.respawnTimer > 0) {
        fp.respawnTimer -= dt;
        if (fp.respawnTimer <= 0) {
          fp.triggered = false;
          fp.sprite.setPosition(fp.originX, fp.originY);
          fp.sprite.setVisible(true);
          fBody.enable = true;
          fBody.updateFromGameObject();
        }
      }
    }
  }

  public destroy(): void {
    this.movingPlatforms = [];
    this.fallingPlatforms = [];
    this.rotatingPlatforms = [];
    this.surfaceSpans = [];
  }
}
