import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOUNCE_CRATE_VELOCITY,
  DEATH_SEQUENCE_DURATIONS,
  DEFAULT_GAME_OPTIONS,
  FIXED_TIMESTEP_SECONDS,
  GOD_MODE_CHEAT_CODE,
  IDLE_CUTSCENE_TIMEOUT_SECONDS,
  JUMP_VELOCITY,
  MAIN_CAMPAIGN_STAGE_ORDER,
  MAX_FIXED_STEPS_PER_FRAME,
  MIN_DEATH_SEQUENCE_SECONDS,
  OPTIONS_STORAGE_KEY,
  PROGRESS_STORAGE_KEY,
  RIPPER_ROO_PAD_COORDS,
  ROAD_BRIDGE_SPANS,
  ROAD_ROPE_HALF_WIDTH,
  ROAD_ROPE_OFFSET_X,
  ROAD_TO_NOWHERE_CHEAT_CODE,
  ROAD_TO_NOWHERE_STORAGE_KEY,
  STAGE_RELIC_TARGETS,
  SUPER_JUMP_MULTIPLIER,
  TNT_FUSE_SECONDS,
  applyVariableJumpCut,
  clampDt,
  computeRelicTier,
  computeRipperRooCycleConfig,
  formatRelicClock,
  isRipperRooCaughtInTnt,
  mergeStageProgress,
  parseSavedOptions,
  parseSavedProgress,
  relicRank,
  resolveContinueStageId,
  resolveStageMusicTheme,
  stepFixedAccumulator,
  clampToCorridorZ,
  collectBonusToken,
  compute3dAimVelocity,
  computeBossPhase,
  computeCondorPose,
  computeCrateSquashStretch,
  computeCrumbleShakeSeconds,
  computeDamageOutcome,
  computeDefaultJumpPose,
  computeDrowningDeathState,
  computeEatenDeathState,
  computeFrontFlipTransform,
  computeGodModePitRecoveryY,
  computeGroundFrictionDamping,
  computeLevelProgressPct,
  computeParabolicThrowVelocity,
  computePathProgressPct,
  computePendulumBladePose,
  computePiranhaLeapPose,
  computePlayerJumpVelocity,
  computeSlicedDeathState,
  computeSpikeRollerPose,
  computeSpinLaunchVelocity,
  computeStormyPitLimit,
  computeTraumaShake,
  computeVenusFlytrapState,
  computeWumpaCollection,
  countStageCrates,
  didEarnClearGem,
  doesCeilingSpikeHitPlayer,
  doesPendulumBladeHitPlayer,
  doesPinstripeCoverBlock,
  doesShockCoilHitPlayer,
  doesSpikeRollerHitPlayer,
  extractShiftCheatKey,
  findRoadToNowhereRopeSupport,
  formatBestTimeComparison,
  getAcidBarrelPose,
  getCreekRiverSurfaceY,
  getDeathSequenceDuration,
  getElectrocutionBeatState,
  getLabThrowerAnimState,
  getNextKongStep,
  getPinstripeCoverTargetX,
  getPinstripeDeskPose,
  getPs1ExplosionPalette,
  getRoadRopeSurfaceY,
  getShockCoilState,
  isEnemyInvulnerableToPlayer,
  isHollowPlankCenterGap,
  isSceneryPositionClear,
  isStageGoalReachable,
  isWithinSpinHit,
  normalizeGamepadAxes,
  pickRandomArenaTntSpot,
  resolveActiveCameraZone,
  resolveBonusExitOutcome,
  resolveBonusStageId,
  resolveCrashExpression,
  resolveCrashIdleAction,
  resolveCrateSpinOutcome,
  resolveDeathAnimationFreezeState,
  resolveEnemyDeathStyle,
  resolveHazardDeathStyle,
  resolveIntroBeatAt,
  resolveTurtleStompOutcome,
  resolveVenusFlytrapLandingOutcome,
  shouldBrioMutate,
  shouldIgnorePlayerHarm,
  shouldResetBossOnRespawn,
  shouldSpinHitLooseFruit,
  shouldTriggerFrontFlip,
  shouldTriggerIdleCutscene,
  stepCheatCodeBuffer,
  stepJumpTiming,
  stepShiftCheatSequence,
} from './rules';
import type { DeathStyle } from './types';
import { STAGE_LIST, STAGES } from './levels';

test('clampDt caps spikes at 0.05s and guards invalid values', () => {
  assert.equal(clampDt(0.016), 0.016);
  assert.equal(clampDt(0.5), 0.05);
  assert.equal(clampDt(-1), 0);
  assert.equal(clampDt(Number.NaN), 0);
});

test('stepJumpTiming supports coyote time and jump buffering', () => {
  const offLedge = stepJumpTiming(
    { coyoteTimer: 0.12, jumpBufferTimer: 0 },
    false,
    false,
    0.04,
  );
  assert.equal(offLedge.shouldJump, false);
  assert.ok(offLedge.nextState.coyoteTimer > 0.05);

  const coyoteJump = stepJumpTiming(offLedge.nextState, false, true, 0.016);
  assert.equal(coyoteJump.shouldJump, true);
  assert.equal(coyoteJump.nextState.coyoteTimer, 0);

  const buffered = stepJumpTiming(
    { coyoteTimer: 0, jumpBufferTimer: 0 },
    false,
    true,
    0.016,
  );
  assert.equal(buffered.shouldJump, false);
  const landed = stepJumpTiming(buffered.nextState, true, false, 0.04);
  assert.equal(landed.shouldJump, true);
});

test('applyVariableJumpCut shortens jump when released while ascending', () => {
  assert.equal(applyVariableJumpCut(10, true), 4.5);
  assert.equal(applyVariableJumpCut(-4, true), -4);
  assert.equal(applyVariableJumpCut(10, false), 10);
});

test('computeWumpaCollection awards extra life at 100 fruits and wraps remainder', () => {
  const res = computeWumpaCollection(96, 4, 7);
  assert.equal(res.fruits, 3);
  assert.equal(res.lives, 5);
  assert.equal(res.extraLivesGained, 1);

  assert.deepEqual(computeWumpaCollection(99, 4, 1), {
    fruits: 0,
    lives: 5,
    extraLivesGained: 1,
  });
  assert.equal(TNT_FUSE_SECONDS, 3.0);
});

test('computeDamageOutcome uses Tiki mask shield before costing a life', () => {
  const shielded = computeDamageOutcome(1, 3);
  assert.equal(shielded.newMaskLevel, 0);
  assert.equal(shielded.newLives, 3);
  assert.equal(shielded.gameOver, false);

  const hurtWithLives = computeDamageOutcome(0, 3);
  assert.equal(hurtWithLives.newLives, 2);
  assert.equal(hurtWithLives.respawnAtCheckpoint, true);
  assert.equal(hurtWithLives.gameOver, false);

  const finalHit = computeDamageOutcome(0, 1);
  assert.equal(finalHit.newLives, 0);
  assert.equal(finalHit.gameOver, true);
});

test('crate spin outcomes award 10 Wumpa and differentiate TNT, Nitro, Iron, Switch, Hidden, and Wumpa crates', () => {
  assert.equal(resolveCrateSpinOutcome('tnt').action, 'start_tnt');
  assert.equal(resolveCrateSpinOutcome('nitro').action, 'explode_instant');
  assert.equal(resolveCrateSpinOutcome('iron').action, 'indestructible');
  assert.equal(resolveCrateSpinOutcome('switch').action, 'activate_switch');
  assert.equal(resolveCrateSpinOutcome('wood').wumpaReward, 10);
  assert.equal(resolveCrateSpinOutcome('wumpa').wumpaReward, 10);
  assert.equal(resolveCrateSpinOutcome('bounce').wumpaReward, 10);
  assert.equal(resolveCrateSpinOutcome('hidden').wumpaReward, 10);
  assert.equal(resolveCrateSpinOutcome('checkpoint').wumpaReward, 10);
  assert.equal(resolveCrateSpinOutcome('checkpoint').setCheckpoint, true);
  assert.equal(resolveCrateSpinOutcome('mask').grantMask, true);
});

test('spin hit checks proximity and boss phase escalates across HP thresholds including 3-HP Brio', () => {
  assert.equal(isWithinSpinHit(0, 1, 0, 1.4, 1.2, 0.4), true);
  assert.equal(isWithinSpinHit(0, 1, 0, 3.0, 1.2, 0.0), false);

  assert.equal(computeBossPhase(4, 4), 1);
  assert.equal(computeBossPhase(2, 4), 2);
  assert.equal(computeBossPhase(1, 4), 3);

  assert.equal(computeBossPhase(3, 3), 1);
  assert.equal(computeBossPhase(2, 3), 2);
  assert.equal(computeBossPhase(1, 3), 3);

  const zeroShake = computeTraumaShake(0, 1.2);
  assert.equal(zeroShake.offsetX, 0);
  const fullShake = computeTraumaShake(1, 0.5);
  const halfShake = computeTraumaShake(0.5, 0.5);
  assert.ok(Math.abs(fullShake.offsetX) > Math.abs(halfShake.offsetX) * 3.5);
});

