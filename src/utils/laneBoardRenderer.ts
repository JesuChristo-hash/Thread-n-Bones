import {
  CATEGORY_META,
  getRpsRelation,
  LANE_IDS,
  LANE_LABELS,
  LANE_PADS,
  LANE_WAYPOINTS,
  NEXUS_POS,
} from '../data/laneGeneralsData';
import {
  CombatCategory,
  LANE_WORLD_H,
  LANE_WORLD_W,
  LaneGameState,
  LaneId,
} from './laneGeneralsTypes';

export const LANE_CREST_POS: Record<LaneId, { x: number; y: number }> = {
  top: { x: 268, y: 54 },
  mid: { x: 600, y: 342 },
  bot: { x: 775, y: 766 },
};

// Winding river spine crossing TOP (~325,115), MID (600,410), and BOT (~865,706)
const RIVER_POINTS: Array<{ x: number; y: number }> = [
  { x: 245, y: -30 },
  { x: 285, y: 45 },
  { x: 325, y: 115 },
  { x: 412, y: 215 },
  { x: 505, y: 318 },
  { x: 600, y: 410 },
  { x: 695, y: 502 },
  { x: 785, y: 602 },
  { x: 865, y: 706 },
  { x: 925, y: 785 },
  { x: 965, y: 855 },
];

const BRIDGES: Array<{ x: number; y: number; angle: number; length: number; width: number }> = [
  { x: 325, y: 115, angle: Math.atan2(105 - 122, 590 - 138), length: 82, width: 70 },
  { x: 600, y: 410, angle: Math.atan2(258 - 562, 850 - 350), length: 84, width: 70 },
  { x: 865, y: 705, angle: Math.atan2(698 - 715, 1062 - 610), length: 82, width: 70 },
];

const BRAZIERS: Array<{ x: number; y: number; team: 'player' | 'enemy' }> = [
  { x: 42, y: 652, team: 'player' },
  { x: 170, y: 772, team: 'player' },
  { x: 1030, y: 48, team: 'enemy' },
  { x: 1156, y: 168, team: 'enemy' },
];

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function pointToSegmentDist(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 <= 0.0001) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function distToPolyline(px: number, py: number, pts: Array<{ x: number; y: number }>): number {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = pointToSegmentDist(px, py, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
    if (d < best) best = d;
  }
  return best;
}

function isClearJungleSpot(x: number, y: number, padMargin = 54, laneMargin = 62): boolean {
  if (x < 34 || y < 34 || x > LANE_WORLD_W - 34 || y > LANE_WORLD_H - 34) return false;
  if (Math.hypot(x - NEXUS_POS.player.x, y - NEXUS_POS.player.y) < 130) return false;
  if (Math.hypot(x - NEXUS_POS.enemy.x, y - NEXUS_POS.enemy.y) < 130) return false;
  for (const lane of LANE_IDS) {
    if (distToPolyline(x, y, LANE_WAYPOINTS[lane]) < laneMargin) return false;
  }
  if (distToPolyline(x, y, RIVER_POINTS) < 48) return false;
  for (const pad of LANE_PADS) {
    if (Math.hypot(x - pad.x, y - pad.y) < padMargin) return false;
  }
  for (const lane of LANE_IDS) {
    const c = LANE_CREST_POS[lane];
    if (Math.abs(x - c.x) < 82 && Math.abs(y - c.y) < 34) return false;
  }
  return true;
}

