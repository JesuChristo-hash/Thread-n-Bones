import React from 'react';
import { MEGASTRUCTURE_NON_EUCLIDEAN_TRACKER } from '../../data/megastructureTracker';
import type { FpsGame } from './fpsGame';

/** The dev tools' way into any sector, on N. */
export function DepthSelector({ game }: { game: FpsGame }) {
  const {
    combatRangeActive, enterCombatTestRange, enterMapLab, enterNachtTest, isMega, jumpToMegaSector,
    mapLabActive, megaDebugEnabled, megaDepth, megaStory, nachtTestActive, rangeArmed,
    resetFullCampaignInGame, resetMegaStoryAction, setMegaDebugEnabled, setShowDepthSelector,
    setShowMapEditor, setStalkerEnabled, showDepthSelector, showDevTools, showWhisper, stalkerEnabled,
    toggleS06TraceAction,
  } = game;

  return (
    <>
      {isMega && showDevTools && showDepthSelector && (
        <div
          onClick={() => setShowDepthSelector(false)}
          onPointerDown={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          className="absolute inset-0 z-40 bg-black/82 flex items-center justify-center p-2 sm:p-4 font-mono select-none overflow-hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-full flex flex-col bg-[#070b10] border border-[#2a3b4f] border-l-2 border-l-[#22d3ee] p-3 sm:p-4 shadow-[0_0_40px_rgba(0,0,0,0.95)] overflow-hidden"
          >
            <div className="shrink-0 flex items-start justify-between gap-3 border-b border-[#1e293b] pb-2.5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#22d3ee]">
                  DEBUG [N] // SUBSURFACE ELEVATOR OVERRIDE
                </div>
                <h3 className="text-sm font-bold uppercase tracking-[0.16em] text-[#e2e8f0] mt-0.5">
                  MEGASTRUCTURE DEPTH SELECTOR
                </h3>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowDepthSelector(false);
                    setShowMapEditor(true);
                  }}
                  className="px-2.5 py-1.5 bg-[#064e3b] hover:bg-[#047857] border border-[#10b981] text-[10px] font-bold uppercase tracking-[0.16em] text-[#d1fae5] cursor-pointer"
                >
                  MAP EDITOR
                </button>
                <button
                  type="button"
                  onClick={() => setShowDepthSelector(false)}
                  className="px-2.5 py-1.5 bg-[#090d12] hover:bg-[#141c26] border border-[#475569] text-[10px] font-bold uppercase tracking-[0.16em] text-[#cbd5e1] cursor-pointer"
                >
                  [N / ESC] CLOSE
                </button>
              </div>
            </div>

            <div className="shrink-0 mt-2.5 flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 bg-[#090d12] border border-[#1e293b]">
              <div className="text-[10px] uppercase tracking-[0.12em] text-[#94a3b8]">
                STORY // RELAYS:{' '}
                <span className="text-[#e2e8f0] font-bold">
                  {Object.values(megaStory.relaysUnlocked || {}).filter(Boolean).length}
                </span>
                {' · '}SUIT/LANCE:{' '}
                <span className={((combatRangeActive || nachtTestActive) ? rangeArmed : megaStory.hasMegaWeapon) ? 'text-[#38bdf8] font-bold' : 'text-[#64748b]'}>
                  {((combatRangeActive || nachtTestActive) ? rangeArmed : megaStory.hasMegaWeapon) ? 'EQUIPPED' : 'UNARMED'}
                </span>
                {' · '}GV:{' '}
                <span className={megaStory.gvSevered ? 'text-[#f87171] font-bold' : megaStory.gvUploaded ? 'text-[#6ee7b7] font-bold' : 'text-[#64748b]'}>
                  {megaStory.gvSevered ? 'SEVERED' : megaStory.gvUploaded ? 'LINKED' : 'OFFLINE'}
                </span>
                {' · '}S06 TRACE:{' '}
                <span className={megaStory.s06BreachLogDecoded ? 'text-[#22d3ee] font-bold' : 'text-[#64748b]'}>
                  {megaStory.s06BreachLogDecoded ? '4/4' : 'OFF'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-1 bg-[#07110d] border border-[#1d3f31] text-[9px] font-bold uppercase tracking-[0.14em] text-[#6ee7b7]">
                  AUTO-SEEDS PRIOR FLAGS ON LOAD
                </span>
                <button
                  type="button"
                  onClick={resetFullCampaignInGame}
                  className="px-2 py-1 bg-[#2a120a] hover:bg-[#451a03] border border-[#f59e0b]/80 hover:border-[#fbbf24] text-[10px] font-bold uppercase tracking-[0.12em] text-[#fde68a] cursor-pointer transition-colors"
                  title="Universally resets all Megastructure story flags, triggers, relays, read logs, endings & lock, then restarts cleanly at Sector 00"
                >
                  RESET CAMPAIGN → S00
                </button>
                <button
                  type="button"
                  onClick={toggleS06TraceAction}
                  className={`px-2 py-1 border text-[10px] font-bold uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                    megaStory.s06BreachLogDecoded
                      ? 'bg-[#062418] border-[#10b981] text-[#6ee7b7]'
                      : 'bg-[#0d1117] border-[#334155] hover:border-[#22d3ee] text-[#94a3b8]'
                  }`}
                  title="Toggle optional Sector 06 Breach Trace (4/4 distress logs decoded) for testing Sector 08 warrant & Sector 09 endings"
                >
                  {`S06 TRACE: ${megaStory.s06BreachLogDecoded ? 'ON' : 'OFF'}`}
                </button>
                {setMegaDebugEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setMegaDebugEnabled((prev) => {
                        const next = !prev;
                        showWhisper(`DEBUG // KEYBINDS [J/U/K/G] ${next ? 'ON' : 'OFF'}`, 2000, 'CRITICAL');
                        return next;
                      });
                    }}
                    className={`px-2 py-1 border text-[10px] font-bold uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                      megaDebugEnabled
                        ? 'bg-[#0a1820] border-[#22d3ee] text-[#67e8f9]'
                        : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#94a3b8]'
                    }`}
                    title="Toggle [J] Boundaries, [U] Highlight Stalker, [K] Freeze AI, [G] Reset GV"
                  >
                    {`MEGA DEBUG [J/U/K/G]: ${megaDebugEnabled ? 'ON' : 'OFF'}`}
                  </button>
                )}
                {setStalkerEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setStalkerEnabled((prev) => {
                        const next = !prev;
                        showWhisper(`DEBUG // MEGA STALKER ${next ? 'ON' : 'OFF'}`, 2000, 'CRITICAL');
                        return next;
                      });
                    }}
                    className={`px-2 py-1 border text-[10px] font-bold uppercase tracking-[0.12em] cursor-pointer transition-colors ${
                      stalkerEnabled
                        ? 'bg-[#241010] border-[#f87171] text-[#fca5a5]'
                        : 'bg-[#0d1117] border-[#334155] hover:border-[#64748b] text-[#94a3b8]'
                    }`}
                    title="Enable or disable the Surveyor / Stalker AI, cues, and spawn"
                  >
                    {`MEGA STALKER: ${stalkerEnabled ? 'ON' : 'OFF'}`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => resetMegaStoryAction('WEAPON')}
                  className="px-2 py-1 bg-[#0f172a] hover:bg-[#1e293b] border border-[#475569] hover:border-[#38bdf8] text-[10px] font-bold uppercase tracking-[0.12em] text-[#bae6fd] cursor-pointer transition-colors"
                >
                  EQUIP SUIT, LANCE &amp; GV
                </button>
              </div>
            </div>

            <div className="mt-3 flex-1 min-h-0 space-y-2 overflow-y-auto overscroll-contain pr-1">
              <div
                className={`flex flex-wrap items-center justify-between gap-2 p-2.5 border ${
                  combatRangeActive
                    ? 'bg-[#0c1a24] border-[#38bdf8]'
                    : 'bg-[#090d12] border-[#1e293b] hover:border-[#38bdf8]/70'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#38bdf8]">
                      DEV SANDBOX
                    </span>
                    <span className="text-[9px] px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b] uppercase">
                      ISOLATED
                    </span>
                    {combatRangeActive && (
                      <span className="text-[9px] px-1.5 py-0.5 bg-[#082f49] border border-[#38bdf8] text-[#7dd3fc] uppercase font-bold">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#e2e8f0] mt-0.5 truncate">
                    COMBAT TEST RANGE // COVER, VOID & BALLISTICS
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => enterCombatTestRange(false)}
                    className="px-2.5 py-1.5 bg-[#082f49] hover:bg-[#0369a1] border border-[#38bdf8] text-[10px] font-bold uppercase tracking-[0.14em] text-[#e0f2fe] cursor-pointer transition-colors"
                  >
                    ENTER TEST RANGE
                  </button>
                </div>
              </div>
              <div className={`flex items-center justify-between gap-3 px-3 py-2.5 border ${nachtTestActive ? 'bg-[#1a1014] border-[#dc2626]' : 'bg-[#0b1017] border-[#334155]'}`}>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#f87171]">DEV SANDBOX</span>
                    <span className="text-[9px] px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b] uppercase">MELEE // BREACH</span>
                    {nachtTestActive && <span className="text-[9px] px-1.5 py-0.5 bg-[#450a0a] border border-[#dc2626] text-[#fca5a5] uppercase font-bold">ACTIVE</span>}
                  </div>
                  <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#e2e8f0] mt-0.5 truncate">
                    OUTPOST // CYBORG RISING — 2-STORY NACHT
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => enterNachtTest(false)}
                    className="px-2.5 py-1.5 bg-[#450a0a] hover:bg-[#7f1d1d] border border-[#dc2626] text-[10px] font-bold uppercase tracking-[0.14em] text-[#fee2e2] cursor-pointer transition-colors"
                  >
                    ENTER OUTPOST
                  </button>
                </div>
              </div>
              <div className={`flex items-center justify-between gap-3 px-3 py-2.5 border ${mapLabActive ? 'bg-[#0c1f1a] border-[#10b981]' : 'bg-[#0b1017] border-[#334155]'}`}>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#34d399]">DEV SANDBOX</span>
                    <span className="text-[9px] px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b] uppercase">NO ENEMIES // GEOMETRY</span>
                    {mapLabActive && <span className="text-[9px] px-1.5 py-0.5 bg-[#064e3b] border border-[#10b981] text-[#a7f3d0] uppercase font-bold">ACTIVE</span>}
                  </div>
                  <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#e2e8f0] mt-0.5 truncate">
                    MAP LAB // ELEVATION, SHIFT, PORTAL & LAYER SANDBOX
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={enterMapLab}
                    className="px-2.5 py-1.5 bg-[#064e3b] hover:bg-[#047857] border border-[#10b981] text-[10px] font-bold uppercase tracking-[0.14em] text-[#d1fae5] cursor-pointer transition-colors"
                  >
                    ENTER MAP LAB
                  </button>
                </div>
              </div>
              {[
                { depth: 0, elev: '803', label: 'SECTOR 00 // ERROR 803: UNDEFINED STATE', style: 'ABYSS' },
                { depth: 1, elev: '-02', label: 'SECTOR 01 // SPATIAL LOOP', style: 'TRENCH' },
                { depth: 2, elev: '-03', label: 'SECTOR 02 // UPLINK RELAY DECK', style: 'GALLERY' },
                { depth: 3, elev: '-04', label: 'SECTOR 03 // RECURSIVE LABYRINTH', style: 'LABYRINTH' },
                { depth: 4, elev: '-05', label: 'SECTOR 04 // DOUBLE-HELIX WELL', style: 'HELIX' },
                { depth: 5, elev: '-06', label: 'SECTOR 05 // QUARANTINE WARD', style: 'FIREWALL' },
                { depth: 6, elev: '-07', label: 'SECTOR 06 // COLD-STORAGE DATA TRENCH', style: 'TRENCH' },
                { depth: 7, elev: '-08', label: 'SECTOR 07 // ABYSS GANTRY', style: 'ABYSS' },
                { depth: 8, elev: '-09', label: 'SECTOR 08 // BRONZE OSSUARY', style: 'HELIX' },
                { depth: 9, elev: '-10', label: 'SECTOR 09 // GREAT VENUTIAN CORE', style: 'ABYSS' },
              ].map((sec) => {
                const isActive = sec.depth === megaDepth;
                const tracker = MEGASTRUCTURE_NON_EUCLIDEAN_TRACKER.find((e) => e.depth === sec.depth);
                return (
                  <div
                    key={sec.depth}
                    className={`flex flex-wrap items-center justify-between gap-2 p-2.5 border ${
                      isActive
                        ? 'bg-[#0c1a24] border-[#22d3ee]'
                        : 'bg-[#090d12] border-[#1e293b] hover:border-[#334155]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#94a3b8]">
                          ELEV {sec.elev}
                        </span>
                        <span className="text-[9px] px-1.5 py-0.5 bg-[#0f172a] border border-[#334155] text-[#64748b] uppercase">
                          {sec.style}
                        </span>
                        {isActive && (
                          <span className="text-[9px] px-1.5 py-0.5 bg-[#082f49] border border-[#22d3ee] text-[#67e8f9] uppercase font-bold">
                            CURRENT
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#e2e8f0] mt-0.5 truncate">
                        {sec.label}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => jumpToMegaSector(sec.depth, 'START')}
                        className="px-2.5 py-1.5 bg-[#0f172a] hover:bg-[#164e63] border border-[#334155] hover:border-[#22d3ee] text-[10px] font-bold uppercase tracking-[0.14em] text-[#cbd5e1] cursor-pointer transition-colors"
                      >
                        SPAWN: START
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpToMegaSector(sec.depth, 'ASCENT')}
                        className="px-2.5 py-1.5 bg-[#0f172a] hover:bg-[#3f1d22] border border-[#334155] hover:border-[#f87171] text-[10px] font-bold uppercase tracking-[0.14em] text-[#cbd5e1] cursor-pointer transition-colors"
                      >
                        SPAWN: ASCENT
                      </button>
                    </div>
                    {isActive && tracker && (
                      <div className="w-full mt-2 pt-2.5 border-t border-[#1e293b]/90 space-y-2 text-[10px] leading-relaxed">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#94a3b8]">
                          <span>
                            <strong className="text-[#e2e8f0]">STALKER:</strong> {tracker.stalkerProfile}
                          </span>
                          <span>
                            <strong className="text-[#e2e8f0]">BH-A:</strong> [{tracker.bulkheadA.wallTile.join(',')}] → {tracker.bulkheadA.destination}
                          </span>
                          <span>
                            <strong className="text-[#e2e8f0]">BH-B ({tracker.bulkheadB.layerId}):</strong> [{tracker.bulkheadB.wallTile.join(',')}] → {tracker.bulkheadB.destination}
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          {tracker.mechanisms.map((mech) => (
                            <div
                              key={mech.id}
                              className="p-2 bg-[#070b10] border border-[#1e293b] text-[#cbd5e1]"
                            >
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="px-1.5 py-0.5 bg-[#082f49] border border-[#0ea5e9]/60 text-[#7dd3fc] text-[9px] font-bold uppercase tracking-[0.12em]">
                                  {mech.kind}
                                </span>
                                <span className="text-[9px] text-[#64748b] uppercase">
                                  [{mech.layers.join(' / ')}]
                                </span>
                              </div>
                              <div className="mt-1 text-[#e2e8f0]">{mech.summary}</div>
                              <div className="mt-0.5 text-[#94a3b8]">
                                <span className="text-[#22d3ee] font-bold">VERIFY:</span> {mech.verifyNote}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
