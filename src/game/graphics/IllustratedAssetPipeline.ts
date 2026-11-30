import Phaser from 'phaser';
import { HeroAnimState, HeroId } from '../types';

export const HD_HERO_SIZE = 144;
export const HD_MONSTER_SIZE = 128;

export const HD_HERO_ANIM_FRAMES: Record<
  HeroAnimState,
  { frames: number[]; frameRate: number; repeat: number }
> = {
  idle: { frames: [0, 0, 1], frameRate: 3, repeat: -1 },
  walk: { frames: [1, 0, 1, 2], frameRate: 9, repeat: -1 },
  run: { frames: [2, 1], frameRate: 12, repeat: -1 },
  jump: { frames: [3], frameRate: 8, repeat: 0 },
  doubleJump: { frames: [4], frameRate: 10, repeat: 0 },
  fall: { frames: [5], frameRate: 8, repeat: 0 },
  land: { frames: [1], frameRate: 12, repeat: 0 },
  attack: { frames: [6, 6], frameRate: 14, repeat: 0 },
  special: { frames: [4, 6], frameRate: 12, repeat: 0 },
  hurt: { frames: [8], frameRate: 8, repeat: 0 },
  victory: { frames: [7, 7], frameRate: 6, repeat: -1 },
};

export const HD_WORLD1_ENEMY_IDS = new Set([
  'jungle_crawler',
  'flying_bat',
  'poison_plant',
  'armored_beetle',
  'giant_spider',
  'forest_troll',
]);

export const ASSET_URLS: Record<string, string> = {
  raw_w1_panorama: '/src/assets/images/w1_jungle_panorama_1795880940432.jpg',
  raw_w1_hero_sheet: '/src/assets/images/w1_hero_sheet_1795880940305.jpg',
  raw_w1_monster_sheet: '/src/assets/images/w1_monster_sheet_1795880941800.jpg',
  raw_w1_props_atlas: '/src/assets/images/w1_props_atlas_1795880941696.jpg',
  raw_w1_platforms_atlas: '/src/assets/images/w1_platforms_atlas_1795880942552.jpg',
  raw_w1_foreground: '/src/assets/images/w1_foreground_foliage_1795880943230.jpg',
};

// Cached transparent canvases for React UI portraits & bestiary previews
const heroFrameCache: HTMLCanvasElement[] = [];
const enemyFrameCache = new Map<string, HTMLCanvasElement[]>();

export function getIllustratedHeroFrames(heroId: HeroId): HTMLCanvasElement[] | null {
  if (heroId !== 'jungle_explorer' || heroFrameCache.length === 0) return null;
  return heroFrameCache;
}

export function getIllustratedEnemyFrames(enemyId: string): HTMLCanvasElement[] | null {
  return enemyFrameCache.get(enemyId) ?? null;
}

export function queueIllustratedAssets(scene: Phaser.Scene): void {
  if (scene.textures.exists('hd_w1_plat_grass') && scene.textures.exists('hd_hero_jungle_explorer')) {
    return;
  }
  for (const [key, url] of Object.entries(ASSET_URLS)) {
    if (!scene.textures.exists(key)) {
      scene.load.image(key, url);
    }
  }
}

/**
 * Flood-fills from all 4 borders to remove exterior white backdrop, removes enclosed interior
 * white pockets (e.g., between rope bridge strands, tree branches, vines) above `minPocketArea`
 * while preserving small eye sclera / teeth highlights, and applies 1px anti-fringe feathering.
 */
