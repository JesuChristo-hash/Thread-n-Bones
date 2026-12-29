import React, { useEffect, useLayoutEffect, useRef } from 'react';
import type { SoundEffectType } from '../../audio/ChiptuneAudio';
import { prefersReducedMotion } from './arrivalPlayer';

/**
 * The poppet's two patches being sewn on, in the poppet picture's own pixels (235x347). A patch that is only being tried
 * lies there with pins in it. Sewing goes round each edge one stitch at a time: the needle comes up through the patch,
 * is drawn over the edge with its thread behind it, goes down through the burlap, and the loop it left pulls tight.
 * Where everything is follows from the time alone, so skipping is only a later time.
 */
interface Point { x: number; y: number }
interface Stitch { from: Point; to: Point; /** The way the seam runs here, in radians */ way: number }
interface Patch { x: number; y: number; rx: number; ry: number; tilt: number; stitches: number }

const RAD = Math.PI / 180;
const PATCHES: Record<'head' | 'torso', Patch> = {
  head: { x: 104, y: 61, rx: 25.5, ry: 27.5, tilt: -9 * RAD, stitches: 11 },
  torso: { x: 134, y: 189, rx: 30.8, ry: 33.5, tilt: -11 * RAD, stitches: 14 },
};
/** Each stitch leans over the edge: up through the patch, down through the burlap a little further on */
const [INSIDE, OUTSIDE] = [0.86, 1.1];

const onEdge = ({ x, y, rx, ry, tilt }: Patch, turn: number, out: number): Point => {
  const [px, py] = [Math.cos(turn) * rx * out, Math.sin(turn) * ry * out];
  return { x: x + px * Math.cos(tilt) - py * Math.sin(tilt), y: y + px * Math.sin(tilt) + py * Math.cos(tilt) };
};
const seamOf = (patch: Patch): Stitch[] =>
  Array.from({ length: patch.stitches }, (_, i) => {
    const step = (Math.PI * 2) / patch.stitches;
    const turn = -Math.PI * 0.75 + i * step;
    const from = onEdge(patch, turn, INSIDE);
    const to = onEdge(patch, turn + step * 0.42, OUTSIDE);
    const [a, b] = [onEdge(patch, turn - 0.05, 1), onEdge(patch, turn + 0.3, 1)];
    return { from, to, way: Math.atan2(b.y - a.y, b.x - a.x) };
  });
const SEAMS = { head: seamOf(PATCHES.head), torso: seamOf(PATCHES.torso) };
const ALL = [...SEAMS.head, ...SEAMS.torso];

/** The first stitches are taken slowly, to be seen; then her hands find their pace */
const paceOf = (i: number) => {
  const n = i < SEAMS.head.length ? i : i - SEAMS.head.length + 2;
  return [300, 220, 165, 130, 110][n] ?? 96;
};
/** Crossing from the head to the belly */
const CROSSING = 170;
const STARTS = ALL.reduce<number[]>((at, _, i) => [...at, i ? at[i - 1] + paceOf(i - 1) + (i === SEAMS.head.length ? CROSSING : 0) : 160], []);
const LAST = STARTS[ALL.length - 1] + paceOf(ALL.length - 1);
/** The last of the thread is drawn out, cut, and falls */
const DRAWN = 260;
const CUT = LAST + DRAWN;
const END = CUT + 420;
/** Reduced motion: the stitches appear in turn and nothing moves */
const STILL_END = 700;

const NEEDLE = 60;
/** How far the needle turns from the seam's own way: up and out of the cloth, then down into it */
const [RISE, DIVE] = [-46 * RAD, 40 * RAD];
/** How high the thread stands before it is pulled tight */
const SLACK = 15;

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const along = (p: Point, angle: number, far: number): Point => ({ x: p.x + Math.cos(angle) * far, y: p.y + Math.sin(angle) * far });
const pt = (p: Point) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
/** Thread hanging between two points, `loose` pixels up from straight (it stands off the cloth) */
const thread = (a: Point, b: Point, loose: number) => `M${pt(a)} Q${pt({ x: (a.x + b.x) / 2 - loose * 0.25, y: (a.y + b.y) / 2 - loose })} ${pt(b)}`;
const mended = (s: Stitch) => thread(s.from, s.to, 1.2);

