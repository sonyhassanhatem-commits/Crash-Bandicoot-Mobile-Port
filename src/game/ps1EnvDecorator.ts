import * as THREE from 'three';
import type { PlatformDef, StageDef, StageTheme } from './types';
import type { Ps1TextureSet } from './textures';
import { createPs1Material } from './ps1Shader';
import { getCreekRiverSurfaceY } from './rules';

/** Deterministic seeded PRNG so dense PS1 clutter stays identical across restarts. */
function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Intentionally crunchy, faceted low-poly PS1 geometry displacement.
 */
function crunchGeometry(geo: THREE.BufferGeometry, amt: number, rng: () => number): THREE.BufferGeometry {
  const nonIdx = geo.index ? geo.toNonIndexed() : geo;
  const pos = nonIdx.attributes.position as THREE.BufferAttribute;
  // Quantize shared vertex positions by rounded bucket so edges stay welded while looking chunky
  const offsets = new Map<string, [number, number, number]>();
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const key = `${Math.round(vx * 50)},${Math.round(vy * 50)},${Math.round(vz * 50)}`;
    let off = offsets.get(key);
    if (!off) {
      off = [(rng() - 0.5) * amt, (rng() - 0.5) * amt * 0.7, (rng() - 0.5) * amt];
      offsets.set(key, off);
    }
    pos.setXYZ(i, vx + off[0], vy + off[1], vz + off[2]);
  }
  nonIdx.computeVertexNormals();
  return nonIdx;
}

interface ThemePalette {
  cliffMap: THREE.CanvasTexture;
  cliffTint: number;
  stoneMap: THREE.CanvasTexture;
  stoneTint: number;
  grassTint: number;
  skirtColor: number;
  useFoliage: boolean;
  useMagenta: boolean;
  useStoneWheels: boolean;
  pitAccent: number;
  pitEmissive: number;
  pitEmissiveInt: number;
  chasmPillarCapTint: number;
  canopyWallColor: number;
}

function getThemePalette(theme: StageTheme, tex: Ps1TextureSet): ThemePalette {
  switch (theme) {
    case 'beach':
      return {
        cliffMap: tex.dirtCliff,
        cliffTint: 0xffffff,
        stoneMap: tex.stone,
        stoneTint: 0x9fa88e,
        grassTint: 0x86d941,
        skirtColor: 0xffffff,
        useFoliage: true,
        useMagenta: true,
        useStoneWheels: true,
        pitAccent: 0x5c3614,
        pitEmissive: 0x000000,
        pitEmissiveInt: 0,
        chasmPillarCapTint: 0x5cb82a,
        canopyWallColor: 0x163d12,
      };
    case 'ruins':
      return {
        cliffMap: tex.stone,
        cliffTint: 0x8c9984,
        stoneMap: tex.stone,
        stoneTint: 0x73856d,
        grassTint: 0x54a832,
        skirtColor: 0xd9f2c2,
        useFoliage: true,
        useMagenta: true,
        useStoneWheels: true,
        pitAccent: 0x2b3628,
        pitEmissive: 0x000000,
        pitEmissiveInt: 0,
        chasmPillarCapTint: 0x4ca32b,
        canopyWallColor: 0x102e1a,
      };
    case 'volcano':
      return {
        cliffMap: tex.obsidian,
        cliffTint: 0x593a32,
        stoneMap: tex.obsidian,
        stoneTint: 0x4a2926,
        grassTint: 0x6e351a,
        skirtColor: 0x4a2114,
        useFoliage: false,
        useMagenta: false,
        useStoneWheels: false,
        pitAccent: 0xff4c14,
        pitEmissive: 0xb82200,
        pitEmissiveInt: 0.72,
        chasmPillarCapTint: 0xd93814,
        canopyWallColor: 0x241016,
      };
    case 'machinery':
      return {
        cliffMap: tex.rustedWall,
        cliffTint: 0x998e82,
        stoneMap: tex.steel,
        stoneTint: 0x8a9299,
        grassTint: 0x594c38,
        skirtColor: 0x8c7758,
        useFoliage: false,
        useMagenta: false,
        useStoneWheels: true,
        pitAccent: 0xf2b705,
        pitEmissive: 0x523900,
        pitEmissiveInt: 0.3,
        chasmPillarCapTint: 0xd99b1e,
        canopyWallColor: 0x1d2326,
      };
    case 'toxic':
      return {
        cliffMap: tex.toxicWall,
        cliffTint: 0xa6baa8,
        stoneMap: tex.rustedWall,
        stoneTint: 0x58705e,
        grassTint: 0x2cb81f,
        skirtColor: 0x63db3b,
        useFoliage: false,
        useMagenta: false,
        useStoneWheels: true,
        pitAccent: 0x39ff14,
        pitEmissive: 0x1aa808,
        pitEmissiveInt: 0.75,
        chasmPillarCapTint: 0x45e625,
        canopyWallColor: 0x0d2113,
      };
    case 'castle':
      return {
        cliffMap: tex.obsidian,
        cliffTint: 0x625680,
        stoneMap: tex.stone,
        stoneTint: 0x7b759e,
        grassTint: 0x3b2d59,
        skirtColor: 0x4a3d6b,
        useFoliage: false,
        useMagenta: false,
        useStoneWheels: true,
        pitAccent: 0x8f4bd1,
        pitEmissive: 0x411273,
        pitEmissiveInt: 0.45,
        chasmPillarCapTint: 0x6e3ca8,
        canopyWallColor: 0x140f26,
      };
    case 'arctic':
      return {
        cliffMap: tex.icePlank,
        cliffTint: 0xdff6ff,
        stoneMap: tex.stone,
        stoneTint: 0x99cfe8,
        grassTint: 0xf0fbff,
        skirtColor: 0xd6f3ff,
        useFoliage: false,
        useMagenta: false,
        useStoneWheels: false,
        pitAccent: 0x49d4ff,
        pitEmissive: 0x1278a8,
        pitEmissiveInt: 0.48,
        chasmPillarCapTint: 0xe6f9ff,
        canopyWallColor: 0x163f59,
      };
    case 'sky':
      return {
        cliffMap: tex.stone,
        cliffTint: 0xf2d9b8,
        stoneMap: tex.stone,
        stoneTint: 0xfff0d9,
        grassTint: 0xf7c96a,
        skirtColor: 0xffe4ad,
        useFoliage: false,
        useMagenta: false,
        useStoneWheels: true,
        pitAccent: 0xffb347,
        pitEmissive: 0x8c4a08,
        pitEmissiveInt: 0.42,
        chasmPillarCapTint: 0xffcf70,
        canopyWallColor: 0x5c3452,
      };
    case 'crystal':
      return {
        cliffMap: tex.obsidian,
        cliffTint: 0x3b2d6b,
        stoneMap: tex.obsidian,
        stoneTint: 0x4c3a85,
        grassTint: 0x30d4e0,
        skirtColor: 0x6ef0ff,
        useFoliage: false,
        useMagenta: false,
        useStoneWheels: false,
        pitAccent: 0xff49d8,
        pitEmissive: 0x9e128a,
        pitEmissiveInt: 0.72,
        chasmPillarCapTint: 0x45f2ff,
        canopyWallColor: 0x110b29,
      };
  }
}

/**
 * Adds authentic Aztec relief pilasters, stone wheels, torches, bromeliads and battlements
 * framing each terrace of Sunset Vista's 2D marathon ascent (matching image_4b341adc.png & image_246fff6a.png).
 */
