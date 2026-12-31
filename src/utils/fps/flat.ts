import { isSolidDungeonTile } from '../../data/dungeonLayouts';
import { TEX_MASK, TEX_SIZE, getSecretBulkheadTexture, hash2d, parseHexRgb } from '../fpsTextures';
import { applyPortalX, applyPortalY, rotateVecX, rotateVecY } from '../portalMath';
import { BAYER_4X4, fastSin, normalizeAngleDiff, packRgba, wallTexU } from './buffer';
import { getLayerLightsForFrameModule, registerPortalViewColumn } from './layers';
import type { DynamicLight, FlatDdaHit, FramePassContext } from './types';

export function renderSkyBackdrop(fc: FramePassContext): void {
  const {
    state,
    theme,
    u32,
    BUF_W,
    BUF_H,
    invBufW,
    camAngle,
    halfHBuf,
    horizonRow,
    t,
  } = fc;

  if (theme.openSky && theme.megastructure) {
    const [ctR, ctG, ctB] = parseHexRgb(theme.ceilTop);
    const [cbR, cbG, cbB] = parseHexRgb(theme.ceilBottom);
    const twoPi = Math.PI * 2;
    const mStyle = theme.megaStyle ?? 'SUMP';

    // Clean, fast twilight/night sky for Cyborg Zombies maps (no Megastructure girder bands)
    if (mStyle === 'FOUNDRY_YARD' || mStyle === 'NACHT') {
      const farTop = state.megaFarTop;
      const skySeed = mStyle === 'FOUNDRY_YARD' ? 1013 : 991;
      for (let x = 0; x < BUF_W; x++) {
        let az = (camAngle + (x * invBufW - 0.5) * 1.35) % twoPi;
        if (az < 0) az += twoPi;
        const u = az / twoPi;
        const sec = Math.floor(u * 36);
        const h = hash2d(sec, 23, skySeed);
        const frac = h > 0.55 ? 0.08 + h * 0.14 : 0.03 + h * 0.06;
        farTop[x] = Math.max(0, Math.floor(horizonRow - frac * fc.projH * 0.55));
      }
      const invSkyH = 1 / Math.max(1, BUF_H * 0.56);
      const isFoundry = mStyle === 'FOUNDRY_YARD';
      const silR = isFoundry ? 24 : 10;
      const silG = isFoundry ? 12 : 14;
      const silB = isFoundry ? 13 : 12;
      for (let y = 0; y < horizonRow; y++) {
        const skyElev = (horizonRow - y) * invSkyH;
        const gradT = skyElev <= 0 ? 1 : skyElev >= 1 ? 0 : 1 - skyElev;
        const baseR = ctR + (cbR - ctR) * gradT;
        const baseG = ctG + (cbG - ctG) * gradT;
        const baseB = ctB + (cbB - ctB) * gradT;
        const rowOff = y * BUF_W;
        const bayerRow = (y & 3) * 4;
        for (let x = 0; x < BUF_W; x += 2) {
          let r = baseR;
          let g = baseG;
          let b = baseB;
          if (y >= farTop[x]) {
            r = r * 0.42 + silR;
            g = g * 0.42 + silG;
            b = b * 0.42 + silB;
          }
          const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.55;
          const skyCol = packRgba(r + dither, g + dither, b + dither);
          u32[rowOff + x] = skyCol;
          if (x + 1 < BUF_W) u32[rowOff + x + 1] = skyCol;
        }
      }
      return;
    }

    const farTop = state.megaFarTop;
    const midPier = state.megaMidPier;
    const trussCut = state.megaTrussCut;
    const cableCol = state.megaCableCol;
    const beaconCol = state.megaBeaconCol;

    const pierFreq =
      mStyle === 'TRENCH'
        ? 14
        : mStyle === 'GALLERY'
          ? 8
          : mStyle === 'LABYRINTH'
            ? 16
            : mStyle === 'HELIX'
              ? 6
              : mStyle === 'ABYSS'
                ? 12
                : 10;
    const pierW =
      mStyle === 'TRENCH'
        ? 0.23
        : mStyle === 'GALLERY'
          ? 0.20
          : mStyle === 'LABYRINTH'
            ? 0.25
            : mStyle === 'HELIX'
              ? 0.14
              : mStyle === 'ABYSS'
                ? 0.11
                : 0.17;
    const styleSeed =
      mStyle === 'SUMP'
        ? 911
        : mStyle === 'TRENCH'
          ? 937
          : mStyle === 'GALLERY'
            ? 967
            : mStyle === 'LABYRINTH'
              ? 977
              : mStyle === 'HELIX'
                ? 983
                : 991;

    const winGain = fc.look?.look.skyWindows ?? 1;
    const spireTop = state.megaSpireTop;
    const winMask = state.megaWinMask;
    const gantryRib = state.megaGantryRib;

    for (let x = 0; x < BUF_W; x++) {
      let az = (camAngle + (x * invBufW - 0.5) * 1.35) % twoPi;
      if (az < 0) az += twoPi;
      const u = az / twoPi;

      // Primary mid-far megastructure blocks
      const farSec = Math.floor(u * 48);
      const farH = hash2d(farSec, 17, styleSeed);
      const farBlock =
        mStyle === 'GALLERY'
          ? (farH > 0.45 ? 0.30 + farH * 0.44 : 0.16 + farH * 0.14)
          : farH > 0.38
            ? 0.24 + farH * 0.52
            : 0.08 + farH * 0.18;
      farTop[x] = Math.max(0, Math.floor(horizonRow - farBlock * fc.projH * 0.62));

      // Deeper, taller monolithic spires behind primary blocks
      const spireSec = Math.floor(u * 28);
      const spireH = hash2d(spireSec, 53, styleSeed);
      const spireFrac = spireH > 0.52 ? 0.42 + spireH * 0.48 : 0.12 + spireH * 0.16;
      spireTop[x] = Math.max(0, Math.floor(horizonRow - spireFrac * fc.projH * 0.85));

      // Sparse distant lit window slits on primary monolith faces
      const winSub = (u * 48) - farSec;
      winMask[x] = farH > 0.46 && winSub > 0.18 && winSub < 0.82 && ((Math.floor(winSub * 12) & 1) === 0) ? 1 : 0;

      // High overhead superstructure gantry ribs (visible when looking up)
      const ribPhase = (u * 18) % 1;
      gantryRib[x] = ribPhase < 0.08 ? 1 : 0;

      const pierPhase = (u * pierFreq) % 1;
      midPier[x] = pierPhase < pierW ? (pierPhase < 0.03 || pierPhase > pierW - 0.03 ? 2 : 1) : 0;

      const trussPhase = (u * 72) % 1;
      trussCut[x] = trussPhase > 0.28 && trussPhase < 0.72 ? 1 : 0;

      cableCol[x] = mStyle === 'ABYSS' && ((u * 36) % 1) < 0.028 ? 1 : 0;

      const bSec = Math.floor(u * 24);
      const bFrac = (u * 24) - bSec;
      beaconCol[x] = bSec % 3 === 0 && bFrac > 0.48 && bFrac < 0.52 ? 1 : 0;
    }

    const b1Top = Math.floor(horizonRow - fc.projH * (mStyle === 'TRENCH' ? 0.48 : mStyle === 'GALLERY' ? 0.42 : 0.44));
    const b1Bot = Math.floor(horizonRow - fc.projH * (mStyle === 'TRENCH' ? 0.39 : mStyle === 'GALLERY' ? 0.37 : 0.36));
    const b2Top = Math.floor(horizonRow - fc.projH * (mStyle === 'TRENCH' ? 0.26 : 0.22));
    const b2Bot = Math.floor(horizonRow - fc.projH * (mStyle === 'TRENCH' ? 0.20 : 0.185));
    const upperGantryY = Math.floor(horizonRow - fc.projH * 0.74);
    const beaconRow = b1Bot - 1;
    const isS07Sky = fc.layout.id === 'megastructure-07' && fc.s07CleanMask !== 7;
    const s07SkySlice = Math.floor(t * 1.8);
    const s07SkyBurst = isS07Sky && hash2d(s07SkySlice, 31, 707) > 0.84;
    const beaconPulse = isS07Sky
      ? 0.52 + 0.48 * Math.sin(t * 1.9 + 0.6 * Math.sin(t * 0.65))
      : 0.55 + 0.45 * Math.sin(t * 1.6);

    for (let y = 0; y < horizonRow; y++) {
      const s07BandHash = s07SkyBurst ? hash2d(y >> 3, s07SkySlice, 919) : 0;
      const s07TearShift = s07BandHash > 0.72 ? Math.round((s07BandHash - 0.86) * 115) : 0;
      const skyElev = (horizonRow - y) / Math.max(1, BUF_H * 0.56);
      const gradT = Math.max(0, Math.min(1, 1 - skyElev));
      const baseR = ctR + (cbR - ctR) * gradT;
      const baseG = ctG + (cbG - ctG) * gradT;
      const baseB = ctB + (cbB - ctB) * gradT;
      const mistFade = Math.pow(gradT, 2.2);
      const inB1 = y >= b1Top && y <= b1Bot;
      const inB1Hole = y > b1Top + 3 && y < b1Bot - 3;
      const inB2 = y >= b2Top && y <= b2Bot;
      const inUpperGantry = y < upperGantryY;
      const isWinRow = ((horizonRow - y) % 9) === 2;
      const isBeaconY = y === beaconRow;
      const rowOff = y * BUF_W;
      const bayerRow = (y & 3) * 4;

      for (let x = 0; x < BUF_W; x += 2) {
        const sx = s07TearShift !== 0 ? Math.max(0, Math.min(BUF_W - 1, x + s07TearShift)) : x;
        let r = baseR;
        let g = baseG;
        let b = baseB;

        // Deep background monolith spires
        if (y >= spireTop[sx]) {
          const s2 = 0.84 + mistFade * 0.12;
          r *= s2;
          g *= s2;
          b *= s2;
        }
        // Overhead superstructure ribs when pitching upward
        if (inUpperGantry && gantryRib[sx]) {
          r *= 0.62;
          g *= 0.65;
          b *= 0.70;
        }
        // Primary far megastructure blocks
        if (y >= farTop[sx]) {
          const s = 0.70 + mistFade * 0.20;
          r *= s;
          g *= s;
          b *= s;
          if (isWinRow && winMask[sx] && y > farTop[sx] + 4) {
            const wGlow = (1 - mistFade * 0.75) * 0.55 * winGain;
            if (isS07Sky) {
              const faultBit = hash2d(sx >> 2, (y >> 3) + s07SkySlice, 773);
              if (faultBit > 0.42) {
                r += 118 * wGlow;
                g += 20 * wGlow;
                b += 26 * wGlow;
              } else if (faultBit < 0.14) {
                r += 24 * wGlow;
                g += 96 * wGlow;
                b += 126 * wGlow;
              }
            } else if (mStyle === 'GALLERY') {
              r += 42 * wGlow;
              g += 54 * wGlow;
              b += 68 * wGlow;
            } else {
              r += 58 * wGlow;
              g += 46 * wGlow;
              b += 30 * wGlow;
            }
          }
        }
        if (inB2) {
          r *= 0.64;
          g *= 0.66;
          b *= 0.69;
        }
        if (cableCol[sx]) {
          const ck = 0.44 + mistFade * 0.42;
          r *= ck;
          g *= ck;
          b *= ck;
        }
        const mp = midPier[sx];
        if (mp > 0) {
          const ps = mp === 2 ? 0.46 : 0.58;
          const k = ps + mistFade * (1 - ps) * 0.58;
          r *= k;
          g *= k;
          b *= k;
        }
        if (inB1 && !(inB1Hole && trussCut[sx])) {
          r = 10 + mistFade * 14;
          g = 12 + mistFade * 16;
          b = 15 + mistFade * 19;
        }
        if (isBeaconY && beaconCol[sx]) {
          if (isS07Sky) {
            const cyanFlip = hash2d(sx >> 3, s07SkySlice, 787) > 0.72;
            r = (cyanFlip ? 48 : 210) * beaconPulse;
            g = (cyanFlip ? 210 : 28) * beaconPulse;
            b = (cyanFlip ? 240 : 38) * beaconPulse;
          } else if (mStyle === 'GALLERY') {
            r = 196 * beaconPulse;
            g = 212 * beaconPulse;
            b = 228 * beaconPulse;
          } else {
            r = 148 * beaconPulse;
            g = 28 * beaconPulse;
            b = 30 * beaconPulse;
          }
        }
        if (s07TearShift !== 0) {
          r += 24;
          g += 6;
          b += 14;
        }

        const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.55;
        const skyCol = packRgba(r + dither, g + dither, b + dither);
        u32[rowOff + x] = skyCol;
        if (x + 1 < BUF_W) u32[rowOff + x + 1] = skyCol;
      }
    }
  } else if (theme.openSky) {
    const [ctR, ctG, ctB] = parseHexRgb(theme.ceilTop);
    const [cbR, cbG, cbB] = parseHexRgb(theme.ceilBottom);
    const flashBoost = state.lightningAlpha * 145;
    const ridgeColor = packRgba(
      8 + state.lightningAlpha * 18,
      11 + state.lightningAlpha * 24,
      18 + state.lightningAlpha * 34
    );

    const { skySinA, skyCosA, skySinB, skyCosB, skyRidge, skyStars } = state;
    const tCloudA = t * 0.08;
    const tCloudB = -t * 0.05;
    const ridgeScale = BUF_H / 270;
    for (let x = 0; x < BUF_W; x++) {
      const az = camAngle + (x * invBufW - 0.5) * 1.35;
      const a1 = az * 4.5 + tCloudA;
      const a2 = az * 9.0 + tCloudB;
      skySinA[x] = Math.sin(a1);
      skyCosA[x] = Math.cos(a1);
      skySinB[x] = Math.sin(a2);
      skyCosB[x] = Math.cos(a2);
      skyRidge[x] =
        ((8 +
          Math.sin(az * 14) * 4 +
          Math.sin(az * 37) * 3 +
          (Math.sin(az * 7) > 0.82 ? 12 : 0)) *
          ridgeScale) |
        0;
    }

    for (let y = 0; y < horizonRow; y++) {
      const skyElev = (horizonRow - y) / Math.max(1, BUF_H * 0.54);
      const gradT = Math.max(0, Math.min(1, 1 - skyElev));
      const baseR = ctR + (cbR - ctR) * gradT + flashBoost * (1 - gradT * 0.4);
      const baseG = ctG + (cbG - ctG) * gradT + flashBoost * (1 - gradT * 0.35);
      const baseB = ctB + (cbB - ctB) * gradT + flashBoost * 1.15;
      const rowOff = y * BUF_W;
      const bayerRow = (y & 3) * 4;
      const allowCloud = y < horizonRow - 14;
      const wy = y - halfHBuf;
      const sinY1 = Math.sin(wy * 0.036);
      const cosY1 = Math.cos(wy * 0.036);
      const sinY2 = Math.sin(wy * 0.072);
      const cosY2 = Math.cos(wy * 0.072);

      for (let x = 0; x < BUF_W; x++) {
        if (y >= horizonRow - skyRidge[x]) {
          u32[rowOff + x] = ridgeColor;
          continue;
        }
        let cloudShade = 0;
        if (allowCloud) {
          const cloud =
            (skySinA[x] * cosY1 + skyCosA[x] * sinY1) * 0.5 +
            (skyCosB[x] * cosY2 - skySinB[x] * sinY2) * 0.35;
          if (cloud > 0.22) cloudShade = -12;
        }
        const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.6;
        u32[rowOff + x] = packRgba(
          baseR + cloudShade + dither,
          baseG + cloudShade + dither,
          baseB + cloudShade + dither
        );
      }
    }

    // Fast projected starfield anchored to pitch-shifted world horizon
    for (let s = 0; s < skyStars.length; s++) {
      const st = skyStars[s];
      const diff = normalizeAngleDiff(st.az, camAngle);
      if (Math.abs(diff) > 0.68) continue;
      const sx = Math.floor((diff / 1.35 + 0.5) * BUF_W);
      const sy = Math.floor(halfHBuf - (0.08 + st.yNorm * 1.25) * (fc.projH * 0.5));
      if (sx >= 0 && sx < BUF_W && sy >= 0 && sy < horizonRow - skyRidge[sx]) {
        u32[sy * BUF_W + sx] = packRgba(st.bright - 10, st.bright, Math.min(255, st.bright + 18));
      }
    }

    // Directional pale moon with craters & halo (scales cleanly with buffer & pitch)
    const moonWorldAngle = -Math.PI * 0.38;
    const moonDiff = normalizeAngleDiff(moonWorldAngle, camAngle);
    const halfFovRad = Math.atan(fc.activeFov);
    if (Math.abs(moonDiff) < halfFovRad * 1.45) {
      const moonCx = BUF_W * 0.5 + (Math.tan(moonDiff) / fc.activeFov) * (BUF_W * 0.5);
      const moonCy = halfHBuf - fc.projH * 0.34;
      const haloR = (54 * fc.projH) / 270;
      const moonR = (11 * fc.projH) / 270;
      const minX = Math.max(0, Math.floor(moonCx - haloR));
      const maxX = Math.min(BUF_W - 1, Math.ceil(moonCx + haloR));
      const minY = Math.max(0, Math.floor(moonCy - haloR));
      const maxY = Math.min(horizonRow - 1, Math.ceil(moonCy + haloR));

      for (let y = minY; y <= maxY; y++) {
        const dy = y - moonCy;
        const rowOff = y * BUF_W;
        const bayerRow = (y & 3) * 4;
        for (let x = minX; x <= maxX; x++) {
          const dx = x - moonCx;
          const dist = Math.hypot(dx, dy);
          if (dist > haloR) continue;
          const idx = rowOff + x;
          if (dist <= moonR) {
            const crater = hash2d((dx + 15) | 0, (dy + 15) | 0, 701) > 0.78 ? -24 : 0;
            const limb = 1 - (dist / moonR) * 0.18;
            u32[idx] = packRgba(
              236 * limb + crater,
              242 * limb + crater,
              250 * limb + crater
            );
          } else {
            const falloff = Math.pow(1 - (dist - moonR) / (haloR - moonR), 2.3) * 0.45;
            const cur = u32[idx];
            const cr = cur & 0xff;
            const cg = (cur >> 8) & 0xff;
            const cb = (cur >> 16) & 0xff;
            const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.5;
            u32[idx] = packRgba(
              cr + (210 - cr) * falloff + dither,
              cg + (222 - cg) * falloff + dither,
              cb + (242 - cb) * falloff + dither
            );
          }
        }
      }
    }
  }
}

