import * as THREE from 'three';

const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

function applyOrderedDither(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  levels = 6,
): void {
  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;
  const step = 255 / (levels - 1);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const threshold = (BAYER_4X4[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * step * 0.85;
      data[idx] = Math.max(0, Math.min(255, Math.round((data[idx] + threshold) / step) * step));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round((data[idx + 1] + threshold) / step) * step));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round((data[idx + 2] + threshold) / step) * step));
    }
  }
  ctx.putImageData(img, 0, 0);
}

function makePixelCanvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  ditherLevels = 7,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);
  applyOrderedDither(ctx, size, size, ditherLevels);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export interface Ps1TextureSet {
  sand: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  stone: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  creamPlank: THREE.CanvasTexture;
  darkWood: THREE.CanvasTexture;
  icePlank: THREE.CanvasTexture;
  brokenPlank: THREE.CanvasTexture;
  rope: THREE.CanvasTexture;
  dangerSign: THREE.CanvasTexture;
  obsidian: THREE.CanvasTexture;
  gold: THREE.CanvasTexture;
  bark: THREE.CanvasTexture;
  frond: THREE.CanvasTexture;
  totem: THREE.CanvasTexture;
  waterfall: THREE.CanvasTexture;
  riverWater: THREE.CanvasTexture;
  shoreFoam: THREE.CanvasTexture;
  mudBank: THREE.CanvasTexture;
  lilypad: THREE.CanvasTexture;
  ruinBridge: THREE.CanvasTexture;
  steel: THREE.CanvasTexture;
  carpet: THREE.CanvasTexture;
  rustedWall: THREE.CanvasTexture;
  slime: THREE.CanvasTexture;
  cushion: THREE.CanvasTexture;
  brioFloor: THREE.CanvasTexture;
  toxicBarrel: THREE.CanvasTexture;
  toxicWall: THREE.CanvasTexture;
  persianRug: THREE.CanvasTexture;
  pinstripePortrait: THREE.CanvasTexture;
  pinstripeSuit: THREE.CanvasTexture;
  crateWood: THREE.CanvasTexture;
  crateWumpa: THREE.CanvasTexture;
  crateBounce: THREE.CanvasTexture;
  crateTnt: THREE.CanvasTexture;
  crateTnt3: THREE.CanvasTexture;
  crateTnt2: THREE.CanvasTexture;
  crateTnt1: THREE.CanvasTexture;
  crateNitro: THREE.CanvasTexture;
  crateCheckpoint: THREE.CanvasTexture;
  crateLife: THREE.CanvasTexture;
  crateMask: THREE.CanvasTexture;
  crateHidden: THREE.CanvasTexture;
  crateIron: THREE.CanvasTexture;
  crateSwitch: THREE.CanvasTexture;
  crateTime1: THREE.CanvasTexture;
  crateTime2: THREE.CanvasTexture;
  crateTime3: THREE.CanvasTexture;
  pitFade: THREE.CanvasTexture;
  pitStoneWall: THREE.CanvasTexture;
  pitPillarTop: THREE.CanvasTexture;
  pitPillarSide: THREE.CanvasTexture;
  dirtCliff: THREE.CanvasTexture;
  grassSkirt: THREE.CanvasTexture;
  fernLeaf: THREE.CanvasTexture;
  magentaPlant: THREE.CanvasTexture;
  stoneWheel: THREE.CanvasTexture;
  snow: THREE.CanvasTexture;
  glacierWall: THREE.CanvasTexture;
  marble: THREE.CanvasTexture;
  skyBrick: THREE.CanvasTexture;
  crystalRock: THREE.CanvasTexture;
  crystalSlab: THREE.CanvasTexture;
  aztecRelief: THREE.CanvasTexture;
  sunsetSky: THREE.CanvasTexture;
  sunsetTrim: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  skeletonSilhouette: THREE.CanvasTexture;
  dispose: () => void;
}

function drawCrateBase(
  ctx: CanvasRenderingContext2D,
  s: number,
  bg: string,
  border: string,
  plank: string,
): void {
  // Base recessed panel
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);
  // Crisp wood plank seams & warm highlight slats
  for (let y = 0; y < s; y += 8) {
    ctx.fillStyle = plank;
    ctx.fillRect(0, y, s, 2);
  }
  // Inner X-braced diagonal slats with dark bevel shadow (classic PS1 crate construction)
  ctx.save();
  ctx.lineCap = 'butt';
  ctx.strokeStyle = '#2b1203';
  ctx.lineWidth = Math.max(4, Math.round(s * 0.14));
  ctx.beginPath();
  ctx.moveTo(4, 4);
  ctx.lineTo(s - 4, s - 4);
  ctx.moveTo(s - 4, 4);
  ctx.lineTo(4, s - 4);
  ctx.stroke();

  ctx.strokeStyle = border;
  ctx.lineWidth = Math.max(3, Math.round(s * 0.10));
  ctx.beginPath();
  ctx.moveTo(4, 4);
  ctx.lineTo(s - 4, s - 4);
  ctx.moveTo(s - 4, 4);
  ctx.lineTo(4, s - 4);
  ctx.stroke();
  ctx.restore();

  // Outer raised wooden frame with dark seam & nail rivets
  const rim = Math.max(4, Math.round(s * 0.11));
  ctx.fillStyle = border;
  ctx.fillRect(0, 0, s, rim);
  ctx.fillRect(0, s - rim, s, rim);
  ctx.fillRect(0, 0, rim, s);
  ctx.fillRect(s - rim, 0, rim, s);

  ctx.strokeStyle = '#1f0c02';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, s - 2, s - 2);
  ctx.strokeRect(rim, rim, s - rim * 2, s - rim * 2);

  // Corner iron rivets
  ctx.fillStyle = '#241206';
  for (const px of [3, s - 6]) {
    for (const py of [3, s - 6]) {
      ctx.fillRect(px, py, 3, 3);
    }
  }
}

