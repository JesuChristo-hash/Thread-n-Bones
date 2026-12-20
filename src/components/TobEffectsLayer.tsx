import React, { useEffect, useRef } from 'react';
import { bindStateMap, idxOf, inBounds, isOpaqueTile, TobGameState } from '../utils/tobEngine';
import { getViewBounds, TobCamera, tileToScreen } from '../utils/tob/tobCamera';
import {
  addEffects,
  AMBIENT_FRAME_MS,
  AmbientTile,
  drawAmbient,
  drawEffects,
  drawPopupText,
  EffectGrid,
  TobEffect,
} from '../utils/tob/tobEffects';

const NO_SHOTS: never[] = [];

/**
 * The animated layer over the local map (Phase 16). It owns its own canvas and clock, so the map itself is
 * still painted once per action. It sleeps when nothing moves. With motion off, popups stand still until the
 * next action and nothing else is drawn.
 */
export const TobEffectsLayer: React.FC<{
  game: TobGameState;
  /** Phase 24A: the playfield's camera; effects are drawn in map pixels shifted by it, like the map. */
  camera: TobCamera;
  motion: boolean;
  /** Changes when the playfield is resized. */
  redrawKey: number;
}> = ({ game, camera, motion, redrawKey }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const effectsRef = useRef<TobEffect[]>([]);
  const seenRef = useRef<{ popups: unknown; zone: string }>({ popups: null, zone: '' });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    bindStateMap(game);
    const { tileW, tileH } = camera;
    const w = camera.cols * tileW;
    const h = camera.rows * tileH;
    const shown = canvas.getBoundingClientRect();
    const res = Math.max(1, Math.min(4, Math.ceil((shown.width * (window.devicePixelRatio || 1)) / w - 0.05)));
    if (canvas.width !== w * res || canvas.height !== h * res) {
      canvas.width = w * res;
      canvas.height = h * res;
    }
    const origin = tileToScreen(camera, 0, 0);
    ctx.setTransform(res, 0, 0, res, origin.x * res, origin.y * res);
    // Clears in map pixels: exactly the rectangle the view shows.
    const clearView = () => ctx.clearRect(camera.x * tileW, camera.y * tileH, w, h);

    const local = game.viewMode === 'local';
    const grid: EffectGrid = {
      tileW,
      tileH,
      cols: camera.cols,
      rows: camera.rows,
      viewX: camera.x,
      viewY: camera.y,
      isVisible: (x, y) => inBounds(x, y) && game.visible[idxOf(x, y)] === 1,
    };

    // Text from the last zone means nothing on this map.
    const zone = `${game.viewMode}:${game.owX}:${game.owY}:${game.subX}:${game.subY}:${game.depth}`;
    if (zone !== seenRef.current.zone) effectsRef.current = [];
    if (game.recentPopups !== seenRef.current.popups && local && motion) {
      effectsRef.current = addEffects(effectsRef.current, game.recentPopups, game.recentShots ?? NO_SHOTS, performance.now());
    }
    seenRef.current = { popups: game.recentPopups, zone };

    if (!local || !motion) {
      effectsRef.current = [];
      clearView();
      if (local) {
        const stacked = new Map<string, number>();
        for (const pop of game.recentPopups) {
          const key = `${pop.x},${pop.y}`;
          const slot = stacked.get(key) ?? 0;
          stacked.set(key, slot + 1);
          drawPopupText(ctx, grid, pop, slot, 0, 1);
        }
      }
      return;
    }

    const ambient: AmbientTile[] = [];
    const cull = getViewBounds(camera);
    for (let y = cull.y0; y <= cull.y1; y++) {
      for (let x = cull.x0; x <= cull.x1; x++) {
        const i = idxOf(x, y);
        const t = game.tiles[i];
        if (game.visible[i] !== 1 || isOpaqueTile(t.kind)) continue;
        if ((t.fireTurns ?? 0) > 0) ambient.push({ x, y, kind: 'fire' });
        else if ((t.iceTurns ?? 0) > 0 || !t.liquid) continue;
        else if (t.liquid.kind === 'lava') ambient.push({ x, y, kind: 'lava' });
        else if (t.liquid.kind === 'water') ambient.push({ x, y, kind: 'water' });
        else if (t.liquid.kind === 'brackish_water') ambient.push({ x, y, kind: 'brackish' });
      }
    }

    let raf = 0;
    let timer = 0;
    const frame = () => {
      const now = performance.now();
      effectsRef.current = effectsRef.current.filter((e) => e.born + e.life > now);
      clearView();
      drawAmbient(ctx, grid, ambient, now);
      drawEffects(ctx, grid, effectsRef.current, now);
      if (effectsRef.current.length > 0) raf = requestAnimationFrame(frame);
      else if (ambient.length > 0) timer = window.setTimeout(() => (raf = requestAnimationFrame(frame)), AMBIENT_FRAME_MS);
    };
    frame();
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [game, camera, motion, redrawKey]);

  return <canvas ref={canvasRef} data-tob-effects="1" className="absolute inset-0 w-full h-full block pointer-events-none" />;
};
