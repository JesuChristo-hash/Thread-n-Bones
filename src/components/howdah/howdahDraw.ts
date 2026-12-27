/**
 * Howdah: anatomical cutaway renderer for the two beasts, organ states, crew actions, and shots.
 * Pure vector 2D (no canvas filters or shadows). Reads the fight and never mutates it.
 */
import { BREATH_CHOKE, CREW_HP, ORGANS, TICK_HP, TRADES, WEAPONS } from '../../utils/howdah/howdahDefs';
import type { OrganId, Side } from '../../utils/howdah/howdahDefs';
import {
  getDoor, getFeedFrenzy, getMaxScab, getRoom, getRotStarvesAt, getScabRegrow, isBlind, isCharged, isCrewed,
} from '../../utils/howdah/howdahEngine';
import type { Beast, Crew, Fight, Room } from '../../utils/howdah/howdahEngine';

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

interface BeastLook {
  body: string;
  shade: string;
  edge: string;
  leg: string;
  farLeg: string;
  bone: string;
  accent: string;
  style: 'tallow' | 'gaunt' | 'hare' | 'caulk' | 'hive' | 'sump' | 'sovereign';
}

const LOOKS: Record<string, BeastLook> = {
  'Mother Tallow': {
    body: '#4a2f24', shade: '#2c1a14', edge: '#7a523c', leg: '#382219', farLeg: '#241510',
    bone: '#d6c39c', accent: '#c98842', style: 'tallow',
  },
  'The Gaunt': {
    body: '#32383c', shade: '#1f2427', edge: '#5b676e', leg: '#242a2e', farLeg: '#171b1e',
    bone: '#c6c2b0', accent: '#7a8a92', style: 'gaunt',
  },
  'The Hare': {
    body: '#4b453d', shade: '#2f2a24', edge: '#857a6b', leg: '#36312a', farLeg: '#211e1a',
    bone: '#e2d7bd', accent: '#b99c6b', style: 'hare',
  },
  'The Caulk': {
    body: '#433128', shade: '#281d17', edge: '#85654e', leg: '#2f221b', farLeg: '#1e1510',
    bone: '#b9aa8d', accent: '#9d7452', style: 'caulk',
  },
  'The Hive-Sow': {
    body: '#442b38', shade: '#291822', edge: '#794d66', leg: '#321e29', farLeg: '#20121a',
    bone: '#d2b8a8', accent: '#c94c96', style: 'hive',
  },
  'The Sump': {
    body: '#333b2a', shade: '#1f2519', edge: '#62724d', leg: '#262d1f', farLeg: '#171c13',
    bone: '#c5be96', accent: '#9dc244', style: 'sump',
  },
  'The Pale Sovereign': {
    body: '#5a534a', shade: '#36312b', edge: '#a89c89', leg: '#413b34', farLeg: '#28241f',
    bone: '#f2e8cf', accent: '#e5b54e', style: 'sovereign',
  },
};

const lookFor = (b: Beast): BeastLook =>
  LOOKS[b.name] ?? (b.side === 'you' ? LOOKS['Mother Tallow'] : LOOKS['The Gaunt']);

