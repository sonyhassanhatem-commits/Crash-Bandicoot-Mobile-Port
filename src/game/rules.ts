import type {
  BonusTokenKind,
  CameraZoneDef,
  CrateKind,
  DeathStyle,
  EarnedRelic,
  EnemyKind,
  GameOptions,
  HazardKind,
  MusicTheme,
  ProgressMap,
  RelicTier,
  StageDef,
  StageId,
  StageProgress,
  StageRelicTargets,
  TouchControlsMode,
} from './types';
import { isPerfMode, type PerfMode } from './mobileProfile';

export const MAX_SIM_DT = 0.05;
export const GRAVITY = -42;
export const JUMP_VELOCITY = 18.0;
export const BOUNCE_CRATE_VELOCITY = 21.5;
export const IDLE_CUTSCENE_TIMEOUT_SECONDS = 120;
export const COYOTE_TIME_MAX = 0.14;
export const JUMP_BUFFER_MAX = 0.15;
export const SPIN_DURATION = 0.36;
export const SPIN_COOLDOWN = 0.12;
export const SPIN_RADIUS = 1.95;
export const TNT_FUSE_SECONDS = 3.0;
export const TNT_EXPLOSION_RADIUS = 3.8;

export function clampDt(rawDt: number): number {
  if (!Number.isFinite(rawDt) || rawDt <= 0) return 0;
  return Math.min(rawDt, MAX_SIM_DT);
}

export function applyVariableJumpCut(vy: number, jumpReleasedEarly: boolean): number {
  if (jumpReleasedEarly && vy > 0) {
    return vy * 0.45;
  }
  return vy;
}

export interface JumpTimingState {
  coyoteTimer: number;
  jumpBufferTimer: number;
}

export function stepJumpTiming(
  state: JumpTimingState,
  grounded: boolean,
  jumpJustPressed: boolean,
  dt: number,
): { nextState: JumpTimingState; shouldJump: boolean } {
  const coyote = grounded ? COYOTE_TIME_MAX : Math.max(0, state.coyoteTimer - dt);
  const buffer = jumpJustPressed
    ? JUMP_BUFFER_MAX
    : Math.max(0, state.jumpBufferTimer - dt);

  if (coyote > 0 && buffer > 0) {
    return {
      nextState: { coyoteTimer: 0, jumpBufferTimer: 0 },
      shouldJump: true,
    };
  }

  return {
    nextState: { coyoteTimer: coyote, jumpBufferTimer: buffer },
    shouldJump: false,
  };
}

export function computeWumpaCollection(
  currentFruits: number,
  currentLives: number,
  addedFruits: number,
): { fruits: number; lives: number; extraLivesGained: number } {
  const total = currentFruits + addedFruits;
  const extraLivesGained = Math.floor(total / 100);
  return {
    fruits: total % 100,
    lives: Math.min(99, currentLives + extraLivesGained),
    extraLivesGained,
  };
}

export function computeDamageOutcome(
  maskLevel: number,
  lives: number,
): {
  newMaskLevel: number;
  newLives: number;
  respawnAtCheckpoint: boolean;
  gameOver: boolean;
} {
  if (maskLevel >= 2) {
    return {
      newMaskLevel: 1,
      newLives: lives,
      respawnAtCheckpoint: false,
      gameOver: false,
    };
  }
  if (maskLevel === 1) {
    return {
      newMaskLevel: 0,
      newLives: lives,
      respawnAtCheckpoint: false,
      gameOver: false,
    };
  }
  const remainingLives = Math.max(0, lives - 1);
  if (remainingLives <= 0) {
    return {
      newMaskLevel: 0,
      newLives: 0,
      respawnAtCheckpoint: false,
      gameOver: true,
    };
  }
  return {
    newMaskLevel: 0,
    newLives: remainingLives,
    respawnAtCheckpoint: true,
    gameOver: false,
  };
}

export interface AabbBox {
  x: number;
  y: number;
  z: number;
  hw: number;
  hh: number;
  hd: number;
}

export function overlapsXz(
  px: number,
  pz: number,
  pr: number,
  box: AabbBox,
): boolean {
  return (
    Math.abs(px - box.x) <= box.hw + pr &&
    Math.abs(pz - box.z) <= box.hd + pr
  );
}

export function isWithinSpinHit(
  playerX: number,
  playerY: number,
  playerZ: number,
  targetX: number,
  targetY: number,
  targetZ: number,
  extraRadius = 0,
): boolean {
  const r = SPIN_RADIUS + extraRadius;
  const dy = Math.abs(playerY - targetY);
  if (dy > 1.95) return false;
  const dx = playerX - targetX;
  const dz = playerZ - targetZ;
  return dx * dx + dz * dz <= r * r;
}

export function resolveCrateSpinOutcome(kind: CrateKind): {
  action: 'smash' | 'start_tnt' | 'explode_instant' | 'activate_switch' | 'indestructible';
  wumpaReward: number;
  extraLife: boolean;
  grantMask: boolean;
  setCheckpoint: boolean;
} {
  switch (kind) {
    case 'iron':
      return {
        action: 'indestructible',
        wumpaReward: 0,
        extraLife: false,
        grantMask: false,
        setCheckpoint: false,
      };
    case 'switch':
      return {
        action: 'activate_switch',
        wumpaReward: 1,
        extraLife: false,
        grantMask: false,
        setCheckpoint: false,
      };
    case 'nitro':
      return {
        action: 'explode_instant',
        wumpaReward: 0,
        extraLife: false,
        grantMask: false,
        setCheckpoint: false,
      };
    case 'tnt':
      return {
        action: 'start_tnt',
        wumpaReward: 0,
        extraLife: false,
        grantMask: false,
        setCheckpoint: false,
      };
    case 'wumpa':
      return {
        action: 'smash',
        wumpaReward: 6,
        extraLife: false,
        grantMask: false,
        setCheckpoint: false,
      };
    case 'life':
      return {
        action: 'smash',
        wumpaReward: 0,
        extraLife: true,
        grantMask: false,
        setCheckpoint: false,
      };
    case 'mask':
      return {
        action: 'smash',
        wumpaReward: 0,
        extraLife: false,
        grantMask: true,
        setCheckpoint: false,
      };
    case 'checkpoint':
      return {
        action: 'smash',
        wumpaReward: 1,
        extraLife: false,
        grantMask: false,
        setCheckpoint: true,
      };
    case 'hidden':
      return {
        action: 'smash',
        wumpaReward: 1,
        extraLife: false,
        grantMask: false,
        setCheckpoint: false,
      };
    case 'time1':
    case 'time2':
    case 'time3':
      return {
        action: 'smash',
        wumpaReward: 0,
        extraLife: false,
        grantMask: false,
        setCheckpoint: false,
      };
    case 'bounce':
    case 'wood':
    default:
      return {
        action: 'smash',
        wumpaReward: 1,
        extraLife: false,
        grantMask: false,
        setCheckpoint: false,
      };
  }
}

export interface DroppedWumpaPlacement {
  targetX: number;
  targetY: number;
  targetZ: number;
  arcPeak: number;
  dropDuration: number;
  pickupDelay: number;
}

export function computeDroppedWumpaPlacements(params: {
  crateX: number;
  crateY: number;
  crateZ: number;
  count: number;
  platforms: ReadonlyArray<{ x: number; y: number; z: number; w: number; h: number; d: number }>;
  playerX?: number;
  playerZ?: number;
}): DroppedWumpaPlacement[] {
  const safeCount = Math.max(0, Math.floor(params.count));
  if (safeCount === 0) return [];

  let support: { x: number; y: number; z: number; w: number; h: number; d: number } | null = null;
  let bestDist = Infinity;
  for (const p of params.platforms) {
    const hw = p.w * 0.5 + 0.65;
    const hd = p.d * 0.5 + 0.65;
    const dx = Math.abs(params.crateX - p.x);
    const dz = Math.abs(params.crateZ - p.z);
    if (dx <= hw && dz <= hd) {
      const topY = p.y + p.h * 0.5;
      const dy = Math.abs(topY - params.crateY);
      if (dy < bestDist && topY <= params.crateY + 0.6) {
        bestDist = dy;
        support = p;
      }
    }
  }

  // Fallback for crates near narrow bridge edges or high stacks on any stage
  if (!support) {
    let bestScore = Infinity;
    for (const p of params.platforms) {
      const hw = p.w * 0.5 + 1.35;
      const hd = p.d * 0.5 + 1.35;
      const dx = Math.abs(params.crateX - p.x);
      const dz = Math.abs(params.crateZ - p.z);
      if (dx <= hw && dz <= hd) {
        const topY = p.y + p.h * 0.5;
        if (topY <= params.crateY + 1.25) {
          const edgeDist = Math.hypot(Math.max(0, dx - p.w * 0.5), Math.max(0, dz - p.d * 0.5));
          const score = edgeDist + Math.abs(params.crateY - topY) * 0.35;
          if (score < bestScore) {
            bestScore = score;
            support = p;
          }
        }
      }
    }
  }

  let baseAngle = 0.38;
  if (params.playerX !== undefined && params.playerZ !== undefined) {
    const awayX = params.crateX - params.playerX;
    const awayZ = params.crateZ - params.playerZ;
    if (Math.hypot(awayX, awayZ) > 0.1) {
      baseAngle = Math.atan2(awayZ, awayX) + (safeCount === 1 ? 0.42 : 0);
    }
  }

  const out: DroppedWumpaPlacement[] = [];
  for (let i = 0; i < safeCount; i++) {
    const angle = safeCount === 1 ? baseAngle : baseAngle + (i / safeCount) * Math.PI * 2;
    const radius = safeCount === 1 ? 0.42 : 0.44 + (i % 2) * 0.14;
    let tx = params.crateX + Math.cos(angle) * radius;
    let tz = params.crateZ + Math.sin(angle) * radius;
    let ty = params.crateY + 0.55;

    if (support) {
      const padX = Math.max(0.22, support.w * 0.5 - 0.34);
      const padZ = Math.max(0.22, support.d * 0.5 - 0.34);
      tx = Math.max(support.x - padX, Math.min(support.x + padX, tx));
      tz = Math.max(support.z - padZ, Math.min(support.z + padZ, tz));
      ty = support.y + support.h * 0.5 + 0.55;
    }

    out.push({
      targetX: tx,
      targetY: ty,
      targetZ: tz,
      arcPeak: 1.15 + (i % 2) * 0.25,
      dropDuration: 0.38 + (i % 3) * 0.04,
      pickupDelay: 0.44,
    });
  }
  return out;
}

export function computeTraumaShake(
  trauma: number,
  timeSec: number,
): { offsetX: number; offsetY: number; roll: number } {
  const clamped = Math.max(0, Math.min(1, trauma));
  const power = clamped * clamped;
  return {
    offsetX: Math.sin(timeSec * 53.7) * 0.48 * power,
    offsetY: Math.cos(timeSec * 67.3) * 0.36 * power,
    roll: Math.sin(timeSec * 41.1) * 0.06 * power,
  };
}

