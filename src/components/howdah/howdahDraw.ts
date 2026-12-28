/**
 * Howdah: 640x213 native pixel framebuffer (2x integer nearest-neighbor to 1280x426)
 * with Bayer-dithered IK limbs, continuous jagged bone-and-amber scab wards, cheek-hinged jaws,
 * unmistakable suffocation telemetry, and rim-anchored target/shot readouts.
 * Pure renderer: reads Fight state and never mutates simulation or RNG.
 */
import { BREATH_CHOKE, CREW_HP, DOOR_CHEW_TIME, ORGANS, ROT_SPREAD_AT, TICK_HP, TRADES, WEAPONS } from '../../utils/howdah/howdahDefs';
import type { OrganId, Side, WeaponId } from '../../utils/howdah/howdahDefs';
import {
  getDoor, getDoorChew, getDoors, getFeedFrenzy, getHitChance, getMaxScab, getRoom, getRotStarvesAt,
  getScabRegrow, isBlind, isCharged, isCrewed, isDoorClosed, getStationMasteryRank, isMasteryStation, getVents, isVentOpen } from '../../utils/howdah/howdahEngine';
import type { Beast, Fight, Room } from '../../utils/howdah/howdahEngine';
import {
  MINERAL, PALETTES, PX_CELL, PX_H, PX_SCALE, PX_W, fbm2D, hash2, inkAndRimCanvas, makePixelCanvas, quantizeCanvas,
} from './howdahPixel';
import { getCrewSprite, getOrganSprite, getShotSprite, getTickSprite, getUiIcon, shotKindFor } from './howdahSprites';
import type { OrganState } from './howdahSprites';
import {
  LEFT, PX_GROUND, PX_TOP, TOP, getRigSpec, getRoomRect, hasRoomCell, hiMid, pxMid, pxRect, resolveBeastBounds,
  resolveLegSockets, resolveSockets, rx, ry,
} from './howdahRigs';
import type { BeastBounds, BeastRigSpec, LegSocket, Point, SocketName } from './howdahRigs';
import { HowdahAnim } from './howdahAnim';

export const FIELD_W = PX_W * PX_SCALE; // 1280
export const FIELD_H = PX_H * PX_SCALE; // 720
export const CELL = PX_CELL * PX_SCALE; // 70
export { LEFT, TOP, getRoomRect };

const weaponTone = (id: WeaponId): { fill: string; glow: string; dark: string; tag: string } => {
  const def = WEAPONS[id];
  if (def.ticks) return { fill: MINERAL.tickMid, glow: MINERAL.tickBright, dark: MINERAL.tickDeep, tag: 'TICKS' };
  if (def.rot) return { fill: MINERAL.rotMid, glow: MINERAL.rotBright, dark: MINERAL.rotDeep, tag: 'ROT' };
  if (def.pierce) return { fill: MINERAL.bloodBright, glow: MINERAL.bloodFlare, dark: MINERAL.bloodDeep, tag: 'PIERCE' };
  return { fill: MINERAL.boneLight, glow: MINERAL.boneSpec, dark: MINERAL.umberDeep, tag: 'BONE' };
};

const ORGAN_BG: Record<OrganId, { pow: string; dim: string; glow: string }> = {
  heart:  { pow: '#784840', dim: '#36201d', glow: '#c9493e' },
  lungs:  { pow: '#4c6970', dim: '#243136', glow: '#6ba4b5' },
  scab:   { pow: '#7a6850', dim: '#362e24', glow: '#b89660' },
  gut:    { pow: '#7a593a', dim: '#36271a', glow: '#cc863b' },
  legs:   { pow: '#6e5645', dim: '#30251e', glow: '#a67a58' },
  crop:   { pow: '#4e6e52', dim: '#233325', glow: '#6eb074' },
  eye:    { pow: '#786446', dim: '#332b1f', glow: '#c79f52' },
  maw:    { pow: '#5c3c38', dim: '#291a18', glow: '#99433d' },
  throat: { pow: '#5c4b40', dim: '#29211c', glow: '#7d6454' },
};

interface BackdropLayers {
  mid: HTMLCanvasElement;
  ground: HTMLCanvasElement;
}

interface BakedLeg {
  thigh: HTMLCanvasElement;
  shin: HTMLCanvasElement;
  tcx: number;
  tcy: number;
  scx: number;
  scy: number;
  thighLen: number;
  shinLen: number;
}

interface BakedBeast {
  spec: BeastRigSpec;
  bounds: BeastBounds;
  sockets: Record<SocketName, Point>;
  legs: LegSocket[];
  bakedLegs: BakedLeg[];
  jaw: HTMLCanvasElement;
  jawPivotLocal: Point;
  cutawayRim: HTMLCanvasElement;
  roomFadeMask: HTMLCanvasElement;
}

const BACKDROP_EXTRAS = new WeakMap<HTMLCanvasElement, BackdropLayers>();
const BODY_EXTRAS = new WeakMap<HTMLCanvasElement, BakedBeast>();

let sceneBuffer: { cv: HTMLCanvasElement; g: CanvasRenderingContext2D } | null = null;
const getSceneBuffer = () => {
  if (!sceneBuffer) sceneBuffer = makePixelCanvas(PX_W, PX_H);
  return sceneBuffer;
};

let layerBuffer: { cv: HTMLCanvasElement; g: CanvasRenderingContext2D } | null = null;
const getLayerBuffer = () => {
  if (!layerBuffer) layerBuffer = makePixelCanvas(PX_W, PX_H);
  return layerBuffer;
};

/** Pre-bakes a soft alpha mask over the union of a beast's rooms so foreground layers fade cleanly there. */
function bakeRoomFadeMask(b: Beast): HTMLCanvasElement {
  const { cv, g } = makePixelCanvas(PX_W, PX_H);
  if (!b.rooms.length) return cv;
  const rects = b.rooms.map((r) => {
    const k = pxRect(b.side, r);
    return { x0: k.x, y0: k.y, x1: k.x + k.w, y1: k.y + k.h };
  });
  let minX = PX_W, minY = PX_H, maxX = 0, maxY = 0;
  for (const r of rects) {
    if (r.x0 < minX) minX = r.x0;
    if (r.y0 < minY) minY = r.y0;
    if (r.x1 > maxX) maxX = r.x1;
    if (r.y1 > maxY) maxY = r.y1;
  }
  const xStart = Math.max(0, minX - 3);
  const yStart = Math.max(0, minY - 3);
  const xEnd = Math.min(PX_W, maxX + 3);
  const yEnd = Math.min(PX_H, maxY + 3);
  const w = xEnd - xStart;
  const h = yEnd - yStart;
  if (w <= 0 || h <= 0) return cv;

  const img = g.createImageData(w, h);
  const data = img.data;
  const inUnion = (x: number, y: number): boolean => {
    for (const r of rects) {
      if (x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1) return true;
    }
    return false;
  };

  for (let y = yStart; y < yEnd; y++) {
    for (let x = xStart; x < xEnd; x++) {
      let alpha = 0;
      if (inUnion(x, y)) {
        const edge = !inUnion(x - 1, y) || !inUnion(x + 1, y) || !inUnion(x, y - 1) || !inUnion(x, y + 1);
        alpha = edge ? 215 : 255;
      } else {
        let minDist = 3;
        for (const r of rects) {
          const dx = x < r.x0 ? r.x0 - x : x >= r.x1 ? x - (r.x1 - 1) : 0;
          const dy = y < r.y0 ? r.y0 - y : y >= r.y1 ? y - (r.y1 - 1) : 0;
          const dist = Math.max(dx, dy);
          if (dist < minDist) minDist = dist;
          if (minDist === 1) break;
        }
        alpha = minDist === 1 ? 145 : minDist === 2 ? 70 : 0;
      }
      if (alpha === 0) continue;
      const idx = ((y - yStart) * w + (x - xStart)) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = alpha;
    }
  }
  g.putImageData(img, xStart, yStart);
  return cv;
}

/** Draws a beast-local overlay into a scratch canvas and attenuates it where it crosses room interiors. */
function drawFadedOverRooms(
  pg: CanvasRenderingContext2D,
  baked: BakedBeast,
  roomAlpha: number,
  drawFn: (lg: CanvasRenderingContext2D) => void,
) {
  const layer = getLayerBuffer();
  const lg = layer.g;
  lg.save();
  lg.globalCompositeOperation = 'source-over';
  lg.globalAlpha = 1;
  lg.imageSmoothingEnabled = false;
  lg.clearRect(0, 0, PX_W, PX_H);
  drawFn(lg);
  lg.globalCompositeOperation = 'destination-out';
  lg.globalAlpha = 1 - roomAlpha;
  lg.drawImage(baked.roomFadeMask, 0, 0);
  lg.restore();
  pg.drawImage(layer.cv, 0, 0);
}

let defaultAnim: HowdahAnim | null = null;
let defaultAnimFight: Fight | null = null;
const getDefaultAnim = (s: Fight) => {
  if (!defaultAnim) defaultAnim = new HowdahAnim();
  if (defaultAnimFight !== s) {
    defaultAnimFight = s;
    defaultAnim.reset(s);
  }
  return defaultAnim;
};

let scabWardCache: { intact: HTMLCanvasElement; growing: HTMLCanvasElement } | null = null;
/** Continuous jagged bone-and-amber curved ward (baked once at native pixel res, flipped for foe). */
function getScabWardSprites() {
  if (scabWardCache) return scabWardCache;
  const make = (growing: boolean) => {
    const w = 26, h = 98;
    const { cv, g } = makePixelCanvas(w, h);
    const curvePt = (t: number, xOff = 0) => {
      const u = 1 - t;
      const x = u * u * 4 + 2 * u * t * 22 + t * t * 4 + xOff;
      const y = 4 + t * (h - 8);
      return { x, y };
    };

    // Inner amber-brass sinew spine behind the bone plates
    g.lineCap = 'round';
    g.strokeStyle = growing ? MINERAL.brassDark : MINERAL.brassMid;
    g.lineWidth = growing ? 2 : 3.5;
    g.beginPath();
    for (let s = 0; s <= 20; s++) {
      const p = curvePt(s / 20, -1);
      if (s === 0) g.moveTo(p.x, p.y); else g.lineTo(p.x, p.y);
    }
    g.stroke();

    // 5 overlapping serrated bone carapace plates forming one unified ward
    const plates = 5;
    for (let i = 0; i < plates; i++) {
      const t0 = i / plates + 0.02;
      const t1 = (i + 1) / plates - 0.01;
      const tm = (t0 + t1) * 0.5;
      const p0 = curvePt(t0, 0);
      const pm = curvePt(tm, growing ? 1.5 : 3.2);
      const p1 = curvePt(t1, 0);
      const b0 = curvePt(t0, growing ? -2 : -3.2);
      const b1 = curvePt(t1, growing ? -2 : -3.2);

      g.fillStyle = growing ? MINERAL.boneDark : MINERAL.boneMid;
      g.beginPath();
      g.moveTo(b0.x, b0.y);
      g.lineTo(p0.x + 1, p0.y);
      g.lineTo(pm.x + 2, pm.y);
      g.lineTo(p1.x + 1, p1.y);
      g.lineTo(b1.x, b1.y);
      g.closePath();
      g.fill();

      // Lit ivory ridge along forward-facing outer spine
      if (!growing) {
        g.strokeStyle = MINERAL.boneSpec;
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(p0.x + 1, p0.y + 1);
        g.lineTo(pm.x + 1.5, pm.y);
        g.lineTo(p1.x + 0.5, p1.y - 1);
        g.stroke();
      }
      // Subtle dark plate seam between overlapping segments
      g.strokeStyle = MINERAL.ink;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(b1.x, b1.y);
      g.lineTo(p1.x + 1, p1.y);
      g.stroke();
    }

    quantizeCanvas(cv, PALETTES.bone, { dither: 20, grain: 14, seed: growing ? 73 : 37, alphaCutoff: 95 });
    inkAndRimCanvas(cv, { rimDir: 1, rimHex: growing ? MINERAL.goldBright : MINERAL.goldSpec });
    return cv;
  };
  scabWardCache = { intact: make(false), growing: make(true) };
  return scabWardCache;
}

/** Pre-bakes a Bayer-dithered thigh + shin/cloven-hoof pair sized to each leg's exact hip-to-ground drop. */
function bakeLegSprites(leg: LegSocket, idx: number, spec: BeastRigSpec, f: 1 | -1, seed: number): BakedLeg {
  const footRestY = PX_GROUND - (leg.isFar ? 3 : 1);
  const totalH = Math.max(26, footRestY - leg.hipY);
  const fore = idx >= 2;
  const slack = fore ? 1.02 + leg.kneeBend * 0.006 : 1.05 + leg.kneeBend * 0.015;
  const thighLen = Math.max(12, Math.round(totalH * 0.50 * slack));
  const shinLen = Math.max(12, Math.round(totalH * 0.52 * slack));

  // 1. Muscular tapered thigh
  const tw = leg.thighW + 10;
  const th = thighLen + 10;
  const tcx = Math.floor(tw / 2);
  const tcy = 5;
  const thighBuf = makePixelCanvas(tw, th);
  const tg = thighBuf.g;
  const topR = leg.thighW * 0.5;
  const botR = Math.max(2.5, (leg.shinW + 1) * 0.5);
  const tGrad = tg.createLinearGradient(tcx - f * topR, 0, tcx + f * topR, 0);
  tGrad.addColorStop(0, spec.shade);
  tGrad.addColorStop(0.55, leg.isFar ? spec.farLeg : spec.leg);
  tGrad.addColorStop(1, leg.isFar ? spec.leg : spec.edge);
  tg.fillStyle = tGrad;
  tg.beginPath();
  tg.arc(tcx, tcy, topR, Math.PI, 0);
  tg.lineTo(tcx + botR, tcy + thighLen);
  tg.arc(tcx, tcy + thighLen, botR, 0, Math.PI);
  tg.closePath();
  tg.fill();
  quantizeCanvas(thighBuf.cv, PALETTES[spec.palette], { dither: 22, grain: 18, seed, alphaCutoff: 110 });
  inkAndRimCanvas(thighBuf.cv, { rimDir: f, rimHex: leg.isFar ? spec.edge : spec.rim });

  // 2. Tapered shin + flared fetlock + cloven bone hoof
  const sw = Math.max(leg.shinW, leg.hoofW) + 14;
  const sh = shinLen + 10;
  const scx = Math.floor(sw / 2);
  const scy = 4;
  const shinBuf = makePixelCanvas(sw, sh);
  const sg = shinBuf.g;
  const sTopR = Math.max(2.2, leg.shinW * 0.48);
  const sBotR = Math.max(1.8, leg.shinW * 0.34);
  const sGrad = sg.createLinearGradient(scx - f * sTopR, 0, scx + f * sTopR, 0);
  sGrad.addColorStop(0, spec.shade);
  sGrad.addColorStop(0.55, leg.isFar ? spec.farLeg : spec.leg);
  sGrad.addColorStop(1, leg.isFar ? spec.leg : spec.edge);
  sg.fillStyle = sGrad;
  sg.beginPath();
  sg.arc(scx, scy, sTopR, Math.PI, 0);
  sg.lineTo(scx + sBotR, scy + shinLen - 3);
  sg.lineTo(scx - sBotR, scy + shinLen - 3);
  sg.closePath();
  sg.fill();

  // Sculpted cloven bone hoof anchored cleanly at y = scy + shinLen
  const hw = leg.hoofW;
  sg.fillStyle = leg.isFar ? spec.boneShade : spec.bone;
  sg.beginPath();
  sg.moveTo(scx - f * (hw * 0.35), scy + shinLen - 4);
  sg.lineTo(scx + f * (hw * 0.42), scy + shinLen - 4);
  sg.lineTo(scx + f * (hw * 0.65), scy + shinLen + 1);
  sg.lineTo(scx - f * (hw * 0.45), scy + shinLen + 1);
  sg.closePath();
  sg.fill();
  if (!leg.isFar) {
    sg.fillStyle = MINERAL.boneSpec;
    sg.fillRect(Math.round(scx + f * 1), scy + shinLen - 3, 2, 2);
  }
  quantizeCanvas(shinBuf.cv, PALETTES[spec.palette], { dither: 20, grain: 14, seed: seed + 7, alphaCutoff: 110 });
  inkAndRimCanvas(shinBuf.cv, { rimDir: f, rimHex: leg.isFar ? spec.edge : spec.rim });

  return { thigh: thighBuf.cv, shin: shinBuf.cv, tcx, tcy, scx, scy, thighLen, shinLen };
}

