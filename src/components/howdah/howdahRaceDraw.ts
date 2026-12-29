/**
 * Howdah Race (?howdah&race): Stage 2 rough Layout A renderer & pointerdown hit-tester.
 * Both beasts face and run RIGHT (>>>) in two stacked lanes ahead of the burning ash wall.
 * Position on screen always equals lead truth (no camera pan, no room covers, zero filters/shadows).
 * Pure reader: never mutates Fight or RNG.
 */
import {
  BREATH_CHOKE, CREW_HP, DOOR_CHEW_TIME, ORGANS, RACE_CHOKE_LEAD, RACE_RUINED_LEGS_CHARGE_MULT, TRADES, WEAPONS,
} from '../../utils/howdah/howdahDefs';
import type { OrganId, Side, Trade, WeaponId } from '../../utils/howdah/howdahDefs';
import {
  getDoorChew, getDoors, getGaitLabel, getGapAimPenalty, getLeadGap, getRoom, getVents, getWeaponChargeRate,
  isBlind, isCharged, isCrewed, isDoorClosed, isVentOpen,
} from '../../utils/howdah/howdahEngine';
import type { Beast, Crew, Fight, Room } from '../../utils/howdah/howdahEngine';
import { FIELD_H, FIELD_W } from './howdahDraw';
import { hash2 } from './howdahPixel';

export const RACE_ASH_W = 84;
export const RACE_REAR_X0 = 122;
export const RACE_PX_PER_LEAD = 6.5;
export const RACE_CHOKE_X = Math.round(RACE_REAR_X0 + RACE_CHOKE_LEAD * RACE_PX_PER_LEAD);
/** Capped display-lead slide rate so rooms never jump out from under the pointer (~24 px/s). */
export const MAX_LEAD_SLIDE_RATE = 3.7;

export const RACE_CELL: Record<Side, { w: number; h: number }> = {
  you: { w: 66, h: 56 },
  foe: { w: 56, h: 52 },
};

export const RACE_LANE_TOP: Record<Side, number> = {
  foe: 94,
  you: 306,
};

export const RACE_GROUND_Y: Record<Side, number> = {
  foe: 280,
  you: 508,
};

const TRADE_LETTER: Record<Trade, string> = {
  butcher: 'B',
  suturer: 'S',
  stoker: 'K',
  drover: 'D',
  hand: 'H',
};

const ORGAN_BG: Record<OrganId, { pow: string; dim: string }> = {
  heart:  { pow: '#6e3a32', dim: '#36201d' },
  lungs:  { pow: '#365560', dim: '#212e33' },
  scab:   { pow: '#6a5842', dim: '#332b21' },
  gut:    { pow: '#6b4c30', dim: '#332518' },
  legs:   { pow: '#5e4838', dim: '#2e231c' },
  crop:   { pow: '#39593e', dim: '#203022' },
  eye:    { pow: '#6a563b', dim: '#30281d' },
  maw:    { pow: '#54322d', dim: '#291a18' },
  throat: { pow: '#4d3e34', dim: '#261e1a' },
};

const weaponTone = (id: WeaponId): { fill: string; glow: string; tag: string } => {
  const def = WEAPONS[id];
  if (def.ticks) return { fill: '#cc3b90', glow: '#ff9cd6', tag: 'TICK' };
  if (def.rot) return { fill: '#8cc42d', glow: '#d6ff66', tag: 'ROT' };
  if (def.pierce) return { fill: '#e3493b', glow: '#ff8a7a', tag: 'PRC' };
  return { fill: '#d6a458', glow: '#fff2b8', tag: 'BONE' };
};

export const getRaceRearX = (lead: number): number =>
  Math.round(RACE_REAR_X0 + Math.max(0, Math.min(100, lead)) * RACE_PX_PER_LEAD);

export const getRaceRoomCol = (b: Beast, r: { x: number; w: number }): number =>
  b.side === 'you' ? r.x - 1 : b.def.cols - (r.x + r.w);

export const getRaceRoomRect = (b: Beast, r: { x: number; y: number; w: number; h: number }, lead: number) => {
  const cw = RACE_CELL[b.side].w;
  const ch = RACE_CELL[b.side].h;
  const rearX = getRaceRearX(lead);
  const col = getRaceRoomCol(b, r);
  return {
    x: rearX + col * cw,
    y: RACE_LANE_TOP[b.side] + r.y * ch,
    w: r.w * cw,
    h: r.h * ch,
  };
};

const getRaceWorldPt = (b: Beast, ex: number, ey: number, lead: number) => {
  const cw = RACE_CELL[b.side].w;
  const ch = RACE_CELL[b.side].h;
  const rearX = getRaceRearX(lead);
  const rx = b.side === 'you' ? ex - 1 : b.def.cols - ex;
  return { x: rearX + rx * cw, y: RACE_LANE_TOP[b.side] + ey * ch };
};

interface TokenBox {
  id: number;
  room: OrganId;
  x: number;
  y: number;
  w: number;
  h: number;
  walking: boolean;
}

