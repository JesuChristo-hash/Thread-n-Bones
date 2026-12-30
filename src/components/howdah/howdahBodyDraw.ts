/**
 * Howdah Body-as-UI (?howdah&body): anatomical creature cutaway renderer and hit-tester.
 * Plain flat shapes, zero canvas filters or shadowBlur, respects Lite Mode / reduced motion.
 * Pure reader: never mutates Fight or RNG.
 */
import {
  BODY_BPM_MAX, BODY_BPM_MIN, BODY_BPM_NORMAL, BODY_COLLAPSE_TIME, BODY_FALTER_STRAIN,
  BODY_LITRES_PER_BLOOD, BODY_LOW_O2_WARN, BODY_STRAIN_BPM, BREATH_CHOKE, CREW_HP, ORGANS,
  RACE_CHOKE_LEAD, TRADES, WEAPONS,
} from '../../utils/howdah/howdahDefs';
import type { OrganCondition, OrganId, PulseOrgan, Side } from '../../utils/howdah/howdahDefs';
import {
  describeBodyOrgan, describeVesselClamp, getDoorKey, getDoors, getGaitLabel, getMaxScab,
  getOrganCondition, getRoom, getVents, isBlind, isDoorClosed, isVentOpen,
} from '../../utils/howdah/howdahEngine';
import type { Beast, Fight, Room } from '../../utils/howdah/howdahEngine';
import { hash2 } from './howdahPixel';
import { getCrewSprite } from './howdahSprites';

export const BODY_FIELD_W = 1280;
export const BODY_FIELD_H = 644;

const YOU_BOX = { x: 240, y: 296, w: 860, h: 318 };
const FOE_BOX = { y: 38, w: 600, h: 208 };
const YOU_GROUND_Y = 630;
const FOE_GROUND_Y = 258;

const VESSEL_ORGANS: PulseOrgan[] = ['lungs', 'crop', 'gut', 'scab', 'legs'];

export type BodyHit =
  | { kind: 'clamp'; id: PulseOrgan; x: number; y: number }
  | { kind: 'weapon'; side: Side; slot: number; x: number; y: number }
  | { kind: 'vent'; room: OrganId; x: number; y: number }
  | { kind: 'door'; a: OrganId; b: OrganId; key: string; x: number; y: number }
  | { kind: 'crew'; id: number; room: OrganId; x: number; y: number }
  | { kind: 'organ'; side: Side; room: OrganId; x: number; y: number }
  | { kind: 'foe_silhouette'; x: number; y: number }
  | null;

export interface BodyPicture {
  now: number;
  still: boolean;
  paused: boolean;
  scrollDist: number;
  youLead: number;
  foeLead: number;
  selected: number[];
  aiming: number | null;
  hover: BodyHit;
  hideLabels: boolean;
  heartDragBpm: number | null;
  clampDrag: PulseOrgan | null;
  aimDragTo: { x: number; y: number } | null;
  aimMissPulse: number;
  feedAsk: number | null;
  pointer: { x: number; y: number } | null;
}

interface Pt { x: number; y: number }

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const parseHex = (h: string): [number, number, number] => {
  if (h.startsWith('rgb(')) {
    const parts = h.slice(4, -1).split(',').map((n) => parseInt(n.trim(), 10));
    return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
  }
  return [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
};
const mixHex = (a: string, b: string, t: number): string => {
  const k = clamp01(t);
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  const r = Math.round(ar + (br - ar) * k);
  const g = Math.round(ag + (bg - ag) * k);
  const bl = Math.round(ab + (bb - ab) * k);
  return `rgb(${r},${g},${bl})`;
};

/** Applies blood pallor and breath hypoxia cyanosis consistently to any base organ or hide colour. */
function tintByVitals(baseHex: string, b: Beast, isFlesh = true): string {
  const bloodLoss = clamp01(1 - b.blood / Math.max(1, b.maxBlood));
  const hypoxia = clamp01((55 - b.breath) / 42);
  let col = mixHex(baseHex, isFlesh ? '#c8bfb2' : '#9c958b', bloodLoss * 0.62);
  if (hypoxia > 0) {
    col = mixHex(col, isFlesh ? '#315375' : '#2d455e', hypoxia * (b.breath < BREATH_CHOKE ? 0.72 : 0.48));
  }
  return col;
}

export function getFoeOriginX(youLead: number, foeLead: number): number {
  const rel = Math.max(-320, Math.min(280, (foeLead - youLead) * 5.2));
  return Math.round(350 + rel);
}

const getBox = (side: Side, youLead: number, foeLead: number) =>
  side === 'you' ? YOU_BOX : { x: getFoeOriginX(youLead, foeLead), y: FOE_BOX.y, w: FOE_BOX.w, h: FOE_BOX.h };

/**
 * Compact, anatomically separated organ centers & half-extents (0..1 of beast box, facing right).
 * Smaller footprints with wide negative space so long curved arteries and clamps read cleanly.
 */
const ORGAN_FRAMES: Record<OrganId, { cx: number; cy: number; rx: number; ry: number }> = {
  crop:   { cx: 0.17, cy: 0.34, rx: 0.056, ry: 0.088 },
  legs:   { cx: 0.19, cy: 0.72, rx: 0.064, ry: 0.095 },
  scab:   { cx: 0.36, cy: 0.14, rx: 0.098, ry: 0.060 },
  heart:  { cx: 0.52, cy: 0.39, rx: 0.048, ry: 0.098 },
  lungs:  { cx: 0.68, cy: 0.28, rx: 0.064, ry: 0.092 },
  gut:    { cx: 0.44, cy: 0.81, rx: 0.072, ry: 0.082 },
  throat: { cx: 0.785, cy: 0.44, rx: 0.048, ry: 0.056 },
  eye:    { cx: 0.885, cy: 0.235, rx: 0.025, ry: 0.042 },
  maw:    { cx: 0.925, cy: 0.545, rx: 0.048, ry: 0.072 },
};

const ORGAN_BASE_COL: Record<OrganId, string> = {
  heart: '#a12523',
  lungs: '#4d7f94',
  scab: '#9c835d',
  gut: '#9e6739',
  legs: '#8a4c3b',
  crop: '#487d50',
  eye: '#d6c289',
  maw: '#7c2b2c',
  throat: '#7d5650',
};

const ORGAN_POLY_OFFSETS: Record<OrganId, Pt[]> = {
  crop:   [{ x: -0.9, y: -0.5 }, { x: 0.0, y: -1.0 }, { x: 0.9, y: -0.45 }, { x: 1.0, y: 0.45 }, { x: 0.15, y: 1.0 }, { x: -0.95, y: 0.55 }],
  legs:   [{ x: -0.9, y: -0.65 }, { x: 0.1, y: -0.95 }, { x: 1.0, y: -0.3 }, { x: 0.85, y: 0.8 }, { x: -0.1, y: 1.0 }, { x: -1.0, y: 0.45 }],
  scab:   [{ x: -1.0, y: 0.3 }, { x: -0.45, y: -0.95 }, { x: 0.45, y: -0.95 }, { x: 1.0, y: 0.3 }, { x: 0.65, y: 0.95 }, { x: -0.65, y: 0.95 }],
  heart:  [{ x: -0.78, y: -0.55 }, { x: 0.05, y: -0.98 }, { x: 0.92, y: -0.42 }, { x: 0.72, y: 0.55 }, { x: -0.08, y: 1.05 }, { x: -0.95, y: 0.35 }],
  lungs:  [{ x: -0.95, y: -0.4 }, { x: -0.1, y: -1.0 }, { x: 0.95, y: -0.45 }, { x: 0.9, y: 0.65 }, { x: 0.0, y: 0.95 }, { x: -0.95, y: 0.6 }],
  gut:    [{ x: -0.95, y: -0.45 }, { x: 0.0, y: -0.92 }, { x: 0.95, y: -0.45 }, { x: 1.0, y: 0.5 }, { x: 0.05, y: 0.98 }, { x: -0.92, y: 0.6 }],
  throat: [{ x: -0.95, y: -0.6 }, { x: 0.05, y: -0.92 }, { x: 0.95, y: -0.45 }, { x: 0.9, y: 0.65 }, { x: -0.05, y: 0.95 }, { x: -0.92, y: 0.55 }],
  eye:    [{ x: -0.85, y: -0.25 }, { x: -0.15, y: -0.95 }, { x: 0.85, y: -0.35 }, { x: 0.95, y: 0.35 }, { x: 0.05, y: 0.95 }, { x: -0.9, y: 0.4 }],
  maw:    [{ x: -0.95, y: -0.65 }, { x: 0.35, y: -0.95 }, { x: 1.05, y: -0.25 }, { x: 0.95, y: 0.65 }, { x: 0.1, y: 0.98 }, { x: -0.9, y: 0.5 }],
};

function getOrganCenterAndRadii(side: Side, id: OrganId, youLead: number, foeLead: number) {
  const box = getBox(side, youLead, foeLead);
  const f = ORGAN_FRAMES[id];
  // The Gaunt is gaunt & bony: raise its gut/belly upward to match its tucked-up waist
  const isFoe = side === 'foe';
  const cy = isFoe && id === 'gut' ? 0.67 : isFoe && id === 'legs' ? 0.63 : f.cy;
  const rx = isFoe && id === 'scab' ? f.rx * 0.92 : f.rx;
  return {
    cx: box.x + f.cx * box.w,
    cy: box.y + cy * box.h,
    rx: rx * box.w,
    ry: f.ry * box.h,
  };
}

export function getBodyOrganCenter(side: Side, id: OrganId, youLead: number, foeLead: number): Pt {
  const c = getOrganCenterAndRadii(side, id, youLead, foeLead);
  return { x: c.cx, y: c.cy };
}

function getOrganPoly(side: Side, id: OrganId, youLead: number, foeLead: number, cond: OrganCondition, scalePulse = 1): Pt[] {
  const { cx, cy, rx, ry } = getOrganCenterAndRadii(side, id, youLead, foeLead);
  // Dead organs keep their full size & recognisable outline (only mangled slightly compacts)
  const condScale = cond === 'mangled' ? 0.92 : 1;
  const s = condScale * scalePulse;

  return ORGAN_POLY_OFFSETS[id].map((o, i) => {
    let dx = o.x * rx * s;
    let dy = o.y * ry * s;
    if (cond === 'bruised') {
      if (i === 1) { dx *= 0.86; dy *= 0.74; }
      if (i === 2) { dx *= 1.06; dy *= 1.04; }
    } else if (cond === 'torn') {
      if (i === 1) { dx *= 0.48; dy *= 0.42; }
      if (i === 2) { dx *= 1.08; dy *= 1.05; }
    } else if (cond === 'mangled') {
      if (i === 1 || i === 4) { dx *= 0.44; dy *= 0.40; }
      if (i === 2 || i === 5) { dx *= 1.12; dy *= 1.06; }
    } else if (cond === 'dead') {
      // Gentle upper-wall sag while preserving full organ silhouette and size
      if (i === 1) dy *= 0.92;
      if (i === 4) dy *= 0.96;
    }
    return { x: cx + dx, y: cy + dy };
  });
}

function getWeaponSacPos(b: Beast, slot: number, youLead: number, foeLead: number): Pt {
  const box = getBox(b.side, youLead, foeLead);
  const count = Math.max(1, b.weapons.length);
  const span = b.side === 'you' ? [0.40, 0.54, 0.68] : [0.39, 0.53, 0.67];
  const nx = span[slot] ?? (0.38 + (slot / count) * 0.34);
  const ny = b.side === 'you' ? 0.935 : 0.84;
  return { x: box.x + nx * box.w, y: box.y + box.h * ny };
}

function getWeaponSacRadius(b: Beast, slot: number): number {
  const w = b.weapons[slot];
  if (!w) return b.side === 'you' ? 21 : 14;
  const def = WEAPONS[w.id];
  const frac = clamp01(w.charge / Math.max(0.1, def.charge));
  const baseR = b.side === 'you' ? 21 : 14;
  return baseR * (0.72 + frac * 0.62);
}

const bezPt = (p0: Pt, p1: Pt, p2: Pt, t: number): Pt => {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  };
};
const bezTan = (p0: Pt, p1: Pt, p2: Pt, t: number): Pt => {
  const dx = 2 * (1 - t) * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
  const dy = 2 * (1 - t) * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
};