function decorateSunsetVistaEdges(
  def: StageDef,
  textures: Ps1TextureSet,
  mats: EnvMaterials,
  group: THREE.Group,
  rng: () => number,
): void {
  const sandstoneMat = createPs1Material({
    map: textures.stone,
    color: 0x7d8476,
    roughness: 0.92,
  });
  const trimMat = createPs1Material({
    map: textures.sunsetTrim,
    color: 0xbda38e,
    roughness: 0.86,
  });
  const mossMat = createPs1Material({
    map: textures.grass,
    color: 0x5ca82e,
    roughness: 0.9,
  });

  // Place sparse weathered temple ruins, carved stone wheels & clinging moss ONLY beside open solid terraces
  // (never inside ruin bay walls or behind fireHazard bridges so walls stay clean and flames pop clearly!)
  const hasFireNear = (x: number, w: number) =>
    def.hazards.some((h) => h.kind === 'fireHazard' && Math.abs(h.x - x) < w * 0.6 + (h.length ?? 4) * 0.5);
  const inRuinBay = (x: number) =>
    (x >= -8 && x <= 18) ||
    (x >= 40 && x <= 68) ||
    (x >= 108 && x <= 122) ||
    (x >= 182 && x <= 198) ||
    (x >= 248 && x <= 286) ||
    (x >= 323 && x <= 339) ||
    (x >= 402 && x <= 426);

  const solidPlats = def.platforms.filter(
    (p) =>
      p.kind !== 'moving' &&
      p.kind !== 'crumbling' &&
      !p.id.includes('oct') &&
      p.w >= 5.0 &&
      !inRuinBay(p.x) &&
      !hasFireNear(p.x, p.w),
  );
  const pilasterGeo = new THREE.BoxGeometry(1.15, 7.6, 1.0);
  const capGeo = new THREE.BoxGeometry(1.65, 0.52, 1.25);
  const mossCapGeo = new THREE.BoxGeometry(1.78, 0.24, 1.32);

  for (let i = 0; i < solidPlats.length; i++) {
    const p = solidPlats[i];
    if (i % 2 === 1) continue;
    const topY = p.y + p.h * 0.5;
    const backZ = p.z - p.d * 0.5 - 1.05;

    // Pair of low carved pilasters framing open terraces without blocking the upper sunset vista
    for (const sx of [-1, 1] as const) {
      const px = p.x + sx * Math.min(p.w * 0.42, 3.2);
      const pilaster = new THREE.Mesh(pilasterGeo, sandstoneMat);
      pilaster.position.set(px, topY + 2.4, backZ);
      group.add(pilaster);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.58, 1.08), trimMat);
      trim.position.set(px, topY + 5.55, backZ);
      group.add(trim);

      const cap = new THREE.Mesh(capGeo, sandstoneMat);
      cap.position.set(px, topY + 6.3, backZ);
      group.add(cap);

      const moss = new THREE.Mesh(mossCapGeo, mossMat);
      moss.position.set(px, topY + 6.62, backZ);
      group.add(moss);
    }

    // Occasional low carved Aztec wheel or moss fern beside the terrace back edge
    if (rng() > 0.45) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.1, 0.28, 10),
        mats.wheel,
      );
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(p.x, topY + 2.1, backZ + 0.25);
      group.add(wheel);
    }
    if (rng() > 0.35) {
      const fern = buildLowPolyFernCluster(mats, false, rng, 0.72 + rng() * 0.25);
      fern.position.set(p.x + (rng() - 0.5) * p.w * 0.4, topY + 0.02, p.z - p.d * 0.5 - 0.2);
      group.add(fern);
    }
  }
}

interface EnvMaterials {
  cliff: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  grassTop: THREE.MeshStandardMaterial;
  grassSkirt: THREE.MeshStandardMaterial;
  fern: THREE.MeshStandardMaterial;
  magenta: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  totem: THREE.MeshStandardMaterial;
  wheel: THREE.MeshStandardMaterial;
  darkVoid: THREE.MeshBasicMaterial;
  pitAccent: THREE.MeshStandardMaterial;
  pillarCap: THREE.MeshStandardMaterial;
  slime: THREE.MeshStandardMaterial;
  canopy: THREE.MeshStandardMaterial;
  woodPost: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  pitFade: THREE.MeshBasicMaterial;
  pitStoneWall: THREE.MeshStandardMaterial;
  pitPillarTop: THREE.MeshStandardMaterial;
  pitPillarSide: THREE.MeshStandardMaterial;
}

function overlapsAnyPlatformXZ(
  x: number,
  z: number,
  halfW: number,
  halfD: number,
  platforms: PlatformDef[],
  margin = 1.2,
): boolean {
  for (const p of platforms) {
    const ampX = p.kind === 'moving' && p.moveAxis === 'x' ? Math.abs(p.moveAmp ?? 0) : 0;
    const ampZ = p.kind === 'moving' && p.moveAxis === 'z' ? Math.abs(p.moveAmp ?? 0) : 0;
    const pHalfW = p.w * 0.5 + ampX + margin;
    const pHalfD = p.d * 0.5 + ampZ + margin;
    if (Math.abs(x - p.x) < halfW + pHalfW && Math.abs(z - p.z) < halfD + pHalfD) {
      return true;
    }
  }
  return false;
}

function makeEnvMaterials(theme: StageTheme, tex: Ps1TextureSet): EnvMaterials {
  const pal = getThemePalette(theme, tex);

  const cliffTex = pal.cliffMap.clone();
  cliffTex.needsUpdate = true;
  cliffTex.repeat.set(1, 2);

  const skirtMat = createPs1Material({
    map: tex.grassSkirt,
    color: pal.skirtColor,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  skirtMat.alphaTest = 0.42;

  const fernMat = createPs1Material({
    map: tex.fernLeaf,
    color: theme === 'beach' ? 0xd9ffd1 : 0xb3e0a8,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  fernMat.alphaTest = 0.42;

  const magMat = createPs1Material({
    map: tex.magentaPlant,
    color: 0xffffff,
    roughness: 0.75,
    side: THREE.DoubleSide,
  });
  magMat.alphaTest = 0.42;

  return {
    cliff: createPs1Material({ map: cliffTex, color: pal.cliffTint, roughness: 0.94 }),
    stone: createPs1Material({ map: pal.stoneMap, color: pal.stoneTint, roughness: 0.9 }),
    grassTop: createPs1Material({ map: tex.grass, color: pal.grassTint, roughness: 0.9 }),
    grassSkirt: skirtMat,
    fern: fernMat,
    magenta: magMat,
    bark: createPs1Material({
      map: tex.bark,
      color: theme === 'volcano' ? 0x3b221a : theme === 'arctic' ? 0xc7e8f5 : 0xd99b66,
      roughness: 0.92,
    }),
    totem: createPs1Material({
      map: tex.totem,
      color: theme === 'ruins' ? 0x99ab8f : theme === 'sky' ? 0xffe4b8 : 0xc7bfb0,
      roughness: 0.88,
    }),
    wheel: createPs1Material({
      map: tex.stoneWheel,
      color: theme === 'machinery' ? 0x9e9585 : theme === 'sky' ? 0xffcf6b : 0xffffff,
      roughness: 0.84,
    }),
    darkVoid: new THREE.MeshBasicMaterial({ color: 0x030304 }),
    pitAccent: createPs1Material({
      color: pal.pitAccent,
      emissive: pal.pitEmissive,
      emissiveIntensity: pal.pitEmissiveInt,
      roughness: 0.7,
    }),
    pillarCap: createPs1Material({
      map: pal.useFoliage ? tex.grass : pal.stoneMap,
      color: pal.chasmPillarCapTint,
      roughness: 0.85,
    }),
    slime: createPs1Material({
      map: tex.slime,
      color: 0xffffff,
      emissive: 0x1ee614,
      emissiveIntensity: 0.82,
      roughness: 0.28,
    }),
    canopy: createPs1Material({ color: pal.canopyWallColor, roughness: 0.96 }),
    woodPost: createPs1Material({ map: tex.darkWood, color: 0xa6653c, roughness: 0.9 }),
    iron: createPs1Material({ color: 0x3b4045, roughness: 0.62, metalness: 0.45 }),
    pitFade: new THREE.MeshBasicMaterial({ map: tex.pitFade, color: 0xffffff }),
    pitStoneWall: createPs1Material({ map: tex.pitStoneWall, color: 0xffffff, roughness: 0.95 }),
    pitPillarTop: createPs1Material({ map: tex.pitPillarTop, color: 0xffffff, roughness: 0.9 }),
    pitPillarSide: createPs1Material({ map: tex.pitPillarSide, color: 0xffffff, roughness: 0.93 }),
  };
}

/**
 * Low-poly curved palm tree with chunky diamond/folded flat-card fronds leaning toward the corridor.
 */
function buildLowPolyPalm(
  mats: EnvMaterials,
  rng: () => number,
  leanSign: number,
  scale: number,
): THREE.Group {
  const g = new THREE.Group();
  let cy = 0;
  let cx = 0;
  const segs = 4;
  for (let i = 0; i < segs; i++) {
    const h = 1.15 + rng() * 0.25;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24 - i * 0.032, 0.30 - i * 0.032, h, 5),
      mats.bark,
    );
    const tilt = leanSign * (0.14 + i * 0.075);
    seg.position.set(cx + Math.sin(tilt) * (h * 0.4), cy + h * 0.48, 0);
    seg.rotation.z = -tilt;
    seg.castShadow = true;
    g.add(seg);
    cx += Math.sin(tilt) * h * 0.86;
    cy += Math.cos(tilt) * h * 0.92;
  }
  const crown = new THREE.Group();
  crown.position.set(cx, cy - 0.1, 0);
  const frondCount = 6;
  for (let i = 0; i < frondCount; i++) {
    const ang = (i / frondCount) * Math.PI * 2 + rng() * 0.35;
    const leafW = 1.15 + rng() * 0.35;
    const leafL = 2.6 + rng() * 0.8;
    const cardGeo = new THREE.PlaneGeometry(leafW, leafL, 1, 2);
    // Gently droop the tip like classic PS1 folded palm cards
    const pos = cardGeo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) {
      const py = pos.getY(k);
      if (py > leafL * 0.2) pos.setZ(k, -0.58);
      else if (py > -0.1) pos.setZ(k, 0.18);
    }
    cardGeo.translate(0, leafL * 0.48, 0);
    cardGeo.computeVertexNormals();
    const leaf = new THREE.Mesh(cardGeo, mats.fern);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = ang;
    leaf.rotation.x = 1.15 + rng() * 0.25;
    crown.add(leaf);
  }
  g.add(crown);
  g.scale.setScalar(scale);
  return g;
}

/**
 * Oversized low-poly banana/fern bush cluster (or spiky magenta bromeliad!) like reference screenshots.
 */
function buildLowPolyFernCluster(
  mats: EnvMaterials,
  isMagenta: boolean,
  rng: () => number,
  scale: number,
  leanTowardX = 0,
): THREE.Group {
  const g = new THREE.Group();
  const mat = isMagenta ? mats.magenta : mats.fern;
  const count = isMagenta ? 5 : 4;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.45;
    const w = (isMagenta ? 1.15 : 1.35) + rng() * 0.42;
    const h = (isMagenta ? 1.9 : 2.35) + rng() * 0.7;
    const geo = new THREE.PlaneGeometry(w, h, 1, 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) {
      if (pos.getY(k) > h * 0.22) pos.setZ(k, 0.34);
    }
    geo.translate(0, h * 0.46, 0);
    geo.computeVertexNormals();
    const leaf = new THREE.Mesh(geo, mat);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = a;
    leaf.rotation.x = 0.62 + rng() * 0.46;
    leaf.rotation.z = leanTowardX * 0.24;
    g.add(leaf);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * Chunky faceted PS1 rock boulder with mossy flat top cap.
 */
function buildChunkyBoulder(
  mats: EnvMaterials,
  theme: StageTheme,
  rng: () => number,
  radius: number,
  useStone: boolean,
): THREE.Group {
  const g = new THREE.Group();
  const raw = crunchGeometry(new THREE.DodecahedronGeometry(radius, 0), radius * 0.38, rng);
  const body = new THREE.Mesh(raw, useStone ? mats.stone : mats.cliff);
  body.scale.set(1.0 + rng() * 0.35, 0.75 + rng() * 0.35, 0.9 + rng() * 0.35);
  body.position.y = radius * 0.52;
  body.rotation.y = rng() * Math.PI * 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  if (theme === 'beach' || theme === 'ruins') {
    const capGeo = crunchGeometry(
      new THREE.CylinderGeometry(radius * 0.78, radius * 0.96, radius * 0.26, 6),
      radius * 0.16,
      rng,
    );
    const cap = new THREE.Mesh(capGeo, mats.grassTop);
    cap.position.y = radius * 1.05 * body.scale.y;
    cap.scale.set(body.scale.x * 0.92, 1, body.scale.z * 0.92);
    g.add(cap);
  }
  return g;
}

/**
 * Low-poly carved Mayan totem boulder / temple emblem pillar.
 */
function buildCarvedTotem(
  mats: EnvMaterials,
  rng: () => number,
  hasWheel: boolean,
  scale: number,
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(1.5 + rng() * 0.3, 2.8 + rng() * 1.1, 1.3),
    mats.totem,
  );
  base.position.y = 1.4;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.42, 1.55), mats.stone);
  cap.position.y = base.geometry.parameters.height + 0.16;
  g.add(cap);

  if (hasWheel) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.28, 10), mats.wheel);
    disc.rotation.x = Math.PI / 2;
    disc.position.set(0, base.geometry.parameters.height * 0.65, 0.76);
    g.add(disc);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * Adds jagged overhanging grass turf skirts around the perimeter of a platform lip.
 */
