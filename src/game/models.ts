import * as THREE from 'three';
import { createPs1Material } from './ps1Shader';
import { loadCrashGlbRig, type CrashGlbRig } from './crashGlb';
import { computeOpaqueBounds, keyWhiteBackgroundAlpha } from './crashRigMath';
import type { Ps1TextureSet } from './textures';
import type { BonusTokenKind, BossKind, CrateKind, EnemyKind, HazardKind, PropDef } from './types';

let cachedWumpaSpriteTex: THREE.CanvasTexture | null = null;
let cachedBrazierTopTex: THREE.CanvasTexture | null = null;
let cachedFireSpriteFrames: THREE.CanvasTexture[] | null = null;

/**
 * Generates the shallow olive-gold scorched octagonal brazier dish interior texture
 * matching Crash 1 Sunset Vista reference photos (dark bronze rim -> ochre/olive glow -> soot center pit).
 */
export function getPs1BrazierTopTexture(): THREE.CanvasTexture {
  if (cachedBrazierTopTex) return cachedBrazierTopTex;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const grad = ctx.createRadialGradient(cx, cy, 1.5, cx, cy, size * 0.52);
    grad.addColorStop(0.0, '#170d04');
    grad.addColorStop(0.16, '#2b1906');
    grad.addColorStop(0.28, '#5a430c');
    grad.addColorStop(0.52, '#a8941e');
    grad.addColorStop(0.72, '#bda824');
    grad.addColorStop(0.84, '#6e5415');
    grad.addColorStop(0.95, '#3d220a');
    grad.addColorStop(1.0, '#2a1606');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle crisp PS1 mottled soot/ash variation across the olive dish
    for (let y = 0; y < size; y += 2) {
      for (let x = 0; x < size; x += 2) {
        const dx = (x + 1 - cx) / (size * 0.5);
        const dy = (y + 1 - cy) / (size * 0.5);
        const r = Math.hypot(dx, dy);
        if (r > 0.14 && r < 0.86) {
          const n = Math.sin(x * 0.45 + y * 0.72) * Math.cos(x * 0.61 - y * 0.37);
          if (n > 0.48) {
            ctx.fillStyle = 'rgba(235, 220, 75, 0.16)';
            ctx.fillRect(x, y, 2, 2);
          } else if (n < -0.52) {
            ctx.fillStyle = 'rgba(26, 16, 4, 0.22)';
            ctx.fillRect(x, y, 2, 2);
          }
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedBrazierTopTex = tex;
  return tex;
}

/**
 * Generates 6 crisp, narrow, tall animated 2D PS1 pixel-art flame sprite frames
 * (white-yellow hot core -> bright yellow -> orange -> crimson jagged licking tips)
 * closely matching the iconic Sunset Vista brazier flames.
 */
function getPs1FireSpriteFrames(): THREE.CanvasTexture[] {
  if (cachedFireSpriteFrames) return cachedFireSpriteFrames;
  const W = 24;
  const H = 40;
  const frameCount = 6;
  const frames: THREE.CanvasTexture[] = [];

  for (let f = 0; f < frameCount; f++) {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W, H);
      const phase = (f / frameCount) * Math.PI * 2;

      for (let y = 0; y < H; y++) {
        // v = 0 at flame base (bottom), v = 1 at top tip
        const v = 1 - y / (H - 1);
        for (let x = 0; x < W; x++) {
          const u = (x - (W - 1) * 0.5) / ((W - 1) * 0.5); // -1..1

          // Two bold asymmetric flickering tongues (tall slender left tongue + slightly shorter right tongue)
          const swayL = Math.sin(v * 5.2 - phase) * 0.13 + Math.cos(v * 8.4 + phase * 2) * 0.04;
          const swayR = Math.sin(v * 5.8 - phase + 1.8) * 0.11 + Math.sin(v * 10.2 - phase) * 0.03;
          const cL = -0.24 + swayL * (0.2 + v * 0.9);
          const cR = 0.28 + swayR * (0.2 + v * 0.9);

          const wL = (1 - Math.pow(Math.max(0, v), 0.95)) * 0.62 + (v < 0.18 ? 0.08 : 0);
          const wR = (1 - Math.pow(Math.max(0, v / 0.88), 0.92)) * 0.5 + (v < 0.14 ? 0.06 : 0);

          const hL = 1 - Math.abs(u - cL) / Math.max(0.001, wL);
          const hR = v <= 0.88 ? 1 - Math.abs(u - cR) / Math.max(0.001, wR) : 0;

          // Strong uniting base mass so the flame sits firmly in the olive-gold brazier pit
          const baseBridge = v < 0.48 ? (1 - Math.abs(u) / Math.max(0.001, 0.78 * (1 - v * 1.15))) * 1.0 : 0;

          // Crisp vertical PS1 pixel-licking edges (tighter, less speckled noise)
          const jag =
            Math.sin(y * 0.92 + x * 0.65 - phase * 2.0) * 0.14 +
            Math.cos(y * 1.45 - x * 0.9 + phase) * 0.08;

          const heat = Math.max(hL, hR, baseBridge) + jag * (0.18 + v * 0.65) - v * 0.14;

          // Small crisp bright ember sparks resting right on the brazier base rim
          const baseSpark = v < 0.09 && Math.abs(u) < 0.74 && Math.sin(x * 2.3 + f * 1.7 + y) > 0.42;

          if (heat > 0.14 || baseSpark) {
            // Color ramp matching Crash 1 Sunset Vista reference: white-yellow core -> bright yellow -> fiery orange -> crimson-red tips
            if (heat > 0.62 && v < 0.62) {
              ctx.fillStyle = '#fffb9c';
            } else if (heat > 0.42 && v < 0.76) {
              ctx.fillStyle = '#ffe51e';
            } else if (heat > 0.27 && v < 0.88) {
              ctx.fillStyle = '#ff7e0e';
            } else if (heat > 0.18 || baseSpark) {
              ctx.fillStyle = v > 0.35 ? '#ec2616' : '#ff5508';
            } else {
              ctx.fillStyle = '#c41814';
            }
            ctx.fillRect(x, y, 1, 1);
          }
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    frames.push(tex);
  }

  cachedFireSpriteFrames = frames;
  return frames;
}

function drawFallbackWumpaCanvas(ctx: CanvasRenderingContext2D, size: number): void {
  const px = size / 16;
  ctx.clearRect(0, 0, size, size);
  const rows = [
    '.....GGGGG......',
    '......GGGGGG....',
    '......GGBBGG....',
    '....RRRRRRGGR...',
    '..OORRRRRRGGGR..',
    '.OORRRRRRRRGRRR.',
    '.YYOORRRRRRRRRR.',
    'YYYOORRRRRROORR.',
    'YYYYOORRRROOORR.',
    'YYYYYYOOOOOOORR.',
    '.YYYYYYOOOOOOR..',
    '..YYYYYYOOOOG...',
    '...YYYYYYOOGG...',
    '....BBBBBBBB....',
    '......BBBB......',
    '................',
  ];
  const pal: Record<string, string> = {
    R: '#e6221c',
    O: '#ff8a14',
    Y: '#ffe224',
    G: '#1f6e18',
    B: '#3a2208',
  };
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const ch = rows[y][x];
      if (ch === '.' || !pal[ch]) continue;
      ctx.fillStyle = pal[ch];
      ctx.fillRect(x * px, y * px, Math.ceil(px), Math.ceil(px));
    }
  }
}

export function getWumpaSpriteTexture(): THREE.CanvasTexture {
  if (cachedWumpaSpriteTex) return cachedWumpaSpriteTex;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    drawFallbackWumpaCanvas(ctx, 64);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedWumpaSpriteTex = tex;

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (w <= 0 || h <= 0) return;

      const tmpCanvas = document.createElement('canvas');
      tmpCanvas.width = w;
      tmpCanvas.height = h;
      const tmpCtx = tmpCanvas.getContext('2d');
      if (!tmpCtx) return;

      tmpCtx.clearRect(0, 0, w, h);
      tmpCtx.drawImage(img, 0, 0, w, h);
      const imageData = tmpCtx.getImageData(0, 0, w, h);
      keyWhiteBackgroundAlpha(imageData.data, w, h, 232, 28);
      tmpCtx.putImageData(imageData, 0, 0);

      const bounds = computeOpaqueBounds(imageData.data, w, h, 16);
      const pad = 2;
      const sq = Math.max(bounds.w, bounds.h) + pad * 2;
      canvas.width = sq;
      canvas.height = sq;
      const dstCtx = canvas.getContext('2d');
      if (!dstCtx) return;
      dstCtx.imageSmoothingEnabled = false;
      dstCtx.clearRect(0, 0, sq, sq);
      const ox = Math.floor((sq - bounds.w) / 2);
      const oy = Math.floor((sq - bounds.h) / 2);
      dstCtx.drawImage(tmpCanvas, bounds.x, bounds.y, bounds.w, bounds.h, ox, oy, bounds.w, bounds.h);
      tex.needsUpdate = true;
    };
    img.src = './assets/aistudio/image_9e4aa530.png';
  }

  return tex;
}

function toFacetedTriangles(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo;
  nonIndexed.computeVertexNormals();
  return nonIndexed;
}

function createTaperedPrism(
  rBottom: number,
  rTop: number,
  height: number,
  sides = 6,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(rTop, rBottom, height, sides, 1);
  return toFacetedTriangles(geo);
}

// Helper to build a sculpted polygon mesh directly from vertex triangles
function buildPolygonMesh(
  verts: number[],
  mat: THREE.Material,
): THREE.Mesh {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildDetailedVenusFlytrapGroup(namePrefix = 'flytrap'): THREE.Group {
  const g = new THREE.Group();

  // Rich jungle palette: emerald-purple ribbed stalk, bulbous chewable belly calyx, scarlet-crimson jaw interiors, golden nectar bounce pad, interlocking fangs!
  const stemMat = createPs1Material({ color: 0x266a35, roughness: 0.72 });
  const ribMat = createPs1Material({ color: 0x5c1d5e, roughness: 0.68 });
  const leafMat = createPs1Material({ color: 0x1a7f24, roughness: 0.74 });
  const outerJawMat = createPs1Material({ color: 0x227824, roughness: 0.64 });
  const rimMat = createPs1Material({ color: 0x691822, roughness: 0.56 });
  const innerRedMat = createPs1Material({
    color: 0xe61c2c,
    emissive: 0x6e0810,
    emissiveIntensity: 0.42,
    roughness: 0.38,
  });
  const gulletMat = createPs1Material({
    color: 0x45050b,
    emissive: 0x260205,
    emissiveIntensity: 0.25,
    roughness: 0.6,
  });
  const nectarMat = createPs1Material({
    color: 0xfde047,
    emissive: 0xd97706,
    emissiveIntensity: 0.65,
    roughness: 0.3,
  });
  const toothMat = createPs1Material({ color: 0xf8fafc, roughness: 0.28 });
  const rippleMat = createPs1Material({
    color: 0xbef2ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.28,
    transparent: true,
    opacity: 0.55,
  });

  // Base water-surface ripple ring + 4 spreading tapered vine roots
  const ripple = new THREE.Mesh(
    toFacetedTriangles(new THREE.RingGeometry(0.62, 0.92, 12)),
    rippleMat,
  );
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.y = 0.03;
  g.add(ripple);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.35;
    const rootArm = new THREE.Group();
    rootArm.rotation.y = a;
    const vine = new THREE.Mesh(createTaperedPrism(0.14, 0.04, 1.05, 5), stemMat);
    vine.rotation.z = Math.PI / 2 - 0.12;
    vine.position.set(0.55, 0.06, 0);
    const frond = new THREE.Mesh(
      toFacetedTriangles(new THREE.ConeGeometry(0.28, 0.72, 4)),
      leafMat,
    );
    frond.rotation.z = -Math.PI / 2 + 0.28;
    frond.scale.set(0.45, 1.0, 1.15);
    frond.position.set(0.58, 0.16, 0);
    frond.castShadow = true;
    rootArm.add(vine, frond);
    g.add(rootArm);
  }

  // Thick segmented curved stalk rising from base
  const lowerStalk = new THREE.Mesh(createTaperedPrism(0.30, 0.22, 0.42, 7), stemMat);
  lowerStalk.position.set(0, 0.21, 0);
  lowerStalk.castShadow = true;
  const collarRing = new THREE.Mesh(toFacetedTriangles(new THREE.TorusGeometry(0.24, 0.055, 5, 8)), ribMat);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.set(0, 0.40, 0);
  g.add(lowerStalk, collarRing);

  const headPivot = new THREE.Group();
  headPivot.name = `${namePrefix}Head`;
  headPivot.position.set(0, 0.56, 0);

  // Bulbous calyx/belly (scales up comically while chewing Crash!)
  const bellyGroup = new THREE.Group();
  bellyGroup.name = `${namePrefix}Belly`;
  const calyxBulb = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.40, 0)), stemMat);
  calyxBulb.scale.set(1.04, 0.88, 1.04);
  calyxBulb.castShadow = true;
  bellyGroup.add(calyxBulb);

  for (let s = 0; s < 6; s++) {
    const sa = (s / 6) * Math.PI * 2;
    const stripe = new THREE.Mesh(createTaperedPrism(0.06, 0.03, 0.44, 4), ribMat);
    stripe.position.set(Math.cos(sa) * 0.34, -0.02, Math.sin(sa) * 0.34);
    stripe.rotation.y = -sa;
    stripe.rotation.z = 0.22;
    bellyGroup.add(stripe);
  }
  headPivot.add(bellyGroup);

  // Sepal collar flare + crimson gullet + glowing golden-yellow spring bounce tongue
  for (let k = 0; k < 5; k++) {
    const ka = (k / 5) * Math.PI * 2;
    const sepal = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.18, 0.54, 4)), leafMat);
    sepal.position.set(Math.cos(ka) * 0.36, 0.08, Math.sin(ka) * 0.36);
    sepal.rotation.y = -ka;
    sepal.rotation.z = -1.15;
    sepal.scale.set(0.55, 1.0, 1.25);
    headPivot.add(sepal);
  }

  const gullet = new THREE.Mesh(createTaperedPrism(0.28, 0.36, 0.22, 8), gulletMat);
  gullet.position.y = 0.20;
  const nectarPad = new THREE.Mesh(toFacetedTriangles(new THREE.OctahedronGeometry(0.23, 0)), nectarMat);
  nectarPad.scale.set(1.15, 0.65, 1.15);
  nectarPad.position.y = 0.28;
  headPivot.add(gullet, nectarPad);

  // 3 wide sculpted bi-curved jaws with crimson-velvet interior + 7 sharp fangs each!
  for (let j = 0; j < 3; j++) {
    const angleY = (j / 3) * Math.PI * 2 + Math.PI / 6;
    const jawArm = new THREE.Group();
    jawArm.rotation.y = angleY;

    const jawHinge = new THREE.Group();
    jawHinge.name = `${namePrefix}Jaw${j}`;
    jawHinge.position.set(0, 0.14, 0.22);
    jawHinge.rotation.x = 0.98;

    // Wide cupped outer shell (3 overlapping ribs forming an unmistakable cupped pod!)
    for (const [ox, ang, scY, scX] of [
      [0, 0, 1.05, 0.72],
      [-0.28, 0.24, 0.88, 0.42],
      [0.28, -0.24, 0.88, 0.42],
    ] as const) {
      const lobeOuter = new THREE.Mesh(
        toFacetedTriangles(new THREE.CylinderGeometry(0.12, 0.42, 1.02 * scY, 5)),
        outerJawMat,
      );
      lobeOuter.scale.set(scX, 1.0, 0.24);
      lobeOuter.position.set(ox, 0.48 * scY, 0.06);
      lobeOuter.rotation.z = ang;
      lobeOuter.castShadow = true;
      jawHinge.add(lobeOuter);

      const lobeRed = new THREE.Mesh(
        toFacetedTriangles(new THREE.CylinderGeometry(0.10, 0.36, 0.96 * scY, 5)),
        innerRedMat,
      );
      lobeRed.scale.set(scX * 0.9, 1.0, 0.16);
      lobeRed.position.set(ox, 0.47 * scY, -0.02);
      lobeRed.rotation.z = ang;
      jawHinge.add(lobeRed);
    }

    // Crimson-maroon outer lip ridge + tip crown
    const lipBar = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.86, 0.11, 0.16)), rimMat);
    lipBar.position.set(0, 0.96, 0.0);
    const tipHood = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.46, 0.38, 4)), rimMat);
    tipHood.scale.set(1.12, 1.0, 0.28);
    tipHood.position.set(0, 1.08, 0.0);
    jawHinge.add(lipBar, tipHood);

    // 7 crisp curving white fangs lining the jaw mouth rim
    for (let t = -3; t <= 3; t++) {
      const u = t / 3;
      const tooth = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.056, 0.24 - Math.abs(u) * 0.05, 4)), toothMat);
      tooth.position.set(u * 0.44, 0.96 - u * u * 0.24, -0.09);
      tooth.rotation.x = -Math.PI * 0.38;
      tooth.rotation.z = -u * 0.22;
      jawHinge.add(tooth);
    }

    jawArm.add(jawHinge);
    headPivot.add(jawArm);
  }

  g.add(headPivot);
  return g;
}

export interface BandicootRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  grinGroup: THREE.Group;
  scaredMouthGroup: THREE.Group;
  shockMouthGroup: THREE.Group;
  browL: THREE.Group;
  browR: THREE.Group;
  eyeL: THREE.Mesh;
  eyeR: THREE.Mesh;
  pupilL: THREE.Mesh;
  pupilR: THREE.Mesh;
  idleWumpa: THREE.Group;
  spinTornado: THREE.Group;
  angelWingL: THREE.Group;
  angelWingR: THREE.Group;
  angelHalo: THREE.Mesh;
  angelHarp: THREE.Group;
  flyingShoes: THREE.Group;
  charredOverlay: THREE.Group;
  charredSoot: THREE.Mesh;
  charredBootL: THREE.Group;
  charredBootR: THREE.Group;
  charredEyeL: THREE.Group;
  charredEyeR: THREE.Group;
  charredStarL: THREE.Mesh;
  charredStarR: THREE.Mesh;
  charredStandingBody: THREE.Group;
  charredRealEyes: THREE.Group;
  skeletonGroup: THREE.Group;
  skeletonSprite: THREE.Sprite | null;
  electricShockFx: THREE.Group;
  electricWaveA: THREE.Mesh;
  electricWaveB: THREE.Mesh;
  flameFx: THREE.Group;
  acidFx: THREE.Group;
  acidPuddle: THREE.Mesh;
  acidSkull: THREE.Group;
  tombstoneGroup: THREE.Group;
  slicedUpperHalf: THREE.Group;
  slicedHead: THREE.Group;
  slicedEyeL: THREE.Mesh;
  slicedEyeR: THREE.Mesh;
  slicedLowerHalf: THREE.Group;
  slicedLegL: THREE.Group;
  slicedLegR: THREE.Group;
  drowningFx: THREE.Group;
  drownSplashRing: THREE.Mesh;
  drownSplashRingOuter: THREE.Mesh;
  eatenFlytrapRig: THREE.Group;
  eatenBurpCloud: THREE.Group;
  hitFlashMaterials: THREE.MeshStandardMaterial[];
  proceduralBodyMeshes: THREE.Object3D[];
  glbRig: CrashGlbRig | null;
  expr: 'grin' | 'scared' | 'shock' | 'spin';
}

export function setBandicootExpression(
  rig: BandicootRig,
  expr: 'grin' | 'scared' | 'shock' | 'spin',
): void {
  rig.expr = expr;
  rig.grinGroup.visible = expr === 'grin';
  rig.scaredMouthGroup.visible = expr === 'scared' || expr === 'spin';
  rig.shockMouthGroup.visible = expr === 'shock';

  if (expr === 'spin') {
    // Authentic PS1 tornado spin grimace: squinted slit eyes, tense brows, clenched teeth (image_7fbeef24.png)
    rig.eyeL.scale.set(1.22, 1.0, 0.34);
    rig.eyeR.scale.set(1.22, 1.0, 0.34);
    rig.pupilL.scale.set(0.85, 0.32, 1.0);
    rig.pupilR.scale.set(0.85, 0.32, 1.0);
    rig.browL.rotation.z = -0.26;
    rig.browR.rotation.z = 0.26;
    rig.browL.position.y = 0.31;
    rig.browR.position.y = 0.31;
  } else if (expr === 'scared') {
    // Classic wide terrified Crash eyes + pinched V-brows + clenched bared teeth (image_eed68f31.png!)
    rig.eyeL.scale.set(1.12, 1.0, 1.72);
    rig.eyeR.scale.set(1.12, 1.0, 1.72);
    rig.pupilL.scale.set(0.75, 0.75, 1.0);
    rig.pupilR.scale.set(0.75, 0.75, 1.0);
    rig.browL.rotation.z = -0.34;
    rig.browR.rotation.z = 0.34;
    rig.browL.position.y = 0.38;
    rig.browR.position.y = 0.38;
  } else if (expr === 'shock') {
    rig.eyeL.scale.set(1.25, 1.0, 1.9);
    rig.eyeR.scale.set(1.25, 1.0, 1.9);
    rig.pupilL.scale.set(0.65, 0.65, 1.0);
    rig.pupilR.scale.set(0.65, 0.65, 1.0);
    rig.browL.rotation.z = 0.28;
    rig.browR.rotation.z = -0.28;
    rig.browL.position.y = 0.42;
    rig.browR.position.y = 0.42;
  } else {
    rig.eyeL.scale.set(0.95, 1.0, 1.55);
    rig.eyeR.scale.set(0.95, 1.0, 1.55);
    rig.pupilL.scale.set(1, 1, 1);
    rig.pupilR.scale.set(1, 1, 1);
    rig.browL.rotation.z = 0;
    rig.browR.rotation.z = 0;
    rig.browL.position.y = 0.36;
    rig.browR.position.y = 0.36;
  }
}

