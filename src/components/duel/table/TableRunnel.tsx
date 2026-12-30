import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { BloodRunnelGaugeProps } from '../../BloodRunnelGauge';
import { duelArt } from './TableBackdrop';
import { levelEdge, levelY, placeOf, project, VIAL } from './tableGeometry';

const place = placeOf('runnel');
const FALL_MS = 520;
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const at = (x: number, y: number, z: number) => {
  const p = project(x, y, z);
  return { x: p.x - place.x, y: p.y - place.y };
};
const HEAD_GRATE = at(VIAL.x, VIAL.head - 11, 14);
const FOOT_GRATE = at(VIAL.x, VIAL.foot + 11, 14);

const sealAt = (target: number) => at(VIAL.x, levelY(4, target), VIAL.z + 20);

/** Where the blood stands, for whatever falls into the vial from outside */
export const vialSurface = (level: number, target: number) => project(VIAL.x, levelY(Math.min(target, Math.max(-5, level)), target), VIAL.z + VIAL.r);

const Callout: React.FC<{ head: string; line: React.ReactNode; style: React.CSSProperties }> = ({ head, line, style }) => (
  <div className="animate-shunt-callout pointer-events-none absolute right-full mr-2 z-40 flex flex-col items-end whitespace-nowrap leading-none font-mono uppercase" style={style}>
    <span className="text-[10.5px] font-bold tracking-[0.22em] text-[#e5c185] [text-shadow:0_1px_4px_#000]">{head}</span>
    <span className="my-[2.5px] h-px w-full bg-gradient-to-l from-[#ef4444] to-transparent" />
    <span className="text-[11.5px] font-black tracking-[0.12em] text-[#fecaca] [text-shadow:0_1px_5px_#000,0_0_10px_rgba(220,38,38,.95)]">{line}</span>
  </div>
);

const Wax: React.FC<{ children: React.ReactNode; title: string; x: number; y: number; hot?: boolean }> = ({ children, title, x, y, hot }) => (
  <div title={title} className="absolute z-30 flex items-center justify-center pointer-events-auto" style={{ left: x - 22, top: y - 10, width: 44, height: 20 }}>
    <svg viewBox="0 0 42 20" className="absolute inset-0 w-full h-full overflow-visible drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]" aria-hidden="true">
      <path d="M4 10C3 5 7 2 13 2.5C18 1 24 1 29 2.5C35 2 39 5 38 10C39 15 35 18 29 17.5C24 19 18 19 13 17.5C7 18 3 15 4 10Z" fill={hot ? '#7c1014' : '#4c090c'} stroke="#160304" strokeWidth="1.6" />
      <path d="M8 6.5C13 4 26 3.6 33 6" fill="none" stroke="#c9584a" strokeWidth="1.1" opacity=".6" />
    </svg>
    <span className="relative font-mono text-[11.5px] font-black leading-none text-[#fcd9a0] [text-shadow:0_1px_2px_#000]">{children}</span>
  </div>
);

/**
 * The Runnel is a vial gauge: blood in clear glass, read against the marks etched on it, from -5 to what the foe takes to
 * fall. The vial, its cradle and the clamp are baked pictures (one for each target and state of the clamp); the same vial
 * full of blood lies over them and is uncovered up to where the blood stands.
 */
