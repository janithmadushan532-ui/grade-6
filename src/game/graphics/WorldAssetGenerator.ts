import Phaser from 'phaser';
import { POWERUPS } from '../data/powerups';
import { WORLDS, WORLD_MAP } from '../data/worlds';

function makeCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, w, h);
  draw(ctx);
  tex.refresh();
}

function drawWrapHelper(
  ctx: CanvasRenderingContext2D,
  width: number,
  drawAtOffset: (ox: number) => void
): void {
  drawAtOffset(0);
  drawAtOffset(-width);
  drawAtOffset(width);
}

function drawLeafCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  darkCol: string,
  midCol: string,
  lightCol: string
): void {
  const g = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.3, r * 0.15, cx, cy, r);
  g.addColorStop(0, lightCol);
  g.addColorStop(0.55, midCol);
  g.addColorStop(1, darkCol);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(10, 26, 16, 0.72)';
  ctx.stroke();

  // Individual scalloped outer leaf lobes for painterly silhouette
  ctx.fillStyle = lightCol;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI * 0.85 + (i / 4) * Math.PI * 0.7;
    ctx.beginPath();
    ctx.ellipse(
      cx + Math.cos(a) * (r * 0.65),
      cy + Math.sin(a) * (r * 0.65),
      r * 0.24,
      r * 0.14,
      a,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
}