interface Moment { tip: Point; eye: Point; angle: number; /** How much of it is out of the cloth, and which end is in it */ shown: number; tail: string; held: 'eye' | 'tip' | null }
const needleAt = (t: number): Moment | null => {
  if (t < STARTS[0] || t >= CUT) return null;
  if (t >= LAST) {
    // The last stitch is made: she comes up beside it and draws the thread out long
    const s = ALL[ALL.length - 1];
    const v = ease((t - LAST) / DRAWN);
    const angle = s.way + RISE;
    const from = s.to;
    const tip = along(from, angle, NEEDLE * Math.min(1, v * 3) + Math.max(0, v - 0.33) * 90);
    const shown = Math.min(1, v * 3);
    const eye = along(tip, angle, -NEEDLE * shown);
    return { tip, eye, angle, shown, held: shown < 1 ? 'eye' : null, tail: thread(from, eye, 2) };
  }
  let i = STARTS.length - 1;
  while (STARTS[i] > t) i--;
  const s = ALL[i];
  const u = (t - STARTS[i]) / paceOf(i);
  if (u >= 1) return null; // under the cloth, on its way to the next patch
  const [up, down] = [s.way + RISE, s.way + DIVE];
  if (u < 0.28) {
    const shown = ease(u / 0.28);
    const tip = along(s.from, up, NEEDLE * shown);
    return { tip, eye: s.from, angle: up, shown, held: 'eye', tail: '' };
  }
  if (u < 0.66) {
    const v = ease((u - 0.28) / 0.38);
    const angle = mix(up, down, v);
    const start = along(s.from, up, NEEDLE);
    const arch = Math.sin(v * Math.PI) * 20;
    const tip = { x: mix(start.x, s.to.x, v), y: mix(start.y, s.to.y, v) - arch };
    const eye = along(tip, angle, -NEEDLE);
    return { tip, eye, angle, shown: 1, held: null, tail: thread(s.from, eye, SLACK * 0.6) };
  }
  const shown = 1 - ease((u - 0.66) / 0.34);
  const eye = along(s.to, down, -NEEDLE * shown);
  return { tip: s.to, eye, angle: down, shown, held: 'tip', tail: thread(s.from, eye, SLACK) };
};

const Pin: React.FC<{ x: number; y: number; angle: number }> = ({ x, y, angle }) => (
  <g transform={`translate(${x} ${y}) rotate(${angle})`} strokeLinecap="round">
    <path d="M-13 1.6 H13" stroke="#000" strokeOpacity="0.5" strokeWidth="2.4" />
    <path d="M-13 0 H-5 M4 0 H13" stroke="#d9d3c6" strokeWidth="1.7" />
    <circle cx="14" cy="0" r="3.2" fill="#a32a24" stroke="#2b0a08" strokeWidth="0.9" />
  </g>
);
const PINS: Record<'head' | 'torso', Array<[number, number, number]>> = {
  head: [[82, 44, -38], [126, 77, 142]],
  torso: [[108, 171, -30], [160, 207, 150]],
};

interface Props {
  /** What lies on each part: nothing, a patch held by pins, or one sewn on */
  head: 'bare' | 'pinned' | 'sewn';
  torso: 'bare' | 'pinned' | 'sewn';
  sewing: boolean;
  /** The poppet itself, which is tugged a little by every stitch */
  poppet: React.RefObject<HTMLElement | null>;
  onDone: () => void;
  triggerSfx: (type: SoundEffectType) => void;
}