export function createBandicootModel(skeletonSilhouetteTex?: THREE.Texture): BandicootRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const furMat = createPs1Material({ color: 0xf9540a, roughness: 0.78 });
  const furDarkMat = createPs1Material({ color: 0xbd3304, roughness: 0.84 });
  const bellyMat = createPs1Material({ color: 0xffab1c, roughness: 0.82 });
  const muzzleMat = createPs1Material({ color: 0xf5b8ac, roughness: 0.76 });
  const tongueMat = createPs1Material({ color: 0xd62424, roughness: 0.62 });
  const shortsMat = createPs1Material({ color: 0x0f329c, roughness: 0.78 });
  const cuffMat = createPs1Material({ color: 0x1b6eff, roughness: 0.78 });
  const drawstringMat = createPs1Material({ color: 0x9ec0f5, roughness: 0.65 });
  const gloveMat = createPs1Material({ color: 0x5c230f, roughness: 0.52, metalness: 0.08 });
  const shoeMat = createPs1Material({ color: 0x78121a, roughness: 0.68 });
  const soleMat = createPs1Material({ color: 0xe8e9e4, roughness: 0.72 });
  const laceMat = createPs1Material({ color: 0xf7f8fa, roughness: 0.55 });
  const eyeletMat = createPs1Material({ color: 0xd9c282, roughness: 0.35, metalness: 0.55 });
  const eyeMat = createPs1Material({ color: 0xffffff, roughness: 0.35 });
  const irisGreenMat = createPs1Material({
    color: 0x16a34a,
    emissive: 0x052e16,
    emissiveIntensity: 0.18,
    roughness: 0.25,
  });
  const noseMat = createPs1Material({ color: 0x14141c, roughness: 0.24, metalness: 0.1 });
  const darkMat = createPs1Material({ color: 0x101017, roughness: 0.62 });
  const browMat = createPs1Material({ color: 0x331608, roughness: 0.82 });
  const spikeMat = createPs1Material({ color: 0xe02c0f, roughness: 0.75 });
  const innerEarMat = createPs1Material({ color: 0x220d08, roughness: 0.85 });

  // 1. HYBRID PS1 + REMAKE V-TAPERED TORSO (broad furry chest/shoulders, tapered waist, ochre belly & diamond navel)
  const torso = new THREE.Mesh(createTaperedPrism(0.17, 0.43, 0.78, 9), furMat);
  torso.position.y = 0.96;
  torso.scale.set(1.16, 1.0, 0.70);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const collar = new THREE.Mesh(createTaperedPrism(0.38, 0.24, 0.24, 8), furMat);
  collar.position.y = 1.40;
  collar.scale.set(1.12, 1.0, 0.72);
  bodyGroup.add(collar);

  // Subtle darker chest/shoulder fur warmth seamlessly matched to torso taper
  const chestFurShade = new THREE.Mesh(createTaperedPrism(0.28, 0.40, 0.36, 9), furDarkMat);
  chestFurShade.position.set(0, 1.18, 0.015);
  chestFurShade.scale.set(1.14, 1.0, 0.68);
  bodyGroup.add(chestFurShade);

  for (const side of [-1, 1] as const) {
    const shTuft = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.085, 0.19, 5)), furDarkMat);
    shTuft.position.set(side * 0.41, 1.28, -0.01);
    shTuft.rotation.z = side * -1.88;
    bodyGroup.add(shTuft);
  }

  // Warm Golden-Ochre Belly Patch + Classic Dark Diamond Navel
  const belly = new THREE.Mesh(createTaperedPrism(0.135, 0.27, 0.67, 7), bellyMat);
  belly.position.set(0, 0.94, 0.135);
  belly.scale.set(0.96, 1.0, 0.45);
  bodyGroup.add(belly);

  const navel = new THREE.Mesh(toFacetedTriangles(new THREE.OctahedronGeometry(0.046, 0)), browMat);
  navel.position.set(0, 0.68, 0.23);
  navel.scale.set(0.82, 1.2, 0.42);
  bodyGroup.add(navel);

  // 2. ROYAL BLUE DENIM SHORTS WITH REMAKE DRAWSTRING BOW + PS1 ROLLED SKY-BLUE CUFFS + HIGH-TOP LACED SNEAKERS
  const pelvis = new THREE.Mesh(createTaperedPrism(0.26, 0.21, 0.25, 8), shortsMat);
  pelvis.position.y = 0.54;
  pelvis.scale.set(1.06, 1, 0.82);
  pelvis.castShadow = true;
  bodyGroup.add(pelvis);

  // Tied drawstring bow at front waist (Remake detail, subtle scale)
  const knot = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.024, 0)), drawstringMat);
  knot.position.set(0, 0.625, 0.215);
  bodyGroup.add(knot);
  for (const s of [-1, 1] as const) {
    const loop = new THREE.Mesh(toFacetedTriangles(new THREE.TorusGeometry(0.028, 0.009, 4, 8)), drawstringMat);
    loop.position.set(s * 0.032, 0.63, 0.212);
    loop.rotation.z = s * 0.38;
    loop.rotation.y = s * 0.2;
    const cordEnd = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.008, 0.009, 0.068, 4)), drawstringMat);
    cordEnd.position.set(s * 0.018, 0.585, 0.218);
    cordEnd.rotation.z = s * -0.22;
    bodyGroup.add(loop, cordEnd);
  }

  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.19, 0.48, 0);

    const shortUpper = new THREE.Mesh(createTaperedPrism(0.155, 0.125, 0.20, 7), shortsMat);
    shortUpper.position.y = -0.10;
    leg.add(shortUpper);

    // Brighter sky-cobalt rolled cuffs at knees
    const shortCuff = new THREE.Mesh(createTaperedPrism(0.168, 0.155, 0.11, 8), cuffMat);
    shortCuff.position.y = -0.23;
    leg.add(shortCuff);

    const shin = new THREE.Mesh(createTaperedPrism(0.056, 0.075, 0.13, 6), furMat);
    shin.position.y = -0.31;
    leg.add(shin);

    // Oversized PS1/Remake Hybrid Maroon Sneakers with Rounded Toe Dome, 3 Curved White Laces, Eyelets & White Midsole
    const shoeAnkle = new THREE.Mesh(createTaperedPrism(0.138, 0.105, 0.16, 8), shoeMat);
    shoeAnkle.position.set(0, -0.39, 0.02);
    shoeAnkle.castShadow = true;
    leg.add(shoeAnkle);

    const tongueStripe = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.09, 0.16, 0.075)), laceMat);
    tongueStripe.position.set(0, -0.375, 0.125);
    leg.add(tongueStripe);

    const shoeBody = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.25, 0.13, 0.36)), shoeMat);
    shoeBody.position.set(0, -0.42, 0.06);
    shoeBody.castShadow = true;
    leg.add(shoeBody);

    const shoeToeDome = new THREE.Mesh(toFacetedTriangles(new THREE.SphereGeometry(0.145, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.55)), shoeMat);
    shoeToeDome.scale.set(0.95, 0.88, 1.32);
    shoeToeDome.position.set(0, -0.455, 0.21);
    shoeToeDome.castShadow = true;
    leg.add(shoeToeDome);

    // 3 Curved Thick White Shoelaces + Metallic Eyelets
    for (let li = 0; li < 3; li++) {
      const lace = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.019, 0.019, 0.16, 6)), laceMat);
      lace.rotation.z = Math.PI / 2;
      lace.position.set(0, -0.345 - li * 0.024, 0.125 + li * 0.052);
      leg.add(lace);
      for (const es of [-1, 1] as const) {
        const eyelet = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.015, 0.015, 0.02, 5)), eyeletMat);
        eyelet.position.set(es * 0.078, -0.345 - li * 0.024, 0.125 + li * 0.052);
        leg.add(eyelet);
      }
    }

    const sole = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.27, 0.06, 0.44)), soleMat);
    sole.position.set(0, -0.48, 0.09);
    leg.add(sole);

    const soleToe = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.138, 0.142, 0.06, 8)), soleMat);
    soleToe.position.set(0, -0.48, 0.26);
    leg.add(soleToe);

    const toeBumper = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.136, 0.138, 0.028, 8)), shoeMat);
    toeBumper.position.set(0, -0.46, 0.265);
    leg.add(toeBumper);

    leg.rotation.y = side * 0.18;
    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyGroup.add(leftLeg, rightLeg);

  // 3. LONG LANKY CURVED ARMS + REMAKE BROWN LEATHER FINGERLESS GLOVES WITH WRIST CUFFS
  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.44, 1.28, 0);

    const upper = new THREE.Mesh(createTaperedPrism(0.065, 0.095, 0.42, 7), furMat);
    upper.position.set(side * 0.11, -0.18, 0);
    upper.rotation.z = side * 0.30;
    upper.castShadow = true;
    arm.add(upper);

    const forearmFur = new THREE.Mesh(createTaperedPrism(0.075, 0.065, 0.22, 7), furMat);
    forearmFur.position.set(side * 0.17, -0.43, 0.02);
    forearmFur.rotation.z = side * -0.04;
    forearmFur.rotation.x = -0.12;
    arm.add(forearmFur);

    const gloveCuff = new THREE.Mesh(createTaperedPrism(0.096, 0.098, 0.18, 7), gloveMat);
    gloveCuff.position.set(side * 0.16, -0.57, 0.055);
    gloveCuff.rotation.z = side * -0.06;
    gloveCuff.rotation.x = -0.16;
    gloveCuff.castShadow = true;
    arm.add(gloveCuff);

    const glovePalm = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.155, 0)), gloveMat);
    glovePalm.position.set(side * 0.15, -0.74, 0.09);
    glovePalm.scale.set(0.95, 1.12, 1.22);
    glovePalm.castShadow = true;
    arm.add(glovePalm);

    const fingers = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.105, 0)), furMat);
    fingers.position.set(side * 0.13, -0.83, 0.11);
    fingers.scale.set(0.95, 1.05, 1.0);
    arm.add(fingers);

    const thumb = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.052, 0.15, 5)), furMat);
    thumb.position.set(side * 0.03, -0.73, 0.19);
    thumb.rotation.x = Math.PI / 2.2;
    thumb.rotation.z = side * 0.6;
    arm.add(thumb);

    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyGroup.add(leftArm, rightArm);

  // 4. HYBRID PS1 + REMAKE HEAD (sculpted faceted cranium, cheek tufts, bean black nose, wide smile + tongue, asymmetric green-iris eyes, thick brows, 4-spike mohawk!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.54, 0.04);
  bodyGroup.add(headGroup);

  const cranium = new THREE.Mesh(createTaperedPrism(0.28, 0.22, 0.44, 10), furMat);
  cranium.position.set(0, 0.14, -0.04);
  cranium.scale.set(1.06, 1, 0.98);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Fluffy Remake cheek-fur tufts flaring left & right
  for (const side of [-1, 1] as const) {
    const cheekTuftA = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.11, 0.24, 5)), furMat);
    cheekTuftA.position.set(side * 0.30, 0.04, 0.03);
    cheekTuftA.rotation.z = side * -1.35;
    const cheekTuftB = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.085, 0.20, 5)), furDarkMat);
    cheekTuftB.position.set(side * 0.29, -0.05, 0.01);
    cheekTuftB.rotation.z = side * -1.55;
    headGroup.add(cheekTuftA, cheekTuftB);
  }

  // Sculpted orange snout bridge tapering cleanly toward nose
  const snoutTop = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.175, 0.45, 7)), furMat);
  snoutTop.rotation.x = Math.PI / 2 - 0.14;
  snoutTop.position.set(0, 0.08, 0.27);
  snoutTop.scale.set(0.95, 1.0, 0.72);
  snoutTop.castShadow = true;
  headGroup.add(snoutTop);

  // Oversized glossy black oval/bean nose (Remake signature!)
  const nose = new THREE.Mesh(toFacetedTriangles(new THREE.SphereGeometry(0.102, 8, 6)), noseMat);
  nose.position.set(0, 0.105, 0.51);
  nose.scale.set(1.18, 0.88, 1.24);
  headGroup.add(nose);

  // Rounded Peach-Pink Muzzle & Smiling Cheek Pads framing the grin cleanly
  const jaw = new THREE.Mesh(createTaperedPrism(0.22, 0.295, 0.25, 9), muzzleMat);
  jaw.position.set(0, -0.09, 0.16);
  jaw.scale.set(1.24, 1.0, 0.94);
  headGroup.add(jaw);

  for (const side of [-1, 1] as const) {
    const cheekPad = new THREE.Mesh(toFacetedTriangles(new THREE.SphereGeometry(0.135, 7, 5)), muzzleMat);
    cheekPad.position.set(side * 0.225, -0.055, 0.235);
    cheekPad.scale.set(0.92, 0.95, 1.05);
    headGroup.add(cheekPad);
  }

  // Hybrid PS1 Wide Smile + Remake Open Upper-Teeth & Red Tongue Grin Framed Inside Cheeks
  const grinGroup = new THREE.Group();
  const grinBg = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.255, 0.205, 0.145, 9, 1, false, -0.78, 1.56)), darkMat);
  grinBg.position.set(0, -0.088, 0.17);
  grinBg.scale.set(1.06, 1.0, 0.96);
  grinGroup.add(grinBg);

  const grinTongue = new THREE.Mesh(toFacetedTriangles(new THREE.SphereGeometry(0.115, 7, 5)), tongueMat);
  grinTongue.position.set(0, -0.135, 0.305);
  grinTongue.scale.set(1.08, 0.42, 0.86);
  grinGroup.add(grinTongue);

  const grinTeeth = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.268, 0.238, 0.058, 9, 1, false, -0.76, 1.52)), eyeMat);
  grinTeeth.position.set(0, -0.052, 0.185);
  grinTeeth.scale.set(1.06, 1.0, 0.98);
  grinGroup.add(grinTeeth);

  const grinLowerTeeth = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.238, 0.205, 0.036, 9, 1, false, -0.64, 1.28)), eyeMat);
  grinLowerTeeth.position.set(0, -0.142, 0.185);
  grinLowerTeeth.scale.set(1.04, 1.0, 0.98);
  grinGroup.add(grinLowerTeeth);
  headGroup.add(grinGroup);

  // Scared Clenched-Teeth Grimace Mouth
  const scaredMouthGroup = new THREE.Group();
  scaredMouthGroup.visible = false;
  const scaredCavity = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.34, 0.16, 0.06)), darkMat);
  scaredCavity.position.set(0, -0.09, 0.345);
  const scaredTopTeeth = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.31, 0.065, 0.05)), eyeMat);
  scaredTopTeeth.position.set(0, -0.055, 0.365);
  const scaredBotTeeth = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.29, 0.058, 0.05)), eyeMat);
  scaredBotTeeth.position.set(0, -0.125, 0.365);
  const scaredSeam = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.32, 0.016, 0.055)), darkMat);
  scaredSeam.position.set(0, -0.09, 0.375);
  const scaredFangsL = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.042, 0.085, 3)), eyeMat);
  scaredFangsL.position.set(-0.115, -0.09, 0.372);
  const scaredFangsR = scaredFangsL.clone();
  scaredFangsR.position.x = 0.115;
  scaredMouthGroup.add(scaredCavity, scaredTopTeeth, scaredBotTeeth, scaredSeam, scaredFangsL, scaredFangsR);
  headGroup.add(scaredMouthGroup);

  // Tall Open Shock Mouth ("Uh-oh!" / electrocution)
  const shockMouthGroup = new THREE.Group();
  shockMouthGroup.visible = false;
  const shockHole = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.115, 0.095, 0.075, 8)), darkMat);
  shockHole.rotation.x = Math.PI / 2;
  shockHole.scale.set(0.95, 1.0, 1.38);
  shockHole.position.set(0, -0.10, 0.365);
  const shockTongue = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.10, 0.06, 0.05)), tongueMat);
  shockTongue.position.set(0, -0.155, 0.382);
  shockMouthGroup.add(shockHole, shockTongue);
  headGroup.add(shockMouthGroup);

  // Close-Set Plump Oval Eyes (slightly asymmetrical!) + Emerald Green Irises + Pupils + Catchlights + Thick Dark Brows
  let eyeL!: THREE.Mesh;
  let eyeR!: THREE.Mesh;
  let pupilL!: THREE.Mesh;
  let pupilR!: THREE.Mesh;
  let browL!: THREE.Group;
  let browR!: THREE.Group;

  for (const side of [-1, 1] as const) {
    const eyeRadius = side === -1 ? 0.096 : 0.087;
    const eyeGeo = toFacetedTriangles(new THREE.SphereGeometry(eyeRadius, 10, 8));
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.rotation.x = Math.PI / 2;
    eye.rotation.z = side * -0.12;
    eye.scale.set(0.95, 1.0, 1.55);
    eye.position.set(side * 0.094, 0.225, 0.195);
    headGroup.add(eye);

    const irisGeo = toFacetedTriangles(new THREE.CylinderGeometry(0.044, 0.044, 0.026, 10));
    irisGeo.rotateX(Math.PI / 2);
    const pupil = new THREE.Mesh(irisGeo, irisGreenMat);
    pupil.position.set(side * 0.070, 0.215, 0.268);

    const innerPupilGeo = toFacetedTriangles(new THREE.CylinderGeometry(0.024, 0.024, 0.028, 8));
    innerPupilGeo.rotateX(Math.PI / 2);
    const innerPupil = new THREE.Mesh(innerPupilGeo, darkMat);
    innerPupil.position.z = 0.004;
    pupil.add(innerPupil);

    const catchlight = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.015, 0.015, 0.030)), eyeMat);
    catchlight.position.set(-0.012, 0.013, 0.007);
    pupil.add(catchlight);
    headGroup.add(pupil);

    const browGroup = new THREE.Group();
    browGroup.position.set(side * 0.132, 0.365, 0.195);
    const browMain = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.225, 0.082, 0.12)), browMat);
    browMain.rotation.z = side * -0.24;
    browGroup.add(browMain);

    const browRidge = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.14, 0.068, 0.11)), browMat);
    browRidge.position.set(side * -0.04, 0.018, 0.01);
    browRidge.rotation.z = side * 0.10;
    browGroup.add(browRidge);

    const browSpike = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.068, 0.15, 4)), browMat);
    browSpike.position.set(side * 0.105, 0.01, -0.015);
    browSpike.rotation.z = side * -1.1;
    browGroup.add(browSpike);
    headGroup.add(browGroup);

    if (side === -1) {
      eyeL = eye;
      pupilL = pupil;
      browL = browGroup;
    } else {
      eyeR = eye;
      pupilR = pupil;
      browR = browGroup;
    }
  }

  // Idle 2.5D Wumpa fruit sprite prop (hidden until Crash does his Wumpa-toss idle animation!)
  const idleWumpa = new THREE.Group();
  idleWumpa.visible = false;
  const iwMat = new THREE.SpriteMaterial({
    map: getWumpaSpriteTexture(),
    transparent: true,
    alphaTest: 0.15,
    depthWrite: false,
  });
  const iwSprite = new THREE.Sprite(iwMat);
  iwSprite.name = 'wumpaSprite';
  iwSprite.scale.set(0.56, 0.56, 1);
  idleWumpa.add(iwSprite);
  bodyGroup.add(idleWumpa);

  // Big Pointed Ears with Dark-Brown Inner Hollows & Black Tips
  for (const side of [-1, 1] as const) {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.24, 0.34, -0.04);
    earGroup.rotation.z = side * -0.84;

    const earBody = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.142, 0.41, 5)), furMat);
    earBody.position.y = 0.16;
    earBody.castShadow = true;
    earGroup.add(earBody);

    const earTip = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.062, 0.15, 5)), darkMat);
    earTip.position.y = 0.355;
    earGroup.add(earTip);

    const innerEar = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.075, 0.27, 4)), innerEarMat);
    innerEar.position.set(0, 0.135, 0.058);
    earGroup.add(innerEar);

    headGroup.add(earGroup);
  }

  // Fluffy 4-Spike Hybrid Mohawk Tuft
  const spikeCfg = [
    { x: -0.02, y: 0.51, z: 0.03, rx: -0.10, rz: 0.14, r: 0.062, h: 0.39, mat: spikeMat },
    { x: 0.05, y: 0.48, z: -0.02, rx: -0.24, rz: -0.18, r: 0.058, h: 0.35, mat: furMat },
    { x: -0.08, y: 0.45, z: -0.07, rx: -0.42, rz: 0.28, r: 0.052, h: 0.30, mat: spikeMat },
    { x: 0.04, y: 0.42, z: -0.13, rx: -0.60, rz: -0.14, r: 0.048, h: 0.26, mat: furDarkMat },
  ];
  for (const sc of spikeCfg) {
    const spike = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(sc.r, sc.h, 5)), sc.mat);
    spike.position.set(sc.x, sc.y, sc.z);
    spike.rotation.set(sc.rx, 0, sc.rz);
    headGroup.add(spike);
  }

  // Authentic PS1 Spinning-Top Tornado Funnel (image_7fbeef24.png: narrow at feet, flaring wide into layered golden-white streaks around outstretched arms!)
  const spinTornado = new THREE.Group();
  spinTornado.visible = false;
  const coneMat = createPs1Material({
    color: 0xffc642,
    emissive: 0xff7700,
    emissiveIntensity: 0.72,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  coneMat.depthWrite = false;
  const ringMatA = createPs1Material({
    color: 0xffb326,
    emissive: 0xff6b00,
    emissiveIntensity: 0.9,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  ringMatA.depthWrite = false;
  const ringMatB = createPs1Material({
    color: 0xfff3b0,
    emissive: 0xffcf40,
    emissiveIntensity: 0.85,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
  });
  ringMatB.depthWrite = false;

  // Inner tapered tornado core narrowing sharply down toward sneakers
  const coreFunnel = new THREE.Mesh(
    toFacetedTriangles(new THREE.CylinderGeometry(1.16, 0.22, 1.48, 12, 1, true)),
    coneMat,
  );
  coreFunnel.position.y = 0.78;
  spinTornado.add(coreFunnel);

  // 7 staggered concentric motion-blur swirl arcs/ribbons flaring from shoes (y=0.18) up to shoulders (y=1.42)
  const bandSpecs = [
    { y: 0.20, rTop: 0.34, rBot: 0.20, h: 0.08, tilt: 0.14, arc: Math.PI * 1.65, gold: true },
    { y: 0.38, rTop: 0.46, rBot: 0.32, h: 0.09, tilt: -0.12, arc: Math.PI * 1.72, gold: false },
    { y: 0.58, rTop: 0.62, rBot: 0.48, h: 0.09, tilt: 0.16, arc: Math.PI * 1.55, gold: true },
    { y: 0.78, rTop: 0.82, rBot: 0.66, h: 0.10, tilt: -0.14, arc: Math.PI * 1.75, gold: false },
    { y: 0.98, rTop: 1.06, rBot: 0.88, h: 0.11, tilt: 0.11, arc: Math.PI * 1.6, gold: true },
    { y: 1.18, rTop: 1.28, rBot: 1.08, h: 0.12, tilt: -0.11, arc: Math.PI * 1.75, gold: false },
    { y: 1.36, rTop: 1.38, rBot: 1.18, h: 0.11, tilt: 0.09, arc: Math.PI * 1.45, gold: true },
  ];
  for (let i = 0; i < bandSpecs.length; i++) {
    const bs = bandSpecs[i];
    const band = new THREE.Mesh(
      toFacetedTriangles(
        new THREE.CylinderGeometry(bs.rTop, bs.rBot, bs.h, 14, 1, true, i * 0.9, bs.arc),
      ),
      bs.gold ? ringMatB : ringMatA,
    );
    band.position.y = bs.y;
    band.rotation.z = bs.tilt;
    band.name = `spinBand-${i}`;
    spinTornado.add(band);

    // Thin outer speed-streak torus halo at upper chest/arm sweep
    if (i >= 3) {
      const streak = new THREE.Mesh(
        toFacetedTriangles(new THREE.TorusGeometry(bs.rTop + 0.08, 0.026, 4, 14, Math.PI * 1.25)),
        i % 2 === 0 ? ringMatB : ringMatA,
      );
      streak.rotation.x = Math.PI / 2;
      streak.rotation.y = bs.tilt * 1.3;
      streak.rotation.z = i * 1.15;
      streak.position.y = bs.y + 0.02;
      streak.name = `spinStreak-${i}`;
      spinTornado.add(streak);
    }
  }

  // Twin orange-tan arm-blur sweeps around mid-torso height
  for (const s of [-1, 1] as const) {
    const blurFan = new THREE.Mesh(
      toFacetedTriangles(new THREE.ConeGeometry(0.32, 1.18, 4)),
      ringMatA,
    );
    blurFan.rotation.z = s * Math.PI / 2;
    blurFan.scale.set(0.28, 1.0, 1.15);
    blurFan.position.set(s * 0.64, 1.08, 0);
    spinTornado.add(blurFan);
  }
  root.add(spinTornado);

  // Authentic Angel Crash Accessories (attached to ACTUAL Crash bodyGroup so Crash himself floats up!)
  const wingMat = createPs1Material({ color: 0xf8fcff, emissive: 0x3b5978, emissiveIntensity: 0.45 });
  const haloMat = createPs1Material({
    color: 0xffe433,
    emissive: 0xffaa00,
    emissiveIntensity: 0.95,
  });

  const makeWing = (side: -1 | 1) => {
    const wg = new THREE.Group();
    wg.position.set(side * 0.24, 1.18, -0.22);
    const featherA = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.75, 0.24, 0.08)), wingMat);
    featherA.position.set(side * 0.36, 0.16, 0);
    featherA.rotation.z = side * 0.35;
    wg.add(featherA);
    const featherB = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.58, 0.18, 0.07)), wingMat);
    featherB.position.set(side * 0.28, -0.04, 0);
    featherB.rotation.z = side * 0.12;
    wg.add(featherB);
    wg.visible = false;
    return wg;
  };
  const angelWingL = makeWing(-1);
  const angelWingR = makeWing(1);
  bodyGroup.add(angelWingL, angelWingR);

  const angelHalo = new THREE.Mesh(toFacetedTriangles(new THREE.TorusGeometry(0.28, 0.045, 5, 10)), haloMat);
  angelHalo.rotation.x = Math.PI / 2;
  angelHalo.position.set(0, 2.24, 0.04);
  angelHalo.visible = false;
  bodyGroup.add(angelHalo);

  // Cute Golden Cartoon Angel Harp held in front of Angel Crash!
  const angelHarp = new THREE.Group();
  angelHarp.visible = false;
  angelHarp.position.set(0.06, 0.96, 0.44);
  angelHarp.rotation.z = -0.22;
  const harpFrameMat = createPs1Material({ color: 0xffd21a, emissive: 0xff9900, emissiveIntensity: 0.75, metalness: 0.35, roughness: 0.35 });
  const harpPillar = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.06, 0.56, 0.06)), harpFrameMat);
  harpPillar.position.set(-0.16, 0, 0);
  const harpArch = new THREE.Mesh(toFacetedTriangles(new THREE.TorusGeometry(0.24, 0.045, 4, 8, Math.PI * 1.15)), harpFrameMat);
  harpArch.position.set(0.02, 0.14, 0);
  harpArch.rotation.z = 0.25;
  const harpBase = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.36, 0.07, 0.07)), harpFrameMat);
  harpBase.position.set(0, -0.26, 0);
  angelHarp.add(harpPillar, harpArch, harpBase);
  for (let hs = 0; hs < 4; hs++) {
    const str = new THREE.Mesh(
      toFacetedTriangles(new THREE.BoxGeometry(0.018, 0.44 - hs * 0.03, 0.018)),
      createPs1Material({ color: 0xffffff, emissive: 0xffe488, emissiveIntensity: 0.9 }),
    );
    str.position.set(-0.08 + hs * 0.065, -0.02, 0);
    angelHarp.add(str);
  }
  bodyGroup.add(angelHarp);

  // Pitfall Flying Shoes (pop straight up out of bottomless pits!)
  const flyingShoes = new THREE.Group();
  flyingShoes.visible = false;
  for (const s of [-1, 1] as const) {
    const shoeG = new THREE.Group();
    shoeG.position.set(s * 0.24, 0, 0);
    const upper = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.26, 0.18, 0.44)), shoeMat);
    upper.position.y = 0.09;
    shoeG.add(upper);
    const sSole = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.28, 0.07, 0.48)), soleMat);
    sSole.position.y = 0.0;
    shoeG.add(sSole);
    flyingShoes.add(shoeG);
  }
  root.add(flyingShoes);

  // Explosion / Burn Soot Pile + Articulated Smoking Sneakers + Blinking Cartoon Eyeballs + Dizzy Stars!
  const charredOverlay = new THREE.Group();
  charredOverlay.visible = false;
  const sootMat = createPs1Material({ color: 0x161414, roughness: 0.95 });
  const charredSoot = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.56, 0.48, 7)), sootMat);
  charredSoot.position.y = 0.24;
  charredOverlay.add(charredSoot);

  const makeCharredBoot = (side: -1 | 1) => {
    const bg = new THREE.Group();
    bg.position.set(side * 0.27, 0, 0.09);
    bg.rotation.y = side * 0.28;
    const boot = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.26, 0.16, 0.42)), shoeMat);
    boot.position.y = 0.11;
    const bSole = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.28, 0.06, 0.44)), soleMat);
    bSole.position.y = 0.03;
    bg.add(boot, bSole);
    charredOverlay.add(bg);
    return bg;
  };
  const charredBootL = makeCharredBoot(-1);
  const charredBootR = makeCharredBoot(1);

  const makeCharredEye = (side: -1 | 1) => {
    const eg = new THREE.Group();
    eg.position.set(side * 0.11, 0.52, 0.20);
    const eye = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.095, 0.095, 0.065, 8)), eyeMat);
    eye.rotation.x = Math.PI / 2;
    eye.scale.set(1, 1, 1.55);
    const pupil = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.044, 0.065, 0.04)), darkMat);
    pupil.position.set(side * -0.01, 0, 0.042);
    eg.add(eye, pupil);
    charredOverlay.add(eg);
    return eg;
  };
  const charredEyeL = makeCharredEye(-1);
  const charredEyeR = makeCharredEye(1);

  const charredStarL = new THREE.Mesh(toFacetedTriangles(new THREE.OctahedronGeometry(0.14, 0)), haloMat);
  charredStarL.position.set(-0.38, 0.92, 0);
  const charredStarR = new THREE.Mesh(toFacetedTriangles(new THREE.OctahedronGeometry(0.14, 0)), haloMat);
  charredStarR.position.set(0.38, 0.92, 0);
  charredOverlay.add(charredStarL, charredStarR);
  root.add(charredOverlay);

  // Stiff Charred Black Standing Crash Silhouette (used for Burn before crumbling into ash!)
  const charredStandingBody = new THREE.Group();
  charredStandingBody.visible = false;
  const charBlkMat = createPs1Material({ color: 0x151314, roughness: 0.95 });
  const cTorso = new THREE.Mesh(createTaperedPrism(0.17, 0.42, 0.80, 6), charBlkMat);
  cTorso.position.y = 0.96;
  cTorso.scale.set(1.15, 1, 0.68);
  const cHead = new THREE.Mesh(createTaperedPrism(0.28, 0.21, 0.44, 6), charBlkMat);
  cHead.position.set(0, 1.66, 0.02);
  const cSnout = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.16, 0.44, 4)), charBlkMat);
  cSnout.rotation.x = Math.PI / 2 - 0.12;
  cSnout.position.set(0, 1.60, 0.28);
  charredStandingBody.add(cTorso, cHead, cSnout);
  for (const s of [-1, 1] as const) {
    const cArm = new THREE.Mesh(createTaperedPrism(0.07, 0.09, 0.68, 5), charBlkMat);
    cArm.position.set(s * 0.50, 0.95, 0);
    cArm.rotation.z = s * 0.16;
    const cLeg = new THREE.Mesh(createTaperedPrism(0.10, 0.14, 0.52, 5), charBlkMat);
    cLeg.position.set(s * 0.18, 0.28, 0);
    const cEar = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.11, 0.36, 4)), charBlkMat);
    cEar.position.set(s * 0.28, 1.98, 0);
    cEar.rotation.z = s * -0.65;
    const cEye = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 7)), eyeMat);
    cEye.rotation.x = Math.PI / 2;
    cEye.scale.set(1, 1, 1.55);
    cEye.position.set(s * 0.095, 1.74, 0.24);
    const cPupil = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.04, 0.06, 0.04)), darkMat);
    cPupil.position.set(s * 0.08, 1.74, 0.28);
    cEye.name = s < 0 ? 'charredStandEyeL' : 'charredStandEyeR';
    cPupil.name = s < 0 ? 'charredStandPupilL' : 'charredStandPupilR';
    charredStandingBody.add(cArm, cLeg, cEar, cEye, cPupil);
  }
  root.add(charredStandingBody);

  // Normal white/black cartoon eyes overlay positioned over Crash's real charred-black head during Burn death
  const charredRealEyes = new THREE.Group();
  charredRealEyes.name = 'charredRealEyes';
  charredRealEyes.visible = false;
  charredRealEyes.position.set(0, 1.76, 0.25);
  charredRealEyes.scale.setScalar(0.76);
  const brightEyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilBlkMat = new THREE.MeshBasicMaterial({ color: 0x090b10 });
  const charredIrisGreenMat = new THREE.MeshBasicMaterial({ color: 0x2ec94f });
  for (const s of [-1, 1] as const) {
    const ew = new THREE.Group();
    ew.name = s < 0 ? 'charredRealEyeL' : 'charredRealEyeR';
    ew.position.set(s * 0.11, 0, 0);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.112, 10, 8), brightEyeMat);
    sclera.scale.set(0.86, 1.15, 0.4);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.054, 8, 6), charredIrisGreenMat);
    iris.position.set(s * -0.015, -0.005, 0.036);
    iris.scale.set(0.9, 1.05, 0.35);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), pupilBlkMat);
    pupil.name = s < 0 ? 'charredRealPupilL' : 'charredRealPupilR';
    pupil.position.set(s * -0.015, -0.005, 0.052);
    pupil.scale.set(0.88, 1.08, 0.35);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 4), brightEyeMat);
    glint.position.set(s * -0.015 + 0.016, 0.024, 0.064);
    ew.add(sclera, iris, pupil, glint);
    charredRealEyes.add(ew);
  }
  root.add(charredRealEyes);

  // Cartoon X-Ray Skeleton Crash (Electrocution Flash!)
  const skeletonGroup = new THREE.Group();
  skeletonGroup.visible = false;
  const boneMat = createPs1Material({
    color: 0xf4fbff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.78,
    roughness: 0.3,
  });
  const xRayInnerMat = createPs1Material({
    color: 0x092440,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.55,
  });
  // Translucent dark-cyan body silhouette behind bones for unmistakable X-ray effect
  const xSilhouette = new THREE.Mesh(createTaperedPrism(0.22, 0.46, 1.0, 6), xRayInnerMat);
  xSilhouette.position.y = 0.96;
  skeletonGroup.add(xSilhouette);

  // Skull + sockets + grinning teeth + bone ear ridges
  const skull = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.27, 0)), boneMat);
  skull.position.set(0, 1.70, 0.04);
  skull.scale.set(1.0, 1.08, 1.15);
  const skullJaw = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.32, 0.16, 0.34)), boneMat);
  skullJaw.position.set(0, 1.48, 0.14);
  skeletonGroup.add(skull, skullJaw);
  for (const s of [-1, 1] as const) {
    const socket = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.11, 0.14, 0.08)), darkMat);
    socket.position.set(s * 0.10, 1.74, 0.28);
    const earBone = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.06, 0.30, 4)), boneMat);
    earBone.position.set(s * 0.24, 1.98, -0.02);
    earBone.rotation.z = s * -0.68;
    skeletonGroup.add(socket, earBone);
  }
  // Spine + 4 Rib pairs + Pelvis
  const spine = new THREE.Mesh(createTaperedPrism(0.07, 0.08, 0.85, 5), boneMat);
  spine.position.set(0, 0.98, 0);
  const bonePelvis = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.42, 0.16, 0.24)), boneMat);
  bonePelvis.position.set(0, 0.54, 0);
  skeletonGroup.add(spine, bonePelvis);
  for (let r = 0; r < 4; r++) {
    const rib = new THREE.Mesh(toFacetedTriangles(new THREE.TorusGeometry(0.22 - r * 0.025, 0.038, 4, 8)), boneMat);
    rib.rotation.x = Math.PI / 2;
    rib.scale.set(1.2, 0.72, 1);
    rib.position.set(0, 1.26 - r * 0.14, 0.02);
    skeletonGroup.add(rib);
  }
  // Spindly Arm & Leg Bones sticking straight out in electric shock
  for (const s of [-1, 1] as const) {
    const armBone = new THREE.Mesh(createTaperedPrism(0.045, 0.055, 0.72, 5), boneMat);
    armBone.position.set(s * 0.54, 1.24, 0.04);
    armBone.rotation.z = s * -1.18;
    const handKnob = new THREE.Mesh(toFacetedTriangles(new THREE.OctahedronGeometry(0.11, 0)), boneMat);
    handKnob.position.set(s * 0.88, 1.38, 0.06);
    const legBone = new THREE.Mesh(createTaperedPrism(0.05, 0.06, 0.52, 5), boneMat);
    legBone.position.set(s * 0.20, 0.27, 0);
    const footBone = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.16, 0.09, 0.34)), boneMat);
    footBone.position.set(s * 0.21, 0.05, 0.08);
    skeletonGroup.add(armBone, handKnob, legBone, footBone);
  }
  let skeletonSprite: THREE.Sprite | null = null;
  if (skeletonSilhouetteTex) {
    // Hide clunky overlapping sticks when the crisp custom skeleton silhouette sprite is provided!
    for (const child of [...skeletonGroup.children]) {
      child.visible = false;
    }
    const spriteMat = new THREE.SpriteMaterial({
      map: skeletonSilhouetteTex,
      color: 0xffffff,
      transparent: true,
      alphaTest: 0.12,
      depthWrite: false,
    });
    skeletonSprite = new THREE.Sprite(spriteMat);
    skeletonSprite.position.set(0, 1.12, 0.06);
    skeletonSprite.scale.set(2.38, 2.38, 1);
    skeletonGroup.add(skeletonSprite);
  }
  root.add(skeletonGroup);

  // Blue Sparkling Lightning & Expanding Electric Shockwave FX
  const electricShockFx = new THREE.Group();
  electricShockFx.visible = false;
  const boltBlueMat = createPs1Material({
    color: 0x38e8ff,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.45,
    roughness: 0.15,
  });
  const boltWhiteMat = createPs1Material({
    color: 0xffffff,
    emissive: 0x7dd3fc,
    emissiveIntensity: 1.5,
    roughness: 0.1,
  });
  const electricWaveA = new THREE.Mesh(
    toFacetedTriangles(new THREE.TorusGeometry(0.88, 0.065, 5, 14)),
    boltBlueMat,
  );
  electricWaveA.rotation.x = Math.PI / 2;
  electricWaveA.position.y = 0.25;
  const electricWaveB = new THREE.Mesh(
    toFacetedTriangles(new THREE.TorusGeometry(0.74, 0.05, 5, 14)),
    boltWhiteMat,
  );
  electricWaveB.rotation.x = Math.PI / 2;
  electricWaveB.position.y = 1.05;
  electricShockFx.add(electricWaveA, electricWaveB);

  for (let lb = 0; lb < 4; lb++) {
    const boltG = new THREE.Group();
    boltG.name = `lightningBolt-${lb}`;
    const angle = (lb / 4) * Math.PI * 2;
    boltG.position.set(Math.cos(angle) * 0.72, 1.05, Math.sin(angle) * 0.72);
    boltG.rotation.y = angle;
    const seg1 = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.08, 0.56, 0.08)), lb % 2 === 0 ? boltBlueMat : boltWhiteMat);
    seg1.position.set(0.08, 0.45, 0);
    seg1.rotation.z = -0.45;
    const seg2 = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.08, 0.56, 0.08)), boltWhiteMat);
    seg2.position.set(-0.08, 0, 0);
    seg2.rotation.z = 0.52;
    const seg3 = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.07, 0.52, 0.07)), boltBlueMat);
    seg3.position.set(0.06, -0.45, 0);
    seg3.rotation.z = -0.42;
    boltG.add(seg1, seg2, seg3);
    electricShockFx.add(boltG);
  }
  for (let sp = 0; sp < 10; sp++) {
    const spark = new THREE.Mesh(
      toFacetedTriangles(new THREE.OctahedronGeometry(0.11, 0)),
      sp % 2 === 0 ? boltWhiteMat : boltBlueMat,
    );
    spark.name = `electricSpark-${sp}`;
    const a = (sp / 10) * Math.PI * 2;
    spark.position.set(Math.cos(a) * 0.95, 0.35 + (sp % 4) * 0.45, Math.sin(a) * 0.95);
    electricShockFx.add(spark);
  }
  root.add(electricShockFx);

  // Cartoon Fire Flames FX (Burn Death!)
  const flameFx = new THREE.Group();
  flameFx.visible = false;
  const flameColors = [0xff4500, 0xff9e00, 0xffe64d];
  for (let fl = 0; fl < 6; fl++) {
    const a = (fl / 6) * Math.PI * 2 + 0.35;
    const isFront = Math.sin(a) > 0.25;
    const fMat = createPs1Material({
      color: flameColors[fl % 3],
      emissive: flameColors[fl % 3],
      emissiveIntensity: 1.1,
      roughness: 0.3,
    });
    const coneHeight = isFront ? 0.62 : 1.18 + (fl % 2) * 0.24;
    const coneRadius = isFront ? 0.21 : 0.28 + (fl % 2) * 0.1;
    const cone = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(coneRadius, coneHeight, 5)), fMat);
    cone.name = `flameTongue-${fl}`;
    cone.position.set(
      Math.cos(a) * 0.56,
      isFront ? 0.42 : 0.78 + (fl % 2) * 0.2,
      Math.sin(a) * 0.56,
    );
    flameFx.add(cone);
  }
  root.add(flameFx);

  // Bubbling Radioactive Acid Puddle & Skull FX (Acid Death!)
  const acidFx = new THREE.Group();
  acidFx.visible = false;
  const acidPoolMat = createPs1Material({
    color: 0x39ff14,
    emissive: 0x16b800,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });
  const acidPuddle = new THREE.Mesh(
    toFacetedTriangles(new THREE.CylinderGeometry(1.15, 1.25, 0.12, 9)),
    acidPoolMat,
  );
  acidPuddle.position.y = 0.06;
  acidFx.add(acidPuddle);
  for (let ab = 0; ab < 6; ab++) {
    const bubble = new THREE.Mesh(
      toFacetedTriangles(new THREE.DodecahedronGeometry(0.14 + (ab % 2) * 0.06, 0)),
      acidPoolMat,
    );
    bubble.name = `acidBubble-${ab}`;
    const a = (ab / 6) * Math.PI * 2;
    bubble.position.set(Math.cos(a) * 0.56, 0.22, Math.sin(a) * 0.56);
    acidFx.add(bubble);
  }
  const acidSkull = new THREE.Group();
  acidSkull.position.set(0, 0.22, 0.12);
  const aSkullHead = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.24, 0)), boneMat);
  acidSkull.add(aSkullHead);
  for (const s of [-1, 1] as const) {
    const aSock = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.09, 0.11, 0.07)), darkMat);
    aSock.position.set(s * 0.09, 0.04, 0.21);
    acidSkull.add(aSock);
  }
  acidFx.add(acidSkull);
  root.add(acidFx);

  // Cartoon Stone Tombstone Prop (pops up at the end of Squash Death!)
  const tombstoneGroup = new THREE.Group();
  tombstoneGroup.visible = false;
  tombstoneGroup.position.set(0, 0, -0.68);
  const stoneSlabMat = createPs1Material({ color: 0x7c858c, roughness: 0.88 });
  const stoneCrossMat = createPs1Material({ color: 0x3b4147, roughness: 0.85 });
  const tBase = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.95, 0.22, 0.42)), stoneSlabMat);
  tBase.position.y = 0.11;
  const tSlab = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.76, 0.96, 0.24)), stoneSlabMat);
  tSlab.position.y = 0.68;
  const tTop = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 8)), stoneSlabMat);
  tTop.rotation.x = Math.PI / 2;
  tTop.position.y = 1.15;
  const tCrossV = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.11, 0.44, 0.28)), stoneCrossMat);
  tCrossV.position.y = 0.84;
  const tCrossH = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.34, 0.10, 0.28)), stoneCrossMat);
  tCrossH.position.y = 0.92;
  tombstoneGroup.add(tBase, tSlab, tTop, tCrossV, tCrossH);
  root.add(tombstoneGroup);

  // Sliced-in-Half Slapstick Death Halves (Stormy Ascent pendulum blades: upper torso clutches waist & blinks while blue legs walk off!)
  const cutCrossMat = createPs1Material({ color: 0xb91c1c, roughness: 0.65 });
  const slicedUpperHalf = new THREE.Group();
  slicedUpperHalf.visible = false;

  const uCutCap = new THREE.Mesh(createTaperedPrism(0.25, 0.25, 0.08, 8), cutCrossMat);
  uCutCap.position.y = 0.04;
  uCutCap.scale.set(1.12, 1, 0.78);
  const uTorso = new THREE.Mesh(createTaperedPrism(0.22, 0.42, 0.60, 8), furMat);
  uTorso.position.y = 0.36;
  uTorso.scale.set(1.15, 1, 0.72);
  uTorso.castShadow = true;
  const uBelly = new THREE.Mesh(createTaperedPrism(0.16, 0.26, 0.54, 7), bellyMat);
  uBelly.position.set(0, 0.35, 0.14);
  uBelly.scale.set(0.95, 1, 0.46);
  slicedUpperHalf.add(uCutCap, uTorso, uBelly);

  for (const s of [-1, 1] as const) {
    const uArm = new THREE.Group();
    uArm.position.set(s * 0.40, 0.55, 0.08);
    const armUpper = new THREE.Mesh(createTaperedPrism(0.065, 0.09, 0.34, 6), furMat);
    armUpper.position.set(s * 0.04, -0.15, 0.10);
    armUpper.rotation.z = s * -0.45;
    armUpper.rotation.x = -0.62;
    const armGlove = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.135, 0)), gloveMat);
    armGlove.position.set(s * -0.16, -0.32, 0.28);
    armGlove.scale.set(1.05, 0.85, 1.15);
    uArm.add(armUpper, armGlove);
    slicedUpperHalf.add(uArm);
  }

  const slicedHead = new THREE.Group();
  slicedHead.position.set(0, 0.78, 0.04);
  const sCranium = new THREE.Mesh(createTaperedPrism(0.27, 0.22, 0.42, 9), furMat);
  sCranium.position.set(0, 0.14, -0.04);
  sCranium.castShadow = true;
  const sSnout = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.165, 0.43, 6)), furMat);
  sSnout.rotation.x = Math.PI / 2 - 0.14;
  sSnout.position.set(0, 0.08, 0.26);
  sSnout.scale.set(0.95, 1, 0.72);
  const sNose = new THREE.Mesh(toFacetedTriangles(new THREE.SphereGeometry(0.098, 7, 5)), noseMat);
  sNose.position.set(0, 0.10, 0.49);
  sNose.scale.set(1.15, 0.88, 1.22);
  const sJaw = new THREE.Mesh(createTaperedPrism(0.21, 0.28, 0.24, 8), muzzleMat);
  sJaw.position.set(0, -0.08, 0.15);
  sJaw.scale.set(1.22, 1, 0.92);
  const sMouth = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.32, 0.09, 0.06)), darkMat);
  sMouth.position.set(0, -0.08, 0.34);
  const sTeeth = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.29, 0.055, 0.05)), eyeMat);
  sTeeth.position.set(0, -0.07, 0.36);
  slicedHead.add(sCranium, sSnout, sNose, sJaw, sMouth, sTeeth);

  let slicedEyeL!: THREE.Mesh;
  let slicedEyeR!: THREE.Mesh;
  for (const s of [-1, 1] as const) {
    const sEye = new THREE.Mesh(toFacetedTriangles(new THREE.SphereGeometry(0.095, 8, 6)), eyeMat);
    sEye.rotation.x = Math.PI / 2;
    sEye.scale.set(1.05, 1, 1.65);
    sEye.position.set(s * 0.092, 0.22, 0.19);
    const sIris = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.055, 0.075, 0.04)), darkMat);
    sIris.position.set(s * 0.08, 0.22, 0.27);
    const sBrow = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.21, 0.075, 0.10)), browMat);
    sBrow.position.set(s * 0.13, 0.37, 0.20);
    sBrow.rotation.z = s * 0.22;
    const sEar = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.135, 0.39, 5)), furMat);
    sEar.position.set(s * 0.32, 0.44, -0.04);
    sEar.rotation.z = s * -0.84;
    slicedHead.add(sEye, sIris, sBrow, sEar);
    if (s === -1) slicedEyeL = sEye;
    else slicedEyeR = sEye;
  }
  const sMohawk = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.065, 0.36, 5)), spikeMat);
  sMohawk.position.set(0, 0.49, 0.02);
  slicedHead.add(sMohawk);
  slicedUpperHalf.add(slicedHead);
  root.add(slicedUpperHalf);

  const slicedLowerHalf = new THREE.Group();
  slicedLowerHalf.visible = false;
  const lPelvis = new THREE.Mesh(createTaperedPrism(0.26, 0.22, 0.25, 8), shortsMat);
  lPelvis.position.y = 0.54;
  lPelvis.scale.set(1.06, 1, 0.82);
  lPelvis.castShadow = true;
  const lCutCap = new THREE.Mesh(createTaperedPrism(0.20, 0.20, 0.06, 8), cutCrossMat);
  lCutCap.position.y = 0.67;
  lCutCap.scale.set(1.02, 1, 0.80);
  const slicedLegL = makeLeg(-1);
  const slicedLegR = makeLeg(1);
  slicedLowerHalf.add(lPelvis, lCutCap, slicedLegL, slicedLegR);
  root.add(slicedLowerHalf);

  // Water drowning splash rings + rising cyan-white air bubbles
  const drowningFx = new THREE.Group();
  drowningFx.visible = false;
  const ringMat = createPs1Material({
    color: 0xe6fbff,
    emissive: 0x7ae8ff,
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  const drownSplashRing = new THREE.Mesh(
    toFacetedTriangles(new THREE.RingGeometry(0.55, 0.92, 12)),
    ringMat,
  );
  drownSplashRing.rotation.x = -Math.PI / 2;
  drownSplashRing.position.y = 0.05;
  const drownSplashRingOuter = new THREE.Mesh(
    toFacetedTriangles(new THREE.RingGeometry(0.98, 1.28, 12)),
    ringMat,
  );
  drownSplashRingOuter.rotation.x = -Math.PI / 2;
  drownSplashRingOuter.position.y = 0.03;
  drowningFx.add(drownSplashRing, drownSplashRingOuter);

  const bubbleMat = createPs1Material({
    color: 0xffffff,
    emissive: 0x99f2ff,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });
  for (let b = 0; b < 8; b++) {
    const bubble = new THREE.Mesh(
      toFacetedTriangles(new THREE.OctahedronGeometry(0.11 + (b % 3) * 0.04, 0)),
      bubbleMat,
    );
    bubble.name = `drownBubble-${b}`;
    const a = (b / 8) * Math.PI * 2;
    bubble.position.set(Math.cos(a) * 0.35, 0.15 + b * 0.14, Math.sin(a) * 0.35);
    drowningFx.add(bubble);
  }
  root.add(drowningFx);

  // Venus Flytrap Eater + Comic Green Burp Puff (for 'eaten' death sequence & ?death=eaten preview!)
  const eatenFlytrapRig = buildDetailedVenusFlytrapGroup('eaten');
  eatenFlytrapRig.visible = false;
  eatenFlytrapRig.scale.setScalar(1.38);
  root.add(eatenFlytrapRig);

  const eatenBurpCloud = new THREE.Group();
  eatenBurpCloud.visible = false;
  eatenBurpCloud.position.set(0, 2.08, 0.88);
  const burpPuffMat = createPs1Material({
    color: 0xd9f99d,
    emissive: 0x74c618,
    emissiveIntensity: 0.55,
    roughness: 0.58,
  });
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2;
    const puff = new THREE.Mesh(
      toFacetedTriangles(new THREE.DodecahedronGeometry(p === 0 ? 0.42 : 0.3, 0)),
      burpPuffMat,
    );
    puff.position.set(Math.cos(a) * (p === 0 ? 0 : 0.32), Math.sin(a) * 0.2, p * 0.09);
    eatenBurpCloud.add(puff);
  }
  root.add(eatenBurpCloud);

  // Track procedural Crash body meshes so once the uploaded GLB rig loads, we swap seamlessly
  // while keeping all shared death/idle FX attachments (wings, halo, harp, tornado, idleWumpa) visible!
  const fxKeepSet = new Set<THREE.Object3D>([
    idleWumpa,
    angelWingL,
    angelWingR,
    angelHalo,
    angelHarp,
  ]);
  const proceduralBodyMeshes: THREE.Object3D[] = [];
  for (const child of bodyGroup.children) {
    if (!fxKeepSet.has(child)) {
      proceduralBodyMeshes.push(child);
    }
  }

  const rig: BandicootRig = {
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    grinGroup,
    scaredMouthGroup,
    shockMouthGroup,
    browL,
    browR,
    eyeL,
    eyeR,
    pupilL,
    pupilR,
    idleWumpa,
    spinTornado,
    angelWingL,
    angelWingR,
    angelHalo,
    angelHarp,
    flyingShoes,
    charredOverlay,
    charredSoot,
    charredBootL,
    charredBootR,
    charredEyeL,
    charredEyeR,
    charredStarL,
    charredStarR,
    charredStandingBody,
    charredRealEyes,
    skeletonGroup,
    skeletonSprite,
    electricShockFx,
    electricWaveA,
    electricWaveB,
    flameFx,
    acidFx,
    acidPuddle,
    acidSkull,
    tombstoneGroup,
    slicedUpperHalf,
    slicedHead,
    slicedEyeL,
    slicedEyeR,
    slicedLowerHalf,
    slicedLegL,
    slicedLegR,
    drowningFx,
    drownSplashRing,
    drownSplashRingOuter,
    eatenFlytrapRig,
    eatenBurpCloud,
    hitFlashMaterials: [furMat, furDarkMat, bellyMat, shortsMat, cuffMat, shoeMat, muzzleMat],
    proceduralBodyMeshes,
    glbRig: null,
    expr: 'grin',
  };

  loadCrashGlbRig((glbRig) => {
    rig.glbRig = glbRig;
    for (const pm of rig.proceduralBodyMeshes) {
      pm.visible = false;
    }
    bodyGroup.add(glbRig.wrapper);
    // Align FX accessories neatly with the GLB Crash silhouette
    angelHalo.position.set(0, 2.28, 0.04);
    angelWingL.position.set(-0.22, 1.24, -0.22);
    angelWingR.position.set(0.22, 1.24, -0.22);
    angelHarp.position.set(0.0, 1.0, 0.48);
    if (glbRig.materials.length > 0) {
      rig.hitFlashMaterials = glbRig.materials;
    }
  });

  return rig;
}