function addPlatformOverhangSkirts(
  plat: PlatformDef,
  theme: StageTheme,
  mats: EnvMaterials,
  parent: THREE.Object3D,
  skipXSides = false,
): void {
  if (plat.kind === 'moving' || plat.kind === 'switchBridge' || plat.kind === 'bridge' || plat.kind === 'hollow') {
    return;
  }
  if (theme !== 'beach' && theme !== 'ruins') return;
  if (plat.tint === 'wood' || plat.tint === 'icePlank' || plat.tint === 'lilypad' || plat.tint === 'cloverpad' || plat.tint === 'log') {
    return;
  }

  const skirtH = Math.min(1.05, Math.max(0.62, plat.h * 0.48));
  const topY = plat.h * 0.5;

  // Front & back lip skirts (+Z / -Z)
  for (const sz of [-1, 1] as const) {
    const tex = mats.grassSkirt.map!.clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(1, Math.round(plat.w / 1.8)), 1);
    const mat = mats.grassSkirt.clone();
    mat.map = tex;
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(plat.w + 0.18, skirtH), mat);
    strip.position.set(0, topY - skirtH * 0.42, sz * (plat.d * 0.5 + 0.04));
    if (sz < 0) strip.rotation.y = Math.PI;
    parent.add(strip);
  }

  if (!skipXSides) {
    for (const sx of [-1, 1] as const) {
      const tex = mats.grassSkirt.map!.clone();
      tex.needsUpdate = true;
      tex.repeat.set(Math.max(1, Math.round(plat.d / 1.8)), 1);
      const mat = mats.grassSkirt.clone();
      mat.map = tex;
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(plat.d + 0.18, skirtH), mat);
      strip.position.set(sx * (plat.w * 0.5 + 0.04), topY - skirtH * 0.42, 0);
      strip.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      parent.add(strip);
    }
  }
}

/**
 * Adds a chunky vertical rock/dirt cliff wall directly below a platform instead of a flat floating box,
 * plus overhanging turf lips so pits look like real carved canyon ravines!
 */
export function attachCanyonPlatformVisuals(
  mesh: THREE.Mesh,
  plat: PlatformDef,
  theme: StageTheme,
  textures: Ps1TextureSet,
  isSide2dSlab: boolean,
): void {
  if (plat.kind === 'moving' || plat.kind === 'switchBridge' || plat.kind === 'bridge' || plat.kind === 'hollow') {
    return;
  }
  const mats = makeEnvMaterials(theme, textures);
  const pal = getThemePalette(theme, textures);

  if (pal.useFoliage) {
    // Authentic PS1 pit chasm wall matching reference: warm pebble-soil rim -> carved Aztec/Mayan stone -> pitch-black abyss!
    // Wrap seamlessly from walkable lip down into abyss on solid earth/stone ledges (no stretched sand slab above the masonry).
    const isSolidDeck = plat.tint !== 'wood' && plat.tint !== 'icePlank' && plat.tint !== 'lilypad' && plat.tint !== 'cloverpad' && plat.tint !== 'log';
    const wallTopY = isSolidDeck ? plat.h * 0.5 - 0.01 : -plat.h * 0.5 + 0.08;
    const pitWallH = 7.4;
    const wallMidY = wallTopY - pitWallH * 0.5;
    const inset = 0.035;

    const zTex = textures.pitStoneWall.clone();
    zTex.needsUpdate = true;
    zTex.repeat.set(Math.max(1, Math.round(plat.w / 3.0)), 1);
    const zMat = createPs1Material({ map: zTex, color: 0xffffff, roughness: 0.96 });

    const xTex = textures.pitStoneWall.clone();
    xTex.needsUpdate = true;
    xTex.repeat.set(Math.max(1, Math.round(plat.d / 3.0)), 1);
    const xMat = createPs1Material({ map: xTex, color: 0xffffff, roughness: 0.96 });

    // Front (+Z) & Back (-Z) pit chasm walls
    for (const sz of [-1, 1] as const) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(plat.w + inset * 2, pitWallH), zMat);
      face.position.set(0, wallMidY, sz * (plat.d * 0.5 + inset));
      if (sz < 0) face.rotation.y = Math.PI;
      mesh.add(face);
    }

    // Left (-X) & Right (+X) pit chasm walls
    for (const sx of [-1, 1] as const) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(plat.d + inset * 2, pitWallH), xMat);
      face.position.set(sx * (plat.w * 0.5 + inset), wallMidY, 0);
      face.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      mesh.add(face);
    }

    // Dark abyss cap directly underneath so viewing from steep angles stays pitch black
    const bottomCap = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(0.5, plat.w - 0.04), 0.3, Math.max(0.5, plat.d - 0.04)),
      mats.darkVoid,
    );
    bottomCap.position.set(0, wallTopY - pitWallH + 0.15, 0);
    mesh.add(bottomCap);

    // Only keep overhanging green grass skirts on the LEFT/RIGHT edges of grass/ruin ledges (never over sandy pit lips!)
    if (plat.tint === 'grass' || plat.tint === 'stone') {
      addPlatformOverhangSkirts(plat, theme, mats, mesh, false);
    }
    return;
  }

  // Non-jungle themes (volcano, machinery, toxic, castle): vertical themed cliff descending into abyss fade
  const skirtH = 8.4;
  const upperH = 3.2;
  const wallTex = pal.stoneMap.clone();
  wallTex.needsUpdate = true;
  wallTex.repeat.set(Math.max(1, Math.round(plat.w / 2.8)), 1);
  const upperMat = createPs1Material({
    map: wallTex,
    color: pal.stoneTint,
    roughness: 0.94,
  });

  const upperBlock = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(0.5, plat.w - 0.04), upperH, Math.max(0.5, plat.d - 0.04)),
    upperMat,
  );
  upperBlock.position.set(0, -plat.h * 0.5 - upperH * 0.5 + 0.04, 0);
  mesh.add(upperBlock);

  const lowerFade = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(0.45, plat.w - 0.14), skirtH - upperH, Math.max(0.45, plat.d - 0.14)),
    mats.pitFade,
  );
  lowerFade.position.set(0, -plat.h * 0.5 - upperH - (skirtH - upperH) * 0.5 + 0.04, 0);
  mesh.add(lowerFade);

  // Flush beveled pit rim curbing
  const edgeAxisZ = !isSide2dSlab;
  const curbLen = edgeAxisZ ? plat.w + 0.08 : plat.d + 0.08;
  const curbMat = mats.pitAccent;
  for (const s of [-1, 1] as const) {
    const curb = new THREE.Mesh(
      edgeAxisZ
        ? new THREE.BoxGeometry(curbLen, 0.22, 0.28)
        : new THREE.BoxGeometry(0.28, 0.22, curbLen),
      curbMat,
    );
    curb.position.set(
      edgeAxisZ ? 0 : s * (plat.w * 0.5 - 0.08),
      plat.h * 0.5 - 0.09,
      edgeAxisZ ? s * (plat.d * 0.5 - 0.08) : 0,
    );
    mesh.add(curb);
  }
}

