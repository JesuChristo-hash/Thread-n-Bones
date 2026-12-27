/**
 * Howdah: declarative beast, limb-socket, graft-socket, and ambient-emitter rig specs.
 * Single source of truth for silhouette proportions and floor-anchored leg placement so
 * asymmetrical room grids (and future alternate beasts/bosses) never float limbs in open air.
 */
import type { OrganId, Side } from '../../utils/howdah/howdahDefs';
import { getRoom } from '../../utils/howdah/howdahEngine';
import type { Beast } from '../../utils/howdah/howdahEngine';
import { MINERAL, PX_CELL, PX_SCALE, PX_W } from './howdahPixel';
import type { PaletteKey } from './howdahPixel';

export const PX_TOP = 88;
export const PX_GROUND = 236;
export const PX_LEFT: Record<Side, number> = { you: 22, foe: PX_W - 22 - 6 * PX_CELL };
export const TOP = PX_TOP * PX_SCALE;
export const LEFT: Record<Side, number> = { you: PX_LEFT.you * PX_SCALE, foe: PX_LEFT.foe * PX_SCALE };

export const getRoomRect = (side: Side, r: { x: number; y: number; w: number; h: number }) => ({
  x: LEFT[side] + r.x * (PX_CELL * PX_SCALE),
  y: TOP + r.y * (PX_CELL * PX_SCALE),
  w: r.w * (PX_CELL * PX_SCALE),
  h: r.h * (PX_CELL * PX_SCALE),
});

export const pxRect = (side: Side, r: { x: number; y: number; w: number; h: number }) => ({
  x: PX_LEFT[side] + r.x * PX_CELL,
  y: PX_TOP + r.y * PX_CELL,
  w: r.w * PX_CELL,
  h: r.h * PX_CELL,
});

export const rx = (side: Side, x: number) => PX_LEFT[side] + x * PX_CELL;
export const ry = (y: number) => PX_TOP + y * PX_CELL;
export const pxMid = (side: Side, r: { x: number; y: number; w: number; h: number }) => ({
  x: rx(side, r.x + r.w / 2),
  y: ry(r.y + r.h / 2),
});
export const hiMid = (side: Side, r: { x: number; y: number; w: number; h: number }) => ({
  x: LEFT[side] + (r.x + r.w / 2) * (PX_CELL * PX_SCALE),
  y: TOP + (r.y + r.h / 2) * (PX_CELL * PX_SCALE),
});

export type BeastStyle = 'tallow' | 'gaunt' | 'hare' | 'caulk' | 'hive' | 'sump' | 'sovereign';
export type DorsalStyle =
  | 'howdah_shrine'
  | 'bone_ribs'
  | 'sprinter_ridge'
  | 'carapace'
  | 'brood_sacs'
  | 'fungal_caps'
  | 'sovereign_crest';
export type HornStyle = 'war' | 'hare_ears' | 'battering' | 'crown_antlers';
export type TailStyle = 'club' | 'bob';

export type SocketName =
  | 'dorsalBack'
  | 'dorsalMid'
  | 'dorsalFront'
  | 'throatSac'
  | 'belly'
  | 'browStalk'
  | 'rumpTwin'
  | 'jawPivot'
  | 'prowLantern'
  | 'crown';

export interface EmitterSpec {
  anchor: SocketName;
  offsetX: number;
  offsetY: number;
  color: string;
  altColor?: string;
  count: number;
  /** Positive rises upward (px/s), negative drips downward. */
  rise: number;
  drift: number;
  spread: number;
  size: 1 | 2;
}

export interface LegSpec {
  /** Normalized positions in [0..1] running from rearX to browX. */
  fracTs: readonly number[];
  thighW: number;
  shinW: number;
  hoofW: number;
  strideAmp: number;
  strideFreq: number;
  /** Back-facing knee offset (larger for hares/hounds). */
  kneeBend: number;
  /** Pixels above the room bottom edge to tuck each hip inside the hull mass. */
  hipTuck: number;
}

