import React from 'react';
import type { FpsGame } from './fpsGame';

/** The sight in the middle of the screen, one shape for each weapon. */
export function Reticle({ game }: { game: FpsGame }) {
  const {
    ARC_LANCE_MAX_CHARGE, ARC_LANCE_OVERHEAT_SEC, activeShrine, activeTerminal, interactAccent,
    interactTarget, isAds, isMega, isMegaArmed, isPaused, mapExpanded, megaHudCombat, nachtGameOver,
    offeringEntity,
  } = game;

  return (
    <>
      {!offeringEntity && !activeShrine && !activeTerminal && !mapExpanded && !isPaused && !nachtGameOver && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none">
          {isMega ? (
            (() => {
              const rGap = Math.round(5 + megaHudCombat.crosshairBloom * 10 + (megaHudCombat.overheated ? 4 : 0));
              const rCol = interactTarget
                ? interactAccent
                : !isMegaArmed
                  ? 'rgba(203, 213, 225, 0.68)'
                  : megaHudCombat.overheated || megaHudCombat.charge <= 2
                    ? '#ef4444'
                    : megaHudCombat.charge <= 4
                      ? '#f59e0b'
                      : '#38bdf8';
              const rShadow = '0 0 2px rgba(0, 0, 0, 0.92)';
              const microMaxC = Math.max(1, megaHudCombat.maxCharge ?? ARC_LANCE_MAX_CHARGE);
              const microHeatDur = Math.max(0.1, megaHudCombat.overheatDuration ?? ARC_LANCE_OVERHEAT_SEC);
              const microManualVent = Boolean(megaHudCombat.overheated && megaHudCombat.manualVent);
              const showMicroBar = isMegaArmed && (megaHudCombat.overheated || megaHudCombat.charge <= 3);
              const microPct = microManualVent
                ? Math.max(0, Math.min(100, (1 - megaHudCombat.overheatTimer / microHeatDur) * 100))
                : megaHudCombat.overheated
                  ? Math.min(100, (megaHudCombat.overheatTimer / microHeatDur) * 100)
                  : Math.min(100, (megaHudCombat.charge / microMaxC) * 100);
              const microCol = microManualVent
                ? '#38bdf8'
                : megaHudCombat.overheated || megaHudCombat.charge <= 2
                  ? '#ef4444'
                  : '#f59e0b';
              const showHm = megaHudCombat.hitmarker > 0.04;
              const hmCrit = Boolean(megaHudCombat.hitmarkerCrit);
              const hmSpread = (hmCrit ? 7 : 6) + (1 - megaHudCombat.hitmarker) * 4;
              const hmLen = hmCrit ? (megaHudCombat.hitmarkerKill ? 12 : 10) : megaHudCombat.hitmarkerKill ? 10 : 8;
              const hmCol = hmCrit ? '#fbbf24' : megaHudCombat.hitmarkerKill ? '#ef4444' : '#e0f2fe';
              const hmGlow = hmCrit
                ? '0 0 8px #f59e0b'
                : megaHudCombat.hitmarkerKill
                  ? '0 0 6px #fbbf24'
                  : '0 0 5px #38bdf8';
              return (
                <div className="relative w-0 h-0">
                  <div className="transition-opacity duration-150" style={{ opacity: isAds ? 0.16 : 1 }}>
                    <div
                      className="absolute"
                      style={{
                        left: '-1px',
                        top: '-1px',
                        width: '2px',
                        height: '2px',
                        backgroundColor: rCol,
                        boxShadow: rShadow,
                      }}
                    />
                    <div
                      className="absolute"
                      style={{
                        right: `${rGap}px`,
                        top: '-1px',
                        width: '7px',
                        height: '2px',
                        backgroundColor: rCol,
                        boxShadow: rShadow,
                      }}
                    />
                    <div
                      className="absolute"
                      style={{
                        left: `${rGap}px`,
                        top: '-1px',
                        width: '7px',
                        height: '2px',
                        backgroundColor: rCol,
                        boxShadow: rShadow,
                      }}
                    />
                    <div
                      className="absolute"
                      style={{
                        bottom: `${rGap}px`,
                        left: '-1px',
                        width: '2px',
                        height: '7px',
                        backgroundColor: rCol,
                        boxShadow: rShadow,
                      }}
                    />
                    <div
                      className="absolute"
                      style={{
                        top: `${rGap}px`,
                        left: '-1px',
                        width: '2px',
                        height: '7px',
                        backgroundColor: rCol,
                        boxShadow: rShadow,
                      }}
                    />
                  </div>
                  {showMicroBar && (
                    <div
                      className="absolute bg-[#0a0e13]/90 border border-[#334155]/90 overflow-hidden"
                      style={{ left: '-18px', top: '22px', width: '36px', height: '3px' }}
                    >
                      <div
                        className="h-full transition-all duration-75"
                        style={{ width: `${microPct}%`, backgroundColor: microCol }}
                      />
                    </div>
                  )}
                  {showHm &&
                    [45, 135, 225, 315].map((deg) => (
                      <div
                        key={deg}
                        className="absolute left-0 top-0"
                        style={{
                          transform: `rotate(${deg}deg)`,
                          opacity: Math.min(1, megaHudCombat.hitmarker),
                        }}
                      >
                        <div
                          style={{
                            position: 'absolute',
                            left: '-1px',
                            bottom: `${hmSpread}px`,
                            width: '2px',
                            height: `${hmLen}px`,
                            backgroundColor: hmCol,
                            boxShadow: hmGlow,
                          }}
                        />
                      </div>
                    ))}
                </div>
              );
            })()
          ) : (
            <div
              className="w-2.5 h-2.5 rotate-45 border transition-all duration-150"
              style={{
                borderColor: interactTarget ? interactAccent : 'rgba(229, 217, 195, 0.35)',
                backgroundColor: interactTarget ? 'rgba(255, 248, 225, 0.24)' : 'transparent',
                transform: interactTarget ? 'scale(1.3)' : 'scale(1)',
                boxShadow: interactTarget ? `0 0 10px ${interactAccent}` : 'none',
              }}
            />
          )}
        </div>
      )}
    </>
  );
}
