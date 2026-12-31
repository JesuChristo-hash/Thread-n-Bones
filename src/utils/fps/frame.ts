import { isSolidDungeonTile } from '../../data/dungeonLayouts';
import { getCleanAbyssTextureSet, getCorruptedTrenchTextureSet, getTextureSet, hash2d, parseHexRgb } from '../fpsTextures';
import { renderWorldBillboards } from './billboards';
import { BUF_H, BUF_W, FOV_SCALE, ensureAcuityLuts, normalizeAngleDiff } from './buffer';
import { renderFlatCeilingAndFloor, renderFlatWallDda, renderSkyBackdrop } from './flat';
import { renderForegroundAndDebug } from './foreground';
import { renderHeightmapDda } from './heightmap';
import { compilePortalList, getCachedLayer, getFrameLook, getLayerLightsForFrameModule } from './layers';
import { buildStaticWallLights, buildStaticWallLightsFromParts } from './lights';
import { renderMegastructureBufProps } from './megaProps';
import type { DustParticle, DynamicLight, FpsRendererState, FramePassContext, RenderDungeonFrameParams } from './types';

// ============================================================================
// RENDERER STATE FACTORY
// ============================================================================
export function createFpsRendererState(): FpsRendererState {
  const offCanvas = document.createElement('canvas');
  offCanvas.width = BUF_W;
  offCanvas.height = BUF_H;
  const offCtx = offCanvas.getContext('2d');
  if (!offCtx) {
    throw new Error('Failed to acquire offscreen 2D context for FPS renderer');
  }
  const imgData = offCtx.createImageData(BUF_W, BUF_H);
  const u32 = new Uint32Array(imgData.data.buffer);

  const particles: DustParticle[] = [];
  for (let i = 0; i < 38; i++) {
    particles.push({
      x: hash2d(i, 1, 7) * 1280,
      y: hash2d(i, 2, 7) * 720,
      vx: (hash2d(i, 3, 7) - 0.5) * 18,
      vy: -6 - hash2d(i, 4, 7) * 16,
      size: 1.5 + hash2d(i, 5, 7) * 2.4,
      phase: hash2d(i, 6, 7) * Math.PI * 2,
      alpha: 0.2 + hash2d(i, 7, 7) * 0.45,
    });
  }

  return {
    bufW: BUF_W,
    bufH: BUF_H,
    offCanvas,
    offCtx,
    imgData,
    u32,
    zBuffer: new Float32Array(BUF_W),
    zBufferLowDist: new Float32Array(BUF_W).fill(999),
    zBufferLowY: new Float32Array(BUF_W).fill(BUF_H),
    depthBuf: new Float32Array(BUF_W * BUF_H).fill(999),
    prevAngle: 0,
    roll: 0,
    swayPhase: 0,
    lanternLagX: 0,
    lanternLagY: 0,
    weaponLagX: 0,
    weaponLagY: 0,
    lightningAlpha: 0,
    nextLightningAt: 4.5,
    particles,
    cachedLayoutKey: '',
    staticLights: [],
    cachedLayerMap: new Map(),
    portalViews: Array.from({ length: 8 }, () => ({
      active: false,
      targetLayerId: '',
      vCamX: 0,
      vCamY: 0,
      vDirX: 1,
      vDirY: 0,
      vPlaneX: 0,
      vPlaneY: FOV_SCALE,
      vEyeZ: 0.5,
      exitPlane: { axis: 'X', coord: 0, minSpan: 0, maxSpan: 0, dir: 1 },
      minCol: 0,
      maxCol: -1,
      colEnterDist: new Float32Array(BUF_W).fill(999),
      colClipTop: new Int16Array(BUF_W),
      colClipBot: new Int16Array(BUF_W).fill(BUF_H - 1),
    })),
    colDirectMaxDist: new Float32Array(BUF_W).fill(999),
    colDirectPortalTop: new Int16Array(BUF_W),
    colDirectPortalBot: new Int16Array(BUF_W).fill(BUF_H - 1),
    skySinA: new Float32Array(BUF_W),
    skyCosA: new Float32Array(BUF_W),
    skySinB: new Float32Array(BUF_W),
    skyCosB: new Float32Array(BUF_W),
    skyRidge: new Int16Array(BUF_W),
    skyStars: Array.from({ length: 68 }, (_, i) => ({
      az: (hash2d(i, 1, 88) * 2 - 1) * Math.PI,
      yNorm: 0.04 + hash2d(i, 2, 88) * 0.5,
      bright: 175 + Math.floor(hash2d(i, 3, 88) * 70),
    })),
    acuityFogLut: new Float32Array(768),
    acuityFlatLut: new Float32Array(768),
    acuityLutFogDensity: -1,
    acuityLutView: 1,
    vignetteCanvas: null,
    framePortalKeyToSlot: new Map(),
    layerLightsCache: new Map(),
    megaFarTop: new Int16Array(BUF_W),
    megaMidPier: new Uint8Array(BUF_W),
    megaTrussCut: new Uint8Array(BUF_W),
    megaCableCol: new Uint8Array(BUF_W),
    megaBeaconCol: new Uint8Array(BUF_W),
    megaSpireTop: new Int16Array(BUF_W),
    megaWinMask: new Uint8Array(BUF_W),
    megaGantryRib: new Uint8Array(BUF_W),
    skyEnclosedCacheKey: '',
    skyEnclosedResult: false,
    staticLmKey: '',
    staticLmLightsRef: null,
    staticLmW: 0,
    staticLmH: 0,
    staticLmR: new Float32Array(0),
    staticLmG: new Float32Array(0),
    staticLmB: new Float32Array(0),
    stripMaskGridRef: null,
    stripMask: new Uint8Array(0),
    beamEnter: new Float32Array(4),
    beamExit: new Float32Array(4),
    beamCeilH: new Float32Array(4),
    beamTopH: new Float32Array(4),
    beamClipTop: new Int16Array(4),
    beamClipBot: new Int16Array(4),
    beamInside: new Uint8Array(4),
    beamEyeZ: new Float32Array(4),
    beamCamX: new Float32Array(4),
    beamCamY: new Float32Array(4),
    beamDirX: new Float32Array(4),
    beamDirY: new Float32Array(4),
    slatDist: new Float32Array(4),
    slatWallX: new Float32Array(4),
    slatPlanks: new Float32Array(4),
    slatEyeZ: new Float32Array(4),
    slatClipTop: new Int16Array(4),
    slatClipBot: new Int16Array(4),
    slatR: new Float32Array(4),
    slatG: new Float32Array(4),
    slatB: new Float32Array(4),
    slatFog: new Float32Array(4),
    flatHitPool: Array.from({ length: 4 }, () => ({
      perpDist: 0,
      side: 0,
      mapX: 0,
      mapY: 0,
      hitCamX: 0,
      hitCamY: 0,
      hitRayDirX: 0,
      hitRayDirY: 0,
    })),
    branchStack: [],
  };
}

