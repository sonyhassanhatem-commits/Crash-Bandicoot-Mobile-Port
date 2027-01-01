import * as THREE from 'three';
import { createSafeWebGLRenderer } from './engine';
import { patchPs1Shader } from './ps1Shader';
import { buildCrashLetterShape, makePolygonShape } from './ps1Text3d';

export type Ps1Text3dColor =
  | 'gold'
  | 'orange'
  | 'cream'
  | 'green'
  | 'ice'
  | 'red'
  | 'purple'
  | 'pink'
  | 'white';

interface ColorPalette {
  face: number;
  side: number;
  emissive: number;
  emissiveIntensity: number;
}

const PALETTES: Record<Ps1Text3dColor, ColorPalette> = {
  // Matches BANDICOOT title letters exactly
  gold: {
    face: 0xffef00,
    side: 0x6c5202,
    emissive: 0xd9b800,
    emissiveIntensity: 0.62,
  },
  // Rich Bandicoot orange
  orange: {
    face: 0xff8a1a,
    side: 0x6e2400,
    emissive: 0xd94800,
    emissiveIntensity: 0.56,
  },
  // Matches ISLAND '96 subtitle letters exactly
  cream: {
    face: 0xfff5cc,
    side: 0x70512a,
    emissive: 0xc29e5e,
    emissiveIntensity: 0.44,
  },
  green: {
    face: 0x4cff54,
    side: 0x0d5414,
    emissive: 0x16a822,
    emissiveIntensity: 0.52,
  },
  ice: {
    face: 0x78ecff,
    side: 0x0e4d70,
    emissive: 0x1e8cb8,
    emissiveIntensity: 0.54,
  },
  red: {
    face: 0xff5a42,
    side: 0x611008,
    emissive: 0xbf2410,
    emissiveIntensity: 0.52,
  },
  purple: {
    face: 0xdc9eff,
    side: 0x4a1d75,
    emissive: 0x8e40d4,
    emissiveIntensity: 0.52,
  },
  pink: {
    face: 0xff82c6,
    side: 0x6b1442,
    emissive: 0xc22778,
    emissiveIntensity: 0.52,
  },
  white: {
    face: 0xffffff,
    side: 0x1c140e,
    emissive: 0xd9d2c7,
    emissiveIntensity: 0.34,
  },
};

export interface BakedText3d {
  url: string;
  width: number;
  height: number;
  aspect: number;
}

const wordCache = new Map<string, BakedText3d>();
const glyphCache = new Map<string, BakedText3d>();
const geometryCache = new Map<string, THREE.BufferGeometry>();

let maxWordCacheEntries = 220;

export function setText3dCacheLimit(limit: number): void {
  const clamped = Math.max(48, Math.min(320, Math.round(limit)));
  maxWordCacheEntries = clamped;
  while (wordCache.size > maxWordCacheEntries) {
    const firstKey = wordCache.keys().next().value;
    if (!firstKey) break;
    wordCache.delete(firstKey);
  }
}

let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedScene: THREE.Scene | null = null;
let sharedCamera: THREE.PerspectiveCamera | null = null;
let sharedFailed = false;
let matPairs: Partial<
  Record<Ps1Text3dColor, { front: THREE.MeshStandardMaterial; side: THREE.MeshStandardMaterial }>
> = {};

function ensureBaker(): boolean {
  if (sharedFailed) return false;
  if (sharedRenderer && sharedScene && sharedCamera) return true;
  if (typeof document === 'undefined') return false;

  const renderer = createSafeWebGLRenderer({
    antialias: false,
    alpha: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  if (!renderer) {
    sharedFailed = true;
    return false;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = false;

  renderer.domElement.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      sharedRenderer = null;
      sharedScene = null;
      sharedCamera = null;
      sharedFailed = true;
    },
    false,
  );

  const scene = new THREE.Scene();

  // Exact warm PS1 directional + rim + hemisphere lighting rig from TitleLogo3d
  const keyLight = new THREE.DirectionalLight(0xfff0c8, 2.45);
  keyLight.position.set(0.6, 4.4, 5.8);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffb560, 1.3);
  rimLight.position.set(-3.8, -2.6, 3.8);
  scene.add(rimLight);

  const hemiLight = new THREE.HemisphereLight(0xbcd0ff, 0x240902, 0.78);
  scene.add(hemiLight);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

  sharedRenderer = renderer;
  sharedScene = scene;
  sharedCamera = camera;
  return true;
}

function getMaterialPair(color: Ps1Text3dColor) {
  const existing = matPairs[color];
  if (existing) return existing;
  const pal = PALETTES[color];
  const front = new THREE.MeshStandardMaterial({
    color: pal.face,
    emissive: pal.emissive,
    emissiveIntensity: pal.emissiveIntensity,
    roughness: 0.44,
    metalness: 0.05,
    flatShading: true,
    toneMapped: false,
  });
  const side = new THREE.MeshStandardMaterial({
    color: pal.side,
    emissive: pal.side,
    emissiveIntensity: 0.18,
    roughness: 0.66,
    metalness: 0.16,
    flatShading: true,
  });
  patchPs1Shader(front);
  patchPs1Shader(side);
  const pair = { front, side };
  matPairs[color] = pair;
  return pair;
}

