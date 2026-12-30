/**
 * The living title: Ossifex over the water, the logo hung from his fingers on real threads, and the camera that moves
 * in on the menu. Drawn with WebGL 2 on one canvas; the page above it owns every word and every button.
 *
 * It only shows what it is told (`setPhase`, `setPick`, `cutThreads`). It decides nothing about the game, so when it
 * cannot run (Lite Mode, reduced motion, no WebGL, a machine too slow) the stills stand in and all else is the same.
 */
import { createNeedle } from './needleCursor';
import { CELL, HALF_H, HALF_W, layoutAt, MENU, menuRow, PAD, ROW_H, WORDS, type TitlePhase, type TitleWord } from './titleLayout';
import { coil, DARK, knot, makeRope, mesh, reach, ropeLine, snapRope, stepRope, strip, type Outline, type Point, type Rope, type StripPoint } from './titleRig';
import { TITLE_SHADERS } from './titleShaders';

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x: number) => {
  const t = clamp(x);
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
};
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const TEXTURES = ['bone_surface', 'gold_surface', 'back', 'lord', 'hands', 'lord2', 'arm', 'hooks', 'cuffs', 'front', 'thread', 'amp', 'bones'] as const;
/** Every picture the scene needs, for the preloader */
export const TITLE_SCENE_ART = TEXTURES.map((name) => `assets/title/${name}.webp`);
/** The outlines the threads are wound round, read from the pictures themselves */
const OUTLINED = ['thread', 'amp', 'bones', 'hands', 'hooks'];

/** Seconds from the first frame until the logo hangs still and a key may move on */
const RISEN = 5.2;
const CAMERA_SECONDS = 1.7;
/** How bright the light is that the needle carries. How far it reaches is in the shaders. A glimmer, not a torch. */
const LAMP = 0.45;
const STEP = 1 / 120;

// ---------- his hands, in the picture's own pixels (2000x1125) ----------

interface Finger {
  /** The knuckle it turns on, where the thread is tied, and the way the bone runs there */
  k: Point;
  c: Point;
  ax: Point;
  len: number;
}
const unit = (x: number, y: number): Point => {
  const l = Math.hypot(x, y);
  return [x / l, y / l];
};
const finger = ([kx, ky, ex, ey, cx, cy, dx, dy]: number[]): Finger => ({
  k: [kx, ky],
  c: [cx, cy],
  ax: unit(dx, dy),
  len: Math.hypot(ex - kx, ey - ky),
});
// knuckle, tip, tie, direction; each hand from the left of the screen
const LEFT = [
  [490, 772, 523, 961, 510, 941, 47, 73],
  [543, 760, 605, 982, 594, 957, 45, 100],
  [615, 725, 681, 960, 674, 932, 27, 110],
  [690, 702, 772, 895, 770, 866, 8, 115],
  [717, 680, 827, 778, 803, 756, 60, 50],
].map(finger);
const RIGHT = [
  [1280, 692, 1175, 799, 1197, 773, -60, 60],
  [1307, 712, 1237, 905, 1239, 878, -5, 100],
  [1387, 730, 1332, 957, 1335, 927, -10, 100],
  [1455, 760, 1413, 972, 1418, 950, -20, 70],
  [1511, 777, 1472, 965, 1487, 943, -50, 75],
].map(finger);
// The raised hand has its own: each hooked fingertip turns as one piece
const HOOKS = [
  [50, 316, 50, 316, 61, 404, 45, 90],
  [102, 218, 102, 218, 112, 318, 40, 110],
  [183, 148, 183, 148, 195, 236, 25, 120],
  [306, 148, 306, 148, 333, 181, 50, 95],
  [396, 315, 396, 315, 426, 316, 110, 50],
].map(finger);

/** Where a pixel of a finger goes when it is drawn `up` and leans (the same sum as in the scene's shader) */
const bent = (f: Finger, [x, y]: Point, up: number, lean: number): Point => {
  const dx = x - f.k[0];
  const dy = y - f.k[1];
  const w = f.len ? smooth(0, 0.75, Math.hypot(dx, dy) / f.len) : 1;
  const c = Math.cos(lean * w);
  const s = Math.sin(lean * w);
  const q = 1 / (1 + up * w);
  return [f.k[0] + (dx * c - dy * s) * q, f.k[1] + (dx * s + dy * c) * q];
};

/** The middle of each palm, where the two hands lie on each other as one takes over from the other */
const PALM_HANGING: Point = [580, 665];
const PALM_RAISED: Point = [222, 330];
/** The raised arm (arm.webp, cut out of lord2.webp) turns on this elbow, the same one as in the scene's shader */
const ELBOW: Point = [133, 633];
/** How far it is turned down when it takes over from the hanging hand: there the two hands lie on each other */
const ARM_DOWN = 1.25;
const swung = ([x, y]: Point, angle: number): Point => {
  const dx = x - ELBOW[0];
  const dy = y - ELBOW[1];
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [ELBOW[0] + dx * c - dy * s, ELBOW[1] + dx * s + dy * c];
};

/** Six candle wicks on the heap of skulls, as parts of that picture */
const WICKS = new Float32Array([0.139, 0.2941, 0.17, 0.2259, 0.196, 0.3553, 0.51, 0.4, 0.8355, 0.3341, 0.866, 0.2165]);
const FRONT_SHAPE = 0.2125;

// ---------- what is tied to what ----------