export function createTikiMaskModel(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = createPs1Material({ color: 0x9e5924, roughness: 0.72 });
  const eyeMat = createPs1Material({
    color: 0xffe433,
    emissive: 0xffa600,
    emissiveIntensity: 0.55,
    roughness: 0.35,
  });
  const beardMat = createPs1Material({ color: 0x3b6e26, roughness: 0.82 });

  const plate = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.46, 0.62, 0.14)), woodMat);
  plate.castShadow = true;
  g.add(plate);

  const nose = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.08, 0.24, 4)), woodMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.02, 0.12);
  g.add(nose);

  for (const s of [-1, 1] as const) {
    const eye = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.11, 0.08, 0.06)), eyeMat);
    eye.position.set(s * 0.11, 0.10, 0.07);
    g.add(eye);
  }

  const beard = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.16, 0.24, 4)), beardMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, -0.36, 0.02);
  g.add(beard);

  const featherColors = [0xef3e36, 0xffd23f, 0x3bceac, 0xff7b00];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(
      toFacetedTriangles(new THREE.ConeGeometry(0.07, 0.28, 3)),
      createPs1Material({ color: featherColors[i], roughness: 0.65 }),
    );
    const angle = (i - 1.5) * 0.32;
    f.position.set(Math.sin(angle) * 0.22, 0.42, 0);
    f.rotation.z = -angle;
    g.add(f);
  }

  return g;
}

export function createWumpaFruitModel(): THREE.Group {
  const g = new THREE.Group();
  g.userData.isWumpaSprite = true;
  const spriteMat = new THREE.SpriteMaterial({
    map: getWumpaSpriteTexture(),
    transparent: true,
    alphaTest: 0.15,
    depthWrite: false,
    fog: true,
  });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.name = 'wumpaSprite';
  sprite.position.set(0, 0.46, 0);
  sprite.scale.set(0.92, 0.92, 1);
  g.add(sprite);
  return g;
}

export function createExtraLifeTokenModel(): THREE.Group {
  const g = new THREE.Group();

  const goldMat = createPs1Material({
    color: 0xffd71a,
    emissive: 0xb86d00,
    emissiveIntensity: 0.65,
    roughness: 0.28,
    metalness: 0.45,
  });
  const rim = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.56, 0.56, 0.14, 8)), goldMat);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);

  const furMat = createPs1Material({
    color: 0xf25210,
    emissive: 0x5c1800,
    emissiveIntensity: 0.35,
    roughness: 0.55,
  });
  const head = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.32, 0)), furMat);
  head.scale.set(1, 1.08, 0.7);
  g.add(head);

  const earGeo = toFacetedTriangles(new THREE.ConeGeometry(0.12, 0.34, 4));
  const earL = new THREE.Mesh(earGeo, furMat);
  earL.position.set(-0.24, 0.31, 0);
  earL.rotation.z = 0.48;
  const earR = new THREE.Mesh(earGeo, furMat);
  earR.position.set(0.24, 0.31, 0);
  earR.rotation.z = -0.48;
  g.add(earL, earR);

  const mohawk = new THREE.Mesh(
    toFacetedTriangles(new THREE.ConeGeometry(0.09, 0.26, 4)),
    createPs1Material({ color: 0xc92212, emissive: 0x450500, emissiveIntensity: 0.3 }),
  );
  mohawk.position.set(0, 0.40, 0.02);
  g.add(mohawk);

  const muzzle = new THREE.Mesh(
    toFacetedTriangles(new THREE.BoxGeometry(0.34, 0.20, 0.26)),
    createPs1Material({ color: 0xf2b2aa, roughness: 0.65 }),
  );
  muzzle.position.set(0, -0.09, 0.14);
  const grin = new THREE.Mesh(
    toFacetedTriangles(new THREE.BoxGeometry(0.26, 0.10, 0.08)),
    createPs1Material({ color: 0xffffff, emissive: 0x333333, emissiveIntensity: 0.2 }),
  );
  grin.position.set(0, -0.10, 0.25);
  const nose = new THREE.Mesh(
    toFacetedTriangles(new THREE.OctahedronGeometry(0.075, 0)),
    createPs1Material({ color: 0x141b3d, roughness: 0.4 }),
  );
  nose.position.set(0, 0.02, 0.29);
  g.add(muzzle, grin, nose);

  return g;
}

const BONUS_TOKEN_ASSET_PATHS: Record<BonusTokenKind, string> = {
  tawna: '/assets/aistudio/image_2607a8e3.png',
  brio: '/assets/aistudio/image_9ab3f3fe.png',
  cortex: '/assets/aistudio/image_e69b1c6a.png',
};

const cachedBonusTokenTextures: Partial<Record<BonusTokenKind, THREE.CanvasTexture>> = {};

function floodFillRemoveBackdrop(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  mode: 'color-bg' | 'outside-outline',
): void {
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const br0 = data[0];
  const bg0 = data[1];
  const bb0 = data[2];

  const isBgPixel = (idx: number): boolean => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const a = data[p + 3];
    if (a < 24) return true;
    const lum = r * 0.299 + g * 0.587 + b * 0.114;
    if (mode === 'color-bg') {
      // Tawna's solid dark-teal border bg (#004474): stop cleanly at black pixel outline & sprite face
      const dr = Math.abs(r - br0);
      const dg = Math.abs(g - bg0);
      const db = Math.abs(b - bb0);
      return dr + dg + db < 78;
    }
    // Cortex sprite sits on sunset/dark temple backdrop wrapped by a thick pure-black outline
    return lum > 28;
  };

  const pushIfValid = (x: number, y: number) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    if (!isBgPixel(idx)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < w; x++) {
    pushIfValid(x, 0);
    pushIfValid(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    pushIfValid(0, y);
    pushIfValid(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    pushIfValid(x - 1, y);
    pushIfValid(x + 1, y);
    pushIfValid(x, y - 1);
    pushIfValid(x, y + 1);
  }
}

function drawFallbackBonusToken(ctx: CanvasRenderingContext2D, kind: BonusTokenKind, size: number): void {
  ctx.clearRect(0, 0, size, size);
  const cx = size * 0.5;
  const cy = size * 0.5;
  const rim = kind === 'tawna' ? '#ff69b4' : kind === 'brio' ? '#4be374' : '#ffe242';
  ctx.fillStyle = '#110802';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe873';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.25, 0, Math.PI * 2);
  ctx.fill();
}

export function getBonusTokenTexture(kind: BonusTokenKind): THREE.CanvasTexture {
  const existing = cachedBonusTokenTextures[kind];
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    drawFallbackBonusToken(ctx, kind, 64);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedBonusTokenTextures[kind] = tex;

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      if (w <= 0 || h <= 0) return;

      const tmp = document.createElement('canvas');
      tmp.width = w;
      tmp.height = h;
      const tmpCtx = tmp.getContext('2d');
      if (!tmpCtx) return;
      tmpCtx.imageSmoothingEnabled = false;
      tmpCtx.clearRect(0, 0, w, h);
      tmpCtx.drawImage(img, 0, 0, w, h);

      const imageData = tmpCtx.getImageData(0, 0, w, h);
      if (kind === 'tawna') {
        floodFillRemoveBackdrop(imageData.data, w, h, 'color-bg');
      } else if (kind === 'cortex') {
        floodFillRemoveBackdrop(imageData.data, w, h, 'outside-outline');
      }
      tmpCtx.putImageData(imageData, 0, 0);

      const bounds = computeOpaqueBounds(imageData.data, w, h, 24);
      const pad = 4;
      const sq = Math.max(bounds.w, bounds.h) + pad * 2;
      canvas.width = sq;
      canvas.height = sq;
      const dstCtx = canvas.getContext('2d');
      if (!dstCtx) return;
      dstCtx.imageSmoothingEnabled = false;
      dstCtx.clearRect(0, 0, sq, sq);
      const ox = Math.floor((sq - bounds.w) / 2);
      const oy = Math.floor((sq - bounds.h) / 2);
      dstCtx.drawImage(tmp, bounds.x, bounds.y, bounds.w, bounds.h, ox, oy, bounds.w, bounds.h);
      tex.needsUpdate = true;
    };
    img.src = BONUS_TOKEN_ASSET_PATHS[kind];
  }

  return tex;
}

let cachedTokenGlowTex: THREE.CanvasTexture | null = null;
function getBonusTokenGlowTexture(): THREE.CanvasTexture {
  if (cachedTokenGlowTex) return cachedTokenGlowTex;
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const g = ctx.createRadialGradient(cx, cx, 4, cx, cx, cx);
    g.addColorStop(0, 'rgba(255, 246, 150, 0.92)');
    g.addColorStop(0.42, 'rgba(255, 200, 50, 0.46)');
    g.addColorStop(1, 'rgba(255, 160, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedTokenGlowTex = tex;
  return tex;
}

export function createBonusTokenModel(kind: BonusTokenKind): THREE.Group {
  const g = new THREE.Group();
  const auraHex = kind === 'tawna' ? 0xff70b8 : kind === 'brio' ? 0x6bff8a : 0xffe44d;

  // Soft golden-tinted twinkle aura behind the pixel-art character head token
  const auraMat = new THREE.SpriteMaterial({
    map: getBonusTokenGlowTexture(),
    color: auraHex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const aura = new THREE.Sprite(auraMat);
  aura.name = 'tokenAura';
  aura.scale.set(1.95, 1.95, 1);
  g.add(aura);

  // Crisp PS1 2D billboard sprite displaying the authentic character token head
  const spMat = new THREE.SpriteMaterial({
    map: getBonusTokenTexture(kind),
    transparent: true,
    alphaTest: 0.12,
    depthWrite: true,
  });
  const sprite = new THREE.Sprite(spMat);
  sprite.name = 'tokenSprite';
  sprite.scale.set(kind === 'brio' ? 1.48 : 1.62, kind === 'brio' ? 1.62 : 1.48, 1);
  g.add(sprite);

  return g;
}

export function createCrateModel(
  kind: CrateKind,
  textures: Ps1TextureSet,
): THREE.Group {
  const g = new THREE.Group();

  const mapByKind: Record<CrateKind, THREE.CanvasTexture> = {
    wood: textures.crateWood,
    wumpa: textures.crateWumpa,
    bounce: textures.crateBounce,
    tnt: textures.crateTnt,
    nitro: textures.crateNitro,
    checkpoint: textures.crateCheckpoint,
    life: textures.crateLife,
    mask: textures.crateMask,
    hidden: textures.crateHidden,
    iron: textures.crateIron,
    switch: textures.crateSwitch,
    time1: textures.crateTime1,
    time2: textures.crateTime2,
    time3: textures.crateTime3,
  };

  const emissive =
    kind === 'nitro'
      ? 0x114411
      : kind === 'tnt'
        ? 0x3b0c0c
        : kind === 'hidden'
          ? 0x3c1361
          : kind === 'switch'
            ? 0x1a4010
            : kind === 'time1' || kind === 'time2' || kind === 'time3'
              ? 0x5c3c00
              : 0x000000;

  const coreMat = createPs1Material({
    map: mapByKind[kind],
    roughness: kind === 'iron' ? 0.35 : 0.72,
    metalness: kind === 'iron' ? 0.65 : 0.05,
    emissive,
    emissiveIntensity:
      kind === 'hidden' || kind === 'nitro' || kind === 'switch'
        ? 0.65
        : kind === 'time1' || kind === 'time2' || kind === 'time3'
          ? 0.5
          : 0.4,
  });

  const core = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(1.06, 1.06, 1.06)), coreMat);
  core.name = 'crateCore';
  core.position.y = 0.54;
  core.castShadow = true;
  core.receiveShadow = true;
  g.add(core);

  const railColor =
    kind === 'tnt'
      ? 0xd6b824
      : kind === 'nitro'
        ? 0x1b6123
        : kind === 'hidden'
          ? 0xffd166
          : kind === 'iron'
            ? 0x3d464d
            : kind === 'switch'
              ? 0xaee83b
              : kind === 'time1' || kind === 'time2' || kind === 'time3'
                ? 0xb8760b
                : 0x6b3a12;
  const railMat = createPs1Material({
    color: railColor,
    roughness: kind === 'iron' ? 0.35 : 0.62,
    metalness: kind === 'iron' ? 0.65 : 0.05,
  });
  const railGeo = toFacetedTriangles(new THREE.BoxGeometry(1.12, 0.10, 1.12));

  const topRail = new THREE.Mesh(railGeo, railMat);
  topRail.name = 'crateRail';
  topRail.position.y = 1.04;
  const botRail = new THREE.Mesh(railGeo, railMat);
  botRail.name = 'crateRail';
  botRail.position.y = 0.05;
  g.add(topRail, botRail);

  if (kind === 'hidden') {
    const gem = new THREE.Mesh(
      toFacetedTriangles(new THREE.OctahedronGeometry(0.22, 0)),
      createPs1Material({
        color: 0xffd166,
        emissive: 0x9b5de5,
        emissiveIntensity: 0.85,
        roughness: 0.2,
        metalness: 0.4,
      }),
    );
    gem.position.y = 1.38;
    gem.name = 'floatingGem';
    g.add(gem);
  }

  return g;
}

export function createStopwatchModel(): THREE.Group {
  const g = new THREE.Group();
  const goldMat = createPs1Material({
    color: 0xffd23f,
    emissive: 0x995800,
    emissiveIntensity: 0.62,
    roughness: 0.28,
    metalness: 0.65,
  });
  const faceMat = createPs1Material({
    color: 0xfff8e1,
    emissive: 0x453b1c,
    emissiveIntensity: 0.32,
    roughness: 0.5,
  });
  const handMat = createPs1Material({
    color: 0xe62920,
    emissive: 0x700a06,
    emissiveIntensity: 0.55,
    roughness: 0.45,
  });
  const darkMat = createPs1Material({ color: 0x24170a, roughness: 0.6 });

  // Outer pocket watch casing
  const body = new THREE.Mesh(
    toFacetedTriangles(new THREE.CylinderGeometry(0.56, 0.56, 0.26, 12)),
    goldMat,
  );
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  g.add(body);

  // Front & back cream clock dials
  for (const sz of [-1, 1] as const) {
    const dial = new THREE.Mesh(
      toFacetedTriangles(new THREE.CylinderGeometry(0.43, 0.43, 0.04, 10)),
      faceMat,
    );
    dial.rotation.x = Math.PI / 2;
    dial.position.z = sz * 0.13;
    g.add(dial);

    // 4 Cardinal clock tick studs
    for (let ti = 0; ti < 4; ti++) {
      const ang = (ti / 4) * Math.PI * 2;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), darkMat);
      tick.position.set(Math.cos(ang) * 0.31, Math.sin(ang) * 0.31, sz * 0.155);
      g.add(tick);
    }

    const pivot = new THREE.Group();
    pivot.name = sz > 0 ? 'stopwatchHandFront' : 'stopwatchHandBack';
    pivot.position.z = sz * 0.165;
    const sweep = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.30, 0.04), handMat);
    sweep.position.y = 0.12;
    pivot.add(sweep);
    g.add(pivot);
  }

  // Top winder stem + ring + twin alarm plunger buttons
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 6), goldMat);
  stem.position.y = 0.64;
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.055, 6, 10), goldMat);
  crown.position.y = 0.84;
  g.add(stem, crown);

  for (const sx of [-1, 1] as const) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 6), goldMat);
    btn.position.set(sx * 0.42, 0.48, 0);
    btn.rotation.z = -sx * 0.68;
    g.add(btn);
  }

  return g;
}

