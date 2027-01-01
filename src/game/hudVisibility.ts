export const HUD_PEEK_DURATION_MS = 3200;

export interface HudPeekMetrics {
  stageId: string;
  fruits: number;
  cratesBroken: number;
  lives: number;
  maskLevel: number;
  hiddenFound: number;
  tawnaTokens: number;
  brioTokens: number;
  cortexTokens: number;
}

/**
 * Returns true when an authentic Crash-style collectible/state change warrants
 * briefly sliding the hidden top HUD counters down into view.
 */
export function shouldAutoPeekHud(
  prev: HudPeekMetrics,
  next: HudPeekMetrics,
): boolean {
  if (prev.stageId !== next.stageId) {
    return false;
  }
  return (
    prev.fruits !== next.fruits ||
    prev.cratesBroken !== next.cratesBroken ||
    prev.lives !== next.lives ||
    prev.maskLevel !== next.maskLevel ||
    prev.hiddenFound !== next.hiddenFound ||
    prev.tawnaTokens !== next.tawnaTokens ||
    prev.brioTokens !== next.brioTokens ||
    prev.cortexTokens !== next.cortexTokens
  );
}
