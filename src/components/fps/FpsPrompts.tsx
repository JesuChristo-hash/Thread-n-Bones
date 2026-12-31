import React from 'react';
import type { FpsGame } from './fpsGame';

/** The line of text at the bottom and what E would do now. */
export function Prompts({ game }: { game: FpsGame }) {
  const {
    activeShrine, activeTerminal, gvCommLine, gvInstallAnim, hasMovedOnce, interactAccent,
    interactTarget, interactWithCurrentTarget, isMega, isMegaArmed, isPaused, isPointerLocked,
    isTouchMode, layout, mapExpanded, megaStory, nachtTestActive, offeringEntity, securityAlarm,
    whisperKind, whisperText,
  } = game;

  return (
    <>
      <div
        className="absolute inset-x-4 z-20 flex flex-col items-center gap-2 pointer-events-none"
        style={{ bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {isMega && gvInstallAnim && (
        <div className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#04140d]/80 font-mono">
          <div className="border-2 border-[#34d399] bg-[#061811]/95 px-6 py-4 text-center shadow-[0_0_32px_rgba(52,211,153,0.45)] animate-pulse">
            <div className="text-[10px] tracking-[0.28em] text-[#6ee7b7] uppercase">
              VISOR SUB-MODULE DETECTED // 1420.4 MHz
            </div>
            <div className="mt-1.5 text-base font-bold tracking-[0.2em] text-[#a7f3d0] uppercase">
              MOUNTING GV CARRIER INTERFACE...
            </div>
            <div className="mt-2 h-1.5 w-64 bg-[#0b291d] overflow-hidden mx-auto">
              <div className="h-full w-full bg-[#34d399] animate-pulse" />
            </div>
          </div>
        </div>
      )}

      {/* GV VISOR MODULE */}
      {isMega && <style>{`
            @keyframes gvBarIdle {
              0%, 100% { transform: scaleY(0.35); opacity: 0.65; }
              50% { transform: scaleY(0.95); opacity: 1; }
            }
            @keyframes gvBarTx {
              0%, 100% { transform: scaleY(0.25); }
              35% { transform: scaleY(1.0); }
              70% { transform: scaleY(0.55); }
            }
            @keyframes gvGlitch {
              0%, 92%, 100% { transform: translate(-50%, -50%) skewX(0deg); text-shadow: 0 0 8px rgba(74,222,128,0.55); }
              94% { transform: translate(calc(-50% + 2px), -50%) skewX(-4deg); text-shadow: -2px 0 rgba(52,211,153,0.9), 2px 0 rgba(248,113,113,0.75); }
              96% { transform: translate(calc(-50% - 2px), -50%) skewX(3deg); text-shadow: 2px 0 rgba(52,211,153,0.9), -2px 0 rgba(56,189,248,0.75); }
              98% { transform: translate(-50%, calc(-50% + 1px)) skewX(0deg); text-shadow: 0 0 12px rgba(74,222,128,0.85); }
            }
            @keyframes err803Jitter {
              0%, 100% { transform: translate(0px, 0px) skewX(0deg); text-shadow: -2px 0 rgba(248,113,113,0.85), 2px 0 rgba(56,189,248,0.75); }
              22% { transform: translate(3px, -1px) skewX(-3deg); text-shadow: 3px 0 rgba(248,113,113,0.95), -3px 0 rgba(56,189,248,0.85); }
              48% { transform: translate(-3px, 1px) skewX(4deg); text-shadow: -3px 0 rgba(239,68,68,0.95), 3px 0 rgba(34,211,238,0.9); }
              74% { transform: translate(1px, 0px) skewX(-1deg); text-shadow: 2px 0 rgba(248,113,113,0.85), -2px 0 rgba(56,189,248,0.8); }
            }
            @keyframes err803Tear {
              0%, 60%, 100% { transform: translateX(0px); opacity: 0.16; }
              65% { transform: translateX(-18px) skewX(-8deg); opacity: 0.72; }
              75% { transform: translateX(22px) skewX(6deg); opacity: 0.85; }
              85% { transform: translateX(-8px); opacity: 0.4; }
            }
            @keyframes err803ScanSweep {
              0% { top: -8%; }
              100% { top: 108%; }
            }
            @keyframes err803Flicker {
              0%, 100% { opacity: 0.86; }
              45% { opacity: 0.42; }
              52% { opacity: 0.96; }
              78% { opacity: 0.65; }
            }
          `}</style>}
      {isMega && (megaStory.gvUploaded || layout.id === 'megastructure-06') && (
        <>
          {layout.id === 'megastructure-06' ? (
            <div className="pointer-events-none fixed top-[196px] right-4 z-30 flex items-center gap-2.5 px-2.5 py-1.5 bg-[#1b0709]/92 border border-[#ef4444]/75 font-mono shadow-[0_0_16px_rgba(239,68,68,0.32)]">
              <div className="flex items-end gap-[2px] h-4 w-6">
                {[0.18, 0.18, 0.18, 0.18, 0.18].map((h, i) => (
                  <div
                    key={i}
                    className="w-[3px] bg-[#ef4444]/70 origin-bottom"
                    style={{ height: Math.round(h * 16) + 'px' }}
                  />
                ))}
              </div>
              <div className="leading-tight">
                <div className="text-[9px] font-bold tracking-[0.18em] text-[#fca5a5]">GV UPLINK INTERRUPTED</div>
                <div className="text-[8px] tracking-[0.14em] text-[#f87171]/90">NO CONNECTION</div>
              </div>
            </div>
          ) : (
            <div className="pointer-events-none fixed top-[196px] right-4 z-30 flex items-center gap-2.5 px-2.5 py-1.5 bg-[#05110c]/92 border border-[#34d399]/65 font-mono shadow-[0_0_16px_rgba(16,185,129,0.28)]">
              <div className="flex items-end gap-[2px] h-4 w-6">
                {[0.55, 0.9, 0.7, 1.0, 0.6].map((h, i) => (
                  <div
                    key={i}
                    className={gvCommLine ? 'w-[3px] bg-[#34d399] origin-bottom' : 'w-[3px] bg-[#2a8562] origin-bottom'}
                    style={{
                      height: Math.round(h * 16) + 'px',
                      animation: gvCommLine
                        ? `gvBarTx ${0.38 + i * 0.09}s ease-in-out ${i * 0.07}s infinite`
                        : `gvBarIdle ${1.35 + i * 0.22}s ease-in-out ${i * 0.18}s infinite`,
                    }}
                  />
                ))}
              </div>
              <div className="leading-tight">
                <div className="text-[9px] font-bold tracking-[0.22em] text-[#6ee7b7]">GV // UPLINK</div>
                <div className="text-[8px] tracking-[0.14em] text-[#34d399]/80">
                  {gvCommLine ? 'TX ACTIVE' : 'CARRIER IDLE'}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {isMega && gvCommLine && (
        <div
          className="pointer-events-none fixed top-[32%] left-1/2 z-40 max-w-xl px-5 py-2.5 bg-[#05120d]/92 border-y-2 border-x border-[#34d399]/80 text-[#a7f3d0] text-[12px] tracking-[0.08em] font-mono text-center shadow-[0_0_28px_rgba(16,185,129,0.35)] overflow-hidden"
          style={{ animation: 'gvGlitch 2.4s steps(2, end) infinite' }}
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'repeating-linear-gradient(to bottom, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 2px, rgba(0,0,0,0.9) 3px)',
            }}
          />
          <div className="relative z-10">{gvCommLine}</div>
        </div>
      )}
      {securityAlarm && (
        <div
          className={
            securityAlarm.mode === 'RED'
              ? 'pointer-events-none fixed top-[15%] left-1/2 -translate-x-1/2 z-[60] max-w-xl px-6 py-3 bg-[#2a0707]/95 border-2 border-[#ef4444] text-center font-mono shadow-[0_0_32px_rgba(239,68,68,0.65)] animate-pulse'
              : securityAlarm.mode === 'YELLOW'
                ? 'pointer-events-none fixed top-[15%] left-1/2 -translate-x-1/2 z-[60] max-w-xl px-6 py-3 bg-[#2a1f05]/95 border-2 border-[#facc15] text-center font-mono shadow-[0_0_32px_rgba(250,204,21,0.55)] animate-pulse'
                : 'pointer-events-none fixed top-[15%] left-1/2 -translate-x-1/2 z-[60] max-w-xl px-6 py-3 bg-[#06281c]/95 border-2 border-[#10b981] text-center font-mono shadow-[0_0_32px_rgba(16,185,129,0.6)]'
          }
        >
          <div
            className={
              securityAlarm.mode === 'RED'
                ? 'text-xs sm:text-sm font-bold tracking-[0.24em] uppercase text-[#fca5a5]'
                : securityAlarm.mode === 'YELLOW'
                  ? 'text-xs sm:text-sm font-bold tracking-[0.24em] uppercase text-[#fef08a]'
                  : 'text-xs sm:text-sm font-bold tracking-[0.24em] uppercase text-[#6ee7b7]'
            }
          >
            {securityAlarm.title}
          </div>
          <div
            className={
              securityAlarm.mode === 'RED'
                ? 'text-[10px] tracking-[0.14em] uppercase text-[#f87171] mt-1'
                : securityAlarm.mode === 'YELLOW'
                  ? 'text-[10px] tracking-[0.14em] uppercase text-[#facc15] mt-1'
                  : 'text-[10px] tracking-[0.14em] uppercase text-[#34d399] mt-1'
            }
          >
            {securityAlarm.sub}
          </div>
        </div>
      )}
      {whisperText && (
          isMega ? (
            <div
              className={
                whisperKind === 'GASLIGHT'
                  ? 'max-w-xl px-4 py-1.5 bg-[#0a0e13]/92 border border-[#334155] border-l-2 text-center font-mono'
                  : 'max-w-xl px-4 py-1.5 bg-[#0a0e13]/92 border border-[#475569] border-l-2 text-center font-mono'
              }
              style={{
                borderLeftColor:
                  whisperKind === 'CRITICAL'
                    ? '#ef4444'
                    : whisperKind === 'GASLIGHT'
                      ? '#64748b'
                      : '#38bdf8',
              }}
            >
              <p
                className={
                  whisperKind === 'GASLIGHT'
                    ? 'text-[11px] sm:text-[12px] tracking-[0.1em] uppercase text-[#94a3b8]'
                    : 'text-[11px] sm:text-[12px] tracking-[0.1em] uppercase text-[#cbd5e1]'
                }
              >
                {whisperText}
              </p>
            </div>
          ) : (
            <div className="max-w-xl px-5 py-1.5 bg-[#090708]/78 border-y border-[#6e5a44]/60 text-center shadow-[0_6px_22px_rgba(0,0,0,0.85)]">
              <p className="font-['Cinzel',_serif] text-[12px] sm:text-[13px] italic tracking-[0.06em] text-[#e9dec9]">
                “{whisperText}”
              </p>
            </div>
          )
        )}

        {interactTarget && !offeringEntity && !activeShrine && !activeTerminal && !mapExpanded && !isPaused && (
          isMega ? (
            <button
              type="button"
              onClick={interactWithCurrentTarget}
              className="pointer-events-auto group relative px-5 py-2.5 bg-[#070b10]/95 hover:bg-[#0d141d] border text-center transition-all cursor-pointer font-mono shadow-[0_8px_28px_rgba(0,0,0,0.9)]"
              style={{ borderColor: interactAccent }}
            >
              <div
                className="text-[9px] uppercase tracking-[0.22em] font-semibold"
                style={{ color: interactAccent }}
              >
                {interactTarget.subtitle}
              </div>
              <div className="mt-1 flex items-center justify-center gap-2.5">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#e2e8f0]">
                  {interactTarget.title}
                </span>
                <span
                  className="px-2 py-0.5 bg-[#04070b] border text-[9.5px] font-bold uppercase tracking-[0.14em] shadow-[0_0_8px_rgba(0,0,0,0.6)]"
                  style={{ borderColor: interactAccent, color: interactAccent }}
                >
                  {isTouchMode ? interactTarget.verb : `[E] ${interactTarget.verb}`}
                </span>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={interactWithCurrentTarget}
              className="pointer-events-auto group px-5 py-2 bg-[#0d090a]/92 hover:bg-[#1a1314] border shadow-[0_10px_30px_rgba(0,0,0,0.94)] text-center transition-colors cursor-pointer"
              style={{ borderColor: interactAccent }}
            >
              <div
                className="text-[9px] uppercase tracking-[0.24em] font-semibold"
                style={{ color: interactAccent }}
              >
                {interactTarget.subtitle}
              </div>
              <div className="mt-0.5 flex items-center justify-center gap-2.5">
                <span className="font-['Cinzel',_serif] text-sm font-black uppercase tracking-[0.16em] text-[#f5ead4]">
                  {interactTarget.title}
                </span>
                <span className="px-2 py-0.5 bg-[#1b1513] border border-[#b48f55]/80 text-[9.5px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.16em] text-[#fcecc8]">
                  {isTouchMode ? interactTarget.verb : `[E / Space] ${interactTarget.verb}`}
                </span>
              </div>
            </button>
          )
        )}

        {/* Quiet auto-fading desktop controls hint */}
        {!isTouchMode && !(isMega && (layout.megaDepth ?? 0) > 0) && (
          isMega ? (
            <div
              className="transition-opacity duration-700 text-[9.5px] font-mono uppercase tracking-[0.16em] text-[#64748b] bg-[#0a0e13]/75 px-3 py-0.5 border border-[#1e293b]"
              style={{ opacity: hasMovedOnce && isPointerLocked ? 0 : hasMovedOnce ? 0.45 : 0.9 }}
            >
              {isMegaArmed ? 'LMB FIRE // RMB ADS // ' : ''}WASD MOVE // SHIFT SPRINT // SPACE JUMP // {isPointerLocked ? 'MOUSE LOOK (ESC)' : 'CLICK/DRAG LOOK'} // E INTERACT //{' '}
              {nachtTestActive ? 'R RELOAD // Q/1-2 WEAPON // TAB STATS // M MINIMAP' : 'M AUX'}
            </div>
          ) : (
            <div
              className="transition-opacity duration-700 text-[9.5px] font-['Cinzel',_serif] uppercase tracking-[0.2em] text-[#b4a48f]/75 bg-[#090708]/55 px-3 py-0.5 border border-[#4a3c2d]/40"
              style={{ opacity: hasMovedOnce && isPointerLocked ? 0 : hasMovedOnce ? 0.45 : 0.9 }}
            >
              WASD Move · Shift Sprint · {isPointerLocked ? 'Mouse Look (ESC Free)' : 'Click/Drag Look'} · E Interact · M Map
            </div>
          )
        )}
      </div>
    </>
  );
}
