import { isSolidDungeonTile, type DungeonLayout, type MegaPortalSwap } from '../../data/dungeonLayouts';
import { isMegaDecor } from '../fpsMegaDecor';
import { getLookRuntime, type LookRuntime } from '../fpsMegaLook';
import { parseCsvRgb } from '../fpsTextures';
import { computePortalTransform, resolveExitPlane, type PortalPlaneSpec } from '../portalMath';
import { wrapRel } from './buffer';
import { buildStaticWallLightsFromParts } from './lights';
import type { CachedLayerData, CompiledVisualPortal, DynamicLight, FpsRendererState, FramePassContext } from './types';

export function compilePortalList(swaps?: MegaPortalSwap[]): CompiledVisualPortal[] {
  const out: CompiledVisualPortal[] = [];
  if (!swaps) return out;
  for (let pi = 0; pi < swaps.length; pi++) {
    const swap = swaps[pi];
    if (!swap.visualPlane) continue;
    const src = swap.visualPlane;
    const dst = resolveExitPlane(src, swap.exitPlane, swap.offsetX ?? 0, swap.offsetY ?? 0);
    const tr = computePortalTransform(src, dst, swap.offsetZ ?? 0);
    out.push({ swap, src, dst, tr, targetLayerId: swap.targetLayerId });
  }
  return out;
}

/** The compiled look of a layer in view, or null when that layer has none. */
export function getFrameLook(fc: FramePassContext, lid: string): LookRuntime | null {
  const isBase = !lid || lid === '__base' || lid === fc.activeBaseKey;
  const key = isBase ? fc.activeBaseKey : lid;
  const hit = fc.looks.get(key);
  if (hit !== undefined) return hit;
  const lv = fc.layout.megaLayers?.[key];
  let rt: LookRuntime | null = null;
  if (lv?.look) {
    const grid = isBase ? fc.grid : lv.grid;
    rt = getLookRuntime(
      {
        grid,
        ceilH: (isBase ? fc.layout.ceilH : lv.ceilH) ?? null,
        wallH: (isBase ? fc.layout.wallH : lv.wallH) ?? null,
        look: lv.look,
        fittings: () =>
          buildStaticWallLightsFromParts(grid, lv.scenery, lv.bulkheads || fc.layout.bulkheads, fc.theme),
        customLights: lv.customLights,
      },
      fc.t
    );
  }
  fc.looks.set(key, rt);
  return rt;
}

export const NO_LIGHTS: DynamicLight[] = [];

export function getCachedLayer(
  state: FpsRendererState,
  activeBaseKey: string,
  lid: string
): CachedLayerData | undefined {
  if (!lid || lid === activeBaseKey || lid === 'zealot-base') {
    const direct = state.cachedLayerMap.get(lid);
    if (direct && lid === activeBaseKey) return direct;
    return state.cachedLayerMap.get('__base');
  }
  return state.cachedLayerMap.get(lid) || state.cachedLayerMap.get('__base');
}

export function registerPortalViewColumn(
  state: FpsRendererState,
  bufW: number,
  bufH: number,
  viewKey: string,
  targetLayerId: string,
  vCamX: number,
  vCamY: number,
  vDirX: number,
  vDirY: number,
  vPlaneX: number,
  vPlaneY: number,
  vEyeZ: number,
  exitPlane: PortalPlaneSpec,
  col: number,
  enterDist: number,
  clipTop: number,
  clipBot: number
): void {
  let slot = state.framePortalKeyToSlot.get(viewKey);
  if (!slot) {
    for (let k = 0; k < state.portalViews.length; k++) {
      if (!state.portalViews[k].active) {
        slot = state.portalViews[k];
        break;
      }
    }
    if (!slot) return;
    slot.active = true;
    slot.targetLayerId = targetLayerId;
    slot.vCamX = vCamX;
    slot.vCamY = vCamY;
    slot.vDirX = vDirX;
    slot.vDirY = vDirY;
    slot.vPlaneX = vPlaneX;
    slot.vPlaneY = vPlaneY;
    slot.vEyeZ = vEyeZ;
    slot.exitPlane = exitPlane;
    slot.minCol = bufW;
    slot.maxCol = -1;
    slot.colEnterDist.fill(999);
    slot.colClipTop.fill(0);
    slot.colClipBot.fill(bufH - 1);
    state.framePortalKeyToSlot.set(viewKey, slot);
  }
  if (col < slot.minCol) slot.minCol = col;
  if (col > slot.maxCol) slot.maxCol = col;
  if (enterDist < slot.colEnterDist[col]) {
    slot.colEnterDist[col] = enterDist;
  }
  slot.colClipTop[col] = clipTop;
  slot.colClipBot[col] = clipBot;
}

