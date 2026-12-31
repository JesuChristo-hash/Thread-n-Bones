import { getNachtMapConfig } from '../../../data/dungeonLayouts';
import {
  createFpsRendererState,
  fpsPerfProbe,
  renderDungeonFrame,
  type FpsCameraState,
  type FpsCoopPlayer,
} from '../../../utils/fpsRenderer';
import type { FpsGame, FpsSim } from '../fpsGame';
import type { LiveGeoState } from '../fpsGeo';
import { formatElev } from '../fpsWords';

interface DrawFrameFrame {
  activeGeo: LiveGeoState;
  cam: FpsCameraState;
  canvas: HTMLCanvasElement | null;
  dt: number;
  now: number;
}

/** Hands the renderer everything it needs for one picture. */
export function drawFrame(game: FpsGame, frame: DrawFrameFrame) {
  const {
    entitiesRef, layout, liteMode, megaDebugEnabledRef, megaDebugFlagsRef, megaEnemiesRef,
    megaProjectilesRef, megaStoryRef, megaWeaponRef, meleeStateRef, nachtSessionRef, rangeArmedRef,
    remoteCoopPlayersRef, rendererStateRef, s06AmberRef, s08BreachedRef, s08VaultRef, solidScenery,
    spriteCacheRef, stalkerEnabledRef, stalkerRef, theme, usedShrinesRef,
  } = game;
  const { activeGeo, cam, canvas, dt, now } = frame;

  if (canvas) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      if (!rendererStateRef.current) {
        rendererStateRef.current = createFpsRendererState();
      }
      const renderLayout = layout.megastructure
        ? {
            ...layout,
            megaLayerId: activeGeo.layerId,
            grid: activeGeo.grid,
            floorH: activeGeo.floorH,
            ceilH: activeGeo.ceilH,
            ceilTopH: activeGeo.ceilTopH,
            wallH: activeGeo.wallH,
            scenery: activeGeo.scenery,
            terminals: activeGeo.terminals,
            inscriptions: activeGeo.inscriptions,
            exit: activeGeo.exit,
            bulkheads: activeGeo.bulkheads,
            portalSwaps: activeGeo.portalSwaps,
            directionalLoops: activeGeo.directionalLoops,
            turnBackZones: activeGeo.turnBackZones,
            shiftZones: activeGeo.shiftZones,
          }
        : {
            ...layout,
            grid: activeGeo.grid,
            bulkheads: activeGeo.bulkheads,
            portalSwaps: activeGeo.portalSwaps,
          };
      const baseRenderTheme =
        layout.megastructure && activeGeo.wallHeightScaleOverride !== undefined
          ? { ...theme, wallHeightScale: activeGeo.wallHeightScaleOverride }
          : theme;
      const renderTheme =
        layout.id === 'megastructure-06' && s06AmberRef.current
          ? {
              ...baseRenderTheme,
              baseAmbientOverride: 0.34,
              megaFogDensity: 0.115,
              megaFogRgb: [50, 26, 7] as [number, number, number],
              megaLanternRgb: [1.16, 0.76, 0.26] as [number, number, number],
              megaLanternStrength: 0.74,
              ceilTop: '#1d0f04',
              ceilBottom: '#4e2708',
            }
          : layout.id === 'megastructure-08' && s08BreachedRef.current
            ? (() => {
                const kc = s08VaultRef.current.killedCount;
                if (kc >= 3) {
                  return {
                    ...baseRenderTheme,
                    id: 'biome-megastructure-08-breach',
                    megaStyle: 'TRENCH' as const,
                    wallHeightScale: 12.6,
                    baseAmbientOverride: 0.21,
                    megaFogDensity: 0.062,
                    megaFogRgb: [8, 14, 21] as [number, number, number],
                    megaLanternRgb: [0.84, 0.94, 1.0] as [number, number, number],
                    megaLanternStrength: 0.70,
                    voidColor: '#05080d',
                    ceilTop: '#04080e',
                    ceilBottom: '#102030',
                  };
                }
                if (kc === 2) {
                  return {
                    ...baseRenderTheme,
                    id: 'biome-megastructure-08-breach',
                    megaStyle: 'TRENCH' as const,
                    wallHeightScale: 12.6,
                    baseAmbientOverride: 0.11,
                    megaFogDensity: 0.092,
                    megaFogRgb: [19, 6, 9] as [number, number, number],
                    megaLanternRgb: [0.95, 0.78, 0.76] as [number, number, number],
                    megaLanternStrength: 0.64,
                    voidColor: '#090305',
                    ceilTop: '#060204',
                    ceilBottom: '#24090e',
                  };
                }
                if (kc === 1) {
                  return {
                    ...baseRenderTheme,
                    id: 'biome-megastructure-08-breach',
                    megaStyle: 'TRENCH' as const,
                    wallHeightScale: 12.6,
                    baseAmbientOverride: 0.14,
                    megaFogDensity: 0.084,
                    megaFogRgb: [11, 8, 12] as [number, number, number],
                    megaLanternRgb: [0.86, 0.90, 0.98] as [number, number, number],
                    megaLanternStrength: 0.66,
                    voidColor: '#060408',
                    ceilTop: '#040307',
                    ceilBottom: '#1a0e14',
                  };
                }
                return {
                  ...baseRenderTheme,
                  id: 'biome-megastructure-08-breach',
                  megaStyle: 'TRENCH' as const,
                  wallHeightScale: 12.6,
                  baseAmbientOverride: 0.23,
                  megaFogDensity: 0.064,
                  megaFogRgb: [12, 13, 18] as [number, number, number],
                  megaLanternRgb: [0.88, 0.93, 1.0] as [number, number, number],
                  megaLanternStrength: 0.68,
                  voidColor: '#06070c',
                  ceilTop: '#05060b',
                  ceilBottom: '#161420',
                };
              })()
            : layout.id === 'megastructure-09'
              ? (() => {
                  const end = megaStoryRef.current.megaEnding;
                  if (end === 'COMPLIANCE') {
                    return {
                      ...baseRenderTheme,
                      id: 'biome-megastructure-09',
                      megaStyle: 'ABYSS' as const,
                      wallHeightScale: 15.0,
                      baseAmbientOverride: 0.34,
                      megaFogDensity: 0.032,
                      megaFogRgb: [16, 36, 52] as [number, number, number],
                      megaLanternRgb: [0.80, 0.96, 1.0] as [number, number, number],
                      megaLanternStrength: 0.72,
                      voidColor: '#071420',
                      ceilTop: '#06121d',
                      ceilBottom: '#1f4d6e',
                    };
                  }
                  if (end === 'SEVERANCE') {
                    return {
                      ...baseRenderTheme,
                      id: 'biome-megastructure-09',
                      megaStyle: 'ABYSS' as const,
                      wallHeightScale: 15.0,
                      baseAmbientOverride: 0.06,
                      megaFogDensity: 0.078,
                      megaFogRgb: [8, 5, 7] as [number, number, number],
                      megaLanternRgb: [0.92, 0.80, 0.74] as [number, number, number],
                      megaLanternStrength: 0.62,
                      voidColor: '#030203',
                      ceilTop: '#020203',
                      ceilBottom: '#120709',
                    };
                  }
                  if (end === 'THIRD_PATH') {
                    return {
                      ...baseRenderTheme,
                      id: 'biome-megastructure-09',
                      megaStyle: 'ABYSS' as const,
                      wallHeightScale: 15.0,
                      baseAmbientOverride: 0.28,
                      megaFogDensity: 0.036,
                      megaFogRgb: [14, 24, 22] as [number, number, number],
                      megaLanternRgb: [1.0, 0.94, 0.78] as [number, number, number],
                      megaLanternStrength: 0.72,
                      voidColor: '#060c0a',
                      ceilTop: '#050b09',
                      ceilBottom: '#1c2f2a',
                    };
                  }
                  return baseRenderTheme;
                })()
              : baseRenderTheme;
      renderDungeonFrame({
        ctx,
        state: rendererStateRef.current,
        now,
        cam,
        pos: { x: Math.floor(cam.x), y: Math.floor(cam.y) },
        dirAngle: cam.angle,
        grid: activeGeo.grid,
        layout: renderLayout,
        theme: renderTheme,
        entities: entitiesRef.current,
        usedShrineIds: usedShrinesRef.current,
        solidScenery: layout.megastructure ? activeGeo.solidScenery : solidScenery,
        spriteCache: spriteCacheRef.current,
        liteMode,
        stalker: layout.megastructure && stalkerEnabledRef.current ? stalkerRef.current : null,
        megaEnemies:
          layout.megastructure && !(layout.id === 'megastructure-04' && activeGeo.layerId === '04-ABYSS')
            ? megaEnemiesRef.current
            : [],
        megaProjectiles: layout.megastructure ? megaProjectilesRef.current : [],
        megaWeapon: layout.megastructure
          ? (() => {
              const nsN = nachtSessionRef.current;
              const isN = layout.id === 'mega-nacht-test';
              const curWid = megaWeaponRef.current.weaponId ?? 'ARC_LANCE';
              const soleForging =
                isN &&
                nsN.packAPunch.phase !== 'IDLE' &&
                nsN.weapons.length === 1 &&
                nsN.packAPunch.weaponId === curWid;
              return {
                ...megaWeaponRef.current,
                equipped:
                  !soleForging &&
                  (layout.id === 'mega-combat-test-range' || isN
                    ? rangeArmedRef.current
                    : megaStoryRef.current.hasMegaWeapon),
                upgraded: isN && Boolean(nsN.upgradedWeapons[curWid]),
                meleeSwing: isN ? meleeStateRef.current.slashFlash : 0,
              };
            })()
          : null,
        nachtDrops: layout.id === 'mega-nacht-test' ? nachtSessionRef.current.drops : undefined,
        nachtBoxGlow:
          layout.id === 'mega-nacht-test' &&
          (nachtSessionRef.current.mysteryBox.phase === 'ROLLING' ||
            nachtSessionRef.current.mysteryBox.phase === 'READY')
            ? 1
            : 0,
        nachtBoxWeapon:
          layout.id === 'mega-nacht-test' &&
          (nachtSessionRef.current.mysteryBox.phase === 'ROLLING' ||
            nachtSessionRef.current.mysteryBox.phase === 'READY') &&
          nachtSessionRef.current.mysteryBox.displayWeapon
            ? {
                weaponId: nachtSessionRef.current.mysteryBox.displayWeapon,
                phase: nachtSessionRef.current.mysteryBox.phase,
                lift:
                  nachtSessionRef.current.mysteryBox.phase === 'READY'
                    ? 1
                    : Math.max(0, Math.min(1, (3.2 - nachtSessionRef.current.mysteryBox.timer) / 2.2)),
                urgent:
                  nachtSessionRef.current.mysteryBox.phase === 'READY' &&
                  nachtSessionRef.current.mysteryBox.timer <= 3.0,
              }
            : null,
        nachtPapState:
          layout.id === 'mega-nacht-test'
            ? {
                phase: nachtSessionRef.current.packAPunch.phase,
                weaponId: nachtSessionRef.current.packAPunch.weaponId,
                progress:
                  nachtSessionRef.current.packAPunch.phase === 'FORGING'
                    ? Math.max(0, Math.min(1, 1 - nachtSessionRef.current.packAPunch.timer / 2.8))
                    : 1,
              }
            : null,
        nachtRadioOn: layout.id === 'mega-nacht-test' && nachtSessionRef.current.radioOn,
        nachtCoopPlayers:
          layout.id === 'mega-nacht-test' && remoteCoopPlayersRef.current.size > 0
            ? (() => {
                const alpha = Math.min(1, 1 - Math.exp(-14 * Math.min(0.1, dt)));
                const list: FpsCoopPlayer[] = [];
                const nowMs = performance.now();
                for (const [id, rp] of remoteCoopPlayersRef.current.entries()) {
                  if (nowMs - rp.lastSeen > 8000) {
                    remoteCoopPlayersRef.current.delete(id);
                    continue;
                  }
                  const d = Math.hypot(rp.tx - rp.x, rp.ty - rp.y);
                  if (d > 6) {
                    rp.x = rp.tx;
                    rp.y = rp.ty;
                    rp.angle = rp.tangle;
                  } else {
                    rp.x += (rp.tx - rp.x) * alpha;
                    rp.y += (rp.ty - rp.y) * alpha;
                    let da = ((rp.tangle - rp.angle + Math.PI) % (Math.PI * 2)) - Math.PI;
                    if (da < -Math.PI) da += Math.PI * 2;
                    rp.angle += da * alpha;
                  }
                  list.push(rp);
                }
                return list;
              })()
            : undefined,
        debugOverlay: layout.megastructure && megaDebugEnabledRef.current ? megaDebugFlagsRef.current : undefined,
      });
    }
  }
}

