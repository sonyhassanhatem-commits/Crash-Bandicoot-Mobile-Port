import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  createSafeWebGLRenderer,
  detectSoftwareWebGL,
  disposeWebGLRenderer,
} from '../game/engine';
import { STAGES, STAGE_LIST } from '../game/levels';
import { createPs1PointerMesh, createPs1WordGroup } from '../game/ps1Text3d';
import { cyclePerfMode, getActivePerfProfile, type PerfMode } from '../game/mobileProfile';
import { POSTGAME_SIDE_STAGE_IDS, STAGE_RELIC_TARGETS, formatRelicClock } from '../game/rules';
import { isTimeTrialStageType } from '../game/timeTrial';
import { IslandWorldMap } from './IslandWorldMap';
import { Ps1MenuList3d, type Ps1MenuItem } from './Ps1MenuList3d';
import { Ps1GameOverScreen } from './Ps1GameOverScreen';
import {
  BackArrowSvg,
  PlayTriangleSvg,
  Ps1TactileButton,
  RestartLoopSvg,
} from './Ps1TactileButton';
import { PlaqueBanner3d } from './TitleLogo3d';
import { Ps1Text3d } from './Ps1Text3d';
import type { Ps1Text3dColor } from '../game/ps1Text3dAtlas';
import { useCompactViewport } from './useCompactViewport';
import type {
  GameOptions,
  HudSnapshot,
  ProgressMap,
  RelicTier,
  StageId,
  TouchControlsMode,
} from '../game/types';

function formatBestTime(sec: number | null | undefined): string {
  return formatRelicClock(sec);
}

function getRelicStyle(tier: RelicTier | undefined): {
  label: string;
  fill: string;
  stroke: string;
  textClass: string;
  color3d: Ps1Text3dColor;
} {
  switch (tier) {
    case 'platinum':
      return {
        label: 'PLATINUM',
        fill: '#e6f6ff',
        stroke: '#72c8ff',
        textClass: 'ps1-3d-ice',
        color3d: 'ice',
      };
    case 'gold':
      return {
        label: 'GOLD',
        fill: '#ffd633',
        stroke: '#fff3a8',
        textClass: 'ps1-3d-gold',
        color3d: 'gold',
      };
    case 'sapphire':
      return {
        label: 'SAPPHIRE',
        fill: '#38a3ff',
        stroke: '#bde3ff',
        textClass: 'ps1-3d-ice',
        color3d: 'ice',
      };
    default:
      return {
        label: 'NO RELIC',
        fill: '#b58d58',
        stroke: '#e3be86',
        textClass: 'ps1-3d-cream opacity-80',
        color3d: 'cream',
      };
  }
}

const RelicAnkhSvg: React.FC<{ tier: RelicTier | undefined; className?: string }> = ({
  tier,
  className = 'w-6 h-6',
}) => {
  const style = getRelicStyle(tier);
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="7" r="4" fill="none" stroke={style.fill} strokeWidth="2.8" />
      <path d="M12 11 V21 M7 14 H17" stroke={style.fill} strokeWidth="2.8" strokeLinecap="round" />
      {tier && tier !== 'none' && (
        <circle cx="12" cy="7" r="1.4" fill={style.stroke} />
      )}
    </svg>
  );
};

interface ChapterSelectModalProps {
  progress: ProgressMap;
  stormyUnlocked: boolean;
  roadUnlocked: boolean;
  campaignCompleted?: boolean;
  onOpenPostGame?: () => void;
  onSelectStage: (id: StageId) => void;
  onClose: () => void;
}

