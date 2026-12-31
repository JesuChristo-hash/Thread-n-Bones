import React from 'react';
import type { FpsGame } from './fpsGame';

/** Stick and buttons for a touch screen. */
export function TouchControls({ game }: { game: FpsGame }) {
  const {
    ARC_LANCE_MAX_CHARGE, activeShrine, activeTerminal, adsHeldRef, fireMegaWeapon, handleStickTouchEnd,
    handleStickTouchMove, handleStickTouchStart, interactAccent, interactTarget,
    interactWithCurrentTarget, isAds, isMega, isMegaArmed, isPaused, isTouchMode, jumpQueuedRef,
    mapExpanded, megaHudCombat, nachtGameOver, offeringEntity, setIsAds, stickKnob, touchFireHeldRef,
  } = game;

  return (
    <>
      {isTouchMode && !offeringEntity && !activeShrine && !activeTerminal && !mapExpanded && !isPaused && !nachtGameOver && (
        isMega ? (
          <>
            <div
              data-testid="touch-stick"
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={handleStickTouchStart}
              onTouchMove={handleStickTouchMove}
              onTouchEnd={handleStickTouchEnd}
              onTouchCancel={handleStickTouchEnd}
              className="absolute bottom-4 left-4 z-30 w-28 h-28 bg-[#0a0e13]/80 border border-[#334155] flex items-center justify-center touch-none"
            >
              <div className="w-16 h-16 border border-[#1e293b]" />
              <div
                className="absolute w-10 h-10 bg-[#1e293b] border border-[#94a3b8]"
                style={{
                  transform: `translate3d(${stickKnob.x}px, ${stickKnob.y}px, 0)`,
                }}
              />
            </div>

            {isMegaArmed && (() => {
              const fireBorder =
                megaHudCombat.overheated || megaHudCombat.charge <= 2
                  ? '#ef4444'
                  : megaHudCombat.charge <= 4
                    ? '#f59e0b'
                    : '#38bdf8';
              const fireGlow =
                megaHudCombat.overheated || megaHudCombat.charge <= 2
                  ? 'rgba(239, 68, 68, 0.28)'
                  : megaHudCombat.charge <= 4
                    ? 'rgba(245, 158, 11, 0.24)'
                    : 'rgba(56, 189, 248, 0.24)';
              const fireText =
                megaHudCombat.overheated || megaHudCombat.charge <= 2
                  ? 'text-[#ef4444] animate-pulse'
                  : megaHudCombat.charge <= 4
                    ? 'text-[#f59e0b]'
                    : 'text-[#38bdf8]';
              return (
                <button
                  type="button"
                  data-testid="touch-fire-btn"
                  onPointerDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    touchFireHeldRef.current = true;
                    fireMegaWeapon();
                  }}
                  onTouchMove={(e) => e.stopPropagation()}
                  onTouchEnd={(e) => {
                    e.stopPropagation();
                    touchFireHeldRef.current = false;
                  }}
                  onTouchCancel={(e) => {
                    e.stopPropagation();
                    touchFireHeldRef.current = false;
                  }}
                  className={`absolute bottom-4 right-4 z-30 w-20 h-20 bg-[#0a0e13]/88 border-2 font-mono flex flex-col items-center justify-center touch-none select-none active:scale-95 transition-transform ${fireText}`}
                  style={{ borderColor: fireBorder, boxShadow: `0 0 14px ${fireGlow}` }}
                >
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em]">
                    {megaHudCombat.overheated ? 'VENT' : 'FIRE'}
                  </span>
                  <span className="text-[9px] font-bold tracking-[0.12em] text-[#cbd5e1] mt-0.5">
                    {megaHudCombat.overheated ? `${megaHudCombat.overheatTimer.toFixed(1)}S` : `${megaHudCombat.charge}/${megaHudCombat.maxCharge ?? ARC_LANCE_MAX_CHARGE}`}
                  </span>
                </button>
              );
            })()}

            <button
              type="button"
              data-testid="touch-jump-btn"
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => {
                e.stopPropagation();
                jumpQueuedRef.current = true;
              }}
              onTouchMove={(e) => e.stopPropagation()}
              onTouchEnd={(e) => e.stopPropagation()}
              className={`absolute bottom-4 ${isMegaArmed ? 'right-[104px]' : 'right-4'} z-30 w-14 h-14 bg-[#0a0e13]/85 border border-[#475569] font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#cbd5e1] flex items-center justify-center touch-none select-none active:bg-[#1e293b]`}
            >
              JMP
            </button>

            {isMegaArmed && (
              <button
                type="button"
                data-testid="touch-ads-btn"
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => {
                  e.stopPropagation();
                  const next = !adsHeldRef.current;
                  adsHeldRef.current = next;
                  setIsAds(next);
                }}
                onTouchMove={(e) => e.stopPropagation()}
                onTouchEnd={(e) => e.stopPropagation()}
                className={`absolute bottom-[80px] right-[104px] z-30 w-14 h-10 bg-[#0a0e13]/88 border font-mono text-[10px] font-bold uppercase tracking-[0.14em] flex items-center justify-center touch-none select-none transition-colors ${
                  isAds
                    ? 'border-[#38bdf8] text-[#38bdf8] shadow-[0_0_10px_rgba(56,189,248,0.35)]'
                    : 'border-[#475569] text-[#cbd5e1] active:bg-[#1e293b]'
                }`}
              >
                ADS
              </button>
            )}

            {interactTarget && (
              <button
                type="button"
                data-testid="touch-act-btn"
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onClick={interactWithCurrentTarget}
                className={`absolute ${isMegaArmed ? 'bottom-[104px]' : 'bottom-[84px]'} right-4 z-30 px-4 py-2.5 bg-[#0a0e13]/92 border text-[11px] font-mono font-bold uppercase tracking-[0.16em] text-[#cbd5e1] touch-manipulation select-none`}
                style={{ borderColor: interactAccent }}
              >
                ACT
              </button>
            )}
          </>
        ) : (
          <>
            <div
              onTouchStart={handleStickTouchStart}
              onTouchMove={handleStickTouchMove}
              onTouchEnd={handleStickTouchEnd}
              onTouchCancel={handleStickTouchEnd}
              className="absolute bottom-5 left-5 z-30 w-28 h-28 rounded-full bg-[#0b090a]/55 border-2 border-[#786144]/70 backdrop-blur-[1px] flex items-center justify-center touch-none"
            >
              <div className="w-16 h-16 rounded-full border border-[#5e4c36]/45" />
              <div
                className="absolute w-11 h-11 rounded-full bg-[#241c17]/90 border-2 border-[#d4af74]/90 shadow-[0_4px_14px_rgba(0,0,0,0.85)]"
                style={{
                  transform: `translate3d(${stickKnob.x}px, ${stickKnob.y}px, 0)`,
                }}
              />
            </div>

            {interactTarget && (
              <button
                type="button"
                onClick={interactWithCurrentTarget}
                className="absolute bottom-7 right-5 z-30 px-4 py-3 rounded-full bg-[#17110e]/92 border-2 text-[11px] font-['Cinzel',_serif] font-black uppercase tracking-[0.16em] text-[#fef0c7] shadow-[0_6px_22px_rgba(0,0,0,0.92)] touch-manipulation"
                style={{ borderColor: interactAccent }}
              >
                Act
              </button>
            )}
          </>
        )
      )}
    </>
  );
}
