import type { MegaRawSprite } from '../fpsMegaSprites';
import { BAYER_4X4, IS_LITTLE_ENDIAN, packRgba } from './buffer';
import type { FramePassContext, PortalViewSlot } from './types';

export function drawWorldPropSprite(
  fc: FramePassContext,
  spr: MegaRawSprite,
  screenXF: number,
  zBot: number,
  worldW: number,
  worldH: number,
  projScale: number,
  dist: number,
  lrIn: number,
  lgIn: number,
  lbIn: number,
  horizFog: number,
  flatMix: number,
  contactAO: boolean,
  propEyeZ: number,
  portalSlot: PortalViewSlot | null,
  blendMode: 'OPAQUE' | 'ENERGY' = 'OPAQUE',
  /** Glowing pixels keep their own colour, whatever light falls on them. */
  keepHue = false
): void {
  const { state, halfHBuf, BUF_W, BUF_H, fogR, fogG, fogB, u32 } = fc;
  const { colDirectMaxDist, colDirectPortalTop, colDirectPortalBot, depthBuf } = state;

  const haze = fc.look?.look;
  const hzFrom = haze?.haze?.[0] ?? 3.6;
  const hzSpan = haze?.haze?.[1] ?? 8.2;
  const hzMax = haze?.haze?.[2] ?? 0.84;
  const hzPit = haze?.pitHaze ?? 6.5;
  const spanW = worldW * projScale;
  const spanH = worldH * projScale;
  const x0F = screenXF - spanW * 0.5;
  const x1F = screenXF + spanW * 0.5;
  const y1F = halfHBuf + (propEyeZ - zBot) * projScale;
  const y0F = y1F - spanH;

  const x0 = Math.max(portalSlot ? portalSlot.minCol : 0, Math.ceil(x0F - 0.5));
  const x1 = Math.min(portalSlot ? portalSlot.maxCol : BUF_W - 1, Math.floor(x1F - 0.5));
  const y0 = Math.max(0, Math.ceil(y0F - 0.5));
  const y1 = Math.min(BUF_H - 1, Math.floor(y1F - 0.5));
  if (x0 > x1 || y0 > y1) return;

  let activeSpr = spr;
  if (spr.mips) {
    if (spanH < spr.h * 0.34 && spr.mips[1]) activeSpr = spr.mips[1];
    else if (spanH < spr.h * 0.68 && spr.mips[0]) activeSpr = spr.mips[0];
  }
  const sw = activeSpr.w;
  const sh = activeSpr.h;
  const invSpanW = 1 / Math.max(1e-4, spanW);
  const invSpanH = 1 / Math.max(1e-4, spanH);
  const sprR = activeSpr.r;
  const sprG = activeSpr.g;
  const sprB = activeSpr.b;
  const sprA = activeSpr.a;
  const sprEm = activeSpr.em;
  const isEnergy = blendMode === 'ENERGY';

  if (portalSlot) {
    const colEnterDist = portalSlot.colEnterDist;
    const colClipTop = portalSlot.colClipTop;
    const colClipBot = portalSlot.colClipBot;
    for (let y = y0; y <= y1; y++) {
      const vNorm = ((y + 0.5) - y0F) * invSpanH;
      const sy = Math.min(sh - 1, Math.max(0, (vNorm * sh) | 0));
      const worldZ = zBot + (1 - vNorm) * worldH;
      const pitShade = worldZ < -1.5 ? Math.max(0.28, 1 + (worldZ + 1.5) * 0.16) : 1.0;
      const aoFoot = contactAO && vNorm > 0.86 ? 0.72 + ((1 - vNorm) / 0.14) * 0.28 : 1.0;
      const vertFog =
        worldZ > hzFrom
          ? Math.min(hzMax, (worldZ - hzFrom) / hzSpan)
          : worldZ < -2.0
            ? Math.min(0.92, (-2.0 - worldZ) / hzPit)
            : 0;
      const rawFog = 1 - (1 - horizFog) * (1 - vertFog);
      const rowOff = y * BUF_W;
      const sprRowOff = sy * sw;
      const bayerRow = (y & 3) * 4;

      for (let x = x0; x <= x1; x++) {
        if (dist < colEnterDist[x] - 0.06 || y < colClipTop[x] || y > colClipBot[x]) {
          continue;
        }
        const pixIdx = rowOff + x;
        if (dist >= depthBuf[pixIdx]) continue;

        const uNorm = ((x + 0.5) - x0F) * invSpanW;
        const sx = Math.min(sw - 1, Math.max(0, (uNorm * sw) | 0));
        const sidx = sprRowOff + sx;

        if (isEnergy) {
          if (sprA[sidx] <= 4) continue;
          const af = sprA[sidx] * (1 / 255);
          const em = sprEm[sidx] * (1 / 255);
          const emMul = 0.35 + em * 0.95;
          const sr = Math.min(280, sprR[sidx] * lrIn * emMul);
          const sg = Math.min(280, sprG[sidx] * lgIn * emMul);
          const sb = Math.min(280, sprB[sidx] * lbIn * emMul);
          const effFog = rawFog * 0.25;
          const fr = sr + (fogR - sr) * effFog;
          const fg = sg + (fogG - sg) * effFog;
          const fb = sb + (fogB - sb) * effFog;
          const dst = u32[pixIdx];
          const dstR = IS_LITTLE_ENDIAN ? dst & 0xff : (dst >>> 24) & 0xff;
          const dstG = IS_LITTLE_ENDIAN ? (dst >>> 8) & 0xff : (dst >>> 16) & 0xff;
          const dstB = IS_LITTLE_ENDIAN ? (dst >>> 16) & 0xff : (dst >>> 8) & 0xff;
          const atten = 1 - af * (em >= 0.65 ? 0.22 : 0.42);
          const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.45;
          u32[pixIdx] = packRgba(
            dstR * atten + fr * af + dither,
            dstG * atten + fg * af + dither,
            dstB * atten + fb * af + dither
          );
          continue;
        }

        if (sprA[sidx] < 128) continue;

        const em = sprEm[sidx] * (1 / 255);
        let tr = sprR[sidx];
        let tg = sprG[sidx];
        let tb = sprB[sidx];
        if (flatMix > 0 && em < 0.25) {
          tr += (72 - tr) * flatMix;
          tg += (78 - tg) * flatMix;
          tb += (86 - tb) * flatMix;
        }
        const edgeCyl = em > 0.35 ? 1.0 : 0.86 + (1 - Math.abs(uNorm * 2 - 1)) * 0.18;
        const shadeMod = pitShade * aoFoot * edgeCyl * (keepHue && em > 0.3 ? Math.max(0, 1 - em) : 1);
        const wr = tr * (lrIn * shadeMod + em * 1.15);
        const wg = tg * (lgIn * shadeMod + em * 1.15);
        const wb = tb * (lbIn * shadeMod + em * 1.15);
        const effFog = em > 0.5 ? rawFog * 0.28 : rawFog;
        const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.65;

        depthBuf[pixIdx] = dist;
        u32[pixIdx] = packRgba(
          wr + (fogR - wr) * effFog + dither,
          wg + (fogG - wg) * effFog + dither,
          wb + (fogB - wb) * effFog + dither
        );
      }
    }
  } else {
    for (let y = y0; y <= y1; y++) {
      const vNorm = ((y + 0.5) - y0F) * invSpanH;
      const sy = Math.min(sh - 1, Math.max(0, (vNorm * sh) | 0));
      const worldZ = zBot + (1 - vNorm) * worldH;
      const pitShade = worldZ < -1.5 ? Math.max(0.28, 1 + (worldZ + 1.5) * 0.16) : 1.0;
      const aoFoot = contactAO && vNorm > 0.86 ? 0.72 + ((1 - vNorm) / 0.14) * 0.28 : 1.0;
      const vertFog =
        worldZ > hzFrom
          ? Math.min(hzMax, (worldZ - hzFrom) / hzSpan)
          : worldZ < -2.0
            ? Math.min(0.92, (-2.0 - worldZ) / hzPit)
            : 0;
      const rawFog = 1 - (1 - horizFog) * (1 - vertFog);
      const rowOff = y * BUF_W;
      const sprRowOff = sy * sw;
      const bayerRow = (y & 3) * 4;

      for (let x = x0; x <= x1; x++) {
        if (
          colDirectMaxDist[x] < dist &&
          y >= colDirectPortalTop[x] &&
          y <= colDirectPortalBot[x]
        ) {
          continue;
        }
        const pixIdx = rowOff + x;
        if (dist >= depthBuf[pixIdx]) continue;

        const uNorm = ((x + 0.5) - x0F) * invSpanW;
        const sx = Math.min(sw - 1, Math.max(0, (uNorm * sw) | 0));
        const sidx = sprRowOff + sx;

        if (isEnergy) {
          if (sprA[sidx] <= 4) continue;
          const af = sprA[sidx] * (1 / 255);
          const em = sprEm[sidx] * (1 / 255);
          const emMul = 0.35 + em * 0.95;
          const sr = Math.min(280, sprR[sidx] * lrIn * emMul);
          const sg = Math.min(280, sprG[sidx] * lgIn * emMul);
          const sb = Math.min(280, sprB[sidx] * lbIn * emMul);
          const effFog = rawFog * 0.25;
          const fr = sr + (fogR - sr) * effFog;
          const fg = sg + (fogG - sg) * effFog;
          const fb = sb + (fogB - sb) * effFog;
          const dst = u32[pixIdx];
          const dstR = IS_LITTLE_ENDIAN ? dst & 0xff : (dst >>> 24) & 0xff;
          const dstG = IS_LITTLE_ENDIAN ? (dst >>> 8) & 0xff : (dst >>> 16) & 0xff;
          const dstB = IS_LITTLE_ENDIAN ? (dst >>> 16) & 0xff : (dst >>> 8) & 0xff;
          const atten = 1 - af * (em >= 0.65 ? 0.22 : 0.42);
          const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.45;
          u32[pixIdx] = packRgba(
            dstR * atten + fr * af + dither,
            dstG * atten + fg * af + dither,
            dstB * atten + fb * af + dither
          );
          continue;
        }

        if (sprA[sidx] < 128) continue;

        const em = sprEm[sidx] * (1 / 255);
        let tr = sprR[sidx];
        let tg = sprG[sidx];
        let tb = sprB[sidx];
        if (flatMix > 0 && em < 0.25) {
          tr += (72 - tr) * flatMix;
          tg += (78 - tg) * flatMix;
          tb += (86 - tb) * flatMix;
        }
        const edgeCyl = em > 0.35 ? 1.0 : 0.86 + (1 - Math.abs(uNorm * 2 - 1)) * 0.18;
        const shadeMod = pitShade * aoFoot * edgeCyl * (keepHue && em > 0.3 ? Math.max(0, 1 - em) : 1);
        const wr = tr * (lrIn * shadeMod + em * 1.15);
        const wg = tg * (lgIn * shadeMod + em * 1.15);
        const wb = tb * (lbIn * shadeMod + em * 1.15);
        const effFog = em > 0.5 ? rawFog * 0.28 : rawFog;
        const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.65;

        depthBuf[pixIdx] = dist;
        u32[pixIdx] = packRgba(
          wr + (fogR - wr) * effFog + dither,
          wg + (fogG - wg) * effFog + dither,
          wb + (fogB - wb) * effFog + dither
        );
      }
    }
  }
}
