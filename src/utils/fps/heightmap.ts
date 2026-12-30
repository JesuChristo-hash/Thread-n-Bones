import { isSolidDungeonTile } from '../../data/dungeonLayouts';
import { drawLookCeil, drawLookFloor, drawLookPit } from '../fpsMegaLook';
import { hash2d } from '../fpsTextures';
import { applyPortalX, applyPortalY, rotateVecX, rotateVecY } from '../portalMath';
import { BAYER_4X4, getCellCeilH, getCellCeilTop, getCellFloorH, packRgba } from './buffer';
import {
  S03_MAX_SEGS,
  drawSector03HelixColumn,
  getSector03RingH0,
  isSector03RingCell,
  s03SegEnt,
  s03SegExt,
  s03SegH0,
  s03SegSide,
} from './helix';
import { NO_LIGHTS, getCachedLayer, getFrameLook, getLayerLightsForFrameModule, registerPortalViewColumn } from './layers';
import { beamLooks, compositeBarricadeSlats, compositeHeightmapBeams } from './overlays';
import {
  drawHeightmapCeilDropSpan,
  drawHeightmapCeilSpan,
  drawHeightmapFloorSpan,
  drawHeightmapRiserSpan,
  drawHeightmapWallSpan,
} from './spans';
import type { FramePassContext } from './types';

