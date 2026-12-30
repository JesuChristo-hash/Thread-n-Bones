/**
 * Act IV's cutscene: the world is ablaze and is being reeled in. The unfinished puppet hangs over a crack in the burnt
 * ground, on threads that run up into the hole in the sky. Something in there pulls: the ground parts, everything that
 * stood on it goes up after the puppet, and we with it. The gravestones close into a ring round the hole, with the act's
 * name burning in them; then the hole takes the ring, and us, and he is in there.
 *
 * Everything that flies goes round the same eye (`eyeAt`) and into it, always the way the painted arms run in. All of it
 * is worked out from the time alone; only the threads and the puppet's limbs are stepped.
 */
import { DARK, knot, makeRope, mesh, ropeLine, snapRope, stepRope, strip, type Point } from '../title/titleRig';
import { TITLE_SHADERS } from '../title/titleShaders';
import { ACT_FOUR_LIMBS, ACT_FOUR_THINGS } from './actFourArt';
import { LIMBS, makePuppet, RINGS, type Pose } from './actFourPuppet';
import { ACT_FOUR_SHADERS } from './actFourShaders';
import { DARK_AT, EYES, FACE, GONE, LOOSE, RISE, slamAt, SPLIT, STONES, SWALLOW, TITLE_BURNS, TORN, TOTAL, TUGS } from './actFourTimes';
import { chance, clamp, loadImage, mix, openStage, part, pictureOf, Program, smooth, type CutsceneScene } from './sceneKit';

export interface ActFourOptions {
  canvas: HTMLCanvasElement;
  art: { spiral: string; left: string; right: string; bare: string; face: string; things: string[]; limbs: string[] };
  /** Over the hole, and under it */
  title: string[];
  /** Half the width of the picture in stage pixels: more than 640 on a wide screen */
  halfWidth?: number;
}
const HALF_H = 360;
const STEP = 1 / 120;
const TAU = Math.PI * 2;
/** Stage pixels to a unit of the ground's painting (1500 wide), and where its crack meets the horizon */
const R = 0.965;
const MID = [759, 394];
const GROUND_TOP = 160.8;
const GROUND_LOW = 643;
/** The two halves as they were cut: from where to where, in those units */
const HALVES = [[0, 793.7], [713.3, 1500]];

/** The ring: from here to there, measured from the eye */
const INNER = 158;
const OUTER = 318;
const MIDDLE = (INNER + OUTER) / 2;

// ---------- what flies ----------

type Thing = (typeof ACT_FOUR_THINGS)[number];
interface Flight {
  what: Thing;
  /** Where it stood on the ground (its foot, in the ground's units), or how far below the picture it comes from */
  from: Point;
  high: number;
  at: number;
  lasts: number;
  /** How far round it goes before it is gone, and how it turns itself */
  round: number;
  spin: number;
  /** It passes this much nearer to us on its way */
  near: number;
}
/** What stood on the ridge, and what the ground gives back */
const FLIGHTS: Flight[] = [
  { what: 'cross', from: [884, 392], high: 104, at: 3.3, lasts: 2.7, round: 5.4, spin: 1.9, near: 1.5 },
  { what: 'stone', from: [690, 404], high: 74, at: 3.45, lasts: 2.6, round: 5.2, spin: -2.2, near: 1.7 },
  { what: 'grave', from: [951, 388], high: 118, at: 3.65, lasts: 2.9, round: 5.0, spin: -1.6, near: 2.0 },
  { what: 'tree', from: [352, 356], high: 176, at: 3.8, lasts: 2.7, round: 4.8, spin: 1.3, near: 1.5 },
  { what: 'arch', from: [1236, 350], high: 128, at: 3.55, lasts: 2.8, round: 5.3, spin: 1.5, near: 1.6 },
  { what: 'fence', from: [1450, 372], high: 118, at: 3.95, lasts: 2.6, round: 5.2, spin: -1.4, near: 1.5 },
  { what: 'coffin', from: [760, 640], high: 128, at: 3.2, lasts: 2.6, round: 5.6, spin: 2.2, near: 1.7 },
  { what: 'skull', from: [748, 620], high: 56, at: 3.1, lasts: 2.1, round: 6.1, spin: -3.2, near: 1.6 },
  { what: 'book', from: [772, 630], high: 62, at: 3.5, lasts: 2.4, round: 5.8, spin: 3.4, near: 1.8 },
  { what: 'lantern', from: [772, 640], high: 74, at: 3.85, lasts: 2.4, round: 5.8, spin: -2.8, near: 1.7 },
];
/** Torn up from under our feet: these go by close before us */
const CLOSE: Flight[] = [
  { what: 'path', from: [330, 1010], high: 330, at: 3.25, lasts: 3.0, round: 4.6, spin: 0.9, near: 1 },
  { what: 'pew', from: [1330, 1040], high: 300, at: 3.75, lasts: 3.0, round: 4.7, spin: -1.1, near: 1 },
  { what: 'grave', from: [420, 1130], high: 380, at: 4.3, lasts: 2.7, round: 4.2, spin: 1.2, near: 1 },
];
/** Still going round when the ring is closed: when, how far out it comes to, where, how big */
const LATE: Array<[Thing, number, number, number, number]> = [
  ['pew', 5.4, 520, 0.2, 150], ['tree', 5.7, 560, 2.4, 190], ['skull', 6.0, 440, 3.6, 62], ['arch', 6.3, 600, 4.9, 170],
  ['cross', 6.1, 470, 1.35, 84], ['fence', 6.7, 640, 0.95, 170], ['lantern', 6.5, 450, 5.75, 74], ['book', 6.9, 500, 2.95, 66], ['coffin', 7.1, 640, 4.05, 150],
];

