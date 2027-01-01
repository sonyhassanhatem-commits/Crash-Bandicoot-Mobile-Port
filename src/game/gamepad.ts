import { normalizeGamepadAxes } from './rules';

export type GamepadLayoutKind = 'standard' | 'ps1_usb' | 'generic';

export type GamepadMenuDir = 'up' | 'down' | 'left' | 'right' | null;

export interface GamepadSnapshot {
  connected: boolean;
  id: string;
  layout: GamepadLayoutKind;
  moveX: number;
  moveZ: number;
  dpadUp: boolean;
  dpadDown: boolean;
  dpadLeft: boolean;
  dpadRight: boolean;
  jump: boolean;
  spin: boolean;
  hudPeek: boolean;
  confirm: boolean;
  back: boolean;
  select: boolean;
  start: boolean;
}

export interface GamepadMenuRepeatState {
  activeDir: GamepadMenuDir;
  timer: number;
  repeating: boolean;
}

const PS1_USB_ID_RE =
  /(ps1|ps2|playstation|dualshock|twin\s*usb|generic\s*usb|dragonrise|microntek|greenasia|smartjoy|super\s*joy)/i;

const MENU_INITIAL_DELAY = 0.36;
const MENU_REPEAT_INTERVAL = 0.13;

export function detectGamepadLayout(mapping: string, id: string): GamepadLayoutKind {
  if (mapping === 'standard') return 'standard';
  if (PS1_USB_ID_RE.test(id)) return 'ps1_usb';
  return 'generic';
}

/**
 * Decodes an 8-way USB HID hat-switch axis (commonly axes[9] on non-standard PS1-to-USB adapters).
 * Values > 1.2 (such as ~3.2857) indicate neutral.
 */
export function decodeHatSwitch(rawAxis: number | undefined): {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
} {
  if (rawAxis === undefined || !Number.isFinite(rawAxis) || rawAxis > 1.2 || rawAxis < -1.2) {
    return { up: false, down: false, left: false, right: false };
  }
  // Standard HID hat steps: -1.0 (U), -0.714 (UR), -0.429 (R), -0.143 (DR),
  // 0.143 (D), 0.429 (DL), 0.714 (L), 1.0 (UL)
  const step = Math.round(((rawAxis + 1) / 2) * 7);
  switch (step) {
    case 0:
      return { up: true, down: false, left: false, right: false };
    case 1:
      return { up: true, down: false, left: false, right: true };
    case 2:
      return { up: false, down: false, left: false, right: true };
    case 3:
      return { up: false, down: true, left: false, right: true };
    case 4:
      return { up: false, down: true, left: false, right: false };
    case 5:
      return { up: false, down: true, left: true, right: false };
    case 6:
      return { up: false, down: false, left: true, right: false };
    case 7:
      return { up: true, down: false, left: true, right: false };
    default:
      return { up: false, down: false, left: false, right: false };
  }
}

export function pickConnectedGamepad(
  pads: ArrayLike<Gamepad | null | undefined>,
  preferredIndex: number | null = null,
): Gamepad | null {
  if (preferredIndex !== null && preferredIndex >= 0 && preferredIndex < pads.length) {
    const preferred = pads[preferredIndex];
    if (preferred && preferred.connected) return preferred;
  }
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i];
    if (pad && pad.connected) return pad;
  }
  return null;
}

function btn(pad: Gamepad, idx: number): boolean {
  const b = pad.buttons?.[idx];
  if (!b) return false;
  return Boolean(b.pressed || (typeof b.value === 'number' && b.value > 0.5));
}

