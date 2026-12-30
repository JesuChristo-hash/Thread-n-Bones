import React from 'react';
import { NACHT_PERK_DEFS } from '../../data/dungeonLayouts';
import { WEAPON_DEFS, type MegaWeaponId } from '../../data/megaWeapons';
import { NACHT_PAP_NAMES } from '../../utils/nachtMode';
import type { FpsGame } from './fpsGame';

/** The visor starting up, the red closing in as health falls, the green of mending and the flash of a nuke. */
export function ScreenTints({ game }: { game: FpsGame }) {
  const { isMega, isMegaCritical, maxHpHud, megaHudCombat, nachtHud, nachtTestActive } = game;

  return (
    <>
      {isMega && (megaHudCombat.equipBoot ?? 0) > 0.02 && (() => {
        const bootT = 1 - Math.max(0, Math.min(1, (megaHudCombat.equipBoot ?? 0) / 1.25));
        const edgeAlpha = Math.sin(bootT * Math.PI) * 0.42;
        return (
          <div
            className="absolute inset-0 z-30 pointer-events-none overflow-hidden"
            style={{
              boxShadow: `inset 0 0 95px rgba(56, 189, 248, ${edgeAlpha.toFixed(3)})`,
            }}
          >
            <div
              className="absolute left-0 right-0 h-[2px] bg-[#7dd3fc]/80"
              style={{
                top: `${(bootT * 110 - 5).toFixed(1)}%`,
                boxShadow: '0 0 18px rgba(56, 189, 248, 0.85)',
                opacity: Math.max(0, 1 - Math.abs(bootT - 0.5) * 1.85),
              }}
            />
          </div>
        );
      })()}

      {/* Halo/CoD Hybrid Combat Vignette (persistent crimson tunnel on vital loss + impact spike + cyan shield recharge shimmer) */}
      {isMega && (megaHudCombat.hurtFlash > 0.02 || megaHudCombat.hp < maxHpHud) && (() => {
        const missing = Math.max(0, Math.min(1, (maxHpHud - megaHudCombat.hp) / maxHpHud));
        const critPulse = isMegaCritical ? 0.16 : 0;
        const redAlpha = Math.min(0.88, Math.max(megaHudCombat.hurtFlash * 0.65, missing * 0.62 + critPulse));
        const spread = Math.round(90 + missing * 80 + megaHudCombat.hurtFlash * 42);
        return (
          <div
            className={`absolute inset-0 z-30 pointer-events-none ${isMegaCritical ? 'animate-pulse' : ''}`}
            style={{
              boxShadow: `inset 0 0 ${spread}px rgba(185, 28, 28, ${redAlpha.toFixed(3)})`,
            }}
          />
        );
      })()}
      {isMega && !nachtTestActive && megaHudCombat.hpRegenerating && megaHudCombat.shield < 100 && (
        <div
          className="absolute inset-0 z-30 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 70px rgba(56, 189, 248, 0.16)',
          }}
        />
      )}
      {isMega && nachtTestActive && nachtHud.nukeFlash > 0.02 && (
        <div
          className="absolute inset-0 z-30 pointer-events-none"
          style={{
            backgroundColor: `rgba(255, 250, 224, ${(Math.min(1, nachtHud.nukeFlash) * 0.58).toFixed(3)})`,
          }}
        />
      )}
    </>
  );
}

/** The arc that shows where a blow came from. */
export function HurtArc({ game }: { game: FpsGame }) {
  const { isMega, megaHudCombat } = game;

  return (
    <>
      {isMega && megaHudCombat.hurtDirAlpha > 0.04 && (
        <div
          className="absolute left-1/2 top-1/2 w-[148px] h-[148px] z-30 pointer-events-none"
          style={{
            opacity: Math.min(1, megaHudCombat.hurtDirAlpha),
            transform: `translate(-50%, -50%) rotate(${megaHudCombat.hurtRelAngle.toFixed(1)}deg)`,
            filter: 'drop-shadow(0 0 6px rgba(239, 68, 68, 0.9))',
          }}
        >
          <svg viewBox="0 0 148 148" className="w-full h-full">
            <path
              d="M 46 14 A 62 62 0 0 1 102 14"
              fill="none"
              stroke="#ef4444"
              strokeWidth="4"
              strokeLinecap="butt"
            />
            <polygon points="74,4 68,12 80,12" fill="#fca5a5" />
          </svg>
        </div>
      )}
    </>
  );
}

