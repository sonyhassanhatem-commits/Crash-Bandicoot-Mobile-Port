export type PerfMode = 'auto' | 'low' | 'balanced' | 'high';
export type ResolvedPerfTier = 'low' | 'balanced' | 'high';

export interface PerfProfileConfig {
  tier: ResolvedPerfTier;
  internalWidth: number;
  internalHeight: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  sectorBackRadius: number;
  sectorFrontRadius: number;
  maxParticles: number;
  textCacheLimit: number;
  worldMapDpr: number;
  worldMapAntialias: boolean;
  uiLogoFrameIntervalMs: number;
  fogScale: number;
}

export interface DevicePerfHints {
  mobilePortBuild?: boolean;
  urlOverride?: string | null;
  deviceMemoryGb?: number | null;
  hardwareConcurrency?: number | null;
  saveData?: boolean;
  coarsePointer?: boolean;
  userAgent?: string;
  screenWidth?: number;
}

export const PERF_MODE_ORDER: readonly PerfMode[] = ['auto', 'low', 'balanced', 'high'];

export function cyclePerfMode(cur: PerfMode, dir = 1): PerfMode {
  const idx = PERF_MODE_ORDER.indexOf(cur);
  const safe = idx >= 0 ? idx : 0;
  return PERF_MODE_ORDER[(safe + dir + PERF_MODE_ORDER.length) % PERF_MODE_ORDER.length];
}

export function isPerfMode(val: unknown): val is PerfMode {
  return val === 'auto' || val === 'low' || val === 'balanced' || val === 'high';
}

export function resolvePerformanceTier(
  mode: PerfMode,
  hints: DevicePerfHints,
): ResolvedPerfTier {
  if (mode === 'low' || mode === 'balanced' || mode === 'high') {
    return mode;
  }

  const ov = hints.urlOverride?.toLowerCase();
  if (ov === 'low' || ov === 'balanced' || ov === 'high') {
    return ov;
  }

  const mem = hints.deviceMemoryGb;
  const cores = hints.hardwareConcurrency;
  const ua = hints.userAgent ?? '';
  const isMobileUa = /android|iphone|ipad|ipod|mobile|silk/i.test(ua);
  const isLowMemory = typeof mem === 'number' && Number.isFinite(mem) && mem > 0 && mem <= 4;
  const isMidMemory = typeof mem === 'number' && Number.isFinite(mem) && mem > 4 && mem <= 6;
  const isLowCores = typeof cores === 'number' && Number.isFinite(cores) && cores > 0 && cores <= 4;
  const isMidCores = typeof cores === 'number' && Number.isFinite(cores) && cores > 4 && cores <= 6;

  if (hints.saveData || isLowMemory) {
    return 'low';
  }

  // Dedicated GitHub 4GB mobile APK build defaults to lean low-RAM profile unless hardware is clearly flagship
  if (hints.mobilePortBuild) {
    if (typeof mem === 'number' && mem >= 8 && typeof cores === 'number' && cores >= 8) {
      return 'balanced';
    }
    return 'low';
  }

  if (isMobileUa || hints.coarsePointer) {
    if (isLowCores) return 'low';
    if (isMidMemory || isMidCores) return 'balanced';
    return 'balanced';
  }

  if (isLowCores && (hints.screenWidth ?? 1280) <= 960) {
    return 'low';
  }

  return 'high';
}

export function getPerfProfileConfig(tier: ResolvedPerfTier): PerfProfileConfig {
  switch (tier) {
    case 'low':
      return {
        tier: 'low',
        internalWidth: 368,
        internalHeight: 208,
        shadowsEnabled: false,
        shadowMapSize: 256,
        sectorBackRadius: 1,
        sectorFrontRadius: 2,
        maxParticles: 96,
        textCacheLimit: 110,
        worldMapDpr: 1,
        worldMapAntialias: false,
        uiLogoFrameIntervalMs: 36,
        fogScale: 0.84,
      };
    case 'balanced':
      return {
        tier: 'balanced',
        internalWidth: 426,
        internalHeight: 240,
        shadowsEnabled: false,
        shadowMapSize: 512,
        sectorBackRadius: 1,
        sectorFrontRadius: 2,
        maxParticles: 148,
        textCacheLimit: 170,
        worldMapDpr: 1,
        worldMapAntialias: false,
        uiLogoFrameIntervalMs: 26,
        fogScale: 0.92,
      };
    case 'high':
    default:
      return {
        tier: 'high',
        internalWidth: 512,
        internalHeight: 288,
        shadowsEnabled: true,
        shadowMapSize: 1024,
        sectorBackRadius: 2,
        sectorFrontRadius: 3,
        maxParticles: 260,
        textCacheLimit: 260,
        worldMapDpr: 2,
        worldMapAntialias: true,
        uiLogoFrameIntervalMs: 0,
        fogScale: 1.0,
      };
  }
}

