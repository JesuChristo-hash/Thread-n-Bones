/**
 * Act II's cutscene: down through the ribs of a dead giant to black water, a name that lies in it, and what goes by
 * underneath. The camera is worked out from the time alone, and so is the water; only the ropes are stepped.
 *
 * The ribs' feet all stand on one flat water, and the picture was drawn that way: from where each pair meets the
 * water comes how far off it is (`FAR`), and from that how it moves as we do.
 */
import { coil, DARK, knot, makeRope, mesh, ropeLine, snapRope, stepRope, strip, type Outline, type Point, type Rope } from '../title/titleRig';
import { ACT_TWO_SHADERS } from './actTwoShaders';
import { BREAK, CLOSES, COMES, COVERS, DARK_AT, DROPS, SINK, TAUT, TITLE_BURNS, TOTAL, UNDER } from './actTwoTimes';
import { chance, clamp, drawTitle, loadImage, mix, openStage, outlineOf, part, pictureOf, Program, RAIN_SHADER, rainStreaks, smooth, type CutsceneScene } from './sceneKit';

export interface ActTwoOptions {
  canvas: HTMLCanvasElement;
  art: { hall: string; ribs: string[] };
  title: string;
  /** Half the width of the picture in stage pixels: more than 640 on a wide screen */
  halfWidth?: number;
}
const HALF_H = 360;
const STEP = 1 / 120;
/** Stage pixels to a unit of the ribs' picture (1400 wide) */
const R = 1280 / 1400;
const HORIZON = 33;
const HIGH = 270;
/** Each pair's picture: its corner and its far corner, in the units above, as the script cuts them */
const BOX = [[0, 0, 1400, 788], [120, -3, 1277, 738], [263, 53, 1138, 674], [367, 112, 1039, 464], [442, 166, 957, 615], [501, 216, 898, 583]];
const FAR = [0.8, 1.09, 1.41, 1.62, 1.86, 2.23];
const HALL_FAR = 10;
/** The hall's water line, in parts of its picture's height */
const HALL_FOOT = 850 / 862;
const DEEP = 985;
const WORD = { y: 88, w: 790, h: 176 };
const AWAY = 0.93;

/** The wind outside reaches down here in breaths */
const gustAt = (t: number) => 0.35 + 0.65 * Math.max(0, Math.sin(t * 0.83 + 0.4) * Math.sin(t * 0.31 + 1.2)) + 0.5 * Math.exp(-(((t - 5.2) * 1.4) ** 2));

interface Pose {
  t: number;
  hy: number;
  high: number;
  /** How far we have come */
  gone: number;
  x: number;
  /** A shiver that goes through the bones */
  shake: number;
}
function poseAt(t: number): Pose {
  const go = smooth(0.1, 3.9, t) * 0.72 + smooth(0.6, 4.4, t) * 0.28;
  const sink = part(t, SINK, CLOSES + 0.1);
  let shake = 0;
  for (const [i, s] of [...TAUT, ...BREAK].entries()) if (t > s) shake += (i < 4 ? 2.4 : 3.6) * Math.exp(-(t - s) * 9) * Math.sin((t - s) * 58);
  const rumble = smooth(COMES, UNDER + 0.6, t) * (1 - part(t, COVERS, CLOSES)) * 0.9;
  shake += rumble * (Math.sin(t * 41) * 0.6 + Math.sin(t * 67) * 0.4);
  const breath = Math.sin(t * 1.15) * 2.2;
  return {
    t,
    hy: mix(mix(HORIZON, -112, smooth(0.9, 4.1, t)), -30, sink * sink) + breath * 0.5 + shake * 0.6,
    high: mix(mix(HIGH, 200, smooth(0.3, 4, t)) + breath, 5, sink * sink * (2 - sink)),
    gone: go * AWAY + 0.05 * part(t, 3.9, SINK) + 0.03 * sink,
    x: Math.sin(t * 0.62 + 0.4) * 5 * smooth(0, 1.5, t),
    shake,
  };
}
/** Something that stands `far` off and was drawn at x, y before we moved */
const stand = (p: Pose, x: number, y: number, far: number): Point => {
  const d = Math.max(0.02, far - p.gone);
  return [(x * far - p.x) / d, p.hy + ((y - HORIZON) * far - (HIGH - p.high)) / d];
};
const waterAt = (p: Pose, far: number) => p.hy + p.high / Math.max(0.02, far - p.gone);
const onRib = (u: number, v: number): Point => [(u - 700) * R, (v / 1400) * 1280 - HALF_H];