function removeWhiteBackground(
  imgData: ImageData,
  lumThreshold = 224,
  minPocketArea = 120
): void {
  const { width: w, height: h, data } = imgData;
  const total = w * h;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isBg = (idx: number, thresh = lumThreshold, maxSat = 34): boolean => {
    const p = idx * 4;
    if (data[p + 3] === 0) return false;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const lum = (r + g + b) / 3;
    return lum >= thresh && max - min <= maxSat;
  };

  const enqueue = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    if (isBg(idx)) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) enqueue(x - 1, y);
    if (x + 1 < w) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y + 1 < h) enqueue(x, y + 1);
  }

  // Remove enclosed pure-white background pockets (e.g., rope gaps, branch holes, vine loops)
  const pocketVisited = new Uint8Array(total);
  const compQueue = new Int32Array(total);
  for (let i = 0; i < total; i++) {
    if (pocketVisited[i] || data[i * 4 + 3] === 0) continue;
    if (!isBg(i, 234, 22)) continue;

    let ch = 0;
    let ct = 0;
    pocketVisited[i] = 1;
    compQueue[ct++] = i;

    while (ch < ct) {
      const idx = compQueue[ch++];
      const x = idx % w;
      const y = (idx - x) / w;
      if (x > 0) {
        const n = idx - 1;
        if (!pocketVisited[n] && data[n * 4 + 3] > 0 && isBg(n, 232, 24)) {
          pocketVisited[n] = 1;
          compQueue[ct++] = n;
        }
      }
      if (x + 1 < w) {
        const n = idx + 1;
        if (!pocketVisited[n] && data[n * 4 + 3] > 0 && isBg(n, 232, 24)) {
          pocketVisited[n] = 1;
          compQueue[ct++] = n;
        }
      }
      if (y > 0) {
        const n = idx - w;
        if (!pocketVisited[n] && data[n * 4 + 3] > 0 && isBg(n, 232, 24)) {
          pocketVisited[n] = 1;
          compQueue[ct++] = n;
        }
      }
      if (y + 1 < h) {
        const n = idx + w;
        if (!pocketVisited[n] && data[n * 4 + 3] > 0 && isBg(n, 232, 24)) {
          pocketVisited[n] = 1;
          compQueue[ct++] = n;
        }
      }
    }

    if (ct >= minPocketArea) {
      for (let k = 0; k < ct; k++) {
        data[compQueue[k] * 4 + 3] = 0;
      }
    }
  }

  // 1px anti-fringe edge feathering to eliminate JPEG white halos
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const p = idx * 4;
      if (data[p + 3] === 0) continue;

      const hasTransparentNeighbor =
        data[(idx - 1) * 4 + 3] === 0 ||
        data[(idx + 1) * 4 + 3] === 0 ||
        data[(idx - w) * 4 + 3] === 0 ||
        data[(idx + w) * 4 + 3] === 0;

      if (hasTransparentNeighbor) {
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const lum = (r + g + b) / 3;
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        if (lum > 186 && sat < 40) {
          data[p + 3] = Math.max(0, Math.round((232 - lum) * 2.8));
        }
      }
    }
  }
}

function getTightAlphaBounds(imgData: ImageData): { minX: number; minY: number; maxX: number; maxY: number } {
  const { width: w, height: h, data } = imgData;
  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return { minX: 0, minY: 0, maxX: w - 1, maxY: h - 1 };
  }
  return { minX, minY, maxX, maxY };
}

function extractRegionCanvas(
  sourceImg: HTMLImageElement,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  lumThreshold = 222,
  minPocketArea = 120
): HTMLCanvasElement {
  const sx = Math.floor(rx * sourceImg.width);
  const sy = Math.floor(ry * sourceImg.height);
  const sw = Math.max(1, Math.floor(rw * sourceImg.width));
  const sh = Math.max(1, Math.floor(rh * sourceImg.height));

  const temp = document.createElement('canvas');
  temp.width = sw;
  temp.height = sh;
  const tctx = temp.getContext('2d', { willReadFrequently: true })!;
  tctx.drawImage(sourceImg, sx, sy, sw, sh, 0, 0, sw, sh);

  const imgData = tctx.getImageData(0, 0, sw, sh);
  removeWhiteBackground(imgData, lumThreshold, minPocketArea);
  tctx.putImageData(imgData, 0, 0);

  const bounds = getTightAlphaBounds(imgData);
  const cw = bounds.maxX - bounds.minX + 1;
  const ch = bounds.maxY - bounds.minY + 1;

  const cropped = document.createElement('canvas');
  cropped.width = cw;
  cropped.height = ch;
  const cctx = cropped.getContext('2d')!;
  cctx.drawImage(temp, bounds.minX, bounds.minY, cw, ch, 0, 0, cw, ch);
  return cropped;
}

function registerCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  canvas: HTMLCanvasElement
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, canvas.width, canvas.height);
  if (!tex) return;
  tex.getContext().drawImage(canvas, 0, 0);
  tex.refresh();
}

function createMirroredHorizontalStrip(
  source: HTMLCanvasElement,
  targetH: number
): HTMLCanvasElement {
  const targetW = Math.max(1, Math.round((source.width / source.height) * targetH));
  const canvas = document.createElement('canvas');
  canvas.width = targetW * 2;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(source, 0, 0, targetW, targetH);
  ctx.save();
  ctx.translate(targetW * 2, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(source, 0, 0, targetW, targetH);
  ctx.restore();
  return canvas;
}

export function processIllustratedAssets(scene: Phaser.Scene): string[] {
  if (scene.textures.exists('hd_w1_plat_grass') && scene.textures.exists('hd_hero_jungle_explorer')) {
    return [];
  }
  const missing: string[] = [];
  for (const key of Object.keys(ASSET_URLS)) {
    if (!scene.textures.exists(key)) {
      missing.push(key);
    }
  }
  if (missing.length > 0) return missing;

  // 1. Seamless Mirror-Looped Jungle Panorama (capped <= 2048px wide for mobile WebGL efficiency)
  if (!scene.textures.exists('hd_w1_panorama')) {
    const img = scene.textures.get('raw_w1_panorama').getSourceImage() as HTMLImageElement;
    const targetH = 680;
    const targetW = Math.min(1024, Math.round((img.width / img.height) * targetH));
    const canvas = document.createElement('canvas');
    canvas.width = targetW * 2;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0, targetW, targetH);
    ctx.save();
    ctx.translate(targetW * 2, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0, targetW, targetH);
    ctx.restore();
    registerCanvasTexture(scene, 'hd_w1_panorama', canvas);
  }

  // 2. Seamless Transparent Foreground Foliage Layer (clears enclosed vine loops too!)
  if (!scene.textures.exists('hd_w1_foreground')) {
    const img = scene.textures.get('raw_w1_foreground').getSourceImage() as HTMLImageElement;
    const cropped = extractRegionCanvas(img, 0, 0.22, 1, 0.78, 224, 1);
    const canvas = createMirroredHorizontalStrip(cropped, 260);
    registerCanvasTexture(scene, 'hd_w1_foreground', canvas);
  }

  // 3. Kaelen (Jungle Explorer) 9-Frame Illustrated Sprite Sheet (144x144 per frame)
  if (!scene.textures.exists('hd_hero_jungle_explorer')) {
    const img = scene.textures.get('raw_w1_hero_sheet').getSourceImage() as HTMLImageElement;
    const rows = [
      { y: 0.015, h: 0.278 },
      { y: 0.34, h: 0.28 },
      { y: 0.678, h: 0.28 },
    ];
    const cols = [
      { x: 0.02, w: 0.31 },
      { x: 0.34, w: 0.32 },
      { x: 0.67, w: 0.31 },
    ];

    const sheetTex = scene.textures.createCanvas(
      'hd_hero_jungle_explorer',
      HD_HERO_SIZE * 9,
      HD_HERO_SIZE
    );
    if (sheetTex) {
      const sctx = sheetTex.getContext();
      heroFrameCache.length = 0;
      let idx = 0;
      for (const r of rows) {
        for (const c of cols) {
          const poseCanvas = extractRegionCanvas(img, c.x, r.y, c.w, r.h, 220, 110);
          heroFrameCache.push(poseCanvas);
          const scale = Math.min(
            (HD_HERO_SIZE - 14) / poseCanvas.width,
            (HD_HERO_SIZE - 12) / poseCanvas.height
          );
          const dw = poseCanvas.width * scale;
          const dh = poseCanvas.height * scale;
          const dx = idx * HD_HERO_SIZE + (HD_HERO_SIZE - dw) / 2;
          const dy = idx === 4 ? (HD_HERO_SIZE - dh) / 2 : HD_HERO_SIZE - 6 - dh;
          sctx.drawImage(poseCanvas, dx, dy, dw, dh);
          sheetTex.add(idx, 0, idx * HD_HERO_SIZE, 0, HD_HERO_SIZE, HD_HERO_SIZE);
          idx++;
        }
      }
      sheetTex.refresh();

      for (const [animName, cfg] of Object.entries(HD_HERO_ANIM_FRAMES)) {
        const animKey = `hd_hero_jungle_explorer_${animName}`;
        if (!scene.anims.exists(animKey)) {
          scene.anims.create({
            key: animKey,
            frames: scene.anims.generateFrameNumbers('hd_hero_jungle_explorer', {
              frames: cfg.frames,
            }),
            frameRate: cfg.frameRate,
            repeat: cfg.repeat,
          });
        }
      }
    }
  }

  // 4. World 1 Monsters (6 Species extracted from Illustrated Monster Sheet!)
  if (!scene.textures.exists('hd_enemy_jungle_crawler')) {
    const img = scene.textures.get('raw_w1_monster_sheet').getSourceImage() as HTMLImageElement;
    const monsterDefs: {
      id: string;
      cells: { x: number; y: number; w: number; h: number }[];
    }[] = [
      { id: 'jungle_crawler', cells: [{ x: 0.01, y: 0.02, w: 0.32, h: 0.29 }] },
      { id: 'flying_bat', cells: [{ x: 0.33, y: 0.02, w: 0.34, h: 0.30 }] },
      { id: 'poison_plant', cells: [{ x: 0.67, y: 0.02, w: 0.32, h: 0.31 }] },
      {
        id: 'armored_beetle',
        cells: [
          { x: 0.01, y: 0.34, w: 0.32, h: 0.30 },
          { x: 0.01, y: 0.65, w: 0.32, h: 0.32 },
        ],
      },
      {
        id: 'giant_spider',
        cells: [
          { x: 0.33, y: 0.34, w: 0.34, h: 0.30 },
          { x: 0.33, y: 0.65, w: 0.34, h: 0.32 },
        ],
      },
      {
        id: 'forest_troll',
        cells: [
          { x: 0.67, y: 0.34, w: 0.32, h: 0.30 },
          { x: 0.67, y: 0.64, w: 0.32, h: 0.34 },
        ],
      },
    ];

    for (const m of monsterDefs) {
      const key = `hd_enemy_${m.id}`;
      const frames = m.cells.map((c) => extractRegionCanvas(img, c.x, c.y, c.w, c.h, 222, 110));
      enemyFrameCache.set(m.id, frames);
      const frameCount = 3;
      const tex = scene.textures.createCanvas(key, HD_MONSTER_SIZE * frameCount, HD_MONSTER_SIZE);
      if (!tex) continue;
      const ctx = tex.getContext();

      for (let f = 0; f < frameCount; f++) {
        const src = f === 2 && frames[1] ? frames[1] : frames[0];
        const scale = Math.min(
          (HD_MONSTER_SIZE - 14) / src.width,
          (HD_MONSTER_SIZE - 14) / src.height
        );
        const dw = src.width * scale;
        const dh = src.height * scale * (f === 1 ? 0.94 : 1.0);
        const dx = f * HD_MONSTER_SIZE + (HD_MONSTER_SIZE - dw) / 2;
        const dy = HD_MONSTER_SIZE - 6 - dh;
        ctx.drawImage(src, dx, dy, dw, dh);
        tex.add(f, 0, f * HD_MONSTER_SIZE, 0, HD_MONSTER_SIZE, HD_MONSTER_SIZE);
      }
      tex.refresh();

      if (!scene.anims.exists(`${key}_move`)) {
        scene.anims.create({
          key: `${key}_move`,
          frames: scene.anims.generateFrameNumbers(key, { frames: [0, 1] }),
          frameRate: 5,
          repeat: -1,
        });
      }
      if (!scene.anims.exists(`${key}_attack`)) {
        scene.anims.create({
          key: `${key}_attack`,
          frames: scene.anims.generateFrameNumbers(key, { frames: [2, 0] }),
          frameRate: 7,
          repeat: 0,
        });
      }
      if (!scene.anims.exists(`${key}_hurt`)) {
        scene.anims.create({
          key: `${key}_hurt`,
          frames: scene.anims.generateFrameNumbers(key, { frames: [1] }),
          frameRate: 8,
          repeat: 0,
        });
      }
    }
  }

  // 5. World 1 Props Atlas (all interior holes cleared!)
  if (!scene.textures.exists('hd_w1_tree')) {
    const img = scene.textures.get('raw_w1_props_atlas').getSourceImage() as HTMLImageElement;
    registerCanvasTexture(scene, 'hd_w1_tree', extractRegionCanvas(img, 0.01, 0.01, 0.51, 0.52, 224, 1));
    registerCanvasTexture(scene, 'hd_w1_ruin', extractRegionCanvas(img, 0.53, 0.02, 0.46, 0.50, 224, 1));
    registerCanvasTexture(scene, 'hd_w1_bush', extractRegionCanvas(img, 0.01, 0.55, 0.54, 0.44, 224, 1));
    registerCanvasTexture(scene, 'hd_w1_chest', extractRegionCanvas(img, 0.57, 0.62, 0.41, 0.36, 224, 1));
  }

  // 6. World 1 Platforms Atlas (Grassy Slab + Seamless Top Cap + Subsoil + Rope Bridge + Runic Stone)
  if (!scene.textures.exists('hd_w1_plat_grass')) {
    const img = scene.textures.get('raw_w1_platforms_atlas').getSourceImage() as HTMLImageElement;
    const grassSlab = extractRegionCanvas(img, 0.01, 0.02, 0.98, 0.33, 224, 1);
    const bridge = extractRegionCanvas(img, 0.01, 0.36, 0.98, 0.27, 224, 1);
    const stone = extractRegionCanvas(img, 0.01, 0.65, 0.98, 0.33, 224, 1);

    registerCanvasTexture(scene, 'hd_w1_plat_grass', grassSlab);
    registerCanvasTexture(scene, 'hd_w1_plat_bridge', bridge);
    registerCanvasTexture(scene, 'hd_w1_plat_stone', stone);

    // Seamless horizontal mirrored top grass cap for tiling long solid platforms
    const capTrim = document.createElement('canvas');
    const trimX = Math.round(grassSlab.width * 0.06);
    const trimW = Math.max(1, grassSlab.width - trimX * 2);
    capTrim.width = trimW;
    capTrim.height = grassSlab.height;
    capTrim.getContext('2d')!.drawImage(grassSlab, trimX, 0, trimW, grassSlab.height, 0, 0, trimW, grassSlab.height);
    registerCanvasTexture(scene, 'hd_w1_plat_grass_strip', createMirroredHorizontalStrip(capTrim, 96));

    // Seamless subsoil rock/earth stratum extracted from the lower band of the grass slab
    const soilSrcY = Math.round(grassSlab.height * 0.52);
    const soilSrcH = Math.max(1, Math.round(grassSlab.height * 0.38));
    const soilCrop = document.createElement('canvas');
    soilCrop.width = trimW;
    soilCrop.height = soilSrcH;
    soilCrop
      .getContext('2d')!
      .drawImage(grassSlab, trimX, soilSrcY, trimW, soilSrcH, 0, 0, trimW, soilSrcH);
    const soilTile = createMirroredHorizontalStrip(soilCrop, 72);
    const soilVert = document.createElement('canvas');
    soilVert.width = soilTile.width;
    soilVert.height = soilTile.height * 2;
    const svCtx = soilVert.getContext('2d')!;
    svCtx.drawImage(soilTile, 0, 0);
    svCtx.save();
    svCtx.translate(0, soilVert.height);
    svCtx.scale(1, -1);
    svCtx.drawImage(soilTile, 0, 0);
    svCtx.restore();
    registerCanvasTexture(scene, 'hd_w1_subsoil', soilVert);
  }

  // Release large raw JPEG source images after baking all crisp sprite sheets & atlases
  for (const rawKey of Object.keys(ASSET_URLS)) {
    if (scene.textures.exists(rawKey)) {
      scene.textures.remove(rawKey);
    }
  }

  return [];
}
