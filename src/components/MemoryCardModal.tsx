import React, { useEffect, useState } from 'react';
import { STAGES } from '../game/levels';
import { MEMORY_CARD_SLOTS, computeSlotSummary } from '../game/memoryCard';
import type { MemoryCardSlotId, MemoryCardState } from '../game/types';
import { Ps1Text3d } from './Ps1Text3d';
import { PlaqueBanner3d } from './TitleLogo3d';

interface MemoryCardModalProps {
  memoryCard: MemoryCardState;
  onSelectSlot: (slotId: MemoryCardSlotId) => void;
  onStartNewGame: (slotId: MemoryCardSlotId) => void;
  onCopySlot: (fromSlotId: MemoryCardSlotId, toSlotId: MemoryCardSlotId) => void;
  onDeleteSlot: (slotId: MemoryCardSlotId) => void;
  onClose: () => void;
}

const CrashBadgeIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg
    viewBox="0 0 24 24"
    className={`w-[20px] h-[20px] sm:w-[24px] sm:h-[24px] [@media(max-height:500px)]:w-[17px] [@media(max-height:500px)]:h-[17px] shrink-0 ${
      active ? '' : 'opacity-65 grayscale-[0.55]'
    }`}
    aria-hidden="true"
  >
    <polygon points="3,4 9,7 6,14" fill="#e86212" stroke="#290e02" strokeWidth="1.4" />
    <polygon points="21,4 15,7 18,14" fill="#e86212" stroke="#290e02" strokeWidth="1.4" />
    <polygon points="9,2 12,5 15,2 14,7 10,7" fill="#4f1c05" stroke="#290e02" strokeWidth="1.1" />
    <ellipse cx="12" cy="12" rx="7" ry="6.2" fill="#ff7c1f" stroke="#290e02" strokeWidth="1.5" />
    <ellipse cx="12" cy="15.2" rx="6.2" ry="4" fill="#ffd8a0" stroke="#290e02" strokeWidth="1.2" />
    <ellipse cx="9.2" cy="11.2" rx="2" ry="2.6" fill="#fff" stroke="#290e02" strokeWidth="0.9" />
    <ellipse cx="14.8" cy="11.2" rx="2" ry="2.6" fill="#fff" stroke="#290e02" strokeWidth="0.9" />
    <circle cx="9.7" cy="11.6" r="1.1" fill="#1b8c2f" />
    <circle cx="14.3" cy="11.6" r="1.1" fill="#1b8c2f" />
    <polygon points="10.2,13.8 13.8,13.8 12,15.6" fill="#1a0c04" />
    <path d="M7.8 16.5 Q12 19.6 16.2 16.5" fill="#fff" stroke="#290e02" strokeWidth="1.1" />
  </svg>
);

const GemBadgeIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg
    viewBox="0 0 24 24"
    className={`w-[20px] h-[20px] sm:w-[24px] sm:h-[24px] [@media(max-height:500px)]:w-[17px] [@media(max-height:500px)]:h-[17px] shrink-0 ${
      active ? '' : 'opacity-65 grayscale-[0.55]'
    }`}
    aria-hidden="true"
  >
    <polygon
      points="6,6 18,6 22,12 12,21 2,12"
      fill="#e3f4ff"
      stroke="#23313d"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <polygon points="6,6 12,12 2,12" fill="#bfe2fa" />
    <polygon points="18,6 22,12 12,12" fill="#89bee6" />
    <polygon points="12,12 22,12 12,21" fill="#5e94bf" />
    <polygon points="6,6 18,6 12,12" fill="#ffffff" />
  </svg>
);

const KeyBadgeIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg
    viewBox="0 0 24 24"
    className={`w-[20px] h-[20px] sm:w-[24px] sm:h-[24px] [@media(max-height:500px)]:w-[17px] [@media(max-height:500px)]:h-[17px] shrink-0 ${
      active ? '' : 'opacity-65 grayscale-[0.55]'
    }`}
    aria-hidden="true"
  >
    <circle cx="7.5" cy="12" r="4.5" fill="#ffd938" stroke="#3d2202" strokeWidth="1.6" />
    <circle cx="7.5" cy="12" r="1.7" fill="#70420a" />
    <rect x="11.5" y="10.4" width="10" height="3.2" fill="#ffd938" stroke="#3d2202" strokeWidth="1.4" />
    <rect x="16" y="13.2" width="2.2" height="3.4" fill="#e6ae12" stroke="#3d2202" strokeWidth="1.2" />
    <rect x="19" y="13.2" width="2.2" height="4.2" fill="#e6ae12" stroke="#3d2202" strokeWidth="1.2" />
  </svg>
);

const RelicBadgeIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg
    viewBox="0 0 24 24"
    className={`w-[20px] h-[20px] sm:w-[24px] sm:h-[24px] [@media(max-height:500px)]:w-[17px] [@media(max-height:500px)]:h-[17px] shrink-0 ${
      active ? '' : 'opacity-65 grayscale-[0.55]'
    }`}
    aria-hidden="true"
  >
    <ellipse cx="12" cy="7.2" rx="3.8" ry="4.5" fill="#63d8ff" stroke="#182a38" strokeWidth="1.6" />
    <ellipse cx="12" cy="7.2" rx="1.6" ry="2.2" fill="#c7f3ff" />
    <rect x="6.2" y="10.6" width="11.6" height="3.2" rx="1" fill="#f7cf48" stroke="#332004" strokeWidth="1.4" />
    <polygon points="10.1,11.6 13.9,11.6 13.4,21.2 10.6,21.2" fill="#f7cf48" stroke="#332004" strokeWidth="1.4" />
  </svg>
);