export function readBrowserPerfHints(): DevicePerfHints {
  if (typeof window === 'undefined') return {};
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  let urlOverride: string | null = null;
  try {
    urlOverride = new URLSearchParams(window.location.search).get('perf');
  } catch {
    urlOverride = null;
  }
  const mobilePortBuild = import.meta.env?.VITE_MOBILE_PORT === '1';
  return {
    mobilePortBuild,
    urlOverride,
    deviceMemoryGb: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null,
    hardwareConcurrency: typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : null,
    saveData: Boolean(nav.connection?.saveData),
    coarsePointer: Boolean(window.matchMedia?.('(pointer: coarse)').matches),
    userAgent: nav.userAgent ?? '',
    screenWidth: window.innerWidth,
  };
}

export function getActivePerfProfile(mode: PerfMode = 'auto'): PerfProfileConfig {
  return getPerfProfileConfig(resolvePerformanceTier(mode, readBrowserPerfHints()));
}

export function getScaledInternalSize(
  config: PerfProfileConfig,
  scale: number,
): { width: number; height: number } {
  const clamped = Math.max(0.72, Math.min(1, scale));
  // Keep even pixel dimensions for clean nearest-neighbor WebGL scaling
  const width = Math.max(256, Math.round((config.internalWidth * clamped) / 2) * 2);
  const height = Math.max(144, Math.round((config.internalHeight * clamped) / 2) * 2);
  return { width, height };
}

export const ADAPTIVE_SCALE_STEPS = [1.0, 0.86, 0.74] as const;

export interface AdaptiveScalerState {
  stepIndex: number;
  avgFrameMs: number;
  sampleCount: number;
  cooldownFrames: number;
}

export function createAdaptiveScalerState(): AdaptiveScalerState {
  return {
    stepIndex: 0,
    avgFrameMs: 16.6,
    sampleCount: 0,
    cooldownFrames: 45,
  };
}

/**
 * Steps dynamic resolution down smoothly when sustained frame time exceeds ~47 FPS (21.5ms)
 * and recovers gently when the phone runs comfortably above ~62 FPS (14.5ms).
 */
export function stepAdaptiveScaler(
  state: AdaptiveScalerState,
  frameMs: number,
  enabled: boolean,
): { changed: boolean; scale: number } {
  if (!enabled || !Number.isFinite(frameMs) || frameMs <= 0 || frameMs > 250) {
    return { changed: false, scale: ADAPTIVE_SCALE_STEPS[state.stepIndex] };
  }

  state.avgFrameMs = state.avgFrameMs * 0.9 + frameMs * 0.1;
  state.sampleCount += 1;

  if (state.cooldownFrames > 0) {
    state.cooldownFrames -= 1;
    return { changed: false, scale: ADAPTIVE_SCALE_STEPS[state.stepIndex] };
  }

  if (state.sampleCount >= 30 && state.avgFrameMs > 21.5 && state.stepIndex < ADAPTIVE_SCALE_STEPS.length - 1) {
    state.stepIndex += 1;
    state.cooldownFrames = 90;
    state.avgFrameMs = 16.6;
    return { changed: true, scale: ADAPTIVE_SCALE_STEPS[state.stepIndex] };
  }

  if (state.sampleCount >= 90 && state.avgFrameMs < 14.5 && state.stepIndex > 0) {
    state.stepIndex -= 1;
    state.cooldownFrames = 180;
    state.avgFrameMs = 16.6;
    return { changed: true, scale: ADAPTIVE_SCALE_STEPS[state.stepIndex] };
  }

  return { changed: false, scale: ADAPTIVE_SCALE_STEPS[state.stepIndex] };
}
