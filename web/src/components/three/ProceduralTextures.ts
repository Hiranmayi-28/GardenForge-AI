import * as THREE from 'three';

function createSeededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

const cache: Record<string, PBRTextureSet> = {};
let waterNormalCache: THREE.CanvasTexture | null = null;

export function getGrassTextures(variant: 'lush_lawn' | 'natural_meadow'): PBRTextureSet {
  const key = `grass_${variant}`;
  if (cache[key]) return cache[key];

  const size = 512;
  const [cColor, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);
  const rand = createSeededRandom(variant === 'lush_lawn' ? 101 : 202);

  // Base soil/turf undertone
  ctx.fillStyle = variant === 'lush_lawn' ? '#3d6b34' : '#4a6e38';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  // Organic turf patches
  for (let i = 0; i < 450; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 28;
    const shade = rand();
    ctx.fillStyle =
      variant === 'lush_lawn'
        ? shade > 0.5
          ? 'rgba(72, 122, 54, 0.28)'
          : 'rgba(42, 82, 36, 0.25)'
        : shade > 0.55
        ? 'rgba(104, 134, 62, 0.28)'
        : 'rgba(56, 86, 40, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Individual grass blade strokes
  const bladeCount = variant === 'lush_lawn' ? 9000 : 7500;
  for (let i = 0; i < bladeCount; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 4 + rand() * 8;
    const angle = (rand() - 0.5) * 0.9;
    const pick = rand();
    if (variant === 'lush_lawn') {
      ctx.strokeStyle =
        pick > 0.72
          ? 'rgba(116, 168, 76, 0.7)'
          : pick > 0.35
          ? 'rgba(66, 118, 52, 0.75)'
          : 'rgba(38, 76, 32, 0.7)';
    } else {
      ctx.strokeStyle =
        pick > 0.78
          ? 'rgba(148, 166, 82, 0.72)'
          : pick > 0.35
          ? 'rgba(84, 124, 58, 0.75)'
          : 'rgba(48, 78, 36, 0.72)';
    }
    ctx.lineWidth = 1 + rand() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(angle) * len, y - Math.cos(angle) * len);
    ctx.stroke();

    const bVal = Math.floor(110 + rand() * 130);
    bCtx.strokeStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.lineWidth = 1.2;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + Math.sin(angle) * len, y - Math.cos(angle) * len);
    bCtx.stroke();
  }

  cache[key] = {
    map: configureTexture(cColor, 10, 10, true),
    bumpMap: configureTexture(cBump, 10, 10, false),
  };
  return cache[key];
}

export function getGravelTextures(): PBRTextureSet {
  const key = 'zen_gravel';
  if (cache[key]) return cache[key];

  const size = 512;
  const [cColor, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);
  const rand = createSeededRandom(303);

  ctx.fillStyle = '#d3cdc0';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Raked Zen lines
  for (let y = 0; y < size; y += 16) {
    ctx.fillStyle = 'rgba(130, 122, 108, 0.22)';
    ctx.fillRect(0, y, size, 6);
    ctx.fillStyle = 'rgba(248, 245, 238, 0.35)';
    ctx.fillRect(0, y + 6, size, 4);

    bCtx.fillStyle = '#555555';
    bCtx.fillRect(0, y, size, 7);
    bCtx.fillStyle = '#c8c8c8';
    bCtx.fillRect(0, y + 7, size, 7);
  }

  // Fine mineral pebbles
  for (let i = 0; i < 6000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.8 + rand() * 1.8;
    const g = Math.floor(165 + rand() * 65);
    ctx.fillStyle = `rgba(${g}, ${g - 4}, ${g - 12}, 0.65)`;
    ctx.fillRect(x, y, r, r);

    const bv = Math.floor(90 + rand() * 145);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, r, r);
  }

  cache[key] = {
    map: configureTexture(cColor, 8, 8, true),
    bumpMap: configureTexture(cBump, 8, 8, false),
  };
  return cache[key];
}

