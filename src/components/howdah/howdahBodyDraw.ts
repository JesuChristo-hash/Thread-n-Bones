/**
 * Howdah Body-as-UI (?howdah&body): organic cutaway renderer and hit-tester.
 * Plain flat shapes, zero canvas filters or shadowBlur, respects Lite Mode / reduced motion.
 * Pure reader: never mutates Fight or RNG.
 */
import {
  BODY_BPM_NORMAL, BODY_LITRES_PER_BLOOD, BREATH_CHOKE, CREW_HP, ORGANS,
  RACE_CHOKE_LEAD, TRADES, WEAPONS,
} from '../../utils/howdah/howdahDefs';
import type { OrganCondition, OrganId, PulseOrgan, Side, WeaponId } from '../../utils/howdah/howdahDefs';
import {
  describeBodyOrgan, describeVesselClamp, getDoorKey, getDoors, getGaitLabel, getMaxScab,
  getOrganCondition, getRoom, getVents, isBlind, isCharged, isDoorClosed, isVentOpen,
} from '../../utils/howdah/howdahEngine';
import type { Beast, Fight, Room } from '../../utils/howdah/howdahEngine';
import { hash2 } from './howdahPixel';

export const BODY_FIELD_W = 1280;
export const BODY_FIELD_H = 644;

const YOU_BOX = { x: 240, y: 304, w: 860, h: 310 };
const FOE_BOX = { y: 44, w: 580, h: 200 };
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
  feedAsk: number | null;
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
  const rel = Math.max(-310, Math.min(280, (foeLead - youLead) * 5.2));
  return Math.round(350 + rel);
}

const getBox = (side: Side, youLead: number, foeLead: number) =>
  side === 'you' ? YOU_BOX : { x: getFoeOriginX(youLead, foeLead), y: FOE_BOX.y, w: FOE_BOX.w, h: FOE_BOX.h };

/** Normalized anatomical polygons for each organ (0..1 within its beast box, facing right). */
const ORGAN_POLYS: Record<OrganId, Pt[]> = {
  crop:   [{ x: 0.13, y: 0.30 }, { x: 0.21, y: 0.22 }, { x: 0.28, y: 0.31 }, { x: 0.27, y: 0.47 }, { x: 0.20, y: 0.54 }, { x: 0.11, y: 0.44 }],
  legs:   [{ x: 0.11, y: 0.60 }, { x: 0.24, y: 0.56 }, { x: 0.33, y: 0.68 }, { x: 0.31, y: 0.88 }, { x: 0.19, y: 0.91 }, { x: 0.09, y: 0.78 }],
  scab:   [{ x: 0.29, y: 0.18 }, { x: 0.41, y: 0.08 }, { x: 0.55, y: 0.08 }, { x: 0.65, y: 0.18 }, { x: 0.59, y: 0.28 }, { x: 0.34, y: 0.28 }],
  heart:  [{ x: 0.41, y: 0.37 }, { x: 0.50, y: 0.33 }, { x: 0.57, y: 0.44 }, { x: 0.54, y: 0.60 }, { x: 0.45, y: 0.64 }, { x: 0.38, y: 0.52 }],
  lungs:  [{ x: 0.60, y: 0.30 }, { x: 0.70, y: 0.22 }, { x: 0.79, y: 0.33 }, { x: 0.77, y: 0.49 }, { x: 0.67, y: 0.55 }, { x: 0.59, y: 0.45 }],
  gut:    [{ x: 0.37, y: 0.69 }, { x: 0.51, y: 0.65 }, { x: 0.66, y: 0.69 }, { x: 0.64, y: 0.89 }, { x: 0.49, y: 0.93 }, { x: 0.36, y: 0.86 }],
  throat: [{ x: 0.66, y: 0.55 }, { x: 0.77, y: 0.51 }, { x: 0.85, y: 0.53 }, { x: 0.84, y: 0.67 }, { x: 0.74, y: 0.69 }, { x: 0.65, y: 0.65 }],
  eye:    [{ x: 0.84, y: 0.24 }, { x: 0.89, y: 0.20 }, { x: 0.93, y: 0.26 }, { x: 0.91, y: 0.34 }, { x: 0.86, y: 0.35 }, { x: 0.82, y: 0.30 }],
  maw:    [{ x: 0.84, y: 0.44 }, { x: 0.94, y: 0.42 }, { x: 0.99, y: 0.53 }, { x: 0.97, y: 0.68 }, { x: 0.88, y: 0.72 }, { x: 0.83, y: 0.60 }],
};