test('front-flip trigger, gamepad deadzone normalization, and 3D aim velocity behave accurately', () => {
  assert.equal(shouldTriggerFrontFlip(0, 0), false);
  assert.equal(shouldTriggerFrontFlip(1, 0), true);
  assert.equal(shouldTriggerFrontFlip(0, 4.2), true);

  assert.deepEqual(normalizeGamepadAxes(0.12, -0.18, 0.22), { x: 0, y: 0 });
  assert.deepEqual(normalizeGamepadAxes(-0.85, 0.65, 0.22), { x: -0.85, y: 0.65 });

  const vel = compute3dAimVelocity(0, 3, -3, 0, 1, 5, 20);
  assert.ok(vel.vy < 0);
  assert.ok(vel.vz > 0);
  assert.ok(Math.abs(Math.hypot(vel.vx, vel.vy, vel.vz) - 20) < 0.001);
});

test('level progress, path progress, 2D camera zones, and clear gem evaluation', () => {
  assert.equal(computeLevelProgressPct(0, 0, -240), 0);
  assert.equal(computeLevelProgressPct(-120, 0, -240), 50);
  assert.equal(computeLevelProgressPct(-260, 0, -240), 100);
  assert.equal(computePathProgressPct(30, -90, 0, 0, 60, -180), 50);
  assert.equal(didEarnClearGem(24, 24, 'platformer'), true);
  assert.equal(didEarnClearGem(23, 24, 'platformer'), false);

  const zones = [
    {
      id: 'z-2d',
      xMin: 2,
      xMax: 42,
      zMin: -65,
      zMax: -55,
      mode: 'side2d' as const,
      corridorZ: -60,
      corridorZHalfWidth: 0.75,
    },
  ];
  assert.equal(resolveActiveCameraZone(0, -40, zones), null);
  assert.equal(resolveActiveCameraZone(18, -60, zones)?.id, 'z-2d');
  assert.equal(clampToCorridorZ(-65, -60, 0.75), -60.75);
  assert.equal(clampToCorridorZ(-58, -60, 0.75), -59.25);
});

test('higher jump velocity, centered front flip transform, parabolic rock throws, Kong 4+1 sequence, and 2-min idle cutscene trigger', () => {
  assert.ok(JUMP_VELOCITY >= 18);

  const fStart = computeFrontFlipTransform(0, 0.92);
  assert.equal(fStart.angleX, 0);
  assert.equal(fStart.offsetY, 0);

  const fMid = computeFrontFlipTransform(0.5, 0.92);
  assert.ok(Math.abs(fMid.angleX - Math.PI) < 0.001);
  assert.ok(Math.abs(fMid.offsetY - 1.84) < 0.001);
  assert.ok(Math.abs(fMid.offsetZ) < 0.001);

  const fEnd = computeFrontFlipTransform(1, 0.92);
  assert.ok(Math.abs(fEnd.offsetY) < 0.001);
  assert.ok(Math.abs(fEnd.offsetZ) < 0.001);

  const g = -24;
  const throwVel = computeParabolicThrowVelocity(4, 2.5, -3.5, -2, 0.4, 3.8, 1.0, g);
  const landY = 2.5 + throwVel.vy * 1.0 + 0.5 * g * 1.0 * 1.0;
  assert.ok(Math.abs(landY - 0.4) < 0.001);
  assert.ok(throwVel.vy > 8);

  assert.equal(getNextKongStep(0), 'normal');
  assert.equal(getNextKongStep(3), 'normal');
  assert.equal(getNextKongStep(4), 'heavy');
  assert.equal(getNextKongStep(5), 'taunt');

  assert.equal(IDLE_CUTSCENE_TIMEOUT_SECONDS, 120);
  assert.equal(shouldTriggerIdleCutscene(119.9, 'title', false), false);
  assert.equal(shouldTriggerIdleCutscene(120, 'title', false), true);
  assert.equal(shouldTriggerIdleCutscene(125, 'title', true), false);
  assert.equal(shouldTriggerIdleCutscene(125, 'playing', false), false);
});

test('all platformer stages have reachable spawn-to-goal jumps with no impossible gaps', () => {
  for (const stage of STAGE_LIST) {
    if (stage.kind !== 'platformer') continue;
    const check = isStageGoalReachable(stage);
    assert.equal(
      check.reachable,
      true,
      `${stage.id} goal should be reachable (maxStepGap=${check.maxStepGap})`,
    );
  }
});

test('all stage props and perimeter volcano/hill placements stay clear of platforms and 2D camera lanes', () => {
  for (const stage of STAGE_LIST) {
    if (stage.kind !== 'platformer') continue;

    for (const prop of stage.props) {
      if (!['palm', 'rock', 'cliff', 'totem', 'crystal', 'waterfall'].includes(prop.kind)) continue;
      const r = prop.kind === 'palm' || prop.kind === 'totem' ? 0.55 : prop.kind === 'rock' || prop.kind === 'crystal' ? 1.15 : 1.5;
      assert.equal(
        isSceneryPositionClear(prop.x, prop.z, r, stage),
        true,
        `${stage.id} prop ${prop.kind} at (${prop.x}, ${prop.z}) clips a platform or 2D camera corridor`,
      );
    }

    assert.equal(
      isSceneryPositionClear(stage.spawn.x, stage.spawn.z, 13, stage),
      false,
      'A large hill placed on spawn should be rejected as clipping',
    );
  }
});

test('Crash expression and idle action resolvers switch cleanly between grin, scared run, shock fall, and idle behaviors', () => {
  assert.equal(
    resolveCrashExpression({
      horizSpeed: 8.5,
      velY: 0,
      velZ: 6.2,
      grounded: true,
      spinning: false,
      dangerNearby: false,
    }),
    'scared',
  );
  assert.equal(
    resolveCrashExpression({
      horizSpeed: 7.5,
      velY: 0,
      velZ: -6.0,
      grounded: true,
      spinning: false,
      dangerNearby: true,
    }),
    'scared',
  );
  assert.equal(
    resolveCrashExpression({
      horizSpeed: 2.0,
      velY: -16.0,
      velZ: 0,
      grounded: false,
      spinning: false,
      dangerNearby: false,
    }),
    'shock',
  );
  assert.equal(
    resolveCrashExpression({
      horizSpeed: 8.5,
      velY: 0,
      velZ: 6.2,
      grounded: true,
      spinning: true,
      dangerNearby: true,
    }),
    'grin',
  );

  assert.equal(resolveCrashIdleAction(1.0), 'breathe');
  assert.equal(resolveCrashIdleAction(3.0), 'tap_look');
  assert.equal(resolveCrashIdleAction(6.5), 'wumpa_toss');
  assert.equal(resolveCrashIdleAction(9.5), 'stretch_shuffle');
});

test('Koala Kong random TNT spawns, high-arc boulders clearing minecarts, and 6-HP Dr. N. Brio mutation rules', () => {
  const minSpot = pickRandomArenaTntSpot(0, 0);
  const maxSpot = pickRandomArenaTntSpot(1, 1);
  assert.ok(minSpot.x >= -5.8 && maxSpot.x <= 5.8);
  assert.ok(minSpot.z >= 1.2 && maxSpot.z <= 5.1);

  const midSpotA = pickRandomArenaTntSpot(0.15, 0.8);
  const midSpotB = pickRandomArenaTntSpot(0.85, 0.25);
  assert.notEqual(midSpotA.x, midSpotB.x);
  assert.notEqual(midSpotA.z, midSpotB.z);

  // High-arc Kong boulder trajectory (gravity = -22, launch height 3.25) clears minecart height (y <= 1.9 at z = -1.3)
  const gKong = -22;
  const flightTime = 1.45;
  const velKong = computeParabolicThrowVelocity(4.2, 3.25, -4.6, -1.5, 0.75, 2.8, flightTime, gKong);
  const tOverTrack = 0.51; // (-1.3 - (-4.6)) / (2.8 - (-4.6)) * 1.45 ~ 0.65s; check t=0.51s..0.65s
  const yOverTrack = 3.25 + velKong.vy * tOverTrack + 0.5 * gKong * tOverTrack * tOverTrack;
  assert.ok(yOverTrack > 4.5, `Expected Kong boulder apex height over minecart track > 4.5, got ${yOverTrack}`);

  // 6-HP Brio mutates only once HP drops to <= 3
  assert.equal(STAGES['ch4-boss'].bossMaxHp, 6);
  assert.equal(shouldBrioMutate(6, 6, false), false);
  assert.equal(shouldBrioMutate(4, 6, false), false);
  assert.equal(shouldBrioMutate(3, 6, false), true);
  assert.equal(shouldBrioMutate(3, 6, true), false);
  assert.equal(shouldBrioMutate(0, 6, false), false);
});

