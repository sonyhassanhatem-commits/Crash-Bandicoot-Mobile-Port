import type { CrateDef, CrateKind, ProgressMap, RelicTier, StageDef, StageId } from './types';
import {
  STAGE_RELIC_TARGETS,
  computeRelicTier,
  resolveActiveCameraZone,
} from './rules';

export function isTimeTrialStageType(def: Pick<StageDef, 'kind' | 'bonus'>): boolean {
  return def.kind === 'platformer' && !def.bonus;
}

export function isTimeTrialEligibleStage(
  def: Pick<StageDef, 'id' | 'kind' | 'bonus'>,
  clearedOrProgress?: boolean | { cleared?: boolean },
): boolean {
  if (!isTimeTrialStageType(def)) return false;
  if (clearedOrProgress === undefined) return true;
  if (typeof clearedOrProgress === 'boolean') return clearedOrProgress;
  return Boolean(clearedOrProgress.cleared);
}

export function isTimeTrialUnlockedForStage(
  def: Pick<StageDef, 'id' | 'kind' | 'bonus'>,
  progress: ProgressMap,
): boolean {
  return isTimeTrialEligibleStage(def, Boolean(progress[def.id]?.cleared));
}

export function mapCrateToTimeTrialBonus(kind: CrateKind): 0 | 1 | 2 | 3 {
  switch (kind) {
    case 'wood':
      return 1;
    case 'wumpa':
      return 2;
    case 'bounce':
    case 'hidden':
      return 3;
    case 'time1':
      return 1;
    case 'time2':
      return 2;
    case 'time3':
      return 3;
    default:
      return 0;
  }
}

/**
 * Selects only a balanced subset (~35-40%) of breakable crates to convert into
 * Time Crates during Time Trial so players still navigate normal crates too.
 */
export function assignTimeTrialCrateBonuses(
  crates: ReadonlyArray<Pick<CrateDef, 'id' | 'kind'>>,
  skipIds?: ReadonlySet<string>,
): Map<string, 0 | 1 | 2 | 3> {
  const result = new Map<string, 0 | 1 | 2 | 3>();
  const eligibleIds: Array<{ id: string; maxBonus: 1 | 2 | 3 }> = [];
  let eligIdx = 0;

  for (const c of crates) {
    if (skipIds?.has(c.id)) {
      result.set(c.id, 0);
      continue;
    }
    if (c.kind === 'time1' || c.kind === 'time2' || c.kind === 'time3') {
      result.set(c.id, mapCrateToTimeTrialBonus(c.kind));
      continue;
    }
    const maxBonus = mapCrateToTimeTrialBonus(c.kind);
    if (maxBonus === 0) {
      result.set(c.id, 0);
      continue;
    }

    eligibleIds.push({ id: c.id, maxBonus });
    let convert = false;
    if (maxBonus === 3) {
      convert = eligIdx % 2 === 1;
    } else if (maxBonus === 2) {
      convert = eligIdx % 3 === 1;
    } else {
      convert = eligIdx % 3 === 2;
    }
    result.set(c.id, convert ? maxBonus : 0);
    eligIdx++;
  }

  // Ensure every stage with eligible crates gets at least 1 Time Crate
  if (eligibleIds.length > 0) {
    let convertedCount = 0;
    for (const item of eligibleIds) {
      if ((result.get(item.id) ?? 0) > 0) convertedCount++;
    }
    if (convertedCount === 0) {
      const first = eligibleIds[0];
      result.set(first.id, first.maxBonus);
    }
  }

  return result;
}

export function bonusToTimeCrateKind(bonus: 1 | 2 | 3): 'time1' | 'time2' | 'time3' {
  if (bonus === 1) return 'time1';
  if (bonus === 2) return 'time2';
  return 'time3';
}

