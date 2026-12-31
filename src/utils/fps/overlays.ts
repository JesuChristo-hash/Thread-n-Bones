import { drawLookBeam, type LookRuntime } from '../fpsMegaLook';
import { TEX_MASK, TEX_SIZE, type ProceduralTexture } from '../fpsTextures';
import { BAYER_4X4, packRgba } from './buffer';
import { NO_LIGHTS } from './layers';
import type { FramePassContext } from './types';

export const beamLooks: Array<LookRuntime | null> = [null, null, null, null];

export function compositeHeightmapBeams(
  fc: FramePassContext,
  soffitTex: ProceduralTexture,
  i: number,
  beamCount: number
): void {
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
  const {
    depthBuf,
    acuityFogLut,
    acuityFlatLut,
    beamEnter,
    beamExit,
    beamCeilH,
    beamTopH,
    beamClipTop,
    beamClipBot,
    beamInside,
    beamEyeZ,
    beamCamX,
    beamCamY,
    beamDirX,
    beamDirY,
  } = state;
  const fasciaTex = texSet.wallB;

  for (let b = beamCount - 1; b >= 0; b--) {
    const bTop = beamClipTop[b];
    const bBot = beamClipBot[b];
    if (bTop > bBot) continue;

    const dEnt = beamEnter[b];
    const dExt = beamExit[b];
    const cH = beamCeilH[b];
    const tH = beamTopH[b];
    const inside = beamInside[b] === 1;
    const bEyeZ = beamEyeZ[b];
    const bCamX = beamCamX[b];
    const bCamY = beamCamY[b];
    const bDirX = beamDirX[b];
    const bDirY = beamDirY[b];

    const bLook = beamLooks[b];
    if (bLook) {
      drawLookBeam(
        fc, bLook, soffitTex, fasciaTex, i, bTop, bBot, dEnt, dExt, cH, tH, inside, bEyeZ,
        bCamX, bCamY, bDirX, bDirY, bLook === fc.look ? fc.dynOnlyLights : NO_LIGHTS
      );
      continue;
    }

    const yEntTop = Math.floor(halfHBuf + ((bEyeZ - tH) * fc.projH) / dEnt);
    const yEntBot = Math.floor(halfHBuf + ((bEyeZ - cH) * fc.projH) / dEnt);

    if (bEyeZ < cH - 0.02) {
      const yFarCeil = Math.ceil(halfHBuf + ((bEyeZ - cH) * fc.projH) / dExt);
      const sStart = Math.max(bTop, inside ? 0 : yEntBot + 1);
      const sEnd = Math.min(bBot, Math.floor(halfHBuf) - 1, yFarCeil);
      const cDiff = cH - bEyeZ;
      for (let y = sStart; y <= sEnd; y++) {
        const p = halfHBuf - y;
        const rowDist = p > 0.5 ? (cDiff * fc.projH) / p : 48;
        const pixIdx = y * BUF_W + i;
        if (rowDist >= depthBuf[pixIdx]) continue;
        const cx = bCamX + bDirX * rowDist;
        const cy = bCamY + bDirY * rowDist;
        const tx = ((cx * TEX_SIZE) | 0) & TEX_MASK;
        const ty = ((cy * TEX_SIZE) | 0) & TEX_MASK;
        const tidx = (ty << 7) | tx;
        const aIdx = rowDist <= 0 ? 0 : rowDist >= 47.9375 ? 767 : (rowDist * 16) | 0;
        const horizFog = acuityFogLut[aIdx];
        const flatMix = acuityFlatLut[aIdx];
        const lanFalloff = lanStrength / (1 + rowDist * rowDist * 0.18);
        const lr = baseAmbient * 0.8 + lanFalloff * lanR * 0.65;
        const lg = baseAmbient * 0.8 + lanFalloff * lanG * 0.65;
        const lb = baseAmbient * 0.8 + lanFalloff * lanB * 0.65;
        let tr = soffitTex.r[tidx];
        let tg = soffitTex.g[tidx];
        let tb = soffitTex.b[tidx];
        if (flatMix > 0) {
          tr += (60 - tr) * flatMix;
          tg += (65 - tg) * flatMix;
          tb += (72 - tb) * flatMix;
        }
        const cr = tr * lr;
        const cg = tg * lg;
        const cb = tb * lb;
        const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;
        depthBuf[pixIdx] = rowDist;
        u32[pixIdx] = packRgba(
          cr + (fogR - cr) * horizFog + dither,
          cg + (fogG - cg) * horizFog + dither,
          cb + (fogB - cb) * horizFog + dither
        );
      }
    }

    if (!inside && tH > cH) {
      const fStart = Math.max(bTop, yEntTop);
      const fEnd = Math.min(bBot, yEntBot);
      if (fStart <= fEnd) {
        const hx = bCamX + bDirX * dEnt;
        const hy = bCamY + bDirY * dEnt;
        const texX = (((hx + hy) * TEX_SIZE) | 0) & TEX_MASK;
        const lanAtt = lanStrength / (1 + dEnt * dEnt * 0.17);
        const lr = (baseAmbient + lanAtt * lanR) * 0.92;
        const lg = (baseAmbient + lanAtt * lanG) * 0.92;
        const lb = (baseAmbient + lanAtt * lanB) * 0.92;
        const aIdxEnt = dEnt <= 0 ? 0 : dEnt >= 47.9375 ? 767 : (dEnt * 16) | 0;
        const horizFog = acuityFogLut[aIdxEnt];
        const flatMix = acuityFlatLut[aIdxEnt];
        for (let y = fStart; y <= fEnd; y++) {
          const pixIdx = y * BUF_W + i;
          if (dEnt >= depthBuf[pixIdx]) continue;
          const worldZ = bEyeZ - ((y - halfHBuf) * dEnt) / fc.projH;
          const texY = (((64.0 - worldZ) * 0.5 * TEX_SIZE) | 0) & TEX_MASK;
          const tidx = (texY << 7) | texX;
          const isEdge = y === fStart || y === fEnd;
          let tr = fasciaTex.r[tidx];
          let tg = fasciaTex.g[tidx];
          let tb = fasciaTex.b[tidx];
          if (flatMix > 0) {
            tr += (66 - tr) * flatMix;
            tg += (71 - tg) * flatMix;
            tb += (78 - tb) * flatMix;
          }
          const edgeMod = isEdge ? 0.74 : 1.0;
          const wr = tr * lr * edgeMod;
          const wg = tg * lg * edgeMod;
          const wb = tb * lb * edgeMod;
          const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;
          depthBuf[pixIdx] = dEnt;
          u32[pixIdx] = packRgba(
            wr + (fogR - wr) * horizFog + dither,
            wg + (fogG - wg) * horizFog + dither,
            wb + (fogB - wb) * horizFog + dither
          );
        }
      }
    }
  }
}

