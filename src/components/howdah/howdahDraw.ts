/**
 * Howdah: 640x213 native pixel framebuffer (2x integer nearest-neighbor to 1280x426)
 * with Bayer 4x4 mineral dithering, automatic soot-ink/rim outlining, 3-layer parallax ash plain,
 * hinged jaws, bone-septa cutaway chambers, animated pixel organs/pilgrims, and crisp tactical overlays.
 * Pure renderer: reads Fight state and never mutates it.
 */
import { BREATH_CHOKE, CREW_HP, ORGANS, ROT_SPREAD_AT, TICK_HP, TRADES, WEAPONS } from '../../utils/howdah/howdahDefs';
import type { OrganId, Side, WeaponId } from '../../utils/howdah/howdahDefs';
import {
  getDoor, getFeedFrenzy, getHitChance, getMaxScab, getRoom, getRotStarvesAt, getScabRegrow, isBlind, isCharged, isCrewed,
} from '../../utils/howdah/howdahEngine';
import type { Beast, Crew, Fight, Room } from '../../utils/howdah/howdahEngine';
import {
  MINERAL, PALETTES, PX_CELL, PX_H, PX_SCALE, PX_W, fbm2D, hash2, inkAndRimCanvas, makePixelCanvas, quantizeCanvas,
} from './howdahPixel';
import type { PaletteKey } from './howdahPixel';
import { getCrewSprite, getOrganSprite, getShotSprite, getTickSprite, getUiIcon, shotKindFor } from './howdahSprites';
import type { OrganState } from './howdahSprites';

export const FIELD_W = PX_W * PX_SCALE; // 1280
export const FIELD_H = PX_H * PX_SCALE; // 426
export const CELL = PX_CELL * PX_SCALE; // 70

const PX_TOP = 52;
const PX_GROUND = 197;
const PX_LEFT: Record<Side, number> = { you: 22, foe: PX_W - 22 - 6 * PX_CELL };

const TOP = PX_TOP * PX_SCALE;
const LEFT: Record<Side, number> = { you: PX_LEFT.you * PX_SCALE, foe: PX_LEFT.foe * PX_SCALE };

export const getRoomRect = (side: Side, r: { x: number; y: number; w: number; h: number }) => ({
  x: LEFT[side] + r.x * CELL, y: TOP + r.y * CELL, w: r.w * CELL, h: r.h * CELL,
});

const pxRect = (side: Side, r: { x: number; y: number; w: number; h: number }) => ({
  x: PX_LEFT[side] + r.x * PX_CELL, y: PX_TOP + r.y * PX_CELL, w: r.w * PX_CELL, h: r.h * PX_CELL,
});
const rx = (side: Side, x: number) => PX_LEFT[side] + x * PX_CELL;
const ry = (y: number) => PX_TOP + y * PX_CELL;
const pxMid = (side: Side, r: Room) => ({ x: rx(side, r.x + r.w / 2), y: ry(r.y + r.h / 2) });
const hiMid = (side: Side, r: Room) => ({ x: LEFT[side] + (r.x + r.w / 2) * CELL, y: TOP + (r.y + r.h / 2) * CELL });

interface BeastLook {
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
  style: 'tallow' | 'gaunt' | 'hare' | 'caulk' | 'hive' | 'sump' | 'sovereign';
}

const LOOKS: Record<string, BeastLook> = {
  'Mother Tallow': {
    palette: 'tallow', body: MINERAL.umberMid, mid: '#382117', shade: MINERAL.umberDeep, edge: MINERAL.umberLight,
    rim: MINERAL.tallowRim, leg: '#331d14', farLeg: '#1d110c', bone: MINERAL.boneLight, boneShade: MINERAL.boneDark,
    fleshRim: MINERAL.bloodDark, accent: MINERAL.goldBright, eyeGlow: MINERAL.goldSpec, style: 'tallow',
  },
  'The Gaunt': {
    palette: 'gaunt', body: MINERAL.slateDark, mid: '#21292e', shade: MINERAL.slateVoid, edge: MINERAL.slateMid,
    rim: MINERAL.boneMid, leg: '#20272c', farLeg: '#13171a', bone: MINERAL.boneLight, boneShade: MINERAL.boneDark,
    fleshRim: '#4a292b', accent: MINERAL.slateLight, eyeGlow: MINERAL.bloodBright, style: 'gaunt',
  },
  'The Hare': {
    palette: 'hare', body: MINERAL.hareMid, mid: '#453d33', shade: MINERAL.hareDark, edge: MINERAL.hareLight,
    rim: MINERAL.boneLight, leg: '#383129', farLeg: '#211d18', bone: MINERAL.boneSpec, boneShade: MINERAL.boneMid,
    fleshRim: '#5c2e24', accent: MINERAL.goldBright, eyeGlow: MINERAL.goldSpec, style: 'hare',
  },
  'The Caulk': {
    palette: 'caulk', body: MINERAL.caulkMid, mid: '#3d2a1e', shade: MINERAL.caulkDark, edge: MINERAL.caulkLight,
    rim: MINERAL.tallowRim, leg: '#332218', farLeg: '#1c120d', bone: MINERAL.boneMid, boneShade: MINERAL.boneDark,
    fleshRim: '#57281e', accent: MINERAL.brassMid, eyeGlow: MINERAL.goldBright, style: 'caulk',
  },
  'The Hive-Sow': {
    palette: 'hive', body: MINERAL.hiveMid, mid: '#3d1e31', shade: MINERAL.hiveDark, edge: MINERAL.hiveLight,
    rim: MINERAL.tickBright, leg: '#361a2b', farLeg: '#1c0e17', bone: MINERAL.boneLight, boneShade: MINERAL.boneDark,
    fleshRim: MINERAL.tickDark, accent: MINERAL.tickMid, eyeGlow: MINERAL.tickBright, style: 'hive',
  },
  'The Sump': {
    palette: 'sump', body: MINERAL.sumpMid, mid: '#2b381f', shade: MINERAL.sumpDark, edge: MINERAL.sumpLight,
    rim: MINERAL.rotMid, leg: '#26301b', farLeg: '#141a0f', bone: MINERAL.boneMid, boneShade: MINERAL.boneDark,
    fleshRim: MINERAL.rotDark, accent: MINERAL.rotMid, eyeGlow: MINERAL.rotBright, style: 'sump',
  },
  'The Pale Sovereign': {
    palette: 'sovereign', body: MINERAL.sovMid, mid: '#4d463e', shade: MINERAL.sovDark, edge: MINERAL.sovLight,
    rim: MINERAL.goldSpec, leg: '#474139', farLeg: '#26231e', bone: MINERAL.boneSpec, boneShade: MINERAL.boneMid,
    fleshRim: MINERAL.bloodDark, accent: MINERAL.goldBright, eyeGlow: MINERAL.goldSpec, style: 'sovereign',
  },
};

const lookFor = (b: Beast): BeastLook =>
  LOOKS[b.name] ?? (b.side === 'you' ? LOOKS['Mother Tallow'] : LOOKS['The Gaunt']);

const weaponTone = (id: WeaponId): { fill: string; glow: string; dark: string; tag: string } => {
  const def = WEAPONS[id];
  if (def.ticks) return { fill: MINERAL.tickMid, glow: MINERAL.tickBright, dark: MINERAL.tickDeep, tag: 'TICKS' };
  if (def.rot) return { fill: MINERAL.rotMid, glow: MINERAL.rotBright, dark: MINERAL.rotDeep, tag: 'ROT' };
  if (def.pierce) return { fill: MINERAL.bloodBright, glow: MINERAL.bloodFlare, dark: MINERAL.bloodDeep, tag: 'PIERCE' };
  return { fill: MINERAL.boneLight, glow: MINERAL.boneSpec, dark: MINERAL.umberDeep, tag: 'BONE' };
};

const ORGAN_BG: Record<OrganId, { pow: string; dim: string; glow: string }> = {
  heart:  { pow: '#4a1416', dim: '#210c0c', glow: '#a82924' },
  lungs:  { pow: '#19313b', dim: '#111c21', glow: '#3e788f' },
  scab:   { pow: '#3b2c1d', dim: '#1c150f', glow: '#8f6d3f' },
  gut:    { pow: '#422712', dim: '#1f130a', glow: '#ad6821' },
  legs:   { pow: '#362319', dim: '#1b120d', glow: '#855537' },
  crop:   { pow: '#1a331e', dim: '#101c12', glow: '#44854a' },
  eye:    { pow: '#362818', dim: '#1a140d', glow: '#a37b36' },
  maw:    { pow: '#2b1212', dim: '#170b0b', glow: '#752421' },
  throat: { pow: '#241815', dim: '#150e0c', glow: '#4f372d' },
};

// --- Offscreen Layer Attachments (WeakMap avoids API churn in HowdahScreen.tsx) -------------
interface BackdropLayers {
  mid: HTMLCanvasElement;
  ground: HTMLCanvasElement;
}
interface BeastRig {
  jaw: HTMLCanvasElement;
  jawPivot: { x: number; y: number };
  cutawayRim: HTMLCanvasElement;
  rearX: number;
  browX: number;
  bellyY: number;
}

const BACKDROP_EXTRAS = new WeakMap<HTMLCanvasElement, BackdropLayers>();
const BODY_EXTRAS = new WeakMap<HTMLCanvasElement, BeastRig>();

let sceneBuffer: { cv: HTMLCanvasElement; g: CanvasRenderingContext2D } | null = null;
const getSceneBuffer = () => {
  if (!sceneBuffer) sceneBuffer = makePixelCanvas(PX_W, PX_H);
  return sceneBuffer;
};

let scabChipCache: { intact: HTMLCanvasElement; crack: HTMLCanvasElement } | null = null;
function getScabTile() {
  if (scabChipCache) return scabChipCache;
  const make = (cracked: boolean) => {
    const { cv, g } = makePixelCanvas(12, 16);
    g.fillStyle = MINERAL.boneLight;
    g.beginPath();
    g.moveTo(4, 1); g.lineTo(9, 2); g.lineTo(10, 8); g.lineTo(9, 14); g.lineTo(4, 15); g.lineTo(2, 8);
    g.closePath();
    g.fill();
    g.fillStyle = MINERAL.boneMid;
    g.fillRect(3, 8, 6, 6);
    g.fillStyle = MINERAL.boneSpec;
    g.fillRect(5, 2, 2, 5);
    if (cracked) {
      g.fillStyle = MINERAL.ink;
      g.fillRect(4, 6, 4, 1);
      g.fillRect(6, 7, 2, 2);
    }
    quantizeCanvas(cv, PALETTES.bone, { dither: 18, alphaCutoff: 100 });
    inkAndRimCanvas(cv, { rimDir: 1, rimHex: MINERAL.boneSpec });
    return cv;
  };
  scabChipCache = { intact: make(false), crack: make(true) };
  return scabChipCache;
}

/** Visual-only parallax scroll tracker (never mutates Fight). */
const scrollState = { lastNow: -1, dist: 0 };

function beastBounds(b: Beast) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const r of b.rooms) {
    const k = pxRect(b.side, r);
    if (k.x < minX) minX = k.x;
    if (k.x + k.w > maxX) maxX = k.x + k.w;
    if (k.y < minY) minY = k.y;
    if (k.y + k.h > maxY) maxY = k.y + k.h;
  }
  return { minX, maxX, minY, maxY };
}