/** Bakes the 640x213 Bayer-dithered sky + eclipse plus seamless scrolling mid-ribs & ash plain. */
export function paintBackdrop(_scale: number): HTMLCanvasElement {
  const { cv, g } = makePixelCanvas(PX_W, PX_H);

  const sky = g.createLinearGradient(0, 0, 0, PX_GROUND);
  sky.addColorStop(0, MINERAL.void);
  sky.addColorStop(0.28, MINERAL.duskDeep);
  sky.addColorStop(0.62, MINERAL.duskMid);
  sky.addColorStop(0.86, MINERAL.emberMid);
  sky.addColorStop(1, MINERAL.horizonGold);
  g.fillStyle = sky;
  g.fillRect(0, 0, PX_W, PX_H);

  const bloom = g.createRadialGradient(355, PX_GROUND - 76, 14, 355, PX_GROUND - 66, 240);
  bloom.addColorStop(0, 'rgba(235,177,102,0.44)');
  bloom.addColorStop(0.48, 'rgba(138,62,34,0.18)');
  bloom.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = bloom;
  g.fillRect(0, 0, PX_W, PX_GROUND);

  for (let y = 14; y < PX_GROUND - 88; y += 2) {
    for (let x = 0; x < PX_W; x += 4) {
      const n = fbm2D(x * 0.014, y * 0.055, 31, 3);
      if (n > 0.62) {
        g.fillStyle = `rgba(18,10,12,${Math.min(0.45, (n - 0.6) * 1.4)})`;
        g.fillRect(x, y, 4, 2);
      }
    }
  }

  const mx = 355, my = PX_TOP - 8;
  const halo = g.createRadialGradient(mx, my, 8, mx, my, 42);
  halo.addColorStop(0, 'rgba(250,242,220,0.42)');
  halo.addColorStop(0.55, 'rgba(235,177,102,0.18)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = halo;
  g.fillRect(mx - 44, my - 44, 88, 88);

  quantizeCanvas(cv, PALETTES.sky, { dither: 30, alphaCutoff: 0 });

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

  const mid = makePixelCanvas(PX_W, PX_H);
  const mg = mid.g;
  mg.fillStyle = '#2d1714';
  mg.beginPath(); mg.moveTo(0, PX_GROUND);
  for (let x = 0; x <= PX_W; x += 4) {
    const a = (x / PX_W) * Math.PI * 2;
    const h = (PX_GROUND - 49) - 17 * Math.sin(a * 2 + 0.5) - 7 * Math.sin(a * 5 + 1.2) - 4 * Math.sin(a * 11);
    mg.lineTo(x, h);
  }
  mg.lineTo(PX_W, PX_GROUND);
  mg.closePath();
  mg.fill();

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

  mg.fillStyle = MINERAL.umberDeep;
  mg.beginPath(); mg.moveTo(0, PX_GROUND);
  for (let x = 0; x <= PX_W; x += 4) {
    const a = (x / PX_W) * Math.PI * 2;
    const h = (PX_GROUND - 22) - 9 * Math.sin(a * 3 + 2.1) - 4 * Math.sin(a * 7 + 0.4);
    mg.lineTo(x, h);
  }
  mg.lineTo(PX_W, PX_GROUND);
  mg.closePath();
  mg.fill();
  quantizeCanvas(mid.cv, PALETTES.sky, { dither: 18, alphaCutoff: 120 });

  const gnd = makePixelCanvas(PX_W, PX_H - PX_GROUND + 6);
  const gg = gnd.g;
  const gh = gnd.cv.height;
  const gGrad = gg.createLinearGradient(0, 6, 0, gh);
  gGrad.addColorStop(0, MINERAL.umberMid);
  gGrad.addColorStop(0.28, MINERAL.umberDeep);
  gGrad.addColorStop(1, MINERAL.void);
  gg.fillStyle = gGrad;
  gg.fillRect(0, 6, PX_W, gh - 6);
  for (let x = 0; x < PX_W; x += 2) {
    const bump = hash2(x, 7, 13) > 0.72 ? 4 : 5;
    gg.fillStyle = MINERAL.emberDark;
    gg.fillRect(x, bump, 2, 2);
  }
  for (let i = 0; i < 96; i++) {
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

/** Bakes a beast body, Bayer-dithered IK limb segments, cheek-hinged jaw, and cutaway bone rim. */
export function paintBody(b: Beast, _scale: number): HTMLCanvasElement {
  const { cv, g } = makePixelCanvas(PX_W, PX_H);
  const spec = getRigSpec(b);
  const bounds = resolveBeastBounds(b);
  const sockets = resolveSockets(b, bounds);
  const legs = resolveLegSockets(b, spec, bounds);
  const f = b.side === 'you' ? 1 : -1;
  const eye = pxRect(b.side, getRoom(b, 'eye'));
  const maw = pxRect(b.side, getRoom(b, 'maw'));
  const hasCrop = b.rooms.some((r) => r.id === 'crop');
  const grafts = new Set(b.def.grafts ?? []);
  const seed = b.name.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 17);

  const { rearX, browX, bellyY } = bounds;
  const snoutX = browX + f * spec.snoutReach;
  const shoulderX = rearX + (browX - rearX) * 0.56;
  const neckX = browX - f * 30;
  const backY = PX_TOP - 9;

  // 1. Tail
  g.lineCap = 'round';
  if (spec.tail === 'bob') {
    g.fillStyle = spec.body;
    g.beginPath(); g.arc(rearX - f * 9, ry(1.3), 10, 0, Math.PI * 2); g.fill();
    g.fillStyle = spec.bone;
    g.beginPath(); g.arc(rearX - f * 11, ry(1.26), 6, 0, Math.PI * 2); g.fill();
  } else {
    const tReach = b.side === 'you' ? spec.tailReach : Math.min(spec.tailReach, 18);
    g.strokeStyle = spec.edge; g.lineWidth = 8;
    g.beginPath();
    g.moveTo(rearX + f * 3, ry(1.32));
    g.bezierCurveTo(rearX - f * (tReach * 0.55), ry(1.06), rearX - f * (tReach * 0.96), ry(1.85), rearX - f * tReach, ry(2.58));
    g.stroke();
    g.strokeStyle = spec.body; g.lineWidth = 5; g.stroke();
    g.fillStyle = spec.bone;
    g.beginPath(); g.ellipse(rearX - f * tReach, ry(2.6), 5, 3, f * 0.4, 0, Math.PI * 2); g.fill();
  }

  // 2. Dorsal Structure
  const sp0 = Math.min(rearX + f * 24, browX - f * 34);
  const sp1 = Math.max(rearX + f * 24, browX - f * 34);
  const spMid = (sp0 + sp1) / 2;

  switch (spec.dorsal) {
    case 'howdah_shrine': {
      const hx0 = rx('you', 2.0), hx1 = rx('you', 5.55), hy = PX_TOP - 8;
      g.fillStyle = MINERAL.bloodMid;
      g.beginPath();
      g.moveTo(hx0 + 3, hy - 18); g.quadraticCurveTo(hx0 - 15, hy - 25, hx0 - 33, hy - 13);
      g.lineTo(hx0 - 22, hy - 10); g.lineTo(hx0 - 29, hy - 5); g.quadraticCurveTo(hx0 - 11, hy - 12, hx0 + 3, hy - 7);
      g.closePath(); g.fill();
      g.fillStyle = MINERAL.bloodDark; g.fillRect(hx0 - 16, hy - 14, 14, 4);

      g.fillStyle = MINERAL.umberDeep;
      g.fillRect(hx0 + 5, hy - 20, hx1 - hx0 - 10, 22);
      for (let wi = 0; wi < 4; wi++) {
        const wx = hx0 + 16 + wi * 28;
        g.fillStyle = MINERAL.brassDark; g.fillRect(wx - 5, hy - 16, 10, 11);
        g.fillStyle = MINERAL.goldBright; g.fillRect(wx - 3, hy - 14, 6, 8);
        g.fillStyle = MINERAL.goldSpec; g.fillRect(wx - 1, hy - 13, 2, 5);
      }
      g.fillStyle = MINERAL.umberLight;
      for (const post of [hx0 + 5, hx0 + 42, hx1 - 42, hx1 - 5]) g.fillRect(post - 2, hy - 22, 4, 24);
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
      g.fillStyle = MINERAL.brassMid; g.fillRect(hx1 + 3, hy - 14, 1, 10);
      g.fillStyle = MINERAL.goldSpec; g.fillRect(hx1 + 2, hy - 4, 3, 3);
      break;
    }
    case 'carapace': {
      for (let i = 0; i < 4; i++) {
        const cx = sp0 + 12 + i * 32;
        g.fillStyle = spec.edge; g.beginPath(); g.roundRect(cx - 16, backY - 12, 34, 18, 6); g.fill();
        g.fillStyle = spec.bone; g.fillRect(cx - 8, backY - 8, 18, 3);
      }
      break;
    }
    case 'brood_sacs': {
      for (let i = 0; i < 6; i++) {
        const cx = sp0 + 8 + i * 23;
        const r = 7 + (i % 2) * 3;
        g.fillStyle = spec.edge; g.beginPath(); g.arc(cx, backY - 2, r, 0, Math.PI * 2); g.fill();
        g.fillStyle = spec.accent; g.beginPath(); g.arc(cx - f, backY - 4, r * 0.58, 0, Math.PI * 2); g.fill();
        g.fillStyle = MINERAL.tickBright; g.fillRect(Math.round(cx - f * 2), Math.round(backY - 6), 2, 2);
      }
      break;
    }
    case 'fungal_caps': {
      for (let i = 0; i < 4; i++) {
        const cx = sp0 + 16 + i * 32;
        g.fillStyle = spec.edge; g.beginPath(); g.ellipse(cx, backY - 3 - (i % 2) * 3, 18, 8, 0, Math.PI, Math.PI * 2); g.fill();
        g.fillStyle = spec.accent; g.fillRect(cx - 6, backY - 7, 3, 2); g.fillRect(cx + 3, backY - 8, 3, 2);
      }
      break;
    }
    case 'sovereign_crest': {
      const { x: hx, y: hy } = sockets.crown;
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
      g.fillStyle = spec.bone;
      for (let i = 0; i < 6; i++) {
        const sx = sp0 + 8 + i * 23;
        const sh = 16 + (i === 2 || i === 3 ? 9 : (i % 2) * 5);
        g.beginPath(); g.moveTo(sx - 4, backY + 2); g.lineTo(sx - f * 6, backY - sh); g.lineTo(sx + 4, backY + 2); g.closePath(); g.fill();
      }
      break;
    }
    case 'sprinter_ridge': {
      g.fillStyle = spec.edge;
      g.beginPath();
      g.moveTo(sp0, backY + 8); g.quadraticCurveTo(spMid, backY - 10, sp1, backY + 5);
      g.lineTo(sp1, backY + 14); g.lineTo(sp0, backY + 14); g.closePath(); g.fill();
      break;
    }
    case 'bone_ribs': {
      for (let i = 0; i < 6; i++) {
        const sx = sp0 + 8 + i * 22;
        const sh = 12 + (i % 2) * 7;
        g.fillStyle = spec.bone;
        g.beginPath();
        g.moveTo(sx - 4, backY + 4);
        g.quadraticCurveTo(sx - f * 2, backY - sh * 0.55, sx - f * 8, backY - sh);
        g.quadraticCurveTo(sx + f * 2, backY - sh * 0.4, sx + 4, backY + 4);
        g.closePath(); g.fill();
      }
      break;
    }
  }

  // 3. Sculpted Species-Specific Torso Envelope + Extended Upper Snout & Cheek Recess
  const traceTorso = () => {
    const rX = rearX - f * (spec.style === 'hare' ? 16 : spec.style === 'caulk' ? 14 : 12);
    const sTop = PX_TOP - spec.hunchHeight;
    const headTop = eye.y - (spec.style === 'sovereign' ? 10 : 7);
    const chestMidX = b.side === 'you' ? rx('you', 5.3) : rx('foe', 1.85);
    const chestMidY = (hasCrop && b.side === 'foe' ? ry(3) + 6 : maw.y + maw.h) + spec.dewlapDrop;
    const rumpLowY = b.side === 'you' ? bellyY + 2 : ry(2) + 11;

    g.beginPath();
    g.moveTo(rX, ry(1.32) - spec.croupLift * 0.4);
    g.bezierCurveTo(rX - f * 6, PX_TOP + 6 - spec.croupLift, rearX + f * 30, sTop - 4 - spec.croupLift * 0.35, shoulderX, sTop);
    g.bezierCurveTo(shoulderX + f * 38, sTop + spec.neckDip, neckX - f * 12, headTop + 4 + spec.neckDip * 0.6, browX - f * 17, headTop);
    g.quadraticCurveTo(browX + f * 7, headTop - 2, snoutX, eye.y + eye.h * spec.snoutTaper);
    g.lineTo(snoutX - f * 1, maw.y + 10);
    g.lineTo(browX - f * 1, maw.y + maw.h * 0.46);
    g.lineTo(browX - f * 1, maw.y + maw.h + 5);
    g.quadraticCurveTo(neckX, chestMidY, chestMidX, chestMidY);
    g.bezierCurveTo(
      b.side === 'you' ? rx('you', 4.55) : rx('foe', 2.45), bellyY + 6 + (spec.style === 'sump' || spec.style === 'hive' ? 4 : 0),
      rearX + f * 48, bellyY + 4,
      rearX + f * 5, rumpLowY,
    );
    g.quadraticCurveTo(rX - f * 7, rumpLowY - 6, rX, ry(1.32) - spec.croupLift * 0.4);
    g.closePath();
  };

  traceTorso();
  const vol = g.createLinearGradient(0, PX_TOP - 12, 0, bellyY + 10);
  vol.addColorStop(0, spec.edge);
  vol.addColorStop(0.28, spec.body);
  vol.addColorStop(0.74, spec.mid);
  vol.addColorStop(1, spec.shade);
  g.fillStyle = vol;
  g.fill();

  g.save();
  traceTorso();
  g.clip();
  const rimGrad = g.createLinearGradient(snoutX, 0, snoutX - f * 65, 0);
  rimGrad.addColorStop(0, `${spec.rim}88`);
  rimGrad.addColorStop(0.4, `${spec.rim}22`);
  rimGrad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rimGrad;
  g.fillRect(0, 0, PX_W, PX_H);

  g.strokeStyle = spec.shade; g.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const x0 = rearX + f * (14 + i * 36);
    g.beginPath(); g.moveTo(x0, PX_TOP - 8); g.quadraticCurveTo(x0 - f * 9, ry(1.5), x0 + f * 4, bellyY + 8); g.stroke();
  }
  if (spec.style === 'tallow') {
    for (const sx of [rx('you', 2.02), rx('you', 5.02)]) {
      g.strokeStyle = MINERAL.umberDeep; g.lineWidth = 4;
      g.beginPath(); g.moveTo(sx, PX_TOP - 10); g.lineTo(sx - 5, bellyY + 10); g.stroke();
      g.strokeStyle = MINERAL.goldBright; g.lineWidth = 1; g.stroke();
    }
  } else if (spec.style === 'sovereign') {
    // Bone funeral mask plating over The Pale Sovereign's snout & brow
    g.fillStyle = MINERAL.boneSpec;
    g.beginPath();
    g.moveTo(browX - f * 12, eye.y - 8);
    g.lineTo(snoutX, eye.y + eye.h * spec.snoutTaper);
    g.lineTo(snoutX - f * 2, maw.y + 9);
    g.lineTo(browX - f * 4, maw.y + 4);
    g.closePath();
    g.fill();
    g.strokeStyle = MINERAL.goldBright; g.lineWidth = 1;
    g.beginPath(); g.moveTo(browX - f * 10, eye.y - 5); g.lineTo(snoutX - f * 2, eye.y + 8); g.stroke();
  } else if (spec.style === 'sump') {
    // Swollen bile boils under The Sump's hanging dewlap
    for (let i = 0; i < 4; i++) {
      const bx = neckX + f * (i * 8 - 10);
      const by = maw.y + maw.h + 11 + (i % 2) * 3;
      g.fillStyle = MINERAL.rotDark; g.beginPath(); g.arc(bx, by, 4, 0, Math.PI * 2); g.fill();
      g.fillStyle = MINERAL.rotBright; g.fillRect(Math.round(bx - 1), Math.round(by - 1), 2, 1);
    }
  } else if (spec.style === 'hive') {
    // Glowing magenta brood-veins across The Hive-Sow's belly
    g.strokeStyle = MINERAL.tickMid; g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(rearX + f * 30, bellyY + 2);
    g.quadraticCurveTo(shoulderX, bellyY + 8, neckX, maw.y + maw.h + 12);
    g.stroke();
  }
  g.restore();

  // 4. Horns / Ears / Antlers
  const drawHorn = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, baseW: number, col: string) => {
    g.lineCap = 'round';
    g.strokeStyle = spec.boneShade; g.lineWidth = baseW;
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke();
    g.strokeStyle = col; g.lineWidth = Math.max(1.5, baseW * 0.55);
    g.beginPath(); g.moveTo(x0 + f * 0.5, y0 - 0.5); g.quadraticCurveTo(cx + f * 0.5, cy - 0.5, x1, y1); g.stroke();
  };
  if (spec.horn === 'hare_ears') {
    drawHorn(eye.x + eye.w * 0.45, eye.y - 5, eye.x + eye.w * 0.45 - f * 14, eye.y - 29, eye.x + eye.w * 0.45 - f * 38, eye.y - 29, 5, spec.edge);
    drawHorn(eye.x + eye.w * 0.3, eye.y - 5, eye.x + eye.w * 0.3 - f * 17, eye.y - 24, eye.x + eye.w * 0.3 - f * 39, eye.y - 22, 4, spec.bone);
  } else if (spec.horn === 'crown_antlers') {
    drawHorn(eye.x + eye.w * 0.5, eye.y - 6, eye.x + eye.w * 0.5 + f * 6, eye.y - 28, browX + f * 11, eye.y - 33, 4.5, spec.bone);
    drawHorn(eye.x + eye.w * 0.32, eye.y - 6, eye.x + eye.w * 0.32 - f * 3, eye.y - 26, browX - f * 4, eye.y - 30, 3.5, spec.accent);
    drawHorn(eye.x + eye.w * 0.16, eye.y - 5, eye.x + eye.w * 0.16 - f * 9, eye.y - 22, browX - f * 15, eye.y - 25, 3, spec.bone);
  } else if (spec.horn === 'battering') {
    drawHorn(eye.x + eye.w * 0.5, eye.y - 5, browX + f * 10, eye.y - 18, browX + f * 14, eye.y - 7, 6, spec.bone);
  } else {
    drawHorn(eye.x + eye.w * 0.52, eye.y - 6, eye.x + eye.w * 0.52 + f * 3, eye.y - 24, browX + f * 11, eye.y - 27, 4.5, spec.bone);
    drawHorn(eye.x + eye.w * 0.28, eye.y - 6, eye.x + eye.w * 0.28 - f * 5, eye.y - 20, browX - f * 5, eye.y - 22, 3, spec.boneShade);
  }

  // 5. Outer Eye Socket, Upper Tusks & Socket-Driven Grafts
  const skX = browX + f * 5, skY = eye.y + 11;
  g.fillStyle = MINERAL.ink; g.beginPath(); g.ellipse(skX, skY, 4.5, 3, f * -0.15, 0, Math.PI * 2); g.fill();
  g.fillStyle = spec.eyeGlow; g.fillRect(Math.round(skX - 1), Math.round(skY - 1), 3, 2);
  const fangCol = grafts.has('black_maw') ? MINERAL.umberDeep : spec.bone;
  g.fillStyle = fangCol;
  g.beginPath(); g.moveTo(browX + f * 5, maw.y + 8); g.lineTo(browX + f * 10, maw.y + 15); g.lineTo(browX + f * 4, maw.y + 12); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(browX + f * 9, maw.y + 9); g.lineTo(browX + f * 14, maw.y + 14); g.lineTo(browX + f * 8, maw.y + 12); g.closePath(); g.fill();

  if (grafts.size > 0) {
    const drawPixelSutures = (sx: number, sy: number, ex: number, ey: number, count: number) => {
      g.fillStyle = MINERAL.boneSpec;
      for (let i = 0; i <= count; i++) {
        const t = i / Math.max(1, count);
        const mx = Math.round(sx + (ex - sx) * t);
        const my = Math.round(sy + (ey - sy) * t);
        g.fillRect(mx, my - 1, 1, 3);
      }
    };
    if (grafts.has('ossified_hide')) {
      const b0 = sockets.dorsalBack;
      for (let i = 0; i < 3; i++) {
        const x0 = Math.round(b0.x + f * (i * 38) - 13);
        g.fillStyle = MINERAL.boneLight; g.fillRect(x0, b0.y - 4, 26, 8);
        g.fillStyle = MINERAL.boneSpec; g.fillRect(x0 + 2, b0.y - 3, 22, 2);
        drawPixelSutures(x0 + 3, b0.y + 4, x0 + 23, b0.y + 4, 4);
      }
    }
    if (grafts.has('spine_sac')) {
      const b0 = sockets.dorsalBack;
      for (let i = 0; i < 6; i++) {
        const sx = b0.x + f * (i * 17);
        g.fillStyle = MINERAL.boneSpec;
        g.beginPath(); g.moveTo(sx - 2, b0.y + 1); g.lineTo(sx - f * 9, b0.y - 17 - (i % 2) * 4); g.lineTo(sx + 2, b0.y + 1); g.closePath(); g.fill();
      }
    }
    if (grafts.has('brood_sac')) {
      const m0 = sockets.dorsalMid;
      for (let i = 0; i < 4; i++) {
        const bx = m0.x + f * (i * 18 - 18);
        g.fillStyle = MINERAL.tickDark; g.beginPath(); g.arc(bx, m0.y - 1, 5.5, 0, Math.PI * 2); g.fill();
        g.fillStyle = MINERAL.tickBright; g.fillRect(Math.round(bx - 1), Math.round(m0.y - 3), 2, 2);
      }
      drawPixelSutures(m0.x - 22, m0.y + 4, m0.x + 28, m0.y + 4, 5);
    }
    if (grafts.has('rotting_furnace')) {
      const bl = sockets.belly;
      for (let i = -1; i <= 1; i++) {
        const vx = bl.x + i * 38;
        g.fillStyle = MINERAL.rotDark; g.beginPath(); g.arc(vx, bl.y, 5, 0, Math.PI * 2); g.fill();
        g.fillStyle = MINERAL.rotBright; g.fillRect(Math.round(vx - 1), Math.round(bl.y - 1), 2, 2);
      }
    }
    if (grafts.has('twin_heart')) {
      const bl = sockets.belly;
      g.strokeStyle = MINERAL.bloodBright; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(bl.x - f * 30, bl.y + 1); g.quadraticCurveTo(bl.x, bl.y + 8, bl.x + f * 34, bl.y - 1); g.stroke();
      drawPixelSutures(bl.x - f * 24, bl.y + 3, bl.x + f * 28, bl.y + 2, 6);
    }
    if (grafts.has('tallow_gland')) {
      const ts = sockets.throatSac;
      g.fillStyle = MINERAL.boneLight;
      for (let i = -1; i <= 1; i++) {
        g.beginPath(); g.ellipse(ts.x + i * 6, ts.y + 2, 2.5, 5, 0, 0, Math.PI * 2); g.fill();
      }
    }
    if (grafts.has('bile_bladder')) {
      const ts = sockets.throatSac;
      g.fillStyle = MINERAL.rotMid; g.beginPath(); g.ellipse(ts.x, ts.y + 1, 12, 5.5, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = MINERAL.rotBright; g.fillRect(Math.round(ts.x - 3), Math.round(ts.y - 1), 4, 2);
      drawPixelSutures(ts.x - 9, ts.y - 3, ts.x + 9, ts.y - 3, 4);
    }
    if (grafts.has('blood_crop')) {
      const rb = sockets.rumpTwin;
      g.fillStyle = MINERAL.bloodMid; g.beginPath(); g.arc(rb.x - f * 4, rb.y + 14, 6.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = MINERAL.bloodFlare; g.fillRect(Math.round(rb.x - f * 5), rb.y + 12, 2, 2);
      drawPixelSutures(rb.x - f * 8, rb.y + 9, rb.x, rb.y + 9, 3);
    }
    if (grafts.has('stalk_eyes') || grafts.has('needle_eye')) {
      const bs = sockets.browStalk;
      g.strokeStyle = spec.edge; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(bs.x, bs.y); g.quadraticCurveTo(bs.x + f * 6, bs.y - 12, bs.x + f * 12, bs.y - 14); g.stroke();
      g.fillStyle = grafts.has('needle_eye') ? MINERAL.bloodBright : MINERAL.goldSpec;
      g.beginPath(); g.arc(bs.x + f * 13, bs.y - 14, 3.8, 0, Math.PI * 2); g.fill();
      g.fillStyle = MINERAL.ink; g.fillRect(Math.round(bs.x + f * 14), bs.y - 15, 1, 2);
    }
    if (grafts.has('parasite_twin')) {
      const rt = sockets.rumpTwin;
      g.fillStyle = MINERAL.boneLight; g.beginPath(); g.arc(rt.x, rt.y, 6.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = MINERAL.ink; g.fillRect(Math.round(rt.x + f * 2), rt.y - 1, 2, 2);
      drawPixelSutures(rt.x - 4, rt.y + 5, rt.x + 4, rt.y + 5, 3);
    }
  }

  quantizeCanvas(cv, PALETTES[spec.palette], { dither: 28, grain: 22, grainScale: 0.19, seed, alphaCutoff: 110 });
  inkAndRimCanvas(cv, { rimDir: f as -1 | 1, rimHex: spec.rim, underHex: spec.shade });

  // 6. Cheek-Rooted Hinged Lower Mandible (heavier jaw line + 3 staggered tusks)
  const jawBuf = makePixelCanvas(34, 24);
  const jg = jawBuf.g;
  const jOx = f > 0 ? 7 : 27;
  const jOy = 8;
  const jawGrad = jg.createLinearGradient(0, jOy - 2, 0, jOy + 12);
  jawGrad.addColorStop(0, spec.body);
  jawGrad.addColorStop(0.6, spec.mid);
  jawGrad.addColorStop(1, spec.shade);
  jg.fillStyle = jawGrad;
  jg.beginPath();
  jg.moveTo(jOx - f * 3, jOy - 2);
  jg.lineTo(jOx + f * 16, jOy + 1);
  jg.lineTo(jOx + f * 18, jOy + 6);
  jg.quadraticCurveTo(jOx + f * 11, jOy + 12, jOx - f * 2, jOy + 10);
  jg.closePath();
  jg.fill();

  jg.fillStyle = fangCol;
  jg.beginPath(); jg.moveTo(jOx + f * 5, jOy); jg.lineTo(jOx + f * 8, jOy - 5); jg.lineTo(jOx + f * 10, jOy + 1); g.closePath(); jg.fill();
  jg.beginPath(); jg.moveTo(jOx + f * 10, jOy + 1); jg.lineTo(jOx + f * 13, jOy - 3); jg.lineTo(jOx + f * 14, jOy + 2); g.closePath(); jg.fill();
  jg.beginPath(); jg.moveTo(jOx + f * 14, jOy + 1); jg.lineTo(jOx + f * 18, jOy - 4); jg.lineTo(jOx + f * 17, jOy + 3); g.closePath(); jg.fill();
  quantizeCanvas(jawBuf.cv, PALETTES[spec.palette], { dither: 18, grain: 14, seed: seed + 5, alphaCutoff: 110 });
  inkAndRimCanvas(jawBuf.cv, { rimDir: f as -1 | 1, rimHex: spec.rim, underHex: spec.shade });

  // 7. Pre-baked Bayer-Dithered IK Legs
  const bakedLegs = legs.map((leg, i) => bakeLegSprites(leg, i, spec, f as 1 | -1, seed + 101 + i * 19));

  // 8. Foreground Bone-Septa Cutaway Rim
  const rimBuf = makePixelCanvas(PX_W, PX_H);
  const rg = rimBuf.g;
  rg.fillStyle = spec.fleshRim;
  for (const r of b.rooms) {
    const k = pxRect(b.side, r);
    for (let cx = r.x; cx < r.x + r.w; cx++) {
      const x0 = rx(b.side, cx);
      if (!hasRoomCell(b, cx, r.y - 1)) rg.fillRect(x0 - 2, k.y - 4, PX_CELL + 4, 4);
      if (!hasRoomCell(b, cx, r.y + r.h)) rg.fillRect(x0 - 2, k.y + k.h, PX_CELL + 4, 4);
    }
    for (let cy = r.y; cy < r.y + r.h; cy++) {
      const y0 = ry(cy);
      if (!hasRoomCell(b, r.x - 1, cy)) rg.fillRect(k.x - 4, y0 - 2, 4, PX_CELL + 4);
      if (!hasRoomCell(b, r.x + r.w, cy)) rg.fillRect(k.x + k.w, y0 - 2, 4, PX_CELL + 4);
    }
  }
  for (const r of b.rooms) {
    const k = pxRect(b.side, r);
    for (let cx = r.x; cx < r.x + r.w; cx++) {
      const midX = rx(b.side, cx + 0.5);
      if (!hasRoomCell(b, cx, r.y - 1)) {
        rg.fillStyle = spec.bone;
        rg.beginPath(); rg.ellipse(midX, k.y - 3, 4, 2.5, 0, 0, Math.PI * 2); rg.fill();
      }
      if (!hasRoomCell(b, cx, r.y + r.h)) {
        rg.fillStyle = spec.boneShade;
        rg.beginPath(); rg.ellipse(midX, k.y + k.h + 3, 3.8, 2.2, 0, 0, Math.PI * 2); rg.fill();
      }
    }
  }
  quantizeCanvas(rimBuf.cv, PALETTES[spec.palette], { dither: 14, alphaCutoff: 110 });
  inkAndRimCanvas(rimBuf.cv, { ink: MINERAL.ink });

  const roomFadeMask = bakeRoomFadeMask(b);
  BODY_EXTRAS.set(cv, {
    spec,
    bounds,
    sockets,
    legs,
    bakedLegs,
    jaw: jawBuf.cv,
    jawPivotLocal: { x: jOx, y: jOy },
    cutawayRim: rimBuf.cv,
    roomFadeMask,
  });
  return cv;
}

export interface Picture {
  now: number;
  still: boolean;
  paused?: boolean;
  shake?: number;
  selected: number | readonly number[] | null;
  aiming: number | null;
  hover: { side: Side; room: OrganId } | null;
  hoverDoor?: string | null;
  hoverVent?: OrganId | null;
  showVents?: boolean;
  backdrop: HTMLCanvasElement;
  bodies: Record<Side, HTMLCanvasElement>;
  anim?: HowdahAnim;
}

/** 2-bone analytic IK limbs using baked Bayer-dithered pixel segments (zero floating knees or smooth strokes). */
function drawPixelLegs(g: CanvasRenderingContext2D, b: Beast, baked: BakedBeast, pic: Picture, farPass: boolean) {
  const { bounds, legs, bakedLegs } = baked;
  const f = b.side === 'you' ? 1 : -1;
  const lame = getRoom(b, 'legs').pulse === 0;

  if (farPass) {
    const shL = bounds.minX - 6;
    const shR = bounds.maxX + 6;
    g.fillStyle = 'rgba(12,9,8,0.68)';
    g.beginPath();
    g.ellipse((shL + shR) / 2, PX_GROUND + 2, (shR - shL) / 2, 4, 0, 0, Math.PI * 2);
    g.fill();
  }

  legs.forEach((leg, i) => {
    if (leg.isFar !== farPass) return;
    const bl = bakedLegs[i];
    const groundStopped = Boolean(pic.anim?.groundStopped);
    const paceScale = b.side === 'foe' && groundStopped ? 0.22 : 1;
    const phase = pic.now * leg.strideFreq * (paceScale < 1 ? 0.55 : 1) + leg.phaseOffset;
    const swing = pic.still || lame ? 0 : Math.sin(phase) * leg.strideAmp * paceScale;
    const lift = pic.still || lame ? 0 : Math.max(0, -Math.cos(phase)) * 2.5 * paceScale;
    const footX = leg.hipX + swing + (leg.isFar ? f * 2 : 0);
    const footY = PX_GROUND - (leg.isFar ? 3 : 1) - lift;

    const dx = footX - leg.hipX;
    const dy = footY - leg.hipY;
    const maxReach = bl.thighLen + bl.shinLen - 0.5;
    const dist = Math.min(maxReach, Math.max(4, Math.hypot(dx, dy)));
    const a = (bl.thighLen * bl.thighLen - bl.shinLen * bl.shinLen + dist * dist) / (2 * dist);
    const h = Math.sqrt(Math.max(0, bl.thighLen * bl.thighLen - a * a));
    const midX = leg.hipX + (dx * a) / dist;
    const midY = leg.hipY + (dy * a) / dist;
    // Hindlegs bend backward into an anatomical hock; forelegs bend subtly forward
    const bendSign = i < 2 ? 1 : -1;
    const kneeX = midX + ((-f * dy) / dist) * h * bendSign;
    const kneeY = midY + ((f * dx) / dist) * h * bendSign;

    const thighAng = Math.atan2(kneeY - leg.hipY, kneeX - leg.hipX) - Math.PI / 2;
    const shinAng = Math.atan2(footY - kneeY, footX - kneeX) - Math.PI / 2;

    g.save();
    g.translate(Math.round(leg.hipX), Math.round(leg.hipY));
    g.rotate(thighAng);
    g.drawImage(bl.thigh, -bl.tcx, -bl.tcy);
    g.restore();

    g.save();
    g.translate(Math.round(kneeX), Math.round(kneeY));
    g.rotate(shinAng);
    g.drawImage(bl.shin, -bl.scx, -bl.scy);
    g.restore();

    if (!pic.still && !lame && lift < 0.4) {
      const dustX = Math.round(footX - f * (4 + ((pic.now * 16 + i * 7) % 8)));
      g.fillStyle = MINERAL.umberLight;
      g.fillRect(dustX, PX_GROUND - 1, 2, 1);
    }
  });
}

function drawEmitters(g: CanvasRenderingContext2D, b: Beast, baked: BakedBeast, pic: Picture) {
  const f = b.side === 'you' ? 1 : -1;
  for (let ei = 0; ei < baked.spec.emitters.length; ei++) {
    const em = baked.spec.emitters[ei];
    const base = baked.sockets[em.anchor];
    for (let i = 0; i < em.count; i++) {
      const cycle = ((pic.still ? 0.35 : pic.now * 0.42) + i / em.count + ei * 0.27) % 1;
      const seed = (ei * 31 + i * 17) | 0;
      const sx = Math.round(
        base.x + em.offsetX * f + (hash2(seed, 1, 9) - 0.5) * em.spread + (pic.still ? 0 : Math.sin(pic.now * 2 + i) * em.drift),
      );
      const sy = Math.round(base.y + em.offsetY - cycle * em.rise * 2.2);
      g.fillStyle = em.altColor && i % 2 === 1 ? em.altColor : em.color;
      g.globalAlpha = Math.max(0.15, 1 - Math.abs(cycle - 0.45) * 1.6);
      g.fillRect(sx, sy, em.size, em.size);
    }
  }
  g.globalAlpha = 1;
}

/** Cheek-hinged mandible with tapered internal gullet glow & drifting weapon embers during wind-up. */
function drawHingedJaw(g: CanvasRenderingContext2D, b: Beast, baked: BakedBeast, s: Fight, pic: Picture) {
  const f = b.side === 'you' ? 1 : -1;
  const pivot = baked.sockets.jawPivot;
  const maxCharge = b.weapons.reduce((m, w) => {
    if (!w.fed) return m;
    return Math.max(m, w.queued > 0 ? 1 : w.charge / WEAPONS[w.id].charge);
  }, 0);
  const hotWeapon = b.weapons.find((w) => w.fed && (w.queued > 0 || w.charge / WEAPONS[w.id].charge > 0.72));
  const recentShot = s.shots.some((sh) => sh.from === b.side && sh.t < 0.16);
  const fated = b.crew.some((c) => c.fated);

  let open = 0.04;
  if (fated) open = 0.34;
  else if (recentShot) open = 0.38;
  else if (maxCharge > 0.72) open = 0.08 + ((maxCharge - 0.72) / 0.28) * 0.24;
  else if (!pic.still) open = 0.04 + 0.03 * Math.sin(pic.now * 2.2);

  // Tapered internal gullet glow nestled inside the jaw angle (no flat floating box!)
  if (hotWeapon && !pic.still) {
    const tone = weaponTone(hotWeapon.id);
    const pulse = 0.5 + 0.5 * Math.sin(pic.now * 14);
    const px0 = Math.round(pivot.x + f * 3);
    const py0 = Math.round(pivot.y - 3);
    g.fillStyle = tone.dark;
    g.beginPath();
    g.moveTo(px0, py0);
    g.lineTo(px0 + f * 11, py0 - 4);
    g.lineTo(px0 + f * 10, py0 + 4);
    g.closePath();
    g.fill();
    g.fillStyle = pulse > 0.5 ? tone.glow : tone.fill;
    g.beginPath();
    g.moveTo(px0 + f * 1, py0);
    g.lineTo(px0 + f * 8, py0 - 2);
    g.lineTo(px0 + f * 7, py0 + 2);
    g.closePath();
    g.fill();

    for (let i = 0; i < 3; i++) {
      const cyc = (pic.now * 2.4 + i * 0.33) % 1;
      const ex = Math.round(px0 + f * (5 + cyc * 10));
      const ey = Math.round(py0 - cyc * 7 + Math.sin(pic.now * 8 + i) * 1.5);
      g.fillStyle = i === 0 ? tone.glow : tone.fill;
      g.fillRect(ex, ey, 1, 1);
    }
  }

  g.save();
  g.translate(Math.round(pivot.x), Math.round(pivot.y));
  g.rotate(f * open);
  g.drawImage(baked.jaw, -baked.jawPivotLocal.x, -baked.jawPivotLocal.y);
  g.restore();
}

const isCrewSelected = (sel: Picture['selected'], id: number): boolean =>
  Array.isArray(sel) ? sel.includes(id) : sel === id;
const hasCrewSelected = (sel: Picture['selected']): boolean =>
  Array.isArray(sel) ? sel.length > 0 : sel !== null;

function drawPixelRoom(g: CanvasRenderingContext2D, b: Beast, r: Room, pic: Picture, dark: boolean) {
  const k = pxRect(b.side, r);
  const hot = pic.hover?.side === b.side && pic.hover.room === r.id;
  const canClick = b.side === 'foe' ? pic.aiming !== null : hasCrewSelected(pic.selected);
  const manned = !dark && isCrewed(b, r.id);
  const ruined = !dark && r.maxHp > 0 && r.hp === 0;
  const damaged = !dark && r.maxHp > 0 && r.hp > 0 && r.hp < r.maxHp;
  const powered = r.pulse > 0 || (r.hp > 0 && (r.id === 'heart' || r.id === 'eye'));
  const hasTicks = !dark && b.ticks.some((t) => t.room === r.id);

  const bgSpec = ORGAN_BG[r.id];
  const dmgSeed = r.x * 53 + r.y * 97 + r.id.charCodeAt(0);
  const dmgFrac = r.maxHp > 0 ? 1 - r.hp / r.maxHp : 0;
  g.fillStyle = dark ? MINERAL.void : ruined ? '#160606' : powered ? bgSpec.pow : bgSpec.dim;
  g.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);

  if (!dark) {
    g.fillStyle = 'rgba(14,9,8,0.34)';
    g.fillRect(k.x + 1, k.y + 1, k.w - 2, 3);
    g.fillRect(k.x + 1, k.y + 4, 2, 3);
    g.fillRect(k.x + k.w - 3, k.y + 4, 2, 3);

    // Pulsing diagonal crimson hazard ribs inside ruined Lungs so air loss screams peripherally
    if (ruined && r.id === 'lungs') {
      const p = pic.still ? 0.35 : 0.22 + 0.22 * Math.sin(pic.now * 7);
      g.save();
      g.beginPath(); g.rect(k.x + 1, k.y + 1, k.w - 2, k.h - 2); g.clip();
      g.strokeStyle = `rgba(227,73,59,${p})`;
      g.lineWidth = 3;
      for (let dx = -k.h; dx < k.w + k.h; dx += 10) {
        g.beginPath(); g.moveTo(k.x + dx, k.y + 1); g.lineTo(k.x + dx - 18, k.y + k.h); g.stroke();
      }
      g.restore();
    }

    if (powered && !ruined) {
      const cx = k.x + Math.floor(k.w / 2);
      const cy = k.y + 13;
      g.fillStyle = `${bgSpec.glow}40`; g.fillRect(cx - 11, cy - 7, 22, 14);
      g.fillStyle = `${bgSpec.glow}30`; g.fillRect(cx - 14, cy - 4, 28, 8);
    }

    g.fillStyle = 'rgba(14,9,8,0.42)';
    g.fillRect(k.x + 1, k.y + k.h - 9, k.w - 2, 8);
    g.fillStyle = powered ? 'rgba(250,242,220,0.24)' : 'rgba(227,213,181,0.12)';
    g.fillRect(k.x + 2, k.y + k.h - 9, k.w - 4, 1);

    const state: OrganState = ruined ? 'dead' : powered ? 'pow' : 'dim';
    const animRate = r.id === 'heart' ? 2.6 : r.id === 'lungs' ? 1.2 : 1.5;
    const frame: 0 | 1 = !pic.still && powered && !ruined && Math.floor(pic.now * animRate + r.x) % 2 === 1 ? 1 : 0;
    const spr = getOrganSprite(r.id, state, frame);
    g.drawImage(spr, k.x + Math.floor((k.w - spr.width) / 2), k.y + 5);

    // Station Mastery gold pips (0 -> 1 -> 2) anchored top-right inside manned mastery rooms
    if (manned && isMasteryStation(r.id)) {
      const mRank = getStationMasteryRank(b, r.id);
      const px0 = k.x + k.w - 11;
      const py0 = k.y + 3;
      for (let pi = 0; pi < 2; pi++) {
        const earned = pi < mRank;
        const bx = px0 + pi * 5;
        g.fillStyle = MINERAL.ink;
        g.fillRect(bx - 1, py0 - 1, 4, 4);
        g.fillStyle = earned ? MINERAL.goldSpec : '#473324';
        g.fillRect(bx, py0, 2, 2);
        if (earned) {
          g.fillStyle = MINERAL.goldBright;
          g.fillRect(bx + 1, py0 + 1, 1, 1);
        }
      }
    }

    if (damaged) {
      g.fillStyle = `rgba(173,43,36,${(0.12 + dmgFrac * 0.14).toFixed(2)})`;
      g.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);

      // Deterministic pixel wall cracks (1 crack lightly hurt, 2 cracks heavily hurt)
      const cracks = dmgFrac >= 0.5 ? 2 : 1;
      for (let ci = 0; ci < cracks; ci++) {
        const fromLeft = (ci === 0) ? hash2(dmgSeed, 1, 13) < 0.5 : hash2(dmgSeed, 2, 13) >= 0.5;
        let cx = fromLeft ? k.x + 2 : k.x + k.w - 3;
        let cy = k.y + 6 + Math.floor(hash2(dmgSeed, ci, 19) * 10);
        const len = 5 + Math.floor(dmgFrac * 5);
        for (let si = 0; si < len; si++) {
          g.fillStyle = MINERAL.ink;
          g.fillRect(cx, cy, 1, 1);
          g.fillStyle = si % 2 === 0 ? MINERAL.bloodDark : MINERAL.boneDark;
          g.fillRect(cx, cy + 1, 1, 1);
          cx += fromLeft ? 1 : -1;
          cy += hash2(dmgSeed + ci, si, 29) > 0.45 ? 1 : 0;
          if (cy >= k.y + k.h - 4 || cx <= k.x + 1 || cx >= k.x + k.w - 2) break;
        }
      }

      // Subtle dark seepage along floor seam + slow ooze drip when heavily hurt
      g.fillStyle = MINERAL.bloodDeep;
      for (let sx = k.x + 3; sx < k.x + k.w - 4; sx += 3) {
        if (hash2(sx, dmgSeed, 37) > 0.55 - dmgFrac * 0.25) {
          g.fillRect(sx, k.y + k.h - 2, 2, 1);
        }
      }
      if (!pic.still && dmgFrac >= 0.5) {
        const dripX = k.x + 4 + Math.floor(hash2(dmgSeed, 5, 41) * Math.max(4, k.w - 8));
        const dripY = k.y + 10 + Math.floor((pic.now * 10 + dmgSeed) % Math.max(6, k.h - 14));
        g.fillStyle = MINERAL.ink;
        g.fillRect(dripX, dripY, 1, 2);
        g.fillStyle = MINERAL.bloodMid;
        g.fillRect(dripX, dripY, 1, 1);
      }
    }

    if (ruined) {
      // Charred corner blocks framing dead chamber
      g.fillStyle = 'rgba(12,9,8,0.55)';
      g.fillRect(k.x + 1, k.y + 1, 5, 4);
      g.fillRect(k.x + k.w - 6, k.y + 1, 5, 4);
      g.fillRect(k.x + 1, k.y + k.h - 5, 6, 4);
      g.fillRect(k.x + k.w - 7, k.y + k.h - 5, 6, 4);

      // Fractured cross-cracks across dead chamber walls
      const steps = Math.min(k.w - 8, 18);
      for (let i = 0; i < steps; i++) {
        const rx0 = k.x + 4 + i;
        const ry0 = k.y + 7 + Math.round((i / steps) * (k.h - 15)) + (i % 3 === 1 ? 1 : 0);
        const rx1 = k.x + k.w - 5 - i;
        const ry1 = k.y + 8 + Math.round((i / steps) * (k.h - 16)) - (i % 3 === 2 ? 1 : 0);
        g.fillStyle = MINERAL.ink;
        g.fillRect(rx0, ry0, 1, 1);
        g.fillRect(rx1, ry1, 1, 1);
        if (i % 2 === 0) {
          g.fillStyle = MINERAL.bloodMid;
          g.fillRect(rx0, ry0 - 1, 1, 1);
          g.fillRect(rx1, ry1 + 1, 1, 1);
        }
      }

      // Uneven floor seepage puddle
      g.fillStyle = MINERAL.bloodDeep;
      for (let sx = k.x + 2; sx < k.x + k.w - 2; sx++) {
        const ph = hash2(sx, dmgSeed, 53) > 0.45 ? 3 : 2;
        g.fillRect(sx, k.y + k.h - 1 - ph, 1, ph);
      }

      // Rising dark-crimson & ash smoke motes
      if (!pic.still) {
        for (let i = 0; i < 2; i++) {
          const cyc = (pic.now * 0.9 + i * 0.5 + (dmgSeed % 7) * 0.13) % 1;
          const mx = k.x + 6 + Math.floor(hash2(dmgSeed, i, 61) * Math.max(4, k.w - 12)) + Math.round(Math.sin(pic.now * 3 + i) * 1.5);
          const my = k.y + k.h - 5 - Math.floor(cyc * (k.h - 10));
          g.fillStyle = i === 0 ? MINERAL.bloodBright : MINERAL.umberLight;
          g.fillRect(mx, my, 1, 1);
        }
      }
    }

    if (r.id === 'maw' && b.crew.some((c) => c.fated)) {
      const p = pic.still ? 0.3 : 0.16 + 0.16 * Math.sin(pic.now * 7);
      g.fillStyle = `rgba(227,73,59,${p})`;
      g.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);
    }
    // Per-room FTL-style diagonal crimson striping & toxic ash flood visuals
    const venting = isVentOpen(b, r.id);
    if (r.air < getRotStarvesAt(b) || venting) {
      if (r.air < BREATH_CHOKE) {
        const chokeFrac = 1 - r.air / BREATH_CHOKE;
        const p = pic.still ? 0.34 : 0.24 + 0.18 * Math.pow(Math.max(0, Math.sin(pic.now * 5.2)), 4);
        g.fillStyle = venting
          ? `rgba(96,74,64,${(0.24 + chokeFrac * 0.22).toFixed(2)})`
          : `rgba(214,56,48,${(0.14 + chokeFrac * 0.14).toFixed(2)})`;
        g.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);
        g.save();
        g.beginPath(); g.rect(k.x + 1, k.y + 1, k.w - 2, k.h - 2); g.clip();
        g.strokeStyle = `rgba(255,112,96,${(p + chokeFrac * 0.16).toFixed(2)})`;
        g.lineWidth = 2;
        for (let dx = -k.h; dx < k.w + k.h; dx += 7) {
          g.beginPath(); g.moveTo(k.x + dx, k.y + 1); g.lineTo(k.x + dx - k.h, k.y + k.h); g.stroke();
        }
        g.restore();
      } else if (r.air < getRotStarvesAt(b)) {
        g.fillStyle = 'rgba(110,168,186,0.18)';
        g.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);
      }
      if (venting) {
        g.fillStyle = 'rgba(130,116,104,0.18)';
        g.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);
        const count = 6;
        for (let ai = 0; ai < count; ai++) {
          const cyc = pic.still ? ((ai * 0.17) % 1) : ((pic.now * 1.45 + ai * 0.19 + (dmgSeed % 5) * 0.11) % 1);
          const ax = k.x + 3 + Math.floor(hash2(dmgSeed, ai, 83) * Math.max(4, k.w - 6));
          const ay = k.y + 3 + Math.floor(cyc * Math.max(4, k.h - 6));
          g.fillStyle = ai % 3 === 0 ? MINERAL.emberBright : MINERAL.boneLight;
          g.fillRect(ax, ay, 2, 1);
        }
      }
    }
  }

  if (!dark && r.rot > 0) {
    const frac = r.rot / 100;
    const spreadHot = r.rot >= ROT_SPREAD_AT;
    const seed = dmgSeed;
    g.fillStyle = `rgba(140,196,45,${0.14 + frac * 0.2})`;
    g.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);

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

    // Pulsing organic pixel rot tendrils creeping inward along walls & corners
    const pulse = pic.still ? 0.5 : 0.5 + 0.5 * Math.sin(pic.now * 4 + seed);
    const tendrilLen = Math.round(3 + frac * 8 + pulse * 2);
    for (let ti = 0; ti < 4; ti++) {
      const fromTop = ti < 2;
      const fromLeft = ti % 2 === 0;
      let tx = fromLeft ? k.x + 2 : k.x + k.w - 3;
      let ty = fromTop ? k.y + 2 : k.y + k.h - 3;
      for (let si = 0; si < tendrilLen; si++) {
        g.fillStyle = MINERAL.ink;
        g.fillRect(tx, ty + (fromTop ? 1 : -1), 1, 1);
        const isTip = si === tendrilLen - 1;
        g.fillStyle = isTip && (spreadHot || pulse > 0.6)
          ? MINERAL.rotBright
          : si % 2 === 0 ? MINERAL.rotMid : MINERAL.rotDark;
        g.fillRect(tx, ty, 1, 1);
        const stepX = hash2(seed + ti, si, 71) > 0.35;
        if (stepX) tx += fromLeft ? 1 : -1;
        if (!stepX || hash2(seed + ti, si, 79) > 0.55) ty += fromTop ? 1 : -1;
        if (tx <= k.x + 1 || tx >= k.x + k.w - 2 || ty <= k.y + 1 || ty >= k.y + k.h - 2) break;
      }
    }

    for (let i = 0; i < 4; i++) {
      const mx = k.x + 4 + Math.floor(hash2(i, 1, seed) * (k.w - 8));
      const rise = pic.still ? 6 : Math.floor((pic.now * 10 + i * 7) % (k.h - 8));
      g.fillStyle = spreadHot ? MINERAL.rotBright : MINERAL.rotMid;
      g.fillRect(mx, k.y + k.h - 4 - rise, 1, 1);
    }
    const bw = Math.min(20, k.w - 6);
    g.fillStyle = MINERAL.ink; g.fillRect(k.x + 2, k.y + k.h - 4, bw + 2, 3);
    g.fillStyle = spreadHot ? MINERAL.rotBright : MINERAL.rotMid;
    g.fillRect(k.x + 3, k.y + k.h - 3, Math.max(1, Math.round(bw * frac)), 1);
  }

  if (!dark && r.wound > 0) {
    const frac = r.wound / 100;
    const poolH = Math.max(2, Math.round(4 * frac));
    g.fillStyle = MINERAL.bloodMid;
    g.fillRect(k.x + 2, k.y + k.h - 1 - poolH, k.w - 4, poolH);
    g.fillStyle = MINERAL.ink;
    g.fillRect(k.x + 4, k.y + 10, 2, 3); g.fillRect(k.x + 5, k.y + 13, 2, 3); g.fillRect(k.x + 4, k.y + 16, 2, 3);
    g.fillStyle = MINERAL.bloodBright;
    g.fillRect(k.x + 5, k.y + 10, 1, 3); g.fillRect(k.x + 6, k.y + 13, 1, 3); g.fillRect(k.x + 5, k.y + 16, 1, 3);
    for (let i = 0; i < 2; i++) {
      const drip = pic.still ? 6 : Math.floor((pic.now * 20 + i * 9) % 14);
      g.fillStyle = MINERAL.bloodBright;
      g.fillRect(k.x + 5 + i * 3, k.y + 16 + drip, 1, 3);
    }
  }

  let borderCol: string = MINERAL.ink;
  if (hot && canClick) borderCol = MINERAL.goldSpec;
  else if (canClick) borderCol = MINERAL.brassMid;
  else if (ruined) borderCol = MINERAL.bloodBright;
  else if (hasTicks) borderCol = MINERAL.tickBright;
  else if (!dark && r.wound > 0) borderCol = MINERAL.bloodBright;
  else if (!dark && r.rot >= ROT_SPREAD_AT) borderCol = MINERAL.rotBright;
  else if (!dark && r.rot > 0) borderCol = MINERAL.rotMid;
  else if (manned) borderCol = MINERAL.goldBright;

  g.strokeStyle = MINERAL.ink; g.lineWidth = 1;
  g.strokeRect(k.x + 0.5, k.y + 0.5, k.w - 1, k.h - 1);
  if (borderCol !== MINERAL.ink) {
    g.strokeStyle = borderCol;
    g.strokeRect(k.x + 1.5, k.y + 1.5, k.w - 3, k.h - 3);
  }

  if (dark || r.maxHp === 0) return;
  const narrow = r.w === 1;
  const pw = narrow ? 3 : 4;
  const pg = 1;
  const totalW = r.maxHp * pw + (r.maxHp - 1) * pg;
  const startX = k.x + k.w - 3 - totalW;
  for (let i = 0; i < r.maxHp; i++) {
    const x = startX + i * (pw + pg);
    g.fillStyle = MINERAL.ink; g.fillRect(x - 1, k.y + 2, pw + 2, 7);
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

  // Mend progress tucked cleanly beneath HP pips (never collides with top-left crisis badge)
  if (r.mend > 0) {
    const mw = Math.max(12, totalW);
    const mx = k.x + k.w - 3 - mw;
    g.fillStyle = MINERAL.ink; g.fillRect(mx - 1, k.y + 10, mw + 2, 3);
    g.fillStyle = MINERAL.cropBright; g.fillRect(mx, k.y + 11, Math.max(1, Math.round(mw * r.mend)), 1);
  }

  // Framed top-left crisis emblem tucked strictly inside the upper 9px status zone
  const crisis = hasTicks ? 'ticks' : r.rot > 0 ? 'rot' : r.wound > 0 ? 'bleed' : null;
  if (crisis) {
    g.fillStyle = 'rgba(21,18,16,0.82)';
    g.fillRect(k.x + 2, k.y + 2, 9, 9);
    g.drawImage(getUiIcon(crisis), k.x + 2, k.y + 2);
  }
}

