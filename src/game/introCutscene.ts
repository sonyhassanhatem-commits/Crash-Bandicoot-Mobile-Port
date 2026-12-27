import * as THREE from 'three';
import { applyCrashGlbPose } from './crashGlb';
import {
  computeCrashGlbPose,
  computeCutsceneEffects,
  type CutsceneEffects,
} from './crashRigMath';
import { createBandicootModel, createBossModel, setBandicootExpression, type BandicootRig } from './models';
import { createPs1Material } from './ps1Shader';
import { resolveIntroBeatAt } from './rules';
import type { Ps1TextureSet } from './textures';

export const INTRO_CUTSCENE_DURATION = 45.06;

export interface CutsceneCueUpdate {
  speaker: string | null;
  caption: string | null;
  audioCue: 'castle' | 'evolvo' | 'vortex' | 'reject' | 'uhoh' | 'tawna' | null;
  audioCueKey: string | null;
  glassShatter: boolean;
  skyHex?: number;
  exteriorShot?: boolean;
  fogNear?: number;
  fogFar?: number;
  effects: CutsceneEffects;
}

function toFaceted(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo;
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

function makeLabelTexture(
  text: string,
  bg = '#a6987c',
  fg = '#18110c',
  width = 160,
  height = 44,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#2e2014';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, width - 4, height - 4);
  // Corner rivets
  ctx.fillStyle = '#3b2e20';
  for (const [rx, ry] of [
    [8, 8],
    [width - 8, 8],
    [8, height - 8],
    [width - 8, height - 8],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = fg;
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2 + 1);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

function makeHazardStripeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d99e1a';
  ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#151312';
  for (let x = -64; x < 192; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 12, 0);
    ctx.lineTo(x - 20, 64);
    ctx.lineTo(x - 32, 64);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#2d353c';
  ctx.fillRect(0, 0, 128, 6);
  ctx.fillRect(0, 58, 128, 6);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

function makeRivetedMetalTexture(base = '#3a4b58', rivet = '#1b242c'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#202b34';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 124, 124);
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(128, 64);
  ctx.moveTo(64, 0);
  ctx.lineTo(64, 128);
  ctx.stroke();
  ctx.fillStyle = rivet;
  for (const x of [10, 54, 74, 118]) {
    for (const y of [10, 54, 74, 118]) {
      ctx.fillRect(x - 2, y - 2, 4, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

function makeCastleBrickTexture(base = '#474539', alt = '#3c3b31', mortar = '#1c1b16'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, 128, 128);
  const rows = 4;
  const rowH = 128 / rows;
  const cols = 4;
  const colW = 128 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + offset;
      const y = r * rowH;
      const tone = (r + col) % 3 === 0 ? alt : base;
      ctx.fillStyle = tone;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
      // Subtle moss/highlight top edge
      ctx.fillStyle = 'rgba(255, 245, 210, 0.08)';
      ctx.fillRect(x + 2, y + 2, colW - 4, 3);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(x + 2, y + rowH - 6, colW - 4, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

function makeEmblemNTexture(bg = '#27313a', ring = '#4f5e6b', letter = '#7b8a96'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = ring;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(32, 32, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = letter;
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 32, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

function makeBlimpFinNTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1b0d1f';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#ff7b14';
  ctx.beginPath();
  ctx.moveTo(10, 54);
  ctx.lineTo(14, 10);
  ctx.lineTo(25, 10);
  ctx.lineTo(42, 38);
  ctx.lineTo(42, 10);
  ctx.lineTo(54, 10);
  ctx.lineTo(50, 54);
  ctx.lineTo(39, 54);
  ctx.lineTo(22, 26);
  ctx.lineTo(22, 54);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

function makeRadarTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#041913';
  ctx.fillRect(0, 0, 96, 96);
  ctx.strokeStyle = '#24e688';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(48, 48, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(48, 48, 20, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(48, 8);
  ctx.lineTo(48, 88);
  ctx.moveTo(8, 48);
  ctx.lineTo(88, 48);
  ctx.stroke();
  ctx.strokeStyle = '#7bffbe';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(48, 48);
  ctx.lineTo(74, 24);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

function makeMonitorTexture(rejected: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 176;
  const ctx = c.getContext('2d')!;

  // Dark teal wireframe CRT background matching reference 0:32
  ctx.fillStyle = '#061c22';
  ctx.fillRect(0, 0, 256, 176);

  ctx.strokeStyle = '#124652';
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= 256; x += 18) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 176);
    ctx.stroke();
  }
  for (let y = 0; y <= 176; y += 18) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  // Stylized grey-teal low-poly Bandicoot bust matching BANDICOOT 1.0 wireframe in reference!
  ctx.fillStyle = '#607a7c';
  ctx.strokeStyle = '#9dd4d0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  // Ears & head silhouette
  ctx.moveTo(86, 162);
  ctx.lineTo(78, 92);
  ctx.lineTo(54, 46);
  ctx.lineTo(94, 62);
  ctx.lineTo(128, 30);
  ctx.lineTo(162, 62);
  ctx.lineTo(202, 46);
  ctx.lineTo(178, 92);
  ctx.lineTo(170, 162);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Snout / wide muzzle highlight
  ctx.fillStyle = '#8cb0ae';
  ctx.beginPath();
  ctx.moveTo(88, 122);
  ctx.lineTo(128, 98);
  ctx.lineTo(168, 122);
  ctx.lineTo(154, 152);
  ctx.lineTo(102, 152);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Eyes & wide grinning mouth
  ctx.fillStyle = '#d4f5f0';
  ctx.fillRect(98, 76, 22, 22);
  ctx.fillRect(136, 76, 22, 22);
  ctx.fillStyle = '#071418';
  ctx.fillRect(110, 82, 8, 12);
  ctx.fillRect(140, 82, 8, 12);
  ctx.fillRect(120, 102, 16, 12);
  ctx.fillStyle = '#cceae6';
  ctx.fillRect(102, 126, 52, 14);
  ctx.strokeStyle = '#082026';
  ctx.strokeRect(102, 126, 52, 14);

  // Header text "BANDICOOT 1.0"
  ctx.fillStyle = '#7dffdb';
  ctx.font = 'bold 21px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('BANDICOOT 1.0', 128, 24);

  if (rejected) {
    // Classic bright red REJECT stamp matching reference 0:34
    ctx.fillStyle = 'rgba(130, 8, 8, 0.42)';
    ctx.fillRect(18, 48, 220, 88);
    ctx.strokeStyle = '#ff2b2b';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 48, 220, 88);
    ctx.fillStyle = '#ff2b2b';
    ctx.font = 'bold 48px monospace';
    ctx.fillText('REJECT', 128, 98);
    ctx.strokeStyle = '#ff9494';
    ctx.lineWidth = 1.5;
    ctx.strokeText('REJECT', 128, 98);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

function createStarfieldGroup(
  count: number,
  xSpan: number,
  yMin: number,
  yMax: number,
  zMin: number,
  zMax: number,
  starMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const smallGeo = new THREE.OctahedronGeometry(0.11, 0);
  const brightGeo = new THREE.OctahedronGeometry(0.16, 0);
  for (let i = 0; i < count; i++) {
    const rx = (((i * 73 + 19) % 100) / 100 - 0.5) * xSpan;
    const ry = yMin + (((i * 41 + 7) % 100) / 100) * (yMax - yMin);
    const rz = zMin + ((i % 7) / 6) * (zMax - zMin);
    const star = new THREE.Mesh(i % 5 === 0 ? brightGeo : smallGeo, starMat);
    star.position.set(rx, ry, rz);
    g.add(star);
  }
  return g;
}

function createLayeredCloudCluster(
  x: number,
  y: number,
  z: number,
  scaleX: number,
  baseMat: THREE.Material,
  rimMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const puffSpecs = [
    { px: 0, py: 0.25, pz: 0, r: 1.9, sx: 1.7, sy: 0.72, sz: 0.7 },
    { px: -1.65, py: -0.1, pz: 0.15, r: 1.45, sx: 1.45, sy: 0.62, sz: 0.65 },
    { px: 1.75, py: -0.05, pz: 0.1, r: 1.55, sx: 1.5, sy: 0.64, sz: 0.65 },
    { px: 0.65, py: 0.68, pz: -0.15, r: 1.25, sx: 1.3, sy: 0.65, sz: 0.6 },
  ];
  for (let i = 0; i < puffSpecs.length; i++) {
    const p = puffSpecs[i];
    const m = new THREE.Mesh(
      toFaceted(new THREE.IcosahedronGeometry(p.r, 1)),
      i === 3 ? rimMat : baseMat,
    );
    m.position.set(p.px * scaleX, p.py, p.pz);
    m.scale.set(p.sx * scaleX, p.sy, p.sz);
    g.add(m);
  }
  return g;
}

function createLabAssistantMesh(
  isLeft: boolean,
  silhouette = false,
): THREE.Group {
  const g = new THREE.Group();
  const skinMat = createPs1Material({ color: silhouette ? 0x050608 : 0xde9e7c, roughness: 0.86 });
  const skinShadeMat = createPs1Material({ color: silhouette ? 0x040507 : 0xc47e5e, roughness: 0.88 });
  const coatMat = createPs1Material({ color: silhouette ? 0x06080c : 0xe4e8ef, roughness: 0.82 });
  const coatShadeMat = createPs1Material({ color: silhouette ? 0x040508 : 0xc4cad4, roughness: 0.86 });
  const hairMat = createPs1Material({ color: silhouette ? 0x030305 : 0x6b3a1d, roughness: 0.9 });
  const eyeMat = createPs1Material({ color: 0xfafafa, roughness: 0.4 });
  const darkMat = createPs1Material({ color: 0x101015, roughness: 0.72 });
  const shoeMat = createPs1Material({ color: silhouette ? 0x030406 : 0x1e1a22, roughness: 0.82 });

  // Stanced angled white legs + shoes (matches images_ec2d6693.jpg!)
  for (const s of [-1, 1] as const) {
    const leg = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.11, 0.085, 0.95, 6)), coatShadeMat);
    leg.position.set(s * 0.24, 0.48, 0);
    leg.rotation.z = s * -0.18;
    const shoe = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.20, 0.14, 0.36)), shoeMat);
    shoe.position.set(s * 0.34, 0.07, 0.08);
    g.add(leg, shoe);
  }

  // Tapered flared white lab coat + notched collar
  const coatSkirt = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.24, 0.44, 0.72, 6)), coatMat);
  coatSkirt.position.y = 1.15;
  const coatChest = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.32, 0.22, 0.62, 6)), coatMat);
  coatChest.position.y = 1.76;
  const collar = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.24, 0.30, 0.14, 6)), coatShadeMat);
  collar.position.y = 2.08;
  g.add(coatSkirt, coatChest, collar);

  // Iconic PS1 Lab Assistant Head: tall inverted-wedge skull, flat-top spiky hair, big pointed nose, huge scared white eyes!
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.38, 0.06);
  headGroup.rotation.y = isLeft ? 0.35 : -0.35;
  g.add(headGroup);

  const chin = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.24, 0.13, 0.32, 6)), skinShadeMat);
  chin.position.y = -0.10;
  const face = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.32, 0.24, 0.38, 6)), skinMat);
  face.position.y = 0.20;
  headGroup.add(chin, face);

  // Flat-top ginger/light-brown hair slab
  const hairBase = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.34, 0.31, 0.14, 6)), hairMat);
  hairBase.position.set(0, 0.43, -0.02);
  headGroup.add(hairBase);
  for (const sx of [-0.14, 0, 0.14]) {
    const spike = new THREE.Mesh(toFaceted(new THREE.ConeGeometry(0.09, 0.18, 4)), hairMat);
    spike.position.set(sx, 0.54, -0.02);
    headGroup.add(spike);
  }

  // Big protruding pointed nose + tense mouth
  const nose = new THREE.Mesh(toFaceted(new THREE.ConeGeometry(0.11, 0.34, 4)), skinMat);
  nose.rotation.x = Math.PI / 2 - 0.12;
  nose.position.set(0, 0.14, 0.34);
  const mouth = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.16, 0.045, 0.06)), darkMat);
  mouth.position.set(0, -0.08, 0.22);
  headGroup.add(nose, mouth);

  // Large wide scared eyes
  for (const s of [-1, 1] as const) {
    const eye = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.095, 0.095, 0.07, 7)), eyeMat);
    eye.rotation.x = Math.PI / 2;
    eye.scale.set(0.9, 1.0, 1.45);
    eye.position.set(s * 0.13, 0.24, 0.23);
    const pup = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.04, 0.055, 0.05)), darkMat);
    pup.position.set(s * 0.12, 0.24, 0.26);
    const brow = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.16, 0.04, 0.07)), hairMat);
    brow.position.set(s * 0.13, 0.35, 0.24);
    brow.rotation.z = s * 0.16;
    headGroup.add(eye, pup, brow);
  }

  // Arms reaching forward/inward to grab Tawna's outstretched arms!
  const reachDir = isLeft ? 1 : -1;
  for (const armIdx of [-1, 1] as const) {
    const sleeve = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.08, 0.065, 0.72, 5)), coatMat);
    sleeve.position.set(reachDir * 0.34, 1.88 + armIdx * 0.05, 0.26 + armIdx * 0.08);
    sleeve.rotation.z = reachDir * -1.18;
    sleeve.rotation.y = reachDir * -0.35;
    const hand = new THREE.Mesh(toFaceted(new THREE.DodecahedronGeometry(0.11, 0)), skinMat);
    hand.position.set(reachDir * 0.68, 1.98 + armIdx * 0.04, 0.38 + armIdx * 0.10);
    g.add(sleeve, hand);
  }

  return g;
}

