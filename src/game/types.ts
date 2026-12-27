export type GameScreenState = 'title' | 'cutscene' | 'playing' | 'paused' | 'gameover';

export type StageId =
  | 'ch1-level'
  | 'ch1-boss'
  | 'ch2-level'
  | 'ch2-boss'
  | 'ch3-level'
  | 'ch3-boss'
  | 'ch4-level'
  | 'ch4-boss'
  | 'toxic-level'
  | 'toxic-boss'
  | 'ch5-level'
  | 'ch5-boss'
  | 'stormy-ascent'
  | 'road-to-nowhere'
  | 'bonus-tawna'
  | 'bonus-brio'
  | 'bonus-cortex';

export type BonusTokenKind = 'tawna' | 'brio' | 'cortex';

export type StageTheme = 'beach' | 'ruins' | 'volcano' | 'machinery' | 'toxic' | 'castle';

export type MusicTheme = StageTheme | 'boss' | 'island';

export type StageKind = 'platformer' | 'boss';

export type RelicTier = 'none' | 'sapphire' | 'gold' | 'platinum';
export type EarnedRelic = Exclude<RelicTier, 'none'>;

export interface StageRelicTargets {
  platinum: number;
  gold: number;
  sapphire: number;
}

export type TouchControlsMode = 'auto' | 'on' | 'off';

export type CrateKind =
  | 'wood'
  | 'wumpa'
  | 'bounce'
  | 'tnt'
  | 'nitro'
  | 'checkpoint'
  | 'life'
  | 'mask'
  | 'hidden'
  | 'iron'
  | 'switch';

export type EnemyKind =
  | 'crab'
  | 'turtle'
  | 'boar'
  | 'urchin'
  | 'idol'
  | 'lizard'
  | 'venusFlytrap'
  | 'piranha'
  | 'magmaBat'
  | 'drone'
  | 'sawmine'
  | 'labThrower'
  | 'toxicRat'
  | 'castleGuard'
  | 'gargoyle'
  | 'condor';

export type HazardKind =
  | 'boulder'
  | 'crusher'
  | 'firebar'
  | 'slimejet'
  | 'acidBarrel'
  | 'lavaGeyser'
  | 'steamJet'
  | 'shockCoil'
  | 'pendulumBlade'
  | 'spikeRoller'
  | 'ceilingSpike';

export type BossKind = 'pongo' | 'madcap' | 'kong' | 'brio' | 'pinstripe' | 'volt';

export type DeathStyle =
  | 'pit'
  | 'explosion'
  | 'angel'
  | 'squash'
  | 'electrocution'
  | 'acid'
  | 'burn'
  | 'cameraSplat'
  | 'sliced'
  | 'drowning'
  | 'eaten'
  | 'spinFaint';

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  kind?: 'solid' | 'moving' | 'crumbling' | 'hollow' | 'ice' | 'bridge' | 'switchBridge';
  moveAxis?: 'x' | 'y' | 'z';
  moveAmp?: number;
  moveSpeed?: number;
  movePhase?: number;
  tint?:
    | 'sand'
    | 'grass'
    | 'stone'
    | 'wood'
    | 'darkWood'
    | 'icePlank'
    | 'brokenPlank'
    | 'obsidian'
    | 'gold'
    | 'steel'
    | 'carpet'
    | 'cushion'
    | 'lilypad'
    | 'cloverpad'
    | 'log'
    | 'redStair';
}

export interface CameraZoneDef {
  id: string;
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  mode: 'chase' | 'side2d' | 'topDown';
  corridorZ?: number;
  corridorZHalfWidth?: number;
  dir2d?: 1 | -1;
}

export interface CrateDef {
  id: string;
  kind: CrateKind;
  x: number;
  y: number;
  z: number;
  hidden?: boolean;
  wumpaCount?: number;
}

export interface EnemyDef {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  z: number;
  patrolAxis?: 'x' | 'z';
  patrolRange?: number;
  speed?: number;
  phase?: number;
  linkedHazardId?: string;
  facingYaw?: number;
  throwPeriod?: number;
  throwRange?: number;
}

export interface HazardDef {
  id: string;
  kind: HazardKind;
  x: number;
  y: number;
  z: number;
  range?: number;
  speed?: number;
  phase?: number;
  length?: number;
  axis?: 'x' | 'y' | 'z';
  dir?: 1 | -1;
}

export interface FruitDef {
  id: string;
  x: number;
  y: number;
  z: number;
}

export interface BonusTokenDef {
  id: string;
  kind: BonusTokenKind;
  x: number;
  y: number;
  z: number;
}

export interface PropDef {
  kind:
    | 'palm'
    | 'totem'
    | 'arch'
    | 'torch'
    | 'rock'
    | 'crystal'
    | 'waterfall'
    | 'cliff'
    | 'acidPipe'
    | 'machineryWall'
    | 'vaultWall'
    | 'toxicLabGuy'
    | 'console'
    | 'mushroom';
  x: number;
  y: number;
  z: number;
  scale?: number;
  rotY?: number;
}

export interface StageDef {
  id: StageId;
  chapter: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  subtitle: string;
  theme: StageTheme;
  kind: StageKind;
  secret?: boolean;
  bonus?: boolean;
  bonusKind?: BonusTokenKind;
  nextStageId: StageId | null;
  spawn: { x: number; y: number; z: number };
  goalX?: number;
  goalZ: number;
  goalY?: number;
  arenaRadius?: number;
  cameraZones?: CameraZoneDef[];
  bossKind?: BossKind;
  bossName?: string;
  bossTaunt?: string;
  bossMaxHp?: number;
  platforms: PlatformDef[];
  crates: CrateDef[];
  enemies: EnemyDef[];
  hazards: HazardDef[];
  fruits: FruitDef[];
  bonusTokens?: BonusTokenDef[];
  props: PropDef[];
}

export interface GameOptions {
  ps1Dither: boolean;
  vertexJitter: boolean;
  crtScanlines: boolean;
  cameraShake: boolean;
  muted: boolean;
  touchControls: TouchControlsMode;
}

export interface HudSnapshot {
  screen: GameScreenState;
  stageId: StageId;
  chapter: 1 | 2 | 3 | 4 | 5 | 6;
  stageTitle: string;
  stageKind: StageKind;
  fruits: number;
  lives: number;
  maskLevel: number;
  invulnTimer: number;
  cratesBroken: number;
  cratesTotal: number;
  hiddenFound: number;
  hiddenTotal: number;
  checkpointReached: boolean;
  elapsedSeconds: number;
  progressPct: number;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossPhaseNum: number;
  bossDialogue: string | null;
  victory: boolean;
  gemEarned: boolean;
  relicEarned: RelicTier;
  switchActivated: boolean;
  cutsceneCaption: string | null;
  cutsceneSpeaker: string | null;
  bonusTokens: Record<BonusTokenKind, number>;
  inBonusRound: boolean;
  activeBonusKind: BonusTokenKind | null;
  godMode: boolean;
  superJump: boolean;
}

export interface StageProgress {
  cleared: boolean;
  gemEarned: boolean;
  bestTime: number | null;
  relic?: EarnedRelic;
}

export type ProgressMap = Partial<Record<StageId, StageProgress>>;