export function computeLevelProgressPct(
  playerZ: number,
  spawnZ: number,
  goalZ: number,
): number {
  const span = Math.abs(goalZ - spawnZ);
  if (span < 0.01) return 0;
  const dir = goalZ < spawnZ ? -1 : 1;
  const signedTraveled = (playerZ - spawnZ) * dir;
  const pct = (Math.max(0, signedTraveled) / span) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

export function countStageCrates(stage: StageDef): {
  total: number;
  hiddenTotal: number;
} {
  let total = 0;
  let hiddenTotal = 0;
  for (const crate of stage.crates) {
    if (crate.kind === 'iron') continue;
    total += 1;
    if (crate.hidden || crate.kind === 'hidden') {
      hiddenTotal += 1;
    }
  }
  return {
    total,
    hiddenTotal,
  };
}

export function didEarnClearGem(
  cratesBroken: number,
  cratesTotal: number,
  stageKind: 'platformer' | 'boss',
): boolean {
  if (stageKind === 'boss') return true;
  return cratesTotal > 0 && cratesBroken >= cratesTotal;
}

export function computeBossPhase(hp: number, maxHp: number): number {
  if (maxHp <= 0) return 1;
  const ratio = hp / maxHp;
  if (ratio > 0.67) return 1;
  if (ratio > 0.34) return 2;
  return 3;
}

export function shouldTriggerFrontFlip(
  moveInputMag: number,
  horizSpeed: number,
): boolean {
  return moveInputMag > 0.15 || horizSpeed > 1.8;
}

export function computeFrontFlipTransform(
  progress01: number,
  pivotY = 0.92,
): { angleX: number; offsetY: number; offsetZ: number } {
  const u = Math.max(0, Math.min(1, progress01));
  // Smooth ease-in-out S-curve so tuck & untuck feel snappy like Crash 1
  const eased = u * u * (3 - 2 * u);
  const angleX = eased * Math.PI * 2;
  return {
    angleX,
    offsetY: pivotY * (1 - Math.cos(angleX)),
    offsetZ: -pivotY * Math.sin(angleX),
  };
}

export function computeParabolicThrowVelocity(
  sx: number,
  sy: number,
  sz: number,
  tx: number,
  ty: number,
  tz: number,
  flightTime: number,
  gravity = -24,
): { vx: number; vy: number; vz: number } {
  const t = Math.max(0.25, flightTime);
  return {
    vx: (tx - sx) / t,
    vy: (ty - sy - 0.5 * gravity * t * t) / t,
    vz: (tz - sz) / t,
  };
}

export function getNextKongStep(throwsCompletedInVolley: number): 'normal' | 'heavy' | 'taunt' {
  if (throwsCompletedInVolley < 4) return 'normal';
  if (throwsCompletedInVolley === 4) return 'heavy';
  return 'taunt';
}

export function pickRandomArenaTntSpot(
  randX: number,
  randZ: number,
): { x: number; z: number } {
  const rx = Math.max(0, Math.min(1, Number.isFinite(randX) ? randX : 0.5));
  const rz = Math.max(0, Math.min(1, Number.isFinite(randZ) ? randZ : 0.5));
  return {
    x: -5.8 + rx * 11.6,
    z: 1.2 + rz * 3.9,
  };
}

export function shouldBrioMutate(
  hp: number,
  maxHp: number,
  alreadyMutated: boolean,
): boolean {
  if (alreadyMutated || hp <= 0 || maxHp <= 0) return false;
  return hp <= Math.floor(maxHp / 2);
}

export function normalizeGamepadAxes(
  rawX: number,
  rawY: number,
  deadzone = 0.22,
): { x: number; y: number } {
  const x = Math.abs(rawX) < deadzone ? 0 : Math.max(-1, Math.min(1, rawX));
  const y = Math.abs(rawY) < deadzone ? 0 : Math.max(-1, Math.min(1, rawY));
  return { x, y };
}

export function compute3dAimVelocity(
  sx: number,
  sy: number,
  sz: number,
  tx: number,
  ty: number,
  tz: number,
  speed: number,
): { vx: number; vy: number; vz: number } {
  const dx = tx - sx;
  const dy = ty - sy;
  const dz = tz - sz;
  const dist = Math.max(0.01, Math.hypot(dx, dy, dz));
  return {
    vx: (dx / dist) * speed,
    vy: (dy / dist) * speed,
    vz: (dz / dist) * speed,
  };
}

export function resolveActiveCameraZone(
  x: number,
  z: number,
  zones?: CameraZoneDef[],
): CameraZoneDef | null {
  if (!zones || zones.length === 0) return null;
  for (const zone of zones) {
    if (x >= zone.xMin && x <= zone.xMax && z >= zone.zMin && z <= zone.zMax) {
      return zone;
    }
  }
  return null;
}

export function clampToCorridorZ(
  z: number,
  corridorZ: number,
  halfWidth: number,
): number {
  return Math.max(corridorZ - halfWidth, Math.min(corridorZ + halfWidth, z));
}

export function computePathProgressPct(
  playerX: number,
  playerZ: number,
  spawnX: number,
  spawnZ: number,
  goalX: number,
  goalZ: number,
): number {
  const vx = goalX - spawnX;
  const vz = goalZ - spawnZ;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 0.01) return 0;
  const dot = (playerX - spawnX) * vx + (playerZ - spawnZ) * vz;
  const pct = (Math.max(0, dot) / lenSq) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

export function shouldTriggerIdleCutscene(
  idleSeconds: number,
  screen: 'title' | 'cutscene' | 'playing' | 'paused' | 'gameover',
  anyModalOpen: boolean,
  timeoutSeconds = IDLE_CUTSCENE_TIMEOUT_SECONDS,
): boolean {
  return screen === 'title' && !anyModalOpen && idleSeconds >= timeoutSeconds;
}

export function isSceneryPositionClear(
  x: number,
  z: number,
  clearanceRadius: number,
  stage: StageDef,
): boolean {
  for (const p of stage.platforms) {
    const ampX = p.kind === 'moving' && p.moveAxis === 'x' ? Math.abs(p.moveAmp ?? 0) : 0;
    const ampZ = p.kind === 'moving' && p.moveAxis === 'z' ? Math.abs(p.moveAmp ?? 0) : 0;
    const bankPad = p.tint === 'sand' && p.w >= 5.5 ? 0.95 : 0.25;
    const minX = p.x - p.w / 2 - ampX - bankPad - clearanceRadius;
    const maxX = p.x + p.w / 2 + ampX + bankPad + clearanceRadius;
    const minZ = p.z - p.d / 2 - ampZ - clearanceRadius;
    const maxZ = p.z + p.d / 2 + ampZ + clearanceRadius;
    if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
      return false;
    }
  }
  if (stage.cameraZones) {
    for (const zZone of stage.cameraZones) {
      if (zZone.mode === 'side2d' && zZone.corridorZ !== undefined) {
        const minX = zZone.xMin - clearanceRadius - 1.5;
        const maxX = zZone.xMax + clearanceRadius + 1.5;
        const camMinZ = zZone.corridorZ - 1.5;
        const camMaxZ = zZone.corridorZ + 14.5 + clearanceRadius;
        if (x >= minX && x <= maxX && z >= camMinZ && z <= camMaxZ) {
          return false;
        }
      }
    }
  }
  return true;
}

export function isStageGoalReachable(stage: StageDef): {
  reachable: boolean;
  maxStepGap: number;
} {
  if (stage.kind !== 'platformer' || stage.platforms.length === 0) {
    return { reachable: true, maxStepGap: 0 };
  }
  const hasSwitchCrate = stage.crates.some((c) => c.kind === 'switch');
  const plats = stage.platforms.filter(
    (p) => (p.kind !== 'switchBridge' || hasSwitchCrate) && p.kind !== 'hollow',
  );
  const startIdx = plats.findIndex((p) => {
    const hw = p.w / 2 + 0.5;
    const hd = p.d / 2 + 0.5;
    return Math.abs(stage.spawn.x - p.x) <= hw && Math.abs(stage.spawn.z - p.z) <= hd;
  });
  const goalX = stage.goalX ?? 0;
  const goalZ = stage.goalZ;
  const goalIdx = plats.findIndex(
    (p) => Math.abs(goalX - p.x) <= p.w / 2 + 0.5 && Math.abs(goalZ - p.z) <= p.d / 2 + 0.5,
  );
  if (startIdx < 0 || goalIdx < 0) {
    return { reachable: false, maxStepGap: Infinity };
  }

  type ReachNode = {
    x: number;
    z: number;
    hw: number;
    hd: number;
    topMin: number;
    topMax: number;
    ampX: number;
    ampZ: number;
    isFlytrapBounce: boolean;
    isTurtleBounce: boolean;
  };

  const nodes: ReachNode[] = [
    ...plats.flatMap((p) => {
      const ampY = p.kind === 'moving' && p.moveAxis === 'y' ? Math.abs(p.moveAmp ?? 0) : 0;
      const ampX = p.kind === 'moving' && p.moveAxis === 'x' ? Math.abs(p.moveAmp ?? 0) : 0;
      const ampZ = p.kind === 'moving' && p.moveAxis === 'z' ? Math.abs(p.moveAmp ?? 0) : 0;
      const baseNode: ReachNode = {
        x: p.x,
        z: p.z,
        hw: p.w / 2,
        hd: p.d / 2,
        topMin: p.y + p.h / 2 - ampY,
        topMax: p.y + p.h / 2 + ampY,
        ampX,
        ampZ,
        isFlytrapBounce: false,
        isTurtleBounce: false,
      };
      if (
        (p.kind === 'driftLeaf' || p.kind === 'rideFloor') &&
        ((p.rideVecX ?? 0) !== 0 || (p.rideVecZ ?? 0) !== 0)
      ) {
        const endNode: ReachNode = {
          ...baseNode,
          x: p.x + (p.rideVecX ?? 0),
          z: p.z + (p.rideVecZ ?? 0),
        };
        return [baseNode, endNode];
      }
      return [baseNode];
    }),
    ...stage.enemies
      .filter((e) => e.kind === 'venusFlytrap' || (stage.id === 'road-to-nowhere' && e.kind === 'turtle'))
      .map((e) => ({
        x: e.x,
        z: e.z,
        hw: 1.05,
        hd: 1.05,
        topMin: e.y + 0.95,
        topMax: e.y + 0.95,
        ampX: 0,
        ampZ: 0,
        isFlytrapBounce: e.kind === 'venusFlytrap',
        isTurtleBounce: e.kind === 'turtle',
      })),
  ];

  // Map plat indices -> node indices (startIdx/goalIdx must match `nodes`, not `plats`, after ride end nodes are inserted)
  const platToNodeIdx: number[] = [];
  const rideLinks = new Map<number, number[]>();
  {
    let ni = 0;
    for (const p of plats) {
      platToNodeIdx.push(ni);
      if (
        (p.kind === 'driftLeaf' || p.kind === 'rideFloor') &&
        ((p.rideVecX ?? 0) !== 0 || (p.rideVecZ ?? 0) !== 0)
      ) {
        rideLinks.set(ni, [ni + 1]);
        ni += 2;
      } else {
        ni += 1;
      }
    }
  }
  const startNodeIdx = platToNodeIdx[startIdx];
  const goalNodeIdx = platToNodeIdx[goalIdx];

  const bestBottleneck = new Array<number>(nodes.length).fill(Infinity);
  const settled = new Array<boolean>(nodes.length).fill(false);
  bestBottleneck[startNodeIdx] = 0;

  while (true) {
    let idx = -1;
    let best = Infinity;
    for (let i = 0; i < nodes.length; i++) {
      if (!settled[i] && bestBottleneck[i] < best) {
        best = bestBottleneck[i];
        idx = i;
      }
    }
    if (idx < 0) break;
    if (idx === goalNodeIdx) {
      return { reachable: true, maxStepGap: bestBottleneck[goalNodeIdx] };
    }
    settled[idx] = true;
    const a = nodes[idx];

    const linked = rideLinks.get(idx);
    if (linked) {
      for (const target of linked) {
        if (!settled[target] && bestBottleneck[idx] < bestBottleneck[target]) {
          bestBottleneck[target] = bestBottleneck[idx];
        }
      }
    }

    for (let j = 0; j < nodes.length; j++) {
      if (settled[j]) continue;
      const b = nodes[j];
      const rise = b.topMin - a.topMax;
      const isBounce = a.isFlytrapBounce || a.isTurtleBounce;
      const maxRise = isBounce ? 5.8 : 3.6;
      if (rise > maxRise) continue;

      const minGapX = Math.max(0, Math.abs(a.x - b.x) - a.hw - b.hw - a.ampX - b.ampX);
      const minGapZ = Math.max(0, Math.abs(a.z - b.z) - a.hd - b.hd - a.ampZ - b.ampZ);
      const edgeGap = Math.hypot(minGapX, minGapZ);
      const maxAllowedGap = a.isTurtleBounce ? 9.8 : a.isFlytrapBounce ? 6.8 : rise > 1.0 ? 5.2 : 6.4;
      if (edgeGap <= maxAllowedGap) {
        const candidate = Math.max(bestBottleneck[idx], edgeGap);
        if (candidate < bestBottleneck[j]) {
          bestBottleneck[j] = candidate;
        }
      }
    }
  }
  return { reachable: false, maxStepGap: Infinity };
}

export function computeRidePlatformStep(params: {
  startX: number;
  startY: number;
  startZ: number;
  rideVecX: number;
  rideVecZ: number;
  rideSpeed: number;
  progress: number;
  triggered: boolean;
  playerStanding: boolean;
  dt: number;
}): {
  progress: number;
  x: number;
  y: number;
  z: number;
  triggered: boolean;
  finished: boolean;
} {
  const triggered = params.triggered || params.playerStanding;
  const dist = Math.hypot(params.rideVecX, params.rideVecZ);
  let nextProgress = params.progress;
  if (triggered && dist > 0.001 && nextProgress < 1) {
    nextProgress = Math.min(1, nextProgress + (Math.max(0.5, params.rideSpeed) * params.dt) / dist);
  }
  return {
    progress: nextProgress,
    x: params.startX + params.rideVecX * nextProgress,
    y: params.startY,
    z: params.startZ + params.rideVecZ * nextProgress,
    triggered,
    finished: nextProgress >= 1,
  };
}

export function evaluateRideObstacleHit(params: {
  shape: 'dodge' | 'jump' | 'spin';
  playerX: number;
  playerY: number;
  playerZ: number;
  playerRadius: number;
  playerHeight: number;
  spinning: boolean;
  obsX: number;
  obsBaseY: number;
  obsZ: number;
  obsW: number;
  obsH: number;
  obsD: number;
}): 'clear' | 'hit' | 'smash' {
  const hw = params.obsW * 0.5;
  const hd = params.obsD * 0.5;
  const overlapX = Math.abs(params.playerX - params.obsX) < hw + params.playerRadius;
  const overlapZ = Math.abs(params.playerZ - params.obsZ) < hd + params.playerRadius;
  if (!overlapX || !overlapZ) return 'clear';

  const obsTopY = params.obsBaseY + params.obsH;
  if (params.playerY >= obsTopY - 0.14 || params.playerY + params.playerHeight <= params.obsBaseY + 0.05) {
    return 'clear';
  }
  if (params.shape === 'spin' && params.spinning) {
    return 'smash';
  }
  return 'hit';
}

export function computeCameraCutoutHidden(
  objX: number,
  objZ: number,
  objTopY: number,
  camZ: number,
  playerX: number,
  playerY: number,
  playerZ: number,
): boolean {
  return (
    objZ > playerZ + 1.2 &&
    objZ < camZ + 1.6 &&
    Math.abs(objX - playerX) < 10.5 &&
    objTopY > playerY - 1.2
  );
}

export type CrashExpression = 'grin' | 'scared' | 'shock';
export type CrashIdleAction = 'breathe' | 'tap_look' | 'wumpa_toss' | 'stretch_shuffle';

export function resolveCrashExpression(params: {
  horizSpeed: number;
  velY: number;
  velZ: number;
  grounded: boolean;
  spinning: boolean;
  dangerNearby: boolean;
}): CrashExpression {
  if (!params.grounded && params.velY < -14) return 'shock';
  if (params.spinning) return 'grin';
  if (
    params.horizSpeed > 3.5 &&
    (params.velZ > 2.2 || params.dangerNearby)
  ) {
    return 'scared';
  }
  if (params.dangerNearby && !params.grounded) return 'scared';
  return 'grin';
}

export function resolveCrashIdleAction(idleSeconds: number): CrashIdleAction {
  if (idleSeconds < 2.4) return 'breathe';
  const cycle = (idleSeconds - 2.4) % 9.6;
  if (cycle < 3.2) return 'tap_look';
  if (cycle < 6.4) return 'wumpa_toss';
  return 'stretch_shuffle';
}