test('Toxic Waste acid barrels bounce cyclically, Pinstripe cover blocks bullets, and Chapter 5/6 chain links correctly', () => {
  const pose0 = getAcidBarrelPose(0, 6.0, 0, 16);
  const posePeak = getAcidBarrelPose(16 / 4 / 6.0 / 2, 6.0, 0, 16);
  assert.equal(pose0.travel, 0);
  assert.ok(posePeak.bounceY > 1.3 && posePeak.bounceY <= 1.7);
  const poseWrap = getAcidBarrelPose(16 / 6.0, 6.0, 0, 16);
  assert.ok(poseWrap.travel < 0.01);

  // Desk, vertically flipped table, and armchairs block Tommy-gun bullets below their top, while open lanes & high shots pass over
  assert.equal(doesPinstripeCoverBlock(0, 0.8, -1.6), true);
  assert.equal(doesPinstripeCoverBlock(-1.8, 0.9, 1.55), true);
  assert.equal(doesPinstripeCoverBlock(-4.2, 0.7, 1.85), true);
  assert.equal(doesPinstripeCoverBlock(4.2, 0.7, 1.85), true);
  assert.equal(doesPinstripeCoverBlock(0, 2.2, -1.6), false);
  assert.equal(doesPinstripeCoverBlock(0, 0.8, 2.5), false);
  assert.ok(Math.abs(getPinstripeCoverTargetX(0, 1)) <= 4.5);

  // Chapter progression: Ch4 Brio -> Ch5 Toxic Waste -> Ch5 Pinstripe -> Ch6 Cortex Castle -> Ch6 Cortex
  assert.equal(STAGES['ch4-boss'].nextStageId, 'toxic-level');
  assert.equal(STAGES['toxic-level'].chapter, 5);
  assert.equal(STAGES['toxic-level'].theme, 'toxic');
  assert.equal(STAGES['toxic-level'].nextStageId, 'toxic-boss');
  assert.equal(STAGES['toxic-boss'].chapter, 5);
  assert.equal(STAGES['toxic-boss'].bossKind, 'pinstripe');
  assert.equal(STAGES['toxic-boss'].nextStageId, 'ch5-level');
  assert.equal(STAGES['ch5-level'].chapter, 6);
  assert.equal(STAGES['ch5-boss'].chapter, 6);

  assert.equal(formatBestTimeComparison(12, null), null);
  assert.equal(formatBestTimeComparison(12, undefined), null);
  assert.deepEqual(formatBestTimeComparison(18.7, 25.4), {
    bestLabel: 'BEST 25s',
    deltaLabel: '-7s',
    ahead: true,
  });
  assert.deepEqual(formatBestTimeComparison(25.9, 25.2), {
    bestLabel: 'BEST 25s',
    deltaLabel: 'EVEN',
    ahead: true,
  });
  assert.deepEqual(formatBestTimeComparison(31.2, 25.9), {
    bestLabel: 'BEST 25s',
    deltaLabel: '+6s',
    ahead: false,
  });
});

test('all 6 bosses reset on respawn, Ripper Roo has true jump gaps, Pinstripe fights atop desk, and all 6 levels are longer with distinct enemies', () => {
  assert.equal(shouldResetBossOnRespawn('boss', false), true);
  assert.equal(shouldResetBossOnRespawn('boss', true), false);
  assert.equal(shouldResetBossOnRespawn('platformer', false), false);

  // Ripper Roo 3x3 grid pads must have >= 2.2 unit water gaps between adjacent pads
  const pads = STAGES['ch2-boss'].platforms;
  assert.equal(pads.length, 9);
  for (let i = 0; i < pads.length; i++) {
    for (let j = i + 1; j < pads.length; j++) {
      const a = pads[i];
      const b = pads[j];
      const dx = Math.abs(a.x - b.x) - (a.w + b.w) / 2;
      const dz = Math.abs(a.z - b.z) - (a.d + b.d) / 2;
      const gap = Math.max(dx, dz);
      assert.ok(gap >= 2.2, `Expected Ripper Roo gap >= 2.2 between ${a.id} and ${b.id}, got ${gap}`);
    }
  }

  // Pinstripe Potoroo stands on top of the mahogany desk during intro/windup/attack, then drops to floor on vulnerable
  const pAttack = getPinstripeDeskPose('attack', 1.2, 2);
  assert.equal(pAttack.onDesk, true);
  assert.ok(pAttack.targetY >= 1.4 && pAttack.targetZ <= -1.4);
  assert.ok(pAttack.bulletsPerVolley >= 38);
  assert.ok(pAttack.shotInterval <= 0.11);
  const pVuln = getPinstripeDeskPose('vulnerable', 1.2, 2);
  assert.equal(pVuln.onDesk, false);
  assert.equal(pVuln.targetY, 0);

  // Toxic Waste has >= 3 animated spin-able labThrowers linked to acidBarrel hazards and zero static toxicLabGuy props
  const toxicStage = STAGES['toxic-level'];
  const throwers = toxicStage.enemies.filter((e) => e.kind === 'labThrower');
  assert.ok(throwers.length >= 3);
  for (const th of throwers) {
    assert.ok(toxicStage.hazards.some((h) => h.id === th.linkedHazardId && h.kind === 'acidBarrel'));
  }
  assert.equal(
    toxicStage.props.some((p) => (p.kind as string) === 'toxicLabGuy'),
    false,
  );

  const pickup = getLabThrowerAnimState(0.1);
  const lift = getLabThrowerAnimState(0.45);
  const release = getLabThrowerAnimState(0.7);
  assert.equal(pickup.phase, 'pickup');
  assert.equal(lift.phase, 'lift');
  assert.equal(release.phase, 'throw');
  assert.equal(release.holdBarrelVisible, false);

  // All 6 main platformer levels are extended (goalZ <= -250, >= 25 platforms) and introduce distinct enemy kinds
  const enemySets: string[] = [];
  for (const s of STAGE_LIST) {
    if (s.kind === 'platformer') {
      if (s.bonus) {
        assert.equal(s.cameraZones?.[0]?.mode, 'side2d', `${s.id} bonus round must be strictly 2D`);
        assert.ok((s.goalX ?? 0) >= 24, `${s.id} bonus goalX should be >= 24`);
        assert.ok(s.crates.length >= 10, `${s.id} bonus round should feature >= 10 crates`);
      } else if (s.secret) {
        if (s.id === 'stormy-ascent') {
          assert.ok((s.goalX ?? 0) >= 150, `${s.id} 2D goalX should be >= 150, got ${s.goalX}`);
        } else {
          assert.ok(s.goalZ <= -250, `${s.id} 3D goalZ should be <= -250, got ${s.goalZ}`);
        }
        assert.ok(s.platforms.length >= 22, `${s.id} platforms length should be >= 22, got ${s.platforms.length}`);
      } else {
        assert.ok(s.goalZ <= -250, `${s.id} goalZ should be <= -250, got ${s.goalZ}`);
        assert.ok(s.platforms.length >= 25, `${s.id} platforms length should be >= 25, got ${s.platforms.length}`);
        enemySets.push(
          Array.from(new Set(s.enemies.map((e) => e.kind)))
            .sort()
            .join(','),
        );
      }
    } else if (s.id === 'ch2-boss') {
      assert.ok((s.bossMaxHp ?? 0) >= 4, `${s.id} bossMaxHp should be >= 4`);
    } else {
      assert.ok((s.bossMaxHp ?? 0) >= 5, `${s.id} bossMaxHp should be >= 5`);
    }
  }
  assert.equal(new Set(enemySets).size, enemySets.length, 'Each main platformer level should have distinct enemies');
});

test('Aku Aku mask crates are rare across all stages with zero freebies near spawn', () => {
  let totalMasks = 0;
  for (const s of STAGE_LIST) {
    const masks = s.crates.filter((c) => c.kind === 'mask');
    totalMasks += masks.length;
    if (s.kind === 'platformer') {
      assert.ok(masks.length <= 2, `${s.id} should have <= 2 Aku Aku crates, got ${masks.length}`);
      for (const m of masks) {
        if (s.id === 'stormy-ascent') {
          assert.ok(m.x >= 3.0, `${s.id} Aku Aku crate ${m.id} should be within level bounds, got x=${m.x}`);
        } else if (s.id === 'road-to-nowhere') {
          assert.ok(m.z <= -80, `${s.id} Aku Aku crate ${m.id} should be deep in stage (z <= -80), got z=${m.z}`);
        } else if (s.secret || s.bonus) {
          assert.ok(m.x >= 18, `${s.id} Aku Aku crate ${m.id} should not spawn right at start, got x=${m.x}`);
        } else {
          assert.ok(m.z <= -80, `${s.id} Aku Aku crate ${m.id} should be deep in stage (z <= -80), got z=${m.z}`);
        }
      }
    } else if (s.id !== 'ch5-boss') {
      assert.equal(masks.length, 0, `Early boss ${s.id} should not give free Aku Aku crates`);
    }
  }
  assert.ok(totalMasks <= 10, `Total Aku Aku crates should be <= 10 across the entire game, got ${totalMasks}`);
});

