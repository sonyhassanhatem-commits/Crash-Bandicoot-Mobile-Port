import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEnemyContactBounds,
  getCorridorSectorIndex,
  isSectorIndexVisible,
  solveGroundShadow,
} from './ps1Optimization';

test('solveGroundShadow tracks highest platform, intact crates, and hides over pits', () => {
  const platforms = [
    { id: 'p1', active: true, curX: 0, curY: -0.5, curZ: 0, w: 6, h: 1, d: 6 },
    { id: 'p2', active: true, curX: 0, curY: 2.5, curZ: -12, w: 4, h: 1, d: 4 },
  ];
  const crates = [{ x: 1, y: 0, z: 0, broken: false }];

  // Standing on floor p1 (topY = 0)
  const onFloor = solveGroundShadow({
    playerX: 0,
    playerY: 0,
    playerZ: 0,
    stageId: 'ch1-level',
    platforms,
    crates,
  });
  assert.equal(onFloor.visible, true);
  assert.ok(Math.abs(onFloor.y - 0.025) < 0.001);

  // Jumping above crate (crate topY = 1.08) projects onto crate lid, not floor
  const aboveCrate = solveGroundShadow({
    playerX: 1,
    playerY: 2.2,
    playerZ: 0,
    stageId: 'ch1-level',
    platforms,
    crates,
  });
  assert.equal(aboveCrate.visible, true);
  assert.ok(Math.abs(aboveCrate.y - 1.105) < 0.001);
  assert.ok(aboveCrate.scale < onFloor.scale);

  // Over pit between p1 and p2 (z = -6): shadow vanishes cleanly
  const overPit = solveGroundShadow({
    playerX: 0,
    playerY: 1.5,
    playerZ: -6,
    stageId: 'ch1-level',
    platforms,
    crates,
  });
  assert.equal(overPit.visible, false);
});

test('solveGroundShadow handles creek arched bridge height curve accurately', () => {
  const bridge = [{ id: 'c2-wf1', active: true, curX: 0, curY: -0.5, curZ: -60, w: 4, h: 1, d: 10 }];
  const mid = solveGroundShadow({
    playerX: 0,
    playerY: 1.2,
    playerZ: -60,
    stageId: 'ch2-level',
    platforms: bridge,
    crates: [],
  });
  assert.equal(mid.visible, true);
  assert.ok(mid.y > 0.55);
});

test('computeEnemyContactBounds favors fair stomps and tight side hitboxes', () => {
  const fallingOnCrab = computeEnemyContactBounds('crab', -3.2, 0.55);
  assert.equal(fallingOnCrab.isStomp, true);
  const turtleNoStomp = computeEnemyContactBounds('turtle', -3.2, 0.55);
  assert.equal(turtleNoStomp.isStomp, false);
});

test('PS1 spatial sector streaming keeps nearby sectors visible and culls distant ones', () => {
  const center = getCorridorSectorIndex(-58); // sector -3
  assert.equal(isSectorIndexVisible(center, center, -1), true);
  assert.equal(isSectorIndexVisible(center - 2, center, -1), true);
  assert.equal(isSectorIndexVisible(center - 6, center, -1), false);
});