export function getAcidBarrelPose(
  elapsedSec: number,
  speed: number,
  phase: number,
  range: number,
): { travel: number; bounceY: number; rollAngle: number; bouncedJustNow: boolean } {
  const safeRange = Math.max(2, range);
  const travel = ((elapsedSec * speed + phase) % safeRange + safeRange) % safeRange;
  const bouncesPerLane = Math.max(2, Math.round(safeRange / 4.2));
  const u = (travel / safeRange) * bouncesPerLane;
  const frac = u - Math.floor(u);
  // Crisp gravity bounce parabola: 0 at edges, peak 1.65 at mid-hop
  const bounceY = Math.sin(frac * Math.PI) * 1.65;
  const rollAngle = travel * 1.15;
  return {
    travel,
    bounceY,
    rollAngle,
    bouncedJustNow: frac < 0.07,
  };
}

export const PINSTRIPE_COVER_BOXES: readonly AabbBox[] = [
  // Center mahogany executive desk
  { x: 0, y: 0.72, z: -1.6, hw: 2.35, hh: 0.74, hd: 0.78 },
  // Vertically flipped mahogany table tilted onto its long edge as protective cover
  { x: -1.8, y: 0.76, z: 1.55, hw: 1.48, hh: 0.80, hd: 0.28 },
  // Left dark tufted leather armchair
  { x: -4.2, y: 0.65, z: 1.85, hw: 0.96, hh: 0.68, hd: 0.96 },
  // Right red plush armchair
  { x: 4.2, y: 0.65, z: 1.85, hw: 0.96, hh: 0.68, hd: 0.96 },
];

export function doesPinstripeCoverBlock(
  x: number,
  y: number,
  z: number,
  radius = 0.22,
): boolean {
  for (const box of PINSTRIPE_COVER_BOXES) {
    if (
      Math.abs(x - box.x) <= box.hw + radius &&
      Math.abs(z - box.z) <= box.hd + radius &&
      y >= -0.2 &&
      y <= box.y + box.hh + radius
    ) {
      return true;
    }
  }
  return false;
}

export function getPinstripeCoverTargetX(step: number, phaseNum: number): number {
  const spots = [-4.2, 0, 4.2, -2.5, 2.5];
  return spots[(step + phaseNum) % spots.length] ?? 0;
}

export function formatBestTimeComparison(
  elapsedSeconds: number,
  bestTime?: number | null,
): { bestLabel: string; deltaLabel: string; ahead: boolean } | null {
  if (bestTime == null || !Number.isFinite(bestTime) || bestTime < 0) {
    return null;
  }
  const bestWhole = Math.floor(bestTime);
  const elapsedWhole = Math.floor(Math.max(0, elapsedSeconds));
  const delta = elapsedWhole - bestWhole;
  return {
    bestLabel: `BEST ${bestWhole}s`,
    deltaLabel: delta === 0 ? 'EVEN' : delta < 0 ? `${delta}s` : `+${delta}s`,
    ahead: delta <= 0,
  };
}

export function shouldResetBossOnRespawn(
  stageKind: 'platformer' | 'boss',
  pendingGameOver: boolean,
): boolean {
  return stageKind === 'boss' && !pendingGameOver;
}

export function getLabThrowerAnimState(cycle01: number): {
  phase: 'pickup' | 'lift' | 'throw' | 'cooldown';
  armPitch: number;
  torsoPitch: number;
  holdBarrelVisible: boolean;
} {
  const u = ((cycle01 % 1) + 1) % 1;
  if (u < 0.25) {
    // Crouch & grab barrel from floor
    const t = u / 0.25;
    return {
      phase: 'pickup',
      armPitch: 0.9 - t * 0.4,
      torsoPitch: 0.45 * (1 - t * 0.4),
      holdBarrelVisible: true,
    };
  }
  if (u < 0.58) {
    // Hoist barrel up overhead
    const t = (u - 0.25) / 0.33;
    return {
      phase: 'lift',
      armPitch: 0.5 - t * 3.1,
      torsoPitch: 0.27 - t * 0.35,
      holdBarrelVisible: true,
    };
  }
  if (u < 0.78) {
    // Heave forward & release barrel
    const t = (u - 0.58) / 0.2;
    return {
      phase: 'throw',
      armPitch: -2.6 + t * 3.2,
      torsoPitch: -0.08 + t * 0.36,
      holdBarrelVisible: t < 0.35,
    };
  }
  // Recovery stance reaching for next barrel
  const t = (u - 0.78) / 0.22;
  return {
    phase: 'cooldown',
    armPitch: 0.6 + t * 0.3,
    torsoPitch: 0.28 + t * 0.17,
    holdBarrelVisible: false,
  };
}

export function getPinstripeDeskPose(
  bossPhase: 'intro' | 'taunt' | 'windup' | 'attack' | 'vulnerable' | 'hurt' | 'mutating' | 'ko',
  elapsedSec: number,
  phaseNum: number,
): {
  onDesk: boolean;
  targetX: number;
  targetY: number;
  targetZ: number;
  bulletsPerVolley: number;
  shotInterval: number;
} {
  const bulletsPerVolley = 28 + phaseNum * 12;
  const shotInterval = Math.max(0.075, 0.12 - phaseNum * 0.012);
  if (bossPhase === 'intro' || bossPhase === 'attack' || bossPhase === 'windup') {
    const sway = Math.sin(elapsedSec * (1.8 + phaseNum * 0.45)) * 1.85;
    return {
      onDesk: true,
      targetX: bossPhase === 'intro' ? 0 : sway,
      targetY: 1.44,
      targetZ: -1.55,
      bulletsPerVolley,
      shotInterval,
    };
  }
  return {
    onDesk: false,
    targetX: swayClamp(elapsedSec),
    targetY: 0,
    targetZ: -0.2,
    bulletsPerVolley,
    shotInterval,
  };
}

function swayClamp(elapsedSec: number): number {
  return Math.sin(elapsedSec * 1.4) >= 0 ? 3.2 : -3.2;
}

export const MIN_DEATH_SEQUENCE_SECONDS = 3.5;

export const DEATH_SEQUENCE_DURATIONS: Record<DeathStyle, number> = {
  pit: 3.6,
  squash: 3.7,
  angel: 3.7,
  cameraSplat: 3.7,
  explosion: 3.8,
  electrocution: 3.8,
  acid: 3.8,
  burn: 3.8,
  sliced: 3.75,
  drowning: 3.7,
  eaten: 3.9,
  spinFaint: 4.0,
};

export function getDeathSequenceDuration(style: DeathStyle): number {
  return Math.max(MIN_DEATH_SEQUENCE_SECONDS, DEATH_SEQUENCE_DURATIONS[style] ?? 3.7);
}

export function resolveHazardDeathStyle(kind: HazardKind): DeathStyle {
  switch (kind) {
    case 'shockCoil':
      return 'electrocution';
    case 'boulder':
    case 'crusher':
    case 'acidBarrel':
      return 'squash';
    case 'slimejet':
      return 'acid';
    case 'lavaGeyser':
    case 'firebar':
    case 'steamJet':
    case 'fireHazard':
      return 'burn';
    case 'pendulumBlade':
    case 'ceilingSpike':
      return 'sliced';
    case 'spikeRoller':
      return 'angel';
    default:
      return 'angel';
  }
}

export function resolveEnemyDeathStyle(kind: EnemyKind): DeathStyle {
  switch (kind) {
    case 'sawmine':
      return 'explosion';
    case 'drone':
      return 'electrocution';
    case 'toxicRat':
    case 'labThrower':
      return 'acid';
    case 'magmaBat':
      return 'burn';
    case 'castleGuard':
    case 'cloudKnight':
      return 'cameraSplat';
    case 'boar':
    case 'yeti':
    case 'crystalGolem':
      return 'squash';
    case 'frostPenguin':
    case 'geodeBeetle':
      return 'spinFaint';
    case 'windSprite':
      return 'angel';
    case 'venusFlytrap':
      return 'eaten';
    case 'crab':
    case 'turtle':
    case 'urchin':
    case 'idol':
    case 'lizard':
    case 'piranha':
    case 'gargoyle':
    case 'condor':
    default:
      return 'angel';
  }
}

export function resolveDeathAnimationFreezeState(playerDeadTimer: number): {
  worldAnimationsDisabled: boolean;
  platformsPaused: boolean;
  hazardsPaused: boolean;
  enemiesPaused: boolean;
  bossPaused: boolean;
  ambientParticlesPaused: boolean;
} {
  const dying = playerDeadTimer > 0;
  return {
    worldAnimationsDisabled: dying,
    platformsPaused: dying,
    hazardsPaused: dying,
    enemiesPaused: dying,
    bossPaused: dying,
    ambientParticlesPaused: dying,
  };
}

export function getElectrocutionBeatState(
  elapsedSec: number,
  durationSec = DEATH_SEQUENCE_DURATIONS.electrocution,
): {
  phase: 'shockwave' | 'dizzy' | 'collapse';
  showSkeleton: boolean;
  shockwaveScale: number;
  collapseScaleY: number;
} {
  const t = Math.max(0, Math.min(durationSec, elapsedSec));
  if (t < 1.85) {
    // High-frequency cartoon X-ray flicker between skeleton & shocked silhouette + pulsing shockwave ring
    const pulse = Math.floor(t * 20) % 2 === 0;
    const waveCycle = (t * 2.2) % 1;
    return {
      phase: 'shockwave',
      showSkeleton: pulse,
      shockwaveScale: 0.55 + waveCycle * 2.15,
      collapseScaleY: 1,
    };
  }
  if (t < 2.85) {
    return {
      phase: 'dizzy',
      showSkeleton: false,
      shockwaveScale: 0,
      collapseScaleY: 1,
    };
  }
  const u = Math.max(0, Math.min(1, (t - 2.85) / 0.55));
  return {
    phase: 'collapse',
    showSkeleton: false,
    shockwaveScale: 0,
    collapseScaleY: Math.max(0.08, 1 - u * 0.92),
  };
}