export function getStopwatchSpawnPosition(
  def: Pick<StageDef, 'spawn' | 'platforms' | 'cameraZones'> & {
    crates?: ReadonlyArray<{ x: number; z: number }>;
    fruits?: ReadonlyArray<{ x: number; z: number }>;
  },
): { x: number; y: number; z: number } {
  const zone = resolveActiveCameraZone(def.spawn.x, def.spawn.z, def.cameraZones);
  const isSide2d = zone?.mode === 'side2d';
  const dir2d = zone?.dir2d ?? 1;

  const candidates: Array<{ x: number; z: number }> = isSide2d
    ? [
        { x: def.spawn.x + dir2d * 2.25, z: def.spawn.z },
        { x: def.spawn.x + dir2d * 1.75, z: def.spawn.z },
        { x: def.spawn.x + dir2d * 2.8, z: def.spawn.z },
      ]
    : [
        { x: def.spawn.x - 1.85, z: def.spawn.z - 1.65 },
        { x: def.spawn.x + 1.85, z: def.spawn.z - 1.65 },
        { x: def.spawn.x - 1.6, z: def.spawn.z - 0.85 },
        { x: def.spawn.x + 1.6, z: def.spawn.z - 0.85 },
        { x: def.spawn.x, z: def.spawn.z - 2.35 },
      ];

  const findFloorTopY = (cx: number, cz: number): number | null => {
    let bestTopY: number | null = null;
    for (const p of def.platforms) {
      if (p.kind === 'switchBridge') continue;
      const hw = p.w * 0.5;
      const hd = p.d * 0.5;
      if (Math.abs(cx - p.x) <= hw - 0.5 && Math.abs(cz - p.z) <= hd - 0.5) {
        const topY = p.y + p.h * 0.5;
        if (bestTopY === null || topY > bestTopY) {
          bestTopY = topY;
        }
      }
    }
    return bestTopY;
  };

  const isSpotClearOfItems = (cx: number, cz: number): boolean => {
    if (def.crates) {
      for (const c of def.crates) {
        if (Math.hypot(cx - c.x, cz - c.z) < 1.25) return false;
      }
    }
    if (def.fruits) {
      for (const f of def.fruits) {
        if (Math.hypot(cx - f.x, cz - f.z) < 1.15) return false;
      }
    }
    return true;
  };

  for (const cand of candidates) {
    const floorY = findFloorTopY(cand.x, cand.z);
    if (floorY !== null && isSpotClearOfItems(cand.x, cand.z)) {
      return { x: cand.x, y: floorY + 0.96, z: cand.z };
    }
  }

  for (const cand of candidates) {
    const floorY = findFloorTopY(cand.x, cand.z);
    if (floorY !== null) {
      return { x: cand.x, y: floorY + 0.96, z: cand.z };
    }
  }

  const dx = isSide2d ? dir2d * 1.9 : 0;
  const dz = isSide2d ? 0 : -1.9;
  return {
    x: def.spawn.x + dx,
    y: def.spawn.y + 0.96,
    z: def.spawn.z + dz,
  };
}

export function stepTimeTrialClock(
  clockSeconds: number,
  freezeRemaining: number,
  dt: number,
): { clockSeconds: number; freezeRemaining: number; isFrozen: boolean } {
  if (!Number.isFinite(dt) || dt <= 0) {
    return {
      clockSeconds: Math.max(0, clockSeconds),
      freezeRemaining: Math.max(0, freezeRemaining),
      isFrozen: freezeRemaining > 0,
    };
  }

  const safeFreeze = Math.max(0, freezeRemaining);
  if (safeFreeze > 0) {
    const nextFreeze = Math.max(0, safeFreeze - dt);
    const unspentDt = dt > safeFreeze ? dt - safeFreeze : 0;
    return {
      clockSeconds: Math.max(0, clockSeconds) + unspentDt,
      freezeRemaining: nextFreeze,
      isFrozen: nextFreeze > 0,
    };
  }

  return {
    clockSeconds: Math.max(0, clockSeconds) + dt,
    freezeRemaining: 0,
    isFrozen: false,
  };
}

export function getLiveRelicPace(
  stageId: StageId,
  clockSeconds: number,
): { currentPace: RelicTier; nextTargetSeconds: number | null } {
  const targets = STAGE_RELIC_TARGETS[stageId];
  if (!targets) {
    return { currentPace: 'none', nextTargetSeconds: null };
  }
  const currentPace = computeRelicTier(stageId, clockSeconds);
  if (currentPace === 'platinum') {
    return { currentPace, nextTargetSeconds: targets.platinum };
  }
  if (currentPace === 'gold') {
    return { currentPace, nextTargetSeconds: targets.gold };
  }
  if (currentPace === 'sapphire') {
    return { currentPace, nextTargetSeconds: targets.sapphire };
  }
  return { currentPace: 'none', nextTargetSeconds: null };
}
