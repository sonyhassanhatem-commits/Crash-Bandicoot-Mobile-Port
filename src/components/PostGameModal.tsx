import React, { useEffect, useMemo, useState } from 'react';
import { STAGES } from '../game/levels';
import {
  BONUS_STAGE_IDS,
  MAIN_BOSS_STAGE_IDS,
  POSTGAME_SIDE_STAGE_IDS,
  SECRET_STAGE_IDS,
  computePostGameMastery,
  formatRelicClock,
} from '../game/rules';
import type { ProgressMap, StageId } from '../game/types';
import { Ps1MenuList3d, type Ps1MenuItem } from './Ps1MenuList3d';
import { PlaqueBanner3d } from './TitleLogo3d';
import { Ps1Text3d } from './Ps1Text3d';
import { useCompactViewport } from './useCompactViewport';

interface PostGameModalProps {
  progress: ProgressMap;
  stormyUnlocked: boolean;
  roadUnlocked: boolean;
  turboMode: boolean;
  onToggleTurbo: () => void;
  onLaunchStage: (id: StageId) => void;
  onOpenChapters?: () => void;
  onClose: () => void;
}

type PostGamePage = 'main' | 'side-levels' | 'bosses' | 'bonus' | 'secrets';

const BOSS_3D_LABELS: Partial<Record<StageId, string>> = {
  'ch1-boss': 'PAPU PAPU',
  'ch2-boss': 'RIPPER ROO',
  'ch3-boss': 'KOALA KONG',
  'ch4-boss': 'DR. N. BRIO',
  'toxic-boss': 'PINSTRIPE',
  'ch5-boss': 'NEO CORTEX',
};

const SIDE_3D_LABELS: Partial<Record<StageId, string>> = {
  'side-coconut-run': 'FROSTBITE RIDGE',
  'side-slime-lab': 'SKYWAY CITADEL',
  'side-shadow-keep': 'CRYSTAL CAVERN',
};

const BONUS_3D_LABELS: Partial<Record<StageId, string>> = {
  'bonus-tawna': 'TAWNA BONUS',
  'bonus-brio': 'N. BRIO BONUS',
  'bonus-cortex': 'CORTEX BONUS',
};

const BONUS_SUBTITLES_3D: Partial<Record<StageId, string>> = {
  'bonus-tawna': 'TAWNA VAULT - PLAY ANYTIME',
  'bonus-brio': 'BRIO LAB - PLAY ANYTIME',
  'bonus-cortex': 'CORTEX SKY - PLAY ANYTIME',
};

function formatClock3d(sec: number | null | undefined): string {
  return formatRelicClock(sec).replace(/:/g, '.');
}