function traceSmoothCurve(ctx: CanvasRenderingContext2D, pts: Array<{ x: number; y: number }>): void {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (pts[i].x + pts[i + 1].x) * 0.5;
    const midY = (pts[i].y + pts[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
}

function getReadyImg(images: Map<string, HTMLImageElement>, rel: string): HTMLImageElement | null {
  const img = images.get(rel);
  if (img && img.complete && img.naturalWidth > 0) return img;
  return null;
}

function drawPlateau(
  ctx: CanvasRenderingContext2D,
  points: Array<[number, number]>,
  fill: string,
  cliffColor: string,
  rimColor: string
): void {
  // Cliff shadow extrusion
  ctx.save();
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y + 12) : ctx.lineTo(x, y + 12)));
  ctx.closePath();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  ctx.fill();

  // Lower cliff wall
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y + 7) : ctx.lineTo(x, y + 7)));
  ctx.closePath();
  ctx.fillStyle = cliffColor;
  ctx.fill();

  // Top mesa surface
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = rimColor;
  ctx.stroke();
  ctx.restore();
}

function trimPolyline(
  pts: Array<{ x: number; y: number }>,
  startTrim: number,
  endTrim: number
): Array<{ x: number; y: number }> {
  const out = pts.map((p) => ({ x: p.x, y: p.y }));
  if (out.length < 2) return out;

  const sDx = out[1].x - out[0].x;
  const sDy = out[1].y - out[0].y;
  const sLen = Math.hypot(sDx, sDy);
  if (sLen > startTrim + 4) {
    out[0] = {
      x: out[0].x + (sDx / sLen) * startTrim,
      y: out[0].y + (sDy / sLen) * startTrim,
    };
  }

  const n = out.length;
  const eDx = out[n - 2].x - out[n - 1].x;
  const eDy = out[n - 2].y - out[n - 1].y;
  const eLen = Math.hypot(eDx, eDy);
  if (eLen > endTrim + 4) {
    out[n - 1] = {
      x: out[n - 1].x + (eDx / eLen) * endTrim,
      y: out[n - 1].y + (eDy / eLen) * endTrim,
    };
  }
  return out;
}

function drawAllCobblestoneRoads(ctx: CanvasRenderingContext2D, rand: () => number): void {
  const trimmedByLane = LANE_IDS.map((lane) => ({
    lane,
    pts: trimPolyline(LANE_WAYPOINTS[lane], 74, 74),
  }));

  const traceAll = () => {
    for (const { pts } of trimmedByLane) {
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
    }
  };

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Merged passes so lanes fuse cleanly without curbs cutting across each other
  ctx.strokeStyle = '#0b0807';
  ctx.lineWidth = 82;
  traceAll();

  ctx.strokeStyle = '#2d231e';
  ctx.lineWidth = 74;
  traceAll();

  ctx.strokeStyle = '#191412';
  ctx.lineWidth = 66;
  traceAll();

  ctx.strokeStyle = 'rgba(138, 108, 86, 0.14)';
  ctx.lineWidth = 34;
  traceAll();

  // Stamped curbs & worn flagstones, staying clear of both base plazas
  for (const { lane, pts } of trimmedByLane) {
    const otherLanes = trimmedByLane.filter((x) => x.lane !== lane);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const segLen = Math.hypot(b.x - a.x, b.y - a.y);
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const steps = Math.floor(segLen / 18);

      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const cx = a.x + (b.x - a.x) * t;
        const cy = a.y + (b.y - a.y) * t;

        if (
          Math.hypot(cx - NEXUS_POS.player.x, cy - NEXUS_POS.player.y) < 96 ||
          Math.hypot(cx - NEXUS_POS.enemy.x, cy - NEXUS_POS.enemy.y) < 96
        ) {
          continue;
        }

        for (const side of [-1, 1]) {
          const sx = cx - Math.sin(ang) * side * 34;
          const sy = cy + Math.cos(ang) * side * 34;
          if (otherLanes.some((o) => distToPolyline(sx, sy, o.pts) < 35)) continue;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(ang);
          ctx.fillStyle = rand() > 0.45 ? '#352a24' : '#29201b';
          ctx.fillRect(-7, -3, 13, 6);
          ctx.strokeStyle = 'rgba(0,0,0,0.55)';
          ctx.lineWidth = 0.8;
          ctx.strokeRect(-7, -3, 13, 6);
          ctx.restore();
        }

        const rowShift = (s % 2) * 5;
        for (const lat of [-18, 0, 18]) {
          if (rand() < 0.24) continue;
          const jitterX = (rand() - 0.5) * 4;
          const jitterY = (rand() - 0.5) * 3;
          const fx = cx - Math.sin(ang) * (lat + jitterY) + Math.cos(ang) * (rowShift + jitterX);
          const fy = cy + Math.cos(ang) * (lat + jitterY) + Math.sin(ang) * (rowShift + jitterX);
          if (
            Math.hypot(fx - NEXUS_POS.player.x, fy - NEXUS_POS.player.y) < 94 ||
            Math.hypot(fx - NEXUS_POS.enemy.x, fy - NEXUS_POS.enemy.y) < 94
          ) {
            continue;
          }
          ctx.save();
          ctx.translate(fx, fy);
          ctx.rotate(ang + (rand() - 0.5) * 0.12);
          const w = 11 + rand() * 5;
          const h = 10 + rand() * 4;
          ctx.fillStyle =
            rand() > 0.65
              ? 'rgba(72, 58, 50, 0.42)'
              : rand() > 0.3
                ? 'rgba(54, 43, 38, 0.38)'
                : 'rgba(38, 30, 27, 0.45)';
          ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
          ctx.strokeStyle = 'rgba(8, 6, 5, 0.5)';
          ctx.lineWidth = 0.9;
          ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);
          ctx.restore();
        }
      }
    }
  }
  ctx.restore();
}