export function getShockCoilState(
  elapsedSec: number,
  speed = 2.0,
  phase = 0,
): { active: boolean; warming: boolean } {
  const cy = ((elapsedSec * speed + phase) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
  // Active ~68% of cycle (clearly dangerous), with brief pylon warm-up before firing!
  return {
    active: cy >= Math.PI * 0.65,
    warming: cy >= Math.PI * 0.35 && cy < Math.PI * 0.65,
  };
}

export function doesShockCoilHitPlayer(
  playerX: number,
  playerY: number,
  playerZ: number,
  coilX: number,
  coilY: number,
  coilZ: number,
  length = 5.0,
  active = true,
): boolean {
  if (!active) return false;
  const halfSpan = Math.max(1.4, length * 0.5);
  const playerBottom = playerY;
  const playerTop = playerY + 1.8;
  const beamBottom = coilY + 0.25;
  const beamTop = coilY + 1.48;
  return (
    Math.abs(playerX - coilX) <= halfSpan + 0.45 &&
    Math.abs(playerZ - coilZ) <= 0.88 &&
    playerTop >= beamBottom &&
    playerBottom <= beamTop
  );
}

/**
 * Timed fire-burner obstacle modeled after shockCoil, with a noticeably slower cycle
 * so players have generous safe time to land, read the flame, and jump to the next platform.
 */
export function getFireHazardState(
  elapsedSec: number,
  speed = 1.1,
  phase = 0,
): { active: boolean; warming: boolean; intensity: number } {
  const cy = ((elapsedSec * speed + phase) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
  // Safe/off window: 0 .. 0.90*PI (~45% of cycle -> ~2.6s at speed=1.1)
  // Warming ember telegraph: 0.90*PI .. 1.24*PI (~17% -> ~1.0s warning)
  // Active roaring fire: 1.24*PI .. 2.00*PI (~38% -> ~2.1s active hazard)
  const warming = cy >= Math.PI * 0.9 && cy < Math.PI * 1.24;
  const active = cy >= Math.PI * 1.24;
  const intensity = active
    ? Math.min(1, (cy - Math.PI * 1.24) / (Math.PI * 0.14)) *
      Math.min(1, (Math.PI * 2 - cy) / (Math.PI * 0.14))
    : warming
      ? ((cy - Math.PI * 0.9) / (Math.PI * 0.34)) * 0.35
      : 0;
  return {
    active,
    warming,
    intensity: Math.max(0, Math.min(1, intensity)),
  };
}

export function doesFireHazardHitPlayer(
  playerX: number,
  playerY: number,
  playerZ: number,
  fireX: number,
  fireY: number,
  fireZ: number,
  length = 1.35,
  active = true,
): boolean {
  if (!active) return false;
  const halfSpan = Math.max(0.42, length * 0.5);
  const playerBottom = playerY;
  const playerTop = playerY + 1.8;
  const flameBottom = fireY + 0.14;
  const flameTop = fireY + 1.85;
  return (
    Math.abs(playerX - fireX) <= halfSpan + 0.25 &&
    Math.abs(playerZ - fireZ) <= 0.78 &&
    playerTop >= flameBottom &&
    playerBottom <= flameTop
  );
}

/**
 * Pure timeline solver for the charred-black burn death sequence:
 * Crash turns completely soot black (keeping ONLY his eyes normal), blinks twice,
 * then crumbles into falling ashes leaving a smoking ash pile.
 */
export function computeBurnDeathState(
  elapsedSec: number,
  totalDuration = DEATH_SEQUENCE_DURATIONS.burn,
): {
  phase: 'flash' | 'blink' | 'ash';
  charredBlack: boolean;
  eyesVisible: boolean;
  blinking: boolean;
  blinkNumber: 0 | 1 | 2;
  ashVisible: boolean;
  crumbleProgress: number;
  bodyVisible: boolean;
  flameVisible: boolean;
  eyeLookX: number;
} {
  const dur = Math.max(MIN_DEATH_SEQUENCE_SECONDS, totalDuration);
  const ashStart = Math.min(dur - 0.95, 2.55);
  if (elapsedSec < 0.42) {
    return {
      phase: 'flash',
      charredBlack: true,
      eyesVisible: true,
      blinking: false,
      blinkNumber: 0,
      ashVisible: false,
      crumbleProgress: 0,
      bodyVisible: true,
      flameVisible: true,
      eyeLookX: 0,
    };
  }
  if (elapsedSec < ashStart) {
    const blink1 = elapsedSec >= 0.92 && elapsedSec < 1.12;
    const blink2 = elapsedSec >= 1.56 && elapsedSec < 1.76;
    return {
      phase: 'blink',
      charredBlack: true,
      eyesVisible: true,
      blinking: blink1 || blink2,
      blinkNumber: blink2 ? 2 : blink1 ? 1 : 0,
      ashVisible: false,
      crumbleProgress: 0,
      bodyVisible: true,
      flameVisible: false,
      eyeLookX: Math.sin((elapsedSec - 0.42) * 3.4) * 0.025,
    };
  }
  const crumbleProgress = Math.max(0, Math.min(1, (elapsedSec - ashStart) / 0.55));
  return {
    phase: 'ash',
    charredBlack: true,
    eyesVisible: false,
    blinking: false,
    blinkNumber: 0,
    ashVisible: true,
    crumbleProgress,
    bodyVisible: crumbleProgress < 0.35,
    flameVisible: false,
    eyeLookX: 0,
  };
}

export function computeCrateSquashStretch(
  elapsedSec: number,
  durationSec: number,
  amplitude = 0.14,
): { scaleXZ: number; scaleY: number } {
  if (
    !Number.isFinite(elapsedSec) ||
    !Number.isFinite(durationSec) ||
    !Number.isFinite(amplitude) ||
    durationSec <= 0 ||
    elapsedSec <= 0 ||
    elapsedSec >= durationSec ||
    amplitude <= 0
  ) {
    return { scaleXZ: 1, scaleY: 1 };
  }
  const u = Math.max(0, Math.min(1, elapsedSec / durationSec));
  // Smooth damped sine: downward impact squash followed by subtle elastic rebound stretch back to 1
  const delta = -Math.sin(u * Math.PI * 2.15) * (1 - u) * amplitude;
  const scaleY = Math.max(0.72, Math.min(1.28, 1 + delta));
  const scaleXZ = 1 / Math.sqrt(scaleY);
  return { scaleXZ, scaleY };
}

export function shouldSpinHitLooseFruit(
  playerX: number,
  playerY: number,
  playerZ: number,
  fruitX: number,
  fruitY: number,
  fruitZ: number,
  isSpinning: boolean,
  alreadyCollected: boolean,
): boolean {
  if (!isSpinning || alreadyCollected) return false;
  return isWithinSpinHit(playerX, playerY, playerZ, fruitX, fruitY, fruitZ, 0.25);
}

export function computeSpinLaunchVelocity(
  playerX: number,
  playerZ: number,
  targetX: number,
  targetZ: number,
  horizontalSpeed = 24,
  upwardSpeed = 14,
): { vx: number; vy: number; vz: number } {
  const dx = targetX - playerX;
  const dz = targetZ - playerZ;
  const dist = Math.hypot(dx, dz);
  const nx = dist > 0.001 ? dx / dist : 0;
  const nz = dist > 0.001 ? dz / dist : -1;
  return {
    vx: nx * horizontalSpeed,
    vy: upwardSpeed,
    vz: nz * horizontalSpeed,
  };
}

export interface Ps1ExplosionSpec {
  coreColor: number;
  midColor: number;
  outerColor: number;
  ringColor: number;
  smokeColor: number;
  splinterColor: number;
  fireballCount: number;
  smokeCount: number;
  splinterCount: number;
  maxScale: number;
}

export function getPs1ExplosionPalette(kind: CrateKind): Ps1ExplosionSpec {
  if (kind === 'nitro') {
    return {
      coreColor: 0xf6ff9c,
      midColor: 0x6dff2e,
      outerColor: 0xff8c1a,
      ringColor: 0x39ff14,
      smokeColor: 0x222e22,
      splinterColor: 0x2ca834,
      fireballCount: 8,
      smokeCount: 7,
      splinterCount: 8,
      maxScale: 2.35,
    };
  }
  return {
    coreColor: 0xfff5aa,
    midColor: 0xff8800,
    outerColor: 0xff2200,
    ringColor: 0xffb703,
    smokeColor: 0x292320,
    splinterColor: 0xc22f1b,
    fireballCount: 7,
    smokeCount: 6,
    splinterCount: 8,
    maxScale: 2.2,
  };
}

export interface DefaultJumpPose {
  leftArmZ: number;
  rightArmZ: number;
  armPitchX: number;
  leftLegX: number;
  rightLegX: number;
  torsoPitchX: number;
  headPitchX: number;
}

export function computeDefaultJumpPose(
  velY: number,
  timeSec: number,
): DefaultJumpPose {
  const vy = Number.isFinite(velY) ? velY : 0;
  const t = Number.isFinite(timeSec) ? timeSec : 0;
  const ascentFactor = Math.max(0, Math.min(1, (vy + 4) / 22));
  const wave = Math.sin(t * 13.5) * 0.12;
  // ~2.52 rad puts Crash's arms clearly raised overhead in a classic PS1 Bandicoot jump V-pose
  const raiseZ = 2.18 + ascentFactor * 0.36;
  return {
    leftArmZ: -(raiseZ + wave),
    rightArmZ: raiseZ - wave,
    armPitchX: -0.34 - ascentFactor * 0.16,
    leftLegX: -0.36 - ascentFactor * 0.36,
    rightLegX: 0.28 + ascentFactor * 0.22,
    torsoPitchX: -0.09 * ascentFactor + 0.05 * (1 - ascentFactor),
    headPitchX: -0.14 * ascentFactor,
  };
}

export type IntroCutsceneBeat =
  | 'blimp_tower'
  | 'vortex_tilt_table'
  | 'cages_bulb_orb'
  | 'monitor_reject_chase'
  | 'window_smash_fall'
  | 'tawna_assistants';

export function resolveIntroBeatAt(elapsedSec: number): {
  beat: IntroCutsceneBeat;
  shotNumber: 1 | 2 | 3 | 4 | 5 | 6;
  useWhiteFlash: boolean;
  useMagentaVortex: boolean;
  showLightConeMesh: boolean;
} {
  const t = Math.max(0, Number.isFinite(elapsedSec) ? elapsedSec : 0);
  let beat: IntroCutsceneBeat;
  let shotNumber: 1 | 2 | 3 | 4 | 5 | 6;
  if (t < 4.16) {
    beat = 'blimp_tower';
    shotNumber = 1;
  } else if (t < 16.85) {
    beat = 'vortex_tilt_table';
    shotNumber = 2;
  } else if (t < 31.8) {
    beat = 'cages_bulb_orb';
    shotNumber = 3;
  } else if (t < 37.1) {
    beat = 'monitor_reject_chase';
    shotNumber = 4;
  } else if (t < 39.75) {
    beat = 'window_smash_fall';
    shotNumber = 5;
  } else {
    beat = 'tawna_assistants';
    shotNumber = 6;
  }
  return {
    beat,
    shotNumber,
    useWhiteFlash: false,
    useMagentaVortex: false,
    showLightConeMesh: false,
  };
}

export const STORMY_ASCENT_CHEAT_CODE = 'ABCD';
export const STORMY_ASCENT_STORAGE_KEY = 'bandicoot-stormy-ascent-unlocked-v1';
export const GOD_MODE_CHEAT_CODE = 'GOD';
export const SUPER_JUMP_MULTIPLIER = 1.65;

export function computePlayerJumpVelocity(
  superJump: boolean,
  baseVelocity = JUMP_VELOCITY,
): number {
  return superJump ? baseVelocity * SUPER_JUMP_MULTIPLIER : baseVelocity;
}

export function shouldIgnorePlayerHarm(godMode: boolean): boolean {
  return Boolean(godMode);
}

export function computeGodModePitRecoveryY(pitLimit: number): number {
  return Math.max(pitLimit + 0.5, -2.5);
}

export function extractCheatLetter(rawKey: string, rawCode: string): string | null {
  const cleanKey = (rawKey || '').trim().toUpperCase();
  if (/^[A-Z]$/.test(cleanKey)) return cleanKey;
  const codeMatch = /^Key([A-Z])$/.exec((rawCode || '').trim());
  if (codeMatch) return codeMatch[1];
  return null;
}

export function extractShiftCheatKey(
  rawKey: string,
  rawCode: string,
  shiftKey: boolean,
): string | null {
  if (!shiftKey) return null;
  return extractCheatLetter(rawKey, rawCode);
}

export function stepShiftCheatSequence(
  currentBuffer: string,
  rawKey: string,
  rawCode: string,
  shiftKey: boolean,
  target = STORMY_ASCENT_CHEAT_CODE,
): { nextBuffer: string; unlocked: boolean } {
  const isShiftPress =
    rawKey === 'Shift' || rawCode === 'ShiftLeft' || rawCode === 'ShiftRight';
  if (isShiftPress) {
    // Arm the Shift prefix ('S') if not already armed, without wiping progress if Shift is re-pressed mid-sequence
    return {
      nextBuffer: currentBuffer.startsWith('S') ? currentBuffer : 'S',
      unlocked: false,
    };
  }

  const letter = extractCheatLetter(rawKey, rawCode);
  if (!letter) {
    return { nextBuffer: currentBuffer, unlocked: false };
  }

  // Must either already have Shift armed ('S...') or be actively holding Shift
  let armed = currentBuffer;
  if (!armed.startsWith('S')) {
    if (!shiftKey) {
      return { nextBuffer: '', unlocked: false };
    }
    armed = 'S';
  }

  const progress = armed.slice(1);
  const expected = target[progress.length];
  if (letter === expected) {
    const nextProgress = progress + letter;
    if (nextProgress === target) {
      return { nextBuffer: '', unlocked: true };
    }
    return { nextBuffer: `S${nextProgress}`, unlocked: false };
  }

  // Restart sequence cleanly if the pressed key restarts it with Shift held
  if (letter === target[0] && shiftKey) {
    return { nextBuffer: `S${letter}`, unlocked: false };
  }
  return { nextBuffer: shiftKey ? 'S' : '', unlocked: false };
}

export type CheatDirection = 'L' | 'R' | 'U' | 'D';

export const HOLD_JUMP_SECRET_SEQUENCE: readonly CheatDirection[] = ['L', 'L', 'R', 'U'];

export function extractCheatDirection(rawKey: string, rawCode: string): CheatDirection | null {
  const code = (rawCode || '').trim();
  const key = (rawKey || '').trim().toLowerCase();
  if (code === 'ArrowLeft' || code === 'KeyA' || key === 'arrowleft' || key === 'a') return 'L';
  if (code === 'ArrowRight' || code === 'KeyD' || key === 'arrowright' || key === 'd') return 'R';
  if (code === 'ArrowUp' || code === 'KeyW' || key === 'arrowup' || key === 'w') return 'U';
  if (code === 'ArrowDown' || code === 'KeyS' || key === 'arrowdown' || key === 's') return 'D';
  return null;
}

export function extractStickFlickDirection(
  moveX: number,
  moveZ: number,
  threshold = 0.55,
): CheatDirection | null {
  if (!Number.isFinite(moveX) || !Number.isFinite(moveZ)) return null;
  if (Math.hypot(moveX, moveZ) < threshold) return null;
  if (Math.abs(moveX) >= Math.abs(moveZ)) {
    return moveX < 0 ? 'L' : 'R';
  }
  return moveZ < 0 ? 'U' : 'D';
}

export function stepHoldJumpDirectionCheat(
  currentProgress: number,
  dir: CheatDirection | null,
  jumpHeld: boolean,
  sequence: readonly CheatDirection[] = HOLD_JUMP_SECRET_SEQUENCE,
): { nextProgress: number; unlocked: boolean } {
  if (!jumpHeld || sequence.length === 0) {
    return { nextProgress: 0, unlocked: false };
  }
  if (!dir) {
    return { nextProgress: Math.max(0, Math.min(sequence.length - 1, currentProgress)), unlocked: false };
  }
  const safeProg = Math.max(0, Math.min(sequence.length - 1, currentProgress));
  if (dir === sequence[safeProg]) {
    const next = safeProg + 1;
    if (next >= sequence.length) {
      return { nextProgress: 0, unlocked: true };
    }
    return { nextProgress: next, unlocked: false };
  }

  // Overlap recovery (e.g. L, L, L, R, U while holding Jump keeps trailing ['L', 'L'] match)
  const history = [...sequence.slice(0, safeProg), dir];
  for (let len = Math.min(sequence.length - 1, history.length); len >= 1; len--) {
    let matches = true;
    for (let i = 0; i < len; i++) {
      if (history[history.length - len + i] !== sequence[i]) {
        matches = false;
        break;
      }
    }
    if (matches) {
      return { nextProgress: len, unlocked: false };
    }
  }
  return { nextProgress: 0, unlocked: false };
}

export function stepCheatCodeBuffer(
  currentBuffer: string,
  rawKey: string,
  target = STORMY_ASCENT_CHEAT_CODE,
): { nextBuffer: string; unlocked: boolean } {
  const cleanKey = (rawKey || '').trim().toUpperCase();
  if (cleanKey.length !== 1 || !/^[A-Z0-9]$/.test(cleanKey)) {
    return { nextBuffer: currentBuffer, unlocked: false };
  }
  const combined = (currentBuffer + cleanKey).slice(-target.length);
  if (combined === target) {
    return { nextBuffer: '', unlocked: true };
  }
  return { nextBuffer: combined, unlocked: false };
}

export function computePendulumBladePose(
  pivotX: number,
  pivotY: number,
  chainLength: number,
  elapsedSec: number,
  speed = 2.0,
  phase = 0,
  maxAngleRad = 0.92,
): { angle: number; tipX: number; tipY: number } {
  const angle = Math.sin(elapsedSec * speed + phase) * maxAngleRad;
  return {
    angle,
    tipX: pivotX + Math.sin(angle) * chainLength,
    tipY: pivotY - Math.cos(angle) * chainLength,
  };
}

export function doesPendulumBladeHitPlayer(
  playerX: number,
  playerY: number,
  playerZ: number,
  tipX: number,
  tipY: number,
  bladeZ: number,
): boolean {
  const hitX = Math.abs(playerX - tipX) <= 1.05;
  const hitZ = Math.abs(playerZ - bladeZ) <= 1.0;
  // Tighter vertical blade band: standing/running under high swing extremes clears cleanly,
  // while dead-center passes or mid-swing jumps intercept the crescent edge.
  const hitY = playerY + 1.45 >= tipY - 0.36 && playerY <= tipY + 0.55;
  return hitX && hitZ && hitY;
}

export function computeSlicedDeathState(
  elapsedSec: number,
  durationSec = DEATH_SEQUENCE_DURATIONS.sliced,
): {
  phase: 'slice' | 'walkAway' | 'slump';
  cutFlash: boolean;
  upperPopY: number;
  upperWatchYaw: number;
  upperSlumpPitch: number;
  legsWalkDist: number;
  legsStride: number;
  blink: boolean;
} {
  const t = Math.max(0, Math.min(durationSec, Number.isFinite(elapsedSec) ? elapsedSec : 0));
  if (t < 0.48) {
    const u = t / 0.48;
    return {
      phase: 'slice',
      cutFlash: t < 0.18,
      upperPopY: Math.sin(u * Math.PI) * 0.45,
      upperWatchYaw: 0,
      upperSlumpPitch: 0,
      legsWalkDist: 0,
      legsStride: 0,
      blink: false,
    };
  }
  if (t < 2.65) {
    const wt = t - 0.48;
    const blink = (t > 1.38 && t < 1.52) || (t > 2.12 && t < 2.26);
    return {
      phase: 'walkAway',
      cutFlash: false,
      upperPopY: 0,
      upperWatchYaw: Math.min(0.92, wt * 0.72),
      upperSlumpPitch: 0.08,
      legsWalkDist: wt * 2.95,
      legsStride: Math.sin(wt * 13.5) * 0.88,
      blink,
    };
  }
  const st = t - 2.65;
  return {
    phase: 'slump',
    cutFlash: false,
    upperPopY: 0,
    upperWatchYaw: 0.92,
    upperSlumpPitch: Math.min(0.68, 0.08 + st * 1.15),
    legsWalkDist: (2.65 - 0.48) * 2.95 + st * 2.4,
    legsStride: Math.sin((t - 0.48) * 13.5) * 0.88,
    blink: t > 3.15 && t < 3.28,
  };
}

export function computePiranhaLeapPose(
  elapsedSec: number,
  speed = 1.65,
  phase = 0,
  baseY = 0,
  arcHeight = 3.2,
): { y: number; pitchX: number; active: boolean } {
  const tau = Math.PI * 2;
  const cy = ((elapsedSec * speed + phase) % tau + tau) % tau;
  const leapSpan = tau * 0.62;
  if (cy <= leapSpan) {
    const u = cy / leapSpan;
    return {
      y: baseY - 0.9 + Math.sin(u * Math.PI) * (arcHeight + 0.9),
      pitchX: Math.cos(u * Math.PI) * 1.15,
      active: true,
    };
  }
  return {
    y: baseY - 1.35,
    pitchX: -1.1,
    active: false,
  };
}

export function computeVenusFlytrapState(
  elapsedSec: number,
  speed = 1.6,
  phase = 0,
): {
  mode: 'idle' | 'telegraph' | 'snap' | 'open';
  jawAngle: number;
  shakeX: number;
  lethalSnap: boolean;
} {
  const tau = Math.PI * 2;
  const u = (((elapsedSec * speed + phase) % tau + tau) % tau) / tau;
  if (u < 0.56) {
    return {
      mode: 'idle',
      jawAngle: 1.02 + Math.sin(elapsedSec * 2.4 + phase) * 0.05,
      shakeX: 0,
      lethalSnap: false,
    };
  }
  if (u < 0.74) {
    return {
      mode: 'telegraph',
      jawAngle: 1.06,
      shakeX: Math.sin(elapsedSec * 42) * 0.085,
      lethalSnap: false,
    };
  }
  if (u < 0.88) {
    const snapU = (u - 0.74) / 0.14;
    const jaw = 1.06 * (1 - Math.min(1, snapU * 3.4)) + 0.04;
    return {
      mode: 'snap',
      jawAngle: Math.min(1.06, jaw),
      shakeX: 0,
      lethalSnap: true,
    };
  }
  const openU = (u - 0.88) / 0.12;
  return {
    mode: 'open',
    jawAngle: 0.04 + openU * 0.98,
    shakeX: 0,
    lethalSnap: false,
  };
}

export function resolveVenusFlytrapLandingOutcome(params: {
  lethalSnap: boolean;
  playerY: number;
  enemyY: number;
  velY: number;
}): 'bounce' | 'eaten' | 'none' {
  if (params.lethalSnap) {
    return 'eaten';
  }
  if (params.velY <= 4.5 && params.playerY >= params.enemyY - 0.25) {
    return 'bounce';
  }
  return 'eaten';
}

export function computeEatenDeathState(
  elapsedSec: number,
  durationSec = DEATH_SEQUENCE_DURATIONS.eaten,
): {
  phase: 'chomp' | 'chew' | 'burp' | 'shoesLanded';
  crashVisible: boolean;
  crashScale: number;
  jawAngle: number;
  bellyBulge: number;
  headBob: number;
  burpVisible: boolean;
  burpScale: number;
  shoesVisible: boolean;
  shoesOffsetY: number;
  shoesOffsetZ: number;
  shoesSpin: number;
} {
  const t = Math.max(0, Math.min(durationSec, Number.isFinite(elapsedSec) ? elapsedSec : 0));
  if (t < 0.38) {
    const u = t / 0.38;
    return {
      phase: 'chomp',
      crashVisible: u < 0.85,
      crashScale: Math.max(0.15, 1 - u * 0.85),
      jawAngle: 0.92 * (1 - u) + 0.04,
      bellyBulge: 1 + u * 0.28,
      headBob: -u * 0.08,
      burpVisible: false,
      burpScale: 0,
      shoesVisible: false,
      shoesOffsetY: 0,
      shoesOffsetZ: 0,
      shoesSpin: 0,
    };
  }
  if (t < 1.65) {
    const ct = t - 0.38;
    return {
      phase: 'chew',
      crashVisible: false,
      crashScale: 0.01,
      jawAngle: 0.04 + Math.abs(Math.sin(ct * 12.5)) * 0.18,
      bellyBulge: 1.48 + Math.sin(ct * 13.0) * 0.22,
      headBob: Math.sin(ct * 11.0) * 0.16,
      burpVisible: false,
      burpScale: 0,
      shoesVisible: false,
      shoesOffsetY: 0,
      shoesOffsetZ: 0,
      shoesSpin: 0,
    };
  }
  if (t < 2.65) {
    const bt = t - 1.65;
    const u = bt / 1.0;
    const arcY = 1.65 + Math.sin(u * Math.PI) * 2.15 - u * 1.15;
    return {
      phase: 'burp',
      crashVisible: false,
      crashScale: 0.01,
      jawAngle: 0.08 + Math.sin(Math.min(1, u * 1.35) * Math.PI * 0.72) * 0.96,
      bellyBulge: Math.max(1.0, 1.55 - u * 0.55),
      headBob: Math.sin(u * Math.PI) * 0.3,
      burpVisible: u < 0.92,
      burpScale: 0.85 + Math.sin(u * Math.PI) * 1.15,
      shoesVisible: true,
      shoesOffsetY: arcY,
      shoesOffsetZ: 0.45 + u * 1.65,
      shoesSpin: u * Math.PI * 4.5,
    };
  }
  const lt = t - 2.65;
  return {
    phase: 'shoesLanded',
    crashVisible: false,
    crashScale: 0.01,
    jawAngle: 0.58 + Math.sin(lt * 2.5) * 0.08,
    bellyBulge: 1.0,
    headBob: 0,
    burpVisible: false,
    burpScale: 0,
    shoesVisible: true,
    shoesOffsetY: 0.42,
    shoesOffsetZ: 2.1,
    shoesSpin: Math.PI * 4.5,
  };
}

export function getCreekRiverSurfaceY(z: number): number {
  if (z >= -56.2) return 1.05;
  if (z >= -60.8) {
    const u = (-56.2 - z) / 4.6;
    return 1.05 + (-0.92 - 1.05) * u;
  }
  if (z >= -149.8) return -0.92;
  if (z >= -154.2) {
    const u = (-149.8 - z) / 4.4;
    return -0.92 + (-2.42 - -0.92) * u;
  }
  return -2.42;
}

export const BONUS_TOKENS_REQUIRED = 3;

export function resolveBonusStageId(kind: BonusTokenKind): StageId {
  switch (kind) {
    case 'tawna':
      return 'bonus-tawna';
    case 'brio':
      return 'bonus-brio';
    case 'cortex':
      return 'bonus-cortex';
  }
}

export function collectBonusToken(
  counts: Record<BonusTokenKind, number>,
  kind: BonusTokenKind,
): {
  nextCounts: Record<BonusTokenKind, number>;
  triggerBonusStage: StageId | null;
} {
  const updated = (counts[kind] ?? 0) + 1;
  if (updated >= BONUS_TOKENS_REQUIRED) {
    return {
      nextCounts: {
        ...counts,
        [kind]: 0,
      },
      triggerBonusStage: resolveBonusStageId(kind),
    };
  }
  return {
    nextCounts: {
      ...counts,
      [kind]: updated,
    },
    triggerBonusStage: null,
  };
}

export function resolveBonusExitOutcome(params: {
  lives: number;
  fruits: number;
  reason: 'warp' | 'pit' | 'hazard';
}): {
  loseLife: false;
  returnLives: number;
  returnFruits: number;
  completed: boolean;
} {
  return {
    loseLife: false,
    returnLives: params.lives,
    returnFruits: params.fruits,
    completed: params.reason === 'warp',
  };
}

export type StandaloneBonusExitAction = 'restore_stage' | 'game_over' | 'bonus_clear';

/**
 * Determines what happens when leaving a bonus round.
 * When launched standalone (e.g. from Post-Game with no parent stage snapshot),
 * dying/losing transitions to Game Over instead of jumping to an unrelated level.
 */
export function resolveStandaloneBonusExit(params: {
  hasReturnSnapshot: boolean;
  reason: 'warp' | 'pit' | 'hazard';
}): StandaloneBonusExitAction {
  if (params.hasReturnSnapshot) {
    return 'restore_stage';
  }
  return params.reason === 'warp' ? 'bonus_clear' : 'game_over';
}

export type BlackoutPhase = 'none' | 'fadeOut' | 'hold' | 'fadeIn';

export interface BlackoutDurations {
  fadeOut: number;
  hold: number;
  fadeIn: number;
}

export const DEFAULT_DEATH_BLACKOUT_DURATIONS: BlackoutDurations = {
  fadeOut: 0.48,
  hold: 0.72,
  fadeIn: 0.56,
};

export interface BlackoutStepResult {
  phase: BlackoutPhase;
  timer: number;
  swapped: boolean;
  opacity: number;
  shouldSwap: boolean;
}

/**
 * Advances the classic Crash Bandicoot post-death blackout curtain:
 * fadeOut (0 -> 1) -> hold on pure black (1, swaps scene midway) -> fadeIn (1 -> 0).
 */
export function stepBlackoutTransition(params: {
  phase: BlackoutPhase;
  timer: number;
  swapped: boolean;
  dt: number;
  durations?: BlackoutDurations;
}): BlackoutStepResult {
  const dur = params.durations ?? DEFAULT_DEATH_BLACKOUT_DURATIONS;
  const safeDt = Math.max(0, Number.isFinite(params.dt) ? params.dt : 0);

  if (params.phase === 'none') {
    return { phase: 'none', timer: 0, swapped: false, opacity: 0, shouldSwap: false };
  }

  let phase: BlackoutPhase = params.phase;
  let timer = params.timer + safeDt;
  let swapped = params.swapped;
  let shouldSwap = false;

  if (phase === 'fadeOut') {
    if (timer >= dur.fadeOut) {
      timer -= dur.fadeOut;
      phase = 'hold';
    }
  }

  if (phase === 'hold') {
    if (!swapped && timer >= dur.hold * 0.42) {
      swapped = true;
      shouldSwap = true;
    }
    if (timer >= dur.hold) {
      if (!swapped) {
        swapped = true;
        shouldSwap = true;
      }
      timer -= dur.hold;
      phase = 'fadeIn';
    }
  }

  if (phase === 'fadeIn') {
    if (timer >= dur.fadeIn) {
      return { phase: 'none', timer: 0, swapped: false, opacity: 0, shouldSwap };
    }
  }

  let opacity = 0;
  if (phase === 'fadeOut') {
    opacity = Math.min(1, Math.max(0, timer / Math.max(0.01, dur.fadeOut)));
  } else if (phase === 'hold') {
    opacity = 1;
  } else if (phase === 'fadeIn') {
    opacity = Math.min(1, Math.max(0, 1 - timer / Math.max(0.01, dur.fadeIn)));
  }

  return { phase, timer, swapped, opacity, shouldSwap };
}

export interface GameOverSlamState {
  lettersVisible: boolean;
  lettersZ: number;
  lettersY: number;
  lettersScale: number;
  lettersScaleX: number;
  lettersScaleY: number;
  lettersScaleZ: number;
  lettersRotX: number;
  lettersRotZ: number;
  plaqueRecoilZ: number;
  plaqueRecoilRotX: number;
  camShakeX: number;
  camShakeY: number;
  justImpacted: boolean;
  chaseActive: boolean;
  chaseProgress: number; // 0 (left offscreen) -> 1 (right offscreen)
}

export const GAME_OVER_SLAM_DELAY = 0.52;
export const GAME_OVER_SLAM_DURATION = 0.4;
export const GAME_OVER_IMPACT_TIME = GAME_OVER_SLAM_DELAY + GAME_OVER_SLAM_DURATION;

/**
 * Pure choreography solver for the 3D PS1 Crash Bandicoot Game Over screen:
 * 1) Empty curved wooden plaque appears first.
 * 2) 3D extruded yellow "GAME OVER" letters hurtle dramatically onto the plaque
 *    with exaggerated cartoon squash & stretch plus lively ongoing rubber flex.
 * 3) Heavy impact recoils the plaque deep back, shakes the camera, and bursts sparks.
 * 4) Real 3D Crash & Cortex sprint once across the bottom stage.
 */
export function computeGameOverSlamState(
  elapsedSec: number,
  prevElapsedSec = 0,
  opts?: { fadeInActive?: boolean },
): GameOverSlamState {
  const t = Math.max(0, Number.isFinite(elapsedSec) ? elapsedSec : 0);
  const prevT = Math.max(0, Number.isFinite(prevElapsedSec) ? prevElapsedSec : 0);
  const delay = opts?.fadeInActive ? GAME_OVER_SLAM_DELAY + 0.16 : GAME_OVER_SLAM_DELAY;
  const impactT = delay + GAME_OVER_SLAM_DURATION;

  let lettersVisible = false;
  let lettersZ = 0;
  let lettersY = 0;
  let lettersScale = 1;
  let lettersScaleX = 1;
  let lettersScaleY = 1;
  let lettersScaleZ = 1;
  let lettersRotX = 0;
  let lettersRotZ = 0;

  if (t >= delay && t < impactT) {
    lettersVisible = true;
    const u = Math.min(1, (t - delay) / GAME_OVER_SLAM_DURATION);
    const easeIn = u * u * u;
    lettersZ = (1 - easeIn) * 8.6;
    lettersY = (1 - easeIn) * 1.45;
    lettersScale = 1 + (1 - easeIn) * 2.25;
    // Dramatic foreshortened zoom-in pitch & whirlwind spin before slamming onto plaque
    lettersScaleX = lettersScale * (0.88 + easeIn * 0.12);
    lettersScaleY = lettersScale * (1.16 - easeIn * 0.16);
    lettersScaleZ = 1 + (1 - easeIn) * 1.15;
    lettersRotX = (1 - easeIn) * -0.82;
    lettersRotZ = Math.sin(u * Math.PI) * 0.32;
  } else if (t >= impactT) {
    lettersVisible = true;
    const post = t - impactT;
    // Dramatic opening squash-and-stretch on impact, then calm weighty PS1 idle flex
    const squashWave = Math.exp(-post * 3.25) * Math.sin(post * 16.5);
    const idleRamp = Math.min(1, post / 0.75);
    const idlePulse = Math.sin(post * 2.6) * 0.032 * idleRamp;
    const zBounce = Math.exp(-post * 4.5) * Math.sin(post * 18.0) * 0.38;

    lettersZ = zBounce;
    lettersY = Math.abs(squashWave) * 0.24 + Math.sin(post * 2.6) * 0.014 * idleRamp;
    lettersScale = 1 - squashWave * 0.16;
    lettersScaleX = 1 + squashWave * 0.54 + idlePulse;
    lettersScaleY = 1 - squashWave * 0.46 - idlePulse * 0.9;
    lettersScaleZ = 1 - squashWave * 0.48 + Math.cos(post * 2.6) * 0.04 * idleRamp;
    lettersRotX = -squashWave * 0.38;
    lettersRotZ = Math.sin(post * 4.6) * (0.14 * Math.exp(-post * 2.4) + 0.014);
  }

  let plaqueRecoilZ = 0;
  let plaqueRecoilRotX = 0;
  let camShakeX = 0;
  let camShakeY = 0;

  if (t >= impactT) {
    const post = t - impactT;
    if (post < 1.35) {
      const env = Math.exp(-post * 4.6);
      plaqueRecoilZ = -env * Math.cos(post * 14.5) * 0.8;
      plaqueRecoilRotX = -env * Math.cos(post * 14.0) * 0.38;
    }
    if (post < 0.75) {
      const sEnv = Math.exp(-post * 6.5);
      camShakeX = Math.sin(post * 64) * 0.26 * sEnv;
      camShakeY = Math.cos(post * 52) * 0.3 * sEnv;
    }
  }

  const justImpacted = prevT < impactT && t >= impactT;

  // One-shot 3D Cortex-chasing-Crash sprint across the stage (does NOT repeat over and over)
  const firstChaseStart = impactT + 1.05;
  const chaseDuration = 4.6;
  const chaseEnd = firstChaseStart + chaseDuration;
  let chaseActive = false;
  let chaseProgress = 0;
  if (t >= firstChaseStart && t <= chaseEnd) {
    chaseActive = true;
    chaseProgress = (t - firstChaseStart) / chaseDuration;
  }

  return {
    lettersVisible,
    lettersZ,
    lettersY,
    lettersScale,
    lettersScaleX,
    lettersScaleY,
    lettersScaleZ,
    lettersRotX,
    lettersRotZ,
    plaqueRecoilZ,
    plaqueRecoilRotX,
    camShakeX,
    camShakeY,
    justImpacted,
    chaseActive,
    chaseProgress,
  };
}

/**
 * Computes an invisible checkpoint right behind the 3rd (last) bonus token in a stage
 * so touching/passing it silently saves Crash's restart point.
 */
export function computeInvisibleCheckpointBehindToken(
  stage: Pick<StageDef, 'bonus' | 'bonusTokens' | 'platforms' | 'spawn' | 'goalX' | 'goalZ'>,
): { x: number; y: number; z: number } | null {
  if (stage.bonus) return null;
  const tokens = stage.bonusTokens;
  if (!tokens || tokens.length < BONUS_TOKENS_REQUIRED) return null;
  const lastTok = tokens[tokens.length - 1];
  const isHorizontalX =
    Math.abs((stage.goalX ?? 0) - stage.spawn.x) > Math.abs(stage.goalZ - stage.spawn.z);

  // Snap to the supporting platform right under tx/tz, or fallback to the last token's platform
  const findSurfaceY = (px: number, pz: number, fallbackY: number): number => {
    let bestY = -Infinity;
    for (const p of stage.platforms) {
      if (
        p.kind === 'moving' ||
        p.kind === 'switchBridge' ||
        Math.abs(px - p.x) > p.w * 0.5 + 0.35 ||
        Math.abs(pz - p.z) > p.d * 0.5 + 0.35
      ) {
        continue;
      }
      const top = p.y + p.h * 0.5;
      if (top <= fallbackY + 2.5 && top > bestY) {
        bestY = top;
      }
    }
    return bestY > -Infinity ? bestY : Math.max(0, fallbackY - 0.8);
  };

  const offsets = [2.6, 1.4, 0.85];
  for (const dist of offsets) {
    const tx = isHorizontalX
      ? lastTok.x + ((stage.goalX ?? 0) >= stage.spawn.x ? dist : -dist)
      : lastTok.x;
    const tz = isHorizontalX ? lastTok.z : lastTok.z - dist;
    const ty = findSurfaceY(tx, tz, lastTok.y);
    const onDirect = stage.platforms.some(
      (p) =>
        p.kind !== 'moving' &&
        p.kind !== 'switchBridge' &&
        Math.abs(tx - p.x) <= p.w * 0.5 &&
        Math.abs(tz - p.z) <= p.d * 0.5 &&
        Math.abs(p.y + p.h * 0.5 - ty) < 0.8,
    );
    if (onDirect) {
      return { x: tx, y: ty + 0.15, z: tz };
    }
  }
  return { x: lastTok.x, y: findSurfaceY(lastTok.x, lastTok.z, lastTok.y) + 0.15, z: lastTok.z };
}

/**
 * Steps the Crash 1 bonus-loss HUD drain animation where Wumpa fruits, broken crates,
 * and gained lives all count back down to 0 with falling HUD sprites.
 */
export function computeBonusLossDrainStep(params: {
  fruits: number;
  crates: number;
  lives: number;
  accum: number;
  dt: number;
  stepInterval?: number;
}): {
  nextFruits: number;
  nextCrates: number;
  nextLives: number;
  nextAccum: number;
  droppedFruit: boolean;
  droppedCrate: boolean;
  droppedLife: boolean;
  allZero: boolean;
} {
  const interval = params.stepInterval ?? 0.08;
  let { fruits, crates, lives } = params;
  let accum = params.accum + params.dt;
  let droppedFruit = false;
  let droppedCrate = false;
  let droppedLife = false;

  if (fruits > 0 || crates > 0 || lives > 0) {
    if (accum >= interval) {
      accum -= interval;
      if (fruits > 0) {
        fruits -= 1;
        droppedFruit = true;
      }
      if (crates > 0) {
        crates -= 1;
        droppedCrate = true;
      }
      if (lives > 0 && fruits <= 2 && crates <= 2) {
        lives -= 1;
        droppedLife = true;
      } else if (lives > 0 && fruits === 0 && crates === 0) {
        lives -= 1;
        droppedLife = true;
      }
    }
  }

  return {
    nextFruits: Math.max(0, fruits),
    nextCrates: Math.max(0, crates),
    nextLives: Math.max(0, lives),
    nextAccum: accum,
    droppedFruit,
    droppedCrate,
    droppedLife,
    allZero: fruits <= 0 && crates <= 0 && lives <= 0,
  };
}

export function computeDrowningDeathState(
  elapsedSec: number,
  durationSec = DEATH_SEQUENCE_DURATIONS.drowning,
): {
  phase: 'splash' | 'flail' | 'submerge';
  bodyYOffset: number;
  armFlail: number;
  ringScale: number;
  ringVisible: boolean;
  bubblesVisible: boolean;
  bodyVisible: boolean;
} {
  const t = Math.max(0, Math.min(durationSec, Number.isFinite(elapsedSec) ? elapsedSec : 0));
  if (t < 0.35) {
    const u = t / 0.35;
    return {
      phase: 'splash',
      bodyYOffset: -0.15 - u * 0.55,
      armFlail: Math.sin(t * 26) * 0.65,
      ringScale: 0.6 + u * 1.4,
      ringVisible: true,
      bubblesVisible: false,
      bodyVisible: true,
    };
  }
  if (t < 2.35) {
    const wt = t - 0.35;
    // Panicked bobbing at chest depth while flailing both arms above water
    const bob = Math.sin(wt * 7.2) * 0.24 - wt * 0.14;
    return {
      phase: 'flail',
      bodyYOffset: -0.7 + bob,
      armFlail: Math.sin(wt * 28) * 0.85,
      ringScale: 0.7 + ((wt * 1.4) % 1) * 1.5,
      ringVisible: true,
      bubblesVisible: true,
      bodyVisible: true,
    };
  }
  const st = Math.min(1, (t - 2.35) / Math.max(0.4, durationSec - 2.35));
  return {
    phase: 'submerge',
    bodyYOffset: -0.98 - st * 1.65,
    armFlail: Math.sin(t * 18) * 0.35,
    ringScale: 0.8 + ((st * 2.2) % 1) * 1.1,
    ringVisible: st < 0.75,
    bubblesVisible: true,
    bodyVisible: st < 0.55,
  };
}

export function computeCondorPose(
  baseX: number,
  baseY: number,
  elapsedSec: number,
  speed = 2.2,
  phase = 0,
  range = 4.2,
): {
  x: number;
  y: number;
  dir: 1 | -1;
  wingFlap: number;
  bodyPitch: number;
} {
  const t = elapsedSec * speed + phase;
  const x = baseX + Math.sin(t) * range;
  const dir: 1 | -1 = Math.cos(t) >= 0 ? 1 : -1;
  const y = baseY + Math.sin(t * 2.0) * 0.52;
  const wingFlap = Math.sin(elapsedSec * 12.5 + phase) * 0.65;
  const bodyPitch = Math.cos(t * 2.0) * 0.14;
  return { x, y, dir, wingFlap, bodyPitch };
}

export function computeSpikeRollerPose(
  baseX: number,
  baseY: number,
  baseZ: number,
  elapsedSec: number,
  speed = 2.0,
  phase = 0,
  range = 1.4,
  axis: 'x' | 'y' | 'z' = 'x',
): {
  x: number;
  y: number;
  z: number;
  spinAngle: number;
} {
  const t = elapsedSec * speed + phase;
  const offset = Math.sin(t) * range;
  return {
    x: baseX + (axis === 'x' ? offset : 0),
    y: baseY + (axis === 'y' ? offset : 0),
    z: axis === 'z' ? baseZ - (1 - Math.sin(t)) * 0.5 * range : baseZ,
    spinAngle: elapsedSec * 7.8 + phase,
  };
}

export function doesSpikeRollerHitPlayer(
  playerX: number,
  playerY: number,
  playerZ: number,
  rollerX: number,
  rollerY: number,
  rollerZ: number,
): boolean {
  return (
    Math.abs(playerX - rollerX) <= 0.86 &&
    Math.abs(playerZ - rollerZ) <= 0.78 &&
    playerY + 1.45 >= rollerY - 0.52 &&
    playerY <= rollerY + 0.65
  );
}

export function doesCeilingSpikeHitPlayer(
  playerX: number,
  playerY: number,
  playerZ: number,
  mountX: number,
  mountY: number,
  mountZ: number,
  spanW = 4.2,
  dropLen = 1.25,
): boolean {
  return (
    Math.abs(playerX - mountX) <= spanW * 0.5 + 0.15 &&
    Math.abs(playerZ - mountZ) <= 0.85 &&
    playerY + 1.55 >= mountY - dropLen &&
    playerY <= mountY + 0.15
  );
}

export function computeStormyPitLimit(
  playerX: number,
  platforms: ReadonlyArray<{ x: number; y: number; h: number; w: number; moveAxis?: 'x' | 'y' | 'z'; moveAmp?: number }>,
): number {
  let minTopY = Infinity;
  for (const p of platforms) {
    if (Math.abs(p.x - playerX) <= p.w * 0.5 + 24) {
      const ampY = p.moveAxis === 'y' ? Math.abs(p.moveAmp ?? 0) : 0;
      minTopY = Math.min(minTopY, p.y + p.h * 0.5 - ampY);
    }
  }
  if (!Number.isFinite(minTopY)) return -8.5;
  return minTopY - 8.5;
}

export const ROAD_TO_NOWHERE_CHEAT_CODE = 'ROAD';
export const ROAD_TO_NOWHERE_STORAGE_KEY = 'bandicoot-road-to-nowhere-unlocked-v1';

export interface RoadBridgeSpan {
  id: string;
  zMax: number;
  zMin: number;
  deckY: number;
}

export const ROAD_ROPE_OFFSET_X = 2.05;
export const ROAD_ROPE_HEIGHT_ABOVE_DECK = 0.72;
export const ROAD_ROPE_SAG = 0.16;
export const ROAD_ROPE_HALF_WIDTH = 0.34;

export const ROAD_BRIDGE_SPANS: readonly RoadBridgeSpan[] = [
  { id: 'rtn-span1', zMax: -5.0, zMin: -54.0, deckY: 0 },
  { id: 'rtn-span2', zMax: -64.0, zMin: -124.0, deckY: 0.6 },
  { id: 'rtn-span3', zMax: -136.0, zMin: -206.0, deckY: -0.4 },
  { id: 'rtn-span4', zMax: -218.0, zMin: -278.0, deckY: 1.0 },
  { id: 'rtn-span5', zMax: -290.0, zMin: -332.0, deckY: 1.0 },
];

export function getRoadRopeSurfaceY(span: RoadBridgeSpan, z: number): number {
  const len = Math.max(0.1, span.zMax - span.zMin);
  const u = Math.max(0, Math.min(1, (span.zMax - z) / len));
  return span.deckY + ROAD_ROPE_HEIGHT_ABOVE_DECK - Math.sin(u * Math.PI) * ROAD_ROPE_SAG;
}

export function findRoadToNowhereRopeSupport(
  playerX: number,
  playerY: number,
  prevY: number,
  playerZ: number,
  velY: number,
  wasGroundedOnRope: boolean,
  spans: readonly RoadBridgeSpan[] = ROAD_BRIDGE_SPANS,
): { onRope: boolean; ropeY: number; railX: number } {
  if (velY > 0.05) {
    return { onRope: false, ropeY: 0, railX: 0 };
  }
  const snapDown = wasGroundedOnRope ? 0.18 : 0.08;
  for (const span of spans) {
    if (playerZ > span.zMax + 0.18 || playerZ < span.zMin - 0.18) continue;
    const ropeY = getRoadRopeSurfaceY(span, playerZ);
    for (const side of [-1, 1] as const) {
      const railX = side * ROAD_ROPE_OFFSET_X;
      if (Math.abs(playerX - railX) <= ROAD_ROPE_HALF_WIDTH) {
        if (prevY >= ropeY - 0.38 && playerY <= ropeY + snapDown) {
          return { onRope: true, ropeY, railX };
        }
      }
    }
  }
  return { onRope: false, ropeY: 0, railX: 0 };
}

export function computeGroundFrictionDamping(platformKind?: string): number {
  return platformKind === 'ice' ? 1.75 : 14;
}

export function computeCrumbleShakeSeconds(stageId: StageId, platformKind?: string): number {
  if (platformKind === 'hollow') return 0.02;
  if (stageId === 'road-to-nowhere') return 0.34;
  if (stageId === 'stormy-ascent') return 0.86;
  return 0.72;
}

export function isHollowPlankCenterGap(
  playerX: number,
  platX: number,
  platW: number,
): boolean {
  return Math.abs(playerX - platX) <= platW * 0.42;
}

export function isEnemyInvulnerableToPlayer(kind: EnemyKind): boolean {
  return kind === 'boar';
}

export function resolveTurtleStompOutcome(
  stageId: StageId,
  alreadyFlipped: boolean,
): { action: 'flip_bounce' | 'ko'; bounceVelocity: number } {
  if (stageId === 'road-to-nowhere' || alreadyFlipped) {
    return {
      action: 'flip_bounce',
      bounceVelocity: BOUNCE_CRATE_VELOCITY * 1.12,
    };
  }
  return {
    action: 'ko',
    bounceVelocity: JUMP_VELOCITY * 0.85,
  };
}
export interface SpecialEnemyCycle {
  phase: 'idle' | 'telegraph' | 'attack' | 'recover';
  armored: boolean;
  ringActive: boolean;
  ringRadius: number;
  jumpY: number;
  slideOffsetFactor: number;
  spinAngle: number;
}

/**
 * Pure deterministic AI cycle helper for the 6 bespoke biome enemies:
 * - yeti: leaps and ground-slams an expanding icy shockwave ring
 * - frostPenguin: crouches to telegraph, then belly-slides rapidly across ice
 * - cloudKnight: swoops forward behind a raised golden shield, then opens up
 * - windSprite: bobs and pulses a knockback gust ring over sky gaps
 * - crystalGolem: armored slam flash followed by vulnerable core recovery
 * - geodeBeetle: curls into a spinning crystal wheel rolling along ledges
 */
export function computeSpecialEnemyCycle(
  kind: 'yeti' | 'frostPenguin' | 'cloudKnight' | 'windSprite' | 'crystalGolem' | 'geodeBeetle',
  timeSeconds: number,
  speed = 1.0,
  phaseOffset = 0,
): SpecialEnemyCycle {
  const period =
    kind === 'yeti' ? 3.2 :
    kind === 'frostPenguin' ? 2.8 :
    kind === 'cloudKnight' ? 3.0 :
    kind === 'windSprite' ? 2.9 :
    kind === 'crystalGolem' ? 3.1 : 2.5;
  const rate = Math.max(0.45, speed * 0.42);
  const t = (((timeSeconds * rate + phaseOffset) % period) + period) % period;
  const u = t / period;

  if (kind === 'yeti') {
    if (u < 0.36) return { phase: 'idle', armored: false, ringActive: false, ringRadius: 0, jumpY: 0, slideOffsetFactor: 0, spinAngle: 0 };
    if (u < 0.56) {
      const lu = (u - 0.36) / 0.2;
      return { phase: 'telegraph', armored: false, ringActive: false, ringRadius: 0, jumpY: Math.sin(lu * Math.PI) * 1.85, slideOffsetFactor: 0, spinAngle: 0 };
    }
    if (u < 0.86) {
      const ru = (u - 0.56) / 0.3;
      return { phase: 'attack', armored: true, ringActive: true, ringRadius: 1.0 + ru * 3.8, jumpY: 0, slideOffsetFactor: 0, spinAngle: 0 };
    }
    return { phase: 'recover', armored: false, ringActive: false, ringRadius: 0, jumpY: 0, slideOffsetFactor: 0, spinAngle: 0 };
  }

  if (kind === 'frostPenguin') {
    if (u < 0.28) return { phase: 'idle', armored: false, ringActive: false, ringRadius: 0, jumpY: 0, slideOffsetFactor: Math.sin(u * Math.PI * 4) * 0.08, spinAngle: 0 };
    if (u < 0.42) return { phase: 'telegraph', armored: false, ringActive: false, ringRadius: 0, jumpY: 0, slideOffsetFactor: 0, spinAngle: 0 };
    if (u < 0.78) {
      const su = (u - 0.42) / 0.36;
      return { phase: 'attack', armored: false, ringActive: false, ringRadius: 0, jumpY: 0, slideOffsetFactor: Math.sin(su * Math.PI) * (Math.floor((timeSeconds * rate + phaseOffset) / period) % 2 === 0 ? 1 : -1), spinAngle: 0 };
    }
    return { phase: 'recover', armored: false, ringActive: false, ringRadius: 0, jumpY: 0, slideOffsetFactor: 0, spinAngle: 0 };
  }

  if (kind === 'cloudKnight') {
    if (u < 0.3) return { phase: 'idle', armored: false, ringActive: false, ringRadius: 0, jumpY: Math.sin(timeSeconds * 3.2) * 0.22, slideOffsetFactor: 0, spinAngle: 0 };
    if (u < 0.46) return { phase: 'telegraph', armored: true, ringActive: false, ringRadius: 0, jumpY: 0.45, slideOffsetFactor: 0, spinAngle: 0 };
    if (u < 0.76) {
      const cu = (u - 0.46) / 0.3;
      return { phase: 'attack', armored: true, ringActive: false, ringRadius: 0, jumpY: 0.28, slideOffsetFactor: Math.sin(cu * Math.PI * 2), spinAngle: 0 };
    }
    return { phase: 'recover', armored: false, ringActive: false, ringRadius: 0, jumpY: 0.1, slideOffsetFactor: 0, spinAngle: 0 };
  }

  if (kind === 'windSprite') {
    if (u < 0.4) return { phase: 'idle', armored: false, ringActive: false, ringRadius: 0, jumpY: Math.sin(timeSeconds * 3.5) * 0.45, slideOffsetFactor: 0, spinAngle: timeSeconds * 4.5 };
    if (u < 0.54) return { phase: 'telegraph', armored: false, ringActive: false, ringRadius: 0, jumpY: 0.65, slideOffsetFactor: 0, spinAngle: timeSeconds * 9.5 };
    if (u < 0.85) {
      const gu = (u - 0.54) / 0.31;
      return { phase: 'attack', armored: false, ringActive: true, ringRadius: 0.9 + gu * 3.5, jumpY: 0.5, slideOffsetFactor: 0, spinAngle: timeSeconds * 14.0 };
    }
    return { phase: 'recover', armored: false, ringActive: false, ringRadius: 0, jumpY: 0.2, slideOffsetFactor: 0, spinAngle: timeSeconds * 4.5 };
  }

  if (kind === 'crystalGolem') {
    if (u < 0.34) return { phase: 'idle', armored: false, ringActive: false, ringRadius: 0, jumpY: 0, slideOffsetFactor: 0, spinAngle: 0 };
    if (u < 0.52) return { phase: 'telegraph', armored: true, ringActive: false, ringRadius: 0, jumpY: 0.3, slideOffsetFactor: 0, spinAngle: 0 };
    if (u < 0.8) {
      const gu = (u - 0.52) / 0.28;
      return { phase: 'attack', armored: true, ringActive: true, ringRadius: 1.0 + gu * 3.2, jumpY: 0, slideOffsetFactor: 0, spinAngle: 0 };
    }
    return { phase: 'recover', armored: false, ringActive: false, ringRadius: 0, jumpY: 0, slideOffsetFactor: 0, spinAngle: 0 };
  }

  // geodeBeetle: curls into a spinning magenta crystal wheel and rolls back & forth
  const rolling = u >= 0.22 && u < 0.82;
  return {
    phase: rolling ? 'attack' : u < 0.22 ? 'telegraph' : 'recover',
    armored: false,
    ringActive: false,
    ringRadius: 0,
    jumpY: 0,
    slideOffsetFactor: Math.sin(timeSeconds * Math.max(1.2, speed * 0.72) + phaseOffset),
    spinAngle: rolling ? timeSeconds * 14.0 : 0,
  };
}

export const PROGRESS_STORAGE_KEY = 'bandicoot-progress-v1';
export const OPTIONS_STORAGE_KEY = 'bandicoot-options-v1';

export const DEFAULT_GAME_OPTIONS: GameOptions = {
  ps1Dither: true,
  vertexJitter: true,
  crtScanlines: true,
  cameraShake: true,
  muted: false,
  touchControls: 'auto',
  perfMode: 'auto',
};

export const MAIN_CAMPAIGN_STAGE_ORDER: readonly StageId[] = [
  'ch1-level',
  'ch1-boss',
  'ch2-level',
  'ch2-boss',
  'ch3-level',
  'ch3-boss',
  'ch4-level',
  'ch4-boss',
  'toxic-level',
  'toxic-boss',
  'ch5-level',
  'ch5-boss',
];

export const STAGE_RELIC_TARGETS: Record<StageId, StageRelicTargets> = {
  'ch1-level': { platinum: 108, gold: 142, sapphire: 192 },
  'ch1-boss': { platinum: 18, gold: 28, sapphire: 45 },
  'ch2-level': { platinum: 122, gold: 158, sapphire: 212 },
  'ch2-boss': { platinum: 22, gold: 34, sapphire: 52 },
  'ch3-level': { platinum: 116, gold: 152, sapphire: 204 },
  'ch3-boss': { platinum: 28, gold: 42, sapphire: 62 },
  'ch4-level': { platinum: 120, gold: 156, sapphire: 210 },
  'ch4-boss': { platinum: 36, gold: 52, sapphire: 78 },
  'toxic-level': { platinum: 124, gold: 160, sapphire: 214 },
  'toxic-boss': { platinum: 38, gold: 55, sapphire: 82 },
  'ch5-level': { platinum: 128, gold: 165, sapphire: 220 },
  'ch5-boss': { platinum: 34, gold: 50, sapphire: 74 },
  'stormy-ascent': { platinum: 78, gold: 105, sapphire: 145 },
  'road-to-nowhere': { platinum: 64, gold: 88, sapphire: 125 },
  'bonus-tawna': { platinum: 18, gold: 28, sapphire: 42 },
  'bonus-brio': { platinum: 20, gold: 30, sapphire: 46 },
  'bonus-cortex': { platinum: 22, gold: 32, sapphire: 48 },
  'side-coconut-run': { platinum: 72, gold: 96, sapphire: 132 },
  'side-slime-lab': { platinum: 70, gold: 94, sapphire: 130 },
  'side-shadow-keep': { platinum: 68, gold: 92, sapphire: 128 },
};

export function relicRank(tier: RelicTier | undefined): number {
  switch (tier) {
    case 'platinum':
      return 3;
    case 'gold':
      return 2;
    case 'sapphire':
      return 1;
    default:
      return 0;
  }
}

export function computeRelicTier(stageId: StageId, elapsedSeconds: number): RelicTier {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 0) return 'none';
  const target = STAGE_RELIC_TARGETS[stageId];
  if (!target) return 'none';
  if (elapsedSeconds <= target.platinum) return 'platinum';
  if (elapsedSeconds <= target.gold) return 'gold';
  if (elapsedSeconds <= target.sapphire) return 'sapphire';
  return 'none';
}

export function formatRelicClock(seconds: number | null | undefined): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) {
    return '0:00:00';
  }
  const totalCs = Math.round(seconds * 100);
  const mins = Math.floor(totalCs / 6000);
  const remSec = Math.floor((totalCs % 6000) / 100);
  const cs = totalCs % 100;
  return `${mins}:${String(remSec).padStart(2, '0')}:${String(cs).padStart(2, '0')}`;
}

