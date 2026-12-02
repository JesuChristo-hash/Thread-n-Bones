import React, { useEffect, useRef, useState, useCallback } from 'react';
import { MAIN_DECK_POOL, getCardArtUrl, getCardDisplayName, getCardTribeLabel } from '../data/gameData';
import type { CardDef } from '../data/gameData';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
import {
  SANDBOX_DUNGEON,
  getPostBossDungeon,
  generateProceduralDungeon,
  type DungeonLayout,
  type DungeonMode,
} from '../data/dungeonLayouts';
import type { ActBossType } from '../data/mapGenerator';

export interface FirstPersonTestScreenProps {
  onExit: () => void;
  mode?: DungeonMode;
  bossKey?: ActBossType;
  seedKey?: string;
  act?: number;
}

// 10x10 corridor labyrinth (1 = solid masonry wall, 0 = walkable corridor)
const DUNGEON_GRID: number[][] = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  [1, 0, 1, 0, 1, 0, 1, 1, 0, 1],
  [1, 0, 1, 0, 0, 0, 0, 1, 0, 1],
  [1, 0, 1, 1, 1, 1, 0, 1, 0, 1],
  [1, 0, 0, 0, 0, 1, 0, 0, 0, 1],
  [1, 1, 1, 0, 1, 1, 1, 1, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 1, 0, 1],
  [1, 0, 1, 1, 0, 1, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

// Directions: 0 = North (-Y), 1 = East (+X), 2 = South (+Y), 3 = West (-X)
const DIR_VECTORS = [
  { dx: 0, dy: -1, label: 'N', glyph: '▲' },
  { dx: 1, dy: 0, label: 'E', glyph: '▶' },
  { dx: 0, dy: 1, label: 'S', glyph: '▼' },
  { dx: -1, dy: 0, label: 'W', glyph: '◀' },
] as const;

interface DungeonEntity {
  id: string;
  x: number;
  y: number;
  card: CardDef;
}

const SPAWN_SLOTS: Array<{ x: number; y: number }> = [
  { x: 1, y: 2 },
  { x: 3, y: 3 },
  { x: 8, y: 1 },
  { x: 8, y: 5 },
  { x: 3, y: 7 },
  { x: 6, y: 8 },
  { x: 1, y: 8 },
];

const PALETTE = {
  void: '#090909',
  grey1: '#303030',
  grey2: '#5c5c5c',
  grey3: '#9a9a9a',
  grey4: '#E3E3E3',
} as const;

// 5 nested perspective viewport rectangles on a 1280x720 stage
// Index 0 = camera plane (near), Index 5 = furthest vanishing frame (depth 5)
const SLICE_FRAMES = [
  { x: 0, y: 0, w: 1280, h: 720 },
  { x: 220, y: 124, w: 840, h: 472 },
  { x: 382, y: 215, w: 516, h: 290 },
  { x: 492, y: 277, w: 296, h: 166 },
  { x: 564, y: 317, w: 152, h: 86 },
  { x: 608, y: 342, w: 64, h: 36 },
] as const;

const DEPTH_SHADES = [
  { wall: '#c8c8c8', side: '#9a9a9a', trim: '#E3E3E3', floor: '#4a4a4a', ceil: '#383838' },
  { wall: '#9a9a9a', side: '#747474', trim: '#c2c2c2', floor: '#3d3d3d', ceil: '#2e2e2e' },
  { wall: '#6e6e6e', side: '#545454', trim: '#929292', floor: '#303030', ceil: '#242424' },
  { wall: '#4c4c4c', side: '#3a3a3a', trim: '#666666', floor: '#242424', ceil: '#1b1b1b' },
  { wall: '#303030', side: '#242424', trim: '#444444', floor: '#191919', ceil: '#131313' },
] as const;

function isGridWall(grid: number[][], x: number, y: number): boolean {
  if (y < 0 || y >= grid.length || x < 0 || x >= grid[0].length) return true;
  return grid[y][x] === 1;
}

function buildEntitiesForLayout(layout: DungeonLayout): DungeonEntity[] {
  if (!layout.entitySlots || layout.entitySlots.length === 0) return [];
  const candidates = MAIN_DECK_POOL.filter((c) => c && !(c as any).isTerrain && c.name);
  const shuffled = [...candidates].sort(() => Math.random() - 0.5);
  return layout.entitySlots.map((slot, idx) => ({
    id: `fp-ent-${idx}-${Date.now()}`,
    x: slot.x,
    y: slot.y,
    card: shuffled[idx % shuffled.length],
  }));
}

export default function FirstPersonTestScreen({
  onExit,
  mode = 'SANDBOX',
  bossKey,
  seedKey,
  act = 1,
}: FirstPersonTestScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spriteCacheRef = useRef(new Map<string, HTMLImageElement>());

  const layout = React.useMemo<DungeonLayout>(() => {
    if (mode === 'POST_BOSS') return getPostBossDungeon(bossKey || 'Zealot');
    if (mode === 'NODE_MAZE') return generateProceduralDungeon(seedKey || `act-${act}-maze`, act);
    return SANDBOX_DUNGEON;
  }, [mode, bossKey, seedKey, act]);

  const grid = layout.grid;
  const isWall = useCallback((x: number, y: number) => isGridWall(grid, x, y), [grid]);

  const [pos, setPos] = useState<{ x: number; y: number }>(() => ({ x: layout.start.x, y: layout.start.y }));
  const [dir, setDir] = useState<number>(() => layout.start.dir);
  const [entities, setEntities] = useState<DungeonEntity[]>(() => buildEntitiesForLayout(layout));
  const [visited, setVisited] = useState<Set<string>>(() => new Set([`${layout.start.x},${layout.start.y}`]));
  const [statusNote, setStatusNote] = useState<string>(
    mode === 'POST_BOSS'
      ? 'A QUIET PASSAGE BEYOND THE SANCTUM — WALK FORWARD TO ASCEND'
      : 'LANTERN LIT — FIND THE THRESHOLD ARCHWAY (WASD / ARROWS)'
  );
  const [bumpFlash, setBumpFlash] = useState<number>(0);

  // Smooth visual interpolation state in refs for 60fps canvas animation
  const animRef = useRef({
    stepPulse: 0, // 0..1 forward/back stride zoom & bob
    turnOffset: 0, // -1..1 horizontal pan impulse on 90deg turn
    bumpOffset: 0, // 0..1 wall collision thud
    lastTick: performance.now(),
  });

  // Preload creature sprites into HTMLImageElement cache
  useEffect(() => {
    for (const ent of entities) {
      const url = getCardArtUrl(ent.card);
      if (!url || spriteCacheRef.current.has(url)) continue;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = url;
      spriteCacheRef.current.set(url, img);
    }
  }, [entities]);

  const markVisited = useCallback((x: number, y: number) => {
    setVisited((prev) => {
      const next = new Set(prev);
      next.add(`${x},${y}`);
      // Also reveal immediate adjacent cells on the automap
      for (const v of DIR_VECTORS) {
        next.add(`${x + v.dx},${y + v.dy}`);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    markVisited(pos.x, pos.y);
  }, [pos.x, pos.y, markVisited]);

  const moveRelative = useCallback(
    (forwardDelta: number, strafeDelta: number) => {
      const fwd = DIR_VECTORS[dir];
      const right = DIR_VECTORS[(dir + 1) % 4];
      const nx = pos.x + fwd.dx * forwardDelta + right.dx * strafeDelta;
      const ny = pos.y + fwd.dy * forwardDelta + right.dy * strafeDelta;

      if (isWall(nx, ny)) {
        animRef.current.bumpOffset = 1;
        setBumpFlash((n) => n + 1);
        setStatusNote('BLOCKED BY DAMP MASONRY');
        try {
          playSound('hit');
        } catch {}
        return;
      }

      animRef.current.stepPulse = forwardDelta >= 0 ? 1 : -1;
      setPos({ x: nx, y: ny });
      try {
        ChiptuneAudio.playWoodTick(0.82 + Math.random() * 0.16);
      } catch {}

      // Stepping onto the Exit Archway completes the dungeon corridor
      if (nx === layout.exit.x && ny === layout.exit.y) {
        try {
          playSound('draw');
        } catch {}
        setStatusNote(layout.exit.label);
        setTimeout(() => onExit(), 220);
        return;
      }

      const inscription = layout.inscriptions.find((ins) => ins.x === nx && ins.y === ny);
      const ahead = DIR_VECTORS[dir];
      const frontEnt = entities.find((e) => e.x === nx + ahead.dx && e.y === ny + ahead.dy);
      if (inscription) {
        setStatusNote(inscription.text);
      } else if (nx + ahead.dx === layout.exit.x && ny + ahead.dy === layout.exit.y) {
        setStatusNote(`${layout.exit.label} — STEP FORWARD TO PASS`);
      } else if (frontEnt) {
        setStatusNote(`APPARITION AHEAD: ${getCardDisplayName(frontEnt.card.name).toUpperCase()}`);
      } else {
        setStatusNote(`SECTOR (${nx}, ${ny}) · FACING ${DIR_VECTORS[dir].label}`);
      }
    },
    [dir, pos.x, pos.y, entities, isWall, layout, onExit]
  );

  const turnBy = useCallback((delta: number) => {
    setDir((prev) => (prev + delta + 4) % 4);
    animRef.current.turnOffset = delta > 0 ? 1 : -1;
    try {
      ChiptuneAudio.playWoodTick(1.12);
    } catch {}
  }, []);

  const reseedEntities = useCallback(() => {
    setEntities(buildEntitiesForLayout(layout));
    setStatusNote('NEW SPECIMENS CONJURED IN THE CORRIDORS');
    try {
      playSound('draw');
    } catch {}
  }, [layout]);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        e.preventDefault();
        e.stopPropagation();
        onExit();
        return;
      }
      if (k === 'w' || e.key === 'ArrowUp') {
        e.preventDefault();
        moveRelative(1, 0);
      } else if (k === 's' || e.key === 'ArrowDown') {
        e.preventDefault();
        moveRelative(-1, 0);
      } else if (k === 'a' || e.key === 'ArrowLeft') {
        e.preventDefault();
        turnBy(-1);
      } else if (k === 'd' || e.key === 'ArrowRight') {
        e.preventDefault();
        turnBy(1);
      } else if (k === 'q') {
        e.preventDefault();
        moveRelative(0, -1);
      } else if (k === 'e') {
        e.preventDefault();
        moveRelative(0, 1);
      } else if (k === 'r') {
        e.preventDefault();
        reseedEntities();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [moveRelative, turnBy, reseedEntities, onExit]);

  // Main 60fps 1-bit 5-slice perspective renderer
  useEffect(() => {
    let rafId = 0;

    const renderFrame = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dt = Math.min(0.05, (now - animRef.current.lastTick) / 1000);
      animRef.current.lastTick = now;

      // Decay stride, turn, and bump impulses smoothly
      animRef.current.stepPulse *= Math.pow(0.0015, dt);
      if (Math.abs(animRef.current.stepPulse) < 0.005) animRef.current.stepPulse = 0;

      animRef.current.turnOffset *= Math.pow(0.0008, dt);
      if (Math.abs(animRef.current.turnOffset) < 0.005) animRef.current.turnOffset = 0;

      animRef.current.bumpOffset *= Math.pow(0.0005, dt);
      if (Math.abs(animRef.current.bumpOffset) < 0.005) animRef.current.bumpOffset = 0;

      const W = 1280;
      const H = 720;
      const t = now * 0.001;

      // Camera sway from footstep bob, turn impulse, and lantern breathing
      const strideBobY = Math.sin(animRef.current.stepPulse * Math.PI) * 14;
      const turnPanX = animRef.current.turnOffset * 54;
      const bumpShakeX = Math.sin(animRef.current.bumpOffset * Math.PI * 5) * 12 * animRef.current.bumpOffset;
      const zoomScale = 1 + animRef.current.stepPulse * 0.055 + animRef.current.bumpOffset * 0.025;

      ctx.save();
      ctx.fillStyle = PALETTE.void;
      ctx.fillRect(0, 0, W, H);

      // Apply subtle camera transform around screen center
      ctx.translate(W / 2 + turnPanX + bumpShakeX, H / 2 + strideBobY);
      ctx.scale(zoomScale, zoomScale);
      ctx.translate(-W / 2, -H / 2);

      const fwd = DIR_VECTORS[dir];
      const left = DIR_VECTORS[(dir + 3) % 4];
      const right = DIR_VECTORS[(dir + 1) % 4];

      // Determine furthest visible depth slice before hitting a solid front wall (0..4)
      let maxVisibleDepth = 4;
      for (let d = 1; d <= 5; d++) {
        const cx = pos.x + fwd.dx * d;
        const cy = pos.y + fwd.dy * d;
        if (isWall(cx, cy)) {
          maxVisibleDepth = d - 1;
          break;
        }
      }

      // 1. Draw floor & ceiling trapezoids back-to-front for visible depth slices
      for (let d = maxVisibleDepth; d >= 0; d--) {
        const outer = SLICE_FRAMES[d];
        const inner = SLICE_FRAMES[d + 1];
        const shade = DEPTH_SHADES[d];

        // Ceiling slab
        ctx.fillStyle = shade.ceil;
        ctx.beginPath();
        ctx.moveTo(outer.x, outer.y);
        ctx.lineTo(outer.x + outer.w, outer.y);
        ctx.lineTo(inner.x + inner.w, inner.y);
        ctx.lineTo(inner.x, inner.y);
        ctx.closePath();
        ctx.fill();

        // Floor slab
        ctx.fillStyle = shade.floor;
        ctx.beginPath();
        ctx.moveTo(outer.x, outer.y + outer.h);
        ctx.lineTo(outer.x + outer.w, outer.y + outer.h);
        ctx.lineTo(inner.x + inner.w, inner.y + inner.h);
        ctx.lineTo(inner.x, inner.y + inner.h);
        ctx.closePath();
        ctx.fill();

        // Etched stone floor & ceiling seam lines
        ctx.strokeStyle = PALETTE.void;
        ctx.lineWidth = d === 0 ? 2 : 1.25;
        ctx.strokeRect(inner.x, inner.y, inner.w, inner.h);

        // Center floor flagstone divider
        ctx.beginPath();
        ctx.moveTo(outer.x + outer.w * 0.5, outer.y + outer.h);
        ctx.lineTo(inner.x + inner.w * 0.5, inner.y + inner.h);
        ctx.stroke();
      }

      // 2. Draw side walls (left/right) and front end-cap wall back-to-front
      for (let d = maxVisibleDepth; d >= 0; d--) {
        const outer = SLICE_FRAMES[d];
        const inner = SLICE_FRAMES[d + 1];
        const shade = DEPTH_SHADES[d];

        const cellX = pos.x + fwd.dx * d;
        const cellY = pos.y + fwd.dy * d;

        const leftBlocked = isWall(cellX + left.dx, cellY + left.dy);
        const rightBlocked = isWall(cellX + right.dx, cellY + right.dy);

        // LEFT WALL OR SIDE PORTAL
        if (leftBlocked) {
          ctx.fillStyle = shade.side;
          ctx.beginPath();
          ctx.moveTo(outer.x, outer.y);
          ctx.lineTo(inner.x, inner.y);
          ctx.lineTo(inner.x, inner.y + inner.h);
          ctx.lineTo(outer.x, outer.y + outer.h);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = PALETTE.void;
          ctx.lineWidth = 2;
          ctx.stroke();

          // Horizontal masonry mortar courses on left wall
          const midY1 = (outer.y + outer.h * 0.33);
          const inMidY1 = (inner.y + inner.h * 0.33);
          const midY2 = (outer.y + outer.h * 0.67);
          const inMidY2 = (inner.y + inner.h * 0.67);
          ctx.strokeStyle = shade.trim;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(outer.x, midY1);
          ctx.lineTo(inner.x, inMidY1);
          ctx.moveTo(outer.x, midY2);
          ctx.lineTo(inner.x, inMidY2);
          ctx.stroke();
        } else {
          // Open side corridor to the left: draw recessed side-passage wall face
          ctx.fillStyle = shade.wall;
          ctx.fillRect(outer.x, inner.y, inner.x - outer.x, inner.h);
          ctx.strokeStyle = PALETTE.void;
          ctx.lineWidth = 2;
          ctx.strokeRect(outer.x, inner.y, inner.x - outer.x, inner.h);

          // Upper/lower lintel triangles framing the side opening
          ctx.fillStyle = shade.ceil;
          ctx.beginPath();
          ctx.moveTo(outer.x, outer.y);
          ctx.lineTo(inner.x, inner.y);
          ctx.lineTo(outer.x, inner.y);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = shade.floor;
          ctx.beginPath();
          ctx.moveTo(outer.x, outer.y + outer.h);
          ctx.lineTo(inner.x, inner.y + inner.h);
          ctx.lineTo(outer.x, inner.y + inner.h);
          ctx.closePath();
          ctx.fill();
        }

        // RIGHT WALL OR SIDE PORTAL
        if (rightBlocked) {
          ctx.fillStyle = shade.side;
          ctx.beginPath();
          ctx.moveTo(outer.x + outer.w, outer.y);
          ctx.lineTo(inner.x + inner.w, inner.y);
          ctx.lineTo(inner.x + inner.w, inner.y + inner.h);
          ctx.lineTo(outer.x + outer.w, outer.y + outer.h);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = PALETTE.void;
          ctx.lineWidth = 2;
          ctx.stroke();

          const midY1 = outer.y + outer.h * 0.33;
          const inMidY1 = inner.y + inner.h * 0.33;
          const midY2 = outer.y + outer.h * 0.67;
          const inMidY2 = inner.y + inner.h * 0.67;
          ctx.strokeStyle = shade.trim;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(outer.x + outer.w, midY1);
          ctx.lineTo(inner.x + inner.w, inMidY1);
          ctx.moveTo(outer.x + outer.w, midY2);
          ctx.lineTo(inner.x + inner.w, inMidY2);
          ctx.stroke();
        } else {
          // Open side corridor to the right
          const sideW = outer.x + outer.w - (inner.x + inner.w);
          ctx.fillStyle = shade.wall;
          ctx.fillRect(inner.x + inner.w, inner.y, sideW, inner.h);
          ctx.strokeStyle = PALETTE.void;
          ctx.lineWidth = 2;
          ctx.strokeRect(inner.x + inner.w, inner.y, sideW, inner.h);

          ctx.fillStyle = shade.ceil;
          ctx.beginPath();
          ctx.moveTo(outer.x + outer.w, outer.y);
          ctx.lineTo(inner.x + inner.w, inner.y);
          ctx.lineTo(outer.x + outer.w, inner.y);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = shade.floor;
          ctx.beginPath();
          ctx.moveTo(outer.x + outer.w, outer.y + outer.h);
          ctx.lineTo(inner.x + inner.w, inner.y + inner.h);
          ctx.lineTo(outer.x + outer.w, inner.y + inner.h);
          ctx.closePath();
          ctx.fill();
        }

        // If this is the deepest visible slice and a front wall blocks d + 1, cap the tunnel
        if (d === maxVisibleDepth) {
          const nextX = pos.x + fwd.dx * (d + 1);
          const nextY = pos.y + fwd.dy * (d + 1);
          if (isWall(nextX, nextY)) {
            ctx.fillStyle = shade.wall;
            ctx.fillRect(inner.x, inner.y, inner.w, inner.h);
            ctx.strokeStyle = PALETTE.void;
            ctx.lineWidth = 2.5;
            ctx.strokeRect(inner.x, inner.y, inner.w, inner.h);

            // Etched stonework courses & subtle occult arch relief on blocking wall
            ctx.strokeStyle = shade.trim;
            ctx.lineWidth = 1;
            const rows = 4;
            for (let r = 1; r < rows; r++) {
              const ry = inner.y + (inner.h / rows) * r;
              ctx.beginPath();
              ctx.moveTo(inner.x + 4, ry);
              ctx.lineTo(inner.x + inner.w - 4, ry);
              ctx.stroke();
            }

            // Engraved diamond sigil on blocking front wall
            const cx = inner.x + inner.w * 0.5;
            const cy = inner.y + inner.h * 0.48;
            const sigR = Math.min(inner.w, inner.h) * 0.16;
            ctx.strokeStyle = PALETTE.void;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(cx, cy - sigR);
            ctx.lineTo(cx + sigR * 0.72, cy);
            ctx.lineTo(cx, cy + sigR);
            ctx.lineTo(cx - sigR * 0.72, cy);
            ctx.closePath();
            ctx.stroke();
          }
        }

        // 2b. Render glowing gothic Exit Archway if standing in cell (cellX, cellY) at depth d (d >= 1)
        if (d >= 1 && cellX === layout.exit.x && cellY === layout.exit.y) {
          const archW = inner.w * 0.56;
          const archH = inner.h * 0.84;
          const archX = inner.x + (inner.w - archW) * 0.5;
          const archY = inner.y + inner.h - archH;
          const pulse = 0.72 + Math.sin(t * 3.4) * 0.22;

          ctx.save();
          // Outer crimson/gold lantern aura
          const portalGrad = ctx.createRadialGradient(
            archX + archW * 0.5,
            archY + archH * 0.55,
            archW * 0.08,
            archX + archW * 0.5,
            archY + archH * 0.55,
            archW * 0.85
          );
          portalGrad.addColorStop(0, mode === 'POST_BOSS' ? `rgba(246, 211, 121, ${(0.75 * pulse).toFixed(2)})` : `rgba(220, 68, 68, ${(0.72 * pulse).toFixed(2)})`);
          portalGrad.addColorStop(0.55, mode === 'POST_BOSS' ? `rgba(168, 98, 28, ${(0.32 * pulse).toFixed(2)})` : `rgba(128, 20, 24, ${(0.32 * pulse).toFixed(2)})`);
          portalGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = portalGrad;
          ctx.fillRect(inner.x, inner.y, inner.w, inner.h);

          // Pointed gothic doorway frame
          ctx.beginPath();
          ctx.moveTo(archX, archY + archH);
          ctx.lineTo(archX, archY + archH * 0.36);
          ctx.quadraticCurveTo(archX, archY, archX + archW * 0.5, archY);
          ctx.quadraticCurveTo(archX + archW, archY, archX + archW, archY + archH * 0.36);
          ctx.lineTo(archX + archW, archY + archH);
          ctx.closePath();
          ctx.fillStyle = mode === 'POST_BOSS' ? '#24180c' : '#1b090b';
          ctx.fill();
          ctx.lineWidth = Math.max(1.5, 4 - d * 0.6);
          ctx.strokeStyle = mode === 'POST_BOSS' ? '#f0c56b' : '#e05252';
          ctx.stroke();

          // Inner radiant slit
          ctx.beginPath();
          ctx.moveTo(archX + archW * 0.22, archY + archH);
          ctx.lineTo(archX + archW * 0.22, archY + archH * 0.42);
          ctx.quadraticCurveTo(archX + archW * 0.5, archY + archH * 0.14, archX + archW * 0.78, archY + archH * 0.42);
          ctx.lineTo(archX + archW * 0.78, archY + archH);
          ctx.closePath();
          ctx.fillStyle = mode === 'POST_BOSS' ? `rgba(254, 240, 199, ${(0.55 * pulse).toFixed(2)})` : `rgba(248, 113, 113, ${(0.5 * pulse).toFixed(2)})`;
          ctx.fill();
          ctx.restore();
        }

        // 3. Billboard any creature standing in cell (cellX, cellY) at depth d (d >= 1)
        if (d >= 1) {
          const ent = entities.find((e) => e.x === cellX && e.y === cellY);
          if (ent) {
            const url = getCardArtUrl(ent.card);
            const img = url ? spriteCacheRef.current.get(url) : undefined;
            const bob = Math.sin(t * 2.6 + d) * (5 / d);

            // Perspective sprite footprint grounded on the slice floor
            const spriteH = inner.h * 0.78;
            const spriteW = spriteH;
            const drawX = inner.x + (inner.w - spriteW) * 0.5;
            const drawY = inner.y + inner.h - spriteH - inner.h * 0.04 + bob;

            // Ground contact shadow ellipse
            ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
            ctx.beginPath();
            ctx.ellipse(
              inner.x + inner.w * 0.5,
              inner.y + inner.h - inner.h * 0.04,
              spriteW * 0.34,
              spriteH * 0.07,
              0,
              0,
              Math.PI * 2
            );
            ctx.fill();

            if (img && img.complete && img.naturalWidth > 0) {
              ctx.save();
              // Crisp pixel art scaling + distance brightness attenuation
              ctx.imageSmoothingEnabled = false;
              const brightness = Math.max(0.32, 1 - (d - 1) * 0.22);
              ctx.filter = `grayscale(100%) contrast(125%) brightness(${brightness.toFixed(2)})`;
              ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
              ctx.shadowBlur = Math.max(6, 22 - d * 4);
              ctx.drawImage(img, drawX, drawY, spriteW, spriteH);
              ctx.restore();
            } else {
              // Fallback monolith silhouette while sprite decodes
              ctx.fillStyle = PALETTE.grey4;
              ctx.fillRect(drawX + spriteW * 0.25, drawY + spriteH * 0.15, spriteW * 0.5, spriteH * 0.75);
            }
          }
        }
      }

      ctx.restore();

      // 4. Radial lantern vignette & warm/cold 1-bit torch flicker
      const flicker =
        Math.sin(t * 7.3) * 10 +
        Math.sin(t * 13.1) * 5 +
        (animRef.current.bumpOffset > 0 ? -28 * animRef.current.bumpOffset : 0);
      const innerRadius = 150 + flicker;
      const outerRadius = 640 + flicker * 1.4;

      const grad = ctx.createRadialGradient(
        W * 0.5 + turnPanX * 0.35,
        H * 0.5 + strideBobY * 0.4,
        Math.max(60, innerRadius),
        W * 0.5,
        H * 0.5,
        outerRadius
      );
      grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.36)');
      grad.addColorStop(0.85, 'rgba(0, 0, 0, 0.82)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.97)');

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Subtle CRT / etched scanline grain
      ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
      for (let y = 0; y < H; y += 4) {
        ctx.fillRect(0, y, W, 1);
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [pos.x, pos.y, dir, entities, isWall, layout, mode]);

  const aheadVec = DIR_VECTORS[dir];
  const adjacentCreature = entities.find(
    (e) => e.x === pos.x + aheadVec.dx && e.y === pos.y + aheadVec.dy
  );

  return (
    <div
      className="relative w-full h-full bg-[#070707] text-[#E3E3E3] font-mono select-none overflow-hidden"
      data-bump={bumpFlash}
    >
      {/* 1280x720 1-Bit Perspective Viewport */}
      <canvas
        ref={canvasRef}
        width={1280}
        height={720}
        className="absolute inset-0 w-full h-full block"
      />

      {/* Top-Left: Diegetic Compass & Coordinates */}
      <div className="absolute top-4 left-5 z-20 flex items-center gap-3 pointer-events-none">
        <div className="px-3.5 py-2 bg-[#0b0b0b]/90 border border-[#5c5c5c]/80 shadow-[0_6px_20px_rgba(0,0,0,0.9)]">
          <div className="text-[9px] uppercase tracking-[0.26em] text-[#9a9a9a]">
            {layout.title} · {layout.subtitle}
          </div>
          <div className="flex items-center gap-3 mt-0.5">
            <span className="font-['Cinzel',_serif] text-base font-black tracking-[0.18em] text-[#E3E3E3]">
              {DIR_VECTORS[dir].glyph} {DIR_VECTORS[dir].label}
            </span>
            <span className="text-xs text-[#9a9a9a]">
              [{pos.x}, {pos.y}]
            </span>
          </div>
        </div>
      </div>

      {/* Top-Right: Etched 10x10 Automap + Exit Button */}
      <div className="absolute top-4 right-5 z-20 flex items-start gap-3">
        <div
          className="p-2 bg-[#0a0a0a]/92 border border-[#5c5c5c]/80 shadow-[0_6px_20px_rgba(0,0,0,0.9)]"
          title="Explored Labyrinth Automap"
        >
          <div
            className="grid gap-[2px]"
            style={{ gridTemplateColumns: `repeat(${grid[0].length}, minmax(0, 1fr))` }}
          >
            {grid.map((row, rIdx) =>
              row.map((cell, cIdx) => {
                const isPlayer = pos.x === cIdx && pos.y === rIdx;
                const isExit = layout.exit.x === cIdx && layout.exit.y === rIdx;
                const hasCreature = entities.some((e) => e.x === cIdx && e.y === rIdx);
                const isSeen = visited.has(`${cIdx},${rIdx}`) || isExit;

                let tileBg = 'bg-[#121212]';
                if (isPlayer) tileBg = 'bg-[#E3E3E3]';
                else if (isSeen && cell === 1) tileBg = 'bg-[#303030]';
                else if (isSeen && cell === 0) tileBg = 'bg-[#5c5c5c]/65';

                return (
                  <div
                    key={`${cIdx}-${rIdx}`}
                    className={`w-2.5 h-2.5 flex items-center justify-center ${tileBg}`}
                  >
                    {isPlayer ? (
                      <span className="text-[7px] leading-none text-[#090909] font-black">
                        {DIR_VECTORS[dir].glyph}
                      </span>
                    ) : isExit ? (
                      <span className="w-1.5 h-1.5 rotate-45 bg-amber-300 shadow-[0_0_4px_#fcd34d]" />
                    ) : isSeen && hasCreature ? (
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                    ) : null}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={onExit}
            className="px-3.5 py-2 bg-[#14090a]/95 hover:bg-[#261012] border border-red-900/85 hover:border-red-500 text-[10.5px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.18em] text-red-200 hover:text-white transition-colors cursor-pointer shadow-[0_4px_14px_rgba(0,0,0,0.85)]"
          >
            {mode === 'POST_BOSS' ? 'Skip Passage [ESC]' : mode === 'NODE_MAZE' ? 'Return to Map [ESC]' : 'Exit Labyrinth [ESC]'}
          </button>
          {mode === 'SANDBOX' && (
            <button
              type="button"
              onClick={reseedEntities}
              className="px-3.5 py-1.5 bg-[#0e0e0e]/95 hover:bg-[#1c1c1c] border border-[#5c5c5c]/80 hover:border-[#E3E3E3] text-[9.5px] uppercase tracking-[0.16em] text-[#9a9a9a] hover:text-[#E3E3E3] transition-colors cursor-pointer"
            >
              Reseed Foes [R]
            </button>
          )}
        </div>
      </div>

      {/* Center-Bottom: Close-Range Creature Encounter Plaque when facing a specimen 1 tile ahead */}
      {adjacentCreature && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-20 px-5 py-2.5 bg-[#0a0a0a]/92 border border-[#9a9a9a]/85 shadow-[0_8px_28px_rgba(0,0,0,0.95)] text-center pointer-events-none">
          <div className="text-[9px] uppercase tracking-[0.28em] text-[#9a9a9a]">
            {getCardTribeLabel(adjacentCreature.card)} · {adjacentCreature.card.attack} ATK / {adjacentCreature.card.health} HP
          </div>
          <div className="font-['Cinzel',_serif] text-base font-black uppercase tracking-[0.2em] text-[#E3E3E3] mt-0.5">
            {getCardDisplayName(adjacentCreature.card.name)}
          </div>
        </div>
      )}

      {/* Bottom Bar: Status Readout + Tactile Stone D-Pad */}
      <div className="absolute bottom-4 inset-x-5 z-20 flex items-end justify-between pointer-events-none">
        <div className="px-3.5 py-2 bg-[#0a0a0a]/90 border border-[#303030] text-[10.5px] uppercase tracking-[0.18em] text-[#9a9a9a]">
          {statusNote}
        </div>

        <div className="grid grid-cols-3 gap-1.5 pointer-events-auto bg-[#0a0a0a]/90 p-2 border border-[#303030]">
          <button
            type="button"
            onClick={() => turnBy(-1)}
            className="w-10 h-9 bg-[#141414] hover:bg-[#242424] border border-[#5c5c5c] text-xs font-bold text-[#E3E3E3] cursor-pointer"
            title="Turn Left (A / Left)"
          >
            ↺ A
          </button>
          <button
            type="button"
            onClick={() => moveRelative(1, 0)}
            className="w-10 h-9 bg-[#1a1a1a] hover:bg-[#2c2c2c] border border-[#9a9a9a] text-xs font-bold text-[#E3E3E3] cursor-pointer"
            title="Step Forward (W / Up)"
          >
            ▲ W
          </button>
          <button
            type="button"
            onClick={() => turnBy(1)}
            className="w-10 h-9 bg-[#141414] hover:bg-[#242424] border border-[#5c5c5c] text-xs font-bold text-[#E3E3E3] cursor-pointer"
            title="Turn Right (D / Right)"
          >
            D ↻
          </button>
          <button
            type="button"
            onClick={() => moveRelative(0, -1)}
            className="w-10 h-9 bg-[#111111] hover:bg-[#202020] border border-[#303030] text-[11px] text-[#9a9a9a] hover:text-[#E3E3E3] cursor-pointer"
            title="Strafe Left (Q)"
          >
            ◀ Q
          </button>
          <button
            type="button"
            onClick={() => moveRelative(-1, 0)}
            className="w-10 h-9 bg-[#141414] hover:bg-[#242424] border border-[#5c5c5c] text-xs font-bold text-[#E3E3E3] cursor-pointer"
            title="Step Back (S / Down)"
          >
            ▼ S
          </button>
          <button
            type="button"
            onClick={() => moveRelative(0, 1)}
            className="w-10 h-9 bg-[#111111] hover:bg-[#202020] border border-[#303030] text-[11px] text-[#9a9a9a] hover:text-[#E3E3E3] cursor-pointer"
            title="Strafe Right (E)"
          >
            E ▶
          </button>
        </div>
      </div>
    </div>
  );
}