export const TableRunnel: React.FC<BloodRunnelGaugeProps & { lite: boolean }> = ({
  scale, winTarget, isOverkill, isScaleHeavySlam, scaleRumble, isAmpouleCracked, turnNumber = 1, shuntPulseId = 0, bleedNext = 0, lite,
}) => {
  const id = useId().replace(/:/g, '');
  const target = winTarget <= 5 ? 5 : winTarget <= 10 ? 10 : 15;
  const isWon = isOverkill || scale >= winTarget;
  const level = isWon ? target : Math.max(-5, scale);
  const isShut = turnNumber === 1 && !isAmpouleCracked;
  const strains = isShut && scale >= 3;
  const clamp = isAmpouleCracked ? 'burst' : isShut ? 'shut' : 'open';
  const file = `runnel_${target}_${clamp}`;

  const [isJolting, setIsJolting] = useState(false);
  useEffect(() => {
    if (!shuntPulseId) return;
    setIsJolting(true);
    const timer = window.setTimeout(() => setIsJolting(false), 440);
    return () => window.clearTimeout(timer);
  }, [shuntPulseId]);

  // The clamp bursts in the middle of a blow: its picture must be there already
  useEffect(() => {
    for (const next of ['open', 'burst']) for (const end of ['', '_full']) new Image().src = duelArt(`runnel_${target}_${next}${end}`);
  }, [target]);

  // The blood runs to its new height and slops once against the glass
  const bloodRef = useRef<HTMLImageElement>(null);
  const edgeRef = useRef<SVGPathElement>(null);
  const shownRef = useRef(level);
  useLayoutEffect(() => {
    const show = (now: number, lean: number) => {
      const edge = levelEdge(now, target).map((p, i) => ({ x: p.x - place.x, y: p.y - place.y + lean * (i - 4) }));
      const down = [{ x: place.w, y: edge[8].y }, { x: place.w, y: place.h }, { x: 0, y: place.h }, { x: 0, y: edge[0].y }];
      if (bloodRef.current) bloodRef.current.style.clipPath = `polygon(${[...edge, ...down].map((p) => `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`).join(',')})`;
      edgeRef.current?.setAttribute('d', `M${edge.slice(1, 8).map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`);
    };
    const from = shownRef.current;
    if (from === level || lite) {
      shownRef.current = level;
      show(level, 0);
      return;
    }
    const began = performance.now();
    let frame = 0;
    const step = (t: number) => {
      const ms = Math.max(0, t - began);
      const now = from + (level - from) * easeInOut(Math.min(1, ms / FALL_MS));
      const slop = Math.max(0, ms - FALL_MS * 0.7);
      shownRef.current = now;
      show(now, slop ? 0.55 * Math.exp(-slop / 260) * Math.sin(slop / 62) : 0);
      if (ms < FALL_MS + 1100) frame = requestAnimationFrame(step);
      else { shownRef.current = level; show(level, 0); }
    };
    show(from, 0);
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [level, target, lite, file]);

  const seal = sealAt(target);
  const ticks = Array.from({ length: target + 6 }, (_, i) => i - 5).filter((n) => n !== 0 && (n === level || (n > 0 ? n < level : n > level)));
  const shake = isJolting ? 'animate-shunt-shatter' : isScaleHeavySlam ? 'animate-scale-heavy-slam' : scaleRumble ? 'animate-scale-rumble' : '';
  return (
    <div
      data-duel-part="runnel"
      className={`tbl-runnel absolute z-[1] ${shake}`}
      data-won={isWon || undefined}
      style={{ left: place.x + 28, top: place.y, width: 98, height: place.h }}
      title={`Runnel Balance: ${scale === 0 ? '0 (Balanced)' : scale > 0 ? `+${scale}` : scale} (Target +${winTarget})`}
    >
      <div className="pointer-events-none absolute top-0" style={{ left: -28, width: place.w, height: place.h }}>
        <img src={duelArt(file)} alt="" draggable={false} className="absolute inset-0 w-full h-full max-w-none" />
        <img ref={bloodRef} src={duelArt(`${file}_full`)} alt="" draggable={false} className="tbl-blood absolute inset-0 w-full h-full max-w-none" />
        <svg viewBox={`0 0 ${place.w} ${place.h}`} className="absolute inset-0 w-full h-full overflow-visible">
          <defs>
            <radialGradient id={`ember-${id}`}><stop offset="0" stopColor="#ff3a28" stopOpacity=".95" /><stop offset=".45" stopColor="#c0150f" stopOpacity=".5" /><stop offset="1" stopColor="#7a0806" stopOpacity="0" /></radialGradient>
          </defs>
          <path ref={edgeRef} fill="none" stroke="#e8705f" strokeWidth="1.5" strokeLinecap="round" opacity=".85" />
          {ticks.map((n) => [-1, 1].map((side) => {
            const y = levelY(n, target);
            const a = at(VIAL.x + side * 19.5, y, 13);
            const b = at(VIAL.x + side * 31, y, 13);
            return <path key={`${n}${side}`} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke={n === level ? '#ff4a38' : '#8a1a15'} strokeWidth={n === level ? 2.4 : 1.7} opacity={n === level ? 1 : 0.75} />;
          }))}
          {strains && <ellipse className="tbl-pulse" cx={seal.x} cy={seal.y} rx="26" ry="19" fill={`url(#ember-${id})`} style={{ mixBlendMode: 'screen' }} />}
          {isWon && <ellipse className="tbl-pulse" cx={HEAD_GRATE.x} cy={HEAD_GRATE.y} rx="38" ry="20" fill={`url(#ember-${id})`} style={{ mixBlendMode: 'screen' }} />}
          {scale <= -3 && <ellipse className="tbl-pulse" cx={FOOT_GRATE.x} cy={FOOT_GRATE.y} rx="36" ry="17" fill={`url(#ember-${id})`} style={{ mixBlendMode: 'screen' }} />}
        </svg>
      </div>
      <div className="pointer-events-none absolute top-0" style={{ left: -28, width: place.w, height: place.h }}>
        {isOverkill && <div className="absolute left-1/2 -top-[22px] -translate-x-1/2 animate-bounce font-mono text-sm font-black uppercase leading-none tracking-widest text-red-500 drop-shadow-[0_0_12px_rgba(239,68,68,1)]">Overkill</div>}
        {winTarget > 5 && <Wax x={HEAD_GRATE.x} y={HEAD_GRATE.y - 11} title={`Escalated Ritual: +${winTarget} required to tip the runnel`}>+{winTarget}</Wax>}
        {bleedNext > 0 && (
          <>
            <Wax hot x={FOOT_GRATE.x} y={FOOT_GRATE.y + 16} title={`Bleeding Out: the runnel leaks -${bleedNext} Blood at turn's end, and worsens the longer it stays open. Win the duel to close the wound.`}>-{bleedNext}</Wax>
            <span className="absolute h-[5.5px] w-[3.6px] rounded-full bg-gradient-to-b from-[#c0322c] to-[#450a0a]" style={{ left: FOOT_GRATE.x - 10, top: FOOT_GRATE.y + 24, animation: 'shuntDripA 2.2s ease-in infinite' }} />
            <span className="absolute h-[4.4px] w-[2.8px] rounded-full bg-gradient-to-b from-[#b91c1c] to-[#3a0709]" style={{ left: FOOT_GRATE.x + 9, top: FOOT_GRATE.y + 24, animation: 'shuntDripB 2.75s ease-in infinite 0.95s' }} />
          </>
        )}
      </div>
    </div>
  );
};

/** What the vial just gave or lost, in words beside it: over the cards, so nothing hides it */
export const RunnelWords: React.FC<BloodRunnelGaugeProps> = ({ winTarget, isAmpouleCracked, turnNumber = 1, shuntPulseId = 0, shuntVentedOz = 0, bleedPulse }) => (
  <div className="absolute" style={{ left: place.x + 30, top: place.y }}>
    {shuntPulseId > 0 && isAmpouleCracked && turnNumber === 1 && (
      <Callout key={`shunt-${shuntPulseId}`} head="Turn I Seal" style={{ top: sealAt(winTarget).y - 12 }} line={shuntVentedOz > 0 ? <>Shunted <span className="text-[#fde68a]">+{shuntVentedOz} oz</span></> : 'Capped at +4'} />
    )}
    {bleedPulse && bleedPulse.id > 0 && (
      <Callout key={`bleed-${bleedPulse.id}`} head="Bleeding Out" style={{ top: FOOT_GRATE.y - 14 }} line={<>Leaked <span className="text-[#fde68a]">-{bleedPulse.oz} oz</span></>} />
    )}
  </div>
);
