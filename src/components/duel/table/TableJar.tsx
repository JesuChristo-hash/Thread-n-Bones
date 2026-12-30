import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { bubbleAt, breath, bubbles, useBloodLife, useRisen } from './bloodLife';
import { duelArt } from './TableBackdrop';
import { JAR, JAR_FULL, fieldOf, JAR_TOP, jarFilled, jarRadius, jarSurface, levelY, placeOf, project, VIAL, type JarTier } from './tableGeometry';

const jar = placeOf('jar');
const hose = placeOf('hose');
const FULL = 'absolute inset-0 w-full h-full max-w-none';
/** The plate in the stone before the jar, where its ounces are written */
const plate = placeOf('oz');
const FIELD = fieldOf('oz');
/** Blood runs in at one steady pace (ounces a second): a large pour quicker, so nobody waits long for it */
const paceOf = (oz: number) => Math.max(4, Math.abs(oz) / 2.4);

const BUBBLES = bubbles(9, 11);
/** A beat's way through the hose, and the time from one to the next */
const HOSE_MS = 620;
const BEAT_MS = 230;
const BEATS = 4;

type Spot = { x: number; y: number; turn: number };
const lines = new Map<string, Spot[]>();
/** The middle of the hose inside its picture, from the valve to the jar: the two bends the shader draws it with (`hoseD`) */
const hoseLine = (target: number, tier: JarTier): Spot[] => {
  const key = `${target}-${tier}`;
  const known = lines.get(key);
  if (known) return known;
  type P = [number, number, number];
  const S: P = [VIAL.x + 62, levelY(4, target), 15];
  const E: P = [JAR.x, JAR.y, JAR_TOP[tier] + 14];
  const M = S.map((v, i) => v + (E[i] - v) * 0.55 + [16, 0, 30][i]) as P;
  const bend = (a: P, b: P, c: P, t: number) => {
    const [x, y, z] = a.map((v, i) => v * (1 - t) ** 2 + 2 * b[i] * t * (1 - t) + c[i] * t * t);
    const p = project(x, y, z);
    return { x: p.x - hose.x, y: p.y - hose.y };
  };
  const points = Array.from({ length: 61 }, (_, i) => {
    const t = i / 30;
    return t <= 1 ? bend(S, [S[0] + 40, S[1] - 26, S[2] + 4], M, t) : bend(M, [E[0] + 4, E[1] + 14, E[2] + 38], E, t - 1);
  });
  const made = points.map((p, i) => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(60, i + 1)];
    return { ...p, turn: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI };
  });
  lines.set(key, made);
  return made;
};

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
  const pumpRef = useRef({ isOn: false, began: -1e9, ended: 0 });
  const target = winTarget <= 5 ? 5 : winTarget <= 10 ? 10 : 15;
  const neck = project(JAR.x, JAR.y, JAR_TOP[tier] - 8);
  const foot = project(JAR.x, JAR.y, 0);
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
    // The hose has to bring it first: the jar rises once the first beat has come through
    if (isGain && !pumpRef.current.isOn) pumpRef.current = { isOn: true, began: performance.now(), ended: 0 };
    const starts = isGain ? pumpRef.current.began + HOSE_MS : 0;
    let before = performance.now();
    let frame = 0;
    const step = (t: number) => {
      const s = Math.min(0.05, Math.max(0, t - before) / 1000);
      before = t;
      if (t < starts) {
        frame = requestAnimationFrame(step);
        return;
      }
      const left = Math.abs(oz - shownRef.current);
      // It starts soft and only slows for the last drops
      const wanted = Math.max(0.6, Math.min(pace, left * 5));
      speedRef.current += (wanted - speedRef.current) * Math.min(1, s * 9);
      const by = speedRef.current * s;
      if (by >= left) {
        show(oz);
        speedRef.current = 0;
        fromRef.current = null;
        if (pumpRef.current.isOn) pumpRef.current = { ...pumpRef.current, isOn: false, ended: t };
        setIsPouring(false);
        return;
      }
      show(shownRef.current + (isGain ? by : -by));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [oz, tier, neck.x, neckY]);

  // The hose while it pumps: one beat after another swells it from the valve to the jar's neck
  const beatRefs = useRef<(SVGGElement | null)[]>([]);
  const flushRef = useRef<SVGPathElement>(null);
  const line = hoseLine(winTarget <= 5 ? 5 : winTarget <= 10 ? 10 : 15, tier);
  const drawHose = (seconds: number) => {
    const now = seconds * 1000;
    const { isOn, began, ended } = pumpRef.current;
    const lastLeft = isOn ? now : ended - HOSE_MS * 0.4;
    let used = 0;
    if (now - lastLeft < HOSE_MS && now >= began)
      for (let n = Math.max(0, Math.ceil((now - began - HOSE_MS) / BEAT_MS)); began + n * BEAT_MS <= Math.min(now, lastLeft) && used < BEATS; n++) {
        const t = (now - began - n * BEAT_MS) / HOSE_MS;
        const el = beatRefs.current[used];
        const p = line[Math.min(line.length - 1, Math.floor(t * (line.length - 1)))];
        if (el) {
          el.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.turn.toFixed(1)})`);
          el.style.opacity = Math.min(1, t * 9, (1 - t) * 9).toFixed(2);
          used++;
        }
      }
    for (let i = used; i < BEATS; i++) if (beatRefs.current[i]) beatRefs.current[i]!.style.opacity = '0';
    if (flushRef.current) flushRef.current.style.opacity = isOn ? Math.min(0.75, (now - began) / 260).toFixed(2) : Math.max(0, 0.75 - (now - ended) / 420).toFixed(2);
  };

  // What moves by itself in the jar: bubbles up the near side of the glass, an ember in its depth, a surface that rocks
  const bubblesRef = useRef<SVGGElement>(null);
  const emberRef = useRef<SVGEllipseElement>(null);
  const rockRef = useRef<SVGGElement>(null);
  const popRef = useRef<SVGCircleElement>(null);
  const risenAt = useRisen();
  const live = (seconds: number) => {
    const has = shownRef.current > 0.01;
    const top = 9 + (JAR_FULL[tier] - 9) * jarFilled(tier, shownRef.current);
    const beat = breath(seconds);
    const risen = risenAt(seconds, isPouring ? 2.6 : 1);
    drawHose(seconds);
    BUBBLES.forEach((b, i) => {
      const el = bubblesRef.current?.children[i];
      if (!el) return;
      const path = bubbleAt(b, risen);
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
    emberRef.current?.setAttribute('opacity', has ? (0.42 + 0.16 * beat).toFixed(3) : '0');
    rockRef.current?.setAttribute('transform', `rotate(${(Math.sin(seconds * 1.7) * 1.6).toFixed(2)}) scale(1 ${(1 + Math.sin(seconds * 2.3) * 0.018).toFixed(3)})`);
    const t = (seconds / 3.4) % 1;
    const n = Math.floor(seconds / 3.4) % 3;
    popRef.current?.setAttribute('transform', `translate(${[-0.3, 0.34, 0.05][n]} ${[0.3, -0.12, 0.45][n]})`);
    popRef.current?.setAttribute('r', (0.04 + t * 0.34).toFixed(3));
    popRef.current?.setAttribute('opacity', Math.max(0, 0.75 - t * 1.3).toFixed(2));
  };
  useBloodLife(live, () => pumpRef.current.isOn || performance.now() - pumpRef.current.ended < HOSE_MS, lite);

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
        style={{ left: neck.x - 58, top: neck.y - 18, width: 116, height: foot.y + 64 - neck.y }}
      >
        <div className="pointer-events-none absolute" style={{ left: jar.x - neck.x + 58, top: jar.y - neck.y + 18, width: jar.w, height: jar.h }}>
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
        <svg viewBox={`0 0 ${hose.w} ${hose.h}`} className="absolute inset-0 w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <radialGradient id={`beat-${id}`}><stop offset="0" stopColor="#ff6a44" /><stop offset=".4" stopColor="#d3200f" stopOpacity=".95" /><stop offset=".75" stopColor="#8c0c08" stopOpacity=".6" /><stop offset="1" stopColor="#5a0504" stopOpacity="0" /></radialGradient>
          </defs>
          <path ref={flushRef} d={`M${line.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`} fill="none" stroke="#b3150c" strokeWidth="9" strokeLinecap="round" style={{ opacity: 0, mixBlendMode: 'screen' }} />
          {Array.from({ length: BEATS }, (_, i) => (
            <g key={i} ref={(el) => { beatRefs.current[i] = el; }} style={{ opacity: 0 }}>
              <path d="M-19 -6.4C-11 -6.8 -8 -9.8 0 -9.8S11 -6.8 19 -6.4V6.4C11 6.8 8 9.8 0 9.8S-11 6.8 -19 6.4Z" fill="#4a0807" fillOpacity=".72" />
              <path d="M-19 -6.8C-11 -7.2 -8 -10.2 0 -10.2S11 -7.2 19 -6.8M-19 6.8C-11 7.2 -8 10.2 0 10.2S11 7.2 19 6.8" fill="none" stroke="#140403" strokeWidth="1.5" />
              <ellipse rx="19" ry="8.6" fill={`url(#beat-${id})`} style={{ mixBlendMode: 'screen' }} />
              <path d="M-15 -5L-6 6M-6 -8L4 8M4 -8L13 6M-13 5L-4 -8M-4 8L6 -8M6 7L15 -5" fill="none" stroke="#d8ae74" strokeWidth="1.1" opacity=".6" />
              <path d="M-7 -5.8Q0 -7.6 7 -5.8" fill="none" stroke="#ffd3b8" strokeWidth="1.3" strokeLinecap="round" opacity=".6" />
            </g>
          ))}
        </svg>
      </div>
      <div className="absolute" data-pouring={isPouring || undefined} style={{ left: plate.x, top: plate.y, width: plate.w, height: plate.h }}>
        <img src={duelArt('plate_oz')} alt="" draggable={false} className={FULL} />
        <span className="tbl-punched absolute flex items-center justify-center gap-[5px] whitespace-nowrap font-['Cinzel',_serif] font-black leading-none" style={FIELD}>
          <span className="text-[21px]">{shownOz}</span><span className="text-[15.5px] tracking-[0.05em]">OZ</span>
        </span>
      </div>
      {gain !== null && <span className="tbl-gain absolute whitespace-nowrap font-['Cinzel',_serif] text-[16px] font-black text-[#f5b3a0] [text-shadow:0_1px_3px_#000,0_0_6px_#000]" style={{ left: plate.x + plate.w - 6, top: plate.y + 18 }}>+{gain}</span>}
    </div>
  );
};