export function renderHeightmapDda(fc: FramePassContext): void {
  const {
    state,
    grid,
    layout,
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
    lanX,
    lanY,
    fogR,
    fogG,
    fogB,
    activeBaseKey,
    baseCompiledPortals,
    activeLights,
    maxDdaSteps,
    floorHGrid,
  } = fc;
  if (!floorHGrid) return;

  const isSector03Helix = layout.id === 'megastructure-03';
  const floorTex = texSet.floor;
  const ceilHGrid = layout.ceilH || null;
  const ceilTopGrid = layout.ceilTopH || null;
  const wallHGrid = layout.wallH || null;
  const soffitTex = texSet.soffit || texSet.wallA;
  const baseLayerKey = activeBaseKey;
  const baseActiveLights = activeLights;
  const baseLook = fc.look;

  const pitFogR = (fogR * 0.52) | 0;
  const pitFogG = (fogG * 0.55) | 0;
  const pitFogB = (fogB * 0.62) | 0;
  const {
    zBufferLowDist,
    zBufferLowY,
    depthBuf,
    colDirectMaxDist,
    colDirectPortalTop,
    colDirectPortalBot,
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
    branchStack,
  } = state;
  depthBuf.fill(999);

  for (let i = 0; i < BUF_W; i++) {
    const cameraX = (2 * i) * invBufW - 1;
    const initRayDirX = dirX + planeX * cameraX;
    const initRayDirY = dirY + planeY * cameraX;

    let mapX = Math.floor(camX);
    let mapY = Math.floor(camY);
    let curLayerId = baseLayerKey;
    let curGrid = grid;
    let curFloorHGrid = floorHGrid;
    let curCeilHGrid = ceilHGrid;
    let curCeilTopGrid = ceilTopGrid;
    let curWallHGrid = wallHGrid;
    let curPortals = baseCompiledPortals;
    let curLights = baseActiveLights;
    let curCamX = camX;
    let curCamY = camY;
    let curRayDirX = initRayDirX;
    let curRayDirY = initRayDirY;
    let curLanX = lanX;
    let curLanY = lanY;
    let curEyeZ = eyeZ;
    let curLook = baseLook;
    let portalBounces = 0;

    let vCamX = camX;
    let vCamY = camY;
    let vDirX = dirX;
    let vDirY = dirY;
    let vPlaneX = planeX;
    let vPlaneY = planeY;
    let vEyeZ = eyeZ;
    let viewKey = '';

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

    let yClipTop = 0;
    let yClipBottom = BUF_H - 1;
    let s03SegCount = 0;
    let s03OpenSeg = -1;
    let s03PrevRingH = -1.0;
    const startWx = ((mapX % mapW) + mapW) % mapW;
    const startWy = ((mapY % mapH) + mapH) % mapH;
    const startIsS03Ring = isSector03Helix && isSector03RingCell(startWx, startWy, curFloorHGrid);
    if (startIsS03Ring) {
      s03SegSide[0] = -1;
      s03SegEnt[0] = 0.08;
      s03SegExt[0] = 48;
      s03SegH0[0] = getSector03RingH0(startWx, startWy);
      s03PrevRingH = getCellFloorH(curFloorHGrid, startWx, startWy, mapW, mapH);
      s03SegCount = 1;
      s03OpenSeg = 0;
    }
    let curH = startIsS03Ring ? -14.0 : getCellFloorH(curFloorHGrid, mapX, mapY, mapW, mapH);
    let curCeilH = getCellCeilH(curCeilHGrid, mapX, mapY, mapW, mapH);
    let curCeilTop = getCellCeilTop(curCeilTopGrid, mapX, mapY, mapW, mapH);
      let hitWallDist = 48;
      let isPrimaryBranch = true;
      let drawAbyss = true;
      zBufferLowDist[i] = 999;
      zBufferLowY[i] = BUF_H;

      let beamCount = 0;
      let openBeamIdx = -1;
      let slatCount = 0;
      if (curCeilH < 50 && curCeilTop < 50) {
        beamEnter[0] = 0.08;
        beamExit[0] = 48;
        beamCeilH[0] = curCeilH;
        beamTopH[0] = curCeilTop;
        beamClipTop[0] = 0;
        beamClipBot[0] = BUF_H - 1;
        beamInside[0] = 1;
        beamEyeZ[0] = curEyeZ;
        beamCamX[0] = curCamX;
        beamCamY[0] = curCamY;
        beamDirX[0] = curRayDirX;
        beamDirY[0] = curRayDirY;
        beamLooks[0] = curLook;
        beamCount = 1;
        openBeamIdx = 0;
      }

      branchStack.length = 0;
      let guard = 0;

      while (true) {
        while (guard < maxDdaSteps && yClipTop <= yClipBottom) {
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

          if (s03OpenSeg !== -1) {
            s03SegExt[s03OpenSeg] = nextDist;
            s03OpenSeg = -1;
          }

          let mayCrossPortal = false;
          let checkAxis: 'X' | 'Y' = 'X';
          let checkDir = 0;
          let planeCoord = 0;
          if (curPortals.length > 0 && portalBounces < 4) {
            checkAxis = side === 0 ? 'X' : 'Y';
            checkDir = side === 0 ? stepX : stepY;
            planeCoord = side === 0 ? (stepX > 0 ? mapX : mapX + 1) : (stepY > 0 ? mapY : mapY + 1);
            for (let pi = 0; pi < curPortals.length; pi++) {
              const pl = curPortals[pi].src;
              if (pl.axis === checkAxis && pl.dir === checkDir && planeCoord === pl.coord) {
                mayCrossPortal = true;
                break;
              }
            }
          }

          let deferFloor = false;
          let deferCeil = false;
          if (
            !isSector03Helix &&
            !mayCrossPortal &&
            guard < maxDdaSteps &&
            (theme.wrapAround || (mapX >= 0 && mapX < mapW && mapY >= 0 && mapY < mapH))
          ) {
            const pwx = ((mapX % mapW) + mapW) % mapW;
            const pwy = ((mapY % mapH) + mapH) % mapH;
            if (!isSolidDungeonTile(curGrid[pwy][pwx])) {
              const pH = getCellFloorH(curFloorHGrid, pwx, pwy, mapW, mapH);
              const pCh = getCellCeilH(curCeilHGrid, pwx, pwy, mapW, mapH);
              const pCth = getCellCeilTop(curCeilTopGrid, pwx, pwy, mapW, mapH);
              deferFloor = Math.abs(pH - curH) < 0.001;
              deferCeil =
                Math.abs(pCh - curCeilH) < 0.001 &&
                (pCth >= 50) === (curCeilTop >= 50);
            }
          }

          if (deferFloor && deferCeil) {
            continue;
          }

          const useLm = curLayerId === baseLayerKey && fc.staticLmR !== null;
          const spanLights = curLook
            ? curLayerId === baseLayerKey
              ? fc.dynOnlyLights
              : NO_LIGHTS
            : useLm
              ? fc.dynOnlyLights
              : curLights;

          // 1. Draw walkable floor span of the cell we are exiting (curH, pre-portal transform!)
          if (!deferFloor && curH > -5.5 && curEyeZ > curH + 0.01) {
            const yFar = Math.floor(halfHBuf + ((curEyeZ - curH) * fc.projH) / nextDist);
            const yTop = Math.max(yClipTop, Math.ceil(halfHBuf) + 1, yFar);
            if (yTop <= yClipBottom) {
              if (curLook) {
                drawLookFloor(
                  fc,
                  curLook,
                  floorTex,
                  i,
                  yTop,
                  yClipBottom,
                  curH,
                  curEyeZ,
                  curCamX,
                  curCamY,
                  curRayDirX,
                  curRayDirY,
                  curLanX,
                  curLanY,
                  spanLights,
                  curFloorHGrid
                );
              } else {
                drawHeightmapFloorSpan(
                  fc,
                  floorTex,
                  i,
                  yTop,
                  yClipBottom,
                  curH,
                  curEyeZ,
                  curCamX,
                  curCamY,
                  curRayDirX,
                  curRayDirY,
                  curLanX,
                  curLanY,
                  spanLights,
                  useLm,
                  curFloorHGrid
                );
              }
              yClipBottom = yTop - 1;
            }
          }

          // 2. Draw enclosed ceiling soffit of cell we are exiting (when ceilTopH >= 50)
          if (!deferCeil && curCeilH < 50 && curCeilTop >= 50 && curCeilH > curEyeZ + 0.01 && yClipTop <= yClipBottom) {
            const yCeilFar = Math.ceil(halfHBuf + ((curEyeZ - curCeilH) * fc.projH) / nextDist);
            const yCeilBot = Math.min(yClipBottom, Math.floor(halfHBuf) - 1, yCeilFar);
            if (yClipTop <= yCeilBot) {
              if (curLook) {
                drawLookCeil(
                  fc,
                  curLook,
                  soffitTex,
                  i,
                  yClipTop,
                  yCeilBot,
                  curCeilH,
                  curEyeZ,
                  curCamX,
                  curCamY,
                  curRayDirX,
                  curRayDirY,
                  curLanX,
                  curLanY,
                  spanLights
                );
              } else {
                drawHeightmapCeilSpan(
                  fc,
                  soffitTex,
                  i,
                  yClipTop,
                  yCeilBot,
                  curCeilH,
                  curEyeZ,
                  curCamX,
                  curCamY,
                  curRayDirX,
                  curRayDirY,
                  curLanX,
                  curLanY,
                  spanLights,
                  useLm,
                  curFloorHGrid
                );
              }
              yClipTop = yCeilBot + 1;
            }
          }

          if (yClipTop > yClipBottom) break;

          // 3. Visual non-Euclidean rigid portal intercept
          let portalWarped = false;
          if (mayCrossPortal) {
            const hitX = curCamX + curRayDirX * nextDist;
            const hitY = curCamY + curRayDirY * nextDist;
            const hitSpan = side === 0 ? hitY : hitX;
            for (let pi = 0; pi < curPortals.length; pi++) {
              const vp = curPortals[pi];
              const pl = vp.src;
              if (
                pl.axis === checkAxis &&
                pl.dir === checkDir &&
                planeCoord === pl.coord &&
                hitSpan >= pl.minSpan - 1e-4 &&
                hitSpan <= pl.maxSpan + 1e-4
              ) {
                let wTop = yClipTop;
                let wBot = yClipBottom;
                if (pl.apertureMaxZ !== undefined) {
                  const yApTop = Math.floor(halfHBuf + ((curEyeZ - pl.apertureMaxZ) * fc.projH) / nextDist);
                  if (yApTop > wTop) wTop = yApTop;
                }
                if (pl.apertureMinZ !== undefined) {
                  const yApBot = Math.floor(halfHBuf + ((curEyeZ - pl.apertureMinZ) * fc.projH) / nextDist);
                  if (yApBot < wBot) wBot = yApBot;
                }
                if (wTop > wBot) break;

                // Preserve un-portaled vertical rays (over roof or under elevated doorway) in source world
                if (branchStack.length < 2) {
                  const ux = ((mapX % mapW) + mapW) % mapW;
                  const uy = ((mapY % mapH) + mapH) % mapH;
                  const uCell = curGrid[uy][ux];
                  if (!isSolidDungeonTile(uCell)) {
                    const uH = getCellFloorH(curFloorHGrid, ux, uy, mapW, mapH);
                    const uCh = getCellCeilH(curCeilHGrid, ux, uy, mapW, mapH);
                    const uCth = getCellCeilTop(curCeilTopGrid, ux, uy, mapW, mapH);
                    if (yClipTop < wTop) {
                      let upperClipBot = wTop - 1;
                      if (uCh < 50 && uCth >= 50 && uCh < curCeilH - 0.01) {
                        const topRefH = curCeilH < 50 ? curCeilH : theme.wallHeightScale;
                        const yDropTop = Math.max(
                          yClipTop,
                          Math.floor(halfHBuf + ((curEyeZ - topRefH) * fc.projH) / nextDist)
                        );
                        const yDropBot = Math.min(
                          upperClipBot,
                          Math.floor(halfHBuf + ((curEyeZ - uCh) * fc.projH) / nextDist)
                        );
                        if (yDropTop <= yDropBot) {
                          drawHeightmapCeilDropSpan(
                            fc,
                            i,
                            side,
                            nextDist,
                            yDropTop,
                            yDropBot,
                            curEyeZ,
                            curCamX,
                            curCamY,
                            curRayDirX,
                            curRayDirY,
                            curLook,
                            curLanX,
                            curLanY,
                            spanLights
                          );
                          upperClipBot = yDropTop - 1;
                        }
                        // Enclosed ceiling (uCth >= 50) has no over-roof view; pixels above topRefH are open sky.
                        upperClipBot = yClipTop - 1;
                      }
                      if (yClipTop <= upperClipBot) {
                      branchStack.push({
                        mapX,
                        mapY,
                        stepX,
                        stepY,
                        deltaDistX,
                        deltaDistY,
                        sideDistX,
                        sideDistY,
                        curLayerId,
                        curGrid,
                        curFloorHGrid,
                        curCeilHGrid,
                        curCeilTopGrid,
                        curWallHGrid,
                        curPortals,
                        curLights,
                        curCamX,
                        curCamY,
                        curRayDirX,
                        curRayDirY,
                        curLanX,
                        curLanY,
                        curEyeZ,
                        curH: uH,
                        curCeilH: uCh,
                        curCeilTop: uCth,
                        yClipTop,
                        yClipBottom: upperClipBot,
                        portalBounces,
                        guard,
                        vCamX,
                        vCamY,
                        vDirX,
                        vDirY,
                        vPlaneX,
                        vPlaneY,
                        vEyeZ,
                        viewKey,
                        drawAbyss: false,
                      });
                      }
                    }
                    if (yClipBottom > wBot && branchStack.length < 2) {
                      branchStack.push({
                        mapX,
                        mapY,
                        stepX,
                        stepY,
                        deltaDistX,
                        deltaDistY,
                        sideDistX,
                        sideDistY,
                        curLayerId,
                        curGrid,
                        curFloorHGrid,
                        curCeilHGrid,
                        curCeilTopGrid,
                        curWallHGrid,
                        curPortals,
                        curLights,
                        curCamX,
                        curCamY,
                        curRayDirX,
                        curRayDirY,
                        curLanX,
                        curLanY,
                        curEyeZ,
                        curH: uH,
                        curCeilH: uCh,
                        curCeilTop: uCth,
                        yClipTop: wBot + 1,
                        yClipBottom,
                        portalBounces,
                        guard,
                        vCamX,
                        vCamY,
                        vDirX,
                        vDirY,
                        vPlaneX,
                        vPlaneY,
                        vEyeZ,
                        viewKey,
                        drawAbyss: false,
                      });
                    }
                  }
                }

                if (openBeamIdx !== -1) {
                  beamExit[openBeamIdx] = nextDist;
                  openBeamIdx = -1;
                }
                if (portalBounces === 0 && nextDist < colDirectMaxDist[i]) {
                  colDirectMaxDist[i] = nextDist;
                  colDirectPortalTop[i] = wTop;
                  colDirectPortalBot[i] = wBot;
                }
                yClipTop = wTop;
                yClipBottom = wBot;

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
                curLanX = curCamX;
                curLanY = curCamY;
                curEyeZ += tr.offsetZ;
                curH += tr.offsetZ;
                if (curCeilH < 50) curCeilH += tr.offsetZ;
                if (curCeilTop < 50) curCeilTop += tr.offsetZ;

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

                const tEntry = getCachedLayer(state, activeBaseKey, vp.targetLayerId);
                if (tEntry) {
                  curLayerId = tEntry.layerId;
                  if (tEntry.layerId === activeBaseKey || tEntry.layerId === '__base') {
                    curGrid = grid;
                    curFloorHGrid = floorHGrid;
                    curCeilHGrid = ceilHGrid;
                    curCeilTopGrid = ceilTopGrid;
                    curWallHGrid = wallHGrid;
                  } else if (tEntry.layer) {
                    curGrid = tEntry.layer.grid;
                    curFloorHGrid = tEntry.layer.floorH || curFloorHGrid;
                    curCeilHGrid = tEntry.layer.ceilH || null;
                    curCeilTopGrid = tEntry.layer.ceilTopH || null;
                    curWallHGrid = tEntry.layer.wallH || null;
                  }
                  curPortals = tEntry.compiledPortals;
                  curLook = getFrameLook(fc, tEntry.layerId);
                  curLights = getLayerLightsForFrameModule(fc, tEntry.layerId, curCamX, curCamY);
                }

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
                viewKey = viewKey ? `${viewKey}>${vp.swap.id}@${curLayerId}` : `${vp.swap.id}@${curLayerId}`;
                registerPortalViewColumn(
                  state,
                  BUF_W,
                  BUF_H,
                  viewKey,
                  curLayerId,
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
                  wTop,
                  wBot
                );
                portalBounces++;
                portalWarped = true;
                break;
              }
            }
          }

          if (!theme.wrapAround && (mapX < 0 || mapX >= mapW || mapY < 0 || mapY >= mapH)) {
            if (openBeamIdx !== -1) {
              beamExit[openBeamIdx] = nextDist;
              openBeamIdx = -1;
            }
            break;
          }

          const wx = ((mapX % mapW) + mapW) % mapW;
          const wy = ((mapY % mapH) + mapH) % mapH;
          const cell = curGrid[wy][wx];

          // 4. Solid wall (1=monolith, 4=bulkhead, 5=obsWindow, 6=terminal, 7=relic, 8=stencil, 9=descent)
          if (isSolidDungeonTile(cell)) {
            if (openBeamIdx !== -1) {
              beamExit[openBeamIdx] = nextDist;
              openBeamIdx = -1;
            }
            if (cell === 15) {
              const SILL_H = 0.44;
              const LINTEL_H = 1.85;
              const ySillTopF = halfHBuf + ((curEyeZ - SILL_H) * fc.projH) / nextDist;
              if (SILL_H > curH + 0.01) {
                const sillStart = Math.max(yClipTop, Math.floor(ySillTopF));
                const sillEnd = Math.min(BUF_H - 1, yClipBottom);
                if (sillStart <= sillEnd) {
                  drawHeightmapWallSpan(
                    fc,
                    i,
                    wx,
                    wy,
                    1,
                    side,
                    nextDist,
                    sillStart,
                    sillEnd,
                    SILL_H,
                    curH,
                    curEyeZ,
                    curCamX,
                    curCamY,
                    curRayDirX,
                    curRayDirY,
                    curLanX,
                    curLanY,
                    spanLights,
                    useLm,
                    curLook
                  );
                }
                if (nextDist < zBufferLowDist[i]) {
                  zBufferLowDist[i] = nextDist;
                  zBufferLowY[i] = Math.max(0, Math.floor(ySillTopF));
                }
                yClipBottom = Math.min(yClipBottom, Math.floor(ySillTopF) - 1);
              }
              const topRefH = curCeilH < 50 ? curCeilH : theme.wallHeightScale;
              if (topRefH > LINTEL_H + 0.01 && yClipTop <= yClipBottom) {
                const yDropTop = Math.max(
                  yClipTop,
                  Math.floor(halfHBuf + ((curEyeZ - topRefH) * fc.projH) / nextDist)
                );
                const yDropBot = Math.min(
                  yClipBottom,
                  Math.floor(halfHBuf + ((curEyeZ - LINTEL_H) * fc.projH) / nextDist)
                );
                if (yDropTop <= yDropBot) {
                  drawHeightmapCeilDropSpan(
                    fc,
                    i,
                    side,
                    nextDist,
                    yDropTop,
                    yDropBot,
                    curEyeZ,
                    curCamX,
                    curCamY,
                    curRayDirX,
                    curRayDirY,
                    curLook,
                    curLanX,
                    curLanY,
                    spanLights
                  );
                  yClipTop = Math.min(yClipBottom + 1, yDropBot + 1);
                }
              }
              const planks = Math.max(
                0,
                Math.min(4, Math.round(curWallHGrid ? (curWallHGrid[wy]?.[wx] ?? 0) : 0))
              );
              if (slatCount < 4 && yClipTop <= yClipBottom) {
                let sWallX =
                  side === 0
                    ? curCamY + nextDist * curRayDirY
                    : curCamX + nextDist * curRayDirX;
                sWallX -= Math.floor(sWallX);
                const sideShade = side === 1 ? 0.78 : 1.0;
                const worldHitX = curCamX + curRayDirX * nextDist;
                const worldHitY = curCamY + curRayDirY * nextDist;
                const lanDx = worldHitX - curLanX;
                const lanDy = worldHitY - curLanY;
                const lanAtt = fc.lanStrength / (1 + (lanDx * lanDx + lanDy * lanDy) * 0.17);
                let slr = (fc.baseAmbient + lanAtt * fc.lanR) * sideShade;
                let slg = (fc.baseAmbient + lanAtt * fc.lanG) * sideShade;
                let slb = (fc.baseAmbient + lanAtt * fc.lanB) * sideShade;
                const aIdxW = nextDist <= 0 ? 0 : nextDist >= 47.9375 ? 767 : (nextDist * 16) | 0;
                const sFog = state.acuityFogLut[aIdxW];
                if (sFog < 0.92) {
                  if (useLm && fc.staticLmR && fc.staticLmG && fc.staticLmB) {
                    const lx = Math.max(0, Math.min(fc.staticLmW - 1, ((worldHitX - curRayDirX * 0.05) * 2) | 0));
                    const ly = Math.max(0, Math.min(fc.staticLmH - 1, ((worldHitY - curRayDirY * 0.05) * 2) | 0));
                    const lIdx = ly * fc.staticLmW + lx;
                    slr += fc.staticLmR[lIdx] * sideShade;
                    slg += fc.staticLmG[lIdx] * sideShade;
                    slb += fc.staticLmB[lIdx] * sideShade;
                  }
                  for (let l = 0; l < spanLights.length; l++) {
                    const lt = spanLights[l];
                    const ldx = worldHitX - lt.x;
                    const ldy = worldHitY - lt.y;
                    const d2 = ldx * ldx + ldy * ldy;
                    if (d2 * lt.invRadiusSq < 1) {
                      const att = (1 - d2 * lt.invRadiusSq) * lt.intensity * sideShade;
                      slr += lt.r * att;
                      slg += lt.g * att;
                      slb += lt.b * att;
                    }
                  }
                }
                state.slatDist[slatCount] = nextDist;
                state.slatWallX[slatCount] = sWallX;
                state.slatPlanks[slatCount] = planks;
                state.slatEyeZ[slatCount] = curEyeZ;
                state.slatClipTop[slatCount] = yClipTop;
                state.slatClipBot[slatCount] = yClipBottom;
                state.slatR[slatCount] = slr;
                state.slatG[slatCount] = slg;
                state.slatB[slatCount] = slb;
                state.slatFog[slatCount] = sFog;
                slatCount++;
              }
              curH = SILL_H;
              curCeilH = LINTEL_H;
              curCeilTop = 99;
              continue;
            }
            if (cell === 16 && curWallHGrid && curWallHGrid[wy][wx] > 0.005) {
              const doorCeil = curCeilH < 50 ? curCeilH : theme.wallHeightScale;
              const doorLift = curWallHGrid[wy][wx] * Math.max(1.2, doorCeil - curH);
              const doorBotH = curH + doorLift;
              if (doorBotH < doorCeil - 0.01 && yClipTop <= yClipBottom) {
                const dTop = Math.max(yClipTop, Math.floor(halfHBuf + ((curEyeZ - doorCeil) * fc.projH) / nextDist));
                const dBot = Math.min(yClipBottom, Math.floor(halfHBuf + ((curEyeZ - doorBotH) * fc.projH) / nextDist));
                if (dTop <= dBot) {
                  drawHeightmapWallSpan(
                    fc,
                    i,
                    wx,
                    wy,
                    16,
                    side,
                    nextDist,
                    dTop,
                    dBot,
                    doorCeil,
                    doorBotH,
                    curEyeZ,
                    curCamX,
                    curCamY,
                    curRayDirX,
                    curRayDirY,
                    curLanX,
                    curLanY,
                    spanLights,
                    useLm,
                    curLook
                  );
                }
                yClipTop = Math.max(yClipTop, dBot + 1);
              }
              continue;
            }
            const tileWallH = curWallHGrid && curWallHGrid[wy][wx] > 0 ? curWallHGrid[wy][wx] : theme.wallHeightScale;
            const isLowWall = tileWallH < theme.wallHeightScale - 0.05;

            if (isLowWall && tileWallH <= curH + 0.01) {
              curH = tileWallH;
              continue;
            }

            const drawStartF = halfHBuf + ((curEyeZ - tileWallH) * fc.projH) / nextDist;
            const drawStart = Math.max(yClipTop, Math.floor(drawStartF));
            const drawEnd = Math.min(BUF_H - 1, yClipBottom);

            if (drawStart <= drawEnd) {
              const wallBaseH =
                isSector03Helix
                  ? cell === 6 || cell === 12
                    ? -1.0
                    : curH > -5.5
                      ? curH
                      : s03PrevRingH
                  : curH;
              drawHeightmapWallSpan(
                fc,
                i,
                wx,
                wy,
                cell,
                side,
                nextDist,
                drawStart,
                drawEnd,
                tileWallH,
                wallBaseH,
                curEyeZ,
                curCamX,
                curCamY,
                curRayDirX,
                curRayDirY,
                curLanX,
                curLanY,
                spanLights,
                useLm,
                curLook
              );
            }

            if (isLowWall) {
              if (nextDist < zBufferLowDist[i]) {
                zBufferLowDist[i] = nextDist;
                zBufferLowY[i] = Math.max(0, Math.floor(drawStartF));
              }
              yClipBottom = Math.min(yClipBottom, Math.floor(drawStartF) - 1);
              curH = tileWallH;
              curCeilH = 99;
              curCeilTop = 99;
              continue;
            }

            if (isPrimaryBranch) hitWallDist = nextDist;
            yClipBottom = -1;
            break;
          }

          // 5. Open cell — check overhead ceiling transitions & floating viaduct beams
          const nextCeilH = getCellCeilH(curCeilHGrid, wx, wy, mapW, mapH);
          const nextCeilTop = getCellCeilTop(curCeilTopGrid, wx, wy, mapW, mapH);

          if (openBeamIdx !== -1 && (nextCeilH >= 50 || Math.abs(nextCeilH - beamCeilH[openBeamIdx]) > 0.05 || Math.abs(nextCeilTop - beamTopH[openBeamIdx]) > 0.05)) {
            beamExit[openBeamIdx] = nextDist;
            openBeamIdx = -1;
          }

          if (!portalWarped && nextCeilH < 50 && nextCeilTop >= 50 && nextCeilH < curCeilH - 0.01) {
            const topRefH = curCeilH < 50 ? curCeilH : theme.wallHeightScale;
            const yDropTop = Math.max(yClipTop, Math.floor(halfHBuf + ((curEyeZ - topRefH) * fc.projH) / nextDist));
            const yDropBot = Math.min(yClipBottom, Math.floor(halfHBuf + ((curEyeZ - nextCeilH) * fc.projH) / nextDist));
            if (yDropTop <= yDropBot) {
              drawHeightmapCeilDropSpan(
                fc,
                i,
                side,
                nextDist,
                yDropTop,
                yDropBot,
                curEyeZ,
                curCamX,
                curCamY,
                curRayDirX,
                curRayDirY,
                curLook,
                curLanX,
                curLanY,
                spanLights
              );
              yClipTop = Math.min(yClipBottom + 1, yDropBot + 1);
            }
          } else if (nextCeilH < 50 && nextCeilTop < 50 && openBeamIdx === -1 && beamCount < 4) {
            beamEnter[beamCount] = nextDist;
            beamExit[beamCount] = 48;
            beamCeilH[beamCount] = nextCeilH;
            beamTopH[beamCount] = nextCeilTop;
            beamClipTop[beamCount] = yClipTop;
            beamClipBot[beamCount] = yClipBottom;
            beamInside[beamCount] = 0;
            beamEyeZ[beamCount] = curEyeZ;
            beamCamX[beamCount] = curCamX;
            beamCamY[beamCount] = curCamY;
            beamDirX[beamCount] = curRayDirX;
            beamDirY[beamCount] = curRayDirY;
            beamLooks[beamCount] = curLook;
            openBeamIdx = beamCount;
            beamCount++;
          }

          // 6. Open cell — vertical floor step riser (nextH > curH)
          const enteringS03Ring = isSector03Helix && isSector03RingCell(wx, wy, curFloorHGrid);
          if (enteringS03Ring) {
            s03PrevRingH = getCellFloorH(curFloorHGrid, wx, wy, mapW, mapH);
            const nextH0 = getSector03RingH0(wx, wy);
            if (
              s03SegCount > 0 &&
              s03SegExt[s03SegCount - 1] === nextDist &&
              s03SegH0[s03SegCount - 1] === nextH0
            ) {
              s03SegExt[s03SegCount - 1] = 48;
              s03OpenSeg = s03SegCount - 1;
            } else if (s03SegCount < S03_MAX_SEGS) {
              s03SegSide[s03SegCount] = side;
              s03SegEnt[s03SegCount] = nextDist;
              s03SegExt[s03SegCount] = 48;
              s03SegH0[s03SegCount] = nextH0;
              s03OpenSeg = s03SegCount;
              s03SegCount++;
            }
            curH = -14.0;
          } else {
            const nextH = getCellFloorH(curFloorHGrid, wx, wy, mapW, mapH);
            if (nextH > curH + 0.01 && nextH > -5.5) {
              const yRiserTop = Math.floor(halfHBuf + ((curEyeZ - nextH) * fc.projH) / nextDist);
              const drawStart = Math.max(yClipTop, yRiserTop);
              const drawEnd = Math.min(BUF_H - 1, yClipBottom);
              if (drawStart <= drawEnd) {
                drawHeightmapRiserSpan(
                  fc,
                  i,
                  side,
                  nextDist,
                  drawStart,
                  drawEnd,
                  yRiserTop,
                  nextH,
                  curEyeZ,
                  curCamX,
                  curCamY,
                  curRayDirX,
                  curRayDirY,
                  curLook,
                  curLanX,
                  curLanY,
                  spanLights
                );
                if (nextDist < zBufferLowDist[i]) {
                  zBufferLowDist[i] = nextDist;
                  zBufferLowY[i] = Math.max(0, yRiserTop);
                }
                yClipBottom = drawStart - 1;
              }
            }
            curH = nextH;
          }
          curCeilH = nextCeilH;
          curCeilTop = nextCeilTop;
        }

        // Abyssal pit void below horizon for primary slice
        if (drawAbyss && yClipTop <= yClipBottom) {
          const abyssStart = Math.max(yClipTop, Math.ceil(halfHBuf) + 1, 0);
          if (curLook?.look.pit) {
            drawLookPit(fc, curLook, i, abyssStart, yClipBottom, curEyeZ, curCamX, curCamY, curRayDirX, curRayDirY);
            yClipBottom = abyssStart - 1;
          }
          const isS07Pit = fc.layout.id === 'megastructure-07' && fc.s07CleanMask !== 7;
          const pitSlice = isS07Pit ? Math.floor(fc.t * 9.0) : 0;
          for (let y = yClipBottom; y >= abyssStart; y--) {
            const depthT = Math.min(1, (y - halfHBuf) / Math.max(1, BUF_H - halfHBuf));
            const dither = BAYER_4X4[(y & 3) * 4 + (i & 3)] * 0.6;
            let pr = fogR + (pitFogR - fogR) * depthT + dither;
            let pg = fogG + (pitFogG - fogG) * depthT + dither;
            let pb = fogB + (pitFogB - fogB) * depthT + dither;
            if (isS07Pit && depthT > 0.16 && (y & 7) === (pitSlice & 7)) {
              const pNoise = hash2d(i >> 3, y + pitSlice * 13, 823);
              if (pNoise > 0.945) {
                pr += 58 * (1 - depthT * 0.45);
                pg += 8;
                pb += 14;
              } else if (pNoise < 0.025) {
                pr += 12;
                pg += 42 * (1 - depthT * 0.45);
                pb += 54 * (1 - depthT * 0.45);
              }
            }
            u32[y * BUF_W + i] = packRgba(pr, pg, pb);
          }
        }

        if (branchStack.length === 0) break;
        const br = branchStack.pop()!;
        mapX = br.mapX;
        mapY = br.mapY;
        stepX = br.stepX;
        stepY = br.stepY;
        deltaDistX = br.deltaDistX;
        deltaDistY = br.deltaDistY;
        sideDistX = br.sideDistX;
        sideDistY = br.sideDistY;
        curLayerId = br.curLayerId;
        curLook = getFrameLook(fc, curLayerId);
        curGrid = br.curGrid;
        curFloorHGrid = br.curFloorHGrid;
        curCeilHGrid = br.curCeilHGrid;
        curCeilTopGrid = br.curCeilTopGrid;
        curWallHGrid = br.curWallHGrid;
        curPortals = br.curPortals;
        curLights = br.curLights;
        curCamX = br.curCamX;
        curCamY = br.curCamY;
        curRayDirX = br.curRayDirX;
        curRayDirY = br.curRayDirY;
        curLanX = br.curLanX;
        curLanY = br.curLanY;
        curEyeZ = br.curEyeZ;
        curH = br.curH;
        curCeilH = br.curCeilH;
        curCeilTop = br.curCeilTop;
        yClipTop = br.yClipTop;
        yClipBottom = br.yClipBottom;
        portalBounces = br.portalBounces;
        guard = br.guard;
        vCamX = br.vCamX;
        vCamY = br.vCamY;
        vDirX = br.vDirX;
        vDirY = br.vDirY;
        vPlaneX = br.vPlaneX;
        vPlaneY = br.vPlaneY;
        vEyeZ = br.vEyeZ;
        viewKey = br.viewKey;
        isPrimaryBranch = false;
        drawAbyss = br.drawAbyss;
        openBeamIdx = -1;
      }

      // 6. Composite floating overhead viaduct beams & booth lintels (back to front) using their own beam frame
      compositeHeightmapBeams(fc, soffitTex, i, beamCount);
      if (slatCount > 0) {
        compositeBarricadeSlats(fc, i, slatCount);
      }

      if (isSector03Helix && s03SegCount > 0) {
        drawSector03HelixColumn(
          fc,
          floorTex,
          soffitTex,
          i,
          s03SegCount,
          eyeZ,
          camX,
          camY,
          initRayDirX,
          initRayDirY,
          lanX,
          lanY,
          baseActiveLights
        );
      }

      zBuffer[i] = hitWallDist;
    }
}
