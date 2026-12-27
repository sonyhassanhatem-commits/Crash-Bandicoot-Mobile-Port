import * as THREE from 'three';
import { patchPs1Shader } from './ps1Shader';
import { makePolygonShape } from './ps1Text3d';

export const PLAQUE_WIDTH = 5.6;

const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

export function applyCanvasPs1Dither(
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
      if (data[idx + 3] < 20) continue;
      const threshold = (BAYER_4X4[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * step * 0.9;
      data[idx] = Math.max(0, Math.min(255, Math.round((data[idx] + threshold) / step) * step));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round((data[idx + 1] + threshold) / step) * step));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round((data[idx + 2] + threshold) / step) * step));
    }
  }
  ctx.putImageData(img, 0, 0);
}

export function plaqueArchYAt(x: number): number {
  const nx = Math.max(-1.1, Math.min(1.1, x / (PLAQUE_WIDTH * 0.5)));
  return 0.28 * (1 - nx * nx);
}

export function plaqueCurveZAt(x: number): number {
  const nx = Math.max(-1.1, Math.min(1.1, x / (PLAQUE_WIDTH * 0.5)));
  return 0.42 * (1 - nx * nx);
}

export function createCurvedPlankGeometry(
  width: number,
  height: number,
  depth: number,
  segX = 8,
  archScale = 1,
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, segX, 1, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    pos.setY(i, y + plaqueArchYAt(x) * archScale);
    pos.setZ(i, z + plaqueCurveZAt(x));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function createMahoganyTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 64;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d')!;

  const baseGrad = ctx.createLinearGradient(0, 0, w, 0);
  baseGrad.addColorStop(0, '#2a0702');
  baseGrad.addColorStop(0.18, '#6b1c07');
  baseGrad.addColorStop(0.5, '#a63512');
  baseGrad.addColorStop(0.82, '#6b1c07');
  baseGrad.addColorStop(1, '#2a0702');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 24; i++) {
    const y0 = (i / 24) * h;
    const wave = Math.sin(i * 1.7) * 2.5;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(
      w * 0.3,
      y0 + wave,
      w * 0.7,
      y0 - wave * 0.8,
      w,
      y0 + (i % 3 === 0 ? 1.5 : -1),
    );
    const isHighlight = i % 4 === 0;
    ctx.strokeStyle = isHighlight
      ? 'rgba(215, 92, 38, 0.42)'
      : 'rgba(38, 7, 2, 0.62)';
    ctx.lineWidth = isHighlight ? 1.5 : 1 + (i % 2);
    ctx.stroke();
  }

  for (const jx of [36, 72, 103]) {
    ctx.fillStyle = 'rgba(20, 4, 1, 0.78)';
    ctx.fillRect(jx, 0, 2, h);
  }

  applyCanvasPs1Dither(ctx, w, h, 6);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.NearestFilter;
  map.minFilter = THREE.NearestFilter;
  map.generateMipmaps = false;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  return map;
}

export function createStoneBracketTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#c8bca6');
  grad.addColorStop(0.55, '#a89c86');
  grad.addColorStop(1, '#7c705d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 128);

  for (let i = 0; i < 80; i++) {
    const x = (i * 29) % 64;
    const y = (i * 47) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(42,36,28,0.28)' : 'rgba(242,232,216,0.24)';
    ctx.fillRect(x, y, 2, 2);
  }
  applyCanvasPs1Dither(ctx, 64, 128, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}

export function buildCurvedPlaqueBoard(
  disposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const plaqueGroup = new THREE.Group();

  const woodMap = createMahoganyTexture();
  disposables.push(woodMap);

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: woodMap,
    roughness: 0.86,
    metalness: 0.0,
    flatShading: true,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x280702,
    roughness: 0.92,
    metalness: 0.0,
    flatShading: true,
  });
  const grooveMat = new THREE.MeshStandardMaterial({
    color: 0x100301,
    roughness: 0.96,
    metalness: 0.0,
    flatShading: true,
  });
  patchPs1Shader(woodMat);
  patchPs1Shader(darkWoodMat);
  patchPs1Shader(grooveMat);
  disposables.push(woodMat, darkWoodMat, grooveMat);

  const spineGeo = createCurvedPlankGeometry(5.52, 2.24, 0.28, 8, 1);
  disposables.push(spineGeo);
  const spineMesh = new THREE.Mesh(spineGeo, grooveMat);
  spineMesh.position.set(0, 0, -0.1);
  plaqueGroup.add(spineMesh);

  const plankSpecs = [
    { y: 0.86, w: 5.5, h: 0.52 },
    { y: 0.3, w: 5.62, h: 0.51 },
    { y: -0.26, w: 5.68, h: 0.51 },
    { y: -0.82, w: 5.6, h: 0.52 },
  ];
  for (let i = 0; i < plankSpecs.length; i++) {
    const sp = plankSpecs[i];
    const plankGeo = createCurvedPlankGeometry(sp.w, sp.h, 0.34, 8, 1);
    disposables.push(plankGeo);
    const plankMesh = new THREE.Mesh(plankGeo, woodMat);
    plankMesh.position.set(0, sp.y, i === 1 || i === 2 ? 0.015 : 0);
    plaqueGroup.add(plankMesh);
  }

  const bottomLipGeo = createCurvedPlankGeometry(5.6, 0.14, 0.4, 8, 1);
  disposables.push(bottomLipGeo);
  const bottomLipMesh = new THREE.Mesh(bottomLipGeo, darkWoodMat);
  bottomLipMesh.position.set(0, -1.11, -0.02);
  plaqueGroup.add(bottomLipMesh);

  const stoneTex = createStoneBracketTexture();
  disposables.push(stoneTex);
  const bracketMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: stoneTex,
    roughness: 0.9,
    metalness: 0.0,
    flatShading: true,
  });
  patchPs1Shader(bracketMat);
  disposables.push(bracketMat);

  const bracketShape = makePolygonShape([
    [-0.14, 1.06],
    [0.24, 1.04],
    [0.24, -1.04],
    [-0.12, -1.06],
    [-0.36, -0.78],
    [-0.16, -0.5],
    [-0.36, -0.16],
    [-0.16, 0.16],
    [-0.36, 0.5],
    [-0.16, 0.8],
  ]);
  const bracketGeo = new THREE.ExtrudeGeometry(bracketShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 1,
    curveSegments: 4,
  });
  disposables.push(bracketGeo);

  const leftBracket = new THREE.Mesh(bracketGeo, bracketMat);
  leftBracket.position.set(-2.92, -0.02, -0.18);
  leftBracket.rotation.set(0, -0.2, 0.07);
  plaqueGroup.add(leftBracket);

  const rightBracket = new THREE.Mesh(bracketGeo, bracketMat);
  rightBracket.scale.x = -1;
  rightBracket.position.set(2.92, -0.02, -0.18);
  rightBracket.rotation.set(0, 0.2, -0.07);
  plaqueGroup.add(rightBracket);

  return plaqueGroup;
}
