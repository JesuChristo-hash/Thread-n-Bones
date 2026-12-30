/**
 * Act I's cutscene: the walk up to the gate, the red threads that drag it open, and what shuts behind you.
 *
 * The threads are the main menu's own (`title/titleRig`): ropes that hang and pull, coils that follow the outline of
 * the bar they are wound round, knots, and the same shader. Everything else is worked out from the time alone; the
 * ropes are stepped forward from it, so a still of any moment is the moment itself (`show`).
 */
import { coil, DARK, knot, makeRope, mesh, reach, ropeLine, snapRope, stepRope, strip, type Outline, type Point, type Rope } from '../title/titleRig';
import { ACT_ONE_SHADERS } from './actOneShaders';
import { DOORS_OPEN, LAMP_OUT, LET_GO, LOCK, SLAM, SNAPS, STEPS_IN, STEPS_THROUGH, STRAIN, SWING, THREADS_COME, TITLE_BURNS, TOTAL } from './actOneTimes';

export interface ActOneArt {
  sky: string;
  ground: string;
  gate: string;
  /** The two doors as they hang, 700 wide: the left one has the lock */
  left: string;
  right: string;
}
export interface ActOneOptions {
  canvas: HTMLCanvasElement;
  art: ActOneArt;
  title: string;
  /** Half the width of the picture in stage pixels: more than 640 on a wide screen */
  halfWidth?: number;
}
export interface ActOneScene {
  /** Draws the moment `t` seconds in */
  show: (t: number) => void;
  /** The window has another shape now */
  setHalfWidth: (half: number) => void;
  destroy: () => void;
}

const HALF_H = 360;
/** Stage pixels to a unit of the pictures (1600x900) when they fill the stage */
const K = 0.8;
const STEP = 1 / 120;
const VIEW = 1600;
/** The height the eye is at, in the gate picture */
const EYE = 620;
/** The opening of the gate, and how wide and high one door is */
const HINGES = [557, 1043];
const DOOR_W = 243;
const DOOR_FOOT = 884;
/** The doors' own pictures, in parts of 700 across: the frame's two edges, its foot, and the lock */
const FRAME = [57, 643];
const FRAME_FOOT = 1197;
const PER = DOOR_W / (FRAME[1] - FRAME[0]);
const LOCK_AT: Point = [598, 680];
const WIDE_OPEN = 1.38;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const smooth = (a: number, b: number, t: number) => {
  const x = part(t, a, b);
  return x * x * (3 - 2 * x);
};
const chance = (i: number) => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------- where everything is at a moment ----------

/** One footstep: the body is carried over the foot, then settles on it */
const stride = (t: number, at: number, len: number) => smooth(at - len * 0.62, at + len * 0.5, t);
const landing = (t: number, at: number) => (t < at ? 0 : Math.exp(-(t - at) * 9) * Math.sin(Math.min(1, (t - at) * 14) * Math.PI * 0.5));

interface Pose {
  t: number;
  /** How far the eye is from the gate */
  dist: number;
  eyeY: number;
  sway: number;
  foot: number;
  hill: number;
  near: number;
  angles: [number, number];
  gust: number;
}

function doorAngle(t: number, side: number) {
  let a = 0;
  // every thread that comes tight knocks the door in its lock
  SNAPS.forEach((s, i) => {
    if (i % 2 === side && t > s) a += 0.012 * Math.exp(-(t - s) * 16) * Math.abs(Math.sin((t - s) * 60));
  });
  const strain = part(t, STRAIN, LOCK);
  if (strain > 0 && t < LOCK) a += 0.004 * strain + 0.0035 * strain * Math.sin(t * 97 + side * 2) * Math.sin(t * 41);
  if (t >= LOCK) {
    // the lock goes: a jolt, a stop, and a shiver
    const j = t - LOCK;
    a += 0.11 * (1 - Math.exp(-j * 34)) + 0.018 * Math.exp(-j * 12) * Math.sin(j * 70);
  }
  const from = SWING + side * 0.11;
  if (t > from) {
    const x = part(t, from, DOORS_OPEN[side]);
    // rust lets go of it bit by bit, then its own weight carries it to the wall
    const stick = 0.012 * Math.sin(x * 23 + side) * (1 - x) * x * 4;
    a += (WIDE_OPEN - 0.11) * Math.pow(x, 1.75) + stick;
    const s = t - DOORS_OPEN[side];
    if (s > 0) a -= 0.075 * Math.exp(-s * 5.2) * Math.abs(Math.sin(s * 9.5));
  }
  return a;
}

