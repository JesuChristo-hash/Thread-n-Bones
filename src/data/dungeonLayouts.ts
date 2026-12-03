import { createSeededRng } from '../utils/seededRng';
import type { ActBossType } from './mapGenerator';

export type DungeonMode = 'POST_BOSS' | 'NODE_MAZE' | 'SANDBOX';
export type DungeonBiome = 'CRYPT' | 'FOREST' | 'CEMETERY' | 'FLESH' | 'SANCTUM';

export interface DungeonInscription {
  x: number;
  y: number;
  text: string;
}

export interface DungeonEntitySlot {
  x: number;
  y: number;
  featured?: boolean;
}

export interface DungeonShrine {
  id: string;
  x: number;
  y: number;
  kind: 'BONE_ALTAR' | 'WAYFINDER_BRAZIER';
}

export interface DungeonSceneryProp {
  x: number;
  y: number;
  kind: 'HEADSTONE' | 'DEAD_TREE' | 'SARCOPHAGUS' | 'PILLAR' | 'BONE_SPIRE';
}

export interface DungeonLayout {
  id: string;
  title: string;
  subtitle: string;
  mode: DungeonMode;
  biome: DungeonBiome;
  bossKey?: ActBossType;
  act?: number;
  grid: number[][];
  start: { x: number; y: number; dir: number }; // 0=N, 1=E, 2=S, 3=W
  exit: { x: number; y: number; label: string };
  inscriptions: DungeonInscription[];
  entitySlots: DungeonEntitySlot[];
  shrines: DungeonShrine[];
  scenery: DungeonSceneryProp[];
}

export function getBiomeForAct(act: number): DungeonBiome {
  if (act === 2) return 'FOREST';
  if (act === 3) return 'CEMETERY';
  if (act >= 4) return 'FLESH';
  return 'CRYPT';
}

