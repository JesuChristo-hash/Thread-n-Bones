/** The unfinished puppet of Act IV: what hangs from what, how it swings, and where its threads are tied. */
import type { Point } from '../title/titleRig';
import { ACT_FOUR_LIMBS } from './actFourArt';

type Limb = (typeof ACT_FOUR_LIMBS)[number];
/** Pixels of its painting (864x1152), as the limbs were cut in build-act-four.mjs. From the back to the front. */
export const LIMBS: Array<{ name: Limb; on?: Limb; pin: Point; loose: number }> = [
  { name: 'shin', on: 'thigh', pin: [502, 806], loose: 0.8 },
  { name: 'thigh', on: 'body', pin: [521, 602], loose: 0.55 },
  { name: 'peg', on: 'body', pin: [352, 604], loose: 0.5 },
  { name: 'body', pin: [432, 246], loose: 0 },
  { name: 'hand', on: 'arm', pin: [291, 462], loose: 1 },
  { name: 'arm', on: 'body', pin: [302, 290], loose: 0.75 },
  { name: 'stump', on: 'body', pin: [566, 290], loose: 0.75 },
  { name: 'head', on: 'body', pin: [436, 212], loose: 0.4 },
];
/** Its iron rings: on which limb, the middle, and where in the hole its thread comes from */
export const RINGS: Array<{ on: Limb; at: Point; from: Point }> = [
  { on: 'thigh', at: [546, 800], from: [0.42, 0.16] },
  { on: 'hand', at: [249, 620], from: [-0.5, 0.12] },
  { on: 'body', at: [297, 237], from: [-0.24, -0.12] },
  { on: 'body', at: [567, 233], from: [0.24, -0.1] },
  { on: 'head', at: [375, 60], from: [-0.03, 0.05] },
];
/** Everyone is asked before what hangs on them */
const ORDER = [3, 1, 0, 2, 5, 4, 6, 7];

export interface Pose {
  /** Where the neck is, which way down points for the body, and stage pixels to a pixel of the painting */
  at: Point;
  turn: number;
  k: number;
}
export function makePuppet() {
  const turn = new Float64Array(LIMBS.length);
  const speed = new Float64Array(LIMBS.length);
  let live = false;
  const index = Object.fromEntries(LIMBS.map((l, i) => [l.name, i])) as Record<Limb, number>;
  /** Puts a pixel of a limb on the stage */
  const put = (pose: Pose, limb: Limb, [x, y]: Point): Point => {
    const i = index[limb];
    const { pin, on } = LIMBS[i];
    const [c, s] = [Math.cos(turn[i]) * pose.k, Math.sin(turn[i]) * pose.k];
    const [dx, dy] = [x - pin[0], y - pin[1]];
    const [px, py] = on ? put(pose, on, pin) : pose.at;
    return [px + dx * c - dy * s, py + dx * s + dy * c];
  };
  return {
    turn,
    put,
    reset() {
      live = false;
    },
    /** One small step of `h` seconds. Every limb wants to hang on straight, and comes to it late. */
    step(pose: Pose, h: number, clock: number, kick: number) {
      turn[index.body] = pose.turn;
      for (const i of ORDER) {
        const { on, loose } = LIMBS[i];
        if (!on) continue;
        const held = turn[index[on]];
        if (!live) {
          turn[i] = held;
          speed[i] = 0;
        }
        const rest = held + 0.028 * Math.sin(clock * (1.1 + i * 0.13) + i * 1.9) * loose;
        speed[i] += (-46 * (turn[i] - rest) - 4.2 * speed[i] + kick * loose * (i % 2 ? 1 : -1)) * h;
        turn[i] += speed[i] * h;
        const most = loose * 0.95;
        const off = turn[i] - held;
        if (Math.abs(off) > most) {
          turn[i] = held + Math.sign(off) * most;
          speed[i] *= 0.4;
        }
      }
      live = true;
    },
  };
}