/** Bakes the 640x213 Bayer-dithered sky + eclipse plus seamless scrolling mid-ribs & ash plain. */
export function paintBackdrop(_scale: number): HTMLCanvasElement {
  const { cv, g } = makePixelCanvas(PX_W, PX_H);

  // 1. Furnace-dusk gradient sky
  const sky = g.createLinearGradient(0, 0, 0, PX_GROUND);
  sky.addColorStop(0, MINERAL.void);
  sky.addColorStop(0.28, MINERAL.duskDeep);
  sky.addColorStop(0.62, MINERAL.duskMid);
  sky.addColorStop(0.86, MINERAL.emberMid);
  sky.addColorStop(1, MINERAL.horizonGold);
  g.fillStyle = sky;
  g.fillRect(0, 0, PX_W, PX_H);

  // Horizon atmospheric glow behind the rift (x = 355)
  const bloom = g.createRadialGradient(355, 118, 12, 355, 126, 220);
  bloom.addColorStop(0, 'rgba(235,177,102,0.44)');
  bloom.addColorStop(0.48, 'rgba(138,62,34,0.18)');
  bloom.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = bloom;
  g.fillRect(0, 0, PX_W, PX_GROUND);

  // Noise-banded storm clouds
  for (let y = 14; y < 105; y += 2) {
    for (let x = 0; x < PX_W; x += 4) {
      const n = fbm2D(x * 0.014, y * 0.055, 31, 3);
      if (n > 0.62) {
        g.fillStyle = `rgba(18,10,12,${Math.min(0.45, (n - 0.6) * 1.4)})`;
        g.fillRect(x, y, 4, 2);
      }
    }
  }

  // Ringed ash-eclipse centered in the combat rift (355, 56)
  const mx = 355, my = 56;
  const halo = g.createRadialGradient(mx, my, 8, mx, my, 42);
  halo.addColorStop(0, 'rgba(250,242,220,0.42)');
  halo.addColorStop(0.55, 'rgba(235,177,102,0.18)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = halo;
  g.fillRect(mx - 44, my - 44, 88, 88);

  // Quantize sky + clouds + glow cleanly into PALETTES.sky
  quantizeCanvas(cv, PALETTES.sky, { dither: 30, alphaCutoff: 0 });

  // Crisp pixel astrolabe rings & eclipse crescent stamped post-quantize
  g.strokeStyle = MINERAL.emberBright;
  g.lineWidth = 1;
  g.beginPath(); g.arc(mx, my, 29, 0, Math.PI * 2); g.stroke();
  g.setLineDash([2, 3]);
  g.strokeStyle = MINERAL.horizonGold;
  g.beginPath(); g.arc(mx, my, 21, 0, Math.PI * 2); g.stroke();
  g.setLineDash([]);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    g.fillStyle = MINERAL.horizonGold;
    g.fillRect(Math.round(mx + Math.cos(a) * 31), Math.round(my + Math.sin(a) * 31), 2, 2);
  }
  g.fillStyle = MINERAL.boneSpec;
  g.beginPath(); g.arc(mx, my, 11, 0, Math.PI * 2); g.fill();
  g.fillStyle = MINERAL.duskDeep;
  g.beginPath(); g.arc(mx + 3, my - 1, 9.5, 0, Math.PI * 2); g.fill();

  // 2. Seamless Mid-Parallax Layer: jagged cinder ridges + colossal buried leviathan ribcage
  const mid = makePixelCanvas(PX_W, PX_H);
  const mg = mid.g;
  mg.fillStyle = '#2d1714';
  mg.beginPath(); mg.moveTo(0, PX_GROUND);
  for (let x = 0; x <= PX_W; x += 4) {
    const a = (x / PX_W) * Math.PI * 2;
    const h = 148 - 17 * Math.sin(a * 2 + 0.5) - 7 * Math.sin(a * 5 + 1.2) - 4 * Math.sin(a * 11);
    mg.lineTo(x, h);
  }
  mg.lineTo(PX_W, PX_GROUND);
  mg.closePath();
  mg.fill();

  // Buried giant ribs along the horizon (seamless periodic placement)
  mg.lineCap = 'round';
  const ribs: Array<[number, number, number, number]> = [
    [32, 46, 10, 3], [50, 38, 13, 2.5], [164, 34, -8, 2.5], [182, 42, -5, 3],
    [326, 56, -12, 3.5], [342, 66, -6, 3.8], [357, 60, -1, 3.5], [372, 50, 7, 3], [386, 38, 12, 2.5],
    [520, 44, -9, 3], [538, 36, -6, 2.5], [608, 48, -10, 3],
  ];
  for (const [rx0, rh, lean, rw] of ribs) {
    mg.strokeStyle = MINERAL.ink; mg.lineWidth = rw + 2;
    mg.beginPath(); mg.moveTo(rx0, PX_GROUND - 4);
    mg.quadraticCurveTo(rx0 + lean * 1.35, PX_GROUND - 4 - rh * 0.62, rx0 + lean, PX_GROUND - 4 - rh);
    mg.stroke();
    mg.strokeStyle = MINERAL.umberDeep; mg.lineWidth = rw; mg.stroke();
    mg.strokeStyle = MINERAL.emberMid; mg.lineWidth = 1;
    mg.beginPath(); mg.moveTo(rx0 + 1, PX_GROUND - 6);
    mg.quadraticCurveTo(rx0 + lean * 1.35 + 1, PX_GROUND - 6 - rh * 0.62, rx0 + lean + 1, PX_GROUND - 6 - rh);
    mg.stroke();
  }

  // Nearer ash dunes
  mg.fillStyle = MINERAL.umberDeep;
  mg.beginPath(); mg.moveTo(0, PX_GROUND);
  for (let x = 0; x <= PX_W; x += 4) {
    const a = (x / PX_W) * Math.PI * 2;
    const h = 175 - 9 * Math.sin(a * 3 + 2.1) - 4 * Math.sin(a * 7 + 0.4);
    mg.lineTo(x, h);
  }
  mg.lineTo(PX_W, PX_GROUND);
  mg.closePath();
  mg.fill();
  quantizeCanvas(mid.cv, PALETTES.sky, { dither: 18, alphaCutoff: 120 });

  // 3. Seamless Foreground Ash Plain (scrolls cleanly at ground speed)
  const gnd = makePixelCanvas(PX_W, PX_H - PX_GROUND + 6);
  const gg = gnd.g;
  const gh = gnd.cv.height;
  const gGrad = gg.createLinearGradient(0, 6, 0, gh);
  gGrad.addColorStop(0, MINERAL.umberMid);
  gGrad.addColorStop(0.28, MINERAL.umberDeep);
  gGrad.addColorStop(1, MINERAL.void);
  gg.fillStyle = gGrad;
  gg.fillRect(0, 6, PX_W, gh - 6);
  // Subtle uneven cinder crust along y = 5..6
  for (let x = 0; x < PX_W; x += 2) {
    const bump = hash2(x, 7, 13) > 0.72 ? 4 : 5;
    gg.fillStyle = MINERAL.emberDark;
    gg.fillRect(x, bump, 2, 2);
  }
  // Scattered ash ridges & buried bone splinters
  for (let i = 0; i < 48; i++) {
    const gx = Math.floor(hash2(i, 1, 71) * PX_W);
    const gy = 8 + Math.floor(hash2(i, 2, 71) * (gh - 10));
    const gw = 4 + Math.floor(hash2(i, 3, 71) * 14);
    gg.fillStyle = i % 5 === 0 ? MINERAL.boneDark : i % 2 === 0 ? MINERAL.emberDark : MINERAL.ink;
    gg.fillRect(gx, gy, gw, 1);
  }
  quantizeCanvas(gnd.cv, PALETTES.sky, { dither: 16, alphaCutoff: 100 });

  BACKDROP_EXTRAS.set(cv, { mid: mid.cv, ground: gnd.cv });
  return cv;
}

/**
 * Bakes a complete sculpted pixel-dithered beast body at 640x213, plus attaches its
 * separate hinged jaw canvas and foreground bone-septa cutaway rim via WeakMap.
 */
