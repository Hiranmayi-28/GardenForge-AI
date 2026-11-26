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
const singleTexCache: Record<string, THREE.CanvasTexture> = {};

export function getGrassTextures(variant: 'lush_lawn' | 'natural_meadow'): PBRTextureSet {
  const key = `grass_${variant}`;
  if (cache[key]) return cache[key];

  const size = 512;
  const [cColor, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);
  const rand = createSeededRandom(variant === 'lush_lawn' ? 101 : 202);

  ctx.fillStyle = variant === 'lush_lawn' ? '#3a6831' : '#496c37';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  // Macro organic mottling so tiling looks natural
  for (let i = 0; i < 520; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 12 + rand() * 34;
    const shade = rand();
    ctx.fillStyle =
      variant === 'lush_lawn'
        ? shade > 0.5
          ? 'rgba(76, 126, 56, 0.24)'
          : 'rgba(38, 76, 32, 0.24)'
        : shade > 0.55
        ? 'rgba(112, 140, 66, 0.25)'
        : 'rgba(54, 84, 38, 0.24)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const bladeCount = variant === 'lush_lawn' ? 11000 : 8500;
  for (let i = 0; i < bladeCount; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 4 + rand() * 8;
    const angle = (rand() - 0.5) * 0.9;
    const pick = rand();
    if (variant === 'lush_lawn') {
      ctx.strokeStyle =
        pick > 0.72
          ? 'rgba(112, 162, 74, 0.72)'
          : pick > 0.35
          ? 'rgba(64, 114, 50, 0.75)'
          : 'rgba(36, 72, 30, 0.72)';
    } else {
      ctx.strokeStyle =
        pick > 0.78
          ? 'rgba(148, 166, 84, 0.74)'
          : pick > 0.35
          ? 'rgba(84, 122, 58, 0.75)'
          : 'rgba(46, 76, 36, 0.72)';
    }
    ctx.lineWidth = 1 + rand() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(angle) * len, y - Math.cos(angle) * len);
    ctx.stroke();

    const bVal = Math.floor(105 + rand() * 135);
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

  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.8 + rand() * 1.9;
    const g = Math.floor(162 + rand() * 68);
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
    variant === 'slate' ? '#666460' : variant === 'travertine' ? '#dfd5c3' : '#cab99f';
  const grout =
    variant === 'slate' ? '#43413d' : variant === 'travertine' ? '#b5aa96' : '#988972';

  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#363636';
  bCtx.fillRect(0, 0, size, size);

  const rows = variant === 'slate' ? 6 : 4;
  const cols = variant === 'slate' ? 3 : 4;
  const rowH = size / rows;
  const colW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW / 2);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset + 3;
      const y = r * rowH + 3;
      const w = colW - 6;
      const h = rowH - 6;

      const tone = (rand() - 0.5) * 22;
      ctx.fillStyle = base;
      ctx.fillRect(x, y, w, h);
      if (tone > 0) {
        ctx.fillStyle = `rgba(255,250,240,${tone / 100})`;
        ctx.fillRect(x, y, w, h);
      } else {
        ctx.fillStyle = `rgba(35,30,24,${-tone / 100})`;
        ctx.fillRect(x, y, w, h);
      }

      bCtx.fillStyle = `rgb(${Math.floor(185 + tone)},${Math.floor(185 + tone)},${Math.floor(185 + tone)})`;
      bCtx.fillRect(x, y, w, h);
    }
  }

  for (let i = 0; i < 5000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const sz = 1 + rand() * 2.4;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(25,20,16,0.09)';
    ctx.fillRect(x, y, sz, sz);
    const bv = Math.floor(145 + rand() * 80);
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
    tone === 'dark' ? '#573822' : tone === 'teak' ? '#9c6e46' : '#865a37';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 64) {
    ctx.fillStyle = 'rgba(24, 14, 6, 0.58)';
    ctx.fillRect(0, y, size, 3);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, y, size, 3);
  }

  for (let i = 0; i < 1000; i++) {
    const y = rand() * size;
    const len = 60 + rand() * 260;
    const x = rand() * size;
    ctx.strokeStyle =
      rand() > 0.5 ? 'rgba(38, 18, 8, 0.24)' : 'rgba(225, 180, 134, 0.15)';
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + len * 0.3, y + (rand() - 0.5) * 4, x + len * 0.7, y + (rand() - 0.5) * 4, x + len, y);
    ctx.stroke();

    const bv = Math.floor(90 + rand() * 95);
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

  for (let i = 0; i < 720; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const h = 16 + rand() * 56;
    const w = 2 + rand() * 5;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(32, 22, 16, 0.58)' : 'rgba(116, 94, 76, 0.42)';
    ctx.fillRect(x, y, w, h);

    const bv = rand() > 0.45 ? 42 : 202;
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.62)`;
    bCtx.fillRect(x, y, w, h);
  }

  cache[key] = {
    map: configureTexture(cColor, 2, 3, true),
    bumpMap: configureTexture(cBump, 2, 3, false),
  };
  return cache[key];
}

export function getStuccoTextures(): PBRTextureSet {
  const key = 'stucco';
  if (cache[key]) return cache[key];

  const size = 256;
  const [cColor, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);
  const rand = createSeededRandom(1212);

  ctx.fillStyle = '#efeae0';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 4500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const sz = 1 + rand() * 2;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(195,186,170,0.2)';
    ctx.fillRect(x, y, sz, sz);
    const bv = Math.floor(108 + rand() * 44);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, sz, sz);
  }

  cache[key] = {
    map: configureTexture(cColor, 4, 4, true),
    bumpMap: configureTexture(cBump, 4, 4, false),
  };
  return cache[key];
}

export function getAsphaltTextures(): PBRTextureSet {
  const key = 'asphalt';
  if (cache[key]) return cache[key];

  const size = 512;
  const [cColor, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);
  const rand = createSeededRandom(1313);

  ctx.fillStyle = '#3b3e42';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 14000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const sz = 1 + rand() * 1.8;
    const g = Math.floor(42 + rand() * 42);
    ctx.fillStyle = `rgb(${g},${g + 1},${g + 3})`;
    ctx.fillRect(x, y, sz, sz);
    const bv = Math.floor(85 + rand() * 90);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, sz, sz);
  }

  cache[key] = {
    map: configureTexture(cColor, 10, 2, true),
    bumpMap: configureTexture(cBump, 10, 2, false),
  };
  return cache[key];
}

export function getConcreteTextures(repeatX = 6, repeatY = 2): PBRTextureSet {
  const key = `concrete_${repeatX}_${repeatY}`;
  if (cache[key]) return cache[key];

  const size = 256;
  const [cColor, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);
  const rand = createSeededRandom(1414);

  ctx.fillStyle = '#c8c5bc';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);

  // Expansion joint
  ctx.fillStyle = 'rgba(70,68,62,0.35)';
  ctx.fillRect(size - 3, 0, 3, size);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(size - 3, 0, 3, size);

  for (let i = 0; i < 3500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const sz = 1 + rand() * 2;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(55,55,50,0.09)';
    ctx.fillRect(x, y, sz, sz);
    const bv = Math.floor(110 + rand() * 50);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, sz, sz);
  }

  cache[key] = {
    map: configureTexture(cColor, repeatX, repeatY, true),
    bumpMap: configureTexture(cBump, repeatX, repeatY, false),
  };
  return cache[key];
}

export function getPoolTileTextures(): PBRTextureSet {
  const key = 'pool_tiles';
  if (cache[key]) return cache[key];

  const size = 256;
  const [cColor, ctx] = makeCanvas(size);
  const [cBump, bCtx] = makeCanvas(size);
  const rand = createSeededRandom(1515);

  ctx.fillStyle = '#1c6d87';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, size, size);

  const step = 16;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const shade = rand();
      ctx.fillStyle =
        shade > 0.65 ? '#268aa8' : shade > 0.3 ? '#1c7794' : '#16607a';
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      bCtx.fillStyle = '#d4d4d4';
      bCtx.fillRect(x + 1, y + 1, step - 2, step - 2);
    }
  }

  cache[key] = {
    map: configureTexture(cColor, 4, 8, true),
    bumpMap: configureTexture(cBump, 4, 8, false),
  };
  return cache[key];
}

export function getWaterCausticTexture(): THREE.CanvasTexture {
  if (singleTexCache['water_caustic']) return singleTexCache['water_caustic'];

  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const rand = createSeededRandom(1616);

  ctx.fillStyle = '#125e75';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 95; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 24;
    ctx.strokeStyle = 'rgba(150, 238, 255, 0.28)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.5 + rand() * 0.6), rand() * Math.PI, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = configureTexture(canvas, 3, 6, true);
  singleTexCache['water_caustic'] = tex;
  return tex;
}

export function getWaterRippleBump(): THREE.CanvasTexture {
  if (singleTexCache['water_ripple']) return singleTexCache['water_ripple'];

  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const rand = createSeededRandom(2025);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 12 + rand() * 28;
    const ry = 6 + rand() * 14;
    const grad = ctx.createRadialGradient(x, y, 1, x, y, rx);
    grad.addColorStop(0, 'rgba(235,235,235,0.48)');
    grad.addColorStop(0.5, 'rgba(85,85,85,0.28)');
    grad.addColorStop(1, 'rgba(128,128,128,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = configureTexture(canvas, 4, 4, false);
  singleTexCache['water_ripple'] = tex;
  return tex;
}

export type FoliageVariant = 'deciduous' | 'maple' | 'shrub' | 'palm' | 'vine';

/**
 * Generate an alpha-cutout botanical leaf spray texture for airy, light-filtering
 * trees and shrubs (eliminating solid spherical/icosahedral foliage blobs).
 */
export function getFoliageLeafTexture(variant: FoliageVariant): THREE.CanvasTexture {
  const key = `foliage_${variant}`;
  if (singleTexCache[key]) return singleTexCache[key];

  const size = 512;
  const [canvas, ctx] = makeCanvas(size);
  const rand = createSeededRandom(
    variant === 'maple'
      ? 3101
      : variant === 'palm'
      ? 3202
      : variant === 'shrub'
      ? 3303
      : variant === 'vine'
      ? 3404
      : 3001
  );

  ctx.clearRect(0, 0, size, size);

  const palettes: Record<FoliageVariant, string[]> = {
    deciduous: ['#25532c', '#2e6837', '#3a7a42', '#4a8f4d', '#589c54'],
    maple: ['#781c1c', '#942626', '#ad332b', '#c24638', '#d15a47'],
    shrub: ['#27542c', '#336a37', '#3f7c41', '#4d8e4b'],
    palm: ['#2d6431', '#3b7b3e', '#4b8f48', '#5aa154'],
    vine: ['#2d5e2e', '#3c773a', '#4d8c46', '#61a154'],
  };
  const colors = palettes[variant];

  if (variant === 'palm') {
    // Draw a realistic feathery palm frond along horizontal center
    ctx.strokeStyle = '#4e7c38';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(20, size * 0.5);
    ctx.quadraticCurveTo(size * 0.55, size * 0.44, size - 16, size * 0.55);
    ctx.stroke();

    for (let i = 0; i < 36; i++) {
      const t = i / 35;
      const bx = 42 + t * (size - 75);
      const by = size * 0.48 + Math.sin(t * Math.PI) * -14;
      const len = (1 - Math.abs(t - 0.42) * 0.85) * 165;

      for (const side of [-1, 1]) {
        ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(
          bx + len * 0.45,
          by + side * len * 0.48,
          bx + len * 0.85,
          by + side * len * 0.92
        );
        ctx.quadraticCurveTo(bx + len * 0.3, by + side * len * 0.35, bx + 10, by);
        ctx.fill();
      }
    }
  } else {
    // Subtle twigs radiating from center
    ctx.strokeStyle = 'rgba(72, 54, 40, 0.7)';
    ctx.lineWidth = 4;
    for (let b = 0; b < 6; b++) {
      const ang = (b / 6) * Math.PI * 2 + rand() * 0.4;
      ctx.beginPath();
      ctx.moveTo(size / 2, size / 2);
      ctx.lineTo(size / 2 + Math.cos(ang) * 140, size / 2 + Math.sin(ang) * 140);
      ctx.stroke();
    }

    const leafCount = variant === 'shrub' ? 75 : 90;
    for (let i = 0; i < leafCount; i++) {
      const rad = Math.pow(rand(), 0.62) * 195;
      const ang = rand() * Math.PI * 2;
      const lx = size / 2 + Math.cos(ang) * rad;
      const ly = size / 2 + Math.sin(ang) * rad;
      const leafSize = (variant === 'shrub' ? 24 : 30) + rand() * 24;
      const leafRot = ang + (rand() - 0.5) * 1.1;

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(leafRot);
      ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
      ctx.beginPath();
      if (variant === 'maple') {
        // Multi-lobed maple silhouette
        ctx.moveTo(0, -leafSize * 0.7);
        ctx.lineTo(leafSize * 0.25, -leafSize * 0.25);
        ctx.lineTo(leafSize * 0.65, -leafSize * 0.2);
        ctx.lineTo(leafSize * 0.3, leafSize * 0.15);
        ctx.lineTo(leafSize * 0.45, leafSize * 0.6);
        ctx.lineTo(0, leafSize * 0.35);
        ctx.lineTo(-leafSize * 0.45, leafSize * 0.6);
        ctx.lineTo(-leafSize * 0.3, leafSize * 0.15);
        ctx.lineTo(-leafSize * 0.65, -leafSize * 0.2);
        ctx.lineTo(-leafSize * 0.25, -leafSize * 0.25);
        ctx.closePath();
      } else {
        // Tapered organic leaf blade
        ctx.moveTo(0, -leafSize * 0.65);
        ctx.quadraticCurveTo(leafSize * 0.46, 0, 0, leafSize * 0.65);
        ctx.quadraticCurveTo(-leafSize * 0.46, 0, 0, -leafSize * 0.65);
      }
      ctx.fill();
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  singleTexCache[key] = tex;
  return tex;
}

export function getGrassTuftTexture(): THREE.CanvasTexture {
  if (singleTexCache['grass_tuft']) return singleTexCache['grass_tuft'];

  const size = 128;
  const [canvas, ctx] = makeCanvas(size);
  const rand = createSeededRandom(4444);

  ctx.clearRect(0, 0, size, size);

  for (let i = 0; i < 16; i++) {
    const bx = 22 + rand() * (size - 44);
    const tipX = bx + (rand() - 0.5) * 38;
    const tipY = 14 + rand() * 44;
    const shade = rand();
    ctx.strokeStyle =
      shade > 0.65 ? '#5c9447' : shade > 0.3 ? '#477a38' : '#35612a';
    ctx.lineWidth = 3 + rand() * 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx, size - 2);
    ctx.quadraticCurveTo((bx + tipX) / 2, (size + tipY) / 2, tipX, tipY);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  singleTexCache['grass_tuft'] = tex;
  return tex;
}