/** Everything static, baked once per resize: ember dusk, pale moon, distant bone ribs, ash ground. */
export function paintBackdrop(scale: number): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = Math.round(FIELD_W * scale);
  cv.height = Math.round(FIELD_H * scale);
  const g = cv.getContext('2d')!;
  g.scale(scale, scale);

  const sky = g.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#120c0c');
  sky.addColorStop(0.45, '#2b1613');
  sky.addColorStop(0.82, '#5a2d1c');
  sky.addColorStop(1, '#854a29');
  g.fillStyle = sky;
  g.fillRect(0, 0, FIELD_W, GROUND);

  // Pale ash-veiled moon centered in the rift between the beasts
  const mx = 710, my = 86;
  g.fillStyle = 'rgba(242,216,167,0.08)';
  g.beginPath(); g.arc(mx, my, 58, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(242,216,167,0.16)';
  g.beginPath(); g.arc(mx, my, 36, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#d9bfa0';
  g.beginPath(); g.arc(mx, my, 21, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#422219';
  g.beginPath(); g.arc(mx + 6, my - 4, 17, 0, Math.PI * 2); g.fill();

  // Thin cloud streaks across dusk sky
  g.fillStyle = 'rgba(24,13,12,0.38)';
  for (const [cx, cy, cw, ch] of [[180, 62, 260, 8], [620, 114, 240, 7], [960, 56, 280, 9], [460, 148, 220, 6]]) {
    g.beginPath(); g.roundRect(cx, cy, cw, ch, 4); g.fill();
  }

  // Far ash ridge
  g.fillStyle = '#331c16';
  g.beginPath(); g.moveTo(0, GROUND);
  for (let x = 0; x <= FIELD_W; x += 32) {
    g.lineTo(x, 272 - 28 * Math.sin(x * 0.0055 + 0.6) - 10 * Math.sin(x * 0.019));
  }
  g.lineTo(FIELD_W, GROUND); g.fill();

  // Distant fossilized ribs jutting from the waste
  g.strokeStyle = '#251410';
  g.lineCap = 'round';
  for (const [rx, rh, lean] of [[662, 92, -16], [686, 112, -10], [712, 100, -4], [736, 78, 8], [58, 76, 14], [1234, 84, -12]]) {
    g.lineWidth = 4.5;
    g.beginPath();
    g.moveTo(rx, GROUND - 20);
    g.quadraticCurveTo(rx + lean * 1.4, GROUND - 20 - rh * 0.6, rx + lean, GROUND - 20 - rh);
    g.stroke();
  }

  // Near dune silhouette
  g.fillStyle = '#211310';
  g.beginPath(); g.moveTo(0, GROUND);
  for (let x = 0; x <= FIELD_W; x += 32) {
    g.lineTo(x, 318 - 18 * Math.sin(x * 0.0075 + 2.1) - 8 * Math.sin(x * 0.024));
  }
  g.lineTo(FIELD_W, GROUND); g.fill();

  // Ash plain ground + layered dust bands
  g.fillStyle = '#17100e';
  g.fillRect(0, GROUND, FIELD_W, FIELD_H - GROUND);
  g.fillStyle = '#35221a';
  g.fillRect(0, GROUND, FIELD_W, 3);
  g.fillStyle = '#221714';
  for (let i = 0; i < 18; i++) {
    const gx = (i * 83 + 19) % FIELD_W;
    const gw = 30 + (i % 4) * 18;
    g.fillRect(gx, GROUND + 8 + (i % 3) * 8, gw, 2);
  }
  return cv;
}

/** Pre-baked silhouette & anatomical flank around the cutaway rooms, styled per beast. */
export function paintBody(b: Beast, scale: number): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = Math.round(FIELD_W * scale);
  cv.height = Math.round(FIELD_H * scale);
  const g = cv.getContext('2d')!;
  g.scale(scale, scale);

  const look = lookFor(b);
  const f = b.side === 'you' ? 1 : -1;
  const eye = getRoomRect(b.side, getRoom(b, 'eye'));
  const maw = getRoomRect(b.side, getRoom(b, 'maw'));
  const lungs = getRoomRect(b.side, getRoom(b, 'lungs'));
  const frontX = f > 0 ? eye.x + eye.w : eye.x;
  const backX = b.side === 'you' ? px('you', 1) : px('foe', 6);
  const torsoLeft = Math.min(backX, frontX);
  const torsoRight = Math.max(backX, frontX);

  // Tail behind the rump
  g.lineCap = 'round';
  const tailLen = look.style === 'hare' ? 22 : look.style === 'gaunt' ? 46 : 38;
  for (let i = 0; i < 4; i++) {
    g.strokeStyle = i === 0 ? look.edge : look.body;
    g.lineWidth = (look.style === 'hare' ? 18 : 15) - i * 3;
    g.beginPath();
    g.moveTo(backX + f * 6, py(1.35));
    g.quadraticCurveTo(
      backX - f * (tailLen * 0.7), py(1.45 - i * 0.04),
      backX - f * (tailLen + i * 2), py(look.style === 'hare' ? 1.15 : 2.35),
    );
    g.stroke();
  }

  // Species-specific dorsal features behind the main silhouette
  const spineRooms = b.rooms.filter((k) => k.y === 0 && k.w === 2);
  if (look.style === 'tallow') {
    // Howdah rib-arches & saddle iron along the back
    g.strokeStyle = look.accent;
    g.lineWidth = 4;
    for (const r of spineRooms) {
      const k = getRoomRect(b.side, r);
      g.beginPath();
      g.moveTo(k.x + 14, TOP - 14);
      g.quadraticCurveTo(k.x + k.w / 2, TOP - 34, k.x + k.w - 14, TOP - 14);
      g.stroke();
    }
    g.fillStyle = look.edge;
    for (const r of spineRooms) {
      for (let i = 0; i < 3; i++) {
        const sx = px(b.side, r.x + 0.35 + i * 0.65);
        g.beginPath(); g.moveTo(sx - 9, TOP - 12); g.lineTo(sx - f * 5, TOP - 28); g.lineTo(sx + 9, TOP - 12); g.fill();
      }
    }
  } else if (look.style === 'caulk') {
    // Heavy overlapping armored carapace plates
    for (const r of spineRooms) {
      const k = getRoomRect(b.side, r);
      g.fillStyle = look.edge;
      g.beginPath(); g.roundRect(k.x - 6, TOP - 28, k.w + 12, 24, 10); g.fill();
      g.fillStyle = look.accent;
      g.fillRect(k.x + 8, TOP - 22, k.w - 16, 4);
    }
  } else if (look.style === 'hive') {
    // Swollen brood-sacs along the back
    for (const r of spineRooms) {
      for (let i = 0; i < 3; i++) {
        const sx = px(b.side, r.x + 0.35 + i * 0.65);
        g.fillStyle = look.edge;
        g.beginPath(); g.arc(sx, TOP - 16, 14 + (i % 2) * 3, 0, Math.PI * 2); g.fill();
        g.fillStyle = look.accent;
        g.beginPath(); g.arc(sx, TOP - 18, 6 + (i % 2) * 2, 0, Math.PI * 2); g.fill();
      }
    }
  } else if (look.style === 'sump') {
    // Weeping fungal humps along the spine
    for (const r of spineRooms) {
      for (let i = 0; i < 2; i++) {
        const sx = px(b.side, r.x + 0.55 + i * 0.9);
        g.fillStyle = look.edge;
        g.beginPath(); g.ellipse(sx, TOP - 18, 26, 14, 0, Math.PI, Math.PI * 2); g.fill();
        g.fillStyle = look.accent;
        g.beginPath(); g.arc(sx - 6, TOP - 22, 4, 0, Math.PI * 2); g.arc(sx + 8, TOP - 20, 3, 0, Math.PI * 2); g.fill();
      }
    }
  } else if (look.style === 'sovereign') {
    // Tall regal bone crest
    g.fillStyle = look.bone;
    for (const r of spineRooms) {
      for (let i = 0; i < 4; i++) {
        const sx = px(b.side, r.x + 0.25 + i * 0.5);
        g.beginPath(); g.moveTo(sx - 8, TOP - 12); g.lineTo(sx - f * 12, TOP - 44 - (i % 2) * 8); g.lineTo(sx + 8, TOP - 12); g.fill();
      }
    }
    g.strokeStyle = look.accent;
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(torsoLeft + 20, TOP - 20); g.lineTo(torsoRight - 20, TOP - 20); g.stroke();
  } else if (look.style === 'hare') {
    // Sleek streamlined ridge
    g.fillStyle = look.edge;
    g.beginPath();
    g.moveTo(backX, TOP + 20);
    g.quadraticCurveTo((backX + frontX) / 2, TOP - 30, frontX - f * 10, TOP - 6);
    g.lineTo(frontX - f * 10, TOP + 24);
    g.closePath();
    g.fill();
  } else {
    // The Gaunt: jagged rib-spines
    g.fillStyle = look.edge;
    for (const r of spineRooms) {
      for (let i = 0; i < 4; i++) {
        const sx = px(b.side, r.x + 0.25 + i * 0.5);
        g.beginPath(); g.moveTo(sx - 9, TOP - 12); g.lineTo(sx - f * 10, TOP - 35 - (i % 2) * 8); g.lineTo(sx + 9, TOP - 12); g.fill();
      }
    }
  }

  // Unified outer hide hull (bridges the neck between lungs and eye so there is no awkward sky gap)
  const paintHull = (grow: number, colour: string) => {
    g.fillStyle = colour;
    // Neck bridge connecting shoulders (lungs) to skull (eye)
    const nx0 = Math.min(lungs.x + lungs.w * 0.5, eye.x + eye.w * 0.5);
    const nx1 = Math.max(lungs.x + lungs.w * 0.5, eye.x + eye.w * 0.5);
    g.beginPath();
    g.moveTo(nx0, TOP - grow * 0.7);
    g.quadraticCurveTo((nx0 + nx1) / 2, TOP + 8 - grow * 0.5, nx1, eye.y - grow * 0.8);
    g.lineTo(nx1, maw.y + maw.h + grow * 0.7);
    g.lineTo(nx0, maw.y + maw.h + grow * 0.8);
    g.closePath();
    g.fill();

    // Snout & lower jaw extension
    g.beginPath();
    g.roundRect(
      f > 0 ? frontX - 18 : frontX - 24 - grow * 0.4,
      eye.y - grow * 0.5,
      42 + grow * 0.4,
      eye.h + maw.h + grow,
      16,
    );
    g.fill();

    // Every room's padded organic silhouette
    for (const r of b.rooms) {
      const k = getRoomRect(b.side, r);
      g.beginPath();
      g.roundRect(k.x - grow, k.y - grow, k.w + grow * 2, k.h + grow * 2, grow + 14);
      g.fill();
    }
  };

  paintHull(20, look.edge);
  paintHull(15, look.body);

  // Subtle rib-contour shading along the neck & flanks (keeps the hide tactile, never noisy)
  g.strokeStyle = look.shade;
  g.lineWidth = 3;
  const neckMid = (lungs.x + lungs.w * 0.5 + eye.x + eye.w * 0.5) / 2;
  for (let i = -1; i <= 1; i++) {
    g.beginPath();
    g.moveTo(neckMid + i * 16, TOP + 2);
    g.quadraticCurveTo(neckMid + i * 16 - f * 8, TOP + 40, neckMid + i * 16, TOP + 74);
    g.stroke();
  }

  // Horns / ears / crown on the skull
  g.lineCap = 'round';
  if (look.style === 'hare') {
    // Tall swept-back ear-horns
    for (let i = 0; i < 2; i++) {
      g.strokeStyle = look.edge; g.lineWidth = 11 - i * 2;
      g.beginPath();
      g.moveTo(eye.x + eye.w / 2 - f * i * 12, eye.y - 12);
      g.quadraticCurveTo(eye.x + eye.w / 2 - f * (26 + i * 10), eye.y - 54, eye.x + eye.w / 2 - f * (56 + i * 12), eye.y - 60);
      g.stroke();
      g.strokeStyle = look.bone; g.lineWidth = 4;
      g.stroke();
    }
  } else if (look.style === 'sovereign') {
    // Crown-antlers in bone & burnished gold
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = i === 1 ? look.accent : look.bone;
      g.lineWidth = 9 - i * 2;
      g.beginPath();
      g.moveTo(eye.x + eye.w / 2 - f * i * 14, eye.y - 14);
      g.quadraticCurveTo(eye.x + eye.w / 2 + f * (10 - i * 16), eye.y - 58, frontX + f * (24 - i * 28), eye.y - 66 + i * 6);
      g.stroke();
    }
  } else if (look.style === 'caulk') {
    // Short thick battering horns
    g.strokeStyle = look.bone; g.lineWidth = 12;
    g.beginPath();
    g.moveTo(eye.x + eye.w / 2, eye.y - 12);
    g.quadraticCurveTo(frontX + f * 18, eye.y - 34, frontX + f * 26, eye.y - 16);
    g.stroke();
  } else {
    // Curved war-horns
    g.strokeStyle = look.bone;
    for (let i = 0; i < 2; i++) {
      g.lineWidth = 9 - i * 3;
      g.beginPath();
      g.moveTo(eye.x + eye.w / 2 - f * i * 20, eye.y - 14);
      g.quadraticCurveTo(eye.x + eye.w / 2 + f * 6, eye.y - 48, frontX + f * (20 - i * 22), eye.y - 54);
      g.stroke();
    }
  }

  // Brow nostril & fangs along the maw
  g.fillStyle = look.shade;
  g.beginPath();
  g.roundRect(f > 0 ? frontX + 10 : frontX - 24, maw.y + 8, 14, maw.h - 16, 4);
  g.fill();
  g.fillStyle = look.bone;
  for (let i = 0; i < 4; i++) {
    const ty = maw.y + 10 + i * 14;
    const len = look.style === 'hive' && (i === 0 || i === 3) ? 18 : 13;
    g.beginPath();
    g.moveTo(frontX + f * 15, ty);
    g.lineTo(frontX + f * (15 + len), ty + 4.5);
    g.lineTo(frontX + f * 15, ty + 9);
    g.fill();
  }

  // Dark inner cutaway bezel behind rooms so chambers look recessed inside the carcass
  g.fillStyle = '#140c0a';
  for (const r of b.rooms) {
    const k = getRoomRect(b.side, r);
    g.fillRect(k.x - 4, k.y - 4, k.w + 8, k.h + 8);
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
  const look = lookFor(b);
  const f = b.side === 'you' ? 1 : -1;
  const xs = b.side === 'you' ? [1.25, 2.55, 3.7, 4.9] : [2.15, 3.25, 4.55, 5.65];
  const lame = getRoom(b, 'legs').pulse === 0;
  const strideAmp = look.style === 'hare' ? 13 : look.style === 'caulk' ? 5 : 8;
  const strideFreq = look.style === 'hare' ? 2.4 : 1.5;

  g.lineCap = 'round';
  g.lineJoin = 'round';
  xs.forEach((x, i) => {
    const far = i % 2 === 1;
    const swing = pic.still || lame ? 0 : Math.sin(pic.now * strideFreq + i * 1.85) * strideAmp;
    const hip = px(b.side, x);
    const top = py(b.side === 'foe' && x > 4 ? 2 : 3) - 6;
    const kneeX = hip + swing * 0.55 - f * (look.style === 'hare' ? 12 : 6);
    const kneeY = (top + GROUND) / 2 + 4;
    const footX = hip + swing + (far ? f * 4 : 0);
    const footY = GROUND - (far ? 8 : 5);

    g.strokeStyle = far ? look.farLeg : look.leg;
    g.lineWidth = look.style === 'caulk' ? 26 : look.style === 'hare' ? 17 : 22;
    g.beginPath(); g.moveTo(hip, top); g.lineTo(kneeX, kneeY); g.stroke();
    g.lineWidth = look.style === 'caulk' ? 20 : look.style === 'hare' ? 12 : 16;
    g.beginPath(); g.moveTo(kneeX, kneeY); g.lineTo(footX, footY); g.stroke();

    // Cloven hoof / bone foot pad
    g.fillStyle = far ? look.shade : look.bone;
    g.beginPath();
    g.ellipse(footX + f * 3, footY + 2, 9, 4.5, 0, 0, Math.PI * 2);
    g.fill();
  });
}

/** High-contrast anatomical watermark inside each organ room so players never have to read tiny labels mid-fight. */
function drawOrganIcon(g: CanvasRenderingContext2D, b: Beast, r: Room, pic: Picture, cx: number, cy: number, tone: string) {
  const active = r.hp > 0 && (r.pulse > 0 || r.id === 'heart' || r.id === 'eye' || r.id === 'maw');
  const beat = !pic.still && active && r.id === 'heart' ? 1 + 0.08 * Math.pow(Math.max(0, Math.sin(pic.now * 4.2)), 4) : 1;
  const breathScale = !pic.still && r.id === 'lungs' && r.pulse > 0 ? 1 + 0.06 * Math.sin(pic.now * 2.2) : 1;

  g.save();
  g.translate(cx, cy);
  if (beat !== 1) g.scale(beat, beat);
  if (breathScale !== 1) g.scale(breathScale, breathScale);
  g.strokeStyle = tone;
  g.fillStyle = tone;
  g.lineWidth = 2.2;
  g.lineCap = 'round';
  g.lineJoin = 'round';

  switch (r.id) {
    case 'heart': {
      // Anatomical heart + aorta vessels
      g.beginPath();
      g.moveTo(0, 14);
      g.bezierCurveTo(-17, 4, -17, -11, -7, -12);
      g.bezierCurveTo(-2, -12, 0, -8, 0, -6);
      g.bezierCurveTo(0, -8, 2, -12, 7, -12);
      g.bezierCurveTo(17, -11, 17, 4, 0, 14);
      g.stroke();
      g.globalAlpha *= 0.28;
      g.fill();
      g.globalAlpha /= 0.28;
      g.beginPath(); g.moveTo(-4, -11); g.lineTo(-7, -17); g.moveTo(3, -11); g.lineTo(5, -17); g.stroke();
      break;
    }
    case 'lungs': {
      // Trachea + twin lung lobes
      g.beginPath(); g.moveTo(0, -16); g.lineTo(0, -5); g.stroke();
      for (const dir of [-1, 1]) {
        g.beginPath();
        g.moveTo(0, -7);
        g.bezierCurveTo(dir * 13, -13, dir * 18, 2, dir * 13, 13);
        g.bezierCurveTo(dir * 7, 15, dir * 2, 10, dir * 3, 2);
        g.closePath();
        g.stroke();
        g.globalAlpha *= 0.22;
        g.fill();
        g.globalAlpha /= 0.22;
      }
      break;
    }
    case 'scab': {
      // Layered chitin shield plates
      g.beginPath();
      g.moveTo(0, -15);
      g.lineTo(14, -10);
      g.lineTo(12, 4);
      g.lineTo(0, 15);
      g.lineTo(-12, 4);
      g.lineTo(-14, -10);
      g.closePath();
      g.stroke();
      g.globalAlpha *= 0.22;
      g.fill();
      g.globalAlpha /= 0.22;
      g.beginPath(); g.moveTo(-10, -3); g.lineTo(0, 1); g.lineTo(10, -3); g.stroke();
      g.beginPath(); g.moveTo(-8, 4); g.lineTo(0, 8); g.lineTo(8, 4); g.stroke();
      break;
    }
    case 'gut': {
      // Weapon-feeding sac & fang crosshair
      g.beginPath();
      g.ellipse(0, 1, 14, 11, 0, 0, Math.PI * 2);
      g.stroke();
      g.globalAlpha *= 0.2;
      g.fill();
      g.globalAlpha /= 0.2;
      g.beginPath();
      g.moveTo(-18, 1); g.lineTo(-9, 1);
      g.moveTo(9, 1); g.lineTo(18, 1);
      g.moveTo(0, -14); g.lineTo(0, -6);
      g.moveTo(0, 8); g.lineTo(0, 15);
      g.stroke();
      g.beginPath(); g.arc(0, 1, 3.2, 0, Math.PI * 2); g.fill();
      break;
    }
    case 'legs': {
      // Double speed chevrons / articulated stride
      for (const dy of [-5, 5]) {
        g.beginPath();
        g.moveTo(-13, dy + 4);
        g.lineTo(0, dy - 6);
        g.lineTo(13, dy + 4);
        g.stroke();
      }
      break;
    }
    case 'crop': {
      // Healing cross inside a pouch
      g.beginPath(); g.arc(0, 0, 13, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 3.2;
      g.beginPath(); g.moveTo(-7, 0); g.lineTo(7, 0); g.moveTo(0, -7); g.lineTo(0, 7); g.stroke();
      break;
    }
    case 'eye': {
      // Wide almond eye with vertical slit pupil
      g.beginPath();
      g.moveTo(-15, 0);
      g.quadraticCurveTo(0, -13, 15, 0);
      g.quadraticCurveTo(0, 13, -15, 0);
      g.closePath();
      g.stroke();
      if (r.hp > 0) {
        g.beginPath(); g.arc(0, 0, 5.5, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.ellipse(0, 0, 1.8, 5, 0, 0, Math.PI * 2); g.fill();
      } else {
        g.strokeStyle = '#ff5a48';
        g.lineWidth = 2.6;
        g.beginPath(); g.moveTo(-11, -9); g.lineTo(11, 9); g.moveTo(11, -9); g.lineTo(-11, 9); g.stroke();
      }
      break;
    }
    case 'maw': {
      // Hungry toothed gullet
      const hungry = b.crew.some((c) => c.fated);
      if (hungry) g.strokeStyle = '#ff6250';
      g.beginPath();
      g.moveTo(-13, -9); g.lineTo(-6, -2); g.lineTo(0, -9); g.lineTo(6, -2); g.lineTo(13, -9);
      g.moveTo(-13, 9); g.lineTo(-6, 2); g.lineTo(0, 9); g.lineTo(6, 2); g.lineTo(13, 9);
      g.stroke();
      break;
    }
    case 'throat': {
      // Ribbed airway corridor rings
      g.globalAlpha *= 0.55;
      for (const dx of [-12, 0, 12]) {
        g.beginPath(); g.moveTo(dx, -9); g.lineTo(dx, 9); g.stroke();
      }
      break;
    }
  }
  g.restore();
}

function drawRoom(g: CanvasRenderingContext2D, b: Beast, r: Room, pic: Picture, dark: boolean) {
  const k = getRoomRect(b.side, r);
  const hot = pic.hover?.side === b.side && pic.hover.room === r.id;
  const canClick = b.side === 'foe' ? pic.aiming !== null : pic.selected !== null;
  const manned = !dark && isCrewed(b, r.id);
  const ruined = !dark && r.maxHp > 0 && r.hp === 0;
  const damaged = !dark && r.maxHp > 0 && r.hp > 0 && r.hp < r.maxHp;
  const powered = r.pulse > 0 || r.id === 'heart' || r.id === 'eye';

  // Chamber floor fill keyed to immediate functional state
  let bg = '#15100f';
  if (!dark) {
    if (r.maxHp === 0) bg = r.id === 'maw' && b.crew.some((c) => c.fated) ? '#3a1412' : '#241714';
    else if (ruined) bg = '#1b0807';
    else if (damaged) bg = '#481f1a';
    else if (powered) bg = '#4d2922';
    else bg = '#311d1a';
  }
  g.fillStyle = bg;
  g.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);

  // Subtle recessed inner wall shading + header band
  if (!dark) {
    g.fillStyle = 'rgba(0,0,0,0.34)';
    g.fillRect(k.x + 1, k.y + 1, k.w - 2, 17);
    g.fillStyle = 'rgba(255,220,180,0.04)';
    g.fillRect(k.x + 3, k.y + 19, k.w - 6, 1);
  }

  // Low-breath atmosphere cue inside your beast
  if (!dark && b.side === 'you' && b.breath < getRotStarvesAt(b)) {
    const choke = b.breath < BREATH_CHOKE;
    const pulse = pic.still ? 0.16 : 0.12 + 0.08 * Math.sin(pic.now * 5.5);
    g.fillStyle = choke ? `rgba(195,40,34,${pulse})` : 'rgba(90,140,165,0.12)';
    g.fillRect(k.x + 2, k.y + 18, k.w - 4, k.h - 20);
  }

  // Centered organ watermark icon
  if (!dark) {
    const iconTone = ruined
      ? '#d64538'
      : manned
        ? '#f3cd7e'
        : damaged
          ? '#e59a62'
          : powered
            ? '#cbb494'
            : '#7a6658';
    g.save();
    g.globalAlpha = r.maxHp === 0 ? 0.42 : ruined ? 0.72 : manned ? 0.62 : 0.45;
    drawOrganIcon(g, b, r, pic, k.x + k.w / 2, k.y + 43, iconTone);
    g.restore();
  }

  // Crisis overlay 1: Rot (sickly bile spores + lime perimeter alert)
  if (!dark && r.rot > 0) {
    const intensity = 0.22 + (r.rot / 100) * 0.42;
    g.fillStyle = `rgba(138,188,42,${intensity})`;
    const n = 4 + Math.floor(r.rot / 12);
    for (let i = 0; i < n; i++) {
      const wobble = pic.still ? 0 : Math.sin(pic.now * 3.2 + i * 2.1) * 1.5;
      const sx = k.x + 10 + ((i * 37 + r.x * 13) % Math.max(12, k.w - 20));
      const sy = k.y + 22 + ((i * 23 + r.y * 7) % Math.max(12, k.h - 28));
      g.beginPath(); g.arc(sx, sy, 4.5 + (i % 4) * 2.2 + wobble, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = `rgba(182,235,66,${0.45 + (r.rot / 100) * 0.5})`;
    g.lineWidth = 2.5;
    g.strokeRect(k.x + 2.5, k.y + 2.5, k.w - 5, k.h - 5);
  }

  // Crisis overlay 2: Open wound (crimson gash + pooling blood + arterial drips)
  if (!dark && r.wound > 0) {
    const frac = r.wound / 100;
    g.fillStyle = `rgba(185,22,18,${0.18 + frac * 0.25})`;
    g.fillRect(k.x + 3, k.y + k.h - 4 - 12 * frac, k.w - 6, 12 * frac);
    g.strokeStyle = '#ff382b';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(k.x + 8, k.y + 24);
    g.lineTo(k.x + 18, k.y + 32);
    g.lineTo(k.x + 12, k.y + 39);
    g.stroke();
    g.fillStyle = '#ff3b2e';
    const drops = 2 + Math.ceil(r.wound / 25);
    for (let i = 0; i < drops; i++) {
      const drip = pic.still ? 14 : (pic.now * 34 + i * 19) % 36;
      g.fillRect(k.x + 10 + i * ((k.w - 20) / drops), k.y + 22 + drip, 3, 8);
    }
  }

  // Ruined diagonal hazard stripes so dead organs pop instantly
  if (ruined) {
    g.strokeStyle = 'rgba(220,56,42,0.5)';
    g.lineWidth = 2;
    g.strokeRect(k.x + 2, k.y + 2, k.w - 4, k.h - 4);
  }

  // Outer room frame + interactive highlight
  g.lineWidth = hot && canClick ? 3 : canClick ? 1.8 : 1.5;
  g.strokeStyle = hot && canClick
    ? '#ffe6a8'
    : canClick
      ? '#c89b5a'
      : ruined
        ? '#b83226'
        : manned
          ? '#8c6b42'
          : '#160d0b';
  g.strokeRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);

  // Crisp compact header label (never collides with pips on 1-cell rooms)
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.font = r.w === 1 ? '700 10px system-ui, sans-serif' : '700 11px system-ui, sans-serif';
  g.fillStyle = ruined ? '#ff8d7d' : manned ? '#ffe2a0' : '#efe1c6';
  g.fillText(ORGANS[r.id].name.toUpperCase(), k.x + 5, k.y + 10);

  if (dark || r.maxHp === 0) return;

  // Organ HP / pulse pips
  const narrow = r.w === 1;
  const pw = narrow ? 5 : 7;
  const pg = narrow ? 2 : 2.5;
  const totalW = r.maxHp * pw + (r.maxHp - 1) * pg;
  const startX = k.x + k.w - 5 - totalW;
  for (let i = 0; i < r.maxHp; i++) {
    const x = startX + i * (pw + pg);
    g.fillStyle = i >= r.hp ? '#2a0d0b' : i < r.pulse ? '#f2b84b' : '#b7a17d';
    g.fillRect(x, k.y + 5, pw, 9);
    g.strokeStyle = i >= r.hp ? '#6b221c' : '#1a0f0c';
    g.lineWidth = 0.8;
    g.strokeRect(x, k.y + 5, pw, 9);
    if (i === r.hp && r.mend > 0) {
      g.fillStyle = '#8fd07c';
      g.fillRect(x, k.y + 14 - 9 * r.mend, pw, 9 * r.mend);
    }
  }

  // Dedicated mend progress strip right below header when repair is active
  if (r.mend > 0) {
    g.fillStyle = 'rgba(0,0,0,0.65)';
    g.fillRect(k.x + 4, k.y + 18, k.w - 8, 3);
    g.fillStyle = '#8fd07c';
    g.fillRect(k.x + 4, k.y + 18, (k.w - 8) * r.mend, 3);
  }
}

function drawDoors(g: CanvasRenderingContext2D, b: Beast) {
  b.rooms.forEach((a, i) => b.rooms.slice(i + 1).forEach((c) => {
    const d = getDoor(a, c);
    if (!d) return;
    const upright = a.x + a.w === c.x || c.x + c.w === a.x;
    const dx = px(b.side, d.x), dy = py(d.y);
    g.fillStyle = '#1c100d';
    g.fillRect(dx - (upright ? 3.5 : 12), dy - (upright ? 12 : 3.5), upright ? 7 : 24, upright ? 24 : 7);
    g.fillStyle = '#b98b63';
    g.fillRect(dx - (upright ? 1.8 : 9), dy - (upright ? 9 : 1.8), upright ? 3.6 : 18, upright ? 18 : 3.6);
  }));
}

/** Visual badge around a crewman showing their active task without reading the HUD panel. */
function drawCrewAction(g: CanvasRenderingContext2D, c: Crew, x: number, y: number, pic: Picture) {
  const pulse = pic.still ? 0.5 : 0.5 + 0.5 * Math.sin(pic.now * 9 + c.id * 2);
  if (c.task === 'fight') {
    g.strokeStyle = '#ff6a52';
    g.lineWidth = 2;
    const r = 15 + pulse * 3;
    g.beginPath();
    g.moveTo(x - r, y - 5); g.lineTo(x - r + 5, y - 10);
    g.moveTo(x + r, y - 5); g.lineTo(x + r - 5, y - 10);
    g.stroke();
  } else if (c.task === 'burn') {
    g.fillStyle = '#ff9d3b';
    g.beginPath();
    g.moveTo(x + 11, y - 11 - pulse * 3);
    g.lineTo(x + 15, y - 3);
    g.lineTo(x + 8, y - 3);
    g.closePath();
    g.fill();
  } else if (c.task === 'staunch' || c.task === 'mend') {
    g.strokeStyle = c.task === 'mend' ? '#8fd07c' : '#ffe2a0';
    g.lineWidth = 2;
    const sweep = pic.still ? 1.4 : (pic.now * 4 + c.id) % (Math.PI * 2);
    g.beginPath();
    g.arc(x, y, 15.5, sweep, sweep + 1.8);
    g.stroke();
  } else if (c.task === 'heal') {
    const lift = pic.still ? 4 : (pic.now * 14 + c.id * 5) % 10;
    g.strokeStyle = '#8fd07c';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x + 11, y - 6 - lift); g.lineTo(x + 11, y - 12 - lift);
    g.moveTo(x + 8, y - 9 - lift); g.lineTo(x + 14, y - 9 - lift);
    g.stroke();
  } else if (c.task === 'crew') {
    g.fillStyle = '#ffe2a0';
    g.beginPath();
    g.moveTo(x, y - 18); g.lineTo(x + 4, y - 13); g.lineTo(x - 4, y - 13);
    g.closePath();
    g.fill();
  } else if (c.task === 'fated') {
    g.strokeStyle = `rgba(255,68,52,${0.45 + pulse * 0.55})`;
    g.lineWidth = 2.5;
    g.beginPath(); g.arc(x, y, 16, 0, Math.PI * 2); g.stroke();
  }
}

function drawPeople(g: CanvasRenderingContext2D, b: Beast, pic: Picture) {
  for (const c of b.crew) {
    const x = px(b.side, c.x), y = py(c.y);
    if (b.side === 'you' && c.path.length) {
      g.strokeStyle = c.fated ? '#ff4a3d' : 'rgba(255,226,160,0.75)';
      g.lineWidth = 2.2;
      g.setLineDash([5, 4]);
      g.beginPath(); g.moveTo(x, y);
      for (const p of c.path) g.lineTo(px(b.side, p.x), py(p.y));
      g.stroke();
      g.setLineDash([]);
      const end = c.path[c.path.length - 1];
      g.fillStyle = c.fated ? '#ff4a3d' : '#ffe2a0';
      g.beginPath(); g.arc(px(b.side, end.x), py(end.y), 3, 0, Math.PI * 2); g.fill();
    }
    if (b.side === 'you' && pic.selected === c.id) {
      g.strokeStyle = '#ffffff';
      g.lineWidth = 2.5;
      g.beginPath(); g.arc(x, y, 16.5, 0, Math.PI * 2); g.stroke();
    }
    drawCrewAction(g, c, x, y, pic);

    g.fillStyle = '#110a09';
    g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.fill();
    g.fillStyle = TRADES[c.trade].colour;
    g.beginPath(); g.arc(x, y, 9.5, 0, Math.PI * 2); g.fill();

    // Circular health arc
    g.strokeStyle = c.hp > 50 ? '#8fd07c' : c.hp > 25 ? '#f0b347' : '#ff5a48';
    g.lineWidth = 2.6;
    g.beginPath();
    g.arc(x, y, 11.5, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * c.hp) / CREW_HP);
    g.stroke();

    if (b.side === 'you') {
      g.fillStyle = '#180d0b';
      g.font = '800 12px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(c.name[0], x, y + 0.5);
    }
  }

  for (const t of b.ticks) {
    const x = px(b.side, t.x), y = py(t.y);
    const jig = pic.still ? 0 : Math.sin(pic.now * 12 + t.id) * 1.8;
    for (const [colour, w] of [['#f0a4d2', 3.8], ['#0c0909', 1.8]] as const) {
      g.strokeStyle = colour;
      g.lineWidth = w;
      for (const a of [-5, 0, 5]) {
        g.beginPath();
        g.moveTo(x - 12, y + a * 1.3 + jig);
        g.lineTo(x, y + a * 0.4);
        g.lineTo(x + 12, y + a * 1.3 - jig);
        g.stroke();
      }
    }
    g.fillStyle = '#0c0909';
    g.beginPath(); g.ellipse(x, y, 8, 9.5, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#d43f98';
    g.beginPath(); g.ellipse(x, y, 5.2, 6.8 * Math.max(0.18, t.hp / TICK_HP), 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffd6ec';
    g.beginPath(); g.arc(x - 1.5, y - 2.5, 1.5, 0, Math.PI * 2); g.fill();
  }
}

/** Front-facing curved chitin shield crescents in the airspace between beasts (never overlaps organs). */
function drawScab(g: CanvasRenderingContext2D, b: Beast) {
  const max = getMaxScab(b);
  if (max <= 0) return;
  const f = b.side === 'you' ? 1 : -1;
  const cx = b.side === 'you' ? px('you', 6.45) : px('foe', 1.55);
  const cy = py(1.32);
  const baseRx = 128;
  const baseRy = 124;
  const span = 0.37 * Math.PI;
  const centerAngle = f > 0 ? 0 : Math.PI;
  const regrow = Math.max(0.01, getScabRegrow(b));

  g.lineCap = 'round';
  for (let i = 0; i < max; i++) {
    const whole = i < b.scab;
    const growing = i === b.scab;
    const rx = baseRx + i * 11;
    const ry = baseRy + i * 6;

    // Ghost track so you always know how many layers are powered
    g.strokeStyle = 'rgba(218,176,124,0.16)';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, centerAngle - span, centerAngle + span);
    g.stroke();

    if (whole) {
      g.strokeStyle = 'rgba(232,190,136,0.88)';
      g.lineWidth = 5;
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, 0, centerAngle - span, centerAngle + span);
      g.stroke();
      g.strokeStyle = 'rgba(255,240,210,0.6)';
      g.lineWidth = 1.6;
      g.beginPath();
      g.ellipse(cx, cy, rx + 1.5 * f, ry, 0, centerAngle - span * 0.85, centerAngle + span * 0.85);
      g.stroke();
    } else if (growing && b.scabGrow > 0) {
      const part = span * Math.min(1, b.scabGrow / regrow);
      g.strokeStyle = 'rgba(232,190,136,0.52)';
      g.lineWidth = 3.5;
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, 0, centerAngle - part, centerAngle + part);
      g.stroke();
    }
  }
}