interface Tie {
  id: number;
  word: TitleWord;
  c: Point;
  ax: Point;
  side: number;
  half: number;
  at: Point;
}
/** A limb's middle in the lettering's own pixels, the way it runs, and the edge its knot sits towards (-1 up or left) */
const TIE_POINTS: Record<string, [TitleWord, number, number, number, number, number]> = {
  T: ['thread', 181, 186, 0, 1, 0],
  H: ['thread', 451, 209, 1, 0, -1],
  R: ['thread', 752, 88, 1, 0, -1],
  E: ['thread', 1010, 88, 1, 0, -1],
  A: ['thread', 1270, 88, 1, 0, -1],
  D: ['thread', 1478, 88, 1, 0, -1],
  B: ['bones', 212, 88, 1, 0, -1],
  O: ['bones', 430, 88, 1, 0, -1],
  N: ['bones', 642, 105, 1, 0, -1],
  E2: ['bones', 890, 88, 1, 0, -1],
  S: ['bones', 1150, 88, 1, 0, -1],
  Hf: ['thread', 520, 284, 0, 1, 0],
  Rf: ['thread', 681, 346, 0, 1, 0],
  Ef: ['thread', 1000, 333, 1, 0, 1],
  Af: ['thread', 1200, 316, 0, 1, 0],
  Df: ['thread', 1490, 333, 1, 0, 1],
  and: ['amp', 130, 95, 1, 0, -1],
  Tf: ['thread', 182, 282, 0, 1, 0],
  Hl: ['thread', 380, 318, 0, 1, 0],
  Ds: ['thread', 1561, 140, 0, 1, 1],
  Bs: ['bones', 140, 128, 0, 1, -1],
  foot: ['amp', 90, 238, 0, 1, 0],
};

type When = 'always' | 'title' | 'menu';
/** Top end, bottom end, when it holds, and how much still hangs from the finger when it does not. L2 is a finger. */
const ROPES: Array<[string, string, When, number?]> = [
  ['L0', 'T', 'always'], ['L1', 'H', 'always'], ['L2', 'R', 'always'], ['L3', 'E', 'always'], ['L3', 'A', 'always'], ['L4', 'D', 'always'],
  ['R0', 'B', 'title', 58], ['R1', 'O', 'title', 44], ['R2', 'N', 'title', 66], ['R3', 'E2', 'title', 38], ['R4', 'S', 'title', 52],
  ['Ds', 'and', 'title'], ['Bs', 'and', 'title'],
  ['Hf', 'B', 'menu'], ['Rf', 'O', 'menu'], ['Ef', 'N', 'menu'], ['Af', 'E2', 'menu'], ['Df', 'S', 'menu'], ['Tf', 'and', 'menu'], ['Hl', 'and', 'menu'],
];
/** The loose threads from finger to finger: hand, finger, x, y, next finger, x, y */
const DRAPES: Array<['L' | 'R', number, number, number, number, number, number]> = [
  ['L', 3, 715, 733, 2, 632, 768], ['L', 2, 628, 772, 1, 551, 818], ['L', 1, 547, 824, 0, 487, 903],
  ['L', 3, 746, 798, 2, 660, 864], ['L', 2, 656, 868, 1, 572, 907], ['L', 1, 566, 908, 0, 492, 903],
  ['R', 1, 1290, 746, 2, 1370, 774], ['R', 2, 1384, 780, 3, 1448, 816], ['R', 3, 1464, 818, 4, 1514, 831],
  ['R', 1, 1250, 828, 2, 1343, 864], ['R', 2, 1352, 868, 3, 1430, 906], ['R', 3, 1438, 907, 4, 1510, 902],
];
/** When each finger lets go once the threads are cut, in seconds */
const CUTS = [0, 0.06, 0.12, 0.19, 0.25, 0.31];

/** What a word's weight and its threads do to it */
const WEIGHT = 1500;
const STIFFNESS = 190;
/** High on purpose: heavy letters on tight threads answer, and then they are still */
const DAMPING = 9;

const WORD_NAMES: TitleWord[] = ['thread', 'amp', 'bones'];
/** Which patch of the painted bone each word is cut from */
const GRAIN: Record<TitleWord, Point> = { thread: [0.12, 0.3], amp: [0.55, 0.1], bones: [0.71, 0.62] };

interface LogoRope extends Rope {
  top: string;
  bot: string;
  when: When;
  stub: number;
  i: number;
  /** How far it has been tied, 0..1, and whether it is meant to be */
  k: number;
  goal: number;
  wasTied: boolean;
  from: Point;
  /** Its length when everything hangs at rest */
  full: number;
  A: Point;
  B: Point;
}

interface Body {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  vr: number;
}
const atRest = (): Body => ({ x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 });

interface Placed {
  s: number;
  x: number;
  y: number;
  /** Seconds since it began to rise */
  since: number;
  rest: (x: number, y: number) => Point;
  at: (x: number, y: number) => Point;
}

export interface TitleSceneOptions {
  canvas: HTMLCanvasElement;
  /** The title's own element: pointer moves over it carry the light */
  root: HTMLElement;
  gold: boolean;
  phase: TitlePhase;
  rows: number;
  /** Half the width of the view, for the pictures beside the stage (scripts/build-title-stills.mjs). The stage's own if left out. */
  halfWidth?: number;
  /** The first picture is up */
  onReady: () => void;
  /** The logo has risen: "arrival" is over */
  onRisen: () => void;
  /** This machine cannot keep it moving, or has lost it */
  onGiveUp: () => void;
}

export interface TitleScene {
  setPhase: (phase: TitlePhase) => void;
  setRows: (rows: number) => void;
  /** The chosen line, or -1. `quiet` when nobody plucked it. */
  setPick: (row: number, quiet?: boolean) => void;
  setGold: (gold: boolean) => void;
  /** A tug on a line's thread: a click on it */
  tug: (row: number, strength: number) => void;
  cutThreads: () => void;
  destroy: () => void;
}

class Program {
  readonly p: WebGLProgram;
  private readonly known: Record<string, WebGLUniformLocation | null> = {};
  constructor(private readonly gl: WebGL2RenderingContext, vertex: string, fragment: string) {
    this.p = gl.createProgram()!;
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as Array<[number, string]>) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(this.p, shader);
    }
    for (const name of ['a', 'pos', 'pt', 's']) gl.bindAttribLocation(this.p, 0, name);
    gl.bindAttribLocation(this.p, 1, 'inf');
    gl.linkProgram(this.p);
  }
  check() {
    if (!this.gl.getProgramParameter(this.p, this.gl.LINK_STATUS)) throw new Error(this.gl.getProgramInfoLog(this.p) || 'title shader');
  }
  at(name: string) {
    return (this.known[name] ??= this.gl.getUniformLocation(this.p, name));
  }
  set(values: Record<string, number | number[]>) {
    for (const name in values) {
      const v = values[name];
      const at = this.at(name);
      if (typeof v === 'number') this.gl.uniform1f(at, v);
      else if (v.length === 4) this.gl.uniform4f(at, v[0], v[1], v[2], v[3]);
      else this.gl.uniform2f(at, v[0], v[1]);
    }
  }
}

