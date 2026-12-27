export type Vec3Tuple = [number, number, number];

export interface CrashBonePose {
  // Spine & torso (character space: +X left, +Y up, +Z forward)
  hips: Vec3Tuple;
  waist: Vec3Tuple;
  midSpine: Vec3Tuple;
  chest: Vec3Tuple;
  neck: Vec3Tuple;
  head: Vec3Tuple;
  // Facial / secondary head bones
  browL: Vec3Tuple;
  browR: Vec3Tuple;
  earL: Vec3Tuple;
  earR: Vec3Tuple;
  jaw: Vec3Tuple;
  snout: Vec3Tuple;
  noseTip: Vec3Tuple;
  // Arms (shoulder -> upperArm -> forearm -> hand)
  shoulderL: Vec3Tuple;
  upperArmL: Vec3Tuple;
  forearmL: Vec3Tuple;
  handL: Vec3Tuple;
  shoulderR: Vec3Tuple;
  upperArmR: Vec3Tuple;
  forearmR: Vec3Tuple;
  handR: Vec3Tuple;
  // Legs (thigh -> shin -> foot -> toe)
  thighL: Vec3Tuple;
  shinL: Vec3Tuple;
  footL: Vec3Tuple;
  toeL: Vec3Tuple;
  thighR: Vec3Tuple;
  shinR: Vec3Tuple;
  footR: Vec3Tuple;
  toeR: Vec3Tuple;
  // Subtle chest bounce
  chestBounce: number;
  // Root character height offset inside bodyGroup
  pelvisOffsetY: number;
  // Root character scale override (optional)
  bodyScale: Vec3Tuple;
}

export type CrashAnimState =
  | 'title'
  | 'breathe'
  | 'tap_look'
  | 'wumpa_toss'
  | 'stretch_shuffle'
  | 'walk'
  | 'scared_run'
  | 'jump'
  | 'fall'
  | 'flip'
  | 'spin'
  | 'victory'
  | 'death_pit_coyote'
  | 'death_pit_fall'
  | 'death_shock'
  | 'death_dizzy'
  | 'death_acid_hop'
  | 'death_acid_melt'
  | 'death_burn_run'
  | 'death_explosion_air'
  | 'death_angel_stagger'
  | 'death_angel_float'
  | 'death_splat_air'
  | 'death_splat_flat'
  | 'death_drown'
  | 'death_eaten'
  | 'cutscene_strapped_nervous'
  | 'cutscene_chair_sit'
  | 'cutscene_window_burst'
  | 'cutscene_uhoh_hang'
  | 'cutscene_plummet'
  | 'map_head_cover'
  | 'map_faint';

export type CrashExprKind = 'grin' | 'scared' | 'shock' | 'spin';

export interface CutsceneEffects {
  flashOpacity: number;
  flashColor: string;
  vignetteOpacity: number;
  letterbox: number;
  lightningPulse: number;
  cameraShake: number;
  speedLinesOpacity: number;
  glitchIntensity: number;
  fadeToBlack: number;
}

export interface CrashPoseInput {
  state: CrashAnimState;
  time: number;
  walkPhase?: number;
  swingFactor?: number;
  velY?: number;
  flipProgress?: number;
  idleTimer?: number;
  expr?: CrashExprKind;
  meltProgress?: number;
  armFlail?: number;
}

const ZERO: Vec3Tuple = [0, 0, 0];

export function createNeutralCrashBonePose(): CrashBonePose {
  return {
    hips: [0, 0, 0],
    waist: [0, 0, 0],
    midSpine: [0, 0, 0],
    chest: [0, 0, 0],
    neck: [0, 0, 0],
    head: [0, 0, 0],
    browL: [0, 0, 0],
    browR: [0, 0, 0],
    earL: [0, 0, 0],
    earR: [0, 0, 0],
    jaw: [0, 0, 0],
    snout: [0, 0, 0],
    noseTip: [0, 0, 0],
    shoulderL: [0, 0, 0],
    upperArmL: [0, 0, 0],
    forearmL: [0, 0, 0],
    handL: [0, 0, 0],
    shoulderR: [0, 0, 0],
    upperArmR: [0, 0, 0],
    forearmR: [0, 0, 0],
    handR: [0, 0, 0],
    thighL: [0, 0, 0],
    shinL: [0, 0, 0],
    footL: [0, 0, 0],
    toeL: [0, 0, 0],
    thighR: [0, 0, 0],
    shinR: [0, 0, 0],
    footR: [0, 0, 0],
    toeR: [0, 0, 0],
    chestBounce: 0,
    pelvisOffsetY: 0,
    bodyScale: [1, 1, 1],
  };
}

/**
 * Character-space Euler angle delta convention (relative to GLB rest pose):
 *   +X = character LEFT, +Y = UP, +Z = FORWARD
 *   - For upward bones (spine/neck/head): +rx leans FORWARD, +ry turns LEFT, +rz tilts RIGHT.
 *   - For hanging bones (arms/legs): -rx swings FORWARD, +rx swings BACK.
 *     Left arm (+X): +rz raises OUT/UP to left. Right arm (-X): -rz raises OUT/UP to right.
 *     Knees (shin): +rx bends backwards. Elbows (forearm): -rx bends forwards.
 */
