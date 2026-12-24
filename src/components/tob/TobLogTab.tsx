/**
 * Caverns of Tob: the Message Log tab of the character window.
 */
import React from 'react';
import { getTobTime } from '../../utils/tob/tobTime';
import type { TobGameState } from '../../utils/tobEngine';
import { LOG_TONE_CLASS } from './tobScreenShared';

interface TobLogTabProps {
  setShowLog: (v: boolean | ((open: boolean) => boolean)) => void;
  renderCharTabs: () => React.JSX.Element;
  game: TobGameState;
  logModalRef: React.RefObject<HTMLDivElement | null>;
}

export function TobLogTab({ setShowLog, renderCharTabs, game, logModalRef }: TobLogTabProps) {
  return (
    <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3" onClick={() => setShowLog(false)}>
      <div
        className="relative w-full max-w-[1100px] h-full max-h-[640px] bg-[#08151a] border border-[#7fa4ad]/70 flex flex-col font-mono"
        onClick={(e) => e.stopPropagation()}
      >
        {renderCharTabs()}
        <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#1f444f] shrink-0">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#d7eef2]">Message Log</span>
            <span className="text-[10px] text-[#7fa4ad]">
              {game.logs.length} entries kept · newest at the bottom
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowLog(false)}
            className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
          >
            [ESC]
          </button>
        </div>
        <div ref={logModalRef} data-testid="tob-log-modal" className="flex-1 min-h-0 overflow-y-auto px-3 py-2 space-y-[3px] text-[11px] leading-[15px]">
          {game.logs.map((entry, i) => {
            const t = getTobTime(entry.turn);
            const prevT = i > 0 ? getTobTime(game.logs[i - 1].turn) : null;
            const newDay = !prevT || prevT.day !== t.day;
            return (
              <React.Fragment key={entry.id}>
                {newDay && (
                  <div className="pt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#4a7c87] border-b border-[#16333b]">
                    Day {t.day}
                  </div>
                )}
                <div className={`flex gap-2 ${LOG_TONE_CLASS[entry.tone]}`}>
                  <span className="shrink-0 w-[42px] text-[#4a7c87] tabular-nums">{t.hhmm}</span>
                  <span className="min-w-0">{entry.text}</span>
                </div>
              </React.Fragment>
            );
          })}
        </div>
        <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] flex items-center justify-between shrink-0">
          <span>The pilgrim remembers the last 140 things that happened.</span>
          <span>[ / ] tabs · [ESC] Close</span>
        </div>
      </div>
    </div>
  );
}
