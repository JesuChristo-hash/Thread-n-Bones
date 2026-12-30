import React from 'react';
import { RitualReliquaryShell } from '../BattleFlankUI';
import { MenuFade } from '../MenuFade';
import type { FpsGame } from './fpsGame';

/** The map opened with M: the sensor in the Megastructure, parchment elsewhere. */
export function MapWindow({ game }: { game: FpsGame }) {
  const {
    entities, expandedMapCanvasRef, isMega, layout, liveGeoRef, mapExpanded, resumePointerLock,
    setMapExpanded, theme,
  } = game;

  return (
    <>
      <MenuFade>{mapExpanded && (
        isMega ? (
          <div
            onClick={() => {
              setMapExpanded(false);
              resumePointerLock();
            }}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute inset-0 z-40 bg-black/86 backdrop-blur-[2px] flex items-center justify-center p-6 font-mono"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg bg-[#070b10] border border-[#2a3b4f] border-t-2 border-t-[#38bdf8] p-5 shadow-[0_0_40px_rgba(0,0,0,0.95)]"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#1e293b] pb-3">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#38bdf8] whitespace-nowrap">
                    AUXILIARY SENSOR // WALL ECHO
                  </div>
                  <h3 className="text-sm font-bold uppercase tracking-[0.1em] text-balance text-[#e2e8f0] mt-1">
                    {layout.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMapExpanded(false);
                    resumePointerLock();
                  }}
                  className="shrink-0 whitespace-nowrap px-3 py-1.5 bg-[#090d12] hover:bg-[#141c26] border border-[#475569] hover:border-[#38bdf8] text-[10px] font-bold uppercase tracking-[0.16em] text-[#cbd5e1] cursor-pointer transition-colors"
                >
                  [M / ESC] CLOSE
                </button>
              </div>

              <div className="relative mt-4 flex justify-center">
                <div className="relative p-1.5 bg-[#04070b] border border-[#1e293b]">
                  <canvas
                    ref={expandedMapCanvasRef}
                    width={380}
                    height={380}
                    className="w-[300px] h-[300px] sm:w-[360px] sm:h-[360px] bg-[#06090e] [image-rendering:pixelated]"
                  />
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-[9.5px] uppercase tracking-[0.14em] text-[#64748b] border-t border-[#1e293b] pt-2.5">
                <span>LAYER: {liveGeoRef.current.layerId || 'BASE'}</span>
                <span className="text-[#ef4444]/85">BOUNDARY ECHO NULL // DRIFT ACTIVE</span>
              </div>
            </div>
          </div>
        ) : (
          <div
            onClick={() => setMapExpanded(false)}
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute inset-0 z-40 bg-black/82 backdrop-blur-[3px] flex items-center justify-center p-6"
          >
            <RitualReliquaryShell
              variant="obsidian"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg p-6"
            >
              <div className="flex items-start justify-between gap-4 border-b border-stone-800 pb-3">
                <div>
                  <div className="text-[9.5px] uppercase tracking-[0.24em]" style={{ color: theme.accentHex }}>
                    Cartography Ledger
                  </div>
                  <h3 className="font-['Cinzel',_serif] text-lg font-black uppercase tracking-[0.16em] text-[#f5ead4] mt-0.5">
                    {layout.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setMapExpanded(false)}
                  className="px-3 py-1.5 bg-[#161012] hover:bg-[#241a1d] border border-stone-600 text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.16em] text-stone-200 cursor-pointer"
                >
                  Close [M]
                </button>
              </div>

              <div className="mt-4 flex justify-center">
                <canvas
                  ref={expandedMapCanvasRef}
                  width={380}
                  height={380}
                  className="w-[300px] h-[300px] sm:w-[360px] sm:h-[360px] border border-[#5e4c36]/80 bg-[#080608]"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-[10px] font-['Cinzel',_serif] uppercase tracking-[0.14em] text-[#c2b29b]">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#fef3c7] inline-block rotate-45" /> Explorer
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#f43f5e] inline-block" /> Vessel ({entities.length})
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#fbbf24] inline-block" /> Bone Altar
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#38bdf8] inline-block" /> Wayfinder
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 inline-block rotate-45" style={{ backgroundColor: theme.portalStroke }} /> Exit Archway
                </span>
              </div>
            </RitualReliquaryShell>
          </div>
        )
      )}</MenuFade>
    </>
  );
}