export function computeCrashGlbPose(input: CrashPoseInput): CrashBonePose {
  const p = createNeutralCrashBonePose();
  const t = input.time;
  const phase = input.walkPhase ?? 0;
  const sf = Math.max(0, Math.min(1, input.swingFactor ?? 0));
  const expr = input.expr ?? 'grin';

  switch (input.state) {
    case 'title': {
      const br = Math.sin(t * 2.8);
      const look = Math.sin(t * 1.45);
      p.hips = [0, -0.14 + Math.sin(t * 1.1) * 0.04, Math.sin(t * 1.5) * 0.03];
      p.waist = [0.02 + br * 0.03, 0.06, -Math.sin(t * 1.5) * 0.02];
      p.chest = [0.03 + br * 0.04, 0.08, 0];
      p.neck = [0.02, look * 0.14 - 0.06, Math.sin(t * 1.9) * 0.04];
      p.head = [br * 0.04, look * 0.22 - 0.12, Math.sin(t * 2.1) * 0.06];
      p.earL = [Math.sin(t * 3.1) * 0.06, 0, Math.sin(t * 2.4) * 0.05];
      p.earR = [Math.sin(t * 3.1 + 0.5) * 0.06, 0, -Math.sin(t * 2.4) * 0.05];
      p.snout = [br * 0.03, 0, 0];
      p.noseTip = [Math.sin(t * 4.5) * 0.04, 0, 0];
      p.jaw = [0.04 + Math.abs(Math.sin(t * 1.7)) * 0.05, 0, 0];
      // Relaxed confident hero stance with slight bent elbows
      p.upperArmL = [-0.08, 0.08, 0.14 + br * 0.06];
      p.forearmL = [-0.42 + br * 0.05, 0, 0.04];
      p.handL = [-0.1, 0, -0.08];
      p.upperArmR = [-0.18, -0.1, -0.16 - br * 0.06];
      p.forearmR = [-0.52 - br * 0.05, 0, -0.05];
      p.handR = [-0.08, 0, 0.08];
      // Grounded wide stance
      p.thighL = [-0.06, 0.08, 0.06];
      p.shinL = [0.08, 0, 0];
      p.footL = [-0.02, 0, -0.04];
      p.thighR = [0.04, -0.08, -0.06];
      p.shinR = [0.06, 0, 0];
      p.footR = [-0.04, 0, 0.04];
      p.chestBounce = br * 0.04;
      p.pelvisOffsetY = br * 0.025;
      break;
    }

    case 'breathe': {
      const br = Math.sin(t * 3.1);
      const look = Math.sin(t * 1.35);
      p.hips = [0, look * 0.05, Math.sin(t * 1.55) * 0.02];
      p.waist = [0.03 + br * 0.03, 0, 0];
      p.chest = [0.04 + br * 0.05, -look * 0.05, 0];
      p.neck = [br * 0.03, look * 0.08, 0];
      p.head = [br * 0.04, look * 0.16, Math.sin(t * 1.7) * 0.04];
      p.earL = [Math.sin(t * 3.1 - 0.5) * 0.08, 0, Math.sin(t * 2.2) * 0.04];
      p.earR = [Math.sin(t * 3.1 - 0.2) * 0.08, 0, -Math.sin(t * 2.2) * 0.04];
      p.noseTip = [Math.sin(t * 5.2) * 0.03, 0, 0];
      p.jaw = [Math.max(0, br) * 0.05, 0, 0];
      // Ready-to-go loose arms with curved elbows
      p.upperArmL = [-0.08, 0, 0.08 + br * 0.06];
      p.forearmL = [-0.42 + br * 0.04, 0, 0.04];
      p.handL = [-0.14, 0, -0.05];
      p.upperArmR = [-0.08, 0, -0.08 - br * 0.06];
      p.forearmR = [-0.42 + br * 0.04, 0, -0.04];
      p.handR = [-0.14, 0, 0.05];
      p.thighL = [-0.04, 0.04, 0.04];
      p.shinL = [0.06, 0, 0];
      p.thighR = [-0.04, -0.04, -0.04];
      p.shinR = [0.06, 0, 0];
      p.chestBounce = br * 0.05;
      p.pelvisOffsetY = br * 0.025;
      break;
    }

    case 'tap_look': {
      const tap = Math.abs(Math.sin(t * 11.2));
      const look = Math.sin(t * 2.1);
      p.hips = [0.04, -0.08 + look * 0.06, -0.08];
      p.waist = [0.05, -0.04, 0.06];
      p.chest = [0.04, 0.08, 0.04];
      p.head = [-0.06, look * 0.36, Math.sin(t * 3.8) * 0.08];
      p.earL = [Math.sin(t * 6.5) * 0.1, 0, 0.08];
      p.earR = [-Math.sin(t * 6.5) * 0.1, 0, -0.08];
      p.jaw = [0.02, 0, 0];
      // Hands cocked on hips!
      p.shoulderL = [0, 0.12, 0.08];
      p.upperArmL = [0.18, 0.15, 0.56];
      p.forearmL = [-1.05, -0.25, -0.55];
      p.handL = [0.22, 0, 0];
      p.shoulderR = [0, -0.12, -0.08];
      p.upperArmR = [0.18, -0.15, -0.56];
      p.forearmR = [-1.05, 0.25, 0.55];
      p.handR = [0.22, 0, 0];
      // Impatient right foot tap!
      p.thighL = [-0.05, 0, 0.06];
      p.shinL = [0.07, 0, 0];
      p.thighR = [-0.22 - tap * 0.14, -0.12, -0.08];
      p.shinR = [0.24 + tap * 0.18, 0, 0];
      p.footR = [-0.22 + tap * 0.42, 0, 0];
      p.toeR = [tap * 0.32, 0, 0];
      p.pelvisOffsetY = tap * 0.02;
      break;
    }

    case 'wumpa_toss': {
      const idleT = input.idleTimer ?? t;
      const tossU = (((idleT - 2.4) * 1.15) % 1 + 1) % 1;
      const arc = Math.sin(tossU * Math.PI);
      p.hips = [0.02, -0.1, -0.04];
      p.chest = [-0.05 - arc * 0.06, -0.12, 0.03];
      p.head = [-0.14 - arc * 0.26, -0.22, 0.06];
      p.earL = [-arc * 0.15, 0, 0.06];
      p.earR = [-arc * 0.15, 0, -0.06];
      p.jaw = [0.08 + arc * 0.08, 0, 0];
      p.snout = [-arc * 0.08, 0, 0];
      // Left hand casual hip counterbalance
      p.upperArmL = [0.1, 0, 0.32];
      p.forearmL = [-0.62, 0, -0.18];
      // Right arm tosses Wumpa upward!
      p.upperArmR = [-0.68 - arc * 0.58, -0.12, -0.18];
      p.forearmR = [-0.95 + arc * 0.38, 0, -0.08];
      p.handR = [-0.25 - arc * 0.3, 0, 0];
      p.thighL = [-0.06, 0.08, 0.05];
      p.shinL = [0.1, 0, 0];
      p.thighR = [0.06, -0.08, -0.06];
      p.shinR = [0.08, 0, 0];
      p.pelvisOffsetY = Math.sin(t * 4.2) * 0.025;
      break;
    }

    case 'stretch_shuffle': {
      const hop = Math.max(0, Math.sin(t * 9.5));
      const sw = Math.sin(t * 9.5);
      p.hips = [-0.04, sw * 0.16, sw * 0.08];
      p.waist = [-0.08, -sw * 0.12, -sw * 0.06];
      p.chest = [-0.12, -sw * 0.14, 0];
      p.head = [-0.1, Math.sin(t * 5.8) * 0.22, Math.sin(t * 8.8) * 0.12];
      p.earL = [hop * 0.22, 0, 0.12];
      p.earR = [hop * 0.22, 0, -0.12];
      p.jaw = [0.1, 0, 0];
      // Big energetic arms-high stretch!
      p.upperArmL = [-0.2, 0, 1.85 + Math.sin(t * 8) * 0.22];
      p.forearmL = [-0.3, 0, 0.12];
      p.upperArmR = [-0.2, 0, -1.85 - Math.sin(t * 8) * 0.22];
      p.forearmR = [-0.3, 0, -0.12];
      p.thighL = [sw * 0.34, 0, 0.06];
      p.shinL = [Math.max(0, -sw * 0.55) + 0.12, 0, 0];
      p.thighR = [-sw * 0.34, 0, -0.06];
      p.shinR = [Math.max(0, sw * 0.55) + 0.12, 0, 0];
      p.pelvisOffsetY = hop * 0.14;
      break;
    }

    case 'walk': {
      // Energetic classic Crash Bandicoot sprint cycle with real knee bends, elbow pumps, hip twist & ear bounce!
      const s = Math.sin(phase);
      const c = Math.cos(phase);
      const stride = s * sf * 0.92;
      const bounce = Math.abs(c) * sf;

      p.hips = [0.06 * sf, s * sf * 0.22, -c * sf * 0.08];
      p.waist = [0.08 * sf, -s * sf * 0.16, c * sf * 0.05];
      p.midSpine = [0.06 * sf, -s * sf * 0.14, 0];
      p.chest = [0.12 * sf, -s * sf * 0.18, 0];
      p.neck = [-0.08 * sf, s * sf * 0.08, 0];
      p.head = [-0.14 * sf + Math.sin(phase * 2) * sf * 0.07, s * sf * 0.12, c * sf * 0.04];

      // Secondary ear & snout jiggle lagging behind vertical stride bounce
      const earLag = Math.sin(phase * 2 - 0.8) * sf;
      p.earL = [0.16 * sf + earLag * 0.22, 0, -0.08 * sf + Math.abs(s) * 0.06];
      p.earR = [0.16 * sf + earLag * 0.22, 0, 0.08 * sf - Math.abs(s) * 0.06];
      p.snout = [earLag * 0.06, 0, 0];
      p.jaw = [0.06 * sf + bounce * 0.05, 0, 0];

      // Pumping bent-elbow arms opposing legs!
      const armPumpL = s * sf * 1.05; // + = back when left leg swings forward (-stride)
      const armPumpR = -s * sf * 1.05;
      p.shoulderL = [0, -s * sf * 0.18, 0];
      p.upperArmL = [armPumpL, -0.1 * sf, 0.14 + Math.abs(s) * 0.12];
      p.forearmL = [-0.82 * sf - Math.max(0, -armPumpL) * 0.48, 0, 0.08];
      p.handL = [-0.16 * sf, 0, -0.08];

      p.shoulderR = [0, s * sf * 0.18, 0];
      p.upperArmR = [armPumpR, 0.1 * sf, -0.14 - Math.abs(s) * 0.12];
      p.forearmR = [-0.82 * sf - Math.max(0, -armPumpR) * 0.48, 0, -0.08];
      p.handR = [-0.16 * sf, 0, 0.08];

      // Dynamic legs with proper knee flexion (shin +rx) and toe push-off!
      const liftL = Math.max(0, -c) * sf; // lifting forward/through
      const liftR = Math.max(0, c) * sf;
      p.thighL = [-stride - 0.14 * sf, 0, 0.04];
      p.shinL = [0.12 + liftL * 0.92 + Math.max(0, s) * 0.42 * sf, 0, 0];
      p.footL = [stride * 0.28 - liftL * 0.35, 0, 0];
      p.toeL = [Math.max(0, s) * 0.48 * sf, 0, 0];

      p.thighR = [stride - 0.14 * sf, 0, -0.04];
      p.shinR = [0.12 + liftR * 0.92 + Math.max(0, -s) * 0.42 * sf, 0, 0];
      p.footR = [-stride * 0.28 - liftR * 0.35, 0, 0];
      p.toeR = [Math.max(0, -s) * 0.48 * sf, 0, 0];

      p.chestBounce = bounce * 0.06;
      p.pelvisOffsetY = bounce * 0.085;
      break;
    }

    case 'scared_run': {
      // Iconic terrified Crash flee run: hunched shoulders, elbows tucked tight by chest, frantic stride!
      const sp = phase * 1.25;
      const s = Math.sin(sp);
      const c = Math.cos(sp);
      const stride = s * sf * 1.05;
      const bounce = Math.abs(c) * sf;

      p.hips = [0.14 * sf, s * sf * 0.28, -c * sf * 0.1];
      p.waist = [0.16 * sf, -s * sf * 0.18, 0];
      p.chest = [0.22 * sf, -s * sf * 0.2, 0];
      p.neck = [-0.18 * sf, 0, 0];
      p.head = [-0.22 * sf + Math.sin(sp * 2) * 0.1, Math.sin(sp * 0.5) * 0.16, c * 0.08];
      p.earL = [0.35 + Math.sin(sp * 2) * 0.18, 0, -0.18];
      p.earR = [0.35 + Math.sin(sp * 2) * 0.18, 0, 0.18];
      p.jaw = [0.14, 0, 0];

      // Frantic tucked forearms clutching up near chest!
      p.shoulderL = [0.08, 0.16, 0.12];
      p.upperArmL = [-0.88 + s * 0.28, -0.18, 0.24];
      p.forearmL = [-1.25 + s * 0.18, -0.25, -0.2];
      p.shoulderR = [0.08, -0.16, -0.12];
      p.upperArmR = [-0.88 - s * 0.28, 0.18, -0.24];
      p.forearmR = [-1.25 - s * 0.18, 0.25, 0.2];

      p.thighL = [-stride - 0.18 * sf, 0, 0.08];
      p.shinL = [0.16 + Math.max(0, -c) * 1.1 * sf, 0, 0];
      p.thighR = [stride - 0.18 * sf, 0, -0.08];
      p.shinR = [0.16 + Math.max(0, c) * 1.1 * sf, 0, 0];

      p.pelvisOffsetY = bounce * 0.11;
      break;
    }

    case 'jump': {
      // Dynamic ascending superhero-bandicoot leap: chest proud, arms flung wide/up, staggered bent knees!
      const vy = Math.max(0, Math.min(1, (input.velY ?? 6) / 11));
      const wobble = Math.sin(t * 14) * 0.06;
      p.hips = [-0.14 * vy, -0.12, 0.04];
      p.chest = [-0.18 * vy, 0.08, 0];
      p.head = [-0.12 * vy, 0, 0];
      p.earL = [0.32 * vy + wobble, 0, 0.12];
      p.earR = [0.32 * vy - wobble, 0, -0.12];
      p.jaw = [0.14, 0, 0];

      p.upperArmL = [-0.45 - 0.35 * vy, 0.05, 0.95 + 0.35 * vy];
      p.forearmL = [-0.62, 0, 0.18];
      p.upperArmR = [-0.35 - 0.25 * vy, -0.05, -1.05 - 0.3 * vy];
      p.forearmR = [-0.72, 0, -0.18];

      // Iconic asymmetric Crash jump legs (front knee tucked high, back leg extended!)
      p.thighL = [-0.88 * vy - 0.28, 0.08, 0.06];
      p.shinL = [0.85 * vy + 0.32, 0, 0];
      p.footL = [0.35, 0, 0];
      p.toeL = [0.22, 0, 0];

      p.thighR = [0.38 * vy + 0.08, -0.08, -0.08];
      p.shinR = [0.28 + 0.22 * vy, 0, 0];
      p.footR = [0.42, 0, 0];
      p.toeR = [0.28, 0, 0];
      break;
    }

    case 'fall': {
      // Mid-air windmilling falling descent!
      const flail = Math.sin(t * 16);
      p.hips = [0.08, flail * 0.06, flail * 0.05];
      p.chest = [0.12, 0, 0];
      p.head = [-0.22, flail * 0.08, 0];
      p.earL = [-0.42 - flail * 0.15, 0, 0.2];
      p.earR = [-0.42 + flail * 0.15, 0, -0.2];
      p.jaw = [0.2, 0, 0];

      p.upperArmL = [-0.25 + flail * 0.32, 0, 1.48 + flail * 0.28];
      p.forearmL = [-0.38, 0, 0.15];
      p.upperArmR = [-0.25 - flail * 0.32, 0, -1.48 + flail * 0.28];
      p.forearmR = [-0.38, 0, -0.15];

      p.thighL = [-0.24 + flail * 0.18, 0, 0.12];
      p.shinL = [0.48, 0, 0];
      p.thighR = [0.22 - flail * 0.18, 0, -0.12];
      p.shinR = [0.38, 0, 0];
      break;
    }

    case 'flip': {
      // Compact tucked front-flip cannonball pose (bodyGroup rotates X separately!)
      const tuck = Math.sin(Math.max(0, Math.min(1, input.flipProgress ?? 0.5)) * Math.PI);
      p.hips = [0.38 * tuck, 0, 0];
      p.waist = [0.32 * tuck, 0, 0];
      p.chest = [0.28 * tuck, 0, 0];
      p.head = [0.42 * tuck, 0, 0];
      p.earL = [0.45 * tuck, 0, -0.18];
      p.earR = [0.45 * tuck, 0, 0.18];
      p.upperArmL = [-0.95 * tuck, 0.2, 0.32];
      p.forearmL = [-1.05 * tuck, 0, -0.25];
      p.upperArmR = [-0.95 * tuck, -0.2, -0.32];
      p.forearmR = [-1.05 * tuck, 0, 0.25];
      p.thighL = [-1.35 * tuck, 0, 0.08];
      p.shinL = [1.45 * tuck, 0, 0];
      p.thighR = [-1.35 * tuck, 0, -0.08];
      p.shinR = [1.45 * tuck, 0, 0];
      break;
    }

    case 'spin': {
      // Classic Crash tornado spin: straight horizontal arms flaring out, stiff wide-leg stance, fierce grimace!
      p.hips = [0, 0, 0];
      p.chest = [0.06, 0, 0];
      p.head = [-0.04, 0, 0];
      p.earL = [0.2, 0, 0.38];
      p.earR = [0.2, 0, -0.38];
      p.jaw = [0.05, 0, 0];
      p.upperArmL = [0, -0.1, 1.08];
      p.forearmL = [0, -0.2, 0.05];
      p.handL = [0, 0, 0.1];
      p.upperArmR = [0, 0.1, -1.08];
      p.forearmR = [0, 0.2, -0.05];
      p.handR = [0, 0, -0.1];
      p.thighL = [0, 0, 0.2];
      p.shinL = [0.06, 0, 0];
      p.thighR = [0, 0, -0.2];
      p.shinR = [0.06, 0, 0];
      p.bodyScale = [1.06, 0.94, 1.06];
      break;
    }

    case 'victory': {
      // Joyful level-clear celebration! Arms sky-high waving, exuberant bounce!
      const w = Math.sin(t * 14);
      const sway = Math.sin(t * 6);
      p.hips = [-0.06, sway * 0.22, sway * 0.08];
      p.chest = [-0.12, -sway * 0.14, 0];
      p.head = [-0.18, sway * 0.18, Math.sin(t * 10) * 0.08];
      p.earL = [-0.18, 0, 0.22 + w * 0.08];
      p.earR = [-0.18, 0, -0.22 - w * 0.08];
      p.jaw = [0.16, 0, 0];
      p.upperArmL = [-0.15, 0, 2.05 + w * 0.18];
      p.forearmL = [-0.22, 0, 0.12];
      p.upperArmR = [-0.15, 0, -2.05 - w * 0.18];
      p.forearmR = [-0.22, 0, -0.12];
      const kick = Math.sin(t * 12);
      p.thighL = [-kick * 0.42, 0, 0.1];
      p.shinL = [Math.max(0, kick * 0.55) + 0.18, 0, 0];
      p.thighR = [kick * 0.42, 0, -0.1];
      p.shinR = [Math.max(0, -kick * 0.55) + 0.18, 0, 0];
      break;
    }

    case 'death_pit_coyote': {
      const wave = Math.sin(t * 22);
      p.chest = [-0.08, 0, 0];
      p.head = [0.12, Math.sin(t * 14) * 0.25, 0];
      p.earL = [-0.35, 0, 0.25];
      p.earR = [-0.35, 0, -0.25];
      p.jaw = [0.24, 0, 0];
      p.upperArmL = [0, 0, 1.55 + wave * 0.35];
      p.forearmL = [-0.35, 0, 0.2];
      p.upperArmR = [0, 0, -1.55 - wave * 0.35];
      p.forearmR = [-0.35, 0, -0.2];
      p.thighL = [-0.12, 0, 0.14];
      p.shinL = [0.25, 0, 0];
      p.thighR = [-0.12, 0, -0.14];
      p.shinR = [0.25, 0, 0];
      break;
    }

    case 'death_pit_fall':
    case 'death_burn_run':
    case 'death_acid_hop':
    case 'death_explosion_air':
    case 'death_splat_air':
    case 'death_eaten': {
      const fl = Math.sin(t * 26);
      const kick = Math.sin(t * 24);
      p.hips = [0, 0, Math.sin(t * 16) * 0.12];
      p.chest = [-0.12, 0, 0];
      p.head = [-0.2, Math.sin(t * 18) * 0.22, 0];
      p.earL = [-0.48, 0, 0.25];
      p.earR = [-0.48, 0, -0.25];
      p.jaw = [0.28, 0, 0];
      p.upperArmL = [-0.2, 0, 1.72 + fl * 0.45];
      p.forearmL = [-0.3, 0, 0.18];
      p.upperArmR = [-0.2, 0, -1.72 - fl * 0.45];
      p.forearmR = [-0.3, 0, -0.18];
      p.thighL = [-kick * 0.85, 0, 0.1];
      p.shinL = [0.35 + Math.max(0, kick * 0.45), 0, 0];
      p.thighR = [kick * 0.85, 0, -0.1];
      p.shinR = [0.35 + Math.max(0, -kick * 0.45), 0, 0];
      break;
    }

    case 'death_shock': {
      const jit = Math.sin(t * 60);
      p.chest = [-0.1, jit * 0.08, 0];
      p.head = [-0.2, Math.sin(t * 50) * 0.18, jit * 0.1];
      p.earL = [-0.5, 0, 0.42];
      p.earR = [-0.5, 0, -0.42];
      p.jaw = [0.32, 0, 0];
      p.upperArmL = [0, 0, 1.0 + jit * 0.18];
      p.forearmL = [-0.25, 0, 0.12];
      p.upperArmR = [0, 0, -1.0 - jit * 0.18];
      p.forearmR = [-0.25, 0, -0.12];
      p.thighL = [0, 0, 0.28];
      p.shinL = [0.12, 0, 0];
      p.thighR = [0, 0, -0.28];
      p.shinR = [0.12, 0, 0];
      break;
    }

    case 'death_dizzy': {
      const sway = Math.sin(t * 7.5);
      p.hips = [0.06, 0, sway * 0.2];
      p.chest = [0.16, 0, -sway * 0.1];
      p.head = [0.28, Math.sin(t * 6) * 0.35, -sway * 0.3];
      p.earL = [0.42, 0, -0.25];
      p.earR = [0.42, 0, 0.25];
      p.jaw = [0.16, 0, 0];
      p.upperArmL = [-0.32, 0, 0.24];
      p.forearmL = [-0.18, 0, 0];
      p.upperArmR = [-0.32, 0, -0.24];
      p.forearmR = [-0.18, 0, 0];
      p.thighL = [-0.1, 0, 0.08];
      p.shinL = [0.18, 0, 0];
      p.thighR = [-0.1, 0, -0.08];
      p.shinR = [0.18, 0, 0];
      break;
    }

    case 'death_acid_melt': {
      const m = Math.max(0, Math.min(1, input.meltProgress ?? 0.5));
      p.upperArmL = [0, 0, 0.45 + m * 0.72];
      p.upperArmR = [0, 0, -0.45 - m * 0.72];
      p.head = [-0.25, 0, 0];
      p.jaw = [0.24, 0, 0];
      p.bodyScale = [1 + m * 0.35, Math.max(0.05, 1 - m * 0.95), 1 + m * 0.35];
      p.pelvisOffsetY = -m * 0.35;
      break;
    }

    case 'death_angel_stagger': {
      const wobble = Math.sin(t * 11);
      p.hips = [0.12, 0, wobble * 0.2];
      p.head = [0.18, Math.sin(t * 9) * 0.3, -wobble * 0.18];
      // Clutching chest dramatically!
      p.upperArmL = [-0.85, -0.35, 0.15];
      p.forearmL = [-1.15, -0.5, -0.35];
      p.upperArmR = [-0.85, 0.35, -0.15];
      p.forearmR = [-1.15, 0.5, 0.35];
      p.jaw = [0.18, 0, 0];
      break;
    }

    case 'death_angel_float': {
      // Serene harp-strumming angel pose!
      const strum = Math.sin(t * 12) * 0.22;
      p.hips = [-0.08, Math.sin(t * 3.5) * 0.16, 0];
      p.chest = [-0.06, 0, 0];
      p.head = [0.06, 0, 0];
      p.earL = [0.18, 0, -0.05];
      p.earR = [0.18, 0, 0.05];
      p.jaw = [0.06, 0, 0];
      p.upperArmL = [-0.72, -0.25, 0.18 + strum];
      p.forearmL = [-0.88, -0.35, -0.28];
      p.upperArmR = [-0.72, 0.25, -0.18 - strum];
      p.forearmR = [-0.88, 0.35, 0.28];
      p.thighL = [0.22, 0, 0.06];
      p.shinL = [0.32, 0, 0];
      p.footL = [0.28, 0, 0];
      p.thighR = [0.12, 0, -0.06];
      p.shinR = [0.22, 0, 0];
      p.footR = [0.28, 0, 0];
      break;
    }

    case 'death_splat_flat': {
      // Flattened cartoon pancake against camera lens!
      p.upperArmL = [0, 0, 1.15];
      p.upperArmR = [0, 0, -1.15];
      p.thighL = [0, 0, 0.42];
      p.thighR = [0, 0, -0.42];
      p.jaw = [0.25, 0, 0];
      p.bodyScale = [1.14, 1.14, 0.14];
      break;
    }

    case 'death_drown': {
      const af = input.armFlail ?? Math.sin(t * 22);
      const kick = Math.sin(t * 26);
      p.hips = [0.08, Math.sin(t * 8) * 0.2, Math.sin(t * 11) * 0.12];
      p.head = [-0.26 + Math.sin(t * 14) * 0.16, Math.sin(t * 9) * 0.26, 0];
      p.jaw = [0.24, 0, 0];
      p.upperArmL = [-0.35, 0, 1.85 + af * 0.65];
      p.forearmL = [-0.35, 0, 0.1];
      p.upperArmR = [-0.35, 0, -1.85 + af * 0.65];
      p.forearmR = [-0.35, 0, -0.1];
      p.thighL = [-kick * 0.85, 0, 0.08];
      p.shinL = [0.35, 0, 0];
      p.thighR = [kick * 0.85, 0, -0.08];
      p.shinR = [0.35, 0, 0];
      break;
    }

    case 'cutscene_strapped_nervous': {
      // Strapped down on the Evolvo-Ray table: tense chest breathing, darting frightened head turns, straining hands & feet!
      const tremble = Math.sin(t * 26) * 0.025;
      const glance = Math.sin(t * 2.4) * 0.34 + Math.sin(t * 5.7) * 0.08;
      const squirm = Math.sin(t * 3.8);
      p.hips = [0, 0, squirm * 0.04];
      p.waist = [-0.04, squirm * 0.05, 0];
      p.chest = [-0.08 + Math.sin(t * 5.5) * 0.05, -squirm * 0.06, tremble];
      p.neck = [0.16, glance * 0.35, 0];
      p.head = [0.26 + Math.sin(t * 4.2) * 0.06, glance * 0.65, -squirm * 0.08];
      p.earL = [0.22 + tremble * 2, 0, -0.28 + Math.sin(t * 14) * 0.06];
      p.earR = [0.22 + tremble * 2, 0, 0.28 - Math.sin(t * 14) * 0.06];
      p.jaw = [0.12 + Math.abs(squirm) * 0.08, 0, 0];
      p.upperArmL = [-0.08, 0, 0.42 + Math.sin(t * 6) * 0.05];
      p.forearmL = [-0.48 + tremble * 2, 0, -0.15];
      p.upperArmR = [-0.08, 0, -0.42 - Math.sin(t * 6) * 0.05];
      p.forearmR = [-0.48 + tremble * 2, 0, 0.15];
      p.thighL = [-0.08, 0, 0.12];
      p.shinL = [0.18 + Math.max(0, squirm) * 0.12, 0, 0];
      p.thighR = [-0.08, 0, -0.12];
      p.shinR = [0.18 + Math.max(0, -squirm) * 0.12, 0, 0];
      p.chestBounce = Math.sin(t * 5.5) * 0.06;
      break;
    }

    case 'cutscene_chair_sit': {
      // Nervous posture seated in the ascending Vortex chair, clutching armrests & glancing up wildly!
      const jitter = Math.sin(t * 16) * 0.03;
      const look = Math.sin(t * 2.8);
      p.hips = [-0.14, 0, jitter * 0.4];
      p.waist = [0.1, 0, 0];
      p.chest = [0.12 + jitter, look * 0.06, 0];
      p.neck = [-0.16, look * 0.16, 0];
      p.head = [-0.28 + Math.sin(t * 5.4) * 0.07, look * 0.34, Math.sin(t * 3.7) * 0.08];
      p.earL = [0.24 + jitter * 2, 0, -0.22];
      p.earR = [0.24 + jitter * 2, 0, 0.22];
      p.jaw = [0.14 + Math.abs(Math.sin(t * 7)) * 0.08, 0, 0];
      // Hands gripping chair armrests tightly
      p.shoulderL = [0.06, 0.14, 0.08];
      p.upperArmL = [-0.38, -0.1, 0.28];
      p.forearmL = [-0.95, 0.05, -0.08];
      p.upperArmR = [-0.38, 0.1, -0.28];
      p.forearmR = [-0.95, -0.05, 0.08];
      // Seated knees & nervous foot fidget
      p.thighL = [-1.42, 0.06, 0.1];
      p.shinL = [1.42 + Math.sin(t * 14) * 0.08, 0, 0];
      p.footL = [-0.08, 0, 0];
      p.thighR = [-1.42, -0.06, -0.1];
      p.shinR = [1.42 - Math.sin(t * 14) * 0.08, 0, 0];
      p.footR = [-0.08, 0, 0];
      p.pelvisOffsetY = 0.18;
      break;
    }

    case 'cutscene_window_burst': {
      // Explosive burst out through the castle arched window!
      const fl = Math.sin(t * 32);
      p.hips = [0.12, -0.22, 0.14];
      p.waist = [-0.14, 0.12, 0];
      p.chest = [-0.22, 0.15, 0];
      p.head = [-0.26, -0.12, 0.08];
      p.earL = [0.48 + fl * 0.1, 0, -0.22];
      p.earR = [0.48 - fl * 0.1, 0, 0.22];
      p.jaw = [0.3, 0, 0];
      p.upperArmL = [-0.45, 0, 1.55 + fl * 0.35];
      p.forearmL = [-0.28, 0, 0.12];
      p.upperArmR = [-0.45, 0, -1.55 - fl * 0.35];
      p.forearmR = [-0.28, 0, -0.12];
      p.thighL = [-0.95 + fl * 0.45, 0, 0.12];
      p.shinL = [0.95, 0, 0];
      p.thighR = [0.55 - fl * 0.45, 0, -0.12];
      p.shinR = [0.35, 0, 0];
      break;
    }

    case 'cutscene_uhoh_hang': {
      // Iconic Looney-Tunes mid-air coyote hang: arms flung wide, startled deadpan glance at camera!
      const ped = Math.max(0, 1 - (input.idleTimer ?? 0) * 1.4);
      const kick = Math.sin(t * 34) * ped;
      const tremor = Math.sin(t * 28) * 0.015;
      p.hips = [-0.04, 0, tremor];
      p.chest = [-0.08, 0, -tremor];
      p.neck = [0.04, 0, 0];
      p.head = [0.08, Math.sin(t * 6.5) * 0.06, -0.05];
      p.earL = [-0.44, 0, 0.36 + tremor * 3];
      p.earR = [-0.44, 0, -0.36 - tremor * 3];
      p.jaw = [0.24, 0, 0];
      p.upperArmL = [-0.24, 0.1, 1.52 + ped * Math.sin(t * 26) * 0.25];
      p.forearmL = [-0.22, 0, 0.12];
      p.handL = [-0.1, 0, 0.2];
      p.upperArmR = [-0.24, -0.1, -1.52 - ped * Math.sin(t * 26) * 0.25];
      p.forearmR = [-0.22, 0, -0.12];
      p.handR = [-0.1, 0, -0.2];
      p.thighL = [-0.52 + kick * 0.65, 0, 0.14];
      p.shinL = [0.58 + Math.abs(kick) * 0.45, 0, 0];
      p.thighR = [-0.34 - kick * 0.65, 0, -0.14];
      p.shinR = [0.46 + Math.abs(kick) * 0.45, 0, 0];
      break;
    }

    case 'cutscene_plummet': {
      // Dramatic vertical sky-drop: arms & ears streaming straight up overhead!
      const flutter = Math.sin(t * 36);
      p.hips = [0.05, 0, flutter * 0.05];
      p.chest = [-0.12, 0, 0];
      p.head = [-0.36, flutter * 0.08, 0];
      p.earL = [-0.72 + flutter * 0.14, 0, 0.22];
      p.earR = [-0.72 - flutter * 0.14, 0, -0.22];
      p.jaw = [0.34, 0, 0];
      p.upperArmL = [-0.15, 0, 2.55 + flutter * 0.16];
      p.forearmL = [-0.1, 0, 0.08];
      p.upperArmR = [-0.15, 0, -2.55 - flutter * 0.16];
      p.forearmR = [-0.1, 0, -0.08];
      p.thighL = [-0.28 + flutter * 0.24, 0, 0.1];
      p.shinL = [0.32, 0, 0];
      p.thighR = [0.24 - flutter * 0.24, 0, -0.1];
      p.shinR = [0.22, 0, 0];
      p.bodyScale = [0.88, 1.24, 0.88];
      break;
    }

    case 'map_head_cover': {
      // Nervous duck & shield-head pose while idling at Pinstripe Potoroo's stage!
      const tremble = Math.sin(t * 24) * 0.035;
      const peek = Math.sin(t * 2.7) * 0.14;
      const duck = Math.sin(t * 5.2) * 0.04;
      p.hips = [0.18 + duck, peek * 0.4, tremble * 0.6];
      p.waist = [0.24, -peek * 0.25, 0];
      p.chest = [0.28 + duck * 0.8, 0, tremble * 0.5];
      p.neck = [0.22, peek * 0.4, 0];
      p.head = [0.34, peek * 0.85, tremble * 1.4];
      p.earL = [0.58 + tremble * 2, 0, -0.34];
      p.earR = [0.58 - tremble * 2, 0, 0.34];
      p.jaw = [0.14, 0, 0];
      // Both arms raised high & curved tightly over the top of Crash's head!
      p.shoulderL = [-0.22, 0.2, 0.28];
      p.upperArmL = [-1.42 + tremble, -0.28, 1.05];
      p.forearmL = [-1.38, -0.45, -0.58];
      p.handL = [-0.22, 0, -0.2];
      p.shoulderR = [-0.22, -0.2, -0.28];
      p.upperArmR = [-1.42 - tremble, 0.28, -1.05];
      p.forearmR = [-1.38, 0.45, 0.58];
      p.handR = [-0.22, 0, 0.2];
      // Nervous crouched stance
      p.thighL = [-0.52, 0.08, 0.1];
      p.shinL = [0.68, 0, 0];
      p.footL = [-0.14, 0, 0];
      p.thighR = [-0.52, -0.08, -0.1];
      p.shinR = [0.68, 0, 0];
      p.footR = [-0.14, 0, 0];
      p.pelvisOffsetY = -0.18 + duck * 0.4;
      break;
    }

    case 'map_faint': {
      // Limp knocked-out / fainted pose lying flat on the ground after spinning!
      const sigh = Math.sin(t * 2.2) * 0.025;
      p.hips = [0, 0, 0.08];
      p.chest = [-0.06 + sigh, 0, 0];
      p.neck = [-0.12, 0.22, 0.08];
      p.head = [-0.14, 0.35, 0.22];
      p.earL = [-0.32, 0, 0.42];
      p.earR = [-0.24, 0, -0.52];
      p.jaw = [0.24, 0, 0];
      p.upperArmL = [0.18, 0.15, 1.38];
      p.forearmL = [-0.24, 0, 0.12];
      p.upperArmR = [-0.12, -0.1, -1.24];
      p.forearmR = [-0.32, 0, -0.14];
      p.thighL = [0.06, 0.12, 0.18];
      p.shinL = [0.28, 0, 0];
      p.thighR = [-0.08, -0.18, -0.14];
      p.shinR = [0.16, 0, 0];
      p.chestBounce = sigh;
      break;
    }
  }

  // Facial brow & jaw expression overlays matching PS1 Crash emotion system!
  if (expr === 'scared') {
    p.browL = [-0.18, 0, -0.26];
    p.browR = [-0.18, 0, 0.26];
    p.jaw = [Math.max(p.jaw[0], 0.16), 0, 0];
    p.earL = [p.earL[0] + 0.15, p.earL[1], p.earL[2] - 0.12];
    p.earR = [p.earR[0] + 0.15, p.earR[1], p.earR[2] + 0.12];
  } else if (expr === 'shock') {
    p.browL = [-0.28, 0, 0.18];
    p.browR = [-0.28, 0, -0.18];
    p.jaw = [Math.max(p.jaw[0], 0.26), 0, 0];
    p.earL = [p.earL[0] - 0.2, p.earL[1], p.earL[2] + 0.18];
    p.earR = [p.earR[0] - 0.2, p.earR[1], p.earR[2] - 0.18];
  } else if (expr === 'spin') {
    p.browL = [0.22, 0, -0.24];
    p.browR = [0.22, 0, 0.24];
  }

  return p;
}

