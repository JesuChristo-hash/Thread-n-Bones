/**
 * The map as a place: the act's own ground, seen from behind the pawn, with its boss waiting at the end of it.
 * Ways are threads strung from nail to nail, red where one may go. The Ossifex's hand moves the pawn.
 */
import type { ActMapData, MapNode } from '../../data/mapGenerator';
import { chance, clamp, loadImage, mix, openStage, part, pictureOf, Program, rainStreaks, smooth } from '../cutscene/sceneKit';
import { DARK, makeRope, mesh, ropeLine, snapRope, stepRope, strip, type Point, type StripPoint } from '../title/titleRig';
import { ROAD_BOSSES, ROAD_LOOKS, type RoadBoss, type RoadLook } from './roadLook';
import { ROAD_SHADERS } from './roadShaders';
import { ARRIVE, backAt, openAt, RETURN, ROW, rowTimes, settle, WALK } from './roadTimes';

const FOC = 780;
const LANE = 0.182; // the road's units to one of the map's hundredths across
const BACK = 10.4;
const HIGH = 7.2;
const DOWN = 0.245;
const TIE = 0.3;
const FRONT = 0.52;
const HALF_H = 360;
const TALL = 1.95; // a full figure; every figure's picture is FULL high at that size
const FULL = 372;

interface Pose { x: number; h: number; z: number; a: number }
interface Place { node: MapNode; art: string; x: number; z: number; stand: number; vs: number; fall: number; vf: number; open: number; hover: number; dead: number; side: number }
interface Way { a: Place; b: Place; grow: number; open: number; soak: number; dead: number; ring: number }
interface Thing { tex: string; x: number; z: number; tall: number; lean: number; sink: number; flip: boolean; amb: number; seed: number }
interface Mote { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; hot: number }

export type Weather = 'full' | 'light' | 'none';
export type RoadCue = 'thud' | 'land' | 'open' | 'fall' | 'flash' | 'hand' | 'lift';
export interface Road {
  /** Lays out a map. `how`: after a cutscene, back from somewhere, or simply there. `hidden`: places whose nature may not be seen */
  enter: (map: ActMapData, how: 'arrive' | 'return' | 'stand', hidden?: Set<string>) => void;
  /** Where the pawn stands */
  at: () => string | null;
  walk: (id: string) => void;
  hover: (id: string | null) => void;
  look: (by: number) => void;
  survey: (on: boolean) => void;
  isSurvey: () => boolean;
  skip: () => void;
  busy: () => boolean;
  probe: () => number[];
  /** Before the pawn is set down there is nothing to press */
  arriving: () => boolean;
  pick: (x: number, y: number) => string | null;
  spotOf: (id: string) => { x: number; y: number; top: number; k: number; shown: number } | null;
  open: () => string[];
  tag: (at: { x: number; y: number; angle: number; half: number } | null) => void;
  step: (dt: number) => void;
  draw: () => void;
  setHalfWidth: (half: number) => void;
  /** 'light': half the rain and embers, no lightning of its own. 'none': nothing drifts, so nothing need be drawn while `moving` says no. */
  setWeather: (much: Weather) => void;
  moving: () => boolean;
  /** How long this machine takes to draw it now, in milliseconds */
  pace: () => number;
  destroy: () => void;
}