test('all funny death animations last at least 3.5 seconds, map accurately by hazard/enemy, disable world animations, and pulse skeleton shockwaves', () => {
  const styles: DeathStyle[] = [
    'pit',
    'explosion',
    'angel',
    'squash',
    'electrocution',
    'acid',
    'burn',
    'cameraSplat',
    'sliced',
    'drowning',
    'eaten',
    'spinFaint',
  ];
  for (const style of styles) {
    assert.ok(
      getDeathSequenceDuration(style) >= MIN_DEATH_SEQUENCE_SECONDS,
      `Death style ${style} must be >= ${MIN_DEATH_SEQUENCE_SECONDS}s`,
    );
    assert.ok(DEATH_SEQUENCE_DURATIONS[style] >= 3.5);
  }

  assert.equal(resolveHazardDeathStyle('shockCoil'), 'electrocution');
  assert.equal(resolveHazardDeathStyle('boulder'), 'squash');
  assert.equal(resolveHazardDeathStyle('crusher'), 'squash');
  assert.equal(resolveHazardDeathStyle('acidBarrel'), 'squash');
  assert.equal(resolveHazardDeathStyle('slimejet'), 'acid');
  assert.equal(resolveHazardDeathStyle('lavaGeyser'), 'burn');
  assert.equal(resolveHazardDeathStyle('firebar'), 'burn');
  assert.equal(resolveHazardDeathStyle('steamJet'), 'burn');

  assert.equal(resolveEnemyDeathStyle('drone'), 'electrocution');
  assert.equal(resolveEnemyDeathStyle('toxicRat'), 'acid');
  assert.equal(resolveEnemyDeathStyle('labThrower'), 'acid');
  assert.equal(resolveEnemyDeathStyle('magmaBat'), 'burn');
  assert.equal(resolveEnemyDeathStyle('castleGuard'), 'cameraSplat');
  assert.equal(resolveEnemyDeathStyle('sawmine'), 'explosion');
  assert.equal(resolveEnemyDeathStyle('crab'), 'angel');

  // When dying, ALL background/world/entity animations must pause so death sequence appears clear
  const frozen = resolveDeathAnimationFreezeState(3.2);
  assert.equal(frozen.worldAnimationsDisabled, true);
  assert.equal(frozen.platformsPaused, true);
  assert.equal(frozen.hazardsPaused, true);
  assert.equal(frozen.enemiesPaused, true);
  assert.equal(frozen.bossPaused, true);
  assert.equal(frozen.ambientParticlesPaused, true);

  const running = resolveDeathAnimationFreezeState(0);
  assert.equal(running.worldAnimationsDisabled, false);
  assert.equal(running.platformsPaused, false);

  // Electrocution oscillates skeleton + blue lightning shockwave -> dizzy -> soot collapse
  const s0 = getElectrocutionBeatState(0.0);
  const s1 = getElectrocutionBeatState(0.06);
  assert.equal(s0.phase, 'shockwave');
  assert.equal(s0.showSkeleton, true);
  assert.equal(s1.showSkeleton, false);
  assert.ok(s0.shockwaveScale > 0);

  const sDizzy = getElectrocutionBeatState(2.2);
  assert.equal(sDizzy.phase, 'dizzy');
  assert.equal(sDizzy.showSkeleton, false);

  const sCollapse = getElectrocutionBeatState(3.4);
  assert.equal(sCollapse.phase, 'collapse');
  assert.ok(sCollapse.collapseScaleY <= 0.15);

  // Cortex Castle shock coils damage standing/walking players cleanly while letting high jumps clear them
  assert.equal(doesShockCoilHitPlayer(0, 0.7, -31, 0, 0.7, -31, 5.2, true), true);
  assert.equal(doesShockCoilHitPlayer(0, 2.35, -31, 0, 0.7, -31, 5.2, true), false);
  assert.equal(doesShockCoilHitPlayer(0, 0.7, -31, 0, 0.7, -31, 5.2, false), false);
  assert.equal(getShockCoilState(1.2, 2.0, 0.2).active, true);
});

test('computeCrateSquashStretch produces subtle volume-preserving squash then rebound stretch back to 1', () => {
  assert.deepEqual(computeCrateSquashStretch(0, 0.24, 0.14), { scaleXZ: 1, scaleY: 1 });
  assert.deepEqual(computeCrateSquashStretch(0.24, 0.24, 0.14), { scaleXZ: 1, scaleY: 1 });

  // Initial impact compresses vertically and widens horizontally while preserving volume
  const squash = computeCrateSquashStretch(0.055, 0.24, 0.14);
  assert.ok(squash.scaleY < 1 && squash.scaleY >= 0.72);
  assert.ok(squash.scaleXZ > 1);
  assert.ok(Math.abs(squash.scaleXZ * squash.scaleXZ * squash.scaleY - 1) < 1e-6);

  // Rebound stretches upward subtly while narrowing horizontally and preserving volume
  const stretch = computeCrateSquashStretch(0.17, 0.24, 0.14);
  assert.ok(stretch.scaleY > 1 && stretch.scaleY <= 1.28);
  assert.ok(stretch.scaleXZ < 1);
  assert.ok(Math.abs(stretch.scaleXZ * stretch.scaleXZ * stretch.scaleY - 1) < 1e-6);
});

test('spinning loose Wumpa fruits knocks them away instead of collecting, enemy spin launches outward, and PS1 explosions differentiate TNT vs Nitro', () => {
  assert.equal(shouldSpinHitLooseFruit(0, 0, 0, 1.2, 0.4, 0, true, false), true);
  assert.equal(shouldSpinHitLooseFruit(0, 0, 0, 1.2, 0.4, 0, false, false), false);
  assert.equal(shouldSpinHitLooseFruit(0, 0, 0, 1.2, 0.4, 0, true, true), false);
  assert.equal(shouldSpinHitLooseFruit(0, 0, 0, 3.5, 0.4, 0, true, false), false);

  const launch = computeSpinLaunchVelocity(0, 0, 3, -4, 25, 14.5);
  assert.ok(Math.abs(Math.hypot(launch.vx, launch.vz) - 25) < 1e-6);
  assert.equal(launch.vy, 14.5);
  assert.ok(launch.vx > 0 && launch.vz < 0);

  const tntPal = getPs1ExplosionPalette('tnt');
  const nitroPal = getPs1ExplosionPalette('nitro');
  assert.ok(tntPal.fireballCount >= 6 && tntPal.splinterCount >= 6);
  assert.ok(nitroPal.fireballCount >= 6 && nitroPal.splinterCount >= 6);
  assert.notEqual(tntPal.ringColor, nitroPal.ringColor);
  assert.notEqual(tntPal.splinterColor, nitroPal.splinterColor);
});

test('default jump animation raises both arms overhead expressively, and intro cutscene timeline prohibits white flash, magenta vortex, and light-cone meshes', () => {
  const risingPose = computeDefaultJumpPose(16, 0.5);
  assert.ok(risingPose.leftArmZ <= -2.1, `Expected left arm raised high (<= -2.1 rad), got ${risingPose.leftArmZ}`);
  assert.ok(risingPose.rightArmZ >= 2.1, `Expected right arm raised high (>= 2.1 rad), got ${risingPose.rightArmZ}`);
  assert.ok(risingPose.armPitchX < -0.3);

  const fallingPose = computeDefaultJumpPose(-8, 0.5);
  assert.ok(fallingPose.leftArmZ <= -1.9);
  assert.ok(fallingPose.rightArmZ >= 1.9);

  const expectedBeats: Array<[number, string, number]> = [
    [1.5, 'blimp_tower', 1],
    [10.0, 'vortex_tilt_table', 2],
    [24.0, 'cages_bulb_orb', 3],
    [34.5, 'monitor_reject_chase', 4],
    [38.2, 'window_smash_fall', 5],
    [42.0, 'tawna_assistants', 6],
  ];
  for (const [sec, beat, shotNumber] of expectedBeats) {
    const res = resolveIntroBeatAt(sec);
    assert.equal(res.beat, beat);
    assert.equal(res.shotNumber, shotNumber);
    assert.equal(res.useWhiteFlash, false);
    assert.equal(res.useMagentaVortex, false);
    assert.equal(res.showLightConeMesh, false);
  }
});

