import type {
  MemoryCardSlotData,
  MemoryCardSlotId,
  MemoryCardState,
  ProgressMap,
  StageId,
} from './types';
import {
  MAIN_CAMPAIGN_STAGE_ORDER,
  POST_GAME_TURBO_STORAGE_KEY,
  PROGRESS_STORAGE_KEY,
  ROAD_TO_NOWHERE_STORAGE_KEY,
  STORMY_ASCENT_STORAGE_KEY,
  computePostGameMastery,
  parseSavedProgress,
  resolveContinueStageId,
} from './rules';

export const MEMORY_CARD_STORAGE_KEY = 'bandicoot-memory-card-v1';

export const MEMORY_CARD_SLOTS: readonly MemoryCardSlotId[] = [1, 2, 3];

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

export function createEmptySlotData(slotId: MemoryCardSlotId): MemoryCardSlotData {
  return {
    slotId,
    progress: {},
    stormyUnlocked: false,
    roadUnlocked: false,
    turboMode: false,
    updatedAt: null,
  };
}

export function createDefaultMemoryCardState(): MemoryCardState {
  return {
    activeSlotId: 1,
    slots: {
      1: createEmptySlotData(1),
      2: createEmptySlotData(2),
      3: createEmptySlotData(3),
    },
  };
}

function isValidSlotId(val: unknown): val is MemoryCardSlotId {
  return val === 1 || val === 2 || val === 3;
}

function sanitizeSlotData(
  slotId: MemoryCardSlotId,
  raw: unknown,
): MemoryCardSlotData {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return createEmptySlotData(slotId);
  }
  const obj = raw as Record<string, unknown>;
  const progress = parseSavedProgress(
    obj.progress && typeof obj.progress === 'object' ? JSON.stringify(obj.progress) : null,
  );
  const stormyUnlocked = Boolean(obj.stormyUnlocked);
  const roadUnlocked = Boolean(obj.roadUnlocked);
  const turboMode = Boolean(obj.turboMode);
  const updatedAt =
    typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt) && obj.updatedAt > 0
      ? obj.updatedAt
      : null;

  return {
    slotId,
    progress,
    stormyUnlocked,
    roadUnlocked,
    turboMode,
    updatedAt,
  };
}

export function hasSlotProgress(slot: MemoryCardSlotData): boolean {
  if (slot.stormyUnlocked || slot.roadUnlocked || slot.turboMode) return true;
  if (slot.updatedAt !== null) return true;
  return Object.values(slot.progress).some(
    (entry) => Boolean(entry?.cleared || entry?.gemEarned || entry?.bestTime != null || entry?.relic),
  );
}

export function parseMemoryCardState(raw: string | null): MemoryCardState | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const obj = parsed as Record<string, unknown>;
    const rawSlots =
      obj.slots && typeof obj.slots === 'object' && !Array.isArray(obj.slots)
        ? (obj.slots as Record<string, unknown>)
        : {};
    const activeSlotId: MemoryCardSlotId = isValidSlotId(obj.activeSlotId)
      ? obj.activeSlotId
      : 1;
    return {
      activeSlotId,
      slots: {
        1: sanitizeSlotData(1, rawSlots['1']),
        2: sanitizeSlotData(2, rawSlots['2']),
        3: sanitizeSlotData(3, rawSlots['3']),
      },
    };
  } catch {
    return null;
  }
}

export function loadMemoryCardState(storage: StorageLike | null): MemoryCardState {
  if (!storage) return createDefaultMemoryCardState();

  const existing = parseMemoryCardState(storage.getItem(MEMORY_CARD_STORAGE_KEY));
  if (existing) return existing;

  // One-time migration from legacy single-slot storage keys into Slot 1
  const legacyProgress = parseSavedProgress(storage.getItem(PROGRESS_STORAGE_KEY));
  const legacyStormy = storage.getItem(STORMY_ASCENT_STORAGE_KEY) === '1';
  const legacyRoad = storage.getItem(ROAD_TO_NOWHERE_STORAGE_KEY) === '1';
  const legacyTurbo = storage.getItem(POST_GAME_TURBO_STORAGE_KEY) === '1';

  const base = createDefaultMemoryCardState();
  const hasLegacy =
    Object.keys(legacyProgress).length > 0 || legacyStormy || legacyRoad || legacyTurbo;

  if (hasLegacy) {
    base.slots[1] = {
      slotId: 1,
      progress: legacyProgress,
      stormyUnlocked: legacyStormy,
      roadUnlocked: legacyRoad,
      turboMode: legacyTurbo,
      updatedAt: Date.now(),
    };
  }

  saveMemoryCardState(storage, base);
  return base;
}

