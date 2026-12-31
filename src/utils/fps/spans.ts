import { getNachtMapConfig, type NachtMapId } from '../../data/dungeonLayouts';
import type { MegaWeaponId } from '../../data/megaWeapons';
import { drawLookFace, drawLookWall, type LookRuntime } from '../fpsMegaLook';
import { TEX_MASK, TEX_SIZE, type ProceduralTexture } from '../fpsTextures';
import { BAYER_4X4, packRgba, wallTexU } from './buffer';
import { NO_LIGHTS, isS07PointClean, isS08GlitchCell } from './layers';
import type { DynamicLight, FramePassContext } from './types';

export function drawHeightmapFloorSpan(
  fc: FramePassContext,
  floorTex: ProceduralTexture,
  i: number,
  yTop: number,
  yClipBottom: number,
  curH: number,
  curEyeZ: number,
  curCamX: number,
  curCamY: number,
  curRayDirX: number,
  curRayDirY: number,
  curLanX: number,
  curLanY: number,
  curLights: DynamicLight[],
  useLightmap = false,
  curFloorHGrid: number[][] | null = null
): void {
  const {
    state,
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
    staticLmW,
    staticLmH,
    staticLmR,
    staticLmG,
    staticLmB,
    megaStripEnabled,
    megaStripR,
    megaStripG,
    megaStripB,
    megaStripEm,
    megaStripPulse,
    megaStripMask,
    mapW,
    mapH,
  } = fc;
  const { depthBuf, acuityFogLut, acuityFlatLut } = state;
  const isMegaFloorStrip = megaStripEnabled && curH < -0.02 && curH > -0.15;
  const isS07Floor = fc.layout.id === 'megastructure-07';
  const isS07DarkBridge = isS07Floor && curH < -0.015 && curH > -0.08;
  const isS07LitBridgeNS = isS07Floor && curH > 0.015 && curH < 0.045;
  const isS07LitBridgeEW = isS07Floor && curH >= 0.045 && curH < 0.055;
  const isS07LitBridgeDiag = isS07Floor && curH >= 0.055 && curH < 0.08;
  const isS07LitBridge = isS07LitBridgeNS || isS07LitBridgeEW || isS07LitBridgeDiag;
  const s07Breath = isS07Floor ? 0.86 + 0.14 * Math.sin(fc.t * 1.45) : 1;
  const s07SagWave = isS07Floor ? Math.max(0, Math.sin(fc.t * 0.72) * Math.sin(fc.t * 1.13)) : 0;
  const s07CleanFloorTex = isS07Floor && fc.s07CleanTexSet ? fc.s07CleanTexSet.floor : null;
  const s07Mask = isS07Floor ? fc.s07CleanMask : 0;
  const s08GlitchFloorTex = fc.s08GlitchTexSet ? fc.s08GlitchTexSet.floor : null;
  const s08GlitchTick = s08GlitchFloorTex ? ((fc.t * 1.9) | 0) : 0;
  const s07BridgePulse = isS07LitBridge
    ? 0.84 + 0.16 * Math.sin(fc.t * 1.9) - s07SagWave * 0.16
    : 1;
  const hDiff = curEyeZ - curH;
  const hProj = hDiff * fc.projH;
  const elevShade = curH < -0.5 ? 0.84 : curH > 0.5 ? 1.08 : 1.0;
  const curNumLights = curLights.length;
  const bayerCol = i & 3;
  let lr = 0;
  let lg = 0;
  let lb = 0;
  let pixIdx = yClipBottom * BUF_W + i;

  if (!isS07Floor && !s08GlitchFloorTex && !isMegaFloorStrip) {
    const flR = floorTex.r;
    const flG = floorTex.g;
    const flB = floorTex.b;
    const flEm = floorTex.emissive;
    for (let y = yClipBottom; y >= yTop; y--, pixIdx -= BUF_W) {
      const p = y - halfHBuf;
      const rowDist = p > 0.5 ? hProj / p : 48;
      const fx = curCamX + curRayDirX * rowDist;
      const fy = curCamY + curRayDirY * rowDist;
      const tx = ((fx * TEX_SIZE) | 0) & TEX_MASK;
      const ty = ((fy * TEX_SIZE) | 0) & TEX_MASK;
      const tidx = (ty << 7) | tx;

      const aIdxFloor = rowDist <= 0 ? 0 : rowDist >= 47.9375 ? 767 : (rowDist * 16) | 0;
      const horizFog = acuityFogLut[aIdxFloor];
      const flatMix = acuityFlatLut[aIdxFloor];
      if ((y & 3) === 0 || y === yClipBottom) {
        const ldx0 = fx - curLanX;
        const ldy0 = fy - curLanY;
        const lanFalloff = lanStrength / (1 + (ldx0 * ldx0 + ldy0 * ldy0) * 0.16);
        lr = (baseAmbient + lanFalloff * lanR) * elevShade;
        lg = (baseAmbient + lanFalloff * lanG) * elevShade;
        lb = (baseAmbient + lanFalloff * lanB) * elevShade;
        if (useLightmap && staticLmR && staticLmG && staticLmB && horizFog < 0.90) {
          const lx = Math.max(0, Math.min(staticLmW - 1, (fx * 2) | 0));
          const ly = Math.max(0, Math.min(staticLmH - 1, (fy * 2) | 0));
          const lIdx = ly * staticLmW + lx;
          lr += staticLmR[lIdx] * elevShade;
          lg += staticLmG[lIdx] * elevShade;
          lb += staticLmB[lIdx] * elevShade;
        }
        if (curNumLights > 0 && horizFog < 0.90) {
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

      const emByte = flEm[tidx];
      let tr = flR[tidx];
      let tg = flG[tidx];
      let tb = flB[tidx];
      const em = emByte > 0 ? emByte * (1 / 255) : 0;
      if (flatMix > 0 && em < 0.2) {
        tr += (74 - tr) * flatMix;
        tg += (79 - tg) * flatMix;
        tb += (86 - tb) * flatMix;
      }
      const fr = tr * (lr + em);
      const fg = tg * (lg + em);
      const fb = tb * (lb + em);
      const dither = BAYER_4X4[(y & 3) * 4 + bayerCol] * 0.7;
      depthBuf[pixIdx] = rowDist;
      u32[pixIdx] = packRgba(
        fr + (fogR - fr) * horizFog + dither,
        fg + (fogG - fg) * horizFog + dither,
        fb + (fogB - fb) * horizFog + dither
      );
    }
    return;
  }

  for (let y = yClipBottom; y >= yTop; y--) {
    const p = y - halfHBuf;
    const rowDist = p > 0.5 ? hProj / p : 48;
    const fx = curCamX + curRayDirX * rowDist;
    const fy = curCamY + curRayDirY * rowDist;
    const tx = ((fx * TEX_SIZE) | 0) & TEX_MASK;
    const ty = ((fy * TEX_SIZE) | 0) & TEX_MASK;
    const tidx = (ty << 7) | tx;

    const aIdxFloor = rowDist <= 0 ? 0 : rowDist >= 47.9375 ? 767 : (rowDist * 16) | 0;
    const horizFog = acuityFogLut[aIdxFloor];
    const flatMix = acuityFlatLut[aIdxFloor];
    if ((y & 3) === 0 || y === yClipBottom) {
      const ldx0 = fx - curLanX;
      const ldy0 = fy - curLanY;
      const lanFalloff = lanStrength / (1 + (ldx0 * ldx0 + ldy0 * ldy0) * 0.16);
      lr = (baseAmbient + lanFalloff * lanR) * elevShade;
      lg = (baseAmbient + lanFalloff * lanG) * elevShade;
      lb = (baseAmbient + lanFalloff * lanB) * elevShade;
      if (useLightmap && staticLmR && staticLmG && staticLmB && horizFog < 0.90) {
        const lx = Math.max(0, Math.min(staticLmW - 1, (fx * 2) | 0));
        const ly = Math.max(0, Math.min(staticLmH - 1, (fy * 2) | 0));
        const lIdx = ly * staticLmW + lx;
        lr += staticLmR[lIdx] * elevShade;
        lg += staticLmG[lIdx] * elevShade;
        lb += staticLmB[lIdx] * elevShade;
      }
      if (curNumLights > 0 && horizFog < 0.90) {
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

    const s07PixelClean = s07CleanFloorTex !== null && isS07PointClean(fx, fy, s07Mask);
    const s08PixelGlitch =
      s08GlitchFloorTex !== null && isS08GlitchCell(Math.floor(fx), Math.floor(fy), s08GlitchTick, true);
    const activeFloorTex = s07PixelClean
      ? s07CleanFloorTex!
      : s08PixelGlitch
        ? s08GlitchFloorTex!
        : floorTex;
    let em = activeFloorTex.emissive[tidx] * (1 / 255);
    let tr = activeFloorTex.r[tidx];
    let tg = activeFloorTex.g[tidx];
    let tb = activeFloorTex.b[tidx];
    if (isS07DarkBridge) {
      // Unpowered extending steel span: charred iron with a steady dim crimson center seam
      const onSeam = (tx >= 62 && tx <= 65) || (ty >= 62 && ty <= 65);
      if (onSeam) {
        tr = 115 * s07Breath; tg = 26; tb = 30; em = 0.28 * s07Breath;
      } else {
        tr *= 0.34;
        tg *= 0.35;
        tb *= 0.40;
        em = 0;
      }
    } else if (isS07LitBridge) {
      // Manually overridden gantry span: steady breathing cyan rails matched to N-S, E-W, or 45-deg NW-SE axis
      const diagDiff = Math.abs(tx - ty);
      const onRail = isS07LitBridgeDiag
        ? (diagDiff >= 7 && diagDiff <= 17)
        : isS07LitBridgeEW
          ? (ty <= 10 || ty >= 117)
          : (tx <= 10 || tx >= 117);
      if (onRail) {
        const sagBlend = s07SagWave * 0.45;
        tr = (74 + 92 * sagBlend) * s07BridgePulse;
        tg = (218 - 72 * sagBlend) * s07BridgePulse;
        tb = (242 - 96 * sagBlend) * s07BridgePulse;
        em = 1.02 * s07BridgePulse;
      } else {
        tr = Math.min(255, tr * 1.06 + 8);
        tg = Math.min(255, tg * 1.10 + 10);
        tb = Math.min(255, tb * 1.14 + 14);
        em = Math.max(em * s07Breath, 0.14);
      }
    } else if (isS07Floor && !s07PixelClean) {
      // Unlinked island platforms & barricades: slow, calm breathing on exposed sub-deck fault traces
      if (em > 0.12) {
        tr = Math.min(255, tr * s07Breath);
        tg = Math.min(255, tg * s07Breath);
        tb = Math.min(255, tb * s07Breath);
        em = Math.min(0.65, em * s07Breath);
      }
    } else if (isMegaFloorStrip && (curFloorHGrid === fc.floorHGrid ? megaStripMask : curFloorHGrid)) {
      const gx = Math.floor(fx);
      const gy = Math.floor(fy);
      let hasE = false;
      let hasW = false;
      let hasS = false;
      let hasN = false;
      if (curFloorHGrid === fc.floorHGrid && megaStripMask) {
        const m = gx >= 0 && gx < mapW && gy >= 0 && gy < mapH ? megaStripMask[gy * mapW + gx] : 0;
        hasE = (m & 1) !== 0;
        hasW = (m & 2) !== 0;
        hasS = (m & 4) !== 0;
        hasN = (m & 8) !== 0;
      } else if (curFloorHGrid) {
        const isStripTile = (v: number | undefined) => v !== undefined && v < -0.02 && v > -0.15;
        hasE = isStripTile(curFloorHGrid[gy]?.[gx + 1]);
        hasW = isStripTile(curFloorHGrid[gy]?.[gx - 1]);
        hasS = isStripTile(curFloorHGrid[gy + 1]?.[gx]);
        hasN = isStripTile(curFloorHGrid[gy - 1]?.[gx]);
      }
      const inH =
        (ty >= 56 && ty <= 71) &&
        ((hasW && tx <= 71) || (hasE && tx >= 56) || (!hasN && !hasS));
      const inV =
        (tx >= 56 && tx <= 71) &&
        ((hasN && ty <= 71) || (hasS && ty >= 56));
      const inHub = tx >= 56 && tx <= 71 && ty >= 56 && ty <= 71;
      if (inH || inV || inHub) {
        const coreH = inH && ty >= 60 && ty <= 67;
        const coreV = inV && tx >= 60 && tx <= 67;
        const coreHub = tx >= 60 && tx <= 67 && ty >= 60 && ty <= 67;
        if (coreH || coreV || coreHub) {
          const dash = (((tx + ty) >> 3) & 3) !== 0 ? 1.0 : 0.72;
          const mul = megaStripPulse * dash;
          tr = megaStripR * mul;
          tg = megaStripG * mul;
          tb = megaStripB * mul;
          em = megaStripEm * megaStripPulse;
        } else {
          tr = 24;
          tg = 28;
          tb = 34;
          em = 0;
        }
      } else {
        tr *= 0.62;
        tg *= 0.64;
        tb *= 0.68;
      }
    }
    if (flatMix > 0 && em < 0.2) {
      tr += (74 - tr) * flatMix;
      tg += (79 - tg) * flatMix;
      tb += (86 - tb) * flatMix;
    }
    const fr = tr * (lr + em);
    const fg = tg * (lg + em);
    const fb = tb * (lb + em);
    const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;
    const pixIdx = y * BUF_W + i;
    depthBuf[pixIdx] = rowDist;
    u32[pixIdx] = packRgba(
      fr + (fogR - fr) * horizFog + dither,
      fg + (fogG - fg) * horizFog + dither,
      fb + (fogB - fb) * horizFog + dither
    );
  }
}

export function drawHeightmapCeilSpan(
  fc: FramePassContext,
  soffitTex: ProceduralTexture,
  i: number,
  yClipTop: number,
  yCeilBot: number,
  curCeilH: number,
  curEyeZ: number,
  curCamX: number,
  curCamY: number,
  curRayDirX: number,
  curRayDirY: number,
  curLanX: number,
  curLanY: number,
  curLights: DynamicLight[],
  useLightmap = false,
  curFloorHGrid: number[][] | null = null
): void {
  const {
    state,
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
    staticLmW,
    staticLmH,
    staticLmR,
    staticLmG,
    staticLmB,
  } = fc;
  const { depthBuf, acuityFogLut, acuityFlatLut } = state;
  const cDiff = curCeilH - curEyeZ;
  const cProj = cDiff * fc.projH;
  const curNumLights = curLights.length;
  const sofR = soffitTex.r;
  const sofG = soffitTex.g;
  const sofB = soffitTex.b;
  const bayerCol = i & 3;
  let lr = 0;
  let lg = 0;
  let lb = 0;
  let pixIdx = yClipTop * BUF_W + i;
  for (let y = yClipTop; y <= yCeilBot; y++, pixIdx += BUF_W) {
    const p = halfHBuf - y;
    const rowDist = p > 0.5 ? cProj / p : 48;
    const cx = curCamX + curRayDirX * rowDist;
    const cy = curCamY + curRayDirY * rowDist;
    const tx = ((cx * TEX_SIZE) | 0) & TEX_MASK;
    const ty = ((cy * TEX_SIZE) | 0) & TEX_MASK;
    const tidx = (ty << 7) | tx;

    const aIdxCeil = rowDist <= 0 ? 0 : rowDist >= 47.9375 ? 767 : (rowDist * 16) | 0;
    const horizFog = acuityFogLut[aIdxCeil];
    const flatMix = acuityFlatLut[aIdxCeil];
    if ((y & 3) === 0 || y === yClipTop) {
      const ldx0 = cx - curLanX;
      const ldy0 = cy - curLanY;
      const lanFalloff = lanStrength / (1 + (ldx0 * ldx0 + ldy0 * ldy0) * 0.18);
      lr = baseAmbient * 0.85 + lanFalloff * lanR * 0.72;
      lg = baseAmbient * 0.85 + lanFalloff * lanG * 0.72;
      lb = baseAmbient * 0.85 + lanFalloff * lanB * 0.72;
      if (useLightmap && staticLmR && staticLmG && staticLmB && horizFog < 0.90) {
        const lx = Math.max(0, Math.min(staticLmW - 1, (cx * 2) | 0));
        const ly = Math.max(0, Math.min(staticLmH - 1, (cy * 2) | 0));
        const lIdx = ly * staticLmW + lx;
        lr += staticLmR[lIdx] * 0.72;
        lg += staticLmG[lIdx] * 0.72;
        lb += staticLmB[lIdx] * 0.72;
      }
      if (curNumLights > 0 && horizFog < 0.90) {
        for (let l = 0; l < curNumLights; l++) {
          const lt = curLights[l];
          const ldx = cx - lt.x;
          const ldy = cy - lt.y;
          const d2 = ldx * ldx + ldy * ldy;
          if (d2 * lt.invRadiusSq < 1) {
            const att = (1 - d2 * lt.invRadiusSq) * lt.intensity * 0.72;
            lr += lt.r * att;
            lg += lt.g * att;
            lb += lt.b * att;
          }
        }
      }
    }

    let tr = sofR[tidx];
    let tg = sofG[tidx];
    let tb = sofB[tidx];
    if (flatMix > 0) {
      tr += (62 - tr) * flatMix;
      tg += (67 - tg) * flatMix;
      tb += (74 - tb) * flatMix;
    }
    const cr = tr * lr;
    const cg = tg * lg;
    const cb = tb * lb;
    const dither = BAYER_4X4[(y & 3) * 4 + bayerCol] * 0.7;
    depthBuf[pixIdx] = rowDist;
    u32[pixIdx] = packRgba(
      cr + (fogR - cr) * horizFog + dither,
      cg + (fogG - cg) * horizFog + dither,
      cb + (fogB - cb) * horizFog + dither
    );
  }
}

export const NACHT_WALLBUY_BY_MAP = new Map<NachtMapId, Map<number, MegaWeaponId>>();

export function getNachtWallBuyMap(mapId?: NachtMapId): Map<number, MegaWeaponId> {
  const key: NachtMapId = mapId ?? 'OUTPOST_NACHT';
  let cached = NACHT_WALLBUY_BY_MAP.get(key);
  if (!cached) {
    cached = new Map(getNachtMapConfig(key).wallBuys.map((wb) => [(wb.y << 8) | wb.x, wb.weaponKey]));
    NACHT_WALLBUY_BY_MAP.set(key, cached);
  }
  return cached;
}

export function drawHeightmapWallSpan(
  fc: FramePassContext,
  i: number,
  wx: number,
  wy: number,
  cell: number,
  side: number,
  nextDist: number,
  drawStart: number,
  drawEnd: number,
  tileWallH: number,
  curH: number,
  curEyeZ: number,
  curCamX: number,
  curCamY: number,
  curRayDirX: number,
  curRayDirY: number,
  curLanX: number,
  curLanY: number,
  curLights: DynamicLight[],
  useLightmap = false,
  look: LookRuntime | null = null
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
  const { depthBuf, acuityFogLut, acuityFlatLut } = state;

  let wallX = side === 0 ? curCamY + nextDist * curRayDirY : curCamX + nextDist * curRayDirX;
  wallX -= Math.floor(wallX);
  const texX = wallTexU(wallX, side, curRayDirX, curRayDirY);

  const activeTexSet =
    fc.s07CleanTexSet && isS07PointClean(wx + 0.5, wy + 0.5, fc.s07CleanMask)
      ? fc.s07CleanTexSet
      : fc.s08GlitchTexSet && cell === 1 && isS08GlitchCell(wx, wy, (fc.t * 1.9) | 0, false)
        ? fc.s08GlitchTexSet
        : texSet;
  const varHash = (((wx * 73856093) ^ (wy * 19349663)) >>> 8) & 7;
  let wallTex = activeTexSet.wallA;
  if (varHash === 7) wallTex = activeTexSet.wallC;
  else if (varHash === 5 || varHash === 6) wallTex = activeTexSet.wallD;
  else if (varHash === 3 || varHash === 4) wallTex = activeTexSet.wallB;

  let featTex: ProceduralTexture | null = null;
  if (cell === 4) featTex = activeTexSet.bulkhead || null;
  else if (cell === 5) featTex = activeTexSet.obsWindow || null;
  else if (cell === 6) featTex = activeTexSet.terminal || null;
  else if (cell === 7) featTex = activeTexSet.relic || null;
  else if (cell === 8) featTex = activeTexSet.stencil || null;
  else if (cell === 9) featTex = activeTexSet.bulkheadB || null;
  else if (cell === 10) featTex = activeTexSet.weaponLocker || null;
  else if (cell === 11) featTex = activeTexSet.medStation || null;
  else if (cell === 12) featTex = activeTexSet.terminalDead || null;
  else if (cell === 13) featTex = activeTexSet.breakerOff || null;
  else if (cell === 14) featTex = activeTexSet.breakerOn || null;
  else if (cell === 16) featTex = activeTexSet.nachtDoorDebris || null;
  else if (cell === 18) featTex = activeTexSet.nachtStairDebris || activeTexSet.nachtDoorDebris || null;
  else if (cell === 17) {
    if (fc.layout.id === 'mega-nacht-test') {
      const wbKey = getNachtWallBuyMap(fc.layout.nachtMapId).get((wy << 8) | wx);
      if (wbKey === 'VOLT_STRIKER') featTex = activeTexSet.nachtWallBuyVolt || activeTexSet.nachtWallBuy || null;
      else if (wbKey === 'DEFRAGMENTER') featTex = activeTexSet.nachtWallBuyDefrag || activeTexSet.nachtWallBuy || null;
      else if (wbKey === 'ARC_LANCE') featTex = activeTexSet.nachtWallBuyArc || activeTexSet.nachtWallBuy || null;
      else if (wbKey === 'RAIL_MAGNUM') featTex = activeTexSet.nachtWallBuyRail || activeTexSet.nachtWallBuy || null;
      else featTex = activeTexSet.nachtWallBuy || null;
    } else {
      featTex = activeTexSet.nachtWallBuy || null;
    }
  }

  if (look) {
    const alert = fc.layout.id === 'megastructure-03' && cell === 6;
    const baseZ = curH > -5.5 ? curH : 0.0;
    const want = alert ? 1.68 : cell === 4 || cell === 9 ? 1.48 : cell === 13 || cell === 14 ? 1.58 : cell === 7 ? 1.85 : 1.38;
    drawLookWall(
      fc, look, wallTex, featTex, i, wx, wy, cell, side, nextDist, drawStart, drawEnd, tileWallH, curH, curEyeZ,
      curCamX, curCamY, curRayDirX, curRayDirY, curLanX, curLanY, curLights,
      Math.min(want, Math.max(0.5, tileWallH - baseZ)),
      baseZ,
      alert ? 0.68 + 0.32 * Math.sin(fc.t * 10.5) : 0
    );
    return;
  }

  const sideShade = side === 1 ? 0.78 : 1.0;
  const cornerAo =
    wallX < 0.075
      ? 0.76 + (wallX / 0.075) * 0.24
      : wallX > 0.925
        ? 0.76 + ((1 - wallX) / 0.075) * 0.24
        : 1.0;
  const worldHitX = curCamX + curRayDirX * nextDist;
  const worldHitY = curCamY + curRayDirY * nextDist;
  const lanDx = worldHitX - curLanX;
  const lanDy = worldHitY - curLanY;
  const lanAtt = lanStrength / (1 + (lanDx * lanDx + lanDy * lanDy) * 0.17);
  let lr = (baseAmbient + lanAtt * lanR) * sideShade * cornerAo;
  let lg = (baseAmbient + lanAtt * lanG) * sideShade * cornerAo;
  let lb = (baseAmbient + lanAtt * lanB) * sideShade * cornerAo;

  const aIdxWall = nextDist <= 0 ? 0 : nextDist >= 47.9375 ? 767 : (nextDist * 16) | 0;
  const horizFog = acuityFogLut[aIdxWall];
  const flatMix = acuityFlatLut[aIdxWall];
  if (useLightmap && fc.staticLmR && fc.staticLmG && fc.staticLmB && horizFog < 0.92) {
    const lx = Math.max(0, Math.min(fc.staticLmW - 1, ((worldHitX - curRayDirX * 0.05) * 2) | 0));
    const ly = Math.max(0, Math.min(fc.staticLmH - 1, ((worldHitY - curRayDirY * 0.05) * 2) | 0));
    const lIdx = ly * fc.staticLmW + lx;
    lr += fc.staticLmR[lIdx] * sideShade;
    lg += fc.staticLmG[lIdx] * sideShade;
    lb += fc.staticLmB[lIdx] * sideShade;
  }
  const curNumLights = curLights.length;
  if (curNumLights > 0 && horizFog < 0.92) {
    for (let l = 0; l < curNumLights; l++) {
      const lt = curLights[l];
      const ldx = worldHitX - lt.x;
      const ldy = worldHitY - lt.y;
      const d2 = ldx * ldx + ldy * ldy;
      if (d2 * lt.invRadiusSq < 1) {
        const att = (1 - d2 * lt.invRadiusSq) * lt.intensity * sideShade;
        lr += lt.r * att;
        lg += lt.g * att;
        lb += lt.b * att;
      }
    }
  }

  const isS03AlertTerm = fc.layout.id === 'megastructure-03' && cell === 6;
  const s03AlertPulse = isS03AlertTerm ? 0.68 + 0.32 * Math.sin(fc.t * 10.5) : 0;
  const doorBaseH = curH > -5.5 ? curH : 0.0;
  const rawFeatH =
    isS03AlertTerm
      ? 1.68
      : cell === 16
        ? 1.95
        : cell === 17
          ? 1.48
          : cell === 4 || cell === 9
            ? 1.48
            : cell === 13 || cell === 14
              ? 1.58
              : cell === 7
                ? 1.85
                : 1.38;
  const featH = Math.min(rawFeatH, Math.max(0.5, tileWallH - doorBaseH));
  const zStep = nextDist / fc.projH;
  let worldZ = curEyeZ - (drawStart - halfHBuf) * zStep;
  let pixIdx = drawStart * BUF_W + i;
  const bayerCol = i & 3;

  if (!featTex && !isS03AlertTerm) {
    const wR = wallTex.r;
    const wG = wallTex.g;
    const wB = wallTex.b;
    const wEm = wallTex.emissive;
    const invHorizFog = 1 - horizFog;
    const fogTermR = fogR * horizFog;
    const fogTermG = fogG * horizFog;
    const fogTermB = fogB * horizFog;
    const lrFog = lr * invHorizFog;
    const lgFog = lg * invHorizFog;
    const lbFog = lb * invHorizFog;
    for (let y = drawStart; y <= drawEnd; y++, worldZ -= zStep, pixIdx += BUF_W) {
      const texY = (((64.0 - worldZ) * 0.5 * TEX_SIZE) | 0) & TEX_MASK;
      const tidx = (texY << 7) | texX;
      const emByte = wEm[tidx];
      const dither = BAYER_4X4[(y & 3) * 4 + bayerCol] * 0.7;
      depthBuf[pixIdx] = nextDist;
      if (emByte === 0 && flatMix === 0 && worldZ >= -1.5 && worldZ <= 3.6) {
        u32[pixIdx] = packRgba(
          wR[tidx] * lrFog + fogTermR + dither,
          wG[tidx] * lgFog + fogTermG + dither,
          wB[tidx] * lbFog + fogTermB + dither
        );
        continue;
      }
      const em = emByte * (1 / 255);
      let tr = wR[tidx];
      let tg = wG[tidx];
      let tb = wB[tidx];
      if (flatMix > 0 && em < 0.25) {
        tr += (76 - tr) * flatMix;
        tg += (81 - tg) * flatMix;
        tb += (88 - tb) * flatMix;
      }
      const pitShade = worldZ < -1.5 ? Math.max(0.28, 1 + (worldZ + 1.5) * 0.16) : 1.0;
      const wr = tr * (lr * pitShade + em);
      const wg = tg * (lg * pitShade + em);
      const wb = tb * (lb * pitShade + em);
      const vertFog =
        worldZ > 3.6
          ? Math.min(0.84, (worldZ - 3.6) / 8.2)
          : worldZ < -2.0
            ? Math.min(0.92, (-2.0 - worldZ) / 6.5)
            : 0;
      const rawFog = vertFog === 0 ? horizFog : 1 - (1 - horizFog) * (1 - vertFog);
      const effFog = em > 0.5 ? rawFog * 0.35 : rawFog;
      u32[pixIdx] = packRgba(
        wr + (fogR - wr) * effFog + dither,
        wg + (fogG - wg) * effFog + dither,
        wb + (fogB - wb) * effFog + dither
      );
    }
    return;
  }

  for (let y = drawStart; y <= drawEnd; y++, worldZ -= zStep, pixIdx += BUF_W) {
    let tex = wallTex;
    let texY = 0;
    if (featTex && worldZ >= doorBaseH && worldZ <= doorBaseH + featH) {
      tex = featTex;
      const vNorm = 1 - (worldZ - doorBaseH) / featH;
      texY = Math.min(TEX_MASK, Math.max(0, (vNorm * TEX_SIZE) | 0));
    } else {
      const vTile = ((64.0 - worldZ) * 0.5) * TEX_SIZE;
      texY = (vTile | 0) & TEX_MASK;
    }
    const tidx = (texY << 7) | texX;
    let em = tex.emissive[tidx] * (1 / 255);
    let tr = tex.r[tidx];
    let tg = tex.g[tidx];
    let tb = tex.b[tidx];
    if (isS03AlertTerm && tex === featTex) {
      if (em > 0.15) {
        const hi = em > 0.6;
        tr = 255;
        tg = hi ? 84 + 70 * s03AlertPulse : 44 + 42 * s03AlertPulse;
        tb = hi ? 34 : 18;
        em = Math.min(1.85, (hi ? 1.35 : 0.95) * (0.82 + 0.38 * s03AlertPulse));
      } else {
        tr = Math.min(255, tr + 38 * s03AlertPulse);
        tg = Math.min(255, tg + 8 * s03AlertPulse);
      }
    }
    if (flatMix > 0 && em < 0.25) {
      tr += (76 - tr) * flatMix;
      tg += (81 - tg) * flatMix;
      tb += (88 - tb) * flatMix;
    }
    const pitShade = worldZ < -1.5 ? Math.max(0.28, 1 + (worldZ + 1.5) * 0.16) : 1.0;
    const wr = tr * (lr * pitShade + em);
    const wg = tg * (lg * pitShade + em);
    const wb = tb * (lb * pitShade + em);
    const dither = BAYER_4X4[(y & 3) * 4 + bayerCol] * 0.7;

    const vertFog =
      worldZ > 3.6
        ? Math.min(0.84, (worldZ - 3.6) / 8.2)
        : worldZ < -2.0
          ? Math.min(0.92, (-2.0 - worldZ) / 6.5)
          : 0;
    const rawFog = 1 - (1 - horizFog) * (1 - vertFog);
    const effFog =
      isS03AlertTerm && tex === featTex && em > 0.4
        ? rawFog * 0.12
        : em > 0.5
          ? rawFog * 0.35
          : rawFog;

    depthBuf[pixIdx] = nextDist;
    u32[pixIdx] = packRgba(
      wr + (fogR - wr) * effFog + dither,
      wg + (fogG - wg) * effFog + dither,
      wb + (fogB - wb) * effFog + dither
    );
  }
}

export function drawHeightmapCeilDropSpan(
  fc: FramePassContext,
  i: number,
  side: number,
  nextDist: number,
  yDropTop: number,
  yDropBot: number,
  curEyeZ: number,
  curCamX: number,
  curCamY: number,
  curRayDirX: number,
  curRayDirY: number,
  look: LookRuntime | null = null,
  curLanX = curCamX,
  curLanY = curCamY,
  curLights: DynamicLight[] = NO_LIGHTS
): void {
  if (look) {
    drawLookFace(
      fc, look, fc.texSet.wallA, i, side, nextDist, yDropTop, yDropBot, null, curEyeZ,
      curCamX, curCamY, curRayDirX, curRayDirY, curLanX, curLanY, curLights
    );
    return;
  }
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

  let wallX = side === 0 ? curCamY + nextDist * curRayDirY : curCamX + nextDist * curRayDirX;
  wallX -= Math.floor(wallX);
  const texX = wallTexU(wallX, side, curRayDirX, curRayDirY);
  const sideShade = side === 1 ? 0.76 : 0.96;
  const lanAtt = lanStrength / (1 + nextDist * nextDist * 0.17);
  const lr = (baseAmbient + lanAtt * lanR) * sideShade;
  const lg = (baseAmbient + lanAtt * lanG) * sideShade;
  const lb = (baseAmbient + lanAtt * lanB) * sideShade;
  const aIdxDrop = nextDist <= 0 ? 0 : nextDist >= 47.9375 ? 767 : (nextDist * 16) | 0;
  const horizFog = acuityFogLut[aIdxDrop];
  const flatMix = acuityFlatLut[aIdxDrop];
  const hdrTex = texSet.wallA;
  const hdrR = hdrTex.r;
  const hdrG = hdrTex.g;
  const hdrB = hdrTex.b;
  const zStep = nextDist / fc.projH;
  let worldZ = curEyeZ - (yDropTop - halfHBuf) * zStep;
  let pixIdx = yDropTop * BUF_W + i;
  const bayerCol = i & 3;

  for (let y = yDropTop; y <= yDropBot; y++, worldZ -= zStep, pixIdx += BUF_W) {
    const texY = (((64.0 - worldZ) * 0.5 * TEX_SIZE) | 0) & TEX_MASK;
    const tidx = (texY << 7) | texX;
    let tr = hdrR[tidx];
    let tg = hdrG[tidx];
    let tb = hdrB[tidx];
    if (flatMix > 0) {
      tr += (74 - tr) * flatMix;
      tg += (79 - tg) * flatMix;
      tb += (86 - tb) * flatMix;
    }
    const wr = tr * lr;
    const wg = tg * lg;
    const wb = tb * lb;
    const dither = BAYER_4X4[(y & 3) * 4 + bayerCol] * 0.7;
    depthBuf[pixIdx] = nextDist;
    u32[pixIdx] = packRgba(
      wr + (fogR - wr) * horizFog + dither,
      wg + (fogG - wg) * horizFog + dither,
      wb + (fogB - wb) * horizFog + dither
    );
  }
}

export function drawHeightmapRiserSpan(
  fc: FramePassContext,
  i: number,
  side: number,
  nextDist: number,
  drawStart: number,
  drawEnd: number,
  yRiserTop: number,
  nextH: number,
  curEyeZ: number,
  curCamX: number,
  curCamY: number,
  curRayDirX: number,
  curRayDirY: number,
  look: LookRuntime | null = null,
  curLanX = curCamX,
  curLanY = curCamY,
  curLights: DynamicLight[] = NO_LIGHTS
): void {
  if (look) {
    drawLookFace(
      fc, look, fc.texSet.wallA, i, side, nextDist, drawStart, drawEnd, nextH, curEyeZ,
      curCamX, curCamY, curRayDirX, curRayDirY, curLanX, curLanY, curLights
    );
    return;
  }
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

  let wallX = side === 0 ? curCamY + nextDist * curRayDirY : curCamX + nextDist * curRayDirX;
  wallX -= Math.floor(wallX);
  const texX = wallTexU(wallX, side, curRayDirX, curRayDirY);
  const worldHitX = curCamX + curRayDirX * nextDist;
  const worldHitY = curCamY + curRayDirY * nextDist;
  const riserTex =
    fc.s07CleanTexSet && isS07PointClean(worldHitX, worldHitY, fc.s07CleanMask)
      ? fc.s07CleanTexSet.wallA
      : fc.s08GlitchTexSet && isS08GlitchCell(Math.floor(worldHitX), Math.floor(worldHitY), (fc.t * 1.9) | 0, false)
        ? fc.s08GlitchTexSet.wallA
        : texSet.wallA;
  const sideShade = side === 1 ? 0.72 : 0.92;
  const lanAtt = lanStrength / (1 + nextDist * nextDist * 0.17);
  const lr = (baseAmbient + lanAtt * lanR) * sideShade;
  const lg = (baseAmbient + lanAtt * lanG) * sideShade;
  const lb = (baseAmbient + lanAtt * lanB) * sideShade;
  const aIdxRiser = nextDist <= 0 ? 0 : nextDist >= 47.9375 ? 767 : (nextDist * 16) | 0;
  const horizFog = acuityFogLut[aIdxRiser];
  const flatMix = acuityFlatLut[aIdxRiser];

  const rR = riserTex.r;
  const rG = riserTex.g;
  const rB = riserTex.b;
  const zStep = nextDist / fc.projH;
  let worldZ = curEyeZ - (drawStart - halfHBuf) * zStep;
  let pixIdx = drawStart * BUF_W + i;
  const bayerCol = i & 3;

  for (let y = drawStart; y <= drawEnd; y++, worldZ -= zStep, pixIdx += BUF_W) {
    const isLip = y === drawStart && y === yRiserTop;
    const texY = (((nextH - worldZ) * TEX_SIZE) | 0) & TEX_MASK;
    const tidx = (texY << 7) | texX;
    let tr = rR[tidx];
    let tg = rG[tidx];
    let tb = rB[tidx];
    if (flatMix > 0) {
      tr += (74 - tr) * flatMix;
      tg += (79 - tg) * flatMix;
      tb += (86 - tb) * flatMix;
    }
    const lipBoost = isLip ? 1.38 : 1.0;
    const pitShade = worldZ < -1.5 ? Math.max(0.24, 1 + (worldZ + 1.5) * 0.18) : 1.0;
    const wr = tr * lr * lipBoost * pitShade;
    const wg = tg * lg * lipBoost * pitShade;
    const wb = tb * lb * lipBoost * pitShade;
    const dither = BAYER_4X4[(y & 3) * 4 + bayerCol] * 0.7;
    depthBuf[pixIdx] = nextDist;
    u32[pixIdx] = packRgba(
      wr + (fogR - wr) * horizFog + dither,
      wg + (fogG - wg) * horizFog + dither,
      wb + (fogB - wb) * horizFog + dither
    );
  }
}
