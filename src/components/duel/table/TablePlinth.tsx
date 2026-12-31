import React, { useEffect, useRef, useState } from 'react';
import { usePointerGaze } from '../../../hooks/usePointerGaze';
import { CursedLight } from './CursedLight';
import { duelArt } from './tableArt';
import { placeOf, PLINTH, project, SQUASH } from './tableGeometry';

const place = placeOf('plinth');
const FULL = 'absolute inset-0 w-full h-full max-w-none';
const top = project(PLINTH.x, PLINTH.y, 16);
const DISH = { w: PLINTH.r * 2 * top.k, h: PLINTH.r * 2 * top.k * SQUASH };
const LIT = { left: top.x - DISH.w / 2, top: top.y - DISH.h / 2, width: DISH.w, height: DISH.h };
const eye = project(PLINTH.x, PLINTH.y, PLINTH.eyeZ);
/** How far the pressed dish has gone down the screen */
const SUNK = project(PLINTH.x, PLINTH.y, PLINTH.eyeZ - PLINTH.sink).y - eye.y;
const EYE_AT: [number, number] = [(eye.x - place.x) / place.w, (eye.y + SUNK - place.y) / place.h];
/** The dish on its way down into its ring, first to last */
const FRAMES = ['plinth', 'plinth_sink1', 'plinth_sink2', 'plinth_sink3', 'plinth_sink4', 'plinth_down'];
const PRESS_MS = 220;
const RISE_MS = 620;
/** The light under the pointer begins this many radii from the middle of the dish, and is full this near to it */
const NEAR_FROM = 1.45;
const NEAR_FULL = 0.15;
/** The lit dish, by how far the lids are shut */
const LIT_LIDS = [['', 'plinth_full'], ['half', 'plinth_half_full'], ['shut', 'plinth_shut_full']] as const;
/** The ball behind the lids: larger than their gap, so its rim is never seen */
const BALL = 76;

interface Props {
  isPricked: boolean;
  isOurs: boolean;
  onPrick: () => void;
}

/** The lids close for a moment now and then, for as long as the eye has nothing better to do */
const useBlink = (isAwake: boolean) => {
  const [lids, setLids] = useState<'' | 'half' | 'shut'>('');
  useEffect(() => {
    if (!isAwake || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer = 0;
    const wait = () => {
      timer = window.setTimeout(() => {
        const frames = ['half', 'shut', 'half', ''] as const;
        const next = (i: number) => {
          setLids(frames[i]);
          if (i < frames.length - 1) timer = window.setTimeout(() => next(i + 1), i === 1 ? 90 : 55);
          else wait();
        };
        next(0);
      }, 3600 + Math.random() * 5200);
    };
    wait();
    return () => {
      window.clearTimeout(timer);
      setLids('');
    };
  }, [isAwake]);
  return lids;
};

/** Moves the dish: heavy iron, slow to give, quick at the end, and slower still to come back up */
const useSink = (isDown: boolean, show: (sunk: number) => void) => {
  const at = useRef(0);
  const showRef = useRef(show);
  showRef.current = show;
  useEffect(() => {
    const from = at.current;
    const to = isDown ? 1 : 0;
    if (from === to) return;
    const set = (v: number) => { at.current = v; showRef.current(v); };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { set(to); return; }
    const ms = (isDown ? PRESS_MS : RISE_MS) * Math.abs(to - from);
    const began = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - began) / ms));
      set(t === 1 ? to : from + (to - from) * (isDown ? t * t * (1.6 - 0.6 * t) : t * t * (3 - 2 * t)));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [isDown]);
};

/**
 * The dish warms as the pointer comes nearer to its middle. Writes `--lit` (it waits to be pressed) and `--warm` (how near
 * the pointer is) on `plinth`, both 0 to 1 and eased; table.css says what they light.
 */
const useWarmth = (plinth: React.RefObject<HTMLElement | null>, dish: React.RefObject<HTMLElement | null>, isAwake: boolean) => {
  const awake = useRef(isAwake);
  const wake = useRef(() => {});
  useEffect(() => {
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let near = 0;
    let warm = 0;
    let lit = 0;
    let frame = 0;
    let before = 0;
    const step = (now: number) => {
      const k = isStill ? 1 : 1 - Math.exp(-Math.min(50, Math.max(0, now - before)) / 90);
      before = now;
      const [toWarm, toLit] = awake.current ? [near, 1] : [0, 0];
      const isThere = Math.abs(toWarm - warm) < 0.004 && Math.abs(toLit - lit) < 0.004;
      warm = isThere ? toWarm : warm + (toWarm - warm) * k;
      lit = isThere ? toLit : lit + (toLit - lit) * k;
      plinth.current?.style.setProperty('--warm', warm.toFixed(3));
      plinth.current?.style.setProperty('--lit', lit.toFixed(3));
      frame = isThere ? 0 : requestAnimationFrame(step);
    };
    wake.current = () => {
      if (frame) return;
      before = performance.now();
      frame = requestAnimationFrame(step);
    };
    const goTo = (to: number) => {
      if (to === near) return;
      near = to;
      wake.current();
    };
    const onMove = (e: PointerEvent) => {
      // A finger has no hover, and a menu over the table keeps the pointer to itself
      const box = dish.current?.getBoundingClientRect();
      if (!box?.width || e.pointerType === 'touch' || !(e.target as Element).closest?.('[data-new-table]')) return goTo(0);
      const far = Math.hypot((e.clientX - box.left) / box.width - 0.5, (e.clientY - box.top) / box.height - 0.5) * 2;
      const t = Math.min(1, Math.max(0, (NEAR_FROM - far) / (NEAR_FROM - NEAR_FULL)));
      goTo(t * t * (3 - 2 * t));
    };
    const onLeave = () => goTo(0);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      cancelAnimationFrame(frame);
    };
  }, [plinth, dish]);
  useEffect(() => {
    awake.current = isAwake;
    wake.current();
  }, [isAwake]);
};