export function resolveContinueStageId(
  progress: ProgressMap,
  orderedMainStageIds: readonly StageId[] = MAIN_CAMPAIGN_STAGE_ORDER,
): StageId | null {
  const hasAnyProgress = Object.values(progress).some(
    (entry) => Boolean(entry?.cleared || entry?.gemEarned || entry?.bestTime != null),
  );
  if (!hasAnyProgress || orderedMainStageIds.length === 0) return null;
  for (const id of orderedMainStageIds) {
    if (!progress[id]?.cleared) return id;
  }
  return orderedMainStageIds[orderedMainStageIds.length - 1] ?? null;
}

export function resolveStageMusicTheme(stage: Pick<StageDef, 'kind' | 'theme'>): MusicTheme {
  return stage.kind === 'boss' ? 'boss' : stage.theme;
}

export const POST_GAME_TURBO_STORAGE_KEY = 'bandicoot-postgame-turbo-v1';
export const BASE_PLAYER_MOVE_SPEED = 9.5;
export const POST_GAME_TURBO_MULTIPLIER = 1.25;

export function computePlayerMoveSpeed(
  turboMode: boolean,
  baseSpeed = BASE_PLAYER_MOVE_SPEED,
): number {
  return turboMode ? baseSpeed * POST_GAME_TURBO_MULTIPLIER : baseSpeed;
}

