import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { LoadingScreen } from './components/LoadingScreen';
import { MemoryCardModal } from './components/MemoryCardModal';
import {
  ChapterSelectModal,
  OptionsModal,
  OutcomeModal,
  PauseModal,
} from './components/OverlayModals';
import { PostGameModal } from './components/PostGameModal';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls, type VirtualInputPayload } from './components/TouchControls';
import { Ps1Text3d } from './components/Ps1Text3d';
import { RetroAudioSynth } from './game/audio';
import { BandicootEngine } from './game/engine';
import { STAGES } from './game/levels';
import {
  computeSlotSummary,
  copyMemoryCardSlot,
  createDefaultMemoryCardState,
  deleteMemoryCardSlot,
  loadMemoryCardState,
  saveMemoryCardState,
  selectMemoryCardSlot,
  startNewGameInSlot,
  syncLegacyKeysForSlot,
  updateSlotData,
} from './game/memoryCard';
import {
  GOD_MODE_CHEAT_CODE,
  MAIN_CAMPAIGN_STAGE_ORDER,
  OPTIONS_STORAGE_KEY,
  ROAD_TO_NOWHERE_CHEAT_CODE,
  extractCheatDirection,
  extractStickFlickDirection,
  isCampaignCompleted,
  mergeStageProgress,
  parseSavedOptions,
  resolveContinueStageId,
  shouldTriggerIdleCutscene,
  stepHoldJumpDirectionCheat,
  stepShiftCheatSequence,
  type CheatDirection,
} from './game/rules';
import type {
  DeathStyle,
  GameOptions,
  HudSnapshot,
  MemoryCardSlotId,
  MemoryCardState,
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
  bonusFruits: 0,
  bonusLives: 0,
  bonusLostActive: false,
  bonusDropFruitSeq: 0,
  bonusDropCrateSeq: 0,
  bonusDropLifeSeq: 0,
  godMode: false,
  superJump: false,
  turboMode: false,
  screenFadeOpacity: 0,
  timeTrialEligible: false,
  timeTrialStatus: 'inactive',
  timeTrialClockSeconds: 0,
  timeTrialFreezeRemaining: 0,
  timeTrialTargetTier: 'none',
  timeTrialNextTargetSeconds: null,
  timeTrialCompleted: false,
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
  const jumpCheatHeldRef = useRef(false);
  const kbHoldJumpProgressRef = useRef(0);
  const touchHoldJumpProgressRef = useRef(0);
  const prevTouchStickDirRef = useRef<CheatDirection | null>(null);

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
  const [memoryCard, setMemoryCard] = useState<MemoryCardState>(() => {
    try {
      return loadMemoryCardState(window.localStorage);
    } catch {
      return createDefaultMemoryCardState();
    }
  });
  const [showChapters, setShowChapters] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showPostGame, setShowPostGame] = useState(false);
  const [showMemoryCard, setShowMemoryCard] = useState(false);
  const [unlockOverride] = useState<{ stormy: boolean; road: boolean }>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const u = params.get('unlock');
      return {
        stormy: u === 'stormy' || u === 'all',
        road: u === 'road' || u === 'all',
      };
    } catch {
      return { stormy: false, road: false };
    }
  });
  const activeSlot = memoryCard.slots[memoryCard.activeSlotId];
  const progress = activeSlot.progress;
  const stormyUnlocked = activeSlot.stormyUnlocked || unlockOverride.stormy;
  const roadUnlocked = activeSlot.roadUnlocked || unlockOverride.road;
  const postGameTurbo = activeSlot.turboMode;
  const activeSlotSummary = computeSlotSummary(activeSlot);
  const [secretToastStage, setSecretToastStage] = useState<
    'stormy-ascent' | 'road-to-nowhere' | 'both' | null
  >(null);
  const [cheatPowers, setCheatPowers] = useState({ godMode: false, superJump: false });
  const [cheatToast, setCheatToast] = useState<string | null>(null);
  const [loadingStageTitle, setLoadingStageTitle] = useState<string | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const campaignCompleted = isCampaignCompleted(progress);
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
      setMemoryCard((prev) => {
        const curSlot = prev.slots[prev.activeSlotId];
        const nextProgress = mergeStageProgress(
          curSlot.progress,
          snap.stageId,
          snap.gemEarned,
          snap.elapsedSeconds,
          snap.timeTrialCompleted,
        );
        return updateSlotData(prev, prev.activeSlotId, { progress: nextProgress });
      });
    }
  }, []);

  useEffect(() => {
    try {
      saveMemoryCardState(window.localStorage, memoryCard);
      syncLegacyKeysForSlot(window.localStorage, memoryCard.slots[memoryCard.activeSlotId]);
    } catch {
      // Ignore storage quota / privacy errors
    }
  }, [memoryCard]);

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
    setMemoryCard((prev) => deleteMemoryCardSlot(prev, prev.activeSlotId));
    setShowPostGame(false);
    setCheatToast('ACTIVE MEMORY SLOT CLEARED');
    window.setTimeout(() => {
      setCheatToast((cur) => (cur === 'ACTIVE MEMORY SLOT CLEARED' ? null : cur));
    }, 2600);
  }, []);

  const handleSelectMemorySlot = useCallback((slotId: MemoryCardSlotId) => {
    audioRef.current?.unlock();
    audioRef.current?.playMenuClick();
    setMemoryCard((prev) => selectMemoryCardSlot(prev, slotId));
    setShowPostGame(false);
  }, []);

  const handleNewGameMemorySlot = useCallback((slotId: MemoryCardSlotId) => {
    audioRef.current?.unlock();
    audioRef.current?.playMenuClick();
    setMemoryCard((prev) => startNewGameInSlot(prev, slotId));
    setShowPostGame(false);
  }, []);

  const handleCopyMemorySlot = useCallback(
    (fromSlotId: MemoryCardSlotId, toSlotId: MemoryCardSlotId) => {
      audioRef.current?.unlock();
      audioRef.current?.playMenuClick();
      setMemoryCard((prev) => copyMemoryCardSlot(prev, fromSlotId, toSlotId));
    },
    [],
  );

  const handleDeleteMemorySlot = useCallback((slotId: MemoryCardSlotId) => {
    audioRef.current?.unlock();
    audioRef.current?.playMenuClick();
    setMemoryCard((prev) => deleteMemoryCardSlot(prev, slotId));
    setShowPostGame(false);
  }, []);

  const unlockBothSecretLevels = useCallback(() => {
    setMemoryCard((prev) =>
      updateSlotData(prev, prev.activeSlotId, {
        stormyUnlocked: true,
        roadUnlocked: true,
      }),
    );
    audioRef.current?.unlock();
    audioRef.current?.playGemCollect();
    setSecretToastStage('both');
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
    setWebglUnavailable(!engine.hasWebGL());
    try {
      const savedCard = loadMemoryCardState(window.localStorage);
      const savedProgress = savedCard.slots[savedCard.activeSlotId].progress;
      const initialCleared = (Object.entries(savedProgress) as Array<[StageId, { cleared?: boolean } | undefined]>)
        .filter(([, p]) => Boolean(p?.cleared))
        .map(([id]) => id);
      engine.setClearedStages(initialCleared);
    } catch {
      // Ignore storage access errors
    }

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
      if (params.get('bonuslost') === '1' && STAGES[startId].bonus) {
        engine.triggerBonusLossPreview();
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
      } else if (params.get('timetrial') === '1') {
        engine.activateTimeTrial(true, true);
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
    engineRef.current?.setBackgroundSuspended(
      showChapters || showOptions || showMemoryCard || showPostGame,
    );
  }, [showChapters, showOptions, showMemoryCard, showPostGame]);

  useEffect(() => {
    engineRef.current?.setCheatPowers(cheatPowers);
  }, [cheatPowers]);

  useEffect(() => {
    const activeTurbo = campaignCompleted && postGameTurbo;
    engineRef.current?.setPostGameTurbo(activeTurbo);
  }, [campaignCompleted, postGameTurbo]);

  useEffect(() => {
    const clearedIds = (Object.entries(progress) as Array<[StageId, { cleared?: boolean } | undefined]>)
      .filter(([, p]) => Boolean(p?.cleared))
      .map(([id]) => id);
    engineRef.current?.setClearedStages(clearedIds);
  }, [progress]);

  const startStage = useCallback((id: StageId, preserveCareer = false) => {
    audioRef.current?.unlock();
    audioRef.current?.playMenuClick();
    setShowChapters(false);
    setShowOptions(false);
    setShowPostGame(false);
    setShowMemoryCard(false);
    setSecretToastStage(null);
    setLoadingStageTitle(STAGES[id].title);
    engineRef.current?.setLoadingHold(true);
    engineRef.current?.startStage(id, preserveCareer);
  }, []);

  const handleLoadingComplete = useCallback(() => {
    setLoadingStageTitle(null);
    engineRef.current?.setLoadingHold(false);
  }, []);

  const handleVirtualInput = useCallback(
    (input: VirtualInputPayload) => {
      if (!input.jumpHeld) {
        touchHoldJumpProgressRef.current = 0;
        prevTouchStickDirRef.current = null;
      } else {
        const dir = extractStickFlickDirection(input.moveX, input.moveZ);
        if (dir !== prevTouchStickDirRef.current) {
          prevTouchStickDirRef.current = dir;
          if (dir) {
            const res = stepHoldJumpDirectionCheat(touchHoldJumpProgressRef.current, dir, true);
            touchHoldJumpProgressRef.current = res.nextProgress;
            if (res.unlocked) {
              touchHoldJumpProgressRef.current = 0;
              unlockBothSecretLevels();
            }
          }
        }
      }
      engineRef.current?.setVirtualInput(input);
    },
    [unlockBothSecretLevels],
  );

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
    const ms = secretToastStage === 'both' ? 9000 : 6500;
    const t = window.setTimeout(() => setSecretToastStage(null), ms);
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
        if (showChapters || showOptions || showPostGame || showMemoryCard) {
          e.preventDefault();
          e.stopPropagation();
          setShowChapters(false);
          setShowOptions(false);
          setShowPostGame(false);
          setShowMemoryCard(false);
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

      if (e.code === 'Space' || e.code === 'KeyK' || e.code === 'KeyZ') {
        jumpCheatHeldRef.current = true;
      }

      if (!e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) {
        if (jumpCheatHeldRef.current) {
          const cheatDir = extractCheatDirection(e.key, e.code);
          if (cheatDir) {
            const hjRes = stepHoldJumpDirectionCheat(
              kbHoldJumpProgressRef.current,
              cheatDir,
              true,
            );
            kbHoldJumpProgressRef.current = hjRes.nextProgress;
            if (hjRes.unlocked) {
              kbHoldJumpProgressRef.current = 0;
              unlockBothSecretLevels();
            }
          }
        } else {
          kbHoldJumpProgressRef.current = 0;
        }

        // Secret cheat detection for Stormy Ascent: works whether holding Shift + A B C D or tapping Shift then A B C D
        const res = stepShiftCheatSequence(
          cheatBufferRef.current,
          e.key,
          e.code,
          e.shiftKey,
        );
        cheatBufferRef.current = res.nextBuffer;
        if (res.unlocked) {
          setMemoryCard((prev) =>
            updateSlotData(prev, prev.activeSlotId, { stormyUnlocked: true }),
          );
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
          setMemoryCard((prev) =>
            updateSlotData(prev, prev.activeSlotId, { roadUnlocked: true }),
          );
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
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'KeyK' || e.code === 'KeyZ') {
        jumpCheatHeldRef.current = false;
        kbHoldJumpProgressRef.current = 0;
      }
    };
    const resetHoldJumpCheat = () => {
      jumpCheatHeldRef.current = false;
      kbHoldJumpProgressRef.current = 0;
      touchHoldJumpProgressRef.current = 0;
      prevTouchStickDirRef.current = null;
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', resetHoldJumpCheat);
    document.addEventListener('visibilitychange', resetHoldJumpCheat);
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', resetHoldJumpCheat);
      document.removeEventListener('visibilitychange', resetHoldJumpCheat);
    };
  }, [hud.screen, showChapters, showOptions, showPostGame, showMemoryCard, handleTogglePause, unlockBothSecretLevels]);

  // Trigger authentic PS1 Crash Bandicoot 1 Opening Cutscene after ~2 minutes idle on menu!
  useEffect(() => {
    if (hud.screen !== 'title' || showChapters || showOptions || showPostGame || showMemoryCard || loadingStageTitle) {
      return;
    }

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
      if (
        shouldTriggerIdleCutscene(
          idleSeconds,
          hud.screen,
          showChapters || showOptions || showPostGame || showMemoryCard,
        )
      ) {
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
  }, [hud.screen, showChapters, showOptions, showPostGame, showMemoryCard, loadingStageTitle]);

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

      {/* Recoverable WebGL Unavailable Banner */}
      {webglUnavailable && (
        <div
          role="alert"
          data-testid="webgl-unavailable-banner"
          className="fixed top-3 left-1/2 -translate-x-1/2 z-[70] flex items-center gap-3 px-4 py-2.5 bg-[#291406]/95 border-2 border-[#ffe338] shadow-[4px_4px_0_#080402] max-w-[92vw]"
        >
          <span className="font-mono text-xs text-amber-100">
            3D WebGL unavailable on this browser. Enable Hardware Acceleration / WebGL and reload.
          </span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="shrink-0 px-2.5 py-1 bg-[#2c8a31] hover:bg-[#37a83d] border-2 border-[#8df593] font-display text-xs text-white cursor-pointer"
          >
            RELOAD
          </button>
        </div>
      )}

      {/* Secret Level Unlocked Toast */}
      {secretToastStage && !loadingStageTitle && (
        <div
          role="alert"
          data-testid="secret-unlock-toast"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] flex flex-wrap items-center justify-center gap-3 px-3 py-1.5 max-w-[94vw]"
        >
          <div className="text-center sm:text-left">
            <Ps1Text3d
              text={
                secretToastStage === 'both'
                  ? 'SECRET ISLANDS UNLOCKED!'
                  : secretToastStage === 'road-to-nowhere'
                    ? 'ROAD TO NOWHERE UNLOCKED!'
                    : 'STORMY ASCENT UNLOCKED!'
              }
              color="gold"
              size="sm"
              arched={false}
            />
          </div>
          {secretToastStage === 'both' ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => startStage('stormy-ascent', false)}
                className="ps1-btn ps1-btn-emerald px-3 py-1 rounded-md cursor-pointer flex items-center justify-center"
              >
                <Ps1Text3d text="STORMY" color="cream" size="xs" arched={false} />
              </button>
              <button
                type="button"
                onClick={() => startStage('road-to-nowhere', false)}
                className="ps1-btn ps1-btn-crate px-3 py-1 rounded-md cursor-pointer flex items-center justify-center"
              >
                <Ps1Text3d text="ROAD" color="cream" size="xs" arched={false} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => startStage(secretToastStage, false)}
              className="ps1-btn ps1-btn-emerald px-3.5 py-1 rounded-md cursor-pointer flex items-center justify-center"
            >
              <Ps1Text3d text="PLAY" color="cream" size="xs" arched={false} />
            </button>
          )}
        </div>
      )}

      {/* Testing Cheat Active Toast */}
      {cheatToast && !loadingStageTitle && (
        <div
          role="status"
          data-testid="cheat-toast"
          className="fixed bottom-12 left-1/2 -translate-x-1/2 z-[60] pointer-events-none"
        >
          <Ps1Text3d text={cheatToast} color="gold" size="sm" arched={false} />
        </div>
      )}

      {/* Title Screen */}
      {hud.screen === 'title' &&
        !showChapters &&
        !showOptions &&
        !showPostGame &&
        !showMemoryCard &&
        !loadingStageTitle && (() => {
          const continueId = resolveContinueStageId(progress, MAIN_CAMPAIGN_STAGE_ORDER);
          const continueStage = continueId ? STAGES[continueId] : null;
          return (
            <TitleScreen
              anyModalOpen={showChapters || showOptions || showPostGame || showMemoryCard}
              campaignCompleted={campaignCompleted}
              onOpenPostGame={() => {
                audioRef.current?.unlock();
                audioRef.current?.playMenuClick();
                setShowPostGame(true);
              }}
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
              onOpenMemoryCard={() => {
                audioRef.current?.unlock();
                audioRef.current?.playMenuClick();
                setShowMemoryCard(true);
              }}
              activeSlotSummary={{
                slotId: activeSlotSummary.slotId,
                empty: activeSlotSummary.empty,
                completionPct: activeSlotSummary.completionPct,
                gemsCount: activeSlotSummary.gemsCount,
                relicsCount: activeSlotSummary.relicsCount,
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
        </div>
      )}

      {/* In-Game HUD & Virtual Touch Controls */}
      {(() => {
        const touchControlsVisible =
          hud.screen === 'playing' &&
          !loadingStageTitle &&
          !showChapters &&
          !showOptions &&
          !showPostGame &&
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
      {hud.screen === 'paused' && !showChapters && !showOptions && !showPostGame && !loadingStageTitle && (
        <PauseModal
          stageTitle={`Chapter ${hud.chapter} · ${hud.stageTitle}`}
          timeTrialActive={hud.timeTrialStatus === 'running' || hud.timeTrialStatus === 'frozen'}
          onRetryTimeTrial={() => {
            audioRef.current?.playMenuClick();
            engineRef.current?.setScreenState('playing');
            engineRef.current?.restartTimeTrial();
          }}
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
      {hud.screen === 'gameover' && !showChapters && !showOptions && !showPostGame && !loadingStageTitle && (
        <OutcomeModal
          hud={hud}
          onContinue={(nextId) => startStage(nextId, true)}
          onOpenPostGame={() => {
            audioRef.current?.playMenuClick();
            engineRef.current?.setScreenState('title');
            setShowPostGame(true);
          }}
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
          campaignCompleted={campaignCompleted}
          onOpenPostGame={() => {
            setShowChapters(false);
            setShowPostGame(true);
          }}
          onSelectStage={(id) => startStage(id, false)}
          onClose={() => setShowChapters(false)}
        />
      )}

      {/* Post-Game Hub Modal */}
      {showPostGame && (
        <PostGameModal
          progress={progress}
          stormyUnlocked={stormyUnlocked}
          roadUnlocked={roadUnlocked}
          turboMode={postGameTurbo}
          onToggleTurbo={() =>
            setMemoryCard((prev) =>
              updateSlotData(prev, prev.activeSlotId, {
                turboMode: !prev.slots[prev.activeSlotId].turboMode,
              }),
            )
          }
          onLaunchStage={(id) => startStage(id, false)}
          onOpenChapters={() => {
            setShowPostGame(false);
            engineRef.current?.setMusicTheme('island');
            setShowChapters(true);
          }}
          onClose={() => setShowPostGame(false)}
        />
      )}

      {/* Classic 3-Slot PS1 Memory Card Modal */}
      {showMemoryCard && (
        <MemoryCardModal
          memoryCard={memoryCard}
          onSelectSlot={handleSelectMemorySlot}
          onStartNewGame={handleNewGameMemorySlot}
          onCopySlot={handleCopyMemorySlot}
          onDeleteSlot={handleDeleteMemorySlot}
          onClose={() => setShowMemoryCard(false)}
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
          durationMs={holdLoadingPreview ? 60000 : 2200}
          onComplete={handleLoadingComplete}
        />
      )}

      {/* Suspense Blackout Curtain (after every death & Game Over transitions) */}
      <div
        aria-hidden="true"
        data-testid="death-blackout-curtain"
        data-fade-opacity={hud.screenFadeOpacity.toFixed(3)}
        style={{ opacity: hud.screenFadeOpacity }}
        className="fixed inset-0 z-40 bg-black pointer-events-none"
      />
    </main>
  );
}

