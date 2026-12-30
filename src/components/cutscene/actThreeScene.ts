/**
 * Act III's cutscene: a storm by night, seen only by its lightning. Three strikes, and each time the chapel is nearer;
 * the third goes through its great window over our heads, and the title is what it leaves there, until the storm takes it.
 *
 * The graves stand in one flat flood, so from where a wreck meets the water comes how far off it is (`far`), and from
 * that how it moves. The other two places are painted walls before the same sky. Everything is worked out from the
 * time alone; only the ropes are stepped.
 */
import { coil, DARK, knot, makeRope, mesh, ropeLine, snapRope, stepRope, strip, type Outline, type Point, type Rope } from '../title/titleRig';
import { ACT_TWO_SHADERS } from './actTwoShaders';
import { ACT_THREE_SHADERS, GLASS_SHADER, SHARD_SHADER } from './actThreeShaders';
import { BURST, CUTS, DARK_AT, GLASS, GLIMMERS, STRIKES, TITLE_BURNS, TOTAL } from './actThreeTimes';
import { chance, clamp, loadImage, mix, openStage, outlineOf, part, pictureOf, Program, rainStreaks, smooth, type CutsceneScene } from './sceneKit';

export interface ActThreeOptions {
  canvas: HTMLCanvasElement;
  art: { sky: string; hill: string; near: string; foot: string; wrecks: string[] };
  /** Line by line, as it stands in the window */
  title: string[];
  /** Half the width of the picture in stage pixels: more than 640 on a wide screen */
  halfWidth?: number;
}
const HALF_H = 360;
const STEP = 1 / 120;
/** Stage pixels to a unit of the paintings (1500 wide) */
const R = 1280 / 1500;
const HORIZON = 582 * R - HALF_H;
const HIGH = 712 * R - HALF_H - HORIZON;
/** Each wreck's picture: its corner, its far corner, and the line where it stands in the water, in the units above */
const BOX = [
  [0, 0, 424, 719, 712], [296, 376, 591, 643, 637], [934, 346, 1116, 626, 621], [1091, 96, 1499, 644, 637],
  [181, 676, 500, 801, 794], [474, 656, 636, 702, 697], [528, 753, 639, 800, 795], [828, 648, 922, 683, 678],
  [892, 626, 1282, 757, 750], [1265, 711, 1392, 760, 755],
];
const HILL = [480, 280, 1100, 586];
const FAR = BOX.map((b) => HIGH / (b[4] * R - HALF_H - HORIZON));
/** The hole of the great window, in its painting */
const HOLE = [598, 205, 902, 614];
const EYE = [750, 440];

/** Rain goes this far to the left for each step down: a storm, twice as slanted as the second act's */
const SLANT = 0.34;

/** One stroke of light: up at once, and gone almost as fast */
const stroke = (t: number, at: number, loud: number, fades: number) => (t < at ? 0 : loud * Math.min(1, (t - at) / 0.018) * Math.exp(-Math.max(0, t - at - 0.03) / fades));
const flashAt = (t: number) => {
  let f = 0;
  STRIKES.forEach((at, i) => {
    f += stroke(t, at, [0.85, 1, 1.15][i], 0.15) + stroke(t, at + 0.19, [0.6, 0.7, 0.75][i], 0.34) + stroke(t, at + 0.05, 0.17, 0.75);
  });
  for (const [at, loud] of GLIMMERS) f += stroke(t, at, loud, 0.12) + stroke(t, at + 0.16, loud * 0.8, 0.2);
  return f + stroke(t, BURST, 1, 0.17) + stroke(t, BURST + 0.05, 0.3, 0.5);
};
const windAt = (t: number) => 0.8 + 0.35 * Math.sin(t * 1.3 + 0.7) * Math.sin(t * 0.53) + 0.4 * Math.exp(-(((t - STRIKES[2] - 0.25) * 2.2) ** 2)) + 0.5 * Math.exp(-(((t - BURST - 0.15) * 2.5) ** 2));
const shakeAt = (t: number) => {
  let s = 0;
  for (const [at, loud] of [[STRIKES[1], 2.6], [STRIKES[2], 10], [BURST, 7]]) if (t > at) s += loud * Math.exp(-(t - at) * 5.5) * Math.sin((t - at) * 47);
  return s;
};

