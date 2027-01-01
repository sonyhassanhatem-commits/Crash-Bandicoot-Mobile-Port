import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { applyCrashGlbPose } from '../game/crashGlb';
import { computeCrashGlbPose } from '../game/crashRigMath';
import {
  createSafeWebGLRenderer,
  detectSoftwareWebGL,
  disposeWebGLRenderer,
} from '../game/engine';
import {
  createBandicootModel,
  createBossModel,
  setBandicootExpression,
} from '../game/models';
import {
  applyCanvasPs1Dither,
  buildCurvedPlaqueBoard,
  plaqueArchYAt,
  plaqueCurveZAt,
} from '../game/ps1Plaque3d';
import { patchPs1Shader } from '../game/ps1Shader';
import {
  buildCrashLetterShape,
  createPs1PointerMesh,
  createPs1WordGroup,
} from '../game/ps1Text3d';
import { getActivePerfProfile } from '../game/mobileProfile';
import { computeGameOverSlamState } from '../game/rules';

interface Ps1GameOverScreenProps {
  fadeInActive?: boolean;
  onYes: () => void;
  onNo: () => void;
}

interface AnimatedLetterSlot {
  group: THREE.Group;
  baseX: number;
  baseY: number;
  baseZ: number;
  baseRotX: number;
  baseRotY: number;
  baseRotZ: number;
  baseScaleX: number;
  baseScaleY: number;
  phaseOffset: number;
}

/** Procedural PS1 dithered carved teal Aztec temple wall with glowing turquoise idol eyes. */
function createTempleIdolWallTexture(): THREE.CanvasTexture {
  const tileW = 128;
  const tileH = 128;
  const cols = 4;
  const rows = 2;
  const canvas = document.createElement('canvas');
  canvas.width = tileW * cols;
  canvas.height = tileH * rows;
  const ctx = canvas.getContext('2d')!;

  const drawPlainBlock = (ox: number, oy: number) => {
    const g = ctx.createLinearGradient(ox, oy, ox + tileW, oy + tileH);
    g.addColorStop(0, '#1e697d');
    g.addColorStop(0.55, '#124a5c');
    g.addColorStop(1, '#082732');
    ctx.fillStyle = g;
    ctx.fillRect(ox, oy, tileW, tileH);

    ctx.strokeStyle = '#05171e';
    ctx.lineWidth = 4;
    ctx.strokeRect(ox + 2, oy + 2, tileW - 4, tileH - 4);

    ctx.strokeStyle = '#2d8294';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox + 9, oy + 9, tileW - 18, tileH - 18);

    ctx.strokeStyle = 'rgba(4, 18, 24, 0.58)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox + 28, oy + 40);
    ctx.lineTo(ox + 52, oy + 36);
    ctx.lineTo(ox + 64, oy + 58);
    ctx.stroke();

    ctx.fillStyle = 'rgba(34, 118, 92, 0.32)';
    ctx.fillRect(ox + 16, oy + 106, 28, 6);
    ctx.fillRect(ox + 84, oy + 14, 22, 5);
  };

  const drawIdolBlock = (ox: number, oy: number) => {
    drawPlainBlock(ox, oy);

    ctx.fillStyle = '#0a2d3a';
    ctx.fillRect(ox + 14, oy + 14, tileW - 28, tileH - 28);
    ctx.strokeStyle = '#338c9e';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox + 14, oy + 14, tileW - 28, tileH - 28);

    ctx.fillStyle = '#216e80';
    ctx.fillRect(ox + 24, oy + 20, tileW - 48, 16);
    ctx.fillStyle = '#0a2c38';
    ctx.fillRect(ox + 34, oy + 24, 12, 8);
    ctx.fillRect(ox + 58, oy + 24, 12, 8);
    ctx.fillRect(ox + 82, oy + 24, 12, 8);

    ctx.fillStyle = '#18596b';
    ctx.fillRect(ox + 24, oy + 40, tileW - 48, 44);
    ctx.strokeStyle = '#061920';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox + 24, oy + 40, tileW - 48, 44);

    for (const ex of [ox + 44, ox + 84]) {
      ctx.fillStyle = '#061e26';
      ctx.fillRect(ex - 14, oy + 46, 28, 22);
      const glow = ctx.createRadialGradient(ex, oy + 57, 2, ex, oy + 57, 15);
      glow.addColorStop(0, '#99ffe8');
      glow.addColorStop(0.5, '#2fe8bd');
      glow.addColorStop(1, 'rgba(18, 110, 98, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(ex, oy + 57, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7fffe0';
      ctx.fillRect(ex - 5, oy + 52, 10, 10);
      ctx.fillStyle = '#06332e';
      ctx.fillRect(ex - 2, oy + 55, 4, 4);
    }

    ctx.fillStyle = '#2b7c8e';
    ctx.fillRect(ox + 58, oy + 48, 12, 26);

    ctx.fillStyle = '#061a22';
    ctx.fillRect(ox + 30, oy + 86, tileW - 60, 22);
    ctx.fillStyle = '#297789';
    for (let tx = 0; tx < 4; tx++) {
      ctx.fillRect(ox + 35 + tx * 15, oy + 88, 10, 8);
      ctx.fillRect(ox + 40 + tx * 13, oy + 98, 9, 8);
    }
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ox = c * tileW;
      const oy = r * tileH;
      if ((c + r) % 2 === 1) {
        drawIdolBlock(ox, oy);
      } else {
        drawPlainBlock(ox, oy);
      }
    }
  }

  applyCanvasPs1Dither(ctx, canvas.width, canvas.height, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4.2, 3.3);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}