function drawPixelVents(g: CanvasRenderingContext2D, b: Beast, pic: Picture, dark: boolean) {
  if (dark || b.side !== 'you') return;
  for (const v of getVents(b)) {
    const open = isVentOpen(b, v.room);
    const hovered = pic.hoverVent === v.room;
    const vx = Math.round(rx(b.side, v.x));
    const vy = Math.round(ry(v.y));
    const w = v.upright ? 6 : 16;
    const h = v.upright ? 16 : 6;
    const x0 = vx - Math.floor(w / 2);
    const y0 = vy - Math.floor(h / 2);

    if (hovered) {
      g.fillStyle = MINERAL.goldSpec;
      g.fillRect(x0 - 1, y0 - 1, w + 2, h + 2);
    }
    g.fillStyle = MINERAL.ink;
    g.fillRect(x0, y0, w, h);

    if (open) {
      // Split-open ash intake louver with flickering ember-ash core
      const flick = !pic.still && Math.floor(pic.now * 10 + v.x) % 2 === 0;
      g.fillStyle = '#241b18';
      g.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);
      g.fillStyle = flick ? MINERAL.emberBright : MINERAL.goldBright;
      if (v.upright) {
        g.fillRect(x0 + 1, y0 + 1, w - 2, 2);
        g.fillRect(x0 + 1, y0 + h - 3, w - 2, 2);
      } else {
        g.fillRect(x0 + 1, y0 + 1, 2, h - 2);
        g.fillRect(x0 + w - 3, y0 + 1, 2, h - 2);
      }
      // Ash plume streaming inward across the hull lip
      const dirX = v.edge === 'left' ? 1 : v.edge === 'right' ? -1 : 0;
      const dirY = v.edge === 'top' ? 1 : v.edge === 'bottom' ? -1 : 0;
      for (let pi = 0; pi < 3; pi++) {
        const step = pic.still ? 2 + pi * 2 : 1 + Math.floor((pic.now * 14 + pi * 3) % 7);
        const px = vx + dirX * step + (v.upright ? 0 : (pi - 1) * 3);
        const py = vy + dirY * step + (v.upright ? (pi - 1) * 3 : 0);
        g.fillStyle = pi === 1 ? MINERAL.emberBright : MINERAL.boneLight;
        g.fillRect(px, py, 2, 1);
      }
    } else {
      // Closed riveted bone-iron exterior louver
      g.fillStyle = hovered ? MINERAL.goldBright : MINERAL.boneDark;
      g.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);
      g.fillStyle = MINERAL.ink;
      if (v.upright) {
        for (let sy = y0 + 3; sy < y0 + h - 2; sy += 3) g.fillRect(x0 + 2, sy, w - 4, 1);
      } else {
        for (let sx = x0 + 3; sx < x0 + w - 2; sx += 3) g.fillRect(sx, y0 + 2, 1, h - 4);
      }
      g.fillStyle = hovered ? MINERAL.boneSpec : MINERAL.umberLight;
      g.fillRect(x0 + 1, y0 + 1, 1, 1);
      g.fillRect(x0 + w - 2, y0 + h - 2, 1, 1);
    }
  }
}