/**
 * Opt-in timing probe (perf overlay). Zero cost when `enabled` is false.
 * rayMs = software raycast + props into the pixel buffer; putMs = putImageData upload;
 * drawMs = scaled blit of the offscreen canvas; overlayMs = billboards + HUD canvas ops.
 */
export const fpsPerfProbe = { enabled: false, rayMs: 0, putMs: 0, drawMs: 0, overlayMs: 0 };

export function renderDungeonFrame({
  ctx,
  state,
  now,
  cam,
  pos,
  dirAngle,
  grid,
  layout,
  theme,
  entities,
  usedShrineIds,
  solidScenery,
  spriteCache,
  liteMode = false,
  stalker = null,
  megaEnemies = [],
  megaProjectiles = [],
  megaWeapon = null,
  nachtDrops = [],
  nachtBoxGlow = 0,
  nachtBoxWeapon = null,
  nachtPapState = null,
  nachtRadioOn = false,
  nachtCoopPlayers = [],
  debugOverlay,
}: RenderDungeonFrameParams): void {
  const targetW = liteMode ? 320 : 640;
  const targetH = liteMode ? 180 : 360;
  if (state.bufW !== targetW || state.bufH !== targetH) {
    state.bufW = targetW;
    state.bufH = targetH;
    state.offCanvas.width = targetW;
    state.offCanvas.height = targetH;
    state.imgData = state.offCtx.createImageData(targetW, targetH);
    state.u32 = new Uint32Array(state.imgData.data.buffer);
    state.zBuffer = new Float32Array(targetW);
    state.zBufferLowDist = new Float32Array(targetW).fill(999);
    state.zBufferLowY = new Float32Array(targetW).fill(targetH);
    state.depthBuf = new Float32Array(targetW * targetH).fill(999);
    state.skySinA = new Float32Array(targetW);
    state.skyCosA = new Float32Array(targetW);
    state.skySinB = new Float32Array(targetW);
    state.skyCosB = new Float32Array(targetW);
    state.skyRidge = new Int16Array(targetW);
    state.megaFarTop = new Int16Array(targetW);
    state.megaMidPier = new Uint8Array(targetW);
    state.megaTrussCut = new Uint8Array(targetW);
    state.megaCableCol = new Uint8Array(targetW);
    state.megaBeaconCol = new Uint8Array(targetW);
    state.megaSpireTop = new Int16Array(targetW);
    state.megaWinMask = new Uint8Array(targetW);
    state.megaGantryRib = new Uint8Array(targetW);
    state.colDirectMaxDist = new Float32Array(targetW).fill(999);
    state.colDirectPortalTop = new Int16Array(targetW);
    state.colDirectPortalBot = new Int16Array(targetW);
    for (let pv = 0; pv < state.portalViews.length; pv++) {
      state.portalViews[pv].colEnterDist = new Float32Array(targetW).fill(999);
      state.portalViews[pv].colClipTop = new Int16Array(targetW);
      state.portalViews[pv].colClipBot = new Int16Array(targetW);
    }
  }
  const BUF_W = state.bufW;
  const BUF_H = state.bufH;
  const dt = Math.min(0.05, Math.max(0.001, (now - cam.lastTick) / 1000));
  cam.lastTick = now;
  const t = now * 0.001;

  // Ensure continuous camera state is finite (fallback only if uninitialized)
  if (!Number.isFinite(cam.x) || !Number.isFinite(cam.y)) {
    cam.x = pos.x + 0.5;
    cam.y = pos.y + 0.5;
  }
  if (!Number.isFinite(cam.angle)) {
    cam.angle = dirAngle;
  }
  const pitch = Math.max(-0.75, Math.min(0.75, Number.isFinite(cam.pitch) ? cam.pitch : 0));

  cam.stepBob *= Math.pow(0.0004, dt);
  if (cam.stepBob < 0.004) cam.stepBob = 0;

  cam.bumpOffset *= Math.pow(0.0008, dt);
  if (cam.bumpOffset < 0.004) cam.bumpOffset = 0;

  // Weighted camera bank & lantern inertia driven by true 60 FPS continuous velocity
  const speedNorm = cam.moveSpeedNorm ?? 0;
  const sprintFactor = cam.sprintBlend ?? 0;
  state.swayPhase += speedNorm * dt * (6.2 + sprintFactor * 2.4) + dt * 0.95;

  const angleDelta = normalizeAngleDiff(cam.angle, state.prevAngle);
  state.prevAngle = cam.angle;
  const angleVel = angleDelta / dt;
  const strafeTilt = cam.strafeTilt ?? 0;
  const targetRoll = Math.max(-0.026, Math.min(0.026, -angleVel * 0.0055 + strafeTilt));
  state.roll += (targetRoll - state.roll) * (1 - Math.pow(0.00015, dt));

  const targetLagX = Math.max(-32, Math.min(32, -angleVel * 7.2 - strafeTilt * 420));
  const targetLagY =
    (cam.bobOffsetY !== undefined ? cam.bobOffsetY * 1.15 : Math.sin(cam.stepBob * Math.PI) * 14) +
    pitch * 26;
  state.lanternLagX += (targetLagX - state.lanternLagX) * (1 - Math.pow(0.0006, dt));
  state.lanternLagY += (targetLagY - state.lanternLagY) * (1 - Math.pow(0.0004, dt));

  const targetWeapLagX = Math.max(-52, Math.min(52, -angleVel * 13.5 - strafeTilt * 760));
  const targetWeapLagY =
    (cam.bobOffsetY !== undefined ? cam.bobOffsetY * 1.9 : Math.sin(cam.stepBob * Math.PI) * 20) +
    pitch * 46;
  state.weaponLagX += (targetWeapLagX - state.weaponLagX) * (1 - Math.pow(0.018, dt));
  state.weaponLagY += (targetWeapLagY - state.weaponLagY) * (1 - Math.pow(0.012, dt));

  // Cemetery periodic sheet lightning
  if (theme.biome === 'CEMETERY') {
    if (t >= state.nextLightningAt) {
      state.lightningAlpha = 0.85;
      state.nextLightningAt = t + 7.5 + hash2d(Math.floor(t), 9, 13) * 9.5;
    } else {
      state.lightningAlpha *= Math.pow(0.015, dt);
      if (state.lightningAlpha < 0.01) state.lightningAlpha = 0;
    }
  } else {
    state.lightningAlpha = 0;
  }

  const bobYFull =
    (cam.bobOffsetY !== undefined ? cam.bobOffsetY : Math.sin(cam.stepBob * Math.PI) * 5.0) +
    Math.sin(state.swayPhase * 0.9) * 0.55;
  const activeFov = cam.fovScale ?? FOV_SCALE;
  const zoomFactor = FOV_SCALE / Math.max(0.15, activeFov);
  const projH = BUF_H * zoomFactor;
  const projScreenH = 720 * zoomFactor;

  const bobYBuf = (bobYFull / 720) * BUF_H;
  const pitchBuf = pitch * projH;
  const pitchFull = pitch * projScreenH;
  const bumpImpulse = Math.sin(cam.bumpOffset * Math.PI) * 0.14 * cam.bumpOffset;
  const camX = cam.x + cam.bumpDirX * bumpImpulse;
  const camY = cam.y + cam.bumpDirY * bumpImpulse;
  const camAngle = cam.angle;

  const dirX = Math.cos(camAngle);
  const dirY = Math.sin(camAngle);
  const planeX = -dirY * activeFov;
  const planeY = dirX * activeFov;

  const halfHBuf = BUF_H * 0.5 + bobYBuf + pitchBuf;
  const horizonRow = Math.max(0, Math.min(BUF_H, Math.floor(halfHBuf)));
  const posZ = 0.5 * projH;

  const texSet = getTextureSet(theme);
  const u32 = state.u32;
  const zBuffer = state.zBuffer;
  const mapH = grid.length;
  const mapW = grid[0].length;

  // Compile & cache per-layer static lights + rigid portal transforms
  const layoutKey = `${layout.id}|${theme.id}|${layout.bulkheads?.length || 0}|${layout.portalSwaps?.length || 0}`;
  const activeBaseKey = layout.megaLayerId || '__base';

  if (state.cachedLayoutKey !== layoutKey) {
    state.cachedLayoutKey = layoutKey;
    state.cachedLayerMap.clear();
    const baseLights = buildStaticWallLights(layout, theme);
    state.staticLights = baseLights;
    state.cachedLayerMap.set('__base', {
      layerId: '__base',
      staticLights: baseLights,
      compiledPortals: compilePortalList(layout.portalSwaps),
      layer: null,
    });
    if (layout.megaLayers) {
      for (const [lid, lv] of Object.entries(layout.megaLayers)) {
        const lLights = buildStaticWallLightsFromParts(
          lv.grid,
          lv.scenery,
          lv.bulkheads || layout.bulkheads,
          theme,
          lv.customLights
        );
        state.cachedLayerMap.set(lid, {
          layerId: lid,
          staticLights: lLights,
          compiledPortals: compilePortalList(lv.portalSwaps),
          layer: lv,
        });
      }
    }
    state.prevAngle = cam.angle;
  }

  // Reset per-frame PortalView slots, direct portal occlusion mask & lookup caches
  for (let pv = 0; pv < state.portalViews.length; pv++) {
    state.portalViews[pv].active = false;
  }
  state.colDirectMaxDist.fill(999);
  state.framePortalKeyToSlot.clear();
  state.layerLightsCache.clear();

  // Assemble active nearby point lights
  const flicker = 1 + Math.sin(t * 7.3) * 0.045 + Math.sin(t * 17.7) * 0.025;
  const maxLights = liteMode ? 4 : 8;

  // Lantern tint per biome
  let lanR = 1.08;
  let lanG = 0.93;
  let lanB = 0.75;
  let fogR = 9;
  let fogG = 9;
  let fogB = 11;
  let baseAmbient = 0.14;
  let fogDensity = 0.24;

  if (theme.biome === 'FOREST') {
    lanR = 0.86;
    lanG = 1.06;
    lanB = 0.88;
    fogR = 4;
    fogG = 11;
    fogB = 8;
    baseAmbient = 0.15;
    fogDensity = 0.26;
  } else if (theme.biome === 'CEMETERY') {
    lanR = 0.86;
    lanG = 0.94;
    lanB = 1.12;
    fogR = 9;
    fogG = 13;
    fogB = 22;
    baseAmbient = 0.20 + state.lightningAlpha * 0.36;
    fogDensity = 0.18;
  } else if (theme.biome === 'FLESH') {
    lanR = 1.12;
    lanG = 0.78;
    lanB = 0.78;
    fogR = 14;
    fogG = 4;
    fogB = 6;
    baseAmbient = 0.16;
    fogDensity = 0.24;
  } else if (theme.megastructure) {
    const brightRange = (theme.baseAmbientOverride ?? 0) > 0.4;
    lanR = theme.megaLanternRgb ? theme.megaLanternRgb[0] : (brightRange ? 0.96 : 0.74);
    lanG = theme.megaLanternRgb ? theme.megaLanternRgb[1] : (brightRange ? 0.98 : 0.83);
    lanB = theme.megaLanternRgb ? theme.megaLanternRgb[2] : (brightRange ? 1.0 : 0.94);
    fogR = theme.megaFogRgb ? theme.megaFogRgb[0] : (brightRange ? 42 : 23);
    fogG = theme.megaFogRgb ? theme.megaFogRgb[1] : (brightRange ? 48 : 28);
    fogB = theme.megaFogRgb ? theme.megaFogRgb[2] : (brightRange ? 56 : 34);
    baseAmbient = theme.baseAmbientOverride ?? 0.21;
    fogDensity = theme.megaFogDensity ?? 0.105;
  } else if (theme.isBossSanctum) {
    const [tr, tg, tb] = parseHexRgb(theme.trimHex);
    lanR = 0.82 + (tr / 255) * 0.32;
    lanG = 0.80 + (tg / 255) * 0.28;
    lanB = 0.76 + (tb / 255) * 0.26;
    const [vr, vg, vb] = parseHexRgb(theme.voidColor);
    fogR = vr;
    fogG = vg;
    fogB = vb;
    baseAmbient = 0.22;
    fogDensity = 0.19;
  }

  const layerLook = theme.megastructure && layout.floorH ? layout.megaLayers?.[activeBaseKey]?.look : undefined;
  if (layerLook) {
    [fogR, fogG, fogB] = layerLook.fog;
    baseAmbient = (layerLook.ambient[0] + layerLook.ambient[1] + layerLook.ambient[2]) / 3;
    if (layerLook.lantern) [lanR, lanG, lanB] = layerLook.lantern;
  }

  const lanX = camX + dirX * 0.18;
  const lanY = camY + dirY * 0.18;
  const invDet = 1.0 / (planeX * dirY - dirX * planeY);
  const stalkerDim =
    theme.megastructure && layout.id !== 'megastructure-06' && stalker?.active && stalker.phase === 'CHASE'
      ? 1 - Math.min(0.42, stalker.agitation * 0.38)
      : 1;
  const lanceFlash =
    theme.megastructure && megaWeapon?.equipped && megaWeapon.fireFlash > 0.01
      ? megaWeapon.fireFlash * megaWeapon.fireFlash
      : 0;
  if (lanceFlash > 0) {
    if (megaWeapon?.weaponId === 'PISTOL') {
      lanR += lanceFlash * 1.75;
      lanG += lanceFlash * 1.15;
      lanB += lanceFlash * 0.45;
    } else {
      lanR += lanceFlash * 0.85;
      lanG += lanceFlash * 1.75;
      lanB += lanceFlash * 2.25;
    }
  }
  if (theme.megastructure && megaWeapon?.equipped && megaWeapon.overheated) {
    const heatRatio = Math.max(0, Math.min(1, (megaWeapon.overheatTimer ?? 0) / Math.max(0.1, megaWeapon.overheatDuration ?? 3.1)));
    const heatPulse = (0.55 + 0.45 * Math.sin(t * 11)) * heatRatio;
    if (megaWeapon.manualVent) {
      lanG += heatPulse * 0.22;
      lanB += heatPulse * 0.38;
    } else {
      lanR += heatPulse * 0.42;
      lanG += heatPulse * 0.10;
    }
  }
  const megaLanBase = layerLook?.lantern?.[3] ?? theme.megaLanternStrength ?? 0.68;
  const lanStrength = theme.megastructure
    ? (megaLanBase + lanceFlash * 1.55) * stalkerDim * (0.98 + 0.02 * Math.sin(t * 27.3))
    : 1.05 * flicker;

  // ==========================================================================
  // PASS DISPATCH: SKY / FLAT CASTING / HEIGHTMAP DDA / BILLBOARDS / OVERLAYS
  // ==========================================================================
  const floorHGrid = theme.megastructure && layout.floorH ? layout.floorH : null;
  const eyeZ = cam.eyeZ ?? 0.5;
  const rayDirX0 = dirX - planeX;
  const rayDirY0 = dirY - planeY;
  const rayDirX1 = dirX + planeX;
  const rayDirY1 = dirY + planeY;
  const invBufW = 1 / BUF_W;
  if (theme.megastructure) {
    fogDensity = layerLook?.fogDensity ?? theme.megaFogDensity ?? 0.105;
  }
  const maxHits = theme.openSky && !theme.megastructure ? 3 : 1;
  const maxDdaSteps = layout.id === 'megastructure-07' || layout.id === 'megastructure-08' ? 76 : layout.id === 'megastructure-09' ? 56 : theme.megastructure ? 52 : 42;
  let s07CleanMask = 0;
  if (layout.id === 'megastructure-07' && floorHGrid) {
    if ((floorHGrid[33]?.[24] ?? -12) > 0.015) s07CleanMask |= 1;
    if ((floorHGrid[20]?.[25] ?? -12) > 0.015) s07CleanMask |= 2;
    if ((floorHGrid[7]?.[27] ?? -12) > 0.015) s07CleanMask |= 4;
  }
  const s07CleanTexSet = s07CleanMask > 0 ? getCleanAbyssTextureSet() : null;
  const s08GlitchTexSet =
    layout.id === 'megastructure-08' && theme.id === 'biome-megastructure-08-breach'
      ? getCorruptedTrenchTextureSet()
      : null;
  const baseLayerEntry = getCachedLayer(state, activeBaseKey, activeBaseKey);
  const baseCompiledPortals = baseLayerEntry ? baseLayerEntry.compiledPortals : [];
  const W = 1280;
  const H = 720;
  const halfH = H * 0.5 + bobYFull + pitchFull;

  const fc: FramePassContext = {
    ctx,
    state,
    layout,
    theme: layerLook?.sky ? { ...theme, ...layerLook.sky } : theme,
    grid,
    entities,
    usedShrineIds,
    solidScenery,
    spriteCache,
    cam,
    stalker,
    megaEnemies,
    megaProjectiles,
    megaWeapon,
    nachtDrops,
    nachtBoxGlow,
    nachtBoxWeapon,
    nachtPapState,
    nachtRadioOn,
    nachtCoopPlayers,
    debugOverlay,
    liteMode,
    t,
    dt,
    angleDelta,
    BUF_W,
    BUF_H,
    invBufW,
    mapW,
    mapH,
    W,
    H,
    halfH,
    camX,
    camY,
    camAngle,
    dirX,
    dirY,
    planeX,
    planeY,
    invDet,
    eyeZ,
    halfHBuf,
    horizonRow,
    posZ,
    projH,
    projScreenH,
    activeFov,
    zoomFactor,
    rayDirX0,
    rayDirY0,
    rayDirX1,
    rayDirY1,
    texSet,
    s07CleanTexSet,
    s07CleanMask,
    s08GlitchTexSet,
    u32,
    zBuffer,
    floorHGrid,
    activeBaseKey,
    baseCompiledPortals,
    activeLights: [],
    numLights: 0,
    flicker,
    maxLights,
    maxHits,
    maxDdaSteps,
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
    staticLmW: 0,
    staticLmH: 0,
    staticLmR: null,
    staticLmG: null,
    staticLmB: null,
    dynOnlyLights: [],
    megaStripEnabled: false,
    megaStripR: 238,
    megaStripG: 66,
    megaStripB: 28,
    megaStripEm: 1.05,
    megaStripPulse: 1,
    megaStripMask: null,
    look: null,
    looks: new Map(),
  };
  fc.activeLights = getLayerLightsForFrameModule(fc, activeBaseKey, camX, camY);
  const dynOnly: DynamicLight[] = [];
  if (
    theme.megastructure &&
    stalker &&
    stalker.active &&
    stalker.phase !== 'DORMANT'
  ) {
    const sdx = stalker.dirX ?? 0;
    const sdy = stalker.dirY ?? 1;
    const isHunt = stalker.alertMode === 'CHASE' || stalker.phase === 'CHASE';
    const isAlert = stalker.alertMode === 'LENS' || stalker.phase === 'FROZEN';
    const scanRadius = isHunt ? 5.8 : isAlert ? 4.6 : 3.2;
    const scanLight: DynamicLight = {
      x: stalker.x + sdx * 0.45,
      y: stalker.y + sdy * 0.45,
      r: isHunt ? 1.0 : isAlert ? 1.0 : 0.86,
      g: isHunt ? 0.10 : isAlert ? 0.42 : 0.16,
      b: isHunt ? 0.08 : isAlert ? 0.08 : 0.08,
      radius: scanRadius,
      invRadiusSq: 1 / (scanRadius * scanRadius),
      intensity: isHunt
        ? 1.18 + 0.22 * Math.sin(t * 14.0)
        : isAlert
          ? 0.86
          : 0.42 + 0.08 * Math.sin(t * 5.2),
    };
    fc.activeLights = [...fc.activeLights, scanLight];
    dynOnly.push(scanLight);
  }
  if (theme.megastructure && megaEnemies.length > 0) {
    const fwLights: DynamicLight[] = [];
    for (let i = 0; i < megaEnemies.length; i++) {
      const en = megaEnemies[i];
      if (en.kind !== 'FIREWALL_CORE') continue;
      const isDying = en.destroyProgress !== undefined;
      const dp = Math.max(0, Math.min(1, en.destroyProgress ?? 0));
      if (en.state === 'DEAD' && !isDying) continue;
      if (isDying && dp >= 1) continue;
      const isS09Relay = en.id.startsWith('s09-relay-');
      const hpRatio = en.maxHp > 0 ? en.hp / en.maxHp : 0;
      const tele = en.state === 'TELEGRAPH' ? Math.max(0, Math.min(1, en.telegraphCharge ?? 0)) : 0;
      const teleBoost = tele * 0.45;
      const scaleMult = isS09Relay ? 0.62 : 1.0;

      let r = 0.12;
      let g = 0.70;
      let b = 1.0;
      let radius = isS09Relay ? 4.2 : 6.4;
      let intensity = (0.76 + teleBoost) * scaleMult;

      if (isDying) {
        const strobe = Math.sin(t * 42.0) > 0 ? 1 : 0;
        r = 1.0;
        g = 0.35 + strobe * 0.55;
        b = 0.25 + strobe * 0.65;
        radius = isS09Relay ? 5.0 : 8.5;
        intensity = (1.25 + strobe * 0.85) * (isS09Relay ? 0.65 : 1.0);
      } else if (en.shielded || en.invulnerable) {
        r = 0.18;
        g = 0.78;
        b = 1.0;
        radius = isS09Relay ? 4.4 : 7.2;
        intensity = (0.95 + Math.sin(t * 9.5) * 0.14 + teleBoost) * scaleMult;
      } else if (hpRatio > 0.66) {
        r = 0.12;
        g = 0.70;
        b = 1.0;
        radius = isS09Relay ? 4.2 : 6.4;
        intensity = (0.76 + Math.sin(t * 3.8) * 0.08 + teleBoost) * scaleMult;
      } else if (hpRatio > 0.33) {
        r = 1.0;
        g = 0.56;
        b = 0.12;
        radius = isS09Relay ? 4.4 : 6.8;
        intensity = (0.86 + Math.sin(t * 7.2) * 0.12 + teleBoost) * scaleMult;
      } else {
        r = 1.0;
        g = 0.22;
        b = 0.14;
        radius = isS09Relay ? 4.8 : 7.6;
        intensity = (1.02 + Math.sin(t * 14.0) * 0.22 + teleBoost) * (isS09Relay ? 0.65 : 1.0);
      }

      fwLights.push({
        x: en.x,
        y: en.y,
        r,
        g,
        b,
        radius,
        invRadiusSq: 1 / (radius * radius),
        intensity,
      });
    }
    if (fwLights.length > 0) {
      fc.activeLights = [...fc.activeLights, ...fwLights];
      for (let fwi = 0; fwi < fwLights.length; fwi++) {
        const srcEn = megaEnemies.find((e) => e.kind === 'FIREWALL_CORE' && e.x === fwLights[fwi].x && e.y === fwLights[fwi].y);
        if (srcEn && srcEn.id.startsWith('s09-relay-') && srcEn.destroyProgress === undefined) continue;
        dynOnly.push(fwLights[fwi]);
      }
    }
  }
  if (layout.id === 'mega-nacht-test' && (fc.nachtBoxGlow ?? 0) > 0) {
    const boxSc = (layout.scenery || []).find((s) => s.kind === 'MYSTERY_BOX');
    if (boxSc) {
      const isReady = fc.nachtBoxWeapon?.phase === 'READY';
      const pulse = 0.92 + 0.25 * Math.sin(t * 7.5);
      const boxLight: DynamicLight = {
        x: boxSc.x + 0.5,
        y: boxSc.y + 0.5,
        r: isReady ? 0.96 : 0.28,
        g: isReady ? 0.78 : 0.82,
        b: isReady ? 0.28 : 1.0,
        radius: 6.4,
        invRadiusSq: 1 / (6.4 * 6.4),
        intensity: 0.68 * pulse,
      };
      fc.activeLights = [...fc.activeLights, boxLight];
      dynOnly.push(boxLight);
    }
  }
  if (layerLook?.beacons) {
    // Warning lamps sweeping round: a small bright patch that circles where the lamp stands
    for (const bc of layerLook.beacons) {
      const a = t * bc.hz * Math.PI * 2 + bc.x;
      dynOnly.push({
        x: bc.x + Math.cos(a) * bc.radius * 0.42,
        y: bc.y + Math.sin(a) * bc.radius * 0.42,
        r: bc.rgb[0],
        g: bc.rgb[1],
        b: bc.rgb[2],
        radius: bc.radius,
        invRadiusSq: 1 / (bc.radius * bc.radius),
        intensity: bc.intensity,
      });
    }
  }
  fc.numLights = fc.activeLights.length;
  fc.dynOnlyLights = dynOnly;
  if (layerLook) fc.look = getFrameLook(fc, activeBaseKey);

  // Bake 2x sub-tile static lightmap for Megastructure sectors (excl. S03 pulsing red)
  if (
    theme.megastructure &&
    floorHGrid &&
    !theme.wrapAround &&
    !layerLook &&
    layout.id !== 'megastructure-03'
  ) {
    const lmKey = `${layout.id}|${activeBaseKey}|${mapW}x${mapH}`;
    const customRef = (activeBaseKey && layout.megaLayers?.[activeBaseKey]?.customLights) ?? null;
    if (state.staticLmKey !== lmKey || state.staticLmLightsRef !== customRef) {
      state.staticLmKey = lmKey;
      state.staticLmLightsRef = customRef;
      const lmW = mapW * 2;
      const lmH = mapH * 2;
      const lmLen = lmW * lmH;
      if (state.staticLmR.length !== lmLen) {
        state.staticLmR = new Float32Array(lmLen);
        state.staticLmG = new Float32Array(lmLen);
        state.staticLmB = new Float32Array(lmLen);
      } else {
        state.staticLmR.fill(0);
        state.staticLmG.fill(0);
        state.staticLmB.fill(0);
      }
      state.staticLmW = lmW;
      state.staticLmH = lmH;
      // The layer in play keeps its own lamps; the layout itself has none once it is split into layers
      const sLights = state.cachedLayerMap.get(activeBaseKey)?.staticLights ?? state.staticLights;
      // Sector 08's lamps overlap in one white room and would burn it out at full strength
      const lampGain = layout.id === 'megastructure-08' ? 0.36 : 1;
      for (let li = 0; li < sLights.length; li++) {
        const sl = sLights[li];
        const minLx = Math.max(0, Math.floor((sl.x - sl.radius) * 2));
        const maxLx = Math.min(lmW - 1, Math.ceil((sl.x + sl.radius) * 2));
        const minLy = Math.max(0, Math.floor((sl.y - sl.radius) * 2));
        const maxLy = Math.min(lmH - 1, Math.ceil((sl.y + sl.radius) * 2));
        for (let ly = minLy; ly <= maxLy; ly++) {
          const wy = (ly + 0.5) * 0.5;
          const ldy = wy - sl.y;
          const rowOff = ly * lmW;
          for (let lx = minLx; lx <= maxLx; lx++) {
            const wx = (lx + 0.5) * 0.5;
            const ldx = wx - sl.x;
            const d2 = ldx * ldx + ldy * ldy;
            const frac = d2 * sl.invRadiusSq;
            if (frac < 1) {
              const att = (1 - frac) * sl.intensity * lampGain;
              const idx = rowOff + lx;
              state.staticLmR[idx] += sl.r * att;
              state.staticLmG[idx] += sl.g * att;
              state.staticLmB[idx] += sl.b * att;
            }
          }
        }
      }
    }
    fc.staticLmW = state.staticLmW;
    fc.staticLmH = state.staticLmH;
    fc.staticLmR = state.staticLmR;
    fc.staticLmG = state.staticLmG;
    fc.staticLmB = state.staticLmB;
  }

  // Hoist Megastructure baked floor-strip palette + neighbor bitmask outside per-pixel loop
  const lid = layout.id;
  if (
    floorHGrid &&
    (lid === 'megastructure-00' ||
      lid === 'megastructure-01' ||
      lid === 'megastructure-02' ||
      lid === 'megastructure-04' ||
      lid === 'megastructure-05' ||
      lid === 'megastructure-06' ||
      lid === 'megastructure-09')
  ) {
    fc.megaStripEnabled = true;
    const isS06 = lid === 'megastructure-06';
    const isS06Amber = isS06 && layout.megaLayerId === '06-AMBER';
    fc.megaStripPulse = 0.78 + 0.22 * Math.sin(t * (isS06Amber ? 5.2 : isS06 ? 2.6 : 2.2));
    if (isS06) {
      fc.megaStripR = isS06Amber ? 255 : 238;
      fc.megaStripG = isS06Amber ? 172 : 66;
      fc.megaStripB = isS06Amber ? 42 : 28;
      fc.megaStripEm = isS06Amber ? 1.25 : 1.05;
    } else if (lid === 'megastructure-00') {
      fc.megaStripR = 72; fc.megaStripG = 198; fc.megaStripB = 244; fc.megaStripEm = 0.92;
    } else if (lid === 'megastructure-01') {
      const s01Ready = layout.megaLayerId === '01-L3' || layout.megaLayerId === '01-OPEN';
      fc.megaStripR = s01Ready ? 48 : 235;
      fc.megaStripG = s01Ready ? 224 : 168;
      fc.megaStripB = s01Ready ? 152 : 56;
      fc.megaStripEm = s01Ready ? 1.05 : 0.88;
    } else if (lid === 'megastructure-02') {
      const mId = layout.megaLayerId;
      if (mId === '02-ALARM' || mId === '02-COMBAT-OPEN' || mId === '02-COMBAT-LOCKED') {
        fc.megaStripR = 238; fc.megaStripG = 60; fc.megaStripB = 52; fc.megaStripEm = 1.05;
      } else if (mId === '02-STANDBY' || mId === '02-RETURN' || mId === '02-ELEVATOR') {
        fc.megaStripR = 48; fc.megaStripG = 224; fc.megaStripB = 132; fc.megaStripEm = 0.98;
      } else {
        fc.megaStripR = 56; fc.megaStripG = 189; fc.megaStripB = 248; fc.megaStripEm = 0.90;
      }
    } else if (lid === 'megastructure-04') {
      const s04Red = layout.megaLayerId === '04-OPEN' || layout.megaLayerId === '04-ABYSS';
      fc.megaStripR = s04Red ? 238 : 235;
      fc.megaStripG = s04Red ? 54 : 164;
      fc.megaStripB = s04Red ? 48 : 48;
      fc.megaStripEm = s04Red ? 1.08 : 0.92;
    } else if (lid === 'megastructure-05') {
      fc.megaStripR = 52; fc.megaStripG = 212; fc.megaStripB = 240; fc.megaStripEm = 0.96;
    } else {
      fc.megaStripR = 82; fc.megaStripG = 218; fc.megaStripB = 255; fc.megaStripEm = 1.04;
    }

    if (layerLook?.strip) [fc.megaStripR, fc.megaStripG, fc.megaStripB, fc.megaStripEm] = layerLook.strip;

    if (state.stripMaskGridRef !== floorHGrid || state.stripMask.length !== mapW * mapH) {
      state.stripMaskGridRef = floorHGrid;
      if (state.stripMask.length !== mapW * mapH) {
        state.stripMask = new Uint8Array(mapW * mapH);
      } else {
        state.stripMask.fill(0);
      }
      const isStripTile = (v: number | undefined) => v !== undefined && v < -0.02 && v > -0.15;
      for (let gy = 0; gy < mapH; gy++) {
        const row = floorHGrid[gy];
        if (!row) continue;
        for (let gx = 0; gx < mapW; gx++) {
          if (!isStripTile(row[gx])) continue;
          let m = 0;
          if (isStripTile(row[gx + 1])) m |= 1;
          if (isStripTile(row[gx - 1])) m |= 2;
          if (isStripTile(floorHGrid[gy + 1]?.[gx])) m |= 4;
          if (isStripTile(floorHGrid[gy - 1]?.[gx])) m |= 8;
          state.stripMask[gy * mapW + gx] = m;
        }
      }
    }
    fc.megaStripMask = state.stripMask;
  }

  let skipSky = false;
  if (theme.openSky && floorHGrid && layout.ceilH) {
    const skyKey = `${layout.id}|${activeBaseKey}|${mapW}x${mapH}`;
    if (state.skyEnclosedCacheKey !== skyKey) {
      state.skyEnclosedCacheKey = skyKey;
      let enclosed = true;
      const cGrid = layout.ceilH;
      const ctGrid = layout.ceilTopH || null;
      for (let sy = 0; sy < mapH && enclosed; sy++) {
        const gRow = layout.grid[sy];
        const cRow = cGrid[sy];
        const ctRow = ctGrid?.[sy];
        if (!gRow || !cRow) continue;
        for (let sx = 0; sx < mapW; sx++) {
          if (!isSolidDungeonTile(gRow[sx])) {
            const chVal = cRow[sx] ?? 99;
            const cthVal = ctRow ? (ctRow[sx] ?? 99) : 99;
            if (chVal >= 50 || cthVal < 50) {
              enclosed = false;
              break;
            }
          }
        }
      }
      state.skyEnclosedResult = enclosed;
    }
    skipSky = baseCompiledPortals.length === 0 && state.skyEnclosedResult;
  }

  if (theme.openSky && !skipSky) {
    renderSkyBackdrop(fc);
  }
  const probeOn = fpsPerfProbe.enabled;
  const pT0 = probeOn ? performance.now() : 0;
  if (!theme.openSky || !floorHGrid) {
    renderFlatCeilingAndFloor(fc);
  }
  if (floorHGrid) {
    ensureAcuityLuts(state, fogDensity, layerLook?.view ?? 1);
    renderHeightmapDda(fc);
    renderMegastructureBufProps(fc);
  } else {
    renderFlatWallDda(fc);
  }
  const pT1 = probeOn ? performance.now() : 0;
  state.offCtx.putImageData(state.imgData, 0, 0);
  const pT2 = probeOn ? performance.now() : 0;
  fpsPerfProbe.drawMs = 0;
  renderWorldBillboards(fc);
  renderForegroundAndDebug(fc);
  if (probeOn) {
    const pT3 = performance.now();
    fpsPerfProbe.rayMs = pT1 - pT0;
    fpsPerfProbe.putMs = pT2 - pT1;
    fpsPerfProbe.overlayMs = Math.max(0, pT3 - pT2 - fpsPerfProbe.drawMs);
  }
}