export const BONUS_STAGE_IDS: readonly StageId[] = [
  'bonus-tawna',
  'bonus-brio',
  'bonus-cortex',
];

export const SECRET_STAGE_IDS: readonly StageId[] = [
  'stormy-ascent',
  'road-to-nowhere',
];

export const MAIN_BOSS_STAGE_IDS: readonly StageId[] = [
  'ch1-boss',
  'ch2-boss',
  'ch3-boss',
  'ch4-boss',
  'toxic-boss',
  'ch5-boss',
];

export const POSTGAME_SIDE_STAGE_IDS: readonly StageId[] = [
  'side-coconut-run',
  'side-slime-lab',
  'side-shadow-keep',
];

export const MAIN_PLATFORMER_STAGE_IDS: readonly StageId[] = [
  'ch1-level',
  'ch2-level',
  'ch3-level',
  'ch4-level',
  'toxic-level',
  'ch5-level',
];

export function isCampaignCompleted(progress: ProgressMap): boolean {
  return Boolean(progress['ch5-boss']?.cleared);
}

export interface PostGameMasterySummary {
  campaignCompleted: boolean;
  mainClearedCount: number;
  mainTotalCount: number;
  mainGemsCount: number;
  mainGemsTotal: number;
  mainRelicsCount: number;
  mainRelicsTotal: number;
  goldOrBetterCount: number;
  platinumCount: number;
  secretsClearedCount: number;
  secretsTotalCount: number;
  sideClearedCount: number;
  sideTotalCount: number;
  completionPct: number;
  nextGemStageId: StageId | null;
  nextRelicStageId: StageId | null;
  nextSecretStageId: StageId | null;
  nextSideStageId: StageId | null;
  nextBossStageId: StageId;
}