export function getLayerLightsForFrameModule(
  fc: FramePassContext,
  lid: string,
  refX: number,
  refY: number
): DynamicLight[] {
  const { state, activeBaseKey, layout, theme, usedShrineIds, mapW, mapH, t, flicker, maxLights } = fc;
  const cacheKey = `${lid}|${Math.round(refX * 2)},${Math.round(refY * 2)}`;
  const cached = state.layerLightsCache.get(cacheKey);
  if (cached) return cached;

  const entry = getCachedLayer(state, activeBaseKey, lid);
  const sLights = entry ? entry.staticLights : state.staticLights;
  const isBase = !lid || lid === activeBaseKey || lid === '__base' || lid === 'zealot-base';
  const targetLayer = isBase ? null : entry?.layer;
  const scList = targetLayer ? targetLayer.scenery : layout.scenery || [];
  const exitObj = targetLayer ? targetLayer.exit : layout.exit;
  const list: DynamicLight[] = [];

  if (!theme.megastructure) {
    const rangeSq = layout.id === 'post-boss-zealot' ? 160 : 85;
    for (let i = 0; i < sLights.length; i++) {
      const sl = sLights[i];
      const d2 = (sl.x - refX) ** 2 + (sl.y - refY) ** 2;
      if (d2 < rangeSq) {
        list.push({
          ...sl,
          intensity: sl.intensity * (0.92 + 0.08 * Math.sin(t * 8.1 + sl.x * 2.3 + sl.y * 1.7)),
        });
      }
    }
  } else {
    for (let i = 0; i < sLights.length; i++) {
      const sl = sLights[i];
      const dx = isBase ? wrapRel(sl.x - refX, mapW, theme.wrapAround) : sl.x - refX;
      const dy = isBase ? wrapRel(sl.y - refY, mapH, theme.wrapAround) : sl.y - refY;
      if (dx * dx + dy * dy < 160) {
        const s03AlertMul =
          layout.id === 'megastructure-03' && sl.r > 0.95 && sl.b < 0.2
            ? 0.64 + 0.36 * Math.sin(t * 9.5)
            : 1.0;
        list.push({
          ...sl,
          x: isBase ? refX + dx : sl.x,
          y: isBase ? refY + dy : sl.y,
          intensity: sl.intensity * s03AlertMul,
        });
      }
    }
    for (const sc of scList) {
      if (sc.kind !== 'SIGNAL_PYLON') continue;
      const dx = isBase ? wrapRel(sc.x + 0.5 - refX, mapW, theme.wrapAround) : sc.x + 0.5 - refX;
      const dy = isBase ? wrapRel(sc.y + 0.5 - refY, mapH, theme.wrapAround) : sc.y + 0.5 - refY;
      if (dx * dx + dy * dy < 160) {
        const pulse = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.9 + sc.x * 1.3 + sc.y * 0.7), 2);
        list.push({
          x: isBase ? refX + dx : sc.x + 0.5,
          y: isBase ? refY + dy : sc.y + 0.5,
          r: 0.92,
          g: 0.16,
          b: 0.18,
          radius: 4.6,
          invRadiusSq: 1 / (4.6 * 4.6),
          intensity: 0.58 * pulse,
        });
      }
    }
  }

  if (exitObj && exitObj.x >= 0 && exitObj.y >= 0) {
    const [pr, pg, pb] = parseCsvRgb(theme.portalGlowRgb, [220, 210, 195]);
    const edx = isBase ? wrapRel(exitObj.x + 0.5 - refX, mapW, theme.wrapAround) : exitObj.x + 0.5 - refX;
    const edy = isBase ? wrapRel(exitObj.y + 0.5 - refY, mapH, theme.wrapAround) : exitObj.y + 0.5 - refY;
    if (edx * edx + edy * edy < (theme.megastructure ? 180 : 110)) {
      list.push({
        x: isBase ? refX + edx : exitObj.x + 0.5,
        y: isBase ? refY + edy : exitObj.y + 0.5,
        r: pr / 255,
        g: pg / 255,
        b: pb / 255,
        radius: theme.megastructure ? 5.6 : 4.8,
        invRadiusSq: 1 / ((theme.megastructure ? 5.6 : 4.8) ** 2),
        intensity: (theme.megastructure ? 0.72 : 0.92) * (0.94 + 0.06 * Math.sin(t * 4.2)),
      });
    }
  }

  if (isBase) {
    for (const sh of layout.shrines || []) {
      if (usedShrineIds.has(sh.id)) continue;
      const sx = sh.x + 0.5;
      const sy = sh.y + 0.5;
      if ((sx - refX) ** 2 + (sy - refY) ** 2 > 90) continue;
      const isWayfinder = sh.kind === 'WAYFINDER_BRAZIER';
      const altarFlame = parseCsvRgb(theme.flameRgb, [255, 194, 71]);
      const themedAltarLight = !isWayfinder && theme.isBossSanctum;
      list.push({
        x: sx,
        y: sy,
        r: isWayfinder ? 0.32 : themedAltarLight ? altarFlame[0] / 255 : 1.0,
        g: isWayfinder ? 0.78 : themedAltarLight ? altarFlame[1] / 255 : 0.76,
        b: isWayfinder ? 1.0 : themedAltarLight ? altarFlame[2] / 255 : 0.28,
        radius: 4.0,
        invRadiusSq: 1 / 16,
        intensity: 0.88 * flicker,
      });
    }
  }

  list.sort(
    (a, b) =>
      (a.x - refX) ** 2 + (a.y - refY) ** 2 - ((b.x - refX) ** 2 + (b.y - refY) ** 2)
  );
  const trimmed = list.slice(0, maxLights);
  state.layerLightsCache.set(cacheKey, trimmed);
  return trimmed;
}

