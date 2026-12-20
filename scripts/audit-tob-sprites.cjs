#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const esbuild = require('esbuild');

const ENTRY = path.resolve('src/utils/tob/tobActorSprites.ts');
const OUT_FILE = path.resolve('tob-sprites-audit.png');

const built = esbuild.buildSync({
  entryPoints: [ENTRY],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'node',
});

const mod = { exports: {} };
new Function('require', 'module', 'exports', built.outputFiles[0].text)(require, mod, mod.exports);
const spritesMod = mod.exports;

const ACTOR_SPRITES = spritesMod.ACTOR_SPRITES;
if (!ACTOR_SPRITES || typeof ACTOR_SPRITES !== 'object') {
  throw new Error('ACTOR_SPRITES export not found in tobActorSprites.ts');
}

const GRID_W = spritesMod.ACTOR_GRID_W ?? 16;
const GRID_H = spritesMod.ACTOR_GRID_H ?? 20;
const RASTER_W = spritesMod.ACTOR_RASTER_W ?? GRID_W + 2;
const RASTER_H = spritesMod.ACTOR_RASTER_H ?? GRID_H + 2;
const HALO_COLOR = spritesMod.ACTOR_HALO_COLOR ?? '#05080c';
const INK_COLOR = spritesMod.ACTOR_INK_COLOR ?? '#0a0f14';

function parseColor(str) {
  if (!str || typeof str !== 'string') return null;
  const s = str.trim().toLowerCase();
  if (s === 'transparent' || s === 'none') return null;
  if (s.startsWith('#')) {
    const h = s.slice(1);
    if (h.length === 3) {
      return [parseInt(h[0] + h[0], 16), parseInt(h[1] + h[1], 16), parseInt(h[2] + h[2], 16), 255];
    }
    if (h.length === 6) {
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 255];
    }
    if (h.length === 8) {
      return [
        parseInt(h.slice(0, 2), 16),
        parseInt(h.slice(2, 4), 16),
        parseInt(h.slice(4, 6), 16),
        parseInt(h.slice(6, 8), 16),
      ];
    }
  }
  const m = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/);
  if (m) {
    return [
      Math.round(Number(m[1])),
      Math.round(Number(m[2])),
      Math.round(Number(m[3])),
      m[4] !== undefined ? Math.round(Number(m[4]) * 255) : 255,
    ];
  }
  return null;
}

function sameColor(a, b) {
  const pa = parseColor(a);
  const pb = parseColor(b);
  return Boolean(pa && pb && pa[0] === pb[0] && pa[1] === pb[1] && pa[2] === pb[2]);
}

const entries = Object.entries(ACTOR_SPRITES);
const sampleVisual =
  typeof spritesMod.resolveActorVisual === 'function'
    ? (() => {
        try {
          return spritesMod.resolveActorVisual({ name: 'Pilgrim', isPlayer: true });
        } catch {
          return null;
        }
      })()
    : null;

function findRowKey(obj) {
  if (!obj || typeof obj !== 'object') return null;
  return (
    Object.keys(obj).find((k) => Array.isArray(obj[k]) && obj[k].length >= 8 && typeof obj[k][0] === 'string') || null
  );
}

function getPalette(def) {
  return def?.palette ?? def?.defaultPalette ?? def?.colors ?? sampleVisual?.palette ?? null;
}

function isRectList(v) {
  return (
    Array.isArray(v) &&
    v.length > 0 &&
    typeof v[0] === 'object' &&
    typeof v[0].x === 'number' &&
    typeof v[0].y === 'number' &&
    typeof (v[0].fill ?? v[0].color ?? v[0].hex) === 'string'
  );
}

function geometryKey(rects) {
  return rects
    .map((r) => `${r.x},${r.y},${r.w ?? r.width ?? 1},${r.h ?? r.height ?? 1}`)
    .sort()
    .join('|');
}

const sampleRowKey = findRowKey(sampleVisual);
const sampleIdKeys = sampleVisual
  ? Object.keys(sampleVisual).filter((k) => typeof sampleVisual[k] === 'string' && sampleVisual[k] in ACTOR_SPRITES)
  : [];