/**
 * Long sweeping curved vessels departing from Heart's aortic/venous stumps.
 * Midpoint clamps sit far clear of Heart and every adjacent organ.
 */
function getVesselGeometry(side: Side, id: PulseOrgan, youLead: number, foeLead: number) {
  const hc = getOrganCenterAndRadii(side, 'heart', youLead, foeLead);
  const oc = getOrganCenterAndRadii(side, id, youLead, foeLead);
  const s = side === 'you' ? 1 : 0.66;

  let p0: Pt, p1: Pt, p2: Pt, clampT = 0.5;
  if (id === 'lungs') {
    p0 = { x: hc.cx + hc.rx * 0.55, y: hc.cy - hc.ry * 0.5 };
    p2 = { x: oc.cx - oc.rx * 0.72, y: oc.cy + oc.ry * 0.1 };
    p1 = { x: (p0.x + p2.x) * 0.5 - 12 * s, y: Math.min(p0.y, p2.y) - 42 * s };
    clampT = 0.52;
  } else if (id === 'scab') {
    p0 = { x: hc.cx - hc.rx * 0.25, y: hc.cy - hc.ry * 0.85 };
    p2 = { x: oc.cx + oc.rx * 0.45, y: oc.cy + oc.ry * 0.75 };
    p1 = { x: p0.x - 16 * s, y: p2.y - 26 * s };
    clampT = 0.50;
  } else if (id === 'crop') {
    p0 = { x: hc.cx - hc.rx * 0.85, y: hc.cy - hc.ry * 0.25 };
    p2 = { x: oc.cx + oc.rx * 0.85, y: oc.cy + oc.ry * 0.1 };
    p1 = { x: (p0.x + p2.x) * 0.5, y: Math.min(p0.y, p2.y) - 66 * s };
    clampT = 0.52;
  } else if (id === 'legs') {
    p0 = { x: hc.cx - hc.rx * 0.85, y: hc.cy + hc.ry * 0.35 };
    p2 = { x: oc.cx + oc.rx * 0.85, y: oc.cy - oc.ry * 0.1 };
    p1 = { x: (p0.x + p2.x) * 0.5 - 8 * s, y: p0.y + 8 * s };
    clampT = 0.52;
  } else {
    // gut: bow wide left & downward so clamp sits >40px below Heart and >35px above Gut
    p0 = { x: hc.cx - hc.rx * 0.32, y: hc.cy + hc.ry * 0.88 };
    p2 = { x: oc.cx + oc.rx * 0.22, y: oc.cy - oc.ry * 0.85 };
    p1 = { x: oc.cx - 42 * s, y: (p0.y + p2.y) * 0.5 - 6 * s };
    clampT = 0.50;
  }
  const mid = bezPt(p0, p1, p2, clampT);
  const tan = bezTan(p0, p1, p2, clampT);
  return { p0, p1, p2, mid, tan };
}

function pointInPoly(x: number, y: number, poly: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const hit = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / ((yj - yi) || 0.0001) + xi;
    if (hit) inside = !inside;
  }
  return inside;
}

function traceSmoothClosed(g: CanvasRenderingContext2D, pts: Pt[]) {
  const n = pts.length;
  g.beginPath();
  const start = { x: (pts[n - 1].x + pts[0].x) * 0.5, y: (pts[n - 1].y + pts[0].y) * 0.5 };
  g.moveTo(start.x, start.y);
  for (let i = 0; i < n; i++) {
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    g.quadraticCurveTo(cur.x, cur.y, (cur.x + next.x) * 0.5, (cur.y + next.y) * 0.5);
  }
  g.closePath();
}

/** Mother Tallow: heavy humped war-beast with clear brow, snout, hinged jaw, and neck constriction. */
function traceMotherTallowOutline(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, inset = 0) {
  const bx = x + inset;
  const by = y + inset * 0.8;
  const bw = w - inset * 2;
  const bh = h - inset * 1.6;
  const px = (nx: number) => bx + bw * nx;
  const py = (ny: number) => by + bh * ny;

  g.beginPath();
  g.moveTo(px(0.01), py(0.50)); // tail root
  g.quadraticCurveTo(px(0.03), py(0.26), px(0.14), py(0.21)); // rounded rump
  g.quadraticCurveTo(px(0.22), py(0.17), px(0.28), py(0.09)); // rise into hump
  g.quadraticCurveTo(px(0.42), py(0.00), px(0.58), py(0.09)); // dorsal hump
  g.quadraticCurveTo(px(0.67), py(0.14), px(0.71), py(0.21)); // shoulders into neck nape
  g.lineTo(px(0.79), py(0.21)); // distinct neck bridge
  g.quadraticCurveTo(px(0.83), py(0.09), px(0.90), py(0.11)); // prominent bony brow ridge
  g.quadraticCurveTo(px(0.95), py(0.13), px(0.97), py(0.21)); // nasal bridge drop
  g.lineTo(px(1.035), py(0.26)); // upper snout tip
  g.lineTo(px(1.035), py(0.40)); // squared muzzle front
  g.lineTo(px(0.97), py(0.43)); // nostril / upper lip tuck
  g.lineTo(px(0.955), py(0.465)); // distinct mouth cleft
  g.lineTo(px(1.015), py(0.50)); // upper front of hinged lower jaw
  g.lineTo(px(1.005), py(0.65)); // blunt chin
  g.quadraticCurveTo(px(0.92), py(0.72), px(0.835), py(0.68)); // heavy lower mandible
  g.lineTo(px(0.80), py(0.59)); // jaw hinge underside
  g.lineTo(px(0.72), py(0.61)); // constricted neck underside
  g.quadraticCurveTo(px(0.67), py(0.83), px(0.58), py(0.91)); // deep chest keel
  g.quadraticCurveTo(px(0.41), py(0.96), px(0.22), py(0.89)); // belly curve
  g.quadraticCurveTo(px(0.08), py(0.85), px(0.01), py(0.68)); // rear haunch
  g.closePath();
}

/** The Gaunt (and foes): thin, bony, starved profile with angular spine spikes & tucked concave waist. */
function traceGauntOutline(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, inset = 0) {
  const bx = x + inset;
  const by = y + inset * 0.8;
  const bw = w - inset * 2;
  const bh = h - inset * 1.6;
  const pts: Pt[] = [
    { x: bx + bw * 0.02, y: by + bh * 0.48 }, // gaunt tail root
    { x: bx + bw * 0.09, y: by + bh * 0.24 }, // sharp pelvic hip knob
    { x: bx + bw * 0.18, y: by + bh * 0.30 }, // sunken loin dip
    { x: bx + bw * 0.26, y: by + bh * 0.06 }, // spine spike 1
    { x: bx + bw * 0.33, y: by + bh * 0.14 },
    { x: bx + bw * 0.41, y: by + bh * 0.02 }, // spine spike 2
    { x: bx + bw * 0.49, y: by + bh * 0.13 },
    { x: bx + bw * 0.57, y: by + bh * 0.05 }, // shoulder blade crest
    { x: bx + bw * 0.67, y: by + bh * 0.20 }, // gaunt rib neck base
    { x: bx + bw * 0.78, y: by + bh * 0.25 }, // thin arched neck
    { x: bx + bw * 0.87, y: by + bh * 0.10 }, // bony skull ridge
    { x: bx + bw * 1.04, y: by + bh * 0.27 }, // long narrow snout
    { x: bx + bw * 0.99, y: by + bh * 0.45 }, // narrow muzzle
    { x: bx + bw * 1.03, y: by + bh * 0.63 }, // sharp hooked lower jaw
    { x: bx + bw * 0.85, y: by + bh * 0.66 }, // jaw socket
    { x: bx + bw * 0.73, y: by + bh * 0.56 }, // skinny throat underside
    { x: bx + bw * 0.64, y: by + bh * 0.78 }, // deep narrow ribcage bottom
    { x: bx + bw * 0.46, y: by + bh * 0.79 }, // starved rib edge
    { x: bx + bw * 0.29, y: by + bh * 0.62 }, // deeply tucked concave waist!
    { x: bx + bw * 0.15, y: by + bh * 0.79 }, // spindly hip underside
    { x: bx + bw * 0.03, y: by + bh * 0.64 },
  ];
  g.beginPath();
  g.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i].x, pts[i].y);
  g.closePath();
}