// ============================================================================
// SAFE SOLID SCENERY COLLISION (BFS-GUARDED AGAINST SOFTLOCKS)
// ============================================================================
export function computeSolidScenerySet(layout: DungeonLayout): Set<string> {
  const grid = layout.grid;
  const h = grid.length;
  const w = grid[0]?.length || 0;
  const solid = new Set<string>();
  if (!layout.scenery || layout.scenery.length === 0) return solid;

  // Never block start, exit, inscriptions, shrines, or entity slots
  const protectedTiles = new Set<string>();
  protectedTiles.add(`${layout.start.x},${layout.start.y}`);
  protectedTiles.add(`${layout.exit.x},${layout.exit.y}`);
  for (const ins of layout.inscriptions || []) protectedTiles.add(`${ins.x},${ins.y}`);
  for (const sh of layout.shrines || []) protectedTiles.add(`${sh.x},${sh.y}`);
  for (const ent of layout.entitySlots || []) protectedTiles.add(`${ent.x},${ent.y}`);

  const requiredTargets: Array<[number, number]> = [[layout.exit.x, layout.exit.y]];
  for (const sh of layout.shrines || []) requiredTargets.push([sh.x, sh.y]);
  for (const ent of layout.entitySlots || []) requiredTargets.push([ent.x, ent.y]);
  for (const ins of layout.inscriptions || []) requiredTargets.push([ins.x, ins.y]);

  const computeVisited = (blocked: Set<string>): Uint8Array => {
    const visited = new Uint8Array(w * h);
    const qx = new Int16Array(w * h);
    const qy = new Int16Array(w * h);
    let head = 0;
    let tail = 0;
    const sx = layout.start.x;
    const sy = layout.start.y;
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) return visited;
    visited[sy * w + sx] = 1;
    qx[tail] = sx;
    qy[tail] = sy;
    tail++;

    while (head < tail) {
      const cx = qx[head];
      const cy = qy[head];
      head++;
      const dirs: Array<[number, number]> = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ];
      for (let d = 0; d < 4; d++) {
        const nx = cx + dirs[d][0];
        const ny = cy + dirs[d][1];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const idx = ny * w + nx;
        if (visited[idx]) continue;
        if (isSolidDungeonTile(grid[ny][nx])) continue;
        if (layout.megastructure && layout.floorH && layout.floorH[ny]?.[nx] <= -5.5) continue;
        if (blocked.has(`${nx},${ny}`)) continue;
        visited[idx] = 1;
        qx[tail] = nx;
        qy[tail] = ny;
        tail++;
      }
    }
    return visited;
  };

  const baselineVisited = computeVisited(solid);
  const activeRequiredTargets = requiredTargets.filter(([tx, ty]) => {
    if (tx < 0 || ty < 0 || tx >= w || ty >= h) return false;
    if (isSolidDungeonTile(grid[ty][tx])) return false;
    return baselineVisited[ty * w + tx] === 1;
  });

  const checkAllReachable = (blocked: Set<string>): boolean => {
    if (layout.start.x < 0 || layout.start.y < 0 || layout.start.x >= w || layout.start.y >= h) return true;
    const visited = computeVisited(blocked);
    for (let i = 0; i < activeRequiredTargets.length; i++) {
      const [tx, ty] = activeRequiredTargets[i];
      if (!visited[ty * w + tx]) return false;
    }
    return true;
  };

  for (const sc of layout.scenery) {
    const key = `${sc.x},${sc.y}`;
    if (protectedTiles.has(key)) continue;
    if (sc.y < 0 || sc.y >= h || sc.x < 0 || sc.x >= w) continue;
    if (isSolidDungeonTile(grid[sc.y][sc.x])) continue;
    if (sc.kind === 'FLOOR_CONDUIT' || isMegaDecor(sc.kind)) continue;
    if (layout.megastructure && sc.kind === 'MEGA_CHAIN' && layout.floorH && layout.floorH[sc.y]?.[sc.x] <= -5.5) {
      continue;
    }
    const isNachtSolidProp =
      sc.kind === 'PERK_VITAL' ||
      sc.kind === 'PERK_RELOAD' ||
      sc.kind === 'PERK_OVERDRIVE' ||
      sc.kind === 'MYSTERY_BOX' ||
      sc.kind === 'PAP_MACHINE';
    if (layout.megastructure && !isNachtSolidProp) {
      const baseH = layout.floorH ? layout.floorH[sc.y]?.[sc.x] ?? 0 : 0;
      let nearObstacle = false;
      for (let dy = -1; dy <= 1 && !nearObstacle; dy++) {
        for (let dx = -1; dx <= 1 && !nearObstacle; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = sc.x + dx;
          const ny = sc.y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) {
            nearObstacle = true;
          } else if (isSolidDungeonTile(grid[ny][nx])) {
            nearObstacle = true;
          } else if (layout.floorH && Math.abs((layout.floorH[ny]?.[nx] ?? 0) - baseH) > 0.45) {
            nearObstacle = true;
          }
        }
      }
      if (nearObstacle) continue;
    }
    solid.add(key);
    if (!checkAllReachable(solid)) {
      solid.delete(key);
    }
  }

  return solid;
}