export function paintBody(b: Beast, _scale: number): HTMLCanvasElement {
  const { cv, g } = makePixelCanvas(PX_W, PX_H);
  const look = lookFor(b);
  const f = b.side === 'you' ? 1 : -1;
  const bounds = beastBounds(b);
  const eye = pxRect(b.side, getRoom(b, 'eye'));
  const maw = pxRect(b.side, getRoom(b, 'maw'));
  const hasCrop = b.rooms.some((r) => r.id === 'crop');
  const grafts = new Set(b.def.grafts ?? []);
  const seed = b.name.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 17);

  const rearX = f > 0 ? bounds.minX : bounds.maxX;
  const browX = f > 0 ? eye.x + eye.w : eye.x;
  const snoutX = browX + f * 13;
  const shoulderX = rearX + (browX - rearX) * 0.56;
  const neckX = browX - f * 30;
  const bellyY = bounds.maxY + 8;
  const backY = PX_TOP - 9;

  // 1. Tail behind the rump
  g.lineCap = 'round';
  if (look.style === 'hare') {
    g.fillStyle = look.body;
    g.beginPath(); g.arc(rearX - f * 9, ry(1.3), 10, 0, Math.PI * 2); g.fill();
    g.fillStyle = look.bone;
    g.beginPath(); g.arc(rearX - f * 11, ry(1.26), 6, 0, Math.PI * 2); g.fill();
  } else {
    const tReach = b.side === 'you' ? 30 : 16;
    g.strokeStyle = look.edge; g.lineWidth = 8;
    g.beginPath();
    g.moveTo(rearX + f * 3, ry(1.32));
    g.bezierCurveTo(rearX - f * (tReach * 0.55), ry(1.06), rearX - f * (tReach * 0.96), ry(1.85), rearX - f * tReach, ry(2.58));
    g.stroke();
    g.strokeStyle = look.body; g.lineWidth = 5; g.stroke();
    g.fillStyle = look.bone;
    g.beginPath(); g.ellipse(rearX - f * tReach, ry(2.6), 5, 3, f * 0.4, 0, Math.PI * 2); g.fill();
  }

  // 2. Monumental Species Dorsal Structures (free of the room grid)
  const sp0 = Math.min(rearX + f * 24, browX - f * 34);
  const sp1 = Math.max(rearX + f * 24, browX - f * 34);
  const spMid = (sp0 + sp1) / 2;

  if (look.style === 'tallow') {
    // Gothic bone-and-timber Howdah shrine with candle-lit amber lancets & tattered crimson banner
    const hx0 = rx('you', 2.0), hx1 = rx('you', 5.55), hy = PX_TOP - 8;
    // Streaming torn scarlet war-standard
    g.fillStyle = MINERAL.bloodMid;
    g.beginPath();
    g.moveTo(hx0 + 3, hy - 18); g.quadraticCurveTo(hx0 - 15, hy - 25, hx0 - 33, hy - 13);
    g.lineTo(hx0 - 22, hy - 10); g.lineTo(hx0 - 29, hy - 5); g.quadraticCurveTo(hx0 - 11, hy - 12, hx0 + 3, hy - 7);
    g.closePath(); g.fill();
    g.fillStyle = MINERAL.bloodDark;
    g.fillRect(hx0 - 16, hy - 14, 14, 4);

    // Timber sanctuary box with 4 lit amber arched windows
    g.fillStyle = MINERAL.umberDeep;
    g.fillRect(hx0 + 5, hy - 20, hx1 - hx0 - 10, 22);
    for (let wi = 0; wi < 4; wi++) {
      const wx = hx0 + 16 + wi * 28;
      g.fillStyle = MINERAL.brassDark;
      g.fillRect(wx - 5, hy - 16, 10, 11);
      g.fillStyle = MINERAL.goldBright;
      g.fillRect(wx - 3, hy - 14, 6, 8);
      g.fillStyle = MINERAL.goldSpec;
      g.fillRect(wx - 1, hy - 13, 2, 5);
    }
    // Timber pillars
    g.fillStyle = MINERAL.umberLight;
    for (const post of [hx0 + 5, hx0 + 42, hx1 - 42, hx1 - 5]) g.fillRect(post - 2, hy - 22, 4, 24);
    // Pitched reliquary canopy + brass spire
    g.fillStyle = MINERAL.umberMid;
    g.beginPath();
    g.moveTo(hx0 - 8, hy - 16);
    g.quadraticCurveTo((hx0 + hx1) / 2, hy - 39, hx1 + 8, hy - 16);
    g.lineTo(hx1 + 1, hy - 12);
    g.quadraticCurveTo((hx0 + hx1) / 2, hy - 28, hx0 - 1, hy - 12);
    g.closePath(); g.fill();
    g.strokeStyle = MINERAL.goldBright; g.lineWidth = 1.5; g.stroke();
    const midH = (hx0 + hx1) / 2;
    g.fillStyle = MINERAL.goldBright;
    g.beginPath(); g.moveTo(midH - 3, hy - 27); g.lineTo(midH, hy - 37); g.lineTo(midH + 3, hy - 27); g.closePath(); g.fill();
    // Hanging brass censer at the prow
    g.fillStyle = MINERAL.brassMid; g.fillRect(hx1 + 3, hy - 14, 1, 10);
    g.fillStyle = MINERAL.goldSpec; g.fillRect(hx1 + 2, hy - 4, 3, 3);
  } else if (look.style === 'caulk') {
    for (let i = 0; i < 4; i++) {
      const cx = sp0 + 12 + i * 32;
      g.fillStyle = look.edge;
      g.beginPath(); g.roundRect(cx - 16, backY - 12, 34, 18, 6); g.fill();
      g.fillStyle = look.bone; g.fillRect(cx - 8, backY - 8, 18, 3);
    }
  } else if (look.style === 'hive') {
    for (let i = 0; i < 6; i++) {
      const cx = sp0 + 8 + i * 23;
      const r = 7 + (i % 2) * 3;
      g.fillStyle = look.edge; g.beginPath(); g.arc(cx, backY - 2, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = look.accent; g.beginPath(); g.arc(cx - f, backY - 4, r * 0.58, 0, Math.PI * 2); g.fill();
      g.fillStyle = MINERAL.tickBright; g.fillRect(Math.round(cx - f * 2), Math.round(backY - 6), 2, 2);
    }
  } else if (look.style === 'sump') {
    for (let i = 0; i < 4; i++) {
      const cx = sp0 + 16 + i * 32;
      g.fillStyle = look.edge;
      g.beginPath(); g.ellipse(cx, backY - 3 - (i % 2) * 3, 18, 8, 0, Math.PI, Math.PI * 2); g.fill();
      g.fillStyle = look.accent;
      g.fillRect(cx - 6, backY - 7, 3, 2); g.fillRect(cx + 3, backY - 8, 3, 2);
    }
  } else if (look.style === 'sovereign') {
    // Burnished-gold sunburst halo behind The Pale Sovereign's skull (rare boss crest)
    const hx = eye.x + eye.w * 0.4, hy = eye.y - 4;
    g.strokeStyle = MINERAL.goldBright; g.lineWidth = 1.6;
    g.beginPath(); g.arc(hx, hy, 22, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      g.beginPath();
      g.moveTo(hx + Math.cos(a) * 18, hy + Math.sin(a) * 18);
      g.lineTo(hx + Math.cos(a) * 28, hy + Math.sin(a) * 28);
      g.stroke();
    }
    g.fillStyle = MINERAL.bloodMid;
    g.beginPath();
    g.moveTo(sp0 - 4, backY + 4); g.quadraticCurveTo(spMid, backY - 14, sp1 + 4, backY + 4);
    g.lineTo(sp1 + 4, backY + 14); g.lineTo(sp0 - 4, backY + 14); g.closePath(); g.fill();
    g.fillStyle = look.bone;
    for (let i = 0; i < 6; i++) {
      const sx = sp0 + 8 + i * 23;
      const sh = 16 + (i === 2 || i === 3 ? 9 : (i % 2) * 5);
      g.beginPath(); g.moveTo(sx - 4, backY + 2); g.lineTo(sx - f * 6, backY - sh); g.lineTo(sx + 4, backY + 2); g.closePath(); g.fill();
    }
  } else if (look.style === 'hare') {
    g.fillStyle = look.edge;
    g.beginPath();
    g.moveTo(sp0, backY + 8); g.quadraticCurveTo(spMid, backY - 10, sp1, backY + 5);
    g.lineTo(sp1, backY + 14); g.lineTo(sp0, backY + 14); g.closePath(); g.fill();
  } else {
    // The Gaunt: curved vertebral bone spikes
    for (let i = 0; i < 6; i++) {
      const sx = sp0 + 8 + i * 22;
      const sh = 12 + (i % 2) * 7;
      g.fillStyle = look.bone;
      g.beginPath();
      g.moveTo(sx - 4, backY + 4);
      g.quadraticCurveTo(sx - f * 2, backY - sh * 0.55, sx - f * 8, backY - sh);
      g.quadraticCurveTo(sx + f * 2, backY - sh * 0.4, sx + 4, backY + 4);
      g.closePath(); g.fill();
    }
  }

  // 3. Sculpted Asymmetrical Torso + Upper Cranium (lower jaw is rigged separately!)
  const traceTorso = () => {
    const rX = rearX - f * 12;
    const sTop = PX_TOP - 9;
    const headTop = eye.y - 7;
    const chestMidX = b.side === 'you' ? rx('you', 5.3) : rx('foe', 1.85);
    const chestMidY = hasCrop && b.side === 'foe' ? ry(3) + 7 : maw.y + maw.h + 12;
    const rumpLowY = b.side === 'you' ? bellyY + 2 : ry(2) + 11;

    g.beginPath();
    g.moveTo(rX, ry(1.32));
    // Hunched haunch rising sharply to massive shoulders
    g.bezierCurveTo(rX - f * 5, PX_TOP + 8, rearX + f * 30, sTop - 7, shoulderX, sTop - 2);
    // Muscular neck dip rising into the cranium brow
    g.bezierCurveTo(shoulderX + f * 38, sTop + 2, neckX - f * 12, headTop + 7, browX - f * 17, headTop);
    // Cranium curve out to the upper snout & upper lip
    g.quadraticCurveTo(browX + f * 7, headTop - 2, snoutX, eye.y + eye.h * 0.44);
    g.lineTo(snoutX - f * 1, maw.y + 8);
    // Open upper mouth cavity tucking back to the jaw hinge
    g.lineTo(browX + f * 2, maw.y + maw.h * 0.45);
    g.lineTo(browX + f * 2, maw.y + maw.h + 4);
    // Brisket sweeping down smoothly under the gut
    g.quadraticCurveTo(neckX, chestMidY, chestMidX, chestMidY);
    g.bezierCurveTo(
      b.side === 'you' ? rx('you', 4.55) : rx('foe', 2.45), bellyY + 6,
      rearX + f * 48, bellyY + 4,
      rearX + f * 5, rumpLowY,
    );
    g.quadraticCurveTo(rX - f * 7, rumpLowY - 6, rX, ry(1.32));
    g.closePath();
  };

  traceTorso();
  const vol = g.createLinearGradient(0, PX_TOP - 12, 0, bellyY + 10);
  vol.addColorStop(0, look.edge);
  vol.addColorStop(0.28, look.body);
  vol.addColorStop(0.74, look.mid);
  vol.addColorStop(1, look.shade);
  g.fillStyle = vol;
  g.fill();

  // Clip anatomical modeling (eclipse rim-light, shoulder/rib folds, Mother Tallow's cinches)
  g.save();
  traceTorso();
  g.clip();
  const rimGrad = g.createLinearGradient(snoutX, 0, snoutX - f * 65, 0);
  rimGrad.addColorStop(0, `${look.rim}88`);
  rimGrad.addColorStop(0.4, `${look.rim}22`);
  rimGrad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rimGrad;
  g.fillRect(0, 0, PX_W, PX_H);

  g.strokeStyle = look.shade; g.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const x0 = rearX + f * (14 + i * 36);
    g.beginPath(); g.moveTo(x0, PX_TOP - 8); g.quadraticCurveTo(x0 - f * 9, ry(1.5), x0 + f * 4, bellyY + 8); g.stroke();
  }
  if (look.style === 'tallow') {
    for (const sx of [rx('you', 2.02), rx('you', 5.02)]) {
      g.strokeStyle = MINERAL.umberDeep; g.lineWidth = 4;
      g.beginPath(); g.moveTo(sx, PX_TOP - 10); g.lineTo(sx - 5, bellyY + 10); g.stroke();
      g.strokeStyle = MINERAL.goldBright; g.lineWidth = 1; g.stroke();
    }
  }
  g.restore();

  // 4. Horns / Ears / Antlers
  const drawHorn = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, baseW: number, col: string) => {
    g.lineCap = 'round';
    g.strokeStyle = look.boneShade; g.lineWidth = baseW;
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke();
    g.strokeStyle = col; g.lineWidth = Math.max(1.5, baseW * 0.55);
    g.beginPath(); g.moveTo(x0 + f * 0.5, y0 - 0.5); g.quadraticCurveTo(cx + f * 0.5, cy - 0.5, x1, y1); g.stroke();
  };
  if (look.style === 'hare') {
    drawHorn(eye.x + eye.w * 0.45, eye.y - 5, eye.x + eye.w * 0.45 - f * 14, eye.y - 29, eye.x + eye.w * 0.45 - f * 38, eye.y - 29, 5, look.edge);
    drawHorn(eye.x + eye.w * 0.3, eye.y - 5, eye.x + eye.w * 0.3 - f * 17, eye.y - 24, eye.x + eye.w * 0.3 - f * 39, eye.y - 22, 4, look.bone);
  } else if (look.style === 'sovereign') {
    drawHorn(eye.x + eye.w * 0.5, eye.y - 6, eye.x + eye.w * 0.5 + f * 6, eye.y - 28, browX + f * 11, eye.y - 33, 4.5, look.bone);
    drawHorn(eye.x + eye.w * 0.32, eye.y - 6, eye.x + eye.w * 0.32 - f * 3, eye.y - 26, browX - f * 4, eye.y - 30, 3.5, look.accent);
    drawHorn(eye.x + eye.w * 0.16, eye.y - 5, eye.x + eye.w * 0.16 - f * 9, eye.y - 22, browX - f * 15, eye.y - 25, 3, look.bone);
  } else if (look.style === 'caulk') {
    drawHorn(eye.x + eye.w * 0.5, eye.y - 5, browX + f * 10, eye.y - 18, browX + f * 14, eye.y - 7, 6, look.bone);
  } else {
    drawHorn(eye.x + eye.w * 0.52, eye.y - 6, eye.x + eye.w * 0.52 + f * 3, eye.y - 24, browX + f * 11, eye.y - 27, 4.5, look.bone);
    drawHorn(eye.x + eye.w * 0.28, eye.y - 6, eye.x + eye.w * 0.28 - f * 5, eye.y - 20, browX - f * 5, eye.y - 22, 3, look.boneShade);
  }

  // 5. Outer Cranium Eye Socket, Upper Tusks & Visible Surgical Grafts
  const skX = browX + f * 4, skY = eye.y + 11;
  g.fillStyle = MINERAL.ink; g.beginPath(); g.ellipse(skX, skY, 4.5, 3, f * -0.15, 0, Math.PI * 2); g.fill();
  g.fillStyle = look.eyeGlow; g.fillRect(Math.round(skX - 1), Math.round(skY - 1), 3, 2);
  // Upper fangs hanging from upper snout lip
  const fangCol = grafts.has('black_maw') ? MINERAL.umberDeep : look.bone;
  g.fillStyle = fangCol;
  g.beginPath(); g.moveTo(browX + f * 6, maw.y + 6); g.lineTo(browX + f * 12, maw.y + 12); g.lineTo(browX + f * 5, maw.y + 11); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(browX + f * 9, maw.y + 7); g.lineTo(browX + f * 15, maw.y + 11); g.lineTo(browX + f * 8, maw.y + 10); g.closePath(); g.fill();

  // Visible surgical graft mutations baked into the pixel silhouette
  if (grafts.size > 0) {
    if (grafts.has('ossified_hide')) {
      g.fillStyle = MINERAL.boneLight;
      for (let i = 0; i < 3; i++) g.fillRect(Math.round(rx(b.side, 2.15 + i * 1.15)), PX_TOP - 11, 26, 7);
    }
    if (grafts.has('spine_sac')) {
      g.fillStyle = MINERAL.boneSpec;
      for (let i = 0; i < 6; i++) {
        const sx = rx(b.side, 2.2 + i * 0.48);
        g.beginPath(); g.moveTo(sx - 2, PX_TOP - 7); g.lineTo(sx - f * 8, PX_TOP - 23 - (i % 2) * 4); g.lineTo(sx + 2, PX_TOP - 7); g.closePath(); g.fill();
      }
    }
    if (grafts.has('brood_sac')) {
      for (let i = 0; i < 4; i++) {
        const bx = rx(b.side, 3.7 + i * 0.55);
        g.fillStyle = MINERAL.tickDark; g.beginPath(); g.arc(bx, PX_TOP - 8, 5, 0, Math.PI * 2); g.fill();
        g.fillStyle = MINERAL.tickBright; g.fillRect(Math.round(bx - 1), PX_TOP - 10, 2, 2);
      }
    }
    if (grafts.has('rotting_furnace')) {
      for (let i = 0; i < 3; i++) {
        const vx = rx(b.side, 2.5 + i * 1.2);
        g.fillStyle = MINERAL.rotDark; g.beginPath(); g.arc(vx, bellyY + 2, 4.5, 0, Math.PI * 2); g.fill();
        g.fillStyle = MINERAL.rotBright; g.fillRect(Math.round(vx - 1), Math.round(bellyY + 1), 2, 2);
      }
    }
    if (grafts.has('twin_heart')) {
      g.strokeStyle = MINERAL.bloodBright; g.lineWidth = 2;
      g.beginPath(); g.moveTo(rx(b.side, 3.1), bellyY + 3); g.quadraticCurveTo(rx(b.side, 4.3), bellyY + 9, rx(b.side, 5.2), bellyY + 1); g.stroke();
    }
    if (grafts.has('bile_bladder')) {
      g.fillStyle = MINERAL.rotMid;
      g.beginPath(); g.ellipse(neckX - f * 2, maw.y + maw.h + 8, 11, 5, 0, 0, Math.PI * 2); g.fill();
    }
    if (grafts.has('stalk_eyes') || grafts.has('needle_eye')) {
      const ex = eye.x + eye.w * 0.45, ey = eye.y - 7;
      g.strokeStyle = look.edge; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(ex, ey); g.quadraticCurveTo(ex + f * 6, ey - 12, ex + f * 12, ey - 14); g.stroke();
      g.fillStyle = grafts.has('needle_eye') ? MINERAL.bloodBright : MINERAL.goldSpec;
      g.beginPath(); g.arc(ex + f * 13, ey - 14, 3.5, 0, Math.PI * 2); g.fill();
    }
    if (grafts.has('parasite_twin')) {
      const tx = rearX + f * 7, ty = PX_TOP - 6;
      g.fillStyle = MINERAL.boneLight; g.beginPath(); g.arc(tx, ty, 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = MINERAL.ink; g.fillRect(Math.round(tx + f * 2), ty - 1, 2, 2);
    }
  }

  // Bayer 4x4 quantize into the beast's mineral sub-palette + organic hide grain + auto 1px soot-ink & rim pass!
  quantizeCanvas(cv, PALETTES[look.palette], { dither: 28, grain: 22, grainScale: 0.19, seed, alphaCutoff: 110 });
  inkAndRimCanvas(cv, { rimDir: f as -1 | 1, rimHex: look.rim, underHex: look.shade });

  // 6. Bake Separate Hinged Lower Jaw Sprite (rotates open on fire / wind-up / swallow!)
  const jawBuf = makePixelCanvas(30, 26);
  const jg = jawBuf.g;
  const jOx = f > 0 ? 4 : 26;
  const jOy = 8;
  jg.fillStyle = look.mid;
  jg.beginPath();
  jg.moveTo(jOx, jOy);
  jg.lineTo(jOx + f * 16, jOy + 3);
  jg.lineTo(jOx + f * 13, jOy + 11);
  jg.quadraticCurveTo(jOx + f * 6, jOy + 13, jOx, jOy + 9);
  jg.closePath();
  jg.fill();
  // Lower jagged tusks
  jg.fillStyle = fangCol;
  jg.beginPath(); jg.moveTo(jOx + f * 6, jOy + 2); jg.lineTo(jOx + f * 10, jOy - 4); jg.lineTo(jOx + f * 11, jOy + 3); g.closePath(); jg.fill();
  jg.beginPath(); jg.moveTo(jOx + f * 12, jOy + 3); jg.lineTo(jOx + f * 16, jOy - 3); jg.lineTo(jOx + f * 15, jOy + 4); g.closePath(); jg.fill();
  quantizeCanvas(jawBuf.cv, PALETTES[look.palette], { dither: 18, grain: 14, seed: seed + 5, alphaCutoff: 110 });
  inkAndRimCanvas(jawBuf.cv, { rimDir: f as -1 | 1, rimHex: look.rim });

  // 7. Bake Foreground Bone-Septa Cutaway Rim (drawn OVER chambers so rooms sit recessed inside flesh & ribs!)
  const rimBuf = makePixelCanvas(PX_W, PX_H);
  const rg = rimBuf.g;
  const hasCell = (cx: number, cy: number) =>
    b.rooms.some((r) => cx >= r.x && cx < r.x + r.w && cy >= r.y && cy < r.y + r.h);

  // Torn dark-oxblood cutaway lip around the outer perimeter of the room grid
  rg.fillStyle = look.fleshRim;
  for (const r of b.rooms) {
    const k = pxRect(b.side, r);
    for (let cx = r.x; cx < r.x + r.w; cx++) {
      const x0 = rx(b.side, cx);
      if (!hasCell(cx, r.y - 1)) rg.fillRect(x0 - 2, k.y - 4, PX_CELL + 4, 4);
      if (!hasCell(cx, r.y + r.h)) rg.fillRect(x0 - 2, k.y + k.h, PX_CELL + 4, 4);
    }
    for (let cy = r.y; cy < r.y + r.h; cy++) {
      const y0 = ry(cy);
      if (!hasCell(r.x - 1, cy)) rg.fillRect(k.x - 4, y0 - 2, 4, PX_CELL + 4);
      if (!hasCell(r.x + r.w, cy)) rg.fillRect(k.x + k.w, y0 - 2, 4, PX_CELL + 4);
    }
  }
  // Cut-bone rib ends embedded along the upper & lower cutaway edge
  for (const r of b.rooms) {
    const k = pxRect(b.side, r);
    for (let cx = r.x; cx < r.x + r.w; cx++) {
      const midX = rx(b.side, cx + 0.5);
      if (!hasCell(cx, r.y - 1)) {
        rg.fillStyle = look.bone;
        rg.beginPath(); rg.ellipse(midX, k.y - 3, 4, 2.5, 0, 0, Math.PI * 2); rg.fill();
      }
      if (!hasCell(cx, r.y + r.h)) {
        rg.fillStyle = look.boneShade;
        rg.beginPath(); rg.ellipse(midX, k.y + k.h + 3, 3.8, 2.2, 0, 0, Math.PI * 2); rg.fill();
      }
    }
  }
  quantizeCanvas(rimBuf.cv, PALETTES[look.palette], { dither: 14, alphaCutoff: 110 });
  inkAndRimCanvas(rimBuf.cv, { ink: MINERAL.ink });

  BODY_EXTRAS.set(cv, {
    jaw: jawBuf.cv,
    jawPivot: { x: browX + f * 1, y: maw.y + maw.h * 0.58 },
    cutawayRim: rimBuf.cv,
    rearX,
    browX,
    bellyY,
  });
  return cv;
}

