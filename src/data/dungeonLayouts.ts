import { createSeededRng } from '../utils/seededRng';
import type { ActBossType } from './mapGenerator';

export type DungeonMode = 'POST_BOSS' | 'NODE_MAZE' | 'SANDBOX';

export interface DungeonInscription {
  x: number;
  y: number;
  text: string;
}

export interface DungeonEntitySlot {
  x: number;
  y: number;
}

export interface DungeonLayout {
  id: string;
  title: string;
  subtitle: string;
  mode: DungeonMode;
  grid: number[][];
  start: { x: number; y: number; dir: number }; // 0=N, 1=E, 2=S, 3=W
  exit: { x: number; y: number; label: string };
  inscriptions: DungeonInscription[];
  entitySlots: DungeonEntitySlot[];
}

// Default 10x10 Dev Menu sandbox layout
export const SANDBOX_DUNGEON: DungeonLayout = {
  id: 'sandbox',
  title: '1-Bit Corridor Prototype',
  subtitle: 'Dev Sandbox Labyrinth',
  mode: 'SANDBOX',
  grid: [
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
  ],
  start: { x: 1, y: 5, dir: 0 },
  exit: { x: 8, y: 8, label: 'EXIT THRESHOLD' },
  inscriptions: [],
  entitySlots: [
    { x: 1, y: 2 },
    { x: 3, y: 3 },
    { x: 8, y: 1 },
    { x: 8, y: 5 },
    { x: 3, y: 7 },
    { x: 6, y: 8 },
    { x: 1, y: 8 },
  ],
};

// Static Post-Boss Decompression Thresholds (MGS3-style quiet passages glued to each boss)
const POST_BOSS_LAYOUTS: Record<'Zealot' | 'The Begotten' | 'The Weaver', DungeonLayout> = {
  Zealot: {
    id: 'post-boss-zealot',
    title: "The Flagellant's Cloister",
    subtitle: 'Aftermath of The Zealot',
    mode: 'POST_BOSS',
    // Long solemn central nave with two symmetrical side chapels
    grid: [
      [1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 0, 1, 1, 1],
      [1, 1, 1, 0, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 1],
      [1, 0, 1, 0, 1, 0, 1],
      [1, 1, 1, 0, 1, 1, 1],
      [1, 1, 1, 0, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 0, 1, 1, 1],
      [1, 1, 1, 0, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1],
    ],
    start: { x: 3, y: 9, dir: 0 },
    exit: { x: 3, y: 1, label: 'ASCEND TO NEXT ACT' },
    inscriptions: [
      { x: 3, y: 8, text: 'THE STEEPLE BELL HAS FALLEN SILENT BEHIND YOU.' },
      { x: 1, y: 7, text: 'SCRATCHED INTO THE PEW: "HE COUNTED EVERY DROP."' },
      { x: 5, y: 7, text: 'COLD ASHES OF BLACK WOOL LINE THE ALCOVE.' },
      { x: 1, y: 4, text: 'A CONFESSIONAL GRATE — EMPTY, SAVE FOR DRIED WAX.' },
      { x: 5, y: 4, text: 'THE STAIRS AHEAD SMELL OF RAIN AND WET SLATE.' },
    ],
    entitySlots: [],
  },
  'The Begotten': {
    id: 'post-boss-begotten',
    title: 'The Ossuary Cistern',
    subtitle: 'Aftermath of The Begotten',
    mode: 'POST_BOSS',
    // Winding damp slate halls looping around a central monolith
    grid: [
      [1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 1, 1, 1, 1, 1, 0, 1],
      [1, 0, 1, 0, 0, 0, 1, 0, 1],
      [1, 0, 0, 0, 1, 0, 0, 0, 1],
      [1, 1, 1, 0, 1, 0, 1, 1, 1],
      [1, 1, 1, 0, 0, 0, 1, 1, 1],
      [1, 1, 1, 1, 0, 1, 1, 1, 1],
      [1, 1, 1, 1, 0, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1],
    ],
    start: { x: 4, y: 8, dir: 0 },
    exit: { x: 4, y: 1, label: 'ASCEND TO NEXT ACT' },
    inscriptions: [
      { x: 4, y: 7, text: 'INK AND BRINE DRIP STEADILY FROM THE VAULTED CEILING.' },
      { x: 1, y: 4, text: 'DISCARDED WOODBLOCKS FLOAT IN THE SHALLOW DRAIN.' },
      { x: 7, y: 4, text: 'FINGERPRINTS PRESSED DEEP INTO UNFIRED CLAY.' },
      { x: 4, y: 3, text: 'A CHILDISH HYMN ECHOES ONCE, THEN DIES.' },
    ],
    entitySlots: [],
  },
  'The Weaver': {
    id: 'post-boss-weaver',
    title: 'The Tapestry Gallery',
    subtitle: 'Aftermath of The Weaver',
    mode: 'POST_BOSS',
    // Tight symmetrical woven-stone halls converging on the final threshold
    grid: [
      [1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 0, 1, 1, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 1, 0, 1, 0, 1, 1],
      [1, 0, 0, 1, 0, 1, 0, 0, 1],
      [1, 0, 1, 1, 0, 1, 1, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 0, 1, 1, 1, 1],
      [1, 1, 1, 1, 0, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1],
    ],
    start: { x: 4, y: 8, dir: 0 },
    exit: { x: 4, y: 1, label: 'ASCEND TO NEXT ACT' },
    inscriptions: [
      { x: 4, y: 7, text: 'SEVERED SINEW THREADS HANG LIMP FROM THE RAFTERS.' },
      { x: 1, y: 5, text: 'A MOTH-EATEN EFFIGY WATCHES FROM THE WALL NICHE.' },
      { x: 7, y: 5, text: 'THE LOOM SHUTTLES REST IN DUST.' },
      { x: 4, y: 3, text: 'BEYOND THE ARCH, THE SCALES WAIT IN STILLNESS.' },
    ],
    entitySlots: [],
  },
};

