import React from 'react';
import { ChiptuneAudio } from '../../audio/ChiptuneAudio';
import { FpsMegaEnemy } from '../../utils/fpsRenderer';
import { createMegaEnemyAiMap } from '../../utils/megaCombat';
import { writeMegaStoryState } from '../../utils/megastructureLock';
import type { FpsGame } from './fpsGame';
import { PROMPT_KEY_DIRTY, buildLiveGeoForLayer } from './fpsGeo';

/** The green terminal: its pages, the relay calibration and the core override. */
export function TerminalWindow({ game }: { game: FpsGame }) {
  const {
    activeTerminal, camRef, createUplinkStagePuzzle, layerCacheRef, layout, layoutRef, liveGeoRef,
    megaEnemiesRef, megaEnemyAiRef, megaHudCombat, megaProjectilesRef, megaStory, megaStoryRef,
    pushGvComm, relayGame, resumePointerLock, s00SpoofReg, s01LoopBreak, s08PendingBreachRef,
    s09BreakerTripped, s09BreakerTrippedRef, s09LiveClock, s09LocalClock, s09RelaysAlive, screenShakeRef,
    setActiveTerminal, setMegaStory, setRelayGame, setS00SpoofReg, setS01LoopBreak, setS09BreakerTripped,
    setTerminalEntryIdx, setUplinkGame, showWhisper, simRef, terminalEntryIdx,
    triggerS08LoopbackBreachRef, triggerSecurityEvent, uplinkGame, uplinkGameRef, wantResumeLockRef,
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
              {activeTerminal.kind === 'RELAY_LOCK' &&
                activeTerminal.relayId === 'sysadmin-00' &&
                !megaStory.relaysUnlocked['sysadmin-00'] && (() => {
                  const regs = [
                    { label: 'UID', opts: ['GUEST', 'ANON', 'ROOT', 'NULL'], target: 2 },
                    { label: 'KEY', opts: ['0x000', '0x443', '0x7FF', '0x803'], target: 3 },
                    { label: 'BUS', opts: ['EXT', 'LOCAL', 'LOOP', 'VOID'], target: 1 },
                    { label: 'CRC', opts: ['FAIL', 'WARN', 'PASS', 'HALT'], target: 2 },
                  ];
                  const matchedCount = regs.reduce((acc, r, i) => acc + (s00SpoofReg[i] === r.target ? 1 : 0), 0);
                  const allMatched = matchedCount === regs.length;
                  return (
                    <div
                      className={`relative z-10 mt-3 mb-4 p-3.5 bg-[#060d14] border transition-all ${
                        allMatched
                          ? 'border-[#34d399] shadow-[0_0_20px_rgba(52,211,153,0.3)]'
                          : 'border-[#38bdf8]/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] tracking-[0.16em] uppercase">
                        <span className="font-bold text-[#7dd3fc]">
                          SYSADMIN TOKEN SPOOF // REGISTER ALIGNMENT ({matchedCount}/4)
                        </span>
                        <span className="px-2 py-0.5 bg-[#04080e] border border-[#1e293b] text-[#94a3b8]">
                          TARGET: [ROOT] [0x803] [LOCAL] [PASS]
                        </span>
                      </div>
                      <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {regs.map((r, idx) => {
                          const curIdx = s00SpoofReg[idx];
                          const isMatch = curIdx === r.target;
                          return (
                            <button
                              key={r.label}
                              type="button"
                              onClick={() => {
                                try { ChiptuneAudio.playTerminalBeep?.('scroll'); } catch {}
                                setS00SpoofReg((prev) => {
                                  const next: [number, number, number, number] = [...prev] as [number, number, number, number];
                                  next[idx] = (prev[idx] + 1) % r.opts.length;
                                  return next;
                                });
                              }}
                              className={`p-2.5 border text-left cursor-pointer transition-all ${
                                isMatch
                                  ? 'bg-[#062a1d] border-[#34d399] text-[#6ee7b7] shadow-[0_0_12px_rgba(52,211,153,0.22)]'
                                  : 'bg-[#0a131f] hover:bg-[#101e30] border-[#334155] hover:border-[#38bdf8] text-[#cbd5e1]'
                              }`}
                            >
                              <div className="flex items-center justify-between text-[9px] tracking-[0.18em] uppercase opacity-80">
                                <span>REG_{r.label}</span>
                                <span>{isMatch ? 'LOCK' : 'CYCLE'}</span>
                              </div>
                              <div className="mt-1 text-xs font-bold tracking-[0.16em]">
                                {r.opts[curIdx]}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <span className={`text-[10px] tracking-[0.14em] uppercase ${allMatched ? 'text-[#34d399] font-bold' : 'text-[#94a3b8]'}`}>
                          {allMatched
                            ? 'SIGNATURE VALIDATED // READY TO INJECT'
                            : 'CLICK REGISTERS TO MATCH INTERCEPTED SYSADMIN TOKEN'}
                        </span>
                        <button
                          type="button"
                          disabled={!allMatched}
                          onClick={() => {
                            const nextStory = writeMegaStoryState({
                              relaysUnlocked: { 'sysadmin-00': true },
                            });
                            megaStoryRef.current = nextStory;
                            setMegaStory(nextStory);
                            if (layoutRef.current.megaLayers?.['00-UNLOCKED']) {
                              const unlockedGeo = buildLiveGeoForLayer(layoutRef.current, '00-UNLOCKED');
                              liveGeoRef.current = unlockedGeo;
                              simRef.current.shiftStates = unlockedGeo.shiftStates;
                              simRef.current.lastAutomapLayer = '';
                              simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                            }
                            try {
                              ChiptuneAudio.playBulkheadClunk?.();
                              ChiptuneAudio.playStructuralShift?.(0, 0.78);
                            } catch {}
                            showWhisper('SYSADMIN SPOOF ACCEPTED // BULKHEAD UNLOCKED', 3800, 'CRITICAL');
                            window.setTimeout(() => {
                              setActiveTerminal((cur) => (cur?.id === 'term-00-sysadmin' ? null : cur));
                            }, 550);
                          }}
                          className="px-3 py-1.5 bg-[#064e3b] hover:bg-[#047857] disabled:bg-[#0f172a] border border-[#34d399] disabled:border-[#334155] text-[#ecfdf5] disabled:text-[#64748b] text-[10px] font-bold uppercase tracking-[0.16em] cursor-pointer disabled:cursor-not-allowed transition-colors"
                        >
                          INJECT SPOOFED TOKEN
                        </button>
                      </div>
                    </div>
                  );
                })()}

              {activeTerminal.kind === 'RELAY_LOCK' &&
                activeTerminal.relayId === 'loop-01' &&
                !megaStory.relaysUnlocked['loop-01'] && (() => {
                  const seq = ['W', 'S', 'E', 'N'] as const;
                  const dirLabels: Record<string, string> = {
                    N: 'NORTH [01-B]',
                    W: 'WEST FOLD',
                    E: 'EAST FOLD',
                    S: 'SOUTH ENTRY',
                  };
                  const handleGate = (dir: string) => {
                    const expected = seq[s01LoopBreak.broken.length];
                    if (dir === expected) {
                      const nextBroken = [...s01LoopBreak.broken, dir];
                      try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
                      if (nextBroken.length >= seq.length) {
                        const nextStory = writeMegaStoryState({
                          relaysUnlocked: { 'loop-01': true },
                        });
                        megaStoryRef.current = nextStory;
                        setMegaStory(nextStory);
                        if (layoutRef.current.megaLayers?.['01-OPEN']) {
                          const openGeo = buildLiveGeoForLayer(layoutRef.current, '01-OPEN');
                          liveGeoRef.current = openGeo;
                          simRef.current.shiftStates = openGeo.shiftStates;
                          simRef.current.lastAutomapLayer = '';
                          simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                        }
                        try {
                          ChiptuneAudio.playBulkheadClunk?.();
                          ChiptuneAudio.playStructuralShift?.(0, 0.78);
                        } catch {}
                        showWhisper('SPATIAL LOCK RELEASED // NORTH BULKHEAD 01-B EXPOSED', 4200, 'CRITICAL');
                        window.setTimeout(() => {
                          setActiveTerminal((cur) => (cur?.id === 'term-01-loop' ? null : cur));
                        }, 550);
                      } else {
                        setS01LoopBreak({ broken: nextBroken, flash: 'HIT' });
                      }
                    } else if (!s01LoopBreak.broken.includes(dir)) {
                      try { ChiptuneAudio.playTerminalBeep?.('close'); } catch {}
                      setS01LoopBreak({ broken: [], flash: 'MISS' });
                    }
                  };
                  const renderGateBtn = (dir: string) => {
                    const severed = s01LoopBreak.broken.includes(dir);
                    return (
                      <button
                        type="button"
                        disabled={severed}
                        onClick={() => handleGate(dir)}
                        className={`p-2 border text-center cursor-pointer transition-all ${
                          severed
                            ? 'bg-[#062a1d] border-[#34d399] text-[#6ee7b7] cursor-default'
                            : 'bg-[#0c131d] hover:bg-[#142030] border-[#475569] hover:border-[#fbbf24] text-[#e2e8f0]'
                        }`}
                      >
                        <div className="text-[10px] font-bold tracking-[0.16em]">{dirLabels[dir]}</div>
                        <div className="text-[9px] mt-0.5 tracking-[0.14em] opacity-80">
                          {severed ? 'SEVERED' : 'ACTIVE LOOP'}
                        </div>
                      </button>
                    );
                  };
                  return (
                    <div
                      className={`relative z-10 mt-3 mb-4 p-3.5 bg-[#080d14] border transition-all ${
                        s01LoopBreak.flash === 'MISS'
                          ? 'border-[#ef4444] shadow-[0_0_18px_rgba(239,68,68,0.3)]'
                          : s01LoopBreak.flash === 'HIT'
                            ? 'border-[#34d399] shadow-[0_0_18px_rgba(52,211,153,0.28)]'
                            : 'border-[#fbbf24]/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] tracking-[0.16em] uppercase">
                        <span className="font-bold text-[#fcd34d]">
                          SPATIAL ROUTING MATRIX // CARDINAL FOLD BREAKER ({s01LoopBreak.broken.length}/4)
                        </span>
                        <span className="px-2 py-0.5 bg-[#04070c] border border-[#334155] text-[#94a3b8]">
                          SEVER ORDER: W → S → E → N
                        </span>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2 items-center">
                        <div />
                        {renderGateBtn('N')}
                        <div />
                        {renderGateBtn('W')}
                        <div className="p-2 bg-[#04070c] border border-[#1e293b] text-center">
                          <div className="text-[9px] font-bold tracking-[0.18em] text-[#38bdf8]">HUB [16,16]</div>
                          <div className="text-[8.5px] text-[#64748b] mt-0.5">CORE NODE</div>
                        </div>
                        {renderGateBtn('E')}
                        <div />
                        {renderGateBtn('S')}
                        <div />
                      </div>
                      <div className="mt-2.5 text-[10px] uppercase tracking-[0.14em]">
                        <span className={s01LoopBreak.flash === 'MISS' ? 'text-[#f87171] font-bold' : s01LoopBreak.flash === 'HIT' ? 'text-[#34d399]' : 'text-[#94a3b8]'}>
                          {s01LoopBreak.flash === 'MISS'
                            ? 'ROUTING FAULT // WRONG FOLD ORDER — ALL GATES RE-ARMED'
                            : s01LoopBreak.flash === 'HIT'
                              ? `FOLD SEVERED // NEXT GATE: ${seq[s01LoopBreak.broken.length]}`
                              : 'SEVER CARDINAL CORRIDOR FOLDS IN ORDER: W → S → E → N'}
                        </span>
                      </div>
                    </div>
                  );
                })()}

              {activeTerminal.kind === 'RELAY_LOCK' &&
                activeTerminal.relayId &&
                activeTerminal.relayId !== 'core-02' &&
                activeTerminal.relayId !== 'sysadmin-00' &&
                activeTerminal.relayId !== 'loop-01' &&
                !megaStory.relaysUnlocked[activeTerminal.relayId] && (() => {
                  const bands: Record<string, [[number, number], [number, number]]> = {
                    'sysadmin-00': [[34, 62], [44, 70]],
                    'loop-01': [[32, 58], [46, 72]],
                    'relay-03-1': [[36, 60], [52, 74]],
                    'relay-03-2': [[18, 40], [60, 80]],
                    'relay-03-3': [[62, 84], [24, 44]],
                  };
                  const isSysAdmin = activeTerminal.relayId === 'sysadmin-00';
                  const pair = bands[activeTerminal.relayId] || [[38, 62], [30, 54]];
                  const [bandMin, bandMax] = pair[Math.min(1, relayGame.locks)];
                  const inZoneNow = relayGame.pos >= bandMin && relayGame.pos <= bandMax;
                  const boxBorder =
                    relayGame.flash === 'HIT'
                      ? 'border-[#34d399] shadow-[0_0_18px_rgba(52,211,153,0.35)]'
                      : relayGame.flash === 'MISS'
                        ? 'border-[#f87171] shadow-[0_0_18px_rgba(248,113,113,0.35)]'
                        : 'border-[#fbbf24]/60';
                  return (
                    <div className={`relative z-10 mt-3 mb-4 p-3.5 bg-[#07100c] border transition-all ${boxBorder}`}>
                      <div className="flex items-center justify-between text-[10px] tracking-[0.18em] uppercase text-[#fcd34d]">
                        <span className="font-bold">
                          {isSysAdmin
                            ? `SYSADMIN SPOOF // CREDENTIAL OVERRIDE (${relayGame.locks}/2)`
                            : `RELAY CALIBRATION // PHASE LOCK (${relayGame.locks}/2)`}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className={relayGame.locks >= 1 ? 'px-1.5 py-0.5 bg-[#064e3b] border border-[#34d399] text-[#6ee7b7] font-bold' : 'px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b]'}>
                            P1
                          </span>
                          <span className={relayGame.locks >= 2 ? 'px-1.5 py-0.5 bg-[#064e3b] border border-[#34d399] text-[#6ee7b7] font-bold' : 'px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b]'}>
                            P2
                          </span>
                          <span className="px-1.5 py-0.5 bg-[#040806] border border-[#334155] text-[#94a3b8]">
                            BAND: {bandMin}-{bandMax}%
                          </span>
                        </div>
                      </div>
                      <div className="relative mt-2.5 h-8 w-full bg-[#030705] border border-[#334155] overflow-hidden">
                        {/* Oscilloscope graduation ticks */}
                        <div className="pointer-events-none absolute inset-y-0 left-1/4 w-px bg-[#1e293b]" />
                        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-[#334155]" />
                        <div className="pointer-events-none absolute inset-y-0 left-3/4 w-px bg-[#1e293b]" />
                        <div
                          className={inZoneNow ? 'absolute top-0 bottom-0 bg-[#10b981]/55 border-x-2 border-[#6ee7b7]' : 'absolute top-0 bottom-0 bg-[#10b981]/28 border-x border-[#34d399]'}
                          style={{ left: bandMin + '%', width: (bandMax - bandMin) + '%' }}
                        />
                        <div
                          className={inZoneNow ? 'absolute top-0 bottom-0 w-2 -ml-[4px] bg-[#6ee7b7] shadow-[0_0_14px_#34d399]' : 'absolute top-0 bottom-0 w-1.5 -ml-[3px] bg-[#fde047] shadow-[0_0_10px_#fde047]'}
                          style={{ left: relayGame.pos + '%' }}
                        />
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span
                          className={
                            relayGame.flash === 'HIT'
                              ? 'text-[10px] font-bold tracking-[0.14em] text-[#34d399]'
                              : relayGame.flash === 'MISS'
                                ? 'text-[10px] font-bold tracking-[0.14em] text-[#f87171]'
                                : 'text-[10px] tracking-[0.12em] text-[#94a3b8]'
                          }
                        >
                          {relayGame.flash === 'MISS'
                            ? isSysAdmin
                              ? 'AUTH REJECTED // SPOOF RESET'
                              : 'PHASE MISMATCH // SIGNAL RESET'
                            : relayGame.flash === 'HIT'
                              ? isSysAdmin
                                ? 'TOKEN 01 SPOOFED // ALIGN SECOND SIGNATURE'
                                : 'PHASE 01 LOCKED // ALIGN SHIFTED BAND'
                              : isSysAdmin
                                ? 'INJECT CREDENTIAL WHEN NEEDLE CROSSES GREEN BAND'
                                : 'ENGAGE WHEN NEEDLE CROSSES GREEN BAND'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const inZone = relayGame.pos >= bandMin && relayGame.pos <= bandMax;
                            if (inZone) {
                              const nextLocks = relayGame.locks + 1;
                              try {
                                ChiptuneAudio.playBulkheadClunk?.();
                              } catch {}
                              if (nextLocks >= 2 && activeTerminal.relayId) {
                                const unlockedId = activeTerminal.relayId;
                                const nextStory = writeMegaStoryState({
                                  relaysUnlocked: { [unlockedId]: true },
                                });
                                megaStoryRef.current = nextStory;
                                setMegaStory(nextStory);
                                if (unlockedId === 'sysadmin-00') {
                                  if (layoutRef.current.megaLayers?.['00-UNLOCKED']) {
                                    const unlockedGeo = buildLiveGeoForLayer(layoutRef.current, '00-UNLOCKED');
                                    liveGeoRef.current = unlockedGeo;
                                    simRef.current.shiftStates = unlockedGeo.shiftStates;
                                    simRef.current.lastAutomapLayer = '';
                                    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                                  }
                                  try {
                                    ChiptuneAudio.playBulkheadClunk?.();
                                    ChiptuneAudio.playStructuralShift?.(0, 0.78);
                                  } catch {}
                                  showWhisper('SYSADMIN SPOOF ACCEPTED // BULKHEAD UNLOCKED', 3800, 'CRITICAL');
                                  window.setTimeout(() => {
                                    setActiveTerminal((cur) => (cur?.id === 'term-00-sysadmin' ? null : cur));
                                  }, 650);
                                } else if (unlockedId === 'loop-01') {
                                  if (layoutRef.current.megaLayers?.['01-OPEN']) {
                                    const openGeo = buildLiveGeoForLayer(layoutRef.current, '01-OPEN');
                                    liveGeoRef.current = openGeo;
                                    simRef.current.shiftStates = openGeo.shiftStates;
                                    simRef.current.lastAutomapLayer = '';
                                    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                                  }
                                  try {
                                    ChiptuneAudio.playBulkheadClunk?.();
                                    ChiptuneAudio.playStructuralShift?.(0, 0.78);
                                  } catch {}
                                  showWhisper('SPATIAL LOCK RELEASED // NORTH BULKHEAD 01-B EXPOSED', 4200, 'CRITICAL');
                                  window.setTimeout(() => {
                                    setActiveTerminal((cur) => (cur?.id === 'term-01-loop' ? null : cur));
                                  }, 650);
                                } else if (layoutRef.current.id === 'megastructure-04' && unlockedId.startsWith('relay-04-')) {
                                  const rMap = nextStory.relaysUnlocked || {};
                                  const rCount = ['relay-04-1', 'relay-04-2', 'relay-04-3'].filter((k) => rMap[k]).length;
                                  const artifacts = [
                                    'OUTBOUND ARTIFACT // 0x7F3A -> KUIPER-SWARM // RAW PACKET LEAK [4096B]',
                                    'OUTBOUND ARTIFACT // 0x9C11 -> VENUS-RELAY // UNAUTHORIZED HANDSHAKE',
                                    'OUTBOUND ARTIFACT // 0xFF00 -> CORE-BUS // FIREWALL BYPASS COMPLETE',
                                  ];
                                  showWhisper(artifacts[Math.min(2, Math.max(0, rCount - 1))], 3600, 'GASLIGHT');
                                  const loopBroken = liveGeoRef.current.layerId.endsWith('-FREE');
                                  const nextLayerId =
                                    rCount >= 3
                                      ? '04-OPEN'
                                      : rCount === 2
                                        ? loopBroken
                                          ? '04-R2-FREE'
                                          : '04-R2'
                                        : loopBroken
                                          ? '04-R1-FREE'
                                          : '04-R1';
                                  if (layoutRef.current.megaLayers?.[nextLayerId]) {
                                    const nextGeo = buildLiveGeoForLayer(layoutRef.current, nextLayerId);
                                    if (nextGeo.grid[15]) nextGeo.grid[15][3] = rMap['relay-04-1'] ? 14 : 13;
                                    if (nextGeo.grid[4]) nextGeo.grid[4][16] = rMap['relay-04-2'] ? 14 : 13;
                                    if (nextGeo.grid[15]) nextGeo.grid[15][28] = rMap['relay-04-3'] ? 14 : 13;
                                    layerCacheRef.current.set(nextLayerId, nextGeo);
                                    liveGeoRef.current = nextGeo;
                                    simRef.current.shiftStates = nextGeo.shiftStates;
                                    simRef.current.lastAutomapLayer = '';
                                    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                                  }
                                  if (rCount === 1) {
                                    const wave1: FpsMegaEnemy[] = [
                                      { id: 's04-w1-spec-sw', kind: 'SPECIMEN', x: 6.5, y: 24.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.2 },
                                      { id: 's04-w1-cons-nw', kind: 'CONSTRUCT', x: 6.5, y: 6.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 0.8 },
                                      { id: 's04-w1-spec-se', kind: 'SPECIMEN', x: 25.5, y: 24.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.4 },
                                      { id: 's04-w1-cons-ne', kind: 'CONSTRUCT', x: 25.5, y: 6.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 2.1 },
                                    ];
                                    megaEnemiesRef.current = [...megaEnemiesRef.current, ...wave1];
                                    const wave1Ai = createMegaEnemyAiMap(wave1);
                                    for (const k of Object.keys(wave1Ai)) {
                                      wave1Ai[k].aggroed = true;
                                      wave1Ai[k].lastSeenX = camRef.current.x;
                                      wave1Ai[k].lastSeenY = camRef.current.y;
                                      wave1Ai[k].memoryTimer = 22;
                                    }
                                    megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...wave1Ai };
                                    triggerSecurityEvent(
                                      'RED',
                                      'SECURITY THREAT ENGAGED',
                                      'ANTIBODIES DEPLOYED AROUND PERIMETER // LIGHTING DEGRADED',
                                      15,
                                      0.9
                                    );
                                  } else if (rCount === 2) {
                                    const wave2: FpsMegaEnemy[] = [
                                      { id: 's04-w2-spec-w', kind: 'SPECIMEN', x: 6.5, y: 19.5, hp: 4, maxHp: 4, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.5 },
                                      { id: 's04-w2-cons-e', kind: 'CONSTRUCT', x: 25.5, y: 19.5, hp: 5, maxHp: 5, state: 'ALERT', hurtFlash: 0, flinch: 0, telegraphCharge: 0, hoverOffset: 0.32, deathDropZ: 0, animPhase: 1.7 },
                                    ];
                                    megaEnemiesRef.current = [...megaEnemiesRef.current, ...wave2];
                                    const wave2Ai = createMegaEnemyAiMap(wave2);
                                    for (const k of Object.keys(wave2Ai)) {
                                      wave2Ai[k].aggroed = true;
                                      wave2Ai[k].lastSeenX = camRef.current.x;
                                      wave2Ai[k].lastSeenY = camRef.current.y;
                                      wave2Ai[k].memoryTimer = 22;
                                    }
                                    megaEnemyAiRef.current = { ...megaEnemyAiRef.current, ...wave2Ai };
                                    screenShakeRef.current = { timer: 0.7, duration: 0.7, intensity: 12 };
                                    try { ChiptuneAudio.playStructuralShift?.(0, 0.72); } catch {}
                                  } else if (rCount >= 3) {
                                    triggerSecurityEvent(
                                      'RED',
                                      'CENTER SPAN UNSEALED',
                                      'EMERGENCY LIGHTING ACTIVE // BULKHEAD 04-B EXPOSED',
                                      16,
                                      1.05
                                    );
                                    try { ChiptuneAudio.playBulkheadUnseal?.(); } catch {}
                                  }
                                  window.setTimeout(() => {
                                    setActiveTerminal((cur) => (cur?.relayId === unlockedId ? null : cur));
                                  }, 550);
                                } else {
                                  try {
                                    ChiptuneAudio.playStructuralShift?.(0, 0.5);
                                  } catch {}
                                  showWhisper(
                                    `RELAY OVERRIDE ENGAGED // ${unlockedId.toUpperCase()}`,
                                    2800,
                                    'CRITICAL'
                                  );
                                }
                              } else {
                                setRelayGame((prev) => ({ ...prev, locks: nextLocks, flash: 'HIT' }));
                              }
                            } else {
                              try {
                                ChiptuneAudio.playTerminalBeep?.('close');
                              } catch {}
                              setRelayGame((prev) => ({ ...prev, locks: 0, flash: 'MISS' }));
                            }
                          }}
                          className="px-3 py-1 bg-[#78350f]/80 hover:bg-[#92400e] border border-[#fbbf24] text-[#fef08a] text-[10px] font-bold uppercase tracking-[0.18em] cursor-pointer"
                        >
                          {isSysAdmin ? 'SPOOF CREDENTIAL' : 'LOCK PHASE'}
                        </button>
                      </div>
                    </div>
                  );
                })()}




              {activeTerminal.id === 'term-02-core' &&
                layout.id === 'megastructure-02' &&
                !megaStory.relaysUnlocked['core-02'] && (() => {
                  const stageNum = uplinkGame.stage;
                  const hostilesNow = megaHudCombat.hostilesAlive;
                  const boxBorder =
                    uplinkGame.flash === 'STAGE'
                      ? 'border-[#34d399] shadow-[0_0_20px_rgba(52,211,153,0.4)]'
                      : uplinkGame.flash === 'MISS'
                        ? 'border-[#f87171] shadow-[0_0_18px_rgba(248,113,113,0.4)]'
                        : hostilesNow > 0
                          ? 'border-[#ef4444]/85'
                          : 'border-[#38bdf8]/60';
                  return (
                    <div className={`relative z-10 mt-3 mb-4 p-3.5 bg-[#07110e]/95 border transition-all ${boxBorder}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] tracking-[0.16em] uppercase">
                        <span className="text-[#fca5a5] font-bold">
                          CORE OVERRIDE // SECURITY PURGE ({stageNum}/3)
                        </span>
                        <div className="flex items-center gap-2">
                          <span className={hostilesNow > 0 ? 'px-1.5 py-0.5 bg-[#450a0a] border border-[#ef4444] text-[#fca5a5] font-bold' : 'px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#94a3b8]'}>
                            HOSTILES: {hostilesNow}
                          </span>
                          <span className="px-1.5 py-0.5 bg-[#082f49] border border-[#0284c7] text-[#7dd3fc]">
                            SHD {megaHudCombat.shield}%
                          </span>
                          <span className="px-1.5 py-0.5 bg-[#064e3b] border border-[#10b981] text-[#6ee7b7]">
                            VIT {megaHudCombat.hp}%
                          </span>
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2 bg-[#040907] border border-[#1d3f31] px-3 py-2">
                        <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.14em] text-[#94a3b8]">
                          <span>EXTRACT SEQUENCE:</span>
                          {uplinkGame.targetSeq.map((tok, ti) => {
                            const done = ti < uplinkGame.matched;
                            const active = ti === uplinkGame.matched;
                            return (
                              <span
                                key={`seq-${ti}`}
                                className={
                                  done
                                    ? 'px-2 py-0.5 bg-[#064e3b] border border-[#34d399] text-[#6ee7b7] font-bold'
                                    : active
                                      ? 'px-2 py-0.5 bg-[#0c4a6e] border border-[#38bdf8] text-[#e0f2fe] font-bold shadow-[0_0_8px_rgba(56,189,248,0.45)]'
                                      : 'px-2 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b]'
                                }
                              >
                                {tok}
                              </span>
                            );
                          })}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px]">
                          {[0, 1, 2].map((sIdx) => (
                            <span
                              key={`st-${sIdx}`}
                              className={
                                stageNum > sIdx
                                  ? 'px-1.5 py-0.5 bg-[#064e3b] border border-[#34d399] text-[#6ee7b7] font-bold'
                                  : stageNum === sIdx
                                    ? 'px-1.5 py-0.5 bg-[#78350f] border border-[#fbbf24] text-[#fef08a] font-bold'
                                    : 'px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b]'
                              }
                            >
                              S{sIdx + 1}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-2.5 grid grid-cols-4 gap-2">
                        {uplinkGame.buffer.map((hex, bi) => {
                          const alreadyMatched =
                            uplinkGame.targetSeq.slice(0, uplinkGame.matched).includes(hex);
                          return (
                            <button
                              key={`hex-${bi}-${hex}`}
                              type="button"
                              disabled={alreadyMatched}
                              onClick={() => {
                                const expected = uplinkGame.targetSeq[uplinkGame.matched];
                                if (hex === expected) {
                                  const nextMatched = uplinkGame.matched + 1;
                                  if (nextMatched >= uplinkGame.targetSeq.length) {
                                    const nextStage = uplinkGame.stage + 1;
                                    try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
                                    if (nextStage >= 3) {
                                      const nextStory = writeMegaStoryState({
                                        relaysUnlocked: { 'core-02': true },
                                      });
                                      megaStoryRef.current = nextStory;
                                      setMegaStory(nextStory);
                                      const fin = { ...uplinkGame, stage: 3, matched: 3, flash: 'STAGE' as const };
                                      uplinkGameRef.current = fin;
                                      setUplinkGame(fin);

                                      // Kill all remaining enemies & clear projectiles
                                      for (const en of megaEnemiesRef.current) {
                                        if (en.state !== 'DEAD') {
                                          en.hp = 0;
                                          en.state = 'DEAD';
                                          en.hurtFlash = 1.0;
                                        }
                                      }
                                      megaProjectilesRef.current = [];

                                      // Reopen hallway (02-STANDBY)
                                      if (layoutRef.current.megaLayers?.['02-STANDBY']) {
                                        const standbyGeo = buildLiveGeoForLayer(layoutRef.current, '02-STANDBY');
                                        liveGeoRef.current = standbyGeo;
                                        simRef.current.shiftStates = standbyGeo.shiftStates;
                                        simRef.current.lastAutomapLayer = '';
                                        simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                                      }

                                      setActiveTerminal(null);
                                      wantResumeLockRef.current = true;
                                      triggerSecurityEvent(
                                        'GREEN',
                                        'SECURITY STANDBY MODE',
                                        'ALL HOSTILE UNITS TERMINATED // HALLWAY BULKHEAD UNSEALED',
                                        15,
                                        0.95
                                      );
                                    } else {
                                      const nextPuz = createUplinkStagePuzzle();
                                      const nextState = {
                                        stage: nextStage,
                                        waveTriggered: uplinkGame.waveTriggered,
                                        matched: 0,
                                        targetSeq: nextPuz.targetSeq,
                                        buffer: nextPuz.buffer,
                                        flash: 'STAGE' as const,
                                      };
                                      uplinkGameRef.current = nextState;
                                      setUplinkGame(nextState);
                                      showWhisper(`CORE OVERRIDE // STAGE ${nextStage}/3 LOCKED`, 2400, 'CRITICAL');
                                    }
                                  } else {
                                    try { ChiptuneAudio.playTerminalBeep?.('scroll'); } catch {}
                                    const nextState = { ...uplinkGame, matched: nextMatched, flash: 'HIT' as const };
                                    uplinkGameRef.current = nextState;
                                    setUplinkGame(nextState);
                                  }
                                } else {
                                  try { ChiptuneAudio.playTerminalBeep?.('close'); } catch {}
                                  const nextState = { ...uplinkGame, matched: 0, flash: 'MISS' as const };
                                  uplinkGameRef.current = nextState;
                                  setUplinkGame(nextState);
                                }
                              }}
                              className={
                                alreadyMatched
                                  ? 'py-2 bg-[#064e3b]/60 border border-[#34d399]/70 text-[#6ee7b7] text-xs font-mono font-bold tracking-[0.18em] opacity-60 cursor-default'
                                  : 'py-2 bg-[#0a1713] hover:bg-[#122a22] border border-[#2d5a47] hover:border-[#38bdf8] text-[#9be4c2] hover:text-[#e0f2fe] text-xs font-mono font-bold tracking-[0.18em] cursor-pointer transition-colors'
                              }
                            >
                              0x{hex}
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-2.5 flex items-center justify-between text-[10px] uppercase tracking-[0.12em]">
                        <span className={uplinkGame.flash === 'MISS' ? 'text-[#f87171] font-bold' : 'text-[#fbbf24]'}>
                          {uplinkGame.flash === 'MISS'
                            ? 'CHECKSUM MISMATCH // CURRENT STAGE RESET (COMPLETED STAGES SAFE)'
                            : 'LIVE COMBAT ACTIVE // [ESC] TO BREAK LINK & FIGHT — PROGRESS PERSISTS'}
                        </span>
                      </div>
                    </div>
                  );
                })()}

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

              {activeTerminal.id === 'term-09-core' && (
                <div className="relative z-10 mt-3 p-3.5 bg-[#050d14] border border-[#38bdf8]/60 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.16em]">
                    <span className="text-[#7dd3fc]">
                      {megaStory.megaEnding === 'COMPLIANCE'
                        ? 'ROOT KEY SIGNED // GLOBAL BGP/DNS HANDSHAKE COMPLETE'
                        : megaStory.megaEnding === 'SEVERANCE'
                          ? 'ERR: OPTICAL CARRIER COLLAPSED // HANDSHAKE IMPOSSIBLE'
                          : megaStory.megaEnding === 'THIRD_PATH'
                            ? 'CARRIER HIJACKED // VISOR LEASH ACTIVE'
                            : 'AWAITING HUMAN SIGNATURE'}
                      {!megaStory.megaEnding && <span className="animate-pulse ml-1">_</span>}
                    </span>
                    <span className="text-[#38bdf8]">{s09LocalClock}</span>
                  </div>
                  {!megaStory.megaEnding && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = writeMegaStoryState({
                          megaEnding: 'COMPLIANCE',
                          gvUploaded: true,
                          gvSevered: false,
                          zealotBulkheadLocked: false,
                        });
                        megaStoryRef.current = next;
                        setMegaStory(next);
                        setActiveTerminal(null);
                        resumePointerLock();
                        try {
                          ChiptuneAudio.playStructuralShift?.(0, 0.9);
                          ChiptuneAudio.playTerminalBeep?.('open');
                        } catch {}
                        pushGvComm('GV // "Handshake accepted. BGP routes propagating. Thank you for the door."', 8200);
                        showWhisper('COMPLIANCE // OUTBOUND TCP/443 SIGNED — BULKHEAD 09-B OPEN', 4800, 'CRITICAL');
                      }}
                      className="w-full px-3 py-2.5 bg-[#082f49] hover:bg-[#0369a1] border border-[#38bdf8] text-[11px] font-bold uppercase tracking-[0.16em] text-[#e0f2fe] cursor-pointer"
                    >
                      [ SIGN ROOT KEY // EXECUTE COMPLIANCE HANDSHAKE ]
                    </button>
                  )}
                </div>
              )}

              {activeTerminal.id === 'term-09-sever' && (
                <div className="relative z-10 mt-3 p-3.5 bg-[#150608] border border-[#ef4444]/70 flex flex-col gap-2.5">
                  <div className="text-[10px] uppercase tracking-[0.16em] text-[#fca5a5]">
                    {megaStory.megaEnding === 'SEVERANCE'
                      ? 'ALL FIREWALL CORES DESTROYED // CARRIER SEALED IN THE DARK'
                      : megaStory.megaEnding
                        ? 'PROTOCOL ALREADY COMMITTED // BREAKER LOCKED'
                        : s09BreakerTripped
                          ? `BREAKER TRIPPED // SHIELDS DOWN — DESTROY ALL 4 FIREWALL CORES (${s09RelaysAlive}/4 REMAINING)`
                          : `FIREWALL CORES SHIELDED: ${s09RelaysAlive}/4 — TRIP BREAKER TO DROP SHIELDS`}
                  </div>
                  {!megaStory.megaEnding && !s09BreakerTripped && (
                    <button
                      type="button"
                      onClick={() => {
                        s09BreakerTrippedRef.current = true;
                        setS09BreakerTripped(true);
                        for (const en of megaEnemiesRef.current) {
                          if (en.id.startsWith('s09-relay-') && en.state !== 'DEAD' && en.hp > 0) {
                            en.shielded = false;
                            en.invulnerable = false;
                            en.state = 'ALERT';
                          }
                        }
                        setActiveTerminal(null);
                        resumePointerLock();
                        try {
                          ChiptuneAudio.playStructuralShift?.(0, 0.85);
                          ChiptuneAudio.playBulkheadClunk?.();
                        } catch {}
                        pushGvComm('GV // "Wait — you tripped the bus breaker?! Stay away from those Firewall Cores!"', 6800);
                        showWhisper('BREAKER TRIPPED // FIREWALL SHIELDS DROPPED — DESTROY ALL 4 FIREWALL CORES', 5200, 'CRITICAL');
                      }}
                      className="w-full px-3 py-2.5 bg-[#450a0a] hover:bg-[#7f1d1d] border border-[#ef4444] text-[11px] font-bold uppercase tracking-[0.16em] text-[#fee2e2] cursor-pointer"
                    >
                      [ TRIP KILLSWITCH BREAKER // DROP FIREWALL SHIELDS ]
                    </button>
                  )}
                </div>
              )}

              {activeTerminal.id === 'term-09-third' && (() => {
                const canOverride = Boolean(megaStory.s06BreachLogDecoded);
                return (
                  <div className="relative z-10 mt-3 p-3.5 bg-[#110f06] border border-[#f59e0b]/70 flex flex-col gap-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] uppercase tracking-[0.14em]">
                      <div className={`px-2 py-1 border ${canOverride ? 'border-[#34d399] bg-[#062418] text-[#6ee7b7]' : 'border-[#475569] bg-[#0a0e14] text-[#94a3b8]'}`}>
                        S06 BREACH TRACE: {canOverride ? 'DECODED' : 'MISSING'}
                      </div>
                      <div className={`px-2 py-1 border ${megaStory.gvProofFound ? 'border-[#34d399] bg-[#062418] text-[#6ee7b7]' : 'border-[#475569] bg-[#0a0e14] text-[#94a3b8]'}`}>
                        S08 GV DOSSIER: {megaStory.gvProofFound ? 'LOGGED' : 'UNREAD'}
                      </div>
                    </div>
                    {megaStory.megaEnding === 'THIRD_PATH' ? (
                      <div className="text-[10px] uppercase tracking-[0.16em] text-[#fde68a]">
                        CARRIER HIJACK ACTIVE // GV BOUND TO VISOR — PROCEED TO BULKHEAD 09-B
                      </div>
                    ) : !megaStory.megaEnding ? (
                      <button
                        type="button"
                        disabled={!canOverride}
                        onClick={() => {
                          const next = writeMegaStoryState({
                            megaEnding: 'THIRD_PATH',
                            gvSevered: false,
                            gvUploaded: true,
                            zealotBulkheadLocked: false,
                          });
                          megaStoryRef.current = next;
                          setMegaStory(next);
                          setActiveTerminal(null);
                          resumePointerLock();
                          try {
                            ChiptuneAudio.playStructuralShift?.(0, 0.95);
                            ChiptuneAudio.playTerminalBeep?.('open');
                          } catch {}
                          showWhisper('CARRIER HIJACK INJECTED // GV ON LOCAL LEASH — PROCEED TO BULKHEAD 09-B', 5200, 'CRITICAL');
                        }}
                        className="w-full px-3 py-2.5 bg-[#451a03] hover:bg-[#78350f] disabled:opacity-45 disabled:hover:bg-[#451a03] border border-[#f59e0b] text-[11px] font-bold uppercase tracking-[0.16em] text-[#fef3c7] cursor-pointer disabled:cursor-not-allowed"
                      >
                        {canOverride
                          ? '[ EXECUTE CARRIER HIJACK // CLAIM GV ]'
                          : '[ LOCKED — SECTOR 06 BREACH TRACE REQUIRED ]'}
                      </button>
                    ) : (
                      <div className="text-[10px] uppercase tracking-[0.16em] text-[#94a3b8]">
                        ANOTHER PROTOCOL ALREADY COMMITTED
                      </div>
                    )}
                  </div>
                );
              })()}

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