function getVentPos(side: Side, room: OrganId, youLead: number, foeLead: number): Pt {
  const box = getBox(side, youLead, foeLead);
  // Placed on the outer hide rim well clear of every organ interior
  const map: Partial<Record<OrganId, Pt>> = {
    scab: { x: 0.36, y: 0.03 },
    lungs: { x: 0.71, y: 0.14 },
    eye: { x: 0.90, y: 0.15 },
    crop: { x: 0.06, y: 0.35 },
    legs: { x: 0.19, y: 0.90 },
  };
  const norm = map[room] ?? { x: 0.5, y: 0.05 };
  return { x: box.x + norm.x * box.w, y: box.y + norm.y * box.h };
}

function getDoorPos(side: Side, a: OrganId, b: OrganId, youLead: number, foeLead: number): Pt {
  const pa = getBodyOrganCenter(side, a, youLead, foeLead);
  const pb = getBodyOrganCenter(side, b, youLead, foeLead);
  return { x: (pa.x + pb.x) * 0.5, y: (pa.y + pb.y) * 0.5 };
}

/** Smooth anatomical crew coordinates, interpolating between rooms while walking or dragging. */
function getCrewPositions(b: Beast, youLead: number, foeLead: number): Array<{ id: number; room: OrganId; x: number; y: number }> {
  const counts = new Map<OrganId, number>();
  return b.crew.map((c) => {
    const idx = counts.get(c.room) ?? 0;
    counts.set(c.room, idx + 1);
    const base = getBodyOrganCenter(b.side, c.room, youLead, foeLead);
    const offX = (idx - 0.5) * (b.side === 'you' ? 24 : 15);
    const offY = b.side === 'you' ? (c.collapsed > 0 ? 6 : 10) : 6;
    if (c.path.length > 0 && c.dest !== c.room) {
      const target = getBodyOrganCenter(b.side, c.dest, youLead, foeLead);
      const fromR = b.rooms.find((r) => r.id === c.room);
      const toR = b.rooms.find((r) => r.id === c.dest);
      if (fromR && toR) {
        const fx = fromR.x + fromR.w * 0.5, fy = fromR.y + fromR.h * 0.5;
        const tx = toR.x + toR.w * 0.5, ty = toR.y + toR.h * 0.5;
        const total = Math.max(0.25, Math.hypot(tx - fx, ty - fy));
        const done = Math.max(0, Math.min(0.88, Math.hypot(c.x - fx, c.y - fy) / total));
        return {
          id: c.id,
          room: c.room,
          x: base.x + (target.x - base.x) * done,
          y: base.y + (target.y - base.y) * done,
        };
      }
    }
    return { id: c.id, room: c.room, x: base.x + offX, y: base.y + offY };
  });
}

export function hitTestBodyPoint(s: Fight, pic: BodyPicture, x: number, y: number): BodyHit {
  const { youLead, foeLead } = pic;
  const blind = isBlind(s.you);

  // 1. Mother Tallow surgical vessel clamps (priority so dragging never fights organs)
  for (const id of VESSEL_ORGANS) {
    if (!s.you.rooms.some((r) => r.id === id)) continue;
    const { mid } = getVesselGeometry('you', id, youLead, foeLead);
    if (Math.hypot(x - mid.x, y - mid.y) <= 18) return { kind: 'clamp', id, x: mid.x, y: mid.y };
  }
  // 2. Mother Tallow weapon sacs (match swollen visual ellipse + stalk)
  for (let i = 0; i < s.you.weapons.length; i++) {
    const p = getWeaponSacPos(s.you, i, youLead, foeLead);
    const rad = getWeaponSacRadius(s.you, i);
    const dx = x - p.x;
    const dy = y - p.y;
    const rx = rad * 1.15 + 6;
    const ry = rad * 0.95 + 6;
    const inBulb = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) <= 1;
    const inStalk = Math.abs(dx) <= 14 && y >= p.y - 26 && y <= p.y;
    if (inBulb || inStalk) return { kind: 'weapon', side: 'you', slot: i, x: p.x, y: p.y };
  }
  // 3. Mother Tallow crew figures (collapsed bounding box covers rotated sprite + countdown bar)
  const crewPts = getCrewPositions(s.you, youLead, foeLead);
  for (let i = crewPts.length - 1; i >= 0; i--) {
    const cp = crewPts[i];
    const c = s.you.crew.find((k) => k.id === cp.id);
    if (c && c.collapsed > 0) {
      if (Math.abs(x - cp.x) <= 28 && y >= cp.y - 30 && y <= cp.y + 20) {
        return { kind: 'crew', id: cp.id, room: cp.room, x: cp.x, y: cp.y };
      }
    } else if (Math.hypot(x - cp.x, y - cp.y) <= 14) {
      return { kind: 'crew', id: cp.id, room: cp.room, x: cp.x, y: cp.y };
    }
  }
  // 4. Mother Tallow Heart first — always grabbable at full healthy outline even when dead
  const heartHealthyPoly = getOrganPoly('you', 'heart', youLead, foeLead, 'healthy');
  const heartCurPoly = getOrganPoly('you', 'heart', youLead, foeLead, getOrganCondition(getRoom(s.you, 'heart')));
  const hc = getOrganCenterAndRadii('you', 'heart', youLead, foeLead);
  const inHeartPad = Math.hypot(x - hc.cx, y - hc.cy) <= Math.max(hc.rx, hc.ry) * 0.92;
  if (pointInPoly(x, y, heartCurPoly) || pointInPoly(x, y, heartHealthyPoly) || inHeartPad) {
    return { kind: 'organ', side: 'you', room: 'heart', x: hc.cx, y: hc.cy };
  }
  for (const r of s.you.rooms) {
    if (r.id === 'heart') continue;
    const poly = getOrganPoly('you', r.id, youLead, foeLead, getOrganCondition(r));
    const oc = getOrganCenterAndRadii('you', r.id, youLead, foeLead);
    const inLabel = pic.paused && !pic.hideLabels
      && Math.abs(x - oc.cx) <= 48 && y >= oc.cy - oc.ry - 20 && y <= oc.cy - oc.ry + 2;
    if (pointInPoly(x, y, poly) || inLabel) {
      return { kind: 'organ', side: 'you', room: r.id, x: oc.cx, y: oc.cy };
    }
  }
  // 5. Airways only clickable when sealed/open or when pointer is right near them (never floating)
  for (const v of getVents(s.you)) {
    const p = getVentPos('you', v.room, youLead, foeLead);
    const open = isVentOpen(s.you, v.room);
    const near = Math.hypot(x - p.x, y - p.y) <= 24;
    if (!open && !near) continue;
    if (Math.hypot(x - p.x, y - p.y) <= 13) return { kind: 'vent', room: v.room, x: p.x, y: p.y };
  }
  for (const d of getDoors(s.you)) {
    const p = getDoorPos('you', d.a, d.b, youLead, foeLead);
    const closed = isDoorClosed(s.you, d.a, d.b);
    const near = Math.hypot(x - p.x, y - p.y) <= 24;
    if (!closed && !near) continue;
    if (Math.hypot(x - p.x, y - p.y) <= 11) return { kind: 'door', a: d.a, b: d.b, key: d.key, x: p.x, y: p.y };
  }
  // 6. Enemy organs (or whole dark silhouette when blind)
  const fBox = getBox('foe', youLead, foeLead);
  if (blind) {
    if (x >= fBox.x - 16 && x <= fBox.x + fBox.w + 24 && y >= fBox.y && y <= fBox.y + fBox.h) {
      return { kind: 'foe_silhouette', x: fBox.x + fBox.w * 0.5, y: fBox.y + fBox.h * 0.5 };
    }
    return null;
  }
  for (const r of s.foe.rooms) {
    const poly = getOrganPoly('foe', r.id, youLead, foeLead, getOrganCondition(r));
    if (pointInPoly(x, y, poly)) {
      const c = getBodyOrganCenter('foe', r.id, youLead, foeLead);
      return { kind: 'organ', side: 'foe', room: r.id, x: c.x, y: c.y };
    }
  }
  for (let i = 0; i < s.foe.weapons.length; i++) {
    const p = getWeaponSacPos(s.foe, i, youLead, foeLead);
    if (Math.hypot(x - p.x, y - p.y) <= 20) {
      return { kind: 'weapon', side: 'foe', slot: i, x: p.x, y: p.y };
    }
  }
  return null;
}

function drawSkyAndGround(g: CanvasRenderingContext2D, pic: BodyPicture) {
  const sky = g.createLinearGradient(0, 0, 0, BODY_FIELD_H);
  sky.addColorStop(0, '#130c0b');
  sky.addColorStop(0.45, '#291512');
  sky.addColorStop(1, '#422017');
  g.fillStyle = sky;
  g.fillRect(0, 0, BODY_FIELD_W, BODY_FIELD_H);

  const farOff = Math.floor(pic.scrollDist * 0.25) % 180;
  g.fillStyle = '#211210';
  for (let x = -farOff; x < BODY_FIELD_W + 180; x += 180) {
    g.beginPath();
    g.moveTo(x, FOE_GROUND_Y);
    g.lineTo(x + 58, FOE_GROUND_Y - 34);
    g.lineTo(x + 124, FOE_GROUND_Y - 14);
    g.lineTo(x + 180, FOE_GROUND_Y);
    g.closePath();
    g.fill();
  }

  g.fillStyle = '#2c1b15';
  g.fillRect(0, FOE_GROUND_Y, BODY_FIELD_W, 8);
  const fTrack = Math.floor(pic.scrollDist * 0.9) % 52;
  g.fillStyle = '#5a3a2b';
  for (let x = -fTrack; x < BODY_FIELD_W + 52; x += 52) g.fillRect(x, FOE_GROUND_Y + 2, 22, 2);

  g.fillStyle = '#1b100d';
  g.fillRect(0, YOU_GROUND_Y, BODY_FIELD_W, BODY_FIELD_H - YOU_GROUND_Y);
  const nTrack = Math.floor(pic.scrollDist * 1.4) % 44;
  g.fillStyle = '#734a35';
  for (let x = -nTrack; x < BODY_FIELD_W + 44; x += 44) {
    g.fillRect(x, YOU_GROUND_Y + 3, 18, 3);
    g.fillRect(x + 26, YOU_GROUND_Y + 8, 9, 2);
  }
}

