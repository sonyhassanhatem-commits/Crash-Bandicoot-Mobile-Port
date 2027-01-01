import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADAPTIVE_SCALE_STEPS,
  createAdaptiveScalerState,
  cyclePerfMode,
  getPerfProfileConfig,
  getScaledInternalSize,
  resolvePerformanceTier,
  stepAdaptiveScaler,
} from './mobileProfile';

test('resolvePerformanceTier selects low profile on 4GB RAM devices and mobile port builds', () => {
  assert.equal(
    resolvePerformanceTier('auto', { deviceMemoryGb: 4, hardwareConcurrency: 8 }),
    'low',
  );
  assert.equal(
    resolvePerformanceTier('auto', { deviceMemoryGb: 3, hardwareConcurrency: 4 }),
    'low',
  );
  assert.equal(
    resolvePerformanceTier('auto', { saveData: true, deviceMemoryGb: 8 }),
    'low',
  );
  assert.equal(
    resolvePerformanceTier('auto', { mobilePortBuild: true, deviceMemoryGb: 4, hardwareConcurrency: 4 }),
    'low',
  );
  assert.equal(
    resolvePerformanceTier('auto', { mobilePortBuild: true, deviceMemoryGb: 8, hardwareConcurrency: 8 }),
    'balanced',
  );
  assert.equal(
    resolvePerformanceTier('auto', {
      coarsePointer: true,
      userAgent: 'Mozilla/5.0 (Linux; Android 13; Moto G)',
      deviceMemoryGb: 6,
      hardwareConcurrency: 8,
    }),
    'balanced',
  );
  assert.equal(
    resolvePerformanceTier('auto', {
      deviceMemoryGb: 16,
      hardwareConcurrency: 12,
      coarsePointer: false,
      screenWidth: 1440,
    }),
    'high',
  );
  assert.equal(
    resolvePerformanceTier('high', { deviceMemoryGb: 2, mobilePortBuild: true }),
    'high',
  );
  assert.equal(
    resolvePerformanceTier('auto', { urlOverride: 'low', deviceMemoryGb: 16 }),
    'low',
  );
});

test('low and balanced profiles disable shadow maps and trim pixel/RAM budgets', () => {
  const low = getPerfProfileConfig('low');
  const balanced = getPerfProfileConfig('balanced');
  const high = getPerfProfileConfig('high');

  assert.equal(low.shadowsEnabled, false);
  assert.equal(balanced.shadowsEnabled, false);
  assert.equal(high.shadowsEnabled, true);

  assert.ok(low.internalWidth * low.internalHeight < balanced.internalWidth * balanced.internalHeight);
  assert.ok(balanced.internalWidth * balanced.internalHeight < high.internalWidth * high.internalHeight);
  assert.ok(low.maxParticles < balanced.maxParticles && balanced.maxParticles < high.maxParticles);
  assert.ok(low.textCacheLimit < high.textCacheLimit);
  assert.equal(low.worldMapDpr, 1);
  assert.equal(low.worldMapAntialias, false);

  const scaled = getScaledInternalSize(low, 0.74);
  assert.equal(scaled.width % 2, 0);
  assert.equal(scaled.height % 2, 0);
  assert.ok(scaled.width < low.internalWidth);
});

test('adaptive resolution scaler drops resolution under sustained slow frames and recovers when fast', () => {
  const state = createAdaptiveScalerState();
  assert.equal(state.stepIndex, 0);

  for (let i = 0; i < 80; i++) {
    stepAdaptiveScaler(state, 28, true);
  }
  assert.equal(state.stepIndex, 1);
  assert.equal(ADAPTIVE_SCALE_STEPS[state.stepIndex], 0.86);

  for (let i = 0; i < 150; i++) {
    stepAdaptiveScaler(state, 29, true);
  }
  assert.equal(state.stepIndex, 2);

  for (let i = 0; i < 120; i++) {
    stepAdaptiveScaler(state, 10, true);
  }
  assert.equal(state.stepIndex, 1);

  for (let i = 0; i < 200; i++) {
    stepAdaptiveScaler(state, 10, true);
  }
  assert.equal(state.stepIndex, 0);
});

test('cyclePerfMode cycles deterministically', () => {
  assert.equal(cyclePerfMode('auto', 1), 'low');
  assert.equal(cyclePerfMode('high', 1), 'auto');
  assert.equal(cyclePerfMode('auto', -1), 'high');
});