export function getStoneTextures(
  variant: 'limestone' | 'slate' | 'travertine' = 'limestone',
  repeat = 6
): PBRTextureSet {
  const key = `stone_${variant}_${repeat}`;
  if (cache[key]) return cache[key];

  const size = 512;
  const [cColor, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);
  const rand = createSeededRandom(variant === 'slate' ? 404 : variant === 'travertine' ? 505 : 606);

  const base =
    variant === 'slate' ? '#6d6b66' : variant === 'travertine' ? '#dfd5c3' : '#cab99f';
  const grout =
    variant === 'slate' ? '#4a4844' : variant === 'travertine' ? '#b8ad99' : '#9c8c74';

  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, size, size);

  const rows = 4;
  const cols = 4;
  const rowH = size / rows;
  const colW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW / 2);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset + 3;
      const y = r * rowH + 3;
      const w = colW - 6;
      const h = rowH - 6;

      const tone = (rand() - 0.5) * 18;
      ctx.fillStyle = base;
      ctx.fillRect(x, y, w, h);
      if (tone > 0) {
        ctx.fillStyle = `rgba(255,250,240,${tone / 110})`;
        ctx.fillRect(x, y, w, h);
      } else {
        ctx.fillStyle = `rgba(40,35,28,${-tone / 110})`;
        ctx.fillRect(x, y, w, h);
      }

      bCtx.fillStyle = '#c4c4c4';
      bCtx.fillRect(x, y, w, h);
    }
  }

  // Natural mineral grain
  for (let i = 0; i < 4500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const sz = 1 + rand() * 2.5;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(30,25,20,0.08)';
    ctx.fillRect(x, y, sz, sz);
    const bv = Math.floor(150 + rand() * 75);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    bCtx.fillRect(x, y, sz, sz);
  }

  cache[key] = {
    map: configureTexture(cColor, repeat, repeat, true),
    bumpMap: configureTexture(cBump, repeat, repeat, false),
  };
  return cache[key];
}

export function getWoodTextures(tone: 'cedar' | 'teak' | 'dark' = 'cedar'): PBRTextureSet {
  const key = `wood_${tone}`;
  if (cache[key]) return cache[key];

  const size = 512;
  const [cColor, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);
  const rand = createSeededRandom(tone === 'dark' ? 707 : tone === 'teak' ? 808 : 909);

  ctx.fillStyle =
    tone === 'dark' ? '#5e3d26' : tone === 'teak' ? '#9e7048' : '#855936';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  // Plank seams
  for (let y = 0; y < size; y += 64) {
    ctx.fillStyle = 'rgba(28, 16, 8, 0.55)';
    ctx.fillRect(0, y, size, 3);
    bCtx.fillStyle = '#252525';
    bCtx.fillRect(0, y, size, 3);
  }

  // Fibrous wood grain streaks
  for (let i = 0; i < 900; i++) {
    const y = rand() * size;
    const len = 60 + rand() * 240;
    const x = rand() * size;
    ctx.strokeStyle =
      rand() > 0.5 ? 'rgba(42, 22, 10, 0.22)' : 'rgba(220, 175, 130, 0.14)';
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + len * 0.3, y + (rand() - 0.5) * 4, x + len * 0.7, y + (rand() - 0.5) * 4, x + len, y);
    ctx.stroke();

    const bv = Math.floor(95 + rand() * 90);
    bCtx.strokeStyle = `rgba(${bv},${bv},${bv},0.45)`;
    bCtx.lineWidth = 1.2;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x + len, y);
    bCtx.stroke();
  }

  cache[key] = {
    map: configureTexture(cColor, 2, 2, true),
    bumpMap: configureTexture(cBump, 2, 2, false),
  };
  return cache[key];
}

export function getBarkTextures(): PBRTextureSet {
  const key = 'bark';
  if (cache[key]) return cache[key];

  const size = 256;
  const [cColor, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);
  const rand = createSeededRandom(1111);

  ctx.fillStyle = '#533e31';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const h = 18 + rand() * 55;
    const w = 2 + rand() * 5;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(34, 24, 18, 0.55)' : 'rgba(112, 92, 74, 0.4)';
    ctx.fillRect(x, y, w, h);

    const bv = rand() > 0.45 ? 45 : 200;
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.6)`;
    bCtx.fillRect(x, y, w, h);
  }

  cache[key] = {
    map: configureTexture(cColor, 2, 3, true),
    bumpMap: configureTexture(cBump, 2, 3, false),
  };
  return cache[key];
}

export function getWaterRippleBump(): THREE.CanvasTexture {
  if (waterNormalCache) return waterNormalCache;

  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const rand = createSeededRandom(2025);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 12 + rand() * 28;
    const ry = 6 + rand() * 14;
    const grad = ctx.createRadialGradient(x, y, 1, x, y, rx);
    grad.addColorStop(0, 'rgba(230,230,230,0.45)');
    grad.addColorStop(0.5, 'rgba(90,90,90,0.25)');
    grad.addColorStop(1, 'rgba(128,128,128,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  waterNormalCache = configureTexture(canvas, 3, 3, false);
  return waterNormalCache;
}