const shakeAt = (t: number) => {
  let s = 0;
  const hit = (at: number, loud: number, fades: number, fast: number) => { if (t > at) s += loud * Math.exp(-(t - at) * fades) * Math.sin((t - at) * fast); };
  hit(TUGS[0], 1.8, 5, 41);
  hit(TUGS[1], 3.4, 4.5, 43);
  hit(SPLIT, 12, 3.4, 45);
  for (let i = 0; i < STONES; i++) hit(slamAt(i), i === STONES - 1 ? 8 : 2.6, 11, 52);
  hit(LOOSE, 4, 3, 40);
  return s + 1.5 * smooth(SPLIT, SPLIT + 0.5, t) * (1 - smooth(4.6, 5.6, t)) * Math.sin(t * 61) + 3 * smooth(LOOSE - 0.6, SWALLOW[1] - 0.2, t) * (1 - smooth(SWALLOW[1] - 0.2, SWALLOW[1] + 0.2, t)) * Math.sin(t * 57) * Math.cos(t * 23);
};
const flashAt = (t: number) => (t < SPLIT ? 0 : 1.1 * Math.exp(-(t - SPLIT) * 3.2)) + (t < slamAt(STONES - 1) ? 0 : 0.8 * Math.exp(-(t - slamAt(STONES - 1)) * 5));
const rise = (t: number) => smooth(RISE[0], RISE[1], t);

/** Every stone of the ring: which letter, where in it */
interface Stone { letter: string; upsideDown: boolean; a: number; b: number; order: number }
function layStones(lines: string[]): Stone[] {
  const wide = (c: string) => (c === ' ' ? 0.5 : c === 'W' ? 1.35 : 1);
  const long = lines.map((l) => [...l].reduce((s, c) => s + wide(c), 0));
  const each = TAU / (long[0] + long[1] + 2);
  const out: Stone[] = [];
  let a = -Math.PI / 2 - (long[0] * each) / 2;
  for (const c of lines[0]) out.push({ letter: c.trim(), upsideDown: false, a, b: (a += wide(c) * each), order: out.length });
  const right = a;
  let b = Math.PI / 2 + (long[1] * each) / 2;
  const left = b;
  for (const c of lines[1]) out.push({ letter: c.trim(), upsideDown: true, b, a: (b -= wide(c) * each), order: out.length + 1 });
  out.push({ letter: '', upsideDown: false, a: right, b, order: lines[0].length });
  out.push({ letter: '', upsideDown: false, a: left, b: -Math.PI / 2 - (long[0] * each) / 2 + TAU, order: out.length });
  return out;
}

const CELL = 360;
const GRID = 5;
/** Two sheets with a cell to each stone: the broken stone in ink, and the letter by itself */
function carve(stones: Stone[], bare: HTMLImageElement) {
  const sheets = [0, 1].map(() => {
    const c = document.createElement('canvas');
    c.width = c.height = CELL * GRID;
    return c;
  });
  const [x, m] = sheets.map((c) => c.getContext('2d')!);
  m.fillStyle = '#000';
  m.fillRect(0, 0, CELL * GRID, CELL * GRID);
  stones.forEach((s, i) => {
    let n = i * 60 + 5;
    const next = () => chance(n++);
    const half = (s.b - s.a) / 2;
    const at = (r: number, a: number): Point => [CELL / 2 + 2 * r * Math.sin(a), CELL / 2 - 2 * (r * Math.cos(a) - MIDDLE)];
    // round it once, never quite where it should be
    const edge: Point[] = [];
    const bite = () => 1.2 + 4.5 * next() * next();
    for (let k = 0; k <= 5; k++) edge.push(at(OUTER - bite() * (k % 5 ? 0.8 : 2.2), mix(-half, half, k / 5) * 0.985));
    for (let k = 1; k <= 4; k++) edge.push(at(mix(OUTER, INNER, k / 5), half - bite() / 260));
    for (let k = 0; k <= 5; k++) edge.push(at(INNER + bite() * (k % 5 ? 0.8 : 2), mix(half, -half, k / 5) * 0.98));
    for (let k = 1; k <= 4; k++) edge.push(at(mix(INNER, OUTER, k / 5), -half + bite() / 260));
    const trace = () => {
      x.beginPath();
      edge.forEach(([X, Y]) => x.lineTo(X, Y));
      x.closePath();
    };
    x.save();
    x.translate((i % GRID) * CELL, Math.floor(i / GRID) * CELL);
    trace();
    x.lineJoin = 'round';
    x.strokeStyle = '#050304';
    x.lineWidth = 9;
    x.stroke();
    x.save();
    x.clip();
    // its own piece of the painted gravestones, never twice the same way up
    x.save();
    x.translate(CELL / 2, CELL / 2);
    x.rotate(Math.floor(next() * 4) * (Math.PI / 2) + (next() - 0.5) * 0.2);
    x.scale(next() < 0.5 ? -1 : 1, 1);
    const tall = next() < 0.35 ? 200 : 0;
    x.drawImage(bare, tall + 6, 6, 188, 188, -205, -205, 410, 410);
    x.restore();
    // lit along its upper edges, sunk in shadow along the lower, hatched as the paintings are
    for (const [dx, dy, w, ink] of [[7, 8, 11, 'rgba(226,214,204,0.34)'], [-7, -9, 20, 'rgba(6,4,5,0.62)']] as Array<[number, number, number, string]>) {
      x.save();
      x.translate(dx, dy);
      trace();
      x.strokeStyle = ink;
      x.lineWidth = w;
      x.stroke();
      x.restore();
    }
    x.strokeStyle = 'rgba(6,4,5,0.75)';
    for (let k = 0; k < 13; k++) {
      const [X, Y] = at(mix(INNER, OUTER, 0.06 + 0.20 * next()), mix(-half, half, (k + next()) / 13));
      x.lineWidth = 1.4 + 1.6 * next();
      x.beginPath();
      x.moveTo(X, Y);
      x.lineTo(X + 8 * (next() - 0.5), Y - 12 - 26 * next());
      x.stroke();
    }
    // a crack or two
    for (let k = 0; k < 1 + Math.floor(next() * 2); k++) {
      const side = edge[Math.floor(next() * edge.length)];
      let [X, Y] = side;
      const turn = Math.atan2(CELL / 2 - Y, CELL / 2 - X) + (next() - 0.5) * 1.3;
      x.strokeStyle = '#080506';
      for (let j = 0; j < 6; j++) {
        x.lineWidth = 5 - j * 0.75;
        x.beginPath();
        x.moveTo(X, Y);
        X += Math.cos(turn + (next() - 0.5) * 1.5) * 20;
        Y += Math.sin(turn + (next() - 0.5) * 1.5) * 20;
        x.lineTo(X, Y);
        x.stroke();
      }
    }
    x.restore();
    if (s.letter) {
      for (const [q, ox] of [[x, 0], [m, 1]] as Array<[CanvasRenderingContext2D, number]>) {
        q.save();
        if (ox) q.translate((i % GRID) * CELL, Math.floor(i / GRID) * CELL);
        q.translate(CELL / 2, CELL / 2);
        if (s.upsideDown) q.rotate(Math.PI);
        q.textAlign = 'center';
        q.textBaseline = 'alphabetic';
        q.font = '200px Cinzel, serif';
        const size = q.measureText(s.letter);
        const w = size.actualBoundingBoxLeft + size.actualBoundingBoxRight;
        const h = size.actualBoundingBoxAscent + size.actualBoundingBoxDescent;
        const k = Math.min(214 / h, (half * 2 * MIDDLE * 2 * 0.86) / w);
        // the wide end of a stone is on the outside, so a letter under the hole stands on it
        q.scale(k, k);
        const X = (size.actualBoundingBoxLeft - size.actualBoundingBoxRight) / 2;
        const Y = (size.actualBoundingBoxAscent - size.actualBoundingBoxDescent) / 2 + (s.upsideDown ? 4 : -4);
        if (ox) {
          q.fillStyle = '#fff';
          q.fillText(s.letter, X, Y);
        } else {
          q.lineJoin = 'round';
          q.strokeStyle = '#060304';
          q.lineWidth = 13 / k;
          q.strokeText(s.letter, X, Y);
          q.fillStyle = '#0b0708';
          q.fillText(s.letter, X, Y);
        }
        q.restore();
      }
    }
    x.restore();
  });
  return sheets;
}