function drawBridge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Drop shadow on water
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(-length * 0.5 + 4, -width * 0.5 + 6, length, width);

  // Stone bridge deck
  ctx.fillStyle = '#261e1a';
  ctx.fillRect(-length * 0.5, -width * 0.5, length, width);

  // Timber & stone cross-planks
  const plankCount = 9;
  const plankW = length / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const px = -length * 0.5 + i * plankW;
    ctx.fillStyle = i % 2 === 0 ? '#322721' : '#2a201b';
    ctx.fillRect(px + 1, -width * 0.5 + 6, plankW - 2, width - 12);
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 1, -width * 0.5 + 6, plankW - 2, width - 12);
  }

  // Heavy side stone parapets & corner posts
  for (const side of [-1, 1]) {
    const py = side * (width * 0.5 - 4);
    ctx.fillStyle = '#473932';
    ctx.fillRect(-length * 0.5 - 3, py - 4, length + 6, 8);
    ctx.strokeStyle = '#120d0b';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-length * 0.5 - 3, py - 4, length + 6, 8);

    // 4 bridge capstones/pillars
    for (const postX of [-length * 0.5 - 2, -length * 0.18, length * 0.18, length * 0.5 + 2]) {
      ctx.fillStyle = '#5c4b42';
      ctx.fillRect(postX - 5, py - 5, 10, 10);
      ctx.strokeStyle = '#0e0a09';
      ctx.strokeRect(postX - 5, py - 5, 10, 10);
    }
  }

  ctx.restore();
}

function drawDeadwoodCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  rand: () => number
): void {
  ctx.save();
  ctx.translate(x, y);
  // Ground cast shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.ellipse(5 * scale, 7 * scale, 16 * scale, 9 * scale, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Dark gnarled pine/thorn tiers
  const layers = [
    { r: 15 * scale, y: 0, fill: '#151b16' },
    { r: 11 * scale, y: -4 * scale, fill: '#1c251d' },
    { r: 7 * scale, y: -7 * scale, fill: '#263126' },
  ];
  for (const l of layers) {
    ctx.beginPath();
    const spikes = 7;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2 + rand() * 0.18;
      const rad = i % 2 === 0 ? l.r : l.r * 0.62;
      const px = Math.cos(a) * rad;
      const py = l.y + Math.sin(a) * rad * 0.85;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = l.fill;
    ctx.fill();
    ctx.strokeStyle = 'rgba(6, 9, 7, 0.7)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

function drawSanctumPlaza(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  team: 'player' | 'enemy'
): void {
  ctx.save();
  const isPlayer = team === 'player';

  // Ambient ground glow
  const grad = ctx.createRadialGradient(x, y, 25, x, y, 145);
  grad.addColorStop(0, isPlayer ? 'rgba(153, 27, 27, 0.34)' : 'rgba(107, 33, 168, 0.34)');
  grad.addColorStop(0.65, isPlayer ? 'rgba(69, 10, 10, 0.15)' : 'rgba(59, 7, 100, 0.15)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, 145, 0, Math.PI * 2);
  ctx.fill();

  // Stepped octagonal ritual stone dais
  for (const [rad, fill, stroke] of [
    [92, '#1a1412', '#3a2a24'],
    [72, '#221917', isPlayer ? 'rgba(220, 38, 38, 0.45)' : 'rgba(168, 85, 247, 0.45)'],
    [54, '#181110', isPlayer ? 'rgba(251, 191, 36, 0.35)' : 'rgba(216, 180, 254, 0.35)'],
  ] as Array<[number, string, string]>) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }

  // Carved radial compass spokes
  ctx.strokeStyle = isPlayer ? 'rgba(239, 68, 68, 0.22)' : 'rgba(192, 132, 252, 0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 54, y + Math.sin(a) * 54);
    ctx.lineTo(x + Math.cos(a) * 90, y + Math.sin(a) * 90);
    ctx.stroke();
  }
  ctx.restore();
}

export function buildBakedBoardCanvas(
  images: Map<string, HTMLImageElement>
): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = LANE_WORLD_W;
  off.height = LANE_WORLD_H;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  const rand = seededRand(19961221);

  // 1. Dark Textured Earth / Slate Floor
  ctx.fillStyle = '#120e0d';
  ctx.fillRect(0, 0, LANE_WORLD_W, LANE_WORLD_H);

  const slateImg = getReadyImg(images, 'text/slate.jpg');
  if (slateImg) {
    ctx.save();
    ctx.globalAlpha = 0.28;
    const pat = ctx.createPattern(slateImg, 'repeat');
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, LANE_WORLD_W, LANE_WORLD_H);
    }
    ctx.restore();
  }

  const patchesImg = getReadyImg(images, 'text/patches.jpg');
  if (patchesImg) {
    ctx.save();
    ctx.globalAlpha = 0.14;
    const pat = ctx.createPattern(patchesImg, 'repeat');
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, LANE_WORLD_W, LANE_WORLD_H);
    }
    ctx.restore();
  }

  // Soft soil/moss biome blotches across jungle interior
  for (let i = 0; i < 42; i++) {
    const bx = rand() * LANE_WORLD_W;
    const by = rand() * LANE_WORLD_H;
    const br = 55 + rand() * 110;
    const g = ctx.createRadialGradient(bx, by, 5, bx, by, br);
    const isMoss = rand() > 0.45;
    g.addColorStop(0, isMoss ? 'rgba(26, 36, 26, 0.26)' : 'rgba(42, 26, 20, 0.24)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Elevated Jungle Cliff Plateaus (fills empty jungle pockets with real topography)
  // Upper-left jungle pocket
  drawPlateau(
    ctx,
    [
      [182, 225],
      [308, 196],
      [388, 282],
      [330, 398],
      [210, 446],
      [172, 342],
    ],
    '#1b1715',
    '#100c0b',
    '#342923'
  );
  drawPlateau(
    ctx,
    [
      [445, 178],
      [620, 175],
      [675, 228],
      [545, 305],
      [440, 240],
    ],
    '#1a1614',
    '#100c0b',
    '#312722'
  );

  // Lower-right jungle pocket
  drawPlateau(
    ctx,
    [
      [818, 594],
      [992, 545],
      [1018, 422],
      [976, 336],
      [848, 398],
      [784, 502],
    ],
    '#1b1715',
    '#100c0b',
    '#342923'
  );
  drawPlateau(
    ctx,
    [
      [538, 636],
      [720, 636],
      [736, 566],
      [626, 514],
      [512, 588],
    ],
    '#1a1614',
    '#100c0b',
    '#312722'
  );

  // 3. Winding Riverbed & Shorelines
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Muddy outer embankment
  traceSmoothCurve(ctx, RIVER_POINTS);
  ctx.strokeStyle = '#1b1411';
  ctx.lineWidth = 78;
  ctx.stroke();

  // Wet stone bank shelf
  traceSmoothCurve(ctx, RIVER_POINTS);
  ctx.strokeStyle = '#14232d';
  ctx.lineWidth = 64;
  ctx.stroke();

  // Mid river water
  traceSmoothCurve(ctx, RIVER_POINTS);
  ctx.strokeStyle = '#0e1e2a';
  ctx.lineWidth = 52;
  ctx.stroke();

  // Deep cold channel core
  traceSmoothCurve(ctx, RIVER_POINTS);
  ctx.strokeStyle = '#09141d';
  ctx.lineWidth = 30;
  ctx.stroke();

  // Riverbank pebbles
  for (let i = 0; i < RIVER_POINTS.length - 1; i++) {
    const a = RIVER_POINTS[i];
    const b = RIVER_POINTS[i + 1];
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    for (let s = 0; s < 7; s++) {
      const t = rand();
      const side = rand() > 0.5 ? 1 : -1;
      const offset = 30 + rand() * 8;
      const rx = a.x + (b.x - a.x) * t - Math.sin(ang) * side * offset;
      const ry = a.y + (b.y - a.y) * t + Math.cos(ang) * side * offset;
      if (LANE_IDS.some((l) => distToPolyline(rx, ry, LANE_WAYPOINTS[l]) < 46)) continue;
      ctx.fillStyle = rand() > 0.5 ? '#3b332f' : '#26201d';
      ctx.beginPath();
      ctx.ellipse(rx, ry, 3 + rand() * 3.5, 2 + rand() * 2.5, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 4. Three Flagstone MOBA Roads (merged layers, trimmed to plaza rims)
  drawAllCobblestoneRoads(ctx, rand);

  // 5. Corner Base Sanctum Plazas (drawn over lane mouths so roads never overlap bases)
  drawSanctumPlaza(ctx, NEXUS_POS.player.x, NEXUS_POS.player.y, 'player');
  drawSanctumPlaza(ctx, NEXUS_POS.enemy.x, NEXUS_POS.enemy.y, 'enemy');

  // 6. Stone-and-Timber Bridges over the 3 River Crossings
  for (const br of BRIDGES) {
    drawBridge(ctx, br.x, br.y, br.angle, br.length, br.width);
  }

  // 7. Dried Battle Bloodstains near Bridges & Skirmish Points
  const bloodAssets = ['text/blood01.png', 'text/blood02.png', 'text/blood03.png'];
  const stainSpots: Array<[number, number, number]> = [
    [590, 415, 38],
    [332, 114, 34],
    [858, 704, 34],
    [470, 488, 30],
    [735, 330, 30],
    [138, 195, 28],
    [1055, 610, 28],
  ];
  stainSpots.forEach(([sx, sy, sz], i) => {
    const img = getReadyImg(images, bloodAssets[i % bloodAssets.length]);
    if (img) {
      ctx.save();
      ctx.globalAlpha = 0.24;
      ctx.drawImage(img, sx - sz * 0.5, sy - sz * 0.5, sz, sz);
      ctx.restore();
    }
  });

  // 8. Jungle Props (Deadwood trees, fallen logs, ruins, ossuary bones)
  const treeCandidates: Array<[number, number, number]> = [
    // Upper-left pocket
    [225, 278, 1.05],
    [262, 244, 0.92],
    [294, 305, 1.1],
    [248, 355, 1.0],
    [206, 392, 0.9],
    [340, 260, 0.88],
    [495, 212, 1.0],
    [548, 220, 0.92],
    [598, 200, 0.85],
    [476, 250, 0.82],
    // Lower-right pocket
    [912, 424, 1.08],
    [958, 456, 0.96],
    [878, 474, 1.02],
    [934, 520, 0.95],
    [852, 542, 0.9],
    [605, 578, 1.02],
    [662, 588, 0.92],
    [562, 608, 0.86],
    [706, 610, 0.88],
    // Outer rim forests
    [46, 240, 0.95],
    [46, 175, 0.88],
    [46, 56, 1.0],
    [1152, 580, 0.95],
    [1152, 650, 0.9],
    [1152, 760, 1.0],
    [455, 44, 0.9],
    [725, 44, 0.9],
    [465, 774, 0.9],
    [240, 774, 0.88],
  ];

  for (const [tx, ty, sc] of treeCandidates) {
    if (!isClearJungleSpot(tx, ty, 44, 56)) continue;
    drawDeadwoodCluster(ctx, tx, ty, sc, rand);
  }

  // Sprite props: felled logs, bone ossuaries, and stone ruins
  const propSpots: Array<{ x: number; y: number; asset: string; size: number; alpha: number }> = [
    { x: 266, y: 318, asset: 'cardart/vertibrae.webp', size: 28, alpha: 0.72 },
    { x: 312, y: 356, asset: 'cardart/stonewall.webp', size: 30, alpha: 0.72 },
    { x: 528, y: 256, asset: 'cardart/felledtree.webp', size: 32, alpha: 0.75 },
    { x: 896, y: 502, asset: 'cardart/vertibrae.webp', size: 28, alpha: 0.72 },
    { x: 836, y: 446, asset: 'cardart/stonewall.webp', size: 30, alpha: 0.72 },
    { x: 642, y: 552, asset: 'cardart/felledtree.webp', size: 32, alpha: 0.75 },
    { x: 185, y: 495, asset: 'cardart/felledtree.webp', size: 28, alpha: 0.68 },
    { x: 1012, y: 325, asset: 'cardart/felledtree.webp', size: 28, alpha: 0.68 },
  ];

  for (const p of propSpots) {
    if (!isClearJungleSpot(p.x, p.y, 40, 50)) continue;
    const img = getReadyImg(images, p.asset);
    if (!img) continue;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(p.x + 2, p.y + p.size * 0.32, p.size * 0.48, p.size * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = p.alpha;
    ctx.drawImage(img, p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
    ctx.restore();
  }

  // 9. Corner Brazier Pedestals (animated flame drawn live)
  const campImg = getReadyImg(images, 'props/campfire.png');
  for (const br of BRAZIERS) {
    ctx.save();
    ctx.fillStyle = '#241b18';
    ctx.beginPath();
    ctx.arc(br.x, br.y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = br.team === 'player' ? '#7f1d1d' : '#581c87';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (campImg) {
      ctx.drawImage(campImg, br.x - 13, br.y - 14, 26, 26);
    }
    ctx.restore();
  }

  // 10. Subtle Carved Outer Frame & Corner Vignette
  const vig = ctx.createRadialGradient(
    LANE_WORLD_W * 0.5,
    LANE_WORLD_H * 0.5,
    LANE_WORLD_H * 0.38,
    LANE_WORLD_W * 0.5,
    LANE_WORLD_H * 0.5,
    LANE_WORLD_W * 0.66
  );
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(0, 0, 0, 0.54)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, LANE_WORLD_W, LANE_WORLD_H);

  ctx.strokeStyle = 'rgba(92, 60, 46, 0.65)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, LANE_WORLD_W - 4, LANE_WORLD_H - 4);
  ctx.strokeStyle = 'rgba(255, 224, 185, 0.08)';
  ctx.lineWidth = 1;
  ctx.strokeRect(7.5, 7.5, LANE_WORLD_W - 15, LANE_WORLD_H - 15);

  return off;
}

export function drawBoardLiveAtmosphere(
  ctx: CanvasRenderingContext2D,
  st: LaneGameState,
  swapSourceLane: LaneId | null
): void {
  const t = st.elapsed;

  // 1. Animated river shimmer streaks clipped strictly underneath the 3 bridges
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, LANE_WORLD_W, LANE_WORLD_H);
  for (const br of BRIDGES) {
    const cos = Math.cos(br.angle);
    const sin = Math.sin(br.angle);
    const hw = br.length * 0.5 + 3;
    const hh = br.width * 0.5 + 3;
    const corners: Array<[number, number]> = [
      [-hw, -hh],
      [hw, -hh],
      [hw, hh],
      [-hw, hh],
    ];
    corners.forEach(([lx, ly], idx) => {
      const wx = br.x + lx * cos - ly * sin;
      const wy = br.y + lx * sin + ly * cos;
      if (idx === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    });
    ctx.closePath();
  }
  ctx.clip('evenodd');

  ctx.strokeStyle = 'rgba(125, 211, 252, 0.16)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.setLineDash([16, 26]);
  ctx.lineDashOffset = -t * 22;
  traceSmoothCurve(ctx, RIVER_POINTS);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(186, 230, 253, 0.09)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 34]);
  ctx.lineDashOffset = -t * 14 + 18;
  ctx.translate(6, -5);
  traceSmoothCurve(ctx, RIVER_POINTS);
  ctx.stroke();
  ctx.restore();

  // 2. Active Lane Highlights (trimmed outside base plazas)
  const pTeam = st.teams.player;
  for (const lane of LANE_IDS) {
    const isInfra = pTeam.infraLane === lane;
    const isSwap = swapSourceLane === lane;
    if (!isInfra && !isSwap) continue;

    const pts = trimPolyline(LANE_WAYPOINTS[lane], 94, 94);
    const pulse = 0.65 + Math.sin(t * 4.2) * 0.35;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = isSwap
      ? `rgba(250, 204, 21, ${(0.24 * pulse).toFixed(3)})`
      : `rgba(74, 222, 128, ${(0.18 * pulse).toFixed(3)})`;
    ctx.lineWidth = 66;
    ctx.stroke();

    ctx.strokeStyle = isSwap ? 'rgba(253, 224, 71, 0.72)' : 'rgba(74, 222, 128, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 12]);
    ctx.lineDashOffset = -t * 24;
    ctx.stroke();
    ctx.restore();
  }

  // 2b. Bridge Control Territory Glow & Active Siege Surge Lane Rails
  const laneOrder: LaneId[] = ['top', 'mid', 'bot'];
  laneOrder.forEach((lane, idx) => {
    const ctrl = st.laneControl[lane];
    const br = BRIDGES[idx];
    if (ctrl !== 'neutral' && br) {
      ctx.save();
      ctx.translate(br.x, br.y);
      ctx.rotate(br.angle);
      const pulse = 0.55 + Math.sin(t * 3.8 + idx) * 0.25;
      ctx.strokeStyle =
        ctrl === 'player'
          ? `rgba(248, 113, 113, ${pulse.toFixed(2)})`
          : `rgba(192, 132, 252, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.strokeRect(-br.length * 0.5 + 2, -br.width * 0.5 + 2, br.length - 4, br.width - 4);
      ctx.restore();
    }

    const pSurge = st.teams.player.surgeTimer[lane] > 0;
    const eSurge = st.teams.enemy.surgeTimer[lane] > 0;
    if (pSurge || eSurge) {
      const pts = trimPolyline(LANE_WAYPOINTS[lane], 94, 94);
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.strokeStyle = pSurge ? 'rgba(251, 191, 36, 0.55)' : 'rgba(216, 180, 254, 0.45)';
      ctx.lineWidth = 4;
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = -t * 48;
      ctx.stroke();
      ctx.restore();
    }
  });

  // 3. Flickering Brazier Firelight & Embers around both Nexuses
  for (let i = 0; i < BRAZIERS.length; i++) {
    const br = BRAZIERS[i];
    const flicker = 0.82 + Math.sin(t * 7.5 + i * 2.1) * 0.12 + Math.cos(t * 13 + i) * 0.06;
    const rad = 52 * flicker;
    const g = ctx.createRadialGradient(br.x, br.y, 4, br.x, br.y, rad);
    if (br.team === 'player') {
      g.addColorStop(0, 'rgba(251, 146, 60, 0.42)');
      g.addColorStop(0.5, 'rgba(220, 38, 38, 0.16)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    } else {
      g.addColorStop(0, 'rgba(216, 180, 254, 0.38)');
      g.addColorStop(0.5, 'rgba(147, 51, 234, 0.16)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(br.x, br.y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawLaneCrest(
  ctx: CanvasRenderingContext2D,
  st: LaneGameState,
  lane: LaneId,
  swapSourceLane: LaneId | null,
  intelFlashing: boolean
): void {
  const pos = LANE_CREST_POS[lane];
  const pTeam = st.teams.player;
  const eTeam = st.teams.enemy;
  const pCard = pTeam.generals[pTeam.lanes[lane]];
  const eCard = eTeam.generals[pTeam.perceivedEnemyLanes[lane]];
  const pCat = pCard.category as CombatCategory;
  const eCat = (eCard?.category || 'defense') as CombatCategory;
  const rel = getRpsRelation(pCat, eCat);

  const relText =
    st.phase === 'PLANNING' && st.round === 1
      ? 'PLANNING'
      : rel === 'advantage'
        ? 'ADV +38%'
        : rel === 'disadvantage'
          ? 'WEAK -28%'
          : 'EVEN';
  const relColor =
    st.phase === 'PLANNING' && st.round === 1
      ? '#a8a29e'
      : rel === 'advantage'
        ? '#4ade80'
        : rel === 'disadvantage'
          ? '#f87171'
          : '#fde047';

  const w = 148;
  const h = 44;
  const x = pos.x - w * 0.5;
  const y = pos.y - h * 0.5;
  const cut = 7;

  ctx.save();
  // Engraved beveled iron plate
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w - cut, y);
  ctx.lineTo(x + w, y + cut);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x + cut, y + h);
  ctx.lineTo(x, y + h - cut);
  ctx.lineTo(x, y + cut);
  ctx.closePath();

  ctx.fillStyle = 'rgba(13, 9, 9, 0.9)';
  ctx.fill();
  ctx.lineWidth = intelFlashing || swapSourceLane === lane ? 2 : 1.25;
  ctx.strokeStyle = intelFlashing
    ? '#f59e0b'
    : swapSourceLane === lane
      ? '#fde047'
      : pTeam.infraLane === lane
        ? '#4ade80'
        : '#6b4738';
  ctx.stroke();

  // Inner hairline trim
  ctx.strokeStyle = 'rgba(255, 224, 185, 0.08)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 4.5, y + 4.5, w - 9, h - 9);

  // Category color pips left & right
  ctx.fillStyle = CATEGORY_META[pCat].color;
  ctx.fillRect(x + 7, y + 10, 4, h - 20);
  ctx.fillStyle = CATEGORY_META[eCat].color;
  ctx.fillRect(x + w - 11, y + 10, 4, h - 20);

  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5f5f4';
  ctx.fillText(
    `${LANE_LABELS[lane]} \u00b7 ${CATEGORY_META[pCat].label} vs ${CATEGORY_META[eCat].label}`,
    pos.x,
    pos.y - 4
  );
  ctx.fillStyle = intelFlashing ? '#fbbf24' : relColor;
  ctx.font = 'bold 10px monospace';
  ctx.fillText(
    intelFlashing ? 'INTEL UPDATED!' : `${relText}${pTeam.infraLane === lane ? ' \u00b7 INFRA' : ''}`,
    pos.x,
    pos.y + 12
  );
  ctx.textAlign = 'left';
  ctx.restore();
}