export function createEnemyModel(
  kind: EnemyKind,
  textures?: Ps1TextureSet,
  variant: 'default' | 'castle' = 'default',
): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'crab') {
    const shellMat = createPs1Material({ color: 0xc92a22, roughness: 0.45 });
    const bellyMat = createPs1Material({ color: 0xeba973, roughness: 0.72 });
    const eyeMat = createPs1Material({ color: 0xfafafa, roughness: 0.35 });
    const darkMat = createPs1Material({ color: 0x161214, roughness: 0.6 });

    const shell = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.45, 0.62, 0.32, 6)), shellMat);
    shell.position.y = 0.38;
    shell.scale.set(1.35, 1, 0.92);
    shell.castShadow = true;
    g.add(shell);

    const under = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.55, 0.38, 0.14, 6)), bellyMat);
    under.position.y = 0.20;
    under.scale.set(1.25, 1, 0.86);
    g.add(under);

    for (const s of [-1, 1] as const) {
      for (let i = -1; i <= 1; i++) {
        const leg = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.08, 0.46, 4)), shellMat);
        leg.position.set(s * 0.68, 0.20, i * 0.22);
        leg.rotation.z = s * -2.2;
        g.add(leg);
      }
      const stalk = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.04, 0.05, 0.28, 4)), shellMat);
      stalk.position.set(s * 0.20, 0.60, 0.24);
      g.add(stalk);

      const eye = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.11, 0.13, 0.10)), eyeMat);
      eye.position.set(s * 0.20, 0.75, 0.26);
      g.add(eye);

      const pupil = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.05, 0.06, 0.05)), darkMat);
      pupil.position.set(s * 0.20, 0.75, 0.31);
      g.add(pupil);
    }
    return g;
  }

  if (kind === 'turtle') {
    const shellMat = createPs1Material({ color: 0x3b6e26, roughness: 0.72 });
    const rimMat = createPs1Material({ color: 0xd9b343, roughness: 0.75 });
    const skinMat = createPs1Material({ color: 0x79a646, roughness: 0.8 });
    const eyeMat = createPs1Material({ color: 0xffe64d, roughness: 0.4 });

    const belly = new THREE.Mesh(createTaperedPrism(0.56, 0.62, 0.18, 6), rimMat);
    belly.position.y = 0.20;
    belly.scale.set(1.0, 1.0, 1.25);
    g.add(belly);

    const dome = new THREE.Mesh(createTaperedPrism(0.62, 0.36, 0.42, 6), shellMat);
    dome.position.y = 0.46;
    dome.scale.set(1.0, 1.0, 1.28);
    dome.castShadow = true;
    g.add(dome);

    const ridge = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.24, 0.18, 0.82)), rimMat);
    ridge.position.y = 0.62;
    g.add(ridge);

    const head = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.28, 0.24, 0.38)), skinMat);
    head.position.set(0, 0.34, 0.82);
    g.add(head);
    for (const s of [-1, 1] as const) {
      const eye = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.08, 0.08, 0.06)), eyeMat);
      eye.position.set(s * 0.12, 0.40, 0.96);
      const leg = new THREE.Mesh(createTaperedPrism(0.11, 0.12, 0.24, 5), skinMat);
      leg.position.set(s * 0.45, 0.12, 0.32);
      const legBack = leg.clone();
      legBack.position.z = -0.32;
      g.add(eye, leg, legBack);
    }
    return g;
  }

  if (kind === 'boar') {
    const furMat = createPs1Material({ color: 0x8c4022, roughness: 0.84 });
    const maneMat = createPs1Material({ color: 0x26140c, roughness: 0.92 });
    const snoutMat = createPs1Material({ color: 0xd97d56, roughness: 0.75 });
    const tuskMat = createPs1Material({ color: 0xf6eed0, roughness: 0.42 });
    const eyeMat = createPs1Material({ color: 0xffd21a, emissive: 0x663000, emissiveIntensity: 0.45 });
    const hoofMat = createPs1Material({ color: 0x1a1412, roughness: 0.7 });

    const body = new THREE.Mesh(createTaperedPrism(0.46, 0.56, 1.32, 6), furMat);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.62, -0.04);
    body.castShadow = true;
    g.add(body);

    const hump = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.68, 0.42, 0.64)), maneMat);
    hump.position.set(0, 0.94, 0.14);
    hump.castShadow = true;
    g.add(hump);

    for (let i = 0; i < 4; i++) {
      const bristle = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.11, 0.32, 3)), maneMat);
      bristle.position.set(0, 1.16 - i * 0.06, 0.28 - i * 0.24);
      bristle.rotation.x = -0.25;
      g.add(bristle);
    }

    const head = new THREE.Mesh(createTaperedPrism(0.32, 0.42, 0.56, 6), furMat);
    head.rotation.x = Math.PI / 2 + 0.18;
    head.position.set(0, 0.64, 0.66);
    g.add(head);

    const snout = new THREE.Mesh(createTaperedPrism(0.24, 0.18, 0.34, 6), snoutMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.54, 0.98);
    g.add(snout);

    for (const s of [-1, 1] as const) {
      const tusk = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.08, 0.38, 4)), tuskMat);
      tusk.position.set(s * 0.24, 0.58, 0.94);
      tusk.rotation.set(0.35, 0, s * -0.48);
      g.add(tusk);

      const ear = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.18, 0.22, 0.08)), maneMat);
      ear.position.set(s * 0.34, 0.90, 0.48);
      ear.rotation.z = s * -0.45;
      g.add(ear);

      const eye = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.10, 0.09, 0.08)), eyeMat);
      eye.position.set(s * 0.22, 0.74, 0.76);
      g.add(eye);

      const legF = new THREE.Mesh(createTaperedPrism(0.10, 0.08, 0.38, 4), hoofMat);
      legF.name = s < 0 ? 'legFL' : 'legFR';
      legF.position.set(s * 0.30, 0.20, 0.38);
      const legB = new THREE.Mesh(createTaperedPrism(0.10, 0.08, 0.38, 4), hoofMat);
      legB.name = s < 0 ? 'legBL' : 'legBR';
      legB.position.set(s * 0.30, 0.20, -0.38);
      g.add(legF, legB);
    }

    const tail = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.06, 0.34, 4)), maneMat);
    tail.position.set(0, 0.72, -0.78);
    tail.rotation.x = -0.65;
    g.add(tail);
    return g;
  }

  if (kind === 'lizard') {
    const scaleMat = createPs1Material({ color: 0x1e8c45, roughness: 0.68 });
    const spineMat = createPs1Material({ color: 0xe68a19, roughness: 0.65 });
    const bellyMat = createPs1Material({ color: 0xd4cc74, roughness: 0.78 });
    const eyeMat = createPs1Material({ color: 0xffd21a, emissive: 0x552200, emissiveIntensity: 0.35 });

    const body = new THREE.Mesh(createTaperedPrism(0.28, 0.34, 0.92, 6), scaleMat);
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.42;
    body.castShadow = true;
    g.add(body);

    const under = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.36, 0.18, 0.78)), bellyMat);
    under.position.y = 0.28;
    g.add(under);

    const tail = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.22, 0.95, 4)), scaleMat);
    tail.rotation.x = -Math.PI / 2 - 0.15;
    tail.position.set(0, 0.38, -0.78);
    g.add(tail);

    const head = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.24, 0.56, 4)), scaleMat);
    head.rotation.x = Math.PI / 2;
    head.position.set(0, 0.50, 0.68);
    g.add(head);

    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.08, 0.24, 3)), spineMat);
      fin.position.set(0, 0.68, 0.30 - i * 0.24);
      g.add(fin);
    }

    for (const s of [-1, 1] as const) {
      const eye = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.08, 0.08, 0.08)), eyeMat);
      eye.position.set(s * 0.13, 0.56, 0.62);
      const legF = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.28, 0.14, 0.14)), scaleMat);
      legF.position.set(s * 0.34, 0.18, 0.26);
      legF.rotation.z = s * 0.45;
      const legB = legF.clone();
      legB.position.z = -0.26;
      g.add(eye, legF, legB);
    }
    return g;
  }

  if (kind === 'magmaBat') {
    const bodyMat = createPs1Material({ color: 0x3b1822, roughness: 0.78 });
    const wingMat = createPs1Material({
      color: 0xd9381e,
      emissive: 0x4d0e00,
      emissiveIntensity: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.68,
    });
    const eyeMat = createPs1Material({ color: 0xffd21a, emissive: 0xff8800, emissiveIntensity: 1.0 });

    const body = new THREE.Mesh(createTaperedPrism(0.20, 0.28, 0.64, 5), bodyMat);
    body.position.y = 1.05;
    body.castShadow = true;
    g.add(body);

    for (const s of [-1, 1] as const) {
      const wingGroup = new THREE.Group();
      wingGroup.name = s < 0 ? 'leftWing' : 'rightWing';
      wingGroup.position.set(s * 0.18, 1.14, 0);
      const wing = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.42, 0.92, 3)), wingMat);
      wing.rotation.z = s * -Math.PI / 2;
      wing.scale.set(0.24, 1.0, 0.85);
      wing.position.set(s * 0.46, 0, -0.05);
      wingGroup.add(wing);
      g.add(wingGroup);

      const ear = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.09, 0.26, 4)), bodyMat);
      ear.position.set(s * 0.14, 1.46, 0.05);
      const eye = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.08, 0.07, 0.06)), eyeMat);
      eye.position.set(s * 0.09, 1.22, 0.24);
      g.add(ear, eye);
    }
    return g;
  }

  if (kind === 'labThrower') {
    const isCastle = variant === 'castle';
    // Classic white-coat Stormy Ascent Lab Assistant (throws pink flasks!) or Toxic Sewer Worker (throws acid barrels)
    const coatMat = createPs1Material({ color: isCastle ? 0xd9e0dc : 0x26292e, roughness: isCastle ? 0.72 : 0.85 });
    const shirtMat = createPs1Material({ color: isCastle ? 0x1b1e24 : 0xaeb5ba, roughness: 0.8 });
    const skinMat = createPs1Material({ color: isCastle ? 0xe0b494 : 0xc2b886, roughness: 0.82 });
    const darkMat = createPs1Material({ color: 0x151519, roughness: 0.78 });
    const gloveMat = createPs1Material({ color: isCastle ? 0x241d29 : 0x382820, roughness: 0.75 });
    const goggleMat = createPs1Material({
      color: isCastle ? 0x45ff6b : 0x39ff14,
      emissive: isCastle ? 0x16b83e : 0x16b800,
      emissiveIntensity: 0.85,
    });
    const hairMat = createPs1Material({ color: 0x3a2b42, roughness: 0.85 });
    const barrelMat = createPs1Material(
      textures?.toxicBarrel
        ? { map: textures.toxicBarrel, color: 0xffffff, roughness: 0.6 }
        : { color: 0x4b5752, roughness: 0.65 },
    );
    const acidRimMat = createPs1Material({
      color: 0x39ff14,
      emissive: 0x1ee614,
      emissiveIntensity: 1.05,
      roughness: 0.25,
    });
    const flaskBulbMat = createPs1Material({
      color: 0xff3ec9,
      emissive: 0xd90098,
      emissiveIntensity: 1.05,
      roughness: 0.22,
    });
    const flaskGlassMat = createPs1Material({
      color: 0xd8f4ff,
      roughness: 0.25,
    });

    for (const s of [-1, 1] as const) {
      const boot = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.24, 0.28, 0.38)), darkMat);
      boot.position.set(s * 0.22, 0.14, 0.06);
      g.add(boot);
    }

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'throwerTorso';
    torsoGroup.position.set(0, 0.28, 0);
    g.add(torsoGroup);

    const coat = new THREE.Mesh(createTaperedPrism(0.46, 0.56, 1.38, 6), coatMat);
    coat.position.y = 0.72;
    coat.castShadow = true;
    torsoGroup.add(coat);

    const tieFront = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.28, 0.62, 0.14)), shirtMat);
    tieFront.position.set(0, 1.04, 0.44);
    torsoGroup.add(tieFront);

    const head = new THREE.Mesh(createTaperedPrism(0.32, 0.26, 0.64, 6), skinMat);
    head.position.set(0, 1.68, 0.08);
    torsoGroup.add(head);

    if (isCastle) {
      for (const s of [-1, 1] as const) {
        const goggleLens = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 8)), goggleMat);
        goggleLens.rotation.x = Math.PI / 2;
        goggleLens.position.set(s * 0.13, 1.78, 0.34);
        const hairTuft = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.12, 0.34, 4)), hairMat);
        hairTuft.position.set(s * 0.18, 2.02, 0.02);
        hairTuft.rotation.z = s * -0.45;
        torsoGroup.add(goggleLens, hairTuft);
      }
    } else {
      const brow = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.56, 0.14, 0.22)), goggleMat);
      brow.position.set(0, 1.82, 0.28);
      torsoGroup.add(brow);
    }

    // Articulated Arm Pivot at Shoulder Height (animates down->pickup->overhead->throw!)
    const armsPivot = new THREE.Group();
    armsPivot.name = 'throwerArms';
    armsPivot.position.set(0, 1.34, 0.06);
    torsoGroup.add(armsPivot);

    for (const s of [-1, 1] as const) {
      const arm = new THREE.Mesh(createTaperedPrism(0.11, 0.14, 0.92, 5), coatMat);
      arm.rotation.x = Math.PI / 2;
      arm.position.set(s * 0.54, 0.02, 0.42);
      armsPivot.add(arm);

      const glove = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.16, 0)), gloveMat);
      glove.position.set(s * 0.58, 0.02, 0.86);
      armsPivot.add(glove);
    }

    const barrelGroup = new THREE.Group();
    barrelGroup.name = 'labHeldBarrel';
    if (isCastle) {
      barrelGroup.position.set(0, 0.06, 0.92);
      const bulb = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.30, 0)), flaskBulbMat);
      const neck = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.10, 0.13, 0.28, 6)), flaskGlassMat);
      neck.position.y = 0.32;
      barrelGroup.add(bulb, neck);
    } else {
      barrelGroup.position.set(0, 0.04, 1.12);
      const barrelMesh = new THREE.Mesh(
        toFacetedTriangles(new THREE.CylinderGeometry(0.50, 0.50, 1.18, 10)),
        barrelMat,
      );
      barrelMesh.rotation.z = Math.PI / 2;
      barrelGroup.add(barrelMesh);
      for (const gx of [-0.24, 0.24]) {
        const ring = new THREE.Mesh(toFacetedTriangles(new THREE.TorusGeometry(0.51, 0.04, 4, 10)), acidRimMat);
        ring.rotation.y = Math.PI / 2;
        ring.position.x = gx;
        barrelGroup.add(ring);
      }
    }
    armsPivot.add(barrelGroup);
    return g;
  }

  if (kind === 'toxicRat') {
    const furMat = createPs1Material({ color: 0x4b5c47, roughness: 0.86 });
    const tailMat = createPs1Material({ color: 0xd97398, roughness: 0.78 });
    const acidMat = createPs1Material({ color: 0x39ff14, emissive: 0x16b800, emissiveIntensity: 0.95 });
    const eyeMat = createPs1Material({ color: 0xff2a2a, emissive: 0xcc0000, emissiveIntensity: 0.9 });

    const body = new THREE.Mesh(createTaperedPrism(0.30, 0.42, 0.96, 6), furMat);
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.44;
    body.castShadow = true;
    g.add(body);

    const snout = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.24, 0.54, 4)), furMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.48, 0.68);
    g.add(snout);

    const tail = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.08, 0.95, 4)), tailMat);
    tail.rotation.x = -Math.PI / 2 + 0.22;
    tail.position.set(0, 0.46, -0.82);
    g.add(tail);

    for (let i = 0; i < 3; i++) {
      const spore = new THREE.Mesh(toFacetedTriangles(new THREE.OctahedronGeometry(0.14, 0)), acidMat);
      spore.position.set((i - 1) * 0.14, 0.78, 0.12 - i * 0.22);
      g.add(spore);
    }

    for (const s of [-1, 1] as const) {
      const ear = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 6)), tailMat);
      ear.rotation.x = Math.PI / 2;
      ear.position.set(s * 0.24, 0.76, 0.34);
      const eye = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.08, 0.08, 0.06)), eyeMat);
      eye.position.set(s * 0.12, 0.56, 0.66);
      g.add(ear, eye);
    }
    return g;
  }

  if (kind === 'castleGuard') {
    const armorMat = createPs1Material({ color: 0x3b2c59, roughness: 0.45, metalness: 0.45 });
    const trimMat = createPs1Material({ color: 0xd49b1a, roughness: 0.4, metalness: 0.35 });
    const visorMat = createPs1Material({ color: 0xff2a2a, emissive: 0xb30000, emissiveIntensity: 0.9 });
    const steelMat = createPs1Material({ color: 0xc2ccd6, roughness: 0.32, metalness: 0.55 });

    const body = new THREE.Mesh(createTaperedPrism(0.42, 0.52, 1.05, 6), armorMat);
    body.position.y = 0.72;
    body.castShadow = true;
    g.add(body);

    const helm = new THREE.Mesh(createTaperedPrism(0.32, 0.26, 0.52, 6), armorMat);
    helm.position.y = 1.48;
    g.add(helm);

    const visor = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.38, 0.10, 0.16)), visorMat);
    visor.position.set(0, 1.48, 0.26);
    g.add(visor);

    for (const s of [-1, 1] as const) {
      const horn = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.09, 0.36, 4)), trimMat);
      horn.position.set(s * 0.24, 1.76, 0);
      horn.rotation.z = s * -0.45;
      g.add(horn);
    }

    const shield = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.68, 0.88, 0.14)), trimMat);
    shield.position.set(-0.56, 0.82, 0.24);
    shield.rotation.y = 0.35;
    g.add(shield);

    const lance = new THREE.Mesh(createTaperedPrism(0.05, 0.08, 1.45, 5), steelMat);
    lance.rotation.x = Math.PI / 2;
    lance.position.set(0.56, 0.84, 0.42);
    g.add(lance);
    return g;
  }

  if (kind === 'gargoyle') {
    const stoneMat = createPs1Material({ color: 0x453b59, roughness: 0.78 });
    const glowMat = createPs1Material({ color: 0xc77dff, emissive: 0x7b2cbf, emissiveIntensity: 1.05 });

    const torso = new THREE.Mesh(createTaperedPrism(0.28, 0.42, 0.88, 6), stoneMat);
    torso.position.y = 1.05;
    torso.castShadow = true;
    g.add(torso);

    const head = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.42, 0.38, 0.46)), stoneMat);
    head.position.set(0, 1.62, 0.14);
    g.add(head);

    for (const s of [-1, 1] as const) {
      const wingGroup = new THREE.Group();
      wingGroup.name = s < 0 ? 'leftWing' : 'rightWing';
      wingGroup.position.set(s * 0.24, 1.24, -0.10);
      const wing = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.42, 1.05, 3)), stoneMat);
      wing.rotation.z = s * -Math.PI / 2;
      wing.scale.set(0.26, 1.0, 0.9);
      wing.position.set(s * 0.52, 0, -0.08);
      wingGroup.add(wing);
      g.add(wingGroup);

      const horn = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.09, 0.38, 4)), stoneMat);
      horn.position.set(s * 0.18, 1.92, 0.10);
      horn.rotation.z = s * -0.45;
      const eye = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.10, 0.08, 0.06)), glowMat);
      eye.position.set(s * 0.11, 1.66, 0.37);
      g.add(horn, eye);
    }
    return g;
  }

  if (kind === 'condor') {
    // Classic PS1 Stormy Ascent Giant Winged Condor Vulture!
    const bodyMat = createPs1Material({ color: 0x3c3430, roughness: 0.78 });
    const featherMat = createPs1Material({ color: 0x524844, roughness: 0.82 });
    const ruffMat = createPs1Material({ color: 0x9aa29e, roughness: 0.85 });
    const skinMat = createPs1Material({ color: 0xd98a73, roughness: 0.7 });
    const beakMat = createPs1Material({ color: 0xf59e0b, roughness: 0.52 });
    const eyeMat = createPs1Material({ color: 0xffffff, roughness: 0.3 });
    const pupilMat = createPs1Material({ color: 0x111827, roughness: 0.3 });

    const body = new THREE.Mesh(createTaperedPrism(0.32, 0.48, 1.05, 6), bodyMat);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.65, 0);
    body.castShadow = true;
    g.add(body);

    const ruff = new THREE.Mesh(toFacetedTriangles(new THREE.TorusGeometry(0.34, 0.11, 4, 7)), ruffMat);
    ruff.position.set(0, 0.78, 0.42);
    g.add(ruff);

    const neck = new THREE.Mesh(createTaperedPrism(0.16, 0.22, 0.42, 5), skinMat);
    neck.rotation.x = Math.PI * 0.32;
    neck.position.set(0, 0.90, 0.62);
    g.add(neck);

    const head = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.22, 0)), skinMat);
    head.position.set(0, 1.02, 0.82);
    g.add(head);

    const beak = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.12, 0.42, 4)), beakMat);
    beak.rotation.x = Math.PI * 0.55;
    beak.position.set(0, 0.96, 1.08);
    g.add(beak);

    const tail = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.36, 0.72, 4)), featherMat);
    tail.rotation.x = -Math.PI / 2;
    tail.scale.set(1.1, 1, 0.22);
    tail.position.set(0, 0.62, -0.78);
    g.add(tail);

    for (const s of [-1, 1] as const) {
      const wingGroup = new THREE.Group();
      wingGroup.name = s < 0 ? 'leftWing' : 'rightWing';
      wingGroup.position.set(s * 0.34, 0.76, 0.05);

      const innerWing = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.92, 0.10, 0.64)), bodyMat);
      innerWing.position.set(s * 0.46, 0, -0.05);
      const outerTip = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.36, 0.86, 3)), featherMat);
      outerTip.rotation.z = s * (-Math.PI / 2);
      outerTip.scale.set(0.24, 1, 1.05);
      outerTip.position.set(s * 1.12, -0.04, -0.10);
      wingGroup.add(innerWing, outerTip);
      g.add(wingGroup);

      const eye = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.09, 0.09, 0.06)), eyeMat);
      eye.position.set(s * 0.14, 1.06, 0.94);
      const pupil = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.05, 0.05, 0.04)), pupilMat);
      pupil.position.set(s * 0.16, 1.06, 0.97);
      const talon = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.08, 0.32, 4)), beakMat);
      talon.rotation.x = Math.PI;
      talon.position.set(s * 0.18, 0.28, -0.05);
      g.add(eye, pupil, talon);
    }
    return g;
  }

  if (kind === 'urchin') {
    const coreMat = createPs1Material({ color: 0x5c2473, roughness: 0.58 });
    const spikeMat = createPs1Material({
      color: 0xe63946,
      emissive: 0x3b0910,
      emissiveIntensity: 0.4,
      roughness: 0.4,
    });
    const core = new THREE.Mesh(toFacetedTriangles(new THREE.IcosahedronGeometry(0.42, 0)), coreMat);
    core.position.y = 0.52;
    core.castShadow = true;
    g.add(core);

    const dirs = [
      [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
      [0.7, 0.7, 0], [-0.7, 0.7, 0], [0, 0.7, 0.7], [0, 0.7, -0.7],
    ];
    for (const [dx, dy, dz] of dirs) {
      const spike = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.10, 0.36, 4)), spikeMat);
      spike.position.set(dx * 0.46, 0.52 + dy * 0.46, dz * 0.46);
      spike.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(dx, dy, dz).normalize(),
      );
      g.add(spike);
    }
    return g;
  }

  if (kind === 'idol') {
    const stoneMat = createPs1Material({ color: 0x596666, roughness: 0.85 });
    const glowMat = createPs1Material({
      color: 0xffaa00,
      emissive: 0xff6600,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    });
    const head = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.76, 1.05, 0.68)), stoneMat);
    head.position.y = 0.68;
    head.castShadow = true;
    g.add(head);

    const crown = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.48, 0.36, 0.25, 6)), stoneMat);
    crown.position.y = 1.32;
    g.add(crown);

    for (const s of [-1, 1] as const) {
      const eye = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.16, 0.14, 0.1)), glowMat);
      eye.position.set(s * 0.18, 0.78, 0.34);
      g.add(eye);
    }
    const mouth = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.42, 0.14, 0.1)), glowMat);
    mouth.position.set(0, 0.42, 0.34);
    g.add(mouth);
    return g;
  }

  if (kind === 'sawmine') {
    // Floating industrial sawblade hover-mine (matching image_46f663ad.png & image_eaaf6b73.png!)
    const hullMat = createPs1Material({ color: 0x3b4047, roughness: 0.55, metalness: 0.45 });
    const stripeMat = createPs1Material({ color: 0xe61c14, emissive: 0x550000, emissiveIntensity: 0.4 });
    const bladeMat = createPs1Material({ color: 0xd9e4ec, roughness: 0.3, metalness: 0.65 });
    const pipeMat = createPs1Material({ color: 0x1c1f24, roughness: 0.65 });

    const sphere = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.54, 0)), hullMat);
    sphere.position.y = 0.95;
    sphere.castShadow = true;
    g.add(sphere);

    const band = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.56, 0.56, 0.16, 8)), stripeMat);
    band.position.y = 0.95;
    g.add(band);

    const sawRing = new THREE.Group();
    sawRing.position.y = 0.95;
    sawRing.name = 'rotor';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tooth = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.14, 0.45, 3)), bladeMat);
      tooth.position.set(Math.cos(a) * 0.64, 0, Math.sin(a) * 0.64);
      tooth.rotation.z = -Math.PI / 2;
      tooth.rotation.y = -a;
      sawRing.add(tooth);
    }
    g.add(sawRing);

    const exhaust = new THREE.Mesh(createTaperedPrism(0.09, 0.11, 0.46, 5), pipeMat);
    exhaust.position.set(-0.14, 1.56, -0.08);
    exhaust.rotation.z = 0.35;
    g.add(exhaust);
    return g;
  }

  if (kind === 'venusFlytrap') {
    return buildDetailedVenusFlytrapGroup('flytrap');
  }

  if (kind === 'piranha') {
    // Leaping PS1 Orange Piranha Fish with jagged teeth (matching images_f633bfbc.jpg!)
    const bodyMat = createPs1Material({ color: 0xf97316, roughness: 0.52 });
    const bellyMat = createPs1Material({ color: 0xfacc15, roughness: 0.58 });
    const finMat = createPs1Material({ color: 0xdc2626, roughness: 0.55 });
    const mouthMat = createPs1Material({ color: 0x5c0a0a, roughness: 0.65 });
    const toothMat = createPs1Material({ color: 0xffffff, roughness: 0.35 });
    const eyeMat = createPs1Material({ color: 0xffffff, roughness: 0.3 });
    const pupilMat = createPs1Material({ color: 0x0f172a, roughness: 0.3 });

    const fishBody = new THREE.Group();
    fishBody.name = 'piranhaBody';

    const hull = new THREE.Mesh(toFacetedTriangles(new THREE.OctahedronGeometry(0.56, 0)), bodyMat);
    hull.scale.set(0.68, 1.05, 1.38);
    hull.castShadow = true;
    fishBody.add(hull);

    const chest = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.38, 0)), bellyMat);
    chest.position.set(0, -0.22, 0.12);
    chest.scale.set(0.75, 0.9, 1.2);
    fishBody.add(chest);

    const dorsal = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.24, 0.58, 4)), finMat);
    dorsal.position.set(0, 0.62, -0.10);
    dorsal.rotation.x = -0.35;
    dorsal.scale.set(0.35, 1, 1.3);
    fishBody.add(dorsal);

    const tail = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.38, 0.62, 4)), finMat);
    tail.position.set(0, 0, -0.82);
    tail.rotation.x = -Math.PI / 2;
    tail.scale.set(0.32, 1, 1.25);
    fishBody.add(tail);

    const jawDark = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.46, 0.38, 0.28)), mouthMat);
    jawDark.position.set(0, 0.04, 0.64);
    fishBody.add(jawDark);

    for (let t = -2; t <= 2; t++) {
      const upperT = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.052, 0.16, 3)), toothMat);
      upperT.position.set(t * 0.095, 0.16, 0.76);
      upperT.rotation.x = Math.PI;
      const lowerT = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.052, 0.16, 3)), toothMat);
      lowerT.position.set(t * 0.095, -0.10, 0.76);
      fishBody.add(upperT, lowerT);
    }

    for (const s of [-1, 1] as const) {
      const eye = new THREE.Mesh(toFacetedTriangles(new THREE.SphereGeometry(0.145, 7, 5)), eyeMat);
      eye.position.set(s * 0.24, 0.24, 0.38);
      const pupil = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.075, 0.085, 0.06)), pupilMat);
      pupil.position.set(s * 0.32, 0.24, 0.44);
      const sideFin = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.14, 0.36, 4)), bellyMat);
      sideFin.position.set(s * 0.38, -0.12, 0.0);
      sideFin.rotation.z = s * -1.15;
      fishBody.add(eye, pupil, sideFin);
    }

    g.add(fishBody);
    return g;
  }

  if (kind === 'yeti') {
    const furMat = createPs1Material({ map: textures?.snow, color: 0xf4fbff, roughness: 0.78 });
    const iceMat = createPs1Material({ map: textures?.glacierWall, color: 0x72ebff, emissive: 0x1680b8, emissiveIntensity: 0.4, roughness: 0.28 });
    const faceMat = createPs1Material({ color: 0x2c4b69, roughness: 0.75 });
    const eyeMat = createPs1Material({ color: 0x7ff5ff, emissive: 0x38d8ff, emissiveIntensity: 1.0, roughness: 0.2 });

    const body = new THREE.Group();
    body.name = 'yetiBody';
    const torso = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(1.18, 1.08, 0.86)), furMat);
    torso.position.y = 1.05;
    torso.castShadow = true;
    body.add(torso);

    const chest = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.82, 0.62, 0.28)), iceMat);
    chest.position.set(0, 1.02, 0.36);
    body.add(chest);

    const head = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.76, 0.62, 0.68)), furMat);
    head.position.set(0, 1.78, 0.14);
    head.castShadow = true;
    body.add(head);

    const face = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.56, 0.36, 0.16)), faceMat);
    face.position.set(0, 1.76, 0.44);
    body.add(face);

    for (const s of [-1, 1] as const) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.08), eyeMat);
      eye.position.set(s * 0.16, 1.82, 0.51);
      const horn = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.12, 0.44, 4)), iceMat);
      horn.position.set(s * 0.42, 2.02, 0.1);
      horn.rotation.z = s * -0.65;
      const spike = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.18, 0.48, 4)), iceMat);
      spike.position.set(s * 0.62, 1.62, 0.0);
      spike.rotation.z = s * -0.45;
      const arm = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.38, 0.92, 0.38)), furMat);
      arm.position.set(s * 0.78, 0.95, 0.14);
      arm.name = s < 0 ? 'armL' : 'armR';
      const fist = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.46, 0.42, 0.46)), iceMat);
      fist.position.set(0, -0.42, 0.08);
      arm.add(fist);
      const leg = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.4, 0.52, 0.44)), furMat);
      leg.position.set(s * 0.34, 0.28, 0);
      body.add(eye, horn, spike, arm, leg);
    }

    const shockRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.13, 4, 12),
      createPs1Material({ color: 0x7ef5ff, emissive: 0x22c8ff, emissiveIntensity: 0.95, roughness: 0.2, transparent: true, opacity: 0.9 }),
    );
    shockRing.rotation.x = Math.PI / 2;
    shockRing.position.y = 0.16;
    shockRing.name = 'shockRing';
    shockRing.visible = false;
    g.add(body, shockRing);
    return g;
  }

  if (kind === 'frostPenguin') {
    const suitMat = createPs1Material({ color: 0x16315e, roughness: 0.42 });
    const bellyMat = createPs1Material({ map: textures?.snow, color: 0xffffff, roughness: 0.62 });
    const beakMat = createPs1Material({ color: 0xff8a1f, roughness: 0.5 });
    const crestMat = createPs1Material({ color: 0x6ceeff, emissive: 0x1c84a8, emissiveIntensity: 0.45, roughness: 0.3 });

    const body = new THREE.Group();
    body.name = 'penguinBody';
    const torso = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.36, 0.48, 1.02, 7)), suitMat);
    torso.position.y = 0.62;
    torso.castShadow = true;
    const belly = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.56, 0.72, 0.28)), bellyMat);
    belly.position.set(0, 0.56, 0.29);
    const head = new THREE.Mesh(toFacetedTriangles(new THREE.SphereGeometry(0.34, 7, 5)), suitMat);
    head.position.set(0, 1.18, 0.04);
    const beak = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.14, 0.38, 4)), beakMat);
    beak.position.set(0, 1.12, 0.44);
    beak.rotation.x = Math.PI / 2;
    const crest = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.14, 0.36, 4)), crestMat);
    crest.position.set(0, 1.54, -0.02);
    body.add(torso, belly, head, beak, crest);

    const eyeMat = createPs1Material({ color: 0xffffff, roughness: 0.3 });
    for (const s of [-1, 1] as const) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.08), eyeMat);
      eye.position.set(s * 0.15, 1.24, 0.31);
      const flipper = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.16, 0.52, 0.26)), suitMat);
      flipper.position.set(s * 0.46, 0.68, 0);
      flipper.rotation.z = s * -0.32;
      const foot = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.24, 0.14, 0.36)), beakMat);
      foot.position.set(s * 0.2, 0.08, 0.12);
      body.add(eye, flipper, foot);
    }

    g.add(body);
    return g;
  }

  if (kind === 'cloudKnight') {
    const marbleMat = createPs1Material({ map: textures?.marble, color: 0xfff8eb, roughness: 0.45 });
    const goldMat = createPs1Material({ map: textures?.gold, color: 0xffd052, emissive: 0x8a5808, emissiveIntensity: 0.35, roughness: 0.32 });
    const visorMat = createPs1Material({ color: 0xfff2a6, emissive: 0xffaa00, emissiveIntensity: 0.85, roughness: 0.2 });

    const body = new THREE.Group();
    body.name = 'knightBody';
    const torso = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.84, 0.96, 0.56)), marbleMat);
    torso.position.y = 1.08;
    torso.castShadow = true;
    const helm = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.54, 0.54, 0.54)), goldMat);
    helm.position.set(0, 1.82, 0);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.12), visorMat);
    visor.position.set(0, 1.82, 0.26);
    const plume = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.18, 0.52, 4)), visorMat);
    plume.position.set(0, 2.22, -0.04);
    body.add(torso, helm, visor, plume);

    for (const s of [-1, 1] as const) {
      const wing = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.95, 0.36, 0.08)), marbleMat);
      wing.position.set(s * 0.84, 1.38, -0.24);
      wing.name = s < 0 ? 'leftWing' : 'rightWing';
      const pauldron = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.38, 0.32, 0.42)), goldMat);
      pauldron.position.set(s * 0.58, 1.46, 0);
      body.add(wing, pauldron);
    }

    const shield = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.82, 1.02, 0.16)), goldMat);
    shield.position.set(0.36, 1.12, 0.46);
    shield.name = 'knightShield';
    const lance = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.1, 1.55, 5)), goldMat);
    lance.position.set(-0.62, 1.15, 0.52);
    lance.rotation.x = Math.PI / 2;
    body.add(shield, lance);

    g.add(body);
    return g;
  }

  if (kind === 'windSprite') {
    const airMat = createPs1Material({ color: 0xfff8eb, emissive: 0xd9a86c, emissiveIntensity: 0.42, roughness: 0.35, transparent: true, opacity: 0.92 });
    const goldMat = createPs1Material({ map: textures?.gold, color: 0xffd566, emissive: 0x9c6508, emissiveIntensity: 0.5, roughness: 0.3 });

    const vortex = new THREE.Group();
    vortex.name = 'vortexSpin';
    const tier1 = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.68, 0.72, 7)), airMat);
    tier1.rotation.x = Math.PI;
    tier1.position.y = 0.78;
    const tier2 = new THREE.Mesh(toFacetedTriangles(new THREE.TorusGeometry(0.56, 0.14, 5, 10)), goldMat);
    tier2.rotation.x = Math.PI / 2;
    tier2.position.y = 1.12;
    const tier3 = new THREE.Mesh(toFacetedTriangles(new THREE.OctahedronGeometry(0.42, 0)), airMat);
    tier3.position.y = 1.52;
    const crown = new THREE.Mesh(toFacetedTriangles(new THREE.TorusGeometry(0.46, 0.08, 4, 8)), goldMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 1.88;
    vortex.add(tier1, tier2, tier3, crown);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const blade = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.48, 0.14, 0.12)), goldMat);
      blade.position.set(Math.cos(a) * 0.92, 1.18, Math.sin(a) * 0.92);
      blade.rotation.y = -a;
      vortex.add(blade);
    }

    const shockRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.14, 4, 12),
      createPs1Material({ color: 0xffe48f, emissive: 0xffb326, emissiveIntensity: 0.9, roughness: 0.25, transparent: true, opacity: 0.88 }),
    );
    shockRing.rotation.x = Math.PI / 2;
    shockRing.position.y = 0.85;
    shockRing.name = 'shockRing';
    shockRing.visible = false;
    g.add(vortex, shockRing);
    return g;
  }

  if (kind === 'crystalGolem') {
    const rockMat = createPs1Material({ map: textures?.crystalRock, color: 0xbda3ff, roughness: 0.72 });
    const coreMat = createPs1Material({ color: 0x52f2ff, emissive: 0x18b4e8, emissiveIntensity: 0.95, roughness: 0.2 });
    const gemMat = createPs1Material({ color: 0xff52dc, emissive: 0xa61692, emissiveIntensity: 0.78, roughness: 0.25 });

    const body = new THREE.Group();
    body.name = 'golemBody';
    const torso = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(1.12, 1.14, 0.78)), rockMat);
    torso.position.y = 1.12;
    torso.castShadow = true;
    const core = new THREE.Mesh(toFacetedTriangles(new THREE.OctahedronGeometry(0.38, 0)), coreMat);
    core.position.set(0, 1.18, 0.42);
    core.name = 'golemCore';
    const head = new THREE.Mesh(toFacetedTriangles(new THREE.OctahedronGeometry(0.46, 0)), rockMat);
    head.position.set(0, 1.98, 0);
    body.add(torso, core, head);

    for (const s of [-1, 1] as const) {
      const crystal = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.24, 0.76, 5)), gemMat);
      crystal.position.set(s * 0.62, 1.72, 0);
      crystal.rotation.z = s * -0.4;
      const fist = new THREE.Mesh(toFacetedTriangles(new THREE.OctahedronGeometry(0.38, 0)), rockMat);
      fist.position.set(s * 0.92, 0.96, 0.22);
      fist.name = s < 0 ? 'fistL' : 'fistR';
      const leg = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.4, 0.56, 0.44)), rockMat);
      leg.position.set(s * 0.34, 0.28, 0);
      body.add(crystal, fist, leg);
    }

    const shockRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.14, 4, 12),
      createPs1Material({ color: 0xff52dc, emissive: 0xd918bf, emissiveIntensity: 0.95, roughness: 0.2, transparent: true, opacity: 0.9 }),
    );
    shockRing.rotation.x = Math.PI / 2;
    shockRing.position.y = 0.16;
    shockRing.name = 'shockRing';
    shockRing.visible = false;
    g.add(body, shockRing);
    return g;
  }

  if (kind === 'geodeBeetle') {
    const shellMat = createPs1Material({ color: 0xe638c6, emissive: 0x6e0e63, emissiveIntensity: 0.52, roughness: 0.28 });
    const bellyMat = createPs1Material({ map: textures?.crystalRock, color: 0x8d6de0, roughness: 0.75 });
    const hornMat = createPs1Material({ color: 0x5ef2ff, emissive: 0x1680b8, emissiveIntensity: 0.75, roughness: 0.25 });

    const wheel = new THREE.Group();
    wheel.name = 'beetleWheel';
    wheel.position.y = 0.62;
    const shell = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.56, 0)), shellMat);
    shell.castShadow = true;
    const band = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.86, 0.38, 0.96)), bellyMat);
    band.position.y = -0.18;
    wheel.add(shell, band);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spine = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.14, 0.36, 4)), hornMat);
      spine.position.set(0, Math.cos(a) * 0.58, Math.sin(a) * 0.58);
      spine.rotation.x = a;
      wheel.add(spine);
    }
    g.add(wheel);
    return g;
  }

  const metalMat = createPs1Material({ color: 0x3b354a, roughness: 0.32, metalness: 0.65 });
  const coreMat = createPs1Material({
    color: 0xff3b30,
    emissive: 0xff2200,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const body = new THREE.Mesh(toFacetedTriangles(new THREE.OctahedronGeometry(0.48, 0)), metalMat);
  body.position.y = 0.85;
  body.castShadow = true;
  g.add(body);

  const eye = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.26, 0.18, 0.18)), coreMat);
  eye.position.set(0, 0.85, 0.38);
  g.add(eye);

  const rotor = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(1.35, 0.06, 0.16)), metalMat);
  rotor.position.y = 1.38;
  rotor.name = 'rotor';
  g.add(rotor);

  return g;
}

