import React from 'react';
import type { FpsGame } from './fpsGame';

/** Downed in co-op: how long is left, and who is being lifted. */
export function NachtDowned({ game }: { game: FpsGame }) {
  const { coopCombatHud, isMega, nachtTestActive } = game;

  return (
    <>
      {isMega && nachtTestActive && (coopCombatHud.downed || coopCombatHud.dead || coopCombatHud.reviveTargetName) && (
        <div
          data-testid="nacht-downed-hud"
          className="absolute left-1/2 bottom-[24%] -translate-x-1/2 z-40 pointer-events-none flex flex-col items-center gap-2 font-mono"
        >
          {coopCombatHud.downed && (
            <div className="px-4 py-2 bg-[#1a0505]/92 border border-[#ef4444] shadow-[0_0_24px_rgba(239,68,68,0.55)] flex flex-col items-center gap-1.5 min-w-[260px]">
              <div className="text-xs font-black tracking-[0.22em] text-[#fca5a5]">
                DOWNED // BLEEDING OUT ({Math.ceil(coopCombatHud.bleedTimer)}s)
              </div>
              <div className="w-full h-2 bg-[#2b0909] border border-[#7f1d1d] overflow-hidden">
                <div
                  className="h-full bg-[#ef4444]"
                  style={{ width: `${Math.max(0, Math.min(100, (coopCombatHud.bleedTimer / 30) * 100)).toFixed(1)}%` }}
                />
              </div>
            </div>
          )}
          {coopCombatHud.dead && (
            <div className="px-4 py-2 bg-[#0a0e13]/92 border border-[#64748b] text-xs font-black tracking-[0.2em] text-[#cbd5e1]">
              KIA // REDEPLOYING NEXT ROUND
            </div>
          )}
          {!coopCombatHud.downed && !coopCombatHud.dead && coopCombatHud.reviveTargetName && (
            <div className="px-4 py-2 bg-[#0a0e13]/92 border border-[#34d399] shadow-[0_0_20px_rgba(52,211,153,0.45)] flex flex-col items-center gap-1.5 min-w-[240px]">
              <div className="text-xs font-black tracking-[0.18em] text-[#6ee7b7]">
                HOLD [E] TO REVIVE {coopCombatHud.reviveTargetName}
              </div>
              {coopCombatHud.reviveProgress > 0.01 && (
                <div className="w-full h-2 bg-[#052e16] border border-[#059669] overflow-hidden">
                  <div
                    className="h-full bg-[#34d399]"
                    style={{ width: `${Math.min(100, coopCombatHud.reviveProgress * 100).toFixed(1)}%` }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}

/** Double points and insta-kill, running out. */
export function NachtPowerUps({ game }: { game: FpsGame }) {
  const { isMega, isTouchMode, nachtGameOver, nachtHud, nachtTestActive } = game;

  return (
    <>
      {isMega && nachtTestActive && !nachtGameOver && (nachtHud.doublePointsTimer > 0.05 || nachtHud.instaKillTimer > 0.05) && (
        <div
          data-testid="nacht-powerups-hud"
          className={`absolute left-1/2 -translate-x-1/2 z-20 pointer-events-none flex items-center gap-2 font-mono ${
            isTouchMode ? 'bottom-[148px]' : 'bottom-5'
          }`}
        >
          {nachtHud.doublePointsTimer > 0.05 && (
            <div
              className={`px-3 py-1 bg-[#451a03]/90 border border-[#fbbf24] text-[#fde047] text-[10.5px] font-black uppercase tracking-[0.16em] shadow-[0_0_16px_rgba(251,191,36,0.45)] ${
                nachtHud.doublePointsTimer < 5 ? 'animate-pulse' : ''
              }`}
            >
              2X DOUBLE POINTS // {Math.ceil(nachtHud.doublePointsTimer)}S
            </div>
          )}
          {nachtHud.instaKillTimer > 0.05 && (
            <div
              className={`px-3 py-1 bg-[#450a0a]/90 border border-[#ef4444] text-[#fca5a5] text-[10.5px] font-black uppercase tracking-[0.16em] shadow-[0_0_16px_rgba(239,68,68,0.45)] ${
                nachtHud.instaKillTimer < 5 ? 'animate-pulse' : ''
              }`}
            >
              INSTA-KILL // {Math.ceil(nachtHud.instaKillTimer)}S
            </div>
          )}
        </div>
      )}
    </>
  );
}

/** The wave number at the bottom right. */
export function NachtWaveCounter({ game }: { game: FpsGame }) {
  const { isMega, isTouchMode, nachtGameOver, nachtHud, nachtTestActive } = game;

  return (
    <>
      {isMega && nachtTestActive && !nachtGameOver && (() => {
        const isHoundBanner = nachtHud.isHoundWave;
        const isIntermission = nachtHud.wavePhase === 'INTERMISSION';
        const isIntro = nachtHud.wavePhase === 'INTRO';
        const accentHex = isHoundBanner ? '#f59e0b' : '#ef4444';
        const phaseNote = isIntro
          ? `DEPLOY ${Math.max(0.1, nachtHud.phaseTimer).toFixed(1)}S`
          : isIntermission
            ? `NEXT ${Math.max(0.1, nachtHud.phaseTimer).toFixed(1)}S`
            : isHoundBanner
              ? 'HOUND SURGE'
              : '';
        return (
          <div
            data-testid="nacht-wave-hud"
            className={`absolute right-4 z-20 pointer-events-none font-mono bg-[#0a0e13]/92 border border-[#334155] border-r-2 shadow-[0_8px_24px_rgba(0,0,0,0.85)] text-right ${
              isTouchMode ? 'bottom-[140px] px-3 py-2 min-w-[110px]' : 'bottom-4 px-4 py-2.5 min-w-[126px]'
            }`}
            style={{ borderRightColor: accentHex }}
          >
            <div className="flex items-center justify-end gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#94a3b8]">
                WAVE
              </span>
              {phaseNote && (
                <span
                  className={`text-[8.5px] font-bold uppercase tracking-[0.14em] px-1.5 py-0.5 border ${
                    isIntermission
                      ? 'bg-[#052e16]/85 border-[#22c55e] text-[#86efac]'
                      : isHoundBanner
                        ? 'bg-[#451a03]/85 border-[#f59e0b] text-[#fcd34d] animate-pulse'
                        : 'bg-[#450a0a]/85 border-[#dc2626] text-[#fca5a5]'
                  }`}
                >
                  {phaseNote}
                </span>
              )}
            </div>
            <div
              className="text-5xl sm:text-6xl font-black leading-none tracking-[0.04em] my-1"
              style={{
                color: accentHex,
                textShadow: `0 0 18px ${isHoundBanner ? 'rgba(245,158,11,0.55)' : 'rgba(239,68,68,0.55)'}`,
              }}
            >
              {nachtHud.roundBadge}
            </div>
            <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#64748b]">
              [TAB] STATS
            </div>
          </div>
        );
      })()}
    </>
  );
}

/** The banner between waves. */
export function NachtBanner({ game }: { game: FpsGame }) {
  const { isMega, nachtGameOver, nachtHud, nachtTestActive } = game;

  return (
    <>
      {isMega && nachtTestActive && nachtHud.bannerTimer > 0.05 && !nachtGameOver && (() => {
        const op = Math.min(1, nachtHud.bannerTimer / 0.6);
        const isClear = nachtHud.bannerTone === 'CLEAR';
        const isHound = nachtHud.bannerTone === 'HOUND';
        const borderHex = isClear ? '#22d3ee' : isHound ? '#f59e0b' : '#ef4444';
        const titleColor = isClear ? '#67e8f9' : isHound ? '#fbbf24' : '#f87171';
        return (
          <div
            data-testid="nacht-round-banner"
            className="absolute top-6 left-1/2 -translate-x-1/2 z-20 pointer-events-none font-mono"
            style={{ opacity: op }}
          >
            <div
              className="px-5 py-2 bg-[#070a0f]/92 border border-[#334155] border-y-2 text-center shadow-[0_8px_28px_rgba(0,0,0,0.88)]"
              style={{ borderTopColor: borderHex, borderBottomColor: borderHex }}
            >
              <div
                className="text-sm sm:text-base font-black uppercase tracking-[0.26em]"
                style={{ color: titleColor }}
              >
                {nachtHud.bannerText}
              </div>
              {nachtHud.bannerSub && (
                <div className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-[#cbd5e1] mt-0.5">
                  {nachtHud.bannerSub}
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </>
  );
}
