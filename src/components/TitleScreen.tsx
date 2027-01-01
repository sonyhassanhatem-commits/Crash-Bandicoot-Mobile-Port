import React, { useEffect, useMemo, useState } from 'react';
import { Ps1MenuList3d, type Ps1MenuItem } from './Ps1MenuList3d';
import { TitleLogo3d } from './TitleLogo3d';
import { Ps1Text3d } from './Ps1Text3d';
import { useCompactViewport } from './useCompactViewport';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  onStart: () => void;
  continueStageTitle?: string | null;
  onContinue?: () => void;
  campaignCompleted?: boolean;
  onOpenPostGame?: () => void;
  onOpenChapters: () => void;
  onOpenMemoryCard: () => void;
  activeSlotSummary?: {
    slotId: number;
    empty: boolean;
    completionPct: number;
    gemsCount: number;
    relicsCount: number;
  };
  onOpenOptions: () => void;
  onWatchIntro: () => void;
  anyModalOpen: boolean;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  continueStageTitle = null,
  onContinue,
  campaignCompleted = false,
  onOpenPostGame,
  onOpenChapters,
  onOpenMemoryCard,
  activeSlotSummary,
  onOpenOptions,
  onWatchIntro,
  anyModalOpen,
}) => {
  const isCompactPort = useCompactViewport();
  const [selectedIndex, setSelectedIndex] = useState(0);

  const items: Ps1MenuItem[] = useMemo(() => {
    const list: Ps1MenuItem[] = [];
    if (campaignCompleted && onOpenPostGame) {
      list.push({
        id: 'postgame',
        label3d: 'POST-GAME',
        ariaLabel: 'Post-Game Hub',
        isStart: true,
        action: onOpenPostGame,
      });
      list.push({
        id: 'new-game',
        label3d: 'NEW GAME',
        ariaLabel: 'New Game',
        isStart: false,
        action: onStart,
      });
    } else if (continueStageTitle && onContinue) {
      list.push({
        id: 'continue',
        label3d: 'CONTINUE',
        ariaLabel: `Continue: ${continueStageTitle}`,
        isStart: true,
        action: onContinue,
      });
      list.push({
        id: 'new-game',
        label3d: 'NEW GAME',
        ariaLabel: 'New Game',
        isStart: false,
        action: onStart,
      });
    } else {
      list.push({
        id: 'start-game',
        label3d: 'START GAME',
        ariaLabel: 'Start Game',
        isStart: true,
        action: onStart,
      });
    }
    list.push(
      {
        id: 'chapters',
        label3d: 'CHAPTER SELECT',
        ariaLabel: 'Chapter Select',
        action: onOpenChapters,
      },
      {
        id: 'options',
        label3d: 'OPTIONS',
        ariaLabel: 'Options',
        action: onOpenOptions,
      },
      {
        id: 'watch-intro',
        label3d: 'WATCH INTRO',
        ariaLabel: 'Watch Intro',
        action: onWatchIntro,
      },
    );
    return list;
  }, [
    campaignCompleted,
    onOpenPostGame,
    continueStageTitle,
    onContinue,
    onStart,
    onOpenChapters,
    onOpenOptions,
    onWatchIntro,
  ]);

  useEffect(() => {
    setSelectedIndex((prev) => Math.min(prev, Math.max(0, items.length - 1)));
  }, [items.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (anyModalOpen) return;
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
  }, [anyModalOpen, items, selectedIndex]);

  const slotLabel = activeSlotSummary
    ? activeSlotSummary.empty
      ? `SLOT ${activeSlotSummary.slotId} · EMPTY`
      : `SLOT ${activeSlotSummary.slotId} · ${activeSlotSummary.completionPct}%`
    : 'SLOT 1';

  if (isCompactPort) {
    const fiveRows = items.length >= 5;
    return (
      <div
        data-testid="title-mobile-port"
        style={{
          paddingTop: 'max(0.35rem, env(safe-area-inset-top))',
          paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
        }}
        className="fixed inset-0 z-10 pointer-events-none flex flex-col items-center [@media(max-height:500px)]:items-start justify-start px-3 sm:px-6 [@media(max-height:500px)]:pl-5 overflow-hidden"
      >
        <div className="flex flex-col items-center">
          <TitleLogo3d className="relative w-[264px] sm:w-[370px] [@media(max-height:500px)]:w-[238px] max-w-[88vw] h-[98px] sm:h-[138px] [@media(max-height:500px)]:h-[88px] select-none shrink-0" />

          <Ps1MenuList3d
            items={items}
            selectedIndex={selectedIndex}
            onSelectIndex={setSelectedIndex}
            navAriaLabel="Main Menu"
            testId="title-menu-3d"
            align="center"
            letterScale={fiveRows ? 0.30 : 0.35}
            className={`relative mt-0.5 [@media(max-height:500px)]:mt-0 w-[300px] sm:w-[395px] [@media(max-height:500px)]:w-[280px] max-w-[90vw] ${
              fiveRows
                ? 'h-[184px] sm:h-[222px] [@media(max-height:500px)]:h-[176px]'
                : 'h-[160px] sm:h-[192px] [@media(max-height:500px)]:h-[154px]'
            } pointer-events-auto`}
          />

          <button
            type="button"
            data-testid="title-memory-card-btn"
            aria-label="Memory Card Manager"
            onClick={onOpenMemoryCard}
            className="pointer-events-auto mt-2 flex flex-col items-center gap-0.5 cursor-pointer transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded px-2 py-0.5"
          >
            <Ps1Text3d text="MEMORY CARD" color="gold" size="sm" arched={false} />
            <Ps1Text3d text={slotLabel} color="cream" size="xs" arched={false} />
          </button>

          <div className="mt-1">
            <PWAInstallButton compact />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-6 md:p-10">
      {/* Top-Right Clean Floating Real-3D Memory Card Trigger */}
      <div className="fixed top-6 right-6 md:top-8 md:right-10 pointer-events-auto">
        <button
          type="button"
          data-testid="title-memory-card-btn"
          aria-label="Memory Card Manager"
          onClick={onOpenMemoryCard}
          className="flex flex-col items-end gap-1 cursor-pointer transition-transform hover:scale-105 active:translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded px-2 py-1"
        >
          <Ps1Text3d text="MEMORY CARD" color="gold" size="md" arched={false} />
          <Ps1Text3d
            text={
              activeSlotSummary && !activeSlotSummary.empty
                ? `${slotLabel} · ${activeSlotSummary.gemsCount}G · ${activeSlotSummary.relicsCount}R`
                : slotLabel
            }
            color="cream"
            size="xs"
            arched={false}
          />
        </button>
      </div>

      {/* Upper-Left/Center 3D Wooden Plank Title Sign + True 3D PS1 Extruded Menu Typography */}
      <div className="w-full flex flex-col items-start md:pl-8 pt-2">
        <TitleLogo3d />

        <Ps1MenuList3d
          items={items}
          selectedIndex={selectedIndex}
          onSelectIndex={setSelectedIndex}
          navAriaLabel="Main Menu"
          testId="title-menu-3d"
          align="left"
          letterScale={items.length >= 5 ? 0.38 : 0.44}
          className={`relative mt-2 md:mt-4 w-[400px] sm:w-[540px] max-w-[92vw] ${
            items.length >= 5 ? 'h-[245px] sm:h-[290px]' : 'h-[210px] sm:h-[256px]'
          } pointer-events-auto`}
        />
      </div>

      {/* Bottom Safe-Margin Real-3D Control Hint + Subtle Install Button */}
      <div className="w-full flex items-center justify-between md:pl-8 pb-1">
        <Ps1Text3d
          text="WASD MOVE · SPACE JUMP · F SPIN · ESC PAUSE"
          color="cream"
          size="sm"
          arched={false}
        />
        <PWAInstallButton />
      </div>
    </div>
  );
};
