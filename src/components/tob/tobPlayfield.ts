/**
 * Caverns of Tob: drawing the playfield (local map and overworld) and the minimap on their canvases.
 */
import type React from 'react';
import { drawActorSpriteOnCanvas } from '../../utils/tob/tobActorSprites';
import { type TobCamera, getViewBounds, tileToScreen } from '../../utils/tob/tobCamera';
import {
  drawLocalGroundItemOnCanvas, drawLocalTileOnCanvas, drawOpenDoorwayOnCanvas, localArtSeedFromString,
} from '../../utils/tob/tobLocalTiles';
import {
  type OverworldArtView, artSeedFromString, drawOverworldMarkers, drawOverworldTerrain, getOverworldArtKey,
} from '../../utils/tob/tobOverworldArt';
import { getTobTime } from '../../utils/tob/tobTime';
import {
  type LiquidKind, type MutationId, type SkillId, OW_H, OW_W, type OverworldBiome, PHIAL_THROW_RANGE, SPLASH_RANGE,
  type TobActor, type TobGameState, VESSEL_DEFS, bindStateMap, checkShot, GAS_DEFS, getCorpseThrowRange,
  getGasKind, getQuestInterest,
  getQuestMarkers, getTelegraphedTiles, getPilgrimDetectionRadius, idxOf, inBounds, isActorThermallyDetected, isHostileToPlayer,
  isOpaqueTile, isOpenDoorway, isVesselItem, owIdxOf,
} from '../../utils/tobEngine';
import { CANVAS_H, CANVAS_W, LIQUID_COLORS, TILE_H, TILE_W } from './tobScreenShared';

interface DrawTobPlayfieldInput {
  game: TobGameState;
  phase: 'TITLE' | 'CHARGEN' | 'PLAYING';
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  overworldLayerRef: React.RefObject<{ key: string; canvas: HTMLCanvasElement; } | null>;
  hoverTile: { x: number; y: number; } | null;
  camera: TobCamera;
  altOverlay: boolean;
  motionOn: boolean;
  targetingGrenadeId: string | null;
  lookCursor: { x: number; y: number; } | null;
  targetingPour: LiquidKind | null;
  targetingSplashId: string | null;
  aimStyle: 'bolt' | 'beam' | 'lob' | null;
  targetingMissile: boolean;
  targetingAbility: MutationId | SkillId | null;
}