const ORGAN_BASE_COL: Record<OrganId, string> = {
  heart: '#9e2624',
  lungs: '#477688',
  scab: '#8c7250',
  gut: '#946234',
  legs: '#78503c',
  crop: '#427549',
  eye: '#b59d5e',
  maw: '#7a2f2e',
  throat: '#6b4741',
};

function getOrganPoly(side: Side, id: OrganId, youLead: number, foeLead: number, cond: OrganCondition, scalePulse = 1): Pt[] {
  const box = getBox(side, youLead, foeLead);
  const raw = ORGAN_POLYS[id].map((p) => ({ x: box.x + p.x * box.w, y: box.y + p.y * box.h }));
  const cx = raw.reduce((a, p) => a + p.x, 0) / raw.length;
  const cy = raw.reduce((a, p) => a + p.y, 0) / raw.length;
  const condScale = cond === 'dead' ? 0.68 : cond === 'mangled' ? 0.84 : 1;
  const s = condScale * scalePulse;

  return raw.map((p, i) => {
    let dx = (p.x - cx) * s;
    let dy = (p.y - cy) * s;
    if (cond === 'bruised') {
      if (i === 1) { dx *= 0.82; dy *= 0.82; }
      if (i === 2) { dx *= 1.1; dy *= 1.08; }
    } else if (cond === 'torn') {
      if (i === 1) { dx *= 0.62; dy *= 0.64; }
      if (i === 4) { dx *= 1.06; dy *= 1.04; }
    } else if (cond === 'mangled') {
      if (i === 1 || i === 4) { dx *= 0.56; dy *= 0.56; }
      if (i === 2 || i === 5) { dx *= 1.12; dy *= 1.08; }
    } else if (cond === 'dead') {
      if (i % 2 === 1) { dx *= 0.66; dy *= 0.66; }
    }
    return { x: cx + dx, y: cy + dy };
  });
}

export function getBodyOrganCenter(side: Side, id: OrganId, youLead: number, foeLead: number): Pt {
  const box = getBox(side, youLead, foeLead);
  const raw = ORGAN_POLYS[id];
  return {
    x: box.x + (raw.reduce((a, p) => a + p.x, 0) / raw.length) * box.w,
    y: box.y + (raw.reduce((a, p) => a + p.y, 0) / raw.length) * box.h,
  };
}

function getWeaponSacPos(b: Beast, slot: number, youLead: number, foeLead: number): Pt {
  const box = getBox(b.side, youLead, foeLead);
  const count = Math.max(1, b.weapons.length);
  const span = b.side === 'you' ? [0.40, 0.54, 0.68] : [0.39, 0.53, 0.67];
  const nx = span[slot] ?? (0.38 + (slot / count) * 0.34);
  return { x: box.x + nx * box.w, y: box.y + box.h * (b.side === 'you' ? 0.96 : 0.96) };
}