// Default 12x12 Dev Menu sandbox layout
export const SANDBOX_DUNGEON: DungeonLayout = {
  id: 'sandbox',
  title: '1-Bit Corridor Prototype',
  subtitle: 'Dev Sandbox Labyrinth',
  mode: 'SANDBOX',
  biome: 'CRYPT',
  act: 1,
  grid: [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
    [1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1],
    [1, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1],
    [1, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 1],
    [1, 1, 1, 0, 1, 0, 0, 0, 0, 1, 0, 1],
    [1, 0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 1],
    [1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 0, 1, 0, 1, 1, 1, 1, 0, 1],
    [1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 0, 1, 1, 0, 1, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  ],
  start: { x: 1, y: 10, dir: 0 },
  exit: { x: 10, y: 1, label: 'EXIT THRESHOLD' },
  inscriptions: [
    { x: 3, y: 9, text: 'APPROACH APPARITIONS TO TRADE VESSELS, OR COMMUNE AT SHRINES.' },
  ],
  entitySlots: [
    { x: 1, y: 6 },
    { x: 5, y: 3 },
    { x: 8, y: 7 },
    { x: 9, y: 2, featured: true },
  ],
  shrines: [
    { id: 'sb-brazier', x: 2, y: 9, kind: 'WAYFINDER_BRAZIER' },
    { id: 'sb-altar', x: 6, y: 5, kind: 'BONE_ALTAR' },
  ],
  scenery: [
    { x: 9, y: 1, kind: 'SARCOPHAGUS' },
  ],
};

// Post-Boss Decompression Sanctums (Shared temple architecture tinted by boss signature color)
const POST_BOSS_LAYOUTS: Record<'Zealot' | 'The Begotten' | 'The Weaver', DungeonLayout> = {
  'The Weaver': {
    id: 'post-boss-weaver',
    title: 'The Tapestry Promenade',
    subtitle: 'Sanctum Aftermath · The Weaver',
    mode: 'POST_BOSS',
    biome: 'SANCTUM',
    bossKey: 'The Weaver',
    grid: [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1],
      [1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1],
      [1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1],
      [1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1],
      [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    ],
    start: { x: 5, y: 12, dir: 0 },
    exit: { x: 5, y: 1, label: 'ASCEND TO NEXT ACT' },
    inscriptions: [
      { x: 5, y: 10, text: 'SEVERED SINEW THREADS HANG LIMP FROM THE CEDAR RAFTERS.' },
      { x: 1, y: 7, text: 'A MOTH-EATEN EFFIGY RESTS BESIDE AN UNSPUN SPOOL.' },
      { x: 9, y: 7, text: 'THE LOOM SHUTTLES LIE STILL IN GOLDEN DUST.' },
      { x: 5, y: 4, text: 'BEYOND THE ARCH, THE SCALES WAIT IN STILLNESS.' },
    ],
    entitySlots: [],
    shrines: [
      { id: 'weaver-altar', x: 3, y: 2, kind: 'BONE_ALTAR' },
    ],
    scenery: [
      { x: 3, y: 10, kind: 'PILLAR' },
      { x: 7, y: 10, kind: 'PILLAR' },
      { x: 7, y: 2, kind: 'PILLAR' },
      { x: 2, y: 7, kind: 'SARCOPHAGUS' },
      { x: 8, y: 7, kind: 'SARCOPHAGUS' },
    ],
  },
  Zealot: {
    id: 'post-boss-zealot',
    title: "The Flagellant's Grand Nave",
    subtitle: 'Sanctum Aftermath · The Zealot',
    mode: 'POST_BOSS',
    biome: 'SANCTUM',
    bossKey: 'Zealot',
    grid: [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 1, 0, 0, 0, 1, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 1, 0, 0, 0, 1, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    ],
    start: { x: 5, y: 15, dir: 0 },
    exit: { x: 5, y: 1, label: 'ASCEND TO NEXT ACT' },
    inscriptions: [
      { x: 5, y: 13, text: 'THE STEEPLE BELL HAS FALLEN SILENT BEHIND YOU.' },
      { x: 2, y: 12, text: 'SCRATCHED INTO THE PEW: "HE COUNTED EVERY DROP."' },
      { x: 8, y: 12, text: 'COLD ASHES OF BLACK WOOL LINE THE ALCOVE.' },
      { x: 1, y: 8, text: 'A CONFESSIONAL GRATE — EMPTY, SAVE FOR DRIED CRIMSON WAX.' },
      { x: 5, y: 4, text: 'THE STAIRS AHEAD SMELL OF RAIN AND WET SLATE.' },
    ],
    entitySlots: [],
    shrines: [
      { id: 'zealot-altar', x: 4, y: 2, kind: 'BONE_ALTAR' },
    ],
    scenery: [
      { x: 4, y: 13, kind: 'PILLAR' },
      { x: 6, y: 13, kind: 'PILLAR' },
      { x: 4, y: 6, kind: 'PILLAR' },
      { x: 6, y: 6, kind: 'PILLAR' },
      { x: 6, y: 2, kind: 'PILLAR' },
      { x: 2, y: 8, kind: 'SARCOPHAGUS' },
      { x: 8, y: 8, kind: 'SARCOPHAGUS' },
    ],
  },
  'The Begotten': {
    id: 'post-boss-begotten',
    title: 'The Sunken Cloister Basin',
    subtitle: 'Sanctum Aftermath · The Begotten',
    mode: 'POST_BOSS',
    biome: 'SANCTUM',
    bossKey: 'The Begotten',
    grid: [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1],
      [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
      [1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
      [1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    ],
    start: { x: 6, y: 13, dir: 0 },
    exit: { x: 6, y: 1, label: 'ASCEND TO NEXT ACT' },
    inscriptions: [
      { x: 6, y: 11, text: 'INK AND BRINE DRIP STEADILY FROM THE VAULTED CEILING.' },
      { x: 2, y: 6, text: 'DISCARDED WOODBLOCKS FLOAT IN THE SHALLOW BASIN.' },
      { x: 10, y: 6, text: 'FINGERPRINTS PRESSED DEEP INTO UNFIRED VERDIGRIS CLAY.' },
      { x: 6, y: 3, text: 'A CHILDISH HYMN ECHOES ONCE ACROSS THE WATER, THEN DIES.' },
    ],
    entitySlots: [],
    shrines: [
      { id: 'begotten-altar', x: 5, y: 2, kind: 'BONE_ALTAR' },
    ],
    scenery: [
      { x: 5, y: 11, kind: 'PILLAR' },
      { x: 7, y: 11, kind: 'PILLAR' },
      { x: 7, y: 2, kind: 'PILLAR' },
      { x: 5, y: 6, kind: 'SARCOPHAGUS' },
      { x: 7, y: 6, kind: 'SARCOPHAGUS' },
    ],
  },
};

export function getPostBossDungeon(bossType: ActBossType): DungeonLayout {
  if (bossType === 'Zealot' || bossType === 'The Begotten' || bossType === 'The Weaver') {
    return POST_BOSS_LAYOUTS[bossType];
  }
  return POST_BOSS_LAYOUTS['The Weaver'];
}

const BIOME_INSCRIPTION_POOL: Record<DungeonBiome, string[]> = {
  CRYPT: [
    'CHISELED INTO DAMP SLATE: "NEVER TRUST AN EVEN SCALE."',
    'OLD TALLOW DRIPS MARK WHERE ANOTHER TRAVELER TURNED BACK.',
    'THE AIR GROWS COLD; DISTANT CHAINS SETTLE IN THE DARK.',
    'SHALLOW CLAW MARKS SCORE THE LOWER MASONRY.',
  ],
  FOREST: [
    'CARVED INTO ANCIENT BARK: "THE ROOTS DRINK WHAT FALLS."',
    'PALE SPORES DRIFT FROM HOLLOW KNOTS IN THE TIMBER.',
    'A RING OF WHITE STONES MARKS AN OLD WOODLAND BARGAIN.',
    'TORN FEATHERS AND SNAPPED SNARES HANG FROM LOW BRANCHES.',
  ],
  CEMETERY: [
    'WEATHERED EPITAPH: "HERE LIES ONE WHO DREW ONE CARD TOO MANY."',
    'COLD NIGHT MIST POOLING AROUND SUNKEN FLAGSTONES.',
    'IRON FENCING BENT OUTWARD FROM THE INSIDE.',
    'FRESHLY TURNED EARTH BESIDE AN UNMARKED HEADSTONE.',
  ],
  FLESH: [
    'ETCHED INTO CALCIFIED RIBBING: "IT REMEMBERS EVERY SACRIFICE."',
    'THE FLOOR PULSES WARMLY BENEATH YOUR BOOTS.',
    'SINEW TENDONS STRETCH TAUT ACROSS THE ARCHED CEILING.',
    'UNBLINKING EYES FOLLOW YOUR LANTERN FROM THE WALLS.',
  ],
  SANCTUM: [
    'THE SANCTUM STANDS STILL IN THE AFTERMATH.',
  ],
};

const BIOME_TITLES: Record<DungeonBiome, string[]> = {
  CRYPT: ['The Burial Catacombs', 'The Ash-Slate Undercroft'],
  FOREST: ['The Blackwood Thicket', 'The Drowned Root Warrens'],
  CEMETERY: ['The Low-Walled Necropolis', 'The Fog-Bound Potter’s Field'],
  FLESH: ['The Visceral Charnel', 'The Pulsing Ossuary'],
  SANCTUM: ['The Quiet Threshold'],
};

export function generateProceduralDungeon(seedKey: string, act = 1): DungeonLayout {
  const rng = createSeededRng(`dungeon:${seedKey}`);
  const biome = getBiomeForAct(act);
  const W = 15;
  const H = 15;
  const grid: number[][] = Array.from({ length: H }, () => Array(W).fill(1));

  // Recursive backtracker on odd coordinates
  const startX = 1;
  const startY = H - 2; // (1, 13)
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

  // Open 11 interior walls so exploration stays breezy and interconnected
  let cuts = 0;
  for (let attempts = 0; attempts < 95 && cuts < 11; attempts++) {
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

  // Carve 2 small 2x2 chamber clearings for wider sightlines
  for (let c = 0; c < 2; c++) {
    const cx = 3 + Math.floor(rng() * (W - 7));
    const cy = 3 + Math.floor(rng() * (H - 7));
    grid[cy][cx] = 0;
    grid[cy][cx + 1] = 0;
    grid[cy + 1][cx] = 0;
    grid[cy + 1][cx + 1] = 0;
  }

  // BFS from start to place exit at the farthest reachable floor cell AND record parent pointers
  const dist = new Map<string, number>();
  const parent = new Map<string, string>();
  const queue: Array<{ x: number; y: number }> = [{ x: startX, y: startY }];
  dist.set(`${startX},${startY}`, 0);
  let farthest = { x: startX, y: startY, d: 0 };
  const floorCells: Array<{ x: number; y: number; d: number }> = [];

  while (queue.length > 0) {
    const c = queue.shift()!;
    const cKey = `${c.x},${c.y}`;
    const cd = dist.get(cKey) || 0;
    if (cd > farthest.d) farthest = { x: c.x, y: c.y, d: cd };
    if (cd >= 3) floorCells.push({ x: c.x, y: c.y, d: cd });
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const nx = c.x + dx;
      const ny = c.y + dy;
      const key = `${nx},${ny}`;
      if (ny > 0 && ny < H - 1 && nx > 0 && nx < W - 1 && grid[ny][nx] === 0 && !dist.has(key)) {
        dist.set(key, cd + 1);
        parent.set(key, cKey);
        queue.push({ x: nx, y: ny });
      }
    }
  }

  // Carve a widened 2x2 Exit Antechamber so the featured Exit Guardian can be sidestepped
  const antechamberCells: Array<{ x: number; y: number }> = [];
  const offX = farthest.x > 1 ? -1 : 1;
  const offY = farthest.y > 1 ? -1 : 1;
  for (const [ax, ay] of [
    [farthest.x + offX, farthest.y],
    [farthest.x, farthest.y + offY],
    [farthest.x + offX, farthest.y + offY],
  ]) {
    if (ax > 0 && ax < W - 1 && ay > 0 && ay < H - 1) {
      grid[ay][ax] = 0;
      antechamberCells.push({ x: ax, y: ay });
    }
  }

  // Reconstruct the critical path from start to exit so apparitions & shrines NEVER choke a 1-wide corridor
  const criticalPath = new Set<string>();
  let trace: string | undefined = `${farthest.x},${farthest.y}`;
  while (trace) {
    criticalPath.add(trace);
    trace = parent.get(trace);
  }
  criticalPath.add(`${startX},${startY}`);

  let startDir = 0;
  if (grid[startY - 1][startX] === 0) startDir = 0;
  else if (grid[startY][startX + 1] === 0) startDir = 1;
  else if (grid[startY + 1][startX] === 0) startDir = 2;
  else if (grid[startY][startX - 1] === 0) startDir = 3;

  const featuredSlotCell =
    antechamberCells.find((c) => !criticalPath.has(`${c.x},${c.y}`)) ||
    antechamberCells[0];

  const openDegree = (x: number, y: number) => {
    let deg = 0;
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      if (grid[y + dy]?.[x + dx] === 0) deg++;
    }
    return deg;
  };

  const occupied = new Set<string>([
    `${startX},${startY}`,
    `${farthest.x},${farthest.y}`,
  ]);
  if (featuredSlotCell) occupied.add(`${featuredSlotCell.x},${featuredSlotCell.y}`);

  const offPathCandidates = floorCells.filter((c) => {
    const k = `${c.x},${c.y}`;
    return !criticalPath.has(k) && !occupied.has(k);
  });

  for (let i = offPathCandidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [offPathCandidates[i], offPathCandidates[j]] = [offPathCandidates[j], offPathCandidates[i]];
  }
  offPathCandidates.sort((a, b) => openDegree(a.x, a.y) - openDegree(b.x, b.y));

  // 1. Place 3 optional side-alcove apparitions + 1 featured exit guardian
  const entitySlots: DungeonEntitySlot[] = offPathCandidates
    .slice(0, 3)
    .map((c) => {
      occupied.add(`${c.x},${c.y}`);
      return { x: c.x, y: c.y, featured: false };
    });

  if (featuredSlotCell) {
    entitySlots.push({ x: featuredSlotCell.x, y: featuredSlotCell.y, featured: true });
  }

  // 2. Place 2 Purposeful Interactive Shrines (1 Wayfinder Brazier + 1 Bone Altar) off the critical path
  const shrinePool = offPathCandidates.filter((c) => !occupied.has(`${c.x},${c.y}`));
  const shrines: DungeonShrine[] = [];
  if (shrinePool[0]) {
    occupied.add(`${shrinePool[0].x},${shrinePool[0].y}`);
    shrines.push({ id: `shrine-brazier-${seedKey}`, x: shrinePool[0].x, y: shrinePool[0].y, kind: 'WAYFINDER_BRAZIER' });
  }
  if (shrinePool[1]) {
    occupied.add(`${shrinePool[1].x},${shrinePool[1].y}`);
    shrines.push({ id: `shrine-altar-${seedKey}`, x: shrinePool[1].x, y: shrinePool[1].y, kind: 'BONE_ALTAR' });
  }

  // 3. Place Biome Scenery Props (Headstones/Dead Trees in Cemetery, Sarcophagi in Crypt, Bone Spires in Flesh)
  const sceneryPool = offPathCandidates.filter((c) => !occupied.has(`${c.x},${c.y}`));
  const sceneryKindMap: Record<DungeonBiome, DungeonSceneryProp['kind'][]> = {
    CRYPT: ['SARCOPHAGUS', 'PILLAR'],
    FOREST: ['DEAD_TREE'],
    CEMETERY: ['HEADSTONE', 'DEAD_TREE'],
    FLESH: ['BONE_SPIRE'],
    SANCTUM: ['PILLAR'],
  };
  const biomeKinds = sceneryKindMap[biome];
  const scenery: DungeonSceneryProp[] = sceneryPool.slice(0, 5).map((c, idx) => {
    occupied.add(`${c.x},${c.y}`);
    return {
      x: c.x,
      y: c.y,
      kind: biomeKinds[idx % biomeKinds.length],
    };
  });

  // 4. Place Lore Inscription Markers (walk-over / nearby plaques)
  const inscriptionPoolCells = floorCells.filter((c) => !occupied.has(`${c.x},${c.y}`));
  for (let i = inscriptionPoolCells.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [inscriptionPoolCells[i], inscriptionPoolCells[j]] = [inscriptionPoolCells[j], inscriptionPoolCells[i]];
  }
  const shuffledTexts = [...BIOME_INSCRIPTION_POOL[biome]].sort(() => rng() - 0.5);
  const inscriptions: DungeonInscription[] = inscriptionPoolCells.slice(0, 3).map((c, idx) => ({
    x: c.x,
    y: c.y,
    text: shuffledTexts[idx % shuffledTexts.length],
  }));

  const pool = BIOME_TITLES[biome];
  const title = pool[Math.floor(rng() * pool.length)];

  return {
    id: `maze-${seedKey}`,
    title,
    subtitle: `Act ${act} · ${biome} Threshold`,
    mode: 'NODE_MAZE',
    biome,
    act,
    grid,
    start: { x: startX, y: startY, dir: startDir },
    exit: { x: farthest.x, y: farthest.y, label: 'ASCEND TO SURFACE' },
    inscriptions,
    entitySlots,
    shrines,
    scenery,
  };
}