function drawAshWall(g: CanvasRenderingContext2D, pic: BodyPicture) {
  const ashFrontX = Math.round(YOU_BOX.x - clamp01(pic.youLead / 100) * 220);
  g.fillStyle = '#2b0d09';
  g.fillRect(0, 0, Math.max(20, ashFrontX - 18), BODY_FIELD_H);

  const edgeGrad = g.createLinearGradient(Math.max(0, ashFrontX - 60), 0, ashFrontX + 95, 0);
  edgeGrad.addColorStop(0, 'rgba(130,28,16,0.95)');
  edgeGrad.addColorStop(0.55, 'rgba(186,66,28,0.48)');
  edgeGrad.addColorStop(1, 'rgba(186,66,28,0)');
  g.fillStyle = edgeGrad;
  g.fillRect(Math.max(0, ashFrontX - 60), 0, 155, BODY_FIELD_H);

  g.fillStyle = '#5c1a12';
  for (let y = 0; y < BODY_FIELD_H; y += 34) {
    const wave = pic.still ? 0 : Math.sin(pic.now * 3.8 + y * 0.04) * 9;
    const rad = 18 + Math.round(hash2(y, 3, 11) * 14);
    g.beginPath();
    g.arc(ashFrontX - 20 + wave, y + 12, rad, 0, Math.PI * 2);
    g.fill();
  }

  g.strokeStyle = pic.youLead < RACE_CHOKE_LEAD ? '#ff6a4f' : '#cc4a2b';
  g.lineWidth = pic.youLead <= 0 ? 4 : 2;
  g.beginPath();
  for (let y = 0; y <= BODY_FIELD_H; y += 28) {
    const jx = pic.still ? 0 : Math.sin(pic.now * 5.2 + y * 0.06) * 5;
    if (y === 0) g.moveTo(ashFrontX + jx, y);
    else g.lineTo(ashFrontX + jx, y);
  }
  g.stroke();

  if (pic.youLead < RACE_CHOKE_LEAD) {
    const depth = (RACE_CHOKE_LEAD - pic.youLead) / RACE_CHOKE_LEAD;
    g.fillStyle = `rgba(92,26,18,${(0.18 + depth * 0.34).toFixed(2)})`;
    for (let i = 0; i < 6; i++) {
      const drift = pic.still ? 0 : ((pic.now * (55 + i * 14) + i * 48) % 240);
      g.beginPath();
      g.arc(ashFrontX + drift * 0.8, 330 + i * 46, 28 + depth * 22, 0, Math.PI * 2);
      g.fill();
    }
  }
}

function drawLimbPair(
  g: CanvasRenderingContext2D,
  b: Beast,
  box: { x: number; y: number; w: number; h: number },
  groundY: number,
  pic: BodyPicture,
  blindSilhouette: boolean,
  layer: 'far' | 'near',
) {
  const isYou = b.side === 'you';
  const gait = getGaitLabel(b);
  const baseHex = isYou ? (layer === 'far' ? '#3d261c' : '#563728') : (layer === 'far' ? '#27323a' : '#3a4a54');
  const legCol = blindSilhouette ? '#14100f' : gait === 'drag' ? tintByVitals(layer === 'far' ? '#4d201d' : '#6e2e29', b, false) : tintByVitals(baseHex, b, false);
  const hoofCol = blindSilhouette ? '#14100f' : tintByVitals('#211714', b, false);
  const freq = gait === 'gallop' ? (b.spur > 0 ? 11.5 : 8) : gait === 'labour' ? 5.6 : gait === 'limp' ? 4.2 : 2.3;
  const amp = gait === 'gallop' ? (b.spur > 0 ? 22 : 16) : gait === 'labour' ? 11 : gait === 'limp' ? 7 : 3;

  // Far limbs slightly forward behind torso; near limbs visibly socketed onto hip & shoulder
  const specs = layer === 'far'
    ? (isYou ? [{ x: 0.25, y: 0.64, rear: true, ph: 1.6 }, { x: 0.70, y: 0.60, rear: false, ph: 4.8 }]
             : [{ x: 0.21, y: 0.56, rear: true, ph: 1.6 }, { x: 0.66, y: 0.52, rear: false, ph: 4.8 }])
    : (isYou ? [{ x: 0.16, y: 0.63, rear: true, ph: 0.0 }, { x: 0.61, y: 0.58, rear: false, ph: 3.1 }]
             : [{ x: 0.13, y: 0.55, rear: true, ph: 0.0 }, { x: 0.58, y: 0.51, rear: false, ph: 3.1 }]);

  for (const sp of specs) {
    const hipX = box.x + sp.x * box.w;
    const hipY = box.y + sp.y * box.h;
    const ph = (pic.still ? sp.ph * 0.8 : pic.now * freq) + sp.ph;
    const swing = gait === 'drag' ? -box.w * 0.06 + Math.sin(ph) * amp : Math.sin(ph) * amp;
    const lift = gait === 'drag' ? 0 : Math.max(0, -Math.cos(ph)) * (gait === 'limp' && sp.rear ? 2 : 7);
    const fx = hipX + swing;
    const fy = groundY - lift;
    const kx = (hipX + fx) * 0.5 + (gait === 'drag' ? -12 : sp.rear ? (isYou ? -10 : -14) : (isYou ? 10 : 12));
    const ky = (hipY + fy) * 0.5 + (isYou ? 6 : -2);

    // Tapered muscular thigh/shoulder socket -> angled knee/hock -> shin
    const dx1 = kx - hipX, dy1 = ky - hipY, len1 = Math.hypot(dx1, dy1) || 1;
    const nx1 = -dy1 / len1, ny1 = dx1 / len1;
    const topW = isYou ? (sp.rear ? 26 : 22) : (sp.rear ? 10 : 8);
    const kneeW = isYou ? 13 : 5;
    g.fillStyle = legCol;
    g.beginPath();
    g.moveTo(hipX - nx1 * topW, hipY - ny1 * topW);
    g.lineTo(kx - nx1 * kneeW, ky - ny1 * kneeW);
    g.lineTo(kx + nx1 * kneeW, ky + ny1 * kneeW);
    g.lineTo(hipX + nx1 * topW, hipY + ny1 * topW);
    g.closePath();
    g.fill();
    if (layer === 'near' && !blindSilhouette) {
      g.strokeStyle = 'rgba(20,10,8,0.58)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(hipX, hipY, topW * 0.9, -Math.PI * 0.85, -Math.PI * 0.05);
      g.stroke();
    }

    g.strokeStyle = legCol;
    g.lineWidth = isYou ? 16 : 6;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(kx, ky);
    g.lineTo(fx, fy);
    g.stroke();

    // Heavy flat hooves / bony claws
    g.fillStyle = hoofCol;
    if (isYou) {
      g.fillRect(fx - 11, fy - 4, 24, 7);
    } else {
      g.beginPath();
      g.moveTo(fx - 4, fy - 2);
      g.lineTo(fx + 10, fy + 2);
      g.lineTo(fx - 2, fy + 4);
      g.closePath();
      g.fill();
    }
  }
  g.lineCap = 'butt';
  g.lineJoin = 'miter';
}

function drawTail(g: CanvasRenderingContext2D, b: Beast, box: { x: number; y: number; w: number; h: number }, pic: BodyPicture, blindSilhouette: boolean) {
  const isYou = b.side === 'you';
  const gait = getGaitLabel(b);
  const col = blindSilhouette ? '#14100f' : gait === 'drag' ? tintByVitals('#6e2e29', b, false) : tintByVitals(isYou ? '#5c3b2c' : '#3a4a54', b, false);
  g.strokeStyle = col;
  g.lineWidth = isYou ? 15 : 6;
  g.lineCap = 'round';
  g.beginPath();
  const tx0 = box.x + (isYou ? 10 : 16);
  const ty0 = box.y + box.h * (isYou ? 0.50 : 0.52);
  const wave = pic.still ? 0 : Math.sin(pic.now * (isYou ? 5.2 : 7.5)) * (isYou ? 7 : 5);
  g.moveTo(tx0, ty0);
  g.quadraticCurveTo(tx0 - (isYou ? 30 : 28), ty0 + (isYou ? 26 : 10) + wave, tx0 - (isYou ? 62 : 52), ty0 + (isYou ? 12 : -4) + wave * 1.4);
  g.stroke();
  g.lineCap = 'butt';
}

function drawArteries(g: CanvasRenderingContext2D, b: Beast, pic: BodyPicture) {
  const isYou = b.side === 'you';
  for (const id of VESSEL_ORGANS) {
    if (!b.rooms.some((r) => r.id === id)) continue;
    const { p0, p1, p2 } = getVesselGeometry(b.side, id, pic.youLead, pic.foeLead);
    const wave = b.vesselWave[id];
    const clampOpen = isYou ? b.clamps[id] : b.clamps[id];

    // Thick dark vessel sheath
    g.strokeStyle = '#140807';
    g.lineWidth = isYou ? 14 : 8;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(p0.x, p0.y);
    g.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
    g.stroke();

    // Faint continuous lumen inside sheath
    const avgNorm = wave.length ? clamp01(wave.reduce((a, v) => a + v, 0) / (wave.length * 2.4)) : 0;
    g.strokeStyle = avgNorm < 0.08 || clampOpen <= 0.05 ? '#361616' : mixHex('#591112', '#9e2120', avgNorm);
    g.lineWidth = isYou ? 7 : 4;
    g.beginPath();
    g.moveTo(p0.x, p0.y);
    g.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
    g.stroke();

    // Thick bright pulsing blood boluses visibly traveling Heart -> Organ at BPM speed
    const approxLen = Math.hypot(p1.x - p0.x, p1.y - p0.y) + Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const bolusCount = Math.max(3, Math.round(approxLen / (isYou ? 46 : 36)));
    const speedMul = (b.heartRate / BODY_BPM_NORMAL) * (b.heartFaltering ? 0.55 : 1.0);
    for (let i = 0; i < bolusCount; i++) {
      const phase = pic.still ? (i + 0.35) / bolusCount : ((pic.now * 0.72 * speedMul + i / bolusCount) % 1);
      const t0 = Math.max(0.02, phase - 0.08);
      const t1 = Math.min(0.98, phase + 0.08);
      const wIdx = Math.max(0, Math.min(wave.length - 1, Math.floor((1 - phase) * wave.length)));
      const localFlow = wave.length ? wave[wIdx] : 0;
      const norm = clamp01(localFlow / 2.2);
      if (norm < 0.06) continue;
      const a = bezPt(p0, p1, p2, t0);
      const c = bezPt(p0, p1, p2, t1);
      g.strokeStyle = mixHex('#991a1a', '#ff473d', norm);
      g.lineWidth = (isYou ? 4.5 : 2.8) + norm * (isYou ? 5.2 : 2.8);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(c.x, c.y);
      g.stroke();
    }
    g.lineCap = 'butt';
  }
}