interface GraffitiLetterSpec {
  ch: string;
  x: number;
  yOff: number;
  zOff: number;
  rotZ: number;
  scaleX: number;
  scaleY: number;
}

/**
 * Builds chunky, cramped, overlapping PS1 graffiti 3D lettering matching
 * image_13372535.png & TitleLogo3d's electric-yellow bevels and olive-gold undersides.
 */
function buildGraffitiWord(
  specs: readonly GraffitiLetterSpec[],
  opts: {
    baseY: number;
    baseZ: number;
    depth: number;
    archMult: number;
    rowPhaseBase: number;
    frontMat: THREE.Material;
    sideMat: THREE.Material;
    shadowMat: THREE.Material;
    disposables: Array<{ dispose: () => void }>;
    slotsOut: AnimatedLetterSlot[];
  },
): THREE.Group {
  const row = new THREE.Group();

  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const shape = buildCrashLetterShape(spec.ch);
    if (!shape) continue;
    const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: opts.depth,
      bevelEnabled: true,
      bevelThickness: 0.052,
      bevelSize: 0.04,
      bevelSegments: 1,
      curveSegments: 3,
    });
    extrudeGeo.translate(0, 0, -0.14);
    const shadowGeo = new THREE.ShapeGeometry(shape, 3);
    opts.disposables.push(extrudeGeo, shadowGeo);

    const baseX = spec.x;
    const baseY = opts.baseY + plaqueArchYAt(spec.x) * opts.archMult + spec.yOff;
    const baseZ = opts.baseZ + plaqueCurveZAt(spec.x) + spec.zOff;
    const baseRotX = -0.14;
    const baseRotY = -spec.x * 0.075;
    const baseRotZ = spec.rotZ;
    const baseScaleX = spec.scaleX;
    const baseScaleY = spec.scaleY;

    const letterGroup = new THREE.Group();
    letterGroup.position.set(baseX, baseY, baseZ);
    letterGroup.rotation.set(baseRotX, baseRotY, baseRotZ);
    letterGroup.scale.set(baseScaleX, baseScaleY, 1);

    const mesh = new THREE.Mesh(extrudeGeo, [opts.frontMat, opts.sideMat]);
    const shadowMesh = new THREE.Mesh(shadowGeo, opts.shadowMat);
    shadowMesh.position.set(0.04, -0.14, -0.16);
    shadowMesh.scale.set(1.06, 1.06, 1);
    letterGroup.add(mesh, shadowMesh);
    row.add(letterGroup);

    opts.slotsOut.push({
      group: letterGroup,
      baseX,
      baseY,
      baseZ,
      baseRotX,
      baseRotY,
      baseRotZ,
      baseScaleX,
      baseScaleY,
      phaseOffset: opts.rowPhaseBase + i * 0.85,
    });
  }
  return row;
}

