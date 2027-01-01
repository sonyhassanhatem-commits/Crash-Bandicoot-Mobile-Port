import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { HUD_PEEK_DURATION_MS, shouldAutoPeekHud, type HudPeekMetrics } from './hudVisibility';

const BASE: HudPeekMetrics = {
  stageId: 'ch1-level',
  fruits: 0,
  cratesBroken: 0,
  lives: 5,
  maskLevel: 0,
  hiddenFound: 0,
  tawnaTokens: 0,
  brioTokens: 0,
  cortexTokens: 0,
};

describe('hudVisibility', () => {
  it('uses an authentic ~3.2s peek window', () => {
    assert.ok(HUD_PEEK_DURATION_MS >= 2500 && HUD_PEEK_DURATION_MS <= 4500);
  });

  it('stays hidden on identical frames and stage switches', () => {
    assert.equal(shouldAutoPeekHud(BASE, { ...BASE }), false);
    assert.equal(shouldAutoPeekHud(BASE, { ...BASE, stageId: 'ch2-level', fruits: 9 }), false);
  });

  it('auto-peeks when fruits, crates, lives, masks, secrets, or bonus tokens change', () => {
    assert.equal(shouldAutoPeekHud(BASE, { ...BASE, fruits: 1 }), true);
    assert.equal(shouldAutoPeekHud(BASE, { ...BASE, cratesBroken: 1 }), true);
    assert.equal(shouldAutoPeekHud(BASE, { ...BASE, lives: 6 }), true);
    assert.equal(shouldAutoPeekHud(BASE, { ...BASE, lives: 4 }), true);
    assert.equal(shouldAutoPeekHud(BASE, { ...BASE, maskLevel: 1 }), true);
    assert.equal(shouldAutoPeekHud(BASE, { ...BASE, hiddenFound: 1 }), true);
    assert.equal(shouldAutoPeekHud(BASE, { ...BASE, tawnaTokens: 1 }), true);
    assert.equal(shouldAutoPeekHud(BASE, { ...BASE, brioTokens: 1 }), true);
    assert.equal(shouldAutoPeekHud(BASE, { ...BASE, cortexTokens: 1 }), true);
  });
});