export function createHazardModel(
  kind: HazardKind,
  length = 3.6,
  textures?: Ps1TextureSet,
): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'boulder') {
    const rockMat = createPs1Material({ color: 0x6b5c4d, roughness: 0.88 });
    const bandMat = createPs1Material({ color: 0x9c2c1b, roughness: 0.65 });
    const boulder = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.88, 0)), rockMat);
    boulder.position.y = 0.88;
    boulder.castShadow = true;
    g.add(boulder);
    const band = new THREE.Mesh(toFacetedTriangles(new THREE.TorusGeometry(0.82, 0.12, 4, 8)), bandMat);
    band.position.y = 0.88;
    g.add(band);
    return g;
  }

  if (kind === 'acidBarrel') {
    const barrelRoll = new THREE.Group();
    barrelRoll.name = 'barrelRoll';
    barrelRoll.position.y = 0.64;

    const bodyMat = createPs1Material(
      textures?.toxicBarrel
        ? { map: textures.toxicBarrel, color: 0xffffff, emissive: 0x0e2412, emissiveIntensity: 0.45, roughness: 0.58 }
        : { color: 0x4b5752, emissive: 0x0e2412, emissiveIntensity: 0.45, roughness: 0.6 },
    );
    const rimMat = createPs1Material({ color: 0x2a2f33, roughness: 0.55, metalness: 0.25 });
    const acidGlowMat = createPs1Material({
      color: 0x4bff24,
      emissive: 0x24f018,
      emissiveIntensity: 1.25,
      roughness: 0.22,
    });

    const drum = new THREE.Mesh(
      toFacetedTriangles(new THREE.CylinderGeometry(0.68, 0.68, 1.48, 12, 1)),
      bodyMat,
    );
    drum.rotation.z = Math.PI / 2;
    drum.castShadow = true;
    barrelRoll.add(drum);

    for (const rx of [-0.71, 0.71]) {
      const capRim = new THREE.Mesh(
        toFacetedTriangles(new THREE.TorusGeometry(0.66, 0.065, 5, 12)),
        rimMat,
      );
      capRim.rotation.y = Math.PI / 2;
      capRim.position.x = rx;
      barrelRoll.add(capRim);
    }

    for (const gx of [-0.34, 0, 0.34]) {
      const glowHoop = new THREE.Mesh(
        toFacetedTriangles(new THREE.TorusGeometry(0.69, gx === 0 ? 0.075 : 0.055, 4, 12)),
        acidGlowMat,
      );
      glowHoop.rotation.y = Math.PI / 2;
      glowHoop.position.x = gx;
      barrelRoll.add(glowHoop);
    }

    g.add(barrelRoll);
    return g;
  }

  if (kind === 'crusher') {
    const stoneMat = createPs1Material({ color: 0x4b5759, roughness: 0.85 });
    const warnMat = createPs1Material({ color: 0xd9381e, emissive: 0x551000, emissiveIntensity: 0.4 });
    const block = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(2.3, 2.2, 2.3)), stoneMat);
    block.position.y = 1.1;
    block.castShadow = true;
    g.add(block);
    const face = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(1.7, 0.36, 2.36)), warnMat);
    face.position.y = 0.45;
    g.add(face);
    return g;
  }

  if (kind === 'slimejet') {
    const drainMat = createPs1Material({ color: 0x394047, roughness: 0.65 });
    const rimMat = createPs1Material({ color: 0xd9381e, roughness: 0.7 });
    const jetMat = createPs1Material({
      color: 0x39ff14,
      emissive: 0x16b800,
      emissiveIntensity: 1.05,
      transparent: true,
      opacity: 0.82,
    });
    const vent = new THREE.Mesh(createTaperedPrism(0.76, 0.68, 0.24, 6), drainMat);
    vent.position.y = 0.12;
    g.add(vent);
    const rim = new THREE.Mesh(toFacetedTriangles(new THREE.TorusGeometry(0.65, 0.09, 4, 8)), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.24;
    g.add(rim);
    const col = new THREE.Mesh(createTaperedPrism(0.42, 0.28, 3.2, 6), jetMat);
    col.position.y = 1.65;
    col.name = 'slimeJetCol';
    g.add(col);
    return g;
  }

  if (kind === 'lavaGeyser') {
    const rockMat = createPs1Material({ color: 0x291a18, roughness: 0.9 });
    const emberMat = createPs1Material({ color: 0xff6b00, emissive: 0xff3300, emissiveIntensity: 0.9 });
    const jetMat = createPs1Material({
      color: 0xff9f1c,
      emissive: 0xff4500,
      emissiveIntensity: 1.25,
      transparent: true,
      opacity: 0.86,
    });
    const crater = new THREE.Mesh(createTaperedPrism(0.88, 0.66, 0.30, 7), rockMat);
    crater.position.y = 0.15;
    g.add(crater);
    const rim = new THREE.Mesh(toFacetedTriangles(new THREE.TorusGeometry(0.64, 0.10, 4, 8)), emberMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.28;
    g.add(rim);
    const col = new THREE.Mesh(createTaperedPrism(0.46, 0.24, 3.4, 6), jetMat);
    col.position.y = 1.75;
    col.name = 'lavaJetCol';
    g.add(col);
    return g;
  }

  if (kind === 'steamJet') {
    const pipeMat = createPs1Material({ color: 0x8f4318, roughness: 0.58, metalness: 0.35 });
    const collarMat = createPs1Material({ color: 0x3b4248, roughness: 0.5, metalness: 0.45 });
    const steamMat = createPs1Material({
      color: 0xe6faff,
      emissive: 0x99e2ff,
      emissiveIntensity: 0.68,
      transparent: true,
      opacity: 0.78,
    });
    const flange = new THREE.Mesh(createTaperedPrism(0.66, 0.54, 0.28, 8), collarMat);
    flange.position.y = 0.14;
    const nozzle = new THREE.Mesh(createTaperedPrism(0.44, 0.36, 0.24, 8), pipeMat);
    nozzle.position.y = 0.36;
    g.add(flange, nozzle);
    const col = new THREE.Mesh(createTaperedPrism(0.28, 0.62, 3.3, 7), steamMat);
    col.position.y = 1.85;
    col.name = 'steamJetCol';
    g.add(col);
    return g;
  }

  if (kind === 'shockCoil') {
    const towerMat = createPs1Material({ color: 0x32264a, roughness: 0.48, metalness: 0.45 });
    const copperMat = createPs1Material({ color: 0xd9822b, roughness: 0.35, metalness: 0.55 });
    const arcMat = createPs1Material({
      color: 0x70f8ff,
      emissive: 0x19d8ff,
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.92,
    });
    const arcCoreMat = createPs1Material({
      color: 0xffffff,
      emissive: 0x70f8ff,
      emissiveIntensity: 1.5,
    });
    const halfSpan = Math.max(1.4, length * 0.5);
    for (const s of [-1, 1] as const) {
      const pylon = new THREE.Mesh(createTaperedPrism(0.28, 0.20, 1.55, 6), towerMat);
      pylon.position.set(s * halfSpan, 0.78, 0);
      const cap = new THREE.Mesh(toFacetedTriangles(new THREE.TorusGeometry(0.24, 0.065, 4, 8)), copperMat.clone());
      cap.name = s < 0 ? 'coilCapL' : 'coilCapR';
      cap.rotation.x = Math.PI / 2;
      cap.position.set(s * halfSpan, 1.15, 0);
      g.add(pylon, cap);
    }
    const arc = new THREE.Group();
    arc.name = 'shockArc';
    arc.position.y = 0.92;
    const beamTop = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(halfSpan * 2, 0.16, 0.18)), arcMat);
    beamTop.position.y = 0.24;
    const beamCore = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(halfSpan * 2, 0.07, 0.10)), arcCoreMat);
    beamCore.position.y = 0.24;
    const beamBot = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(halfSpan * 2, 0.14, 0.16)), arcMat);
    beamBot.position.y = -0.22;
    arc.add(beamTop, beamCore, beamBot);
    g.add(arc);
    return g;
  }

  if (kind === 'fireHazard') {
    const frames = getPs1FireSpriteFrames();
    const bowlTopTex = getPs1BrazierTopTexture();

    const bronzeRimMat = createPs1Material({ color: 0x4d3017, roughness: 0.72, metalness: 0.28 });
    const bronzeUnderMat = createPs1Material({ color: 0x2b241d, roughness: 0.85, metalness: 0.2 });
    const bowlFaceMat = createPs1Material({
      map: bowlTopTex,
      color: 0xd4be55,
      emissive: 0x4a3908,
      emissiveIntensity: 0.32,
      roughness: 0.76,
    });
    const emberMat = createPs1Material({
      color: 0xffc633,
      emissive: 0xff6a00,
      emissiveIntensity: 0.35,
      roughness: 0.4,
    });

    // Compact low-poly dark bronze octagonal fire vent/ring sitting directly on top of the platform
    const rim = new THREE.Mesh(
      createTaperedPrism(0.76, 0.56, 0.14, 8),
      [bronzeRimMat, bowlFaceMat, bronzeUnderMat],
    );
    rim.position.set(0, 0.07, 0);
    g.add(rim);

    // Subtle scorched glowing pit core in the center of the dish
    const ember = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.06, 8), emberMat);
    ember.name = 'fireEmber';
    ember.position.set(0, 0.14, 0);
    g.add(ember);

    // Tall, narrow 2D pixelated PS1 animated flame sprite sheet (two layered billboard sprites)
    const fireSheet = new THREE.Group();
    fireSheet.name = 'fireSheet';
    fireSheet.position.set(0, 0.08, 0);
    fireSheet.userData.frames = frames;

    const mainFlameMat = new THREE.SpriteMaterial({
      map: frames[0],
      transparent: true,
      alphaTest: 0.08,
      depthWrite: false,
      blending: THREE.NormalBlending,
      color: 0xffffff,
    });
    const mainFlame = new THREE.Sprite(mainFlameMat);
    mainFlame.name = 'fireSpriteMain';
    mainFlame.center.set(0.5, 0.04);
    mainFlame.position.set(-0.04, 0, 0.04);
    mainFlame.scale.set(1.52, 2.55, 1);
    fireSheet.add(mainFlame);

    const subFlameMat = new THREE.SpriteMaterial({
      map: frames[2],
      transparent: true,
      alphaTest: 0.08,
      depthWrite: false,
      blending: THREE.NormalBlending,
      color: 0xffe4c4,
      opacity: 0.88,
    });
    const subFlame = new THREE.Sprite(subFlameMat);
    subFlame.name = 'fireSpriteSub';
    subFlame.center.set(0.5, 0.04);
    subFlame.position.set(0.18, 0.02, -0.05);
    subFlame.scale.set(1.08, 1.92, 1);
    fireSheet.add(subFlame);

    // Warm additive halo sprite right at the flame root so it lights the olive-gold brazier dish
    const glowMat = new THREE.SpriteMaterial({
      map: frames[1],
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xffaa22,
      opacity: 0.36,
    });
    const glowFlame = new THREE.Sprite(glowMat);
    glowFlame.name = 'fireSpriteGlow';
    glowFlame.center.set(0.5, 0.12);
    glowFlame.position.set(0, 0, 0.08);
    glowFlame.scale.set(1.85, 2.25, 1);
    fireSheet.add(glowFlame);

    fireSheet.visible = false;
    g.add(fireSheet);
    return g;
  }

  if (kind === 'pendulumBlade') {
    const chainMat = createPs1Material({ color: 0x26292e, roughness: 0.55, metalness: 0.45 });
    const mountMat = createPs1Material({ color: 0x4b535c, roughness: 0.65, metalness: 0.35 });
    const bladeBodyMat = createPs1Material({ color: 0x87939e, roughness: 0.38, metalness: 0.55 });
    const bladeEdgeMat = createPs1Material({
      color: 0xe6f0f7,
      emissive: 0x3b4854,
      emissiveIntensity: 0.25,
      roughness: 0.22,
      metalness: 0.65,
    });

    const bracket = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(1.1, 0.7, 1.0)), mountMat);
    bracket.position.set(0, 0.1, -0.5);
    g.add(bracket);

    const arm = new THREE.Group();
    arm.name = 'pendulumArm';

    const linkCount = Math.max(4, Math.round(length / 0.55));
    for (let i = 0; i < linkCount; i++) {
      const ly = -((i + 0.5) / linkCount) * (length - 0.35);
      for (const cx of [-0.36, 0.36]) {
        const link = new THREE.Mesh(toFacetedTriangles(new THREE.TorusGeometry(0.16, 0.055, 4, 6)), chainMat);
        link.position.set(cx, ly, 0);
        link.rotation.y = i % 2 === 0 ? 0 : Math.PI / 2;
        arm.add(link);
      }
    }

    // Sweeping crescent PS1 axe blade at tip (-length)
    const bladeGroup = new THREE.Group();
    bladeGroup.position.set(0, -length + 0.22, 0);

    const centerPlate = new THREE.Mesh(
      toFacetedTriangles(new THREE.BoxGeometry(1.85, 0.72, 0.18)),
      bladeBodyMat,
    );
    centerPlate.position.y = 0.05;
    bladeGroup.add(centerPlate);

    for (const s of [-1, 1] as const) {
      const wing = new THREE.Mesh(
        toFacetedTriangles(new THREE.ConeGeometry(0.55, 1.15, 4)),
        bladeBodyMat,
      );
      wing.rotation.z = s * (Math.PI * 0.42);
      wing.scale.set(1, 1, 0.28);
      wing.position.set(s * 0.96, 0.18, 0);
      bladeGroup.add(wing);
    }

    const edgeStrip = new THREE.Mesh(
      toFacetedTriangles(new THREE.CylinderGeometry(1.38, 1.38, 0.10, 10, 1, false, Math.PI * 0.72, Math.PI * 0.56)),
      bladeEdgeMat,
    );
    edgeStrip.rotation.x = Math.PI / 2;
    edgeStrip.position.set(0, 0.85, 0);
    bladeGroup.add(edgeStrip);

    arm.add(bladeGroup);
    g.add(arm);
    return g;
  }

  if (kind === 'spikeRoller') {
    // Classic Stormy Ascent recessed iron star-spiked cylinder roller!
    const hubMat = createPs1Material({ color: 0x3b3538, roughness: 0.45, metalness: 0.45 });
    const collarMat = createPs1Material({ color: 0x994b26, roughness: 0.48, metalness: 0.35 });
    const spikeMat = createPs1Material({ color: 0xc2ccd6, roughness: 0.3, metalness: 0.55 });

    const spinner = new THREE.Group();
    spinner.name = 'spikeSpinner';

    const axle = new THREE.Mesh(
      toFacetedTriangles(new THREE.CylinderGeometry(0.32, 0.32, 1.05, 8)),
      hubMat,
    );
    axle.rotation.x = Math.PI / 2;
    spinner.add(axle);

    const band = new THREE.Mesh(
      toFacetedTriangles(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 8)),
      collarMat,
    );
    band.rotation.x = Math.PI / 2;
    spinner.add(band);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      for (const sz of [-0.26, 0.26] as const) {
        const spike = new THREE.Mesh(
          toFacetedTriangles(new THREE.ConeGeometry(0.20, 0.58, 4)),
          spikeMat,
        );
        spike.position.set(Math.cos(a) * 0.48, Math.sin(a) * 0.48, sz);
        spike.rotation.z = a - Math.PI / 2;
        spinner.add(spike);
      }
    }
    g.add(spinner);
    return g;
  }

  if (kind === 'ceilingSpike') {
    // Overhead heavy iron beam with gleaming downward triangular castle spikes
    const beamMat = createPs1Material({ color: 0x2c3038, roughness: 0.65, metalness: 0.35 });
    const spikeMat = createPs1Material({ color: 0xd0dbe4, roughness: 0.28, metalness: 0.55 });
    const spanW = Math.max(2.8, length);

    const bar = new THREE.Mesh(
      toFacetedTriangles(new THREE.BoxGeometry(spanW, 0.42, 1.25)),
      beamMat,
    );
    bar.position.set(0, 0.12, 0);
    g.add(bar);

    const count = Math.max(4, Math.round(spanW / 0.85));
    for (let i = 0; i < count; i++) {
      const sx = -spanW * 0.42 + (i / Math.max(1, count - 1)) * (spanW * 0.84);
      const blade = new THREE.Mesh(
        toFacetedTriangles(new THREE.ConeGeometry(0.28, 1.22, 4)),
        spikeMat,
      );
      blade.rotation.x = Math.PI;
      blade.scale.set(1.0, 1.0, 0.32);
      blade.position.set(sx, -0.62, 0);
      g.add(blade);
    }
    return g;
  }

  // 'firebar'
  const hubMat = createPs1Material({ color: 0x44394c, roughness: 0.4, metalness: 0.6 });
  const flameMat = createPs1Material({
    color: 0xff6b1a,
    emissive: 0xff3b00,
    emissiveIntensity: 1.0,
    roughness: 0.25,
  });
  const hub = new THREE.Mesh(createTaperedPrism(0.42, 0.34, 0.5, 6), hubMat);
  hub.position.y = 0.25;
  g.add(hub);

  const bar = new THREE.Group();
  bar.position.y = 0.55;
  bar.name = 'spinner';
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const orb = new THREE.Mesh(toFacetedTriangles(new THREE.OctahedronGeometry(0.28, 0)), flameMat);
    orb.position.x = (i / 3) * (length * 0.5);
    bar.add(orb);
  }
  g.add(bar);
  return g;
}

function makeCortexForeheadTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d9bc4a';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#8b959e';
  ctx.font = 'bold 46px Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 32, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBossModel(kind: BossKind, textures?: Ps1TextureSet): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'pongo') {
    // PAPU PAPU (matching image_2707e1b2.png: round pear belly, jagged dark-green triangle skirt, pinwheel rattle scepter!)
    const skinMat = createPs1Material({ color: 0xb06b2e, roughness: 0.85 });
    const skirtMat = createPs1Material({ color: 0x16db16, roughness: 0.8 });
    const skirtDarkMat = createPs1Material({ color: 0x0b4a14, roughness: 0.85 });
    const collarMat = createPs1Material({ color: 0x1770eb, roughness: 0.72 });
    const armbandMat = createPs1Material({ color: 0xd91c14, roughness: 0.75 });
    const hairMat = createPs1Material({ color: 0x1f110c, roughness: 0.9 });
    const redPaintMat = createPs1Material({ color: 0xe61c14, roughness: 0.75 });
    const greyMaskMat = createPs1Material({ color: 0x737c85, roughness: 0.78 });
    const blueWingMat = createPs1Material({ color: 0x1299f2, roughness: 0.65 });
    const tuskMat = createPs1Material({ color: 0xf0ece0, roughness: 0.7 });
    const staffMat = createPs1Material({ color: 0xd97318, roughness: 0.72 });
    const darkMat = createPs1Material({ color: 0x140b08, roughness: 0.8 });
    const whiteMat = createPs1Material({ color: 0xffffff, roughness: 0.55 });

    // Bright green skirt with bold jagged dark-green triangle pattern
    const skirt = new THREE.Mesh(createTaperedPrism(1.36, 1.20, 0.98, 8), skirtMat);
    skirt.position.y = 0.68;
    skirt.castShadow = true;
    g.add(skirt);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tri = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.42, 0.92, 3)), skirtDarkMat);
      tri.position.set(Math.sin(a) * 1.24, 0.64, Math.cos(a) * 1.24);
      tri.rotation.y = a;
      tri.scale.set(1, 1, 0.28);
      g.add(tri);
    }

    // Large round pear-shaped tan belly & chest
    const belly = new THREE.Mesh(createTaperedPrism(1.24, 0.96, 1.22, 8), skinMat);
    belly.position.y = 1.66;
    belly.scale.set(1.06, 1.0, 1.05);
    belly.castShadow = true;
    g.add(belly);

    const navel = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.11, 0.14, 3)), darkMat);
    navel.position.set(0, 1.44, 1.15);
    navel.rotation.x = Math.PI / 2;
    g.add(navel);

    for (const s of [-1, 1] as const) {
      const foot = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.56, 0.22, 0.96)), skinMat);
      foot.position.set(s * 0.68, 0.11, 0.34);
      foot.rotation.y = s * 0.28;
      g.add(foot);
    }

    // Right arm expressive outward, Left arm holding pinwheel scepter!
    const armR = new THREE.Mesh(createTaperedPrism(0.20, 0.34, 1.32, 5), skinMat);
    armR.position.set(-1.18, 1.68, 0.28);
    armR.rotation.z = -0.58;
    armR.rotation.x = -0.35;
    armR.castShadow = true;
    g.add(armR);

    const bandR = new THREE.Mesh(createTaperedPrism(0.26, 0.28, 0.34, 5), armbandMat);
    bandR.position.set(-1.10, 1.56, 0.32);
    bandR.rotation.z = -0.58;
    bandR.rotation.x = -0.35;
    g.add(bandR);

    const armL = new THREE.Mesh(createTaperedPrism(0.20, 0.34, 1.32, 5), skinMat);
    armL.position.set(1.16, 1.88, 0.36);
    armL.rotation.z = 0.65;
    armL.rotation.x = -0.65;
    armL.castShadow = true;
    g.add(armL);

    const bandL = new THREE.Mesh(createTaperedPrism(0.26, 0.28, 0.34, 5), armbandMat);
    bandL.position.set(1.06, 1.76, 0.34);
    bandL.rotation.z = 0.65;
    bandL.rotation.x = -0.65;
    g.add(bandL);

    // Signature Colorful Pinwheel Crystal/Feather Scepter held up in left hand!
    const idleScepter = new THREE.Group();
    idleScepter.name = 'papuIdleStaff';
    idleScepter.position.set(1.52, 2.38, 0.66);
    idleScepter.rotation.z = -0.25;
    const stick = new THREE.Mesh(createTaperedPrism(0.07, 0.08, 1.7, 5), staffMat);
    stick.position.y = -0.25;
    idleScepter.add(stick);
    const orb = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.28, 0)), tuskMat);
    orb.position.y = 0.62;
    idleScepter.add(orb);
    const bladeColors = [0xd91c18, 0x1653e8, 0x16a828, 0xf7b801, 0x8a1026, 0x1299f2];
    for (let i = 0; i < 6; i++) {
      const ba = (i / 6) * Math.PI * 2;
      const blade = new THREE.Mesh(
        toFacetedTriangles(new THREE.ConeGeometry(0.24, 0.72, 3)),
        createPs1Material({ color: bladeColors[i], roughness: 0.6 }),
      );
      blade.position.set(Math.cos(ba) * 0.56, 0.62 + Math.sin(ba) * 0.56, 0.05);
      blade.rotation.z = ba + Math.PI / 2;
      idleScepter.add(blade);
    }
    g.add(idleScepter);

    // Horizontal sweeping staff bar (shown during staff-sweep attack — Crash jumps over it!)
    const staffSweep = new THREE.Group();
    staffSweep.name = 'papuSweepStaff';
    staffSweep.visible = false;
    const sweepRod = new THREE.Mesh(createTaperedPrism(0.09, 0.11, 5.2, 6), staffMat);
    sweepRod.rotation.x = Math.PI / 2;
    sweepRod.position.set(0, 0.58, 2.65);
    const sweepTip = new THREE.Mesh(toFacetedTriangles(new THREE.OctahedronGeometry(0.26, 0)), tuskMat);
    sweepTip.position.set(0, 0.58, 5.2);
    staffSweep.add(sweepRod, sweepTip);
    g.add(staffSweep);

    // Blue tribal collar + face + puffy afro + tusked headdress
    const collar = new THREE.Mesh(createTaperedPrism(0.55, 0.78, 0.26, 6), collarMat);
    collar.position.set(0, 2.26, 0.14);
    g.add(collar);

    const face = new THREE.Mesh(createTaperedPrism(0.50, 0.40, 0.72, 6), skinMat);
    face.position.set(0, 2.58, 0.18);
    g.add(face);

    const lips = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.32, 0.12, 0.16)), redPaintMat);
    lips.position.set(0, 2.40, 0.54);
    g.add(lips);

    for (const s of [-1, 1] as const) {
      const hairTuft = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.62, 0.52, 0.62)), hairMat);
      hairTuft.position.set(s * 0.64, 2.68, 0.08);
      g.add(hairTuft);

      const cheekPaint = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.14, 0.24, 3)), redPaintMat);
      cheekPaint.position.set(s * 0.22, 2.54, 0.54);
      g.add(cheekPaint);

      const pEye = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.09, 0.08, 0.06)), whiteMat);
      pEye.position.set(s * 0.10, 2.66, 0.54);
      g.add(pEye);

      const tusk = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.09, 0.44, 4)), tuskMat);
      tusk.position.set(s * 0.34, 2.86, 0.54);
      tusk.rotation.z = s * 0.45;
      tusk.rotation.x = 0.35;
      g.add(tusk);
    }

    const crestMask = new THREE.Mesh(createTaperedPrism(0.28, 0.18, 0.78, 5), greyMaskMat);
    crestMask.position.set(0, 3.14, 0.28);
    crestMask.rotation.x = 0.25;
    g.add(crestMask);

    for (const s of [-1, 1] as const) {
      const fin = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.28, 0.32, 0.14)), blueWingMat);
      fin.position.set(s * 0.28, 3.46, 0.34);
      fin.rotation.z = s * -0.45;
      fin.name = `feather-${s < 0 ? 0 : 1}`;
      g.add(fin);

      const headdressEye = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.12, 0.12, 0.08)), redPaintMat);
      headdressEye.position.set(s * 0.16, 3.26, 0.45);
      g.add(headdressEye);
    }

    for (let i = 0; i < 3; i++) {
      const plume = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.76, 0.22, 0.26)), hairMat);
      plume.position.set((i - 1) * 0.56, 3.70, 0.24);
      plume.rotation.z = (1 - i) * 0.18;
      plume.name = `feather-${i + 2}`;
      g.add(plume);
    }
    return g;
  }

  if (kind === 'madcap') {
    // RIPPER ROO (matching image_408c8f49.png accurately!)
    const royalBlueMat = createPs1Material({ color: 0x0e44f5, roughness: 0.78 });
    const paleBlueMat = createPs1Material({ color: 0xa6caf7, roughness: 0.82 });
    const jacketMat = createPs1Material({ color: 0xeaf0f5, roughness: 0.8 });
    const strapMat = createPs1Material({ color: 0x9ca6b0, roughness: 0.85 });
    const tongueMat = createPs1Material({ color: 0xf26376, roughness: 0.7 });
    const fangMat = createPs1Material({ color: 0xffd524, roughness: 0.65 });
    const eyeYellowMat = createPs1Material({ color: 0xffeb14, emissive: 0x664400, emissiveIntensity: 0.4 });
    const eyeOrangeMat = createPs1Material({ color: 0xf57c00, emissive: 0x552200, emissiveIntensity: 0.35 });
    const darkNavyMat = createPs1Material({ color: 0x0c133b, roughness: 0.6 });
    const darkMat = createPs1Material({ color: 0x111116, roughness: 0.65 });
    const mouthInMat = createPs1Material({ color: 0x6b0b14, roughness: 0.85 });

    // Kangaroo chest & pointed lower belly + long curved tail!
    const chest = new THREE.Mesh(createTaperedPrism(0.32, 0.52, 0.72, 6), paleBlueMat);
    chest.position.y = 0.78;
    g.add(chest);

    const torso = new THREE.Mesh(createTaperedPrism(0.46, 0.38, 0.85, 6), royalBlueMat);
    torso.position.y = 1.25;
    torso.castShadow = true;
    g.add(torso);

    // Crisp White Straightjacket & Buckled Neck Collar (arms tightly bound inside!)
    const jacket = new THREE.Mesh(createTaperedPrism(0.50, 0.44, 0.72, 6), jacketMat);
    jacket.position.y = 1.48;
    jacket.castShadow = true;
    g.add(jacket);

    const collar = new THREE.Mesh(createTaperedPrism(0.30, 0.24, 0.38, 6), strapMat);
    collar.position.y = 1.92;
    g.add(collar);

    const waistStrap = new THREE.Mesh(createTaperedPrism(0.68, 0.48, 0.22, 6), strapMat);
    waistStrap.position.y = 1.24;
    g.add(waistStrap);

    // Long royal-blue kangaroo tail tapering behind
    const tailBase = new THREE.Mesh(createTaperedPrism(0.10, 0.28, 1.35, 5), royalBlueMat);
    tailBase.position.set(0, 0.75, -0.78);
    tailBase.rotation.x = -0.85;
    g.add(tailBase);

    // Huge Elongated Royal-Blue Kangaroo Hind Feet + 3 Big Black Claws each!
    for (const s of [-1, 1] as const) {
      const leg = new THREE.Mesh(createTaperedPrism(0.14, 0.20, 0.65, 5), royalBlueMat);
      leg.position.set(s * 0.48, 0.52, 0.05);
      leg.rotation.z = s * -0.35;
      g.add(leg);

      const foot = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.34, 0.20, 0.88)), royalBlueMat);
      foot.position.set(s * 0.56, 0.14, 0.44);
      foot.rotation.y = s * 0.25;
      foot.castShadow = true;
      g.add(foot);

      for (let c = -1; c <= 1; c++) {
        const claw = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.05, 0.22, 4)), darkMat);
        claw.position.set(s * 0.56 + c * 0.09, 0.10, 0.92);
        claw.rotation.x = Math.PI / 2;
        g.add(claw);
      }
    }

    // Manic Blue Kangaroo Head + Pale Blue Snout + Giant Coral Pink Lolling Tongue!
    const head = new THREE.Mesh(createTaperedPrism(0.36, 0.42, 0.54, 6), royalBlueMat);
    head.position.set(0, 2.36, 0.08);
    head.castShadow = true;
    g.add(head);

    const snoutBridge = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.28, 0.66, 4)), paleBlueMat);
    snoutBridge.rotation.x = Math.PI / 2 - 0.12;
    snoutBridge.rotation.y = Math.PI / 4;
    snoutBridge.position.set(0, 2.32, 0.42);
    g.add(snoutBridge);

    const noseTip = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.16, 0.14, 0.14)), darkMat);
    noseTip.position.set(0, 2.34, 0.74);
    g.add(noseTip);

    // Wide Open Dark-Red Mouth + Yellow Fangs + Long Hanging Pink Tongue!
    const mouth = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.56, 0.28, 0.36)), mouthInMat);
    mouth.position.set(0, 2.08, 0.28);
    g.add(mouth);

    for (const s of [-1, 1] as const) {
      const fang = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.055, 0.16, 3)), fangMat);
      fang.position.set(s * 0.18, 2.15, 0.42);
      fang.rotation.x = Math.PI;
      g.add(fang);
    }

    const tongue = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.24, 0.96, 0.08)), tongueMat);
    tongue.position.set(0, 1.56, 0.50);
    tongue.rotation.x = -0.18;
    g.add(tongue);

    // Hypnotic Spiral Yellow/Orange/Black Eyes + Navy Block Brows + Bent Blue Ears!
    for (const s of [-1, 1] as const) {
      const eyeOuter = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 6)), eyeYellowMat);
      eyeOuter.rotation.x = Math.PI / 2;
      eyeOuter.position.set(s * 0.19, 2.58, 0.34);
      g.add(eyeOuter);

      const eyeMid = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 6)), eyeOrangeMat);
      eyeMid.rotation.x = Math.PI / 2;
      eyeMid.position.set(s * 0.19, 2.58, 0.36);
      g.add(eyeMid);

      const pupil = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.06, 0.06, 0.10)), darkMat);
      pupil.position.set(s * 0.18, 2.58, 0.38);
      g.add(pupil);

      const brow = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.24, 0.12, 0.16)), darkNavyMat);
      brow.position.set(s * 0.20, 2.84, 0.28);
      brow.rotation.z = s * 0.18;
      g.add(brow);

      // Droopy bent kangaroo ears
      const earBase = new THREE.Mesh(createTaperedPrism(0.07, 0.10, 0.45, 4), royalBlueMat);
      earBase.position.set(s * 0.42, 2.86, -0.02);
      earBase.rotation.z = s * -0.75;
      g.add(earBase);

      const earTip = new THREE.Mesh(createTaperedPrism(0.04, 0.09, 0.38, 4), royalBlueMat);
      earTip.position.set(s * 0.64, 2.74, 0.05);
      earTip.rotation.z = s * -2.25;
      g.add(earTip);
    }
    return g;
  }

  if (kind === 'kong') {
    // KOALA KONG (matching image_56363360.png: slate blue-grey body, red sleeveless V-neck vest, gold belt, olive-gold flared pants, pink inner ears!)
    const furMat = createPs1Material({ color: 0x6d7485, roughness: 0.85 });
    const tankMat = createPs1Material({ color: 0xc40c0c, roughness: 0.78 });
    const pantsMat = createPs1Material({ color: 0x9e8c18, roughness: 0.82 });
    const goldMat = createPs1Material({ color: 0xe6b817, roughness: 0.5 });
    const darkMat = createPs1Material({ color: 0x111116, roughness: 0.65 });
    const fistMat = createPs1Material({ color: 0x575d6b, roughness: 0.78 });
    const teethMat = createPs1Material({ color: 0xf4f4f0, roughness: 0.55 });
    const mouthRedMat = createPs1Material({ color: 0x8f0f12, roughness: 0.8 });
    const pinkEarMat = createPs1Material({ color: 0xf29cb8, roughness: 0.85 });

    // Olive-gold flared legs & 3-toed grey clawed feet
    for (const s of [-1, 1] as const) {
      const pantLeg = new THREE.Mesh(createTaperedPrism(0.28, 0.18, 0.72, 5), pantsMat);
      pantLeg.position.set(s * 0.44, 0.52, 0);
      pantLeg.rotation.z = s * -0.14;
      g.add(pantLeg);

      const foot = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.42, 0.22, 0.64)), furMat);
      foot.position.set(s * 0.48, 0.11, 0.16);
      foot.rotation.y = s * 0.22;
      g.add(foot);

      for (const c of [-0.11, 0.11]) {
        const claw = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.05, 0.14, 0.36)), darkMat);
        claw.position.set(s * 0.48 + c, 0.12, 0.34);
        g.add(claw);
      }
    }

    // Tiny narrow waist + gold belt
    const waist = new THREE.Mesh(createTaperedPrism(0.38, 0.32, 0.36, 6), furMat);
    waist.position.y = 0.96;
    g.add(waist);

    const belt = new THREE.Mesh(createTaperedPrism(0.40, 0.40, 0.14, 6), goldMat);
    belt.position.y = 0.98;
    g.add(belt);

    // Massive V-shaped chest in bright RED sleeveless vest + black V-neck trim
    const chest = new THREE.Mesh(createTaperedPrism(0.46, 1.24, 1.38, 6), tankMat);
    chest.position.y = 1.76;
    chest.scale.set(1.22, 1, 0.78);
    chest.castShadow = true;
    g.add(chest);

    const vNeck = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.32, 0.55, 3)), darkMat);
    vNeck.rotation.x = Math.PI;
    vNeck.position.set(0, 2.24, 0.64);
    vNeck.scale.set(1, 1, 0.35);
    g.add(vNeck);

    // Articulated Muscular Arms with Black Wrist Cuffs (for flexing taunt & throwing animation!)
    for (const s of [-1, 1] as const) {
      const armGroup = new THREE.Group();
      armGroup.name = s < 0 ? 'kongArmL' : 'kongArmR';
      armGroup.position.set(s * 1.24, 2.24, 0.08);

      const bicep = new THREE.Mesh(createTaperedPrism(0.30, 0.38, 0.85, 6), furMat);
      bicep.position.set(s * 0.22, -0.32, 0.12);
      bicep.rotation.z = s * 0.38;
      bicep.castShadow = true;
      armGroup.add(bicep);

      const forearm = new THREE.Mesh(createTaperedPrism(0.28, 0.34, 0.78, 6), fistMat);
      forearm.position.set(s * 0.28, -0.82, 0.28);
      forearm.rotation.x = -0.45;
      forearm.rotation.z = s * -0.18;
      forearm.castShadow = true;
      armGroup.add(forearm);

      const cuff = new THREE.Mesh(createTaperedPrism(0.31, 0.31, 0.22, 6), darkMat);
      cuff.position.set(s * 0.26, -0.96, 0.34);
      cuff.rotation.x = -0.45;
      armGroup.add(cuff);

      const fist = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.42, 0)), fistMat);
      fist.position.set(s * 0.24, -1.16, 0.42);
      fist.name = s < 0 ? 'fistL' : 'fistR';
      armGroup.add(fist);

      g.add(armGroup);
    }

    // Low-set Broad Koala Head + Fuzzy Pink Inner Ears + Big Black Nose + Roaring Grin!
    const head = new THREE.Mesh(createTaperedPrism(0.56, 0.46, 0.82, 6), furMat);
    head.position.set(0, 2.66, 0.26);
    head.castShadow = true;
    g.add(head);

    const kNose = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.38, 0.32, 0.28)), darkMat);
    kNose.position.set(0, 2.74, 0.68);
    g.add(kNose);

    const kMouthRed = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.62, 0.26, 0.16)), mouthRedMat);
    kMouthRed.position.set(0, 2.42, 0.62);
    g.add(kMouthRed);

    const kTeeth = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.48, 0.18, 0.18)), teethMat);
    kTeeth.position.set(0, 2.46, 0.64);
    g.add(kTeeth);

    for (const s of [-1, 1] as const) {
      const brow = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.24, 0.09, 0.14)), darkMat);
      brow.position.set(s * 0.22, 2.94, 0.62);
      brow.rotation.z = s * -0.25;
      g.add(brow);

      const eye = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.14, 0.09, 0.10)), goldMat);
      eye.position.set(s * 0.20, 2.86, 0.63);
      g.add(eye);

      const ear = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.42, 0)), furMat);
      ear.position.set(s * 0.58, 3.04, 0.12);
      ear.scale.set(0.95, 0.9, 0.45);
      g.add(ear);

      const earIn = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.30, 0)), pinkEarMat);
      earIn.position.set(s * 0.56, 3.02, 0.22);
      earIn.scale.set(0.95, 0.85, 0.35);
      g.add(earIn);
    }

    // Held Dark Volcanic Boulder & Heavy Mineral-Veined Boulder shown during Koala Kong pickup/overhead carry
    const heldRockMat = createPs1Material({ color: 0x4b4643, roughness: 0.92 });
    const heldRock = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.62, 0)), heldRockMat);
    heldRock.name = 'kongHeldRock';
    heldRock.position.set(0, 3.35, 0.85);
    heldRock.castShadow = true;
    heldRock.visible = false;
    g.add(heldRock);

    const heldHeavyGroup = new THREE.Group();
    heldHeavyGroup.name = 'kongHeldRockHeavy';
    heldHeavyGroup.position.set(0, 3.85, 0.35);
    heldHeavyGroup.visible = false;
    const heavyCore = new THREE.Mesh(
      toFacetedTriangles(new THREE.DodecahedronGeometry(0.95, 0)),
      createPs1Material({ color: 0x5c5349, roughness: 0.92 }),
    );
    heavyCore.castShadow = true;
    heldHeavyGroup.add(heavyCore);
    const mineralMat = createPs1Material({ color: 0x9e8b6b, roughness: 0.78 });
    for (let mv = 0; mv < 4; mv++) {
      const va = (mv / 4) * Math.PI * 2;
      const vein = new THREE.Mesh(
        toFacetedTriangles(new THREE.TetrahedronGeometry(0.42, 0)),
        mineralMat,
      );
      vein.position.set(Math.cos(va) * 0.64, (mv % 2 === 0 ? 1 : -1) * 0.25, Math.sin(va) * 0.64);
      vein.rotation.set(mv, va, 0.4);
      heldHeavyGroup.add(vein);
    }
    g.add(heldHeavyGroup);

    return g;
  }

  if (kind === 'brio') {
    // DR. NITRUS BRIO (matching image_871d0ba6.png: tall tapered yellow-tan head + bolts + single fang + bright GREEN lab coat + teal sleeves + flasks!)
    const coatGreenMat = createPs1Material({ color: 0x00b82e, roughness: 0.78 });
    const sleeveTealMat = createPs1Material({ color: 0x084c61, roughness: 0.82 });
    const collarMaroonMat = createPs1Material({ color: 0x7a0d14, roughness: 0.8 });
    const skinMat = createPs1Material({ color: 0xd9ad5b, roughness: 0.82 });
    const jawMat = createPs1Material({ color: 0xb08146, roughness: 0.84 });
    const socketMat = createPs1Material({ color: 0x4a2e2b, roughness: 0.85 });
    const boltMat = createPs1Material({ color: 0x47362e, roughness: 0.45, metalness: 0.4 });
    const glassMat = createPs1Material({ color: 0xb8ecff, roughness: 0.25, transparent: true, opacity: 0.82 });
    const potionGreenMat = createPs1Material({
      color: 0x56ff14,
      emissive: 0x24cc00,
      emissiveIntensity: 0.95,
      roughness: 0.25,
    });
    const flaskPinkMat = createPs1Material({
      color: 0xff147a,
      emissive: 0xb80054,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    const darkMat = createPs1Material({ color: 0x26140c, roughness: 0.75 });
    const shoeMat = createPs1Material({ color: 0x6b0d14, roughness: 0.75 });
    const eyeMat = createPs1Material({ color: 0xffffff, roughness: 0.5 });

    const bodyRoot = new THREE.Group();
    bodyRoot.name = 'brioBody';
    g.add(bodyRoot);

    const brioHuman = new THREE.Group();
    brioHuman.name = 'brioHuman';
    bodyRoot.add(brioHuman);

    for (const s of [-1, 1] as const) {
      const shoe = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.20, 0.58, 5)), shoeMat);
      shoe.rotation.x = Math.PI / 2;
      shoe.position.set(s * 0.28, 0.14, 0.12);
      shoe.rotation.y = s * 0.22;
      brioHuman.add(shoe);
    }

    // Tall Bright Emerald-Green Lab Coat + Pointed Shoulder Collar + Maroon V-Neck!
    const coat = new THREE.Mesh(createTaperedPrism(0.42, 0.36, 1.38, 6), coatGreenMat);
    coat.position.y = 0.96;
    coat.castShadow = true;
    brioHuman.add(coat);

    const shoulderFlap = new THREE.Mesh(createTaperedPrism(0.24, 0.72, 0.48, 4), coatGreenMat);
    shoulderFlap.position.set(0, 1.48, 0);
    shoulderFlap.scale.set(1.25, 1, 0.65);
    brioHuman.add(shoulderFlap);

    const innerV = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.24, 0.46, 3)), collarMaroonMat);
    innerV.rotation.x = Math.PI;
    innerV.position.set(0, 1.54, 0.28);
    brioHuman.add(innerV);

    // Tall Tapered Head + Side Bolts + Heavy Brow + Single White Fang!
    const headGroup = new THREE.Group();
    headGroup.name = 'brioHead';
    headGroup.position.set(0, 1.88, 0.12);
    brioHuman.add(headGroup);

    const head = new THREE.Mesh(createTaperedPrism(0.46, 0.32, 1.05, 6), skinMat);
    head.position.set(0, 0.36, 0);
    head.castShadow = true;
    headGroup.add(head);

    const jaw = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.42, 0.36, 0.32)), jawMat);
    jaw.position.set(0, 0.04, 0.28);
    headGroup.add(jaw);

    const mouthLine = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.40, 0.045, 0.08)), darkMat);
    mouthLine.position.set(0, -0.02, 0.43);
    headGroup.add(mouthLine);

    // Iconic single white fang on right side of jaw!
    const fang = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.045, 0.11, 3)), eyeMat);
    fang.position.set(0.11, 0.04, 0.44);
    headGroup.add(fang);

    const nose = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.10, 0.26, 4)), skinMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 0.24, 0.46);
    headGroup.add(nose);

    for (const s of [-1, 1] as const) {
      const boltShaft = new THREE.Mesh(createTaperedPrism(0.08, 0.08, 0.34, 5), boltMat);
      boltShaft.rotation.z = Math.PI / 2;
      boltShaft.position.set(s * 0.46, 0.60, -0.02);
      headGroup.add(boltShaft);

      const boltCap = new THREE.Mesh(createTaperedPrism(0.14, 0.11, 0.14, 6), boltMat);
      boltCap.rotation.z = Math.PI / 2;
      boltCap.position.set(s * 0.62, 0.60, -0.02);
      headGroup.add(boltCap);

      const ear = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.12, 0.22, 4)), skinMat);
      ear.rotation.z = s * -Math.PI / 2;
      ear.position.set(s * 0.48, 0.36, 0);
      headGroup.add(ear);

      const socket = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.22, 0.15, 0.12)), socketMat);
      socket.position.set(s * 0.15, 0.35, 0.34);
      headGroup.add(socket);

      const eye = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.15, 0.11, 0.12)), eyeMat);
      eye.position.set(s * 0.15, 0.36, 0.36);
      headGroup.add(eye);

      const pup = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.06, 0.07, 0.14)), darkMat);
      pup.position.set(s * 0.15, 0.36, 0.37);
      headGroup.add(pup);

      const brow = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.26, 0.09, 0.16)), darkMat);
      brow.position.set(s * 0.16, 0.46, 0.38);
      brow.rotation.z = s * -0.18;
      headGroup.add(brow);
    }

    // Articulated Dark-Teal Arms Holding Lime-Green & Hot-Pink Erlenmeyer Flasks!
    for (const s of [-1, 1] as const) {
      const armGroup = new THREE.Group();
      armGroup.name = s < 0 ? 'brioArmL' : 'brioArmR';
      armGroup.position.set(s * 0.62, 1.50, 0.08);

      const sleeve = new THREE.Mesh(createTaperedPrism(0.09, 0.12, 0.85, 5), sleeveTealMat);
      sleeve.position.set(s * 0.14, -0.26, 0.24);
      sleeve.rotation.x = -0.82;
      sleeve.rotation.z = s * 0.22;
      armGroup.add(sleeve);

      const hand = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.20, 0.20, 0.24)), skinMat);
      hand.position.set(s * 0.22, -0.46, 0.56);
      armGroup.add(hand);

      const flaskGroup = new THREE.Group();
      flaskGroup.name = s < 0 ? 'flaskL' : 'flaskR';
      flaskGroup.position.set(s * 0.22, -0.42, 0.72);
      const neck = new THREE.Mesh(createTaperedPrism(0.09, 0.09, 0.26, 6), glassMat);
      neck.position.y = 0.18;
      const base = new THREE.Mesh(
        createTaperedPrism(0.26, 0.09, 0.30, 6),
        s < 0 ? potionGreenMat : flaskPinkMat,
      );
      base.position.y = -0.06;
      flaskGroup.add(neck, base);
      armGroup.add(flaskGroup);

      brioHuman.add(armGroup);
    }

    // Phase 3 Mutated Green Hulk Form
    const brioHulk = new THREE.Group();
    brioHulk.name = 'brioHulk';
    brioHulk.visible = false;
    bodyRoot.add(brioHulk);

    const hulkGreenMat = createPs1Material({ color: 0x56c714, roughness: 0.78 });
    const hulkChestMat = createPs1Material({ color: 0x89ba1c, roughness: 0.8 });
    const hulkBriefMat = createPs1Material({ color: 0xb5c0cc, roughness: 0.82 });
    const hulkJawMat = createPs1Material({ color: 0x7a0d14, roughness: 0.8 });

    for (const s of [-1, 1] as const) {
      const shin = new THREE.Mesh(createTaperedPrism(0.12, 0.16, 0.82, 5), hulkGreenMat);
      shin.position.set(s * 0.38, 0.52, 0);
      brioHulk.add(shin);
      const hBoot = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.32, 0.24, 0.54)), darkMat);
      hBoot.position.set(s * 0.38, 0.12, 0.12);
      brioHulk.add(hBoot);
    }
    const briefs = new THREE.Mesh(createTaperedPrism(0.48, 0.56, 0.45, 6), hulkBriefMat);
    briefs.position.y = 1.02;
    brioHulk.add(briefs);

    const hulkTorso = new THREE.Mesh(createTaperedPrism(0.56, 1.28, 1.48, 6), hulkGreenMat);
    hulkTorso.position.y = 1.96;
    hulkTorso.scale.set(1.25, 1.0, 0.85);
    hulkTorso.castShadow = true;
    brioHulk.add(hTorsoFix(hulkTorso));

    const pecs = new THREE.Mesh(createTaperedPrism(0.45, 0.92, 0.92, 5), hulkChestMat);
    pecs.position.set(0, 2.02, 0.46);
    pecs.scale.set(1.22, 1.0, 0.52);
    brioHulk.add(pecs);

    for (const s of [-1, 1] as const) {
      const hArmGroup = new THREE.Group();
      hArmGroup.name = s < 0 ? 'brioHulkArmL' : 'brioHulkArmR';
      hArmGroup.position.set(s * 1.25, 2.38, 0.14);

      const hArm = new THREE.Mesh(createTaperedPrism(0.36, 0.44, 1.38, 6), hulkGreenMat);
      hArm.position.set(s * 0.22, -0.44, 0.14);
      hArm.rotation.z = s * 0.28;
      hArm.rotation.x = -0.25;
      hArm.castShadow = true;
      hArmGroup.add(hArm);

      const hFist = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.48, 0)), hulkGreenMat);
      hFist.position.set(s * 0.34, -1.18, 0.34);
      hArmGroup.add(hFist);

      brioHulk.add(hArmGroup);
    }

    const hulkHead = new THREE.Mesh(createTaperedPrism(0.46, 0.32, 0.96, 6), hulkChestMat);
    hulkHead.position.set(0, 2.98, 0.22);
    brioHulk.add(hulkHead);

    const hulkBrow = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.76, 0.20, 0.26)), darkMat);
    hulkBrow.position.set(0, 3.04, 0.58);
    brioHulk.add(hulkBrow);

    const hulkMouth = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.46, 0.36, 0.22)), hulkJawMat);
    hulkMouth.position.set(0, 2.66, 0.58);
    brioHulk.add(hulkMouth);

    return g;
  }

  if (kind === 'pinstripe') {
    // PINSTRIPE POTOROO (matching image_327803e7.png & image_aeddabc2.png: bright red pinstripe suit, lime green shirt, black tie, Tommy gun!)
    const suitMat = createPs1Material(
      textures?.pinstripeSuit
        ? { map: textures.pinstripeSuit, color: 0xffffff, roughness: 0.72 }
        : { color: 0xcf1120, roughness: 0.75 },
    );
    const lapelMat = createPs1Material({ color: 0xe6202a, roughness: 0.7 });
    const shirtMat = createPs1Material({ color: 0x16cc2a, roughness: 0.72 });
    const furMat = createPs1Material({ color: 0xb3743c, roughness: 0.84 });
    const snoutMat = createPs1Material({ color: 0xc98a50, roughness: 0.82 });
    const pinkEarMat = createPs1Material({ color: 0xf595ba, roughness: 0.84 });
    const blackMat = createPs1Material({ color: 0x111116, roughness: 0.78 });
    const eyeYellowMat = createPs1Material({ color: 0xffe614, emissive: 0x664400, emissiveIntensity: 0.4 });
    const teethMat = createPs1Material({ color: 0xf7f7f2, roughness: 0.5 });
    const gunMetalMat = createPs1Material({ color: 0xa5adb8, roughness: 0.35, metalness: 0.25 });
    const gunGripMat = createPs1Material({ color: 0x1c1e24, roughness: 0.7 });
    const flashMat = createPs1Material({
      color: 0xffd21a,
      emissive: 0xff7b00,
      emissiveIntensity: 1.5,
      transparent: true,
      opacity: 0.9,
    });

    // Legs in bright red pinstripe trousers + black gangster dress shoes
    for (const s of [-1, 1] as const) {
      const leg = new THREE.Mesh(createTaperedPrism(0.14, 0.20, 0.92, 6), suitMat);
      leg.position.set(s * 0.24, 0.56, 0);
      leg.castShadow = true;
      g.add(leg);

      const shoe = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.24, 0.18, 0.52)), blackMat);
      shoe.position.set(s * 0.25, 0.09, 0.14);
      shoe.rotation.y = s * 0.14;
      g.add(shoe);
    }

    // Tapered Red Pinstripe Jacket Torso + Green Collared Shirt + Black Necktie
    const jacket = new THREE.Mesh(createTaperedPrism(0.32, 0.54, 1.12, 6), suitMat);
    jacket.position.y = 1.52;
    jacket.scale.set(1.12, 1.0, 0.76);
    jacket.castShadow = true;
    g.add(jacket);

    const coatSkirt = new THREE.Mesh(createTaperedPrism(0.40, 0.34, 0.36, 6), suitMat);
    coatSkirt.position.y = 0.94;
    coatSkirt.scale.set(1.08, 1.0, 0.76);
    g.add(coatSkirt);

    const shirtV = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.26, 0.78, 3)), shirtMat);
    shirtV.rotation.x = Math.PI;
    shirtV.position.set(0, 1.72, 0.36);
    shirtV.scale.set(1.0, 1.0, 0.28);
    g.add(shirtV);

    const tie = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.08, 0.64, 3)), blackMat);
    tie.rotation.x = Math.PI;
    tie.position.set(0, 1.66, 0.42);
    tie.scale.set(1, 1, 0.3);
    g.add(tie);

    for (const s of [-1, 1] as const) {
      const lapel = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.16, 0.58, 0.12)), lapelMat);
      lapel.position.set(s * 0.24, 1.82, 0.36);
      lapel.rotation.z = s * -0.24;
      g.add(lapel);
    }

    // Snouted Potoroo Head: Slicked-Back Black Hair, Pink Ears, Angry Yellow Eyes, Jagged Grin
    const headGroup = new THREE.Group();
    headGroup.name = 'pinstripeHead';
    headGroup.position.set(0, 2.38, 0.08);
    g.add(headGroup);

    const skull = new THREE.Mesh(createTaperedPrism(0.32, 0.38, 0.58, 6), furMat);
    skull.position.y = 0.08;
    skull.castShadow = true;
    headGroup.add(skull);

    const pompadour = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.56, 0.22, 0.62)), blackMat);
    pompadour.position.set(0, 0.38, -0.02);
    pompadour.rotation.x = -0.15;
    headGroup.add(pompadour);

    const snout = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.24, 0.68, 4)), snoutMat);
    snout.rotation.x = Math.PI / 2 - 0.08;
    snout.rotation.y = Math.PI / 4;
    snout.position.set(0, 0.04, 0.42);
    headGroup.add(snout);

    const nose = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.12, 0.12, 0.16)), blackMat);
    nose.position.set(0, 0.08, 0.74);
    headGroup.add(nose);

    const mouthBg = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.48, 0.22, 0.18)), blackMat);
    mouthBg.position.set(0, -0.12, 0.32);
    headGroup.add(mouthBg);

    const teeth = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.44, 0.14, 0.20)), teethMat);
    teeth.position.set(0, -0.11, 0.35);
    headGroup.add(teeth);

    for (const s of [-1, 1] as const) {
      const ear = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.20, 0.44, 4)), furMat);
      ear.position.set(s * 0.34, 0.44, -0.04);
      ear.rotation.z = s * -0.45;
      headGroup.add(ear);

      const earIn = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.13, 0.32, 3)), pinkEarMat);
      earIn.position.set(s * 0.34, 0.44, 0.04);
      earIn.rotation.z = s * -0.45;
      headGroup.add(earIn);

      const eye = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.18, 0.12, 0.10)), eyeYellowMat);
      eye.position.set(s * 0.15, 0.18, 0.30);
      headGroup.add(eye);

      const pupil = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.05, 0.09, 0.12)), blackMat);
      pupil.position.set(s * 0.14, 0.18, 0.31);
      headGroup.add(pupil);

      const brow = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.24, 0.07, 0.12)), blackMat);
      brow.position.set(s * 0.16, 0.27, 0.32);
      brow.rotation.z = s * -0.28;
      headGroup.add(brow);
    }

    // Articulated Pinstripe Arms + Silver Drum-Mag Tommy Gun + Muzzle Flash
    const armL = new THREE.Group();
    armL.name = 'pinstripeArmL';
    armL.position.set(-0.56, 1.94, 0.12);
    const sleeveL = new THREE.Mesh(createTaperedPrism(0.12, 0.15, 0.85, 5), suitMat);
    sleeveL.position.set(0.16, -0.28, 0.30);
    sleeveL.rotation.x = -0.95;
    sleeveL.rotation.z = -0.35;
    const handL = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.15, 0)), furMat);
    handL.position.set(0.32, -0.44, 0.62);
    armL.add(sleeveL, handL);
    g.add(armL);

    const armR = new THREE.Group();
    armR.name = 'pinstripeArmR';
    armR.position.set(0.56, 1.94, 0.12);
    const sleeveR = new THREE.Mesh(createTaperedPrism(0.12, 0.15, 0.85, 5), suitMat);
    sleeveR.position.set(-0.14, -0.28, 0.28);
    sleeveR.rotation.x = -0.92;
    sleeveR.rotation.z = 0.28;
    const handR = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.15, 0)), furMat);
    handR.position.set(-0.24, -0.44, 0.56);
    armR.add(sleeveR, handR);

    // Tommy Gun Submachine Gun attached cleanly to right arm/torso ready stance
    const tommyGun = new THREE.Group();
    tommyGun.name = 'pinstripeTommyGun';
    tommyGun.position.set(-0.34, -0.40, 0.70);

    const receiver = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.16, 0.20, 0.72)), gunMetalMat);
    receiver.position.set(0, 0, 0.18);
    const barrel = new THREE.Mesh(createTaperedPrism(0.065, 0.065, 0.78, 6), gunMetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.06, 0.84);
    const drumMag = new THREE.Mesh(createTaperedPrism(0.24, 0.24, 0.14, 10), gunGripMat);
    drumMag.rotation.z = Math.PI / 2;
    drumMag.position.set(0, -0.18, 0.24);
    const grip = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.10, 0.26, 0.12)), gunGripMat);
    grip.position.set(0, -0.18, -0.06);
    grip.rotation.x = -0.25;
    const muzzleFlash = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.42, 1.25, 5)), flashMat);
    muzzleFlash.rotation.x = Math.PI / 2;
    muzzleFlash.position.set(0, 0.06, 1.65);
    muzzleFlash.name = 'pinstripeMuzzleFlash';
    muzzleFlash.visible = false;
    tommyGun.add(receiver, barrel, drumMag, grip, muzzleFlash);
    armR.add(tommyGun);
    g.add(armR);

    return g;
  }

  // 'volt' -> DR. NEO CORTEX (matching image_51053b64.png accurately!)
  const skinMat = createPs1Material({ color: 0xe0c040, roughness: 0.78 });
  const coatMat = createPs1Material({ color: 0xefefef, roughness: 0.82 });
  const hairMat = createPs1Material({ color: 0x111116, roughness: 0.8 });
  const gloveMat = createPs1Material({ color: 0xf7c914, roughness: 0.72 });
  const eyeRingMat = createPs1Material({ color: 0xd91a1a, roughness: 0.7 });
  const eyeWhiteMat = createPs1Material({ color: 0xffffff, roughness: 0.55 });
  const hoverRedMat = createPs1Material({ color: 0xa81212, roughness: 0.55 });
  const hoverFinMat = createPs1Material({ color: 0xffe49c, roughness: 0.6 });
  const gunMat = createPs1Material({ color: 0xe62b1e, emissive: 0x550800, emissiveIntensity: 0.5 });
  const goldMat = createPs1Material({ color: 0xffba1a, emissive: 0x884400, emissiveIntensity: 0.4 });
  const foreheadTex = makeCortexForeheadTexture();
  const foreheadMat = createPs1Material({ map: foreheadTex, roughness: 0.78 });

  // Pointed Crimson & Cream-Finned Hoverboard underneath him (grouped so cutscene can hide hoverboard)!
  const cortexHover = new THREE.Group();
  cortexHover.name = 'cortexHover';
  const hoverHull = new THREE.Mesh(createTaperedPrism(0.06, 0.92, 0.95, 6), hoverRedMat);
  hoverHull.position.y = 0.52;
  hoverHull.castShadow = true;
  cortexHover.add(hoverHull);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const fin = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.10, 0.88, 0.52)), hoverFinMat);
    fin.position.set(Math.cos(a) * 0.76, 0.42, Math.sin(a) * 0.76);
    fin.rotation.y = -a;
    fin.rotation.z = -0.35;
    cortexHover.add(fin);
  }
  g.add(cortexHover);

  // Tiny White Lab-Coat Body & Dark Skinny Legs!
  const legMat = hairMat;
  const cortexBody = new THREE.Group();
  cortexBody.name = 'cortexBody';
  for (const s of [-1, 1] as const) {
    const leg = new THREE.Mesh(createTaperedPrism(0.07, 0.08, 0.46, 5), legMat);
    leg.position.set(s * 0.16, 1.15, 0);
    cortexBody.add(leg);
  }
  const coat = new THREE.Mesh(createTaperedPrism(0.32, 0.24, 0.72, 6), coatMat);
  coat.position.y = 1.66;
  coat.castShadow = true;
  cortexBody.add(coat);
  g.add(cortexBody);

  // Articulated Arms with bright Yellow Gloves + Red-Gold Raygun in right hand!
  for (const s of [-1, 1] as const) {
    const armGroup = new THREE.Group();
    armGroup.name = s < 0 ? 'cortexArmL' : 'cortexArmR';
    armGroup.position.set(s * 0.32, 1.85, 0.06);

    const arm = new THREE.Mesh(createTaperedPrism(0.06, 0.08, 0.52, 4), hairMat);
    arm.position.set(s * 0.04, -0.13, 0.10);
    arm.rotation.x = -0.7;
    arm.rotation.z = s * 0.28;
    armGroup.add(arm);

    const glove = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.17, 0)), gloveMat);
    glove.position.set(s * 0.10, -0.31, 0.36);
    armGroup.add(glove);

    if (s > 0) {
      const gunGroup = new THREE.Group();
      gunGroup.name = 'cortexGun';
      const gunBody = new THREE.Mesh(createTaperedPrism(0.12, 0.18, 0.56, 6), gunMat);
      gunBody.rotation.x = Math.PI / 2;
      gunBody.position.set(0.13, -0.27, 0.66);
      const gunCore = new THREE.Mesh(toFacetedTriangles(new THREE.OctahedronGeometry(0.16, 0)), goldMat);
      gunCore.position.set(0.13, -0.27, 0.90);
      gunGroup.add(gunBody, gunCore);
      armGroup.add(gunGroup);
    }

    g.add(armGroup);
  }

  // HUGE OVERSIZED GOLDEN-YELLOW HEAD + GREY "N" + FLARED BLACK FLATTOP & GOATEE!
  const cortexHead = new THREE.Group();
  cortexHead.name = 'cortexHead';
  cortexHead.position.set(0, 2.22, 0);
  g.add(cortexHead);

  const headBase = new THREE.Mesh(createTaperedPrism(0.42, 0.52, 0.62, 6), skinMat);
  headBase.position.y = 0.20;
  headBase.castShadow = true;
  cortexHead.add(headBase);

  const forehead = new THREE.Mesh(createTaperedPrism(0.52, 0.66, 0.66, 6), skinMat);
  forehead.position.y = 0.82;
  forehead.castShadow = true;
  cortexHead.add(forehead);

  // Front "N" Stamp Plate
  const nPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.64), foreheadMat);
  nPlate.position.set(0, 0.84, 0.57);
  cortexHead.add(nPlate);

  // Crown Hair Tuft & Flared Triangular Side Hair Wings
  const topTuft = new THREE.Mesh(toFacetedTriangles(new THREE.OctahedronGeometry(0.22, 0)), hairMat);
  topTuft.position.set(0, 1.33, 0.06);
  cortexHead.add(topTuft);

  for (const s of [-1, 1] as const) {
    const hairWing = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.32, 0.96, 4)), hairMat);
    hairWing.position.set(s * 0.86, 0.52, 0.04);
    hairWing.rotation.z = s * -1.42;
    cortexHead.add(hairWing);

    const ear = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.16, 0.24, 0.14)), skinMat);
    ear.position.set(s * 0.54, 0.22, 0.04);
    cortexHead.add(ear);

    // Half-lidded stern eyes + bright Red rings
    const redBag = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.28, 0.20, 0.12)), eyeRingMat);
    redBag.position.set(s * 0.18, 0.30, 0.44);
    cortexHead.add(redBag);

    const eyeWhite = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.22, 0.12, 0.14)), eyeWhiteMat);
    eyeWhite.position.set(s * 0.18, 0.33, 0.46);
    cortexHead.add(eyeWhite);

    const pupil = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.08, 0.09, 0.16)), hairMat);
    pupil.position.set(s * 0.18, 0.32, 0.47);
    cortexHead.add(pupil);
  }

  // Heavy Black Unibrow Ridge, Yellow Nose & Jagged Black Goatee Beard!
  const brow = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.76, 0.14, 0.22)), hairMat);
  brow.position.set(0, 0.44, 0.48);
  cortexHead.add(brow);

  const nose = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.11, 0.26, 4)), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.20, 0.58);
  cortexHead.add(nose);

  const mustache = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.68, 0.14, 0.18)), skinMat);
  mustache.position.set(0, 0.0, 0.46);
  cortexHead.add(mustache);

  const goatee = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.42, 0.56, 5)), hairMat);
  goatee.rotation.x = Math.PI;
  goatee.position.set(0, -0.24, 0.34);
  cortexHead.add(goatee);

  return g;
}