function drawPixelDoors(g: CanvasRenderingContext2D, b: Beast, pic: Picture, dark: boolean) {
  const beat = pic.still ? 0.6 : Math.pow(Math.max(0, Math.sin(pic.now * 4.2)), 2);
  for (const d of getDoors(b)) {
    const a = getRoom(b, d.a);
    const c = getRoom(b, d.b);
    const closed = isDoorClosed(b, d.a, d.b);
    const chew = closed ? getDoorChew(b, d.a, d.b) : 0;
    const chewFrac = Math.min(1, chew / DOOR_CHEW_TIME);
    const hovered = b.side === 'you' && pic.hoverDoor === d.key;
    const jit = chew > 0 && !pic.still && Math.floor(pic.now * 16) % 2 === 0 ? 1 : 0;
    const dx = Math.round(rx(b.side, d.x)) + (d.upright ? jit : 0);
    const dy = Math.round(ry(d.y)) + (d.upright ? 0 : jit);
    const liveArtery = !dark && ((a.pulse > 0 || a.id === 'heart') && (c.pulse > 0 || c.id === 'heart')) && a.hp > 0 && c.hp > 0;

    if (closed) {
      // Sealed crimson-bone sphincter clasp
      const w = d.upright ? 6 : 14;
      const h = d.upright ? 14 : 6;
      const x0 = dx - Math.floor(w / 2);
      const y0 = dy - Math.floor(h / 2);
      if (hovered) {
        g.fillStyle = MINERAL.goldSpec;
        g.fillRect(x0 - 1, y0 - 1, w + 2, h + 2);
      }
      g.fillStyle = MINERAL.ink;
      g.fillRect(x0, y0, w, h);
      g.fillStyle = MINERAL.bloodMid;
      g.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);
      // Bone-stitched center ridge
      g.fillStyle = MINERAL.boneLight;
      if (d.upright) {
        g.fillRect(dx - 1, y0 + 2, 2, h - 4);
      } else {
        g.fillRect(x0 + 2, dy - 1, w - 4, 2);
      }
      // Lock studs at ends
      g.fillStyle = MINERAL.bloodBright;
      if (d.upright) {
        g.fillRect(dx - 1, y0 + 1, 2, 1);
        g.fillRect(dx - 1, y0 + h - 2, 2, 1);
      } else {
        g.fillRect(x0 + 1, dy - 1, 1, 2);
        g.fillRect(x0 + w - 2, dy - 1, 1, 2);
      }
      // Breach progress seam when ticks chew on the sealed valve
      if (chew > 0) {
        g.fillStyle = MINERAL.tickBright;
        if (d.upright) {
          const bh = Math.max(1, Math.round((h - 2) * chewFrac));
          g.fillRect(dx, y0 + 1, 1, bh);
        } else {
          const bw = Math.max(1, Math.round((w - 2) * chewFrac));
          g.fillRect(x0 + 1, dy, bw, 1);
        }
      }
      continue;
    }

    const ventLeak = !dark && b.side === 'you' && !closed && (isVentOpen(b, d.a) || isVentOpen(b, d.b));
    if (hovered) {
      g.fillStyle = MINERAL.goldSpec;
      g.fillRect(dx - (d.upright ? 3 : 8), dy - (d.upright ? 8 : 3), d.upright ? 6 : 16, d.upright ? 16 : 6);
    }
    g.fillStyle = MINERAL.ink;
    g.fillRect(dx - (d.upright ? 2 : 7), dy - (d.upright ? 7 : 2), d.upright ? 4 : 14, d.upright ? 14 : 4);
    if (ventLeak) {
      const warn = pic.still || Math.floor(pic.now * 8) % 2 === 0;
      g.fillStyle = warn ? MINERAL.bloodBright : MINERAL.emberBright;
    } else {
      g.fillStyle = liveArtery ? (beat > 0.55 ? MINERAL.goldSpec : MINERAL.goldBright) : MINERAL.boneDark;
    }
    g.fillRect(dx - (d.upright ? 1 : 5), dy - (d.upright ? 5 : 1), d.upright ? 2 : 10, d.upright ? 10 : 2);
  }
}