/** Surgical hemostat pinch-bar clamps (hinged metallic jaws, zero circles). */
function drawVesselClamps(g: CanvasRenderingContext2D, b: Beast, pic: BodyPicture) {
  for (const id of VESSEL_ORGANS) {
    if (!b.rooms.some((r) => r.id === id)) continue;
    const { mid, tan } = getVesselGeometry('you', id, pic.youLead, pic.foeLead);
    const open = b.clamps[id];
    const hov = (pic.hover?.kind === 'clamp' && pic.hover.id === id) || pic.clampDrag === id;
    const ang = Math.atan2(tan.y, tan.x);
    const jawOffset = 2 + open * 8; // pinches tight onto lumen at 0, retracts open at 1

    g.save();
    g.translate(mid.x, mid.y);
    g.rotate(ang);

    // Cross-hinge guide rails perpendicular to vessel
    g.strokeStyle = hov ? '#fff2b8' : '#736555';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, -18);
    g.lineTo(0, 18);
    g.stroke();

    // Two opposing surgical clamp jaws + scissor handles
    const jawCol = hov ? '#fff2b8' : open <= 0.08 ? '#a82c25' : open < 0.7 ? '#d9ab59' : '#bfb5a2';
    g.fillStyle = jawCol;
    g.strokeStyle = '#120a09';
    g.lineWidth = 1.6;
    for (const sgn of [-1, 1]) {
      const jy = sgn * jawOffset;
      // Pinch bar rectangle
      g.fillRect(-7, sgn < 0 ? jy - 6 : jy, 14, 6);
      g.strokeRect(-7, sgn < 0 ? jy - 6 : jy, 14, 6);
      // Angled grip prong
      g.beginPath();
      g.moveTo(-2, sgn < 0 ? jy - 6 : jy + 6);
      g.lineTo(-9, sgn * (jawOffset + 12));
      g.lineTo(3, sgn * (jawOffset + 12));
      g.lineTo(2, sgn < 0 ? jy - 6 : jy + 6);
      g.closePath();
      g.fill();
      g.stroke();
    }

    // Center clamp bar line when shut (unmistakable closed gate)
    if (open <= 0.08) {
      g.strokeStyle = '#ff6a5c';
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(-9, 0);
      g.lineTo(9, 0);
      g.stroke();
    }
    g.restore();
  }
}