function getGlyphGeometry(ch: string, isDotPart = false): THREE.BufferGeometry | null {
  const key = isDotPart ? `${ch}__dot` : ch;
  const cached = geometryCache.get(key);
  if (cached) return cached;

  let shape: THREE.Shape | null = null;
  if (isDotPart) {
    if (ch === ':') {
      shape = makePolygonShape([
        [-0.15, -0.14],
        [0.15, -0.14],
        [0.15, -0.4],
        [-0.15, -0.4],
      ]);
    } else if (ch === '!' || ch === '?') {
      shape = makePolygonShape([
        [-0.15, -0.31],
        [0.15, -0.31],
        [0.15, -0.52],
        [-0.15, -0.52],
      ]);
    } else if (ch === '=') {
      shape = makePolygonShape([
        [-0.32, -0.06],
        [0.32, -0.06],
        [0.32, -0.26],
        [-0.32, -0.26],
      ]);
    } else if (ch === '%') {
      shape = makePolygonShape([
        [-0.42, 0.44],
        [-0.14, 0.44],
        [-0.14, 0.16],
        [-0.42, 0.16],
      ]);
    }
  } else {
    shape = buildCrashLetterShape(ch);
  }

  if (!shape) return null;

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.048,
    bevelSize: 0.032,
    bevelSegments: 1,
    curveSegments: 2,
  });
  geo.translate(0, 0, -0.18);
  geometryCache.set(key, geo);
  return geo;
}

function getPercentBottomDotGeometry(): THREE.BufferGeometry {
  const key = '%__dot2';
  const cached = geometryCache.get(key);
  if (cached) return cached;
  const shape = makePolygonShape([
    [0.14, -0.14],
    [0.42, -0.14],
    [0.42, -0.42],
    [0.14, -0.42],
  ]);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.46,
    bevelEnabled: true,
    bevelThickness: 0.052,
    bevelSize: 0.04,
    bevelSegments: 1,
    curveSegments: 2,
  });
  geo.translate(0, 0, -0.18);
  geometryCache.set(key, geo);
  return geo;
}

function charAdvance(ch: string): number {
  if (ch === ' ') return 0.68;
  if (ch === "'" || ch === '.' || ch === ',' || ch === ':' || ch === '!') return 0.52;
  if (ch === '·' || ch === '•') return 0.62;
  if (ch === 'I' || ch === '1' || ch === '(' || ch === ')') return 0.68;
  if (ch === '-' || ch === '/' || ch === '+' || ch === '_') return 0.84;
  if (ch === 'W' || ch === 'M' || ch === '%') return 1.12;
  return 0.94;
}

function addCharMesh(
  parent: THREE.Group,
  ch: string,
  mats: { front: THREE.MeshStandardMaterial; side: THREE.MeshStandardMaterial },
): void {
  const geo = getGlyphGeometry(ch, false);
  if (!geo) return;
  const mesh = new THREE.Mesh(geo, [mats.front, mats.side]);
  parent.add(mesh);

  if (ch === ':' || ch === '!' || ch === '?' || ch === '=' || ch === '%') {
    const dotGeo = getGlyphGeometry(ch, true);
    if (dotGeo) {
      mesh.add(new THREE.Mesh(dotGeo, [mats.front, mats.side]));
    }
    if (ch === '%') {
      mesh.add(new THREE.Mesh(getPercentBottomDotGeometry(), [mats.front, mats.side]));
    }
  }
}

