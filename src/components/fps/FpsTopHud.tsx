import React from 'react';
import { getNachtMapConfig } from '../../data/dungeonLayouts';
import type { FpsGame } from './fpsGame';
import { COMPASS_CYCLE_PX, COMPASS_LABELS, formatElev } from './fpsWords';

/** Where you are, top left. */
export function LocationPlaque({ game }: { game: FpsGame }) {
  const {
    elevReadoutRef, hudCorners, isCampaign, isMega, layout, mode, nachtTestActive, reseedEntities, theme,
    triggerSafeExit,
  } = game;

  return (
    <>
      {nachtTestActive ? null : isMega ? (
        <div
          className="absolute top-3.5 left-4 z-20 pointer-events-none max-w-[340px]"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="relative px-3 py-2 bg-[#0a0e13]/92 border border-[#334155] border-l-2 border-l-[#dc2626] font-mono shadow-[0_6px_18px_rgba(0,0,0,0.85)]">
            {hudCorners}
            <div
              ref={elevReadoutRef}
              className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#94a3b8] whitespace-nowrap"
            >
              {layout.id === 'mega-combat-test-range'
                ? 'ELEV 0.0M // SANDBOX RANGE-01'
                : layout.id === 'mega-nacht-test'
                  ? '1F GROUND // OUTPOST NACHT'
                  : `ELEV ${formatElev(-1 - (layout.megaDepth ?? 0))} // LAYER ${layout.megaLayerId || '00-A'}`}
            </div>
            <h2 className="text-[12px] font-bold uppercase tracking-[0.16em] text-[#cbd5e1] leading-tight mt-0.5">
              {layout.title}
            </h2>
            {layout.subtitle && (
              <div className={`text-[9.5px] uppercase tracking-[0.14em] mt-0.5 ${isCampaign ? 'text-[#8494aa]' : 'text-[#64748b]'}`}>
                {layout.subtitle}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div
          className="absolute top-3.5 left-4 z-20 pointer-events-none max-w-[330px]"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div
            className="px-3.5 py-2 bg-[#090708]/78 backdrop-blur-[2px] border-l-2 shadow-[0_6px_22px_rgba(0,0,0,0.85)]"
            style={{ borderLeftColor: theme.trimHex }}
          >
            <div
              className="text-[9px] uppercase tracking-[0.26em] font-semibold"
              style={{ color: theme.accentHex }}
            >
              {theme.label}
            </div>
            <h2 className="font-['Cinzel',_serif] text-[13.5px] font-black uppercase tracking-[0.18em] text-[#f5ead4] leading-tight mt-0.5">
              {layout.title}
            </h2>
            {layout.subtitle && (
              <div className="text-[10.5px] italic text-[#b6a792] tracking-wide mt-0.5">
                {layout.subtitle}
              </div>
            )}
          </div>

          {mode === 'SANDBOX' && (
            <div className="mt-2 flex items-center gap-1.5 pointer-events-auto">
              <button
                type="button"
                onClick={reseedEntities}
                className="px-2.5 py-1 bg-[#110d0e]/88 hover:bg-[#1e1618] border border-[#6e5a44]/75 hover:border-[#e2be7d] text-[9.5px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-[#e2cba6] transition-colors cursor-pointer"
              >
                Reseed Vessels [R]
              </button>
              <button
                type="button"
                onClick={triggerSafeExit}
                className="px-2.5 py-1 bg-[#110d0e]/88 hover:bg-[#241316] border border-[#5c484b]/75 hover:border-stone-300 text-[9.5px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-stone-300 transition-colors cursor-pointer"
              >
                Return
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}

/** The heading strip, or the brass compass of the labyrinth. The loop slides its track. */
export function Compass({ game }: { game: FpsGame }) {
  const { compassBeaconRef, compassTrackRef, isMega, nachtTestActive, theme } = game;

  return (
    <>
      {nachtTestActive ? null : isMega ? (
        <div className="absolute top-3.5 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="relative w-64 sm:w-80 h-7 overflow-hidden bg-[#0a0e13]/90 border border-[#334155] font-mono">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1px] h-2 bg-[#dc2626] z-20" />
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[1px] h-1.5 bg-[#cbd5e1] z-20" />
            <div ref={compassBeaconRef} className="hidden" />
            <div
              ref={compassTrackRef}
              className="absolute top-0 left-1/2 h-full flex items-center will-change-transform"
            >
              {[0, 1, 2].map((cycle) =>
                COMPASS_LABELS.map((tick) => {
                  const offsetPx = cycle * COMPASS_CYCLE_PX + (tick.deg / 360) * COMPASS_CYCLE_PX;
                  return (
                    <div
                      key={`${cycle}-${tick.label}`}
                      className="absolute top-0 bottom-0 -translate-x-1/2 flex flex-col items-center justify-center"
                      style={{ left: `${offsetPx}px` }}
                    >
                      <span
                        className={
                          tick.major
                            ? 'text-[10px] font-bold tracking-[0.1em] leading-none'
                            : 'text-[9px] font-medium tracking-[0.08em] text-[#64748b] leading-none'
                        }
                        style={
                          tick.major
                            ? { color: tick.label === 'N' ? '#dc2626' : '#cbd5e1' }
                            : undefined
                        }
                      >
                        {tick.label}
                      </span>
                      <div className="w-px h-1.5 bg-[#334155] mt-0.5" />
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="absolute top-3.5 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div
            className="relative w-64 sm:w-80 h-8 overflow-hidden bg-[#0a0809]/82 border border-[#5e4c36]/80 shadow-[0_6px_20px_rgba(0,0,0,0.88)]"
            style={{
              maskImage: 'linear-gradient(90deg, transparent 0%, black 16%, black 84%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, black 16%, black 84%, transparent 100%)',
            }}
          >
            {/* Fixed center brass lubber notch */}
            <div
              className="absolute top-0 left-1/2 -translate-x-1/2 w-[2px] h-2.5 z-20"
              style={{ backgroundColor: theme.trimHex }}
            />
            <div
              className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rotate-45 z-20"
              style={{ backgroundColor: theme.trimHex }}
            />

            {/* Sliding Exit Beacon Diamond (when Wayfinder lit or close to Exit) */}
            <div
              ref={compassBeaconRef}
              className="absolute top-[10px] left-1/2 -ml-1.5 w-3 h-3 rotate-45 border z-10 transition-opacity duration-300"
              style={{
                opacity: 0,
                backgroundColor: theme.portalStroke,
                borderColor: '#ffffff',
                boxShadow: `0 0 8px rgba(${theme.portalGlowRgb}, 0.9)`,
              }}
            />

            {/* Seamless 3-cycle compass tape centered inside 320px track */}
            <div
              ref={compassTrackRef}
              className="absolute top-0 left-1/2 h-full flex items-center will-change-transform"
            >
              {[0, 1, 2].map((cycle) =>
                COMPASS_LABELS.map((tick) => {
                  const offsetPx = cycle * COMPASS_CYCLE_PX + (tick.deg / 360) * COMPASS_CYCLE_PX;
                  return (
                    <div
                      key={`${cycle}-${tick.label}`}
                      className="absolute top-0 bottom-0 -translate-x-1/2 flex flex-col items-center justify-center"
                      style={{ left: `${offsetPx}px` }}
                    >
                      <span
                        className={
                          tick.major
                            ? "font-['Cinzel',_serif] text-[11px] font-black tracking-[0.12em] leading-none"
                            : "font-['Cinzel',_serif] text-[9px] font-semibold tracking-[0.08em] text-[#8d8170] leading-none"
                        }
                        style={
                          tick.major
                            ? { color: tick.label === 'N' ? '#fbbf24' : '#eadbc2' }
                            : undefined
                        }
                      >
                        {tick.label}
                      </span>
                      <div className="w-px h-1.5 bg-[#6c5b48]/70 mt-1" />
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Buttons for the range, the map lab and the dev tools. */
export function DevStrip({ game }: { game: FpsGame }) {
  const {
    combatRangeActive, isMega, mapLabActive, megaDebugEnabled, megaDebugFlags, megaStory,
    nachtTestActive, showDepthSelector, showDevTools, showNachtDevPanel,
  } = game;

  return (
    <>
      {isMega &&
        (megaDebugEnabled ||
          combatRangeActive ||
          mapLabActive ||
          (nachtTestActive &&
            (showDevTools ||
              megaDebugFlags.disableEnemies ||
              megaDebugFlags.freePurchases ||
              megaDebugFlags.showBoundaries))) && (
        <div className="absolute top-[48px] left-1/2 -translate-x-1/2 z-20 pointer-events-none flex items-center gap-1 whitespace-nowrap px-2 py-0.5 bg-[#06090d]/82 border border-[#1e293b] font-mono text-[8px] sm:text-[9px] font-bold uppercase tracking-[0.12em]">
          <span className="text-[#64748b] mr-0.5">DEV //</span>
          <span
            className={
              megaDebugFlags.showBoundaries
                ? 'px-1.5 py-0.5 bg-[#082f49]/95 border border-[#22d3ee] text-[#67e8f9]'
                : 'px-1.5 py-0.5 bg-[#0a0e13]/85 border border-[#334155] text-[#64748b]'
            }
          >
            [J] BOUNDS
          </span>
          <span
            className={
              megaDebugFlags.highlightStalker
                ? 'px-1.5 py-0.5 bg-[#450a0a]/95 border border-[#f87171] text-[#fca5a5]'
                : 'px-1.5 py-0.5 bg-[#0a0e13]/85 border border-[#334155] text-[#64748b]'
            }
          >
            [U] STALKER
          </span>
          <span
            className={
              megaDebugFlags.disableEnemies
                ? 'px-1.5 py-0.5 bg-[#052e16]/95 border border-[#4ade80] text-[#86efac]'
                : 'px-1.5 py-0.5 bg-[#0a0e13]/85 border border-[#334155] text-[#64748b]'
            }
          >
            [K] PEACEFUL
          </span>
          {nachtTestActive && (
            <>
              <span
                className={
                  megaDebugFlags.freePurchases
                    ? 'px-1.5 py-0.5 bg-[#422006]/95 border border-[#fbbf24] text-[#fde68a]'
                    : 'px-1.5 py-0.5 bg-[#0a0e13]/85 border border-[#334155] text-[#64748b]'
                }
              >
                [L] $0 SHOP
              </span>
              <span
                className={
                  showNachtDevPanel
                    ? 'px-1.5 py-0.5 bg-[#082f49]/95 border border-[#38bdf8] text-[#bae6fd]'
                    : 'px-1.5 py-0.5 bg-[#0a0e13]/85 border border-[#334155] text-[#64748b]'
                }
              >
                [O] NACHT DEV
              </span>
            </>
          )}
          {showDevTools && (
            <span
              className={
                showDepthSelector
                  ? 'px-1.5 py-0.5 bg-[#082f49]/95 border border-[#22d3ee] text-[#67e8f9]'
                  : 'px-1.5 py-0.5 bg-[#0a0e13]/85 border border-[#334155] text-[#64748b]'
              }
            >
              [N] DEPTHS
            </span>
          )}
          <span
            className={
              megaStory.gvUploaded
                ? 'px-1.5 py-0.5 bg-[#052e16]/95 border border-[#4ade80] text-[#86efac]'
                : 'px-1.5 py-0.5 bg-[#0a0e13]/85 border border-[#334155] text-[#64748b]'
            }
          >
            [G] RESET GV
          </span>
        </div>
      )}
    </>
  );
}

/** The sensor, the Nacht map or the parchment map, top right. */
export function MinimapCorner({ game }: { game: FpsGame }) {
  const {
    hudCorners, isMega, layout, minimapCanvasRef, mode, nachtHud, nachtMinimapHidden,
    nachtMinimapHiddenRef, nachtTestActive, setMapExpanded, setNachtMinimapHidden, simRef,
  } = game;

  return (
    <>
      {mode === 'POST_BOSS' ? null : isMega && nachtTestActive ? (
        nachtMinimapHidden ? null : (
          <div
            data-testid="nacht-minimap-box"
            className="absolute top-3.5 right-4 z-20 pointer-events-auto font-mono"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setNachtMinimapHidden((prev) => {
                  const next = !prev;
                  nachtMinimapHiddenRef.current = next;
                  if (!next) simRef.current.lastAutomapLayer = '';
                  return next;
                });
              }}
              title="Hide Minimap [M]"
              className="group relative block p-1 bg-[#0a0e13]/92 border border-[#334155] hover:border-[#64748b] transition-colors cursor-pointer"
            >
              <canvas
                ref={minimapCanvasRef}
                width={136}
                height={136}
                className="w-[116px] h-[116px] sm:w-[136px] sm:h-[136px] block [image-rendering:pixelated]"
              />
              <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-[#090d12]/90 border border-[#334155] text-[8.5px] font-bold uppercase tracking-[0.14em] text-[#94a3b8] group-hover:text-[#cbd5e1]">
                {getNachtMapConfig(layout.nachtMapId).floorShortLabels?.[nachtHud.curFloor === 2 ? 1 : 0] ??
                  (nachtHud.curFloor === 2 ? '2F' : '1F')}{' '}
                [M]
              </div>
            </button>
          </div>
        )
      ) : isMega ? (
        <div
          className="absolute top-3.5 right-4 z-20 pointer-events-auto font-mono"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setMapExpanded((prev) => !prev)}
            title="Expand Auxiliary Sensor [M]"
            className="group relative block p-1.5 bg-[#070b10]/94 border border-[#2a3b4f] hover:border-[#38bdf8]/80 shadow-[0_6px_22px_rgba(0,0,0,0.85)] transition-all cursor-pointer"
          >
            <div className="pointer-events-none absolute top-0.5 left-0.5 w-1.5 h-1.5 border-t border-l border-[#38bdf8]/60" />
            <div className="pointer-events-none absolute top-0.5 right-0.5 w-1.5 h-1.5 border-t border-r border-[#38bdf8]/60" />
            <div className="pointer-events-none absolute bottom-0.5 left-0.5 w-1.5 h-1.5 border-b border-l border-[#38bdf8]/60" />
            <div className="pointer-events-none absolute bottom-0.5 right-0.5 w-1.5 h-1.5 border-b border-r border-[#38bdf8]/60" />
            <canvas
              ref={minimapCanvasRef}
              width={136}
              height={136}
              className="w-[116px] h-[116px] sm:w-[136px] sm:h-[136px] block [image-rendering:pixelated]"
            />
            {hudCorners}
            <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-[#05090e]/95 border border-[#334155] group-hover:border-[#38bdf8]/60 text-[8.5px] font-bold uppercase tracking-[0.14em] text-[#94a3b8] group-hover:text-[#bae6fd] transition-colors">
              AUX [M]
            </div>
          </button>
        </div>
      ) : (
        <div
          className="absolute top-3.5 right-4 z-20 pointer-events-auto"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setMapExpanded((prev) => !prev)}
            title="Expand Cartography Chart [M]"
            className="group relative block p-1 bg-[#0b090a]/88 border border-[#6a563d]/85 hover:border-[#e2be7d] shadow-[0_8px_24px_rgba(0,0,0,0.92)] transition-colors cursor-pointer"
          >
            <canvas
              ref={minimapCanvasRef}
              width={136}
              height={136}
              className="w-[116px] h-[116px] sm:w-[136px] sm:h-[136px] block"
            />
            <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-[#0d0a09]/90 border border-[#5e4c36]/80 text-[8.5px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em] text-[#cbb899] group-hover:text-[#fde68a]">
              Map [M]
            </div>
          </button>
        </div>
      )}
    </>
  );
}