export function drawTobPlayfield({
  game, phase, canvasRef, overworldLayerRef, hoverTile, camera, altOverlay, motionOn, targetingGrenadeId,
  lookCursor, targetingPour, targetingSplashId, aimStyle, targetingMissile, targetingAbility,
}: DrawTobPlayfieldInput): void {
  bindStateMap(game);
  if (phase !== 'PLAYING') return;
  const canvas = canvasRef.current;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  const shown = canvas.getBoundingClientRect();

  if (game.viewMode === 'overworld') {
    // Cartography is drawn at native device resolution, so nothing is resampled at any stage scale.
    const view: OverworldArtView = {
      tiles: game.overworld,
      cols: OW_W,
      rows: OW_H,
      width: Math.max(OW_W, Math.round(shown.width * dpr)),
      height: Math.max(OW_H, Math.round(shown.height * dpr)),
      seed: artSeedFromString(game.seed),
    };
    if (canvas.width !== view.width || canvas.height !== view.height) {
      canvas.width = view.width;
      canvas.height = view.height;
    }
    const key = getOverworldArtKey(view);
    let layer = overworldLayerRef.current;
    if (!layer || layer.key !== key) {
      const layerCanvas = layer?.canvas ?? document.createElement('canvas');
      layerCanvas.width = view.width;
      layerCanvas.height = view.height;
      const layerCtx = layerCanvas.getContext('2d');
      if (!layerCtx) return;
      drawOverworldTerrain(layerCtx, view);
      layer = { key, canvas: layerCanvas };
      overworldLayerRef.current = layer;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(layer.canvas, 0, 0);
    drawOverworldMarkers(ctx, view, { x: game.owX, y: game.owY }, hoverTile, getQuestMarkers(game));
    return;
  }

  // Whole-number supersampling keeps tile edges and sprites seam-free while matching the enlarged playfield.
  const res = Math.max(1, Math.min(4, Math.ceil((shown.width * dpr) / CANVAS_W - 0.05)));
  if (canvas.width !== CANVAS_W * res || canvas.height !== CANVAS_H * res) {
    canvas.width = CANVAS_W * res;
    canvas.height = CANVAS_H * res;
  }
  ctx.setTransform(res, 0, 0, res, 0, 0);
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#040a0c';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Phase 24A: from here on everything is drawn in map pixels; the camera shifts them into the view.
  const camOrigin = tileToScreen(camera, 0, 0);
  ctx.setTransform(res, 0, 0, res, camOrigin.x * res, camOrigin.y * res);
  const cull = getViewBounds(camera);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Local Zone Render — per-biome palettes for surface zones, shifting darker/colder in deep strata
  const activeOwTile = game.overworld[owIdxOf(game.owX, game.owY)];
  const rawLocalBiome = activeOwTile?.biome ?? 'salt_dunes';
  const localBiomeKey =
    rawLocalBiome === 'settlement'
      ? (game.subX ?? 1) !== 1 || (game.subY ?? 1) !== 1
        ? activeOwTile?.originBiome ?? 'bone_jungle'
        : activeOwTile?.settlementId === 'salt_well' || activeOwTile?.name === 'Salt-Well Outpost'
          ? 'salt_dunes'
          : activeOwTile?.settlementId === 'spindle_bazaar' || activeOwTile?.name === 'Spindle Bazaar'
            ? 'mountains'
            : activeOwTile?.settlementId === 'frontier_village' && activeOwTile?.originBiome
              ? activeOwTile.originBiome
              : 'settlement'
      : rawLocalBiome;

  const localArtSeed = localArtSeedFromString(
    `${game.seed}:${game.owX},${game.owY}:${game.subX ?? 1},${game.subY ?? 1}:${game.depth}`
  );
  const resolvedBiome = localBiomeKey as OverworldBiome;
  const vCx = Math.floor(camera.mapW / 2);
  const vCy = Math.floor(camera.mapH / 2);

  for (let y = cull.y0; y <= cull.y1; y++) {
    for (let x = cull.x0; x <= cull.x1; x++) {
      const i = idxOf(x, y);
      if (game.explored[i] !== 1) continue;

      const isVisible = game.visible[i] === 1;
      const tile = game.tiles[i];
      const px = x * TILE_W;
      const py = y * TILE_H;
      const isBossSanctumWall =
        tile.kind === 'wall' &&
        game.depth === 5 &&
        x >= vCx - 7 &&
        x <= vCx + 7 &&
        y >= vCy - 4 &&
        y <= vCy + 4;

      drawLocalTileOnCanvas(ctx, {
        tiles: game.tiles,
        x,
        y,
        cols: camera.mapW,
        rows: camera.mapH,
        px,
        py,
        tileW: TILE_W,
        tileH: TILE_H,
        biome: resolvedBiome,
        depth: game.depth,
        biomeTint: game.biomeTint,
        isVisible,
        artSeed: localArtSeed,
        isBossSanctumWall,
      });

      if (tile.kind === 'wall') {
        if (isVisible && tile.wallHp !== undefined && tile.maxWallHp && tile.wallHp < tile.maxWallHp) {
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(px + 3, py + 3);
          ctx.lineTo(px + TILE_W * 0.52, py + TILE_H * 0.48);
          ctx.lineTo(px + TILE_W - 4, py + TILE_H - 3);
          ctx.stroke();
          const pct = Math.max(0, tile.wallHp / tile.maxWallHp);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(px + 2, py + TILE_H - 3, TILE_W - 4, 2);
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(px + 2, py + TILE_H - 3, Math.round((TILE_W - 4) * pct), 2);
        }
      } else if (tile.kind === 'vault_door') {
        if (isVisible && tile.wallHp !== undefined && tile.maxWallHp && tile.wallHp < tile.maxWallHp) {
          const pct = Math.max(0, tile.wallHp / tile.maxWallHp);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(px + 2, py + TILE_H - 3, TILE_W - 4, 2);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(px + 2, py + TILE_H - 3, Math.round((TILE_W - 4) * pct), 2);
        }
      } else if (tile.kind !== 'door' && tile.kind !== 'furniture' && tile.kind !== 'pillar') {
        if ((tile.normalityTurns ?? 0) > 0) {
          ctx.fillStyle = '#cbd5e1';
          ctx.globalAlpha = isVisible ? 0.22 : 0.08;
          ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
          ctx.globalAlpha = isVisible ? 0.65 : 0.25;
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 3.5, py + 3.5, TILE_W - 7, TILE_H - 7);
          ctx.globalAlpha = 1;
        }
        if ((tile.gasTurns ?? 0) > 0) {
          const gasColor = GAS_DEFS[getGasKind(tile)!].color;
          ctx.fillStyle = gasColor;
          ctx.globalAlpha = isVisible ? 0.24 : 0.09;
          ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
          ctx.globalAlpha = isVisible ? 0.6 : 0.22;
          ctx.strokeStyle = gasColor;
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 2.5, py + 2.5, TILE_W - 5, TILE_H - 5);
          ctx.globalAlpha = 1;
        }
        if ((tile.forceWallTurns ?? 0) > 0) {
          ctx.fillStyle = '#22d3ee';
          ctx.globalAlpha = isVisible ? 0.34 : 0.14;
          ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
          ctx.globalAlpha = isVisible ? 0.92 : 0.4;
          ctx.strokeStyle = '#a5f3fc';
          ctx.lineWidth = 1.6;
          ctx.strokeRect(px + 2, py + 2, TILE_W - 4, TILE_H - 4);
          ctx.globalAlpha = 1;
        }
      }
    }
  }

  // The Cherub's raised halberd: the tiles its Gilded Reaping will strike on its next action.
  for (const i of getTelegraphedTiles(game)) {
    if (game.visible[i] !== 1) continue;
    const tx = i % camera.mapW;
    const ty = Math.floor(i / camera.mapW);
    ctx.fillStyle = '#ef4444';
    ctx.globalAlpha = 0.28;
    ctx.fillRect(tx * TILE_W + 1, ty * TILE_H + 1, TILE_W - 2, TILE_H - 2);
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(tx * TILE_W + 1.5, ty * TILE_H + 1.5, TILE_W - 3, TILE_H - 3);
    ctx.globalAlpha = 1;
  }

  for (const item of game.groundItems) {
    if (item.x === undefined || item.y === undefined) continue;
    if (game.visible[idxOf(item.x, item.y)] !== 1) continue;
    if (altOverlay) {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
      ctx.fillRect(item.x * TILE_W + 1, item.y * TILE_H + 1, TILE_W - 2, TILE_H - 2);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1;
      ctx.strokeRect(item.x * TILE_W + 0.5, item.y * TILE_H + 0.5, TILE_W - 1, TILE_H - 1);
    }
    drawLocalGroundItemOnCanvas(ctx, item, item.x * TILE_W, item.y * TILE_H, TILE_W, TILE_H);
  }

  for (const vortex of game.vortices ?? []) {
    if (game.visible[idxOf(vortex.x, vortex.y)] !== 1) continue;
    const vx = vortex.x * TILE_W + TILE_W / 2;
    const vy = vortex.y * TILE_H + TILE_H / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(vx, vy, TILE_W * 0.44, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(168, 85, 247, 0.34)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#e879f9';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(vx, vy, TILE_W * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = '#090212';
    ctx.fill();
    ctx.strokeStyle = '#f5d0fe';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.restore();
  }

  // Doors standing open: oriented timber jambs & swung-open leaf nub.
  for (let y = cull.y0; y <= cull.y1; y++) {
    for (let x = cull.x0; x <= cull.x1; x++) {
      const i = idxOf(x, y);
      if (game.explored[i] !== 1 || !isOpenDoorway(game.tiles[i])) continue;
      drawOpenDoorwayOnCanvas(ctx, game.tiles, x, y, camera.mapW, camera.mapH, x * TILE_W, y * TILE_H, TILE_W, TILE_H, game.visible[i] === 1);
    }
  }

  // The effects layer flashes a hit for a moment; only without motion does the struck figure stay white.
  const settled = (a: TobActor): TobActor => (motionOn && a.hitFlash ? { ...a, hitFlash: 0 } : a);
  const drawCreature = (creature: TobActor, px: number, py: number) => {
    drawActorSpriteOnCanvas(ctx, settled(creature), px, py, TILE_W, TILE_H);
  };

  for (const enemy of game.enemies) {
    if (game.visible[idxOf(enemy.x, enemy.y)] !== 1) {
      if (isActorThermallyDetected(game, enemy)) {
        const tpx = enemy.x * TILE_W;
        const tpy = enemy.y * TILE_H;
        ctx.save();
        ctx.fillStyle = 'rgba(251, 146, 60, 0.28)';
        ctx.fillRect(tpx + 2, tpy + 2, TILE_W - 4, TILE_H - 4);
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(tpx + 2.5, tpy + 2.5, TILE_W - 5, TILE_H - 5);
        ctx.fillStyle = '#fed7aa';
        ctx.font = 'bold 12px "DejaVu Sans Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('◎', tpx + TILE_W / 2, tpy + TILE_H / 2 + 1);
        ctx.restore();
      }
      continue;
    }
    const px = enemy.x * TILE_W;
    const py = enemy.y * TILE_H;
    // Phase 12.3: a provoked or faction-hostile trader loses the calm blue wash.
    const calmMerchant = !!enemy.isMerchant && !isHostileToPlayer(game, enemy);

    if (altOverlay) {
      const isAlly = !!enemy.isFollower;
      const isNeutral = calmMerchant || (!enemy.isMerchant && !isHostileToPlayer(game, enemy) && !enemy.isBoss);
      ctx.fillStyle = isAlly
        ? 'rgba(56, 189, 248, 0.34)'
        : isNeutral
          ? 'rgba(245, 158, 11, 0.32)'
          : 'rgba(239, 68, 68, 0.36)';
      ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
      ctx.strokeStyle = isAlly ? '#38bdf8' : isNeutral ? '#fbbf24' : '#f87171';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 0.75, py + 0.75, TILE_W - 1.5, TILE_H - 1.5);
    } else if (enemy.isFollower) {
      // Subtle underfoot companion line instead of a boxy tile wash
      ctx.fillStyle = 'rgba(56, 189, 248, 0.6)';
      ctx.fillRect(px + 5, py + TILE_H - 2, TILE_W - 10, 1);
    } else if (calmMerchant) {
      // Understated ground marker (muted underline + tiny brass coin pip) — never a UI border box
      ctx.fillStyle = 'rgba(217, 178, 92, 0.45)';
      ctx.fillRect(px + 6, py + TILE_H - 2, TILE_W - 12, 1);
      ctx.fillStyle = '#05080c';
      ctx.fillRect(px + TILE_W - 5, py + TILE_H - 5, 4, 4);
      ctx.fillStyle = '#d4a64a';
      ctx.fillRect(px + TILE_W - 4, py + TILE_H - 4, 2, 2);
    }

    if (enemy.asleep) {
      ctx.save();
      ctx.fillStyle = '#05080c';
      ctx.fillRect(px + TILE_W - 8, py, 8, 9);
      ctx.fillStyle = '#c7d2fe';
      ctx.font = 'bold 9px "DejaVu Sans Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('z', px + TILE_W - 4, py);
      ctx.restore();
    }

    if ((enemy.forceBubbleTurns ?? 0) > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(px + TILE_W / 2, py + TILE_H / 2, TILE_W * 0.48, 0, Math.PI * 2);
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }

    if (game.lockedTargetId && enemy.id === game.lockedTargetId) {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
      ctx.fillRect(px, py, TILE_W, TILE_H);
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2;
      const c = 5;
      ctx.beginPath();
      ctx.moveTo(px + 1, py + c); ctx.lineTo(px + 1, py + 1); ctx.lineTo(px + c, py + 1);
      ctx.moveTo(px + TILE_W - c, py + 1); ctx.lineTo(px + TILE_W - 1, py + 1); ctx.lineTo(px + TILE_W - 1, py + c);
      ctx.moveTo(px + 1, py + TILE_H - c); ctx.lineTo(px + 1, py + TILE_H - 1); ctx.lineTo(px + c, py + TILE_H - 1);
      ctx.moveTo(px + TILE_W - c, py + TILE_H - 1); ctx.lineTo(px + TILE_W - 1, py + TILE_H - 1); ctx.lineTo(px + TILE_W - 1, py + TILE_H - c);
      ctx.stroke();
    }

    if (enemy.isLegendary && !enemy.isBoss && !calmMerchant) {
      ctx.fillStyle = 'rgba(232, 121, 249, 0.16)';
      ctx.fillRect(px, py, TILE_W, TILE_H);
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, TILE_W - 1, TILE_H - 1);
    }
    if (enemy.isBoss && !calmMerchant) {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
      ctx.fillRect(px, py, TILE_W, TILE_H);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, TILE_W - 1, TILE_H - 1);
    }
    if (enemy.isDormantBody || enemy.isTemporalClone) {
      // Your own body (empty) or an echo of it: same figure, half there.
      drawCreature(enemy, px, py);
      ctx.save();
      ctx.setLineDash([2, 3]);
      ctx.strokeStyle = enemy.isDormantBody ? '#e879f9' : '#a78bfa';
      ctx.lineWidth = enemy.isDormantBody ? 2 : 1;
      ctx.strokeRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
      ctx.restore();
    } else {
      drawCreature(enemy, px, py);
    }

    // Gold mark: speaking to them moves a quest. Teal pip: they have work to offer.
    const interest = calmMerchant ? getQuestInterest(game, enemy) : null;
    if (interest === 'act') {
      ctx.fillStyle = '#05080c';
      ctx.fillRect(px + TILE_W - 6, py, 6, 11);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(px + TILE_W - 4, py + 1, 2, 6);
      ctx.fillRect(px + TILE_W - 4, py + 8, 2, 2);
    } else if (interest === 'offer') {
      ctx.fillStyle = '#05080c';
      ctx.fillRect(px + TILE_W - 5, py, 5, 5);
      ctx.fillStyle = '#5eead4';
      ctx.fillRect(px + TILE_W - 4, py + 1, 3, 3);
    }

    if (enemy.hp < enemy.maxHp) {
      const pct = Math.max(0, enemy.hp / enemy.maxHp);
      ctx.fillStyle = '#2a0e10';
      ctx.fillRect(px + 2, py + TILE_H - 3, TILE_W - 4, 2);
      ctx.fillStyle = enemy.isFollower ? '#38bdf8' : pct > 0.4 ? '#f59e0b' : '#ef4444';
      ctx.fillRect(px + 2, py + TILE_H - 3, Math.round((TILE_W - 4) * pct), 2);
    }
  }

  {
    const p = game.player;
    const px = p.x * TILE_W;
    const py = p.y * TILE_H;
    ctx.fillStyle = 'rgba(254, 240, 138, 0.38)';
    ctx.fillRect(px + 5, py + TILE_H - 2, TILE_W - 10, 1);
    drawCreature(p, px, py);
    if (p.id !== 'player') {
      // Wearing someone else (dominating, or trapped in a host for good).
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
    }
  }


  if (targetingGrenadeId && lookCursor) {
    const gItem = game.player.inventory.find((i) => i.id === targetingGrenadeId);
    const throwR = gItem?.corpse ? getCorpseThrowRange(gItem) : 9;
    const blastR = gItem?.corpse ? 0 : 1;
    const outOfRange = Math.hypot(lookCursor.x - game.player.x, lookCursor.y - game.player.y) > throwR + 0.5;
    const blastFill = outOfRange
      ? 'rgba(239, 68, 68, 0.28)'
      : gItem?.grenadeKind === 'freeze'
        ? 'rgba(103, 232, 249, 0.24)'
        : gItem?.grenadeKind === 'acid'
          ? 'rgba(163, 230, 53, 0.24)'
          : gItem?.grenadeKind === 'normality'
            ? 'rgba(203, 213, 225, 0.26)'
            : gItem?.grenadeKind === 'vortex'
              ? 'rgba(192, 132, 252, 0.30)'
              : gItem?.grenadeKind === 'emp'
                ? 'rgba(56, 189, 248, 0.28)'
                : gItem?.grenadeKind === 'flare'
                  ? 'rgba(253, 224, 71, 0.26)'
                  : gItem?.grenadeKind === 'concussion'
                    ? 'rgba(226, 232, 240, 0.28)'
                    : gItem?.grenadeKind === 'brine'
                      ? 'rgba(45, 212, 191, 0.28)'
              : 'rgba(251, 146, 60, 0.28)';
    const blastStroke = outOfRange
      ? '#ef4444'
      : gItem?.grenadeKind === 'freeze'
        ? '#67e8f9'
        : gItem?.grenadeKind === 'acid'
          ? '#a3e635'
          : gItem?.grenadeKind === 'normality'
            ? '#cbd5e1'
            : gItem?.grenadeKind === 'vortex'
              ? '#c084fc'
              : gItem?.grenadeKind === 'emp'
                ? '#38bdf8'
                : gItem?.grenadeKind === 'flare'
                  ? '#fde047'
                  : gItem?.grenadeKind === 'concussion'
                    ? '#e2e8f0'
                    : gItem?.grenadeKind === 'brine'
                      ? '#2dd4bf'
              : '#fb923c';

    for (let dy = -blastR; dy <= blastR; dy++) {
      for (let dx = -blastR; dx <= blastR; dx++) {
        const bx = lookCursor.x + dx;
        const by = lookCursor.y + dy;
        if (!inBounds(bx, by)) continue;
        ctx.fillStyle = blastFill;
        ctx.fillRect(bx * TILE_W + 1, by * TILE_H + 1, TILE_W - 2, TILE_H - 2);
      }
    }
    ctx.strokeStyle = blastStroke;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      (lookCursor.x - blastR) * TILE_W + 1,
      (lookCursor.y - blastR) * TILE_H + 1,
      TILE_W * (2 * blastR + 1) - 2,
      TILE_H * (2 * blastR + 1) - 2
    );
  }

  if ((game.player.phaseTurns ?? 0) > 0) {
    // PHASED AURA
    const pcx = game.player.x * TILE_W + TILE_W / 2;
    const pcy = game.player.y * TILE_H + TILE_H / 2;
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = '#e879f9';
    ctx.fillStyle = 'rgba(192, 132, 252, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pcx, pcy, TILE_W * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if ((game.player.forceBubbleTurns ?? 0) > 0) {
    // FORCE BUBBLE AURA
    const bcx = game.player.x * TILE_W + TILE_W / 2;
    const bcy = game.player.y * TILE_H + TILE_H / 2;
    ctx.save();
    ctx.strokeStyle = '#22d3ee';
    ctx.fillStyle = 'rgba(34, 211, 238, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bcx, bcy, TILE_W * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Phase 13.1: open-sky light — cool wash at night, warm cast at dawn/dusk and over a desert High Sun.
  if (game.depth === 0) {
    const clk = getTobTime(game.turn);
    const tint =
      clk.phase === 'midnight'
        ? 'rgba(8, 14, 48, 0.26)'
        : clk.phase === 'night'
          ? 'rgba(10, 18, 56, 0.18)'
          : clk.phase === 'dusk' || clk.phase === 'dawn'
            ? 'rgba(120, 52, 24, 0.07)'
            : clk.phase === 'high_sun' && (localBiomeKey === 'salt_dunes' || localBiomeKey === 'glass_steppe' || localBiomeKey === 'salt_canyons')
              ? 'rgba(255, 196, 96, 0.05)'
              : null;
    if (tint) {
      ctx.fillStyle = tint;
      ctx.fillRect(camera.x * TILE_W, camera.y * TILE_H, CANVAS_W, CANVAS_H);
    }
  }

  // Pass B: radial light falloff & Batch 6 stealth detection ring (5 dark vs. 9 lit, adjusted for Quiet Step).
  {
    const det = getPilgrimDetectionRadius(game);
    if (det.dark) {
      const pcx = game.player.x * TILE_W + TILE_W / 2;
      const pcy = game.player.y * TILE_H + TILE_H / 2;
      const rx = det.radius * TILE_W;
      const ry = det.radius * TILE_H;
      const outer = Math.max(rx, ry) * 2.1;
      const scaleY = ry / rx;
      ctx.save();
      ctx.translate(pcx, pcy);
      ctx.scale(1, scaleY);
      const grad = ctx.createRadialGradient(0, 0, rx * 0.65, 0, 0, outer);
      if (det.lit) {
        grad.addColorStop(0, 'rgba(253, 224, 71, 0.05)');
        grad.addColorStop(0.45, 'rgba(4, 10, 14, 0)');
        grad.addColorStop(0.62, 'rgba(3, 8, 12, 0.20)');
        grad.addColorStop(1, 'rgba(2, 6, 10, 0.42)');
      } else {
        grad.addColorStop(0, 'rgba(45, 212, 191, 0.02)');
        grad.addColorStop(0.42, 'rgba(4, 10, 16, 0.04)');
        grad.addColorStop(0.58, 'rgba(3, 8, 16, 0.30)');
        grad.addColorStop(1, 'rgba(2, 6, 12, 0.56)');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(-outer * 2, -outer * 2, outer * 4, outer * 4);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = det.lit ? 'rgba(251, 191, 36, 0.34)' : 'rgba(94, 234, 212, 0.32)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  if (targetingPour) {
    // POUR REACH RING (self + 8 adjacent tiles)
    const col = LIQUID_COLORS[targetingPour];
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.14;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const rx = game.player.x + dx;
        const ry = game.player.y + dy;
        if (!inBounds(rx, ry)) continue;
        ctx.fillRect(rx * TILE_W + 1, ry * TILE_H + 1, TILE_W - 2, TILE_H - 2);
      }
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      (game.player.x - 1) * TILE_W + 1,
      (game.player.y - 1) * TILE_H + 1,
      TILE_W * 3 - 2,
      TILE_H * 3 - 2
    );
  }

  const splashVessel = targetingSplashId
    ? game.player.inventory.find((i) => i.id === targetingSplashId)
    : undefined;
  if (splashVessel && isVesselItem(splashVessel)) {
    // SPLASH / THROW: reach disc, arc line (red when blocked) and impact footprint.
    const shatters = VESSEL_DEFS[splashVessel.vesselKind].shatters;
    const range = shatters ? PHIAL_THROW_RANGE : SPLASH_RANGE;
    const col = splashVessel.liquidKind ? LIQUID_COLORS[splashVessel.liquidKind] : '#bae6fd';
    const { x: sx, y: sy } = game.player;
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.07;
    for (let dy = -range; dy <= range; dy++) {
      for (let dx = -range; dx <= range; dx++) {
        const rx = sx + dx;
        const ry = sy + dy;
        if (!inBounds(rx, ry) || Math.hypot(dx, dy) > range + 0.5) continue;
        if (game.visible[idxOf(rx, ry)] !== 1) continue;
        ctx.fillRect(rx * TILE_W + 1, ry * TILE_H + 1, TILE_W - 2, TILE_H - 2);
      }
    }
    ctx.globalAlpha = 1;
    if (lookCursor) {
      const lt = game.tiles[idxOf(lookCursor.x, lookCursor.y)];
      const clear =
        !(lookCursor.x === sx && lookCursor.y === sy) &&
        Math.hypot(lookCursor.x - sx, lookCursor.y - sy) <= range + 0.5 &&
        !isOpaqueTile(lt.kind) &&
        checkShot(game, game.player, lookCursor.x, lookCursor.y, 'lob').verdict !== 'wall';
      const lineCol = clear ? col : '#ef4444';
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(sx * TILE_W + TILE_W / 2, sy * TILE_H + TILE_H / 2);
      ctx.lineTo(lookCursor.x * TILE_W + TILE_W / 2, lookCursor.y * TILE_H + TILE_H / 2);
      ctx.stroke();
      ctx.setLineDash([]);
      const r = shatters ? 1 : 0;
      ctx.fillStyle = lineCol;
      ctx.globalAlpha = 0.26;
      ctx.fillRect((lookCursor.x - r) * TILE_W, (lookCursor.y - r) * TILE_H, TILE_W * (2 * r + 1), TILE_H * (2 * r + 1));
      ctx.globalAlpha = 1;
      ctx.strokeRect((lookCursor.x - r) * TILE_W + 1, (lookCursor.y - r) * TILE_H + 1, TILE_W * (2 * r + 1) - 2, TILE_H * (2 * r + 1) - 2);
    }
  }

  if (aimStyle && lookCursor && (lookCursor.x !== game.player.x || lookCursor.y !== game.player.y)) {
    // SHOT PATH: every tile the shot crosses; red from whatever stops it to where you were aiming.
    const shot = checkShot(game, game.player, lookCursor.x, lookCursor.y, aimStyle);
    const spoiled = shot.verdict === 'wall' || shot.verdict === 'friend';
    const col = aimStyle === 'beam' ? '#fde047' : aimStyle === 'lob' ? '#fdba74' : '#e7dcc0';
    const end = shot.path[shot.path.length - 1];
    const mid = (v: number, size: number) => v * size + size / 2;
    for (const pt of shot.path) {
      if (pt === end) continue;
      ctx.fillStyle = '#05080c';
      ctx.fillRect(mid(pt.x, TILE_W) - 3, mid(pt.y, TILE_H) - 3, 6, 6);
      ctx.fillStyle = col;
      ctx.fillRect(mid(pt.x, TILE_W) - 2, mid(pt.y, TILE_H) - 2, 4, 4);
    }
    if (shot.verdict !== 'clear') {
      ctx.strokeStyle = spoiled ? '#ef4444' : '#fb923c';
      ctx.lineWidth = 2;
      const ex = end.x * TILE_W;
      const ey = end.y * TILE_H;
      ctx.strokeRect(ex + 2, ey + 2, TILE_W - 4, TILE_H - 4);
      if (spoiled) {
        ctx.beginPath();
        ctx.moveTo(ex + 5, ey + 6);
        ctx.lineTo(ex + TILE_W - 5, ey + TILE_H - 6);
        ctx.moveTo(ex + TILE_W - 5, ey + 6);
        ctx.lineTo(ex + 5, ey + TILE_H - 6);
        ctx.stroke();
      }
      ctx.save();
      ctx.setLineDash([3, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mid(end.x, TILE_W), mid(end.y, TILE_H));
      ctx.lineTo(mid(lookCursor.x, TILE_W), mid(lookCursor.y, TILE_H));
      ctx.stroke();
      ctx.restore();
    }
  }

  if (lookCursor) {
    const px = lookCursor.x * TILE_W;
    const py = lookCursor.y * TILE_H;
    ctx.strokeStyle = targetingGrenadeId
      ? '#fb923c'
      : targetingMissile
        ? '#f87171'
        : targetingSplashId
          ? '#5eead4'
          : targetingPour
            ? LIQUID_COLORS[targetingPour]
            : targetingAbility
              ? '#d8b4fe'
              : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
  } else if (hoverTile && game.explored[idxOf(hoverTile.x, hoverTile.y)] === 1) {
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(hoverTile.x * TILE_W + 1, hoverTile.y * TILE_H + 1, TILE_W - 2, TILE_H - 2);
  }
}

interface DrawTobMinimapInput {
  phase: 'TITLE' | 'CHARGEN' | 'PLAYING';
  minimapRef: React.RefObject<HTMLCanvasElement | null>;
  camera: TobCamera;
  game: TobGameState;
}

export function drawTobMinimap({ phase, minimapRef, camera, game }: DrawTobMinimapInput): void {
  if (phase !== 'PLAYING') return;
  const mini = minimapRef.current;
  if (!mini) return;
  const ctx = mini.getContext('2d');
  if (!ctx) return;

  // Phase 24A: the whole map, unstretched and centred, drawn at device pixels with rounded cell edges so
  // every size stays crisp; a frame marks what the playfield shows.
  const dpr = window.devicePixelRatio || 1;
  const box = mini.getBoundingClientRect();
  const w = Math.max(1, Math.round(box.width * dpr));
  const h = Math.max(1, Math.round(box.height * dpr));
  if (mini.width !== w || mini.height !== h) {
    mini.width = w;
    mini.height = h;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#03080a';
  ctx.fillRect(0, 0, w, h);
  const scale = Math.min(w / camera.mapW, h / camera.mapH);
  const ox = Math.floor((w - camera.mapW * scale) / 2);
  const oy = Math.floor((h - camera.mapH * scale) / 2);
  const edge = (n: number, o: number) => o + Math.round(n * scale);
  const cell = (x: number, y: number) => {
    const x0 = edge(x, ox);
    const y0 = edge(y, oy);
    ctx.fillRect(x0, y0, edge(x + 1, ox) - x0, edge(y + 1, oy) - y0);
  };
  ctx.fillStyle = '#050d10';
  ctx.fillRect(ox, oy, edge(camera.mapW, 0), edge(camera.mapH, 0));

  for (let y = 0; y < camera.mapH; y++) {
    for (let x = 0; x < camera.mapW; x++) {
      const i = idxOf(x, y);
      if (game.explored[i] !== 1) continue;
      const vis = game.visible[i] === 1;
      const t = game.tiles[i];
      if (t.kind === 'wall' || t.kind === 'pillar' || t.kind === 'furniture') {
        ctx.fillStyle = vis ? '#2f5d68' : '#142a30';
      } else if (t.kind === 'stairs_down') {
        ctx.fillStyle = '#22d3ee';
      } else if (t.kind === 'stairs_up') {
        ctx.fillStyle = '#fde047';
      } else if (t.liquid) {
        ctx.fillStyle = vis ? LIQUID_COLORS[t.liquid.kind] : '#173842';
      } else {
        ctx.fillStyle = vis ? '#102429' : '#081316';
      }
      cell(x, y);
    }
  }

  for (const e of game.enemies) {
    if (game.visible[idxOf(e.x, e.y)] !== 1) continue;
    ctx.fillStyle = e.isFollower || (e.isMerchant && !isHostileToPlayer(game, e)) ? '#38bdf8' : '#ef4444';
    cell(e.x, e.y);
  }

  if (camera.mapW > camera.cols || camera.mapH > camera.rows) {
    const lw = Math.max(1, Math.round(dpr));
    // A map narrower or shorter than the view is framed at its own edge, not past it.
    const fx = edge(Math.max(0, camera.x), ox);
    const fy = edge(Math.max(0, camera.y), oy);
    const fx1 = edge(Math.min(camera.mapW, camera.x + camera.cols), ox);
    const fy1 = edge(Math.min(camera.mapH, camera.y + camera.rows), oy);
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.8)';
    ctx.lineWidth = lw;
    ctx.strokeRect(fx + lw / 2, fy + lw / 2, fx1 - fx - lw, fy1 - fy - lw);
  }

  // The pilgrim: a bright cell with a dark ring, so it reads over any ground.
  const px0 = edge(game.player.x, ox);
  const py0 = edge(game.player.y, oy);
  const ring = Math.max(1, Math.round(dpr));
  ctx.fillStyle = '#020617';
  ctx.fillRect(px0 - ring, py0 - ring, edge(game.player.x + 1, ox) - px0 + ring * 2, edge(game.player.y + 1, oy) - py0 + ring * 2);
  ctx.fillStyle = '#fef08a';
  cell(game.player.x, game.player.y);
}