interface ShowElevationFrame {
  activeGeo: LiveGeoState;
  cam: FpsCameraState;
  now: number;
  sim: FpsSim;
}

/** The elevation on the plaque, and the times it is plainly wrong. */
export function showElevation(game: FpsGame, frame: ShowElevationFrame) {
  const { elevReadoutRef, layout } = game;
  const { activeGeo, cam, now, sim } = frame;

  if (layout.megastructure && elevReadoutRef.current && now - sim.lastHudUpdate >= 150) {
    sim.lastHudUpdate = now;
    if (now >= sim.nextGlitchAt && sim.elevOverrideUntil < now) {
      sim.elevOverrideUntil = now + 3200;
      sim.nextGlitchAt = now + 32000 + Math.random() * 26000;
      const glitches = [
        'CH-R // DIRECTIVE ACTIVE',
        'HEMISPHERE SYNC // FAULT',
        'ELEV +04.2 // OVERFLOW',
        'CH-R CARRIER // 0.00 DB',
      ];
      sim.elevOverrideText = glitches[Math.floor(Math.random() * glitches.length)];
    }
    if (sim.elevOverrideUntil > now && sim.elevOverrideText) {
      elevReadoutRef.current.textContent = sim.elevOverrideText;
    } else if (activeGeo.elevLabelOverride) {
      elevReadoutRef.current.textContent = activeGeo.elevLabelOverride;
    } else {
      const depth = layout.megaDepth ?? 0;
      const mw = activeGeo.grid[0].length;
      const mh = activeGeo.grid.length;
      const curGx = ((Math.floor(cam.x) % mw) + mw) % mw;
      const curGy = ((Math.floor(cam.y) % mh) + mh) % mh;
      const gH = activeGeo.floorH ? activeGeo.floorH[curGy]?.[curGx] ?? 0 : 0;
      const relElev = (-1 - depth + gH * 0.35).toFixed(1);
      elevReadoutRef.current.textContent =
        layout.id === 'mega-combat-test-range'
          ? `ELEV ${relElev}M // SANDBOX RANGE-01`
          : layout.id === 'mega-nacht-test'
            ? (() => {
                const mapCfg = getNachtMapConfig(layout.nachtMapId);
                const fl = mapCfg.floorLabels?.[cam.x >= 32 ? 1 : 0] ?? (cam.x >= 32 ? '2F UPPER DECK' : '1F GROUND');
                return `${fl} // ${mapCfg.shortName}`;
              })()
            : `ELEV ${formatElev(Number(relElev))} // LAYER ${activeGeo.layerId}`;
    }
  }
}

