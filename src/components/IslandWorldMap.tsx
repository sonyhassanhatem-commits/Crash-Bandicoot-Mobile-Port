import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { applyCrashGlbPose, loadCrashGlbRig, type CrashGlbRig } from '../game/crashGlb';
import { computeCrashGlbPose, type CrashAnimState, type CrashExprKind } from '../game/crashRigMath';
import {
  createSafeWebGLRenderer,
  detectSoftwareWebGL,
  disposeWebGLRenderer,
} from '../game/engine';
import { getActivePerfProfile } from '../game/mobileProfile';
import type { ProgressMap, StageDef, StageId } from '../game/types';

interface IslandWorldMapProps {
  stages: StageDef[];
  progress: ProgressMap;
  selectedIndex: number;
  onSelectIndex: (idx: number) => void;
  onLaunchStage: (idx: number) => void;
}

interface NodeLayout {
  x: number;
  y: number;
  z: number;
  angle: number;
  radius: number;
}

interface StageSpotTuning {
  angleJitter: number;
  rScale: number;
  yOff: number;
}

// Gentle coastal elevations so pads hug the sandy shoreline & rocky outcrops just like PS1 N. Sanity Island
const STAGE_SPOT_TUNING: Partial<Record<StageId, StageSpotTuning>> = {
  'ch1-level': { angleJitter: 0.0, rScale: 1.03, yOff: 0.0 },
  'ch1-boss': { angleJitter: -0.04, rScale: 0.96, yOff: 0.08 },
  'ch2-level': { angleJitter: 0.04, rScale: 1.07, yOff: -0.06 },
  'ch2-boss': { angleJitter: -0.03, rScale: 1.13, yOff: -0.05 },
  'ch3-level': { angleJitter: 0.03, rScale: 0.95, yOff: 0.14 },
  'ch3-boss': { angleJitter: 0.0, rScale: 0.98, yOff: 0.24 },
  'ch4-level': { angleJitter: -0.04, rScale: 1.04, yOff: 0.1 },
  'ch4-boss': { angleJitter: 0.03, rScale: 0.97, yOff: 0.16 },
  'toxic-level': { angleJitter: -0.03, rScale: 1.09, yOff: -0.03 },
  'toxic-boss': { angleJitter: 0.04, rScale: 0.99, yOff: 0.12 },
  'ch5-level': { angleJitter: -0.02, rScale: 0.95, yOff: 0.22 },
  'ch5-boss': { angleJitter: 0.03, rScale: 1.12, yOff: 0.34 },
  'stormy-ascent': { angleJitter: 0.02, rScale: 1.24, yOff: 0.56 },
  'road-to-nowhere': { angleJitter: -0.02, rScale: 1.22, yOff: 0.44 },
  'side-coconut-run': { angleJitter: 0.02, rScale: 1.15, yOff: 0.06 },
  'side-slime-lab': { angleJitter: -0.02, rScale: 1.14, yOff: 0.14 },
  'side-shadow-keep': { angleJitter: 0.02, rScale: 1.18, yOff: 0.32 },
};

const BASE_RX = 7.75;
const BASE_RZ = 6.75;
const BASE_NODE_Y = 0.26;

function computeNodeLayouts(stages: StageDef[]): NodeLayout[] {
  const total = Math.max(1, stages.length);
  return stages.map((st, idx) => {
    const tune = STAGE_SPOT_TUNING[st.id] ?? { angleJitter: 0, rScale: 1.0, yOff: 0.04 };
    const angle = (idx / total) * Math.PI * 2 + tune.angleJitter;
    const rx = BASE_RX * tune.rScale;
    const rz = BASE_RZ * tune.rScale;
    const x = Math.sin(angle) * rx;
    const z = Math.cos(angle) * rz;
    return {
      x,
      y: BASE_NODE_Y + tune.yOff,
      z,
      angle,
      radius: Math.hypot(x, z),
    };
  });
}

function makePixelTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeatX = 1,
  repeatY = 1,
  nearest = true,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
  tex.minFilter = nearest ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function createLowPolyPalm(
  barkMat: THREE.MeshStandardMaterial,
  frondMat: THREE.MeshStandardMaterial,
  rng: () => number,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  const leanX = (rng() - 0.5) * 0.48;
  const leanZ = (rng() - 0.5) * 0.48;
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let i = 0; i < 4; i++) {
    const h = 0.54 + rng() * 0.14;
    const rBot = 0.13 - i * 0.018;
    const rTop = 0.105 - i * 0.018;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 5), barkMat);
    trunk.position.set(cx + leanX * 0.16, cy + h * 0.5, cz + leanZ * 0.16);
    trunk.rotation.set(leanZ * 0.44, 0, -leanX * 0.44);
    g.add(trunk);
    cx += leanX * 0.3;
    cy += h * 0.9;
    cz += leanZ * 0.3;
  }
  const crown = new THREE.Group();
  crown.position.set(cx, cy, cz);
  for (let f = 0; f < 6; f++) {
    const a = (f / 6) * Math.PI * 2 + rng() * 0.3;
    const fg = new THREE.Group();
    fg.rotation.y = a;
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.95), frondMat);
    blade1.position.set(0, 0.08, 0.44);
    blade1.rotation.x = -0.34;
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.82), frondMat);
    blade2.position.set(0, -0.22, 1.08);
    blade2.rotation.x = 0.62;
    fg.add(blade1, blade2);
    crown.add(fg);
  }
  g.add(crown);
  g.scale.setScalar(scale);
  return g;
}

function createPinkFern(mat: THREE.MeshStandardMaterial, scale = 1): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.62, 4), mat);
    leaf.position.set(Math.sin(a) * 0.16, 0.24, Math.cos(a) * 0.16);
    leaf.rotation.z = -Math.sin(a) * 0.55;
    leaf.rotation.x = Math.cos(a) * 0.55;
    g.add(leaf);
  }
  g.scale.setScalar(scale);
  return g;
}

function createMossTuft(mat: THREE.MeshStandardMaterial, scale = 1): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.48, 4), mat);
    leaf.position.set(Math.sin(a) * 0.18, 0.18, Math.cos(a) * 0.18);
    leaf.rotation.z = -Math.sin(a) * 0.68;
    leaf.rotation.x = Math.cos(a) * 0.68;
    g.add(leaf);
  }
  g.scale.setScalar(scale);
  return g;
}

function createMayanTemple(
  stoneMat: THREE.MeshStandardMaterial,
  darkStoneMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const g = new THREE.Group();
  const tiers = [
    { w: 2.85, h: 0.68, d: 2.65, y: 0.34 },
    { w: 2.2, h: 0.62, d: 2.05, y: 0.99 },
    { w: 1.56, h: 0.56, d: 1.48, y: 1.58 },
    { w: 0.98, h: 0.5, d: 0.98, y: 2.1 },
  ];
  for (const t of tiers) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), stoneMat);
    box.position.y = t.y;
    g.add(box);
  }
  const stair = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.55, 0.72), darkStoneMat);
  stair.position.set(0, 0.72, 1.15);
  stair.rotation.x = -0.32;
  g.add(stair);
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.58, 0.2),
    new THREE.MeshBasicMaterial({ color: 0x0f0b07 }),
  );
  door.position.set(0, 0.32, 1.38);
  g.add(door);
  // Iconic twin carved columns flanking the temple base
  for (const sx of [-1.18, 1.18]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.65, 0.32), stoneMat);
    p.position.set(sx, 0.82, 1.24);
    g.add(p);
  }
  // Small glowing brown capstone
  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.32, 0.56),
    new THREE.MeshStandardMaterial({ color: 0x8f4e22, roughness: 0.85, flatShading: true }),
  );
  cap.position.y = 2.48;
  g.add(cap);
  return g;
}

function createStoneWheel(mat: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.34, 12), mat);
  disc.rotation.z = Math.PI / 2;
  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x45637d, roughness: 0.78, flatShading: true }),
  );
  inner.rotation.z = Math.PI / 2;
  g.add(disc, inner);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.16, 0.38),
      new THREE.MeshStandardMaterial({ color: 0x7a4829, roughness: 0.9 }),
    );
    spoke.position.set(0, Math.sin(a) * 0.74, Math.cos(a) * 0.74);
    spoke.rotation.x = a;
    g.add(spoke);
  }
  return g;
}

function createMiniCrate(
  color = 0xb5651d,
  stripeColor = 0x5c2d08,
  size = 0.52,
  faceMat?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(size, size, size),
    faceMat ?? new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true }),
  );
  body.position.y = size * 0.5;
  g.add(body);
  if (!faceMat) {
    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(size + 0.04, size * 0.16, size + 0.04),
      new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.9 }),
    );
    rim.position.y = size * 0.88;
    const rimBot = rim.clone();
    rimBot.position.y = size * 0.12;
    g.add(rim, rimBot);
  }
  return g;
}

