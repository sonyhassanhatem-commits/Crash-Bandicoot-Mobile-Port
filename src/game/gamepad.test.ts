import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  detectGamepadLayout,
  decodeHatSwitch,
  pickConnectedGamepad,
  pickMenuDirection,
  readGamepadSnapshot,
  stepGamepadMenuRepeat,
  type GamepadMenuRepeatState,
} from './gamepad';

function makePad(overrides: Partial<Gamepad> = {}): Gamepad {
  const buttons = Array.from({ length: 16 }, () => ({
    pressed: false,
    touched: false,
    value: 0,
  })) as GamepadButton[];
  return {
    id: 'Xbox Wireless Controller (STANDARD GAMEPAD)',
    index: 0,
    connected: true,
    timestamp: 0,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons,
    hapticActuators: [],
    ...overrides,
  } as Gamepad;
}

function pressButtons(indices: number[], length = 16): GamepadButton[] {
  const buttons = Array.from({ length }, () => ({
    pressed: false,
    touched: false,
    value: 0,
  }));
  for (const idx of indices) {
    buttons[idx] = { pressed: true, touched: true, value: 1 };
  }
  return buttons as GamepadButton[];
}

describe('detectGamepadLayout', () => {
  it('returns standard when browser reports standard mapping', () => {
    assert.equal(detectGamepadLayout('standard', 'DualShock PS1 Adapter'), 'standard');
  });

  it('detects classic PS1 / Twin-USB adapters when mapping is non-standard', () => {
    assert.equal(detectGamepadLayout('', 'Twin USB Joystick'), 'ps1_usb');
    assert.equal(detectGamepadLayout('', 'DragonRise Inc. Generic USB Joystick'), 'ps1_usb');
    assert.equal(detectGamepadLayout('', 'PS1-to-USB Adapter'), 'ps1_usb');
  });

  it('falls back to generic for unknown non-standard devices', () => {
    assert.equal(detectGamepadLayout('', 'Unknown Arcade Stick'), 'generic');
  });
});

describe('decodeHatSwitch', () => {
  it('treats undefined, NaN, and neutral (>1.2) values as idle', () => {
    const neutral = { up: false, down: false, left: false, right: false };
    assert.deepEqual(decodeHatSwitch(undefined), neutral);
    assert.deepEqual(decodeHatSwitch(Number.NaN), neutral);
    assert.deepEqual(decodeHatSwitch(3.285714), neutral);
    assert.deepEqual(decodeHatSwitch(-1.5), neutral);
  });

  it('decodes all 8 compass directions from HID hat axis steps', () => {
    assert.deepEqual(decodeHatSwitch(-1.0), { up: true, down: false, left: false, right: false });
    assert.deepEqual(decodeHatSwitch(-0.714), { up: true, down: false, left: false, right: true });
    assert.deepEqual(decodeHatSwitch(-0.429), { up: false, down: false, left: false, right: true });
    assert.deepEqual(decodeHatSwitch(-0.143), { up: false, down: true, left: false, right: true });
    assert.deepEqual(decodeHatSwitch(0.143), { up: false, down: true, left: false, right: false });
    assert.deepEqual(decodeHatSwitch(0.429), { up: false, down: true, left: true, right: false });
    assert.deepEqual(decodeHatSwitch(0.714), { up: false, down: false, left: true, right: false });
    assert.deepEqual(decodeHatSwitch(1.0), { up: true, down: false, left: true, right: false });
  });
});

describe('pickConnectedGamepad', () => {
  it('prefers the requested connected index and falls back to the first connected pad', () => {
    const pad0 = makePad({ index: 0, connected: true, id: 'Pad 0' });
    const pad1 = makePad({ index: 1, connected: true, id: 'Pad 1' });
    assert.equal(pickConnectedGamepad([pad0, pad1], 1), pad1);
    assert.equal(pickConnectedGamepad([pad0, null], 1), pad0);
    assert.equal(pickConnectedGamepad([makePad({ connected: false }), pad1], 0), pad1);
    assert.equal(pickConnectedGamepad([null, undefined], 0), null);
  });
});

