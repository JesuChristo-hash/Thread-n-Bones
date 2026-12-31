import React from 'react';
import type { FpsGame } from './fpsGame';

/** What each of Sectors 07, 08, 09 and 05 wants, at the top of the screen. */
export function SectorObjectives({ game }: { game: FpsGame }) {
  const {
    isMega, layout, megaStory, s05HudState, s07ErrPopups, s07HudState, s08AnchorKilled, s08Breached,
    s08HudState, s09BreakerTripped, s09LocalClock, s09RelaysAlive,
  } = game;

  return (
    <>
      {isMega && layout.id === 'megastructure-07' && s07HudState && (
        <>
          <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-30 font-mono select-none w-[min(92vw,520px)]">
            <div
              className={`w-full px-3 py-1 bg-[#06090f]/90 border flex items-center justify-between text-[9px] uppercase tracking-[0.15em] ${
                s07HudState.status === 'BULKHEAD 07-B UNSEALED'
                  ? 'border-[#38bdf8]/75 text-[#bae6fd]'
                  : 'border-[#7f1d1d]/80 text-[#fca5a5]'
              }`}
            >
              <span>{s07HudState.status}</span>
              <span>
                OUTBOUND HANDSHAKE:{' '}
                <strong
                  className={
                    s07HudState.status === 'BULKHEAD 07-B UNSEALED'
                      ? 'text-[#38bdf8]'
                      : 'text-[#ef4444]'
                  }
                >
                  {s07HudState.handshakePct.toFixed(1)}%
                </strong>
              </span>
            </div>
          </div>
          {s07ErrPopups.map((p) => {
            const sizeCls =
              p.size === 'lg'
                ? 'w-[260px] sm:w-[340px] px-3.5 py-2 text-[10px] sm:text-[12px]'
                : p.size === 'md'
                  ? 'w-[205px] sm:w-[260px] px-2.5 py-1.5 text-[9px] sm:text-[10px]'
                  : 'w-[155px] sm:w-[195px] px-2 py-1 text-[8px] sm:text-[9px]';
            return (
              <div
                key={p.id}
                style={{ left: `${p.leftPct.toFixed(1)}%`, top: `${p.topPct.toFixed(1)}%` }}
                className={`pointer-events-none absolute z-30 font-mono select-none bg-[#230508]/92 border border-[#ef4444]/90 shadow-[0_0_18px_rgba(239,68,68,0.35)] uppercase tracking-[0.14em] ${sizeCls}`}
              >
                <div className="font-bold text-[#fecaca] leading-tight">{p.code}</div>
                {p.size !== 'sm' && (
                  <div className="mt-0.5 text-[0.82em] text-[#f87171]/90 tracking-[0.12em]">
                    {p.detail}
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}

      {isMega && layout.id === 'megastructure-08' && s08Breached && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-30 flex flex-col gap-1 font-mono select-none w-[min(92vw,560px)]">
          <div
            className={`w-full px-3 py-1.5 bg-[#06090f]/92 border flex items-center justify-between gap-2 text-[9px] sm:text-[10px] uppercase tracking-[0.14em] ${
              s08AnchorKilled
                ? 'border-[#38bdf8]/85 text-[#bae6fd]'
                : s08HudState.surveyorActive
                  ? 'border-[#ef4444] text-[#fecaca] shadow-[0_0_18px_rgba(239,68,68,0.35)]'
                  : 'border-[#ef4444]/80 text-[#fecaca]'
            }`}
          >
            <span className="font-bold">
              {s08AnchorKilled
                ? 'LOOPBACK DEAD // ADVANCE NORTH TO BULKHEAD 08-B'
                : s08HudState.surveyorActive
                  ? 'SURVEYOR IN VAULT // BREAK FINAL ANCHOR'
                  : `LOOPBACK CAGE // ANCHORS SEVERED: ${s08HudState.killedCount}/3`}
            </span>
            <div className="flex items-center gap-1.5 text-[9px] font-bold">
              {([
                ['W', s08HudState.killedW],
                ['E', s08HudState.killedE],
                ['S', s08HudState.killedS],
              ] as const).map(([label, done]) => (
                <span
                  key={label}
                  className={`px-1.5 py-0.5 border ${
                    done
                      ? 'border-[#38bdf8] bg-[#082f49]/80 text-[#7dd3fc]'
                      : s08HudState.activeWing === label
                        ? 'border-[#f59e0b] bg-[#451a03]/90 text-[#fde68a] animate-pulse'
                        : 'border-[#7f1d1d] bg-[#2a0608]/80 text-[#fca5a5]'
                  }`}
                >
                  {label}
                </span>
              ))}
            </div>
          </div>
          {s08HudState.activeWing && (
            <div className="w-full px-3 py-1 bg-[#140a04]/92 border border-[#f59e0b]/90 text-[9px] uppercase tracking-[0.14em] text-[#fde68a]">
              <div className="flex items-center justify-between mb-1">
                <span>
                  {s08HudState.overloadPaused
                    ? `RETURN TO ${s08HudState.activeWing === 'W' ? 'WEST' : s08HudState.activeWing === 'E' ? 'EAST' : 'SOUTH'} BAY — OVERLOAD PAUSED`
                    : `OVERLOADING ${s08HudState.activeWing === 'W' ? 'WEST' : s08HudState.activeWing === 'E' ? 'EAST' : 'SOUTH'} ANCHOR — HOLD BAY`}
                </span>
                <span className="font-bold">
                  {s08HudState.overloadPct}% ({s08HudState.overloadRemSec}s)
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#2a1506] overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    s08HudState.overloadPaused ? 'bg-[#ef4444]' : 'bg-[#f59e0b]'
                  }`}
                  style={{ width: `${s08HudState.overloadPct}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {isMega && layout.id === 'megastructure-09' && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-30 font-mono select-none w-[min(92vw,580px)]">
          <div
            className={`w-full px-3 py-1.5 bg-[#05080d]/88 border flex items-center justify-between gap-2 text-[9px] sm:text-[10px] uppercase tracking-[0.14em] ${
              megaStory.megaEnding === 'COMPLIANCE'
                ? 'border-[#38bdf8]/85 text-[#bae6fd]'
                : megaStory.megaEnding === 'SEVERANCE'
                  ? 'border-[#ef4444]/75 text-[#fecaca]'
                  : megaStory.megaEnding === 'THIRD_PATH'
                    ? 'border-[#f59e0b]/85 text-[#fde68a]'
                    : 'border-[#38bdf8]/45 text-[#cbd5e1]'
            }`}
          >
            <span className="font-bold">
              {megaStory.megaEnding === 'COMPLIANCE'
                ? 'COMPLIANCE // BGP/DNS PROPAGATING — BULKHEAD 09-B OPEN'
                : megaStory.megaEnding === 'SEVERANCE'
                  ? 'SEVERANCE // OPTICAL SPIRE DARK — BULKHEAD 09-B RELEASED'
                  : megaStory.megaEnding === 'THIRD_PATH'
                    ? 'HIJACK PROTOCOL // VISOR LEASH ACTIVE — BULKHEAD 09-B OPEN'
                    : s09BreakerTripped
                        ? `BREAKER TRIPPED // DESTROY FIREWALL CORES [${s09RelaysAlive}/4]`
                        : `TCP/443 OPEN // FIREWALL SHIELDS ACTIVE [${s09RelaysAlive}/4]`}
            </span>
            <span className="opacity-85 shrink-0">{s09LocalClock}</span>
          </div>
        </div>
      )}

      {isMega &&
        layout.id === 'megastructure-05' &&
        s05HudState &&
        s05HudState.tone === 'LOCKDOWN' &&
        (s05HudState.destroying || s05HudState.coreHp / Math.max(1, s05HudState.coreMaxHp) <= 0.34) && (
          <div
            className="pointer-events-none absolute inset-0 z-20 select-none"
            style={{
              background:
                'radial-gradient(circle at center, transparent 48%, rgba(220,38,38,0.28) 100%), repeating-linear-gradient(0deg, rgba(239,68,68,0.05) 0px, rgba(239,68,68,0.05) 2px, transparent 2px, transparent 6px)',
              animation: 'err803Flicker 0.85s ease-in-out infinite',
            }}
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-[#ef4444]/80 shadow-[0_0_16px_rgba(239,68,68,0.9)]" />
            <div className="absolute inset-x-0 bottom-0 h-1 bg-[#ef4444]/80 shadow-[0_0_16px_rgba(239,68,68,0.9)]" />
          </div>
        )}

      {isMega && layout.id === 'megastructure-05' && s05HudState && (
        <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 font-mono select-none w-[min(92vw,540px)]">
          <div
            className={`w-full px-3.5 py-1.5 border text-center text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] shadow-[0_0_20px_rgba(0,0,0,0.85)] ${
              s05HudState.tone === 'BREACH'
                ? 'bg-[#042f2e]/95 border-[#2dd4bf] text-[#99f6e4]'
                : 'bg-[#2a090d]/95 border-[#f87171] text-[#fecaca]'
            }`}
          >
            {s05HudState.banner}
          </div>
          {s05HudState.tone === 'LOCKDOWN' && (
            <div className="w-full px-3 py-1.5 bg-[#060b12]/90 border border-[#334155]">
              <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-[0.16em] mb-1">
                <span className={s05HudState.destroying ? 'text-[#f87171]' : s05HudState.shielded || s05HudState.invulnerable ? 'text-[#38bdf8]' : 'text-[#e2e8f0]'}>
                  {s05HudState.destroying
                    ? 'SUPRA FIREWALL // CONTAINMENT COLLAPSE'
                    : s05HudState.shielded
                      ? 'SUPRA FIREWALL // HARD SHIELD LOCKED'
                      : s05HudState.invulnerable
                        ? 'SUPRA FIREWALL // ARMOR LOCKED -- INITIALIZING'
                        : 'SUPRA FIREWALL CORE // INTEGRITY'}
                </span>
                <span className="flex items-center gap-2 text-[#94a3b8]">
                  {/* Thirds of the core still standing */}
                  <span className="flex gap-1" aria-hidden="true">
                    {[0, 1 / 3, 2 / 3].map((from) => (
                      <span
                        key={from}
                        className={`w-2 h-2 border ${
                          s05HudState.coreHp / Math.max(1, s05HudState.coreMaxHp) > from
                            ? 'bg-[#f87171] border-[#fecaca]'
                            : 'bg-transparent border-[#475569]'
                        }`}
                      />
                    ))}
                  </span>
                  {Math.round((s05HudState.coreHp / Math.max(1, s05HudState.coreMaxHp)) * 100)}%
                </span>
              </div>
              <div className="relative h-2 w-full bg-[#0f172a] border border-[#1e293b] overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    s05HudState.shielded
                      ? 'bg-[#38bdf8]'
                      : s05HudState.coreHp / Math.max(1, s05HudState.coreMaxHp) > 0.66
                        ? 'bg-[#22d3ee]'
                        : s05HudState.coreHp / Math.max(1, s05HudState.coreMaxHp) > 0.33
                          ? 'bg-[#f59e0b]'
                          : 'bg-[#ef4444]'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, (s05HudState.coreHp / Math.max(1, s05HudState.coreMaxHp)) * 100))}%` }}
                />
                <div className="absolute top-0 bottom-0 left-[33.3%] w-px bg-black/80" />
                <div className="absolute top-0 bottom-0 left-[66.6%] w-px bg-black/80" />
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
