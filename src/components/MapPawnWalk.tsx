import React, { useLayoutEffect, useRef } from 'react';
import { ChiptuneAudio } from '../audio/ChiptuneAudio';
import type { MapNode } from '../data/mapGenerator';
import { isBrowserKey } from '../hooks/useScreenTransition';
import { MapFigurineToken } from './MapFigurineTokens';

/** Two short steps, then one long one that comes down hard. `at` is time, `along` is distance, both 0 to 1. */
const STEPS = [
  { at: 0, along: 0, lift: 6, tilt: -7 },
  { at: 0.28, along: 0.24, lift: 6, tilt: 7 },
  { at: 0.55, along: 0.5, lift: 17, tilt: -6 },
];
const WALK_MS = 390;
const FRAMES = 26;
/** How long the landing has to itself before the screen starts to change */
const LANDED_MS = 90;
const BOSS_LIFT = 1.5;

const DUST = [
  { x: -30, y: -5, size: 5 },
  { x: -21, y: -13, size: 3 },
  { x: -36, y: 3, size: 3 },
  { x: 29, y: -6, size: 5 },
  { x: 22, y: -14, size: 3 },
  { x: 37, y: 2, size: 3 },
];

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** The curve carved between two places, in the slab's own units */
export const getTrail = (from: MapNode, to: MapNode, width: number, height: number) => {
  const x1 = (from.x / 100) * width;
  const y1 = (from.y / 100) * height;
  const x2 = (to.x / 100) * width;
  const y2 = (to.y / 100) * height;
  const midX = (x1 + x2) / 2 + (from.col % 2 === 0 ? 10 : -10);
  const midY = (y1 + y2) / 2;
  return {
    d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
    pointAt: (t: number) => ({
      x: (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * midX + t * t * x2,
      y: (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * midY + t * t * y2,
    }),
  };
};

/** Where the pawn is, how high and how far it leans, at any moment of the walk */
const poseAt = (time: number) => {
  let i = STEPS.length - 1;
  while (i > 0 && time < STEPS[i].at) i--;
  const step = STEPS[i];
  const end = STEPS[i + 1] ?? { at: 1, along: 1 };
  const isLast = i === STEPS.length - 1;
  const u = (time - step.at) / (end.at - step.at);
  const glide = u * u * (3 - 2 * u);
  const air = isLast ? Math.pow(u, 1.4) : u; // the last step hangs, then drops
  return {
    along: step.along + (end.along - step.along) * glide,
    lift: step.lift * 4 * air * (1 - air),
    tilt: step.tilt * Math.sin(Math.PI * u),
  };
};

interface MapPawnWalkProps {
  from: MapNode;
  to: MapNode;
  /** The slab's own units, as its trails are drawn */
  slabWidth: number;
  slabHeight: number;
  /** Shaken when the pawn lands; also where the piece it lands on is found */
  slabRef: React.RefObject<HTMLElement | null>;
  lite: boolean;
  onThud: () => void;
  /** The pawn is down and the landing has been seen */
  onArrive: () => void;
}

/**
 * The pawn's walk from one place to the next. It stays standing where it landed until the map is gone. Every part
 * runs on the same timeline off the main thread, so entering a duel cannot stall the landing, and any key or click
 * skips straight to it.
 */
export const MapPawnWalk: React.FC<MapPawnWalkProps> = ({
  from,
  to,
  slabWidth,
  slabHeight,
  slabRef,
  lite,
  onThud,
  onArrive,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const callbacksRef = useRef({ onThud, onArrive });
  callbacksRef.current = { onThud, onArrive };
  const isBoss = to.type === 'boss';
  const trail = getTrail(from, to, slabWidth, slabHeight);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const part = (name: string) => root.querySelector<HTMLElement>(`[data-walk="${name}"]`);
    const still = reducedMotion();
    const pxX = root.offsetWidth / slabWidth;
    const pxY = root.offsetHeight / slabHeight;
    const start = trail.pointAt(0);
    const poses = Array.from({ length: FRAMES + 1 }, (_, i) => poseAt(i / FRAMES));
    const animations: Animation[] = [];
    const play = (el: Element | null, frames: Keyframe[], options: KeyframeAnimationOptions) => {
      if (el) animations.push(el.animate(frames, { fill: 'both', ...options }));
    };

    play(
      part('pawn'),
      poses.map(pose => {
        const p = trail.pointAt(pose.along);
        return { transform: `translate3d(${((p.x - start.x) * pxX).toFixed(2)}px, ${((p.y - start.y) * pxY).toFixed(2)}px, 0)` };
      }),
      { duration: WALK_MS }
    );
    play(
      part('lift'),
      poses.map(pose => ({
        transform: `translate3d(0, ${(-pose.lift * (isBoss ? BOSS_LIFT : 1)).toFixed(2)}px, 0) rotate(${pose.tilt.toFixed(2)}deg)`,
      })),
      { duration: WALK_MS }
    );
    play(
      part('shadow'),
      poses.map(pose => ({
        transform: `translate3d(${(pose.lift * 0.35).toFixed(2)}px, 0, 0) scale(${(1 - pose.lift * 0.016).toFixed(3)})`,
        opacity: (1 - pose.lift * 0.022).toFixed(3),
      })),
      { duration: WALK_MS }
    );
    play(part('blood'), poses.map(pose => ({ strokeDashoffset: (1 - pose.along).toFixed(3) })), { duration: WALK_MS });
    // The piece standing there makes room as the pawn comes down on it
    play(
      slabRef.current?.querySelector(`[data-map-piece="${to.id}"]`) ?? null,
      [
        { opacity: 1, scale: '1' },
        { opacity: 1, scale: '1', offset: 0.6, easing: 'ease-in' },
        { opacity: 0, scale: '0.8', offset: 0.92 },
        { opacity: 0, scale: '0.8' },
      ],
      { duration: WALK_MS }
    );
    play(
      part('squash'),
      [
        { transform: 'scale(1, 1)', easing: 'ease-out' },
        { transform: 'scale(1.14, 0.83)', offset: 0.24, easing: 'ease-in-out' },
        { transform: 'scale(0.96, 1.05)', offset: 0.6, easing: 'ease-in-out' },
        { transform: 'scale(1, 1)' },
      ],
      { duration: 210, delay: WALK_MS }
    );
    play(
      part('ring'),
      [
        { transform: 'scale(0.35)', opacity: 0, easing: 'step-start' },
        { transform: 'scale(0.4)', opacity: 0.85, offset: 0.02, easing: 'cubic-bezier(0.15, 0.7, 0.3, 1)' },
        { transform: 'scale(1)', opacity: 0 },
      ],
      { duration: isBoss ? 420 : 320, delay: WALK_MS }
    );
    root.querySelectorAll('[data-walk="dust"]').forEach((el, i) => {
      const { x, y } = DUST[i];
      const reach = isBoss ? 1.6 : 1;
      play(
        el,
        [
          { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 0, easing: 'step-start' },
          { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 0.9, offset: 0.02, easing: 'cubic-bezier(0.1, 0.7, 0.35, 1)' },
          { transform: `translate3d(${x * reach}px, ${y * reach}px, 0) scale(1.7)`, opacity: 0 },
        ],
        { duration: 340, delay: WALK_MS }
      );
    });
    if (!lite && slabRef.current) {
      const depth = isBoss ? 6 : 2.5;
      // `translate`, so it adds to the panning, which owns `transform`
      const shake = slabRef.current.animate(
        [
          { translate: '0px 0px', easing: 'ease-out' },
          { translate: `0px ${depth}px`, offset: 0.2, easing: 'ease-in-out' },
          { translate: `0px ${-depth * 0.4}px`, offset: 0.55, easing: 'ease-in-out' },
          { translate: '0px 0px' },
        ],
        { duration: isBoss ? 260 : 170, delay: WALK_MS }
      );
      animations.push(shake);
    }

    let landed = false;
    const timers = STEPS.slice(1).map((step, i) =>
      window.setTimeout(() => ChiptuneAudio.playWoodTick?.(i === 0 ? 0.74 : 0.82), step.at * WALK_MS)
    );
    const land = () => {
      if (landed) return;
      landed = true;
      timers.splice(0).forEach(id => window.clearTimeout(id));
      callbacksRef.current.onThud();
      timers.push(window.setTimeout(() => callbacksRef.current.onArrive(), LANDED_MS));
    };
    const skip = () => {
      if (landed) return;
      animations.forEach(a => { a.currentTime = WALK_MS; });
      land();
    };
    if (still) {
      animations.forEach(a => a.finish()); // simply there, with nothing thrown up
      land();
    } else timers.push(window.setTimeout(land, WALK_MS));

    // One press is one skip: nothing pressed while the pawn moves may reach the game underneath
    const onClick = (e: MouseEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      skip();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (isBrowserKey(e)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) skip();
    };
    window.addEventListener('click', onClick, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      timers.forEach(id => window.clearTimeout(id));
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('keydown', onKeyDown, true);
      animations.forEach(a => a.cancel());
    };
    // One mount is one walk
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={rootRef} data-pawn-walk={to.id} aria-hidden="true" className="pointer-events-none absolute inset-0">
      {!lite && (
        <svg viewBox={`0 0 ${slabWidth} ${slabHeight}`} preserveAspectRatio="none" className="absolute inset-0 w-full h-full z-0">
          <path
            data-walk="blood"
            d={trail.d}
            pathLength={1}
            fill="none"
            stroke="#8a1518"
            strokeWidth="3.4"
            strokeDasharray="1 1"
            strokeDashoffset="1"
          />
        </svg>
      )}

      {!lite && (
        <div className="absolute w-0 h-0 z-[44]" style={{ left: `${to.x}%`, top: `calc(${to.y}% + 22px)` }}>
          <span
            data-walk="ring"
            className="absolute rounded-[50%] border-2 border-[#d8c6a2]/70"
            style={isBoss ? { left: -64, top: -22, width: 128, height: 44 } : { left: -42, top: -14, width: 84, height: 28 }}
          />
          {DUST.map((d, i) => (
            <span
              key={i}
              data-walk="dust"
              className="absolute rounded-full bg-[#b9a888]"
              style={{ left: d.x * 0.45 - d.size / 2, top: -d.size / 2, width: d.size, height: d.size }}
            />
          ))}
        </div>
      )}

      <div
        className="absolute -translate-x-1/2 -translate-y-1/2 w-16 h-16 z-[45]"
        style={{ left: `${from.x}%`, top: `${from.y}%` }}
      >
        <div data-walk="pawn" className="relative w-full h-full flex items-center justify-center" style={{ willChange: 'transform' }}>
          <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-11 h-3">
            <span data-walk="shadow" className="block w-full h-full rounded-full bg-black/85 blur-[2.4px]" />
          </span>
          <span data-walk="lift" className="relative flex items-center justify-center" style={{ transformOrigin: '50% 82%', willChange: 'transform' }}>
            <span
              data-walk="squash"
              className="flex items-center justify-center"
              style={{
                transformOrigin: '50% 82%',
                filter: 'drop-shadow(4px 6px 3px rgba(0,0,0,0.94)) drop-shadow(0 0 8px rgba(244,224,186,0.48))',
              }}
            >
              <MapFigurineToken kind="player" className="w-12 h-[58px] -translate-y-2" />
            </span>
          </span>
        </div>
      </div>
    </div>
  );
};