export function bakeWord3d(
  text: string,
  color: Ps1Text3dColor,
  arched = true,
): BakedText3d | null {
  const upper = text.toUpperCase();
  if (!upper.trim()) return null;
  const cacheKey = `${color}|${arched ? 1 : 0}|${upper}`;
  const hit = wordCache.get(cacheKey);
  if (hit) return hit;
  if (!ensureBaker() || !sharedRenderer || !sharedScene || !sharedCamera) return null;

  const group = new THREE.Group();
  const mats = getMaterialPair(color);

  const chars = upper.split('');
  let cursor = 0;
  const entries: Array<{ ch: string; cx: number; idx: number }> = [];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const adv = charAdvance(ch);
    if (ch !== ' ') {
      entries.push({ ch, cx: cursor + adv * 0.5, idx: i });
    }
    cursor += adv;
  }

  const totalW = Math.max(0.9, cursor);
  const halfW = totalW * 0.5;

  for (const e of entries) {
    const x = e.cx - halfW;
    const normX = halfW > 0.5 ? x / halfW : 0;
    const holder = new THREE.Group();
    const archY = arched && entries.length >= 4 ? (1 - normX * normX) * 0.16 : 0;
    const curveZ = arched && entries.length >= 4 ? (1 - normX * normX) * 0.18 : 0;
    const jitterY = Math.sin(e.idx * 1.4) * 0.032;
    holder.position.set(x, archY + jitterY, curveZ);
    const tiltZ = arched
      ? -normX * 0.095 + (e.idx % 2 === 0 ? 1 : -1) * 0.035
      : (e.idx % 2 === 0 ? 1 : -1) * 0.042;
    holder.rotation.set(-0.15, -normX * 0.12, tiltZ);
    holder.scale.set(0.96, 1.08, 1);

    addCharMesh(holder, e.ch, mats);
    group.add(holder);
  }

  sharedScene.add(group);
  group.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(group);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const padX = 0.24;
  const padY = 0.24;
  const targetW = Math.max(1.0, size.x + padX * 2);
  const targetH = Math.max(1.0, size.y + padY * 2);
  const aspect = targetW / targetH;

  // Render crisp low-res PS1 bitmap sized proportionally so every glyph stays chunky & authentic
  const rawPxH = entries.length <= 2 ? 48 : entries.length <= 12 ? 52 : 44;
  const maxPxW = 1400;
  const pxW = Math.min(maxPxW, Math.max(36, Math.round(rawPxH * aspect)));
  const pxH = pxW >= maxPxW ? Math.max(26, Math.round(maxPxW / aspect)) : rawPxH;

  const fovRad = THREE.MathUtils.degToRad(sharedCamera.fov);
  const distForH = (targetH * 0.52) / Math.tan(fovRad * 0.5);
  const distForW = (targetW * 0.52) / (Math.tan(fovRad * 0.5) * aspect);
  const camZ = Math.max(distForH, distForW) + 0.65;

  sharedCamera.aspect = aspect;
  sharedCamera.position.set(center.x + 0.04, center.y - targetH * 0.18, center.z + camZ);
  sharedCamera.lookAt(center.x, center.y, center.z);
  sharedCamera.updateProjectionMatrix();

  sharedRenderer.setSize(pxW, pxH, false);
  sharedRenderer.clear();
  sharedRenderer.render(sharedScene, sharedCamera);

  const url = sharedRenderer.domElement.toDataURL('image/png');
  sharedScene.remove(group);

  const result: BakedText3d = { url, width: pxW, height: pxH, aspect };
  // Keep cache bounded so dynamic timers and low-RAM phones never bloat memory
  while (wordCache.size >= maxWordCacheEntries) {
    const firstKey = wordCache.keys().next().value;
    if (!firstKey) break;
    wordCache.delete(firstKey);
  }
  wordCache.set(cacheKey, result);
  return result;
}

export function bakeGlyph3d(ch: string, color: Ps1Text3dColor): BakedText3d | null {
  const upper = ch.toUpperCase();
  if (upper === ' ') return null;
  const cacheKey = `${color}|${upper}`;
  const hit = glyphCache.get(cacheKey);
  if (hit) return hit;
  if (!ensureBaker() || !sharedRenderer || !sharedScene || !sharedCamera) return null;

  const group = new THREE.Group();
  const mats = getMaterialPair(color);
  group.rotation.set(-0.16, -0.06, 0);
  group.scale.set(0.98, 1.1, 1);
  addCharMesh(group, upper, mats);

  sharedScene.add(group);
  group.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(group);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const isNarrow = upper === ':' || upper === '.' || upper === ',' || upper === "'" || upper === '!' || upper === '·' || upper === '•';
  const targetW = isNarrow
    ? Math.max(0.42, size.x + 0.16)
    : Math.max(0.76, size.x + 0.24);
  const targetH = Math.max(1.2, size.y + 0.28);
  const aspect = targetW / targetH;
  const pxH = 48;
  const pxW = Math.max(16, Math.round(pxH * aspect));

  const fovRad = THREE.MathUtils.degToRad(sharedCamera.fov);
  const camZ =
    Math.max(
      (targetH * 0.54) / Math.tan(fovRad * 0.5),
      (targetW * 0.54) / (Math.tan(fovRad * 0.5) * aspect),
    ) + 0.6;

  sharedCamera.aspect = aspect;
  sharedCamera.position.set(center.x + 0.03, center.y - 0.26, center.z + camZ);
  sharedCamera.lookAt(center.x, center.y, center.z);
  sharedCamera.updateProjectionMatrix();

  sharedRenderer.setSize(pxW, pxH, false);
  sharedRenderer.clear();
  sharedRenderer.render(sharedScene, sharedCamera);

  const url = sharedRenderer.domElement.toDataURL('image/png');
  sharedScene.remove(group);

  const result: BakedText3d = { url, width: pxW, height: pxH, aspect };
  glyphCache.set(cacheKey, result);
  return result;
}