test('cheat code sequence unlocks Stormy Ascent for both held Shift + A B C D and sequential Shift -> A B C D while rejecting unshifted keys', () => {
  // Plain a b c d without Shift must NOT unlock
  let unshiftedBuf = '';
  for (const [k, c] of [
    ['a', 'KeyA'],
    ['b', 'KeyB'],
    ['c', 'KeyC'],
    ['d', 'KeyD'],
  ]) {
    assert.equal(extractShiftCheatKey(k, c, false), null);
    const res = stepShiftCheatSequence(unshiftedBuf, k, c, false);
    assert.equal(res.unlocked, false);
    unshiftedBuf = res.nextBuffer;
  }

  // Case 1: Holding Shift continuously while pressing A B C D
  let heldBuf = '';
  heldBuf = stepShiftCheatSequence(heldBuf, 'Shift', 'ShiftLeft', true).nextBuffer;
  for (const [k, c] of [
    ['A', 'KeyA'],
    ['B', 'KeyB'],
    ['c', 'KeyC'],
  ]) {
    const s = stepShiftCheatSequence(heldBuf, k, c, true);
    assert.equal(s.unlocked, false);
    heldBuf = s.nextBuffer;
  }
  assert.equal(stepShiftCheatSequence(heldBuf, 'D', 'KeyD', true).unlocked, true);

  // Case 2: Re-pressing Shift before each letter (Shift+A, release, Shift+B, etc.)
  let repBuf = '';
  for (const [k, c] of [
    ['A', 'KeyA'],
    ['B', 'KeyB'],
    ['C', 'KeyC'],
  ]) {
    repBuf = stepShiftCheatSequence(repBuf, 'Shift', 'ShiftLeft', true).nextBuffer;
    const s = stepShiftCheatSequence(repBuf, k, c, true);
    assert.equal(s.unlocked, false);
    repBuf = s.nextBuffer;
  }
  repBuf = stepShiftCheatSequence(repBuf, 'Shift', 'ShiftLeft', true).nextBuffer;
  assert.equal(stepShiftCheatSequence(repBuf, 'D', 'KeyD', true).unlocked, true);

  // Case 3: Sequential tap Shift -> release -> a -> b -> c -> d
  let seqBuf = stepShiftCheatSequence('', 'Shift', 'ShiftLeft', true).nextBuffer;
  for (const [k, c] of [
    ['a', 'KeyA'],
    ['b', 'KeyB'],
    ['c', 'KeyC'],
  ]) {
    const s = stepShiftCheatSequence(seqBuf, k, c, false);
    assert.equal(s.unlocked, false);
    seqBuf = s.nextBuffer;
  }
  assert.equal(stepShiftCheatSequence(seqBuf, 'd', 'KeyD', false).unlocked, true);

  // Case 4: Legacy buffer check for interrupted sequence
  let buf2 = '';
  for (const ch of ['A', 'B', 'Q', 'C', 'D']) {
    const s = stepCheatCodeBuffer(buf2, ch);
    assert.equal(s.unlocked, false);
    buf2 = s.nextBuffer;
  }
});