export function getPostBossDungeon(bossType: ActBossType): DungeonLayout {
  if (bossType === 'Zealot' || bossType === 'The Begotten' || bossType === 'The Weaver') {
    return POST_BOSS_LAYOUTS[bossType];
  }
  return POST_BOSS_LAYOUTS['The Weaver'];
}

const MAZE_INSCRIPTION_POOL = [
  'CHISELED INTO DAMP SLATE: "NEVER TRUST AN EVEN SCALE."',
  'OLD TALLOW DRIPS MARK WHERE ANOTHER TRAVELER TURNED BACK.',
  'THE AIR GROWS COLD; DISTANT CHAINS SETTLE IN THE DARK.',
  'SHALLOW CLAW MARKS SCORE THE LOWER MASONRY.',
  'A FAINT SCENT OF CEDAR SMOKE DRIFTS FROM ABOVE.',
  'SOMEONE CARVED A CREST HERE, THEN SCRATCHED IT OUT.',
];

const MAZE_TITLES = [
  'The Sunken Undercroft',
  'The Barrow Vaults',
  'The Salt Catacombs',
  'The Weeping Warrens',
];

export function generateProceduralDungeon(seedKey: string, act = 1): DungeonLayout {
  const rng = createSeededRng(`dungeon:${seedKey}`);
  const W = 11;
  const H = 11;
  const grid: number[][] = Array.from({ length: H }, () => Array(W).fill(1));

  // Recursive backtracker on odd coordinates
  const startX = 1;
  const startY = H - 2; // (1, 9)
  const stack: Array<{ x: number; y: number }> = [{ x: startX, y: startY }];
  grid[startY][startX] = 0;

  const dirs = [
    { dx: 0, dy: -2 },
    { dx: 2, dy: 0 },
    { dx: 0, dy: 2 },
    { dx: -2, dy: 0 },
  ];

  while (stack.length > 0) {
    const curr = stack[stack.length - 1];
    const neighbors = dirs
      .map((d) => ({ nx: curr.x + d.dx, ny: curr.y + d.dy, mx: curr.x + d.dx / 2, my: curr.y + d.dy / 2 }))
      .filter((n) => n.nx > 0 && n.nx < W - 1 && n.ny > 0 && n.ny < H - 1 && grid[n.ny][n.nx] === 1);

    if (neighbors.length === 0) {
      stack.pop();
    } else {
      const pick = neighbors[Math.floor(rng() * neighbors.length)];
      grid[pick.my][pick.mx] = 0;
      grid[pick.ny][pick.nx] = 0;
      stack.push({ x: pick.nx, y: pick.ny });
    }
  }

  // Open 3 interior walls to create light braiding / alternate routes
  let cuts = 0;
  for (let attempts = 0; attempts < 40 && cuts < 3; attempts++) {
    const rx = 2 + Math.floor(rng() * (W - 4));
    const ry = 2 + Math.floor(rng() * (H - 4));
    if (grid[ry][rx] !== 1) continue;
    const horizOpen = grid[ry][rx - 1] === 0 && grid[ry][rx + 1] === 0 && grid[ry - 1][rx] === 1 && grid[ry + 1][rx] === 1;
    const vertOpen = grid[ry - 1][rx] === 0 && grid[ry + 1][rx] === 0 && grid[ry][rx - 1] === 1 && grid[ry][rx + 1] === 1;
    if (horizOpen || vertOpen) {
      grid[ry][rx] = 0;
      cuts++;
    }
  }

  // BFS from start to place exit at the farthest reachable floor cell
  const dist = new Map<string, number>();
  const queue: Array<{ x: number; y: number }> = [{ x: startX, y: startY }];
  dist.set(`${startX},${startY}`, 0);
  let farthest = { x: startX, y: startY, d: 0 };
  const floorCells: Array<{ x: number; y: number; d: number }> = [];

  while (queue.length > 0) {
    const c = queue.shift()!;
    const cd = dist.get(`${c.x},${c.y}`) || 0;
    if (cd > farthest.d) farthest = { x: c.x, y: c.y, d: cd };
    if (cd >= 3) floorCells.push({ x: c.x, y: c.y, d: cd });

    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const nx = c.x + dx;
      const ny = c.y + dy;
      const key = `${nx},${ny}`;
      if (nx > 0 && nx < W - 1 && ny > 0 && ny < H - 1 && grid[ny][nx] === 0 && !dist.has(key)) {
        dist.set(key, cd + 1);
        queue.push({ x: nx, y: ny });
      }
    }
  }

  // Pick initial facing direction toward an open adjacent cell
  let startDir = 0;
  if (grid[startY - 1][startX] === 0) startDir = 0;
  else if (grid[startY][startX + 1] === 0) startDir = 1;
  else if (grid[startY + 1][startX] === 0) startDir = 2;
  else if (grid[startY][startX - 1] === 0) startDir = 3;

  // Shuffle candidate interior cells (excluding start & exit) for apparitions and inscriptions
  const candidates = floorCells.filter((c) => !(c.x === farthest.x && c.y === farthest.y));
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const entitySlots: DungeonEntitySlot[] = candidates.slice(0, 4).map((c) => ({ x: c.x, y: c.y }));
  const inscriptionCells = candidates.slice(4, 7);
  const shuffledTexts = [...MAZE_INSCRIPTION_POOL].sort(() => rng() - 0.5);
  const inscriptions: DungeonInscription[] = inscriptionCells.map((c, idx) => ({
    x: c.x,
    y: c.y,
    text: shuffledTexts[idx % shuffledTexts.length],
  }));

  const title = MAZE_TITLES[Math.floor(rng() * MAZE_TITLES.length)];

  return {
    id: `maze-${seedKey}`,
    title,
    subtitle: `Act ${act} · Subterranean Labyrinth`,
    mode: 'NODE_MAZE',
    grid,
    start: { x: startX, y: startY, dir: startDir },
    exit: { x: farthest.x, y: farthest.y, label: 'ASCEND TO SURFACE' },
    inscriptions,
    entitySlots,
  };
}