export function saveMemoryCardState(
  storage: StorageLike | null,
  state: MemoryCardState,
): void {
  if (!storage) return;
  try {
    storage.setItem(MEMORY_CARD_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function syncLegacyKeysForSlot(
  storage: StorageLike | null,
  slot: MemoryCardSlotData,
): void {
  if (!storage) return;
  try {
    storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(slot.progress));
    if (slot.stormyUnlocked) storage.setItem(STORMY_ASCENT_STORAGE_KEY, '1');
    else storage.removeItem?.(STORMY_ASCENT_STORAGE_KEY);

    if (slot.roadUnlocked) storage.setItem(ROAD_TO_NOWHERE_STORAGE_KEY, '1');
    else storage.removeItem?.(ROAD_TO_NOWHERE_STORAGE_KEY);

    if (slot.turboMode) storage.setItem(POST_GAME_TURBO_STORAGE_KEY, '1');
    else storage.removeItem?.(POST_GAME_TURBO_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export interface MemoryCardSlotSummary {
  slotId: MemoryCardSlotId;
  empty: boolean;
  completionPct: number;
  gemsCount: number;
  relicsCount: number;
  clearedCount: number;
  continueStageId: StageId | null;
  campaignCompleted: boolean;
  updatedAt: number | null;
}

export function computeSlotSummary(slot: MemoryCardSlotData): MemoryCardSlotSummary {
  const empty = !hasSlotProgress(slot);
  if (empty) {
    return {
      slotId: slot.slotId,
      empty: true,
      completionPct: 0,
      gemsCount: 0,
      relicsCount: 0,
      clearedCount: 0,
      continueStageId: null,
      campaignCompleted: false,
      updatedAt: slot.updatedAt,
    };
  }

  const mastery = computePostGameMastery(slot.progress, {
    stormyUnlocked: slot.stormyUnlocked,
    roadUnlocked: slot.roadUnlocked,
  });

  const allGems = Object.values(slot.progress).filter((p) => p?.gemEarned).length;
  const allRelics = Object.values(slot.progress).filter((p) => Boolean(p?.relic)).length;

  return {
    slotId: slot.slotId,
    empty: false,
    completionPct: mastery.completionPct,
    gemsCount: allGems,
    relicsCount: allRelics,
    clearedCount: mastery.mainClearedCount,
    continueStageId: resolveContinueStageId(slot.progress, MAIN_CAMPAIGN_STAGE_ORDER),
    campaignCompleted: mastery.campaignCompleted,
    updatedAt: slot.updatedAt,
  };
}

export function selectMemoryCardSlot(
  state: MemoryCardState,
  slotId: MemoryCardSlotId,
): MemoryCardState {
  return {
    ...state,
    activeSlotId: slotId,
  };
}

export function startNewGameInSlot(
  state: MemoryCardState,
  slotId: MemoryCardSlotId,
  now = Date.now(),
): MemoryCardState {
  const fresh: MemoryCardSlotData = {
    ...createEmptySlotData(slotId),
    updatedAt: now,
  };
  return {
    activeSlotId: slotId,
    slots: {
      ...state.slots,
      [slotId]: fresh,
    },
  };
}

export function copyMemoryCardSlot(
  state: MemoryCardState,
  fromSlotId: MemoryCardSlotId,
  toSlotId: MemoryCardSlotId,
  now = Date.now(),
): MemoryCardState {
  if (fromSlotId === toSlotId) return state;
  const src = state.slots[fromSlotId];
  const clonedProgress: ProgressMap = {};
  for (const [k, v] of Object.entries(src.progress)) {
    if (v) clonedProgress[k as StageId] = { ...v };
  }
  return {
    ...state,
    slots: {
      ...state.slots,
      [toSlotId]: {
        slotId: toSlotId,
        progress: clonedProgress,
        stormyUnlocked: src.stormyUnlocked,
        roadUnlocked: src.roadUnlocked,
        turboMode: src.turboMode,
        updatedAt: hasSlotProgress(src) ? now : null,
      },
    },
  };
}

export function deleteMemoryCardSlot(
  state: MemoryCardState,
  slotId: MemoryCardSlotId,
): MemoryCardState {
  return {
    ...state,
    slots: {
      ...state.slots,
      [slotId]: createEmptySlotData(slotId),
    },
  };
}

export function updateSlotData(
  state: MemoryCardState,
  slotId: MemoryCardSlotId,
  patch: Partial<Omit<MemoryCardSlotData, 'slotId'>>,
  now = Date.now(),
): MemoryCardState {
  const current = state.slots[slotId];
  return {
    ...state,
    slots: {
      ...state.slots,
      [slotId]: {
        ...current,
        ...patch,
        slotId,
        updatedAt: patch.updatedAt !== undefined ? patch.updatedAt : now,
      },
    },
  };
}
