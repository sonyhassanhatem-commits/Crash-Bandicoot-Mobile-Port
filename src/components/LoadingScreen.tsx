import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  createSafeWebGLRenderer,
  detectSoftwareWebGL,
  disposeWebGLRenderer,
} from '../game/engine';
import { patchPs1Shader } from '../game/ps1Shader';
import { Ps1Text3d } from './Ps1Text3d';

interface LoadingScreenProps {
  stageTitle: string;
  durationMs?: number;
  onComplete: () => void;
}

const PLAQUE_WIDTH = 5.6;
const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

function applyCanvasPs1Dither(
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

function archYAt(x: number): number {
  const nx = Math.max(-1.1, Math.min(1.1, x / (PLAQUE_WIDTH * 0.5)));
  return 0.28 * (1 - nx * nx);
}

function curveZAt(x: number): number {
  const nx = Math.max(-1.1, Math.min(1.1, x / (PLAQUE_WIDTH * 0.5)));
  return 0.42 * (1 - nx * nx);
}

function createCurvedPlankGeometry(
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
    pos.setY(i, y + archYAt(x) * archScale);
    pos.setZ(i, z + curveZAt(x));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createCurvedRibbonGeometry(
  width: number,
  height: number,
  segX = 8,
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, segX, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    pos.setY(i, y + archYAt(x) * 0.92);
    pos.setZ(i, z + curveZAt(x));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function createMahoganyTextures(): {
  map: THREE.CanvasTexture;
} {
  const w = 128;
  const h = 64;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d')!;

  // Rich mahogany cedar gradient darkening warmly at curved edges
  const baseGrad = ctx.createLinearGradient(0, 0, w, 0);
  baseGrad.addColorStop(0, '#2a0702');
  baseGrad.addColorStop(0.18, '#6b1c07');
  baseGrad.addColorStop(0.5, '#a63512');
  baseGrad.addColorStop(0.82, '#6b1c07');
  baseGrad.addColorStop(1, '#2a0702');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Horizontal organic wood grain & highlight fibers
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

  // Plank vertical joints & wood knot rings
  const knots = [
    { x: 30, y: 21, rx: 9, ry: 4 },
    { x: 96, y: 40, rx: 10, ry: 4 },
    { x: 61, y: 51, rx: 8, ry: 3 },
  ];
  for (const k of knots) {
    for (let r = 1; r <= 2; r++) {
      ctx.beginPath();
      ctx.ellipse(k.x, k.y, k.rx * (r * 0.45), k.ry * (r * 0.45), 0.04, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(32, 6, 1, 0.58)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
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

  return { map };
}

function createStoneBracketTexture(): THREE.CanvasTexture {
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

function createStageTitleTexture(stageTitle: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 56;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const label = stageTitle.toUpperCase();
  const baseSize = label.length > 18 ? 18 : label.length > 13 ? 21 : 24;

  ctx.save();
  ctx.translate(canvas.width * 0.5, canvas.height * 0.54);
  ctx.scale(0.84, 1.18);
  ctx.font = `900 ${baseSize}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  ctx.fillStyle = '#050201';
  ctx.strokeStyle = '#050201';
  ctx.lineWidth = 5;
  ctx.strokeText(label, 2, 3);
  ctx.fillText(label, 2, 3);

  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 4;
  ctx.strokeText(label, 0, 0);

  const faceGrad = ctx.createLinearGradient(0, -baseSize * 0.45, 0, baseSize * 0.45);
  faceGrad.addColorStop(0, '#ffffff');
  faceGrad.addColorStop(0.75, '#f6f3ee');
  faceGrad.addColorStop(1, '#d8d0c4');
  ctx.fillStyle = faceGrad;
  ctx.fillText(label, 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

function makePolygonShape(pts: Array<[number, number]>): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    s.lineTo(pts[i][0], pts[i][1]);
  }
  s.closePath();
  return s;
}

function makePolygonPath(pts: Array<[number, number]>): THREE.Path {
  const p = new THREE.Path();
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    p.lineTo(pts[i][0], pts[i][1]);
  }
  p.closePath();
  return p;
}

function buildCrashLetterShape(char: string): THREE.Shape {
  switch (char) {
    case 'L':
      return makePolygonShape([
        [-0.36, 0.52],
        [-0.02, 0.46],
        [-0.08, -0.19],
        [0.34, -0.17],
        [0.38, -0.02],
        [0.42, -0.46],
        [-0.34, -0.48],
        [-0.27, 0.04],
      ]);

    case 'O': {
      const outer: Array<[number, number]> = [];
      const hole: Array<[number, number]> = [];
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        const rx = Math.sin(a) < 0 ? 0.41 : 0.44;
        outer.push([Math.cos(a) * rx, Math.sin(a) * 0.48]);
      }
      for (let i = 13; i >= 0; i--) {
        const a = (i / 14) * Math.PI * 2;
        hole.push([Math.cos(a) * 0.145 + 0.01, Math.sin(a) * 0.21 + 0.01]);
      }
      const s = makePolygonShape(outer);
      s.holes.push(makePolygonPath(hole));
      return s;
    }

    case 'A': {
      const s = makePolygonShape([
        [-0.14, 0.53],
        [0.14, 0.53],
        [0.46, -0.47],
        [0.16, -0.47],
        [0.11, -0.23],
        [-0.11, -0.23],
        [-0.16, -0.47],
        [-0.46, -0.47],
      ]);
      s.holes.push(
        makePolygonPath([
          [-0.05, 0.24],
          [-0.1, -0.03],
          [0.1, -0.03],
          [0.05, 0.24],
        ]),
      );
      return s;
    }

    case 'D': {
      const s = makePolygonShape([
        [-0.38, 0.52],
        [0.05, 0.5],
        [0.34, 0.36],
        [0.46, 0.14],
        [0.46, -0.14],
        [0.34, -0.36],
        [0.04, -0.48],
        [-0.36, -0.48],
        [-0.29, 0.0],
      ]);
      s.holes.push(
        makePolygonPath([
          [-0.11, 0.23],
          [-0.11, -0.23],
          [0.03, -0.22],
          [0.16, -0.11],
          [0.17, 0.08],
          [0.04, 0.22],
        ]),
      );
      return s;
    }

    case 'I':
      return makePolygonShape([
        [-0.17, 0.54],
        [0.17, 0.54],
        [0.11, 0.0],
        [0.17, -0.5],
        [-0.17, -0.5],
        [-0.11, 0.0],
      ]);

    case 'N':
      return makePolygonShape([
        [-0.38, 0.52],
        [-0.1, 0.52],
        [0.14, -0.05],
        [0.14, 0.54],
        [0.4, 0.54],
        [0.38, -0.5],
        [0.1, -0.5],
        [-0.14, 0.06],
        [-0.14, -0.48],
        [-0.38, -0.48],
      ]);

    case 'G':
    default:
      return makePolygonShape([
        [0.36, 0.45],
        [0.04, 0.55],
        [-0.3, 0.42],
        [-0.45, 0.03],
        [-0.34, -0.39],
        [-0.02, -0.51],
        [0.38, -0.4],
        [0.44, -0.02],
        [0.06, -0.02],
        [0.06, -0.18],
        [0.2, -0.18],
        [0.15, -0.27],
        [-0.01, -0.28],
        [-0.15, -0.17],
        [-0.17, 0.04],
        [-0.1, 0.25],
        [0.09, 0.28],
        [0.28, 0.2],
      ]);
  }
}

function buildScallopedBracketShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0.28, 1.06);
  s.lineTo(-0.26, 0.98);
  // 4 scalloped bite notches along outer edge from top down to bottom
  const notchesY = [0.72, 0.24, -0.24, -0.72];
  for (const ny of notchesY) {
    s.lineTo(-0.28, ny + 0.16);
    for (let k = 1; k <= 6; k++) {
      const a = Math.PI * 0.5 - (k / 6) * Math.PI;
      s.lineTo(-0.28 + Math.cos(a) * 0.14, ny + Math.sin(a) * 0.16);
    }
    s.lineTo(-0.28, ny - 0.16);
  }
  s.lineTo(-0.22, -1.04);
  s.lineTo(0.32, -1.08);
  s.closePath();
  return s;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  stageTitle,
  durationMs = 2200,
  onComplete,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const mountedAtRef = useRef<number>(Date.now());
  const completedRef = useRef(false);
  const [glUnavailable, setGlUnavailable] = useState(false);

  const finish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  useEffect(() => {
    mountedAtRef.current = Date.now();
    completedRef.current = false;

    const timer = window.setTimeout(finish, durationMs);
    const onKey = (e: KeyboardEvent) => {
      if (Date.now() - mountedAtRef.current < 180) return;
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [durationMs, stageTitle]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const maybeRenderer = createSafeWebGLRenderer({
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    if (!maybeRenderer) {
      setGlUnavailable(true);
      return;
    }
    const renderer = maybeRenderer;
    setGlUnavailable(false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setClearColor(0x000000, 1);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = false;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    const ps1W = 360;
    const ps1H = Math.max(220, Math.round(ps1W * (height / width)));
    renderer.setSize(ps1W, ps1H, false);
    renderer.domElement.className = 'w-full h-full block';
    renderer.domElement.style.imageRendering = 'pixelated';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    // Slight upward look angle exposes the thick 3D bottom extrusion of LOADING & wood bottom rim
    camera.position.set(0.18, -0.68, 7.35);
    camera.lookAt(0, 0.04, 0);

    // Classic 1996 PS1 directional + hemisphere lighting with chunky contrast
    const keyLight = new THREE.DirectionalLight(0xfff0c8, 2.3);
    keyLight.position.set(0.3, 4.4, 5.8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffb560, 1.25);
    rimLight.position.set(-3.8, -2.8, 3.6);
    scene.add(rimLight);

    const hemiLight = new THREE.HemisphereLight(0xa4b8e8, 0x1e0602, 0.72);
    scene.add(hemiLight);

    const centerSpot = new THREE.SpotLight(0xffa43c, 5.2, 13, Math.PI * 0.34, 0.65, 1.4);
    centerSpot.position.set(0, 1.6, 5.2);
    scene.add(centerSpot);
    scene.add(centerSpot.target);

    const plaqueGroup = new THREE.Group();
    scene.add(plaqueGroup);

    const disposables: Array<{ dispose: () => void }> = [];

    // 1. Curved Mahogany Planks + Recessed Mortar Backing + Carved Bottom Lip (PS1 flat-shaded + Bayer dithered)
    const { map: woodMap } = createMahoganyTextures();
    disposables.push(woodMap);

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: woodMap,
      roughness: 0.88,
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

    // Dark groove backing spine behind the 4 individual planks
    const spineGeo = createCurvedPlankGeometry(5.52, 2.24, 0.28, 8, 1);
    disposables.push(spineGeo);
    const spineMesh = new THREE.Mesh(spineGeo, grooveMat);
    spineMesh.position.set(0, 0.0, -0.1);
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

    // Thick carved wooden bottom under-rim edge
    const bottomLipGeo = createCurvedPlankGeometry(5.6, 0.14, 0.4, 8, 1);
    disposables.push(bottomLipGeo);
    const bottomLipMesh = new THREE.Mesh(bottomLipGeo, darkWoodMat);
    bottomLipMesh.position.set(0, -1.11, -0.02);
    plaqueGroup.add(bottomLipMesh);

    // 2. Scalloped Stone End Mounting Brackets (Chunky Low-Poly ExtrudeGeometry)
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

    const bracketShape = buildScallopedBracketShape();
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

    // 3. Heavy 3D Extruded Electric-Yellow "L O A D I N G" Letters (PS1 faceted shading!)
    const goldFrontMat = new THREE.MeshStandardMaterial({
      color: 0xffef00,
      emissive: 0xd9b800,
      emissiveIntensity: 0.72,
      roughness: 0.45,
      metalness: 0.05,
      flatShading: true,
      toneMapped: false,
    });
    const goldSideMat = new THREE.MeshStandardMaterial({
      color: 0x6c5202,
      emissive: 0x1c1400,
      emissiveIntensity: 0.35,
      roughness: 0.65,
      metalness: 0.2,
      flatShading: true,
    });
    patchPs1Shader(goldFrontMat);
    patchPs1Shader(goldSideMat);
    const letterShadowMat = new THREE.MeshBasicMaterial({
      color: 0x050100,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    disposables.push(goldFrontMat, goldSideMat, letterShadowMat);

    const letters: Array<{
      ch: string;
      x: number;
      yOff: number;
      scale: number;
      rotZ: number;
    }> = [
      { ch: 'L', x: -2.26, yOff: 0.02, scale: 1.08, rotZ: 0.08 },
      { ch: 'O', x: -1.49, yOff: 0.07, scale: 1.0, rotZ: 0.07 },
      { ch: 'A', x: -0.71, yOff: 0.09, scale: 1.04, rotZ: 0.03 },
      { ch: 'D', x: 0.06, yOff: 0.09, scale: 1.04, rotZ: -0.01 },
      { ch: 'I', x: 0.73, yOff: 0.08, scale: 1.04, rotZ: -0.04 },
      { ch: 'N', x: 1.37, yOff: 0.06, scale: 1.04, rotZ: -0.06 },
      { ch: 'G', x: 2.21, yOff: 0.01, scale: 1.08, rotZ: -0.09 },
    ];

    for (const l of letters) {
      const shape = buildCrashLetterShape(l.ch);
      const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.52,
        bevelEnabled: true,
        bevelThickness: 0.055,
        bevelSize: 0.04,
        bevelSegments: 1,
        curveSegments: 4,
      });
      // Push extrusion cleanly forward in front of the wood plank face
      extrudeGeo.translate(0, 0, -0.14);
      disposables.push(extrudeGeo);

      const shadowGeo = new THREE.ShapeGeometry(shape, 4);
      disposables.push(shadowGeo);

      const letterGroup = new THREE.Group();
      letterGroup.position.set(
        l.x,
        0.58 + archYAt(l.x) * 0.9 + l.yOff,
        0.37 + curveZAt(l.x),
      );
      letterGroup.rotation.set(-0.14, -l.x * 0.075, l.rotZ);
      letterGroup.scale.setScalar(l.scale);

      const mesh = new THREE.Mesh(extrudeGeo, [goldFrontMat, goldSideMat]);
      letterGroup.add(mesh);

      const castShadowMesh = new THREE.Mesh(shadowGeo, letterShadowMat);
      castShadowMesh.position.set(0.02, -0.11, -0.15);
      castShadowMesh.scale.set(1.04, 1.05, 1);
      letterGroup.add(castShadowMesh);

      plaqueGroup.add(letterGroup);
    }

    // 4. Curved Jagged White Level Name Banner on Lower Wood Plank
    const titleTex = createStageTitleTexture(stageTitle);
    const titleMat = new THREE.MeshBasicMaterial({
      map: titleTex,
      transparent: true,
      alphaTest: 0.04,
      depthWrite: false,
    });
    const titleGeo = createCurvedRibbonGeometry(4.5, 0.94, 8);
    disposables.push(titleTex, titleMat, titleGeo);

    const titleMesh = new THREE.Mesh(titleGeo, titleMat);
    titleMesh.position.set(0, -0.42, 0.23);
    plaqueGroup.add(titleMesh);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(ps1W, Math.max(220, Math.round(ps1W * (h / w))), false);
    };
    window.addEventListener('resize', handleResize);

    // Subtle 3D PS1 perspective angle + lively entrance & gentle float
    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    const startMs = performance.now();

    const onContextLost = (e: Event) => {
      e.preventDefault();
      disposed = true;
      setGlUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    function applyPlaquePose(elapsedSec: number) {
      if (prefersReducedMotion) {
        plaqueGroup.scale.setScalar(1);
        plaqueGroup.rotation.set(-0.04, -0.06, 0);
        return;
      }
      const popT = Math.min(1, elapsedSec / 0.24);
      const popEase = 1 - Math.pow(1 - popT, 3);
      const scale = 0.84 + 0.16 * popEase;
      plaqueGroup.scale.setScalar(scale);
      plaqueGroup.rotation.x = -0.03 + Math.cos(elapsedSec * 1.6) * 0.035;
      plaqueGroup.rotation.y = Math.sin(elapsedSec * 1.45 - 0.5) * 0.095;
      plaqueGroup.rotation.z = Math.sin(elapsedSec * 1.2) * 0.015;
    }

    function tick() {
      if (disposed) return;
      const elapsedSec = (performance.now() - startMs) / 1000;
      applyPlaquePose(elapsedSec);
      renderer.render(scene, camera);

      if (prefersReducedMotion) return;
      if (isSoftwareGl) {
        timeoutId = window.setTimeout(() => {
          if (!disposed) rafId = window.requestAnimationFrame(tick);
        }, 45);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    // Immediate first paint frame so there is zero empty flicker
    applyPlaquePose(0.28);
    renderer.render(scene, camera);
    if (!prefersReducedMotion) {
      if (isSoftwareGl) {
        timeoutId = window.setTimeout(() => {
          if (!disposed) rafId = window.requestAnimationFrame(tick);
        }, 45);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    return () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (timeoutId) window.clearTimeout(timeoutId);
      for (const item of disposables) item.dispose();
      disposeWebGLRenderer(renderer);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [stageTitle]);

  return (
    <div
      role="status"
      aria-label={`Loading ${stageTitle}`}
      onClick={() => {
        if (Date.now() - mountedAtRef.current >= 180) {
          finish();
        }
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black select-none cursor-pointer"
    >
      <div
        ref={mountRef}
        data-testid="loading-3d-canvas"
        className={`w-full h-full max-w-[1040px] max-h-[720px] ${glUnavailable ? 'hidden' : 'block'}`}
      />
      {glUnavailable && (
        <div className="text-center max-w-[90vw] flex flex-col items-center gap-2">
          <Ps1Text3d text="LOADING" color="gold" size="2xl" />
          <Ps1Text3d text={stageTitle} color="cream" size="lg" />
        </div>
      )}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 pointer-events-none whitespace-nowrap">
        <Ps1Text3d text="TAP OR PRESS SPACE" color="cream" size="sm" arched={false} />
      </div>
    </div>
  );
};
