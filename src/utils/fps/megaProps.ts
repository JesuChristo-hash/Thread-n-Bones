import type { DungeonSceneryProp, MegaDecorKind } from '../../data/dungeonLayouts';
import { getMegaDecor, isMegaDecor } from '../fpsMegaDecor';
import { SAMPLE as LOOK_LIGHT, lightProp } from '../fpsMegaLook';
import { getMegaPixelSprites } from '../fpsMegaSprites';
import { signedDistToPlane } from '../portalMath';
import { getCellCeilH, getCellCeilTop, getCellFloorH, wrapRel } from './buffer';
import { NO_LIGHTS, getCachedLayer, getFrameLook, getLayerLightsForFrameModule } from './layers';
import type {
  DynamicLight,
  FpsCoopPlayer,
  FpsMegaEnemy,
  FpsMegaProjectile,
  FpsNachtDrop,
  FramePassContext,
  PortalViewSlot,
} from './types';
import { drawWorldPropSprite } from './worldProps';

export function renderMegastructureBufProps(fc: FramePassContext): void {
  const {
    state,
    layout,
    theme,
    stalker,
    megaEnemies,
    megaProjectiles,
    BUF_W,
    BUF_H,
    mapW,
    mapH,
    camX,
    camY,
    dirX,
    dirY,
    planeX,
    planeY,
    eyeZ,
    halfHBuf,
    lanX,
    lanY,
    lanR,
    lanG,
    lanB,
    lanStrength,
    baseAmbient,
    activeLights,
    t,
    floorHGrid,
    activeBaseKey,
  } = fc;
  if (!floorHGrid) return;

  const ceilHGrid = layout.ceilH || null;
  const ceilTopGrid = layout.ceilTopH || null;

  // In-buffer per-pixel depthBuf-tested lit architectural props & Stalker (direct + portal-projected)
  const megaSprites = getMegaPixelSprites();
  const invDetBuf = 1.0 / (planeX * dirY - dirX * planeY);
  const activeBaseLayerId = layout.megaLayerId || '__base';
  interface BufPropItem {
    kind:
      | 'MEGA_CHAIN'
      | 'CONDUIT_STACK'
      | 'SIGNAL_PYLON'
      | 'FLOOR_CONDUIT'
      | 'MEGA_VENT'
      | 'CARD_MONUMENT'
      | 'OBS_BOOTH'
      | 'MYSTERY_BOX'
      | 'PERK_VITAL'
      | 'PERK_RELOAD'
      | 'PERK_OVERDRIVE'
      | 'PAP_MACHINE'
      | 'NACHT_RADIO'
      | 'NACHT_DROP'
      | 'STALKER'
      | 'MEGA_ENEMY'
      | 'MEGA_PROJ'
      | 'COOP_PLAYER'
      | MegaDecorKind;
    decor?: DungeonSceneryProp;
    megaEnemy?: FpsMegaEnemy;
    megaProj?: FpsMegaProjectile;
    nachtDrop?: FpsNachtDrop;
    coopPlayer?: FpsCoopPlayer;
    wx: number;
    wy: number;
    rx: number;
    ry: number;
    tx: number;
    ty: number;
    floorZ: number;
    ceilZ: number;
    underCeil: boolean;
    vEyeZ: number;
    vLanX: number;
    vLanY: number;
    lights: DynamicLight[];
    portalSlot: PortalViewSlot | null;
  }
  const bufProps: BufPropItem[] = [];

  for (const sc of layout.scenery || []) {
    if (
      sc.kind !== 'MEGA_CHAIN' &&
      sc.kind !== 'CONDUIT_STACK' &&
      sc.kind !== 'SIGNAL_PYLON' &&
      sc.kind !== 'FLOOR_CONDUIT' &&
      sc.kind !== 'MEGA_VENT' &&
      sc.kind !== 'CARD_MONUMENT' &&
      sc.kind !== 'OBS_BOOTH' &&
      sc.kind !== 'MYSTERY_BOX' &&
      sc.kind !== 'PERK_VITAL' &&
      sc.kind !== 'PERK_RELOAD' &&
      sc.kind !== 'PERK_OVERDRIVE' &&
      sc.kind !== 'PAP_MACHINE' &&
      sc.kind !== 'NACHT_RADIO' &&
      !isMegaDecor(sc.kind)
    ) continue;
    const rx = wrapRel(sc.x + 0.5 - camX, mapW, theme.wrapAround);
    const ry = wrapRel(sc.y + 0.5 - camY, mapH, theme.wrapAround);
    const ty = invDetBuf * (-planeY * rx + planeX * ry);
    if (ty <= 0.18 || ty > 44) continue;
    const tx = invDetBuf * (dirY * rx - dirX * ry);
    if (Math.abs(tx) > ty * 1.15 + 1.5) continue;
    const fh = getCellFloorH(floorHGrid, Math.floor(sc.x), Math.floor(sc.y), mapW, mapH);
    const ch = getCellCeilH(ceilHGrid, Math.floor(sc.x), Math.floor(sc.y), mapW, mapH);
    const cth = getCellCeilTop(ceilTopGrid, Math.floor(sc.x), Math.floor(sc.y), mapW, mapH);
    bufProps.push({
      kind: sc.kind,
      decor: sc,
      wx: camX + rx,
      wy: camY + ry,
      rx,
      ry,
      tx,
      ty,
      floorZ: fh,
      ceilZ: ch,
      underCeil: ch < 50 && cth >= 50,
      vEyeZ: eyeZ,
      vLanX: lanX,
      vLanY: lanY,
      lights: activeLights,
      portalSlot: null,
    });
  }

  for (const en of megaEnemies) {
    const rx = wrapRel(en.x - camX, mapW, theme.wrapAround);
    const ry = wrapRel(en.y - camY, mapH, theme.wrapAround);
    const ty = invDetBuf * (-planeY * rx + planeX * ry);
    if (ty > 0.25 && ty < 48.0) {
      const tx = invDetBuf * (dirY * rx - dirX * ry);
      if (Math.abs(tx) <= ty * 1.15 + 1.5) {
        const egx = Math.floor(en.x);
        const egy = Math.floor(en.y);
        const fh = getCellFloorH(floorHGrid, egx, egy, mapW, mapH);
        const ch = getCellCeilH(ceilHGrid, egx, egy, mapW, mapH);
        const cth = getCellCeilTop(ceilTopGrid, egx, egy, mapW, mapH);
        bufProps.push({
          kind: 'MEGA_ENEMY',
          megaEnemy: en,
          wx: camX + rx,
          wy: camY + ry,
          rx,
          ry,
          tx,
          ty,
          floorZ: fh < -5.5 ? 0 : fh,
          ceilZ: ch,
          underCeil: ch < 50 && cth >= 50,
          vEyeZ: eyeZ,
          vLanX: lanX,
          vLanY: lanY,
          lights: activeLights,
          portalSlot: null,
        });
      }
    }
  }

  for (const pr of megaProjectiles) {
    const rx = wrapRel(pr.x - camX, mapW, theme.wrapAround);
    const ry = wrapRel(pr.y - camY, mapH, theme.wrapAround);
    const ty = invDetBuf * (-planeY * rx + planeX * ry);
    if (ty > 0.18 && ty < 48.0) {
      const tx = invDetBuf * (dirY * rx - dirX * ry);
      if (Math.abs(tx) <= ty * 1.15 + 1.2) {
        const pgx = Math.floor(pr.x);
        const pgy = Math.floor(pr.y);
        const fh = getCellFloorH(floorHGrid, pgx, pgy, mapW, mapH);
        const ch = getCellCeilH(ceilHGrid, pgx, pgy, mapW, mapH);
        const cth = getCellCeilTop(ceilTopGrid, pgx, pgy, mapW, mapH);
        bufProps.push({
          kind: 'MEGA_PROJ',
          megaProj: pr,
          wx: camX + rx,
          wy: camY + ry,
          rx,
          ry,
          tx,
          ty,
          floorZ: fh < -5.5 ? 0 : fh,
          ceilZ: ch,
          underCeil: ch < 50 && cth >= 50,
          vEyeZ: eyeZ,
          vLanX: lanX,
          vLanY: lanY,
          lights: activeLights,
          portalSlot: null,
        });
      }
    }
  }

  if (fc.nachtDrops && fc.nachtDrops.length > 0) {
    for (const dr of fc.nachtDrops) {
      const rx = wrapRel(dr.x - camX, mapW, theme.wrapAround);
      const ry = wrapRel(dr.y - camY, mapH, theme.wrapAround);
      const ty = invDetBuf * (-planeY * rx + planeX * ry);
      if (ty > 0.18 && ty < 44.0) {
        const tx = invDetBuf * (dirY * rx - dirX * ry);
        if (Math.abs(tx) <= ty * 1.15 + 1.2) {
          const dgx = Math.floor(dr.x);
          const dgy = Math.floor(dr.y);
          const fh = getCellFloorH(floorHGrid, dgx, dgy, mapW, mapH);
          const ch = getCellCeilH(ceilHGrid, dgx, dgy, mapW, mapH);
          const cth = getCellCeilTop(ceilTopGrid, dgx, dgy, mapW, mapH);
          bufProps.push({
            kind: 'NACHT_DROP',
            nachtDrop: dr,
            wx: camX + rx,
            wy: camY + ry,
            rx,
            ry,
            tx,
            ty,
            floorZ: fh < -5.5 ? 0 : fh,
            ceilZ: ch,
            underCeil: ch < 50 && cth >= 50,
            vEyeZ: eyeZ,
            vLanX: lanX,
            vLanY: lanY,
            lights: activeLights,
            portalSlot: null,
          });
        }
      }
    }
  }

  if (fc.nachtCoopPlayers && fc.nachtCoopPlayers.length > 0) {
    const camFloor = camX < 32 ? 1 : 2;
    for (const cp of fc.nachtCoopPlayers) {
      if (layout.id === 'mega-nacht-test' && (cp.x < 32 ? 1 : 2) !== camFloor) continue;
      const rx = wrapRel(cp.x - camX, mapW, theme.wrapAround);
      const ry = wrapRel(cp.y - camY, mapH, theme.wrapAround);
      const ty = invDetBuf * (-planeY * rx + planeX * ry);
      if (ty > 0.22 && ty < 46.0) {
        const tx = invDetBuf * (dirY * rx - dirX * ry);
        if (Math.abs(tx) <= ty * 1.15 + 1.2) {
          const cgx = Math.floor(cp.x);
          const cgy = Math.floor(cp.y);
          const fh = getCellFloorH(floorHGrid, cgx, cgy, mapW, mapH);
          const ch = getCellCeilH(ceilHGrid, cgx, cgy, mapW, mapH);
          const cth = getCellCeilTop(ceilTopGrid, cgx, cgy, mapW, mapH);
          bufProps.push({
            kind: 'COOP_PLAYER',
            coopPlayer: cp,
            wx: camX + rx,
            wy: camY + ry,
            rx,
            ry,
            tx,
            ty,
            floorZ: fh < -5.5 ? 0 : fh,
            ceilZ: ch,
            underCeil: ch < 50 && cth >= 50,
            vEyeZ: eyeZ,
            vLanX: lanX,
            vLanY: lanY,
            lights: activeLights,
            portalSlot: null,
          });
        }
      }
    }
  }

  if (stalker && stalker.active && stalker.phase !== 'DORMANT') {
    const rx = wrapRel(stalker.x - camX, mapW, theme.wrapAround);
    const ry = wrapRel(stalker.y - camY, mapH, theme.wrapAround);
    const ty = invDetBuf * (-planeY * rx + planeX * ry);
    if (ty > 0.18 && ty <= 44) {
      const tx = invDetBuf * (dirY * rx - dirX * ry);
      if (Math.abs(tx) <= ty * 1.15 + 1.5) {
        const sgx = Math.floor(stalker.x);
        const sgy = Math.floor(stalker.y);
        const fh = getCellFloorH(floorHGrid, sgx, sgy, mapW, mapH);
        const ch = getCellCeilH(ceilHGrid, sgx, sgy, mapW, mapH);
        const cth = getCellCeilTop(ceilTopGrid, sgx, sgy, mapW, mapH);
        bufProps.push({
          kind: 'STALKER',
          wx: camX + rx,
          wy: camY + ry,
          rx,
          ry,
          tx,
          ty,
          floorZ: fh < -5.5 ? 0 : fh,
          ceilZ: ch,
          underCeil: ch < 50 && cth >= 50,
          vEyeZ: eyeZ,
          vLanX: lanX,
          vLanY: lanY,
          lights: activeLights,
          portalSlot: null,
        });
      }
    }
  }

  // Portal-projected architectural props & Stalker across visual portals
  for (let pvIdx = 0; pvIdx < state.portalViews.length; pvIdx++) {
    const slot = state.portalViews[pvIdx];
    if (!slot.active || slot.minCol > slot.maxCol) continue;
    const tEntry = getCachedLayer(state, activeBaseKey, slot.targetLayerId);
    const isLiveBase = slot.targetLayerId === activeBaseLayerId || slot.targetLayerId === '__base';
    const tLayer = isLiveBase ? null : tEntry?.layer;
    const tScenery = tLayer ? tLayer.scenery : layout.scenery || [];
    const tFhGrid = tLayer?.floorH || floorHGrid;
    const tChGrid = tLayer ? tLayer.ceilH || null : ceilHGrid;
    const tCthGrid = tLayer ? tLayer.ceilTopH || null : ceilTopGrid;
    const tLights = getLayerLightsForFrameModule(fc, slot.targetLayerId, slot.vCamX, slot.vCamY);
    const sInvDet = 1.0 / (slot.vPlaneX * slot.vDirY - slot.vDirX * slot.vPlaneY);

    for (const sc of tScenery) {
      if (
        sc.kind !== 'MEGA_CHAIN' &&
        sc.kind !== 'CONDUIT_STACK' &&
        sc.kind !== 'SIGNAL_PYLON' &&
        sc.kind !== 'FLOOR_CONDUIT' &&
        sc.kind !== 'MEGA_VENT' &&
        sc.kind !== 'CARD_MONUMENT' &&
        sc.kind !== 'OBS_BOOTH' &&
        sc.kind !== 'MYSTERY_BOX' &&
        sc.kind !== 'PERK_VITAL' &&
        sc.kind !== 'PERK_RELOAD' &&
        sc.kind !== 'PERK_OVERDRIVE' &&
        sc.kind !== 'PAP_MACHINE' &&
        sc.kind !== 'NACHT_RADIO' &&
        !isMegaDecor(sc.kind)
      ) continue;
      const px = sc.x + 0.5;
      const py = sc.y + 0.5;
      if (signedDistToPlane(px, py, slot.exitPlane) > 0.15) continue;
      const rx = px - slot.vCamX;
      const ry = py - slot.vCamY;
      const ty = sInvDet * (-slot.vPlaneY * rx + slot.vPlaneX * ry);
      if (ty <= 0.18 || ty > 44) continue;
      const tx = sInvDet * (slot.vDirY * rx - slot.vDirX * ry);
      if (Math.abs(tx) > ty * 1.15 + 1.5) continue;
      const wx = ((sc.x % mapW) + mapW) % mapW;
      const wy = ((sc.y % mapH) + mapH) % mapH;
      const fh = tFhGrid[wy][wx];
      const ch = tChGrid ? tChGrid[wy][wx] : 99;
      const cth = tCthGrid ? tCthGrid[wy][wx] : 99;
      bufProps.push({
        kind: sc.kind,
        decor: sc,
        wx: px,
        wy: py,
        rx,
        ry,
        tx,
        ty,
        floorZ: fh,
        ceilZ: ch,
        underCeil: ch < 50 && cth >= 50,
        vEyeZ: slot.vEyeZ,
        vLanX: slot.vCamX,
        vLanY: slot.vCamY,
        lights: tLights,
        portalSlot: slot,
      });
    }

    if (slot.targetLayerId === activeBaseLayerId || slot.targetLayerId === '__base') {
      if (megaEnemies && megaEnemies.length > 0) {
        for (const en of megaEnemies) {
          if (en.state === 'DEAD') continue;
          const px = en.x;
          const py = en.y;
          if (signedDistToPlane(px, py, slot.exitPlane) > 0.15) continue;
          const rx = px - slot.vCamX;
          const ry = py - slot.vCamY;
          const ty = sInvDet * (-slot.vPlaneY * rx + slot.vPlaneX * ry);
          if (ty <= 0.18 || ty > 44) continue;
          const tx = sInvDet * (slot.vDirY * rx - slot.vDirX * ry);
          if (Math.abs(tx) > ty * 1.15 + 1.5) continue;
          const egx = ((Math.floor(px) % mapW) + mapW) % mapW;
          const egy = ((Math.floor(py) % mapH) + mapH) % mapH;
          const fh = tFhGrid[egy][egx];
          const ch = tChGrid ? tChGrid[egy][egx] : 99;
          const cth = tCthGrid ? tCthGrid[egy][egx] : 99;
          bufProps.push({
            kind: 'MEGA_ENEMY',
            wx: px,
            wy: py,
            rx,
            ry,
            tx,
            ty,
            floorZ: fh < -5.5 ? 0 : fh,
            ceilZ: ch,
            underCeil: ch < 50 && cth >= 50,
            vEyeZ: slot.vEyeZ,
            vLanX: slot.vCamX,
            vLanY: slot.vCamY,
            lights: tLights,
            portalSlot: slot,
            megaEnemy: en,
          });
        }
      }
      if (megaProjectiles && megaProjectiles.length > 0) {
        for (const pr of megaProjectiles) {
          const px = pr.x;
          const py = pr.y;
          if (signedDistToPlane(px, py, slot.exitPlane) > 0.15) continue;
          const rx = px - slot.vCamX;
          const ry = py - slot.vCamY;
          const ty = sInvDet * (-slot.vPlaneY * rx + slot.vPlaneX * ry);
          if (ty <= 0.14 || ty > 44) continue;
          const tx = sInvDet * (slot.vDirY * rx - slot.vDirX * ry);
          if (Math.abs(tx) > ty * 1.15 + 1.2) continue;
          const pgx = ((Math.floor(px) % mapW) + mapW) % mapW;
          const pgy = ((Math.floor(py) % mapH) + mapH) % mapH;
          const fh = tFhGrid[pgy][pgx];
          bufProps.push({
            kind: 'MEGA_PROJ',
            wx: px,
            wy: py,
            rx,
            ry,
            tx,
            ty,
            floorZ: fh < -5.5 ? 0 : fh,
            ceilZ: 99,
            underCeil: false,
            vEyeZ: slot.vEyeZ,
            vLanX: slot.vCamX,
            vLanY: slot.vCamY,
            lights: tLights,
            portalSlot: slot,
            megaProj: pr,
          });
        }
      }
      if (fc.nachtDrops && fc.nachtDrops.length > 0) {
        for (const dr of fc.nachtDrops) {
          const px = dr.x;
          const py = dr.y;
          if (signedDistToPlane(px, py, slot.exitPlane) > 0.15) continue;
          const rx = px - slot.vCamX;
          const ry = py - slot.vCamY;
          const ty = sInvDet * (-slot.vPlaneY * rx + slot.vPlaneX * ry);
          if (ty <= 0.18 || ty > 44) continue;
          const tx = sInvDet * (slot.vDirY * rx - slot.vDirX * ry);
          if (Math.abs(tx) > ty * 1.15 + 1.2) continue;
          const dgx = ((Math.floor(px) % mapW) + mapW) % mapW;
          const dgy = ((Math.floor(py) % mapH) + mapH) % mapH;
          const fh = tFhGrid[dgy][dgx];
          bufProps.push({
            kind: 'NACHT_DROP',
            wx: px,
            wy: py,
            rx,
            ry,
            tx,
            ty,
            floorZ: fh < -5.5 ? 0 : fh,
            ceilZ: 99,
            underCeil: false,
            vEyeZ: slot.vEyeZ,
            vLanX: slot.vCamX,
            vLanY: slot.vCamY,
            lights: tLights,
            portalSlot: slot,
            nachtDrop: dr,
          });
        }
      }
    }

    if (
      stalker &&
      stalker.active &&
      stalker.phase !== 'DORMANT' &&
      (slot.targetLayerId === activeBaseLayerId || slot.targetLayerId === '__base')
    ) {
      const px = stalker.x;
      const py = stalker.y;
      if (signedDistToPlane(px, py, slot.exitPlane) <= 0.15) {
        const rx = px - slot.vCamX;
        const ry = py - slot.vCamY;
        const ty = sInvDet * (-slot.vPlaneY * rx + slot.vPlaneX * ry);
        if (ty > 0.18 && ty <= 44) {
          const tx = sInvDet * (slot.vDirY * rx - slot.vDirX * ry);
          if (Math.abs(tx) <= ty * 1.15 + 1.5) {
            const sgx = ((Math.floor(px) % mapW) + mapW) % mapW;
            const sgy = ((Math.floor(py) % mapH) + mapH) % mapH;
            const fh = tFhGrid[sgy][sgx];
            const ch = tChGrid ? tChGrid[sgy][sgx] : 99;
            const cth = tCthGrid ? tCthGrid[sgy][sgx] : 99;
            bufProps.push({
              kind: 'STALKER',
              wx: px,
              wy: py,
              rx,
              ry,
              tx,
              ty,
              floorZ: fh < -5.5 ? 0 : fh,
              ceilZ: ch,
              underCeil: ch < 50 && cth >= 50,
              vEyeZ: slot.vEyeZ,
              vLanX: slot.vCamX,
              vLanY: slot.vCamY,
              lights: tLights,
              portalSlot: slot,
            });
          }
        }
      }
    }
  }

  // Keep only the single closest visible projection per dynamic entity so
  // looping corridors don't mirror enemies, projectiles, or the Stalker infinitely.
  const bestDynIdx = new Map<string, number>();
  let writeIdx = 0;
  for (let i = 0; i < bufProps.length; i++) {
    const bp = bufProps[i];
    const dynKey =
      bp.kind === 'MEGA_ENEMY' && bp.megaEnemy
        ? `E:${bp.megaEnemy.id}`
        : bp.kind === 'MEGA_PROJ' && bp.megaProj
          ? `P:${bp.megaProj.id}`
          : bp.kind === 'STALKER'
            ? 'S:STALKER'
            : null;
    if (!dynKey) {
      bufProps[writeIdx++] = bp;
      continue;
    }
    if (bp.portalSlot) {
      const sxf = BUF_W * 0.5 * (1 + bp.tx / bp.ty);
      const halfPx = (0.75 * fc.projH) / bp.ty;
      if (sxf + halfPx < bp.portalSlot.minCol || sxf - halfPx > bp.portalSlot.maxCol) {
        continue;
      }
    }
    const prevIdx = bestDynIdx.get(dynKey);
    if (prevIdx === undefined) {
      bestDynIdx.set(dynKey, writeIdx);
      bufProps[writeIdx++] = bp;
    } else if (bp.ty < bufProps[prevIdx].ty) {
      bufProps[prevIdx] = bp;
    }
  }
  bufProps.length = writeIdx;

  bufProps.sort((a, b) => b.ty - a.ty);

  const acuityFogLut = state.acuityFogLut;
  const acuityFlatLut = state.acuityFlatLut;

  for (let bIdx = 0; bIdx < bufProps.length; bIdx++) {
    const bp = bufProps[bIdx];
    const dist = bp.ty;
    const projScale = fc.projH / dist;
    const screenXF = BUF_W * 0.5 * (1 + bp.tx / dist);
    const aIdx = dist <= 0 ? 0 : dist >= 47.9375 ? 767 : (dist * 16) | 0;
    const horizFog = acuityFogLut[aIdx];
    const flatMix = acuityFlatLut[aIdx];

    const lanDx = bp.wx - bp.vLanX;
    const lanDy = bp.wy - bp.vLanY;
    const lanAtt = lanStrength / (1 + (lanDx * lanDx + lanDy * lanDy) * 0.17);
    const ceilDim = bp.underCeil ? 0.68 : 1.0;
    let lr = baseAmbient * ceilDim + lanAtt * lanR;
    let lg = baseAmbient * ceilDim + lanAtt * lanG;
    let lb = baseAmbient * ceilDim + lanAtt * lanB;
    const bpLights = bp.lights;
    const bpNumLights = bpLights.length;
    if (bpNumLights > 0 && horizFog < 0.92) {
      for (let l = 0; l < bpNumLights; l++) {
        const lt = bpLights[l];
        const ldx = bp.wx - lt.x;
        const ldy = bp.wy - lt.y;
        const d2 = ldx * ldx + ldy * ldy;
        if (d2 * lt.invRadiusSq < 1) {
          const att = (1 - d2 * lt.invRadiusSq) * lt.intensity;
          lr += lt.r * att;
          lg += lt.g * att;
          lb += lt.b * att;
        }
      }
    }

    const bpLook = bp.portalSlot ? getFrameLook(fc, bp.portalSlot.targetLayerId) : fc.look;
    if (bpLook) {
      const near = !bp.portalSlot || bp.portalSlot.targetLayerId === activeBaseLayerId;
      lightProp(fc, bpLook, bp.wx, bp.wy, bp.vLanX, bp.vLanY, near ? fc.dynOnlyLights : NO_LIGHTS);
      lr = LOOK_LIGHT[0];
      lg = LOOK_LIGHT[1];
      lb = LOOK_LIGHT[2];
    }

    if (bp.decor && isMegaDecor(bp.kind)) {
      const d = getMegaDecor(bp.decor as DungeonSceneryProp & { kind: MegaDecorKind }, bp.floorZ, bp.ceilZ, t);
      const k = d.energy ? Math.min(1, Math.max(0, (dist - 0.7) / 1.6)) : 1;
      if (k <= 0) continue;
      drawWorldPropSprite(
        fc,
        d.spr,
        screenXF,
        d.zBot,
        d.w,
        d.h,
        projScale,
        dist,
        d.energy ? d.tint[0] * k : lr,
        d.energy ? d.tint[1] * k : lg,
        d.energy ? d.tint[2] * k : lb,
        horizFog,
        flatMix,
        !d.energy,
        bp.vEyeZ,
        bp.portalSlot,
        d.energy ? 'ENERGY' : 'OPAQUE',
        true
      );
      continue;
    }

    if (bp.kind === 'MEGA_CHAIN') {
      const linkW = 0.62;
      const baseW = 1.12;
      const maxHalfPx = (bp.floorZ < -5.5 ? linkW : baseW) * 0.5 * projScale;
      const visMinCol = bp.portalSlot ? bp.portalSlot.minCol : 0;
      const visMaxCol = bp.portalSlot ? bp.portalSlot.maxCol : BUF_W - 1;
      if (screenXF + maxHalfPx < visMinCol || screenXF - maxHalfPx > visMaxCol) continue;

      const linkH = linkW * (megaSprites.chainLinkRaw.h / megaSprites.chainLinkRaw.w);
      const maxTopZ = bp.ceilZ < 50 ? bp.ceilZ : bp.floorZ < -5.5 ? 26.0 : bp.floorZ + 26.0;
      if (bp.floorZ < -5.5) {
        for (let z0 = -14.0; z0 < maxTopZ; z0 += linkH) {
          const y1F = halfHBuf + (bp.vEyeZ - z0) * projScale;
          if (y1F < 0) break;
          if (y1F - linkH * projScale >= BUF_H) continue;
          drawWorldPropSprite(
            fc,
            megaSprites.chainLinkRaw,
            screenXF,
            z0,
            linkW,
            linkH,
            projScale,
            dist,
            lr,
            lg,
            lb,
            horizFog,
            flatMix,
            false,
            bp.vEyeZ,
            bp.portalSlot
          );
        }
      } else {
        const baseH = baseW * (megaSprites.chainBaseRaw.h / megaSprites.chainBaseRaw.w);
        drawWorldPropSprite(
          fc,
          megaSprites.chainBaseRaw,
          screenXF,
          bp.floorZ,
          baseW,
          baseH,
          projScale,
          dist,
          lr,
          lg,
          lb,
          horizFog,
          flatMix,
          true,
          bp.vEyeZ,
          bp.portalSlot
        );
        for (let z0 = bp.floorZ + baseH * 0.82; z0 < maxTopZ; z0 += linkH) {
          const y1F = halfHBuf + (bp.vEyeZ - z0) * projScale;
          if (y1F < 0) break;
          if (y1F - linkH * projScale >= BUF_H) continue;
          drawWorldPropSprite(
            fc,
            megaSprites.chainLinkRaw,
            screenXF,
            z0,
            linkW,
            linkH,
            projScale,
            dist,
            lr,
            lg,
            lb,
            horizFog,
            flatMix,
            false,
            bp.vEyeZ,
            bp.portalSlot
          );
        }
      }
    } else if (bp.kind === 'CONDUIT_STACK') {
      const colW = 0.94;
      const halfPxW = colW * 0.5 * projScale;
      const visMinCol = bp.portalSlot ? bp.portalSlot.minCol : 0;
      const visMaxCol = bp.portalSlot ? bp.portalSlot.maxCol : BUF_W - 1;
      if (screenXF + halfPxW < visMinCol || screenXF - halfPxW > visMaxCol) continue;

      const baseH = colW * (megaSprites.conduitBaseRaw.h / megaSprites.conduitBaseRaw.w);
      const segH = colW * (megaSprites.conduitSegRaw.h / megaSprites.conduitSegRaw.w);
      const maxTopZ = bp.ceilZ < 50 ? bp.ceilZ : bp.floorZ + 9.0;
      drawWorldPropSprite(
        fc,
        megaSprites.conduitBaseRaw,
        screenXF,
        bp.floorZ,
        colW,
        baseH,
        projScale,
        dist,
        lr,
        lg,
        lb,
        horizFog,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
      for (let z0 = bp.floorZ + baseH; z0 < maxTopZ; z0 += segH) {
        const y1F = halfHBuf + (bp.vEyeZ - z0) * projScale;
        if (y1F < 0) break;
        if (y1F - segH * projScale >= BUF_H) continue;
        drawWorldPropSprite(
          fc,
          megaSprites.conduitSegRaw,
          screenXF,
          z0,
          colW,
          segH,
          projScale,
          dist,
          lr,
          lg,
          lb,
          horizFog,
          flatMix,
          false,
          bp.vEyeZ,
          bp.portalSlot
        );
      }
    } else if (bp.kind === 'FLOOR_CONDUIT') {
      const pulse = 0.78 + 0.28 * Math.sin(t * 2.8 + bp.wx * 0.7 + bp.wy * 0.5);
      drawWorldPropSprite(
        fc,
        megaSprites.floorConduitRaw,
        screenXF,
        bp.floorZ,
        0.96,
        0.55,
        projScale,
        dist,
        lr * pulse + 0.35 * pulse,
        lg * pulse + 0.14 * pulse,
        lb * pulse + 0.08 * pulse,
        horizFog * 0.72,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'MEGA_VENT') {
      drawWorldPropSprite(
        fc,
        megaSprites.megaVentRaw,
        screenXF,
        bp.floorZ,
        0.92,
        1.61,
        projScale,
        dist,
        lr,
        lg,
        lb,
        horizFog,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'SIGNAL_PYLON') {
      const lit = Math.sin(t * 2.1 + bp.wx * 1.3 + bp.wy * 0.7) > -0.15;
      const pySpr = lit ? megaSprites.pylonOnRaw : megaSprites.pylonOffRaw;
      const headroom = bp.ceilZ < 50 ? Math.max(1.85, bp.ceilZ - bp.floorZ - 0.06) : 2.65;
      const pyH = Math.min(2.56, headroom);
      const pyW = pyH * (pySpr.w / pySpr.h);
      drawWorldPropSprite(
        fc,
        pySpr,
        screenXF,
        bp.floorZ,
        pyW,
        pyH,
        projScale,
        dist,
        lr,
        lg,
        lb,
        horizFog,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'CARD_MONUMENT') {
      drawWorldPropSprite(
        fc,
        megaSprites.cardMonumentRaw,
        screenXF,
        bp.floorZ,
        1.70,
        2.55,
        projScale,
        dist,
        lr,
        lg,
        lb,
        horizFog,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'OBS_BOOTH') {
      drawWorldPropSprite(
        fc,
        megaSprites.obsBoothRaw,
        screenXF,
        bp.floorZ,
        1.68,
        1.52,
        projScale,
        dist,
        lr,
        lg,
        lb,
        horizFog,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'MYSTERY_BOX') {
      const glowAmt = fc.nachtBoxGlow ?? 0;
      const isOpen = glowAmt > 0;
      const isReady = fc.nachtBoxWeapon?.phase === 'READY';
      const isUrgent = Boolean(fc.nachtBoxWeapon?.urgent);
      const boxPulse = isOpen
        ? 1.05 + glowAmt * (0.45 + 0.35 * Math.sin(t * (isUrgent ? 18.0 : 10.0)))
        : 0.88 + 0.14 * Math.sin(t * 2.6 + bp.wx);
      drawWorldPropSprite(
        fc,
        isOpen ? megaSprites.mysteryBoxOpenRaw : megaSprites.mysteryBoxRaw,
        screenXF,
        bp.floorZ,
        1.28,
        isOpen ? 1.04 : 0.92,
        projScale,
        dist,
        lr * boxPulse + 0.08 + glowAmt * (isReady ? 0.65 : 0.42),
        lg * boxPulse + 0.14 + glowAmt * (isReady ? 0.78 : 0.72),
        lb * boxPulse + 0.18 + glowAmt * (isReady ? 0.52 : 0.92),
        horizFog,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
      if (isOpen) {
        const beamPulse = isUrgent
          ? 0.75 + 0.55 * Math.sin(t * 20.0)
          : isReady
            ? 1.15 + 0.25 * Math.sin(t * 6.0)
            : 0.95 + 0.3 * Math.sin(t * 14.0);
        drawWorldPropSprite(
          fc,
          megaSprites.mysteryBoxBeamRaw,
          screenXF,
          bp.floorZ + 0.55,
          0.92,
          2.25,
          projScale,
          Math.max(0.08, dist - 0.08),
          (isReady ? 1.25 : 0.55) * beamPulse,
          (isReady ? 1.18 : 1.15) * beamPulse,
          (isReady ? 0.65 : 1.55) * beamPulse,
          horizFog * 0.35,
          0,
          false,
          bp.vEyeZ,
          bp.portalSlot
        );
      }
      if (fc.nachtBoxWeapon) {
        const hw = megaSprites.wepIconRaw[fc.nachtBoxWeapon.weaponId];
        if (hw) {
          const rawLift = Math.max(0, Math.min(1, fc.nachtBoxWeapon.lift));
          const easedLift = 1 - Math.pow(1 - rawLift, 3);
          const liftZ = bp.floorZ + 0.66 + easedLift * 0.48 + Math.sin(t * (isReady ? 4.4 : 8.5)) * (isReady ? 0.06 : 0.03);
          const shimmer = isUrgent
            ? 1.2 + 0.6 * Math.sin(t * 22.0)
            : isReady
              ? 1.5 + 0.3 * Math.sin(t * 7.5)
              : 1.15 + 0.28 * Math.sin(t * 16.0);
          const iconScale = isReady ? 1.0 + 0.07 * Math.sin(t * 6.0) : 0.94;
          drawWorldPropSprite(
            fc,
            hw,
            screenXF,
            liftZ,
            0.92 * iconScale,
            0.46 * iconScale,
            projScale,
            Math.max(0.08, dist - 0.14),
            (isReady ? 1.18 : 0.65) * shimmer,
            (isReady ? 1.52 : 1.25) * shimmer,
            (isReady ? 1.45 : 1.60) * shimmer,
            horizFog * 0.45,
            0,
            false,
            bp.vEyeZ,
            bp.portalSlot
          );
        }
      }
    } else if (bp.kind === 'PERK_VITAL' || bp.kind === 'PERK_RELOAD' || bp.kind === 'PERK_OVERDRIVE') {
      const pSpr =
        bp.kind === 'PERK_VITAL'
          ? megaSprites.perkVitalRaw
          : bp.kind === 'PERK_RELOAD'
            ? megaSprites.perkReloadRaw
            : megaSprites.perkOverdriveRaw;
      const pPulse = 0.92 + 0.14 * Math.sin(t * 3.1 + bp.wx);
      drawWorldPropSprite(
        fc,
        pSpr,
        screenXF,
        bp.floorZ,
        0.98,
        1.78,
        projScale,
        dist,
        lr * pPulse + (bp.kind === 'PERK_VITAL' ? 0.26 : bp.kind === 'PERK_OVERDRIVE' ? 0.24 : 0.06),
        lg * pPulse + (bp.kind === 'PERK_RELOAD' ? 0.28 : bp.kind === 'PERK_OVERDRIVE' ? 0.16 : 0.06),
        lb * pPulse + 0.08,
        horizFog,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'PAP_MACHINE') {
      const papSt = fc.nachtPapState;
      const papActive = Boolean(papSt && papSt.phase !== 'IDLE');
      const papPulse = papActive
        ? 1.15 + 0.35 * Math.sin(t * 10.5)
        : 0.92 + 0.14 * Math.sin(t * 2.8);
      drawWorldPropSprite(
        fc,
        megaSprites.papMachineRaw,
        screenXF,
        bp.floorZ,
        1.42,
        1.58,
        projScale,
        dist,
        lr * papPulse + (papActive ? 0.42 : 0.18),
        lg * papPulse + (papActive ? 0.16 : 0.08),
        lb * papPulse + (papActive ? 0.62 : 0.30),
        horizFog,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
      if (papSt?.weaponId) {
        const hw = megaSprites.wepIconRaw[papSt.weaponId];
        if (hw) {
          const isReady = papSt.phase === 'READY';
          const liftZ = bp.floorZ + 1.05 + (isReady ? 0.12 : 0.04 * (papSt.progress ?? 0)) + Math.sin(t * 6.0) * 0.05;
          const shimmer = isReady ? 1.55 + 0.35 * Math.sin(t * 9.0) : 1.25 + 0.25 * Math.sin(t * 18.0);
          drawWorldPropSprite(
            fc,
            hw,
            screenXF,
            liftZ,
            0.92,
            0.46,
            projScale,
            Math.max(0.08, dist - 0.16),
            1.45 * shimmer,
            (isReady ? 0.85 : 0.55) * shimmer,
            1.65 * shimmer,
            horizFog * 0.45,
            0,
            false,
            bp.vEyeZ,
            bp.portalSlot
          );
        }
      }
    } else if (bp.kind === 'NACHT_RADIO') {
      const rOn = Boolean(fc.nachtRadioOn);
      const rPulse = rOn ? 1.1 + 0.32 * Math.sin(t * 7.5) : 0.92 + 0.08 * Math.sin(t * 2.2);
      drawWorldPropSprite(
        fc,
        megaSprites.nachtRadioRaw,
        screenXF,
        bp.floorZ,
        0.76,
        0.62,
        projScale,
        dist,
        lr * rPulse + 0.05,
        lg * rPulse + (rOn ? 0.36 : 0.10),
        lb * rPulse + (rOn ? 0.18 : 0.06),
        horizFog,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'NACHT_DROP' && bp.nachtDrop) {
      const dr = bp.nachtDrop;
      if (dr.life < 5.0 && Math.floor(t / 0.14) % 2 === 1) continue;
      const dSpr =
        dr.kind === 'MAX_AMMO'
          ? megaSprites.dropMaxAmmoRaw
          : dr.kind === 'INSTA_KILL'
            ? megaSprites.dropInstaKillRaw
            : dr.kind === 'DOUBLE_POINTS'
              ? megaSprites.dropDoublePointsRaw
              : dr.kind === 'NUKE'
                ? megaSprites.dropNukeRaw
                : megaSprites.dropCarpenterRaw;
      const bobZ = bp.floorZ + 0.34 + Math.sin(dr.bobPhase) * 0.09;
      const pulse = 1.05 + 0.18 * Math.sin(t * 5.2 + dr.bobPhase);
      const [drR, drG, drB] =
        dr.kind === 'MAX_AMMO'
          ? [0.75 * pulse, 1.55 * pulse, 0.85 * pulse]
          : dr.kind === 'INSTA_KILL'
            ? [1.55 * pulse, 0.65 * pulse, 0.65 * pulse]
            : dr.kind === 'DOUBLE_POINTS'
              ? [1.65 * pulse, 1.38 * pulse, 0.45 * pulse]
              : dr.kind === 'NUKE'
                ? [1.75 * pulse, 1.25 * pulse, 0.65 * pulse]
                : [0.70 * pulse, 1.45 * pulse, 1.70 * pulse];
      drawWorldPropSprite(
        fc,
        dSpr,
        screenXF,
        bobZ,
        0.58,
        0.58,
        projScale,
        dist,
        drR,
        drG,
        drB,
        horizFog,
        0,
        false,
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'COOP_PLAYER' && bp.coopPlayer) {
      const cp = bp.coopPlayer;
      const stAny = state as any;
      if (stAny._coopMarkerFrame !== t) {
        stAny._coopMarkerFrame = t;
        stAny._coopFootMarkers = [];
      }
      stAny._coopFootMarkers.push({
        wx: bp.wx,
        wy: bp.wy,
        angle: cp.angle,
        color: cp.downed ? '#ef4444' : (cp.color || '#38bdf8'),
        downed: cp.downed,
        floorZ: bp.floorZ,
        eyeZ: bp.vEyeZ,
        camX,
        camY,
        dirX,
        dirY,
        planeX,
        planeY,
        invDetBuf,
        dist,
      });
      const hex = (cp.color || '#38bdf8').replace('#', '');
      const cr = parseInt(hex.slice(0, 2), 16) / 255 || 0.4;
      const cg = parseInt(hex.slice(2, 4), 16) / 255 || 0.8;
      const cb = parseInt(hex.slice(4, 6), 16) / 255 || 1.0;
      const fireBoost = cp.firing ? 1.42 : 1.0;
      const downPulse = cp.downed ? 0.75 + 0.35 * Math.sin(t * 9) : 1.0;
      const fx = Math.cos(cp.angle);
      const fy = Math.sin(cp.angle);
      const toCamX = camX - bp.wx;
      const toCamY = camY - bp.wy;
      const toCamLen = Math.hypot(toCamX, toCamY) || 1;
      const dotCam = (fx * toCamX + fy * toCamY) / toCamLen;
      const camRightX = -dirY;
      const camRightY = dirX;
      const dotRight = fx * camRightX + fy * camRightY;
      const spr = cp.downed
        ? megaSprites.coopOperativeDownRaw
        : dotCam > 0.58
          ? megaSprites.coopOperativeRaw
          : dotCam < -0.58
            ? megaSprites.coopOperativeBackRaw
            : dotRight >= 0
              ? megaSprites.coopOperativeSideRightRaw
              : megaSprites.coopOperativeSideLeftRaw;
      const sprW = cp.downed ? 0.74 : 0.62;
      const sprH = cp.downed ? 0.45 : 0.94;
      const strideBob = cp.downed ? 0 : Math.abs(Math.sin(t * 6.8 + cp.slot * 1.7)) * 0.022;
      const baseZ = bp.floorZ + strideBob;
      drawWorldPropSprite(
        fc,
        spr,
        screenXF,
        baseZ,
        sprW,
        sprH,
        projScale,
        dist,
        (0.58 + cr * 0.65) * fireBoost * (cp.downed ? 1.35 * downPulse : 1),
        (0.58 + cg * 0.65) * fireBoost * (cp.downed ? 0.55 : 1),
        (0.58 + cb * 0.65) * fireBoost * (cp.downed ? 0.55 : 1),
        horizFog,
        0,
        false,
        bp.vEyeZ,
        bp.portalSlot
      );
      if (cp.firing && dotCam >= -0.62) {
        const flashSideOffset = dotCam > 0.58 ? 0.18 : dotRight >= 0 ? 0.25 : -0.25;
        const flashScreenX = screenXF + flashSideOffset * projScale;
        const flashZ = baseZ + (cp.downed ? 0.22 : 0.46);
        const [fr, fg, fb] =
          cp.weaponId === 'EDISON_GUN'
            ? [1.15, 0.95, 1.9]
            : cp.weaponId === 'DEFRAGMENTER'
              ? [1.9, 1.1, 0.45]
              : cp.weaponId === 'RAIL_MAGNUM'
                ? [1.9, 1.65, 0.55]
                : cp.weaponId === 'ARC_LANCE'
                  ? [0.65, 1.45, 2.0]
                  : cp.weaponId === 'VOLT_STRIKER'
                    ? [0.55, 1.75, 1.95]
                    : [1.85, 1.45, 0.75];
        drawWorldPropSprite(
          fc,
          megaSprites.coopMuzzleFlashRaw,
          flashScreenX,
          flashZ,
          0.28,
          0.28,
          projScale,
          Math.max(0.08, dist - 0.1),
          fr,
          fg,
          fb,
          horizFog * 0.4,
          0,
          false,
          bp.vEyeZ,
          bp.portalSlot
        );
      }
    } else if (bp.kind === 'MEGA_ENEMY' && bp.megaEnemy) {
      const en = bp.megaEnemy;
      if (en.kind === 'FIREWALL_CORE') {
        const isDying = en.destroyProgress !== undefined;
        const dp = Math.max(0, Math.min(1, en.destroyProgress ?? 0));
        if (en.state === 'DEAD' && !isDying) continue;
        if (isDying && dp >= 1) continue;
        const hpRatio = en.maxHp > 0 ? en.hp / en.maxHp : 0;
        const fwSpr = isDying
          ? megaSprites.firewallStage3Raw
          : hpRatio > 0.66
            ? megaSprites.firewallStage1Raw
            : hpRatio > 0.33
              ? megaSprites.firewallStage2Raw
              : megaSprites.firewallStage3Raw;
        const fwFl = Math.max(en.hurtFlash, en.flinch ?? 0);
        const fwTele = en.state === 'TELEGRAPH' ? Math.max(0, Math.min(1, en.telegraphCharge ?? 0)) : 0;
        const hum = 0.92 + Math.sin(en.animPhase * 2.2) * 0.1;

        let fwJitter =
          fwFl > 0
            ? Math.sin(fwFl * 32) * fwFl * 0.04 * projScale
            : fwTele > 0
              ? Math.sin(t * 62) * fwTele * 0.032 * projScale
              : 0;
        let fwR = lr * hum + fwFl * 0.85 + fwTele * 0.95 + (hpRatio <= 0.33 ? 0.22 : 0);
        let fwG = lg * hum + fwFl * 1.15 + fwTele * 1.35;
        let fwB = lb * hum + fwFl * 1.45 + fwTele * 1.65 + (hpRatio > 0.66 ? 0.18 : 0);
        const isS09Relay = en.id.startsWith('s09-relay-');
        const baseFwW = isS09Relay ? 1.10 : 1.88;
        const baseFwH = isS09Relay ? 1.96 : 2.62;
        let fwW = baseFwW;
        let fwH = baseFwH;
        let fwZ = bp.floorZ;

        if (isDying) {
          if (dp < 0.72) {
            const p = dp / 0.72;
            const strobe = Math.sin(t * (36 + p * 44)) > 0 ? 1 : 0;
            fwJitter = Math.sin(t * 92) * (0.045 + p * 0.095) * projScale;
            fwW = baseFwW * (1 + Math.sin(t * 54) * 0.05 * p);
            fwH = baseFwH * (1 - p * 0.14);
            fwR = 1.15 + strobe * (1.1 + p * 0.7);
            fwG = 0.35 + strobe * (0.95 + p * 0.85);
            fwB = 0.25 + strobe * (0.75 + p * 0.95);
          } else {
            const cFrac = (dp - 0.72) / 0.28;
            fwJitter = Math.sin(t * 110) * (1 - cFrac) * 0.08 * projScale;
            fwW = baseFwW * (1 + cFrac * 0.18);
            fwH = baseFwH * 0.86 * Math.max(0.18, 1 - cFrac * 0.78);
            fwZ = bp.floorZ - cFrac * 2.6;
            const flare = 1.9 * (1 - cFrac * 0.55);
            fwR = flare * 1.15;
            fwG = flare * 1.25;
            fwB = flare * 1.35;
          }
        }

        drawWorldPropSprite(
          fc,
          fwSpr,
          screenXF + fwJitter,
          fwZ,
          fwW,
          fwH,
          projScale,
          dist,
          fwR,
          fwG,
          fwB,
          horizFog,
          flatMix,
          true,
          bp.vEyeZ,
          bp.portalSlot
        );
        if (!isDying && (en.shielded || en.invulnerable)) {
          const isInitArmor = !en.shielded && Boolean(en.invulnerable);
          const shieldSpr =
            megaSprites.firewallShieldRaw[
              Math.floor(t * 6.5) % megaSprites.firewallShieldRaw.length
            ];
          const sp = isInitArmor
            ? 0.80 + Math.sin(t * 14.0) * 0.20
            : 0.88 + Math.sin(t * 9.5) * 0.16;
          drawWorldPropSprite(
            fc,
            shieldSpr,
            screenXF,
            fwZ - (isS09Relay ? 0.04 : 0.06),
            fwW * (isInitArmor ? 1.24 : 1.30),
            fwH * (isInitArmor ? 1.12 : 1.16),
            projScale,
            Math.max(0.08, dist - 0.14),
            (isInitArmor ? 0.78 : 0.48) * sp,
            (isInitArmor ? 1.14 : 1.16) * sp,
            (isInitArmor ? 1.42 : 1.52) * sp,
            horizFog * 0.45,
            flatMix,
            false,
            bp.vEyeZ,
            bp.portalSlot,
            'ENERGY'
          );
        }
        continue;
      }
      if (en.state === 'DEAD' && (en.deathDropZ ?? 0) > 10.5) continue;
      const isConstruct = en.kind === 'CONSTRUCT';
      const isWalker = en.kind === 'CYBORG_WALKER';
      const isHound = en.kind === 'CYBORG_HOUND';
      const isHeavy = en.kind === 'CYBORG_HEAVY';
      const altFrame = Math.sin(en.animPhase * 4.2) >= 0;
      const houndFrame = ((Math.floor(en.animPhase * 2.15) % 4) + 4) % 4;
      const isStrike = en.state === 'TELEGRAPH' && en.attackMode === 'STRIKE';
      const spr =
        en.state === 'DEAD'
          ? isWalker
            ? megaSprites.cyborgWalkerDeadRaw
            : isHound
              ? megaSprites.cyborgHoundDeadRaw
              : isHeavy
                ? megaSprites.cyborgHeavyDeadRaw
                : isConstruct
                  ? megaSprites.constructDeadRaw
                  : megaSprites.specimenDeadRaw
          : en.state === 'TELEGRAPH'
            ? isWalker
              ? isStrike
                ? megaSprites.cyborgWalkerStrikeRaw
                : megaSprites.cyborgWalkerTelegraphRaw
              : isHound
                ? isStrike
                  ? megaSprites.cyborgHoundStrikeRaw
                  : megaSprites.cyborgHoundTelegraphRaw
                : isHeavy
                  ? isStrike
                    ? megaSprites.cyborgHeavyStrikeRaw
                    : megaSprites.cyborgHeavyTelegraphRaw
                  : isConstruct
                    ? megaSprites.constructTelegraphRaw
                    : megaSprites.specimenTelegraphRaw
            : en.state === 'ALERT'
              ? isWalker
                ? altFrame
                  ? megaSprites.cyborgWalkerAlertRaw
                  : megaSprites.cyborgWalkerAlert2Raw
                : isHound
                  ? houndFrame === 0
                    ? megaSprites.cyborgHoundAlertRaw
                    : houndFrame === 1
                      ? megaSprites.cyborgHoundAlert2Raw
                      : houndFrame === 2
                        ? megaSprites.cyborgHoundAlert3Raw
                        : megaSprites.cyborgHoundAlert4Raw
                  : isHeavy
                    ? altFrame
                      ? megaSprites.cyborgHeavyAlertRaw
                      : megaSprites.cyborgHeavyAlert2Raw
                    : isConstruct
                      ? altFrame
                        ? megaSprites.constructAlertRaw
                        : megaSprites.constructAlert2Raw
                      : altFrame
                        ? megaSprites.specimenAlertRaw
                        : megaSprites.specimenAlert2Raw
              : isWalker
                ? megaSprites.cyborgWalkerIdleRaw
                : isHound
                  ? megaSprites.cyborgHoundIdleRaw
                  : isHeavy
                    ? megaSprites.cyborgHeavyIdleRaw
                    : isConstruct
                      ? megaSprites.constructIdleRaw
                      : megaSprites.specimenIdleRaw;
      const hoverZ =
        en.state === 'DEAD'
          ? -(en.deathDropZ ?? 0)
          : isConstruct
            ? (en.hoverOffset ?? 0.28) + Math.sin(en.animPhase * 2.4) * 0.06
            : isHound
              ? (en.hoverOffset ?? 0) + Math.max(0, Math.sin(en.animPhase * 2.15 * Math.PI * 0.5)) * 0.05
              : isHeavy
                ? (en.hoverOffset ?? 0) + Math.abs(Math.sin(en.animPhase * 2.2)) * 0.018
                : isWalker
                  ? (en.hoverOffset ?? 0) + Math.abs(Math.sin(en.animPhase * 3.4)) * 0.025
                  : Math.abs(Math.sin(en.animPhase * 3.1)) * 0.02;
      const flinch = Math.max(0, en.flinch ?? 0);
      const teleCharge =
        en.state === 'TELEGRAPH' ? Math.max(0, Math.min(1, en.telegraphCharge ?? 0.5)) : 0;
      const xJitter =
        flinch > 0
          ? Math.sin(flinch * 26) * flinch * 0.048 * projScale
          : teleCharge > 0
            ? Math.sin(t * 54) * teleCharge * 0.015 * projScale
            : 0;
      const isDeadCyborg = en.state === 'DEAD' && (isWalker || isHound || isHeavy);
      const baseW = isDeadCyborg
        ? isWalker
          ? 1.32
          : isHound
            ? 1.24
            : 1.56
        : isWalker
          ? 1.02
          : isHound
            ? 1.14
            : isHeavy
              ? 1.26
              : isConstruct
                ? 0.70
                : 0.72;
      const baseH = isDeadCyborg
        ? isWalker
          ? 0.66
          : isHound
            ? 0.62
            : 0.78
        : isWalker
          ? 1.15
          : isHound
            ? 0.96
            : isHeavy
              ? 1.38
              : isConstruct
                ? 0.78
                : 1.04;
      const lungeMul = isStrike ? 1 + 0.07 * teleCharge : 1;
      const drawW = (flinch > 0 ? baseW * (1 + flinch * 0.06) : baseW) * lungeMul;
      const drawH = (flinch > 0 ? baseH * (1 - flinch * 0.08) : baseH) * lungeMul;
      const hf = Math.max(en.hurtFlash, flinch);
      let tintR = lr;
      let tintG = lg;
      let tintB = lb;
      if (hf > 0.01) {
        tintR = lr * (1 + hf * 0.9) + hf * 0.85;
        tintG = lg * (1 + hf * 1.45) + hf * 1.35;
        tintB = lb * (1 + hf * 2.05) + hf * 1.85;
      } else if (en.state === 'TELEGRAPH') {
        const tf = 0.25 + teleCharge * 0.65;
        tintR = lr * (1 + tf * 0.75) + tf * 0.35;
        tintG = lg * (1 + tf * 0.35) + tf * 0.14;
        tintB = lb * (1 + tf * 0.05);
      }
      if (isWalker && en.speedTier === 'SPRINTER' && en.state !== 'DEAD') {
        tintR += 0.14;
      }
      if (en.state === 'DEAD' && en.headshotKilled && (en.deathTimer ?? 0) > 3.2) {
        const hsFlicker = (0.5 + 0.5 * Math.sin(t * 48)) * (((en.deathTimer ?? 0) - 3.2) / 1.3);
        tintR += hsFlicker * 0.75;
        tintG += hsFlicker * 0.95;
        tintB += hsFlicker * 0.85;
      }
      drawWorldPropSprite(
        fc,
        spr,
        screenXF + xJitter,
        bp.floorZ + hoverZ,
        drawW,
        drawH,
        projScale,
        dist,
        tintR,
        tintG,
        tintB,
        horizFog,
        flatMix,
        en.state !== 'DEAD',
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'MEGA_PROJ' && bp.megaProj) {
      const pr = bp.megaProj;
      const isSpark = pr.owner === 'SPARK';
      const isHeadshotSpark = pr.kind === 'HEADSHOT_SPARK';
      // Render big glowing plasma orb right out of the prong mouth (0.62u) with meaty impact bursts
      if (pr.owner === 'PLAYER' && dist < 0.62) continue;
      const isFwWave = pr.kind === 'FIREWALL_WAVE';
      const spr = isFwWave
        ? megaSprites.firewallWaveRaw
        : isSpark
          ? megaSprites.arcSparkRaw
          : pr.owner === 'PLAYER'
          ? pr.kind === 'PISTOL_SLUG'
            ? megaSprites.pistolSlugRaw
            : pr.kind === 'VOLT_SLUG'
              ? megaSprites.voltSlugRaw
              : pr.kind === 'RAIL_SLUG'
                ? megaSprites.railSlugRaw
                : pr.kind === 'DEFRAG_PELLET'
                  ? megaSprites.defragPelletRaw
                  : pr.kind === 'EDISON_EMP'
                    ? megaSprites.edisonEmpRaw
                    : megaSprites.arcBoltRaw
          : pr.kind === 'SPECIMEN_BILE'
            ? megaSprites.specimenBileRaw
            : megaSprites.enemyPulseRaw;
      const nearRamp = pr.owner === 'PLAYER' ? Math.min(1, (dist - 0.62) / 0.95) : 1;
      const sparkScale = isFwWave
        ? 0.96
        : isHeadshotSpark
          ? 0.42 + Math.min(1, pr.life / 0.22) * 0.46
          : isSpark
            ? 0.34 + Math.min(1, pr.life / 0.18) * 0.42
            : pr.owner === 'PLAYER'
              ? pr.kind === 'DEFRAG_PELLET'
                ? 0.09 + nearRamp * 0.10
                : pr.kind === 'PISTOL_SLUG' || pr.kind === 'VOLT_SLUG'
                  ? 0.11 + nearRamp * 0.13
                  : pr.kind === 'RAIL_SLUG' || pr.kind === 'EDISON_EMP'
                    ? 0.16 + nearRamp * 0.20
                    : 0.18 + nearRamp * 0.24
              : pr.kind === 'SPECIMEN_BILE'
                ? 0.23
                : 0.27;
      const projW = isFwWave ? 1.28 : sparkScale;
      const projH = isFwWave ? 0.86 : sparkScale;
      const zCenter = pr.z !== undefined ? pr.z : bp.floorZ + 0.46;
      const zBot = zCenter - projH * 0.5;
      const glow = isFwWave ? 1.25 : isSpark ? 2.1 : 1.75;
      const isPapProj = pr.owner === 'PLAYER' && Boolean(pr.upgraded);
      drawWorldPropSprite(
        fc,
        spr,
        screenXF,
        zBot,
        projW,
        projH,
        projScale,
        dist,
        isHeadshotSpark ? 2.4 : isPapProj ? 2.15 : glow,
        isHeadshotSpark ? 1.85 : isPapProj ? 0.72 : glow,
        isHeadshotSpark ? 0.55 : isPapProj ? 2.35 : glow,
        horizFog,
        0,
        false,
        bp.vEyeZ,
        bp.portalSlot,
        isFwWave ? 'ENERGY' : 'OPAQUE'
      );
    } else if (bp.kind === 'STALKER' && stalker) {
      const sSin = Math.sin(stalker.stridePhase ?? 0);
      const frameIdx = sSin > 0.35 ? 1 : sSin < -0.35 ? 2 : 0;
      const isChase = stalker.alertMode === 'CHASE' || stalker.phase === 'CHASE';
      const isLens = stalker.alertMode === 'LENS' || stalker.phase === 'FROZEN';
      const bobZ = Math.abs(Math.cos(stalker.stridePhase ?? 0)) * (isChase ? 0.085 : 0.055);
      const chaseJitter =
        isChase && dist < 9.0
          ? Math.sin(t * 44.0) * Math.min(2.2, (9.0 - dist) * 0.28)
          : 0;
      const stSpr = isChase
        ? megaSprites.stalkerChaseRaw[frameIdx]
        : isLens
          ? megaSprites.stalkerLensRaw[frameIdx]
          : megaSprites.stalkerIdleRaw[frameIdx];
      const isS06Stalker = layout.id === 'megastructure-06';
      drawWorldPropSprite(
        fc,
        stSpr,
        screenXF + chaseJitter,
        bp.floorZ + bobZ,
        isS06Stalker ? 1.68 : 2.12,
        isS06Stalker ? 2.22 : 2.86,
        projScale,
        dist,
        lr,
        lg,
        lb,
        horizFog,
        flatMix,
        true,
        bp.vEyeZ,
        bp.portalSlot
      );
    }
  }
}