/**
 * Adds moss-capped stone stepping pillars & jagged rock formations deep inside the pit gaps
 * between consecutive main-path platforms (even when off-axis -sec ledges sit between them
 * in the stage array) so pits read as dramatic, authentic PS1 canyon ravines!
 */
function buildPitRavineFormations(
  def: StageDef,
  mats: EnvMaterials,
  pal: ThemePalette,
  group: THREE.Group,
  rng: () => number,
): void {
  // Exclude off-axis secret platforms from pairing so they never break consecutive main-corridor gaps
  const mainPlats = def.platforms.filter(
    (p) =>
      p.kind !== 'moving' &&
      p.kind !== 'switchBridge' &&
      !p.id.endsWith('-sec') &&
      p.w >= 3.2 &&
      p.d >= 3.2,
  );

  const pairs: Array<{ a: PlatformDef; b: PlatformDef; sameX: boolean; gapDist: number; midX: number; midZ: number }> = [];

  for (let i = 0; i < mainPlats.length; i++) {
    const a = mainPlats[i];
    const aFront = a.z - a.d * 0.5;
    let bestZ: PlatformDef | null = null;
    let bestZGap = Infinity;

    const aRight = a.x + a.w * 0.5;
    let bestX: PlatformDef | null = null;
    let bestXGap = Infinity;

    for (let j = 0; j < mainPlats.length; j++) {
      if (i === j) continue;
      const b = mainPlats[j];

      // Nearest neighbor directly ahead along -Z corridor
      if (Math.abs(a.x - b.x) < 3.6 && b.z < a.z) {
        const gap = aFront - (b.z + b.d * 0.5);
        if (gap > 0 && gap < bestZGap) {
          bestZGap = gap;
          bestZ = b;
        }
      }

      // Nearest neighbor directly right along +X 2D corridor
      if (Math.abs(a.z - b.z) < 3.6 && b.x > a.x) {
        const gap = (b.x - b.w * 0.5) - aRight;
        if (gap > 0 && gap < bestXGap) {
          bestXGap = gap;
          bestX = b;
        }
      }
    }

    if (bestZ && bestZGap >= 2.2 && bestZGap <= 22) {
      pairs.push({
        a,
        b: bestZ,
        sameX: true,
        gapDist: bestZGap,
        midX: (a.x + bestZ.x) * 0.5,
        midZ: (aFront + (bestZ.z + bestZ.d * 0.5)) * 0.5,
      });
    }
    if (bestX && bestXGap >= 2.2 && bestXGap <= 22) {
      pairs.push({
        a,
        b: bestX,
        sameX: false,
        gapDist: bestXGap,
        midX: (aRight + (bestX.x - bestX.w * 0.5)) * 0.5,
        midZ: (a.z + bestX.z) * 0.5,
      });
    }
  }

  for (const { a, b, sameX, gapDist, midX, midZ } of pairs) {
    const baseTopY = Math.min(a.y + a.h * 0.5, b.y + b.h * 0.5);

    // Flanking canyon chasm walls lining left/right of the gap (strictly clear of ALL secret & switch platforms!)
    if (sameX) {
      const halfSpan = Math.max(a.w, b.w) * 0.5;
      const cheekD = Math.min(gapDist + 0.8, 8.5);
      for (const side of [-1, 1] as const) {
        const cx = midX + side * (halfSpan + 1.85 + rng() * 0.35);
        if (overlapsAnyPlatformXZ(cx, midZ, 1.3, cheekD * 0.5, def.platforms, 0.85)) continue;

        const wallH = 7.8 + rng() * 1.2;
        const cheek = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, wallH, cheekD),
          pal.useFoliage ? mats.pitStoneWall : mats.cliff,
        );
        cheek.position.set(cx, baseTopY + 1.6 - wallH * 0.5, midZ);
        group.add(cheek);

        if (pal.useFoliage) {
          const cap = new THREE.Mesh(
            new THREE.BoxGeometry(2.8, 0.48, cheekD + 0.1),
            mats.grassTop,
          );
          cap.position.set(cx, baseTopY + 1.82, midZ);
          group.add(cap);

          const skirt = new THREE.Mesh(
            new THREE.PlaneGeometry(cheekD + 0.1, 1.05),
            mats.grassSkirt,
          );
          skirt.position.set(cx - side * 1.42, baseTopY + 1.32, midZ);
          skirt.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
          group.add(skirt);
        }
      }
    }
  }
}

/**
 * Adds dense, intentionally low-poly PS1 scenery framing EVERY playable corridor,
 * boss arena, and special stage to match the iconic Crash Bandicoot 1 visual density!
 */
