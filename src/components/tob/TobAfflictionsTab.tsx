/**
 * Caverns of Tob: the Afflictions tab of the character window. What ails the pilgrim, what is at work on them for
 * now, and what is always theirs, each with what it does, how long it lasts and what cures it.
 */
import React from 'react';
import { type EffectGroup, type EffectRow } from './tobEffectRows';

interface TobAfflictionsTabProps {
  close: () => void;
  renderCharTabs: () => React.JSX.Element;
  rows: EffectRow[];
  /** The chip that opened the tab: its row is marked and scrolled to. */
  focusKey: string | null;
}

const GROUPS: ReadonlyArray<{ id: EffectGroup; label: string; tone: string; none: string }> = [
  { id: 'ailment', label: 'What ails you', tone: '#f87171', none: 'Nothing. You are healthy.' },
  { id: 'passing', label: 'At work on you now', tone: '#5eead4', none: 'Nothing at the moment.' },
  { id: 'trait', label: 'Always with you', tone: '#9ec2cb', none: 'No lasting traits.' },
];

export function TobAfflictionsTab({ close, renderCharTabs, rows, focusKey }: TobAfflictionsTabProps) {
  const focusRef = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    focusRef.current?.scrollIntoView({ block: 'nearest' });
  }, [focusKey]);
  const ailing = rows.filter((r) => r.group === 'ailment').length;
  return (
    <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3" onClick={close}>
      <div
        className="relative w-full max-w-[1100px] h-full max-h-[640px] bg-[#08151a] border border-[#f87171]/70 flex flex-col font-mono"
        onClick={(e) => e.stopPropagation()}
      >
        {renderCharTabs()}
        <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#1f444f] shrink-0">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#d7eef2]">Afflictions &amp; Effects</span>
            <span className="text-[10px] text-[#7fa4ad]">{ailing === 0 ? 'Healthy' : `${ailing} ${ailing === 1 ? 'thing ails' : 'things ail'} you`}</span>
          </div>
          <button
            type="button"
            onClick={close}
            className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
          >
            [ESC]
          </button>
        </div>
        <div data-testid="tob-afflictions" className="flex-1 min-h-0 overflow-y-auto px-3 py-2 space-y-3 text-[11px] leading-[15px]">
          {GROUPS.map((g) => {
            const list = rows.filter((r) => r.group === g.id);
            return (
              <section key={g.id}>
                <div className="pb-0.5 mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] border-b border-[#16333b]" style={{ color: g.tone }}>
                  {g.label}
                </div>
                {list.length === 0 && <div className="text-[#7fa4ad]">{g.none}</div>}
                <div className={g.id === 'trait' ? 'grid grid-cols-2 gap-1.5' : 'space-y-1.5'}>
                  {list.map((r) => {
                    const focused = r.key === focusKey;
                    return (
                      <div
                        key={r.key}
                        ref={focused ? focusRef : undefined}
                        data-effect={r.key}
                        data-focused={focused ? '1' : undefined}
                        className="px-2 py-1.5 border bg-[#09151b]"
                        style={{ borderColor: focused ? r.tone : '#1f3e47', boxShadow: `inset 3px 0 0 ${r.tone}` }}
                      >
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="font-bold" style={{ color: g.id === 'trait' ? '#d7eef2' : r.tone }}>{r.name}</span>
                          {r.lasts && <span className="text-[10px] text-[#9ec2cb] text-right">{r.lasts}</span>}
                        </div>
                        <div className="text-[#d7eef2]">{r.effect}</div>
                        {r.cure && (
                          <div className="text-[#86efac]">
                            <span className="font-bold">Cure:</span> {r.cure}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
        <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] flex items-center justify-between shrink-0">
          <span>Click any effect on the top bar, or its +N, to open this page.</span>
          <span>[ / ] tabs · [ESC] Close</span>
        </div>
      </div>
    </div>
  );
}