export const MemoryCardModal: React.FC<MemoryCardModalProps> = ({
  memoryCard,
  onSelectSlot,
  onStartNewGame,
  onCopySlot,
  onDeleteSlot,
  onClose,
}) => {
  const [copySource, setCopySource] = useState<MemoryCardSlotId | null>(null);
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<MemoryCardSlotId | null>(null);
  const [confirmOverwriteSlot, setConfirmOverwriteSlot] = useState<MemoryCardSlotId | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        if (copySource || confirmDeleteSlot || confirmOverwriteSlot) {
          setCopySource(null);
          setConfirmDeleteSlot(null);
          setConfirmOverwriteSlot(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [copySource, confirmDeleteSlot, confirmOverwriteSlot, onClose]);

  return (
    <div
      role="dialog"
      aria-label="Save and Load Menu"
      data-testid="memory-card-modal"
      style={{
        paddingTop: 'max(0.25rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.45rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.45rem, env(safe-area-inset-right))',
      }}
      className="ps1-save-wall fixed inset-0 z-30 flex flex-col items-center justify-between overflow-hidden select-none"
    >
      {/* Subtle carved wood ring motif in the center of the plank wall */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-16"
      >
        <div className="w-[460px] h-[460px] rounded-full border-[18px] border-[#8b4c1d] flex items-center justify-center">
          <div className="w-[300px] h-[300px] rounded-full border-[12px] border-[#8b4c1d]" />
        </div>
      </div>

      {/* Top Hanging Real-3D Wooden Plaque Header + Compact Back Button */}
      <header className="relative z-10 w-full max-w-5xl flex items-center justify-center shrink-0">
        <div className="relative flex items-center justify-center">
          {/* Braided hanging ropes tucked cleanly into the sign board */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 w-[58%] flex justify-between"
          >
            <span className="ps1-save-rope w-[7px] sm:w-[11px] h-7 sm:h-10 rounded-b-sm" />
            <span className="ps1-save-rope w-[7px] sm:w-[11px] h-7 sm:h-10 rounded-b-sm" />
          </div>

          <PlaqueBanner3d
            title="SAVE / LOAD"
            subtitle=""
            testId="save-load-plaque-3d"
            className="relative w-[240px] sm:w-[375px] md:w-[445px] [@media(max-height:500px)]:w-[228px] h-[68px] sm:h-[104px] md:h-[126px] [@media(max-height:500px)]:h-[60px] shrink-0"
          />
        </div>

        <div className="absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
          {copySource && (
            <button
              type="button"
              onClick={() => setCopySource(null)}
              className="ps1-btn ps1-btn-wood px-2.5 sm:px-3.5 py-1.5 rounded cursor-pointer flex items-center justify-center"
            >
              <Ps1Text3d
                text="CANCEL"
                color="cream"
                arched={false}
                heightClassName="h-[13px] sm:h-[16px]"
              />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Memory Card"
            className="ps1-btn ps1-btn-crate px-3 sm:px-4.5 py-1.5 rounded cursor-pointer flex items-center justify-center"
          >
            <Ps1Text3d
              text="BACK"
              color="cream"
              arched={false}
              heightClassName="h-[14px] sm:h-[18px] [@media(max-height:500px)]:h-[13px]"
            />
          </button>
        </div>
      </header>

      {copySource && (
        <div className="relative z-10 -mt-0.5 shrink-0">
          <Ps1Text3d
            text={`PICK SLOT FOR SAVE_${copySource}`}
            color="green"
            arched={false}
            heightClassName="h-[14px] sm:h-[17px]"
          />
        </div>
      )}

      {/* 2x2 Wooden Plaque Grid (Landscape & Desktop) / Tight Stack (Portrait Mobile) */}
      <div className="relative z-10 w-full max-w-5xl flex-1 min-h-0 flex items-center justify-center py-1 sm:py-2 [@media(max-height:500px)]:py-0.5">
        <div className="w-full h-full max-h-[530px] [@media(max-height:500px)]:max-h-full grid grid-cols-1 sm:grid-cols-2 [@media(max-height:500px)]:grid-cols-2 gap-2.5 sm:gap-4 [@media(max-height:500px)]:gap-2 px-1 sm:px-3">
          {MEMORY_CARD_SLOTS.map((slotId) => {
            const slot = memoryCard.slots[slotId];
            const summary = computeSlotSummary(slot);
            const isActive = memoryCard.activeSlotId === slotId;
            const stageMeta = summary.continueStageId ? STAGES[summary.continueStageId] : null;
            const isCopyTarget = copySource !== null && copySource !== slotId;
            const isDeleting = confirmDeleteSlot === slotId;
            const isOverwriting = confirmOverwriteSlot === slotId;
            const keysUnlocked = (slot.stormyUnlocked ? 1 : 0) + (slot.roadUnlocked ? 1 : 0);

            return (
              <div
                key={slotId}
                data-testid={`memory-slot-${slotId}`}
                className={`ps1-save-frame ${
                  isActive ? 'ps1-save-frame-active' : ''
                } rounded-sm flex flex-col min-h-0 overflow-hidden`}
              >
                {/* Light-Oak Top Header Plank */}
                <div className="ps1-save-header relative flex items-center justify-center px-2 py-1 [@media(max-height:500px)]:py-0.5 shrink-0">
                  <Ps1Text3d
                    text={`SAVE_${slotId}`}
                    color={isActive ? 'gold' : 'white'}
                    arched={false}
                    heightClassName="h-[19px] sm:h-[25px] md:h-[28px] [@media(max-height:500px)]:h-[18px]"
                  />
                  {isActive && (
                    <span
                      data-testid={`memory-slot-${slotId}-active`}
                      className="absolute right-2 top-1/2 -translate-y-1/2"
                    >
                      <Ps1Text3d
                        text="IN USE"
                        color="green"
                        arched={false}
                        heightClassName="h-[12px] sm:h-[14px] [@media(max-height:500px)]:h-[10px]"
                      />
                    </span>
                  )}
                </div>

                {/* Recessed Mahogany Inner Tray + 4-Slat Right Icon Column */}
                <div className="flex-1 min-h-0 flex border-t-[1px] border-[#261004]">
                  <div className="ps1-save-tray flex-1 min-w-0 flex flex-col items-center justify-between px-2 py-1.5 sm:px-3 sm:py-2 [@media(max-height:500px)]:py-1 gap-1.5">
                    {isCopyTarget ? (
                      <div className="flex-1 flex flex-col items-center justify-center gap-2 w-full">
                        <Ps1Text3d
                          text={`PASTE SAVE_${copySource}?`}
                          color="green"
                          arched={false}
                          heightClassName="h-[18px] sm:h-[22px] [@media(max-height:500px)]:h-[15px]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (copySource) {
                              onCopySlot(copySource, slotId);
                              setCopySource(null);
                            }
                          }}
                          aria-label={`Paste Slot ${copySource} into Slot ${slotId}`}
                          className="ps1-btn ps1-btn-emerald px-5 py-1.5 rounded cursor-pointer flex items-center justify-center"
                        >
                          <Ps1Text3d
                            text="PASTE"
                            color="cream"
                            arched={false}
                            heightClassName="h-[14px] sm:h-[16px]"
                          />
                        </button>
                      </div>
                    ) : isDeleting ? (
                      <div className="flex-1 flex flex-col items-center justify-center gap-2 w-full">
                        <Ps1Text3d
                          text={`ERASE SAVE_${slotId}?`}
                          color="red"
                          arched={false}
                          heightClassName="h-[18px] sm:h-[22px] [@media(max-height:500px)]:h-[15px]"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteSlot(slotId);
                              setConfirmDeleteSlot(null);
                            }}
                            aria-label={`Confirm Delete Slot ${slotId}`}
                            className="ps1-btn ps1-btn-danger px-4 py-1.5 rounded cursor-pointer flex items-center justify-center"
                          >
                            <Ps1Text3d
                              text="ERASE"
                              color="cream"
                              arched={false}
                              heightClassName="h-[14px] sm:h-[16px]"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSlot(null)}
                            className="ps1-btn ps1-btn-wood px-4 py-1.5 rounded cursor-pointer flex items-center justify-center"
                          >
                            <Ps1Text3d
                              text="NO"
                              color="cream"
                              arched={false}
                              heightClassName="h-[14px] sm:h-[16px]"
                            />
                          </button>
                        </div>
                      </div>
                    ) : isOverwriting ? (
                      <div className="flex-1 flex flex-col items-center justify-center gap-2 w-full">
                        <Ps1Text3d
                          text="OVERWRITE?"
                          color="gold"
                          arched={false}
                          heightClassName="h-[18px] sm:h-[22px] [@media(max-height:500px)]:h-[15px]"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onStartNewGame(slotId);
                              setConfirmOverwriteSlot(null);
                            }}
                            aria-label={`Confirm Overwrite Slot ${slotId}`}
                            className="ps1-btn ps1-btn-crate px-4 py-1.5 rounded cursor-pointer flex items-center justify-center"
                          >
                            <Ps1Text3d
                              text="YES"
                              color="cream"
                              arched={false}
                              heightClassName="h-[14px] sm:h-[16px]"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmOverwriteSlot(null)}
                            className="ps1-btn ps1-btn-wood px-4 py-1.5 rounded cursor-pointer flex items-center justify-center"
                          >
                            <Ps1Text3d
                              text="NO"
                              color="cream"
                              arched={false}
                              heightClassName="h-[14px] sm:h-[16px]"
                            />
                          </button>
                        </div>
                      </div>
                    ) : summary.empty ? (
                      <button
                        type="button"
                        onClick={() => onStartNewGame(slotId)}
                        aria-label={`Start New Game in Slot ${slotId}`}
                        className="flex-1 w-full flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-transform hover:scale-[1.03] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 rounded"
                      >
                        <Ps1Text3d
                          text="EMPTY"
                          color="orange"
                          arched={false}
                          heightClassName="h-[30px] sm:h-[40px] md:h-[48px] [@media(max-height:500px)]:h-[24px]"
                        />
                        <span className="ps1-btn ps1-btn-emerald px-4 py-1 sm:px-5 sm:py-1.5 rounded flex items-center justify-center">
                          <Ps1Text3d
                            text="NEW GAME"
                            color="cream"
                            arched={false}
                            heightClassName="h-[13px] sm:h-[16px] [@media(max-height:500px)]:h-[11px]"
                          />
                        </span>
                      </button>
                    ) : (
                      <>
                        <div className="flex-1 w-full flex flex-col items-center justify-center gap-1 min-h-0">
                          <Ps1Text3d
                            text={`${summary.completionPct}%`}
                            color="orange"
                            mode="digits"
                            heightClassName="h-[28px] sm:h-[38px] md:h-[44px] [@media(max-height:500px)]:h-[24px]"
                          />
                          <Ps1Text3d
                            text={
                              summary.campaignCompleted
                                ? 'POST-GAME'
                                : stageMeta
                                  ? `CH ${stageMeta.chapter} · ${stageMeta.title}`
                                  : 'IN PROGRESS'
                            }
                            color="cream"
                            arched={false}
                            heightClassName="h-[12px] sm:h-[15px] [@media(max-height:500px)]:h-[11px]"
                          />
                        </div>

                        <div className="w-full grid grid-cols-4 gap-1 sm:gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onSelectSlot(slotId)}
                            aria-label={`Load Slot ${slotId}`}
                            className={`ps1-btn py-1 sm:py-1.5 [@media(max-height:500px)]:py-0.5 rounded cursor-pointer flex items-center justify-center ${
                              isActive ? 'ps1-btn-emerald' : 'ps1-btn-crate'
                            }`}
                          >
                            <Ps1Text3d
                              text={isActive ? 'PLAY' : 'LOAD'}
                              color="cream"
                              arched={false}
                              heightClassName="h-[12px] sm:h-[15px] [@media(max-height:500px)]:h-[10px]"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmOverwriteSlot(slotId)}
                            aria-label={`New Game Overwrite Slot ${slotId}`}
                            className="ps1-btn ps1-btn-wood py-1 sm:py-1.5 [@media(max-height:500px)]:py-0.5 rounded cursor-pointer flex items-center justify-center"
                          >
                            <Ps1Text3d
                              text="NEW"
                              color="gold"
                              arched={false}
                              heightClassName="h-[12px] sm:h-[15px] [@media(max-height:500px)]:h-[10px]"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteSlot(null);
                              setConfirmOverwriteSlot(null);
                              setCopySource(slotId);
                            }}
                            aria-label={`Copy Slot ${slotId}`}
                            className="ps1-btn ps1-btn-wood py-1 sm:py-1.5 [@media(max-height:500px)]:py-0.5 rounded cursor-pointer flex items-center justify-center"
                          >
                            <Ps1Text3d
                              text="COPY"
                              color="ice"
                              arched={false}
                              heightClassName="h-[12px] sm:h-[15px] [@media(max-height:500px)]:h-[10px]"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCopySource(null);
                              setConfirmOverwriteSlot(null);
                              setConfirmDeleteSlot(slotId);
                            }}
                            aria-label={`Delete Slot ${slotId}`}
                            className="ps1-btn ps1-btn-danger py-1 sm:py-1.5 [@media(max-height:500px)]:py-0.5 rounded cursor-pointer flex items-center justify-center"
                          >
                            <Ps1Text3d
                              text="DEL"
                              color="cream"
                              arched={false}
                              heightClassName="h-[12px] sm:h-[15px] [@media(max-height:500px)]:h-[10px]"
                            />
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Right 4-Slat Stacked Wooden Badge Rail (Crash / Gem / Key / Relic) */}
                  <div className="w-[62px] sm:w-[78px] md:w-[88px] [@media(max-height:500px)]:w-[58px] shrink-0 grid grid-rows-4">
                    <div className="ps1-save-slat-a flex items-center justify-center gap-1 px-1">
                      <CrashBadgeIcon active={!summary.empty} />
                      {!summary.empty && (
                        <Ps1Text3d
                          text={String(summary.clearedCount)}
                          color="white"
                          mode="digits"
                          heightClassName="h-[13px] sm:h-[16px] [@media(max-height:500px)]:h-[12px]"
                        />
                      )}
                    </div>
                    <div className="ps1-save-slat-b flex items-center justify-center gap-1 px-1">
                      <GemBadgeIcon active={summary.gemsCount > 0} />
                      {!summary.empty && (
                        <Ps1Text3d
                          text={String(summary.gemsCount)}
                          color="white"
                          mode="digits"
                          heightClassName="h-[13px] sm:h-[16px] [@media(max-height:500px)]:h-[12px]"
                        />
                      )}
                    </div>
                    <div className="ps1-save-slat-a flex items-center justify-center gap-1 px-1">
                      <KeyBadgeIcon active={keysUnlocked > 0} />
                      {!summary.empty && (
                        <Ps1Text3d
                          text={String(keysUnlocked)}
                          color="gold"
                          mode="digits"
                          heightClassName="h-[13px] sm:h-[16px] [@media(max-height:500px)]:h-[12px]"
                        />
                      )}
                    </div>
                    <div className="ps1-save-slat-b flex items-center justify-center gap-1 px-1 border-b-0">
                      <RelicBadgeIcon active={summary.relicsCount > 0} />
                      {!summary.empty && (
                        <Ps1Text3d
                          text={String(summary.relicsCount)}
                          color="gold"
                          mode="digits"
                          heightClassName="h-[13px] sm:h-[16px] [@media(max-height:500px)]:h-[12px]"
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* 4th Plaque: Authentic Disabled Auto-Save SAVE_0 */}
          <div
            aria-disabled="true"
            className="ps1-save-frame-disabled rounded-sm flex flex-col min-h-0 overflow-hidden opacity-90 max-h-[124px] sm:max-h-none"
          >
            <div className="ps1-save-header-disabled flex items-center justify-center px-2 py-1 [@media(max-height:500px)]:py-0.5 shrink-0">
              <Ps1Text3d
                text="SAVE_0"
                color="cream"
                arched={false}
                heightClassName="h-[18px] sm:h-[25px] md:h-[28px] [@media(max-height:500px)]:h-[18px]"
              />
            </div>

            <div className="flex-1 min-h-0 flex relative">
              <div className="ps1-save-tray-disabled flex-1 min-w-0 flex flex-col items-center justify-center gap-1.5 px-2 py-1">
                <div className="opacity-70">
                  <Ps1Text3d
                    text="EMPTY"
                    color="orange"
                    arched={false}
                    heightClassName="h-[24px] sm:h-[38px] md:h-[46px] [@media(max-height:500px)]:h-[24px]"
                  />
                </div>
                <div className="ps1-save-nailed-tag px-2.5 py-1 rounded-[2px] flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#3a2410] shrink-0" aria-hidden="true" />
                  <Ps1Text3d
                    text="AUTO SAVE OFF"
                    color="gold"
                    arched={false}
                    heightClassName="h-[11px] sm:h-[14px] [@media(max-height:500px)]:h-[10px]"
                  />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#3a2410] shrink-0" aria-hidden="true" />
                </div>
              </div>

              <div className="w-[62px] sm:w-[78px] md:w-[88px] [@media(max-height:500px)]:w-[58px] shrink-0 grid grid-rows-4">
                <div className="ps1-save-slat-disabled flex items-center justify-center">
                  <CrashBadgeIcon active={false} />
                </div>
                <div className="ps1-save-slat-disabled flex items-center justify-center">
                  <GemBadgeIcon active={false} />
                </div>
                <div className="ps1-save-slat-disabled flex items-center justify-center">
                  <KeyBadgeIcon active={false} />
                </div>
                <div className="ps1-save-slat-disabled flex items-center justify-center border-b-0">
                  <RelicBadgeIcon active={false} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
