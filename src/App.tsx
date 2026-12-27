import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { LoadingScreen } from './components/LoadingScreen';
import {
  ChapterSelectModal,
  OptionsModal,
  OutcomeModal,
  PauseModal,
} from './components/OverlayModals';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls, type VirtualInputPayload } from './components/TouchControls';
import { RetroAudioSynth } from './game/audio';
import { BandicootEngine } from './game/engine';
import { STAGES } from './game/levels';
import {
  GOD_MODE_CHEAT_CODE,
  MAIN_CAMPAIGN_STAGE_ORDER,
  OPTIONS_STORAGE_KEY,
  PROGRESS_STORAGE_KEY,
  ROAD_TO_NOWHERE_CHEAT_CODE,
  ROAD_TO_NOWHERE_STORAGE_KEY,
  STORMY_ASCENT_STORAGE_KEY,
  mergeStageProgress,
  parseSavedOptions,
  parseSavedProgress,
  resolveContinueStageId,
  shouldTriggerIdleCutscene,
  stepShiftCheatSequence,
} from './game/rules';
import type {
  DeathStyle,
  GameOptions,
  HudSnapshot,
  ProgressMap,
  StageId,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  screen: 'title',
  stageId: 'ch1-level',
  chapter: 1,
  stageTitle: STAGES['ch1-level'].title,
  stageKind: 'platformer',
  fruits: 0,
  lives: 5,
  maskLevel: 0,
  invulnTimer: 0,
  cratesBroken: 0,
  cratesTotal: 0,
  hiddenFound: 0,
  hiddenTotal: 0,
  checkpointReached: false,
  elapsedSeconds: 0,
  progressPct: 0,
  bossName: null,
  bossHp: 0,
  bossMaxHp: 4,
  bossPhaseNum: 1,
  bossDialogue: null,
  victory: false,
  gemEarned: false,
  relicEarned: 'none',
  switchActivated: false,
  cutsceneCaption: null,
  cutsceneSpeaker: null,
  bonusTokens: { tawna: 0, brio: 0, cortex: 0 },
  inBonusRound: false,
  activeBonusKind: null,
  godMode: false,
  superJump: false,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BandicootEngine | null>(null);
  const audioRef = useRef<RetroAudioSynth | null>(null);
  const fxFlashRef = useRef<HTMLDivElement | null>(null);
  const fxVignetteRef = useRef<HTMLDivElement | null>(null);
  const fxSpeedLinesRef = useRef<HTMLDivElement | null>(null);
  const fxGlitchRef = useRef<HTMLDivElement | null>(null);
  const fxFadeRef = useRef<HTMLDivElement | null>(null);
  const fxBarTopRef = useRef<HTMLDivElement | null>(null);
  const fxBarBotRef = useRef<HTMLDivElement | null>(null);
  const cheatBufferRef = useRef('');
  const roadCheatBufferRef = useRef('');
  const godCheatBufferRef = useRef('');

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [options, setOptions] = useState<GameOptions>(() => {
    try {
      return parseSavedOptions(window.localStorage.getItem(OPTIONS_STORAGE_KEY));
    } catch {
      return parseSavedOptions(null);
    }
  });
  const [hasTouchDevice, setHasTouchDevice] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(window.matchMedia?.('(pointer: coarse)').matches);
  });
  const [progress, setProgress] = useState<ProgressMap>(() => {
    try {
      return parseSavedProgress(window.localStorage.getItem(PROGRESS_STORAGE_KEY));
    } catch {
      return {};
    }
  });
  const [showChapters, setShowChapters] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [stormyUnlocked, setStormyUnlocked] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const u = params.get('unlock');
      if (u === 'stormy' || u === 'all') return true;
      return window.localStorage.getItem(STORMY_ASCENT_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [roadUnlocked, setRoadUnlocked] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const u = params.get('unlock');
      if (u === 'road' || u === 'all') return true;
      return window.localStorage.getItem(ROAD_TO_NOWHERE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [secretToastStage, setSecretToastStage] = useState<
    'stormy-ascent' | 'road-to-nowhere' | null
  >(null);
  const [cheatPowers, setCheatPowers] = useState({ godMode: false, superJump: false });
  const [cheatToast, setCheatToast] = useState<string | null>(null);
  const [loadingStageTitle, setLoadingStageTitle] = useState<string | null>(null);
  const [holdLoadingPreview] = useState<boolean>(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      return p.get('loading') === '1' && p.get('hold') === '1';
    } catch {
      return false;
    }
  });

  const handleHudUpdate = useCallback((snap: HudSnapshot) => {
    setHud(snap);
    if (snap.screen === 'gameover' && snap.victory) {
      setProgress((prev) =>
        mergeStageProgress(prev, snap.stageId, snap.gemEarned, snap.elapsedSeconds),
      );
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota / privacy errors
    }
  }, [progress]);

  useEffect(() => {
    try {
      window.localStorage.setItem(OPTIONS_STORAGE_KEY, JSON.stringify(options));
    } catch {
      // Ignore storage quota / privacy errors
    }
  }, [options]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia?.('(pointer: coarse)');
    const onChange = () => setHasTouchDevice(Boolean(mq?.matches));
    const onFirstTouch = () => setHasTouchDevice(true);
    mq?.addEventListener?.('change', onChange);
    window.addEventListener('touchstart', onFirstTouch, { passive: true, once: true });
    return () => {
      mq?.removeEventListener?.('change', onChange);
      window.removeEventListener('touchstart', onFirstTouch);
    };
  }, []);

  const handleResetSave = useCallback(() => {
    setProgress({});
    setStormyUnlocked(false);
    setRoadUnlocked(false);
    try {
      window.localStorage.removeItem(PROGRESS_STORAGE_KEY);
      window.localStorage.removeItem(STORMY_ASCENT_STORAGE_KEY);
      window.localStorage.removeItem(ROAD_TO_NOWHERE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setCheatToast('SAVE DATA CLEARED');
    window.setTimeout(() => {
      setCheatToast((cur) => (cur === 'SAVE DATA CLEARED' ? null : cur));
    }, 2600);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const audio = new RetroAudioSynth();
    audioRef.current = audio;

    const engine = new BandicootEngine(container, audio, handleHudUpdate);
    engine.setCutsceneEffectsHandler((fx) => {
      const flashEl = fxFlashRef.current;
      if (flashEl) {
        if (!fx || fx.flashOpacity <= 0.005) {
          flashEl.style.opacity = '0';
        } else {
          flashEl.style.opacity = String(fx.flashOpacity.toFixed(3));
          flashEl.style.background = `radial-gradient(circle at 50% 45%, #ffffff 0%, ${fx.flashColor} 58%, ${fx.flashColor} 100%)`;
        }
      }
      const vigEl = fxVignetteRef.current;
      if (vigEl) {
        const v = fx ? fx.vignetteOpacity : 0;
        vigEl.style.opacity = String(v.toFixed(3));
      }
      const slEl = fxSpeedLinesRef.current;
      if (slEl) {
        slEl.style.opacity = fx ? String(fx.speedLinesOpacity.toFixed(3)) : '0';
      }
      const glEl = fxGlitchRef.current;
      if (glEl) {
        if (!fx || fx.glitchIntensity <= 0.02) {
          glEl.style.opacity = '0';
        } else {
          glEl.style.opacity = String(fx.glitchIntensity.toFixed(3));
          glEl.style.transform = `translateY(${((performance.now() * 0.7) % 18) - 9}px)`;
        }
      }
      const fadeEl = fxFadeRef.current;
      if (fadeEl) {
        fadeEl.style.opacity = fx ? String(fx.fadeToBlack.toFixed(3)) : '0';
      }
      const barH = fx ? `${(fx.letterbox * 9.5).toFixed(2)}vh` : '0vh';
      if (fxBarTopRef.current) fxBarTopRef.current.style.height = barH;
      if (fxBarBotRef.current) fxBarBotRef.current.style.height = barH;
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('cutscene') === '1') {
      const startSec = Number(params.get('t') || '0');
      engine.startIntroCutscene(Number.isFinite(startSec) ? startSec : 0);
    } else if (params.get('loading') === '1') {
      const stageParam = params.get('stage') as StageId | null;
      const startId: StageId =
        stageParam && STAGES[stageParam] ? stageParam : 'stormy-ascent';
      engine.setLoadingHold(true);
      engine.startStage(startId, false);
      setLoadingStageTitle(STAGES[startId].title);
    } else if (params.get('autostart') === '1') {
      const stageParam = params.get('stage') as StageId | null;
      const bonusParam = params.get('bonus');
      const bonusStageMap: Record<string, StageId> = {
        tawna: 'bonus-tawna',
        brio: 'bonus-brio',
        cortex: 'bonus-cortex',
      };
      const resolvedBonusId = bonusParam ? bonusStageMap[bonusParam] : undefined;
      const startId: StageId = resolvedBonusId
        ? resolvedBonusId
        : stageParam && STAGES[stageParam]
          ? stageParam
          : 'ch1-level';
      engine.startStage(startId, false);
      const atParam = params.get('at');
      if (atParam) {
        engine.previewStageFocus(atParam);
      }
      const deathParam = params.get('death') as DeathStyle | null;
      const validDeaths: DeathStyle[] = [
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
      if (params.get('victory') === '1') {
        engine.previewVictoryChamber(true);
      } else if (params.get('gameover') === '1') {
        engine.previewGameOver();
      } else if (deathParam && validDeaths.includes(deathParam)) {
        engine.previewDeath(deathParam);
      }
    }

    return () => {
      engine.dispose();
      audio.dispose();
      engineRef.current = null;
      audioRef.current = null;
    };
  }, [handleHudUpdate]);

  useEffect(() => {
    engineRef.current?.setOptions(options);
  }, [options]);

  useEffect(() => {
    engineRef.current?.setCheatPowers(cheatPowers);
  }, [cheatPowers]);

  const startStage = useCallback((id: StageId, preserveCareer = false) => {
    audioRef.current?.unlock();
    audioRef.current?.playMenuClick();
    setShowChapters(false);
    setShowOptions(false);
    setSecretToastStage(null);
    setLoadingStageTitle(STAGES[id].title);
    engineRef.current?.setLoadingHold(true);
    engineRef.current?.startStage(id, preserveCareer);
  }, []);

  const handleLoadingComplete = useCallback(() => {
    setLoadingStageTitle(null);
    engineRef.current?.setLoadingHold(false);
  }, []);

  const handleVirtualInput = useCallback((input: VirtualInputPayload) => {
    engineRef.current?.setVirtualInput(input);
  }, []);

  const handleTogglePause = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (hud.screen === 'playing') {
      engine.setScreenState('paused');
    } else if (hud.screen === 'paused') {
      engine.setScreenState('playing');
    }
  }, [hud.screen]);

  useEffect(() => {
    if (!secretToastStage) return;
    const t = window.setTimeout(() => setSecretToastStage(null), 6500);
    return () => clearTimeout(t);
  }, [secretToastStage]);

  useEffect(() => {
    if (!cheatToast) return;
    const t = window.setTimeout(() => setCheatToast(null), 4500);
    return () => clearTimeout(t);
  }, [cheatToast]);

  useEffect(() => {
    const unlockAudio = () => {
      audioRef.current?.unlock();
    };
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (showChapters || showOptions) {
          e.preventDefault();
          e.stopPropagation();
          setShowChapters(false);
          setShowOptions(false);
          return;
        }
        if (hud.screen === 'playing' || hud.screen === 'paused') {
          e.preventDefault();
          e.stopPropagation();
          handleTogglePause();
          return;
        }
      } else if (e.code === 'KeyM') {
        setOptions((prev) => ({ ...prev, muted: !prev.muted }));
      }

      // Secret cheat detection for Stormy Ascent: works whether holding Shift + A B C D or tapping Shift then A B C D
      if (!e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) {
        const res = stepShiftCheatSequence(
          cheatBufferRef.current,
          e.key,
          e.code,
          e.shiftKey,
        );
        cheatBufferRef.current = res.nextBuffer;
        if (res.unlocked) {
          setStormyUnlocked(true);
          try {
            window.localStorage.setItem(STORMY_ASCENT_STORAGE_KEY, '1');
          } catch {
            // Ignore storage restrictions
          }
          audioRef.current?.unlock();
          audioRef.current?.playGemCollect();
          setSecretToastStage('stormy-ascent');
        }

        const roadRes = stepShiftCheatSequence(
          roadCheatBufferRef.current,
          e.key,
          e.code,
          e.shiftKey,
          ROAD_TO_NOWHERE_CHEAT_CODE,
        );
        roadCheatBufferRef.current = roadRes.nextBuffer;
        if (roadRes.unlocked) {
          setRoadUnlocked(true);
          try {
            window.localStorage.setItem(ROAD_TO_NOWHERE_STORAGE_KEY, '1');
          } catch {
            // Ignore storage restrictions
          }
          audioRef.current?.unlock();
          audioRef.current?.playGemCollect();
          setSecretToastStage('road-to-nowhere');
        }

        const godRes = stepShiftCheatSequence(
          godCheatBufferRef.current,
          e.key,
          e.code,
          e.shiftKey,
          GOD_MODE_CHEAT_CODE,
        );
        godCheatBufferRef.current = godRes.nextBuffer;
        if (godRes.unlocked) {
          audioRef.current?.unlock();
          audioRef.current?.playGemCollect();
          setCheatPowers((prev) => {
            const nextEnabled = !(prev.godMode && prev.superJump);
            setCheatToast(
              nextEnabled
                ? 'CHEAT ENABLED: GOD MODE + SUPER JUMP'
                : 'CHEAT DISABLED: NORMAL MODE',
            );
            return { godMode: nextEnabled, superJump: nextEnabled };
          });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [hud.screen, showChapters, showOptions, handleTogglePause]);

  // Trigger authentic PS1 Crash Bandicoot 1 Opening Cutscene after ~2 minutes idle on menu!
  useEffect(() => {
    if (hud.screen !== 'title' || showChapters || showOptions || loadingStageTitle) return;

    let idleSeconds = 0;
    const resetIdle = () => {
      idleSeconds = 0;
    };

    window.addEventListener('mousemove', resetIdle);
    window.addEventListener('mousedown', resetIdle);
    window.addEventListener('keydown', resetIdle);
    window.addEventListener('touchstart', resetIdle);

    const timer = window.setInterval(() => {
      idleSeconds += 1;
      if (shouldTriggerIdleCutscene(idleSeconds, hud.screen, showChapters || showOptions)) {
        idleSeconds = 0;
        engineRef.current?.startIntroCutscene();
      }
    }, 1000);

    return () => {
      clearInterval(timer);
      window.removeEventListener('mousemove', resetIdle);
      window.removeEventListener('mousedown', resetIdle);
      window.removeEventListener('keydown', resetIdle);
      window.removeEventListener('touchstart', resetIdle);
    };
  }, [hud.screen, showChapters, showOptions, loadingStageTitle]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-black">
      {/* Isolated WebGL Canvas Mount */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Optional PS1 CRT Scanline Overlay */}
      {options.crtScanlines && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-5 pointer-events-none crt-scanlines"
        />
      )}

      {/* Secret Level Unlocked Toast */}
      {secretToastStage && !loadingStageTitle && (
        <div
          role="alert"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-3 px-4 py-2.5 bg-[#121f3d]/95 border-2 border-[#72a8ff] shadow-[4px_4px_0_#050814]"
        >
          <div className="text-left">
            <div className="font-display text-sm text-[#ffdf1a] ps1-outline-sm">
              {secretToastStage === 'road-to-nowhere'
                ? 'SECRET UNLOCKED: ROAD TO NOWHERE'
                : 'SECRET UNLOCKED: STORMY ASCENT'}
            </div>
            <div className="font-mono text-[11px] text-sky-200">
              {secretToastStage === 'road-to-nowhere'
                ? 'HIGH-ALTITUDE ROPE BRIDGE LEVEL ADDED TO CHAPTER SELECT'
                : 'CUT 2D CASTLE LEVEL ADDED TO CHAPTER SELECT'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => startStage(secretToastStage, false)}
            className="px-3 py-1 bg-[#2c8a31] hover:bg-[#37a83d] border-2 border-[#8df593] font-display text-xs text-white cursor-pointer"
          >
            PLAY NOW
          </button>
        </div>
      )}

      {/* Testing Cheat Active Toast */}
      {cheatToast && !loadingStageTitle && (
        <div
          role="status"
          data-testid="cheat-toast"
          className="fixed bottom-12 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 bg-[#2b1a07]/95 border-2 border-[#ffe338] shadow-[4px_4px_0_#080402]"
        >
          <div className="font-display text-sm text-[#ffdf1a] ps1-outline-sm tracking-wide">
            {cheatToast}
          </div>
        </div>
      )}

      {/* Title Screen */}
      {hud.screen === 'title' && !showChapters && !showOptions && !loadingStageTitle && (() => {
        const continueId = resolveContinueStageId(progress, MAIN_CAMPAIGN_STAGE_ORDER);
        const continueStage = continueId ? STAGES[continueId] : null;
        return (
          <TitleScreen
            anyModalOpen={showChapters || showOptions}
            continueStageTitle={
              continueStage ? `CH ${continueStage.chapter} · ${continueStage.title}` : null
            }
            onContinue={continueId ? () => startStage(continueId, false) : undefined}
            onStart={() => startStage('ch1-level', false)}
            onOpenChapters={() => {
              audioRef.current?.unlock();
              audioRef.current?.playMenuClick();
              engineRef.current?.setMusicTheme('island');
              setShowChapters(true);
            }}
            onOpenOptions={() => {
              audioRef.current?.unlock();
              audioRef.current?.playMenuClick();
              setShowOptions(true);
            }}
            onWatchIntro={() => {
              audioRef.current?.unlock();
              audioRef.current?.playMenuClick();
              engineRef.current?.startIntroCutscene();
            }}
          />
        );
      })()}

      {/* PS1 Opening Cutscene Overlay (2-min idle attract mode / Watch Intro) */}
      {hud.screen === 'cutscene' && (
        <div
          aria-label="Intro Cutscene"
          onClick={() => engineRef.current?.stopIntroCutscene()}
          className="fixed inset-0 z-10 cursor-pointer pointer-events-auto overflow-hidden select-none"
        >
          {/* Dramatic vertical speed-lines during window shatter & plummet */}
          <div
            ref={fxSpeedLinesRef}
            style={{
              opacity: 0,
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(255,255,255,0) 0px, rgba(255,255,255,0) 28px, rgba(220,242,255,0.58) 30px, rgba(255,255,255,0) 34px, rgba(255,255,255,0) 64px)',
            }}
            className="absolute inset-0 pointer-events-none mix-blend-screen"
          />

          {/* Crimson CRT glitch scanbar flicker on REJECT slam */}
          <div
            ref={fxGlitchRef}
            style={{
              opacity: 0,
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(255,30,48,0.0) 0px, rgba(255,30,48,0.0) 10px, rgba(255,40,60,0.45) 12px, rgba(255,255,255,0.35) 13px, rgba(0,0,0,0.22) 15px)',
            }}
            className="absolute inset-0 pointer-events-none mix-blend-screen"
          />

          {/* Dramatic vignette */}
          <div
            ref={fxVignetteRef}
            style={{
              opacity: 0.4,
              background:
                'radial-gradient(ellipse at center, rgba(0,0,0,0) 44%, rgba(2,3,8,0.88) 100%)',
            }}
            className="absolute inset-0 pointer-events-none"
          />

          {/* Screen-brightening transition flash & lightning bloom */}
          <div
            ref={fxFlashRef}
            style={{ opacity: 0 }}
            className="absolute inset-0 pointer-events-none mix-blend-screen"
          />

          {/* Fade-to-black opening & finale curtain */}
          <div
            ref={fxFadeRef}
            style={{ opacity: 0 }}
            className="absolute inset-0 bg-black pointer-events-none"
          />

          {/* Widescreen cinema letterbox bars */}
          <div
            ref={fxBarTopRef}
            style={{ height: '0vh' }}
            className="absolute top-0 left-0 right-0 bg-black pointer-events-none z-20"
          />
          <div
            ref={fxBarBotRef}
            style={{ height: '0vh' }}
            className="absolute bottom-0 left-0 right-0 bg-black pointer-events-none z-20"
          />

          {/* Subtle skip hint tucked neatly in top letterbox bar */}
          <div className="absolute top-3 right-5 z-30 font-display text-[11px] tracking-[0.18em] text-[#e5e7eb]/70 uppercase pointer-events-none">
            Click or Press Any Key to Skip
          </div>

          {/* Dramatic PS1 cutscene caption bar inside lower letterbox */}
          {hud.cutsceneCaption && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-3xl text-center pointer-events-none px-4">
              {hud.cutsceneSpeaker && (
                <div className="font-display text-xs tracking-[0.2em] text-[#ffcf40] ps1-outline-sm uppercase mb-0.5">
                  {hud.cutsceneSpeaker}
                </div>
              )}
              <div className="font-display text-base md:text-lg text-[#fff8e6] ps1-outline-sm leading-snug drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                “{hud.cutsceneCaption}”
              </div>
            </div>
          )}
        </div>
      )}

      {/* In-Game HUD & Virtual Touch Controls */}
      {(() => {
        const touchControlsVisible =
          hud.screen === 'playing' &&
          !loadingStageTitle &&
          !showChapters &&
          !showOptions &&
          (options.touchControls === 'on' ||
            (options.touchControls === 'auto' && hasTouchDevice));
        return (
          <>
            {(hud.screen === 'playing' || hud.screen === 'paused') && !loadingStageTitle && (
              <GameHud
                hud={hud}
                bestTime={progress[hud.stageId]?.bestTime ?? null}
                muted={options.muted}
                touchControlsVisible={touchControlsVisible}
                onToggleMute={() => setOptions((prev) => ({ ...prev, muted: !prev.muted }))}
                onPause={handleTogglePause}
              />
            )}

            {touchControlsVisible && (
              <TouchControls onVirtualInput={handleVirtualInput} />
            )}
          </>
        );
      })()}

      {/* Pause Modal */}
      {hud.screen === 'paused' && !showChapters && !showOptions && !loadingStageTitle && (
        <PauseModal
          stageTitle={`Chapter ${hud.chapter} · ${hud.stageTitle}`}
          onResume={() => engineRef.current?.setScreenState('playing')}
          onRestart={() => startStage(hud.stageId, false)}
          onOpenOptions={() => {
            audioRef.current?.playMenuClick();
            setShowOptions(true);
          }}
          onOpenChapters={() => {
            engineRef.current?.setMusicTheme('island');
            setShowChapters(true);
          }}
          onTitle={() => engineRef.current?.setScreenState('title')}
        />
      )}

      {/* Victory / Game Over Modal */}
      {hud.screen === 'gameover' && !loadingStageTitle && (
        <OutcomeModal
          hud={hud}
          onContinue={(nextId) => startStage(nextId, true)}
          onRetry={() => startStage(hud.stageId, false)}
          onTitle={() => engineRef.current?.setScreenState('title')}
        />
      )}

      {/* Chapter Select Modal */}
      {showChapters && (
        <ChapterSelectModal
          progress={progress}
          stormyUnlocked={stormyUnlocked}
          roadUnlocked={roadUnlocked}
          onSelectStage={(id) => startStage(id, false)}
          onClose={() => setShowChapters(false)}
        />
      )}

      {/* Options Modal */}
      {showOptions && (
        <OptionsModal
          options={options}
          onChange={setOptions}
          onResetSave={handleResetSave}
          onClose={() => setShowOptions(false)}
        />
      )}

      {/* Authentic PS1 Wooden-Plank Loading Screen */}
      {loadingStageTitle && (
        <LoadingScreen
          stageTitle={loadingStageTitle}
          durationMs={holdLoadingPreview ? 60000 : 15000}
          onComplete={handleLoadingComplete}
        />
      )}
    </main>
  );
}