interface Target {
  t: WebGLTexture;
  f: WebGLFramebuffer;
  w: number;
  h: number;
}

const loadImage = async (url: string) => {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
};

const outlineOf = (image: HTMLImageElement, w: number): Outline => {
  const h = Math.round((image.height * w) / image.width);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(image, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data;
  const a = new Uint8Array(w * h);
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
  return { w, h, a };
};

/**
 * Lights the scene. Rejects where it cannot be drawn. Everything it makes is given back by `destroy`, which may be
 * called at any time, also through `signal` while the pictures are still on their way.
 */
export async function createTitleScene(options: TitleSceneOptions, signal: AbortSignal): Promise<TitleScene> {
  const { canvas, root } = options;
  const viewHalf = options.halfWidth ?? HALF_W;
  // A graphics card drawn in software would only crawl: better the stills at once
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  if (!gl) throw new Error('no WebGL 2');
  // Some browsers do it all the same, and do not say so
  const card = gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(card))) {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    throw new Error('no graphics card');
  }
  const free = () => gl.getExtension('WEBGL_lose_context')?.loseContext();
  signal.addEventListener('abort', free, { once: true });

  const S = TITLE_SHADERS;
  const programs = {
    scene: new Program(gl, S.full, S.scene),
    front: new Program(gl, S.full, S.front),
    blur: new Program(gl, S.full, S.blur),
    finish: new Program(gl, S.full, S.finish),
    thread: new Program(gl, S.thread.v, S.thread.f),
    word: new Program(gl, S.word.v, S.word.f),
    mote: new Program(gl, S.mote.v, S.mote.f),
  };
  const images = Object.fromEntries(
    await Promise.all(TEXTURES.map(async (name) => [name, await loadImage(`${import.meta.env.BASE_URL}assets/title/${name}.webp`)] as const)),
  );
  if (signal.aborted) throw new Error('left');
  Object.values(programs).forEach((program) => program.check());

  // ---------- pictures ----------
  const tex: Record<string, WebGLTexture> = {};
  const outline: Record<string, Outline> = {};
  for (const name of TEXTURES) {
    const image = images[name];
    if (OUTLINED.includes(name)) outline[name] = outlineOf(image, name === 'hands' ? 2000 : image.width);
    const wrap = name.endsWith('_surface') ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE;
    tex[name] = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex[name]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  }

  // Centre each tie on its limb, and find the knot's place on it
  const ties: Record<string, Tie> = {};
  Object.entries(TIE_POINTS).forEach(([name, [word, x, y, ax, ay, side]], id) => {
    const lo = reach(outline[word], x, y, -ay, -ax);
    const hi = reach(outline[word], x, y, ay, ax);
    const off = (hi - lo) / 2;
    const c: Point = [x + ay * off, y + ax * off];
    const half = (lo + hi) / 2;
    const s = side * half * 0.84;
    ties[name] = { id, word, c, ax: [ax, ay], side, half, at: [c[0] + ay * s, c[1] + ax * s] };
  });
  const isTie = (id: string) => id in ties;

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const motes = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, motes);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(360).map(Math.random), gl.STATIC_DRAW);
  const scratch = gl.createBuffer();

  // ---------- the size of the picture ----------
  let targets: Record<'scene' | 'a1' | 'a2' | 'b1' | 'b2', Target> | null = null;
  /** Page pixels to a stage pixel */
  let stageScale = 1;
  let quality = 1;
  const makeTarget = (w: number, h: number): Target => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    const f = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  };
  const resize = () => {
    stageScale = canvas.getBoundingClientRect().width / (viewHalf * 2) || 1;
    const density = Math.min(stageScale * Math.min(window.devicePixelRatio || 1, 2), 1.55) * quality;
    const w = Math.max(320, Math.round(viewHalf * 2 * density));
    const h = Math.max(180, Math.round(HALF_H * 2 * density));
    if (targets && w === canvas.width && h === canvas.height) return;
    canvas.width = w;
    canvas.height = h;
    if (targets) {
      for (const old of Object.values(targets)) {
        gl.deleteTexture(old.t);
        gl.deleteFramebuffer(old.f);
      }
    }
    const part = (k: number) => makeTarget(w >> k, h >> k);
    targets = { scene: part(0), a1: part(2), a2: part(2), b1: part(4), b2: part(4) };
  };

  // ---------- drawing helpers ----------
  let clock = 0;
  let gold = options.gold ? 1 : 0;
  let wantGold = gold;
  const use = (program: Program, to: Target | null) => {
    const w = to ? to.w : canvas.width;
    const h = to ? to.h : canvas.height;
    gl.useProgram(program.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null);
    gl.viewport(0, 0, w, h);
    program.set({ res: [w, h], half_: [viewHalf, HALF_H], time: clock, gold });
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
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const flushThreads = (to: Target) => {
    if (!mesh.n) return;
    use(programs.thread, to);
    gl.bindBuffer(gl.ARRAY_BUFFER, scratch);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.data.subarray(0, mesh.n), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.n / 6);
    gl.disableVertexAttribArray(1);
    mesh.n = 0;
  };

  // ---------- state ----------
  let phase = options.phase;
  let rows = options.rows;
  let pick = -1;
  let cutAt = -1;
  let risen = phase !== 'arrival';
  /** Lay every rope straight and at rest in the next frame */
  let settleNow = risen;
  // An arrival that is over began long enough ago; a camera that is there turned long ago
  let born = risen ? -RISEN - 0.1 : 0;
  let turnedAt = -9;
  let turnedFrom = 0;
  const cameraNow = () => mix(turnedFrom, phase === 'menu' ? 1 : 0, ease((clock - turnedAt) / CAMERA_SECONDS));

  const lamp = { x: 0, y: 0, on: 0, seen: false };
  const look = { x: 0, y: 0 };
  const flex = [0, 0, 0, 0, 0];
  const pull = [0, 0, 0, 0, 0, 0];
  // For every finger: how far it is drawn up, and how far it leans
  const bendL = new Float32Array(10);
  const bendR = new Float32Array(10);
  const bendH = new Float32Array(10);
  const bodies: Record<TitleWord, Body> = { thread: atRest(), amp: atRest(), bones: atRest() };
  const ropes: LogoRope[] = ROPES.map(([top, bot, when, stub = 0], i) => ({
    ...makeRope(), top, bot, when, stub, i, k: 0, goal: 0, wasTied: false, from: [0, 0], full: 0, A: [0, 0], B: [0, 0],
  }));
  const drapes = DRAPES.map((d) => ({ ...makeRope(9), d }));
  const plumb = makeRope(19);
  const fingerIds = [...new Set(ROPES.map(([top]) => top).filter((id) => !isTie(id)))];

  const needle = createNeedle(root, { tail: true });
  needle.setGold(options.gold);

  const REST = 0.05;
  let spare = 0;

  const draw = (dt: number) => {
    const T = targets!;
    clock += dt;
    const t = clock - born;
    const m = cameraNow();
    const cut = cutAt < 0 ? -1 : clock - cutAt;
    const cutting = cut >= 0;
    if (!risen && t > RISEN) {
      risen = true;
      options.onRisen();
    }
    gold += (wantGold - gold) * Math.min(1, dt * 3);
    if (Math.abs(wantGold - gold) < 0.002) gold = wantGold;
    const follow = Math.min(1, dt * 2.4);
    look.x += ((lamp.seen ? lamp.x / HALF_W : 0) - look.x) * follow;
    look.y += ((lamp.seen ? lamp.y / HALF_H : 0) - look.y) * follow;
    lamp.on += ((lamp.seen && risen && !cutting ? LAMP : 0) - lamp.on) * Math.min(1, dt * 3);

    const light = smooth(2.5, 4.6, t) * (cutting ? 1 - smooth(0.1, 1.1, cut) : 1);
    const eyes =
      smooth(0.5, 1.3, t) *
      (1 + 0.5 * Math.exp(-((t - 1.2) ** 2) * 3)) *
      (cutting ? (1 + 1.6 * smooth(0, 0.5, cut)) * (1 - smooth(1.7, 2.5, cut)) : 1 + (pull[pick] ?? 0) * 0.06);

    // Four depths, each shifting a little further than the one behind it
    const layout = layoutAt(m);
    const breath = Math.sin(clock * 0.8) * 1.5;
    const drift = (d: number): Point => [-look.x * d, -look.y * d * 0.6];
    const far = drift(3);
    const mid = drift(5.5);
    const near = drift(8.5);
    const lens = drift(18);
    const lw = layout.lord.w * (1 + 0.05 * (1 - smooth(1, 5.5, t)));
    const lh = (lw * 1125) / 2000;
    const lord = [layout.lord.x + mid[0], layout.lord.y + 0.15 * lh + mid[1] + breath, lw, lh];
    // The break in the vault stands behind his head
    const bw = HALF_W * 2 * mix(1.12, 1.24, m);
    const back = [mix(-62.8, 20.3, m) + far[0], mix(14, 24, m) + far[1], bw, (bw * 1125) / 2000];
    const fw = HALF_W * 2.6 * mix(1, 1.14, m);
    const front = [
      mix(92, 74, m) + lens[0],
      HALF_H - fw * FRONT_SHAPE * 0.5 + mix(176, 96, m) + (fw - HALF_W * 2.6) * FRONT_SHAPE * 0.62 + lens[1],
      fw,
      fw * FRONT_SHAPE,
    ];

    // One swing from the elbow: the hanging left hand starts it, and low in the dark of the robe, where the two hands
    // lie on each other, the raised arm takes over its threads and carries them the rest of the way up
    const px = lw / 2000;
    const raised = smooth(0.17, 0.31, m);
    const lift = smooth(0, 0.3, m);
    const turned = ARM_DOWN * (1 - smooth(0.08, 0.92, m));
    const palm = swung(PALM_RAISED, turned);
    const hl: Point = [
      mix(-42, (palm[0] - PALM_HANGING[0]) * px, lift) + (near[0] - mid[0] + Math.sin(clock * 0.5) * 3) * (1 - raised),
      mix(-84, (palm[1] - PALM_HANGING[1]) * px, lift) + (near[1] - mid[1] + Math.sin(clock * 0.62) * 4) * (1 - raised),
    ];
    const hr: Point = [
      mix(42, 22, m) + near[0] - mid[0] + Math.sin(clock * 0.46 + 1) * 3,
      mix(-84, -58, m) + near[1] - mid[1] + Math.sin(clock * 0.57 + 2) * 4,
    ];
    for (let i = 0; i < 5; i++) {
      const want = m > 0.5 && phase === 'menu' && i === Math.min(pick, 4) ? 1 : 0;
      flex[i] += (want - flex[i]) * Math.min(1, dt * 9);
      const wave = (k: number) => Math.max(0, Math.sin(clock * 1.15 - i * 0.72 + k)) ** 3;
      const freed = cutting ? smooth(CUTS[i], CUTS[i] + 0.12, cut) : 0;
      let up = REST + 0.05 * wave(0) * (1 - 0.5 * m);
      let lean = 0.04 * Math.sin(clock * 0.8 + i * 1.3) + freed * (i - 2) * -0.16;
      bendH[i * 2] = up + 0.16 * flex[i] - freed * 0.1;
      bendH[i * 2 + 1] = lean + 0.04 * flex[i];
      // the hanging fingers draw in as the hand turns over
      up += 0.75 * smooth(0.05, 0.3, m);
      lean += (i - 2) * -0.1 * lift;
      bendL[i * 2] = up;
      bendL[i * 2 + 1] = lean;
      bendR[i * 2] = REST + 0.05 * wave(2.4) - freed * 0.06;
      bendR[i * 2 + 1] = 0.04 * Math.sin(clock * 0.73 + i * 1.7 + 1) + freed * (i - 2) * -0.12;
    }

    // ----- the crypt and its lord -----
    gl.disable(gl.BLEND);
    let p = use(programs.scene, T.scene);
    bind(p, { back: tex.back, lord: tex.lord, hand: tex.hands, lord2: tex.lord2, arm: tex.arm, hooks: tex.hooks, cuffs: tex.cuffs });
    gl.uniform2fv(p.at('bendL'), bendL);
    gl.uniform2fv(p.at('bendR'), bendR);
    gl.uniform2fv(p.at('bendH'), bendH);
    p.set({ hl, hr, rBack: back, showL: 1 - raised, showA: raised, showR: smooth(0.2, 0.7, m), swing: [Math.cos(turned), Math.sin(turned)], rLord: lord, light, eyes, lamp: [lamp.x, lamp.y], lampOn: lamp.on * light });
    fill();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // ----- the rig: first where everything would hang at rest, then how far off that it is -----
    const onHim = ([x, y]: Point, o: Point = [0, 0]): Point => [
      lord[0] + (x / 2000 - 0.5) * lord[2] + o[0],
      lord[1] + (y / 1125 - 0.5) * lord[3] + o[1],
    ];
    const onLeft = (i: number, q: Point, rest = false) => onHim(bent(LEFT[i], q, rest ? REST : bendL[i * 2], rest ? 0 : bendL[i * 2 + 1]), hl);
    const onRight = (i: number, q: Point, rest = false) => onHim(bent(RIGHT[i], q, rest ? REST : bendR[i * 2], rest ? 0 : bendR[i * 2 + 1]), hr);
    const onHook = (i: number, q: Point, rest = false) => onHim(swung(bent(HOOKS[i], q, rest ? REST : bendH[i * 2], rest ? 0 : bendH[i * 2 + 1]), turned));
    const fingertip = (id: string, rest = false): Point => {
      const i = Number(id[1]);
      if (id[0] === 'R') return onRight(i, RIGHT[i].c, rest);
      if (raised <= 0) return onLeft(i, LEFT[i].c, rest);
      const b = onHook(i, HOOKS[i].c, rest);
      if (raised >= 1) return b;
      const a = onLeft(i, LEFT[i].c, rest);
      return [mix(a[0], b[0], raised), mix(a[1], b[1], raised)];
    };

    const placed = {} as Record<TitleWord, Placed>;
    WORD_NAMES.forEach((word, i) => {
      // drawn up on its threads out of the dark: it slows as it comes, and never goes past the length of them
      const { cols, rows: high } = WORDS[word];
      const at = layout.words[word];
      const s = at.s / CELL;
      const since = t - 1.9 - i * 0.22;
      const e = Math.max(0, since) * 3.1;
      const below = since < 0 ? 1 : Math.exp(-e) * (1 + e);
      const x = at.x + near[0];
      const y = at.y + near[1] + below * 400 + breath * 0.5;
      const half = (high * ROW_H * s) / 2;
      const pose = (o: Body | null) => {
        const c = Math.cos(o?.r ?? 0);
        const d = Math.sin(o?.r ?? 0);
        const X = x + (o?.x ?? 0);
        const Y = y + (o?.y ?? 0);
        return (qx: number, qy: number): Point => {
          const u = (qx - PAD - (cols * CELL) / 2) * s;
          const v = (qy - PAD) * s - half;
          return [X + u * c - v * d, Y + u * d + v * c];
        };
      };
      placed[word] = { s, x, y, since, rest: pose(null), at: pose(bodies[word]) };
    });
    // A word moves within the frame, so its knots are asked for afresh
    const onWord = (word: TitleWord, x: number, y: number): Point => {
      const { cols, rows: high } = WORDS[word];
      const { s, x: X, y: Y } = placed[word];
      const o = bodies[word];
      const c = Math.cos(o.r);
      const d = Math.sin(o.r);
      const u = (x - PAD - (cols * CELL) / 2) * s;
      const v = (y - PAD) * s - (high * ROW_H * s) / 2;
      return [X + o.x + u * c - v * d, Y + o.y + u * d + v * c];
    };
    const tiedAt = (id: string, rest = false): Point => {
      const { word, at } = ties[id];
      return rest ? placed[word].rest(at[0], at[1]) : onWord(word, at[0], at[1]);
    };
    const endOf = (id: string, rest = false) => (isTie(id) ? tiedAt(id, rest) : fingertip(id, rest));
    const isSevered = (r: LogoRope) => cutting && !isTie(r.top) && cut >= CUTS[r.i % 6];

    for (const r of ropes) {
      r.goal = t < 1.05 ? 0 : r.when === 'always' ? 1 : r.when === 'title' ? Number(m < 0.18) : Number(m >= 0.68);
      const a = endOf(r.top, true);
      const b = endOf(r.bot, true);
      r.full = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (r.goal && !r.wasTied) r.from = r.live ? [r.p[r.n * 4 - 4], r.p[r.n * 4 - 3]] : endOf(r.top);
      r.wasTied = Boolean(r.goal);
      const rate = dt / (t < 3 ? 0.85 : r.goal ? 0.3 : 0.26);
      r.k = settleNow ? r.goal : clamp(r.k + (r.goal ? rate : -rate));
      if (isSevered(r) && !r.cut) {
        r.cut = 5 + (r.i % 4);
        r.hit = 0;
        for (let i = 1; i < r.n; i++) {
          const w = i <= r.cut ? i / r.cut : -(r.n - 1 - i) / (r.n - r.cut);
          r.p[i * 4 + 3] += w * 5.5;
          r.p[i * 4 + 2] += Math.sin(r.i * 7 + i) * 1.4;
        }
      }
      r.hit *= Math.exp(-dt * 3.6);
    }

    // small, even steps, however long the frame was
    if (settleNow) for (const word of WORD_NAMES) bodies[word] = atRest();
    spare = settleNow ? 0 : spare + dt;
    const steps = Math.min(8, Math.round(spare / STEP));
    spare = Math.max(0, spare - steps * STEP);
    if (spare > 0.1) spare = 0;
    const run = (r: Rope, a: Point, b: Point | null, len: number, hold: ((p: Float64Array) => void) | null = null, weight = 1) => {
      if (!r.live || settleNow) snapRope(r, a, b || [a[0], a[1] + len]);
      const between = (from: Point | null, to: Point, f: number): Point => (from ? [mix(from[0], to[0], f), mix(from[1], to[1], f)] : to);
      for (let i = 1; i <= steps; i++) stepRope(r, between(r.a, a, i / steps), b && between(r.b, b, i / steps), len, STEP, { hold, weight });
      r.a = a;
      r.b = b;
    };

    for (let k = 0; k < steps; k++) {
      for (const word of WORD_NAMES) {
        const b = bodies[word];
        const { s, x, y, since } = placed[word];
        const hung = ropes.filter((r) => ties[r.bot].word === word && r.k > 0);
        const sum = hung.reduce((total, r) => total + r.k, 0);
        if (!sum || since < 0) continue;
        const inertia = (WORDS[word].cols * CELL * s) ** 2 / 9;
        let fx = 0;
        let fy = WEIGHT;
        let turn = 0;
        let held = 0;
        // at rest the threads share the weight; what is left over turns and drops the word as they part
        let lopsided = 0;
        for (const r of hung) {
          const part = r.k / sum;
          lopsided += part * (tiedAt(r.bot, true)[0] - x);
          if (isSevered(r)) continue;
          held += part;
          const carries = part * WEIGHT;
          const A = endOf(r.top);
          const B = tiedAt(r.bot);
          const d = Math.hypot(A[0] - B[0], A[1] - B[1]) || 1;
          const f = STIFFNESS * part * (word === 'amp' ? 1.6 : 1) * (d - r.full);
          if (f <= -carries) continue; // slack: it bears nothing
          const X = ((A[0] - B[0]) / d) * f;
          const Y = ((A[1] - B[1]) / d) * f - carries;
          fx += X;
          fy += Y;
          turn += (B[0] - x - b.x) * Y - (B[1] - y - b.y) * X;
        }
        turn += lopsided * WEIGHT * (cutting ? held : 1);
        const damp = held > 0.5 ? DAMPING : 0.3;
        b.vx += (fx - 40 * b.x * held - damp * b.vx) * STEP;
        b.vy += (fy - damp * b.vy) * STEP;
        b.vr += (turn / inertia - 30 * b.r * held - damp * b.vr) * STEP;
        b.x += b.vx * STEP;
        b.y += b.vy * STEP;
        b.r += b.vr * STEP;
        if (!cutting) {
          if (b.y < -3) {
            b.y = -3;
            b.vy = 0;
          }
          b.r = clamp(b.r, -0.03, 0.03);
        }
      }
    }

    const wd = Math.max(1.9, 1.5 / stageScale) * mix(1.22, 1, m);
    for (const r of ropes) {
      r.A = endOf(r.top);
      r.B = tiedAt(r.bot);
      const gap = Math.hypot(r.A[0] - r.B[0], r.A[1] - r.B[1]);
      const b = bodies[ties[r.bot].word];
      const give = Math.min(0.008, Math.hypot(b.vx, b.vy, b.vr * 200) * 0.00012);
      const len = mix(r.stub, Math.min(r.full, gap * (1.0008 + give)), r.k);
      if (r.k <= 0 && (!r.stub || (m < 0.1 && t < 1.05))) {
        r.live = false;
        r.a = r.b = null;
        continue;
      }
      const e = ease(r.k);
      const to: Point | null = !r.goal ? null : r.k >= 1 ? r.B : [mix(r.from[0], r.B[0], e), mix(r.from[1], r.B[1], e)];
      if (!r.live && r.goal) {
        snapRope(r, r.A, r.A);
        r.a = r.b = r.A;
      }
      run(r, r.A, to, len, null, r.k >= 1 && !r.cut ? 0.22 : 1);
    }

    const handLight = { L: (1 - raised) * light, R: light };
    const threadsLeft = cutting ? 1 - smooth(0.9, 1.5, cut) : 1;
    const logoLeft = cutting ? 1 - smooth(1, 1.5, cut) : 1;
    for (const r of drapes) {
      const [hand, i, x, y, j, x2, y2] = r.d;
      const on = hand === 'L' ? onLeft : onRight;
      if (handLight[hand] <= 0) {
        r.live = false;
        r.a = r.b = null;
        continue;
      }
      const a0 = on(i, [x, y], true);
      const b0 = on(j, [x2, y2], true);
      run(r, on(i, [x, y]), on(j, [x2, y2]), Math.hypot(a0[0] - b0[0], a0[1] - b0[1]) * 1.09);
    }

    // the plumb line the menu hangs on, let down from the &
    const foot = tiedAt('foot');
    const letDown = rows ? smooth(0.55, 1, m) : 0;
    const rowY = (i: number) => MENU.y + menuRow(rows) * (i + 0.5);
    const drop = rowY(rows - 1) + 22 - tiedAt('foot', true)[1];
    const picked = phase === 'menu' ? pick : -1;
    for (let i = 0; i < pull.length; i++) pull[i] *= Math.exp(-dt * 5);
    if (letDown > 0) {
      const j = clamp(Math.round(((rowY(picked) - foot[1]) / drop) * (plumb.n - 1)), 2, plumb.n - 1);
      const hold = (q: Float64Array) => {
        q[j * 4] += (foot[0] + 6 + pull[picked] * 0.5 - q[j * 4]) * 0.12;
      };
      run(plumb, foot, null, Math.max(4, drop * letDown), picked < 0 ? null : hold);
    } else {
      plumb.live = false;
      plumb.a = plumb.b = null;
    }
    settleNow = false;

    let flame = 1e9;
    for (let i = 0; i < 6; i++) {
      const wx = front[0] + (WICKS[i * 2] - 0.5) * front[2];
      const wy = front[1] + (WICKS[i * 2 + 1] - 0.5) * front[3];
      flame = Math.min(flame, Math.hypot(lamp.x - wx, lamp.y - wy));
    }
    needle.setWarm(flame < 120 && light > 0.5);
    needle.frame(dt);

    // ----- the logo -----
    p = use(programs.word, T.scene);
    gl.bindBuffer(gl.ARRAY_BUFFER, scratch);
    for (const word of WORD_NAMES) {
      const { cols, rows: high } = WORDS[word];
      const corners = [[0, 0], [1, 0], [0, 1], [1, 1]].flatMap(([a, b]) => [...onWord(word, a * (cols * CELL + 2 * PAD), b * (high * ROW_H + 2 * PAD)), a, b]);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      bind(p, { map: tex[word], bone_s: tex.bone_surface, gold_s: tex.gold_surface });
      p.set({
        grain: GRAIN[word],
        light: mix(0.3, 1, light) * (1 - 0.5 * smooth(0.2, 1, cut)),
        show: smooth(0, 0.7, placed[word].since) * logoLeft,
        // a gleam as it arrives, and now and then after
        sweep: mix(-900, 900, smooth(3.6, 5.6, t)) + (t > 9 ? ((clock * 190) % 2600) - 1700 : 0),
        lamp: [lamp.x, lamp.y],
        lampOn: lamp.on,
      });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // ----- the threads, over the letters: shadows first, then each coil, the rope into it, and its knot -----
    const shown = ropes.filter((r) => r.live && (r.k > 0 || r.stub));
    const lines = shown.map((r) => (r.cut ? [ropeLine(r, clock, 0, r.cut), ropeLine(r, clock, r.cut + 1)] : [ropeLine(r, clock)]));
    const wound: Record<string, number> = {};
    const grip = (id: string, k: number) => {
      wound[id] = Math.max(wound[id] || 0, k);
    };
    for (const r of shown) {
      if (isTie(r.top)) grip(r.top, smooth(0, 0.5, r.k));
      grip(r.bot, isTie(r.top) || t < 3 ? smooth(0.6, 1, r.k) : r.k);
    }
    if (m > 0.55) grip('foot', smooth(0.55, 0.7, m));
    // a coil that both ropes of a word use stays put while one takes over from the other
    if (t > 3) for (const r of ropes) if (isTie(r.top) || r.when === 'title') grip(r.bot, 1);

    shown.forEach((r, i) => lines[i].forEach((line) => strip(line, wd * 1.8, DARK, 0.34 * threadsLeft, 2.2, 4)));
    const tight = clamp((t - 0.7) / 0.5);
    for (const id of fingerIds) {
      const i = Number(id[1]);
      const ring = (m_: Outline, f: Finger, to: (x: number, y: number) => Point, alpha: number) =>
        coil({ m: m_, c: f.c, ax: f.ax, to, per: 1 / px, wd: wd * 0.95, turns: 3, on: tight, alpha: alpha * threadsLeft, seed: i + 30, trim: 2.5, lit: 0.3 });
      if (id[0] === 'R') {
        ring(outline.hands, RIGHT[i], (x, y) => onRight(i, [x, y]), 1);
      } else {
        ring(outline.hands, LEFT[i], (x, y) => onLeft(i, [x, y]), 1 - raised);
        ring(outline.hooks, HOOKS[i], (x, y) => onHook(i, [x, y]), raised);
      }
    }
    for (const r of drapes) if (r.live) strip(ropeLine(r, clock), wd * 0.62, 0.02, handLight[r.d[0]] * threadsLeft);
    for (const id in wound) {
      const { word, c, ax, id: seed } = ties[id];
      const turns = id === 'and' || id === 'foot' ? 3 : 4;
      coil({ m: outline[word], c, ax, to: (x, y) => onWord(word, x, y), per: 1 / placed[word].s, wd, turns, on: wound[id], alpha: logoLeft, seed });
    }
    shown.forEach((r, i) => {
      const lit = 0.4 + 0.1 * Math.sin(clock + r.i) + r.hit * 0.05;
      lines[i].forEach((line, j) => strip(line, wd, lit, j ? logoLeft : threadsLeft));
    });
    shown.forEach((r) => {
      if (!isTie(r.top)) knot(r.A, wd * 0.8, Math.atan2(r.B[1] - r.A[1], r.B[0] - r.A[0]) - Math.PI / 2, tight * threadsLeft, clock, r.i);
    });
    for (const id in wound) {
      const { word, ax, id: seed } = ties[id];
      const inUse = id === 'foot' || t > 3 || ropes.some((r) => (r.bot === id || r.top === id) && r.k > 0.5);
      knot(tiedAt(id), wd * 0.82, bodies[word].r + (ax[1] ? Math.PI / 2 : 0), smooth(0.7, 1, inUse ? wound[id] : 0) * logoLeft, clock, seed, ax[1] ? 2.7 : 0);
    }
    flushThreads(T.scene);

    // ----- the heap of skulls under the lens -----
    p = use(programs.front, T.scene);
    bind(p, { front: tex.front });
    gl.uniform2fv(p.at('wick'), WICKS);
    p.set({ rFront: front, dim: 0.72 * m, light, lamp: [lamp.x, lamp.y], lampOn: lamp.on });
    fill();

    // ----- the menu's own thread, with a knot and a branch for every line -----
    if (plumb.live && letDown > 0) {
      const line = ropeLine(plumb, clock);
      strip(line, wd * 1.7, DARK, 0.4 * logoLeft, 2, 3);
      line.forEach((q, i) => {
        q[2] = picked >= 0 && q[1] <= rowY(picked) + 1 ? 0.5 : 0.02;
        q[3] = 1;
        q[4] = i > line.length - 5 ? 0.7 : 1;
      });
      strip(line, wd * 0.95, 0.3, logoLeft);
      const show = smooth(0.75, 1, m) * logoLeft;
      for (let i = 0; i < rows; i++) {
        const y = rowY(i);
        const from = line.find((q) => q[1] >= y - 3);
        if (!from) continue;
        const on = i === picked;
        const x = MENU.x + (on ? 8 : -4);
        const ring = pull[i] * Math.cos(clock * 47) * 0.5;
        const branch: StripPoint[] = [];
        for (let k = 0; k <= 10; k++) {
          const s = k / 10;
          branch.push([mix(from[0], x, s), mix(from[1], y + 1, s) + Math.sin(Math.PI * s) * ((on ? 0.6 : 4.5) + ring)]);
        }
        strip(branch, wd * (on ? 1.05 : 0.7), on ? 0.75 : -0.14, show);
        knot([from[0], from[1]], wd * (on ? 0.85 : 0.66), 0, show, clock, i + 50);
        knot([x, y + 1], wd * 0.55, 1.5, show * (on ? 1 : 0.7), clock, i + 60);
      }
      flushThreads(T.scene);
    }

    gl.blendFunc(gl.ONE, gl.ONE);
    p = use(programs.mote, T.scene);
    p.set({ light });
    gl.bindBuffer(gl.ARRAY_BUFFER, motes);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.POINTS, 0, 90);
    gl.disable(gl.BLEND);

    // ----- glow, and the film it is all shot on -----
    const blur = (from: Target, to: Target, dx: number, dy: number, only = 0) => {
      const q = use(programs.blur, to);
      bind(q, { src: from.t });
      q.set({ dir: [dx / to.w, dy / to.h], cut: only });
      fill();
    };
    blur(T.scene, T.a1, 1, 0, 0.52);
    blur(T.a1, T.a2, 0, 1);
    blur(T.a2, T.b1, 1.3, 0);
    blur(T.b1, T.b2, 0, 1.3);
    p = use(programs.finish, null);
    bind(p, { src: T.scene.t, glowA: T.a2.t, glowB: T.b2.t });
    p.set({ fade: 1 });
    fill();
  };

  // ---------- the clock ----------
  const upright = window.matchMedia('(orientation: portrait)');
  let request = 0;
  let before = 0;
  let ready = false;
  let done = false;
  let frames = 0;
  /** Pictures drawn, and milliseconds gone, since the speed was last judged; the first look is a grace period */
  let drawn = 0;
  let spent = -1500;
  let badSpells = 0;
  let isLong = false;
  const giveUp = () => {
    if (done) return;
    options.onGiveUp();
  };
  const frame = (now: number) => {
    if (done) return;
    request = requestAnimationFrame(frame);
    const dt = before ? Math.min(0.05, (now - before) / 1000) : 0;
    const real = before ? now - before : 0;
    before = now;
    // Nobody sees it behind the compendium, or behind "rotate your device"
    if (document.hidden || upright.matches || canvas.closest('[data-archive-open="true"]')) {
      needle.rest();
      return;
    }
    if (frames % 20 === 0) resize();
    draw(dt);
    if (!ready) {
      ready = true;
      options.onReady();
      return;
    }
    frames++;
    // Too heavy for this machine? Draw fewer pixels, never fewer frames; if that is not enough, make way for the stills.
    // Judged by the clock, not by the frame, or the slowest machine would wait longest for it.
    // One long gap is a page that was asleep; one after another is a machine that cannot keep up.
    const wasLong = isLong;
    isLong = real > 1000;
    if (isLong && !wasLong) return;
    spent += Math.min(real, 1000);
    if (spent <= 0) return;
    drawn++;
    if (spent < 1000) return;
    const rate = (1000 * drawn) / spent;
    drawn = spent = 0;
    if (rate >= 42) {
      badSpells = 0;
    } else if (quality > 0.55) {
      quality = rate < 30 ? 0.5 : quality * 0.8;
      resize();
    } else if (rate < 15 || (rate < 26 && ++badSpells >= 2)) {
      giveUp();
    }
  };

  // ---------- the player ----------
  const onPointerMove = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    lamp.x = (e.clientX - box.left) / stageScale - viewHalf;
    lamp.y = (e.clientY - box.top) / stageScale - HALF_H;
    lamp.seen = e.pointerType !== 'touch';
  };
  const onPointerLeave = () => {
    lamp.seen = false;
  };
  const onLost = (e: Event) => {
    e.preventDefault();
    giveUp();
  };
  root.addEventListener('pointermove', onPointerMove);
  root.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('webglcontextlost', onLost);

  const destroy = () => {
    if (done) return;
    done = true;
    cancelAnimationFrame(request);
    root.removeEventListener('pointermove', onPointerMove);
    root.removeEventListener('pointerleave', onPointerLeave);
    canvas.removeEventListener('webglcontextlost', onLost);
    needle.destroy();
    free();
  };
  signal.removeEventListener('abort', free);
  signal.addEventListener('abort', destroy, { once: true });

  resize();
  request = requestAnimationFrame(frame);

  return {
    setPhase(next) {
      if (next === phase) return;
      if (phase === 'arrival') {
        if (!risen) {
          // hurried along: everything is where it would have come to rest
          risen = true;
          born = clock - RISEN - 0.1;
          settleNow = true;
        }
      }
      turnedFrom = cameraNow();
      turnedAt = clock;
      if (next === 'menu') {
        bodies.thread.vr += 0.03;
        bodies.bones.vr -= 0.03;
        bodies.amp.vr += 0.08;
      }
      phase = next;
    },
    setRows(next) {
      rows = next;
    },
    setPick(row, quiet = false) {
      if (row === pick) return;
      pick = row;
      if (row < 0 || quiet) return;
      pull[row] = 2;
      if (ropes[row]) ropes[row].hit = 1.1;
      bodies.thread.vr += (row - 2) * 0.008;
      bodies.amp.vr += 0.04;
    },
    setGold(next) {
      wantGold = next ? 1 : 0;
      needle.setGold(next);
    },
    tug(row, strength) {
      pull[row] = strength;
    },
    cutThreads() {
      if (cutAt < 0) cutAt = clock;
    },
    destroy,
  };
}
