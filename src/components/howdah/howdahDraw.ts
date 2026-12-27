/**
 * Howdah: draws the two beasts, what is going on inside them, and the shots between them.
 * Placeholder art, all shapes. Reads the fight and never changes it.
 */
import { CREW_HP, TICK_HP, TRADES } from '../../utils/howdah/howdahDefs';
import type { OrganId, Side } from '../../utils/howdah/howdahDefs';
import { getDoor, getFeedFrenzy, getMaxScab, getRoom, getScabRegrow, isBlind } from '../../utils/howdah/howdahEngine';
import type { Beast, Fight, Room } from '../../utils/howdah/howdahEngine';
import { ORGANS, WEAPONS } from '../../utils/howdah/howdahDefs';

export const FIELD_W = 1280;
export const FIELD_H = 396;
export const CELL = 70;
const TOP = 74;
const GROUND = 364;
const LEFT: Record<Side, number> = { you: 48, foe: FIELD_W - 48 - 6 * CELL };

export const getRoomRect = (side: Side, r: { x: number; y: number; w: number; h: number }) => ({
  x: LEFT[side] + r.x * CELL, y: TOP + r.y * CELL, w: r.w * CELL, h: r.h * CELL,
});
const px = (side: Side, x: number) => LEFT[side] + x * CELL;
const py = (y: number) => TOP + y * CELL;
const middle = (side: Side, r: Room) => ({ x: px(side, r.x + r.w / 2), y: py(r.y + r.h / 2) });

const HIDE: Record<Side, { body: string; edge: string; leg: string }> = {
  you: { body: '#4a3228', edge: '#6d4c3a', leg: '#33221b' },
  foe: { body: '#33383a', edge: '#566064', leg: '#22282a' },
};

/** Everything that never moves, painted once: the dusk, the ash plain and dead trees. */
export function paintBackdrop(scale: number): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = FIELD_W * scale; cv.height = FIELD_H * scale;
  const g = cv.getContext('2d')!;
  g.scale(scale, scale);
  const sky = g.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#17100f'); sky.addColorStop(0.65, '#3b1f18'); sky.addColorStop(1, '#7a4428');
  g.fillStyle = sky; g.fillRect(0, 0, FIELD_W, GROUND);
  g.fillStyle = '#2a1814';
  g.beginPath(); g.moveTo(0, GROUND);
  for (let x = 0; x <= FIELD_W; x += 40) g.lineTo(x, 300 - 26 * Math.sin(x * 0.006) - 12 * Math.sin(x * 0.021 + 2));
  g.lineTo(FIELD_W, GROUND); g.fill();
  g.strokeStyle = '#1c110f';
  for (const [x, h] of [[30, 90], [655, 118], [700, 70], [1252, 100], [628, 56]]) {
    for (const [dx, up, w] of [[0, 1, 4], [-16, 0.8, 2], [18, 0.72, 2], [9, 0.92, 1.5]]) {
      g.lineWidth = w; g.beginPath(); g.moveTo(x, GROUND - (w === 4 ? 0 : h * 0.4)); g.lineTo(x + dx, GROUND - h * up); g.stroke();
    }
  }
  g.fillStyle = '#1b1210'; g.fillRect(0, GROUND, FIELD_W, FIELD_H - GROUND);
  g.fillStyle = '#2b1d18'; g.fillRect(0, GROUND, FIELD_W, 3);
  return cv;
}