export function isS08GlitchCell(wx: number, wy: number, tick: number, floorMode: boolean): boolean {
  const baseH = (((wx * 374761393) ^ (wy * 668265263)) >>> 16) & 63;
  // Sparse static glitch panels (~11% walls, ~8% floor)
  if (baseH < (floorMode ? 5 : 7)) return true;
  // Rare intermittent blink on a small subset of panels
  if (baseH >= 58) {
    const pulseH = (((wx * 1274126177) ^ (wy * 1597334677) ^ (tick * 2246822519)) >>> 16) & 15;
    return pulseH < (floorMode ? 2 : 4);
  }
  return false;
}

export function isS07PointClean(x: number, y: number, mask: number): boolean {
  if (mask === 0) return false;
  if (mask === 7) return true;
  if ((mask & 1) !== 0) {
    // Island 1 (SW), Bridge 1 (East), Island 2 (SE)
    if (x <= 20.5 && y >= 25.0) return true;
    if (x >= 26.0 && y >= 21.5) return true;
    if (x >= 19.5 && x <= 28.5 && y >= 31.5 && y <= 35.5) return true;
  }
  if ((mask & 2) !== 0) {
    // Island 3 (NW) & Diagonal Bridge 2
    if (x <= 23.0 && y <= 21.5) return true;
    if (x >= 20.5 && x <= 30.5 && y >= 15.5 && y <= 25.5 && x - y >= 3.0 && x - y <= 7.0) return true;
  }
  if ((mask & 4) !== 0) {
    // Island 4 (NE Exit Pad) & Final Bridge 3
    if (x >= 32.0 && y <= 12.0) return true;
    if (x >= 20.5 && x <= 34.5 && y >= 5.5 && y <= 9.5) return true;
  }
  return false;
}
