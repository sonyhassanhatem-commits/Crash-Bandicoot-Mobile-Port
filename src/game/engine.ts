import * as THREE from 'three';
import { STAGES } from './levels';
import {
  createBandicootModel,
  createBonusTokenModel,
  createBossArenaEnvironment,
  createBossModel,
  createCrateModel,
  createEnemyModel,
  createExtraLifeTokenModel,
  createHazardModel,
  createPropModel,
  createStopwatchModel,
  createTikiMaskModel,
  createVictoryChamberWorld,
  createWumpaFruitModel,
  getPs1BrazierTopTexture,
  setBandicootExpression,
  type BandicootRig,
} from './models';
import { applyCrashGlbPose } from './crashGlb';
import {
  computeCrashGlbPose,
  type CrashAnimState,
  type CrashPoseInput,
  type CutsceneEffects,
} from './crashRigMath';
import {
  pickConnectedGamepad,
  pickMenuDirection,
  pulseGamepadRumble,
  readGamepadSnapshot,
  stepGamepadMenuRepeat,
  type GamepadMenuRepeatState,
} from './gamepad';
import { INTRO_CUTSCENE_DURATION, IntroCutsceneDirector } from './introCutscene';
import { applyPs1Options, createPs1Material } from './ps1Shader';
import { attachCanyonPlatformVisuals, decorateStageWorld } from './ps1EnvDecorator';
import {
  assignTimeTrialCrateBonuses,
  getLiveRelicPace,
  getStopwatchSpawnPosition,
  isTimeTrialEligibleStage,
  isTimeTrialStageType,
  stepTimeTrialClock,
} from './timeTrial';
import {
  CORRIDOR_SECTOR_SIZE,
  computeEnemyContactBounds,
  getCorridorSectorIndex,
  isSectorIndexVisible,
  solveGroundShadow,
} from './ps1Optimization';
import {
  createAdaptiveScalerState,
  getActivePerfProfile,
  getScaledInternalSize,
  stepAdaptiveScaler,
  type PerfProfileConfig,
} from './mobileProfile';
import { setText3dCacheLimit } from './ps1Text3dAtlas';
import {
  applyVariableJumpCut,
  BOUNCE_CRATE_VELOCITY,
  clampDt,
  clampToCorridorZ,
  collectBonusToken,
  FIXED_TIMESTEP_SECONDS,
  stepFixedAccumulator,
  compute3dAimVelocity,
  computeBossPhase,
  computeBonusLossDrainStep,
  computeBurnDeathState,
  computeCameraCutoutHidden,
  computeCondorPose,
  computeCrateSquashStretch,
  computeCrumbleShakeSeconds,
  computeDamageOutcome,
  computeDefaultJumpPose,
  computeDroppedWumpaPlacements,
  computeDrowningDeathState,
  computeEatenDeathState,
  computeFrontFlipTransform,
  computeGodModePitRecoveryY,
  computeGroundFrictionDamping,
  computeInvisibleCheckpointBehindToken,
  computeParabolicThrowVelocity,
  computePathProgressPct,
  computePendulumBladePose,
  computePiranhaLeapPose,
  computePlayerJumpVelocity,
  computePlayerMoveSpeed,
  computeRelicTier,
  computeRidePlatformStep,
  computeRipperRooCycleConfig,
  computeSlicedDeathState,
  computeSpecialEnemyCycle,
  computeSpikeRollerPose,
  computeSpinLaunchVelocity,
  computeStormyPitLimit,
  computeTraumaShake,
  computeVenusFlytrapState,
  computeWumpaCollection,
  countStageCrates,
  didEarnClearGem,
  doesCeilingSpikeHitPlayer,
  doesFireHazardHitPlayer,
  doesPendulumBladeHitPlayer,
  doesPinstripeCoverBlock,
  doesShockCoilHitPlayer,
  doesSpikeRollerHitPlayer,
  evaluateRideObstacleHit,
  findRoadToNowhereRopeSupport,
  getAcidBarrelPose,
  getCreekRiverSurfaceY,
  getDeathSequenceDuration,
  getElectrocutionBeatState,
  getFireHazardState,
  getLabThrowerAnimState,
  getNextKongStep,
  getPinstripeDeskPose,
  getPs1ExplosionPalette,
  getRoadRopeSurfaceY,
  getShockCoilState,
  GRAVITY,
  isEnemyInvulnerableToPlayer,
  isHollowPlankCenterGap,
  isRipperRooCaughtInTnt,
  isSceneryPositionClear,
  isWithinSpinHit,
  JUMP_VELOCITY,
  overlapsXz,
  pickRandomArenaTntSpot,
  PINSTRIPE_COVER_BOXES,
  type BlackoutPhase,
  resolveActiveCameraZone,
  resolveBonusExitOutcome,
  resolveCrashExpression,
  resolveCrashIdleAction,
  resolveCrateSpinOutcome,
  resolveDeathAnimationFreezeState,
  resolveEnemyDeathStyle,
  resolveHazardDeathStyle,
  resolveStandaloneBonusExit,
  resolveStageMusicTheme,
  resolveTurtleStompOutcome,
  resolveVenusFlytrapLandingOutcome,
  RIPPER_ROO_PAD_COORDS,
  ROAD_BRIDGE_SPANS,
  ROAD_ROPE_OFFSET_X,
  ROAD_ROPE_SAG,
  shouldBrioMutate,
  shouldIgnorePlayerHarm,
  shouldResetBossOnRespawn,
  shouldSpinHitLooseFruit,
  shouldTriggerFrontFlip,
  SPIN_COOLDOWN,
  SPIN_DURATION,
  stepBlackoutTransition,
  stepJumpTiming,
  TNT_EXPLOSION_RADIUS,
  TNT_FUSE_SECONDS,
  type JumpTimingState,
} from './rules';
import { createPs1Textures, type Ps1TextureSet } from './textures';
import type {
  BonusTokenDef,
  BonusTokenKind,
  BossKind,
  CrateDef,
  CrateKind,
  DeathStyle,
  EnemyDef,
  GameOptions,
  GameScreenState,
  HazardDef,
  HudSnapshot,
  MusicTheme,
  PlatformDef,
  RelicTier,
  StageDef,
  StageId,
  StageTheme,
  TimeTrialStatus,
} from './types';
import type { RetroAudioSynth } from './audio';

const INTERNAL_WIDTH = 512;
const INTERNAL_HEIGHT = 288;

interface ActiveRideObstacle {
  shape: 'dodge' | 'jump' | 'spin';
  mesh: THREE.Group;
  x: number;
  baseY: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: number;
  smashed: boolean;
}

interface ActivePlatform {
  def: PlatformDef;
  mesh: THREE.Mesh;
  ghostMesh: THREE.LineSegments | null;
  active: boolean;
  curX: number;
  curY: number;
  curZ: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  crumbleState: 'idle' | 'shaking' | 'fallen';
  crumbleTimer: number;
  rideTriggered: boolean;
  rideProgress: number;
  rideFinished: boolean;
  rideObstacles: ActiveRideObstacle[];
}

interface ActiveCrate {
  def: CrateDef;
  mesh: THREE.Group;
  broken: boolean;
  tntActive: boolean;
  tntTimer: number;
  tntTickAccum: number;
  tntLastDigit?: number;
  bounceAnim: number;
  bounceDuration: number;
  bounceAmp: number;
  breakAnim: number;
  bounceFruitDropped?: boolean;
  bonusTokenRef?: ActiveBonusToken;
  skipCrateCount?: boolean;
  timeBonusSeconds?: 0 | 1 | 2 | 3;
}

interface ActiveEnemy {
  def: EnemyDef;
  mesh: THREE.Group;
  shadow: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  baseX: number;
  baseZ: number;
  alive: boolean;
  koTimer: number;
  koVel: THREE.Vector3;
  bounceSquash?: number;
  lastThrowCycle?: number;
  turtleFlipped?: boolean;
  armoredNow?: boolean;
}

interface ActiveHazard {
  def: HazardDef;
  mesh: THREE.Group;
  curX: number;
  curY: number;
  curZ: number;
  angle: number;
  wasSlammed: boolean;
  disabled?: boolean;
}

interface ActiveFruit {
  id: string;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  spunAway?: boolean;
  spunTimer?: number;
  vx?: number;
  vy?: number;
  vz?: number;
  dropStartX?: number;
  dropStartY?: number;
  dropStartZ?: number;
  dropTargetX?: number;
  dropTargetY?: number;
  dropTargetZ?: number;
  dropPeak?: number;
  dropElapsed?: number;
  dropDuration?: number;
  pickupDelay?: number;
}

interface ActiveBonusToken {
  def: BonusTokenDef;
  mesh: THREE.Group;
  collected: boolean;
  released: boolean;
  x: number;
  y: number;
  z: number;
  popElapsed: number;
  popDuration: number;
  popStartX: number;
  popStartY: number;
  popStartZ: number;
  popTargetX: number;
  popTargetY: number;
  popTargetZ: number;
  popPeak: number;
  pickupDelay: number;
}

interface BonusReturnSnapshot {
  stageId: StageId;
  playerPos: THREE.Vector3;
  checkpointPos: THREE.Vector3;
  checkpointReached: boolean;
  switchActivated: boolean;
  brokenCrateIds: Set<string>;
  collectedFruitIds: Set<string>;
  collectedTokenIds: Set<string>;
  koEnemyIds: Set<string>;
  elapsedSeconds: number;
  cratesBroken: number;
  hiddenFound: number;
  preBonusFruits: number;
  preBonusLives: number;
}

interface ActiveProjectile {
  mesh: THREE.Object3D;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  deflectable: boolean;
  deflected: boolean;
  isSlime?: boolean;
  isGreenVial?: boolean;
  isPinkBomb?: boolean;
  isStormyFlask?: boolean;
  gravity?: number;
  isBoulder?: boolean;
  isHeavyBoulder?: boolean;
  isPinstripeBullet?: boolean;
  landed?: boolean;
  floorY?: number;
  life: number;
}

interface BrioStoneBlock {
  mesh: THREE.Mesh;
  shadowRing: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  dropTimer: number;
  landed: boolean;
  life: number;
}

interface FlyingWumpa {
  mesh: THREE.Group;
  startX: number;
  startY: number;
  startZ: number;
  peakOffset: number;
  sideOffset: number;
  t: number;
  dur: number;
}

interface MeteorStrike {
  ring: THREE.Mesh;
  meteor: THREE.Mesh;
  x: number;
  z: number;
  timer: number;
  y: number;
}

interface ExtraLifeToken {
  mesh: THREE.Group;
  startX: number;
  startY: number;
  startZ: number;
  t: number;
  dur: number;
}

interface Ps1ExplosionPuff {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  baseScale: number;
  isSmoke: boolean;
}

interface Ps1ExplosionSplinter {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
}

interface Ps1Explosion {
  group: THREE.Group;
  core: THREE.Mesh;
  ring: THREE.Mesh;
  puffs: Ps1ExplosionPuff[];
  splinters: Ps1ExplosionSplinter[];
  t: number;
  dur: number;
  maxScale: number;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

const _vec3 = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _color = new THREE.Color();

function padBoundingSphere(geo: THREE.BufferGeometry, pad = 2.0): void {
  geo.computeBoundingSphere();
  if (geo.boundingSphere) {
    geo.boundingSphere.radius += pad;
  }
}

let cachedSoftwareWebGL: boolean | null = null;

export function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareWebGL !== null) return cachedSoftwareWebGL;
  try {
    if (typeof document === 'undefined') return false;
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) {
      cachedSoftwareWebGL = false;
      return false;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareWebGL = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareWebGL;
  } catch {
    cachedSoftwareWebGL = false;
    return false;
  }
}

export function createSafeWebGLRenderer(
  params: THREE.WebGLRendererParameters,
): THREE.WebGLRenderer | null {
  try {
    return new THREE.WebGLRenderer(params);
  } catch {
    try {
      return new THREE.WebGLRenderer({ ...params, powerPreference: 'default' });
    } catch {
      return null;
    }
  }
}

export function disposeWebGLRenderer(renderer: THREE.WebGLRenderer | null): void {
  if (!renderer) return;
  try {
    renderer.forceContextLoss();
  } catch {
    // Ignore if already lost
  }
  try {
    renderer.dispose();
  } catch {
    // Ignore cleanup errors
  }
}

export class BandicootEngine {
  private container: HTMLElement;
  private audio: RetroAudioSynth;
  private onHudUpdate: (snap: HudSnapshot) => void;
  private onCutsceneEffects: ((fx: CutsceneEffects | null) => void) | null = null;

  private isSoftwareGl: boolean;
  private perfProfile: PerfProfileConfig;
  private adaptiveScaler = createAdaptiveScalerState();
  private backgroundSuspended = false;
  private appliedInternalW = INTERNAL_WIDTH;
  private appliedInternalH = INTERNAL_HEIGHT;
  private activeParticleCount = 260;
  private renderer: THREE.WebGLRenderer | null;
  private contextLost = false;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private textures: Ps1TextureSet;
  private tntCountdownMats: [
    THREE.MeshStandardMaterial,
    THREE.MeshStandardMaterial,
    THREE.MeshStandardMaterial,
  ];
  private timeCrateMats: [
    THREE.MeshStandardMaterial,
    THREE.MeshStandardMaterial,
    THREE.MeshStandardMaterial,
  ];
  private timeCrateRailMat: THREE.MeshStandardMaterial;
  private pitSkirtMat: THREE.MeshBasicMaterial;
  private pitVoidMat: THREE.MeshBasicMaterial;

  private worldGroup = new THREE.Group();
  private heroRig: BandicootRig;
  private heroShadow: THREE.Mesh;
  private maskCompanion: THREE.Group;
  private goalPortal: THREE.Group | null = null;
  private victoryRoom: THREE.Group | null = null;
  private pitStartPos = new THREE.Vector3();

  // Boss runtime state
  private bossArenaEnv: THREE.Group | null = null;
  private bossGroup: THREE.Group | null = null;
  private bossShadow: THREE.Mesh | null = null;
  private bossTelegraphRing: THREE.Mesh | null = null;
  private pinstripeLaser: THREE.Mesh | null = null;
  private fixedAccum = 0;
  private bossShockwaveMesh: THREE.Mesh | null = null;
  private bossKind: BossKind | null = null;
  private bossHp = 0;
  private bossMaxHp = 3;
  private bossPhaseNum = 1;
  private bossPhase: 'intro' | 'windup' | 'taunt' | 'attack' | 'mutating' | 'vulnerable' | 'hurt' | 'ko' = 'intro';
  private bossTimer = 0;
  private bossPos = new THREE.Vector3(0, 0, -5);
  private bossStart = new THREE.Vector3(0, 0, -5);
  private bossTarget = new THREE.Vector3(0, 0, 0);
  private bossShockwaveRadius = 0;
  private bossShockwaveActive = false;
  private bossDialogue: string | null = null;
  private bossDialogueTimer = 0;
  private bossTntCooldown = 0;
  private bossComboLeft = 0;
  private bossSubStep = 0;
  private bossKoTimer = 0;
  private bossKoTotal = 3.6;
  private bossKoBeat = 0;
  private bossKoBurstAccum = 0;
  private brioWindowBroken = false;
  private brioMutated = false;
  private brioBlocks: BrioStoneBlock[] = [];
  private kongThrowCount = 0;
  private kongSubPhase: 'flex' | 'taunt' | 'walk_right' | 'pickup' | 'walk_throw' | 'throw_follow' = 'flex';
  private kongThrowTargetX = 0;
  private pinstripeShotCooldown = 0;
  private pinstripeBurstsLeft = 0;
  private stepDustAccum = 0;
  private ambientParticleAccum = 0;
  private savedBurnMats: Map<
    THREE.MeshStandardMaterial,
    {
      color: number;
      emissive: number;
      emissiveIntensity: number;
      map: THREE.Texture | null;
      roughness: number;
    }
  > | null = null;
  private meteors: MeteorStrike[] = [];
  private introCutscene: IntroCutsceneDirector | null = null;
  private cutsceneElapsed = 0;
  private lastIntroMediaTime = -1;
  private cutsceneCaption: string | null = null;
  private cutsceneSpeaker: string | null = null;

  // Particle pool
  private particleMesh: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;

  // Active stage entities
  private stage: StageDef = STAGES['ch1-level'];
  private platforms: ActivePlatform[] = [];
  private cutoutCandidates: Array<{ obj: THREE.Object3D; x: number; z: number; topY: number }> = [];
  private activeHiddenCutouts = new Set<THREE.Object3D>();
  private sectorBuckets = new Map<number, THREE.Object3D[]>();
  private sectorAxis: 'z' | 'x' = 'z';
  private lastSectorCenter = Number.NaN;
  private crates: ActiveCrate[] = [];
  private enemies: ActiveEnemy[] = [];
  private hazards: ActiveHazard[] = [];
  private fruits: ActiveFruit[] = [];
  private bonusTokens: ActiveBonusToken[] = [];
  private flyingFruits: FlyingWumpa[] = [];
  private extraLifeTokens: ExtraLifeToken[] = [];
  private explosions: Ps1Explosion[] = [];
  private projectiles: ActiveProjectile[] = [];
  private bonusTokenCounts: Record<BonusTokenKind, number> = { tawna: 0, brio: 0, cortex: 0 };
  private collectedBonusTokenIds = new Set<string>();
  private bonusReturnSnapshot: BonusReturnSnapshot | null = null;
  private bonusFruits = 0;
  private bonusLives = 0;
  private bonusLostActive = false;
  private bonusLostPauseTimer = 0;
  private bonusLostAccum = 0;
  private bonusDropFruitSeq = 0;
  private bonusDropCrateSeq = 0;
  private bonusDropLifeSeq = 0;
  private invisibleCheckpointPos: THREE.Vector3 | null = null;
  private invisibleCheckpointTriggered = false;
  private eatenKillerEnemy: ActiveEnemy | null = null;
  private spinFaintStars: THREE.Group | null = null;
  private headCoverBlend = 0;

  // Player physics & gameplay state
  private screen: GameScreenState = 'title';
  private loadingHold = false;
  private stormRainGroup: THREE.Group | null = null;
  private creekDragonflies: Array<{
    group: THREE.Group;
    wingL: THREE.Object3D;
    wingR: THREE.Object3D;
    baseX: number;
    baseY: number;
    baseZ: number;
    phase: number;
    speed: number;
  }> = [];
  private options: GameOptions = {
    ps1Dither: true,
    vertexJitter: true,
    crtScanlines: true,
    cameraShake: true,
    muted: false,
    touchControls: 'auto',
    perfMode: 'auto',
  };
  private godMode = false;
  private superJump = false;
  private turboMode = false;

  private playerPos = new THREE.Vector3(0, 0, 2);
  private playerVel = new THREE.Vector3(0, 0, 0);
  private playerYaw = Math.PI;
  private grounded = true;
  private standingPlatform: ActivePlatform | null = null;
  private onRopeGrounded = false;
  private jumpTiming: JumpTimingState = { coyoteTimer: 0, jumpBufferTimer: 0 };
  private jumpHeld = false;
  private spinTimer = 0;
  private spinCooldown = 0;
  private walkPhase = 0;
  private squashX = 1;
  private squashY = 1;
  private turnLean = 0;
  private jumpIsFlip = false;
  private jumpFlipProgress = 0;
  private playerIdleTimer = 0;

  // Sequences (Death & Victory Dance)
  private playerDeadTimer = 0;
  private deathTotalDuration = 3.7;
  private deathBeatStage = 0;
  private deathParticleAccum = 0;
  private lastShockSkeleton = false;
  private deathStartCamPos = new THREE.Vector3();
  private deathStartCamLook = new THREE.Vector3();
  private deathStyle: DeathStyle = 'pit';
  private pendingGameOver = false;
  private blackoutPhase: BlackoutPhase = 'none';
  private blackoutTimer = 0;
  private blackoutSwapped = false;
  private blackoutOpacity = 0;
  private blackoutTarget: 'respawn' | 'boss_reset' | 'game_over' = 'respawn';
  private blackoutPreserving = false;
  private levelClearTimer = 0;
  private victoryBurstAccum = 0;

  private checkpointPos = new THREE.Vector3(0, 0, 2);
  private checkpointReached = false;
  private switchActivated = false;
  private fruitsCount = 0;
  private livesCount = 5;
  private maskLevel = 0;
  private invulnTimer = 0;
  private cratesBroken = 0;
  private cratesTotal = 0;
  private hiddenFound = 0;
  private hiddenTotal = 0;
  private elapsedSeconds = 0;
  private victory = false;
  private gemEarned = false;
  private relicEarned: RelicTier = 'none';
  private clearedStages = new Set<StageId>();
  private timeTrialEligible = false;
  private timeTrialActive = false;
  private timeTrialClockSeconds = 0;
  private timeTrialFreezeRemaining = 0;
  private timeTrialCompleted = false;
  private stopwatchGroup: THREE.Group | null = null;
  private stopwatchPos = new THREE.Vector3();
  private stopwatchCollected = false;

  // Camera & juice
  private camPos = new THREE.Vector3(0, 4.2, 10.5);
  private camLook = new THREE.Vector3(0, 1.2, 0);
  private trauma = 0;
  private hitstopTimer = 0;
  private playerHitFlash = 0;
  private bossHitFlash = 0;
  private totalTime = 0;

  // Input tracking
  private keysHeld = new Set<string>();
  private jumpJustPressed = false;
  private jumpJustReleased = false;
  private spinJustPressed = false;
  private gpMoveX = 0;
  private gpMoveZ = 0;
  private vMoveX = 0;
  private vMoveZ = 0;
  private vJumpHeld = false;
  private gpPreferredIndex: number | null = null;
  private gpPrevJump = false;
  private gpPrevSpin = false;
  private gpPrevHudPeek = false;
  private gpPrevConfirm = false;
  private gpPrevBack = false;
  private gpPrevSelect = false;
  private gpPrevStart = false;
  private gpMenuRepeat: GamepadMenuRepeatState = {
    activeDir: null,
    timer: 0,
    repeating: false,
  };

  // Loop management
  private frameId = 0;
  private isTimeoutId = false;
  private lastNow = 0;
  private hudEmitAccum = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    audio: RetroAudioSynth,
    onHudUpdate: (snap: HudSnapshot) => void,
  ) {
    this.container = container;
    this.audio = audio;
    this.onHudUpdate = onHudUpdate;

    this.isSoftwareGl = detectSoftwareWebGL();
    this.perfProfile = getActivePerfProfile('auto');
    this.activeParticleCount = this.perfProfile.maxParticles;
    setText3dCacheLimit(this.perfProfile.textCacheLimit);
    const initSize = getScaledInternalSize(this.perfProfile, 1);
    this.appliedInternalW = initSize.width;
    this.appliedInternalH = initSize.height;

    this.renderer = createSafeWebGLRenderer({
      antialias: false,
      powerPreference: this.perfProfile.tier === 'high' ? 'high-performance' : 'default',
    });
    if (this.renderer) {
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.NoToneMapping;
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(this.appliedInternalW, this.appliedInternalH, false);
      this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.perfProfile.shadowsEnabled;
      this.renderer.shadowMap.type = THREE.BasicShadowMap;

      const canvas = this.renderer.domElement;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      canvas.style.imageRendering = 'pixelated';
      canvas.setAttribute('data-testid', 'game-canvas');
      canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
      canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);
      this.container.appendChild(canvas);
    }

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(
      56,
      INTERNAL_WIDTH / INTERNAL_HEIGHT,
      0.2,
      165,
    );

    this.hemiLight = new THREE.HemisphereLight(0xa8e8ff, 0x5c3c1b, 1.15);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff2cc, 1.65);
    this.keyLight.position.set(14, 24, 14);
    this.keyLight.castShadow = !this.isSoftwareGl && this.perfProfile.shadowsEnabled;
    const shadowSize = this.perfProfile.shadowMapSize;
    this.keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 70;
    const d = 18;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.textures = createPs1Textures();
    this.textures.waterfall.wrapS = THREE.RepeatWrapping;
    this.textures.waterfall.wrapT = THREE.RepeatWrapping;
    this.textures.slime.wrapS = THREE.RepeatWrapping;
    this.textures.slime.wrapT = THREE.RepeatWrapping;
    this.tntCountdownMats = [
      createPs1Material({ map: this.textures.crateTnt1, roughness: 0.72, emissive: 0x6b1208, emissiveIntensity: 0.55 }),
      createPs1Material({ map: this.textures.crateTnt2, roughness: 0.72, emissive: 0x520f06, emissiveIntensity: 0.45 }),
      createPs1Material({ map: this.textures.crateTnt3, roughness: 0.72, emissive: 0x3b0c0c, emissiveIntensity: 0.4 }),
    ];
    this.timeCrateMats = [
      createPs1Material({ map: this.textures.crateTime1, roughness: 0.68, emissive: 0x664200, emissiveIntensity: 0.52 }),
      createPs1Material({ map: this.textures.crateTime2, roughness: 0.68, emissive: 0x664200, emissiveIntensity: 0.52 }),
      createPs1Material({ map: this.textures.crateTime3, roughness: 0.68, emissive: 0x664200, emissiveIntensity: 0.52 }),
    ];
    this.timeCrateRailMat = createPs1Material({
      color: 0xb8760b,
      roughness: 0.62,
      metalness: 0.08,
    });
    this.pitSkirtMat = new THREE.MeshBasicMaterial({ map: this.textures.pitFade, color: 0xffffff });
    this.pitVoidMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    this.scene.add(this.worldGroup);

    // Hero & Companion
    this.heroRig = createBandicootModel(this.textures.skeletonSilhouette);
    this.scene.add(this.heroRig.root);

    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    });
    this.heroShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), shadowMat);
    this.heroShadow.rotation.x = -Math.PI / 2;
    this.scene.add(this.heroShadow);

    this.maskCompanion = createTikiMaskModel();
    this.maskCompanion.scale.setScalar(0.72);
    this.maskCompanion.visible = false;
    this.scene.add(this.maskCompanion);

    // Pooled Particle InstancedMesh (260 faceted tetrahedra)
    const partGeo = new THREE.TetrahedronGeometry(0.18, 0);
    const partMat = createPs1Material({ color: 0xffffff, roughness: 0.65 });
    const POOL_SIZE = 260;
    this.particleMesh = new THREE.InstancedMesh(partGeo, partMat, POOL_SIZE);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        scale: 1,
        color: new THREE.Color(0xffaa33),
      });
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      _color.setHex(0xffaa33);
      this.particleMesh.setColorAt(i, _color);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.particleMesh);

    this.setupTitleDiorama();
    this.bindEvents();
    if (this.renderer && !this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Ignore shader precompile failure on constrained WebGL contexts
      }
    }

    this.lastNow = performance.now();
    this.scheduleNextTick();
  }

  public hasWebGL(): boolean {
    return this.renderer !== null;
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('gamepadconnected', this.handleGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.handleGamepadDisconnected);
    document.addEventListener('visibilitychange', this.handleVisibility);
  }

  private unbindEvents(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('gamepadconnected', this.handleGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this.handleGamepadDisconnected);
    document.removeEventListener('visibilitychange', this.handleVisibility);
  }

  private handleGamepadConnected = (e: GamepadEvent): void => {
    this.gpPreferredIndex = e.gamepad.index;
  };

  private handleGamepadDisconnected = (e: GamepadEvent): void => {
    if (this.gpPreferredIndex === e.gamepad.index) {
      this.gpPreferredIndex = null;
    }
    this.resetGamepadState();
  };

  private resetGamepadState(): void {
    this.gpMoveX = 0;
    this.gpMoveZ = 0;
    this.gpPrevJump = false;
    this.gpPrevSpin = false;
    this.gpPrevHudPeek = false;
    this.gpPrevConfirm = false;
    this.gpPrevBack = false;
    this.gpPrevSelect = false;
    this.gpPrevStart = false;
    this.gpMenuRepeat.activeDir = null;
    this.gpMenuRepeat.timer = 0;
    this.gpMenuRepeat.repeating = false;
  }

  private getActiveGamepad(): Gamepad | null {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
    return pickConnectedGamepad(navigator.getGamepads(), this.gpPreferredIndex);
  }

  private rumble(strong: number, weak: number, durationMs: number): void {
    pulseGamepadRumble(this.getActiveGamepad(), strong, weak, durationMs);
  }

  private dispatchSyntheticKey(code: string, key: string): void {
    window.dispatchEvent(
      new KeyboardEvent('keydown', {
        code,
        key,
        bubbles: true,
        cancelable: true,
      }),
    );
  }

  private handleBlur = (): void => {
    this.keysHeld.clear();
    this.jumpHeld = false;
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.keysHeld.clear();
      this.jumpHeld = false;
      if (this.frameId) {
        if (this.isTimeoutId) {
          clearTimeout(this.frameId);
        } else {
          cancelAnimationFrame(this.frameId);
        }
        this.frameId = 0;
      }
    } else if (!this.disposed) {
      this.lastNow = performance.now();
      if (!this.frameId) {
        this.scheduleNextTick();
      }
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.audio.unlock();
    if (this.screen === 'cutscene') {
      e.preventDefault();
      this.stopIntroCutscene();
      return;
    }
    if (this.screen !== 'playing' || this.playerDeadTimer > 0 || this.levelClearTimer > 0) return;
    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }
    if (!this.keysHeld.has(code)) {
      if (code === 'Space' || code === 'KeyK' || code === 'KeyZ') {
        this.jumpJustPressed = true;
        this.jumpHeld = true;
      }
      if (
        code === 'KeyF' ||
        code === 'ShiftLeft' ||
        code === 'ShiftRight' ||
        code === 'KeyJ' ||
        code === 'KeyX'
      ) {
        this.spinJustPressed = true;
      }
      if (code === 'KeyR' && this.timeTrialActive && this.blackoutPhase === 'none') {
        e.preventDefault();
        this.restartTimeTrial();
        return;
      }
    }
    this.keysHeld.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const code = e.code;
    this.keysHeld.delete(code);
    if (code === 'Space' || code === 'KeyK' || code === 'KeyZ') {
      this.jumpHeld = false;
      this.jumpJustReleased = true;
    }
  };

  public clearInputs(): void {
    this.keysHeld.clear();
    this.jumpJustPressed = false;
    this.jumpJustReleased = false;
    this.spinJustPressed = false;
    this.jumpHeld = false;
    this.gpMoveX = 0;
    this.gpMoveZ = 0;
    this.vMoveX = 0;
    this.vMoveZ = 0;
    this.vJumpHeld = false;
  }

  public setVirtualInput(input: {
    moveX: number;
    moveZ: number;
    jumpHeld: boolean;
    spinJustPressed?: boolean;
  }): void {
    if (this.screen !== 'playing' || this.loadingHold || this.playerDeadTimer > 0) return;
    this.vMoveX = THREE.MathUtils.clamp(input.moveX, -1, 1);
    this.vMoveZ = THREE.MathUtils.clamp(input.moveZ, -1, 1);
    if (input.jumpHeld && !this.vJumpHeld) {
      this.jumpJustPressed = true;
      this.jumpHeld = true;
    } else if (!input.jumpHeld && this.vJumpHeld) {
      this.jumpJustReleased = true;
      this.jumpHeld = false;
    }
    this.vJumpHeld = input.jumpHeld;
    if (input.spinJustPressed) {
      this.spinJustPressed = true;
    }
  }

  public setMusicTheme(theme: MusicTheme): void {
    this.audio.setMusicTheme(theme);
  }

  public setBackgroundSuspended(suspended: boolean): void {
    const changed = this.backgroundSuspended !== suspended;
    this.backgroundSuspended = suspended;
    if (changed && !suspended) {
      this.lastNow = performance.now();
    }
  }

  private applyInternalResolution(scale: number): void {
    if (!this.renderer) return;
    const { width, height } = getScaledInternalSize(this.perfProfile, scale);
    if (width === this.appliedInternalW && height === this.appliedInternalH) return;
    this.appliedInternalW = width;
    this.appliedInternalH = height;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  private applyPerfProfile(profile: PerfProfileConfig): void {
    const tierChanged = profile.tier !== this.perfProfile.tier;
    this.perfProfile = profile;
    this.activeParticleCount = Math.min(this.particles.length, profile.maxParticles);
    setText3dCacheLimit(profile.textCacheLimit);
    if (this.particleCursor >= this.activeParticleCount) {
      this.particleCursor = 0;
    }
    if (this.renderer) {
      const enableShadows = !this.isSoftwareGl && profile.shadowsEnabled;
      this.renderer.shadowMap.enabled = enableShadows;
      this.keyLight.castShadow = enableShadows;
      if (enableShadows && this.keyLight.shadow.mapSize.x !== profile.shadowMapSize) {
        this.keyLight.shadow.map?.dispose();
        this.keyLight.shadow.map = null;
        this.keyLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
      }
      this.renderer.shadowMap.needsUpdate = enableShadows;
    }
    if (tierChanged) {
      this.adaptiveScaler = createAdaptiveScalerState();
      this.lastSectorCenter = -999999;
      this.updateCorridorSectorCulling();
    }
    this.applyInternalResolution(1);
  }

  public setOptions(opts: GameOptions): void {
    this.options = opts;
    applyPs1Options(opts.ps1Dither, opts.vertexJitter);
    this.audio.setMuted(opts.muted);
    this.applyPerfProfile(getActivePerfProfile(opts.perfMode));
  }

  public setCheatPowers(powers: { godMode: boolean; superJump: boolean }): void {
    this.godMode = powers.godMode;
    this.superJump = powers.superJump;
    this.emitHud();
  }

  public setPostGameTurbo(enabled: boolean): void {
    this.turboMode = enabled;
    this.emitHud();
  }

  public setClearedStages(stageIds: ReadonlyArray<StageId>): void {
    this.clearedStages = new Set(stageIds);
    const nextEligible = isTimeTrialEligibleStage(
      this.stage,
      this.clearedStages.has(this.stage.id),
    );
    this.timeTrialEligible = nextEligible || this.timeTrialActive;
    if (this.stopwatchGroup) {
      this.stopwatchGroup.visible =
        this.screen === 'playing' &&
        this.timeTrialEligible &&
        !this.stopwatchCollected &&
        !this.timeTrialActive;
    }
    this.emitHud();
  }

  public setScreenState(screen: GameScreenState): void {
    this.screen = screen;
    document.body.dataset.state = screen;
    this.audio.setMusicActive(
      !this.loadingHold && screen === 'playing' && this.playerDeadTimer <= 0 && this.levelClearTimer <= 0,
    );
    if (screen !== 'playing') {
      this.clearInputs();
    }
    if (screen === 'title') {
      this.setupTitleDiorama();
    }
    this.emitHud();
  }

  public setLoadingHold(active: boolean): void {
    this.loadingHold = active;
    if (active) {
      this.clearInputs();
      this.audio.setMusicActive(false);
    } else {
      this.clearInputs();
      this.audio.setMusicActive(
        this.screen === 'playing' && this.playerDeadTimer <= 0 && this.levelClearTimer <= 0,
      );
    }
  }

  public startIntroCutscene(startAt = 0): void {
    this.clearWorld();
    this.screen = 'cutscene';
    document.body.dataset.state = 'cutscene';
    this.clearInputs();
    this.audio.setMusicActive(false);

    this.heroRig.root.visible = false;
    this.heroShadow.visible = false;
    this.maskCompanion.visible = false;

    this.scene.background = new THREE.Color(0x020205);
    this.scene.fog = new THREE.Fog(0x020205, 4.2, 12.5);
    this.hemiLight.intensity = 0.16;
    this.hemiLight.color.setHex(0x4a5d8f);
    this.hemiLight.groundColor.setHex(0x06050b);
    this.keyLight.intensity = 0.28;
    this.keyLight.color.setHex(0x889fd6);
    this.keyLight.position.set(3, 11, 7);
    this.keyLight.target.position.set(0, 2, -1);

    this.introCutscene = new IntroCutsceneDirector(this.textures);
    this.worldGroup.add(this.introCutscene.root);
    this.cutsceneElapsed = Math.max(0, startAt);
    this.lastIntroMediaTime = -1;
    this.cutsceneCaption = null;
    this.cutsceneSpeaker = null;
    this.audio.playIntroAudio(this.cutsceneElapsed);
    this.emitHud();
  }

  public setCutsceneEffectsHandler(fn: ((fx: CutsceneEffects | null) => void) | null): void {
    this.onCutsceneEffects = fn;
  }

  public stopIntroCutscene(): void {
    if (this.screen !== 'cutscene') return;
    this.audio.stopIntroAudio();
    this.onCutsceneEffects?.(null);
    this.camera.fov = 56;
    this.camera.updateProjectionMatrix();
    this.camera.rotation.z = 0;
    this.camera.up.set(0, 1, 0);
    this.setScreenState('title');
  }

  public startStage(stageId: StageId, preserveCareer = false): void {
    const def = STAGES[stageId];
    this.stage = def;
    this.screen = 'playing';
    document.body.dataset.state = 'playing';
    this.heroRig.root.visible = true;

    if (!preserveCareer) {
      this.fruitsCount = 0;
      this.livesCount = 5;
      this.maskLevel = 0;
      if (!def.bonus) {
        this.bonusTokenCounts = { tawna: 0, brio: 0, cortex: 0 };
        this.collectedBonusTokenIds.clear();
        this.bonusReturnSnapshot = null;
      }
    }

    this.invulnTimer = 0;
    this.cratesBroken = 0;
    this.hiddenFound = 0;
    const counts = countStageCrates(def);
    this.cratesTotal = counts.total;
    this.hiddenTotal = counts.hiddenTotal;
    this.elapsedSeconds = 0;
    this.victory = false;
    this.gemEarned = false;
    this.relicEarned = 'none';
    this.timeTrialEligible = isTimeTrialEligibleStage(def, this.clearedStages.has(def.id));
    this.timeTrialActive = false;
    this.timeTrialClockSeconds = 0;
    this.timeTrialFreezeRemaining = 0;
    this.timeTrialCompleted = false;
    this.stopwatchCollected = false;
    this.checkpointReached = false;
    this.switchActivated = false;
    this.checkpointPos.set(def.spawn.x, def.spawn.y, def.spawn.z);
    const invCp = computeInvisibleCheckpointBehindToken(def);
    this.invisibleCheckpointPos = invCp ? new THREE.Vector3(invCp.x, invCp.y, invCp.z) : null;
    this.invisibleCheckpointTriggered = false;
    this.bonusFruits = 0;
    this.bonusLives = 0;
    this.bonusLostActive = false;
    this.bonusLostPauseTimer = 0;
    this.bonusLostAccum = 0;
    this.trauma = 0;
    this.hitstopTimer = 0;
    this.playerDeadTimer = 0;
    this.levelClearTimer = 0;
    this.pendingGameOver = false;
    if (!this.blackoutPreserving) {
      this.blackoutPhase = 'none';
      this.blackoutTimer = 0;
      this.blackoutSwapped = false;
      this.blackoutOpacity = 0;
    }
    this.bossKoTimer = 0;
    this.brioWindowBroken = false;
    this.brioMutated = false;

    this.buildStageWorld(def);
    this.resetPlayerToSpawn();
    this.clearInputs();
    this.audio.setMusicTheme(resolveStageMusicTheme(def));
    this.audio.setMusicActive(!this.loadingHold);
    this.emitHud();
  }

  public previewStageFocus(target: string): void {
    if (this.stage.id === 'ch2-level') {
      if (target === 'wf1') {
        this.playerPos.set(0, 2.89, -56.4);
        this.playerVel.set(0, 0, 0);
        this.playerYaw = Math.PI;
        this.grounded = true;
        this.camPos.set(0.0, 7.8, -50.2);
        this.camLook.set(0.0, 1.05, -63.0);
      } else if (target === 'flytrap') {
        this.playerPos.set(0, 0.0, -80.4);
        this.playerVel.set(0, 0, 0);
        this.playerYaw = Math.PI;
        this.grounded = true;
        this.camPos.set(0.0, 6.9, -73.0);
        this.camLook.set(0.0, 0.4, -84.2);
      } else if (target === 'leaves') {
        const leaf1 = this.platforms.find((p) => p.def.id === 'c2-drift-leaf-1');
        if (leaf1) {
          this.playerPos.set(leaf1.def.x, leaf1.def.y + leaf1.def.h * 0.5, leaf1.def.z + 5.8);
          this.camPos.set(leaf1.def.x + 2.0, leaf1.def.y + 7.4, leaf1.def.z + 11.2);
          this.camLook.set(leaf1.def.x + 2.6, leaf1.def.y + 0.5, leaf1.def.z - 10.0);
        }
        this.playerVel.set(0, 0, 0);
        this.playerYaw = Math.PI;
        this.grounded = true;
      } else if (target === 'ridefloor') {
        const rf = this.platforms.find((p) => p.def.id === 'c2-ride-floor');
        if (rf) {
          this.playerPos.set(rf.def.x, rf.def.y + rf.def.h * 0.5, rf.def.z);
          this.camPos.set(rf.def.x, rf.def.y + 6.5, rf.def.z + 10.2);
          this.camLook.set(rf.def.x, rf.def.y + 1.5, rf.def.z - 20.0);
        }
        this.playerVel.set(0, 0, 0);
        this.playerYaw = Math.PI;
        this.grounded = true;
      } else if (target === 'parkour' || target === 'creekParkour') {
        const pk = this.platforms.find((p) => p.def.id.includes('cpk') || (p.def.z <= -272 && p.def.z >= -350));
        if (pk) {
          this.playerPos.set(pk.def.x, pk.def.y + pk.def.h * 0.5, pk.def.z);
          this.standingPlatform = pk;
        } else {
          this.playerPos.set(0, 1.0, -282);
          this.standingPlatform = null;
        }
        this.camPos.set(this.playerPos.x, this.playerPos.y + 4.15, this.playerPos.z + 4.85);
        this.camLook.set(this.playerPos.x, this.playerPos.y + 0.65, this.playerPos.z - 3.35);
        this.camera.position.copy(this.camPos);
        this.camera.lookAt(this.camLook);
        this.playerVel.set(0, 0, 0);
        this.playerYaw = Math.PI;
        this.grounded = true;
      }
      this.heroRig.root.position.copy(this.playerPos);
      this.heroRig.root.rotation.y = this.playerYaw;
      this.emitHud();
    } else if (this.stage.id === 'ch1-level') {
      if (target === 'deep') {
        this.playerPos.set(56, 3.85, -239);
        this.camPos.set(56, 8.2, -233.5);
        this.camLook.set(56, 4.4, -248.0);
        this.playerYaw = Math.PI;
      } else if (target === 'side2d') {
        this.playerPos.set(22, 3.0, -85);
        this.camPos.set(24.2, 5.2, -73.6);
        this.camLook.set(24.0, 4.35, -85);
        this.playerYaw = Math.PI / 2;
      } else if (target === 'side2dStart') {
        this.playerPos.set(1.8, 0.95, -85);
        this.camPos.set(1.5, 4.0, -71.5);
        this.camLook.set(0.5, 2.6, -85);
        this.playerYaw = Math.PI / 2;
      } else if (target === 'side2dSecond') {
        this.playerPos.set(-13.8, 7.9, -503.2);
        this.camPos.set(-21.0, 11.4, -487.5);
        this.camLook.set(-21.0, 8.8, -503.2);
        this.playerYaw = -Math.PI / 2;
      }
      this.playerVel.set(0, 0, 0);
      this.grounded = true;
      this.heroRig.root.position.copy(this.playerPos);
      this.heroRig.root.rotation.y = this.playerYaw;
    } else if (this.stage.id === 'ch3-level') {
      if (target === 'slabs') {
        this.playerPos.set(46.0, 4.4, 0);
        this.camPos.set(52.0, 6.8, 12.2);
        this.camLook.set(52.0, 5.6, 0);
      } else if (target === 'fire') {
        this.playerPos.set(69.8, 7.05, 0);
        this.camPos.set(78.2, 10.6, 14.8);
        this.camLook.set(78.2, 8.6, 0);
      } else if (target === 'parkour') {
        this.playerPos.set(138.5, 11.05, 0);
        this.camPos.set(145.0, 13.4, 12.8);
        this.camLook.set(145.0, 12.0, 0);
      } else if (target === 'lifts') {
        this.playerPos.set(172.0, 16.65, 0);
        this.camPos.set(176.5, 19.0, 12.4);
        this.camLook.set(176.5, 17.6, 0);
      } else if (target === 'final' || target === 'goal') {
        this.playerPos.set(408.5, 39.55, 0);
        this.camPos.set(411.5, 41.8, 12.4);
        this.camLook.set(411.5, 40.5, 0);
      } else {
        this.playerPos.set(2.0, 0.05, 0);
        this.camPos.set(5.4, 2.35, 12.2);
        this.camLook.set(5.4, 1.35, 0);
      }
      this.playerVel.set(0, 0, 0);
      this.playerYaw = Math.PI / 2;
      this.grounded = true;
      this.heroRig.root.position.copy(this.playerPos);
      this.heroRig.root.rotation.y = this.playerYaw;
      this.emitHud();
    } else if (this.stage.id === 'stormy-ascent') {
      if (target === 'lab1') {
        this.playerPos.set(27.0, 5.45, 0);
        this.camPos.set(29.8, 7.8, 13.6);
        this.camLook.set(29.8, 6.8, 0);
      } else if (target === 'condors') {
        this.playerPos.set(104.2, 24.45, 0);
        this.camPos.set(108.5, 26.8, 13.6);
        this.camLook.set(108.5, 25.8, 0);
      } else if (target === 'final') {
        this.playerPos.set(397.2, 42.25, 0);
        this.camPos.set(400.2, 44.5, 13.6);
        this.camLook.set(400.2, 43.5, 0);
      } else {
        this.playerPos.set(2.0, 0.05, 0);
        this.camPos.set(5.2, 2.4, 13.6);
        this.camLook.set(5.2, 1.4, 0);
      }
      this.playerVel.set(0, 0, 0);
      this.playerYaw = Math.PI / 2;
      this.grounded = true;
      this.heroRig.root.position.copy(this.playerPos);
      this.heroRig.root.rotation.y = this.playerYaw;
      this.emitHud();
    } else if (this.stage.id === 'road-to-nowhere') {
      if (target === 'rope') {
        this.playerPos.set(-ROAD_ROPE_OFFSET_X, getRoadRopeSurfaceY(ROAD_BRIDGE_SPANS[0], -12), -12);
        this.onRopeGrounded = true;
      } else if (target === 'boar') {
        this.playerPos.set(0, 0.05, -23.35);
      } else if (target === 'turtle') {
        this.playerPos.set(0, 0.05, -41.9);
      } else if (target === 'ice') {
        this.playerPos.set(0, 0.65, -78.8);
      } else if (target === 'switch') {
        this.playerPos.set(0, -0.35, -209.5);
      } else {
        this.playerPos.set(0, 0.05, 2.2);
      }
      this.playerVel.set(0, 0, 0);
      this.playerYaw = Math.PI;
      this.grounded = true;
      this.camPos.set(this.playerPos.x, Math.max(-0.5, this.playerPos.y) + 3.15, this.playerPos.z + 5.15);
      this.camLook.set(this.playerPos.x, Math.max(-0.5, this.playerPos.y) + 1.35, this.playerPos.z - 4.4);
      this.heroRig.root.position.copy(this.playerPos);
      this.heroRig.root.rotation.y = this.playerYaw;
      this.emitHud();
    }
  }

  private startBonusRound(bonusStageId: StageId): void {
    const brokenCrateIds = new Set<string>();
    for (const c of this.crates) {
      if (c.broken) brokenCrateIds.add(c.def.id);
    }
    const collectedFruitIds = new Set<string>();
    for (const f of this.fruits) {
      if (f.collected) collectedFruitIds.add(f.id);
    }
    const koEnemyIds = new Set<string>();
    for (const e of this.enemies) {
      if (!e.alive) koEnemyIds.add(e.def.id);
    }

    this.bonusReturnSnapshot = {
      stageId: this.stage.id,
      playerPos: this.playerPos.clone(),
      checkpointPos: this.checkpointPos.clone(),
      checkpointReached: this.checkpointReached,
      switchActivated: this.switchActivated,
      brokenCrateIds,
      collectedFruitIds,
      collectedTokenIds: new Set(this.collectedBonusTokenIds),
      koEnemyIds,
      elapsedSeconds: this.elapsedSeconds,
      cratesBroken: this.cratesBroken,
      hiddenFound: this.hiddenFound,
      preBonusFruits: this.fruitsCount,
      preBonusLives: this.livesCount,
    };

    this.audio.playBonusWarp();
    this.spawnBurst(this.playerPos.x, this.playerPos.y + 1.0, this.playerPos.z, 24, 0xffd700);
    this.startStage(bonusStageId, true);
  }

  public triggerBonusLossPreview(): void {
    if (!this.stage.bonus) return;
    this.bonusFruits = 14;
    this.cratesBroken = Math.min(this.cratesTotal, 9);
    this.bonusLives = 2;
    this.bonusLostActive = true;
    this.bonusLostPauseTimer = 0.55;
    this.bonusLostAccum = 0;
    this.emitHud();
  }

  private startBonusLostSequence(): void {
    if (this.bonusLostActive) return;
    this.bonusLostActive = true;
    this.bonusLostPauseTimer = 0.55;
    this.bonusLostAccum = 0;
    this.playerVel.set(0, 0, 0);
    this.audio.playCrateSmash();
    this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.8, this.playerPos.z, 18, 0xff5a36);
    this.emitHud();
  }

  private finishBonusRoundExit(reason: 'warp' | 'pit' | 'hazard'): void {
    const snap = this.bonusReturnSnapshot;
    const lost = reason !== 'warp';
    const out = resolveBonusExitOutcome({
      lives: lost && snap ? snap.preBonusLives : this.livesCount,
      fruits: lost && snap ? snap.preBonusFruits : this.fruitsCount,
      reason,
    });
    this.bonusReturnSnapshot = null;
    this.bonusLostActive = false;
    this.bonusFruits = 0;
    this.bonusLives = 0;

    const exitAction = resolveStandaloneBonusExit({
      hasReturnSnapshot: Boolean(snap),
      reason,
    });
    if (exitAction === 'game_over') {
      this.livesCount = 0;
      this.pendingGameOver = true;
      this.audio.setMusicActive(false);
      this.startBlackoutTransition('game_over');
      return;
    }
    if (exitAction === 'bonus_clear') {
      this.completeStage(true);
      return;
    }
    if (!snap) return;

    const savedMask = this.maskLevel;
    this.startStage(snap.stageId, true);
    this.livesCount = out.returnLives;
    this.fruitsCount = out.returnFruits;
    this.maskLevel = savedMask;
    this.checkpointPos.copy(snap.checkpointPos);
    this.checkpointReached = snap.checkpointReached;
    this.elapsedSeconds = snap.elapsedSeconds;
    this.cratesBroken = snap.cratesBroken;
    this.hiddenFound = snap.hiddenFound;

    if (snap.switchActivated) {
      this.switchActivated = true;
      for (const p of this.platforms) {
        if (p.def.kind === 'switchBridge') {
          p.active = true;
          p.mesh.visible = true;
          if (p.ghostMesh) p.ghostMesh.visible = false;
        }
      }
    }

    for (const c of this.crates) {
      if (snap.brokenCrateIds.has(c.def.id)) {
        c.broken = true;
        c.mesh.visible = false;
      }
    }
    for (const f of this.fruits) {
      if (snap.collectedFruitIds.has(f.id)) {
        f.collected = true;
        f.mesh.visible = false;
      }
    }
    for (const e of this.enemies) {
      if (snap.koEnemyIds.has(e.def.id)) {
        e.alive = false;
        e.mesh.visible = false;
        e.shadow.visible = false;
      }
    }
    for (const tok of this.bonusTokens) {
      if (snap.collectedTokenIds.has(tok.def.id)) {
        tok.collected = true;
        tok.released = true;
        tok.mesh.visible = false;
      }
    }

    this.playerPos.copy(snap.playerPos);
    this.playerVel.set(0, 0, 0);
    this.grounded = true;
    this.invulnTimer = 1.65;
    this.audio.playBonusWarp();
    this.spawnBurst(this.playerPos.x, this.playerPos.y + 1.0, this.playerPos.z, 22, 0x38e4ae);
    this.emitHud();
  }

  private returnFromBonusRound(reason: 'warp' | 'pit' | 'hazard'): void {
    if (reason === 'warp') {
      this.finishBonusRoundExit('warp');
    } else {
      this.startBonusLostSequence();
    }
  }

  private resetDeathVisuals(): void {
    if (this.eatenKillerEnemy) {
      this.eatenKillerEnemy.mesh.visible = true;
      this.eatenKillerEnemy = null;
    }
    this.spinTimer = 0;
    this.spinCooldown = 0;
    this.spinJustPressed = false;
    this.jumpIsFlip = false;
    this.jumpFlipProgress = 0;
    this.lastShockSkeleton = false;
    this.heroRig.root.scale.set(1, 1, 1);
    this.heroRig.root.rotation.set(0, this.playerYaw, 0);
    this.heroRig.bodyGroup.visible = true;
    this.heroRig.bodyGroup.scale.set(1, 1, 1);
    this.heroRig.bodyGroup.position.set(0, 0, 0);
    this.heroRig.bodyGroup.rotation.set(0, 0, 0);
    this.heroRig.headGroup.rotation.set(0, 0, 0);
    this.heroRig.leftArm.rotation.set(0, 0, 0);
    this.heroRig.rightArm.rotation.set(0, 0, 0);
    this.heroRig.leftLeg.rotation.set(0, 0, 0);
    this.heroRig.rightLeg.rotation.set(0, 0, 0);
    if (this.heroRig.glbRig) {
      applyCrashGlbPose(
        this.heroRig.glbRig,
        computeCrashGlbPose({ state: 'breathe', time: this.totalTime, expr: 'grin' }),
        0,
        0,
      );
    }
    this.heroRig.angelWingL.visible = false;
    this.heroRig.angelWingR.visible = false;
    this.heroRig.angelHalo.visible = false;
    this.heroRig.angelHarp.visible = false;
    this.heroRig.flyingShoes.visible = false;
    this.heroRig.flyingShoes.position.set(0, 0, 0);
    this.heroRig.flyingShoes.rotation.set(0, 0, 0);
    this.heroRig.charredOverlay.visible = false;
    this.heroRig.charredOverlay.rotation.set(0, 0, 0);
    this.heroRig.charredOverlay.scale.set(1, 1, 1);
    this.heroRig.charredSoot.scale.set(1, 1, 1);
    this.heroRig.charredBootL.visible = true;
    this.heroRig.charredBootL.position.set(-0.27, 0, 0.09);
    this.heroRig.charredBootR.visible = true;
    this.heroRig.charredBootR.position.set(0.27, 0, 0.09);
    this.heroRig.charredEyeL.visible = true;
    this.heroRig.charredEyeL.position.set(-0.11, 0.52, 0.20);
    this.heroRig.charredEyeL.scale.set(1, 1, 1);
    this.heroRig.charredEyeR.visible = true;
    this.heroRig.charredEyeR.position.set(0.11, 0.52, 0.20);
    this.heroRig.charredEyeR.scale.set(1, 1, 1);
    this.heroRig.charredStarL.visible = true;
    this.heroRig.charredStarR.visible = true;
    this.heroRig.charredStandingBody.visible = false;
    this.heroRig.charredStandingBody.scale.set(1, 1, 1);
    this.heroRig.charredRealEyes.visible = false;
    this.heroRig.charredRealEyes.scale.setScalar(0.76);
    this.heroRig.charredRealEyes.position.set(0, 1.76, 0.25);
    if (this.savedBurnMats) {
      for (const [mat, orig] of this.savedBurnMats) {
        mat.color.setHex(orig.color);
        mat.emissive.setHex(orig.emissive);
        mat.emissiveIntensity = orig.emissiveIntensity;
        mat.map = orig.map;
        mat.roughness = orig.roughness;
        mat.needsUpdate = true;
      }
      this.savedBurnMats = null;
    }
    this.heroRig.skeletonGroup.visible = false;
    this.heroRig.skeletonGroup.rotation.set(0, 0, 0);
    if (this.heroRig.skeletonSprite) {
      this.heroRig.skeletonSprite.position.set(0, 1.12, 0.06);
      this.heroRig.skeletonSprite.scale.set(2.38, 2.38, 1);
    }
    this.heroRig.electricShockFx.visible = false;
    this.heroRig.flameFx.visible = false;
    this.heroRig.acidFx.visible = false;
    this.heroRig.acidPuddle.scale.set(1, 1, 1);
    this.heroRig.acidSkull.visible = false;
    this.heroRig.acidSkull.position.set(0, 0.22, 0.12);
    this.heroRig.tombstoneGroup.visible = false;
    this.heroRig.tombstoneGroup.position.set(0, 0, -0.68);
    this.heroRig.slicedUpperHalf.visible = false;
    this.heroRig.slicedUpperHalf.position.set(0, 0, 0);
    this.heroRig.slicedUpperHalf.rotation.set(0, 0, 0);
    this.heroRig.slicedHead.rotation.set(0, 0, 0);
    this.heroRig.slicedEyeL.scale.set(1.05, 1, 1.65);
    this.heroRig.slicedEyeR.scale.set(1.05, 1, 1.65);
    this.heroRig.slicedLowerHalf.visible = false;
    this.heroRig.slicedLowerHalf.position.set(0, 0, 0);
    this.heroRig.slicedLowerHalf.rotation.set(0, 0, 0);
    this.heroRig.slicedLegL.rotation.set(0, 0, 0);
    this.heroRig.slicedLegR.rotation.set(0, 0, 0);
    this.heroRig.drowningFx.visible = false;
    this.heroRig.drowningFx.position.set(0, 0, 0);
    this.heroRig.drownSplashRing.visible = true;
    this.heroRig.drownSplashRing.scale.set(1, 1, 1);
    this.heroRig.drownSplashRingOuter.visible = true;
    this.heroRig.drownSplashRingOuter.scale.set(1, 1, 1);
    this.heroRig.eatenFlytrapRig.visible = false;
    this.heroRig.eatenFlytrapRig.position.set(0, 0, 0);
    const eatenHead = this.heroRig.eatenFlytrapRig.getObjectByName('eatenHead');
    if (eatenHead) eatenHead.position.y = 0.56;
    const eatenBelly = this.heroRig.eatenFlytrapRig.getObjectByName('eatenBelly');
    if (eatenBelly) eatenBelly.scale.set(1, 1, 1);
    for (let j = 0; j < 3; j++) {
      const ej = this.heroRig.eatenFlytrapRig.getObjectByName(`eatenJaw${j}`);
      if (ej) ej.rotation.x = 0.98;
    }
    this.heroRig.eatenBurpCloud.visible = false;
    this.heroRig.eatenBurpCloud.scale.set(1, 1, 1);
    this.heroRig.idleWumpa.visible = false;
    this.heroRig.spinTornado.visible = false;
    this.heroRig.spinTornado.rotation.set(0, 0, 0);
    if (this.spinFaintStars) {
      this.spinFaintStars.visible = false;
      this.spinFaintStars.rotation.set(0, 0, 0);
    }
    this.headCoverBlend = 0;
    for (const m of this.heroRig.hitFlashMaterials) {
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0;
    }
    if (typeof document !== 'undefined') {
      delete document.body.dataset.deathStyle;
    }
  }

  private resetPlayerToSpawn(): void {
    this.playerPos.copy(this.checkpointPos);
    this.lastSectorCenter = Number.NaN;
    this.updateCorridorSectorCulling();
    this.playerVel.set(0, 0, 0);
    this.playerYaw = Math.PI;
    this.grounded = true;
    this.standingPlatform = null;
    this.onRopeGrounded = false;
    this.spinTimer = 0;
    this.spinCooldown = 0;
    this.jumpTiming = { coyoteTimer: 0, jumpBufferTimer: 0 };
    this.squashX = 1;
    this.squashY = 1;
    this.turnLean = 0;
    this.jumpIsFlip = false;
    this.jumpFlipProgress = 0;
    this.playerIdleTimer = 0;

    // Reset triggered drifting leaves & ride-on obstacle floor back to their starting docks on respawn
    for (const p of this.platforms) {
      if (p.def.kind === 'driftLeaf' || p.def.kind === 'rideFloor') {
        p.rideTriggered = false;
        p.rideProgress = 0;
        p.rideFinished = false;
        p.curX = p.def.x;
        p.curY = p.def.y;
        p.curZ = p.def.z;
        p.prevX = p.def.x;
        p.prevY = p.def.y;
        p.prevZ = p.def.z;
        p.mesh.position.set(p.def.x, p.def.y, p.def.z);
        for (const obs of p.rideObstacles) {
          obs.smashed = false;
          obs.mesh.visible = true;
        }
      }
    }

    const camZone =
      this.stage.kind === 'platformer'
        ? resolveActiveCameraZone(this.playerPos.x, this.playerPos.z, this.stage.cameraZones)
        : null;
    if (camZone?.mode === 'side2d') {
      const dir = camZone.dir2d ?? 1;
      const cz = camZone.corridorZ ?? this.playerPos.z;
      this.playerYaw = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      this.resetDeathVisuals();
      setBandicootExpression(this.heroRig, 'grin');
      const camDistZ = this.stage.id === 'stormy-ascent' ? 13.6 : 11.4;
      this.camPos.set(this.playerPos.x + dir * 2.2, Math.max(-0.5, this.playerPos.y) + 2.35, cz + camDistZ);
      this.camLook.set(this.playerPos.x + dir * 2.0, Math.max(-0.5, this.playerPos.y) + 1.35, cz);
      return;
    }

    this.resetDeathVisuals();
    setBandicootExpression(this.heroRig, 'grin');

    if (camZone?.mode === 'topDown') {
      this.camPos.set(this.playerPos.x * 0.45, Math.max(-0.5, this.playerPos.y) + 7.4, this.playerPos.z + 5.2);
      this.camLook.set(this.playerPos.x * 0.55, Math.max(-0.5, this.playerPos.y) + 0.2, this.playerPos.z - 1.8);
      return;
    }

    this.camPos.set(this.playerPos.x, this.playerPos.y + 3.15, this.playerPos.z + 5.15);
    this.camLook.set(this.playerPos.x, this.playerPos.y + 1.35, this.playerPos.z - 4.4);
  }

  private clearWorld(): void {
    const sharedTex = new Set<THREE.Texture>(
      Object.values(this.textures).filter((v): v is THREE.Texture => v instanceof THREE.Texture),
    );
    const sharedMat = new Set<THREE.Material>([
      ...this.tntCountdownMats,
      ...this.timeCrateMats,
      this.timeCrateRailMat,
      this.pitSkirtMat,
      this.pitVoidMat,
    ]);
    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();
    const disposedTex = new Set<THREE.Texture>();

    this.worldGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments || obj instanceof THREE.Points) {
        if (obj.geometry && !disposedGeos.has(obj.geometry)) {
          disposedGeos.add(obj.geometry);
          obj.geometry.dispose();
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (!mat || sharedMat.has(mat) || disposedMats.has(mat)) continue;
          disposedMats.add(mat);
          const maybeStd = mat as THREE.MeshStandardMaterial;
          if (maybeStd.map && !sharedTex.has(maybeStd.map) && !disposedTex.has(maybeStd.map)) {
            disposedTex.add(maybeStd.map);
            maybeStd.map.dispose();
          }
          mat.dispose();
        }
      }
    });
    while (this.worldGroup.children.length > 0) {
      const child = this.worldGroup.children[0];
      this.worldGroup.remove(child);
    }
    this.platforms = [];
    this.cutoutCandidates = [];
    this.activeHiddenCutouts.clear();
    this.sectorBuckets.clear();
    this.lastSectorCenter = Number.NaN;
    this.stopwatchGroup = null;
    this.crates = [];
    this.enemies = [];
    this.hazards = [];
    this.fruits = [];
    this.bonusTokens = [];
    this.flyingFruits = [];
    this.extraLifeTokens = [];
    this.explosions = [];
    this.projectiles = [];
    this.meteors = [];
    this.brioBlocks = [];
    this.stormRainGroup = null;
    this.creekDragonflies = [];
    this.brioMutated = false;
    this.goalPortal = null;
    this.victoryRoom = null;
    this.bossArenaEnv = null;
    this.bossGroup = null;
    this.bossShadow = null;
    this.bossTelegraphRing = null;
    this.pinstripeLaser = null;
    this.fixedAccum = 0;
    this.bossShockwaveMesh = null;
    this.bossKind = null;
    this.bossShockwaveActive = false;
    this.bossDialogue = null;
    this.introCutscene = null;
    this.cutsceneCaption = null;
    this.cutsceneSpeaker = null;
  }

  private setupThemeAtmosphere(theme: StageTheme): void {
    this.hemiLight.intensity = 1.15;
    this.keyLight.intensity = 1.65;
    if (theme === 'beach') {
      const sky = 0x3b8f6e;
      this.scene.background = new THREE.Color(0x288cd6);
      this.scene.fog = new THREE.Fog(sky, 28, 86);
      this.hemiLight.color.setHex(0xc8f0cc);
      this.hemiLight.groundColor.setHex(0x523112);
      this.keyLight.color.setHex(0xffe9b0);
    } else if (theme === 'ruins') {
      const sky = 0x16422d;
      this.scene.background = new THREE.Color(sky);
      this.scene.fog = new THREE.Fog(sky, 24, 78);
      this.hemiLight.color.setHex(0x9be0aa);
      this.hemiLight.groundColor.setHex(0x1f2b1a);
      this.keyLight.color.setHex(0xffebb0);
    } else if (theme === 'machinery') {
      const sky = 0x22292e;
      this.scene.background = new THREE.Color(sky);
      this.scene.fog = new THREE.Fog(sky, 38, 118);
      this.hemiLight.color.setHex(0xa0d4a4);
      this.hemiLight.groundColor.setHex(0x282018);
      this.keyLight.color.setHex(0xffe0b2);
    } else if (theme === 'toxic') {
      const sky = 0x0a1a10;
      this.scene.background = new THREE.Color(sky);
      this.scene.fog = new THREE.Fog(sky, 32, 102);
      this.hemiLight.color.setHex(0x88f582);
      this.hemiLight.groundColor.setHex(0x132b16);
      this.keyLight.color.setHex(0xdcffbf);
    } else if (theme === 'castle') {
      const sky = 0x1e1636;
      this.scene.background = new THREE.Color(sky);
      this.scene.fog = new THREE.Fog(sky, 40, 125);
      this.hemiLight.color.setHex(0xc2b8ff);
      this.hemiLight.groundColor.setHex(0x241528);
      this.keyLight.color.setHex(0xffead2);
    } else if (theme === 'arctic') {
      const sky = 0x8ad8f5;
      this.scene.background = new THREE.Color(0x52b6e8);
      this.scene.fog = new THREE.Fog(sky, 34, 118);
      this.hemiLight.intensity = 1.28;
      this.hemiLight.color.setHex(0xe8fbff);
      this.hemiLight.groundColor.setHex(0x2a668a);
      this.keyLight.intensity = 1.72;
      this.keyLight.color.setHex(0xf2fcff);
    } else if (theme === 'sky') {
      const sky = 0xffa878;
      this.scene.background = new THREE.Color(0xf27d6b);
      this.scene.fog = new THREE.Fog(sky, 38, 128);
      this.hemiLight.intensity = 1.32;
      this.hemiLight.color.setHex(0xffe9c2);
      this.hemiLight.groundColor.setHex(0x8a3d5a);
      this.keyLight.intensity = 1.78;
      this.keyLight.color.setHex(0xffe29e);
    } else if (theme === 'crystal') {
      const sky = 0x170c38;
      this.scene.background = new THREE.Color(0x0f0729);
      this.scene.fog = new THREE.Fog(sky, 32, 110);
      this.hemiLight.intensity = 1.18;
      this.hemiLight.color.setHex(0x9ceeff);
      this.hemiLight.groundColor.setHex(0x3a1052);
      this.keyLight.intensity = 1.55;
      this.keyLight.color.setHex(0xf5b8ff);
    } else {
      const sky = 0x4d1720;
      this.scene.background = new THREE.Color(sky);
      this.scene.fog = new THREE.Fog(sky, 40, 120);
      this.hemiLight.color.setHex(0xff9e66);
      this.hemiLight.groundColor.setHex(0x290f19);
      this.keyLight.color.setHex(0xffd2a6);
    }
  }

  private setupTitleDiorama(): void {
    this.stage = STAGES['ch1-level'];
    this.buildStageWorld(this.stage);
    this.playerDeadTimer = 0;
    this.levelClearTimer = 0;
    this.heroRig.root.visible = true;
    this.playerYaw = -0.35;
    this.resetDeathVisuals();
    setBandicootExpression(this.heroRig, 'grin');

    // Position Bandicoot in bottom-right foreground of Title Screen!
    this.playerPos.set(1.35, 0, 1.5);
    this.lastSectorCenter = Number.NaN;
    this.updateCorridorSectorCulling();
    this.heroRig.root.position.copy(this.playerPos);
    this.heroRig.root.rotation.y = this.playerYaw;
    this.heroRig.spinTornado.visible = false;
    this.maskCompanion.visible = false;
    if (this.stopwatchGroup) {
      this.stopwatchGroup.visible = false;
    }
    this.heroShadow.position.set(1.35, 0.02, 1.5);
    this.heroShadow.visible = true;

    this.camera.up.set(0, 1, 0);
    this.camera.rotation.set(0, 0, 0);
    this.camera.position.set(-0.2, 1.85, 5.2);
    this.camera.lookAt(0.2, 1.35, -6.0);
  }

  private buildStageWorld(def: StageDef): void {
    this.clearWorld();
    this.setupThemeAtmosphere(def.theme);

    if (def.id === 'ch5-boss') {
      // Burning Cortex Castle Airship fiery sunset sky!
      const sunset = 0xc44412;
      this.scene.background = new THREE.Color(sunset);
      this.scene.fog = new THREE.Fog(0xd95a18, 28, 95);
      this.hemiLight.color.setHex(0xffb86b);
      this.hemiLight.groundColor.setHex(0x3b1524);
      this.keyLight.color.setHex(0xffcf88);
    } else if (def.id === 'stormy-ascent') {
      // Stormy Ascent thundercloud night sky & cool wet moonlight!
      this.scene.background = new THREE.Color(0x0c1528);
      this.scene.fog = new THREE.Fog(0x0e1830, 30, 94);
      this.hemiLight.intensity = 1.05;
      this.hemiLight.color.setHex(0x8fa9d6);
      this.hemiLight.groundColor.setHex(0x161b26);
      this.keyLight.intensity = 1.45;
      this.keyLight.color.setHex(0xd6e4ff);
    } else if (def.id === 'ch3-level') {
      // Sunset Vista warm fiery twilight sky matching authentic PS1 reference photos!
      this.scene.background = new THREE.Color(0x6e142e);
      this.scene.fog = new THREE.Fog(0x8a2422, 46, 155);
      this.hemiLight.intensity = 1.22;
      this.hemiLight.color.setHex(0xd47a6c);
      this.hemiLight.groundColor.setHex(0x364026);
      this.keyLight.intensity = 1.48;
      this.keyLight.color.setHex(0xffc88a);
    } else if (def.id === 'road-to-nowhere') {
      // Road to Nowhere luminous white-ivory high-altitude cloud fog matching PS1 sky bridge!
      this.scene.background = new THREE.Color(0xd5dfea);
      this.scene.fog = new THREE.Fog(0xf1f5f9, 13, 46);
      this.hemiLight.intensity = 1.52;
      this.hemiLight.color.setHex(0xffffff);
      this.hemiLight.groundColor.setHex(0xd6deea);
      this.keyLight.intensity = 1.62;
      this.keyLight.color.setHex(0xfff9ee);
    }

    if (
      def.kind !== 'boss' &&
      def.id !== 'stormy-ascent' &&
      def.id !== 'road-to-nowhere' &&
      def.id !== 'side-shadow-keep' &&
      def.id !== 'ch3-level'
    ) {
      const worldMinZ = Math.min(-370, def.goalZ - 140);
      const worldMaxZ = 90;
      const worldLenZ = worldMaxZ - worldMinZ;
      const worldCenterZ = (worldMaxZ + worldMinZ) * 0.5;
      // Distant horizon plane (ocean / canopy / molten magma / glowing acid vat / glacial bay / cloud sea / castle moat)
      if (def.theme === 'toxic') {
        const slimeTex = this.textures.slime.clone();
        slimeTex.needsUpdate = true;
        slimeTex.repeat.set(36, Math.max(46, Math.round(worldLenZ / 10)));
        const acidRiverMat = createPs1Material({
          map: slimeTex,
          color: 0xffffff,
          emissive: 0x1fe014,
          emissiveIntensity: 1.0,
          roughness: 0.25,
        });
        const acidSea = new THREE.Mesh(new THREE.PlaneGeometry(380, worldLenZ, 1, 1), acidRiverMat);
        acidSea.rotation.x = -Math.PI / 2;
        acidSea.position.set(0, -3.4, worldCenterZ);
        acidSea.frustumCulled = false;
        this.worldGroup.add(acidSea);
      } else {
        const seaColor =
          def.theme === 'beach'
            ? 0x0d5fb8
            : def.theme === 'ruins'
              ? 0x0f4733
              : def.theme === 'machinery'
                ? 0x16801d
                : def.theme === 'castle'
                  ? 0x120e24
                  : def.theme === 'arctic'
                    ? 0x1c78a8
                    : def.theme === 'sky'
                      ? 0xffd9c4
                      : def.theme === 'crystal'
                        ? 0x1a0c40
                        : 0xe64112;
        const seaEmissive =
          def.theme === 'volcano'
            ? 0x992004
            : def.theme === 'machinery'
              ? 0x0d5912
              : def.theme === 'sky'
                ? 0xc46b5c
                : def.theme === 'crystal'
                  ? 0x29106e
                  : 0x000000;
        const seaEmissiveInt =
          def.theme === 'volcano'
            ? 0.75
            : def.theme === 'machinery'
              ? 0.85
              : def.theme === 'sky'
                ? 0.35
                : def.theme === 'crystal'
                  ? 0.45
                  : 0;
        const seaMat = createPs1Material({
          color: seaColor,
          roughness: def.theme === 'arctic' ? 0.26 : def.theme === 'sky' ? 0.92 : 0.55,
          emissive: seaEmissive,
          emissiveIntensity: seaEmissiveInt,
        });
        const sea = new THREE.Mesh(new THREE.PlaneGeometry(380, worldLenZ, 1, 1), seaMat);
        sea.rotation.x = -Math.PI / 2;
        sea.position.set(0, -5.5, worldCenterZ);
        sea.frustumCulled = false;
        sea.receiveShadow = true;
        this.worldGroup.add(sea);

        // Distant silhouette islands / industrial towers / glaciers / sunset cloud spires / gothic spires
        const hillMat = createPs1Material({
          color:
            def.theme === 'beach'
              ? 0x1f8c36
              : def.theme === 'ruins'
                ? 0x1b633d
                : def.theme === 'machinery'
                  ? 0x3b2b20
                  : def.theme === 'castle'
                    ? 0x2b2442
                    : def.theme === 'arctic'
                      ? 0x5ca4cc
                      : def.theme === 'sky'
                        ? 0xd99e84
                        : def.theme === 'crystal'
                          ? 0x361f66
                          : 0x2b1321,
          roughness: 0.9,
        });
        const peakMat = createPs1Material({
          color:
            def.theme === 'beach'
              ? 0x3ec948
              : def.theme === 'ruins'
                ? 0x389e5a
                : def.theme === 'machinery'
                  ? 0x25cc2e
                  : def.theme === 'castle'
                    ? 0x9933ff
                    : def.theme === 'arctic'
                      ? 0xf2fcff
                      : def.theme === 'sky'
                        ? 0xffe4ad
                        : def.theme === 'crystal'
                          ? 0x45f2ff
                          : 0xff5a1f,
          emissive:
            def.theme === 'volcano'
              ? 0x992004
              : def.theme === 'machinery'
                ? 0x0d5912
                : def.theme === 'castle'
                  ? 0x3d1473
                  : def.theme === 'arctic'
                    ? 0x2a7ea6
                    : def.theme === 'sky'
                      ? 0xb85e3a
                      : def.theme === 'crystal'
                        ? 0x1180a8
                        : 0x000000,
          emissiveIntensity:
            def.theme === 'volcano' ||
            def.theme === 'machinery' ||
            def.theme === 'castle' ||
            def.theme === 'crystal'
              ? 0.6
              : def.theme === 'arctic' || def.theme === 'sky'
                ? 0.28
                : 0,
          roughness: 0.85,
        });
        let stageMinX = -10;
        let stageMaxX = 10;
        for (const plat of def.platforms) {
          const ampX = plat.kind === 'moving' && plat.moveAxis === 'x' ? Math.abs(plat.moveAmp ?? 0) : 0;
          stageMinX = Math.min(stageMinX, plat.x - plat.w / 2 - ampX);
          stageMaxX = Math.max(stageMaxX, plat.x + plat.w / 2 + ampX);
        }

        const hillStep = def.goalZ < -420 ? 34 : 18;
        const hillCount = Math.min(28, Math.max(20, Math.ceil((14 - (def.goalZ - 80)) / hillStep)));
        for (let i = 0; i < hillCount; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          const baseRadius = 13 + (i % 3) * 4;
          const baseH = 16 + (i % 4) * 5;
          const hx = side < 0 ? stageMinX - 24 - (i % 3) * 8 : stageMaxX + 24 + (i % 3) * 8;
          const hz = 14 - i * hillStep;
          if (!isSceneryPositionClear(hx, hz, baseRadius + 2.5, def)) continue;

          const hill = new THREE.Mesh(new THREE.ConeGeometry(baseRadius, baseH, 5), hillMat);
          hill.position.set(hx, 0.5, hz);
          hill.rotation.y = i * 0.7;
          this.worldGroup.add(hill);

          const cap = new THREE.Mesh(new THREE.ConeGeometry(5 + (i % 2) * 2, 6, 5), peakMat);
          cap.position.set(hx, baseH * 0.42, hz);
          cap.rotation.y = i * 0.4;
          this.worldGroup.add(cap);
        }
      }
    } else if (def.id === 'ch5-boss') {
      // Glowing fiery cloud sea below the airship blimp
      const cloudSea = new THREE.Mesh(
        new THREE.PlaneGeometry(180, 180, 1, 1),
        createPs1Material({
          color: 0xe85a14,
          emissive: 0xc43a08,
          emissiveIntensity: 0.95,
          roughness: 0.85,
        }),
      );
      cloudSea.rotation.x = -Math.PI / 2;
      cloudSea.position.set(0, -18, -10);
      cloudSea.frustumCulled = false;
      this.worldGroup.add(cloudSea);
    }

    // Platforms — subdivided every ~3 units + frustumCulled=false to prevent long-slab clipping/disappearing!
    const texByTint = {
      sand: this.textures.sand,
      grass: this.textures.grass,
      stone: def.id === 'ch2-level' ? this.textures.ruinBridge : this.textures.stone,
      wood: this.textures.wood,
      darkWood: this.textures.darkWood,
      icePlank: this.textures.icePlank,
      brokenPlank: this.textures.brokenPlank,
      obsidian: this.textures.obsidian,
      gold: this.textures.gold,
      steel: this.textures.steel,
      carpet: this.textures.carpet,
      cushion: this.textures.cushion,
      lilypad: this.textures.lilypad,
      cloverpad: this.textures.lilypad,
      log: this.textures.bark,
      redStair: this.textures.stone,
      snow: this.textures.snow,
      marble: this.textures.marble,
      crystalSlab: this.textures.crystalSlab,
    };

    const steelTrimMat = createPs1Material({ color: 0xe6a117, roughness: 0.7 });
    const redStairIronMat = createPs1Material({ color: 0x9aa6b0, roughness: 0.42, metalness: 0.4 });
    const lilyCenterMat = createPs1Material({ color: 0xffe033, roughness: 0.55 });
    const cloverPetalMat = createPs1Material({ color: 0x5bb318, map: this.textures.lilypad, roughness: 0.75 });
    const cloverCoreMat = createPs1Material({ color: 0xffd62e, roughness: 0.5 });
    const logMossMat = createPs1Material({ map: this.textures.grass, color: 0x57b825, roughness: 0.85 });
    const logBarkMat = createPs1Material({ map: this.textures.bark, color: 0x9c5526, roughness: 0.9 });

    const platformTexCache = new Map<string, THREE.Texture>();
    const platformMatCache = new Map<string, THREE.MeshStandardMaterial>();

    for (const p of def.platforms) {
      const isClover = p.tint === 'cloverpad';
      const isLily = p.tint === 'lilypad';
      const isLog = p.tint === 'log';
      const isRedStair = p.tint === 'redStair';
      const isSnow = p.tint === 'snow';
      const isMarble = p.tint === 'marble';
      const isCrystalSlab = p.tint === 'crystalSlab';
      const isHollow = p.kind === 'hollow';
      const isIce = p.kind === 'ice' || p.tint === 'icePlank';
      const isRoad = def.id === 'road-to-nowhere';
      const isRoadSandPlank = isRoad && p.tint === 'sand' && p.h < 1;
      const isRoadCliff = isRoad && p.tint === 'sand' && p.h >= 1;
      const isRoadCedarPlank = isRoad && p.tint === 'wood';
      const repX = Math.max(1, Math.round(p.w / 2.2));
      const repY = Math.max(1, Math.round(p.d / 2.2));
      const texKey = isLily || isClover
        ? 'lilypad'
        : isRoadSandPlank
          ? `creamPlank:${repX}x${repY}`
          : `${p.tint ?? 'sand'}:${repX}x${repY}`;
      let baseTex = platformTexCache.get(texKey);
      if (!baseTex) {
        if (isLily || isClover) {
          baseTex = this.textures.lilypad;
        } else {
          const srcTex = isRoadSandPlank ? this.textures.creamPlank : texByTint[p.tint ?? 'sand'];
          baseTex = srcTex.clone();
          baseTex.needsUpdate = true;
          baseTex.repeat.set(repX, repY);
        }
        platformTexCache.set(texKey, baseTex);
      }
      const isSunset = def.id === 'ch3-level';
      const isSunsetOct = isSunset && p.id.includes('oct');
      const isSunsetBowl = isSunset && p.id.includes('bowl');
      const matKey = `${texKey}:${isSunset ? 'sv' : ''}${isSunsetBowl ? 'b' : ''}${isRedStair ? 'r' : ''}${isIce ? 'i' : ''}${isSnow ? 's' : ''}${isMarble ? 'm' : ''}${isCrystalSlab ? 'c' : ''}${isRoadCliff ? 'rc' : ''}${isRoadCedarPlank ? 'rd' : ''}`;
      let mat = platformMatCache.get(matKey);
      if (!mat) {
        mat = isSunsetBowl
          ? createPs1Material({
              color: 0x4d3017,
              roughness: 0.72,
              metalness: 0.24,
            })
          : createPs1Material({
              map: baseTex,
              color: isSunset
                ? 0x7e8579
                : isRedStair
                  ? 0xd94326
                  : isSnow
                    ? 0xf4fbff
                    : isMarble
                      ? 0xfff8eb
                      : isCrystalSlab
                        ? 0xffffff
                        : isRoadCliff
                          ? 0xf7f2e6
                          : isRoadCedarPlank
                            ? 0xc95534
                            : 0xffffff,
              emissive: isRedStair
                ? 0x3b0b04
                : isIce
                  ? 0x3d8db8
                  : isSnow
                    ? 0x397fa6
                    : isMarble
                      ? 0x6e3d1a
                      : isCrystalSlab
                        ? 0x1b0e4f
                        : isRoadCliff
                          ? 0xb5afa0
                          : 0x000000,
              emissiveIntensity: isRedStair
                ? 0.35
                : isIce
                  ? 0.26
                  : isSnow
                    ? 0.22
                    : isMarble
                      ? 0.16
                      : isCrystalSlab
                        ? 0.34
                        : isRoadCliff
                          ? 0.48
                          : 0,
              roughness: isSunset ? 0.92 : isIce ? 0.22 : isCrystalSlab ? 0.32 : isSnow ? 0.52 : isMarble ? 0.38 : isLily || isClover ? 0.72 : 0.82,
            });
        platformMatCache.set(matKey, mat);
      }

      const segW = Math.min(3, Math.max(1, Math.ceil(p.w / 6)));
      const segD = Math.min(3, Math.max(1, Math.ceil(p.d / 6)));
      const geo: THREE.BufferGeometry = isHollow
        ? new THREE.BufferGeometry()
        : isSunsetBowl
          ? new THREE.CylinderGeometry(p.w * 0.56, p.w * 0.32, p.h, 8)
          : isSunsetOct
            ? new THREE.CylinderGeometry(p.w * 0.52, p.w * 0.46, p.h, 8)
            : isClover
              ? new THREE.CylinderGeometry(p.w * 0.22, p.w * 0.18, p.h * 0.9, 6)
              : isLily
                ? new THREE.CylinderGeometry(p.w * 0.52, p.w * 0.44, p.h, 10)
                : new THREE.BoxGeometry(p.w, p.h, p.d, segW, 1, segD);
      if (isLily) geo.scale(0.92, 1, 1.18);
      if (!isHollow) padBoundingSphere(geo, 1.8);
      const meshMat: THREE.Material | THREE.Material[] = isSunsetBowl
        ? [
            mat,
            createPs1Material({
              map: getPs1BrazierTopTexture(),
              color: 0xe3cb5a,
              emissive: 0x6b550a,
              emissiveIntensity: 0.48,
              roughness: 0.72,
            }),
            createPs1Material({ color: 0x202724, roughness: 0.88, metalness: 0.22 }),
          ]
        : mat;
      const mesh = new THREE.Mesh(geo, meshMat);
      mesh.position.set(p.x, p.y, p.z);
      mesh.receiveShadow = !isHollow;
      mesh.castShadow = !isHollow && (p.kind === 'moving' || p.kind === 'crumbling' || p.y > 0.8);
      this.worldGroup.add(mesh);

      if (isSunset && isSunsetBowl) {
        // Low-poly angled dark bronze rim lip hugging the saucer edge (clean single-piece silhouette)
        const saucerRim = new THREE.Mesh(
          new THREE.CylinderGeometry(p.w * 0.57, p.w * 0.53, 0.12, 8),
          createPs1Material({ color: 0x633b19, roughness: 0.65, metalness: 0.25 }),
        );
        saucerRim.position.set(0, p.h * 0.5 - 0.08, 0);
        mesh.add(saucerRim);
      } else if (isSunset) {
        const svTrimTex = this.textures.sunsetTrim.clone();
        svTrimTex.needsUpdate = true;
        svTrimTex.repeat.set(Math.max(1, Math.round(p.w / 2.2)), 1);
        const svTrimMat = createPs1Material({
          map: svTrimTex,
          color: 0xc2a890,
          roughness: 0.86,
        });
        const svMossMat = createPs1Material({
          map: this.textures.grass,
          color: 0x5ca82e,
          roughness: 0.9,
        });
        const svStoneBaseMat = createPs1Material({
          map: this.textures.stone,
          color: 0x62695e,
          roughness: 0.94,
        });

        if (isSunsetOct) {
          // Octagonal floating pillar matching Crash 1 Sunset Vista reference photo!
          const octBand = new THREE.Mesh(
            new THREE.CylinderGeometry(p.w * 0.535, p.w * 0.5, 0.72, 8),
            svTrimMat,
          );
          octBand.position.set(0, p.h * 0.5 - 0.52, 0);
          mesh.add(octBand);

          const octMoss = new THREE.Mesh(
            new THREE.CylinderGeometry(p.w * 0.54, p.w * 0.52, 0.22, 8),
            svMossMat,
          );
          octMoss.position.set(0, p.h * 0.5 - 0.08, 0);
          mesh.add(octMoss);

          const octBase = new THREE.Mesh(
            new THREE.CylinderGeometry(p.w * 0.44, p.w * 0.24, 2.2, 8),
            svStoneBaseMat,
          );
          octBase.position.set(0, -p.h * 0.5 - 1.05, 0);
          mesh.add(octBase);
        } else {
          // Bright mossy green grass lip overhang along top front/back edge
          const mossLip = new THREE.Mesh(
            new THREE.BoxGeometry(p.w + 0.16, 0.26, p.d + 0.14),
            svMossMat,
          );
          mossLip.position.set(0, p.h * 0.5 - 0.1, 0);
          mossLip.receiveShadow = true;
          mesh.add(mossLip);

          // Muted terracotta Greek-key meander frieze band on front & back faces (zero neon orange!)
          const trimBand = new THREE.Mesh(
            new THREE.BoxGeometry(p.w + 0.1, 0.58, p.d + 0.08),
            svTrimMat,
          );
          trimBand.position.set(0, p.h * 0.5 - 0.54, 0);
          mesh.add(trimBand);

          // Grounded weathered sandstone column/substructure under static ledges (never neon obsidian!)
          if (p.kind !== 'moving' && p.kind !== 'crumbling') {
            const subH = 12.0;
            const sub = new THREE.Mesh(
              new THREE.BoxGeometry(Math.max(1.2, p.w - 0.24), subH, Math.max(1.2, p.d - 0.24)),
              svStoneBaseMat,
            );
            sub.position.set(0, -p.h * 0.5 - subH * 0.5 + 0.05, 0);
            mesh.add(sub);
          }
        }
      }

      if (isHollow) {
        // Real 3D open-center broken plank frame so clouds & abyss mist show right through the center hole!
        const frameMat = createPs1Material({ map: this.textures.brokenPlank, color: 0xb88656, roughness: 0.88 });
        const railW = 0.44;
        for (const sx of [-1, 1] as const) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(railW, p.h, p.d), frameMat);
          rail.position.set(sx * (p.w * 0.5 - railW * 0.5), 0, 0);
          rail.castShadow = true;
          rail.receiveShadow = true;
          mesh.add(rail);
        }
        for (const sz of [-1, 1] as const) {
          const endBar = new THREE.Mesh(new THREE.BoxGeometry(p.w - railW * 1.4, p.h * 0.82, 0.42), frameMat);
          endBar.position.set(0, 0, sz * (p.d * 0.5 - 0.21));
          mesh.add(endBar);
          for (const bx of [-0.55, 0.55] as const) {
            const stub = new THREE.Mesh(new THREE.BoxGeometry(0.46, p.h * 0.72, 0.55), frameMat);
            stub.position.set(bx, 0, sz * (p.d * 0.5 - 0.55));
            stub.rotation.y = bx * sz * 0.28;
            mesh.add(stub);
          }
        }
      }

      if (isClover) {
        for (const [lx, lz] of [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ] as const) {
          const lobe = new THREE.Mesh(
            new THREE.CylinderGeometry(p.w * 0.30, p.w * 0.28, p.h * 0.88, 9),
            cloverPetalMat,
          );
          lobe.position.set(lx * p.w * 0.25, 0.01, lz * p.d * 0.25);
          lobe.receiveShadow = true;
          mesh.add(lobe);
        }
        const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.08, 6), cloverCoreMat);
        rosette.position.set(0, p.h / 2 + 0.02, 0);
        mesh.add(rosette);
      } else if (isLily) {
        if (def.id === 'ch2-level') {
          // Pointed golden-olive banana-leaf stem tail & central midrib ridge matching PS1 Upstream
          const stemMat = createPs1Material({ color: 0x7e8a16, roughness: 0.78 });
          const tail = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.38, 4), stemMat);
          tail.rotation.x = Math.PI / 2;
          tail.scale.set(1.0, 1.0, 0.32);
          tail.position.set(0, p.h * 0.5 - 0.04, p.d * 0.56);
          mesh.add(tail);

          const rib = new THREE.Mesh(
            new THREE.BoxGeometry(0.16, 0.06, p.d * 0.96),
            createPs1Material({ color: 0x72d932, roughness: 0.7 }),
          );
          rib.position.set(0, p.h * 0.5 + 0.02, 0.06);
          mesh.add(rib);
        } else {
          const flower = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.06, 6), lilyCenterMat);
          flower.position.set(0, p.h / 2 + 0.02, 0);
          mesh.add(flower);
        }
      } else if (isLog) {
        // Furrowed brown timber trunk + stubby side branches (arched moss + mushrooms on waterfall bridges)
        const isWfBridge = p.id === 'c2-wf1' || p.id === 'c2-is5';
        const archAmp = isWfBridge ? 0.56 : 0;
        const trunkGeo = new THREE.CylinderGeometry(p.h * 0.48, p.h * 0.50, p.d * 0.98, 10, isWfBridge ? 8 : 1);
        trunkGeo.rotateX(Math.PI / 2);
        trunkGeo.scale(p.w / Math.max(0.4, p.h), 1, 0.95);
        if (isWfBridge) {
          const pos = trunkGeo.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < pos.count; i++) {
            const zNorm = pos.getZ(i) / (p.d * 0.5);
            pos.setY(i, pos.getY(i) + Math.max(0, 1 - zNorm * zNorm) * archAmp);
          }
          trunkGeo.computeVertexNormals();
        }
        const trunk = new THREE.Mesh(trunkGeo, logBarkMat);
        trunk.position.set(0, -0.04, 0);
        trunk.receiveShadow = true;
        mesh.add(trunk);

        if (isWfBridge) {
          const mossGeo = new THREE.BoxGeometry(p.w * 0.72, 0.12, p.d * 0.96, segW, 1, Math.max(segD, 8));
          const mPos = mossGeo.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < mPos.count; i++) {
            const zNorm = mPos.getZ(i) / (p.d * 0.5);
            mPos.setY(i, mPos.getY(i) + Math.max(0, 1 - zNorm * zNorm) * archAmp);
          }
          mossGeo.computeVertexNormals();
          const mossTop = new THREE.Mesh(mossGeo, logMossMat);
          mossTop.position.set(0, p.h / 2 - 0.02, 0);
          mossTop.receiveShadow = true;
          mesh.add(mossTop);
        } else {
          // Subtle mossy edge tufts leaving the rough brown log grain clearly visible
          for (const side of [-1, 1] as const) {
            const tuft = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.1, p.d * 0.28), logMossMat);
            tuft.position.set(side * (p.w * 0.34), p.h * 0.5 - 0.02, -side * p.d * 0.28);
            mesh.add(tuft);
          }
        }

        for (const side of [-1, 1] as const) {
          const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.25, 6), logBarkMat);
          stub.position.set(side * (p.w * 0.52), 0.02, side * p.d * 0.22);
          stub.rotation.z = -side * 1.22;
          mesh.add(stub);
        }

        if (isWfBridge) {
          const shroomCapMat = createPs1Material({ color: 0xe64d6d, roughness: 0.65 });
          const shroomStemMat = createPs1Material({ color: 0xe8d9c0, roughness: 0.85 });
          const logFernMat = createPs1Material({ map: this.textures.frond, color: 0x6ce336, roughness: 0.75, side: THREE.DoubleSide });
          for (const [sx, sz] of [[-1.12, -1.6], [1.18, 1.5], [-1.08, 2.1]] as const) {
            const zNorm = sz / (p.d * 0.5);
            const archY = Math.max(0, 1 - zNorm * zNorm) * archAmp;
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.28, 5), shroomStemMat);
            stem.position.set(sx, p.h / 2 + archY + 0.08, sz);
            const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.18, 6), shroomCapMat);
            cap.position.set(sx, p.h / 2 + archY + 0.24, sz);
            mesh.add(stem, cap);
          }
          for (const [fx, fz, rotY] of [
            [-1.78, -0.9, 0.42],
            [-1.68, 1.9, 0.25],
            [1.72, -1.4, -0.35],
            [1.78, 1.1, -0.25],
          ] as const) {
            const zNorm = fz / (p.d * 0.5);
            const archY = Math.max(0, 1 - zNorm * zNorm) * archAmp;
            const frond = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.09, 0.65), logFernMat);
            frond.position.set(fx, p.h / 2 + archY + 0.18, fz);
            frond.rotation.set(0.12, rotY, fx < 0 ? 0.28 : -0.28);
            mesh.add(frond);
          }
        }
      } else if (def.id === 'ch2-level' && (p.tint === 'grass' || (p.tint === 'stone' && p.kind !== 'rideFloor' && p.d <= 5.5))) {
        const isStonePillar = p.tint === 'stone';
        const pillarH = 2.45;
        const isletBaseMat = createPs1Material({
          map: isStonePillar ? this.textures.ruinBridge : this.textures.mudBank,
          color: isStonePillar ? 0x9aa392 : 0x733b1d,
          roughness: 0.92,
        });
        const isletBase = new THREE.Mesh(
          new THREE.BoxGeometry(Math.max(0.4, p.w - 0.14), pillarH, Math.max(0.4, p.d - 0.14), segW, 1, segD),
          isletBaseMat,
        );
        isletBase.position.set(0, -p.h / 2 - pillarH * 0.5 + 0.05, 0);
        isletBase.frustumCulled = false;
        mesh.add(isletBase);

        if (isStonePillar) {
          const mossCap = new THREE.Mesh(
            new THREE.BoxGeometry(p.w + 0.08, 0.18, p.d + 0.08),
            logMossMat,
          );
          mossCap.position.set(0, p.h / 2 - 0.06, 0);
          mossCap.receiveShadow = true;
          mesh.add(mossCap);
        }
      } else if (p.tint === 'sand' && p.w >= 5.5 && def.id !== 'road-to-nowhere') {
        const bankMat = createPs1Material({ map: this.textures.grass, color: 0x82cc3b, roughness: 0.9 });
        const bankDirtMat = createPs1Material({ map: this.textures.dirtCliff, color: 0xc28a5e, roughness: 0.94 });
        for (const s of [-1, 1] as const) {
          const bank = new THREE.Mesh(
            new THREE.BoxGeometry(1.15, p.h + 0.14, p.d, 1, 1, segD),
            bankDirtMat,
          );
          bank.position.set(s * (p.w / 2 + 0.52), 0.04, 0);
          bank.receiveShadow = true;
          bank.frustumCulled = false;
          mesh.add(bank);

          const turfTop = new THREE.Mesh(
            new THREE.BoxGeometry(1.24, 0.28, p.d + 0.06, 1, 1, segD),
            bankMat,
          );
          turfTop.position.set(s * (p.w / 2 + 0.52), p.h / 2 + 0.06, 0);
          turfTop.receiveShadow = true;
          turfTop.frustumCulled = false;
          mesh.add(turfTop);
        }
      } else if (isRedStair) {
        // Riveted steel underside flange + front lip matching Stormy Ascent red staircases
        const lowerRail = new THREE.Mesh(
          new THREE.BoxGeometry(p.w + 0.14, 0.24, p.d + 0.08),
          redStairIronMat,
        );
        lowerRail.position.set(0, -p.h / 2 + 0.04, 0);
        lowerRail.frustumCulled = false;
        mesh.add(lowerRail);
      } else if (
        p.tint === 'steel' &&
        p.w >= 3.8 &&
        def.id !== 'stormy-ascent' &&
        def.id !== 'side-shadow-keep'
      ) {
        // Golden industrial catwalk bumper rails on steel grates
        for (const s of [-1, 1] as const) {
          const rail = new THREE.Mesh(
            new THREE.BoxGeometry(0.24, 0.24, p.d, 1, 1, segD),
            steelTrimMat,
          );
          rail.position.set(s * (p.w / 2 + 0.08), p.h / 2 - 0.05, 0);
          rail.frustumCulled = false;
          mesh.add(rail);
        }
      }

      // Authentic stratified dirt/stone canyon pit walls & overhanging grass skirts (omitted on river, Road to Nowhere, and bespoke arctic/sky/crystal biomes)
      if (
        def.kind !== 'boss' &&
        def.id !== 'ch2-level' &&
        def.id !== 'ch3-level' &&
        def.id !== 'road-to-nowhere' &&
        def.theme !== 'arctic' &&
        def.theme !== 'sky' &&
        def.theme !== 'crystal' &&
        p.kind !== 'moving' &&
        p.kind !== 'switchBridge' &&
        p.kind !== 'bridge'
      ) {
        const isSide2dSlab =
          def.id === 'stormy-ascent' ||
          def.id === 'side-shadow-keep' ||
          (p.w > p.d && Math.abs(p.z) > 70);
        attachCanyonPlatformVisuals(mesh, p, def.theme, this.textures, isSide2dSlab);
      }

      // Switch bridge starts as faint dotted wireframe outline until `!` Switch crate is hit
      let ghostMesh: THREE.LineSegments | null = null;
      const startsActive = p.kind !== 'switchBridge';
      if (p.kind === 'switchBridge') {
        mesh.visible = false;
        const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(p.w, p.h, p.d));
        ghostMesh = new THREE.LineSegments(
          edges,
          new THREE.LineBasicMaterial({ color: 0xaee83b, transparent: true, opacity: 0.65 }),
        );
        ghostMesh.position.set(p.x, p.y, p.z);
        ghostMesh.frustumCulled = false;
        this.worldGroup.add(ghostMesh);
      }

      const activeRideObstacles: ActiveRideObstacle[] = [];
      if (p.kind === 'driftLeaf') {
        // Distinct ribbed emerald river banana leaf with glowing golden chevron spine indicating diagonal glide
        const rvx = p.rideVecX ?? 0;
        const rvz = p.rideVecZ ?? -1;
        const dirYaw = Math.atan2(rvx, rvz);
        const leafRim = new THREE.Mesh(
          new THREE.CylinderGeometry(p.w * 0.54, p.w * 0.46, p.h * 0.6, 10),
          createPs1Material({ color: 0x3ec948, emissive: 0x16591a, emissiveIntensity: 0.3, roughness: 0.65 }),
        );
        leafRim.scale.set(0.92, 1, 1.18);
        leafRim.position.y = -0.02;
        mesh.add(leafRim);

        const arrowMat = createPs1Material({ color: 0xd9f542, emissive: 0x5c8008, emissiveIntensity: 0.45, roughness: 0.48 });
        const arrowGroup = new THREE.Group();
        arrowGroup.rotation.y = dirYaw;
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 1.8), arrowMat);
        shaft.position.set(0, p.h * 0.5 + 0.05, -0.15);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.72, 3), arrowMat);
        tip.rotation.x = Math.PI / 2;
        tip.scale.set(1, 1, 0.35);
        tip.position.set(0, p.h * 0.5 + 0.06, 0.95);
        arrowGroup.add(shaft, tip);
        mesh.add(arrowGroup);

        // Soft glowing water ripples marking diagonal glide direction
        const dotMat = createPs1Material({ color: 0x9ef78a, emissive: 0x268516, emissiveIntensity: 0.45, transparent: true, opacity: 0.45 });
        const dotGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.06, 6);
        for (let di = 1; di <= 5; di++) {
          const t = di / 6;
          const dot = new THREE.Mesh(dotGeo, dotMat);
          dot.position.set(p.x + rvx * t, p.y + 0.02, p.z + rvz * t);
          this.worldGroup.add(dot);
        }
      } else if (p.kind === 'rideFloor') {
        // Giant ancient river barge deck with glowing golden chevron trim & side bumper rails
        const railMat = createPs1Material({ color: 0xffc830, emissive: 0x995e00, emissiveIntensity: 0.48, roughness: 0.42 });
        const stripMat = createPs1Material({ color: 0x3ef0ff, emissive: 0x0b7b99, emissiveIntensity: 0.72, roughness: 0.3 });
        for (const sx of [-1, 1] as const) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, p.d + 0.2), railMat);
          rail.position.set(sx * (p.w * 0.5 - 0.21), p.h * 0.5 + 0.14, 0);
          mesh.add(rail);
        }
        const chev = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.35, 3), stripMat);
        chev.rotation.x = -Math.PI / 2;
        chev.position.set(0, p.h * 0.5 + 0.05, -p.d * 0.28);
        mesh.add(chev);

        // Build distinct color-coded 3D obstacle shapes positioned along the barge's forward travel path
        const topY = p.y + p.h * 0.5;
        const rvx = p.rideVecX ?? 0;
        const rvz = p.rideVecZ ?? -1;
        const rideLen = Math.max(0.001, Math.hypot(rvx, rvz));
        const ux = rvx / rideLen;
        const uz = rvz / rideLen;

        for (const obs of p.rideObstacles ?? []) {
          const ox = p.x + ux * obs.dist + obs.laneX;
          const oz = p.z + uz * obs.dist;
          const grp = new THREE.Group();
          grp.position.set(ox, topY, oz);

          if (obs.shape === 'dodge') {
            const wallMat = createPs1Material({
              map: this.textures.stone,
              color: obs.color ?? 0xe8482e,
              emissive: 0x701509,
              emissiveIntensity: 0.42,
              roughness: 0.52,
            });
            const body = new THREE.Mesh(new THREE.BoxGeometry(obs.w, obs.h, obs.d), wallMat);
            body.position.y = obs.h * 0.5;
            const cap = new THREE.Mesh(
              new THREE.BoxGeometry(obs.w + 0.3, 0.38, obs.d + 0.24),
              railMat,
            );
            cap.position.y = obs.h + 0.12;
            const stripe = new THREE.Mesh(
              new THREE.BoxGeometry(obs.w * 0.88, 0.36, obs.d + 0.08),
              createPs1Material({ color: 0xffd147, emissive: 0xa66200, emissiveIntensity: 0.55 }),
            );
            stripe.position.y = obs.h * 0.55;
            grp.add(body, cap, stripe);
          } else if (obs.shape === 'jump') {
            const barMat = createPs1Material({
              color: obs.color ?? 0xffc824,
              emissive: 0xa86400,
              emissiveIntensity: 0.55,
              roughness: 0.36,
            });
            const postMat = createPs1Material({ color: 0x5c4228, roughness: 0.82 });
            const beam = new THREE.Mesh(new THREE.BoxGeometry(obs.w, obs.h * 0.65, obs.d), barMat);
            beam.position.y = obs.h * 0.65;
            for (const sx of [-1, 1] as const) {
              const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, obs.h + 0.4, 6), postMat);
              post.position.set(sx * (obs.w * 0.5 - 0.32), (obs.h + 0.4) * 0.5, 0);
              grp.add(post);
            }
            const hazardChevron = new THREE.Mesh(new THREE.BoxGeometry(obs.w - 0.6, 0.22, obs.d + 0.08), createPs1Material({ color: 0xff3b2f, emissive: 0x801008, emissiveIntensity: 0.5 }));
            hazardChevron.position.y = obs.h * 0.72;
            grp.add(beam, hazardChevron);
          } else {
            // 'spin': translucent faceted crystal smash barrier — spin to shatter!
            const crysMat = createPs1Material({
              color: obs.color ?? 0x35e6ff,
              emissive: obs.color ?? 0x1680b8,
              emissiveIntensity: 0.68,
              transparent: true,
              opacity: 0.82,
              roughness: 0.18,
            });
            const shards = Math.max(4, Math.floor(obs.w / 1.55));
            const shardGeo = new THREE.OctahedronGeometry(0.85, 0);
            for (let si = 0; si < shards; si++) {
              const t = shards === 1 ? 0.5 : si / (shards - 1);
              const shard = new THREE.Mesh(shardGeo, crysMat);
              shard.scale.set(1.05, obs.h * 0.62, 0.68);
              shard.position.set(-obs.w * 0.44 + t * obs.w * 0.88, obs.h * 0.52, 0);
              shard.rotation.y = (si % 2) * 0.55;
              grp.add(shard);
            }
            const band = new THREE.Mesh(
              new THREE.BoxGeometry(obs.w, 0.24, obs.d * 0.85),
              createPs1Material({ color: 0xffffff, emissive: 0x62f2ff, emissiveIntensity: 0.75 }),
            );
            band.position.y = obs.h * 0.5;
            grp.add(band);
          }

          this.worldGroup.add(grp);
          activeRideObstacles.push({
            shape: obs.shape,
            mesh: grp,
            x: ox,
            baseY: topY,
            z: oz,
            w: obs.w,
            h: obs.h,
            d: obs.d,
            color: obs.color ?? 0x35e6ff,
            smashed: false,
          });
        }
      }

      this.platforms.push({
        def: p,
        mesh,
        ghostMesh,
        active: startsActive,
        curX: p.x,
        curY: p.y,
        curZ: p.z,
        prevX: p.x,
        prevY: p.y,
        prevZ: p.z,
        crumbleState: 'idle',
        crumbleTimer: 0,
        rideTriggered: false,
        rideProgress: 0,
        rideFinished: false,
        rideObstacles: activeRideObstacles,
      });
    }

    const preArchCount = this.worldGroup.children.length;
    if (def.kind !== 'boss') {
      this.buildStageArchitecture(def);
    }
    decorateStageWorld(def, this.textures, this.worldGroup);

    // Collect foreground decoration/wall cutout candidates for unobstructed 2D side-view camera sightlines
    if (def.cameraZones?.some((z) => z.mode === 'side2d')) {
      const boxTmp = new THREE.Box3();
      const registerCandidate = (obj: THREE.Object3D) => {
        if (obj.name === 'ps1EnvDeco') {
          for (const child of obj.children) {
            boxTmp.setFromObject(child);
            if (isFinite(boxTmp.max.y) && boxTmp.max.y > -2 && boxTmp.max.z - boxTmp.min.z < 18) {
              this.cutoutCandidates.push({
                obj: child,
                x: (boxTmp.min.x + boxTmp.max.x) * 0.5,
                z: (boxTmp.min.z + boxTmp.max.z) * 0.5,
                topY: boxTmp.max.y,
              });
            }
          }
          return;
        }
        if (obj instanceof THREE.Mesh) {
          boxTmp.setFromObject(obj);
          const spanZ = boxTmp.max.z - boxTmp.min.z;
          const height = boxTmp.max.y - boxTmp.min.y;
          if (height >= 2.2 && spanZ < 30 && isFinite(boxTmp.max.y)) {
            this.cutoutCandidates.push({
              obj,
              x: (boxTmp.min.x + boxTmp.max.x) * 0.5,
              z: (boxTmp.min.z + boxTmp.max.z) * 0.5,
              topY: boxTmp.max.y,
            });
          }
        }
      };
      for (let ci = preArchCount; ci < this.worldGroup.children.length; ci++) {
        registerCandidate(this.worldGroup.children[ci]);
      }
    }

    if (def.kind === 'platformer') {
      this.buildCorridorSectorBuckets(def, preArchCount);
      this.updateCorridorSectorCulling();
    }

    // Crates
    for (const c of def.crates) {
      const mesh = createCrateModel(c.kind, this.textures);
      mesh.position.set(c.x, c.y, c.z);
      this.worldGroup.add(mesh);
      this.crates.push({
        def: c,
        mesh,
        broken: false,
        tntActive: false,
        tntTimer: TNT_FUSE_SECONDS,
        tntTickAccum: 0,
        bounceAnim: 0,
        bounceDuration: 0.22,
        bounceAmp: 0.14,
        breakAnim: 0,
      });
    }

    // Enemies
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    });

    for (const e of def.enemies) {
      this.spawnStageEnemy(e, shadowMat);
    }

    // Hazards (boulder, crusher, slimejet, acidBarrel, firebar)
    for (const h of def.hazards) {
      const mesh = createHazardModel(h.kind, h.length ?? 4.6, this.textures);
      mesh.position.set(h.x, h.y, h.z);
      mesh.frustumCulled = false;
      this.worldGroup.add(mesh);
      this.hazards.push({
        def: h,
        mesh,
        curX: h.x,
        curY: h.y,
        curZ: h.z,
        angle: h.phase ?? 0,
        wasSlammed: false,
      });
    }

    // Wumpa Fruits
    for (const f of def.fruits) {
      const mesh = createWumpaFruitModel();
      mesh.position.set(f.x, f.y, f.z);
      this.worldGroup.add(mesh);
      this.fruits.push({
        id: f.id,
        mesh,
        x: f.x,
        y: f.y,
        z: f.z,
        collected: false,
      });
    }

    // Bonus Round Character Tokens (Tawna / N. Brio / Dr. Neo Cortex) — housed inside glowing '?' crates!
    for (const tok of def.bonusTokens ?? []) {
      const alreadyGot = this.collectedBonusTokenIds.has(tok.id);
      const mesh = createBonusTokenModel(tok.kind);
      mesh.position.set(tok.x, tok.y, tok.z);
      mesh.visible = false; // stays hidden inside the token crate until smashed open!
      this.worldGroup.add(mesh);

      // Snap token crate flush onto supporting platform right underneath tok.x/tok.z
      let platTopY = tok.y - 0.9;
      let foundPlat = false;
      let bestTop = -Infinity;
      for (const p of def.platforms) {
        if (Math.abs(tok.x - p.x) <= p.w * 0.5 + 0.35 && Math.abs(tok.z - p.z) <= p.d * 0.5 + 0.35) {
          const top = p.y + p.h * 0.5;
          if (top <= tok.y + 1.0 && top > bestTop) {
            bestTop = top;
            foundPlat = true;
          }
        }
      }
      if (foundPlat) platTopY = bestTop;

      const activeTok: ActiveBonusToken = {
        def: tok,
        mesh,
        collected: alreadyGot,
        released: false,
        x: tok.x,
        y: platTopY + 1.0,
        z: tok.z,
        popElapsed: 0,
        popDuration: 0.45,
        popStartX: tok.x,
        popStartY: platTopY + 0.55,
        popStartZ: tok.z,
        popTargetX: tok.x,
        popTargetY: platTopY + 1.15,
        popTargetZ: tok.z,
        popPeak: 2.05,
        pickupDelay: 0.42,
      };
      this.bonusTokens.push(activeTok);

      if (!alreadyGot) {
        const crateDef: CrateDef = {
          id: `tokcrate-${tok.id}`,
          kind: 'wumpa',
          x: tok.x,
          y: platTopY,
          z: tok.z,
        };
        const crateMesh = createCrateModel('wumpa', this.textures);
        crateMesh.position.set(crateDef.x, crateDef.y, crateDef.z);
        // Subtle tinted rim halo identifying which bonus character token hides inside this crate
        const glowHex = tok.kind === 'tawna' ? 0xff70b8 : tok.kind === 'brio' ? 0x4be374 : 0xffe242;
        const rimGlow = new THREE.Mesh(
          new THREE.BoxGeometry(1.16, 1.16, 1.16),
          new THREE.MeshBasicMaterial({
            color: glowHex,
            transparent: true,
            opacity: 0.24,
            wireframe: true,
          }),
        );
        rimGlow.position.y = 0.55;
        crateMesh.add(rimGlow);
        this.worldGroup.add(crateMesh);
        this.crates.push({
          def: crateDef,
          mesh: crateMesh,
          broken: false,
          tntActive: false,
          tntTimer: TNT_FUSE_SECONDS,
          tntTickAccum: 0,
          bounceAnim: 0,
          bounceDuration: 0.22,
          bounceAmp: 0.14,
          breakAnim: 0,
          bonusTokenRef: activeTok,
          skipCrateCount: true,
        });
      }
    }

    // Environment Props
    for (const prop of def.props) {
      const pMesh = createPropModel(prop, this.textures);
      this.worldGroup.add(pMesh);
    }

    // End-of-stage Warp Pad for platformer stages
    if (def.kind === 'platformer') {
      const portal = new THREE.Group();
      const goalPlat = def.platforms[def.platforms.length - 1];
      const topY = def.goalY ?? (goalPlat ? goalPlat.y + goalPlat.h / 2 : 1.8);
      portal.position.set(def.goalX ?? 0, topY, def.goalZ);

      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(1.75, 2.0, 0.28, 8),
        createPs1Material({ color: 0x3b2d54, roughness: 0.5, metalness: 0.4 }),
      );
      pad.position.y = 0.14;
      portal.add(pad);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(1.25, 1.4, 4.2, 8, 1, true),
        createPs1Material({
          color: 0x38e4ae,
          emissive: 0x00bb88,
          emissiveIntensity: 0.9,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        }),
      );
      beam.position.y = 2.2;
      beam.name = 'beam';
      portal.add(beam);

      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        createPs1Material({
          color: 0xffe066,
          emissive: 0xffaa00,
          emissiveIntensity: 0.85,
          roughness: 0.2,
          metalness: 0.5,
        }),
      );
      crystal.position.y = 2.1;
      crystal.name = 'crystal';
      portal.add(crystal);

      this.worldGroup.add(portal);
      this.goalPortal = portal;

      if (isTimeTrialStageType(def)) {
        const swPos = getStopwatchSpawnPosition(def);
        this.stopwatchPos.set(swPos.x, swPos.y, swPos.z);
        const sw = createStopwatchModel();
        sw.position.copy(this.stopwatchPos);
        sw.scale.setScalar(0.72);
        sw.visible = this.timeTrialEligible && !this.stopwatchCollected;
        this.worldGroup.add(sw);
        this.stopwatchGroup = sw;
      }
    }

    // Bespoke Boss Arena Environment + Opening Cutscene Setup
    if (def.kind === 'boss' && def.bossKind) {
      this.bossArenaEnv = createBossArenaEnvironment(def.bossKind, this.textures);
      this.worldGroup.add(this.bossArenaEnv);

      this.bossKind = def.bossKind;
      this.bossMaxHp = def.bossMaxHp ?? 4;
      this.bossHp = this.bossMaxHp;
      this.bossPhaseNum = 1;
      this.bossPhase = 'intro';
      this.bossTimer = def.bossKind === 'pinstripe' ? 1.45 : def.bossKind === 'madcap' ? 1.45 : 2.2;
      if (def.bossKind === 'kong') {
        this.bossPos.set(0, 0.3, -3.6);
      } else if (def.bossKind === 'madcap') {
        this.bossPos.set(0, 0, -5.6);
      } else if (def.bossKind === 'volt') {
        this.bossPos.set(0, 1.15, -3.2);
      } else if (def.bossKind === 'brio') {
        this.bossPos.set(0, 0, -4.3);
      } else if (def.bossKind === 'pinstripe') {
        this.bossPos.set(0, 1.44, -1.55);
      } else {
        this.bossPos.set(0, 0, -3.2);
      }
      this.bossStart.copy(this.bossPos);
      this.bossTarget.set(0, 0, 0);
      this.bossDialogue = def.bossTaunt ?? null;
      this.bossDialogueTimer = 3.8;
      this.bossTntCooldown = def.bossKind === 'kong' ? 3.8 : 0;
      this.bossComboLeft = 0;
      this.bossSubStep = 0;
      this.kongThrowCount = 0;
      this.kongSubPhase = 'flex';
      this.kongThrowTargetX = 0;
      this.pinstripeShotCooldown = 0;
      this.pinstripeBurstsLeft = 0;
      this.bossKoTimer = 0;
      this.bossKoBurstAccum = 0;
      this.brioMutated = false;

      this.bossGroup = createBossModel(def.bossKind, this.textures);
      this.bossGroup.position.copy(this.bossPos);
      this.worldGroup.add(this.bossGroup);

      this.bossShadow = new THREE.Mesh(
        new THREE.PlaneGeometry(2.8, 2.8),
        new THREE.MeshBasicMaterial({
          map: this.textures.contactShadow,
          transparent: true,
          depthWrite: false,
          opacity: 0.55,
        }),
      );
      this.bossShadow.rotation.x = -Math.PI / 2;
      this.bossShadow.position.set(
        this.bossPos.x,
        def.bossKind === 'pinstripe' ? 1.46 : 0.02,
        this.bossPos.z,
      );
      this.bossShadow.visible = def.bossKind !== 'volt';
      this.worldGroup.add(this.bossShadow);

      this.bossTelegraphRing = new THREE.Mesh(
        new THREE.RingGeometry(1.1, 1.6, 12),
        createPs1Material({
          color: 0xff3b30,
          emissive: 0xff2200,
          emissiveIntensity: 1.0,
          side: THREE.DoubleSide,
        }),
      );
      this.bossTelegraphRing.rotation.x = -Math.PI / 2;
      this.bossTelegraphRing.position.y = 0.05;
      this.bossTelegraphRing.visible = false;
      this.worldGroup.add(this.bossTelegraphRing);

      if (def.bossKind === 'pinstripe') {
        const laserGeo = new THREE.CylinderGeometry(0.055, 0.055, 1, 6, 1, false);
        laserGeo.rotateX(Math.PI / 2);
        const laserMat = new THREE.MeshBasicMaterial({
          color: 0xff2a2a,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
        });
        const laser = new THREE.Mesh(laserGeo, laserMat);
        laser.visible = false;
        laser.name = 'pinstripeLaserTelegraph';
        this.worldGroup.add(laser);
        this.pinstripeLaser = laser;
      }

      this.bossShockwaveMesh = new THREE.Mesh(
        new THREE.TorusGeometry(1.0, 0.16, 4, 14),
        createPs1Material({
          color: 0xff9f1c,
          emissive: 0xff5400,
          emissiveIntensity: 0.9,
        }),
      );
      this.bossShockwaveMesh.rotation.x = Math.PI / 2;
      this.bossShockwaveMesh.position.y = 0.25;
      this.bossShockwaveMesh.visible = false;
      this.worldGroup.add(this.bossShockwaveMesh);
    }
  }

  private buildCorridorSectorBuckets(def: StageDef, preArchCount: number): void {
    this.sectorBuckets.clear();
    this.lastSectorCenter = Number.NaN;
    const isSide2d =
      def.cameraZones?.some((z) => z.mode === 'side2d') ||
      Math.abs((def.goalX ?? 0) - def.spawn.x) > Math.abs(def.goalZ - def.spawn.z) * 1.15;
    this.sectorAxis = isSide2d ? 'x' : 'z';

    const boxTmp = new THREE.Box3();
    const registerObj = (obj: THREE.Object3D) => {
      if (obj.name === 'ps1EnvDeco') {
        for (const child of obj.children) {
          registerObj(child);
        }
        return;
      }
      boxTmp.setFromObject(obj);
      if (boxTmp.isEmpty()) return;
      const span =
        this.sectorAxis === 'x'
          ? boxTmp.max.x - boxTmp.min.x
          : boxTmp.max.z - boxTmp.min.z;
      // Always keep huge sky/water/floor spans permanently visible
      if (!Number.isFinite(span) || span > 46) return;
      const centerCoord =
        this.sectorAxis === 'x'
          ? (boxTmp.min.x + boxTmp.max.x) * 0.5
          : (boxTmp.min.z + boxTmp.max.z) * 0.5;
      const secIdx = getCorridorSectorIndex(centerCoord);
      let list = this.sectorBuckets.get(secIdx);
      if (!list) {
        list = [];
        this.sectorBuckets.set(secIdx, list);
      }
      list.push(obj);
    };

    for (let i = preArchCount; i < this.worldGroup.children.length; i++) {
      registerObj(this.worldGroup.children[i]);
    }
  }

  private updateCorridorSectorCulling(): void {
    if (this.sectorBuckets.size === 0 || this.stage.kind !== 'platformer') return;
    const coord = this.sectorAxis === 'x' ? this.playerPos.x : this.playerPos.z;
    const centerSector = getCorridorSectorIndex(coord);
    if (centerSector === this.lastSectorCenter) return;
    this.lastSectorCenter = centerSector;

    const goalOffset =
      this.sectorAxis === 'x'
        ? (this.stage.goalX ?? 0) - this.stage.spawn.x
        : this.stage.goalZ - this.stage.spawn.z;

    for (const [secIdx, objs] of this.sectorBuckets) {
      const visible = isSectorIndexVisible(
        secIdx,
        centerSector,
        goalOffset,
        this.perfProfile.sectorBackRadius,
        this.perfProfile.sectorFrontRadius,
      );
      for (let i = 0; i < objs.length; i++) {
        const obj = objs[i];
        obj.userData.sectorCulled = !visible;
        if (!visible) {
          obj.visible = false;
        } else if (!this.activeHiddenCutouts.has(obj)) {
          obj.visible = true;
        }
      }
    }
  }

  public activateTimeTrial(silent = false, forceUnlock = false): void {
    if (!isTimeTrialStageType(this.stage) || this.timeTrialActive) return;
    if (!forceUnlock && !this.timeTrialEligible) return;
    if (forceUnlock) {
      this.timeTrialEligible = true;
    }
    this.timeTrialActive = true;
    this.timeTrialClockSeconds = 0;
    this.timeTrialFreezeRemaining = 0;
    this.timeTrialCompleted = false;
    this.stopwatchCollected = true;
    if (this.stopwatchGroup) {
      this.stopwatchGroup.visible = false;
    }

    // Disable checkpoints during Time Trial
    this.checkpointReached = false;
    this.checkpointPos.set(this.stage.spawn.x, this.stage.spawn.y, this.stage.spawn.z);
    this.invisibleCheckpointTriggered = true;

    const bonusMap = assignTimeTrialCrateBonuses(
      this.crates
        .filter((c) => !c.broken && !c.bonusTokenRef && c.def.kind !== 'checkpoint')
        .map((c) => c.def),
    );

    for (const c of this.crates) {
      if (c.broken) continue;
      if (c.def.kind === 'checkpoint') {
        c.broken = true;
        c.mesh.visible = false;
        c.skipCrateCount = true;
        continue;
      }
      if (c.bonusTokenRef) continue;
      const bonus = bonusMap.get(c.def.id) ?? 0;
      if (bonus > 0) {
        c.timeBonusSeconds = bonus;
        const core = c.mesh.getObjectByName('crateCore') as THREE.Mesh | undefined;
        if (core) {
          core.material = this.timeCrateMats[bonus - 1];
        }
        for (const ch of c.mesh.children) {
          if (ch.name === 'crateRail' && ch instanceof THREE.Mesh) {
            ch.material = this.timeCrateRailMat;
          }
        }
        const gem = c.mesh.getObjectByName('floatingGem');
        if (gem) {
          gem.visible = false;
        }
      }
    }

    if (!silent) {
      this.audio.playStopwatchStart();
      this.spawnBurst(this.stopwatchPos.x, this.stopwatchPos.y, this.stopwatchPos.z, 20, 0xffe640);
      this.spawnBurst(this.stopwatchPos.x, this.stopwatchPos.y + 0.3, this.stopwatchPos.z, 12, 0x72c8ff);
      this.addTrauma(0.2);
    }
    this.emitHud();
  }

  public restartTimeTrial(): void {
    if (!this.timeTrialEligible) return;
    const savedLives = this.livesCount;
    const savedFruits = this.fruitsCount;
    this.startStage(this.stage.id, true);
    this.livesCount = savedLives;
    this.fruitsCount = savedFruits;
    this.activateTimeTrial(true);
    this.audio.playStopwatchStart();
    this.emitHud();
  }

  private updateHeroGroundShadow(): void {
    if (this.playerDeadTimer > 0) return;
    const extraBlocks: Array<{ x: number; y: number; z: number; radius: number }> = [];
    for (const b of this.brioBlocks) {
      if (b.landed && b.life > 0.15) {
        extraBlocks.push({ x: b.x, y: b.h, z: b.z, radius: b.w * 0.5 + 0.16 });
      }
    }
    if (this.stage.kind === 'boss' && this.bossKind === 'pinstripe') {
      for (const box of PINSTRIPE_COVER_BOXES) {
        extraBlocks.push({
          x: box.x,
          y: box.y + box.hh,
          z: box.z,
          radius: Math.max(box.hw, box.hd) + 0.16,
        });
      }
    }
    const res = solveGroundShadow({
      playerX: this.playerPos.x,
      playerY: this.playerPos.y,
      playerZ: this.playerPos.z,
      stageId: this.stage.id,
      platforms: this.platforms.map((p) => ({
        id: p.def.id,
        kind: p.def.kind,
        active: p.active && p.crumbleState !== 'fallen',
        curX: p.curX,
        curY: p.curY,
        curZ: p.curZ,
        w: p.def.w,
        h: p.def.h,
        d: p.def.d,
      })),
      crates: this.crates.map((c) => ({
        x: c.def.x,
        y: c.def.y,
        z: c.def.z,
        broken: c.broken,
      })),
      extraBlocks,
      onRopeGrounded: this.onRopeGrounded,
    });
    this.heroShadow.visible = res.visible;
    if (res.visible) {
      this.heroShadow.position.set(this.playerPos.x, res.y, this.playerPos.z);
      this.heroShadow.scale.setScalar(res.scale);
      const mat = this.heroShadow.material;
      if (mat instanceof THREE.MeshBasicMaterial) {
        mat.opacity = res.opacity;
      }
    }
  }

  private buildStormyAscentArchitecture(def: StageDef): void {
    const brickCanvas = document.createElement('canvas');
    brickCanvas.width = 128;
    brickCanvas.height = 128;
    const bCtx = brickCanvas.getContext('2d')!;
    bCtx.fillStyle = '#141719';
    bCtx.fillRect(0, 0, 128, 128);
    const tones = ['#3d4445', '#4c5452', '#32383a', '#59615a', '#444b4a'];
    const rowH = 16;
    for (let row = 0; row < 8; row++) {
      const y = row * rowH;
      const offset = (row % 2) * 16;
      for (let col = -1; col < 5; col++) {
        const w = 30;
        const x = col * 32 + offset;
        bCtx.fillStyle = tones[(row * 5 + col + 8) % tones.length];
        bCtx.fillRect(x + 1, y + 1, w, rowH - 2);
        // Top weathered highlight bevel + bottom shadow edge
        bCtx.fillStyle = 'rgba(195,208,192,0.16)';
        bCtx.fillRect(x + 2, y + 1, w - 2, 2);
        bCtx.fillStyle = 'rgba(8,10,12,0.34)';
        bCtx.fillRect(x + 2, y + rowH - 3, w - 2, 2);
      }
    }
    const castleBrickTex = new THREE.CanvasTexture(brickCanvas);
    castleBrickTex.wrapS = THREE.RepeatWrapping;
    castleBrickTex.wrapT = THREE.RepeatWrapping;
    castleBrickTex.repeat.set(3, 5);
    castleBrickTex.magFilter = THREE.NearestFilter;
    castleBrickTex.minFilter = THREE.NearestFilter;
    castleBrickTex.colorSpace = THREE.SRGBColorSpace;

    const wallMat = createPs1Material({
      map: castleBrickTex,
      color: 0xffffff,
      roughness: 0.9,
    });
    const trimStoneMat = createPs1Material({
      color: 0xa2aa9c,
      roughness: 0.82,
    });
    const trimDarkMat = createPs1Material({
      color: 0x525a58,
      roughness: 0.88,
    });
    const glowMat = createPs1Material({
      color: 0xffc15e,
      emissive: 0xe06d14,
      emissiveIntensity: 1.05,
      roughness: 0.35,
    });
    const darkInteriorMat = createPs1Material({
      color: 0x0c0908,
      roughness: 0.95,
    });

    // Main exterior wet stone castle wall behind the 2D course (front face at z = -1.5),
    // stepping up dynamically with every platform terrace + vertical elevator rails + red spike roller slots!
    const wallStartX = -20;
    const wallEndX = Math.max(220, (def.goalX ?? 180) + 32);
    const segW = 16;
    for (let x = wallStartX; x < wallEndX; x += segW) {
      let localMaxY = 14;
      let localMinY = -10;
      for (const p of def.platforms) {
        if (p.x + p.w * 0.5 >= x - 10 && p.x - p.w * 0.5 <= x + segW + 10) {
          const ampY = p.kind === 'moving' && p.moveAxis === 'y' ? Math.abs(p.moveAmp ?? 0) : 0;
          localMaxY = Math.max(localMaxY, p.y + p.h * 0.5 + ampY + 11.5);
          localMinY = Math.min(localMinY, p.y - p.h * 0.5 - ampY - 12);
        }
      }
      const wallTopY = localMaxY;
      const wallBotY = localMinY;
      const wallH = wallTopY - wallBotY;
      const wMesh = new THREE.Mesh(
        new THREE.BoxGeometry(segW + 0.08, wallH, 2.0, 2, 3, 1),
        wallMat,
      );
      wMesh.position.set(x + segW / 2, (wallTopY + wallBotY) * 0.5, -2.5);
      wMesh.receiveShadow = true;
      wMesh.frustumCulled = false;
      this.worldGroup.add(wMesh);

      // Castle battlement merlons along the upper wall rim
      const coping = new THREE.Mesh(
        new THREE.BoxGeometry(segW + 0.1, 0.55, 2.2),
        trimStoneMat,
      );
      coping.position.set(x + segW / 2, wallTopY + 0.2, -2.45);
      coping.frustumCulled = false;
      this.worldGroup.add(coping);

      for (let m = 0; m < 4; m++) {
        const merlon = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 1.5, 1.9),
          trimDarkMat,
        );
        merlon.position.set(x + 2.0 + m * 4.0, wallTopY + 1.2, -2.45);
        merlon.frustumCulled = false;
        this.worldGroup.add(merlon);
      }
    }

    // Bottomless black void pit plane directly underneath
    const pitSpanW = wallEndX - wallStartX + 40;
    const pitFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(pitSpanW, 28),
      this.pitVoidMat,
    );
    pitFloor.rotation.x = -Math.PI / 2;
    pitFloor.position.set((wallStartX + wallEndX) * 0.5, -14.0, 0);
    pitFloor.frustumCulled = false;
    this.worldGroup.add(pitFloor);


    const ironRailMat = createPs1Material({ color: 0x262b30, roughness: 0.52, metalness: 0.42 });
    const spikeSlotMat = createPs1Material({
      color: 0xb3261a,
      emissive: 0x5c0e06,
      emissiveIntensity: 0.65,
      roughness: 0.55,
    });

    // Vertical dark-iron elevator rail tracks behind every Steel Lift
    for (const p of def.platforms) {
      if (p.kind === 'moving' && p.moveAxis === 'y' && p.tint === 'steel') {
        const ampY = Math.abs(p.moveAmp ?? 2.0);
        const railH = ampY * 2 + 4.4;
        const backPlate = new THREE.Mesh(new THREE.BoxGeometry(1.6, railH, 0.24), darkInteriorMat);
        backPlate.position.set(p.x, p.y, -1.44);
        this.worldGroup.add(backPlate);
        for (const sx of [-0.62, 0.62] as const) {
          const track = new THREE.Mesh(new THREE.BoxGeometry(0.26, railH, 0.34), ironRailMat);
          track.position.set(p.x + sx, p.y, -1.32);
          this.worldGroup.add(track);
        }
      }
    }

    // Recessed red-lit stone wall slots behind every Spike Roller hazard
    for (const h of def.hazards) {
      if (h.kind === 'spikeRoller') {
        const isZAxis = h.axis === 'z';
        const slotW = isZAxis ? 1.8 : (h.range ?? 1.4) * 2 + 1.8;
        const slotH = 1.45;
        const redPocket = new THREE.Mesh(new THREE.BoxGeometry(slotW, slotH, 0.22), spikeSlotMat);
        redPocket.position.set(h.x, h.y, -1.40);
        this.worldGroup.add(redPocket);
        for (const sy of [-1, 1] as const) {
          const trim = new THREE.Mesh(new THREE.BoxGeometry(slotW + 0.35, 0.26, 0.36), trimStoneMat);
          trim.position.set(h.x, h.y + sy * (slotH * 0.5 + 0.1), -1.30);
          this.worldGroup.add(trim);
        }
      }
    }

    // Framed pale-limestone sockets mounted directly behind each retracting Z wall block
    for (const p of def.platforms) {
      if (p.kind === 'moving' && p.moveAxis === 'z') {
        const frameW = p.w + 1.1;
        const frameH = p.h + 1.05;
        const socketBack = new THREE.Mesh(
          new THREE.BoxGeometry(p.w + 0.2, p.h + 0.2, 0.28),
          darkInteriorMat,
        );
        socketBack.position.set(p.x, p.y, -1.44);
        this.worldGroup.add(socketBack);

        for (const sy of [-1, 1] as const) {
          const beam = new THREE.Mesh(new THREE.BoxGeometry(frameW, 0.40, 0.40), trimStoneMat);
          beam.position.set(p.x, p.y + sy * (frameH / 2 - 0.1), -1.32);
          this.worldGroup.add(beam);
        }
        for (const sx of [-1, 1] as const) {
          const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.40, frameH, 0.40), trimStoneMat);
          jamb.position.set(p.x + sx * (frameW / 2 - 0.2), p.y, -1.32);
          this.worldGroup.add(jamb);
        }
      }
    }

    // Dedicated falling storm rain-streak curtain following player X/Y in 2D plane
    const rainGroup = new THREE.Group();
    const rainMat = new THREE.MeshBasicMaterial({
      color: 0xaed0ff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const dropGeo = new THREE.BoxGeometry(0.032, 1.95, 0.032);
    for (let i = 0; i < 42; i++) {
      const drop = new THREE.Mesh(dropGeo, rainMat);
      drop.position.set(
        ((i * 37) % 24) - 10,
        ((i * 53) % 16) - 6,
        0.5 + (i % 6) * 0.8,
      );
      drop.rotation.z = 0.09;
      drop.userData.speed = 19 + (i % 5) * 2.5;
      drop.userData.baseX = drop.position.x;
      rainGroup.add(drop);
    }
    rainGroup.frustumCulled = false;
    this.worldGroup.add(rainGroup);
    this.stormRainGroup = rainGroup;
  }

  private buildSunsetVistaArchitecture(def: StageDef): void {
    // Authentic Crash 1 Sunset Vista: calm weathered olive-grey sandstone ruins & open fiery sunset vistas
    // revealing Cortex's smoking castle silhouette, drifting blimp & warm golden-olive jungle valley below!
    const reliefTex = this.textures.aztecRelief.clone();
    reliefTex.needsUpdate = true;
    reliefTex.wrapS = THREE.RepeatWrapping;
    reliefTex.wrapT = THREE.RepeatWrapping;
    reliefTex.repeat.set(2, 3);

    const templeWallMat = createPs1Material({
      map: reliefTex,
      color: 0x8a8f82,
      roughness: 0.92,
    });
    const stoneTrimMat = createPs1Material({
      map: this.textures.stone,
      color: 0x737a6d,
      roughness: 0.9,
    });
    const meanderTex = this.textures.sunsetTrim.clone();
    meanderTex.needsUpdate = true;
    meanderTex.repeat.set(4, 1);
    const meanderMat = createPs1Material({
      map: meanderTex,
      color: 0xbda38e,
      roughness: 0.86,
    });
    const mossMat = createPs1Material({
      map: this.textures.grass,
      color: 0x5aa62c,
      roughness: 0.9,
    });
    const darkRecessMat = createPs1Material({
      color: 0x161414,
      roughness: 0.98,
    });

    const startX = -30;
    const endX = Math.max(200, (def.goalX ?? 412) + 45);
    const skySpanW = endX - startX + 80;

    // 1. Panoramic fiery sunset sky backdrop tiled cleanly so Cortex's smoking castle & blimp appear clearly in open vistas
    const skyTex = this.textures.sunsetSky.clone();
    skyTex.needsUpdate = true;
    skyTex.magFilter = THREE.LinearFilter;
    skyTex.minFilter = THREE.LinearFilter;
    skyTex.wrapS = THREE.RepeatWrapping;
    skyTex.wrapT = THREE.ClampToEdgeWrapping;
    skyTex.repeat.set(Math.max(5, Math.round(skySpanW / 68)), 1);
    const skyMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(skySpanW, 82),
      new THREE.MeshBasicMaterial({
        map: skyTex,
        fog: false,
      }),
    );
    skyMesh.position.set((startX + endX) * 0.5, 24.0, -34.0);
    skyMesh.frustumCulled = false;
    this.worldGroup.add(skyMesh);

    // 2. Warm golden-olive jungle valley canopy floor deep below (NOT neon molten lava!)
    const valleyFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(skySpanW + 60, 72),
      createPs1Material({
        map: this.textures.grass,
        color: 0x5b5c26,
        emissive: 0x3b2408,
        emissiveIntensity: 0.25,
        roughness: 0.95,
      }),
    );
    valleyFloor.rotation.x = -Math.PI / 2;
    valleyFloor.position.set((startX + endX) * 0.5, -13.5, -14.0);
    valleyFloor.frustumCulled = false;
    this.worldGroup.add(valleyFloor);

    // Distant warm amber-lit misty jungle tree ridges rising gently along the valley
    const ridgeMat = createPs1Material({
      color: 0x6e591f,
      emissive: 0x382008,
      emissiveIntensity: 0.28,
      roughness: 0.92,
    });
    for (let x = startX; x < endX; x += 26) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(6.5 + (Math.abs(x) % 4), 0), ridgeMat);
      puff.scale.set(1.6, 0.72, 0.9);
      puff.position.set(x, -9.2 + ((x * 13) % 5) * 0.6, -21.0 - (Math.abs(x) % 6));
      this.worldGroup.add(puff);
    }

    // 3. Separate architectural weathered Aztec ruin bays behind key stretches — LEAVING WIDE OPEN SUNSET SKY VISTAS between them!
    const ruinBays = [
      { x0: -6, x1: 16, baseY: -3, h: 17 },    // Starting temple courtyard bay
      { x0: 42, x1: 66, baseY: 0, h: 14 },     // Synced Z-Slab Set #1 backing wall
      { x0: 110, x1: 120, baseY: 3, h: 14 },   // Mid fire causeway ruin tower
      { x0: 184, x1: 196, baseY: 13, h: 15 },  // Checkpoint 1 temple tower
      { x0: 250, x1: 262, baseY: 18, h: 14 },  // Checkpoint 2 archway bay
      { x0: 262, x1: 284, baseY: 19, h: 14 },  // Synced Z-Slab Set #2 backing wall
      { x0: 325, x1: 337, baseY: 28, h: 14 },  // Checkpoint 3 tower
      { x0: 404, x1: 424, baseY: 33, h: 17 },  // Summit goal temple sanctuary
    ];
    for (const bay of ruinBays) {
      const w = bay.x1 - bay.x0;
      const cx = (bay.x0 + bay.x1) * 0.5;
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(w, bay.h, 2.0),
        templeWallMat,
      );
      wall.position.set(cx, bay.baseY + bay.h * 0.5, -3.2);
      wall.receiveShadow = true;
      wall.frustumCulled = false;
      this.worldGroup.add(wall);

      // Muted Greek-key meander frieze near top roofline (never floating across empty sky!)
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.72, 2.2), meanderMat);
      band.position.set(cx, bay.baseY + bay.h - 1.15, -3.15);
      this.worldGroup.add(band);

      // Mossy overhanging cornice cap
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.65, 2.35), stoneTrimMat);
      cornice.position.set(cx, bay.baseY + bay.h + 0.25, -3.1);
      const mossCap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, 0.28, 2.45), mossMat);
      mossCap.position.set(cx, bay.baseY + bay.h + 0.62, -3.05);
      this.worldGroup.add(cornice, mossCap);

      // Stepped corner battlements
      for (const sx of [-1, 1] as const) {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.5, 2.0), stoneTrimMat);
        merlon.position.set(cx + sx * (w * 0.5 - 1.2), bay.baseY + bay.h + 1.3, -3.1);
        this.worldGroup.add(merlon);
      }
    }

    // 4. Flush recessed sandstone alcoves tucked cleanly behind every synced Z-extending slab
    for (const p of def.platforms) {
      if (p.kind === 'moving' && p.moveAxis === 'z') {
        const frameW = p.w + 0.6;
        const frameH = p.h + 0.55;
        const recess = new THREE.Mesh(
          new THREE.BoxGeometry(p.w + 0.15, p.h + 0.15, 0.24),
          darkRecessMat,
        );
        recess.position.set(p.x, p.y, -2.05);
        this.worldGroup.add(recess);

        for (const sy of [-1, 1] as const) {
          const lintel = new THREE.Mesh(
            new THREE.BoxGeometry(frameW, 0.3, 0.36),
            stoneTrimMat,
          );
          lintel.position.set(p.x, p.y + sy * (frameH * 0.5), -1.96);
          this.worldGroup.add(lintel);
        }
        for (const sx of [-1, 1] as const) {
          const jamb = new THREE.Mesh(
            new THREE.BoxGeometry(0.28, frameH, 0.34),
            stoneTrimMat,
          );
          jamb.position.set(p.x + sx * (frameW * 0.5 - 0.12), p.y, -1.96);
          this.worldGroup.add(jamb);
        }
      }
    }
  }

  private buildUpTheCreekArchitecture(def: StageDef): void {
    // Deep enclosed jungle river gorge & dark ink-emerald rapids matching PS1 Upstream
    this.scene.background = new THREE.Color(0x05140e);
    this.scene.fog = new THREE.Fog(0x05140e, 24, 64);

    this.textures.riverWater.repeat.set(1, 1);
    const riverMat = createPs1Material({
      map: this.textures.riverWater,
      color: 0xffffff,
      emissive: 0x02120d,
      emissiveIntensity: 0.22,
      roughness: 0.45,
    });
    this.textures.shoreFoam.repeat.set(1, 1);
    const shoreFoamMat = createPs1Material({
      map: this.textures.shoreFoam,
      color: 0xffffff,
      emissive: 0x1d5f6e,
      emissiveIntensity: 0.35,
      roughness: 0.36,
    });
    this.textures.mudBank.repeat.set(1, 1);
    const mudMat = createPs1Material({ map: this.textures.mudBank, color: 0xa64e20, roughness: 0.92 });
    const bankGrassMat = createPs1Material({ map: this.textures.grass, color: 0x3b8a28, roughness: 0.9 });
    const fernMat = createPs1Material({ map: this.textures.frond, roughness: 0.78, side: THREE.DoubleSide });
    const pinkLeafMat = createPs1Material({ color: 0xd9387a, emissive: 0x3b081d, emissiveIntensity: 0.25, side: THREE.DoubleSide });
    const rockMat = createPs1Material({ map: this.textures.stone, color: 0x58665c, roughness: 0.92 });

    // 3 Stepped River Tiers matching getCreekRiverSurfaceY(z) + elevated plunge cascades!
    const tiers = [
      { zStart: 18, zEnd: -57.2, waterY: 1.05 },
      { zStart: -59.2, zEnd: -150.6, waterY: -0.92 },
      { zStart: -152.6, zEnd: Math.min(-292, def.goalZ - 48), waterY: -2.42 },
    ];

    for (const tier of tiers) {
      const len = tier.zStart - tier.zEnd;
      const centerZ = (tier.zStart + tier.zEnd) * 0.5;
      const segZ = Math.max(8, Math.round(len / 4));

      const riverGeo = new THREE.PlaneGeometry(24.0, len, 4, segZ);
      riverGeo.rotateX(-Math.PI / 2);
      const rUv = riverGeo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < rUv.count; i++) {
        rUv.setXY(i, rUv.getX(i) * 3.2, rUv.getY(i) * (len / 9.2));
      }
      const riverMesh = new THREE.Mesh(riverGeo, riverMat);
      riverMesh.position.set(0, tier.waterY, centerZ);
      riverMesh.frustumCulled = false;
      riverMesh.receiveShadow = true;
      this.worldGroup.add(riverMesh);

      for (const side of [-1, 1] as const) {
        const foamGeo = new THREE.PlaneGeometry(2.65, len, 3, segZ);
        foamGeo.rotateX(-Math.PI / 2);
        const fPos = foamGeo.attributes.position as THREE.BufferAttribute;
        const fUv = foamGeo.attributes.uv as THREE.BufferAttribute;
        for (let i = 0; i < fPos.count; i++) {
          const wz = fPos.getZ(i) + centerZ;
          const wave = Math.sin(wz * 0.065 + side * 0.7) * 1.05;
          fPos.setX(i, fPos.getX(i) + wave);
          const uX = side < 0 ? 1 - fUv.getX(i) : fUv.getX(i);
          fUv.setXY(i, uX, fUv.getY(i) * (len / 8.2));
        }
        foamGeo.computeVertexNormals();
        const foamMesh = new THREE.Mesh(foamGeo, shoreFoamMat);
        foamMesh.position.set(side * 8.1, tier.waterY + 0.015, centerZ);
        foamMesh.frustumCulled = false;
        this.worldGroup.add(foamMesh);

        const mudGeo = new THREE.PlaneGeometry(5.8, len, 2, segZ);
        mudGeo.rotateX(-Math.PI / 2);
        mudGeo.rotateZ(side * 0.52);
        const mPos = mudGeo.attributes.position as THREE.BufferAttribute;
        const mUv = mudGeo.attributes.uv as THREE.BufferAttribute;
        for (let i = 0; i < mPos.count; i++) {
          const wz = mPos.getZ(i) + centerZ;
          const wave = Math.sin(wz * 0.065 + side * 0.7) * 1.05;
          mPos.setX(i, mPos.getX(i) + wave);
          mUv.setXY(i, mUv.getX(i) * 4.0, mUv.getY(i) * (len / 9.2));
        }
        mudGeo.computeVertexNormals();
        const mudSlope = new THREE.Mesh(mudGeo, mudMat);
        mudSlope.position.set(side * 11.4, tier.waterY + 1.17, centerZ);
        mudSlope.frustumCulled = false;
        mudSlope.receiveShadow = true;
        this.worldGroup.add(mudSlope);

        const bankTop = new THREE.Mesh(new THREE.BoxGeometry(11.0, 2.8, len, 1, 1, 8), bankGrassMat);
        bankTop.position.set(side * 18.2, tier.waterY + 2.15, centerZ);
        bankTop.frustumCulled = false;
        this.worldGroup.add(bankTop);
      }
    }

    // 2 Full-Width Roaring Waterfall Drops under the Elevated Mossy Log Bridges (matching image_b753fc2b.png!)
    this.textures.waterfall.repeat.set(2.4, 2.2);
    const waterfallCurtainMat = createPs1Material({
      map: this.textures.waterfall,
      color: 0xdffbff,
      emissive: 0x3ec8e0,
      emissiveIntensity: 0.52,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
    });
    const splashFoamMat = createPs1Material({
      color: 0xf0fdff,
      emissive: 0x8ceeff,
      emissiveIntensity: 0.5,
      roughness: 0.35,
    });

    const waterfalls = [
      { wfZ: -58.5, topY: 1.05, botY: -0.92 },
      { wfZ: -152.0, topY: -0.92, botY: -2.42 },
    ];
    for (const wf of waterfalls) {
      const dropH = wf.topY - wf.botY + 0.9;
      const midY = (wf.topY + wf.botY) * 0.5 + 0.15;

      // Full-width roaring vertical waterfall curtain descending under the mossy log bridge!
      const mainCurtain = new THREE.Mesh(new THREE.PlaneGeometry(21.4, dropH * 1.45, 5, 4), waterfallCurtainMat);
      mainCurtain.position.set(0, midY, wf.wfZ - 0.5);
      mainCurtain.rotation.x = -0.34;
      this.worldGroup.add(mainCurtain);

      // Upper crest lip & roaring plunge-pool foam shelf below
      const crestLip = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.32, 1.8, 4, 1, 1), splashFoamMat);
      crestLip.position.set(0, wf.topY - 0.04, wf.wfZ + 0.9);
      this.worldGroup.add(crestLip);

      const plungeFoam = new THREE.Mesh(new THREE.BoxGeometry(21.6, 0.42, 4.2, 5, 1, 2), splashFoamMat);
      plungeFoam.position.set(0, wf.botY + 0.1, wf.wfZ - 2.3);
      this.worldGroup.add(plungeFoam);

      // Translucent sunlit mist cloud sheet hovering over the plunge pool
      const mistMat = createPs1Material({
        color: 0xe6fbff,
        emissive: 0x62d9eb,
        emissiveIntensity: 0.42,
        transparent: true,
        opacity: 0.44,
        side: THREE.DoubleSide,
      });
      const mistSheet = new THREE.Mesh(new THREE.PlaneGeometry(20.2, 2.2), mistMat);
      mistSheet.position.set(0, wf.botY + 1.05, wf.wfZ - 2.1);
      mistSheet.rotation.x = -0.22;
      this.worldGroup.add(mistSheet);

      for (let bp = -8; bp <= 8; bp += 2) {
        const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(0.88, 0), splashFoamMat);
        mound.scale.set(1.5, 0.55, 1.3);
        mound.position.set(bp * 1.05, wf.botY + 0.22, wf.wfZ - 2.1 - (Math.abs(bp) % 3) * 0.45);
        this.worldGroup.add(mound);
      }

      for (const side of [-1, 1] as const) {
        const cliffLedge = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 0), rockMat);
        cliffLedge.scale.set(1.3, 2.2, 1.4);
        cliffLedge.position.set(side * 10.6, wf.topY + 1.85, wf.wfZ + 0.2);
        this.worldGroup.add(cliffLedge);

        const chute = new THREE.Mesh(new THREE.PlaneGeometry(4.4, dropH * 1.9, 1, 2), waterfallCurtainMat);
        chute.position.set(side * 8.4, midY + 1.15, wf.wfZ - 0.2);
        chute.rotation.y = -side * (Math.PI * 0.42);
        chute.rotation.z = side * 0.14;
        this.worldGroup.add(chute);
      }
    }

    // Moss-draped high temple stone archways framing the Up The Creek river gorge + shimmering current streaks
    const templeArchMat = createPs1Material({ map: this.textures.stone, color: 0x627359, roughness: 0.9 });
    const archTrimMat = createPs1Material({ map: this.textures.grass, color: 0x458f2b, roughness: 0.88 });
    const currentStreakMat = createPs1Material({
      color: 0xaef7ff,
      emissive: 0x2ca9c9,
      emissiveIntensity: 0.36,
      transparent: true,
      opacity: 0.52,
    });
    for (const az of [-22, -112, -214] as const) {
      const wy = getCreekRiverSurfaceY(az);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(24.8, 1.55, 2.2), templeArchMat);
      lintel.position.set(0, wy + 8.4, az);
      const mossTop = new THREE.Mesh(new THREE.BoxGeometry(25.2, 0.55, 2.4), archTrimMat);
      mossTop.position.set(0, wy + 9.25, az);
      this.worldGroup.add(lintel, mossTop);
      for (const side of [-1, 1] as const) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(2.1, 8.6, 2.2), templeArchMat);
        pier.position.set(side * 11.4, wy + 4.3, az);
        this.worldGroup.add(pier);
      }
    }
    for (let z = 4; z >= def.goalZ - 16; z -= 14) {
      const wy = getCreekRiverSurfaceY(z);
      const streak = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 6.4), currentStreakMat);
      streak.rotation.x = -Math.PI / 2;
      streak.position.set(((Math.abs(z) % 28 === 0) ? -1 : 1) * 3.8, wy + 0.03, z);
      this.worldGroup.add(streak);
    }

    // Overhanging left-bank magenta/pink tropical foliage + right-bank wide banana-palm ferns scaled to each river terrace
    for (let z = 6; z >= def.goalZ - 12; z -= 6) {
      const bankY = getCreekRiverSurfaceY(z) + 1.45;
      for (const side of [-1, 1] as const) {
        const waveOffset = Math.sin(z * 0.055 + side * 0.7) * 0.9;
        const cluster = new THREE.Group();
        cluster.position.set(side * 10.8 + waveOffset, bankY, z);
        for (let fi = 0; fi < 4; fi++) {
          const isPink = side < 0 && fi % 2 === 0 && Math.abs(z) % 12 === 0;
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.92), isPink ? pinkLeafMat : fernMat);
          leaf.position.set(side * -0.5, 0.25 + fi * 0.16, (fi - 1.5) * 0.52);
          leaf.rotation.z = side * (0.18 + fi * 0.1);
          leaf.rotation.y = (fi - 1.5) * 0.34 * side;
          cluster.add(leaf);
        }
        if (Math.abs(z) % 12 === 0) {
          const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 0), rockMat);
          boulder.scale.set(1.2, 0.85, 1.15);
          boulder.position.set(side * -0.5, -0.35, 0.4);
          cluster.add(boulder);
        }
        this.worldGroup.add(cluster);
      }
    }

    // 12 Fluttering golden-black PS1 river dragonflies hovering above the water
    const dfBodyMat = createPs1Material({ color: 0xf4c41c, roughness: 0.45 });
    const dfStripeMat = createPs1Material({ color: 0x161614, roughness: 0.7 });
    const dfWingMat = createPs1Material({
      color: 0xe6fbff,
      emissive: 0x7be0f5,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 12; i++) {
      const df = new THREE.Group();
      const bx = (i % 2 === 0 ? -1 : 1) * (2.6 + (i % 3) * 1.4);
      const bz = -6 - i * 21.5;
      const by = getCreekRiverSurfaceY(bz) + 2.0 + (i % 3) * 0.25;
      df.position.set(bx, by, bz);

      const thorax = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.34), dfBodyMat);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.55), dfStripeMat);
      tail.position.z = 0.42;
      df.add(thorax, tail);

      const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.22), dfWingMat);
      wingL.rotation.x = -Math.PI / 2;
      wingL.position.set(-0.42, 0.08, -0.02);
      const wingR = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.22), dfWingMat);
      wingR.rotation.x = -Math.PI / 2;
      wingR.position.set(0.42, 0.08, -0.02);
      df.add(wingL, wingR);

      this.worldGroup.add(df);
      this.creekDragonflies.push({
        group: df,
        wingL,
        wingR,
        baseX: bx,
        baseY: by,
        baseZ: bz,
        phase: i * 1.17,
        speed: 1.4 + (i % 3) * 0.35,
      });
    }
  }

  private buildRoadToNowhereArchitecture(def: StageDef): void {
    // 1. Blinding bright white-cream cloud sea & soft overcast horizon sky veil (matching PS1 Road to Nowhere)
    const brightCloudMat = createPs1Material({
      color: 0xffffff,
      emissive: 0xeef3f8,
      emissiveIntensity: 0.88,
      roughness: 0.95,
    });
    const puffCloudMat = createPs1Material({
      color: 0xf7fafe,
      emissive: 0xdde6f0,
      emissiveIntensity: 0.68,
      roughness: 0.92,
    });
    const overcastBandMat = createPs1Material({
      color: 0x6f7f91,
      emissive: 0x526173,
      emissiveIntensity: 0.42,
      roughness: 0.96,
      side: THREE.DoubleSide,
    });

    const cloudFloor = new THREE.Mesh(new THREE.PlaneGeometry(320, 460, 1, 1), brightCloudMat);
    cloudFloor.rotation.x = -Math.PI / 2;
    cloudFloor.position.set(0, -10.5, -170);
    cloudFloor.frustumCulled = false;
    this.worldGroup.add(cloudFloor);

    const cloudMid = new THREE.Mesh(new THREE.PlaneGeometry(260, 440, 1, 1), puffCloudMat);
    cloudMid.rotation.x = -Math.PI / 2;
    cloudMid.position.set(0, -6.2, -170);
    cloudMid.frustumCulled = false;
    this.worldGroup.add(cloudMid);

    // Overcast upper cloud canopy framing the bright white mist horizon
    const skyOvercast = new THREE.Mesh(new THREE.PlaneGeometry(340, 440, 1, 1), overcastBandMat);
    skyOvercast.rotation.x = Math.PI / 2;
    skyOvercast.position.set(0, 17.5, -170);
    skyOvercast.frustumCulled = false;
    this.worldGroup.add(skyOvercast);

    // Subtle warm rocky peaks & cloud billows peeking up through the bright mist + distant Cortex spire!
    const mistPeakMat = createPs1Material({
      map: this.textures.sand,
      color: 0xa87d5a,
      emissive: 0x6e5440,
      emissiveIntensity: 0.35,
      roughness: 0.94,
    });
    for (let z = 14; z >= -365; z -= 18) {
      for (const side of [-1, 1] as const) {
        const cragH = 8.5 + (Math.abs(z) % 3) * 3.2;
        const crag = new THREE.Mesh(
          new THREE.ConeGeometry(4.2 + (Math.abs(z) % 2) * 1.4, cragH, 5),
          mistPeakMat,
        );
        crag.position.set(side * (14.5 + (Math.abs(z) % 4) * 3.2), -5.4, z);
        crag.rotation.y = z * 0.25;
        this.worldGroup.add(crag);

        const bank = new THREE.Mesh(new THREE.DodecahedronGeometry(5.2, 0), brightCloudMat);
        bank.scale.set(2.1, 0.48, 1.8);
        bank.position.set(side * 10.2, -5.0 - (Math.abs(z) % 2) * 0.9, z - 7);
        this.worldGroup.add(bank);
      }
    }

    // Distant hazy orange-tan Cortex Castle spire silhouetted far in upper-left misty sky (matching Rtn1/Rtn3)
    const spireMat = createPs1Material({
      color: 0xd9ad84,
      emissive: 0xc29e7e,
      emissiveIntensity: 0.72,
      roughness: 0.92,
    });
    spireMat.fog = false;
    for (const sz of [-155, -315] as const) {
      const spireGroup = new THREE.Group();
      spireGroup.position.set(-34, 6.2, sz);
      const spireCore = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.2, 16, 6), spireMat);
      const spireTop = new THREE.Mesh(new THREE.ConeGeometry(1.8, 5.8, 6), spireMat);
      spireTop.position.y = 10.2;
      const spireRing = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.75, 1.4), spireMat);
      spireRing.position.y = 4.0;
      spireGroup.add(spireCore, spireTop, spireRing);
      this.worldGroup.add(spireGroup);
    }

    // 2. Start Pad Iconic Props (Rtn1_7d88768f.webp): Chalky rock skirt + "DANGER" signboard + twin tilted mossy totem monoliths
    const cliffChalkMat = createPs1Material({
      map: this.textures.sand,
      color: 0xebe0c5,
      emissive: 0x4f4739,
      emissiveIntensity: 0.2,
      roughness: 0.9,
    });
    const mossMonolithMat = createPs1Material({
      map: this.textures.stone,
      color: 0x6f8550,
      roughness: 0.88,
    });
    const monolithCapMat = createPs1Material({
      map: this.textures.stone,
      color: 0x9eb8c7,
      roughness: 0.8,
    });
    const postWoodMat = createPs1Material({ map: this.textures.darkWood, color: 0x613619, roughness: 0.88 });
    const ropeMat = createPs1Material({ map: this.textures.rope, color: 0xebd08a, roughness: 0.78 });
    const crossTieMat = createPs1Material({ map: this.textures.rope, color: 0xd6b46b, roughness: 0.82 });

    // Start "DANGER" wooden post sign on right edge behind paired wooden crates
    const dangerPost = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.25, 0.18), postWoodMat);
    dangerPost.position.set(2.05, 1.05, -0.35);
    dangerPost.rotation.z = -0.14;
    const dangerBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.96, 0.12),
      createPs1Material({ map: this.textures.dangerSign, color: 0xffffff, roughness: 0.85 }),
    );
    dangerBoard.position.set(2.18, 1.98, -0.32);
    dangerBoard.rotation.set(0.06, -0.22, -0.12);
    this.worldGroup.add(dangerPost, dangerBoard);

    // Twin tilted mossy-stone monolith sentinels flanking the bridge mouth on rtn-start
    for (const sx of [-1, 1] as const) {
      const monolith = new THREE.Group();
      monolith.position.set(sx * 2.48, 0.0, -4.15);
      monolith.rotation.z = -sx * 0.16;
      const baseBlock = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.8, 1.35), mossMonolithMat);
      baseBlock.position.y = 1.4;
      const capBlock = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.65, 1.1), monolithCapMat);
      capBlock.position.y = 3.0;
      const carvedEye = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 1.42), postWoodMat);
      carvedEye.position.set(-sx * 0.06, 1.95, 0);
      monolith.add(baseBlock, capBlock, carvedEye);
      this.worldGroup.add(monolith);
    }

    // 3. Mid-Bridge Chalk/Stone Tower Foundations + Tall Twin Rope-Wrapped Timber Anchor Posts (Rtn3_06126561.webp)
    const towerStoneMat = createPs1Material({ map: this.textures.stone, color: 0x9aa8a6, roughness: 0.88 });
    for (const p of def.platforms) {
      if ((p.tint !== 'stone' && p.tint !== 'sand') || p.h < 1 || p.kind === 'switchBridge') continue;
      const topY = p.y + p.h * 0.5;
      const baseCol = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(5.4, p.w - 0.5), 11, Math.max(8.5, p.d - 0.8)),
        p.tint === 'sand' ? cliffChalkMat : towerStoneMat,
      );
      baseCol.position.set(p.x, topY - 6.5, p.z);
      baseCol.frustumCulled = false;
      this.worldGroup.add(baseCol);

      // Tall paired timber rope-anchor pylons on mid-bridge towers (matching Rtn3_06126561.webp!)
      if (p.z < -10 && p.z > -320) {
        for (const sx of [-1, 1] as const) {
          for (const sz of [-1, 1] as const) {
            const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 2.75, 7), postWoodMat);
            pylon.position.set(p.x + sx * (ROAD_ROPE_OFFSET_X + 0.14), topY + 1.28, p.z + sz * 1.4);
            pylon.rotation.z = -sx * 0.14;
            pylon.castShadow = true;
            this.worldGroup.add(pylon);

            const ropeCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.38, 7), ropeMat);
            ropeCollar.position.set(p.x + sx * (ROAD_ROPE_OFFSET_X + 0.24), topY + 2.02, p.z + sz * 1.4);
            ropeCollar.rotation.z = -sx * 0.14;
            this.worldGroup.add(ropeCollar);
          }
        }
      }
    }

    // 4. Double-Tier Suspension Rope Railings (Upper Handrail Ropes + Lower Plank-Edge Ropes + Side Cross-Ties!)
    for (const span of ROAD_BRIDGE_SPANS) {
      const spanLen = span.zMax - span.zMin;
      const segs = Math.max(10, Math.round(spanLen / 3.4));

      for (const side of [-1, 1] as const) {
        const upperX = side * ROAD_ROPE_OFFSET_X;
        const lowerX = side * 1.92;
        const upperPts: THREE.Vector3[] = [];
        const lowerPts: THREE.Vector3[] = [];
        for (let i = 0; i <= segs; i++) {
          const z = THREE.MathUtils.lerp(span.zMax, span.zMin, i / segs);
          const u = i / segs;
          const upperY = getRoadRopeSurfaceY(span, z);
          const lowerY = span.deckY + 0.14 - Math.sin(u * Math.PI) * (ROAD_ROPE_SAG * 0.55);
          upperPts.push(new THREE.Vector3(upperX, upperY, z));
          lowerPts.push(new THREE.Vector3(lowerX, lowerY, z));
        }

        // Upper braided handrail rope (walkable via the iconic Rope-Walk Exploit!)
        for (let i = 0; i < upperPts.length - 1; i++) {
          const a = upperPts[i];
          const b = upperPts[i + 1];
          const segDist = a.distanceTo(b);
          const ropeSeg = new THREE.Mesh(
            new THREE.CylinderGeometry(0.115, 0.115, segDist + 0.05, 6),
            ropeMat,
          );
          ropeSeg.position.copy(a).add(b).multiplyScalar(0.5);
          ropeSeg.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            b.clone().sub(a).normalize(),
          );
          ropeSeg.castShadow = true;
          ropeSeg.frustumCulled = false;
          this.worldGroup.add(ropeSeg);

          // Lower edge rope running beside planks
          const la = lowerPts[i];
          const lb = lowerPts[i + 1];
          const lDist = la.distanceTo(lb);
          const lowerSeg = new THREE.Mesh(
            new THREE.CylinderGeometry(0.075, 0.075, lDist + 0.05, 5),
            crossTieMat,
          );
          lowerSeg.position.copy(la).add(lb).multiplyScalar(0.5);
          lowerSeg.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            lb.clone().sub(la).normalize(),
          );
          lowerSeg.frustumCulled = false;
          this.worldGroup.add(lowerSeg);

          // Diagonal suspension cross-tie connecting upper rope -> lower rope
          const tieStart = a;
          const tieEnd = lb;
          const tieDist = tieStart.distanceTo(tieEnd);
          const tie = new THREE.Mesh(
            new THREE.CylinderGeometry(0.032, 0.032, tieDist, 4),
            crossTieMat,
          );
          tie.position.copy(tieStart).add(tieEnd).multiplyScalar(0.5);
          tie.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            tieEnd.clone().sub(tieStart).normalize(),
          );
          tie.frustumCulled = false;
          this.worldGroup.add(tie);
        }

        // Guardrail anchor posts along each span
        const postCount = Math.max(4, Math.round(spanLen / 12));
        for (let pi = 0; pi <= postCount; pi++) {
          const pz = THREE.MathUtils.lerp(span.zMax, span.zMin, pi / postCount);
          const py = getRoadRopeSurfaceY(span, pz);
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.25, 0.24), postWoodMat);
          post.position.set(upperX + side * 0.08, py - 0.44, pz);
          post.castShadow = true;
          this.worldGroup.add(post);
        }
      }
    }
  }

  private buildCrystalCavernArchitecture(def: StageDef): void {
    const magentaShardMat = createPs1Material({
      color: 0xff52dc,
      emissive: 0xa61692,
      emissiveIntensity: 0.72,
      roughness: 0.3,
    });
    const cyanShardMat = createPs1Material({
      color: 0x45f2ff,
      emissive: 0x1278a8,
      emissiveIntensity: 0.72,
      roughness: 0.3,
    });

    const maxX = Math.max(160, (def.goalX ?? 148) + 26);

    // Glowing subterranean crystal clusters spanning the cavern depth
    for (let x = -12; x <= maxX; x += 16) {
      const approxY = Math.min(14.5, Math.max(0, (x / maxX) * 14.5));
      const shardA = new THREE.Mesh(new THREE.ConeGeometry(1.4, 7.2, 5), x % 32 === 0 ? magentaShardMat : cyanShardMat);
      shardA.position.set(x - 1.2, approxY + 1.0, -13.5);
      shardA.rotation.z = 0.22;
      const shardB = new THREE.Mesh(new THREE.ConeGeometry(1.1, 5.4, 5), x % 32 === 0 ? cyanShardMat : magentaShardMat);
      shardB.position.set(x + 1.8, approxY + 0.4, -14.5);
      shardB.rotation.z = -0.28;
      this.worldGroup.add(shardA, shardB);
    }

    // Distant luminous cavern floor below with tiled geode rock
    const floorTex = this.textures.crystalRock.clone();
    floorTex.needsUpdate = true;
    floorTex.repeat.set(Math.max(12, Math.round((maxX + 120) / 8)), 10);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(maxX + 120, 90),
      createPs1Material({ map: floorTex, color: 0x997aff, emissive: 0x1f0a4d, emissiveIntensity: 0.45, roughness: 0.65 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(maxX * 0.5, -12, -8);
    this.worldGroup.add(floor);
  }

  private buildStageArchitecture(def: StageDef): void {
    if (def.id === 'stormy-ascent') {
      this.buildStormyAscentArchitecture(def);
      return;
    }
    if (def.id === 'road-to-nowhere') {
      this.buildRoadToNowhereArchitecture(def);
      return;
    }
    if (def.id === 'ch2-level') {
      this.buildUpTheCreekArchitecture(def);
      return;
    }
    if (def.id === 'side-shadow-keep') {
      this.buildCrystalCavernArchitecture(def);
      return;
    }
    if (def.id === 'ch3-level') {
      this.buildSunsetVistaArchitecture(def);
      return;
    }
    if (def.theme === 'sky') {
      // Open golden-pink sunset cloud citadel: keep sides wide open so floating clouds & sunset sky shine through!
      const skyTurnZ = def.cameraZones?.find((z) => z.mode === 'side2d')?.corridorZ ?? -174;
      const cloudMat = createPs1Material({
        color: 0xffe4d1,
        emissive: 0xc26e5c,
        emissiveIntensity: 0.34,
        roughness: 0.9,
      });
      for (let z = 12; z >= def.goalZ - 32; z -= 24) {
        if (Math.abs(z - skyTurnZ) < 16) continue;
        for (const side of [-1, 1] as const) {
          const puff = new THREE.Mesh(
            new THREE.BoxGeometry(11 + (Math.abs(z) % 5), 2.4, 14),
            cloudMat,
          );
          puff.position.set(
            (z < skyTurnZ ? (def.goalX ?? 0) : 0) + side * (16 + (Math.abs(z) % 7)),
            -2.8 + Math.sin(z * 0.12) * 1.1,
            z,
          );
          this.worldGroup.add(puff);
        }
      }
      return;
    }
    const side2dZones = (def.cameraZones ?? [])
      .filter((z) => z.mode === 'side2d')
      .sort((a, b) => (b.corridorZ ?? -86) - (a.corridorZ ?? -86));
    const isIndoor = def.theme === 'toxic' || def.theme === 'machinery' || def.theme === 'castle' || def.theme === 'crystal';
    const isToxic = def.theme === 'toxic';
    const wallMargin = isIndoor ? 2.4 : 3.2;
    const minWallX = isIndoor ? 7.6 : 8.6;

    const wallTex = (
      def.theme === 'toxic'
        ? this.textures.toxicWall
        : def.theme === 'machinery'
          ? this.textures.rustedWall
          : def.theme === 'arctic'
            ? this.textures.glacierWall
            : def.theme === 'crystal'
              ? this.textures.crystalRock
              : def.theme === 'volcano' || def.theme === 'castle'
                ? this.textures.obsidian
                : this.textures.stone
    ).clone();
    wallTex.needsUpdate = true;
    wallTex.repeat.set(3, 2);

    const wallMat = createPs1Material({
      map: wallTex,
      color:
        def.theme === 'beach'
          ? 0xba8f5c
          : def.theme === 'ruins'
            ? 0x738564
            : def.theme === 'castle'
              ? 0x453a66
              : def.theme === 'arctic'
                ? 0xb8ebff
                : def.theme === 'crystal'
                  ? 0x3b2a6e
                  : def.theme === 'volcano'
                    ? 0x3b2420
                    : 0xffffff,
      roughness: def.theme === 'arctic' ? 0.38 : 0.88,
    });
    const trimMat = createPs1Material({
      color:
        def.theme === 'toxic'
          ? 0x2ee614
          : def.theme === 'volcano'
            ? 0xff4500
            : def.theme === 'castle'
              ? 0x9933ff
              : def.theme === 'machinery'
                ? 0xe6a117
                : def.theme === 'arctic'
                  ? 0x80ecff
                  : def.theme === 'crystal'
                    ? 0xff49d8
                    : def.theme === 'ruins'
                      ? 0xe6c15a
                      : 0x2d8a3e,
      emissive:
        def.theme === 'toxic'
          ? 0x18a808
          : def.theme === 'volcano'
            ? 0xb82200
            : def.theme === 'castle'
              ? 0x4b1288
              : def.theme === 'arctic'
                ? 0x1f82a8
                : def.theme === 'crystal'
                  ? 0x9c1284
                  : 0x000000,
      emissiveIntensity:
        def.theme === 'toxic' ||
        def.theme === 'volcano' ||
        def.theme === 'castle' ||
        def.theme === 'crystal'
          ? 0.78
          : def.theme === 'arctic'
            ? 0.32
            : 0,
      roughness: 0.75,
    });
    const roofMat = createPs1Material({
      map: this.textures.rustedWall,
      color: 0x1a2621,
      roughness: 0.86,
    });
    const segLen = def.goalZ < -420 ? 22 : 14;
    const wallH = isToxic ? 11.4 : isIndoor ? 8.8 : 6.4;
    let wallSeq = 0;

    const grassCapMat =
      def.theme === 'beach' || def.theme === 'ruins'
        ? createPs1Material({ map: this.textures.grass, roughness: 0.88 })
        : null;

    const isMachinery = def.theme === 'machinery';
    const isCastle = def.theme === 'castle';
    const furnaceGlowMat = isMachinery
      ? createPs1Material({ color: 0xff922b, emissive: 0xd9480f, emissiveIntensity: 0.92, roughness: 0.4 })
      : null;
    const steamPipeMat = isMachinery
      ? createPs1Material({ map: this.textures.steel, color: 0x6c757d, roughness: 0.52, metalness: 0.45 })
      : null;
    const acidVatGlassMat = isToxic
      ? createPs1Material({
          color: 0x51ff2e,
          emissive: 0x1ee614,
          emissiveIntensity: 0.9,
          transparent: true,
          opacity: 0.86,
          roughness: 0.25,
        })
      : null;
    const torchFlameMat = isCastle
      ? createPs1Material({ color: 0xffb733, emissive: 0xff6b00, emissiveIntensity: 1.0, roughness: 0.3 })
      : null;
    const lancetGlowMat = isCastle
      ? createPs1Material({ color: 0x8f5bff, emissive: 0x5218cc, emissiveIntensity: 0.78, roughness: 0.4 })
      : null;

    const addWallSegment = (wx: number, wy: number, wz: number, bw: number, bh: number, bd: number) => {
      wallSeq += 1;
      const heightVar = isIndoor ? 0 : ((wallSeq % 3) - 1) * 1.45;
      const effH = Math.max(4.4, bh + heightVar);
      // Clean solid corridor wall geometry (no holes in the walls across any level)
      const wallGeo = new THREE.BoxGeometry(bw, effH, bd, 1, 1, 1);
      padBoundingSphere(wallGeo, 2.0);
      const wall = new THREE.Mesh(wallGeo, wallMat);
      wall.position.set(wx, wy + heightVar * 0.45, wz);
      wall.receiveShadow = true;
      this.worldGroup.add(wall);

      if (grassCapMat) {
        const capGeo = new THREE.BoxGeometry(bw + 0.7, 0.9, bd + 0.35);
        padBoundingSphere(capGeo, 2.0);
        const cap = new THREE.Mesh(capGeo, grassCapMat);
        cap.position.set(wx, wall.position.y + effH / 2 + 0.3, wz);
        this.worldGroup.add(cap);
      } else {
        const ledgeGeo = new THREE.BoxGeometry(bw + 0.3, 0.42, bd + 0.1);
        padBoundingSphere(ledgeGeo, 2.0);
        const ledge = new THREE.Mesh(ledgeGeo, trimMat);
        ledge.position.set(wx, wall.position.y + (isToxic ? -1.4 : effH * 0.24), wz);
        this.worldGroup.add(ledge);
      }

      const inwardSign = wx < 0 ? 1 : -1;
      const alongZ = bd > bw;

      // Bespoke PS1 architectural reliefs on Heavy Machinery, Toxic Waste, and Cortex Castle walls
      if (isMachinery && furnaceGlowMat && steamPipeMat && alongZ) {
        const faceX = wx + inwardSign * (bw * 0.5 + 0.08);
        if (wallSeq % 2 === 0) {
          const ventFrame = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.6, 3.2), roofMat);
          ventFrame.position.set(faceX, wy - 0.15, wz);
          const furnaceCore = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.9, 2.4), furnaceGlowMat);
          furnaceCore.position.set(faceX + inwardSign * 0.04, wy - 0.15, wz);
          this.worldGroup.add(ventFrame, furnaceCore);
        }
        const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, effH, 6), steamPipeMat);
        riser.position.set(faceX + inwardSign * 0.2, wall.position.y, wz + bd * 0.36);
        this.worldGroup.add(riser);
      } else if (isToxic && acidVatGlassMat && alongZ && wallSeq % 2 === 1) {
        const faceX = wx + inwardSign * (bw * 0.5 + 0.55);
        const vat = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 3.8, 8), acidVatGlassMat);
        vat.position.set(faceX, wy + 0.4, wz);
        const vatCapTop = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.36, 8), roofMat);
        vatCapTop.position.set(faceX, wy + 2.35, wz);
        const vatCapBot = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.36, 8), roofMat);
        vatCapBot.position.set(faceX, wy - 1.55, wz);
        this.worldGroup.add(vat, vatCapTop, vatCapBot);
      } else if (isCastle && torchFlameMat && lancetGlowMat && alongZ) {
        const faceX = wx + inwardSign * (bw * 0.5 + 0.08);
        // Gothic lancet stained-violet window slit
        const windowSlit = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.1, 0.78), lancetGlowMat);
        windowSlit.position.set(faceX, wall.position.y + 1.15, wz);
        this.worldGroup.add(windowSlit);
        // Iron wall sconce + flickering orange torch flame
        if (wallSeq % 2 === 0) {
          const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.65, 0.22), roofMat);
          bracket.position.set(faceX + inwardSign * 0.2, wall.position.y - 0.15, wz + bd * 0.25);
          const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), torchFlameMat);
          flame.scale.set(0.85, 1.45, 0.85);
          flame.position.set(faceX + inwardSign * 0.32, wall.position.y + 0.42, wz + bd * 0.25);
          this.worldGroup.add(bracket, flame);
        }
        // Crenellated obsidian battlement merlon crowning the wall segment
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.35, 1.05, bd * 0.46), wallMat);
        merlon.position.set(wx, wall.position.y + effH * 0.5 + 0.5, wz);
        this.worldGroup.add(merlon);
      }
    };

    const voidY = isToxic ? -3.15 : -4.4;

    const placeWallRunZ = (wx: number, zStart: number, zEnd: number, wy: number, bh: number) => {
      const total = zStart - zEnd;
      if (total <= 0.5) return;
      const count = Math.max(1, Math.ceil(total / segLen));
      const pieceD = total / count;
      for (let i = 0; i < count; i++) {
        const cz = zStart - (i + 0.5) * pieceD;
        addWallSegment(wx, wy, cz, 1.8, bh, pieceD + 0.08);
      }
    };

    const placeWallRunX = (xMin: number, xMax: number, wz: number, wy: number, bh: number) => {
      const total = xMax - xMin;
      if (total <= 0.5) return;
      const count = Math.max(1, Math.ceil(total / segLen));
      const pieceW = total / count;
      for (let i = 0; i < count; i++) {
        const cx = xMin + (i + 0.5) * pieceW;
        addWallSegment(cx, wy, wz, pieceW + 0.08, bh, 1.8);
      }
    };

    // Build each Z-corridor segment and its 2D turn independently so multi-turn stages never have walls slicing across paths
    interface SegBounds {
      zStart: number;
      zEnd: number;
      centerX: number;
      minX: number;
      maxX: number;
      wL: number;
      wR: number;
    }

    const segBounds: SegBounds[] = [];
    for (let si = 0; si <= side2dZones.length; si++) {
      const prevZone = si > 0 ? side2dZones[si - 1] : null;
      const nextZone = si < side2dZones.length ? side2dZones[si] : null;
      const zStart = prevZone ? (prevZone.corridorZ ?? -86) - 5.0 : 5;
      const zEnd = nextZone ? (nextZone.corridorZ ?? -86) + 4.6 : def.goalZ - 12;

      const segPlats = def.platforms.filter((p) => p.z <= zStart + 1.5 && p.z >= zEnd - 1.5);
      const minX = segPlats.reduce((m, p) => Math.min(m, p.x - p.w / 2), si === 0 ? -4.5 : (def.goalX ?? 0) - 4.5);
      const maxX = segPlats.reduce((m, p) => Math.max(m, p.x + p.w / 2), si === 0 ? 4.5 : (def.goalX ?? 0) + 4.5);
      const centerX = segPlats.length > 0 ? (minX + maxX) * 0.5 : (si === 0 ? 0 : (def.goalX ?? 0));
      const wL = Math.min(centerX - minWallX, minX - wallMargin);
      const wR = Math.max(centerX + minWallX, maxX + wallMargin);
      segBounds.push({ zStart, zEnd, centerX, minX, maxX, wL, wR });
    }

    for (let si = 0; si < segBounds.length; si++) {
      const seg = segBounds[si];
      const prevZone = si > 0 ? side2dZones[si - 1] : null;
      const nextZone = si < side2dZones.length ? side2dZones[si] : null;
      const enterDir = prevZone?.dir2d ?? 0;
      const exitDir = nextZone?.dir2d ?? 0;
      const prevBackZ = prevZone ? (prevZone.corridorZ ?? -86) - 5.0 : 5;
      const prevFrontZ = prevZone ? (prevZone.corridorZ ?? -86) + 4.6 : 5;
      const nextBackZ = nextZone ? (nextZone.corridorZ ?? -86) - 5.0 : def.goalZ - 12;
      const nextFrontZ = nextZone ? (nextZone.corridorZ ?? -86) + 4.6 : def.goalZ - 12;

      const leftZStart = prevZone ? (enterDir > 0 ? prevBackZ : prevFrontZ) : seg.zStart;
      const leftZEnd = nextZone ? (exitDir < 0 ? nextFrontZ : nextBackZ) : seg.zEnd;
      const rightZStart = prevZone ? (enterDir < 0 ? prevBackZ : prevFrontZ) : seg.zStart;
      const rightZEnd = nextZone ? (exitDir > 0 ? nextFrontZ : nextBackZ) : seg.zEnd;
      const wy = si === 0 ? 1.2 : 3.6;
      const bh = si === 0 ? wallH : wallH + 1.5;

      placeWallRunZ(seg.wL, leftZStart, leftZEnd, wy, bh);
      placeWallRunZ(seg.wR, rightZStart, rightZEnd, wy, bh);

      const voidZStart = si === 0 ? 14 : prevBackZ + 6;
      const voidZEnd = nextZone ? nextBackZ - 6 : def.goalZ - 20;
      const voidW = isToxic ? Math.max(7.2, seg.maxX - seg.minX + 0.4) : Math.max(24, seg.wR - seg.wL + 22);
      const voidMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(voidW, Math.max(10, voidZStart - voidZEnd)),
        this.pitVoidMat,
      );
      voidMesh.rotation.x = -Math.PI / 2;
      voidMesh.position.set(isToxic ? seg.centerX : (seg.wL + seg.wR) * 0.5, voidY, (voidZStart + voidZEnd) * 0.5);
      voidMesh.frustumCulled = false;
      this.worldGroup.add(voidMesh);

      if (isToxic || isMachinery) {
        const total = Math.max(1, seg.zStart - seg.zEnd);
        const count = Math.max(1, Math.ceil(total / segLen));
        const pieceD = total / count;
        const spanX = seg.wR - seg.wL + 2.4;
        const cx = (seg.wL + seg.wR) * 0.5;
        const roofY = isToxic ? (si === 0 ? 8.6 : 11.4) : (si === 0 ? 8.4 : 10.8);
        for (let i = 0; i < count; i++) {
          const z = seg.zStart - (i + 0.5) * pieceD;
          if (isToxic) {
            const ceilGeo = new THREE.BoxGeometry(spanX, 0.9, pieceD + 0.08, 1, 1, 1);
            padBoundingSphere(ceilGeo, 2.0);
            const ceiling = new THREE.Mesh(ceilGeo, roofMat);
            ceiling.position.set(cx, roofY, z);
            this.worldGroup.add(ceiling);
          }

          const ribGeo = new THREE.BoxGeometry(spanX, 0.75, 1.15);
          padBoundingSphere(ribGeo, 1.5);
          const rib = new THREE.Mesh(ribGeo, wallMat);
          rib.position.set(cx, roofY - 0.8, z);
          this.worldGroup.add(rib);

          const lightBarGeo = new THREE.BoxGeometry(spanX * 0.42, 0.24, 0.48);
          padBoundingSphere(lightBarGeo, 1.5);
          const lightBar = new THREE.Mesh(
            lightBarGeo,
            isMachinery && furnaceGlowMat ? furnaceGlowMat : trimMat,
          );
          lightBar.position.set(cx, roofY - 1.24, z);
          this.worldGroup.add(lightBar);
        }
      }

      if (nextZone) {
        const turnZ = nextZone.corridorZ ?? -86;
        const dir2d = nextZone.dir2d ?? 1;
        const nextSeg = segBounds[si + 1];
        const backXMin = dir2d > 0 ? seg.wL - 0.9 : nextSeg.wR - 0.9;
        const backXMax = dir2d > 0 ? nextSeg.wL + 0.9 : seg.wR + 0.9;
        placeWallRunX(backXMin, backXMax, nextBackZ, 2.2, wallH);

        const voidXMin = Math.min(seg.wL, nextSeg.wL);
        const voidXMax = Math.max(seg.wR, nextSeg.wR);
        const voidTurn = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.max(24, voidXMax - voidXMin) + 22.0, isToxic ? 4.4 : nextFrontZ - nextBackZ + 14.0),
          this.pitVoidMat,
        );
        voidTurn.rotation.x = -Math.PI / 2;
        voidTurn.position.set((voidXMin + voidXMax) * 0.5, voidY, turnZ);
        voidTurn.frustumCulled = false;
        this.worldGroup.add(voidTurn);

        if (isToxic) {
          const hSpan = voidXMax - voidXMin;
          const hCount = Math.max(1, Math.ceil(hSpan / segLen));
          const pieceW = hSpan / hCount;
          for (let i = 0; i < hCount; i++) {
            const x = voidXMin + (i + 0.5) * pieceW;
            const hoodGeo = new THREE.BoxGeometry(pieceW + 0.08, 0.9, 6.4);
            padBoundingSphere(hoodGeo, 2.0);
            const hood = new THREE.Mesh(hoodGeo, roofMat);
            hood.position.set(x, 9.2, turnZ - 1.8);
            this.worldGroup.add(hood);

            const barGeo = new THREE.BoxGeometry(Math.min(4.2, pieceW * 0.5), 0.22, 0.45);
            padBoundingSphere(barGeo, 1.5);
            const lightBar = new THREE.Mesh(barGeo, trimMat);
            lightBar.position.set(x, 8.7, turnZ - 0.6);
            this.worldGroup.add(lightBar);
          }
        }
      }
    }
  }

  private spawnStageEnemy(e: EnemyDef, sharedShadowMat?: THREE.MeshBasicMaterial): void {
    const shadowMat =
      sharedShadowMat ??
      new THREE.MeshBasicMaterial({
        map: this.textures.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.48,
      });

    const variant =
      e.kind === 'labThrower' && this.stage.id === 'stormy-ascent' ? 'castle' : 'default';
    const mesh = createEnemyModel(e.kind, this.textures, variant);
    mesh.position.set(e.x, e.y, e.z);
    this.worldGroup.add(mesh);

    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), shadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(e.x, e.y + 0.02, e.z);
    this.worldGroup.add(sh);

    this.enemies.push({
      def: e,
      mesh,
      shadow: sh,
      x: e.x,
      y: e.y,
      z: e.z,
      baseX: e.x,
      baseZ: e.z,
      alive: true,
      koTimer: 0,
      koVel: new THREE.Vector3(),
    });
  }

  private spawnBurst(x: number, y: number, z: number, count: number, colorHex: number): void {
    _color.setHex(colorHex);
    const scaledCount =
      this.perfProfile.tier === 'low'
        ? Math.max(3, Math.ceil(count * 0.5))
        : this.perfProfile.tier === 'balanced'
          ? Math.max(4, Math.ceil(count * 0.72))
          : count;
    const poolLimit = Math.max(1, this.activeParticleCount);
    for (let i = 0; i < scaledCount; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % poolLimit;
      slot.active = true;
      slot.x = x;
      slot.y = y + 0.3;
      slot.z = z;
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const speed = 2.8 + Math.random() * 4.5;
      slot.vx = Math.cos(angle) * speed;
      slot.vy = 3.5 + Math.random() * 5.2;
      slot.vz = Math.sin(angle) * speed;
      slot.maxLife = 0.38 + Math.random() * 0.28;
      slot.life = slot.maxLife;
      slot.scale = 0.8 + Math.random() * 0.8;
      slot.color.copy(_color);
    }
  }

  private addTrauma(amount: number): void {
    if (!this.options.cameraShake) return;
    this.trauma = Math.min(1, this.trauma + amount);
  }

  private scheduleNextTick(): void {
    if (this.disposed || document.hidden) {
      this.frameId = 0;
      return;
    }
    if (this.backgroundSuspended) {
      this.isTimeoutId = true;
      this.frameId = window.setTimeout(this.tick, 110);
      return;
    }
    if (!this.renderer || this.contextLost) {
      this.isTimeoutId = true;
      this.frameId = window.setTimeout(this.tick, 120);
      return;
    }
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        this.isTimeoutId = true;
        const poll = () => {
          if (this.disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            this.frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            this.frameId = window.setTimeout(this.tick, 80);
          }
        };
        this.frameId = window.setTimeout(poll, 5);
        return;
      }
      this.isTimeoutId = true;
      this.frameId = window.setTimeout(this.tick, 80);
      return;
    }
    this.isTimeoutId = false;
    this.frameId = requestAnimationFrame(this.tick);
  }

  private pollGamepad(dt: number): void {
    const pad = this.getActiveGamepad();
    if (!pad) {
      this.resetGamepadState();
      return;
    }

    const snap = readGamepadSnapshot(pad);
    this.gpMoveX = snap.moveX;
    this.gpMoveZ = snap.moveZ;

    const modalOpen = Boolean(document.querySelector('[role="dialog"]'));
    const inMenu =
      this.screen === 'title' ||
      this.screen === 'paused' ||
      this.screen === 'gameover' ||
      modalOpen;

    // Pause/resume on Start when actively playing or paused (without sub-modal open)
    if (snap.start && !this.gpPrevStart) {
      if (this.screen === 'playing' && !modalOpen) {
        this.audio.unlock();
        this.setScreenState('paused');
        this.gpPrevStart = snap.start;
        this.gpPrevJump = snap.jump;
        this.gpPrevSpin = snap.spin;
        this.gpPrevHudPeek = snap.hudPeek;
        this.gpPrevConfirm = snap.confirm;
        this.gpPrevBack = snap.back;
        this.gpPrevSelect = snap.select;
        return;
      } else if (this.screen === 'paused' && !modalOpen) {
        this.audio.unlock();
        this.setScreenState('playing');
        this.gpPrevStart = snap.start;
        this.gpPrevJump = snap.jump;
        this.gpPrevSpin = snap.spin;
        this.gpPrevHudPeek = snap.hudPeek;
        this.gpPrevConfirm = snap.confirm;
        this.gpPrevBack = snap.back;
        this.gpPrevSelect = snap.select;
        return;
      } else if (this.screen === 'cutscene') {
        this.audio.unlock();
        this.stopIntroCutscene();
      } else if (inMenu) {
        this.audio.unlock();
        this.dispatchSyntheticKey('Enter', 'Enter');
      }
    }

    if (
      this.screen === 'cutscene' &&
      ((snap.confirm && !this.gpPrevConfirm) ||
        (snap.back && !this.gpPrevBack) ||
        (snap.spin && !this.gpPrevSpin) ||
        (snap.select && !this.gpPrevSelect))
    ) {
      this.audio.unlock();
      this.stopIntroCutscene();
    } else if (inMenu) {
      const dir = stepGamepadMenuRepeat(this.gpMenuRepeat, pickMenuDirection(snap), dt);
      if (dir === 'up') this.dispatchSyntheticKey('ArrowUp', 'ArrowUp');
      else if (dir === 'down') this.dispatchSyntheticKey('ArrowDown', 'ArrowDown');
      else if (dir === 'left') this.dispatchSyntheticKey('ArrowLeft', 'ArrowLeft');
      else if (dir === 'right') this.dispatchSyntheticKey('ArrowRight', 'ArrowRight');

      if (snap.confirm && !this.gpPrevConfirm) {
        this.audio.unlock();
        this.dispatchSyntheticKey('Enter', 'Enter');
      } else if ((snap.back && !this.gpPrevBack) || (snap.select && !this.gpPrevSelect)) {
        this.audio.unlock();
        this.dispatchSyntheticKey('Escape', 'Escape');
      }
    } else {
      // Clear repeat state while actively playing
      this.gpMenuRepeat.activeDir = null;
      this.gpMenuRepeat.timer = 0;
      this.gpMenuRepeat.repeating = false;

      if (this.screen === 'playing' && this.playerDeadTimer <= 0 && this.levelClearTimer <= 0) {
        if (snap.jump && !this.gpPrevJump) {
          this.audio.unlock();
          this.jumpJustPressed = true;
          this.jumpHeld = true;
        } else if (!snap.jump && this.gpPrevJump) {
          this.jumpHeld = false;
          this.jumpJustReleased = true;
        }
        if (snap.hudPeek && !this.gpPrevHudPeek) {
          this.audio.unlock();
          this.dispatchSyntheticKey('KeyY', 'y');
        }
        const spinWithoutTriangle = snap.spin && !snap.hudPeek;
        if (spinWithoutTriangle && !this.gpPrevSpin) {
          this.audio.unlock();
          this.spinJustPressed = true;
        }
      }
    }

    this.gpPrevJump = snap.jump;
    this.gpPrevSpin = snap.spin && !snap.hudPeek;
    this.gpPrevHudPeek = snap.hudPeek;
    this.gpPrevConfirm = snap.confirm;
    this.gpPrevBack = snap.back;
    this.gpPrevSelect = snap.select;
    this.gpPrevStart = snap.start;
  }

  private tick = (): void => {
    this.frameId = 0;
    if (this.disposed || document.hidden) return;
    if (this.backgroundSuspended) {
      this.pollGamepad(0.05);
      this.scheduleNextTick();
      return;
    }
    const now = performance.now();
    const rawDt = (now - this.lastNow) / 1000;
    this.lastNow = now;
    const dt = clampDt(rawDt);

    if (!this.isSoftwareGl && this.screen === 'playing' && this.perfProfile.tier !== 'high') {
      const adapt = stepAdaptiveScaler(this.adaptiveScaler, rawDt * 1000, true);
      if (adapt.changed) {
        this.applyInternalResolution(adapt.scale);
      }
    }

    this.totalTime += dt;
    this.pollGamepad(dt);

    if (this.loadingHold) {
      this.updateCamera(dt);
      if (this.renderer && !this.contextLost) {
        this.renderer.render(this.scene, this.camera);
      }
      this.scheduleNextTick();
      return;
    }

    if (this.screen === 'title') {
      this.fixedAccum = 0;
      this.updateTitleDiorama(dt);
    } else if (this.screen === 'cutscene') {
      this.fixedAccum = 0;
      this.updateCutscene(dt);
    } else if (this.screen === 'playing') {
      const stepped = stepFixedAccumulator(this.fixedAccum, dt);
      this.fixedAccum = stepped.remainder;
      for (let i = 0; i < stepped.steps; i++) {
        this.updatePlaying(FIXED_TIMESTEP_SECONDS);
        if (this.screen !== 'playing') {
          this.fixedAccum = 0;
          break;
        }
      }
    } else if (this.screen === 'gameover' && this.victory) {
      this.fixedAccum = 0;
      this.updateVictoryChamber(dt);
    } else {
      this.fixedAccum = 0;
    }

    if (this.blackoutPhase !== 'none') {
      this.updateBlackoutTransition(dt);
    }

    this.updateParticles(dt);
    this.updateExplosions(dt);
    this.updateExtraLifeTokens(dt);
    if (this.renderer && !this.contextLost) {
      this.renderer.render(this.scene, this.camera);
    }
    this.scheduleNextTick();
  };

  private startBlackoutTransition(target: 'respawn' | 'boss_reset' | 'game_over'): void {
    if (this.blackoutPhase !== 'none') return;
    this.blackoutTarget = target;
    this.blackoutPhase = 'fadeOut';
    this.blackoutTimer = 0;
    this.blackoutSwapped = false;
    this.blackoutOpacity = 0;
    this.clearInputs();
    this.audio.setMusicActive(false);
    this.emitHud();
  }

  private performBlackoutSwap(): void {
    const target = this.blackoutTarget;
    if (target === 'game_over') {
      this.completeStage(false);
    } else if (target === 'boss_reset') {
      const savedFruits = this.fruitsCount;
      const savedLives = this.livesCount;
      const savedElapsed = this.elapsedSeconds;
      this.blackoutPreserving = true;
      this.startStage(this.stage.id, true);
      this.blackoutPreserving = false;
      this.fruitsCount = savedFruits;
      this.livesCount = savedLives;
      this.elapsedSeconds = savedElapsed;
      this.invulnTimer = 1.6;
    } else if (this.timeTrialActive) {
      this.blackoutPreserving = true;
      this.restartTimeTrial();
      this.blackoutPreserving = false;
      this.invulnTimer = 1.25;
      this.audio.setMusicActive(true);
    } else {
      this.invulnTimer = 1.6;
      this.resetPlayerToSpawn();
      this.audio.setMusicActive(true);
    }
    this.emitHud();
  }

  private updateBlackoutTransition(dt: number): void {
    const res = stepBlackoutTransition({
      phase: this.blackoutPhase,
      timer: this.blackoutTimer,
      swapped: this.blackoutSwapped,
      dt,
    });
    this.blackoutPhase = res.phase;
    this.blackoutTimer = res.timer;
    this.blackoutSwapped = res.swapped;
    const opacityChanged = Math.abs(res.opacity - this.blackoutOpacity) > 0.004;
    this.blackoutOpacity = res.opacity;
    if (res.shouldSwap) {
      this.performBlackoutSwap();
    } else if (opacityChanged || res.phase === 'none') {
      this.emitHud();
    }
  }

  private updateCutscene(dt: number): void {
    if (!this.introCutscene) {
      this.stopIntroCutscene();
      return;
    }
    const mediaT = this.audio.getIntroCurrentTime();
    if (mediaT !== null && mediaT !== this.lastIntroMediaTime) {
      this.lastIntroMediaTime = mediaT;
      this.cutsceneElapsed = mediaT;
    } else {
      this.cutsceneElapsed += dt;
      this.audio.syncCutsceneClockFallback(this.cutsceneElapsed);
    }
    const cue = this.introCutscene.update(this.cutsceneElapsed, this.camera);
    this.onCutsceneEffects?.(cue.effects);
    const sky = cue.skyHex ?? 0x000000;
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.setHex(sky);
    }
    const fog = this.scene.fog as THREE.Fog | null;
    if (fog) {
      fog.color.setHex(sky);
      const isExterior = Boolean(cue.exteriorShot);
      fog.near = cue.fogNear ?? (isExterior ? 26 : 6.5);
      fog.far = cue.fogFar ?? (isExterior ? 62 : 18.5);
    }
    const realAudioPlaying = this.audio.isIntroAudioPlaying();
    if (cue.glassShatter) {
      if (!realAudioPlaying) {
        this.audio.playGlassShatter();
      }
    }
    if (cue.audioCue && !realAudioPlaying) {
      this.audio.playCutsceneCue(cue.audioCue);
    }
    if (cue.caption !== this.cutsceneCaption || cue.speaker !== this.cutsceneSpeaker) {
      this.cutsceneCaption = cue.caption;
      this.cutsceneSpeaker = cue.speaker;
      this.emitHud();
    }
    if (this.cutsceneElapsed >= INTRO_CUTSCENE_DURATION) {
      this.stopIntroCutscene();
    }
  }

  private updateCrashGlbPose(input: CrashPoseInput, dt: number, dampSpeed = 18): void {
    if (!this.heroRig.glbRig) return;
    applyCrashGlbPose(this.heroRig.glbRig, computeCrashGlbPose(input), dt, dampSpeed);
  }

  private animateWumpaSprite(
    mesh: THREE.Object3D,
    time: number,
    phase: number,
    baseScale = 0.92,
    tumbleRot?: number,
  ): void {
    const sprite = mesh.getObjectByName('wumpaSprite') as THREE.Sprite | undefined;
    if (!sprite || !(sprite.material instanceof THREE.SpriteMaterial)) {
      mesh.rotation.y += 0.04;
      return;
    }
    if (tumbleRot !== undefined) {
      sprite.material.rotation = tumbleRot;
      sprite.scale.set(baseScale, baseScale, 1);
    } else {
      const pulse = Math.sin(time * 4.4 + phase);
      sprite.material.rotation = Math.sin(time * 2.8 + phase) * 0.11;
      sprite.scale.set(baseScale * (1 + pulse * 0.045), baseScale * (1 - pulse * 0.045), 1);
    }
  }

  private updateTitleDiorama(dt: number): void {
    // Animate title Bandicoot gently breathing & wiggling head in bottom-right foreground
    this.heroRig.headGroup.rotation.y = Math.sin(this.totalTime * 1.6) * 0.24 - 0.15;
    this.heroRig.headGroup.rotation.z = Math.sin(this.totalTime * 2.1) * 0.06;
    this.heroRig.bodyGroup.position.y = Math.sin(this.totalTime * 3.0) * 0.04;
    this.heroRig.leftArm.rotation.z = Math.sin(this.totalTime * 2.2) * 0.08;
    this.heroRig.rightArm.rotation.z = -Math.sin(this.totalTime * 2.2) * 0.08;
    this.updateCrashGlbPose({ state: 'title', time: this.totalTime, expr: 'grin' }, dt, 10);

    for (const e of this.enemies) {
      if (!e.alive) continue;
      const t = this.totalTime * (e.def.speed ?? 2.2) + (e.def.phase ?? 0);
      e.x = e.baseX + Math.sin(t * 0.7) * (e.def.patrolRange ?? 2.2);
      e.mesh.position.set(e.x, e.y, e.z);
      e.shadow.position.set(e.x, e.y + 0.02, e.z);
    }
    for (const f of this.fruits) {
      f.mesh.position.y = f.y + Math.sin(this.totalTime * 3 + f.z) * 0.12;
      this.animateWumpaSprite(f.mesh, this.totalTime, f.z, 0.92);
    }
  }

  private updatePlaying(dt: number): void {
    this.trauma = Math.max(0, this.trauma - dt * 2.1);

    // Freeze ALL world/hazard/enemy/platform/boss/ambient animations while a death animation is playing!
    const deathFreeze = resolveDeathAnimationFreezeState(this.playerDeadTimer);
    if (deathFreeze.worldAnimationsDisabled) {
      this.updatePlayerDeathSequence(dt);
      this.updateCamera(dt);
      return;
    }

    this.textures.waterfall.offset.y += dt * 1.65;
    this.textures.slime.offset.y -= dt * 2.1;
    this.textures.riverWater.offset.y += dt * 1.45;
    this.textures.shoreFoam.offset.y += dt * 1.45;
    for (const df of this.creekDragonflies) {
      const t = this.totalTime * df.speed + df.phase;
      df.group.position.set(
        df.baseX + Math.sin(t * 0.85) * 0.9,
        df.baseY + Math.sin(t * 2.4) * 0.22,
        df.baseZ + Math.cos(t * 0.65) * 0.65,
      );
      const flap = Math.sin(this.totalTime * 42 + df.phase) * 0.45;
      df.wingL.rotation.z = flap;
      df.wingR.rotation.z = -flap;
    }

    // Ambient theme particles around Crash (or heavy falling storm rain in Stormy Ascent!)
    if (this.stage.id === 'stormy-ascent') {
      const lightningCycle = this.totalTime % 9.5;
      const flash =
        lightningCycle > 9.15
          ? 1
          : lightningCycle > 8.95 && lightningCycle < 9.04
            ? 0.7
            : 0;
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.setHex(flash > 0.5 ? 0x2c4270 : 0x0c1528);
      }
      this.hemiLight.intensity = 1.05 + flash * 0.75;

      if (this.stormRainGroup) {
        this.stormRainGroup.position.set(this.playerPos.x + 2.0, this.playerPos.y + 2.2, 0);
        for (const child of this.stormRainGroup.children) {
          const spd = (child.userData.speed as number) ?? 20;
          child.position.y -= spd * dt;
          child.position.x -= 2.1 * dt;
          if (child.position.y < -7.5) {
            child.position.y += 16;
            child.position.x = child.userData.baseX as number;
          }
        }
      }
    } else if (this.stage.id === 'ch3-level') {
      // Gentle slow warm golden dust motes for Sunset Vista (no distracting vertical red lava sparks!)
      this.ambientParticleAccum += dt;
      if (this.ambientParticleAccum >= 0.42) {
        this.ambientParticleAccum = 0;
        const slot = this.particles[this.particleCursor];
        this.particleCursor = (this.particleCursor + 1) % this.particles.length;
        slot.active = true;
        slot.x = this.playerPos.x + (Math.random() - 0.5) * 18;
        slot.y = this.playerPos.y + 0.5 + Math.random() * 5.0;
        slot.z = -3.0 - Math.random() * 6.0;
        slot.vx = 0.35 + (Math.random() - 0.5) * 0.4;
        slot.vy = 0.18 + Math.random() * 0.2;
        slot.vz = 0;
        slot.maxLife = 1.6;
        slot.life = 1.6;
        slot.scale = 0.32;
        slot.color.setHex(0xffd082);
      }
    } else {
      this.ambientParticleAccum += dt;
      if (this.ambientParticleAccum >= 0.19) {
        this.ambientParticleAccum = 0;
        const ambColor =
          this.stage.theme === 'volcano'
            ? 0xff5a1f
            : this.stage.theme === 'machinery'
              ? 0x39ff14
              : this.stage.theme === 'castle'
                ? 0xb366ff
                : this.stage.theme === 'ruins'
                  ? 0x80ff72
                  : 0xffe066;
        const slot = this.particles[this.particleCursor];
        this.particleCursor = (this.particleCursor + 1) % this.particles.length;
        slot.active = true;
        slot.x = this.playerPos.x + (Math.random() - 0.5) * 14;
        slot.y = this.playerPos.y + 0.2 + Math.random() * 4.5;
        slot.z = this.playerPos.z - 2 - Math.random() * 14;
        slot.vx = (Math.random() - 0.5) * 0.9;
        slot.vy = this.stage.theme === 'volcano' ? 3.2 : 1.1;
        slot.vz = (Math.random() - 0.5) * 0.9;
        slot.maxLife = 0.75;
        slot.life = 0.75;
        slot.scale = 0.55;
        slot.color.setHex(ambColor);
      }
    }

    if (this.playerHitFlash > 0) {
      this.playerHitFlash = Math.max(0, this.playerHitFlash - dt);
      const flashColor = this.playerHitFlash > 0 ? 0xffffff : 0x000000;
      for (const m of this.heroRig.hitFlashMaterials) {
        m.emissive.setHex(flashColor);
        m.emissiveIntensity = this.playerHitFlash > 0 ? 0.85 : 0;
      }
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.updateCamera(dt);
      return;
    }

    if (this.bossDialogueTimer > 0) {
      this.bossDialogueTimer -= dt;
      if (this.bossDialogueTimer <= 0) this.bossDialogue = null;
    }

    // 1. Level-Clear In-World Dance Sequence!
    if (this.levelClearTimer > 0) {
      this.updateVictorySequence(dt);
      this.updateCamera(dt);
      return;
    }

    // 2. Boss Unique Death KO Animation Sequence!
    if (this.bossKoTimer > 0) {
      this.updateBossKoSequence(dt);
      this.updatePlatforms(dt);
      this.updateCamera(dt);
      return;
    }

    // 2a. Post-death / standalone bonus loss blackout curtain freeze
    if (this.blackoutPhase === 'fadeOut' || (this.blackoutPhase === 'hold' && !this.blackoutSwapped)) {
      return;
    }

    // 2b. Classic Crash 1 Bonus-Loss falling-sprite countdown drain!
    if (this.bonusLostActive) {
      const step = computeBonusLossDrainStep({
        fruits: this.bonusFruits,
        crates: this.cratesBroken,
        lives: this.bonusLives,
        accum: this.bonusLostAccum,
        dt,
        stepInterval: 0.085,
      });
      this.bonusFruits = step.nextFruits;
      this.cratesBroken = step.nextCrates;
      this.bonusLives = step.nextLives;
      this.bonusLostAccum = step.nextAccum;
      let changed = false;
      if (step.droppedFruit) {
        this.bonusDropFruitSeq += 1;
        changed = true;
      }
      if (step.droppedCrate) {
        this.bonusDropCrateSeq += 1;
        changed = true;
      }
      if (step.droppedLife) {
        this.bonusDropLifeSeq += 1;
        changed = true;
      }
      if (changed) {
        this.audio.playFruit();
        this.emitHud();
      }
      if (step.allZero) {
        this.bonusLostPauseTimer -= dt;
        if (this.bonusLostPauseTimer <= 0) {
          this.finishBonusRoundExit('pit');
          return;
        }
      }
      this.updateCamera(dt);
      return;
    }

    this.elapsedSeconds += dt;
    if (this.timeTrialActive && this.levelClearTimer <= 0) {
      const tt = stepTimeTrialClock(
        this.timeTrialClockSeconds,
        this.timeTrialFreezeRemaining,
        dt,
      );
      this.timeTrialClockSeconds = tt.clockSeconds;
      this.timeTrialFreezeRemaining = tt.freezeRemaining;
    }
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    if (this.stopwatchGroup && this.timeTrialEligible && !this.stopwatchCollected) {
      this.stopwatchGroup.visible = true;
      this.stopwatchGroup.rotation.y += dt * 2.8;
      this.stopwatchGroup.position.y =
        this.stopwatchPos.y + Math.sin(this.totalTime * 3.8) * 0.14;
      const swDist = Math.hypot(
        this.playerPos.x - this.stopwatchPos.x,
        this.playerPos.z - this.stopwatchPos.z,
      );
      if (swDist < 1.35 && Math.abs(this.playerPos.y + 0.7 - this.stopwatchPos.y) < 1.85) {
        this.activateTimeTrial();
      }
    }

    const bossIntroActive = this.stage.kind === 'boss' && this.bossPhase === 'intro';
    this.updatePlatforms(dt);
    if (!bossIntroActive) {
      this.updatePlayer(dt);
    } else {
      this.heroRig.root.position.copy(this.playerPos);
      this.heroRig.root.rotation.y = this.playerYaw;
      this.updateHeroGroundShadow();
      this.jumpJustPressed = false;
      this.spinJustPressed = false;
    }
    this.updateCrates(dt);
    this.updateEnemies(dt);
    this.updateHazards(dt);
    this.updateFruits(dt);
    this.updateBonusTokens(dt);
    this.updateFlyingFruits(dt);
    this.updateBoss(dt);
    this.updateProjectiles(dt);
    this.updateMeteors(dt);
    this.updateBrioStoneBlocks(dt);
    this.checkPortalGoal();
    this.updateCamera(dt);
    this.updateCorridorSectorCulling();

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.1) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateVictorySequence(dt: number): void {
    this.levelClearTimer -= dt;
    this.victoryBurstAccum += dt;

    if (this.goalPortal) {
      this.playerPos.x = THREE.MathUtils.damp(this.playerPos.x, this.goalPortal.position.x, 10, dt);
      this.playerPos.z = THREE.MathUtils.damp(this.playerPos.z, this.goalPortal.position.z, 10, dt);
      const jumpArc = Math.abs(Math.sin(this.totalTime * 8.5)) * 0.9;
      this.playerPos.y = this.goalPortal.position.y + 0.25 + jumpArc;
    }

    this.heroRig.root.position.copy(this.playerPos);
    this.heroRig.root.rotation.y = 0; // Face camera cheerfully!
    this.heroRig.bodyGroup.visible = true;
    this.heroRig.spinTornado.visible = false;
    this.heroRig.idleWumpa.visible = false;
    setBandicootExpression(this.heroRig, 'grin');
    this.heroRig.bodyGroup.rotation.set(0, Math.sin(this.totalTime * 6) * 0.25, 0);
    // Raise both arms up in celebratory V-pose!
    this.heroRig.leftArm.rotation.set(0, 0, -2.5 + Math.sin(this.totalTime * 14) * 0.18);
    this.heroRig.rightArm.rotation.set(0, 0, 2.5 - Math.sin(this.totalTime * 14) * 0.18);
    this.heroRig.leftLeg.rotation.x = Math.sin(this.totalTime * 12) * 0.35;
    this.heroRig.rightLeg.rotation.x = -Math.sin(this.totalTime * 12) * 0.35;
    this.updateCrashGlbPose({ state: 'victory', time: this.totalTime, expr: 'grin' }, dt, 16);

    if (this.victoryBurstAccum >= 0.28) {
      this.victoryBurstAccum = 0;
      const colors = [0xffdf1a, 0x38e4ae, 0xff4d6d, 0x4ea8de];
      const col = colors[Math.floor(Math.random() * colors.length)];
      this.spawnBurst(
        this.playerPos.x + (Math.random() - 0.5) * 3.5,
        this.playerPos.y + 1.4,
        this.playerPos.z + (Math.random() - 0.5) * 2.0,
        10,
        col,
      );
    }

    if (this.levelClearTimer <= 0) {
      this.completeStage(true);
    }
  }

  public previewDeath(style: DeathStyle): void {
    this.livesCount = Math.max(5, this.livesCount);
    this.maskLevel = 0;
    this.invulnTimer = 0;
    this.playerDeadTimer = 0;
    if (this.stage.kind === 'boss') {
      this.bossPhase = 'attack';
    }
    this.startPlayerDeath(style);
  }

  private startPlayerDeath(style: DeathStyle, killerEnemy?: ActiveEnemy): void {
    if (this.playerDeadTimer > 0 || this.levelClearTimer > 0) return;

    if (this.timeTrialActive) {
      this.maskLevel = 0;
      this.pendingGameOver = false;
    } else {
      const outcome = computeDamageOutcome(0, this.livesCount);
      this.livesCount = outcome.newLives;
      this.maskLevel = 0;
      this.pendingGameOver = outcome.gameOver;
    }
    this.deathStyle = style;
    this.deathTotalDuration = getDeathSequenceDuration(style);
    this.playerDeadTimer = this.deathTotalDuration;
    this.deathBeatStage = 0;
    this.deathParticleAccum = 0;
    this.hitstopTimer = 0;
    this.playerHitFlash = 0;
    this.pitStartPos.copy(this.playerPos);
    this.deathStartCamPos.copy(this.camPos);
    this.deathStartCamLook.copy(this.camLook);
    this.clearInputs();
    this.audio.setMusicActive(false);

    if (this.bossTelegraphRing) this.bossTelegraphRing.visible = false;
    if (this.pinstripeLaser) this.pinstripeLaser.visible = false;
    if (this.bossGroup) {
      const mf = this.bossGroup.getObjectByName('pinstripeMuzzleFlash');
      if (mf) mf.visible = false;
    }

    this.playerVel.set(0, 0, 0);
    this.playerYaw = 0; // Face camera cleanly for slapstick reaction!
    this.resetDeathVisuals();
    this.maskCompanion.visible = false;

    if (typeof document !== 'undefined') {
      document.body.dataset.deathStyle = style;
    }

    setBandicootExpression(
      this.heroRig,
      style === 'squash' || style === 'acid' || style === 'burn' ? 'scared' : 'shock',
    );

    this.audio.playDeathWhoa();

    if (style === 'pit') {
      this.audio.playDeathPit();
      this.heroRig.bodyGroup.visible = true;
      this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.8, this.playerPos.z, 12, 0x70d6ff);
    } else if (style === 'electrocution') {
      this.lastShockSkeleton = true;
      this.audio.playDeathElectrocute();
      this.audio.playElectricStaticFramePulse(true);
      this.heroRig.electricShockFx.visible = true;
      this.heroRig.skeletonGroup.visible = true;
      this.heroRig.bodyGroup.visible = false;
      this.spawnBurst(this.playerPos.x, this.playerPos.y + 1.0, this.playerPos.z, 24, 0x38e8ff);
      this.spawnBurst(this.playerPos.x, this.playerPos.y + 1.15, this.playerPos.z, 14, 0xe0f7ff);
      this.addTrauma(0.75);
    } else if (style === 'acid') {
      this.audio.playDeathAcid();
      this.heroRig.acidFx.visible = true;
      this.heroRig.acidPuddle.scale.set(0.35, 1, 0.35);
      this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.4, this.playerPos.z, 18, 0x39ff14);
      this.addTrauma(0.45);
    } else if (style === 'burn') {
      this.audio.playDeathBurn();
      this.heroRig.flameFx.visible = true;
      this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.8, this.playerPos.z, 20, 0xff5400);
      this.addTrauma(0.55);
    } else if (style === 'explosion') {
      this.audio.playDeathExplosion();
      this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.8, this.playerPos.z, 28, 0xff5400);
      this.spawnBurst(this.playerPos.x, this.playerPos.y + 1.1, this.playerPos.z, 16, 0xffe066);
      this.addTrauma(0.85);
    } else if (style === 'angel') {
      this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.9, this.playerPos.z, 16, 0xffe066);
      this.addTrauma(0.45);
    } else if (style === 'cameraSplat') {
      this.heroShadow.visible = false;
      this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.9, this.playerPos.z, 14, 0xffb703);
      this.addTrauma(0.5);
    } else if (style === 'spinFaint') {
      this.heroShadow.visible = true;
      if (!this.spinFaintStars) {
        const starGroup = new THREE.Group();
        const starGeo = new THREE.OctahedronGeometry(0.14, 0);
        const starMat = createPs1Material({
          color: 0xffe135,
          emissive: 0xffa500,
          emissiveIntensity: 0.9,
          roughness: 0.25,
        });
        for (let s = 0; s < 3; s++) {
          const star = new THREE.Mesh(starGeo, starMat);
          star.name = `spinFaintStar-${s}`;
          const a = (s / 3) * Math.PI * 2;
          star.position.set(Math.cos(a) * 0.48, 0, Math.sin(a) * 0.48);
          starGroup.add(star);
        }
        starGroup.position.set(0, 0.88, -1.48);
        starGroup.visible = false;
        this.heroRig.root.add(starGroup);
        this.spinFaintStars = starGroup;
      }
      this.spinFaintStars.visible = false;
      this.heroRig.spinTornado.visible = false;
      this.addTrauma(0.45);
    } else if (style === 'sliced') {
      this.audio.playDeathSliced();
      this.heroShadow.visible = false;
      this.heroRig.bodyGroup.visible = false;
      this.heroRig.slicedUpperHalf.visible = true;
      this.heroRig.slicedLowerHalf.visible = true;
      this.heroRig.slicedUpperHalf.position.set(0, 0.68, 0);
      this.heroRig.slicedLowerHalf.position.set(0, 0, 0);
      this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.9, this.playerPos.z, 18, 0xffffff);
      this.addTrauma(0.65);
    } else if (style === 'drowning') {
      this.audio.playDeathDrowning();
      this.heroShadow.visible = false;
      if (this.stage.id === 'ch2-level' && this.pitStartPos.y > -0.45 && Math.abs(this.pitStartPos.x) < 2.8 && this.pitStartPos.z > -7) {
        this.pitStartPos.x = 4.9;
      }
      const waterY = this.stage.id === 'ch2-level' ? getCreekRiverSurfaceY(this.pitStartPos.z) : this.pitStartPos.y;
      this.pitStartPos.y = waterY;
      this.heroRig.bodyGroup.visible = true;
      this.heroRig.drowningFx.visible = true;
      this.heroRig.drownSplashRing.scale.set(0.65, 0.65, 1);
      this.heroRig.drownSplashRingOuter.scale.set(0.45, 0.45, 1);
      this.spawnBurst(this.pitStartPos.x, waterY + 0.1, this.pitStartPos.z, 24, 0xb8f4ff);
      this.spawnBurst(this.pitStartPos.x, waterY + 0.2, this.pitStartPos.z, 14, 0xffffff);
      this.addTrauma(0.5);
    } else if (style === 'eaten') {
      this.audio.playDeathEaten();
      this.heroShadow.visible = false;
      if (killerEnemy) {
        this.eatenKillerEnemy = killerEnemy;
        killerEnemy.mesh.visible = false;
        this.pitStartPos.set(killerEnemy.x, killerEnemy.y, killerEnemy.z);
      }
      this.heroRig.eatenFlytrapRig.visible = true;
      this.heroRig.eatenFlytrapRig.position.set(0, 0, 0);
      this.heroRig.bodyGroup.visible = true;
      this.heroRig.eatenBurpCloud.visible = false;
      this.heroRig.flyingShoes.visible = false;
      this.spawnBurst(this.pitStartPos.x, this.pitStartPos.y + 0.9, this.pitStartPos.z, 18, 0x76c84d);
      this.addTrauma(0.6);
    } else {
      // 'squash'
      this.audio.playDeathSquash();
      this.heroRig.bodyGroup.scale.set(1.85, 0.08, 1.85);
      this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.25, this.playerPos.z, 18, 0xffe066);
      this.addTrauma(0.75);
    }

    this.emitHud();
  }

  private updatePlayerDeathSequence(dt: number): void {
    this.playerDeadTimer -= dt;
    const elapsed = Math.max(0, this.deathTotalDuration - this.playerDeadTimer);
    this.deathParticleAccum += dt;
    const rig = this.heroRig;

    if (this.deathStyle === 'electrocution') {
      const beat = getElectrocutionBeatState(elapsed, this.deathTotalDuration);
      rig.root.rotation.y = 0;

      if (beat.phase === 'shockwave') {
        rig.root.position.set(
          this.pitStartPos.x + Math.sin(elapsed * 78) * 0.11,
          this.pitStartPos.y + Math.abs(Math.sin(elapsed * 42)) * 0.08,
          this.pitStartPos.z + Math.cos(elapsed * 64) * 0.08,
        );
        rig.skeletonGroup.visible = beat.showSkeleton;
        rig.bodyGroup.visible = !beat.showSkeleton;
        rig.electricShockFx.visible = true;

        if (beat.showSkeleton !== this.lastShockSkeleton) {
          this.lastShockSkeleton = beat.showSkeleton;
          this.audio.playElectricStaticFramePulse(beat.showSkeleton);
          this.spawnBurst(
            this.pitStartPos.x,
            this.pitStartPos.y + 1.05,
            this.pitStartPos.z,
            beat.showSkeleton ? 10 : 6,
            beat.showSkeleton ? 0x38e8ff : 0xe0f7ff,
          );
        }

        if (rig.skeletonSprite) {
          rig.skeletonSprite.position.set(
            Math.sin(elapsed * 85) * 0.06,
            1.12 + Math.cos(elapsed * 72) * 0.04,
            0.08,
          );
          const sScale = 2.36 + Math.sin(elapsed * 64) * 0.08;
          rig.skeletonSprite.scale.set(sScale, sScale, 1);
        }

        for (const m of rig.hitFlashMaterials) {
          m.emissive.setHex(0x38e8ff);
          m.emissiveIntensity = beat.showSkeleton ? 0.2 : 1.15;
        }

        // Stiffly splayed arms & legs during voltage shock
        rig.leftArm.rotation.set(0, 0, -1.35 + Math.sin(elapsed * 60) * 0.18);
        rig.rightArm.rotation.set(0, 0, 1.35 - Math.sin(elapsed * 60) * 0.18);
        rig.leftLeg.rotation.set(0, 0, 0.28);
        rig.rightLeg.rotation.set(0, 0, -0.28);
        rig.headGroup.rotation.set(-0.15, Math.sin(elapsed * 50) * 0.15, 0);
        this.updateCrashGlbPose({ state: 'death_shock', time: elapsed, expr: 'shock' }, dt, 32);

        // Two alternating expanding electric shockwave torus rings + rotating zigzag lightning + sparks
        const w1 = (elapsed * 2.2) % 1;
        const w2 = (elapsed * 2.2 + 0.5) % 1;
        rig.electricWaveA.scale.setScalar(0.55 + w1 * 2.3);
        rig.electricWaveB.scale.setScalar(0.45 + w2 * 2.1);
        rig.electricWaveB.rotation.z = elapsed * 14;

        for (let lb = 0; lb < 4; lb++) {
          const bolt = rig.electricShockFx.getObjectByName(`lightningBolt-${lb}`);
          if (bolt) {
            const baseAngle = (lb / 4) * Math.PI * 2 + elapsed * 10;
            const r = 0.72 + Math.sin(elapsed * 32 + lb) * 0.22;
            bolt.position.set(Math.cos(baseAngle) * r, 1.0 + Math.sin(elapsed * 24 + lb) * 0.25, Math.sin(baseAngle) * r);
            bolt.rotation.y = baseAngle;
            bolt.scale.set(1, 0.85 + Math.abs(Math.sin(elapsed * 45 + lb * 1.7)) * 0.65, 1);
          }
        }
        for (let sp = 0; sp < 10; sp++) {
          const spark = rig.electricShockFx.getObjectByName(`electricSpark-${sp}`);
          if (spark) {
            const a = (sp / 10) * Math.PI * 2 - elapsed * 12;
            const r = 0.85 + ((elapsed * 4 + sp * 0.25) % 1) * 1.1;
            spark.position.set(Math.cos(a) * r, 0.35 + ((sp * 0.4 + elapsed * 3) % 1.8), Math.sin(a) * r);
            spark.visible = Math.floor(elapsed * 28 + sp) % 3 !== 0;
          }
        }

        if (this.deathParticleAccum >= 0.08) {
          this.deathParticleAccum = 0;
          this.spawnBurst(this.pitStartPos.x, this.pitStartPos.y + 1.0, this.pitStartPos.z, 7, 0x38e8ff);
        }
      } else if (beat.phase === 'dizzy') {
        if (this.deathBeatStage < 1) {
          this.deathBeatStage = 1;
          this.audio.playDeathBurn();
        }
        rig.root.position.copy(this.pitStartPos);
        rig.skeletonGroup.visible = false;
        rig.electricShockFx.visible = false;
        rig.bodyGroup.visible = true;
        for (const m of rig.hitFlashMaterials) {
          m.emissive.setHex(0x000000);
          m.emissiveIntensity = 0;
        }
        rig.bodyGroup.rotation.z = Math.sin(elapsed * 7.5) * 0.28;
        rig.headGroup.rotation.set(0.25, Math.sin(elapsed * 6) * 0.35, -Math.sin(elapsed * 7.5) * 0.35);
        rig.leftArm.rotation.set(0.3, 0, -0.35);
        rig.rightArm.rotation.set(0.3, 0, 0.35);
        this.updateCrashGlbPose({ state: 'death_dizzy', time: elapsed, expr: 'shock' }, dt, 14);
        if (this.deathParticleAccum >= 0.16) {
          this.deathParticleAccum = 0;
          this.spawnBurst(this.pitStartPos.x, this.pitStartPos.y + 1.85, this.pitStartPos.z, 4, 0x3a3f47);
        }
      } else {
        if (this.deathBeatStage < 2) {
          this.deathBeatStage = 2;
          this.audio.playDeathCollapse();
          this.spawnBurst(this.pitStartPos.x, this.pitStartPos.y + 0.5, this.pitStartPos.z, 14, 0x262930);
        }
        rig.root.position.copy(this.pitStartPos);
        rig.skeletonGroup.visible = false;
        rig.electricShockFx.visible = false;
        if (elapsed < 3.25) {
          rig.bodyGroup.visible = true;
          rig.charredOverlay.visible = false;
          rig.bodyGroup.rotation.z = 0;
          rig.bodyGroup.scale.set(1.22, beat.collapseScaleY, 1.22);
        } else {
          rig.bodyGroup.visible = false;
          rig.charredOverlay.visible = true;
          const blink = elapsed > 3.45 && elapsed < 3.55;
          rig.charredEyeL.scale.set(1, 1, blink ? 0.12 : 1);
          rig.charredEyeR.scale.set(1, 1, blink ? 0.12 : 1);
          rig.charredStarL.position.set(Math.cos(elapsed * 6) * 0.42, 0.92, Math.sin(elapsed * 6) * 0.42);
          rig.charredStarR.position.set(-Math.cos(elapsed * 6) * 0.42, 0.92, -Math.sin(elapsed * 6) * 0.42);
        }
      }
    } else if (this.deathStyle === 'acid') {
      rig.root.rotation.y = 0;
      rig.acidFx.visible = true;
      const puddleScale = THREE.MathUtils.clamp(0.45 + elapsed * 0.75, 0.45, 1.35);
      rig.acidPuddle.scale.set(puddleScale, 1, puddleScale);
      for (let ab = 0; ab < 6; ab++) {
        const bubble = rig.acidFx.getObjectByName(`acidBubble-${ab}`);
        if (bubble) {
          const cycle = (elapsed * 1.9 + ab * 0.21) % 1;
          const a = (ab / 6) * Math.PI * 2 + elapsed * 0.6;
          bubble.position.set(Math.cos(a) * 0.65, 0.1 + cycle * 0.75, Math.sin(a) * 0.65);
          bubble.scale.setScalar(0.55 + Math.sin(cycle * Math.PI) * 0.65);
        }
      }

      if (elapsed < 1.05) {
        // Frantic foot-hopping in stinging green acid
        const hop = Math.abs(Math.sin(elapsed * 18));
        rig.root.position.set(this.pitStartPos.x, this.pitStartPos.y + hop * 0.44, this.pitStartPos.z);
        rig.leftLeg.rotation.x = Math.sin(elapsed * 22) * 0.85;
        rig.rightLeg.rotation.x = -Math.sin(elapsed * 22) * 0.85;
        rig.leftArm.rotation.set(0, 0, -2.1 + Math.sin(elapsed * 24) * 0.45);
        rig.rightArm.rotation.set(0, 0, 2.1 - Math.sin(elapsed * 24) * 0.45);
        rig.headGroup.rotation.set(-0.1, Math.sin(elapsed * 16) * 0.25, 0);
        this.updateCrashGlbPose({ state: 'death_acid_hop', time: elapsed, expr: 'scared' }, dt, 22);
      } else if (elapsed < 2.65) {
        // Slow cartoon melt downward into glowing puddle
        if (this.deathBeatStage < 1) {
          this.deathBeatStage = 1;
          this.audio.playAcidSplash();
        }
        setBandicootExpression(rig, 'shock');
        rig.root.position.copy(this.pitStartPos);
        const meltU = THREE.MathUtils.clamp((elapsed - 1.05) / 1.5, 0, 1);
        rig.bodyGroup.scale.set(1 + meltU * 0.35, Math.max(0.05, 1 - meltU * 0.95), 1 + meltU * 0.35);
        rig.bodyGroup.position.y = -meltU * 0.35;
        rig.leftArm.rotation.set(0, 0, -0.6 - meltU * 0.8);
        rig.rightArm.rotation.set(0, 0, 0.6 + meltU * 0.8);
        this.updateCrashGlbPose({ state: 'death_acid_melt', time: elapsed, meltProgress: meltU, expr: 'shock' }, dt, 16);
        if (this.deathParticleAccum >= 0.16) {
          this.deathParticleAccum = 0;
          this.spawnBurst(this.pitStartPos.x, this.pitStartPos.y + 0.35, this.pitStartPos.z, 6, 0x39ff14);
        }
      } else {
        // Bobbing cartoon skull rises then pops
        if (this.deathBeatStage < 2) {
          this.deathBeatStage = 2;
          this.audio.playDeathCollapse();
          this.spawnBurst(this.pitStartPos.x, this.pitStartPos.y + 0.5, this.pitStartPos.z, 16, 0x39ff14);
        }
        rig.root.position.copy(this.pitStartPos);
        rig.bodyGroup.visible = false;
        this.heroShadow.visible = false;
        const skullPopped = elapsed >= 3.45;
        if (!skullPopped) {
          rig.acidSkull.visible = true;
          const bobU = THREE.MathUtils.clamp((elapsed - 2.65) / 0.8, 0, 1);
          rig.acidSkull.position.y = 0.25 + Math.sin(bobU * Math.PI) * 0.72;
          rig.acidSkull.rotation.y = Math.sin(elapsed * 8) * 0.35;
        } else {
          if (rig.acidSkull.visible) {
            this.audio.playAcidSplash();
            this.spawnBurst(this.pitStartPos.x, this.pitStartPos.y + 0.65, this.pitStartPos.z, 18, 0x80ff72);
          }
          rig.acidSkull.visible = false;
        }
      }
    } else if (this.deathStyle === 'burn') {
      const bs = computeBurnDeathState(elapsed, this.deathTotalDuration);

      // Save and blacken EVERY material on Crash's real 3D model (re-scanning every frame so async GLB rig meshes also turn pure soot black!)
      if (!this.savedBurnMats) {
        this.savedBurnMats = new Map();
      }
      const saved = this.savedBurnMats;
      rig.bodyGroup.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const rawMat of mats) {
          const mat = rawMat as THREE.MeshStandardMaterial;
          if (mat && mat.color) {
            if (!saved.has(mat)) {
              saved.set(mat, {
                color: mat.color.getHex(),
                emissive: mat.emissive ? mat.emissive.getHex() : 0x000000,
                emissiveIntensity: mat.emissiveIntensity ?? 0,
                map: mat.map ?? null,
                roughness: mat.roughness ?? 0.8,
              });
            }
            if (mat.color.getHex() !== 0x050506 || mat.map !== null) {
              mat.color.setHex(0x050506);
              if (mat.emissive) mat.emissive.setHex(0x000000);
              mat.emissiveIntensity = 0;
              mat.map = null;
              mat.roughness = 1.0;
              mat.needsUpdate = true;
            }
          }
        }
      });

      rig.root.position.copy(this.pitStartPos);
      rig.root.rotation.y = 0;
      rig.charredStandingBody.visible = false;

      // Flickering flame tongues during brief ignition flash
      rig.flameFx.visible = bs.flameVisible;
      if (bs.flameVisible) {
        for (let fl = 0; fl < 6; fl++) {
          const tongue = rig.flameFx.getObjectByName(`flameTongue-${fl}`);
          if (tongue) {
            tongue.scale.set(1, 0.72 + Math.abs(Math.sin(elapsed * 24 + fl)) * 0.65, 1);
            tongue.rotation.z = Math.sin(elapsed * 18 + fl) * 0.22;
          }
        }
      }

      // Keep Crash's real full 3D model standing facing camera, turned pure soot black!
      rig.bodyGroup.visible = bs.bodyVisible;
      rig.leftArm.rotation.set(0, 0, -0.42);
      rig.rightArm.rotation.set(0, 0, 0.42);
      rig.leftLeg.rotation.set(0, 0, 0);
      rig.rightLeg.rotation.set(0, 0, 0);
      this.updateCrashGlbPose({ state: 'breathe', time: 0.2, expr: 'shock' }, dt, 18);

      // Normal white/green/black eyes floating cleanly on Crash's blackened head, blinking twice!
      rig.charredRealEyes.visible = bs.eyesVisible;
      if (bs.eyesVisible) {
        const eyeScaleY = bs.blinking ? 0.08 : 1.0;
        const ewL = rig.charredRealEyes.getObjectByName('charredRealEyeL');
        const ewR = rig.charredRealEyes.getObjectByName('charredRealEyeR');
        if (ewL) ewL.scale.set(1, eyeScaleY, 1);
        if (ewR) ewR.scale.set(1, eyeScaleY, 1);
        const pL = rig.charredRealEyes.getObjectByName('charredRealPupilL');
        const pR = rig.charredRealEyes.getObjectByName('charredRealPupilR');
        if (pL) pL.position.x = 0.015 + bs.eyeLookX;
        if (pR) pR.position.x = -0.015 + bs.eyeLookX;
      }

      if (bs.phase === 'blink' && this.deathBeatStage < 1) {
        this.deathBeatStage = 1;
        this.audio.playDeathCollapse();
        this.spawnBurst(this.pitStartPos.x, this.pitStartPos.y + 1.0, this.pitStartPos.z, 12, 0x262426);
      }

      if (bs.phase === 'ash') {
        if (this.deathBeatStage < 2) {
          this.deathBeatStage = 2;
          this.audio.playCrateSmash();
          this.spawnBurst(this.pitStartPos.x, this.pitStartPos.y + 1.35, this.pitStartPos.z, 26, 0x3a3736);
          this.spawnBurst(this.pitStartPos.x, this.pitStartPos.y + 0.95, this.pitStartPos.z, 22, 0x1a181a);
          this.spawnBurst(this.pitStartPos.x, this.pitStartPos.y + 0.65, this.pitStartPos.z, 16, 0x6b6765);
        }
        const cp = bs.crumbleProgress;
        rig.bodyGroup.scale.set(1 + cp * 0.25, Math.max(0.04, 1 - cp * 1.1), 1 + cp * 0.25);
        rig.charredOverlay.visible = true;
        rig.charredBootL.visible = false;
        rig.charredBootR.visible = false;
        rig.charredEyeL.visible = false;
        rig.charredEyeR.visible = false;
        rig.charredStarL.visible = false;
        rig.charredStarR.visible = false;
        rig.charredSoot.scale.set(
          0.45 + cp * 0.85,
          0.25 + cp * 0.65,
          0.45 + cp * 0.85,
        );
      } else {
        rig.bodyGroup.scale.set(1, 1, 1);
        rig.charredOverlay.visible = false;
      }
    } else if (this.deathStyle === 'squash') {
      rig.root.position.copy(this.pitStartPos);
      rig.root.rotation.y = 0;

      if (elapsed < 1.15) {
        // Total pancake squash
        rig.bodyGroup.scale.set(1.85, 0.08, 1.85);
      } else if (elapsed < 2.25) {
        // Comical rubbery struggle peeling up
        const peelU = Math.sin(((elapsed - 1.15) / 1.1) * Math.PI);
        rig.bodyGroup.scale.set(
          THREE.MathUtils.lerp(1.85, 1.15, peelU),
          THREE.MathUtils.lerp(0.08, 0.56, peelU),
          THREE.MathUtils.lerp(1.85, 1.15, peelU),
        );
        rig.bodyGroup.rotation.z = Math.sin(elapsed * 16) * 0.2 * peelU;
      } else {
        // Flops back flat as R.I.P. stone tombstone drops behind him!
        if (this.deathBeatStage < 1) {
          this.deathBeatStage = 1;
          this.audio.playDeathSquash();
          this.addTrauma(0.45);
          this.spawnBurst(this.pitStartPos.x, this.pitStartPos.y + 0.3, this.pitStartPos.z - 0.65, 12, 0x8d99ae);
        }
        rig.bodyGroup.rotation.z = 0;
        rig.bodyGroup.scale.set(1.85, 0.08, 1.85);
        rig.tombstoneGroup.visible = true;
        const dropU = THREE.MathUtils.clamp((elapsed - 2.25) / 0.32, 0, 1);
        rig.tombstoneGroup.position.set(0, THREE.MathUtils.lerp(2.4, 0, dropU * dropU), -0.68);
      }
    } else if (this.deathStyle === 'explosion') {
      rig.root.rotation.y = 0;

      if (elapsed < 0.85) {
        // Blasted straight upward in cartoon shock pose before dropping down as soot + parts (NO spin bug!)
        const u = elapsed / 0.85;
        this.heroShadow.visible = false;
        rig.bodyGroup.visible = true;
        rig.charredOverlay.visible = false;
        rig.root.position.set(
          this.pitStartPos.x,
          this.pitStartPos.y + Math.sin(u * Math.PI) * 3.8,
          this.pitStartPos.z,
        );
        rig.bodyGroup.rotation.set(-0.22, 0, Math.sin(elapsed * 24) * 0.18);
        rig.leftArm.rotation.set(0, 0, -2.1 + Math.sin(elapsed * 26) * 0.35);
        rig.rightArm.rotation.set(0, 0, 2.1 - Math.sin(elapsed * 26) * 0.35);
        rig.leftLeg.rotation.x = Math.sin(elapsed * 24) * 0.55;
        rig.rightLeg.rotation.x = -Math.sin(elapsed * 24) * 0.55;
        this.updateCrashGlbPose({ state: 'death_explosion_air', time: elapsed, expr: 'shock' }, dt, 24);
        if (this.deathParticleAccum >= 0.1) {
          this.deathParticleAccum = 0;
          this.spawnBurst(rig.root.position.x, rig.root.position.y + 0.8, rig.root.position.z, 6, 0x2b292a);
        }
      } else {
        rig.root.position.copy(this.pitStartPos);
        rig.bodyGroup.visible = false;
        rig.charredOverlay.visible = true;

        // Sequentially drop charredBootL -> charredBootR -> charredEyeL & charredEyeR onto soot!
        const bootLU = THREE.MathUtils.clamp((elapsed - 0.85) / 0.3, 0, 1);
        const bootRU = THREE.MathUtils.clamp((elapsed - 1.15) / 0.3, 0, 1);
        const eyeU = THREE.MathUtils.clamp((elapsed - 1.48) / 0.35, 0, 1);

        rig.charredBootL.visible = elapsed >= 0.85;
        rig.charredBootR.visible = elapsed >= 1.15;
        rig.charredEyeL.visible = elapsed >= 1.48;
        rig.charredEyeR.visible = elapsed >= 1.48;

        if (elapsed >= 1.15 && this.deathBeatStage < 1) {
          this.deathBeatStage = 1;
          this.audio.playStep();
        }
        if (elapsed >= 1.48 && this.deathBeatStage < 2) {
          this.deathBeatStage = 2;
          this.audio.playStep();
        }
        if (elapsed >= 1.83 && this.deathBeatStage < 3) {
          this.deathBeatStage = 3;
          this.audio.playMenuClick();
        }

        rig.charredBootL.position.set(-0.27, THREE.MathUtils.lerp(4.2, 0, bootLU * bootLU), 0.09);
        rig.charredBootR.position.set(0.27, THREE.MathUtils.lerp(4.2, 0, bootRU * bootRU), 0.09);
        rig.charredEyeL.position.set(-0.11, THREE.MathUtils.lerp(4.6, 0.52, eyeU * eyeU), 0.20);
        rig.charredEyeR.position.set(0.11, THREE.MathUtils.lerp(4.6, 0.52, eyeU * eyeU), 0.20);

        const blink = elapsed > 2.45 && elapsed < 2.57;
        rig.charredEyeL.scale.set(1, 1, blink ? 0.12 : 1);
        rig.charredEyeR.scale.set(1, 1, blink ? 0.12 : 1);
        rig.charredStarL.visible = elapsed >= 1.9;
        rig.charredStarR.visible = elapsed >= 1.9;
        rig.charredStarL.position.set(Math.cos(elapsed * 5.5) * 0.42, 0.94, Math.sin(elapsed * 5.5) * 0.42);
        rig.charredStarR.position.set(-Math.cos(elapsed * 5.5) * 0.42, 0.94, -Math.sin(elapsed * 5.5) * 0.42);
      }
    } else if (this.deathStyle === 'angel') {
      rig.root.position.copy(this.pitStartPos);
      rig.root.rotation.y = 0;

      if (elapsed < 1.05) {
        // Theatrical dizzy stagger clutching chest before slumping (NO spin-before-death bug!)
        const wobble = Math.sin(elapsed * 11);
        rig.bodyGroup.rotation.set(0.12, 0, wobble * 0.24);
        rig.headGroup.rotation.set(0.18, Math.sin(elapsed * 9) * 0.32, -wobble * 0.18);
        rig.leftArm.rotation.set(-0.85, 0.55, -0.25);
        rig.rightArm.rotation.set(-0.85, -0.55, 0.25);
        this.updateCrashGlbPose({ state: 'death_angel_stagger', time: elapsed, expr: 'shock' }, dt, 16);
        if (elapsed > 0.78) {
          const slumpU = (elapsed - 0.78) / 0.27;
          rig.bodyGroup.scale.set(1 + slumpU * 0.08, 1 - slumpU * 0.34, 1 + slumpU * 0.08);
        }
      } else {
        if (this.deathBeatStage < 1) {
          this.deathBeatStage = 1;
          this.audio.playDeathAngel();
          this.spawnBurst(this.pitStartPos.x, this.pitStartPos.y + 1.0, this.pitStartPos.z, 18, 0x9bf6ff);
        }
        this.heroShadow.visible = false;
        setBandicootExpression(rig, 'grin');
        rig.bodyGroup.scale.set(1, 1, 1);
        rig.bodyGroup.rotation.set(0, Math.sin(elapsed * 3.5) * 0.18, 0);
        rig.headGroup.rotation.set(0, 0, 0);
        rig.angelWingL.visible = true;
        rig.angelWingR.visible = true;
        rig.angelHalo.visible = true;
        rig.angelHarp.visible = true;
        rig.bodyGroup.position.y += dt * 1.45;
        rig.angelWingL.rotation.y = Math.sin(elapsed * 15) * 0.58;
        rig.angelWingR.rotation.y = -Math.sin(elapsed * 15) * 0.58;
        // Hands strumming the golden harp
        rig.leftArm.rotation.set(-0.95, 0.35, -0.35 + Math.sin(elapsed * 12) * 0.22);
        rig.rightArm.rotation.set(-0.95, -0.35, 0.35 - Math.sin(elapsed * 12) * 0.22);
        rig.leftLeg.rotation.x = 0.25;
        rig.rightLeg.rotation.x = 0.12;
        this.updateCrashGlbPose({ state: 'death_angel_float', time: elapsed, expr: 'grin' }, dt, 12);
        if (this.deathParticleAccum >= 0.18) {
          this.deathParticleAccum = 0;
          this.spawnBurst(
            this.pitStartPos.x + (Math.random() - 0.5) * 0.9,
            this.pitStartPos.y + rig.bodyGroup.position.y + 0.5,
            this.pitStartPos.z,
            3,
            0xffe066,
          );
        }
      }
    } else if (this.deathStyle === 'cameraSplat') {
      // Splat positioning relative to active camera lens handled cleanly after updateCamera()!
      this.heroShadow.visible = false;
      if (elapsed < 0.65) {
        rig.bodyGroup.rotation.set(-0.18, 0, Math.sin(elapsed * 22) * 0.18);
        rig.leftArm.rotation.set(0, 0, -2.0 + Math.sin(elapsed * 26) * 0.4);
        rig.rightArm.rotation.set(0, 0, 2.0 - Math.sin(elapsed * 26) * 0.4);
        rig.leftLeg.rotation.x = Math.sin(elapsed * 24) * 0.55;
        rig.rightLeg.rotation.x = -Math.sin(elapsed * 24) * 0.55;
        this.updateCrashGlbPose({ state: 'death_splat_air', time: elapsed, expr: 'shock' }, dt, 24);
      } else {
        if (this.deathBeatStage < 1) {
          this.deathBeatStage = 1;
          this.audio.playDeathSplat();
          this.addTrauma(0.68);
        }
        rig.bodyGroup.rotation.set(0, 0, 0);
        rig.bodyGroup.scale.set(1.14, 1.14, 0.14);
        rig.leftArm.rotation.set(0, 0, -1.55);
        rig.rightArm.rotation.set(0, 0, 1.55);
        rig.leftLeg.rotation.set(0, 0, 0.45);
        rig.rightLeg.rotation.set(0, 0, -0.45);
        this.updateCrashGlbPose({ state: 'death_splat_flat', time: elapsed, expr: 'shock' }, dt, 28);
      }
    } else if (this.deathStyle === 'sliced') {
      // Stormy Ascent swinging blade slice-in-half: upper half drops clutching waist & blinking while lower blue legs walk off!
      const sState = computeSlicedDeathState(elapsed, this.deathTotalDuration);
      this.heroShadow.visible = false;
      rig.root.position.copy(this.pitStartPos);
      rig.root.rotation.y = 0;
      rig.bodyGroup.visible = false;
      rig.slicedUpperHalf.visible = true;
      rig.slicedLowerHalf.visible = true;

      if (sState.phase === 'slice') {
        const dropU = THREE.MathUtils.clamp(elapsed / 0.48, 0, 1);
        const dropY = 0.68 * (1 - dropU) * (1 - dropU) + sState.upperPopY;
        rig.slicedUpperHalf.position.set(-dropU * 0.22, dropY, 0);
        rig.slicedUpperHalf.rotation.set(0, 0, 0);
        rig.slicedLowerHalf.position.set(0, 0, 0);
        rig.slicedLowerHalf.rotation.y = 0;
        rig.slicedLegL.rotation.x = 0;
        rig.slicedLegR.rotation.x = 0;
      } else {
        if (sState.phase === 'walkAway' && this.deathParticleAccum >= 0.24) {
          this.deathParticleAccum = 0;
          this.audio.playStep();
        }
        rig.slicedUpperHalf.position.set(-0.22, 0.04, 0);
        rig.slicedUpperHalf.rotation.set(sState.upperSlumpPitch, 0, 0);
        rig.slicedHead.rotation.set(0.08, sState.upperWatchYaw, 0);
        const eyeScaleZ = sState.blink ? 0.14 : 1.65;
        rig.slicedEyeL.scale.set(1.05, 1, eyeScaleZ);
        rig.slicedEyeR.scale.set(1.05, 1, eyeScaleZ);

        rig.slicedLowerHalf.position.set(
          sState.legsWalkDist,
          Math.abs(Math.sin(sState.legsStride)) * 0.08,
          0,
        );
        rig.slicedLowerHalf.rotation.y = Math.PI / 2;
        rig.slicedLegL.rotation.x = sState.legsStride;
        rig.slicedLegR.rotation.x = -sState.legsStride;
      }
    } else if (this.deathStyle === 'drowning') {
      const ds = computeDrowningDeathState(elapsed, this.deathTotalDuration);
      const waterSurfaceY = this.stage.id === 'ch2-level' ? getCreekRiverSurfaceY(this.pitStartPos.z) : this.pitStartPos.y;
      this.heroShadow.visible = false;
      rig.root.rotation.y = 0;
      rig.root.position.set(this.pitStartPos.x, waterSurfaceY + ds.bodyYOffset, this.pitStartPos.z);
      rig.bodyGroup.visible = ds.bodyVisible;
      rig.drowningFx.visible = true;
      rig.drowningFx.position.set(0, waterSurfaceY - rig.root.position.y, 0);

      rig.drownSplashRing.visible = ds.ringVisible;
      rig.drownSplashRing.scale.setScalar(ds.ringScale);
      rig.drownSplashRingOuter.visible = ds.ringVisible;
      rig.drownSplashRingOuter.scale.setScalar(ds.ringScale * 1.35);

      rig.bodyGroup.rotation.set(0.08, Math.sin(elapsed * 8) * 0.24, Math.sin(elapsed * 11) * 0.14);
      rig.leftArm.rotation.set(-0.35, 0, -2.35 + ds.armFlail * 0.72);
      rig.rightArm.rotation.set(-0.35, 0, 2.35 + ds.armFlail * 0.72);
      rig.leftLeg.rotation.x = Math.sin(elapsed * 26) * 0.85;
      rig.rightLeg.rotation.x = -Math.sin(elapsed * 26) * 0.85;
      rig.headGroup.rotation.set(-0.22 + Math.sin(elapsed * 14) * 0.16, Math.sin(elapsed * 9) * 0.28, 0);
      this.updateCrashGlbPose({ state: 'death_drown', time: elapsed, armFlail: ds.armFlail, expr: 'shock' }, dt, 22);

      for (let b = 0; b < 8; b++) {
        const bubble = rig.drowningFx.getObjectByName(`drownBubble-${b}`);
        if (!bubble) continue;
        bubble.visible = ds.bubblesVisible;
        if (ds.bubblesVisible) {
          const cycle = (((elapsed * 1.45 + b * 0.19) % 1) + 1) % 1;
          const angle = b * 0.85 + elapsed * 2.2;
          const rad = 0.28 + (b % 3) * 0.16;
          bubble.position.set(Math.cos(angle) * rad, 0.08 + cycle * 1.35, Math.sin(angle) * rad);
          bubble.scale.setScalar(0.75 + Math.sin(cycle * Math.PI) * 0.55);
        }
      }

      if (ds.phase === 'flail' && this.deathParticleAccum >= 0.15) {
        this.deathParticleAccum = 0;
        this.spawnBurst(this.pitStartPos.x, waterSurfaceY + 0.08, this.pitStartPos.z, 5, 0xb8f4ff);
      }
    } else if (this.deathStyle === 'eaten') {
      const es = computeEatenDeathState(elapsed, this.deathTotalDuration);
      this.heroShadow.visible = false;
      rig.root.position.copy(this.pitStartPos);
      rig.root.rotation.y = 0;
      rig.eatenFlytrapRig.visible = true;
      rig.bodyGroup.visible = es.crashVisible;
      if (es.crashVisible) {
        rig.bodyGroup.position.set(0, 0.92 - (1 - es.crashScale) * 0.52, 0.16);
        rig.bodyGroup.scale.setScalar(es.crashScale);
        rig.leftArm.rotation.set(0, 0, -2.1 + Math.sin(elapsed * 26) * 0.4);
        rig.rightArm.rotation.set(0, 0, 2.1 - Math.sin(elapsed * 26) * 0.4);
        this.updateCrashGlbPose({ state: 'death_eaten', time: elapsed, expr: 'shock' }, dt, 22);
      }

      const eatenHead = rig.eatenFlytrapRig.getObjectByName('eatenHead');
      if (eatenHead) eatenHead.position.y = 0.56 + es.headBob;
      const eatenBelly = rig.eatenFlytrapRig.getObjectByName('eatenBelly');
      if (eatenBelly) {
        eatenBelly.scale.set(
          es.bellyBulge,
          0.92 + (es.bellyBulge - 1) * 0.42,
          es.bellyBulge,
        );
      }
      for (let j = 0; j < 3; j++) {
        const ej = rig.eatenFlytrapRig.getObjectByName(`eatenJaw${j}`);
        if (ej) ej.rotation.x = 0.12 + es.jawAngle * 0.96;
      }

      rig.eatenBurpCloud.visible = es.burpVisible;
      if (es.burpVisible) {
        rig.eatenBurpCloud.scale.setScalar(es.burpScale);
        rig.eatenBurpCloud.rotation.z = elapsed * 2.2;
      }

      rig.flyingShoes.visible = es.shoesVisible;
      if (es.shoesVisible) {
        rig.flyingShoes.position.set(0, es.shoesOffsetY, es.shoesOffsetZ);
        rig.flyingShoes.rotation.set(es.shoesSpin, 0, 0);
      }

      if (es.phase === 'burp' && this.deathBeatStage < 1) {
        this.deathBeatStage = 1;
        this.addTrauma(0.45);
        this.spawnBurst(this.pitStartPos.x, this.pitStartPos.y + 1.5, this.pitStartPos.z + 0.55, 16, 0xbef264);
      }
      if (es.phase === 'shoesLanded' && this.deathBeatStage < 2) {
        this.deathBeatStage = 2;
        this.audio.playStep();
        this.spawnBurst(this.pitStartPos.x, this.pitStartPos.y + 0.25, this.pitStartPos.z + 2.1, 10, 0xead49c);
      }
    } else if (this.deathStyle === 'spinFaint') {
      // Pinstripe Potoroo bullet death: wild dizzy spin -> topple flat backward -> fainted with orbiting stars!
      rig.root.position.copy(this.pitStartPos);
      this.heroShadow.visible = true;
      if (elapsed < 1.25) {
        const u = elapsed / 1.25;
        const spinEase = 1 - Math.pow(1 - u, 1.35);
        rig.root.rotation.y = spinEase * Math.PI * 8;
        rig.bodyGroup.position.set(0, Math.sin(u * Math.PI) * 0.22, 0);
        rig.bodyGroup.rotation.set(0, 0, Math.sin(elapsed * 18) * 0.14);
        rig.bodyGroup.scale.set(1, 1, 1);
        rig.leftArm.rotation.set(0, 0, -1.55);
        rig.rightArm.rotation.set(0, 0, 1.55);
        rig.leftLeg.rotation.set(0, 0, 0.22);
        rig.rightLeg.rotation.set(0, 0, -0.22);
        rig.spinTornado.visible = false;
        if (this.spinFaintStars) this.spinFaintStars.visible = false;
        this.updateCrashGlbPose({ state: 'spin', time: elapsed, expr: 'shock' }, dt, 14);
      } else if (elapsed < 1.95) {
        const u = THREE.MathUtils.clamp((elapsed - 1.25) / 0.7, 0, 1);
        const fallEase = u < 0.7 ? (u / 0.7) * (u / 0.7) : 1;
        const bounce = u >= 0.7 ? Math.sin(((u - 0.7) / 0.3) * Math.PI) * 0.12 : 0;
        rig.spinTornado.visible = false;
        rig.root.rotation.y = 0;
        rig.bodyGroup.scale.set(1, 1, 1);
        rig.bodyGroup.rotation.set(-fallEase * (Math.PI / 2 - 0.06) + bounce, 0, Math.sin(u * Math.PI) * 0.14);
        rig.bodyGroup.position.set(0, fallEase * 0.44 + bounce * 0.18, 0);
        rig.leftArm.rotation.set(0.2, 0, -1.35);
        rig.rightArm.rotation.set(0.2, 0, 1.35);
        rig.leftLeg.rotation.set(0.1, 0, 0.15);
        rig.rightLeg.rotation.set(-0.1, 0, -0.15);
        if (u >= 0.7 && this.deathBeatStage < 1) {
          this.deathBeatStage = 1;
          this.audio.playDeathCollapse();
          this.addTrauma(0.35);
          this.spawnBurst(this.pitStartPos.x, this.pitStartPos.y + 0.35, this.pitStartPos.z - 0.85, 14, 0xead49c);
        }
        if (this.spinFaintStars) this.spinFaintStars.visible = false;
        this.updateCrashGlbPose({ state: 'map_faint', time: elapsed, expr: 'shock' }, dt, 18);
      } else {
        rig.spinTornado.visible = false;
        rig.root.rotation.y = 0;
        rig.bodyGroup.scale.set(1, 1, 1);
        rig.bodyGroup.rotation.set(-(Math.PI / 2 - 0.06), 0, 0);
        rig.bodyGroup.position.set(0, 0.44, 0);
        rig.leftArm.rotation.set(0.2, 0, -1.35);
        rig.rightArm.rotation.set(0.2, 0, 1.35);
        rig.leftLeg.rotation.set(0.1, 0, 0.15);
        rig.rightLeg.rotation.set(-0.1, 0, -0.15);
        this.updateCrashGlbPose({ state: 'map_faint', time: elapsed, expr: 'shock' }, dt, 10);
        if (this.spinFaintStars) {
          this.spinFaintStars.visible = true;
          this.spinFaintStars.position.set(0, 1.05 + Math.sin(elapsed * 4.5) * 0.06, -1.45);
          this.spinFaintStars.rotation.y = elapsed * 4.8;
          for (let s = 0; s < 3; s++) {
            const star = this.spinFaintStars.getObjectByName(`spinFaintStar-${s}`);
            if (star) {
              star.rotation.z = elapsed * 5 + s;
              star.position.y = Math.sin(elapsed * 6 + s * 2.1) * 0.08;
            }
          }
        }
      }
    } else {
      // 'pit' (3.6s): Coyote pause -> wide-eyed flailing plummet (NO spin!) -> thud -> sneakers rocket out!
      this.heroShadow.visible = false;
      rig.root.rotation.y = 0;
      if (elapsed < 0.55) {
        // Coyote mid-air realization wave
        rig.root.position.copy(this.pitStartPos);
        rig.bodyGroup.rotation.set(0, 0, 0);
        rig.leftArm.rotation.z = -1.9 + Math.sin(elapsed * 22) * 0.4;
        rig.rightArm.rotation.z = 1.9 - Math.sin(elapsed * 22) * 0.4;
        this.updateCrashGlbPose({ state: 'death_pit_coyote', time: elapsed, expr: 'shock' }, dt, 24);
      } else if (elapsed < 1.75) {
        // Flailing cartoon plummet facing camera
        this.playerPos.y -= dt * 11.5;
        rig.root.position.copy(this.playerPos);
        rig.bodyGroup.rotation.set(0, 0, Math.sin(elapsed * 16) * 0.14);
        rig.leftArm.rotation.z = -1.6 + Math.sin(elapsed * 28) * 0.9;
        rig.rightArm.rotation.z = 1.6 - Math.sin(elapsed * 28) * 0.9;
        rig.leftLeg.rotation.x = Math.sin(elapsed * 26) * 0.9;
        rig.rightLeg.rotation.x = -Math.sin(elapsed * 26) * 0.9;
        this.updateCrashGlbPose({ state: 'death_pit_fall', time: elapsed, expr: 'shock' }, dt, 24);
      } else if (elapsed < 2.25) {
        // Thud burst from bottom of pit
        rig.bodyGroup.visible = false;
        if (this.deathBeatStage < 1) {
          this.deathBeatStage = 1;
          this.audio.playCrusherSlam();
          this.addTrauma(0.5);
          this.spawnBurst(this.pitStartPos.x, Math.max(-2.0, this.pitStartPos.y - 1.2), this.pitStartPos.z, 18, 0xffe066);
        }
      } else {
        // Both sneakers shoot straight up high above the rim and tumble back down!
        if (this.deathBeatStage < 2) {
          this.deathBeatStage = 2;
          this.audio.playBounceCrate();
        }
        rig.bodyGroup.visible = false;
        rig.flyingShoes.visible = true;
        rig.root.position.set(this.pitStartPos.x, Math.max(0, this.pitStartPos.y), this.pitStartPos.z);
        const u = THREE.MathUtils.clamp((elapsed - 2.25) / 1.35, 0, 1);
        const arcY = -1.8 + Math.sin(u * Math.PI) * 5.8;
        rig.flyingShoes.position.set(0, arcY, 0);
        rig.flyingShoes.rotation.x = u * Math.PI * 6;
        rig.flyingShoes.rotation.z = Math.sin(u * 14) * 0.45;
      }
    }

    if (this.playerDeadTimer <= 0) {
      this.resetDeathVisuals();
      const target = this.pendingGameOver
        ? 'game_over'
        : shouldResetBossOnRespawn(this.stage.kind, this.pendingGameOver)
          ? 'boss_reset'
          : 'respawn';
      this.startBlackoutTransition(target);
    }
  }

  private updatePlatforms(dt: number): void {
    for (const p of this.platforms) {
      p.prevX = p.curX;
      p.prevY = p.curY;
      p.prevZ = p.curZ;

      if (!p.active) continue;

      if (p.def.kind === 'moving') {
        const amp = p.def.moveAmp ?? 2.0;
        const spd = p.def.moveSpeed ?? 1.5;
        const ph = p.def.movePhase ?? 0;
        const delta = Math.sin(this.elapsedSeconds * spd + ph) * amp;
        p.curX = p.def.x + (p.def.moveAxis === 'x' ? delta : 0);
        p.curY = p.def.y + (p.def.moveAxis === 'y' ? delta : 0);
        p.curZ = p.def.z + (p.def.moveAxis === 'z' ? delta : 0);
        p.mesh.position.set(p.curX, p.curY, p.curZ);
      } else if (p.def.kind === 'crumbling') {
        if (p.crumbleState === 'shaking') {
          p.crumbleTimer -= dt;
          p.mesh.position.x = p.curX + Math.sin(this.totalTime * 55) * 0.08;
          if (p.crumbleTimer <= 0) {
            p.crumbleState = 'fallen';
            p.crumbleTimer = 2.8;
            this.spawnBurst(p.curX, p.curY + 0.5, p.curZ, 8, 0x7c8a85);
          }
        } else if (p.crumbleState === 'fallen') {
          p.crumbleTimer -= dt;
          p.curY -= dt * 16;
          p.mesh.position.y = p.curY;
          if (p.crumbleTimer <= 0) {
            p.crumbleState = 'idle';
            p.curY = p.def.y;
            p.mesh.position.set(p.def.x, p.def.y, p.def.z);
          }
        }
      } else if (p.def.kind === 'driftLeaf' || p.def.kind === 'rideFloor') {
        const wasTriggered = p.rideTriggered;
        const step = computeRidePlatformStep({
          startX: p.def.x,
          startY: p.def.y,
          startZ: p.def.z,
          rideVecX: p.def.rideVecX ?? 0,
          rideVecZ: p.def.rideVecZ ?? -12,
          rideSpeed: p.def.rideSpeed ?? 5.5,
          progress: p.rideProgress,
          triggered: p.rideTriggered,
          playerStanding: this.grounded && this.standingPlatform === p,
          dt,
        });
        p.rideTriggered = step.triggered;
        p.rideProgress = step.progress;
        p.rideFinished = step.finished;
        p.curX = step.x;
        p.curY = step.y;
        p.curZ = step.z;
        p.mesh.position.set(p.curX, p.curY, p.curZ);
        if (!wasTriggered && step.triggered) {
          this.audio.playSwitch();
          this.addTrauma(0.18);
          this.spawnBurst(p.curX, p.curY + 0.65, p.curZ, 10, p.def.kind === 'driftLeaf' ? 0x6bff5c : 0xffd240);
        }

        // Check Ride Floor obstacle shapes (dodge monoliths / jump bars / spin-smash crystal gates)
        if (p.def.kind === 'rideFloor' && p.rideObstacles.length > 0 && this.playerDeadTimer <= 0) {
          for (const obs of p.rideObstacles) {
            if (obs.smashed) continue;
            const res = evaluateRideObstacleHit({
              shape: obs.shape,
              playerX: this.playerPos.x,
              playerY: this.playerPos.y,
              playerZ: this.playerPos.z,
              playerRadius: 0.42,
              playerHeight: 1.45,
              spinning: this.spinTimer > 0,
              obsX: obs.x,
              obsBaseY: obs.baseY,
              obsZ: obs.z,
              obsW: obs.w,
              obsH: obs.h,
              obsD: obs.d,
            });
            if (res === 'smash') {
              obs.smashed = true;
              obs.mesh.visible = false;
              this.grantFruits(5);
              this.audio.playGlassShatter();
              this.addTrauma(0.32);
              this.spawnBurst(this.playerPos.x, obs.baseY + obs.h * 0.5, obs.z, 14, obs.color);
              this.emitHud();
            } else if (res === 'hit') {
              this.damagePlayer('squash');
            }
          }
        }
      }
    }
  }

  private activateSwitchBridge(): void {
    if (this.switchActivated) return;
    this.switchActivated = true;
    this.audio.playSwitch();
    this.addTrauma(0.32);
    for (const p of this.platforms) {
      if (p.def.kind === 'switchBridge') {
        p.active = true;
        p.mesh.visible = true;
        if (p.ghostMesh) p.ghostMesh.visible = false;
        this.spawnBurst(p.curX, p.curY + 0.8, p.curZ, 12, 0xaee83b);
      }
    }
  }

  private updatePlayer(dt: number): void {
    const camZone =
      this.stage.kind === 'platformer'
        ? resolveActiveCameraZone(this.playerPos.x, this.playerPos.z, this.stage.cameraZones)
        : null;
    const isStrict2d = camZone?.mode === 'side2d' && (camZone.corridorZHalfWidth ?? 1) <= 0.35;

    if (this.grounded && this.standingPlatform) {
      this.playerPos.x += this.standingPlatform.curX - this.standingPlatform.prevX;
      this.playerPos.y += this.standingPlatform.curY - this.standingPlatform.prevY;
      if (!isStrict2d) {
        this.playerPos.z += this.standingPlatform.curZ - this.standingPlatform.prevZ;
      }
    }

    let moveX = this.gpMoveX + this.vMoveX;
    let moveZ = this.gpMoveZ + this.vMoveZ;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) moveX -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) moveX += 1;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) moveZ -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) moveZ += 1;
    moveX = THREE.MathUtils.clamp(moveX, -1, 1);
    moveZ = THREE.MathUtils.clamp(moveZ, -1, 1);

    if (isStrict2d) {
      // Pure 2D mode (e.g. Stormy Ascent): lock movement strictly to X so W/S never nudges Crash off steps!
      moveZ = 0;
    } else if (camZone?.mode === 'side2d') {
      // In 2D segments inside 3D levels, damp Z movement along the corridor
      moveZ *= 0.45;
    }

    const len = Math.hypot(moveX, moveZ);
    const inputThrottle = Math.min(1, len);
    const speed = computePlayerMoveSpeed(this.turboMode);
    const isStandingOnIce =
      this.grounded && !this.onRopeGrounded && this.standingPlatform?.def.kind === 'ice';
    const groundDamping =
      this.grounded && !this.onRopeGrounded
        ? computeGroundFrictionDamping(this.standingPlatform?.def.kind)
        : 14;
    const accelRate = isStandingOnIce ? 2.6 : 16;
    let targetLean = 0;
    if (len > 0) {
      moveX /= len;
      moveZ /= len;
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, moveX * speed * inputThrottle, accelRate, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, moveZ * speed * inputThrottle, accelRate, dt);
      const targetYaw = Math.atan2(moveX, moveZ);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 14);
      targetLean = THREE.MathUtils.clamp(-diff * 0.25, -0.22, 0.22);
    } else {
      this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, groundDamping, dt);
      this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, groundDamping, dt);
    }
    this.turnLean = THREE.MathUtils.damp(this.turnLean, targetLean, 12, dt);

    // Spin attack trigger
    if (this.spinCooldown > 0) this.spinCooldown -= dt;
    if (this.spinJustPressed && this.spinTimer <= 0 && this.spinCooldown <= 0) {
      this.spinTimer = SPIN_DURATION;
      this.spinCooldown = SPIN_COOLDOWN;
      this.audio.playSpin();
    }
    this.spinJustPressed = false;
    if (this.spinTimer > 0) {
      this.spinTimer = Math.max(0, this.spinTimer - dt);
    }

    // Jump timing
    const jumpRes = stepJumpTiming(
      this.jumpTiming,
      this.grounded,
      this.jumpJustPressed,
      dt,
    );
    this.jumpTiming = jumpRes.nextState;
    this.jumpJustPressed = false;

    if (jumpRes.shouldJump) {
      const horizSpeedPre = Math.hypot(this.playerVel.x, this.playerVel.z);
      this.jumpIsFlip = shouldTriggerFrontFlip(len, horizSpeedPre);
      this.jumpFlipProgress = 0;
      this.playerVel.y = computePlayerJumpVelocity(this.superJump);
      this.grounded = false;
      this.standingPlatform = null;
      this.onRopeGrounded = false;
      this.squashX = 0.84;
      this.squashY = 1.22;
      this.audio.playJump(false, this.jumpIsFlip);
      this.spawnBurst(this.playerPos.x, this.playerPos.y, this.playerPos.z, 4, 0xead49c);
    }

    if (this.jumpJustReleased) {
      this.playerVel.y = applyVariableJumpCut(this.playerVel.y, true);
      this.jumpJustReleased = false;
    }

    // Apply gravity & integrate
    this.playerVel.y += GRAVITY * dt;
    const prevY = this.playerPos.y;
    this.playerPos.x += this.playerVel.x * dt;
    this.playerPos.y += this.playerVel.y * dt;
    this.playerPos.z += this.playerVel.z * dt;

    if (camZone?.mode === 'side2d' && camZone.corridorZ !== undefined) {
      if (isStrict2d) {
        this.playerPos.z = camZone.corridorZ;
        this.playerVel.z = 0;
      } else {
        if (Math.abs(moveZ) < 0.05) {
          this.playerPos.z = THREE.MathUtils.damp(this.playerPos.z, camZone.corridorZ, 9, dt);
        }
        this.playerPos.z = clampToCorridorZ(
          this.playerPos.z,
          camZone.corridorZ,
          camZone.corridorZHalfWidth ?? 0.72,
        );
      }
    }

    // Platform top collision
    const wasGrounded = this.grounded;
    const wasGroundedOnRope = this.onRopeGrounded;
    this.grounded = false;
    this.standingPlatform = null;
    this.onRopeGrounded = false;
    const playerRadius = 0.44;

    for (const p of this.platforms) {
      if (!p.active || p.crumbleState === 'fallen') continue;
      if (p.def.kind === 'hollow' && isHollowPlankCenterGap(this.playerPos.x, p.curX, p.def.w)) {
        continue;
      }
      const isArchBridge = p.def.id === 'c2-wf1' || p.def.id === 'c2-is5';
      const zNormBridge = isArchBridge
        ? (this.playerPos.z - p.curZ) / (p.def.d * 0.5)
        : 1;
      const bridgeArchY = isArchBridge
        ? 0.04 + Math.max(0, 1 - zNormBridge * zNormBridge) * 0.56
        : 0;
      const topY = p.curY + p.def.h / 2 + bridgeArchY;
      const box = {
        x: p.curX,
        y: p.curY,
        z: p.curZ,
        hw: p.def.w / 2,
        hh: p.def.h / 2,
        hd: p.def.d / 2,
      };
      if (overlapsXz(this.playerPos.x, this.playerPos.z, playerRadius, box)) {
        const snapDown = isArchBridge && wasGrounded ? 0.16 : 0.09;
        if (this.playerVel.y <= 0 && prevY >= topY - 0.5 && this.playerPos.y <= topY + snapDown) {
          this.playerPos.y = topY;
          this.playerVel.y = 0;
          this.grounded = true;
          this.standingPlatform = p;
          if (p.def.kind === 'crumbling' && p.crumbleState === 'idle') {
            p.crumbleState = 'shaking';
            p.crumbleTimer = computeCrumbleShakeSeconds(this.stage.id, p.def.kind);
          }
          break;
        }
      }
    }

    // Road to Nowhere Rope-Walk Exploit: allow standing & running atop left/right golden suspension ropes
    if (!this.grounded && this.stage.id === 'road-to-nowhere') {
      const rope = findRoadToNowhereRopeSupport(
        this.playerPos.x,
        this.playerPos.y,
        prevY,
        this.playerPos.z,
        this.playerVel.y,
        wasGroundedOnRope,
      );
      if (rope.onRope) {
        this.playerPos.y = rope.ropeY;
        this.playerVel.y = 0;
        this.grounded = true;
        this.onRopeGrounded = true;
      }
    }

    // Fallen Brio stone blocks act as solid rideable platforms so Crash can jump-stomp Hulk Brio's head!
    for (const b of this.brioBlocks) {
      if (!b.landed || b.life <= 0.15) continue;
      const topY = b.h;
      const box = {
        x: b.x,
        y: b.y + b.h / 2,
        z: b.z,
        hw: b.w / 2,
        hh: b.h / 2,
        hd: b.d / 2,
      };
      if (overlapsXz(this.playerPos.x, this.playerPos.z, playerRadius, box)) {
        if (this.playerVel.y <= 0 && prevY >= topY - 0.36 && this.playerPos.y <= topY + 0.08) {
          this.playerPos.y = topY;
          this.playerVel.y = 0;
          this.grounded = true;
          break;
        }
      }
    }

    // Pinstripe office desk & armchairs support standing on top when jumped onto
    if (this.stage.kind === 'boss' && this.bossKind === 'pinstripe') {
      for (const box of PINSTRIPE_COVER_BOXES) {
        const topY = box.y + box.hh;
        if (overlapsXz(this.playerPos.x, this.playerPos.z, playerRadius, box)) {
          if (this.playerVel.y <= 0 && prevY >= topY - 0.36 && this.playerPos.y <= topY + 0.08) {
            this.playerPos.y = topY;
            this.playerVel.y = 0;
            this.grounded = true;
            break;
          }
        }
      }
    }

    // Crate top collision / stomp / bounce / iron solid
    if (this.playerVel.y <= 0) {
      for (const c of this.crates) {
        if (c.broken) continue;
        const cTop = c.def.y + 1.08;
        if (
          Math.abs(this.playerPos.x - c.def.x) <= 0.75 &&
          Math.abs(this.playerPos.z - c.def.z) <= 0.75 &&
          prevY >= cTop - 0.35 &&
          this.playerPos.y <= cTop + 0.1
        ) {
          if (c.def.kind === 'iron') {
            const impactVy = Math.abs(this.playerVel.y);
            this.playerPos.y = cTop;
            this.playerVel.y = 0;
            this.grounded = true;
            if (!wasGrounded && impactVy > 1.5) {
              this.triggerCrateSquash(c, 0.20, 0.10);
            }
          } else if (c.def.kind === 'bounce') {
            if (c.timeBonusSeconds && c.timeBonusSeconds > 0) {
              this.smashCrate(c);
              this.playerPos.y = cTop;
              this.playerVel.y = BOUNCE_CRATE_VELOCITY * 0.92;
              this.grounded = false;
            } else {
              this.playerPos.y = cTop;
              this.playerVel.y = BOUNCE_CRATE_VELOCITY;
              this.grounded = false;
              const bounceHoriz = Math.hypot(this.playerVel.x, this.playerVel.z);
              this.jumpIsFlip = shouldTriggerFrontFlip(len, bounceHoriz);
              this.jumpFlipProgress = 0;
              this.triggerCrateSquash(c, 0.28, 0.22);
              this.squashX = 0.8;
              this.squashY = 1.26;
              this.audio.playBounceCrate();
              if (!c.bounceFruitDropped) {
                c.bounceFruitDropped = true;
                this.dropCrateWumpas(c.def.x, c.def.y, c.def.z, 1);
              }
              this.spawnBurst(c.def.x, cTop, c.def.z, 8, 0xffe066);
            }
          } else if (c.def.kind === 'tnt') {
            this.playerPos.y = cTop;
            this.playerVel.y = JUMP_VELOCITY * 0.85;
            this.grounded = false;
            if (!c.tntActive) {
              this.activateTntCrate(c);
            } else {
              this.triggerCrateSquash(c, 0.20, 0.13);
            }
          } else if (c.def.kind === 'nitro') {
            this.detonateCrate(c);
          } else {
            this.smashCrate(c);
            this.playerPos.y = cTop;
            this.playerVel.y = JUMP_VELOCITY * 0.78;
            this.grounded = false;
          }
          break;
        }
      }
    }

    // Solid crate push-out (always push out for iron; push out non-nitro crates when not spinning)
    for (const c of this.crates) {
      if (c.broken || c.def.kind === 'nitro') continue;
      if (this.spinTimer > 0 && c.def.kind !== 'iron') continue;
      if (this.playerPos.y >= c.def.y + 0.92 || this.playerPos.y + 1.4 <= c.def.y) continue;
      const dx = this.playerPos.x - c.def.x;
      const dz = this.playerPos.z - c.def.z;
      const minDist = 0.96;
      if (Math.abs(dx) < minDist && Math.abs(dz) < minDist) {
        const bumpSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
        if (bumpSpeed > 3.5 && c.bounceAnim <= 0.01) {
          this.triggerCrateSquash(c, 0.18, 0.09);
        }
        if (Math.abs(dx) > Math.abs(dz)) {
          this.playerPos.x = c.def.x + Math.sign(dx || 1) * minDist;
          this.playerVel.x = 0;
        } else {
          this.playerPos.z = c.def.z + Math.sign(dz || 1) * minDist;
          this.playerVel.z = 0;
        }
      }
    }

    // Keep Crash neatly inside enclosed boss rooms (Papu Papu hut + throne, Koala Kong walls, N. Brio lab)
    if (this.stage.kind === 'boss') {
      if (this.bossKind === 'pongo') {
        // Solid Papu throne push-out at back of hut (z < -5.85)
        if (Math.abs(this.playerPos.x) < 1.85 && this.playerPos.z < -5.85) {
          if (this.playerPos.z > -6.3) {
            this.playerPos.z = -5.85;
          } else {
            this.playerPos.x = Math.sign(this.playerPos.x || 1) * 1.85;
          }
        }
        const r = Math.hypot(this.playerPos.x, this.playerPos.z);
        if (r > 7.5) {
          const s = 7.5 / r;
          this.playerPos.x *= s;
          this.playerPos.z *= s;
        }
      } else if (this.bossKind === 'kong') {
        this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -6.9, 6.9);
        this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, 0.2, 5.7);
      } else if (this.bossKind === 'brio') {
        // Side push-out against fallen solid ceiling stone blocks
        for (const b of this.brioBlocks) {
          if (!b.landed || b.life <= 0.15 || this.playerPos.y >= b.h - 0.12) continue;
          const dx = this.playerPos.x - b.x;
          const dz = this.playerPos.z - b.z;
          const hx = b.w / 2 + 0.42;
          const hz = b.d / 2 + 0.42;
          if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
            if (hx - Math.abs(dx) < hz - Math.abs(dz)) {
              this.playerPos.x = b.x + Math.sign(dx || 1) * hx;
              this.playerVel.x = 0;
            } else {
              this.playerPos.z = b.z + Math.sign(dz || 1) * hz;
              this.playerVel.z = 0;
            }
          }
        }
        this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -4.85, 4.85);
        this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -4.6, 5.1);
      } else if (this.bossKind === 'pinstripe') {
        for (const box of PINSTRIPE_COVER_BOXES) {
          const topY = box.y + box.hh;
          if (this.playerPos.y >= topY - 0.14) continue;
          const dx = this.playerPos.x - box.x;
          const dz = this.playerPos.z - box.z;
          const hx = box.hw + 0.35;
          const hz = box.hd + 0.35;
          if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
            if (hx - Math.abs(dx) < hz - Math.abs(dz)) {
              this.playerPos.x = box.x + Math.sign(dx || 1) * hx;
              this.playerVel.x = 0;
            } else {
              this.playerPos.z = box.z + Math.sign(dz || 1) * hz;
              this.playerVel.z = 0;
            }
          }
        }
        this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -5.6, 5.6);
        this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -4.55, 4.65);
      }
    }

    // Landing squash
    if (!wasGrounded && this.grounded) {
      this.squashX = 1.22;
      this.squashY = 0.78;
      this.jumpIsFlip = false;
      this.jumpFlipProgress = 0;
      this.audio.playStep();
      this.spawnBurst(this.playerPos.x, this.playerPos.y, this.playerPos.z, 5, 0xead49c);
    }

    // Spin attack hitbox against crates & enemies
    if (this.spinTimer > 0) {
      for (const c of this.crates) {
        if (c.broken) continue;
        if (
          isWithinSpinHit(
            this.playerPos.x,
            this.playerPos.y,
            this.playerPos.z,
            c.def.x,
            c.def.y,
            c.def.z,
          )
        ) {
          const outcome = resolveCrateSpinOutcome(c.def.kind);
          if (outcome.action === 'indestructible') {
            if (c.bounceAnim <= 0.01) {
              this.audio.playMetalClang();
              this.spawnBurst(c.def.x, c.def.y + 0.5, c.def.z, 6, 0x99e2ff);
              this.triggerCrateSquash(c, 0.20, 0.10);
            }
          } else if (outcome.action === 'explode_instant' || outcome.action === 'start_tnt') {
            this.detonateCrate(c);
          } else {
            this.smashCrate(c);
          }
        }
      }

      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (
          isWithinSpinHit(
            this.playerPos.x,
            this.playerPos.y,
            this.playerPos.z,
            e.x,
            e.y,
            e.z,
            0.25,
          )
        ) {
          if (isEnemyInvulnerableToPlayer(e.def.kind)) {
            this.damagePlayer(resolveEnemyDeathStyle(e.def.kind), e);
          } else {
            this.koEnemy(e, true);
          }
        }
      }

      for (const f of this.fruits) {
        if ((f.pickupDelay ?? 0) > 0) continue;
        if (
          shouldSpinHitLooseFruit(
            this.playerPos.x,
            this.playerPos.y,
            this.playerPos.z,
            f.x,
            f.y,
            f.z,
            true,
            f.collected,
          )
        ) {
          f.collected = true;
          f.spunAway = true;
          f.spunTimer = 0.42;
          const v = computeSpinLaunchVelocity(this.playerPos.x, this.playerPos.z, f.x, f.z, 19, 10.5);
          f.vx = v.vx;
          f.vy = v.vy;
          f.vz = v.vz;
          this.audio.playSpinHit(1.06);
          this.spawnBurst(f.x, f.y + 0.35, f.z, 9, 0xffaa22);
        }
      }
    }

    // Silent invisible checkpoint directly behind the 3rd (last) bonus round token
    if (
      this.invisibleCheckpointPos &&
      !this.invisibleCheckpointTriggered &&
      !this.stage.bonus &&
      !this.timeTrialActive
    ) {
      const dCp = Math.hypot(
        this.playerPos.x - this.invisibleCheckpointPos.x,
        this.playerPos.z - this.invisibleCheckpointPos.z,
      );
      if (dCp < 2.4 && Math.abs(this.playerPos.y - this.invisibleCheckpointPos.y) < 3.6) {
        this.invisibleCheckpointTriggered = true;
        this.checkpointReached = true;
        this.checkpointPos.copy(this.invisibleCheckpointPos);
      }
    }

    // Pitfall / river drowning / bonus exit check
    if (this.stage.bonus && this.playerPos.y < -5.5) {
      this.returnFromBonusRound('pit');
      return;
    }
    const pitLimit =
      this.stage.id === 'stormy-ascent' || this.stage.id === 'side-shadow-keep'
        ? computeStormyPitLimit(this.playerPos.x, this.stage.platforms)
        : this.stage.id === 'road-to-nowhere'
          ? -6.5
          : this.stage.id === 'ch2-level'
            ? getCreekRiverSurfaceY(this.playerPos.z) - 0.14
            : this.stage.kind === 'boss' &&
                (this.bossKind === 'madcap' || this.bossKind === 'kong' || this.bossKind === 'volt')
              ? -1.15
              : -4.2;
    if (this.playerPos.y < pitLimit) {
      if (shouldIgnorePlayerHarm(this.godMode)) {
        if (this.playerPos.y < this.checkpointPos.y - 10) {
          this.playerPos.set(
            this.checkpointPos.x,
            this.checkpointPos.y + 1.2,
            this.checkpointPos.z,
          );
          this.playerVel.set(0, 0, 0);
        } else {
          this.playerPos.y = computeGodModePitRecoveryY(pitLimit);
          this.playerVel.y = computePlayerJumpVelocity(true) * 1.1;
        }
        this.grounded = false;
        this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.4, this.playerPos.z, 10, 0xffe066);
        return;
      }
      this.startPlayerDeath(this.stage.id === 'ch2-level' ? 'drowning' : 'pit');
      return;
    }

    // Animate Bandicoot Rig smoothly
    this.squashX = THREE.MathUtils.damp(this.squashX, 1, 14, dt);
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 14, dt);

    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (this.grounded && horizSpeed > 0.4) {
      this.walkPhase += horizSpeed * dt * 1.45;
      if (horizSpeed > 4.6) {
        this.stepDustAccum += dt;
        if (this.stepDustAccum >= 0.21) {
          this.stepDustAccum = 0;
          this.audio.playStep();
          this.spawnBurst(this.playerPos.x, this.playerPos.y, this.playerPos.z, 2, 0xe8d090);
        }
      }
    }

    this.heroRig.root.position.copy(this.playerPos);
    this.heroRig.root.scale.set(this.squashX, this.squashY, this.squashX);

    let dangerNearby = this.stage.kind === 'boss' && this.bossPhase === 'attack';
    if (!dangerNearby) {
      for (const c of this.crates) {
        if (c.broken) continue;
        if (c.tntActive || c.def.kind === 'nitro') {
          const d = Math.hypot(c.def.x - this.playerPos.x, c.def.z - this.playerPos.z);
          if (d < (c.tntActive ? 4.8 : 3.6)) {
            dangerNearby = true;
            break;
          }
        }
      }
    }
    if (!dangerNearby) {
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (Math.hypot(e.x - this.playerPos.x, e.z - this.playerPos.z) < 3.8) {
          dangerNearby = true;
          break;
        }
      }
    }
    if (!dangerNearby) {
      for (const pr of this.projectiles) {
        if (!pr.deflected && !pr.landed && Math.hypot(pr.x - this.playerPos.x, pr.z - this.playerPos.z) < 5.2) {
          dangerNearby = true;
          break;
        }
      }
    }

    const isPinstripeCover =
      this.stage.kind === 'boss' &&
      this.bossKind === 'pinstripe' &&
      (this.bossPhase === 'windup' || this.bossPhase === 'attack') &&
      this.grounded &&
      horizSpeed <= 0.45 &&
      this.spinTimer <= 0;

    const expr = resolveCrashExpression({
      horizSpeed,
      velY: this.playerVel.y,
      velZ: this.playerVel.z,
      grounded: this.grounded,
      spinning: this.spinTimer > 0,
      dangerNearby: dangerNearby || isPinstripeCover,
    });
    const effectiveExpr = this.spinTimer > 0 ? 'spin' : isPinstripeCover ? 'scared' : expr;
    setBandicootExpression(this.heroRig, effectiveExpr);

    let glbState: CrashAnimState = 'breathe';
    let glbSwing = 0;
    let glbDamp = 16;

    if (this.spinTimer > 0) {
      glbState = 'spin';
      glbDamp = 28;
      this.playerIdleTimer = 0;
      this.heroRig.idleWumpa.visible = false;
      this.heroRig.bodyGroup.position.set(0, 0, 0);
      this.heroRig.bodyGroup.rotation.x = 0;
      this.heroRig.bodyGroup.rotation.y += dt * 44;
      this.heroRig.bodyGroup.rotation.z = 0;
      this.heroRig.bodyGroup.scale.set(1.06, 0.94, 1.06);
      this.heroRig.spinTornado.visible = true;
      this.heroRig.spinTornado.rotation.y -= dt * 38;
      this.heroRig.spinTornado.rotation.x = Math.sin(this.totalTime * 32) * 0.08;
      this.heroRig.leftArm.rotation.set(0, 0, -1.52);
      this.heroRig.rightArm.rotation.set(0, 0, 1.52);
      this.heroRig.leftLeg.rotation.set(0, 0, 0.22);
      this.heroRig.rightLeg.rotation.set(0, 0, -0.22);
      this.spawnBurst(
        this.playerPos.x + Math.cos(this.totalTime * 38) * 0.85,
        this.playerPos.y + 0.85,
        this.playerPos.z + Math.sin(this.totalTime * 38) * 0.85,
        1,
        0xffc833,
      );
    } else {
      this.heroRig.spinTornado.visible = false;
      this.heroRig.spinTornado.rotation.x = 0;
      this.heroRig.bodyGroup.scale.set(1, 1, 1);
      this.heroRig.leftLeg.rotation.z = 0;
      this.heroRig.rightLeg.rotation.z = 0;
      this.heroRig.bodyGroup.rotation.y = 0;
      this.heroRig.bodyGroup.rotation.z = this.turnLean;
      this.heroRig.root.rotation.y = this.playerYaw;

      if (!this.grounded) {
        this.playerIdleTimer = 0;
        this.heroRig.idleWumpa.visible = false;
        if (this.jumpIsFlip) {
          glbState = 'flip';
          glbDamp = 24;
          this.jumpFlipProgress = Math.min(1, this.jumpFlipProgress + dt / 0.72);
          const flipTx = computeFrontFlipTransform(this.jumpFlipProgress, 0.92);
          this.heroRig.bodyGroup.rotation.x = flipTx.angleX;
          this.heroRig.bodyGroup.position.set(0, flipTx.offsetY, flipTx.offsetZ);
          const tuck = Math.sin(this.jumpFlipProgress * Math.PI);
          this.heroRig.leftLeg.rotation.x = -1.15 * tuck;
          this.heroRig.rightLeg.rotation.x = -1.15 * tuck;
          this.heroRig.leftArm.rotation.set(0.55 * tuck, 0, -0.35);
          this.heroRig.rightArm.rotation.set(0.55 * tuck, 0, 0.35);
          this.heroRig.headGroup.rotation.set(0.38 * tuck, 0, 0);
        } else {
          glbState = this.playerVel.y > -0.5 ? 'jump' : 'fall';
          glbDamp = 14;
          const jumpPose = computeDefaultJumpPose(this.playerVel.y, this.totalTime);
          this.heroRig.bodyGroup.position.set(0, 0, 0);
          this.heroRig.bodyGroup.rotation.x = THREE.MathUtils.damp(
            this.heroRig.bodyGroup.rotation.x,
            jumpPose.torsoPitchX,
            12,
            dt,
          );
          this.heroRig.leftLeg.rotation.x = THREE.MathUtils.damp(
            this.heroRig.leftLeg.rotation.x,
            jumpPose.leftLegX,
            14,
            dt,
          );
          this.heroRig.rightLeg.rotation.x = THREE.MathUtils.damp(
            this.heroRig.rightLeg.rotation.x,
            jumpPose.rightLegX,
            14,
            dt,
          );
          this.heroRig.leftArm.rotation.set(
            THREE.MathUtils.damp(this.heroRig.leftArm.rotation.x, jumpPose.armPitchX, 16, dt),
            0,
            THREE.MathUtils.damp(this.heroRig.leftArm.rotation.z, jumpPose.leftArmZ, 16, dt),
          );
          this.heroRig.rightArm.rotation.set(
            THREE.MathUtils.damp(this.heroRig.rightArm.rotation.x, jumpPose.armPitchX, 16, dt),
            0,
            THREE.MathUtils.damp(this.heroRig.rightArm.rotation.z, jumpPose.rightArmZ, 16, dt),
          );
          this.heroRig.headGroup.rotation.set(
            THREE.MathUtils.damp(this.heroRig.headGroup.rotation.x, jumpPose.headPitchX, 10, dt),
            0,
            0,
          );
        }
      } else {
        this.jumpIsFlip = false;
        this.jumpFlipProgress = 0;

        if (horizSpeed > 0.45) {
          this.playerIdleTimer = 0;
          this.heroRig.idleWumpa.visible = false;
          const swingFactor = Math.min(1, horizSpeed / 6);
          glbSwing = swingFactor;

          if (expr === 'scared') {
            glbState = 'scared_run';
            glbDamp = 20;
            // Classic Crash scared flee run: hunched torso, wide pumping stride, forearms tucked tight in front of chest!
            const scaredPhase = this.walkPhase * 1.25;
            const swing = Math.sin(scaredPhase) * swingFactor * 0.88;
            this.heroRig.bodyGroup.rotation.x = 0.16;
            this.heroRig.bodyGroup.position.set(0, Math.abs(Math.cos(scaredPhase)) * swingFactor * 0.1, 0);
            this.heroRig.leftLeg.rotation.x = swing;
            this.heroRig.rightLeg.rotation.x = -swing;
            this.heroRig.leftArm.rotation.set(-1.38 + Math.sin(scaredPhase) * 0.34, 0, -0.26);
            this.heroRig.rightArm.rotation.set(-1.38 - Math.sin(scaredPhase) * 0.34, 0, 0.26);
            this.heroRig.headGroup.rotation.set(
              -0.08 + Math.sin(scaredPhase * 2) * 0.08,
              Math.sin(scaredPhase * 0.5) * 0.12,
              0,
            );
          } else {
            glbState = 'walk';
            glbDamp = 20;
            const swing = Math.sin(this.walkPhase) * swingFactor * 0.72;
            this.heroRig.bodyGroup.rotation.x = 0.04 * swingFactor;
            this.heroRig.leftLeg.rotation.x = swing;
            this.heroRig.rightLeg.rotation.x = -swing;
            this.heroRig.leftArm.rotation.set(-swing * 0.85, 0, 0);
            this.heroRig.rightArm.rotation.set(swing * 0.85, 0, 0);
            this.heroRig.bodyGroup.position.set(0, Math.abs(Math.cos(this.walkPhase)) * swingFactor * 0.07, 0);
            this.heroRig.headGroup.rotation.set(Math.sin(this.walkPhase * 2) * swingFactor * 0.08, 0, 0);
          }
        } else if (isPinstripeCover) {
          // Duck & cover head smoothly & nervously whenever Pinstripe winds up or shoots his Tommy gun!
          this.playerIdleTimer = 0;
          this.heroRig.idleWumpa.visible = false;
          this.headCoverBlend = THREE.MathUtils.damp(this.headCoverBlend, 1, 5.5, dt);
          glbState = 'map_head_cover';
          glbDamp = 5.8;
          const tremble = Math.sin(this.totalTime * 24) * 0.035;
          this.heroRig.bodyGroup.rotation.x = THREE.MathUtils.damp(
            this.heroRig.bodyGroup.rotation.x,
            0.28 + tremble * 0.5,
            6.5,
            dt,
          );
          this.heroRig.bodyGroup.position.y = THREE.MathUtils.damp(
            this.heroRig.bodyGroup.position.y,
            -0.14 + Math.sin(this.totalTime * 6) * 0.03,
            6.5,
            dt,
          );
          this.heroRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.heroRig.leftLeg.rotation.x, -0.35, 6.5, dt);
          this.heroRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.heroRig.rightLeg.rotation.x, -0.35, 6.5, dt);
          this.heroRig.leftArm.rotation.set(
            THREE.MathUtils.damp(this.heroRig.leftArm.rotation.x, -2.35 + tremble, 6.5, dt),
            THREE.MathUtils.damp(this.heroRig.leftArm.rotation.y, 0.2, 6.5, dt),
            THREE.MathUtils.damp(this.heroRig.leftArm.rotation.z, 0.45, 6.5, dt),
          );
          this.heroRig.rightArm.rotation.set(
            THREE.MathUtils.damp(this.heroRig.rightArm.rotation.x, -2.35 - tremble, 6.5, dt),
            THREE.MathUtils.damp(this.heroRig.rightArm.rotation.y, -0.2, 6.5, dt),
            THREE.MathUtils.damp(this.heroRig.rightArm.rotation.z, -0.45, 6.5, dt),
          );
          this.heroRig.headGroup.rotation.set(
            THREE.MathUtils.damp(this.heroRig.headGroup.rotation.x, 0.32, 6.5, dt),
            THREE.MathUtils.damp(this.heroRig.headGroup.rotation.y, Math.sin(this.totalTime * 3.1) * 0.14, 6.5, dt),
            THREE.MathUtils.damp(this.heroRig.headGroup.rotation.z, tremble * 1.4, 6.5, dt),
          );
        } else {
          // Expressive PS1 Crash Idle Cycle: breathe -> impatient foot tap -> Wumpa toss -> stretch & shuffle!
          this.headCoverBlend = THREE.MathUtils.damp(this.headCoverBlend, 0, 5.5, dt);
          const smoothExit = this.headCoverBlend > 0.02;
          const idleLerp = smoothExit ? 6.2 : 14;
          this.playerIdleTimer += dt;
          const idleAct = resolveCrashIdleAction(this.playerIdleTimer);
          glbState = idleAct;
          glbDamp = smoothExit ? 5.8 : 10;
          this.heroRig.bodyGroup.rotation.x = THREE.MathUtils.damp(this.heroRig.bodyGroup.rotation.x, 0, idleLerp, dt);

          if (idleAct === 'breathe') {
            this.heroRig.idleWumpa.visible = false;
            const br = Math.sin(this.totalTime * 3.1);
            this.heroRig.bodyGroup.position.y = THREE.MathUtils.damp(this.heroRig.bodyGroup.position.y, br * 0.035, idleLerp, dt);
            this.heroRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.heroRig.leftLeg.rotation.x, 0, idleLerp, dt);
            this.heroRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.heroRig.rightLeg.rotation.x, 0, idleLerp, dt);
            this.heroRig.leftArm.rotation.set(
              THREE.MathUtils.damp(this.heroRig.leftArm.rotation.x, 0, idleLerp, dt),
              THREE.MathUtils.damp(this.heroRig.leftArm.rotation.y, 0, idleLerp, dt),
              THREE.MathUtils.damp(this.heroRig.leftArm.rotation.z, -0.08 + br * 0.05, idleLerp, dt),
            );
            this.heroRig.rightArm.rotation.set(
              THREE.MathUtils.damp(this.heroRig.rightArm.rotation.x, 0, idleLerp, dt),
              THREE.MathUtils.damp(this.heroRig.rightArm.rotation.y, 0, idleLerp, dt),
              THREE.MathUtils.damp(this.heroRig.rightArm.rotation.z, 0.08 - br * 0.05, idleLerp, dt),
            );
            this.heroRig.headGroup.rotation.set(
              THREE.MathUtils.damp(this.heroRig.headGroup.rotation.x, br * 0.05, idleLerp, dt),
              THREE.MathUtils.damp(this.heroRig.headGroup.rotation.y, Math.sin(this.totalTime * 1.4) * 0.18, idleLerp, dt),
              THREE.MathUtils.damp(this.heroRig.headGroup.rotation.z, 0, idleLerp, dt),
            );
          } else if (idleAct === 'tap_look') {
            this.heroRig.idleWumpa.visible = false;
            const tap = Math.abs(Math.sin(this.totalTime * 11));
            this.heroRig.bodyGroup.position.y = THREE.MathUtils.damp(this.heroRig.bodyGroup.position.y, tap * 0.03, idleLerp, dt);
            this.heroRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.heroRig.leftLeg.rotation.x, 0, idleLerp, dt);
            this.heroRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.heroRig.rightLeg.rotation.x, -tap * 0.32, idleLerp, dt);
            this.heroRig.leftArm.rotation.set(
              THREE.MathUtils.damp(this.heroRig.leftArm.rotation.x, 0.25, idleLerp, dt),
              0,
              THREE.MathUtils.damp(this.heroRig.leftArm.rotation.z, -0.58, idleLerp, dt),
            );
            this.heroRig.rightArm.rotation.set(
              THREE.MathUtils.damp(this.heroRig.rightArm.rotation.x, 0.25, idleLerp, dt),
              0,
              THREE.MathUtils.damp(this.heroRig.rightArm.rotation.z, 0.58, idleLerp, dt),
            );
            this.heroRig.headGroup.rotation.set(
              THREE.MathUtils.damp(this.heroRig.headGroup.rotation.x, -0.08, idleLerp, dt),
              THREE.MathUtils.damp(this.heroRig.headGroup.rotation.y, Math.sin(this.totalTime * 2.2) * 0.42, idleLerp, dt),
              THREE.MathUtils.damp(this.heroRig.headGroup.rotation.z, Math.sin(this.totalTime * 4) * 0.07, idleLerp, dt),
            );
          } else if (idleAct === 'wumpa_toss') {
            this.heroRig.idleWumpa.visible = true;
            const tossU = ((this.playerIdleTimer - 2.4) * 1.15) % 1;
            const arc = Math.sin(tossU * Math.PI);
            this.heroRig.idleWumpa.position.set(this.heroRig.glbRig ? -0.46 : 0.46, 0.96 + arc * 1.18, 0.36);
            this.animateWumpaSprite(this.heroRig.idleWumpa, this.totalTime, 0, 0.56, tossU * Math.PI * 2);
            this.heroRig.bodyGroup.position.y = THREE.MathUtils.damp(this.heroRig.bodyGroup.position.y, Math.sin(this.totalTime * 4) * 0.03, idleLerp, dt);
            this.heroRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.heroRig.leftLeg.rotation.x, 0, idleLerp, dt);
            this.heroRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.heroRig.rightLeg.rotation.x, 0, idleLerp, dt);
            this.heroRig.leftArm.rotation.set(
              THREE.MathUtils.damp(this.heroRig.leftArm.rotation.x, 0.15, idleLerp, dt),
              0,
              THREE.MathUtils.damp(this.heroRig.leftArm.rotation.z, -0.32, idleLerp, dt),
            );
            this.heroRig.rightArm.rotation.set(
              THREE.MathUtils.damp(this.heroRig.rightArm.rotation.x, -0.95 - arc * 0.75, idleLerp, dt),
              0,
              THREE.MathUtils.damp(this.heroRig.rightArm.rotation.z, 0.25, idleLerp, dt),
            );
            this.heroRig.headGroup.rotation.set(
              THREE.MathUtils.damp(this.heroRig.headGroup.rotation.x, -0.18 - arc * 0.28, idleLerp, dt),
              THREE.MathUtils.damp(this.heroRig.headGroup.rotation.y, -0.18, idleLerp, dt),
              THREE.MathUtils.damp(this.heroRig.headGroup.rotation.z, 0, idleLerp, dt),
            );
          } else {
            // stretch_shuffle
            this.heroRig.idleWumpa.visible = false;
            const hop = Math.max(0, Math.sin(this.totalTime * 9.5));
            this.heroRig.bodyGroup.position.y = THREE.MathUtils.damp(this.heroRig.bodyGroup.position.y, hop * 0.14, idleLerp, dt);
            this.heroRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.heroRig.leftLeg.rotation.x, Math.sin(this.totalTime * 9.5) * 0.28, idleLerp, dt);
            this.heroRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.heroRig.rightLeg.rotation.x, -Math.sin(this.totalTime * 9.5) * 0.28, idleLerp, dt);
            this.heroRig.leftArm.rotation.set(
              THREE.MathUtils.damp(this.heroRig.leftArm.rotation.x, 0, idleLerp, dt),
              0,
              THREE.MathUtils.damp(this.heroRig.leftArm.rotation.z, -2.0 + Math.sin(this.totalTime * 8) * 0.25, idleLerp, dt),
            );
            this.heroRig.rightArm.rotation.set(
              THREE.MathUtils.damp(this.heroRig.rightArm.rotation.x, 0, idleLerp, dt),
              0,
              THREE.MathUtils.damp(this.heroRig.rightArm.rotation.z, 2.0 - Math.sin(this.totalTime * 8) * 0.25, idleLerp, dt),
            );
            this.heroRig.headGroup.rotation.set(
              THREE.MathUtils.damp(this.heroRig.headGroup.rotation.x, 0, idleLerp, dt),
              THREE.MathUtils.damp(this.heroRig.headGroup.rotation.y, Math.sin(this.totalTime * 6) * 0.28, idleLerp, dt),
              THREE.MathUtils.damp(this.heroRig.headGroup.rotation.z, Math.sin(this.totalTime * 9) * 0.14, idleLerp, dt),
            );
          }
        }
      }
    }

    // Drive uploaded Crash GLB skeletal rig seamlessly!
    // When GLB is active, keep bodyGroup.position.y clean (GLB bone rig drives vertical stride bounce!).
    if (this.heroRig.glbRig && !this.jumpIsFlip) {
      this.heroRig.bodyGroup.position.y = 0;
    }
    this.updateCrashGlbPose(
      {
        state: glbState,
        time: this.totalTime,
        walkPhase: this.walkPhase,
        swingFactor: glbSwing,
        velY: this.playerVel.y,
        flipProgress: this.jumpFlipProgress,
        idleTimer: this.playerIdleTimer,
        expr: effectiveExpr,
      },
      dt,
      glbDamp,
    );

    // Invulnerability blink
    this.heroRig.bodyGroup.visible =
      this.invulnTimer <= 0 || Math.floor(this.totalTime * 18) % 2 === 0;

    // Grounded contact shadow directly underneath (ray-free surface & crate projection)
    this.updateHeroGroundShadow();

    // Orbiting Tiki Mask companion
    if (this.maskLevel > 0) {
      this.maskCompanion.visible = true;
      const mx = this.playerPos.x + Math.cos(this.totalTime * 3.2) * 0.85;
      const my = this.playerPos.y + 1.45 + Math.sin(this.totalTime * 4.5) * 0.18;
      const mz = this.playerPos.z + Math.sin(this.totalTime * 3.2) * 0.85;
      this.maskCompanion.position.set(mx, my, mz);
      this.maskCompanion.rotation.y = this.playerYaw;
      if (Math.random() < dt * 7) {
        this.spawnBurst(mx, my, mz, 1, this.maskLevel >= 2 ? 0xffd700 : 0xffe066);
      }
    } else {
      this.maskCompanion.visible = false;
    }
  }

  private grantFruits(amount: number): void {
    const res = computeWumpaCollection(this.fruitsCount, this.livesCount, amount);
    this.fruitsCount = res.fruits;
    this.livesCount = res.lives;
    if (this.stage.bonus) {
      this.bonusFruits += amount;
      if (res.extraLivesGained > 0) {
        this.bonusLives += res.extraLivesGained;
      }
    }
    if (res.extraLivesGained > 0) {
      this.triggerExtraLifeCelebration(this.playerPos.x, this.playerPos.y + 1.0, this.playerPos.z);
    }
  }

  private triggerExtraLifeCelebration(x: number, y: number, z: number): void {
    this.audio.playExtraLife();
    this.spawnBurst(x, y + 0.4, z, 18, 0xffe338);
    this.spawnBurst(x, y + 0.5, z, 10, 0xff661a);
    const mesh = createExtraLifeTokenModel();
    mesh.position.set(x, y + 0.4, z);
    this.worldGroup.add(mesh);
    this.extraLifeTokens.push({
      mesh,
      startX: x,
      startY: y + 0.4,
      startZ: z,
      t: 0,
      dur: 1.05,
    });
  }

  private updateExtraLifeTokens(dt: number): void {
    for (let i = this.extraLifeTokens.length - 1; i >= 0; i--) {
      const tok = this.extraLifeTokens[i];
      tok.t += dt;
      const u = THREE.MathUtils.clamp(tok.t / tok.dur, 0, 1);
      // Rise up above Crash, spin proudly, then zoom toward the top-right HUD Lives badge
      if (u < 0.65) {
        const p = u / 0.65;
        const ease = 1 - (1 - p) * (1 - p);
        tok.mesh.position.set(
          THREE.MathUtils.lerp(tok.startX, this.playerPos.x, 0.35),
          tok.startY + ease * 2.25,
          THREE.MathUtils.lerp(tok.startZ, this.playerPos.z, 0.35),
        );
        const popScale = p < 0.35 ? THREE.MathUtils.lerp(0.65, 1.45, p / 0.35) : THREE.MathUtils.lerp(1.45, 1.25, (p - 0.35) / 0.65);
        tok.mesh.scale.setScalar(popScale);
      } else {
        const p = (u - 0.65) / 0.35;
        const fly = p * p;
        tok.mesh.position.set(
          tok.startX + fly * 5.2,
          tok.startY + 2.25 + fly * 5.6,
          tok.startZ - fly * 2.2,
        );
        tok.mesh.scale.setScalar(Math.max(0.05, 1.25 * (1 - p * 0.92)));
      }
      tok.mesh.rotation.y += dt * 13;
      if (u >= 1) {
        this.worldGroup.remove(tok.mesh);
        this.extraLifeTokens.splice(i, 1);
      }
    }
  }

  private dropCrateWumpas(x: number, y: number, z: number, count: number): void {
    if (count <= 0) return;
    const platBounds = this.platforms
      .filter((p) => p.active && p.crumbleState !== 'fallen')
      .map((p) => ({
        x: p.curX,
        y: p.curY,
        z: p.curZ,
        w: p.def.w,
        h: p.def.h,
        d: p.def.d,
      }));
    const placements = computeDroppedWumpaPlacements({
      crateX: x,
      crateY: y,
      crateZ: z,
      count,
      platforms: platBounds,
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
    });
    const startY = y + 0.58;
    for (let i = 0; i < placements.length; i++) {
      const pl = placements[i];
      const mesh = createWumpaFruitModel();
      mesh.position.set(x, startY, z);
      this.worldGroup.add(mesh);
      this.fruits.push({
        id: `drop-${Math.round(this.totalTime * 1000)}-${this.fruits.length}-${i}`,
        mesh,
        x,
        y: startY,
        z,
        collected: false,
        dropStartX: x,
        dropStartY: startY,
        dropStartZ: z,
        dropTargetX: pl.targetX,
        dropTargetY: pl.targetY,
        dropTargetZ: pl.targetZ,
        dropPeak: pl.arcPeak,
        dropElapsed: 0,
        dropDuration: pl.dropDuration,
        pickupDelay: pl.pickupDelay,
      });
    }
  }


  private updateFlyingFruits(dt: number): void {
    for (let i = this.flyingFruits.length - 1; i >= 0; i--) {
      const f = this.flyingFruits[i];
      f.t += dt;
      const u = THREE.MathUtils.clamp(f.t / f.dur, 0, 1);
      const tx = this.playerPos.x;
      const ty = this.playerPos.y + 1.05;
      const tz = this.playerPos.z;
      const arc = Math.sin(u * Math.PI) * f.peakOffset;
      f.mesh.position.set(
        THREE.MathUtils.lerp(f.startX, tx, u) + Math.sin(u * Math.PI) * f.sideOffset,
        THREE.MathUtils.lerp(f.startY, ty, u) + arc,
        THREE.MathUtils.lerp(f.startZ, tz, u),
      );
      this.animateWumpaSprite(
        f.mesh,
        this.totalTime,
        i * 1.37,
        0.78 + Math.sin(u * Math.PI) * 0.14,
        Math.sin(f.t * 9 + i * 1.9 + f.sideOffset * 2.5) * 0.28,
      );
      if (u >= 1) {
        this.audio.playFruit();
        this.worldGroup.remove(f.mesh);
        this.flyingFruits.splice(i, 1);
      }
    }
  }

  private triggerCrateSquash(c: ActiveCrate, duration = 0.22, amplitude = 0.14): void {
    c.bounceAnim = duration;
    c.bounceDuration = duration;
    c.bounceAmp = amplitude;
  }

  private smashCrate(c: ActiveCrate): void {
    if (c.broken || c.def.kind === 'iron') return;
    c.broken = true;
    c.breakAnim = 0.11;
    if (!c.skipCrateCount) {
      this.cratesBroken += 1;
      if (c.def.hidden || c.def.kind === 'hidden') {
        this.hiddenFound += 1;
      }
    }

    // Pop authentic bonus character token straight out of its box like Wumpa fruit!
    if (c.bonusTokenRef && !c.bonusTokenRef.released && !c.bonusTokenRef.collected) {
      const tok = c.bonusTokenRef;
      tok.released = true;
      tok.popElapsed = 0;
      tok.pickupDelay = 0.4;
      tok.x = tok.popStartX;
      tok.y = tok.popStartY;
      tok.z = tok.popStartZ;
      tok.mesh.position.set(tok.x, tok.y, tok.z);
      tok.mesh.visible = true;
      this.audio.playBonusToken();
      this.spawnBurst(c.def.x, c.def.y + 0.65, c.def.z, 16, 0xffe242);
      this.addTrauma(0.24);
      this.emitHud();
      return;
    }

    if (c.timeBonusSeconds && c.timeBonusSeconds > 0) {
      const bonus = c.timeBonusSeconds;
      this.timeTrialFreezeRemaining += bonus;
      this.audio.playTimeCrateFreeze(bonus);
      this.rumble(0.2, 0.36, 90);
      this.spawnBurst(c.def.x, c.def.y + 0.55, c.def.z, 12, 0xffe84a);
      this.spawnBurst(c.def.x, c.def.y + 0.72, c.def.z, 7, 0x72d8ff);
      this.addTrauma(0.2);
      this.emitHud();
      return;
    }

    const out = resolveCrateSpinOutcome(c.def.kind);
    if (out.action === 'activate_switch') {
      this.activateSwitchBridge();
    }
    const dropCount =
      c.def.kind === 'bounce' && c.bounceFruitDropped ? 0 : out.wumpaReward;
    if (dropCount > 0) {
      this.dropCrateWumpas(c.def.x, c.def.y, c.def.z, dropCount);
    }
    if (out.extraLife) {
      this.livesCount = Math.min(99, this.livesCount + 1);
      if (this.stage.bonus) {
        this.bonusLives += 1;
      }
      this.triggerExtraLifeCelebration(c.def.x, c.def.y + 0.6, c.def.z);
    }
    if (out.grantMask) {
      this.maskLevel = Math.min(2, this.maskLevel + 1);
      this.audio.playMaskPickup();
    }
    if (out.setCheckpoint && !this.timeTrialActive) {
      this.checkpointReached = true;
      this.checkpointPos.set(c.def.x, c.def.y + 0.2, c.def.z);
      this.audio.playCheckpoint();
      this.rumble(0.25, 0.55, 160);
    } else if (out.action !== 'activate_switch' && !out.grantMask && !out.extraLife) {
      this.audio.playCrateSmash();
      this.rumble(0.18, 0.32, 70);
    }

    const burstColor =
      c.def.kind === 'hidden'
        ? 0xffd166
        : c.def.kind === 'checkpoint'
          ? 0x4ea8de
          : c.def.kind === 'switch'
            ? 0xaee83b
            : 0xc97b36;
    this.spawnBurst(c.def.x, c.def.y + 0.5, c.def.z, 10, burstColor);
    this.spawnBurst(c.def.x, c.def.y + 0.65, c.def.z, 6, 0xffe066);
    this.addTrauma(0.22);
    this.emitHud();
  }

  private activateTntCrate(c: ActiveCrate): void {
    c.tntActive = true;
    c.tntTimer = TNT_FUSE_SECONDS;
    c.tntTickAccum = 0;
    c.tntLastDigit = 3;
    this.triggerCrateSquash(c, 0.20, 0.13);
    const core = c.mesh.getObjectByName('crateCore') as THREE.Mesh | undefined;
    if (core) {
      core.material = this.tntCountdownMats[2];
    }
    this.audio.playTntActivate();
  }

  private spawnPs1Explosion(x: number, y: number, z: number, kind: CrateKind): void {
    const pal = getPs1ExplosionPalette(kind);
    const group = new THREE.Group();
    group.position.set(x, y + 0.52, z);

    // 1. Blinding faceted PS1 flash core
    const coreMat = new THREE.MeshBasicMaterial({
      color: pal.coreColor,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.92, 0), coreMat);
    group.add(core);

    // 2. Low-poly expanding ground shockwave ring
    const ringMat = new THREE.MeshBasicMaterial({
      color: pal.ringColor,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.68, 1.38, 10), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.44;
    group.add(ring);

    const puffs: Ps1ExplosionPuff[] = [];
    // 3. Clustered faceted low-poly fireball spheres
    for (let i = 0; i < pal.fireballCount; i++) {
      const ang = (i / pal.fireballCount) * Math.PI * 2 + (i % 2) * 0.35;
      const isMid = i % 2 === 0;
      const pMat = createPs1Material({
        color: isMid ? pal.midColor : pal.outerColor,
        emissive: isMid ? pal.midColor : pal.outerColor,
        emissiveIntensity: 1.05,
        roughness: 0.35,
      });
      const puffMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), pMat);
      puffMesh.position.set(Math.cos(ang) * 0.25, (i % 3) * 0.14, Math.sin(ang) * 0.25);
      group.add(puffMesh);
      const speed = 2.6 + (i % 3) * 1.1;
      puffs.push({
        mesh: puffMesh,
        vx: Math.cos(ang) * speed,
        vy: 1.8 + (i % 3) * 1.35,
        vz: Math.sin(ang) * speed,
        baseScale: isMid ? 1.15 : 0.95,
        isSmoke: false,
      });
    }

    // 4. Rising billowing PS1 dark smoke puffs
    for (let i = 0; i < pal.smokeCount; i++) {
      const ang = (i / pal.smokeCount) * Math.PI * 2 + 0.4;
      const sMat = createPs1Material({
        color: pal.smokeColor,
        emissive: 0x0d0a08,
        emissiveIntensity: 0.15,
        roughness: 0.92,
      });
      const sMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), sMat);
      sMesh.position.set(Math.cos(ang) * 0.3, 0.2, Math.sin(ang) * 0.3);
      group.add(sMesh);
      puffs.push({
        mesh: sMesh,
        vx: Math.cos(ang) * 1.75,
        vy: 3.1 + (i % 3) * 1.25,
        vz: Math.sin(ang) * 1.75,
        baseScale: 0.85,
        isSmoke: true,
      });
    }

    // 5. Flying low-poly crate plank splinters
    const splinters: Ps1ExplosionSplinter[] = [];
    const splMat = createPs1Material({ color: pal.splinterColor, roughness: 0.72 });
    const splGeo = new THREE.BoxGeometry(0.46, 0.14, 0.09);
    for (let i = 0; i < pal.splinterCount; i++) {
      const ang = (i / pal.splinterCount) * Math.PI * 2 + Math.random() * 0.25;
      const mesh = new THREE.Mesh(splGeo, splMat);
      group.add(mesh);
      const spd = 6.2 + (i % 3) * 2.4;
      splinters.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: 6.5 + (i % 4) * 1.9,
        vz: Math.sin(ang) * spd,
        rx: (i % 2 === 0 ? 1 : -1) * 12,
        ry: (i % 3 === 0 ? 1 : -1) * 10,
        rz: (i % 2 === 1 ? 1 : -1) * 14,
      });
    }

    this.worldGroup.add(group);
    this.explosions.push({
      group,
      core,
      ring,
      puffs,
      splinters,
      t: 0,
      dur: 0.78,
      maxScale: pal.maxScale,
    });
  }

  private updateExplosions(dt: number): void {
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const ex = this.explosions[i];
      ex.t += dt;
      const u = THREE.MathUtils.clamp(ex.t / ex.dur, 0, 1);

      // Core blinding flash (peaks at 0.16, gone by 0.34)
      const flashU = THREE.MathUtils.clamp(u / 0.34, 0, 1);
      const coreScale = flashU < 0.35
        ? THREE.MathUtils.lerp(0.7, ex.maxScale * 1.15, flashU / 0.35)
        : THREE.MathUtils.lerp(ex.maxScale * 1.15, 0.05, (flashU - 0.35) / 0.65);
      ex.core.scale.setScalar(flashU >= 1 ? 0.001 : coreScale);
      ex.core.rotation.y += dt * 9;
      ex.core.visible = flashU < 1;
      (ex.core.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - flashU);

      // Ground shockwave ring expands quickly across first 55% of explosion
      const ringU = THREE.MathUtils.clamp(u / 0.55, 0, 1);
      ex.ring.scale.setScalar(0.65 + ringU * (ex.maxScale * 1.45));
      ex.ring.visible = ringU < 1;
      (ex.ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - ringU) * 0.9);

      // Fireballs & rising dark smoke clouds
      for (const p of ex.puffs) {
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.y += dt * 4.5;
        p.mesh.rotation.x += dt * 3.2;
        if (p.isSmoke) {
          p.vy *= Math.max(0.2, 1 - dt * 1.8);
          const s =
            u < 0.45
              ? THREE.MathUtils.lerp(0.55, p.baseScale * 1.85, u / 0.45)
              : THREE.MathUtils.lerp(p.baseScale * 1.85, 0.02, (u - 0.45) / 0.55);
          p.mesh.scale.setScalar(Math.max(0.01, s));
        } else {
          p.vx *= Math.max(0.2, 1 - dt * 3.0);
          p.vz *= Math.max(0.2, 1 - dt * 3.0);
          const fU = THREE.MathUtils.clamp(u / 0.65, 0, 1);
          const s =
            fU < 0.3
              ? THREE.MathUtils.lerp(0.5, p.baseScale * 1.9, fU / 0.3)
              : THREE.MathUtils.lerp(p.baseScale * 1.9, 0.01, (fU - 0.3) / 0.7);
          p.mesh.scale.setScalar(Math.max(0.01, s));
          p.mesh.visible = fU < 1;
        }
      }

      // Gravity crate plank splinters
      for (const sp of ex.splinters) {
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.z += sp.vz * dt;
        sp.vy -= 28 * dt;
        sp.mesh.rotation.x += sp.rx * dt;
        sp.mesh.rotation.y += sp.ry * dt;
        sp.mesh.rotation.z += sp.rz * dt;
        sp.mesh.scale.setScalar(Math.max(0.05, 1 - u * 0.85));
      }

      if (u >= 1) {
        this.worldGroup.remove(ex.group);
        this.explosions.splice(i, 1);
      }
    }
  }

  private detonateCrate(c: ActiveCrate, skipExplosionAudio = false): void {
    if (c.broken) return;
    c.broken = true;
    c.breakAnim = 0;
    c.mesh.visible = false;
    this.cratesBroken += 1;
    if (!skipExplosionAudio) {
      this.audio.playExplosion();
    }
    this.spawnPs1Explosion(c.def.x, c.def.y, c.def.z, c.def.kind);
    this.spawnBurst(c.def.x, c.def.y + 0.5, c.def.z, 22, c.def.kind === 'nitro' ? 0x39ff14 : 0xff5400);
    this.addTrauma(0.85);
    this.rumble(0.8, 0.65, 220);
    this.hitstopTimer = 0.055;

    const distSq =
      (this.playerPos.x - c.def.x) ** 2 +
      (this.playerPos.y - c.def.y) ** 2 +
      (this.playerPos.z - c.def.z) ** 2;
    if (distSq <= TNT_EXPLOSION_RADIUS * TNT_EXPLOSION_RADIUS) {
      this.damagePlayer('explosion');
    }

    // Hurt Boss 2 (Madcap) if caught in TNT blast on his pad or an adjacent orthogonal pad!
    if (this.bossKind === 'madcap' && this.bossGroup && this.bossPhase !== 'ko') {
      if (isRipperRooCaughtInTnt(this.bossPos.x, this.bossPos.z, c.def.x, c.def.z)) {
        this.damageBoss();
      }
    }

    for (const other of this.crates) {
      if (other.broken || other.def.kind === 'iron') continue;
      const dSq =
        (other.def.x - c.def.x) ** 2 +
        (other.def.y - c.def.y) ** 2 +
        (other.def.z - c.def.z) ** 2;
      if (dSq <= 2.9 * 2.9) {
        if (other.def.kind === 'tnt' || other.def.kind === 'nitro') {
          this.detonateCrate(other);
        } else {
          this.smashCrate(other);
        }
      }
    }
    this.emitHud();
  }

  private updateCrates(dt: number): void {
    for (const c of this.crates) {
      if (c.broken) {
        if (c.breakAnim > 0) {
          c.breakAnim = Math.max(0, c.breakAnim - dt);
          const u = 1 - c.breakAnim / 0.11;
          const scaleY =
            u < 0.45 ? 1 - (u / 0.45) * 0.24 : 0.76 + ((u - 0.45) / 0.55) * 0.44;
          const scaleXZ = 1 / Math.sqrt(Math.max(0.5, scaleY));
          c.mesh.scale.set(scaleXZ, scaleY, scaleXZ);
          if (c.breakAnim <= 0) {
            c.mesh.visible = false;
          }
        }
        continue;
      }
      const wasAboveFloor = c.mesh.position.y > c.def.y + 0.001;
      if (wasAboveFloor) {
        c.mesh.position.y = Math.max(c.def.y, c.mesh.position.y - dt * 16);
        if (c.mesh.position.y <= c.def.y + 0.001) {
          c.mesh.position.y = c.def.y;
          this.triggerCrateSquash(c, 0.26, 0.16);
        }
      }
      let scaleXZ = 1;
      let scaleY = 1;
      if (c.bounceAnim > 0) {
        const elapsed = Math.max(0, c.bounceDuration - c.bounceAnim);
        const sq = computeCrateSquashStretch(elapsed, c.bounceDuration, c.bounceAmp);
        scaleXZ = sq.scaleXZ;
        scaleY = sq.scaleY;
        c.bounceAnim = Math.max(0, c.bounceAnim - dt);
      }

      if (c.def.kind === 'hidden') {
        const gem = c.mesh.getObjectByName('floatingGem');
        if (gem) {
          gem.rotation.y += dt * 3;
          gem.position.y = 1.38 + Math.sin(this.totalTime * 4) * 0.12;
        }
      }

      if (c.tntActive) {
        c.tntTimer -= dt;
        const digit = Math.max(1, Math.min(3, Math.ceil(c.tntTimer)));
        if (c.tntLastDigit !== digit) {
          c.tntLastDigit = digit;
          this.triggerCrateSquash(c, 0.20, 0.13);
          const core = c.mesh.getObjectByName('crateCore') as THREE.Mesh | undefined;
          if (core) {
            core.material = this.tntCountdownMats[digit - 1];
          }
        }
        const pulse = 1 + Math.sin(this.totalTime * 28) * 0.08;
        c.mesh.scale.set(scaleXZ * pulse, scaleY * pulse, scaleXZ * pulse);
        if (c.tntTimer <= 0) {
          this.detonateCrate(c, true);
        }
      } else {
        c.mesh.scale.set(scaleXZ, scaleY, scaleXZ);
      }

      if (c.def.kind === 'nitro') {
        const dx = Math.abs(this.playerPos.x - c.def.x);
        const dy = Math.abs(this.playerPos.y - c.def.y);
        const dz = Math.abs(this.playerPos.z - c.def.z);
        if (dx < 0.85 && dy < 1.15 && dz < 0.85) {
          this.detonateCrate(c);
        }
      }
    }
  }

  private koEnemy(e: ActiveEnemy, fromSpin = false): void {
    e.alive = false;
    e.koTimer = fromSpin ? 0.72 : 0.45;
    const v = computeSpinLaunchVelocity(
      this.playerPos.x,
      this.playerPos.z,
      e.x,
      e.z,
      fromSpin ? 25 : 14,
      fromSpin ? 14.5 : 11,
    );
    e.koVel.set(v.vx, v.vy, v.vz);
    e.shadow.visible = false;
    if (e.def.linkedHazardId) {
      const linked = this.hazards.find((h) => h.def.id === e.def.linkedHazardId);
      if (linked) {
        linked.disabled = true;
        linked.mesh.visible = false;
        this.spawnBurst(linked.curX, linked.curY + 0.5, linked.curZ, 12, 0x39ff14);
      }
    }
    if (fromSpin) {
      this.audio.playSpinHit();
    } else {
      this.audio.playBossHit();
    }
    this.spawnBurst(e.x, e.y + 0.5, e.z, fromSpin ? 16 : 12, 0xff9f1c);
    this.addTrauma(0.35);
    this.hitstopTimer = 0.04;
    this.grantFruits(2);
  }

  private updateEnemies(dt: number): void {
    for (const e of this.enemies) {
      if (!e.alive) {
        if (e.koTimer > 0) {
          e.koTimer -= dt;
          e.x += e.koVel.x * dt;
          e.y += e.koVel.y * dt;
          e.z += e.koVel.z * dt;
          e.koVel.y -= 26 * dt;
          e.mesh.position.set(e.x, e.y, e.z);
          e.mesh.rotation.x += dt * 18;
          e.mesh.rotation.y += dt * 16;
          e.mesh.rotation.z += dt * 14;
          if (e.koTimer < 0.25) {
            e.mesh.scale.setScalar(Math.max(0.05, e.koTimer / 0.25));
          }
          if (e.koTimer <= 0) e.mesh.visible = false;
        }
        continue;
      }

      if (Math.abs(e.x - this.playerPos.x) > 110 || Math.abs(e.z - this.playerPos.z) > 110) {
        continue;
      }
      const spd = e.def.speed ?? 2.4;
      const range = e.def.patrolRange ?? 2.5;
      const ph = e.def.phase ?? 0;

      if (e.def.kind === 'labThrower') {
        e.mesh.rotation.y = e.def.facingYaw ?? 0;
        const linked = e.def.linkedHazardId
          ? this.hazards.find((h) => h.def.id === e.def.linkedHazardId)
          : undefined;
        if (linked) {
          const lSpd = linked.def.speed ?? 6.4;
          const lPh = linked.def.phase ?? 0;
          const lRange = Math.max(2, linked.def.range ?? 15);
          const rawCycle = (((this.elapsedSeconds * lSpd + lPh) % lRange + lRange) % lRange) / lRange;
          const anim = getLabThrowerAnimState((rawCycle + 0.65) % 1);
          const torso = e.mesh.getObjectByName('throwerTorso');
          const arms = e.mesh.getObjectByName('throwerArms');
          const heldBarrel = e.mesh.getObjectByName('labHeldBarrel');
          if (torso) torso.rotation.x = anim.torsoPitch;
          if (arms) arms.rotation.x = anim.armPitch;
          if (heldBarrel) heldBarrel.visible = anim.holdBarrelVisible && !linked.disabled;
        } else {
          // Stormy Ascent Lab Assistant: tosses glowing pink explosive flasks in the 2D X/Y plane!
          const period = e.def.throwPeriod ?? 2.45;
          const cycleNum = Math.floor((this.elapsedSeconds + ph) / period);
          const cycleFrac = (((this.elapsedSeconds + ph) % period) + period) % period / period;
          const anim = getLabThrowerAnimState(cycleFrac);
          const torso = e.mesh.getObjectByName('throwerTorso');
          const arms = e.mesh.getObjectByName('throwerArms');
          const heldFlask = e.mesh.getObjectByName('labHeldBarrel');
          if (torso) torso.rotation.x = anim.torsoPitch;
          if (arms) arms.rotation.x = anim.armPitch;
          if (heldFlask) heldFlask.visible = anim.holdBarrelVisible;

          if (
            anim.phase === 'throw' &&
            e.lastThrowCycle !== cycleNum &&
            Math.abs(this.playerPos.x - e.x) <= 22 &&
            Math.abs(this.playerPos.y - e.y) <= 10
          ) {
            e.lastThrowCycle = cycleNum;
            this.spawnStormyPinkFlask(e);
          }
        }
        e.mesh.position.set(e.x, e.y, e.z);
      } else if (e.def.kind === 'condor') {
        const pose = computeCondorPose(e.baseX, e.def.y, this.elapsedSeconds, spd, ph, range);
        e.x = pose.x;
        e.y = pose.y;
        e.mesh.rotation.y = pose.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        e.mesh.rotation.x = pose.bodyPitch;
        const lw = e.mesh.getObjectByName('leftWing');
        const rw = e.mesh.getObjectByName('rightWing');
        if (lw) lw.rotation.z = pose.wingFlap;
        if (rw) rw.rotation.z = -pose.wingFlap;
        e.mesh.position.set(e.x, e.y, e.z);
        e.shadow.visible = false;
      } else if (e.def.kind === 'boar') {
        const offset = Math.sin(this.elapsedSeconds * (spd * 0.92) + ph) * range;
        const dir = Math.cos(this.elapsedSeconds * (spd * 0.92) + ph) >= 0 ? 1 : -1;
        if (e.def.patrolAxis === 'z') {
          e.z = e.baseZ + offset;
          e.mesh.rotation.y = dir >= 0 ? 0 : Math.PI;
        } else {
          e.x = e.baseX + offset;
          e.mesh.rotation.y = dir >= 0 ? Math.PI / 2 : -Math.PI / 2;
        }
        const trot = this.elapsedSeconds * 14 + ph;
        for (const legName of ['legFL', 'legFR', 'legBL', 'legBR'] as const) {
          const leg = e.mesh.getObjectByName(legName);
          if (leg) {
            const sign = legName === 'legFL' || legName === 'legBR' ? 1 : -1;
            leg.rotation.x = Math.sin(trot) * 0.55 * sign;
          }
        }
        e.mesh.position.set(e.x, e.y + Math.abs(Math.sin(trot)) * 0.09, e.z);
      } else if (e.def.kind === 'turtle' && e.turtleFlipped) {
        e.mesh.rotation.z = Math.PI;
        if (e.bounceSquash && e.bounceSquash > 0) {
          e.bounceSquash = Math.max(0, e.bounceSquash - dt * 4.5);
          const sq = Math.sin(e.bounceSquash * Math.PI);
          e.mesh.scale.set(1 + sq * 0.25, 1 - sq * 0.3, 1 + sq * 0.25);
        } else {
          e.mesh.scale.set(1, 1, 1);
        }
        e.mesh.position.set(e.x, e.y + 0.72, e.z);
      } else if (e.def.kind === 'crab' || e.def.kind === 'turtle' || e.def.kind === 'lizard' || e.def.kind === 'toxicRat' || e.def.kind === 'castleGuard') {
        e.mesh.rotation.z = 0;
        if (e.def.patrolAxis === 'z') {
          const offset = Math.sin(this.elapsedSeconds * (spd * 0.72) + ph) * range;
          e.z = e.baseZ + offset;
          e.mesh.rotation.y = Math.cos(this.elapsedSeconds * (spd * 0.72) + ph) >= 0 ? 0 : Math.PI;
        } else {
          const offset = Math.sin(this.elapsedSeconds * (spd * 0.72) + ph) * range;
          e.x = e.baseX + offset;
          e.mesh.rotation.y = Math.cos(this.elapsedSeconds * (spd * 0.72) + ph) >= 0 ? Math.PI / 2 : -Math.PI / 2;
        }
        e.mesh.position.set(e.x, e.y + Math.abs(Math.sin(this.elapsedSeconds * 8 + ph)) * 0.12, e.z);
      } else if (e.def.kind === 'urchin') {
        const offset = Math.sin(this.elapsedSeconds * (spd * 0.65) + ph) * range;
        e.x = e.baseX + offset;
        const pulse = 0.9 + Math.sin(this.elapsedSeconds * 5) * 0.16;
        e.mesh.scale.setScalar(pulse);
        e.mesh.rotation.y += dt * 2.5;
        e.mesh.position.set(e.x, e.y, e.z);
      } else if (e.def.kind === 'magmaBat' || e.def.kind === 'gargoyle') {
        if (e.def.patrolAxis === 'z') {
          e.z = e.baseZ + Math.sin(this.elapsedSeconds * (spd * 0.72) + ph) * range;
        } else {
          e.x = e.baseX + Math.sin(this.elapsedSeconds * (spd * 0.72) + ph) * range;
        }
        const lw = e.mesh.getObjectByName('leftWing');
        const rw = e.mesh.getObjectByName('rightWing');
        if (lw) lw.rotation.z = -0.35 + Math.sin(this.totalTime * 11 + ph) * 0.55;
        if (rw) rw.rotation.z = 0.35 - Math.sin(this.totalTime * 11 + ph) * 0.55;
        e.mesh.position.set(e.x, e.y + 0.35 + Math.sin(this.elapsedSeconds * 5 + ph) * 0.36, e.z);
      } else if (e.def.kind === 'idol') {
        if (e.def.patrolAxis === 'z') {
          e.z = e.baseZ + Math.sin(this.elapsedSeconds * (spd * 0.6) + ph) * range;
        } else {
          e.x = e.baseX + Math.sin(this.elapsedSeconds * (spd * 0.6) + ph) * range;
        }
        e.mesh.position.set(e.x, e.y + Math.abs(Math.sin(this.elapsedSeconds * 4.5)) * 0.18, e.z);
      } else if (e.def.kind === 'venusFlytrap') {
        const ft = computeVenusFlytrapState(this.elapsedSeconds, spd, ph);
        e.mesh.position.set(e.x + ft.shakeX, e.y, e.z);
        if (e.bounceSquash && e.bounceSquash > 0) {
          e.bounceSquash = Math.max(0, e.bounceSquash - dt * 4.5);
          const sq = Math.sin(e.bounceSquash * Math.PI);
          e.mesh.scale.set(1 + sq * 0.28, 1 - sq * 0.34, 1 + sq * 0.28);
        } else {
          e.mesh.scale.set(1, 1, 1);
        }
        for (let j = 0; j < 3; j++) {
          const jaw = e.mesh.getObjectByName(`flytrapJaw${j}`);
          if (jaw) jaw.rotation.x = 0.12 + ft.jawAngle * 0.96;
        }
      } else if (e.def.kind === 'piranha') {
        const leap = computePiranhaLeapPose(this.elapsedSeconds, spd, ph, e.def.y, 3.3);
        e.y = leap.y;
        e.mesh.position.set(e.x, e.y, e.z);
        e.mesh.rotation.y = 0;
        const body = e.mesh.getObjectByName('piranhaBody');
        if (body) body.rotation.x = -leap.pitchX;
        e.shadow.visible = leap.active;
      } else if (e.def.kind === 'sawmine') {
        if (e.def.patrolAxis === 'z') {
          e.z = e.baseZ + Math.sin(this.elapsedSeconds * (spd * 0.72) + ph) * range;
        } else {
          e.x = e.baseX + Math.sin(this.elapsedSeconds * (spd * 0.72) + ph) * range;
        }
        e.mesh.position.set(e.x, e.y + Math.sin(this.elapsedSeconds * 4.2 + ph) * 0.28, e.z);
        const rotor = e.mesh.getObjectByName('rotor');
        if (rotor) rotor.rotation.y += dt * 24;
      } else if (
        e.def.kind === 'yeti' ||
        e.def.kind === 'frostPenguin' ||
        e.def.kind === 'cloudKnight' ||
        e.def.kind === 'windSprite' ||
        e.def.kind === 'crystalGolem' ||
        e.def.kind === 'geodeBeetle'
      ) {
        const cyc = computeSpecialEnemyCycle(e.def.kind, this.elapsedSeconds, spd, ph);
        e.armoredNow = cyc.armored;
        const axisIsZ = e.def.patrolAxis === 'z';
        if (e.def.kind === 'yeti') {
          const armL = e.mesh.getObjectByName('armL');
          const armR = e.mesh.getObjectByName('armR');
          const slam = cyc.phase === 'attack' ? 1.25 : cyc.phase === 'telegraph' ? -1.45 : Math.sin(this.elapsedSeconds * 4 + ph) * 0.25;
          if (armL) armL.rotation.x = slam;
          if (armR) armR.rotation.x = slam;
          e.mesh.position.set(e.x, e.y + cyc.jumpY, e.z);
          e.mesh.rotation.y = Math.atan2(this.playerPos.x - e.x, this.playerPos.z - e.z);
          const ring = e.mesh.getObjectByName('shockRing');
          if (ring) {
            ring.visible = cyc.ringActive;
            if (cyc.ringActive) ring.scale.setScalar(cyc.ringRadius);
          }
          if (cyc.ringActive) {
            const rd = Math.hypot(this.playerPos.x - e.x, this.playerPos.z - e.z);
            const rDy = this.playerPos.y - e.y;
            if (Math.abs(rd - cyc.ringRadius) < 0.45 && rDy < 0.65 && rDy > -0.5) {
              this.damagePlayer('squash', e);
            }
          }
        } else if (e.def.kind === 'frostPenguin') {
          const slideDist = cyc.slideOffsetFactor * range;
          if (axisIsZ) {
            e.z = e.baseZ + slideDist;
            e.mesh.rotation.y = cyc.slideOffsetFactor >= 0 ? 0 : Math.PI;
          } else {
            e.x = e.baseX + slideDist;
            e.mesh.rotation.y = cyc.slideOffsetFactor >= 0 ? Math.PI / 2 : -Math.PI / 2;
          }
          const pb = e.mesh.getObjectByName('penguinBody');
          if (pb) {
            pb.rotation.x = cyc.phase === 'attack' ? Math.PI * 0.46 : cyc.phase === 'telegraph' ? 0.35 : 0;
            pb.position.y = cyc.phase === 'attack' ? 0.32 : 0;
          }
          e.mesh.position.set(e.x, e.y, e.z);
        } else if (e.def.kind === 'cloudKnight') {
          const swoop = cyc.slideOffsetFactor * range;
          if (axisIsZ) {
            e.z = e.baseZ + swoop;
            e.mesh.rotation.y = swoop >= 0 ? 0 : Math.PI;
          } else {
            e.x = e.baseX + swoop;
            e.mesh.rotation.y = swoop >= 0 ? Math.PI / 2 : -Math.PI / 2;
          }
          const lw = e.mesh.getObjectByName('leftWing');
          const rw = e.mesh.getObjectByName('rightWing');
          if (lw) lw.rotation.z = -0.25 + Math.sin(this.totalTime * 10 + ph) * 0.42;
          if (rw) rw.rotation.z = 0.25 - Math.sin(this.totalTime * 10 + ph) * 0.42;
          const shield = e.mesh.getObjectByName('knightShield');
          if (shield) {
            shield.position.z = cyc.armored ? 0.56 : 0.22;
            shield.rotation.y = cyc.armored ? 0 : -0.9;
          }
          e.mesh.position.set(e.x, e.y + cyc.jumpY + 0.15, e.z);
        } else if (e.def.kind === 'windSprite') {
          const vortex = e.mesh.getObjectByName('vortexSpin');
          if (vortex) vortex.rotation.y = cyc.spinAngle;
          e.mesh.position.set(e.x, e.y + 0.3 + cyc.jumpY, e.z);
          const ring = e.mesh.getObjectByName('shockRing');
          if (ring) {
            ring.visible = cyc.ringActive;
            if (cyc.ringActive) ring.scale.setScalar(cyc.ringRadius);
          }
          if (cyc.ringActive) {
            const gd = Math.hypot(this.playerPos.x - e.x, this.playerPos.z - e.z);
            const gDy = this.playerPos.y - e.y;
            if (Math.abs(gd - cyc.ringRadius) < 0.65 && Math.abs(gDy) < 2.2) {
              const pushX = gd > 0.05 ? (this.playerPos.x - e.x) / gd : 1;
              const pushZ = gd > 0.05 ? (this.playerPos.z - e.z) / gd : 0;
              this.playerPos.x += pushX * dt * 8.5;
              this.playerPos.z += pushZ * dt * 8.5;
            }
          }
        } else if (e.def.kind === 'crystalGolem') {
          const core = e.mesh.getObjectByName('golemCore');
          if (core) core.rotation.y = this.elapsedSeconds * (cyc.armored ? 9 : 2.2);
          const fL = e.mesh.getObjectByName('fistL');
          const fR = e.mesh.getObjectByName('fistR');
          const fistY = cyc.phase === 'telegraph' ? 1.85 : cyc.phase === 'attack' ? 0.38 : 0.96 + Math.sin(this.elapsedSeconds * 3.5 + ph) * 0.14;
          if (fL) fL.position.y = fistY;
          if (fR) fR.position.y = fistY;
          e.mesh.position.set(e.x, e.y + cyc.jumpY, e.z);
          e.mesh.rotation.y = Math.atan2(this.playerPos.x - e.x, this.playerPos.z - e.z);
          const ring = e.mesh.getObjectByName('shockRing');
          if (ring) {
            ring.visible = cyc.ringActive;
            if (cyc.ringActive) ring.scale.setScalar(cyc.ringRadius);
          }
          if (cyc.ringActive) {
            const rd = Math.hypot(this.playerPos.x - e.x, this.playerPos.z - e.z);
            const rDy = this.playerPos.y - e.y;
            if (Math.abs(rd - cyc.ringRadius) < 0.45 && rDy < 0.65 && rDy > -0.5) {
              this.damagePlayer('squash', e);
            }
          }
        } else {
          // geodeBeetle rolling crystal wheel
          const roll = cyc.slideOffsetFactor * range;
          if (axisIsZ) {
            e.z = e.baseZ + roll;
            e.mesh.rotation.y = 0;
          } else {
            e.x = e.baseX + roll;
            e.mesh.rotation.y = Math.PI / 2;
          }
          const wheel = e.mesh.getObjectByName('beetleWheel');
          if (wheel) wheel.rotation.x = cyc.spinAngle;
          e.mesh.position.set(e.x, e.y, e.z);
        }
      } else {
        e.x = e.baseX + Math.sin(this.elapsedSeconds * (spd * 0.75) + ph) * range;
        e.z = e.baseZ + Math.cos(this.elapsedSeconds * (spd * 0.5) + ph) * 1.2;
        const rotor = e.mesh.getObjectByName('rotor');
        if (rotor) rotor.rotation.y += dt * 18;
        e.mesh.position.set(e.x, e.y, e.z);
      }

      e.shadow.position.set(e.x, e.y + 0.02, e.z);

      const dx = this.playerPos.x - e.x;
      const dz = this.playerPos.z - e.z;
      const distXz = Math.hypot(dx, dz);
      const dy = this.playerPos.y - e.y;
      const submergedPiranha = e.def.kind === 'piranha' && e.y < -1.1;
      const bounds = computeEnemyContactBounds(e.def.kind, this.playerVel.y, dy);
      const inHurtBox =
        Math.abs(dx) < bounds.hurtRadiusX &&
        Math.abs(dz) < bounds.hurtRadiusZ &&
        dy > -0.45 &&
        dy < bounds.hurtCeilingY;

      if (!submergedPiranha && distXz < bounds.stompRadius && dy > -0.6 && dy < 1.75) {
        if (this.spinTimer > 0) {
          if (isEnemyInvulnerableToPlayer(e.def.kind) || e.armoredNow) {
            if (inHurtBox) {
              this.damagePlayer(resolveEnemyDeathStyle(e.def.kind), e);
            }
          } else {
            this.koEnemy(e, true);
          }
        } else if (e.def.kind === 'geodeBeetle' && this.playerVel.y < -0.6 && dy > 0.35) {
          // Bounce cleanly high off the crystal beetle's faceted shell!
          this.playerPos.y = Math.max(this.playerPos.y, e.y + 0.96);
          this.playerVel.y = JUMP_VELOCITY * 1.18;
          this.grounded = false;
          this.standingPlatform = null;
          this.jumpIsFlip = true;
          this.jumpFlipProgress = 0;
          this.audio.playBounceCrate();
          this.spawnBurst(e.x, e.y + 0.85, e.z, 12, 0xff52dc);
        } else if (e.def.kind === 'venusFlytrap') {
          const ft = computeVenusFlytrapState(this.elapsedSeconds, spd, ph);
          const outcome = resolveVenusFlytrapLandingOutcome({
            lethalSnap: ft.lethalSnap,
            playerY: this.playerPos.y,
            enemyY: e.y,
            velY: this.playerVel.y,
          });
          if (outcome === 'bounce') {
            this.playerPos.y = Math.max(this.playerPos.y, e.y + 1.05);
            this.playerVel.y = 21.8;
            this.grounded = false;
            this.standingPlatform = null;
            this.jumpIsFlip = true;
            this.jumpFlipProgress = 0;
            this.squashX = 0.8;
            this.squashY = 1.25;
            e.bounceSquash = 1.0;
            this.audio.playFlytrapBounce();
            this.spawnBurst(e.x, e.y + 1.0, e.z, 12, 0xfde047);
          } else if (inHurtBox) {
            this.damagePlayer('eaten', e);
          }
        } else if (e.def.kind === 'turtle' && (this.stage.id === 'road-to-nowhere' || e.turtleFlipped)) {
          const canBounceShell = e.turtleFlipped
            ? dy > -0.15 && this.playerVel.y <= 0.5
            : this.playerVel.y < -0.6 && dy > 0.35;
          if (canBounceShell) {
            const out = resolveTurtleStompOutcome(this.stage.id, Boolean(e.turtleFlipped));
            e.turtleFlipped = true;
            e.bounceSquash = 1.0;
            this.playerPos.y = Math.max(this.playerPos.y, e.y + 0.92);
            this.playerVel.y = out.bounceVelocity;
            this.grounded = false;
            this.standingPlatform = null;
            this.onRopeGrounded = false;
            this.jumpIsFlip = true;
            this.jumpFlipProgress = 0;
            this.squashX = 0.8;
            this.squashY = 1.25;
            this.audio.playBounceCrate();
            this.spawnBurst(e.x, e.y + 0.8, e.z, 10, 0xffe066);
          } else if (inHurtBox) {
            this.damagePlayer(resolveEnemyDeathStyle(e.def.kind), e);
          }
        } else if (
          bounds.isStomp &&
          !isEnemyInvulnerableToPlayer(e.def.kind) &&
          !e.armoredNow &&
          e.def.kind !== 'urchin' &&
          e.def.kind !== 'sawmine'
        ) {
          this.koEnemy(e);
          this.playerVel.y = JUMP_VELOCITY * 0.85;
        } else if (inHurtBox) {
          this.damagePlayer(resolveEnemyDeathStyle(e.def.kind), e);
        }
      }
    }
  }

  private updateHazards(dt: number): void {
    for (const h of this.hazards) {
      if (h.disabled) continue;
      const spd = h.def.speed ?? 2.0;
      const ph = h.def.phase ?? 0;

      if (h.def.kind === 'boulder') {
        const range = h.def.range ?? 2.8;
        const offset = Math.sin(this.elapsedSeconds * spd + ph) * range;
        h.curX = h.def.x + offset;
        h.mesh.position.set(h.curX, h.def.y, h.def.z);
        h.mesh.rotation.z = -offset * 1.15;

        if (this.playerDeadTimer <= 0) {
          const dSq =
            (this.playerPos.x - h.curX) ** 2 +
            (this.playerPos.y + 0.5 - (h.def.y + 0.88)) ** 2 +
            (this.playerPos.z - h.def.z) ** 2;
          if (dSq < 1.18 * 1.18) {
            this.damagePlayer(resolveHazardDeathStyle(h.def.kind));
          }
        }
      } else if (h.def.kind === 'crusher') {
        const cy = (this.elapsedSeconds * spd + ph) % (Math.PI * 2);
        let heightOffset = 3.2;
        if (cy < 2.2) {
          heightOffset = 3.2;
          h.wasSlammed = false;
        } else if (cy < 2.75) {
          const t = (cy - 2.2) / 0.55;
          heightOffset = 3.2 * (1 - t * t);
        } else if (cy < 4.35) {
          heightOffset = 0;
          if (!h.wasSlammed) {
            h.wasSlammed = true;
            const dToPlayer = Math.hypot(this.playerPos.x - h.def.x, this.playerPos.z - h.def.z);
            if (dToPlayer < 22) {
              this.audio.playCrusherSlam();
              this.addTrauma(0.22);
              this.spawnBurst(h.def.x, h.def.y + 0.2, h.def.z, 8, 0x9aa6a8);
            }
          }
        } else {
          const t = (cy - 4.35) / (Math.PI * 2 - 4.35);
          heightOffset = 3.2 * t;
        }
        h.curY = h.def.y + heightOffset;
        h.mesh.position.set(h.def.x, h.curY, h.def.z);

        if (this.playerDeadTimer <= 0) {
          const dx = this.playerPos.x - h.def.x;
          const dz = this.playerPos.z - h.def.z;
          if (Math.abs(dx) < 1.28 && Math.abs(dz) < 1.28) {
            if (heightOffset < 0.7 && this.playerPos.y <= h.def.y + 1.2) {
              this.damagePlayer(resolveHazardDeathStyle(h.def.kind));
            }
          }
        }
      } else if (h.def.kind === 'slimejet' || h.def.kind === 'lavaGeyser' || h.def.kind === 'steamJet') {
        const cy = (this.elapsedSeconds * spd + ph) % (Math.PI * 2);
        let scaleY = 0.08;
        const burstColor =
          h.def.kind === 'lavaGeyser' ? 0xff5400 : h.def.kind === 'steamJet' ? 0xe6faff : 0x39ff14;
        const childName =
          h.def.kind === 'lavaGeyser'
            ? 'lavaJetCol'
            : h.def.kind === 'steamJet'
              ? 'steamJetCol'
              : 'slimeJetCol';
        if (cy < Math.PI) {
          scaleY = 0.08 + Math.sin(this.totalTime * 18) * 0.03;
          h.wasSlammed = false;
        } else {
          const pulse = Math.sin(((cy - Math.PI) / Math.PI) * Math.PI);
          scaleY = 0.14 + pulse * 0.96;
          if (!h.wasSlammed) {
            h.wasSlammed = true;
            const dToPlayer = Math.hypot(this.playerPos.x - h.def.x, this.playerPos.z - h.def.z);
            if (dToPlayer < 24) {
              this.audio.playAcidSplash();
              this.spawnBurst(h.def.x, h.def.y + 1.2, h.def.z, 10, burstColor);
            }
          }
        }
        const jet = h.mesh.getObjectByName(childName);
        if (jet) jet.scale.set(1, scaleY, 1);

        if (scaleY > 0.42 && this.playerDeadTimer <= 0) {
          const distXz = Math.hypot(this.playerPos.x - h.def.x, this.playerPos.z - h.def.z);
          if (distXz < 0.85 && this.playerPos.y >= h.def.y - 0.5 && this.playerPos.y <= h.def.y + scaleY * 3.4) {
            this.damagePlayer(resolveHazardDeathStyle(h.def.kind));
          }
        }
      } else if (h.def.kind === 'shockCoil') {
        const coilState = getShockCoilState(this.elapsedSeconds, spd, ph);
        const active = coilState.active;
        const arc = h.mesh.getObjectByName('shockArc');
        if (arc) {
          arc.visible = active;
          if (active) {
            arc.scale.y = 0.78 + Math.sin(this.totalTime * 42) * 0.34;
          }
        }
        for (const capName of ['coilCapL', 'coilCapR'] as const) {
          const cap = h.mesh.getObjectByName(capName) as THREE.Mesh | undefined;
          const mat = cap?.material as THREE.MeshStandardMaterial | undefined;
          if (mat?.emissive) {
            mat.emissive.setHex(active ? 0x38e8ff : coilState.warming ? 0x0ea5e9 : 0x000000);
            mat.emissiveIntensity = active ? 1.2 : coilState.warming ? 0.55 + Math.sin(this.totalTime * 36) * 0.35 : 0;
          }
        }
        if (active && this.playerDeadTimer <= 0) {
          if (
            doesShockCoilHitPlayer(
              this.playerPos.x,
              this.playerPos.y,
              this.playerPos.z,
              h.def.x,
              h.def.y,
              h.def.z,
              h.def.length ?? 5.0,
              active,
            )
          ) {
            this.damagePlayer(resolveHazardDeathStyle(h.def.kind));
          }
        }
      } else if (h.def.kind === 'fireHazard') {
        const fState = getFireHazardState(this.elapsedSeconds, spd, ph);
        const fireSheet = h.mesh.getObjectByName('fireSheet');
        if (fireSheet) {
          const showFire = fState.active || fState.warming;
          fireSheet.visible = showFire;
          if (showFire) {
            const frames = fireSheet.userData.frames as THREE.CanvasTexture[] | undefined;
            const mainSp = fireSheet.getObjectByName('fireSpriteMain') as THREE.Sprite | undefined;
            const subSp = fireSheet.getObjectByName('fireSpriteSub') as THREE.Sprite | undefined;
            const glowSp = fireSheet.getObjectByName('fireSpriteGlow') as THREE.Sprite | undefined;

            const hScale = fState.active
              ? Math.max(0.55, fState.intensity)
              : Math.max(0.18, fState.intensity * 1.1);
            const wScale = fState.active ? 1.0 + Math.sin(this.totalTime * 17 + h.def.x) * 0.08 : 0.72;
            const flick = 0.92 + Math.sin(this.totalTime * (fState.active ? 22 : 12) + h.def.x) * 0.1;

            if (frames && frames.length > 0) {
              const fIdx = Math.floor(this.totalTime * 11 + h.def.x * 1.7) % frames.length;
              if (mainSp?.material) mainSp.material.map = frames[fIdx];
              if (subSp?.material) subSp.material.map = frames[(fIdx + 2) % frames.length];
              if (glowSp?.material) glowSp.material.map = frames[(fIdx + 4) % frames.length];
            }
            if (mainSp) {
              mainSp.scale.set(1.52 * wScale, 2.55 * hScale * flick, 1);
            }
            if (subSp) {
              const subFlick = 0.9 + Math.cos(this.totalTime * 19 + h.def.x * 2.1) * 0.12;
              subSp.scale.set(1.08 * wScale, 1.92 * hScale * subFlick, 1);
            }
            if (glowSp) {
              glowSp.scale.set(1.85 * wScale, 2.25 * hScale, 1);
              glowSp.material.opacity = fState.active ? 0.36 : 0.18;
            }
          }
        }
        const ember = h.mesh.getObjectByName('fireEmber') as THREE.Mesh | undefined;
        const emberMat = ember?.material as THREE.MeshStandardMaterial | undefined;
        if (emberMat?.emissive) {
          emberMat.emissive.setHex(fState.active ? 0xff7700 : fState.warming ? 0xff9a1a : 0x3b1f04);
          emberMat.emissiveIntensity = fState.active
            ? 1.35
            : fState.warming
              ? 0.65 + Math.sin(this.totalTime * 22) * 0.3
              : 0.18;
        }
        if (fState.active && this.playerDeadTimer <= 0) {
          if (
            doesFireHazardHitPlayer(
              this.playerPos.x,
              this.playerPos.y,
              this.playerPos.z,
              h.def.x,
              h.def.y,
              h.def.z,
              h.def.length ?? 1.25,
              fState.active,
            )
          ) {
            this.damagePlayer(resolveHazardDeathStyle(h.def.kind));
          }
        }
      } else if (h.def.kind === 'acidBarrel') {
        const pose = getAcidBarrelPose(this.elapsedSeconds, spd, ph, h.def.range ?? 16);
        const axis = h.def.axis ?? 'z';
        const dir = h.def.dir ?? 1;
        if (axis === 'x') {
          h.curX = h.def.x + dir * pose.travel;
          h.curZ = h.def.z;
          h.mesh.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          h.curX = h.def.x;
          h.curZ = h.def.z + dir * pose.travel;
          h.mesh.rotation.y = dir > 0 ? 0 : Math.PI;
        }
        h.curY = h.def.y + pose.bounceY;
        h.mesh.position.set(h.curX, h.curY, h.curZ);

        const roll = h.mesh.getObjectByName('barrelRoll');
        if (roll) roll.rotation.x = pose.rollAngle;

        if (pose.bouncedJustNow) {
          if (!h.wasSlammed) {
            h.wasSlammed = true;
            const dToPlayer = Math.hypot(this.playerPos.x - h.curX, this.playerPos.z - h.curZ);
            if (dToPlayer < 22) {
              this.audio.playAcidSplash();
              this.spawnBurst(h.curX, h.def.y + 0.25, h.curZ, 6, 0x39ff14);
            }
          }
        } else {
          h.wasSlammed = false;
        }

        if (this.playerDeadTimer <= 0) {
          const dSq =
            (this.playerPos.x - h.curX) ** 2 +
            (this.playerPos.y + 0.55 - (h.curY + 0.64)) ** 2 +
            (this.playerPos.z - h.curZ) ** 2;
          if (dSq < 1.06 * 1.06) {
            this.damagePlayer(resolveHazardDeathStyle(h.def.kind));
          }
        }
      } else if (h.def.kind === 'pendulumBlade') {
        const chainLen = h.def.length ?? 4.2;
        const pose = computePendulumBladePose(
          h.def.x,
          h.def.y,
          chainLen,
          this.elapsedSeconds,
          spd,
          ph,
          0.92,
        );
        const arm = h.mesh.getObjectByName('pendulumArm');
        if (arm) arm.rotation.z = pose.angle;
        h.curX = pose.tipX;
        h.curY = pose.tipY;

        if (
          this.playerDeadTimer <= 0 &&
          doesPendulumBladeHitPlayer(
            this.playerPos.x,
            this.playerPos.y,
            this.playerPos.z,
            pose.tipX,
            pose.tipY,
            h.def.z,
          )
        ) {
          this.damagePlayer(resolveHazardDeathStyle(h.def.kind));
        }
      } else if (h.def.kind === 'spikeRoller') {
        const pose = computeSpikeRollerPose(
          h.def.x,
          h.def.y,
          h.def.z,
          this.elapsedSeconds,
          spd,
          ph,
          h.def.range ?? 1.4,
          h.def.axis ?? 'x',
        );
        h.curX = pose.x;
        h.curY = pose.y;
        h.curZ = pose.z;
        h.mesh.position.set(pose.x, pose.y, pose.z);
        const spinner = h.mesh.getObjectByName('spikeSpinner');
        if (spinner) spinner.rotation.z = -pose.spinAngle;

        if (
          this.playerDeadTimer <= 0 &&
          doesSpikeRollerHitPlayer(
            this.playerPos.x,
            this.playerPos.y,
            this.playerPos.z,
            pose.x,
            pose.y,
            pose.z,
          )
        ) {
          this.damagePlayer(resolveHazardDeathStyle(h.def.kind));
        }
      } else if (h.def.kind === 'ceilingSpike') {
        h.mesh.position.set(h.def.x, h.def.y, h.def.z);
        if (
          this.playerDeadTimer <= 0 &&
          doesCeilingSpikeHitPlayer(
            this.playerPos.x,
            this.playerPos.y,
            this.playerPos.z,
            h.def.x,
            h.def.y,
            h.def.z,
            h.def.length ?? 4.2,
            1.25,
          )
        ) {
          this.damagePlayer(resolveHazardDeathStyle(h.def.kind));
        }
      } else {
        // 'firebar'
        h.angle += spd * dt;
        const spinner = h.mesh.getObjectByName('spinner');
        if (spinner) spinner.rotation.y = h.angle;

        if (this.playerDeadTimer <= 0) {
          const len = h.def.length ?? 4.8;
          const cos = Math.cos(-h.angle);
          const sin = Math.sin(-h.angle);
          for (let i = -3; i <= 3; i++) {
            if (i === 0) continue;
            const localX = (i / 3) * (len * 0.5);
            const wx = h.def.x + localX * cos;
            const wz = h.def.z + localX * sin;
            const wy = h.def.y + 0.55;
            const dSq =
              (this.playerPos.x - wx) ** 2 +
              (this.playerPos.y + 0.4 - wy) ** 2 +
              (this.playerPos.z - wz) ** 2;
            if (dSq < 0.68 * 0.68) {
              this.damagePlayer(resolveHazardDeathStyle(h.def.kind));
              break;
            }
          }
        }
      }
    }
  }

  private updateFruits(dt: number): void {
    for (const f of this.fruits) {
      if (f.spunAway) {
        f.spunTimer = Math.max(0, (f.spunTimer ?? 0) - dt);
        f.x += (f.vx ?? 0) * dt;
        f.y += (f.vy ?? 0) * dt;
        f.z += (f.vz ?? 0) * dt;
        f.vy = (f.vy ?? 0) - 26 * dt;
        f.mesh.position.set(f.x, f.y, f.z);
        this.animateWumpaSprite(
          f.mesh,
          this.totalTime,
          f.z,
          0.92 * Math.max(0.01, f.spunTimer / 0.42),
          (0.42 - f.spunTimer) * 20,
        );
        if (f.spunTimer <= 0) {
          f.spunAway = false;
          f.mesh.visible = false;
        }
        continue;
      }
      if (f.collected) continue;
      if ((f.pickupDelay ?? 0) > 0) {
        f.pickupDelay = Math.max(0, (f.pickupDelay ?? 0) - dt);
      }
      if (
        f.dropDuration &&
        f.dropStartX !== undefined &&
        f.dropStartY !== undefined &&
        f.dropStartZ !== undefined &&
        f.dropTargetX !== undefined &&
        f.dropTargetY !== undefined &&
        f.dropTargetZ !== undefined &&
        (f.dropElapsed ?? 0) < f.dropDuration
      ) {
        f.dropElapsed = Math.min(f.dropDuration, (f.dropElapsed ?? 0) + dt);
        const u = THREE.MathUtils.clamp(f.dropElapsed / f.dropDuration, 0, 1);
        const arc = Math.sin(u * Math.PI) * (f.dropPeak ?? 1.4);
        f.x = THREE.MathUtils.lerp(f.dropStartX, f.dropTargetX, u);
        f.y = THREE.MathUtils.lerp(f.dropStartY, f.dropTargetY, u) + arc;
        f.z = THREE.MathUtils.lerp(f.dropStartZ, f.dropTargetZ, u);
        f.mesh.position.set(f.x, f.y, f.z);
        this.animateWumpaSprite(f.mesh, this.totalTime, f.z, 0.92, u * 6.5);
        if (u >= 1) {
          f.y = f.dropTargetY;
        }
      } else {
        f.mesh.position.y = f.y + Math.sin(this.totalTime * 3.5 + f.z) * 0.14;
        this.animateWumpaSprite(f.mesh, this.totalTime, f.z, 0.92);
      }

      if ((f.pickupDelay ?? 0) > 0) continue;

      const pickupRadius = f.dropDuration !== undefined ? 1.04 : 1.35;
      const dSq =
        (this.playerPos.x - f.x) ** 2 +
        (this.playerPos.y + 0.5 - f.y) ** 2 +
        (this.playerPos.z - f.z) ** 2;
      if (dSq < pickupRadius * pickupRadius) {
        f.collected = true;
        f.mesh.visible = false;
        this.grantFruits(1);
        this.audio.playFruit();
        this.spawnBurst(f.x, f.y + 0.3, f.z, 5, 0xffaa22);
        this.emitHud();
      }
    }
  }

  private updateBonusTokens(dt: number): void {
    for (const tok of this.bonusTokens) {
      if (tok.collected || !tok.released) continue;

      if (tok.pickupDelay > 0) {
        tok.pickupDelay = Math.max(0, tok.pickupDelay - dt);
      }

      if (tok.popElapsed < tok.popDuration) {
        tok.popElapsed = Math.min(tok.popDuration, tok.popElapsed + dt);
        const u = tok.popElapsed / tok.popDuration;
        tok.x = THREE.MathUtils.lerp(tok.popStartX, tok.popTargetX, u);
        tok.y = THREE.MathUtils.lerp(tok.popStartY, tok.popTargetY, u) + Math.sin(u * Math.PI) * tok.popPeak;
        tok.z = THREE.MathUtils.lerp(tok.popStartZ, tok.popTargetZ, u);
        tok.mesh.position.set(tok.x, tok.y, tok.z);
        const popScale = u < 0.35 ? THREE.MathUtils.lerp(0.45, 1.25, u / 0.35) : THREE.MathUtils.lerp(1.25, 1.0, (u - 0.35) / 0.65);
        tok.mesh.scale.setScalar(popScale);
      } else {
        tok.mesh.position.set(tok.x, tok.y + Math.sin(this.totalTime * 3.4 + tok.def.z) * 0.16, tok.z);
        const pulse = 1.0 + Math.sin(this.totalTime * 4.5 + tok.def.x) * 0.06;
        tok.mesh.scale.setScalar(pulse);
      }

      const aura = tok.mesh.getObjectByName('tokenAura') as THREE.Sprite | undefined;
      if (aura) {
        aura.scale.setScalar(1.85 + Math.sin(this.totalTime * 6.5) * 0.24);
      }

      if (tok.pickupDelay > 0) continue;

      const dSq =
        (this.playerPos.x - tok.x) ** 2 +
        (this.playerPos.y + 0.65 - tok.y) ** 2 +
        (this.playerPos.z - tok.z) ** 2;
      if (dSq < 1.38 * 1.38) {
        tok.collected = true;
        tok.mesh.visible = false;
        this.collectedBonusTokenIds.add(tok.def.id);
        this.audio.playBonusToken();
        this.spawnBurst(tok.x, tok.y + 0.25, tok.z, 18, 0xffdf1a);

        const res = collectBonusToken(this.bonusTokenCounts, tok.def.kind);
        this.bonusTokenCounts = res.nextCounts;
        this.emitHud();

        if (res.triggerBonusStage) {
          this.startBonusRound(res.triggerBonusStage);
          return;
        }
      }
    }
  }

  private animateBossArenaEnv(): void {
    if (!this.bossArenaEnv) return;
    this.bossArenaEnv.traverse((obj) => {
      if (obj.name === 'bossFlame' || obj.name === 'castleFlame') {
        const s = 0.82 + Math.sin(this.totalTime * 18 + obj.position.x * 3) * 0.22;
        obj.scale.set(1, s, 1);
      } else if (obj.name === 'labFlask') {
        obj.rotation.y = this.totalTime * 1.6;
      } else if (obj.name === 'blimpRotorL' || obj.name === 'blimpRotorR') {
        obj.rotation.z += 0.35;
      }
    });

    if (this.bossKind === 'kong') {
      const c0 = this.bossArenaEnv.getObjectByName('minecart-0');
      const c1 = this.bossArenaEnv.getObjectByName('minecart-1');
      if (c0) {
        c0.position.x = Math.sin(this.elapsedSeconds * 1.05) * 5.6;
        const w0 = c0.getObjectByName('cartWheel');
        if (w0) w0.rotation.y = -c0.position.x * 1.8;
      }
      if (c1) {
        c1.position.x = Math.sin(this.elapsedSeconds * 1.05 + Math.PI) * 5.6;
        const w1 = c1.getObjectByName('cartWheel');
        if (w1) w1.rotation.y = -c1.position.x * 1.8;
      }
    }
  }

  private pickRipperRooPad(preferAvoidPlayer: boolean): { x: number; z: number } {
    const pads = RIPPER_ROO_PAD_COORDS;
    const candidates: { x: number; z: number }[] = [];
    for (const x of pads) {
      for (const z of pads) {
        if (Math.hypot(x - this.bossPos.x, z - this.bossPos.z) > 1.5) {
          candidates.push({ x, z });
        }
      }
    }
    if (preferAvoidPlayer) {
      const safeCandidates = candidates.filter(
        (p) => Math.hypot(p.x - this.playerPos.x, p.z - this.playerPos.z) > 2.2,
      );
      if (safeCandidates.length > 0) {
        return safeCandidates[Math.floor(Math.random() * safeCandidates.length)] ?? { x: 0, z: 0 };
      }
    }
    return candidates[Math.floor(Math.random() * candidates.length)] ?? { x: 0, z: 0 };
  }

  private updateBoss(dt: number): void {
    this.animateBossArenaEnv();
    if (!this.bossGroup || !this.bossKind || this.bossPhase === 'ko') return;

    if (this.bossHitFlash > 0) {
      this.bossHitFlash = Math.max(0, this.bossHitFlash - dt);
    }

    this.bossTimer -= dt;
    this.bossPhaseNum = computeBossPhase(this.bossHp, this.bossMaxHp);

    // Toggle Brio human/hulk visual models (handled cleanly during mutation cutscene!)
    if (this.bossKind === 'brio' && this.bossPhase !== 'mutating') {
      const human = this.bossGroup.getObjectByName('brioHuman');
      const hulk = this.bossGroup.getObjectByName('brioHulk');
      if (human) human.visible = !this.brioMutated;
      if (hulk) hulk.visible = this.brioMutated;
    }

    // Face player unless spinning/stunned/attacking sweep
    if (
      this.bossPhase !== 'vulnerable' &&
      !(this.bossKind === 'pongo' && this.bossPhase === 'attack')
    ) {
      const targetAngle = Math.atan2(
        this.playerPos.x - this.bossPos.x,
        this.playerPos.z - this.bossPos.z,
      );
      this.bossGroup.rotation.y = targetAngle;
    }

    // Toggle Papu sweep staff visibility
    if (this.bossKind === 'pongo') {
      const sweep = this.bossGroup.getObjectByName('papuSweepStaff');
      const idle = this.bossGroup.getObjectByName('papuIdleStaff');
      const sweeping = this.bossPhase === 'attack';
      if (sweep) sweep.visible = sweeping;
      if (idle) idle.visible = !sweeping;
    }

    if (this.bossKind === 'pongo') {
      // BOSS 1: PAPU PAPU — Staff Sweep + Belly-Slam Shockwave + Dizzy Stun (Zero projectiles, zero crabs!)
      if (this.bossPhase === 'intro') {
        this.bossPos.y = Math.abs(Math.sin(this.totalTime * 7)) * 0.28;
        if (this.bossTimer <= 0) {
          this.bossPos.y = 0;
          this.bossPhase = 'windup';
          this.bossTimer = 0.75;
          this.bossSubStep = 0;
        }
      } else if (this.bossPhase === 'windup') {
        this.bossPos.y = Math.abs(Math.sin(this.totalTime * 15)) * 0.42;
        if (this.bossTelegraphRing) {
          this.bossTelegraphRing.visible = true;
          this.bossTelegraphRing.position.set(this.bossPos.x, 0.05, this.bossPos.z);
          this.bossTelegraphRing.scale.setScalar(1.2 + Math.sin(this.totalTime * 20) * 0.25);
        }
        if (this.bossTimer <= 0) {
          if (this.bossTelegraphRing) this.bossTelegraphRing.visible = false;
          this.bossPos.y = 0;
          this.bossPhase = 'attack';
          this.bossTimer = 2.65 + this.bossPhaseNum * 0.4;
          this.bossSubStep = 0;
          this.bossShockwaveActive = true;
          this.bossShockwaveRadius = 1.2;
          this.addTrauma(0.5);
          this.audio.playCrusherSlam();
        }
      } else if (this.bossPhase === 'attack') {
        if (this.bossPhaseNum >= 2 && this.bossSubStep === 0 && this.bossTimer < 1.35) {
          this.bossSubStep = 1;
          this.bossShockwaveActive = true;
          this.bossShockwaveRadius = 1.2;
          this.addTrauma(0.55);
          this.audio.playCrusherSlam();
        }
        // 1) Belly-slam shockwave ring
        if (this.bossShockwaveActive && this.bossShockwaveMesh) {
          this.bossShockwaveRadius += dt * (9.5 + this.bossPhaseNum * 1.8);
          this.bossShockwaveMesh.visible = true;
          this.bossShockwaveMesh.position.set(this.bossPos.x, 0.28, this.bossPos.z);
          this.bossShockwaveMesh.scale.setScalar(this.bossShockwaveRadius);
          const pDist = Math.hypot(
            this.playerPos.x - this.bossPos.x,
            this.playerPos.z - this.bossPos.z,
          );
          if (Math.abs(pDist - this.bossShockwaveRadius) < 0.78 && this.playerPos.y < 0.88) {
            this.damagePlayer('angel');
          }
          if (this.bossShockwaveRadius > 14.0) {
            this.bossShockwaveActive = false;
            this.bossShockwaveMesh.visible = false;
          }
        }

        // 2) Faster sweeping horizontal orange staff (reverses mid-combo in Phase 2+)
        this.bossPos.x = THREE.MathUtils.damp(this.bossPos.x, 0, 2.5, dt);
        this.bossPos.z = THREE.MathUtils.damp(this.bossPos.z, -2.0, 2.5, dt);
        const dirSign = this.bossPhaseNum >= 2 && this.bossTimer < 1.35 ? -1 : 1;
        const sweepSpeed = (5.0 + this.bossPhaseNum * 1.15) * dirSign;
        this.bossGroup.rotation.y += dt * sweepSpeed;

        const dirX = Math.sin(this.bossGroup.rotation.y);
        const dirZ = Math.cos(this.bossGroup.rotation.y);
        const rx = this.playerPos.x - this.bossPos.x;
        const rz = this.playerPos.z - this.bossPos.z;
        const proj = rx * dirX + rz * dirZ;
        const perp = Math.abs(rx * dirZ - rz * dirX);
        if (proj > 0.7 && proj < 5.45 && perp < 0.75 && this.playerPos.y < 0.92) {
          this.damagePlayer('angel');
        }

        const pDist = Math.hypot(rx, rz);
        if (pDist < 1.55 && this.playerPos.y < 1.8) {
          this.damagePlayer('angel');
        }

        if (this.bossTimer <= 0) {
          this.bossPhase = 'vulnerable';
          this.bossTimer = 1.9;
          this.bossDialogue = 'Ugh... Papu dizzy! Spin or stomp him fast!';
          this.bossDialogueTimer = 1.9;
          if (this.bossShockwaveMesh) this.bossShockwaveMesh.visible = false;
        }
      } else if (this.bossPhase === 'vulnerable') {
        this.bossGroup.rotation.z = Math.sin(this.totalTime * 10) * 0.22;
        const dist = Math.hypot(
          this.playerPos.x - this.bossPos.x,
          this.playerPos.z - this.bossPos.z,
        );
        if (dist < 2.25 && (this.spinTimer > 0 || (this.playerVel.y < -1 && this.playerPos.y > 1.2))) {
          this.damageBoss();
        } else if (this.bossTimer <= 0) {
          this.bossGroup.rotation.z = 0;
          this.bossPhase = 'windup';
          this.bossTimer = 0.55;
        }
      } else if (this.bossPhase === 'hurt' && this.bossTimer <= 0) {
        this.bossGroup.rotation.z = 0;
        this.bossPhase = 'windup';
        this.bossTimer = 0.52;
      }
    } else if (this.bossKind === 'madcap') {
      // BOSS 2: RIPPER ROO — Hops across 3x3 Waterfall Grid with clear telegraphs + TNT crates on adjacent pads!
      if (this.bossTntCooldown > 0) this.bossTntCooldown -= dt;
      const rooCfg = computeRipperRooCycleConfig(this.bossPhaseNum);

      if (this.bossPhase === 'intro') {
        this.bossPos.y = Math.abs(Math.sin(this.totalTime * 10)) * 0.5;
        if (this.bossTimer <= 0) {
          this.bossPos.y = 0;
          this.bossPhase = 'windup';
          this.bossComboLeft = rooCfg.comboCount;
          this.bossTimer = rooCfg.windupSeconds;
          const pad = this.pickRipperRooPad(true);
          this.bossStart.copy(this.bossPos);
          this.bossTarget.set(pad.x, 0, pad.z);
          const activeTntCount = this.crates.filter((c) => !c.broken && c.def.kind === 'tnt').length;
          if (activeTntCount === 0) {
            this.spawnArenaCrate('tnt', 5.6, 0);
            this.spawnArenaCrate('tnt', -5.6, 0);
          }
        }
      } else if (this.bossPhase === 'windup') {
        if (this.bossTelegraphRing) {
          this.bossTelegraphRing.visible = true;
          this.bossTelegraphRing.position.set(this.bossTarget.x, 0.05, this.bossTarget.z);
          this.bossTelegraphRing.scale.setScalar(1.35 + Math.sin(this.totalTime * 18) * 0.22);
        }
        if (this.bossTimer <= 0) {
          this.bossPhase = 'attack';
          this.bossStart.copy(this.bossPos);
          this.bossTimer = rooCfg.hopDuration;
          this.audio.playJump(true);
        }
      } else if (this.bossPhase === 'attack') {
        const dur = rooCfg.hopDuration;
        const u = THREE.MathUtils.clamp(1 - Math.max(0, this.bossTimer) / dur, 0, 1);
        this.bossPos.x = THREE.MathUtils.lerp(this.bossStart.x, this.bossTarget.x, u);
        this.bossPos.z = THREE.MathUtils.lerp(this.bossStart.z, this.bossTarget.z, u);
        this.bossPos.y = Math.sin(u * Math.PI) * 4.2;
        if (this.bossTimer <= 0) {
          this.bossPos.set(this.bossTarget.x, 0, this.bossTarget.z);
          if (this.bossTelegraphRing) this.bossTelegraphRing.visible = false;
          this.addTrauma(0.28);
          this.audio.playCrusherSlam();
          this.spawnBurst(this.bossPos.x, 0.2, this.bossPos.z, 8, 0x70d6ff);
          const dist = Math.hypot(
            this.playerPos.x - this.bossPos.x,
            this.playerPos.z - this.bossPos.z,
          );
          if (dist < rooCfg.squashHitRadius && this.playerPos.y < 1.25) {
            this.damagePlayer('squash');
          }

          this.bossComboLeft -= 1;
          if (this.bossComboLeft > 0) {
            this.bossPhase = 'windup';
            this.bossTimer = rooCfg.windupSeconds;
            const pad = this.pickRipperRooPad(true);
            this.bossStart.copy(this.bossPos);
            this.bossTarget.set(pad.x, 0, pad.z);
          } else {
            // Drop TNT onto an unoccupied adjacent 3x3 stone pad (capped cleanly, never Nitro)!
            const unbrokenTnts = this.crates.filter((c) => !c.broken && c.def.kind === 'tnt').length;
            if (this.bossTntCooldown <= 0 && unbrokenTnts < rooCfg.maxActiveTntCrates) {
              const pads = RIPPER_ROO_PAD_COORDS;
              const adj = pads
                .flatMap((px) => pads.map((pz) => ({ x: px, z: pz })))
                .filter((p) => {
                  const d = Math.hypot(p.x - this.bossPos.x, p.z - this.bossPos.z);
                  const occupied = this.crates.some(
                    (c) => !c.broken && Math.hypot(c.def.x - p.x, c.def.z - p.z) < 1.5,
                  );
                  return d > 4.8 && d < 6.2 && !occupied;
                });
              if (adj.length > 0) {
                const tntPad = adj[Math.floor(Math.random() * adj.length)] ?? adj[0];
                this.spawnArenaCrate('tnt', tntPad.x, tntPad.z);
                this.bossTntCooldown = 1.4;
              }
            }
            this.bossPhase = 'vulnerable';
            this.bossTimer = rooCfg.vulnerableSeconds;
          }
        }
      } else if (this.bossPhase === 'vulnerable') {
        this.bossGroup.rotation.y += dt * 4.5;
        this.bossPos.y = Math.abs(Math.sin(this.totalTime * 10)) * 0.28;
        if (this.bossTimer <= 0) {
          this.bossPos.y = 0;
          this.bossPhase = 'windup';
          this.bossComboLeft = rooCfg.comboCount;
          this.bossTimer = rooCfg.windupSeconds;
          const pad = this.pickRipperRooPad(true);
          this.bossStart.copy(this.bossPos);
          this.bossTarget.set(pad.x, 0, pad.z);
        }
      } else if (this.bossPhase === 'hurt' && this.bossTimer <= 0) {
        this.bossPhase = 'windup';
        this.bossComboLeft = rooCfg.comboCount;
        this.bossTimer = rooCfg.windupSeconds;
        const pad = this.pickRipperRooPad(true);
        this.bossStart.copy(this.bossPos);
        this.bossTarget.set(pad.x, 0, pad.z);
      }
    } else if (this.bossKind === 'kong') {
      // BOSS 3: KOALA KONG — Muscle flex + taunt -> walks RIGHT to rockpile -> throws 4 dark rocks w/ gravity -> 5th HEAVY rock (special strain lift + overhead carry) + random activated TNT!
      const armL = this.bossGroup.getObjectByName('kongArmL');
      const armR = this.bossGroup.getObjectByName('kongArmR');
      const heldRock = this.bossGroup.getObjectByName('kongHeldRock');
      const heldHeavy = this.bossGroup.getObjectByName('kongHeldRockHeavy');
      const isHeavyVolley = this.kongThrowCount >= 4;

      if (heldRock) {
        heldRock.visible =
          !isHeavyVolley &&
          this.bossPhase === 'attack' &&
          ((this.kongSubPhase === 'pickup' && this.bossTimer < 0.25) || this.kongSubPhase === 'walk_throw');
        heldRock.scale.setScalar(0.95);
      }
      if (heldHeavy) {
        const showHeavyPickup =
          isHeavyVolley &&
          this.bossPhase === 'attack' &&
          this.kongSubPhase === 'pickup' &&
          this.bossTimer < 0.92;
        const showHeavyCarry =
          isHeavyVolley && this.bossPhase === 'attack' && this.kongSubPhase === 'walk_throw';
        heldHeavy.visible = showHeavyPickup || showHeavyCarry;
        if (showHeavyPickup) {
          // Smooth heavy heave from ground-grip knees (y=1.35, z=0.95) up overhead (y=3.85, z=0.35)!
          const liftU = THREE.MathUtils.clamp((0.55 - this.bossTimer) / 0.45, 0, 1);
          const jitter = liftU < 0.3 ? Math.sin(this.totalTime * 42) * 0.08 : 0;
          heldHeavy.position.set(
            jitter,
            THREE.MathUtils.lerp(1.35, 3.85, liftU),
            THREE.MathUtils.lerp(0.95, 0.35, liftU),
          );
          heldHeavy.rotation.z = jitter * 1.4;
        } else {
          heldHeavy.position.set(0, 3.85, 0.35);
          heldHeavy.rotation.z = 0;
        }
      }

      // Periodically drop already-activated ticking TNT crates at random arena spots independent of Crash's position!
      if (this.bossPhase !== 'intro') {
        this.bossTntCooldown -= dt;
        if (this.bossTntCooldown <= 0) {
          const spot = pickRandomArenaTntSpot(Math.random(), Math.random());
          const tooClose = this.crates.some(
            (c) => !c.broken && Math.hypot(c.def.x - spot.x, c.def.z - spot.z) < 1.65,
          );
          if (!tooClose) {
            this.spawnArenaCrate('tnt', spot.x, spot.z, true);
            this.audio.playTntTick();
          }
          this.bossTntCooldown = Math.max(3.2, 5.2 - this.bossPhaseNum * 0.6);
        }
      }

      if (this.bossPhase === 'intro') {
        this.bossPos.set(0, 0.3 + Math.abs(Math.sin(this.totalTime * 6)) * 0.22, -3.6);
        if (armL && armR) {
          armL.rotation.set(-1.55, 0, -0.45 + Math.sin(this.totalTime * 11) * 0.16);
          armR.rotation.set(-1.55, 0, 0.45 - Math.sin(this.totalTime * 11) * 0.16);
        }
        if (this.bossTimer <= 0) {
          this.bossPos.set(0, 0.3, -3.6);
          this.bossPhase = 'taunt';
          this.kongSubPhase = 'taunt';
          this.bossTimer = 1.1;
          this.kongThrowCount = 0;
          this.bossDialogue = 'HAHA! Dodge double rocks & random TNT!';
          this.bossDialogueTimer = 2.0;
        }
      } else if (this.bossPhase === 'taunt') {
        this.bossPos.x = THREE.MathUtils.damp(this.bossPos.x, 0, 5, dt);
        this.bossPos.z = -3.6;
        this.bossPos.y = 0.3 + Math.abs(Math.sin(this.totalTime * 9)) * 0.14;
        if (armL && armR) {
          armL.rotation.set(-1.65, 0, -0.45 + Math.sin(this.totalTime * 14) * 0.16);
          armR.rotation.set(-1.65, 0, 0.45 - Math.sin(this.totalTime * 14) * 0.16);
        }
        if (this.bossTimer <= 0) {
          this.bossPos.y = 0.3;
          this.bossPhase = 'attack';
          this.kongSubPhase = 'walk_right';
          this.kongThrowCount = 0;
          this.bossTimer = 0.65;
        }
      } else if (this.bossPhase === 'attack') {
        if (this.kongSubPhase === 'walk_right') {
          this.bossPos.x = THREE.MathUtils.damp(this.bossPos.x, 4.4, 7.0, dt);
          this.bossPos.z = -3.6;
          this.bossPos.y = 0.3 + Math.abs(Math.sin(this.totalTime * 12)) * 0.14;
          this.bossGroup.rotation.y = Math.PI * 0.45;
          if (armL && armR) {
            armL.rotation.set(Math.sin(this.totalTime * 12) * 0.55, 0, -0.15);
            armR.rotation.set(-Math.sin(this.totalTime * 12) * 0.55, 0, 0.15);
          }
          if (this.bossTimer <= 0 || Math.abs(this.bossPos.x - 4.4) < 0.18) {
            this.bossPos.x = 4.4;
            this.bossPos.y = 0.3;
            this.kongSubPhase = 'pickup';
            this.bossTimer = isHeavyVolley ? 0.92 : 0.36;
          }
        } else if (this.kongSubPhase === 'pickup') {
          this.bossGroup.rotation.y = Math.PI * 0.28;
          if (isHeavyVolley) {
            const liftU = THREE.MathUtils.clamp((0.55 - this.bossTimer) / 0.45, 0, 1);
            const strainShake = liftU < 0.3 ? Math.sin(this.totalTime * 40) * 0.08 : 0;
            this.bossPos.y = THREE.MathUtils.lerp(0.06, 0.32, liftU);
            this.bossPos.x = 4.4 + strainShake;
            if (Math.random() < dt * 16) {
              this.spawnBurst(this.bossPos.x, 0.3, this.bossPos.z + 0.6, 2, 0x7d746d);
            }
            if (armL && armR) {
              const armX = THREE.MathUtils.lerp(0.78, -2.75, liftU);
              armL.rotation.set(armX, 0, THREE.MathUtils.lerp(0.18, -0.06, liftU));
              armR.rotation.set(armX, 0, THREE.MathUtils.lerp(-0.18, 0.06, liftU));
            }
          } else {
            this.bossPos.y = 0.22;
            if (armL && armR) {
              armL.rotation.set(0.65, 0, 0.2);
              armR.rotation.set(0.65, 0, -0.2);
            }
          }
          if (this.bossTimer <= 0) {
            this.bossPos.x = 4.4;
            this.bossPos.y = 0.3;
            this.kongThrowTargetX = ((this.kongThrowCount % 3) - 1) * 2.1;
            this.kongSubPhase = 'walk_throw';
            this.bossTimer = isHeavyVolley ? 0.85 : 0.48;
          }
        } else if (this.kongSubPhase === 'walk_throw') {
          const walkRate = isHeavyVolley ? 4.4 : 6.4;
          this.bossPos.x = THREE.MathUtils.damp(this.bossPos.x, this.kongThrowTargetX, walkRate, dt);
          this.bossPos.y = 0.3 + Math.abs(Math.sin(this.totalTime * (isHeavyVolley ? 7.5 : 10))) * 0.14;
          if (armL && armR) {
            const targetArmX = isHeavyVolley ? -2.85 : -2.45;
            const targetArmZ = isHeavyVolley ? 0.06 : 0.18;
            armL.rotation.set(THREE.MathUtils.damp(armL.rotation.x, targetArmX, 14, dt), 0, -targetArmZ);
            armR.rotation.set(THREE.MathUtils.damp(armR.rotation.x, targetArmX, 14, dt), 0, targetArmZ);
          }
          if (this.bossTimer <= 0) {
            this.bossPos.y = 0.3;
            this.audio.playKongThrow();
            this.throwKongBoulder(isHeavyVolley);
            if (!isHeavyVolley && this.bossPhaseNum >= 2 && this.kongThrowCount % 2 === 1) {
              this.throwKongBoulder(false);
            }
            if (isHeavyVolley) this.addTrauma(0.32);
            this.kongThrowCount += 1;
            this.kongSubPhase = 'throw_follow';
            this.bossTimer = isHeavyVolley ? 1.35 : 0.48;
            if (isHeavyVolley) {
              this.bossDialogue = 'HNGHH!! HEAVY BOULDER! Spin it mid-air OR after it lands!';
              this.bossDialogueTimer = 2.6;
            }
          }
        } else {
          const followX = this.kongThrowCount >= 5 ? 0.92 : 0.68;
          if (armL && armR) {
            armL.rotation.set(THREE.MathUtils.damp(armL.rotation.x, followX, 14, dt), 0, 0);
            armR.rotation.set(THREE.MathUtils.damp(armR.rotation.x, followX, 14, dt), 0, 0);
          }
          if (this.bossTimer <= 0) {
            const next = getNextKongStep(this.kongThrowCount);
            if (next === 'normal') {
              this.kongSubPhase = 'walk_right';
              this.bossTimer = 0.58;
            } else if (next === 'heavy') {
              this.kongSubPhase = 'walk_right';
              this.bossTimer = 0.7;
              this.bossDialogue = 'GRAAH! Time for the HEAVY BOULDER!';
              this.bossDialogueTimer = 2.0;
            } else {
              const heavyOnFloor = this.projectiles.some((p) => p.isHeavyBoulder && !p.deflected);
              if (heavyOnFloor) {
                this.bossTimer = 0.45;
              } else {
                this.bossPhase = 'taunt';
                this.kongSubPhase = 'taunt';
                this.bossTimer = 1.05;
                this.kongThrowCount = 0;
                this.bossDialogue = 'HAHA! Check out these muscles, Bandicoot!';
                this.bossDialogueTimer = 1.5;
              }
            }
          }
        }
      } else if (this.bossPhase === 'hurt' && this.bossTimer <= 0) {
        this.bossPhase = 'taunt';
        this.kongSubPhase = 'taunt';
        this.bossTimer = 1.05;
        this.kongThrowCount = 0;
      }
    } else if (this.bossKind === 'brio') {
      // BOSS 4: DR. NITRUS BRIO (6 HP) —
      // Phase 1-2 (HP 6..4, Scientist): Mixes flasks -> throws Green Vials (splat into hopping slimes; stomp/spin slimes to hurt Brio!) & waves of Pink Explosive Vials!
      // At 3 HP: Drinks both flasks -> transforms into Hulk Brio!
      // Phase 3 (HP 3..1, Hulk): Paces & pounds floor dropping solid Ceiling Stone Blocks -> jump onto fallen stone blocks to head-stomp Hulk Brio!
      const bArmL = this.bossGroup.getObjectByName('brioArmL');
      const bArmR = this.bossGroup.getObjectByName('brioArmR');
      const hArmL = this.bossGroup.getObjectByName('brioHulkArmL');
      const hArmR = this.bossGroup.getObjectByName('brioHulkArmR');

      if (this.bossPhase === 'intro') {
        // Mixing green & red potions in front of the arched window before fight starts!
        this.bossPos.set(0, 0, -4.3);
        if (bArmL && bArmR) {
          bArmL.rotation.set(-1.35 + Math.sin(this.totalTime * 11) * 0.35, 0.25, 0);
          bArmR.rotation.set(-1.35 - Math.sin(this.totalTime * 11) * 0.35, -0.25, 0);
        }
        if (this.bossTimer <= 0) {
          this.bossPos.y = 0;
          this.bossPhase = 'windup';
          this.bossTimer = 0.65;
          this.bossSubStep = 0;
        }
      } else if (this.bossPhase === 'mutating') {
        // Iconic Flask-Chug Mutagen Transformation Cutscene!
        this.bossPos.x = THREE.MathUtils.damp(this.bossPos.x, 0, 5, dt);
        this.bossPos.z = THREE.MathUtils.damp(this.bossPos.z, -3.6, 5, dt);
        const human = this.bossGroup.getObjectByName('brioHuman');
        const hulk = this.bossGroup.getObjectByName('brioHulk');
        if (this.bossTimer > 1.35) {
          if (human) human.visible = true;
          if (hulk) hulk.visible = false;
          if (bArmL && bArmR) {
            bArmL.rotation.set(-2.25 + Math.sin(this.totalTime * 20) * 0.25, 0.25, 0);
            bArmR.rotation.set(-2.25 - Math.sin(this.totalTime * 20) * 0.25, -0.25, 0);
          }
          if (Math.random() < dt * 16) {
            this.spawnBurst(this.bossPos.x, 2.2, this.bossPos.z + 0.4, 2, 0x39ff14);
          }
        } else {
          if (this.bossSubStep === 0) {
            this.bossSubStep = 1;
            this.audio.playBossMutate();
            this.addTrauma(0.85);
            this.spawnBurst(this.bossPos.x, 1.6, this.bossPos.z, 32, 0x39ff14);
            this.bossDialogue = 'GRAAARGH!! Climb fallen stone blocks & STOMP Hulk Brio on the head!';
            this.bossDialogueTimer = 3.6;
          }
          const shakeScale = 1 + Math.sin(this.totalTime * 38) * 0.22;
          this.bossGroup.scale.setScalar(shakeScale);
          const transformed = this.bossTimer <= 0.78;
          if (human) human.visible = !transformed;
          if (hulk) hulk.visible = transformed;
        }
        if (this.bossTimer <= 0) {
          this.bossGroup.scale.setScalar(1);
          if (human) human.visible = false;
          if (hulk) hulk.visible = true;
          this.bossPhase = 'windup';
          this.bossSubStep = 0;
          this.bossTimer = 0.6;
          // Immediately drop the first ceiling stone block so player can climb & stomp!
          this.spawnBrioStoneBlock(0, 1.4);
        }
      } else if (this.bossPhase === 'windup') {
        if (this.brioMutated) {
          this.bossPos.x = THREE.MathUtils.damp(this.bossPos.x, Math.sin(this.elapsedSeconds * 1.4) * 3.3, 4.8, dt);
          this.bossPos.z = THREE.MathUtils.damp(this.bossPos.z, -2.0 + Math.cos(this.elapsedSeconds * 1.0) * 0.9, 4.8, dt);
          if (hArmL && hArmR) {
            hArmL.rotation.set(THREE.MathUtils.damp(hArmL.rotation.x, -1.85, 10, dt), 0, -0.2);
            hArmR.rotation.set(THREE.MathUtils.damp(hArmR.rotation.x, -1.85, 10, dt), 0, 0.2);
          }
          if (this.bossTimer <= 0) {
            this.bossPhase = 'attack';
            this.bossTimer = 1.05;
            this.bossSubStep += 1;
            this.audio.playCrusherSlam();
            this.addTrauma(0.55);
            this.spawnBurst(this.bossPos.x, 0.25, this.bossPos.z, 14, 0x8c7b6b);
            if (this.brioBlocks.length < 2) {
              const bx = ((this.bossSubStep % 3) - 1) * 2.4 + (Math.random() - 0.5) * 0.6;
              const bz = 0.6 + Math.random() * 2.4;
              this.spawnBrioStoneBlock(
                THREE.MathUtils.clamp(bx, -3.5, 3.5),
                THREE.MathUtils.clamp(bz, -0.2, 3.3),
              );
            }
          }
        } else {
          this.bossPos.x = THREE.MathUtils.damp(this.bossPos.x, Math.sin(this.elapsedSeconds * 1.55) * 2.9, 6, dt);
          this.bossPos.z = -4.3;
          this.bossPos.y = Math.abs(Math.sin(this.totalTime * 8)) * 0.14;
          if (bArmL && bArmR) {
            const willThrowPink = this.bossSubStep % 3 === 2;
            bArmL.rotation.set(willThrowPink ? -0.35 : -1.95, 0, 0);
            bArmR.rotation.set(willThrowPink ? -1.95 : -0.35, 0, 0);
          }
          if (this.bossTimer <= 0) {
            this.bossPos.y = 0;
            this.bossSubStep += 1;
            const liveSlimes = this.projectiles.filter((p) => p.isSlime && !p.deflected).length;
            const doPinkWave = this.bossSubStep % 3 === 0 || liveSlimes >= 3;
            this.audio.playAcidSplash();
            if (doPinkWave) {
              const fan = this.bossHp <= 4 ? [-2.9, -1.0, 1.0, 2.9] : [-2.4, 0, 2.4];
              for (const ox of fan) {
                const tx = THREE.MathUtils.clamp(this.playerPos.x + ox * 0.72, -4.1, 4.1);
                const tz = THREE.MathUtils.clamp(1.2 + Math.random() * 2.8, 0.2, 4.3);
                this.fireBrioVial('pink', tx, tz);
              }
            } else {
              const slimeCount = this.bossHp <= 5 ? Math.min(2, 3 - liveSlimes) : 1;
              for (let s = 0; s < Math.max(1, slimeCount); s++) {
                const tx = THREE.MathUtils.clamp(
                  (s === 0 ? -1.8 : 1.8) + (Math.random() - 0.5) * 1.6,
                  -3.8,
                  3.8,
                );
                const tz = THREE.MathUtils.clamp(-0.5 + Math.random() * 3.4, -1.2, 3.8);
                this.fireBrioVial('green', tx, tz);
              }
            }
            this.bossPhase = 'attack';
            this.bossTimer = 0.65;
          }
        }
      } else if (this.bossPhase === 'attack') {
        if (this.brioMutated) {
          const stride = Math.sin(this.totalTime * 7.5);
          this.bossPos.x = THREE.MathUtils.damp(
            this.bossPos.x,
            Math.sin(this.elapsedSeconds * 1.45) * 3.5,
            4.4,
            dt,
          );
          this.bossPos.z = THREE.MathUtils.damp(
            this.bossPos.z,
            -1.3 + Math.cos(this.elapsedSeconds * 0.9) * 1.6,
            3.8,
            dt,
          );
          this.bossPos.y = Math.abs(stride) * 0.24;
          if (hArmL && hArmR) {
            hArmL.rotation.set(-0.6 + stride * 1.15, 0, -0.2);
            hArmR.rotation.set(-0.6 - stride * 1.15, 0, 0.2);
          }

          const distXz = Math.hypot(
            this.playerPos.x - this.bossPos.x,
            this.playerPos.z - this.bossPos.z,
          );
          const headY = this.bossPos.y + 2.25;
          if (distXz < 1.85) {
            if (this.playerVel.y < -0.2 && this.playerPos.y >= headY - 0.35) {
              this.playerPos.y = headY + 0.55;
              this.playerVel.y = JUMP_VELOCITY * 0.88;
              this.playerVel.z = 5.6;
              this.damageBoss();
              return;
            } else if (this.playerPos.y < headY - 0.55) {
              this.damagePlayer('cameraSplat');
            }
          }

          if (this.bossTimer <= 0) {
            this.bossPos.y = 0;
            this.bossPhase = 'windup';
            this.bossTimer = 0.42;
          }
        } else {
          if (bArmL && bArmR) {
            const threwPink = this.bossSubStep % 3 === 0;
            bArmL.rotation.set(THREE.MathUtils.damp(bArmL.rotation.x, threwPink ? -0.35 : 0.72, 14, dt), 0, 0);
            bArmR.rotation.set(THREE.MathUtils.damp(bArmR.rotation.x, threwPink ? 0.72 : -0.35, 14, dt), 0, 0);
          }
          if (this.bossTimer <= 0) {
            this.bossPhase = 'windup';
            this.bossTimer = 0.55;
          }
        }
      } else if (this.bossPhase === 'vulnerable') {
        this.bossPhase = 'windup';
        this.bossTimer = 0.42;
      } else if (this.bossPhase === 'hurt' && this.bossTimer <= 0) {
        this.bossGroup.rotation.z = 0;
        this.bossPhase = 'windup';
        this.bossTimer = 0.42;
      }
    } else if (this.bossKind === 'pinstripe') {
      // CHAPTER 5 BOSS: PINSTRIPE POTOROO — Stands ON TOP of his mahogany desk firing rapid heavy Tommy gun volleys!
      const pArmL = this.bossGroup.getObjectByName('pinstripeArmL');
      const pArmR = this.bossGroup.getObjectByName('pinstripeArmR');
      const muzzleFlash = this.bossGroup.getObjectByName('pinstripeMuzzleFlash');
      const deskPose = getPinstripeDeskPose(this.bossPhase, this.elapsedSeconds, this.bossPhaseNum);
      if (muzzleFlash) {
        muzzleFlash.visible = this.bossPhase === 'attack' && this.pinstripeShotCooldown > 0.04;
      }

      if (this.bossPhase === 'intro') {
        if (this.pinstripeLaser) this.pinstripeLaser.visible = false;
        if (this.bossTelegraphRing) this.bossTelegraphRing.visible = false;
        this.bossPos.set(
          deskPose.targetX,
          deskPose.targetY + Math.abs(Math.sin(this.totalTime * 6)) * 0.12,
          deskPose.targetZ,
        );
        if (pArmR) pArmR.rotation.x = Math.sin(this.totalTime * 8) * 0.18;
        if (this.bossTimer <= 0) {
          this.bossPos.set(deskPose.targetX, deskPose.targetY, deskPose.targetZ);
          this.bossPhase = 'windup';
          this.bossTimer = 0.95;
          this.bossSubStep = 0;
        }
      } else if (this.bossPhase === 'windup') {
        this.bossPos.x = THREE.MathUtils.damp(this.bossPos.x, deskPose.targetX, 9.5, dt);
        this.bossPos.y = THREE.MathUtils.damp(this.bossPos.y, deskPose.targetY, 10.5, dt);
        this.bossPos.z = THREE.MathUtils.damp(this.bossPos.z, deskPose.targetZ, 9.5, dt);
        if (pArmL && pArmR) {
          pArmL.rotation.x = 0;
          pArmR.rotation.x = -0.15;
        }
        // Bright laser sightline telegraph aimed at player before Pinstripe opens fire!
        if (this.pinstripeLaser) {
          let sx = this.bossPos.x - 0.12;
          let sy = this.bossPos.y + 1.42;
          let sz = this.bossPos.z + 0.85;
          if (muzzleFlash) {
            this.bossGroup.updateMatrixWorld(true);
            const wp = new THREE.Vector3();
            muzzleFlash.getWorldPosition(wp);
            sx = wp.x;
            sy = wp.y;
            sz = wp.z;
          }
          const tx = this.playerPos.x;
          const ty = 0.72;
          const tz = this.playerPos.z;
          const dx = tx - sx;
          const dy = ty - sy;
          const dz = tz - sz;
          const len = Math.max(0.2, Math.hypot(dx, dy, dz));
          const imminent = this.bossTimer < 0.25;
          this.pinstripeLaser.visible = true;
          this.pinstripeLaser.position.set(sx + dx * 0.5, sy + dy * 0.5, sz + dz * 0.5);
          this.pinstripeLaser.lookAt(tx, ty, tz);
          const pulse = imminent
            ? 1.55 + Math.sin(this.totalTime * 55) * 0.55
            : 0.9 + Math.sin(this.totalTime * 22) * 0.25;
          this.pinstripeLaser.scale.set(pulse, pulse, len);
          const lMat = this.pinstripeLaser.material as THREE.MeshBasicMaterial;
          lMat.color.setHex(imminent ? 0xffe66d : 0xff2626);
          lMat.opacity = imminent ? 0.98 : 0.78;
        }
        if (this.bossTelegraphRing) {
          this.bossTelegraphRing.visible = true;
          this.bossTelegraphRing.position.set(this.playerPos.x, 0.06, this.playerPos.z);
          this.bossTelegraphRing.scale.setScalar(0.75 + Math.sin(this.totalTime * 26) * 0.18);
        }
        if (this.bossTimer <= 0) {
          if (this.pinstripeLaser) this.pinstripeLaser.visible = false;
          if (this.bossTelegraphRing) this.bossTelegraphRing.visible = false;
          this.bossPos.y = deskPose.targetY;
          this.bossPos.z = deskPose.targetZ;
          this.bossPhase = 'attack';
          this.bossSubStep += 1;
          this.pinstripeBurstsLeft = deskPose.bulletsPerVolley;
          this.pinstripeShotCooldown = 0.03;
          this.bossTimer = 9.0;
        }
      } else if (this.bossPhase === 'attack') {
        if (this.pinstripeLaser) this.pinstripeLaser.visible = false;
        if (this.bossTelegraphRing) this.bossTelegraphRing.visible = false;
        this.pinstripeShotCooldown -= dt;
        this.bossPos.x = THREE.MathUtils.damp(this.bossPos.x, deskPose.targetX, 8.5, dt);
        this.bossPos.y = THREE.MathUtils.damp(this.bossPos.y, deskPose.targetY, 10.5, dt);
        this.bossPos.z = THREE.MathUtils.damp(this.bossPos.z, deskPose.targetZ, 8.5, dt);
        if (pArmR) pArmR.rotation.x = Math.sin(this.totalTime * 42) * 0.1;

        if (this.pinstripeShotCooldown <= 0 && this.pinstripeBurstsLeft > 0) {
          this.pinstripeBurstsLeft -= 1;
          this.pinstripeShotCooldown = deskPose.shotInterval;
          this.audio.playTommyGunShot();
          this.spawnBurst(this.bossPos.x, this.bossPos.y + 1.48, this.bossPos.z + 0.9, 4, 0xffd21a);

          const bulletMat = createPs1Material({
            color: 0xffd21a,
            emissive: 0xff7b00,
            emissiveIntensity: 1.35,
            roughness: 0.25,
          });
          const bMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), bulletMat);
          const sx = this.bossPos.x;
          const sy = this.bossPos.y + 1.42;
          const sz = this.bossPos.z + 0.85;
          bMesh.position.set(sx, sy, sz);
          this.worldGroup.add(bMesh);

          const sweepX = Math.sin(this.totalTime * 5.2) * 3.8 + (Math.random() - 0.5) * 1.1;
          const vel = compute3dAimVelocity(
            sx,
            sy,
            sz,
            this.playerPos.x + sweepX * 0.45,
            0.72,
            this.playerPos.z,
            18.5 + this.bossPhaseNum * 2.0,
          );
          this.projectiles.push({
            mesh: bMesh,
            x: sx,
            y: sy,
            z: sz,
            vx: vel.vx,
            vy: vel.vy,
            vz: vel.vz,
            radius: 0.28,
            deflectable: false,
            deflected: false,
            isPinstripeBullet: true,
            life: 3.5,
          });
        }

        if (this.pinstripeBurstsLeft <= 0 && this.pinstripeShotCooldown <= 0) {
          this.bossPhase = 'vulnerable';
          this.bossTimer = 2.65;
          const vulnPose = getPinstripeDeskPose('vulnerable', this.elapsedSeconds, this.bossPhaseNum);
          this.bossTarget.set(vulnPose.targetX, vulnPose.targetY, vulnPose.targetZ);
          this.bossDialogue = 'Click! Tommy gun jammed! Dash around desk & SPIN Pinstripe!';
          this.bossDialogueTimer = 2.5;
        }
      } else if (this.bossPhase === 'vulnerable') {
        this.bossPos.x = THREE.MathUtils.damp(this.bossPos.x, this.bossTarget.x, 7.5, dt);
        this.bossPos.y = THREE.MathUtils.damp(this.bossPos.y, 0, 10.5, dt);
        this.bossPos.z = THREE.MathUtils.damp(this.bossPos.z, -0.2, 7.5, dt);
        this.bossGroup.rotation.z = Math.sin(this.totalTime * 14) * 0.16;
        if (Math.random() < 0.22) {
          this.spawnBurst(this.bossPos.x, this.bossPos.y + 1.5, this.bossPos.z + 0.65, 2, 0x99a3a8);
        }
        const dist = Math.hypot(this.playerPos.x - this.bossPos.x, this.playerPos.z - this.bossPos.z);
        if (dist < 2.25 && (this.spinTimer > 0 || (this.playerVel.y < -0.5 && this.playerPos.y > 1.2))) {
          this.bossGroup.rotation.z = 0;
          this.damageBoss();
        } else if (this.bossTimer <= 0) {
          this.bossGroup.rotation.z = 0;
          this.bossPhase = 'windup';
          this.bossTimer = 0.78;
        }
      } else if (this.bossPhase === 'hurt' && this.bossTimer <= 0) {
        this.bossGroup.rotation.z = 0;
        this.bossPhase = 'windup';
        this.bossTimer = 0.78;
      }
    } else if (this.bossKind === 'volt') {
      // FINAL BOSS: DR. NEO CORTEX — Aggressive hoverboard strafing + rapid raygun volleys & meteor rain!
      const orbitAngle = this.elapsedSeconds * (0.95 + this.bossPhaseNum * 0.18);
      if (this.bossPhase === 'intro') {
        this.bossPos.set(0, 1.15 + Math.sin(this.totalTime * 4) * 0.25, -3.2);
        if (this.bossTimer <= 0) {
          this.bossPhase = 'windup';
          this.bossTimer = 0.52;
        }
      } else {
        this.bossPos.x = Math.sin(orbitAngle) * 6.8;
        this.bossPos.z = -3.2 + Math.cos(orbitAngle) * 1.2;
        this.bossPos.y = 1.1 + Math.sin(this.totalTime * 3.8) * 0.28;

        if (this.bossPhase === 'windup' && this.bossTimer <= 0) {
          this.bossPhase = 'attack';
          this.bossTimer = 0.95;
          this.bossSubStep += 1;

          const isGreen = this.bossSubStep % 3 === 0;
          this.audio.playLaserShot();
          this.fireBossProjectile(isGreen, isGreen ? 10.6 : 14.0, false, isGreen ? 0.58 : 0.44);

          if (this.bossPhaseNum >= 2) {
            const meteorCount = this.bossPhaseNum === 3 ? 3 : 2;
            for (let m = 0; m < meteorCount; m++) {
              this.spawnMeteorStrike(
                THREE.MathUtils.clamp(this.playerPos.x + (Math.random() - 0.5) * 3.4, -8.2, 8.2),
                THREE.MathUtils.clamp(1.2 + Math.random() * 6.4, 1.2, 7.6),
              );
            }
          }
          if (this.bossPhaseNum >= 2) {
            this.fireBossProjectile(false, 13.4, false, 0.44);
          }
        } else if (this.bossPhase === 'attack' && this.bossTimer <= 0) {
          this.bossPhase = 'windup';
          this.bossTimer = Math.max(0.32, 0.60 - this.bossPhaseNum * 0.1);
        } else if (this.bossPhase === 'hurt' && this.bossTimer <= 0) {
          this.bossPhase = 'windup';
          this.bossTimer = 0.45;
        }
      }
    }

    this.bossGroup.position.copy(this.bossPos);
    if (this.bossShadow) {
      const pinstripeOnDesk =
        this.bossKind === 'pinstripe' && this.bossPos.y > 0.7 && this.bossPhase !== 'hurt';
      this.bossShadow.position.set(this.bossPos.x, pinstripeOnDesk ? 1.46 : 0.02, this.bossPos.z);
    }
  }

  private updateBossKoSequence(dt: number): void {
    if (!this.bossGroup || !this.bossKind) return;
    if (this.pinstripeLaser) this.pinstripeLaser.visible = false;
    this.bossKoTimer -= dt;
    this.bossKoBurstAccum += dt;
    const elapsed = this.bossKoTotal - this.bossKoTimer;

    if (this.bossKind === 'pongo') {
      // Unique Death 1 (Papu Papu - 3.6s): Tornado spin shedding plumes -> dizzy wobble -> massive belly-flop!
      if (elapsed < 1.5) {
        this.bossGroup.rotation.y += dt * 26;
        for (let i = 0; i < 5; i++) {
          const f = this.bossGroup.getObjectByName(`feather-${i}`);
          if (f) {
            f.position.y += dt * 4.5;
            f.position.x += (i - 2) * dt * 2.4;
          }
        }
        if (this.bossKoBurstAccum >= 0.24) {
          this.bossKoBurstAccum = 0;
          this.spawnBurst(this.bossPos.x, this.bossPos.y + 2.8, this.bossPos.z, 8, 0x1299f2);
        }
      } else if (elapsed < 2.4) {
        this.bossGroup.rotation.z = Math.sin(this.totalTime * 16) * 0.4;
        this.bossGroup.rotation.y += dt * 4;
      } else {
        if (this.bossKoBeat < 1) {
          this.bossKoBeat = 1;
          this.audio.playCrusherSlam();
          this.addTrauma(0.95);
          this.spawnBurst(this.bossPos.x, 0.8, this.bossPos.z, 24, 0xffe066);
        }
        this.bossGroup.rotation.z = 0;
        this.bossGroup.rotation.x = THREE.MathUtils.damp(this.bossGroup.rotation.x, Math.PI / 2, 12, dt);
        this.bossGroup.position.y = 0.65;
        this.bossGroup.scale.set(1.24, 0.62, 1.24);
      }
    } else if (this.bossKind === 'madcap') {
      // Unique Death 2 (Ripper Roo - 4.2s): Blasted off stone pad over cliff edge -> tumbles straight DOWN the roaring waterfall!
      if (elapsed < 0.7) {
        this.bossPos.y = Math.abs(Math.sin(this.totalTime * 20)) * 0.85;
        this.bossGroup.position.copy(this.bossPos);
        this.bossGroup.rotation.y += dt * 22;
        if (this.bossKoBurstAccum >= 0.22) {
          this.bossKoBurstAccum = 0;
          this.audio.playExplosion();
          this.spawnBurst(this.bossPos.x, this.bossPos.y + 0.8, this.bossPos.z, 12, 0xff5400);
        }
      } else if (elapsed < 1.65) {
        if (this.bossKoBeat < 1) {
          this.bossKoBeat = 1;
          this.bossStart.copy(this.bossPos);
          this.audio.playBossRocketPop();
          this.addTrauma(0.85);
        }
        const arcU = THREE.MathUtils.clamp((elapsed - 0.7) / 0.95, 0, 1);
        this.bossPos.x = THREE.MathUtils.lerp(this.bossStart.x, 0, arcU);
        this.bossPos.z = THREE.MathUtils.lerp(this.bossStart.z, -9.6, arcU);
        this.bossPos.y = Math.sin(arcU * Math.PI) * 5.8 - arcU * 0.8;
        this.bossGroup.position.copy(this.bossPos);
        this.bossGroup.rotation.x -= dt * 11;
        this.bossGroup.rotation.z += dt * 8;
        if (this.bossKoBurstAccum >= 0.16) {
          this.bossKoBurstAccum = 0;
          this.spawnBurst(this.bossPos.x, this.bossPos.y + 0.4, this.bossPos.z, 8, 0xff9f1c);
        }
      } else {
        if (this.bossKoBeat < 2) {
          this.bossKoBeat = 2;
          this.audio.playWaterfallSplash();
          this.addTrauma(0.65);
          this.spawnBurst(this.bossPos.x, -0.5, -9.4, 24, 0xe6fbff);
          this.spawnBurst(this.bossPos.x, -0.8, -9.4, 18, 0x70d6ff);
        }
        const fallT = elapsed - 1.65;
        this.bossPos.z = -9.6 - fallT * 0.45;
        this.bossPos.y = -0.8 - fallT * 4.5 - fallT * fallT * 3.8;
        this.bossGroup.position.copy(this.bossPos);
        this.bossGroup.rotation.x -= dt * 10;
        this.bossGroup.rotation.z += dt * 7;
        if (this.bossKoBurstAccum >= 0.16) {
          this.bossKoBurstAccum = 0;
          this.spawnBurst(this.bossPos.x, Math.max(-16, this.bossPos.y), this.bossPos.z + 0.6, 10, 0xe6fbff);
        }
      }
    } else if (this.bossKind === 'kong') {
      // Unique Death 3 (Koala Kong - 3.7s): Shocked stagger -> topples backward off volcano cliff -> colossal lava geyser!
      if (elapsed < 1.4) {
        this.bossPos.z -= dt * 3.8;
        this.bossGroup.position.copy(this.bossPos);
        this.bossGroup.rotation.z = Math.sin(this.totalTime * 22) * 0.25;
      } else if (elapsed < 2.7) {
        this.bossPos.z -= dt * 3.0;
        this.bossPos.y -= dt * 10.5;
        this.bossGroup.position.copy(this.bossPos);
        this.bossGroup.rotation.x -= dt * 7;
      } else {
        if (this.bossKoBeat < 1) {
          this.bossKoBeat = 1;
          this.audio.playExplosion();
          this.addTrauma(1.0);
          this.spawnBurst(this.bossPos.x, -2.5, this.bossPos.z, 34, 0xff4500);
          this.spawnBurst(this.bossPos.x, -2.0, this.bossPos.z, 22, 0xffe066);
        }
      }
    } else if (this.bossKind === 'brio') {
      // Unique Death 4 (Dr. N. Brio - 4.6s): Shrinks back from Hulk -> stumbles backwards -> SHATTERS BACK GLASS WINDOW -> falls out!
      const human = this.bossGroup.getObjectByName('brioHuman');
      const hulk = this.bossGroup.getObjectByName('brioHulk');
      if (elapsed < 0.75) {
        const s = THREE.MathUtils.lerp(1.25, 0.85, elapsed / 0.75);
        this.bossGroup.scale.setScalar(s);
        this.bossGroup.rotation.y = 0;
        this.bossGroup.rotation.z = Math.sin(this.totalTime * 22) * 0.3;
        if (human) human.visible = false;
        if (hulk) hulk.visible = true;
      } else if (elapsed < 2.25) {
        if (human) human.visible = true;
        if (hulk) hulk.visible = false;
        this.bossGroup.scale.setScalar(1);
        this.bossGroup.rotation.y = 0;
        this.bossGroup.rotation.z = Math.sin(this.totalTime * 18) * 0.28;
        this.bossPos.x = THREE.MathUtils.damp(this.bossPos.x, 0, 5, dt);
        this.bossPos.z -= dt * 3.8;
        this.bossPos.y = THREE.MathUtils.damp(this.bossPos.y, 2.2, 4, dt);
        this.bossGroup.position.copy(this.bossPos);
      } else {
        if (!this.brioWindowBroken) {
          this.brioWindowBroken = true;
          const glass = this.bossArenaEnv?.getObjectByName('brioWindowGlass');
          if (glass) glass.visible = false;
          this.audio.playGlassShatter();
          this.addTrauma(0.95);
          this.spawnBurst(0, 3.6, -8.1, 32, 0xa6e8ff);
          this.spawnBurst(0, 3.8, -8.1, 16, 0xffffff);
        }
        this.bossPos.z -= dt * 4.8;
        this.bossPos.y -= dt * 8.6;
        this.bossGroup.position.copy(this.bossPos);
        this.bossGroup.rotation.x -= dt * 8.5;
        this.bossGroup.rotation.z += dt * 4.5;
      }
    } else if (this.bossKind === 'pinstripe') {
      // Unique Death 5 (Pinstripe Potoroo - 4.4s): Spins wildly shooting stray bursts -> shatters rear office glass -> collapses onto rug!
      const muzzleFlash = this.bossGroup.getObjectByName('pinstripeMuzzleFlash');
      if (elapsed < 1.65) {
        this.bossGroup.rotation.y += dt * 19;
        if (muzzleFlash) muzzleFlash.visible = Math.floor(this.totalTime * 20) % 2 === 0;
        if (this.bossKoBurstAccum >= 0.20) {
          this.bossKoBurstAccum = 0;
          this.audio.playTommyGunShot();
          this.spawnBurst(this.bossPos.x, 1.5, this.bossPos.z, 8, 0xffd21a);
        }
      } else if (elapsed < 2.9) {
        if (muzzleFlash) muzzleFlash.visible = false;
        this.bossGroup.rotation.y = 0;
        this.bossGroup.rotation.z = Math.sin(this.totalTime * 18) * 0.28;
        this.bossPos.x = THREE.MathUtils.damp(this.bossPos.x, 0, 5, dt);
        this.bossPos.z -= dt * 3.2;
        this.bossGroup.position.copy(this.bossPos);
        if (!this.brioWindowBroken && this.bossPos.z < -4.2) {
          this.brioWindowBroken = true;
          const glass = this.bossArenaEnv?.getObjectByName('pinstripeWindowGlass');
          if (glass) glass.visible = false;
          this.audio.playGlassShatter();
          this.addTrauma(0.95);
          this.spawnBurst(0, 3.0, -5.5, 28, 0xa6e8ff);
          this.spawnBurst(0, 2.8, -5.8, 16, 0x39ff14);
        }
      } else {
        if (muzzleFlash) muzzleFlash.visible = false;
        this.bossPos.z = THREE.MathUtils.damp(this.bossPos.z, -3.5, 6, dt);
        this.bossPos.y = THREE.MathUtils.damp(this.bossPos.y, 0.42, 8, dt);
        this.bossGroup.position.copy(this.bossPos);
        this.bossGroup.rotation.z = 0;
        this.bossGroup.rotation.x = THREE.MathUtils.damp(this.bossGroup.rotation.x, Math.PI / 2, 10, dt);
      }
    } else {
      // Final Boss Death 5 (Dr. Neo Cortex - 4.4s): Hoverboard shorts out -> spirals down off airship blimp -> burning castle fireworks!
      if (elapsed < 1.6) {
        this.bossGroup.rotation.z = Math.sin(this.totalTime * 24) * 0.5;
        this.bossGroup.rotation.y += dt * 15;
        if (this.bossKoBurstAccum >= 0.24) {
          this.bossKoBurstAccum = 0;
          this.audio.playExplosion();
          this.addTrauma(0.65);
          this.spawnBurst(this.bossPos.x, this.bossPos.y + 0.8, this.bossPos.z, 14, 0xff5400);
        }
      } else if (elapsed < 3.2) {
        this.bossPos.y -= dt * 7.8;
        this.bossPos.x += Math.sin(this.totalTime * 14) * dt * 4.0;
        this.bossGroup.position.copy(this.bossPos);
        this.bossGroup.rotation.x += dt * 8;
        this.bossGroup.rotation.z += dt * 9;
        if (this.bossKoBurstAccum >= 0.22) {
          this.bossKoBurstAccum = 0;
          this.spawnBurst(this.bossPos.x, this.bossPos.y + 0.5, this.bossPos.z, 12, 0xffe066);
        }
      } else {
        if (this.bossKoBeat < 1) {
          this.bossKoBeat = 1;
          this.audio.playVictory();
          this.addTrauma(0.85);
        }
        if (this.bossKoBurstAccum >= 0.22) {
          this.bossKoBurstAccum = 0;
          const colors = [0xffdf1a, 0x38e4ae, 0xff4d6d, 0x4ea8de];
          this.spawnBurst(
            (Math.random() - 0.5) * 10,
            2 + Math.random() * 4,
            -4 + (Math.random() - 0.5) * 4,
            16,
            colors[Math.floor(Math.random() * colors.length)],
          );
        }
      }
    }

    if (this.bossKoTimer <= 0) {
      this.completeStage(true);
    }
  }

  private spawnArenaCrate(kind: 'tnt' | 'nitro', x: number, z: number, startActive = false): void {
    const def: CrateDef = {
      id: `arena-${kind}-${Math.random().toString(36).slice(2, 7)}`,
      kind,
      x,
      y: 0,
      z,
    };
    const mesh = createCrateModel(kind, this.textures);
    mesh.position.set(x, startActive ? 5.5 : 0, z);
    this.worldGroup.add(mesh);
    const crateItem: ActiveCrate = {
      def,
      mesh,
      broken: false,
      tntActive: false,
      tntTimer: TNT_FUSE_SECONDS,
      tntTickAccum: 0,
      bounceAnim: startActive ? 0 : 0.22,
      bounceDuration: 0.22,
      bounceAmp: 0.14,
      breakAnim: 0,
    };
    this.crates.push(crateItem);
    if (startActive && kind === 'tnt') {
      this.activateTntCrate(crateItem);
    }
  }

  private spawnMeteorStrike(x: number, z: number): void {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.45, 10),
      createPs1Material({
        color: 0xff4500,
        emissive: 0xff2200,
        emissiveIntensity: 1.0,
        side: THREE.DoubleSide,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.06, z);
    this.worldGroup.add(ring);

    const meteor = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.65, 0),
      createPs1Material({
        color: 0xff7b00,
        emissive: 0xff3b00,
        emissiveIntensity: 1.1,
      }),
    );
    meteor.position.set(x, 14, z);
    this.worldGroup.add(meteor);

    this.meteors.push({ ring, meteor, x, z, timer: 0.95, y: 14 });
  }

  private updateMeteors(dt: number): void {
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      if (!m) continue;
      m.timer -= dt;
      m.y = Math.max(0, (m.timer / 0.95) * 14);
      m.meteor.position.y = m.y;
      m.meteor.rotation.x += dt * 10;
      m.ring.scale.setScalar(1 + Math.sin(this.totalTime * 24) * 0.15);

      if (m.timer <= 0) {
        this.audio.playExplosion();
        this.addTrauma(0.45);
        this.spawnBurst(m.x, 0.3, m.z, 16, 0xff5400);
        const dist = Math.hypot(this.playerPos.x - m.x, this.playerPos.z - m.z);
        if (dist < 1.8 && this.playerPos.y < 1.6) {
          this.damagePlayer('explosion');
        }
        this.worldGroup.remove(m.ring);
        this.worldGroup.remove(m.meteor);
        this.meteors.splice(i, 1);
      }
    }
  }

  private throwKongBoulder(isHeavy: boolean): void {
    const radius = isHeavy ? 0.95 : 0.56;
    const floorY = isHeavy ? 0.88 : 0.52;
    const mesh = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.DodecahedronGeometry(radius, 0),
      createPs1Material({
        color: isHeavy ? 0x5c5349 : 0x56504c,
        emissive: 0x000000,
        emissiveIntensity: 0,
        roughness: 0.92,
      }),
    );
    core.castShadow = true;
    mesh.add(core);
    if (isHeavy) {
      const mineralMat = createPs1Material({ color: 0x9e8b6b, roughness: 0.78 });
      for (let mv = 0; mv < 4; mv++) {
        const va = (mv / 4) * Math.PI * 2;
        const facet = new THREE.Mesh(new THREE.TetrahedronGeometry(0.42, 0), mineralMat);
        facet.position.set(Math.cos(va) * 0.64, (mv % 2 === 0 ? 1 : -1) * 0.24, Math.sin(va) * 0.64);
        mesh.add(facet);
      }
    }

    const sx = this.bossPos.x;
    const sy = this.bossPos.y + 3.25;
    const sz = this.bossPos.z + 0.55;
    mesh.position.set(sx, sy, sz);
    this.worldGroup.add(mesh);

    const tx = THREE.MathUtils.clamp(this.playerPos.x + (Math.random() - 0.5) * 1.4, -6.2, 6.2);
    const tz = THREE.MathUtils.clamp(this.playerPos.z, 2.2, 5.2);
    const gravity = -22;
    // Higher upward flight time so boulders soar well above the z=-1.3 minecarts!
    const flightTime = isHeavy ? 1.65 : Math.max(1.26, 1.44 - this.bossPhaseNum * 0.04);
    const vel = computeParabolicThrowVelocity(sx, sy, sz, tx, floorY, tz, flightTime, gravity);

    this.projectiles.push({
      mesh,
      x: sx,
      y: sy,
      z: sz,
      vx: vel.vx,
      vy: vel.vy,
      vz: vel.vz,
      radius,
      deflectable: isHeavy,
      deflected: false,
      gravity,
      isBoulder: true,
      isHeavyBoulder: isHeavy,
      landed: false,
      floorY,
      life: 6.0,
    });
  }

  private fireBrioVial(colorKind: 'green' | 'pink', tx: number, tz: number): void {
    const isGreen = colorKind === 'green';
    const mesh = new THREE.Group();
    const bulb = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.42, 0),
      createPs1Material({
        color: isGreen ? 0x39ff14 : 0xff2eb8,
        emissive: isGreen ? 0x1ac700 : 0xcc007a,
        emissiveIntensity: 1.05,
        roughness: 0.25,
      }),
    );
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 0.36, 5),
      createPs1Material({ color: 0xc2f2ff, roughness: 0.3 }),
    );
    neck.position.y = 0.44;
    mesh.add(bulb, neck);

    const sx = this.bossPos.x + (isGreen ? -0.45 : 0.45);
    const sy = this.bossPos.y + 1.85;
    const sz = this.bossPos.z + 0.45;
    mesh.position.set(sx, sy, sz);
    this.worldGroup.add(mesh);

    const gravity = -20;
    const flightTime = isGreen ? 0.92 : 0.82;
    const vel = computeParabolicThrowVelocity(sx, sy, sz, tx, 0.35, tz, flightTime, gravity);

    this.projectiles.push({
      mesh,
      x: sx,
      y: sy,
      z: sz,
      vx: vel.vx,
      vy: vel.vy,
      vz: vel.vz,
      radius: 0.46,
      deflectable: false,
      deflected: false,
      isGreenVial: isGreen,
      isPinkBomb: !isGreen,
      gravity,
      life: 8.5,
    });
  }

  private spawnStormyPinkFlask(e: ActiveEnemy): void {
    const mesh = new THREE.Group();
    const bulb = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.32, 0),
      createPs1Material({
        color: 0xff3ec9,
        emissive: 0xd90098,
        emissiveIntensity: 1.05,
        roughness: 0.25,
      }),
    );
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, 0.30, 5),
      createPs1Material({ color: 0xd8f4ff, roughness: 0.25 }),
    );
    neck.position.y = 0.34;
    mesh.add(bulb, neck);

    const sx = e.x - 0.55;
    const sy = e.y + 1.55;
    const sz = e.z;
    mesh.position.set(sx, sy, sz);
    this.worldGroup.add(mesh);

    const tx = THREE.MathUtils.clamp(this.playerPos.x, e.x - (e.def.throwRange ?? 7.5), e.x - 2.2);
    const ty = e.y + 0.15;
    const gravity = -22;
    const vel = computeParabolicThrowVelocity(sx, sy, sz, tx, ty, 0, 0.85, gravity);

    this.projectiles.push({
      mesh,
      x: sx,
      y: sy,
      z: sz,
      vx: vel.vx,
      vy: vel.vy,
      vz: 0,
      radius: 0.38,
      deflectable: false,
      deflected: false,
      isStormyFlask: true,
      floorY: e.y + 0.08,
      gravity,
      life: 3.6,
    });
  }

  private spawnBrioStoneBlock(x: number, z: number): void {
    const w = 2.1;
    const h = 1.15;
    const d = 2.1;
    const mat = createPs1Material({ map: this.textures.stone, color: 0x8a796e, roughness: 0.88 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.set(x, 12.5, z);
    this.worldGroup.add(mesh);

    const shadowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.35, 10),
      createPs1Material({
        color: 0x1e1410,
        emissive: 0x3b180a,
        emissiveIntensity: 0.5,
        side: THREE.DoubleSide,
      }),
    );
    shadowRing.rotation.x = -Math.PI / 2;
    shadowRing.position.set(x, 0.04, z);
    this.worldGroup.add(shadowRing);

    this.brioBlocks.push({
      mesh,
      shadowRing,
      x,
      y: 12.5,
      z,
      w,
      h,
      d,
      dropTimer: 0.72,
      landed: false,
      life: 6.5,
    });
  }

  private updateBrioStoneBlocks(dt: number): void {
    for (let i = this.brioBlocks.length - 1; i >= 0; i--) {
      const b = this.brioBlocks[i];
      if (!b) continue;
      if (!b.landed) {
        b.dropTimer -= dt;
        const u = THREE.MathUtils.clamp(1 - Math.max(0, b.dropTimer) / 0.72, 0, 1);
        b.y = THREE.MathUtils.lerp(12.5, 0, u * u);
        b.mesh.position.set(b.x, b.y + b.h / 2, b.z);
        b.shadowRing.scale.setScalar(0.85 + Math.sin(this.totalTime * 24) * 0.14);

        if (b.dropTimer <= 0) {
          b.landed = true;
          b.y = 0;
          b.mesh.position.set(b.x, b.h / 2, b.z);
          b.shadowRing.visible = false;
          this.audio.playCrusherSlam();
          this.addTrauma(0.38);
          this.spawnBurst(b.x, 0.3, b.z, 12, 0x8a796e);
          // Squash if standing directly under the falling stone block!
          if (
            Math.abs(this.playerPos.x - b.x) < b.w / 2 + 0.35 &&
            Math.abs(this.playerPos.z - b.z) < b.d / 2 + 0.35 &&
            this.playerPos.y < 1.8
          ) {
            this.damagePlayer('squash');
          } else if (
            Math.abs(this.playerPos.x - b.x) < b.w / 2 + 0.35 &&
            Math.abs(this.playerPos.z - b.z) < b.d / 2 + 0.35
          ) {
            this.playerPos.y = Math.max(this.playerPos.y, b.h);
          }
        }
      } else {
        b.life -= dt;
        if (b.life < 1.2) {
          b.mesh.visible = Math.floor(this.totalTime * 14) % 2 === 0;
        }
        if (b.life <= 0) {
          this.spawnBurst(b.x, b.h / 2, b.z, 8, 0x7a6a5e);
          this.worldGroup.remove(b.mesh);
          this.worldGroup.remove(b.shadowRing);
          this.brioBlocks.splice(i, 1);
        }
      }
    }
  }

  private fireBossProjectile(
    deflectable: boolean,
    customSpeed?: number,
    isSlime = false,
    radius = 0.52,
  ): void {
    const mat = createPs1Material({
      color: deflectable ? 0x38ff5a : isSlime ? 0xb538ff : 0xff2a2a,
      emissive: deflectable ? 0x11cc33 : isSlime ? 0x6b0da6 : 0xcc1100,
      emissiveIntensity: 1.0,
      roughness: 0.25,
    });
    const isBoulder = this.bossKind === 'kong';
    const geo = isSlime || isBoulder
      ? new THREE.DodecahedronGeometry(radius, 0)
      : new THREE.OctahedronGeometry(radius, 0);
    const mesh = new THREE.Mesh(geo, mat);
    const sx = this.bossPos.x;
    const sy = isSlime ? 0.52 : this.bossKind === 'volt' ? this.bossPos.y + 1.45 : this.bossPos.y + 1.25;
    const sz = this.bossKind === 'volt' ? this.bossPos.z + 0.6 : this.bossPos.z;
    mesh.position.set(sx, sy, sz);
    this.worldGroup.add(mesh);

    const speed = customSpeed ?? (deflectable ? 8.2 : 11.2);
    const vel = compute3dAimVelocity(
      sx,
      sy,
      sz,
      this.playerPos.x,
      isSlime ? 0.52 : this.playerPos.y + 0.95,
      this.playerPos.z,
      speed,
    );

    this.projectiles.push({
      mesh,
      x: sx,
      y: sy,
      z: sz,
      vx: vel.vx,
      vy: isSlime ? 0 : vel.vy,
      vz: vel.vz,
      radius,
      deflectable,
      deflected: false,
      isSlime,
      life: 5.5,
    });
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      if (!pr) continue;
      pr.life -= dt;

      // Gently home deflected bolts/slimes so they reliably strike Brio or Cortex!
      if (pr.deflected && (this.bossKind === 'volt' || this.bossKind === 'brio') && this.bossGroup) {
        const home = compute3dAimVelocity(
          pr.x,
          pr.y,
          pr.z,
          this.bossPos.x,
          this.bossPos.y + 1.45,
          this.bossPos.z,
          28,
        );
        pr.vx = home.vx;
        pr.vy = home.vy;
        pr.vz = home.vz;
      }

      if (pr.gravity && !pr.landed && !pr.deflected) {
        pr.vy += pr.gravity * dt;
      }

      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.z += pr.vz * dt;
      if (pr.isPinstripeBullet && !pr.deflected && doesPinstripeCoverBlock(pr.x, pr.y, pr.z)) {
        this.spawnBurst(pr.x, pr.y, pr.z, 6, 0xffcc33);
        this.worldGroup.remove(pr.mesh);
        this.projectiles.splice(i, 1);
        if (this.projectiles.length === 0) return;
        continue;
      }
      if (pr.isSlime && !pr.deflected) {
        // Animated hopping green slime blob chasing gently across the N-B floor!
        const chase = compute3dAimVelocity(pr.x, 0.52, pr.z, this.playerPos.x, 0.52, this.playerPos.z, 2.35);
        pr.vx = THREE.MathUtils.damp(pr.vx, chase.vx, 2.5, dt);
        pr.vz = THREE.MathUtils.damp(pr.vz, chase.vz, 2.5, dt);
        pr.x = THREE.MathUtils.clamp(pr.x, -4.6, 4.6);
        pr.z = THREE.MathUtils.clamp(pr.z, -4.4, 4.9);
        pr.y = 0.48 + Math.abs(Math.sin(pr.life * 7.5)) * 0.45;
      }

      // Dr. N. Brio thrown vials landing on floor: Green -> turns into Slime Blob; Pink -> detonates!
      if (pr.isGreenVial && !pr.deflected && pr.y <= 0.42) {
        pr.isGreenVial = false;
        pr.isSlime = true;
        pr.deflectable = true;
        pr.gravity = 0;
        pr.y = 0.48;
        pr.radius = 0.62;
        pr.life = 9.0;
        this.worldGroup.remove(pr.mesh);
        const slimeBlob = new THREE.Group();
        const blobBody = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.62, 0),
          createPs1Material({ color: 0x39ff14, emissive: 0x16b800, emissiveIntensity: 0.95, roughness: 0.2 }),
        );
        blobBody.scale.set(1.15, 0.85, 1.15);
        slimeBlob.add(blobBody);
        slimeBlob.position.set(pr.x, pr.y, pr.z);
        this.worldGroup.add(slimeBlob);
        pr.mesh = slimeBlob;
        this.audio.playAcidSplash();
        this.spawnBurst(pr.x, 0.35, pr.z, 10, 0x39ff14);
        continue;
      }

      if ((pr.isPinkBomb || pr.isStormyFlask) && !pr.deflected && pr.y <= (pr.floorY ?? 0.35)) {
        this.audio.playExplosion();
        this.addTrauma(0.28);
        this.spawnBurst(pr.x, pr.y + 0.2, pr.z, 14, 0xff2eb8);
        const blastDist = Math.hypot(this.playerPos.x - pr.x, this.playerPos.z - pr.z);
        const maxBlastR = pr.isStormyFlask ? 1.35 : 1.75;
        const maxPlayerDy = pr.isStormyFlask ? 1.45 : 1.35;
        if (blastDist < maxBlastR && Math.abs(this.playerPos.y - pr.y) < maxPlayerDy) {
          this.damagePlayer(pr.isStormyFlask ? 'acid' : 'explosion');
        }
        this.worldGroup.remove(pr.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }

      // Gravity boulders hitting Crash's stone floor ledge (1-wheeled minecarts do NOT block rocks!)
      if (pr.isBoulder && !pr.deflected && !pr.landed && pr.y <= (pr.floorY ?? 0.52)) {
        if (pr.isHeavyBoulder) {
          pr.landed = true;
          pr.y = pr.floorY ?? 0.88;
          pr.vx = 0;
          pr.vy = 0;
          pr.vz = 0;
          pr.life = 4.2;
          this.audio.playCrusherSlam();
          this.addTrauma(0.38);
          this.spawnBurst(pr.x, 0.25, pr.z, 12, 0x7d746d);
        } else {
          this.audio.playCrateSmash();
          this.spawnBurst(pr.x, 0.35, pr.z, 10, 0x6b635c);
          this.worldGroup.remove(pr.mesh);
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      pr.mesh.position.set(pr.x, pr.y, pr.z);
      if (!pr.landed) {
        pr.mesh.rotation.y += dt * 8;
        pr.mesh.rotation.x += dt * 6;
      }

      // Spin deflect (mid-air OR landed heavy boulder for Kong, green slimes/bolts for Brio/Cortex!)
      if (pr.deflectable && !pr.deflected && this.bossGroup) {
        const spin3dSq =
          (this.playerPos.x - pr.x) ** 2 +
          (this.playerPos.y + 0.9 - pr.y) ** 2 +
          (this.playerPos.z - pr.z) ** 2;
        const stompSlime =
          Boolean(pr.isSlime) &&
          this.playerVel.y < -0.3 &&
          this.playerPos.y >= pr.y - 0.25 &&
          Math.hypot(this.playerPos.x - pr.x, this.playerPos.z - pr.z) < 1.55;

        const maxSpinSq = pr.isHeavyBoulder ? 2.85 * 2.85 : 2.65 * 2.65;
        if ((this.spinTimer > 0 && spin3dSq < maxSpinSq) || stompSlime) {
          pr.deflected = true;
          pr.landed = false;
          pr.gravity = 0;
          if (stompSlime) {
            this.playerVel.y = JUMP_VELOCITY * 0.78;
          }
          const targetY = this.bossKind === 'volt' ? this.bossPos.y + 1.45 : this.bossPos.y + 1.5;
          const deflectVel = compute3dAimVelocity(
            pr.x,
            pr.y,
            pr.z,
            this.bossPos.x,
            targetY,
            this.bossPos.z,
            pr.isSlime ? 28 : 24,
          );
          pr.vx = deflectVel.vx;
          pr.vy = deflectVel.vy;
          pr.vz = deflectVel.vz;
          this.audio.playBossHit();
          this.spawnBurst(pr.x, pr.y, pr.z, 12, pr.isBoulder ? 0xffe066 : 0x38ff5a);
          this.hitstopTimer = 0.04;
          continue;
        }
      }

      if (pr.deflected && this.bossGroup) {
        const targetY = this.bossKind === 'volt' ? this.bossPos.y + 1.45 : this.bossPos.y + 1.5;
        const bDistSq =
          (this.bossPos.x - pr.x) ** 2 +
          (targetY - pr.y) ** 2 +
          (this.bossPos.z - pr.z) ** 2;
        if (bDistSq < 2.35 * 2.35) {
          this.worldGroup.remove(pr.mesh);
          this.projectiles.splice(i, 1);
          this.damageBoss();
          if (this.bossPhase === 'ko' || this.bossPhase === 'mutating' || this.projectiles.length === 0) {
            return;
          }
          continue;
        }
      } else if (!pr.landed) {
        const hitR = pr.radius + 0.52;
        const pDistSq =
          (this.playerPos.x - pr.x) ** 2 +
          (this.playerPos.y + 0.85 - pr.y) ** 2 +
          (this.playerPos.z - pr.z) ** 2;
        if (pDistSq < hitR * hitR) {
          const projDeathStyle: DeathStyle = pr.isPinstripeBullet
            ? 'spinFaint'
            : pr.isGreenVial || pr.isSlime
              ? 'acid'
              : pr.isPinkBomb
                ? 'explosion'
                : this.bossKind === 'volt'
                  ? 'electrocution'
                  : 'squash';
          this.worldGroup.remove(pr.mesh);
          this.projectiles.splice(i, 1);
          this.damagePlayer(projDeathStyle);
          if (this.playerDeadTimer > 0 || this.projectiles.length === 0) {
            return;
          }
          continue;
        }
      }

      if (pr.life <= 0) {
        this.worldGroup.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private damageBoss(): void {
    if (this.bossPhase === 'ko' || this.bossPhase === 'mutating' || this.bossHitFlash > 0) return;
    this.bossHp = Math.max(0, this.bossHp - 1);
    this.bossPhaseNum = computeBossPhase(this.bossHp, this.bossMaxHp);
    this.bossHitFlash = 0.5;
    this.audio.playBossHit();
    this.addTrauma(0.65);
    this.hitstopTimer = 0.065;
    this.spawnBurst(this.bossPos.x, this.bossPos.y + 1.2, this.bossPos.z, 20, 0xffe066);

    if (this.bossHp <= 0) {
      this.bossPhase = 'ko';
      this.bossKoTotal =
        this.bossKind === 'brio'
          ? 4.6
          : this.bossKind === 'pinstripe' || this.bossKind === 'volt'
            ? 4.4
            : this.bossKind === 'madcap'
              ? 4.2
              : this.bossKind === 'kong'
                ? 3.7
                : 3.6;
      this.bossKoTimer = this.bossKoTotal;
      this.bossKoBeat = 0;
      this.bossKoBurstAccum = 0;
      this.brioWindowBroken = false;
      for (const pr of this.projectiles) {
        this.worldGroup.remove(pr.mesh);
      }
      this.projectiles = [];
      for (const m of this.meteors) {
        this.worldGroup.remove(m.ring);
        this.worldGroup.remove(m.meteor);
      }
      this.meteors = [];
      for (const b of this.brioBlocks) {
        this.worldGroup.remove(b.mesh);
        this.worldGroup.remove(b.shadowRing);
      }
      this.brioBlocks = [];
      this.bossDialogue = 'NOOO!! Defeated by Crash Bandicoot!';
      this.bossDialogueTimer = 4.2;
      if (this.bossTelegraphRing) this.bossTelegraphRing.visible = false;
      if (this.bossShockwaveMesh) this.bossShockwaveMesh.visible = false;
      if (this.bossShadow) this.bossShadow.visible = false;
      this.audio.playExplosion();
      this.addTrauma(0.95);
      this.clearInputs();
    } else if (
      this.bossKind === 'brio' &&
      shouldBrioMutate(this.bossHp, this.bossMaxHp, this.brioMutated)
    ) {
      this.brioMutated = true;
      for (const pr of this.projectiles) {
        this.worldGroup.remove(pr.mesh);
      }
      this.projectiles = [];
      this.bossPhase = 'mutating';
      this.bossTimer = 2.8;
      this.bossSubStep = 0;
      this.bossDialogue = 'NO! Time for my MUTAGEN SERUM!';
      this.bossDialogueTimer = 2.8;
      this.audio.playBrioDrink();
    } else {
      this.bossPhase = 'hurt';
      this.bossTimer = 0.65;
      this.bossDialogue =
        this.bossKind === 'pongo'
          ? `PHASE ${this.bossPhaseNum}! Papu Papu speeds up his sweeps!`
          : this.bossKind === 'madcap'
            ? `PHASE ${this.bossPhaseNum}! Hop on TNT crates beside Ripper Roo!`
            : this.bossKind === 'kong'
              ? `PHASE ${this.bossPhaseNum}! Dodge 4 rocks & TNT — spin the HEAVY boulder back!`
              : this.bossKind === 'brio'
                ? this.brioMutated
                  ? `HULK BRIO (${this.bossHp} HP)! Climb fallen stone blocks & head-stomp him!`
                  : `BRIO (${this.bossHp} HP)! Dodge pink vials & stomp GREEN slimes!`
                : this.bossKind === 'pinstripe'
                  ? `PINSTRIPE (${this.bossHp} HP)! Take cover behind desk & chairs until his gun jams!`
                  : `FINAL PHASE ${this.bossPhaseNum}! Spin green plasma bolts back at Cortex!`;
      this.bossDialogueTimer = 2.6;
    }
    this.emitHud();
  }

  private damagePlayer(deathStyle: DeathStyle = 'angel', killerEnemy?: ActiveEnemy): void {
    if (shouldIgnorePlayerHarm(this.godMode)) return;
    if (this.invulnTimer > 0 || this.playerDeadTimer > 0 || this.levelClearTimer > 0) return;

    if (this.stage.bonus) {
      this.returnFromBonusRound('hazard');
      return;
    }

    if (this.maskLevel > 0) {
      const outcome = computeDamageOutcome(this.maskLevel, this.livesCount);
      this.maskLevel = outcome.newMaskLevel;
      this.invulnTimer = 1.65;
      this.playerHitFlash = 0.35;
      this.audio.playMaskBreak();
      this.addTrauma(0.55);
      this.rumble(0.65, 0.55, 190);
      this.hitstopTimer = 0.055;
      this.spawnBurst(this.playerPos.x, this.playerPos.y + 0.8, this.playerPos.z, 14, 0xff3b30);
      this.emitHud();
      return;
    }

    this.startPlayerDeath(deathStyle, killerEnemy);
  }

  private buildVictoryChamber(gemEarned: boolean): void {
    this.clearWorld();
    this.trauma = 0;
    this.hitstopTimer = 0;
    this.scene.background = new THREE.Color(0x16140f);
    this.scene.fog = new THREE.Fog(0x16140f, 16, 42);
    this.hemiLight.intensity = 1.15;
    this.hemiLight.color.setHex(0xffd6a0);
    this.hemiLight.groundColor.setHex(0x2a1d12);
    this.keyLight.intensity = 1.65;
    this.keyLight.color.setHex(0xffddaa);
    this.keyLight.position.set(3, 8, 7);

    const room = createVictoryChamberWorld(this.textures, gemEarned);
    this.worldGroup.add(room);
    this.victoryRoom = room;

    // Stand REAL 3D Crash Bandicoot cheering atop the Right Pedestal!
    this.playerPos.set(1.75, 0.92, 1.20);
    this.playerYaw = -0.22;
    this.heroRig.root.position.copy(this.playerPos);
    this.heroRig.root.rotation.y = this.playerYaw;
    this.resetDeathVisuals();
    setBandicootExpression(this.heroRig, 'grin');
    this.maskCompanion.visible = false;

    this.heroShadow.position.set(1.75, 0.925, 1.20);
    this.heroShadow.visible = true;

    this.camera.up.set(0, 1, 0);
    this.camera.rotation.set(0, 0, 0);
    this.camera.position.set(0, 2.55, 6.75);
    this.camera.lookAt(0, 1.60, -0.35);
    this.keyLight.target.position.set(0, 1.60, 0);
  }

  private updateVictoryChamber(dt: number): void {
    if (!this.victoryRoom) return;

    this.trauma = 0;
    this.camera.up.set(0, 1, 0);
    this.camera.rotation.set(0, 0, 0);
    this.camera.position.set(0, 2.55, 6.75);
    this.camera.lookAt(0, 1.60, -0.35);

    // Spin 3D Clear Gem over Left Pedestal
    const gem = this.victoryRoom.getObjectByName('victoryGem');
    if (gem) {
      gem.rotation.y += dt * 1.9;
      gem.position.y = 1.48 + Math.sin(this.totalTime * 2.8) * 0.14;
    }

    // Flicker both stone wall torches
    this.victoryRoom.traverse((obj) => {
      if (obj.name === 'victoryTorch') {
        const s = 0.85 + Math.sin(this.totalTime * 19 + obj.position.x * 5) * 0.22;
        obj.scale.set(1, s, 1);
      }
    });

    this.victoryBurstAccum += dt;
    if (this.victoryBurstAccum >= 0.35) {
      this.victoryBurstAccum = 0;
      const cols = [0xffdf1a, 0x38e4ae, 0xff881a];
      this.spawnBurst(
        (Math.random() - 0.5) * 4.5,
        2.6,
        -0.5 + Math.random() * 2,
        6,
        cols[Math.floor(Math.random() * cols.length)],
      );
    }

    // Crash cheerfully bounces & throws arms up on Right Pedestal!
    const hop = Math.abs(Math.sin(this.totalTime * 6.5)) * 0.22;
    this.heroRig.root.position.set(1.75, 0.92 + hop, 1.20);
    this.heroRig.bodyGroup.rotation.y = Math.sin(this.totalTime * 3.8) * 0.22;
    this.heroRig.leftArm.rotation.set(0, 0, -2.4 + Math.sin(this.totalTime * 10) * 0.2);
    this.heroRig.rightArm.rotation.set(0, 0, 2.4 - Math.sin(this.totalTime * 10) * 0.2);
    this.heroRig.leftLeg.rotation.x = Math.sin(this.totalTime * 6.5) * 0.25;
    this.heroRig.rightLeg.rotation.x = -Math.sin(this.totalTime * 6.5) * 0.25;
  }

  private checkPortalGoal(): void {
    if (this.stage.kind !== 'platformer' || !this.goalPortal || this.levelClearTimer > 0) return;
    const beam = this.goalPortal.getObjectByName('beam');
    const crystal = this.goalPortal.getObjectByName('crystal');
    if (beam) beam.rotation.y += 0.04;
    if (crystal) {
      crystal.rotation.y += 0.05;
      crystal.position.y = 2.1 + Math.sin(this.totalTime * 3.5) * 0.22;
    }

    const dx = this.playerPos.x - this.goalPortal.position.x;
    const dz = this.playerPos.z - this.goalPortal.position.z;
    if (dx * dx + dz * dz < 2.2 * 2.2 && Math.abs(this.playerPos.y - this.goalPortal.position.y) < 2.5) {
      if (this.stage.bonus) {
        this.returnFromBonusRound('warp');
        return;
      }
      this.levelClearTimer = 1.65;
      this.victoryBurstAccum = 0.3;
      this.clearInputs();
      this.audio.setMusicActive(false);
      this.audio.playVictory();
    }
  }

  public previewVictoryChamber(gemEarned = true): void {
    this.cratesBroken = gemEarned ? this.cratesTotal : Math.max(0, this.cratesTotal - 1);
    this.completeStage(true);
  }

  public previewGameOver(): void {
    this.livesCount = 0;
    this.blackoutPhase = 'fadeIn';
    this.blackoutTimer = 0;
    this.blackoutSwapped = true;
    this.blackoutOpacity = 1;
    this.completeStage(false);
  }

  private completeStage(won: boolean): void {
    this.victory = won;
    this.gemEarned = won && didEarnClearGem(this.cratesBroken, this.cratesTotal, this.stage.kind);
    this.timeTrialCompleted = won && this.timeTrialActive;
    const clockForRelic = this.timeTrialActive ? this.timeTrialClockSeconds : this.elapsedSeconds;
    this.relicEarned = this.timeTrialCompleted ? computeRelicTier(this.stage.id, clockForRelic) : 'none';
    this.screen = 'gameover';
    document.body.dataset.state = 'gameover';
    this.clearInputs();
    this.audio.setMusicActive(false);
    if (won) {
      if (this.stage.kind === 'boss') {
        this.audio.playVictory();
      }
      if (this.gemEarned) {
        this.audio.playGemCollect();
      }
      this.buildVictoryChamber(this.gemEarned);
    }
    this.emitHud();
  }

  private updateCamera(dt: number): void {
    if (this.playerDeadTimer > 0) {
      const elapsed = Math.max(0, this.deathTotalDuration - this.playerDeadTimer);
      if (this.deathStyle === 'cameraSplat') {
        this.camPos.copy(this.deathStartCamPos);
        this.camLook.copy(this.deathStartCamLook);
      } else if (this.deathStyle === 'pit') {
        const desiredX = this.pitStartPos.x + 0.8;
        const desiredY = Math.max(0.5, this.pitStartPos.y) + 3.4;
        const desiredZ = this.pitStartPos.z + 6.4;
        this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 6, dt);
        this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 6, dt);
        this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 6, dt);
        _vec3.set(this.pitStartPos.x, Math.max(-0.5, this.pitStartPos.y) + 1.1, this.pitStartPos.z);
        this.camLook.lerp(_vec3, 1 - Math.exp(-8 * dt));
      } else if (this.deathStyle === 'sliced') {
        const desiredX = this.pitStartPos.x + 1.4;
        const desiredY = Math.max(0.2, this.pitStartPos.y) + 2.45;
        const desiredZ = this.pitStartPos.z + 7.2;
        this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 6, dt);
        this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 6, dt);
        this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 6, dt);
        _vec3.set(
          this.pitStartPos.x + 1.2,
          Math.max(-0.2, this.pitStartPos.y) + 0.85,
          this.pitStartPos.z,
        );
        this.camLook.lerp(_vec3, 1 - Math.exp(-8 * dt));
      } else if (this.deathStyle === 'drowning') {
        const waterY = this.stage.id === 'ch2-level' ? getCreekRiverSurfaceY(this.pitStartPos.z) : this.pitStartPos.y;
        const desiredX = this.pitStartPos.x * 0.72 + 0.6;
        const desiredY = waterY + 5.4;
        const desiredZ = this.pitStartPos.z + 6.4;
        this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 6, dt);
        this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 6, dt);
        this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 6, dt);
        _vec3.set(this.pitStartPos.x, waterY + 0.45, this.pitStartPos.z - 0.6);
        this.camLook.lerp(_vec3, 1 - Math.exp(-8 * dt));
      } else if (this.deathStyle === 'eaten') {
        const desiredX = this.pitStartPos.x + 1.5;
        const desiredY = Math.max(-0.5, this.pitStartPos.y) + 2.75;
        const desiredZ = this.pitStartPos.z + 6.8;
        this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 6, dt);
        this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 6, dt);
        this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 6, dt);
        _vec3.set(
          this.pitStartPos.x,
          Math.max(-0.5, this.pitStartPos.y) + 1.05,
          this.pitStartPos.z + 0.55,
        );
        this.camLook.lerp(_vec3, 1 - Math.exp(-8 * dt));
      } else if (this.deathStyle === 'spinFaint') {
        const desiredX = this.pitStartPos.x + 1.1;
        const desiredY = Math.max(0.2, this.pitStartPos.y) + 2.95;
        const desiredZ = this.pitStartPos.z + 5.8;
        this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 6, dt);
        this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 6, dt);
        this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 6, dt);
        _vec3.set(
          this.pitStartPos.x,
          Math.max(-0.2, this.pitStartPos.y) + 0.55,
          this.pitStartPos.z - 0.65,
        );
        this.camLook.lerp(_vec3, 1 - Math.exp(-8 * dt));
      } else {
        const ascend = this.deathStyle === 'angel' ? this.heroRig.bodyGroup.position.y : 0;
        const desiredX = this.pitStartPos.x + 0.9;
        const desiredY = Math.max(0.2, this.pitStartPos.y) + 2.35 + ascend * 0.45;
        const desiredZ = this.pitStartPos.z + 5.2;
        this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 6, dt);
        this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 6, dt);
        this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 6, dt);
        _vec3.set(
          this.pitStartPos.x,
          Math.max(-0.2, this.pitStartPos.y) + 1.05 + ascend * 0.72,
          this.pitStartPos.z,
        );
        this.camLook.lerp(_vec3, 1 - Math.exp(-8 * dt));
      }

      const shake = computeTraumaShake(this.trauma, this.totalTime);
      this.camera.position.set(
        this.camPos.x + shake.offsetX,
        this.camPos.y + shake.offsetY,
        this.camPos.z,
      );
      this.camera.lookAt(this.camLook);
      this.camera.rotation.z += shake.roll;

      if (this.deathStyle === 'cameraSplat') {
        const forward = _vec3.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
        const up = _vec3B.set(0, 1, 0).applyQuaternion(this.camera.quaternion);
        const slideU = elapsed > 1.95 ? THREE.MathUtils.clamp((elapsed - 1.95) / 1.75, 0, 1) : 0;
        const slideY = -1.18 - slideU * 2.15;
        const lensDist = 3.25;
        const splatX = this.camera.position.x + forward.x * lensDist + up.x * slideY;
        const splatY = this.camera.position.y + forward.y * lensDist + up.y * slideY;
        const splatZ = this.camera.position.z + forward.z * lensDist + up.z * slideY;
        if (elapsed < 0.65) {
          const flyU = elapsed / 0.65;
          this.heroRig.root.position.set(
            THREE.MathUtils.lerp(this.pitStartPos.x, splatX, flyU),
            THREE.MathUtils.lerp(this.pitStartPos.y, splatY, flyU),
            THREE.MathUtils.lerp(this.pitStartPos.z, splatZ, flyU),
          );
          this.heroRig.root.rotation.y = 0;
        } else {
          this.heroRig.root.position.set(
            splatX + Math.sin(elapsed * 18) * 0.025 * slideU,
            splatY,
            splatZ,
          );
          this.heroRig.root.quaternion.copy(this.camera.quaternion);
        }
      }

      this.keyLight.position.set(
        this.pitStartPos.x + 12,
        this.pitStartPos.y + 22,
        this.pitStartPos.z + 12,
      );
      this.keyLight.target.position.copy(this.pitStartPos);
      return;
    }

    if (this.levelClearTimer > 0) {
      const desiredX = this.playerPos.x + 1.6;
      const desiredY = this.playerPos.y + 2.2;
      const desiredZ = this.playerPos.z + 5.2;
      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 6, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 6, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 6, dt);
      _vec3.set(this.playerPos.x, this.playerPos.y + 1.3, this.playerPos.z);
      this.camLook.lerp(_vec3, 1 - Math.exp(-8 * dt));
    } else if (this.stage.kind === 'boss' && this.bossKoTimer > 0) {
      // Dramatic cinematic close-up on dying Boss!
      const isBrioKo = this.bossKind === 'brio';
      const isPinstripeKo = this.bossKind === 'pinstripe';
      const isRooKo = this.bossKind === 'madcap';
      const desiredX = isBrioKo || isPinstripeKo ? 1.8 : isRooKo ? this.bossPos.x * 0.4 + 2.4 : this.bossPos.x * 0.65 + 2.8;
      const desiredY = isBrioKo || isPinstripeKo
        ? 3.0
        : isRooKo
          ? Math.max(2.6, this.bossPos.y * 0.25 + 4.0)
          : Math.max(2.2, this.bossPos.y + 2.8);
      const desiredZ = isBrioKo ? 2.4 : isPinstripeKo ? 3.2 : isRooKo ? -1.4 : this.bossPos.z + 8.6;
      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 5, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 5, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 5, dt);
      if (isBrioKo) {
        _vec3.set(0, 2.8, -7.8);
      } else if (isPinstripeKo) {
        _vec3.set(0, 2.4, -7.2);
      } else if (isRooKo) {
        _vec3.set(this.bossPos.x * 0.7, Math.max(-11, this.bossPos.y - 0.5), -9.6);
      } else {
        _vec3.set(this.bossPos.x, Math.max(0.8, this.bossPos.y + 1.3), this.bossPos.z);
      }
      this.camLook.lerp(_vec3, 1 - Math.exp(-7 * dt));
    } else if (this.stage.kind === 'boss' && this.bossPhase === 'intro') {
      // Boss Opening Cutscene sweep showing the boss in their custom arena!
      const isKong = this.bossKind === 'kong';
      const isBrioIntro = this.bossKind === 'brio';
      const isPinstripeIntro = this.bossKind === 'pinstripe';
      const panX = Math.sin((2.4 - Math.max(0, this.bossTimer)) * 1.4) * (isKong ? 1.4 : isBrioIntro || isPinstripeIntro ? 0.9 : 2.2);
      const desiredX = this.bossPos.x + panX;
      const desiredY = isKong ? 3.4 : isBrioIntro ? 4.2 : isPinstripeIntro ? 3.9 : this.bossPos.y + 4.4;
      const desiredZ = isKong ? 6.4 : isBrioIntro ? 9.8 : isPinstripeIntro ? 8.2 : this.bossPos.z + 10.6;
      this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 4.5, dt);
      this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 4.5, dt);
      this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 4.5, dt);
      _vec3.set(
        isBrioIntro || isPinstripeIntro ? 0 : this.bossPos.x,
        isKong ? 1.55 : isBrioIntro ? 1.75 : isPinstripeIntro ? 1.85 : this.bossPos.y + 1.8,
        isKong ? -2.5 : isBrioIntro || isPinstripeIntro ? -2.2 : this.bossPos.z - 1.2,
      );
      this.camLook.lerp(_vec3, 1 - Math.exp(-5 * dt));
    } else if (this.stage.kind === 'boss') {
      if (this.bossKind === 'kong') {
        const desiredX = this.playerPos.x * 0.30;
        const desiredY = this.playerPos.y + 3.35;
        const desiredZ = 9.2;
        this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 6, dt);
        this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 6, dt);
        this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 6, dt);
        _vec3.set(this.playerPos.x * 0.25, 1.4, -1.6);
        this.camLook.lerp(_vec3, 1 - Math.exp(-8 * dt));
      } else if (this.bossKind === 'pongo') {
        const desiredX = this.playerPos.x * 0.4;
        const desiredY = this.playerPos.y + 3.05;
        const desiredZ = THREE.MathUtils.clamp(this.playerPos.z + 4.8, 6.2, 8.6);
        this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 6, dt);
        this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 6, dt);
        this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 6, dt);
        _vec3.set(this.playerPos.x * 0.35, 1.05, -1.2);
        this.camLook.lerp(_vec3, 1 - Math.exp(-8 * dt));
      } else if (this.bossKind === 'brio') {
        const desiredX = this.playerPos.x * 0.32;
        const desiredY = this.playerPos.y + 4.35;
        const desiredZ = THREE.MathUtils.clamp(this.playerPos.z + 5.6, 8.2, 10.2);
        this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 6, dt);
        this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 6, dt);
        this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 6, dt);
        _vec3.set(this.playerPos.x * 0.25, 1.7, -2.5);
        this.camLook.lerp(_vec3, 1 - Math.exp(-8 * dt));
      } else if (this.bossKind === 'pinstripe') {
        const desiredX = this.playerPos.x * 0.34;
        const desiredY = this.playerPos.y + 4.05;
        const desiredZ = THREE.MathUtils.clamp(this.playerPos.z + 5.2, 6.6, 8.6);
        this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 6, dt);
        this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 6, dt);
        this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 6, dt);
        _vec3.set(this.playerPos.x * 0.25, 1.55, -2.6);
        this.camLook.lerp(_vec3, 1 - Math.exp(-8 * dt));
      } else {
        const desiredX = this.playerPos.x * 0.45;
        const desiredY = this.playerPos.y + 5.8;
        const desiredZ = Math.max(8.2, this.playerPos.z + 9.4);
        this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 6, dt);
        this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 6, dt);
        this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 6, dt);

        _vec3.set(this.playerPos.x * 0.4, 1.55, -2.4);
        this.camLook.lerp(_vec3, 1 - Math.exp(-8 * dt));
      }
    } else {
      const camZone = resolveActiveCameraZone(
        this.playerPos.x,
        this.playerPos.z,
        this.stage.cameraZones,
      );
      if (camZone?.mode === 'side2d') {
        const dir = camZone.dir2d ?? 1;
        const cz = camZone.corridorZ ?? this.playerPos.z;
        const isStormy = this.stage.id === 'stormy-ascent';
        const desiredX = this.playerPos.x + dir * (isStormy ? 2.4 : 2.2);
        const desiredY = Math.max(-0.5, this.playerPos.y) + (isStormy ? 2.35 : 2.2);
        const desiredZ = cz + (isStormy ? 13.6 : 11.4);

        this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 8, dt);
        this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 7, dt);
        this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 8, dt);

        _vec3.set(
          this.playerPos.x + dir * 2.0,
          Math.max(-0.5, this.playerPos.y) + 1.35,
          cz,
        );
        this.camLook.lerp(_vec3, 1 - Math.exp(-10 * dt));
      } else if (camZone?.mode === 'topDown') {
        const onRideFloor = this.grounded && this.standingPlatform?.def.kind === 'rideFloor';
        const desiredX = this.playerPos.x * 0.45;
        const desiredY = Math.max(-0.5, this.playerPos.y) + (onRideFloor ? 8.2 : 7.4);
        const desiredZ = this.playerPos.z + (onRideFloor ? 6.4 : 5.2);

        this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 8, dt);
        this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 7, dt);
        this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 9, dt);

        _vec3.set(
          this.playerPos.x * 0.55,
          Math.max(-0.5, this.playerPos.y) + (onRideFloor ? 0.35 : 0.2),
          this.playerPos.z - (onRideFloor ? 3.6 : 1.8),
        );
        this.camLook.lerp(_vec3, 1 - Math.exp(-10 * dt));
      } else {
        const desiredX = this.playerPos.x;
        const desiredY = Math.max(-0.5, this.playerPos.y) + 4.15;
        const desiredZ = this.playerPos.z + 4.85;

        this.camPos.x = THREE.MathUtils.damp(this.camPos.x, desiredX, 8, dt);
        this.camPos.y = THREE.MathUtils.damp(this.camPos.y, desiredY, 7, dt);
        this.camPos.z = THREE.MathUtils.damp(this.camPos.z, desiredZ, 9, dt);

        _vec3.set(
          this.playerPos.x,
          Math.max(-0.5, this.playerPos.y) + 0.65,
          this.playerPos.z - 3.35,
        );
        this.camLook.lerp(_vec3, 1 - Math.exp(-10 * dt));
      }
    }

    const shake = computeTraumaShake(this.trauma, this.totalTime);
    this.camera.position.set(
      this.camPos.x + shake.offsetX,
      this.camPos.y + shake.offsetY,
      this.camPos.z,
    );
    this.camera.lookAt(this.camLook);
    this.camera.rotation.z += shake.roll;

    this.keyLight.position.set(
      this.playerPos.x + 12,
      this.playerPos.y + 22,
      this.playerPos.z + 12,
    );
    this.keyLight.target.position.copy(this.playerPos);

    // Dynamic 2D camera cutout: temporarily hide foreground walls/props blocking the camera sightline
    if (this.activeHiddenCutouts.size > 0) {
      for (const obj of this.activeHiddenCutouts) {
        if (!obj.userData.sectorCulled) {
          obj.visible = true;
        }
      }
      this.activeHiddenCutouts.clear();
    }
    if (this.stage.kind === 'platformer' && this.cutoutCandidates.length > 0) {
      const activeZone = resolveActiveCameraZone(
        this.playerPos.x,
        this.playerPos.z,
        this.stage.cameraZones,
      );
      if (activeZone?.mode === 'side2d') {
        const camZ = this.camera.position.z;
        const px = this.playerPos.x;
        const py = this.playerPos.y;
        const pz = this.playerPos.z;
        for (let ci = 0; ci < this.cutoutCandidates.length; ci++) {
          const cand = this.cutoutCandidates[ci];
          if (cand.obj.userData.sectorCulled) continue;
          if (computeCameraCutoutHidden(cand.x, cand.z, cand.topY, camZ, px, py, pz)) {
            cand.obj.visible = false;
            this.activeHiddenCutouts.add(cand.obj);
          }
        }
      }
    }
  }

  private updateParticles(dt: number): void {
    let anyChanged = false;
    const poolLimit = Math.min(this.particles.length, this.activeParticleCount);
    for (let i = 0; i < poolLimit; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyChanged = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy -= 18 * dt;
      const s = p.scale * (p.life / p.maxLife);
      _euler.set(p.life * 8, p.life * 10, 0);
      _quat.setFromEuler(_euler);
      _vec3B.set(p.x, p.y, p.z);
      _vec3.set(s, s, s);
      _mat4.compose(_vec3B, _quat, _vec3);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (anyChanged) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) {
        this.particleMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  public emitHud(): void {
    const ttPace = this.timeTrialActive
      ? getLiveRelicPace(this.stage.id, this.timeTrialClockSeconds)
      : { currentPace: 'none' as const, nextTargetSeconds: null };
    const ttStatus: TimeTrialStatus = !this.timeTrialEligible
      ? 'inactive'
      : this.timeTrialCompleted
        ? 'completed'
        : this.timeTrialActive
          ? this.timeTrialFreezeRemaining > 0
            ? 'frozen'
            : 'running'
          : 'ready';
    this.onHudUpdate({
      screen: this.screen,
      stageId: this.stage.id,
      chapter: this.stage.chapter,
      stageTitle: this.stage.title,
      stageKind: this.stage.kind,
      fruits: this.fruitsCount,
      lives: this.livesCount,
      maskLevel: this.maskLevel,
      invulnTimer: this.invulnTimer,
      cratesBroken: this.cratesBroken,
      cratesTotal: this.cratesTotal,
      hiddenFound: this.hiddenFound,
      hiddenTotal: this.hiddenTotal,
      checkpointReached: this.checkpointReached,
      elapsedSeconds: this.timeTrialActive ? this.timeTrialClockSeconds : this.elapsedSeconds,
      progressPct:
        this.stage.kind === 'platformer'
          ? computePathProgressPct(
              this.playerPos.x,
              this.playerPos.z,
              this.stage.spawn.x,
              this.stage.spawn.z,
              this.stage.goalX ?? 0,
              this.stage.goalZ,
            )
          : Math.round(((this.bossMaxHp - this.bossHp) / Math.max(1, this.bossMaxHp)) * 100),
      bossName: this.stage.bossName ?? null,
      bossHp: this.bossHp,
      bossMaxHp: this.bossMaxHp,
      bossPhaseNum: this.bossPhaseNum,
      bossDialogue: this.bossDialogue,
      victory: this.victory,
      gemEarned: this.gemEarned,
      relicEarned: this.relicEarned,
      switchActivated: this.switchActivated,
      cutsceneCaption: this.cutsceneCaption,
      cutsceneSpeaker: this.cutsceneSpeaker,
      bonusTokens: { ...this.bonusTokenCounts },
      inBonusRound: Boolean(this.stage.bonus),
      activeBonusKind: this.stage.bonusKind ?? null,
      bonusFruits: this.bonusFruits,
      bonusLives: this.bonusLives,
      bonusLostActive: this.bonusLostActive,
      bonusDropFruitSeq: this.bonusDropFruitSeq,
      bonusDropCrateSeq: this.bonusDropCrateSeq,
      bonusDropLifeSeq: this.bonusDropLifeSeq,
      godMode: this.godMode,
      superJump: this.superJump,
      turboMode: this.turboMode,
      screenFadeOpacity: this.blackoutOpacity,
      timeTrialEligible: this.timeTrialEligible,
      timeTrialStatus: ttStatus,
      timeTrialClockSeconds: this.timeTrialClockSeconds,
      timeTrialFreezeRemaining: this.timeTrialFreezeRemaining,
      timeTrialTargetTier: ttPace.currentPace,
      timeTrialNextTargetSeconds: ttPace.nextTargetSeconds,
      timeTrialCompleted: this.timeTrialCompleted,
    });
  }

  public dispose(): void {
    this.disposed = true;
    if (this.isTimeoutId) {
      clearTimeout(this.frameId);
    } else {
      cancelAnimationFrame(this.frameId);
    }
    this.unbindEvents();
    for (const m of this.tntCountdownMats) m.dispose();
    for (const m of this.timeCrateMats) m.dispose();
    this.timeCrateRailMat.dispose();
    this.pitSkirtMat.dispose();
    this.pitVoidMat.dispose();
    this.textures.dispose();
    if (this.renderer) {
      const canvas = this.renderer.domElement;
      canvas.removeEventListener('webglcontextlost', this.handleContextLost);
      canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);
      disposeWebGLRenderer(this.renderer);
      if (canvas.parentNode === this.container) {
        this.container.removeChild(canvas);
      }
      this.renderer = null;
    }
  }
}