test('Stormy Ascent is strictly 2D, balanced, reachable, and swings pendulum blades cleanly', () => {
  const stormy = STAGES['stormy-ascent'];
  assert.ok(stormy);
  assert.equal(stormy.secret, true);
  assert.equal(stormy.spawn.z, 0);
  assert.equal(stormy.goalZ, 0);
  assert.ok(stormy.cameraZones && stormy.cameraZones.length === 1);
  assert.equal(stormy.cameraZones[0].mode, 'side2d');
  assert.equal(stormy.cameraZones[0].corridorZ, 0);
  assert.ok((stormy.cameraZones[0].corridorZHalfWidth ?? 1) <= 0.35);

  // Every fixed entity & platform stays on z = 0 (retracting Z steps extend out to z = 0)
  for (const p of stormy.platforms) {
    if (p.kind === 'moving' && p.moveAxis === 'z') {
      assert.ok(Math.abs(p.z + (p.moveAmp ?? 0)) < 0.01, `${p.id} should extend flush to z=0`);
    } else {
      assert.equal(p.z, 0, `${p.id} must be aligned on z=0`);
    }
  }
  for (const c of stormy.crates) assert.equal(c.z, 0);
  for (const e of stormy.enemies) assert.equal(e.z, 0);
  for (const h of stormy.hazards) assert.equal(h.z, 0);
  for (const f of stormy.fruits) assert.equal(f.z, 0);

  const reach = isStageGoalReachable(stormy);
  assert.equal(reach.reachable, true);
  assert.ok(reach.maxStepGap <= 4.5, `Stormy Ascent gaps should be well balanced, got ${reach.maxStepGap}`);

  // Authentic Stormy Ascent entity & platform roster matching PS1 gameplay
  assert.equal(stormy.enemies.filter((e) => e.kind === 'labThrower').length, 6);
  assert.equal(stormy.enemies.filter((e) => e.kind === 'condor').length, 9);
  const rollers = stormy.hazards.filter((h) => h.kind === 'spikeRoller');
  assert.ok(rollers.length >= 18, `Expected >= 18 spike rollers, got ${rollers.length}`);
  assert.ok(rollers.some((r) => r.axis === 'x'));
  assert.ok(rollers.some((r) => r.axis === 'z'));
  assert.ok(stormy.hazards.filter((h) => h.kind === 'ceilingSpike').length >= 2);
  assert.equal(stormy.hazards.filter((h) => h.kind === 'pendulumBlade').length, 3);
  assert.ok(stormy.crates.filter((c) => c.kind === 'checkpoint').length >= 7);
  assert.ok(stormy.crates.filter((c) => c.kind === 'life').length >= 2);
  assert.equal(stormy.crates.filter((c) => c.kind === 'mask').length, 2);
  assert.ok(stormy.platforms.some((p) => p.tint === 'redStair' && p.moveAxis === 'z'));
  assert.ok(stormy.platforms.some((p) => p.tint === 'steel' && p.moveAxis === 'y'));
  assert.ok(stormy.platforms.filter((p) => p.kind === 'crumbling').length >= 5);
  // Final 4-crate stack before exit warp
  assert.ok(
    ['sa-fc1', 'sa-fc2', 'sa-fc3', 'sa-fc4'].every((id) => stormy.crates.some((c) => c.id === id)),
    'Final 4-crate stack must exist before exit warp',
  );

  // Pendulum blade swing kinematics + sliced death style + raised passable Stormy Ascent axes
  assert.equal(resolveHazardDeathStyle('pendulumBlade'), 'sliced');
  assert.equal(resolveHazardDeathStyle('ceilingSpike'), 'sliced');
  assert.equal(resolveHazardDeathStyle('spikeRoller'), 'angel');
  assert.equal(resolveEnemyDeathStyle('condor'), 'angel');
  assert.equal(resolveEnemyDeathStyle('venusFlytrap'), 'eaten');
  assert.equal(resolveEnemyDeathStyle('piranha'), 'angel');

  // Condor patrol + Spike Roller Z-wall retraction (flush z=0 -> recessed z=-range) & hitboxes + Dynamic tower pit limit
  const condorR = computeCondorPose(113.2, 26.8, 0, 2.2, 0, 4.4);
  assert.equal(condorR.dir, 1);
  assert.equal(condorR.x, 113.2);
  const condorPeak = computeCondorPose(113.2, 26.8, Math.PI / (2 * 2.2), 2.2, 0, 4.4);
  assert.ok(Math.abs(condorPeak.x - 117.6) < 0.05);

  const rollerOut = computeSpikeRollerPose(84.8, 20.1, 0, Math.PI / (2 * 1.85), 1.85, 0, 1.55, 'z');
  assert.ok(Math.abs(rollerOut.z) < 0.01, `Extended wall spike roller should be flush on z=0, got ${rollerOut.z}`);
  const rollerIn = computeSpikeRollerPose(84.8, 20.1, 0, (3 * Math.PI) / (2 * 1.85), 1.85, 0, 1.55, 'z');
  assert.ok(rollerIn.z <= -1.5, `Retracted wall spike roller should slide behind z<=-1.5, got ${rollerIn.z}`);

  assert.equal(doesSpikeRollerHitPlayer(84.8, 20.0, 0, 84.8, 20.1, 0), true);
  assert.equal(doesSpikeRollerHitPlayer(84.8, 20.0, 0, 84.8, 20.1, -1.55), false);
  assert.equal(doesCeilingSpikeHitPlayer(358.8, 42.1, 0, 358.8, 44.3, 0, 4.4), true);
  assert.equal(doesCeilingSpikeHitPlayer(358.8, 40.8, 0, 358.8, 44.3, 0, 4.4), false);

  const pitStart = computeStormyPitLimit(2, stormy.platforms);
  const pitSummit = computeStormyPitLimit(400, stormy.platforms);
  assert.ok(pitStart < -7 && pitStart > -11);
  assert.ok(pitSummit > 28 && pitSummit < 35, `Expected summit pit floor around y=30..33, got ${pitSummit}`);

  const p0 = computePendulumBladePose(70, 12, 4.0, 0, 2.0, 0, 0.9);
  assert.ok(Math.abs(p0.angle) < 1e-6);
  assert.ok(Math.abs(p0.tipY - 8.0) < 1e-6);
  const pPeak = computePendulumBladePose(70, 12, 4.0, Math.PI / 4, 2.0, 0, 0.9);
  assert.ok(pPeak.tipX > 72.5);
  assert.ok(pPeak.tipY > 8.0);

  // Every raised Stormy Ascent pendulum blade clears standing Crash over its platform during swing arcs
  for (const [hid, pid] of [
    ['sa-h1', 'sa-pend1'],
    ['sa-h2', 'sa-pend2'],
    ['sa-h3', 'sa-pend3'],
  ] as const) {
    const h = stormy.hazards.find((item) => item.id === hid)!;
    const plat = stormy.platforms.find((item) => item.id === pid)!;
    const floorTop = plat.y + plat.h / 2;
    const chainLen = h.length ?? 4.1;
    // Standing underneath at swing peak clears cleanly
    const swingAwayTipY = h.y - Math.cos(0.72) * chainLen;
    assert.equal(
      doesPendulumBladeHitPlayer(h.x, floorTop, 0, h.x, swingAwayTipY, 0),
      false,
      `${hid} should let Crash pass safely beneath raised swing arc`,
    );
    // Mid-jump up into the arc or direct tip intercept triggers slice cleanly
    const centerTipY = h.y - chainLen;
    assert.equal(
      doesPendulumBladeHitPlayer(h.x, floorTop + 0.55, 0, h.x, centerTipY, 0),
      true,
      `${hid} should slice Crash when jumping into the blade arc`,
    );
  }

  // Sliced-in-half walking-legs death sequence beats
  const slCut = computeSlicedDeathState(0.1);
  assert.equal(slCut.phase, 'slice');
  assert.equal(slCut.cutFlash, true);
  assert.equal(slCut.legsWalkDist, 0);
  const slWalk = computeSlicedDeathState(1.45);
  assert.equal(slWalk.phase, 'walkAway');
  assert.ok(slWalk.legsWalkDist > 2.5);
  assert.equal(slWalk.blink, true);
  const slSlump = computeSlicedDeathState(3.1);
  assert.equal(slSlump.phase, 'slump');
  assert.ok(slSlump.upperSlumpPitch > 0.3);

  // Chapter 2 level is Up The Creek with elevated river camera, log start/waterfall bridges, cloverpads, lilypads, mushrooms & piranha/flytrap threats
  const creek = STAGES['ch2-level'];
  assert.equal(creek.title, 'Up The Creek');
  assert.equal(creek.nextStageId, 'ch2-boss');
  assert.equal(creek.cameraZones?.[0]?.mode, 'topDown');
  assert.ok(creek.platforms.some((p) => p.tint === 'lilypad'));
  assert.ok(creek.platforms.some((p) => p.tint === 'cloverpad'));
  assert.ok(creek.platforms.some((p) => p.tint === 'log'));
  assert.ok(creek.props.some((p) => p.kind === 'mushroom'));
  assert.ok(creek.props.some((p) => p.kind === 'totem'));
  assert.ok(creek.enemies.some((e) => e.kind === 'venusFlytrap'));
  assert.ok(creek.enemies.some((e) => e.kind === 'piranha'));

  // Water drowning death sequence beats
  const drSplash = computeDrowningDeathState(0.15);
  assert.equal(drSplash.phase, 'splash');
  assert.equal(drSplash.ringVisible, true);
  assert.equal(drSplash.bubblesVisible, false);
  const drFlail = computeDrowningDeathState(1.25);
  assert.equal(drFlail.phase, 'flail');
  assert.equal(drFlail.bubblesVisible, true);
  assert.equal(drFlail.bodyVisible, true);
  const drSub = computeDrowningDeathState(3.4);
  assert.equal(drSub.phase, 'submerge');
  assert.equal(drSub.bubblesVisible, true);
  assert.equal(drSub.bodyVisible, false);

  const pirAir = computePiranhaLeapPose(0.9, 1.65, 0, 0, 3.2);
  assert.equal(pirAir.active, true);
  assert.ok(pirAir.y > 1.5);
  const pirSub = computePiranhaLeapPose(3.2, 1.65, 0, 0, 3.2);
  assert.equal(pirSub.active, false);
  assert.ok(pirSub.y < 0);

  assert.equal(computeVenusFlytrapState(0.2, 1.0, 0).mode, 'idle');
  // Delayed closing: even at u = 0.54 it remains idle/open before telegraphing at 0.56..0.74
  assert.equal(computeVenusFlytrapState(Math.PI * 1.08, 1.0, 0).mode, 'idle');
  assert.equal(computeVenusFlytrapState(Math.PI * 1.2, 1.0, 0).mode, 'telegraph');
  assert.equal(computeVenusFlytrapState(Math.PI * 1.55, 1.0, 0).lethalSnap, true);

  // Open flytrap acts as a bounce pad; snapping flytrap eats Crash
  assert.equal(
    resolveVenusFlytrapLandingOutcome({ lethalSnap: false, playerY: 1.4, enemyY: 0.4, velY: -6.2 }),
    'bounce',
  );
  assert.equal(
    resolveVenusFlytrapLandingOutcome({ lethalSnap: true, playerY: 1.4, enemyY: 0.4, velY: -6.2 }),
    'eaten',
  );

  // Eaten death sequence beats: chomp -> chew belly bulge -> burp cloud + flying shoes -> landed shoes
  const eatChomp = computeEatenDeathState(0.2);
  assert.equal(eatChomp.phase, 'chomp');
  assert.equal(eatChomp.shoesVisible, false);
  const eatChew = computeEatenDeathState(1.2);
  assert.equal(eatChew.phase, 'chew');
  assert.equal(eatChew.crashVisible, false);
  assert.ok(eatChew.bellyBulge > 1.2);
  const eatBurp = computeEatenDeathState(2.55);
  assert.equal(eatBurp.phase, 'burp');
  assert.equal(eatBurp.burpVisible, true);
  assert.equal(eatBurp.shoesVisible, true);
  assert.ok(eatBurp.shoesOffsetY > 0.5);
  const eatLand = computeEatenDeathState(3.4);
  assert.equal(eatLand.phase, 'shoesLanded');
  assert.equal(eatLand.shoesVisible, true);

  // Up The Creek stepped waterfall river surface drops down two distinct falls
  assert.ok(getCreekRiverSurfaceY(-20) > 0.8);
  assert.ok(getCreekRiverSurfaceY(-80) < -0.5 && getCreekRiverSurfaceY(-80) > -1.3);
  assert.ok(getCreekRiverSurfaceY(-200) < -2.0);
});

test('Tawna, Brio, and Cortex bonus tokens trigger 2D crate-smashing challenges on 3rd pickup and exit safely with zero life loss', () => {
  let counts = { tawna: 0, brio: 0, cortex: 0 };
  let res = collectBonusToken(counts, 'tawna');
  assert.equal(res.triggerBonusStage, null);
  counts = res.nextCounts;
  res = collectBonusToken(counts, 'tawna');
  assert.equal(res.triggerBonusStage, null);
  counts = res.nextCounts;
  res = collectBonusToken(counts, 'tawna');
  assert.equal(res.triggerBonusStage, 'bonus-tawna');
  assert.equal(res.nextCounts.tawna, 0);

  assert.equal(resolveBonusStageId('tawna'), 'bonus-tawna');
  assert.equal(resolveBonusStageId('brio'), 'bonus-brio');
  assert.equal(resolveBonusStageId('cortex'), 'bonus-cortex');

  assert.deepEqual(resolveBonusExitOutcome({ lives: 4, fruits: 42, reason: 'pit' }), {
    loseLife: false,
    returnLives: 4,
    returnFruits: 42,
    completed: false,
  });
  assert.deepEqual(resolveBonusExitOutcome({ lives: 4, fruits: 77, reason: 'warp' }), {
    loseLife: false,
    returnLives: 4,
    returnFruits: 77,
    completed: true,
  });

  // Main stages provide sets of 3 bonus tokens and all 3 bonus stages are reachable 2D crate courses
  for (const bid of ['bonus-tawna', 'bonus-brio', 'bonus-cortex'] as const) {
    const bStage = STAGES[bid];
    assert.ok(bStage);
    assert.equal(bStage.bonus, true);
    assert.equal(bStage.spawn.z, 0);
    assert.equal(bStage.goalZ, 0);
    assert.equal(bStage.cameraZones?.[0]?.mode, 'side2d');
    for (const p of bStage.platforms) assert.equal(p.z, 0, `${bid} platform ${p.id} must be z=0`);
    for (const c of bStage.crates) assert.equal(c.z, 0, `${bid} crate ${c.id} must be z=0`);
    assert.equal(isStageGoalReachable(bStage).reachable, true, `${bid} bonus stage must be reachable`);
  }

  // Verify Tawna/Brio/Cortex token sets exist across the campaign
  const tokenTotals = { tawna: 0, brio: 0, cortex: 0 };
  for (const s of STAGE_LIST) {
    for (const tok of s.bonusTokens ?? []) {
      tokenTotals[tok.kind] += 1;
    }
  }
  assert.ok(tokenTotals.tawna >= 3, 'At least 3 Tawna tokens exist in campaign');
  assert.ok(tokenTotals.brio >= 3, 'At least 3 N. Brio tokens exist in campaign');
  assert.ok(tokenTotals.cortex >= 3, 'At least 3 N. Cortex tokens exist in campaign');
});

