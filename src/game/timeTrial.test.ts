import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES } from './levels';
import {
  assignTimeTrialCrateBonuses,
  bonusToTimeCrateKind,
  getLiveRelicPace,
  getStopwatchSpawnPosition,
  isTimeTrialEligibleStage,
  isTimeTrialUnlockedForStage,
  mapCrateToTimeTrialBonus,
  stepTimeTrialClock,
} from './timeTrial';
import { mergeStageProgress, resolveCrateSpinOutcome } from './rules';

test('eligibility excludes boss/bonus stages and unlocks Time Trial only after clearing the level', () => {
  assert.equal(isTimeTrialEligibleStage(STAGES['ch1-level']), true);
  assert.equal(isTimeTrialEligibleStage(STAGES['ch5-level']), true);
  assert.equal(isTimeTrialEligibleStage(STAGES['stormy-ascent']), true);
  assert.equal(isTimeTrialEligibleStage(STAGES['ch1-boss']), false);
  assert.equal(isTimeTrialEligibleStage(STAGES['bonus-tawna']), false);

  // Uncleared stage does not unlock Time Trial yet
  assert.equal(isTimeTrialUnlockedForStage(STAGES['ch1-level'], {}), false);
  assert.equal(
    isTimeTrialUnlockedForStage(STAGES['ch1-level'], {
      'ch1-level': { cleared: false, gemEarned: false, bestTime: null },
    }),
    false,
  );
  // Clearing the level unlocks Time Trial for that level only
  assert.equal(
    isTimeTrialUnlockedForStage(STAGES['ch1-level'], {
      'ch1-level': { cleared: true, gemEarned: false, bestTime: null },
    }),
    true,
  );
  assert.equal(
    isTimeTrialUnlockedForStage(STAGES['ch2-level'], {
      'ch1-level': { cleared: true, gemEarned: false, bestTime: null },
    }),
    false,
  );
  // Boss stages never unlock Time Trial even when cleared
  assert.equal(
    isTimeTrialUnlockedForStage(STAGES['ch1-boss'], {
      'ch1-boss': { cleared: true, gemEarned: true, bestTime: null },
    }),
    false,
  );
});

test('selective Time Crate assignment leaves most crates normal instead of freezing on every box', () => {
  assert.equal(mapCrateToTimeTrialBonus('wood'), 1);
  assert.equal(mapCrateToTimeTrialBonus('wumpa'), 2);
  assert.equal(mapCrateToTimeTrialBonus('bounce'), 3);
  assert.equal(mapCrateToTimeTrialBonus('hidden'), 3);
  assert.equal(mapCrateToTimeTrialBonus('tnt'), 0);
  assert.equal(mapCrateToTimeTrialBonus('nitro'), 0);
  assert.equal(mapCrateToTimeTrialBonus('checkpoint'), 0);
  assert.equal(bonusToTimeCrateKind(1), 'time1');
  assert.equal(bonusToTimeCrateKind(2), 'time2');
  assert.equal(bonusToTimeCrateKind(3), 'time3');
  assert.equal(resolveCrateSpinOutcome('time2').action, 'smash');

  const ch1Crates = STAGES['ch1-level'].crates;
  const assigned = assignTimeTrialCrateBonuses(ch1Crates);
  const eligible = ch1Crates.filter((c) => mapCrateToTimeTrialBonus(c.kind) > 0);
  const converted = eligible.filter((c) => (assigned.get(c.id) ?? 0) > 0);
  assert.ok(converted.length >= 3, 'ch1-level should have multiple Time Crates');
  assert.ok(
    converted.length < eligible.length * 0.65,
    `Expected selective Time Crates (<65%), got ${converted.length}/${eligible.length}`,
  );
});

test('stepTimeTrialClock freezes countdown accurately before ticking', () => {
  const s1 = stepTimeTrialClock(10, 2.0, 0.5);
  assert.equal(s1.clockSeconds, 10);
  assert.equal(s1.freezeRemaining, 1.5);
  assert.equal(s1.isFrozen, true);

  // dt overflows freeze remainder by 0.25s -> clock ticks only 0.25s
  const s2 = stepTimeTrialClock(10, 0.5, 0.75);
  assert.equal(s2.clockSeconds, 10.25);
  assert.equal(s2.freezeRemaining, 0);
  assert.equal(s2.isFrozen, false);
});

test('getStopwatchSpawnPosition sits clear of spawn fruits and crates over solid floor', () => {
  for (const id of ['ch1-level', 'ch2-level', 'ch3-level', 'ch4-level', 'toxic-level', 'ch5-level'] as const) {
    const stage = STAGES[id];
    const pos = getStopwatchSpawnPosition(stage);
    assert.ok(Number.isFinite(pos.x) && Number.isFinite(pos.y) && Number.isFinite(pos.z));
    assert.ok(pos.y >= stage.spawn.y + 0.5);
    for (const f of stage.fruits) {
      assert.ok(
        Math.hypot(pos.x - f.x, pos.z - f.z) >= 1.1,
        `${id}: Stopwatch too close to fruit ${f.id}`,
      );
    }
    for (const c of stage.crates) {
      assert.ok(
        Math.hypot(pos.x - c.x, pos.z - c.z) >= 1.2,
        `${id}: Stopwatch too close to crate ${c.id}`,
      );
    }
  }
});

test('getLiveRelicPace tracks platinum/gold/sapphire tiers and mergeStageProgress gates relics on Time Trial', () => {
  const pacePlat = getLiveRelicPace('ch1-level', 90);
  assert.equal(pacePlat.currentPace, 'platinum');
  const paceGold = getLiveRelicPace('ch1-level', 120);
  assert.equal(paceGold.currentPace, 'gold');

  const normalClear = mergeStageProgress({}, 'ch1-level', true, 80, false);
  assert.equal(normalClear['ch1-level']?.cleared, true);
  assert.equal(normalClear['ch1-level']?.relic, undefined);

  const timeTrialClear = mergeStageProgress(normalClear, 'ch1-level', false, 80, true);
  assert.equal(timeTrialClear['ch1-level']?.gemEarned, true);
  assert.equal(timeTrialClear['ch1-level']?.relic, 'platinum');
});