/** Deterministic non-overlapping crew token positions inside each room's Band 3 floor zone. */
function getCrewTokenBoxes(b: Beast, lead: number): TokenBox[] {
  const out: TokenBox[] = [];
  const byRoom = new Map<OrganId, Crew[]>();
  for (const c of b.crew) {
    if (c.path.length > 0) {
      const p = getRaceWorldPt(b, c.x, c.y, lead);
      const rk = getRaceRoomRect(b, getRoom(b, c.room), lead);
      const tw = 18, th = 20;
      const tx = Math.max(rk.x + 2, Math.min(rk.x + rk.w - tw - 2, Math.round(p.x - tw / 2)));
      const ty = Math.max(rk.y + 24, Math.min(rk.y + rk.h - th - 2, Math.round(p.y - th / 2)));
      out.push({ id: c.id, room: c.room, x: tx, y: ty, w: tw, h: th, walking: true });
      continue;
    }
    const list = byRoom.get(c.room);
    if (list) list.push(c); else byRoom.set(c.room, [c]);
  }
  for (const [roomId, list] of byRoom) {
    const r = getRoom(b, roomId);
    const k = getRaceRoomRect(b, r, lead);
    const narrow = r.w === 1;
    const isYou = b.side === 'you';
    const tw = narrow ? 14 : 18;
    const th = isYou ? 20 : 19;
    const step = narrow ? 13 : (isYou ? 20 : 19);
    const x0 = k.x + (narrow ? 2 : 3);
    const y0 = k.y + k.h - th - 2;
    list.forEach((c, i) => {
      out.push({ id: c.id, room: roomId, x: Math.min(k.x + k.w - tw - 2, x0 + i * step), y: y0, w: tw, h: th, walking: false });
    });
  }
  return out;
}

function getVentRect(b: Beast, v: ReturnType<typeof getVents>[number], lead: number) {
  const p = getRaceWorldPt(b, v.x, v.y, lead);
  const w = 34, h = 13;
  let x = Math.round(p.x - w / 2);
  let y = Math.round(p.y - h / 2);
  if (v.edge === 'top') y = Math.round(p.y - 14);
  else if (v.edge === 'bottom') y = Math.round(p.y + 1);
  else if (v.edge === 'left') x = Math.round(p.x - w - 2);
  else x = Math.round(p.x + 2);
  x = Math.max(RACE_ASH_W + 2, Math.min(FIELD_W - w - 2, x));
  return { x, y, w, h, anchorX: p.x, anchorY: p.y };
}

export type RaceHit =
  | { kind: 'vent'; room: OrganId }
  | { kind: 'door'; a: OrganId; b: OrganId; key: string }
  | { kind: 'crew'; id: number; room: OrganId }
  | { kind: 'room'; side: Side; room: OrganId }
  | null;

/** Exact pointerdown hit-tester matching rendered positions at the instant the button is pressed. */
export function hitTestRacePoint(
  s: Fight,
  leads: Record<Side, number>,
  x: number,
  y: number,
  opts?: { forceRoomOrder?: boolean },
): RaceHit {
  // 1. Mother Tallow outer-hull vents
  for (const v of getVents(s.you)) {
    const r = getVentRect(s.you, v, leads.you);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return { kind: 'vent', room: v.room };
    }
  }
  // 2. Mother Tallow interior sphincter valves
  for (const d of getDoors(s.you)) {
    const p = getRaceWorldPt(s.you, d.x, d.y, leads.you);
    const hw = d.upright ? 8 : 14;
    const hh = d.upright ? 14 : 8;
    if (x >= p.x - hw && x <= p.x + hw && y >= p.y - hh && y <= p.y + hh) {
      return { kind: 'door', a: d.a, b: d.b, key: d.key };
    }
  }
  // 3. Mother Tallow crew tokens (floor-only, never blocking room header or open floor)
  if (!opts?.forceRoomOrder) {
    const tokens = getCrewTokenBoxes(s.you, leads.you);
    for (let i = tokens.length - 1; i >= 0; i--) {
      const t = tokens[i];
      if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) {
        return { kind: 'crew', id: t.id, room: t.room };
      }
    }
  }
  // 4. Mother Tallow & foe rooms
  for (const side of ['you', 'foe'] as const) {
    const b = s[side];
    for (const r of b.rooms) {
      const k = getRaceRoomRect(b, r, leads[side]);
      if (x >= k.x && x <= k.x + k.w && y >= k.y && y <= k.y + k.h) {
        return { kind: 'room', side, room: r.id };
      }
    }
  }
  return null;
}

export interface RacePicture {
  now: number;
  still: boolean;
  paused: boolean;
  scrollDist: number;
  leads: Record<Side, number>;
  selected: number[];
  aiming: number | null;
  hover: RaceHit;
  showVents: boolean;
  weather: Fight['weather'];
}

function drawSkyAndGround(g: CanvasRenderingContext2D, pic: RacePicture) {
  const sky = g.createLinearGradient(0, 50, 0, RACE_GROUND_Y.you);
  sky.addColorStop(0, '#120a0b');
  sky.addColorStop(0.45, '#2b1615');
  sky.addColorStop(1, '#4f2419');
  g.fillStyle = sky;
  g.fillRect(0, 50, FIELD_W, 464);

  // Far horizon dunes scrolling left to sell constant rightward gallop
  const midOff = Math.floor(pic.scrollDist * 0.28) % 160;
  g.fillStyle = '#241312';
  for (let x = -midOff; x < FIELD_W + 160; x += 160) {
    g.beginPath();
    g.moveTo(x, RACE_GROUND_Y.foe);
    g.lineTo(x + 48, RACE_GROUND_Y.foe - 28);
    g.lineTo(x + 112, RACE_GROUND_Y.foe - 12);
    g.lineTo(x + 160, RACE_GROUND_Y.foe);
    g.closePath();
    g.fill();
  }

  // Far lane ground strip
  g.fillStyle = '#261712';
  g.fillRect(0, RACE_GROUND_Y.foe, FIELD_W, 6);
  g.fillStyle = '#4a3123';
  const farOff = Math.floor(pic.scrollDist * 0.85) % 48;
  for (let x = -farOff; x < FIELD_W + 48; x += 48) {
    g.fillRect(x, RACE_GROUND_Y.foe + 1, 18, 2);
  }

  // Near lane ground strip
  g.fillStyle = '#1c110e';
  g.fillRect(0, RACE_GROUND_Y.you, FIELD_W, 10);
  g.fillStyle = '#6e4733';
  const nearOff = Math.floor(pic.scrollDist * 1.35) % 40;
  for (let x = -nearOff; x < FIELD_W + 40; x += 40) {
    g.fillRect(x, RACE_GROUND_Y.you + 2, 16, 2);
    g.fillRect(x + 22, RACE_GROUND_Y.you + 6, 8, 2);
  }

  // Subtle ambient ash motes moving leftward across sky
  const moteColor = pic.weather === 'spore_drift' ? '#9cd645' : pic.weather === 'blood_eclipse' ? '#e3493b' : '#c97236';
  g.fillStyle = moteColor;
  for (let i = 0; i < 22; i++) {
    const t = pic.still ? 0 : pic.now * (42 + (i % 5) * 16);
    const mx = (((FIELD_W + 40) - ((i * 73 + t) % (FIELD_W + 40))) | 0) - 10;
    const my = 86 + ((i * 41) % 404);
    g.globalAlpha = 0.24 + (i % 3) * 0.14;
    g.fillRect(mx, my, i % 4 === 0 ? 3 : 2, 2);
  }
  g.globalAlpha = 1;
}