function drawPixelPeople(g: CanvasRenderingContext2D, b: Beast, pic: Picture) {
  for (const c of b.crew) {
    const room = getRoom(b, c.room);
    const rk = pxRect(b.side, room);
    const x = Math.round(rx(b.side, c.x));
    // Seat pilgrims cleanly onto the lower catwalk deck so hoods stay clear of the top status strip
    const y = Math.min(rk.y + rk.h - 9, Math.round(ry(c.y) + 3));

    if (b.side === 'you' && c.path.length) {
      g.strokeStyle = c.fated ? MINERAL.bloodBright : MINERAL.goldBright;
      g.lineWidth = 1; g.setLineDash([3, 2]);
      g.beginPath(); g.moveTo(x, y);
      for (const p of c.path) g.lineTo(Math.round(rx(b.side, p.x)), Math.round(ry(p.y) + 2));
      g.stroke(); g.setLineDash([]);
      const end = c.path[c.path.length - 1];
      g.fillStyle = c.fated ? MINERAL.bloodBright : MINERAL.goldSpec;
      g.fillRect(Math.round(rx(b.side, end.x)) - 1, Math.round(ry(end.y) + 2) - 1, 3, 3);
    }

    const foe = c.task === 'fight' ? b.ticks.find((t) => t.room === c.room) : undefined;
    let lungeX = 0;
    let lungeY = 0;
    if (foe && !pic.still && Math.floor(pic.now * 8 + c.id) % 2 === 1) {
      const fx = rx(b.side, foe.x) - x;
      const fy = ry(foe.y) + 2 - y;
      const dist = Math.hypot(fx, fy) || 1;
      lungeX = Math.round((fx / dist) * 2);
      lungeY = Math.round((fy / dist) * 1.5);
    }

    const busy = c.task === 'walk' || c.task === 'fated' || c.task === 'fight' || c.task === 'burn' || c.task === 'mend' || c.task === 'staunch';
    const frame: 0 | 1 = !pic.still && busy && Math.floor(pic.now * 6 + c.id) % 2 === 1 ? 1 : 0;
    const spr = getCrewSprite(c.trade, frame, b.side);

    if (b.side === 'you' && isCrewSelected(pic.selected, c.id)) {
      g.strokeStyle = MINERAL.boneSpec; g.lineWidth = 1; g.strokeRect(x - 8.5, y - 10.5, 17, 19);
    } else if (c.task === 'fated') {
      g.strokeStyle = MINERAL.bloodBright; g.lineWidth = 1; g.strokeRect(x - 8.5, y - 10.5, 17, 19);
    }

    if (c.task === 'heal') {
      const shAlpha = pic.still ? 0.24 : 0.16 + 0.12 * Math.sin(pic.now * 5 + c.id);
      g.fillStyle = `rgba(155,232,148,${shAlpha.toFixed(2)})`;
      g.fillRect(x - 7, y + 3, 14, 3);
    }

    g.fillStyle = 'rgba(12,9,8,0.72)'; g.fillRect(x - 5, y + 4, 10, 2);
    g.drawImage(spr, x - 8 + lungeX, y - 11 + lungeY);

    if (c.task === 'fight' && !pic.still) {
      const sx = foe ? Math.round((x + rx(b.side, foe.x)) * 0.5) : x + 6;
      const sy = foe ? Math.round((y - 2 + ry(foe.y)) * 0.5) : y - 6;
      const slash = Math.floor(pic.now * 10 + c.id) % 2 === 0;
      g.fillStyle = MINERAL.ink;
      g.fillRect(sx - 3, sy - 2, 7, 5);
      if (slash) {
        g.fillStyle = MINERAL.boneSpec;
        g.fillRect(sx - 2, sy - 2, 1, 1); g.fillRect(sx - 1, sy - 1, 1, 1); g.fillRect(sx, sy, 2, 1);
        g.fillStyle = MINERAL.bloodFlare;
        g.fillRect(sx + 1, sy + 1, 1, 1); g.fillRect(sx + 2, sy + 2, 1, 1);
      } else {
        g.fillStyle = MINERAL.boneSpec;
        g.fillRect(sx + 2, sy - 2, 1, 1); g.fillRect(sx + 1, sy - 1, 1, 1); g.fillRect(sx - 1, sy, 2, 1);
        g.fillStyle = MINERAL.bloodBright;
        g.fillRect(sx - 2, sy + 1, 1, 1); g.fillRect(sx - 3, sy + 2, 1, 1);
      }
    } else if (c.task === 'burn' || c.task === 'staunch' || c.task === 'mend') {
      // Unified Repair / Extinguish overhead suture-wrench cross
      const pulse = pic.still ? 0 : Math.floor(pic.now * 6 + c.id) % 2;
      const sx = x + 6;
      const sy = y - 9 - pulse;
      const core = c.task === 'burn' ? MINERAL.emberBright : c.task === 'staunch' ? MINERAL.boneSpec : MINERAL.cropBright;
      g.fillStyle = MINERAL.ink;
      g.fillRect(sx - 2, sy - 2, 5, 5);
      g.fillStyle = core;
      g.fillRect(sx - 1, sy, 3, 1);
      g.fillRect(sx, sy - 1, 1, 3);
      g.fillStyle = MINERAL.goldSpec;
      g.fillRect(sx, sy, 1, 1);
    } else if (c.task === 'heal') {
      for (let hi = 0; hi < 2; hi++) {
        const lift = pic.still ? 2 + hi * 4 : Math.floor((pic.now * 8 + c.id * 3 + hi * 5) % 10);
        const hx = hi === 0 ? x + 5 : x - 7;
        g.fillStyle = MINERAL.cropMid;
        g.fillRect(hx + 1, y - 5 - lift, 1, 2);
        g.fillStyle = MINERAL.cropBright;
        g.fillRect(hx, y - 7 - lift, 3, 1); g.fillRect(hx + 1, y - 8 - lift, 1, 3);
      }
    } else if (c.task === 'crew') {
      // Unmistakable gold station pip above hood
      const glint = !pic.still && Math.floor(pic.now * 4 + c.id) % 2 === 0;
      g.fillStyle = MINERAL.ink;
      g.fillRect(x - 2, y - 14, 5, 4);
      g.fillStyle = glint ? MINERAL.goldSpec : MINERAL.goldBright;
      g.fillRect(x - 1, y - 13, 3, 2);
      g.fillStyle = MINERAL.boneSpec;
      g.fillRect(x, y - 13, 1, 1);
    }

    const bw = 12;
    g.fillStyle = MINERAL.ink; g.fillRect(x - 7, y + 6, bw + 2, 3);
    g.fillStyle = c.hp > 50 ? MINERAL.cropBright : c.hp > 25 ? MINERAL.goldBright : MINERAL.bloodBright;
    g.fillRect(x - 6, y + 7, Math.max(1, Math.round(bw * (c.hp / CREW_HP))), 1);
  }

  for (const t of b.ticks) {
    const moving = t.path.length > 0;
    const choking = b.breath < BREATH_CHOKE;
    const victim = !moving ? b.crew.find((c) => c.room === t.room && !c.path.length) : undefined;
    let ox = 0;
    let oy = moving && !pic.still ? -Math.round(Math.abs(Math.sin(pic.now * 18 + t.id)) * 1.5) : 0;
    if (t.lunge > 0) {
      if (victim) {
        const dx = rx(b.side, victim.x) - rx(b.side, t.x);
        const dy = ry(victim.y) - ry(t.y);
        const dist = Math.hypot(dx, dy) || 1;
        ox += Math.round((dx / dist) * t.lunge * 3.5);
        oy += Math.round((dy / dist) * t.lunge * 3.5);
      } else {
        oy -= Math.round(t.lunge * 3);
      }
    }
    if (choking && !pic.still) {
      ox += Math.floor(pic.now * 24 + t.id) % 2 === 0 ? -1 : 1;
    }
    const x = Math.round(rx(b.side, t.x)) + ox;
    const y = Math.round(ry(t.y) + 2) + oy;
    const rate = moving ? 14 : 8;
    const frame: 0 | 1 = !pic.still && Math.floor(pic.now * rate + t.id) % 2 === 1 ? 1 : 0;
    const spr = getTickSprite(frame);
    g.fillStyle = 'rgba(12,9,8,0.68)'; g.fillRect(x - 4, y + 4 - oy, 8, 2);
    g.drawImage(spr, x - 7, y - 7);
    if (t.lunge > 0.45) {
      const sx = victim ? Math.round((x + rx(b.side, victim.x)) * 0.5) : x;
      const sy = victim ? Math.round((y + ry(victim.y)) * 0.5) : y - 5;
      g.fillStyle = MINERAL.boneSpec;
      g.fillRect(sx - 2, sy - 2, 1, 1);
      g.fillRect(sx, sy, 2, 1);
      g.fillRect(sx + 2, sy + 2, 1, 1);
      g.fillStyle = MINERAL.bloodBright;
      g.fillRect(sx + 1, sy - 1, 1, 2);
    }
    if (choking && !pic.still && Math.floor(pic.now * 10 + t.id) % 2 === 0) {
      g.fillStyle = MINERAL.bloodBright;
      g.fillRect(x - 1, y - 9, 2, 1);
    }
    if (t.hp < TICK_HP) {
      g.fillStyle = MINERAL.ink; g.fillRect(x - 5, y + 6, 10, 2);
      g.fillStyle = MINERAL.tickBright; g.fillRect(x - 4, y + 6, Math.max(1, Math.round(8 * (t.hp / TICK_HP))), 1);
    }
  }
}