export const PostGameModal: React.FC<PostGameModalProps> = ({
  progress,
  stormyUnlocked,
  roadUnlocked,
  turboMode,
  onToggleTurbo,
  onLaunchStage,
  onClose,
}) => {
  const isCompactPort = useCompactViewport();
  const [page, setPage] = useState<PostGamePage>('main');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [lockedHint, setLockedHint] = useState(false);

  const mastery = useMemo(
    () => computePostGameMastery(progress, { stormyUnlocked, roadUnlocked }),
    [progress, stormyUnlocked, roadUnlocked],
  );

  const navigatePage = (nextPage: PostGamePage) => {
    setPage(nextPage);
    setSelectedIndex(0);
    setLockedHint(false);
  };

  useEffect(() => {
    setLockedHint(false);
  }, [selectedIndex, page]);

  const items: Ps1MenuItem[] = useMemo(() => {
    if (page === 'side-levels') {
      return [
        ...POSTGAME_SIDE_STAGE_IDS.map((sid, idx) => {
          const st = STAGES[sid];
          return {
            id: sid,
            label3d: SIDE_3D_LABELS[sid] ?? st.title.toUpperCase(),
            ariaLabel: `${st.title} Side Course`,
            isStart: idx === 0,
            action: () => onLaunchStage(sid),
          };
        }),
        {
          id: 'back',
          label3d: 'BACK',
          ariaLabel: 'Back to Post-Game Hub',
          action: () => navigatePage('main'),
        },
      ];
    }

    if (page === 'bosses') {
      return [
        ...MAIN_BOSS_STAGE_IDS.map((bossId, idx) => {
          const st = STAGES[bossId];
          return {
            id: bossId,
            label3d: BOSS_3D_LABELS[bossId] ?? st.title.toUpperCase(),
            ariaLabel: `Chapter ${st.chapter} Boss ${st.title}`,
            isStart: idx === 0,
            action: () => onLaunchStage(bossId),
          };
        }),
        {
          id: 'back',
          label3d: 'BACK',
          ariaLabel: 'Back to Post-Game Hub',
          action: () => navigatePage('main'),
        },
      ];
    }

    if (page === 'bonus') {
      return [
        ...BONUS_STAGE_IDS.map((bonusId, idx) => {
          const st = STAGES[bonusId];
          return {
            id: bonusId,
            label3d: BONUS_3D_LABELS[bonusId] ?? st.title.toUpperCase(),
            ariaLabel: `${st.title} Bonus Round`,
            isStart: idx === 0,
            action: () => onLaunchStage(bonusId),
          };
        }),
        {
          id: 'back',
          label3d: 'BACK',
          ariaLabel: 'Back to Post-Game Hub',
          action: () => navigatePage('main'),
        },
      ];
    }

    if (page === 'secrets') {
      return [
        ...SECRET_STAGE_IDS.map((secretId, idx) => {
          const st = STAGES[secretId];
          const isUnlocked = secretId === 'stormy-ascent' ? stormyUnlocked : roadUnlocked;
          const baseLabel =
            secretId === 'stormy-ascent' ? 'STORMY ASCENT' : 'ROAD NOWHERE';
          const lockedLabel =
            secretId === 'stormy-ascent' ? 'STORMY LOCKED' : 'ROAD LOCKED';
          return {
            id: secretId,
            label3d: isUnlocked ? baseLabel : lockedLabel,
            ariaLabel: isUnlocked
              ? `Play ${st.title}`
              : `${st.title} Locked - Hold Jump Left Left Right Up`,
            isStart: idx === 0 && isUnlocked,
            action: () => {
              if (isUnlocked) {
                onLaunchStage(secretId);
              } else {
                setLockedHint(true);
              }
            },
          };
        }),
        {
          id: 'back',
          label3d: 'BACK',
          ariaLabel: 'Back to Post-Game Hub',
          action: () => navigatePage('main'),
        },
      ];
    }

    return [
      {
        id: 'side-levels',
        label3d: 'SIDE LEVELS',
        ariaLabel: 'Post-Game Side Levels',
        isStart: true,
        action: () => navigatePage('side-levels'),
      },
      {
        id: 'bosses',
        label3d: 'BOSS REMATCH',
        ariaLabel: 'Boss Rematch Arenas',
        action: () => navigatePage('bosses'),
      },
      {
        id: 'bonus',
        label3d: 'BONUS VAULT',
        ariaLabel: 'Bonus Round Vault',
        action: () => navigatePage('bonus'),
      },
      {
        id: 'secrets',
        label3d: 'SECRET ISLANDS',
        ariaLabel: 'Secret Islands',
        action: () => navigatePage('secrets'),
      },
      {
        id: 'turbo',
        label3d: turboMode ? 'TURBO ON' : 'TURBO OFF',
        ariaLabel: `Turbo Bandicoot ${turboMode ? 'On' : 'Off'}`,
        action: onToggleTurbo,
      },
      {
        id: 'back',
        label3d: 'BACK',
        ariaLabel: 'Back to Title Screen',
        action: onClose,
      },
    ];
  }, [page, stormyUnlocked, roadUnlocked, turboMode, onToggleTurbo, onLaunchStage, onClose]);

  useEffect(() => {
    setSelectedIndex((prev) => Math.min(prev, Math.max(0, items.length - 1)));
  }, [items.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        e.stopImmediatePropagation();
        setSelectedIndex((prev) => (prev + items.length - 1) % items.length);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        e.stopImmediatePropagation();
        setSelectedIndex((prev) => (prev + 1) % items.length);
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        e.stopImmediatePropagation();
        items[selectedIndex]?.action();
      } else if (e.code === 'Escape' || e.code === 'Backspace' || e.code === 'KeyP') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (page !== 'main') {
          navigatePage('main');
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [items, selectedIndex, page, onClose]);

  const { plaqueTitle, plaqueSubtitle } = useMemo(() => {
    const activeItem = items[selectedIndex];
    const activeId = activeItem?.id as StageId | undefined;

    if (page === 'side-levels') {
      if (!activeId || activeItem?.id === 'back') {
        return { plaqueTitle: 'SIDE LEVELS', plaqueSubtitle: 'RETURN TO HUB' };
      }
      const stat = progress[activeId];
      if (stat?.cleared) {
        return {
          plaqueTitle: 'SIDE LEVELS',
          plaqueSubtitle: `CLEAR - BEST ${formatClock3d(stat.bestTime)}`,
        };
      }
      const courseNum = POSTGAME_SIDE_STAGE_IDS.indexOf(activeId) + 1;
      const tagline =
        activeId === 'side-coconut-run'
          ? 'ARCTIC GLACIER'
          : activeId === 'side-slime-lab'
            ? 'SUNSET SKYWAY'
            : 'GEODE CUTOUTS';
      return {
        plaqueTitle: 'SIDE LEVELS',
        plaqueSubtitle: `COURSE ${courseNum} - ${tagline}`,
      };
    }

    if (page === 'bosses') {
      if (!activeId || activeItem?.id === 'back') {
        return { plaqueTitle: 'BOSS REMATCH', plaqueSubtitle: 'RETURN TO HUB' };
      }
      const st = STAGES[activeId];
      const stat = progress[activeId];
      return {
        plaqueTitle: 'BOSS REMATCH',
        plaqueSubtitle:
          stat?.bestTime != null
            ? `CH ${st.chapter} - BEST ${formatClock3d(stat.bestTime)}`
            : `CH ${st.chapter} BOSS REMATCH`,
      };
    }

    if (page === 'bonus') {
      if (!activeId || activeItem?.id === 'back') {
        return { plaqueTitle: 'BONUS VAULT', plaqueSubtitle: 'RETURN TO HUB' };
      }
      return {
        plaqueTitle: 'BONUS VAULT',
        plaqueSubtitle: BONUS_SUBTITLES_3D[activeId] ?? 'PLAY ANYTIME',
      };
    }

    if (page === 'secrets') {
      if (!activeId || activeItem?.id === 'back') {
        return { plaqueTitle: 'SECRETS', plaqueSubtitle: 'RETURN TO HUB' };
      }
      const isUnlocked = activeId === 'stormy-ascent' ? stormyUnlocked : roadUnlocked;
      if (!isUnlocked || lockedHint) {
        return {
          plaqueTitle: 'SECRETS',
          plaqueSubtitle: 'HOLD JUMP L L R U',
        };
      }
      const stat = progress[activeId];
      return {
        plaqueTitle: 'SECRETS',
        plaqueSubtitle:
          stat?.bestTime != null
            ? `CLEAR - BEST ${formatClock3d(stat.bestTime)}`
            : 'UNLOCKED COURSE',
      };
    }

    if (activeItem?.id === 'turbo') {
      return {
        plaqueTitle: 'POST-GAME',
        plaqueSubtitle: turboMode ? 'SPEED 1.25X ACTIVE' : 'STANDARD SPEED 1.0X',
      };
    }

    if (activeItem?.id === 'side-levels') {
      return {
        plaqueTitle: 'POST-GAME',
        plaqueSubtitle: `SIDE COURSES ${mastery.sideClearedCount}/${mastery.sideTotalCount}`,
      };
    }

    return {
      plaqueTitle: 'POST-GAME',
      plaqueSubtitle: `CHAMPION ${mastery.completionPct} PCT - SIDE ${mastery.sideClearedCount}/${mastery.sideTotalCount}`,
    };
  }, [page, items, selectedIndex, progress, stormyUnlocked, roadUnlocked, lockedHint, turboMode, mastery]);

  const rowCount = items.length;
  const desktopMenuClass =
    rowCount >= 7
      ? 'relative mt-1 md:mt-2 w-[440px] sm:w-[580px] max-w-[92vw] h-[290px] sm:h-[344px] pointer-events-auto'
      : rowCount >= 6
        ? 'relative mt-1.5 md:mt-3 w-[430px] sm:w-[565px] max-w-[92vw] h-[270px] sm:h-[322px] pointer-events-auto'
        : rowCount <= 3
          ? 'relative mt-2 md:mt-4 w-[400px] sm:w-[540px] max-w-[92vw] h-[176px] sm:h-[214px] pointer-events-auto'
          : 'relative mt-2 md:mt-3 w-[410px] sm:w-[550px] max-w-[92vw] h-[212px] sm:h-[256px] pointer-events-auto';

  const mobileMenuClass =
    rowCount >= 7
      ? 'relative mt-1 [@media(max-height:500px)]:mt-0 w-[332px] sm:w-[440px] [@media(max-height:500px)]:w-[340px] max-w-[93vw] [@media(max-height:500px)]:max-w-[54vw] h-[284px] sm:h-[320px] [@media(max-height:500px)]:h-[256px] pointer-events-auto'
      : rowCount >= 6
        ? 'relative mt-1 [@media(max-height:500px)]:mt-0 w-[332px] sm:w-[440px] [@media(max-height:500px)]:w-[340px] max-w-[93vw] [@media(max-height:500px)]:max-w-[54vw] h-[256px] sm:h-[296px] [@media(max-height:500px)]:h-[244px] pointer-events-auto'
        : rowCount <= 3
          ? 'relative mt-1.5 [@media(max-height:500px)]:mt-0 w-[316px] sm:w-[420px] [@media(max-height:500px)]:w-[310px] max-w-[92vw] [@media(max-height:500px)]:max-w-[52vw] h-[166px] sm:h-[196px] [@media(max-height:500px)]:h-[168px] pointer-events-auto'
          : 'relative mt-1.5 [@media(max-height:500px)]:mt-0 w-[320px] sm:w-[425px] [@media(max-height:500px)]:w-[320px] max-w-[92vw] [@media(max-height:500px)]:max-w-[52vw] h-[202px] sm:h-[238px] [@media(max-height:500px)]:h-[204px] pointer-events-auto';

  const desktopLetterScale = rowCount >= 7 ? 0.28 : rowCount >= 6 ? 0.31 : 0.38;
  const mobileLetterScale = rowCount >= 7 ? 0.26 : rowCount >= 6 ? 0.29 : 0.34;

  return (
    <div
      role="dialog"
      aria-label="Post-Game Hub"
      data-testid="postgame-modal"
      data-page={page}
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
          ? 'fixed inset-0 z-30 flex flex-col justify-start [@media(max-height:500px)]:justify-center items-center px-3 sm:px-6 bg-black/58 overflow-hidden'
          : 'fixed inset-0 z-30 flex flex-col justify-between p-6 md:p-10 bg-black/52'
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
          title={plaqueTitle}
          subtitle={plaqueSubtitle}
          testId="postgame-plaque-3d"
          className={
            isCompactPort
              ? 'relative w-[278px] sm:w-[386px] [@media(max-height:500px)]:w-[248px] max-w-[90vw] h-[98px] sm:h-[136px] [@media(max-height:500px)]:h-[94px] select-none shrink-0'
              : 'relative w-[420px] sm:w-[540px] max-w-[92vw] h-[142px] sm:h-[180px] select-none shrink-0'
          }
        />

        <Ps1MenuList3d
          items={items}
          selectedIndex={selectedIndex}
          onSelectIndex={setSelectedIndex}
          navAriaLabel="Post-Game Menu"
          testId="postgame-menu-3d"
          align={isCompactPort ? 'center' : 'left'}
          letterScale={isCompactPort ? mobileLetterScale : desktopLetterScale}
          className={isCompactPort ? mobileMenuClass : desktopMenuClass}
        />
      </div>

      {!isCompactPort && (
        <div className="w-full flex justify-start md:pl-8 pb-1">
          <Ps1Text3d
            text={`ARROWS SELECT · ENTER CONFIRM · ESC ${page === 'main' ? 'BACK' : 'HUB'}`}
            color="cream"
            size="xs"
            arched={false}
          />
        </div>
      )}
    </div>
  );
};