/** A path that breaks again and again between two points, and where it forks. Always the same for the same `seed`. */
interface Vein { pts: Point[]; thick: number; from: number }
function veins(seed: number, a: Point, b: Point, wild: number, forks: number): Vein[] {
  let n = seed * 100;
  const path = (p: Point, q: Point, w: number, deep: number): Point[] => {
    let pts: Point[] = [p, q];
    for (let k = 0; k < deep; k++) {
      const next: Point[] = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const [u, v] = [pts[i - 1], pts[i]];
        const l = Math.hypot(v[0] - u[0], v[1] - u[1]);
        const off = (chance(n++) - 0.5) * l * w;
        const m = 0.5 + (chance(n++) - 0.5) * 0.24;
        next.push([mix(u[0], v[0], m) - ((v[1] - u[1]) / l) * off, mix(u[1], v[1], m) + ((v[0] - u[0]) / l) * off], v);
      }
      pts = next;
    }
    return pts;
  };
  const main = path(a, b, wild, 6);
  const out: Vein[] = [{ pts: main, thick: 1, from: 0 }];
  const whole = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let f = 0; f < forks; f++) {
    const i = Math.floor(mix(8, main.length - 14, (f + chance(n++)) / forks));
    const side = chance(n++) < 0.5 ? -1 : 1;
    const long = whole * mix(0.12, 0.34, chance(n++));
    const turn = Math.atan2(b[1] - a[1], b[0] - a[0]) + side * mix(0.35, 0.95, chance(n++));
    out.push({ pts: path(main[i], [main[i][0] + Math.cos(turn) * long, main[i][1] + Math.sin(turn) * long], wild * 1.1, 4), thick: mix(0.25, 0.5, chance(n++)), from: i / main.length });
  }
  return out;
}

/** The title as it is set in the window: line under line, the first one small in the point of the arch */
const drawLines = (lines: string[]) => {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1116;
  const x = c.getContext('2d')!;
  x.fillStyle = '#000';
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  const high = [150, 205, 205, 205];
  const wide = [390, 800, 940, 900];
  let y = 0;
  lines.forEach((text, i) => {
    x.font = '200px Cinzel, serif';
    const m = x.measureText(text);
    const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const h = m.actualBoundingBoxAscent;
    const k = Math.min(wide[i] / w, high[i] / h);
    y += i ? 62 : 48;
    x.font = `${200 * k}px Cinzel, serif`;
    const real = h * k;
    y += real;
    x.fillText(text, 512 + ((m.actualBoundingBoxLeft - m.actualBoundingBoxRight) * k) / 2, y);
  });
  return c;
};

interface Hound {
  /** Its neck and the way that runs, and the broken stone its thread is tied to, all on the painting */
  neck: Point;
  ax: Point;
  stub: Point;
  stubAx: Point;
  mouth: Point;
  side: number;
}
const HOUNDS: Hound[] = [
  { neck: [404, 158], ax: [-0.7, -0.71], stub: [634, 492], stubAx: [0.75, -0.66], mouth: [353, 146], side: -1 },
  { neck: [1096, 158], ax: [0.7, -0.71], stub: [866, 492], stubAx: [-0.75, -0.66], mouth: [1147, 146], side: 1 },
];