/** A lumpy hide around the rooms, with a tail, spines, a jaw and horns. */
export function paintBody(b: Beast, scale: number): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = FIELD_W * scale; cv.height = FIELD_H * scale;
  const g = cv.getContext('2d')!;
  g.scale(scale, scale);
  const look = HIDE[b.side];
  const f = b.side === 'you' ? 1 : -1; // which way it faces
  const blob = (grow: number, colour: string) => {
    g.fillStyle = colour;
    for (const r of b.rooms) {
      const k = getRoomRect(b.side, r);
      g.beginPath(); g.roundRect(k.x - grow, k.y - grow, k.w + grow * 2, k.h + grow * 2, grow + 12); g.fill();
    }
  };
  const rump = b.side === 'you' ? px('you', 1) : px('foe', 6);
  g.strokeStyle = look.edge; g.lineCap = 'round';
  for (let i = 0; i < 4; i++) { // tail
    g.lineWidth = 16 - i * 4; g.beginPath();
    g.moveTo(rump - f * i * 10, py(1.5) - i * 2); g.quadraticCurveTo(rump - f * 34, py(1.6), rump - f * (38 + i * 2), py(2.4)); g.stroke();
  }
  g.fillStyle = look.edge; // spines along the back
  for (const r of b.rooms.filter((k) => k.y === 0 && k.w === 2)) {
    for (let i = 0; i < 4; i++) {
      const x = px(b.side, r.x + 0.25 + i * 0.5);
      g.beginPath(); g.moveTo(x - 10, TOP - 12); g.lineTo(x - f * 8, TOP - 34 - (i % 2) * 7); g.lineTo(x + 10, TOP - 12); g.fill();
    }
  }
  blob(19, look.edge); blob(14, look.body);
  const eye = getRoomRect(b.side, getRoom(b, 'eye'));
  const front = f > 0 ? eye.x + eye.w : eye.x;
  g.strokeStyle = '#cbb994'; // horns and teeth
  for (let i = 0; i < 2; i++) {
    g.lineWidth = 9 - i * 3; g.beginPath(); g.moveTo(eye.x + eye.w / 2 - f * i * 22, eye.y - 14);
    g.quadraticCurveTo(eye.x + eye.w / 2 + f * 6, eye.y - 50, front + f * (22 - i * 24), eye.y - 58); g.stroke();
  }
  g.fillStyle = '#cbb994';
  for (let i = 0; i < 4; i++) {
    const y = py(1) + 10 + i * 15;
    g.beginPath(); g.moveTo(front + f * 14, y); g.lineTo(front + f * 27, y + 5); g.lineTo(front + f * 14, y + 10); g.fill();
  }
  return cv;
}

export interface Picture {
  /** Seconds on the wall clock, for idle motion. */
  now: number;
  still: boolean;
  selected: number | null;
  /** The weapon waiting for a target, or null. */
  aiming: number | null;
  hover: { side: Side; room: OrganId } | null;
  backdrop: HTMLCanvasElement;
  bodies: Record<Side, HTMLCanvasElement>;
}

function drawLegs(g: CanvasRenderingContext2D, b: Beast, pic: Picture) {
  const xs = b.side === 'you' ? [1.2, 2.5, 3.6, 4.8] : [2.2, 3.2, 4.6, 5.7];
  const lame = getRoom(b, 'legs').pulse === 0;
  g.strokeStyle = HIDE[b.side].leg; g.lineCap = 'round'; g.lineJoin = 'round';
  xs.forEach((x, i) => {
    const swing = pic.still || lame ? 0 : Math.sin(pic.now * 1.5 + i * 1.9) * 9;
    const hip = px(b.side, x), top = py(b.side === 'foe' && x > 4 ? 2 : 3);
    g.lineWidth = 24; g.beginPath(); g.moveTo(hip, top); g.lineTo(hip + swing * 0.6 - 5, (top + GROUND) / 2 + 6); g.stroke();
    g.lineWidth = 17; g.beginPath(); g.moveTo(hip + swing * 0.6 - 5, (top + GROUND) / 2 + 6); g.lineTo(hip + swing, GROUND - 7); g.stroke();
  });
}

function drawRoom(g: CanvasRenderingContext2D, b: Beast, r: Room, pic: Picture, dark: boolean) {
  const k = getRoomRect(b.side, r);
  const hot = pic.hover?.side === b.side && pic.hover.room === r.id;
  const canClick = b.side === 'foe' ? pic.aiming !== null : pic.selected !== null;
  g.fillStyle = dark ? '#15100f' : r.maxHp === 0 ? '#2a1b17' : r.hp === 0 ? '#1a0b0a' : r.hp < r.maxHp ? '#55241d' : '#6b362b';
  g.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);
  if (!dark && r.rot > 0) {
    g.fillStyle = `rgba(142,170,52,${0.2 + r.rot / 180})`;
    const n = 3 + Math.floor(r.rot / 12);
    for (let i = 0; i < n; i++) {
      const x = k.x + 8 + ((i * 37 + r.x * 13) % (k.w - 16)), y = k.y + 12 + ((i * 23 + r.y * 7) % (k.h - 22));
      g.beginPath(); g.arc(x, y, 5 + (i % 4) * 2.5, 0, 7); g.fill();
    }
  }
  if (!dark && r.wound > 0) {
    g.fillStyle = '#d3231b';
    const n = 2 + Math.ceil(r.wound / 25);
    for (let i = 0; i < n; i++) {
      const drip = pic.still ? 10 : (pic.now * 26 + i * 17) % 34;
      g.fillRect(k.x + 10 + i * ((k.w - 20) / n), k.y + k.h - 40 + drip, 3, 8);
    }
    g.fillRect(k.x + 6, k.y + k.h - 42, k.w - 12, 3);
  }
  g.lineWidth = hot && canClick ? 3 : 1.5;
  g.strokeStyle = hot && canClick ? '#ffe2a0' : canClick ? '#b98f55' : '#1d1210';
  g.strokeRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);

  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.font = '600 12px system-ui, sans-serif';
  g.fillStyle = r.maxHp > 0 && r.hp === 0 && !dark ? '#ff8d7d' : '#f1e3c6';
  g.fillText(ORGANS[r.id].name, k.x + 6, k.y + 11);
  if (dark || r.maxHp === 0) return;
  for (let i = 0; i < r.maxHp; i++) { // parts, full or broken; lit when pulse runs through them
    const x = r.w === 2 ? k.x + k.w - 7 - (r.maxHp - i) * 9 : k.x + k.w - 5 - (r.maxHp - i) * 8;
    g.fillStyle = i >= r.hp ? '#2b0f0c' : i < r.pulse ? '#f0b347' : '#cdb58c';
    g.fillRect(x, k.y + 6, 6, 10);
    if (i === r.hp && r.mend > 0) { g.fillStyle = '#8fd07c'; g.fillRect(x, k.y + 16 - 10 * r.mend, 6, 10 * r.mend); }
  }
}

