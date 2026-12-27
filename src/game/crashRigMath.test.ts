import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCrashGlbPose,
  computeCutsceneEffects,
  computeOpaqueBounds,
  keyWhiteBackgroundAlpha,
  type CrashAnimState,
} from './crashRigMath';

const ALL_STATES: CrashAnimState[] = [
  'title',
  'breathe',
  'tap_look',
  'wumpa_toss',
  'stretch_shuffle',
  'walk',
  'scared_run',
  'jump',
  'fall',
  'flip',
  'spin',
  'victory',
  'death_pit_coyote',
  'death_pit_fall',
  'death_shock',
  'death_dizzy',
  'death_acid_hop',
  'death_acid_melt',
  'death_burn_run',
  'death_explosion_air',
  'death_angel_stagger',
  'death_angel_float',
  'death_splat_air',
  'death_splat_flat',
  'death_drown',
  'death_eaten',
  'cutscene_strapped_nervous',
  'cutscene_chair_sit',
  'cutscene_window_burst',
  'cutscene_uhoh_hang',
  'cutscene_plummet',
  'map_head_cover',
  'map_faint',
];

test('computeCrashGlbPose produces finite values for every animation state', () => {
  for (const state of ALL_STATES) {
    const pose = computeCrashGlbPose({
      state,
      time: 1.37,
      walkPhase: 0.85,
      swingFactor: 0.9,
      velY: 6.5,
      flipProgress: 0.45,
      idleTimer: 3.1,
      expr: 'grin',
      meltProgress: 0.5,
      armFlail: 0.7,
    });
    for (const [k, v] of Object.entries(pose)) {
      if (Array.isArray(v)) {
        for (const n of v) {
          assert.ok(Number.isFinite(n), `${state}.${k} contains non-finite value`);
        }
      } else {
        assert.ok(Number.isFinite(v), `${state}.${k} is non-finite`);
      }
    }
  }
});

test('walk cycle drives opposing leg/arm swing and positive knee flexion', () => {
  const pose = computeCrashGlbPose({
    state: 'walk',
    time: 0.5,
    walkPhase: Math.PI / 2,
    swingFactor: 1,
    expr: 'grin',
  });
  assert.ok(pose.thighL[0] < 0, 'left thigh swings forward when sin(phase)=1');
  assert.ok(pose.thighR[0] > 0, 'right thigh swings back when sin(phase)=1');
  assert.ok(pose.upperArmL[0] > 0, 'left arm pumps back opposing left leg');
  assert.ok(pose.upperArmR[0] < 0, 'right arm pumps forward opposing right leg');
  assert.ok(pose.shinL[0] > 0 && pose.shinR[0] > 0, 'knees flex backward (>0)');
});

test('spin pose flares left and right arms symmetrically outward', () => {
  const pose = computeCrashGlbPose({ state: 'spin', time: 0.2, expr: 'spin' });
  assert.ok(pose.upperArmL[2] > 0.8, 'left arm flares out toward +X');
  assert.ok(pose.upperArmR[2] < -0.8, 'right arm flares out toward -X');
  assert.equal(pose.upperArmL[2], -pose.upperArmR[2]);
});

test('expressions modulate brows, jaw, and ears distinctly', () => {
  const grin = computeCrashGlbPose({ state: 'breathe', time: 0, expr: 'grin' });
  const scared = computeCrashGlbPose({ state: 'breathe', time: 0, expr: 'scared' });
  const shock = computeCrashGlbPose({ state: 'breathe', time: 0, expr: 'shock' });
  assert.ok(scared.jaw[0] > grin.jaw[0], 'scared opens jaw wider than grin');
  assert.ok(shock.jaw[0] > scared.jaw[0], 'shock opens jaw widest');
  assert.notEqual(scared.browL[2], shock.browL[2], 'scared and shock angle brows oppositely');
});

test('keyWhiteBackgroundAlpha removes outer white background while preserving bright interior yellow', () => {
  // 5x5 image: white background, black outline ring at (1..3,1..3), bright yellow center at (2,2)
  const w = 5;
  const h = 5;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    rgba[i * 4] = 255;
    rgba[i * 4 + 1] = 255;
    rgba[i * 4 + 2] = 255;
    rgba[i * 4 + 3] = 255;
  }
  const setPx = (x: number, y: number, r: number, g: number, b: number) => {
    const o = (y * w + x) * 4;
    rgba[o] = r;
    rgba[o + 1] = g;
    rgba[o + 2] = b;
    rgba[o + 3] = 255;
  };
  for (let y = 1; y <= 3; y++) {
    for (let x = 1; x <= 3; x++) {
      setPx(x, y, 0, 0, 0);
    }
  }
  // Bright near-white yellow highlight inside outline
  setPx(2, 2, 255, 255, 190);

  const cleared = keyWhiteBackgroundAlpha(rgba, w, h, 232, 28);
  assert.equal(cleared, 16, 'all 16 border white pixels should be cleared');
  assert.equal(rgba[3], 0, 'top-left corner should be transparent');
  assert.equal(rgba[(2 * w + 2) * 4 + 3], 255, 'interior yellow pixel must remain opaque');

  const bounds = computeOpaqueBounds(rgba, w, h);
  assert.deepEqual(bounds, { x: 1, y: 1, w: 3, h: 3 });
});

test('computeCutsceneEffects delivers transition brightening flashes, lightning, glitch, speed lines, and fade-to-black', () => {
  // Opening fade-in
  assert.ok(computeCutsceneEffects(0.0).fadeToBlack > 0.9);
  assert.equal(computeCutsceneEffects(1.0).fadeToBlack, 0);

  // Shot 1 lightning peak
  assert.ok(computeCutsceneEffects(1.05).lightningPulse > 0.8);
  assert.ok(computeCutsceneEffects(1.05).flashOpacity > 0.35);

  // All major transition brightening peaks
  for (const ts of [4.16, 16.85, 31.8, 37.1, 39.75]) {
    const fx = computeCutsceneEffects(ts);
    assert.ok(fx.flashOpacity > 0.85, `expected strong flash peak at t=${ts}, got ${fx.flashOpacity}`);
    assert.ok(fx.letterbox > 0.9, `expected full cinema letterbox at t=${ts}`);
  }

  // Shot 4 REJECT slam crimson flash + CRT glitch + shake
  const rejectFx = computeCutsceneEffects(31.8 + 1.18);
  assert.equal(rejectFx.flashColor, '#ff2838');
  assert.ok(rejectFx.glitchIntensity > 0.8);
  assert.ok(rejectFx.cameraShake > 0.5);

  // Shot 5 plummet vertical speed lines
  assert.ok(computeCutsceneEffects(37.1 + 2.2).speedLinesOpacity > 0.7);

  // Shot 6 finale fade-to-black
  assert.ok(computeCutsceneEffects(44.9).fadeToBlack > 0.9);
});

