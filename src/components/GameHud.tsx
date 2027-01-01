import React from 'react';
import { Volume2, VolumeX, Pause } from 'lucide-react';
import { HUD_PEEK_DURATION_MS, shouldAutoPeekHud, type HudPeekMetrics } from '../game/hudVisibility';
import { formatRelicClock } from '../game/rules';
import type { HudSnapshot } from '../game/types';
import {
  BandicootHeadSvg,
  CrateIconSvg,
  QuestionCrateIconSvg,
  TikiMaskIconSvg,
  WumpaIconSvg,
} from './Ps1Icons';
import { Ps1Text3d } from './Ps1Text3d';

interface GameHudProps {
  hud: HudSnapshot;
  bestTime?: number | null;
  muted: boolean;
  touchControlsVisible?: boolean;
  onToggleMute: () => void;
  onPause: () => void;
}

interface FruitPopEvent {
  id: number;
  delta: number;
  rolloverLife: boolean;
}

interface LifePopEvent {
  id: number;
  gained: number;
}

interface BonusDropEvent {
  id: number;
  dx: number;
  rot: number;
}

const Ps1TrianglePeekIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4 sm:w-5 sm:h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <polygon
      points="12,3 22,20 2,20"
      fill="#38d97c"
      stroke="#0c2614"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <polygon
      points="12,7.5 18.2,18 5.8,18"
      fill="none"
      stroke="#e2ffe9"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
);

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  onToggleMute,
  onPause,
}) => {
  const prevFruitsRef = React.useRef(hud.fruits);
  const prevLivesRef = React.useRef(hud.lives);
  const prevStageRef = React.useRef(hud.stageId);
  const prevMetricsRef = React.useRef<HudPeekMetrics>({
    stageId: hud.stageId,
    fruits: hud.fruits,
    cratesBroken: hud.cratesBroken,
    lives: hud.lives,
    maskLevel: hud.maskLevel,
    hiddenFound: hud.hiddenFound,
    tawnaTokens: hud.bonusTokens.tawna,
    brioTokens: hud.bonusTokens.brio,
    cortexTokens: hud.bonusTokens.cortex,
  });

  const seqRef = React.useRef(0);
  const hideTimerRef = React.useRef<number | null>(null);
  const [hudPeeking, setHudPeeking] = React.useState(false);

  const [popPulseKey, setPopPulseKey] = React.useState(0);
  const [fruitPops, setFruitPops] = React.useState<FruitPopEvent[]>([]);
  const [lifePulseKey, setLifePulseKey] = React.useState(0);
  const [lifePops, setLifePops] = React.useState<LifePopEvent[]>([]);

  // Falling sprite cascades for Bonus Round loss drain (Wumpa / Crate / Crash Life)
  const [fruitDrops, setFruitDrops] = React.useState<BonusDropEvent[]>([]);
  const [crateDrops, setCrateDrops] = React.useState<BonusDropEvent[]>([]);
  const [lifeDrops, setLifeDrops] = React.useState<BonusDropEvent[]>([]);
  const prevDropFruitSeq = React.useRef(hud.bonusDropFruitSeq);
  const prevDropCrateSeq = React.useRef(hud.bonusDropCrateSeq);
  const prevDropLifeSeq = React.useRef(hud.bonusDropLifeSeq);

  const triggerHudPeek = React.useCallback(() => {
    setHudPeeking(true);
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      setHudPeeking(false);
      hideTimerRef.current = null;
    }, HUD_PEEK_DURATION_MS);
  }, []);

  React.useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
      }
    };
  }, []);

  // PC keyboard 'Y' key (and synthetic KeyY dispatched from controller Triangle △ button)
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (hud.screen !== 'playing') return;
      if (e.code === 'KeyY' && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) {
        if (document.querySelector('[role="dialog"]')) return;
        triggerHudPeek();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.screen, triggerHudPeek]);

  // Auto-peek briefly when player collects fruits, smashes crates, gains/loses lives, masks, or tokens
  React.useEffect(() => {
    const nextMetrics: HudPeekMetrics = {
      stageId: hud.stageId,
      fruits: hud.fruits,
      cratesBroken: hud.cratesBroken,
      lives: hud.lives,
      maskLevel: hud.maskLevel,
      hiddenFound: hud.hiddenFound,
      tawnaTokens: hud.bonusTokens.tawna,
      brioTokens: hud.bonusTokens.brio,
      cortexTokens: hud.bonusTokens.cortex,
    };
    const prev = prevMetricsRef.current;
    prevMetricsRef.current = nextMetrics;

    if (prev.stageId !== nextMetrics.stageId) {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
      setHudPeeking(false);
      return;
    }

    if (shouldAutoPeekHud(prev, nextMetrics)) {
      triggerHudPeek();
    }
  }, [
    hud.stageId,
    hud.fruits,
    hud.cratesBroken,
    hud.lives,
    hud.maskLevel,
    hud.hiddenFound,
    hud.bonusTokens.tawna,
    hud.bonusTokens.brio,
    hud.bonusTokens.cortex,
    triggerHudPeek,
  ]);

  React.useEffect(() => {
    if (hud.bonusDropFruitSeq !== prevDropFruitSeq.current) {
      const diff = hud.bonusDropFruitSeq - prevDropFruitSeq.current;
      prevDropFruitSeq.current = hud.bonusDropFruitSeq;
      if (diff > 0) {
        const id = ++seqRef.current;
        const dx = ((id % 5) - 2) * 14;
        const rot = (id % 2 === 0 ? 1 : -1) * (16 + (id % 3) * 8);
        setFruitDrops((list) => [...list.slice(-7), { id, dx, rot }]);
        window.setTimeout(() => {
          setFruitDrops((list) => list.filter((p) => p.id !== id));
        }, 620);
      }
    }
  }, [hud.bonusDropFruitSeq]);

  React.useEffect(() => {
    if (hud.bonusDropCrateSeq !== prevDropCrateSeq.current) {
      const diff = hud.bonusDropCrateSeq - prevDropCrateSeq.current;
      prevDropCrateSeq.current = hud.bonusDropCrateSeq;
      if (diff > 0) {
        const id = ++seqRef.current;
        const dx = ((id % 5) - 2) * 14;
        const rot = (id % 2 === 0 ? -1 : 1) * (18 + (id % 3) * 8);
        setCrateDrops((list) => [...list.slice(-7), { id, dx, rot }]);
        window.setTimeout(() => {
          setCrateDrops((list) => list.filter((p) => p.id !== id));
        }, 620);
      }
    }
  }, [hud.bonusDropCrateSeq]);

  React.useEffect(() => {
    if (hud.bonusDropLifeSeq !== prevDropLifeSeq.current) {
      const diff = hud.bonusDropLifeSeq - prevDropLifeSeq.current;
      prevDropLifeSeq.current = hud.bonusDropLifeSeq;
      if (diff > 0) {
        const id = ++seqRef.current;
        const dx = ((id % 3) - 1) * 18;
        const rot = (id % 2 === 0 ? 1 : -1) * 20;
        setLifeDrops((list) => [...list.slice(-4), { id, dx, rot }]);
        window.setTimeout(() => {
          setLifeDrops((list) => list.filter((p) => p.id !== id));
        }, 620);
      }
    }
  }, [hud.bonusDropLifeSeq]);

  React.useEffect(() => {
    if (prevStageRef.current !== hud.stageId) {
      prevStageRef.current = hud.stageId;
      prevFruitsRef.current = hud.fruits;
      prevLivesRef.current = hud.lives;
      setFruitPops([]);
      setLifePops([]);
      setFruitDrops([]);
      setCrateDrops([]);
      setLifeDrops([]);
      return;
    }

    const prevF = prevFruitsRef.current;
    const prevL = prevLivesRef.current;
    const livesGained = hud.lives > prevL ? hud.lives - prevL : 0;
    const wrappedToNewLife = hud.lives > prevL && hud.fruits <= prevF;
    const delta = wrappedToNewLife
      ? 100 - prevF + hud.fruits
      : hud.fruits > prevF
        ? hud.fruits - prevF
        : 0;

    prevFruitsRef.current = hud.fruits;
    prevLivesRef.current = hud.lives;

    const timers: number[] = [];

    if (delta > 0) {
      const id = ++seqRef.current;
      setPopPulseKey((k) => k + 1);
      setFruitPops((list) => [...list.slice(-3), { id, delta, rolloverLife: wrappedToNewLife }]);
      timers.push(
        window.setTimeout(() => {
          setFruitPops((list) => list.filter((p) => p.id !== id));
        }, 1350),
      );
    }

    if (livesGained > 0) {
      const id = ++seqRef.current;
      setLifePulseKey((k) => k + 1);
      setLifePops((list) => [...list.slice(-2), { id, gained: livesGained }]);
      timers.push(
        window.setTimeout(() => {
          setLifePops((list) => list.filter((p) => p.id !== id));
        }, 1550),
      );
    }

    if (timers.length > 0) {
      return () => timers.forEach((t) => window.clearTimeout(t));
    }
  }, [hud.fruits, hud.lives, hud.stageId]);

  const showCounters = hudPeeking || hud.screen === 'paused';

  // Iconic Crash 1 Bonus Round HUD
  if (hud.inBonusRound) {
    const bonusTitleColor = hud.activeBonusKind === 'cortex' ? 'gold' : 'green';
    return (
      <div
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
        className="fixed inset-0 z-10 pointer-events-none px-5 sm:px-10 md:px-16 pb-5 sm:pb-7 flex flex-col justify-between"
      >
        <div className="relative flex items-start justify-center">
          <div className="flex flex-col items-center">
            <h1 className="leading-none">
              <Ps1Text3d
                testId="hud-bonus-banner"
                text="BONUS"
                color={bonusTitleColor}
                size="xl"
              />
            </h1>
            {hud.bonusLostActive && (
              <div className="mt-1 animate-pulse">
                <Ps1Text3d
                  testId="hud-bonus-lost"
                  text="BONUS LOST"
                  color="red"
                  size="sm"
                  arched={false}
                />
              </div>
            )}
          </div>

          <div className="absolute right-0 top-0 flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="ps1-btn ps1-btn-wood w-10 h-10 sm:w-11 sm:h-11 rounded-lg flex items-center justify-center text-amber-100 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" /> : <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-pause-button"
              aria-label="Pause Game"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="ps1-btn ps1-btn-crate w-10 h-10 sm:w-11 sm:h-11 rounded-lg flex items-center justify-center text-white cursor-pointer"
            >
              <Pause className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Bottom Row: Classic Crash 1 Bonus Counters (Wumpa | ? Boxes | Lives) */}
        <div
          data-testid="hud-bonus-counters"
          className="relative w-full max-w-4xl mx-auto flex items-end justify-between px-1 sm:px-6 pb-2 sm:pb-3"
        >
          <div className="relative flex items-center gap-2 sm:gap-3">
            <WumpaIconSvg className="w-11 h-11 sm:w-14 sm:h-14 md:w-16 md:h-16 shrink-0 drop-shadow-[0_4px_0_rgba(16,6,2,0.95)]" />
            <Ps1Text3d
              testId="hud-bonus-fruits"
              text={String(hud.bonusFruits)}
              color="gold"
              mode="digits"
              size="xl"
            />
            {fruitDrops.map((d) => (
              <div
                key={d.id}
                style={{ '--drop-dx': `${d.dx}px`, '--drop-rot': `${d.rot}deg` } as React.CSSProperties}
                className="absolute left-1 top-0 pointer-events-none animate-bonus-drop"
              >
                <WumpaIconSvg className="w-10 h-10 sm:w-12 sm:h-12 drop-shadow-[0_3px_0_rgba(16,6,2,0.95)]" />
              </div>
            ))}
          </div>

          <div className="relative flex items-center gap-2 sm:gap-3">
            <QuestionCrateIconSvg className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 shrink-0 drop-shadow-[0_4px_0_rgba(16,6,2,0.95)]" />
            <Ps1Text3d
              testId="hud-bonus-crates"
              text={`${hud.cratesBroken}/${hud.cratesTotal}`}
              color="orange"
              mode="digits"
              size="xl"
            />
            {crateDrops.map((d) => (
              <div
                key={d.id}
                style={{ '--drop-dx': `${d.dx}px`, '--drop-rot': `${d.rot}deg` } as React.CSSProperties}
                className="absolute left-0 top-0 pointer-events-none animate-bonus-drop"
              >
                <QuestionCrateIconSvg className="w-9 h-9 sm:w-11 sm:h-11 drop-shadow-[0_3px_0_rgba(16,6,2,0.95)]" />
              </div>
            ))}
          </div>

          <div className="relative flex items-center gap-2 sm:gap-3">
            <BandicootHeadSvg className="w-11 h-10 sm:w-14 sm:h-12 md:w-16 md:h-14 shrink-0 drop-shadow-[0_4px_0_rgba(16,6,2,0.95)]" />
            <Ps1Text3d
              testId="hud-bonus-lives"
              text={String(hud.bonusLives)}
              color="orange"
              mode="digits"
              size="xl"
            />
            {lifeDrops.map((d) => (
              <div
                key={d.id}
                style={{ '--drop-dx': `${d.dx}px`, '--drop-rot': `${d.rot}deg` } as React.CSSProperties}
                className="absolute left-1 top-0 pointer-events-none animate-bonus-drop"
              >
                <BandicootHeadSvg className="w-10 h-9 sm:w-12 sm:h-11 drop-shadow-[0_3px_0_rgba(16,6,2,0.95)]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{ paddingTop: 'max(0.6rem, env(safe-area-inset-top))' }}
      className="fixed inset-0 z-10 pointer-events-none px-3.5 sm:px-5 md:px-6 pb-3 sm:pb-5 flex flex-col justify-between overflow-hidden"
    >
      {/* Classic PS1 Auto-Hiding Top Counter Drawer (Wumpa | Boxes | Lives)
          Hidden off-screen until Y (PC), Triangle (Controller), HUD Button (Mobile), or pickup */}
      <div
        data-testid="hud-counter-drawer"
        data-hud-visible={showCounters ? 'true' : 'false'}
        className={`w-full pr-[136px] sm:pr-[152px] transition-all duration-300 ease-out ${
          showCounters
            ? 'translate-y-0 opacity-100'
            : '-translate-y-[140%] opacity-0'
        }`}
      >
        <div className="flex items-start justify-between gap-2 sm:gap-5 max-w-4xl">
          {/* Wumpa Fruits */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <div
              key={`wicon-${popPulseKey}`}
              className={popPulseKey > 0 ? 'animate-wumpa-pop' : ''}
            >
              <WumpaIconSvg className="w-9 h-9 sm:w-12 sm:h-12 md:w-14 md:h-14 shrink-0 drop-shadow-[0_3px_0_rgba(16,6,2,0.95)]" />
            </div>
            <div
              key={`wcount-${popPulseKey}`}
              className={popPulseKey > 0 ? 'animate-wumpa-pop' : ''}
            >
              <Ps1Text3d
                testId="hud-fruits"
                text={String(hud.fruits)}
                color="orange"
                mode="digits"
                size="lg"
              />
            </div>
          </div>

          {/* Crates Broken / Total */}
          <div className="flex flex-col items-center gap-0.5 pt-0.5">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <CrateIconSvg className="w-7 h-7 sm:w-9 sm:h-9 md:w-10 md:h-10 shrink-0 drop-shadow-[0_3px_0_#140802]" />
              <Ps1Text3d
                testId="hud-crates"
                text={`${hud.cratesBroken}/${hud.cratesTotal}`}
                color="gold"
                mode="digits"
                size="lg"
              />
            </div>
            {hud.hiddenTotal > 0 && (
              <Ps1Text3d
                testId="hud-hidden"
                text={`SECRET ${hud.hiddenFound}/${hud.hiddenTotal}`}
                color="purple"
                mode="digits"
                size="xs"
              />
            )}
          </div>

          {/* Crash Lives + Tiki Mask Pips */}
          <div className="flex flex-col items-end gap-0.5">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <div
                key={`licon-${lifePulseKey}`}
                className={lifePulseKey > 0 ? 'animate-life-pop' : ''}
              >
                <BandicootHeadSvg className="w-9 h-8 sm:w-11 sm:h-10 md:w-12 md:h-11 shrink-0 drop-shadow-[0_3px_0_rgba(16,6,2,0.9)]" />
              </div>
              <div
                key={`lcount-${lifePulseKey}`}
                className={lifePulseKey > 0 ? 'animate-life-pop' : ''}
              >
                <Ps1Text3d
                  testId="hud-lives"
                  text={String(hud.lives)}
                  color="orange"
                  mode="digits"
                  size="lg"
                />
              </div>
            </div>
            <div className="flex items-center gap-1 pr-0.5" aria-label={`Tiki Mask Shield ${hud.maskLevel}`}>
              <TikiMaskIconSvg active={hud.maskLevel >= 1} />
              <TikiMaskIconSvg active={hud.maskLevel >= 2} gold />
            </div>
          </div>
        </div>
      </div>

      {/* Always-Accessible Minimal Top-Right Utility Buttons: Triangle (HUD Peek) | Mute | Pause */}
      <div
        style={{ top: 'max(0.6rem, env(safe-area-inset-top))' }}
        className="fixed right-3.5 sm:right-5 md:right-6 z-20 flex items-center gap-1.5 sm:gap-2 pointer-events-auto"
      >
        <button
          type="button"
          tabIndex={-1}
          data-testid="hud-peek-button"
          aria-label="Show Counters"
          onClick={(e) => {
            e.currentTarget.blur();
            triggerHudPeek();
          }}
          className="ps1-btn ps1-btn-wood w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center cursor-pointer"
        >
          <Ps1TrianglePeekIcon className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          className="ps1-btn ps1-btn-wood w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center text-amber-100 cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" /> : <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />}
        </button>
        <button
          type="button"
          tabIndex={-1}
          data-testid="hud-pause-button"
          aria-label="Pause Game"
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          className="ps1-btn ps1-btn-crate w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center text-white cursor-pointer"
        >
          <Pause className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
      </div>

      {/* Transient pickup / extra-life pop animations (even when HUD rests hidden!) */}
      {fruitPops.map((evt) => (
        <div
          key={evt.id}
          data-testid="hud-wumpa-anim"
          style={{ top: 'max(0.75rem, env(safe-area-inset-top))' }}
          className="fixed left-4 pointer-events-none flex items-center gap-2 z-20"
        >
          <div className="animate-wumpa-fly">
            <WumpaIconSvg className="w-10 h-10 drop-shadow-[0_3px_0_rgba(16,6,2,0.95)]" />
          </div>
          <div className="animate-oneup-burst whitespace-nowrap">
            <Ps1Text3d
              text={evt.rolloverLife ? '+1 UP!' : `+${evt.delta}`}
              color="gold"
              mode={evt.rolloverLife ? 'word' : 'digits'}
              size="md"
              arched={false}
            />
          </div>
        </div>
      ))}

      {lifePops.map((evt) => (
        <div
          key={evt.id}
          data-testid="hud-extra-life-anim"
          className="fixed right-4 top-16 pointer-events-none flex items-center gap-1.5 animate-extra-life-hero whitespace-nowrap z-20"
        >
          <div className="animate-life-star-spin">
            <BandicootHeadSvg className="w-7 h-6 shrink-0" />
          </div>
          <Ps1Text3d
            text={`+${evt.gained} UP!`}
            color="gold"
            mode="digits"
            size="sm"
          />
        </div>
      ))}

      {/* Active-Only Center Overlays: Boss Health Bar OR Running Time Trial Clock (zero clutter otherwise!) */}
      {hud.stageKind === 'boss' && hud.bossName ? (
        <div
          style={{ top: 'max(0.7rem, env(safe-area-inset-top))' }}
          className={`fixed left-1/2 -translate-x-1/2 w-[240px] sm:w-[320px] flex flex-col items-center gap-1 transition-transform duration-300 ${
            showCounters ? 'translate-y-[58px] sm:translate-y-[66px]' : 'translate-y-0'
          }`}
        >
          <div className="flex items-center gap-2">
            <Ps1Text3d text={hud.bossName} color="gold" size="sm" arched={false} />
            <Ps1Text3d
              text={`PH ${hud.bossPhaseNum}`}
              color="orange"
              mode="digits"
              size="xs"
            />
          </div>
          <div
            className="w-full h-3 bg-[#1a0b04]/90 border-2 border-[#c9842c] p-0.5 flex gap-1 shadow-[0_3px_0_#0b0401]"
            aria-label={`Boss Health ${hud.bossHp} of ${hud.bossMaxHp}`}
          >
            {Array.from({ length: hud.bossMaxHp }).map((_, i) => (
              <div
                key={i}
                className={`flex-1 h-full transition-colors ${
                  i < hud.bossHp ? 'bg-[#ef3224]' : 'bg-[#361b12]'
                }`}
              />
            ))}
          </div>
          {hud.bossDialogue && (
            <Ps1Text3d
              text={hud.bossDialogue}
              color="cream"
              size="xs"
              arched={false}
            />
          )}
        </div>
      ) : (hud.timeTrialStatus === 'running' || hud.timeTrialStatus === 'frozen') ? (
        <div
          data-testid="hud-time-trial-clock"
          style={{ top: 'max(0.65rem, env(safe-area-inset-top))' }}
          className={`fixed left-1/2 -translate-x-1/2 flex flex-col items-center gap-0.5 transition-transform duration-300 ${
            showCounters ? 'translate-y-[58px] sm:translate-y-[68px]' : 'translate-y-0'
          }`}
        >
          <div className="flex items-center gap-2">
            <Ps1Text3d
              text={formatRelicClock(hud.timeTrialClockSeconds)}
              color={hud.timeTrialFreezeRemaining > 0 ? 'ice' : 'gold'}
              mode="digits"
              size="xl"
            />
            {hud.timeTrialFreezeRemaining > 0 && (
              <Ps1Text3d
                testId="hud-time-trial-freeze"
                text={`STOP ${hud.timeTrialFreezeRemaining.toFixed(1)}S`}
                color="ice"
                mode="digits"
                size="sm"
              />
            )}
          </div>
        </div>
      ) : null}

      {/* Tiny Bottom-Center Toast Only When Checkpoints / Bonus Tokens / Cheats Trigger */}
      {(hud.godMode ||
        hud.superJump ||
        hud.turboMode ||
        hud.bonusTokens.tawna > 0 ||
        hud.bonusTokens.brio > 0 ||
        hud.bonusTokens.cortex > 0) && (
        <div className="w-full flex items-end justify-center gap-3">
          {showCounters &&
            (hud.bonusTokens.tawna > 0 ||
              hud.bonusTokens.brio > 0 ||
              hud.bonusTokens.cortex > 0) && (
              <div data-testid="hud-bonus-tokens" className="flex items-center gap-2.5">
                {hud.bonusTokens.tawna > 0 && (
                  <Ps1Text3d text={`TAWNA ${hud.bonusTokens.tawna}/3`} color="pink" mode="digits" size="xs" />
                )}
                {hud.bonusTokens.brio > 0 && (
                  <Ps1Text3d text={`BRIO ${hud.bonusTokens.brio}/3`} color="green" mode="digits" size="xs" />
                )}
                {hud.bonusTokens.cortex > 0 && (
                  <Ps1Text3d text={`CORTEX ${hud.bonusTokens.cortex}/3`} color="gold" mode="digits" size="xs" />
                )}
              </div>
            )}
          {(hud.godMode || hud.superJump || hud.turboMode) && (
            <Ps1Text3d
              testId="hud-cheat-badge"
              text={[
                hud.godMode ? 'GOD' : null,
                hud.superJump ? 'JUMP' : null,
                hud.turboMode ? 'TURBO' : null,
              ]
                .filter(Boolean)
                .join(' · ')}
              color="gold"
              size="xs"
              arched={false}
            />
          )}
        </div>
      )}
    </div>
  );
};