function drawDoors(g: CanvasRenderingContext2D, b: Beast) {
  g.fillStyle = '#8a5a45';
  b.rooms.forEach((a, i) => b.rooms.slice(i + 1).forEach((c) => {
    const d = getDoor(a, c);
    if (!d) return;
    const upright = a.x + a.w === c.x || c.x + c.w === a.x;
    g.fillRect(px(b.side, d.x) - (upright ? 2 : 11), py(d.y) - (upright ? 11 : 2), upright ? 4 : 22, upright ? 22 : 4);
  }));
}

function drawPeople(g: CanvasRenderingContext2D, b: Beast, pic: Picture) {
  for (const c of b.crew) {
    const x = px(b.side, c.x), y = py(c.y);
    if (b.side === 'you' && c.path.length) {
      g.strokeStyle = c.fated ? '#e0483c' : 'rgba(255,226,160,0.65)'; g.lineWidth = 2; g.setLineDash([4, 4]);
      g.beginPath(); g.moveTo(x, y);
      for (const p of c.path) g.lineTo(px(b.side, p.x), py(p.y));
      g.stroke(); g.setLineDash([]);
    }
    if (b.side === 'you' && pic.selected === c.id) {
      g.strokeStyle = '#ffffff'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 15, 0, 7); g.stroke();
    }
    g.fillStyle = '#120b0a'; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill();
    g.fillStyle = TRADES[c.trade].colour; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill();
    g.strokeStyle = c.hp > 50 ? '#8fd07c' : c.hp > 25 ? '#f0b347' : '#ff5a48'; g.lineWidth = 2.5;
    g.beginPath(); g.arc(x, y, 11, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * c.hp) / CREW_HP); g.stroke();
    if (b.side === 'you') {
      g.fillStyle = '#1a0f0c'; g.font = '700 12px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(c.name[0], x, y + 0.5);
    }
  }
  for (const t of b.ticks) {
    const x = px(b.side, t.x), y = py(t.y), jig = pic.still ? 0 : Math.sin(pic.now * 11 + t.id) * 1.5;
    // A pale edge under the legs, so they show against a ruined room too
    for (const [colour, w] of [['#e6a3cb', 3.5], ['#0c0909', 1.8]] as const) {
      g.strokeStyle = colour; g.lineWidth = w;
      for (const a of [-5, 0, 5]) { g.beginPath(); g.moveTo(x - 11, y + a * 1.3 + jig); g.lineTo(x, y + a * 0.4); g.lineTo(x + 11, y + a * 1.3 - jig); g.stroke(); }
    }
    g.fillStyle = '#0c0909'; g.beginPath(); g.ellipse(x, y, 7.5, 9, 0, 0, 7); g.fill();
    g.fillStyle = '#c13b8a'; g.beginPath(); g.ellipse(x, y, 5, 6.5 * Math.max(0.15, t.hp / TICK_HP), 0, 0, 7); g.fill();
  }
}