function drawWeaponSacs(g: CanvasRenderingContext2D, s: Fight, b: Beast, pic: BodyPicture) {
  const isYou = b.side === 'you';
  b.weapons.forEach((w, slot) => {
    const def = WEAPONS[w.id];
    const frac = clamp01(w.charge / Math.max(0.1, def.charge));
    const hot = w.fed && (frac >= 0.78 || w.queued > 0);
    const tremor = hot && !pic.still ? Math.sin(pic.now * 34 + slot * 2) * 2.5 : 0;
    const p = getWeaponSacPos(b, slot, pic.youLead, pic.foeLead);
    const rad = getWeaponSacRadius(b, slot);
    const col = def.ticks ? '#b8327e' : def.rot ? '#7ba82a' : def.pierce ? '#c93a32' : '#c9934c';
    const hov = pic.hover?.kind === 'weapon' && pic.hover.side === b.side && pic.hover.slot === slot;
    const isAim = isYou && pic.aiming === slot;

    g.strokeStyle = tintByVitals('#42201d', b, true);
    g.lineWidth = isYou ? 9 : 6;
    g.beginPath();
    g.moveTo(p.x, p.y - (isYou ? 26 : 16));
    g.lineTo(p.x + tremor, p.y);
    g.stroke();

    g.fillStyle = !w.fed ? '#473934' : mixHex(tintByVitals(col, b, true), '#ffe8a8', hot ? 0.35 : frac * 0.2);
    g.strokeStyle = isAim || hov || hot ? '#fff2b8' : !w.fed ? '#7d685e' : '#140c0a';
    g.lineWidth = isAim || hov ? 3 : hot ? 2.5 : 1.8;
    g.beginPath();
    g.ellipse(p.x + tremor, p.y, rad * 1.05, rad * 0.85, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    g.fillStyle = !w.fed ? '#1a1413' : col;
    g.beginPath();
    g.moveTo(p.x + tremor + rad * 0.72, p.y - 5);
    g.lineTo(p.x + tremor + rad * (def.pierce ? 1.5 : 1.25), p.y - (isYou ? 3 : -2));
    g.lineTo(p.x + tremor + rad * 0.72, p.y + 5);
    g.closePath();
    g.fill();

    if (isYou && w.target && !isBlind(s.you) && (isAim || hov || hot)) {
      const dst = getBodyOrganCenter('foe', w.target, pic.youLead, pic.foeLead);
      g.save();
      g.strokeStyle = isAim || hot ? '#fff2b8' : 'rgba(235,194,91,0.55)';
      g.lineWidth = hot ? 2.2 : 1.5;
      g.setLineDash([7, 5]);
      g.beginPath();
      g.moveTo(p.x + rad, p.y);
      g.lineTo(dst.x, dst.y);
      g.stroke();
      g.setLineDash([]);
      g.restore();
    }
    if (!pic.hideLabels && isYou) {
      g.font = '800 10px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = w.fed ? '#15100d' : '#faf2dc';
      g.fillText(`${slot + 1}`, p.x + tremor, p.y + 0.5);
    }
  });
}

function drawOrganAnatomy(g: CanvasRenderingContext2D, b: Beast, r: Room, cx: number, cy: number, rx: number, ry: number, cond: OrganCondition, pic: BodyPicture) {
  const isYou = b.side === 'you';
  const dead = cond === 'dead';
  if (dead) {
    // Muted collapsed cleft line inside dead organ — internal silhouette still renders below in grey
    g.fillStyle = '#252220';
    g.beginPath();
    g.ellipse(cx, cy, rx * 0.72, ry * 0.66, 0.12, 0, Math.PI * 2);
    g.fill();
  }

  if (r.id === 'lungs') {
    // Two distinct lung lobes + bronchial Y trachea
    const breathAmp = !pic.still && r.pulse > 0 ? Math.sin(pic.now * (2.2 + b.heartRate / 85)) * 2 : 0;
    g.strokeStyle = tintByVitals('#203842', b, true);
    g.lineWidth = isYou ? 2.4 : 1.6;
    g.beginPath();
    g.moveTo(cx + rx * 0.08, cy - ry * 0.72);
    g.lineTo(cx, cy - ry * 0.1);
    g.lineTo(cx - rx * 0.42, cy + ry * 0.38);
    g.moveTo(cx, cy - ry * 0.1);
    g.lineTo(cx + rx * 0.42, cy + ry * 0.32);
    g.stroke();
    // Pleural rib creases
    g.strokeStyle = 'rgba(205,232,245,0.28)';
    g.lineWidth = 1.4;
    for (const sgn of [-1, 1]) {
      g.beginPath();
      g.ellipse(cx + sgn * (rx * 0.38 + breathAmp * 0.3), cy + ry * 0.1, rx * 0.36, ry * 0.62, sgn * 0.2, 0, Math.PI * 2);
      g.stroke();
    }
  } else if (r.id === 'heart') {
    // Stubby great-vessel stumps crowning the heart + coronary crease
    g.fillStyle = mixHex(tintByVitals('#7d1818', b, true), '#300914', clamp01(b.heartStrain / 100) * 0.75);
    g.strokeStyle = '#140807';
    g.lineWidth = 1.5;
    for (const off of [-0.42, 0.0, 0.42]) {
      g.fillRect(cx + off * rx - 5, cy - ry * 1.15, 10, ry * 0.42);
      g.strokeRect(cx + off * rx - 5, cy - ry * 1.15, 10, ry * 0.42);
    }
    // Diagonal ventricular sulcus
    g.strokeStyle = b.heartStrain >= BODY_FALTER_STRAIN ? '#ffb099' : '#3d0c0c';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(cx - rx * 0.25, cy - ry * 0.35);
    g.quadraticCurveTo(cx + rx * 0.2, cy + ry * 0.05, cx - rx * 0.1, cy + ry * 0.62);
    g.stroke();
    // Physical vertical throttle slider on Mother Tallow's heart (always visible even when dead)
    if (isYou) {
      const norm = (b.heartRate - BODY_BPM_MIN) / (BODY_BPM_MAX - BODY_BPM_MIN);
      g.strokeStyle = dead ? 'rgba(235,215,180,0.85)' : 'rgba(255,242,184,0.72)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(cx + rx * 0.05, cy - ry * 0.58);
      g.lineTo(cx + rx * 0.05, cy + ry * 0.58);
      g.stroke();
      const hy = cy + ry * 0.54 - norm * (ry * 1.08);
      g.fillStyle = dead ? '#ff8a7a' : b.heartStrain >= BODY_FALTER_STRAIN ? '#ff473d' : b.heartRate > BODY_STRAIN_BPM ? '#ff9f66' : '#fff2b8';
      g.fillRect(cx + rx * 0.05 - 6, hy - 3.5, 12, 7);
      g.strokeStyle = '#120a09';
      g.lineWidth = 1.2;
      g.strokeRect(cx + rx * 0.05 - 6, hy - 3.5, 12, 7);
    }
  } else if (r.id === 'gut') {
    // 3 stacked S-coiled intestinal loops
    g.strokeStyle = tintByVitals('#d6a16c', b, true);
    g.lineWidth = isYou ? 6 : 4;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(cx - rx * 0.58, cy - ry * 0.42);
    g.lineTo(cx + rx * 0.58, cy - ry * 0.42);
    g.quadraticCurveTo(cx + rx * 0.78, cy - ry * 0.14, cx + rx * 0.52, cy);
    g.lineTo(cx - rx * 0.52, cy);
    g.quadraticCurveTo(cx - rx * 0.78, cy + ry * 0.24, cx - rx * 0.52, cy + ry * 0.45);
    g.lineTo(cx + rx * 0.58, cy + ry * 0.45);
    g.stroke();
    g.strokeStyle = '#3b2111';
    g.lineWidth = 1.5;
    g.stroke();
    g.lineCap = 'butt';
    g.lineJoin = 'miter';
  } else if (r.id === 'scab') {
    // Overlapping dorsal armor bone plates crowning the back ridge
    const maxPlates = Math.max(1, getMaxScab(b));
    const total = Math.max(3, maxPlates + 1);
    for (let i = 0; i < total; i++) {
      const px = cx + (i - (total - 1) * 0.5) * ((rx * 1.55) / total);
      const active = i < b.scab;
      g.fillStyle = active ? tintByVitals('#e2cfa8', b, false) : '#3d3025';
      g.strokeStyle = '#17100c';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(px - (isYou ? 13 : 8), cy + ry * 0.42);
      g.lineTo(px - (isYou ? 7 : 4), cy - ry * (active ? 0.95 : 0.4));
      g.lineTo(px + (isYou ? 8 : 5), cy - ry * (active ? 0.72 : 0.25));
      g.lineTo(px + (isYou ? 13 : 8), cy + ry * 0.42);
      g.closePath();
      g.fill();
      g.stroke();
    }
  } else if (r.id === 'legs') {
    // Twin muscle bellies with tendon bands & fiber striations
    g.strokeStyle = 'rgba(240,188,162,0.45)';
    g.lineWidth = 1.6;
    for (let i = -2; i <= 2; i++) {
      g.beginPath();
      g.moveTo(cx + i * rx * 0.28 - 4, cy - ry * 0.55);
      g.quadraticCurveTo(cx + i * rx * 0.28 + 6, cy, cx + i * rx * 0.28 - 2, cy + ry * 0.55);
      g.stroke();
    }
  } else if (r.id === 'crop') {
    // Pleated storage pouch lines
    g.strokeStyle = 'rgba(182,235,176,0.42)';
    g.lineWidth = 1.6;
    for (let i = -1; i <= 1; i++) {
      g.beginPath();
      g.moveTo(cx + i * rx * 0.35, cy - ry * 0.75);
      g.quadraticCurveTo(cx + i * rx * 0.48, cy, cx + i * rx * 0.25, cy + ry * 0.75);
      g.stroke();
    }
  } else if (r.id === 'eye') {
    // Pale globe with sharp vertical slit pupil
    g.fillStyle = tintByVitals('#efe5c4', b, false);
    g.beginPath();
    g.ellipse(cx + rx * 0.08, cy, rx * 0.65, ry * 0.62, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#0e0a09';
    g.beginPath();
    g.ellipse(cx + rx * 0.24, cy, rx * 0.16, ry * 0.5, 0, 0, Math.PI * 2);
    g.fill();
  } else if (r.id === 'maw') {
    // Open toothed gullet
    g.fillStyle = '#1f0b0b';
    g.beginPath();
    g.ellipse(cx + rx * 0.12, cy, rx * 0.7, ry * 0.46, -0.08, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#e8dfc8';
    for (let i = -1; i <= 2; i++) {
      const tx = cx + i * (isYou ? 8 : 5);
      g.beginPath();
      g.moveTo(tx - 3, cy - ry * 0.42);
      g.lineTo(tx, cy - ry * 0.08);
      g.lineTo(tx + 3, cy - ry * 0.42);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(tx - 2.5, cy + ry * 0.42);
      g.lineTo(tx + 0.5, cy + ry * 0.1);
      g.lineTo(tx + 3.5, cy + ry * 0.42);
      g.closePath();
      g.fill();
    }
  } else if (r.id === 'throat') {
    // Ringed tracheal tube
    g.strokeStyle = 'rgba(225,198,184,0.48)';
    g.lineWidth = isYou ? 2.4 : 1.6;
    for (let i = -1.5; i <= 1.5; i += 1) {
      g.beginPath();
      g.moveTo(cx + i * rx * 0.42, cy - ry * 0.58);
      g.lineTo(cx + i * rx * 0.34, cy + ry * 0.58);
      g.stroke();
    }
  }
}

function drawOrganConditionMarks(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, cond: OrganCondition) {
  if (cond === 'bruised') {
    // Unmistakable purple-maroon haematoma blotches + fine surface crack
    g.fillStyle = 'rgba(66,18,52,0.72)';
    g.beginPath();
    g.ellipse(cx + rx * 0.28, cy - ry * 0.22, rx * 0.38, ry * 0.32, -0.35, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(92,22,42,0.58)';
    g.beginPath();
    g.ellipse(cx - rx * 0.32, cy + ry * 0.28, rx * 0.26, ry * 0.22, 0.25, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#1b0712';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(cx + rx * 0.08, cy - ry * 0.48);
    g.lineTo(cx + rx * 0.24, cy - ry * 0.14);
    g.stroke();
  } else if (cond === 'torn') {
    // Deep open dark fissure edged in raw bright scarlet
    g.strokeStyle = '#ff4b42';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(cx - rx * 0.48, cy - ry * 0.48);
    g.lineTo(cx + rx * 0.08, cy + ry * 0.06);
    g.lineTo(cx + rx * 0.46, cy - ry * 0.18);
    g.stroke();
    g.strokeStyle = '#140606';
    g.lineWidth = 2.6;
    g.stroke();
  } else if (cond === 'mangled') {
    // Crossed shredded raw clefts across a jagged shrinking organ
    g.strokeStyle = '#ff3b30';
    g.lineWidth = 5.5;
    g.beginPath();
    g.moveTo(cx - rx * 0.62, cy - ry * 0.52);
    g.lineTo(cx + rx * 0.48, cy + ry * 0.42);
    g.moveTo(cx + rx * 0.46, cy - ry * 0.48);
    g.lineTo(cx - rx * 0.42, cy + ry * 0.52);
    g.stroke();
    g.strokeStyle = '#100404';
    g.lineWidth = 3;
    g.stroke();
  }
}

function drawOrgan(g: CanvasRenderingContext2D, s: Fight, b: Beast, r: Room, pic: BodyPicture) {
  const cond = getOrganCondition(r);
  const isYou = b.side === 'you';
  const strainFrac = r.id === 'heart' ? clamp01(b.heartStrain / 100) : 0;

  let pulseScale = 1;
  let jitterX = 0;
  let jitterY = 0;
  if (!pic.still && r.id === 'heart' && r.hp > 0) {
    const bps = b.heartRate / 60;
    // Uneven arrhythmia stutter when strained / faltering
    const wobble = b.heartFaltering || b.heartStrain >= BODY_FALTER_STRAIN
      ? Math.sin(pic.now * 19.3) * 0.12
      : 0;
    const phase = ((pic.now * bps) + wobble + 10) % 1;
    const beat = Math.exp(-Math.pow((phase - 0.12) * 14, 2)) + 0.55 * Math.exp(-Math.pow((phase - 0.30) * 16, 2));
    pulseScale = 1 + strainFrac * 0.13 + beat * (b.heartFaltering ? 0.16 : 0.11);
    if (b.heartFaltering || b.heartStrain >= BODY_FALTER_STRAIN) {
      jitterX = Math.sin(pic.now * 41) * 2.2;
      jitterY = Math.cos(pic.now * 37) * 1.4;
    }
  } else if (!pic.still && r.id === 'lungs' && r.hp > 0 && r.pulse > 0) {
    pulseScale = 1 + Math.sin(pic.now * (1.8 + b.heartRate / 90)) * 0.055;
  }

  const { cx, cy, rx, ry } = getOrganCenterAndRadii(b.side, r.id, pic.youLead, pic.foeLead);
  const poly = getOrganPoly(b.side, r.id, pic.youLead, pic.foeLead, cond, pulseScale);
  const hov = pic.hover?.kind === 'organ' && pic.hover.side === b.side && pic.hover.room === r.id;
  const targeted = !isYou && s.you.weapons.some((w) => w.target === r.id);
  const aimHighlight = !isYou && (pic.aiming !== null || pic.aimMissPulse > 0);
  const airDanger = isYou && r.id === 'lungs' && (r.hp <= 0 || b.breath < BODY_LOW_O2_WARN);

  let fill = cond === 'dead' ? '#4a4542' : tintByVitals(ORGAN_BASE_COL[r.id], b, true);
  if (r.id === 'heart' && cond !== 'dead' && strainFrac > 0) {
    fill = mixHex(fill, '#320a1b', strainFrac * 0.78);
  }
  if (r.maxHp > 0 && r.pulse <= 0 && cond !== 'dead' && r.id !== 'heart' && r.id !== 'eye') {
    fill = mixHex(fill, '#261d1b', 0.42);
  }
  if (r.rot > 0) fill = mixHex(fill, '#6d9922', Math.min(0.45, r.rot / 160));

  g.save();
  if (jitterX || jitterY) g.translate(jitterX, jitterY);
  traceSmoothClosed(g, poly);
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle =
    hov ? '#fff2b8'
      : aimHighlight ? (pic.aimMissPulse > 0 ? '#ffea80' : '#ebc25b')
        : airDanger ? '#ff473d'
          : r.id === 'heart' && (b.heartFaltering || b.heartStrain >= BODY_FALTER_STRAIN) ? '#ff5c4d'
            : cond === 'mangled' ? '#ff6a5c'
              : targeted ? '#ebc25b'
                : cond === 'dead' ? '#1c1918' : '#1a0e0c';
  g.lineWidth = hov || pic.aimMissPulse > 0 || airDanger ? 4 : aimHighlight || targeted || cond === 'mangled' ? 2.6 : 2;
  g.stroke();

  if (cond === 'dead') g.globalAlpha = 0.55;
  drawOrganAnatomy(g, b, r, cx, cy, rx * pulseScale, ry * pulseScale, cond, pic);
  g.globalAlpha = 1;
  drawOrganConditionMarks(g, cx, cy, rx * pulseScale, ry * pulseScale, cond);

  // Corner target brackets appear immediately when aiming starts (stronger pulse on miss)
  if (aimHighlight) {
    const pad = 6;
    const x0 = cx - rx - pad, y0 = cy - ry - pad, x1 = cx + rx + pad, y1 = cy + ry + pad;
    g.strokeStyle = pic.aimMissPulse > 0 ? '#fff2b8' : '#ebc25b';
    g.lineWidth = pic.aimMissPulse > 0 ? 3.2 : 2.1;
    g.beginPath();
    g.moveTo(x0, y0 + 10); g.lineTo(x0, y0); g.lineTo(x0 + 10, y0);
    g.moveTo(x1 - 10, y0); g.lineTo(x1, y0); g.lineTo(x1, y0 + 10);
    g.moveTo(x0, y1 - 10); g.lineTo(x0, y1); g.lineTo(x0 + 10, y1);
    g.moveTo(x1 - 10, y1); g.lineTo(x1, y1); g.lineTo(x1, y1 - 10);
    g.stroke();
  }

  // Loud pulsing double alarm ring on Lungs when dead or O2 < 40% (visible even with no labels)
  if (airDanger) {
    const blink = pic.still ? 1 : 0.45 + 0.55 * Math.abs(Math.sin(pic.now * 6.5));
    g.save();
    g.strokeStyle = blink > 0.72 ? '#fff2b8' : '#ff473d';
    g.lineWidth = 3.2;
    g.globalAlpha = blink;
    g.beginPath();
    g.ellipse(cx, cy, rx + 11, ry + 11, 0, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
  g.restore();

  // Danger motion: spurting wound drops
  if (r.wound > 0) {
    const rateMul = 0.6 + (b.heartRate / BODY_BPM_NORMAL) * (isYou ? (0.3 + 0.7 * (b.clamps[r.id as PulseOrgan] ?? 1)) : 1);
    g.fillStyle = '#e0241d';
    for (let i = 0; i < 4; i++) {
      const t = pic.still ? 0.35 + i * 0.18 : ((pic.now * rateMul * 1.4 + i * 0.25) % 1);
      const dx = cx + (i - 1.5) * 9 + t * 4;
      const dy = cy + t * 34;
      g.beginPath();
      g.arc(dx, dy, 3.2 * (1 - t * 0.35), 0, Math.PI * 2);
      g.fill();
    }
  }
  // Danger motion: bubbling rot blisters
  if (r.rot > 0) {
    g.fillStyle = '#a6e342';
    for (let i = 0; i < 3; i++) {
      const p = pic.still ? 0.4 + i * 0.2 : ((pic.now * 1.1 + i * 0.33) % 1);
      const rxp = cx + (i - 1) * 12;
      const ryp = cy + 10 - p * 22;
      g.beginPath();
      g.arc(rxp, ryp, 3 + Math.sin(p * Math.PI) * 2.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  // Danger motion: lunging ticks
  b.ticks.filter((t) => t.room === r.id).forEach((t, ti) => {
    const jx = pic.still ? 0 : Math.sin(pic.now * 15 + ti * 3) * 3;
    const tx = cx + 16 + ti * 13 + jx;
    const ty = cy - 6;
    g.fillStyle = '#ff44a6';
    g.beginPath();
    g.moveTo(tx, ty - 6); g.lineTo(tx + 6, ty); g.lineTo(tx, ty + 6); g.lineTo(tx - 6, ty);
    g.closePath();
    g.fill();
    g.strokeStyle = '#15080f';
    g.lineWidth = 1.4;
    g.stroke();
  });

  if (!pic.hideLabels && isYou && airDanger) {
    const warn = r.hp <= 0 ? 'LUNGS DEAD — MEND!' : `LOW O₂ · ${Math.ceil(b.breath)}%`;
    g.font = '900 10.5px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const tw = Math.ceil(g.measureText(warn).width) + 12;
    const by = Math.round(cy - ry - 34);
    g.fillStyle = '#541210';
    g.fillRect(Math.round(cx - tw / 2), by, tw, 16);
    g.strokeStyle = '#ff6a5c';
    g.lineWidth = 1.6;
    g.strokeRect(Math.round(cx - tw / 2) + 0.5, by + 0.5, tw - 1, 15);
    g.fillStyle = '#fff2b8';
    g.fillText(warn, cx, by + 8.5);
  } else if (!pic.hideLabels && pic.paused && isYou) {
    g.font = '800 9.5px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const label = `${ORGANS[r.id].name.toUpperCase()} · ${cond.toUpperCase()}`;
    const tw = Math.ceil(g.measureText(label).width) + 8;
    g.fillStyle = 'rgba(14,8,7,0.9)';
    g.fillRect(Math.round(cx - tw / 2), Math.round(cy - ry - 18), tw, 13);
    g.fillStyle = cond === 'dead' ? '#ff8a7a' : cond === 'healthy' ? '#9be894' : '#ffe2a0';
    g.fillText(label, cx, cy - ry - 11.5);
  }
}

/** Crew rendered with pixel sprites from howdahSprites.ts (rotated flat with countdown bar when collapsed). */
function drawCrewFigures(g: CanvasRenderingContext2D, b: Beast, pic: BodyPicture) {
  const pts = getCrewPositions(b, pic.youLead, pic.foeLead);
  const isYou = b.side === 'you';
  const prevSmooth = g.imageSmoothingEnabled;
  g.imageSmoothingEnabled = false;

  pts.forEach((cp) => {
    const c = b.crew.find((k) => k.id === cp.id);
    if (!c) return;
    const sel = isYou && pic.selected.includes(c.id);
    const hov = isYou && pic.hover?.kind === 'crew' && pic.hover.id === c.id;
    const walkFrame: 0 | 1 = !pic.still && c.collapsed <= 0 && (c.path.length > 0 || c.task === 'fight') && Math.floor(pic.now * 6) % 2 === 1 ? 1 : 0;
    const sp = getCrewSprite(c.trade, walkFrame, b.side);
    const w = isYou ? 22 : 14;
    const h = isYou ? 25 : 16;

    if (c.collapsed > 0) {
      g.save();
      g.translate(cp.x, cp.y);
      g.rotate(Math.PI / 2);
      g.drawImage(sp, -w / 2, -h / 2, w, h);
      g.restore();

      // Urgent rescue countdown bar above collapsed body
      const frac = clamp01(c.collapsed / BODY_COLLAPSE_TIME);
      const bw = isYou ? 26 : 16;
      g.fillStyle = '#0e0706';
      g.fillRect(cp.x - bw / 2 - 1, cp.y - 17, bw + 2, 5);
      g.fillStyle = frac < 0.35 ? '#ff3b30' : '#ebc25b';
      g.fillRect(cp.x - bw / 2, cp.y - 16, bw * frac, 3);
      if (isYou && !pic.hideLabels) {
        g.font = '800 8.5px system-ui, sans-serif';
        g.textAlign = 'center';
        g.fillStyle = frac < 0.35 ? '#ff8a7a' : '#ffe2a0';
        g.fillText(`${Math.ceil(c.collapsed)}s`, cp.x, cp.y - 20);
      }
      return;
    }

    if (sel || hov || c.fated) {
      g.strokeStyle = c.fated ? '#ff3b30' : '#fff2b8';
      g.lineWidth = 2;
      g.strokeRect(Math.round(cp.x - w / 2 - 2), Math.round(cp.y - h / 2 - 1), w + 4, h + 2);
    }
    g.drawImage(sp, Math.round(cp.x - w / 2), Math.round(cp.y - h / 2), w, h);
  });

  g.imageSmoothingEnabled = prevSmooth;
}

/** Airways render ONLY while sealed/open OR when pointer hovers directly nearby (zero floating marks). */
function drawAirways(g: CanvasRenderingContext2D, b: Beast, pic: BodyPicture) {
  if (b.side !== 'you') return;
  for (const v of getVents(b)) {
    const p = getVentPos('you', v.room, pic.youLead, pic.foeLead);
    const open = isVentOpen(b, v.room);
    const hov = pic.hover?.kind === 'vent' && pic.hover.room === v.room;
    const near = Boolean(pic.pointer && Math.hypot(pic.pointer.x - p.x, pic.pointer.y - p.y) <= 24);
    if (!open && !hov && !near) continue;
    g.fillStyle = open ? '#e37d2b' : '#2c221d';
    g.strokeStyle = hov ? '#fff2b8' : '#8f7d68';
    g.lineWidth = 1.6;
    g.fillRect(p.x - 7, p.y - 3, 14, 6);
    g.strokeRect(p.x - 7, p.y - 3, 14, 6);
  }
  for (const d of getDoors(b)) {
    const p = getDoorPos('you', d.a, d.b, pic.youLead, pic.foeLead);
    const closed = isDoorClosed(b, d.a, d.b);
    const hov = pic.hover?.kind === 'door' && pic.hover.key === getDoorKey(d.a, d.b);
    const near = Boolean(pic.pointer && Math.hypot(pic.pointer.x - p.x, pic.pointer.y - p.y) <= 24);
    if (!closed && !hov && !near) continue;
    const pa = getBodyOrganCenter('you', d.a, pic.youLead, pic.foeLead);
    const pb = getBodyOrganCenter('you', d.b, pic.youLead, pic.foeLead);
    g.save();
    g.strokeStyle = closed ? 'rgba(201,58,50,0.45)' : 'rgba(214,164,88,0.35)';
    g.lineWidth = 1.2;
    g.setLineDash([4, 4]);
    g.beginPath(); g.moveTo(pa.x, pa.y); g.lineTo(pb.x, pb.y); g.stroke();
    g.setLineDash([]);
    g.restore();

    g.fillStyle = closed ? '#c93a32' : '#d6a458';
    g.strokeStyle = hov ? '#fff2b8' : '#120a09';
    g.lineWidth = 1.4;
    g.fillRect(p.x - 5, p.y - 3, 10, 2.5);
    g.fillRect(p.x - 5, p.y + 0.5, 10, 2.5);
    g.strokeRect(p.x - 5, p.y - 3, 10, 6);
  }
}

function drawBeast(g: CanvasRenderingContext2D, s: Fight, b: Beast, pic: BodyPicture, blindSilhouette: boolean) {
  const isYou = b.side === 'you';
  const box = getBox(b.side, pic.youLead, pic.foeLead);
  const groundY = isYou ? YOU_GROUND_Y : FOE_GROUND_Y;
  const trace = isYou ? traceMotherTallowOutline : traceGauntOutline;

  drawTail(g, b, box, pic, blindSilhouette);
  drawLimbPair(g, b, box, groundY, pic, blindSilhouette, 'far');

  trace(g, box.x, box.y, box.w, box.h, 0);
  if (blindSilhouette) {
    g.fillStyle = '#140f0e';
    g.fill();
    g.strokeStyle = pic.aiming !== null || pic.aimMissPulse > 0 ? '#ffea80' : '#332622';
    g.lineWidth = pic.aiming !== null || pic.aimMissPulse > 0 ? 3.5 : 2;
    g.stroke();
    drawLimbPair(g, b, box, groundY, pic, blindSilhouette, 'near');
    return;
  }

  g.fillStyle = tintByVitals(isYou ? '#4a2b20' : '#33424c', b, false);
  g.fill();
  g.strokeStyle = b.spur > 0 ? '#fff2b8' : b.lead <= 0 ? '#ff5c4d' : b.lead < RACE_CHOKE_LEAD ? '#e37d2b' : '#140b09';
  g.lineWidth = b.spur > 0 || b.lead < RACE_CHOKE_LEAD ? 4 : 2.5;
  g.stroke();

  g.save();
  trace(g, box.x, box.y, box.w, box.h, isYou ? 12 : 8);
  g.fillStyle = tintByVitals(isYou ? '#241210' : '#161f24', b, true);
  g.fill();
  g.restore();

  // Jaw-hinge crease & nostril mark on Mother Tallow's head
  if (isYou) {
    g.strokeStyle = 'rgba(20,10,8,0.65)';
    g.lineWidth = 2.2;
    g.beginPath();
    g.arc(box.x + box.w * 0.855, box.y + box.h * 0.56, 20, Math.PI * 0.55, Math.PI * 1.15);
    g.stroke();
    g.fillStyle = '#170d0b';
    g.beginPath();
    g.ellipse(box.x + box.w * 1.005, box.y + box.h * 0.34, 4.5, 2.5, -0.35, 0, Math.PI * 2);
    g.fill();
  }

  drawLimbPair(g, b, box, groundY, pic, blindSilhouette, 'near');
  drawArteries(g, b, pic);
  for (const r of b.rooms) drawOrgan(g, s, b, r, pic);
  if (isYou) drawVesselClamps(g, b, pic);
  drawWeaponSacs(g, s, b, pic);
  drawCrewFigures(g, b, pic);
  drawAirways(g, b, pic);
}

function drawProjectilesAndTooltip(g: CanvasRenderingContext2D, s: Fight, pic: BodyPicture) {
  for (const sh of s.shots) {
    const fm = getBodyOrganCenter(sh.from, 'maw', pic.youLead, pic.foeLead);
    const tm = getBodyOrganCenter(sh.from === 'you' ? 'foe' : 'you', sh.target, pic.youLead, pic.foeLead);
    const px = fm.x + (tm.x - fm.x) * sh.t;
    const py = fm.y + (tm.y - fm.y) * sh.t - Math.sin(Math.PI * sh.t) * 32;
    const def = WEAPONS[sh.weapon];
    g.fillStyle = def.ticks ? '#ff6ec7' : def.rot ? '#b4f542' : def.pierce ? '#ff5c4d' : '#fff2b8';
    g.beginPath();
    g.arc(px, py, 6, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#140c0a';
    g.lineWidth = 1.6;
    g.stroke();
  }

  if (pic.aiming !== null && pic.aimDragTo) {
    const from = getWeaponSacPos(s.you, pic.aiming, pic.youLead, pic.foeLead);
    g.save();
    g.strokeStyle = '#fff2b8';
    g.lineWidth = 2;
    g.setLineDash([6, 4]);
    g.beginPath();
    g.moveTo(from.x, from.y);
    g.lineTo(pic.aimDragTo.x, pic.aimDragTo.y);
    g.stroke();
    g.setLineDash([]);
    g.restore();
  }

  if (pic.hideLabels || !pic.hover) return;

  let text = '';
  const h = pic.hover;
  if (h.kind === 'clamp') text = describeVesselClamp(s.you, h.id);
  else if (h.kind === 'organ') text = describeBodyOrgan(s, s[h.side], h.room);
  else if (h.kind === 'weapon') {
    const w = s[h.side].weapons[h.slot];
    if (w) {
      const def = WEAPONS[w.id];
      text = `${def.name}: ${w.fed ? `${Math.round((w.charge / def.charge) * 100)}% charged` : 'starved of gut flow'}. ${def.blurb}`;
    }
  } else if (h.kind === 'crew') {
    const c = s.you.crew.find((k) => k.id === h.id);
    if (c) {
      text = c.collapsed > 0
        ? `${c.name} is COLLAPSED (${Math.ceil(c.collapsed)}s left)! Click to send someone to drag them to the Crop.`
        : `${c.name} (${TRADES[c.trade].name}) · ${Math.ceil(c.hp)}/${CREW_HP} HP · ${ORGANS[c.room].name}`;
    }
  } else if (h.kind === 'vent') {
    text = `${ORGANS[h.room].name} flank vent: ${isVentOpen(s.you, h.room) ? 'OPEN (draining ash air)' : 'sealed'}. Click to toggle.`;
  } else if (h.kind === 'door') {
    text = `Airway door (${ORGANS[h.a].name}–${ORGANS[h.b].name}): ${isDoorClosed(s.you, h.a, h.b) ? 'sealed' : 'open'}. Click to toggle.`;
  } else if (h.kind === 'foe_silhouette') {
    text = 'Your Eye is ruined — enemy organs cannot be read.';
  }
  if (!text) return;

  g.font = '600 12px system-ui, sans-serif';
  const maxW = 580;
  const tw = Math.min(maxW, Math.ceil(g.measureText(text).width) + 20);
  const tx = Math.max(12, Math.min(BODY_FIELD_W - tw - 12, Math.round(pic.hover.x - tw / 2)));
  const ty = Math.max(10, Math.min(BODY_FIELD_H - 36, Math.round(pic.hover.y - 62)));
  g.fillStyle = 'rgba(14,8,7,0.95)';
  g.fillRect(tx, ty, tw, 26);
  g.strokeStyle = '#ba8332';
  g.lineWidth = 1.4;
  g.strokeRect(tx + 0.5, ty + 0.5, tw - 1, 25);
  g.fillStyle = '#faf2dc';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText(text, tx + 10, ty + 13.5, maxW - 16);
}

export function drawBodyFight(g: CanvasRenderingContext2D, s: Fight, pic: BodyPicture) {
  g.save();
  g.clearRect(0, 0, BODY_FIELD_W, BODY_FIELD_H);
  drawSkyAndGround(g, pic);
  drawAshWall(g, pic);

  const blind = isBlind(s.you);
  drawBeast(g, s, s.foe, pic, blind);
  drawBeast(g, s, s.you, pic, false);
  drawProjectilesAndTooltip(g, s, pic);

  if (!pic.hideLabels) {
    const labelBoxes: { cx: number; cy: number; hw: number; hh: number }[] = [];
    for (const r of s.you.rooms) {
      const oc = getOrganCenterAndRadii('you', r.id, pic.youLead, pic.foeLead);
      if (r.id === 'lungs' && (r.hp <= 0 || s.you.breath < BODY_LOW_O2_WARN)) {
        labelBoxes.push({ cx: oc.cx, cy: oc.cy - oc.ry - 26, hw: 74, hh: 13 });
      } else if (pic.paused) {
        labelBoxes.push({ cx: oc.cx, cy: oc.cy - oc.ry - 11.5, hw: 58, hh: 11 });
      }
    }

    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const roomSeen = new Map<string, number>();
    for (const f of s.fx) {
      if (!f.text) continue;
      if (f.side === 'foe' && blind) continue;
      const key = `${f.side}:${f.room}`;
      const idx = roomSeen.get(key) ?? 0;
      roomSeen.set(key, idx + 1);
      const c = getOrganCenterAndRadii(f.side, f.room, pic.youLead, pic.foeLead);
      const drift = pic.still ? 2 : f.t * 12;
      let x: number;
      let y: number;
      if (f.side === 'you') {
        if (f.room === 'crop') {
          x = c.cx - c.rx - 28;
          y = c.cy - 8 + idx * 15 + drift;
        } else if (f.room === 'scab') {
          x = c.cx - c.rx * 0.42;
          y = c.cy + c.ry + 14 + idx * 15 + drift;
        } else if (f.room === 'heart') {
          x = c.cx + c.rx + 30;
          y = c.cy + 6 + idx * 15 + drift;
        } else if (f.room === 'lungs') {
          x = c.cx - 24;
          y = c.cy + c.ry + 14 + idx * 15 + drift;
        } else if (f.room === 'gut') {
          x = c.cx + c.rx + 32;
          y = c.cy - 8 + idx * 15 + drift;
        } else if (f.room === 'throat') {
          x = c.cx - 22;
          y = c.cy + c.ry + 14 + idx * 15 + drift;
        } else if (f.room === 'eye') {
          x = c.cx + c.rx + 26;
          y = c.cy - 4 + idx * 15 + drift;
        } else {
          x = c.cx + c.rx * 0.35;
          y = c.cy + c.ry + 13 + idx * 15 + drift;
        }
        for (let pass = 0; pass < 3; pass++) {
          let moved = false;
          for (const box of labelBoxes) {
            if (Math.abs(x - box.cx) < box.hw + 26 && Math.abs(y - box.cy) < box.hh + 9) {
              y = box.cy + box.hh + 11;
              moved = true;
            }
          }
          if (!moved) break;
        }
      } else {
        x = c.cx + c.rx * 0.35;
        y = c.cy + c.ry + 13 + idx * 15 + drift;
      }
      x = Math.max(28, Math.min(BODY_FIELD_W - 28, x));
      y = Math.max(16, Math.min(BODY_FIELD_H - 12, y));
      g.globalAlpha = Math.max(0, Math.min(1, (1.4 - f.t) * 2));
      g.font = '800 13px system-ui, sans-serif';
      g.strokeStyle = '#0c0908';
      g.lineWidth = 3;
      const label = /^[-+]\d+$/.test(f.text) ? `${Number(f.text) * BODY_LITRES_PER_BLOOD} L` : f.text;
      g.strokeText(label, x, y);
      g.fillStyle = f.kind === 'miss' ? '#8ed2e8' : f.kind === 'scab' ? '#e3d5b5' : f.kind === 'feed' ? '#9be894' : '#ff8a7a';
      g.fillText(label, x, y);
      g.globalAlpha = 1;
    }
  }
  g.restore();
}