export const ChapterSelectModal: React.FC<ChapterSelectModalProps> = ({
  progress,
  stormyUnlocked,
  roadUnlocked,
  campaignCompleted = false,
  onOpenPostGame,
  onSelectStage,
  onClose,
}) => {
  const allStages = useMemo(
    () => [
      ...STAGE_LIST.filter((s) => !s.bonus && !s.secret && !s.postgameSide),
      ...(campaignCompleted ? POSTGAME_SIDE_STAGE_IDS.map((id) => STAGES[id]) : []),
      ...(stormyUnlocked ? [STAGES['stormy-ascent']] : []),
      ...(roadUnlocked ? [STAGES['road-to-nowhere']] : []),
    ],
    [campaignCompleted, stormyUnlocked, roadUnlocked],
  );

  const isCompactPort = useCompactViewport();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selectedIndexRef = useRef(0);
  selectedIndexRef.current = selectedIndex;
  const stagesRef = useRef(allStages);
  stagesRef.current = allStages;

  useEffect(() => {
    setSelectedIndex((prev) => Math.min(prev, Math.max(0, allStages.length - 1)));
  }, [allStages.length]);

  const stepNode = (delta: number) => {
    const total = stagesRef.current.length;
    if (total === 0) return;
    setSelectedIndex((prev) => (prev + delta + total) % total);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const list = stagesRef.current;
      const total = list.length;
      if (total === 0) return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + total - 1) % total);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % total);
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        const st = list[selectedIndexRef.current];
        if (st) onSelectStage(st.id);
      } else if (e.code === 'Escape' || e.code === 'Backspace') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onSelectStage, onClose]);

  const activeStage = allStages[selectedIndex] ?? allStages[0];
  const activeStat = activeStage ? progress[activeStage.id] : undefined;
  const statusLabel = activeStage && isTimeTrialStageType(activeStage)
    ? activeStat?.cleared
      ? 'TRIAL OPEN'
      : 'BEAT FOR TRIAL'
    : activeStat?.cleared
      ? 'CLEAR'
      : activeStage?.secret
        ? 'SECRET'
        : activeStage?.kind === 'boss'
          ? 'BOSS'
          : 'OPEN';

  return (
    <div
      role="dialog"
      aria-label="Chapter Select"
      data-testid="chapter-select-3d"
      className="fixed inset-0 z-30 overflow-hidden bg-[#365d80]"
    >
      {/* Full-viewport interactive 3D N. Sanity Island overworld map */}
      <IslandWorldMap
        stages={allStages}
        progress={progress}
        selectedIndex={selectedIndex}
        onSelectIndex={setSelectedIndex}
        onLaunchStage={(idx) => {
          const st = allStages[idx];
          if (st) onSelectStage(st.id);
        }}
      />

      {/* Screen-reader / automated navigation list */}
      <nav aria-label="Chapter Stages" className="sr-only">
        {allStages.map((stage, idx) => (
          <button
            key={stage.id}
            type="button"
            data-stage-id={stage.id}
            aria-current={selectedIndex === idx ? 'true' : undefined}
            onClick={() => onSelectStage(stage.id)}
          >
            Chapter {stage.chapter} {stage.title}
          </button>
        ))}
        <button type="button" onClick={onClose}>
          Back
        </button>
      </nav>

      {/* Clean Hanging Wooden Rope Signboards */}
      {activeStage && (() => {
        const targets = STAGE_RELIC_TARGETS[activeStage.id];
        const earnedRelic = activeStat?.relic ?? 'none';
        const relicMeta = getRelicStyle(earnedRelic);
        const showTimeBoard = isTimeTrialStageType(activeStage);
        return (
          <div className="pointer-events-none fixed top-0 inset-x-0 z-20 flex items-start justify-between gap-2 px-2 sm:px-5 md:px-8 select-none">
            {/* Top-Left Hanging Wooden Rope Signboard */}
            <div className="flex flex-col items-start min-w-0 max-w-[58vw] sm:max-w-[345px]">
              <div className="flex justify-between w-[195px] sm:w-[270px] md:w-[330px] max-w-full px-5 sm:px-7">
                <div className="w-2 sm:w-2.5 h-5 sm:h-10 md:h-12 [@media(max-height:500px)]:h-2.5 bg-[repeating-linear-gradient(135deg,#c99a4b_0px,#c99a4b_5px,#784c1d_5px,#784c1d_10px)] border-x border-[#3d230a] shadow-md" />
                <div className="w-2 sm:w-2.5 h-5 sm:h-10 md:h-12 [@media(max-height:500px)]:h-2.5 bg-[repeating-linear-gradient(135deg,#c99a4b_0px,#c99a4b_5px,#784c1d_5px,#784c1d_10px)] border-x border-[#3d230a] shadow-md" />
              </div>

              <div className="-mt-1.5 sm:-mt-2 w-[210px] sm:w-[295px] md:w-[345px] max-w-full -rotate-1 sm:-rotate-2 bg-gradient-to-b from-[#8f4c1c] via-[#753911] to-[#59290a] border-[3px] border-[#2e1405] rounded-sm px-3 py-2.5 sm:px-5 sm:py-3.5 [@media(max-height:500px)]:py-1.5 shadow-[0_6px_0_rgba(20,8,2,0.72)] relative">
                <div className="relative flex flex-col items-center text-center gap-1">
                  <Ps1Text3d
                    text={
                      activeStage.secret
                        ? 'SECRET'
                        : activeStage.postgameSide
                          ? 'SIDE COURSE'
                          : `CH ${activeStage.chapter} · ${activeStage.kind === 'boss' ? 'BOSS' : 'LEVEL'}`
                    }
                    color="cream"
                    size="xs"
                    arched={false}
                  />
                  <h2 className="max-w-full flex justify-center leading-none">
                    <Ps1Text3d
                      text={activeStage.title.toUpperCase()}
                      color="gold"
                      size="md"
                    />
                  </h2>

                  <div className="mt-1 sm:mt-1.5 flex items-center justify-center flex-wrap gap-3 sm:gap-4">
                    <div className="flex items-center gap-1.5">
                      <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6 drop-shadow-[0_2px_0_#1e0b02]" aria-hidden="true">
                        <polygon
                          points="12,2 21,9 12,22 3,9"
                          fill={activeStat?.gemEarned ? '#6cf7ff' : '#3a2212'}
                          stroke={activeStat?.gemEarned ? '#e8ffff' : '#63412a'}
                          strokeWidth="2"
                        />
                        <polygon
                          points="12,2 16,9 12,22 8,9"
                          fill={activeStat?.gemEarned ? '#bafbff' : '#4a2c18'}
                          opacity="0.7"
                        />
                      </svg>
                      <span className={activeStat?.gemEarned ? '' : 'opacity-65'}>
                        <Ps1Text3d
                          text="GEM"
                          color={activeStat?.gemEarned ? 'ice' : 'cream'}
                          size="xs"
                          arched={false}
                        />
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <RelicAnkhSvg
                        tier={earnedRelic}
                        className="w-4 h-4 sm:w-6 sm:h-6 drop-shadow-[0_2px_0_#1e0b02]"
                      />
                      <span className={activeStat?.cleared ? '' : 'opacity-85'}>
                        <Ps1Text3d
                          text={statusLabel}
                          color={activeStat?.cleared ? 'green' : 'cream'}
                          size="xs"
                          arched={false}
                        />
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Top-Right Clean Wooden Best Time & Relic Board */}
            <div
              data-testid="chapter-time-board"
              className="flex flex-col items-center shrink-0"
            >
              <div className="w-2 sm:w-2.5 h-5 sm:h-10 md:h-12 [@media(max-height:500px)]:h-2.5 bg-[repeating-linear-gradient(135deg,#c99a4b_0px,#c99a4b_5px,#784c1d_5px,#784c1d_10px)] border-x border-[#3d230a] shadow-md" />
              <div className="-mt-1.5 sm:-mt-2 w-[154px] sm:w-[208px] md:w-[228px] rotate-1 bg-gradient-to-b from-[#8f4c1c] via-[#753911] to-[#59290a] border-[3px] border-[#2e1405] rounded-sm px-2.5 py-2 sm:px-3.5 sm:py-3 [@media(max-height:500px)]:py-1.5 shadow-[0_6px_0_rgba(20,8,2,0.72)] relative flex flex-col items-center text-center gap-1">
                <Ps1Text3d text="BEST TIME" color="cream" size="xs" arched={false} />
                <Ps1Text3d
                  text={formatBestTime(activeStat?.bestTime)}
                  color="gold"
                  mode="digits"
                  size="sm"
                />
                {showTimeBoard && (
                  <>
                    <div className={earnedRelic === 'none' ? 'opacity-80' : ''}>
                      <Ps1Text3d
                        text={relicMeta.label}
                        color={relicMeta.color3d}
                        size="xs"
                        arched={false}
                      />
                    </div>
                    <div className="mt-1 w-full space-y-1.5 leading-none">
                      <div className="flex items-center justify-between gap-2">
                        <Ps1Text3d text="PLAT" color="ice" size="xs" arched={false} />
                        <Ps1Text3d
                          text={formatRelicClock(targets.platinum)}
                          color="ice"
                          mode="digits"
                          size="xs"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <Ps1Text3d text="GOLD" color="gold" size="xs" arched={false} />
                        <Ps1Text3d
                          text={formatRelicClock(targets.gold)}
                          color="gold"
                          mode="digits"
                          size="xs"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <Ps1Text3d text="SAPPH" color="cream" size="xs" arched={false} />
                        <Ps1Text3d
                          text={formatRelicClock(targets.sapphire)}
                          color="cream"
                          mode="digits"
                          size="xs"
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Left / Right clickable arrows to circle N. Sanity Island */}
      <button
        type="button"
        aria-label="Previous Level"
        onClick={(e) => {
          e.currentTarget.blur();
          stepNode(-1);
        }}
        className="ps1-btn ps1-btn-wood fixed left-2.5 sm:left-6 top-[58%] sm:top-1/2 -translate-y-1/2 z-20 w-10 h-11 sm:w-13 sm:h-14 rounded-xl text-[#ffd447] text-xl sm:text-2xl font-black flex items-center justify-center cursor-pointer active:translate-y-[calc(-50%+3px)]"
      >
        ◀
      </button>
      <button
        type="button"
        aria-label="Next Level"
        onClick={(e) => {
          e.currentTarget.blur();
          stepNode(1);
        }}
        className="ps1-btn ps1-btn-wood fixed right-2.5 sm:right-6 top-[58%] sm:top-1/2 -translate-y-1/2 z-20 w-10 h-11 sm:w-13 sm:h-14 rounded-xl text-[#ffd447] text-xl sm:text-2xl font-black flex items-center justify-center cursor-pointer active:translate-y-[calc(-50%+3px)]"
      >
        ▶
      </button>

      {/* Bottom Action Row (Clean Play & Back without Gamepad Controls Hint) */}
      <div
        style={{ paddingBottom: 'max(0.85rem, env(safe-area-inset-bottom))' }}
        className="fixed bottom-0 inset-x-0 z-20 flex items-center justify-center gap-3 sm:gap-4 px-4 select-none pointer-events-auto"
      >
        <Ps1TactileButton
          tone="emerald"
          icon={<PlayTriangleSvg className="w-5 h-5 text-[#d8ffcf]" />}
          onClick={(e) => {
            e.currentTarget.blur();
            if (activeStage) onSelectStage(activeStage.id);
          }}
          className="px-5 sm:px-6 text-sm"
        >
          SELECT · PLAY
        </Ps1TactileButton>

        {campaignCompleted && onOpenPostGame && (
          <Ps1TactileButton
            tone="crate"
            data-testid="chapter-open-postgame"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenPostGame();
            }}
            className="px-4 sm:px-5 text-sm"
          >
            POST-GAME
          </Ps1TactileButton>
        )}

        <Ps1TactileButton
          tone="wood"
          icon={<BackArrowSvg className="w-4 h-4 text-amber-200" />}
          onClick={(e) => {
            e.currentTarget.blur();
            onClose();
          }}
          className="px-4 sm:px-5 text-sm"
        >
          BACK
        </Ps1TactileButton>
      </div>
    </div>
  );
};

interface OptionsModalProps {
  options: GameOptions;
  onChange: (next: GameOptions) => void;
  onResetSave?: () => void;
  onClose: () => void;
}

type BooleanOptionKey = Exclude<keyof GameOptions, 'touchControls' | 'perfMode'>;

const TOUCH_MODES: readonly TouchControlsMode[] = ['auto', 'on', 'off'];

function cycleTouchMode(cur: TouchControlsMode, dir = 1): TouchControlsMode {
  const idx = TOUCH_MODES.indexOf(cur);
  const safe = idx >= 0 ? idx : 0;
  return TOUCH_MODES[(safe + dir + TOUCH_MODES.length) % TOUCH_MODES.length];
}

function formatPerfModeLabel(mode: PerfMode): string {
  switch (mode) {
    case 'low':
      return 'LOW';
    case 'balanced':
      return 'BAL';
    case 'high':
      return 'HIGH';
    case 'auto':
    default:
      return 'AUTO';
  }
}

function perfModeColor(mode: PerfMode): Ps1Text3dColor {
  switch (mode) {
    case 'low':
      return 'green';
    case 'balanced':
      return 'gold';
    case 'high':
      return 'orange';
    case 'auto':
    default:
      return 'ice';
  }
}

export const OptionsModal: React.FC<OptionsModalProps> = ({
  options,
  onChange,
  onResetSave,
  onClose,
}) => {
  const isCompactPort = useCompactViewport();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [resetState, setResetState] = useState<'idle' | 'confirm' | 'done'>('idle');
  const [glUnavailable, setGlUnavailable] = useState(false);
  const selectedIndexRef = useRef(0);
  selectedIndexRef.current = selectedIndex;
  const resetStateRef = useRef<'idle' | 'confirm' | 'done'>('idle');
  resetStateRef.current = resetState;
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const menuMountRef = useRef<HTMLDivElement | null>(null);

  const toggles: Array<{
    key: BooleanOptionKey;
    label3d: string;
    ariaLabel: string;
  }> = useMemo(
    () => [
      { key: 'ps1Dither', label3d: 'PS1 DITHER', ariaLabel: 'PS1 Ordered Dithering' },
      { key: 'vertexJitter', label3d: 'VERTEX SNAP', ariaLabel: 'PS1 Polygon Vertex Snap' },
      { key: 'crtScanlines', label3d: 'SCANLINES', ariaLabel: 'CRT Scanlines' },
      { key: 'cameraShake', label3d: 'CAM SHAKE', ariaLabel: 'Impact Camera Shake' },
      { key: 'muted', label3d: 'MUTE AUDIO', ariaLabel: 'Mute Retro Audio' },
    ],
    [],
  );

  const touchRowIndex = toggles.length;
  const perfRowIndex = toggles.length + 1;
  const resetRowIndex = toggles.length + 2;
  const backRowIndex = toggles.length + 3;
  const totalRows = toggles.length + 4;

  const triggerResetRow = () => {
    if (resetStateRef.current === 'confirm') {
      onResetSave?.();
      setResetState('done');
    } else if (resetStateRef.current === 'idle') {
      setResetState('confirm');
    }
  };

  useEffect(() => {
    if (selectedIndex !== resetRowIndex && resetState === 'confirm') {
      setResetState('idle');
    }
  }, [selectedIndex, resetRowIndex, resetState]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + totalRows - 1) % totalRows);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % totalRows);
      } else if (
        e.code === 'ArrowLeft' ||
        e.code === 'KeyA' ||
        e.code === 'ArrowRight' ||
        e.code === 'KeyD'
      ) {
        const idx = selectedIndexRef.current;
        const dir = e.code === 'ArrowLeft' || e.code === 'KeyA' ? -1 : 1;
        if (idx === touchRowIndex) {
          e.preventDefault();
          const cur = optionsRef.current;
          onChange({ ...cur, touchControls: cycleTouchMode(cur.touchControls, dir) });
        } else if (idx === perfRowIndex) {
          e.preventDefault();
          const cur = optionsRef.current;
          onChange({ ...cur, perfMode: cyclePerfMode(cur.perfMode, dir) });
        } else if (idx < toggles.length) {
          e.preventDefault();
          const item = toggles[idx];
          const cur = optionsRef.current;
          onChange({ ...cur, [item.key]: !cur[item.key] });
        }
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        const idx = selectedIndexRef.current;
        if (idx === backRowIndex) {
          onClose();
          return;
        }
        if (idx === resetRowIndex) {
          triggerResetRow();
          return;
        }
        if (idx === touchRowIndex) {
          const cur = optionsRef.current;
          onChange({ ...cur, touchControls: cycleTouchMode(cur.touchControls, 1) });
          return;
        }
        if (idx === perfRowIndex) {
          const cur = optionsRef.current;
          onChange({ ...cur, perfMode: cyclePerfMode(cur.perfMode, 1) });
          return;
        }
        const item = toggles[idx];
        if (item) {
          const cur = optionsRef.current;
          onChange({ ...cur, [item.key]: !cur[item.key] });
        }
      } else if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onChange, onClose, onResetSave, toggles, totalRows, touchRowIndex, perfRowIndex, resetRowIndex, backRowIndex]);

  useEffect(() => {
    const container = menuMountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const perfProfile = getActivePerfProfile(optionsRef.current.perfMode);
    const frameIntervalMs = isSoftwareGl ? 45 : perfProfile.uiLogoFrameIntervalMs;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const maybeRenderer = createSafeWebGLRenderer({
      antialias: false,
      alpha: true,
      powerPreference: perfProfile.tier === 'high' ? 'high-performance' : 'default',
    });
    if (!maybeRenderer) {
      setGlUnavailable(true);
      return;
    }
    const renderer = maybeRenderer;
    setGlUnavailable(false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = false;

    const w = Math.max(container.clientWidth, 260);
    const h = Math.max(container.clientHeight, 190);
    const ps1W = 380;
    const ps1H = Math.max(170, Math.round(ps1W * (h / w)));
    renderer.setSize(ps1W, ps1H, false);
    renderer.domElement.className = 'w-full h-full block pointer-events-none';
    renderer.domElement.style.imageRendering = 'pixelated';
    renderer.domElement.style.filter = 'drop-shadow(3px 5px 0 rgba(8, 2, 0, 0.98))';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fovDeg = 32;
    const camZ = 9.55;
    const halfH = camZ * Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5));
    const camera = new THREE.PerspectiveCamera(fovDeg, w / h, 0.1, 35);
    camera.position.set(0, 0, camZ);
    camera.lookAt(0, 0, 0);

    const keyLight = new THREE.DirectionalLight(0xfff1c4, 2.45);
    keyLight.position.set(1.2, 4.2, 5.8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffa43c, 1.35);
    rimLight.position.set(-4.2, -2.5, 4.0);
    scene.add(rimLight);

    const hemiLight = new THREE.HemisphereLight(0xbcd0ff, 0x260c02, 0.78);
    scene.add(hemiLight);

    const menuGroup = new THREE.Group();
    scene.add(menuGroup);

    const disposables: Array<{ dispose: () => void }> = [];
    const rowY = (r: number) => halfH * (1 - (2 * r + 1) / totalRows);

    const trackDisposables = (g: THREE.Group, f: THREE.Material, s: THREE.Material) => {
      disposables.push(f, s);
      g.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.geometry) {
          disposables.push(obj.geometry);
        }
      });
    };

    const makeStatusWord = (
      text: string,
      y: number,
      x: number,
      faceColor: number,
      sideColor: number,
      emissiveColor: number,
    ) => {
      const word = createPs1WordGroup(text, {
        letterScale: 0.32,
        letterDepth: 0.3,
        bevelThickness: 0.044,
        bevelSize: 0.034,
        spacing: 0.88,
        faceColor,
        sideColor,
        emissiveColor,
        emissiveIntensity: 0.36,
        align: 'left',
      });
      word.group.position.set(x, y, 0);
      menuGroup.add(word.group);
      trackDisposables(word.group, word.frontMat, word.sideMat);
      return word;
    };

    const rowItems = [
      ...toggles.map((t, idx) => {
        const y = rowY(idx);
        const label = createPs1WordGroup(t.label3d, {
          letterScale: 0.32,
          letterDepth: 0.3,
          bevelThickness: 0.044,
          bevelSize: 0.034,
          spacing: 0.86,
          spaceWidth: 0.45,
          faceColor: 0xffe414,
          sideColor: 0x4d2801,
          emissiveColor: 0x8f5600,
          emissiveIntensity: 0.28,
          align: 'left',
        });
        label.group.position.set(-2.95, y, 0);
        menuGroup.add(label.group);
        trackDisposables(label.group, label.frontMat, label.sideMat);

        const onWord = makeStatusWord('ON', y, 1.55, 0x52ff4d, 0x0b4c0f, 0x16801d);
        const offWord = makeStatusWord('OFF', y, 1.55, 0xe66824, 0x451605, 0x5c1f06);

        return {
          kind: 'bool' as const,
          key: t.key,
          y,
          label,
          onWord,
          offWord,
          autoWord: null,
          extraWord: null,
        };
      }),
      (() => {
        const y = rowY(toggles.length);
        const label = createPs1WordGroup('TOUCH PAD', {
          letterScale: 0.32,
          letterDepth: 0.3,
          bevelThickness: 0.044,
          bevelSize: 0.034,
          spacing: 0.86,
          spaceWidth: 0.45,
          faceColor: 0xffe414,
          sideColor: 0x4d2801,
          emissiveColor: 0x8f5600,
          emissiveIntensity: 0.28,
          align: 'left',
        });
        label.group.position.set(-2.95, y, 0);
        menuGroup.add(label.group);
        trackDisposables(label.group, label.frontMat, label.sideMat);

        const autoWord = makeStatusWord('AUTO', y, 1.35, 0x62d6ff, 0x0a3852, 0x136a99);
        const onWord = makeStatusWord('ON', y, 1.55, 0x52ff4d, 0x0b4c0f, 0x16801d);
        const offWord = makeStatusWord('OFF', y, 1.55, 0xe66824, 0x451605, 0x5c1f06);

        return {
          kind: 'touch' as const,
          key: null,
          y,
          label,
          onWord,
          offWord,
          autoWord,
          extraWord: null,
        };
      })(),
      (() => {
        const y = rowY(toggles.length + 1);
        const label = createPs1WordGroup('PERF MODE', {
          letterScale: 0.32,
          letterDepth: 0.3,
          bevelThickness: 0.044,
          bevelSize: 0.034,
          spacing: 0.86,
          spaceWidth: 0.45,
          faceColor: 0xffe414,
          sideColor: 0x4d2801,
          emissiveColor: 0x8f5600,
          emissiveIntensity: 0.28,
          align: 'left',
        });
        label.group.position.set(-2.95, y, 0);
        menuGroup.add(label.group);
        trackDisposables(label.group, label.frontMat, label.sideMat);

        const autoWord = makeStatusWord('AUTO', y, 1.35, 0x62d6ff, 0x0a3852, 0x136a99);
        const lowWord = makeStatusWord('LOW', y, 1.42, 0x52ff4d, 0x0b4c0f, 0x16801d);
        const balWord = makeStatusWord('BAL', y, 1.42, 0xffe414, 0x5c3602, 0x9c6000);
        const highWord = makeStatusWord('HIGH', y, 1.35, 0xe66824, 0x451605, 0x5c1f06);

        return {
          kind: 'perf' as const,
          key: null,
          y,
          label,
          onWord: lowWord,
          offWord: highWord,
          autoWord,
          extraWord: balWord,
        };
      })(),
      (() => {
        const y = rowY(toggles.length + 2);
        const label = createPs1WordGroup('RESET SAVE', {
          letterScale: 0.32,
          letterDepth: 0.3,
          bevelThickness: 0.044,
          bevelSize: 0.034,
          spacing: 0.86,
          spaceWidth: 0.45,
          faceColor: 0xff6b4a,
          sideColor: 0x4f1204,
          emissiveColor: 0x801a04,
          emissiveIntensity: 0.28,
          align: 'left',
        });
        label.group.position.set(-2.95, y, 0);
        menuGroup.add(label.group);
        trackDisposables(label.group, label.frontMat, label.sideMat);

        const confirmWord = makeStatusWord('CONFIRM', y, 1.25, 0xff3b30, 0x4f0805, 0x99120b);
        confirmWord.group.visible = false;
        const doneWord = makeStatusWord('CLEARED', y, 1.25, 0x52ff4d, 0x0b4c0f, 0x16801d);
        doneWord.group.visible = false;

        return {
          kind: 'reset' as const,
          key: null,
          y,
          label,
          onWord: confirmWord,
          offWord: doneWord,
          autoWord: null,
          extraWord: null,
        };
      })(),
      (() => {
        const y = rowY(toggles.length + 3);
        const label = createPs1WordGroup('BACK', {
          letterScale: 0.32,
          letterDepth: 0.3,
          bevelThickness: 0.044,
          bevelSize: 0.034,
          spacing: 0.86,
          faceColor: 0xffe414,
          sideColor: 0x4d2801,
          emissiveColor: 0x8f5600,
          emissiveIntensity: 0.28,
          align: 'left',
        });
        label.group.position.set(-2.95, y, 0);
        menuGroup.add(label.group);
        trackDisposables(label.group, label.frontMat, label.sideMat);
        return {
          kind: 'back' as const,
          key: null,
          y,
          label,
          onWord: null,
          offWord: null,
          autoWord: null,
          extraWord: null,
        };
      })(),
    ];

    const pointer = createPs1PointerMesh();
    pointer.mesh.scale.setScalar(0.55);
    menuGroup.add(pointer.mesh);
    disposables.push(pointer.mesh.geometry, pointer.frontMat, pointer.sideMat);

    const fitAspect = () => {
      if (!container) return;
      const cw = Math.max(container.clientWidth, 260);
      const ch = Math.max(container.clientHeight, 180);
      const aspect = cw / ch;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      renderer.setSize(ps1W, Math.max(160, Math.round(ps1W / aspect)), false);
      const visibleHalfW = halfH * aspect;
      const fitScale = Math.min(1, visibleHalfW / 3.95);
      menuGroup.scale.setScalar(fitScale);
    };
    fitAspect();
    window.addEventListener('resize', fitAspect);

    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    const startMs = performance.now();

    const onContextLost = (e: Event) => {
      e.preventDefault();
      disposed = true;
      setGlUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    function applyPose(elapsedSec: number) {
      const activeIdx = selectedIndexRef.current;
      const curOpts = optionsRef.current;

      for (let i = 0; i < rowItems.length; i++) {
        const row = rowItems[i];
        const isActive = i === activeIdx;

        row.label.frontMat.color.setHex(isActive ? 0xfff326 : 0xd69a06);
        row.label.frontMat.emissive.setHex(isActive ? 0xd98e00 : 0x452200);
        row.label.frontMat.emissiveIntensity = isActive ? 0.56 : 0.16;
        row.label.sideMat.color.setHex(isActive ? 0x8a4d04 : 0x4a2702);

        const bob = isActive && !prefersReducedMotion ? Math.sin(elapsedSec * 5.2) * 0.028 : 0;
        const tiltX =
          isActive && !prefersReducedMotion ? -0.06 + Math.sin(elapsedSec * 3.4) * 0.04 : -0.08;
        const scaleVal = isActive ? 1.055 : 0.96;

        row.label.group.position.set(-2.95, row.y + bob, isActive ? 0.2 : 0.0);
        row.label.group.rotation.set(tiltX, -0.05, 0);
        row.label.group.scale.setScalar(scaleVal);

        if (row.kind === 'bool' && row.key && row.onWord && row.offWord) {
          const isOn = curOpts[row.key];
          row.onWord.group.visible = isOn;
          row.offWord.group.visible = !isOn;
          const activeStatus = isOn ? row.onWord : row.offWord;
          activeStatus.group.position.set(1.55, row.y + bob, isActive ? 0.22 : 0.0);
          activeStatus.group.rotation.set(tiltX, -0.05, 0);
          activeStatus.group.scale.setScalar(scaleVal);
          activeStatus.frontMat.emissiveIntensity = isActive ? 0.62 : 0.24;
        } else if (row.kind === 'touch' && row.autoWord && row.onWord && row.offWord) {
          const tc = curOpts.touchControls;
          row.autoWord.group.visible = tc === 'auto';
          row.onWord.group.visible = tc === 'on';
          row.offWord.group.visible = tc === 'off';
          const activeWord = tc === 'on' ? row.onWord : tc === 'off' ? row.offWord : row.autoWord;
          const xPos = tc === 'auto' ? 1.35 : 1.55;
          activeWord.group.position.set(xPos, row.y + bob, isActive ? 0.22 : 0.0);
          activeWord.group.rotation.set(tiltX, -0.05, 0);
          activeWord.group.scale.setScalar(scaleVal);
          activeWord.frontMat.emissiveIntensity = isActive ? 0.62 : 0.24;
        } else if (row.kind === 'perf' && row.autoWord && row.onWord && row.offWord && row.extraWord) {
          const pm = curOpts.perfMode;
          row.autoWord.group.visible = pm === 'auto';
          row.onWord.group.visible = pm === 'low';
          row.extraWord.group.visible = pm === 'balanced';
          row.offWord.group.visible = pm === 'high';
          const activeWord =
            pm === 'low'
              ? row.onWord
              : pm === 'balanced'
                ? row.extraWord
                : pm === 'high'
                  ? row.offWord
                  : row.autoWord;
          const xPos = pm === 'low' || pm === 'balanced' ? 1.42 : 1.35;
          activeWord.group.position.set(xPos, row.y + bob, isActive ? 0.22 : 0.0);
          activeWord.group.rotation.set(tiltX, -0.05, 0);
          activeWord.group.scale.setScalar(scaleVal);
          activeWord.frontMat.emissiveIntensity = isActive ? 0.62 : 0.24;
        } else if (row.kind === 'reset' && row.onWord && row.offWord) {
          const rState = resetStateRef.current;
          row.label.frontMat.color.setHex(isActive ? 0xff9b7a : 0xd95838);
          row.onWord.group.visible = rState === 'confirm';
          row.offWord.group.visible = rState === 'done';
          if (rState === 'confirm') {
            row.onWord.group.position.set(1.25, row.y + bob, isActive ? 0.22 : 0.0);
            row.onWord.group.rotation.set(tiltX, -0.05, 0);
            row.onWord.group.scale.setScalar(scaleVal);
          } else if (rState === 'done') {
            row.offWord.group.position.set(1.25, row.y + bob, isActive ? 0.22 : 0.0);
            row.offWord.group.rotation.set(tiltX, -0.05, 0);
            row.offWord.group.scale.setScalar(scaleVal);
          }
        }
      }

      const activeRow = rowItems[activeIdx] ?? rowItems[0];
      const pointerBobX = prefersReducedMotion ? 0 : Math.sin(elapsedSec * 6.5) * 0.055;
      pointer.mesh.position.set(-3.45 + pointerBobX, activeRow.y, 0.24);
      pointer.mesh.rotation.set(
        prefersReducedMotion ? 0 : Math.sin(elapsedSec * 3.2) * 0.22,
        -0.15,
        0,
      );
    }

    function scheduleNext() {
      if (disposed || prefersReducedMotion || document.hidden) return;
      if (frameIntervalMs > 0) {
        timeoutId = window.setTimeout(() => {
          if (!disposed && !document.hidden) rafId = window.requestAnimationFrame(tick);
        }, frameIntervalMs);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function tick() {
      if (disposed || document.hidden) return;
      const elapsedSec = (performance.now() - startMs) / 1000;
      applyPose(elapsedSec);
      renderer.render(scene, camera);
      scheduleNext();
    }

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (timeoutId) {
          window.clearTimeout(timeoutId);
          timeoutId = 0;
        }
      } else if (!disposed && !prefersReducedMotion) {
        scheduleNext();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    applyPose(0);
    renderer.render(scene, camera);
    scheduleNext();

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', fitAspect);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (timeoutId) window.clearTimeout(timeoutId);
      for (const item of disposables) item.dispose();
      disposeWebGLRenderer(renderer);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [toggles, totalRows]);

  return (
    <div
      role="dialog"
      aria-label="Options"
      data-testid="options-menu-3d"
      style={
        isCompactPort
          ? {
              paddingTop: 'max(0.5rem, env(safe-area-inset-top))',
              paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
            }
          : undefined
      }
      className={
        isCompactPort
          ? 'fixed inset-0 z-30 flex flex-col justify-start [@media(max-height:500px)]:justify-center items-center px-3 sm:px-6 bg-black/62 overflow-hidden'
          : 'fixed inset-0 z-30 flex flex-col justify-between p-6 md:p-10 bg-black/55'
      }
    >
      <div
        className={
          isCompactPort
            ? 'w-full flex flex-col [@media(max-height:500px)]:flex-row items-center [@media(max-height:500px)]:justify-center [@media(max-height:500px)]:gap-5 pt-1 [@media(max-height:500px)]:pt-0'
            : 'w-full flex flex-col items-start md:pl-8 pt-2'
        }
      >
        <PlaqueBanner3d
          title="OPTIONS"
          subtitle="CONFIG '96"
          testId="options-plaque-3d"
          className={
            isCompactPort
              ? 'relative w-[268px] sm:w-[376px] [@media(max-height:500px)]:w-[248px] max-w-[88vw] h-[94px] sm:h-[132px] [@media(max-height:500px)]:h-[94px] select-none shrink-0'
              : 'relative w-[420px] sm:w-[540px] max-w-[92vw] h-[142px] sm:h-[180px] select-none'
          }
        />

        <div
          className={
            isCompactPort
              ? 'relative mt-1 sm:mt-2 [@media(max-height:500px)]:mt-0 w-[348px] sm:w-[480px] [@media(max-height:500px)]:w-[410px] max-w-[94vw] [@media(max-height:500px)]:max-w-[56vw] h-[312px] sm:h-[348px] [@media(max-height:500px)]:h-[296px]'
              : 'relative mt-2 md:mt-3 w-[440px] sm:w-[580px] max-w-[92vw] h-[312px] sm:h-[364px]'
          }
        >
          <div
            ref={menuMountRef}
            aria-hidden="true"
            className={`absolute inset-0 pointer-events-none ${glUnavailable ? 'hidden' : 'block'}`}
          />

          <nav
            aria-label="Options Menu"
            className="relative z-10 grid grid-rows-9 w-full h-full"
          >
            {toggles.map((item, idx) => {
              const val = options[item.key];
              const active = selectedIndex === idx;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="switch"
                  aria-checked={val}
                  data-active={active ? 'true' : undefined}
                  aria-label={`${item.ariaLabel}: ${val ? 'On' : 'Off'}`}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onPointerDown={() => setSelectedIndex(idx)}
                  onFocus={() => setSelectedIndex(idx)}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setSelectedIndex(idx);
                    onChange({ ...options, [item.key]: !val });
                  }}
                  className="w-full h-full flex items-center justify-between text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded px-3"
                >
                  {glUnavailable ? (
                    <>
                      <Ps1Text3d
                        text={item.label3d}
                        color={active ? 'gold' : 'orange'}
                        size="sm"
                        arched={false}
                      />
                      <Ps1Text3d
                        text={val ? 'ON' : 'OFF'}
                        color={val ? 'green' : 'orange'}
                        size="sm"
                        arched={false}
                      />
                    </>
                  ) : (
                    <span className="sr-only">
                      {item.ariaLabel} {val ? 'ON' : 'OFF'}
                    </span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              data-active={selectedIndex === touchRowIndex ? 'true' : undefined}
              aria-label={`Touch Pad Controls: ${options.touchControls.toUpperCase()}`}
              onMouseEnter={() => setSelectedIndex(touchRowIndex)}
              onPointerDown={() => setSelectedIndex(touchRowIndex)}
              onFocus={() => setSelectedIndex(touchRowIndex)}
              onClick={(e) => {
                e.currentTarget.blur();
                setSelectedIndex(touchRowIndex);
                onChange({
                  ...options,
                  touchControls: cycleTouchMode(options.touchControls, 1),
                });
              }}
              className="w-full h-full flex items-center justify-between text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded px-3"
            >
              {glUnavailable ? (
                <>
                  <Ps1Text3d
                    text="TOUCH PAD"
                    color={selectedIndex === touchRowIndex ? 'gold' : 'orange'}
                    size="sm"
                    arched={false}
                  />
                  <Ps1Text3d
                    text={options.touchControls.toUpperCase()}
                    color="ice"
                    size="sm"
                    arched={false}
                  />
                </>
              ) : (
                <span className="sr-only">
                  TOUCH PAD {options.touchControls.toUpperCase()}
                </span>
              )}
            </button>

            <button
              type="button"
              data-testid="options-perf-mode-btn"
              data-active={selectedIndex === perfRowIndex ? 'true' : undefined}
              aria-label={`Performance Mode: ${formatPerfModeLabel(options.perfMode)}`}
              onMouseEnter={() => setSelectedIndex(perfRowIndex)}
              onPointerDown={() => setSelectedIndex(perfRowIndex)}
              onFocus={() => setSelectedIndex(perfRowIndex)}
              onClick={(e) => {
                e.currentTarget.blur();
                setSelectedIndex(perfRowIndex);
                onChange({
                  ...options,
                  perfMode: cyclePerfMode(options.perfMode, 1),
                });
              }}
              className="w-full h-full flex items-center justify-between text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded px-3"
            >
              {glUnavailable ? (
                <>
                  <Ps1Text3d
                    text="PERF MODE"
                    color={selectedIndex === perfRowIndex ? 'gold' : 'orange'}
                    size="sm"
                    arched={false}
                  />
                  <Ps1Text3d
                    text={formatPerfModeLabel(options.perfMode)}
                    color={perfModeColor(options.perfMode)}
                    size="sm"
                    arched={false}
                  />
                </>
              ) : (
                <span className="sr-only">
                  PERF MODE {formatPerfModeLabel(options.perfMode)}
                </span>
              )}
            </button>

            <button
              type="button"
              aria-label={
                resetState === 'confirm'
                  ? 'Confirm Reset Save Data'
                  : resetState === 'done'
                    ? 'Save Data Cleared'
                    : 'Reset Save Data'
              }
              onMouseEnter={() => setSelectedIndex(resetRowIndex)}
              onPointerDown={() => setSelectedIndex(resetRowIndex)}
              onFocus={() => setSelectedIndex(resetRowIndex)}
              onClick={(e) => {
                e.currentTarget.blur();
                setSelectedIndex(resetRowIndex);
                triggerResetRow();
              }}
              className="w-full h-full flex items-center justify-between text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 rounded px-3"
            >
              {glUnavailable ? (
                <>
                  <Ps1Text3d text="RESET SAVE" color="red" size="sm" arched={false} />
                  {resetState !== 'idle' && (
                    <Ps1Text3d
                      text={resetState === 'confirm' ? 'CONFIRM' : 'CLEARED'}
                      color={resetState === 'confirm' ? 'red' : 'green'}
                      size="sm"
                      arched={false}
                    />
                  )}
                </>
              ) : (
                <span className="sr-only">
                  {resetState === 'confirm'
                    ? 'CONFIRM RESET SAVE'
                    : resetState === 'done'
                      ? 'SAVE CLEARED'
                      : 'RESET SAVE'}
                </span>
              )}
            </button>

            <button
              type="button"
              aria-label="Back"
              onMouseEnter={() => setSelectedIndex(backRowIndex)}
              onPointerDown={() => setSelectedIndex(backRowIndex)}
              onFocus={() => setSelectedIndex(backRowIndex)}
              onClick={(e) => {
                e.currentTarget.blur();
                onClose();
              }}
              className="w-full h-full flex items-center text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded px-3"
            >
              {glUnavailable ? (
                <Ps1Text3d
                  text="BACK"
                  color={selectedIndex === backRowIndex ? 'gold' : 'orange'}
                  size="sm"
                  arched={false}
                />
              ) : (
                <span className="sr-only">BACK</span>
              )}
            </button>
          </nav>
        </div>
      </div>

      {!isCompactPort && (
        <div className="w-full flex justify-start md:pl-8 pb-1">
          <Ps1Text3d
            text="ARROWS SELECT · ENTER TOGGLE · ESC BACK"
            color="cream"
            size="xs"
            arched={false}
          />
        </div>
      )}
    </div>
  );
};

interface PauseModalProps {
  stageTitle: string;
  timeTrialActive?: boolean;
  onRetryTimeTrial?: () => void;
  onResume: () => void;
  onRestart: () => void;
  onOpenOptions: () => void;
  onOpenChapters: () => void;
  onTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  stageTitle,
  timeTrialActive = false,
  onRetryTimeTrial,
  onResume,
  onRestart,
  onOpenOptions,
  onOpenChapters,
  onTitle,
}) => {
  const isCompactPort = useCompactViewport();
  const [selectedIndex, setSelectedIndex] = useState(0);

  const items: Ps1MenuItem[] = useMemo(() => {
    const list: Ps1MenuItem[] = [
      { id: 'resume', label3d: 'RESUME', ariaLabel: 'Resume', isStart: true, action: onResume },
    ];
    if (timeTrialActive && onRetryTimeTrial) {
      list.push({
        id: 'retry-trial',
        label3d: 'RETRY TRIAL',
        ariaLabel: 'Retry Time Trial',
        action: onRetryTimeTrial,
      });
    }
    list.push(
      {
        id: 'restart',
        label3d: 'RESTART STAGE',
        ariaLabel: 'Restart Stage',
        action: onRestart,
      },
      { id: 'options', label3d: 'OPTIONS', ariaLabel: 'Options', action: onOpenOptions },
      {
        id: 'chapters',
        label3d: 'CHAPTER SELECT',
        ariaLabel: 'Chapter Select',
        action: onOpenChapters,
      },
      { id: 'title', label3d: 'TITLE SCREEN', ariaLabel: 'Title Screen', action: onTitle },
    );
    return list;
  }, [timeTrialActive, onRetryTimeTrial, onResume, onRestart, onOpenOptions, onOpenChapters, onTitle]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + items.length - 1) % items.length);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % items.length);
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        items[selectedIndex]?.action();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [items, selectedIndex, onResume]);

  const subtitle3d = stageTitle.replace(/·/g, '-').toUpperCase();

  return (
    <div
      role="dialog"
      aria-label="Game Paused"
      data-testid="pause-menu-3d-dialog"
      style={
        isCompactPort
          ? {
              paddingTop: 'max(0.5rem, env(safe-area-inset-top))',
              paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
            }
          : undefined
      }
      className={
        isCompactPort
          ? 'fixed inset-0 z-20 flex flex-col items-center justify-center px-3 sm:px-6 bg-black/65 overflow-hidden'
          : 'fixed inset-0 z-20 flex flex-col items-center justify-between p-5 md:p-8 bg-black/65'
      }
    >
      <div
        className={
          isCompactPort
            ? 'flex-1 flex flex-col [@media(max-height:500px)]:flex-row items-center justify-center [@media(max-height:500px)]:gap-5 w-full'
            : 'flex-1 flex flex-col items-center justify-center w-full'
        }
      >
        <PlaqueBanner3d
          title="PAUSED"
          subtitle={subtitle3d}
          testId="pause-plaque-3d"
          className={
            isCompactPort
              ? 'relative w-[264px] sm:w-[376px] [@media(max-height:500px)]:w-[244px] max-w-[88vw] h-[94px] sm:h-[132px] [@media(max-height:500px)]:h-[92px] select-none shrink-0'
              : 'relative w-[360px] sm:w-[470px] max-w-[92vw] h-[130px] sm:h-[164px] select-none'
          }
        />

        <Ps1MenuList3d
          items={items}
          selectedIndex={selectedIndex}
          onSelectIndex={setSelectedIndex}
          navAriaLabel="Pause Menu"
          testId="pause-menu-3d"
          align="center"
          letterScale={isCompactPort ? 0.32 : 0.37}
          className={
            isCompactPort
              ? 'relative mt-1.5 [@media(max-height:500px)]:mt-0 w-[316px] sm:w-[420px] [@media(max-height:500px)]:w-[310px] max-w-[92vw] [@media(max-height:500px)]:max-w-[52vw] h-[206px] sm:h-[246px] [@media(max-height:500px)]:h-[212px] pointer-events-auto'
              : 'relative mt-2 w-[360px] sm:w-[460px] max-w-[92vw] h-[230px] sm:h-[268px] pointer-events-auto'
          }
        />
      </div>

      {!isCompactPort && (
        <div className="pb-1">
          <Ps1Text3d
            text="ARROWS SELECT · ENTER CONFIRM · ESC RESUME"
            color="cream"
            size="xs"
            arched={false}
          />
        </div>
      )}
    </div>
  );
};