function drawScab(g: CanvasRenderingContext2D, b: Beast) {
  const max = getMaxScab(b);
  const x = px(b.side, b.def.cols / 2 + (b.side === 'you' ? 0.35 : 0)), y = py(1.35);
  const rx = (b.def.cols * CELL) / 2 + (b.side === 'you' ? 10 : 34), ry = 158;
  for (let i = 0; i < max; i++) {
    const whole = i < b.scab;
    if (!whole && i > b.scab) continue;
    g.strokeStyle = whole ? 'rgba(214,170,120,0.8)' : 'rgba(214,170,120,0.3)'; g.lineWidth = whole ? 5 : 3;
    const half = whole ? Math.PI : Math.PI * (b.scabGrow / getScabRegrow(b));
    g.beginPath(); g.ellipse(x, y, rx + i * 9, ry + i * 9, 0, -Math.PI / 2 - half, -Math.PI / 2 + half); g.stroke();
  }
}

export function drawFight(g: CanvasRenderingContext2D, s: Fight, pic: Picture) {
  g.drawImage(pic.backdrop, 0, 0, FIELD_W, FIELD_H);
  const blind = isBlind(s.you);
  for (const b of [s.you, s.foe]) {
    g.save();
    const struck = s.fx.reduce((m, f) => (f.side === b.side && (f.kind === 'hit' || f.kind === 'heavy') ? Math.max(m, (0.25 - f.t) * (f.kind === 'heavy' ? 34 : 18)) : m), 0);
    if (!pic.still && struck > 0) g.translate((b.side === 'you' ? -1 : 1) * struck, 0);
    drawLegs(g, b, pic);
    g.drawImage(pic.bodies[b.side], 0, 0, FIELD_W, FIELD_H);
    const dark = b.side === 'foe' && blind;
    for (const r of b.rooms) drawRoom(g, b, r, pic, dark);
    drawDoors(g, b);
    if (!dark) drawPeople(g, b, pic);
    if (b.frenzy > 0) {
      g.globalAlpha = 0.12 + 0.12 * (b.frenzy / getFeedFrenzy(b)); g.fillStyle = '#ff2a1a';
      for (const r of b.rooms) { const k = getRoomRect(b.side, r); g.fillRect(k.x, k.y, k.w, k.h); }
      g.globalAlpha = 1;
    }
    drawScab(g, b);
    g.restore();
  }
  // Which of your weapons are laid on what
  const marks = new Map<OrganId, number[]>();
  s.you.weapons.forEach((w, i) => { if (w.target) marks.set(w.target, [...(marks.get(w.target) ?? []), i]); });
  for (const [id, slots] of marks) {
    const k = getRoomRect('foe', getRoom(s.foe, id));
    slots.forEach((slot, i) => {
      const x = k.x + k.w - 13 - i * 20, y = k.y + k.h - 12;
      g.fillStyle = s.you.weapons[slot].fed ? '#ffe2a0' : '#8f8270'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill();
      g.fillStyle = '#1a0f0c'; g.font = '700 12px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('QWE'[slot], x, y + 0.5);
    });
  }
  for (const k of s.shots) {
    const from = s[k.from], at = k.from === 'you' ? s.foe : s.you;
    const a = middle(k.from, getRoom(from, 'maw')), z = middle(at.side, getRoom(at, k.target));
    const place = (t: number) => ({ x: a.x + (z.x - a.x) * t, y: a.y + (z.y - a.y) * t - Math.sin(Math.PI * t) * 70 });
    const p = place(k.t), q = place(Math.max(0, k.t - 0.06));
    const def = WEAPONS[k.weapon];
    g.strokeStyle = def.rot ? '#a9c943' : def.ticks ? '#c13b8a' : '#f3e7cd';
    g.lineCap = 'round'; g.lineWidth = def.rot || def.ticks ? 12 : def.damage > 1 ? 8 : 4;
    g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(p.x, p.y); g.stroke();
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const f of s.fx) {
    if (!f.text) continue;
    const m = middle(f.side, getRoom(s[f.side], f.room));
    g.globalAlpha = Math.min(1, (1.4 - f.t) * 2);
    g.font = `800 ${f.kind === 'heavy' || f.kind === 'feed' ? 28 : f.kind === 'hit' ? 23 : 16}px system-ui, sans-serif`;
    const y = m.y - (pic.still ? 10 : 6 + f.t * 26);
    g.lineWidth = 4; g.strokeStyle = '#120b0a'; g.strokeText(f.text, m.x, y);
    g.fillStyle = f.kind === 'miss' ? '#c9d7dc' : f.kind === 'scab' ? '#e6bd8a' : f.kind === 'feed' ? '#8fd07c' : f.kind === 'ticks' ? '#ff8fd0' : '#ff6b57';
    g.fillText(f.text, m.x, y);
    g.globalAlpha = 1;
  }
}
