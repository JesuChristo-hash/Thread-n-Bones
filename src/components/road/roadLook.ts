/** What each act's road looks like: its sky, its ground, what lies beside it and what falls on it. Pure numbers. */
export type RoadBoss = 'Zealot' | 'The Begotten' | 'The Weaver' | 'BoneLord';
export interface Beside { art: string; tall: number; lean?: number; sink?: number; from: number; to: number; every: number; amb?: number; over?: boolean }
export interface RoadLook {
  slab: string;
  sky: string;
  /** Middle, where the horizon cuts it, width and height on the stage */
  skyAt: [number, number, number, number];
  /** The same once the eye has gone back down the road, where only a strip of sky is left */
  skyRest?: [number, number, number, number];
  /** What hangs over the road: no boss may be drawn taller than this */
  roof?: number;
  /** Nearest his head may come to the top of the stage, in its pixels */
  brow?: number;
  far?: string;
  farAt?: [number, number, number, number];
  fog: [number, number, number];
  moon: [number, number, number, number];
  /** How far one sees, in the road's units, and how strongly wet stone shines */
  thick: [number, number];
  wet: number;
  burn: number;
  spin: number;
  banks: number;
  rain?: { count: number; slant: number; alpha: number };
  storm?: boolean;
  /** Motes: how many, and whether they rise burning or hang as dust */
  motes: { n: number; rise: number; tint: [number, number, number] };
  beside: Beside[];
}

export const ROAD_LOOKS: Record<number, RoadLook> = {
  1: {
    slab: 'fullbg1', sky: 'sky1', skyAt: [0, 0.50, 1560, 880], far: 'hill1', farAt: [0.62, 0.93, 1300, 731],
    fog: [0.115, 0.145, 0.16], moon: [0.80, 0.95, 1.04, 1.25], thick: [27, 1], wet: 0.16, burn: 0, spin: 0, banks: 1,
    motes: { n: 34, rise: 0.05, tint: [0.42, 0.50, 0.54] },
    beside: [
      { art: 'grave', tall: 2.3, lean: 0.12, sink: 0.12, from: 7.6, to: 11, every: 0.8 },
      { art: 'stone', tall: 1.5, lean: 0.15, sink: 0.14, from: 7.4, to: 13, every: 1 },
      { art: 'cross', tall: 2.4, lean: -0.42, sink: 0.10, from: 8, to: 14, every: 1.4 },
      { art: 'tree', tall: 5.4, lean: -0.5, sink: 0.14, from: 11, to: 17, every: 2.6 },
      { art: 'fence', tall: 1.9, lean: 0.24, sink: 0.12, from: 10, to: 14, every: 2 },
    ],
  },
  2: {
    slab: 'fullbg23', sky: 'hall2', skyAt: [0, 0.80, 2000, 669], roof: 8.8,
    fog: [0.055, 0.095, 0.100], moon: [0.66, 0.92, 0.94, 1.05], thick: [30, 1.4], wet: 1, burn: 0, spin: 0, banks: 0.45,
    rain: { count: 90, slant: 0.07, alpha: 0.24 },
    motes: { n: 14, rise: 0.03, tint: [0.35, 0.48, 0.50] },
    beside: [
      { art: 'rib', tall: 15.4, sink: 0.10, from: 0, to: 0, every: 1.5, over: true, amb: 0.75 },
      { art: 'skull', tall: 1.1, lean: 0.2, sink: 0.2, from: 7.4, to: 12, every: 0.8 },
      { art: 'coffin', tall: 1.7, lean: 0.3, sink: 0.25, from: 8, to: 13, every: 1.7 },
      { art: 'stone', tall: 1.4, lean: -0.2, sink: 0.25, from: 8, to: 13, every: 1.6 },
    ],
  },
  3: {
    slab: 'fullbg23', sky: 'sky3', skyAt: [0, 0.74, 2100, 806], far: 'chapel3', farAt: [0.50, 0.90, 900, 444],
    fog: [0.070, 0.072, 0.115], moon: [0.68, 0.70, 1.02, 1.0], thick: [31, 1.5], wet: 0.72, burn: 0, spin: 0, banks: 0.3,
    rain: { count: 230, slant: 0.42, alpha: 0.32 }, storm: true,
    motes: { n: 8, rise: 0.03, tint: [0.4, 0.4, 0.55] },
    beside: [
      { art: 'tower', tall: 8.8, lean: 0.05, sink: 0.08, from: 11.5, to: 14.5, every: 3.2, amb: 0.8 },
      { art: 'angel', tall: 5.6, sink: 0.10, from: 8.6, to: 10.5, every: 3.6, amb: 0.8 },
      { art: 'dome', tall: 5.4, sink: 0.12, from: 12, to: 16, every: 3, amb: 0.7 },
      { art: 'cross3', tall: 3.3, lean: -0.1, sink: 0.12, from: 7.8, to: 12, every: 1.3 },
      { art: 'grave', tall: 2, lean: 0.12, sink: 0.14, from: 7.6, to: 12, every: 1.1 },
    ],
  },
  4: {
    slab: 'fullbg4', sky: 'spiral4', skyAt: [0, 0.74, 1500, 1500], skyRest: [0, 0.605, 1120, 1120], brow: 34,
    fog: [0.155, 0.040, 0.024], moon: [1.05, 0.52, 0.40, 0.95], thick: [34, 0.8], wet: 0, burn: 1, spin: 1, banks: 0.22,
    motes: { n: 90, rise: 0.30, tint: [1.0, 0.36, 0.09] },
    beside: [
      { art: 'arch', tall: 4.2, lean: 0.1, sink: 0.1, from: 9, to: 13, every: 2.4 },
      { art: 'pew', tall: 1.8, lean: 0.1, sink: 0.1, from: 7.8, to: 11, every: 1.6 },
      { art: 'grave', tall: 2.2, lean: 0.12, sink: 0.12, from: 7.6, to: 12, every: 1.1 },
      { art: 'cross', tall: 2.5, lean: -0.4, sink: 0.10, from: 8, to: 14, every: 1.5 },
      { art: 'tree', tall: 5, lean: -0.5, sink: 0.14, from: 11, to: 17, every: 2.4 },
      { art: 'lantern', tall: 1.5, lean: 0.2, sink: 0.05, from: 7.4, to: 9, every: 2.8 },
    ],
  },
};
/** Each boss as he waits at the end: his picture, his figure for the view of the whole road, how tall, and his own colour */
export const ROAD_BOSSES: Record<RoadBoss, { art: string; tall: number; glow: [number, number, number]; figure: string }> = {
  Zealot: { art: 'zealot', figure: 'f_zealot', tall: 7.6, glow: [0.95, 0.62, 0.20] },
  'The Begotten': { art: 'begotten', figure: 'f_begotten', tall: 7.4, glow: [0.62, 0.42, 0.24] },
  'The Weaver': { art: 'weaver', figure: 'f_weaver', tall: 7.4, glow: [0.62, 0.40, 0.72] },
  BoneLord: { art: 'lordarms', figure: 'f_lord', tall: 8.2, glow: [0.95, 0.16, 0.08] },
};
