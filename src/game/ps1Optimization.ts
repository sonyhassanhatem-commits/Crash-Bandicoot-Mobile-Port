import {
  ROAD_BRIDGE_SPANS,
  ROAD_ROPE_OFFSET_X,
  getCreekRiverSurfaceY,
  getRoadRopeSurfaceY,
} from './rules';

export interface ShadowPlatformSurface {
  id: string;
  kind?: string;
  active: boolean;
  curX: number;
  curY: number;
  curZ: number;
  w: number;
  h: number;
  d: number;
}

export interface ShadowCrateSurface {
  x: number;
  y: number;
  broken: boolean;
  z: number;
}

export interface ShadowBlockSurface {
  x: number;
  y: number;
  z: number;
  radius: number;
}

export interface GroundShadowResult {
  visible: boolean;
  y: number;
  scale: number;
  opacity: number;
}

export function solveGroundShadow(params: {
  playerX: number;
  playerY: number;
  playerZ: number;
  stageId: string;
  platforms: readonly ShadowPlatformSurface[];
  crates: readonly ShadowCrateSurface[];
  extraBlocks?: readonly ShadowBlockSurface[];
  onRopeGrounded?: boolean;
  minShadowY?: number;
  maxDropGap?: number;
}): GroundShadowResult {
  const {
    playerX,
    playerY,
    playerZ,
    stageId,
    platforms,
    crates,
    extraBlocks = [],
    onRopeGrounded = false,
    minShadowY = -12,
    maxDropGap = 9.5,
  } = params;

  const footTolerance = 0.22;
  let bestSurfaceY = -Infinity;

  for (const p of platforms) {
    if (!p.active) continue;
    const hw = p.w * 0.5 + 0.16;
    const hd = p.d * 0.5 + 0.16;
    if (Math.abs(playerX - p.curX) > hw || Math.abs(playerZ - p.curZ) > hd) continue;

    let topY = p.curY + p.h * 0.5;
    if (stageId === 'ch2-level' && (p.id === 'c2-wf1' || p.id === 'c2-is5')) {
      const zNorm = Math.min(1, Math.abs(playerZ - p.curZ) / Math.max(0.5, p.d * 0.5));
      topY += 0.04 + Math.max(0, 1 - zNorm * zNorm) * 0.56;
    }

    if (topY <= playerY + footTolerance && topY > bestSurfaceY) {
      bestSurfaceY = topY;
    }
  }

  // Road to Nowhere bridge side ropes also cast Crash's shadow when balanced above them
  if (stageId === 'road-to-nowhere') {
    const absX = Math.abs(playerX);
    const nearRope = onRopeGrounded || Math.abs(absX - ROAD_ROPE_OFFSET_X) <= 0.42;
    if (nearRope) {
      for (const span of ROAD_BRIDGE_SPANS) {
        if (playerZ <= span.zMax + 0.2 && playerZ >= span.zMin - 0.2) {
          const ropeY = getRoadRopeSurfaceY(span, playerZ);
          if (ropeY <= playerY + footTolerance && ropeY > bestSurfaceY) {
            bestSurfaceY = ropeY;
          }
          break;
        }
      }
    }
  }

  // Unbroken crates directly below Crash cast shadow onto the crate lid
  for (const c of crates) {
    if (c.broken) continue;
    if (Math.abs(playerX - c.x) <= 0.64 && Math.abs(playerZ - c.z) <= 0.64) {
      const crateTop = c.y + 1.08;
      if (crateTop <= playerY + footTolerance && crateTop > bestSurfaceY) {
        bestSurfaceY = crateTop;
      }
    }
  }

  // Boss stone blocks / cover boxes
  for (const b of extraBlocks) {
    if (Math.abs(playerX - b.x) <= b.radius && Math.abs(playerZ - b.z) <= b.radius) {
      if (b.y <= playerY + footTolerance && b.y > bestSurfaceY) {
        bestSurfaceY = b.y;
      }
    }
  }

  // In Up The Creek, over the shallow river banks if no dock/leaf caught Crash, project faintly onto water surface if close
  if (stageId === 'ch2-level' && bestSurfaceY === -Infinity) {
    const waterY = getCreekRiverSurfaceY(playerZ);
    if (playerY >= waterY - 0.2 && playerY - waterY <= 4.2) {
      bestSurfaceY = waterY;
    }
  }

  if (bestSurfaceY === -Infinity || bestSurfaceY < minShadowY) {
    return { visible: false, y: playerY, scale: 0.5, opacity: 0 };
  }

  const gap = playerY - bestSurfaceY;
  if (gap < -0.35 || gap > maxDropGap) {
    return { visible: false, y: bestSurfaceY, scale: 0.5, opacity: 0 };
  }

  const clampedGap = Math.max(0, gap);
  const t = Math.min(1, clampedGap / 6.5);
  const scale = 1.04 - t * 0.48;
  const opacity = 0.58 - t * 0.36;

  return {
    visible: true,
    y: bestSurfaceY + 0.025,
    scale,
    opacity,
  };
}

// Tightened arcade-fair enemy & hazard collision tuning
export function computeEnemyContactBounds(
  enemyKind: string,
  playerVy: number,
  dy: number,
): {
  isStomp: boolean;
  hurtRadiusX: number;
  hurtRadiusZ: number;
  stompRadius: number;
  hurtCeilingY: number;
} {
  const isTurtle = enemyKind === 'turtle';
  const isBoar = enemyKind === 'boar';
  const isLarge = enemyKind === 'yeti' || enemyKind === 'crystalGolem' || enemyKind === 'cloudKnight';

  const stompRadius = isBoar ? 1.05 : isLarge ? 1.15 : 0.96;
  const hurtRadiusX = isBoar ? 0.72 : isLarge ? 0.78 : 0.64;
  const hurtRadiusZ = isBoar ? 0.92 : isLarge ? 0.82 : 0.66;
  const hurtCeilingY = isBoar ? 0.98 : isLarge ? 1.28 : 1.04;

  // Forgiving stomp window: descending or apex peak above center of enemy
  const isStomp = !isTurtle && playerVy < 1.2 && dy > 0.34;
  return {
    isStomp,
    hurtRadiusX,
    hurtRadiusZ,
    stompRadius,
    hurtCeilingY,
  };
}

// Spatial corridor sector partitioning (authentic PS1 draw-bucket streaming)
export const CORRIDOR_SECTOR_SIZE = 28;

export function getCorridorSectorIndex(primaryCoord: number, sectorSize = CORRIDOR_SECTOR_SIZE): number {
  return Math.floor(primaryCoord / sectorSize);
}

export function isSectorIndexVisible(
  sectorIndex: number,
  centerSectorIndex: number,
  forwardSectorOffset = 0,
  backRadius = 2,
  frontRadius = 3,
): boolean {
  const minIdx =
    forwardSectorOffset >= 0
      ? centerSectorIndex - backRadius
      : centerSectorIndex - frontRadius;
  const maxIdx =
    forwardSectorOffset >= 0
      ? centerSectorIndex + frontRadius
      : centerSectorIndex + backRadius;
  return sectorIndex >= minIdx && sectorIndex <= maxIdx;
}