function createTawnaModel(): { root: THREE.Group; armL: THREE.Group; armR: THREE.Group; head: THREE.Group } {
  const g = new THREE.Group();
  const furMat = createPs1Material({ color: 0xf0520c, roughness: 0.76 });
  const furShadeMat = createPs1Material({ color: 0xd13d06, roughness: 0.8 });
  const muzzleMat = createPs1Material({ color: 0xf2a99c, roughness: 0.82 });
  const topMat = createPs1Material({ color: 0xc21336, roughness: 0.74 });
  const shortsMat = createPs1Material({ color: 0x0f3dc4, roughness: 0.78 });
  const shortsDarkMat = createPs1Material({ color: 0x0a1c6b, roughness: 0.8 });
  const shoeMat = createPs1Material({ color: 0x6b0b14, roughness: 0.75 });
  const soleMat = createPs1Material({ color: 0xe6e6e2, roughness: 0.75 });
  const hairMat = createPs1Material({
    color: 0xf7dc1a,
    emissive: 0x423200,
    emissiveIntensity: 0.22,
    roughness: 0.65,
  });
  const hairClipMat = createPs1Material({ color: 0x5c0e1d, roughness: 0.78 });
  const eyeWhiteMat = createPs1Material({ color: 0xffffff, roughness: 0.45 });
  const irisGreenMat = createPs1Material({ color: 0x16a83a, roughness: 0.5 });
  const lidPurpleMat = createPs1Material({ color: 0x733075, roughness: 0.7 });
  const lipRedMat = createPs1Material({ color: 0xd91224, roughness: 0.5 });
  const darkMat = createPs1Material({ color: 0x140d10, roughness: 0.78 });

  // Splayed slender legs + PS1 maroon & white-laced sneakers (matches both reference images!)
  for (const s of [-1, 1] as const) {
    const legGroup = new THREE.Group();
    legGroup.position.set(s * 0.16, 0.96, 0);
    legGroup.rotation.z = s * 0.17;

    const thigh = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.11, 0.085, 0.46, 6)), furMat);
    thigh.position.y = -0.22;
    const calf = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.082, 0.062, 0.44, 6)), furMat);
    calf.position.y = -0.64;
    const cuff = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.085, 0.075, 0.08, 6)), topMat);
    cuff.position.y = -0.84;
    const shoe = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.19, 0.12, 0.34)), shoeMat);
    shoe.position.set(0, -0.90, 0.08);
    const laces = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.08, 0.05, 0.14)), soleMat);
    laces.position.set(0, -0.84, 0.12);
    const sole = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.21, 0.05, 0.37)), soleMat);
    sole.position.set(0, -0.95, 0.08);
    legGroup.add(thigh, calf, cuff, shoe, laces, sole);
    g.add(legGroup);
  }

  // Royal blue denim shorts with darker navy V-waistband + tiny black diamond button
  const shortsHip = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.24, 0.28, 0.34, 7)), shortsMat);
  shortsHip.position.y = 1.10;
  shortsHip.scale.set(1.08, 1.0, 0.82);
  const waistV = new THREE.Mesh(toFaceted(new THREE.ConeGeometry(0.22, 0.28, 4)), shortsDarkMat);
  waistV.rotation.x = Math.PI;
  waistV.position.set(0, 1.14, 0.14);
  waistV.scale.set(1.05, 1.0, 0.55);
  const buttonDot = new THREE.Mesh(toFaceted(new THREE.OctahedronGeometry(0.032, 0)), darkMat);
  buttonDot.position.set(0, 1.22, 0.22);
  g.add(shortsHip, waistV, buttonDot);

  // Seamless deep crimson-maroon hourglass bodice meeting shorts waist (no bare midriff!)
  const waist = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.26, 0.17, 0.34, 7)), topMat);
  waist.position.y = 1.43;
  waist.scale.set(1.05, 1.0, 0.78);
  const chest = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.32, 0.24, 0.38, 7)), topMat);
  chest.position.y = 1.77;
  chest.scale.set(1.12, 1.0, 0.86);
  const bustContour = new THREE.Mesh(toFaceted(new THREE.DodecahedronGeometry(0.22, 0)), topMat);
  bustContour.position.set(0, 1.76, 0.14);
  bustContour.scale.set(1.25, 0.72, 0.65);
  const neck = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.085, 0.10, 0.18, 6)), furShadeMat);
  neck.position.y = 2.02;
  g.add(waist, chest, bustContour, neck);

  // Long slender outstretched arms (left & right) held horizontally/slightly upward so assistants hold them cleanly!
  const makeTawnaArm = (side: -1 | 1) => {
    const ag = new THREE.Group();
    ag.position.set(side * 0.31, 1.91, 0);
    const upper = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.065, 0.055, 0.44, 5)), furMat);
    upper.rotation.z = side * -1.42;
    upper.position.set(side * 0.22, 0.03, 0);
    const forearm = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.055, 0.045, 0.42, 5)), furMat);
    forearm.rotation.z = side * -1.54;
    forearm.position.set(side * 0.62, 0.05, 0.04);
    const hand = new THREE.Mesh(toFaceted(new THREE.DodecahedronGeometry(0.085, 0)), furMat);
    hand.scale.set(1.35, 0.8, 0.9);
    hand.position.set(side * 0.86, 0.06, 0.06);
    ag.add(upper, forearm, hand);
    g.add(ag);
    return ag;
  };
  const armL = makeTawnaArm(-1);
  const armR = makeTawnaArm(1);

  // Expressive PS1 Tawna Head & Voluminous Swept Yellow Hair (hair framed BEHIND face so face/muzzle/lips stay 100% clear!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.24, 0.06);
  g.add(headGroup);

  const cranium = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.20, 0.17, 0.40, 7)), furMat);
  cranium.scale.set(1.04, 1.0, 0.92);
  headGroup.add(cranium);

  const muzzle = new THREE.Mesh(toFaceted(new THREE.DodecahedronGeometry(0.18, 0)), muzzleMat);
  muzzle.position.set(0, -0.09, 0.17);
  muzzle.scale.set(1.18, 0.85, 0.90);
  headGroup.add(muzzle);

  const noseTip = new THREE.Mesh(toFaceted(new THREE.OctahedronGeometry(0.048, 0)), darkMat);
  noseTip.position.set(0, -0.01, 0.33);
  headGroup.add(noseTip);

  // Red lipstick open gasp mouth matching images_ec2d6693.jpg!
  const lipsRing = new THREE.Mesh(toFaceted(new THREE.TorusGeometry(0.068, 0.025, 4, 8)), lipRedMat);
  lipsRing.position.set(0, -0.14, 0.30);
  lipsRing.scale.set(1.22, 0.95, 0.8);
  const mouthHole = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.095, 0.085, 0.06)), darkMat);
  mouthHole.position.set(0, -0.14, 0.295);
  headGroup.add(lipsRing, mouthHole);

  // Green eyes + dark winged lashes + purple-mauve eyelids
  for (const s of [-1, 1] as const) {
    const eye = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.068, 0.068, 0.05, 7)), eyeWhiteMat);
    eye.rotation.x = Math.PI / 2;
    eye.scale.set(1.05, 1.0, 1.32);
    eye.position.set(s * 0.092, 0.075, 0.21);
    const iris = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.042, 0.042, 0.055, 6)), irisGreenMat);
    iris.rotation.x = Math.PI / 2;
    iris.position.set(s * 0.09, 0.07, 0.225);
    const pup = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.028, 0.036, 0.06)), darkMat);
    pup.position.set(s * 0.09, 0.07, 0.235);
    const eyelid = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.14, 0.062, 0.08)), lidPurpleMat);
    eyelid.position.set(s * 0.095, 0.135, 0.22);
    eyelid.rotation.z = s * -0.14;
    const lash = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.07, 0.022, 0.04)), darkMat);
    lash.position.set(s * 0.16, 0.125, 0.23);
    lash.rotation.z = s * 0.35;
    headGroup.add(eye, iris, pup, eyelid, lash);
  }

  // Luminous voluminous blonde swept hair framing sides & back behind cranium (never occluding face!)
  const hairCrown = new THREE.Mesh(toFaceted(new THREE.ConeGeometry(0.30, 0.50, 6)), hairMat);
  hairCrown.position.set(0.02, 0.38, -0.12);
  hairCrown.rotation.x = -0.26;
  const hairBack = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.38, 0.50, 0.64, 7)), hairMat);
  hairBack.position.set(0, 0.04, -0.26);
  hairBack.scale.set(1.22, 1.0, 0.45);
  const hairTuft = new THREE.Mesh(toFaceted(new THREE.ConeGeometry(0.06, 0.16, 4)), hairClipMat);
  hairTuft.position.set(-0.04, 0.42, 0.08);
  hairTuft.rotation.z = 0.22;
  headGroup.add(hairCrown, hairBack, hairTuft);

  for (const s of [-1, 1] as const) {
    const wingTop = new THREE.Mesh(toFaceted(new THREE.ConeGeometry(0.22, 0.52, 5)), hairMat);
    wingTop.position.set(s * 0.30, 0.16, -0.14);
    wingTop.rotation.z = s * -0.58;
    wingTop.rotation.x = -0.18;
    const wingLow = new THREE.Mesh(toFaceted(new THREE.ConeGeometry(0.24, 0.54, 5)), hairMat);
    wingLow.position.set(s * 0.35, -0.14, -0.16);
    wingLow.rotation.z = s * -0.88;
    headGroup.add(wingTop, wingLow);
  }

  return { root: g, armL, armR, head: headGroup };
}

function stripCutsceneBossProps(model: THREE.Group, isCortex: boolean): void {
  if (isCortex) {
    const hover = model.getObjectByName('cortexHover');
    if (hover) hover.visible = false;
    const gun = model.getObjectByName('cortexGun');
    if (gun) gun.visible = false;
  } else {
    const fl = model.getObjectByName('flaskL');
    if (fl) fl.visible = false;
    const fr = model.getObjectByName('flaskR');
    if (fr) fr.visible = false;
  }
}

export class IntroCutsceneDirector {
  public readonly root = new THREE.Group();
  private lastCueKey: string | null = null;
  private monitorRejected = false;
  private glassShattered = false;

  private shot1Group = new THREE.Group();
  private shot2Group = new THREE.Group();
  private shot3Group = new THREE.Group();
  private shot4Group = new THREE.Group();
  private shot5Group = new THREE.Group();
  private shot6Group = new THREE.Group();

  // Shot 1
  private blimp = new THREE.Group();
  private s1Smoke: { mesh: THREE.Mesh; baseX: number; baseY: number; phase: number }[] = [];
  private s1LightningBolts: THREE.Group[] = [];
  private s1LightningLight!: THREE.PointLight;
  private s1Searchlights: THREE.Group[] = [];

  // Shot 2
  private s2EvolvoGroup = new THREE.Group();
  private s2TopRings: THREE.Mesh[] = [];
  private s2LowerRings: THREE.Mesh[] = [];
  private s2RayArcs: THREE.Object3D[] = [];
  private s2RayParticles: { mesh: THREE.Mesh; angle: number; speed: number; radius: number; yBase: number }[] = [];
  private s2Bolts: THREE.Object3D[] = [];
  private s2BlueParticles: { mesh: THREE.Mesh; angle: number; speed: number; radius: number; phase: number }[] = [];
  private s2ArcLight!: THREE.PointLight;
  private s2HeroKey!: THREE.PointLight;
  private s2RayLight!: THREE.PointLight;
  private s2CoreBeam!: THREE.Mesh;
  private s2CrashPivot = new THREE.Group();
  private s2Crash: BandicootRig;
  private s2Cortex: THREE.Group;
  private s2Brio: THREE.Group;

  // Shot 3
  private s3LampGroup = new THREE.Group();
  private s3CageEyes: { group: THREE.Group; baseScaleY: number }[] = [];
  private s3BandicootDoor = new THREE.Group();
  private s3Lift = new THREE.Group();
  private s3Chair = new THREE.Group();
  private s3Lever = new THREE.Group();
  private s3Crash: BandicootRig;
  private s3Cortex: THREE.Group;
  private s3Brio: THREE.Group;
  private s3Vortex = new THREE.Group();
  private s3VortexCoreMat!: THREE.MeshStandardMaterial;
  private s3AlarmBeacon = new THREE.Group();
  private s3AlarmLight!: THREE.PointLight;
  private s3EnergyRings: THREE.Mesh[] = [];

  // Shot 4
  private s4ScreenMesh!: THREE.Mesh;
  private s4ScreenOkTex: THREE.CanvasTexture;
  private s4ScreenRejectTex: THREE.CanvasTexture;
  private s4Arc!: THREE.Mesh;
  private s4Vortex = new THREE.Group();
  private s4Crash: BandicootRig;
  private s4Cortex: THREE.Group;
  private s4AlarmBeacon = new THREE.Group();
  private s4AlarmLight!: THREE.PointLight;

  // Shot 5
  private s5Crash: BandicootRig;
  private s5Pane!: THREE.Mesh;
  private s5BurstHalo!: THREE.Mesh;
  private s5BurstLight!: THREE.PointLight;
  private s5CrashWarmKey!: THREE.PointLight;
  private s5Shards: {
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    rx: number;
    ry: number;
  }[] = [];

  // Shot 6
  private s6DownedLab!: THREE.Group;
  private s6LampGroup = new THREE.Group();
  private s6Tawna!: { root: THREE.Group; armL: THREE.Group; armR: THREE.Group; head: THREE.Group };
  private s6Assistants: THREE.Group[] = [];
  private s6Spot!: THREE.SpotLight;
  private s6BackLightning!: THREE.PointLight;
  private s6FadeMesh!: THREE.Mesh;

  private lastUpdateT = 0;

  constructor(textures: Ps1TextureSet) {
    this.s4ScreenOkTex = makeMonitorTexture(false);
    this.s4ScreenRejectTex = makeMonitorTexture(true);

    const hazardTex = makeHazardStripeTexture();
    const rivetTex = makeRivetedMetalTexture();
    const blimpFinTex = makeBlimpFinNTexture();
    const wallBrickTex = makeCastleBrickTexture('#585445', '#494639', '#1b1a14');
    wallBrickTex.repeat.set(8, 6);
    const towerBrickTex = makeCastleBrickTexture('#4d574c', '#3d453d', '#181c18');
    towerBrickTex.repeat.set(4, 6);

    const castleStoneMat = createPs1Material({
      map: towerBrickTex,
      color: 0xffffff,
      roughness: 0.92,
    });
    const dungeonWallMat = createPs1Material({
      map: wallBrickTex,
      color: 0xffffff,
      roughness: 0.94,
    });
    const spireMat = createPs1Material({
      map: towerBrickTex,
      color: 0x627482,
      roughness: 0.88,
    });
    const metalMat = createPs1Material({
      map: rivetTex,
      color: 0x99b0c2,
      roughness: 0.54,
      metalness: 0.32,
    });
    const hazardMat = createPs1Material({
      map: hazardTex,
      color: 0xffffff,
      roughness: 0.65,
    });
    const brassMat = createPs1Material({ color: 0x8a642c, roughness: 0.5, metalness: 0.42 });
    const cyanGlowMat = createPs1Material({
      color: 0x64f8ff,
      emissive: 0x00d9ff,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    const orangeGlowMat = createPs1Material({
      color: 0xffb326,
      emissive: 0xff6200,
      emissiveIntensity: 1.35,
      roughness: 0.22,
    });
    const greenAcidMat = createPs1Material({
      color: 0x76ff58,
      emissive: 0x24bf16,
      emissiveIntensity: 1.1,
      roughness: 0.3,
    });
    const lavaGlowMat = createPs1Material({
      color: 0xff5a14,
      emissive: 0xe62900,
      emissiveIntensity: 1.3,
      roughness: 0.3,
    });
    const starMat = createPs1Material({ color: 0xfff8de, emissive: 0xfff2ba, emissiveIntensity: 1.2 });
    starMat.fog = false;
    const cloudDarkMat = createPs1Material({ color: 0x22293e, roughness: 0.95 });
    const cloudRimMat = createPs1Material({ color: 0x354061, roughness: 0.9 });
    const nightWinMat = createPs1Material({
      color: 0x162b68,
      emissive: 0x0d1b47,
      emissiveIntensity: 0.95,
      roughness: 0.55,
    });
    const strapMat = createPs1Material({ color: 0x1e1410, roughness: 0.88 });
    const pitchBlackMat = createPs1Material({ color: 0x030305, roughness: 1.0 });

    const makeStarryArchedWindow = (w: number, h: number, frameMat = dungeonWallMat): THREE.Group => {
      const wg = new THREE.Group();
      const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), nightWinMat);
      wg.add(glass);
      // Curved top arch insert
      const topArch = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.5, 0.14, 10, 1, false, 0, Math.PI), nightWinMat);
      topArch.rotation.x = Math.PI / 2;
      topArch.rotation.z = Math.PI / 2;
      topArch.position.y = h * 0.5 - 0.04;
      wg.add(topArch);

