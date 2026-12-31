import { getNachtMapConfig, isSolidDungeonTile } from '../../../data/dungeonLayouts';
import { drawMegaSensor } from '../../../utils/megaSensor';
import type { FpsGame } from '../fpsGame';

/** The map, small in its corner or whole in its window. */
export function drawAutomap(game: FpsGame, targetCanvas: HTMLCanvasElement | null, fullMode: boolean) {
  const {
    camRef, entitiesRef, layout, liveGeoRef, megaDebugEnabledRef, megaDebugFlagsRef, megaEnemiesRef,
    mode, nachtSessionRef, remoteCoopPlayersRef, simRef, solidScenery, stalkerEnabledRef, stalkerRef,
    theme, usedShrinesRef, visitedRef, wayfinderRef,
  } = game;

  if (!targetCanvas) return;
  const mctx = targetCanvas.getContext('2d');
  if (!mctx) return;

  const W = targetCanvas.width;
  const H = targetCanvas.height;
  const vis = visitedRef.current;
  const activeGrid = liveGeoRef.current.grid;
  const mapH = activeGrid.length;
  const mapW = activeGrid[0]?.length || 1;
  const isZealotMap = !layout.megastructure && layout.id === 'post-boss-zealot';
  let drawMapW = mapW;
  if (isZealotMap) {
    const eastDiscovered = camRef.current.x >= 10.5 || vis.has('11,8');
    if (!eastDiscovered) {
      drawMapW = 11;
    } else {
      let maxVisitedX = Math.floor(camRef.current.x);
      for (const key of vis) {
        const comma = key.indexOf(',');
        if (comma > 0) {
          const vx = parseInt(key.slice(0, comma), 10);
          if (Number.isFinite(vx) && vx > maxVisitedX) maxVisitedX = vx;
        }
      }
      drawMapW = Math.min(mapW, Math.max(11, maxVisitedX + 2));
    }
  }
  const cellPx = Math.min((W - 16) / drawMapW, (H - 16) / mapH);
  const offX = (W - drawMapW * cellPx) * 0.5;
  const offY = (H - mapH * cellPx) * 0.5;

  mctx.clearRect(0, 0, W, H);
  mctx.fillStyle = fullMode ? 'rgba(9, 7, 9, 0.94)' : 'rgba(8, 7, 9, 0.86)';
  mctx.fillRect(0, 0, W, H);

  if (layout.megastructure) {
    const tSec = performance.now() * 0.001;
    mctx.imageSmoothingEnabled = false;
    mctx.fillStyle = '#090d12';
    mctx.fillRect(0, 0, W, H);

    const dbg = megaDebugFlagsRef.current;
    if (layout.id === 'mega-nacht-test') {
      const ag = liveGeoRef.current;
      const fh = ag.floorH;
      const ns = nachtSessionRef.current;
      const curFloor: 1 | 2 = camRef.current.x < 32 ? 1 : 2;
      const xStart = curFloor === 1 ? 0 : 32;
      const sliceW = 32;
      const sliceH = mapH;
      const nCellPx = Math.min((W - 12) / sliceW, (H - 12) / sliceH);
      const nOffX = (W - sliceW * nCellPx) * 0.5;
      const nOffY = (H - sliceH * nCellPx) * 0.5;
      const cw = Math.ceil(nCellPx);
      const mapCfg = getNachtMapConfig(ns.mapId);
      const getNachtZoneForPos = mapCfg.zoneAt;

      for (let y = 0; y < sliceH; y++) {
        for (let lx = 0; lx < sliceW; lx++) {
          const x = xStart + lx;
          const cell = activeGrid[y]?.[x] ?? 1;
          const cx = nOffX + lx * nCellPx;
          const cy = nOffY + y * nCellPx;
          const tileFh = fh ? (fh[y]?.[x] ?? 0) : 0;
          const tileZone = getNachtZoneForPos(x + 0.5, y + 0.5);
          const zoneLocked = tileZone !== 'EXTERIOR' && !ns.unlockedZones[tileZone];
          if (cell === 16) {
            mctx.fillStyle = '#f97316';
          } else if (cell === 18) {
            mctx.fillStyle = '#fb923c';
          } else if (zoneLocked) {
            mctx.fillStyle = isSolidDungeonTile(cell) ? '#20262e' : '#0f1318';
          } else if (cell === 15) {
            const bar = ns.barriers.find((b) => b.x === x && b.y === y);
            mctx.fillStyle = bar && bar.planks === 0 ? '#ef4444' : '#fbbf24';
          } else if (cell === 17) {
            mctx.fillStyle = '#22d3ee';
          } else if (cell === 6) {
            mctx.fillStyle = '#2dd4bf';
          } else if (isSolidDungeonTile(cell)) {
            mctx.fillStyle = '#475569';
          } else if (tileFh <= -1.0) {
            mctx.fillStyle = '#06090d';
          } else if (tileFh > 0.05) {
            mctx.fillStyle = '#1e3a5f';
          } else if (tileFh < -0.01) {
            mctx.fillStyle = '#0f172a';
          } else {
            mctx.fillStyle = '#1e293b';
          }
          mctx.fillRect(cx, cy, cw, cw);
        }
      }

      if (curFloor === mapCfg.mysteryBoxPos.floor && ns.unlockedZones[getNachtZoneForPos(mapCfg.mysteryBoxPos.x + 0.5, mapCfg.mysteryBoxPos.y + 0.5) as 'HELP_ROOM']) {
        const bx = nOffX + (mapCfg.mysteryBoxPos.x - xStart + 0.5) * nCellPx;
        const by = nOffY + (mapCfg.mysteryBoxPos.y + 0.5) * nCellPx;
        const boxGlow =
          ns.mysteryBox.phase === 'ROLLING' || ns.mysteryBox.phase === 'READY'
            ? '#67e8f9'
            : '#fbbf24';
        mctx.fillStyle = boxGlow;
        mctx.fillRect(
          bx - Math.max(2, nCellPx * 0.35),
          by - Math.max(2, nCellPx * 0.25),
          Math.max(4, nCellPx * 0.7),
          Math.max(3, nCellPx * 0.5)
        );
      }

      for (const pk of mapCfg.perks) {
        if (pk.floor !== curFloor) continue;
        const pkZone = getNachtZoneForPos(pk.x + 0.5, pk.y + 0.5);
        if (pkZone !== 'EXTERIOR' && !ns.unlockedZones[pkZone]) continue;
        const pxp = nOffX + (pk.x - xStart + 0.5) * nCellPx;
        const pyp = nOffY + (pk.y + 0.5) * nCellPx;
        const owned = Boolean(ns.perks[pk.id]);
        const sz = Math.max(3, nCellPx * (owned ? 0.55 : 0.42));
        mctx.fillStyle = pk.color;
        mctx.fillRect(pxp - sz * 0.5, pyp - sz * 0.5, sz, sz);
        if (owned) {
          mctx.strokeStyle = '#ffffff';
          mctx.lineWidth = 1;
          mctx.strokeRect(pxp - sz * 0.5 - 1, pyp - sz * 0.5 - 1, sz + 2, sz + 2);
        }
      }

      if (curFloor === mapCfg.papPos.floor && ns.unlockedZones.UPSTAIRS) {
        const papX = nOffX + (mapCfg.papPos.x - xStart + 0.5) * nCellPx;
        const papY = nOffY + (mapCfg.papPos.y + 0.5) * nCellPx;
        const papSz = Math.max(4, nCellPx * 0.65);
        mctx.fillStyle = ns.packAPunch.phase !== 'IDLE' ? '#f0abfc' : '#c084fc';
        mctx.fillRect(papX - papSz * 0.5, papY - papSz * 0.5, papSz, papSz);
      }

      if (curFloor === mapCfg.radioPos.floor) {
        const radX = nOffX + (mapCfg.radioPos.x - xStart + 0.5) * nCellPx;
        const radY = nOffY + (mapCfg.radioPos.y + 0.5) * nCellPx;
        mctx.fillStyle = ns.radioOn && Math.sin(tSec * 8) > 0 ? '#86efac' : '#22c55e';
        mctx.beginPath();
        mctx.arc(radX, radY, Math.max(2, nCellPx * 0.28), 0, Math.PI * 2);
        mctx.fill();
      }

      for (const dr of ns.drops) {
        if (dr.floor !== curFloor) continue;
        const dxp = nOffX + (dr.x - xStart) * nCellPx;
        const dyp = nOffY + dr.y * nCellPx;
        const pulse = 0.7 + 0.3 * Math.sin(tSec * 6 + dr.bobPhase);
        mctx.fillStyle =
          dr.kind === 'MAX_AMMO'
            ? `rgba(74, 222, 128, ${pulse.toFixed(2)})`
            : dr.kind === 'INSTA_KILL'
              ? `rgba(248, 113, 113, ${pulse.toFixed(2)})`
              : dr.kind === 'DOUBLE_POINTS'
                ? `rgba(250, 204, 21, ${pulse.toFixed(2)})`
                : dr.kind === 'NUKE'
                  ? `rgba(251, 146, 60, ${pulse.toFixed(2)})`
                  : `rgba(56, 189, 248, ${pulse.toFixed(2)})`;
        const rD = Math.max(2.6, nCellPx * 0.36);
        mctx.beginPath();
        mctx.moveTo(dxp, dyp - rD);
        mctx.lineTo(dxp + rD, dyp);
        mctx.lineTo(dxp, dyp + rD);
        mctx.lineTo(dxp - rD, dyp);
        mctx.closePath();
        mctx.fill();
      }

      if (megaDebugEnabledRef.current && dbg.showBoundaries) {
        for (const swp of ag.portalSwaps) {
          const sx0 = Math.min(swp.x0, swp.x1);
          const sx1 = Math.max(swp.x0, swp.x1) + 1;
          if ((sx0 < 32 ? 1 : 2) !== curFloor) continue;
          const sy0 = Math.min(swp.y0, swp.y1);
          const sy1 = Math.max(swp.y0, swp.y1) + 1;
          mctx.strokeStyle = '#22d3ee';
          mctx.lineWidth = 1.2;
          mctx.strokeRect(
            nOffX + (sx0 - xStart) * nCellPx,
            nOffY + sy0 * nCellPx,
            (sx1 - sx0) * nCellPx,
            (sy1 - sy0) * nCellPx
          );
        }
      }

      const playerZone = getNachtZoneForPos(camRef.current.x, camRef.current.y);
      for (const en of megaEnemiesRef.current) {
        if (en.state === 'DEAD') continue;
        const eFloor: 1 | 2 = en.x < 32 ? 1 : 2;
        if (eFloor !== curFloor) continue;
        if (getNachtZoneForPos(en.x, en.y) !== playerZone) continue;
        const ex = nOffX + (en.x - xStart) * nCellPx;
        const ey = nOffY + en.y * nCellPx;
        mctx.fillStyle =
          en.kind === 'CYBORG_HEAVY'
            ? '#e879f9'
            : en.kind === 'CYBORG_HOUND'
              ? '#f59e0b'
              : '#ef4444';
        const dotR =
          en.kind === 'CYBORG_HEAVY'
            ? Math.max(2.6, nCellPx * 0.38)
            : Math.max(1.8, nCellPx * 0.28);
        mctx.beginPath();
        mctx.arc(ex, ey, dotR, 0, Math.PI * 2);
        mctx.fill();
      }

      // Remote co-op squad markers
      for (const rp of remoteCoopPlayersRef.current.values()) {
        const rFloor: 1 | 2 = rp.x < 32 ? 1 : 2;
        if (rFloor !== curFloor) continue;
        const rxm = nOffX + (rp.x - xStart) * nCellPx;
        const rym = nOffY + rp.y * nCellPx;
        mctx.save();
        mctx.translate(rxm, rym);
        mctx.rotate(rp.angle);
        mctx.fillStyle = rp.downed ? '#ef4444' : rp.color || '#f59e0b';
        mctx.beginPath();
        mctx.moveTo(4.5, 0);
        mctx.lineTo(-3.5, -3);
        mctx.lineTo(-1.8, 0);
        mctx.lineTo(-3.5, 3);
        mctx.closePath();
        mctx.fill();
        mctx.restore();
      }

      const px = nOffX + (camRef.current.x - xStart) * nCellPx;
      const py = nOffY + camRef.current.y * nCellPx;
      const ang = camRef.current.angle;
      mctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      mctx.beginPath();
      mctx.moveTo(px, py);
      mctx.arc(px, py, nCellPx * 3.0, ang - 0.62, ang + 0.62);
      mctx.closePath();
      mctx.fill();

      mctx.save();
      mctx.translate(px, py);
      mctx.rotate(ang);
      mctx.fillStyle = '#ffffff';
      mctx.beginPath();
      mctx.moveTo(5, 0);
      mctx.lineTo(-4, -3.5);
      mctx.lineTo(-2, 0);
      mctx.lineTo(-4, 3.5);
      mctx.closePath();
      mctx.fill();
      mctx.restore();

      mctx.fillStyle = '#94a3b8';
      mctx.font = fullMode ? 'bold 10px monospace' : 'bold 7.5px monospace';
      mctx.textAlign = 'left';
      mctx.fillText(
        mapCfg.floorLabels?.[curFloor === 2 ? 1 : 0] ?? (curFloor === 2 ? '2F // UPPER' : '1F // GROUND'),
        6,
        fullMode ? 14 : 10
      );
      return;
    }

    if (megaDebugEnabledRef.current && (dbg.showBoundaries || dbg.highlightStalker)) {
      const ag = liveGeoRef.current;
      const fh = ag.floorH;
      for (let y = 0; y < mapH; y++) {
        for (let x = 0; x < mapW; x++) {
          const cell = activeGrid[y][x];
          const cx = offX + x * cellPx;
          const cy = offY + y * cellPx;
          const cw = Math.ceil(cellPx);
          if (cell === 4) mctx.fillStyle = '#e2e8f0';
          else if (cell === 9) mctx.fillStyle = '#ef4444';
          else if (cell === 6) mctx.fillStyle = '#2dd4bf';
          else if (cell === 10) mctx.fillStyle = '#38bdf8';
          else if (cell === 15) mctx.fillStyle = '#fbbf24';
          else if (cell === 16) mctx.fillStyle = '#f97316';
          else if (cell === 17) mctx.fillStyle = '#22d3ee';
          else if (isSolidDungeonTile(cell)) mctx.fillStyle = '#334155';
          else if (fh && (fh[y]?.[x] ?? 0) <= -5.5) mctx.fillStyle = '#05070a';
          else mctx.fillStyle = '#131b24';
          mctx.fillRect(cx, cy, cw, cw);
        }
      }
      if (dbg.showBoundaries) {
        for (const swp of ag.portalSwaps) {
          const x0 = Math.min(swp.x0, swp.x1);
          const x1 = Math.max(swp.x0, swp.x1) + 1;
          const y0 = Math.min(swp.y0, swp.y1);
          const y1 = Math.max(swp.y0, swp.y1) + 1;
          mctx.strokeStyle = '#22d3ee';
          mctx.lineWidth = 1.5;
          mctx.strokeRect(offX + x0 * cellPx, offY + y0 * cellPx, (x1 - x0) * cellPx, (y1 - y0) * cellPx);
        }
        for (const lp of ag.directionalLoops) {
          mctx.strokeStyle = '#f472b6';
          mctx.lineWidth = 1.2;
          mctx.beginPath();
          mctx.arc(offX + lp.centerX * cellPx, offY + lp.centerY * cellPx, lp.maxRadius * cellPx, 0, Math.PI * 2);
          mctx.stroke();
        }
        for (const tb of ag.turnBackZones) {
          mctx.strokeStyle = '#a78bfa';
          mctx.lineWidth = 1.2;
          mctx.beginPath();
          mctx.arc(offX + tb.centerX * cellPx, offY + tb.centerY * cellPx, tb.maxRadius * cellPx, 0, Math.PI * 2);
          mctx.stroke();
        }
        for (const shz of ag.shiftZones) {
          mctx.strokeStyle = '#fbbf24';
          mctx.lineWidth = 1.2;
          mctx.strokeRect(offX + shz.x * cellPx, offY + shz.y * cellPx, shz.w * cellPx, shz.h * cellPx);
        }
      }
      if (dbg.highlightStalker && stalkerEnabledRef.current && stalkerRef.current.active) {
        const st = stalkerRef.current;
        const stPx = offX + st.x * cellPx;
        const stPy = offY + st.y * cellPx;
        const pulse = 0.65 + 0.35 * Math.sin(tSec * 7);
        mctx.fillStyle = st.phase === 'DORMANT' ? 'rgba(148, 163, 184, 0.8)' : `rgba(239, 68, 68, ${pulse.toFixed(2)})`;
        mctx.beginPath();
        mctx.arc(stPx, stPy, Math.max(3, cellPx * 0.45), 0, Math.PI * 2);
        mctx.fill();
        mctx.strokeStyle = '#fef2f2';
        mctx.lineWidth = 1;
        mctx.stroke();
      }
      if (layout.id === 'mega-nacht-test') {
        for (const en of megaEnemiesRef.current) {
          if (en.state === 'DEAD') continue;
          const ex = offX + en.x * cellPx;
          const ey = offY + en.y * cellPx;
          mctx.fillStyle =
            en.kind === 'CYBORG_HEAVY'
              ? '#e879f9'
              : en.kind === 'CYBORG_HOUND'
                ? '#f59e0b'
                : '#ef4444';
          const dotR =
            en.kind === 'CYBORG_HEAVY'
              ? Math.max(2.8, cellPx * 0.38)
              : Math.max(2.0, cellPx * 0.28);
          mctx.beginPath();
          mctx.arc(ex, ey, dotR, 0, Math.PI * 2);
          mctx.fill();
        }
      }
      // Player arrow
      const px = offX + camRef.current.x * cellPx;
      const py = offY + camRef.current.y * cellPx;
      mctx.save();
      mctx.translate(px, py);
      mctx.rotate(camRef.current.angle);
      mctx.fillStyle = '#ffffff';
      mctx.beginPath();
      mctx.moveTo(5, 0);
      mctx.lineTo(-4, -3.5);
      mctx.lineTo(-2, 0);
      mctx.lineTo(-4, 3.5);
      mctx.closePath();
      mctx.fill();
      mctx.restore();
      mctx.fillStyle = '#67e8f9';
      mctx.font = fullMode ? 'bold 10px monospace' : 'bold 7.5px monospace';
      mctx.textAlign = 'left';
      mctx.fillText(
        `DBG [${ag.layerId}]${dbg.highlightStalker ? ` // ST:${stalkerEnabledRef.current ? stalkerRef.current.phase : 'OFF'}` : ''}`,
        6,
        fullMode ? 14 : 10
      );
      return;
    }

    // Crisp uncalibrated coordinate grid & center reticle crosshairs
    const step = fullMode ? 24 : 16;
    const cx = Math.floor(W * 0.5);
    const cy = Math.floor(H * 0.5);
    mctx.fillStyle = 'rgba(100, 116, 139, 0.14)';
    for (let gx = cx % step; gx < W; gx += step) {
      mctx.fillRect(Math.floor(gx), 0, 1, H);
    }
    for (let gy = cy % step; gy < H; gy += step) {
      mctx.fillRect(0, Math.floor(gy), W, 1);
    }

    const isRange = layout.id === 'mega-combat-test-range';
    if (isRange) {
      // Pixel-stepped dead telemetry pulse box + axis ticks
      const maxHalf = Math.floor(Math.min(W, H) * 0.42);
      const sweepR = Math.floor(((tSec * 0.35) % 1) * maxHalf);
      const ringAlpha = (0.30 * (1 - sweepR / Math.max(1, maxHalf))).toFixed(2);
      mctx.fillStyle = `rgba(148, 163, 184, ${ringAlpha})`;
      if (sweepR > 2) {
        mctx.fillRect(cx - sweepR, cy - sweepR, sweepR * 2, 1);
        mctx.fillRect(cx - sweepR, cy + sweepR, sweepR * 2, 1);
        mctx.fillRect(cx - sweepR, cy - sweepR, 1, sweepR * 2);
        mctx.fillRect(cx + sweepR, cy - sweepR, 1, sweepR * 2);
      }
    } else {
      // No map is ever drawn down here: only what the walls in sight send back
      drawMegaSensor(mctx, cx, cy, {
        grid: activeGrid,
        swaps: liveGeoRef.current.portalSwaps,
        x: camRef.current.x,
        y: camRef.current.y,
        t: tSec,
        half: Math.floor(Math.min(W, H) * 0.46),
        full: fullMode,
      });
    }

    // Integer-snapped interference noise ticks
    const tickCount = fullMode ? 48 : 18;
    mctx.fillStyle = 'rgba(148, 163, 184, 0.24)';
    for (let k = 0; k < tickCount; k++) {
      const seed = Math.floor(tSec * 9) * 31 + k * 97;
      const nx = ((Math.sin(seed * 12.9898) * 43758.5453) % 1 + 1) % 1;
      const ny = ((Math.sin(seed * 78.233) * 43758.5453) % 1 + 1) % 1;
      mctx.fillRect(Math.floor(nx * W), Math.floor(ny * H), fullMode ? 3 : 2, 1);
    }

    // Centered heading arrow rotated by cam.angle + unreliable compassBias
    const ang = camRef.current.angle + simRef.current.compassBias;
    mctx.save();
    mctx.translate(cx, cy);
    mctx.rotate(ang);
    mctx.fillStyle = '#cbd5e1';
    mctx.beginPath();
    mctx.moveTo(6, 0);
    mctx.lineTo(-4, -4);
    mctx.lineTo(-2, 0);
    mctx.lineTo(-4, 4);
    mctx.closePath();
    mctx.fill();
    mctx.restore();

    // Subtle integer scanlines & dead signal header
    mctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
    for (let sy = 0; sy < H; sy += 3) {
      mctx.fillRect(0, sy, W, 1);
    }
    mctx.fillStyle = 'rgba(220, 38, 38, 0.78)';
    mctx.font = fullMode ? 'bold 11px monospace' : 'bold 8px monospace';
    mctx.textAlign = 'center';
    mctx.fillText(isRange ? (fullMode ? 'NO CARTOGRAPHY SIGNAL // LAYER DESYNC' : 'SIGNAL // LOST') : fullMode ? 'NO CARTOGRAPHY SIGNAL // WALL ECHO ONLY' : 'ECHO ONLY', cx, fullMode ? 22 : 12);
    return;
  }

  const showAll = mode === 'POST_BOSS' || wayfinderRef.current;

  for (let y = 0; y < mapH; y++) {
    for (let x = 0; x < drawMapW; x++) {
      const explored = isZealotMap && x >= 11 ? vis.has(`${x},${y}`) : showAll || vis.has(`${x},${y}`);
      if (!explored) continue;
      const cellVal = activeGrid[y][x];
      const cx = offX + x * cellPx;
      const cy = offY + y * cellPx;
      if (cellVal === 9) {
        mctx.fillStyle = '#ef4444';
        mctx.fillRect(cx, cy, Math.ceil(cellPx), Math.ceil(cellPx));
      } else if (isSolidDungeonTile(cellVal)) {
        mctx.fillStyle = 'rgba(28, 25, 28, 0.95)';
        mctx.fillRect(cx, cy, Math.ceil(cellPx), Math.ceil(cellPx));
      } else {
        mctx.fillStyle = theme.isBossSanctum ? 'rgba(88, 72, 62, 0.42)' : 'rgba(72, 66, 60, 0.36)';
        mctx.fillRect(cx, cy, Math.ceil(cellPx), Math.ceil(cellPx));
        if (solidScenery.has(`${x},${y}`)) {
          mctx.fillStyle = 'rgba(130, 122, 114, 0.45)';
          mctx.fillRect(cx + cellPx * 0.25, cy + cellPx * 0.25, cellPx * 0.5, cellPx * 0.5);
        }
      }
    }
  }

  // Shrines
  for (const sh of layout.shrines || []) {
    const key = `${sh.x},${sh.y}`;
    if (!showAll && !vis.has(key)) continue;
    const spent = usedShrinesRef.current.has(sh.id);
    const cx = offX + (sh.x + 0.5) * cellPx;
    const cy = offY + (sh.y + 0.5) * cellPx;
    mctx.fillStyle = spent ? '#57534e' : sh.kind === 'WAYFINDER_BRAZIER' ? '#38bdf8' : '#fbbf24';
    mctx.beginPath();
    mctx.arc(cx, cy, Math.max(2, cellPx * 0.26), 0, Math.PI * 2);
    mctx.fill();
  }

  // Living entities
  for (const ent of entitiesRef.current) {
    const key = `${ent.x},${ent.y}`;
    if (!showAll && !vis.has(key)) continue;
    const cx = offX + (ent.x + 0.5) * cellPx;
    const cy = offY + (ent.y + 0.5) * cellPx;
    mctx.fillStyle = ent.featured ? '#f59e0b' : '#f43f5e';
    mctx.beginPath();
    mctx.arc(cx, cy, Math.max(2, cellPx * 0.28), 0, Math.PI * 2);
    mctx.fill();
  }

  // Exit portal icon
  {
    const ex = offX + (layout.exit.x + 0.5) * cellPx;
    const ey = offY + (layout.exit.y + 0.5) * cellPx;
    const known = showAll || vis.has(`${layout.exit.x},${layout.exit.y}`);
    if (known) {
      mctx.fillStyle = theme.portalStroke;
      mctx.beginPath();
      mctx.moveTo(ex, ey - cellPx * 0.38);
      mctx.lineTo(ex + cellPx * 0.34, ey);
      mctx.lineTo(ex, ey + cellPx * 0.38);
      mctx.lineTo(ex - cellPx * 0.34, ey);
      mctx.closePath();
      mctx.fill();
    }
  }

  // Continuous Player Dot + Translucent FOV Cone
  const px = offX + camRef.current.x * cellPx;
  const py = offY + camRef.current.y * cellPx;
  const ang = camRef.current.angle;
  const fovLen = cellPx * 2.6;
  const halfFov = 0.62;

  mctx.fillStyle = 'rgba(244, 213, 141, 0.22)';
  mctx.beginPath();
  mctx.moveTo(px, py);
  mctx.arc(px, py, fovLen, ang - halfFov, ang + halfFov);
  mctx.closePath();
  mctx.fill();

  // Player triangle chevron
  mctx.save();
  mctx.translate(px, py);
  mctx.rotate(ang);
  mctx.fillStyle = '#fef3c7';
  mctx.strokeStyle = '#181412';
  mctx.lineWidth = 1.2;
  const r = Math.max(3, cellPx * 0.34);
  mctx.beginPath();
  mctx.moveTo(r * 1.15, 0);
  mctx.lineTo(-r * 0.85, -r * 0.72);
  mctx.lineTo(-r * 0.45, 0);
  mctx.lineTo(-r * 0.85, r * 0.72);
  mctx.closePath();
  mctx.fill();
  mctx.stroke();
  mctx.restore();
}