export function decorateStageWorld(
  def: StageDef,
  textures: Ps1TextureSet,
  worldGroup: THREE.Group,
): void {
  const rng = makeRng(hashString(def.id));
  const decoGroup = new THREE.Group();
  decoGroup.name = 'ps1EnvDeco';
  const mats = makeEnvMaterials(def.theme, textures);
  const pal = getThemePalette(def.theme, textures);

  // Special-stage tailored edge clutter (preserves signature River / Stormy Ascent / Road to Nowhere identities!)
  if (def.id === 'ch2-level') {
    decorateUpTheCreekEdges(def, mats, decoGroup, rng);
    worldGroup.add(decoGroup);
    return;
  }
  if (def.id === 'ch3-level') {
    decorateSunsetVistaEdges(def, textures, mats, decoGroup, rng);
    worldGroup.add(decoGroup);
    return;
  }
  if (def.id === 'stormy-ascent') {
    decorateStormyAscentWall(def, mats, decoGroup, rng);
    worldGroup.add(decoGroup);
    return;
  }
  if (def.id === 'road-to-nowhere') {
    decorateRoadToNowhereMists(def, mats, decoGroup, rng);
    worldGroup.add(decoGroup);
    return;
  }

  // Boss arenas, 2D Bonus rooms & bespoke Crystal Cavern already have hand-crafted architecture
  if (def.kind === 'boss' || def.bonus || def.id === 'side-shadow-keep') {
    return;
  }

  // Bespoke clean open vistas for Frostbite Ridge (arctic) & Skyway Citadel (sky) — no mossy stone trench!
  if (def.theme === 'arctic' || def.theme === 'sky') {
    const side2dZones = (def.cameraZones ?? [])
      .filter((z) => z.mode === 'side2d')
      .sort((a, b) => (b.corridorZ ?? -86) - (a.corridorZ ?? -86));
    const segInfo: Array<{ zStart: number; zEnd: number; centerX: number }> = [];
    for (let si = 0; si <= side2dZones.length; si++) {
      const prevZ = si > 0 ? (side2dZones[si - 1].corridorZ ?? -86) - 5.0 : 6;
      const nextZ = si < side2dZones.length ? (side2dZones[si].corridorZ ?? -86) + 4.6 : Math.min(def.goalZ - 24, -120);
      const segPlats = def.platforms.filter((p) => p.z <= prevZ + 1.5 && p.z >= nextZ - 1.5);
      const minX = segPlats.reduce((m, p) => Math.min(m, p.x - p.w * 0.5), si === 0 ? -4.5 : (def.goalX ?? 0) - 4.5);
      const maxX = segPlats.reduce((m, p) => Math.max(m, p.x + p.w * 0.5), si === 0 ? 4.5 : (def.goalX ?? 0) + 4.5);
      const centerX = segPlats.length > 0 ? (minX + maxX) * 0.5 : (si === 0 ? 0 : (def.goalX ?? 0));
      segInfo.push({ zStart: prevZ, zEnd: nextZ, centerX });
    }
    const isNearSide2dCamera = (px: number, pz: number) => {
      for (const zone of side2dZones) {
        const cz = zone.corridorZ ?? -86;
        const x0 = Math.min(zone.xMin, zone.xMax) - 4.5;
        const x1 = Math.max(zone.xMin, zone.xMax) + 4.5;
        if (px >= x0 && px <= x1 && pz > cz - 2.0 && pz < cz + 16.5) return true;
      }
      return false;
    };

    if (def.theme === 'arctic') {
      const iceMat = createPs1Material({ map: textures.glacierWall, color: 0xccf4ff, emissive: 0x14658c, emissiveIntensity: 0.24, roughness: 0.28 });
      const snowMat = createPs1Material({ map: textures.snow, color: 0xf5fcff, emissive: 0x2c7094, emissiveIntensity: 0.14, roughness: 0.62 });
      const spireGeo = new THREE.ConeGeometry(2.6, 9.6, 6);
      const capGeo = new THREE.BoxGeometry(3.6, 0.9, 3.6);
      for (const seg of segInfo) {
        for (let z = seg.zStart; z >= seg.zEnd; z -= 20) {
          for (const side of [-1, 1] as const) {
            const bx = seg.centerX + side * (11.5 + rng() * 4.5);
            if (isNearSide2dCamera(bx, z)) continue;
            const sy = 0.65 + rng() * 0.72;
            const spire = new THREE.Mesh(spireGeo, iceMat);
            spire.scale.set(0.85 + rng() * 0.35, sy, 0.85 + rng() * 0.35);
            spire.position.set(bx, 9.6 * sy * 0.35 - 2.2, z);
            decoGroup.add(spire);
            const cap = new THREE.Mesh(capGeo, snowMat);
            cap.position.set(bx, -1.9, z);
            decoGroup.add(cap);
          }
        }
      }
    } else {
      const marbleMat = createPs1Material({ map: textures.marble, color: 0xfff7e8, emissive: 0x4f2c12, emissiveIntensity: 0.14, roughness: 0.48 });
      const goldMat = createPs1Material({ map: textures.gold, color: 0xffd15c, emissive: 0x704406, emissiveIntensity: 0.22, roughness: 0.36 });
      const colGeo = new THREE.CylinderGeometry(0.7, 0.88, 9.2, 8);
      const capGeo = new THREE.BoxGeometry(1.9, 0.46, 1.9);
      for (const seg of segInfo) {
        for (let z = seg.zStart; z >= seg.zEnd; z -= 22) {
          for (const side of [-1, 1] as const) {
            const bx = seg.centerX + side * (11.0 + rng() * 3.5);
            if (isNearSide2dCamera(bx, z)) continue;
            const sy = 0.75 + rng() * 0.52;
            const col = new THREE.Mesh(colGeo, marbleMat);
            col.scale.set(1, sy, 1);
            col.position.set(bx, 9.2 * sy * 0.35 - 2.0, z);
            const capital = new THREE.Mesh(capGeo, goldMat);
            capital.position.set(bx, 9.2 * sy * 0.7 - 1.9, z);
            decoGroup.add(col, capital);
          }
        }
      }
    }
    worldGroup.add(decoGroup);
    return;
  }

  // Standard 3-section platformer levels (Sunset Cove, Temple, Volcano, Machinery, Toxic, Castle)
  buildPitRavineFormations(def, mats, pal, decoGroup, rng);

  const side2dZones = (def.cameraZones ?? [])
    .filter((z) => z.mode === 'side2d')
    .sort((a, b) => (b.corridorZ ?? -86) - (a.corridorZ ?? -86));
  const goalX = def.goalX ?? 0;

  const isInSide2dCameraLane = (px: number, pz: number): boolean => {
    for (const czZone of side2dZones) {
      const cz = czZone.corridorZ ?? -86;
      const x0 = Math.min(czZone.xMin, czZone.xMax) - 4.5;
      const x1 = Math.max(czZone.xMin, czZone.xMax) + 4.5;
      if (px >= x0 && px <= x1 && pz > cz + 1.2 && pz < cz + 16.0) {
        return true;
      }
    }
    return false;
  };

  // Dense banked corridor clutter helper along -Z paths (Section 1 & Section 3)
  const boxGeoCache = new Map<string, THREE.BoxGeometry>();
  const getBoxGeo = (w: number, h: number, d: number): THREE.BoxGeometry => {
    const rw = Math.max(0.5, Math.round(w * 2) * 0.5);
    const rh = Math.max(0.5, Math.round(h * 2) * 0.5);
    const rd = Math.max(0.5, Math.round(d * 2) * 0.5);
    const key = `${rw}x${rh}x${rd}`;
    let geo = boxGeoCache.get(key);
    if (!geo) {
      geo = new THREE.BoxGeometry(rw, rh, rd);
      geo.computeBoundingSphere();
      if (geo.boundingSphere) geo.boundingSphere.radius += 1.5;
      boxGeoCache.set(key, geo);
    }
    return geo;
  };
  const sharedSkirtGeo = new THREE.PlaneGeometry(8.0, 1.25);

  const populateZCorridor = (
    centerX: number,
    zStart: number,
    zEnd: number,
    baseY: number,
    excludeLeftSideNearZ?: number,
    excludeRightSideNearZ?: number,
  ) => {
    const step = 6.8;
    for (let z = zStart; z >= zEnd; z -= step) {
      // Compute local slice center and independent left & right spans based on platforms near this Z slice
      const nearPlats = def.platforms.filter(
        (p) => z <= p.z + p.d * 0.5 + 3.2 && z >= p.z - p.d * 0.5 - 3.2,
      );
      let sliceCenterX = centerX;
      let trackY = baseY;
      let leftHalfSpan = 3.8;
      let rightHalfSpan = 3.8;
      let foundPlat = false;

      if (nearPlats.length > 0) {
        let minX = Infinity;
        let maxX = -Infinity;
        for (const p of nearPlats) {
          const ampX = p.kind === 'moving' && p.moveAxis === 'x' ? Math.abs(p.moveAmp ?? 0) : 0;
          minX = Math.min(minX, p.x - p.w * 0.5 - ampX);
          maxX = Math.max(maxX, p.x + p.w * 0.5 + ampX);
          trackY = Math.max(trackY, p.y + p.h * 0.5);
        }
        sliceCenterX = (minX + maxX) * 0.5;
        leftHalfSpan = Math.max(3.8, sliceCenterX - minX);
        rightHalfSpan = Math.max(3.8, maxX - sliceCenterX);
        foundPlat = true;
      }

      for (const side of [-1, 1] as const) {
        // Leave opening at the 2D turn doorway!
        if (side < 0 && excludeLeftSideNearZ !== undefined && Math.abs(z - excludeLeftSideNearZ) < 6.8) {
          continue;
        }
        if (side > 0 && excludeRightSideNearZ !== undefined && Math.abs(z - excludeRightSideNearZ) < 6.8) {
          continue;
        }

        const span = side < 0 ? leftHalfSpan : rightHalfSpan;
        const edgeX = sliceCenterX + side * (span + (foundPlat ? 1.55 : 2.35));
        const bankBlockW = 3.8 + rng() * 1.4;
        const bankCenterX = edgeX + side * (bankBlockW * 0.5 + 0.15);

        // Final hard AABB guard: never clip ANY platform, secret ledge, switch bridge, or 2D camera foreground lane!
        if (
          isInSide2dCameraLane(bankCenterX, z) ||
          overlapsAnyPlatformXZ(bankCenterX, z, bankBlockW * 0.5, (step + 1.2) * 0.5, def.platforms, 0.45)
        ) {
          continue;
        }

        const bankBlockH = 5.4 + rng() * 2.2;
        const bankBlockY = trackY - 1.1;
        const bankTopY = bankBlockY + bankBlockH * 0.5;

        // 1. Stepped grassy/stone earthen canyon shelf hugging the corridor wall
        const bankBlock = new THREE.Mesh(
          getBoxGeo(bankBlockW, bankBlockH, step + 1.2),
          pal.useFoliage && Math.floor(Math.abs(z)) % 2 === 0 ? mats.cliff : mats.stone,
        );
        bankBlock.position.set(bankCenterX, bankBlockY, z);
        decoGroup.add(bankBlock);

        if (pal.useFoliage) {
          const turf = new THREE.Mesh(
            getBoxGeo(bankBlockW + 0.25, 0.56, step + 1.3),
            mats.grassTop,
          );
          turf.position.set(bankCenterX, bankTopY + 0.06, z);
          decoGroup.add(turf);

          // Overhanging jagged grass skirt facing straight onto the path!
          const skirt = new THREE.Mesh(sharedSkirtGeo, mats.grassSkirt);
          skirt.position.set(bankCenterX - side * (bankBlockW * 0.5 + 0.14), turf.position.y - 0.56, z);
          skirt.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
          decoGroup.add(skirt);

          // Oversized angled fern fronds / magenta bromeliads leaning gently over the track border!
          const isMagenta = pal.useMagenta && rng() > 0.72;
          const fern = buildLowPolyFernCluster(
            mats,
            isMagenta,
            rng,
            0.95 + rng() * 0.55,
            -side,
          );
          fern.position.set(edgeX + side * 0.65, turf.position.y + 0.05, z + (rng() - 0.5) * 1.4);
          decoGroup.add(fern);

          // Curved low-poly palm trunk every ~9 units (set slightly back so trunks never crowd the trail!)
          if (rng() > 0.42) {
            const palm = buildLowPolyPalm(mats, rng, -side, 0.92 + rng() * 0.42);
            palm.position.set(edgeX + side * 2.35, turf.position.y - 0.15, z + (rng() - 0.5) * 1.6);
            decoGroup.add(palm);
          }

          // Carved Mayan stone totem / wheel or chunky mossy boulder jutting from the cliff bank
          if (rng() > 0.52) {
            if (pal.useStoneWheels && rng() > 0.55) {
              const totem = buildCarvedTotem(mats, rng, rng() > 0.4, 0.85 + rng() * 0.35);
              totem.position.set(edgeX + side * 1.55, bankTopY - 0.45, z);
              totem.rotation.y = side > 0 ? -Math.PI * 0.42 : Math.PI * 0.42;
              decoGroup.add(totem);
            } else {
              const b = buildChunkyBoulder(mats, def.theme, rng, 1.0 + rng() * 0.9, rng() > 0.5);
              b.position.set(edgeX + side * 1.65, turf.position.y - 0.4, z + (rng() - 0.5) * 1.8);
              decoGroup.add(b);
            }
          }

          // Distant taller canyon silhouette cliff backing the corridor so sky never feels empty
          if (rng() > 0.3) {
            const backH = 6.2 + rng() * 5.0;
            const backCliff = new THREE.Mesh(
              getBoxGeo(5.2, backH, step + 1.6),
              rng() > 0.45 ? mats.stone : mats.canopy,
            );
            backCliff.position.set(edgeX + side * 6.2, trackY + backH * 0.42, z);
            decoGroup.add(backCliff);
          }
        } else {
          // Non-jungle themes: solidly grounded low-poly industrial pipes, gothic buttresses, volcano spires, or toxic valves!
          if (rng() > 0.28) {
            const b = buildChunkyBoulder(mats, def.theme, rng, 1.2 + rng() * 0.85, true);
            // Seat firmly into the top surface of the bankBlock so nothing floats
            b.position.set(edgeX + side * 1.85, bankTopY - 0.55, z);
            decoGroup.add(b);
          }
          if (def.theme === 'toxic') {
            if (rng() > 0.35) {
              const pipe = new THREE.Mesh(
                new THREE.CylinderGeometry(0.45, 0.45, 5.6, 6),
                mats.iron,
              );
              pipe.position.set(edgeX + side * 1.45, bankTopY + 2.0, z);
              decoGroup.add(pipe);

              const flange = new THREE.Mesh(
                new THREE.CylinderGeometry(0.68, 0.68, 0.34, 6),
                mats.pitAccent,
              );
              flange.position.set(edgeX + side * 1.45, bankTopY + 3.2, z);
              decoGroup.add(flange);

              const drip = new THREE.Mesh(
                new THREE.BoxGeometry(0.44, 4.4, 0.44),
                mats.slime,
              );
              drip.position.set(edgeX + side * 0.92, bankTopY - 0.15, z);
              decoGroup.add(drip);
            }
            if (rng() > 0.48) {
              const slimePool = new THREE.Mesh(
                new THREE.BoxGeometry(2.4, 0.24, 3.6),
                mats.slime,
              );
              slimePool.position.set(edgeX + side * 1.5, bankTopY + 0.18, z + 1.8);
              decoGroup.add(slimePool);
            }
          } else if (def.theme === 'machinery') {
            const strut = new THREE.Mesh(
              new THREE.BoxGeometry(0.85, 9.2, 0.85),
              mats.iron,
            );
            strut.position.set(edgeX + side * 1.38, bankTopY + 3.3, z);
            decoGroup.add(strut);

            const copperPipe = new THREE.Mesh(
              new THREE.CylinderGeometry(0.32, 0.32, step + 1.2, 6),
              mats.woodPost,
            );
            copperPipe.rotation.x = Math.PI / 2;
            copperPipe.position.set(edgeX + side * 0.95, bankTopY + 1.85, z);
            decoGroup.add(copperPipe);

            if (rng() > 0.45) {
              const gear = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.35, 8), mats.wheel);
              gear.rotation.z = Math.PI / 2;
              gear.position.set(edgeX + side * 1.78, bankTopY + 2.6, z);
              decoGroup.add(gear);
            }
            if (rng() > 0.52) {
              const furnaceGlow = new THREE.Mesh(
                new THREE.BoxGeometry(0.36, 1.4, 1.9),
                mats.pitAccent,
              );
              furnaceGlow.position.set(edgeX + side * 0.86, bankTopY + 0.75, z);
              decoGroup.add(furnaceGlow);
            }
          } else if (def.theme === 'castle') {
            const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.35, 8.2, 1.35), mats.stone);
            pillar.position.set(edgeX + side * 1.5, bankTopY + 2.7, z);
            decoGroup.add(pillar);

            const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.55, 1.75), mats.iron);
            plinth.position.set(edgeX + side * 1.5, bankTopY + 6.7, z);
            decoGroup.add(plinth);

            const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), mats.pitAccent);
            crystal.position.set(edgeX + side * 0.88, bankTopY + 1.65, z);
            decoGroup.add(crystal);

            if (rng() > 0.48) {
              const banner = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.8, 1.1), mats.pitAccent);
              banner.position.set(edgeX + side * 0.78, bankTopY + 3.8, z);
              decoGroup.add(banner);
            }
          } else if (def.theme === 'volcano' && rng() > 0.35) {
            const spireH = 4.6 + rng() * 2.8;
            const spire = new THREE.Mesh(new THREE.ConeGeometry(1.25, spireH, 5), mats.cliff);
            spire.position.set(edgeX + side * 1.85, bankTopY + spireH * 0.35 - 0.4, z);
            decoGroup.add(spire);
            const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mats.pitAccent);
            ember.position.set(edgeX + side * 1.05, bankTopY + 0.12, z);
            decoGroup.add(ember);
          } else if (def.theme === 'arctic' && rng() > 0.32) {
            const spireH = 4.2 + rng() * 3.4;
            const iceSpire = new THREE.Mesh(new THREE.ConeGeometry(1.15, spireH, 6), mats.pitAccent);
            iceSpire.position.set(edgeX + side * 1.75, bankTopY + spireH * 0.38 - 0.45, z);
            decoGroup.add(iceSpire);
            const snowCap = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 2.2), mats.grassTop);
            snowCap.position.set(edgeX + side * 1.4, bankTopY + 0.1, z);
            decoGroup.add(snowCap);
          } else if (def.theme === 'sky' && rng() > 0.32) {
            const colH = 5.4 + rng() * 2.8;
            const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, colH, 8), mats.stone);
            col.position.set(edgeX + side * 1.6, bankTopY + colH * 0.42 - 0.25, z);
            decoGroup.add(col);
            const cap = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.34, 1.45), mats.pitAccent);
            cap.position.set(edgeX + side * 1.6, bankTopY + colH * 0.84 - 0.15, z);
            decoGroup.add(cap);
          } else if (def.theme === 'crystal' && rng() > 0.3) {
            const cryH = 4.0 + rng() * 3.0;
            const shard = new THREE.Mesh(new THREE.ConeGeometry(0.95, cryH, 5), mats.pitAccent);
            shard.position.set(edgeX + side * 1.7, bankTopY + cryH * 0.36, z);
            shard.rotation.z = -side * 0.24;
            decoGroup.add(shard);
          }
        }
      }
    }
  };

  // Populate EVERY Z-corridor segment between ALL side2d turns so late levels stay richly detailed start-to-finish!
  for (let si = 0; si <= side2dZones.length; si++) {
    const prevZone = si > 0 ? side2dZones[si - 1] : null;
    const nextZone = si < side2dZones.length ? side2dZones[si] : null;
    const zStart = prevZone ? (prevZone.corridorZ ?? -86) - 6 : 4;
    const zEnd = nextZone ? (nextZone.corridorZ ?? -86) + 6 : def.goalZ - 8;
    const segPlats = def.platforms.filter((p) => p.z <= zStart + 1.5 && p.z >= zEnd - 1.5);
    const minX = segPlats.reduce((m, p) => Math.min(m, p.x - p.w * 0.5), si === 0 ? -4.5 : goalX - 4.5);
    const maxX = segPlats.reduce((m, p) => Math.max(m, p.x + p.w * 0.5), si === 0 ? 4.5 : goalX + 4.5);
    const centerX = segPlats.length > 0 ? (minX + maxX) * 0.5 : (si === 0 ? 0 : goalX);
    const baseY = segPlats.length > 0 ? segPlats[0].y + segPlats[0].h * 0.5 : (def.goalY ?? 2.2);

    const prevTurnZ = prevZone?.corridorZ;
    const nextTurnZ = nextZone?.corridorZ;
    const enterDir = prevZone?.dir2d ?? 0;
    const exitDir = nextZone?.dir2d ?? 0;
    const exclLeft =
      nextTurnZ !== undefined && exitDir < 0
        ? nextTurnZ
        : prevTurnZ !== undefined && enterDir > 0
          ? prevTurnZ
          : undefined;
    const exclRight =
      nextTurnZ !== undefined && exitDir > 0
        ? nextTurnZ
        : prevTurnZ !== undefined && enterDir < 0
          ? prevTurnZ
          : undefined;

    populateZCorridor(centerX, zStart, zEnd, baseY, exclLeft, exclRight);
  }

  // Decorate EVERY 2D side-view trench backdrop along its -Z wall (keeping +Z camera foreground clear!)
  for (const camZone of side2dZones) {
    const tz = camZone.corridorZ ?? -86;
    const isC1First2d = def.id === 'ch1-level' && camZone.id === 'c1-2d-cliff';
    const xStart = Math.min(camZone.xMin, camZone.xMax) - (isC1First2d ? 16 : 2);
    const xEnd = Math.max(camZone.xMin, camZone.xMax) + (isC1First2d ? 4 : 2);
    const backZ = tz - 4.4;
    const stepX = 4.8;
    for (let x = xStart; x <= xEnd; x += stepX) {
      let localY = isC1First2d && x < 2 ? 0.9 : 1.2;
      let bestDist = Infinity;
      for (const p of def.platforms) {
        if (Math.abs(p.z - tz) < 4.5) {
          const d = x < p.x - p.w * 0.5 ? p.x - p.w * 0.5 - x : x > p.x + p.w * 0.5 ? x - (p.x + p.w * 0.5) : 0;
          if (d < bestDist) {
            bestDist = d;
            localY = p.y + p.h * 0.5;
          }
        }
      }

      // Ground Sunset Cove's 2D trenches with continuous cliff walls & mossy turf shelves
      if (def.id === 'ch1-level') {
        const wallH = 12.6 + (rng() * 1.8);
        const wallD = 3.2;
        const wallTopY = localY + (isC1First2d && x < 6 ? 2.6 + rng() * 1.8 : 0.35);
        const backWall = new THREE.Mesh(
          getBoxGeo(stepX + 0.6, wallH, wallD),
          Math.floor(Math.abs(x)) % 2 === 0 ? mats.cliff : mats.stone,
        );
        backWall.position.set(x, wallTopY - wallH * 0.5, backZ - wallD * 0.35);
        decoGroup.add(backWall);

        if (pal.useFoliage) {
          const capTurf = new THREE.Mesh(getBoxGeo(stepX + 0.8, 0.58, wallD + 0.35), mats.grassTop);
          capTurf.position.set(x, wallTopY + 0.08, backZ - wallD * 0.35);
          decoGroup.add(capTurf);

          const skirt = new THREE.Mesh(sharedSkirtGeo, mats.grassSkirt);
          skirt.scale.x = (stepX + 0.9) / 8.0;
          skirt.position.set(x, wallTopY - 0.52, backZ + wallD * 0.18 + 0.04);
          decoGroup.add(skirt);
        }

        // Upper terraced temple wall behind the first 2D entrance & left cliff wall
        if (isC1First2d && x <= 14) {
          const upperH = 8.4 + rng() * 2.8;
          const upperWall = new THREE.Mesh(
            getBoxGeo(stepX + 0.9, upperH, 3.6),
            rng() > 0.45 ? mats.stone : mats.cliff,
          );
          upperWall.position.set(x, wallTopY + upperH * 0.42, backZ - 2.9);
          decoGroup.add(upperWall);
          if (pal.useFoliage) {
            const upperTurf = new THREE.Mesh(getBoxGeo(stepX + 1.0, 0.62, 3.85), mats.grassTop);
            upperTurf.position.set(x, wallTopY + upperH * 0.92, backZ - 2.9);
            decoGroup.add(upperTurf);
          }
        }
      }

      const propBaseY = def.id === 'ch1-level'
        ? localY + (isC1First2d && x < 6 ? 2.8 : 0.45)
        : localY + 0.6;
      if (pal.useFoliage) {
        const fern = buildLowPolyFernCluster(mats, pal.useMagenta && rng() > 0.62, rng, 1.15 + rng() * 0.45);
        fern.position.set(x, propBaseY, backZ + 0.35);
        decoGroup.add(fern);

        if (rng() > 0.42 || (isC1First2d && x <= 8)) {
          const wheel = new THREE.Mesh(
            new THREE.CylinderGeometry(1.45 + rng() * 0.4, 1.45 + rng() * 0.4, 0.38, 10),
            mats.wheel,
          );
          wheel.rotation.x = Math.PI / 2;
          wheel.position.set(x + (rng() - 0.5) * 1.4, propBaseY + 2.4 + rng() * 1.1, backZ - 0.15);
          decoGroup.add(wheel);
        }
        if (rng() > 0.48 || (isC1First2d && x <= 4)) {
          const palm = buildLowPolyPalm(mats, rng, rng() > 0.5 ? 1 : -1, 1.05 + rng() * 0.32);
          palm.position.set(x + (rng() - 0.5) * 1.6, propBaseY - 0.25, backZ - 0.1);
          decoGroup.add(palm);
        }
      } else {
        const propB = buildChunkyBoulder(mats, def.theme, rng, 1.35 + rng() * 0.85, true);
        propB.position.set(x, localY + 1.0, backZ);
        decoGroup.add(propB);
        if (pal.useStoneWheels && rng() > 0.45) {
          const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.32, 8), mats.wheel);
          disc.rotation.x = Math.PI / 2;
          disc.position.set(x, localY + 3.4, backZ + 0.3);
          decoGroup.add(disc);
        }
      }
    }

    // Extra coastal cliff dressing along the exposed left (-X) side of Sunset Cove's first 2D start (c1-turn1)
    if (isC1First2d) {
      const turnX = -4.6;
      const baseY = 0.9;
      for (const zOff of [-6.0, -3.0, 0.0, 3.2] as const) {
        const wz = tz + zOff;
        const ledgeW = 5.4;
        const ledgeH = 9.2 + rng() * 2.2;
        const ledgeD = 3.8;
        const cx = turnX - ledgeW * 0.5 - 0.4;
        if (overlapsAnyPlatformXZ(cx, wz, ledgeW * 0.5, ledgeD * 0.5, def.platforms, 0.35)) continue;

        const ledge = new THREE.Mesh(
          getBoxGeo(ledgeW, ledgeH, ledgeD),
          zOff < 0 ? mats.stone : mats.cliff,
        );
        const topY = baseY + (zOff < 0 ? 1.8 : 0.7);
        ledge.position.set(cx, topY - ledgeH * 0.5, wz);
        decoGroup.add(ledge);

        const turf = new THREE.Mesh(getBoxGeo(ledgeW + 0.3, 0.6, ledgeD + 0.3), mats.grassTop);
        turf.position.set(cx, topY + 0.08, wz);
        decoGroup.add(turf);

        // Facing +X right toward the player entering the 2D turn!
        const faceSkirt = new THREE.Mesh(sharedSkirtGeo, mats.grassSkirt);
        faceSkirt.scale.x = (ledgeD + 0.4) / 8.0;
        faceSkirt.position.set(turnX - 0.25, topY - 0.5, wz);
        faceSkirt.rotation.y = Math.PI / 2;
        decoGroup.add(faceSkirt);

        // Carved Mayan totem / mossy boulder + leaning fern & palm decorating the exposed corner wall
        const totem = buildCarvedTotem(mats, rng, zOff <= 0, 0.92 + rng() * 0.22);
        totem.position.set(turnX - 1.2, topY + 0.1, wz + 0.2);
        totem.rotation.y = Math.PI * 0.46;
        decoGroup.add(totem);

        const cornerFern = buildLowPolyFernCluster(mats, zOff >= 0, rng, 1.22, 1);
        cornerFern.position.set(turnX - 0.9, topY + 0.18, wz - 0.55);
        decoGroup.add(cornerFern);

        if (zOff === -3.0 || zOff === 3.2) {
          const cornerPalm = buildLowPolyPalm(mats, rng, 1, 1.08 + rng() * 0.22);
          cornerPalm.position.set(turnX - 2.6, topY - 0.1, wz);
          decoGroup.add(cornerPalm);
        } else {
          const rock = buildChunkyBoulder(mats, def.theme, rng, 1.15, true);
          rock.position.set(turnX - 2.4, topY + 0.05, wz);
          decoGroup.add(rock);
        }
      }
    }
  }

  // Signature dramatic temple backdrop wall behind the goal warp pad
  const goalY = def.goalY ?? 2.8;
  const shrineWall = new THREE.Mesh(new THREE.BoxGeometry(11.5, 8.2, 2.2), mats.stone);
  shrineWall.position.set(goalX, goalY + 3.6, def.goalZ - 5.2);
  decoGroup.add(shrineWall);
  if (pal.useStoneWheels) {
    const bigWheel = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.5, 12), mats.wheel);
    bigWheel.rotation.x = Math.PI / 2;
    bigWheel.position.set(goalX, goalY + 4.4, def.goalZ - 3.9);
    decoGroup.add(bigWheel);
  }
  if (pal.useFoliage) {
    const topTurf = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.75, 2.6), mats.grassTop);
    topTurf.position.set(goalX, goalY + 7.9, def.goalZ - 5.2);
    decoGroup.add(topTurf);
    for (const sx of [-4.2, 4.2] as const) {
      const f = buildLowPolyFernCluster(mats, true, rng, 1.25);
      f.position.set(goalX + sx, goalY + 0.2, def.goalZ - 3.4);
      decoGroup.add(f);
    }
  }

  worldGroup.add(decoGroup);
}