/** Shield, health, weapon and, in Nacht, points and the squad. */
export function VitalsHud({ game }: { game: FpsGame }) {
  const {
    ARC_LANCE_MAX_CHARGE, combatRangeActive, coopCombatHud, hudCorners, isMega, isMegaArmed,
    isMegaCritical, isMegaRegen, isTouchMode, layout, maxHpHud, megaHudCombat, megaPanelAccent,
    nachtGameOver, nachtHud, nachtTestActive,
  } = game;

  return (
    <>
      {isMega && (isMegaArmed || combatRangeActive || nachtTestActive || megaHudCombat.hp < maxHpHud || (!nachtTestActive && megaHudCombat.shield < 100)) && (() => {
        const bootFrac =
          isMegaArmed && (megaHudCombat.equipBoot ?? 0) > 0.02
            ? Math.max(0, Math.min(1, 1 - (megaHudCombat.equipBoot ?? 0) / 1.15))
            : 1;
        const shownShield = Math.round(megaHudCombat.shield * bootFrac);
        const shownHp = Math.round(megaHudCombat.hp * bootFrac);
        const shownCharge = Math.round(megaHudCombat.charge * bootFrac);
        const isShieldDepleted = megaHudCombat.shield <= 0;
        const isShieldLow = megaHudCombat.shield > 0 && megaHudCombat.shield <= 25;
        const shieldColor = isMegaRegen
          ? '#38bdf8'
          : isShieldLow
            ? '#f59e0b'
            : '#7dd3fc';
        const vitalColor = isMegaCritical
          ? '#ef4444'
          : megaHudCombat.hp < Math.round(maxHpHud * 0.7)
            ? '#f59e0b'
            : '#4ade80';
        const nachtPanelAccent = isMegaCritical
          ? '#ef4444'
          : isMegaRegen
            ? '#4ade80'
            : '#38bdf8';
        return (
          <div
            className={`absolute left-4 z-20 pointer-events-none flex flex-col items-start gap-1.5 ${
              isTouchMode ? 'bottom-[140px]' : 'bottom-4'
            }`}
          >
            {/* Nacht Points & Floating Delta Stack */}
            {nachtTestActive && !nachtGameOver && (
              <div data-testid="nacht-points-hud" className="relative flex items-center gap-2 font-mono">
                <div className="px-3 py-1 bg-[#0a0e13]/92 border border-[#334155] border-l-2 border-l-[#fbbf24] shadow-[0_6px_18px_rgba(0,0,0,0.85)] flex items-baseline gap-2">
                  <span className="text-[9.5px] font-bold tracking-[0.2em] text-[#94a3b8]">PTS</span>
                  <span className="text-xl font-black leading-none tracking-[0.06em] text-[#fbbf24]">
                    {nachtHud.points.toLocaleString()}
                  </span>
                  {nachtHud.doublePointsTimer > 0.05 && (
                    <span className="text-[9px] font-black px-1 py-0.5 bg-[#78350f]/90 border border-[#fbbf24] text-[#fef08a]">
                      2X
                    </span>
                  )}
                </div>
                <div
                  data-testid="nacht-tactical-hud"
                  className="px-2.5 py-1 bg-[#0a0e13]/92 border border-[#334155] flex items-center gap-2.5 text-[10px] font-bold tracking-[0.12em] text-[#cbd5e1]"
                >
                  <span className={coopCombatHud.grenades > 0 ? 'text-[#fb923c]' : 'text-[#64748b]'}>
                    [G/M5] FRAG x{coopCombatHud.grenades}
                  </span>
                  <span className="text-[#475569]">|</span>
                  <span className="text-[#38bdf8]">[V/M4] MELEE</span>
                </div>
                {nachtHud.pointPopups.length > 0 && (
                  <div className="flex flex-col-reverse gap-0.5">
                    {nachtHud.pointPopups.map((p) => {
                      const alpha = Math.max(0, Math.min(1, p.timer / 0.45));
                      const isPos = p.delta >= 0;
                      return (
                        <div
                          key={p.id}
                          className={`text-[11px] font-black tracking-[0.08em] whitespace-nowrap drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] ${
                            isPos ? 'text-[#fde047]' : 'text-[#f87171]'
                          }`}
                          style={{ opacity: alpha }}
                        >
                          {isPos ? `+${p.delta}` : p.delta}
                          {p.label ? ` ${p.label}` : ''}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Nacht Active Cyber-Perks Bar */}
            {nachtTestActive && !nachtGameOver && NACHT_PERK_DEFS.some((pk) => nachtHud.perks[pk.id]) && (
              <div data-testid="nacht-perks-hud" className="flex items-center gap-1.5 font-mono">
                {NACHT_PERK_DEFS.filter((pk) => nachtHud.perks[pk.id]).map((pk) => (
                  <div
                    key={pk.id}
                    className="px-2 py-0.5 bg-[#0a0e13]/92 border text-[9.5px] font-black uppercase tracking-[0.16em]"
                    style={{
                      borderColor: pk.color,
                      color: pk.color,
                      boxShadow: `0 0 10px ${pk.color}44`,
                    }}
                  >
                    {pk.shortTag}
                  </div>
                ))}
              </div>
            )}

            <div
              data-testid="mega-combat-hud"
              className={`relative font-mono bg-[#0a0e13]/92 border border-[#334155] border-l-2 shadow-[0_8px_24px_rgba(0,0,0,0.85)] transition-opacity duration-200 ${
                isTouchMode ? 'px-2.5 py-1.5 min-w-[196px]' : 'px-3 py-2 min-w-[218px]'
              }`}
              style={{
                borderLeftColor: nachtTestActive ? nachtPanelAccent : megaPanelAccent,
                opacity: isMegaArmed ? 0.25 + bootFrac * 0.75 : 1,
              }}
            >
              {hudCorners}
              {/* Regenerating Energy Shield Bar (disabled in Nacht) */}
              {!nachtTestActive && (
                <>
                  <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[#94a3b8] mb-0.5">
                    <span className={isMegaRegen ? 'text-[#38bdf8]' : isShieldDepleted ? 'text-[#ef4444] font-bold' : isShieldLow ? 'text-[#f59e0b] font-bold' : ''}>
                      {isMegaRegen ? 'SHIELD // RECHARGING' : isShieldDepleted ? 'SHIELD // DEPLETED' : 'SHIELD'}
                    </span>
                    <span
                      className={
                        isShieldDepleted
                          ? 'text-[#ef4444] font-bold'
                          : isMegaRegen
                            ? 'text-[#7dd3fc] font-bold'
                            : isShieldLow
                              ? 'text-[#f59e0b] font-bold'
                              : 'text-[#bae6fd]'
                      }
                    >
                      {shownShield}%
                    </span>
                  </div>
                  <div className="relative w-full h-1.5 bg-[#16202c] mb-1.5 overflow-hidden border border-[#1e293b]">
                    <div
                      className="h-full transition-all duration-100"
                      style={{
                        width: `${shownShield}%`,
                        backgroundColor: shieldColor,
                        boxShadow: isMegaRegen ? '0 0 10px rgba(56, 189, 248, 0.75)' : 'none',
                      }}
                    />
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(90deg, transparent, transparent 18px, rgba(10,14,19,0.65) 18px, rgba(10,14,19,0.65) 20px)',
                      }}
                    />
                  </div>
                </>
              )}

              {/* Suit Vital / Health Bar */}
              <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[#94a3b8] mb-0.5">
                <span
                  className={
                    isMegaCritical
                      ? 'text-[#ef4444] font-bold animate-pulse'
                      : nachtTestActive && isMegaRegen
                        ? 'text-[#4ade80] font-bold'
                        : ''
                  }
                >
                  {nachtTestActive
                    ? isMegaCritical
                      ? 'HEALTH // CRITICAL'
                      : isMegaRegen
                        ? 'HEALTH // RECOVERING'
                        : 'HEALTH'
                    : isMegaCritical
                      ? 'VITAL // CRITICAL'
                      : 'VITAL'}
                </span>
                <span
                  className={
                    isMegaCritical
                      ? 'text-[#ef4444] font-bold animate-pulse'
                      : megaHudCombat.hp < Math.round(maxHpHud * 0.7)
                        ? 'text-[#f59e0b] font-bold'
                        : 'text-[#e2e8f0]'
                  }
                >
                  {nachtTestActive && maxHpHud > 100 ? `${shownHp} / ${maxHpHud}` : `${shownHp}%`}
                </span>
              </div>
              <div className="relative w-full h-1.5 bg-[#16202c] mb-2 overflow-hidden border border-[#1e293b]">
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${Math.min(100, (shownHp / Math.max(1, maxHpHud)) * 100)}%`,
                    backgroundColor: vitalColor,
                    boxShadow: isMegaCritical
                      ? '0 0 8px rgba(239, 68, 68, 0.65)'
                      : nachtTestActive && isMegaRegen
                        ? '0 0 8px rgba(74, 222, 128, 0.55)'
                        : 'none',
                  }}
                />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(90deg, transparent, transparent 18px, rgba(10,14,19,0.65) 18px, rgba(10,14,19,0.65) 20px)',
                  }}
                />
              </div>

              {nachtTestActive && nachtHud.packAPunchPhase !== 'IDLE' && nachtHud.weapons.length === 1 ? (
                <div className="flex items-center justify-between gap-3 text-[9.5px] tracking-[0.12em]">
                  <span className="text-[#e879f9] font-bold animate-pulse">
                    {nachtHud.packAPunchPhase === 'READY' ? 'OVERCLOCK READY' : 'FORGING WEAPON'}
                  </span>
                  <span className="text-[#f0abfc]">
                    {nachtHud.packAPunchPhase === 'READY' ? '[E] CLAIM AT BENCH' : 'STAND BY'}
                  </span>
                </div>
              ) : isMegaArmed ? (
                <>
                  {(() => {
                    const curHudWid = (megaHudCombat.weaponId ?? 'ARC_LANCE') as MegaWeaponId;
                    const hudDef = WEAPON_DEFS[curHudWid];
                    const isUpgradedWid = nachtTestActive && Boolean(nachtHud.upgradedWeapons[curHudWid]);
                    const hudDispName = isUpgradedWid ? NACHT_PAP_NAMES[curHudWid] : hudDef.hudName;
                    const maxC = Math.max(1, megaHudCombat.maxCharge ?? hudDef.maxAmmo);
                    const heatDur = Math.max(0.1, megaHudCombat.overheatDuration ?? hudDef.reloadSec);
                    const isManualVent = Boolean(megaHudCombat.overheated && megaHudCombat.manualVent);
                    const chargeRatio = megaHudCombat.charge / maxC;
                    const barPct = isManualVent
                      ? Math.max(0, Math.min(100, (1 - megaHudCombat.overheatTimer / heatDur) * 100))
                      : Math.max(0, Math.min(100, (megaHudCombat.overheatTimer / heatDur) * 100));
                    const cellCount = Math.min(12, Math.ceil(maxC / 2));
                    const useMagReserve = nachtTestActive;
                    return (
                      <>
                        <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[#94a3b8] mb-1">
                          <span
                            className={
                              isManualVent
                                ? 'text-[#38bdf8] font-bold'
                                : megaHudCombat.overheated
                                  ? 'text-[#ef4444] font-bold animate-pulse'
                                  : isUpgradedWid
                                    ? 'text-[#f0abfc] font-bold'
                                    : ''
                            }
                          >
                            {isManualVent
                              ? `${useMagReserve || !hudDef.usesOverheat ? 'RELOAD' : 'VENTING'} ${megaHudCombat.overheatTimer.toFixed(1)}S`
                              : megaHudCombat.overheated
                                ? `OVERHEAT ${megaHudCombat.overheatTimer.toFixed(1)}S`
                                : (
                                  <>
                                    {hudDispName}
                                    {isUpgradedWid && (
                                      <span className="ml-1.5 px-1 py-[1px] bg-[#581c87]/90 border border-[#e879f9] text-[8px] text-[#fdf4ff]">
                                        MK.II
                                      </span>
                                    )}
                                  </>
                                )}
                          </span>
                          <span
                            className={
                              isManualVent
                                ? 'text-[#7dd3fc] font-bold'
                                : megaHudCombat.overheated
                                  ? 'text-[#fca5a5] font-bold'
                                  : megaHudCombat.charge <= 2
                                    ? 'text-[#ef4444] font-bold animate-pulse'
                                    : chargeRatio < 0.5
                                      ? 'text-[#f59e0b] font-bold'
                                      : isUpgradedWid
                                        ? 'text-[#e879f9] font-bold'
                                        : 'text-[#38bdf8] font-bold'
                            }
                          >
                            {isManualVent
                              ? useMagReserve
                                ? 'RELOADING'
                                : 'PURGING'
                              : megaHudCombat.overheated
                                ? 'VENTING'
                                : useMagReserve
                                  ? `${shownCharge} / ${nachtHud.activeReserve}`
                                  : `${shownCharge}/${maxC}`}
                          </span>
                        </div>
                        {megaHudCombat.overheated ? (
                          <div
                            className={`relative w-full h-2.5 bg-[#1e293b] border overflow-hidden ${
                              isManualVent ? 'border-[#0284c7]/80' : 'border-[#7f1d1d]/80'
                            }`}
                          >
                            <div
                              className={`h-full transition-all duration-75 ${isManualVent ? 'bg-[#38bdf8]' : 'bg-[#ef4444]'}`}
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                        ) : (
                          <div className="flex gap-1">
                            {Array.from({ length: cellCount }, (_, cellIdx) => {
                              const pipVal = (shownCharge * cellCount * 2) / Math.max(1, maxC);
                              const litA = maxC === cellCount * 2 ? shownCharge >= cellIdx * 2 + 1 : pipVal >= cellIdx * 2 + 1;
                              const litB = maxC === cellCount * 2 ? shownCharge >= cellIdx * 2 + 2 : pipVal >= cellIdx * 2 + 2;
                              const cellHex =
                                chargeRatio >= 0.5
                                  ? isUpgradedWid
                                    ? '#e879f9'
                                    : '#38bdf8'
                                  : chargeRatio >= 0.25
                                    ? '#f59e0b'
                                    : '#ef4444';
                              const cellGlow =
                                chargeRatio >= 0.5
                                  ? isUpgradedWid
                                    ? '0 0 6px rgba(232, 121, 249, 0.7)'
                                    : '0 0 6px rgba(56, 189, 248, 0.65)'
                                  : chargeRatio >= 0.25
                                    ? '0 0 6px rgba(245, 158, 11, 0.55)'
                                    : '0 0 6px rgba(239, 68, 68, 0.65)';
                              const lowPulse = megaHudCombat.charge <= 2 ? 'animate-pulse' : '';
                              return (
                                <div
                                  key={cellIdx}
                                  className="flex-1 p-[2px] bg-[#06090d] border border-[#334155] flex gap-[2px] h-2.5"
                                >
                                  <span
                                    className={`flex-1 h-full ${litA ? lowPulse : ''}`}
                                    style={{
                                      backgroundColor: litA ? cellHex : '#1e293b',
                                      boxShadow: litA ? cellGlow : 'none',
                                    }}
                                  />
                                  <span
                                    className={`flex-1 h-full ${litB ? lowPulse : ''}`}
                                    style={{
                                      backgroundColor: litB ? cellHex : '#1e293b',
                                      boxShadow: litB ? cellGlow : 'none',
                                    }}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </>
                    );
                  })()}
                </>
              ) : (
                <div className="flex items-center justify-between gap-3 text-[9.5px] tracking-[0.12em]">
                  <span className="text-[#64748b]">SIDEARM // UNARMED</span>
                  <span className="text-[#94a3b8]">
                    {layout.id === 'mega-nacht-test' ? 'SEE WALL MOUNT' : 'FIND A LOCKER'}
                  </span>
                </div>
              )}

              {nachtTestActive && (
                <div className="flex items-center gap-1 mt-1.5 text-[8.5px] tracking-[0.12em]">
                  {Array.from({ length: 2 }, (_, slotIdx) => {
                    const slotWid = nachtHud.weapons[slotIdx];
                    const active = slotIdx === nachtHud.activeWeaponSlot && Boolean(slotWid);
                    const sDef = slotWid ? WEAPON_DEFS[slotWid] : null;
                    const sPap = Boolean(slotWid && nachtHud.upgradedWeapons[slotWid]);
                    const sLabel = slotWid ? (sPap ? NACHT_PAP_NAMES[slotWid] : sDef?.hudName) : null;
                    return (
                      <div
                        key={slotIdx}
                        className={`flex-1 px-1.5 py-0.5 border truncate ${
                          active
                            ? sPap
                              ? 'bg-[#3b0764]/80 border-[#e879f9] text-[#fdf4ff] font-bold'
                              : 'bg-[#082f49]/80 border-[#38bdf8] text-[#e0f2fe] font-bold'
                            : sLabel
                              ? sPap
                                ? 'bg-[#1e0a2e]/85 border-[#9333ea]/70 text-[#e879f9]'
                                : 'bg-[#06090d]/90 border-[#334155] text-[#94a3b8]'
                              : 'bg-[#06090d]/50 border-[#1e293b] text-[#475569]'
                        }`}
                      >
                        [{slotIdx + 1}] {sLabel ?? 'EMPTY'}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="border-t border-[#1e293b] pt-1 mt-1.5 flex items-center justify-between text-[9px] tracking-[0.14em]">
                <span>
                  {isMegaArmed ? (
                    nachtTestActive ? (
                      megaHudCombat.overheated || megaHudCombat.manualVent ? (
                        <span className="text-[#38bdf8] font-bold">RELOADING</span>
                      ) : megaHudCombat.charge === 0 && nachtHud.activeReserve === 0 ? (
                        <span className="text-[#ef4444] font-bold animate-pulse">OUT OF AMMO</span>
                      ) : megaHudCombat.charge === 0 ? (
                        <span className="text-[#f59e0b] font-bold animate-pulse">[R] RELOAD</span>
                      ) : megaHudCombat.charge <= 2 && nachtHud.activeReserve === 0 ? (
                        <span className="text-[#ef4444] font-bold">AMMO LOW</span>
                      ) : megaHudCombat.charge < (megaHudCombat.maxCharge ?? 10) && nachtHud.activeReserve > 0 ? (
                        <span className="text-[#7dd3fc]">[R] RELOAD</span>
                      ) : (
                        <span className="text-[#38bdf8]">READY</span>
                      )
                    ) : megaHudCombat.graceTimer > 0.05 ? (
                      <span className="text-[#fbbf24]">GRACE {megaHudCombat.graceTimer.toFixed(1)}S</span>
                    ) : megaHudCombat.overheated && megaHudCombat.manualVent ? (
                      <span className="text-[#38bdf8] font-bold">PURGING</span>
                    ) : megaHudCombat.overheated ? (
                      <span className="text-[#ef4444] font-bold animate-pulse">OVERHEAT</span>
                    ) : megaHudCombat.charge <= 3 ? (
                      <span className="text-[#f59e0b] font-bold">CAP LOW // [R]</span>
                    ) : megaHudCombat.charge < (megaHudCombat.maxCharge ?? ARC_LANCE_MAX_CHARGE) ? (
                      <span className="text-[#7dd3fc]">[R] VENT</span>
                    ) : (
                      <span className="text-[#38bdf8]">CAP READY</span>
                    )
                  ) : (
                    <span className="text-[#64748b]">STANDBY</span>
                  )}
                </span>
                {nachtTestActive ? (
                  nachtHud.weapons.length > 1 ? (
                    <span className="text-[#94a3b8]">[Q] SWAP</span>
                  ) : (
                    <span className="text-[#64748b]">SLOT 1/2</span>
                  )
                ) : (
                  megaHudCombat.hostilesTotal > 0 && (
                    <span>
                      {megaHudCombat.hostilesAlive === 0 ? (
                        <span className="text-[#4ade80] font-bold">CLEAR</span>
                      ) : (
                        <span className="text-[#94a3b8]">
                          HOSTILES <span className="text-[#e2e8f0]">{megaHudCombat.hostilesAlive}/{megaHudCombat.hostilesTotal}</span>
                        </span>
                      )}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
