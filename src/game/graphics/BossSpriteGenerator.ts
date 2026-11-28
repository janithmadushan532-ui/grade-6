import Phaser from 'phaser';
import { BOSSES } from '../data/bosses';
import { BossDefinition } from '../types';

export const BOSS_FRAME_SIZE = 180;
export const BOSS_FRAME_COUNT = 6; // 0-1 idle, 2-3 attack, 4 rage, 5 hurt

function drawBossFrame(
  ctx: CanvasRenderingContext2D,
  boss: BossDefinition,
  frame: number,
  cx: number,
  cy: number
): void {
  ctx.save();
  ctx.translate(cx, cy);

  const bob = Math.sin((frame / 2) * Math.PI) * 5;
  const isAttack = frame === 2 || frame === 3;
  const isRage = frame === 4;
  const isHurt = frame === 5;

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 68, 52, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);
  if (isHurt) {
    ctx.rotate(-0.12);
    ctx.filter = 'brightness(1.45)';
  }
  if (isRage) {
    ctx.scale(1.06, 1.06);
  }

  ctx.lineWidth = 3.2;
  ctx.strokeStyle = '#140c08';

  // Cape / Wings / Back Silhouette per Boss
  if (boss.id === 'sky_dragon') {
    const wy = frame % 2 === 0 ? -24 : 10;
    ctx.fillStyle = boss.secondaryColor;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(dir * 65, wy - 40, dir * 82, wy + 12);
      ctx.quadraticCurveTo(dir * 40, 20, 0, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (boss.id === 'dark_king' || boss.id === 'sand_emperor') {
    // Flowing royal cape
    ctx.fillStyle = boss.secondaryColor;
    ctx.beginPath();
    ctx.moveTo(-26, -32);
    ctx.lineTo(-56, 58);
    ctx.lineTo(56, 58);
    ctx.lineTo(26, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (boss.id === 'jungle_guardian') {
    // Giant mossy canopy shoulders
    ctx.fillStyle = '#15803d';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(dir * 38, -22, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Legs
  ctx.fillStyle = boss.secondaryColor;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.roundRect(dir * 18 - 11, 32, 22, 34, 6);
    ctx.fill();
    ctx.stroke();
  }

  // Main Torso
  ctx.fillStyle = boss.primaryColor;
  ctx.beginPath();
  ctx.roundRect(-42, -36, 84, 78, 22);
  ctx.fill();
  ctx.stroke();

  // Boss Chest Crest
  ctx.fillStyle = boss.accentColor;
  ctx.beginPath();
  if (boss.id === 'crystal_overlord') {
    ctx.moveTo(0, -24);
    ctx.lineTo(18, 2);
    ctx.lineTo(0, 28);
    ctx.lineTo(-18, 2);
    ctx.closePath();
  } else {
    ctx.arc(0, 2, 16, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();

  // Head & Crown / Horns
  ctx.fillStyle = boss.primaryColor;
  ctx.beginPath();
  ctx.roundRect(-28, -68, 56, 40, 14);
  ctx.fill();
  ctx.stroke();

  // Boss-specific Crown / Antlers / Crest
  ctx.fillStyle = boss.accentColor;
  if (boss.id === 'dark_king' || boss.id === 'sand_emperor' || boss.id === 'crystal_overlord') {
    ctx.beginPath();
    ctx.moveTo(-22, -66);
    ctx.lineTo(-16, -86);
    ctx.lineTo(-5, -72);
    ctx.lineTo(0, -88);
    ctx.lineTo(5, -72);
    ctx.lineTo(16, -86);
    ctx.lineTo(22, -66);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 16, -64);
      ctx.quadraticCurveTo(dir * 42, -84, dir * 32, -52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Glowing Eyes
  ctx.fillStyle = isRage ? '#ef4444' : '#fef08a';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * 11, -50, 6.5, 5, dir * -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#140c08';
    ctx.beginPath();
    ctx.arc(dir * 11, -50, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isRage ? '#ef4444' : '#fef08a';
  }

  // Massive Arms
  const armLift = isAttack ? -28 : isRage ? -16 : 6;
  ctx.fillStyle = boss.secondaryColor;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.roundRect(dir * 42 - 12, -16 + armLift * (dir === -1 ? 1 : 0.6), 24, 44, 10);
    ctx.fill();
    ctx.stroke();
  }

  // Telegraph aura on attack/rage
  if (isAttack || isRage) {
    ctx.strokeStyle = boss.accentColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -6, 72, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function generateAllBossTextures(scene: Phaser.Scene): void {
  for (const boss of BOSSES) {
    const key = `boss_${boss.id}`;
    if (scene.textures.exists(key)) continue;

    const tex = scene.textures.createCanvas(
      key,
      BOSS_FRAME_SIZE * BOSS_FRAME_COUNT,
      BOSS_FRAME_SIZE
    );
    if (!tex) continue;
    const ctx = tex.getContext();
    ctx.clearRect(0, 0, BOSS_FRAME_SIZE * BOSS_FRAME_COUNT, BOSS_FRAME_SIZE);

    for (let f = 0; f < BOSS_FRAME_COUNT; f++) {
      drawBossFrame(
        ctx,
        boss,
        f,
        f * BOSS_FRAME_SIZE + BOSS_FRAME_SIZE / 2,
        BOSS_FRAME_SIZE / 2 + 12
      );
      tex.add(f, 0, f * BOSS_FRAME_SIZE, 0, BOSS_FRAME_SIZE, BOSS_FRAME_SIZE);
    }
    tex.refresh();

    if (!scene.anims.exists(`${key}_idle`)) {
      scene.anims.create({
        key: `${key}_idle`,
        frames: scene.anims.generateFrameNumbers(key, { start: 0, end: 1 }),
        frameRate: 4,
        repeat: -1,
      });
    }
    if (!scene.anims.exists(`${key}_attack`)) {
      scene.anims.create({
        key: `${key}_attack`,
        frames: scene.anims.generateFrameNumbers(key, { start: 2, end: 3 }),
        frameRate: 8,
        repeat: 0,
      });
    }
    if (!scene.anims.exists(`${key}_rage`)) {
      scene.anims.create({
        key: `${key}_rage`,
        frames: scene.anims.generateFrameNumbers(key, { start: 4, end: 4 }),
        frameRate: 6,
        repeat: -1,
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