export function computePostGameMastery(
  progress: ProgressMap,
  secrets: { stormyUnlocked: boolean; roadUnlocked: boolean } = {
    stormyUnlocked: false,
    roadUnlocked: false,
  },
): PostGameMasterySummary {
  const mainTotalCount = MAIN_CAMPAIGN_STAGE_ORDER.length;
  const mainGemsTotal = MAIN_CAMPAIGN_STAGE_ORDER.length;
  const mainRelicsTotal = MAIN_CAMPAIGN_STAGE_ORDER.length;
  const secretsTotalCount = SECRET_STAGE_IDS.length;

  let mainClearedCount = 0;
  let mainGemsCount = 0;
  let mainRelicsCount = 0;
  let goldOrBetterCount = 0;
  let platinumCount = 0;

  for (const id of MAIN_CAMPAIGN_STAGE_ORDER) {
    const stat = progress[id];
    if (stat?.cleared) mainClearedCount += 1;
    if (stat?.gemEarned) mainGemsCount += 1;
    const rank = relicRank(stat?.relic);
    if (rank >= 1) mainRelicsCount += 1;
    if (rank >= 2) goldOrBetterCount += 1;
    if (rank >= 3) platinumCount += 1;
  }

  let secretsClearedCount = 0;
  let secretExtras = 0;
  for (const sid of SECRET_STAGE_IDS) {
    const stat = progress[sid];
    if (stat?.cleared) {
      secretsClearedCount += 1;
      secretExtras += 1;
    }
    if (stat?.gemEarned) {
      secretExtras += 1;
    }
  }

  // Classic Bandicoot percentage: up to 100% across main clears + gems + relics, plus +5% for secret mastery (up to 105%)
  const mainScore = mainClearedCount + mainGemsCount + mainRelicsCount;
  const basePct = Math.round((mainScore / (mainTotalCount * 3)) * 100);
  const bonusPct = Math.min(5, Math.round((secretExtras / (secretsTotalCount * 2)) * 5));
  const completionPct = basePct + bonusPct;

  const nextGemStageId =
    MAIN_PLATFORMER_STAGE_IDS.find((id) => !progress[id]?.gemEarned) ??
    (secrets.stormyUnlocked && !progress['stormy-ascent']?.gemEarned
      ? 'stormy-ascent'
      : secrets.roadUnlocked && !progress['road-to-nowhere']?.gemEarned
        ? 'road-to-nowhere'
        : null);

  // Encourage players toward at least Sapphire first, then upgrading to Gold Relics
  const nextRelicStageId =
    MAIN_CAMPAIGN_STAGE_ORDER.find((id) => relicRank(progress[id]?.relic) < 1) ??
    MAIN_CAMPAIGN_STAGE_ORDER.find((id) => relicRank(progress[id]?.relic) < 2) ??
    MAIN_CAMPAIGN_STAGE_ORDER.find((id) => relicRank(progress[id]?.relic) < 3) ??
    null;

  const unlockedSecrets: StageId[] = [
    ...(secrets.stormyUnlocked ? (['stormy-ascent'] as const) : []),
    ...(secrets.roadUnlocked ? (['road-to-nowhere'] as const) : []),
  ];
  const nextSecretStageId =
    unlockedSecrets.find((id) => !progress[id]?.cleared) ??
    unlockedSecrets.find((id) => !progress[id]?.gemEarned) ??
    unlockedSecrets[0] ??
    null;

  let sideClearedCount = 0;
  for (const sid of POSTGAME_SIDE_STAGE_IDS) {
    if (progress[sid]?.cleared) {
      sideClearedCount += 1;
    }
  }
  const sideTotalCount = POSTGAME_SIDE_STAGE_IDS.length;
  const nextSideStageId =
    POSTGAME_SIDE_STAGE_IDS.find((id) => !progress[id]?.cleared) ??
    POSTGAME_SIDE_STAGE_IDS.find((id) => !progress[id]?.gemEarned) ??
    POSTGAME_SIDE_STAGE_IDS[0] ??
    null;

  const nextBossStageId =
    MAIN_BOSS_STAGE_IDS.find((id) => relicRank(progress[id]?.relic) < 2) ?? 'ch1-boss';

  return {
    campaignCompleted: isCampaignCompleted(progress),
    mainClearedCount,
    mainTotalCount,
    mainGemsCount,
    mainGemsTotal,
    mainRelicsCount,
    mainRelicsTotal,
    goldOrBetterCount,
    platinumCount,
    secretsClearedCount,
    secretsTotalCount,
    sideClearedCount,
    sideTotalCount,
    completionPct,
    nextGemStageId,
    nextRelicStageId,
    nextSecretStageId,
    nextSideStageId,
    nextBossStageId,
  };
}