const strategies = [
  {
    name: 'buildActorPortraitRects(merged visual)',
    fn: (id, def) => {
      if (typeof spritesMod.buildActorPortraitRects !== 'function') return null;
      const pal = getPalette(def);
      const vis = { ...(sampleVisual || {}), ...(def && typeof def === 'object' ? def : {}) };
      for (const k of sampleIdKeys) vis[k] = id;
      vis.id = id;
      vis.spriteId = id;
      vis.sprite = def;
      vis.spriteDef = def;
      vis.def = def;
      const defRowKey = findRowKey(def);
      if (sampleRowKey && defRowKey) vis[sampleRowKey] = def[defRowKey];
      if (pal) vis.palette = pal;
      return spritesMod.buildActorPortraitRects(vis);
    },
  },
  {
    name: 'buildActorPortraitRects(id, palette)',
    fn: (id, def) => {
      if (typeof spritesMod.buildActorPortraitRects !== 'function') return null;
      return spritesMod.buildActorPortraitRects(id, getPalette(def));
    },
  },
  {
    name: 'buildActorPortraitRects(def)',
    fn: (_id, def) => {
      if (typeof spritesMod.buildActorPortraitRects !== 'function') return null;
      return spritesMod.buildActorPortraitRects(def);
    },
  },
  {
    name: 'direct grid + palette raster',
    fn: (_id, def) => {
      const defRowKey = findRowKey(def);
      const rows = defRowKey ? def[defRowKey] : Array.isArray(def) ? def : null;
      const pal = getPalette(def) || {};
      if (!rows) return null;
      const rects = [];
      for (let y = 0; y < rows.length; y++) {
        const line = rows[y];
        for (let x = 0; x < line.length; x++) {
          const ch = line[x];
          if (ch === '.' || ch === ' ') continue;
          const color =
            pal[ch] ??
            (ch === 'k' || ch === 'K' || ch === '#' ? INK_COLOR : null) ??
            (ch === 'p' || ch === 'P' || ch === '1' ? pal.primary ?? pal.base ?? pal.body : null) ??
            (ch === 's' || ch === 'S' || ch === '2' ? pal.secondary ?? pal.shade ?? pal.mid : null) ??
            (ch === 'h' || ch === 'H' || ch === '3' ? pal.highlight ?? pal.hi ?? pal.light : null) ??
            (ch === 'a' || ch === 'A' || ch === '4' ? pal.accent ?? pal.trim : null) ??
            (ch === 'e' || ch === 'E' || ch === '5' ? pal.eye ?? pal.glow : null) ??
            '#ff00ff';
          rects.push({ x, y, w: 1, h: 1, fill: color });
        }
      }
      return rects;
    },
  },
];

let chosenStrategy = null;
const probeLast = entries[entries.length - 1];
for (const strat of strategies) {
  try {
    const r0 = strat.fn(entries[0][0], entries[0][1]);
    const r1 = strat.fn(probeLast[0], probeLast[1]);
    if (isRectList(r0) && isRectList(r1) && geometryKey(r0) !== geometryKey(r1)) {
      chosenStrategy = strat;
      break;
    }
  } catch {
    // try next strategy
  }
}

if (!chosenStrategy) {
  console.error('No strategy produced distinct sprite geometries.');
  console.error('ACTOR_SPRITES[0] keys:', Object.keys(entries[0][1] || {}));
  console.error('sampleVisual keys:', sampleVisual ? Object.keys(sampleVisual) : null);
  process.exit(1);
}

const uniqueGeos = new Set();

function rasterizeSprite(id, def) {
  const rects = chosenStrategy.fn(id, def) || [];
  uniqueGeos.add(geometryKey(rects));
  let maxX = 0;
  let maxY = 0;
  let hasHalo = false;

  for (const r of rects) {
    const rw = r.w ?? r.width ?? 1;
    const rh = r.h ?? r.height ?? 1;
    const col = r.fill ?? r.color ?? r.hex;
    if (r.x + rw > maxX) maxX = r.x + rw;
    if (r.y + rh > maxY) maxY = r.y + rh;
    if (sameColor(col, HALO_COLOR)) hasHalo = true;
  }

  const alreadyRaster = hasHalo || maxX > GRID_W || maxY > GRID_H;
  const ox = alreadyRaster ? 0 : 1;
  const oy = alreadyRaster ? 0 : 1;

  const grid = Array.from({ length: RASTER_H }, () => Array(RASTER_W).fill(null));
  for (const r of rects) {
    const rw = Math.max(1, Math.round(r.w ?? r.width ?? 1));
    const rh = Math.max(1, Math.round(r.h ?? r.height ?? 1));
    const col = parseColor(r.fill ?? r.color ?? r.hex);
    if (!col) continue;
    for (let dy = 0; dy < rh; dy++) {
      for (let dx = 0; dx < rw; dx++) {
        const px = Math.round(r.x) + dx + ox;
        const py = Math.round(r.y) + dy + oy;
        if (px >= 0 && px < RASTER_W && py >= 0 && py < RASTER_H) {
          grid[py][px] = col;
        }
      }
    }
  }

  if (!alreadyRaster) {
    const haloRgba = parseColor(HALO_COLOR);
    const haloMarks = [];
    for (let y = 0; y < RASTER_H; y++) {
      for (let x = 0; x < RASTER_W; x++) {
        if (grid[y][x]) continue;
        if (
          (y > 0 && grid[y - 1][x]) ||
          (y < RASTER_H - 1 && grid[y + 1][x]) ||
          (x > 0 && grid[y][x - 1]) ||
          (x < RASTER_W - 1 && grid[y][x + 1])
        ) {
          haloMarks.push([x, y]);
        }
      }
    }
    for (const [x, y] of haloMarks) grid[y][x] = haloRgba;
  }
  return grid;
}