export function createPropModel(
  prop: PropDef,
  textures: Ps1TextureSet,
): THREE.Group {
  const g = new THREE.Group();

  if (prop.kind === 'palm') {
    const trunkMat = createPs1Material({ map: textures.bark, roughness: 0.9 });
    const frondMat = createPs1Material({ map: textures.fernLeaf, roughness: 0.78, side: THREE.DoubleSide });
    frondMat.alphaTest = 0.42;
    let curY = 0;
    let curX = 0;
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(createTaperedPrism(0.32 - i * 0.04, 0.28 - i * 0.04, 1.25, 5), trunkMat);
      seg.position.set(curX, curY + 0.6, 0);
      seg.rotation.z = -0.09 * i;
      seg.castShadow = true;
      g.add(seg);
      curY += 1.15;
      curX += 0.12 * i;
    }
    const crown = new THREE.Group();
    crown.position.set(curX, curY, 0);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const cardGeo = new THREE.PlaneGeometry(1.15, 2.55, 1, 2);
      const pos = cardGeo.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < pos.count; k++) {
        if (pos.getY(k) > 0.5) pos.setZ(k, -0.55);
      }
      cardGeo.translate(0, 1.2, 0);
      cardGeo.computeVertexNormals();
      const leaf = new THREE.Mesh(cardGeo, frondMat);
      leaf.rotation.order = 'YXZ';
      leaf.rotation.y = angle;
      leaf.rotation.x = 1.18;
      leaf.castShadow = true;
      crown.add(leaf);
    }
    g.add(crown);
  } else if (prop.kind === 'totem') {
    const stoneMat = createPs1Material({ map: textures.totem, roughness: 0.85 });
    const capMat = createPs1Material({ map: textures.grass, color: 0x7acc35, roughness: 0.9 });
    const pillar = new THREE.Mesh(createTaperedPrism(0.75, 0.68, 3.6, 6), stoneMat);
    pillar.position.y = 1.8;
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    g.add(pillar);
    const cap = new THREE.Mesh(createTaperedPrism(0.88, 0.65, 0.45, 6), capMat);
    cap.position.y = 3.75;
    g.add(cap);
  } else if (prop.kind === 'arch') {
    const stoneMat = createPs1Material({ map: textures.stone, roughness: 0.88 });
    const wheelMat = createPs1Material({ map: textures.stoneWheel, roughness: 0.84 });
    const grassMat = createPs1Material({ map: textures.grass, color: 0x7acc35, roughness: 0.9 });
    for (const s of [-1, 1] as const) {
      const col = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(1.25, 4.6, 1.25)), stoneMat);
      col.position.set(s * 3.55, 2.3, 0);
      col.castShadow = true;
      g.add(col);
    }
    const lintel = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(9.0, 1.28, 1.55)), stoneMat);
    lintel.position.set(0, 4.95, 0);
    lintel.castShadow = true;
    g.add(lintel);
    const turfCap = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(9.2, 0.36, 1.72)), grassMat);
    turfCap.position.set(0, 5.7, 0);
    g.add(turfCap);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.32, 10), wheelMat);
    disc.rotation.x = Math.PI / 2;
    disc.position.set(0, 5.05, 0.85);
    g.add(disc);
  } else if (prop.kind === 'torch') {
    const baseMat = createPs1Material({ map: textures.stone, roughness: 0.8 });
    const flameMat = createPs1Material({
      color: 0xffaa22,
      emissive: 0xff4500,
      emissiveIntensity: 1.2,
      roughness: 0.25,
    });
    const stand = new THREE.Mesh(createTaperedPrism(0.32, 0.22, 1.45, 5), baseMat);
    stand.position.y = 0.72;
    g.add(stand);
    const flame = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.24, 0.65, 4)), flameMat);
    flame.position.y = 1.72;
    flame.name = 'flame';
    g.add(flame);
  } else if (prop.kind === 'waterfall') {
    const waterMat = createPs1Material({
      map: textures.waterfall,
      emissive: 0x0b3a4f,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    });
    const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 10.5, 2, 4), waterMat);
    ribbon.position.y = 4.2;
    ribbon.name = 'waterfallRibbon';
    g.add(ribbon);
  } else if (prop.kind === 'cliff') {
    const cliffMat = createPs1Material({ map: textures.dirtCliff, roughness: 0.94 });
    const topMat = createPs1Material({ map: textures.grass, color: 0x7acc35, roughness: 0.9 });
    const skirtMat = createPs1Material({ map: textures.grassSkirt, roughness: 0.88, side: THREE.DoubleSide });
    skirtMat.alphaTest = 0.42;
    const base = new THREE.Mesh(createTaperedPrism(2.8, 2.1, 7.5, 6), cliffMat);
    base.position.y = 3.75;
    g.add(base);
    const cap = new THREE.Mesh(createTaperedPrism(2.45, 1.75, 0.72, 6), topMat);
    cap.position.y = 7.7;
    g.add(cap);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(2.48, 2.48, 1.0, 6, 1, true), skirtMat);
    skirt.position.y = 7.12;
    g.add(skirt);
  } else if (prop.kind === 'acidPipe') {
    // Riveted Red Iron Wall Pipe pouring glowing green toxic slime (image_eaaf6b73.png!)
    const pipeMat = createPs1Material({ color: 0xb82414, roughness: 0.72 });
    const collarMat = createPs1Material({ color: 0x731409, roughness: 0.78 });
    const slimeMat = createPs1Material({
      map: textures.slime,
      emissive: 0x1ee614,
      emissiveIntensity: 0.95,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    const barrel = new THREE.Mesh(createTaperedPrism(0.85, 0.85, 1.6, 8), pipeMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 2.2, 0.2);
    g.add(barrel);
    const lip = new THREE.Mesh(createTaperedPrism(0.96, 0.96, 0.25, 8), collarMat);
    lip.rotation.x = Math.PI / 2;
    lip.position.set(0, 2.2, 1.0);
    g.add(lip);
    const stream = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 4.4, 2, 3), slimeMat);
    stream.position.set(0, 0.2, 1.05);
    stream.name = 'slimeStream';
    g.add(stream);
  } else if (prop.kind === 'machineryWall') {
    const wallMat = createPs1Material({ map: textures.rustedWall, roughness: 0.88 });
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.2, 14, 24, 1, 2, 3), wallMat);
    panel.position.y = 3.5;
    panel.receiveShadow = true;
    panel.frustumCulled = false;
    g.add(panel);
  } else if (prop.kind === 'console') {
    // Cortex Castle orange/copper "N" computer machine console (image_6b1654fd.png!)
    const bodyMat = createPs1Material({ color: 0xc25b28, roughness: 0.78 });
    const trimMat = createPs1Material({ color: 0x26264a, roughness: 0.7 });
    const screenMat = createPs1Material({
      color: 0xe6ffff,
      emissive: 0x80f0ff,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    });
    const gemGreen = createPs1Material({ color: 0x39ff14, emissive: 0x16b800, emissiveIntensity: 0.9 });
    const base = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(1.15, 0.95, 1.6)), trimMat);
    base.position.y = 0.475;
    g.add(base);
    const hood = new THREE.Mesh(createTaperedPrism(0.65, 0.92, 1.85, 4), bodyMat);
    hood.position.set(0, 1.75, 0);
    hood.rotation.y = Math.PI / 4;
    hood.castShadow = true;
    g.add(hood);
    const scr = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.16, 1.15, 1.1)), screenMat);
    scr.position.set(0.54, 1.82, 0);
    scr.rotation.z = -0.18;
    g.add(scr);
    for (let i = 0; i < 3; i++) {
      const btn = new THREE.Mesh(toFacetedTriangles(new THREE.OctahedronGeometry(0.14, 0)), gemGreen);
      btn.position.set(0.58, 0.96, -0.4 + i * 0.4);
      g.add(btn);
    }
  } else if (prop.kind === 'vaultWall') {
    // Riveted green-rust industrial bulkhead with circular vault hatch door (matching Toxic Waste screenshots!)
    const wallMat = createPs1Material({ map: textures.toxicWall, roughness: 0.86 });
    const darkSteelMat = createPs1Material({ color: 0x263130, roughness: 0.65, metalness: 0.2 });
    const hatchMat = createPs1Material({ color: 0xc2b89d, roughness: 0.78 });
    const warnMat = createPs1Material({ color: 0xe6a117, roughness: 0.7 });
    const rustMat = createPs1Material({ color: 0x733018, roughness: 0.85 });

    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 8.0, 12.0, 1, 2, 3), wallMat);
    wall.position.y = 3.2;
    wall.receiveShadow = true;
    wall.frustumCulled = false;
    g.add(wall);

    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.42, 12.0), warnMat);
    topTrim.position.set(0, 7.1, 0);
    const botTrim = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.38, 12.0), darkSteelMat);
    botTrim.position.set(0, -0.25, 0);
    g.add(topTrim, botTrim);

    for (const hz of [-3.0, 3.0]) {
      const collar = new THREE.Mesh(createTaperedPrism(2.35, 2.15, 0.42, 12), darkSteelMat);
      collar.rotation.z = Math.PI / 2;
      collar.position.set(0.62, 2.55, hz);
      const hatch = new THREE.Mesh(createTaperedPrism(1.82, 1.82, 0.48, 12), hatchMat);
      hatch.rotation.z = Math.PI / 2;
      hatch.position.set(0.68, 2.55, hz);
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.35, 0.95), rustMat);
      lock.position.set(0.92, 2.55, hz);
      g.add(collar, hatch, lock);
    }
  } else if (prop.kind === 'toxicLabGuy') {
    // Decorative Lab Assistant lifting a glowing green acid barrel above the toxic corridor!
    const coatMat = createPs1Material({ color: 0x26292e, roughness: 0.85 });
    const shirtMat = createPs1Material({ color: 0xaeb5ba, roughness: 0.8 });
    const skinMat = createPs1Material({ color: 0xc2b886, roughness: 0.82 });
    const darkMat = createPs1Material({ color: 0x151519, roughness: 0.78 });
    const gloveMat = createPs1Material({ color: 0x382820, roughness: 0.75 });
    const barrelMat = createPs1Material({ map: textures.toxicBarrel, color: 0xffffff, roughness: 0.62 });
    const acidRimMat = createPs1Material({
      color: 0x39ff14,
      emissive: 0x1ee614,
      emissiveIntensity: 1.0,
      roughness: 0.25,
    });

    const torso = new THREE.Mesh(createTaperedPrism(0.46, 0.56, 1.45, 6), coatMat);
    torso.position.y = 1.05;
    torso.castShadow = true;
    g.add(torso);

    const tieFront = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.28, 0.65, 0.14)), shirtMat);
    tieFront.position.set(0, 1.38, 0.44);
    g.add(tieFront);

    const head = new THREE.Mesh(createTaperedPrism(0.32, 0.26, 0.65, 6), skinMat);
    head.position.set(0, 2.02, 0.08);
    g.add(head);

    const brow = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.56, 0.12, 0.20)), darkMat);
    brow.position.set(0, 2.18, 0.28);
    g.add(brow);

    for (const s of [-1, 1] as const) {
      const arm = new THREE.Mesh(createTaperedPrism(0.11, 0.14, 0.95, 5), coatMat);
      arm.position.set(s * 0.56, 2.02, 0.08);
      arm.rotation.z = s * -0.22;
      g.add(arm);

      const glove = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.16, 0)), gloveMat);
      glove.position.set(s * 0.62, 2.48, 0.10);
      g.add(glove);
    }

    const barrelGroup = new THREE.Group();
    barrelGroup.name = 'labHeldBarrel';
    barrelGroup.position.set(0, 2.75, 0.12);
    const barrelMesh = new THREE.Mesh(
      toFacetedTriangles(new THREE.CylinderGeometry(0.54, 0.54, 1.24, 10)),
      barrelMat,
    );
    barrelMesh.rotation.z = Math.PI / 2;
    barrelGroup.add(barrelMesh);
    for (const gx of [-0.26, 0.26]) {
      const ring = new THREE.Mesh(toFacetedTriangles(new THREE.TorusGeometry(0.55, 0.04, 4, 10)), acidRimMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.x = gx;
      barrelGroup.add(ring);
    }
    g.add(barrelGroup);
  } else if (prop.kind === 'mushroom') {
    // Iconic Up The Creek giant red-capped white-spotted jungle toadstools (00:08, 00:25, 01:41)
    const stalkMat = createPs1Material({ color: 0xf4ead2, roughness: 0.85 });
    const capMat = createPs1Material({ color: 0xc81d18, roughness: 0.68 });
    const spotMat = createPs1Material({ color: 0xffffff, roughness: 0.55 });
    const specs = [
      { x: 0, y: 0, z: 0, s: 1.05 },
      { x: 0.85, y: 0, z: 0.55, s: 0.72 },
      { x: -0.65, y: 0, z: 0.75, s: 0.58 },
    ];
    for (const sp of specs) {
      const mGroup = new THREE.Group();
      mGroup.position.set(sp.x, sp.y, sp.z);
      mGroup.scale.setScalar(sp.s);
      const stalk = new THREE.Mesh(createTaperedPrism(0.24, 0.36, 1.35, 6), stalkMat);
      stalk.position.y = 0.68;
      stalk.castShadow = true;
      const cap = new THREE.Mesh(createTaperedPrism(0.22, 0.92, 0.58, 7), capMat);
      cap.position.y = 1.48;
      cap.castShadow = true;
      mGroup.add(stalk, cap);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spot = new THREE.Mesh(toFacetedTriangles(new THREE.OctahedronGeometry(0.13, 0)), spotMat);
        spot.position.set(Math.cos(a) * 0.52, 1.46, Math.sin(a) * 0.52);
        spot.scale.set(1.1, 0.45, 1.1);
        mGroup.add(spot);
      }
      g.add(mGroup);
    }
  } else if (prop.kind === 'wallCutout') {
    // Wall cutouts removed entirely per user request - no wall or cutout mesh is created
    return g;
  } else if (prop.kind === 'rock') {
    const rockMat = createPs1Material({ map: textures.stone, roughness: 0.88 });
    const r = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.85, 0)), rockMat);
    r.position.y = 0.55;
    r.scale.set(1.2, 0.85, 1.0);
    r.castShadow = true;
    g.add(r);
  } else {
    const crysMat = createPs1Material({
      color: 0xff4d6d,
      emissive: 0xc9184a,
      emissiveIntensity: 0.8,
      roughness: 0.22,
      metalness: 0.3,
    });
    const c = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.45, 2.1, 5)), crysMat);
    c.position.y = 1.05;
    g.add(c);
  }

  g.position.set(prop.x, prop.y, prop.z);
  if (prop.scale) g.scale.setScalar(prop.scale);
  if (prop.rotY) g.rotation.y = prop.rotY;
  return g;
}

export function createVictoryChamberWorld(
  textures: Ps1TextureSet,
  gemEarned: boolean,
): THREE.Group {
  const room = new THREE.Group();

  const floorTex = textures.stone.clone();
  floorTex.needsUpdate = true;
  floorTex.repeat.set(4, 3);
  const floorMat = createPs1Material({ map: floorTex, roughness: 0.88 });

  const wallTex = textures.totem.clone();
  wallTex.needsUpdate = true;
  wallTex.repeat.set(4, 2);
  const wallMat = createPs1Material({ map: wallTex, roughness: 0.9 });

  const darkStoneMat = createPs1Material({ color: 0x3b3d35, roughness: 0.92 });
  const carvingMat = createPs1Material({ color: 0x736c62, roughness: 0.86 });
  const carvingLightMat = createPs1Material({ color: 0xb0a999, roughness: 0.82 });
  const darkMat = createPs1Material({ color: 0x151412, roughness: 0.85 });
  const pedTopMat = createPs1Material({ map: textures.sand, roughness: 0.85 });

  // Stone chamber floor & mossy back/side stone walls tightly framed for victory view
  const floor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.8, 12, 4, 1, 3), floorMat);
  floor.position.set(0, -0.4, 0.5);
  floor.receiveShadow = true;
  floor.frustumCulled = false;
  room.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(16, 9, 1.2, 4, 2, 1), wallMat);
  backWall.position.set(0, 3.8, -2.6);
  backWall.receiveShadow = true;
  backWall.frustumCulled = false;
  room.add(backWall);

  for (const s of [-1, 1] as const) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(1.2, 9, 12, 1, 2, 3), wallMat);
    sideWall.position.set(s * 5.2, 3.8, 0.5);
    sideWall.frustumCulled = false;
    room.add(sideWall);

    // Carved side stone pilasters + warm flickering torches positioned cleanly away from Crash's raised hands
    const pilaster = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.95, 6.4, 0.9)), darkStoneMat);
    pilaster.position.set(s * 3.85, 3.2, -1.85);
    room.add(pilaster);

    const torchGroup = new THREE.Group();
    torchGroup.position.set(s * 3.85, 3.05, -1.35);
    const sconce = new THREE.Mesh(createTaperedPrism(0.18, 0.28, 0.75, 5), carvingMat);
    torchGroup.add(sconce);
    const flameMat = createPs1Material({
      color: 0xffb703,
      emissive: 0xff5400,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    const flame = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.28, 0.78, 5)), flameMat);
    flame.position.y = 0.65;
    flame.name = 'victoryTorch';
    torchGroup.add(flame);
    room.add(torchGroup);
  }

  // Stone ledge & Giant Circular Crash Relief Medallion carved into back wall!
  const ledge = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(12, 0.7, 1.0)), darkStoneMat);
  ledge.position.set(0, 0.35, -1.85);
  room.add(ledge);

  const medallion = new THREE.Group();
  medallion.position.set(0, 2.55, -2.02);

  const outerRing = new THREE.Mesh(toFacetedTriangles(new THREE.TorusGeometry(2.15, 0.28, 6, 14)), carvingLightMat);
  medallion.add(outerRing);

  const innerDisc = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(2.02, 2.02, 0.22, 14)), darkStoneMat);
  innerDisc.rotation.x = Math.PI / 2;
  innerDisc.position.z = -0.08;
  medallion.add(innerDisc);

  // Carved Stone Bandicoot Face Relief
  const stoneFace = new THREE.Mesh(createTaperedPrism(0.85, 0.72, 1.35, 6), carvingMat);
  stoneFace.position.set(0, 0.12, 0.14);
  stoneFace.scale.set(1.2, 1.0, 0.42);
  medallion.add(stoneFace);

  for (const s of [-1, 1] as const) {
    const ear = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.45, 1.55, 4)), carvingMat);
    ear.position.set(s * 1.15, 1.05, 0.15);
    ear.rotation.z = s * -0.82;
    medallion.add(ear);

    const sEye = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 8)), carvingLightMat);
    sEye.rotation.x = Math.PI / 2;
    sEye.scale.set(1, 1, 1.25);
    sEye.position.set(s * 0.34, 0.45, 0.34);
    medallion.add(sEye);

    const sPupil = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.16, 0.22, 0.16)), darkMat);
    sPupil.position.set(s * 0.30, 0.44, 0.45);
    medallion.add(sPupil);

    const sBrow = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.68, 0.22, 0.26)), darkMat);
    sBrow.position.set(s * 0.44, 0.92, 0.38);
    sBrow.rotation.z = s * -0.22;
    medallion.add(sBrow);
  }

  const sSnout = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(1.15, 0.55, 0.45)), carvingLightMat);
  sSnout.position.set(0, -0.22, 0.38);
  medallion.add(sSnout);

  const sNose = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.28, 0.46, 4)), darkMat);
  sNose.rotation.x = Math.PI / 2;
  sNose.position.set(0, -0.02, 0.68);
  medallion.add(sNose);

  const sMouth = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(1.05, 0.38, 0.18)), darkMat);
  sMouth.position.set(0, -0.58, 0.42);
  medallion.add(sMouth);

  const sTeeth = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.95, 0.20, 0.20)), carvingLightMat);
  sTeeth.position.set(0, -0.49, 0.45);
  medallion.add(sTeeth);

  const sTongue = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.36, 0.45, 0.20)), carvingMat);
  sTongue.position.set(0.34, -0.78, 0.46);
  sTongue.rotation.z = -0.35;
  medallion.add(sTongue);

  room.add(medallion);

  // Two Symmetrical Raised Circular Pedestals cleanly inside lower frame!
  for (const px of [-1.75, 1.75]) {
    const ped = new THREE.Group();
    ped.position.set(px, 0, 1.20);

    const pedBase = new THREE.Mesh(createTaperedPrism(1.36, 1.18, 0.84, 10), wallMat);
    pedBase.position.y = 0.42;
    pedBase.castShadow = true;
    pedBase.receiveShadow = true;
    ped.add(pedBase);

    const pedTop = new THREE.Mesh(createTaperedPrism(1.20, 1.20, 0.12, 10), pedTopMat);
    pedTop.position.y = 0.86;
    pedTop.receiveShadow = true;
    ped.add(pedTop);

    room.add(ped);
  }

  // Spinning 3D White Clear Gem above Left Pedestal when earned!
  if (gemEarned) {
    const gemMat = createPs1Material({
      color: 0xffffff,
      emissive: 0x99d6ff,
      emissiveIntensity: 0.6,
      roughness: 0.18,
      metalness: 0.35,
    });
    const gemGroup = new THREE.Group();
    gemGroup.position.set(-1.75, 1.48, 1.20);
    gemGroup.scale.setScalar(0.78);
    gemGroup.name = 'victoryGem';

    const gemTop = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(0.58, 0.78, 0.30, 8)), gemMat);
    gemTop.position.y = 0.15;
    const gemBot = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.78, 0.58, 8)), gemMat);
    gemBot.rotation.x = Math.PI;
    gemBot.position.y = -0.29;
    gemGroup.add(gemTop, gemBot);
    room.add(gemGroup);
  }

  return room;
}

function hTorsoFix(mesh: THREE.Mesh): THREE.Mesh {
  return mesh;
}