/**
 * The dish the finger is pricked on, which ends the turn. It warms as the pointer nears, sinks into its ring when pressed, and the blood runs
 * out from the eye through its cuts (`CursedLight`); it stays down and alive until the turn is done. The eye is a ball behind the opening.
 */
export const TablePlinth: React.FC<Props> = ({ isPricked, isOurs, onPrick }) => {
  const plinthRef = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLButtonElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const [isHeld, setIsHeld] = useState(false);
  const canPress = isOurs && !isPricked;
  const isDown = isPricked || (isHeld && canPress);
  const lids = useBlink(!isDown);
  useWarmth(plinthRef, ref, canPress && !isDown);
  const framesRef = useRef<(HTMLImageElement | null)[]>([]);
  const eyeRef = useRef<HTMLDivElement>(null);
  const throwLight = (glow: number) => plinthRef.current?.style.setProperty('--glow', glow.toFixed(3));
  useSink(isDown, (sunk) => {
    // The deeper picture comes in over the one before it, so nothing jumps
    const k = sunk * (FRAMES.length - 1);
    framesRef.current.forEach((el, i) => { if (el) el.style.opacity = String(i > k ? Math.max(0, 1 - (i - k)) : i === Math.floor(k) ? 1 : 0); });
    if (eyeRef.current) eyeRef.current.style.transform = `translateY(${(sunk * SUNK).toFixed(2)}px)`;
  });
  usePointerGaze(ref, (x, y) => {
    if (ballRef.current) ballRef.current.style.transform = `translate(${(x * 10).toFixed(2)}px, ${(y * 5).toFixed(2)}px)`;
  });
  const state = isPricked ? 'lit' : isOurs ? 'ready' : 'off';
  const letGo = () => setIsHeld(false);
  const litDish = LIT_LIDS.map(([shut, name]) => <img key={name} src={duelArt(name)} alt="" draggable={false} className={FULL} style={{ visibility: lids === shut ? undefined : 'hidden' }} />);
  return (
    <div ref={plinthRef} className="tbl-plinth absolute inset-0 pointer-events-none" data-state={state} data-down={isDown || undefined}>
      <span aria-hidden="true" className="tbl-bloom absolute rounded-[50%]" style={{ left: top.x - DISH.w * 0.85, top: top.y - DISH.h * 0.85, width: DISH.w * 1.7, height: DISH.h * 1.7 }} />
      <div className="tbl-dish absolute" style={{ left: place.x, top: place.y, width: place.w, height: place.h }}>
        <div ref={eyeRef} className="absolute overflow-hidden rounded-[50%] bg-[#0a0404]" style={{ left: eye.x - place.x - 31, top: eye.y - place.y - 18, width: 62, height: 36 }}>
          <div ref={ballRef} className="absolute" style={{ left: 31 - BALL / 2, top: 18 - BALL / 2, width: BALL, height: BALL }}>
            <img src={duelArt('eye')} alt="" draggable={false} className={FULL} />
            <img src={duelArt('eye_hot')} alt="" draggable={false} className={`tbl-eye-hot ${FULL}`} />
          </div>
        </div>
        {FRAMES.map((name, i) => <img key={name} ref={(el) => { framesRef.current[i] = el; }} src={duelArt(name)} alt="" draggable={false} className={FULL} style={{ opacity: i ? 0 : 1 }} />)}
        <img src={duelArt('plinth_half')} alt="" draggable={false} className={FULL} style={{ opacity: lids === 'half' && !isDown ? 1 : 0 }} />
        <img src={duelArt('plinth_shut')} alt="" draggable={false} className={FULL} style={{ opacity: lids === 'shut' && !isDown ? 1 : 0 }} />
        <div className="tbl-smoulder absolute inset-0">{litDish}</div>
        <div className="tbl-wake absolute inset-0"><div className="tbl-wake-beat absolute inset-0">{litDish}</div></div>
        <img src={duelArt('plinth_down_full')} alt="" draggable={false} className={`tbl-ember ${FULL}`} />
        <CursedLight dark="plinth_down" lit="plinth_down_full" from={EYE_AT} reach={isPricked ? 1 : isDown ? 0.2 : 0} runs={0.36} onGlow={throwLight} />
      </div>
      {/* What a lesson lights */}
      <span data-duel-part="commit" aria-hidden="true" className="absolute" style={LIT} />
      <button
        ref={ref}
        type="button"
        onPointerDown={() => setIsHeld(true)}
        onPointerUp={letGo}
        onPointerLeave={letGo}
        onPointerCancel={letGo}
        onClick={onPrick}
        disabled={!canPress}
        aria-label="End your turn"
        title={isOurs ? 'Prick your finger upon the iron dish to seal your assault' : 'Awaiting your turn...'}
        className="tbl-press absolute rounded-[50%] border-0 bg-transparent outline-none pointer-events-auto touch-manipulation"
        style={{ left: top.x - DISH.w / 2, top: top.y - DISH.h / 2, width: DISH.w, height: DISH.h }}
      />
    </div>
  );
};
