import Phaser from 'phaser';
import { HEROES, HERO_MAP } from '../data/characters';
import { HeroAnimState, HeroDefinition, HeroId } from '../types';
import { getIllustratedHeroFrames } from './IllustratedAssetPipeline';

export const HERO_FRAME_SIZE = 128;
export const HERO_ANIM_FRAMES = 24;

// Frame layout across 24 frames:
// 0-1: idle, 2-5: walk, 6-9: run, 10: jump, 11: doubleJump, 12: fall, 13: land
// 14-16: attack, 17-19: special, 20-21: hurt, 22-23: victory
export const HERO_ANIM_RANGES: Record<HeroAnimState, { start: number; end: number; frameRate: number; repeat: number }> = {
  idle: { start: 0, end: 1, frameRate: 4, repeat: -1 },
  walk: { start: 2, end: 5, frameRate: 10, repeat: -1 },
  run: { start: 6, end: 9, frameRate: 14, repeat: -1 },
  jump: { start: 10, end: 10, frameRate: 8, repeat: 0 },
  doubleJump: { start: 11, end: 11, frameRate: 10, repeat: 0 },
  fall: { start: 12, end: 12, frameRate: 8, repeat: 0 },
  land: { start: 13, end: 13, frameRate: 12, repeat: 0 },
  attack: { start: 14, end: 16, frameRate: 16, repeat: 0 },
  special: { start: 17, end: 19, frameRate: 14, repeat: 0 },
  hurt: { start: 20, end: 21, frameRate: 10, repeat: 0 },
  victory: { start: 22, end: 23, frameRate: 6, repeat: -1 },
};

function shadedRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  colorTop: string,
  colorBot: string,
  stroke = '#1b1109',
  lineWidth = 2.6
): void {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, colorTop);
  g.addColorStop(1, colorBot);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

function darkenHex(hex: string, amount = 0.25): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, Math.round(((num >> 16) & 255) * (1 - amount)));
  const g = Math.max(0, Math.round(((num >> 8) & 255) * (1 - amount)));
  const b = Math.max(0, Math.round((num & 255) * (1 - amount)));
  return `rgb(${r},${g},${b})`;
}

function lightenHex(hex: string, amount = 0.2): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.round(((num >> 16) & 255) + (255 - ((num >> 16) & 255)) * amount));
  const g = Math.min(255, Math.round(((num >> 8) & 255) + (255 - ((num >> 8) & 255)) * amount));
  const b = Math.min(255, Math.round((num & 255) + (255 - (num & 255)) * amount));
  return `rgb(${r},${g},${b})`;
}