// 5 Unique PS1 Boss Arena Environments matching original Crash Bandicoot 1 boss rooms!
export function createBossArenaEnvironment(
  kind: BossKind,
  textures: Ps1TextureSet,
): THREE.Group {
  const env = new THREE.Group();

  if (kind === 'pongo') {
    // CH 1: INTIMATE CIRCULAR WOODEN TRIBAL HUT WITH FULL THATCHED ROOF & JUNGLE WINDOW VIEW
    const wallMat = createPs1Material({ map: textures.wood, roughness: 0.85 });
    const thatchMat = createPs1Material({ color: 0xa68928, roughness: 0.92, side: THREE.DoubleSide });
    const trimBlue = createPs1Material({ color: 0x1688b8, roughness: 0.78 });
    const trimOrange = createPs1Material({ color: 0xd96b18, roughness: 0.78 });
    const sunMat = createPs1Material({ color: 0xd97316, roughness: 0.85 });
    const centerMat = createPs1Material({ color: 0xe6a122, roughness: 0.85 });
    const mandalaMat = createPs1Material({ color: 0x19a6a6, roughness: 0.75 });
    const shieldMat = createPs1Material({ color: 0x3b7a57, roughness: 0.8 });
    const spearMat = createPs1Material({ color: 0xd6d2c4, roughness: 0.55, metalness: 0.25 });

    // Circular hut floor covering neatly out to the circular walls (no square corners sticking out!)
    const roundFloor = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 9.6, 0.04, 18), wallMat);
    roundFloor.position.set(0, 0.005, 0);
    roundFloor.receiveShadow = true;
    env.add(roundFloor);

    const disc = new THREE.Mesh(createTaperedPrism(2.0, 2.0, 0.05, 12), centerMat);
    disc.position.set(0, 0.02, 0);
    env.add(disc);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const ray = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.88, 3.8, 3)), sunMat);
      ray.rotation.x = Math.PI / 2;
      ray.rotation.z = -a;
      ray.scale.set(1, 1, 0.08);
      ray.position.set(Math.sin(a) * 3.8, 0.035, Math.cos(a) * 3.8);
      env.add(ray);
    }

    const segments = 16;
    const radius = 9.5;
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      if (Math.cos(angle) > 0.62) continue;
      const wx = Math.sin(angle) * radius;
      const wz = Math.cos(angle) * radius;
      const isWindow = i === 12;
      if (!isWindow) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(4.1, 7.2, 0.6), wallMat);
        panel.position.set(wx, 3.6, wz);
        panel.rotation.y = angle;
        panel.frustumCulled = false;
        env.add(panel);
      } else {
        const lower = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.1, 0.6), wallMat);
        lower.position.set(wx, 1.05, wz);
        lower.rotation.y = angle;
        const upper = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.1, 0.6), wallMat);
        upper.position.set(wx, 6.15, wz);
        upper.rotation.y = angle;
        env.add(lower, upper);

        // Tropical jungle foliage & palm silhouette outside the hut window!
        const jTrunkMat = createPs1Material({ map: textures.bark, roughness: 0.85 });
        const jLeafMat = createPs1Material({ map: textures.frond, roughness: 0.75, side: THREE.DoubleSide });
        const trunk = new THREE.Mesh(createTaperedPrism(0.45, 0.35, 7.0, 5), jTrunkMat);
        trunk.position.set(wx - 2.6, 2.8, wz - 1.2);
        trunk.rotation.z = 0.14;
        env.add(trunk);
        for (let f = 0; f < 5; f++) {
          const leaf = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.95, 3.4, 3)), jLeafMat);
          const la = (f / 5) * Math.PI * 2;
          leaf.position.set(wx - 2.4 + Math.cos(la) * 1.4, 5.4, wz - 1.2 + Math.sin(la) * 1.4);
          leaf.rotation.z = -Math.PI / 2.4;
          leaf.rotation.y = -la;
          env.add(leaf);
        }
      }
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(4.0, 1.4, 0.72),
        i % 2 === 0 ? trimBlue : trimOrange,
      );
      band.position.set(wx, 0.85, wz);
      band.rotation.y = angle;
      env.add(band);
    }

    // Continuous Conical Thatched Roof Overhead (zero sky leaks!)
    const thatchRoof = new THREE.Mesh(new THREE.ConeGeometry(11.6, 5.0, 16, 1, true), thatchMat);
    thatchRoof.position.set(0, 9.2, 0);
    thatchRoof.frustumCulled = false;
    env.add(thatchRoof);

    const eaveRim = new THREE.Mesh(toFacetedTriangles(new THREE.TorusGeometry(9.6, 0.55, 5, 16)), thatchMat);
    eaveRim.rotation.x = Math.PI / 2;
    eaveRim.position.set(0, 6.85, 0);
    env.add(eaveRim);

    const mandalaOuter = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(3.6, 3.6, 0.25, 14)), mandalaMat);
    mandalaOuter.rotation.x = Math.PI / 2;
    mandalaOuter.position.set(0, 3.9, -8.85);
    env.add(mandalaOuter);

    const mandalaRing = new THREE.Mesh(toFacetedTriangles(new THREE.TorusGeometry(2.5, 0.30, 5, 12)), trimOrange);
    mandalaRing.position.set(0, 3.9, -8.65);
    env.add(mandalaRing);

    const throneSeat = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(2.8, 1.0, 1.8)), wallMat);
    throneSeat.position.set(0, 0.5, -7.6);
    const throneBack = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(3.0, 3.2, 0.55)), wallMat);
    throneBack.position.set(0, 2.0, -8.3);
    env.add(throneSeat, throneBack);

    for (const s of [-1, 1] as const) {
      const shield = new THREE.Mesh(createTaperedPrism(0.85, 0.85, 0.25, 8), shieldMat);
      shield.rotation.x = Math.PI / 2;
      shield.scale.set(0.85, 1, 1.45);
      shield.position.set(s * 4.5, 2.4, -7.8);
      shield.rotation.y = s * -0.35;
      env.add(shield);

      for (const tilt of [-0.35, 0.35]) {
        const shaft = new THREE.Mesh(createTaperedPrism(0.06, 0.06, 4.8, 5), trimOrange);
        shaft.position.set(s * 4.5, 2.6, -8.0);
        shaft.rotation.z = tilt;
        const tip = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.16, 0.55, 4)), spearMat);
        tip.position.set(s * 4.5 - Math.sin(tilt) * 2.4, 2.6 + Math.cos(tilt) * 2.4, -8.0);
        tip.rotation.z = tilt;
        env.add(shaft, tip);
      }
    }
    return env;
  }

  if (kind === 'madcap') {
    // CH 2: RIPPER ROO'S WATERFALL TEMPLE & GIANT CASCADING WATERFALL DROP-OFF!
    const waterMat = createPs1Material({
      map: textures.waterfall,
      emissive: 0x0b4c6e,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    const cliffMat = createPs1Material({ map: textures.stone, roughness: 0.88 });
    const stoneMat = createPs1Material({ map: textures.totem, roughness: 0.85 });
    const foamMat = createPs1Material({ color: 0xe6fbff, emissive: 0x70d6ff, emissiveIntensity: 0.65 });
    const flameMat = createPs1Material({
      color: 0xffb703,
      emissive: 0xff4500,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });

    // Upper river pool holding the 3x3 mossy pads (stops at the waterfall lip z = -8.4!)
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(24, 18.5, 4, 4), waterMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, -1.05, 0.8);
    pool.frustumCulled = false;
    env.add(pool);

    // Huge Waterfall Drop-Off plunging straight down behind the pads (z = -8.45, y = -1 -> -19)!
    const dropWall = new THREE.Mesh(new THREE.PlaneGeometry(18.5, 19.0, 5, 6), waterMat);
    dropWall.position.set(0, -10.3, -8.45);
    dropWall.rotation.x = -0.14;
    dropWall.frustumCulled = false;
    env.add(dropWall);

    // White frothy waterfall crest & mist banks along the cliff lip!
    const lipFoam = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(17.5, 0.75, 1.35)), foamMat);
    lipFoam.position.set(0, -0.95, -8.25);
    env.add(lipFoam);

    const chasmMist = new THREE.Mesh(new THREE.PlaneGeometry(34, 24, 3, 3), foamMat);
    chasmMist.rotation.x = -Math.PI / 2;
    chasmMist.position.set(0, -17.5, -14.0);
    env.add(chasmMist);

    // Distant jagged canyon cliffs across the waterfall gorge
    for (const gx of [-12, -4, 4, 12]) {
      const canyon = new THREE.Mesh(createTaperedPrism(4.2, 2.8, 22, 5), cliffMat);
      canyon.position.set(gx, -4.5, -24.5);
      env.add(canyon);
    }

    for (const s of [-1, 1] as const) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(2.8, 16, 22, 1, 2, 4), stoneMat);
      sideWall.position.set(s * 12.2, 3.5, 0.5);
      sideWall.frustumCulled = false;
      env.add(sideWall);

      const cliffFlank = new THREE.Mesh(new THREE.BoxGeometry(4.8, 24, 3.2), stoneMat);
      cliffFlank.position.set(s * 10.6, -4.5, -8.8);
      env.add(cliffFlank);

      // Upper twin side cascades pouring into the pool
      const sideFall = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 9.5, 2, 4), waterMat);
      sideFall.position.set(s * 10.7, 3.4, -3.5);
      sideFall.rotation.y = s * -Math.PI / 2;
      env.add(sideFall);

      for (const bz of [-6.6, 5.5]) {
        const ped = new THREE.Mesh(createTaperedPrism(1.6, 1.25, 2.2, 6), stoneMat);
        ped.position.set(s * 9.8, -0.1, bz);
        env.add(ped);

        const bowl = new THREE.Mesh(createTaperedPrism(0.7, 1.3, 0.7, 6), stoneMat);
        bowl.position.set(s * 9.8, 1.35, bz);
        env.add(bowl);

        const flame = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.95, 2.4, 5)), flameMat);
        flame.position.set(s * 9.8, 2.8, bz);
        flame.name = 'bossFlame';
        env.add(flame);
      }
    }
    return env;
  }

  if (kind === 'kong') {
    // CH 3: COMPACT KOALA KONG CAVERN (matching image_57387568.png & image_bf931f01.png!)
    // Glowing orange-yellow lava river + light rail + 1-wheeled goofy minecarts + bright green crystals + dark cave arch + right-side rock pile!
    const lavaOuterMat = createPs1Material({
      color: 0xff3b00,
      emissive: 0xd91c00,
      emissiveIntensity: 1.0,
      roughness: 0.35,
    });
    const lavaCoreMat = createPs1Material({
      color: 0xffc81a,
      emissive: 0xff9100,
      emissiveIntensity: 1.25,
      roughness: 0.25,
    });
    const rockWallMat = createPs1Material({ color: 0x5c2012, roughness: 0.92 });
    const rockRedMat = createPs1Material({ color: 0x852910, roughness: 0.9 });
    const caveDarkMat = createPs1Material({ color: 0x070506, roughness: 0.98 });
    const railMat = createPs1Material({ color: 0xc2b9a7, roughness: 0.55 });
    const tieMat = createPs1Material({ map: textures.wood, roughness: 0.85 });
    const crystalMat = createPs1Material({
      color: 0x24ff2e,
      emissive: 0x0fd117,
      emissiveIntensity: 1.15,
      roughness: 0.18,
    });
    const cartMat = createPs1Material({ color: 0x8a4b1f, roughness: 0.82 });
    const coalMat = createPs1Material({ color: 0x1a1a1f, roughness: 0.92 });
    const boulderMat = createPs1Material({ color: 0x4b4643, roughness: 0.92 });
    const wheelMat = createPs1Material({ color: 0xa66728, roughness: 0.72 });
    const hubMat = createPs1Material({ color: 0x2a2d33, roughness: 0.5 });

    // Glowing Lava Channel right between Crash's foreground ledge (z=1.6..6.0) & the rail (z=-1.3)
    const lavaBed = new THREE.Mesh(new THREE.PlaneGeometry(24, 4.4, 4, 2), lavaOuterMat);
    lavaBed.rotation.x = -Math.PI / 2;
    lavaBed.position.set(0, -0.34, 0.35);
    lavaBed.frustumCulled = false;
    env.add(lavaBed);

    const lavaHot = new THREE.Mesh(new THREE.PlaneGeometry(22, 1.35, 6, 1), lavaCoreMat);
    lavaHot.rotation.x = -Math.PI / 2;
    lavaHot.position.set(0, -0.31, 0.4);
    lavaHot.frustumCulled = false;
    env.add(lavaHot);

    // Light-grey wooden/stone Railroad Track right behind the lava river (z = -1.3)!
    const railBed = new THREE.Mesh(new THREE.BoxGeometry(19, 0.45, 1.0), rockWallMat);
    railBed.position.set(0, -0.05, -1.3);
    env.add(railBed);
    for (const rz of [-1.52, -1.08]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(19, 0.14, 0.14), railMat);
      rail.position.set(0, 0.24, rz);
      env.add(rail);
    }
    for (let tx = -8.4; tx <= 8.4; tx += 0.9) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.95), tieMat);
      tie.position.set(tx, 0.16, -1.3);
      env.add(tie);
    }

    // 2 Goofy 1-Wheeled Wooden Coal Minecarts rolling along the track (do NOT affect thrown rocks!)
    for (let m = 0; m < 2; m++) {
      const cart = new THREE.Group();
      cart.name = `minecart-${m}`;
      cart.position.set(m === 0 ? -4.2 : 4.2, 0.30, -1.3);

      const tub = new THREE.Mesh(createTaperedPrism(0.72, 1.02, 0.92, 4), cartMat);
      tub.rotation.y = Math.PI / 4;
      tub.position.y = 0.88;
      tub.scale.set(1.38, 1.0, 0.92);
      cart.add(tub);

      const coal = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(0.68, 0)), coalMat);
      coal.position.y = 1.38;
      coal.scale.set(1.25, 0.45, 0.85);
      cart.add(coal);

      // Single goofy oversized central wheel riding the rail!
      const singleWheel = new THREE.Mesh(createTaperedPrism(0.38, 0.38, 0.36, 8), wheelMat);
      singleWheel.rotation.x = Math.PI / 2;
      singleWheel.position.set(0, 0.38, 0);
      singleWheel.name = 'cartWheel';
      cart.add(singleWheel);

      const axleHub = new THREE.Mesh(createTaperedPrism(0.14, 0.14, 0.44, 6), hubMat);
      axleHub.rotation.x = Math.PI / 2;
      axleHub.position.set(0, 0.38, 0);
      cart.add(axleHub);

      env.add(cart);
    }

    // Prominent Bright Glowing Green Crystal Clusters on Left & Right flanks behind rail (matching photo!)
    for (const s of [-1, 1] as const) {
      const cx = s * 6.45;
      const cz = -2.65;
      const shards = [
        { dx: 0, h: 3.1, r: 0.48, rx: 0.08, rz: s * -0.05 },
        { dx: s * -0.55, h: 2.2, r: 0.38, rx: -0.15, rz: s * 0.38 },
        { dx: s * 0.55, h: 2.4, r: 0.40, rx: 0.18, rz: s * -0.42 },
        { dx: s * 0.15, h: 1.7, r: 0.34, rx: 0.32, rz: s * -0.18 },
      ];
      for (const sh of shards) {
        const crys = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(sh.r, sh.h, 5)), crystalMat);
        crys.position.set(cx + sh.dx, sh.h * 0.44, cz);
        crys.rotation.set(sh.rx, 0, sh.rz);
        env.add(crys);
      }
    }

    // Warm Reddish-Brown Cavern Walls + Pitch-Black Jagged Center Cave Opening + Stalactites!
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(26, 13, 1.8, 5, 3, 1), rockWallMat);
    backWall.position.set(0, 4.8, -7.8);
    backWall.frustumCulled = false;
    env.add(backWall);

    // Jagged dark-black cave silhouette directly behind Koala Kong (just like the PS1 photo!)
    const darkHole = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(4.6, 7.6, 5)), caveDarkMat);
    darkHole.position.set(-0.6, 3.0, -6.7);
    darkHole.scale.set(1.25, 1.0, 0.3);
    env.add(darkHole);

    // Warm red-orange rocky outcrops flanking the dark cave opening + upper ceiling overhang + stalactites
    for (let i = -4; i <= 4; i++) {
      const mound = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(1.85, 0)), i % 2 === 0 ? rockRedMat : rockWallMat);
      mound.position.set(i * 2.5, 1.8 + Math.abs(i) * 0.45, -6.4 - (i === 0 ? 1.2 : 0));
      mound.scale.set(1.3, 1.4, 0.8);
      if (Math.abs(i) > 1) env.add(mound);

      const stalactite = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(1.15, 3.2, 5)), i % 2 === 0 ? rockRedMat : rockWallMat);
      stalactite.rotation.x = Math.PI;
      stalactite.position.set(i * 2.2, 6.9, -5.6);
      env.add(stalactite);
    }

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(26, 1.5, 16), rockWallMat);
    ceiling.position.set(0, 8.2, -1.5);
    env.add(ceiling);

    // Side rocky cavern walls enclosing the compact room
    for (const s of [-1, 1] as const) {
      const sideCliff = new THREE.Mesh(new THREE.BoxGeometry(3.5, 12, 18, 1, 2, 3), rockWallMat);
      sideCliff.position.set(s * 9.2, 4.2, 0);
      sideCliff.frustumCulled = false;
      env.add(sideCliff);

      const fgPillar = new THREE.Mesh(createTaperedPrism(1.4, 1.1, 8.5, 6), rockRedMat);
      fgPillar.position.set(s * 7.6, 3.8, 3.2);
      env.add(fgPillar);
    }

    // Right-Side Mine Rock Chute & Dark Boulder Pile where Koala Kong goes to grab rocks!
    const chute = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(2.4, 1.4, 2.0)), tieMat);
    chute.position.set(5.6, 1.0, -4.4);
    chute.rotation.z = 0.22;
    env.add(chute);
    const pileOffsets = [
      { x: 4.8, y: 0.68, z: -3.7, r: 0.62 },
      { x: 5.7, y: 0.72, z: -3.5, r: 0.68 },
      { x: 5.2, y: 1.22, z: -3.9, r: 0.56 },
      { x: 4.4, y: 0.56, z: -3.3, r: 0.50 },
    ];
    for (const po of pileOffsets) {
      const rock = new THREE.Mesh(toFacetedTriangles(new THREE.DodecahedronGeometry(po.r, 0)), boulderMat);
      rock.position.set(po.x, po.y, po.z);
      env.add(rock);
    }

    return env;
  }

  if (kind === 'brio') {
    // CH 4: DR. NITRUS BRIO DUNGEON CHAMBER (matching Dr-Nitrus-Brio.mp4!)
    // Narrow stone corridor, carved "N [SKULL] B" rug, twin alchemy flask tables w/ coiled tubes,
    // arched fiery sunset window w/ spiked iron gate silhouettes, stepped gargoyle buttresses & sconces!
    const stoneMat = createPs1Material({ map: textures.stone, color: 0x827368, roughness: 0.88 });
    const darkStoneMat = createPs1Material({ map: textures.stone, color: 0x453b36, roughness: 0.92 });
    const archStoneMat = createPs1Material({ color: 0x735b49, roughness: 0.86 });
    const woodMat = createPs1Material({ map: textures.wood, color: 0x7d4c26, roughness: 0.82 });
    const ironMat = createPs1Material({ color: 0x161418, roughness: 0.6, metalness: 0.4 });
    const gargoyleMat = createPs1Material({ color: 0x6b4b38, roughness: 0.85 });
    const sunsetLowMat = createPs1Material({
      color: 0xff701a,
      emissive: 0xe64500,
      emissiveIntensity: 1.05,
    });
    const sunsetHighMat = createPs1Material({
      color: 0x562959,
      emissive: 0x2f1238,
      emissiveIntensity: 0.85,
    });
    const glassMat = createPs1Material({
      color: 0xa6e8ff,
      emissive: 0x2a7ab0,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
    });
    const coilMat = createPs1Material({
      color: 0x7be0ff,
      emissive: 0x2899cc,
      emissiveIntensity: 0.75,
    });
    const logoMat = createPs1Material({ map: textures.brioFloor, roughness: 0.9 });
    const candleFlame = createPs1Material({
      color: 0xffd240,
      emissive: 0xff6a00,
      emissiveIntensity: 1.35,
    });

    // Centered Carved "N [SKULL] B" Dungeon Floor Crest
    const emblem = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 9.4), logoMat);
    emblem.rotation.x = -Math.PI / 2;
    emblem.position.set(0, 0.02, 0.3);
    env.add(emblem);

    // Back Dungeon Wall framing the central arched fiery sunset window (`x: -3.2..3.2`)
    for (const s of [-1, 1] as const) {
      const backPillar = new THREE.Mesh(new THREE.BoxGeometry(5.6, 11, 1.2), darkStoneMat);
      backPillar.position.set(s * 5.8, 5.2, -7.2);
      env.add(backPillar);

      const archSide = new THREE.Mesh(new THREE.BoxGeometry(0.95, 5.4, 1.45), archStoneMat);
      archSide.position.set(s * 3.15, 3.3, -7.05);
      env.add(archSide);
    }
    const sill = new THREE.Mesh(new THREE.BoxGeometry(7.4, 1.65, 1.4), darkStoneMat);
    sill.position.set(0, 0.82, -7.15);
    const header = new THREE.Mesh(new THREE.BoxGeometry(7.4, 3.6, 1.4), darkStoneMat);
    header.position.set(0, 8.8, -7.15);
    env.add(sill, header);

    // Curved 5-segment Stone Archway above the window
    for (let a = 0; a < 5; a++) {
      const ang = ((a + 0.5) / 5) * Math.PI;
      const archBlock = new THREE.Mesh(
        toFacetedTriangles(new THREE.BoxGeometry(1.55, 1.05, 1.45)),
        archStoneMat,
      );
      archBlock.position.set(Math.cos(ang) * 2.95, 5.3 + Math.sin(ang) * 1.95, -7.0);
      archBlock.rotation.z = ang - Math.PI / 2;
      env.add(archBlock);
    }

    // Fiery Dusk Orange-to-Purple Sunset Backdrop visible through the Arched Window
    const duskLow = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 4.2), sunsetLowMat);
    duskLow.position.set(0, 3.4, -9.8);
    const duskHigh = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 4.2), sunsetHighMat);
    duskHigh.position.set(0, 6.9, -9.82);
    env.add(duskLow, duskHigh);

    // Spiked Wrought-Iron Gate Silhouettes behind window glass (iconic 3 spears + crossbars!)
    const ironFence = new THREE.Group();
    for (const fx of [-1.75, 0, 1.75]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.8, 0.16), ironMat);
      post.position.set(fx, 3.6 + (fx === 0 ? 0.45 : 0), -7.65);
      const spear = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.32, 0.85, 4)), ironMat);
      spear.position.set(fx, 6.05 + (fx === 0 ? 0.55 : 0), -7.65);
      ironFence.add(post, spear);
    }
    for (const fy of [2.4, 4.1]) {
      const crossbar = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.14, 0.14), ironMat);
      crossbar.position.set(0, fy, -7.65);
      crossbar.rotation.z = fy === 4.1 ? 0.09 : -0.04;
      ironFence.add(crossbar);
    }
    env.add(ironFence);

    // Breakable Glass Pane (`brioWindowGlass`) — shatters cleanly when Hulk Brio crashes backward!
    const glassPane = new THREE.Group();
    glassPane.name = 'brioWindowGlass';
    const paneMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.4), glassMat);
    paneMesh.position.set(0, 4.2, -7.1);
    glassPane.add(paneMesh);
    env.add(glassPane);

    // Two Alchemy Worktables flanking the Arched Window with Coiled Glass Tubes & Glowing Flasks
    const flaskSpecs = [
      { col: 0x3b66ff, x: -0.95, h: 1.05, r: 0.30 },
      { col: 0xff3b94, x: -0.15, h: 0.78, r: 0.25 },
      { col: 0x38e4ff, x: 0.75, h: 1.15, r: 0.34 },
    ];
    for (const s of [-1, 1] as const) {
      const tableX = s * 4.05;
      const tableTop = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(2.9, 0.26, 1.6)), woodMat);
      tableTop.position.set(tableX, 1.48, -5.85);
      env.add(tableTop);
      for (const lx of [-1.15, 1.15]) {
        const leg = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.28, 1.45, 1.25)), woodMat);
        leg.position.set(tableX + lx, 0.72, -5.85);
        env.add(leg);
      }

      for (let f = 0; f < flaskSpecs.length; f++) {
        const sp = flaskSpecs[f];
        const fx = tableX + sp.x * s;
        const fMat = createPs1Material({ color: sp.col, emissive: sp.col, emissiveIntensity: 0.78 });
        const flask = new THREE.Mesh(createTaperedPrism(sp.r, sp.r * 0.42, sp.h, 6), fMat);
        flask.position.set(fx, 1.62 + sp.h * 0.48, -5.85);
        flask.name = 'labFlask';
        env.add(flask);

        const neck = new THREE.Mesh(createTaperedPrism(0.08, 0.08, 0.52, 5), coilMat);
        neck.position.set(fx, 1.62 + sp.h + 0.2, -5.85);
        env.add(neck);
      }

      // Coiled Spiral Condenser Tube above each table
      for (let c = 0; c < 3; c++) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 4, 8), coilMat);
        coil.rotation.x = Math.PI / 2.2;
        coil.position.set(tableX + s * 0.35, 2.85 + c * 0.28, -5.85);
        env.add(coil);
      }

      // Stepped Stone Side Walls, Arched Doorways, Gargoyle Buttresses & Flickering Torches!
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 10.5, 17), stoneMat);
      sideWall.position.set(s * 6.8, 4.8, 0);
      env.add(sideWall);

      // Dark arched side doorway halfway down the side wall
      const sideDoor = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.6, 2.4), ironMat);
      sideDoor.position.set(s * 6.08, 1.8, -0.2);
      env.add(sideDoor);

      for (const az of [-3.2, 2.4]) {
        // Stepped stone pedestal buttress
        const stepLow = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(1.65, 2.4, 1.85)), stoneMat);
        stepLow.position.set(s * 5.75, 1.2, az);
        const stepMid = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(1.25, 2.0, 1.55)), darkStoneMat);
        stepMid.position.set(s * 5.95, 3.3, az);
        env.add(stepLow, stepMid);

        // Carved Stone Gargoyle perched atop the buttress!
        const garg = new THREE.Group();
        garg.position.set(s * 5.65, 4.45, az);
        garg.rotation.y = s * -Math.PI / 2;
        const gBody = new THREE.Mesh(createTaperedPrism(0.36, 0.26, 0.95, 5), gargoyleMat);
        gBody.position.y = 0.45;
        gBody.rotation.x = 0.35;
        const gHead = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.42, 0.38, 0.44)), gargoyleMat);
        gHead.position.set(0, 0.92, 0.22);
        for (const ws of [-1, 1] as const) {
          const wing = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.32, 0.95, 3)), gargoyleMat);
          wing.position.set(ws * 0.42, 0.72, -0.15);
          wing.rotation.z = ws * -0.85;
          wing.rotation.x = -0.35;
          const horn = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.08, 0.32, 4)), gargoyleMat);
          horn.position.set(ws * 0.16, 1.22, 0.16);
          garg.add(wing, horn);
        }
        garg.add(gBody, gHead);
        env.add(garg);

        // Iron Wall Sconce & Warm Torch Flame
        const sconce = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.42, 0.58, 0.42)), ironMat);
        sconce.position.set(s * 5.25, 2.75, az);
        const flame = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.24, 0.68, 4)), candleFlame);
        flame.position.set(s * 5.25, 3.38, az);
        flame.name = 'bossFlame';
        env.add(sconce, flame);
      }
    }
    return env;
  }

  if (kind === 'pinstripe') {
    // CH 5 BOSS: PINSTRIPE POTOROO'S EXECUTIVE OFFICE & TOXIC GREEN REACTOR WINDOW (image_d48840a1.png & image_aeddabc2.png!)
    const wallWoodMat = createPs1Material({ map: textures.wood, color: 0x733a1e, roughness: 0.84 });
    const deskMat = createPs1Material({ map: textures.wood, color: 0x6b2f14, roughness: 0.72 });
    const deskTopMat = createPs1Material({ color: 0x4d1d09, roughness: 0.58 });
    const rugMat = createPs1Material({ map: textures.persianRug, color: 0xffffff, roughness: 0.88 });
    const portraitMat = createPs1Material({ map: textures.pinstripePortrait, color: 0xffffff, roughness: 0.75 });
    const goldFrameMat = createPs1Material({ color: 0xd49b1a, roughness: 0.45, metalness: 0.25 });
    const redChairMat = createPs1Material({ color: 0xa8181c, roughness: 0.82 });
    const darkChairMat = createPs1Material({ color: 0x2a2f3a, roughness: 0.82 });
    const skylightGlassMat = createPs1Material({
      color: 0x52ff4a,
      emissive: 0x1ee614,
      emissiveIntensity: 0.72,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });
    const windowGlassMat = createPs1Material({
      color: 0xb8f5ff,
      emissive: 0x2688a8,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    });
    const acidPoolMat = createPs1Material({
      map: textures.slime,
      color: 0xffffff,
      emissive: 0x24f016,
      emissiveIntensity: 1.1,
      roughness: 0.25,
    });
    const reactorCoreMat = createPs1Material({
      color: 0x42ff2e,
      emissive: 0x1ee614,
      emissiveIntensity: 1.25,
      roughness: 0.25,
    });
    const pipeGreenMat = createPs1Material({
      color: 0x227820,
      emissive: 0x0b3b09,
      emissiveIntensity: 0.55,
      roughness: 0.55,
    });
    const brickWallMat = createPs1Material({ map: textures.stone, color: 0x45593b, roughness: 0.9 });
    const leafMat = createPs1Material({ map: textures.frond, roughness: 0.75, side: THREE.DoubleSide });
    const potMat = createPs1Material({ color: 0xa64d19, roughness: 0.82 });

    // Centered Ornate Red/Gold Persian Rug (sits neatly above the mahogany plank floor)
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 7.6), rugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.025, 0.45);
    rug.receiveShadow = true;
    env.add(rug);

    // Center Mahogany Executive Desk (blocks bullets + solid Crash obstacle at z = -1.6)
    const deskBody = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(4.4, 1.22, 1.32)), deskMat);
    deskBody.position.set(0, 0.61, -1.6);
    deskBody.castShadow = true;
    deskBody.receiveShadow = true;
    const deskTop = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(4.7, 0.22, 1.56)), deskTopMat);
    deskTop.position.set(0, 1.32, -1.6);
    deskTop.castShadow = true;
    const deskLampBase = new THREE.Mesh(createTaperedPrism(0.16, 0.12, 0.42, 6), goldFrameMat);
    deskLampBase.position.set(-1.65, 1.62, -1.55);
    const deskLampShade = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.28, 0.24, 6)), reactorCoreMat);
    deskLampShade.position.set(-1.65, 1.88, -1.55);
    env.add(deskBody, deskTop, deskLampBase, deskLampShade);

    // Vertically Flipped Mahogany Conference Table standing upright on its edge at (-1.8, 0, 1.55) for bullet cover!
    const flippedTable = new THREE.Group();
    flippedTable.name = 'pinstripeFlippedTable';
    flippedTable.position.set(-1.8, 0, 1.55);
    const flippedTop = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(2.85, 1.48, 0.22)), deskMat);
    flippedTop.position.set(0, 0.74, 0);
    flippedTop.castShadow = true;
    flippedTop.receiveShadow = true;
    const flippedTrim = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(2.96, 1.56, 0.14)), deskTopMat);
    flippedTrim.position.set(0, 0.76, -0.05);
    flippedTable.add(flippedTop, flippedTrim);
    for (const lx of [-1.1, 1.1]) {
      for (const ly of [0.22, 1.24]) {
        const leg = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.20, 0.20, 0.85)), deskTopMat);
        leg.position.set(lx, ly, 0.42);
        leg.castShadow = true;
        flippedTable.add(leg);
      }
    }
    env.add(flippedTable);

    // Left Dark Tufted Leather Armchair & Right Plush Red Armchair (pulled wider so Crash & Pinstripe stand clearly!)
    for (const s of [-1, 1] as const) {
      const chair = new THREE.Group();
      chair.position.set(s * 4.2, 0, 1.85);
      chair.rotation.y = s * -0.45;
      const cMat = s < 0 ? darkChairMat : redChairMat;

      const seat = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(1.45, 0.50, 1.40)), cMat);
      seat.position.set(0, 0.30, 0);
      seat.castShadow = true;
      const back = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(1.45, 1.12, 0.36)), cMat);
      back.position.set(0, 0.64, 0.52);
      back.castShadow = true;
      for (const as of [-1, 1] as const) {
        const arm = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.28, 0.72, 1.38)), cMat);
        arm.position.set(as * 0.68, 0.46, 0.02);
        chair.add(arm);
      }
      chair.add(seat, back);
      env.add(chair);
    }

    // Potted Office Plant next to right corner of Executive Desk (matching screenshot!)
    const pot = new THREE.Mesh(createTaperedPrism(0.32, 0.44, 0.72, 7), potMat);
    pot.position.set(2.95, 0.36, -1.05);
    env.add(pot);
    for (let f = 0; f < 6; f++) {
      const fa = (f / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.26, 0.98, 3)), leafMat);
      frond.position.set(2.95 + Math.cos(fa) * 0.34, 0.92, -1.05 + Math.sin(fa) * 0.34);
      frond.rotation.z = -0.85;
      frond.rotation.y = -fa;
      env.add(frond);
    }

    // Mahogany Side Walls + Right Gold-Framed Cortex Portrait + Left Filing Cabinet + Overhead Skylight
    for (const s of [-1, 1] as const) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(1.2, 7.6, 14.5, 1, 2, 3), wallWoodMat);
      sideWall.position.set(s * 6.8, 3.4, 0);
      sideWall.frustumCulled = false;
      env.add(sideWall);

      if (s === 1) {
        const frame = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.18, 3.3, 2.7)), goldFrameMat);
        frame.position.set(s * 6.14, 3.05, 0.15);
        const canvas = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.9), portraitMat);
        canvas.position.set(s * 5.88, 3.05, 0.15);
        canvas.rotation.y = -Math.PI / 2;
        env.add(frame, canvas);
      } else {
        const cabinet = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.95, 2.5, 2.2)), deskTopMat);
        cabinet.position.set(-5.75, 1.25, -0.4);
        env.add(cabinet);
      }

      // Slanted Ceiling Truss & Green-Lit Skylight Panes
      const roofSlope = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.38, 13.8), wallWoodMat);
      roofSlope.position.set(s * 4.2, 6.2, -0.2);
      roofSlope.rotation.z = s * -0.35;
      env.add(roofSlope);
    }

    const skylight = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 12.6), skylightGlassMat);
    skylight.rotation.x = Math.PI / 2;
    skylight.position.set(0, 6.65, -0.2);
    env.add(skylight);

    for (let bz = -4.2; bz <= 4.2; bz += 2.8) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.42, 0.46), deskTopMat);
      beam.position.set(0, 5.75, bz);
      env.add(beam);
    }

    // Rear Office Wall Framing + Breakable Picture Window (`pinstripeWindowGlass`)!
    for (const s of [-1, 1] as const) {
      const rearCol = new THREE.Mesh(new THREE.BoxGeometry(3.2, 7.2, 1.1), wallWoodMat);
      rearCol.position.set(s * 5.6, 3.4, -5.6);
      env.add(rearCol);
    }
    const rearSill = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.1, 1.1), wallWoodMat);
    rearSill.position.set(0, 0.55, -5.6);
    const rearHeader = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.8, 1.1), wallWoodMat);
    rearHeader.position.set(0, 6.1, -5.6);
    env.add(rearSill, rearHeader);

    const glassGroup = new THREE.Group();
    glassGroup.name = 'pinstripeWindowGlass';
    const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 4.3), windowGlassMat);
    glassPane.position.set(0, 3.15, -5.55);
    const muntinV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.3, 0.16), deskTopMat);
    muntinV.position.set(0, 3.15, -5.5);
    glassGroup.add(glassPane, muntinV);
    env.add(glassGroup);

    // Exterior Glowing Neon-Green Toxic Reactor Vat behind the Office Window!
    const vatPool = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), acidPoolMat);
    vatPool.rotation.x = -Math.PI / 2;
    vatPool.position.set(0, -1.2, -10.8);
    env.add(vatPool);

    const reactorBackdrop = new THREE.Mesh(new THREE.BoxGeometry(24, 12, 1.2), brickWallMat);
    reactorBackdrop.position.set(0, 4.2, -14.8);
    env.add(reactorBackdrop);

    const reactorCol = new THREE.Mesh(createTaperedPrism(1.45, 1.25, 9.2, 12), reactorCoreMat);
    reactorCol.position.set(0, 3.2, -10.8);
    reactorCol.name = 'labFlask';
    env.add(reactorCol);

    const reactorHub = new THREE.Mesh(toFacetedTriangles(new THREE.CylinderGeometry(2.1, 2.1, 1.8, 10)), pipeGreenMat);
    reactorHub.rotation.x = Math.PI / 2;
    reactorHub.position.set(0, 3.4, -10.2);
    env.add(reactorHub);

    for (let p = 0; p < 6; p++) {
      const pa = (p / 6) * Math.PI * 2 + 0.35;
      const pipe = new THREE.Mesh(createTaperedPrism(0.38, 0.38, 7.6, 8), pipeGreenMat);
      pipe.position.set(Math.cos(pa) * 3.8, 3.4 + Math.sin(pa) * 2.8, -10.6);
      pipe.rotation.z = pa + Math.PI / 2;
      env.add(pipe);
    }

    return env;
  }

  // CH 5 FINAL BOSS: 3D AIRSHIP BLIMP OVER DETAILED BURNING CORTEX CASTLE!
  const hullMat = createPs1Material({ color: 0x32254a, roughness: 0.6, metalness: 0.35 });
  const hullGoldMat = createPs1Material({ color: 0xd4961a, roughness: 0.45, metalness: 0.4 });
  const steelMat = createPs1Material({ color: 0x626c78, roughness: 0.4, metalness: 0.5 });
  const castleMat = createPs1Material({ color: 0x2c1b3d, roughness: 0.9 });
  const windowLitMat = createPs1Material({ color: 0xffe46b, emissive: 0xffaa00, emissiveIntensity: 1.1 });
  const flameMat = createPs1Material({
    color: 0xffaa1a,
    emissive: 0xff4400,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // Actual 3D Airship Blimp Hull, Gondola Belly, Twin Outrigger Rotor Engines & Tail Fins!
  const hullBelly = new THREE.Mesh(createTaperedPrism(4.5, 9.6, 4.2, 8), hullMat);
  hullBelly.position.set(0, -3.1, 4.4);
  hullBelly.scale.set(1.25, 1, 0.72);
  env.add(hullBelly);

  // Curved Blimp Bow Prow & Tail Fin Assembly
  const blimpNose = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(3.4, 6.2, 8)), hullMat);
  blimpNose.rotation.x = -Math.PI / 2;
  blimpNose.position.set(0, -1.6, -2.5);
  env.add(blimpNose);

  const blimpTrim = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.45, 10.2), hullGoldMat);
  blimpTrim.position.set(0, -0.08, 4.4);
  env.add(blimpTrim);

  // Side Guard Railings + Twin Spinning Outboard Airship Propeller Engines (`blimpRotorL`, `blimpRotorR`)
  for (const s of [-1, 1] as const) {
    const gunwale = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(1.1, 1.4, 10.8)), hullMat);
    gunwale.position.set(s * 10.4, 0.35, 4.4);
    env.add(gunwale);

    const railPostA = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.45, 1.3, 0.45)), hullGoldMat);
    railPostA.position.set(s * 10.4, 1.35, 0.5);
    const railPostB = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.45, 1.3, 0.45)), hullGoldMat);
    railPostB.position.set(s * 10.4, 1.35, 8.2);
    const topRail = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.28, 0.22, 8.4)), hullGoldMat);
    topRail.position.set(s * 10.4, 1.85, 4.4);
    env.add(railPostA, railPostB, topRail);

    // Twin Outrigger Propeller Engines!
    const strut = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.9), steelMat);
    strut.position.set(s * 11.4, -0.4, 4.2);
    const pod = new THREE.Mesh(createTaperedPrism(0.75, 0.85, 2.8, 8), hullMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(s * 12.6, -0.35, 4.2);
    const exhaust = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(0.55, 1.8, 5)), flameMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(s * 12.6, -0.35, 6.4);
    exhaust.name = 'castleFlame';
    env.add(strut, pod, exhaust);

    const rotor = new THREE.Group();
    rotor.name = s < 0 ? 'blimpRotorL' : 'blimpRotorR';
    rotor.position.set(s * 12.6, -0.35, 2.65);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.6, 0.12), hullGoldMat);
      blade.rotation.z = (b / 4) * Math.PI * 2;
      rotor.add(blade);
    }
    env.add(rotor);

    // Huge Side Tail Fins behind deck
    const tailFin = new THREE.Mesh(toFacetedTriangles(new THREE.BoxGeometry(0.5, 4.8, 3.6)), hullGoldMat);
    tailFin.position.set(s * 7.8, 1.8, 10.4);
    tailFin.rotation.z = s * -0.35;
    env.add(tailFin);
  }

  // Detailed Towering Burning Cortex Castle in Fiery Sunset Sky!
  const castleKeep = new THREE.Mesh(new THREE.BoxGeometry(13, 15, 5), castleMat);
  castleKeep.position.set(0, 1.5, -24);
  env.add(castleKeep);

  for (const wx of [-3.4, 0, 3.4]) {
    for (const wy of [2.5, 5.5]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 0.4), windowLitMat);
      win.position.set(wx, wy, -21.3);
      env.add(win);
    }
  }

  const towerSpecs = [
    { x: -7.5, y: 4.5, h: 17, r: 2.3 },
    { x: 0, y: 8.6, h: 23, r: 3.0 },
    { x: 7.5, y: 4.0, h: 16, r: 2.2 },
    { x: -3.8, y: 6.0, h: 16, r: 1.7 },
    { x: 3.8, y: 5.5, h: 16, r: 1.7 },
  ];
  for (const tw of towerSpecs) {
    const tower = new THREE.Mesh(createTaperedPrism(tw.r * 1.15, tw.r * 0.85, tw.h, 6), castleMat);
    tower.position.set(tw.x, tw.y, -23.5);
    env.add(tower);

    const roof = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(tw.r * 1.12, 3.8, 6)), hullMat);
    roof.position.set(tw.x, tw.y + tw.h / 2 + 1.8, -23.5);
    env.add(roof);

    const fire = new THREE.Mesh(toFacetedTriangles(new THREE.ConeGeometry(tw.r * 1.05, 5.8, 5)), flameMat);
    fire.position.set(tw.x, tw.y + tw.h / 2 + 4.4, -23.0);
    fire.name = 'castleFlame';
    env.add(fire);
  }

  return env;
}

// Unused helper kept available if custom raw triangle strips needed
export { buildPolygonMesh };