function poseAt(t: number): Pose {
  let near = 0;
  for (const s of STEPS_IN) near += stride(t, s, 0.55) / STEPS_IN.length;
  let on = 0;
  for (const s of STEPS_THROUGH) on += stride(t, s, 0.5) / STEPS_THROUGH.length;
  let dip = 0;
  let sway = 0;
  [...STEPS_IN, ...STEPS_THROUGH].forEach((s, i) => {
    const l = landing(t, s);
    dip += l * 5.5;
    sway += l * (i % 2 ? 2.6 : -2.6);
  });
  let jolt = 0;
  for (const [s, k] of [[LOCK, 5], [DOORS_OPEN[0], 6], [DOORS_OPEN[1], 4], [SLAM - 0.02, 26]]) {
    if (t > s) jolt += k * Math.exp(-(t - s) * 13) * Math.sin((t - s) * 62);
  }
  const breath = Math.sin(t * 1.25) * 1.3;
  const gust = 0.5 + 0.5 * Math.sin(t * 0.8 + 1.1) * Math.sin(t * 0.37 + 0.4) + 1.6 * Math.exp(-Math.pow((t - 5.25) * 1.7, 2));
  return {
    t,
    dist: mix(mix(VIEW, 1105, near), -170, on),
    eyeY: mix(mix(136, 84, near), 96, on) + dip + jolt + breath,
    sway: sway + jolt * 0.3,
    foot: mix(mix(-178, -150, near), -92, on) + dip * 0.45 + jolt * 0.6 + breath * 0.5,
    hill: mix(mix(1.1, 1.2, near), 1.36, on) + 0.012 * part(t, STEPS_THROUGH[4], SLAM),
    near: mix(0.05 * near, 0.27, on),
    angles: [doorAngle(t, 0), doorAngle(t, 1)],
    gust,
  };
}

/** A place in the gate's room (its picture's units, and how far behind it) on the stage; `w` is nearness */
const inRoom = (p: Pose, x: number, y: number, z = 0): [number, number, number] => {
  const d = Math.max(1e-3, p.dist + z);
  const f = VIEW / d;
  return [(x - 800) * K * f + p.sway * f * 0.6, p.eyeY + (y - EYE) * K * f, f];
};
/** A place in the hill's picture on the stage */
const onHill = (p: Pose, u: number, v: number): Point => {
  const g = smooth(230, 900, v);
  const s = p.hill * (1 + p.near * g) * K;
  return [(u - 803) * s, p.foot + (v - 250) * s];
};

// ---------- the scene ----------