/** Continuous serrated bone-and-amber carapace wards anchored cleanly in front of each beast's snout. */
function drawPixelPowerVeins(g: CanvasRenderingContext2D, b: Beast, pic: Picture, dark: boolean) {
  if (dark) return;
  const heart = b.rooms.find((r) => r.id === 'heart');
  if (!heart || heart.hp <= 0) return;
  const hk = pxRect(b.side, heart);
  const hx = Math.round(hk.x + hk.w / 2);
  const hy = Math.round(hk.y + hk.h / 2);

  const hoveredId = pic.hover?.side === b.side ? pic.hover.room : null;
  const highlightAll = hoveredId === 'heart';

  const drawSeg = (x0: number, y0: number, x1: number, y1: number, col: string, w: number) => {
    g.fillStyle = col;
    g.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) + w, Math.abs(y1 - y0) + w);
  };

  for (const r of b.rooms) {
    if (r.id === 'heart' || r.pulse <= 0) continue;
    const rk = pxRect(b.side, r);
    const rx = Math.round(rk.x + rk.w / 2);
    const ry = Math.round(rk.y + rk.h / 2);
    const lit = highlightAll || hoveredId === r.id;

    const midX = rx;
    const midY = hy;
    const sheathCol = lit ? 'rgba(21,18,16,0.75)' : 'rgba(21,18,16,0.36)';
    const veinCol = lit ? 'rgba(235,194,91,0.68)' : 'rgba(214,164,88,0.22)';

    drawSeg(hx, hy - 1, midX, midY - 1, sheathCol, 3);
    drawSeg(midX - 1, midY, rx - 1, ry, sheathCol, 3);
    drawSeg(hx, hy, midX, midY, veinCol, 1);
    drawSeg(midX, midY, rx, ry, veinCol, 1);

    const dx = Math.abs(midX - hx);
    const dy = Math.abs(ry - midY);
    const total = dx + dy;
    if (total > 2) {
      const speed = 26 + r.pulse * 10;
      const offset = ((r.x * 17 + r.y * 31) % 100) / 100;
      const t = pic.still ? 0.5 : (((pic.now * speed) / total + offset) % 1);
      const dist = t * total;
      const bx = dist <= dx ? Math.round(hx + Math.sign(midX - hx) * dist) : midX;
      const by = dist <= dx ? hy : Math.round(midY + Math.sign(ry - midY) * (dist - dx));
      g.fillStyle = MINERAL.ink;
      g.fillRect(bx - 1, by - 1, 3, 3);
      g.fillStyle = lit ? '#fff8d6' : '#ebc25b';
      g.fillRect(bx, by, lit ? 2 : 1, lit ? 2 : 1);
    }
  }
}