function drawAshWall(g: CanvasRenderingContext2D, pic: RacePicture) {
  // Solid Ash Wall (x = 0..84) — nothing playable sits beneath this
  g.fillStyle = '#2d0f0b';
  g.fillRect(0, 50, RACE_ASH_W, 464);

  const puffOff = pic.still ? 0 : Math.sin(pic.now * 3.1) * 4;
  g.fillStyle = '#5c1a12';
  for (let y = 52; y < 514; y += 22) {
    const r = 10 + Math.round(hash2(y, 1, 7) * 10);
    g.fillRect(RACE_ASH_W - r + Math.round(Math.sin(pic.now * 4 + y) * (pic.still ? 0 : 2)), y, r, 16);
  }

  // Diagonal hatch texture inside solid wall
  g.save();
  g.beginPath(); g.rect(0, 50, RACE_ASH_W, 464); g.clip();
  g.strokeStyle = 'rgba(227,73,59,0.28)';
  g.lineWidth = 2;
  for (let d = -464; d < RACE_ASH_W + 464; d += 18) {
    g.beginPath(); g.moveTo(d, 50); g.lineTo(d - 464, 514); g.stroke();
  }
  g.restore();

  g.fillStyle = '#e3493b';
  g.fillRect(RACE_ASH_W - 2, 50, 2, 464);

  // Smoke spill over Choke Zone (x = 84..285)
  const smoke = g.createLinearGradient(RACE_ASH_W, 0, RACE_CHOKE_X, 0);
  smoke.addColorStop(0, 'rgba(138,34,20,0.44)');
  smoke.addColorStop(0.55, 'rgba(138,62,34,0.16)');
  smoke.addColorStop(1, 'rgba(138,62,34,0)');
  g.fillStyle = smoke;
  g.fillRect(RACE_ASH_W, 50, RACE_CHOKE_X - RACE_ASH_W, 464);

  // Dashed choke line at lead = 25
  g.save();
  g.strokeStyle = 'rgba(227,125,43,0.72)';
  g.lineWidth = 1.5;
  g.setLineDash([6, 5]);
  g.beginPath();
  g.moveTo(RACE_CHOKE_X, 83);
  g.lineTo(RACE_CHOKE_X, 514);
  g.stroke();
  g.setLineDash([]);
  g.restore();

  // Ash Wall label vertically centered inside x=0..84
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '800 11px system-ui, sans-serif';
  g.fillStyle = '#ffaba0';
  g.fillText('ASH WALL', RACE_ASH_W / 2, 266 + Math.round(puffOff * 0.25));
  g.font = '700 9px system-ui, sans-serif';
  g.fillStyle = '#ffd099';
  g.fillText('LEAD 0', RACE_ASH_W / 2, 282);
  g.fillStyle = '#ff8a7a';
  g.fillText('−BLOOD', RACE_ASH_W / 2, 296);
  g.restore();

  // Choke zone header (clear of top alert chips and all rooms: y=58..80)
  g.fillStyle = 'rgba(24,11,9,0.9)';
  g.fillRect(92, 58, 128, 22);
  g.strokeStyle = '#c97236';
  g.lineWidth = 1;
  g.strokeRect(92.5, 58.5, 127, 21);
  g.font = '800 9px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#ffd099';
  g.fillText('CHOKE < 25 · −O₂', 156, 69.5);
}