export interface BeastRigSpec {
  style: BeastStyle;
  palette: PaletteKey;
  body: string;
  mid: string;
  shade: string;
  edge: string;
  rim: string;
  leg: string;
  farLeg: string;
  bone: string;
  boneShade: string;
  fleshRim: string;
  accent: string;
  eyeGlow: string;
  dorsal: DorsalStyle;
  horn: HornStyle;
  tail: TailStyle;
  tailReach: number;
  /** Snout overhang forward of Eye/Maw so jaws hinge naturally from the cheek. */
  snoutReach: number;
  /** Shoulder arch height above PX_TOP. */
  hunchHeight: number;
  /** Rear haunch lift (+ raises coiled rump, - slopes low). */
  croupLift: number;
  /** Neck dip depth between shoulders and skull. */
  neckDip: number;
  /** Hanging brisket/dewlap depth beneath the throat. */
  dewlapDrop: number;
  /** Snout vertical taper (higher = sleeker skull, lower = blunt ram). */
  snoutTaper: number;
  legs: LegSpec;
  emitters: readonly EmitterSpec[];
}

export interface LegSocket {
  hipX: number;
  hipY: number;
  isFar: boolean;
  thighW: number;
  shinW: number;
  hoofW: number;
  kneeBend: number;
  strideAmp: number;
  strideFreq: number;
  phaseOffset: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface BeastBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  rearX: number;
  browX: number;
  bellyY: number;
}