function createToothedGear(mat: THREE.Material, radius = 0.52): THREE.Group {
  const gear = new THREE.Group();
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.16, 12), mat);
  wheel.rotation.x = Math.PI / 2;
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.34, radius * 0.34, 0.24, 8),
    new THREE.MeshStandardMaterial({ color: 0x3b4047, roughness: 0.6, flatShading: true }),
  );
  hub.rotation.x = Math.PI / 2;
  gear.add(wheel, hub);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.14), mat);
    tooth.position.set(Math.cos(a) * (radius + 0.07), Math.sin(a) * (radius + 0.07), 0);
    tooth.rotation.z = a + Math.PI / 2;
    gear.add(tooth);
  }
  return gear;
}

function createFallbackCrash(): THREE.Group {
  const g = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: 0xf25c16, roughness: 0.72 });
  const denim = new THREE.MeshStandardMaterial({ color: 0x2456c4, roughness: 0.85 });
  const shoes = new THREE.MeshStandardMaterial({ color: 0x7a1a1a, roughness: 0.8 });
  const torso = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 6), fur);
  torso.position.y = 1.15;
  torso.rotation.x = Math.PI;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.5), fur);
  head.position.y = 1.62;
  const pants = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.35, 0.38), denim);
  pants.position.y = 0.62;
  const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 0.22), shoes);
  lLeg.position.set(-0.18, 0.22, 0);
  const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 0.22), shoes);
  rLeg.position.set(0.18, 0.22, 0);
  g.add(torso, head, pants, lLeg, rLeg);
  return g;
}

function createDizzyStars(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xffe44d });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), mat);
    star.position.set(Math.cos(a) * 0.52, 0, Math.sin(a) * 0.52);
    g.add(star);
  }
  return g;
}

interface IslandMaterials {
  sand: THREE.MeshStandardMaterial;
  rock: THREE.MeshStandardMaterial;
  rockDark: THREE.MeshStandardMaterial;
  moss: THREE.MeshStandardMaterial;
  pinkFern: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  stoneDark: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  woodWall: THREE.MeshStandardMaterial;
  rope: THREE.MeshStandardMaterial;
  frond: THREE.MeshStandardMaterial;
  darkRock: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  hazard: THREE.MeshStandardMaterial;
  tnt: THREE.MeshStandardMaterial;
  qCrate: THREE.MeshStandardMaterial;
  crateWood: THREE.MeshStandardMaterial;
  lava: THREE.MeshBasicMaterial;
  toxic: THREE.MeshBasicMaterial;
  water: THREE.MeshBasicMaterial;
  foamWhite: THREE.MeshBasicMaterial;
  velvet: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  purpleGlow: THREE.MeshBasicMaterial;
  flame: THREE.MeshBasicMaterial;
}