function drawPixelScab(g: CanvasRenderingContext2D, b: Beast, baked: BakedBeast | undefined, anim: HowdahAnim, pic: Picture) {
  const max = getMaxScab(b);
  if (max <= 0) return;
  const regrow = Math.max(0.01, getScabRegrow(b));
  const f = b.side === 'you' ? 1 : -1;
  const shudder = !pic.still ? Math.round(anim.getScabShake(b.side) * Math.sin(pic.now * 70) * 2) : 0;

  const minX = baked ? baked.bounds.minX : (b.side === 'you' ? 32 : 380);
  const maxX = baked ? baked.bounds.maxX : (b.side === 'you' ? 280 : 610);
  const minY = baked ? baked.bounds.minY : PX_TOP + 6;
  const maxY = PX_GROUND - 8;
  const cx = Math.round((minX + maxX) / 2) + shudder;
  const cy = Math.round((minY + maxY) / 2) + 2;
  const baseRx = Math.round((maxX - minX) / 2) + 7;
  const baseRy = Math.round((maxY - minY) / 2) + 5;

  const ripple = anim.getScabRipple(b.side);
  const rippleIdx = Math.min(max - 1, b.scab);

  // Pixel-stepped hull ellipse helper: draws segmented chitin plates around the beast silhouette
  const drawHullShell = (rx: number, ry: number, frac: number, mode: 'ghost' | 'whole' | 'growing', layer: number) => {
    const steps = 44;
    const frontAngle = f > 0 ? 0 : Math.PI;
    const maxSpan = Math.PI * 0.94 * frac; // wraps top, front, and belly around the full beast

    if (mode === 'ghost') {
      g.strokeStyle = 'rgba(227,213,181,0.16)';
      g.lineWidth = 1;
      g.setLineDash([2, 4]);
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      return;
    }

    const plateW = mode === 'whole' ? (layer === 0 ? 3 : 2) : 2;
    const outerCol = MINERAL.ink;
    const fillCol = mode === 'whole'
      ? (layer % 2 === 0 ? '#c9ad7c' : '#a88959')
      : 'rgba(184,150,96,0.72)';
    const hiCol = mode === 'whole' ? '#efe2c0' : MINERAL.goldSpec;

    for (let s = -steps; s <= steps; s++) {
      const u = s / steps; // -1..1
      const ang = frontAngle + u * maxSpan;
      const px = Math.round(cx + Math.cos(ang) * rx);
      const py = Math.round(cy + Math.sin(ang) * ry);
      if (py > PX_GROUND - 3) continue;

      // Subtle chitin plate notches every few steps
      const seam = Math.abs(s) % 7 === 0;
      const size = seam ? plateW - 1 : plateW;

      g.fillStyle = outerCol;
      g.fillRect(px - 1, py - 1, size + 2, size + 2);
      g.fillStyle = seam ? '#6b5438' : fillCol;
      g.fillRect(px, py, size, size);
      if (!seam && Math.abs(u) < 0.55) {
        g.fillStyle = hiCol;
        g.fillRect(px, py, 1, 1);
      }
    }

    // Golden bone-stitch glints at the regenerating frontier
    if (mode === 'growing' && frac > 0.04) {
      for (const dir of [-1, 1]) {
        const ang = frontAngle + dir * maxSpan;
        const gx = Math.round(cx + Math.cos(ang) * rx);
        const gy = Math.round(cy + Math.sin(ang) * ry);
        if (gy <= PX_GROUND - 3) {
          g.fillStyle = MINERAL.ink;
          g.fillRect(gx - 1, gy - 1, 4, 4);
          g.fillStyle = MINERAL.goldSpec;
          g.fillRect(gx, gy, 2, 2);
        }
      }
    }
  };

  for (let i = 0; i < max; i++) {
    const whole = i < b.scab;
    const growing = i === b.scab;
    const rx = baseRx + i * 4;
    const ry = baseRy + i * 3;
    const growFrac = growing ? Math.min(1, b.scabGrow / regrow) : 0;

    drawHullShell(rx, ry, 1, 'ghost', i);
    if (whole) {
      drawHullShell(rx, ry, 1, 'whole', i);
    } else if (growing && growFrac > 0.03) {
      drawHullShell(rx, ry, growFrac, 'growing', i);
    }

    // Crisp carapace-ripple flash along the frontmost impacted hull arc
    if (ripple && !pic.still && i === rippleIdx) {
      const frontAngle = f > 0 ? 0 : Math.PI;
      const impactDy = Math.max(-ry + 6, Math.min(ry - 6, ripple.y - cy));
      const baseAng = frontAngle + (f > 0 ? 1 : -1) * Math.asin(Math.max(-0.92, Math.min(0.92, impactDy / Math.max(1, ry))));
      const spread = (1 - ripple.t) * 0.95;

      if (ripple.t > 0.65) {
        g.fillStyle = MINERAL.boneSpec;
        for (let k = -4; k <= 4; k++) {
          const a = baseAng + k * 0.1;
          g.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), 2, 2);
        }
      }
      for (const dir of [-1, 1]) {
        const a = baseAng + dir * spread;
        const rxp = Math.round(cx + Math.cos(a) * rx);
        const ryp = Math.round(cy + Math.sin(a) * ry);
        if (ryp > PX_GROUND - 3) continue;
        g.fillStyle = MINERAL.ink;
        g.fillRect(rxp - 2, ryp - 2, 6, 4);
        g.fillStyle = MINERAL.goldSpec;
        g.fillRect(rxp - 1, ryp - 1, 4, 2);
        g.fillStyle = MINERAL.boneSpec;
        g.fillRect(rxp, ryp - 1, 2, 1);
      }
    }
  }
}
function drawPixelShots(g: CanvasRenderingContext2D, s: Fight) {
  for (const k of s.shots) {
    const from = s[k.from];
    const at = k.from === 'you' ? s.foe : s.you;
    const a = pxMid(k.from, getRoom(from, 'maw'));
    const targetRoom = getRoom(at, k.target);
    const z = pxMid(at.side, targetRoom);
    const place = (t: number) => ({
      x: a.x + (z.x - a.x) * t,
      y: a.y + (z.y - a.y) * t - Math.sin(Math.PI * t) * 42,
    });
    const p = place(k.t);
    const q = place(Math.max(0, k.t - 0.09));
    const tone = weaponTone(k.weapon);
    const def = WEAPONS[k.weapon];
    const wobble = Boolean(def.rot || def.ticks);
    const ang = Math.atan2(p.y - q.y, p.x - q.x);

    if (k.t < 0.12) {
      const r = Math.round(3 + (1 - k.t / 0.12) * 6);
      g.fillStyle = tone.glow;
      g.fillRect(Math.round(a.x - r), Math.round(a.y - 1), r * 2, 2);
      g.fillRect(Math.round(a.x - 1), Math.round(a.y - r), 2, r * 2);
    }

    // 6-step tapered comet trail with ink backing under leading segments
    for (let ti = 6; ti >= 1; ti--) {
      const tt = k.t - ti * 0.022;
      if (tt <= 0) continue;
      const tp = place(tt);
      const tx = Math.round(tp.x);
      const ty = Math.round(tp.y) + (wobble && ti % 2 === 0 ? 1 : 0);
      if (ti <= 2) {
        g.fillStyle = MINERAL.ink;
        g.fillRect(tx - 1, ty - 1, 4, 4);
        g.fillStyle = tone.glow;
        g.fillRect(tx, ty, 2, 2);
      } else if (ti <= 4) {
        g.fillStyle = tone.fill;
        g.fillRect(tx, ty, ti === 3 ? 2 : 1, ti === 3 ? 2 : 1);
      } else {
        g.fillStyle = tone.dark;
        g.fillRect(tx, ty, 1, 1);
      }
    }

    // Rim-anchored contracting corner ticks along the target chamber perimeter (zero center clutter)
    if (k.t > 0.48) {
      const rk = pxRect(at.side, targetRoom);
      const inset = Math.round((1 - k.t) * 5);
      const x0 = rk.x + 2 + inset;
      const y0 = rk.y + 2 + inset;
      const x1 = rk.x + rk.w - 3 - inset;
      const y1 = rk.y + rk.h - 3 - inset;
      const arm = 4;
      g.fillStyle = tone.glow;
      g.fillRect(x0, y0, arm, 1); g.fillRect(x0, y0, 1, arm);
      g.fillRect(x1 - arm + 1, y0, arm, 1); g.fillRect(x1, y0, 1, arm);
      g.fillRect(x0, y1, arm, 1); g.fillRect(x0, y1 - arm + 1, 1, arm);
      g.fillRect(x1 - arm + 1, y1, arm, 1); g.fillRect(x1, y1 - arm + 1, 1, arm);
    }

    const spr = getShotSprite(shotKindFor(k.weapon));
    g.save();
    g.translate(Math.round(p.x), Math.round(p.y));
    g.rotate(ang);
    g.drawImage(spr, -Math.floor(spr.width / 2), -Math.floor(spr.height / 2));
    g.restore();
  }
}

function drawChoreographedParticles(g: CanvasRenderingContext2D, anim: HowdahAnim) {
  const chip = getShotSprite('scab_chip');
  for (const p of anim.particles) {
    const alpha = Math.max(0.15, 1 - p.age / p.life);
    g.globalAlpha = alpha;
    if (p.kind === 'scab_chip') {
      g.drawImage(chip, Math.round(p.x) - 2, Math.round(p.y) - 2);
    } else {
      g.fillStyle = p.color;
      g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
  }
  g.globalAlpha = 1;
}

// --- Hi-Res Crisp Tactical Telemetry Layer --------------------------------------------------

function drawEnemyIntentHiRes(g: CanvasRenderingContext2D, s: Fight, pic: Picture, blind: boolean) {
  const foe = s.foe;
  const count = foe.weapons.length;
  if (!count) return;
  const pw = 136, ph = 30, gap = 6;
  const totalW = count * pw + (count - 1) * gap;
  const startX = LEFT.foe + (6 * CELL - totalW);
  const topY = 54;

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
      g.lineWidth = 2; g.setLineDash([6, 6]);
      g.beginPath();
      g.moveTo(fromPt.x, fromPt.y);
      g.quadraticCurveTo((fromPt.x + toPt.x) / 2, Math.min(fromPt.y, toPt.y) - 66 - i * 10, toPt.x, toPt.y);
      g.stroke();
      g.setLineDash([]);

      g.globalAlpha = 0.72 + pulse * 0.28;
      g.font = '800 8.5px system-ui, sans-serif';
      const pillTxt = `! ${tone.tag}`;
      const pillW = Math.max(48, Math.ceil(g.measureText(pillTxt).width) + 10);
      const px0 = rk.x + 4;
      const py0 = rk.y + rk.h - 17;
      g.fillStyle = 'rgba(18,8,8,0.92)'; g.fillRect(px0, py0, pillW, 13);
      g.strokeStyle = tone.fill; g.lineWidth = 1; g.strokeRect(px0, py0, pillW, 13);
      g.fillStyle = tone.glow;
      g.textAlign = 'center';
      g.fillText(pillTxt, px0 + pillW / 2, py0 + 7);
      g.restore();
    }
  });
}