export function createPs1Textures(): Ps1TextureSet {
  const sand = makePixelCanvasTexture(64, (ctx, s) => {
    // Rich warm PS1 golden-ochre dirt trail with stippled grit, pebbles, and worn shadow mottling
    const grad = ctx.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, '#dc8b26');
    grad.addColorStop(0.5, '#cc7d1c');
    grad.addColorStop(1, '#ba6d16');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 180; i++) {
      const px = (i * 19 + (i % 7) * 5) % s;
      const py = (i * 29 + (i % 5) * 11) % s;
      if (i % 5 === 0) ctx.fillStyle = '#8c4c0b';
      else if (i % 3 === 0) ctx.fillStyle = '#f2ae44';
      else ctx.fillStyle = '#a85f10';
      ctx.fillRect(px, py, (i % 3) + 1, 2);
    }
    // Wavy warm rut/grain ripples matching N. Sanity ground
    ctx.fillStyle = '#99530c';
    for (let y = 6; y < s; y += 16) {
      for (let x = 0; x < s; x += 6) {
        const wy = y + Math.round(Math.sin(x * 0.35 + y) * 2);
        ctx.fillRect(x, wy, 4, 1);
      }
    }
  }, 8);

  const grass = makePixelCanvasTexture(64, (ctx, s) => {
    // Deep mossy olive-emerald jungle turf with bright lime blade highlights
    ctx.fillStyle = '#1f5e12';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 160; i++) {
      const px = (i * 23 + (i % 9) * 3) % s;
      const py = (i * 13 + (i % 4) * 7) % s;
      if (i % 4 === 0) ctx.fillStyle = '#4fb322';
      else if (i % 7 === 0) ctx.fillStyle = '#73d929';
      else if (i % 3 === 0) ctx.fillStyle = '#133d0b';
      else ctx.fillStyle = '#2d7d18';
      ctx.fillRect(px, py, 3, 2);
    }
  }, 7);

  const stone = makePixelCanvasTexture(64, (ctx, s) => {
    // Weathered greenish-grey Mayan temple masonry with dark recessed mortar, chipped highlights & moss
    ctx.fillStyle = '#4e5d52';
    ctx.fillRect(0, 0, s, s);
    const blockTones = ['#5b6b5c', '#4b5a4d', '#667562', '#3f4d41', '#546150'];
    const rowH = 16;
    for (let r = 0; r < 4; r++) {
      const y = r * rowH;
      const off = (r % 2) * 16;
      for (let c = -1; c < 3; c++) {
        const x = c * 32 + off;
        ctx.fillStyle = blockTones[(r * 3 + c + 6) % blockTones.length];
        ctx.fillRect(x + 2, y + 2, 28, rowH - 4);
        // Top highlight bevel & lower carved shadow edge
        ctx.fillStyle = '#859680';
        ctx.fillRect(x + 2, y + 2, 28, 2);
        ctx.fillStyle = '#242e25';
        ctx.fillRect(x + 2, y + rowH - 4, 28, 2);
        ctx.fillRect(x, y, 2, rowH);
      }
      ctx.fillStyle = '#1b241c';
      ctx.fillRect(0, y, s, 2);
    }
    // Creeping olive-lime moss & grime streaks
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#3a6e22' : '#263820';
      ctx.fillRect((i * 17) % s, (i * 13) % s, 4, 3);
    }
  }, 8);

  const wood = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#a35217';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#6b3008';
    for (let y = 0; y < s; y += 8) ctx.fillRect(0, y, s, 2);
    ctx.fillStyle = '#cc7029';
    for (let y = 3; y < s; y += 8) ctx.fillRect(2, y, s - 4, 2);
  }, 7);

  const creamPlank = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#e5cfa1';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#b8965d';
    for (let y = 0; y < s; y += 8) ctx.fillRect(0, y, s, 2);
    ctx.fillStyle = '#f5e6c2';
    for (let y = 3; y < s; y += 8) ctx.fillRect(2, y, s - 4, 2);
  }, 7);

  const darkWood = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#5c261c';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#33110c';
    for (let y = 0; y < s; y += 8) ctx.fillRect(0, y, s, 2);
    // Cracked rotten mahogany seams & dark splits
    ctx.fillStyle = '#853c2c';
    for (let y = 3; y < s; y += 8) ctx.fillRect(3, y, s - 6, 1);
    ctx.fillStyle = '#240b08';
    ctx.fillRect(10, 4, 2, 11);
    ctx.fillRect(21, 15, 2, 13);
  }, 6);

  const icePlank = makePixelCanvasTexture(32, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, '#c7f4ff');
    grad.addColorStop(0.5, '#86daf5');
    grad.addColorStop(1, '#5bb5de');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#f2fcff';
    ctx.fillRect(2, 4, 14, 2);
    ctx.fillRect(14, 14, 16, 2);
    ctx.fillRect(4, 24, 12, 2);
    ctx.fillStyle = '#3687ba';
    ctx.fillRect(0, 15, s, 1);
    ctx.fillRect(0, 30, s, 2);
  }, 7);

  const brokenPlank = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#733022';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#a84730';
    ctx.fillRect(0, 0, s, 4);
    ctx.fillRect(0, s - 4, s, 4);
    ctx.fillStyle = '#2b100b';
    ctx.fillRect(6, 7, s - 12, s - 14);
  }, 6);

  const rope = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#c49348';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#7a521f';
    for (let i = -s; i < s * 2; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 10, s);
      ctx.lineTo(i + 13, s);
      ctx.lineTo(i + 3, 0);
      ctx.fill();
    }
    ctx.fillStyle = '#ebd08a';
    ctx.fillRect(4, 0, 3, s);
    ctx.fillRect(18, 0, 3, s);
  }, 7);

  const dangerSign = makePixelCanvasTexture(64, (ctx, s) => {
    // Weathered mahogany wooden signboard with black dripping "DANGER" lettering
    ctx.fillStyle = '#7d4425';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#4d2611';
    for (let y = 0; y < s; y += 10) ctx.fillRect(0, y, s, 2);
    ctx.strokeStyle = '#331708';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, s - 3, s - 3);
    ctx.fillStyle = '#120b07';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DANGER', s / 2, s / 2 - 2);
    // Paint drips matching PS1 start sign
    for (const dx of [12, 22, 31, 41, 51]) {
      ctx.fillRect(dx, s / 2 + 5, 2, 5 + (dx % 4) * 2);
    }
  }, 7);

  const obsidian = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#351c45';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#572f6b';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillRect(18, 18, 12, 12);
    ctx.fillStyle = '#ff5414';
    ctx.fillRect(0, 15, s, 1);
    ctx.fillRect(15, 0, 1, s);
  }, 7);

  const gold = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#f5a618';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#ffeb52';
    ctx.fillRect(3, 3, s - 6, 3);
    ctx.fillRect(3, 3, 3, s - 6);
    ctx.fillStyle = '#a65e08';
    ctx.strokeRect(1, 1, s - 2, s - 2);
  }, 7);

  const bark = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#9e4f1e';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#5c280a';
    for (let y = 0; y < s; y += 6) ctx.fillRect(0, y, s, 2);
  }, 6);

  const frond = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#2ba81b';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#7bf032';
    ctx.fillRect(14, 0, 4, s);
    for (let y = 2; y < s; y += 5) ctx.fillRect(2, y, s - 4, 2);
  }, 6);

  const totem = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#546b68';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#2d3b3a';
    ctx.fillRect(2, 4, s - 4, 5);
    ctx.fillRect(4, 18, s - 8, 8);
    ctx.fillStyle = '#f2581d';
    ctx.fillRect(6, 10, 6, 5);
    ctx.fillRect(20, 10, 6, 5);
  }, 7);

  const waterfall = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#0c4f61';
    ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 4) {
      ctx.fillStyle = x % 8 === 0 ? '#7de8fa' : '#2bb7cf';
      ctx.fillRect(x, 0, 2, s);
    }
    ctx.fillStyle = '#e8fbff';
    for (let y = 0; y < s; y += 5) {
      ctx.fillRect((y * 5) % (s - 6), y, 7, 3);
      ctx.fillRect((y * 9 + 11) % (s - 4), (y + 2) % s, 5, 2);
    }
    ctx.fillStyle = '#ffffff';
    for (let y = 1; y < s; y += 7) ctx.fillRect((y * 7) % (s - 3), y, 4, 3);
  }, 6, 3, 20);

  // Deep dark ink-emerald rushing river water with organic swirling PS1 stream ripples (no polka-dots)
  const riverWater = makePixelCanvasTexture(64, (ctx, s) => {
    ctx.fillStyle = '#03120f';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2) {
      for (let x = 0; x < s; x += 2) {
        const swirl =
          Math.sin(x * 0.24 + Math.sin(y * 0.17) * 1.65) +
          Math.cos(y * 0.22 - x * 0.13) +
          Math.sin((x + y) * 0.14) * 0.45;
        if (swirl > 1.25) {
          ctx.fillStyle = '#124638';
          ctx.fillRect(x, y, 2, 3);
        } else if (swirl > 0.45) {
          ctx.fillStyle = '#0a2d24';
          ctx.fillRect(x, y, 2, 2);
        } else if (swirl < -0.95) {
          ctx.fillStyle = '#010907';
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
  }, 6, 3, 18);

  // Thick jagged frothy whitewater shoreline rapids matching dark ink-emerald river edge
  const shoreFoam = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#03120f';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y++) {
      const wave = Math.round(Math.sin(y * 0.42) * 3.5 + Math.cos(y * 0.92) * 2.2);
      const xStart = Math.max(5, 11 + wave);
      ctx.fillStyle = '#14555e';
      ctx.fillRect(Math.max(2, xStart - 4), y, s - Math.max(2, xStart - 4), 1);
      ctx.fillStyle = '#6ad9eb';
      ctx.fillRect(xStart, y, s - xStart, 1);
      ctx.fillStyle = '#f2fdff';
      ctx.fillRect(xStart + 3, y, Math.max(3, s - xStart - 4), 1);
      if (y % 4 === 0) {
        ctx.fillStyle = '#baf1fb';
        ctx.fillRect(Math.max(2, xStart - 4), y, 3, 2);
      }
      if (y % 7 === 0) {
        ctx.fillStyle = '#062624';
        ctx.fillRect(xStart + 7, y, 3, 2);
      }
    }
  }, 6, 1, 24);

  // Vertically ribbed warm dark reddish-brown mud riverbank
  const mudBank = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#5c260d';
    ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 4) {
      ctx.fillStyle = x % 8 === 0 ? '#7c3614' : '#3d1706';
      ctx.fillRect(x, 0, 2, s);
    }
    ctx.fillStyle = '#280d03';
    for (let i = 0; i < 20; i++) {
      ctx.fillRect((i * 11) % s, (i * 17) % s, 2, 5);
    }
  }, 6, 4, 24);

  // Veined PS1 Upstream banana-leaf river pad (ribbed emerald center vein + angled feather veins, no yellow flower)
  const lilypad = makePixelCanvasTexture(64, (ctx, s) => {
    const cx = s / 2;
    const cy = s / 2;
    ctx.fillStyle = '#0e4209';
    ctx.fillRect(0, 0, s, s);

    const radGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, s * 0.48);
    radGrad.addColorStop(0, '#3cb822');
    radGrad.addColorStop(0.62, '#247f14');
    radGrad.addColorStop(1, '#10470a');
    ctx.fillStyle = radGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, s * 0.46, s * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Central leaf midrib spine + angled feather veins
    ctx.strokeStyle = '#6fe83d';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx, s * 0.04);
    ctx.lineTo(cx, s * 0.96);
    ctx.stroke();

    ctx.strokeStyle = '#57cc2b';
    ctx.lineWidth = 1.4;
    for (let i = -3; i <= 3; i++) {
      const yBase = cy + i * 7;
      for (const side of [-1, 1] as const) {
        ctx.beginPath();
        ctx.moveTo(cx, yBase);
        ctx.lineTo(cx + side * (s * 0.41), yBase - 6);
        ctx.stroke();
      }
    }
  }, 7);
  lilypad.wrapS = THREE.ClampToEdgeWrapping;
  lilypad.wrapT = THREE.ClampToEdgeWrapping;

  // Weathered carved grey Mayan pier slabs matching 00:38, 01:08, 01:34
  const ruinBridge = makePixelCanvasTexture(64, (ctx, s) => {
    ctx.fillStyle = '#5b6157';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#3d4732';
    ctx.fillRect(0, 0, s, 4);
    ctx.fillRect(0, s - 4, s, 4);
    ctx.fillRect(0, 0, 4, s);
    ctx.fillRect(s - 4, 0, 4, s);

    ctx.strokeStyle = '#252922';
    ctx.lineWidth = 3;
    ctx.strokeRect(7, 7, s - 14, s - 14);
    ctx.beginPath();
    ctx.moveTo(7, s * 0.5);
    ctx.lineTo(s - 7, s * 0.5);
    ctx.stroke();
    ctx.fillStyle = '#7b8276';
    ctx.fillRect(9, 9, s - 18, 4);
    ctx.fillRect(9, s * 0.5 + 2, s - 18, 4);
  }, 7);

  // Heavy Machinery steel catwalk grate with golden yellow safety edge trim & rivets (image_46f663ad.png)
  const steel = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#2d3339';
    ctx.fillRect(0, 0, s, s);
    // Steel grate crossbars
    ctx.fillStyle = '#6b757d';
    for (let x = 0; x < s; x += 4) ctx.fillRect(x, 0, 1, s);
    for (let y = 0; y < s; y += 4) ctx.fillRect(0, y, s, 1);
    // Golden-yellow glowing grate edge trim & dark red beam stripe
    ctx.fillStyle = '#ffb81c';
    ctx.fillRect(0, 0, 3, s);
    ctx.fillRect(s - 3, 0, 3, s);
    ctx.fillStyle = '#a8311b';
    ctx.fillRect(14, 0, 4, s);
  }, 7);

  // Cortex Castle crimson & royal-blue ornate Persian carpet runner (image_6b1654fd.png)
  const carpet = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#2b3240';
    ctx.fillRect(0, 0, s, s);
    // Royal blue carpet border + gold trim + rich crimson center diamond!
    ctx.fillStyle = '#17388a';
    ctx.fillRect(4, 0, s - 8, s);
    ctx.fillStyle = '#d49a2a';
    ctx.fillRect(6, 0, 2, s);
    ctx.fillRect(s - 8, 0, 2, s);
    ctx.fillStyle = '#b81d18';
    ctx.fillRect(8, 0, s - 16, s);
    ctx.fillStyle = '#ffcf4d';
    ctx.fillRect(14, 4, 4, 4);
    ctx.fillRect(12, 14, 8, 4);
    ctx.fillRect(14, 24, 4, 4);
  }, 7);

  // Riveted industrial rusted metal wall backdrop (image_eaaf6b73.png)
  const rustedWall = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#635d56';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#8a391b';
    ctx.fillRect(0, 11, s, 10);
    ctx.fillStyle = '#3d3733';
    for (let y = 0; y < s; y += 11) ctx.fillRect(0, y, s, 1);
    ctx.fillStyle = '#99928a';
    for (let x = 3; x < s; x += 6) {
      ctx.fillRect(x, 3, 2, 2);
      ctx.fillRect(x, 15, 2, 2);
      ctx.fillRect(x, 26, 2, 2);
    }
  }, 7);

  // Neon toxic green bubbling acid slime (image_eaaf6b73.png)
  const slime = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#24d91c';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#b6ff3b';
    for (let x = 2; x < s; x += 7) {
      ctx.fillRect(x, 0, 3, s);
    }
    ctx.fillStyle = '#0d7012';
    for (let y = 4; y < s; y += 9) ctx.fillRect((y * 5) % s, y, 4, 3);
  }, 6);

  // Cortex Airship purple quilted cushions (image_43f58820.png)
  const cushion = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#730fb8';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#a92eff';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillRect(18, 2, 12, 12);
    ctx.fillRect(2, 18, 12, 12);
    ctx.fillRect(18, 18, 12, 12);
    ctx.fillStyle = '#38055e';
    ctx.fillRect(0, 15, s, 2);
    ctx.fillRect(15, 0, 2, s);
  }, 7);

  // Dr. N. Brio Lab engraved stone "N [SKULL] B" crest rug (Dr-Nitrus-Brio.mp4)
  const brioFloor = makePixelCanvasTexture(96, (ctx, s) => {
    ctx.fillStyle = '#7b685c';
    ctx.fillRect(0, 0, s, s);
    // Warm aged stone flagstones
    ctx.strokeStyle = '#40322b';
    ctx.lineWidth = 2;
    for (let y = 0; y <= s; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
    }
    for (let x = 0; x <= s; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, s);
      ctx.stroke();
    }
    // Outer stone carpet border
    ctx.strokeStyle = '#2d211b';
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, s - 10, s - 10);
    ctx.strokeStyle = '#998275';
    ctx.lineWidth = 2;
    ctx.strokeRect(9, 9, s - 18, s - 18);

    // Engraved Skull Centerpiece
    ctx.fillStyle = '#9e887b';
    ctx.fillRect(34, 24, 28, 28);
    ctx.fillRect(38, 52, 20, 14);
    ctx.strokeStyle = '#241814';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(34, 24, 28, 28);
    ctx.strokeRect(38, 52, 20, 14);
    ctx.fillStyle = '#241814';
    ctx.fillRect(39, 31, 7, 8);
    ctx.fillRect(50, 31, 7, 8);
    ctx.fillRect(46, 42, 4, 6);
    ctx.fillRect(41, 56, 3, 7);
    ctx.fillRect(47, 56, 3, 7);
    ctx.fillRect(53, 56, 3, 7);

    // Bold engraved N (left) and B (right) flanking skull
    ctx.fillStyle = '#31231d';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', 20, 48);
    ctx.fillText('B', 76, 48);
  }, 6);

  // Toxic Waste glowing green acid drum barrel w/ ribbed steel bands, rust & skull-hazard stripe
  const toxicBarrel = makePixelCanvasTexture(48, (ctx, s) => {
    ctx.fillStyle = '#2d4732';
    ctx.fillRect(0, 0, s, s);
    // Glowing neon green oozing midsection
    ctx.fillStyle = '#2ecc1d';
    ctx.fillRect(0, 14, s, 20);
    ctx.fillStyle = '#8cff3b';
    ctx.fillRect(0, 18, s, 12);
    // Drip streaks
    ctx.fillStyle = '#6eff24';
    for (let x = 3; x < s; x += 8) {
      ctx.fillRect(x, 34, 3, 6 + (x % 5));
    }
    // Ribbed steel hoops top & bottom
    ctx.fillStyle = '#6f4222';
    ctx.fillRect(0, 4, s, 5);
    ctx.fillRect(0, s - 9, s, 5);
    ctx.fillStyle = '#a36535';
    ctx.fillRect(0, 5, s, 2);
    ctx.fillRect(0, s - 8, s, 2);
    // Hazard bio-mark in center
    ctx.fillStyle = '#0e1f0e';
    ctx.fillRect(19, 19, 10, 10);
    ctx.fillStyle = '#ffdf29';
    ctx.fillRect(21, 21, 6, 3);
    ctx.fillRect(22, 25, 4, 3);
  }, 7);

  // Riveted teal-rust sewer bulkhead with circular bolted vault door & yellow-black hazard trim
  const toxicWall = makePixelCanvasTexture(64, (ctx, s) => {
    ctx.fillStyle = '#3b6156';
    ctx.fillRect(0, 0, s, s);
    // Rusted vertical panel ribs
    ctx.fillStyle = '#6b3b24';
    ctx.fillRect(0, 0, 5, s);
    ctx.fillRect(s - 5, 0, 5, s);
    // Yellow/black diagonal hazard strip along bottom edge
    for (let x = 0; x < s; x += 8) {
      ctx.fillStyle = (x / 8) % 2 === 0 ? '#f2c11d' : '#1b1a18';
      ctx.fillRect(x, s - 7, 8, 7);
    }
    // Giant circular vault hatch in center
    ctx.fillStyle = '#5c4b3d';
    ctx.beginPath();
    ctx.arc(s / 2, s / 2 - 2, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b998e';
    ctx.beginPath();
    ctx.arc(s / 2, s / 2 - 2, 17, 0, Math.PI * 2);
    ctx.fill();
    // Vertical vault seam & latch handle
    ctx.fillStyle = '#3b423c';
    ctx.fillRect(s / 2 - 1, s / 2 - 19, 2, 34);
    ctx.fillStyle = '#2a221c';
    ctx.fillRect(s / 2 + 5, s / 2 - 5, 6, 8);
    // Rust patches & rivets
    ctx.fillStyle = '#8a411f';
    ctx.fillRect(18, 18, 6, 5);
    ctx.fillRect(36, 34, 7, 5);
    ctx.fillStyle = '#25332d';
    for (let y = 6; y < s - 10; y += 10) {
      ctx.fillRect(2, y, 2, 2);
      ctx.fillRect(s - 4, y, 2, 2);
    }
  }, 7);

  // Ornate crimson & gold Persian rug for Pinstripe Potoroo's office
  const persianRug = makePixelCanvasTexture(64, (ctx, s) => {
    ctx.fillStyle = '#731414';
    ctx.fillRect(0, 0, s, s);
    // Gold & cream border bands
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, s - 8, s - 8);
    ctx.strokeStyle = '#efe0b4';
    ctx.lineWidth = 2;
    ctx.strokeRect(9, 9, s - 18, s - 18);
    // Inner dark ruby field & medallion
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(12, 12, s - 24, s - 24);
    ctx.fillStyle = '#212945';
    ctx.beginPath();
    ctx.moveTo(s / 2, 16);
    ctx.lineTo(s - 16, s / 2);
    ctx.lineTo(s / 2, s - 16);
    ctx.lineTo(16, s / 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8c468';
    ctx.fillRect(s / 2 - 5, s / 2 - 5, 10, 10);
    ctx.fillStyle = '#d92b2b';
    ctx.fillRect(s / 2 - 2, s / 2 - 2, 4, 4);
  }, 7);

  // Pinstripe office wall portrait painting (gangster boss in gold frame)
  const pinstripePortrait = makePixelCanvasTexture(64, (ctx, s) => {
    // Rich gold wood picture frame
    ctx.fillStyle = '#b8821d';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#f2c84b';
    ctx.strokeRect(2, 2, s - 4, s - 4);
    // Painted backdrop
    ctx.fillStyle = '#254f22';
    ctx.fillRect(6, 6, s - 12, s - 12);
    ctx.fillStyle = '#6abf3d';
    ctx.fillRect(8, 8, s - 16, s - 16);
    // Gangster suit silhouette & smirk
    ctx.fillStyle = '#2d3540';
    ctx.fillRect(16, 40, 32, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(28, 40, 8, 14);
    ctx.fillStyle = '#c92a2a';
    ctx.fillRect(30, 42, 4, 12);
    // Face & black hair
    ctx.fillStyle = '#c98842';
    ctx.fillRect(22, 20, 20, 20);
    ctx.fillRect(34, 27, 14, 7);
    ctx.fillStyle = '#141418';
    ctx.fillRect(18, 12, 26, 10);
    ctx.fillStyle = '#ffe83b';
    ctx.fillRect(26, 24, 5, 3);
    ctx.fillRect(34, 24, 5, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(26, 34, 12, 4);
  }, 7);

  // Bright red pinstriped gangster fabric texture
  const pinstripeSuit = makePixelCanvasTexture(32, (ctx, s) => {
    ctx.fillStyle = '#b5121b';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#f2a2a6';
    for (let x = 2; x < s; x += 6) {
      ctx.fillRect(x, 0, 1, s);
    }
    ctx.fillStyle = '#70080e';
    for (let x = 5; x < s; x += 6) {
      ctx.fillRect(x, 0, 1, s);
    }
  }, 6);

  const crateWood = makePixelCanvasTexture(64, (ctx, s) => {
    drawCrateBase(ctx, s, '#d97821', '#96470c', '#b35710');
  }, 7);

  const crateWumpa = makePixelCanvasTexture(64, (ctx, s) => {
    drawCrateBase(ctx, s, '#e08224', '#96470c', '#bd6112');
    ctx.font = 'bold 42px "Bungee", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#991b0f';
    ctx.strokeText('?', s / 2, s / 2 + 2);
    ctx.fillStyle = '#d9ff2b';
    ctx.fillText('?', s / 2, s / 2 + 2);
  }, 7);

  const crateBounce = makePixelCanvasTexture(64, (ctx, s) => {
    drawCrateBase(ctx, s, '#b8621b', '#75380a', '#964b0e');
    ctx.fillStyle = '#991b0f';
    ctx.fillRect(25, 25, 14, 28);
    ctx.fillStyle = '#ffe829';
    ctx.fillRect(27, 26, 10, 25);
    ctx.beginPath();
    ctx.moveTo(32, 10);
    ctx.lineTo(50, 29);
    ctx.lineTo(14, 29);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#85180c';
    ctx.lineWidth = 3;
    ctx.stroke();
  }, 7);

  const drawTntFace = (
    ctx: CanvasRenderingContext2D,
    s: number,
    label: string,
    fontPx: number,
  ) => {
    drawCrateBase(ctx, s, '#db2018', '#99100b', '#a8130d');
    // Signature twin bright-yellow trim slats
    ctx.fillStyle = '#ffeb3b';
    ctx.fillRect(7, 13, s - 14, 5);
    ctx.fillRect(7, s - 18, s - 14, 5);
    ctx.fillStyle = '#240c0a';
    ctx.fillRect(7, 20, s - 14, 24);
    ctx.font = `bold ${fontPx}px Impact, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#120605';
    ctx.strokeText(label, s / 2, s / 2 + 1);
    ctx.fillStyle = '#fff042';
    ctx.fillText(label, s / 2, s / 2 + 1);
  };

  const crateTnt = makePixelCanvasTexture(64, (ctx, s) => {
    drawTntFace(ctx, s, 'TNT', 21);
  }, 7);

  const crateTnt3 = makePixelCanvasTexture(64, (ctx, s) => {
    drawTntFace(ctx, s, '3', 30);
  }, 7);

  const crateTnt2 = makePixelCanvasTexture(64, (ctx, s) => {
    drawTntFace(ctx, s, '2', 30);
  }, 7);

  const crateTnt1 = makePixelCanvasTexture(64, (ctx, s) => {
    drawTntFace(ctx, s, '1', 30);
  }, 7);

  const drawTimeCrateFace = (
    ctx: CanvasRenderingContext2D,
    s: number,
    digit: '1' | '2' | '3',
  ) => {
    // Clean bright golden-yellow panel without diagonal X-bars obscuring the digit
    ctx.fillStyle = '#ffe63b';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 8) {
      ctx.fillStyle = '#f0ba18';
      ctx.fillRect(0, y, s, 2);
    }

    // Outer raised golden-amber frame + dark PS1 seam & corner rivets
    const rim = Math.max(4, Math.round(s * 0.11));
    ctx.fillStyle = '#b87309';
    ctx.fillRect(0, 0, s, rim);
    ctx.fillRect(0, s - rim, s, rim);
    ctx.fillRect(0, 0, rim, s);
    ctx.fillRect(s - rim, 0, rim, s);

    ctx.strokeStyle = '#261202';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, s - 2, s - 2);
    ctx.strokeRect(rim, rim, s - rim * 2, s - rim * 2);

    ctx.fillStyle = '#2e1604';
    for (const px of [3, s - 6]) {
      for (const py of [3, s - 6]) {
        ctx.fillRect(px, py, 3, 3);
      }
    }

    // Crisp dark numeral with warm cream halo for instant distance legibility
    ctx.font = 'bold 42px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#fff9bd';
    ctx.strokeText(digit, s / 2, s / 2 + 2);
    ctx.fillStyle = '#1b0d02';
    ctx.fillText(digit, s / 2, s / 2 + 2);
  };

  const crateTime1 = makePixelCanvasTexture(64, (ctx, s) => {
    drawTimeCrateFace(ctx, s, '1');
  }, 7);

  const crateTime2 = makePixelCanvasTexture(64, (ctx, s) => {
    drawTimeCrateFace(ctx, s, '2');
  }, 7);

  const crateTime3 = makePixelCanvasTexture(64, (ctx, s) => {
    drawTimeCrateFace(ctx, s, '3');
  }, 7);

  const crateNitro = makePixelCanvasTexture(64, (ctx, s) => {
    drawCrateBase(ctx, s, '#25d430', '#127018', '#1aa323');
    ctx.fillStyle = '#c8ff29';
    ctx.fillRect(7, 13, s - 14, 5);
    ctx.fillRect(7, s - 18, s - 14, 5);
    ctx.fillStyle = '#0d1c0e';
    ctx.fillRect(5, 20, s - 10, 24);
    ctx.fillStyle = '#a8ff4a';
    ctx.font = 'bold 16px Impact, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NITRO', s / 2, s / 2 + 1);
  }, 7);

  const crateCheckpoint = makePixelCanvasTexture(64, (ctx, s) => {
    drawCrateBase(ctx, s, '#2b6cb8', '#e5b83b', '#1f508c');
    ctx.fillStyle = '#fff5d6';
    ctx.strokeStyle = '#142d52';
    ctx.lineWidth = 4;
    ctx.font = 'bold 30px Impact, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('C', s / 2, s / 2 + 2);
    ctx.fillText('C', s / 2, s / 2 + 2);
  }, 7);

  const crateLife = makePixelCanvasTexture(64, (ctx, s) => {
    drawCrateBase(ctx, s, '#cc7729', '#8a4610', '#ab5c16');
    // Crash 1-UP ears & face silhouette
    ctx.fillStyle = '#f24e16';
    ctx.beginPath();
    ctx.moveTo(16, 22);
    ctx.lineTo(10, 10);
    ctx.lineTo(24, 17);
    ctx.moveTo(48, 22);
    ctx.lineTo(54, 10);
    ctx.lineTo(40, 17);
    ctx.fill();
    ctx.fillStyle = '#ff5a17';
    ctx.fillRect(16, 16, 32, 30);
    // Tan muzzle & grin
    ctx.fillStyle = '#f5bca8';
    ctx.fillRect(19, 31, 26, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(21, 35, 22, 7);
    // Eyes & heavy brows
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(21, 21, 9, 10);
    ctx.fillRect(34, 21, 9, 10);
    ctx.fillStyle = '#18100c';
    ctx.fillRect(25, 24, 4, 5);
    ctx.fillRect(35, 24, 4, 5);
    ctx.fillRect(19, 17, 11, 3);
    ctx.fillRect(34, 17, 11, 3);
    // Blue nose
    ctx.fillStyle = '#16285e';
    ctx.fillRect(28, 30, 8, 5);
  }, 7);

  const crateMask = makePixelCanvasTexture(64, (ctx, s) => {
    drawCrateBase(ctx, s, '#c97626', '#8a4810', '#a85b16');
    // 4 Colorful PS1 Aku Aku crown feathers (teal, crimson, gold, magenta)
    const feathers = [
      { x: 18, h: 16, col: '#20c997' },
      { x: 26, h: 20, col: '#f23027' },
      { x: 35, h: 20, col: '#ffe129' },
      { x: 43, h: 16, col: '#e84393' },
    ];
    for (const f of feathers) {
      ctx.fillStyle = '#1c0b04';
      ctx.fillRect(f.x - 1, 18 - f.h, 7, f.h);
      ctx.fillStyle = f.col;
      ctx.fillRect(f.x, 19 - f.h, 5, f.h - 2);
    }
    // Carved angular Aku Aku dark-walnut wooden mask head
    ctx.fillStyle = '#240f04';
    ctx.fillRect(18, 17, 28, 34);
    ctx.fillStyle = '#874416';
    ctx.fillRect(20, 19, 24, 30);
    // Yellow carved eyebrows & glowing yellow eyes
    ctx.fillStyle = '#ffd929';
    ctx.fillRect(21, 21, 9, 3);
    ctx.fillRect(34, 21, 9, 3);
    ctx.fillStyle = '#140802';
    ctx.fillRect(21, 25, 9, 6);
    ctx.fillRect(34, 25, 9, 6);
    ctx.fillStyle = '#ffe838';
    ctx.fillRect(23, 26, 5, 4);
    ctx.fillRect(36, 26, 5, 4);
    // Prominent wooden nose bridge & green/yellow/red goatee beard!
    ctx.fillStyle = '#bf6a24';
    ctx.fillRect(29, 24, 6, 13);
    ctx.fillStyle = '#f24329';
    ctx.fillRect(23, 38, 18, 5);
    ctx.fillStyle = '#38c730';
    ctx.fillRect(22, 43, 20, 7);
    ctx.fillStyle = '#ffe338';
    ctx.fillRect(28, 43, 8, 9);
  }, 7);

  const crateHidden = makePixelCanvasTexture(64, (ctx, s) => {
    drawCrateBase(ctx, s, '#7b2cbf', '#ffd166', '#5a189a');
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(32, 12);
    ctx.lineTo(38, 26);
    ctx.lineTo(52, 26);
    ctx.lineTo(40, 36);
    ctx.lineTo(44, 50);
    ctx.lineTo(32, 42);
    ctx.lineTo(20, 50);
    ctx.lineTo(24, 36);
    ctx.lineTo(12, 26);
    ctx.lineTo(26, 26);
    ctx.closePath();
    ctx.fill();
  }, 7);

  const crateIron = makePixelCanvasTexture(64, (ctx, s) => {
    drawCrateBase(ctx, s, '#707b82', '#394147', '#566066');
    ctx.fillStyle = '#b4c0c7';
    ctx.fillRect(14, 14, s - 28, s - 28);
    ctx.fillStyle = '#333b40';
    ctx.fillRect(18, 18, s - 36, s - 36);
  }, 7);

  const crateSwitch = makePixelCanvasTexture(64, (ctx, s) => {
    drawCrateBase(ctx, s, '#36753b', '#c2e83b', '#224d26');
    ctx.fillStyle = '#ffe63b';
    ctx.strokeStyle = '#143018';
    ctx.lineWidth = 4;
    ctx.font = 'bold 34px Impact, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('!', s / 2, s / 2 + 2);
    ctx.fillText('!', s / 2, s / 2 + 2);
  }, 7);

  const pitFade = makePixelCanvasTexture(64, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0.0, '#181410');
    grad.addColorStop(0.18, '#0b0908');
    grad.addColorStop(0.42, '#020202');
    grad.addColorStop(0.60, '#000000');
    grad.addColorStop(1.0, '#000000');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
  }, 16);
  pitFade.wrapS = THREE.ClampToEdgeWrapping;
  pitFade.wrapT = THREE.ClampToEdgeWrapping;

  // Authentic PS1 pit chasm wall matching reference: warm brown pebble-soil lip -> carved mossy Aztec/Mayan stone -> pitch-black abyss
  const pitStoneWall = makePixelCanvasTexture(128, (ctx, s) => {
    // 1. Base carved greenish-grey Mayan stone masonry
    ctx.fillStyle = '#3f4a37';
    ctx.fillRect(0, 0, s, s);
    const blockH = 22;
    const blockTones = ['#525e46', '#46523c', '#5e6b4f', '#3b4532', '#4c5740'];
    for (let row = 0; row < 6; row++) {
      const y = 20 + row * blockH;
      const off = (row % 2) * 20;
      for (let col = -1; col < 5; col++) {
        const bw = 38;
        const x = col * 40 + off;
        ctx.fillStyle = blockTones[(row * 5 + col + 8) % blockTones.length];
        ctx.fillRect(x + 2, y + 2, bw - 2, blockH - 3);
        // Subtle bevel highlight & dark mortar seam
        ctx.fillStyle = '#758264';
        ctx.fillRect(x + 2, y + 2, bw - 3, 2);
        ctx.fillStyle = '#1b2116';
        ctx.fillRect(x, y, bw + 1, 2);
        ctx.fillRect(x, y, 2, blockH);
        // Carved geometric step-fret / T-block Mayan relief inside each stone!
        ctx.strokeStyle = '#20261a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 8, y + 7);
        ctx.lineTo(x + 18, y + 7);
        ctx.lineTo(x + 18, y + 14);
        ctx.lineTo(x + 12, y + 14);
        ctx.moveTo(x + 25, y + 15);
        ctx.lineTo(x + 25, y + 7);
        ctx.lineTo(x + 33, y + 7);
        ctx.stroke();
        // Faint highlight next to carving
        ctx.fillStyle = 'rgba(130,145,108,0.28)';
        ctx.fillRect(x + 9, y + 8, 8, 1);
        ctx.fillRect(x + 26, y + 8, 6, 1);
      }
    }
    // 2. Vertical dark grime/moss drips from top lip
    for (let i = 0; i < 28; i++) {
      const gx = (i * 17) % s;
      const gh = 10 + ((i * 23) % 34);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(18, 28, 10, 0.42)' : 'rgba(56, 82, 24, 0.28)';
      ctx.fillRect(gx, 18, 3 + (i % 3), gh);
    }
    // 3. Top orange-brown cobbled pebble-soil overhang band (exact match to reference top rim!)
    ctx.fillStyle = '#331908';
    ctx.fillRect(0, 0, s, 21);
    const lipGrad = ctx.createLinearGradient(0, 0, 0, 22);
    lipGrad.addColorStop(0, '#9c5b22');
    lipGrad.addColorStop(0.55, '#592f10');
    lipGrad.addColorStop(1, '#261306');
    ctx.fillStyle = lipGrad;
    ctx.fillRect(0, 0, s, 20);
    // Chunky mottled dirt pebbles tucked along the overhang edge
    for (let i = 0; i < 48; i++) {
      const px = (i * 13 + (i % 3) * 4) % s;
      const py = 2 + ((i * 7) % 15);
      const pw = 4 + (i % 4);
      const ph = 3 + (i % 3);
      ctx.fillStyle = '#1c0d04';
      ctx.fillRect(px - 1, py + 1, pw + 1, ph + 1);
      ctx.fillStyle = i % 3 === 0 ? '#b87230' : i % 2 === 0 ? '#7d461b' : '#5e391c';
      ctx.fillRect(px, py, pw, ph);
    }
    // 4. Jagged transition seam where stone peeks under pebble soil
    for (let x = 0; x < s; x += 4) {
      const drop = (x * 7) % 5;
      ctx.fillStyle = '#1c150c';
      ctx.fillRect(x, 19 + drop, 4, 3);
    }
    // 5. Smooth vertical depth vignette plunging into pitch-black pit abyss at bottom!
    const depthFade = ctx.createLinearGradient(0, 0, 0, s);
    depthFade.addColorStop(0.0, 'rgba(0,0,0,0.0)');
    depthFade.addColorStop(0.48, 'rgba(0,0,0,0.14)');
    depthFade.addColorStop(0.76, 'rgba(0,0,0,0.62)');
    depthFade.addColorStop(0.93, 'rgba(0,0,0,0.94)');
    depthFade.addColorStop(1.0, 'rgba(0,0,0,1.0)');
    ctx.fillStyle = depthFade;
    ctx.fillRect(0, 0, s, s);
  }, 10);
  pitStoneWall.wrapS = THREE.RepeatWrapping;
  pitStoneWall.wrapT = THREE.ClampToEdgeWrapping;

  // Hexagonal stepping pillar top: weathered brown earth center fringed with jagged olive-lime moss!
  const pitPillarTop = makePixelCanvasTexture(64, (ctx, s) => {
    const cx = s / 2;
    const cy = s / 2;
    // Outer jagged moss border
    ctx.fillStyle = '#2d590f';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * Math.PI * 2;
      const r = 18 + ((i * 19) % 14);
      ctx.fillStyle = i % 3 === 0 ? '#6eb821' : i % 2 === 0 ? '#498715' : '#284d0d';
      ctx.fillRect(Math.round(cx + Math.cos(a) * r) - 2, Math.round(cy + Math.sin(a) * r) - 2, 5, 5);
    }
    // Worn muddy brown stone-earth center wearing out toward the rim
    const cGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 22);
    cGrad.addColorStop(0.0, '#6e4e2a');
    cGrad.addColorStop(0.55, '#4d361d');
    cGrad.addColorStop(0.82, '#332b14');
    cGrad.addColorStop(1.0, 'rgba(45,89,15,0)');
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();
    // Stippled pebbles & jagged radial moss fingers encroaching onto the brown center
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + (i % 3) * 0.14;
      const len = 10 + (i % 4) * 3;
      ctx.fillStyle = i % 2 === 0 ? '#5ea61d' : '#3d7313';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32);
      ctx.lineTo(cx + Math.cos(a + 0.18) * 28, cy + Math.sin(a + 0.18) * 28);
      ctx.lineTo(cx + Math.cos(a + 0.08) * (32 - len), cy + Math.sin(a + 0.08) * (32 - len));
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#2b1e10' : '#785832';
      ctx.fillRect(18 + ((i * 11) % 28), 18 + ((i * 17) % 28), 2, 2);
    }
  }, 8);
  pitPillarTop.wrapS = THREE.ClampToEdgeWrapping;
  pitPillarTop.wrapT = THREE.ClampToEdgeWrapping;

  // Vertical side face of hexagonal pit stepping pillar: mossy lime top fringe -> olive stone -> pit black!
  const pitPillarSide = makePixelCanvasTexture(64, (ctx, s) => {
    ctx.fillStyle = '#475234';
    ctx.fillRect(0, 0, s, s);
    // Vertical stone ribs & cracks
    for (let x = 0; x < s; x += 16) {
      ctx.fillStyle = '#242b1a';
      ctx.fillRect(x, 0, 2, s);
      ctx.fillStyle = '#5e6b44';
      ctx.fillRect(x + 2, 0, 3, s);
    }
    // Dripping vibrant moss collar from top rim down the sides
    for (let x = 0; x < s; x += 3) {
      const mLen = 10 + ((x * 13 + 7) % 22);
      ctx.fillStyle = x % 6 === 0 ? '#6eb821' : '#3d7313';
      ctx.fillRect(x, 0, 3, mLen);
      ctx.fillStyle = '#8ad42c';
      ctx.fillRect(x, 0, 2, Math.max(3, Math.round(mLen * 0.4)));
    }
    // Fade bottom into abyss darkness
    const fade = ctx.createLinearGradient(0, 0, 0, s);
    fade.addColorStop(0.0, 'rgba(0,0,0,0)');
    fade.addColorStop(0.55, 'rgba(0,0,0,0.45)');
    fade.addColorStop(1.0, 'rgba(0,0,0,0.95)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, s, s);
  }, 8);
  pitPillarSide.wrapS = THREE.RepeatWrapping;
  pitPillarSide.wrapT = THREE.ClampToEdgeWrapping;

  // Stratified dark-brown vertical earthen cliff face for realistic canyon walls & pit drop-offs
  const dirtCliff = makePixelCanvasTexture(64, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0.0, '#6b3b18');
    grad.addColorStop(0.32, '#4a260c');
    grad.addColorStop(0.7, '#2d1506');
    grad.addColorStop(1.0, '#140903');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
    // Vertical soil striations & rock veins matching PS1 canyon pit cliffs
    for (let x = 0; x < s; x += 3) {
      const hShift = ((x * 7) % 14) - 7;
      ctx.fillStyle = x % 6 === 0 ? 'rgba(138, 84, 36, 0.35)' : 'rgba(20, 8, 2, 0.42)';
      ctx.fillRect(x, 0, 2, s);
      ctx.fillStyle = 'rgba(180, 120, 56, 0.16)';
      ctx.fillRect(x, Math.max(0, 10 + hShift), 1, 18);
    }
    // Embedded chunks of dark earthy stone
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#3a2a1e' : '#573619';
      ctx.fillRect((i * 19) % s, (i * 23) % s, 5 + (i % 4), 3 + (i % 3));
    }
  }, 7);

  // Jagged serrated overhanging grass turf skirt with alpha cutout teeth
  const grassSkirtCanvas = document.createElement('canvas');
  grassSkirtCanvas.width = 64;
  grassSkirtCanvas.height = 32;
  const gsCtx = grassSkirtCanvas.getContext('2d')!;
  gsCtx.clearRect(0, 0, 64, 32);
  // Solid upper mossy ridge
  gsCtx.fillStyle = '#38851a';
  gsCtx.fillRect(0, 0, 64, 10);
  // Jagged sawtooth grass blades hanging over the cliff rim
  for (let x = 0; x < 64; x += 4) {
    const toothLen = 12 + ((x * 13 + 7) % 17);
    gsCtx.fillStyle = x % 8 === 0 ? '#5cd126' : '#2d7514';
    gsCtx.beginPath();
    gsCtx.moveTo(x - 1, 6);
    gsCtx.lineTo(x + 5, 6);
    gsCtx.lineTo(x + 2, Math.min(31, toothLen));
    gsCtx.closePath();
    gsCtx.fill();
    gsCtx.fillStyle = '#8ef037';
    gsCtx.fillRect(x + 1, 2, 2, Math.max(3, Math.round(toothLen * 0.42)));
    gsCtx.fillStyle = '#173d0b';
    gsCtx.fillRect(x, 0, 4, 3);
  }
  applyOrderedDither(gsCtx, 64, 32, 7);
  const grassSkirt = new THREE.CanvasTexture(grassSkirtCanvas);
  grassSkirt.colorSpace = THREE.SRGBColorSpace;
  grassSkirt.magFilter = THREE.NearestFilter;
  grassSkirt.minFilter = THREE.NearestFilter;
  grassSkirt.generateMipmaps = false;
  grassSkirt.wrapS = THREE.RepeatWrapping;
  grassSkirt.wrapT = THREE.ClampToEdgeWrapping;
  grassSkirt.needsUpdate = true;

  // Wide serrated low-poly banana/palm fern frond card (alpha cutout edges!)
  const makeCutoutFrondTexture = (
    darkHex: string,
    midHex: string,
    brightHex: string,
    veinHex: string,
  ): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const fc = c.getContext('2d')!;
    fc.clearRect(0, 0, 64, 64);
    // Tapered jagged leaf silhouette pointing upward (+Y)
    for (let y = 4; y < 60; y += 4) {
      const t = (y - 4) / 56;
      const halfW = Math.round(Math.sin(t * Math.PI) * 28 + (t > 0.2 && t < 0.8 ? 3 : 0));
      const serrate = (y % 8 === 0 ? 4 : -2);
      const w = Math.max(4, halfW + serrate);
      fc.fillStyle = y < 22 ? brightHex : y < 44 ? midHex : darkHex;
      fc.fillRect(32 - w, y, w * 2, 4);
      // Leaf notch cuts
      fc.clearRect(32 - w - 1, y + 3, 5, 1);
      fc.clearRect(32 + w - 4, y + 3, 5, 1);
      // Diagonal rib highlight
      fc.fillStyle = veinHex;
      fc.fillRect(30, y, 4, 4);
      fc.fillRect(32 - Math.round(w * 0.6), y + 1, Math.round(w * 0.55), 1);
      fc.fillRect(34, y + 1, Math.round(w * 0.55), 1);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
  };

  const fernLeaf = makeCutoutFrondTexture('#1b4f10', '#2e871b', '#69d92b', '#a8f046');
  const magentaPlant = makeCutoutFrondTexture('#4a0924', '#a81c58', '#f0428a', '#ff8cb8');

  // Carved Mayan circular stone wheel/emblem matching temple ruin backdrop screenshot
  const stoneWheel = makePixelCanvasTexture(64, (ctx, s) => {
    const cx = s / 2;
    const cy = s / 2;
    ctx.fillStyle = '#334034';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#6c7c66';
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1f2920';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Carved geometric radial spokes & golden-amber Mayan inlays
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? '#1b241c' : '#a8a052';
      ctx.lineWidth = i % 2 === 0 ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8);
      ctx.lineTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
      ctx.stroke();
    }
    ctx.fillStyle = '#242e25';
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#bd6026';
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
  }, 7);

  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 32;
  shadowCanvas.height = 32;
  const sctx = shadowCanvas.getContext('2d')!;
  const grad = sctx.createRadialGradient(16, 16, 2, 16, 16, 15);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.65, 'rgba(0,0,0,0.32)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 32, 32);
  const contactShadow = new THREE.CanvasTexture(shadowCanvas);
  contactShadow.magFilter = THREE.NearestFilter;
  contactShadow.minFilter = THREE.NearestFilter;

  const skelCanvas = document.createElement('canvas');
  skelCanvas.width = 128;
  skelCanvas.height = 128;
  const sk = skelCanvas.getContext('2d')!;
  sk.clearRect(0, 0, 128, 128);

  const drawSilhouetteBody = (fillStyle: string, expand: number) => {
    sk.fillStyle = fillStyle;
    const e = expand;
    // Left & right pointed Bandicoot ears
    sk.beginPath();
    sk.moveTo(46 - e, 24);
    sk.lineTo(28 - e * 1.4, 4 - e);
    sk.lineTo(54 + e, 16 - e);
    sk.closePath();
    sk.fill();
    sk.beginPath();
    sk.moveTo(82 + e, 24);
    sk.lineTo(100 + e * 1.4, 4 - e);
    sk.lineTo(74 - e, 16 - e);
    sk.closePath();
    sk.fill();
    // Head + cheek muzzle
    sk.beginPath();
    sk.ellipse(64, 30, 22 + e, 18 + e, 0, 0, Math.PI * 2);
    sk.fill();
    sk.beginPath();
    sk.ellipse(64, 41, 18 + e, 11 + e, 0, 0, Math.PI * 2);
    sk.fill();
    // Broad upper torso tapering to hips/shorts
    sk.beginPath();
    sk.moveTo(40 - e, 48);
    sk.lineTo(88 + e, 48);
    sk.lineTo(81 + e, 88 + e);
    sk.lineTo(47 - e, 88 + e);
    sk.closePath();
    sk.fill();
    // Splayed electrocuted arms & big hands
    sk.lineCap = 'round';
    sk.lineWidth = 13 + e * 2;
    sk.strokeStyle = fillStyle;
    sk.beginPath();
    sk.moveTo(43, 55);
    sk.lineTo(18, 43);
    sk.moveTo(85, 55);
    sk.lineTo(110, 43);
    sk.stroke();
    sk.beginPath();
    sk.arc(15, 41, 8 + e, 0, Math.PI * 2);
    sk.arc(113, 41, 8 + e, 0, Math.PI * 2);
    sk.fill();
    // Splayed legs + chunky Bandicoot sneakers
    sk.lineWidth = 12 + e * 2;
    sk.beginPath();
    sk.moveTo(52, 84);
    sk.lineTo(45, 114);
    sk.moveTo(76, 84);
    sk.lineTo(83, 114);
    sk.stroke();
    sk.beginPath();
    sk.ellipse(42, 118, 12 + e, 6 + e, 0, 0, Math.PI * 2);
    sk.ellipse(86, 118, 12 + e, 6 + e, 0, 0, Math.PI * 2);
    sk.fill();
  };

  // Outer electric cyan glow + solid jet-black cartoon silhouette
  drawSilhouetteBody('rgba(56, 232, 255, 0.92)', 3);
  drawSilhouetteBody('#050914', 0);

  // Crisp glowing bone-white X-Ray skeleton inside silhouette
  sk.fillStyle = '#f4fbff';
  sk.strokeStyle = '#f4fbff';
  sk.lineCap = 'round';

  // Skull cranium + ear ridges + wide toothy jaw
  sk.beginPath();
  sk.ellipse(64, 27, 14, 13, 0, 0, Math.PI * 2);
  sk.fill();
  sk.fillRect(52, 34, 24, 10);
  // Ear bone spikes
  sk.lineWidth = 3;
  sk.beginPath();
  sk.moveTo(50, 20);
  sk.lineTo(35, 9);
  sk.moveTo(78, 20);
  sk.lineTo(93, 9);
  sk.stroke();
  // Hollow black skull eye sockets + nasal cavity + clenched X-ray teeth grid
  sk.fillStyle = '#050914';
  sk.beginPath();
  sk.ellipse(57, 26, 4.5, 5.5, 0, 0, Math.PI * 2);
  sk.ellipse(71, 26, 4.5, 5.5, 0, 0, Math.PI * 2);
  sk.fill();
  sk.fillRect(62, 31, 4, 3);
  // Clenched cartoon teeth lines
  for (let tx = 54; tx <= 74; tx += 4) {
    sk.fillRect(tx, 37, 1.5, 6);
  }
  sk.fillRect(52, 39.5, 24, 1.5);

  // Glowing cyan pinpoint pupils inside skull sockets
  sk.fillStyle = '#38e8ff';
  sk.fillRect(56, 25, 2, 2);
  sk.fillRect(70, 25, 2, 2);

  // Spine, 4 curved rib pairs, pelvis
  sk.fillStyle = '#f4fbff';
  sk.strokeStyle = '#f4fbff';
  sk.fillRect(61.5, 45, 5, 38);
  sk.lineWidth = 3.2;
  for (let r = 0; r < 4; r++) {
    const ry = 53 + r * 5.5;
    const rw = 15 - r * 1.4;
    sk.beginPath();
    sk.moveTo(64 - rw, ry);
    sk.quadraticCurveTo(64, ry - 2.5, 64 + rw, ry);
    sk.stroke();
  }
  // Pelvis
  sk.beginPath();
  sk.ellipse(64, 82, 13, 4.5, 0, 0, Math.PI * 2);
  sk.fill();

  // Splayed arm bones + finger bones
  sk.lineWidth = 4;
  sk.beginPath();
  sk.moveTo(50, 53);
  sk.lineTo(20, 42);
  sk.moveTo(78, 53);
  sk.lineTo(108, 42);
  sk.stroke();
  sk.lineWidth = 2;
  for (const fx of [-5, 0, 5]) {
    sk.beginPath();
    sk.moveTo(18, 41);
    sk.lineTo(10, 38 + fx);
    sk.moveTo(110, 41);
    sk.lineTo(118, 38 + fx);
    sk.stroke();
  }

  // Leg bones + foot bones
  sk.lineWidth = 4.2;
  sk.beginPath();
  sk.moveTo(54, 84);
  sk.lineTo(46, 114);
  sk.moveTo(74, 84);
  sk.lineTo(82, 114);
  sk.stroke();
  sk.fillRect(36, 114, 14, 5);
  sk.fillRect(78, 114, 14, 5);

  // Crackling blue mini-arcs across silhouette sprite
  sk.strokeStyle = '#70f8ff';
  sk.lineWidth = 2;
  sk.beginPath();
  sk.moveTo(24, 24);
  sk.lineTo(31, 30);
  sk.lineTo(26, 35);
  sk.moveTo(104, 22);
  sk.lineTo(97, 29);
  sk.lineTo(103, 34);
  sk.stroke();

  const skeletonSilhouette = new THREE.CanvasTexture(skelCanvas);
  skeletonSilhouette.colorSpace = THREE.SRGBColorSpace;
  skeletonSilhouette.magFilter = THREE.NearestFilter;
  skeletonSilhouette.minFilter = THREE.NearestFilter;
  skeletonSilhouette.generateMipmaps = false;
  skeletonSilhouette.wrapS = THREE.ClampToEdgeWrapping;
  skeletonSilhouette.wrapT = THREE.ClampToEdgeWrapping;
  skeletonSilhouette.needsUpdate = true;

  // Rich PS1 packed snow crust with wind-drifted cyan hollows, sparkling frost crystals, and sled/boot treads
  const snow = makePixelCanvasTexture(64, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, '#f2fbff');
    grad.addColorStop(0.5, '#d8f0fa');
    grad.addColorStop(1, '#c2e4f5');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Wind-carved soft snow drifts
    for (let i = 0; i < 6; i++) {
      const y = i * 11 + 2;
      ctx.fillStyle = '#b4daee';
      ctx.beginPath();
      ctx.moveTo(0, y + 3);
      ctx.quadraticCurveTo(s * 0.28, y - 2, s * 0.55, y + 2);
      ctx.quadraticCurveTo(s * 0.82, y + 6, s, y + 2);
      ctx.lineTo(s, y + 6);
      ctx.quadraticCurveTo(s * 0.78, y + 9, s * 0.5, y + 5);
      ctx.quadraticCurveTo(s * 0.22, y + 1, 0, y + 6);
      ctx.closePath();
      ctx.fill();

      // Sunlit drift crest highlight
      ctx.fillStyle = '#ffffff';
      ctx.fillRect((i * 13) % s, y, 18, 2);
      ctx.fillRect(((i * 13) + 28) % s, y + 1, 10, 1);
    }

    // Subtle packed icy slab fissures underneath the drift
    ctx.fillStyle = '#7bb8d9';
    ctx.fillRect(0, 31, s, 1);
    ctx.fillRect(21, 0, 1, 31);
    ctx.fillRect(46, 32, 1, 32);

    // Boot-tread / frost dimples
    ctx.fillStyle = '#9ecae3';
    for (const [dx, dy] of [[9, 10], [14, 13], [36, 22], [41, 25], [18, 45], [23, 49], [52, 54]]) {
      ctx.fillRect(dx, dy, 4, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(dx, dy - 1, 3, 1);
      ctx.fillStyle = '#9ecae3';
    }

    // Crisp diamond frost sparkles
    ctx.fillStyle = '#ffffff';
    for (const [sx, sy] of [[5, 6], [28, 12], [58, 9], [12, 37], [44, 41], [31, 57], [60, 48]]) {
      ctx.fillRect(sx, sy, 2, 2);
      ctx.fillStyle = '#7fe8ff';
      ctx.fillRect(sx + 2, sy, 1, 1);
      ctx.fillStyle = '#ffffff';
    }
  }, 8);

  // Carved arctic glacier ice-cliff masonry with vertical frost cracks, deep teal crevasses, and icicle ridges
  const glacierWall = makePixelCanvasTexture(64, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0, '#a8e8ff');
    grad.addColorStop(0.32, '#57bce0');
    grad.addColorStop(0.7, '#2d82ab');
    grad.addColorStop(1, '#184b6e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Layered glacial ice-block courses
    const rows = [0, 16, 32, 48];
    for (let r = 0; r < rows.length; r++) {
      const y = rows[r];
      const offset = r % 2 === 0 ? 0 : 16;
      // Snow cap lip on each block course
      ctx.fillStyle = r === 0 ? '#eefaff' : '#9ee6fc';
      ctx.fillRect(0, y, s, 2);
      // Dark crevasse shadow seam
      ctx.fillStyle = '#113754';
      ctx.fillRect(0, y + 15, s, 1);

      for (let x = offset; x < s; x += 32) {
        const bx = x % s;
        // Translucent facet highlight diagonally across block
        ctx.fillStyle = 'rgba(220, 250, 255, 0.34)';
        ctx.beginPath();
        ctx.moveTo(bx + 2, y + 2);
        ctx.lineTo(bx + 15, y + 2);
        ctx.lineTo(bx + 6, y + 14);
        ctx.lineTo(bx + 1, y + 14);
        ctx.closePath();
        ctx.fill();

        // Deep ice-blue bevel shade on right edge
        ctx.fillStyle = 'rgba(12, 48, 76, 0.45)';
        ctx.fillRect((bx + 28) % s, y + 2, 4, 13);

        // Vertical block seam & jagged crack
        ctx.fillStyle = '#0e2d45';
        ctx.fillRect(bx, y, 2, 16);
        ctx.fillStyle = '#d4f6ff';
        ctx.fillRect((bx + 19) % s, y + 4, 1, 7);
        ctx.fillRect((bx + 20) % s, y + 8, 1, 4);
      }
    }

    // Hanging icicle ridges along upper edge
    ctx.fillStyle = '#e0f8ff';
    for (let x = 2; x < s; x += 8) {
      const h = 4 + ((x * 7) % 9);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 4, 0);
      ctx.lineTo(x + 2, h);
      ctx.closePath();
      ctx.fill();
    }
  }, 8);

  // Veined classical cream-and-gold temple marble tiles with ashlar seams & Greek-key gold border
  const marble = makePixelCanvasTexture(64, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, '#fcf4e3');
    grad.addColorStop(0.55, '#ebd7b5');
    grad.addColorStop(1, '#d9ba8f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // 2x2 chamfered marble tile grid
    for (let ty = 0; ty < 2; ty++) {
      for (let tx = 0; tx < 2; tx++) {
        const ox = tx * 32;
        const oy = ty * 32;
        // Subtle per-tile tone variation
        ctx.fillStyle = (tx + ty) % 2 === 0 ? 'rgba(255,248,232,0.45)' : 'rgba(209,174,128,0.25)';
        ctx.fillRect(ox + 1, oy + 1, 30, 30);

        // Chiseled sunlit top-left bevel & warm shaded bottom-right bevel
        ctx.fillStyle = '#fff9ec';
        ctx.fillRect(ox + 1, oy + 1, 29, 2);
        ctx.fillRect(ox + 1, oy + 1, 2, 29);
        ctx.fillStyle = '#b08b5e';
        ctx.fillRect(ox + 1, oy + 29, 30, 2);
        ctx.fillRect(ox + 29, oy + 1, 2, 30);

        // Diagonal ochre & rose-gold marble veins
        ctx.strokeStyle = '#c49b6c';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ox + 3, oy + 8 + tx * 6);
        ctx.lineTo(ox + 12, oy + 14 + ty * 4);
        ctx.lineTo(ox + 22, oy + 10 + tx * 3);
        ctx.lineTo(ox + 28, oy + 24);
        ctx.stroke();

        ctx.strokeStyle = '#e3a68a';
        ctx.beginPath();
        ctx.moveTo(ox + 5, oy + 25);
        ctx.lineTo(ox + 15, oy + 20);
        ctx.lineTo(ox + 26, oy + 5);
        ctx.stroke();

        // Recessed mortar seams
        ctx.strokeStyle = '#7c5c39';
        ctx.lineWidth = 1;
        ctx.strokeRect(ox + 0.5, oy + 0.5, 31, 31);
      }
    }

    // Inlaid gold center medallion diamond & border flecks
    ctx.fillStyle = '#d99b26';
    ctx.beginPath();
    ctx.moveTo(32, 25);
    ctx.lineTo(39, 32);
    ctx.lineTo(32, 39);
    ctx.lineTo(25, 32);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffdf78';
    ctx.beginPath();
    ctx.moveTo(32, 27);
    ctx.lineTo(37, 32);
    ctx.lineTo(32, 37);
    ctx.lineTo(27, 32);
    ctx.closePath();
    ctx.fill();

    // Fine gold trim strip near top/bottom
    ctx.fillStyle = '#c9881a';
    ctx.fillRect(0, 2, s, 1);
    ctx.fillRect(0, s - 3, s, 1);
  }, 8);

  // Sun-bleached ivory skyway masonry with golden filigree band and carved stone relief
  const skyBrick = makePixelCanvasTexture(64, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0, '#fae8c8');
    grad.addColorStop(0.5, '#e8c492');
    grad.addColorStop(1, '#c99761');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Ornate golden frieze band near the top
    ctx.fillStyle = '#c4831b';
    ctx.fillRect(0, 6, s, 8);
    ctx.fillStyle = '#ffdf73';
    for (let x = 0; x < s; x += 8) {
      ctx.fillRect(x + 1, 8, 5, 2);
      ctx.fillRect(x + 1, 10, 2, 2);
      ctx.fillRect(x + 4, 12, 3, 1);
    }

    // Running-bond sculpted ivory stone blocks
    for (let r = 0; r < 4; r++) {
      const y = 16 + r * 12;
      const shift = r % 2 === 0 ? 0 : 12;
      ctx.fillStyle = '#855f38';
      ctx.fillRect(0, y, s, 1);
      for (let x = shift; x < s; x += 24) {
        const bx = x % s;
        ctx.fillStyle = '#fff5e0';
        ctx.fillRect((bx + 1) % s, y + 1, 19, 2);
        ctx.fillStyle = '#a87c4f';
        ctx.fillRect((bx + 20) % s, y + 2, 3, 9);
        ctx.fillStyle = '#7d5630';
        ctx.fillRect(bx, y, 1, 12);
        // Subtle sandstone grain
        ctx.fillStyle = 'rgba(130, 82, 38, 0.25)';
        ctx.fillRect((bx + 6) % s, y + 5, 4, 1);
        ctx.fillRect((bx + 13) % s, y + 8, 5, 1);
      }
    }
  }, 8);

  // Deep indigo subterranean geode basalt rock with jagged stone facets & embedded cyan/magenta crystal pockets
  const crystalRock = makePixelCanvasTexture(64, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, '#2a1c54');
    grad.addColorStop(0.5, '#1d123d');
    grad.addColorStop(1, '#120a29');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Jagged fractured slate polygons
    const facets: Array<{ pts: Array<[number, number]>; fill: string; edge: string }> = [
      { pts: [[0, 0], [22, 4], [18, 24], [0, 20]], fill: '#332266', edge: '#4d378c' },
      { pts: [[22, 4], [48, 0], [42, 20], [18, 24]], fill: '#24164a', edge: '#3f2c75' },
      { pts: [[48, 0], [64, 6], [64, 26], [42, 20]], fill: '#382570', edge: '#5a3ea6' },
      { pts: [[0, 20], [18, 24], [26, 44], [0, 48]], fill: '#211442', edge: '#3e2973' },
      { pts: [[18, 24], [42, 20], [48, 46], [26, 44]], fill: '#302061', edge: '#523c94' },
      { pts: [[42, 20], [64, 26], [64, 52], [48, 46]], fill: '#25174d', edge: '#453080' },
      { pts: [[0, 48], [26, 44], [30, 64], [0, 64]], fill: '#342466', edge: '#4f3a8f' },
      { pts: [[26, 44], [48, 46], [64, 52], [64, 64], [30, 64]], fill: '#1c1038', edge: '#362366' },
    ];
    for (const f of facets) {
      ctx.fillStyle = f.fill;
      ctx.beginPath();
      ctx.moveTo(f.pts[0][0], f.pts[0][1]);
      for (let i = 1; i < f.pts.length; i++) ctx.lineTo(f.pts[i][0], f.pts[i][1]);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = f.edge;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Glowing mineral quartz veins cutting through rock
    ctx.strokeStyle = '#38d8ff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(4, 18);
    ctx.lineTo(18, 24);
    ctx.lineTo(28, 19);
    ctx.stroke();

    ctx.strokeStyle = '#ff49d8';
    ctx.beginPath();
    ctx.moveTo(38, 42);
    ctx.lineTo(48, 46);
    ctx.lineTo(59, 39);
    ctx.stroke();

    // Embedded tiny crystal shard clusters
    ctx.fillStyle = '#57f2ff';
    ctx.beginPath();
    ctx.moveTo(15, 22);
    ctx.lineTo(19, 14);
    ctx.lineTo(22, 23);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff6ae6';
    ctx.beginPath();
    ctx.moveTo(44, 48);
    ctx.lineTo(49, 37);
    ctx.lineTo(53, 47);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(19, 15, 1, 2);
    ctx.fillRect(49, 38, 1, 2);
  }, 8);

  // Polished amethyst-indigo crystal floor slab with prism facets, glowing etched seams & corner gems
  const crystalSlab = makePixelCanvasTexture(64, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, '#5a3db5');
    grad.addColorStop(0.5, '#3b2478');
    grad.addColorStop(1, '#261452');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Inner prism cut facets
    ctx.fillStyle = 'rgba(130, 220, 255, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(s, 0);
    ctx.lineTo(s * 0.68, s * 0.34);
    ctx.lineTo(s * 0.32, s * 0.34);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 92, 224, 0.2)';
    ctx.beginPath();
    ctx.moveTo(s, 0);
    ctx.lineTo(s, s);
    ctx.lineTo(s * 0.68, s * 0.66);
    ctx.lineTo(s * 0.68, s * 0.34);
    ctx.closePath();
    ctx.fill();

    // Glowing rune/hex diamond inlay in center
    ctx.strokeStyle = '#5ef2ff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(32, 10);
    ctx.lineTo(54, 32);
    ctx.lineTo(32, 54);
    ctx.lineTo(10, 32);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = '#472a94';
    ctx.beginPath();
    ctx.moveTo(32, 15);
    ctx.lineTo(49, 32);
    ctx.lineTo(32, 49);
    ctx.lineTo(15, 32);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ff6be6';
    ctx.beginPath();
    ctx.moveTo(32, 24);
    ctx.lineTo(40, 32);
    ctx.lineTo(32, 40);
    ctx.lineTo(24, 32);
    ctx.closePath();
    ctx.fill();

    // Outer beveled crystal border
    ctx.strokeStyle = '#7bf5ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, s - 2, s - 2);
    ctx.fillStyle = '#e0fbff';
    ctx.fillRect(2, 2, 12, 2);
    ctx.fillRect(2, 2, 2, 12);
    ctx.fillRect(50, 50, 3, 3);
  }, 8);

  // Weathered cool olive-grey volcanic sandstone relief tablets matching PS1 Sunset Vista (photos 1 & 2)
  const aztecRelief = makePixelCanvasTexture(64, (ctx, s) => {
    ctx.fillStyle = '#4e544d';
    ctx.fillRect(0, 0, s, s);

    const half = s / 2;
    for (let qy = 0; qy < 2; qy++) {
      for (let qx = 0; qx < 2; qx++) {
        const ox = qx * half;
        const oy = qy * half;

        ctx.fillStyle = (qx + qy) % 2 === 0 ? '#5c635b' : '#50564f';
        ctx.fillRect(ox + 1, oy + 1, half - 2, half - 2);

        ctx.strokeStyle = '#333832';
        ctx.lineWidth = 1;
        ctx.strokeRect(ox + 1, oy + 1, half - 2, half - 2);

        ctx.fillStyle = '#757d73';
        ctx.fillRect(ox + 2, oy + 2, half - 4, 1);
        ctx.fillRect(ox + 2, oy + 2, 1, half - 4);

        ctx.fillStyle = '#30342f';
        ctx.fillRect(ox + 2, oy + half - 3, half - 4, 1);
        ctx.fillRect(ox + half - 3, oy + 2, 1, half - 4);

        const cx = ox + half * 0.5;
        const cy = oy + half * 0.5;

        if (qx === 0 && qy === 0) {
          ctx.fillStyle = '#373c36';
          ctx.fillRect(cx - 5, cy - 9, 10, 3);
          ctx.fillStyle = '#6c736b';
          ctx.fillRect(cx - 4, cy - 6, 8, 5);
          ctx.fillStyle = '#2c302b';
          ctx.fillRect(cx - 3, cy - 5, 2, 2);
          ctx.fillRect(cx + 1, cy - 5, 2, 2);
          ctx.fillStyle = '#687067';
          ctx.fillRect(cx - 8, cy - 8, 3, 5);
          ctx.fillRect(cx - 8, cy - 4, 4, 2);
          ctx.fillRect(cx + 5, cy - 8, 3, 5);
          ctx.fillRect(cx + 4, cy - 4, 4, 2);
          ctx.fillStyle = '#5c635b';
          ctx.fillRect(cx - 4, cy - 1, 8, 5);
          ctx.fillStyle = '#687067';
          ctx.fillRect(cx - 7, cy + 5, 14, 3);
        } else if (qx === 1 && qy === 0) {
          ctx.fillStyle = '#636a61';
          ctx.fillRect(cx - 8, cy - 8, 16, 16);
          ctx.fillStyle = '#333832';
          ctx.fillRect(cx - 6, cy - 4, 4, 3);
          ctx.fillRect(cx + 2, cy - 4, 4, 3);
          ctx.fillRect(cx - 2, cy + 0, 4, 2);
          ctx.fillRect(cx - 6, cy + 4, 12, 4);
          ctx.fillStyle = '#8b9187';
          for (let t = -5; t <= 3; t += 3) {
            ctx.fillRect(cx + t, cy + 4, 2, 2);
          }
        } else if (qx === 0 && qy === 1) {
          ctx.fillStyle = '#3a3f39';
          ctx.fillRect(cx - 9, cy - 9, 18, 18);
          ctx.fillStyle = '#6d746b';
          ctx.fillRect(cx - 7, cy - 7, 14, 3);
          ctx.fillRect(cx + 4, cy - 7, 3, 14);
          ctx.fillRect(cx - 7, cy + 4, 14, 3);
          ctx.fillRect(cx - 7, cy - 1, 3, 8);
          ctx.fillRect(cx - 4, cy - 1, 6, 3);
        } else {
          ctx.fillStyle = '#565d55';
          ctx.fillRect(cx - 10, cy - 10, 20, 20);
          ctx.fillStyle = '#3b403a';
          ctx.fillRect(ox + 3, cy - 1, half - 6, 1);
          ctx.fillRect(cx, oy + 3, 1, cy - oy - 4);
          ctx.fillRect(cx - 4, cy, 1, half * 0.5 - 3);
        }

        ctx.fillStyle = 'rgba(72, 108, 38, 0.35)';
        ctx.fillRect(ox + 1, oy + half - 3, 7, 2);
      }
    }

    ctx.fillStyle = '#2d322c';
    ctx.fillRect(half - 1, 0, 2, s);
    ctx.fillRect(0, half - 1, s, 2);
  }, 8);

  // Classic muted terracotta/sandstone Mayan meander Greek-key frieze band (photos 1, 2, 3, 4)
  const sunsetTrim = makePixelCanvasTexture(64, (ctx, s) => {
    ctx.fillStyle = '#543c32';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#8b6852';
    ctx.fillRect(0, 0, s, 4);
    ctx.fillRect(0, s - 4, s, 4);
    ctx.fillStyle = '#38241d';
    ctx.fillRect(0, 4, s, 2);
    ctx.fillRect(0, s - 6, s, 2);

    ctx.fillStyle = '#99755b';
    for (let x = 0; x < s; x += 16) {
      ctx.fillRect(x + 2, 10, 12, 3);
      ctx.fillRect(x + 11, 10, 3, 24);
      ctx.fillRect(x + 2, 31, 12, 3);
      ctx.fillRect(x + 2, 18, 3, 16);
      ctx.fillRect(x + 2, 18, 7, 3);
      ctx.fillRect(x + 6, 18, 3, 8);
    }
    ctx.fillStyle = '#644a3c';
    for (let x = 0; x < s; x += 16) {
      ctx.fillRect(x + 1, 40, 14, 18);
      ctx.fillStyle = '#402c23';
      ctx.fillRect(x, 40, 1, 18);
      ctx.fillStyle = '#644a3c';
    }
  }, 8);

  // Fiery Sunset Vista sky backdrop panorama — smooth gradient without harsh checkerboard dithering
  const sunsetSkyCanvas = document.createElement('canvas');
  sunsetSkyCanvas.width = 512;
  sunsetSkyCanvas.height = 256;
  const sCtx = sunsetSkyCanvas.getContext('2d')!;
  const sGrad = sCtx.createLinearGradient(0, 0, 0, 256);
  sGrad.addColorStop(0.0, '#2a0736');
  sGrad.addColorStop(0.18, '#6e0d48');
  sGrad.addColorStop(0.36, '#b8162c');
  sGrad.addColorStop(0.56, '#e64212');
  sGrad.addColorStop(0.76, '#ff8a1a');
  sGrad.addColorStop(0.92, '#ffbe38');
  sGrad.addColorStop(1.0, '#ff9c28');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 512, 256);

  // Soft swirling sunset cloud bands
  sCtx.fillStyle = 'rgba(255, 160, 55, 0.22)';
  sCtx.beginPath();
  sCtx.ellipse(120, 148, 130, 16, 0, 0, Math.PI * 2);
  sCtx.fill();
  sCtx.beginPath();
  sCtx.ellipse(390, 132, 140, 18, -0.04, 0, Math.PI * 2);
  sCtx.fill();
  sCtx.fillStyle = 'rgba(110, 10, 55, 0.26)';
  sCtx.beginPath();
  sCtx.ellipse(260, 64, 175, 18, 0.03, 0, Math.PI * 2);
  sCtx.fill();

  // Warm distant hazy jungle valley foothills
  sCtx.fillStyle = '#47181d';
  sCtx.beginPath();
  sCtx.moveTo(0, 256);
  sCtx.lineTo(0, 206);
  sCtx.quadraticCurveTo(64, 186, 130, 204);
  sCtx.quadraticCurveTo(196, 218, 256, 188);
  sCtx.quadraticCurveTo(324, 168, 396, 200);
  sCtx.quadraticCurveTo(456, 218, 512, 196);
  sCtx.lineTo(512, 256);
  sCtx.closePath();
  sCtx.fill();

  // Iconic Cortex smoking castle silhouette centered at x=280
  const fx = 280;
  const fy = 82;
  sCtx.fillStyle = '#38091b';
  // Craggy peak base
  sCtx.beginPath();
  sCtx.moveTo(fx - 52, 232);
  sCtx.lineTo(fx - 34, fy + 82);
  sCtx.lineTo(fx - 20, fy + 44);
  sCtx.lineTo(fx - 10, fy + 16);
  sCtx.lineTo(fx - 4, fy - 12);
  sCtx.lineTo(fx + 5, fy - 12);
  sCtx.lineTo(fx + 14, fy + 22);
  sCtx.lineTo(fx + 26, fy + 52);
  sCtx.lineTo(fx + 48, 232);
  sCtx.closePath();
  sCtx.fill();
  // Castle turrets & spiky spires
  sCtx.fillRect(fx - 22, fy + 38, 12, 34);
  sCtx.fillRect(fx + 12, fy + 30, 14, 42);
  sCtx.fillRect(fx - 8, fy + 4, 16, 40);
  sCtx.fillRect(fx - 16, fy + 22, 6, 18);
  sCtx.fillRect(fx + 16, fy + 14, 6, 22);
  // Soft curling smoke ring halos drifting off Cortex's castle
  sCtx.strokeStyle = 'rgba(48, 9, 24, 0.36)';
  sCtx.lineWidth = 7;
  sCtx.beginPath();
  sCtx.ellipse(fx + 6, fy + 34, 68, 16, -0.14, 0, Math.PI * 2);
  sCtx.stroke();
  sCtx.lineWidth = 5;
  sCtx.beginPath();
  sCtx.ellipse(fx - 4, fy + 12, 48, 11, 0.12, 0, Math.PI * 2);
  sCtx.stroke();

  // Drifting Cortex airship blimp silhouette high in the plum-magenta sky
  const bx = 148;
  const by = 52;
  sCtx.fillStyle = '#330824';
  sCtx.beginPath();
  sCtx.ellipse(bx, by, 28, 11, 0, 0, Math.PI * 2);
  sCtx.fill();
  sCtx.fillRect(bx - 8, by + 10, 16, 5);
  sCtx.beginPath();
  sCtx.moveTo(bx - 26, by);
  sCtx.lineTo(bx - 36, by - 9);
  sCtx.lineTo(bx - 36, by + 9);
  sCtx.closePath();
  sCtx.fill();

  const sunsetSky = new THREE.CanvasTexture(sunsetSkyCanvas);
  sunsetSky.colorSpace = THREE.SRGBColorSpace;
  sunsetSky.magFilter = THREE.LinearFilter;
  sunsetSky.minFilter = THREE.LinearFilter;
  sunsetSky.generateMipmaps = false;
  sunsetSky.wrapS = THREE.RepeatWrapping;
  sunsetSky.wrapT = THREE.ClampToEdgeWrapping;
  sunsetSky.needsUpdate = true;

  const all = [
    sand, grass, stone, wood, creamPlank, darkWood, icePlank, brokenPlank, rope, dangerSign, obsidian, gold, bark, frond, totem, waterfall, riverWater, shoreFoam, mudBank, lilypad, ruinBridge,
    steel, carpet, rustedWall, slime, cushion, brioFloor,
    toxicBarrel, toxicWall, persianRug, pinstripePortrait, pinstripeSuit,
    crateWood, crateWumpa, crateBounce, crateTnt, crateTnt3, crateTnt2, crateTnt1, crateNitro,
    crateCheckpoint, crateLife, crateMask, crateHidden, crateIron, crateSwitch,
    crateTime1, crateTime2, crateTime3,
    pitFade, pitStoneWall, pitPillarTop, pitPillarSide, dirtCliff, grassSkirt, fernLeaf, magentaPlant, stoneWheel,
    snow, glacierWall, marble, skyBrick, crystalRock, crystalSlab, aztecRelief, sunsetSky, sunsetTrim,
    contactShadow, skeletonSilhouette,
  ];

  return {
    sand,
    grass,
    stone,
    wood,
    creamPlank,
    darkWood,
    icePlank,
    brokenPlank,
    rope,
    dangerSign,
    obsidian,
    gold,
    bark,
    frond,
    totem,
    waterfall,
    riverWater,
    shoreFoam,
    mudBank,
    lilypad,
    ruinBridge,
    steel,
    carpet,
    rustedWall,
    slime,
    cushion,
    brioFloor,
    toxicBarrel,
    toxicWall,
    persianRug,
    pinstripePortrait,
    pinstripeSuit,
    crateWood,
    crateWumpa,
    crateBounce,
    crateTnt,
    crateTnt3,
    crateTnt2,
    crateTnt1,
    crateNitro,
    crateCheckpoint,
    crateLife,
    crateMask,
    crateHidden,
    crateIron,
    crateSwitch,
    crateTime1,
    crateTime2,
    crateTime3,
    pitFade,
    pitStoneWall,
    pitPillarTop,
    pitPillarSide,
    dirtCliff,
    grassSkirt,
    fernLeaf,
    magentaPlant,
    stoneWheel,
    snow,
    glacierWall,
    marble,
    skyBrick,
    crystalRock,
    crystalSlab,
    aztecRelief,
    sunsetSky,
    sunsetTrim,
    contactShadow,
    skeletonSilhouette,
    dispose: () => {
      for (const t of all) t.dispose();
    },
  };
}