/**
 * Adds dense serrated grass skirts, canyon cliff walls, right-bank temple ruins, leaning palms & tropical blooms along Up The Creek.
 */
function decorateUpTheCreekEdges(
  def: StageDef,
  mats: EnvMaterials,
  group: THREE.Group,
  rng: () => number,
): void {
  const sharedSkirtGeo = new THREE.PlaneGeometry(7.8, 1.15);
  const cliffBlockGeo = new THREE.BoxGeometry(8.0, 10.5, 9.5);
  const ruinBlockGeo = new THREE.BoxGeometry(4.4, 5.2, 4.8);
  const ruinCapGeo = new THREE.BoxGeometry(4.9, 0.72, 5.2);
  let ruinStep = 0;

  for (let z = 8; z >= def.goalZ - 16; z -= 7.2) {
    const waterY = getCreekRiverSurfaceY(z);
    ruinStep++;
    for (const side of [-1, 1] as const) {
      const wave = Math.sin(z * 0.065 + side * 0.7) * 1.05;
      const bx = side * 12.2 + wave;
      const by = waterY + 2.15;

      const skirt = new THREE.Mesh(sharedSkirtGeo, mats.grassSkirt);
      skirt.position.set(side * 10.6 + wave, waterY + 1.85, z);
      skirt.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      group.add(skirt);

      // Steep enclosed canyon cliff wall behind the grassy riverbank edge + upper terraced ridge
      const cliff = new THREE.Mesh(cliffBlockGeo, mats.cliff);
      cliff.position.set(side * 18.8 + wave * 0.4, waterY + 5.6, z);
      group.add(cliff);

      if (ruinStep % 2 === 0) {
        const terrace = new THREE.Mesh(ruinBlockGeo, mats.cliff);
        terrace.scale.set(1.4, 0.9, 1.5);
        terrace.position.set(side * 15.2 + wave * 0.45, waterY + 7.2, z);
        const terraceGrass = new THREE.Mesh(ruinCapGeo, mats.grassTop);
        terraceGrass.scale.set(1.3, 0.8, 1.4);
        terraceGrass.position.set(side * 15.2 + wave * 0.45, waterY + 9.4, z);
        group.add(terrace, terraceGrass);
      }

      // Overhanging magenta / chartreuse tropical foliage on both banks
      const isMagenta = (side < 0 && rng() > 0.36) || (side > 0 && rng() > 0.72);
      const fern = buildLowPolyFernCluster(mats, isMagenta, rng, 1.25 + rng() * 0.45, -side);
      fern.position.set(bx, by + 0.12, z);
      group.add(fern);

      if (rng() > 0.42) {
        const palm = buildLowPolyPalm(mats, rng, -side, 1.05 + rng() * 0.35);
        palm.position.set(bx + side * 1.4, by, z + (rng() - 0.5) * 1.8);
        group.add(palm);
      }

      // Weathered mossy temple ruin structures & totems peeking out of the canyon cliff walls
      if (side > 0 && ruinStep % 3 === 1) {
        const ruinX = side * 14.5 + wave * 0.5;
        const ruinY = waterY + 3.85;
        const ruin = new THREE.Mesh(ruinBlockGeo, mats.stone);
        ruin.position.set(ruinX, ruinY, z);
        ruin.rotation.y = (rng() - 0.5) * 0.28;
        const rCap = new THREE.Mesh(ruinCapGeo, mats.grassTop);
        rCap.position.set(ruinX, ruinY + 2.7, z);
        rCap.rotation.y = ruin.rotation.y;
        const totem = buildCarvedTotem(mats, rng, ruinStep % 2 === 1, 0.92);
        totem.position.set(side * 12.6 + wave * 0.4, waterY + 2.15, z - 2.2);
        totem.rotation.y = -Math.PI * 0.44;
        group.add(ruin, rCap, totem);
      } else if (side < 0 && ruinStep % 4 === 2) {
        const driftedLog = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 3.8, 6), mats.bark);
        driftedLog.rotation.x = Math.PI / 2;
        driftedLog.rotation.z = 0.18;
        driftedLog.position.set(side * 9.5 + wave * 0.6, waterY + 0.18, z);
        group.add(driftedLog);
      } else if (rng() > 0.58) {
        const rock = buildChunkyBoulder(mats, 'ruins', rng, 1.2 + rng() * 0.6, true);
        rock.position.set(bx - side * 1.0, waterY + 0.3, z + 1.2);
        group.add(rock);
      }
    }
  }
}