export function drawHeroFrame(
  ctx: CanvasRenderingContext2D,
  hero: HeroDefinition,
  frameIndex: number,
  cx: number,
  cy: number,
  scale = 1
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Frame kinematics
  let bobY = 0;
  let tilt = 0;
  let legStride = 0;
  let armSwing = 0;
  let squashX = 1;
  let squashY = 1;
  let isAttack = false;
  let isSpecial = false;
  let isHurt = false;
  let isVictory = false;
  let isSpin = false;

  if (frameIndex <= 1) {
    bobY = frameIndex === 0 ? 0 : 2.2;
    armSwing = frameIndex === 0 ? 1 : -1;
  } else if (frameIndex <= 5) {
    const p = ((frameIndex - 2) / 4) * Math.PI * 2;
    bobY = Math.abs(Math.sin(p)) * -4;
    legStride = Math.sin(p) * 12;
    armSwing = -Math.sin(p) * 11;
  } else if (frameIndex <= 9) {
    const p = ((frameIndex - 6) / 4) * Math.PI * 2;
    bobY = Math.abs(Math.sin(p)) * -6;
    tilt = 0.14;
    legStride = Math.sin(p) * 17;
    armSwing = -Math.sin(p) * 15;
  } else if (frameIndex === 10) {
    bobY = -6;
    squashX = 0.92;
    squashY = 1.09;
    legStride = 9;
    armSwing = -16;
  } else if (frameIndex === 11) {
    bobY = -7;
    isSpin = true;
    tilt = -0.3;
    squashX = 0.95;
    squashY = 1.06;
  } else if (frameIndex === 12) {
    bobY = 2;
    tilt = -0.06;
    legStride = -6;
    armSwing = -13;
  } else if (frameIndex === 13) {
    bobY = 6;
    squashX = 1.16;
    squashY = 0.85;
  } else if (frameIndex >= 14 && frameIndex <= 16) {
    isAttack = true;
    tilt = 0.18;
    armSwing = (frameIndex - 14) * 10;
  } else if (frameIndex >= 17 && frameIndex <= 19) {
    isSpecial = true;
    bobY = frameIndex === 18 ? -5 : 0;
    squashX = frameIndex === 18 ? 1.08 : 1;
  } else if (frameIndex >= 20 && frameIndex <= 21) {
    isHurt = true;
    tilt = -0.22;
    bobY = frameIndex === 20 ? -3 : 3;
  } else {
    isVictory = true;
    bobY = frameIndex === 22 ? -6 : 0;
    armSwing = -20;
  }

  // Soft elliptical drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 48, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bobY);
  ctx.rotate(tilt);
  ctx.scale(squashX, squashY);

  const isHeavy = hero.id === 'forest_warrior' || hero.id === 'wild_guardian';
  const isSlim = hero.id === 'sky_princess' || hero.id === 'crystal_hero';
  const torsoW = isHeavy ? 34 : isSlim ? 25 : 28;
  const torsoH = isHeavy ? 32 : 29;
  const headR = isHeavy ? 17.5 : 17;

  // Background Wings / Scarf / Cape / Crystal Halo
  if (hero.id === 'sky_princess') {
    const wingSpan = isSpecial ? 36 : 24;
    const wingY = isSpecial ? -14 : -4;
    for (const dir of [-1, 1]) {
      const wg = ctx.createLinearGradient(0, -10, dir * (16 + wingSpan), wingY + 12);
      wg.addColorStop(0, '#ffffff');
      wg.addColorStop(0.6, '#fef3c7');
      wg.addColorStop(1, '#f472b6');
      ctx.fillStyle = wg;
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(dir * 6, 2);
      ctx.quadraticCurveTo(dir * (18 + wingSpan), wingY - 18, dir * (14 + wingSpan), wingY + 12);
      ctx.quadraticCurveTo(dir * 16, 16, dir * 6, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Feather vane detail
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(dir * 12, 3);
      ctx.lineTo(dir * (10 + wingSpan * 0.75), wingY);
      ctx.stroke();
    }
  } else if (hero.id === 'shadow_ninja') {
    // Layered flowing silk ninja scarf
    const sg = ctx.createLinearGradient(-4, -6, -38, 12);
    sg.addColorStop(0, hero.accentColor);
    sg.addColorStop(1, '#701a75');
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.quadraticCurveTo(-28 - (isAttack ? 10 : 0), -10 + Math.sin(frameIndex) * 5, -38, 4);
    ctx.lineTo(-27, 14);
    ctx.quadraticCurveTo(-16, 4, -4, 5);
    ctx.closePath();
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#18100c';
    ctx.stroke();
  } else if (hero.id === 'jungle_explorer') {
    // Explorer backpack & rolled bedroll on back
    shadedRoundedRect(ctx, -20, -4, 13, 22, 5, '#b45309', '#78350f');
    shadedRoundedRect(ctx, -21, -8, 14, 7, 3, '#facc15', '#ca8a04');
  } else if (hero.id === 'crystal_hero') {
    // Radiant crystal capelet & floating shards
    ctx.fillStyle = hero.accentColor;
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 2;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * 19, -8);
      ctx.lineTo(dir * 28, -22);
      ctx.lineTo(dir * 31, -4);
      ctx.lineTo(dir * 23, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Back Arm (with sleeve & glove)
  ctx.save();
  ctx.translate(-torsoW * 0.44, -2);
  ctx.rotate((-armSwing * 0.05) - 0.16);
  shadedRoundedRect(ctx, -5, 0, 10, 14, 4, hero.primaryColor, darkenHex(hero.primaryColor));
  shadedRoundedRect(ctx, -4.5, 11, 9, 10, 4, hero.skinColor, darkenHex(hero.skinColor, 0.15));
  ctx.restore();

  // Legs & Detailed Boots with soles and cuffs
  for (const leg of [-1, 1]) {
    ctx.save();
    ctx.translate(leg * (isHeavy ? 9 : 6.5), 18);
    ctx.rotate(leg * legStride * 0.05);
    // Trouser leg
    shadedRoundedRect(ctx, -5.5, 0, 11, 15, 4, hero.secondaryColor, darkenHex(hero.secondaryColor));
    // Boot cuff
    shadedRoundedRect(ctx, -6, 11, 12, 5, 2, '#92400e', '#78350f', '#1b1109', 1.8);
    // Stitched boot
    shadedRoundedRect(ctx, -6, 14, 14, 9, 4, '#5c3317', '#3b200d');
    // Boot sole
    ctx.fillStyle = '#1c120b';
    ctx.fillRect(-6, 21, 14, 3);
    ctx.restore();
  }

  // Torso / Layered Adventure Tunic
  shadedRoundedRect(
    ctx,
    -torsoW / 2,
    -8,
    torsoW,
    torsoH,
    10,
    lightenHex(hero.primaryColor, 0.14),
    darkenHex(hero.primaryColor, 0.2)
  );

  // Inner tunic highlight + hero-specific costume trim
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.ellipse(-torsoW * 0.14, 1, torsoW * 0.24, torsoH * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  if (hero.id === 'jungle_explorer') {
    // Open adventure vest lapels + diagonal satchel strap + brass belt
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-11, -7);
    ctx.lineTo(11, 16);
    ctx.stroke();
    shadedRoundedRect(ctx, -torsoW / 2 - 1, 13, torsoW + 2, 6, 2, '#92400e', '#5c2d0c');
    shadedRoundedRect(ctx, -4, 12, 8, 8, 2, '#fef08a', '#d97706');
  } else if (hero.id === 'forest_warrior') {
    shadedRoundedRect(ctx, -12, -2, 24, 15, 5, '#b45309', '#78350f');
    ctx.fillStyle = hero.accentColor;
    ctx.beginPath();
    ctx.arc(0, 5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hero.id === 'sky_princess') {
    ctx.beginPath();
    ctx.moveTo(-12, 9);
    ctx.lineTo(-18, 26);
    ctx.lineTo(18, 26);
    ctx.lineTo(12, 9);
    ctx.closePath();
    const sg = ctx.createLinearGradient(0, 9, 0, 26);
    sg.addColorStop(0, '#fffbeb');
    sg.addColorStop(1, '#f472b6');
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#1b1109';
    ctx.stroke();
    shadedRoundedRect(ctx, -12, 7, 24, 5, 2, '#fef08a', '#d97706');
  } else if (hero.id === 'shadow_ninja') {
    ctx.strokeStyle = hero.accentColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(10, 14);
    ctx.moveTo(10, -5);
    ctx.lineTo(-10, 14);
    ctx.stroke();
    shadedRoundedRect(ctx, -torsoW / 2, 13, torsoW, 5, 2, '#d946ef', '#86198f');
  } else if (hero.id === 'crystal_hero') {
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(8, 6);
    ctx.lineTo(0, 15);
    ctx.lineTo(-8, 6);
    ctx.closePath();
    ctx.fillStyle = '#e0f2fe';
    ctx.fill();
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (hero.id === 'wild_guardian') {
    // Plush fur pelt collar & studded belt
    shadedRoundedRect(ctx, -20, -10, 40, 10, 5, '#fef3c7', '#d97706');
    shadedRoundedRect(ctx, -16, 13, 32, 7, 3, '#292524', '#0c0a09');
  }

  // Sculpted Cartoon Head & Face
  ctx.save();
  ctx.translate(0, -23);

  // Head base gradient
  const hg = ctx.createRadialGradient(-4, -5, 3, 0, 0, headR + 2);
  hg.addColorStop(0, lightenHex(hero.skinColor, 0.18));
  hg.addColorStop(1, darkenHex(hero.skinColor, 0.14));
  ctx.beginPath();
  ctx.arc(0, 0, headR, 0, Math.PI * 2);
  ctx.fillStyle = hg;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#1b1109';
  ctx.stroke();

  if (hero.id === 'shadow_ninja') {
    ctx.beginPath();
    ctx.arc(0, 0, headR + 0.5, 0, Math.PI * 2);
    ctx.fillStyle = hero.primaryColor;
    ctx.fill();
    ctx.stroke();
    shadedRoundedRect(ctx, -11, -6, 23, 10, 4, hero.skinColor, darkenHex(hero.skinColor, 0.12), '#1b1109', 1.8);
  } else {
    // Warm rosy cheek highlight
    ctx.fillStyle = 'rgba(244, 114, 182, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-5, 5, 3.5, 2, 0, 0, Math.PI * 2);
    ctx.ellipse(11, 5, 3.5, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expressive Detailed Eyes (sclera, iris, pupil, dual catchlights, brow)
  const eyeY = -1.5;
  for (const ex of [-1.5, 8]) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, 4.0, isHurt ? 1.8 : 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#1b1109';
    ctx.stroke();

    // Iris
    const irisColor =
      hero.id === 'crystal_hero'
        ? '#0284c7'
        : hero.id === 'sky_princess'
          ? '#2563eb'
          : hero.id === 'shadow_ninja'
            ? '#9333ea'
            : '#15803d';
    ctx.fillStyle = irisColor;
    ctx.beginPath();
    ctx.arc(ex + 1.1, eyeY + 0.3, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(ex + 1.3, eyeY + 0.3, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Dual Catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + 0.2, eyeY - 1.3, 1.0, 0, Math.PI * 2);
    ctx.arc(ex + 2.0, eyeY + 1.2, 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Eyebrow
    ctx.strokeStyle = hero.hairColor;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(ex - 3.2, eyeY - 6.2 + (isAttack ? 1.5 : 0));
    ctx.lineTo(ex + 3.8, eyeY - 6.5 - (isHurt ? 1.5 : 0));
    ctx.stroke();
  }

  // Nose & Mouth
  if (hero.id !== 'shadow_ninja') {
    ctx.fillStyle = darkenHex(hero.skinColor, 0.22);
    ctx.beginPath();
    ctx.arc(4.2, 3.2, 1.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (isHurt) {
      ctx.arc(3.5, 8.5, 3, 0, Math.PI * 2);
    } else if (isVictory || frameIndex <= 1) {
      ctx.arc(3.5, 6.2, 4.8, 0.15, Math.PI - 0.15);
    } else {
      ctx.moveTo(0, 7.2);
      ctx.lineTo(7, 6.8);
    }
    ctx.stroke();
  }

  // Detailed Hair & Signature Headgear
  if (hero.id === 'jungle_explorer') {
    // Tousled bangs peeking beneath wide explorer hat
    ctx.fillStyle = hero.hairColor;
    ctx.beginPath();
    ctx.moveTo(-14, -7);
    ctx.quadraticCurveTo(-8, -14, -1, -8);
    ctx.quadraticCurveTo(6, -15, 13, -7);
    ctx.closePath();
    ctx.fill();

    // Felt explorer brim + crown + leather strap + leaf feather
    ctx.beginPath();
    ctx.ellipse(0, -12, 24, 5.5, -0.05, 0, Math.PI * 2);
    ctx.fillStyle = '#b45309';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#1b1109';
    ctx.stroke();

    shadedRoundedRect(ctx, -13, -27, 26, 15, 6, '#f59e0b', '#b45309');
    shadedRoundedRect(ctx, -13, -16, 26, 4.5, 1.5, '#15803d', '#064e3b', '#1b1109', 1.6);

    // Emerald Feather Plume
    ctx.fillStyle = '#4ade80';
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-12, -25, 9, 3.6, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hero.id === 'forest_warrior') {
    ctx.fillStyle = hero.hairColor;
    ctx.beginPath();
    ctx.arc(-1, -7, 17.5, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    shadedRoundedRect(ctx, -16, -12, 32, 6, 2.5, hero.accentColor, '#c2410c');
  } else if (hero.id === 'sky_princess') {
    const hairG = ctx.createLinearGradient(0, -18, 0, 12);
    hairG.addColorStop(0, '#fef08a');
    hairG.addColorStop(1, '#f59e0b');
    ctx.fillStyle = hairG;
    ctx.beginPath();
    ctx.arc(-2, -4, 18, Math.PI * 0.72, Math.PI * 2.12);
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#78350f';
    ctx.stroke();

    // Golden Crown Tiara
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#1b1109';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -14);
    ctx.lineTo(-7, -25);
    ctx.lineTo(-1, -18);
    ctx.lineTo(1, -27);
    ctx.lineTo(5, -18);
    ctx.lineTo(11, -24);
    ctx.lineTo(11, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.arc(0.5, -17, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (hero.id === 'shadow_ninja') {
    shadedRoundedRect(ctx, -17, -12, 34, 6.5, 2.5, hero.accentColor, '#701a75');
    shadedRoundedRect(ctx, -5, -13, 11, 7.5, 2, '#e2e8f0', '#94a3b8');
  } else if (hero.id === 'crystal_hero') {
    ctx.fillStyle = hero.hairColor;
    ctx.beginPath();
    ctx.arc(-1, -5, 18, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
    ctx.fillStyle = '#c084fc';
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, -15);
    ctx.lineTo(0, -30);
    ctx.lineTo(6, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hero.id === 'wild_guardian') {
    ctx.fillStyle = hero.hairColor;
    ctx.beginPath();
    ctx.arc(0, -5, 18, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    for (const dir of [-1, 1]) {
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#1b1109';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(dir * 11, -11);
      ctx.quadraticCurveTo(dir * 26, -19, dir * 20, -31);
      ctx.quadraticCurveTo(dir * 15, -20, dir * 7, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

  // Front Arm + Detailed Adventure Weapon
  ctx.save();
  ctx.translate(torsoW * 0.42, -2);
  ctx.rotate((armSwing * 0.06) + (isAttack ? -0.95 : 0.12) + (isVictory ? -1.85 : 0));
  shadedRoundedRect(ctx, -5, 0, 10, 14, 4, hero.primaryColor, darkenHex(hero.primaryColor));
  shadedRoundedRect(ctx, -4.5, 11, 9, 10, 4, hero.skinColor, darkenHex(hero.skinColor, 0.15));

  if (hero.id === 'jungle_explorer') {
    // Explorer Relic Whip / Machete
    shadedRoundedRect(ctx, 0, 15, 5, 6, 2, '#78350f', '#451a03');
    shadedRoundedRect(ctx, 0.5, 20, 4.5, 18, 2, '#fef08a', '#eab308');
  } else if (hero.id === 'forest_warrior') {
    shadedRoundedRect(ctx, 1, 10, 5, 26, 2, '#92400e', '#451a03');
    shadedRoundedRect(ctx, -7, 27, 20, 14, 4, '#cbd5e1', '#64748b');
  } else if (hero.id === 'sky_princess') {
    shadedRoundedRect(ctx, 1, 10, 4, 26, 2, '#fef08a', '#d97706');
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(3, 37, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hero.id === 'shadow_ninja') {
    shadedRoundedRect(ctx, 1, 15, 4, 26, 1.5, '#f8fafc', '#94a3b8');
  } else if (hero.id === 'crystal_hero') {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(3.5, 22, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hero.id === 'wild_guardian') {
    shadedRoundedRect(ctx, 1, 8, 5.5, 28, 2, '#5c3317', '#291404');
    shadedRoundedRect(ctx, -4, 25, 17, 15, 4, '#f87171', '#b91c1c');
  }
  ctx.restore();

  // Dynamic Action Slash & Special Arcs
  if (isAttack) {
    ctx.strokeStyle = hero.accentColor;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(16, -2, 34, -1.05, 1.05);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(18, -2, 30, -0.8, 0.8);
    ctx.stroke();
  }
  if (isSpecial) {
    ctx.strokeStyle = hero.accentColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -4, 44, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (isSpin) {
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, -4, 34, 0.2, Math.PI * 1.45);
    ctx.stroke();
  }

  ctx.restore();
}

export function generateAllHeroTextures(scene: Phaser.Scene): void {
  for (const hero of HEROES) {
    const key = `hero_${hero.id}`;
    if (scene.textures.exists(key)) continue;

    const canvasTex = scene.textures.createCanvas(
      key,
      HERO_FRAME_SIZE * HERO_ANIM_FRAMES,
      HERO_FRAME_SIZE
    );
    if (!canvasTex) continue;
    const ctx = canvasTex.getContext();
    ctx.clearRect(0, 0, HERO_FRAME_SIZE * HERO_ANIM_FRAMES, HERO_FRAME_SIZE);

    for (let f = 0; f < HERO_ANIM_FRAMES; f++) {
      const cx = f * HERO_FRAME_SIZE + HERO_FRAME_SIZE / 2;
      const cy = HERO_FRAME_SIZE / 2 + 8;
      drawHeroFrame(ctx, hero, f, cx, cy, 1.0);
      canvasTex.add(f, 0, f * HERO_FRAME_SIZE, 0, HERO_FRAME_SIZE, HERO_FRAME_SIZE);
    }
    canvasTex.refresh();

    for (const [animName, cfg] of Object.entries(HERO_ANIM_RANGES)) {
      const animKey = `${key}_${animName}`;
      if (!scene.anims.exists(animKey)) {
        scene.anims.create({
          key: animKey,
          frames: scene.anims.generateFrameNumbers(key, { start: cfg.start, end: cfg.end }),
          frameRate: cfg.frameRate,
          repeat: cfg.repeat,
        });
      }
    }
  }
}

const LEGACY_TO_HD_FRAME: number[] = [
  0, 1, // idle
  1, 0, 1, 2, // walk
  2, 1, 2, 1, // run
  3, // jump
  4, // doubleJump
  5, // fall
  1, // land
  6, 6, 6, // attack
  4, 6, 4, // special
  8, 8, // hurt
  7, 7, // victory
];

export function renderHeroToCanvas(
  canvas: HTMLCanvasElement,
  heroId: HeroId,
  frameIndex: number
): void {
  const hero = HERO_MAP[heroId];
  const ctx = canvas.getContext('2d');
  if (!hero || !ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const hdFrames = getIllustratedHeroFrames(heroId);
  if (hdFrames && hdFrames.length >= 9) {
    const hdIdx = LEGACY_TO_HD_FRAME[frameIndex % LEGACY_TO_HD_FRAME.length] ?? 0;
    const src = hdFrames[hdIdx] || hdFrames[0];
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

  const scale = Math.min(canvas.width, canvas.height) / HERO_FRAME_SIZE;
  drawHeroFrame(ctx, hero, frameIndex, canvas.width / 2, canvas.height / 2 + 8 * scale, scale);
}