export const Ps1GameOverScreen: React.FC<Ps1GameOverScreenProps> = ({
  fadeInActive = false,
  onYes,
  onNo,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const initialFadeInRef = useRef<boolean>(fadeInActive);
  const selectedRef = useRef<'yes' | 'no'>('yes');
  const [selected, setSelected] = useState<'yes' | 'no'>('yes');
  const [exiting, setExiting] = useState(false);
  const [glUnavailable, setGlUnavailable] = useState(false);
  const [yesRect, setYesRect] = useState<{ x: number; y: number }>({ x: 64, y: 58 });
  const [noRect, setNoRect] = useState<{ x: number; y: number }>({ x: 64, y: 67 });
  const exitTimerRef = useRef<number | null>(null);

  selectedRef.current = selected;

  const confirmChoice = (choice: 'yes' | 'no') => {
    if (exiting) return;
    setSelected(choice);
    selectedRef.current = choice;
    setExiting(true);
    exitTimerRef.current = window.setTimeout(() => {
      if (choice === 'yes') {
        onYes();
      } else {
        onNo();
      }
    }, 360);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (exiting) return;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        setSelected('yes');
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        setSelected('no');
      } else if (
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'KeyA' ||
        e.code === 'KeyD'
      ) {
        e.preventDefault();
        setSelected((prev) => (prev === 'yes' ? 'no' : 'yes'));
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        confirmChoice(selectedRef.current);
      } else if (e.code === 'Escape') {
        e.preventDefault();
        confirmChoice('no');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const perfProfile = getActivePerfProfile();
    const isSoftwareGl = detectSoftwareWebGL();
    const maybeRenderer = createSafeWebGLRenderer({
      antialias: false,
      alpha: false,
      powerPreference: perfProfile.tier === 'low' ? 'default' : 'high-performance',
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
    renderer.setClearColor(0x061c24, 1);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = false;

    const getRenderDims = () => {
      const cw = Math.max(container.clientWidth, 320);
      const ch = Math.max(container.clientHeight, 200);
      const ps1W =
        perfProfile.tier === 'low'
          ? 368
          : isSoftwareGl || perfProfile.tier === 'balanced'
            ? 426
            : 560;
      const ps1H = Math.max(180, Math.round(ps1W * (ch / cw)));
      return { cw, ch, ps1W, ps1H };
    };

    const getCameraZForAspect = (aspect: number) => {
      if (aspect >= 1.38) return 11.4;
      const halfFovTan = Math.tan(THREE.MathUtils.degToRad(35 * 0.5));
      return Math.max(11.4, Math.min(27.5, 4.4 / (Math.max(0.42, aspect) * halfFovTan)));
    };

    const initialDims = getRenderDims();
    const initialAspect = initialDims.cw / initialDims.ch;
    renderer.setSize(initialDims.ps1W, initialDims.ps1H, false);
    renderer.domElement.className = 'w-full h-full block pointer-events-none';
    renderer.domElement.style.imageRendering = 'pixelated';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x07222b, 0.022);

    // Underside-up TitleLogo3d camera angle so gold extruded undersides glow cleanly like image_a4bd6276.png
    const camera = new THREE.PerspectiveCamera(35, initialAspect, 0.1, 80);
    const camBasePos = new THREE.Vector3(0.28, -0.62, getCameraZForAspect(initialAspect));
    const camBaseLook = new THREE.Vector3(0, -0.18, 0);
    camera.position.copy(camBasePos);
    camera.lookAt(camBaseLook);

    // Exact TitleLogo3d lighting balance so olive-gold undersides and mahogany wood pop identically
    const keyLight = new THREE.DirectionalLight(0xfff0c8, 2.38);
    keyLight.position.set(0.5, 4.8, 6.4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffb560, 1.48);
    rimLight.position.set(-4.2, -3.4, 4.2);
    scene.add(rimLight);

    const hemiLight = new THREE.HemisphereLight(0xa4b8e8, 0x1e0602, 0.78);
    scene.add(hemiLight);

    const plaqueSpot = new THREE.SpotLight(0xffa43c, 5.2, 22, Math.PI * 0.36, 0.65, 1.35);
    plaqueSpot.position.set(0, 2.0, 7.6);
    plaqueSpot.target.position.set(0, 0.92, 0);
    scene.add(plaqueSpot);
    scene.add(plaqueSpot.target);

    const chaseFill = new THREE.DirectionalLight(0xfff2dc, 1.2);
    chaseFill.position.set(2.4, -1.2, 6.2);
    scene.add(chaseFill);

    const disposables: Array<{ dispose: () => void }> = [];

    // 1. Carved teal Aztec temple idol stone wall backdrop surrounding the plaque & menu
    const wallTex = createTempleIdolWallTexture();
    const wallGeo = new THREE.PlaneGeometry(34, 24);
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: wallTex,
      roughness: 0.92,
      metalness: 0.0,
      flatShading: true,
    });
    patchPs1Shader(wallMat);
    const wallMesh = new THREE.Mesh(wallGeo, wallMat);
    wallMesh.position.set(0, -0.35, -2.4);
    scene.add(wallMesh);
    disposables.push(wallTex, wallGeo, wallMat);

    // Subtle stone ledge at the bottom for the one-shot 3D Crash & Cortex chase sprint (clear below menu)
    const ledgeGeo = new THREE.BoxGeometry(30, 0.44, 2.6);
    const ledgeMat = new THREE.MeshStandardMaterial({
      color: 0x0b313d,
      roughness: 0.95,
      metalness: 0.0,
      flatShading: true,
    });
    patchPs1Shader(ledgeMat);
    const ledgeMesh = new THREE.Mesh(ledgeGeo, ledgeMat);
    ledgeMesh.position.set(0, -3.28, 1.75);
    scene.add(ledgeMesh);
    disposables.push(ledgeGeo, ledgeMat);

    // 2. Upright TitleLogo3d curved mahogany signboard plaque matching image_a4bd6276.png
    const plaquePivot = new THREE.Group();
    plaquePivot.position.set(0, 0.94, 0);
    plaquePivot.scale.setScalar(1.0);
    scene.add(plaquePivot);

    const plaqueBoard = buildCurvedPlaqueBoard(disposables);
    plaquePivot.add(plaqueBoard);

    // 3. Exact TitleLogo3d materials & arched dual-row layout ("GAME" on top arch, "OVER" centered below)
    const goldFrontMat = new THREE.MeshStandardMaterial({
      color: 0xffef00,
      emissive: 0xd9b800,
      emissiveIntensity: 0.66,
      roughness: 0.44,
      metalness: 0.05,
      flatShading: true,
      toneMapped: false,
    });
    const goldSideMat = new THREE.MeshStandardMaterial({
      color: 0x6c5202,
      emissive: 0x1c1400,
      emissiveIntensity: 0.34,
      roughness: 0.66,
      metalness: 0.18,
      flatShading: true,
    });
    const letterShadowMat = new THREE.MeshBasicMaterial({
      color: 0x050100,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    patchPs1Shader(goldFrontMat);
    patchPs1Shader(goldSideMat);
    disposables.push(goldFrontMat, goldSideMat, letterShadowMat);

    const letterSlots: AnimatedLetterSlot[] = [];
    const lettersGroup = new THREE.Group();
    // Chunky crammed PS1 graffiti layout matching image_13372535.png: wide tightly-kissing letters overlapping in Z
    const gameRow = buildGraffitiWord(
      [
        { ch: 'G', x: -1.62, yOff: -0.02, zOff: 0.04, rotZ: 0.14, scaleX: 1.24, scaleY: 1.38 },
        { ch: 'A', x: -0.56, yOff: 0.04, zOff: -0.02, rotZ: 0.05, scaleX: 1.2, scaleY: 1.34 },
        { ch: 'M', x: 0.54, yOff: -0.01, zOff: 0.05, rotZ: -0.05, scaleX: 1.22, scaleY: 1.36 },
        { ch: 'E', x: 1.54, yOff: 0.04, zOff: 0.0, rotZ: -0.14, scaleX: 1.2, scaleY: 1.34 },
      ],
      {
        baseY: 0.56,
        baseZ: 0.5,
        depth: 0.44,
        archMult: 0.92,
        rowPhaseBase: 0,
        frontMat: goldFrontMat,
        sideMat: goldSideMat,
        shadowMat: letterShadowMat,
        disposables,
        slotsOut: letterSlots,
      },
    );
    const overRow = buildGraffitiWord(
      [
        { ch: 'O', x: -1.36, yOff: -0.02, zOff: 0.04, rotZ: 0.13, scaleX: 1.12, scaleY: 1.24 },
        { ch: 'V', x: -0.44, yOff: 0.03, zOff: -0.02, rotZ: 0.03, scaleX: 1.1, scaleY: 1.22 },
        { ch: 'E', x: 0.42, yOff: -0.02, zOff: 0.05, rotZ: -0.05, scaleX: 1.1, scaleY: 1.22 },
        { ch: 'R', x: 1.28, yOff: 0.02, zOff: 0.0, rotZ: -0.13, scaleX: 1.12, scaleY: 1.24 },
      ],
      {
        baseY: -0.48,
        baseZ: 0.3,
        depth: 0.36,
        archMult: 0.88,
        rowPhaseBase: Math.PI * 0.6,
        frontMat: goldFrontMat,
        sideMat: goldSideMat,
        shadowMat: letterShadowMat,
        disposables,
        slotsOut: letterSlots,
      },
    );
    lettersGroup.add(gameRow, overRow);
    lettersGroup.visible = false;
    plaquePivot.add(lettersGroup);

    // 4. Dramatic 3D golden star/spark burst triggered when GAME OVER slams into the plaque
    const sparkGeo = new THREE.OctahedronGeometry(0.18, 0);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xffe44d,
      transparent: true,
      opacity: 0.95,
    });
    disposables.push(sparkGeo, sparkMat);
    interface SparkSlot {
      mesh: THREE.Mesh;
      vx: number;
      vy: number;
      vz: number;
      life: number;
      maxLife: number;
    }
    const sparks: SparkSlot[] = [];
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(sparkGeo, sparkMat);
      m.visible = false;
      scene.add(m);
      sparks.push({ mesh: m, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.85 });
    }
    const triggerImpactSparks = () => {
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        const ang = (i / sparks.length) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
        const spd = 4.2 + Math.random() * 6.2;
        s.mesh.position.set(Math.cos(ang) * 1.8, 0.94 + Math.sin(ang) * 0.75, 0.65);
        s.vx = Math.cos(ang) * spd;
        s.vy = Math.sin(ang) * spd * 0.76 + 1.4;
        s.vz = 1.6 + Math.random() * 2.8;
        s.maxLife = 0.6 + Math.random() * 0.45;
        s.life = s.maxLife;
        s.mesh.visible = true;
      }
    };

    // 5. Compact 3D CONTINUE? ▶ YES / NO menu positioned directly below the plaque matching reference image
    const menuGroup = new THREE.Group();
    menuGroup.position.set(0, -1.28, 0.45);
    scene.add(menuGroup);

    const continueWord = createPs1WordGroup('CONTINUE?', {
      letterScale: 0.46,
      letterDepth: 0.26,
      faceColor: 0xff6214,
      sideColor: 0x5c1000,
      emissiveColor: 0x801a00,
      emissiveIntensity: 0.35,
      align: 'center',
    });
    continueWord.group.position.set(-1.32, 0.04, 0);
    menuGroup.add(continueWord.group);

    const yesWord = createPs1WordGroup('YES', {
      letterScale: 0.48,
      letterDepth: 0.28,
      faceColor: 0xff7014,
      sideColor: 0x5c1000,
      emissiveColor: 0x992600,
      emissiveIntensity: 0.42,
      align: 'left',
    });
    yesWord.group.position.set(1.32, 0.3, 0);
    menuGroup.add(yesWord.group);

    const noWord = createPs1WordGroup('NO', {
      letterScale: 0.48,
      letterDepth: 0.28,
      faceColor: 0xff6214,
      sideColor: 0x5c1000,
      emissiveColor: 0x6b1400,
      emissiveIntensity: 0.28,
      align: 'left',
    });
    noWord.group.position.set(1.32, -0.32, 0);
    menuGroup.add(noWord.group);

    const pointer = createPs1PointerMesh();
    pointer.mesh.scale.setScalar(0.66);
    pointer.mesh.position.set(0.9, 0.3, 0.16);
    menuGroup.add(pointer.mesh);

    const disposeWord = (built: ReturnType<typeof createPs1WordGroup>) => {
      built.group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
      built.frontMat.dispose();
      built.sideMat.dispose();
    };
    disposables.push(
      { dispose: () => disposeWord(continueWord) },
      { dispose: () => disposeWord(yesWord) },
      { dispose: () => disposeWord(noWord) },
      {
        dispose: () => {
          pointer.mesh.geometry.dispose();
          pointer.frontMat.dispose();
          pointer.sideMat.dispose();
        },
      },
    );

    // 6. ACTUAL 3D Crash Bandicoot & Dr. Neo Cortex models sprinting once along the foreground runway below the menu
    const crashRig = createBandicootModel();
    setBandicootExpression(crashRig, 'scared');
    crashRig.root.scale.setScalar(0.66);
    crashRig.root.rotation.set(0.1, Math.PI * 0.5, 0);
    crashRig.root.position.set(-10, -3.4, 1.82);
    crashRig.root.visible = false;
    scene.add(crashRig.root);

    const cortexModel = createBossModel('volt');
    const cortexHover = cortexModel.getObjectByName('cortexHover');
    if (cortexHover) cortexHover.visible = false;
    const cortexBody = cortexModel.getObjectByName('cortexBody');
    const cortexArmL = cortexModel.getObjectByName('cortexArmL');
    const cortexArmR = cortexModel.getObjectByName('cortexArmR');
    const cortexHead = cortexModel.getObjectByName('cortexHead');
    const cortexLegMeshes: THREE.Object3D[] = [];
    if (cortexBody) {
      for (const child of cortexBody.children) {
        if (child !== cortexBody.children[cortexBody.children.length - 1]) {
          cortexLegMeshes.push(child);
        }
      }
    }
    const cortexHolder = new THREE.Group();
    cortexModel.position.set(0, -0.92, 0);
    cortexHolder.add(cortexModel);
    cortexHolder.scale.setScalar(0.58);
    cortexHolder.rotation.set(0.14, Math.PI * 0.5, 0);
    cortexHolder.position.set(-12.2, -3.4, 1.72);
    cortexHolder.visible = false;
    scene.add(cortexHolder);

    // Project 3D YES/NO positions to % viewport coords for exact clickable hit areas
    const projVec = new THREE.Vector3();
    const updateHitTargets = () => {
      scene.updateMatrixWorld(true);
      projVec.set(1.72, 0.3, 0).applyMatrix4(menuGroup.matrixWorld).project(camera);
      setYesRect({
        x: (projVec.x * 0.5 + 0.5) * 100,
        y: (-projVec.y * 0.5 + 0.5) * 100,
      });
      projVec.set(1.66, -0.32, 0).applyMatrix4(menuGroup.matrixWorld).project(camera);
      setNoRect({
        x: (projVec.x * 0.5 + 0.5) * 100,
        y: (-projVec.y * 0.5 + 0.5) * 100,
      });
    };
    updateHitTargets();

    const handleResize = () => {
      if (!container) return;
      const d = getRenderDims();
      const aspect = d.cw / d.ch;
      camera.aspect = aspect;
      camBasePos.z = getCameraZForAspect(aspect);
      camera.position.copy(camBasePos);
      camera.lookAt(camBaseLook);
      camera.updateProjectionMatrix();
      renderer.setSize(d.ps1W, d.ps1H, false);
      updateHitTargets();
    };
    window.addEventListener('resize', handleResize);

    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    const startMs = performance.now();
    let prevElapsed = 0;
    let pointerY = 0.36;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      disposed = true;
      setGlUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    function scheduleNextFrame(cb: () => void) {
      if (disposed) return;
      if (isSoftwareGl) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (gl && typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (status === gl.UNSIGNALED) {
              timeoutId = window.setTimeout(poll, 4);
            } else {
              if (sync) gl.deleteSync(sync);
              rafId = window.requestAnimationFrame(cb);
            }
          };
          timeoutId = window.setTimeout(poll, 4);
          return;
        }
      }
      rafId = window.requestAnimationFrame(cb);
    }

    function tick() {
      if (disposed) return;
      if (typeof document !== 'undefined' && document.hidden) {
        timeoutId = window.setTimeout(() => scheduleNextFrame(tick), 250);
        return;
      }
      const elapsed = (performance.now() - startMs) / 1000;
      const dt = Math.min(0.05, Math.max(0.001, elapsed - prevElapsed));
      const state = computeGameOverSlamState(elapsed, prevElapsed, {
        fadeInActive: initialFadeInRef.current,
      });
      prevElapsed = elapsed;

      // Calm, weighty TitleLogo3d-matched idle float + dramatic opening slam recoil
      plaquePivot.position.set(
        0,
        0.96 + Math.sin(elapsed * 1.45) * 0.025,
        state.plaqueRecoilZ,
      );
      plaquePivot.rotation.set(
        -0.04 + Math.cos(elapsed * 1.45) * 0.035 + state.plaqueRecoilRotX,
        0.08 + Math.sin(elapsed * 1.25) * 0.085,
        Math.sin(elapsed * 1.05) * 0.015,
      );

      // Dramatic slam-in squash-and-stretch that settles into a gentle PS1 idle flex
      lettersGroup.visible = state.lettersVisible;
      if (state.lettersVisible) {
        lettersGroup.position.set(0, state.lettersY, state.lettersZ);
        lettersGroup.scale.set(
          state.lettersScaleX,
          state.lettersScaleY,
          state.lettersScaleZ,
        );
        lettersGroup.rotation.set(state.lettersRotX, 0, state.lettersRotZ);

        // Subtle row counter-rock after settling
        gameRow.rotation.z = Math.sin(elapsed * 2.4) * 0.01;
        overRow.rotation.z = -Math.sin(elapsed * 2.4) * 0.01;

        for (const slot of letterSlots) {
          const wave = Math.sin(elapsed * 2.9 + slot.phaseOffset);
          const stretch = Math.cos(elapsed * 2.5 + slot.phaseOffset * 0.8);
          slot.group.position.set(
            slot.baseX,
            slot.baseY + wave * 0.014,
            slot.baseZ + Math.max(0, wave) * 0.022,
          );
          slot.group.rotation.set(
            slot.baseRotX + stretch * 0.022,
            slot.baseRotY,
            slot.baseRotZ + wave * 0.024,
          );
          slot.group.scale.set(
            slot.baseScaleX * (1 - stretch * 0.026),
            slot.baseScaleY * (1 + stretch * 0.028),
            1,
          );
        }
      }

      if (state.justImpacted) {
        triggerImpactSparks();
      }

      // Camera shake on impact
      camera.position.set(
        camBasePos.x + state.camShakeX,
        camBasePos.y + state.camShakeY,
        camBasePos.z,
      );
      camera.lookAt(camBaseLook);

      // Animate 3D sparks
      for (const s of sparks) {
        if (s.life <= 0) continue;
        s.life -= dt;
        if (s.life <= 0) {
          s.mesh.visible = false;
          continue;
        }
        s.vy -= 10.5 * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.position.z += s.vz * dt;
        s.mesh.rotation.x += 9 * dt;
        s.mesh.rotation.y += 11 * dt;
        const sc = Math.max(0.05, s.life / s.maxLife);
        s.mesh.scale.setScalar(sc);
      }

      // Animate 3D CONTINUE? / YES / NO selection highlight & spinning green triangle pointer
      const isYes = selectedRef.current === 'yes';
      const targetPtrY = isYes ? 0.3 : -0.32;
      pointerY += (targetPtrY - pointerY) * Math.min(1, dt * 16);
      pointer.mesh.position.set(0.9 + Math.sin(elapsed * 7.5) * 0.05, pointerY, 0.16);
      pointer.mesh.rotation.x = elapsed * 2.6;

      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 9.0);
      yesWord.frontMat.color.setHex(isYes ? 0xffe026 : 0xff6214);
      yesWord.frontMat.emissiveIntensity = isYes ? 0.48 + pulse * 0.32 : 0.18;
      yesWord.group.scale.setScalar(isYes ? 1.07 + pulse * 0.025 : 0.96);

      noWord.frontMat.color.setHex(!isYes ? 0xffe026 : 0xff6214);
      noWord.frontMat.emissiveIntensity = !isYes ? 0.48 + pulse * 0.32 : 0.18;
      noWord.group.scale.setScalar(!isYes ? 1.07 + pulse * 0.025 : 0.96);

      // ONE-SHOT 3D Crash fleeing Dr. Neo Cortex cameo sprint (~4.6s traverse, plays once!)
      crashRig.root.visible = state.chaseActive;
      cortexHolder.visible = state.chaseActive;
      if (state.chaseActive) {
        const spanX = -6.8 + state.chaseProgress * 13.6;
        const runCycle = elapsed * 14.5;

        // Crash sprinting wildly ahead in 3D
        crashRig.root.position.set(
          spanX + 0.95,
          -3.03 + Math.abs(Math.sin(runCycle)) * 0.12,
          1.82,
        );
        crashRig.root.rotation.set(0.1, Math.PI * 0.5, 0);
        if (crashRig.glbRig) {
          applyCrashGlbPose(
            crashRig.glbRig,
            computeCrashGlbPose({
              state: 'scared_run',
              time: elapsed,
              walkPhase: runCycle,
              swingFactor: 1.0,
              expr: 'scared',
            }),
            dt,
            24,
          );
        } else {
          crashRig.leftLeg.rotation.x = Math.sin(runCycle) * 1.15;
          crashRig.rightLeg.rotation.x = -Math.sin(runCycle) * 1.15;
          crashRig.leftArm.rotation.x = -Math.sin(runCycle) * 1.0;
          crashRig.rightArm.rotation.x = Math.sin(runCycle) * 1.0;
        }

        // Dr. Neo Cortex furiously chasing close behind on foot with waving raygun!
        const cCycle = elapsed * 15.6;
        cortexHolder.position.set(
          spanX - 0.9,
          -3.03 + Math.abs(Math.sin(cCycle)) * 0.1,
          1.72,
        );
        cortexHolder.rotation.set(0.14, Math.PI * 0.5, 0);
        if (cortexArmL) cortexArmL.rotation.x = -0.85 + Math.sin(cCycle) * 0.9;
        if (cortexArmR) cortexArmR.rotation.x = -1.35 - Math.sin(cCycle * 0.8) * 0.48;
        if (cortexHead) cortexHead.rotation.z = Math.sin(cCycle * 0.5) * 0.15;
        for (let li = 0; li < cortexLegMeshes.length; li++) {
          cortexLegMeshes[li].rotation.x = Math.sin(cCycle + li * Math.PI) * 0.92;
        }
      }

      renderer.render(scene, camera);
      scheduleNextFrame(tick);
    }

    renderer.render(scene, camera);
    scheduleNextFrame(tick);

    return () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (timeoutId) window.clearTimeout(timeoutId);
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
      if (crashRig.glbRig) crashRig.glbRig.disposed = true;
      for (const item of disposables) item.dispose();
      disposeWebGLRenderer(renderer);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-label="Game Over"
      data-testid="ps1-gameover-screen"
      className="fixed inset-0 z-20 overflow-hidden bg-[#061c24]"
    >
      {/* Full-screen real 3D PS1 Game Over stage */}
      <div
        ref={mountRef}
        data-testid="ps1-gameover-title"
        className={`w-full h-full ${glUnavailable ? 'hidden' : 'block'}`}
      />

      {/* Transparent accessible hit-targets projected onto the 3D YES & NO meshes */}
      {!glUnavailable && (
        <nav aria-label="Continue Menu" data-testid="gameover-continue-menu">
          <button
            type="button"
            aria-label="Yes"
            data-selected={selected === 'yes' ? 'true' : 'false'}
            onMouseEnter={() => !exiting && setSelected('yes')}
            onClick={() => confirmChoice('yes')}
            style={{
              left: `${yesRect.x}%`,
              top: `${yesRect.y}%`,
              height: `${Math.max(2.2, Math.min(8.5, Math.abs(noRect.y - yesRect.y) * 0.88))}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="fixed z-30 w-[18%] min-w-[78px] max-w-[152px] min-h-[20px] max-h-[52px] bg-transparent cursor-pointer focus:outline-none"
          >
            <span className="sr-only">Yes</span>
          </button>

          <button
            type="button"
            aria-label="No"
            data-selected={selected === 'no' ? 'true' : 'false'}
            onMouseEnter={() => !exiting && setSelected('no')}
            onClick={() => confirmChoice('no')}
            style={{
              left: `${noRect.x}%`,
              top: `${noRect.y}%`,
              height: `${Math.max(2.2, Math.min(8.5, Math.abs(noRect.y - yesRect.y) * 0.88))}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="fixed z-30 w-[16%] min-w-[72px] max-w-[136px] min-h-[20px] max-h-[52px] bg-transparent cursor-pointer focus:outline-none"
          >
            <span className="sr-only">No</span>
          </button>
        </nav>
      )}

      {/* Safety fallback only if WebGL fails */}
      {glUnavailable && (
        <div className="w-full h-full flex flex-col items-center justify-center gap-6">
          <div className="ps1-plank-panel px-8 py-6 text-center">
            <div className="font-display text-5xl text-[#ffef00] ps1-outline">GAME OVER</div>
          </div>
          <div className="flex items-center gap-8">
            <span className="font-display text-3xl text-[#ff6a14] ps1-outline">CONTINUE?</span>
            <button
              type="button"
              aria-label="Yes"
              data-selected={selected === 'yes' ? 'true' : 'false'}
              onClick={() => confirmChoice('yes')}
              className="font-display text-3xl text-[#ffef00] ps1-outline cursor-pointer"
            >
              {selected === 'yes' ? '▶ YES' : 'YES'}
            </button>
            <button
              type="button"
              aria-label="No"
              data-selected={selected === 'no' ? 'true' : 'false'}
              onClick={() => confirmChoice('no')}
              className="font-display text-3xl text-[#ffef00] ps1-outline cursor-pointer"
            >
              {selected === 'no' ? '▶ NO' : 'NO'}
            </button>
          </div>
        </div>
      )}

      {/* Smooth exit fade-out to black when confirming YES or NO */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-50 bg-black pointer-events-none transition-opacity duration-300 ${
          exiting ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};