test('God Mode & Super Jump cheat toggles cleanly via Shift + G O D and protects against harm & pits', () => {
  assert.equal(GOD_MODE_CHEAT_CODE, 'GOD');
  assert.equal(computePlayerJumpVelocity(false), JUMP_VELOCITY);
  assert.equal(computePlayerJumpVelocity(true), JUMP_VELOCITY * SUPER_JUMP_MULTIPLIER);
  assert.ok(computePlayerJumpVelocity(true) > JUMP_VELOCITY * 1.5);

  assert.equal(shouldIgnorePlayerHarm(false), false);
  assert.equal(shouldIgnorePlayerHarm(true), true);
  assert.ok(computeGodModePitRecoveryY(-10) > -10);

  // Held Shift + G O D unlocks cheat
  let buf = stepShiftCheatSequence('', 'Shift', 'ShiftLeft', true, GOD_MODE_CHEAT_CODE).nextBuffer;
  buf = stepShiftCheatSequence(buf, 'g', 'KeyG', true, GOD_MODE_CHEAT_CODE).nextBuffer;
  buf = stepShiftCheatSequence(buf, 'o', 'KeyO', true, GOD_MODE_CHEAT_CODE).nextBuffer;
  assert.equal(
    stepShiftCheatSequence(buf, 'd', 'KeyD', true, GOD_MODE_CHEAT_CODE).unlocked,
    true,
  );

  // Unshifted typing during WASD gameplay (e.g. G, O, D) must NOT trigger cheat
  let rawBuf = '';
  for (const [k, c] of [
    ['g', 'KeyG'],
    ['o', 'KeyO'],
    ['d', 'KeyD'],
  ]) {
    const res = stepShiftCheatSequence(rawBuf, k, c, false, GOD_MODE_CHEAT_CODE);
    assert.equal(res.unlocked, false);
    rawBuf = res.nextBuffer;
  }
});

test('every Stormy Ascent checkpoint sits flush on a static stone platform clear of hazards, enemies, and other crates', () => {
  const stormy = STAGES['stormy-ascent'];
  const checkpoints = stormy.crates.filter((c) => c.kind === 'checkpoint');
  assert.ok(checkpoints.length >= 9, `Expected >= 9 safe checkpoints, got ${checkpoints.length}`);

  const staticStonePlatforms = stormy.platforms.filter(
    (p) => (!p.kind || p.kind === 'solid') && p.tint === 'stone',
  );

  for (const cp of checkpoints) {
    const host = staticStonePlatforms.find(
      (p) =>
        Math.abs(cp.x - p.x) <= p.w / 2 - 0.5 &&
        Math.abs(cp.y - (p.y + p.h / 2)) < 0.01,
    );
    assert.ok(
      host,
      `Checkpoint ${cp.id} at (${cp.x}, ${cp.y}) must rest flush on a static stone platform`,
    );

    // Must not overlap any other crate on the same platform
    for (const other of stormy.crates) {
      if (other.id === cp.id) continue;
      const dist = Math.hypot(cp.x - other.x, cp.y - other.y);
      assert.ok(
        dist >= 1.1,
        `Checkpoint ${cp.id} overlaps crate ${other.id} (dist=${dist.toFixed(2)})`,
      );
    }

    // Must not sit inside any hazard sweep or enemy patrol zone
    for (const h of stormy.hazards) {
      const hazardReachX =
        h.kind === 'pendulumBlade'
          ? (h.length ?? 4.1) + 0.8
          : h.axis === 'x'
            ? (h.range ?? 1.5) + 1.2
            : 1.5;
      if (Math.abs(cp.x - h.x) < hazardReachX && Math.abs(cp.y - h.y) < 3.0) {
        assert.fail(`Checkpoint ${cp.id} is too close to hazard ${h.id}`);
      }
    }

    for (const e of stormy.enemies) {
      if (e.kind === 'labThrower') {
        assert.ok(
          Math.abs(cp.x - e.x) >= 3.5 || cp.x > e.x,
          `Checkpoint ${cp.id} is inside labThrower ${e.id} fire lane`,
        );
      } else {
        const reach = (e.patrolRange ?? 0) + 1.1;
        if (Math.abs(cp.x - e.x) < reach && Math.abs(cp.y - e.y) < 2.2) {
          assert.fail(`Checkpoint ${cp.id} overlaps enemy ${e.id} patrol`);
        }
      }
    }
  }
});

test('Road to Nowhere rope-walk exploit, plank types, hogs, turtle flip-bounce, 5-span layout, and Shift+ROAD unlock all behave authentically', () => {
  const road = STAGES['road-to-nowhere'];
  assert.ok(road);
  assert.equal(road.secret, true);
  assert.equal(road.goalZ, -345);
  assert.equal(ROAD_BRIDGE_SPANS.length, 5);

  const counts = countStageCrates(road);
  assert.equal(counts.total, 49, `Expected 49 non-iron crates, got ${counts.total}`);
  assert.equal(road.bonusTokens?.length, 3);
  assert.equal(road.bonusTokens?.every((t) => t.kind === 'tawna'), true);
  assert.equal(isStageGoalReachable(road).reachable, true, 'Road to Nowhere must be reachable without using rope exploit');

  // Safe checkpoints rest flush on static bridgehead towers
  const checkpoints = road.crates.filter((c) => c.kind === 'checkpoint');
  assert.equal(checkpoints.length, 4);
  const stoneTowers = road.platforms.filter((p) => p.tint === 'stone' && p.kind !== 'switchBridge');
  for (const cp of checkpoints) {
    const tower = stoneTowers.find(
      (p) =>
        Math.abs(cp.x - p.x) <= p.w / 2 - 0.5 &&
        Math.abs(cp.z - p.z) <= p.d / 2 - 0.5 &&
        Math.abs(cp.y - (p.y + p.h / 2)) < 0.01,
    );
    assert.ok(tower, `Checkpoint ${cp.id} must rest on a stone tower`);
  }

  // Rope-Walk Exploit: landing on either left/right golden rope supports Crash over gaps, while drifting laterally slips off
  const span1 = ROAD_BRIDGE_SPANS[0];
  const midZ = (span1.zMax + span1.zMin) * 0.5;
  const ropeY = getRoadRopeSurfaceY(span1, midZ);
  assert.ok(ropeY > span1.deckY + 0.5 && ropeY < span1.deckY + 0.78);

  const leftRope = findRoadToNowhereRopeSupport(
    -ROAD_ROPE_OFFSET_X,
    ropeY - 0.02,
    ropeY + 0.35,
    midZ,
    -2.5,
    false,
  );
  assert.equal(leftRope.onRope, true);
  assert.equal(leftRope.railX, -ROAD_ROPE_OFFSET_X);

  const rightRope = findRoadToNowhereRopeSupport(
    ROAD_ROPE_OFFSET_X,
    ropeY + 0.04,
    ropeY + 0.25,
    midZ,
    -1.0,
    true,
  );
  assert.equal(rightRope.onRope, true);

  // Drifting off the narrow rope strip fails support cleanly
  const slippedOff = findRoadToNowhereRopeSupport(
    ROAD_ROPE_OFFSET_X + ROAD_ROPE_HALF_WIDTH + 0.12,
    ropeY,
    ropeY + 0.1,
    midZ,
    -1.0,
    true,
  );
  assert.equal(slippedOff.onRope, false);

  // Rising jump does not snap down onto rope mid-takeoff
  const jumpingUp = findRoadToNowhereRopeSupport(
    -ROAD_ROPE_OFFSET_X,
    ropeY,
    ropeY - 0.1,
    midZ,
    12.0,
    false,
  );
  assert.equal(jumpingUp.onRope, false);

  // Ice plank friction, hollow center gap, 0.34s crumbling timer, boar invulnerability, and turtle flip-bounce
  assert.ok(computeGroundFrictionDamping('ice') < computeGroundFrictionDamping('solid'));
  assert.equal(computeCrumbleShakeSeconds('road-to-nowhere', 'crumbling'), 0.34);
  assert.equal(isHollowPlankCenterGap(0.0, 0.0, 3.8), true);
  assert.equal(isHollowPlankCenterGap(1.75, 0.0, 3.8), false);
  assert.equal(isEnemyInvulnerableToPlayer('boar'), true);
  assert.equal(isEnemyInvulnerableToPlayer('turtle'), false);
  assert.equal(resolveEnemyDeathStyle('boar'), 'squash');

  const flipFirst = resolveTurtleStompOutcome('road-to-nowhere', false);
  assert.equal(flipFirst.action, 'flip_bounce');
  assert.ok(flipFirst.bounceVelocity >= BOUNCE_CRATE_VELOCITY);

  // Shift + R O A D unlock cheat
  assert.equal(ROAD_TO_NOWHERE_CHEAT_CODE, 'ROAD');
  assert.ok(ROAD_TO_NOWHERE_STORAGE_KEY.length > 0);
  let buf = stepShiftCheatSequence('', 'Shift', 'ShiftLeft', true, ROAD_TO_NOWHERE_CHEAT_CODE).nextBuffer;
  buf = stepShiftCheatSequence(buf, 'R', 'KeyR', true, ROAD_TO_NOWHERE_CHEAT_CODE).nextBuffer;
  buf = stepShiftCheatSequence(buf, 'O', 'KeyO', true, ROAD_TO_NOWHERE_CHEAT_CODE).nextBuffer;
  buf = stepShiftCheatSequence(buf, 'A', 'KeyA', true, ROAD_TO_NOWHERE_CHEAT_CODE).nextBuffer;
  assert.equal(
    stepShiftCheatSequence(buf, 'D', 'KeyD', true, ROAD_TO_NOWHERE_CHEAT_CODE).unlocked,
    true,
  );
});

