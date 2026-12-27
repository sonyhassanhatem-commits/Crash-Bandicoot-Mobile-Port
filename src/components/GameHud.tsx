import React from 'react';
import { Volume2, VolumeX, Pause } from 'lucide-react';
import { formatBestTimeComparison } from '../game/rules';
import type { HudSnapshot } from '../game/types';
import {
  BandicootHeadSvg,
  CrateIconSvg,
  TikiMaskIconSvg,
  WumpaIconSvg,
} from './Ps1Icons';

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

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  bestTime = null,
  muted,
  touchControlsVisible = false,
  onToggleMute,
  onPause,
}) => {
  const bestComparison = formatBestTimeComparison(hud.elapsedSeconds, bestTime);
  const prevFruitsRef = React.useRef(hud.fruits);
  const prevLivesRef = React.useRef(hud.lives);
  const prevStageRef = React.useRef(hud.stageId);
  const seqRef = React.useRef(0);
  const [popPulseKey, setPopPulseKey] = React.useState(0);
  const [fruitPops, setFruitPops] = React.useState<FruitPopEvent[]>([]);
  const [lifePulseKey, setLifePulseKey] = React.useState(0);
  const [lifePops, setLifePops] = React.useState<LifePopEvent[]>([]);

  React.useEffect(() => {
    if (prevStageRef.current !== hud.stageId) {
      prevStageRef.current = hud.stageId;
      prevFruitsRef.current = hud.fruits;
      prevLivesRef.current = hud.lives;
      setFruitPops([]);
      setLifePops([]);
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

  return (
    <div
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
      }}
      className="fixed inset-0 z-10 pointer-events-none px-3.5 sm:px-5 md:px-6 pb-3 sm:pb-5 md:pb-6 flex flex-col justify-between"
    >
      {/* Top Perimeter Clusters */}
      <div className="flex flex-wrap items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left: Noticeable 2D Wumpa Sprite + Fruit Counter + Collect Pop Animation */}
        <div className="relative flex flex-col gap-1">
          <div className="relative flex items-center gap-2 sm:gap-3">
            <div
              key={`wicon-${popPulseKey}`}
              className={popPulseKey > 0 ? 'animate-wumpa-pop' : ''}
            >
              <WumpaIconSvg className="w-11 h-11 sm:w-14 sm:h-14 md:w-16 md:h-16 shrink-0 drop-shadow-[0_4px_0_rgba(16,6,2,0.95)]" />
            </div>
            <span
              key={`wcount-${popPulseKey}`}
              data-testid="hud-fruits"
              className={`font-display text-3xl sm:text-4xl md:text-5xl text-[#ff6d1a] ps1-outline tabular-nums leading-none ${
                popPulseKey > 0 ? 'animate-wumpa-pop' : ''
              }`}
            >
              {hud.fruits}
            </span>

            {fruitPops.map((evt) => (
              <div
                key={evt.id}
                data-testid="hud-wumpa-anim"
                className="absolute left-0 top-0 pointer-events-none flex items-center gap-2"
              >
                <div className="animate-wumpa-fly">
                  <WumpaIconSvg className="w-12 h-12 drop-shadow-[0_3px_0_rgba(16,6,2,0.95)]" />
                </div>
                <span className="animate-oneup-burst font-display text-xl md:text-2xl text-[#ffe338] ps1-outline-sm whitespace-nowrap">
                  {evt.rolloverLife ? '+1 LIFE! (0)' : `+${evt.delta}`}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 pl-0.5">
            <div className="flex items-center gap-1">
              <CrateIconSvg className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span
                data-testid="hud-crates"
                className="font-display text-sm sm:text-base md:text-lg text-[#ffd166] ps1-outline-sm tabular-nums"
              >
                {hud.cratesBroken}/{hud.cratesTotal}
              </span>
            </div>
            {hud.hiddenTotal > 0 && (
              <span
                data-testid="hud-hidden"
                className="font-display text-[11px] sm:text-xs md:text-sm text-[#d9a7ff] ps1-outline-sm tabular-nums"
              >
                SECRET {hud.hiddenFound}/{hud.hiddenTotal}
              </span>
            )}
            {hud.stageKind !== 'boss' && (
              <span className="sm:hidden font-mono text-[10px] font-bold text-amber-200/95 ps1-outline-sm tabular-nums">
                CH {hud.chapter} · {hud.progressPct}%
              </span>
            )}
            {(hud.inBonusRound ||
              hud.bonusTokens.tawna > 0 ||
              hud.bonusTokens.brio > 0 ||
              hud.bonusTokens.cortex > 0) && (
              <div
                data-testid="hud-bonus-tokens"
                className="flex items-center gap-1.5"
              >
                {hud.bonusTokens.tawna > 0 && (
                  <span className="px-1.5 py-0.5 bg-[#451d32]/90 border border-[#ff70b8] font-mono text-[11px] font-bold text-[#ffb8dc] tabular-nums">
                    TAWNA {hud.bonusTokens.tawna}/3
                  </span>
                )}
                {hud.bonusTokens.brio > 0 && (
                  <span className="px-1.5 py-0.5 bg-[#123820]/90 border border-[#4be374] font-mono text-[11px] font-bold text-[#a8ffbe] tabular-nums">
                    BRIO {hud.bonusTokens.brio}/3
                  </span>
                )}
                {hud.bonusTokens.cortex > 0 && (
                  <span className="px-1.5 py-0.5 bg-[#3b300c]/90 border border-[#ffe242] font-mono text-[11px] font-bold text-[#fff08a] tabular-nums">
                    CORTEX {hud.bonusTokens.cortex}/3
                  </span>
                )}
              </div>
            )}
          </div>

          {touchControlsVisible && (
            <div className="flex flex-wrap items-center gap-2 pl-0.5">
              <span
                data-testid="hud-elapsed-time"
                className="font-mono text-[11px] text-amber-100/90 ps1-outline-sm tabular-nums"
              >
                TIME {Math.floor(hud.elapsedSeconds)}s
              </span>
              {bestComparison && (
                <span
                  data-testid="hud-best-time"
                  className="font-mono text-[11px] ps1-outline-sm tabular-nums flex items-center gap-1"
                >
                  <span className="text-amber-300/90">{bestComparison.bestLabel}</span>
                  <span className={bestComparison.ahead ? 'text-[#7bf1a8]' : 'text-[#ffb4a2]'}>
                    ({bestComparison.deltaLabel})
                  </span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Top-Center: Chapter Badge, Bonus Notice, or Boss Health Bar (drops cleanly below corners on narrow phones) */}
        {hud.stageKind === 'boss' && hud.bossName ? (
          <div className="order-last sm:order-none w-full sm:w-auto sm:flex-1 sm:max-w-xs flex flex-col items-center gap-1 pt-0.5 sm:pt-1">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm sm:text-base md:text-lg text-[#ffe066] ps1-outline-sm tracking-wide">
                {hud.bossName}
              </span>
              <span className="font-mono text-[10px] sm:text-[11px] font-bold px-1.5 py-0.5 bg-[#451712] border border-[#ff7b00] text-[#ffd166]">
                PH {hud.bossPhaseNum}
              </span>
            </div>
            <div
              className="w-full max-w-[290px] sm:max-w-xs h-3.5 sm:h-4 bg-[#1a0d06] border-2 border-[#d48b35] p-0.5 flex gap-1"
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
              <p className="mt-0.5 px-2.5 py-1 bg-[#261309]/95 border-2 border-[#d48b35] text-[11px] sm:text-xs md:text-sm font-bold text-amber-100 text-center shadow-[3px_3px_0_#0e0703] max-w-[92vw]">
                {hud.bossDialogue}
              </p>
            )}
          </div>
        ) : (
          <div className="hidden sm:flex flex-col items-center pt-1 gap-1">
            <span className="font-display text-sm md:text-base text-amber-200 ps1-outline-sm tracking-wider">
              CH {hud.chapter} · {hud.stageTitle}
            </span>
            {hud.inBonusRound ? (
              <span
                data-testid="hud-bonus-banner"
                className="px-2.5 py-0.5 bg-[#2a1506]/90 border border-[#ffd43b] font-mono text-[11px] font-bold text-[#ffe566] ps1-outline-sm tracking-wide"
              >
                {(hud.activeBonusKind ?? 'bonus').toUpperCase()} BONUS CHALLENGE · SMASH CRATES · NO LIFE LOST
              </span>
            ) : (
              <span className="font-mono text-xs text-amber-100/90 ps1-outline-sm tabular-nums">
                {hud.progressPct}% {hud.checkpointReached ? '· CHECKPOINT' : ''}{' '}
                {hud.switchActivated ? '· BRIDGE ON' : ''}
              </span>
            )}
            {(hud.godMode || hud.superJump) && (
              <span
                data-testid="hud-cheat-badge"
                className="px-2 py-0.5 bg-[#332204]/90 border border-[#ffe338] font-mono text-[10px] font-bold text-[#ffea5c] ps1-outline-sm tracking-wider"
              >
                {hud.godMode && hud.superJump
                  ? 'GOD MODE + SUPER JUMP'
                  : hud.godMode
                    ? 'GOD MODE'
                    : 'SUPER JUMP'}
              </span>
            )}
          </div>
        )}

        {/* Top-Right: Bandicoot Lives + Extra Life Celebration + Tiki Mask Pips + Utility Controls */}
        <div className="flex items-start gap-2 sm:gap-3 md:gap-4">
          <div className="relative flex flex-col items-end gap-0.5 sm:gap-1">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <div
                key={`licon-${lifePulseKey}`}
                className={lifePulseKey > 0 ? 'animate-life-pop' : ''}
              >
                <BandicootHeadSvg className="w-9 h-8 sm:w-11 sm:h-10 md:w-12 md:h-11 shrink-0" />
              </div>
              <span
                key={`lcount-${lifePulseKey}`}
                data-testid="hud-lives"
                className={`font-display text-3xl sm:text-4xl md:text-5xl text-[#ff661a] ps1-outline tabular-nums leading-none ${
                  lifePulseKey > 0 ? 'animate-life-pop' : ''
                }`}
              >
                {hud.lives}
              </span>
            </div>

            {lifePops.map((evt) => (
              <div
                key={evt.id}
                data-testid="hud-extra-life-anim"
                className="absolute right-0 top-12 pointer-events-none flex items-center gap-1.5 px-2.5 py-1 bg-[#261206]/95 border-2 border-[#ffe338] shadow-[3px_3px_0_#0e0703] animate-extra-life-hero whitespace-nowrap"
              >
                <div className="animate-life-star-spin">
                  <BandicootHeadSvg className="w-7 h-6 shrink-0" />
                </div>
                <span className="font-display text-lg md:text-xl text-[#ffe338] ps1-outline-sm">
                  +{evt.gained} UP!
                </span>
              </div>
            ))}

            <div className="flex items-center gap-1 pr-0.5" aria-label={`Tiki Mask Shield ${hud.maskLevel}`}>
              <TikiMaskIconSvg active={hud.maskLevel >= 1} />
              <TikiMaskIconSvg active={hud.maskLevel >= 2} gold />
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto pt-0.5">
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
      </div>

      {/* Bottom Edge: Timer (+ Optional Best Time Comparison) & Boss Tip when touch pad is hidden */}
      {!touchControlsVisible && (
        <div className="flex items-end justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span
              data-testid="hud-elapsed-time"
              className="font-mono text-xs text-amber-100/85 ps1-outline-sm tabular-nums"
            >
              TIME {Math.floor(hud.elapsedSeconds)}s
            </span>
            {bestComparison && (
              <span
                data-testid="hud-best-time"
                className="font-mono text-xs ps1-outline-sm tabular-nums flex items-center gap-1.5"
              >
                <span className="text-amber-300/90">{bestComparison.bestLabel}</span>
                <span
                  className={
                    bestComparison.ahead ? 'text-[#7bf1a8]' : 'text-[#ffb4a2]'
                  }
                >
                  ({bestComparison.deltaLabel})
                </span>
              </span>
            )}
          </div>
          {hud.stageKind === 'boss' && (
            <span className="font-mono text-xs text-amber-200 ps1-outline-sm">
              {hud.stageId === 'ch1-boss'
                ? 'Jump Papu\'s staff & shockwaves · Spin when dizzy!'
                : hud.stageId === 'ch2-boss'
                  ? 'Hop TNT crates near Ripper Roo!'
                  : hud.stageId === 'ch3-boss'
                    ? 'Dodge 4 rocks & TNT · Spin the heavy boulder back at Koala Kong!'
                    : hud.stageId === 'ch4-boss'
                      ? 'Spin green slimes back · Hit Hulk Brio when dizzy!'
                      : hud.stageId === 'toxic-boss'
                        ? 'Hide behind desk & chairs · Spin Pinstripe when his Tommy gun jams!'
                        : 'Spin green plasma bolts back at Dr. Neo Cortex!'}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