function drawRaceStrip(g: CanvasRenderingContext2D, s: Fight, pic: RacePicture) {
  const x = 228, y = 58, w = 564, h = 22;
  const tx = x + 42, tw = 344;
  const gap = getLeadGap(s.you, s.foe);
  const gapPen = getGapAimPenalty(s.you, s.foe, true);

  g.fillStyle = 'rgba(14,9,8,0.94)';
  g.fillRect(x, y, w, h);
  g.strokeStyle = '#6e4a30';
  g.lineWidth = 1;
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

  g.font = '800 9px system-ui, sans-serif';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillStyle = '#b89660';
  g.fillText('LEAD', x + 8, y + h / 2 + 0.5);

  // Track rail background + 0..25 ash/choke segment
  g.fillStyle = '#1b110f';
  g.fillRect(tx, y + 3, tw, h - 6);
  g.fillStyle = 'rgba(173,43,36,0.45)';
  g.fillRect(tx, y + 3, Math.round(tw * 0.25), h - 6);
  g.strokeStyle = '#e37d2b';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(tx + Math.round(tw * 0.25) + 0.5, y + 2);
  g.lineTo(tx + Math.round(tw * 0.25) + 0.5, y + h - 2);
  g.stroke();
  g.fillStyle = '#6e4a30';
  g.fillRect(tx, y + 7, tw, 1);
  g.fillRect(tx, y + 15, tw, 1);

  // Scale labels
  g.font = '700 8px system-ui, sans-serif';
  g.fillStyle = '#ff8a7a';
  g.fillText('0', tx + 2, y + 11.5);
  g.fillStyle = '#ffd099';
  g.fillText('25', tx + Math.round(tw * 0.25) + 3, y + 11.5);
  g.textAlign = 'right';
  g.fillStyle = '#8f7d68';
  g.fillText('100', tx + tw - 2, y + 11.5);

  // Foe marker: upper rail right-pointing crimson pennant/triangle
  const fx = Math.round(tx + (Math.max(0, Math.min(100, pic.leads.foe)) / 100) * tw);
  g.fillStyle = '#e3493b';
  g.strokeStyle = '#fff2b8';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(fx - 5, y + 2.5);
  g.lineTo(fx + 6, y + 6.75);
  g.lineTo(fx - 5, y + 11);
  g.closePath();
  g.fill();
  g.stroke();

  // Mother Tallow marker: lower rail gold howdah block (always visible even when dead level)
  const ux = Math.round(tx + (Math.max(0, Math.min(100, pic.leads.you)) / 100) * tw);
  g.fillStyle = '#ebc25b';
  g.fillRect(ux - 6, y + 11, 12, 8);
  g.strokeStyle = '#fff2b8';
  g.lineWidth = 1.2;
  g.strokeRect(ux - 5.5, y + 11.5, 11, 7);
  g.fillStyle = '#151210';
  g.fillRect(ux - 2, y + 13.5, 4, 3);

  // Gap & Aim penalty readout integrated into Race Strip (never over rooms)
  g.fillStyle = '#3d281c';
  g.fillRect(tx + tw + 10, y + 4, 1, h - 8);
  g.font = '800 9.5px system-ui, sans-serif';
  g.textAlign = 'left';
  g.fillStyle = gapPen > 0 ? '#ffd099' : '#9be894';
  g.fillText(`GAP ${Math.round(gap)}`, tx + tw + 18, y + h / 2 + 0.5);
  g.textAlign = 'right';
  g.fillText(gapPen > 0 ? `AIM −${Math.round(gapPen * 100)}%` : 'AIM ±0%', x + w - 10, y + h / 2 + 0.5);
}

function drawFixedEnemyTimers(g: CanvasRenderingContext2D, s: Fight, pic: RacePicture) {
  const blind = isBlind(s.you);
  const foe = s.foe;
  const count = foe.weapons.length;
  if (!count) return;
  const totalAvail = 466;
  const gap = 8;
  const pw = Math.floor((totalAvail - gap * (count - 1)) / count);
  const ph = 22;
  const startX = 804;
  const topY = 58;

  const foeLegsRuined = getRoom(foe, 'legs').hp <= 0;
  const slowPct = Math.round((1 - RACE_RUINED_LEGS_CHARGE_MULT) * 100);
  const rate = getWeaponChargeRate(s, foe);
  foe.weapons.forEach((w, i) => {
    const def = WEAPONS[w.id];
    const tone = weaponTone(w.id);
    const x = startX + i * (pw + gap);
    const frac = Math.max(0, Math.min(1, w.charge / def.charge));
    const secsLeft = w.fed ? Math.max(0, Math.ceil((def.charge - w.charge) / rate)) : 0;
    const hot = !blind && w.fed && (frac >= 0.65 || w.queued > 0);
    const slowed = !blind && w.fed && w.queued === 0 && secsLeft > 0 && foeLegsRuined;

    g.fillStyle = hot ? '#261210' : 'rgba(18,12,10,0.94)';
    g.fillRect(x, topY, pw, ph);
    g.strokeStyle = blind ? '#4a3830' : hot ? tone.glow : w.fed ? '#78543a' : '#3a2920';
    g.lineWidth = hot ? 1.5 : 1;
    g.strokeRect(x + 0.5, topY + 0.5, pw - 1, ph - 1);

    g.fillStyle = blind ? '#59483e' : w.fed ? tone.fill : '#4a3a32';
    g.fillRect(x + 1, topY + 1, 4, ph - 2);

    g.font = '700 9.5px system-ui, sans-serif';
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillStyle = blind ? '#8c7a6b' : w.fed ? '#f2e4c8' : '#7a6b5e';
    g.fillText(blind ? 'BLINDED' : def.name, x + 8, topY + 7.5);

    g.textAlign = 'right';
    g.font = '800 9.5px system-ui, sans-serif';
    g.fillStyle = blind ? '#7a6b5e' : slowed ? '#ff9c8a' : hot ? tone.glow : w.fed ? '#cdbfa6' : '#6e5e52';
    g.fillText(blind ? '???' : !w.fed ? 'OFF' : w.queued > 0 || secsLeft === 0 ? 'FIRE!' : slowed ? `−${slowPct}% · ${secsLeft}s` : `${secsLeft}s`, x + pw - 6, topY + 7.5);

    g.fillStyle = '#0c0706';
    g.fillRect(x + 8, topY + 15, pw - 14, 4);
    if (!blind && w.fed) {
      g.fillStyle = hot ? tone.glow : tone.fill;
      g.fillRect(x + 8, topY + 15, Math.round((pw - 14) * frac), 4);
    }
  });
  void pic;
}