export function renderFlatCeilingAndFloor(fc: FramePassContext): void {
  const {
    state,
    theme,
    texSet,
    u32,
    BUF_W,
    BUF_H,
    invBufW,
    camX,
    camY,
    rayDirX0,
    rayDirY0,
    rayDirX1,
    rayDirY1,
    halfHBuf,
    horizonRow,
    posZ,
    floorHGrid,
    fogDensity,
    baseAmbient,
    lanR,
    lanG,
    lanB,
    lanStrength,
    fogR,
    fogG,
    fogB,
    activeLights,
    numLights,
    t,
  } = fc;

  if (!theme.openSky) {
    // Perspective Ceilingcasting for enclosed biomes (dynamically matches wallHeightScale & pitch)
    const ceilTex = texSet.ceil;
    const ceilHeightAboveEye = Math.max(0.25, theme.wallHeightScale - 0.5);
    const ceilPosZ = ceilHeightAboveEye * fc.projH;
    const ceilFogScale = theme.wallHeightScale > 1.2 ? 0.72 : 1.15;
    for (let y = 0; y < horizonRow; y++) {
      const p = halfHBuf - y;
      const rowDist = p > 0.5 ? ceilPosZ / p : 20;
      const stepX = (rowDist * (rayDirX1 - rayDirX0)) * invBufW;
      const stepY = (rowDist * (rayDirY1 - rayDirY0)) * invBufW;
      let cx = camX + rowDist * rayDirX0;
      let cy = camY + rowDist * rayDirY0;

      const fogMix = Math.min(1, 1 - 1 / (1 + rowDist * fogDensity * ceilFogScale));
      const lanFalloff = lanStrength / (1 + rowDist * rowDist * 0.19);
      const rowOff = y * BUF_W;
      const bayerRow = (y & 3) * 4;

      const baseLr = baseAmbient + lanFalloff * lanR * 0.72;
      const baseLg = baseAmbient + lanFalloff * lanG * 0.72;
      const baseLb = baseAmbient + lanFalloff * lanB * 0.72;
      const doLights = numLights > 0 && fogMix < 0.92;
      let lr = baseLr;
      let lg = baseLg;
      let lb = baseLb;

      for (let x = 0; x < BUF_W; x++) {
        const tx = ((cx * TEX_SIZE) | 0) & TEX_MASK;
        const ty = ((cy * TEX_SIZE) | 0) & TEX_MASK;
        const tidx = (ty << 7) | tx;

        if ((x & 3) === 0) {
          lr = baseLr;
          lg = baseLg;
          lb = baseLb;
          if (doLights) {
            for (let l = 0; l < numLights; l++) {
              const lt = activeLights[l];
              const dx = cx - lt.x;
              const dy = cy - lt.y;
              const d2 = dx * dx + dy * dy;
              if (d2 * lt.invRadiusSq < 1) {
                const att = (1 - d2 * lt.invRadiusSq) * lt.intensity * 0.75;
                lr += lt.r * att;
                lg += lt.g * att;
                lb += lt.b * att;
              }
            }
          }
        }

        const em = ceilTex.emissive[tidx] * (1 / 255);
        const cr = ceilTex.r[tidx] * (lr + em);
        const cg = ceilTex.g[tidx] * (lg + em);
        const cb = ceilTex.b[tidx] * (lb + em);
        const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.7;

        u32[rowOff + x] = packRgba(
          cr + (fogR - cr) * fogMix + dither,
          cg + (fogG - cg) * fogMix + dither,
          cb + (fogB - cb) * fogMix + dither
        );

        cx += stepX;
        cy += stepY;
      }
    }
  }

  // Perspective Floorcasting (skipped when Megastructure 2.5D heightmap DDA handles floor/steps/pits)
  const floorTex = texSet.floor;
  const isFlesh = theme.biome === 'FLESH';
  if (!floorHGrid) for (let y = horizonRow; y < BUF_H; y++) {
    const p = y - halfHBuf;
    const rowDist = p > 0.5 ? posZ / p : 16;
    const stepX = (rowDist * (rayDirX1 - rayDirX0)) * invBufW;
    const stepY = (rowDist * (rayDirY1 - rayDirY0)) * invBufW;
    let fx = camX + rowDist * rayDirX0;
    let fy = camY + rowDist * rayDirY0;

    const fogMix = Math.min(1, 1 - 1 / (1 + rowDist * fogDensity));
    const lanFalloff = lanStrength / (1 + rowDist * rowDist * 0.16);
    const rowOff = y * BUF_W;
    const bayerRow = (y & 3) * 4;

    const baseLr = baseAmbient + lanFalloff * lanR;
    const baseLg = baseAmbient + lanFalloff * lanG;
    const baseLb = baseAmbient + lanFalloff * lanB;
    const doLights = numLights > 0 && fogMix < 0.92;
    let lr = baseLr;
    let lg = baseLg;
    let lb = baseLb;

    for (let x = 0; x < BUF_W; x++) {
      const ripple = isFlesh ? fastSin(t * 2.2 + fx * 3.1 + fy * 2.7) * 0.025 : 0;
      const tx = (((fx + ripple) * TEX_SIZE) | 0) & TEX_MASK;
      const ty = (((fy - ripple) * TEX_SIZE) | 0) & TEX_MASK;
      const tidx = (ty << 7) | tx;

      if ((x & 3) === 0) {
        lr = baseLr;
        lg = baseLg;
        lb = baseLb;
        if (doLights) {
          for (let l = 0; l < numLights; l++) {
            const lt = activeLights[l];
            const dx = fx - lt.x;
            const dy = fy - lt.y;
            const d2 = dx * dx + dy * dy;
            if (d2 * lt.invRadiusSq < 1) {
              const att = (1 - d2 * lt.invRadiusSq) * lt.intensity;
              lr += lt.r * att;
              lg += lt.g * att;
              lb += lt.b * att;
            }
          }
        }
      }

      // Wet puddle reflection shimmer (reflects lantern/moonlight/point lights)
      const spec = floorTex.spec[tidx];
      let specBoost = 0;
      if (spec > 100 && rowDist < 7.5) {
        const shimmer = 0.65 + 0.35 * fastSin(t * 3.2 + fx * 9 + fy * 7);
        specBoost = (spec / 255) * shimmer * (theme.openSky ? 0.55 + state.lightningAlpha * 0.9 : 0.42);
      }

      const em = floorTex.emissive[tidx] * (1 / 255);
      const fr = floorTex.r[tidx] * (lr + em + specBoost * lanR);
      const fg = floorTex.g[tidx] * (lg + em + specBoost * lanG);
      const fb = floorTex.b[tidx] * (lb + em + specBoost * lanB);
      const dither = BAYER_4X4[bayerRow + (x & 3)] * 0.7;

      u32[rowOff + x] = packRgba(
        fr + (fogR - fr) * fogMix + dither,
        fg + (fogG - fg) * fogMix + dither,
        fb + (fogB - fb) * fogMix + dither
      );

      fx += stepX;
      fy += stepY;
    }
  }
}