interface ShowPerfFrame {
  automapMs: number;
  perfOn: boolean;
  perfT0: number;
}

/** The frame times, for ?perf. */
export function showPerf(game: FpsGame, frame: ShowPerfFrame) {
  const { layout, modalPausedRef, perfAccumRef, perfOverlayRef } = game;
  const { automapMs, perfOn, perfT0 } = frame;

  if (perfOn) {
    const pf = perfAccumRef.current;
    const nowP = performance.now();
    const dtFrame = nowP - pf.lastRaf;
    pf.lastRaf = nowP;
    if (!modalPausedRef.current && dtFrame > 0 && dtFrame < 500) {
      pf.frameMs.push(dtFrame);
      pf.jsMs.push(nowP - perfT0);
      pf.rayMs.push(fpsPerfProbe.rayMs);
      pf.putMs.push(fpsPerfProbe.putMs);
      pf.drawMs.push(fpsPerfProbe.drawMs);
      pf.overlayMs.push(fpsPerfProbe.overlayMs);
      pf.automapMs.push(automapMs);
    }
    if (nowP - pf.lastPaint >= 500 && pf.frameMs.length > 0 && perfOverlayRef.current) {
      pf.lastPaint = nowP;
      const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
      const sorted = [...pf.frameMs].sort((x, y) => x - y);
      const p95 = sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] : 0;
      const fm = avg(pf.frameMs);
      perfOverlayRef.current.textContent =
        `PERF ${layout.id} ${layout.megastructure ? 'S0' + (layout.megaDepth ?? 0) : ''}\n` +
        `fps ${fm > 0 ? (1000 / fm).toFixed(1) : '--'}  frame ${fm.toFixed(1)}ms  p95 ${p95.toFixed(1)}ms\n` +
        `js(total) ${avg(pf.jsMs).toFixed(2)}ms\n` +
        ` raycast ${avg(pf.rayMs).toFixed(2)}  upload ${avg(pf.putMs).toFixed(2)}\n` +
        ` blit ${avg(pf.drawMs).toFixed(2)}  overlay ${avg(pf.overlayMs).toFixed(2)}\n` +
        ` automap ${avg(pf.automapMs).toFixed(2)}\n` +
        `n=${pf.frameMs.length}`;
      pf.frameMs.length = 0; pf.jsMs.length = 0; pf.rayMs.length = 0; pf.putMs.length = 0;
      pf.drawMs.length = 0; pf.overlayMs.length = 0; pf.automapMs.length = 0;
    }
  } else if (perfOverlayRef.current && perfOverlayRef.current.textContent) {
    perfOverlayRef.current.textContent = '';
  }
}
