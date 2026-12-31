import { TEX_MASK, TEX_SIZE } from '../fpsTextures';
import type { FpsRendererState } from './types';

export const BUF_W = 640;

export const BUF_H = 360;

export const FOV_SCALE = 0.74;

// Wall u-coordinate. wallX is the world-space fraction along the wall face, which runs
// mirrored on screen for two of the four face orientations (side 0 with rayDirX < 0,
// side 1 with rayDirY > 0). Flip those so asymmetric art (text, glyphs) reads the same on every face.
export function wallTexU(wallX: number, side: number, rayDirX: number, rayDirY: number): number {
  const u = Math.min(TEX_MASK, Math.max(0, (wallX * TEX_SIZE) | 0));
  return (side === 0 ? rayDirX < 0 : rayDirY > 0) ? TEX_MASK - u : u;
}

export const IS_LITTLE_ENDIAN =
  new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] === 0x04;

export const SIN_LUT = new Float32Array(256);
for (let i = 0; i < 256; i++) SIN_LUT[i] = Math.sin((i / 256) * Math.PI * 2);

export const fastSin = (rad: number) => SIN_LUT[((rad * 40.74366543152521) | 0) & 255];

// 4x4 Ordered Bayer matrix centered around 0 (-7.5..+7.5)
export const BAYER_4X4 = new Int8Array([
  -8,  0, -6,  2,
   4, -4,  6, -2,
  -5,  3, -7,  1,
   7, -1,  5, -3,
]);

export function packRgba(r: number, g: number, b: number): number {
  const ri = r <= 0 ? 0 : r >= 255 ? 255 : r | 0;
  const gi = g <= 0 ? 0 : g >= 255 ? 255 : g | 0;
  const bi = b <= 0 ? 0 : b >= 255 ? 255 : b | 0;
  return IS_LITTLE_ENDIAN
    ? 0xff000000 | (bi << 16) | (gi << 8) | ri
    : (ri << 24) | (gi << 16) | (bi << 8) | 0xff;
}

export function wrapRel(d: number, size: number, wrapAround?: boolean): number {
  if (!wrapAround) return d;
  let r = d % size;
  if (r > size * 0.5) r -= size;
  else if (r < -size * 0.5) r += size;
  return r;
}

export function ensureAcuityLuts(state: FpsRendererState, fogDensity: number, view = 1): void {
  if (state.acuityLutFogDensity === fogDensity && state.acuityLutView === view) return;
  state.acuityLutFogDensity = fogDensity;
  state.acuityLutView = view;
  const fogLut = state.acuityFogLut;
  const flatLut = state.acuityFlatLut;
  for (let i = 0; i < 768; i++) {
    const d = (i * 0.0625) / view;
    if (d <= 4.5) {
      fogLut[i] = (d / 4.5) * 0.14;
      flatLut[i] = 0;
    } else if (d <= 13.5) {
      const mt = (d - 4.5) * (1 / 9.0);
      fogLut[i] = 0.14 + mt * 0.54;
      flatLut[i] = mt * 0.68;
    } else {
      fogLut[i] = Math.min(1, 0.68 + (1 - Math.exp(-(d - 13.5) * fogDensity * 1.4)) * 0.32);
      flatLut[i] = 0.68;
    }
  }
}

export function getCellFloorH(fhG: number[][], gx: number, gy: number, mapW: number, mapH: number): number {
  const wx = gx >= 0 && gx < mapW ? gx : ((gx % mapW) + mapW) % mapW;
  const wy = gy >= 0 && gy < mapH ? gy : ((gy % mapH) + mapH) % mapH;
  return fhG[wy][wx];
}

export function getCellCeilH(chG: number[][] | null, gx: number, gy: number, mapW: number, mapH: number): number {
  if (!chG) return 99;
  const wx = gx >= 0 && gx < mapW ? gx : ((gx % mapW) + mapW) % mapW;
  const wy = gy >= 0 && gy < mapH ? gy : ((gy % mapH) + mapH) % mapH;
  return chG[wy][wx];
}

export function getCellCeilTop(cthG: number[][] | null, gx: number, gy: number, mapW: number, mapH: number): number {
  if (!cthG) return 99;
  const wx = gx >= 0 && gx < mapW ? gx : ((gx % mapW) + mapW) % mapW;
  const wy = gy >= 0 && gy < mapH ? gy : ((gy % mapH) + mapH) % mapH;
  return cthG[wy][wx];
}

export function normalizeAngleDiff(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}