export function renderFlatWallDda(fc: FramePassContext): void {
  const {
    state,
    grid,
    theme,
    texSet,
    u32,
    zBuffer,
    BUF_W,
    BUF_H,
    invBufW,
    halfHBuf,
    mapW,
    mapH,
    camX,
    camY,
    dirX,
    dirY,
    planeX,
    planeY,
    eyeZ,
    t,
    lanX,
    lanY,
    lanR,
    lanG,
    lanB,
    lanStrength,
    baseAmbient,
    fogR,
    fogG,
    fogB,
    fogDensity,
    activeLights,
    numLights,
    maxHits,
    maxDdaSteps,
    baseCompiledPortals,
  } = fc;
  const { colDirectMaxDist, colDirectPortalTop, colDirectPortalBot, flatHitPool } = state;
  const isFlesh = theme.biome === 'FLESH';
  const fallbackHit: FlatDdaHit = {
    perpDist: theme.megastructure ? 48 : 16,
    side: 0,
    mapX: 0,
    mapY: 0,
    hitCamX: camX,
    hitCamY: camY,
    hitRayDirX: dirX,
    hitRayDirY: dirY,
  };

  // Per-frame cache of the light list selected around a portal's virtual camera
  let pRefX = NaN;
  let pRefY = NaN;
  let pLights: DynamicLight[] = activeLights;

  for (let i = 0; i < BUF_W; i++) {
    const cameraX = (2 * i) * invBufW - 1;
    let curCamX = camX;
    let curCamY = camY;
    let curRayDirX = dirX + planeX * cameraX;
    let curRayDirY = dirY + planeY * cameraX;

    let vCamX = camX;
    let vCamY = camY;
    let vDirX = dirX;
    let vDirY = dirY;
    let vPlaneX = planeX;
    let vPlaneY = planeY;
    let vEyeZ = eyeZ;
    let viewKey = '';

    let mapX = Math.floor(curCamX);
    let mapY = Math.floor(curCamY);
    let portalBounces = 0;

    let deltaDistX = Math.abs(curRayDirX) < 1e-6 ? 1e6 : Math.abs(1 / curRayDirX);
    let deltaDistY = Math.abs(curRayDirY) < 1e-6 ? 1e6 : Math.abs(1 / curRayDirY);

    let stepX = 0;
    let sideDistX = 0;
    if (curRayDirX < 0) {
      stepX = -1;
      sideDistX = (curCamX - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1.0 - curCamX) * deltaDistX;
    }

    let stepY = 0;
    let sideDistY = 0;
    if (curRayDirY < 0) {
      stepY = -1;
      sideDistY = (curCamY - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1.0 - curCamY) * deltaDistY;
    }

    let hitCount = 0;
    let guard = 0;

    while (hitCount < maxHits && guard < maxDdaSteps) {
      guard++;
      let side = 0;
      let nextDist = 0;
      if (sideDistX < sideDistY) {
        nextDist = Math.max(0.08, sideDistX);
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        nextDist = Math.max(0.08, sideDistY);
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }
      if (baseCompiledPortals.length > 0 && portalBounces < 4) {
        const checkAxis = side === 0 ? 'X' : 'Y';
        const checkDir = side === 0 ? stepX : stepY;
        const planeCoord = side === 0 ? (stepX > 0 ? mapX : mapX + 1) : (stepY > 0 ? mapY : mapY + 1);
        const hitX = curCamX + curRayDirX * nextDist;
        const hitY = curCamY + curRayDirY * nextDist;
        const hitSpan = side === 0 ? hitY : hitX;
        for (let pi = 0; pi < baseCompiledPortals.length; pi++) {
          const vp = baseCompiledPortals[pi];
          const pl = vp.src;
          if (
            pl.axis === checkAxis &&
            pl.dir === checkDir &&
            planeCoord === pl.coord &&
            hitSpan >= pl.minSpan - 1e-4 &&
            hitSpan <= pl.maxSpan + 1e-4
          ) {
            if (portalBounces === 0 && nextDist < colDirectMaxDist[i]) {
              colDirectMaxDist[i] = nextDist;
              colDirectPortalTop[i] = 0;
              colDirectPortalBot[i] = BUF_H - 1;
            }
            const tr = vp.tr;
            const nCamX = applyPortalX(tr, curCamX, curCamY);
            const nCamY = applyPortalY(tr, curCamX, curCamY);
            const nRayDirX = rotateVecX(curRayDirX, curRayDirY, tr.rotSteps);
            const nRayDirY = rotateVecY(curRayDirX, curRayDirY, tr.rotSteps);
            const dstHitX = applyPortalX(tr, hitX, hitY);
            const dstHitY = applyPortalY(tr, hitX, hitY);

            curCamX = nCamX;
            curCamY = nCamY;
            curRayDirX = nRayDirX;
            curRayDirY = nRayDirY;

            mapX = Math.floor(dstHitX + curRayDirX * 1e-5);
            mapY = Math.floor(dstHitY + curRayDirY * 1e-5);
            deltaDistX = Math.abs(curRayDirX) < 1e-6 ? 1e6 : Math.abs(1 / curRayDirX);
            deltaDistY = Math.abs(curRayDirY) < 1e-6 ? 1e6 : Math.abs(1 / curRayDirY);
            if (curRayDirX < 0) {
              stepX = -1;
              sideDistX = (curCamX - mapX) * deltaDistX;
            } else {
              stepX = 1;
              sideDistX = (mapX + 1.0 - curCamX) * deltaDistX;
            }
            if (curRayDirY < 0) {
              stepY = -1;
              sideDistY = (curCamY - mapY) * deltaDistY;
            } else {
              stepY = 1;
              sideDistY = (mapY + 1.0 - curCamY) * deltaDistY;
            }
            if (sideDistX < nextDist + 1e-5) sideDistX = nextDist + 1e-5;
            if (sideDistY < nextDist + 1e-5) sideDistY = nextDist + 1e-5;
            side = vp.dst.axis === 'X' ? 0 : 1;

            const nvCamX = applyPortalX(tr, vCamX, vCamY);
            const nvCamY = applyPortalY(tr, vCamX, vCamY);
            const nvDirX = rotateVecX(vDirX, vDirY, tr.rotSteps);
            const nvDirY = rotateVecY(vDirX, vDirY, tr.rotSteps);
            const nvPlaneX = rotateVecX(vPlaneX, vPlaneY, tr.rotSteps);
            const nvPlaneY = rotateVecY(vPlaneX, vPlaneY, tr.rotSteps);
            vCamX = nvCamX;
            vCamY = nvCamY;
            vDirX = nvDirX;
            vDirY = nvDirY;
            vPlaneX = nvPlaneX;
            vPlaneY = nvPlaneY;
            vEyeZ += tr.offsetZ;
            viewKey = viewKey ? `${viewKey}>${vp.swap.id}` : vp.swap.id;
            registerPortalViewColumn(
              state,
              BUF_W,
              BUF_H,
              viewKey,
              vp.targetLayerId,
              vCamX,
              vCamY,
              vDirX,
              vDirY,
              vPlaneX,
              vPlaneY,
              vEyeZ,
              vp.dst,
              i,
              nextDist,
              0,
              BUF_H - 1
            );
            portalBounces++;
            break;
          }
        }
      }
      if (theme.wrapAround) {
        const wx = ((mapX % mapW) + mapW) % mapW;
        const wy = ((mapY % mapH) + mapH) % mapH;
        if (isSolidDungeonTile(grid[wy][wx])) {
          const slotHit = flatHitPool[hitCount++];
          slotHit.perpDist = Math.max(0.12, nextDist);
          slotHit.side = side;
          slotHit.mapX = wx;
          slotHit.mapY = wy;
          slotHit.hitCamX = curCamX;
          slotHit.hitCamY = curCamY;
          slotHit.hitRayDirX = curRayDirX;
          slotHit.hitRayDirY = curRayDirY;
        }
      } else {
        if (mapY < 0 || mapY >= mapH || mapX < 0 || mapX >= mapW) {
          const slotHit = flatHitPool[hitCount++];
          slotHit.perpDist = Math.max(0.12, nextDist);
          slotHit.side = side;
          slotHit.mapX = mapX;
          slotHit.mapY = mapY;
          slotHit.hitCamX = curCamX;
          slotHit.hitCamY = curCamY;
          slotHit.hitRayDirX = curRayDirX;
          slotHit.hitRayDirY = curRayDirY;
          break;
        }
        if (isSolidDungeonTile(grid[mapY][mapX])) {
          const slotHit = flatHitPool[hitCount++];
          slotHit.perpDist = Math.max(0.12, nextDist);
          slotHit.side = side;
          slotHit.mapX = mapX;
          slotHit.mapY = mapY;
          slotHit.hitCamX = curCamX;
          slotHit.hitCamY = curCamY;
          slotHit.hitRayDirX = curRayDirX;
          slotHit.hitRayDirY = curRayDirY;
        }
      }
    }

    let primaryHit: FlatDdaHit;
    if (hitCount > 0) {
      primaryHit = flatHitPool[0];
    } else {
      fallbackHit.perpDist = theme.megastructure ? 48 : 16;
      fallbackHit.side = 0;
      fallbackHit.mapX = mapX;
      fallbackHit.mapY = mapY;
      fallbackHit.hitCamX = curCamX;
      fallbackHit.hitCamY = curCamY;
      fallbackHit.hitRayDirX = curRayDirX;
      fallbackHit.hitRayDirY = curRayDirY;
      primaryHit = fallbackHit;
    }
    zBuffer[i] = primaryHit.perpDist;

    for (let hIdx = hitCount - 1; hIdx >= 0; hIdx--) {
      const hit = flatHitPool[hIdx];
      const perpWallDist = hit.perpDist;
      const side = hit.side;
      const hitX = hit.mapX;
      const hitY = hit.mapY;

      const fullLineHeight = fc.projH / perpWallDist;
      const floorLineY = halfHBuf + fullLineHeight * 0.5;

      // Living visceral walls breathe & undulate in Act IV Flesh
      const fleshPulse = isFlesh
        ? 1 +
          Math.sin(t * 2.6 + (hitX * 1.1 + hitY * 0.9)) * 0.048 +
          Math.cos(t * 1.4 + i * 0.028) * 0.014
        : 1;
      const wallH = fullLineHeight * theme.wallHeightScale * fleshPulse;
      const drawStartF = floorLineY - wallH;
      const drawStart = Math.max(0, Math.floor(drawStartF));
      let drawEnd = Math.min(BUF_H - 1, Math.ceil(floorLineY));
      if (hIdx > 0) {
        const closerFullH = fc.projH / flatHitPool[hIdx - 1].perpDist;
        const closerTopF = halfHBuf + closerFullH * (0.5 - theme.wallHeightScale);
        drawEnd = Math.min(drawEnd, Math.ceil(closerTopF));
      }

      let wallX =
        side === 0
          ? hit.hitCamY + perpWallDist * hit.hitRayDirY
          : hit.hitCamX + perpWallDist * hit.hitRayDirX;
      wallX -= Math.floor(wallX);

      // Hit world coordinate for dynamic point light evaluation
      const worldHitX = hit.hitCamX + hit.hitRayDirX * perpWallDist;
      const worldHitY = hit.hitCamY + hit.hitRayDirY * perpWallDist;

      // Select wall texture variant deterministically per tile
      const texHitX = hitX;
      const tileCode = (texHitX * 3 + hitY * 5) & 7;
      const varHash = (((texHitX * 73856093) ^ (hitY * 19349663)) >>> 8) & 7;
      const hitCell = grid[hitY]?.[hitX] ?? 1;
      let wallTex = texSet.wallA;
      let isWatcherWall = false;
      let isCryptOssuary = false;
      if (!theme.megastructure && (hitCell === 9 || hitCell === 4)) {
        wallTex = getSecretBulkheadTexture();
      } else if (theme.megastructure) {
        if (varHash === 7) wallTex = texSet.wallC;
        else if (varHash === 5 || varHash === 6) wallTex = texSet.wallD;
        else if (varHash === 3 || varHash === 4) wallTex = texSet.wallB;
        else wallTex = texSet.wallA;
      } else if (tileCode === 2) {
        wallTex = texSet.wallC;
      } else if (varHash <= 2) {
        wallTex = texSet.wallB;
        isCryptOssuary = theme.biome === 'CRYPT';
        isWatcherWall = theme.biome === 'FLESH';
      } else if (varHash === 3 || varHash === 4) {
        wallTex = texSet.wallD;
      } else {
        wallTex = texSet.wallA;
      }

      // Evaluate column lighting (directional side shade + corner AO + lantern + point lights)
      const sideShade = side === 1 ? 0.78 : 1.0;
      const cornerAo =
        wallX < 0.075
          ? 0.76 + (wallX / 0.075) * 0.24
          : wallX > 0.925
            ? 0.76 + ((1 - wallX) / 0.075) * 0.24
            : 1.0;
      const layerDim = hIdx === 0 ? 1.0 : Math.max(0.45, 0.86 - hIdx * 0.14);

      // Hits seen through a portal live in the destination frame, so they need that frame's lantern and lights.
      // Without this the lantern sits ~16 units away and wall light cuts off at the portal plane.
      const viaPortal = hit.hitCamX !== camX || hit.hitCamY !== camY;
      let hitLights = activeLights;
      let hitNumLights = numLights;
      if (viaPortal) {
        if (hit.hitCamX !== pRefX || hit.hitCamY !== pRefY) {
          pRefX = hit.hitCamX;
          pRefY = hit.hitCamY;
          pLights = getLayerLightsForFrameModule(fc, fc.activeBaseKey, pRefX, pRefY);
        }
        hitLights = pLights;
        hitNumLights = pLights.length;
      }
      const lanDx = worldHitX - (viaPortal ? hit.hitCamX : lanX);
      const lanDy = worldHitY - (viaPortal ? hit.hitCamY : lanY);
      const lanD2 = lanDx * lanDx + lanDy * lanDy;
      const lanAtt = lanStrength / (1 + lanD2 * 0.17);

      let lr = (baseAmbient + lanAtt * lanR) * sideShade * cornerAo * layerDim;
      let lg = (baseAmbient + lanAtt * lanG) * sideShade * cornerAo * layerDim;
      let lb = (baseAmbient + lanAtt * lanB) * sideShade * cornerAo * layerDim;

      for (let l = 0; l < hitNumLights; l++) {
        const lt = hitLights[l];
        const dx = worldHitX - lt.x;
        const dy = worldHitY - lt.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < lt.radius * lt.radius) {
          const att = (1 - d2 * lt.invRadiusSq) * lt.intensity * layerDim;
          lr += lt.r * att;
          lg += lt.g * att;
          lb += lt.b * att;
        }
      }

      // Compress over-bright light (lantern plus stacked sconces) so near walls keep detail instead of clipping flat
      const lMax = lr > lg ? (lr > lb ? lr : lb) : (lg > lb ? lg : lb);
      if (lMax > 0.9) {
        const k = (0.9 + 0.35 * (1 - 1 / (1 + (lMax - 0.9) * 2.2))) / lMax;
        lr *= k;
        lg *= k;
        lb *= k;
      }

      const fogMix = Math.min(1, 1 - 1 / (1 + perpWallDist * fogDensity));

      // Subtle atmospheric Crypt secret: rare distant glimmering eyes in an ossuary niche that vanish on approach
      const hasSecretGlimmer =
        isCryptOssuary &&
        ((hitX * 7 + hitY * 13) % 11 === 0) &&
        perpWallDist > 2.6 &&
        perpWallDist < 7.2;

      // Flesh biome blinking / world-space player-tracking wall eye parameters
      let eyeBlinkOpen = 1;
      let eyePupilU = 0.5;
      if (isWatcherWall && perpWallDist < 8.5) {
        const blinkCycle = (t * 0.55 + (hitX * 0.7 + hitY * 1.3)) % 4.6;
        if (blinkCycle > 4.28) {
          const bp = (blinkCycle - 4.28) / 0.32;
          eyeBlinkOpen = Math.abs(bp * 2 - 1);
        }
        let faceCx = hitX + 0.5;
        let faceCy = hitY + 0.5;
        let alongWall = 0;
        let outFromWall = 0.05;
        const wCamX = hit.hitCamX;
        const wCamY = hit.hitCamY;
        if (side === 0) {
          if (hit.hitRayDirX > 0) {
            faceCx = hitX;
            alongWall = wCamY - faceCy;
            outFromWall = faceCx - wCamX;
          } else {
            faceCx = hitX + 1;
            alongWall = wCamY - faceCy;
            outFromWall = wCamX - faceCx;
          }
        } else if (hit.hitRayDirY > 0) {
          faceCy = hitY;
          alongWall = wCamX - faceCx;
          outFromWall = faceCy - wCamY;
        } else {
          faceCy = hitY + 1;
          alongWall = wCamX - faceCx;
          outFromWall = wCamY - faceCy;
        }
        const gazeRatio = alongWall / Math.hypot(alongWall, Math.max(0.05, outFromWall));
        eyePupilU = 0.5 + gazeRatio * 0.068;
      }

      const baseTexX = wallTexU(wallX, side, hit.hitRayDirX, hit.hitRayDirY);
      const invWallH = wallH > 0.001 ? 1 / wallH : 1;

      for (let y = drawStart; y <= drawEnd; y++) {
        const vNorm = (y - drawStartF) * invWallH;
        const vClamped = vNorm < 0 ? 0 : vNorm > 0.999 ? 0.999 : vNorm;

        // Organic sinew UV ripple on Flesh walls
        const texX = isFlesh
          ? (baseTexX + Math.round(fastSin(t * 2.5 + vClamped * 9 + hitX) * 2.4)) & TEX_MASK
          : baseTexX;
        let texY: number;
        let vertAo = 1.0;
        if (theme.megastructure) {
          const worldZ = (1 - vClamped) * theme.wallHeightScale;
          const fracZ = worldZ - Math.floor(worldZ);
          texY = (((1 - fracZ) * TEX_SIZE) | 0) & TEX_MASK;
          // Heavy ground contact shadow, concrete pour-seams every story, and cavernous upper falloff
          if (worldZ < 0.18) vertAo = 0.62 + (worldZ / 0.18) * 0.38;
          else if (worldZ > 1.4) vertAo = Math.max(0.16, 1 - (worldZ - 1.4) / 7.2);
          if (fracZ < 0.045) vertAo *= 0.58;
        } else {
          texY = ((vClamped * TEX_SIZE) | 0) & TEX_MASK;
          // Floor/ceiling crevice AO for grounded architectural weight
          if (vClamped > 0.90) vertAo = 1 - ((vClamped - 0.90) / 0.10) * 0.32;
          else if (!theme.openSky && vClamped < 0.08) vertAo = 0.74 + (vClamped / 0.08) * 0.26;
        }
        const tidx = (texY << 7) | texX;

        let pr = wallTex.r[tidx];
        let pg = wallTex.g[tidx];
        let pb = wallTex.b[tidx];
        let em = wallTex.emissive[tidx] * (1 / 255);

        // Animate emissive fixture flicker across sconces, lamps, mushrooms & censers
        if (em > 0.45) {
          const fWave = 0.86 + 0.14 * fastSin(t * 11 + hitX * 2.1 + hitY * 1.7 + vClamped * 6);
          pr = Math.min(255, pr * fWave);
          pg = Math.min(255, pg * fWave);
          pb = Math.min(255, pb * (theme.biome === 'FOREST' || theme.biome === 'SANCTUM' ? fWave : 1));
        }

        // Subtle secret ossuary eye glimmer (vanishes when close)
        if (hasSecretGlimmer && vClamped > 0.44 && vClamped < 0.48) {
          if (Math.abs(wallX - 0.44) < 0.018 || Math.abs(wallX - 0.56) < 0.018) {
            pr = 248;
            pg = 212;
            pb = 148;
            em = 0.95;
          }
        }

        // Act IV Flesh Watcher Eye (tracks player & blinks!)
        if (isWatcherWall && perpWallDist < 8.5 && Math.abs(wallX - 0.5) < 0.16) {
          const ex = (wallX - 0.5) / 0.16;
          const halfEyeH = 0.085 * Math.max(0.06, eyeBlinkOpen);
          const ey = (vClamped - 0.48) / halfEyeH;
          const shape = ex * ex + ey * ey;
          if (shape < 1.0) {
            if (eyeBlinkOpen < 0.12) {
              pr = 68;
              pg = 16;
              pb = 22;
            } else if (shape > 0.82) {
              // Bloodshot eyelid rim
              pr = 128;
              pg = 26;
              pb = 36;
            } else {
              // Glowing pale-amber sclera & tracking vertical slit pupil
              const pdx = Math.abs(wallX - eyePupilU);
              if (pdx < 0.026 && Math.abs(ey) < 0.82) {
                pr = 10;
                pg = 3;
                pb = 5;
                em = 0;
              } else if (pdx < 0.068 && Math.abs(ey) < 0.72) {
                pr = 224;
                pg = 148;
                pb = 44;
                em = 0.85;
              } else {
                pr = 250;
                pg = 236;
                pb = 164;
                em = 0.65;
              }
            }
          }
        }

        const outR = pr * (lr * vertAo + em);
        const outG = pg * (lg * vertAo + em);
        const outB = pb * (lb * vertAo + em);
        const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.7;

        u32[y * BUF_W + i] = packRgba(
          outR + (fogR - outR) * fogMix + dither,
          outG + (fogG - outG) * fogMix + dither,
          outB + (fogB - outB) * fogMix + dither
        );
      }

      // Cemetery wrought-iron spearhead fence rising above the low stone wall (nearest 2 layers)
      if (theme.biome === 'CEMETERY' && hIdx <= 1) {
        const fenceH = wallH * 0.44;
        const fenceTop = Math.max(0, Math.floor(drawStartF - fenceH));
        const fenceBot = Math.min(BUF_H - 1, Math.floor(drawStartF));
        const barPhase = (wallX * 6) % 1;
        const isPost = wallX < 0.085 || wallX > 0.915;
        const isBar = barPhase < 0.14;
        const ironR = (20 + state.lightningAlpha * 38) * layerDim;
        const ironG = (26 + state.lightningAlpha * 46) * layerDim;
        const ironB = (36 + state.lightningAlpha * 60) * layerDim;

        for (let y = fenceTop; y < fenceBot; y++) {
          const fv = (y - (drawStartF - fenceH)) / Math.max(1, fenceH);
          const isRail = (fv > 0.22 && fv < 0.30) || (fv > 0.84 && fv < 0.92);
          const isSpearTip = fv <= 0.22 && Math.abs(barPhase - 0.07) < (fv / 0.22) * 0.09;
          if (isPost || isRail || (isBar && fv >= 0.16) || isSpearTip) {
            u32[y * BUF_W + i] = packRgba(
              ironR + (fogR - ironR) * fogMix,
              ironG + (fogG - ironG) * fogMix,
              ironB + (fogB - ironB) * fogMix
            );
          }
        }
      }
    }
  }
}
