import Phaser from 'phaser';
import { ENEMIES, ENEMY_MAP } from '../data/enemies';
import { EnemyDefinition, EnemyId } from '../types';
import { getIllustratedEnemyFrames } from './IllustratedAssetPipeline';

export const ENEMY_FRAME_SIZE = 112;
export const ENEMY_FRAME_COUNT = 6; // 0-2 move/idle, 3-4 attack, 5 hurt

export function drawEnemyFrame(
  ctx: CanvasRenderingContext2D,
  enemy: EnemyDefinition,
  frame: number,
  cx: number,
  cy: number,
  scale = 1
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const bob = Math.sin((frame / 3) * Math.PI) * 3.8;
  const isAttack = frame === 3 || frame === 4;
  const isHurt = frame === 5;

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.beginPath();
  ctx.ellipse(0, 34, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);
  if (isHurt) {
    ctx.rotate(-0.22);
    ctx.filter = 'brightness(1.5)';
  }

  ctx.lineWidth = 2.8;
  ctx.strokeStyle = '#18100c';

  const id = enemy.id;
  const bodyGrad = ctx.createLinearGradient(0, -24, 0, 24);
  bodyGrad.addColorStop(0, enemy.primaryColor);
  bodyGrad.addColorStop(1, enemy.secondaryColor);

  if (id === 'flying_bat' || id === 'flying_dinosaur' || id === 'giant_flying' || id === 'dark_fiend' || id === 'sky_guardian') {
    const wingY = frame % 2 === 0 ? -18 : 11;
    for (const dir of [-1, 1]) {
      const wg = ctx.createLinearGradient(0, 0, dir * 40, wingY);
      wg.addColorStop(0, enemy.primaryColor);
      wg.addColorStop(1, enemy.secondaryColor);
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dir * 30, wingY - 18, dir * 42, wingY + 6);
      ctx.quadraticCurveTo(dir * 26, 14, dir * 14, 6);
      ctx.quadraticCurveTo(dir * 8, 12, 0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Wing membrane ribs
      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(dir * 8, 2);
      ctx.lineTo(dir * 31, wingY + 4);
      ctx.stroke();
      ctx.strokeStyle = '#18100c';
      ctx.lineWidth = 2.8;
    }

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 2, 18, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Belly highlight
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(3, 6, 10, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    if (id === 'flying_dinosaur' || id === 'giant_flying') {
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.moveTo(10, -4);
      ctx.lineTo(34, 3);
      ctx.lineTo(10, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Head crest
      ctx.fillStyle = enemy.primaryColor;
      ctx.beginPath();
      ctx.moveTo(-2, -16);
      ctx.lineTo(-18, -28);
      ctx.lineTo(4, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      for (const dir of [-1, 1]) {
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.moveTo(dir * 6, -13);
        ctx.lineTo(dir * 14, -29);
        ctx.lineTo(dir * 14, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  } else if (id === 'poison_plant') {
    // Thorny vine stalk
    ctx.fillStyle = enemy.secondaryColor;
    ctx.beginPath();
    ctx.roundRect(-8, 4, 16, 28, 5);
    ctx.fill();
    ctx.stroke();
    // Serrated base leaves
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.ellipse(dir * 16, 26, 13, 6.5, dir * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Carnivorous flower head with jagged jaw petals
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, -10, isAttack ? 23 : 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Fangs inside mouth
    ctx.fillStyle = '#ffffff';
    for (let fx = -8; fx <= 8; fx += 8) {
      ctx.beginPath();
      ctx.moveTo(fx - 3, 2);
      ctx.lineTo(fx, 9);
      ctx.lineTo(fx + 3, 2);
      ctx.closePath();
      ctx.fill();
    }
    // Luminous venom spots
    ctx.fillStyle = enemy.eyeColor;
    ctx.beginPath();
    ctx.arc(-8, -18, 4, 0, Math.PI * 2);
    ctx.arc(9, -15, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'giant_spider' || id === 'sand_scorpion') {
    ctx.strokeStyle = '#18100c';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      const legOffset = (frame % 2 === 0 ? 1 : -1) * i * 4;
      ctx.beginPath();
      ctx.moveTo(-10, 6);
      ctx.lineTo(-28, 10 + i * 7 + legOffset);
      ctx.lineTo(-34, 28);
      ctx.moveTo(10, 6);
      ctx.lineTo(28, 10 + i * 7 - legOffset);
      ctx.lineTo(34, 28);
      ctx.stroke();
    }
    ctx.lineWidth = 2.8;
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 7, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (id === 'sand_scorpion') {
      ctx.beginPath();
      ctx.moveTo(-14, 2);
      ctx.quadraticCurveTo(-34, -24, -8, -32);
      ctx.lineWidth = 7;
      ctx.strokeStyle = enemy.secondaryColor;
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(-5, -32, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#18100c';
      ctx.stroke();
    }
  } else if (id === 'jungle_crawler' || id === 'armored_beetle') {
    // Segmented shell with specular chitin highlight
    ctx.fillStyle = enemy.secondaryColor;
    ctx.beginPath();
    ctx.roundRect(-26, 2, 52, 23, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, 4, 22, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Specular shell gloss
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(-6, -9, 9, 4, -0.3, 0, Math.PI * 2);
    ctx.fill();

    if (id === 'armored_beetle') {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(16, 4);
      ctx.lineTo(35, -9);
      ctx.lineTo(18, 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#18100c';
    for (let x = -18; x <= 18; x += 12) {
      ctx.beginPath();
      ctx.arc(x + (frame % 2 === 0 ? 3 : -3), 27, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'crystal_creature' || id === 'ice_creature') {
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(22, -8);
    ctx.lineTo(16, 24);
    ctx.lineTo(-16, 24);
    ctx.lineTo(-22, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(9, 4);
    ctx.lineTo(-7, 4);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'giant_dinosaur') {
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(-3, 8, 24, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Tail
    ctx.beginPath();
    ctx.moveTo(-18, 10);
    ctx.lineTo(-42, -2);
    ctx.lineTo(-22, 21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Jaw
    ctx.beginPath();
    ctx.roundRect(-2, -28, 34, 23, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (let tx = 8; tx <= 26; tx += 5) {
      ctx.beginPath();
      ctx.moveTo(tx, -5);
      ctx.lineTo(tx + 2.5, 2);
      ctx.lineTo(tx + 5, -5);
      ctx.fill();
    }
  } else {
    // Detailed Bipedal Trolls, Stone/Desert/Ancient Guardians, Knights, Yetis, Lava/Shadow Beasts
    ctx.fillStyle = enemy.secondaryColor;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect(dir * 9 - 5, 16, 12, 16, 4);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(-22, -18, 44, 38, 13);
    ctx.fill();
    ctx.stroke();

    // Chest armor / stone rune
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.roundRect(-14, -10, 28, 14, 6);
    ctx.fill();

    if (id === 'dark_knight' || id === 'desert_guardian' || id === 'ancient_guardian') {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-8, -18);
      ctx.lineTo(0, -33);
      ctx.lineTo(8, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (id === 'fire_creature' || id === 'lava_beast') {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(-14, -18);
      ctx.lineTo(-6, -34);
      ctx.lineTo(2, -20);
      ctx.lineTo(10, -33);
      ctx.lineTo(16, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Expressive Glowing Monster Eyes + Angry Brow
  ctx.fillStyle = enemy.eyeColor;
  for (const ex of [0, 12]) {
    ctx.beginPath();
    ctx.arc(ex, -5, 4.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#18100c';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#18100c';
    ctx.beginPath();
    ctx.arc(ex + 1.2, -5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + 0.3, -6.4, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = enemy.eyeColor;
  }

  ctx.restore();
}

export function generateAllEnemyTextures(scene: Phaser.Scene): void {
  for (const enemy of ENEMIES) {
    const key = `enemy_${enemy.id}`;
    if (scene.textures.exists(key)) continue;

    const tex = scene.textures.createCanvas(
      key,
      ENEMY_FRAME_SIZE * ENEMY_FRAME_COUNT,
      ENEMY_FRAME_SIZE
    );
    if (!tex) continue;
    const ctx = tex.getContext();
    ctx.clearRect(0, 0, ENEMY_FRAME_SIZE * ENEMY_FRAME_COUNT, ENEMY_FRAME_SIZE);

    for (let f = 0; f < ENEMY_FRAME_COUNT; f++) {
      drawEnemyFrame(
        ctx,
        enemy,
        f,
        f * ENEMY_FRAME_SIZE + ENEMY_FRAME_SIZE / 2,
        ENEMY_FRAME_SIZE / 2 + 8,
        1.0
      );
      tex.add(f, 0, f * ENEMY_FRAME_SIZE, 0, ENEMY_FRAME_SIZE, ENEMY_FRAME_SIZE);
    }
    tex.refresh();

    if (!scene.anims.exists(`${key}_move`)) {
      scene.anims.create({
        key: `${key}_move`,
        frames: scene.anims.generateFrameNumbers(key, { start: 0, end: 2 }),
        frameRate: 7,
        repeat: -1,
      });
    }
    if (!scene.anims.exists(`${key}_attack`)) {
      scene.anims.create({
        key: `${key}_attack`,
        frames: scene.anims.generateFrameNumbers(key, { start: 3, end: 4 }),
        frameRate: 10,
        repeat: 0,
      });
    }
    if (!scene.anims.exists(`${key}_hurt`)) {
      scene.anims.create({
        key: `${key}_hurt`,
        frames: scene.anims.generateFrameNumbers(key, { start: 5, end: 5 }),
        frameRate: 8,
        repeat: 0,
      });
    }
  }
}

export function renderEnemyToCanvas(
  canvas: HTMLCanvasElement,
  enemyId: EnemyId,
  frame = 0
): void {
  const def = ENEMY_MAP[enemyId];
  const ctx = canvas.getContext('2d');
  if (!def || !ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const hdFrames = getIllustratedEnemyFrames(enemyId);
  if (hdFrames && hdFrames.length > 0) {
    const src = hdFrames[frame % hdFrames.length] || hdFrames[0];
    const pad = Math.round(Math.min(canvas.width, canvas.height) * 0.08);
    const scale = Math.min(
      (canvas.width - pad * 2) / src.width,
      (canvas.height - pad * 2) / src.height
    );
    const dw = src.width * scale;
    const dh = src.height * scale;
    ctx.drawImage(src, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
    return;
  }

  const scale = Math.min(canvas.width, canvas.height) / ENEMY_FRAME_SIZE;
  drawEnemyFrame(ctx, def, frame, canvas.width / 2, canvas.height / 2 + 6 * scale, scale);
}