/**
 * Flood-fills pure/near-white background pixels connected to the image edges to alpha = 0
 * while keeping bright yellow/orange highlights inside the sprite's dark outline opaque.
 */
export function keyWhiteBackgroundAlpha(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  minLuma = 232,
  maxChroma = 28,
): number {
  const total = width * height;
  if (total <= 0 || rgba.length < total * 4) return 0;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isBg = (idx: number): boolean => {
    const o = idx * 4;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const a = rgba[o + 3];
    if (a === 0) return true;
    const max = r > g ? (r > b ? r : b) : (g > b ? g : b);
    const min = r < g ? (r < b ? r : b) : (g < b ? g : b);
    return min >= minLuma && max - min <= maxChroma;
  };

  const push = (idx: number) => {
    if (visited[idx]) return;
    if (!isBg(idx)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < width; x++) {
    push(x);
    push((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    push(y * width);
    push(y * width + (width - 1));
  }

  let cleared = 0;
  while (head < tail) {
    const idx = queue[head++];
    rgba[idx * 4 + 3] = 0;
    cleared++;
    const x = idx % width;
    const y = (idx - x) / width;
    if (x > 0) push(idx - 1);
    if (x + 1 < width) push(idx + 1);
    if (y > 0) push(idx - width);
    if (y + 1 < height) push(idx + width);
  }

  return cleared;
}

/**
 * Computes tight non-transparent pixel bounding box for cropping sprite textures cleanly.
 */
export function computeOpaqueBounds(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  alphaThreshold = 16,
): { x: number; y: number; w: number; h: number } {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = rgba[(y * width + x) * 4 + 3];
      if (a >= alphaThreshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) {
    return { x: 0, y: 0, w: width, h: height };
  }
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

function pulsePeak(t: number, center: number, halfWidth: number): number {
  const d = Math.abs(t - center);
  if (d >= halfWidth) return 0;
  const u = 1 - d / halfWidth;
  return u * u * (3 - 2 * u);
}

/**
 * Pure cinematic post-effect curves for the 45.06s opening cutscene:
 * screen-brightening transition flashes, lightning pulses, camera punch shake,
 * CRT glitch flicker on REJECT slam, speed lines during window smash/plummet,
 * dramatic letterbox bars, vignette & finale fade-to-black.
 */
export function computeCutsceneEffects(t: number): CutsceneEffects {
  let flashOpacity = 0;
  let flashColor = '#ffffff';
  let lightningPulse = 0;
  let cameraShake = 0;
  let speedLinesOpacity = 0;
  let glitchIntensity = 0;
  let vignetteOpacity = 0.38;
  let fadeToBlack = 0;

  // Smooth cinematic letterbox bars easing in from black and holding across the intro
  const lbIn = Math.max(0, Math.min(1, t / 0.55));
  const lbOut = t > 44.35 ? Math.max(0, 1 - (t - 44.35) / 0.7) : 1;
  const letterbox = lbIn * lbOut;

  // Initial opening reveal from black
  if (t < 0.65) {
    fadeToBlack = Math.max(0, 1 - t / 0.65);
  }

  // Shot 1 (0..4.16s): Dramatic storm lightning strikes brightening the sky & tower
  if (t < 4.16) {
    const boltA = pulsePeak(t, 1.05, 0.22);
    const boltB = pulsePeak(t, 1.32, 0.14) * 0.72;
    const boltC = pulsePeak(t, 2.58, 0.24) * 0.92;
    const boltD = pulsePeak(t, 3.68, 0.20) * 0.8;
    lightningPulse = Math.max(boltA, boltB, boltC, boltD);
    if (lightningPulse > 0.02) {
      flashOpacity = Math.max(flashOpacity, lightningPulse * 0.55);
      flashColor = '#c7e3ff';
      cameraShake = Math.max(cameraShake, lightningPulse * 0.38);
    }
    vignetteOpacity = 0.44;
  }

  // Transition flash Shot 1 -> Shot 2 (white-cyan Evolvo lab flash)
  const tr12 = pulsePeak(t, 4.16, 0.38);
  if (tr12 > 0.01) {
    flashOpacity = Math.max(flashOpacity, tr12 * 0.95);
    flashColor = '#d4f6ff';
  }

  // Shot 2 (4.16..16.85s): Charging Evolvo-Ray intensifying -> electrocution surges!
  if (t >= 4.16 && t < 16.85) {
    const st = t - 4.16;
    if (st >= 8.2 && st < 8.8) {
      const surge = pulsePeak(st, 8.72, 0.35);
      flashOpacity = Math.max(flashOpacity, surge * 0.82);
      flashColor = '#7cf0ff';
      cameraShake = Math.max(cameraShake, surge * 0.5);
    }
    if (st >= 8.7) {
      const elecWave = Math.pow(Math.abs(Math.sin(t * 21)), 3);
      const ramp = Math.min(1, (st - 8.7) / 3.8);
      flashOpacity = Math.max(flashOpacity, elecWave * (0.22 + ramp * 0.24));
      flashColor = '#b8f5ff';
      cameraShake = Math.max(cameraShake, 0.24 + elecWave * 0.36);
      vignetteOpacity = 0.52;
    }
  }

  // Transition flash Shot 2 -> Shot 3 (blinding white-cyan overload wipe!)
  const tr23 = pulsePeak(t, 16.85, 0.42);
  if (tr23 > 0.01) {
    flashOpacity = Math.max(flashOpacity, tr23 * 0.98);
    flashColor = '#e6fbff';
  }

  // Shot 3 (16.85..31.80s): Escalating amber Vortex overload rumble!
  if (t >= 16.85 && t < 31.80) {
    const st = t - 16.85;
    if (st >= 8.8) {
      const ov = Math.min(1, (st - 8.8) / 5.4);
      const throb = 0.5 + 0.5 * Math.sin(t * (9 + ov * 10));
      flashOpacity = Math.max(flashOpacity, ov * ov * throb * 0.34);
      flashColor = '#ffbe55';
      cameraShake = Math.max(cameraShake, ov * (0.15 + throb * 0.28));
      vignetteOpacity = 0.42 + ov * 0.14;
    }
  }

  // Transition flash Shot 3 -> Shot 4 (fiery amber-to-white Vortex surge!)
  const tr34 = pulsePeak(t, 31.80, 0.42);
  if (tr34 > 0.01) {
    flashOpacity = Math.max(flashOpacity, tr34 * 0.96);
    flashColor = '#ffe6a3';
  }

  // Shot 4 (31.80..37.10s): REJECT slam crimson shockwave + CRT glitch!
  if (t >= 31.80 && t < 37.10) {
    const st = t - 31.80;
    const rejectHit = pulsePeak(st, 1.18, 0.28);
    if (rejectHit > 0.01) {
      flashOpacity = Math.max(flashOpacity, rejectHit * 0.72);
      flashColor = '#ff2838';
      cameraShake = Math.max(cameraShake, rejectHit * 0.78);
      glitchIntensity = Math.max(glitchIntensity, rejectHit);
    } else if (st >= 1.15) {
      glitchIntensity = 0.08 + Math.abs(Math.sin(t * 28)) * 0.14;
      vignetteOpacity = 0.48;
    }
  }

  // Transition flash Shot 4 -> Shot 5 (bright moonlight burst into glass shatter!)
  const tr45 = pulsePeak(t, 37.10, 0.36);
  if (tr45 > 0.01) {
    flashOpacity = Math.max(flashOpacity, tr45 * 0.92);
    flashColor = '#eef5ff';
  }

  // Shot 5 (37.10..39.75s): Glass shatter flash, shake & vertical plummet speed lines!
  if (t >= 37.10 && t < 39.75) {
    const st = t - 37.10;
    const shatterHit = pulsePeak(st, 0.1, 0.22);
    if (shatterHit > 0.01) {
      flashOpacity = Math.max(flashOpacity, shatterHit * 0.85);
      flashColor = '#ffffff';
      cameraShake = Math.max(cameraShake, shatterHit * 0.92);
    }
    if (st < 0.42) {
      speedLinesOpacity = (1 - st / 0.42) * 0.65;
    } else if (st >= 1.65) {
      speedLinesOpacity = Math.min(1, (st - 1.65) / 0.32) * 0.88;
      cameraShake = Math.max(cameraShake, 0.18);
    }
    vignetteOpacity = 0.34;
  }

  // Transition flash Shot 5 -> Shot 6 (cold dramatic cut!)
  const tr56 = pulsePeak(t, 39.75, 0.32);
  if (tr56 > 0.01) {
    flashOpacity = Math.max(flashOpacity, tr56 * 0.88);
    flashColor = '#fff4dc';
  }

  // Shot 6 (39.75..45.06s): Cold lightning silhouette rim flash + slow moody vignette + fade-to-black
  if (t >= 39.75) {
    const st = t - 39.75;
    const finaleBolt = pulsePeak(st, 1.55, 0.22);
    lightningPulse = Math.max(lightningPulse, finaleBolt);
    if (finaleBolt > 0.01) {
      flashOpacity = Math.max(flashOpacity, finaleBolt * 0.45);
      flashColor = '#cfe4ff';
      cameraShake = Math.max(cameraShake, finaleBolt * 0.26);
    }
    vignetteOpacity = 0.48 + Math.min(0.32, st * 0.07);
    if (st >= 4.05) {
      fadeToBlack = Math.max(fadeToBlack, Math.min(1, (st - 4.05) / 0.95));
    }
  }

  return {
    flashOpacity: Math.max(0, Math.min(1, flashOpacity)),
    flashColor,
    vignetteOpacity: Math.max(0, Math.min(1, vignetteOpacity)),
    letterbox: Math.max(0, Math.min(1, letterbox)),
    lightningPulse: Math.max(0, Math.min(1, lightningPulse)),
    cameraShake: Math.max(0, Math.min(1, cameraShake)),
    speedLinesOpacity: Math.max(0, Math.min(1, speedLinesOpacity)),
    glitchIntensity: Math.max(0, Math.min(1, glitchIntensity)),
    fadeToBlack: Math.max(0, Math.min(1, fadeToBlack)),
  };
}

export function isZeroVec3(v: Vec3Tuple): boolean {
  return v[0] === 0 && v[1] === 0 && v[2] === 0;
}

export function copyBonePoseValues(src: CrashBonePose): CrashBonePose {
  return { ...src, bodyScale: [...src.bodyScale] as Vec3Tuple };
}

export { ZERO };