function getVesselGeometry(side: Side, id: PulseOrgan, youLead: number, foeLead: number) {
  const p0 = getBodyOrganCenter(side, 'heart', youLead, foeLead);
  const p2 = getBodyOrganCenter(side, id, youLead, foeLead);
  const mx = (p0.x + p2.x) * 0.5;
  const my = (p0.y + p2.y) * 0.5;
  const arch = id === 'scab' ? -28 : id === 'lungs' ? -18 : id === 'legs' ? 24 : id === 'gut' ? 18 : -16;
  const p1 = { x: mx, y: my + arch };
  const mid = bezPt(p0, p1, p2, 0.52);
  const tan = bezTan(p0, p1, p2, 0.52);
  return { p0, p1, p2, mid, tan };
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

function traceBodyOutline(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const pts: Pt[] = [
    { x: x - w * 0.02, y: y + h * 0.56 }, // tail root
    { x: x + w * 0.04, y: y + h * 0.28 }, // rump
    { x: x + w * 0.22, y: y + h * 0.14 }, // back rear
    { x: x + w * 0.45, y: y + h * 0.03 }, // dorsal hump
    { x: x + w * 0.67, y: y + h * 0.09 }, // shoulders
    { x: x + w * 0.84, y: y + h * 0.16 }, // skull brow
    { x: x + w * 1.03, y: y + h * 0.34 }, // snout tip
    { x: x + w * 1.01, y: y + h * 0.62 }, // lower jaw
    { x: x + w * 0.87, y: y + h * 0.77 }, // neck throat
    { x: x + w * 0.71, y: y + h * 0.94 }, // chest belly
    { x: x + w * 0.38, y: y + h * 0.97 }, // mid belly
    { x: x + w * 0.14, y: y + h * 0.90 }, // flank rear
    { x: x + w * 0.01, y: y + h * 0.74 }, // rear leg crease
  ];
  traceSmoothClosed(g, pts);
}

function getVentPos(side: Side, room: OrganId, youLead: number, foeLead: number): Pt {
  const box = getBox(side, youLead, foeLead);
  const map: Partial<Record<OrganId, Pt>> = {
    scab: { x: 0.46, y: 0.05 },
    lungs: { x: 0.70, y: 0.15 },
    eye: { x: 0.87, y: 0.17 },
    crop: { x: 0.08, y: 0.38 },
    legs: { x: 0.20, y: 0.94 },
  };
  const norm = map[room] ?? { x: 0.5, y: 0.1 };
  return { x: box.x + norm.x * box.w, y: box.y + norm.y * box.h };
}

function getCrewPositions(b: Beast, youLead: number, foeLead: number): Array<{ id: number; room: OrganId; x: number; y: number }> {
  const counts = new Map<OrganId, number>();
  return b.crew.map((c) => {
    const center = getBodyOrganCenter(b.side, c.room, youLead, foeLead);
    const idx = counts.get(c.room) ?? 0;
    counts.set(c.room, idx + 1);
    const offX = (idx - 0.5) * 18;
    const offY = b.side === 'you' ? 16 : 8;
    return { id: c.id, room: c.room, x: center.x + offX, y: center.y + offY };
  });
}

export function hitTestBodyPoint(s: Fight, pic: BodyPicture, x: number, y: number): BodyHit {
  const { youLead, foeLead } = pic;
  const blind = isBlind(s.you);

  // 1. Mother Tallow vessel clamps
  for (const id of VESSEL_ORGANS) {
    if (!s.you.rooms.some((r) => r.id === id)) continue;
    const { mid } = getVesselGeometry('you', id, youLead, foeLead);
    if (Math.hypot(x - mid.x, y - mid.y) <= 17) return { kind: 'clamp', id, x: mid.x, y: mid.y };
  }
  // 2. Mother Tallow weapon sacs
  for (let i = 0; i < s.you.weapons.length; i++) {
    const p = getWeaponSacPos(s.you, i, youLead, foeLead);
    if (Math.hypot(x - p.x, y - p.y) <= 26) return { kind: 'weapon', side: 'you', slot: i, x: p.x, y: p.y };
  }
  // 3. Flank vents on Mother Tallow
  for (const v of getVents(s.you)) {
    const p = getVentPos('you', v.room, youLead, foeLead);
    if (Math.hypot(x - p.x, y - p.y) <= 12) return { kind: 'vent', room: v.room, x: p.x, y: p.y };
  }
  // 4. Airway sphincter doors between adjacent organs on Mother Tallow
  for (const d of getDoors(s.you)) {
    const pa = getBodyOrganCenter('you', d.a, youLead, foeLead);
    const pb = getBodyOrganCenter('you', d.b, youLead, foeLead);
    const mx = (pa.x + pb.x) * 0.5;
    const my = (pa.y + pb.y) * 0.5;
    if (Math.hypot(x - mx, y - my) <= 9) return { kind: 'door', a: d.a, b: d.b, key: d.key, x: mx, y: my };
  }
  // 5. Mother Tallow crew figures
  const crewPts = getCrewPositions(s.you, youLead, foeLead);
  for (let i = crewPts.length - 1; i >= 0; i--) {
    const cp = crewPts[i];
    if (Math.hypot(x - cp.x, y - cp.y) <= 13) return { kind: 'crew', id: cp.id, room: cp.room, x: cp.x, y: cp.y };
  }
  // 6. Mother Tallow Heart first (throttle drag priority), then remaining organs
  const heartPoly = getOrganPoly('you', 'heart', youLead, foeLead, getOrganCondition(getRoom(s.you, 'heart')));
  if (pointInPoly(x, y, heartPoly)) {
    const hc = getBodyOrganCenter('you', 'heart', youLead, foeLead);
    return { kind: 'organ', side: 'you', room: 'heart', x: hc.x, y: hc.y };
  }
  for (const r of s.you.rooms) {
    if (r.id === 'heart') continue;
    const poly = getOrganPoly('you', r.id, youLead, foeLead, getOrganCondition(r));
    if (pointInPoly(x, y, poly)) {
      const c = getBodyOrganCenter('you', r.id, youLead, foeLead);
      return { kind: 'organ', side: 'you', room: r.id, x: c.x, y: c.y };
    }
  }
  // 7. Enemy organs (or whole dark silhouette when blind)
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
  // Enemy weapon sacs map to aiming at foe's gut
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

  // Far horizon dunes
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

  // Far & near ash tracks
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
  // Core burning ash mass
  g.fillStyle = '#2b0d09';
  g.fillRect(0, 0, Math.max(20, ashFrontX - 18), BODY_FIELD_H);

  // Rolling ember edge
  const edgeGrad = g.createLinearGradient(Math.max(0, ashFrontX - 60), 0, ashFrontX + 95, 0);
  edgeGrad.addColorStop(0, 'rgba(130,28,16,0.95)');
  edgeGrad.addColorStop(0.55, 'rgba(186,66,28,0.48)');
  edgeGrad.addColorStop(1, 'rgba(186,66,28,0)');
  g.fillStyle = edgeGrad;
  g.fillRect(Math.max(0, ashFrontX - 60), 0, 155, BODY_FIELD_H);

  // Organic ash billows moving vertically/horizontally when not still
  g.fillStyle = '#5c1a12';
  for (let y = 0; y < BODY_FIELD_H; y += 34) {
    const wave = pic.still ? 0 : Math.sin(pic.now * 3.8 + y * 0.04) * 9;
    const rad = 18 + Math.round(hash2(y, 3, 11) * 14);
    g.beginPath();
    g.arc(ashFrontX - 20 + wave, y + 12, rad, 0, Math.PI * 2);
    g.fill();
  }

  // Hot ember rim
  g.strokeStyle = pic.youLead < RACE_CHOKE_LEAD ? '#ff6a4f' : '#cc4a2b';
  g.lineWidth = pic.youLead <= 0 ? 4 : 2;
  g.beginPath();
  for (let y = 0; y <= BODY_FIELD_H; y += 28) {
    const jx = pic.still ? 0 : Math.sin(pic.now * 5.2 + y * 0.06) * 5;
    if (y === 0) g.moveTo(ashFrontX + jx, y);
    else g.lineTo(ashFrontX + jx, y);
  }
  g.stroke();

  // Choking smoke spilling over Mother Tallow's rear flank when below choke threshold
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

function drawLegs(g: CanvasRenderingContext2D, b: Beast, box: { x: number; y: number; w: number; h: number }, groundY: number, pic: BodyPicture) {
  const gait = getGaitLabel(b);
  const legCol = gait === 'drag' ? tintByVitals('#6e2e29', b, false) : tintByVitals(b.side === 'you' ? '#59392a' : '#3e4d57', b, false);
  const freq = gait === 'gallop' ? (b.spur > 0 ? 11.5 : 8) : gait === 'labour' ? 5.6 : gait === 'limp' ? 4.2 : 2.3;
  const amp = gait === 'gallop' ? (b.spur > 0 ? 22 : 16) : gait === 'labour' ? 11 : gait === 'limp' ? 7 : 3;
  const xs = [0.16, 0.27, 0.67, 0.78];

  for (let i = 0; i < xs.length; i++) {
    const hipX = box.x + xs[i] * box.w;
    const hipY = box.y + box.h * 0.82;
    const ph = (pic.still ? i * 1.4 : pic.now * freq) + i * 1.6;
    const swing = gait === 'drag' ? -box.w * 0.06 + Math.sin(ph) * amp : Math.sin(ph) * amp;
    const lift = gait === 'drag' ? 0 : Math.max(0, -Math.cos(ph)) * (gait === 'limp' && i % 2 === 0 ? 2 : 7);
    const fx = hipX + swing;
    const fy = groundY - lift;
    const kx = (hipX + fx) * 0.5 + (gait === 'drag' ? -10 : i < 2 ? -6 : 6);
    const ky = (hipY + fy) * 0.5;
    g.strokeStyle = legCol;
    g.lineWidth = b.side === 'you' ? (i % 2 === 0 ? 18 : 14) : (i % 2 === 0 ? 12 : 9);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(hipX, hipY);
    g.lineTo(kx, ky);
    g.lineTo(fx, fy);
    g.stroke();
  }
  g.lineCap = 'butt';
  g.lineJoin = 'miter';
}

function drawArteries(g: CanvasRenderingContext2D, b: Beast, pic: BodyPicture) {
  const isYou = b.side === 'you';
  for (const id of VESSEL_ORGANS) {
    if (!b.rooms.some((r) => r.id === id)) continue;
    const { p0, p1, p2 } = getVesselGeometry(b.side, id, pic.youLead, pic.foeLead);
    const wave = b.vesselWave[id];
    const segs = Math.max(4, Math.min(18, wave.length || 8));

    // Outer dark vessel wall
    g.strokeStyle = '#1f0d0c';
    g.lineWidth = isYou ? 11 : 7;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(p0.x, p0.y);
    g.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
    g.stroke();

    // Animated traveling blood segments (index 0 arrives at organ, length-1 left heart)
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const wIdx = Math.max(0, Math.min(wave.length - 1, Math.floor((1 - (t0 + t1) * 0.5) * wave.length)));
      const flow = wave.length ? wave[wIdx] : 0;
      const norm = clamp01(flow / 3.2);
      const a = bezPt(p0, p1, p2, t0);
      const c = bezPt(p0, p1, p2, t1);
      g.strokeStyle = norm < 0.08 ? '#3d1c1b' : mixHex('#661717', '#ff3b30', norm);
      g.lineWidth = (isYou ? 3 : 2) + norm * (isYou ? 5.5 : 3.5);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(c.x, c.y);
      g.stroke();
    }
    g.lineCap = 'butt';

    // Surgical Clamp handles drawn in drawVesselClamps above organs so all 5 are unobstructed
  }
}

function drawVesselClamps(g: CanvasRenderingContext2D, b: Beast, pic: BodyPicture) {
  for (const id of VESSEL_ORGANS) {
    if (!b.rooms.some((r) => r.id === id)) continue;
    const { mid, tan } = getVesselGeometry('you', id, pic.youLead, pic.foeLead);
    const open = b.clamps[id];
    const hov = (pic.hover?.kind === 'clamp' && pic.hover.id === id) || pic.clampDrag === id;
    const nx = -tan.y;
    const ny = tan.x;
    const gap = open * 9;

    g.fillStyle = hov ? '#fff2b8' : open <= 0.08 ? '#7a2520' : '#c9b48a';
    g.strokeStyle = '#140c0a';
    g.lineWidth = 1.8;

    for (const sgn of [-1, 1]) {
      const jx = mid.x + nx * sgn * (gap + 4.5);
      const jy = mid.y + ny * sgn * (gap + 4.5);
      g.beginPath();
      g.arc(jx, jy, 4.5, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.strokeStyle = hov ? '#fff2b8' : open <= 0.08 ? '#ff6a5c' : 'rgba(235,194,91,0.85)';
    g.lineWidth = hov ? 2.5 : 1.5;
    g.beginPath();
    g.arc(mid.x, mid.y, 13, 0, Math.PI * 2);
    g.stroke();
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
    const baseR = isYou ? 21 : 15;
    const rad = baseR * (0.72 + frac * 0.62);
    const col = def.ticks ? '#b8327e' : def.rot ? '#7ba82a' : def.pierce ? '#c93a32' : '#c9934c';
    const hov = pic.hover?.kind === 'weapon' && pic.hover.side === b.side && pic.hover.slot === slot;
    const isAim = isYou && pic.aiming === slot;

    // Connecting stalk into belly
    g.strokeStyle = tintByVitals('#42201d', b, true);
    g.lineWidth = isYou ? 10 : 7;
    g.beginPath();
    g.moveTo(p.x, p.y - (isYou ? 26 : 18));
    g.lineTo(p.x + tremor, p.y);
    g.stroke();

    // Swelling organic sac bulb
    g.fillStyle = !w.fed ? '#473934' : mixHex(tintByVitals(col, b, true), '#ffe8a8', hot ? 0.35 : frac * 0.2);
    g.strokeStyle = isAim || hov ? '#fff2b8' : hot ? '#fff2b8' : !w.fed ? '#7d685e' : '#140c0a';
    g.lineWidth = isAim || hov ? 3 : hot ? 2.5 : 1.8;
    g.beginPath();
    g.ellipse(p.x + tremor, p.y, rad * 1.05, rad * 0.85, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Nozzle shape differentiates weapon kind without text
    g.fillStyle = !w.fed ? '#1a1413' : col;
    g.beginPath();
    g.moveTo(p.x + tremor + rad * 0.72, p.y - 5);
    g.lineTo(p.x + tremor + rad * (def.pierce ? 1.5 : 1.25), p.y - (isYou ? 3 : -2));
    g.lineTo(p.x + tremor + rad * 0.72, p.y + 5);
    g.closePath();
    g.fill();

    // Target line when hovered or aiming or charged
    if (isYou && w.target && (!isBlind(s.you)) && (isAim || hov || hot)) {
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

function drawOrgan(g: CanvasRenderingContext2D, s: Fight, b: Beast, r: Room, pic: BodyPicture) {
  const cond = getOrganCondition(r);
  const isYou = b.side === 'you';
  let pulseScale = 1;
  if (!pic.still && r.id === 'heart' && r.hp > 0) {
    const bps = b.heartRate / 60;
    const phase = (pic.now * bps) % 1;
    const beat = Math.exp(-Math.pow((phase - 0.12) * 14, 2)) + 0.55 * Math.exp(-Math.pow((phase - 0.30) * 16, 2));
    pulseScale = 1 + beat * 0.11;
  } else if (!pic.still && r.id === 'lungs' && r.hp > 0 && r.pulse > 0) {
    pulseScale = 1 + Math.sin(pic.now * (1.8 + b.heartRate / 90)) * 0.05;
  }
  const poly = getOrganPoly(b.side, r.id, pic.youLead, pic.foeLead, cond, pulseScale);
  const center = getBodyOrganCenter(b.side, r.id, pic.youLead, pic.foeLead);
  const hov = pic.hover?.kind === 'organ' && pic.hover.side === b.side && pic.hover.room === r.id;
  const targeted = !isYou && s.you.weapons.some((w) => w.target === r.id);

  // Colour follows vitality & condition; dead is ash-slate, low blood pale, low breath blue
  let fill = cond === 'dead' ? '#363230' : tintByVitals(ORGAN_BASE_COL[r.id], b, true);
  if (r.maxHp > 0 && r.pulse <= 0 && cond !== 'dead' && r.id !== 'heart' && r.id !== 'eye') {
    fill = mixHex(fill, '#261d1b', 0.42);
  }
  if (r.rot > 0) fill = mixHex(fill, '#6d9922', Math.min(0.45, r.rot / 160));

  traceSmoothClosed(g, poly);
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = hov ? '#fff2b8' : targeted ? '#ebc25b' : cond === 'dead' ? '#1c1918' : '#1a0e0c';
  g.lineWidth = hov ? 3.5 : targeted ? 2.5 : 2;
  g.stroke();

  // Internal anatomical mark per organ & shape tear/scar lines
  if (r.id === 'scab' && cond !== 'dead') {
    const maxPlates = getMaxScab(b);
    for (let i = 0; i < b.scab; i++) {
      const px = center.x + (i - (Math.max(1, maxPlates) - 1) * 0.5) * (isYou ? 34 : 22);
      g.fillStyle = tintByVitals('#d6c49e', b, false);
      g.beginPath();
      g.moveTo(px - 10, center.y - 4);
      g.lineTo(px, center.y - (isYou ? 18 : 12));
      g.lineTo(px + 10, center.y - 4);
      g.closePath();
      g.fill();
    }
  }
  if (r.id === 'heart' && isYou && r.hp > 0) {
    // Physical vertical throttle notch on Mother Tallow's heart
    const norm = (b.heartRate - 40) / (150 - 40);
    g.strokeStyle = 'rgba(255,242,184,0.65)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(center.x, center.y - 26);
    g.lineTo(center.x, center.y + 26);
    g.stroke();
    const hy = center.y + 24 - norm * 48;
    g.fillStyle = b.heartRate >= 115 ? '#ff8a66' : '#fff2b8';
    g.beginPath();
    g.arc(center.x, hy, 5.5, 0, Math.PI * 2);
    g.fill();
  }
  if (cond === 'torn' || cond === 'mangled') {
    g.strokeStyle = '#140908';
    g.lineWidth = cond === 'mangled' ? 3 : 2;
    g.beginPath();
    g.moveTo(center.x - 12, center.y - 10);
    g.lineTo(center.x + 2, center.y + 2);
    g.lineTo(center.x + 11, center.y - 3);
    g.stroke();
  }

  // Danger motion: spurting arterial wound drops (faster with BPM, slower when clamped)
  if (r.wound > 0) {
    const rateMul = 0.6 + (b.heartRate / BODY_BPM_NORMAL) * (isYou ? (0.3 + 0.7 * (b.clamps[r.id as PulseOrgan] ?? 1)) : 1);
    g.fillStyle = '#d9211c';
    for (let i = 0; i < 4; i++) {
      const t = pic.still ? 0.35 + i * 0.18 : ((pic.now * rateMul * 1.4 + i * 0.25) % 1);
      const dx = center.x + (i - 1.5) * 9 + t * 4;
      const dy = center.y + t * 34;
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
      const rx = center.x + (i - 1) * 14;
      const ry = center.y + 10 - p * 24;
      g.beginPath();
      g.arc(rx, ry, 3 + Math.sin(p * Math.PI) * 2.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  // Danger motion: lunging ticks
  const ticks = b.ticks.filter((t) => t.room === r.id);
  ticks.forEach((t, ti) => {
    const jx = pic.still ? 0 : Math.sin(pic.now * 15 + ti * 3) * 3;
    const tx = center.x + 16 + ti * 14 + jx;
    const ty = center.y - 6;
    g.fillStyle = '#ff44a6';
    g.beginPath();
    g.moveTo(tx, ty - 7); g.lineTo(tx + 7, ty); g.lineTo(tx, ty + 7); g.lineTo(tx - 7, ty);
    g.closePath();
    g.fill();
    g.strokeStyle = '#15080f';
    g.lineWidth = 1.4;
    g.stroke();
  });

  // Subtle condition label ONLY when paused and labels not hidden
  if (!pic.hideLabels && pic.paused && isYou) {
    g.font = '800 9.5px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const label = `${ORGANS[r.id].name.toUpperCase()} · ${cond.toUpperCase()}`;
    const tw = Math.ceil(g.measureText(label).width) + 8;
    g.fillStyle = 'rgba(14,8,7,0.88)';
    g.fillRect(Math.round(center.x - tw / 2), Math.round(center.y - 26), tw, 13);
    g.fillStyle = cond === 'dead' ? '#ff8a7a' : cond === 'healthy' ? '#9be894' : '#ffe2a0';
    g.fillText(label, center.x, center.y - 19);
  }
}

function drawCrewFigures(g: CanvasRenderingContext2D, b: Beast, pic: BodyPicture) {
  const pts = getCrewPositions(b, pic.youLead, pic.foeLead);
  const isYou = b.side === 'you';
  pts.forEach((cp) => {
    const c = b.crew.find((k) => k.id === cp.id);
    if (!c) return;
    const sel = isYou && pic.selected.includes(c.id);
    const hov = isYou && pic.hover?.kind === 'crew' && pic.hover.id === c.id;
    const r = isYou ? 7.5 : 5;
    g.fillStyle = isYou ? TRADES[c.trade].colour : '#6c7c88';
    g.strokeStyle = c.fated ? '#ff3b30' : sel || hov ? '#fff2b8' : '#120a09';
    g.lineWidth = sel || hov || c.fated ? 2.5 : 1.5;
    g.beginPath();
    g.arc(cp.x, cp.y, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    if (!pic.hideLabels && isYou) {
      g.font = '800 8.5px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#120a09';
      g.fillText(String(c.id + 1), cp.x, cp.y + 0.5);
    }
  });
}

function drawBeast(g: CanvasRenderingContext2D, s: Fight, b: Beast, pic: BodyPicture, blindSilhouette: boolean) {
  const box = getBox(b.side, pic.youLead, pic.foeLead);
  const groundY = b.side === 'you' ? YOU_GROUND_Y : FOE_GROUND_Y;

  // Tail behind rump
  g.strokeStyle = blindSilhouette ? '#14100f' : tintByVitals(b.side === 'you' ? '#5e3c2c' : '#3a4852', b, false);
  g.lineWidth = b.side === 'you' ? 14 : 9;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(box.x + 8, box.y + box.h * 0.62);
  g.lineTo(box.x - (b.side === 'you' ? 42 : 28), box.y + box.h * 0.72 + (pic.still ? 0 : Math.sin(pic.now * 5.2) * 5));
  g.stroke();
  g.lineCap = 'butt';

  drawLegs(g, b, box, groundY, pic);

  // Outer silhouette
  traceBodyOutline(g, box.x, box.y, box.w, box.h);
  if (blindSilhouette) {
    // Ruined Eye: dark silhouette ONLY — no organs, no weapon detail, no word "BLIND"
    g.fillStyle = '#140f0e';
    g.fill();
    g.strokeStyle = '#332622';
    g.lineWidth = 2;
    g.stroke();
    return;
  }

  // Living outer hide & dark cutaway body cavity
  g.fillStyle = tintByVitals(b.side === 'you' ? '#4a2b20' : '#2f3d47', b, false);
  g.fill();
  g.strokeStyle = b.spur > 0 ? '#fff2b8' : b.lead <= 0 ? '#ff5c4d' : b.lead < RACE_CHOKE_LEAD ? '#e37d2b' : '#140b09';
  g.lineWidth = b.spur > 0 || b.lead < RACE_CHOKE_LEAD ? 4 : 2.5;
  g.stroke();

  g.save();
  traceBodyOutline(g, box.x + 12, box.y + 10, box.w - 24, box.h - 20);
  g.fillStyle = tintByVitals(b.side === 'you' ? '#241210' : '#161f24', b, true);
  g.fill();
  g.restore();

  drawArteries(g, b, pic);
  for (const r of b.rooms) drawOrgan(g, s, b, r, pic);
  if (b.side === 'you') drawVesselClamps(g, b, pic);
  drawWeaponSacs(g, s, b, pic);
  drawCrewFigures(g, b, pic);

  // Exterior vents & interior airway doors on Mother Tallow (small surgical markers)
  if (b.side === 'you') {
    for (const v of getVents(b)) {
      const p = getVentPos('you', v.room, pic.youLead, pic.foeLead);
      const open = isVentOpen(b, v.room);
      const hov = pic.hover?.kind === 'vent' && pic.hover.room === v.room;
      g.fillStyle = open ? '#e37d2b' : '#2c221d';
      g.strokeStyle = hov ? '#fff2b8' : '#8f7d68';
      g.lineWidth = 1.5;
      g.fillRect(p.x - 6, p.y - 4, 12, 8);
      g.strokeRect(p.x - 6, p.y - 4, 12, 8);
    }
    for (const d of getDoors(b)) {
      const pa = getBodyOrganCenter('you', d.a, pic.youLead, pic.foeLead);
      const pb = getBodyOrganCenter('you', d.b, pic.youLead, pic.foeLead);
      const mx = (pa.x + pb.x) * 0.5;
      const my = (pa.y + pb.y) * 0.5;
      const closed = isDoorClosed(b, d.a, d.b);
      const hov = pic.hover?.kind === 'door' && pic.hover.key === getDoorKey(d.a, d.b);
      if (!closed && !hov && !pic.paused) continue;
      g.fillStyle = closed ? '#c93a32' : '#d6a458';
      g.strokeStyle = hov ? '#fff2b8' : '#120a09';
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(mx, my, 4.5, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
  }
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

  // Drag line while dragging a weapon sac to aim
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
  else if (h.kind === 'organ') {
    const b = s[h.side];
    text = describeBodyOrgan(s, b, h.room);
  } else if (h.kind === 'weapon') {
    const b = s[h.side];
    const w = b.weapons[h.slot];
    if (w) {
      const def = WEAPONS[w.id];
      text = `${def.name}: ${w.fed ? `${Math.round((w.charge / def.charge) * 100)}% charged` : 'starved of gut flow'}. ${def.blurb}`;
    }
  } else if (h.kind === 'crew') {
    const c = s.you.crew.find((k) => k.id === h.id);
    if (c) text = `${c.name} (${TRADES[c.trade].name}) · ${Math.ceil(c.hp)}/${CREW_HP} HP · ${ORGANS[c.room].name}`;
  } else if (h.kind === 'vent') {
    const open = isVentOpen(s.you, h.room);
    text = `${ORGANS[h.room].name} flank vent: ${open ? 'OPEN (draining ash air)' : 'sealed'}. Click to toggle.`;
  } else if (h.kind === 'door') {
    const closed = isDoorClosed(s.you, h.a, h.b);
    text = `Airway door (${ORGANS[h.a].name}–${ORGANS[h.b].name}): ${closed ? 'sealed' : 'open'}. Click to toggle.`;
  } else if (h.kind === 'foe_silhouette') {
    text = 'Your Eye is ruined — enemy organs cannot be read.';
  }
  if (!text) return;

  g.font = '600 12px system-ui, sans-serif';
  const maxW = 540;
  const tw = Math.min(maxW, Math.ceil(g.measureText(text).width) + 20);
  const tx = Math.max(12, Math.min(BODY_FIELD_W - tw - 12, Math.round(pic.hover.x - tw / 2)));
  const ty = Math.max(10, Math.min(BODY_FIELD_H - 36, Math.round(pic.hover.y - 62)));
  g.fillStyle = 'rgba(14,8,7,0.94)';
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

  // Brief floating impact numbers (litres / miss) suppressed when hideLabels is true
  if (!pic.hideLabels) {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const f of s.fx) {
      if (!f.text) continue;
      if (f.side === 'foe' && blind) continue;
      const c = getBodyOrganCenter(f.side, f.room, pic.youLead, pic.foeLead);
      const y = c.y - 16 - (pic.still ? 10 : f.t * 24);
      g.globalAlpha = Math.max(0, Math.min(1, (1.4 - f.t) * 2));
      g.font = '800 14px system-ui, sans-serif';
      g.strokeStyle = '#0c0908';
      g.lineWidth = 3;
      const label = /^[-+]\d+$/.test(f.text) ? `${Number(f.text) * BODY_LITRES_PER_BLOOD} L` : f.text;
      g.strokeText(label, c.x, y);
      g.fillStyle = f.kind === 'miss' ? '#8ed2e8' : f.kind === 'scab' ? '#e3d5b5' : f.kind === 'feed' ? '#9be894' : '#ff8a7a';
      g.fillText(label, c.x, y);
      g.globalAlpha = 1;
    }
  }
  g.restore();
}
