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

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.solidPlatforms = scene.physics.add.staticGroup();
    this.oneWayPlatforms = scene.physics.add.staticGroup();
    this.icePlatforms = scene.physics.add.staticGroup();
    this.movingGroup = scene.physics.add.group({ allowGravity: false, immovable: true });
    this.pushBoxes = scene.physics.add.group({ bounceX: 0, bounceY: 0, dragX: 900 });
    this.hiddenDoors = scene.physics.add.staticGroup();
  }

  public registerColliders(
    playerSprite: Phaser.Physics.Arcade.Sprite,
    onStandingIce: () => void
  ): void {
    this.scene.physics.add.collider(playerSprite, this.solidPlatforms);
    this.scene.physics.add.collider(playerSprite, this.hiddenDoors);
    this.scene.physics.add.collider(playerSprite, this.icePlatforms, () => {
      const body = playerSprite.body as Phaser.Physics.Arcade.Body;
      if (body.blocked.down) onStandingIce();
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
        return pBody.velocity.y >= platBody.velocity.y - 40 && prevBottom <= platBody.top + tolerance;
      }
    );

    this.scene.physics.add.collider(playerSprite, this.pushBoxes);
    this.scene.physics.add.collider(this.pushBoxes, this.solidPlatforms);
    this.scene.physics.add.collider(this.pushBoxes, this.oneWayPlatforms);
  }

  public update(dt: number, playerSprite: Phaser.Physics.Arcade.Sprite): void {
    const pBody = playerSprite.body as Phaser.Physics.Arcade.Body;

    // Update moving & elevator platforms and carry player cleanly horizontally AND vertically
    for (const mp of this.movingPlatforms) {
      mp.prevX = mp.sprite.x;
      mp.prevY = mp.sprite.y;
      mp.phase += dt * mp.speed;
      const t = (Math.sin(mp.phase) + 1) * 0.5;
      const nx = mp.startX + mp.dx * t;
      const ny = mp.startY + mp.dy * t;
      const deltaX = nx - mp.prevX;
      const deltaY = ny - mp.prevY;

      const body = mp.sprite.body as Phaser.Physics.Arcade.Body;
      const playerStandingOn =
        (pBody.blocked.down || pBody.velocity.y >= -20) &&
        Math.abs(pBody.bottom - body.top) <= 14 &&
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

    // Update gently tilting platforms (visual tilt without corrupting AABB physics)
    for (const rp of this.rotatingPlatforms) {
      rp.rotation = Math.sin(this.scene.time.now * 0.0018) * 0.09;
    }

    // Update falling / crumbling platforms
    for (const fp of this.fallingPlatforms) {
      const fBody = fp.sprite.body as Phaser.Physics.Arcade.Body;
      if (!fp.triggered) {
        if (
          pBody.blocked.down &&
          Math.abs(pBody.bottom - fBody.top) <= 14 &&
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
}
