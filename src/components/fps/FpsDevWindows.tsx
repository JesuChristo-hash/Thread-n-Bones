import React from 'react';
import { ChiptuneAudio } from '../../audio/ChiptuneAudio';
import MegaMapEditorModal from '../MegaMapEditorModal';
import type { FpsGame } from './fpsGame';

/** The combat test range: waves, targets, weapons. */
export function RangeWindow({ game }: { game: FpsGame }) {
  const {
    isMega, megaCombatRef, megaEnemiesRef, megaEnemyAiRef, megaProjectilesRef, megaWeaponRef,
    rangeArmedRef, rangeWave, setRangeWave, setShowRangeMenu, showRangeMenu, showWhisper,
  } = game;

  return (
    <>
      {isMega && showRangeMenu && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          className="absolute inset-0 z-50 bg-black/88 flex items-center justify-center p-4 font-mono select-none"
        >
          <div className="w-full max-w-lg bg-[#090d14] border border-[#38bdf8]/60 border-l-4 border-l-[#38bdf8] p-5 shadow-[0_0_40px_rgba(56,189,248,0.2)]">
            <div className="flex items-center justify-between border-b border-[#1e293b] pb-2.5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#38bdf8]">
                  BALLISTICS RANGE // TARGET CONTROLLER
                </div>
                <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#f8fafc] mt-0.5">
                  ACTIVE WAVE: 0{rangeWave}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowRangeMenu(false)}
                className="px-2.5 py-1 bg-[#1e293b] hover:bg-[#334155] border border-[#475569] text-[10px] font-bold uppercase tracking-[0.14em] text-[#cbd5e1] cursor-pointer"
              >
                CLOSE [ESC]
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2">
              {[
                {
                  wave: 1,
                  label: 'WAVE 01 // SKIRMISH (2 SPECIMENS · 1 CONSTRUCT)',
                  spawns: [
                    { kind: 'SPECIMEN' as const, x: 9.5, y: 15.5, hp: 50 },
                    { kind: 'SPECIMEN' as const, x: 14.5, y: 12.5, hp: 50 },
                    { kind: 'CONSTRUCT' as const, x: 22.5, y: 14.5, hp: 45 },
                  ],
                },
                {
                  wave: 2,
                  label: 'WAVE 02 // CROSSFIRE (3 SPECIMENS · 2 CONSTRUCTS)',
                  spawns: [
                    { kind: 'SPECIMEN' as const, x: 3.5, y: 15.5, hp: 55 },
                    { kind: 'SPECIMEN' as const, x: 10.5, y: 13.5, hp: 55 },
                    { kind: 'SPECIMEN' as const, x: 15.5, y: 5.5, hp: 55 },
                    { kind: 'CONSTRUCT' as const, x: 23.5, y: 13.5, hp: 50 },
                    { kind: 'CONSTRUCT' as const, x: 21.5, y: 5.5, hp: 50 },
                  ],
                },
                {
                  wave: 3,
                  label: 'WAVE 03 // HEAVY ASSAULT (4 SPECIMENS · 3 CONSTRUCTS)',
                  spawns: [
                    { kind: 'SPECIMEN' as const, x: 3.5, y: 14.5, hp: 65 },
                    { kind: 'SPECIMEN' as const, x: 9.5, y: 16.5, hp: 65 },
                    { kind: 'SPECIMEN' as const, x: 13.5, y: 4.5, hp: 65 },
                    { kind: 'SPECIMEN' as const, x: 19.5, y: 4.5, hp: 65 },
                    { kind: 'CONSTRUCT' as const, x: 23.5, y: 16.5, hp: 60 },
                    { kind: 'CONSTRUCT' as const, x: 22.5, y: 9.5, hp: 60 },
                    { kind: 'CONSTRUCT' as const, x: 16.5, y: 3.5, hp: 60 },
                  ],
                },
              ].map((preset) => (
                <button
                  key={preset.wave}
                  type="button"
                  onClick={() => {
                    const nextEnemies = preset.spawns.map((s, idx) => ({
                      id: 'range-w' + preset.wave + '-' + idx + '-' + Date.now(),
                      kind: s.kind,
                      x: s.x,
                      y: s.y,
                      hp: s.hp,
                      maxHp: s.hp,
                      state: 'IDLE' as const,
                      hurtFlash: 0,
                      animPhase: idx * 1.1,
                      hoverOffset: s.kind === 'CONSTRUCT' ? 0.35 : 0,
                    }));
                    megaEnemiesRef.current = nextEnemies;
                    megaEnemyAiRef.current = {};
                    megaProjectilesRef.current = [];
                    megaCombatRef.current.hp = 100;
                    megaCombatRef.current.shield = 100;
                    megaCombatRef.current.weaponGraceTimer = rangeArmedRef.current ? 2.5 : 0;
                    megaWeaponRef.current.charge = megaWeaponRef.current.maxCharge;
                    megaWeaponRef.current.overheated = false;
                    megaWeaponRef.current.manualVent = false;
                    megaWeaponRef.current.overheatTimer = 0;
                    setRangeWave(preset.wave);
                    setShowRangeMenu(false);
                    try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
                    showWhisper('WAVE 0' + preset.wave + ' DEPLOYED // ' + nextEnemies.length + ' HOSTILES', 2600, 'CRITICAL');
                  }}
                  className="w-full text-left px-3 py-2.5 bg-[#0f172a] hover:bg-[#1e293b] border border-[#334155] hover:border-[#38bdf8] text-[11px] font-bold uppercase tracking-[0.12em] text-[#e2e8f0] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="mt-3 pt-3 border-t border-[#1e293b] flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  megaEnemiesRef.current = [];
                  megaEnemyAiRef.current = {};
                  megaProjectilesRef.current = [];
                  setShowRangeMenu(false);
                  showWhisper('RANGE CLEARED // 0 HOSTILES', 2000, 'CRITICAL');
                }}
                className="flex-1 px-3 py-2 bg-[#450a0a] hover:bg-[#7f1d1d] border border-[#ef4444]/70 text-[10px] font-bold uppercase tracking-[0.14em] text-[#fecaca] cursor-pointer"
              >
                CLEAR ARENA
              </button>
              <button
                type="button"
                onClick={() => {
                  megaCombatRef.current.hp = 100;
                  megaCombatRef.current.shield = 100;
                  megaWeaponRef.current.charge = megaWeaponRef.current.maxCharge;
                  megaWeaponRef.current.overheated = false;
                  megaWeaponRef.current.manualVent = false;
                  megaWeaponRef.current.overheatTimer = 0;
                  setShowRangeMenu(false);
                  showWhisper('SUIT 100% // CAPACITOR RECHARGED', 2000, 'CRITICAL');
                }}
                className="flex-1 px-3 py-2 bg-[#064e3b] hover:bg-[#065f46] border border-[#10b981]/70 text-[10px] font-bold uppercase tracking-[0.14em] text-[#a7f3d0] cursor-pointer"
              >
                RESTORE SUIT
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** The map editor of the dev tools. */
export function MapEditorWindow({ game }: { game: FpsGame }) {
  const {
    camRef, isMega, layout, liveGeoRef, megaEnemiesRef, megaEnemyAiRef, setShowMapEditor, showMapEditor,
    showWhisper, simRef,
  } = game;

  return (
    <>
      {isMega && showMapEditor && (
        <MegaMapEditorModal
          layoutId={layout.id}
          title={layout.title}
          playerPos={{ x: camRef.current.x, y: camRef.current.y }}
          initialData={{
            grid: liveGeoRef.current.grid,
            floorH:
              liveGeoRef.current.floorH ||
              Array.from({ length: liveGeoRef.current.grid.length }, () =>
                Array(liveGeoRef.current.grid[0].length).fill(0)
              ),
            ceilH:
              liveGeoRef.current.ceilH ||
              Array.from({ length: liveGeoRef.current.grid.length }, () =>
                Array(liveGeoRef.current.grid[0].length).fill(99)
              ),
            ceilTopH:
              liveGeoRef.current.ceilTopH ||
              Array.from({ length: liveGeoRef.current.grid.length }, () =>
                Array(liveGeoRef.current.grid[0].length).fill(99)
              ),
            scenery: liveGeoRef.current.scenery,
            terminals: liveGeoRef.current.terminals,
            start: layout.start,
            ascentStart: layout.ascentStart || layout.start,
            enemies: megaEnemiesRef.current.filter((en): en is (typeof megaEnemiesRef.current)[number] & { kind: 'SPECIMEN' | 'CONSTRUCT' } => en.kind === 'SPECIMEN' || en.kind === 'CONSTRUCT')
              .filter((e) => e.state !== 'DEAD')
              .map((e) => ({ kind: e.kind, x: e.x, y: e.y })),
          }}
          onApply={(data) => {
            const prevGrid = liveGeoRef.current.grid;
            const prevFloor = liveGeoRef.current.floorH;
            const prevCeil = liveGeoRef.current.ceilH;
            const prevCeilTop = liveGeoRef.current.ceilTopH;
            if (layout.megaLayers) {
              for (const layer of Object.values(layout.megaLayers)) {
                if (!layer) continue;
                for (let y = 0; y < data.grid.length; y++) {
                  for (let x = 0; x < data.grid[y].length; x++) {
                    if (prevGrid?.[y]?.[x] !== data.grid[y][x] && layer.grid?.[y]) {
                      layer.grid[y][x] = data.grid[y][x];
                    }
                    if ((prevFloor?.[y]?.[x] ?? 0) !== data.floorH[y][x] && layer.floorH?.[y]) {
                      layer.floorH[y][x] = data.floorH[y][x];
                    }
                    if ((prevCeil?.[y]?.[x] ?? 99) !== data.ceilH[y][x] && layer.ceilH?.[y]) {
                      layer.ceilH[y][x] = data.ceilH[y][x];
                    }
                    if ((prevCeilTop?.[y]?.[x] ?? 99) !== data.ceilTopH[y][x] && layer.ceilTopH?.[y]) {
                      layer.ceilTopH[y][x] = data.ceilTopH[y][x];
                    }
                  }
                }
              }
            }
            liveGeoRef.current.grid = data.grid;
            liveGeoRef.current.floorH = data.floorH;
            liveGeoRef.current.ceilH = data.ceilH;
            liveGeoRef.current.ceilTopH = data.ceilTopH;
            if (data.scenery) {
              liveGeoRef.current.scenery = data.scenery;
              if (layout.megaLayers) {
                for (const layer of Object.values(layout.megaLayers)) {
                  if (layer) layer.scenery = data.scenery.map((s) => ({ ...s }));
                }
              }
            }
            if (data.terminals) {
              liveGeoRef.current.terminals = data.terminals;
            }
            layout.floorH = data.floorH;
            const prevStart = layout.start;
            const startMoved =
              Boolean(data.start) &&
              (data.start!.x !== prevStart.x || data.start!.y !== prevStart.y);
            if (data.start) {
              layout.start = { ...data.start };
            }
            if (data.ascentStart) {
              layout.ascentStart = { ...data.ascentStart };
            }
            if (startMoved && data.start) {
              const sFh = data.floorH[data.start.y]?.[data.start.x] ?? 0;
              camRef.current.x = data.start.x + 0.5;
              camRef.current.y = data.start.y + 0.5;
              camRef.current.eyeZ = (sFh <= -5.5 ? 0 : sFh) + 0.5;
              simRef.current.velX = 0;
              simRef.current.velY = 0;
              simRef.current.velZ = 0;
              simRef.current.lastSafeX = camRef.current.x;
              simRef.current.lastSafeY = camRef.current.y;
              simRef.current.lastSafeZ = camRef.current.eyeZ;
            } else {
              const cgx = Math.max(0, Math.min((data.floorH[0]?.length || 1) - 1, Math.floor(camRef.current.x)));
              const cgy = Math.max(0, Math.min(data.floorH.length - 1, Math.floor(camRef.current.y)));
              const cFh = data.floorH[cgy]?.[cgx] ?? 0;
              if (cFh > -5.5) {
                camRef.current.eyeZ = cFh + 0.5;
                simRef.current.velZ = 0;
                simRef.current.lastSafeZ = cFh + 0.5;
              }
            }
            if (data.enemies) {
              megaEnemiesRef.current = data.enemies.map((e, idx) => ({
                id: 'ed-' + idx + '-' + Date.now(),
                kind: e.kind,
                x: e.x,
                y: e.y,
                hp: e.kind === 'SPECIMEN' ? 50 : 45,
                maxHp: e.kind === 'SPECIMEN' ? 50 : 45,
                state: 'IDLE',
                hurtFlash: 0,
                animPhase: idx * 0.9,
                hoverOffset: e.kind === 'CONSTRUCT' ? 0.35 : 0,
              }));
              megaEnemyAiRef.current = {};
            }
            showWhisper('MAP EDITOR // APPLIED GEOMETRY, PROPS & SPAWNS', 2400, 'CRITICAL');
          }}
          onClose={() => setShowMapEditor(false)}
        />
      )}
    </>
  );
}