function drawCrewNumbersHiRes(g: CanvasRenderingContext2D, you: Beast, pic: Picture) {
  for (const c of you.crew) {
    const room = getRoom(you, c.room);
    const rk = getRoomRect('you', room);
    const x = LEFT.you + c.x * CELL;
    const y = Math.min(rk.y + rk.h - 18, TOP + c.y * CELL + 6);
    const col = TRADES[c.trade].colour;
    g.fillStyle = MINERAL.ink; g.beginPath(); g.arc(x - 14, y + 10, 7, 0, Math.PI * 2); g.fill();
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
  g.strokeStyle = 'rgba(255,236,174,0.78)'; g.lineWidth = 2.2; g.setLineDash([5, 4]);
  g.beginPath();
  g.moveTo(LEFT.you + crew.x * CELL, TOP + crew.y * CELL + 6);
  for (let i = 1; i < route.length; i++) {
    const door = getDoor(getRoom(you, route[i - 1]), getRoom(you, route[i]));
    if (door) g.lineTo(LEFT.you + door.x * CELL, TOP + door.y * CELL);
  }
  const dest = hiMid('you', getRoom(you, to));
  g.lineTo(dest.x, dest.y + 14);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = MINERAL.goldSpec; g.beginPath(); g.arc(dest.x, dest.y + 14, 4, 0, Math.PI * 2); g.fill();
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
      const step = slots.length > 2 && k.w < 100 ? 16 : 24;
      const bx = k.x + k.w - 14 - i * step;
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
      g.fillText('1234'[slot] ?? String(slot + 1), bx, by + 0.5);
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

function drawVentLabelsHiRes(g: CanvasRenderingContext2D, s: Fight, pic: Picture) {
  for (const v of getVents(s.you)) {
    const open = isVentOpen(s.you, v.room);
    const hovered = pic.hoverVent === v.room || Boolean(pic.showVents);
    if (!open && !hovered && !pic.paused) continue;
    const vx = LEFT.you + v.x * CELL;
    const vy = TOP + v.y * CELL;
    const label = open ? 'VENT OPEN' : 'VENT';
    g.font = '800 8.5px system-ui, sans-serif';
    const tw = Math.ceil(g.measureText(label).width) + 10;
    const th = 13;
    let lx = Math.round(vx - tw / 2);
    let ly = Math.round(vy - th / 2);
    if (v.edge === 'top') ly = Math.round(vy - 13 - th / 2);
    else if (v.edge === 'bottom') ly = Math.round(vy + 13 - th / 2);
    else if (v.edge === 'left') lx = Math.round(vx - 10 - tw);
    else lx = Math.round(vx + 10);
    lx = Math.max(4, Math.min(FIELD_W - tw - 4, lx));
    ly = Math.max(52, Math.min(FIELD_H - th - 4, ly));
    g.fillStyle = open ? 'rgba(61,37,20,0.94)' : 'rgba(21,18,16,0.92)';
    g.fillRect(lx, ly, tw, th);
    g.strokeStyle = open ? MINERAL.emberBright : hovered ? MINERAL.goldSpec : '#786952';
    g.lineWidth = 1;
    g.strokeRect(lx + 0.5, ly + 0.5, tw - 1, th - 1);
    g.fillStyle = open ? '#ffe2a0' : hovered ? MINERAL.goldSpec : MINERAL.boneLight;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label, lx + tw / 2, ly + th / 2 + 0.5);
  }
}

function drawRoomLabelsHiRes(g: CanvasRenderingContext2D, s: Fight, pic: Picture, blind: boolean) {
  const showAll = Boolean(pic.paused);
  for (const b of [s.you, s.foe]) {
    if (b.side === 'foe' && blind) continue;
    for (const r of b.rooms) {
      const isHovered = pic.hover?.side === b.side && pic.hover.room === r.id;
      if (!showAll && !isHovered) continue;
      const k = getRoomRect(b.side, r);
      const label = isHovered ? `${ORGANS[r.id].name}: ${ORGANS[r.id].role}` : ORGANS[r.id].name.toUpperCase();
      g.font = '800 9.5px system-ui, sans-serif';
      const tw = Math.ceil(g.measureText(label).width) + 8;
      const lx = Math.min(FIELD_W - tw - 4, Math.max(4, k.x + 4));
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
  const anim = pic.anim ?? getDefaultAnim(s);
  anim.tick(s, pic.now, pic.still);

  // --- PASS 1: Native 640x213 Pixel Framebuffer ---
  const buf = getSceneBuffer();
  const pg = buf.g;
  pg.imageSmoothingEnabled = false;
  pg.drawImage(pic.backdrop, 0, 0);

  const layers = BACKDROP_EXTRAS.get(pic.backdrop);
  if (layers) {
    const midOff = Math.floor(anim.scrollDist * 0.25) % PX_W;
    pg.drawImage(layers.mid, -midOff, 0);
    if (midOff > 0) pg.drawImage(layers.mid, PX_W - midOff, 0);

    const gndOff = Math.floor(anim.scrollDist) % PX_W;
    pg.drawImage(layers.ground, -gndOff, PX_GROUND - 6);
    if (gndOff > 0) pg.drawImage(layers.ground, PX_W - gndOff, PX_GROUND - 6);
  }

  const emberCount = 14 + Math.round(anim.weather.intensity * 18);
  const emberColor =
    anim.weather.kind === 'spore_drift' ? MINERAL.rotBright
      : anim.weather.kind === 'blood_eclipse' ? MINERAL.bloodBright
        : MINERAL.emberBright;
  const emberAlt = anim.weather.kind === 'spore_drift' ? MINERAL.rotMid : MINERAL.horizonGold;
  for (let i = 0; i < emberCount; i++) {
    const speed = (6 + (i % 4) * 3) * (0.8 + anim.weather.intensity) * anim.weather.windX;
    const t = pic.still ? 0 : pic.now * speed;
    const ex = (((i * 47 + t) % (PX_W + 20)) + (PX_W + 20)) % (PX_W + 20) - 10;
    const ey = Math.floor(14 + ((i * 29) % (PX_GROUND - 24)) + (pic.still ? 0 : Math.sin(pic.now + i) * 3));
    pg.fillStyle = i % 3 === 0 ? emberAlt : emberColor;
    pg.fillRect(Math.floor(ex), ey, 1, 1);
  }

  const blind = isBlind(s.you);
  for (const b of [s.you, s.foe]) {
    const bodyCv = pic.bodies[b.side];
    const baked = BODY_EXTRAS.get(bodyCv);

    pg.save();
    const struck = s.fx.reduce(
      (m, f) => (f.side === b.side && (f.kind === 'hit' || f.kind === 'heavy') ? Math.max(m, (0.24 - f.t) * (f.kind === 'heavy' ? 16 : 8)) : m),
      0,
    );
    const breathBob = !pic.still && getRoom(b, 'lungs').pulse > 0 ? Math.round(Math.sin(pic.now * 2.1 + (b.side === 'foe' ? 1.5 : 0)) * 0.8) : 0;
    const hitDx = !pic.still && struck > 0 ? Math.round((b.side === 'you' ? -1 : 1) * struck) : 0;
    const recoilDx = !pic.still ? Math.round((b.side === 'you' ? -1 : 1) * anim.getRecoil(b.side) * 3.5) : 0;
    const totalDx = hitDx + recoilDx;
    const falling = anim.collapse.side === b.side ? anim.collapse.progress : 0;
    const fallDrop = Math.round(falling * falling * 26);

    if (totalDx !== 0 || breathBob !== 0 || fallDrop !== 0) pg.translate(totalDx, breathBob + fallDrop);
    if (falling > 0.01 && baked) {
      const pivX = (baked.bounds.minX + baked.bounds.maxX) * 0.5;
      const pivY = PX_GROUND;
      pg.translate(pivX, pivY);
      pg.rotate((b.side === 'you' ? -1 : 1) * falling * 0.14);
      pg.translate(-pivX, -pivY);
    }

    if (baked) drawPixelLegs(pg, b, baked, pic, true);
    pg.drawImage(bodyCv, 0, 0);

    const dark = b.side === 'foe' && blind;
    for (const r of b.rooms) drawPixelRoom(pg, b, r, pic, dark);
    drawPixelPowerVeins(pg, b, pic, dark);
    drawPixelDoors(pg, b, pic, dark);
    drawPixelVents(pg, b, pic, dark);
    if (!dark) drawPixelPeople(pg, b, pic);

    if (b.frenzy > 0) {
      pg.fillStyle = `rgba(227,73,59,${0.14 + 0.12 * (b.frenzy / Math.max(1, getFeedFrenzy(b)))})`;
      for (const r of b.rooms) {
        const k = pxRect(b.side, r);
        pg.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);
      }
    }

    if (!pic.still && anim.getHitFlash(b.side) > 0) {
      pg.fillStyle = 'rgba(250,242,220,0.28)';
      for (const r of b.rooms) {
        const k = pxRect(b.side, r);
        pg.fillRect(k.x + 1, k.y + 1, k.w - 2, k.h - 2);
      }
    }

    if (baked) {
      pg.drawImage(baked.cutawayRim, 0, 0);
      drawFadedOverRooms(pg, baked, 0.22, (lg) => drawPixelLegs(lg, b, baked, pic, false));
      drawHingedJaw(pg, b, baked, s, pic);
      const mf = anim.getMuzzleFlash(b.side);
      if (mf && !pic.still) {
        const f = b.side === 'you' ? 1 : -1;
        const tone = weaponTone(mf.weapon);
        const mx = Math.round(baked.sockets.jawPivot.x + f * 12);
        const my = Math.round(baked.sockets.jawPivot.y - 2);
        const reach = Math.max(3, Math.round(mf.t * 11));
        const spread = Math.max(2, Math.round(mf.t * 5));
        pg.fillStyle = MINERAL.ink;
        pg.beginPath();
        pg.moveTo(mx - f, my - spread - 1);
        pg.lineTo(mx + f * (reach + 1), my);
        pg.lineTo(mx - f, my + spread + 1);
        pg.closePath();
        pg.fill();
        pg.fillStyle = tone.fill;
        pg.beginPath();
        pg.moveTo(mx, my - spread);
        pg.lineTo(mx + f * reach, my);
        pg.lineTo(mx, my + spread);
        pg.closePath();
        pg.fill();
        pg.fillStyle = tone.glow;
        pg.fillRect(f > 0 ? mx : mx - Math.max(2, Math.round(reach * 0.5)), my - 1, Math.max(2, Math.round(reach * 0.5)), 2);
        pg.fillStyle = MINERAL.boneSpec;
        pg.fillRect(mx, my - 1, 2, 2);
      }
      drawEmitters(pg, b, baked, pic);
    }

    if (baked) {
      drawFadedOverRooms(pg, baked, 0.2, (lg) => drawPixelScab(lg, b, baked, anim, pic));
    } else {
      drawPixelScab(pg, b, baked, anim, pic);
    }
    pg.restore();
  }

  drawPixelShots(pg, s);
  drawChoreographedParticles(pg, anim);

  // Lub-dub oxblood suffocation border when crew are choking (impossible to miss at 0/100 breath)
  const rotStarve = getRotStarvesAt(s.you);
  if (s.you.breath < BREATH_CHOKE) {
    const t = pic.now * 4.4;
    const lubDub = pic.still
      ? 0.55
      : Math.min(1, Math.pow(Math.max(0, Math.sin(t)), 6) + 0.65 * Math.pow(Math.max(0, Math.sin(t - 0.55)), 6));
    const a = 0.24 + lubDub * 0.34;
    pg.fillStyle = `rgba(186,32,26,${a})`;
    pg.fillRect(0, 0, PX_W, 7); pg.fillRect(0, PX_H - 7, PX_W, 7);
    pg.fillRect(0, 7, 9, PX_H - 14); pg.fillRect(PX_W - 9, 7, 9, PX_H - 14);
    pg.fillStyle = `rgba(255,112,96,${lubDub * 0.45})`;
    pg.fillRect(0, 0, PX_W, 2); pg.fillRect(0, PX_H - 2, PX_W, 2);
  } else if (s.you.breath < rotStarve) {
    pg.fillStyle = 'rgba(40,77,92,0.28)';
    pg.fillRect(0, 0, PX_W, 5); pg.fillRect(0, PX_H - 5, PX_W, 5);
    pg.fillRect(0, 5, 6, PX_H - 10);
  } else if (s.you.frenzy > 0) {
    const p = pic.still ? 0.22 : 0.16 + 0.1 * Math.sin(pic.now * 8);
    pg.fillStyle = `rgba(227,73,59,${p})`;
    pg.fillRect(0, 0, 6, PX_H);
    pg.fillRect(0, 0, PX_W / 2, 4);
  }

  pg.fillStyle = 'rgba(12,9,8,0.26)';
  pg.fillRect(0, 0, PX_W, 3);
  pg.fillRect(0, PX_H - 3, PX_W, 3);

  // --- PASS 2: Crisp 2x Nearest-Neighbor Blit to 1280x426 ---
  let sx = 0, sy = 0;
  if (!pic.still) {
    const off = anim.getShakeOffset(pic.now);
    sx = off.x; sy = off.y;
  }
  g.save();
  if (sx !== 0 || sy !== 0) {
    g.fillStyle = MINERAL.void;
    g.fillRect(0, 0, FIELD_W, FIELD_H);
  }
  g.imageSmoothingEnabled = false;
  g.drawImage(buf.cv, 0, 0, PX_W, PX_H, sx, sy, FIELD_W, FIELD_H);
  g.restore();

  // --- PASS 3: Hi-Res Crisp Tactical Telemetry ---
  drawCrewNumbersHiRes(g, s.you, pic);
  drawHoverWalkPreviewHiRes(g, s.you, pic);
  drawRoomLabelsHiRes(g, s, pic, blind);
  drawVentLabelsHiRes(g, s, pic);
  drawEnemyIntentHiRes(g, s, pic, blind);
  drawTargetsAndAimHiRes(g, s, pic);

  // Staggered floating combat numbers
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const f of s.fx) {
    if (!f.text) continue;
    const m = hiMid(f.side, getRoom(s[f.side], f.room));
    const off = anim.getLabelOffset(f.id);
    const alpha = Math.min(1, (1.4 - f.t) * 2);
    g.globalAlpha = alpha;
    g.font = `800 ${f.kind === 'heavy' || f.kind === 'feed' ? 26 : f.kind === 'hit' ? 22 : 15}px system-ui, sans-serif`;
    const x = m.x + off.dx;
    const y = m.y + off.dy - (pic.still ? 16 : 14 + f.t * 26);
    g.lineWidth = 4.5; g.strokeStyle = MINERAL.ink; g.strokeText(f.text, x, y);
    g.fillStyle = f.kind === 'miss'
      ? MINERAL.lungBright
      : f.kind === 'scab'
        ? MINERAL.boneLight
        : f.kind === 'feed'
          ? MINERAL.cropBright
          : f.kind === 'ticks'
            ? MINERAL.tickBright
            : MINERAL.bloodFlare;
    g.fillText(f.text, x, y);
    g.globalAlpha = 1;
  }

  // Choking warning banner inside Mother Tallow's air space when breath hits zero
  if (s.you.breath < BREATH_CHOKE && !s.outcome) {
    const rw = 216, rh = 20, rx = LEFT.you + 148, ry = 56;
    const pulse = pic.still ? 0.9 : 0.65 + 0.35 * Math.sin(pic.now * 8);
    g.save();
    g.globalAlpha = pulse;
    g.fillStyle = 'rgba(54,10,10,0.92)'; g.fillRect(rx, ry, rw, rh);
    g.strokeStyle = MINERAL.bloodBright; g.lineWidth = 1.5; g.strokeRect(rx, ry, rw, rh);
    g.fillStyle = MINERAL.bloodFlare;
    g.font = '800 10.5px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(s.you.breath <= 0 ? '◆  SUFFOCATING · NO BREATH  ◆' : '◆  LOW BREATH · CREW CHOKING  ◆', rx + rw / 2, ry + rh / 2 + 0.5);
    g.restore();
  }

  if (pic.paused && !s.outcome) {
    const rw = 236, rh = 24, rx = FIELD_W / 2 - rw / 2 - 4, ry = 54;
    g.fillStyle = 'rgba(21,18,16,0.92)'; g.fillRect(rx, ry, rw, rh);
    g.strokeStyle = MINERAL.goldBright; g.lineWidth = 1.5; g.strokeRect(rx, ry, rw, rh);
    g.fillStyle = MINERAL.goldSpec;
    g.font = '800 11px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('◆  PAUSED · ORDERS ACTIVE  ◆', rx + rw / 2, ry + rh / 2 + 0.5);
  }
}