function drawRoughBeastHull(g: CanvasRenderingContext2D, b: Beast, lead: number, pic: RacePicture) {
  const isYou = b.side === 'you';
  const cw = RACE_CELL[b.side].w;
  const ch = RACE_CELL[b.side].h;
  const cols = isYou ? 7 : b.def.cols;
  const rearX = getRaceRearX(lead);
  const topY = RACE_LANE_TOP[b.side];
  const gw = cols * cw;
  const gh = 3 * ch;
  const groundY = RACE_GROUND_Y[b.side];
  const gait = getGaitLabel(b);

  // Outer-hull glow when in choke or ash burn (never covers legs or rooms)
  if (b.lead <= 0 || b.lead < RACE_CHOKE_LEAD || b.spur > 0) {
    const pulse = pic.still ? 0.55 : 0.4 + 0.3 * Math.sin(pic.now * (b.lead <= 0 ? 11 : 6));
    g.strokeStyle = b.spur > 0
      ? `rgba(235,194,91,${pulse})`
      : b.lead <= 0
        ? `rgba(227,73,59,${pulse + 0.25})`
        : `rgba(227,125,43,${pulse})`;
    g.lineWidth = 4;
    g.strokeRect(rearX - 4, topY - 4, gw + 8, gh + 8);
  }

  // Tail pointing left (never crosses behind Ash Wall at lead=0)
  const tailLen = Math.min(20, rearX - RACE_ASH_W - 6);
  g.strokeStyle = isYou ? '#8a5c32' : '#596b78';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(rearX, topY + gh * 0.46);
  g.lineTo(rearX - tailLen, topY + gh * 0.64 + (pic.still ? 0 : Math.sin(pic.now * 6) * 2));
  g.stroke();

  // Dorsal silhouette
  if (isYou) {
    const hx = rearX + cw * 1.1;
    const hw = cw * 3.7;
    g.fillStyle = '#2e1d15';
    g.fillRect(hx, topY - 16, hw, 16);
    g.strokeStyle = '#ba8332';
    g.lineWidth = 1.5;
    g.strokeRect(hx + 0.5, topY - 15.5, hw - 1, 15);
  } else {
    g.fillStyle = '#242f36';
    g.fillRect(rearX + 18, topY - 8, gw - 36, 8);
    g.strokeStyle = '#627684';
    g.lineWidth = 1;
    g.strokeRect(rearX + 18.5, topY - 7.5, gw - 37, 7);
  }

  // Profile head & snout pointing RIGHT >>>
  const snoutW = isYou ? 34 : 30;
  const snoutH = Math.round(ch * 1.65);
  g.fillStyle = isYou ? '#3d2419' : '#263038';
  g.fillRect(rearX + gw, topY + 4, snoutW, snoutH);
  g.strokeStyle = isYou ? '#ba8332' : '#768996';
  g.lineWidth = 1.5;
  g.strokeRect(rearX + gw + 0.5, topY + 4.5, snoutW - 1, snoutH - 1);
  // Rough eye dot + teeth chevron pointing right
  g.fillStyle = isYou ? '#fff2b8' : '#e3493b';
  g.fillRect(rearX + gw + 14, topY + 18, 6, 4);
  g.fillStyle = '#e3d5b5';
  g.beginPath();
  g.moveTo(rearX + gw + snoutW - 14, topY + snoutH - 22);
  g.lineTo(rearX + gw + snoutW - 4, topY + snoutH - 14);
  g.lineTo(rearX + gw + snoutW - 14, topY + snoutH - 6);
  g.closePath();
  g.fill();

  // Animated 4-leg profile gait (never stops dead — ruined legs drag along the ground!)
  const legXs = isYou ? [0.10, 0.25, 0.72, 0.88] : [0.12, 0.28, 0.70, 0.86];
  const legCol = gait === 'drag' ? '#9e322a' : gait === 'limp' ? '#a67a58' : isYou ? '#5c3c2a' : '#43525c';
  const freq = gait === 'gallop' ? (b.spur > 0 ? 11.5 : 8) : gait === 'labour' ? 5.8 : gait === 'limp' ? 4.4 : 2.6;
  const amp = gait === 'gallop' ? (b.spur > 0 ? 13 : 10) : gait === 'labour' ? 7 : gait === 'limp' ? 5 : 2;
  for (let i = 0; i < legXs.length; i++) {
    const hipX = Math.round(rearX + gw * legXs[i]);
    const ph = (pic.still ? i * 1.3 : pic.now * freq) + i * 1.6;
    const swing = gait === 'drag' ? -11 + Math.sin(ph) * amp : Math.sin(ph) * amp;
    const lift = gait === 'drag' ? 0 : Math.max(0, -Math.cos(ph)) * (gait === 'limp' && i % 2 === 0 ? 1 : 4);
    const footX = Math.round(hipX + swing);
    const footY = Math.round(groundY - lift);
    g.strokeStyle = legCol;
    g.lineWidth = i % 2 === 0 ? 6 : 5;
    g.beginPath();
    g.moveTo(hipX, topY + gh);
    g.lineTo(Math.round((hipX + footX) / 2 - (gait === 'drag' ? 4 : 0)), Math.round((topY + gh + footY) / 2));
    g.lineTo(footX, footY);
    g.stroke();
    g.fillStyle = '#c9ad7c';
    g.fillRect(footX - 3, footY - 3, 7, 3);
  }

  // Body hull backing behind rooms
  g.fillStyle = isYou ? '#261712' : '#1b2226';
  g.fillRect(rearX, topY, gw, gh);
}

