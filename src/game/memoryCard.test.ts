import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MEMORY_CARD_STORAGE_KEY,
  type StorageLike,
  computeSlotSummary,
  copyMemoryCardSlot,
  deleteMemoryCardSlot,
  loadMemoryCardState,
  selectMemoryCardSlot,
  startNewGameInSlot,
  syncLegacyKeysForSlot,
  updateSlotData,
} from './memoryCard';
import {
  POST_GAME_TURBO_STORAGE_KEY,
  PROGRESS_STORAGE_KEY,
  ROAD_TO_NOWHERE_STORAGE_KEY,
  STORMY_ASCENT_STORAGE_KEY,
} from './rules';

function createMemStorage(initial: Record<string, string> = {}): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    store,
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    },
  };
}

test('loadMemoryCardState migrates legacy keys once into Slot 1', () => {
  const storage = createMemStorage({
    [PROGRESS_STORAGE_KEY]: JSON.stringify({
      'ch1-level': { cleared: true, gemEarned: true, bestTime: 102.4, relic: 'platinum' },
    }),
    [STORMY_ASCENT_STORAGE_KEY]: '1',
    [ROAD_TO_NOWHERE_STORAGE_KEY]: '1',
    [POST_GAME_TURBO_STORAGE_KEY]: '1',
  });

  const state = loadMemoryCardState(storage);
  assert.equal(state.activeSlotId, 1);
  assert.equal(state.slots[1].progress['ch1-level']?.cleared, true);
  assert.equal(state.slots[1].progress['ch1-level']?.relic, 'platinum');
  assert.equal(state.slots[1].stormyUnlocked, true);
  assert.equal(state.slots[1].roadUnlocked, true);
  assert.equal(state.slots[1].turboMode, true);
  assert.ok(storage.getItem(MEMORY_CARD_STORAGE_KEY));

  const s1 = computeSlotSummary(state.slots[1]);
  const s2 = computeSlotSummary(state.slots[2]);
  assert.equal(s1.empty, false);
  assert.equal(s1.gemsCount, 1);
  assert.equal(s1.relicsCount, 1);
  assert.equal(s2.empty, true);
});

test('memory card select, startNew, copy, update, delete maintain isolated slots', () => {
  const storage = createMemStorage();
  let state = loadMemoryCardState(storage);

  state = updateSlotData(
    state,
    1,
    {
      progress: {
        'ch1-level': { cleared: true, gemEarned: false, bestTime: 140, relic: 'gold' },
      },
      stormyUnlocked: true,
    },
    1000,
  );
  state = copyMemoryCardSlot(state, 1, 2, 2000);
  assert.equal(state.slots[2].progress['ch1-level']?.relic, 'gold');
  assert.equal(state.slots[2].stormyUnlocked, true);

  state = startNewGameInSlot(state, 3, 3000);
  assert.equal(state.activeSlotId, 3);
  assert.equal(computeSlotSummary(state.slots[3]).clearedCount, 0);

  state = selectMemoryCardSlot(state, 2);
  assert.equal(state.activeSlotId, 2);
  syncLegacyKeysForSlot(storage, state.slots[2]);
  assert.equal(storage.getItem(STORMY_ASCENT_STORAGE_KEY), '1');

  state = deleteMemoryCardSlot(state, 2);
  assert.equal(computeSlotSummary(state.slots[2]).empty, true);
  assert.equal(state.slots[1].progress['ch1-level']?.relic, 'gold');
});
