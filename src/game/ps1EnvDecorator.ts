import * as THREE from 'three';
import type { PlatformDef, StageDef, StageTheme } from './types';
import type { Ps1TextureSet } from './textures';
import { createPs1Material } from './ps1Shader';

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
    bark: createPs1Material({ map: tex.bark, color: theme === 'volcano' ? 0x3b221a : 0xd99b66, roughness: 0.92 }),
    totem: createPs1Material({ map: tex.totem, color: theme === 'ruins' ? 0x99ab8f : 0xc7bfb0, roughness: 0.88 }),
    wheel: createPs1Material({ map: tex.stoneWheel, color: theme === 'machinery' ? 0x9e9585 : 0xffffff, roughness: 0.84 }),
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
    strip.frustumCulled = false;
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
      strip.frustumCulled = false;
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
      face.frustumCulled = false;
      mesh.add(face);
    }

    // Left (-X) & Right (+X) pit chasm walls
    for (const sx of [-1, 1] as const) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(plat.d + inset * 2, pitWallH), xMat);
      face.position.set(sx * (plat.w * 0.5 + inset), wallMidY, 0);
      face.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      face.frustumCulled = false;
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
  upperBlock.frustumCulled = false;
  mesh.add(upperBlock);

  const lowerFade = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(0.45, plat.w - 0.14), skirtH - upperH, Math.max(0.45, plat.d - 0.14)),
    mats.pitFade,
  );
  lowerFade.position.set(0, -plat.h * 0.5 - upperH - (skirtH - upperH) * 0.5 + 0.04, 0);
  lowerFade.frustumCulled = false;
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
    curb.frustumCulled = false;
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
        cheek.frustumCulled = false;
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

  // Boss arenas & 2D Bonus rooms already have bespoke hand-crafted architecture — skip corridor decoration to prevent clipping!
  if (def.kind === 'boss' || def.bonus) {
    return;
  }

  // Standard 3-section platformer levels (Sunset Cove, Temple, Volcano, Machinery, Toxic, Castle)
  buildPitRavineFormations(def, mats, pal, decoGroup, rng);

  const camZone = def.cameraZones?.find((z) => z.mode === 'side2d');
  const turnZ = camZone?.corridorZ ?? -86;
  const dir2d = camZone?.dir2d ?? 1;
  const goalX = def.goalX ?? 0;

  // Dense banked corridor clutter helper along -Z paths (Section 1 & Section 3)
  const populateZCorridor = (
    centerX: number,
    zStart: number,
    zEnd: number,
    baseY: number,
    excludeLeftSideNearZ?: number,
    excludeRightSideNearZ?: number,
  ) => {
    const step = 4.6;
    for (let z = zStart; z >= zEnd; z -= step) {
      // Compute INDEPENDENT left & right outermost extents including off-axis secret platforms & switch bridges!
      let trackY = baseY;
      let leftHalfSpan = 3.8;
      let rightHalfSpan = 3.8;
      let foundPlat = false;
      for (const p of def.platforms) {
        if (Math.abs(p.x - centerX) > 16) continue;
        if (z <= p.z + p.d * 0.5 + 2.6 && z >= p.z - p.d * 0.5 - 2.6) {
          const ampX = p.kind === 'moving' && p.moveAxis === 'x' ? Math.abs(p.moveAmp ?? 0) : 0;
          const pLeftEdge = centerX - (p.x - p.w * 0.5 - ampX);
          const pRightEdge = p.x + p.w * 0.5 + ampX - centerX;
          leftHalfSpan = Math.max(leftHalfSpan, pLeftEdge);
          rightHalfSpan = Math.max(rightHalfSpan, pRightEdge);
          trackY = p.y + p.h * 0.5;
          foundPlat = true;
        }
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
        const edgeX = centerX + side * (span + (foundPlat ? 1.55 : 2.35));
        const bankBlockW = 3.8 + rng() * 1.4;
        const bankCenterX = edgeX + side * (bankBlockW * 0.5 + 0.15);

        // Final hard AABB guard: never clip ANY platform, secret ledge, or switch bridge!
        if (overlapsAnyPlatformXZ(bankCenterX, z, bankBlockW * 0.5, (step + 0.8) * 0.5, def.platforms, 0.85)) {
          continue;
        }

        const bankBlockH = 5.4 + rng() * 2.2;
        const bankBlockY = trackY - 1.1;
        const bankTopY = bankBlockY + bankBlockH * 0.5;

        // 1. Stepped grassy/stone earthen canyon shelf hugging the corridor wall
        const bankBlock = new THREE.Mesh(
          new THREE.BoxGeometry(bankBlockW, bankBlockH, step + 0.8),
          pal.useFoliage && Math.floor(Math.abs(z)) % 2 === 0 ? mats.cliff : mats.stone,
        );
        bankBlock.position.set(bankCenterX, bankBlockY, z);
        bankBlock.frustumCulled = false;
        decoGroup.add(bankBlock);

        if (pal.useFoliage) {
          const turf = new THREE.Mesh(
            new THREE.BoxGeometry(bankBlockW + 0.25, 0.56, step + 0.9),
            mats.grassTop,
          );
          turf.position.set(bankCenterX, bankTopY + 0.06, z);
          decoGroup.add(turf);

          // Overhanging jagged grass skirt facing straight onto the path!
          const skirt = new THREE.Mesh(
            new THREE.PlaneGeometry(step + 0.9, 1.25),
            mats.grassSkirt,
          );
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
              new THREE.BoxGeometry(5.2, backH, step + 1.4),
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
          if (def.theme === 'toxic' && rng() > 0.45) {
            const pipe = new THREE.Mesh(
              new THREE.CylinderGeometry(0.45, 0.45, 5.2, 6),
              mats.iron,
            );
            pipe.position.set(edgeX + side * 1.5, bankTopY + 1.8, z);
            decoGroup.add(pipe);
            const drip = new THREE.Mesh(
              new THREE.BoxGeometry(0.42, 4.2, 0.42),
              mats.slime,
            );
            drip.position.set(edgeX + side * 0.95, bankTopY - 0.2, z);
            decoGroup.add(drip);
          } else if (def.theme === 'machinery' && rng() > 0.35) {
            const strut = new THREE.Mesh(
              new THREE.BoxGeometry(0.85, 8.8, 0.85),
              mats.iron,
            );
            strut.position.set(edgeX + side * 1.4, bankTopY + 3.1, z);
            decoGroup.add(strut);
            if (rng() > 0.55) {
              const gear = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.35, 8), mats.wheel);
              gear.rotation.z = Math.PI / 2;
              gear.position.set(edgeX + side * 1.85, bankTopY + 2.4, z);
              decoGroup.add(gear);
            }
          } else if (def.theme === 'castle' && rng() > 0.35) {
            const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 7.6, 1.3), mats.stone);
            pillar.position.set(edgeX + side * 1.55, bankTopY + 2.4, z);
            decoGroup.add(pillar);
            const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mats.pitAccent);
            crystal.position.set(edgeX + side * 0.92, bankTopY + 1.4, z);
            decoGroup.add(crystal);
          } else if (def.theme === 'volcano' && rng() > 0.35) {
            const spireH = 4.6 + rng() * 2.8;
            const spire = new THREE.Mesh(new THREE.ConeGeometry(1.25, spireH, 5), mats.cliff);
            spire.position.set(edgeX + side * 1.85, bankTopY + spireH * 0.35 - 0.4, z);
            decoGroup.add(spire);
            const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mats.pitAccent);
            ember.position.set(edgeX + side * 1.05, bankTopY + 0.12, z);
            decoGroup.add(ember);
          }
        }
      }
    }
  };

  // Section 1: keep left/right opening near 2D turnZ clear
  populateZCorridor(
    0,
    4,
    turnZ + 6,
    0,
    dir2d < 0 ? turnZ : undefined,
    dir2d > 0 ? turnZ : undefined,
  );

  // Section 3: from after 2D turnZ down past goal
  populateZCorridor(
    goalX,
    turnZ - 6,
    def.goalZ - 8,
    def.goalY ?? 2.2,
    dir2d > 0 ? turnZ : undefined,
    dir2d < 0 ? turnZ : undefined,
  );

  // Section 2 (2D side-view trench backdrop): lush temple walls, giant ferns, magenta flowers, carved Mayan stone wheels!
  if (camZone) {
    const xStart = Math.min(camZone.xMin, camZone.xMax) - 2;
    const xEnd = Math.max(camZone.xMin, camZone.xMax) + 2;
    const backZ = turnZ - 3.6;
    for (let x = xStart; x <= xEnd; x += 4.5) {
      let localY = 1.2;
      for (const p of def.platforms) {
        if (Math.abs(p.z - turnZ) < 3.5 && x >= p.x - p.w * 0.5 - 2 && x <= p.x + p.w * 0.5 + 2) {
          localY = p.y + p.h * 0.5;
        }
      }
      if (pal.useFoliage) {
        const fern = buildLowPolyFernCluster(mats, pal.useMagenta && rng() > 0.65, rng, 1.15 + rng() * 0.45);
        fern.position.set(x, localY + 0.6, backZ + 0.4);
        decoGroup.add(fern);

        if (rng() > 0.45) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(1.45 + rng() * 0.4, 1.45 + rng() * 0.4, 0.38, 10), mats.wheel);
          wheel.rotation.x = Math.PI / 2;
          wheel.position.set(x + (rng() - 0.5) * 1.6, localY + 3.1 + rng() * 1.3, backZ - 0.15);
          decoGroup.add(wheel);
        }
        if (rng() > 0.5) {
          const palm = buildLowPolyPalm(mats, rng, rng() > 0.5 ? 1 : -1, 1.05 + rng() * 0.3);
          palm.position.set(x + (rng() - 0.5) * 2.0, localY - 0.3, backZ + 0.1);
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
 * Adds dense serrated grass skirts, leaning palms, boulders & magenta tropical blooms along Up The Creek banks.
 */
function decorateUpTheCreekEdges(
  def: StageDef,
  mats: EnvMaterials,
  group: THREE.Group,
  rng: () => number,
): void {
  for (let z = 8; z >= def.goalZ - 10; z -= 5.2) {
    const waterY = z > -58.5 ? 1.05 : z > -152.0 ? -0.92 : -2.42;
    for (const side of [-1, 1] as const) {
      const wave = Math.sin(z * 0.055 + side * 0.7) * 0.9;
      const bx = side * 12.2 + wave;
      const by = waterY + 2.15;

      const skirt = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.1), mats.grassSkirt);
      skirt.position.set(side * 10.6 + wave, waterY + 1.85, z);
      skirt.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      group.add(skirt);

      const fern = buildLowPolyFernCluster(mats, side < 0 && rng() > 0.52, rng, 1.15 + rng() * 0.4, -side);
      fern.position.set(bx, by + 0.1, z);
      group.add(fern);

      if (rng() > 0.48) {
        const palm = buildLowPolyPalm(mats, rng, -side, 1.0 + rng() * 0.35);
        palm.position.set(bx + side * 1.4, by, z + (rng() - 0.5) * 1.8);
        group.add(palm);
      }
      if (rng() > 0.62) {
        const rock = buildChunkyBoulder(mats, 'ruins', rng, 1.15 + rng() * 0.6, true);
        rock.position.set(bx - side * 1.2, waterY + 0.25, z + 1.2);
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