export async function createRoad({ canvas, art, onCue, onArrived, halfWidth: first = 640 }: {
  canvas: HTMLCanvasElement;
  art: Record<string, string>;
  onCue?: (cue: RoadCue, i?: number) => void;
  /** The pawn stands on its new place and the landing has been seen */
  onArrived?: (id: string) => void;
  halfWidth?: number;
}): Promise<Road> {
  const gl = openStage(canvas);
  const picture = pictureOf(gl);
  const programs = Object.fromEntries(Object.entries(ROAD_SHADERS).map(([k, s]) => [k, new Program(gl, s.v, s.f)])) as Record<keyof typeof ROAD_SHADERS, Program>;
  const tex: Record<string, { t: WebGLTexture; w: number; h: number }> = {};
  await Promise.all(Object.keys(art).map(async (name) => {
    const image = await loadImage(art[name]);
    const t = picture(image);
    if (name.startsWith('fullbg')) for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.MIRRORED_REPEAT);
    tex[name] = { t, w: image.width, h: image.height };
  }));
  // an iron nail, driven in a little askew
  {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 160;
    const x = c.getContext('2d')!;
    const iron = x.createLinearGradient(20, 0, 44, 0);
    iron.addColorStop(0, '#8d8a86'); iron.addColorStop(0.35, '#5a5754'); iron.addColorStop(1, '#1d1b1b');
    x.lineJoin = 'round'; x.lineWidth = 7; x.strokeStyle = '#080606';
    x.beginPath(); x.moveTo(24, 22); x.lineTo(40, 22); x.lineTo(37, 156); x.lineTo(28, 156); x.closePath(); x.stroke(); x.fillStyle = iron; x.fill();
    x.beginPath(); x.ellipse(32, 18, 21, 9.5, -0.1, 0, 7); x.stroke(); x.fillStyle = '#7b7773'; x.fill();
    x.beginPath(); x.ellipse(29, 15, 12, 4.5, -0.1, 0, 7); x.fillStyle = '#a9a49d'; x.fill();
    tex.nail = { t: picture(c), w: 64, h: 160 };
  }

  let halfWidth = first;
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const scratch = gl.createBuffer();
  const send = (data: Float32Array, one: number, two: number, kind: number) => {
    if (!data.length) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, scratch);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    const each = one + two;
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, one, gl.FLOAT, false, each * 4, 0);
    if (two) {
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, two, gl.FLOAT, false, each * 4, one * 4);
    } else gl.disableVertexAttribArray(1);
    gl.drawArrays(kind, 0, data.length / each);
  };
  const fill = () => {
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(0);
    gl.disableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // ---------- the state of the road ----------
  let map: ActMapData | null = null;
  let look: RoadLook = ROAD_LOOKS[1];
  let boss = ROAD_BOSSES.Zealot;
  let places: Place[] = [];
  let ways: Way[] = [];
  let things: Thing[] = [];
  let rows = 1;
  let times: number[] = [];
  let mode: 'arrive' | 'return' | 'walk' | 'rest' = 'rest';
  let at = 0; // seconds into the mode
  let clock = 0;
  let air = 0; // the same for what only drifts, which may stand still
  let weather: Weather = 'full';
  let cam: Pose = { x: 0, h: HIGH, z: -BACK, a: DOWN };
  let ahead = 0;
  let aheadTo = 0;
  let sv = 0;
  let svTo = 0;
  let zs = 1;
  let xs = 1;
  let bossTall = 5; // as last drawn: his name and the pointer go by it
  let yaw: [number, number, number] = [1, 0, 0]; // how far the road is turned to lie across the stage: cos, sin, and about where
  let loose = 0; // the threads: 0 tied to the pawn, 1 let go
  let flash = 0;
  let nextFlash = 5;
  let shown = 1;
  let shake = 0;
  let hovered: string | null = null;
  let going: { from: Place; to: Place } | null = null;
  let lit = 1;
  let handOn = 0;
  let cues = new Set<string>();
  let motes: Mote[] = [];
  const pawn = { x: 0, y: 0, z: 0, lean: 0, on: 1 };
  const strings = [makeRope(10), makeRope(10), makeRope(10)];
  let tagAt: { x: number; y: number; angle: number; half: number } | null = null;
  const tagRopes = [makeRope(12), makeRope(12)];

  const cue = (name: string, what: RoadCue, i?: number) => {
    if (cues.has(name)) return;
    cues.add(name);
    onCue?.(what, i);
  };
  const place = (id: string) => places.find((p) => p.node.id === id);
  const here = () => place(map!.currentNodeId) ?? places[0];
  const last = () => places.find((p) => p.node.type === 'boss') ?? places[places.length - 1];
  /** The stone the road set out from. It comes up where the pawn stood once the pawn has left, never before. */
  const isUnleft = (p: Place) => p.node.type === 'start' && p.node.id === map!.currentNodeId;
  const nextOf = (p: Place) => p.node.nextIds.map((id) => place(id)!).filter(Boolean);

  // ---------- the eye ----------
  const roadPose = (x: number, z: number): Pose => ({ x: x * 0.42, h: HIGH, z: z - BACK, a: DOWN });
  /** In the view of the whole road it lies from left to right: how much room a row and the lanes get there */
  const flat = () => clamp(38.6 / ((rows - 1) * ROW), 0.3, 1.55);
  const middle = (z: number) => ((rows - 1) * ROW * z) / 2;
  const skyPose = (): Pose => {
    const a = 1.12;
    const mid = middle(zs) - 0.6;
    const d = 28.5;
    return { x: 0, h: d * Math.sin(a), z: mid - d * Math.cos(a) - 0.6, a };
  };
  const blend = (p: Pose, q: Pose, e: number): Pose => ({ x: mix(p.x, q.x, e), h: mix(p.h, q.h, e), z: mix(p.z, q.z, e), a: mix(p.a, q.a, e) });
  /** From the road to the ground as the eye has it: spread, and turned */
  const seenAt = (x: number, z: number): [number, number] => {
    const [c, s, p] = yaw;
    const [a, b] = [x * xs, z * zs - p];
    return [c * a + s * b, p - s * a + c * b];
  };
  /** So far to the right and further off, as the eye has it */
  const beside = (x: number, z: number, right: number, off: number): [number, number] => [x + (yaw[0] * right - yaw[1] * off) / xs, z + (yaw[1] * right + yaw[0] * off) / zs];
  const proj = (x: number, y: number, z: number): [number, number, number] => {
    const [vx, vz] = seenAt(x, z);
    const ry = y - cam.h;
    const rz = vz - cam.z;
    const s = Math.sin(cam.a);
    const c = Math.cos(cam.a);
    const depth = Math.max(0.05, rz * c - ry * s);
    const k = FOC / depth;
    return [(vx - cam.x) * k + shake * 5 * Math.sin(clock * 71), -(ry * c + rz * s) * k + shake * 7 * Math.sin(clock * 57), k];
  };
  const wide = () => mix(1, clamp((ROW * flat() * 0.98) / TALL, 0.9, 1.7), settle(sv));
  /** A figure's own size on the road */
  const sizeOf = (name: string): [number, number] => { const t = tex[name]; const u = (TALL * wide()) / FULL; return [t.w * u, t.h * u]; };

  // ---------- laying it out ----------
  const refresh = (now: boolean) => {
    if (!map) return;
    const me = here();
    const reach = new Set<string>([me.node.id]);
    for (const p of places) if (reach.has(p.node.id)) for (const id of p.node.nextIds) reach.add(id);
    const visited = new Set(map.visitedNodeIds);
    for (const p of places) {
      p.dead = reach.has(p.node.id) || visited.has(p.node.id) ? 0 : 1;
      if (now) p.open = 0;
    }
    for (const w of ways) {
      const i = map.visitedNodeIds.indexOf(w.a.node.id);
      w.soak = i >= 0 && map.visitedNodeIds[i + 1] === w.b.node.id ? 1 : 0;
      if (now) {
        w.dead = !w.soak && !(reach.has(w.a.node.id) && reach.has(w.b.node.id)) ? 1 : 0;
        w.open = 0;
      }
    }
  };
  const enter: Road['enter'] = (data, how, hidden) => {
    map = data;
    look = ROAD_LOOKS[data.act] ?? ROAD_LOOKS[1];
    boss = ROAD_BOSSES[data.bossType as RoadBoss];
    rows = data.rows;
    times = rowTimes(rows);
    const y0 = data.nodes[0].y;
    const y1 = data.nodes[data.nodes.length - 1].y;
    places = data.nodes.map((node) => ({
      node,
      art: hidden?.has(node.id) ? 'unknown' : node.type,
      x: (node.x - 50) * LANE,
      z: ((y0 - node.y) / (y0 - y1)) * (rows - 1) * ROW,
      stand: how === 'arrive' || isUnleft({ node } as Place) ? 0 : 1, vs: 0, fall: 0, vf: 0, open: 0, hover: 0, dead: 0,
      side: node.x < 50 ? -1 : 1,
    }));
    ways = places.flatMap((a) => nextOf(a).map((b) => ({ a, b, grow: how === 'arrive' ? 0 : 1, open: 0, soak: 0, dead: 0, ring: 0 })));
    const been = new Set(data.visitedNodeIds.slice(1));
    for (const p of places) if (been.has(p.node.id) && !(how === 'return' && p.node.id === data.currentNodeId)) p.fall = 1;
    refresh(true);
    things = [];
    const end = (rows - 1) * ROW;
    look.beside.forEach((b, n) => {
      const gap = ROW * b.every;
      for (let i = 0, z = -4 + gap * 0.5; z < end + 4; i++, z += gap) {
        const seed = n * 57 + i * 3 + data.act * 211;
        const side = b.over ? 0 : (i + n) % 2 ? 1 : -1;
        const name = b.art === 'rib' ? ['rib2', 'rib3', 'rib5'][i % 3] : b.art;
        if (!tex[name] || (b.over && z > end - 5)) continue; // the arches end before him, or their thick of bone hides whoever waits there
        things.push({
          tex: name, x: side * mix(b.from, b.to, chance(seed)), z: b.over ? z : z + (chance(seed + 1) - 0.5) * gap * 0.6,
          tall: b.tall * (b.over ? 1 : 0.8 + 0.4 * chance(seed + 2)), lean: (b.lean ?? 0) + (b.over ? 0 : (chance(seed + 3) - 0.5) * 0.16), sink: b.sink ?? 0,
          flip: !b.over && side < 0, amb: b.amb ?? 1, seed,
        });
      }
    });
    things.sort((p, q) => q.z - p.z);
    const me = here();
    Object.assign(pawn, { x: me.x, y: 0, z: me.z - 0.2, lean: 0, on: how === 'arrive' ? 0 : 1 });
    mode = how === 'stand' ? 'rest' : how;
    at = 0;
    ahead = aheadTo = sv = svTo = 0;
    zs = xs = 1;
    yaw = [1, 0, 0];
    loose = how === 'arrive' ? 0 : 1;
    cues = new Set();
    going = null;
    hovered = null;
    motes = [];
    handOn = 0;
    lit = how === 'arrive' ? 0 : 1;
    shown = how === 'stand' ? 1 : 0;
    flash = 0;
    nextFlash = clock + 7;
    for (const r of [...strings, ...tagRopes]) r.live = false;
    if (how === 'stand') { cam = roadPose(me.x, me.z); lightUp(9); }
  };
  /** The ways on, one after the other */
  const lightUp = (since: number) => {
    const next = nextOf(here());
    next.forEach((p, i) => {
      if (since < openAt(0, i)) return;
      if (p.node.type !== 'boss' || next.length === 1) cue(`open${i}`, 'open', i);
      for (const w of ways) if (w.a === here() && w.b === p && !w.open) { w.open = 0.01; w.ring = 1; }
      p.open = Math.max(p.open, 0.01);
    });
  };
  const dust = (x: number, y: number, z: number, n: number, hot = 0) => {
    const [sx, sy, k] = proj(x, y, z);
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (1 + chance(clock * 60 + i));
      const v = (40 + 130 * chance(i * 7 + clock)) * (k / 70);
      motes.push({ x: sx + Math.cos(a) * k * 0.45, y: sy + Math.sin(a) * k * 0.08, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.42 - 12, life: 0, max: 0.35 + 0.4 * chance(i + 31), size: (1.2 + 2.6 * chance(i + 13)) * (k / 70), hot });
    }
  };

  const walk: Road['walk'] = (id) => {
    if (!map || mode !== 'rest') return;
    const to = place(id);
    if (!to || !here().node.nextIds.includes(id)) return;
    going = { from: here(), to };
    mode = 'walk';
    at = 0;
    aheadTo = 0;
    svTo = 0;
    cues = new Set();
    onCue?.('hand');
  };
  const endWalk = () => {
    if (!map || !going) return;
    map = { ...map, currentNodeId: going.to.node.id, visitedNodeIds: [...map.visitedNodeIds, going.to.node.id] };
    const id = going.to.node.id;
    if (going.from.stand === 0) going.from.stand = 0.7;
    going = null;
    mode = 'rest';
    refresh(false);
    onArrived?.(id);
  };
  const skip = () => {
    if (mode === 'arrive') at = Math.max(at, ARRIVE.end);
    else if (mode === 'return') at = Math.max(at, RETURN.end);
    else if (mode === 'walk') at = Math.max(at, WALK.end);
  };

  // ---------- time ----------
  const step = (dt: number) => {
    if (!map) return;
    clock += dt;
    if (weather !== 'none') air += dt;
    at += dt;
    const towards = (v: number, to: number, rate: number) => v + (to - v) * (1 - Math.exp(-rate * dt));
    const me = here();
    ahead = towards(ahead, aheadTo, 9);
    sv = clamp(sv + (svTo > sv ? 1 : -1) * Math.min(Math.abs(svTo - sv), dt * 1.35));
    shake = towards(shake, 0, 11);
    flash = towards(flash, 0, flash > 0.4 ? 9 : 4.2);
    if (look.storm && weather === 'full' && clock > nextFlash) {
      nextFlash = clock + 6 + 7 * chance(Math.floor(clock));
      flash = 1;
      onCue?.('flash');
    }

    if (mode === 'arrive') {
      const t = at;
      shown = smooth(0.0, 0.55, t);
      if (t > 0.3) { if (!cues.has('hello')) flash = look.storm ? 1.2 : 0.5; cue('hello', 'flash', 0); }
      times.forEach((when, r) => { if (t >= when) for (const p of places) if (p.node.row === r && p.stand === 0 && !isUnleft(p)) { p.stand = 0.001; p.vs = 0; } });
      for (const w of ways) w.grow = clamp((t - (times[w.a.node.row] - 0.10)) / 0.2);
      lit = smooth(ARRIVE.hand - 0.2, ARRIVE.set, t);
      const down = part(t, ARRIVE.hand, ARRIVE.set);
      pawn.on = t > ARRIVE.hand ? 1 : 0;
      pawn.y = 5.2 * (1 - down) ** 1.6 * (down < 1 ? 1 : 0);
      pawn.lean = 0.14 * Math.sin(t * 9) * (1 - down);
      handOn = t < ARRIVE.set ? smooth(ARRIVE.hand - 0.1, ARRIVE.hand + 0.12, t) : 1 - smooth(ARRIVE.set + 0.1, ARRIVE.end, t);
      loose = part(t, ARRIVE.set + 0.03, ARRIVE.set + 0.36);
      if (t >= ARRIVE.set && !cues.has('set')) { cue('set', 'land'); shake = 0.7; dust(pawn.x, 0, pawn.z, 16); }
      if (t >= ARRIVE.open) lightUp(t - ARRIVE.open);
      const far = (rows - 1) * ROW;
      const low: Pose = { x: 0, h: 1.75, z: far - 15 + 0.5 * smooth(0, ARRIVE.look, t), a: -0.10 };
      const e = backAt(t);
      cam = blend(low, roadPose(me.x, me.z), e);
      cam.a = mix(-0.10, DOWN, settle(part(e, 0.0, 0.62)));
      cam.h = mix(1.75, HIGH, settle(part(e, 0.0, 0.7))) + 1.7 * Math.sin(Math.PI * e);
      if (t >= ARRIVE.end) {
        for (const p of places) if (p.stand === 0 && !isUnleft(p)) p.stand = 0.7;
        for (const w of ways) w.grow = 1;
        lightUp(9);
        pawn.y = pawn.lean = handOn = 0;
        pawn.on = lit = shown = 1;
        mode = 'rest';
      }
    } else if (mode === 'return') {
      const t = at;
      shown = smooth(0, 0.42, t);
      const e = settle(part(t, RETURN.back[0], RETURN.back[1]));
      cam = blend({ x: me.x * 0.92, h: 2.7, z: me.z - 5.3, a: 0.22 }, roadPose(me.x, me.z), e);
      if (t >= RETURN.fall && me.fall === 0 && me.node.type !== 'start') { me.fall = 0.02; me.vf = 0.4; }
      if (t >= RETURN.open) lightUp(t - RETURN.open);
      if (t >= RETURN.end) { mode = 'rest'; shown = 1; lightUp(9); if (me.fall === 0) me.fall = 0.02; }
    } else if (mode === 'walk' && going) {
      const t = at;
      const { from, to } = going;
      handOn = t < WALK.land ? smooth(0, WALK.hand, t) : 1 - smooth(WALK.land + 0.08, WALK.end + 0.24, t);
      loose = t < WALK.hand ? 1 - part(t, 0.04, WALK.hand) : part(t, WALK.land + 0.02, WALK.end - 0.04);
      if (t > WALK.lift) cue('lift', 'lift');
      if (from.node.type === 'start' && from.stand === 0 && t > WALK.lift + 0.16) { from.stand = 0.001; cue('stone', 'thud'); dust(from.x, 0, from.z, 8); }
      const e = part(t, WALK.lift, WALK.land);
      const go = settle(e);
      const before = pawn.x;
      pawn.x = mix(from.x, to.x, go);
      pawn.z = mix(from.z - 0.2, to.z - 1.02, go);
      pawn.y = 1.9 * Math.sin(Math.PI * Math.min(1, e ** 0.85)) ** 0.9 * (e < 1 ? 1 : 0);
      pawn.lean = clamp((before - pawn.x) / Math.max(dt, 0.004) * 0.035, -0.4, 0.4) + (e > 0 && e < 1 ? 0.07 * Math.sin(t * 17) : 0);
      const way = ways.find((w) => w.a === from && w.b === to);
      if (way) way.soak = go;
      for (const w of ways) if (w.a === from && w !== way && t > WALK.lift + 0.06 && w.dead === 0) { w.dead = 0.02; w.ring = 1; w.open = 0; }
      for (const p of places) if (p !== to && p.open > 0 && t > WALK.lift) p.open = 0;
      cam = blend(cam, roadPose(mix(from.x, to.x, go), mix(from.z, to.z, go)), 1 - Math.exp(-7 * dt));
      if (t >= WALK.land && !cues.has('land')) {
        cue('land', 'land');
        shake = to.node.type === 'boss' ? 1.6 : 0.9;
        pawn.y = pawn.lean = 0;
        to.hover = 1.4;
        dust(pawn.x, 0, pawn.z, 18);
      }
      if (t >= WALK.end) endWalk();
    } else {
      handOn = towards(handOn, 0, 7);
      loose = 1;
      const e = settle(sv);
      zs = mix(1, flat(), e);
      xs = mix(1, clamp(1.25 * (12 / rows) ** 0.35, 0.95, 1.4), e);
      yaw = [Math.cos((Math.PI / 2) * e), Math.sin((Math.PI / 2) * e), middle(zs) * e + me.z * (1 - e)];
      const road = roadPose(mix(me.x, 0, clamp(ahead / 9)), me.z + ahead);
      const to = blend(road, skyPose(), e);
      cam = e > 0 ? to : blend(cam, to, sv > 0 ? 1 : 1 - Math.exp(-12 * dt));
    }

    for (const p of places) {
      if (p.stand > 0 && (p.stand < 1 || p.vs !== 0)) { // it is thrown up, and rocks once
        p.vs += ((1 - p.stand) * 900 - p.vs * 34) * dt;
        p.stand += p.vs * dt;
        if (Math.abs(1 - p.stand) < 0.002 && Math.abs(p.vs) < 0.02) { p.stand = 1; p.vs = 0; }
      }
      if (p.fall > 0 && p.fall < 1) {
        p.vf += 16 * dt * (0.25 + p.fall);
        p.fall += p.vf * dt;
        if (p.fall >= 1) {
          if (p.vf > 1.2) { cue('fell', 'fall'); shake = 0.45; dust(p.x + p.side * 0.8, 0, p.z, 10); }
          p.fall = p.vf > 0.9 ? 0.99 : 1;
          p.vf *= -0.22;
        }
      }
      if (p.open > 0) p.open = towards(p.open, 1, 9);
      p.hover = towards(p.hover, hovered === p.node.id && mode === 'rest' ? 1 : 0, 14);
    }
    for (const w of ways) {
      if (w.open > 0) w.open = towards(w.open, 1, 11);
      if (w.dead > 0) w.dead = towards(w.dead, 1, 7);
      w.ring = towards(w.ring, w.b.hover > 0.5 && w.open > 0 && mode === 'rest' && weather !== 'none' ? 0.10 : 0, 3.4);
    }
    for (const m of motes) { m.life += dt; m.x += m.vx * dt; m.y += m.vy * dt; m.vx *= 1 - 2.6 * dt; m.vy *= 1 - 2.6 * dt; }
    motes = motes.filter((m) => m.life < m.max);

    // the hand's threads, and those the tag hangs from, in stage pixels
    const steps = Math.max(1, Math.min(6, Math.round(dt * 120)));
    if (handOn > 0.01) {
      strings.forEach((r, i) => {
        const [a, b] = [fingerAt(i), endAt(i)];
        if (!r.live) snapRope(r, a, b);
        for (let s = 0; s < steps; s++) stepRope(r, a, b, Math.hypot(a[0] - b[0], a[1] - b[1]) * (1.004 + 0.3 * loose), dt / steps, { weight: 0.7, drag: 5 });
      });
    } else for (const r of strings) r.live = false;
    if (tagAt) {
      tagRopes.forEach((r, i) => {
        const [a, b] = tagEnds(i);
        if (!r.live) snapRope(r, a, b);
        for (let s = 0; s < steps; s++) stepRope(r, a, b, Math.hypot(a[0] - b[0], a[1] - b[1]) * 1.002, dt / steps, { weight: 0.6, drag: 6 });
      });
    } else for (const r of tagRopes) r.live = false;
  };
  const tagEnds = (i: number): [Point, Point] => {
    const g = tagAt!;
    const s = i ? 1 : -1;
    const [c, n] = [Math.cos(g.angle), Math.sin(g.angle)];
    return [[g.x + s * (g.half + 10), -HALF_H - 24], [g.x + s * g.half * c, g.y + s * g.half * n]];
  };

  // ---------- drawing ----------
  const use = (p: Program) => {
    gl.useProgram(p.p);
    const [px, pz] = seenAt(pawn.x, pawn.z);
    p.set({
      res: [canvas.width, canvas.height], half_: [halfWidth, HALF_H], time: air,
      cam: [cam.x, cam.h, cam.z, zs], tilt: [Math.sin(cam.a), Math.cos(cam.a)], foc: FOC,
      fogc: [...look.fog, 1], moonc: look.moon, thick: [mix(look.thick[0], 60, settle(sv)), look.thick[1]],
      lamp: [px, pawn.y, pz, xs], turn: [...yaw, 0], lampOn: lit, flash: flash * (1 - 0.65 * settle(sv)),
    });
    return p;
  };
  const bind = (p: Program, names: Record<string, WebGLTexture>) => {
    Object.entries(names).forEach(([name, t], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(p.at(name), i);
    });
  };
  /** Four corners from where its foot stands: `up` is how much of its height it shows */
  const corners = (x: number, y: number, z: number, w: number, h: number, lean: number, up = 1, flip = false) => {
    const [sx, sy, k] = proj(x, y, z);
    const c = Math.cos(lean);
    const s = Math.sin(lean);
    const put = (u: number, v: number): Point => [sx + (u * c - v * s) * k, sy + (u * s + v * c) * k];
    const [l, r] = flip ? [w / 2, -w / 2] : [-w / 2, w / 2];
    return { p: [put(l, -h * up), put(r, -h * up), put(l, 0), put(r, 0)] as Point[], k, sx, sy };
  };
  const four = (p: Point[]) => send(new Float32Array([...p[0], 0, 0, ...p[1], 1, 0, ...p[2], 0, 1, ...p[3], 1, 1]), 2, 2, gl.TRIANGLE_STRIP);
  const seen = (p: Point[]) => p.some((q) => q[0] > -halfWidth - 60 && q[0] < halfWidth + 60) && p.some((q) => q[1] > -HALF_H - 60 && q[1] < HALF_H + 60);
  const hazeAt = (x: number, y: number, z: number) => {
    const [vx, vz] = seenAt(x, z);
    const d = Math.hypot(vx - cam.x, y - cam.h, vz - cam.z);
    return 1 - Math.exp(-((d / 1.2 / mix(look.thick[0], 60, settle(sv))) ** 1.7));
  };
  const lampAt = (x: number, z: number) => {
    const d = Math.hypot((x - pawn.x) * xs, (z - pawn.z) * zs);
    return lit / (1 + d * d * 0.085);
  };
  interface Light { amb?: number; lit?: number; rim?: number; glow?: number[]; base?: number[]; mist?: number; alpha?: number; fade?: [number, number] }
  const stand = (t: string, c: ReturnType<typeof corners>, x: number, z: number, o: Light = {}) => {
    if (!seen(c.p) || (o.alpha ?? 1) < 0.01) return;
    const p = use(programs.stand);
    bind(p, { map: tex[t].t });
    const [lx, ly] = proj(pawn.x, pawn.y + 1.2, pawn.z);
    const l = Math.hypot(lx - c.sx, ly - c.sy + 40) || 1;
    p.set({
      from: [(lx - c.sx) / l, (ly - c.sy + 40) / l], amb: o.amb ?? 0.42, lit: o.lit ?? lampAt(x, z), rim: o.rim ?? 0.5,
      glow: o.glow ?? [0, 0, 0, 0], base: o.base ?? [0, 0, 0, 0], mist: o.mist ?? hazeAt(x, 1, z), alpha: o.alpha ?? 1, fade: o.fade ?? [0, 0.1],
    });
    four(c.p);
  };
  /** Its shadow, thrown away from the pawn's light */
  const shadow = (t: string, x: number, z: number, w: number, h: number, up: number, dark: number) => {
    const dx = x - pawn.x;
    const dz = (z - pawn.z) * zs;
    const d = Math.hypot(dx, dz) || 1;
    const long = Math.min(2.2, 0.5 + d * 0.16) * h * up;
    const [ux, uz] = d < 0.8 ? [0.5, 0.8] : [dx / d, dz / d];
    const q = (s: number, far: number) => { const g = proj(x + (s * (w / 2)) / xs + ux * long * far, 0, z + (uz * long * far) / zs); return [g[0], g[1]] as Point; };
    const p = [q(-1, 1), q(1, 1), q(-1, 0), q(1, 0)];
    if (!seen(p)) return;
    const s = use(programs.shade);
    bind(s, { map: tex[t].t });
    s.set({ alpha: dark });
    four(p);
  };
  const pool = (x: number, z: number, r: number, glow: number[], ring: number) => {
    const a = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([u, v]) => { const g = proj(x + (u * r) / xs, 0.01, z + (v * r) / zs); return [g[0], g[1]] as Point; });
    if (!seen(a)) return;
    use(programs.pool).set({ glow, ring });
    four(a);
  };
  const threads = (dye: number[], shine: number[]) => {
    if (!mesh.n) return;
    const p = use(programs.thread);
    p.set({ dye: [...dye, 1], shine: [...shine, 1] });
    send(mesh.data.subarray(0, mesh.n), 2, 4, gl.TRIANGLES);
    mesh.n = 0;
  };
  const RED: [number[], number[]] = [[0.62, 0.030, 0.032], [0.62, 0.11, 0.09]];
  const HEMP: [number[], number[]] = [[0.78, 0.66, 0.50], [0.55, 0.48, 0.38]];

  const nailAt = (p: Place) => beside(p.x, p.z, 0, -FRONT);
  const wayLine = (w: Way): StripPoint[] => {
    const out: StripPoint[] = [];
    const N = 22;
    const [[ax, az], [bx, bz]] = [nailAt(w.a), nailAt(w.b)];
    const long = Math.hypot(bx - ax, bz - az);
    const [nx, nz] = [-(bz - az) / long, (bx - ax) / long];
    const sag = 0.05 + 0.10 * (1 - w.open) * (1 - w.soak) + 0.7 * w.dead;
    const seed = w.a.z * 3.1 + w.b.x * 7;
    for (let i = 0; i <= N; i++) {
      const t = 1 - w.grow + (w.grow * i) / N;
      const m = Math.sin(Math.PI * t);
      const curl = w.dead * m * (0.30 * Math.sin(t * 9 + seed) + 0.2 * Math.sin(t * 17 + seed * 2));
      const buzz = w.ring * 0.085 * (m * Math.cos(clock * 47) + 0.4 * Math.sin(2 * Math.PI * t) * Math.sin(clock * 83));
      const x = mix(ax, bx, t) + nx * (curl + buzz * 0.4);
      const z = mix(az, bz, t) + nz * curl;
      const y = Math.max(0.03, TIE - sag * 4 * t * (1 - t) + buzz);
      const [sx, sy, k] = proj(x, y, z);
      const haze = hazeAt(x, 0, z);
      const near = lampAt(x, z);
      out.push([sx, sy, clamp(-0.16 + 0.35 * settle(sv) + 1.0 * near + 0.24 * Math.sin(seed + t * 5), -0.5, 0.75), 1 - haze * 0.82, k * mix(1, 1.9, settle(sv)), t]);
    }
    return out;
  };
  const drawWays = (list: Way[]) => {
    const lines = list.filter((w) => w.grow > 0).map((w) => ({ w, line: wayLine(w) }));
    const width = 0.030 * mix(1, 1.35, settle(sv));
    const show = (line: StripPoint[], a: (t: number) => number) => line.map((p) => [p[0], p[1], p[2], p[3] * a(p[5]), p[4]]);
    for (const { w, line } of lines) strip(line.map((p) => [p[0], p[1] + 0.12 * p[4], p[2], p[3], p[4]]), width * 1.5, DARK, 0.5 * (1 - 0.5 * w.dead));
    for (const { w, line } of lines) strip(show(line, (t) => (1 - w.open) * (1 - 0.62 * w.dead) * (w.soak <= 0 ? 1 : t > w.soak ? 1 : 0)), width, 0.3, 0.95);
    threads(...HEMP);
    for (const { w, line } of lines) {
      if (w.open > 0.01 && !w.dead) strip(line, width * (1.25 + 0.35 * w.b.hover), 0.4, w.open);
      if (w.soak > 0) strip(show(line, (t) => 1 - smooth(w.soak - 0.02, w.soak + 0.02, t) * (w.soak < 1 ? 1 : 0)), width * 1.6, 0.4, 1);
    }
    threads(...RED);
  };
  const drawNail = (p: Place, up = clamp(p.stand)) => {
    if (up <= 0) return;
    const h = 0.62;
    const [x, z] = nailAt(p);
    const c = corners(x, 0, z, h * 0.4, h, 0.10 * p.side, up);
    stand('nail', c, x, z, { amb: 0.5, rim: 0.2 });
    const bound = map!.visitedNodeIds.includes(p.node.id) ? 1 : p.open;
    const [sx, sy, k] = proj(x, TIE, z);
    const haze = 1 - hazeAt(p.x, 0, z) * 0.93;
    if (k < 20) return;
    for (let j = 0; j < 3; j++) {
      const y = sy + (j - 1) * 0.062 * k;
      strip([[sx - 0.075 * k, y - 0.02 * k, 0.1, 0.6 * haze], [sx - 0.03 * k, y + 0.015 * k, 0.35, haze], [sx + 0.03 * k, y + 0.03 * k, 0.3, haze], [sx + 0.08 * k, y + 0.012 * k, -0.1, 0.6 * haze]], 0.036 * k, 0.3, p.dead ? 0.45 : 1);
    }
    threads(...(bound > 0.4 ? RED : HEMP));
  };
  const drawPlace = (p: Place) => {
    if (p.stand <= 0) { if (isUnleft(p)) drawNail(p, mode === 'arrive' ? clamp((at - times[0]) / 0.2) : 1); return; }
    if (p.node.type === 'start') {
      const [w, h] = sizeOf('start');
      pool(p.x, p.z, 0.95 * wide(), [0, 0, 0, 0.75 * clamp(p.stand)], 0);
      shadow('start', p.x, p.z, w, h, clamp(p.stand), 0.5);
      stand('start', corners(p.x, -0.05 * h, p.z, w, h, 0.03, clamp(p.stand, 0, 1.12)), p.x, p.z, { amb: 0.7 + 0.4 * settle(sv), rim: 0.6 });
      drawNail(p);
      return;
    }
    const type = p.art;
    const [w, h] = sizeOf(type).map((v) => v * (1 + 0.05 * p.hover));
    const been = p.fall > 0;
    const y = 0.07 * p.hover * p.open - 0.05 * h;
    const lean = p.side * (p.fall * 1.42) + (p.vs !== 0 ? (1 - p.stand) * 0.12 : 0);
    if (p.open > 0.02) pool(p.x, p.z, 1.45 * wide(), [0.62 + 0.25 * p.hover, 0.07, 0.035, 0.62 * p.open * (0.7 + 0.5 * p.hover)], 1);
    pool(p.x, p.z, 0.95 * wide(), [0, 0, 0, 0.75 * clamp(p.stand)], 0);
    if (!been) shadow(type, p.x, p.z, w, h, clamp(p.stand), 0.55 * (1 - p.dead * 0.5));
    const [fx, fz] = beside(p.x, p.z, p.side * p.fall * h * 0.30, 0);
    const c = corners(fx, y, fz, w, h, lean, clamp(p.stand, 0, 1.12));
    const done = been ? 0.62 * clamp(p.fall * 1.5) : 0;
    stand(type, c, p.x, p.z, {
      amb: mix(0.98, 0.34, Math.max(p.dead, done)) + 0.25 * p.open + settle(sv) * 0.75 * (1 - p.dead * 0.8),
      lit: lampAt(p.x, p.z) * mix(1, 0.4, Math.max(done, p.dead * 0.7)),
      rim: mix(0.75, 0.22, Math.max(p.dead, done)),
      glow: [1, 0.36, 0.16, p.open * (0.16 + 0.42 * p.hover) * (0.92 + 0.08 * Math.sin(air * 2.2 + p.x))],
      base: [0.42, 0.40, 0.39, Math.max(done, p.dead * 0.5)],
    });
    drawNail(p);
  };
  const drawBoss = () => {
    const p = last();
    if (p.stand <= 0) return;
    const e = settle(sv);
    if (e > 0.35) { // seen whole, the road ends in his own figure
      const [w, h] = sizeOf(boss.figure).map((v) => v * 1.55 * (1 + 0.05 * p.hover));
      const on = smooth(0.4, 0.75, e);
      pool(p.x, p.z, 1.3 * wide(), [0, 0, 0, 0.8 * on], 0);
      if (p.open > 0.02) pool(p.x, p.z, 2 * wide(), [0.75, 0.07, 0.035, 0.6 * p.open * on], 1);
      stand(boss.figure, corners(p.x, -0.04 * h, p.z, w, h, 0), p.x, p.z, { amb: 1.55, rim: 1, alpha: on, glow: [...boss.glow, 0.10 + 0.3 * p.hover] });
      drawNail(p);
    }
    const there = 1 - smooth(0.05, 0.35, e);
    if (there <= 0) return;
    const d = Math.max(1, seenAt(p.x, p.z)[1] - cam.z);
    // he is never let shrink to nothing: from further off he only seems larger
    const [, by, bk] = proj(p.x, 0, p.z + 0.4);
    // and he always fits: under what hangs over the road, and, once the eye is up, under the top of the stage. All of it follows from
    // where the eye is and nothing from what is going on, or he would jump when an arrival ends
    const own = Math.min(boss.tall * Math.max(1, d / 24) ** 0.92, look.roof ?? 99);
    const h = mix(own, Math.min(own, Math.max(4, (by + HALF_H - (look.brow ?? 12)) / bk)), smooth(2.5, 6.4, cam.h)) * clamp(p.stand, 0, 1.03);
    bossTall = h;
    const t = tex[boss.art];
    const near = 1 - smooth(9, 34, d);
    const breath = 1 + 0.004 * Math.sin(air * 1.1);
    pool(p.x, p.z, h * 0.42, [0, 0, 0, 0.8 * there], 0);
    const c = corners(p.x, -0.02 * h, p.z + 0.4, (h * breath * t.w) / t.h, h * breath, 0.006 * Math.sin(air * 0.7));
    const mist = hazeAt(p.x, 2, p.z);
    stand(boss.art, c, p.x, p.z, {
      amb: 1.07 + (look.roof ? 0.55 : 0.12) * (1 - near), lit: lampAt(p.x, p.z) * 1.2, rim: 1.1 + 0.5 * p.hover, mist: mist * (look.roof ? 0.16 : 0.34), alpha: there,
      glow: [...boss.glow, 0.10 + 0.24 * p.open + 0.30 * p.hover], fade: boss.art === 'lordarms' ? [0.6, 0.12] : [0.85 * (1 - 0.7 * near), 0.26],
    });
    if (p.open > 0.02) pool(p.x, p.z - 0.6, 2.6, [0.75, 0.07, 0.035, 0.6 * p.open], 1);
    if (e <= 0.35) drawNail(p);
  };
  const drawThing = (g: Thing) => {
    const e = settle(sv);
    const depth = seenAt(g.x, g.z)[1] - cam.z;
    const over = g.x === 0;
    const near = over ? smooth(6, 10.5, depth) : smooth(1.2, 3.4, depth);
    const alpha = near * (1 - smooth(0.04, 0.34, e));
    if (alpha < 0.01 || depth > 70) return;
    const t = tex[g.tex];
    const w = (g.tall * t.w) / t.h;
    if (!over) shadow(g.tex, g.x, g.z, w * 0.8, g.tall, 1, 0.4 * alpha);
    if (over) for (const s of [-1, 1]) pool(s * w * 0.40, g.z, 1.3, [0, 0, 0, 0.7 * alpha], 0);
    stand(g.tex, corners(g.x, -g.sink * g.tall, g.z, w, g.tall, g.flip ? -g.lean : g.lean, 1, g.flip), g.x, g.z, { amb: 0.46 * g.amb, lit: lampAt(g.x, g.z) * 0.8, rim: 0.65, alpha, fade: [1, Math.max(0.05, g.sink * 0.9)] });
  };

  /** The hand: how large it is, and where its fingertips are */
  const HAND = { w: 236, tips: [[0.290, 0.965], [0.486, 0.988], [0.733, 0.960]] as Point[] };
  const TIES: Point[] = [[-0.25, 0.60], [0, 0.955], [0.25, 0.60]];
  const tieAt = (i: number): Point => {
    const [w, h] = sizeOf('player');
    const c = corners(pawn.x, pawn.y - 0.05 * h, pawn.z, w, h, pawn.lean);
    const [u, v] = TIES[i];
    const m = (a: Point, b: Point, t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
    return m(m(c.p[2], c.p[3], 0.5 + u), m(c.p[0], c.p[1], 0.5 + u), v * 0.93 + 0.05);
  };
  const handBox = () => {
    const [x, y] = tieAt(1);
    const t = tex.hand;
    const w = HAND.w;
    const h = (w * t.h) / t.w;
    return { x: x - w * 0.486, y: y - 104 - h - (1 - settle(clamp(handOn))) * 520, w, h };
  };
  const fingerAt = (i: number): Point => {
    const b = handBox();
    return [b.x + HAND.tips[i][0] * b.w, b.y + HAND.tips[i][1] * b.h];
  };
  /** A thread's lower end: tied to the pawn, or let go of it and drawn up after the hand */
  const endAt = (i: number): Point => {
    const [t, f] = [tieAt(i), fingerAt(i)];
    const e = loose * loose * (3 - 2 * loose);
    return [mix(t[0], f[0] + (i - 1) * 7, e) + Math.sin(loose * 9 + i * 2) * 16 * loose * (1 - loose), mix(t[1], f[1] + 46 + 14 * i, e)];
  };
  const drawPawn = () => {
    if (!pawn.on) return;
    const [w, h] = sizeOf('player');
    const low = 1 - clamp(pawn.y / 3);
    pool(pawn.x, pawn.z, 0.8 * wide() * (1 + pawn.y * 0.25), [0, 0, 0, 0.8 * low], 0);
    stand('player', corners(pawn.x, pawn.y - 0.05 * h, pawn.z, w, h, pawn.lean), pawn.x, pawn.z, { amb: 1.0, lit: 1.35 * lit, rim: 1.1, glow: [1, 0.55, 0.25, 0.16], mist: 0 });
  };
  const drawHand = () => {
    if (handOn < 0.02) return;
    const [, , k] = proj(pawn.x, 0, pawn.z);
    for (const r of strings) if (r.live) {
      const line = ropeLine(r, clock);
      strip(line, 0.03 * k, DARK, 0.45, 3, 4);
      strip(line, 0.023 * k, 0.45, 1);
    }
    threads(...RED);
    const b = handBox();
    const p = use(programs.stand);
    bind(p, { map: tex.hand.t });
    p.set({ from: [0.1, 0.99], amb: 0.80, lit: 0.62, rim: 0.9, glow: [0, 0, 0, 0], base: [0, 0, 0, 0], mist: 0, alpha: 1, fade: [0, 0.1] });
    four([[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]]);
  };

  const drawBank = (row: number) => {
    const e = settle(sv);
    const z = (row + 0.45) * ROW;
    const depth = z * zs - cam.z;
    const a = look.banks * smooth(5, 12, depth) * (1 - smooth(34, 60, depth)) * (1 - smooth(0, 0.3, e));
    if (a < 0.02) return;
    const [, y0, k] = proj(0, 0, z);
    const y1 = y0 - 2.5 * k;
    const p = use(programs.bank);
    p.set({ seed: row, alpha: a * 0.62, wide: [(halfWidth * 2) / k, 1] });
    four([[-halfWidth, y1], [halfWidth, y1], [-halfWidth, y0 + 0.3 * k], [halfWidth, y0 + 0.3 * k]]);
  };
  const drawAir = () => {
    const out: number[] = [];
    const dot = (x: number, y: number, s: number, a: number) => out.push(x - s, y, -1, a, x + s, y, 1, a, x, y - s * 1.6, 0, a, x - s, y, -1, a, x + s, y, 1, a, x, y + s * 1.6, 0, a);
    const m = look.motes;
    const many = weather === 'full' ? 1 : weather === 'light' ? 0.5 : 0;
    for (let i = 0; i < m.n * many; i++) {
      const life = (chance(i) + clock * m.rise * (0.5 + chance(i + 50))) % 1;
      const x = (chance(i + 100) * 2 - 1) * (halfWidth + 40) + Math.sin(clock * (0.4 + chance(i + 9)) + i) * 26 - cam.x * 14 * (0.5 + chance(i + 4));
      dot(x, mix(HALF_H + 10, -HALF_H - 10, life), 0.9 + 1.7 * chance(i + 200) ** 2, Math.sin(Math.PI * life) * (0.35 + 0.65 * chance(i + 300)) * shown);
    }
    use(programs.fall).set({ glow: [...m.tint, m.rise > 0.2 ? 0 : 0.2] });
    send(new Float32Array(out), 4, 0, gl.TRIANGLES);
    out.length = 0;
    for (const d of motes) dot(d.x, d.y, d.size * (1 + d.life * 2), 0.5 * (1 - d.life / d.max));
    use(programs.fall).set({ glow: [0.50, 0.45, 0.40, 0.6] });
    send(new Float32Array(out), 4, 0, gl.TRIANGLES);
    if (look.rain && many) {
      const r = look.rain;
      const drops = rainStreaks(clock, [
        { count: Math.round(r.count * many), speed: 1150, long: 34, wide: 0.5, alpha: r.alpha * 0.7, floor: 120 },
        { count: Math.round(r.count * 0.4 * many), speed: 1700, long: 74, wide: 0.9, alpha: r.alpha, floor: 400 },
      ], halfWidth, r.slant, () => shown * (0.8 + 1.1 * flash));
      use(programs.fall).set({ glow: [0.66, 0.76, 0.86, 0.4] });
      send(drops, 4, 0, gl.TRIANGLES);
    }
  };

  const draw = () => {
    if (!map) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    const p = use(programs.land);
    const far = look.far ? tex[look.far] : null;
    bind(p, { slab: tex[look.slab].t, sky: tex[look.sky].t, far: (far ?? tex[look.sky]).t });
    const up = settle(clamp((cam.a + 0.1) / (DOWN + 0.1)));
    p.set({ skyAt: look.skyRest ? look.skyAt.map((v, i) => mix(v, look.skyRest![i], up)) : look.skyAt, farAt: look.farAt ?? [1, 1, 1, 1], hasFar: far ? 1 : 0, wet: look.wet, burn: look.burn * mix(1, 0.4, settle(sv)), spin: look.spin ? air * 0.055 + 0.001 : 0, shown: 1 });
    fill();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    let next = 0;
    const until = (z: number) => { while (next < things.length && things[next].z > z) drawThing(things[next++]); };
    until((rows - 1) * ROW + 0.4);
    drawBoss();
    if (sv > 0.45) { // turned: what stands further off is no longer what lies further on
      for (let r = rows - 2; r >= 0; r--) drawWays(ways.filter((w) => w.a.node.row === r));
      const line = places.filter((p) => p !== last()).map((p) => ({ z: seenAt(p.x, p.z)[1], go: () => drawPlace(p) }));
      line.push({ z: seenAt(pawn.x, pawn.z)[1], go: drawPawn });
      line.sort((a, b) => b.z - a.z).forEach((l) => l.go());
    } else {
    until((rows - 1) * ROW - 0.1);
    for (let r = rows - 2; r >= 0; r--) {
      const z = r * ROW;
      until(z + 0.6);
      drawWays(ways.filter((w) => w.a.node.row === r));
      if (r % 2 === 0) drawBank(r);
      for (const q of places) if (q.node.row === r) drawPlace(q);
      const pr = mode === 'walk' && going ? (at > (WALK.lift + WALK.land) / 2 ? going.to : going.from).node.row : here().node.row;
      if (pr === r) drawPawn();
      until(z - 0.1);
    }
    const pr = mode === 'walk' && going ? (at > (WALK.lift + WALK.land) / 2 ? going.to : going.from).node.row : here().node.row;
    if (pr === rows - 1) drawPawn();
    until(-1e9);
    }
    drawAir();
    drawHand();
    if (tagAt) {
      for (const r of tagRopes) if (r.live) { const line = ropeLine(r, clock); strip(line, 3.4, DARK, 0.5, 4, 5); strip(line, 2.5, 0.35, 1); }
      threads(...RED);
    }
    use(programs.last).set({ shut: 1 - shown });
    fill();
  };

  return {
    enter,
    walk,
    skip,
    step,
    draw,
    at: () => map?.currentNodeId ?? null,
    setWeather: (much) => { weather = much; },
    moving: () => {
      if (mode !== 'rest' || motes.length || shake > 0.01 || flash > 0.01 || handOn > 0.01 || Math.abs(ahead - aheadTo) > 0.004 || sv !== svTo) return true;
      const to = roadPose(mix(here().x, 0, clamp(ahead / 9)), here().z + ahead);
      if (sv === 0 && Math.abs(cam.x - to.x) + Math.abs(cam.z - to.z) + Math.abs(cam.h - to.h) + Math.abs(cam.a - to.a) > 0.002) return true;
      const between = (v: number) => v > 0 && v < 0.995;
      return places.some((p) => p.vs !== 0 || between(p.open) || between(p.fall) || Math.abs(p.hover - (hovered === p.node.id ? 1 : 0)) > 0.004) || ways.some((w) => between(w.open) || between(w.dead) || w.ring > 0.004);
    },
    pace: () => {
      const px = new Uint8Array(4);
      const flush = () => { draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
      flush();
      const from = performance.now();
      for (let i = 0; i < 3; i++) flush();
      return (performance.now() - from) / 3;
    },
    hover: (id) => {
      if (id && id !== hovered) for (const w of ways) if (w.b.node.id === id && w.open > 0.5) w.ring = 0.7;
      hovered = id;
    },
    look: (by) => { if (mode === 'rest') aheadTo = clamp(aheadTo + by, 0, Math.max(0, (rows - 1) * ROW - here().z - 9)); },
    survey: (on) => { if (mode === 'rest') { svTo = on ? 1 : 0; aheadTo = 0; } },
    isSurvey: () => svTo > 0.5,
    busy: () => mode !== 'rest',
    /** For checks: where he stands on the stage and how tall, and where the eye is */
    probe: () => { const b = places.find((p) => p.node.type === 'boss')!; const [x, y, k] = proj(b.x, 0, b.z); return [x, y, bossTall * k, cam.x, cam.h, cam.z, cam.a, loose, handOn]; },
    arriving: () => mode === 'arrive' && at < ARRIVE.set,
    open: () => (map && mode === 'rest' ? here().node.nextIds : []),
    pick: (x, y) => {
      if (mode !== 'rest') return null;
      let best: string | null = null;
      let near = 1;
      for (const p of places) {
        if (p.node.type === 'start' || p.fall > 0) continue;
        const boss_ = p.node.type === 'boss';
        const [sx, sy, k] = proj(p.x, 0, p.z);
        const h = (boss_ ? (sv > 0.5 ? TALL * 1.5 * wide() : bossTall) : TALL * wide()) * k;
        const open = p.open > 0.5;
        const d = Math.hypot((x - sx) / Math.max(open ? 46 : 22, h * 0.55), (y - (sy - h * 0.45)) / Math.max(open ? 56 : 24, h * 0.66)) * (open ? 0.7 : 1);
        if (d < near && (!boss_ || p.open > 0.5 || sv > 0.5 || y < sy)) { near = d; best = p.node.id; }
      }
      return best;
    },
    spotOf: (id) => {
      const p = place(id);
      if (!p) return null;
      const [x, y, k] = proj(p.x, 0, p.z);
      return { x, y, top: y - (p.node.type === 'boss' ? (sv > 0.5 ? TALL * 1.6 * wide() : bossTall + 0.12) : sizeOf(p.art)[1]) * k, k, shown: Math.min(shown, p.open) };
    },
    tag: (g) => { tagAt = g; },
    setHalfWidth: (h) => { halfWidth = h; },
    destroy: () => { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
