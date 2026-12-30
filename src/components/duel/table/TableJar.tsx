import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { bubbleAt, bubbles, heart, useBloodLife } from './bloodLife';
import { duelArt } from './TableBackdrop';
import { JAR, JAR_FULL, JAR_TOP, jarFilled, jarRadius, jarSurface, placeOf, project, type JarTier } from './tableGeometry';

const jar = placeOf('jar');
const hose = placeOf('hose');
const FULL = 'absolute inset-0 w-full h-full max-w-none';
/** Where the ounces are written on each jar's front */
const NUMBER_Y: Record<JarTier, number> = { 1: 466, 2: 466, 3: 487 };
/** Blood runs in at one steady pace (ounces a second): a large pour quicker, so nobody waits long for it */
const paceOf = (oz: number) => Math.max(4, Math.abs(oz) / 2.4);

const BUBBLES = bubbles(9, 11);

interface Props {
  oz: number;
  tier: JarTier;
  winTarget: number;
  lite: boolean;
}

/**
 * The hose from the vial and the jar it fills. Blood is a second picture uncovered to its height, its surface is drawn on
 * it, and the near side of the glass lies over both. The surface rises for as long as it pours; the number follows it.
 */
export const TableJar: React.FC<Props> = ({ oz, tier, winTarget, lite }) => {
  const id = useId().replace(/:/g, '');
  const shownRef = useRef(oz);
  const speedRef = useRef(0);
  const fromRef = useRef<number | null>(null);
  const [shownOz, setShownOz] = useState(oz);
  const [gain, setGain] = useState<number | null>(null);
  const [isPouring, setIsPouring] = useState(false);
  const bloodRef = useRef<HTMLImageElement>(null);
  const faceRef = useRef<SVGGElement>(null);
  const streamRef = useRef<SVGPathElement>(null);
  const target = winTarget <= 5 ? 5 : winTarget <= 10 ? 10 : 15;
  const neck = project(JAR.x, JAR.y, JAR_TOP[tier] - 8);
  const neckY = neck.y - jar.y;

  useLayoutEffect(() => {
    const show = (now: number) => {
      shownRef.current = now;
      const s = jarSurface(tier, jarFilled(tier, now));
      const y = s.y - jar.y;
      if (bloodRef.current) bloodRef.current.style.clipPath = now > 0.01 ? `inset(${y.toFixed(2)}px 0 0 0)` : 'inset(100% 0 0 0)';
      faceRef.current?.setAttribute('transform', `translate(${(s.x - jar.x).toFixed(2)} ${y.toFixed(2)}) scale(${s.rx.toFixed(2)} ${s.ry.toFixed(2)})`);
      if (faceRef.current) faceRef.current.style.opacity = now > 0.01 ? '1' : '0';
      streamRef.current?.setAttribute('d', `M${neck.x - jar.x} ${neckY}V${Math.max(neckY, y + 2).toFixed(1)}`);
      setShownOz(Math.round(now));
    };
    const from = shownRef.current;
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (from === oz || isStill) {
      show(oz);
      return;
    }
    show(from);
    const isGain = oz > from;
    setIsPouring(isGain);
    // More may come while it still pours: the same pour goes on, only further
    if (!isGain) fromRef.current = null;
    else {
      fromRef.current ??= from;
      setGain(Math.round(oz - fromRef.current));
    }
    const pace = paceOf(oz - from);
    let before = performance.now();
    let frame = 0;
    const step = (t: number) => {
      const s = Math.min(0.05, Math.max(0, t - before) / 1000);
      before = t;
      const left = Math.abs(oz - shownRef.current);
      // It starts soft and only slows for the last drops
      const wanted = Math.max(0.6, Math.min(pace, left * 5));
      speedRef.current += (wanted - speedRef.current) * Math.min(1, s * 9);
      const by = speedRef.current * s;
      if (by >= left) {
        show(oz);
        speedRef.current = 0;
        fromRef.current = null;
        setIsPouring(false);
        return;
      }
      show(shownRef.current + (isGain ? by : -by));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [oz, tier, neck.x, neckY]);

  // What moves by itself in the jar: bubbles up the near side of the glass, an ember in its depth, a surface that rocks
  const bubblesRef = useRef<SVGGElement>(null);
  const emberRef = useRef<SVGEllipseElement>(null);
  const rockRef = useRef<SVGGElement>(null);
  const popRef = useRef<SVGCircleElement>(null);
  const live = (seconds: number) => {
    const has = shownRef.current > 0.01;
    const top = 9 + (JAR_FULL[tier] - 9) * jarFilled(tier, shownRef.current);
    const beat = heart(seconds);
    BUBBLES.forEach((b, i) => {
      const el = bubblesRef.current?.children[i];
      if (!el) return;
      const path = bubbleAt(b, seconds, isPouring ? 2.6 : 1);
      const up = Math.min(1, path);
      const z = 12 + Math.max(2, top - 12) * up;
      const a = -Math.PI / 2 + b.across * 1.15;
      const r = jarRadius(tier, z) - 9;
      const q = project(JAR.x + r * Math.cos(a) + Math.sin(seconds * 1.9 + i * 2) * 1.6, JAR.y + r * Math.sin(a), z);
      const burst = Math.max(0, (path - 1) / 0.12);
      el.setAttribute('transform', `translate(${(q.x - jar.x).toFixed(1)} ${(q.y - jar.y).toFixed(1)}) scale(${(b.size * (0.6 + 0.6 * up) * (1 + burst)).toFixed(2)})`);
      el.setAttribute('opacity', (has ? Math.min(1, up * 8) * (1 - burst) : 0).toFixed(2));
    });
    const mid = project(JAR.x, JAR.y - jarRadius(tier, top / 2), top * 0.42);
    emberRef.current?.setAttribute('transform', `translate(${(mid.x - jar.x + Math.sin(seconds * 0.6) * 7).toFixed(1)} ${(mid.y - jar.y).toFixed(1)})`);
    emberRef.current?.setAttribute('opacity', has ? (0.34 + 0.34 * beat + (isPouring ? 0.2 : 0)).toFixed(2) : '0');
    rockRef.current?.setAttribute('transform', `rotate(${(Math.sin(seconds * 1.7) * 1.6).toFixed(2)}) scale(1 ${(1 + Math.sin(seconds * 2.3) * 0.018).toFixed(3)})`);
    const t = (seconds / 3.4) % 1;
    const n = Math.floor(seconds / 3.4) % 3;
    popRef.current?.setAttribute('transform', `translate(${[-0.3, 0.34, 0.05][n]} ${[0.3, -0.12, 0.45][n]})`);
    popRef.current?.setAttribute('r', (0.04 + t * 0.34).toFixed(3));
    popRef.current?.setAttribute('opacity', Math.max(0, 0.75 - t * 1.3).toFixed(2));
  };
  useBloodLife(live, () => false, lite);

  useEffect(() => {
    if (gain === null || isPouring) return;
    const timer = window.setTimeout(() => setGain(null), 900);
    return () => window.clearTimeout(timer);
  }, [gain, isPouring]);

  const mask = `url(${duelArt(`jar_${tier}_full`)})`;
  return (
    <div className="absolute inset-0 pointer-events-none z-[2]">
      <div
        data-duel-part="jar"
        className="tbl-jar absolute pointer-events-auto"
        data-pouring={isPouring || undefined}
        title={`Blood Bank: ${oz} oz Overkill Blood`}
        style={{ left: 1006, top: neck.y - 18, width: 116, height: 522 - neck.y }}
      >
        <div className="pointer-events-none absolute" style={{ left: jar.x - 1006, top: jar.y - neck.y + 18, width: jar.w, height: jar.h }}>
          <img src={duelArt(`jar_${tier}`)} alt="" draggable={false} className={FULL} />
          <img ref={bloodRef} src={duelArt(`jar_${tier}_full`)} alt="" draggable={false} className={FULL} style={{ clipPath: 'inset(100% 0 0 0)' }} />
          <div className="absolute inset-0" style={{ maskImage: mask, WebkitMaskImage: mask, maskSize: '100% 100%', WebkitMaskSize: '100% 100%' }}>
            <svg viewBox={`0 0 ${jar.w} ${jar.h}`} className="absolute inset-0 w-full h-full">
              <defs>
                <radialGradient id={`face-${id}`} cx=".5" cy=".5" r=".5" fx=".34" fy=".3">
                  <stop offset="0" stopColor="#4a0a0a" /><stop offset=".5" stopColor="#2b0506" /><stop offset=".9" stopColor="#180203" /><stop offset="1" stopColor="#3f0908" />
                </radialGradient>
                <radialGradient id={`life-${id}`}><stop offset="0" stopColor="#ff4a26" stopOpacity=".8" /><stop offset=".45" stopColor="#c4170d" stopOpacity=".45" /><stop offset="1" stopColor="#7a0806" stopOpacity="0" /></radialGradient>
              </defs>
              <ellipse ref={emberRef} rx="40" ry="30" fill={`url(#life-${id})`} style={{ mixBlendMode: 'screen' }} opacity="0" />
              <g ref={bubblesRef}>
                {BUBBLES.map((b) => <g key={b.from} opacity="0"><circle r="3.4" fill="#3a0606" fillOpacity=".5" stroke="#d2482f" strokeWidth=".9" /><path d="M-1.8 -.8A2 2 0 0 1 -.2 -2" fill="none" stroke="#ffd9c2" strokeWidth=".8" strokeLinecap="round" /></g>)}
              </g>
              <g ref={faceRef}><g ref={rockRef}>
                <circle r="1" fill={`url(#face-${id})`} stroke="#8c241d" strokeWidth="1.3" vectorEffect="non-scaling-stroke" />
                <path d="M-.80 -.26A.86 .86 0 0 1 -.18 -.82" fill="none" stroke="#d9b7a2" strokeWidth="1.5" strokeLinecap="round" opacity=".5" vectorEffect="non-scaling-stroke" />
                {[[-0.32, 0.38, 0.05], [-0.22, 0.45, 0.032], [0.4, -0.1, 0.04], [0.46, 0.0, 0.026]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#260405" stroke="#7a201a" strokeWidth=".7" vectorEffect="non-scaling-stroke" />)}
                {isPouring && <circle className="tbl-ring" r=".34" fill="none" stroke="#a83a2e" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />}
                <circle ref={popRef} fill="none" stroke="#c04a38" strokeWidth="1" vectorEffect="non-scaling-stroke" opacity="0" />
              </g></g>
              <path ref={streamRef} className="tbl-stream" fill="none" stroke="#5c0c0b" strokeWidth="3.6" strokeLinecap="round" style={{ opacity: isPouring ? 1 : 0 }} />
            </svg>
          </div>
          <img src={duelArt(`jar_${tier}_front`)} alt="" draggable={false} className={FULL} />
        </div>
      </div>
      <div className="tbl-hose absolute" data-pouring={isPouring || undefined} style={{ left: hose.x, top: hose.y, width: hose.w, height: hose.h }}>
        <img src={duelArt(`hose_${target}_${tier}`)} alt="" draggable={false} className={FULL} />
        <img src={duelArt(`hose_${target}_${tier}_full`)} alt="" draggable={false} className={`tbl-hose-blood ${FULL}`} style={{ opacity: oz > 0 || isPouring ? undefined : 0 }} />
      </div>
      <div className="absolute flex flex-col items-center -translate-x-1/2 leading-none font-['Cinzel',_serif] font-black" style={{ left: project(JAR.x, JAR.y, 40).x, top: NUMBER_Y[tier] - 16 }}>
        <span className="text-[22px] text-[#f3e4c8]" style={{ WebkitTextStroke: '4px #0c0303', paintOrder: 'stroke fill' }}>{shownOz}</span>
        <span className="mt-[2px] pl-[1px] text-[12px] tracking-[0.1em] text-[#e9b7a4]" style={{ WebkitTextStroke: '2.6px #1c0304', paintOrder: 'stroke fill' }}>OZ</span>
      </div>
      {gain !== null && <span className="tbl-gain absolute whitespace-nowrap font-['Cinzel',_serif] text-[13px] font-black text-[#f0a594] [text-shadow:0_1px_3px_#000,0_0_6px_#000]" style={{ left: 1118, top: NUMBER_Y[tier] - 34 }}>+{gain} oz</span>}
    </div>
  );
};
