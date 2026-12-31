import type { DungeonShrine } from '../../data/dungeonLayouts';
import { getCardArtUrl } from '../../data/gameData';
import { isMegaDecor } from '../fpsMegaDecor';
import { getMegaPixelSprites } from '../fpsMegaSprites';
import { hash2d } from '../fpsTextures';
import { signedDistToPlane } from '../portalMath';
import { wrapRel } from './buffer';
import { fpsPerfProbe } from './frame';
import { drawLitPixelSprite, getDungeonPropSprites } from './propSprites';
import { getExitSprites, getShrineSprites } from './sanctumSprites';
import type { FpsEntity, FramePassContext, PortalViewSlot } from './types';

export function renderWorldBillboards(fc: FramePassContext): void {
  const {
    ctx,
    state,
    layout,
    theme,
    entities,
    usedShrineIds,
    solidScenery,
    spriteCache,
    stalker,
    liteMode,
    t,
    dt,
    angleDelta,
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
    zBuffer,
    floorHGrid,
    W,
    H,
    halfH,
    fogDensity,
    lanStrength,
    baseAmbient,
    lanR,
    lanG,
    lanB,
    numLights,
    activeLights,
    fogR,
    fogG,
    fogB,
  } = fc;

  // ==========================================================================
  // PASS 2 & 3: CRISP UPSCALE + SPLIT-SPAN Z-BUFFERED ARCHITECTURAL BILLBOARDS
  // ==========================================================================
  const stripW = W / BUF_W;

  ctx.save();
  ctx.fillStyle = theme.voidColor;
  ctx.fillRect(0, 0, W, H);

  // Apply subtle camera turn/strafe roll with overscan so frame edges stay full
  ctx.translate(W * 0.5, H * 0.5);
  if (Math.abs(state.roll) >= 1e-4) {
    ctx.rotate(state.roll);
  }
  ctx.scale(1.055, 1.055);
  ctx.translate(-W * 0.5, -H * 0.5);

  ctx.imageSmoothingEnabled = false;
  if (fpsPerfProbe.enabled) {
    const d0 = performance.now();
    ctx.drawImage(state.offCanvas, 0, 0, BUF_W, BUF_H, 0, 0, W, H);
    fpsPerfProbe.drawMs = performance.now() - d0;
  } else {
    ctx.drawImage(state.offCanvas, 0, 0, BUF_W, BUF_H, 0, 0, W, H);
  }

  // Gather & depth-sort all world billboards (direct + portal-projected)
  interface RenderBillboard {
    x: number;
    y: number;
    distSq: number;
    kind: 'SHRINE' | 'SCENERY' | 'EXIT' | 'ENTITY' | 'STALKER';
    entity?: FpsEntity;
    shrine?: DungeonShrine;
    sceneryKind?: string;
    isSolidScenery?: boolean;
    vCamX: number;
    vCamY: number;
    vDirX: number;
    vDirY: number;
    vPlaneX: number;
    vPlaneY: number;
    vEyeZ: number;
    portalSlot?: PortalViewSlot | null;
  }

  const billboards: RenderBillboard[] = [];

  for (const sh of layout.shrines || []) {
    const bx = sh.x + 0.5;
    const by = sh.y + 0.5;
    billboards.push({
      x: bx,
      y: by,
      distSq: (bx - camX) ** 2 + (by - camY) ** 2,
      kind: 'SHRINE',
      shrine: sh,
      vCamX: camX,
      vCamY: camY,
      vDirX: dirX,
      vDirY: dirY,
      vPlaneX: planeX,
      vPlaneY: planeY,
      vEyeZ: eyeZ,
      portalSlot: null,
    });
  }
  const useBufMegaSprites = Boolean(theme.megastructure && floorHGrid);
  for (const sc of layout.scenery || []) {
    if (
      useBufMegaSprites &&
      (sc.kind === 'MEGA_CHAIN' ||
        sc.kind === 'CONDUIT_STACK' ||
        sc.kind === 'SIGNAL_PYLON' ||
        sc.kind === 'FLOOR_CONDUIT' ||
        sc.kind === 'MEGA_VENT' ||
        sc.kind === 'CARD_MONUMENT' ||
        sc.kind === 'OBS_BOOTH' ||
        sc.kind === 'MYSTERY_BOX' ||
        sc.kind === 'PERK_VITAL' ||
        sc.kind === 'PERK_RELOAD' ||
        sc.kind === 'PERK_OVERDRIVE' ||
        sc.kind === 'PAP_MACHINE' ||
        sc.kind === 'NACHT_RADIO' ||
        isMegaDecor(sc.kind))
    ) {
      continue;
    }
    const bx = sc.x + 0.5;
    const by = sc.y + 0.5;
    const rx = wrapRel(bx - camX, mapW, theme.wrapAround);
    const ry = wrapRel(by - camY, mapH, theme.wrapAround);
    billboards.push({
      x: camX + rx,
      y: camY + ry,
      distSq: rx * rx + ry * ry,
      kind: 'SCENERY',
      sceneryKind: sc.kind,
      isSolidScenery: solidScenery.has(`${sc.x},${sc.y}`),
      vCamX: camX,
      vCamY: camY,
      vDirX: dirX,
      vDirY: dirY,
      vPlaneX: planeX,
      vPlaneY: planeY,
      vEyeZ: eyeZ,
      portalSlot: null,
    });
  }
  if (!theme.megastructure) {
    const bx = layout.exit.x + 0.5;
    const by = layout.exit.y + 0.5;
    const rx = wrapRel(bx - camX, mapW, theme.wrapAround);
    const ry = wrapRel(by - camY, mapH, theme.wrapAround);
    billboards.push({
      x: camX + rx,
      y: camY + ry,
      distSq: rx * rx + ry * ry,
      kind: 'EXIT',
      vCamX: camX,
      vCamY: camY,
      vDirX: dirX,
      vDirY: dirY,
      vPlaneX: planeX,
      vPlaneY: planeY,
      vEyeZ: eyeZ,
      portalSlot: null,
    });
  }
  for (const ent of entities) {
    const bx = ent.x + 0.5;
    const by = ent.y + 0.5;
    const rx = wrapRel(bx - camX, mapW, theme.wrapAround);
    const ry = wrapRel(by - camY, mapH, theme.wrapAround);
    billboards.push({
      x: camX + rx,
      y: camY + ry,
      distSq: rx * rx + ry * ry,
      kind: 'ENTITY',
      entity: ent,
      vCamX: camX,
      vCamY: camY,
      vDirX: dirX,
      vDirY: dirY,
      vPlaneX: planeX,
      vPlaneY: planeY,
      vEyeZ: eyeZ,
      portalSlot: null,
    });
  }
  if (theme.megastructure && !useBufMegaSprites && stalker && stalker.active && stalker.phase !== 'DORMANT') {
    const rx = wrapRel(stalker.x - camX, mapW, theme.wrapAround);
    const ry = wrapRel(stalker.y - camY, mapH, theme.wrapAround);
    billboards.push({
      x: camX + rx,
      y: camY + ry,
      distSq: rx * rx + ry * ry,
      kind: 'STALKER',
      vCamX: camX,
      vCamY: camY,
      vDirX: dirX,
      vDirY: dirY,
      vPlaneX: planeX,
      vPlaneY: planeY,
      vEyeZ: eyeZ,
      portalSlot: null,
    });
  }

  // Portal-projected billboards (for flat DDA modes like Zealot Grand Nave)
  if (!useBufMegaSprites) {
    for (let pvIdx = 0; pvIdx < state.portalViews.length; pvIdx++) {
      const slot = state.portalViews[pvIdx];
      if (!slot.active || slot.minCol > slot.maxCol) continue;
      const vcx = slot.vCamX;
      const vcy = slot.vCamY;

      for (const sh of layout.shrines || []) {
        const bx = sh.x + 0.5;
        const by = sh.y + 0.5;
        if (signedDistToPlane(bx, by, slot.exitPlane) > 0.15) continue;
        billboards.push({
          x: bx,
          y: by,
          distSq: (bx - vcx) ** 2 + (by - vcy) ** 2,
          kind: 'SHRINE',
          shrine: sh,
          vCamX: vcx,
          vCamY: vcy,
          vDirX: slot.vDirX,
          vDirY: slot.vDirY,
          vPlaneX: slot.vPlaneX,
          vPlaneY: slot.vPlaneY,
          vEyeZ: slot.vEyeZ,
          portalSlot: slot,
        });
      }
      for (const sc of layout.scenery || []) {
        const bx = sc.x + 0.5;
        const by = sc.y + 0.5;
        if (signedDistToPlane(bx, by, slot.exitPlane) > 0.15) continue;
        billboards.push({
          x: bx,
          y: by,
          distSq: (bx - vcx) ** 2 + (by - vcy) ** 2,
          kind: 'SCENERY',
          sceneryKind: sc.kind,
          isSolidScenery: solidScenery.has(`${sc.x},${sc.y}`),
          vCamX: vcx,
          vCamY: vcy,
          vDirX: slot.vDirX,
          vDirY: slot.vDirY,
          vPlaneX: slot.vPlaneX,
          vPlaneY: slot.vPlaneY,
          vEyeZ: slot.vEyeZ,
          portalSlot: slot,
        });
      }
      if (!theme.megastructure) {
        const bx = layout.exit.x + 0.5;
        const by = layout.exit.y + 0.5;
        if (signedDistToPlane(bx, by, slot.exitPlane) <= 0.15) {
          billboards.push({
            x: bx,
            y: by,
            distSq: (bx - vcx) ** 2 + (by - vcy) ** 2,
            kind: 'EXIT',
            vCamX: vcx,
            vCamY: vcy,
            vDirX: slot.vDirX,
            vDirY: slot.vDirY,
            vPlaneX: slot.vPlaneX,
            vPlaneY: slot.vPlaneY,
            vEyeZ: slot.vEyeZ,
            portalSlot: slot,
          });
        }
      }
      for (const ent of entities) {
        const bx = ent.x + 0.5;
        const by = ent.y + 0.5;
        if (signedDistToPlane(bx, by, slot.exitPlane) > 0.15) continue;
        billboards.push({
          x: bx,
          y: by,
          distSq: (bx - vcx) ** 2 + (by - vcy) ** 2,
          kind: 'ENTITY',
          entity: ent,
          vCamX: vcx,
          vCamY: vcy,
          vDirX: slot.vDirX,
          vDirY: slot.vDirY,
          vPlaneX: slot.vPlaneX,
          vPlaneY: slot.vPlaneY,
          vEyeZ: slot.vEyeZ,
          portalSlot: slot,
        });
      }
    }
  }

  billboards.sort((a, b) => b.distSq - a.distSq);

  for (const item of billboards) {
    const slot = item.portalSlot;
    const iInvDet = 1.0 / (item.vPlaneX * item.vDirY - item.vDirX * item.vPlaneY);
    const relX = item.x - item.vCamX;
    const relY = item.y - item.vCamY;
    const transformX = iInvDet * (item.vDirY * relX - item.vDirX * relY);
    const transformY = iInvDet * (-item.vPlaneY * relX + item.vPlaneX * relY);
    if (transformY <= 0.16 || transformY > 44) continue;

    const screenX = (W * 0.5) * (1 + transformX / transformY);
    const spriteSize = Math.abs(fc.projScreenH / transformY);
    const halfWidthPx = item.kind === 'ENTITY' ? spriteSize * 0.62 : spriteSize * 0.54;
    if (screenX + halfWidthPx < 0 || screenX - halfWidthPx > W) continue;
    let startRay = Math.max(0, Math.floor((screenX - halfWidthPx) / stripW));
    let endRay = Math.min(BUF_W - 1, Math.ceil((screenX + halfWidthPx) / stripW));
    if (slot) {
      if (slot.minCol > startRay) startRay = slot.minCol;
      if (slot.maxCol < endRay) endRay = slot.maxCol;
    }
    if (startRay > endRay) continue;

    // Build exact contiguous visible spans (handles split occlusion around corners & portals)
    const spans: Array<[number, number]> = [];
    let spanStart = -1;
    const zTol = item.kind === 'EXIT' ? 0.18 : 0.08;
    const colDirectMax = state.colDirectMaxDist;
    for (let r = startRay; r <= endRay; r++) {
      const visible = slot
        ? slot.colEnterDist[r] < 900 &&
          transformY >= slot.colEnterDist[r] - 0.06 &&
          transformY < zBuffer[r] + zTol
        : transformY < zBuffer[r] + zTol && transformY <= colDirectMax[r] + 0.06;
      if (visible) {
        if (spanStart === -1) spanStart = r;
      } else if (spanStart !== -1) {
        spans.push([spanStart, r - 1]);
        spanStart = -1;
      }
    }
    if (spanStart !== -1) spans.push([spanStart, endRay]);
    if (spans.length === 0) continue;

    ctx.save();
    ctx.beginPath();
    if (theme.megastructure) {
      for (let s = 0; s < spans.length; s++) {
        const [r0, r1] = spans[s];
        for (let r = r0; r <= r1; r++) {
          const maxY =
            transformY > state.zBufferLowDist[r]
              ? (state.zBufferLowY[r] / BUF_H) * H
              : H;
          if (maxY > 0) ctx.rect(r * stripW, 0, stripW + 0.5, maxY);
        }
      }
    } else if (slot) {
      for (let s = 0; s < spans.length; s++) {
        const [r0, r1] = spans[s];
        for (let r = r0; r <= r1; r++) {
          const cy0 = (slot.colClipTop[r] / BUF_H) * H;
          const cy1 = ((slot.colClipBot[r] + 1) / BUF_H) * H;
          if (cy1 > cy0) ctx.rect(r * stripW, cy0, stripW + 0.5, cy1 - cy0);
        }
      }
    } else {
      for (let s = 0; s < spans.length; s++) {
        const [r0, r1] = spans[s];
        ctx.rect(r0 * stripW, 0, (r1 - r0 + 1) * stripW + 0.5, H);
      }
    }
    ctx.clip();

    let itemFloorH = 0;
    if (floorHGrid) {
      const bgx = ((Math.floor(item.x) % mapW) + mapW) % mapW;
      const bgy = ((Math.floor(item.y) % mapH) + mapH) % mapH;
      itemFloorH = floorHGrid[bgy][bgx];
    }
    const clampedItemH = itemFloorH < -5.5 ? 0 : itemFloorH;
    const floorY = halfH + (item.vEyeZ - clampedItemH) * spriteSize;
    const distFade = Math.max(
      0.22,
      Math.min(1, (1.22 / (1 + transformY * 0.21)) + state.lightningAlpha * 0.32)
    );

    if (item.kind === 'SCENERY') {
      ctx.save();
      ctx.globalAlpha = distFade;

      if (
        item.sceneryKind === 'MEGA_CHAIN' ||
        item.sceneryKind === 'CONDUIT_STACK' ||
        item.sceneryKind === 'SIGNAL_PYLON'
      ) {
        const bank = getMegaPixelSprites();
        const snap = (v: number) => Math.round(v);
        const fogT = Math.min(1, 1 - 1 / (1 + transformY * (theme.megaFogDensity ?? 0.105)));
        const baseTier = fogT < 0.25 ? 0 : fogT < 0.52 ? 1 : fogT < 0.76 ? 2 : 3;

        ctx.globalAlpha = 1;
        ctx.imageSmoothingEnabled = false;

        if (item.sceneryKind === 'MEGA_CHAIN') {
          const linkW = Math.max(4, spriteSize * 0.20);
          const linkH = Math.max(6, linkW * (24 / 14));
          const linkX = snap(screenX - linkW * 0.5);

          if (itemFloorH < -5.5) {
            const startY = snap(floorY);
            let stepUp = 0;
            for (let ly = startY - linkH; ly > -linkH; ly -= linkH) {
              if (ly <= H) {
                const tier = Math.min(3, baseTier + (stepUp > 4 ? 2 : stepUp > 2 ? 1 : 0));
                ctx.drawImage(bank.chainLink[tier], linkX, snap(ly), snap(linkW), snap(linkH));
              }
              stepUp++;
            }
            let stepDn = 0;
            for (let ly = startY; ly < H + linkH; ly += linkH) {
              if (ly + linkH >= 0) {
                const tier = Math.min(3, baseTier + (stepDn > 3 ? 2 : stepDn > 1 ? 1 : 0));
                ctx.drawImage(bank.chainLink[tier], linkX, snap(ly), snap(linkW), snap(linkH));
              }
              stepDn++;
            }
          } else {
            const baseW = Math.max(6, spriteSize * 0.44);
            const baseH = Math.max(4, baseW * 0.5);
            const baseX = snap(screenX - baseW * 0.5);
            const baseY = snap(floorY - baseH * 0.85);
            if (baseY < H && baseY + baseH > 0) {
              ctx.drawImage(bank.chainBase[baseTier], baseX, baseY, snap(baseW), snap(baseH));
            }

            let stepIdx = 0;
            for (let ly = baseY - linkH + 1; ly > -linkH; ly -= linkH) {
              if (ly <= H) {
                const elevBump = stepIdx > 4 ? 2 : stepIdx > 2 ? 1 : 0;
                const tier = Math.min(3, baseTier + elevBump);
                ctx.drawImage(bank.chainLink[tier], linkX, snap(ly), snap(linkW), snap(linkH));
              }
              stepIdx++;
            }
          }
        } else if (item.sceneryKind === 'CONDUIT_STACK') {
          const colW = Math.max(8, spriteSize * 0.50);
          const boxH = Math.max(6, colW * (24 / 28));
          const segH = Math.max(8, colW);
          const colX = snap(screenX - colW * 0.5);
          const boxY = snap(floorY - boxH);
          const maxTopY = Math.max(-segH, snap(floorY - spriteSize * 4.5));

          let segIdx = 0;
          for (let sy = boxY - segH; sy > maxTopY; sy -= segH) {
            if (sy <= H && sy + segH >= 0) {
              const tier = Math.min(3, baseTier + (segIdx > 3 ? 2 : segIdx > 1 ? 1 : 0));
              ctx.drawImage(bank.conduitSeg[tier], colX, snap(sy), snap(colW), snap(segH));
            }
            segIdx++;
          }
          if (boxY < H && boxY + boxH > 0) {
            ctx.drawImage(bank.conduitBase[baseTier], colX, boxY, snap(colW), snap(boxH));
          }
        } else {
          const lit = Math.sin(t * 2.1 + item.x * 1.3 + item.y * 0.7) > -0.15;
          const spr = lit ? bank.pylonOn[baseTier] : bank.pylonOff[baseTier];
          const pyH = Math.max(16, spriteSize * 2.45);
          const pyW = Math.max(6, pyH * (24 / 64));
          ctx.drawImage(spr, snap(screenX - pyW * 0.5), snap(floorY - pyH), snap(pyW), snap(pyH));
        }
      } else {
        // Regular & Post-Boss dungeon props: procedural pixel-art sprites lit by exact dungeon ambient, lantern, point lights & fog
        const props = getDungeonPropSprites();
        const snap = (v: number) => Math.round(v / stripW) * stripW;
        const propFogMix = Math.min(1, 1 - 1 / (1 + transformY * fogDensity));
        const propLanFalloff = lanStrength / (1 + transformY * transformY * 0.16);
        let pLr = baseAmbient + propLanFalloff * lanR + state.lightningAlpha * 0.45;
        let pLg = baseAmbient + propLanFalloff * lanG + state.lightningAlpha * 0.48;
        let pLb = baseAmbient + propLanFalloff * lanB + state.lightningAlpha * 0.55;
        for (let l = 0; l < numLights; l++) {
          const lt = activeLights[l];
          const ldx = item.x - lt.x;
          const ldy = item.y - lt.y;
          const d2 = ldx * ldx + ldy * ldy;
          if (d2 * lt.invRadiusSq < 1) {
            const att = (1 - d2 * lt.invRadiusSq) * lt.intensity;
            pLr += lt.r * att;
            pLg += lt.g * att;
            pLb += lt.b * att;
          }
        }

        ctx.globalAlpha = 1;
        ctx.imageSmoothingEnabled = false;

        if (!item.isSolidScenery && item.sceneryKind !== 'CARD_MONUMENT' && item.sceneryKind !== 'OBS_BOOTH') {
          const rw = Math.max(stripW * 3, snap(spriteSize * 0.44));
          const rh = Math.max(stripW * 2, snap(rw * (16 / 36)));
          drawLitPixelSprite(
            ctx, props.rubble,
            snap(screenX - rw * 0.5), snap(floorY - rh), rw, rh,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
        } else if (item.sceneryKind === 'CARD_MONUMENT' || item.sceneryKind === 'OBS_BOOTH') {
          const bank = getMegaPixelSprites();
          const fogT = Math.min(1, 1 - 1 / (1 + transformY * (theme.megaFogDensity ?? 0.105)));
          const tier = fogT < 0.25 ? 0 : fogT < 0.52 ? 1 : fogT < 0.76 ? 2 : 3;
          if (item.sceneryKind === 'CARD_MONUMENT') {
            const monH = Math.max(stripW * 10, snap(spriteSize * 2.9));
            const monW = Math.max(stripW * 7, snap(monH * (40 / 56)));
            ctx.drawImage(bank.cardMonument[tier], snap(screenX - monW * 0.5), snap(floorY - monH), monW, monH);
          } else {
            const boothH = Math.max(stripW * 8, snap(spriteSize * 1.48));
            const boothW = Math.max(stripW * 9, snap(boothH * (44 / 40)));
            ctx.drawImage(bank.obsBooth[tier], snap(screenX - boothW * 0.5), snap(floorY - boothH), boothW, boothH);
          }
        } else if (item.sceneryKind === 'HEADSTONE') {
          const hh = Math.max(stripW * 6, snap(spriteSize * 0.64));
          const hw = Math.max(stripW * 4, snap(hh * (36 / 50)));
          drawLitPixelSprite(
            ctx, props.headstone,
            snap(screenX - hw * 0.5), snap(floorY - hh), hw, hh,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
        } else if (item.sceneryKind === 'DEAD_TREE') {
          const th = Math.max(stripW * 10, snap(spriteSize * 1.32));
          const tw = Math.max(stripW * 8, snap(th * (64 / 76)));
          drawLitPixelSprite(
            ctx, props.deadTree,
            snap(screenX - tw * 0.5), snap(floorY - th), tw, th,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
        } else if (item.sceneryKind === 'SARCOPHAGUS') {
          const sh = Math.max(stripW * 4, snap(spriteSize * 0.38));
          const sw = Math.max(stripW * 6, snap(sh * (52 / 32)));
          drawLitPixelSprite(
            ctx, props.sarcophagus,
            snap(screenX - sw * 0.5), snap(floorY - sh), sw, sh,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
        } else if (item.sceneryKind === 'BONE_SPIRE') {
          const bh = Math.max(stripW * 8, snap(spriteSize * 0.90));
          const bw = Math.max(stripW * 4, snap(bh * (36 / 64)));
          drawLitPixelSprite(
            ctx, props.boneSpire,
            snap(screenX - bw * 0.5), snap(floorY - bh), bw, bh,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
        } else {
          // Modular Fluted Stone Pillar: scales cleanly from floorY all the way up to the dungeon ceiling
          const ceilScale = theme.openSky ? 1.18 : (theme.wallHeightScale ?? 1.0);
          const totalH = Math.max(stripW * 8, snap(spriteSize * ceilScale) + stripW);
          const pw = Math.max(stripW * 4, snap(spriteSize * 0.36));
          const px = snap(screenX - pw * 0.5);
          const topY = snap(floorY - totalH);
          const capH = Math.max(stripW * 2, snap(pw * 0.5));
          const baseH = capH;
          const shaftTop = topY + capH;
          const shaftH = Math.max(stripW, snap(floorY - baseH - shaftTop) + stripW);

          drawLitPixelSprite(
            ctx, props.pillarShaft,
            px, shaftTop, pw, shaftH,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
          drawLitPixelSprite(
            ctx, props.pillarCap,
            px, topY, pw, capH,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
          drawLitPixelSprite(
            ctx, props.pillarBase,
            px, snap(floorY - baseH), pw, baseH,
            pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
          );
        }
      }
      ctx.restore();
    } else if (item.kind === 'SHRINE' && item.shrine) {
      // Pixel-art altar brazier: baked sprite lit by the scene, same pipeline as the pillars
      const isSpent = usedShrineIds.has(item.shrine.id);
      const isWayfinder = item.shrine.kind === 'WAYFINDER_BRAZIER';
      const snap = (v: number) => Math.round(v / stripW) * stripW;
      const shrineBank = getShrineSprites(theme, isWayfinder);
      const shrineFrame = ((Math.floor(t * 7 + item.x * 3.1 + item.y * 1.7) % 3) + 3) % 3;
      const shrineSpr = isSpent ? shrineBank.spent : shrineBank.frames[shrineFrame];
      const propFogMix = Math.min(1, 1 - 1 / (1 + transformY * fogDensity));
      const propLanFalloff = lanStrength / (1 + transformY * transformY * 0.16);
      let pLr = baseAmbient + propLanFalloff * lanR + state.lightningAlpha * 0.45;
      let pLg = baseAmbient + propLanFalloff * lanG + state.lightningAlpha * 0.48;
      let pLb = baseAmbient + propLanFalloff * lanB + state.lightningAlpha * 0.55;
      for (let l = 0; l < numLights; l++) {
        const lt = activeLights[l];
        const ldx = item.x - lt.x;
        const ldy = item.y - lt.y;
        const d2 = ldx * ldx + ldy * ldy;
        if (d2 * lt.invRadiusSq < 1) {
          const att = (1 - d2 * lt.invRadiusSq) * lt.intensity;
          pLr += lt.r * att;
          pLg += lt.g * att;
          pLb += lt.b * att;
        }
      }
      ctx.globalAlpha = 1;
      ctx.imageSmoothingEnabled = false;
      const ph = Math.max(stripW * 8, snap(spriteSize * 0.64));
      const pw = Math.max(stripW * 5, snap(ph * (24 / 40)));
      // blocky contact shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(snap(screenX - pw * 0.6), snap(floorY - stripW), snap(pw * 1.2), stripW * 2);
      drawLitPixelSprite(
        ctx, shrineSpr,
        snap(screenX - pw * 0.5), snap(floorY - ph), pw, ph,
        pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
      );
    } else if (item.kind === 'EXIT' && theme.megastructure) {
      const bank = getMegaPixelSprites();
      const snap = (v: number) => Math.round(v / stripW) * stripW;
      const fogT = Math.min(1, 1 - 1 / (1 + transformY * (theme.megaFogDensity ?? 0.105)));
      const tier = fogT < 0.25 ? 0 : fogT < 0.52 ? 1 : fogT < 0.76 ? 2 : 3;
      const ledOn = Math.sin(t * 3.1) > -0.15;
      const spr = ledOn ? bank.bulkheadA[tier] : bank.bulkheadB[tier];

      const doorH = Math.max(stripW * 8, snap(spriteSize * 1.24));
      const doorW = Math.max(stripW * 6, snap(doorH * (48 / 60)));
      const dx = snap(screenX - doorW * 0.5);
      const dy = snap(floorY - doorH);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      // Crisp stepped pixel light spill on concrete deck ahead of parted blast seam
      const spillW = snap(doorW * 0.52);
      const spillH = Math.max(stripW, snap(doorH * 0.08));
      ctx.fillStyle = `rgba(164, 192, 222, ${(0.18 * (1 - fogT * 0.7)).toFixed(2)})`;
      ctx.fillRect(snap(screenX - spillW * 0.5), snap(floorY - spillH * 0.3), spillW, spillH);
      ctx.fillStyle = `rgba(206, 226, 246, ${(0.28 * (1 - fogT * 0.7)).toFixed(2)})`;
      ctx.fillRect(snap(screenX - spillW * 0.22), snap(floorY - spillH * 0.2), snap(spillW * 0.44), Math.max(stripW, snap(spillH * 0.55)));

      ctx.drawImage(spr, dx, dy, doorW, doorH);
      ctx.restore();
    } else if (item.kind === 'EXIT') {
      // Pixel-art exit arch with an animated swirling portal, coloured from the room theme
      const snap = (v: number) => Math.round(v / stripW) * stripW;
      const exitFrames = getExitSprites(theme);
      const exitSpr = exitFrames[((Math.floor(t * 5) % 4) + 4) % 4];
      const propFogMix = Math.min(1, 1 - 1 / (1 + transformY * fogDensity));
      const propLanFalloff = lanStrength / (1 + transformY * transformY * 0.16);
      let pLr = baseAmbient + propLanFalloff * lanR + state.lightningAlpha * 0.45;
      let pLg = baseAmbient + propLanFalloff * lanG + state.lightningAlpha * 0.48;
      let pLb = baseAmbient + propLanFalloff * lanB + state.lightningAlpha * 0.55;
      for (let l = 0; l < numLights; l++) {
        const lt = activeLights[l];
        const ldx = item.x - lt.x;
        const ldy = item.y - lt.y;
        const d2 = ldx * ldx + ldy * ldy;
        if (d2 * lt.invRadiusSq < 1) {
          const att = (1 - d2 * lt.invRadiusSq) * lt.intensity;
          pLr += lt.r * att;
          pLg += lt.g * att;
          pLb += lt.b * att;
        }
      }
      ctx.globalAlpha = 1;
      ctx.imageSmoothingEnabled = false;
      const ah = Math.max(stripW * 12, snap(spriteSize * 0.98));
      const aw = Math.max(stripW * 9, snap(ah * (44 / 58)));
      drawLitPixelSprite(
        ctx, exitSpr,
        snap(screenX - aw * 0.5), snap(floorY - ah), aw, ah,
        pLr, pLg, pLb, propFogMix, fogR, fogG, fogB
      );
    } else if (item.kind === 'STALKER' && stalker) {
      const bank = getMegaPixelSprites();
      const snap = (v: number) => Math.round(v);
      const fogT = Math.min(1, 1 - 1 / (1 + transformY * (theme.megaFogDensity ?? 0.105)));
      const tier = fogT < 0.22 ? 0 : fogT < 0.48 ? 1 : fogT < 0.74 ? 2 : 3;
      const isAlert = stalker.phase === 'FROZEN' || stalker.phase === 'CHASE';
      const spr = isAlert ? bank.stalkerAlert[tier] : bank.stalkerIdle[tier];

      const stH = Math.max(18, spriteSize * 1.92);
      const stW = Math.max(8, stH * (32 / 72));

      ctx.save();
      ctx.globalAlpha = 1;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snap(screenX - stW * 0.5), snap(floorY - stH), snap(stW), snap(stH));
      ctx.restore();
    } else if (item.kind === 'ENTITY' && item.entity) {
      const url = getCardArtUrl(item.entity.card);
      const img = url ? spriteCache.get(url) : undefined;
      const bob = Math.sin(t * 2.8 + item.x * 1.7 + item.y) * (spriteSize * 0.026);
      const pedH = spriteSize * 0.13;
      const pedW = spriteSize * 0.48;
      const maxH = spriteSize * 0.72;
      const maxW = spriteSize * 0.96;
      let spriteW = maxH;
      let spriteH = maxH;
      if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
        const aspect = img.naturalWidth / img.naturalHeight;
        if (aspect >= 1) {
          spriteW = Math.min(maxW, maxH * aspect);
          spriteH = spriteW / aspect;
        } else {
          spriteH = maxH;
          spriteW = maxH * aspect;
        }
      }
      const drawX = screenX - spriteW * 0.5;
      const drawY = floorY - pedH - spriteH + bob;

      ctx.save();
      ctx.globalAlpha = distFade;

      // Grounded shadow & carved obsidian reliquary plinth
      ctx.fillStyle = 'rgba(0,0,0,0.72)';
      ctx.beginPath();
      ctx.ellipse(screenX, floorY, pedW * 0.62, Math.max(2, pedH * 0.4), 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#181516';
      ctx.fillRect(screenX - pedW * 0.5, floorY - pedH, pedW, pedH);
      ctx.strokeStyle = item.entity.featured ? '#fbbf24' : theme.accentSoft;
      ctx.lineWidth = Math.max(1, 2 / transformY);
      ctx.strokeRect(screenX - pedW * 0.5, floorY - pedH, pedW, pedH);

      // Soft occult aura behind creature sprite
      const aura = ctx.createRadialGradient(
        screenX,
        drawY + spriteH * 0.52,
        spriteW * 0.05,
        screenX,
        drawY + spriteH * 0.52,
        spriteW * 0.56
      );
      aura.addColorStop(
        0,
        item.entity.featured
          ? 'rgba(251, 191, 36, 0.34)'
          : `rgba(${theme.portalGlowRgb}, 0.24)`
      );
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(screenX, drawY + spriteH * 0.52, spriteW * 0.56, 0, Math.PI * 2);
      ctx.fill();

      if (img && img.complete && img.naturalWidth > 0) {
        ctx.imageSmoothingEnabled = true; // fine-grained art: unsmoothed it shimmers when drawn small
        ctx.drawImage(img, drawX, drawY, spriteW, spriteH);
      } else {
        ctx.fillStyle = '#303030';
        ctx.fillRect(drawX + spriteW * 0.25, drawY + spriteH * 0.15, spriteW * 0.5, spriteH * 0.75);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // ==========================================================================
  // PASS 4A: AMBIENT ATMOSPHERIC PARTICLES (Motes / Spores / Storm Rain / Ash)
  // ==========================================================================
  ctx.save();
  const particleStep = liteMode ? 2 : 1;
  if (theme.biome === 'CEMETERY') {
    ctx.strokeStyle = '#bad2f0';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < state.particles.length; i += particleStep) {
      const p = state.particles[i];
      p.x -= dt * 110 + angleDelta * 460;
      p.y += dt * 440;
      if (p.y > H + 20) {
        p.y = -20;
        p.x = hash2d(i, Math.floor(t * 10), 99) * (W + 180);
      }
      if (p.x < -40) p.x += W + 80;
      if (p.x > W + 40) p.x -= W + 80;

      ctx.globalAlpha = p.alpha * 0.42;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - 5, p.y + 18);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = theme.megastructure
      ? '#a4b2c4'
      : theme.biome === 'FOREST'
        ? '#6ee7b7'
        : theme.biome === 'FLESH'
          ? '#fb7185'
          : `rgb(${theme.flameRgb})`;
    const alphaScale = theme.megastructure
      ? 0.38
      : theme.biome === 'FOREST'
        ? 0.72
        : theme.biome === 'FLESH'
          ? 0.65
          : 0.55;
    for (let i = 0; i < state.particles.length; i += particleStep) {
      const p = state.particles[i];
      p.x += (p.vx + Math.sin(t + p.phase) * 10) * dt - angleDelta * 520;
      p.y += p.vy * dt;
      if (p.y < -12) p.y = H + 12;
      if (p.y > H + 12) p.y = -12;
      if (p.x < -12) p.x += W + 24;
      if (p.x > W + 12) p.x -= W + 24;

      const pulse = 0.55 + 0.45 * Math.sin(t * 2.4 + p.phase);
      ctx.globalAlpha = p.alpha * pulse * alphaScale;
      if (theme.megastructure) {
        const pxX = Math.round(p.x / stripW) * stripW;
        const pxY = Math.round(p.y / stripW) * stripW;
        const pxSz = Math.max(stripW, Math.round(p.size / stripW) * stripW);
        ctx.fillRect(pxX, pxY, pxSz, pxSz);
      } else {
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
    }
  }
  ctx.restore();

  // Remote Co-op Operative Callsigns
  if (fc.nachtCoopPlayers && fc.nachtCoopPlayers.length > 0) {
    const Wpx = ctx.canvas.width;
    const Hpx = ctx.canvas.height;
    const camFloor = camX < 32 ? 1 : 2;
    const invDetLbl = 1.0 / (planeX * dirY - dirX * planeY);
    const horizPx = (((fc as any).horizonY as number | undefined) ?? BUF_H * 0.5) * (Hpx / BUF_H);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    for (const cp of fc.nachtCoopPlayers) {
      if (layout.id === 'mega-nacht-test' && (cp.x < 32 ? 1 : 2) !== camFloor) continue;
      const rx = wrapRel(cp.x - camX, mapW, theme.wrapAround);
      const ry = wrapRel(cp.y - camY, mapH, theme.wrapAround);
      const ty = invDetLbl * (-planeY * rx + planeX * ry);
      if (ty <= 0.3 || ty > 28) continue;
      const tx = invDetLbl * (dirY * rx - dirX * ry);
      const sx = Wpx * 0.5 * (1 + tx / ty);
      if (sx < -40 || sx > Wpx + 40) continue;
      const zCol = Math.max(0, Math.min(BUF_W - 1, Math.floor((sx / Wpx) * BUF_W)));
      if (ty > state.zBuffer[zCol] + 0.45) continue;
      const labelY = horizPx - (Hpx / ty) * (cp.downed ? 0.02 : 0.46);
      const hpFrac = cp.maxHp > 0 ? Math.max(0, Math.min(1, cp.hp / cp.maxHp)) : 0;
      const barW = Math.max(34, Math.min(72, 130 / ty));
      const barH = 4;
      ctx.font = 'bold 11px monospace';
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillText(cp.downed ? `${cp.name} [DOWN]` : cp.name, sx + 1, labelY - 6 + 1);
      ctx.fillStyle = cp.downed ? '#f87171' : cp.color || '#38bdf8';
      ctx.fillText(cp.downed ? `${cp.name} [DOWN]` : cp.name, sx, labelY - 6);
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(sx - barW * 0.5 - 1, labelY - 4, barW + 2, barH + 2);
      ctx.fillStyle = cp.downed ? '#ef4444' : hpFrac > 0.4 ? '#34d399' : '#f59e0b';
      ctx.fillRect(sx - barW * 0.5, labelY - 3, barW * hpFrac, barH);
    }
    ctx.restore();
  }

  // Close camera roll transform before vignette & diegetic handheld lantern
  ctx.restore();
}