function buildUniqueStageNode(
  stage: StageDef,
  stat: ProgressMap[StageId] | undefined,
  node: NodeLayout,
  mats: IslandMaterials,
  rng: () => number,
  spinners: THREE.Object3D[],
): { padMesh: THREE.Mesh; root: THREE.Group; gemMesh: THREE.Mesh | null } {
  const root = new THREE.Group();
  root.position.set(node.x, node.y, node.z);
  root.rotation.y = node.angle;

  // Low earthy base collar blending each pad organically into the golden beach
  const pedH = Math.max(0.2, node.y + 0.16);
  const pedMat =
    stage.id === 'ch5-level' ||
    stage.id === 'ch5-boss' ||
    stage.id === 'stormy-ascent' ||
    stage.id === 'side-shadow-keep'
      ? mats.darkRock
      : stage.id === 'ch4-level' ||
          stage.id === 'ch4-boss' ||
          stage.id === 'toxic-level' ||
          stage.id === 'side-slime-lab'
        ? mats.steel
        : stage.id === 'ch3-level' || stage.id === 'ch3-boss'
          ? mats.darkRock
          : stage.id === 'road-to-nowhere'
            ? mats.woodWall
            : mats.rockDark;
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 1.05, pedH, stage.id === 'ch3-level' ? 6 : 8),
    pedMat,
  );
  ped.position.y = -pedH * 0.5 + 0.02;
  root.add(ped);

  if (stage.id === 'ch5-boss') {
    const hoverRing = new THREE.Mesh(
      new THREE.RingGeometry(0.84, 1.06, 16),
      new THREE.MeshBasicMaterial({ color: 0x4dff70, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
    );
    hoverRing.rotation.x = -Math.PI / 2;
    hoverRing.position.y = -0.08;
    hoverRing.userData.isFlatRing = true;
    spinners.push(hoverRing);
    root.add(hoverRing);
  }

  // Sleek low PS1 oval/shaped disc pads sitting tightly on the beach trail!
  let padGeo: THREE.BufferGeometry;
  let padColor = stage.secret
    ? 0x9b30ff
    : stat?.gemEarned
      ? 0x2be6e6
      : stat?.cleared
        ? 0xf5b318
        : stage.kind === 'boss'
          ? 0xd63c18
          : 0xb81a14;

  switch (stage.id) {
    case 'ch1-level':
      padGeo = new THREE.CylinderGeometry(0.58, 0.64, 0.14, 12);
      break;
    case 'ch1-boss':
      padGeo = new THREE.CylinderGeometry(0.62, 0.68, 0.15, 10);
      break;
    case 'ch2-level':
      padGeo = new THREE.CylinderGeometry(0.64, 0.62, 0.13, 11);
      if (!stat?.cleared) padColor = 0x2d8a22;
      break;
    case 'ch2-boss':
      padGeo = new THREE.BoxGeometry(1.12, 0.15, 1.12);
      if (!stat?.cleared) padColor = 0x266f9e;
      break;
    case 'ch3-level':
      padGeo = new THREE.CylinderGeometry(0.62, 0.72, 0.16, 6);
      if (!stat?.cleared) padColor = 0xc93112;
      break;
    case 'ch3-boss':
      padGeo = new THREE.CylinderGeometry(0.66, 0.74, 0.16, 8);
      if (!stat?.cleared) padColor = 0xe84d1a;
      break;
    case 'ch4-level':
      padGeo = new THREE.BoxGeometry(1.16, 0.15, 1.16);
      if (!stat?.cleared) padColor = 0xc28a19;
      break;
    case 'ch4-boss':
      padGeo = new THREE.CylinderGeometry(0.65, 0.7, 0.15, 8);
      if (!stat?.cleared) padColor = 0x45a31c;
      break;
    case 'toxic-level':
      padGeo = new THREE.CylinderGeometry(0.62, 0.66, 0.14, 12);
      if (!stat?.cleared) padColor = 0x62bd24;
      break;
    case 'toxic-boss':
      padGeo = new THREE.CylinderGeometry(0.7, 0.74, 0.15, 14);
      if (!stat?.cleared) padColor = 0xa31c28;
      break;
    case 'ch5-level':
      padGeo = new THREE.BoxGeometry(1.16, 0.16, 1.12);
      if (!stat?.cleared) padColor = 0x5c3e96;
      break;
    case 'ch5-boss':
      padGeo = new THREE.CylinderGeometry(0.74, 0.6, 0.18, 8);
      if (!stat?.cleared) padColor = 0x3ed960;
      break;
    case 'side-coconut-run':
      padGeo = new THREE.CylinderGeometry(0.62, 0.68, 0.14, 12);
      if (!stat?.cleared) padColor = 0x5cd6ff;
      break;
    case 'side-slime-lab':
      padGeo = new THREE.CylinderGeometry(0.64, 0.68, 0.15, 8);
      if (!stat?.cleared) padColor = 0xffb347;
      break;
    case 'side-shadow-keep':
      padGeo = new THREE.BoxGeometry(1.16, 0.16, 1.16);
      if (!stat?.cleared) padColor = 0xff49d8;
      break;
    default:
      padGeo = new THREE.CylinderGeometry(0.58, 0.64, 0.14, 12);
  }

  const padMat = new THREE.MeshStandardMaterial({
    color: padColor,
    emissive: padColor,
    emissiveIntensity: stage.secret ? 0.36 : 0.16,
    roughness: 0.45,
    flatShading: true,
  });
  const padMesh = new THREE.Mesh(padGeo, padMat);
  padMesh.position.y = 0.06;
  root.add(padMesh);

  let gemMesh: THREE.Mesh | null = null;
  if (stat?.gemEarned) {
    gemMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshBasicMaterial({ color: 0x9efaff }),
    );
    gemMesh.position.y = 1.45;
    root.add(gemMesh);
  }

  // Bespoke miniature foreshadowing dioramas harmonized in PS1 N. Sanity Island scale & mood!
  switch (stage.id) {
    case 'ch1-level': {
      // Classic PS1 front beach: giant tilted carved stone wheel nestled into the rock + temple + crate & Wumpa!
      const wheel = createStoneWheel(mats.stoneDark);
      wheel.position.set(-1.18, 0.72, -1.65);
      wheel.rotation.set(0.08, 0.58, -0.14);
      const crate1 = createMiniCrate(0xc9701e, 0x6e3307, 0.42, mats.crateWood);
      crate1.position.set(-1.62, -0.02, -0.58);
      crate1.rotation.y = 0.3;
      const crate2 = createMiniCrate(0xe8a81c, 0x7a4207, 0.38, mats.qCrate);
      crate2.position.set(-1.58, 0.38, -0.58);
      const wumpaGroup = new THREE.Group();
      const fruit = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xff6e14 }),
      );
      fruit.scale.set(1.08, 0.94, 1.0);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.22), mats.frond);
      leaf.position.set(0.05, 0.18, 0.04);
      leaf.rotation.set(-0.35, 0.4, 0.25);
      wumpaGroup.add(fruit, leaf);
      wumpaGroup.position.set(1.05, 0.34, -0.52);
      wumpaGroup.userData.isBobSpin = true;
      wumpaGroup.userData.baseY = 0.34;
      spinners.push(wumpaGroup);
      const temple = createMayanTemple(mats.stone, mats.stoneDark);
      temple.scale.setScalar(0.68);
      temple.position.set(-2.15, -0.1, -2.55);
      temple.rotation.y = 0.34;
      root.add(wheel, crate1, crate2, wumpaGroup, temple);
      break;
    }

    case 'ch1-boss': {
      // Iconic PS1 tall pointed log palisade fence curving around Papu Papu's straw hut & tiki torches!
      const hutBase = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.84, 0.88, 7), mats.woodWall);
      hutBase.position.set(0.85, 0.38, -1.65);
      const hutDoor = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.5, 0.12),
        new THREE.MeshBasicMaterial({ color: 0x160a03 }),
      );
      hutDoor.position.set(0.85, 0.22, -0.88);
      const hutRoof = new THREE.Mesh(new THREE.ConeGeometry(1.16, 0.82, 7), mats.sand);
      hutRoof.position.set(0.85, 1.15, -1.65);
      root.add(hutBase, hutDoor, hutRoof);
      // Curved tall wooden palisade stake wall (iconic from reference image!)
      for (let i = -5; i <= 5; i++) {
        const x = i * 0.24 - 0.5;
        const z = -1.68 + Math.abs(i) * 0.08;
        const h = 1.65 + (Math.abs(i) % 2) * 0.22;
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, h, 5), mats.woodWall);
        log.position.set(x, h * 0.48 - 0.05, z);
        root.add(log);
        if (i === -5 || i === 5) {
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 5), mats.woodWall);
          tip.position.set(x, h + 0.16, z);
          root.add(tip);
        }
      }
      for (const sx of [-1.1, 1.1]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.05, 5), mats.bark);
        pole.position.set(sx, 0.44, -0.45);
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.1, 0.14, 6), mats.darkRock);
        bowl.position.set(sx, 0.98, -0.45);
        const flameGroup = new THREE.Group();
        flameGroup.position.set(sx, 1.12, -0.45);
        const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 5), mats.flame);
        flameOuter.position.y = 0.1;
        flameGroup.add(flameOuter);
        flameGroup.userData.isFlame = true;
        root.add(pole, bowl, flameGroup);
        spinners.push(flameGroup);
      }
      break;
    }

    case 'ch2-level': {
      // Up The Creek: tapered mossy cliff chute + waterfall + foam splash pool + weathered boulder dome!
      const creek = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 3.2), mats.water);
      creek.position.set(0, -0.02, -0.88);
      const cliffBack = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.48, 2.45, 7), mats.rock);
      cliffBack.scale.set(1.15, 1, 0.72);
      cliffBack.position.set(-0.2, 1.08, -2.95);
      const cliffCap = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.15, 0.32, 7), mats.moss);
      cliffCap.scale.set(1.15, 1, 0.76);
      cliffCap.position.set(-0.2, 2.32, -2.95);
      const fall = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.35, 0.14), mats.water);
      fall.position.set(-0.2, 1.12, -1.94);
      fall.rotation.x = -0.22;
      const crest = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.38), mats.foamWhite);
      crest.position.set(-0.2, 2.26, -2.22);
      const splash = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.88, 0.08, 10), mats.foamWhite);
      splash.position.set(-0.2, 0.03, -1.62);
      splash.userData.isPulse = true;
      spinners.push(splash);
      // Classic round weathered moss-band dome from the right curve of the reference photo!
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.76, 9, 7), mats.stone);
      dome.position.set(1.62, 0.82, -1.55);
      const domeBand = new THREE.Mesh(new THREE.CylinderGeometry(0.79, 0.79, 0.16, 9), mats.darkRock);
      domeBand.position.set(1.62, 0.82, -1.55);
      domeBand.rotation.z = 0.28;
      root.add(creek, cliffBack, cliffCap, fall, crest, splash, dome, domeBand);
      for (const [px, pz] of [[-1.02, -0.52], [0.98, -0.7]]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.72, 5), mats.bark);
        post.position.set(px, 0.26, pz);
        root.add(post);
      }
      break;
    }

    case 'ch2-boss': {
      // Ripper Roo: stone-rimmed lagoon pool, wooden rafts, & crisp TNT crates!
      const poolRim = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.9, 0.12, 12), mats.stoneDark);
      poolRim.position.set(0, -0.12, -0.35);
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.62, 0.1, 12), mats.water);
      pool.position.set(0, -0.06, -0.35);
      root.add(poolRim, pool);
      for (const [dx, dz] of [[-1.05, -0.35], [1.05, -0.45]] as Array<[number, number]>) {
        const raft = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.62), mats.woodWall);
        raft.position.set(dx, -0.02, dz);
        const tnt = createMiniCrate(0xd91c1c, 0xffe033, 0.42, mats.tnt);
        tnt.position.set(dx, 0.04, dz);
        tnt.rotation.y = dx < 0 ? 0.22 : -0.18;
        root.add(raft, tnt);
      }
      break;
    }

    case 'ch3-level': {
      const lavaBed = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 2.7), mats.darkRock);
      lavaBed.position.set(0, -0.08, -1.1);
      const lavaFlow = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 2.55), mats.lava);
      lavaFlow.position.set(0, -0.02, -1.1);
      root.add(lavaBed, lavaFlow);
      for (const [ox, oz, h] of [[-1.05, -0.4, 1.38], [1.08, -0.52, 1.65], [-0.88, -1.35, 1.95], [0.95, -1.4, 1.78]]) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.28, h, 5), mats.darkRock);
        spike.position.set(ox, h * 0.44 - 0.08, oz);
        spike.rotation.z = ox > 0 ? -0.18 : 0.18;
        root.add(spike);
      }
      break;
    }

    case 'ch3-boss': {
      const volGeo = new THREE.CylinderGeometry(0.64, 1.58, 2.45, 9, 3);
      {
        const vp = volGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < vp.count; i++) {
          if (vp.getY(i) < 1.0) {
            vp.setX(i, vp.getX(i) + (rng() - 0.5) * 0.22);
            vp.setZ(i, vp.getZ(i) + (rng() - 0.5) * 0.22);
          }
        }
        volGeo.computeVertexNormals();
      }
      const volcano = new THREE.Mesh(volGeo, mats.darkRock);
      volcano.position.set(0, 0.98, -1.9);
      const lava = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.14, 8), mats.lava);
      lava.position.set(0, 2.18, -1.9);
      const drip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.0, 0.16), mats.lava);
      drip.position.set(0.16, 1.62, -1.14);
      drip.rotation.x = -0.34;
      const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), mats.darkRock);
      boulder.position.set(-1.08, 0.3, -0.48);
      const tnt = createMiniCrate(0xd91c1c, 0xffe033, 0.4, mats.tnt);
      tnt.position.set(1.06, 0.0, -0.45);
      root.add(volcano, lava, drip, boulder, tnt);
      for (const rx of [-0.28, 0.28]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 1.35), mats.steel);
        rail.position.set(rx, 0.02, -0.92);
        root.add(rail);
      }
      break;
    }

    case 'ch4-level': {
      const pipeL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.1, 6), mats.steel);
      pipeL.position.set(-1.18, 0.9, -0.82);
      const pipeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.5, 6), mats.steel);
      pipeTop.position.set(0, 1.9, -0.82);
      pipeTop.rotation.z = Math.PI / 2;
      const pipeR = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.55, 6), mats.steel);
      pipeR.position.set(1.18, 1.12, -0.82);
      const gear = createToothedGear(mats.brass, 0.5);
      gear.position.set(-0.92, 1.3, -1.2);
      gear.userData.isGear = true;
      spinners.push(gear);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.06, 0.16), mats.hazard);
      stripe.position.set(0, 0.12, 0.56);
      root.add(pipeL, pipeTop, pipeR, gear, stripe);
      break;
    }

    case 'ch4-boss': {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.56, 1.38, 8), mats.brass);
      tank.position.set(-0.92, 0.6, -1.18);
      const tankCap = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), mats.steel);
      tankCap.position.set(-0.92, 1.26, -1.18);
      const tray = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.85), mats.steel);
      tray.position.set(1.0, 0.04, -0.75);
      const mkFlask = (x: number, z: number, mat: THREE.Material) => {
        const fg = new THREE.Group();
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 7, 6), mat);
        bulb.position.y = 0.22;
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.24, 6), mats.steel);
        neck.position.y = 0.48;
        const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.1, 6), mats.bark);
        cork.position.y = 0.62;
        fg.add(bulb, neck, cork);
        fg.position.set(x, 0.08, z);
        return fg;
      };
      root.add(tank, tankCap, tray, mkFlask(0.82, -0.6, mats.toxic), mkFlask(1.2, -0.9, mats.purpleGlow));
      break;
    }

    case 'toxic-level': {
      const slimeRim = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.8, 0.1, 12), mats.darkRock);
      slimeRim.position.set(0, -0.1, -0.6);
      const slime = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.56, 0.1, 12), mats.toxic);
      slime.position.set(0, -0.05, -0.6);
      const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 5), mats.toxic);
      bubble.position.set(-0.84, 0.0, 0.22);
      bubble.userData.isPulse = true;
      spinners.push(bubble);
      const drum1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.52, 7), mats.hazard);
      drum1.position.set(-1.05, 0.24, -0.45);
      const drum2 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.52, 7), mats.hazard);
      drum2.position.set(1.04, 0.2, -0.52);
      drum2.rotation.z = 1.28;
      const vat = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, 1.05, 8), mats.darkRock);
      vat.position.set(0, 0.44, -1.55);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.18, 8), mats.hazard);
      band.position.set(0, 0.6, -1.55);
      const goo = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.1, 8), mats.toxic);
      goo.position.set(0, 0.96, -1.55);
      root.add(slimeRim, slime, bubble, drum1, drum2, vat, band, goo);
      break;
    }

    case 'toxic-boss': {
      // Pinstripe Potoroo: velvet crimson pad, mahogany desk & golden art-deco arch backdrop!
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.54, 0.62), mats.woodWall);
      desk.position.set(0, 0.26, -1.16);
      const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.72), mats.gold);
      deskTop.position.set(0, 0.54, -1.16);
      const backdrop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.56, 0.18), mats.velvet);
      backdrop.position.set(0, 0.82, -1.36);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.16, 0.24), mats.gold);
      crown.position.set(0, 1.62, -1.36);
      root.add(desk, deskTop, backdrop, crown);
      for (const sx of [-1.18, 1.18]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.9, 6), mats.gold);
        col.position.set(sx, 0.9, -1.22);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.42), mats.velvet);
        cap.position.set(sx, 1.88, -1.22);
        root.add(col, cap);
      }
      break;
    }

    case 'ch5-level': {
      const keep = new THREE.Mesh(new THREE.BoxGeometry(1.58, 2.24, 1.38), mats.darkRock);
      keep.position.set(0, 1.06, -1.78);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.16, 1.48), mats.steel);
      trim.position.set(0, 2.15, -1.78);
      for (const mx of [-0.62, 0, 0.62]) {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.2), mats.steel);
        merlon.position.set(mx, 2.38, -1.16);
        root.add(merlon);
      }
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.96, 1.55, 6), mats.darkRock);
      spire.position.set(0, 2.94, -1.78);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.48, 0.1), new THREE.MeshBasicMaterial({ color: 0xffe042 }));
      win.position.set(0, 1.54, -1.08);
      const gate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.66, 0.12), new THREE.MeshBasicMaterial({ color: 0x120d1a }));
      gate.position.set(0, 0.35, -1.08);
      root.add(keep, trim, spire, win, gate);
      for (const sx of [-1.1, 1.1]) {
        const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.84, 6), mats.steel);
        brazier.position.set(sx, 0.38, -0.55);
        const flameGroup = new THREE.Group();
        flameGroup.position.set(sx, 0.88, -0.55);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 5), mats.flame);
        flame.position.y = 0.1;
        flameGroup.add(flame);
        flameGroup.userData.isFlame = true;
        root.add(brazier, flameGroup);
        spinners.push(flameGroup);
      }
      break;
    }

    case 'ch5-boss': {
      const blimpGroup = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8), mats.velvet);
      hull.scale.set(1.72, 0.78, 0.78);
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.18, 12), mats.gold);
      belt.rotation.z = Math.PI / 2;
      const gondola = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.32), mats.darkRock);
      gondola.position.set(0, -0.52, 0);
      const tailTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.08), mats.gold);
      tailTop.position.set(-0.88, 0.22, 0);
      const tailSide = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.62), mats.gold);
      tailSide.position.set(-0.88, 0, 0);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.28, 6), mats.gold);
      nose.rotation.z = -Math.PI / 2;
      nose.position.set(1.1, 0, 0);
      blimpGroup.add(hull, belt, gondola, tailTop, tailSide, nose);
      blimpGroup.position.set(0, 2.25, -1.48);
      blimpGroup.userData.isBlimp = true;
      blimpGroup.userData.baseY = 2.25;
      spinners.push(blimpGroup);
      root.add(blimpGroup);
      for (const sx of [-1.14, 1.14]) {
        const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 1.5, 6), mats.darkRock);
        pylon.position.set(sx, 0.68, -0.74);
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), mats.toxic);
        orb.position.set(sx, 1.54, -0.74);
        orb.userData.isBobSpin = true;
        orb.userData.baseY = 1.54;
        root.add(pylon, orb);
        spinners.push(orb);
      }
      break;
    }

    case 'stormy-ascent': {
      const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.25, 0.26), mats.darkRock);
      pillarL.position.set(-0.98, 1.05, -0.92);
      const pillarR = pillarL.clone();
      pillarR.position.x = 0.98;
      const beam = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.22, 0.26), mats.darkRock);
      beam.position.set(0, 2.15, -0.92);
      const bladePivot = new THREE.Group();
      bladePivot.position.set(0, 2.05, -0.92);
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.08), mats.steel);
      rod.position.y = -0.55;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.32, 0.08), mats.steel);
      blade.position.y = -1.12;
      bladePivot.add(rod, blade);
      bladePivot.userData.isPendulum = true;
      spinners.push(bladePivot);
      root.add(pillarL, pillarR, beam, bladePivot);
      break;
    }

    case 'road-to-nowhere': {
      for (const sx of [-0.82, 0.82]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.25, 5), mats.bark);
        post.position.set(sx, 0.58, -1.0);
        const rope = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.7), mats.rope);
        rope.position.set(sx, 0.96, -0.15);
        root.add(post, rope);
      }
      break;
    }

    case 'side-coconut-run': {
      // Frostbite Ridge: icy glacier shelf + crystalline spikes + snowdrift
      const iceMat = new THREE.MeshStandardMaterial({ color: 0x7be0ff, emissive: 0x166d94, emissiveIntensity: 0.25, roughness: 0.28 });
      const snowMat = new THREE.MeshStandardMaterial({ color: 0xf2fbff, roughness: 0.72 });
      const glacier = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.5, 0.12, 8), snowMat);
      glacier.position.set(0, -0.04, -0.55);
      const peak1 = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.65, 5), iceMat);
      peak1.position.set(-0.68, 0.78, -1.05);
      const peak2 = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.25, 5), iceMat);
      peak2.position.set(0.75, 0.58, -0.82);
      const drift = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.35, 0.6), snowMat);
      drift.position.set(0.2, 0.15, -0.45);
      root.add(glacier, peak1, peak2, drift);
      break;
    }

    case 'side-slime-lab': {
      // Skyway Citadel: sunlit marble cloud base + golden sky pillars + sunset arch ring
      const marbleMat = new THREE.MeshStandardMaterial({ color: 0xfff0d9, roughness: 0.58 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xffc44d, emissive: 0x804f08, emissiveIntensity: 0.25, roughness: 0.35 });
      const cloudBase = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.48, 0.12, 12), marbleMat);
      cloudBase.position.set(0, -0.04, -0.6);
      const colL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.35, 8), marbleMat);
      colL.position.set(-0.62, 0.62, -1.1);
      const colR = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.35, 8), marbleMat);
      colR.position.set(0.62, 0.62, -1.1);
      const archRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.12, 6, 12, Math.PI), goldMat);
      archRing.position.set(0, 1.25, -1.1);
      root.add(cloudBase, colL, colR, archRing);
      break;
    }

    case 'side-shadow-keep': {
      // Crystal Cavern: deep obsidian base + glowing magenta & cyan crystal clusters
      const cyanMat = new THREE.MeshStandardMaterial({ color: 0x45f2ff, emissive: 0x1180a8, emissiveIntensity: 0.55, roughness: 0.25 });
      const magMat = new THREE.MeshStandardMaterial({ color: 0xff49d8, emissive: 0x9c1284, emissiveIntensity: 0.55, roughness: 0.25 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 1.15), mats.darkRock);
      base.position.set(0, 0.42, -1.35);
      const shardC = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.85, 5), cyanMat);
      shardC.position.set(-0.22, 1.42, -1.35);
      shardC.rotation.z = 0.16;
      const shardM = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.45, 5), magMat);
      shardM.position.set(0.48, 1.12, -1.15);
      shardM.rotation.z = -0.24;
      const shardS = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 5), cyanMat);
      shardS.position.set(-0.78, 0.62, -0.78);
      root.add(base, shardC, shardM, shardS);
      break;
    }

    default:
      if (rng() > 0.5) {
        const p = createLowPolyPalm(mats.bark, mats.frond, rng, 0.72);
        p.position.set(-1.1, 0, -0.7);
        root.add(p);
      }
  }

  return { padMesh, root, gemMesh };
}