function drawRoom(
  g: CanvasRenderingContext2D,
  s: Fight,
  b: Beast,
  r: Room,
  lead: number,
  pic: RacePicture,
  blind: boolean,
  tokens: TokenBox[],
) {
  const k = getRaceRoomRect(b, r, lead);
  const dark = b.side === 'foe' && blind;
  const ruined = !dark && r.maxHp > 0 && r.hp === 0;
  const powered = r.pulse > 0 || (r.hp > 0 && (r.id === 'heart' || r.id === 'eye'));
  const hasTicks = !dark && b.ticks.some((t) => t.room === r.id);
  const isHovered = pic.hover?.kind === 'room' && pic.hover.side === b.side && pic.hover.room === r.id;
  const isYou = b.side === 'you';
  const canClick = isYou ? pic.selected.length > 0 : pic.aiming !== null;

  const bg = ORGAN_BG[r.id];
  g.fillStyle = dark ? '#0c0908' : ruined ? '#1f0808' : powered ? bg.pow : bg.dim;
  g.fillRect(k.x, k.y, k.w, k.h);

  // Outer room border & crisp threat outline
  let border = '#151210';
  if (isHovered && canClick) border = '#fff2b8';
  else if (isHovered) border = '#ebc25b';
  else if (ruined) border = '#ff5c4d';
  else if (hasTicks) border = '#ff9cd6';
  else if (!dark && r.wound > 0) border = '#e3493b';
  else if (!dark && r.rot > 0) border = '#a6e342';
  else if (!dark && isCrewed(b, r.id)) border = '#ebc25b';

  g.strokeStyle = '#0c0908';
  g.lineWidth = 1;
  g.strokeRect(k.x + 0.5, k.y + 0.5, k.w - 1, k.h - 1);
  if (border !== '#151210') {
    g.strokeStyle = border;
    g.lineWidth = isHovered ? 2 : 1.5;
    g.strokeRect(k.x + 1.5, k.y + 1.5, k.w - 3, k.h - 3);
  }

  if (dark) {
    g.fillStyle = '#5c4e43';
    g.font = '700 9px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('BLIND', k.x + k.w / 2, k.y + k.h / 2);
    return;
  }

  // Subtle floor bleed sheen when wounded
  if (r.wound > 0) {
    g.fillStyle = 'rgba(201,42,34,0.34)';
    g.fillRect(k.x + 2, k.y + k.h - 5, k.w - 4, 3);
  }
  // Subtle corner rot tint when rotting
  if (r.rot > 0) {
    g.fillStyle = 'rgba(140,196,45,0.22)';
    g.fillRect(k.x + 2, k.y + 14, k.w - 4, k.h - 16);
  }

  // BAND 1: Header (name + HP/pulse pips) — never covered by anything
  g.fillStyle = 'rgba(12,8,7,0.82)';
  g.fillRect(k.x + 1, k.y + 1, k.w - 2, 13);
  g.font = '800 9px system-ui, sans-serif';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillStyle = ruined ? '#ff8a7a' : '#faf2dc';
  g.fillText(ORGANS[r.id].name.toUpperCase(), k.x + 4, k.y + 8);

  if (r.maxHp > 0) {
    const pw = r.w === 1 && r.maxHp >= 4 ? 3 : 4;
    const total = r.maxHp * pw + (r.maxHp - 1);
    const px0 = k.x + k.w - 4 - total;
    for (let i = 0; i < r.maxHp; i++) {
      const px = px0 + i * (pw + 1);
      g.fillStyle = '#0c0908';
      g.fillRect(px - 1, k.y + 3, pw + 2, 8);
      g.fillStyle = i >= r.hp ? '#4a1210' : i < r.pulse ? '#ebc25b' : '#b8a888';
      g.fillRect(px, k.y + 4, pw, 6);
      if (i === r.hp && r.mend > 0) {
        const mh = Math.max(1, Math.round(6 * r.mend));
        g.fillStyle = '#9be894';
        g.fillRect(px, k.y + 10 - mh, pw, mh);
      }
    }
  }

  // BAND 2: Compact status chips + incoming enemy warning (strictly above floor tokens)
  let cx = k.x + 3;
  const cy = k.y + 15;
  const drawChip = (text: string, bgCol: string, fgCol: string, alignRight = false) => {
    g.font = '800 7.5px system-ui, sans-serif';
    const tw = Math.ceil(g.measureText(text).width) + 6;
    const tx = alignRight ? k.x + k.w - 3 - tw : cx;
    g.fillStyle = bgCol;
    g.fillRect(tx, cy, tw, 10);
    g.fillStyle = fgCol;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, tx + tw / 2, cy + 5.5);
    if (!alignRight) cx += tw + 2;
  };

  const incoming = isYou && !blind
    ? s.foe.weapons.find((w) => w.fed && w.target === r.id && (w.queued > 0 || w.charge / WEAPONS[w.id].charge >= 0.65))
    : undefined;
  const chipCount = (r.rot > 0 ? 1 : 0) + (r.wound > 0 ? 1 : 0) + (r.air < BREATH_CHOKE ? 1 : 0) + (incoming ? 1 : 0);

  if (r.rot > 0) {
    const rotLabel = r.w === 1 ? `R${Math.ceil(r.rot)}` : chipCount >= 3 ? `ROT ${Math.ceil(r.rot)}` : `ROT ${Math.ceil(r.rot)}%`;
    drawChip(rotLabel, '#24360d', '#dcff8a');
  }
  if (r.wound > 0) drawChip(r.w === 1 || chipCount >= 4 ? 'BLD' : 'BLEED', '#4a1210', '#ffaba0');
  if (r.air < BREATH_CHOKE) drawChip(`O₂`, '#11242b', '#ff8a7a');

  if (incoming) {
    const tone = weaponTone(incoming.id);
    drawChip(`!${tone.tag}`, '#261210', tone.glow, true);
  }

  // BAND 3: Floor zone — ticks strictly on the right, crew strictly on the left
  const roomTicks = b.ticks.filter((t) => t.room === r.id);
  const narrow = r.w === 1;
  roomTicks.forEach((t, ti) => {
    const size = narrow ? 10 : 15;
    const tx = k.x + k.w - 4 - size - ti * (narrow ? 11 : 17);
    const ty = k.y + k.h - 4 - size;
    // Distinct diamond silhouette for ticks so they never look like crew
    const mx = tx + size / 2;
    const my = ty + size / 2;
    g.fillStyle = '#151210';
    g.beginPath();
    g.moveTo(mx, ty - 1); g.lineTo(tx + size + 1, my); g.lineTo(mx, ty + size + 1); g.lineTo(tx - 1, my);
    g.closePath();
    g.fill();
    g.fillStyle = '#cc3b90';
    g.beginPath();
    g.moveTo(mx, ty + 1); g.lineTo(tx + size - 1, my); g.lineTo(mx, ty + size - 1); g.lineTo(tx + 1, my);
    g.closePath();
    g.fill();
    g.fillStyle = '#ff9cd6';
    g.fillRect(Math.round(mx - 2), Math.round(my - 2), 4, 2);
  });

  // Render stationary & walking crew tokens belonging to this room
  for (const tb of tokens) {
    if (tb.room !== r.id) continue;
    const c = b.crew.find((k2) => k2.id === tb.id);
    if (!c) continue;
    const isSel = isYou && pic.selected.includes(c.id);
    const isHovCrew = isYou && pic.hover?.kind === 'crew' && pic.hover.id === c.id;
    g.fillStyle = '#0c0908';
    g.fillRect(tb.x - 1, tb.y - 1, tb.w + 2, tb.h + 2);
    g.fillStyle = isYou ? TRADES[c.trade].colour : '#4e5d66';
    g.fillRect(tb.x, tb.y, tb.w, tb.h - 4);
    g.fillStyle = '#151210';
    g.fillRect(tb.x, tb.y + tb.h - 4, tb.w, 4);
    const hpPct = Math.max(0, Math.min(1, c.hp / CREW_HP));
    g.fillStyle = c.hp > 50 ? '#9be894' : c.hp > 25 ? '#ebc25b' : '#e3493b';
    g.fillRect(tb.x + 1, tb.y + tb.h - 3, Math.max(1, Math.round((tb.w - 2) * hpPct)), 2);

    g.font = '800 9px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = isYou ? '#151210' : '#faf2dc';
    g.fillText(isYou ? `${c.id + 1}${narrow ? '' : TRADE_LETTER[c.trade]}` : '·', tb.x + tb.w / 2, tb.y + (tb.h - 4) / 2 + 0.5);

    if (isSel || isHovCrew || c.fated) {
      g.strokeStyle = c.fated ? '#ff5c4d' : isSel ? '#fff2b8' : '#ebc25b';
      g.lineWidth = isSel ? 2 : 1.5;
      g.strokeRect(tb.x - 1.5, tb.y - 1.5, tb.w + 3, tb.h + 3);
    }
  }
}