      const barV = new THREE.Mesh(new THREE.BoxGeometry(0.09, h + w * 0.45, 0.2), metalMat);
      barV.position.y = w * 0.15;
      const barH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, 0.2), metalMat);
      const barH2 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, 0.2), metalMat);
      barH2.position.y = h * 0.28;
      wg.add(barV, barH, barH2);

      for (let i = 0; i < 9; i++) {
        const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), starMat);
        st.position.set(
          (((i * 37) % 10) / 10) * (w * 0.72) - w * 0.36,
          (((i * 53) % 10) / 10) * (h * 0.8) - h * 0.32,
          0.06,
        );
        wg.add(st);
      }
      const archL = new THREE.Mesh(new THREE.BoxGeometry(0.36, h + 0.45, 0.46), frameMat);
      archL.position.set(-w / 2 - 0.18, 0.08, 0.14);
      const archR = archL.clone();
      archR.position.x = w / 2 + 0.18;
      const archCrown = new THREE.Mesh(new THREE.TorusGeometry(w * 0.5 + 0.18, 0.22, 5, 10, Math.PI), frameMat);
      archCrown.position.set(0, h / 2, 0.14);
      wg.add(archL, archR, archCrown);
      return wg;
    };

    // =========================================================================
    // SHOT 1 (0:00 - 4.16s): Night Sky, Layered Clouds, Cortex Blimp & Castle Tower
    // =========================================================================
    this.root.add(this.shot1Group);
    this.shot1Group.add(createStarfieldGroup(95, 52, 0.5, 25, -34, -22, starMat));
    for (const [cx, cy, sx] of [
      [-12, 3.2, 1.3],
      [-4.2, 1.9, 1.4],
      [6.5, 3.6, 1.35],
      [13.5, 2.2, 1.25],
    ]) {
      this.shot1Group.add(createLayeredCloudCluster(cx, cy, -19, sx, cloudDarkMat, cloudRimMat));
    }

    // Dramatic forked storm lightning bolts illuminating the night sky behind the castle
    const boltSkyMat = new THREE.MeshBasicMaterial({ color: 0xe6f4ff, fog: false });
    const makeSkyBolt = (bx: number, by: number, bz: number, tilt: number) => {
      const bg = new THREE.Group();
      const addSeg = (x1: number, y1: number, x2: number, y2: number, thick: number) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) + thick * 0.4;
        const seg = new THREE.Mesh(new THREE.BoxGeometry(thick, len, 0.12), boltSkyMat);
        seg.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, 0);
        seg.rotation.z = Math.atan2(dy, dx) - Math.PI * 0.5;
        bg.add(seg);
      };
      // Continuous jagged main trunk + two sharp forks
      const trunk: Array<[number, number]> = [
        [0.0, 6.8],
        [-0.95, 3.8],
        [0.45, 1.5],
        [-0.7, -1.2],
        [0.35, -3.7],
        [-0.35, -5.8],
      ];
      for (let i = 0; i < trunk.length - 1; i++) {
        addSeg(trunk[i][0], trunk[i][1], trunk[i + 1][0], trunk[i + 1][1], 0.30 - i * 0.035);
      }
      addSeg(-0.95, 3.8, -2.5, 1.8, 0.16);
      addSeg(-2.5, 1.8, -3.2, 0.1, 0.11);
      addSeg(-0.7, -1.2, 1.1, -2.6, 0.15);
      addSeg(1.1, -2.6, 1.8, -4.1, 0.10);
      bg.position.set(bx, by, bz);
      bg.rotation.z = tilt;
      bg.visible = false;
      this.shot1Group.add(bg);
      return bg;
    };
    this.s1LightningBolts = [
      makeSkyBolt(-6.5, 9.8, -18.2, 0.08),
      makeSkyBolt(5.8, 10.6, -18.0, -0.14),
      makeSkyBolt(0.8, 11.4, -18.4, 0.18),
    ];
    this.s1LightningLight = new THREE.PointLight(0xaad6ff, 0, 55);
    this.s1LightningLight.position.set(0.5, 13.5, -5.0);
    this.shot1Group.add(this.s1LightningLight);

    // Subtle sweeping castle searchlight shafts cutting through the fog
    const searchMat = new THREE.MeshBasicMaterial({
      color: 0xbcd8ff,
      transparent: true,
      opacity: 0.05,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
    });
    for (const [sx, sy, sz] of [
      [-1.8, 4.6, -12.0],
      [2.6, 5.2, -12.0],
    ]) {
      const sg = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 2.25, 18, 8, 1, true), searchMat);
      shaft.position.y = 9.0;
      sg.add(shaft);
      sg.position.set(sx, sy, sz);
      this.shot1Group.add(sg);
      this.s1Searchlights.push(sg);
    }

    // Volcanic rocky island cliff base
    const islandBase = new THREE.Mesh(
      toFaceted(new THREE.ConeGeometry(9.6, 7.6, 8)),
      createPs1Material({ map: textures.stone, color: 0x352c28, roughness: 0.95 }),
    );
    islandBase.position.set(1.2, -1.6, -13);
    this.shot1Group.add(islandBase);

    for (const [lx, ly, lh] of [
      [0.2, 1.4, 2.4],
      [1.1, 2.2, 2.0],
      [-0.8, 0.2, 1.8],
    ]) {
      const lava = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.55, lh, 0.9)), lavaGlowMat);
      lava.position.set(lx, ly, -10.8);
      this.shot1Group.add(lava);
    }

    // Factory wing left + smoking chimneys
    const factoryBody = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(4.4, 2.6, 3.0)), spireMat);
    factoryBody.position.set(-4.2, 0.3, -12.4);
    this.shot1Group.add(factoryBody);
    for (const sx of [-5.5, -4.3]) {
      const stack = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.28, 0.36, 2.8, 7)), metalMat);
      stack.position.set(sx, 2.2, -12.1);
      this.shot1Group.add(stack);
      for (let p = 0; p < 3; p++) {
        const sm = new THREE.Mesh(toFaceted(new THREE.IcosahedronGeometry(0.42 + p * 0.14, 1)), cloudRimMat);
        sm.position.set(sx, 3.8 + p * 0.9, -12.1);
        this.shot1Group.add(sm);
        this.s1Smoke.push({ mesh: sm, baseX: sx, baseY: 3.8 + p * 0.9, phase: p * 1.1 + sx });
      }
    }
    for (const dx of [-5.6, -4.6, -3.6]) {
      const acidWin = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.42, 0.54, 0.3)), greenAcidMat);
      acidWin.position.set(dx, 0.55, -10.85);
      this.shot1Group.add(acidWin);
    }

    // Tall Castle Spire Tower with gothic buttresses, cyan energy crystal & lit battlements
    const spireBase = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(1.42, 2.75, 12.6, 8)), spireMat);
    spireBase.position.set(2.4, 5.4, -12.2);
    const spireTop = new THREE.Mesh(toFaceted(new THREE.ConeGeometry(1.55, 4.6, 8)), spireMat);
    spireTop.position.set(2.4, 13.8, -12.2);
    const spireCollar = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(1.75, 1.75, 0.55, 8)), hazardMat);
    spireCollar.position.set(2.4, 11.4, -12.2);
    const spireBeacon = new THREE.Mesh(toFaceted(new THREE.OctahedronGeometry(0.45, 0)), orangeGlowMat);
    spireBeacon.position.set(2.4, 16.3, -12.2);
    const spireRibL = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.95, 8.8, 2.3)), createPs1Material({ map: textures.stone, color: 0x6b472b, roughness: 0.9 }));
    spireRibL.position.set(0.85, 5.8, -11.7);
    const spireRibR = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.82, 6.6, 2.1)), createPs1Material({ map: textures.stone, color: 0x3b4d54, roughness: 0.9 }));
    spireRibR.position.set(3.95, 6.2, -11.7);
    const spireCrystal = new THREE.Mesh(toFaceted(new THREE.OctahedronGeometry(0.75, 0)), cyanGlowMat);
    spireCrystal.position.set(2.4, 7.6, -10.4);
    const spireAmber = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.85, 1.9, 0.45)), orangeGlowMat);
    spireAmber.position.set(2.4, 10.1, -10.5);
    this.shot1Group.add(spireBase, spireTop, spireCollar, spireBeacon, spireRibL, spireRibR, spireCrystal, spireAmber);

    // Smooth layered Cortex Blimp (LatheGeometry ribbed hull + N tail fin + gondola)
    const blimpPoints = [
      new THREE.Vector2(0.01, -3.2),
      new THREE.Vector2(0.82, -2.2),
      new THREE.Vector2(1.42, -0.8),
      new THREE.Vector2(1.48, 0.6),
      new THREE.Vector2(1.12, 2.1),
      new THREE.Vector2(0.01, 3.1),
    ];
    const blimpHullGeo = toFaceted(new THREE.LatheGeometry(blimpPoints, 12));
    const blimpHullMat = createPs1Material({ map: rivetTex, color: 0x45224e, roughness: 0.72 });
    const blimpHull = new THREE.Mesh(blimpHullGeo, blimpHullMat);
    blimpHull.rotation.z = -Math.PI / 2;
    const gondola = new THREE.Mesh(
      toFaceted(new THREE.BoxGeometry(2.35, 0.78, 0.92)),
      createPs1Material({ color: 0x8c161e, roughness: 0.72 }),
    );
    gondola.position.y = -1.55;
    for (const px of [-0.65, 0, 0.65]) {
      const port = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.98), orangeGlowMat);
      port.position.set(px, -1.52, 0);
      this.blimp.add(port);
    }
    const blimpFinTop = new THREE.Mesh(
      toFaceted(new THREE.BoxGeometry(1.45, 1.45, 0.16)),
      createPs1Material({ map: blimpFinTex, roughness: 0.65 }),
    );
    blimpFinTop.position.set(-2.35, 0.98, 0);
    const blimpFinSide = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(1.2, 0.14, 2.4)), createPs1Material({ color: 0x331438, roughness: 0.78 }));
    blimpFinSide.position.set(-2.35, 0, 0);
    this.blimp.add(blimpHull, gondola, blimpFinTop, blimpFinSide);
    this.blimp.position.set(-7.6, 10.6, -13);
    this.shot1Group.add(this.blimp);

    const s1Light = new THREE.DirectionalLight(0xa3baff, 0.85);
    s1Light.position.set(-6, 12, 8);
    const s1LavaFill = new THREE.PointLight(0xff6b24, 2.0, 14);
    s1LavaFill.position.set(-1.5, 2.5, -8.5);
    this.shot1Group.add(s1Light, s1LavaFill);

    // =========================================================================
    // SHOT 2 (4.16 - 16.85s): Intense Orbital Evolvo-Ray Reveal -> Close-Up Table Shock (Skeleton + Blue FX!)
    // =========================================================================
    this.root.add(this.shot2Group);
    const s2Floor = new THREE.Mesh(new THREE.BoxGeometry(36, 1, 24), dungeonWallMat);
    s2Floor.position.set(0, -0.5, 0);
    const s2Wall = new THREE.Mesh(new THREE.BoxGeometry(36, 26, 1), dungeonWallMat);
    s2Wall.position.set(0, 12.0, -7.2);
    const s2WallL = new THREE.Mesh(new THREE.BoxGeometry(1, 26, 24), dungeonWallMat);
    s2WallL.position.set(-16.5, 12.0, 2.0);
    const s2WallR = new THREE.Mesh(new THREE.BoxGeometry(1, 26, 24), dungeonWallMat);
    s2WallR.position.set(16.5, 12.0, 2.0);
    this.shot2Group.add(s2Floor, s2Wall, s2WallL, s2WallR);

    const winL = makeStarryArchedWindow(1.8, 2.9, dungeonWallMat);
    winL.position.set(-3.3, 3.1, -6.55);
    const winR = makeStarryArchedWindow(1.85, 2.95, dungeonWallMat);
    winR.position.set(3.3, 2.9, -6.55);
    const winTopL = makeStarryArchedWindow(1.9, 2.8, dungeonWallMat);
    winTopL.position.set(-5.8, 9.2, -6.55);
    const winTopR = makeStarryArchedWindow(1.9, 2.8, dungeonWallMat);
    winTopR.position.set(5.8, 8.6, -6.55);
    this.shot2Group.add(winL, winR, winTopL, winTopR);

    // Hanging overhead shade lamp on upper-left
    const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 8.2, 5), metalMat);
    lampCord.position.set(-1.75, 7.6, -1.65);
    const lampShade = new THREE.Mesh(toFaceted(new THREE.ConeGeometry(0.66, 0.46, 8, 1, true)), metalMat);
    lampShade.position.set(-1.75, 3.55, -1.65);
    const lampBulb = new THREE.Mesh(
      toFaceted(new THREE.IcosahedronGeometry(0.22, 1)),
      createPs1Material({ color: 0xfff6d2, emissive: 0xffb84d, emissiveIntensity: 1.4 }),
    );
    lampBulb.position.set(-1.75, 3.28, -1.65);
    const lampLight = new THREE.PointLight(0xffbe6b, 2.4, 11.5);
    lampLight.position.set(-1.75, 3.1, -1.1);
    this.shot2Group.add(lampCord, lampShade, lampBulb, lampLight);

    // Massive, Intense Diagonally-Tilted Evolvo-Ray Machine emerging from upper-left toward Crash
    this.s2EvolvoGroup.position.set(-1.15, 7.55, -1.05);
    this.s2EvolvoGroup.rotation.set(0.14, 0.18, 0.34);
    this.shot2Group.add(this.s2EvolvoGroup);

    const ceilingMount = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(2.65, 2.05, 1.15, 10)), metalMat);
    ceilingMount.position.set(0, 4.45, 0);
    const topDome = new THREE.Mesh(
      toFaceted(new THREE.SphereGeometry(1.88, 10, 5, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      brassMat,
    );
    topDome.position.set(0, 3.55, 0);
    const topHousing = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(1.62, 2.04, 2.45, 10)), metalMat);
    topHousing.position.set(0, 2.55, 0);
    const topCollarHazard = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(2.2, 2.2, 0.54, 10)), hazardMat);
    topCollarHazard.position.set(0, 1.25, 0);
    this.s2EvolvoGroup.add(ceilingMount, topDome, topHousing, topCollarHazard);

    // 4 heavy structural support struts bracing the upper barrel
    for (let s = 0; s < 4; s++) {
      const sa = (s / 4) * Math.PI * 2 + Math.PI / 4;
      const strut = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.18, 0.24, 3.6, 6)), brassMat);
      strut.position.set(Math.cos(sa) * 2.25, 2.8, Math.sin(sa) * 2.25);
      strut.rotation.y = -sa;
      strut.rotation.z = -0.38;
      this.s2EvolvoGroup.add(strut);
    }

    for (let i = 0; i < 4; i++) {
      const r = new THREE.Mesh(toFaceted(new THREE.TorusGeometry(1.06 + i * 0.18, 0.12, 5, 12)), orangeGlowMat);
      r.rotation.x = Math.PI / 2;
      r.position.set(0, 2.15 - i * 0.56, 0);
      this.s2EvolvoGroup.add(r);
      this.s2TopRings.push(r);
    }

    const reactorCore = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(1.75, 2.3, 2.55, 10)), metalMat);
    reactorCore.position.set(0, -0.05, 0);
    const reactorPlasmaBand = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(2.1, 2.2, 0.56, 10)), cyanGlowMat);
    reactorPlasmaBand.position.set(0, -0.05, 0);
    const emitterRim = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(2.45, 2.14, 0.5, 8)), hazardMat);
    emitterRim.position.set(0, -1.35, 0);
    const manifoldRing = new THREE.Mesh(toFaceted(new THREE.TorusGeometry(3.15, 0.14, 5, 14)), cyanGlowMat);
    manifoldRing.rotation.x = Math.PI / 2;
    manifoldRing.position.set(0, -0.25, 0);
    this.s2EvolvoGroup.add(reactorCore, reactorPlasmaBand, emitterRim, manifoldRing);

    // Helical copper energy coils wrapping around the lower-mid waist
    for (let c = 0; c < 3; c++) {
      const coil = new THREE.Mesh(toFaceted(new THREE.TorusGeometry(1.88 - c * 0.12, 0.14, 6, 12)), brassMat);
      coil.rotation.x = Math.PI / 2 + 0.14;
      coil.position.set(0, -0.52 - c * 0.34, 0);
      this.s2EvolvoGroup.add(coil);
    }

    // 8 Thick Radial Glowing Cyan Plasma Pipes & Hex Energy Capsules + Warning Beacons
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rod = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.22, 0.22, 3.05, 6)), cyanGlowMat);
      rod.position.set(Math.cos(a) * 2.18, 0.55, Math.sin(a) * 2.18);
      rod.rotation.y = -a;
      rod.rotation.z = 0.94;
      const cap = new THREE.Mesh(toFaceted(new THREE.DodecahedronGeometry(0.42, 0)), cyanGlowMat);
      cap.position.set(Math.cos(a) * 3.25, -0.22, Math.sin(a) * 3.25);
      const beacon = new THREE.Mesh(toFaceted(new THREE.OctahedronGeometry(0.22, 0)), lavaGlowMat);
      beacon.position.set(Math.cos(a) * 2.45, -1.35, Math.sin(a) * 2.45);
      this.s2EvolvoGroup.add(rod, cap, beacon);
    }

    // Crackling plasma arcs swirling closely around the tilted Evolvo-Ray waist
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const arcGroup = new THREE.Group();
      const arcMat = i % 2 === 0 ? cyanGlowMat : orangeGlowMat;
      const sA = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.35, 0.10), arcMat);
      sA.position.set(0.14, 0.52, 0);
      sA.rotation.z = -0.45;
      const sB = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.35, 0.10), arcMat);
      sB.position.set(-0.14, -0.52, 0);
      sB.rotation.z = 0.45;
      arcGroup.add(sA, sB);
      arcGroup.position.set(Math.cos(a) * 2.9, -0.55, Math.sin(a) * 2.9);
      arcGroup.rotation.y = -a + Math.PI / 2;
      this.s2EvolvoGroup.add(arcGroup);
      this.s2RayArcs.push(arcGroup);
    }

    // Orbiting Cyan/Orange Energy Orbs in tilted Evolvo-Ray local space
    for (let i = 0; i < 20; i++) {
      const orb = new THREE.Mesh(
        toFaceted(new THREE.OctahedronGeometry(0.13 + (i % 3) * 0.04, 0)),
        i % 3 === 0 ? orangeGlowMat : cyanGlowMat,
      );
      this.s2EvolvoGroup.add(orb);
      this.s2RayParticles.push({
        mesh: orb,
        angle: (i / 20) * Math.PI * 2,
        speed: 1.5 + (i % 4) * 0.4,
        radius: 2.1 + (i % 5) * 0.44,
        yBase: -2.2 + (i % 6) * 1.15,
      });
    }

    const lowerShaft = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.24, 0.16, 2.45, 8)), brassMat);
    lowerShaft.position.set(0, -2.55, 0);
    const lensOrb = new THREE.Mesh(toFaceted(new THREE.IcosahedronGeometry(0.38, 0)), cyanGlowMat);
    lensOrb.position.set(0, -3.55, 0);
    this.s2EvolvoGroup.add(lowerShaft, lensOrb);

    for (let i = 0; i < 4; i++) {
      const r = new THREE.Mesh(toFaceted(new THREE.TorusGeometry(1.32 - i * 0.21, 0.125, 4, 10)), orangeGlowMat);
      r.rotation.x = Math.PI / 2;
      r.position.set(0, -1.65 - i * 0.48, 0);
      this.s2EvolvoGroup.add(r);
      this.s2LowerRings.push(r);
    }

    // Twin Armored U-Shaped Emitter Fork pointing down onto Crash
    const prongBridge = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.92, 0.18, 0.22)), metalMat);
    prongBridge.position.set(0, -3.72, 0);
    const prongL = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.14, 0.78, 0.16)), metalMat);
    prongL.position.set(-0.39, -4.12, 0);
    const prongR = prongL.clone();
    prongR.position.x = 0.39;
    const tipL = new THREE.Mesh(toFaceted(new THREE.OctahedronGeometry(0.14, 0)), cyanGlowMat);
    tipL.position.set(-0.39, -4.5, 0);
    const tipR = tipL.clone();
    tipR.position.x = 0.39;
    this.s2EvolvoGroup.add(prongBridge, prongL, prongR, tipL, tipR);

    for (let i = 0; i < 8; i++) {
      const boltGroup = new THREE.Group();
      const boltMat = createPs1Material({
        color: i % 2 === 0 ? 0x67e8f9 : 0xe6fbff,
        emissive: i % 2 === 0 ? 0x0ea5e9 : 0x38d8ff,
        emissiveIntensity: 2.0,
      });
      const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.54, 0.06), boltMat);
      seg1.position.set(-0.10, 0.40, 0);
      seg1.rotation.z = 0.45;
      const seg2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.54, 0.06), boltMat);
      seg2.position.set(0.09, 0.0, 0);
      seg2.rotation.z = -0.54;
      const seg3 = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.50, 0.055), boltMat);
      seg3.position.set(-0.07, -0.38, 0);
      seg3.rotation.z = 0.42;
      const spark = new THREE.Mesh(toFaceted(new THREE.OctahedronGeometry(0.11, 0)), i % 2 === 0 ? orangeGlowMat : cyanGlowMat);
      spark.position.set(0, -0.62, 0);
      boltGroup.add(seg1, seg2, seg3, spark);
      const sideSign = i % 2 === 0 ? -1 : 1;
      const lane = Math.floor(i / 2);
      boltGroup.position.set(0.12 + sideSign * (0.4 + lane * 0.14), 2.38, -0.58 + (lane - 1.5) * 0.34);
      boltGroup.rotation.y = (i % 3 - 1) * 0.42;
      this.shot2Group.add(boltGroup);
      this.s2Bolts.push(boltGroup);
    }

    // 26 Dedicated Blue & Ice-Cyan Spark Particles Bursting Around Crash During Electrocution
    const shockBlueMat = createPs1Material({ color: 0x38e8ff, emissive: 0x0ea5e9, emissiveIntensity: 1.75 });
    const shockWhiteMat = createPs1Material({ color: 0xffffff, emissive: 0x7dd3fc, emissiveIntensity: 1.8 });
    for (let i = 0; i < 26; i++) {
      const p = new THREE.Mesh(
        toFaceted(new THREE.OctahedronGeometry(0.055 + (i % 3) * 0.026, 0)),
        i % 3 === 0 ? shockWhiteMat : shockBlueMat,
      );
      p.visible = false;
      this.shot2Group.add(p);
      this.s2BlueParticles.push({
        mesh: p,
        angle: (i / 26) * Math.PI * 2,
        speed: 3.2 + (i % 5) * 0.75,
        radius: 0.72 + (i % 4) * 0.24,
        phase: i * 0.41,
      });
    }

    // Dramatic glowing Evolvo-Ray vertical plasma core beam aimed straight at Crash's chest!
    const coreBeamMat = new THREE.MeshBasicMaterial({
      color: 0x4ee8ff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.s2CoreBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.28, 4.8, 10, 1, true), coreBeamMat);
    this.s2CoreBeam.position.set(0.0, -5.8, 0.0);
    this.s2EvolvoGroup.add(this.s2CoreBeam);

    this.s2ArcLight = new THREE.PointLight(0x4ee8ff, 3.0, 12.5);
    this.s2ArcLight.position.set(0.1, 2.7, 0.6);
    this.s2HeroKey = new THREE.PointLight(0xffdfb8, 3.1, 11.5);
    this.s2HeroKey.position.set(-0.55, 2.9, 2.6);
    this.s2RayLight = new THREE.PointLight(0x6be6ff, 3.4, 18.0);
    this.s2RayLight.position.set(1.8, 9.6, 5.2);
    this.shot2Group.add(this.s2ArcLight, this.s2HeroKey, this.s2RayLight);

    // Metal Operating Table & Crash Facing THE OTHER DIRECTION (Head Toward Camera, Feet Extending Back Under Ray!)
    const s2TableGroup = new THREE.Group();
    s2TableGroup.position.set(0.0, 0.0, -1.0);
    s2TableGroup.rotation.y = -0.18;
    this.shot2Group.add(s2TableGroup);

    const benchSlab = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(1.56, 0.24, 2.55)), metalMat);
    benchSlab.position.set(0, 1.02, -0.25);
    const benchRim = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(1.68, 0.16, 2.64)), brassMat);
    benchRim.position.set(0, 1.04, -0.25);
    s2TableGroup.add(benchSlab, benchRim);

    for (const [lx, lz] of [
      [-0.64, -1.18],
      [0.64, -1.18],
      [-0.64, 0.68],
      [0.64, 0.68],
    ]) {
      const leg = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.11, 0.13, 0.94, 6)), metalMat);
      leg.position.set(lx, 0.47, lz);
      s2TableGroup.add(leg);
    }

    // Leather Restraint Straps Across Crash's Thighs & Lower Chest
    for (const sz of [-0.68, -0.14]) {
      const strap = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(1.72, 0.42, 0.20)), strapMat);
      strap.position.set(0, 1.36, sz);
      s2TableGroup.add(strap);
    }

    // Crash lying cleanly ON TOP of his bed facing TOWARD camera (+Z head in close foreground, -Z feet toward back)
    this.s2Crash = createBandicootModel();
    this.s2Crash.root.rotation.x = -Math.PI / 2;
    this.s2Crash.root.scale.setScalar(1.06);
    setBandicootExpression(this.s2Crash, 'shock');
    this.s2CrashPivot.add(this.s2Crash.root);
    this.s2CrashPivot.rotation.order = 'YXZ';
    this.s2CrashPivot.rotation.set(0, Math.PI, 0);
    this.s2CrashPivot.position.set(0.0, 1.36, -1.25);
    s2TableGroup.add(this.s2CrashPivot);

    // N. Brio standing tightly on the LEFT side of Crash's table
    this.s2Brio = createBossModel('brio');
    stripCutsceneBossProps(this.s2Brio, false);
    this.s2Brio.position.set(-1.42, -0.05, -0.25);
    this.s2Brio.rotation.y = 0.72;
    this.s2Brio.scale.setScalar(0.95);
    this.shot2Group.add(this.s2Brio);

    // Dr. Neo Cortex looming tightly on Crash's RIGHT side (screen right foreground, uncropped N forehead)
    this.s2Cortex = createBossModel('volt');
    stripCutsceneBossProps(this.s2Cortex, true);
    this.s2Cortex.position.set(1.36, -0.82, 0.30);
    this.s2Cortex.rotation.y = -0.78;
    this.s2Cortex.scale.setScalar(0.96);
    this.shot2Group.add(this.s2Cortex);

    // =========================================================================
    // SHOT 3 (16.85 - 31.80s): Hanging Bulb -> Cages -> Cohesive Cyan Cortex Vortex!
    // =========================================================================
    this.root.add(this.shot3Group);
    const s3Floor = new THREE.Mesh(new THREE.BoxGeometry(40, 1, 18), dungeonWallMat);
    s3Floor.position.set(4, -0.5, 0);
    const s3Wall = new THREE.Mesh(new THREE.BoxGeometry(40, 16, 1), dungeonWallMat);
    s3Wall.position.set(4, 7.5, -5.8);
    const s3WallL = new THREE.Mesh(new THREE.BoxGeometry(1, 16, 18), dungeonWallMat);
    s3WallL.position.set(-15.5, 7.5, 1.5);
    const s3WallR = new THREE.Mesh(new THREE.BoxGeometry(1, 16, 18), dungeonWallMat);
    s3WallR.position.set(23.5, 7.5, 1.5);
    this.shot3Group.add(s3Floor, s3Wall, s3WallL, s3WallR);

    // Distant starry windows in Vortex bay background
    const s3WinA = makeStarryArchedWindow(1.55, 2.5, dungeonWallMat);
    s3WinA.position.set(4.5, 3.6, -5.1);
    const s3WinB = makeStarryArchedWindow(1.55, 2.5, dungeonWallMat);
    s3WinB.position.set(11.8, 3.8, -5.1);
    this.shot3Group.add(s3WinA, s3WinB);

    // Swinging hanging ceiling lamp bulb at start of Shot 3 (matches 0:17 - 0:20)
    this.s3LampGroup.position.set(-8.8, 7.2, -0.2);
    const s3BulbCord = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.6, 5), metalMat);
    s3BulbCord.position.y = -1.8;
    const s3BulbShade = new THREE.Mesh(toFaceted(new THREE.ConeGeometry(0.68, 0.5, 8, 1, true)), metalMat);
    s3BulbShade.position.y = -3.6;
    const s3BulbGlass = new THREE.Mesh(
      toFaceted(new THREE.IcosahedronGeometry(0.26, 1)),
      createPs1Material({ color: 0xe6f8ff, emissive: 0x99e0ff, emissiveIntensity: 1.4 }),
    );
    s3BulbGlass.position.y = -3.9;
    this.s3LampGroup.add(s3BulbCord, s3BulbShade, s3BulbGlass);
    const s3BulbLight = new THREE.PointLight(0xd9f2ff, 2.2, 11);
    s3BulbLight.position.set(-7.6, 3.2, 1.6);
    this.shot3Group.add(this.s3LampGroup, s3BulbLight);

    // Wall of labeled metal animal cages (matches reference frames: top KANGAROO x3, middle POTOROO/KOALA, lower IGUANA/BANDICOOT)
    const cages = [
      { txt: 'KANGAROO', x: -7.2, y: 4.55 },
      { txt: 'KANGAROO', x: -4.1, y: 4.55 },
      { txt: 'KANGAROO', x: -1.0, y: 4.55 },
      { txt: 'POTOROO', x: -4.1, y: 2.65 },
      { txt: 'KOALA', x: -1.0, y: 2.65 },
      { txt: 'IGUANA', x: -7.2, y: 0.95 },
    ];
    for (const c of cages) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.85, 1.72, 1.4), pitchBlackMat);
      box.position.set(c.x, c.y, -2.5);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.08, 1.88, 1.2), metalMat);
      frame.position.set(c.x, c.y, -2.65);
      this.shot3Group.add(frame, box);

      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(2.15, 0.44),
        createPs1Material({ map: makeLabelTexture(c.txt), roughness: 0.85 }),
      );
      plate.position.set(c.x, c.y - 0.58, -1.72);
      this.shot3Group.add(plate);

      for (let b = -2; b <= 2; b++) {
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.88, 5), metalMat);
        bar.position.set(c.x + b * 0.46, c.y + 0.16, -1.75);
        this.shot3Group.add(bar);
      }

      const eyePair = new THREE.Group();
      for (const es of [-1, 1] as const) {
        const e = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.08), orangeGlowMat);
        e.position.x = es * 0.18;
        eyePair.add(e);
      }
      eyePair.position.set(c.x, c.y + 0.2, -1.92);
      this.shot3Group.add(eyePair);
      this.s3CageEyes.push({ group: eyePair, baseScaleY: 1 });
    }

    // Lower Bandicoot cage clearly readable with openable side latch (not blocking the label!)
    const bandBox = new THREE.Mesh(new THREE.BoxGeometry(2.85, 1.65, 1.4), pitchBlackMat);
    bandBox.position.set(-1.0, 0.95, -2.5);
    const bandFrame = new THREE.Mesh(new THREE.BoxGeometry(3.08, 1.82, 1.2), metalMat);
    bandFrame.position.set(-1.0, 0.95, -2.65);
    const bandPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(2.15, 0.44),
      createPs1Material({ map: makeLabelTexture('BANDICOOT'), roughness: 0.85 }),
    );
    bandPlate.position.set(-1.0, 0.37, -1.70);
    this.shot3Group.add(bandFrame, bandBox, bandPlate);

    this.s3BandicootDoor.position.set(-2.25, 1.15, -1.75);
    for (let b = 0; b < 4; b++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.88, 5), metalMat);
      bar.position.set(0.35 + b * 0.46, 0.02, 0);
      this.s3BandicootDoor.add(bar);
    }
    this.shot3Group.add(this.s3BandicootDoor);

    // Side control pillar with N badge & glowing cyan tubes
    const sidePillar = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(1.7, 3.2, 1.4)), metalMat);
    sidePillar.position.set(3.2, 1.6, -2.3);
    const sideBadge = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), createPs1Material({ map: makeEmblemNTexture() }));
    sideBadge.position.set(3.2, 1.7, -1.58);
    const sideTube = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.18, 0.18, 1.5, 6)), cyanGlowMat);
    sideTube.position.set(3.2, 3.6, -2.2);
    this.shot3Group.add(sidePillar, sideBadge, sideTube);

    const floorPad = new THREE.Mesh(
      toFaceted(new THREE.CylinderGeometry(3.2, 3.4, 0.14, 12)),
      metalMat,
    );
    floorPad.position.set(8.6, 0.07, -1.8);
    this.shot3Group.add(floorPad);

    const vortexLight = new THREE.PointLight(0x4ee8ff, 3.0, 14);
    vortexLight.position.set(8.6, 5.8, 0.8);
    const s3BellyLight = new THREE.PointLight(0xffaa38, 3.4, 9.5);
    s3BellyLight.position.set(8.6, 3.8, -1.1);
    const s3ChairLight = new THREE.PointLight(0xd2f7ff, 3.2, 10.5);
    s3ChairLight.position.set(7.4, 2.3, 1.8);
    this.shot3Group.add(vortexLight, s3BellyLight, s3ChairLight);

    // Iconic Royal-Blue Riveted Cortex Vortex Bowl with Warm Orange Belly & Glowing Cyan Crown Pipes!
    this.s3VortexCoreMat = createPs1Material({
      color: 0xffb84d,
      emissive: 0xff7a14,
      emissiveIntensity: 1.55,
      roughness: 0.2,
    });
    const vortexBlueMat = createPs1Material({
      map: rivetTex,
      color: 0x2068c8,
      roughness: 0.5,
      metalness: 0.25,
    });
    const vortexRibMat = createPs1Material({
      map: rivetTex,
      color: 0x5c84a8,
      roughness: 0.45,
      metalness: 0.35,
    });
    const vortexHull = new THREE.Mesh(
      toFaceted(new THREE.SphereGeometry(2.65, 10, 6, 0, Math.PI * 2, Math.PI * 0.22, Math.PI * 0.56)),
      vortexBlueMat,
    );
    const vortexCrownCap = new THREE.Mesh(
      toFaceted(new THREE.CylinderGeometry(1.75, 2.3, 0.9, 10)),
      vortexRibMat,
    );
    vortexCrownCap.position.y = 1.65;
    const vortexBellyCollar = new THREE.Mesh(
      toFaceted(new THREE.TorusGeometry(1.38, 0.26, 6, 12)),
      vortexRibMat,
    );
    vortexBellyCollar.rotation.x = Math.PI / 2;
    vortexBellyCollar.position.y = -2.02;
    const vortexRingCore = new THREE.Mesh(
      toFaceted(new THREE.CylinderGeometry(1.26, 1.26, 0.32, 12)),
      this.s3VortexCoreMat,
    );
    vortexRingCore.position.y = -1.98;
    this.s3Vortex.add(vortexHull, vortexCrownCap, vortexBellyCollar, vortexRingCore);

    for (let w = 0; w < 8; w++) {
      const wa = (w / 8) * Math.PI * 2;
      const rib = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.28, 2.85, 0.28)), vortexRibMat);
      rib.position.set(Math.cos(wa) * 2.42, -0.25, Math.sin(wa) * 2.42);
      rib.rotation.y = -wa;
      rib.rotation.z = 0.24;
      this.s3Vortex.add(rib);

      const slitAngle = wa + Math.PI / 8;
      const slit = new THREE.Mesh(toFaceted(new THREE.ConeGeometry(0.36, 0.58, 3)), orangeGlowMat);
      slit.position.set(Math.cos(slitAngle) * 2.46, -0.35, Math.sin(slitAngle) * 2.46);
      slit.rotation.y = -slitAngle + Math.PI / 2;
      slit.rotation.x = Math.PI;
      this.s3Vortex.add(slit);
    }

    for (let p = 0; p < 9; p++) {
      const pa = (p / 9) * Math.PI * 2;
      const pipe = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.20, 0.20, 3.2, 6)), cyanGlowMat);
      pipe.position.set(Math.cos(pa) * 2.2, 1.45, Math.sin(pa) * 1.7);
      pipe.rotation.z = -Math.cos(pa) * 0.72;
      pipe.rotation.x = Math.sin(pa) * 0.45;
      this.s3Vortex.add(pipe);
    }
    this.s3Vortex.position.set(8.6, 6.45, -1.8);
    this.shot3Group.add(this.s3Vortex);

    const radarScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.25, 1.25),
      createPs1Material({ map: makeRadarTexture(), emissive: 0x16883e, emissiveIntensity: 0.8 }),
    );
    radarScreen.position.set(12.2, 1.55, -2.0);
    radarScreen.rotation.y = -0.35;
    const radarCab = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(1.5, 2.3, 1.1)), metalMat);
    radarCab.position.set(12.3, 1.15, -2.6);
    radarCab.rotation.y = -0.35;
    this.shot3Group.add(radarCab, radarScreen);

    const leverBase = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.7, 0.25, 0.7)), metalMat);
    leverBase.position.set(10.6, 0.12, -1.1);
    const leverStick = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 5)), metalMat);
    leverStick.position.y = 0.7;
    const leverKnob = new THREE.Mesh(toFaceted(new THREE.DodecahedronGeometry(0.18, 0)), createPs1Material({ color: 0xe02222, roughness: 0.5 }));
    leverKnob.position.y = 1.42;
    this.s3Lever.add(leverStick, leverKnob);
    this.s3Lever.position.set(10.6, 0.22, -1.1);
    this.shot3Group.add(leverBase, this.s3Lever);

    this.s3Brio = createBossModel('brio');
    stripCutsceneBossProps(this.s3Brio, false);
    this.s3Brio.position.set(11.4, 0, -0.7);
    this.s3Brio.rotation.y = -0.55;
    this.shot3Group.add(this.s3Brio);

    this.s3Cortex = createBossModel('volt');
    stripCutsceneBossProps(this.s3Cortex, true);
    this.s3Cortex.position.set(1.6, -0.85, -0.6);
    this.s3Cortex.rotation.y = Math.PI / 2;
    this.shot3Group.add(this.s3Cortex);

    const liftPed = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.95, 0.95, 0.25, 8)), hazardMat);
    const liftShaft = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.16, 0.16, 5.6, 6)), metalMat);
    liftShaft.position.y = -2.85;

    const chairMat = createPs1Material({ color: 0x455464, roughness: 0.65, metalness: 0.35 });
    const seatBase = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.9, 0.2, 0.88)), chairMat);
    seatBase.position.y = 0.55;
    const seatBack = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.88, 1.18, 0.16)), chairMat);
    seatBack.position.set(0, 1.12, -0.38);
    seatBack.rotation.x = -0.12;
    const armRestL = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.15, 0.46, 0.8)), strapMat);
    armRestL.position.set(-0.45, 0.82, -0.02);
    const armRestR = armRestL.clone();
    armRestR.position.x = 0.45;
    this.s3Chair.add(seatBase, seatBack, armRestL, armRestR);

    this.s3Crash = createBandicootModel();
    this.s3Crash.root.position.set(0, 0.08, 0.06);
    this.s3Crash.leftLeg.rotation.x = -1.42;
    this.s3Crash.rightLeg.rotation.x = -1.42;
    this.s3Crash.leftArm.rotation.set(-0.85, 0, -0.2);
    this.s3Crash.rightArm.rotation.set(-0.85, 0, 0.2);
    setBandicootExpression(this.s3Crash, 'shock');
    this.s3Chair.add(this.s3Crash.root);
    this.s3Chair.rotation.y = -0.25;

    this.s3Lift.add(liftPed, liftShaft, this.s3Chair);
    this.s3Lift.position.set(8.6, 0.38, -1.8);
    this.shot3Group.add(this.s3Lift);

    // Spinning Red Lab Warning Alarm Beacon pulsing faster during Vortex overload!
    const s3BeaconBase = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.24, 0.3, 0.16, 8)), metalMat);
    const s3BeaconCap = new THREE.Mesh(
      toFaceted(new THREE.CylinderGeometry(0.16, 0.2, 0.28, 8)),
      createPs1Material({ color: 0xff2b38, emissive: 0xff1122, emissiveIntensity: 1.5, transparent: true, opacity: 0.85 }),
    );
    s3BeaconCap.position.y = 0.2;
    this.s3AlarmLight = new THREE.PointLight(0xff2b2b, 0, 15.0);
    this.s3AlarmLight.position.set(0, 0.45, 0.35);
    this.s3AlarmBeacon.add(s3BeaconBase, s3BeaconCap, this.s3AlarmLight);
    this.s3AlarmBeacon.position.set(6.2, 4.95, -2.55);
    this.shot3Group.add(this.s3AlarmBeacon);

    // 3 Rising Golden Energy Rings sweeping up around Crash's chair during Vortex ascent
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffcb5c,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    for (let i = 0; i < 3; i++) {
      const er = new THREE.Mesh(new THREE.TorusGeometry(1.18 + i * 0.14, 0.055, 6, 18), ringMat.clone());
      er.rotation.x = Math.PI / 2;
      er.position.set(8.6, 0.9 + i * 1.1, -1.8);
      this.shot3Group.add(er);
      this.s3EnergyRings.push(er);
    }

    // =========================================================================
    // SHOT 4 (31.80 - 37.10s): BANDICOOT 1.0 -> REJECT Slam -> Crash Sprints Past Monitor & Cortex Chases!
    // =========================================================================
    this.root.add(this.shot4Group);
    const s4Floor = new THREE.Mesh(new THREE.BoxGeometry(24, 1, 14), dungeonWallMat);
    s4Floor.position.set(0, -0.5, 0);
    const s4Wall = new THREE.Mesh(new THREE.BoxGeometry(24, 14, 1), dungeonWallMat);
    s4Wall.position.set(0, 6.5, -4.4);
    const s4WallL = new THREE.Mesh(new THREE.BoxGeometry(1, 14, 14), dungeonWallMat);
    s4WallL.position.set(-10.5, 6.5, 1.5);
    const s4WallR = new THREE.Mesh(new THREE.BoxGeometry(1, 14, 14), dungeonWallMat);
    s4WallR.position.set(10.5, 6.5, 1.5);
    this.shot4Group.add(s4Floor, s4Wall, s4WallL, s4WallR);

    // Side stone columns flanking the BANDICOOT 1.0 screen (matches reference 0:32)
    for (const px of [-3.35, 3.35]) {
      const col = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.55, 0.62, 6.8, 8)), castleStoneMat);
      col.position.set(px, 3.4, -3.1);
      this.shot4Group.add(col);
    }

    // Top-center BANDICOOT 1.0 CRT monitor with gold-riveted corner brackets
    const monitorCabinet = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(5.1, 3.25, 0.7)), metalMat);
    monitorCabinet.position.set(0, 3.62, -3.05);
    this.s4ScreenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.55, 2.75),
      new THREE.MeshBasicMaterial({ map: this.s4ScreenOkTex, fog: false }),
    );
    this.s4ScreenMesh.position.set(0, 3.62, -2.68);
    for (const [bx, by] of [
      [-2.38, 5.05],
      [2.38, 5.05],
      [-2.38, 2.18],
      [2.38, 2.18],
    ]) {
      const corner = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.45, 0.45, 0.85)), brassMat);
      corner.position.set(bx, by, -3.02);
      this.shot4Group.add(corner);
    }
    this.shot4Group.add(monitorCabinet, this.s4ScreenMesh);

    // Rotating crimson alarm beacon above the BANDICOOT 1.0 / REJECT console
    const s4BeaconCap = new THREE.Mesh(
      toFaceted(new THREE.CylinderGeometry(0.18, 0.24, 0.34, 8)),
      createPs1Material({ color: 0xff1e2d, emissive: 0xff1122, emissiveIntensity: 1.8 }),
    );
    this.s4AlarmLight = new THREE.PointLight(0xff1e2d, 0, 14.0);
    this.s4AlarmLight.position.set(0, 0, 0.85);
    this.s4AlarmBeacon.add(s4BeaconCap, this.s4AlarmLight);
    this.s4AlarmBeacon.position.set(0.0, 5.42, -2.55);
    this.shot4Group.add(this.s4AlarmBeacon);

    // Left stepped pressure column behind console
    const leftPed = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.75, 0.92, 2.15, 8)), castleStoneMat);
    leftPed.position.set(-2.3, 1.08, -2.2);
    this.shot4Group.add(leftPed);

    // Central-left blue-grey console cabinet directly beneath monitor (bar graph + radar + red REJECT slot + N)
    const consoleMat = createPs1Material({ map: rivetTex, color: 0x5276a4, roughness: 0.58 });
    const radBody = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(1.72, 2.15, 1.15)), consoleMat);
    radBody.position.set(-0.55, 1.08, -2.0);
    const barPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.34),
      createPs1Material({ color: 0x38ff88, emissive: 0x16bf54, emissiveIntensity: 0.9 }),
    );
    barPanel.position.set(-0.92, 1.82, -1.4);
    const radScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.62),
      createPs1Material({ map: makeRadarTexture(), emissive: 0x24d17c, emissiveIntensity: 0.95 }),
    );
    radScreen.position.set(-0.18, 1.72, -1.4);
    const rejectSlot = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 0.36),
      createPs1Material({ color: 0xff2b2b, emissive: 0xd91010, emissiveIntensity: 1.4 }),
    );
    rejectSlot.position.set(-0.55, 1.16, -1.4);
    const consoleBadge = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.52),
      createPs1Material({ map: makeEmblemNTexture() }),
    );
    consoleBadge.position.set(-0.55, 0.36, -1.4);
    this.shot4Group.add(radBody, barPanel, radScreen, rejectSlot, consoleBadge);

    // Right generator housing with twin angled glowing cyan conical Tesla coils & tangled wires
    const coilPod = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(2.35, 1.1, 1.25)), metalMat);
    coilPod.position.set(1.65, 0.55, -2.05);
    this.shot4Group.add(coilPod);

    const coilL = new THREE.Mesh(toFaceted(new THREE.ConeGeometry(0.28, 1.35, 7)), cyanGlowMat);
    coilL.position.set(0.75, 1.52, -1.75);
    coilL.rotation.z = 0.38;
    const coilR = new THREE.Mesh(toFaceted(new THREE.ConeGeometry(0.28, 1.35, 7)), cyanGlowMat);
    coilR.position.set(2.35, 1.52, -1.75);
    coilR.rotation.z = -0.38;
    const coilPipeTop = new THREE.Mesh(toFaceted(new THREE.CylinderGeometry(0.14, 0.14, 1.45, 6)), cyanGlowMat);
    coilPipeTop.rotation.z = Math.PI / 2;
    coilPipeTop.position.set(1.55, 2.2, -2.15);
    this.shot4Group.add(coilL, coilR, coilPipeTop);

    this.s4Arc = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.08), lavaGlowMat);
    this.s4Arc.position.set(1.55, 1.42, -1.65);
    const s4WireGreen = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.06, 0.06), greenAcidMat);
    s4WireGreen.position.set(1.55, 1.26, -1.62);
    s4WireGreen.rotation.z = -0.14;
    const s4TealRim = new THREE.PointLight(0x3ad8ff, 2.2, 9.5);
    s4TealRim.position.set(1.8, 2.4, -0.5);
    const s4ChaseLight = new THREE.PointLight(0xffe6cc, 3.6, 12.5);
    s4ChaseLight.position.set(0.0, 2.5, 3.4);
    this.shot4Group.add(this.s4Arc, s4WireGreen, s4TealRim, s4ChaseLight);

    this.s4Vortex.visible = false;

    this.s4Crash = createBandicootModel();
    this.s4Crash.root.position.set(-5.0, 0.0, 0.55);
    this.s4Crash.root.visible = false;
    setBandicootExpression(this.s4Crash, 'scared');
    this.shot4Group.add(this.s4Crash.root);

    this.s4Cortex = createBossModel('volt');
    stripCutsceneBossProps(this.s4Cortex, true);
    this.s4Cortex.position.set(-5.8, -0.85, 0.65);
    this.s4Cortex.rotation.y = Math.PI * 0.48;
    this.s4Cortex.visible = false;
    this.shot4Group.add(this.s4Cortex);

    // =========================================================================
    // SHOT 5 (37.10 - 39.75s): Exterior Castle Tower Smash, Classic Mid-Air "Uh-oh!" Hang & Drop!
    // =========================================================================
    this.root.add(this.shot5Group);
    this.shot5Group.add(createStarfieldGroup(95, 30, -3, 16, -20, -12, starMat));
    for (const [cx, cy, sx] of [
      [-7.2, 0.2, 1.5],
      [-3.8, -0.85, 1.35],
    ]) {
      this.shot5Group.add(createLayeredCloudCluster(cx, cy, -11.5, sx, cloudDarkMat, cloudRimMat));
    }

    // Iconic glowing PS1 full moon + soft radial-gradient halo framing Crash's mid-air "Uh-oh!" silhouette
    const haloCanvas = document.createElement('canvas');
    haloCanvas.width = 128;
    haloCanvas.height = 128;
    const hCtx = haloCanvas.getContext('2d')!;
    const hGrad = hCtx.createRadialGradient(64, 64, 16, 64, 64, 64);
    hGrad.addColorStop(0, 'rgba(206, 230, 255, 0.55)');
    hGrad.addColorStop(0.45, 'rgba(130, 178, 255, 0.22)');
    hGrad.addColorStop(1, 'rgba(90, 140, 255, 0.0)');
    hCtx.fillStyle = hGrad;
    hCtx.fillRect(0, 0, 128, 128);
    const haloTex = new THREE.CanvasTexture(haloCanvas);
    const s5MoonHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(8.6, 8.6),
      new THREE.MeshBasicMaterial({
        map: haloTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    );
    s5MoonHalo.position.set(-2.35, 4.55, -11.55);

    const moonCanvas = document.createElement('canvas');
    moonCanvas.width = 128;
    moonCanvas.height = 128;
    const mCtx = moonCanvas.getContext('2d')!;
    mCtx.clearRect(0, 0, 128, 128);
    const mGrad = mCtx.createRadialGradient(54, 52, 8, 64, 64, 60);
    mGrad.addColorStop(0, '#ffffff');
    mGrad.addColorStop(0.75, '#e6eefb');
    mGrad.addColorStop(1, '#b8cae8');
    mCtx.fillStyle = mGrad;
    mCtx.beginPath();
    mCtx.arc(64, 64, 60, 0, Math.PI * 2);
    mCtx.fill();
    // Subtle PS1 lunar craters
    mCtx.fillStyle = 'rgba(128, 152, 194, 0.28)';
    for (const [cx, cy, r] of [
      [44, 46, 13],
      [78, 38, 9],
      [82, 74, 15],
      [46, 84, 8],
    ]) {
      mCtx.beginPath();
      mCtx.arc(cx, cy, r, 0, Math.PI * 2);
      mCtx.fill();
    }
    const moonTex = new THREE.CanvasTexture(moonCanvas);
    moonTex.colorSpace = THREE.SRGBColorSpace;
    const s5MoonDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.95, 28),
      new THREE.MeshBasicMaterial({
        map: moonTex,
        transparent: true,
        fog: false,
      }),
    );
    s5MoonDisc.position.set(-2.35, 4.55, -11.4);
    this.shot5Group.add(s5MoonHalo, s5MoonDisc);

    // Bright dual hero lighting on Crash + warm moonlight on arched tower & shatter halo!
    const s5MoonLight = new THREE.PointLight(0xeef5ff, 4.0, 18.0);
    s5MoonLight.position.set(-2.8, 4.2, 5.2);
    this.s5CrashWarmKey = new THREE.PointLight(0xffe6c4, 5.2, 12.5);
    this.s5CrashWarmKey.position.set(-1.9, 3.1, 3.1);
    this.s5BurstLight = new THREE.PointLight(0xffffff, 0, 16.0);
    this.s5BurstLight.position.set(1.85, 3.0, 0.4);
    this.s5BurstHalo = new THREE.Mesh(
      new THREE.CircleGeometry(1.9, 16),
      new THREE.MeshBasicMaterial({
        color: 0xe6f4ff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.s5BurstHalo.position.set(1.85, 3.05, -0.2);
    this.shot5Group.add(s5MoonLight, this.s5CrashWarmKey, this.s5BurstLight, this.s5BurstHalo);

    const stoneKeystoneMat = createPs1Material({
      map: towerBrickTex,
      color: 0x8c734b,
      roughness: 0.88,
    });
    const stoneSillMat = createPs1Material({
      map: towerBrickTex,
      color: 0x767c56,
      roughness: 0.9,
    });
    // Place main stone tower wall behind z=-1.3 so the deep black arched window cutout & keystone frame stand cleanly in front!
    const towerMain = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(8.6, 16, 5.8)), castleStoneMat);
    towerMain.position.set(4.55, 2.5, -4.2);
    for (let k = 0; k < 10; k++) {
      const corbel = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.48, 0.52, 0.95)), stoneKeystoneMat);
      corbel.position.set(0.12, 0.4 + k * 0.68, -1.35);
      corbel.rotation.z = 0.22;
      this.shot5Group.add(corbel);
    }

    // Thick arched stone surround + jutting mossy window ledge + deep pitch-black interior opening
    const towerVoid = new THREE.Mesh(new THREE.BoxGeometry(2.15, 3.25, 0.95), pitchBlackMat);
    towerVoid.position.set(1.85, 2.95, -0.98);
    const towerVoidArch = new THREE.Mesh(
      new THREE.CylinderGeometry(1.07, 1.07, 0.95, 10, 1, false, 0, Math.PI),
      pitchBlackMat,
    );
    towerVoidArch.rotation.x = Math.PI / 2;
    towerVoidArch.rotation.z = Math.PI / 2;
    towerVoidArch.position.set(1.85, 4.55, -0.98);

    const sill = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(4.1, 0.88, 2.45)), stoneSillMat);
    sill.position.set(1.82, 1.02, -0.45);
    const framePillarL = new THREE.Mesh(toFaceted(new THREE.BoxGeometry(0.72, 3.35, 1.25)), stoneKeystoneMat);
    framePillarL.position.set(0.55, 2.95, -0.75);
    const framePillarR = framePillarL.clone();
    framePillarR.position.x = 3.15;
    const frameArchTop = new THREE.Mesh(toFaceted(new THREE.TorusGeometry(1.3, 0.44, 5, 10, Math.PI)), stoneKeystoneMat);
    frameArchTop.position.set(1.85, 4.55, -0.75);
    this.shot5Group.add(towerMain, towerVoid, towerVoidArch, sill, framePillarL, framePillarR, frameArchTop);

    this.s5Pane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.05, 3.1),
      createPs1Material({ color: 0x705032, transparent: true, opacity: 0.72, side: THREE.DoubleSide, roughness: 0.7 }),
    );
    this.s5Pane.position.set(1.85, 3.0, -0.45);
    this.shot5Group.add(this.s5Pane);

    // Translucent glass + wooden shutter splinters bursting during smash (clear out before Uh-oh hang!)
    const shardMatA = createPs1Material({
      color: 0xe6f0fa,
      emissive: 0x3b4d63,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.75,
      roughness: 0.15,
      side: THREE.DoubleSide,
    });
    const shardMatB = createPs1Material({
      color: 0x6b4728,
      transparent: true,
      opacity: 0.85,
      roughness: 0.75,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 20; i++) {
      const shardGeo = new THREE.BufferGeometry();
      const s = 0.18 + (i % 4) * 0.06;
      shardGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
          [
            0, s * 1.1, 0,
            -s * 0.65, -s * 0.7, 0.04,
            s * 0.55, -s * 0.45, -0.04,
          ],
          3,
        ),
      );
      shardGeo.computeVertexNormals();
      const shard = new THREE.Mesh(shardGeo, i % 3 === 0 ? shardMatB : shardMatA);
      shard.visible = false;
      this.shot5Group.add(shard);
      this.s5Shards.push({
        mesh: shard,
        vx: -2.6 - (i % 5) * 1.15,
        vy: 1.6 + ((i * 7) % 6) * 0.7,
        vz: 1.2 + (i % 3) * 0.85,
        rx: 0.15 + (i % 3) * 0.07,
        ry: 0.12 + (i % 4) * 0.06,
      });
    }

    this.s5Crash = createBandicootModel();
    this.s5Crash.root.position.set(1.6, 2.75, -0.6);
    this.s5Crash.root.rotation.y = -0.32;
    this.s5Crash.root.scale.setScalar(1.08);
    setBandicootExpression(this.s5Crash, 'shock');
    this.shot5Group.add(this.s5Crash.root);

    // =========================================================================
    // SHOT 6 (39.75 - 45.06s): Tawna Centered in Front of Arched Window Held by Two Assistants!
    // =========================================================================
    this.root.add(this.shot6Group);
    const s6Floor = new THREE.Mesh(new THREE.BoxGeometry(24, 1, 14), dungeonWallMat);
    s6Floor.position.set(0, -0.5, 0);
    const s6Wall = new THREE.Mesh(new THREE.BoxGeometry(24, 13, 1), dungeonWallMat);
    s6Wall.position.set(0, 5.5, -3.4);
    this.shot6Group.add(s6Floor, s6Wall);

    // Central Tall Arched Dark Starry Window behind Tawna (matches images_ec2d6693.jpg!)
    const s6CenterWindow = makeStarryArchedWindow(2.05, 3.6, dungeonWallMat);
    s6CenterWindow.position.set(0, 2.35, -2.8);
    this.shot6Group.add(s6CenterWindow);

    // Dramatic moody lighting focused on Tawna & the two assistants + sweeping cold rim lightning!
    this.s6Spot = new THREE.SpotLight(0xfff0d4, 5.6, 12, Math.PI * 0.25, 0.68, 1.25);
    this.s6Spot.position.set(0, 4.4, 2.2);
    this.s6Spot.target.position.set(0, 1.55, -0.7);
    const s6Fill = new THREE.PointLight(0xd9b896, 1.1, 6.2);
    s6Fill.position.set(0, 2.1, 1.9);
    this.s6BackLightning = new THREE.PointLight(0x9ac8ff, 0, 14.0);
    this.s6BackLightning.position.set(0, 3.0, -2.2);
    this.shot6Group.add(this.s6Spot, this.s6Spot.target, s6Fill, this.s6BackLightning);

    // Hanging overhead bulb swinging gently in upper-left at start of shot (matches 0:40)
    this.s6LampGroup.position.set(-1.1, 4.4, 0.4);
    const s6Cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 4), metalMat);
    s6Cord.position.y = -0.65;
    const s6Shade = new THREE.Mesh(toFaceted(new THREE.ConeGeometry(0.42, 0.3, 8, 1, true)), metalMat);
    s6Shade.position.y = -1.3;
    const s6Bulb = new THREE.Mesh(
      toFaceted(new THREE.IcosahedronGeometry(0.16, 1)),
      createPs1Material({ color: 0xfff3c4, emissive: 0xffb338, emissiveIntensity: 1.35 }),
    );
    s6Bulb.position.y = -1.48;
    this.s6LampGroup.add(s6Cord, s6Shade, s6Bulb);
    this.shot6Group.add(this.s6LampGroup);

    // Knocked-out assistant briefly tumbling down foreground-left at 0:40
    this.s6DownedLab = createLabAssistantMesh(true, false);
    this.s6DownedLab.rotation.x = -Math.PI / 2;
    this.s6DownedLab.rotation.z = 0.72;
    this.s6DownedLab.position.set(-1.95, 0.24, 1.35);
    this.shot6Group.add(this.s6DownedLab);

    // Tawna centered directly in front of the dark arched window!
    this.s6Tawna = createTawnaModel();
    this.s6Tawna.root.position.set(0, 0, -0.72);
    this.shot6Group.add(this.s6Tawna.root);

    // Two clearly lit white-coated lab assistants standing closely on either side holding her arms!
    const leftAssistant = createLabAssistantMesh(true, false);
    leftAssistant.position.set(-1.44, 0, -0.68);
    leftAssistant.rotation.y = 0.92;
    const rightAssistant = createLabAssistantMesh(false, false);
    rightAssistant.position.set(1.44, 0, -0.68);
    rightAssistant.rotation.y = -0.92;
    this.shot6Group.add(leftAssistant, rightAssistant);
    this.s6Assistants.push(leftAssistant, rightAssistant);

    this.s6FadeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false, fog: false }),
    );
    this.s6FadeMesh.position.set(0, 2.0, 2.8);
    this.s6FadeMesh.visible = false;
    this.shot6Group.add(this.s6FadeMesh);

    this.reset();
  }

  public reset(): void {
    this.lastCueKey = null;
    this.lastUpdateT = 0;
    this.monitorRejected = false;
    this.glassShattered = false;
    for (const b of this.s1LightningBolts) b.visible = false;
    if (this.s1LightningLight) this.s1LightningLight.intensity = 0;
    if (this.s2CoreBeam) (this.s2CoreBeam.material as THREE.MeshBasicMaterial).opacity = 0;
    if (this.s3AlarmLight) this.s3AlarmLight.intensity = 0;
    for (const er of this.s3EnergyRings) (er.material as THREE.MeshBasicMaterial).opacity = 0;
    if (this.s4AlarmLight) this.s4AlarmLight.intensity = 0;
    if (this.s5BurstHalo) (this.s5BurstHalo.material as THREE.MeshBasicMaterial).opacity = 0;
    if (this.s5BurstLight) this.s5BurstLight.intensity = 0;
    if (this.s6BackLightning) this.s6BackLightning.intensity = 0;
    this.s2CrashPivot.position.x = 0;
    this.s2Crash.skeletonGroup.visible = false;
    this.s2Crash.bodyGroup.visible = true;
    this.s2Crash.electricShockFx.visible = false;
    for (const bp of this.s2BlueParticles) bp.mesh.visible = false;
    (this.s4ScreenMesh.material as THREE.MeshBasicMaterial).map = this.s4ScreenOkTex;
    (this.s4ScreenMesh.material as THREE.MeshBasicMaterial).needsUpdate = true;
    this.s4Crash.root.scale.setScalar(1);
    this.s4Crash.root.visible = false;
    this.s4Cortex.position.set(-5.8, -0.85, 0.65);
    this.s4Cortex.rotation.set(0, Math.PI * 0.48, 0);
    this.s4Cortex.visible = false;
    const s4Body = this.s4Cortex.getObjectByName('cortexBody');
    if (s4Body) s4Body.rotation.set(0, 0, 0);
    this.s5Crash.root.scale.setScalar(1);
    this.s5Crash.eyeL.scale.setScalar(1);
    this.s5Crash.eyeR.scale.setScalar(1);
    this.s5Crash.pupilL.scale.setScalar(1);
    this.s5Crash.pupilR.scale.setScalar(1);
    this.s5Pane.visible = true;
    for (const s of this.s5Shards) s.mesh.visible = false;
    this.s6FadeMesh.visible = false;
    (this.s6FadeMesh.material as THREE.MeshBasicMaterial).opacity = 0;
  }

  public update(t: number, camera: THREE.PerspectiveCamera): CutsceneCueUpdate {
    const dt = t > this.lastUpdateT ? Math.min(0.1, t - this.lastUpdateT) : 0.016;
    this.lastUpdateT = t;
    const beatInfo = resolveIntroBeatAt(t);
    const effects = computeCutsceneEffects(t);

    this.shot1Group.visible = beatInfo.shotNumber === 1;
    this.shot2Group.visible = beatInfo.shotNumber === 2;
    this.shot3Group.visible = beatInfo.shotNumber === 3;
    this.shot4Group.visible = beatInfo.shotNumber === 4;
    this.shot5Group.visible = beatInfo.shotNumber === 5;
    this.shot6Group.visible = beatInfo.shotNumber === 6;

    camera.up.set(0, 1, 0);

    let speaker: string | null = null;
    let caption: string | null = null;
    let cueKey: string | null = null;
    let audioCue: CutsceneCueUpdate['audioCue'] = null;
    let glassShatter = false;
    let skyHex = 0x05060d;
    let exteriorShot = false;
    let fogNear: number | undefined;
    let fogFar: number | undefined;

    const desiredFov = beatInfo.shotNumber === 2 ? 37 : 54;
    if (Math.abs(camera.fov - desiredFov) > 0.1 && beatInfo.shotNumber !== 2) {
      camera.fov = desiredFov;
      camera.updateProjectionMatrix();
    }

    if (beatInfo.shotNumber === 1) {
      // SHOT 1 (0:00 - 4.16s): Night sky, clouds, blimp gliding toward tall castle tower + storm lightning & searchlights!
      const lp = effects.lightningPulse;
      const baseSky = new THREE.Color(0x070a1c);
      const flashSky = new THREE.Color(0x4b77bd);
      baseSky.lerp(flashSky, lp * 0.85);
      skyHex = baseSky.getHex();
      exteriorShot = true;

      for (let i = 0; i < this.s1LightningBolts.length; i++) {
        const bolt = this.s1LightningBolts[i];
        const show = lp > 0.32 && (Math.floor(t * 14 + i) % this.s1LightningBolts.length === i || lp > 0.72);
        bolt.visible = show;
      }
      this.s1LightningLight.intensity = lp * 14.0;

      for (let i = 0; i < this.s1Searchlights.length; i++) {
        const dir = i === 0 ? -1 : 1;
        this.s1Searchlights[i].rotation.z = dir * (0.28 + Math.sin(t * 1.15 + i * 2.0) * 0.36);
        this.s1Searchlights[i].rotation.x = Math.sin(t * 0.85 + i) * 0.14;
      }

      const u = THREE.MathUtils.clamp(t / 4.16, 0, 1);
      this.blimp.position.set(-8.0 + u * 5.2, 10.6 - u * 0.55, -13);
      this.blimp.rotation.y = 0.24 - u * 0.14;
      for (const sm of this.s1Smoke) {
        const rise = (t * 0.8 + sm.phase) % 2.4;
        sm.mesh.position.set(sm.baseX + Math.sin(t * 1.4 + sm.phase) * 0.25, sm.baseY + rise, -12.1);
      }

      camera.position.set(-2.4 + u * 2.4, 2.2 + u * 1.6, 5.8 - u * 1.3);
      camera.lookAt(0.4 + u * 0.6, 6.4 + u * 1.4, -12.0);
      speaker = 'DR. N. BRIO';
      caption = 'But Dr. Cortex! We have not determined the cause of past failures!';
      cueKey = 'shot1';
      audioCue = 'castle';
    } else if (beatInfo.shotNumber === 2) {
      // SHOT 2 (4.16 - 16.85s): Tight Low-FOV Slow Close-Up Pan Down Tilted Evolvo-Ray -> Table Shock (GLB Rig + Live Face + Blue FX!)
      skyHex = 0x05060b;
      fogNear = 10.5;
      fogFar = 26.0;
      const st = t - 4.16; // 0..12.69
      const shockActive = st >= 8.7;
      const chargeU = THREE.MathUtils.clamp((st - 5.2) / 3.5, 0, 1);

      const shot2Fov =
        st < 8.2
          ? THREE.MathUtils.lerp(35, 38.5, st / 8.2)
          : THREE.MathUtils.lerp(38.5, 44, THREE.MathUtils.clamp((st - 8.2) / 2.2, 0, 1));
      if (Math.abs(camera.fov - shot2Fov) > 0.05) {
        camera.fov = shot2Fov;
        camera.updateProjectionMatrix();
      }

      for (let i = 0; i < this.s2TopRings.length; i++) {
        this.s2TopRings[i].rotation.z = st * (4.4 + i * 1.0 + chargeU * 3.0);
        const pulse = 1 + Math.sin(t * 14 + i) * (0.07 + chargeU * 0.08);
        this.s2TopRings[i].scale.setScalar(pulse);
      }
      for (let i = 0; i < this.s2LowerRings.length; i++) {
        this.s2LowerRings[i].rotation.z = -st * (5.2 + i * 1.2 + chargeU * 3.4);
        this.s2LowerRings[i].position.y = -1.65 - i * 0.48 + Math.sin(st * 15 + i) * 0.08;
        this.s2LowerRings[i].scale.setScalar(1 + Math.cos(t * 17 + i) * 0.09);
      }

      // Charging vertical plasma core beam dropping onto Crash (kept translucent so Crash & skeleton stay 100% hero-visible!)
      const coreMat = this.s2CoreBeam.material as THREE.MeshBasicMaterial;
      coreMat.opacity = shockActive
        ? 0.22 + Math.abs(Math.sin(t * 38)) * 0.14
        : chargeU * 0.18;
      const beamScale = shockActive ? 1.0 + Math.sin(t * 42) * 0.18 : 0.45 + chargeU * 0.45;
      this.s2CoreBeam.scale.set(beamScale, 1, beamScale);

      // Plasma arcs & orbiting particles inside tilted Evolvo-Ray local space
      for (let i = 0; i < this.s2RayArcs.length; i++) {
        const arc = this.s2RayArcs[i];
        arc.visible = Math.sin(t * 34 + i * 2.3) > -0.15;
        arc.scale.setScalar(0.85 + Math.abs(Math.sin(t * 24 + i)) * 0.45);
      }
      for (let i = 0; i < this.s2RayParticles.length; i++) {
        const rp = this.s2RayParticles[i];
        const ang = rp.angle + st * (rp.speed + chargeU * 2.0);
        const r = rp.radius + Math.sin(st * 6 + i) * 0.32;
        rp.mesh.position.set(
          Math.cos(ang) * r,
          rp.yBase + Math.sin(st * 4.5 + i) * 0.55,
          Math.sin(ang) * r,
        );
        rp.mesh.rotation.y += 0.12;
      }

      this.s2ArcLight.intensity = shockActive
        ? 4.6 + Math.abs(Math.sin(t * 36)) * 5.2
        : 2.2 + chargeU * 2.4 + Math.abs(Math.sin(t * 32)) * 2.2;
      this.s2RayLight.intensity = 3.4 + chargeU * 3.8;
      this.s2HeroKey.intensity = shockActive ? 4.4 : 3.2;

      for (let i = 0; i < this.s2Bolts.length; i++) {
        const b = this.s2Bolts[i];
        const sideSign = i % 2 === 0 ? -1 : 1;
        const lane = Math.floor(i / 2);
        b.visible = shockActive && Math.sin(t * 40 + i * 2.1) > -0.25;
        b.rotation.z = Math.sin(t * 28 + i) * 0.55;
        b.position.x = 0.12 + sideSign * (0.4 + lane * 0.14) + Math.sin(t * 24 + i * 1.7) * 0.12;
      }

      // X-Ray Skeleton Silhouette Strobe + Blue Shockwave Rings & Blue Spark Particles During Electrocution!
      const showSkeleton = shockActive && Math.sin(st * 30) > -0.1;
      this.s2Crash.skeletonGroup.visible = showSkeleton;
      this.s2Crash.bodyGroup.visible = !showSkeleton;
      this.s2Crash.electricShockFx.visible = shockActive;
      if (shockActive) {
        const w1 = (st * 2.4) % 1;
        const w2 = (st * 2.4 + 0.5) % 1;
        this.s2Crash.electricWaveA.position.y = 0.96;
        this.s2Crash.electricWaveB.position.y = 1.04;
        this.s2Crash.electricWaveA.scale.setScalar(0.38 + w1 * 0.92);
        this.s2Crash.electricWaveB.scale.setScalar(0.34 + w2 * 0.85);
        this.s2Crash.electricWaveB.rotation.z = st * 14;
        for (let lb = 0; lb < 4; lb++) {
          const bolt = this.s2Crash.electricShockFx.getObjectByName(`lightningBolt-${lb}`);
          if (bolt) {
            const ba = (lb / 4) * Math.PI * 2 + st * 11;
            const br = 0.56 + Math.sin(st * 30 + lb) * 0.12;
            bolt.position.set(Math.cos(ba) * br, 0.96 + Math.sin(st * 24 + lb) * 0.24, Math.sin(ba) * br);
            bolt.rotation.y = ba;
            bolt.scale.set(0.85, 0.72 + Math.abs(Math.sin(st * 42 + lb)) * 0.48, 0.85);
          }
        }
        for (let sp = 0; sp < 10; sp++) {
          const spark = this.s2Crash.electricShockFx.getObjectByName(`electricSpark-${sp}`);
          if (spark) {
            const sa = (sp / 10) * Math.PI * 2 - st * 13;
            const sr = 0.68 + ((st * 4 + sp * 0.22) % 1) * 0.65;
            spark.position.set(Math.cos(sa) * sr, 0.35 + ((sp * 0.34 + st * 3.5) % 1.45), Math.sin(sa) * sr);
            spark.visible = Math.floor(st * 28 + sp) % 3 !== 0;
          }
        }
      }

      for (let i = 0; i < this.s2BlueParticles.length; i++) {
        const bp = this.s2BlueParticles[i];
        bp.mesh.visible = shockActive && Math.floor(st * 26 + i) % 4 !== 0;
        if (bp.mesh.visible) {
          const cycle = (st * 2.2 + bp.phase) % 1;
          const ang = bp.angle + st * bp.speed;
          const r = bp.radius + cycle * 0.75;
          bp.mesh.position.set(
            -0.05 + Math.cos(ang) * r,
            1.36 + cycle * 1.15 + Math.sin(st * 18 + i) * 0.12,
            -0.65 + Math.sin(ang) * r,
          );
          bp.mesh.rotation.x += 0.22;
          bp.mesh.rotation.y += 0.26;
        }
      }

      // Animate BOTH legacy fallback AND uploaded GLB Crash rig + live facial emotions!
      const zap = shockActive ? Math.sin(t * 32) : Math.sin(t * 5) * 0.18;
      this.s2CrashPivot.position.x = shockActive ? Math.sin(t * 72) * 0.055 : 0;
      this.s2Crash.headGroup.rotation.x = 0.56 + zap * 0.18;
      this.s2Crash.headGroup.rotation.y = Math.sin(t * 11) * 0.2;
      this.s2Crash.leftArm.rotation.z = -1.05 + zap * 0.16;
      this.s2Crash.rightArm.rotation.z = 1.05 - zap * 0.16;
      this.s2Crash.leftLeg.rotation.x = 0.12 + zap * 0.14;
      this.s2Crash.rightLeg.rotation.x = 0.12 - zap * 0.14;
      if (this.s2Crash.glbRig) {
        const s2State = shockActive ? 'death_shock' : 'cutscene_strapped_nervous';
        const s2Expr = shockActive ? 'shock' : 'scared';
        applyCrashGlbPose(
          this.s2Crash.glbRig,
          computeCrashGlbPose({ state: s2State, time: t, expr: s2Expr }),
          dt,
          shockActive ? 34 : 14,
        );
      }

      const bHead = this.s2Brio.getObjectByName('brioHead');
      const bArmL = this.s2Brio.getObjectByName('brioArmL');
      const bArmR = this.s2Brio.getObjectByName('brioArmR');
      this.s2Brio.rotation.y = 0.72 + Math.sin(t * 2.2) * 0.1;
      if (bHead) {
        bHead.rotation.y = Math.sin(t * 4.6) * 0.22;
        bHead.rotation.z = Math.sin(t * 6.5) * 0.08;
      }
      if (bArmL && bArmR) {
        bArmL.rotation.set(-0.95 + Math.sin(t * 9) * 0.22, 0.35, 0.12);
        bArmR.rotation.set(-0.95 - Math.sin(t * 9) * 0.22, -0.35, -0.12);
      }

      const cHead = this.s2Cortex.getObjectByName('cortexHead');
      const cArmL = this.s2Cortex.getObjectByName('cortexArmL');
      const cArmR = this.s2Cortex.getObjectByName('cortexArmR');
      const triumph = THREE.MathUtils.clamp((st - 6.8) / 1.4, 0, 1);
      this.s2Cortex.position.y = -0.82 + Math.abs(Math.sin(t * 5.2)) * 0.05;
      if (cHead) {
        cHead.rotation.y = Math.sin(t * 3.8) * 0.18 - 0.18;
        cHead.rotation.x = Math.sin(t * 7.2) * 0.12 - triumph * 0.16;
      }
      if (cArmL && cArmR) {
        cArmL.rotation.set(-0.75 - triumph * 0.95 + Math.sin(t * 10) * 0.35, 0.2, -0.25);
        cArmR.rotation.set(-0.75 - triumph * 0.95 + Math.cos(t * 10) * 0.35, -0.2, 0.25);
      }

      if (st < 8.2) {
        const revealU = THREE.MathUtils.clamp(st / 8.2, 0, 1);
        const eu = revealU * revealU * (3 - 2 * revealU);
        const camX =
          eu < 0.5
            ? THREE.MathUtils.lerp(1.15, -2.25, eu * 2)
            : THREE.MathUtils.lerp(-2.25, -1.65, (eu - 0.5) * 2);
        const camY = THREE.MathUtils.lerp(9.95, 4.35, eu);
        const camZ =
          eu < 0.5
            ? THREE.MathUtils.lerp(3.25, 4.15, eu * 2)
            : THREE.MathUtils.lerp(4.15, 3.85, (eu - 0.5) * 2);
        const lookX = THREE.MathUtils.lerp(-1.95, -0.05, eu);
        const lookY = THREE.MathUtils.lerp(9.1, 4.45, eu);
        const lookZ = THREE.MathUtils.lerp(-1.05, -0.75, eu);
        camera.position.set(camX, camY, camZ);
        camera.lookAt(lookX, lookY, lookZ);
        camera.rotation.z += THREE.MathUtils.lerp(-0.18, 0.08, eu);
      } else {
        const downPan = THREE.MathUtils.clamp((st - 8.2) / 1.9, 0, 1);
        const eDown = downPan * downPan * (3 - 2 * downPan);
        const pushU = THREE.MathUtils.clamp((st - 10.1) / 2.5, 0, 1);

        const targetCamX = THREE.MathUtils.lerp(-0.38, -0.32, pushU);
        const targetCamY = THREE.MathUtils.lerp(2.42, 2.3, pushU);
        const targetCamZ = THREE.MathUtils.lerp(3.15, 2.85, pushU);

        camera.position.set(
          THREE.MathUtils.lerp(-1.65, targetCamX, eDown),
          THREE.MathUtils.lerp(4.35, targetCamY, eDown),
          THREE.MathUtils.lerp(3.85, targetCamZ, eDown),
        );
        camera.lookAt(
          THREE.MathUtils.lerp(-0.05, 0.0, eDown),
          THREE.MathUtils.lerp(4.45, 1.72, eDown),
          THREE.MathUtils.lerp(-0.75, -0.58, eDown),
        );
        camera.rotation.z += THREE.MathUtils.lerp(0.08, -0.07, eDown);
      }

      speaker = 'DR. NEO CORTEX';
      if (st < 6.8) {
        caption = 'Moron! This bandicoot will be my general, and lead my Commandos to world domination!';
        cueKey = 'shot2a';
        audioCue = 'evolvo';
      } else {
        caption = 'This time I shall reign triumphant!';
        cueKey = 'shot2b';
      }
    } else if (beatInfo.shotNumber === 3) {
      // SHOT 3 (16.85 - 31.80s): Swinging Bulb -> Labeled Cages -> Brio & Lift into Glowing Amber Vortex!
      skyHex = 0x04050a;
      fogNear = 7.0;
      fogFar = 20.5;
      const st = t - 16.85; // 0..14.95

      this.s3LampGroup.rotation.z = Math.sin(t * 2.8) * 0.09;

      const blinkCycle = st % 2.4;
      const eyeOpen = blinkCycle > 0.16 ? 1 : 0.15;
      for (const ce of this.s3CageEyes) {
        ce.group.scale.y = ce.baseScaleY * eyeOpen;
      }

      const doorU = THREE.MathUtils.clamp((st - 4.4) / 1.5, 0, 1);
      this.s3BandicootDoor.rotation.y = -doorU * 1.45;

      const walkU = THREE.MathUtils.clamp((st - 4.4) / 4.2, 0, 1);
      this.s3Cortex.position.set(
        THREE.MathUtils.lerp(1.4, 5.2, walkU),
        -0.85 + (walkU < 1 ? Math.abs(Math.sin(t * 14)) * 0.14 : 0),
        THREE.MathUtils.lerp(-0.6, -0.9, walkU),
      );
      this.s3Cortex.rotation.y = walkU < 1 ? Math.PI / 2 : 1.15;
      const s3CHead = this.s3Cortex.getObjectByName('cortexHead');
      const s3CArmL = this.s3Cortex.getObjectByName('cortexArmL');
      const s3CArmR = this.s3Cortex.getObjectByName('cortexArmR');
      if (s3CHead) s3CHead.rotation.x = Math.sin(t * 6) * 0.14 - walkU * 0.22;
      if (s3CArmL && s3CArmR) {
        s3CArmL.rotation.set(-0.9 + Math.sin(t * 12) * 0.45, 0.2, -0.3);
        s3CArmR.rotation.set(-0.9 - Math.sin(t * 12) * 0.45, -0.2, 0.3);
      }

      const pullU = THREE.MathUtils.clamp((st - 7.0) / 1.1, 0, 1);
      this.s3Lever.rotation.z = pullU * 0.68;
      const s3BHead = this.s3Brio.getObjectByName('brioHead');
      const s3BArmL = this.s3Brio.getObjectByName('brioArmL');
      const s3BArmR = this.s3Brio.getObjectByName('brioArmR');
      const overload = THREE.MathUtils.clamp((st - 8.8) / 1.5, 0, 1);
      this.s3Brio.position.x = THREE.MathUtils.lerp(11.4, 11.75, overload);
      if (s3BHead) {
        s3BHead.rotation.y = -0.25 + Math.sin(t * 9) * 0.22 * overload;
        s3BHead.rotation.x = -overload * 0.24;
      }
      if (s3BArmL && s3BArmR) {
        if (overload < 0.2) {
          s3BArmL.rotation.set(-1.1 - pullU * 0.35, 0.3, 0);
          s3BArmR.rotation.set(-0.9 - pullU * 0.35, 0.2, 0);
        } else {
          s3BArmL.rotation.set(-1.65 + Math.sin(t * 16) * 0.2, 0.4, -0.2);
          s3BArmR.rotation.set(-1.65 - Math.sin(t * 16) * 0.2, -0.4, 0.2);
        }
      }

      // Red warning beacon pulsing rapidly as Vortex overloads + rising golden rings!
      this.s3AlarmBeacon.rotation.y = t * (3.0 + overload * 10.0);
      this.s3AlarmLight.intensity = overload > 0.05 ? (2.5 + overload * 6.5) * (0.5 + 0.5 * Math.sin(t * (10 + overload * 12))) : 0;

      const liftU = THREE.MathUtils.clamp((st - 7.8) / 6.3, 0, 1);
      this.s3Lift.position.y = 0.38 + liftU * 2.55;
      this.s3Vortex.rotation.y = st * (1.6 + overload * 2.8);
      this.s3Crash.headGroup.rotation.y = Math.sin(t * 6) * 0.35;

      for (let i = 0; i < this.s3EnergyRings.length; i++) {
        const er = this.s3EnergyRings[i];
        const em = er.material as THREE.MeshBasicMaterial;
        const cycle = (st * (0.65 + overload * 0.9) + i * 0.33) % 1;
        er.position.y = this.s3Lift.position.y + 0.25 + cycle * 3.1;
        er.scale.setScalar(0.85 + Math.sin(cycle * Math.PI) * 0.35);
        em.opacity = liftU > 0.01 ? Math.sin(cycle * Math.PI) * (0.45 + overload * 0.35) : 0;
      }

      // Drive GLB Crash seated nervously inside the Vortex chair!
      if (this.s3Crash.glbRig) {
        const s3Expr = overload > 0.35 ? 'shock' : 'scared';
        applyCrashGlbPose(
          this.s3Crash.glbRig,
          computeCrashGlbPose({ state: 'cutscene_chair_sit', time: t, expr: s3Expr }),
          dt,
          14,
        );
      }

      // Warm glowing orange-amber Vortex belly pulse intensifying with overload
      this.s3VortexCoreMat.color.setHex(0xffb84d);
      this.s3VortexCoreMat.emissive.setHex(0xff7a14);
      this.s3VortexCoreMat.emissiveIntensity = 1.45 + overload * 1.15 + 0.45 * Math.sin(t * (9 + overload * 10));

      if (st < 1.8) {
        camera.position.set(-8.9, 3.05, 2.95);
        camera.lookAt(-6.2, 2.95, -1.8);
      } else {
        const panU = THREE.MathUtils.clamp((st - 1.8) / 6.6, 0, 1);
        camera.position.set(
          THREE.MathUtils.lerp(-6.2, 8.2, panU),
          THREE.MathUtils.lerp(2.75, 2.35 + liftU * 0.9, panU),
          THREE.MathUtils.lerp(3.8, 6.4, panU),
        );
        camera.lookAt(
          THREE.MathUtils.lerp(-3.5, 8.6, panU),
          THREE.MathUtils.lerp(2.25, 3.25 + liftU * 0.9, panU),
          -1.8,
        );
      }

      if (st < 7.0) {
        speaker = 'DR. NEO CORTEX';
        caption = 'We are closer than ever before! Quickly! Into the Vortex!';
        cueKey = 'shot3a';
        audioCue = 'vortex';
      } else {
        speaker = 'DR. N. BRIO';
        caption = 'But Dr. Cortex, the Vortex is not ready! We have no idea what it could do!';
        cueKey = 'shot3b';
      }
    } else if (beatInfo.shotNumber === 4) {
      // SHOT 4 (31.80 - 37.10s): BANDICOOT 1.0 -> REJECT Slam + Crimson Beacon -> Crash Terrified GLB Sprint Past Console!
      skyHex = 0x05070e;
      fogNear = 7.0;
      fogFar = 19.0;
      const st = t - 31.80; // 0..5.30
      if (st >= 1.15 && !this.monitorRejected) {
        this.monitorRejected = true;
        (this.s4ScreenMesh.material as THREE.MeshBasicMaterial).map = this.s4ScreenRejectTex;
        (this.s4ScreenMesh.material as THREE.MeshBasicMaterial).needsUpdate = true;
      } else if (st < 1.15 && this.monitorRejected) {
        this.monitorRejected = false;
        (this.s4ScreenMesh.material as THREE.MeshBasicMaterial).map = this.s4ScreenOkTex;
        (this.s4ScreenMesh.material as THREE.MeshBasicMaterial).needsUpdate = true;
      }

      this.s4AlarmBeacon.rotation.y = t * 14;
      this.s4AlarmLight.intensity = st >= 1.15 ? 4.5 + Math.abs(Math.sin(t * 22)) * 6.5 : 0;

      this.s4Arc.visible = Math.sin(t * 32) > -0.35;
      this.s4Arc.rotation.z = Math.sin(t * 25) * 0.16;

      // Crash dashes across LEFT -> RIGHT directly in front of the console (1.05s - 3.3s)
      const crashRunU = THREE.MathUtils.clamp((st - 1.05) / 2.25, 0, 1);
      if (st < 1.05) {
        this.s4Crash.root.visible = false;
      } else {
        this.s4Crash.root.visible = true;
        const cx = THREE.MathUtils.lerp(-4.6, 5.2, crashRunU);
        const hop = Math.abs(Math.sin(t * 24)) * 0.14;
        this.s4Crash.root.position.set(cx, hop, 0.55);
        this.s4Crash.root.rotation.set(0, Math.PI / 2, this.s4Crash.glbRig ? 0 : -0.18);
        this.s4Crash.root.scale.setScalar(1.06);
        this.s4Crash.leftLeg.rotation.x = Math.sin(t * 34) * 1.15;
        this.s4Crash.rightLeg.rotation.x = -Math.sin(t * 34) * 1.15;
        this.s4Crash.leftArm.rotation.set(-1.35 + Math.sin(t * 28) * 0.4, 0, -0.45);
        this.s4Crash.rightArm.rotation.set(-1.35 - Math.sin(t * 28) * 0.4, 0, 0.45);
        setBandicootExpression(this.s4Crash, 'scared');
        if (this.s4Crash.glbRig) {
          applyCrashGlbPose(
            this.s4Crash.glbRig,
            computeCrashGlbPose({ state: 'scared_run', time: t, walkPhase: t * 22, swingFactor: 1, expr: 'scared' }),
            dt,
            24,
          );
        }
      }

      // Cortex sprints across LEFT -> RIGHT chasing behind Crash (2.55s - 5.1s)
      const s4Body = this.s4Cortex.getObjectByName('cortexBody');
      const s4CHead = this.s4Cortex.getObjectByName('cortexHead');
      const s4CArmL = this.s4Cortex.getObjectByName('cortexArmL');
      const s4CArmR = this.s4Cortex.getObjectByName('cortexArmR');
      const cortexRunU = THREE.MathUtils.clamp((st - 2.55) / 2.45, 0, 1);
      if (st < 2.55) {
        this.s4Cortex.visible = false;
      } else {
        this.s4Cortex.visible = true;
        const cx = THREE.MathUtils.lerp(-4.8, 5.4, cortexRunU);
        const waddleHop = Math.abs(Math.sin(t * 20)) * 0.16;
        this.s4Cortex.position.set(cx, -0.85 + waddleHop, 0.65);
        this.s4Cortex.rotation.set(0, Math.PI * 0.48, 0);
        if (s4Body) s4Body.rotation.set(0.24, Math.sin(t * 20) * 0.14, Math.sin(t * 10) * 0.08);
        if (s4CHead) s4CHead.rotation.set(-0.15, Math.sin(t * 12) * 0.14, 0);
        if (s4CArmL && s4CArmR) {
          s4CArmL.rotation.set(-1.55 + Math.sin(t * 22) * 0.42, 0.2, -0.1);
          s4CArmR.rotation.set(-1.55 - Math.sin(t * 22) * 0.42, -0.2, 0.1);
        }
      }

      camera.position.set(0.0, 2.22, 4.95);
      camera.lookAt(0.0, 2.28, -2.5);

      speaker = 'DR. NEO CORTEX';
      caption = st >= 1.15 ? 'Failure again! Capture him!' : null;
      if (st >= 1.15) {
        cueKey = 'shot4_reject';
        audioCue = 'reject';
      }
    } else if (beatInfo.shotNumber === 5) {
      // SHOT 5 (37.10 - 39.75s): Exterior Castle Tower Smash, Iconic Wide-Armed "Uh-oh!" Mid-Air Hang & Vertical Plummet!
      skyHex = 0x060919;
      exteriorShot = true;
      const st = t - 37.10; // 0..2.65
      if (st >= 0.06 && !this.glassShattered) {
        this.glassShattered = true;
        this.s5Pane.visible = false;
        glassShatter = true;
        if (st < 0.65) {
          for (const s of this.s5Shards) {
            s.mesh.visible = true;
            s.mesh.position.set(1.5, 3.0, -0.3);
          }
        }
      }

      // Dramatic moonlit burst halo exploding right behind the shattered castle window!
      const burstU = Math.max(0, 1 - Math.abs(st - 0.12) / 0.5);
      (this.s5BurstHalo.material as THREE.MeshBasicMaterial).opacity = burstU * burstU * 0.72;
      this.s5BurstHalo.scale.setScalar(0.85 + (1 - burstU) * 1.1);
      this.s5BurstLight.intensity = burstU * 14.0;
      this.s5CrashWarmKey.intensity = st >= 0.38 && st < 1.65 ? 6.2 : 4.8;

      if (st < 0.38) {
        const outU = st / 0.38;
        const sx = THREE.MathUtils.lerp(1.55, -1.85, outU);
        const sy = THREE.MathUtils.lerp(2.35, 2.88, outU) + Math.sin(outU * Math.PI) * 0.35;
        const sz = THREE.MathUtils.lerp(-0.65, 0.45, outU);
        this.s5Crash.root.position.set(sx, sy, sz);
        this.s5Crash.root.rotation.set(0, -0.35, 0.35 * (1 - outU));
        this.s5Crash.root.scale.set(1.16, 0.92, 0.96);
        this.s5Crash.eyeL.scale.setScalar(1.45);
        this.s5Crash.eyeR.scale.setScalar(1.45);
        this.s5Crash.leftArm.rotation.set(-0.2, 0, -1.85 + Math.sin(t * 28) * 0.3);
        this.s5Crash.rightArm.rotation.set(-0.2, 0, 1.85 - Math.sin(t * 28) * 0.3);
        this.s5Crash.leftLeg.rotation.x = Math.sin(t * 34) * 0.95;
        this.s5Crash.rightLeg.rotation.x = -Math.sin(t * 34) * 0.95;
        setBandicootExpression(this.s5Crash, 'shock');
        if (this.s5Crash.glbRig) {
          applyCrashGlbPose(
            this.s5Crash.glbRig,
            computeCrashGlbPose({ state: 'cutscene_window_burst', time: t, expr: 'shock' }),
            dt,
            28,
          );
        }
      } else if (st < 1.65) {
        this.s5Crash.root.position.set(-1.85, 2.88, 0.45);
        this.s5Crash.root.rotation.set(0, -0.14, 0);
        this.s5Crash.root.scale.setScalar(1.12);
        this.s5Crash.eyeL.scale.setScalar(1.65);
        this.s5Crash.eyeR.scale.setScalar(1.65);
        this.s5Crash.pupilL.scale.setScalar(0.72);
        this.s5Crash.pupilR.scale.setScalar(0.72);
        setBandicootExpression(this.s5Crash, 'shock');

        if (st < 0.78) {
          this.s5Crash.leftLeg.rotation.x = Math.sin(t * 38) * 0.95;
          this.s5Crash.rightLeg.rotation.x = -Math.sin(t * 38) * 0.95;
          this.s5Crash.leftArm.rotation.set(-0.25, 0, -1.8 + Math.sin(t * 28) * 0.25);
          this.s5Crash.rightArm.rotation.set(-0.25, 0, 1.8 - Math.sin(t * 28) * 0.25);
        } else {
          this.s5Crash.leftLeg.rotation.x = -0.55;
          this.s5Crash.rightLeg.rotation.x = -0.35;
          this.s5Crash.headGroup.rotation.set(0.06, Math.sin(t * 7) * 0.06, -0.04);
          this.s5Crash.leftArm.rotation.set(-0.28, 0, -1.72);
          this.s5Crash.rightArm.rotation.set(-0.28, 0, 1.72);
        }
        if (this.s5Crash.glbRig) {
          const hangElapsed = st - 0.38;
          applyCrashGlbPose(
            this.s5Crash.glbRig,
            computeCrashGlbPose({ state: 'cutscene_uhoh_hang', time: t, idleTimer: hangElapsed, expr: 'shock' }),
            dt,
            24,
          );
        }
      } else {
        const dropU = THREE.MathUtils.clamp((st - 1.65) / 1.0, 0, 1);
        const sy = 2.88 - dropU * dropU * 10.5;
        this.s5Crash.root.position.set(-1.85, sy, 0.45);
        this.s5Crash.root.rotation.set(0, -0.22, Math.sin(t * 26) * 0.06);
        this.s5Crash.root.scale.set(0.86, 1.38, 0.86);
        this.s5Crash.eyeL.scale.setScalar(1.65);
        this.s5Crash.eyeR.scale.setScalar(1.65);
        this.s5Crash.leftArm.rotation.set(0, 0, -2.75 + Math.sin(t * 30) * 0.16);
        this.s5Crash.rightArm.rotation.set(0, 0, 2.75 - Math.sin(t * 30) * 0.16);
        this.s5Crash.leftLeg.rotation.x = -0.25;
        this.s5Crash.rightLeg.rotation.x = 0.25;
        setBandicootExpression(this.s5Crash, 'shock');
        if (this.s5Crash.glbRig) {
          applyCrashGlbPose(
            this.s5Crash.glbRig,
            computeCrashGlbPose({ state: 'cutscene_plummet', time: t, expr: 'shock' }),
            dt,
            28,
          );
        }
      }

      if (this.glassShattered) {
        const dtShard = Math.max(0, st - 0.06);
        const showShards = st < 0.72;
        for (const s of this.s5Shards) {
          s.mesh.visible = showShards;
          if (showShards) {
            s.mesh.position.set(
              1.5 + s.vx * dtShard,
              3.0 + s.vy * dtShard - 5.2 * dtShard * dtShard,
              -0.3 + s.vz * dtShard,
            );
            s.mesh.rotation.x += s.rx;
            s.mesh.rotation.y += s.ry;
          }
        }
      }

      // Dramatic subtle push-in during the iconic "Uh-oh!" coyote hang!
      const zoomHang = st >= 0.5 && st < 1.65 ? THREE.MathUtils.clamp((st - 0.5) / 0.9, 0, 1) : 0;
      camera.position.set(
        THREE.MathUtils.lerp(-3.1, -2.55, zoomHang),
        THREE.MathUtils.lerp(2.1, 2.75, zoomHang),
        THREE.MathUtils.lerp(7.6, 5.65, zoomHang),
      );
      camera.lookAt(
        THREE.MathUtils.lerp(0.05, -1.05, zoomHang),
        THREE.MathUtils.lerp(2.65, 3.65, zoomHang),
        THREE.MathUtils.lerp(-0.75, 0.25, zoomHang),
      );

      if (st >= 0.78) {
        speaker = 'CRASH';
        caption = 'Uh-oh!';
        cueKey = 'shot5_uhoh';
        audioCue = 'uhoh';
      }
    } else {
      // SHOT 6 (39.75 - 45.06s): Final Scene — Tawna & Both Assistants with Sweeping Spotlight & Lightning Silhouette!
      const lp = effects.lightningPulse;
      skyHex = lp > 0.1 ? 0x162244 : 0x030306;
      fogNear = 6.5;
      fogFar = 16.5;
      const st = t - 39.75; // 0..5.31

      this.s6Spot.position.x = Math.sin(st * 1.1) * 0.95;
      this.s6Spot.intensity = 5.6 + lp * 2.8;
      this.s6BackLightning.intensity = lp * 16.0;

      this.s6LampGroup.visible = st < 1.35;
      this.s6LampGroup.rotation.z = Math.sin(t * 4.2) * 0.16;

      const fallU = THREE.MathUtils.clamp(st / 0.55, 0, 1);
      this.s6DownedLab.visible = st < 1.1;
      this.s6DownedLab.position.set(
        THREE.MathUtils.lerp(-1.25, -2.35, fallU),
        THREE.MathUtils.lerp(1.0, 0.22, fallU * fallU),
        THREE.MathUtils.lerp(0.3, 1.2, fallU),
      );
      this.s6DownedLab.rotation.x = THREE.MathUtils.lerp(-0.4, -Math.PI / 2, fallU);

      this.s6Tawna.root.position.y = Math.sin(t * 5.5) * 0.025;
      this.s6Tawna.head.rotation.y = Math.sin(t * 4.2) * 0.24;
      this.s6Tawna.head.rotation.z = Math.sin(t * 3.1) * 0.06;
      this.s6Tawna.armL.rotation.z = Math.sin(t * 6.0) * 0.05;
      this.s6Tawna.armR.rotation.z = -Math.sin(t * 6.0) * 0.05;

      for (let i = 0; i < this.s6Assistants.length; i++) {
        this.s6Assistants[i].position.y = Math.sin(t * 4.5 + i * 2) * 0.018;
      }

      if (st >= 4.25) {
        this.s6FadeMesh.visible = true;
        (this.s6FadeMesh.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.clamp((st - 4.25) / 0.95, 0, 1);
      } else {
        this.s6FadeMesh.visible = false;
      }

      const zoomU = THREE.MathUtils.clamp(st / 4.2, 0, 1);
      camera.position.set(0.0, THREE.MathUtils.lerp(1.58, 1.62, zoomU), THREE.MathUtils.lerp(3.85, 2.75, zoomU));
      camera.lookAt(0.0, 1.56, -0.75);

      speaker = 'DR. NEO CORTEX';
      caption = 'Prepare the female bandicoot!';
      cueKey = 'shot6_tawna';
      audioCue = 'tawna';
    }

    // Apply dramatic camera micro-shake punch driven by computeCutsceneEffects!
    if (effects.cameraShake > 0.01) {
      const sh = effects.cameraShake * 0.16;
      camera.position.x += Math.sin(t * 73.1) * sh;
      camera.position.y += Math.cos(t * 61.7) * sh * 0.85;
      camera.rotation.z += Math.sin(t * 53.3) * sh * 0.14;
    }

    let triggeredCue: CutsceneCueUpdate['audioCue'] = null;
    if (cueKey && cueKey !== this.lastCueKey) {
      this.lastCueKey = cueKey;
      triggeredCue = audioCue;
    }

    return {
      speaker,
      caption,
      audioCue: triggeredCue,
      audioCueKey: cueKey,
      glassShatter,
      skyHex,
      exteriorShot,
      fogNear,
      fogFar,
      effects,
    };
  }
}