export async function createActThree({ canvas, art, title, halfWidth: startHalf = 640 }: ActThreeOptions): Promise<CutsceneScene> {
  const gl = openStage(canvas);
  let halfWidth = startHalf;
  const S = ACT_THREE_SHADERS;
  const programs = {
    sky: new Program(gl, S.quad, S.sky),
    plate: new Program(gl, S.quad, S.plate),
    water: new Program(gl, S.full, S.water),
    veil: new Program(gl, S.full, S.veil),
    rays: new Program(gl, S.full, S.rays),
    streak: new Program(gl, S.streak.v, S.streak.f),
    glass: new Program(gl, S.quad, GLASS_SHADER),
    shard: new Program(gl, SHARD_SHADER.v, SHARD_SHADER.f),
    thread: new Program(gl, ACT_TWO_SHADERS.thread.v, ACT_TWO_SHADERS.thread.f),
    finish: new Program(gl, S.full, S.finish),
  };
  const [sky, hill, near, foot, ...wrecks] = await Promise.all([art.sky, art.hill, art.near, art.foot, ...art.wrecks].map(loadImage));
  const picture = pictureOf(gl);
  const tex = { sky: picture(sky), hill: picture(hill), near: picture(near), foot: picture(foot), wrecks: wrecks.map(picture), title: picture(drawLines(title)) };
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const scratch = gl.createBuffer();

  // what the flood shows, at half size: it is never seen sharp
  const mirror = gl.createTexture()!;
  const flood = gl.createFramebuffer();
  let size = [0, 0];
  const fitMirror = () => {
    const now = [Math.max(2, canvas.width >> 1), Math.max(2, canvas.height >> 1)];
    if (now[0] === size[0] && now[1] === size[1]) return;
    size = now;
    gl.bindTexture(gl.TEXTURE_2D, mirror);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, size[0], size[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, flood);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mirror, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  // ---------- drawing ----------
  let drawAt = 0;
  let where = [canvas.width, canvas.height];
  const use = (program: Program) => {
    gl.useProgram(program.p);
    program.set({ res: where, half_: [halfWidth, HALF_H], time: drawAt });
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
  /** A picture between two corners; `u0`, `u1` are the corners of what is shown of it */
  const corners = ([x0, y0]: Point, [x1, y1]: Point, u0: Point = [0, 0], u1: Point = [1, 1]) =>
    send(new Float32Array([x0, y0, u0[0], u0[1], x1, y0, u1[0], u0[1], x0, y1, u0[0], u1[1], x1, y1, u1[0], u1[1]]), 2, 2, gl.TRIANGLE_STRIP);

  /** What light there is: the lightning, and the little the night leaves */
  const light = (t: number) => ({ flash: flashAt(t), amb: 0.05 + 0.05 * smooth(0, 1, t) });
  /** On a wider screen everything comes nearer rather than show where a painting ends */
  const cover = () => Math.max(1, halfWidth / 640);

  const drawSky = (t: number, a: Point, b: Point, bolt: Point, turn: number, gain = 1) => {
    const p = use(programs.sky);
    bind(p, { map: tex.sky });
    const l = light(t);
    p.set({ flash: l.flash * gain, amb: l.amb * gain, turn: turn * t, bolt });
    corners(a, b);
  };
  const plate = (t: number, map: WebGLTexture, a: Point, b: Point, o: { at: Point; foot?: number; fog?: number; soft?: number; front?: number; red?: number; sharp?: number; dim?: number; flip?: boolean }) => {
    const p = use(programs.plate);
    bind(p, { map });
    const l = light(t);
    const dim = o.dim ?? 1;
    p.set({ flash: l.flash * dim, amb: l.amb * dim, fog: o.fog ?? 0, soft: o.soft ?? -0.4, front: o.front ?? 0.5, red: o.red ?? 0, sharp: o.sharp ?? 9, light: o.at, foot: o.foot ?? 9999 });
    if (o.flip) corners([b[0], a[1]], [a[0], b[1]]);
    else corners(a, b);
  };

  // ---------- lightning ----------
  const TINT = { bolt: [0.92, 0.96, 1.0, 1.4], glow: [0.42, 0.52, 0.86, 3.2], rain: [0.62, 0.72, 0.88, 0], spark: [1, 0.86, 0.7, 0.6] };
  const streaks = (data: number[] | Float32Array, tint: number[]) => {
    if (!data.length) return;
    use(programs.streak).set({ tint });
    send(data instanceof Float32Array ? data : new Float32Array(data), 4, 0, gl.TRIANGLES);
  };
  const ribbon = (out: number[], pts: Point[], w: number, bright: (e: number) => number) => {
    const n = pts.length;
    let last: number[] | null = null;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(n - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (-(b[1] - a[1]) / l) * w;
      const ny = ((b[0] - a[0]) / l) * w;
      const [x, y] = pts[i];
      const now = [x + nx, y + ny, x - nx, y - ny, bright(i / (n - 1))];
      if (last) out.push(last[0], last[1], 1, last[4], last[2], last[3], -1, last[4], now[0], now[1], 1, now[4], now[0], now[1], 1, now[4], last[2], last[3], -1, last[4], now[2], now[3], -1, now[4]);
      last = now;
    }
  };
  /** `t` seconds after it struck. It has found its way down almost at once, and goes out from its ends. */
  const drawBolt = (all: Vein[], since: number, thick: number) => {
    if (since < 0 || since > 0.62) return;
    const come = part(since, -0.01, 0.035);
    const now = stroke(since, 0, 1, 0.10) + stroke(since, 0.19, 0.85, 0.11);
    if (now < 0.01) return;
    const core: number[] = [];
    const glow: number[] = [];
    for (const v of all) {
      const lit = (e: number) => (v.from + e * (1 - v.from) < come ? now * (v.thick < 1 ? (1 - e) * (since < 0.19 ? 1 : 0.4) : 1) : 0);
      ribbon(glow, v.pts, thick * (v.thick < 1 ? 7 : 15), (e) => 0.42 * lit(e) * v.thick);
      ribbon(core, v.pts, thick * (0.7 + 1.5 * v.thick), (e) => 1.7 * lit(e));
    }
    streaks(glow, TINT.glow);
    streaks(core, TINT.bolt);
  };

  // ---------- rain ----------
  const drawRain = (t: number, floors: number[], thick = 1) => {
    const l = light(t);
    const slant = SLANT * (0.8 + 0.3 * windAt(t));
    const bright = l.amb * 1.5 + l.flash * 0.62;
    const veil = use(programs.veil);
    veil.set({ flash: l.flash, amb: l.amb, thick: 0.62 * thick, slant });
    fill();
    streaks(rainStreaks(t, [
      { count: 330, speed: 1000, long: 46, wide: 0.75, alpha: 0.45, floor: floors[0] },
      { count: 250, speed: 1500, long: 84, wide: 1.1, alpha: 0.55, floor: floors[1] },
      { count: 110, speed: 2300, long: 160, wide: 1.8, alpha: 0.62, floor: 420 },
    ], halfWidth, slant, () => bright), TINT.rain);
  };
  /** Looked up into, it comes apart from one place high in the sky */
  const drawRainFrom = (t: number, vx: number, vy: number) => {
    const l = light(t);
    const out: number[] = [];
    const bright = l.amb * 1.5 + l.flash * 0.6;
    const n = Math.round(620 * cover());
    for (let i = 0; i < n; i++) {
      const go = t * mix(1.5, 2.6, chance(i)) + chance(i + 700);
      const round = Math.floor(go);
      const u = go - round;
      const ang = Math.PI / 2 + (chance(i * 3 + round * 5.3) - 0.5) * 2.1;
      const r = (k: number) => 420 + 260 * chance(i + 90) + 1250 * k * k * (0.6 + 0.8 * k);
      const r0 = r(Math.max(0, u - 0.045 - 0.05 * u));
      const r1 = r(u);
      const [c, s] = [Math.cos(ang), Math.sin(ang)];
      const [x0, y0, x1, y1] = [vx + c * r0, vy + s * r0, vx + c * r1, vy + s * r1];
      if (Math.abs(x1) > halfWidth + 80 && Math.abs(x0) > halfWidth + 80) continue;
      const w = 0.5 + 2.1 * u * u;
      const lit = bright * mix(0.25, 0.7, u) * smooth(0, 0.2, u) * (0.6 + 0.8 * chance(i + 44));
      out.push(x0 - s * w * 0.4, y0 + c * w * 0.4, 1, 0, x0 + s * w * 0.4, y0 - c * w * 0.4, -1, 0, x1 - s * w, y1 + c * w, 1, lit, x1 - s * w, y1 + c * w, 1, lit, x0 + s * w * 0.4, y0 - c * w * 0.4, -1, 0, x1 + s * w, y1 - c * w, -1, lit);
    }
    streaks(out, TINT.rain);
  };

  // ---------- the first place: far off, over the drowned graves ----------
  const bolt1 = veins(3, [-150, -470], [-12, 28], 0.62, 7);
  const drawFar = (t: number) => {
    const z = cover();
    const gone = -0.06 + 0.055 * t + 0.02 * smooth(0, CUTS[0], t);
    const hy = (HORIZON + 26 + Math.sin(t * 1.1) * 2) * 1 - (z - 1) * 30 + shakeAt(t) * 0.5;
    const high = HIGH * z;
    const stand = (u: number, v: number, far: number): Point => {
      const d = Math.max(0.05, far - gone);
      return [((u - 750) * R * z * far) / d, hy + ((v * R - HALF_H - HORIZON) * z * far) / d];
    };
    const at: Point = [-10, hy - 90];
    const place = (mirrored: boolean) => {
      const turn = ([x, y]: Point): Point => (mirrored ? [x, 2 * hy - y] : [x, y]);
      const s = 1.12 * z;
      drawSky(t, turn([-640 * s, hy - 500 * s]), turn([640 * s, hy + 26]), [at[0], mirrored ? 2 * hy - at[1] : at[1]], 0.0015, 1.45);
      if (mirrored) {
        const pts = bolt1.map((v) => ({ ...v, pts: v.pts.map(turn) }));
        drawBolt(pts, t - STRIKES[0], 1.3);
      } else drawBolt(bolt1, t - STRIKES[0], 1);
      const put = (map: WebGLTexture, b: number[], far: number, line: number, o: Parameters<typeof plate>[4]) => {
        const [x0, y0] = stand(b[0], b[1], far);
        const [x1, y1] = stand(b[2], b[3], far);
        const d = Math.max(0.05, far - gone);
        const under = hy + (line * high) / d - hy;
        const fold = (y: number) => (mirrored ? 2 * (hy + under) - y : y);
        plate(t, map, [x0, fold(y0)], [x1, fold(y1)], { ...o, at: [o.at[0], mirrored ? 2 * (hy + under) - o.at[1] : o.at[1]] });
      };
      put(tex.hill, HILL, 26, 0, { at, fog: 0.14, front: 0.34, sharp: 12 });
      if (!mirrored) {
        const w = use(programs.water);
        bind(w, { mirror });
        const l = light(t);
        w.set({ hy, high, step_: gone, flash: l.flash, amb: l.amb });
        fill();
      }
      const order = FAR.map((far, i) => [far, i]).sort((a, b) => b[0] - a[0]);
      for (const [far, i] of order) {
        const d = far - gone;
        put(tex.wrecks[i], BOX[i], far, 1, { at, fog: 0.30 * smooth(0.8, 3.2, d), front: mix(1.0, 1.35, smooth(3, 0.6, d)), sharp: 11 });
      }
    };
    gl.bindFramebuffer(gl.FRAMEBUFFER, flood);
    where = size;
    gl.viewport(0, 0, size[0], size[1]);
    gl.clear(gl.COLOR_BUFFER_BIT);
    place(true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    where = [canvas.width, canvas.height];
    gl.viewport(0, 0, canvas.width, canvas.height);
    place(false);
    drawRain(t, [hy + high / 5, hy + high / 1.6]);
  };

  // ---------- the second: before its front ----------
  const bolt2 = veins(11, [330, -470], [96, 240], 0.58, 6);
  const drawNear = (t: number) => {
    const z = cover();
    const go = part(t, CUTS[0], CUTS[1]);
    const push = 1 + 0.075 * go;
    const shake = shakeAt(t);
    const at: Point = [30, 40];
    const s = 1.9 * z;
    drawSky(t, [-640 * s + 40, -430 * s], [640 * s + 40, 200 * s], [120, -60], 0.002);
    drawBolt(bolt2, t - STRIKES[1], 1.7);
    const k = 1.10 * z * push;
    const put = (u: number, v: number): Point => [(u - 750) * k + shake * 0.4, (v - 470) * k + 146 + (z - 1) * 150 + shake];
    const [a, b] = [put(0, 0), put(1500, 844)];
    plate(t, tex.near, a, b, { at, front: 0.62, sharp: 13 });
    const l = light(t);
    const r = use(programs.rays);
    bind(r, { map: tex.near });
    r.set({ box: [a[0], a[1], b[0] - a[0], b[1] - a[1]], light: at, flash: l.flash });
    fill();
    drawRain(t, [430, 430], 1.25);
  };

  // ---------- the third: at its foot, looking up ----------
  const stoneOf = (t: number) => {
    const z = cover();
    const push = mix(1.16, 1.30, smooth(CUTS[1], STRIKES[2] + 0.3, t)) + 0.17 * smooth(STRIKES[2], BURST, t) + 0.05 * smooth(BURST, DARK_AT, t);
    const shake = shakeAt(t);
    const k = R * push * z;
    return { k, put: (u: number, v: number): Point => [(u - EYE[0]) * k + shake * 0.5, (v - EYE[1]) * k + 44 + (z - 1) * 95 + shake] };
  };
  /** From the sky to the tip of the gable, down the stone, and through the hole. In the painting's own measure. */
  const bolt3 = [...veins(23, [980, -190], [751, 54], 0.5, 5), ...veins(31, [751, 54], [749, 226], 0.42, 2)];
  const webs = Array.from({ length: 9 }, (_, i) => veins(40 + i, [750, 226], [mix(612, 888, (i + 0.5) / 9), mix(420, 606, chance(i + 5))], 0.5, 1)[0]);

  const bones: Outline = outlineOf(foot, 1500);
  // the broken stone alone: the wall it grows from is stone as well
  const stubs: Outline[] = HOUNDS.map((h) => {
    const m: Outline = { w: bones.w, h: bones.h, a: new Uint8Array(bones.a.length) };
    for (let v = -20; v <= 20; v++) for (let u = -20; u <= 20; u++) if (Math.abs(u * h.stubAx[1] - v * h.stubAx[0]) < 6.5) m.a[(h.stub[1] + v) * m.w + h.stub[0] + u] = 255;
    return m;
  });
  const ropes = HOUNDS.map(() => ({ tied: makeRope(19), loose: makeRope(13) }));
  let clock = 0;
  const stepRopes = (t: number) => {
    const { k, put } = stoneOf(t);
    const wind = windAt(t);
    HOUNDS.forEach((h, i) => {
      const a = put(...h.neck);
      const b = put(...h.stub);
      const { tied, loose } = ropes[i];
      const blow = (r: Rope, hard: number) => (q: Float64Array) => {
        for (let j = 1; j < r.n; j++) {
          const e = j / (r.n - 1);
          q[j * 4] -= hard * wind * (0.030 + 0.018 * Math.sin(t * 7.3 + j * 0.7 + i * 2.1)) * (r === loose ? 0.6 + e : Math.sin(e * Math.PI) * 1.4);
          q[j * 4 + 1] += hard * 0.016 * Math.sin(t * 9.1 - j * 0.9 + i) * e;
        }
      };
      const gap = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const cut = t >= BURST;
      if (!tied.live) snapRope(tied, a, b);
      if (cut && !tied.cut) {
        tied.cut = tied.n; // so that this is done once
        tied.b = null;
        for (let j = 1; j < tied.n; j++) tied.p[j * 4 + 3] = tied.p[j * 4 + 1] + (2.2 * j) / tied.n;
      }
      for (const [at, hit] of [[STRIKES[2], 7]]) if (t - STEP < at && t >= at) tied.hit = hit;
      tied.hit *= Math.exp(-STEP * 3.4);
      stepRope(tied, a, cut ? null : b, gap * 1.045, STEP, { hold: blow(tied, 1), weight: 0.7, drag: 3 });
      if (!loose.live) snapRope(loose, a, [a[0] - 40, a[1] + 150 * k]);
      stepRope(loose, a, null, 190 * k, STEP, { hold: blow(loose, 1.5), weight: 0.6, drag: 2.6 });
    });
  };
  const runTo = (t: number) => {
    if (t < clock) {
      clock = 0;
      for (const { tied, loose } of ropes) for (const r of [tied, loose]) {
        r.live = false;
        r.hit = 0;
        r.cut = 0;
      }
    }
    // nothing hangs anywhere before we stand there
    if (t < CUTS[1]) return;
    clock = Math.max(clock, CUTS[1]);
    while (clock + STEP <= t) {
      clock += STEP;
      stepRopes(clock);
    }
  };
  const drawThreads = (t: number) => {
    const { k, put } = stoneOf(t);
    const l = light(t);
    // they are red only where there is light to see it by
    const lit = clamp(0.10 + l.flash * 0.34 + 0.10 * smooth(TITLE_BURNS[0], TITLE_BURNS[1], t));
    const wd = 2.1 * k;
    HOUNDS.forEach((h, i) => {
      const { tied, loose } = ropes[i];
      if (!tied.live) return;
      for (const r of [loose, tied]) {
        const line = ropeLine(r, t).map((q, j, all) => [q[0], q[1], lit, 1, r === loose ? 1 - 0.4 * (j / all.length) : 1]);
        strip(line, wd * 1.8, DARK, 0.4, 3, 4);
        strip(line, wd, lit);
      }
      coil({ m: bones, c: h.neck, ax: h.ax, to: put, per: 1 / k, wd, turns: 4, seed: i * 3 + 1, lit });
      knot(put(...h.neck), wd * 0.85, i ? 0.5 : -0.5, 1, t, i * 1.7, 2.5);
      coil({ m: stubs[i], c: h.stub, ax: h.stubAx, to: put, per: 1 / k, wd, turns: 3, seed: i * 3 + 7, lit });
    });
    use(programs.thread).set({ gold: 0 });
    send(mesh.data.slice(0, mesh.n), 2, 4, gl.TRIANGLES);
    mesh.n = 0;
  };
  /** They drink the storm and spit it out over us */
  const drawSpouts = (t: number) => {
    const { k, put } = stoneOf(t);
    const l = light(t);
    const out: number[] = [];
    for (const h of HOUNDS) {
      for (let s = 0; s < 9; s++) {
        const a = chance(s + 12) - 0.5;
        const pts: Point[] = [];
        for (let j = 0; j <= 16; j++) {
          const e = j / 16;
          const x = h.mouth[0] + h.side * (95 + 60 * a) * e - 60 * e * e * windAt(t) + a * 14 + 5 * Math.sin(e * 9 - t * 11 + s) * e;
          const y = h.mouth[1] + 30 * a * e + 620 * e * e;
          pts.push(put(x, y));
        }
        const bright = l.amb * 1.3 + l.flash * 0.55;
        ribbon(out, pts, (0.9 + 2.4 * chance(s + 30)) * k, (e) => bright * (0.18 + 0.82 * Math.abs(Math.sin(e * 15 - t * 19 + s * 2.4))) * Math.min(1, e * 12) * (1 - 0.6 * e));
      }
    }
    streaks(out, TINT.rain);
  };

  // the panes, as they will fly
  const shards: Array<{ c: Point; pts: Point[]; i: number }> = [];
  {
    const [nx, ny] = [17, 23];
    const node = (i: number, j: number): Point => [
      mix(HOLE[0], HOLE[2], clamp((i + (i > 0 && i < nx ? (chance(i * 31 + j) - 0.5) * 0.8 : 0)) / nx)),
      mix(HOLE[1], HOLE[3], clamp((j + (j > 0 && j < ny ? (chance(i * 17 + j + 400) - 0.5) * 0.8 : 0)) / ny)),
    ];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const q = [node(i, j), node(i + 1, j), node(i + 1, j + 1), node(i, j + 1)];
      const two = chance(i * 7 + j * 3) < 0.5 ? [[q[0], q[1], q[2]], [q[0], q[2], q[3]]] : [[q[0], q[1], q[3]], [q[1], q[2], q[3]]];
      for (const pts of two) {
        const c: Point = [(pts[0][0] + pts[1][0] + pts[2][0]) / 3, (pts[0][1] + pts[1][1] + pts[2][1]) / 3];
        // what is outside the arch never was glass
        const top = c[1] < 340 ? 340 - Math.sqrt(Math.max(0, 1 - ((c[0] - 750) / 112) ** 2)) * 118 : 0;
        if (c[1] < top || Math.abs(c[0] - 750) > mix(108, 138, part(c[1], 330, 604))) continue;
        shards.push({ c, pts, i: shards.length });
      }
    }
  }
  const glassSet = (p: Program, t: number) => {
    const l = light(t);
    bind(p, { title: tex.title });
    const glow = smooth(TITLE_BURNS[0], TITLE_BURNS[1], t) * (0.93 + 0.07 * Math.sin(t * 2.9)) * Math.exp(-Math.max(0, t - BURST) * 2.4) + 0.14 * Math.exp(-(((t - TITLE_BURNS[1] + 0.2) * 4) ** 2));
    p.set({ made: part(t, GLASS[0], GLASS[1]), glow, flash: l.flash, amb: l.amb });
  };
  const drawShards = (t: number) => {
    const since = t - BURST;
    const { put, k } = stoneOf(t);
    const out: Array<[number, number[]]> = [];
    for (const s of shards) {
      const r = (n: number) => chance(s.i * 5 + n);
      // it goes from where the wind struck it
      const wait = 0.05 * r(0) + Math.hypot(s.c[0] - 760, s.c[1] - 430) * 0.00022;
      const age = Math.max(0, since - wait);
      const come = age * mix(0.8, 2.5, r(1) * r(1));
      const depth = 1 / Math.max(0.10, 1 - come * 0.98);
      if (depth > 9) continue;
      const [cx, cy] = put(s.c[0] + (s.c[0] - 750) * age * 1.3 + (r(2) - 0.62) * 190 * age, s.c[1] + (s.c[1] - 400) * age * 0.7 + (r(3) - 0.4) * 150 * age + 330 * age * age);
      const [a, b, c] = [age * mix(-9, 9, r(4)), age * mix(-10, 10, r(5)), age * mix(-5, 5, r(6))];
      const face = Math.cos(a) * Math.cos(b);
      const show = 1 - smooth(5, 9, depth);
      const row: number[] = [];
      for (const p of s.pts) {
        const [x, y] = [(p[0] - s.c[0]) * k, (p[1] - s.c[1]) * k];
        const [x1, y1] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)];
        row.push(cx * mix(1, depth, 0.55) + x1 * Math.cos(b) * depth, cy + (cy - 20) * (depth - 1) * 0.35 + y1 * Math.cos(a) * depth, p[0], p[1], age ? face : 0.62, show, 0, 0);
      }
      out.push([depth, row]);
    }
    out.sort((a, b) => a[0] - b[0]);
    const p = use(programs.shard);
    glassSet(p, t);
    send(new Float32Array(out.flatMap((o) => o[1])), 4, 4, gl.TRIANGLES);
  };
  const drawSparks = (t: number, from: number, many: number, wide: number) => {
    const since = t - from;
    if (since < 0 || since > 1.1) return;
    const { put, k } = stoneOf(t);
    const out: number[] = [];
    for (let i = 0; i < many; i++) {
      const r = (n: number) => chance(i * 7 + n + many);
      const vx = (r(0) - 0.55) * wide;
      const vy = (r(1) - 0.75) * wide * 0.8;
      const y0 = r(4) < 0.5 ? 60 : 232;
      const pos = (s: number) => put(750 + vx * s - 60 * s * s, y0 + vy * s + 640 * s * s);
      const life = 1 - since / mix(0.35, 1.1, r(2));
      if (life <= 0) continue;
      ribbon(out, [pos(Math.max(0, since - 0.022)), pos(since)], (0.8 + 1.1 * r(3)) * k, (e) => 1.3 * e * life);
    }
    streaks(out, TINT.spark);
  };

  const drawFoot = (t: number) => {
    const z = cover();
    const { put } = stoneOf(t);
    const shake = shakeAt(t);
    const at = put(750, 400);
    const s = 1.62 * z * (1 + 0.012 * (t - CUTS[1]));
    drawSky(t, [640 * s - 30, -345 * s + shake * 0.3], [-640 * s - 30, 285 * s + shake * 0.3], put(790, 260), -0.0035, 1.35);
    const toStage = (v: Vein): Vein => ({ ...v, pts: v.pts.map((p) => put(...p)) });
    const hot = t - STRIKES[2];
    // the glass, or what flies of it
    if (t >= GLASS[0] && t < BURST) {
      const p = use(programs.glass);
      glassSet(p, t);
      corners(put(HOLE[0], HOLE[1]), put(HOLE[2], HOLE[3]), [HOLE[0], HOLE[1]], [HOLE[2], HOLE[3]]);
    }
    const red = smooth(TITLE_BURNS[0], TITLE_BURNS[1], t) * (1 - smooth(BURST, BURST + 0.12, t));
    plate(t, tex.foot, put(0, 0), put(1500, 844), { at, front: 1.15, sharp: 15, red });
    const l = light(t);
    const [a, b] = [put(0, 0), put(1500, 844)];
    // until there is glass in it the storm shines through the hole
    const open = t < GLASS[0] ? 1 : t < BURST ? 0.12 : 1;
    if (l.flash * open > 0.02) {
      const r = use(programs.rays);
      bind(r, { map: tex.foot });
      r.set({ box: [a[0], a[1], b[0] - a[0], b[1] - a[1]], light: at, flash: l.flash * open });
      fill();
    }
    drawBolt(bolt3.map(toStage), hot, 2.3);
    drawBolt(webs.map((w) => toStage({ ...w, thick: 0.45, from: 0.3 })), hot - 0.02, 1.3);
    drawSpouts(t);
    drawThreads(t);
    drawSparks(t, STRIKES[2] + 0.01, 90, 900);
    if (t >= BURST) drawShards(t);
    const veil = use(programs.veil);
    veil.set({ flash: l.flash, amb: l.amb, thick: 0.5, slant: SLANT * 0.7 });
    fill();
    drawRainFrom(t, 250 * z + 40 * (windAt(t) - 1), -900 * z);
  };

  const draw = (t: number) => {
    drawAt = t + 3;
    fitMirror();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    where = [canvas.width, canvas.height];
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (t < CUTS[0]) drawFar(t);
    else if (t < CUTS[1]) drawNear(t);
    else drawFoot(t);
    // we go from place to place in the dark
    let fade = smooth(0, 0.7, t) * (1 - smooth(DARK_AT - 0.5, DARK_AT, t));
    for (const c of CUTS) fade *= 1 - Math.exp(-(((t - c) / 0.17) ** 2));
    gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR);
    use(programs.finish).set({ fade });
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