interface Strand {
  rib: number;
  /** Where it is tied, on the ribs' picture, and the way the bone runs there */
  tie: Point;
  ax: Point;
  /** Where it goes into the water: how far off, and to the side (worked out: straight below) */
  x: number;
  far: number;
  rope: Rope;
}
const STRANDS: Array<Omit<Strand, 'rope' | 'x'>> = [
  { rib: 5, tie: [548, 330], ax: [-0.55, 0.83], far: 2.1 },
  { rib: 4, tie: [512, 308], ax: [-0.72, 0.69], far: 1.86 },
  { rib: 5, tie: [842, 322], ax: [0.62, 0.78], far: 2.12 },
  { rib: 4, tie: [902, 330], ax: [0.62, 0.78], far: 1.84 },
];
/** Which of them it takes first */
const ORDER = [1, 0, 2, 3];

export async function createActTwo({ canvas, art, title, halfWidth: startHalf = 640 }: ActTwoOptions): Promise<CutsceneScene> {
  const gl = openStage(canvas);
  let halfWidth = startHalf;
  const S = ACT_TWO_SHADERS;
  const programs = {
    plate: new Program(gl, S.plate.v, S.plate.f),
    water: new Program(gl, S.full, S.water),
    thread: new Program(gl, S.thread.v, S.thread.f),
    mote: new Program(gl, S.mote.v, S.mote.f),
    rain: new Program(gl, RAIN_SHADER.v, RAIN_SHADER.f),
    under: new Program(gl, S.full, S.under),
    finish: new Program(gl, S.full, S.finish),
  };
  const [hall, ...ribs] = await Promise.all([art.hall, ...art.ribs].map(loadImage));
  const picture = pictureOf(gl);
  const tex = { hall: picture(hall), ribs: ribs.map(picture), title: picture(drawTitle(title)) };
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const scratch = gl.createBuffer();

  // what the water shows, at half size: it is never seen sharp
  const mirror = gl.createTexture()!;
  const glass = gl.createFramebuffer();
  let size = [0, 0];
  const fitMirror = () => {
    const now = [Math.max(2, canvas.width >> 1), Math.max(2, canvas.height >> 1)];
    if (now[0] === size[0] && now[1] === size[1]) return;
    size = now;
    gl.bindTexture(gl.TEXTURE_2D, mirror);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, size[0], size[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, glass);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mirror, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  // ---------- the threads ----------
  const bones: Outline[] = ribs.map((r) => outlineOf(r, r.width));
  const strands: Strand[] = STRANDS.map((s) => {
    // the middle of the bone, found across it from where it is tied
    const box = BOX[s.rib];
    const m = bones[s.rib];
    const q = m.w / (box[2] - box[0]);
    const x = (s.tie[0] - box[0]) * q;
    const y = (s.tie[1] - box[1]) * q;
    const n: Point = [-s.ax[1], s.ax[0]];
    const solid = (i: number) => m.a[Math.round(y + n[1] * i) * m.w + Math.round(x + n[0] * i)] > 127;
    let lo = 0;
    let hi = 0;
    for (let i = 0; i < 60 * q; i++) {
      const i0 = [i, -i].find(solid);
      if (i0 === undefined) continue;
      lo = hi = i0;
      while (solid(lo - 1)) lo--;
      while (solid(hi + 1)) hi++;
      break;
    }
    const mid = (lo + hi) / 2;
    const tie: Point = [(x + n[0] * mid) / q + box[0], (y + n[1] * mid) / q + box[1]];
    // straight below, once we have come to rest, and a touch inwards
    const come = poseAt(5).gone;
    const below = (onRib(...tie)[0] * FAR[s.rib] * (s.far - come)) / (FAR[s.rib] - come);
    return { ...s, tie, x: below * 0.97, rope: makeRope(15) };
  });
  const tied = (p: Pose, s: Strand): Point => stand(p, ...onRib(...s.tie), FAR[s.rib]);
  const turnOf = (i: number) => ORDER.indexOf(i);
  /** Where the thread goes under. What it is tied to down there goes by, and it goes along. */
  const wet = (p: Pose, s: Strand, i: number): Point => {
    const from = TAUT[turnOf(i)] - 0.55;
    const since = Math.max(0, p.t - from);
    const pulled = 420 * since * since * 0.9 + 60 * since;
    const d = Math.max(0.02, s.far - p.gone);
    return [(s.x + 5 * Math.sin(p.t * 0.7 + i * 2) + pulled - p.x) / d, p.hy + p.high / d];
  };

  let clock = 0;
  const stepRopes = (t: number) => {
    const p = poseAt(t);
    strands.forEach((s, i) => {
      const r = s.rope;
      const a = tied(p, s);
      const cutAt = BREAK[turnOf(i)];
      const pullAt = TAUT[turnOf(i)];
      const b = t < cutAt ? wet(p, s, i) : null;
      if (!r.live) snapRope(r, a, b ?? a);
      if (b) {
        const gap = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const pulled = smooth(pullAt - 0.4, pullAt, t);
        if (t - STEP < pullAt && t >= pullAt) r.hit = 8;
        if (pulled >= 1) r.hit = Math.max(r.hit, 1.6 * part(t, pullAt, cutAt));
        r.hit *= Math.exp(-STEP * 4);
        const wind = gustAt(t);
        const hold = (q: Float64Array) => {
          for (let j = 1; j < r.n - 1; j++) {
            // blown a little to the left, as the rain is
            q[j * 4] -= (1 - pulled) * wind * 0.010 * (1 + 0.8 * Math.sin(t * 3.1 + j * 0.5 + i * 2)) * Math.sin((j / (r.n - 1)) * Math.PI);
            const e = j / (r.n - 1);
            q[j * 4] += (mix(a[0], b[0], e) - q[j * 4]) * 0.2 * pulled;
            q[j * 4 + 1] += (mix(a[1], b[1], e) - q[j * 4 + 1]) * 0.2 * pulled;
          }
        };
        stepRope(r, a, b, gap * mix(1.004 + 0.006 * chance(i + 3), 1.0006, pulled), STEP, { hold, weight: mix(0.8, 0.2, pulled), drag: 3.4 });
        r.b = b;
      } else {
        const end = (r.n - 1) * 4;
        const since = t - cutAt;
        if (since < STEP) {
          r.hit = 0;
          // it breaks at the water, and all that pull goes back up it
          for (let j = 1; j < r.n; j++) {
            const e = j / (r.n - 1);
            r.p[j * 4 + 2] = r.p[j * 4] + (r.p[j * 4] - a[0]) * 0.030 * e;
            r.p[j * 4 + 3] = r.p[j * 4 + 1] + (r.p[j * 4 + 1] - a[1]) * 0.034 * e + (1.6 + 1.2 * Math.sin(j * 1.7 + i)) * e;
          }
          r.b = [r.p[end], r.p[end + 1]];
        }
        const whole = r.b ? Math.hypot(r.b[0] - a[0], r.b[1] - a[1]) : 200;
        stepRope(r, a, null, whole * mix(0.92, 0.62, chance(i + 8)), STEP, { weight: 1, drag: 1.3 });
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

  // dark clouds pass over the hole, then something passes over us
  const beamAt = (t: number) => 0.80 + 0.20 * Math.sin(t * 1.25 + 0.6) * Math.sin(t * 0.47 + 1.4) - 0.48 * smooth(COMES + 0.3, COVERS, t);
  const redAt = (t: number) => smooth(TITLE_BURNS[0], TITLE_BURNS[1] + 0.3, t) * (1 - smooth(UNDER, COVERS, t));

  /** One standing picture. Upside down (`mirrored`) it is folded over the line where it meets the water. */
  const plate = (p: Pose, t: WebGLTexture, corners: [Point, Point], far: number, set: Record<string, number>, mirrored: boolean) => {
    const [x0, y0] = stand(p, ...corners[0], far);
    const [x1, y1] = stand(p, ...corners[1], far);
    const foot = waterAt(p, far);
    const program = use(programs.plate);
    bind(program, { map: t });
    program.set({ isHall: 0, foot, shade: 1, fog: 0, red: 0, soft: -0.5, beam: beamAt(p.t), mirrored: mirrored ? 1 : 0, ...set });
    send(new Float32Array([[x0, y0, 0, 0], [x1, y0, 1, 0], [x0, y1, 0, 1], [x1, y1, 1, 1]].flat()), 2, 2, gl.TRIANGLE_STRIP);
  };

  const drawHall = (p: Pose, mirrored: boolean) => {
    const w = 1280 * 1.02;
    const h = (w * hall.height) / hall.width;
    const foot = HORIZON + HIGH / HALL_FAR;
    const top = foot - h * HALL_FOOT;
    // it is wide enough: what lies beyond its edges is black
    plate(p, tex.hall, [[-w / 2, top], [w / 2, top + h]], HALL_FAR, { isHall: 1, shade: mix(0.75, 1, smooth(0, 3, p.t)) }, mirrored);
  };
  const drawRib = (p: Pose, i: number, mirrored: boolean) => {
    const d = FAR[i] - p.gone;
    if (d < 0.09) return;
    const [a, b, c, e] = BOX[i];
    // the nearest are only shapes against the light, and go soft as they pass the eye
    const near = smooth(0.95, 0.3, d);
    plate(p, tex.ribs[i], [onRib(a, b), onRib(c, e)], FAR[i], {
      shade: mix(mix(0.92, 0.5, near), 0.05, smooth(0.4, 0.12, d)),
      fog: 0.42 * smooth(1.1, 2.3, d),
      red: redAt(p.t) * (i > 3 ? 1 : 0.4),
      soft: mix(-0.6, 3.5, smooth(0.5, 0.12, d)),
    }, mirrored);
  };

  const flushThreads = () => {
    if (!mesh.n) return;
    const program = use(programs.thread);
    program.set({ gold: 0 });
    send(mesh.data.slice(0, mesh.n), 2, 4, gl.TRIANGLES);
    mesh.n = 0;
  };
  const drawThreads = (p: Pose, rib: number, mirrored: boolean) => {
    const px = (s: Strand) => 2.3 / Math.max(0.3, FAR[s.rib] - p.gone) * 0.92;
    strands.forEach((s, i) => {
      if (s.rib !== rib || !s.rope.live || FAR[rib] - p.gone < 0.2) return;
      const w = px(s);
      const line = ropeLine(s.rope, p.t).map((q) => [q[0], q[1], 0.40 + s.rope.hit * 0.03, 1, 1]);
      if (mirrored) {
        const foot = waterAt(p, s.far);
        strip(line.map((q) => [q[0], 2 * foot - q[1], 0.3, 1, 1]), w * 1.2, 0.3);
        return;
      }
      strip(line, w * 1.8, DARK, 0.4, 2, 3);
      strip(line, w, 0.4);
      const m = bones[rib];
      const box = BOX[rib];
      const q = m.w / (box[2] - box[0]);
      const to = (x: number, y: number) => stand(p, ...onRib(x / q + box[0], y / q + box[1]), FAR[rib]);
      const per = (q / R) * ((FAR[rib] - p.gone) / FAR[rib]);
      const c: Point = [(s.tie[0] - box[0]) * q, (s.tie[1] - box[1]) * q];
      coil({ m, c, ax: s.ax, to, per, wd: w, turns: 4, seed: i * 3 + 1, lit: 0.36 });
      const at = tied(p, s);
      knot(at, w * 0.85, Math.atan2(s.ax[0], -s.ax[1]) + Math.PI, 1, p.t, i * 1.7, 2.5);
    });
    flushThreads();
  };

  // ---------- small things ----------
  const drawMotes = (p: Pose) => {
    const out: number[] = [];
    const t = p.t;
    // dust turning in the shaft
    for (let i = 0; i < 70; i++) {
      const life = (chance(i + 7) + t * (0.018 + 0.03 * chance(i + 40))) % 1;
      const far = mix(1.5, 7, chance(i + 90));
      const [x, y] = stand(p, (chance(i + 20) - 0.5) * 270 + 14 * Math.sin(t * 0.6 + i), mix(-330, 30, life), far + 1);
      if (y < waterAt(p, far + 1) - 4) out.push(x, y, 2.2 + 3.5 * chance(i + 3), 0.34 * Math.sin(life * Math.PI) * beamAt(t));
    }
    // water: it lets go of the bone, falls, and a few beads jump up where it lands
    for (const [i, d] of DROPS.entries()) {
      const far = d.far + AWAY;
      const depth = Math.max(0.05, far - p.gone);
      const x = (d.x - p.x) / depth;
      const y1 = p.hy + p.high / depth;
      const fall = d.at - t;
      if (fall > 0 && fall < 0.62) {
        const y = y1 - ((0.62 * 0.62 - (0.62 - fall) * (0.62 - fall)) * 1450) / depth;
        out.push(x, y, (13 + 12 * (0.62 - fall)) * d.size / depth + 5, -0.75);
      }
      const since = t - d.at;
      if (since > 0 && since < 0.5) {
        for (let k = 0; k < 9; k++) {
          const s = chance(i * 9 + k);
          const up = (150 + 210 * chance(k + i * 5 + 2)) * d.size;
          const h = up * since - 760 * since * since;
          if (h > 0) out.push(x + ((s - 0.5) * 190 * d.size * since) / depth, y1 - h / depth, (2 + 2.4 * chance(k + 60)) * d.size / Math.sqrt(depth), 0.7);
        }
      }
    }
    // air let out in the dark
    if (t > CLOSES - 0.05) {
      for (let i = 0; i < 60; i++) {
        const born = CLOSES - 0.05 + 0.7 * chance(i + 300) * chance(i + 301);
        const age = t - born;
        if (age < 0) continue;
        const x = (chance(i + 310) - 0.5) * 900 + 16 * Math.sin(age * 9 + i);
        const y = 380 - chance(i + 320) * 260 - age * (300 + 420 * chance(i + 330)) + 180 * age * age;
        out.push(x, y, 3 + 9 * chance(i + 340) * chance(i + 341), 0.42 * Math.exp(-age * 1.7));
      }
    }
    if (!out.length) return;
    use(programs.mote);
    send(new Float32Array(out), 4, 0, gl.POINTS);
  };

  const drawRain = (p: Pose) => {
    const t = p.t;
    const beam = beamAt(t);
    const fade = 1 - smooth(CLOSES - 0.35, CLOSES, t);
    const lit = (x: number) => fade * (0.42 + 0.85 * beam * Math.exp(-((x / 330) ** 2)));
    use(programs.rain);
    send(rainStreaks(t, [
      { count: 90, speed: 620, long: 26, wide: 0.8, alpha: 0.30, floor: waterAt(p, 5) },
      { count: 60, speed: 900, long: 42, wide: 1.1, alpha: 0.34, floor: waterAt(p, 2.4) },
      { count: 22, speed: 1350, long: 74, wide: 1.6, alpha: 0.36, floor: 400 },
    ], halfWidth, 0.10 + 0.07 * gustAt(t), lit), 4, 0, gl.TRIANGLES);
  };

  const drawWater = (p: Pose) => {
    const t = p.t;
    const q = use(programs.water);
    bind(q, { mirror, title: tex.title, bone: tex.ribs[1] });
    const drops = new Float32Array(24);
    DROPS.forEach((d, i) => drops.set([d.x, (d.far + AWAY) * DEEP, t - d.at, d.size], i * 4));
    gl.uniform4fv(q.at('drops'), drops);
    // the name is never whole until the rings have gone over it; whatever goes by breaks it for good
    let broke = 1 - smooth(TITLE_BURNS[0] + 0.1, TITLE_BURNS[1] + 0.05, t);
    for (const d of DROPS.slice(3)) if (t > d.at) broke += 0.34 * d.size * Math.exp(-(t - d.at) * 3.4) * smooth(0, 0.12, t - d.at);
    broke += 0.22 * smooth(COMES + 0.3, UNDER, t) ** 2 + 0.5 * part(t, UNDER, COVERS);
    const depth = 0.78;
    q.set({
      hy: p.hy, high: p.high, step_: p.gone, shore: waterAt(p, HALL_FAR),
      glow: t < TITLE_BURNS[0] ? 0 : mix(0.98, 0.84 + 0.05 * Math.sin(t * 2.9), part(t, TITLE_BURNS[1], TITLE_BURNS[1] + 1)),
      lit: mix(0, 1.25, part(t, TITLE_BURNS[0], TITLE_BURNS[1])),
      broke, beam: beamAt(t), gust: gustAt(t),
      head: mix(-1050, 900, part(t, COMES, COVERS)) + 700 * Math.max(0, t - COVERS),
      bodyAt: (depth + AWAY + 0.05) * DEEP,
      word: [-p.x * 0.8, WORD.y + (p.hy + 112) * 0.6 + Math.sin(t * 1.3) * 1.5 + 130 * smooth(SINK, CLOSES, t), WORD.w, WORD.h],
    });
    fill();
  };

  const draw = (t: number) => {
    drawAt = t + 3;
    const p = poseAt(t);
    fitMirror();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 1);

    if (t < CLOSES + 0.35) {
      // first what the water will show
      gl.bindFramebuffer(gl.FRAMEBUFFER, glass);
      where = size;
      gl.viewport(0, 0, size[0], size[1]);
      gl.clear(gl.COLOR_BUFFER_BIT);
      drawHall(p, true);
      for (let i = 5; i >= 0; i--) {
        drawRib(p, i, true);
        drawThreads(p, i, true);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      where = [canvas.width, canvas.height];
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      drawHall(p, false);
      drawWater(p);
      for (let i = 5; i >= 0; i--) {
        drawRib(p, i, false);
        drawThreads(p, i, false);
        if (i === 5) drawMotes(p);
      }
      drawRain(p);
    } else {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    if (t > CLOSES - 0.3) {
      const under = use(programs.under);
      bind(under, { bone: tex.ribs[1] });
      under.set({ line: mix(430, -460, smooth(CLOSES - 0.22, CLOSES + 0.16, t)), sunk: part(t, CLOSES, DARK_AT), pass: part(t, CLOSES - 0.1, DARK_AT + 0.1) });
      fill();
      drawMotes(p);
    }
    gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR);
    use(programs.finish).set({ fade: smooth(0, 1.1, t) * (1 - smooth(DARK_AT - 0.55, DARK_AT, t)) });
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