export const NACHT_PLANK_BANDS: ReadonlyArray<readonly [number, number]> = [
  [0.56, 0.72],
  [0.84, 1.00],
  [1.12, 1.28],
  [1.40, 1.56],
];

export function compositeBarricadeSlats(
  fc: FramePassContext,
  i: number,
  slatCount: number
): void {
  const { state, u32, BUF_W, halfHBuf, fogR, fogG, fogB } = fc;
  const {
    depthBuf,
    slatDist,
    slatWallX,
    slatPlanks,
    slatEyeZ,
    slatClipTop,
    slatClipBot,
    slatR,
    slatG,
    slatB,
    slatFog,
  } = state;

  for (let s = slatCount - 1; s >= 0; s--) {
    const sDist = slatDist[s];
    const wX = slatWallX[s];
    const planks = slatPlanks[s];
    const sEyeZ = slatEyeZ[s];
    const cTop = slatClipTop[s];
    const cBot = slatClipBot[s];
    if (cTop > cBot) continue;

    const slr = slatR[s];
    const slg = slatG[s];
    const slb = slatB[s];
    const sFog = slatFog[s];

    // Steel window jamb framing (z = 0.44 .. 1.85) so breached windows remain readable
    if (wX < 0.085 || wX > 0.915) {
      const jTop = Math.max(cTop, Math.floor(halfHBuf + ((sEyeZ - 1.85) * fc.projH) / sDist));
      const jBot = Math.min(cBot, Math.ceil(halfHBuf + ((sEyeZ - 0.44) * fc.projH) / sDist));
      const isEdge = wX > 0.065 && wX < 0.935;
      for (let y = jTop; y <= jBot; y++) {
        const pixIdx = y * BUF_W + i;
        if (sDist >= depthBuf[pixIdx]) continue;
        const jr = (isEdge ? 72 : 44) * slr;
        const jg = (isEdge ? 82 : 52) * slg;
        const jb = (isEdge ? 94 : 62) * slb;
        const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.65;
        depthBuf[pixIdx] = sDist;
        u32[pixIdx] = packRgba(
          jr + (fogR - jr) * sFog + dither,
          jg + (fogG - jg) * sFog + dither,
          jb + (fogB - jb) * sFog + dither
        );
      }
    }

    // Weathered timber barricade planks with alternating tilt, iron nail plates & splintered grain
    const grain = Math.sin(wX * 36) * 11;
    const isClamp = wX < 0.16 || wX > 0.84;
    const isNailBolt = (Math.abs(wX - 0.11) < 0.022 || Math.abs(wX - 0.89) < 0.022);
    const fullPlanks = Math.floor(planks);
    const animFrac = planks - fullPlanks;
    const drawCount = Math.min(NACHT_PLANK_BANDS.length, animFrac > 0.02 ? fullPlanks + 1 : fullPlanks);
    for (let p = 0; p < drawCount; p++) {
      const band = NACHT_PLANK_BANDS[p];
      if (!band) break;
      const isAnimPlank = p === fullPlanks && animFrac > 0.02;
      const animDrop = isAnimPlank ? (1 - animFrac) * 0.34 : 0;
      const snapEm = isAnimPlank && animFrac > 0.80 ? 0.55 : 0;
      const tilt = (p % 2 === 0 ? 1 : -1) * (wX - 0.5) * 0.044;
      const clampRust = isClamp && Math.sin(wX * 40 + p * 3) > 0.3 ? 12 : 0;
      const knotMatch = !isClamp && Math.abs(wX - (0.34 + p * 0.11)) < 0.04;
      const plankTone = 0.86 + (p % 2) * 0.14;
      const yTopF = halfHBuf + ((sEyeZ - (band[1] - animDrop + tilt)) * fc.projH) / sDist;
      const yBotF = halfHBuf + ((sEyeZ - (band[0] - animDrop + tilt)) * fc.projH) / sDist;
      const invSpan = 1 / Math.max(1, yBotF - yTopF);
      const yTop = Math.max(cTop, Math.floor(yTopF));
      const yBot = Math.min(cBot, Math.ceil(yBotF));
      for (let y = yTop; y <= yBot; y++) {
        const pixIdx = y * BUF_W + i;
        if (sDist >= depthBuf[pixIdx]) continue;
        const vNorm = (y - yTopF) * invSpan;
        let br: number;
        let bg: number;
        let bb: number;
        let em = snapEm;
        if (isClamp) {
          if (isNailBolt && (Math.abs(vNorm - 0.28) < 0.14 || Math.abs(vNorm - 0.72) < 0.14)) {
            br = 128;
            bg = 132;
            bb = 138;
          } else {
            const cShade = vNorm < 0.16 ? 1.15 : vNorm > 0.84 ? 0.52 : 0.92;
            br = (48 + clampRust) * cShade;
            bg = 50 * cShade;
            bb = (54 - clampRust * 0.4) * cShade;
          }
        } else {
          const woodGrain = grain + (((((y + p * 3) ^ ((wX * 32) | 0)) & 7) - 3.5) * 2.5);
          const knot = knotMatch && Math.abs(vNorm - 0.5) < 0.22 ? -28 : 0;
          const bevel = vNorm < 0.16 ? 1.26 : vNorm > 0.80 ? 0.46 : 1.0;
          br = Math.max(20, Math.min(220, (118 + woodGrain + knot) * bevel * plankTone));
          bg = Math.max(15, Math.min(180, (82 + woodGrain * 0.7 + knot * 0.7) * bevel * plankTone));
          bb = Math.max(10, Math.min(130, (48 + woodGrain * 0.45 + knot * 0.5) * bevel * plankTone));
        }
        const wr = br * (slr + em);
        const wg = bg * (slg + em);
        const wb = bb * (slb + em);
        const effFog = em > 0.4 ? sFog * 0.35 : sFog;
        const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.65;
        depthBuf[pixIdx] = sDist;
        u32[pixIdx] = packRgba(
          wr + (fogR - wr) * effFog + dither,
          wg + (fogG - wg) * effFog + dither,
          wb + (fogB - wb) * effFog + dither
        );
      }
    }
  }
}