export interface Picture {
  now: number;
  still: boolean;
  paused?: boolean;
  shake?: number;
  selected: number | null;
  aiming: number | null;
  hover: { side: Side; room: OrganId } | null;
  backdrop: HTMLCanvasElement;
  bodies: Record<Side, HTMLCanvasElement>;
}

/** Articulated 2-segment pixel legs + ground contact shadow + dust motes when striding. */
function drawPixelLegs(g: CanvasRenderingContext2D, b: Beast, rig: BeastRig, pic: Picture, farPass: boolean) {
  const look = lookFor(b);
  const f = b.side === 'you' ? 1 : -1;
  const lame = getRoom(b, 'legs').pulse === 0;
  const strideAmp = look.style === 'hare' ? 7 : look.style === 'caulk' ? 2.5 : 4.5;
  const strideFreq = look.style === 'hare' ? 2.8 : 1.7;
  const span = rig.browX - rig.rearX;
  const ts = [0.14, 0.30, 0.62, 0.78];

  if (farPass) {
    // Grounded shadow beneath the beast
    const shL = Math.min(rig.rearX, rig.browX) - 6;
    const shR = Math.max(rig.rearX, rig.browX) + 6;
    g.fillStyle = 'rgba(12,9,8,0.68)';
    g.beginPath();
    g.ellipse((shL + shR) / 2, PX_GROUND + 2, (shR - shL) / 2, 4, 0, 0, Math.PI * 2);
    g.fill();
  }

  g.lineCap = 'round';
  g.lineJoin = 'round';
  ts.forEach((t, i) => {
    const isFar = i % 2 === 1;
    if (isFar !== farPass) return;

    const hipX = Math.round(rig.rearX + span * t);
    const hipY = Math.round(rig.bellyY - (i >= 2 ? 12 : 4));
    const phase = pic.now * strideFreq + i * 1.85;
    const swing = pic.still || lame ? 0 : Math.sin(phase) * strideAmp;
    const lift = pic.still || lame ? 0 : Math.max(0, -Math.cos(phase)) * 2.5;
    const kneeX = Math.round(hipX + swing * 0.55 - f * (look.style === 'hare' ? 6 : 3));
    const kneeY = Math.round((hipY + PX_GROUND) / 2 + 2);
    const footX = Math.round(hipX + swing + (isFar ? f * 2 : 0));
    const footY = Math.round(PX_GROUND - (isFar ? 3 : 1) - lift);
    const thighW = look.style === 'caulk' ? 13 : look.style === 'hare' ? 8 : 11;
    const shinW = look.style === 'caulk' ? 9 : look.style === 'hare' ? 5 : 7;

    // 1px soot-ink outline behind limb
    g.strokeStyle = MINERAL.ink;
    g.lineWidth = thighW + 2; g.beginPath(); g.moveTo(hipX, hipY); g.lineTo(kneeX, kneeY); g.stroke();
    g.lineWidth = shinW + 2; g.beginPath(); g.moveTo(kneeX, kneeY); g.lineTo(footX, footY); g.stroke();

    // Mineral limb mass
    g.strokeStyle = isFar ? look.farLeg : look.leg;
    g.lineWidth = thighW; g.beginPath(); g.moveTo(hipX, hipY); g.lineTo(kneeX, kneeY); g.stroke();
    g.lineWidth = shinW; g.beginPath(); g.moveTo(kneeX, kneeY); g.lineTo(footX, footY); g.stroke();

    if (!isFar) {
      g.strokeStyle = look.edge; g.lineWidth = 1;
      g.beginPath(); g.moveTo(hipX + f * 3, hipY + 4); g.lineTo(kneeX + f * 2, kneeY); g.stroke();
    }

    // Cloven bone hoof
    g.fillStyle = MINERAL.ink;
    g.fillRect(footX - 4, footY - 2, 10, 5);
    g.fillStyle = isFar ? look.shade : look.bone;
    g.fillRect(footX - 3 + (f > 0 ? 1 : 0), footY - 1, 7, 3);

    // Kicked-up ash dust mote when foot plants
    if (!pic.still && !lame && lift < 0.4) {
      const dustX = footX - f * (4 + Math.floor((pic.now * 16 + i * 7) % 8));
      g.fillStyle = MINERAL.umberLight;
      g.fillRect(dustX, PX_GROUND - 1, 2, 1);
    }
  });
}