test('parseSavedProgress, mergeStageProgress, and stepFixedAccumulator behave deterministically', () => {
  assert.ok(PROGRESS_STORAGE_KEY.length > 0);
  assert.deepEqual(parseSavedProgress(null), {});
  assert.deepEqual(parseSavedProgress('not-json{'), {});
  assert.deepEqual(parseSavedProgress('[]'), {});

  const merged1 = mergeStageProgress({}, 'ch1-level', false, 42.5);
  assert.deepEqual(merged1['ch1-level'], {
    cleared: true,
    gemEarned: false,
    bestTime: 42.5,
    relic: 'gold',
  });

  const merged2 = mergeStageProgress(merged1, 'ch1-level', true, 51.0);
  assert.deepEqual(merged2['ch1-level'], {
    cleared: true,
    gemEarned: true,
    bestTime: 42.5,
    relic: 'gold',
  });

  const merged3 = mergeStageProgress(merged2, 'ch1-level', false, 36.2);
  assert.deepEqual(merged3['ch1-level'], {
    cleared: true,
    gemEarned: true,
    bestTime: 36.2,
    relic: 'platinum',
  });

  // Slower clear never downgrades earned platinum relic or gem
  const merged4 = mergeStageProgress(merged3, 'ch1-level', false, 120.0);
  assert.deepEqual(merged4['ch1-level'], {
    cleared: true,
    gemEarned: true,
    bestTime: 36.2,
    relic: 'platinum',
  });

  const parsed = parseSavedProgress(JSON.stringify(merged4));
  assert.deepEqual(parsed, merged4);

  const r1 = stepFixedAccumulator(0, 0.05);
  assert.equal(r1.steps, 3);
  assert.ok(r1.remainder >= 0 && r1.remainder < FIXED_TIMESTEP_SECONDS);

  const r2 = stepFixedAccumulator(0, 1 / 144);
  assert.equal(r2.steps, 0);
  assert.ok(r2.remainder > 0);

  const r3 = stepFixedAccumulator(0.2, 5.0);
  assert.ok(r3.steps <= MAX_FIXED_STEPS_PER_FRAME);
});

test('Time Trial Relics, saved GameOptions, career Continue stage, and per-biome/boss music themes behave deterministically', () => {
  // All 17 stages define monotonic relic thresholds (platinum < gold < sapphire)
  for (const s of STAGE_LIST) {
    const t = STAGE_RELIC_TARGETS[s.id];
    assert.ok(t, `Missing relic targets for ${s.id}`);
    assert.ok(t.platinum > 0 && t.platinum < t.gold && t.gold < t.sapphire, `Invalid thresholds on ${s.id}`);
    assert.equal(computeRelicTier(s.id, t.platinum), 'platinum');
    assert.equal(computeRelicTier(s.id, t.gold), 'gold');
    assert.equal(computeRelicTier(s.id, t.sapphire), 'sapphire');
    assert.equal(computeRelicTier(s.id, t.sapphire + 5), 'none');
  }

  assert.equal(relicRank('none'), 0);
  assert.equal(relicRank('sapphire'), 1);
  assert.equal(relicRank('gold'), 2);
  assert.equal(relicRank('platinum'), 3);
  assert.equal(formatRelicClock(65.04), '1:05:04');
  assert.equal(formatRelicClock(null), '0:00:00');

  // Career Continue progression
  assert.equal(resolveContinueStageId({}), null);
  const p1 = mergeStageProgress({}, 'ch1-level', false, 64);
  assert.equal(resolveContinueStageId(p1), 'ch1-boss');
  const p2 = mergeStageProgress(p1, 'ch1-boss', true, 24);
  assert.equal(resolveContinueStageId(p2), 'ch2-level');
  let pAll: typeof p2 = {};
  for (const id of MAIN_CAMPAIGN_STAGE_ORDER) {
    pAll = mergeStageProgress(pAll, id, true, 40);
  }
  assert.equal(resolveContinueStageId(pAll), 'ch5-boss');

  // Persistent options hydration & sanitization
  assert.ok(OPTIONS_STORAGE_KEY.length > 0);
  assert.deepEqual(parseSavedOptions(null), DEFAULT_GAME_OPTIONS);
  assert.deepEqual(parseSavedOptions('bad-json{'), DEFAULT_GAME_OPTIONS);
  assert.deepEqual(
    parseSavedOptions(JSON.stringify({ muted: true, crtScanlines: false, touchControls: 'on' })),
    {
      ...DEFAULT_GAME_OPTIONS,
      muted: true,
      crtScanlines: false,
      touchControls: 'on',
    },
  );
  assert.equal(parseSavedOptions(JSON.stringify({ touchControls: 'invalid' })).touchControls, 'auto');

  // Per-biome & boss music theme routing
  assert.equal(resolveStageMusicTheme(STAGES['ch1-level']), 'beach');
  assert.equal(resolveStageMusicTheme(STAGES['ch2-level']), 'ruins');
  assert.equal(resolveStageMusicTheme(STAGES['ch3-level']), 'volcano');
  assert.equal(resolveStageMusicTheme(STAGES['ch4-level']), 'machinery');
  assert.equal(resolveStageMusicTheme(STAGES['toxic-level']), 'toxic');
  assert.equal(resolveStageMusicTheme(STAGES['ch5-level']), 'castle');
  assert.equal(resolveStageMusicTheme(STAGES['ch1-boss']), 'boss');
  assert.equal(resolveStageMusicTheme(STAGES['toxic-boss']), 'boss');
  assert.equal(resolveStageMusicTheme(STAGES['ch5-boss']), 'boss');
});

test('Ripper Roo boss fight provides generous 3x3 stone pads, fair cycle timings, no Nitro spam, and adjacent-pad TNT hits', () => {
  const rooStage = STAGES['ch2-boss'];
  assert.equal(rooStage.platforms.length, 9);
  for (const pad of rooStage.platforms) {
    assert.ok(pad.w >= 3.3 && pad.d >= 3.3, `Expected larger Ripper Roo pad ${pad.id}, got ${pad.w}x${pad.d}`);
  }

  for (const phase of [1, 2, 3]) {
    const cfg = computeRipperRooCycleConfig(phase);
    assert.ok(cfg.comboCount <= 3, `Phase ${phase} comboCount should be <= 3`);
    assert.ok(cfg.hopDuration >= 0.84, `Phase ${phase} hopDuration should be >= 0.84s`);
    assert.ok(cfg.windupSeconds >= 0.65, `Phase ${phase} windup should give >= 0.65s warning`);
    assert.ok(cfg.vulnerableSeconds > TNT_FUSE_SECONDS, `Phase ${phase} vulnerable pause must exceed 3s TNT fuse`);
    assert.equal(cfg.dropNitro, false);
  }

  // Same pad and orthogonal adjacent pads (5.6 units away) reliably hit Ripper Roo; diagonal corner misses cleanly
  const adj = RIPPER_ROO_PAD_COORDS[2];
  assert.equal(isRipperRooCaughtInTnt(0, 0, 0, 0), true);
  assert.equal(isRipperRooCaughtInTnt(0, 0, adj, 0), true);
  assert.equal(isRipperRooCaughtInTnt(0, 0, 0, -adj), true);
  assert.equal(isRipperRooCaughtInTnt(0, 0, adj, adj), false);
});