export async function createActFour({ canvas, art, title, halfWidth: startHalf = 640 }: ActFourOptions): Promise<CutsceneScene> {
  const gl = openStage(canvas);
  let halfWidth = startHalf;
  const S = ACT_FOUR_SHADERS;
  const programs = {
    sky: new Program(gl, S.full, S.sky),
    blaze: new Program(gl, S.full, S.blaze),
    rift: new Program(gl, S.full, S.rift),
    smoke: new Program(gl, S.full, S.smoke),
    flame: new Program(gl, S.quad, S.flame),
    plate: new Program(gl, S.quad, S.plate),
    face: new Program(gl, S.quad, S.face),
    streak: new Program(gl, S.streak.v, S.streak.f),
    chip: new Program(gl, S.chip.v, S.chip.f),
    stone: new Program(gl, S.stone.v, S.stone.f),
    thread: new Program(gl, TITLE_SHADERS.thread.v, S.thread),
    finish: new Program(gl, S.full, S.finish),
  };
  const [spiral, left, right, bare, face, ...rest] = await Promise.all([art.spiral, art.left, art.right, art.bare, art.face, ...art.things, ...art.limbs].map(loadImage));
  const things = rest.slice(0, art.things.length);
  const limbs = rest.slice(art.things.length);
  const picture = pictureOf(gl);
  const stones = layStones(title);
  const [carved, letters] = carve(stones, bare);
  const tex = {
    spiral: picture(spiral), halves: [picture(left), picture(right)], face: picture(face), stones: picture(carved), letters: picture(letters),
    things: Object.fromEntries(ACT_FOUR_THINGS.map((n, i) => [n, picture(things[i])])) as Record<Thing, WebGLTexture>,
    limbs: Object.fromEntries(ACT_FOUR_LIMBS.map((n, i) => [n, picture(limbs[i])])) as Record<string, WebGLTexture>,
  };
  const shape = Object.fromEntries(ACT_FOUR_THINGS.map((n, i) => [n, things[i].width / things[i].height])) as Record<Thing, number>;
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const scratch = gl.createBuffer();

  // ---------- drawing ----------
  let drawAt = 0;
  const use = (program: Program) => {
    gl.useProgram(program.p);
    program.set({ res: [canvas.width, canvas.height], half_: [halfWidth, HALF_H], time: drawAt });
    return program;
  };
  const bind = (program: Program, pictures: Record<string, WebGLTexture>) =>
    Object.entries(pictures).forEach(([name, t], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(program.at(name), i);
    });
  const fill = () => {
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(0);
    gl.disableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const send = (data: Float32Array, first: number, second: number, kind: number) => {
    if (!data.length) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, scratch);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    const each = first + second;
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, first, gl.FLOAT, false, each * 4, 0);
    if (second) {
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, second, gl.FLOAT, false, each * 4, first * 4);
    } else gl.disableVertexAttribArray(1);
    gl.drawArrays(kind, 0, data.length / each);
  };
  /** A picture by its four corners: upper left, upper right, lower left, lower right */
  const four = (p: Point[]) => send(new Float32Array([...p[0], 0, 0, ...p[1], 1, 0, ...p[2], 0, 1, ...p[3], 1, 1]), 2, 2, gl.TRIANGLE_STRIP);
  const streaks = (data: number[], tint: number[]) => {
    if (!data.length) return;
    use(programs.streak).set({ tint });
    send(new Float32Array(data), 4, 0, gl.TRIANGLES);
  };

  /** On a wider screen everything comes nearer rather than show where a painting ends */
  const cover = () => Math.max(1, halfWidth / 640);

  // ---------- the eye of it ----------
  const eyeAt = (t: number): Point => {
    const s = shakeAt(t);
    return [s * 0.35 * rise(t), mix(-226, 0, rise(t)) + s * mix(0.25, 0.8, rise(t))];
  };
  const swallowed = (t: number) => part(t, SWALLOW[0], SWALLOW[1]) ** 2.1;
  const holeAt = (t: number) => mix(56, 126, rise(t)) * Math.exp(swallowed(t) * Math.log((1500 * cover()) / 126));
  /** What is this near to it is already in the dark */
  const lost = (r: number, hole: number) => smooth(hole * 0.72, hole * 1.65, r);

  const drawSky = (t: number) => {
    const p = use(programs.sky);
    bind(p, { map: tex.spiral });
    p.set({ eye: eyeAt(t), hole: holeAt(t), pw: mix(0.69, 0.92, rise(t)), turn: 0.10 * t + 1.1 * smooth(TORN, 6.6, t) + 0.16 * Math.max(0, t - 6) + 1.7 * swallowed(t), heat: 0.55 + 0.3 * smooth(TUGS[1], SPLIT, t) + 0.9 * flashAt(t), gain: mix(0.92, 0.74, smooth(5.8, 7.2, t)) });
    fill();
  };

  // ---------- the ground ----------
  /** How far each half has gone from where it lay */
  const gapAt = (t: number) => {
    const after = t - SPLIT;
    return 1.5 * smooth(TUGS[1], TUGS[1] + 0.12, t) + (after > 0 ? 27 * (1 - Math.exp(-after * 9)) + 34 * smooth(0.15, 1.9, after) : 0);
  };
  const groundAt = (t: number) => {
    const z = cover();
    const e = part(t, RISE[0], RISE[1] - 0.35);
    const k = R * z * (1 + 0.10 * e);
    return { k, x: shakeAt(t) * 0.4, y: 136 + (z - 1) * 60 + shakeAt(t) * 0.7 + 780 * z * e ** 2.1 };
  };
  const onGround = (t: number, [u, v]: Point): Point => {
    const g = groundAt(t);
    return [(u - MID[0]) * g.k + g.x, (v - MID[1]) * g.k + g.y];
  };
  const onHalf = (t: number, side: number, [u, v]: Point): Point => {
    const g = groundAt(t);
    const open = gapAt(t);
    const [x, y] = [(u - MID[0]) * g.k, (v - MID[1]) * g.k];
    // each tips a little as it goes, round its far lower corner
    const a = side * open * 0.00052;
    const [px, py] = [side * 760 * g.k, 250 * g.k];
    return [px + (x - px) * Math.cos(a) - (y - py) * Math.sin(a) + side * open + g.x, py + (x - px) * Math.sin(a) + (y - py) * Math.cos(a) + g.y];
  };
  /** The fire out of the crack, by which the ground is seen */
  const hearth = (t: number) => ({ at: [10, groundAt(t).y + 44] as Point, fire: 0.26 + 0.12 * Math.sin(t * 7.1) * Math.sin(t * 4.3) + 0.25 * smooth(TUGS[1], SPLIT, t) + 0.75 * smooth(SPLIT - 0.02, SPLIT + 0.25, t) + 0.8 * flashAt(t) });

  interface Look { at: Point; fire: number; amb?: number; range?: number; soft?: number; haze?: number; dim?: number; coals?: number; seed?: number; dir?: Point; bare?: number; sharp?: number }
  const plate = (map: WebGLTexture, corners: Point[], o: Look) => {
    const p = use(programs.plate);
    bind(p, { map });
    p.set({ light: o.at, fire: o.fire, amb: o.amb ?? 0.7, range: o.range ?? 420, soft: o.soft ?? -0.4, haze: o.haze ?? 0, dim: o.dim ?? 1, coals: o.coals ?? 0, seed: o.seed ?? 0, dir: o.dir ?? [1, 0], bare: o.bare ?? 0, sharp: o.sharp ?? 9 });
    four(corners);
  };
  const FLAMES: Array<[number, number, number, number, number]> = [
    // where its foot is, how wide, how high, on which half
    [1336, 300, 92, 205, 1], [1372, 262, 54, 130, 1], [1296, 300, 46, 104, 1], [98, 236, 70, 150, -1], [186, 292, 58, 128, -1], [256, 330, 60, 110, -1], [636, 262, 44, 74, -1], [560, 300, 36, 58, -1], [1088, 262, 50, 84, 1], [1005, 246, 34, 66, 1], [44, 312, 56, 96, -1],
  ];
  const drawFlames = (t: number, list: typeof FLAMES) => {
    list.forEach(([u, v, w, h, side], i) => {
      const [x, y] = onHalf(t, side, [u, v]);
      const { k } = groundAt(t);
      const p = use(programs.flame);
      p.set({ seed: i * 5.7 + 2, gain: 0.94 });
      const [hw, hh] = [w * k * 0.92, h * k * (1.12 + 0.12 * Math.sin(t * 2.3 + i))];
      four([[x - hw, y - hh], [x + hw, y - hh], [x - hw, y], [x + hw, y]]);
    });
  };
  const drawRift = (t: number) => {
    const g = groundAt(t);
    const open = gapAt(t);
    use(programs.rift).set({ eye: eyeAt(t), hole: holeAt(t), top: g.y + 6, wide: open, heat: 0.12 * smooth(TUGS[0], TUGS[1], t) + 0.25 * smooth(TUGS[1], SPLIT, t) + 0.95 * smooth(SPLIT - 0.03, SPLIT + 0.1, t), beam: (0.10 * smooth(TUGS[1], SPLIT, t) + 0.42 * smooth(SPLIT - 0.02, SPLIT + 0.12, t) + 0.85 * flashAt(t)) });
    fill();
  };
  const drawGround = (t: number) => {
    const l = hearth(t);
    [left, right].forEach((image, i) => {
      const side = i ? 1 : -1;
      const [u0, u1] = HALVES[i];
      const [a, b] = [onHalf(t, side, [u0, GROUND_TOP]), onHalf(t, side, [u1, GROUND_TOP])];
      const [c, d] = [onHalf(t, side, [u0, GROUND_LOW]), onHalf(t, side, [u1, GROUND_LOW])];
      plate(tex.halves[i], [a, b, c, d], { ...l, amb: 0.62, range: 330, coals: 1, seed: i * 11 + 3, sharp: (12 * image.width) / 1350 });
    });
  };

  // ---------- what flies ----------
  /** Up from `from`, round the eye against the clock, and into it */
  const fly = (from: Point, u: number, round: number): { p: Point; r: number; a: number } => {
    const r0 = Math.hypot(from[0], from[1]);
    const r = r0 * (1 - u ** 1.7);
    const a = Math.atan2(from[1], from[0]) - round * u ** 1.9;
    return { p: [Math.cos(a) * r, Math.sin(a) * r], r, a };
  };
  const drawThing = (t: number, what: Thing, [x, y]: Point, high: number, turn: number, tip: number, o: Look) => {
    const w = (high * shape[what] * Math.cos(tip)) / 2;
    const h = high / 2;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const at = (dx: number, dy: number): Point => [x + dx * c - dy * s, y + dx * s + dy * c];
    plate(tex.things[what], [at(-w, -h), at(w, -h), at(-w, h), at(w, h)], { ...o, dir: [c, s], seed: what.length * 3.7 + high * 0.01 });
  };
  const drawFlights = (t: number, list: Flight[], close: boolean) => {
    const eye = eyeAt(t);
    const hole = holeAt(t);
    const l = hearth(t);
    const up = rise(t);
    const lit: Point = [mix(l.at[0], eye[0], up), mix(l.at[1], eye[1], up)];
    for (const f of list) {
      const s = t - f.at;
      const u = part(s, 0, f.lasts);
      if (u >= 1 || (close && s < 0)) continue;
      const k = groundAt(Math.min(t, f.at)).k;
      const tremble = smooth(f.at - 0.9, f.at, t) * (s < 0 ? 1 : 0);
      const foot = onGround(Math.min(t, f.at), f.from);
      const start: Point = [foot[0] + tremble * 1.3 * Math.sin(t * 67 + f.at * 9), foot[1] - (f.high * k) / 2 - tremble * (2 + 1.2 * Math.sin(t * 53 + f.at))];
      const at0 = eyeAt(Math.min(t, f.at));
      const go = fly([start[0] - at0[0], start[1] - at0[1]], u, f.round);
      const grow = mix(1, f.near, smooth(0, 0.5, u)) * (close ? mix(1.15, 0.5, smooth(0, 0.6, u)) : 1);
      const size = f.high * k * grow * Math.pow(1 - u ** 2, 0.8);
      if (size < 3) continue;
      const pos: Point = [eye[0] + go.p[0], eye[1] + go.p[1]];
      drawThing(t, f.what, pos, size, f.spin * (u ** 1.3) * 2.6, 0.75 * Math.sin(u * 7 * (f.spin > 0 ? 1 : -1)) * smooth(0, 0.2, u), {
        at: lit, fire: mix(l.fire * 0.85, 0.85, up), amb: mix(0.5, 0.62, up), range: 520, coals: 0.9, dim: lost(go.r, hole), soft: close ? mix(2.4, 0, smooth(0, 0.45, u)) : 0, haze: 0.25 * smooth(0.5, 1, u),
      });
    }
  };
  const drawLate = (t: number) => {
    const eye = eyeAt(t);
    const hole = holeAt(t);
    for (const [what, from, far, a0, high] of LATE) {
      if (t < from) continue;
      const come = 1 - Math.exp(-(t - from) * 1.15);
      const gone = part(t, LOOSE - 0.15 + 0.3 * chance(a0 * 9), SWALLOW[1] - 0.15);
      if (gone >= 1) continue;
      const r = mix(1250, far, come) * (1 - gone ** 1.8);
      const a = a0 - 0.23 * (t - from) - 1.1 * come - 3 * gone ** 2;
      drawThing(t, what, [eye[0] + Math.cos(a) * r, eye[1] + Math.sin(a) * r], high * (1 - 0.85 * gone ** 1.5), a * 0.5 + (t - from) * 0.33 * (a0 > 3 ? 1 : -1), 0.55 * Math.sin(t * 0.8 + a0), {
        at: eye, fire: 0.62, amb: 0.36, range: 420, coals: 0.8, haze: 0.18, soft: 0.6, dim: lost(r, hole) * 0.85,
      });
    }
  };

  // small stuff: broken stone and earth, by the hundred
  const CHIPS = 300;
  const drawChips = (t: number) => {
    if (t < SPLIT) return;
    const eye = eyeAt(t);
    const hole = holeAt(t);
    const out: number[] = [];
    for (let i = 0; i < CHIPS; i++) {
      const c = (n: number) => chance(i * 11 + n);
      const at = SPLIT + (i < 60 ? 0.06 * c(0) : ((i - 60) / (CHIPS - 60)) * (LOOSE + 0.4 - SPLIT));
      const u = part(t, at, at + mix(1.9, 3.1, c(1)));
      if (u <= 0 || u >= 1) continue;
      let from: Point;
      if (at < 4.7) {
        const wide = i < 60 ? 0.16 : 1;
        const p = onGround(at, [MID[0] + (c(2) - 0.5) * 1500 * wide, MID[1] + 10 + 230 * c(3)]);
        const e = eyeAt(at);
        from = [p[0] - e[0], p[1] - e[1]];
      } else {
        const a = c(2) * TAU;
        from = [Math.cos(a) * mix(700, 1000, c(3)) * cover(), Math.sin(a) * mix(700, 1000, c(3)) * cover()];
      }
      const { p, r } = fly(from, u, mix(3.2, 5.6, c(4)));
      const x = eye[0] + p[0];
      const y = eye[1] + p[1];
      const big = mix(2.2, 9.5, c(5) ** 2.2) * (at < 4.7 ? 1.25 : 1) * (1 - u ** 2) * mix(1, 1.5, smooth(0, 0.4, u));
      if (big < 0.8 || Math.abs(x) > halfWidth + 20 || Math.abs(y) > 390) continue;
      const turn = t * mix(-7, 7, c(6)) + i;
      const flat = 0.45 + 0.55 * Math.abs(Math.cos(t * 5 * c(7) + i));
      const dim = lost(r, hole);
      const pts: Point[] = [0, 1, 2, 3].map((n) => {
        const a = turn + (n / 4) * TAU + c(20 + n) * 0.9;
        const l = big * mix(0.6, 1.15, c(30 + n));
        return [Math.cos(a) * l, Math.sin(a) * l * flat];
      });
      const put = (k: number, shade: number, hot: number) => {
        for (const [a, b, d] of [[0, 1, 2], [0, 2, 3]]) for (const n of [a, b, d]) out.push(x + pts[n][0] * k, y + pts[n][1] * k, shade * dim, hot * dim);
      };
      put(1.35, 0.03, c(8) < 0.3 ? 0.55 : 0);
      put(1, mix(0.35, 1, flat) * mix(0.6, 1.1, c(9)), 0.05);
    }
    use(programs.chip);
    send(new Float32Array(out), 4, 0, gl.TRIANGLES);
  };

  // ---------- embers: they rise from the ground until the sky takes them ----------
  const drawEmbers = (t: number) => {
    const out: number[] = [];
    const count = Math.round(560 * cover());
    const black = smooth(SWALLOW[0] + 0.3, SWALLOW[1], t);
    if (black >= 1) return;
    for (let i = 0; i < count; i++) {
      const c = (n: number) => chance(i * 7 + n + 3000);
      const lasts = mix(1.7, 3.6, c(0));
      const turn = Math.floor(t / lasts + c(1));
      const birth = (turn - c(1)) * lasts;
      const r = (n: number) => chance(i * 7 + n + turn * 13.7);
      const pulled = smooth(TORN - 1.1, TORN + 0.7, birth);
      let x0: number;
      let y0: number;
      if (birth < RISE[0] + 0.7) {
        const crack = birth > SPLIT - 0.9 && r(2) < 0.4;
        x0 = crack ? 10 + (r(3) - 0.5) * 90 : (r(3) - 0.5) * 2.3 * halfWidth;
        y0 = crack ? 150 + 160 * r(4) : mix(60, 420, r(4));
      } else {
        const a = r(3) * TAU;
        const far = mix(330, 1050, r(4)) * cover();
        x0 = Math.cos(a) * far;
        y0 = Math.sin(a) * far;
      }
      const at = (when: number): Point => {
        const u = clamp((when - birth) / lasts);
        const e = eyeAt(when);
        const from: Point = [x0 - e[0], y0 - e[1]];
        const calm: Point = [x0 + 26 * Math.sin(u * 7 + i) + 46 * u, y0 - 330 * u * mix(0.6, 1.3, c(5))];
        const g = fly(from, u, mix(2.4, 5, c(6)));
        return [mix(calm[0], e[0] + g.p[0], pulled), mix(calm[1], e[1] + g.p[1], pulled)];
      };
      const [x, y] = at(t);
      if (Math.abs(x) > halfWidth + 30 || Math.abs(y) > 390) continue;
      const [xa, ya] = at(t - 0.030);
      const u = (t - birth) / lasts;
      const near = c(7) > 0.95;
      const w = near ? mix(3, 6, c(8)) : mix(0.7, 1.9, c(8));
      const l = Math.hypot(x - xa, y - ya) || 1;
      const stretch = Math.max(1, (w * 2.4) / l);
      const [bx, by] = [x - (x - xa) * stretch, y - (y - ya) * stretch];
      const [nx, ny] = [(-(y - by) / Math.max(l, w * 2.4)) * w, ((x - bx) / Math.max(l, w * 2.4)) * w];
      const e = eyeAt(t);
      const lit = Math.sin(Math.PI * clamp(u * 1.04)) ** 0.6 * (0.55 + 0.6 * Math.sin(t * mix(5, 17, c(9)) + i) ** 2) * (near ? 0.34 : 1.15) * lost(Math.hypot(x - e[0], y - e[1]), holeAt(t)) * (1 - black);
      out.push(bx - nx, by - ny, -1, lit * 0.25, bx + nx, by + ny, 1, lit * 0.25, x - nx, y - ny, -1, lit, x - nx, y - ny, -1, lit, bx + nx, by + ny, 1, lit * 0.25, x + nx, y + ny, 1, lit);
    }
    streaks(out, [1, 0.36, 0.08, 0]);
  };
  /** Thrown out where something strikes: `many` sparks from `from`, mostly along `to` */
  const spray = (out: number[], since: number, from: Point, to: number, many: number, loud: number, seed: number, wide: number) => {
    if (since < 0 || since > 1.1) return;
    for (let i = 0; i < many; i++) {
      const c = (n: number) => chance(seed + i * 6 + n);
      const life = 1 - since / mix(0.3, 1.1, c(0));
      if (life <= 0) continue;
      const a = to + (c(1) - 0.5) * wide;
      const v = loud * mix(0.3, 1.1, c(2));
      const at = (s: number): Point => [from[0] + Math.cos(a) * v * (1 - Math.exp(-s * 2.4)) / 2.4, from[1] + Math.sin(a) * v * (1 - Math.exp(-s * 2.4)) / 2.4 + 90 * s * s];
      const [x, y] = at(since);
      const [bx, by] = at(Math.max(0, since - 0.025));
      const l = Math.hypot(x - bx, y - by) || 1;
      const w = mix(0.7, 1.9, c(3));
      const [nx, ny] = [(-(y - by) / l) * w, ((x - bx) / l) * w];
      out.push(bx - nx, by - ny, -1, 0, bx + nx, by + ny, 1, 0, x - nx, y - ny, -1, 1.5 * life, x - nx, y - ny, -1, 1.5 * life, bx + nx, by + ny, 1, 0, x + nx, y + ny, 1, 1.5 * life);
    }
  };

  // ---------- the puppet ----------
  const puppet = makePuppet();
  const HANGS: Point = [9, -20];
  const poseAt = (t: number): Pose => {
    const z = cover();
    let y = HANGS[1] + (z - 1) * 40 + shakeAt(t) * 0.3;
    TUGS.forEach((at, i) => { if (t > at) y -= [13, 26][i] * (1 - Math.exp(-(t - at) * 7) * Math.cos((t - at) * 15)); });
    const calm: Pose = { at: [HANGS[0] + 2.5 * Math.sin(t * 0.9), y], turn: 0.022 * Math.sin(t * 0.9 + 0.6), k: 0.25 * z };
    if (t <= TORN) return calm;
    const eye = eyeAt(t);
    const e0 = eyeAt(TORN);
    const u = part(t, TORN, GONE);
    const [dx, dy] = [calm.at[0] - e0[0], calm.at[1] - e0[1]];
    const r = mix(Math.hypot(dx, dy), 275, smooth(0, 0.42, u)) * (1 - part(u, 0.42, 1) ** 1.7);
    const swing = -5.4 * u ** 1.8;
    const a = Math.atan2(dy, dx) + swing;
    return { at: [eye[0] + Math.cos(a) * r, eye[1] + Math.sin(a) * r], turn: mix(calm.turn, a - Math.PI / 2, smooth(0, 0.12, u)), k: calm.k * mix(1, 1.55, smooth(0, 0.42, u)) * (1 - 0.94 * part(u, 0.42, 1) ** 1.25) };
  };
  const ropes = RINGS.map(() => makeRope(17));
  const ringAt = (pose: Pose, i: number) => puppet.put(pose, RINGS[i].on, RINGS[i].at);
  const threadEnd = (t: number, i: number): Point => {
    const [x, y] = eyeAt(t);
    const h = holeAt(t);
    return [x + RINGS[i].from[0] * h, y + RINGS[i].from[1] * h];
  };
  let clock = 0;
  const kickAt = (t: number) => [[TUGS[0], 60], [TUGS[1], 105], [SPLIT, 50], [TORN, 150]].reduce((s, [at, hard]) => s + (t > at && t < at + 0.045 ? hard : 0), 0);
  const stepAll = (t: number) => {
    const pose = poseAt(t);
    puppet.step(pose, STEP, t, kickAt(t));
    ropes.forEach((r, i) => {
      const a = ringAt(pose, i);
      const b = threadEnd(t, i);
      if (!r.live) snapRope(r, a, b);
      for (const [at, hit] of [[TUGS[0], 4], [TUGS[1], 7], [TORN, 9]]) if (t - STEP < at && t >= at) r.hit = hit * (0.7 + 0.5 * chance(i));
      r.hit *= Math.exp(-STEP * 3.6);
      const gap = Math.hypot(b[0] - a[0], b[1] - a[1]);
      // slack until something takes hold of them
      const slack = 1 + 0.11 * (1 - smooth(TUGS[0] - 0.04, TUGS[0] + 0.05, t)) * (0.6 + 0.6 * chance(i + 8)) + 0.03 * smooth(TUGS[0] + 0.3, TUGS[0] + 0.6, t) * (1 - smooth(TUGS[1] - 0.04, TUGS[1] + 0.04, t));
      stepRope(r, a, b, gap * slack, STEP, { weight: 0.5, drag: 3.4 });
    });
  };
  const runTo = (t: number) => {
    if (t < clock) {
      clock = 0;
      puppet.reset();
      for (const r of ropes) {
        r.live = false;
        r.hit = 0;
      }
    }
    if (t > GONE) return;
    while (clock + STEP <= t) {
      clock += STEP;
      stepAll(clock);
    }
  };
  const drawPuppet = (t: number) => {
    if (t >= GONE || !ropes[0].live) return;
    const pose = poseAt(t);
    const eye = eyeAt(t);
    const r = Math.hypot(pose.at[0] - eye[0], pose.at[1] - eye[1]);
    const dim = Math.max(lost(r, holeAt(t)), t < TORN + 0.4 ? 1 - smooth(TORN, TORN + 0.4, t) : 0);
    const l = hearth(t);
    const up = rise(t);
    const lit: Point = [mix(l.at[0], eye[0], up), mix(l.at[1], eye[1], up)];
    LIMBS.forEach(({ name }, i) => {
      const p = (x: number, y: number) => puppet.put(pose, name, [x, y]);
      plate(tex.limbs[name], [p(0, 0), p(864, 0), p(0, 1152), p(864, 1152)], { at: lit, fire: l.fire * 0.8, amb: 0.95, range: 380, bare: 0.75, dim, soft: 0.1, sharp: 7, dir: [Math.cos(puppet.turn[i]), Math.sin(puppet.turn[i])] });
    });
    // and what holds it
    const wd = clamp(2.0 * (pose.k / 0.25), 0.6, 3);
    ropes.forEach((rope, i) => {
      const line = ropeLine(rope, t).map((q, j, all) => {
        const e = j / (all.length - 1);
        return [q[0], q[1], mix(1.0, 0.62, e), 1 - 0.85 * smooth(0.8, 1, e), mix(1, 0.5, e)];
      });
      strip(line, wd * 1.55, DARK, 0.5, 1.2, 1.2);
      strip(line, wd, 0.44);
      const a = ringAt(pose, i);
      const next = line[3];
      const away = Math.atan2(next[1] - a[1], next[0] - a[0]);
      if (dim > 0.5) knot([a[0] + Math.cos(away) * 15 * pose.k, a[1] + Math.sin(away) * 15 * pose.k], wd * 0.8, away + Math.PI / 2, dim, t, i * 1.7, 1.7);
    });
    use(programs.thread).set({ gold: 0 });
    send(mesh.data.slice(0, mesh.n), 2, 4, gl.TRIANGLES);
    mesh.n = 0;
  };

  // ---------- the ring ----------
  const stoneAt = (t: number, s: Stone) => {
    const at = slamAt(s.order);
    const c = (n: number) => chance(s.order * 13 + n + 77);
    const u = part(t, at - 0.95, at);
    if (u <= 0) return null;
    const rest = (s.a + s.b) / 2;
    const e = u ** 1.55;
    let r = mix(1080 * cover(), MIDDLE, e);
    let a = rest + (1 - e) * mix(0.9, 3.2, c(4));
    let k = mix(mix(1.5, 2.6, c(5)), 1, e);
    let turn = (1 - e) * mix(2.5, 6, c(0)) * (c(1) < 0.5 ? -1 : 1);
    const since = t - at;
    if (since > 0) {
      // struck home: it rings once, and the ones beside it feel every other one
      r -= 7 * Math.exp(-since * 13) * Math.cos(since * 46);
      const all = slamAt(STONES - 1);
      if (t > all) r -= 5 * Math.exp(-(t - all) * 9) * Math.cos((t - all) * 40);
      const tired = smooth(LOOSE - 1.1, LOOSE, t);
      r += tired * 1.7 * Math.sin(t * 43 + s.order * 2.7) - 5 * tired * tired;
      turn += tired * 0.022 * Math.sin(t * 31 + s.order * 1.9);
      a -= 0.010 * since;
      const go = part(t, LOOSE + 0.34 * c(2), LOOSE + 0.34 * c(2) + 0.85);
      if (go >= 1) return null;
      r *= 1 - go ** 1.9;
      a -= 3.1 * go ** 2;
      k *= 1 - 0.92 * go ** 1.5;
      turn += go * go * mix(-5, 5, c(3));
    }
    return { r, a, k, turn, since };
  };
  const drawRing = (t: number) => {
    if (t < slamAt(0) - 1 || t > SWALLOW[1]) return;
    const eye = eyeAt(t);
    const hole = holeAt(t);
    const under: number[] = [];
    const over: Array<[number, number[]]> = [];
    const sparks: number[] = [];
    stones.forEach((s, i) => {
      const now = stoneAt(t, s);
      if (!now) return;
      const { r, a, k, turn, since } = now;
      const dim = r > MIDDLE - 20 ? 1 : smooth(hole * 0.35, hole * 1.35, r);
      const burn = smooth(TITLE_BURNS[0] + s.order * 0.012, TITLE_BURNS[1], t) * (0.96 + 0.05 * Math.sin(t * 3 + i)) + 0.30 * Math.exp(-(((t - TITLE_BURNS[1] + 0.2 - s.order * 0.01) * 4) ** 2));
      const [c, z] = [Math.cos(turn), Math.sin(turn)];
      const [tx, ty, nx, ny] = [-Math.sin(a), Math.cos(a), Math.cos(a), Math.sin(a)];
      const [u0, v0] = [(i % GRID) / GRID, Math.floor(i / GRID) / GRID];
      const lay = (out: number[], deep: number, kind: number) => {
        const p = ([lx, ly]: Point): number[] => {
          const [x, y] = [(lx * c - ly * z) * k * deep, (lx * z + ly * c) * k * deep];
          return [eye[0] + (nx * r * deep + tx * x + nx * y), eye[1] + (ny * r * deep + ty * x + ny * y), u0 + (lx / 180 + 0.5) / GRID, v0 + (0.5 - ly / 180) / GRID, burn, dim, kind, i * 3.1];
        };
        const [A, B, C2, D] = [p([-90, 90]), p([90, 90]), p([-90, -90]), p([90, -90])];
        out.push(...A, ...B, ...C2, ...C2, ...B, ...D);
      };
      const mine: number[] = [];
      const set = since > 0 && t < LOOSE;
      for (let d = 5; d > 0; d--) lay(set ? under : mine, 1 - d * 0.017, 1);
      lay(mine, 1, 0);
      over.push([k, mine]);
      if (since > 0 && since < 1) spray(sparks, since, [eye[0] + Math.cos(a) * MIDDLE, eye[1] + Math.sin(a) * MIDDLE], a, 16, 620, s.order * 97 + 9, 2.6);
    });
    over.sort((p, q) => p[0] - q[0]);
    const p = use(programs.stone);
    bind(p, { map: tex.stones, title: tex.letters });
    p.set({ flash: flashAt(t) });
    send(new Float32Array(under), 4, 4, gl.TRIANGLES);
    send(new Float32Array(over.flatMap((o) => o[1])), 4, 4, gl.TRIANGLES);
    streaks(sparks, [1, 0.42, 0.10, 0]);
  };

  // ---------- him ----------
  const drawFace = (t: number) => {
    const hint = 0.34 * smooth(8.5, 9.5, t);
    if (hint <= 0) return;
    const eye = eyeAt(t);
    const hole = holeAt(t);
    // he is as far in as the hole is deep, until there is nothing left between us
    const near = 0.355 * Math.min(Math.exp(swallowed(t) * Math.log(1500 / 126)), 2.3);
    const k = near * (1 + 0.075 * part(t, SWALLOW[1] - 0.4, DARK_AT));
    const [w, h] = [(864 * k) / 2, 1152 * k];
    const p = use(programs.face);
    bind(p, { map: tex.face });
    const shown = smooth(FACE[0], FACE[1], t);
    p.set({ eye, hole, lit: Math.max(hint * (1 - smooth(LOOSE, SWALLOW[1] - 0.1, t)), shown), far: mix(0.42, 1.12, smooth(FACE[0], FACE[0] + 0.3, t)), eyes: 0.35 * smooth(8.9, 9.4, t) * (1 - smooth(LOOSE, LOOSE + 0.4, t)) + smooth(EYES, EYES + 0.12, t) * (1 + 0.5 * Math.exp(-(t - EYES) * 4)) });
    const top = eye[1] - 0.545 * h;
    four([[eye[0] - w, top], [eye[0] + w, top], [eye[0] - w, top + h], [eye[0] + w, top + h]]);
  };

  const draw = (t: number) => {
    drawAt = t + 5;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const up = rise(t);
    const g = groundAt(t);
    if (t < SWALLOW[1]) drawSky(t);
    drawFace(t);
    const smoke = (thick: number) => {
      use(programs.smoke).set({ eye: eyeAt(t), thick, pull: smooth(0.2, 0.9, up) });
      fill();
    };
    if (t < SWALLOW[1]) smoke(0.55 * (1 - swallowed(t)));
    const ground = t < RISE[1];
    if (ground) {
      use(programs.blaze).set({ base: g.y + 14, high: 128 * cover(), gain: 0.86, glow: 1.15 + 0.5 * flashAt(t) });
      fill();
      drawRift(t);
      drawFlights(t, FLIGHTS.filter((f) => t < f.at + 0.42), false);
      drawGround(t);
      drawFlames(t, FLAMES);
      const sparks: number[] = [];
      const [x, y] = [10, g.y + 30];
      spray(sparks, t - SPLIT, [x, y], -Math.PI / 2, 150, 1500, 11, 1.5);
      spray(sparks, t - TUGS[1], [x, y], -Math.PI / 2, 22, 520, 5000, 1.3);
      streaks(sparks, [1, 0.42, 0.1, 0]);
    }
    if (t > LATE[0][1]) drawLate(t);
    drawChips(t);
    drawFlights(t, FLIGHTS.filter((f) => t >= f.at + 0.42), false);
    drawPuppet(t);
    drawRing(t);
    drawFlights(t, CLOSE, true);
    drawEmbers(t);
    if (ground) smoke(0.42 * (1 - up));
    // cut, not faded: when it is over it is over
    const fade = smooth(0, 0.8, t) * (t < DARK_AT ? 1 : 0);
    gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR);
    use(programs.finish).set({ fade, warm: 0.5 * flashAt(t) });
    fill();
  };

  return {
    show(t) {
      const at = clamp(t, 0, TOTAL);
      runTo(at);
      draw(at);
    },
    setHalfWidth(half) {
      halfWidth = half;
    },
    destroy() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