/** Hinged jaw with live firing recoil & mineral gullet glow when an enemy/player shot is imminent. */
function drawHingedJaw(g: CanvasRenderingContext2D, b: Beast, rig: BeastRig, s: Fight, pic: Picture) {
  const f = b.side === 'you' ? 1 : -1;
  const maxCharge = b.weapons.reduce((m, w) => {
    if (!w.fed) return m;
    const def = WEAPONS[w.id];
    return Math.max(m, w.queued > 0 ? 1 : w.charge / def.charge);
  }, 0);
  const hotWeapon = b.weapons.find((w) => w.fed && (w.queued > 0 || w.charge / WEAPONS[w.id].charge > 0.72));
  const recentShot = s.shots.some((sh) => sh.from === b.side && sh.t < 0.16);
  const fated = b.crew.some((c) => c.fated);

  // Compute jaw opening angle (radians)
  let open = 0.04;
  if (fated) open = 0.34;
  else if (recentShot) open = 0.38;
  else if (maxCharge > 0.72) open = 0.08 + ((maxCharge - 0.72) / 0.28) * 0.24;
  else if (!pic.still) open = 0.04 + 0.03 * Math.sin(pic.now * 2.2);

  // Weapon-colored gullet glow inside the open mouth as a shot winds up
  if (hotWeapon && !pic.still) {
    const tone = weaponTone(hotWeapon.id);
    const pulse = 0.5 + 0.5 * Math.sin(pic.now * 14);
    g.fillStyle = pulse > 0.5 ? tone.glow : tone.fill;
    g.fillRect(Math.round(rig.jawPivot.x + f * 4), Math.round(rig.jawPivot.y - 3), 5, 4);
  }

  g.save();
  g.translate(Math.round(rig.jawPivot.x), Math.round(rig.jawPivot.y));
  g.rotate(f * open);
  const jOx = f > 0 ? 4 : 26;
  const jOy = 8;
  g.drawImage(rig.jaw, -jOx, -jOy);
  g.restore();
}

/** Organic bone-septa chamber (no header bar!) with animated pixel organ, rim pips, and pixel crisis overlays. */
function drawPixelRoom(g: CanvasRenderingContext2D, b: Beast, r: Room, pic: Picture, dark: boolean) {
  const k = pxRect(b.side, r);
  const hot = pic.hover?.side === b.side && pic.hover.room === r.id;
  const canClick = b.side === 'foe' ? pic.aiming !== null : pic.selected !== null;
  const manned = !dark && isCrewed(b, r.id);
  const ruined = !dark && r.maxHp > 0 && r.hp === 0;
  const damaged = !dark && r.maxHp > 0 && r.hp > 0 && r.hp < r.maxHp;
  const powered = r.pulse > 0 || (r.hp > 0 && (r.id === 'heart' || r.id === 'eye'));
  const hasTicks = !dark && b.ticks.some((t) => t.room === r.id);

  // 1. Recessed visceral cavity background
  const bgSpec = ORGAN_BG[r.id];
  g.fillStyle = dark ? MINERAL.void : ruined ? '#1a0707' : powered ? bgSpec.pow : bgSpec.dim;
  g.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);

  if (!dark) {
    // Dark recessed corner shadows so cavity feels carved deep into meat (not a flat box)
    g.fillStyle = 'rgba(10,6,5,0.55)';
    g.fillRect(k.x + 1, k.y + 1, k.w - 2, 3);
    g.fillRect(k.x + 1, k.y + 4, 2, 3);
    g.fillRect(k.x + k.w - 3, k.y + 4, 2, 3);

    // Subtle focal dithered glow behind powered organ
    if (powered && !ruined) {
      const cx = k.x + Math.floor(k.w / 2);
      const cy = k.y + 13;
      g.fillStyle = `${bgSpec.glow}40`;
      g.fillRect(cx - 11, cy - 7, 22, 14);
      g.fillStyle = `${bgSpec.glow}30`;
      g.fillRect(cx - 14, cy - 4, 28, 8);
    }

    // Dedicated dark floor catwalk deck along the bottom 8 native px
    g.fillStyle = 'rgba(10,6,5,0.62)';
    g.fillRect(k.x + 1, k.y + k.h - 9, k.w - 2, 8);
    g.fillStyle = powered ? 'rgba(235,194,91,0.18)' : 'rgba(184,168,136,0.08)';
    g.fillRect(k.x + 2, k.y + k.h - 9, k.w - 4, 1);

    // Live animated 2-frame pixel-art organ sprite!
    const state: OrganState = ruined ? 'dead' : powered ? 'pow' : 'dim';
    const animRate = r.id === 'heart' ? 2.6 : r.id === 'lungs' ? 1.2 : 1.5;
    const frame: 0 | 1 = !pic.still && powered && !ruined && Math.floor(pic.now * animRate + r.x) % 2 === 1 ? 1 : 0;
    const spr = getOrganSprite(r.id, state, frame);
    const sx = k.x + Math.floor((k.w - spr.width) / 2);
    const sy = k.y + 5;
    g.drawImage(spr, sx, sy);

    // Damaged blood tint / fated maw warning / low-breath cabin tint
    if (damaged) {
      g.fillStyle = 'rgba(173,43,36,0.16)';
      g.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);
    }
    if (r.id === 'maw' && b.crew.some((c) => c.fated)) {
      const p = pic.still ? 0.3 : 0.16 + 0.16 * Math.sin(pic.now * 7);
      g.fillStyle = `rgba(227,73,59,${p})`;
      g.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);
    }
    if (b.side === 'you' && b.breath < getRotStarvesAt(b)) {
      const choke = b.breath < BREATH_CHOKE;
      g.fillStyle = choke ? 'rgba(200,36,30,0.24)' : 'rgba(73,130,150,0.18)';
      g.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);
    }
  }

  // 2. Pixel Crisis Overlays: Creeping Rot Mycelium, Arterial Wound & Ticks
  if (!dark && r.rot > 0) {
    const frac = r.rot / 100;
    const spreadHot = r.rot >= ROT_SPREAD_AT;
    const seed = r.x * 53 + r.y * 97 + r.id.charCodeAt(0);
    g.fillStyle = `rgba(140,196,45,${0.14 + frac * 0.2})`;
    g.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);

    // Cellular creeping pixel mycelium from the four corners
    const reach = Math.round(5 + frac * 11);
    for (let dy = 0; dy < reach; dy++) {
      for (let dx = 0; dx < reach; dx++) {
        if (dx + dy > reach) continue;
        const n = hash2(dx, dy, seed);
        if (n < 0.56) continue;
        g.fillStyle = spreadHot && n > 0.8 ? MINERAL.rotBright : n > 0.72 ? MINERAL.rotMid : MINERAL.rotDark;
        g.fillRect(k.x + 1 + dx, k.y + 1 + dy, 1, 1);
        g.fillRect(k.x + k.w - 2 - dx, k.y + k.h - 2 - dy, 1, 1);
        if (dx + dy < reach - 3) {
          g.fillRect(k.x + k.w - 2 - dx, k.y + 1 + dy, 1, 1);
          g.fillRect(k.x + 1 + dx, k.y + k.h - 2 - dy, 1, 1);
        }
      }
    }
    // Rising 1px spore motes
    for (let i = 0; i < 4; i++) {
      const mx = k.x + 4 + Math.floor(hash2(i, 1, seed) * (k.w - 8));
      const rise = pic.still ? 6 : Math.floor((pic.now * 10 + i * 7) % (k.h - 8));
      g.fillStyle = spreadHot ? MINERAL.rotBright : MINERAL.rotMid;
      g.fillRect(mx, k.y + k.h - 4 - rise, 1, 1);
    }
    // Crisp 3px pixel ROT bar at bottom-left
    const bw = Math.min(20, k.w - 6);
    g.fillStyle = MINERAL.ink; g.fillRect(k.x + 2, k.y + k.h - 4, bw + 2, 3);
    g.fillStyle = spreadHot ? MINERAL.rotBright : MINERAL.rotMid;
    g.fillRect(k.x + 3, k.y + k.h - 3, Math.max(1, Math.round(bw * frac)), 1);
  }

  if (!dark && r.wound > 0) {
    const frac = r.wound / 100;
    // Blood pool across deck floor
    const poolH = Math.max(2, Math.round(4 * frac));
    g.fillStyle = MINERAL.bloodMid;
    g.fillRect(k.x + 2, k.y + k.h - 1 - poolH, k.w - 4, poolH);
    // Jagged 1px arterial slash + falling pixel drops
    g.fillStyle = MINERAL.ink;
    g.fillRect(k.x + 4, k.y + 7, 2, 3); g.fillRect(k.x + 5, k.y + 10, 2, 3); g.fillRect(k.x + 4, k.y + 13, 2, 3);
    g.fillStyle = MINERAL.bloodBright;
    g.fillRect(k.x + 5, k.y + 7, 1, 3); g.fillRect(k.x + 6, k.y + 10, 1, 3); g.fillRect(k.x + 5, k.y + 13, 1, 3);
    for (let i = 0; i < 2; i++) {
      const drip = pic.still ? 6 : Math.floor((pic.now * 20 + i * 9) % 16);
      g.fillStyle = MINERAL.bloodBright;
      g.fillRect(k.x + 5 + i * 3, k.y + 14 + drip, 1, 3);
    }
  }

  // 3. Bone-septa chamber border + crisis / interactive highlights
  let borderCol: string = MINERAL.ink;
  if (hot && canClick) borderCol = MINERAL.goldSpec;
  else if (canClick) borderCol = MINERAL.brassMid;
  else if (ruined) borderCol = MINERAL.bloodBright;
  else if (hasTicks) borderCol = MINERAL.tickBright;
  else if (!dark && r.wound > 0) borderCol = MINERAL.bloodBright;
  else if (!dark && r.rot >= ROT_SPREAD_AT) borderCol = MINERAL.rotBright;
  else if (!dark && r.rot > 0) borderCol = MINERAL.rotMid;
  else if (manned) borderCol = MINERAL.goldBright;

  g.strokeStyle = MINERAL.ink;
  g.lineWidth = 1;
  g.strokeRect(k.x + 0.5, k.y + 0.5, k.w - 1, k.h - 1);
  if (borderCol !== MINERAL.ink) {
    g.strokeStyle = borderCol;
    g.strokeRect(k.x + 1.5, k.y + 1.5, k.w - 3, k.h - 3);
  }

  // 4. Compact beveled HP / Pulse pip ticks tucked cleanly in top-right (NO header bar!)
  if (dark || r.maxHp === 0) return;
  const narrow = r.w === 1;
  const pw = narrow ? 3 : 4;
  const pg = 1;
  const totalW = r.maxHp * pw + (r.maxHp - 1) * pg;
  const startX = k.x + k.w - 3 - totalW;
  for (let i = 0; i < r.maxHp; i++) {
    const x = startX + i * (pw + pg);
    g.fillStyle = MINERAL.ink;
    g.fillRect(x - 1, k.y + 2, pw + 2, 7);
    g.fillStyle = i >= r.hp ? MINERAL.bloodDeep : i < r.pulse ? MINERAL.goldBright : MINERAL.boneMid;
    g.fillRect(x, k.y + 3, pw, 5);
    if (i < r.hp) {
      g.fillStyle = i < r.pulse ? MINERAL.goldSpec : MINERAL.boneSpec;
      g.fillRect(x, k.y + 3, pw, 1);
    }
    if (i === r.hp && r.mend > 0) {
      const mh = Math.max(1, Math.round(5 * r.mend));
      g.fillStyle = MINERAL.cropBright;
      g.fillRect(x, k.y + 8 - mh, pw, mh);
    }
  }

  // Dedicated 2px mend progress bar along top-left when repairing
  if (r.mend > 0) {
    const mw = Math.max(10, k.w - totalW - 10);
    g.fillStyle = MINERAL.ink; g.fillRect(k.x + 2, k.y + 3, mw + 2, 4);
    g.fillStyle = MINERAL.cropBright; g.fillRect(k.x + 3, k.y + 4, Math.max(1, Math.round(mw * r.mend)), 2);
  }

  // Compact 9x9 pixel crisis icon in top-left corner when a room has rot/ticks/bleed
  if (hasTicks) g.drawImage(getUiIcon('ticks'), k.x + 2, k.y + 2);
  else if (r.rot > 0) g.drawImage(getUiIcon('rot'), k.x + 2, k.y + 2);
  else if (r.wound > 0) g.drawImage(getUiIcon('bleed'), k.x + 2, k.y + 2);
}