describe('readGamepadSnapshot', () => {
  it('maps standard DualShock / Xbox controls accurately', () => {
    const pad = makePad({
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: pressButtons([0, 2, 12, 9]), // Cross/A, Square/X, D-pad Up, Start
    });
    const snap = readGamepadSnapshot(pad);
    assert.equal(snap.connected, true);
    assert.equal(snap.layout, 'standard');
    assert.equal(snap.jump, true);
    assert.equal(snap.confirm, true);
    assert.equal(snap.spin, true);
    assert.equal(snap.back, false);
    assert.equal(snap.start, true);
    assert.equal(snap.dpadUp, true);
    assert.equal(snap.moveZ, -1);
  });

  it('remaps PS1 Twin-USB face buttons and decodes hat-switch D-pad', () => {
    const pad = makePad({
      id: 'Twin USB Joystick',
      mapping: '',
      // axes[9] = -0.429 (Right), axes[0..1] neutral
      axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, -0.429],
      buttons: pressButtons([2]), // On PS1 Twin-USB, index 2 is Cross (Jump/Confirm)
    });
    const snap = readGamepadSnapshot(pad);
    assert.equal(snap.layout, 'ps1_usb');
    assert.equal(snap.jump, true);
    assert.equal(snap.confirm, true);
    assert.equal(snap.spin, false);
    assert.equal(snap.dpadRight, true);
    assert.equal(snap.moveX, 1);

    // Index 0 is Triangle (Spin) on PS1 Twin-USB, NOT Jump/Confirm
    const triPad = makePad({
      id: 'Twin USB Joystick',
      mapping: '',
      axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, 3.2857],
      buttons: pressButtons([0]),
    });
    const triSnap = readGamepadSnapshot(triPad);
    assert.equal(triSnap.jump, false);
    assert.equal(triSnap.confirm, false);
    assert.equal(triSnap.spin, true);
    assert.equal(triSnap.dpadRight, false);
  });

  it('supports axes[6..7] D-pad fallback on non-standard adapters', () => {
    const pad = makePad({
      id: 'Generic Gamepad',
      mapping: '',
      axes: [0, 0, 0, 0, 0, 0, -1, 1],
    });
    const snap = readGamepadSnapshot(pad);
    assert.equal(snap.dpadLeft, true);
    assert.equal(snap.dpadDown, true);
    assert.equal(snap.moveX, -1);
    assert.equal(snap.moveZ, 1);
  });

  it('returns disconnected idle snapshot when pad is null', () => {
    const snap = readGamepadSnapshot(null);
    assert.equal(snap.connected, false);
    assert.equal(snap.moveX, 0);
    assert.equal(snap.moveZ, 0);
    assert.equal(snap.jump, false);
    assert.equal(pickMenuDirection(snap), null);
  });
});

describe('stepGamepadMenuRepeat', () => {
  it('fires immediately on press, waits 0.36s, repeats every 0.13s, and resets on release', () => {
    const state: GamepadMenuRepeatState = { activeDir: null, timer: 0, repeating: false };
    assert.equal(stepGamepadMenuRepeat(state, 'down', 0.016), 'down');
    assert.equal(stepGamepadMenuRepeat(state, 'down', 0.2), null);
    assert.equal(stepGamepadMenuRepeat(state, 'down', 0.15), null);
    assert.equal(stepGamepadMenuRepeat(state, 'down', 0.02), 'down'); // crossed 0.36s
    assert.equal(stepGamepadMenuRepeat(state, 'down', 0.08), null);
    assert.equal(stepGamepadMenuRepeat(state, 'down', 0.06), 'down'); // crossed 0.13s repeat

    // Direction change fires immediately
    assert.equal(stepGamepadMenuRepeat(state, 'up', 0.016), 'up');
    assert.equal(state.repeating, false);

    // Release clears state so re-pressing fires immediately
    assert.equal(stepGamepadMenuRepeat(state, null, 0.016), null);
    assert.equal(stepGamepadMenuRepeat(state, 'up', 0.016), 'up');
  });
});
