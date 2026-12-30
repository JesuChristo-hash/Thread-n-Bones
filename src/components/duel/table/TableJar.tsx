import React, { useId } from 'react';
import { getJarFill, useJarCount } from '../../DuelTelemetryBanner';
import { duelArt } from './TableBackdrop';
import { JAR, JAR_TOP, jarSurface, placeOf, project, type JarTier } from './tableGeometry';

const jar = placeOf('jar');
const hose = placeOf('hose');
/** Where the ounces are written on each jar's front */
const NUMBER_Y: Record<JarTier, number> = { 1: 490, 2: 478, 3: 470 };

interface Props {
  oz: number;
  tier: JarTier;
  winTarget: number;
  isOverkill: boolean;
}

/** The hose from the vial and the jar it fills. As with the vial, blood is a second picture uncovered to its height. */
export const TableJar: React.FC<Props> = ({ oz, tier, winTarget, isOverkill }) => {
  const id = useId().replace(/:/g, '');
  const { shownOz, delta } = useJarCount(oz);
  const isPouring = isOverkill || delta !== null;
  const target = winTarget <= 5 ? 5 : winTarget <= 10 ? 10 : 15;
  const top = jarSurface(tier, getJarFill(tier, shownOz) / 100);
  const neck = project(JAR.x, JAR.y, JAR_TOP[tier] - 6);
  const s = { x: top.x - jar.x, y: top.y - jar.y };
  return (
    <div className="absolute inset-0 pointer-events-none z-[2]">
      <div
        data-duel-part="jar"
        className="tbl-jar absolute pointer-events-auto"
        data-pouring={isPouring || undefined}
        title={`Blood Bank: ${oz} oz Overkill Blood`}
        style={{ left: 1004, top: neck.y - 14, width: 108, height: 536 - neck.y + 14 }}
      >
        <div className="pointer-events-none absolute" style={{ left: jar.x - 1004, top: jar.y - neck.y + 14, width: jar.w, height: jar.h }}>
          <img src={duelArt(`jar_${tier}`)} alt="" draggable={false} className="absolute inset-0 w-full h-full max-w-none" />
          {shownOz > 0 && (
            <>
              <img src={duelArt(`jar_${tier}_full`)} alt="" draggable={false} className="absolute inset-0 w-full h-full max-w-none" style={{ clipPath: `inset(${s.y.toFixed(1)}px 0 0 0)` }} />
              <div className="absolute inset-0" style={{ maskImage: `url(${duelArt(`jar_${tier}_full`)})`, WebkitMaskImage: `url(${duelArt(`jar_${tier}_full`)})`, maskSize: '100% 100%', WebkitMaskSize: '100% 100%' }}>
                <svg viewBox={`0 0 ${jar.w} ${jar.h}`} className="absolute inset-0 w-full h-full">
                  <defs>
                    <linearGradient id={`face-${id}`} x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stopColor="#4d0d0d" /><stop offset="1" stopColor="#7d1715" /></linearGradient>
                  </defs>
                  <ellipse cx={s.x} cy={s.y} rx={top.rx} ry={top.ry} fill={`url(#face-${id})`} stroke="#c24a3e" strokeOpacity=".5" strokeWidth="1.2" />
                </svg>
              </div>
              {isPouring && (
                <svg viewBox={`0 0 ${jar.w} ${jar.h}`} className="absolute inset-0 w-full h-full">
                  <path className="tbl-stream" d={`M${neck.x - jar.x} ${neck.y - jar.y + 18} V${s.y}`} stroke="#c0211c" strokeWidth="3.4" strokeLinecap="round" />
                  <ellipse className="tbl-ring" cx={s.x} cy={s.y} rx="12" ry="8" fill="none" stroke="#ff8a78" strokeWidth="1.4" />
                </svg>
              )}
            </>
          )}
        </div>
      </div>
      <div className="tbl-hose absolute" data-pouring={isPouring || undefined} style={{ left: hose.x, top: hose.y, width: hose.w, height: hose.h }}>
        <img src={duelArt(`hose_${target}_${tier}`)} alt="" draggable={false} className="absolute inset-0 w-full h-full max-w-none" />
        <img src={duelArt(`hose_${target}_${tier}_full`)} alt="" draggable={false} className="tbl-hose-blood absolute inset-0 w-full h-full max-w-none" style={{ opacity: oz > 0 || isPouring ? undefined : 0 }} />
      </div>
      <div className="absolute flex flex-col items-center -translate-x-1/2 leading-none font-['Cinzel',_serif] font-black" style={{ left: 1063, top: NUMBER_Y[tier] - 16 }}>
        <span className="text-[20px] text-[#f3e4c8]" style={{ WebkitTextStroke: '4px #0c0303', paintOrder: 'stroke fill' }}>{shownOz}</span>
        <span className="mt-[3px] pl-[2px] text-[9px] tracking-[0.2em] text-[#e9b7a4]" style={{ WebkitTextStroke: '2.6px #1c0304', paintOrder: 'stroke fill' }}>OZ</span>
      </div>
      {delta !== null && <span className="tbl-gain absolute font-['Cinzel',_serif] text-[13px] font-black text-[#f0a594] [text-shadow:0_1px_3px_#000,0_0_6px_#000]" style={{ left: 1112, top: NUMBER_Y[tier] - 26 }}>+{delta} oz</span>}
    </div>
  );
};