/**
 * Adds jagged castle gargoyle buttresses & chunky masonry ledges behind Stormy Ascent without blocking 2D action.
 */
function decorateStormyAscentWall(
  def: StageDef,
  mats: EnvMaterials,
  group: THREE.Group,
  rng: () => number,
): void {
  const maxX = Math.max(200, (def.goalX ?? 180) + 20);
  for (let x = -12; x < maxX; x += 10) {
    let refY = 1.0;
    for (const p of def.platforms) {
      if (Math.abs(p.x - x) < 7) refY = p.y + p.h * 0.5;
    }
    const buttress = new THREE.Mesh(new THREE.BoxGeometry(1.5, 11.5, 1.15), mats.stone);
    buttress.position.set(x, refY + 2.8, -1.75);
    group.add(buttress);

    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.3, 4), mats.iron);
    tooth.position.set(x, refY + 9.4, -1.75);
    tooth.rotation.y = Math.PI / 4;
    group.add(tooth);

    if (rng() > 0.48) {
      const chain = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.6, 0.18), mats.iron);
      chain.position.set(x + 4.8, refY + 4.0, -1.52);
      group.add(chain);
    }
  }
}

/**
 * Adds weathered misty canyon spires & broken low-poly timber pilings below Road to Nowhere bridge.
 */
function decorateRoadToNowhereMists(
  def: StageDef,
  mats: EnvMaterials,
  group: THREE.Group,
  rng: () => number,
): void {
  for (let z = 6; z >= def.goalZ - 14; z -= 9.5) {
    for (const side of [-1, 1] as const) {
      const px = side * (6.5 + rng() * 5.5);
      const spireH = 12 + rng() * 9;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.0 + rng() * 1.6, spireH, 5), mats.stone);
      spire.position.set(px, -8.5 + spireH * 0.35, z);
      spire.rotation.y = rng() * Math.PI;
      group.add(spire);

      // Broken timber bridge piling jutting slightly beside the chasm
      if (rng() > 0.4) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.5, 0.45), mats.woodPost);
        post.position.set(side * (3.9 + rng() * 0.9), -4.2, z + 2.0);
        post.rotation.z = side * (rng() * 0.16);
        group.add(post);
      }
    }
  }
}