export function generateCommonWorldAssets(scene: Phaser.Scene): void {
  // Soft glow / dust / leaf particles
  makeCanvasTexture(scene, 'particle_soft', 24, 24, (ctx) => {
    const g = ctx.createRadialGradient(12, 12, 1, 12, 12, 11);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.65)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 24, 24);
  });

  makeCanvasTexture(scene, 'particle_leaf', 28, 28, (ctx) => {
    const g = ctx.createLinearGradient(4, 6, 24, 22);
    g.addColorStop(0, '#86efac');
    g.addColorStop(1, '#16a34a');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(4, 15);
    ctx.quadraticCurveTo(14, 3, 25, 11);
    ctx.quadraticCurveTo(15, 24, 4, 15);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, 14);
    ctx.lineTo(21, 11);
    ctx.stroke();
  });

  // Soft Ground Contact Shadow (cached oval, zero per-frame blur)
  makeCanvasTexture(scene, 'fx_ground_shadow', 76, 24, (ctx) => {
    ctx.save();
    ctx.translate(38, 12);
    ctx.scale(1, 0.32);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 35);
    g.addColorStop(0, 'rgba(4, 10, 8, 0.58)');
    g.addColorStop(0.55, 'rgba(4, 10, 8, 0.28)');
    g.addColorStop(1, 'rgba(4, 10, 8, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Lightweight Ambient Halo Glow (cached once, tinted per crystal/portal/checkpoint)
  makeCanvasTexture(scene, 'fx_sunbeam_glow', 128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
    g.addColorStop(0.42, 'rgba(255, 255, 255, 0.26)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });

  // Cached Power-Up & Shield Ring Aura (eliminates per-frame Graphics.clear())
  makeCanvasTexture(scene, 'fx_power_aura', 96, 96, (ctx) => {
    const g = ctx.createRadialGradient(48, 48, 22, 48, 48, 42);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
    g.addColorStop(0.76, 'rgba(255, 255, 255, 0.22)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(48, 48, 42, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(48, 48, 36, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Cached Vine Rope Texture (anchored top-center, rotated per pendulum step)
  makeCanvasTexture(scene, 'fx_rope_vine', 28, 200, (ctx) => {
    ctx.strokeStyle = '#365314';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(14, 186);
    ctx.stroke();

    ctx.strokeStyle = '#84cc16';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(14, 2);
    ctx.lineTo(14, 186);
    ctx.stroke();

    // Small decorative leaves along vine
    ctx.fillStyle = '#4ade80';
    for (let ly = 34; ly <= 156; ly += 42) {
      const side = ly % 84 === 34 ? -1 : 1;
      ctx.beginPath();
      ctx.ellipse(14 + side * 6, ly, 6, 3, side * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Grab knot / leaf orb at bottom tip
    ctx.fillStyle = '#22c55e';
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(14, 188, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Cached Waterfall Base Foam
  makeCanvasTexture(scene, 'fx_waterfall_foam', 92, 34, (ctx) => {
    ctx.fillStyle = 'rgba(224, 242, 254, 0.82)';
    ctx.beginPath();
    ctx.arc(24, 18, 12, 0, Math.PI * 2);
    ctx.arc(46, 15, 15, 0, Math.PI * 2);
    ctx.arc(68, 18, 12, 0, Math.PI * 2);
    ctx.fill();
  });

  // Collectibles (Gems, Rare Gems, Crystals, Hearts)
  makeCanvasTexture(scene, 'collect_gem', 40, 40, (ctx) => {
    ctx.translate(20, 20);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 19);
    glow.addColorStop(0, 'rgba(52, 211, 153, 0.5)');
    glow.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createLinearGradient(0, -14, 0, 14);
    g.addColorStop(0, '#6ee7b7');
    g.addColorStop(1, '#059669');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(12, -3);
    ctx.lineTo(8, 13);
    ctx.lineTo(-8, 13);
    ctx.lineTo(-12, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(6, -2);
    ctx.lineTo(0, 5);
    ctx.lineTo(-6, -2);
    ctx.closePath();
    ctx.fill();
  });

  makeCanvasTexture(scene, 'collect_rare_gem', 44, 44, (ctx) => {
    ctx.translate(22, 22);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 21);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.6)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createLinearGradient(0, -16, 0, 16);
    g.addColorStop(0, '#fef08a');
    g.addColorStop(1, '#d97706');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(14, 0);
    ctx.lineTo(0, 16);
    ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 9);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
  });

  makeCanvasTexture(scene, 'collect_crystal', 48, 52, (ctx) => {
    ctx.translate(24, 26);
    const g = ctx.createRadialGradient(0, 0, 3, 0, 0, 23);
    g.addColorStop(0, 'rgba(56, 189, 248, 0.72)');
    g.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, Math.PI * 2);
    ctx.fill();

    const cg = ctx.createLinearGradient(-12, -20, 12, 18);
    cg.addColorStop(0, '#e0f2fe');
    cg.addColorStop(0.45, '#38bdf8');
    cg.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = cg;
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.lineTo(13, -5);
    ctx.lineTo(9, 18);
    ctx.lineTo(-9, 18);
    ctx.lineTo(-13, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(6, -4);
    ctx.lineTo(0, 13);
    ctx.closePath();
    ctx.fill();
  });

  makeCanvasTexture(scene, 'collect_heart', 40, 40, (ctx) => {
    ctx.translate(20, 21);
    const hg = ctx.createLinearGradient(0, -14, 0, 12);
    hg.addColorStop(0, '#fb7185');
    hg.addColorStop(1, '#be123c');
    ctx.fillStyle = hg;
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.bezierCurveTo(-17, 2, -16, -14, -6.5, -13);
    ctx.bezierCurveTo(-2, -12, 0, -7, 0, -5);
    ctx.bezierCurveTo(0, -7, 2, -12, 6.5, -13);
    ctx.bezierCurveTo(16, -14, 17, 2, 0, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(-5.5, -5.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
  });

  // 8 Power-up Orbs
  for (const p of POWERUPS) {
    makeCanvasTexture(scene, p.iconKey, 48, 48, (ctx) => {
      ctx.translate(24, 24);
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 23);
      g.addColorStop(0, p.glowColor);
      g.addColorStop(0.68, p.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      if (p.id === 'super_jump') {
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(7, 1);
        ctx.lineTo(2.5, 1);
        ctx.lineTo(2.5, 8);
        ctx.lineTo(-2.5, 8);
        ctx.lineTo(-2.5, 1);
        ctx.lineTo(-7, 1);
        ctx.closePath();
        ctx.fill();
      } else if (p.id === 'temp_flight') {
        ctx.beginPath();
        ctx.moveTo(-9, 3);
        ctx.quadraticCurveTo(-4, -9, 9, -5);
        ctx.quadraticCurveTo(2, 5, -9, 3);
        ctx.fill();
      } else if (p.id === 'magic_shield') {
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(7, -4);
        ctx.lineTo(6, 4);
        ctx.lineTo(0, 9);
        ctx.lineTo(-6, 4);
        ctx.lineTo(-7, -4);
        ctx.closePath();
        ctx.stroke();
      } else if (p.id === 'gem_magnet') {
        ctx.beginPath();
        ctx.arc(0, -2, 6, Math.PI, 0);
        ctx.lineTo(6, 7);
        ctx.moveTo(-6, -2);
        ctx.lineTo(-6, 7);
        ctx.stroke();
      } else if (p.id === 'speed_boost') {
        ctx.beginPath();
        ctx.moveTo(-7, -6);
        ctx.lineTo(2, 0);
        ctx.lineTo(-7, 6);
        ctx.moveTo(0, -6);
        ctx.lineTo(9, 0);
        ctx.lineTo(0, 6);
        ctx.stroke();
      } else if (p.id === 'double_dash') {
        ctx.beginPath();
        ctx.moveTo(-6, -6);
        ctx.lineTo(6, 0);
        ctx.lineTo(-6, 6);
        ctx.fill();
      } else if (p.id === 'invincibility') {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? 8 : 3.5;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
      } else if (p.id === 'ground_smash') {
        ctx.fillRect(-7, -7, 14, 7);
        ctx.fillRect(-2, 0, 4, 8);
      }
    });
  }

  // Interactive Objects (Rich Wood & Brass)
  makeCanvasTexture(scene, 'obj_push_box', 54, 54, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 54);
    g.addColorStop(0, '#b46f3c');
    g.addColorStop(1, '#6c3c19');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#291406';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(2, 2, 50, 50, 7);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#45220a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(8, 8);
    ctx.lineTo(46, 46);
    ctx.moveTo(46, 8);
    ctx.lineTo(8, 46);
    ctx.stroke();
    ctx.strokeRect(8, 8, 38, 38);

    // Brass corner rivets
    ctx.fillStyle = '#facc15';
    for (const [rx, ry] of [[11, 11], [43, 11], [11, 43], [43, 43]]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  makeCanvasTexture(scene, 'obj_break_crate', 50, 50, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 50);
    g.addColorStop(0, '#d98a4e');
    g.addColorStop(1, '#854d20');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#3b1c06';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(2, 2, 46, 46, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(25, 25, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  makeCanvasTexture(scene, 'obj_question_box', 52, 52, (ctx) => {
    // Warm sunlit golden-oak block with brass corner rivets and crisp '?' emblem
    const g = ctx.createLinearGradient(0, 2, 0, 50);
    g.addColorStop(0, '#fde047');
    g.addColorStop(0.5, '#f59e0b');
    g.addColorStop(1, '#b45309');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(2, 2, 48, 48, 8);
    ctx.fill();
    ctx.stroke();

    // Inner recessed bevel
    ctx.strokeStyle = 'rgba(255, 251, 235, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(6, 6, 40, 40, 5);
    ctx.stroke();

    // Corner brass rivets
    ctx.fillStyle = '#78350f';
    for (const [rx, ry] of [[10, 10], [42, 10], [10, 42], [42, 42]]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // '?' mark with crisp dark outline
    ctx.font = '800 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#451a03';
    ctx.strokeText('?', 26, 27);
    ctx.fillStyle = '#fffbeb';
    ctx.fillText('?', 26, 27);
  });

  makeCanvasTexture(scene, 'obj_question_box_used', 52, 52, (ctx) => {
    const g = ctx.createLinearGradient(0, 2, 0, 50);
    g.addColorStop(0, '#78716c');
    g.addColorStop(1, '#44403c');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(2, 2, 48, 48, 8);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(6, 6, 40, 40, 5);
    ctx.stroke();

    ctx.fillStyle = '#292524';
    for (const [rx, ry] of [[10, 10], [42, 10], [10, 42], [42, 42]]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle checkmark indicating already answered
    ctx.strokeStyle = '#a8a29e';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(17, 27);
    ctx.lineTo(23, 33);
    ctx.lineTo(35, 19);
    ctx.stroke();
  });

  makeCanvasTexture(scene, 'obj_chest_closed', 68, 56, (ctx) => {
    const g = ctx.createLinearGradient(0, 12, 0, 52);
    g.addColorStop(0, '#b45309');
    g.addColorStop(1, '#5c2805');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#291404';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(4, 12, 60, 40, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(11, 12, 8, 40);
    ctx.fillRect(49, 12, 8, 40);
    ctx.fillRect(4, 25, 60, 6);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.roundRect(28, 22, 12, 14, 4);
    ctx.fill();
    ctx.stroke();
  });

  makeCanvasTexture(scene, 'obj_chest_open', 68, 60, (ctx) => {
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#291404';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(4, 24, 60, 32, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.roundRect(4, 4, 60, 19, 7);
    ctx.fill();
    ctx.stroke();
    const glow = ctx.createRadialGradient(34, 24, 2, 34, 24, 24);
    glow.addColorStop(0, '#fef08a');
    glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(34, 24, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(25, 25, 9, Math.PI, 0);
    ctx.arc(41, 25, 10, Math.PI, 0);
    ctx.fill();
  });

  makeCanvasTexture(scene, 'obj_switch_off', 46, 38, (ctx) => {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(4, 26, 38, 10, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(23, 26);
    ctx.lineTo(10, 7);
    ctx.stroke();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(10, 7, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });

  makeCanvasTexture(scene, 'obj_switch_on', 46, 38, (ctx) => {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(4, 26, 38, 10, 4);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(23, 26);
    ctx.lineTo(36, 7);
    ctx.stroke();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(36, 7, 5.5, 0, Math.PI * 2);
    ctx.fill();
  });

  makeCanvasTexture(scene, 'obj_checkpoint', 52, 88, (ctx) => {
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 2.5;
    ctx.fillRect(10, 8, 8, 78);
    ctx.strokeRect(10, 8, 8, 78);
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(18, 12);
    ctx.lineTo(47, 23);
    ctx.lineTo(18, 36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  makeCanvasTexture(scene, 'obj_checkpoint_active', 52, 88, (ctx) => {
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 2.5;
    ctx.fillRect(10, 8, 8, 78);
    ctx.strokeRect(10, 8, 8, 78);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(18, 12);
    ctx.lineTo(48, 23);
    ctx.lineTo(18, 36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  makeCanvasTexture(scene, 'obj_spikes', 44, 28, (ctx) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    for (let x = 3; x < 41; x += 13) {
      ctx.beginPath();
      ctx.moveTo(x, 26);
      ctx.lineTo(x + 6.5, 3);
      ctx.lineTo(x + 13, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  });

  makeCanvasTexture(scene, 'obj_icicle', 38, 52, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 50);
    g.addColorStop(0, '#e0f2fe');
    g.addColorStop(1, '#38bdf8');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(4, 2);
    ctx.lineTo(34, 2);
    ctx.lineTo(25, 25);
    ctx.lineTo(19, 49);
    ctx.lineTo(11, 23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  makeCanvasTexture(scene, 'obj_goal_portal', 96, 124, (ctx) => {
    ctx.translate(48, 62);
    const ag = ctx.createLinearGradient(0, -56, 0, 56);
    ag.addColorStop(0, '#94a3b8');
    ag.addColorStop(1, '#334155');
    ctx.fillStyle = ag;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-42, -56, 84, 112, [42, 42, 8, 8]);
    ctx.fill();
    ctx.stroke();

    // Mossy vines on arch
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(-28, -42, 9, 0, Math.PI * 2);
    ctx.arc(-16, -49, 7, 0, Math.PI * 2);
    ctx.arc(28, -36, 8, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createRadialGradient(0, 4, 5, 0, 4, 38);
    g.addColorStop(0, '#fef08a');
    g.addColorStop(0.5, '#22d3ee');
    g.addColorStop(1, '#312e81');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(-26, -38, 52, 88, [26, 26, 4, 4]);
    ctx.fill();
    ctx.stroke();
  });
}

export function generateWorldThemeAssets(scene: Phaser.Scene, worldId: number): void {
  const w = WORLD_MAP[worldId];
  if (!w || scene.textures.exists(`terrain_w${w.id}`)) return;
  const p = w.palette;

  // 0. Lightweight Sky Gradient Texture (4x256 scaled cleanly to exact camera size)
  makeCanvasTexture(scene, `fx_sky_w${w.id}`, 4, 256, (ctx) => {
    const sg = ctx.createLinearGradient(0, 0, 0, 256);
    sg.addColorStop(0, p.skyTop);
    sg.addColorStop(1, p.skyBottom);
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 4, 256);
  });

  // 1. Seamless Drifting Clouds Texture (1024x280)
  makeCanvasTexture(scene, `bg_clouds_w${w.id}`, 1024, 280, (ctx) => {
      const clouds = [
        { x: 140, y: 110, r: 44 },
        { x: 430, y: 78, r: 52 },
        { x: 760, y: 130, r: 46 },
        { x: 960, y: 85, r: 38 },
      ];
      for (const c of clouds) {
        drawWrapHelper(ctx, 1024, (ox) => {
          const cx = c.x + ox;
          const cg = ctx.createLinearGradient(cx, c.y - c.r, cx, c.y + c.r * 0.6);
          cg.addColorStop(0, 'rgba(255,255,255,0.72)');
          cg.addColorStop(1, 'rgba(255,255,255,0.14)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(cx, c.y, c.r, 0, Math.PI * 2);
          ctx.arc(cx - c.r * 0.72, c.y + 10, c.r * 0.68, 0, Math.PI * 2);
          ctx.arc(cx + c.r * 0.78, c.y + 8, c.r * 0.74, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    });

    // 2. Seamless Far Mountain Range + Distant Waterfalls + Mist (1024x520)
    makeCanvasTexture(scene, `bg_far_w${w.id}`, 1024, 520, (ctx) => {
      const peaks = [
        { x: 0, w: 320, h: 310 },
        { x: 240, w: 360, h: 370 },
        { x: 520, w: 300, h: 280 },
        { x: 760, w: 340, h: 350 },
      ];
      const mg = ctx.createLinearGradient(0, 120, 0, 520);
      mg.addColorStop(0, p.farMountains);
      mg.addColorStop(1, p.skyBottom);
      ctx.fillStyle = mg;

      for (const pk of peaks) {
        drawWrapHelper(ctx, 1024, (ox) => {
          const px = pk.x + ox;
          ctx.beginPath();
          ctx.moveTo(px - 30, 520);
          ctx.quadraticCurveTo(px + pk.w * 0.35, 520 - pk.h * 0.88, px + pk.w * 0.5, 520 - pk.h);
          ctx.quadraticCurveTo(px + pk.w * 0.72, 520 - pk.h * 0.7, px + pk.w + 30, 520);
          ctx.closePath();
          ctx.fill();

          // Sunlit mountain ridge highlight
          ctx.fillStyle = 'rgba(255,255,255,0.1)';
          ctx.beginPath();
          ctx.moveTo(px + pk.w * 0.5, 520 - pk.h);
          ctx.quadraticCurveTo(px + pk.w * 0.62, 520 - pk.h * 0.65, px + pk.w * 0.74, 520);
          ctx.lineTo(px + pk.w * 0.52, 520);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = mg;
        });
      }

      // Distant glowing waterfall ribbons in mountain saddle
      const wfGrad = ctx.createLinearGradient(0, 260, 0, 480);
      wfGrad.addColorStop(0, 'rgba(224, 242, 254, 0.55)');
      wfGrad.addColorStop(1, 'rgba(224, 242, 254, 0.05)');
      ctx.fillStyle = wfGrad;
      ctx.fillRect(390, 265, 22, 210);
      ctx.fillRect(885, 290, 16, 190);

      // Soft horizon mist band
      const mist = ctx.createLinearGradient(0, 360, 0, 520);
      mist.addColorStop(0, 'rgba(255,255,255,0)');
      mist.addColorStop(1, 'rgba(255,255,255,0.18)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, 360, 1024, 160);
    });

    // 3. Seamless Mid Forest Canopy / Biome Ridges (1024x480)
    makeCanvasTexture(scene, `bg_mid_w${w.id}`, 1024, 480, (ctx) => {
      // Distant tree trunks
      ctx.fillStyle = p.nearFoliage;
      for (let x = 36; x < 1024; x += 112) {
        ctx.fillRect(x, 150, 26, 330);
      }

      // Lush organic canopy skyline
      const cg = ctx.createLinearGradient(0, 90, 0, 480);
      cg.addColorStop(0, p.midFoliage);
      cg.addColorStop(1, p.nearFoliage);
      ctx.fillStyle = cg;
      for (let x = 0; x < 1024; x += 96) {
        drawWrapHelper(ctx, 1024, (ox) => {
          const rx = x + ox;
          const ry = 175 + Math.sin(x * 0.04) * 32;
          ctx.beginPath();
          ctx.arc(rx + 48, ry, 66, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(rx, ry, 98, 320);
        });
      }

      // Hanging silhouette vines from canopy
      ctx.strokeStyle = p.nearFoliage;
      ctx.lineWidth = 3;
      for (let vx = 60; vx < 1024; vx += 145) {
        ctx.beginPath();
        ctx.moveTo(vx, 120);
        ctx.quadraticCurveTo(vx + 18, 220, vx - 6, 310);
        ctx.stroke();
      }
    });

    // 4. Seamless Foreground Silhouette Foliage (1024x180)
    makeCanvasTexture(scene, `fg_foliage_w${w.id}`, 1024, 180, (ctx) => {
      ctx.fillStyle = p.nearFoliage;
      for (let x = 0; x < 1024; x += 44) {
        drawWrapHelper(ctx, 1024, (ox) => {
          const bx = x + ox;
          ctx.beginPath();
          ctx.moveTo(bx, 180);
          ctx.quadraticCurveTo(bx + 12, 85 + (x % 3) * 14, bx + 28, 125);
          ctx.quadraticCurveTo(bx + 36, 92, bx + 48, 180);
          ctx.closePath();
          ctx.fill();
        });
      }
    });

    // 5. High-Detail Ground Tile (256x256) with stratified stone, roots, mossy overhang & grass tufts
    makeCanvasTexture(scene, `terrain_w${w.id}`, 256, 256, (ctx) => {
      const bg = ctx.createLinearGradient(0, 0, 0, 256);
      bg.addColorStop(0, p.groundBody);
      bg.addColorStop(1, '#1a1109');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 256, 256);

      // Rock strata & buried stones
      for (let i = 0; i < 28; i++) {
        const rx = ((i * 53) % 230) + 12;
        const ry = ((i * 71) % 190) + 50;
        const rw = 14 + (i % 14);
        const rh = 9 + (i % 8);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.ellipse(rx, ry, rw, rh, (i % 5) * 0.25, 0, Math.PI * 2);
        ctx.fill();
      }

      // Underside drop shadow beneath mossy turf
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(0, 24, 256, 12);

      // Rich beveled top turf layer
      const tg = ctx.createLinearGradient(0, 0, 0, 28);
      tg.addColorStop(0, p.groundTop);
      tg.addColorStop(1, p.groundTrim);
      ctx.fillStyle = tg;
      ctx.fillRect(0, 0, 256, 24);

      // Sunlit top rim highlight
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(0, 0, 256, 4);

      // Organic overhanging scalloped turf lobes + tiny grass blades
      ctx.fillStyle = p.groundTrim;
      for (let x = 10; x < 256; x += 24) {
        ctx.beginPath();
        ctx.arc(x, 24, 9 + ((x / 24) % 2) * 3, 0, Math.PI);
        ctx.fill();
      }
      ctx.fillStyle = p.groundTop;
      for (let x = 6; x < 256; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, 4);
        ctx.lineTo(x + 4, -3);
        ctx.lineTo(x + 8, 4);
        ctx.fill();
      }
    });

    // 6. Detailed Hand-Painted Canopy Tree (280x360) with roots, bark texture, branches & 40+ leaf lobes
    makeCanvasTexture(scene, `prop_tree_w${w.id}`, 280, 360, (ctx) => {
      // Trunk & gnarled roots gradient
      const bark = ctx.createLinearGradient(96, 120, 184, 350);
      bark.addColorStop(0, '#7c4d2b');
      bark.addColorStop(0.55, '#5c371d');
      bark.addColorStop(1, '#361e0e');
      ctx.fillStyle = bark;
      ctx.strokeStyle = '#1b0e05';
      ctx.lineWidth = 3;

      ctx.beginPath();
      ctx.moveTo(82, 355);
      ctx.quadraticCurveTo(118, 320, 114, 155);
      ctx.lineTo(66, 108);
      ctx.lineTo(84, 96);
      ctx.lineTo(126, 136);
      ctx.lineTo(154, 136);
      ctx.lineTo(196, 92);
      ctx.lineTo(214, 104);
      ctx.lineTo(166, 155);
      ctx.quadraticCurveTo(162, 320, 198, 355);
      ctx.quadraticCurveTo(162, 344, 140, 355);
      ctx.quadraticCurveTo(118, 344, 82, 355);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bark grooves & mossy patches on trunk
      ctx.strokeStyle = '#2d180a';
      ctx.lineWidth = 2;
      for (const bx of [126, 138, 150]) {
        ctx.beginPath();
        ctx.moveTo(bx, 165);
        ctx.quadraticCurveTo(bx - 4, 240, bx + 3, 325);
        ctx.stroke();
      }

      // Hanging vines from branches
      ctx.strokeStyle = p.groundTrim;
      ctx.lineWidth = 2.8;
      for (const [vx, len] of [[68, 95], [96, 120], [184, 115], [212, 85]]) {
        ctx.beginPath();
        ctx.moveTo(vx, 132);
        ctx.quadraticCurveTo(vx + 8, 132 + len * 0.5, vx - 4, 132 + len);
        ctx.stroke();
        // Tiny leaves along vine
        ctx.fillStyle = p.groundTop;
        for (let ly = 152; ly < 132 + len; ly += 22) {
          ctx.beginPath();
          ctx.ellipse(vx + 3, ly, 6, 3, 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Multi-tiered lush leaf clusters (back shadow -> mid -> sunlit front)
      const clusters = [
        { x: 74, y: 122, r: 44 },
        { x: 206, y: 122, r: 44 },
        { x: 140, y: 84, r: 58 },
        { x: 96, y: 92, r: 42 },
        { x: 184, y: 92, r: 42 },
        { x: 140, y: 54, r: 44 },
        { x: 112, y: 114, r: 34 },
        { x: 168, y: 114, r: 34 },
      ];
      for (const cl of clusters) {
        drawLeafCluster(ctx, cl.x, cl.y, cl.r, p.nearFoliage, p.midFoliage, p.groundTop);
      }

      // Tropical tree blossoms
      ctx.fillStyle = p.ambientLight;
      for (const [fx, fy] of [[92, 84], [156, 62], [190, 108], [122, 118]]) {
        ctx.beginPath();
        ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // 7. Ancient Overgrown Temple Ruins Archway (210x190)
    makeCanvasTexture(scene, `prop_ruins_w${w.id}`, 210, 190, (ctx) => {
      const sg = ctx.createLinearGradient(0, 0, 0, 190);
      sg.addColorStop(0, '#94a3b8');
      sg.addColorStop(1, '#475569');
      ctx.fillStyle = sg;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;

      // Left & right carved pillars
      ctx.beginPath();
      ctx.roundRect(22, 46, 38, 140, 4);
      ctx.roundRect(150, 46, 38, 140, 4);
      // Heavy stone lintel
      ctx.roundRect(10, 16, 190, 36, 6);
      ctx.fill();
      ctx.stroke();

      // Carved glowing runes
      ctx.strokeStyle = p.ambientLight;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(105, 34, 9, 0, Math.PI * 2);
      ctx.moveTo(41, 74);
      ctx.lineTo(41, 144);
      ctx.moveTo(169, 74);
      ctx.lineTo(169, 144);
      ctx.stroke();

      // Overgrown moss & hanging vines on lintel
      drawLeafCluster(ctx, 44, 18, 18, p.nearFoliage, p.midFoliage, p.groundTop);
      drawLeafCluster(ctx, 168, 22, 16, p.nearFoliage, p.midFoliage, p.groundTop);
    });

    // 8. Detailed Bush (136x84) & Mossy Rock (112x72) & Ancient Carved Pillar (68x185)
    makeCanvasTexture(scene, `prop_bush_w${w.id}`, 136, 84, (ctx) => {
      drawLeafCluster(ctx, 38, 52, 26, p.nearFoliage, p.midFoliage, p.groundTop);
      drawLeafCluster(ctx, 98, 52, 26, p.nearFoliage, p.midFoliage, p.groundTop);
      drawLeafCluster(ctx, 68, 42, 32, p.nearFoliage, p.midFoliage, p.groundTop);
      ctx.fillStyle = p.ambientLight;
      for (const [fx, fy] of [[44, 44], [74, 34], [96, 52]]) {
        ctx.beginPath();
        ctx.arc(fx, fy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    makeCanvasTexture(scene, `prop_rock_w${w.id}`, 112, 72, (ctx) => {
      const rg = ctx.createLinearGradient(0, 8, 0, 70);
      rg.addColorStop(0, '#94a3b8');
      rg.addColorStop(1, '#334155');
      ctx.fillStyle = rg;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(10, 68);
      ctx.quadraticCurveTo(18, 18, 52, 14);
      ctx.quadraticCurveTo(92, 12, 102, 68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Moss cap
      ctx.fillStyle = p.groundTop;
      ctx.beginPath();
      ctx.ellipse(48, 19, 26, 8, -0.1, 0, Math.PI * 2);
      ctx.fill();
    });

    makeCanvasTexture(scene, `prop_pillar_w${w.id}`, 68, 185, (ctx) => {
      const sg = ctx.createLinearGradient(10, 0, 58, 0);
      sg.addColorStop(0, '#94a3b8');
      sg.addColorStop(1, '#475569');
      ctx.fillStyle = sg;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.roundRect(12, 16, 44, 164, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(4, 4, 60, 16);
      ctx.strokeRect(4, 4, 60, 16);
      ctx.fillRect(4, 164, 60, 16);
      ctx.strokeRect(4, 164, 60, 16);
      ctx.strokeStyle = p.ambientLight;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(34, 38);
      ctx.lineTo(23, 64);
      ctx.lineTo(45, 92);
      ctx.lineTo(34, 120);
      ctx.stroke();
    });

    // 9. Cached Grass Tuft & Seamless Waterfall Stream (zero per-frame Graphics.clear())
    makeCanvasTexture(scene, `fx_grass_w${w.id}`, 22, 20, (ctx) => {
      ctx.strokeStyle = p.groundTop;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(6, 19);
      ctx.quadraticCurveTo(4, 10, 2, 5);
      ctx.moveTo(11, 19);
      ctx.quadraticCurveTo(11, 9, 12, 2);
      ctx.moveTo(16, 19);
      ctx.quadraticCurveTo(18, 11, 20, 6);
      ctx.stroke();
    });

    makeCanvasTexture(scene, `fx_waterfall_w${w.id}`, 68, 80, (ctx) => {
      ctx.fillStyle = p.waterColor;
      ctx.globalAlpha = 0.62;
      ctx.fillRect(0, 0, 68, 80);
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(20, 0, 28, 80);
      ctx.globalAlpha = 0.78;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(12, 8, 10, 22, 4);
      ctx.roundRect(42, 24, 9, 20, 4);
      ctx.roundRect(12, 48, 10, 22, 4);
      ctx.roundRect(42, 64, 9, 14, 4);
      ctx.fill();
    ctx.globalAlpha = 1;
  });
}

export function generateWorldAssets(scene: Phaser.Scene): void {
  generateCommonWorldAssets(scene);
  for (const w of WORLDS) {
    generateWorldThemeAssets(scene, w.id);
  }
}