export const IslandWorldMap: React.FC<IslandWorldMapProps> = ({
  stages,
  progress,
  selectedIndex,
  onSelectIndex,
  onLaunchStage,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const selectedIndexRef = useRef(selectedIndex);
  selectedIndexRef.current = selectedIndex;
  const onSelectIndexRef = useRef(onSelectIndex);
  onSelectIndexRef.current = onSelectIndex;
  const onLaunchStageRef = useRef(onLaunchStage);
  onLaunchStageRef.current = onLaunchStage;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const perfProfile = getActivePerfProfile('auto');
    const isLeanMobile = isSoftwareGl || perfProfile.tier !== 'high';
    const width = Math.max(container.clientWidth, 480);
    const height = Math.max(container.clientHeight, 270);

    const renderer = createSafeWebGLRenderer({
      antialias: !isSoftwareGl && perfProfile.worldMapAntialias,
      alpha: false,
      powerPreference: isLeanMobile ? 'default' : 'high-performance',
    });
    if (!renderer) return;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, perfProfile.worldMapDpr),
    );
    renderer.setSize(width, height, false);
    renderer.domElement.className = 'w-full h-full block';
    renderer.domElement.style.imageRendering = isLeanMobile ? 'pixelated' : 'auto';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    // Classic moody PS1 Crash 1 sky & hazy periwinkle-slate horizon
    scene.background = new THREE.Color(0x8899cc);
    scene.fog = new THREE.Fog(0x6e85b8, 22, 72);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.2, 160);

    // Warm golden island sunlight from front-right + cool lavender ambient fill
    const hemi = new THREE.HemisphereLight(0xbec8eb, 0x3b2a1c, 1.32);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffdba8, 2.05);
    sun.position.set(16, 22, 18);
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0x7c93d4, 0.68);
    rim.position.set(-18, 10, -14);
    scene.add(rim);

    const texturesToDispose: THREE.Texture[] = [];
    const rng = makeRng(19960909);

    // Calm muted slate-blue PS1 ocean (subtle soft horizontal swell instead of noisy squares!)
    const oceanTex = makePixelTex(
      128,
      (ctx, s) => {
        ctx.fillStyle = '#365b7a';
        ctx.fillRect(0, 0, s, s);
        for (let y = 0; y < s; y += 2) {
          const band = Math.sin(y * 0.22) * 0.5 + Math.cos(y * 0.09) * 0.5;
          ctx.fillStyle = band > 0.35 ? '#3d6688' : band < -0.35 ? '#2f506c' : '#365b7a';
          ctx.fillRect(0, y, s, 2);
        }
        ctx.fillStyle = 'rgba(130,170,210,0.08)';
        for (let i = 0; i < 42; i++) {
          ctx.fillRect(Math.floor(rng() * s), Math.floor(rng() * s), 12 + Math.floor(rng() * 14), 1);
        }
      },
      10,
      10,
      false,
    );

    // Warm PS1 periwinkle-lavender sky band dome texture
    const skyTex = makePixelTex(
      128,
      (ctx, s) => {
        const grad = ctx.createLinearGradient(0, 0, 0, s);
        grad.addColorStop(0.0, '#7888bf');
        grad.addColorStop(0.28, '#a3aedb');
        grad.addColorStop(0.48, '#8a98c9');
        grad.addColorStop(0.55, '#5f7aa8');
        grad.addColorStop(1.0, '#365b7a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, s, s);
        // Wispy low-poly horizontal PS1 sky clouds right across the visible upper horizon band
        ctx.fillStyle = 'rgba(235,240,255,0.46)';
        for (let i = 0; i < 22; i++) {
          const cx = rng() * s;
          const cy = 36 + rng() * 20;
          ctx.fillRect(cx, cy, 12 + rng() * 18, 3 + rng() * 4);
        }
      },
      1,
      1,
      false,
    );

    // Warm shaded golden beach sand
    const sandTex = makePixelTex(
      64,
      (ctx, s) => {
        ctx.fillStyle = '#cfa76b';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 180; i++) {
          ctx.fillStyle = i % 3 === 0 ? '#dec089' : i % 2 === 0 ? '#b88c52' : '#9c713c';
          ctx.fillRect(Math.floor(rng() * s), Math.floor(rng() * s), 2, 2);
        }
      },
      4,
      4,
    );

    // Iconic smooth warm earthy brown vertical rock texture matching the PS1 mountain mass!
    const rockTex = makePixelTex(
      64,
      (ctx, s) => {
        const grad = ctx.createLinearGradient(0, 0, 0, s);
        grad.addColorStop(0.0, '#7a593d');
        grad.addColorStop(0.5, '#664830');
        grad.addColorStop(1.0, '#47301e');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 95; i++) {
          const rx = Math.floor(rng() * s);
          const ry = Math.floor(rng() * s);
          const rw = 2 + Math.floor(rng() * 4);
          const rh = 10 + Math.floor(rng() * 20);
          ctx.fillStyle = i % 4 === 0 ? 'rgba(155,115,75,0.22)' : 'rgba(42,26,15,0.28)';
          ctx.fillRect(rx, ry, rw, rh);
        }
      },
      2,
      2,
      false,
    );

    const mossTex = makePixelTex(
      32,
      (ctx, s) => {
        ctx.fillStyle = '#335c20';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 55; i++) {
          ctx.fillStyle = i % 3 === 0 ? '#4d7a2d' : '#234214';
          ctx.fillRect(Math.floor(rng() * s), Math.floor(rng() * s), 3, 3);
        }
      },
      2,
      2,
    );
    const stoneTex = makePixelTex(
      64,
      (ctx, s) => {
        ctx.fillStyle = '#5f634e';
        ctx.fillRect(0, 0, s, s);
        for (let row = 0; row < 4; row++) {
          const y = row * 16;
          const off = (row % 2) * 16;
          for (let col = -1; col < 3; col++) {
            const x = col * 32 + off;
            ctx.fillStyle = row % 2 === 0 ? '#6e735a' : '#535743';
            ctx.fillRect(x + 2, y + 2, 28, 12);
            ctx.fillStyle = '#2d2f22';
            ctx.fillRect(x, y, 32, 2);
            ctx.fillRect(x, y, 2, 16);
          }
        }
      },
      2,
      2,
    );
    const hazardTex = makePixelTex(32, (ctx, s) => {
      ctx.fillStyle = '#e6b81c';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#1c1c1c';
      for (let i = -s; i < s * 2; i += 10) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 5, 0);
        ctx.lineTo(i - s + 5, s);
        ctx.lineTo(i - s, s);
        ctx.closePath();
        ctx.fill();
      }
    });
    const tntTex = makePixelTex(32, (ctx, s) => {
      ctx.fillStyle = '#c41a1a';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#750c0c';
      ctx.fillRect(0, 0, s, 4);
      ctx.fillRect(0, s - 4, s, 4);
      ctx.fillRect(0, 0, 4, s);
      ctx.fillRect(s - 4, 0, 4, s);
      ctx.fillStyle = '#ffe033';
      ctx.fillRect(2, 9, s - 4, 14);
      ctx.fillStyle = '#1f1200';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TNT', s / 2, s / 2 + 1);
    });
    const qCrateTex = makePixelTex(32, (ctx, s) => {
      ctx.fillStyle = '#d4881c';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#6e3206';
      ctx.fillRect(0, 0, s, 4);
      ctx.fillRect(0, s - 4, s, 4);
      ctx.fillRect(0, 0, 4, s);
      ctx.fillRect(s - 4, 0, 4, s);
      ctx.fillStyle = '#fff5bd';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', s / 2, s / 2 + 1);
    });
    const crateWoodTex = makePixelTex(32, (ctx, s) => {
      ctx.fillStyle = '#ad621b';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#5e2c07';
      ctx.fillRect(0, 0, s, 4);
      ctx.fillRect(0, s - 4, s, 4);
      ctx.fillRect(0, 0, 4, s);
      ctx.fillRect(s - 4, 0, 4, s);
      ctx.fillRect(0, 14, s, 3);
      ctx.strokeStyle = '#5e2c07';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(4, 4);
      ctx.lineTo(s - 4, s - 4);
      ctx.stroke();
    });
    texturesToDispose.push(oceanTex, skyTex, sandTex, rockTex, mossTex, stoneTex, hazardTex, tntTex, qCrateTex, crateWoodTex);

    const mats: IslandMaterials = {
      sand: new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.94 }),
      rock: new THREE.MeshStandardMaterial({ map: rockTex, roughness: 0.92, flatShading: true }),
      rockDark: new THREE.MeshStandardMaterial({ color: 0x523926, roughness: 0.95, flatShading: true }),
      moss: new THREE.MeshStandardMaterial({ map: mossTex, roughness: 0.9, flatShading: true }),
      pinkFern: new THREE.MeshStandardMaterial({ color: 0xd13b7a, roughness: 0.78, flatShading: true }),
      stone: new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.92, flatShading: true }),
      stoneDark: new THREE.MeshStandardMaterial({ color: 0x454e52, roughness: 0.9, flatShading: true }),
      bark: new THREE.MeshStandardMaterial({ color: 0x6b401e, roughness: 0.95, flatShading: true }),
      woodWall: new THREE.MeshStandardMaterial({ color: 0x7d3f18, roughness: 0.92, flatShading: true }),
      rope: new THREE.MeshStandardMaterial({ color: 0xb88b42, roughness: 0.9 }),
      frond: new THREE.MeshStandardMaterial({ color: 0x2f6b20, roughness: 0.85, flatShading: true }),
      darkRock: new THREE.MeshStandardMaterial({ color: 0x3b3342, roughness: 0.94, flatShading: true }),
      steel: new THREE.MeshStandardMaterial({ color: 0x6a7680, roughness: 0.58, metalness: 0.3, flatShading: true }),
      brass: new THREE.MeshStandardMaterial({ color: 0xb88c2c, roughness: 0.48, metalness: 0.38, flatShading: true }),
      hazard: new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.82 }),
      tnt: new THREE.MeshStandardMaterial({ map: tntTex, roughness: 0.74 }),
      qCrate: new THREE.MeshStandardMaterial({ map: qCrateTex, roughness: 0.78 }),
      crateWood: new THREE.MeshStandardMaterial({ map: crateWoodTex, roughness: 0.85 }),
      lava: new THREE.MeshBasicMaterial({ color: 0xff5a14 }),
      toxic: new THREE.MeshBasicMaterial({ color: 0x5ee034 }),
      water: new THREE.MeshBasicMaterial({ color: 0x2884a3 }),
      foamWhite: new THREE.MeshBasicMaterial({ color: 0xdcf0fa, transparent: true, opacity: 0.78 }),
      velvet: new THREE.MeshStandardMaterial({ color: 0x8f1b28, roughness: 0.82, flatShading: true }),
      gold: new THREE.MeshStandardMaterial({ color: 0xe6b225, roughness: 0.45, metalness: 0.32 }),
      purpleGlow: new THREE.MeshBasicMaterial({ color: 0xb942ff }),
      flame: new THREE.MeshBasicMaterial({ color: 0xffaa22 }),
    };

    // Soft periwinkle-lavender atmospheric sky sphere surrounding horizon
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(78, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
    );
    scene.add(skyDome);

    // 1. Calm muted slate-blue PS1 ocean
    const oceanMat = new THREE.MeshStandardMaterial({ map: oceanTex, roughness: 0.55, metalness: 0.04 });
    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), oceanMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.18;
    scene.add(ocean);

    // 2. Organically scalloped golden beach coastline with warm wet-sand edge
    const beachGeo = new THREE.CylinderGeometry(8.95, 9.75, 0.52, 48);
    {
      const pos = beachGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vz = pos.getZ(i);
        const a = Math.atan2(vx, vz);
        const scallop = 1 + 0.08 * Math.sin(a * 3 + 0.4) + 0.06 * Math.cos(a * 5 - 0.8);
        pos.setX(i, vx * scallop * 1.05);
        pos.setZ(i, vz * scallop * 0.94);
      }
      beachGeo.computeVertexNormals();
    }
    const beach = new THREE.Mesh(beachGeo, mats.sand);
    beach.position.y = -0.02;
    scene.add(beach);

    // Soft translucent shallow water foam ring hugging the scalloped sand edge
    const foamGeo = new THREE.RingGeometry(8.85, 9.95, 48);
    {
      const pos = foamGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const a = Math.atan2(vx, -vy);
        const scallop = 1 + 0.08 * Math.sin(a * 3 + 0.4) + 0.06 * Math.cos(a * 5 - 0.8);
        pos.setX(i, vx * scallop * 1.05);
        pos.setY(i, vy * scallop * 0.94);
      }
    }
    const foamMat = new THREE.MeshBasicMaterial({ color: 0xcbe2ed, transparent: true, opacity: 0.48 });
    const foam = new THREE.Mesh(foamGeo, foamMat);
    foam.rotation.x = -Math.PI / 2;
    foam.position.y = -0.14;
    scene.add(foam);

    // 3. Iconic warm earthy-brown craggy multi-spire N. Sanity mountain mass (13 overlapping ridges!)
    const addSpire = (x: number, y: number, z: number, rTop: number, rBot: number, h: number, segs: number, mat: THREE.Material) => {
      const geo = new THREE.CylinderGeometry(rTop, rBot, h, segs, 3);
      const pos = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const py = pos.getY(i);
        if (py < h * 0.48) {
          pos.setX(i, pos.getX(i) + (rng() - 0.5) * 0.42);
          pos.setZ(i, pos.getZ(i) + (rng() - 0.5) * 0.42);
        }
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.rotation.y = rng() * Math.PI * 2;
      scene.add(mesh);
    };

    // Main tall flat-ish rugged central spire cluster matching reference photo silhouette!
    addSpire(-0.55, 4.45, -0.45, 0.42, 3.65, 9.2, 8, mats.rock);
    addSpire(-1.45, 3.4, 0.15, 0.38, 2.45, 7.0, 7, mats.rock);
    addSpire(-2.35, 2.55, -0.35, 0.3, 2.0, 5.4, 7, mats.rockDark);
    addSpire(0.45, 3.25, -0.75, 0.34, 2.4, 6.8, 7, mats.rock);
    addSpire(1.45, 2.6, -0.2, 0.35, 2.25, 5.6, 7, mats.rock);
    addSpire(2.3, 1.95, -0.85, 0.32, 1.9, 4.2, 7, mats.rockDark);
    addSpire(-0.2, 2.6, 1.35, 0.38, 2.2, 5.3, 7, mats.rock);
    addSpire(-1.25, 2.1, 1.65, 0.28, 1.85, 4.4, 6, mats.rockDark);
    addSpire(1.05, 1.85, 1.55, 0.3, 1.85, 3.9, 6, mats.rock);
    addSpire(0.15, 2.85, -2.1, 0.42, 2.5, 6.0, 7, mats.rockDark);
    addSpire(-1.85, 2.2, -1.85, 0.34, 2.1, 4.7, 7, mats.rock);
    addSpire(1.85, 2.0, -2.0, 0.32, 2.0, 4.3, 7, mats.rock);
    addSpire(-3.1, 1.45, 0.4, 0.32, 1.65, 3.2, 6, mats.rockDark);

    // Low lush grass apron tucked snugly around the base of the mountain mass
    const baseApron = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 5.8, 0.55, 18), mats.moss);
    baseApron.scale.set(1.06, 1, 0.94);
    baseApron.position.y = 0.22;
    scene.add(baseApron);

    // Dense dark-green low-poly palms anchored clearly onto outer ridges & beach edges
    for (const [px, py, pz, sc] of [
      [-1.95, 4.85, 0.35, 0.72],
      [0.25, 4.45, 0.95, 0.78],
      [-0.85, 2.25, 2.85, 0.85],
      [1.35, 3.2, 1.35, 0.76],
      [-2.85, 1.35, 2.45, 0.88],
      [2.65, 1.45, 2.35, 0.9],
      [3.95, 0.35, 1.55, 0.92],
      [-4.15, 0.32, 1.65, 0.88],
      [-2.95, 0.35, -3.15, 0.92],
      [2.75, 0.35, -3.15, 0.9],
      [4.55, 0.32, -0.45, 0.84],
      [-4.55, 0.32, -0.55, 0.84],
      [0.85, 3.9, -1.6, 0.74],
      [-1.25, 3.7, -1.75, 0.74],
    ] as Array<[number, number, number, number]>) {
      const palm = createLowPolyPalm(mats.bark, mats.frond, rng, sc);
      palm.position.set(px, py, pz);
      scene.add(palm);
    }

    // Iconic bright pink/magenta PS1 tropical ferns & clinging moss tufts around the rock base!
    for (const [fx, fy, fz, sc] of [
      [-1.4, 0.22, 4.4, 0.88],
      [0.95, 0.22, 4.55, 0.78],
      [2.85, 0.22, 3.85, 0.85],
      [-3.15, 0.22, 3.4, 0.9],
      [-2.2, 1.95, 2.15, 0.65],
      [1.6, 2.45, 1.9, 0.62],
      [0.5, 3.65, 1.25, 0.58],
      [3.5, 0.22, -2.5, 0.82],
      [-3.6, 0.22, -2.4, 0.84],
      [0.2, 0.22, -4.65, 0.85],
    ] as Array<[number, number, number, number]>) {
      const fern = createPinkFern(mats.pinkFern, sc);
      fern.position.set(fx, fy, fz);
      scene.add(fern);
    }

    for (const [mx, my, mz, sc] of [
      [-1.5, 3.9, 0.9, 0.85],
      [0.3, 3.4, 1.55, 0.92],
      [1.8, 2.7, 0.8, 0.88],
      [-0.7, 4.9, 0.6, 0.78],
      [-2.6, 2.8, -0.8, 0.86],
      [2.3, 2.5, -1.2, 0.84],
    ] as Array<[number, number, number, number]>) {
      const tuft = createMossTuft(mats.moss, sc);
      tuft.position.set(mx, my, mz);
      scene.add(tuft);
    }

    // Distant rocky tropical sea islets matching the reference photo silhouettes
    for (const [ix, iz, r, h] of [
      [-12.2, 4.2, 1.55, 1.85],
      [-11.2, -7.2, 1.7, 2.4],
      [12.4, 3.4, 1.5, 1.9],
      [11.4, -7.8, 1.8, 2.6],
    ] as Array<[number, number, number, number]>) {
      const islet = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mats.rockDark);
      islet.position.set(ix, h * 0.28 - 0.24, iz);
      islet.rotation.y = rng() * Math.PI * 2;
      scene.add(islet);
      const p = createLowPolyPalm(mats.bark, mats.frond, rng, 0.78);
      p.position.set(ix, h * 0.42, iz);
      scene.add(p);
    }

    // 4. Unique level nodes + sleek PS1 orange/cream ribbon path
    const layouts = computeNodeLayouts(stages);
    const total = Math.max(1, stages.length);
    const nodeMeshes: THREE.Mesh[] = [];
    const gemMeshes: THREE.Mesh[] = [];
    const spinners: THREE.Object3D[] = [];
    const pathSegs: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; index: number }> = [];

    for (let i = 0; i < total; i++) {
      const built = buildUniqueStageNode(stages[i], progress[stages[i].id], layouts[i], mats, rng, spinners);
      built.padMesh.userData = { nodeIndex: i };
      scene.add(built.root);
      nodeMeshes.push(built.padMesh);
      if (built.gemMesh) gemMeshes.push(built.gemMesh);

      const p0 = layouts[i];
      const p1 = layouts[(i + 1) % total];
      const segs = 4;
      for (let s = 0; s < segs; s++) {
        const t0 = (s + 0.08) / segs;
        const t1 = (s + 0.92) / segs;
        const tm = (t0 + t1) * 0.5;
        const lerpPt = (t: number) => ({
          x: THREE.MathUtils.lerp(p0.x, p1.x, t),
          y: THREE.MathUtils.lerp(p0.y, p1.y, t) + Math.sin(t * Math.PI) * 0.06,
          z: THREE.MathUtils.lerp(p0.z, p1.z, t),
        });
        const aPt = lerpPt(t0);
        const bPt = lerpPt(t1);
        const mPt = lerpPt(tm);
        const segLen = Math.hypot(bPt.x - aPt.x, bPt.z - aPt.z);
        const segMat = new THREE.MeshBasicMaterial({
          color: s % 2 === 0 ? 0xff8a14 : 0xf2e4c9,
          transparent: true,
          opacity: 0.78,
        });
        const seg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, segLen), segMat);
        seg.position.set(mPt.x, mPt.y + 0.05, mPt.z);
        seg.rotation.y = Math.atan2(bPt.x - aPt.x, bPt.z - aPt.z);
        seg.rotation.x = -Math.atan2(bPt.y - aPt.y, Math.max(0.05, segLen));
        scene.add(seg);
        pathSegs.push({ mesh: seg, mat: segMat, index: i });
      }
    }

    // Subtle pulsing selection halo ring under active node
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xffd642,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.92, 18), haloMat);
    halo.rotation.x = -Math.PI / 2;
    scene.add(halo);

    // 5. Real 3D Crash Bandicoot avatar with forward walk, Pinstripe head-cover -> spin -> faint sequence!
    const crashAnchor = new THREE.Group();
    const startNode = layouts[Math.min(selectedIndexRef.current, total - 1)];
    crashAnchor.position.set(startNode.x, startNode.y + 0.14, startNode.z);
    scene.add(crashAnchor);

    const crashBodyPivot = new THREE.Group();
    crashAnchor.add(crashBodyPivot);

    const fallbackCrash = createFallbackCrash();
    fallbackCrash.scale.setScalar(0.84);
    crashBodyPivot.add(fallbackCrash);

    const dizzyStars = createDizzyStars();
    dizzyStars.visible = false;
    crashAnchor.add(dizzyStars);

    let glbRig: CrashGlbRig | null = null;
    let alive = true;
    loadCrashGlbRig(
      (rig) => {
        if (!alive) {
          rig.disposed = true;
          return;
        }
        glbRig = rig;
        rig.wrapper.scale.setScalar(0.88);
        crashBodyPivot.remove(fallbackCrash);
        crashBodyPivot.add(rig.wrapper);
      },
      () => {},
    );

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const handlePointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(nodeMeshes, false);
      if (hits.length > 0) {
        const hitIdx = hits[0].object.userData?.nodeIndex as number | undefined;
        if (typeof hitIdx === 'number') {
          if (hitIdx === selectedIndexRef.current) onLaunchStageRef.current(hitIdx);
          else onSelectIndexRef.current(hitIdx);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    const onResize = () => {
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', onResize);

    const curPos = new THREE.Vector3(startNode.x, startNode.y, startNode.z);
    let curAngle = startNode.angle;
    let crashAngle = startNode.angle;
    let crashRx = BASE_RX * (STAGE_SPOT_TUNING[stages[Math.min(selectedIndexRef.current, total - 1)]?.id]?.rScale ?? 1.0);
    let crashRz = BASE_RZ * (STAGE_SPOT_TUNING[stages[Math.min(selectedIndexRef.current, total - 1)]?.id]?.rScale ?? 1.0);
    let walkPhase = 0;
    let idleElapsed = 0;
    let lastTargetIdx = Math.min(total - 1, Math.max(0, selectedIndexRef.current));
    let elapsed = 0;
    let lastTime = performance.now();
    let rafId = 0;
    let swTimeoutId = 0;

    const renderFrame = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;
      elapsed += dt;

      const targetIdx = Math.min(total - 1, Math.max(0, selectedIndexRef.current));
      const tgt = layouts[targetIdx];
      const tgtStage = stages[targetIdx];
      const tgtTune = STAGE_SPOT_TUNING[tgtStage?.id] ?? { angleJitter: 0, rScale: 1.0, yOff: 0.04 };
      const tgtRx = BASE_RX * tgtTune.rScale;
      const tgtRz = BASE_RZ * tgtTune.rScale;

      if (targetIdx !== lastTargetIdx) {
        lastTargetIdx = targetIdx;
        idleElapsed = 0;
      }

      let camDiff = tgt.angle - curAngle;
      while (camDiff > Math.PI) camDiff -= Math.PI * 2;
      while (camDiff < -Math.PI) camDiff += Math.PI * 2;
      curAngle += camDiff * (1 - Math.exp(-7.2 * dt));

      // Travel along the curved outer sandy beach arc so Crash NEVER cuts through the mountain!
      let aDiff = tgt.angle - crashAngle;
      while (aDiff > Math.PI) aDiff -= Math.PI * 2;
      while (aDiff < -Math.PI) aDiff += Math.PI * 2;
      const prevX = curPos.x;
      const prevZ = curPos.z;
      const moving = Math.abs(aDiff) > 0.025 || Math.hypot(tgt.x - curPos.x, tgt.z - curPos.z) > 0.14;

      if (moving) {
        const angSpeed = 1.65;
        const step = Math.min(Math.abs(aDiff), angSpeed * dt);
        if (Math.abs(aDiff) > 0.001) {
          crashAngle += Math.sign(aDiff) * step;
        }
        const rk = 1 - Math.exp(-8.5 * dt);
        crashRx += (tgtRx - crashRx) * rk;
        crashRz += (tgtRz - crashRz) * rk;
        curPos.x = Math.sin(crashAngle) * crashRx;
        curPos.z = Math.cos(crashAngle) * crashRz;
        curPos.y += (tgt.y - curPos.y) * rk;
        walkPhase += dt * 15.5;
        idleElapsed = 0;
      } else {
        crashAngle = tgt.angle;
        crashRx = tgtRx;
        crashRz = tgtRz;
        curPos.set(tgt.x, tgt.y, tgt.z);
        idleElapsed += dt;
      }

      const travelDx = curPos.x - prevX;
      const travelDz = curPos.z - prevZ;

      // Compute Crash's skeletal animation state & root spin/fall behavior
      let animState: CrashAnimState = 'breathe';
      let expr: CrashExprKind = 'grin';
      let pivotSpinY = 0;
      let pivotTipX = 0;
      let pivotLiftY = 0;
      let showDizzy = false;

      if (moving) {
        animState = 'walk';
        expr = 'grin';
        if (Math.hypot(travelDx, travelDz) > 0.001) {
          crashAnchor.rotation.y = Math.atan2(travelDx, travelDz);
        }
      } else if (tgtStage?.id === 'toxic-boss') {
        // Pinstripe Potoroo idle sequence: duck & cover head -> wild spin -> fall flat & faint -> recover!
        crashAnchor.rotation.y = curAngle + Math.PI;
        const cycle = idleElapsed % 7.8;
        if (cycle < 2.2) {
          animState = 'map_head_cover';
          expr = 'scared';
        } else if (cycle < 3.4) {
          const u = (cycle - 2.2) / 1.2;
          animState = 'spin';
          expr = 'spin';
          pivotSpinY = u * Math.PI * 10;
          pivotLiftY = Math.sin(u * Math.PI) * 0.24;
        } else if (cycle < 4.05) {
          const u = (cycle - 3.4) / 0.65;
          const eased = 1 - Math.pow(1 - u, 3);
          const bounce = u > 0.65 ? Math.sin(((u - 0.65) / 0.35) * Math.PI) * 0.14 : 0;
          animState = 'map_faint';
          expr = 'shock';
          pivotTipX = -eased * (Math.PI / 2) + bounce;
          pivotLiftY = eased * 0.22;
          showDizzy = u > 0.5;
        } else if (cycle < 6.8) {
          animState = 'map_faint';
          expr = 'shock';
          pivotTipX = -Math.PI / 2;
          pivotLiftY = 0.22;
          showDizzy = true;
        } else {
          const u = (cycle - 6.8) / 1.0;
          const easeUp = 1 - Math.pow(1 - u, 2);
          animState = 'breathe';
          expr = 'scared';
          pivotTipX = -(1 - easeUp) * (Math.PI / 2);
          pivotLiftY = (1 - easeUp) * 0.22 + Math.sin(u * Math.PI) * 0.12;
        }
      } else {
        animState = 'breathe';
        expr = 'grin';
        crashAnchor.rotation.y = curAngle + Math.PI;
      }

      crashAnchor.position.set(curPos.x, curPos.y + 0.14, curPos.z);
      crashBodyPivot.position.y = pivotLiftY;
      crashBodyPivot.rotation.set(pivotTipX, pivotSpinY, 0);

      dizzyStars.visible = showDizzy;
      if (showDizzy) {
        dizzyStars.position.set(0, 0.92, -1.55);
        dizzyStars.rotation.y = elapsed * 4.8;
      }

      if (glbRig) {
        const pose = computeCrashGlbPose({
          state: animState,
          time: elapsed,
          walkPhase,
          swingFactor: moving ? 1 : 0,
          expr,
        });
        const mapDamp = moving ? 22 : animState === 'map_head_cover' ? 5.8 : animState === 'breathe' ? 8.5 : 14;
        applyCrashGlbPose(glbRig, pose, dt, mapDamp);
      } else if (moving) {
        // Fallback block-model bounce during walk before GLB finishes loading
        fallbackCrash.position.y = Math.abs(Math.sin(walkPhase)) * 0.12;
      } else {
        fallbackCrash.position.y = 0;
      }

      // Halo tracks active node
      halo.position.set(tgt.x, tgt.y + 0.15, tgt.z);
      const pulse = 1.0 + Math.sin(elapsed * 4.8) * 0.08;
      halo.scale.set(pulse, pulse, 1);
      haloMat.opacity = 0.65 + Math.sin(elapsed * 4.8) * 0.25;

      const prevIdx = (targetIdx + total - 1) % total;
      for (const seg of pathSegs) {
        const lit = seg.index === targetIdx || seg.index === prevIdx;
        seg.mat.opacity = lit ? 0.9 + Math.sin(elapsed * 6 + seg.index) * 0.1 : 0.42;
      }

      for (let i = 0; i < spinners.length; i++) {
        const obj = spinners[i];
        if (obj.userData.isPendulum) {
          obj.rotation.z = Math.sin(elapsed * 2.4) * 0.72;
        } else if (obj.userData.isGear) {
          obj.rotation.z = elapsed * 1.45;
        } else if (obj.userData.isBlimp) {
          const baseY = (obj.userData.baseY as number) ?? 2.25;
          obj.position.y = baseY + Math.sin(elapsed * 1.8) * 0.14;
          obj.rotation.y = Math.sin(elapsed * 0.75) * 0.18;
        } else if (obj.userData.isFlame) {
          const fl = 0.88 + Math.sin(elapsed * 15 + i * 2.3) * 0.16;
          obj.scale.set(1.0 + Math.cos(elapsed * 11 + i) * 0.08, fl, 1.0);
          obj.rotation.y = elapsed * 2.8 + i;
        } else if (obj.userData.isPulse) {
          const p = 0.92 + Math.sin(elapsed * 3.8 + i) * 0.12;
          obj.scale.set(p, p, p);
        } else if (obj.userData.isFlatRing) {
          const p = 0.96 + Math.sin(elapsed * 4.2 + i) * 0.08;
          obj.scale.set(p, p, 1);
          obj.rotation.z = elapsed * 1.8;
        } else if (obj.userData.isBobSpin) {
          obj.rotation.y = elapsed * 2.1 + i;
          if (typeof obj.userData.baseY === 'number') {
            obj.position.y = obj.userData.baseY + Math.sin(elapsed * 3.2 + i) * 0.08;
          }
        } else {
          obj.rotation.y = elapsed * 1.9 + i;
        }
      }

      for (let i = 0; i < gemMeshes.length; i++) {
        gemMeshes[i].rotation.y = elapsed * 2.2 + i;
        gemMeshes[i].position.y = 1.45 + Math.sin(elapsed * 3 + i) * 0.1;
      }

      oceanTex.offset.x = (elapsed * 0.014) % 1;
      oceanTex.offset.y = (elapsed * 0.008) % 1;
      const foamScale = 1.0 + Math.sin(elapsed * 1.6) * 0.018;
      foam.scale.set(foamScale, foamScale, 1);
      foamMat.opacity = 0.36 + Math.sin(elapsed * 1.6) * 0.14;

      // Dramatic classic low-angle PS1 horizon camera framing the island silhouette!
      const camDist = 20.8;
      camera.position.set(
        Math.sin(curAngle) * camDist,
        6.15,
        Math.cos(curAngle) * (camDist * 0.96),
      );
      camera.lookAt(Math.sin(curAngle) * 0.5, 2.75, Math.cos(curAngle) * 0.4);

      if (document.hidden) {
        swTimeoutId = window.setTimeout(() => {
          if (alive) rafId = requestAnimationFrame(renderFrame);
        }, 120);
        return;
      }

      renderer.render(scene, camera);
      if (isSoftwareGl || perfProfile.uiLogoFrameIntervalMs > 0) {
        const delay = isSoftwareGl ? 45 : Math.min(28, perfProfile.uiLogoFrameIntervalMs);
        swTimeoutId = window.setTimeout(() => {
          if (alive) rafId = requestAnimationFrame(renderFrame);
        }, delay);
      } else {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      alive = false;
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    renderFrame(performance.now());

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      if (swTimeoutId) window.clearTimeout(swTimeoutId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      if (glbRig) glbRig.disposed = true;
      for (const tex of texturesToDispose) tex.dispose();
      disposeWebGLRenderer(renderer);
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [stages, progress]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 w-full h-full cursor-pointer"
      aria-hidden="true"
    />
  );
};