function drawTargets(g: CanvasRenderingContext2D, s: Fight, pic: Picture) {
  const marks = new Map<OrganId, number[]>();
  s.you.weapons.forEach((w, i) => { if (w.target) marks.set(w.target, [...(marks.get(w.target) ?? []), i]); });

  for (const [id, slots] of marks) {
    const k = getRoomRect('foe', getRoom(s.foe, id));
    const anyReady = slots.some((slot) => s.you.weapons[slot].fed && isCharged(s.you.weapons[slot]));
    const anyFed = slots.some((slot) => s.you.weapons[slot].fed);
    const pulse = pic.still ? 1 : 0.72 + 0.28 * Math.sin(pic.now * 6);

    // Corner reticle brackets on targeted foe room
    g.strokeStyle = anyReady ? `rgba(255,226,144,${pulse})` : anyFed ? 'rgba(232,175,92,0.8)' : 'rgba(145,130,115,0.55)';
    g.lineWidth = 2.4;
    const arm = 10;
    const x0 = k.x + 3, y0 = k.y + 3, x1 = k.x + k.w - 3, y1 = k.y + k.h - 3;
    g.beginPath();
    g.moveTo(x0, y0 + arm); g.lineTo(x0, y0); g.lineTo(x0 + arm, y0);
    g.moveTo(x1 - arm, y0); g.lineTo(x1, y0); g.lineTo(x1, y0 + arm);
    g.moveTo(x0, y1 - arm); g.lineTo(x0, y1); g.lineTo(x0 + arm, y1);
    g.moveTo(x1 - arm, y1); g.lineTo(x1, y1); g.lineTo(x1, y1 - arm);
    g.stroke();

    slots.forEach((slot, i) => {
      const w = s.you.weapons[slot];
      const ready = w.fed && isCharged(w);
      const bx = k.x + k.w - 13 - i * 20;
      const by = k.y + k.h - 12;
      g.fillStyle = '#140b0a';
      g.beginPath(); g.arc(bx, by, 10.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = ready ? '#ffe8a3' : w.fed ? '#d8a657' : '#7b6f60';
      g.beginPath(); g.arc(bx, by, 8.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#180d0b';
      g.font = '800 11px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('QWE'[slot], bx, by + 0.5);
    });
  }
}

function drawShots(g: CanvasRenderingContext2D, s: Fight) {
  for (const k of s.shots) {
    const from = s[k.from];
    const at = k.from === 'you' ? s.foe : s.you;
    const a = middle(k.from, getRoom(from, 'maw'));
    const z = middle(at.side, getRoom(at, k.target));
    const place = (t: number) => ({
      x: a.x + (z.x - a.x) * t,
      y: a.y + (z.y - a.y) * t - Math.sin(Math.PI * t) * 74,
    });
    const p = place(k.t);
    const q = place(Math.max(0, k.t - 0.08));
    const def = WEAPONS[k.weapon];
    const ang = Math.atan2(p.y - q.y, p.x - q.x);

    if (def.ticks) {
      // Throbbing magenta-black tick pod + trailing spores
      g.strokeStyle = 'rgba(209,65,150,0.45)';
      g.lineWidth = 4;
      g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(p.x, p.y); g.stroke();
      g.fillStyle = '#1a0a14';
      g.beginPath(); g.arc(p.x, p.y, 7.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#d9459d';
      g.beginPath(); g.arc(p.x, p.y, 5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffd1eb';
      g.beginPath(); g.arc(p.x - 1.5, p.y - 1.5, 1.8, 0, Math.PI * 2); g.fill();
    } else if (def.rot) {
      // Bubbling toxic bile glob
      g.strokeStyle = 'rgba(169,201,67,0.45)';
      g.lineWidth = 6;
      g.lineCap = 'round';
      g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(p.x, p.y); g.stroke();
      g.fillStyle = '#b4dc48';
      g.beginPath(); g.arc(p.x, p.y, 6.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#eef8b2';
      g.beginPath(); g.arc(p.x - 2, p.y - 2, 2.2, 0, Math.PI * 2); g.fill();
    } else if (def.pierce) {
      // Piercing marrow lance
      g.save();
      g.translate(p.x, p.y);
      g.rotate(ang);
      g.fillStyle = 'rgba(255,96,76,0.45)';
      g.fillRect(-26, -3, 24, 6);
      g.fillStyle = '#f8eed8';
      g.beginPath();
      g.moveTo(11, 0); g.lineTo(-10, -4.5); g.lineTo(-6, 0); g.lineTo(-10, 4.5);
      g.closePath();
      g.fill();
      g.restore();
    } else {
      // Bone shards / heavy mortar lump
      const heavy = def.damage > 1;
      g.strokeStyle = 'rgba(243,231,205,0.45)';
      g.lineWidth = heavy ? 7 : 3.5;
      g.lineCap = 'round';
      g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(p.x, p.y); g.stroke();
      g.save();
      g.translate(p.x, p.y);
      g.rotate(ang);
      g.fillStyle = '#f5ead2';
      g.beginPath();
      g.moveTo(heavy ? 9 : 7, 0);
      g.lineTo(heavy ? -6 : -5, heavy ? -5 : -2.6);
      g.lineTo(heavy ? -6 : -5, heavy ? 5 : 2.6);
      g.closePath();
      g.fill();
      g.restore();
    }
  }
}

export function drawFight(g: CanvasRenderingContext2D, s: Fight, pic: Picture) {
  g.drawImage(pic.backdrop, 0, 0, FIELD_W, FIELD_H);

  // Subtle drifting ash embers in the sky (frozen when still)
  g.fillStyle = 'rgba(240,192,132,0.28)';
  for (let i = 0; i < 16; i++) {
    const t = pic.still ? 0 : pic.now * (10 + (i % 4) * 4);
    const ex = ((i * 97 + t) % (FIELD_W + 40)) - 20;
    const ey = 26 + ((i * 53) % 280) + (pic.still ? 0 : Math.sin(pic.now + i) * 5);
    g.fillRect(ex, ey, 2, 2);
  }

  const blind = isBlind(s.you);
  for (const b of [s.you, s.foe]) {
    g.save();
    const struck = s.fx.reduce(
      (m, f) => (f.side === b.side && (f.kind === 'hit' || f.kind === 'heavy') ? Math.max(m, (0.24 - f.t) * (f.kind === 'heavy' ? 32 : 16)) : m),
      0,
    );
    if (!pic.still && struck > 0) g.translate((b.side === 'you' ? -1 : 1) * struck, 0);

    drawLegs(g, b, pic);
    g.drawImage(pic.bodies[b.side], 0, 0, FIELD_W, FIELD_H);

    const dark = b.side === 'foe' && blind;
    for (const r of b.rooms) drawRoom(g, b, r, pic, dark);
    drawDoors(g, b);
    if (!dark) drawPeople(g, b, pic);

    if (b.frenzy > 0) {
      g.globalAlpha = 0.14 + 0.12 * (b.frenzy / Math.max(1, getFeedFrenzy(b)));
      g.fillStyle = '#ff2a1a';
      for (const r of b.rooms) {
        const k = getRoomRect(b.side, r);
        g.fillRect(k.x, k.y, k.w, k.h);
      }
      g.globalAlpha = 1;
    }

    drawScab(g, b);
    g.restore();
  }

  drawTargets(g, s, pic);
  drawShots(g, s);

  // Impact rings + crisp floating combat text
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const f of s.fx) {
    const m = middle(f.side, getRoom(s[f.side], f.room));
    const alpha = Math.min(1, (1.4 - f.t) * 2);
    if (!pic.still && f.t < 0.45 && (f.kind === 'hit' || f.kind === 'heavy' || f.kind === 'scab' || f.kind === 'ticks')) {
      g.save();
      g.globalAlpha = (1 - f.t / 0.45) * 0.75;
      g.strokeStyle = f.kind === 'scab' ? '#e6bd8a' : f.kind === 'ticks' ? '#ff8fd0' : '#ff6b57';
      g.lineWidth = f.kind === 'heavy' ? 3.5 : 2;
      g.beginPath();
      g.arc(m.x, m.y, 10 + f.t * (f.kind === 'heavy' ? 88 : 58), 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
    if (!f.text) continue;
    g.globalAlpha = alpha;
    g.font = `800 ${f.kind === 'heavy' || f.kind === 'feed' ? 28 : f.kind === 'hit' ? 23 : 16}px system-ui, sans-serif`;
    const y = m.y - (pic.still ? 10 : 6 + f.t * 26);
    g.lineWidth = 4;
    g.strokeStyle = '#120b0a';
    g.strokeText(f.text, m.x, y);
    g.fillStyle = f.kind === 'miss'
      ? '#c9d7dc'
      : f.kind === 'scab'
        ? '#e6bd8a'
        : f.kind === 'feed'
          ? '#8fd07c'
          : f.kind === 'ticks'
            ? '#ff8fd0'
            : '#ff6b57';
    g.fillText(f.text, m.x, y);
    g.globalAlpha = 1;
  }
}
