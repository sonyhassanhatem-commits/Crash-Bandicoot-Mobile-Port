import React, { useEffect, useRef, useState } from 'react';
import { JumpChevronSvg, SpinWhirlSvg } from './Ps1TactileButton';

export interface VirtualInputPayload {
  moveX: number;
  moveZ: number;
  jumpHeld: boolean;
  spinJustPressed?: boolean;
}

interface TouchControlsProps {
  onVirtualInput: (input: VirtualInputPayload) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({ onVirtualInput }) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const jumpPointersRef = useRef<Set<number>>(new Set());
  const vecRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const jumpHeldRef = useRef(false);

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [jumpActive, setJumpActive] = useState(false);
  const [spinActive, setSpinActive] = useState(false);

  const emit = (spinJustPressed = false) => {
    onVirtualInput({
      moveX: vecRef.current.x,
      moveZ: vecRef.current.z,
      jumpHeld: jumpHeldRef.current,
      spinJustPressed,
    });
  };

  useEffect(() => {
    return () => {
      onVirtualInput({ moveX: 0, moveZ: 0, jumpHeld: false, spinJustPressed: false });
    };
  }, [onVirtualInput]);

  const updateStickFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = Math.max(24, rect.width * 0.36);
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxR, dist);
    const nx = dist > 0.001 ? dx / dist : 0;
    const ny = dist > 0.001 ? dy / dist : 0;
    const mag = clampedDist / maxR;
    const deadzone = 0.14;
    const effective = mag < deadzone ? 0 : (mag - deadzone) / (1 - deadzone);

    vecRef.current = {
      x: nx * effective,
      z: ny * effective,
    };
    setKnobOffset({
      x: nx * clampedDist,
      y: ny * clampedDist,
    });
    emit(false);
  };

  const resetStick = () => {
    stickPointerIdRef.current = null;
    vecRef.current = { x: 0, z: 0 };
    setKnobOffset({ x: 0, y: 0 });
    emit(false);
  };

  return (
    <div
      data-testid="touch-controls"
      aria-label="Touch Controls"
      style={{ paddingBottom: 'max(0.85rem, env(safe-area-inset-bottom))' }}
      className="fixed inset-x-0 bottom-0 z-15 pointer-events-none flex items-end justify-between px-3.5 sm:px-6 md:px-8 select-none"
    >
      {/* Compact Simplified Touchpad Joystick */}
      <div
        ref={padRef}
        role="slider"
        aria-label="Move Stick"
        aria-valuetext={`${Math.round(knobOffset.x)}, ${Math.round(knobOffset.y)}`}
        data-testid="touch-stick"
        onPointerDown={(e) => {
          if (stickPointerIdRef.current !== null) return;
          e.preventDefault();
          stickPointerIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStickFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (stickPointerIdRef.current !== e.pointerId) return;
          e.preventDefault();
          updateStickFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (stickPointerIdRef.current !== e.pointerId) return;
          e.preventDefault();
          resetStick();
        }}
        onPointerCancel={(e) => {
          if (stickPointerIdRef.current !== e.pointerId) return;
          resetStick();
        }}
        className="pointer-events-auto relative w-[84px] h-[84px] sm:w-[98px] sm:h-[98px] rounded-full border-2 border-[#e3a349]/50 bg-[#180b04]/45 flex items-center justify-center touch-none"
      >
        <div
          aria-hidden="true"
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
          className="w-[34px] h-[34px] sm:w-[40px] sm:h-[40px] rounded-full bg-[#ffa81f]/90 border-2 border-[#3b1602] shadow-[0_2px_0_#1a0801] pointer-events-none"
        />
      </div>

      {/* Simplified Compact Spin & Jump Touch Buttons */}
      <div className="pointer-events-auto flex items-end gap-2.5 sm:gap-3.5 touch-none">
        <button
          type="button"
          data-testid="touch-spin"
          aria-label="Spin Attack"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            setSpinActive(true);
            emit(true);
          }}
          onPointerUp={(e) => {
            e.preventDefault();
            setSpinActive(false);
          }}
          onPointerCancel={() => setSpinActive(false)}
          className={`w-[58px] h-[58px] sm:w-[66px] sm:h-[66px] rounded-full border-2 border-[#471603] text-white flex flex-col items-center justify-center gap-0.5 cursor-pointer touch-none shadow-[0_3px_0_#240b01] transition-transform duration-75 ${
            spinActive ? 'bg-[#ff942e] translate-y-0.5' : 'bg-[#e26412]/88'
          }`}
        >
          <SpinWhirlSvg className="w-5 h-5 sm:w-6 sm:h-6 text-[#fff6cc]" />
          <span className="font-display text-[9px] sm:text-[10px] tracking-wider leading-none ps1-outline-sm">
            SPIN
          </span>
        </button>

        <button
          type="button"
          data-testid="touch-jump"
          aria-label="Jump"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            jumpPointersRef.current.add(e.pointerId);
            jumpHeldRef.current = true;
            setJumpActive(true);
            emit(false);
          }}
          onPointerUp={(e) => {
            e.preventDefault();
            jumpPointersRef.current.delete(e.pointerId);
            const stillHeld = jumpPointersRef.current.size > 0;
            jumpHeldRef.current = stillHeld;
            setJumpActive(stillHeld);
            emit(false);
          }}
          onPointerCancel={(e) => {
            jumpPointersRef.current.delete(e.pointerId);
            const stillHeld = jumpPointersRef.current.size > 0;
            jumpHeldRef.current = stillHeld;
            setJumpActive(stillHeld);
            emit(false);
          }}
          className={`w-[64px] h-[64px] sm:w-[74px] sm:h-[74px] -translate-y-1.5 rounded-full border-2 border-[#0c330f] text-white flex flex-col items-center justify-center gap-0.5 cursor-pointer touch-none shadow-[0_3px_0_#08210a] transition-transform duration-75 ${
            jumpActive ? 'bg-[#48cc50] -translate-y-1' : 'bg-[#2ba133]/88'
          }`}
        >
          <JumpChevronSvg className="w-6 h-6 sm:w-7 sm:h-7 text-[#ecffe6]" />
          <span className="font-display text-[10px] sm:text-[11px] tracking-wider leading-none ps1-outline-sm">
            JUMP
          </span>
        </button>
      </div>
    </div>
  );
};
