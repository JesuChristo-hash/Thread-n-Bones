import React from 'react';
import type { FpsGame } from './fpsGame';

/** Error 803: Sector 00 falls over and is put together again. Its timers are in the screen. */
export function Error803Boot({ game }: { game: FpsGame }) {
  const { sector00Boot } = game;

  return (
    <>
      {sector00Boot !== 'NONE' && (
        <div
          className="absolute inset-0 z-40 pointer-events-none overflow-hidden font-mono select-none"
          style={{
            backgroundColor:
              sector00Boot === 'FLASH'
                ? 'rgba(226,232,240,0.34)'
                : sector00Boot === 'REBUILD'
                  ? 'rgba(14,165,233,0.14)'
                  : sector00Boot === 'VOID_HOLD'
                    ? 'transparent'
                    : sector00Boot === 'SCAN'
                      ? '#05070b'
                      : '#040507',
            backgroundImage:
              sector00Boot === 'REBUILD'
                ? 'linear-gradient(to right, rgba(56,189,248,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.12) 1px, transparent 1px)'
                : sector00Boot === 'VOID_HOLD'
                  ? 'radial-gradient(circle at center, transparent 58%, rgba(4,6,10,0.68) 100%), repeating-linear-gradient(0deg, rgba(148,163,184,0.04) 0px, rgba(148,163,184,0.04) 1px, transparent 1px, transparent 4px)'
                  : 'repeating-linear-gradient(0deg, rgba(220,38,38,0.10) 0px, rgba(220,38,38,0.10) 2px, transparent 2px, transparent 6px)',
            backgroundSize: sector00Boot === 'REBUILD' ? '28px 28px' : undefined,
          }}
        >
          {sector00Boot === 'CRASH' && (
            <>
              <div
                className="absolute inset-x-0 top-[24%] h-4 bg-[#ef4444]/35 border-y border-[#38bdf8]/40"
                style={{ animation: 'err803Tear 0.22s steps(2, end) infinite' }}
              />
              <div
                className="absolute inset-x-0 top-[68%] h-3 bg-[#38bdf8]/25 border-y border-[#ef4444]/50"
                style={{ animation: 'err803Tear 0.19s steps(3, end) infinite reverse' }}
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                <div
                  className="max-w-lg w-full px-6 py-5 bg-[#07090d]/95 border border-[#ef4444]/85 shadow-[0_0_38px_rgba(220,38,38,0.45)]"
                  style={{ animation: 'err803Jitter 0.24s steps(2, end) infinite' }}
                >
                  <div className="text-xs sm:text-sm font-bold uppercase tracking-[0.26em] text-[#f87171]">
                    ERR_803 // KERNEL_FAULT // GEOMETRY POINTER NULL
                  </div>
                  <div className="mt-2.5 text-[10px] tracking-[0.18em] text-[#94a3b8] uppercase space-y-1">
                    <div>0x00000323 : SEG_FAULT AT SECTOR_00_TABLE+0x803</div>
                    <div className="text-[#38bdf8]/80">0x803F00A0 : 7F 45 4C 46 // MESH_BUFFER CORRUPT</div>
                    <div className="text-[#f87171]/80">DUMPING STACK -&gt; EMERGENCY RECOVERY MODE</div>
                  </div>
                </div>
              </div>
            </>
          )}

          {sector00Boot === 'SCAN' && (
            <>
              <div
                className="absolute inset-x-0 h-10 bg-gradient-to-b from-transparent via-[#38bdf8]/25 to-[#ef4444]/20"
                style={{ animation: 'err803ScanSweep 1.15s linear infinite' }}
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                <div className="max-w-lg w-full px-6 py-5 bg-[#070a10]/95 border border-[#dc2626]/75 shadow-[0_0_32px_rgba(220,38,38,0.3)]">
                  <div className="text-xs sm:text-sm font-bold uppercase tracking-[0.28em] text-[#f87171]">
                    ERROR 803 // UNDEFINED STATE
                  </div>
                  <div className="mt-2.5 text-[10px] tracking-[0.2em] text-[#cbd5e1] uppercase">
                    0x00000323 // SECTOR_GEOMETRY: NULL
                  </div>
                  <div className="mt-1 text-[10px] tracking-[0.16em] text-[#64748b] uppercase">
                    TCP/443: UNREACHABLE // HOST_ROUTE: INTERRUPTED
                  </div>
                  <div className="mt-3 text-[10px] tracking-[0.18em] text-[#38bdf8] uppercase">
                    ALLOCATING FALLBACK MESH [00-BLANK]...
                  </div>
                  <div className="mt-3 w-full h-2 bg-[#0f172a] border border-[#334155] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#dc2626] via-[#f87171] to-[#38bdf8]"
                      style={{ width: '80.3%', animation: 'err803Flicker 0.35s steps(2, end) infinite' }}
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between text-[9px] tracking-[0.18em] text-[#94a3b8]">
                    <span>RECOVERY_PASS</span>
                    <span className="text-[#f87171]">80.3% [STALLED]</span>
                  </div>
                </div>
              </div>
            </>
          )}

          {sector00Boot === 'VOID_HOLD' && (
            <div className="absolute inset-x-0 bottom-8 flex justify-center px-4">
              <div
                className="px-4 py-1.5 bg-[#05080d]/80 border border-[#475569]/70 text-[10px] tracking-[0.22em] text-[#94a3b8] uppercase"
                style={{ animation: 'err803Flicker 0.9s ease-in-out infinite' }}
              >
                ERR 803 // FALLBACK PAD ACTIVE // AWAITING GEOMETRY RESOLUTION...
              </div>
            </div>
          )}

          {sector00Boot === 'REBUILD' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
              <div className="px-6 py-3.5 bg-[#06101c]/90 border border-[#38bdf8]/80 shadow-[0_0_32px_rgba(56,189,248,0.35)]">
                <div className="text-xs sm:text-sm font-bold uppercase tracking-[0.26em] text-[#7dd3fc]">
                  GEOMETRY TABLE RESOLVED // MATERIALIZING SECTOR 00
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}

/** The blast door between two sectors. */
export function SectorShutter({ game }: { game: FpsGame }) {
  const { floorTransition } = game;

  return (
    <>
      {floorTransition && (
        <div
          className="absolute inset-0 z-50 pointer-events-auto overflow-hidden font-mono select-none"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {/* Top heavy armored door leaf */}
          <div
            className="absolute inset-x-0 top-0 h-1/2 bg-[#0b1016] border-b-4 border-[#1e293b] transition-transform duration-[440ms] ease-in-out flex flex-col justify-end items-center pb-3"
            style={{
              transform:
                floorTransition.phase === 'ARMING' || floorTransition.phase === 'OPENING'
                  ? 'translateY(-102%)'
                  : 'translateY(0%)',
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 2px, transparent 2px, transparent 36px)',
            }}
          >
            <div className="w-40 h-1.5 bg-[#334155]" />
          </div>

          {/* Bottom heavy armored door leaf */}
          <div
            className="absolute inset-x-0 bottom-0 h-1/2 bg-[#0b1016] border-t-4 border-[#1e293b] transition-transform duration-[440ms] ease-in-out flex flex-col justify-start items-center pt-3"
            style={{
              transform:
                floorTransition.phase === 'ARMING' || floorTransition.phase === 'OPENING'
                  ? 'translateY(102%)'
                  : 'translateY(0%)',
              backgroundImage:
                'repeating-linear-gradient(90deg, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 2px, transparent 2px, transparent 36px)',
            }}
          >
            <div className="w-40 h-1.5 bg-[#334155]" />
          </div>

          {/* Center seam telemetry readout during hold/seal */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center transition-opacity duration-200"
            style={{
              opacity:
                floorTransition.phase === 'ARMING' || floorTransition.phase === 'OPENING' ? 0 : 1,
            }}
          >
            <div className="px-5 py-2.5 bg-[#06090d]/95 border border-[#475569] border-l-2 border-l-[#dc2626] text-center shadow-[0_0_24px_rgba(0,0,0,0.9)]">
              <div className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#94a3b8]">
                {floorTransition.direction === 'ASCEND'
                  ? '▲ LIFT INTERLOCK // ASCENDING'
                  : floorTransition.direction === 'DESCEND'
                    ? '▼ DROP SHAFT // DESCENDING'
                    : '▲ SURFACE BULKHEAD // DECOMPRESSING'}
              </div>
              <div className="text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[#e2e8f0] mt-1">
                {floorTransition.label}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
