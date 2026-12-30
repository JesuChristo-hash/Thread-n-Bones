import React from 'react';
import { ChiptuneAudio } from '../../audio/ChiptuneAudio';
import type { FpsGame } from './fpsGame';
import {
  BreakerPanel,
  CoreOverride,
  LoopBreakGame,
  RelayCalibration,
  SeverPanel,
  SpoofGame,
  ThirdPathPanel,
} from './MegaTerminalGames';

/** The green terminal: its pages, the relay calibration and the core override. */
export function TerminalWindow({ game }: { game: FpsGame }) {
  const {
    activeTerminal, layout, megaEnemiesRef, megaStory, resumePointerLock, s08PendingBreachRef,
    s09BreakerTripped, s09LiveClock, s09LocalClock, setActiveTerminal, setTerminalEntryIdx,
    terminalEntryIdx, triggerS08LoopbackBreachRef,
  } = game;

  return (
    <>
      {activeTerminal && (() => {
        const entries = activeTerminal.entries;
        const isLiveUplink =
          activeTerminal.id === 'term-02-core' &&
          layout.id === 'megastructure-02' &&
          !megaStory.relaysUnlocked['core-02'];
        const safeIdx = entries.length > 0 ? Math.min(entries.length - 1, Math.max(0, terminalEntryIdx)) : 0;
        const curEntry = entries[safeIdx];
        const closeTerminal = () => {
          const wasS08Core = activeTerminal.id === 'term-08-core' && s08PendingBreachRef.current;
          setActiveTerminal(null);
          try {
            ChiptuneAudio.playTerminalBeep?.('close');
          } catch {}
          resumePointerLock();
          if (wasS08Core) triggerS08LoopbackBreachRef.current();
        };
        const stepTerminal = (dir: -1 | 1) => {
          if (entries.length <= 1) return;
          setTerminalEntryIdx((prev) => (prev + dir + entries.length) % entries.length);
          try {
            ChiptuneAudio.playTerminalBeep?.('scroll');
          } catch {}
        };
        const isS09Bespoke =
          activeTerminal.id === 'term-09-core' ||
          activeTerminal.id === 'term-09-sever' ||
          activeTerminal.id === 'term-09-third';
        const s09Theme =
          activeTerminal.id === 'term-09-sever'
            ? {
                shell: 'bg-[#0e0406] border-2 border-[#ef4444]/85 text-[#fecaca] shadow-[0_0_42px_rgba(239,68,68,0.28)]',
                headerBorder: 'border-[#7f1d1d]',
                eyebrow: 'text-[#f87171]',
                title: 'text-[#fee2e2]',
                escBtn: 'bg-[#2a0709] hover:bg-[#450a0a] border-[#ef4444]/80 text-[#fecaca]',
                accentBar: 'from-[#ef4444] via-[#f97316] to-[#ef4444]',
              }
            : activeTerminal.id === 'term-09-third'
              ? {
                  shell: 'bg-[#0e0b04] border-2 border-[#f59e0b]/85 text-[#fef3c7] shadow-[0_0_42px_rgba(245,158,11,0.25)]',
                  headerBorder: 'border-[#78350f]',
                  eyebrow: 'text-[#fbbf24]',
                  title: 'text-[#fef3c7]',
                  escBtn: 'bg-[#261a04] hover:bg-[#451a03] border-[#f59e0b]/80 text-[#fde68a]',
                  accentBar: 'from-[#f59e0b] via-[#fde047] to-[#f59e0b]',
                }
              : {
                  shell: 'bg-[#030912] border-2 border-[#38bdf8]/85 text-[#e0f2fe] shadow-[0_0_44px_rgba(56,189,248,0.26)]',
                  headerBorder: 'border-[#0c4a6e]',
                  eyebrow: 'text-[#38bdf8]',
                  title: 'text-[#f0f9ff]',
                  escBtn: 'bg-[#071f2e] hover:bg-[#0c4a6e] border-[#38bdf8]/80 text-[#bae6fd]',
                  accentBar: 'from-[#38bdf8] via-[#a7f3d0] to-[#38bdf8]',
                };
        const s09RelayNodes = ['nw', 'ne', 'sw', 'se'].map((quad) => {
          const en = megaEnemiesRef.current.find((e) => e.id === `s09-relay-${quad}`);
          const dead = !en || en.state === 'DEAD' || en.hp <= 0;
          const shielded = Boolean(en && !dead && (en.shielded || en.invulnerable));
          return {
            label: quad.toUpperCase(),
            status: dead ? 'SHATTERED' : shielded ? 'SHIELDED' : 'EXPOSED',
          };
        });
        return (
          <div
            onClick={closeTerminal}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute inset-0 z-40 bg-black/85 flex items-center justify-center p-6 font-mono"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`relative w-full max-w-2xl p-5 ${
                isS09Bespoke
                  ? s09Theme.shell
                  : 'bg-[#050a08] border-2 border-[#2d5a47] border-t-[#4ade80]/75 text-[#7fd4ad] shadow-[0_0_36px_rgba(16,185,129,0.16)]'
              }`}
            >
              {isS09Bespoke ? (
                <>
                  <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${s09Theme.accentBar}`} />
                  <div className="pointer-events-none absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t-2 border-l-2 border-current opacity-60" />
                  <div className="pointer-events-none absolute top-1.5 right-1.5 w-2.5 h-2.5 border-t-2 border-r-2 border-current opacity-60" />
                  <div className="pointer-events-none absolute bottom-1.5 left-1.5 w-2.5 h-2.5 border-b-2 border-l-2 border-current opacity-60" />
                  <div className="pointer-events-none absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b-2 border-r-2 border-current opacity-60" />
                </>
              ) : (
                <>
                  <div className="pointer-events-none absolute top-1.5 left-1.5 w-2 h-2 border-t border-l border-[#4ade80]/55" />
                  <div className="pointer-events-none absolute top-1.5 right-1.5 w-2 h-2 border-t border-r border-[#4ade80]/55" />
                  <div className="pointer-events-none absolute bottom-1.5 left-1.5 w-2 h-2 border-b border-l border-[#4ade80]/55" />
                  <div className="pointer-events-none absolute bottom-1.5 right-1.5 w-2 h-2 border-b border-r border-[#4ade80]/55" />
                </>
              )}
              <div
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(to bottom, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 2px, rgba(0,0,0,0.8) 3px)',
                }}
              />
              <div
                className={`relative z-10 flex items-start justify-between gap-4 border-b pb-3 ${
                  isS09Bespoke ? s09Theme.headerBorder : 'border-[#1d3f31]'
                }`}
              >
                <div>
                  <div
                    className={`text-[10px] uppercase tracking-[0.22em] ${
                      isS09Bespoke ? s09Theme.eyebrow : 'text-[#4da17c]'
                    }`}
                  >
                    {isS09Bespoke ? `SECTOR 09 OPTICAL SPIRE // ${activeTerminal.label}` : activeTerminal.label}
                  </div>
                  <h3
                    className={`text-sm font-bold uppercase tracking-[0.14em] mt-0.5 ${
                      isS09Bespoke ? s09Theme.title : 'text-[#9be4c2]'
                    }`}
                  >
                    {activeTerminal.header}
                  </h3>
                  {activeTerminal.id === 'term-08-core' && (
                    <div className="mt-2 inline-flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.16em]">
                      <span className="px-2 py-0.5 bg-[#0a2a1c] border border-[#34d399] text-[#6ee7b7] font-bold">
                        CONNECTION ESTABLISHED
                      </span>
                      <span className="px-2 py-0.5 bg-[#2a0709] border border-[#ef4444] text-[#fca5a5] font-bold">
                        1970-01-01 // 127.0.0.1 LOOPBACK
                      </span>
                    </div>
                  )}
                  {isS09Bespoke && (
                    <div className="mt-2.5 flex flex-col gap-2">
                      <div className="inline-flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.16em]">
                        <span className="px-2 py-0.5 bg-[#071f2e] border border-[#38bdf8]/80 text-[#bae6fd] font-bold">
                          {s09LocalClock} // {s09LiveClock}
                        </span>
                        <span
                          className={`px-2 py-0.5 border font-bold ${
                            megaStory.megaEnding === 'SEVERANCE'
                              ? 'bg-[#2a0709] border-[#ef4444] text-[#fca5a5]'
                              : megaStory.megaEnding === 'THIRD_PATH'
                                ? 'bg-[#1f1a08] border-[#f59e0b] text-[#fde68a]'
                                : s09BreakerTripped
                                  ? 'bg-[#2a0709] border-[#f97316] text-[#fed7aa]'
                                  : 'bg-[#0a2a1c] border-[#34d399] text-[#6ee7b7]'
                          }`}
                        >
                          {megaStory.megaEnding === 'SEVERANCE'
                            ? 'TCP/443 // CARRIER DEAD'
                            : megaStory.megaEnding === 'THIRD_PATH'
                              ? 'TCP/443 // HIJACK LOCKED'
                              : megaStory.megaEnding === 'COMPLIANCE'
                                ? 'TCP/443 // BGP PROPAGATING'
                                : s09BreakerTripped
                                  ? 'BREAKER TRIPPED // FIREWALLS EXPOSED'
                                  : 'TCP/443 // OUTBOUND SOCKET OPEN'}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 text-[9px] uppercase tracking-[0.14em]">
                        {s09RelayNodes.map((node) => (
                          <div
                            key={node.label}
                            className={`px-2 py-1 border text-center font-bold ${
                              node.status === 'SHATTERED'
                                ? 'border-[#475569] bg-[#0f172a]/70 text-[#64748b] line-through'
                                : node.status === 'SHIELDED'
                                  ? 'border-[#38bdf8]/70 bg-[#082f49]/60 text-[#7dd3fc]'
                                  : 'border-[#ef4444]/85 bg-[#450a0a]/75 text-[#fca5a5] animate-pulse'
                            }`}
                          >
                            FW-{node.label}: {node.status}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={closeTerminal}
                  className={`px-3 py-1 border text-[10px] font-bold uppercase tracking-[0.14em] cursor-pointer shrink-0 ${
                    isS09Bespoke
                      ? s09Theme.escBtn
                      : 'bg-[#0a1410] hover:bg-[#11241c] border-[#2d5a47] text-[#7fd4ad]'
                  }`}
                >
                  [ESC] DISCONNECT
                </button>
              </div>
              <SpoofGame game={game} activeTerminal={activeTerminal} />

              <LoopBreakGame game={game} activeTerminal={activeTerminal} />

              <RelayCalibration game={game} activeTerminal={activeTerminal} />




              <CoreOverride game={game} activeTerminal={activeTerminal} />

              <div className={`relative z-10 mt-4 p-4 min-h-[168px] border ${
                isS09Bespoke
                  ? 'bg-[#04070d]/90 border-[#1e293b]'
                  : 'bg-[#040807] border-[#1d3f31]'
              }`}>
                <div className={`flex items-center justify-between text-[10px] uppercase tracking-[0.16em] border-b pb-2 ${
                  isS09Bespoke ? 'text-[#94a3b8] border-[#1e293b]' : 'text-[#4da17c] border-[#152d23]'
                }`}>
                  <span>{curEntry ? curEntry.stamp : 'NO DATA'}</span>
                  <div className="flex items-center gap-2">
                    {entries.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => stepTerminal(-1)}
                          className="px-1.5 py-0.5 bg-[#0a1410] hover:bg-[#11241c] border border-[#2d5a47] text-[9px] text-[#7fd4ad] cursor-pointer"
                        >
                          PREV
                        </button>
                        <button
                          type="button"
                          onClick={() => stepTerminal(1)}
                          className="px-1.5 py-0.5 bg-[#0a1410] hover:bg-[#11241c] border border-[#2d5a47] text-[9px] text-[#7fd4ad] cursor-pointer"
                        >
                          NEXT
                        </button>
                      </>
                    )}
                    <span>{`ENTRY 0${safeIdx + 1} / 0${Math.max(1, entries.length)}`}</span>
                  </div>
                </div>
                <div className={`mt-3 space-y-2 text-xs leading-relaxed tracking-[0.06em] ${
                  isS09Bespoke ? 'text-[#e2e8f0]' : 'text-[#7fd4ad]'
                }`}>
                  {curEntry?.lines.map((line, li) => (
                    <div key={li}>{`> ${line}`}</div>
                  ))}
                </div>
              </div>

              <BreakerPanel game={game} activeTerminal={activeTerminal} />

              <SeverPanel game={game} activeTerminal={activeTerminal} />

              <ThirdPathPanel game={game} activeTerminal={activeTerminal} />

              <div className="relative z-10 mt-4 flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.14em]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={entries.length <= 1}
                    onClick={() => stepTerminal(-1)}
                    className="px-3 py-1 bg-[#0a1410] hover:bg-[#11241c] disabled:opacity-40 border border-[#2d5a47] text-[#7fd4ad] cursor-pointer disabled:cursor-default"
                  >
                    [PREV]
                  </button>
                  <button
                    type="button"
                    disabled={entries.length <= 1}
                    onClick={() => stepTerminal(1)}
                    className="px-3 py-1 bg-[#0a1410] hover:bg-[#11241c] disabled:opacity-40 border border-[#2d5a47] text-[#7fd4ad] cursor-pointer disabled:cursor-default"
                  >
                    [NEXT]
                  </button>
                </div>
                <span className="text-[#4da17c]">PHOSPHOR CRT // READ-ONLY BUFFER</span>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