function drawDoorsAndVents(g: CanvasRenderingContext2D, s: Fight, pic: RacePicture) {
  const b = s.you;
  for (const d of getDoors(b)) {
    const p = getRaceWorldPt(b, d.x, d.y, pic.leads.you);
    const closed = isDoorClosed(b, d.a, d.b);
    const chew = closed ? getDoorChew(b, d.a, d.b) : 0;
    const leak = !closed && (isVentOpen(b, d.a) || isVentOpen(b, d.b));
    const hov = pic.hover?.kind === 'door' && pic.hover.key === d.key;
    const w = d.upright ? 6 : 16;
    const h = d.upright ? 16 : 6;
    const x0 = Math.round(p.x - w / 2);
    const y0 = Math.round(p.y - h / 2);
    if (hov) {
      g.fillStyle = '#fff2b8';
      g.fillRect(x0 - 1, y0 - 1, w + 2, h + 2);
    }
    g.fillStyle = '#0c0908';
    g.fillRect(x0, y0, w, h);
    g.fillStyle = closed ? '#ad2b24' : leak ? (pic.still || Math.floor(pic.now * 8) % 2 === 0 ? '#e3493b' : '#c97236') : '#ebc25b';
    g.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);
    if (chew > 0) {
      g.fillStyle = '#ff9cd6';
      const frac = Math.min(1, chew / DOOR_CHEW_TIME);
      if (d.upright) g.fillRect(x0 + 2, y0 + 1, 2, Math.max(1, Math.round((h - 2) * frac)));
      else g.fillRect(x0 + 1, y0 + 2, Math.max(1, Math.round((w - 2) * frac)), 2);
    }
  }

  for (const v of getVents(b)) {
    const vr = getVentRect(b, v, pic.leads.you);
    const open = isVentOpen(b, v.room);
    const hov = (pic.hover?.kind === 'vent' && pic.hover.room === v.room) || pic.showVents;
    if (!open && !hov && !pic.paused) {
      // Compact closed hatch tab on hull rim
      g.fillStyle = '#151210';
      g.fillRect(vr.anchorX - 5, vr.anchorY - 3, 10, 6);
      g.fillStyle = '#786952';
      g.fillRect(vr.anchorX - 4, vr.anchorY - 2, 8, 4);
      continue;
    }
    g.fillStyle = open ? 'rgba(61,37,20,0.96)' : 'rgba(21,18,16,0.94)';
    g.fillRect(vr.x, vr.y, vr.w, vr.h);
    g.strokeStyle = open ? '#ff8a7a' : hov ? '#fff2b8' : '#8f7d68';
    g.lineWidth = 1;
    g.strokeRect(vr.x + 0.5, vr.y + 0.5, vr.w - 1, vr.h - 1);
    g.font = '800 7.5px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = open ? '#fff2b8' : hov ? '#fff2b8' : '#d6c6ac';
    g.fillText(open ? 'OPEN' : 'VENT', vr.x + vr.w / 2, vr.y + vr.h / 2 + 0.5);
  }
}