export const BEAST_RIGS: Record<string, BeastRigSpec> = {
  'Mother Tallow': {
    style: 'tallow',
    palette: 'tallow',
    body: MINERAL.umberMid,
    mid: '#382117',
    shade: MINERAL.umberDeep,
    edge: MINERAL.umberLight,
    rim: MINERAL.tallowRim,
    leg: '#331d14',
    farLeg: '#1d110c',
    bone: MINERAL.boneLight,
    boneShade: MINERAL.boneDark,
    fleshRim: MINERAL.bloodDark,
    accent: MINERAL.goldBright,
    eyeGlow: MINERAL.goldSpec,
    dorsal: 'howdah_shrine',
    horn: 'war',
    tail: 'club',
    tailReach: 30,
    snoutReach: 14,
    hunchHeight: 12,
    croupLift: 2,
    neckDip: 3,
    dewlapDrop: 14,
    snoutTaper: 0.44,
    legs: {
      fracTs: [0.12, 0.26, 0.48, 0.64],
      thighW: 11,
      shinW: 7,
      hoofW: 8,
      strideAmp: 4.5,
      strideFreq: 1.7,
      kneeBend: 3,
      hipTuck: 5,
    },
    emitters: [
      { anchor: 'prowLantern', offsetX: 0, offsetY: 0, color: MINERAL.goldSpec, altColor: MINERAL.emberBright, count: 3, rise: 9, drift: 4, spread: 5, size: 1 },
    ],
  },
  'The Gaunt': {
    style: 'gaunt',
    palette: 'gaunt',
    body: MINERAL.slateDark,
    mid: '#21292e',
    shade: MINERAL.slateVoid,
    edge: MINERAL.slateMid,
    rim: MINERAL.boneMid,
    leg: '#20272c',
    farLeg: '#13171a',
    bone: MINERAL.boneLight,
    boneShade: MINERAL.boneDark,
    fleshRim: '#4a292b',
    accent: MINERAL.slateLight,
    eyeGlow: MINERAL.bloodBright,
    dorsal: 'bone_ribs',
    horn: 'war',
    tail: 'club',
    tailReach: 16,
    snoutReach: 16,
    hunchHeight: 15,
    croupLift: -4,
    neckDip: 9,
    dewlapDrop: 6,
    snoutTaper: 0.36,
    legs: {
      fracTs: [0.12, 0.26, 0.48, 0.64],
      thighW: 10,
      shinW: 6,
      hoofW: 8,
      strideAmp: 4.5,
      strideFreq: 1.7,
      kneeBend: 4,
      hipTuck: 5,
    },
    emitters: [
      { anchor: 'dorsalMid', offsetX: 0, offsetY: -6, color: MINERAL.slateLight, count: 2, rise: 6, drift: 5, spread: 40, size: 1 },
    ],
  },
  'The Hare': {
    style: 'hare',
    palette: 'hare',
    body: MINERAL.hareMid,
    mid: '#453d33',
    shade: MINERAL.hareDark,
    edge: MINERAL.hareLight,
    rim: MINERAL.boneLight,
    leg: '#383129',
    farLeg: '#211d18',
    bone: MINERAL.boneSpec,
    boneShade: MINERAL.boneMid,
    fleshRim: '#5c2e24',
    accent: MINERAL.goldBright,
    eyeGlow: MINERAL.goldSpec,
    dorsal: 'sprinter_ridge',
    horn: 'hare_ears',
    tail: 'bob',
    tailReach: 10,
    snoutReach: 15,
    hunchHeight: 7,
    croupLift: 11,
    neckDip: 7,
    dewlapDrop: 3,
    snoutTaper: 0.30,
    legs: {
      fracTs: [0.12, 0.26, 0.50, 0.65],
      thighW: 8,
      shinW: 5,
      hoofW: 7,
      strideAmp: 7,
      strideFreq: 2.8,
      kneeBend: 6,
      hipTuck: 5,
    },
    emitters: [
      { anchor: 'belly', offsetX: -36, offsetY: 16, color: MINERAL.hareLight, count: 2, rise: 3, drift: 10, spread: 18, size: 1 },
    ],
  },
  'The Caulk': {
    style: 'caulk',
    palette: 'caulk',
    body: MINERAL.caulkMid,
    mid: '#3d2a1e',
    shade: MINERAL.caulkDark,
    edge: MINERAL.caulkLight,
    rim: MINERAL.tallowRim,
    leg: '#332218',
    farLeg: '#1c120d',
    bone: MINERAL.boneMid,
    boneShade: MINERAL.boneDark,
    fleshRim: '#57281e',
    accent: MINERAL.brassMid,
    eyeGlow: MINERAL.goldBright,
    dorsal: 'carapace',
    horn: 'battering',
    tail: 'club',
    tailReach: 14,
    snoutReach: 11,
    hunchHeight: 16,
    croupLift: 5,
    neckDip: -2,
    dewlapDrop: 19,
    snoutTaper: 0.56,
    legs: {
      fracTs: [0.14, 0.28, 0.48, 0.64],
      thighW: 13,
      shinW: 9,
      hoofW: 10,
      strideAmp: 2.5,
      strideFreq: 1.25,
      kneeBend: 2,
      hipTuck: 6,
    },
    emitters: [
      { anchor: 'dorsalMid', offsetX: 0, offsetY: -8, color: MINERAL.boneMid, count: 2, rise: 4, drift: 3, spread: 42, size: 1 },
    ],
  },
  'The Hive-Sow': {
    style: 'hive',
    palette: 'hive',
    body: MINERAL.hiveMid,
    mid: '#3d1e31',
    shade: MINERAL.hiveDark,
    edge: MINERAL.hiveLight,
    rim: MINERAL.tickBright,
    leg: '#361a2b',
    farLeg: '#1c0e17',
    bone: MINERAL.boneLight,
    boneShade: MINERAL.boneDark,
    fleshRim: MINERAL.tickDark,
    accent: MINERAL.tickMid,
    eyeGlow: MINERAL.tickBright,
    dorsal: 'brood_sacs',
    horn: 'war',
    tail: 'club',
    tailReach: 18,
    snoutReach: 13,
    hunchHeight: 11,
    croupLift: 6,
    neckDip: 4,
    dewlapDrop: 18,
    snoutTaper: 0.48,
    legs: {
      fracTs: [0.12, 0.26, 0.48, 0.64],
      thighW: 11,
      shinW: 7,
      hoofW: 8,
      strideAmp: 3.5,
      strideFreq: 1.5,
      kneeBend: 3,
      hipTuck: 5,
    },
    emitters: [
      { anchor: 'dorsalMid', offsetX: 0, offsetY: -8, color: MINERAL.tickBright, altColor: MINERAL.tickMid, count: 4, rise: 8, drift: 6, spread: 52, size: 1 },
    ],
  },
  'The Sump': {
    style: 'sump',
    palette: 'sump',
    body: MINERAL.sumpMid,
    mid: '#2b381f',
    shade: MINERAL.sumpDark,
    edge: MINERAL.sumpLight,
    rim: MINERAL.rotMid,
    leg: '#26301b',
    farLeg: '#141a0f',
    bone: MINERAL.boneMid,
    boneShade: MINERAL.boneDark,
    fleshRim: MINERAL.rotDark,
    accent: MINERAL.rotMid,
    eyeGlow: MINERAL.rotBright,
    dorsal: 'fungal_caps',
    horn: 'war',
    tail: 'club',
    tailReach: 18,
    snoutReach: 14,
    hunchHeight: 9,
    croupLift: 3,
    neckDip: 2,
    dewlapDrop: 21,
    snoutTaper: 0.52,
    legs: {
      fracTs: [0.12, 0.26, 0.48, 0.64],
      thighW: 11,
      shinW: 7,
      hoofW: 8,
      strideAmp: 3.2,
      strideFreq: 1.4,
      kneeBend: 3,
      hipTuck: 5,
    },
    emitters: [
      { anchor: 'dorsalMid', offsetX: 0, offsetY: -10, color: MINERAL.rotBright, altColor: MINERAL.rotMid, count: 5, rise: 7, drift: 7, spread: 56, size: 1 },
    ],
  },
  'The Pale Sovereign': {
    style: 'sovereign',
    palette: 'sovereign',
    body: MINERAL.sovMid,
    mid: '#4d463e',
    shade: MINERAL.sovDark,
    edge: MINERAL.sovLight,
    rim: MINERAL.goldSpec,
    leg: '#474139',
    farLeg: '#26231e',
    bone: MINERAL.boneSpec,
    boneShade: MINERAL.boneMid,
    fleshRim: MINERAL.bloodDark,
    accent: MINERAL.goldBright,
    eyeGlow: MINERAL.goldSpec,
    dorsal: 'sovereign_crest',
    horn: 'crown_antlers',
    tail: 'club',
    tailReach: 22,
    snoutReach: 17,
    hunchHeight: 17,
    croupLift: 7,
    neckDip: 8,
    dewlapDrop: 12,
    snoutTaper: 0.38,
    legs: {
      fracTs: [0.12, 0.26, 0.48, 0.64],
      thighW: 12,
      shinW: 7,
      hoofW: 9,
      strideAmp: 3.8,
      strideFreq: 1.45,
      kneeBend: 3,
      hipTuck: 5,
    },
    emitters: [
      { anchor: 'crown', offsetX: 0, offsetY: 0, color: MINERAL.goldSpec, altColor: MINERAL.goldBright, count: 4, rise: 6, drift: 8, spread: 24, size: 1 },
    ],
  },
};