const FONT = {
  A: ['.##.', '#..#', '####', '#..#', '#..#'],
  B: ['###.', '#..#', '###.', '#..#', '###.'],
  C: ['.###', '#...', '#...', '#...', '.###'],
  D: ['###.', '#..#', '#..#', '#..#', '###.'],
  E: ['####', '#...', '###.', '#...', '####'],
  F: ['####', '#...', '###.', '#...', '#...'],
  G: ['.###', '#...', '#.##', '#..#', '.###'],
  H: ['#..#', '#..#', '####', '#..#', '#..#'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  J: ['..##', '...#', '...#', '#..#', '.##.'],
  K: ['#..#', '#.#.', '##..', '#.#.', '#..#'],
  L: ['#...', '#...', '#...', '#...', '####'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
  N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
  O: ['.##.', '#..#', '#..#', '#..#', '.##.'],
  P: ['###.', '#..#', '###.', '#...', '#...'],
  Q: ['.###.', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['###.', '#..#', '###.', '#.#.', '#..#'],
  S: ['.###', '#...', '.##.', '...#', '###.'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  U: ['#..#', '#..#', '#..#', '#..#', '.##.'],
  V: ['#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
  Y: ['#...#', '.#.#.', '..#..', '..#..', '..#..'],
  Z: ['####', '..#.', '.#..', '#...', '####'],
  '0': ['.##.', '#.##', '##.#', '#..#', '.##.'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['###.', '...#', '.##.', '#...', '####'],
  '3': ['###.', '...#', '.##.', '...#', '###.'],
  '4': ['#..#', '#..#', '####', '...#', '...#'],
  '5': ['####', '#...', '###.', '...#', '###.'],
  '6': ['.###', '#...', '###.', '#..#', '.##.'],
  '7': ['####', '...#', '..#.', '.#..', '.#..'],
  '8': ['.##.', '#..#', '.##.', '#..#', '.##.'],
  '9': ['.##.', '#..#', '.###', '...#', '###.'],
  _: ['...', '...', '...', '...', '###'],
  '-': ['...', '...', '###', '...', '...'],
  '/': ['..#', '..#', '.#.', '#..', '#..'],
  '+': ['...', '.#.', '###', '.#.', '...'],
  '(': ['.#', '#.', '#.', '#.', '.#'],
  ')': ['#.', '.#', '.#', '.#', '#.'],
  '[': ['##', '#.', '#.', '#.', '##'],
  ']': ['##', '.#', '.#', '.#', '##'],
  ':': ['.', '#', '.', '#', '.'],
  '.': ['.', '.', '.', '.', '#'],
  ' ': ['..', '..', '..', '..', '..'],
};

function measureText(str, scale) {
  let w = 0;
  for (const ch of str.toUpperCase()) {
    const g = FONT[ch] || FONT[' '];
    w += (g[0].length + 1) * scale;
  }
  return Math.max(0, w - scale);
}

const COLS = 9;
const ROWS = Math.ceil(entries.length / COLS);
const CELL_W = 160;
const CELL_H = 140;
const PAD = 12;
const HEADER_H = 34;
const W = PAD * 2 + COLS * CELL_W;
const H = PAD * 2 + HEADER_H + ROWS * CELL_H;
const buf = Buffer.alloc(W * H * 4);

function blendPx(x, y, rgba) {
  if (!rgba || x < 0 || y < 0 || x >= W || y >= H) return;
  const idx = (y * W + x) * 4;
  const a = rgba[3];
  if (a === 255) {
    buf[idx] = rgba[0];
    buf[idx + 1] = rgba[1];
    buf[idx + 2] = rgba[2];
    buf[idx + 3] = 255;
    return;
  }
  if (a === 0) return;
  const af = a / 255;
  const inv = 1 - af;
  buf[idx] = Math.round(rgba[0] * af + buf[idx] * inv);
  buf[idx + 1] = Math.round(rgba[1] * af + buf[idx + 1] * inv);
  buf[idx + 2] = Math.round(rgba[2] * af + buf[idx + 2] * inv);
  buf[idx + 3] = 255;
}

function fillRect(x, y, w, h, hex) {
  const c = Array.isArray(hex) ? hex : parseColor(hex);
  for (let py = y; py < y + h; py++) {
    for (let px = x; px < x + w; px++) blendPx(px, py, c);
  }
}

function strokeRect(x, y, w, h, hex) {
  fillRect(x, y, w, 1, hex);
  fillRect(x, y + h - 1, w, 1, hex);
  fillRect(x, y, 1, h, hex);
  fillRect(x + w - 1, y, 1, h, hex);
}

function drawText(str, x, y, scale, hex) {
  const c = parseColor(hex);
  let cx = x;
  for (const ch of str.toUpperCase()) {
    const g = FONT[ch] || FONT[' '];
    for (let gy = 0; gy < g.length; gy++) {
      for (let gx = 0; gx < g[gy].length; gx++) {
        if (g[gy][gx] === '#') fillRect(cx + gx * scale, y + gy * scale, scale, scale, c);
      }
    }
    cx += (g[0].length + 1) * scale;
  }
}

function drawGrid(grid, x, y, scale) {
  for (let gy = 0; gy < grid.length; gy++) {
    for (let gx = 0; gx < grid[gy].length; gx++) {
      const c = grid[gy][gx];
      if (c) fillRect(x + gx * scale, y + gy * scale, scale, scale, c);
    }
  }
}

function wrapLabel(id, maxWidthPx, scale) {
  if (measureText(id, scale) <= maxWidthPx) return [id];
  const parts = id.split('_');
  const lines = [];
  let cur = '';
  for (const p of parts) {
    const next = cur ? `${cur}_${p}` : p;
    if (cur && measureText(next, scale) > maxWidthPx) {
      lines.push(cur);
      cur = p;
    } else {
      cur = next;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 2);
}

fillRect(0, 0, W, H, '#070a0f');
drawText(`CAVERNS OF TOB - ACTOR SPRITES (${entries.length}) [4X DARK + 1X SAND]`, PAD + 4, PAD + 8, 2, '#e2e8f0');

entries.forEach(([id, def], idx) => {
  const col = idx % COLS;
  const row = Math.floor(idx / COLS);
  const cx = PAD + col * CELL_W;
  const cy = PAD + HEADER_H + row * CELL_H;
  const grid = rasterizeSprite(id, def);

  fillRect(cx + 2, cy + 2, CELL_W - 4, CELL_H - 4, '#0d131b');
  strokeRect(cx + 2, cy + 2, CELL_W - 4, CELL_H - 4, '#1e293b');

  drawText(String(idx + 1).padStart(2, '0'), cx + 7, cy + 7, 2, '#64748b');

  const stageW = RASTER_W * 4;
  const stageH = RASTER_H * 4;
  const sx = cx + Math.floor((CELL_W - stageW) / 2) - 4;
  const sy = cy + 10;
  fillRect(sx - 2, sy - 2, stageW + 4, stageH + 4, '#111924');
  drawGrid(grid, sx, sy, 4);

  const tx = cx + CELL_W - RASTER_W - 9;
  const ty = cy + 8;
  fillRect(tx - 2, ty - 2, RASTER_W + 4, RASTER_H + 4, '#9a7d4e');
  drawGrid(grid, tx, ty, 1);

  const lines = wrapLabel(id, CELL_W - 14, 2);
  const baseY = lines.length === 1 ? cy + 114 : cy + 106;
  lines.forEach((line, li) => {
    const lw = measureText(line, 2);
    drawText(line, cx + Math.floor((CELL_W - lw) / 2), baseY + li * 13, 2, '#cbd5e1');
  });
});

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}

function crc32(b) {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = crcTable[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8;
ihdr[9] = 6;

const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  const rowOff = y * (1 + W * 4);
  raw[rowOff] = 0;
  buf.copy(raw, rowOff + 1, y * W * 4, (y + 1) * W * 4);
}

const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  pngChunk('IHDR', ihdr),
  pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  pngChunk('IEND', Buffer.alloc(0)),
]);

fs.writeFileSync(OUT_FILE, png);
console.log(
  `Wrote ${OUT_FILE} (${W}x${H}, ${entries.length} sprites, ${uniqueGeos.size} unique silhouettes via ${chosenStrategy.name})`
);