export function parseSavedOptions(raw: string | null): GameOptions {
  if (!raw) return { ...DEFAULT_GAME_OPTIONS };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...DEFAULT_GAME_OPTIONS };
    }
    const obj = parsed as Record<string, unknown>;
    const tc = obj.touchControls;
    const touchControls: TouchControlsMode =
      tc === 'on' || tc === 'off' || tc === 'auto' ? tc : DEFAULT_GAME_OPTIONS.touchControls;
    const perfMode: PerfMode = isPerfMode(obj.perfMode)
      ? obj.perfMode
      : DEFAULT_GAME_OPTIONS.perfMode;
    return {
      ps1Dither: typeof obj.ps1Dither === 'boolean' ? obj.ps1Dither : DEFAULT_GAME_OPTIONS.ps1Dither,
      vertexJitter:
        typeof obj.vertexJitter === 'boolean' ? obj.vertexJitter : DEFAULT_GAME_OPTIONS.vertexJitter,
      crtScanlines:
        typeof obj.crtScanlines === 'boolean' ? obj.crtScanlines : DEFAULT_GAME_OPTIONS.crtScanlines,
      cameraShake:
        typeof obj.cameraShake === 'boolean' ? obj.cameraShake : DEFAULT_GAME_OPTIONS.cameraShake,
      muted: typeof obj.muted === 'boolean' ? obj.muted : DEFAULT_GAME_OPTIONS.muted,
      touchControls,
      perfMode,
    };
  } catch {
    return { ...DEFAULT_GAME_OPTIONS };
  }
}

function isEarnedRelic(val: unknown): val is EarnedRelic {
  return val === 'sapphire' || val === 'gold' || val === 'platinum';
}

export function parseSavedProgress(raw: string | null): ProgressMap {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: ProgressMap = {};
    for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (!val || typeof val !== 'object' || Array.isArray(val)) continue;
      const entry = val as Record<string, unknown>;
      const cleared = Boolean(entry.cleared);
      const gemEarned = Boolean(entry.gemEarned);
      const bt = entry.bestTime;
      const bestTime =
        typeof bt === 'number' && Number.isFinite(bt) && bt >= 0 ? bt : null;
      const relic = isEarnedRelic(entry.relic) ? entry.relic : undefined;
      if (cleared || gemEarned || bestTime !== null || relic) {
        out[key as StageId] = {
          cleared,
          gemEarned,
          bestTime,
          ...(relic ? { relic } : {}),
        } satisfies StageProgress;
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function mergeStageProgress(
  prev: ProgressMap,
  stageId: StageId,
  gemEarned: boolean,
  elapsedSeconds: number,
  awardRelic = true,
): ProgressMap {
  const cur = prev[stageId];
  const validElapsed =
    Number.isFinite(elapsedSeconds) && elapsedSeconds >= 0 ? elapsedSeconds : null;
  const bestTime =
    cur?.bestTime != null && validElapsed != null
      ? Math.min(cur.bestTime, validElapsed)
      : cur?.bestTime ?? validElapsed;
  const runRelic =
    awardRelic && validElapsed != null ? computeRelicTier(stageId, validElapsed) : 'none';
  const curRelic: RelicTier = cur?.relic ?? 'none';
  const highestRelic: RelicTier =
    relicRank(runRelic) >= relicRank(curRelic) ? runRelic : curRelic;
  return {
    ...prev,
    [stageId]: {
      cleared: true,
      gemEarned: Boolean(cur?.gemEarned || gemEarned),
      bestTime,
      ...(highestRelic !== 'none' ? { relic: highestRelic } : {}),
    },
  };
}

export const FIXED_TIMESTEP_SECONDS = 1 / 60;
export const MAX_FIXED_STEPS_PER_FRAME = 4;

export function stepFixedAccumulator(
  accumulator: number,
  frameDt: number,
  step = FIXED_TIMESTEP_SECONDS,
  maxSteps = MAX_FIXED_STEPS_PER_FRAME,
): { steps: number; remainder: number } {
  const safeDt = clampDt(frameDt);
  const safeAccum = Number.isFinite(accumulator) && accumulator >= 0 ? accumulator : 0;
  let total = safeAccum + safeDt;
  let steps = 0;
  while (total >= step && steps < maxSteps) {
    total -= step;
    steps += 1;
  }
  if (steps >= maxSteps && total >= step) {
    total = total % step;
  }
  return { steps, remainder: Math.max(0, total) };
}

export const RIPPER_ROO_PAD_COORDS = [-5.6, 0, 5.6] as const;
export const RIPPER_ROO_TNT_BLAST_RADIUS = TNT_EXPLOSION_RADIUS + 2.35;

export interface RipperRooCycleConfig {
  comboCount: number;
  hopDuration: number;
  windupSeconds: number;
  vulnerableSeconds: number;
  squashHitRadius: number;
  dropNitro: boolean;
  maxActiveTntCrates: number;
}

export function computeRipperRooCycleConfig(phaseNum: number): RipperRooCycleConfig {
  const safePhase = Math.max(1, Math.min(3, Math.floor(phaseNum)));
  return {
    comboCount: safePhase >= 3 ? 3 : 2,
    hopDuration: Math.max(0.84, 1.08 - safePhase * 0.08),
    windupSeconds: 0.66,
    vulnerableSeconds: 3.85,
    squashHitRadius: 1.12,
    dropNitro: false,
    maxActiveTntCrates: 3,
  };
}

export function isRipperRooCaughtInTnt(
  bossX: number,
  bossZ: number,
  tntX: number,
  tntZ: number,
): boolean {
  const dx = bossX - tntX;
  const dz = bossZ - tntZ;
  return dx * dx + dz * dz <= RIPPER_ROO_TNT_BLAST_RADIUS * RIPPER_ROO_TNT_BLAST_RADIUS;
}

