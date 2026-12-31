import { SAMPLE as LOOK_LIGHT, lightProp } from '../fpsMegaLook';
import { TEX_MASK, TEX_SIZE, type ProceduralTexture } from '../fpsTextures';
import { BAYER_4X4, packRgba, wallTexU } from './buffer';
import { NO_LIGHTS } from './layers';
import type { DynamicLight, FramePassContext } from './types';

export const S03_MAX_SEGS = 48;

export const S03_PITCH = 4.0;

export const S03_SLAB_T = 0.42;

export const s03SegSide = new Int8Array(S03_MAX_SEGS);

export const s03SegEnt = new Float32Array(S03_MAX_SEGS);

export const s03SegExt = new Float32Array(S03_MAX_SEGS);

export const s03SegH0 = new Float32Array(S03_MAX_SEGS);

export function isSector03RingCell(wx: number, wy: number, floorHGrid: number[][] | null): boolean {
  if (!floorHGrid) return false;
  if (wx < 12 || wx > 19 || wy < 12 || wy > 19) return false;
  if (wx >= 14 && wx <= 17 && wy >= 14 && wy <= 17) return false;
  const h = floorHGrid[wy]?.[wx];
  return h !== undefined && h > -5.5;
}

export function getSector03RingH0(wx: number, wy: number): number {
  if (wy >= 18) {
    if (wx <= 13) return 3.5;
    if (wx === 14) return 3.75;
    if (wx <= 16) return 0.0;
    if (wx === 17) return 0.25;
    return 0.5;
  }
  if (wy <= 13) {
    if (wx >= 18) return 1.5;
    if (wx === 17) return 1.75;
    if (wx >= 15) return 2.0;
    if (wx === 14) return 2.25;
    return 2.5;
  }
  if (wx >= 18) {
    if (wy === 17) return 0.75;
    if (wy >= 15) return 1.0;
    return 1.25;
  }
  if (wy === 14) return 2.75;
  if (wy <= 16) return 3.0;
  return 3.25;
}

