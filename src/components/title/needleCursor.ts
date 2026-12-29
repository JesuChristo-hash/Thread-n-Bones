/**
 * The title's pointer: a bone needle with a short tail of red thread. It is cold bone, warm beside a candle, or gold.
 *
 * With a tail, needle and thread are one picture on one small canvas that follows the hand, and the system's own
 * pointer is put away: a system cursor runs ahead of anything the page draws, and would tear loose from its thread.
 * Without one (Lite Mode) the needle is a plain system cursor. A finger has neither.
 */
import { makeRope, ropeLine, snapRope, stepRope, type Point } from './titleRig';

/** The needle's eye, in page pixels from its point */
const EYE = 25;
const TAIL_LENGTH = 30;
/** The thread sways, it does not fly: only this part of the hand's movement reaches it as a tug */
const TUG = 0.18;
/** Nothing may lift its loose end further to the side than this, in page pixels */
const MAX_SWING = 18;
/** Low enough to swing back past the middle once or twice, high enough to hang still within about a second */
const DRAG = 6.5;
/** A breath of air on a thread in a still hand, in page pixels at its loose end */
const DRAFT = 1.6;
/** The canvas, and where the needle's point sits on it */
const WIDTH = 60;
const HEIGHT = 76;
const POINT = 6;
/** Beside the title itself, what lies over it and should still show the needle */
const ALSO_OVER = '[data-needle]';
/** Where one writes, the system's own mark is better */
const WRITING = 'input:not([type="range"])';
const STEP = 1 / 120;

type Look = 'cold' | 'warm' | 'gold';
const COLOURS: Record<Look, [string, string, string]> = {
  cold: ['#fbf6e8', '#cfc6b2', '#6d675c'],
  warm: ['#fff2d2', '#e3bd86', '#8a5f35'],
  gold: ['#fff3c0', '#e0a63a', '#7a4d12'],
};

/** Paints the needle with its point at 0,0 */
function paintNeedle(x: CanvasRenderingContext2D, look: Look, pressed: boolean) {
  x.save();
  x.rotate(Math.PI / 4);
  const [light, middle, dark] = COLOURS[look];
  const body = () => {
    x.beginPath();
    x.moveTo(0, 0);
    x.quadraticCurveTo(12, -1.5, 27, -2.5);
    x.quadraticCurveTo(38.5, -3.2, 39, 0);
    x.quadraticCurveTo(38.5, 3.2, 27, 2.5);
    x.quadraticCurveTo(12, 1.5, 0, 0);
    x.closePath();
  };
  x.lineJoin = 'round';
  x.strokeStyle = '#050505';
  x.lineWidth = 2.6;
  body();
  x.stroke();
  const shade = x.createLinearGradient(0, -3, 0, 3);
  shade.addColorStop(0, light);
  shade.addColorStop(0.5, middle);
  shade.addColorStop(1, dark);
  x.fillStyle = shade;
  body();
  x.fill();
  x.globalAlpha = 0.5;
  x.strokeStyle = dark;
  x.lineWidth = 0.5;
  x.beginPath();
  x.moveTo(12, 0.5);
  x.lineTo(18, 0.2);
  x.moveTo(20, 1.1);
  x.lineTo(27, 0.9);
  x.stroke();
  x.globalAlpha = 1;
  x.fillStyle = '#0a0606';
  x.beginPath();
  x.ellipse(34, 0, 2.7, 1.15, 0, 0, 7);
  x.fill();
  if (pressed) {
    // blood on the point
    x.fillStyle = '#9a1512';
    x.beginPath();
    x.moveTo(-1, 0);
    x.quadraticCurveTo(6, -2.4, 10, -0.6);
    x.lineTo(10, 0.9);
    x.quadraticCurveTo(5, 2.6, -1, 0);
    x.fill();
  }
  x.restore();
}

function needlePicture(k: number, look: Look, pressed: boolean) {
  const c = document.createElement('canvas');
  c.width = c.height = 32 * k;
  const x = c.getContext('2d')!;
  x.scale(k, k);
  x.translate(1.5, 1.5);
  paintNeedle(x, look, pressed);
  return c.toDataURL();
}

const made: Record<string, string> = {};
const cursorFor = (look: Look, pressed: boolean) =>
  (made[`${look}${pressed}`] ??=
    `image-set(url("${needlePicture(1, look, pressed)}") 1x, url("${needlePicture(2, look, pressed)}") 2x) 2 2, auto`);

export interface Needle {
  setGold: (gold: boolean) => void;
  setWarm: (warm: boolean) => void;
  /** Moves the thread on */
  frame: (dt: number) => void;
  /** Puts the needle down until the pointer moves again: something else has opened over the title */
  rest: () => void;
  destroy: () => void;
}