export const getRigSpec = (b: Beast): BeastRigSpec =>
  BEAST_RIGS[b.name] ?? (b.side === 'you' ? BEAST_RIGS['Mother Tallow'] : BEAST_RIGS['The Gaunt']);

export function resolveBeastBounds(b: Beast): BeastBounds {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const r of b.rooms) {
    const k = pxRect(b.side, r);
    if (k.x < minX) minX = k.x;
    if (k.x + k.w > maxX) maxX = k.x + k.w;
    if (k.y < minY) minY = k.y;
    if (k.y + k.h > maxY) maxY = k.y + k.h;
  }
  const f = b.side === 'you' ? 1 : -1;
  return {
    minX,
    maxX,
    minY,
    maxY,
    rearX: f > 0 ? minX : maxX,
    browX: f > 0 ? maxX : minX,
    bellyY: maxY + 8,
  };
}

/**
 * Returns the bottom pixel coordinate of the lowest room chamber covering worldX
 * (falls back to the nearest column's floor so hips never drop into open sky).
 */
export function getFloorYAt(b: Beast, worldX: number): number {
  const col = Math.floor((worldX - PX_LEFT[b.side]) / PX_CELL);
  let bestBottom = -1;
  for (const r of b.rooms) {
    if (col >= r.x && col < r.x + r.w) {
      if (r.y + r.h > bestBottom) bestBottom = r.y + r.h;
    }
  }
  if (bestBottom === -1) {
    let bestDist = Infinity;
    for (const r of b.rooms) {
      const midX = rx(b.side, r.x + r.w / 2);
      const d = Math.abs(worldX - midX);
      if (d < bestDist || (d === bestDist && r.y + r.h > bestBottom)) {
        bestDist = d;
        bestBottom = r.y + r.h;
      }
    }
  }
  return PX_TOP + Math.max(1, bestBottom) * PX_CELL;
}