export function drawSector03HelixColumn(
  fc: FramePassContext,
  floorTex: ProceduralTexture,
  soffitTex: ProceduralTexture,
  i: number,
  segCount: number,
  curEyeZ: number,
  curCamX: number,
  curCamY: number,
  curRayDirX: number,
  curRayDirY: number,
  curLanX: number,
  curLanY: number,
  curLights: DynamicLight[],
  useLightmap = false
): void {
  if (segCount <= 0) return;
  const {
    state,
    texSet,
    u32,
    BUF_W,
    BUF_H,
    halfHBuf,
    lanR,
    lanG,
    lanB,
    lanStrength,
    baseAmbient,
    fogR,
    fogG,
    fogB,
  } = fc;
  const { depthBuf, acuityFogLut, acuityFlatLut } = state;
  const riserTex = texSet.wallA;
  const { look } = fc;
  const nose = look?.look.stepLight;
  const curNumLights = look ? 0 : curLights.length;

  for (let s = 0; s < segCount; s++) {
    const dEnt = s03SegEnt[s];
    if (dEnt > 12) break;
    const dExt = s03SegExt[s];
    if (dExt <= dEnt + 1e-4) continue;
    const h0 = s03SegH0[s];
    const side = s03SegSide[s];
    const kCenter = Math.round((curEyeZ - h0) / S03_PITCH);

    for (let k = kCenter - 1; k <= kCenter + 1; k++) {
      const topZ = h0 + k * S03_PITCH;
      const botZ = topZ - S03_SLAB_T;
      if (topZ < curEyeZ - 3.65 || botZ > curEyeZ + 3.65) continue;

      // 1. Entry vertical fascia / stair riser at dEnt
      if (side >= 0 && dEnt > 0.085) {
        const yTopF = halfHBuf + ((curEyeZ - topZ) * fc.projH) / dEnt;
        const yBotF = halfHBuf + ((curEyeZ - botZ) * fc.projH) / dEnt;
        const fStart = Math.max(0, Math.floor(yTopF));
        const fEnd = Math.min(BUF_H - 1, Math.ceil(yBotF));
        if (fStart <= fEnd) {
          let wallX = side === 0 ? curCamY + dEnt * curRayDirY : curCamX + dEnt * curRayDirX;
          wallX -= Math.floor(wallX);
          const texX = wallTexU(wallX, side, curRayDirX, curRayDirY);
          const sideShade = side === 1 ? 0.72 : 0.90;
          const hx = curCamX + curRayDirX * dEnt;
          const hy = curCamY + curRayDirY * dEnt;
          const ldx0 = hx - curLanX;
          const ldy0 = hy - curLanY;
          const lanAtt = lanStrength / (1 + (ldx0 * ldx0 + ldy0 * ldy0) * 0.17);
          let lr = (baseAmbient + lanAtt * lanR) * sideShade;
          let lg = (baseAmbient + lanAtt * lanG) * sideShade;
          let lb = (baseAmbient + lanAtt * lanB) * sideShade;
          const aIdx = dEnt <= 0 ? 0 : dEnt >= 47.9375 ? 767 : (dEnt * 16) | 0;
          const horizFog = acuityFogLut[aIdx];
          const flatMix = acuityFlatLut[aIdx];
          if (curNumLights > 0 && horizFog < 0.92) {
            for (let l = 0; l < curNumLights; l++) {
              const lt = curLights[l];
              const ldx = hx - lt.x;
              const ldy = hy - lt.y;
              const d2 = ldx * ldx + ldy * ldy;
              if (d2 * lt.invRadiusSq < 1) {
                const att = (1 - d2 * lt.invRadiusSq) * lt.intensity * sideShade;
                lr += lt.r * att;
                lg += lt.g * att;
                lb += lt.b * att;
              }
            }
          }
          if (look) {
            lightProp(fc, look, hx - curRayDirX * 0.05, hy - curRayDirY * 0.05, curLanX, curLanY, fc.dynOnlyLights);
            lr = LOOK_LIGHT[0] * sideShade;
            lg = LOOK_LIGHT[1] * sideShade;
            lb = LOOK_LIGHT[2] * sideShade;
          }
          const midZ = (topZ + botZ) * 0.5;
          const vertFog =
            midZ > curEyeZ + 1.7
              ? Math.min(1.0, (midZ - (curEyeZ + 1.7)) / 1.65)
              : midZ < curEyeZ - 1.7
                ? Math.min(1.0, (curEyeZ - 1.7 - midZ) / 1.65)
                : 0;
          const effFog = 1 - (1 - horizFog) * (1 - vertFog);

          for (let y = fStart; y <= fEnd; y++) {
            const pixIdx = y * BUF_W + i;
            if (dEnt >= depthBuf[pixIdx]) continue;
            const worldZ = curEyeZ - ((y - halfHBuf) * dEnt) / fc.projH;
            const texY = (((64.0 - worldZ) * 0.5 * TEX_SIZE) | 0) & TEX_MASK;
            const tidx = (texY << 7) | texX;
            let tr = riserTex.r[tidx];
            let tg = riserTex.g[tidx];
            let tb = riserTex.b[tidx];
            if (flatMix > 0) {
              tr += (72 - tr) * flatMix;
              tg += (77 - tg) * flatMix;
              tb += (84 - tb) * flatMix;
            }
            const edgeShade = y === fStart ? 1.12 : y === fEnd ? 0.68 : 1.0;
            let wr = tr * lr * edgeShade;
            let wg = tg * lg * edgeShade;
            let wb = tb * lb * edgeShade;
            const under = topZ - worldZ;
            if (nose && under > 0.025 && under < 0.06) {
              wr = nose[0] * nose[3];
              wg = nose[1] * nose[3];
              wb = nose[2] * nose[3];
            }
            const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;
            depthBuf[pixIdx] = dEnt;
            u32[pixIdx] = packRgba(
              wr + (fogR - wr) * effFog + dither,
              wg + (fogG - wg) * effFog + dither,
              wb + (fogB - wb) * effFog + dither
            );
          }
        }
      }

      // 2. Top walkable tread (visible when camera eye is above topZ)
      if (curEyeZ > topZ + 0.01) {
        const hDiff = curEyeZ - topZ;
        const yFar = Math.max(Math.ceil(halfHBuf) + 1, Math.floor(halfHBuf + (hDiff * fc.projH) / dExt));
        const yNear = Math.min(BUF_H - 1, Math.ceil(halfHBuf + (hDiff * fc.projH) / dEnt));
        if (yFar <= yNear) {
          const vertFog =
            topZ < curEyeZ - 1.7 ? Math.min(1.0, (curEyeZ - 1.7 - topZ) / 1.65) : 0;
          const elevShade = topZ < curEyeZ - 1.2 ? 0.84 : 1.02;
          let lr = baseAmbient * elevShade;
          let lg = baseAmbient * elevShade;
          let lb = baseAmbient * elevShade;
          let litInit = false;
          for (let y = yFar; y <= yNear; y++) {
            const p = y - halfHBuf;
            if (p <= 0.5) continue;
            let rowDist = (hDiff * fc.projH) / p;
            if (rowDist < dEnt) rowDist = dEnt;
            else if (rowDist > dExt) rowDist = dExt;
            const pixIdx = y * BUF_W + i;
            if (rowDist >= depthBuf[pixIdx]) continue;
            const fx = curCamX + curRayDirX * rowDist;
            const fy = curCamY + curRayDirY * rowDist;
            const tx = ((fx * TEX_SIZE) | 0) & TEX_MASK;
            const ty = ((fy * TEX_SIZE) | 0) & TEX_MASK;
            const tidx = (ty << 7) | tx;
            const aIdx = rowDist <= 0 ? 0 : rowDist >= 47.9375 ? 767 : (rowDist * 16) | 0;
            const horizFog = acuityFogLut[aIdx];
            const flatMix = acuityFlatLut[aIdx];
            const effFog = 1 - (1 - horizFog) * (1 - vertFog);
            if (!litInit || (y & 3) === 0) {
              litInit = true;
              const ldx0 = fx - curLanX;
              const ldy0 = fy - curLanY;
              const lanFalloff = lanStrength / (1 + (ldx0 * ldx0 + ldy0 * ldy0) * 0.16);
              lr = (baseAmbient + lanFalloff * lanR) * elevShade;
              lg = (baseAmbient + lanFalloff * lanG) * elevShade;
              lb = (baseAmbient + lanFalloff * lanB) * elevShade;
              if (look) {
                lightProp(fc, look, fx, fy, curLanX, curLanY, fc.dynOnlyLights);
                lr = LOOK_LIGHT[0] * elevShade;
                lg = LOOK_LIGHT[1] * elevShade;
                lb = LOOK_LIGHT[2] * elevShade;
              }
              if (curNumLights > 0 && effFog < 0.90) {
                for (let l = 0; l < curNumLights; l++) {
                  const lt = curLights[l];
                  const ldx = fx - lt.x;
                  const ldy = fy - lt.y;
                  const d2 = ldx * ldx + ldy * ldy;
                  if (d2 * lt.invRadiusSq < 1) {
                    const att = (1 - d2 * lt.invRadiusSq) * lt.intensity;
                    lr += lt.r * att;
                    lg += lt.g * att;
                    lb += lt.b * att;
                  }
                }
              }
            }
            let tr = floorTex.r[tidx];
            let tg = floorTex.g[tidx];
            let tb = floorTex.b[tidx];
            if (flatMix > 0) {
              tr += (68 - tr) * flatMix;
              tg += (73 - tg) * flatMix;
              tb += (80 - tb) * flatMix;
            }
            const cr = tr * lr;
            const cg = tg * lg;
            const cb = tb * lb;
            const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;
            depthBuf[pixIdx] = rowDist;
            u32[pixIdx] = packRgba(
              cr + (fogR - cr) * effFog + dither,
              cg + (fogG - cg) * effFog + dither,
              cb + (fogB - cb) * effFog + dither
            );
          }
        }
      }

      // 3. Underside soffit (visible when camera eye is below botZ)
      if (curEyeZ < botZ - 0.01) {
        const cDiff = botZ - curEyeZ;
        const yNear = Math.max(0, Math.floor(halfHBuf - (cDiff * fc.projH) / dEnt));
        const yFar = Math.min(Math.floor(halfHBuf) - 1, Math.ceil(halfHBuf - (cDiff * fc.projH) / dExt));
        if (yNear <= yFar) {
          const vertFog =
            botZ > curEyeZ + 1.7 ? Math.min(1.0, (botZ - (curEyeZ + 1.7)) / 1.65) : 0;
          for (let y = yNear; y <= yFar; y++) {
            const p = halfHBuf - y;
            if (p <= 0.5) continue;
            let rowDist = (cDiff * fc.projH) / p;
            if (rowDist < dEnt) rowDist = dEnt;
            else if (rowDist > dExt) rowDist = dExt;
            const pixIdx = y * BUF_W + i;
            if (rowDist >= depthBuf[pixIdx]) continue;
            const cx = curCamX + curRayDirX * rowDist;
            const cy = curCamY + curRayDirY * rowDist;
            const tx = ((cx * TEX_SIZE) | 0) & TEX_MASK;
            const ty = ((cy * TEX_SIZE) | 0) & TEX_MASK;
            const tidx = (ty << 7) | tx;
            const aIdx = rowDist <= 0 ? 0 : rowDist >= 47.9375 ? 767 : (rowDist * 16) | 0;
            const horizFog = acuityFogLut[aIdx];
            const flatMix = acuityFlatLut[aIdx];
            const effFog = 1 - (1 - horizFog) * (1 - vertFog);
            const lanFalloff = lanStrength / (1 + rowDist * rowDist * 0.18);
            let lr = baseAmbient * 0.72 + lanFalloff * lanR * 0.56;
            let lg = baseAmbient * 0.72 + lanFalloff * lanG * 0.56;
            let lb = baseAmbient * 0.72 + lanFalloff * lanB * 0.56;
            if (look) {
              if (y === yNear || (y & 3) === 0) lightProp(fc, look, cx, cy, curLanX, curLanY, NO_LIGHTS);
              lr = LOOK_LIGHT[0] * 0.7;
              lg = LOOK_LIGHT[1] * 0.7;
              lb = LOOK_LIGHT[2] * 0.7;
            }
            let tr = soffitTex.r[tidx];
            let tg = soffitTex.g[tidx];
            let tb = soffitTex.b[tidx];
            if (flatMix > 0) {
              tr += (58 - tr) * flatMix;
              tg += (63 - tg) * flatMix;
              tb += (70 - tb) * flatMix;
            }
            const cr = tr * lr;
            const cg = tg * lg;
            const cb = tb * lb;
            const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;
            depthBuf[pixIdx] = rowDist;
            u32[pixIdx] = packRgba(
              cr + (fogR - cr) * effFog + dither,
              cg + (fogG - cg) * effFog + dither,
              cb + (fogB - cb) * effFog + dither
            );
          }
        }
      }
    }
  }
}