class Program {
  readonly p: WebGLProgram;
  private readonly known: Record<string, WebGLUniformLocation | null> = {};
  constructor(private readonly gl: WebGL2RenderingContext, vertex: string, fragment: string) {
    this.p = gl.createProgram()!;
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as Array<[number, string]>) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'cutscene shader');
      gl.attachShader(this.p, shader);
    }
    for (const name of ['a', 'pos']) gl.bindAttribLocation(this.p, 0, name);
    gl.bindAttribLocation(this.p, 1, 'inf');
    gl.linkProgram(this.p);
    if (!gl.getProgramParameter(this.p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(this.p) || 'cutscene shader');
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

const loadImage = async (url: string) => {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
};

const outlineOf = (image: HTMLImageElement, w: number, fillRows?: [number, number]): Outline => {
  const h = Math.round((image.height * w) / image.width);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.drawImage(image, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data;
  const a = new Uint8Array(w * h);
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
  if (fillRows) {
    // light patches in the bark are bark all the same
    for (let y = 0; y < h; y++) {
      let lo = -1;
      let hi = -1;
      for (let i = fillRows[0]; i < fillRows[1]; i++) if (a[y * w + i] > 127) { if (lo < 0) lo = i; hi = i; }
      if (lo >= 0) a.fill(255, y * w + lo, y * w + hi + 1);
    }
  }
  return { w, h, a };
};

/** The name cut into the beam: a mask the stone shader carves with */
const drawTitle = (text: string) => {
  const c = document.createElement('canvas');
  c.width = 1400;
  c.height = 232;
  const x = c.getContext('2d')!;
  x.fillStyle = '#000';
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  x.textBaseline = 'alphabetic';
  let size = 128;
  const font = () => { x.font = `${size}px Cinzel, serif`; }; // the game's own letters, under the name index.css gives them
  font();
  size *= Math.min(1, 1180 / x.measureText(text).width);
  font();
  const m = x.measureText(text);
  x.fillText(text, c.width / 2, 120 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  return c;
};

interface Tie {
  /** The middle of the bar, in the door picture's own pixels, and the way it runs */
  c: Point;
  ax: Point;
}
interface Strand {
  side: 0 | 1;
  tie: Tie;
  rope: Rope;
  come: number;
  snap: number;
  /** Where on the trunk it is wound */
  root: Point;
}

/**
 * Where the threads are tied, door by door, on a picture 700 wide: a bar near the top, the curl, the foot of the frame.
 * The tie finds the middle of the iron by itself.
 */
const TIES: Point[][] = [
  [[447, 330], [429, 690], [535, 985]],
  [[255, 350], [273, 668], [165, 1020]],
];
const tieOn = (m: Outline, [px, py]: Point): Tie => {
  const q = m.w / 700;
  const x = Math.round(px * q);
  const y = Math.round(py * q);
  return { c: [x + (reach(m, x, y, 1, 0) - reach(m, x, y, -1, 0)) / 2, y], ax: [0, 1] };
};

export async function createActOne({ canvas, art, title, halfWidth: startHalf = 640 }: ActOneOptions): Promise<ActOneScene> {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no WebGL 2');
  let halfWidth = startHalf;
  // A graphics card drawn in software would only crawl
  const card = gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(card))) {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    throw new Error('no graphics card');
  }
  const S = ACT_ONE_SHADERS;
  const programs = {
    hill: new Program(gl, S.full, S.hill),
    plate: new Program(gl, S.plate.v, S.plate.f),
    thread: new Program(gl, S.thread.v, S.thread.f),
    mist: new Program(gl, S.full, S.mist),
    mote: new Program(gl, S.mote.v, S.mote.f),
    ink: new Program(gl, S.ink.v, S.ink.f),
    finish: new Program(gl, S.full, S.finish),
  };
  const [sky, ground, gate, left, right] = await Promise.all([art.sky, art.ground, art.gate, art.left, art.right].map(loadImage));
  const leaves = [left, right];

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const sharper = gl.getExtension('EXT_texture_filter_anisotropic');
  const texture = (image: TexImageSource) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    if (sharper) gl.texParameteri(gl.TEXTURE_2D, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  };
  const tex = { sky: texture(sky), ground: texture(ground), gate: texture(gate), title: texture(drawTitle(title)) };

  const iron = leaves.map(texture);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const scratch = gl.createBuffer();

  // ---------- the threads and what they are tied to ----------
  const doors = leaves.map((leaf) => outlineOf(leaf, leaf.width));
  const trunk = outlineOf(ground, 1600, [765, 835]);
  const strands: Strand[] = SNAPS.map((snap, i) => {
    const row = i >> 1;
    return {
      side: (i % 2) as 0 | 1,
      tie: tieOn(doors[i % 2], TIES[i % 2][row]),
      rope: makeRope(17),
      come: THREADS_COME + [0, 0.1, 0.24, 0.3, 0.42, 0.5][i],
      snap,
      root: [i % 2 ? 817 : 782, 199 + row * 9],
    };
  });

  /** A pixel of a door's picture: how far from its hinge, and how high in the gate */
  const placeOn = (side: number, x: number, y: number): Point => {
    const s = 700 / leaves[side].width;
    return [(side ? FRAME[1] - x * s : x * s - FRAME[0]) * PER, DOOR_FOOT - (FRAME_FOOT - y * s) * PER];
  };
  /** ...and on the stage */
  const onDoor = (p: Pose, side: number, x: number, y: number, back = 0): [number, number, number] => {
    const [q, Y] = placeOn(side, x, y);
    const a = p.angles[side];
    const way = side ? -1 : 1;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return inRoom(p, HINGES[side] + way * (q * c - back * s), Y, q * s + back * c);
  };
  /** The same, brought back to the edge of sight when it lies behind the eye */
  const tiedAt = (p: Pose, s: Strand): [number, number, number] => {
    const [x, y] = s.tie.c;
    const [q, Y] = placeOn(s.side, x, y);
    const a = p.angles[s.side];
    const z = q * Math.sin(a);
    if (p.dist + z > 150) return onDoor(p, s.side, x, y);
    const X = HINGES[s.side] + (s.side ? -1 : 1) * q * Math.cos(a);
    // along the straight thread, from the tree far off to the tie behind us
    const far = 2600;
    const k = (far - 150) / (far - (p.dist + z));
    const root = onHill(p, ...s.root);
    const f = VIEW / 150;
    const fx = (root[0] * far) / VIEW / K + 800;
    const fy = ((root[1] - p.eyeY) * far) / VIEW / K + EYE;
    return [(mix(fx, X, k) - 800) * K * f, p.eyeY + (mix(fy, Y, k) - EYE) * K * f, f];
  };

  let clock = 0;
  const comes = (s: Strand, t: number) => smooth(s.come, s.come + 0.95, t);
  /** The path a thread takes down the stair to its bar: it feels its way, and is sure at the end */
  const tip = (p: Pose, s: Strand, i: number): Point => {
    const to = tiedAt(p, s);
    const k = comes(s, p.t);
    if (k >= 1) return [to[0], to[1]];
    const from = onHill(p, ...s.root);
    const e = k * k * (3 - 2 * k);
    const wander = Math.sin(k * Math.PI) * (18 + 7 * Math.sin(p.t * 4.2 + i * 1.9));
    return [mix(from[0], to[0], e) + (i % 2 ? -1 : 1) * wander, mix(from[1], to[1], Math.pow(e, 0.8)) + Math.sin(k * Math.PI) * 26];
  };
  const stepRopes = (t: number) => {
    const p = poseAt(t);
    strands.forEach((s, i) => {
      const r = s.rope;
      if (t < s.come) return;
      const a = onHill(p, ...s.root);
      const free = t >= LET_GO + i * 0.022;
      const b = free ? null : tip(p, s, i);
      if (!r.live) snapRope(r, a, a);
      const gap = b ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 0;
      if (b) {
        const pulled = smooth(s.snap - 0.05, s.snap + 0.03, t);
        const len = gap * mix(1.045 + 0.02 * chance(i), 1.0006, pulled) + mix(4, 0, pulled);
        if (t - STEP < s.snap && t >= s.snap) r.hit = 7.5 - (i >> 1);
        if (t - STEP < LOCK && t >= LOCK) r.hit += 6;
        for (const at of DOORS_OPEN) if (t - STEP < at && t >= at) r.hit += 3;
        if (t > STRAIN && t < LOCK) r.hit = Math.max(r.hit, 0.9);
        r.hit *= Math.exp(-STEP * 4.4);
        // a thread under that much weight is a straight line, however fast its end is carried off
        const hold = pulled > 0 ? (q: Float64Array) => {
          for (let j = 1; j < r.n - 1; j++) {
            const e = j / (r.n - 1);
            q[j * 4] += (mix(a[0], b[0], e) - q[j * 4]) * 0.2 * pulled;
            q[j * 4 + 1] += (mix(a[1], b[1], e) - q[j * 4 + 1]) * 0.2 * pulled;
          }
        } : null;
        stepRope(r, a, b, len, STEP, { hold, weight: mix(0.8, 0.2, pulled), drag: 3.6 });
        r.a = a;
        r.b = b;
      } else {
        // nothing at the other end: it is drawn home, and the slack in it falls
        r.hit = 0;
        const since = t - LET_GO - i * 0.022;
        const k = part(since, 0.1, 0.66);
        // all that pull has to go somewhere: it springs back at the tree, the loose end hardest
        if (since < STEP) {
          // what lay behind us is gone already: only the part in sight is worth following
          const end = (r.n - 1) * 4;
          const seen = Math.min(1, (halfWidth + 110) / (Math.abs(r.p[end]) || 1), 440 / (Math.abs(r.p[end + 1]) || 1));
          for (let j = r.n - 1; j > 0; j--) {
            const e = j / (r.n - 1);
            r.p[j * 4] = mix(a[0], r.p[end] * (j === r.n - 1 ? seen : 1), j === r.n - 1 ? 1 : e);
            r.p[j * 4 + 1] = mix(a[1], r.p[end + 1] * (j === r.n - 1 ? seen : 1), j === r.n - 1 ? 1 : e);
            r.p[j * 4 + 2] = r.p[j * 4] + (r.p[j * 4] - a[0]) * 0.013 * e;
            r.p[j * 4 + 3] = r.p[j * 4 + 1] + (r.p[j * 4 + 1] - a[1]) * 0.013 * e + (2.6 + 1.6 * Math.sin(j * 1.3 + i)) * e * (i % 3 ? 1 : -0.4);
          }
        }
        if (since < STEP) r.b = [clamp(r.p[(r.n - 1) * 4], -halfWidth - 110, halfWidth + 110), clamp(r.p[(r.n - 1) * 4 + 1], -440, 440)];
        const whole = r.b ? Math.hypot(r.b[0] - a[0], r.b[1] - a[1]) : 500;
        stepRope(r, a, null, Math.max(16, whole * (1 - k * k * 0.97)), STEP, { weight: 1.5, drag: 1.1 });
      }
    });
  };
  const runTo = (t: number) => {
    if (t < clock) {
      clock = 0;
      for (const s of strands) {
        s.rope.live = false;
        s.rope.hit = 0;
      }
    }
    while (clock + STEP <= t) {
      clock += STEP;
      stepRopes(clock);
    }
  };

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
  const flushThreads = () => {
    if (!mesh.n) return;
    const program = use(programs.thread);
    program.set({ gold: 0 });
    send(mesh.data.slice(0, mesh.n), 2, 4, gl.TRIANGLES);
    mesh.n = 0;
  };

  const drawDoors = (p: Pose) => {
    const program = use(programs.plate);
    program.set({ isGate: 0 });
    // the left one last: its lock lies over the edge of the other
    for (const side of [1, 0]) {
      const leaf = leaves[side];
      bind(program, { map: iron[side], title: tex.title });
      const plate = (back: number, flat: number) => {
        const corners = [[0, 0], [1, 0], [0, 1], [1, 1]].flatMap(([a, b]) => {
          const [x, y, w] = onDoor(p, side, a * leaf.width, b * leaf.height, back);
          // `w` here is what the card divides by: the distance, so iron nearer than the eye is cut away
          return [x, y, p.dist > 0 || w < 50 ? 1 / w : 0.001, a, b];
        });
        program.set({ flat_: flat, shade: mix(1, 0.8, p.angles[side] / WIDE_OPEN) });
        send(new Float32Array(corners), 3, 2, gl.TRIANGLE_STRIP);
      };
      const reachZ = Math.sin(p.angles[side]) * DOOR_W;
      if (p.dist + Math.min(0, reachZ) < 60 && p.dist < 60) continue;
      // iron as thick as a wrist, not a sheet of paper: laid so close that no slice shows
      for (let k = 14; k > 0; k--) plate(k * 0.45, 1);
      plate(0, 0);
    }
  };

  /** The threads pull from inside, so they run behind the iron (`lines`), and only what is wound and tied is before it */
  const drawThreads = (p: Pose, layer: 'lines' | 'ties') => {
    const t = p.t;
    const alive = strands.filter((s) => s.rope.live && t >= s.come);
    const thick = (f: number) => clamp(1.75 * f, 1.1, 6);
    const thin = mix(1.2, 0.8, part(p.dist, 0, 700)) * p.hill;
    if (layer === 'lines') {
    const lines = alive.map((s) => {
      const line = ropeLine(s.rope, t);
      const w = mix(thick(tiedAt(p, s)[2]), thin * 1.7, part(t, LET_GO, LET_GO + 0.45));
      const n = line.length - 1;
      const close = 1 - part(p.dist, 0, 700);
      return line.map((q, i) => [q[0], q[1], 0.36 + 0.24 * close + 0.10 * Math.sin(t * 0.9 + s.come * 9) + s.rope.hit * 0.03, 1, mix(thin, mix(thin, w, comes(s, t)), Math.pow(i / n, mix(1, 0.62, close)))]);
    });
    // shadows first, then the coils, the threads into them, and the knots over all
    for (const line of lines) strip(line, 1.8, DARK, 0.34, 2, 4);
    const px = VIEW / (K * VIEW * 1) / p.hill;
    for (const [y, seed] of [[203, 3], [214, 8]]) {
      coil({ m: trunk, c: [799, y], ax: [0, 1], to: (x, v) => onHill(p, x, v), per: px, wd: 0.72 * p.hill, turns: 4, on: 1, alpha: 1, seed, lit: 0.3 });
    }
    lines.forEach((line) => strip(line, 1, 0.4));
    flushThreads();
    return;
    }
    for (const s of alive) {
      const on = t >= LET_GO ? 0 : smooth(0.72, 1, comes(s, t));
      if (on <= 0 || p.dist < 170) continue;
      const at = onDoor(p, s.side, ...s.tie.c);
      const wd = thick(at[2]);
      coil({ m: doors[s.side], c: s.tie.c, ax: s.tie.ax, to: (x, y) => { const q = onDoor(p, s.side, x, y, -1); return [q[0], q[1]]; }, per: leaves[s.side].width / 700 / (PER * K * at[2]), wd, turns: 4, on, seed: s.root[1] + s.side, lit: 0.36 });
    }
    for (const s of alive) {
      if (t >= LET_GO || p.dist < 170) continue;
      const at = onDoor(p, s.side, ...s.tie.c, -2);
      knot([at[0], at[1]], thick(at[2]) * 0.8, Math.PI / 2, smooth(0.9, 1, comes(s, t)), t, s.root[1] * 0.1 + s.side, 2.5);
    }
    flushThreads();
  };

  // ---------- small things that fly and fall ----------
  const lock: Point = [HINGES[0] + (LOCK_AT[0] - FRAME[0]) * PER, DOOR_FOOT - (FRAME_FOOT - LOCK_AT[1]) * PER];
  const flakes = Array.from({ length: 180 }, (_, i) => {
    const pick = chance(i * 3 + 1);
    const burst = i >= 150;
    const hinge = burst || pick < 0.42;
    const side = chance(i * 7 + 2) < 0.5 ? 0 : 1;
    const when = burst ? LOCK : hinge ? [LOCK, SWING + 0.1, SWING + 0.45, DOORS_OPEN[side]][i % 4] : [...SNAPS, LOCK, LOCK, LOCK, DOORS_OPEN[0], DOORS_OPEN[1]][i % 11];
    return {
      hinge,
      born: when + chance(i + 90) * (burst ? 0.03 : hinge ? 0.35 : 0.22),
      x: burst ? lock[0] + (chance(i + 40) - 0.3) * 22 : hinge ? HINGES[side] + (side ? -1 : 1) * chance(i + 40) * 16 : 566 + chance(i + 40) * 474,
      y: burst ? lock[1] + (chance(i + 60) - 0.5) * 24 : hinge ? [500, 730][(i >> 2) % 2] : 374,
      vx: (chance(i + 11) - 0.5) * (burst ? 330 : hinge ? 90 : 26),
      vy: burst ? -150 * chance(i + 13) : 0,
      size: hinge ? 1.4 + 2.2 * chance(i + 5) : 1.2 + 2.6 * chance(i + 5),
      soft: !hinge && chance(i + 71) < 0.45,
    };
  });
  const drawFlakes = (p: Pose, soft: boolean) => {
    const out: number[] = [];
    flakes.forEach((f) => {
      const age = p.t - f.born;
      if (f.soft !== soft || age < 0 || age > 1.8 || p.dist < 260) return;
      const fall = f.soft ? 90 * age * age * 0.5 + 40 * age : 620 * age * age * 0.5;
      const [x, y, w] = inRoom(p, f.x + f.vx * age, Math.min(f.y + fall + f.vy * age, 900));
      const a = (1 - part(age, 0.9, 1.8)) * (f.soft ? 0.32 * (1 - age / 1.8) : 0.95);
      out.push(x, y, f.size * w * (f.soft ? 9 + age * 26 : 1), f.hinge ? -a : a);
    });
    if (!out.length) return;
    use(programs.mote).set({ hard: soft ? 0 : 1 });
    send(new Float32Array(out), 4, 0, gl.POINTS);
  };
  const drawAsh = (p: Pose) => {
    const out: number[] = [];
    for (let i = 0; i < 46; i++) {
      const z = 0.4 + chance(i + 300) * 1.3;
      const life = (chance(i + 200) + p.t * (0.05 + 0.05 * z)) % 1;
      const x = ((chance(i + 100) * 1.5 + p.t * 0.035 * z * (0.8 + p.gust * 0.3) + p.t * 0.01) % 1.5) - 0.75;
      out.push(x * halfWidth * 1.7 + Math.sin(p.t * 1.1 + i) * 9, (life * 2.2 - 1.1) * HALF_H + p.eyeY * 0.3 * z, 2.2 * z * z + 1, 0.30 * Math.sin(life * Math.PI));
    }
    use(programs.mote).set({ hard: 0 });
    send(new Float32Array(out), 4, 0, gl.POINTS);
  };

  /** Crows, put up by the lock breaking: ink on the pale sky, over our heads before the doors have opened */
  const drawCrows = (p: Pose) => {
    const out: number[] = [];
    for (let i = 0; i < 9; i++) {
      const age = p.t - (LOCK + 0.03 + chance(i + 500) * 0.38);
      if (age < 0 || age > 2.2) continue;
      const left = i % 2 ? -1 : 1;
      const home = onHill(p, 803 + left * (30 + chance(i + 510) * 150), 300 + chance(i + 520) * 120);
      const k = age / 1.5;
      const x = home[0] + left * (30 + 210 * chance(i + 530)) * k * (1 + k * 1.6) + Math.sin(age * 5 + i) * 6;
      const y = home[1] - 90 * k - (170 + 160 * chance(i + 540)) * k * k + Math.sin(age * 9 + i * 2) * 4;
      const size = (3.4 + 1.6 * chance(i + 550)) * (1 + k * k * 4.2);
      const beat = Math.sin(age * (25 - 6 * Math.min(k, 1)) + i * 1.7);
      const tilt = left * 0.25 + Math.sin(age * 3 + i) * 0.15;
      const a = smooth(0, 0.08, age);
      const at = (u: number, v: number) => {
        out.push(x + (u * Math.cos(tilt) - v * Math.sin(tilt)) * size, y + (u * Math.sin(tilt) + v * Math.cos(tilt)) * size, a);
      };
      const tri = (...q: number[]) => { for (let j = 0; j < 6; j += 2) at(q[j], q[j + 1]); };
      // body, head with its beak, tail
      tri(-0.42, 0, 0.42, 0, 0, 1.25); tri(-0.42, 0, 0.42, 0, 0, -0.75);
      tri(-0.24, -0.55, 0.24, -0.55, left * 0.5, -1.15);
      tri(-0.38, 1.55, 0.38, 1.55, 0, 0.7);
      for (const s of [-1, 1]) {
        // two bones to a wing: the hand follows the arm a little late
        const arm = -0.9 * beat;
        const hand = -1.9 * Math.sin(age * (25 - 6 * Math.min(k, 1)) + i * 1.7 - 0.7);
        const e: Point = [s * 1.5, arm];
        const w: Point = [s * 3.1, arm + hand * 0.75];
        tri(s * 0.2, -0.35, e[0], e[1] - 0.2, s * 0.25, 0.6);
        tri(e[0], e[1] - 0.2, s * 0.25, 0.6, e[0], e[1] + 0.95);
        tri(e[0], e[1] - 0.2, w[0], w[1], e[0], e[1] + 0.95);
        tri(e[0] + s * 0.5, e[1] + 0.1, w[0] - s * 0.35, w[1] + 0.65, e[0], e[1] + 0.95);
      }
    }
    if (!out.length) return;
    use(programs.ink);
    send(new Float32Array(out), 3, 0, gl.TRIANGLES);
  };

  const draw = (t: number) => {
    drawAt = t + 3;
    const p = poseAt(t);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    let q = use(programs.hill);
    bind(q, { sky: tex.sky, ground: tex.ground });
    const gutter = t > LOCK && t < LAMP_OUT ? 0.45 + 0.55 * Math.abs(Math.sin(t * 57) * Math.sin(t * 23)) : 1;
    const flame = (0.86 + 0.09 * Math.sin(t * 9.1) + 0.05 * Math.sin(t * 23.7)) * gutter * (1 - part(t, LAMP_OUT, LAMP_OUT + 0.09));
    q.set({ cam: [p.foot, p.hill, p.near, 0], lampAt: [787, 384], lamp: flame, smoke: part(t, LAMP_OUT, LAMP_OUT + 2.4), gust: p.gust, low: mix(1, 0.72, part(t, STEPS_THROUGH[0], STEPS_THROUGH[4])) });
    fill();

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    drawCrows(p);
    drawThreads(p, 'lines');
    drawDoors(p);
    drawThreads(p, 'ties');
    if (p.dist > 40) {
      q = use(programs.plate);
      bind(q, { map: tex.gate, title: tex.title });
      q.set({ isGate: 1, flat_: 0, shade: mix(0.35, 1, smooth(60, 420, p.dist)), sweep: mix(560, 1500, part(t, 2.75, 3.9)),
        // the title burns up as it is uncovered, then stays lit, breathing
        lit_: mix(0, 1.2, part(t, TITLE_BURNS[0], TITLE_BURNS[1])), glow: mix(1.05, 0.76 + 0.06 * Math.sin(t * 3.1), part(t, TITLE_BURNS[1], TITLE_BURNS[1] + 1.1)) });
      const corners = [[0, 0], [1, 0], [0, 1], [1, 1]].flatMap(([a, b]) => {
        const [x, y, w] = inRoom(p, a * 1600, b * 900);
        return [x, y, 1 / w, a, b];
      });
      send(new Float32Array(corners), 3, 2, gl.TRIANGLE_STRIP);
    }
    drawFlakes(p, true);
    drawFlakes(p, false);
    drawAsh(p);

    q = use(programs.mist);
    const [bx, by, bw] = inRoom(p, 812, 292);
    q.set({
      beam: [bx, by, 400 * K * bw, 92 * K * bw],
      slide: part(t, 0.9, 3.05),
      round: 0.55 * smooth(900, 330, p.dist) * smooth(-165, 120, p.dist),
      near: mix(mix(0.95, 0.7, part(t, 0, 3)), 0.4, part(t, STEPS_THROUGH[1], STEPS_THROUGH[4])),
    });
    fill();

    gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR);
    use(programs.finish).set({ fade: smooth(0, 0.9, t) * (t >= SLAM ? 0 : 1), shut: Math.pow(part(t, LET_GO + 0.3, SLAM), 2.2) });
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