/** Bone doorways & pulsing golden arterial beads surging from the Heart into powered chambers. */
function drawPixelDoors(g: CanvasRenderingContext2D, b: Beast, pic: Picture, dark: boolean) {
  const beat = pic.still ? 0.6 : Math.pow(Math.max(0, Math.sin(pic.now * 4.2)), 2);
  b.rooms.forEach((a, i) => b.rooms.slice(i + 1).forEach((c) => {
    const d = getDoor(a, c);
    if (!d) return;
    const upright = a.x + a.w === c.x || c.x + c.w === a.x;
    const dx = Math.round(rx(b.side, d.x));
    const dy = Math.round(ry(d.y));
    const liveArtery = !dark && ((a.pulse > 0 || a.id === 'heart') && (c.pulse > 0 || c.id === 'heart')) && a.hp > 0 && c.hp > 0;

    g.fillStyle = MINERAL.ink;
    g.fillRect(dx - (upright ? 2 : 7), dy - (upright ? 7 : 2), upright ? 4 : 14, upright ? 14 : 4);
    g.fillStyle = liveArtery ? (beat > 0.55 ? MINERAL.goldSpec : MINERAL.goldBright) : MINERAL.boneDark;
    g.fillRect(dx - (upright ? 1 : 5), dy - (upright ? 5 : 1), upright ? 2 : 10, upright ? 10 : 2);
  }));
}

/** Animated 2-frame pixel pilgrims + ticks grounded on chamber floor lanes. */
function drawPixelPeople(g: CanvasRenderingContext2D, b: Beast, pic: Picture) {
  for (const c of b.crew) {
    const x = Math.round(rx(b.side, c.x));
    const y = Math.round(ry(c.y));

    if (b.side === 'you' && c.path.length) {
      g.strokeStyle = c.fated ? MINERAL.bloodBright : MINERAL.goldBright;
      g.lineWidth = 1;
      g.setLineDash([3, 2]);
      g.beginPath(); g.moveTo(x, y);
      for (const p of c.path) g.lineTo(Math.round(rx(b.side, p.x)), Math.round(ry(p.y)));
      g.stroke();
      g.setLineDash([]);
      const end = c.path[c.path.length - 1];
      g.fillStyle = c.fated ? MINERAL.bloodBright : MINERAL.goldSpec;
      g.fillRect(Math.round(rx(b.side, end.x)) - 1, Math.round(ry(end.y)) - 1, 3, 3);
    }

    const busy = c.task === 'walk' || c.task === 'fated' || c.task === 'fight' || c.task === 'burn' || c.task === 'mend' || c.task === 'staunch';
    const frame: 0 | 1 = !pic.still && busy && Math.floor(pic.now * 6 + c.id) % 2 === 1 ? 1 : 0;
    const spr = getCrewSprite(c.trade, frame, b.side);

    // Selection or fated ring behind feet
    if (b.side === 'you' && pic.selected === c.id) {
      g.strokeStyle = MINERAL.boneSpec; g.lineWidth = 1;
      g.strokeRect(x - 8.5, y - 10.5, 17, 19);
    } else if (c.task === 'fated') {
      g.strokeStyle = MINERAL.bloodBright; g.lineWidth = 1;
      g.strokeRect(x - 8.5, y - 10.5, 17, 19);
    }

    // Contact shadow + pixel pilgrim sprite
    g.fillStyle = 'rgba(12,9,8,0.72)';
    g.fillRect(x - 5, y + 4, 10, 2);
    g.drawImage(spr, x - 8, y - 11);

    // Compact live pixel task effect above/beside sprite
    if (c.task === 'fight' && !pic.still) {
      g.fillStyle = frame ? MINERAL.bloodFlare : MINERAL.bloodBright;
      g.fillRect(x + 6, y - 8, 2, 2); g.fillRect(x - 8, y - 7, 2, 2);
    } else if (c.task === 'burn') {
      const fOff = pic.still ? 0 : Math.floor(pic.now * 10 + c.id) % 2;
      g.fillStyle = MINERAL.emberBright; g.fillRect(x + 5, y - 11 - fOff, 3, 4);
      g.fillStyle = MINERAL.goldSpec; g.fillRect(x + 6, y - 10 - fOff, 1, 2);
    } else if (c.task === 'mend' || c.task === 'staunch') {
      g.fillStyle = c.task === 'mend' ? MINERAL.cropBright : MINERAL.goldSpec;
      const sx = pic.still ? x + 5 : x + Math.round(Math.cos(pic.now * 6 + c.id) * 6);
      const sy = pic.still ? y - 6 : y - 5 + Math.round(Math.sin(pic.now * 6 + c.id) * 4);
      g.fillRect(sx, sy, 2, 2);
    } else if (c.task === 'heal') {
      const lift = pic.still ? 2 : Math.floor((pic.now * 8 + c.id * 3) % 6);
      g.fillStyle = MINERAL.cropBright;
      g.fillRect(x + 5, y - 7 - lift, 3, 1); g.fillRect(x + 6, y - 8 - lift, 1, 3);
    } else if (c.task === 'crew') {
      g.fillStyle = MINERAL.goldBright;
      g.fillRect(x - 1, y - 13, 3, 1); g.fillRect(x, y - 14, 1, 1);
    }

    // Grounded 1px-bordered HP strip
    const bw = 12;
    g.fillStyle = MINERAL.ink; g.fillRect(x - 7, y + 6, bw + 2, 3);
    g.fillStyle = c.hp > 50 ? MINERAL.cropBright : c.hp > 25 ? MINERAL.goldBright : MINERAL.bloodBright;
    g.fillRect(x - 6, y + 7, Math.max(1, Math.round(bw * (c.hp / CREW_HP))), 1);
  }

  for (const t of b.ticks) {
    const x = Math.round(rx(b.side, t.x));
    const y = Math.round(ry(t.y));
    const frame: 0 | 1 = !pic.still && Math.floor(pic.now * 8 + t.id) % 2 === 1 ? 1 : 0;
    const spr = getTickSprite(frame);
    g.fillStyle = 'rgba(12,9,8,0.68)'; g.fillRect(x - 4, y + 4, 8, 2);
    g.drawImage(spr, x - 7, y - 7);
    if (t.hp < TICK_HP) {
      g.fillStyle = MINERAL.ink; g.fillRect(x - 5, y + 6, 10, 2);
      g.fillStyle = MINERAL.tickBright; g.fillRect(x - 4, y + 6, Math.max(1, Math.round(8 * (t.hp / TICK_HP))), 1);
    }
  }
}

/** Physical segmented bone-buckler scab plates floating in the open rift (322..334 vs 376..388). */
function drawPixelScab(g: CanvasRenderingContext2D, b: Beast) {
  const max = getMaxScab(b);
  if (max <= 0) return;
  const regrow = Math.max(0.01, getScabRegrow(b));
  const plates = getScabTile();
  const f = b.side === 'you' ? 1 : -1;

  for (let i = 0; i < max; i++) {
    const whole = i < b.scab;
    const growing = i === b.scab;
    const baseX = b.side === 'you' ? 321 + i * 5 : 389 - i * 5;
    const topY = 58 - i * 2;
    const botY = 148 + i * 2;
    const segments = 6;
    const growFrac = growing ? Math.min(1, b.scabGrow / regrow) : 0;

    // Faint dotted spine showing powered scab capacity
    g.strokeStyle = 'rgba(227,213,181,0.18)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(baseX, topY);
    g.quadraticCurveTo(baseX + f * 9, (topY + botY) / 2, baseX, botY);
    g.stroke();

    for (let seg = 0; seg < segments; seg++) {
      const t = (seg + 0.5) / segments;
      const distFromMid = Math.abs(t - 0.5) * 2;
      if (!whole && (!growing || distFromMid > growFrac)) continue;

      const u = 1 - t;
      const ctrlX = baseX + f * 10;
      const sx = Math.round(u * u * baseX + 2 * u * t * ctrlX + t * t * baseX);
      const sy = Math.round(topY + (botY - topY) * t);

      g.save();
      g.translate(sx, sy);
      if (f < 0) g.scale(-1, 1);
      g.globalAlpha = whole ? 1 : 0.58;
      g.drawImage(whole ? plates.intact : plates.crack, -6, -8);
      g.restore();
    }

    // Crest diamond pip
    g.fillStyle = whole ? MINERAL.goldSpec : 'rgba(227,213,181,0.22)';
    g.fillRect(baseX - 1, topY - 5, 3, 3);
  }
}