export const PoppetSewing: React.FC<Props> = ({ head, torso, sewing, poppet, onDone, triggerSfx }) => {
  const rootRef = useRef<SVGSVGElement>(null);
  const latest = useRef({ onDone, triggerSfx });
  useLayoutEffect(() => { latest.current = { onDone, triggerSfx }; });

  useEffect(() => {
    const root = rootRef.current;
    if (!sewing || !root) return;
    const part = <T extends SVGElement>(name: string) => Array.from(root.querySelectorAll<T>(`[data-part~="${name}"]`));
    const seam = part<SVGGElement>('stitch');
    const [pinsHead, pinsTorso] = [part('pins-head'), part('pins-torso')];
    const [needle] = part<SVGGElement>('needle');
    const [steel] = part<SVGGElement>('steel');
    const [window_] = part<SVGRectElement>('window');
    const [shadow] = part<SVGPathElement>('shadow');
    const tail = part<SVGPathElement>('tail');
    const still = prefersReducedMotion();
    const doll = poppet.current;
    let [heard, isCut, isOver] = [-1, false, false];
    let startedAt = performance.now();
    let frame = 0;

    const draw = (t: number) => {
      const made = still ? Math.floor((t / STILL_END) * (ALL.length + 1)) : ALL.length;
      seam.forEach((g, i) => {
        // The loop left standing is pulled tight while the needle is already on its way up again
        const done = still ? i < made : t >= STARTS[i] + paceOf(i);
        g.style.opacity = done ? '1' : '0';
        if (!done || still) return;
        const loose = SLACK * (1 - ease((t - STARTS[i] - paceOf(i)) / 110));
        const d = loose > 0.05 ? thread(ALL[i].from, ALL[i].to, Math.max(1.2, loose)) : mended(ALL[i]);
        if (g.dataset.d !== d) {
          g.dataset.d = d;
          Array.from(g.children).forEach((path) => path.setAttribute('d', d));
        }
      });
      const share = still ? t / STILL_END : 0;
      pinsHead.forEach((g, i) => { g.style.opacity = (still ? share > 0.4 : t > STARTS[3 + i * 4]) ? '0' : '1'; });
      pinsTorso.forEach((g, i) => { g.style.opacity = (still ? share > 0.8 : t > STARTS[SEAMS.head.length + 3 + i * 5]) ? '0' : '1'; });
      if (still) return;

      const now = needleAt(t);
      needle.style.opacity = now ? '1' : '0';
      if (now) {
        // The steel is drawn from its tip backwards, and only as much of it as is out of the cloth
        const angle = (now.angle / RAD).toFixed(1);
        const cut = NEEDLE * now.shown;
        steel.setAttribute('transform', now.held === 'eye' ? `translate(${pt(now.tip)}) rotate(${angle})` : `translate(${pt(along(now.eye, now.angle, NEEDLE))}) rotate(${angle})`);
        window_.setAttribute('x', String(now.held === 'eye' ? -cut : -NEEDLE - 4));
        window_.setAttribute('width', String(now.held === 'eye' ? cut + 2 : cut + 4 + (now.held ? 0 : 2)));
        const off = now.held ? 3 : 8;
        shadow.setAttribute('d', `M${pt({ x: now.eye.x + off * 0.5, y: now.eye.y + off })} L${pt({ x: now.tip.x + (now.held === 'tip' ? 0 : off * 0.5), y: now.tip.y + (now.held === 'tip' ? 0 : off) })}`);
      }
      const falling = clamp((t - CUT) / 380);
      if (t >= CUT) {
        const end = ALL[ALL.length - 1].to;
        const far = along(end, ALL[ALL.length - 1].way + RISE, 34 - falling * 12);
        tail.forEach((path) => {
          path.setAttribute('d', thread(end, { x: far.x + falling * 6, y: far.y + falling * falling * 74 }, 2 - falling * 16));
          path.style.opacity = String(1 - ease((falling - 0.45) / 0.55));
        });
      } else tail.forEach((path) => { path.setAttribute('d', now?.tail || 'M0 0'); path.style.opacity = now?.tail ? '1' : '0'; });

      if (doll) {
        // Every thread pulled tight tugs the doll after it
        let i = STARTS.length - 1;
        while (i > 0 && STARTS[i] + paceOf(i) > t) i--;
        const since = t - STARTS[i] - paceOf(i);
        const pull = since > 0 && since < 170 ? Math.sin((since / 170) * Math.PI) : 0;
        doll.style.transform = pull ? `translate(${(Math.cos(ALL[i].way) * pull * 1.6).toFixed(2)}px, ${(Math.sin(ALL[i].way) * pull * 1.6).toFixed(2)}px) rotate(${(Math.cos(ALL[i].way) * pull * 0.55).toFixed(2)}deg)` : '';
      }
    };
    const listen = (t: number) => {
      if (still) {
        if (heard < 0) latest.current.triggerSfx('needle_stitch');
        heard = 0;
        return;
      }
      let i = heard;
      while (i + 1 < ALL.length && STARTS[i + 1] + paceOf(i + 1) * 0.66 <= t) i++;
      if (i > heard && t < LAST + 50) latest.current.triggerSfx('stitch_once');
      heard = i;
      if (t >= CUT && !isCut) {
        isCut = true;
        latest.current.triggerSfx('shears_cut');
      }
    };
    const end = still ? STILL_END : END;
    const step = () => {
      const t = performance.now() - startedAt;
      listen(t);
      draw(Math.min(t, end));
      if (t < end) frame = requestAnimationFrame(step);
      else if (!isOver) {
        isOver = true;
        latest.current.onDone();
      }
    };
    draw(0);
    frame = requestAnimationFrame(step);
    /** The seam is finished at once; the thread is still cut */
    const skip = (e: Event) => {
      if (e instanceof KeyboardEvent && (e.repeat || !['Enter', ' ', 'Escape'].includes(e.key))) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const from = still ? end : CUT;
      if (performance.now() - startedAt < from) {
        heard = ALL.length;
        startedAt = performance.now() - from;
      }
    };
    // Not the press that began it
    const armed = window.setTimeout(() => {
      window.addEventListener('pointerdown', skip, true);
      window.addEventListener('keydown', skip, true);
    }, 250);
    return () => {
      window.clearTimeout(armed);
      cancelAnimationFrame(frame);
      window.removeEventListener('pointerdown', skip, true);
      window.removeEventListener('keydown', skip, true);
      if (doll) doll.style.transform = '';
    };
  }, [sewing, poppet]);

  const clip = React.useId();
  return (
    <svg ref={rootRef} aria-hidden="true" viewBox="0 0 235 347" className="pointer-events-none absolute inset-0 z-30 w-full h-full overflow-visible" fill="none" strokeLinecap="round">
      {(['head', 'torso'] as const).map((where) => {
        const state = where === 'head' ? head : torso;
        if (state === 'bare' && !sewing) return null;
        return (
          <React.Fragment key={where}>
            {(sewing || state === 'sewn') && SEAMS[where].map((s, i) => (
              <g key={i} data-part="stitch" style={sewing ? { opacity: 0 } : undefined}>
                <path d={mended(s)} stroke="#1c0f08" strokeWidth="4.4" strokeOpacity="0.85" />
                <path d={mended(s)} stroke="#a81f24" strokeWidth="2.6" />
                <path d={mended(s)} stroke="#ee7a68" strokeWidth="0.9" strokeDasharray="3 2.4" />
              </g>
            ))}
            {(sewing || state === 'pinned') && PINS[where].map(([x, y, angle]) => (
              <g key={x} data-part={`pins-${where}`}><Pin x={x} y={y} angle={angle} /></g>
            ))}
          </React.Fragment>
        );
      })}
      {sewing && (
        <>
          <path data-part="tail" stroke="#1c0f08" strokeWidth="3.6" strokeOpacity="0.8" opacity="0" />
          <path data-part="tail" stroke="#bb262a" strokeWidth="2.2" opacity="0" />
          <g data-part="needle" style={{ opacity: 0 }}>
            <path data-part="shadow" stroke="#000" strokeWidth="4" strokeOpacity="0.4" />
            <defs><clipPath id={clip}><rect data-part="window" x={-NEEDLE} y="-9" width={NEEDLE} height="18" /></clipPath></defs>
            <g data-part="steel">
              <g clipPath={`url(#${clip})`}>
                <path d={`M0 0 L-11 -2.3 L${-NEEDLE + 4} -3.6 Q${-NEEDLE - 1} -3.6 ${-NEEDLE} 0 Q${-NEEDLE - 1} 3.6 ${-NEEDLE + 4} 3.6 L-11 2.3 Z`} fill="#d8d3c8" stroke="#1a1310" strokeWidth="1.3" strokeLinejoin="round" />
                <path d={`M-4 -0.5 L${-NEEDLE + 12} -1.3`} stroke="#fffdf6" strokeWidth="1" />
                <ellipse cx={-NEEDLE + 6} cy="0" rx="4" ry="1.2" fill="#1a1310" />
              </g>
            </g>
          </g>
        </>
      )}
    </svg>
  );
};