interface OutcomeModalProps {
  hud: HudSnapshot;
  onContinue: (nextId: StageId) => void;
  onOpenPostGame?: () => void;
  onRetry: () => void;
  onTitle: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  hud,
  onContinue,
  onOpenPostGame,
  onRetry,
  onTitle,
}) => {
  const isCompactPort = useCompactViewport();
  const stage = STAGES[hud.stageId];
  const nextId = stage.nextStageId;
  const isFinalCampaignClear = hud.victory && hud.stageId === 'ch5-boss';
  const isPostGameReturnAction = (isFinalCampaignClear || Boolean(stage.postgameSide && !nextId)) && Boolean(onOpenPostGame);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const gameOverItems: Ps1MenuItem[] = useMemo(
    () => [
      { id: 'retry', label3d: 'TRY AGAIN', ariaLabel: 'Try Again', isStart: true, action: onRetry },
      { id: 'title', label3d: 'TITLE SCREEN', ariaLabel: 'Title Screen', action: onTitle },
    ],
    [onRetry, onTitle],
  );

  const primaryVictoryAction = nextId
    ? () => onContinue(nextId)
    : isPostGameReturnAction && onOpenPostGame
      ? onOpenPostGame
      : onRetry;

  const actions = hud.victory
    ? [primaryVictoryAction, onRetry, onTitle]
    : gameOverItems.map((i) => i.action);

  useEffect(() => {
    setSelectedIndex(0);
  }, [hud.victory, hud.stageId]);

  useEffect(() => {
    if (!hud.victory) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'ArrowLeft' || e.code === 'KeyW' || e.code === 'KeyA') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + actions.length - 1) % actions.length);
      } else if (e.code === 'ArrowDown' || e.code === 'ArrowRight' || e.code === 'KeyS' || e.code === 'KeyD') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % actions.length);
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        actions[selectedIndex]?.();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        onTitle();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const btnRing = (idx: number) =>
    selectedIndex === idx ? 'ring-2 ring-amber-300 scale-[1.03]' : '';

  if (hud.victory) {
    const headline =
      hud.stageId === 'ch5-boss'
        ? 'CORTEX DEFEATED!'
        : hud.stageKind === 'boss'
          ? 'BOSS DEFEATED!'
          : hud.gemEarned
            ? 'PERFECT!'
            : 'STAGE CLEAR!';
    const completePct =
      hud.stageKind === 'boss' || hud.cratesTotal <= 0
        ? 100
        : Math.min(100, Math.round((hud.cratesBroken / hud.cratesTotal) * 100));
    const relicMeta = getRelicStyle(hud.relicEarned);

    return (
      <div
        role="dialog"
        aria-label="Stage Clear"
        style={{
          paddingTop: 'max(0.85rem, env(safe-area-inset-top))',
          paddingBottom: 'max(0.85rem, env(safe-area-inset-bottom))',
        }}
        className="fixed inset-0 z-20 flex flex-col justify-between px-4 sm:px-6 md:px-8 pointer-events-none select-none"
      >
        <div className="flex flex-col-reverse sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-3">
          <div className="self-start flex flex-col gap-1.5">
            <Ps1Text3d
              text={`CH ${hud.chapter} · ${hud.stageTitle.toUpperCase()}`}
              color="cream"
              size="sm"
              arched={false}
            />
            <Ps1Text3d
              text={`${hud.timeTrialCompleted ? 'TRIAL ' : 'TIME '}${formatRelicClock(hud.elapsedSeconds)}`}
              color="gold"
              mode="digits"
              size="sm"
            />
          </div>

          <h2 className="leading-none">
            <Ps1Text3d text={headline} color="orange" size="2xl" />
          </h2>
        </div>

        <div className="flex flex-col items-start gap-2.5 sm:gap-3.5 max-w-[380px] pl-1 md:pl-4">
          <Ps1Text3d
            text={`${completePct}% COMPLETE!`}
            color="orange"
            mode="digits"
            size="lg"
          />
          <Ps1Text3d
            text={hud.gemEarned ? '1 GEM' : '0 GEMS'}
            color="gold"
            size="lg"
            arched={false}
          />
          {hud.relicEarned !== 'none' ? (
            <div
              data-testid="victory-relic-badge"
              className="flex items-center gap-2"
            >
              <RelicAnkhSvg tier={hud.relicEarned} className="w-7 h-7 shrink-0 drop-shadow-[0_3px_0_#140802]" />
              <Ps1Text3d
                text={`${relicMeta.label} RELIC`}
                color={relicMeta.color3d}
                size="md"
                arched={false}
              />
            </div>
          ) : (
            isTimeTrialStageType(stage) && !hud.timeTrialCompleted && (
              <Ps1Text3d
                text="TIME TRIAL UNLOCKED!"
                color="green"
                size="sm"
                arched={false}
              />
            )
          )}
          <Ps1Text3d
            text={`CRATES ${hud.cratesBroken}/${hud.cratesTotal}`}
            color="cream"
            mode="digits"
            size="md"
          />
          {hud.hiddenTotal > 0 && (
            <Ps1Text3d
              text={`SECRETS ${hud.hiddenFound}/${hud.hiddenTotal}`}
              color="purple"
              mode="digits"
              size="sm"
            />
          )}
          {isFinalCampaignClear && (
            <div data-testid="postgame-unlocked-banner" className="mt-1">
              <Ps1Text3d
                text="POST-GAME & TURBO UNLOCKED!"
                color="gold"
                size="sm"
                arched={false}
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 pb-1 pointer-events-auto">
          {nextId ? (
            <Ps1TactileButton
              tone="emerald"
              data-start="true"
              icon={<PlayTriangleSvg className="w-5 h-5 text-[#d8ffcf]" />}
              onMouseEnter={() => setSelectedIndex(0)}
              onClick={() => onContinue(nextId)}
              className={`px-5 sm:px-6 text-sm sm:text-base md:text-lg ${btnRing(0)}`}
            >
              CONTINUE · {STAGES[nextId].title.toUpperCase()}
            </Ps1TactileButton>
          ) : isPostGameReturnAction && onOpenPostGame ? (
            <Ps1TactileButton
              tone="emerald"
              data-start="true"
              data-testid="outcome-open-postgame"
              icon={<PlayTriangleSvg className="w-5 h-5 text-[#d8ffcf]" />}
              onMouseEnter={() => setSelectedIndex(0)}
              onClick={onOpenPostGame}
              className={`px-5 sm:px-6 text-sm sm:text-base md:text-lg ${btnRing(0)}`}
            >
              POST-GAME HUB
            </Ps1TactileButton>
          ) : (
            <Ps1TactileButton
              tone="emerald"
              data-start="true"
              icon={<PlayTriangleSvg className="w-5 h-5 text-[#d8ffcf]" />}
              onMouseEnter={() => setSelectedIndex(0)}
              onClick={() => onRetry()}
              className={`px-5 sm:px-6 text-sm sm:text-base md:text-lg ${btnRing(0)}`}
            >
              PLAY AGAIN
            </Ps1TactileButton>
          )}

          <Ps1TactileButton
            tone="crate"
            icon={<RestartLoopSvg className="w-4 h-4 text-[#fff2c2]" />}
            onMouseEnter={() => setSelectedIndex(1)}
            onClick={onRetry}
            className={`px-4 text-xs sm:text-sm ${btnRing(1)}`}
          >
            REPLAY
          </Ps1TactileButton>

          <Ps1TactileButton
            tone="wood"
            icon={<BackArrowSvg className="w-4 h-4 text-amber-200" />}
            onMouseEnter={() => setSelectedIndex(2)}
            onClick={onTitle}
            className={`px-4 text-xs sm:text-sm ${btnRing(2)}`}
          >
            TITLE
          </Ps1TactileButton>
        </div>
      </div>
    );
  }

  if (isCompactPort) {
    return (
      <div
        role="dialog"
        aria-label="Game Over"
        data-testid="gameover-menu-mobile"
        style={{
          paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
          paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        }}
        className="fixed inset-0 z-20 flex flex-col items-center justify-center px-4 sm:px-6 bg-black/74 overflow-y-auto"
      >
        <div className="w-full max-w-md flex flex-col items-center gap-3 my-auto py-2">
          <PlaqueBanner3d
            title="GAME OVER"
            subtitle={`CHAPTER ${hud.chapter} - ${hud.stageTitle.toUpperCase()}`}
            testId="gameover-plaque-3d"
            className="relative w-[320px] sm:w-[410px] max-w-[90vw] h-[112px] sm:h-[144px] select-none shrink-0"
          />

          <div className="flex items-center justify-around w-full py-1">
            <div className="flex flex-col items-center gap-1">
              <Ps1Text3d text="PROGRESS" color="cream" size="xs" arched={false} />
              <Ps1Text3d
                text={`${hud.progressPct}%`}
                color="gold"
                mode="digits"
                size="md"
              />
            </div>

            <div className="flex flex-col items-center gap-1">
              <Ps1Text3d text="CRATES" color="cream" size="xs" arched={false} />
              <Ps1Text3d
                text={`${hud.cratesBroken}/${hud.cratesTotal}`}
                color="orange"
                mode="digits"
                size="md"
              />
            </div>

            <div className="flex flex-col items-center gap-1">
              <Ps1Text3d
                text={hud.hiddenTotal > 0 ? 'SECRETS' : 'FRUITS'}
                color="cream"
                size="xs"
                arched={false}
              />
              <Ps1Text3d
                text={
                  hud.hiddenTotal > 0
                    ? `${hud.hiddenFound}/${hud.hiddenTotal}`
                    : String(hud.fruits)
                }
                color="gold"
                mode="digits"
                size="md"
              />
            </div>
          </div>

          <nav
            aria-label="Game Over Menu"
            className="ps1-plank-panel rounded-2xl w-full p-3 sm:p-4 flex flex-col gap-2.5"
          >
            <Ps1TactileButton
              tone="emerald"
              data-start="true"
              aria-label="Try Again"
              icon={<RestartLoopSvg className="w-6 h-6 text-[#d8ffcf]" />}
              onClick={onRetry}
              className="w-full min-h-[54px] text-lg"
            >
              TRY AGAIN
            </Ps1TactileButton>

            <Ps1TactileButton
              tone="wood"
              aria-label="Title Screen"
              icon={<BackArrowSvg className="w-5 h-5 text-amber-200" />}
              onClick={onTitle}
              className="w-full min-h-[48px] text-sm sm:text-base"
            >
              TITLE SCREEN
            </Ps1TactileButton>
          </nav>
        </div>
      </div>
    );
  }

  return (
    <Ps1GameOverScreen
      fadeInActive={hud.screenFadeOpacity > 0.05}
      onYes={onRetry}
      onNo={onTitle}
    />
  );
};