/** Pixel-art projectiles & muzzle flashes flying across the rift. */
function drawPixelShots(g: CanvasRenderingContext2D, s: Fight) {
  for (const k of s.shots) {
    const from = s[k.from];
    const at = k.from === 'you' ? s.foe : s.you;
    const a = pxMid(k.from, getRoom(from, 'maw'));
    const z = pxMid(at.side, getRoom(at, k.target));
    const place = (t: number) => ({
      x: a.x + (z.x - a.x) * t,
      y: a.y + (z.y - a.y) * t - Math.sin(Math.PI * t) * 42,
    });
    const p = place(k.t);
    const q = place(Math.max(0, k.t - 0.09));
    const tone = weaponTone(k.weapon);
    const ang = Math.atan2(p.y - q.y, p.x - q.x);

    // Muzzle flash burst
    if (k.t < 0.12) {
      const r = Math.round(3 + (1 - k.t / 0.12) * 6);
      g.fillStyle = tone.glow;
      g.fillRect(Math.round(a.x - r), Math.round(a.y - 1), r * 2, 2);
      g.fillRect(Math.round(a.x - 1), Math.round(a.y - r), 2, r * 2);
    }

    // Pixelated trail dots
    for (let ti = 1; ti <= 3; ti++) {
      const tp = place(Math.max(0, k.t - ti * 0.03));
      g.fillStyle = ti === 1 ? tone.glow : tone.fill;
      g.fillRect(Math.round(tp.x), Math.round(tp.y), 2, 2);
    }

    // Impact anticipation reticle closing onto target chamber
    if (k.t > 0.45) {
      const rad = Math.round(3 + (1 - k.t) * 14);
      g.strokeStyle = tone.glow; g.lineWidth = 1;
      g.strokeRect(Math.round(z.x - rad) + 0.5, Math.round(z.y - rad) + 0.5, rad * 2, rad * 2);
    }

    const spr = getShotSprite(shotKindFor(k.weapon));
    g.save();
    g.translate(Math.round(p.x), Math.round(p.y));
    g.rotate(ang);
    g.drawImage(spr, -Math.floor(spr.width / 2), -Math.floor(spr.height / 2));
    g.restore();
  }
}

/** Pixel debris bursts (bone scab chips, crimson blood flecks, magenta spores) on impacts. */
function drawPixelImpactDebris(g: CanvasRenderingContext2D, s: Fight, pic: Picture) {
  if (pic.still) return;
  const chip = getShotSprite('scab_chip');
  for (const f of s.fx) {
    if (f.t >= 0.48) continue;
    if (f.kind !== 'hit' && f.kind !== 'heavy' && f.kind !== 'scab' && f.kind !== 'ticks') continue;
    const m = pxMid(f.side, getRoom(s[f.side], f.room));
    const p = f.t / 0.48;
    const count = f.kind === 'heavy' ? 8 : 5;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (f.id % 7) * 0.45;
      const dist = 3 + p * (f.kind === 'heavy' ? 22 : 14);
      const dx = Math.round(m.x + Math.cos(ang) * dist);
      const dy = Math.round(m.y + Math.sin(ang) * dist + p * p * 10);
      if (f.kind === 'scab') {
        g.drawImage(chip, dx - 2, dy - 2);
      } else {
        g.fillStyle = f.kind === 'ticks' ? MINERAL.tickBright : i % 2 === 0 ? MINERAL.bloodBright : MINERAL.goldSpec;
        g.fillRect(dx, dy, f.kind === 'heavy' ? 2 : 1, f.kind === 'heavy' ? 2 : 1);
      }
    }
  }
}

// --- Hi-Res Crisp Tactical Telemetry Layer (drawn at 1280x426 after the 2x pixel blit) -------

function drawEnemyIntentHiRes(g: CanvasRenderingContext2D, s: Fight, pic: Picture, blind: boolean) {
  const foe = s.foe;
  const count = foe.weapons.length;
  if (!count) return;
  const pw = 136, ph = 30, gap = 6;
  const totalW = count * pw + (count - 1) * gap;
  const startX = LEFT.foe + (6 * CELL - totalW);
  const topY = 10;

  foe.weapons.forEach((w, i) => {
    const def = WEAPONS[w.id];
    const tone = weaponTone(w.id);
    const x = startX + i * (pw + gap);
    const frac = Math.max(0, Math.min(1, w.charge / def.charge));
    const rate = (foe.frenzy > 0 ? 2 : 1) * (isCrewed(foe, 'gut') ? 1.2 : 1);
    const secsLeft = w.fed ? Math.max(0, Math.ceil((def.charge - w.charge) / rate)) : 0;
    const hot = !blind && w.fed && (frac >= 0.65 || w.queued > 0);
    const pulse = pic.still ? 0.85 : 0.6 + 0.4 * Math.sin(pic.now * 10 + i);

    g.fillStyle = hot ? '#261210' : 'rgba(18,12,10,0.9)';
    g.fillRect(x, topY, pw, ph);
    g.strokeStyle = blind ? '#4a3830' : hot ? tone.glow : w.fed ? '#78543a' : '#3a2920';
    g.lineWidth = hot ? 2 : 1;
    g.strokeRect(x, topY, pw, ph);

    g.fillStyle = blind ? '#59483e' : w.fed ? tone.fill : '#4a3a32';
    g.fillRect(x + 1, topY + 1, 4, ph - 2);

    g.textBaseline = 'middle';
    g.font = '700 10.5px system-ui, sans-serif';
    g.textAlign = 'left';
    g.fillStyle = blind ? '#8c7a6b' : w.fed ? '#f2e4c8' : '#7a6b5e';
    g.fillText(blind ? 'BLINDED' : def.name, x + 9, topY + 10);

    g.textAlign = 'right';
    g.font = '800 10px system-ui, sans-serif';
    g.fillStyle = blind ? '#7a6b5e' : hot ? tone.glow : w.fed ? '#cdbfa6' : '#6e5e52';
    const rightTxt = blind ? '???' : !w.fed ? 'OFF' : w.queued > 0 || secsLeft === 0 ? 'FIRE!' : `${secsLeft}s`;
    g.fillText(rightTxt, x + pw - 6, topY + 10);

    g.fillStyle = '#0c0706';
    g.fillRect(x + 9, topY + 19, pw - 15, 5);
    if (!blind && w.fed) {
      g.fillStyle = hot ? tone.glow : tone.fill;
      g.fillRect(x + 9, topY + 19, (pw - 15) * frac, 5);
    }

    if (hot && w.target) {
      const targetRoom = getRoom(s.you, w.target);
      const rk = getRoomRect('you', targetRoom);
      const fromPt = hiMid('foe', getRoom(foe, 'maw'));
      const toPt = { x: rk.x + rk.w / 2, y: rk.y + rk.h / 2 };

      g.save();
      g.strokeStyle = tone.fill;
      g.globalAlpha = 0.3 + pulse * 0.35;
      g.lineWidth = 2;
      g.setLineDash([6, 6]);
      g.beginPath();
      g.moveTo(fromPt.x, fromPt.y);
      g.quadraticCurveTo((fromPt.x + toPt.x) / 2, Math.min(fromPt.y, toPt.y) - 66 - i * 10, toPt.x, toPt.y);
      g.stroke();
      g.setLineDash([]);

      g.globalAlpha = 0.72 + pulse * 0.28;
      const pillW = 48;
      const px0 = rk.x + 4;
      const py0 = rk.y + rk.h - 17;
      g.fillStyle = 'rgba(18,8,8,0.92)';
      g.fillRect(px0, py0, pillW, 13);
      g.strokeStyle = tone.fill; g.lineWidth = 1;
      g.strokeRect(px0, py0, pillW, 13);
      g.fillStyle = tone.glow;
      g.font = '800 8.5px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(`! ${tone.tag}`, px0 + pillW / 2, py0 + 7);
      g.restore();
    }
  });
}