/** Computes leg hip sockets anchored squarely inside each beast's actual lower room geometry. */
export function resolveLegSockets(b: Beast, spec: BeastRigSpec, bounds: BeastBounds): LegSocket[] {
  const span = bounds.browX - bounds.rearX;
  return spec.legs.fracTs.map((t, i) => {
    const hipX = Math.round(bounds.rearX + span * t);
    const floorY = getFloorYAt(b, hipX);
    return {
      hipX,
      hipY: Math.round(floorY - spec.legs.hipTuck),
      isFar: i % 2 === 1,
      thighW: spec.legs.thighW,
      shinW: spec.legs.shinW,
      hoofW: spec.legs.hoofW,
      kneeBend: spec.legs.kneeBend,
      strideAmp: spec.legs.strideAmp,
      strideFreq: spec.legs.strideFreq,
      phaseOffset: i * 1.85,
    };
  });
}

/** Named surgical graft & emitter anchors derived strictly from room geometry. */
export function resolveSockets(b: Beast, bounds: BeastBounds): Record<SocketName, Point> {
  const f = b.side === 'you' ? 1 : -1;
  const eye = pxRect(b.side, getRoom(b, 'eye'));
  const maw = pxRect(b.side, getRoom(b, 'maw'));
  const midX = (bounds.rearX + bounds.browX) * 0.5;
  const prowX = rx(b.side, b.side === 'you' ? 5.55 : 0.45);
  return {
    dorsalBack: { x: bounds.rearX + f * 40, y: PX_TOP - 8 },
    dorsalMid: { x: midX, y: PX_TOP - 8 },
    dorsalFront: { x: bounds.browX - f * 32, y: PX_TOP - 8 },
    throatSac: { x: bounds.browX - f * 32, y: maw.y + maw.h + 8 },
    belly: { x: midX, y: bounds.bellyY + 2 },
    browStalk: { x: eye.x + eye.w * 0.45, y: eye.y - 7 },
    rumpTwin: { x: bounds.rearX + f * 7, y: PX_TOP - 6 },
    jawPivot: { x: bounds.browX - f * 2, y: maw.y + maw.h - 5 },
    prowLantern: { x: prowX + f * 3, y: PX_TOP - 12 },
    crown: { x: eye.x + eye.w * 0.4, y: eye.y - 4 },
  };
}

/** Returns room footprint helper for checking cut-rib edges (avoids repeating logic in renderer). */
export const hasRoomCell = (b: Beast, cx: number, cy: number, _ignore?: OrganId): boolean =>
  b.rooms.some((r) => cx >= r.x && cx < r.x + r.w && cy >= r.y && cy < r.y + r.h);