/** Puts the needle in the hand while the pointer is over `root`. The page reads its cursor from `--needle`. */
export function createNeedle(root: HTMLElement, { tail: hasTail }: { tail: boolean }): Needle {
  let gold = false;
  let warm = false;
  let pressed = false;
  let at: Point | null = null;
  const look = (): Look => (gold ? 'gold' : warm ? 'warm' : 'cold');
  const page = document.documentElement.style;

  const canvas = hasTail ? document.createElement('canvas') : null;
  const pen = canvas?.getContext('2d') ?? null;
  if (canvas) {
    canvas.setAttribute('aria-hidden', 'true');
    canvas.dataset.needleDrawn = '';
    canvas.style.cssText = `position:fixed;left:0;top:0;width:${WIDTH}px;height:${HEIGHT}px;pointer-events:none;z-index:10000;will-change:transform`;
    canvas.hidden = true;
    document.body.appendChild(canvas);
  }
  /** The system's pointer is put away only while the drawn one is there to take its place */
  const wear = () => page.setProperty('--needle', canvas && at ? 'none' : cursorFor(look(), pressed));
  wear();

  const rope = makeRope(8);
  let last: Point | null = null;
  let spare = 0;
  let ratio = 0;
  let clock = 0;

  const rest = () => {
    if (!at) return;
    at = last = null;
    if (canvas) canvas.hidden = true;
    wear();
  };
  const onMove = (e: PointerEvent) => {
    const on = e.target instanceof Element ? e.target : null;
    const over = on && e.pointerType !== 'touch' && !on.matches(WRITING) && (root.contains(on) || on.closest(ALSO_OVER));
    if (!over) return rest();
    const isNew = !at;
    at = [e.clientX, e.clientY];
    if (!canvas) return;
    // at once, not with the next picture of the scene: however busy that is, the needle is where the hand is
    canvas.style.transform = `translate(${at[0] - POINT}px, ${at[1] - POINT}px)`;
    if (!isNew) return;
    paint(0);
    canvas.hidden = false;
    wear();
  };
  const press = (now: boolean) => () => {
    if (pressed === now) return;
    pressed = now;
    wear();
    paint(0);
  };
  const onDown = press(true);
  const onUp = press(false);
  window.addEventListener('pointermove', onMove, true);
  document.addEventListener('pointerleave', rest);
  window.addEventListener('pointerdown', onDown, true);
  for (const name of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(name, onUp, true);

  function paint(dt: number) {
    if (!canvas || !pen || !at) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (dpr !== ratio) {
      ratio = dpr;
      canvas.width = WIDTH * dpr;
      canvas.height = HEIGHT * dpr;
    }
    const eye: Point = [at[0] + EYE, at[1] + EYE];
    if (!last) {
      snapRope(rope, eye, [eye[0], eye[1] + TAIL_LENGTH]);
      last = eye;
    }
    // the thread is carried along with the needle, and feels only a little of the journey
    const dx = (eye[0] - last[0]) * (1 - TUG);
    const dy = (eye[1] - last[1]) * (1 - TUG);
    for (let i = 0; i < rope.p.length; i += 2) {
      rope.p[i] += dx;
      rope.p[i + 1] += dy;
    }
    last = eye;
    spare = Math.min(0.1, spare + dt);
    const swing = (p: Float64Array) => {
      for (let i = 1; i < rope.n; i++) {
        const most = (MAX_SWING * i) / (rope.n - 1);
        p[i * 4] = Math.min(eye[0] + most, Math.max(eye[0] - most, p[i * 4]));
        p[i * 4 + 1] = Math.max(eye[1], p[i * 4 + 1]);
      }
    };
    for (; spare >= STEP; spare -= STEP) stepRope(rope, eye, null, TAIL_LENGTH, STEP, { drag: DRAG, hold: swing });

    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    pen.clearRect(0, 0, WIDTH, HEIGHT);
    pen.translate(POINT - at[0], POINT - at[1]);
    pen.lineCap = pen.lineJoin = 'round';
    clock += dt;
    const line = ropeLine(rope, 0);
    line.forEach((p, i) => {
      const down = i / (line.length - 1);
      p[0] += DRAFT * down * down * Math.sin(clock * 1.7 + down * 1.2);
    });
    const stroke = (colour: string, width: number) => {
      pen.beginPath();
      line.forEach((p, i) => (i ? pen.lineTo(p[0], p[1]) : pen.moveTo(p[0], p[1])));
      pen.strokeStyle = colour;
      pen.lineWidth = width;
      pen.stroke();
    };
    stroke('rgba(0, 0, 0, 0.75)', 3.6);
    stroke(gold ? '#8a5a16' : '#6e1412', 2);
    pen.setLineDash([2.2, 1.9]);
    stroke(gold ? '#e0b060' : '#b3332b', 0.9);
    pen.setLineDash([]);
    pen.translate(at[0], at[1]);
    paintNeedle(pen, look(), pressed);
  }

  return {
    setGold(next) {
      if (next === gold) return;
      gold = next;
      wear();
    },
    setWarm(next) {
      if (next === warm) return;
      warm = next;
      wear();
    },
    frame: paint,
    rest,
    destroy() {
      window.removeEventListener('pointermove', onMove, true);
      document.removeEventListener('pointerleave', rest);
      window.removeEventListener('pointerdown', onDown, true);
      for (const name of ['pointerup', 'pointercancel', 'blur']) window.removeEventListener(name, onUp, true);
      canvas?.remove();
      page.removeProperty('--needle');
    },
  };
}