function drawCrewNumbersHiRes(g: CanvasRenderingContext2D, you: Beast, pic: Picture) {
  for (const c of you.crew) {
    const x = LEFT.you + c.x * CELL;
    const y = TOP + c.y * CELL;
    const col = TRADES[c.trade].colour;
    g.fillStyle = MINERAL.ink;
    g.beginPath(); g.arc(x - 14, y + 10, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = pic.selected === c.id ? MINERAL.boneSpec : col;
    g.beginPath(); g.arc(x - 14, y + 10, 5.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = MINERAL.ink;
    g.font = '800 9.5px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(c.id + 1), x - 14, y + 10.5);
  }
}

function drawHoverWalkPreviewHiRes(g: CanvasRenderingContext2D, you: Beast, pic: Picture) {
  if (pic.selected === null || pic.hover?.side !== 'you') return;
  const crew = you.crew.find((c) => c.id === pic.selected);
  if (!crew || crew.room === pic.hover.room) return;
  const to = pic.hover.room;
  const prev = new Map<OrganId, OrganId | null>([[crew.room, null]]);
  const q: OrganId[] = [crew.room];
  while (q.length) {
    const at = q.shift()!;
    if (at === to) break;
    const ra = getRoom(you, at);
    for (const n of you.rooms) {
      if (n !== ra && !prev.has(n.id) && getDoor(ra, n)) { prev.set(n.id, at); q.push(n.id); }
    }
  }
  const route: OrganId[] = [];
  for (let at: OrganId | null | undefined = to; at; at = prev.get(at)) route.unshift(at);
  if (route.length < 2) return;

  g.save();
  g.strokeStyle = 'rgba(255,236,174,0.78)';
  g.lineWidth = 2.2;
  g.setLineDash([5, 4]);
  g.beginPath();
  g.moveTo(LEFT.you + crew.x * CELL, TOP + crew.y * CELL);
  for (let i = 1; i < route.length; i++) {
    const door = getDoor(getRoom(you, route[i - 1]), getRoom(you, route[i]));
    if (door) g.lineTo(LEFT.you + door.x * CELL, TOP + door.y * CELL);
  }
  const dest = hiMid('you', getRoom(you, to));
  g.lineTo(dest.x, dest.y + 12);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = MINERAL.goldSpec;
  g.beginPath(); g.arc(dest.x, dest.y + 12, 4, 0, Math.PI * 2); g.fill();
  g.restore();
}

function drawTargetsAndAimHiRes(g: CanvasRenderingContext2D, s: Fight, pic: Picture) {
  const marks = new Map<OrganId, number[]>();
  s.you.weapons.forEach((w, i) => { if (w.target) marks.set(w.target, [...(marks.get(w.target) ?? []), i]); });

  for (const [id, slots] of marks) {
    const k = getRoomRect('foe', getRoom(s.foe, id));
    const anyReady = slots.some((slot) => s.you.weapons[slot].fed && isCharged(s.you.weapons[slot]));
    const anyFed = slots.some((slot) => s.you.weapons[slot].fed);
    const pulse = pic.still ? 1 : 0.72 + 0.28 * Math.sin(pic.now * 6.5);

    g.strokeStyle = anyReady ? `rgba(255,242,184,${pulse})` : anyFed ? 'rgba(235,194,91,0.88)' : 'rgba(145,130,115,0.55)';
    g.lineWidth = 2.6;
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
      const def = WEAPONS[w.id];
      const ready = w.fed && isCharged(w);
      const frac = Math.max(0, Math.min(1, w.charge / def.charge));
      const tone = weaponTone(w.id);
      const bx = k.x + k.w - 14 - i * 24;
      const by = k.y + k.h - 14;

      g.fillStyle = MINERAL.ink; g.beginPath(); g.arc(bx, by, 11.5, 0, Math.PI * 2); g.fill();
      if (w.fed && frac > 0.01) {
        g.strokeStyle = ready ? tone.glow : tone.fill;
        g.lineWidth = 2.6;
        g.beginPath();
        g.arc(bx, by, 10.2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        g.stroke();
      }
      g.fillStyle = ready ? tone.glow : w.fed ? tone.dark : '#4a423a';
      g.beginPath(); g.arc(bx, by, 7.6, 0, Math.PI * 2); g.fill();
      g.fillStyle = ready ? MINERAL.ink : MINERAL.boneSpec;
      g.font = '800 10.5px system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('QWE'[slot], bx, by + 0.5);
    });
  }

  if (pic.aiming !== null && pic.hover?.side === 'foe') {
    const w = s.you.weapons[pic.aiming];
    if (w) {
      const tone = weaponTone(w.id);
      const a = hiMid('you', getRoom(s.you, 'maw'));
      const z = hiMid('foe', getRoom(s.foe, pic.hover.room));
      g.save();
      g.strokeStyle = tone.glow; g.globalAlpha = 0.88; g.lineWidth = 2.4; g.setLineDash([7, 5]);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.quadraticCurveTo((a.x + z.x) / 2, Math.min(a.y, z.y) - 78, z.x, z.y);
      g.stroke();
      g.setLineDash([]);
      g.beginPath(); g.arc(z.x, z.y, 13, 0, Math.PI * 2); g.stroke();

      const label = isBlind(s.you) ? 'BLIND' : `${Math.round(getHitChance(s.you, s.foe) * 100)}% HIT`;
      const bw = 58, bx = z.x - bw / 2, by = z.y - 28;
      g.fillStyle = 'rgba(21,18,16,0.92)'; g.fillRect(bx, by, bw, 16);
      g.strokeStyle = tone.glow; g.lineWidth = 1.2; g.strokeRect(bx, by, bw, 16);
      g.fillStyle = isBlind(s.you) ? MINERAL.bloodFlare : tone.glow;
      g.font = '800 10px system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(label, z.x, by + 8.5);
      g.restore();
    }
  }
}

/** Contextual micro-labels: rooms stay clean and organic live; labels appear on Hover or Pause. */
function drawRoomLabelsHiRes(g: CanvasRenderingContext2D, s: Fight, pic: Picture, blind: boolean) {
  const showAll = Boolean(pic.paused);
  for (const b of [s.you, s.foe]) {
    if (b.side === 'foe' && blind) continue;
    for (const r of b.rooms) {
      const isHovered = pic.hover?.side === b.side && pic.hover.room === r.id;
      if (!showAll && !isHovered) continue;
      const k = getRoomRect(b.side, r);
      const label = ORGANS[r.id].name.toUpperCase();
      g.font = '800 9.5px system-ui, sans-serif';
      const tw = Math.ceil(g.measureText(label).width) + 8;
      const lx = k.x + 4;
      const ly = k.y + 4;
      g.fillStyle = isHovered ? 'rgba(21,18,16,0.92)' : 'rgba(21,18,16,0.72)';
      g.fillRect(lx, ly, tw, 13);
      if (isHovered) {
        g.strokeStyle = MINERAL.goldBright; g.lineWidth = 1;
        g.strokeRect(lx, ly, tw, 13);
      }
      g.fillStyle = isHovered ? MINERAL.goldSpec : MINERAL.boneLight;
      g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText(label, lx + 4, ly + 7);
    }
  }
}

export function drawFight(g: CanvasRenderingContext2D, s: Fight, pic: Picture) {
  // Update parallax scroll smoothly (halts when Mother Tallow's legs lose pulse!)
  if (scrollState.lastNow >= 0 && !pic.still) {
    const dt = pic.now - scrollState.lastNow;
    if (dt > 0 && dt < 0.25) {
      const legPulse = getRoom(s.you, 'legs').pulse;
      const speed = legPulse > 0 ? 12 + legPulse * 4.5 : 0;
      scrollState.dist = (scrollState.dist + dt * speed) % PX_W;
    }
  }
  scrollState.lastNow = pic.now;

  // --- PASS 1: Native 640x213 Pixel Framebuffer ---
  const buf = getSceneBuffer();
  const pg = buf.g;
  pg.imageSmoothingEnabled = false;
  pg.drawImage(pic.backdrop, 0, 0);

  const layers = BACKDROP_EXTRAS.get(pic.backdrop);
  if (layers) {
    const midOff = Math.floor(scrollState.dist * 0.25) % PX_W;
    pg.drawImage(layers.mid, -midOff, 0);
    if (midOff > 0) pg.drawImage(layers.mid, PX_W - midOff, 0);

    const gndOff = Math.floor(scrollState.dist) % PX_W;
    pg.drawImage(layers.ground, -gndOff, PX_GROUND - 6);
    if (gndOff > 0) pg.drawImage(layers.ground, PX_W - gndOff, PX_GROUND - 6);
  }

  // Drifting 1px ash embers across the dusk sky
  for (let i = 0; i < 22; i++) {
    const t = pic.still ? 0 : pic.now * (6 + (i % 4) * 3);
    const ex = Math.floor(((i * 47 + t) % (PX_W + 20)) - 10);
    const ey = Math.floor(14 + ((i * 29) % 162) + (pic.still ? 0 : Math.sin(pic.now + i) * 3));
    pg.fillStyle = i % 3 === 0 ? MINERAL.horizonGold : MINERAL.emberBright;
    pg.fillRect(ex, ey, 1, 1);
  }

  const blind = isBlind(s.you);
  for (const b of [s.you, s.foe]) {
    const bodyCv = pic.bodies[b.side];
    const rig = BODY_EXTRAS.get(bodyCv);

    pg.save();
    const struck = s.fx.reduce(
      (m, f) => (f.side === b.side && (f.kind === 'hit' || f.kind === 'heavy') ? Math.max(m, (0.24 - f.t) * (f.kind === 'heavy' ? 16 : 8)) : m),
      0,
    );
    const breathBob = !pic.still && getRoom(b, 'lungs').pulse > 0 ? Math.round(Math.sin(pic.now * 2.1 + (b.side === 'foe' ? 1.5 : 0)) * 0.8) : 0;
    const hitDx = !pic.still && struck > 0 ? Math.round((b.side === 'you' ? -1 : 1) * struck) : 0;
    if (hitDx !== 0 || breathBob !== 0) pg.translate(hitDx, breathBob);

    if (rig) drawPixelLegs(pg, b, rig, pic, true);
    pg.drawImage(bodyCv, 0, 0);

    const dark = b.side === 'foe' && blind;
    for (const r of b.rooms) drawPixelRoom(pg, b, r, pic, dark);
    drawPixelDoors(pg, b, pic, dark);
    if (!dark) drawPixelPeople(pg, b, pic);

    if (b.frenzy > 0) {
      pg.fillStyle = `rgba(227,73,59,${0.14 + 0.12 * (b.frenzy / Math.max(1, getFeedFrenzy(b)))})`;
      for (const r of b.rooms) {
        const k = pxRect(b.side, r);
        pg.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);
      }
    }

    if (!pic.still && s.fx.some((f) => f.side === b.side && f.kind === 'heavy' && f.t < 0.065)) {
      pg.fillStyle = 'rgba(250,242,220,0.28)';
      for (const r of b.rooms) {
        const k = pxRect(b.side, r);
        pg.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);
      }
    }

    if (rig) {
      pg.drawImage(rig.cutawayRim, 0, 0);
      drawPixelLegs(pg, b, rig, pic, false);
      drawHingedJaw(pg, b, rig, s, pic);
    }

    drawPixelScab(pg, b);
    pg.restore();
  }

  drawPixelShots(pg, s);
  drawPixelImpactDebris(pg, s, pic);

  // Cabin atmosphere edge vignette (choking oxblood, rot-starve smoke, frenzy heat)
  const rotStarve = getRotStarvesAt(s.you);
  if (s.you.breath < BREATH_CHOKE) {
    const p = pic.still ? 0.34 : 0.24 + 0.16 * Math.sin(pic.now * 6.5);
    pg.fillStyle = `rgba(173,43,36,${p})`;
    pg.fillRect(0, 0, PX_W, 6); pg.fillRect(0, PX_H - 6, PX_W, 6);
    pg.fillRect(0, 6, 8, PX_H - 12); pg.fillRect(PX_W - 8, 6, 8, PX_H - 12);
  } else if (s.you.breath < rotStarve) {
    pg.fillStyle = 'rgba(40,77,92,0.26)';
    pg.fillRect(0, 0, PX_W, 5); pg.fillRect(0, PX_H - 5, PX_W, 5);
    pg.fillRect(0, 5, 6, PX_H - 10);
  } else if (s.you.frenzy > 0) {
    const p = pic.still ? 0.22 : 0.16 + 0.1 * Math.sin(pic.now * 8);
    pg.fillStyle = `rgba(227,73,59,${p})`;
    pg.fillRect(0, 0, 6, PX_H);
    pg.fillRect(0, 0, PX_W / 2, 4);
  }

  // Subtle top/bottom frame shade
  pg.fillStyle = 'rgba(12,9,8,0.26)';
  pg.fillRect(0, 0, PX_W, 3);
  pg.fillRect(0, PX_H - 3, PX_W, 3);

  // --- PASS 2: Crisp 2x Nearest-Neighbor Blit to 1280x426 (+ pixel-snapped micro-shake) ---
  let sx = 0, sy = 0;
  if (!pic.still && pic.shake && pic.shake > 0.01) {
    const amp = pic.shake * 4;
    sx = Math.round(Math.sin(pic.now * 92) * amp);
    sy = Math.round(Math.cos(pic.now * 117) * amp * 0.65);
  }
  g.save();
  if (sx !== 0 || sy !== 0) {
    g.fillStyle = MINERAL.void;
    g.fillRect(0, 0, FIELD_W, FIELD_H);
  }
  g.imageSmoothingEnabled = false;
  g.drawImage(buf.cv, 0, 0, PX_W, PX_H, sx, sy, FIELD_W, FIELD_H);
  g.restore();

  // --- PASS 3: Hi-Res Tactical Telemetry & Text Overlays ---
  drawCrewNumbersHiRes(g, s.you, pic);
  drawHoverWalkPreviewHiRes(g, s.you, pic);
  drawRoomLabelsHiRes(g, s, pic, blind);
  drawEnemyIntentHiRes(g, s, pic, blind);
  drawTargetsAndAimHiRes(g, s, pic);

  // Crisp floating combat numbers
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const f of s.fx) {
    if (!f.text) continue;
    const m = hiMid(f.side, getRoom(s[f.side], f.room));
    const alpha = Math.min(1, (1.4 - f.t) * 2);
    g.globalAlpha = alpha;
    g.font = `800 ${f.kind === 'heavy' || f.kind === 'feed' ? 26 : f.kind === 'hit' ? 22 : 15}px system-ui, sans-serif`;
    const y = m.y - (pic.still ? 16 : 14 + f.t * 26);
    g.lineWidth = 4.5; g.strokeStyle = MINERAL.ink; g.strokeText(f.text, m.x, y);
    g.fillStyle = f.kind === 'miss'
      ? MINERAL.lungBright
      : f.kind === 'scab'
        ? MINERAL.boneLight
        : f.kind === 'feed'
          ? MINERAL.cropBright
          : f.kind === 'ticks'
            ? MINERAL.tickBright
            : MINERAL.bloodFlare;
    g.fillText(f.text, m.x, y);
    g.globalAlpha = 1;
  }

  // Unmistakable PAUSED ribbon
  if (pic.paused && !s.outcome) {
    const rw = 236, rh = 24, rx = FIELD_W / 2 - rw / 2 - 4, ry = 10;
    g.fillStyle = 'rgba(21,18,16,0.92)'; g.fillRect(rx, ry, rw, rh);
    g.strokeStyle = MINERAL.goldBright; g.lineWidth = 1.5; g.strokeRect(rx, ry, rw, rh);
    g.fillStyle = MINERAL.goldSpec;
    g.font = '800 11px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('◆  PAUSED · ORDERS ACTIVE  ◆', rx + rw / 2, ry + rh / 2 + 0.5);
  }
}
