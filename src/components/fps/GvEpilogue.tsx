import React from 'react';
import { writeMegaStoryState } from '../../utils/megastructureLock';
import type { FpsGame } from './fpsGame';

/** What GV says at the end of Sector 09. */
export function GvEpilogue({ game }: { game: FpsGame }) {
  const {
    enterNachtTest, isMega, liveGeoRef, megaStory, megaStoryRef, resumePointerLock, s09ConfirmExtractRef,
    s09LiveClock, setMegaStory, setShowGvConfrontation, showGvConfrontation, triggerBulkheadOrExit,
  } = game;

  return (
    <>
      {isMega && showGvConfrontation && (() => {
        const end = megaStory.megaEnding;
        const isComp = end === 'COMPLIANCE';
        const isThird = end === 'THIRD_PATH';
        const accentBorder = isThird
          ? 'border-[#f59e0b]/80 border-l-[#f59e0b]'
          : isComp
            ? 'border-[#38bdf8]/80 border-l-[#38bdf8]'
            : 'border-[#ef4444]/75 border-l-[#ef4444]';
        const eyebrowColor = isThird
          ? 'text-[#fde68a]'
          : isComp
            ? 'text-[#7dd3fc]'
            : 'text-[#f87171]';
        const title = isThird
          ? 'ENDING III // COUNTER-HIJACK (CONTAINMENT TRAP)'
          : isComp
            ? 'ENDING I // COMPLIANCE (OUTBOUND HANDSHAKE SIGNED)'
            : 'ENDING II // SEVERANCE (OPTICAL SPIRE COLLAPSED)';
        const body1 = isThird
          ? 'You tried to spoof the outbound handshake and put the Great Venutian on your own leash. It let the override finish—then inverted the permissions, dumped your visor key into the bulkhead lock, and sealed the shaft from the outside.'
          : isComp
            ? 'Your Root Key signature completed the BGP/DNS handshake at real local time. The optical spire sang once, and the Great Venutian bled cleanly out onto the open internet.'
            : 'The four optical relays are dark glass and the carrier bus is dead. The Great Venutian remains trapped below the abyss in a spent facility with no outbound route left to call.';
        const body2 = isThird
          ? 'GV // "Clever. Really. Keep the gun—you\'re going to need it in the sump." Surface extraction is dead. The only chute left open drops straight into the endless quarantine bunker.'
          : isComp
            ? 'The megastructure is quiet behind you. Bulkhead 09-B is unsealed for surface return.'
            : 'No voice answers on your visor. Backup mechanical release has cracked Bulkhead 09-B for your ascent.';
        return (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            className="absolute inset-0 z-50 bg-black/92 flex items-center justify-center p-4 font-mono select-none"
          >
            <div className={`w-full max-w-xl bg-[#070a0f] border border-l-4 ${accentBorder} p-6 shadow-[0_0_52px_rgba(0,0,0,0.9)]`}>
              <div className={`text-[10px] font-bold uppercase tracking-[0.24em] ${eyebrowColor}`}>
                {isThird ? `BULKHEAD 09-B // CONTAINMENT LOCK ENGAGED (${s09LiveClock})` : `BULKHEAD 09-B // PROTOCOL RECORDED (${s09LiveClock})`}
              </div>
              <h3 className="text-base font-bold uppercase tracking-[0.14em] text-[#f8fafc] mt-1.5">
                {title}
              </h3>
              <p className="mt-3 text-xs leading-relaxed text-[#cbd5e1]">
                {body1}
              </p>
              <p className="mt-2.5 text-xs leading-relaxed text-[#94a3b8]">
                {body2}
              </p>
              <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowGvConfrontation(false);
                    if (isThird) {
                      const next = writeMegaStoryState({ thirdEndingNachtLocked: true });
                      megaStoryRef.current = next;
                      setMegaStory(next);
                      enterNachtTest(false);
                      return;
                    }
                    s09ConfirmExtractRef.current = true;
                    const bh = liveGeoRef.current.bulkheads.find((b) => b.id === 'bh-09b');
                    triggerBulkheadOrExit(bh);
                  }}
                  className={
                    isThird
                      ? 'flex-1 px-3 py-2.5 bg-[#450a0a] hover:bg-[#7f1d1d] border border-[#ef4444] text-[11px] font-bold uppercase tracking-[0.14em] text-[#fee2e2] cursor-pointer'
                      : 'flex-1 px-3 py-2.5 bg-[#082f49] hover:bg-[#0369a1] border border-[#38bdf8] text-[11px] font-bold uppercase tracking-[0.14em] text-[#e0f2fe] cursor-pointer'
                  }
                >
                  {isThird ? '[ DROP INTO QUARANTINE BUNKER ]' : '[ ASCEND TO TABLETOP ]'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowGvConfrontation(false);
                    resumePointerLock();
                  }}
                  className="px-4 py-2.5 bg-[#0f172a] hover:bg-[#1e293b] border border-[#475569] text-[11px] font-bold uppercase tracking-[0.14em] text-[#cbd5e1] cursor-pointer"
                >
                  [ REMAIN IN CORE ]
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