function drawWalkingPathsAndShots(g: CanvasRenderingContext2D, s: Fight, pic: RacePicture) {
  // Walking crew paths on Mother Tallow
  for (const c of s.you.crew) {
    if (!c.path.length) continue;
    const p0 = getRaceWorldPt(s.you, c.x, c.y, pic.leads.you);
    g.save();
    g.strokeStyle = c.fated ? '#ff5c4d' : '#fff2b8';
    g.lineWidth = 2;
    g.setLineDash([4, 3]);
    g.beginPath();
    g.moveTo(p0.x, p0.y);
    for (const pt of c.path) {
      const wp = getRaceWorldPt(s.you, pt.x, pt.y, pic.leads.you);
      g.lineTo(wp.x, wp.y);
    }
    g.stroke();
    g.setLineDash([]);
    g.restore();
  }

  // Player weapon target brackets on foe (grouped into Band 2 right, clear of Band 3 ticks/crew)
  const foeTargets = new Map<OrganId, { slots: number[]; anyReady: boolean }>();
  s.you.weapons.forEach((w, i) => {
    if (!w.target) return;
    const ready = w.fed && isCharged(w);
    const cur = foeTargets.get(w.target);
    if (cur) {
      cur.slots.push(i);
      if (ready) cur.anyReady = true;
    } else {
      foeTargets.set(w.target, { slots: [i], anyReady: ready });
    }
  });
  for (const [target, info] of foeTargets) {
    const k = getRaceRoomRect(s.foe, getRoom(s.foe, target), pic.leads.foe);
    g.strokeStyle = info.anyReady ? '#fff2b8' : '#ebc25b';
    g.lineWidth = 2;
    g.strokeRect(k.x + 2, k.y + 2, k.w - 4, k.h - 4);
    const label = info.slots.map((n) => n + 1).join('·');
    g.font = '800 8px system-ui, sans-serif';
    const pillW = Math.max(12, Math.ceil(g.measureText(label).width) + 6);
    const pillX = k.x + k.w - 3 - pillW;
    const pillY = k.y + 15;
    g.fillStyle = info.anyReady ? '#fff2b8' : '#151210';
    g.fillRect(pillX, pillY, pillW, 10);
    g.strokeStyle = info.anyReady ? '#fff2b8' : '#ebc25b';
    g.lineWidth = 1;
    g.strokeRect(pillX + 0.5, pillY + 0.5, pillW - 1, 9);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = info.anyReady ? '#151210' : '#fff2b8';
    g.fillText(label, pillX + pillW / 2, pillY + 5.5);
  }

  // Incoming shots drawn between maws and targets
  for (const sh of s.shots) {
    const from = s[sh.from];
    const at = s[sh.from === 'you' ? 'foe' : 'you'];
    const fm = getRaceRoomRect(from, getRoom(from, 'maw'), pic.leads[sh.from]);
    const tm = getRaceRoomRect(at, getRoom(at, sh.target), pic.leads[at.side]);
    const ax = fm.x + fm.w, ay = fm.y + fm.h / 2;
    const zx = tm.x + tm.w / 2, zy = tm.y + tm.h / 2;
    const px = ax + (zx - ax) * sh.t;
    const py = ay + (zy - ay) * sh.t - Math.sin(Math.PI * sh.t) * 28;
    const tone = weaponTone(sh.weapon);
    g.fillStyle = '#0c0908';
    g.fillRect(Math.round(px - 5), Math.round(py - 5), 10, 10);
    g.fillStyle = tone.glow;
    g.fillRect(Math.round(px - 3), Math.round(py - 3), 6, 6);
  }

  // Aim hover arc
  if (pic.aiming !== null && pic.hover?.kind === 'room' && pic.hover.side === 'foe') {
    const fm = getRaceRoomRect(s.you, getRoom(s.you, 'maw'), pic.leads.you);
    const tm = getRaceRoomRect(s.foe, getRoom(s.foe, pic.hover.room), pic.leads.foe);
    g.save();
    g.strokeStyle = '#fff2b8';
    g.lineWidth = 2;
    g.setLineDash([6, 4]);
    g.beginPath();
    g.moveTo(fm.x + fm.w, fm.y + fm.h / 2);
    g.lineTo(tm.x + tm.w / 2, tm.y + tm.h / 2);
    g.stroke();
    g.setLineDash([]);
    g.restore();
  }
}

export function drawRaceFight(g: CanvasRenderingContext2D, s: Fight, pic: RacePicture) {
  g.save();
  g.clearRect(0, 0, FIELD_W, FIELD_H);
  drawSkyAndGround(g, pic);
  drawAshWall(g, pic);
  drawRaceStrip(g, s, pic);
  drawFixedEnemyTimers(g, s, pic);

  const blind = isBlind(s.you);
  for (const b of [s.foe, s.you]) {
    const lead = pic.leads[b.side];
    drawRoughBeastHull(g, b, lead, pic);
    const tokens = getCrewTokenBoxes(b, lead);
    for (const r of b.rooms) {
      drawRoom(g, s, b, r, lead, pic, blind, tokens);
    }
  }

  drawDoorsAndVents(g, s, pic);
  drawWalkingPathsAndShots(g, s, pic);

  // Brief floating combat numbers
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const f of s.fx) {
    if (!f.text) continue;
    const k = getRaceRoomRect(s[f.side], getRoom(s[f.side], f.room), pic.leads[f.side]);
    const x = k.x + k.w / 2;
    const y = k.y + 8 - (pic.still ? 10 : f.t * 20);
    g.globalAlpha = Math.max(0, Math.min(1, (1.4 - f.t) * 2));
    g.font = '800 15px system-ui, sans-serif';
    g.strokeStyle = '#0c0908';
    g.lineWidth = 3.5;
    g.strokeText(f.text, x, y);
    g.fillStyle = f.kind === 'miss' ? '#8ed2e8' : f.kind === 'scab' ? '#e3d5b5' : f.kind === 'feed' ? '#9be894' : '#ff8a7a';
    g.fillText(f.text, x, y);
    g.globalAlpha = 1;
  }

  g.restore();
}
