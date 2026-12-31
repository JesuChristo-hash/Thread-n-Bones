import React from 'react';
import { NACHT_PERK_DEFS, getNachtMapConfig } from '../../data/dungeonLayouts';
import { WEAPON_DEFS } from '../../data/megaWeapons';
import { createMegaEnemyAiMap } from '../../utils/megaCombat';
import { NACHT_PAP_NAMES, addNachtPoints, formatNachtRoundBadge, unlockNachtDoor } from '../../utils/nachtMode';
import type { FpsGame } from './fpsGame';
import { PROMPT_KEY_DIRTY } from './fpsGeo';

/** The scoreboard on Tab, which pauses nothing. */
export function NachtScoreboard({ game }: { game: FpsGame }) {
  const { isMega, layout, nachtGameOver, nachtHud, nachtStatsOpen, nachtTestActive } = game;

  return (
    <>
      {isMega && nachtTestActive && nachtStatsOpen && !nachtGameOver && (() => {
        const hsPct = nachtHud.kills > 0 ? Math.round((nachtHud.headshots / nachtHud.kills) * 100) : 0;
        const mapCfg = getNachtMapConfig(layout.nachtMapId);
        const zoneList = [
          { label: mapCfg.zoneLabels?.SPAWN ?? 'SPAWN HALL', open: true },
          { label: mapCfg.zoneLabels?.HELP_ROOM ?? 'HELP ROOM', open: nachtHud.unlockedZones.HELP_ROOM },
          { label: mapCfg.zoneLabels?.UPSTAIRS ?? '2F UPPER', open: nachtHud.unlockedZones.UPSTAIRS },
        ];
        return (
          <div
            data-testid="nacht-stats-overlay"
            className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center p-4 font-mono select-none"
          >
            <div className="w-full max-w-lg bg-[#070b10]/88 border border-[#334155] border-t-2 border-t-[#ef4444] p-4 shadow-[0_0_36px_rgba(0,0,0,0.92)]">
              <div className="flex items-baseline justify-between gap-3 border-b border-[#1e293b] pb-2 mb-3">
                <div>
                  <div className="text-[9.5px] font-bold uppercase tracking-[0.22em] text-[#ef4444]">
                    {mapCfg.name}
                  </div>
                  <h3 className="text-base font-black uppercase tracking-[0.18em] text-[#f8fafc] mt-0.5">
                    COMBAT TELEMETRY — WAVE {nachtHud.roundBadge}
                  </h3>
                </div>
                <div className="text-right">
                  <div className="text-[9px] tracking-[0.16em] text-[#64748b]">FLOOR</div>
                  <div className="text-xs font-black text-[#38bdf8]">
                    {mapCfg.floorLabels?.[nachtHud.curFloor === 2 ? 1 : 0] ??
                      (nachtHud.curFloor === 2 ? '2F UPPER' : '1F GROUND')}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs mb-3">
                <div className="bg-[#05080c]/90 border border-[#1e293b] px-2.5 py-2">
                  <div className="text-[9px] tracking-[0.15em] text-[#64748b]">POINTS</div>
                  <div className="text-base font-black text-[#fbbf24] mt-0.5">
                    {nachtHud.points.toLocaleString()}
                  </div>
                </div>
                <div className="bg-[#05080c]/90 border border-[#1e293b] px-2.5 py-2">
                  <div className="text-[9px] tracking-[0.15em] text-[#64748b]">TOTAL EARNED</div>
                  <div className="text-base font-black text-[#fde68a] mt-0.5">
                    {nachtHud.totalPointsEarned.toLocaleString()}
                  </div>
                </div>
                <div className="bg-[#05080c]/90 border border-[#1e293b] px-2.5 py-2">
                  <div className="text-[9px] tracking-[0.15em] text-[#64748b]">REMAINING</div>
                  <div className="text-base font-black text-[#ef4444] mt-0.5">
                    {nachtHud.remaining}
                  </div>
                </div>
                <div className="bg-[#05080c]/90 border border-[#1e293b] px-2.5 py-2">
                  <div className="text-[9px] tracking-[0.15em] text-[#64748b]">KILLS</div>
                  <div className="text-base font-black text-[#38bdf8] mt-0.5">
                    {nachtHud.kills}
                  </div>
                </div>
                <div className="bg-[#05080c]/90 border border-[#1e293b] px-2.5 py-2">
                  <div className="text-[9px] tracking-[0.15em] text-[#64748b]">HEADSHOTS</div>
                  <div className="text-base font-black text-[#fbbf24] mt-0.5">
                    {nachtHud.headshots}{' '}
                    <span className="text-[10px] text-[#94a3b8]">({hsPct}%)</span>
                  </div>
                </div>
                <div className="bg-[#05080c]/90 border border-[#1e293b] px-2.5 py-2">
                  <div className="text-[9px] tracking-[0.15em] text-[#64748b]">BEST WAVE</div>
                  <div className="text-base font-black text-[#cbd5e1] mt-0.5">
                    WAVE {formatNachtRoundBadge(nachtHud.bestRound)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-2.5 text-[10.5px]">
                <div className="bg-[#05080c]/90 border border-[#1e293b] px-3 py-2 flex items-center justify-between">
                  <span className="tracking-[0.15em] text-[#64748b]">BARRICADES</span>
                  <span className="font-black text-[#e2e8f0]">{nachtHud.barriersRepaired}</span>
                </div>
                <div className="bg-[#05080c]/90 border border-[#1e293b] px-3 py-2 flex items-center justify-between">
                  <span className="tracking-[0.15em] text-[#64748b]">SIGNAL 115 RADIO</span>
                  <span className={`font-black ${nachtHud.radioOn ? 'text-[#4ade80]' : 'text-[#64748b]'}`}>
                    {nachtHud.radioOn ? 'ACTIVE' : 'MUTED'}
                  </span>
                </div>
              </div>

              <div className="bg-[#05080c]/90 border border-[#1e293b] px-3 py-2 mb-2.5 flex items-center justify-between gap-2 text-[10px]">
                <span className="tracking-[0.15em] text-[#64748b]">CYBER-MODS</span>
                <div className="flex items-center gap-1.5">
                  {NACHT_PERK_DEFS.map((pk) => {
                    const active = Boolean(nachtHud.perks[pk.id]);
                    return (
                      <span
                        key={pk.id}
                        className="px-1.5 py-0.5 border font-bold tracking-[0.12em]"
                        style={
                          active
                            ? {
                                backgroundColor: 'rgba(15, 23, 42, 0.95)',
                                borderColor: pk.color,
                                color: pk.color,
                              }
                            : {
                                backgroundColor: '#05080c',
                                borderColor: '#1e293b',
                                color: '#475569',
                              }
                        }
                      >
                        {pk.name}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mb-2.5">
                {Array.from({ length: 2 }, (_, slotIdx) => {
                  const wid = nachtHud.weapons[slotIdx];
                  const isActive = slotIdx === nachtHud.activeWeaponSlot && Boolean(wid);
                  const wDef = wid ? WEAPON_DEFS[wid] : null;
                  const isUpgraded = Boolean(wid && nachtHud.upgradedWeapons[wid]);
                  const dispName = wid ? (isUpgraded ? NACHT_PAP_NAMES[wid] : wDef?.hudName) : null;
                  const slotAmmo = wid ? nachtHud.weaponAmmos[wid] : null;
                  return (
                    <div
                      key={slotIdx}
                      className={`px-2.5 py-1.5 border ${
                        isActive
                          ? isUpgraded
                            ? 'bg-[#3b0764]/45 border-[#e879f9]'
                            : 'bg-[#082f49]/45 border-[#38bdf8]'
                          : 'bg-[#05080c]/90 border-[#1e293b]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[9px] tracking-[0.14em] text-[#64748b]">
                        <span>
                          SLOT [{slotIdx + 1}]
                          {isUpgraded && <span className="ml-1.5 text-[#e879f9] font-black">MK.II</span>}
                        </span>
                        {isActive && (
                          <span className={`font-bold ${isUpgraded ? 'text-[#f0abfc]' : 'text-[#38bdf8]'}`}>
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <div className="flex items-baseline justify-between gap-2 mt-0.5">
                        <span
                          className={`text-[11px] font-bold ${
                            isUpgraded ? 'text-[#f5d0fe]' : dispName ? 'text-[#e2e8f0]' : 'text-[#475569]'
                          }`}
                        >
                          {dispName ?? 'EMPTY'}
                        </span>
                        {slotAmmo && (
                          <span className={`text-[10.5px] font-bold ${isUpgraded ? 'text-[#f0abfc]' : 'text-[#7dd3fc]'}`}>
                            {slotAmmo.mag}/{slotAmmo.reserve}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 text-[9px] tracking-[0.14em] pt-2 border-t border-[#1e293b]">
                <div className="flex items-center gap-1.5">
                  {zoneList.map((z) => (
                    <span
                      key={z.label}
                      className={`px-1.5 py-0.5 border ${
                        z.open
                          ? 'bg-[#052e16]/75 border-[#22c55e]/60 text-[#86efac]'
                          : 'bg-[#0a0e13] border-[#334155] text-[#64748b]'
                      }`}
                    >
                      {z.label}
                    </span>
                  ))}
                </div>
                <span className="text-[#64748b]">[TAB] STATS // [M] MINIMAP</span>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}

/** The end of a Nacht run. */
export function NachtGameOverWindow({ game }: { game: FpsGame }) {
  const {
    coopChannelRef, downedStateRef, enterNachtTest, grenadesRef, initialNacht, isMega, megaStory,
    nachtCoop, nachtGameOver, nachtGameOverRef, nachtTestActive, setNachtGameOver, setShowDepthSelector,
    showDevTools, triggerSafeExit,
  } = game;

  return (
    <>
      {isMega && nachtTestActive && nachtGameOver && (
        <div
          data-testid="nacht-game-over-modal"
          onPointerDown={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          className="absolute inset-0 z-40 bg-black/86 flex items-center justify-center p-4 font-mono select-none"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#0a0e13] border border-[#7f1d1d] border-t-2 border-t-[#ef4444] p-5 shadow-[0_0_40px_rgba(220,38,38,0.28)]"
          >
            <div className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#ef4444]">
              SIGNAL LOST // OUTPOST OVERRUN
            </div>
            <h3 className="text-xl font-black uppercase tracking-[0.18em] text-[#f8fafc] mt-1">
              SURVIVED TO WAVE {formatNachtRoundBadge(nachtGameOver.round)}
            </h3>
            <div className="text-[10.5px] uppercase tracking-[0.14em] text-[#94a3b8] mt-1 pb-3 border-b border-[#1e293b]">
              OUTPOST // CYBORG RISING — COMBAT TELEMETRY LOGGED
            </div>

            <div className="grid grid-cols-2 gap-2.5 my-4 text-xs">
              <div className="bg-[#06090d] border border-[#1e293b] px-3 py-2">
                <div className="text-[9.5px] tracking-[0.16em] text-[#64748b]">WAVE REACHED</div>
                <div className="text-base font-black text-[#ef4444] mt-0.5">
                  WAVE {formatNachtRoundBadge(nachtGameOver.round)}
                </div>
              </div>
              <div className="bg-[#06090d] border border-[#1e293b] px-3 py-2">
                <div className="text-[9.5px] tracking-[0.16em] text-[#64748b]">BEST WAVE</div>
                <div className="text-base font-black text-[#cbd5e1] mt-0.5">
                  WAVE {formatNachtRoundBadge(nachtGameOver.bestRound)}
                </div>
              </div>
              <div className="bg-[#06090d] border border-[#1e293b] px-3 py-2">
                <div className="text-[9.5px] tracking-[0.16em] text-[#64748b]">CYBORGS DESTROYED</div>
                <div className="text-base font-black text-[#38bdf8] mt-0.5">
                  {nachtGameOver.kills}
                </div>
              </div>
              <div className="bg-[#06090d] border border-[#1e293b] px-3 py-2">
                <div className="text-[9.5px] tracking-[0.16em] text-[#64748b]">HEADSHOTS</div>
                <div className="text-base font-black text-[#fbbf24] mt-0.5">
                  {nachtGameOver.headshots}
                </div>
              </div>
              <div className="bg-[#06090d] border border-[#1e293b] px-3 py-2">
                <div className="text-[9.5px] tracking-[0.16em] text-[#64748b]">TOTAL POINTS</div>
                <div className="text-base font-black text-[#fde68a] mt-0.5">
                  {nachtGameOver.totalPointsEarned.toLocaleString()}
                </div>
              </div>
              <div className="bg-[#06090d] border border-[#1e293b] px-3 py-2">
                <div className="text-[9.5px] tracking-[0.16em] text-[#64748b]">BARRICADES REPAIRED</div>
                <div className="text-base font-black text-[#e2e8f0] mt-0.5">
                  {nachtGameOver.barriersRepaired}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                data-testid="nacht-deploy-again-btn"
                onClick={() => {
                  downedStateRef.current.downed = false;
                  downedStateRef.current.dead = false;
                  downedStateRef.current.bleedTimer = 0;
                  downedStateRef.current.reviveProgress = 0;
                  downedStateRef.current.prevWeaponId = null;
                  grenadesRef.current.count = 4;
                  if (nachtCoop?.mode === 'COOP') {
                    coopChannelRef.current?.send({ type: 'broadcast', event: 'MATCH_RESTART', payload: {} });
                  }
                  enterNachtTest(true);
                }}
                className="flex-1 px-3 py-2.5 bg-[#7f1d1d] hover:bg-[#991b1b] border border-[#ef4444] text-[11px] font-bold uppercase tracking-[0.18em] text-[#fef2f2] cursor-pointer transition-colors"
              >
                DEPLOY AGAIN
              </button>
              {!(Boolean(megaStory.thirdEndingNachtLocked) && !initialNacht && nachtCoop?.mode !== 'COOP') && (
                <button
                  type="button"
                  onClick={() => {
                    nachtGameOverRef.current = false;
                    setNachtGameOver(null);
                    if (showDevTools && nachtCoop?.mode !== 'COOP') setShowDepthSelector(true);
                    else triggerSafeExit();
                  }}
                  className="px-3 py-2.5 bg-[#0f172a] hover:bg-[#1e293b] border border-[#475569] text-[11px] font-bold uppercase tracking-[0.16em] text-[#cbd5e1] cursor-pointer transition-colors"
                >
                  {nachtCoop?.mode === 'COOP' ? 'MAIN MENU' : showDevTools ? 'DEPTH SELECTOR' : 'EXIT OUTPOST'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Testing controls for Nacht, on O. */
export function NachtDevPanel({ game }: { game: FpsGame }) {
  const {
    isMega, liveGeoRef, megaDebugFlags, megaDebugFlagsRef, megaEnemiesRef, megaEnemyAiRef,
    nachtSessionRef, nachtTestActive, openDevMenu, resumePointerLock, setMegaDebugFlags,
    setShowNachtDevPanel, showNachtDevPanel, showWhisper, simRef,
  } = game;

  return (
    <>
      {isMega && nachtTestActive && showNachtDevPanel && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 bg-black/78 flex items-center justify-center p-4 font-mono select-none"
          onClick={() => {
            setShowNachtDevPanel(false);
            resumePointerLock();
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#0a0e13] border border-[#334155] border-t-2 border-t-[#38bdf8] p-4 shadow-[0_0_32px_rgba(56,189,248,0.22)]"
          >
            <div className="flex items-center justify-between border-b border-[#1e293b] pb-2.5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#38bdf8]">
                  NACHT TESTING // DEV CONTROLS [O]
                </div>
                <div className="text-[10px] text-[#64748b] mt-0.5">
                  HOTKEYS: [K] PEACEFUL AI &bull; [L] $0 PURCHASES &bull; [J] BOUNDARIES
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowNachtDevPanel(false);
                  resumePointerLock();
                }}
                className="px-2 py-1 bg-[#11161d] hover:bg-[#1e293b] border border-[#334155] text-[10px] font-bold uppercase tracking-[0.12em] text-[#cbd5e1] cursor-pointer"
              >
                ESC
              </button>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => {
                  const nextVal = !megaDebugFlagsRef.current.disableEnemies;
                  const next = { ...megaDebugFlagsRef.current, disableEnemies: nextVal };
                  megaDebugFlagsRef.current = next;
                  setMegaDebugFlags(next);
                  showWhisper(`DEBUG [K] // ENEMY AI ${nextVal ? 'FROZEN' : 'ACTIVE'}`, 2000, 'CRITICAL');
                }}
                className={`px-3 py-2 border text-left text-[11px] font-bold uppercase tracking-[0.14em] cursor-pointer transition-colors flex items-center justify-between ${
                  megaDebugFlags.disableEnemies
                    ? 'bg-[#052e16] border-[#4ade80] text-[#86efac]'
                    : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#cbd5e1]'
                }`}
              >
                <span>PEACEFUL AI (FREEZE ZOMBIES) [K]</span>
                <span>{megaDebugFlags.disableEnemies ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const nextVal = !megaDebugFlagsRef.current.freePurchases;
                  const next = { ...megaDebugFlagsRef.current, freePurchases: nextVal };
                  megaDebugFlagsRef.current = next;
                  setMegaDebugFlags(next);
                  nachtSessionRef.current.freePurchases = nextVal;
                  simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                  showWhisper(`DEBUG [L] // $0 PURCHASES ${nextVal ? 'ON' : 'OFF'}`, 2000, 'CRITICAL');
                }}
                className={`px-3 py-2 border text-left text-[11px] font-bold uppercase tracking-[0.14em] cursor-pointer transition-colors flex items-center justify-between ${
                  megaDebugFlags.freePurchases
                    ? 'bg-[#422006] border-[#fbbf24] text-[#fde68a]'
                    : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#cbd5e1]'
                }`}
              >
                <span>$0 PURCHASES (ALL SHOPS FREE) [L]</span>
                <span>{megaDebugFlags.freePurchases ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const nextVal = !megaDebugFlagsRef.current.showBoundaries;
                  const next = { ...megaDebugFlagsRef.current, showBoundaries: nextVal };
                  megaDebugFlagsRef.current = next;
                  setMegaDebugFlags(next);
                  showWhisper(`DEBUG [J] // BOUNDARIES ${nextVal ? 'ON' : 'OFF'}`, 2000, 'CRITICAL');
                }}
                className={`px-3 py-2 border text-left text-[11px] font-bold uppercase tracking-[0.14em] cursor-pointer transition-colors flex items-center justify-between ${
                  megaDebugFlags.showBoundaries
                    ? 'bg-[#082f49] border-[#22d3ee] text-[#67e8f9]'
                    : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#cbd5e1]'
                }`}
              >
                <span>SHOW PORTAL &amp; LAYER BOUNDARIES [J]</span>
                <span>{megaDebugFlags.showBoundaries ? 'ON' : 'OFF'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    addNachtPoints(nachtSessionRef.current, 5000, 'DEV GRANT', false);
                    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                    showWhisper('DEV // +5,000 PTS GRANTED', 1600, 'CRITICAL');
                  }}
                  className="px-3 py-2 bg-[#0f172a] hover:bg-[#1e293b] border border-[#334155] hover:border-[#fbbf24] text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#fde68a] cursor-pointer"
                >
                  +5,000 PTS
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const ns = nachtSessionRef.current;
                    const prevFree = ns.freePurchases;
                    ns.freePurchases = true;
                    let opened = 0;
                    for (const doorSt of ns.doors) {
                      if (!doorSt.unlocked) {
                        const r = unlockNachtDoor(ns, doorSt.id, liveGeoRef.current, megaEnemiesRef.current);
                        if (r.door) {
                          opened++;
                          if (r.spawnedEnemies.length > 0) {
                            megaEnemiesRef.current = [...megaEnemiesRef.current, ...r.spawnedEnemies];
                            Object.assign(megaEnemyAiRef.current, createMegaEnemyAiMap(r.spawnedEnemies));
                          }
                        }
                      }
                    }
                    ns.freePurchases = prevFree;
                    simRef.current.lastAutomapLayer = '';
                    simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
                    showWhisper(opened > 0 ? `DEV // UNSEALED ${opened} DOORS` : 'DEV // ALL DOORS ALREADY OPEN', 1800, 'CRITICAL');
                  }}
                  className="px-3 py-2 bg-[#0f172a] hover:bg-[#1e293b] border border-[#334155] hover:border-[#38bdf8] text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#bae6fd] cursor-pointer"
                >
                  OPEN ALL DOORS
                </button>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-[#1e293b]">
                {openDevMenu && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowNachtDevPanel(false);
                      openDevMenu();
                    }}
                    className="flex-1 px-3 py-2 bg-[#111827] hover:bg-[#1f2937] border border-[#475569] text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#e2e8f0] cursor-pointer"
                  >
                    OPEN FULL DEV MENU
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowNachtDevPanel(false);
                    resumePointerLock();
                  }}
                  className="flex-1 px-3 py-2 bg-[#082f49] hover:bg-[#0c4a6e] border border-[#38bdf8] text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#f0f9ff] cursor-pointer"
                >
                  RESUME GAME
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