export function readGamepadSnapshot(pad: Gamepad | null): GamepadSnapshot {
  if (!pad || !pad.connected) {
    return {
      connected: false,
      id: '',
      layout: 'standard',
      moveX: 0,
      moveZ: 0,
      dpadUp: false,
      dpadDown: false,
      dpadLeft: false,
      dpadRight: false,
      jump: false,
      spin: false,
      hudPeek: false,
      confirm: false,
      back: false,
      select: false,
      start: false,
    };
  }

  const layout = detectGamepadLayout(pad.mapping ?? '', pad.id ?? '');
  const stick = normalizeGamepadAxes(pad.axes?.[0] ?? 0, pad.axes?.[1] ?? 0, 0.22);

  let dpadUp = btn(pad, 12);
  let dpadDown = btn(pad, 13);
  let dpadLeft = btn(pad, 14);
  let dpadRight = btn(pad, 15);

  if (layout !== 'standard') {
    const hat = decodeHatSwitch(pad.axes?.[9]);
    dpadUp = dpadUp || hat.up;
    dpadDown = dpadDown || hat.down;
    dpadLeft = dpadLeft || hat.left;
    dpadRight = dpadRight || hat.right;

    // Some Linux/Windows USB adapters map D-pad to axes[6]/axes[7]
    const ax6 = pad.axes?.[6];
    const ax7 = pad.axes?.[7];
    if (typeof ax6 === 'number' && Math.abs(ax6) > 0.5) {
      dpadLeft = dpadLeft || ax6 < -0.5;
      dpadRight = dpadRight || ax6 > 0.5;
    }
    if (typeof ax7 === 'number' && Math.abs(ax7) > 0.5) {
      dpadUp = dpadUp || ax7 < -0.5;
      dpadDown = dpadDown || ax7 > 0.5;
    }
  }

  let moveX = stick.x;
  let moveZ = stick.y;
  if (dpadLeft) moveX = -1;
  else if (dpadRight) moveX = 1;
  if (dpadUp) moveZ = -1;
  else if (dpadDown) moveZ = 1;

  // Classic PS1 Twin-USB adapters report 0=Triangle, 1=Circle, 2=Cross, 3=Square
  const isPs1Usb = layout === 'ps1_usb';
  const cross = btn(pad, isPs1Usb ? 2 : 0);
  const circle = btn(pad, 1);
  const square = btn(pad, isPs1Usb ? 3 : 2);
  const triangle = btn(pad, isPs1Usb ? 0 : 3);
  const l1 = btn(pad, 4);
  const r1 = btn(pad, 5);
  const select = btn(pad, 8);
  const start = btn(pad, 9);

  return {
    connected: true,
    id: pad.id ?? '',
    layout,
    moveX,
    moveZ,
    dpadUp: dpadUp || stick.y < -0.55,
    dpadDown: dpadDown || stick.y > 0.55,
    dpadLeft: dpadLeft || stick.x < -0.55,
    dpadRight: dpadRight || stick.x > 0.55,
    jump: cross,
    spin: square || circle || triangle || l1 || r1,
    hudPeek: triangle,
    confirm: cross,
    back: circle,
    select,
    start,
  };
}

export function pickMenuDirection(snap: GamepadSnapshot): GamepadMenuDir {
  if (snap.dpadUp) return 'up';
  if (snap.dpadDown) return 'down';
  if (snap.dpadLeft) return 'left';
  if (snap.dpadRight) return 'right';
  return null;
}

/**
 * Edge-triggered + hold-repeat menu direction stepper for smooth D-pad/stick navigation.
 */
export function stepGamepadMenuRepeat(
  state: GamepadMenuRepeatState,
  dir: GamepadMenuDir,
  dt: number,
): GamepadMenuDir {
  if (!dir) {
    state.activeDir = null;
    state.timer = 0;
    state.repeating = false;
    return null;
  }
  if (dir !== state.activeDir) {
    state.activeDir = dir;
    state.timer = 0;
    state.repeating = false;
    return dir;
  }
  state.timer += dt;
  const threshold = state.repeating ? MENU_REPEAT_INTERVAL : MENU_INITIAL_DELAY;
  if (state.timer >= threshold) {
    state.timer -= threshold;
    state.repeating = true;
    return dir;
  }
  return null;
}

/**
 * Subtle DualShock vibration feedback for platforms/controllers that support vibrationActuator.
 */
export function pulseGamepadRumble(
  pad: Gamepad | null,
  strongMagnitude: number,
  weakMagnitude: number,
  durationMs: number,
): void {
  if (!pad || !pad.connected) return;
  const actuator = (
    pad as Gamepad & {
      vibrationActuator?: {
        playEffect?: (
          type: string,
          params: {
            startDelay?: number;
            duration: number;
            weakMagnitude: number;
            strongMagnitude: number;
          },
        ) => Promise<unknown>;
      };
    }
  ).vibrationActuator;
  if (!actuator || typeof actuator.playEffect !== 'function') return;
  try {
    void actuator
      .playEffect('dual-rumble', {
        startDelay: 0,
        duration: Math.max(20, Math.round(durationMs)),
        weakMagnitude: Math.max(0, Math.min(1, weakMagnitude)),
        strongMagnitude: Math.max(0, Math.min(1, strongMagnitude)),
      })
      .catch(() => {
        // Silently ignore unsupported haptic effects
      });
  } catch {
    // Silently ignore browsers/adapters rejecting dual-rumble
  }
}
