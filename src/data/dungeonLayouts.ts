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
  kind:
    | 'HEADSTONE'
    | 'DEAD_TREE'
    | 'SARCOPHAGUS'
    | 'PILLAR'
    | 'BONE_SPIRE'
    | 'MEGA_CHAIN'
    | 'CONDUIT_STACK'
    | 'SIGNAL_PYLON'
    | 'CARD_MONUMENT'
    | 'OBS_BOOTH';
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
  wrapAround?: boolean;
  megastructure?: boolean;
  megaDepth?: number;
  shiftZones?: Array<{ x: number; y: number; w: number; h: number; active: boolean }>;
}

export function getBiomeForAct(act: number): DungeonBiome {
  if (act === 2) return 'FOREST';
  if (act === 3) return 'CEMETERY';
  if (act >= 4) return 'FLESH';
  return 'CRYPT';
}

// Default 16x16 Multi-Room Subterranean Reliquary (Sandbox)
// Features a 3x3 entry vestibule, a 6x5 pillared grand hall, 2-wide stone galleries,
// western brazier chapel, eastern sarcophagus gallery, a 1-wide hidden bypass, and a 3x3 Exit Sanctum.
export const MEGASTRUCTURE_SECTOR_COUNT = 3;

export function getMegastructureSector(depth = 0): DungeonLayout {
  const S = 32;
  const clamped = Math.max(0, Math.min(MEGASTRUCTURE_SECTOR_COUNT - 1, depth | 0));
  const grid: number[][] = Array.from({ length: S }, () => Array(S).fill(0));
  const stampBlock = (x0: number, y0: number, w: number, h: number) => {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        grid[((y % S) + S) % S][((x % S) + S) % S] = 1;
      }
    }
  };

  if (clamped === 0) {
    // SECTOR 00 · SUB-STRUCTURE — Vast concrete footing directly below the tabletop
    stampBlock(4, 4, 4, 4);     // NW monolith
    stampBlock(19, 3, 3, 6);    // NE sheer bulkhead slab
    stampBlock(24, 17, 5, 3);   // E buttress wall
    stampBlock(6, 20, 4, 4);    // SW monolith
    stampBlock(12, 13, 2, 2);   // Foreground scale shaft
    stampBlock(26, 27, 3, 3);   // SE distant pier

    const shiftZones = [
      { x: 11, y: 21, w: 2, h: 3, active: true },
      { x: 20, y: 12, w: 3, h: 2, active: true },
      { x: 1, y: 14, w: 2, h: 4, active: true },
      { x: 14, y: 2, w: 3, h: 2, active: false },
      { x: 22, y: 24, w: 2, h: 3, active: false },
      { x: 8, y: 9, w: 2, h: 3, active: false },
    ];
    for (const z of shiftZones) {
      if (z.active) stampBlock(z.x, z.y, z.w, z.h);
    }

    return {
      id: 'megastructure-00',
      title: 'Sector 00 · Sub-Structure',
      subtitle: 'Elevation -01 · Beneath the Board',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid,
      wrapAround: true,
      megastructure: true,
      megaDepth: 0,
      shiftZones,
      start: { x: 16, y: 26, dir: 0 },
      exit: { x: 16, y: 8, label: 'SERVICE BULKHEAD 00-A' },
      inscriptions: [
        { x: 16, y: 23, text: 'The floorboards stopped six stories up. Someone poured concrete over the rest.' },
        { x: 16, y: 18, text: 'You were supposed to keep looking down at the cards.' },
        { x: 19, y: 21, text: 'These chains hold the table level. Do not ask what holds the chains.' },
        { x: 14, y: 15, text: 'The compass still points north. It just forgets where north is.' },
        { x: 16, y: 10, text: 'The seal upstairs was never meant to keep you out. It was meant to keep you busy.' },
      ],
      entitySlots: [],
      shrines: [],
      scenery: [
        { x: 15, y: 17, kind: 'MEGA_CHAIN' },
        { x: 20, y: 22, kind: 'MEGA_CHAIN' },
        { x: 10, y: 17, kind: 'MEGA_CHAIN' },
        { x: 18, y: 11, kind: 'MEGA_CHAIN' },
        { x: 3, y: 12, kind: 'MEGA_CHAIN' },
        { x: 27, y: 9, kind: 'MEGA_CHAIN' },
        { x: 14, y: 14, kind: 'CONDUIT_STACK' },
        { x: 18, y: 6, kind: 'CONDUIT_STACK' },
        { x: 10, y: 22, kind: 'CONDUIT_STACK' },
        { x: 23, y: 18, kind: 'CONDUIT_STACK' },
        { x: 17, y: 20, kind: 'SIGNAL_PYLON' },
        { x: 11, y: 9, kind: 'SIGNAL_PYLON' },
        { x: 22, y: 14, kind: 'SIGNAL_PYLON' },
        { x: 5, y: 16, kind: 'SIGNAL_PYLON' },
        { x: 9, y: 12, kind: 'CARD_MONUMENT' },
        { x: 24, y: 12, kind: 'OBS_BOOTH' },
      ],
    };
  }

  if (clamped === 1) {
    // SECTOR 01 · LOAD-BEARING TRENCH — Tighter canyon slabs & aggressive blind-spot shifts
    stampBlock(9, 18, 4, 7);    // West canyon wall
    stampBlock(19, 17, 4, 8);   // East canyon wall
    stampBlock(3, 5, 5, 4);     // NW heavy core
    stampBlock(23, 5, 5, 4);    // NE heavy core
    stampBlock(12, 3, 3, 4);    // North baffle
    stampBlock(2, 24, 4, 5);    // SW stabilizer
    stampBlock(26, 24, 4, 5);   // SE stabilizer

    const shiftZones = [
      { x: 14, y: 15, w: 4, h: 2, active: true },
      { x: 6, y: 12, w: 3, h: 3, active: true },
      { x: 22, y: 12, w: 3, h: 3, active: true },
      { x: 15, y: 21, w: 2, h: 3, active: false },
      { x: 18, y: 9, w: 3, h: 2, active: false },
      { x: 10, y: 9, w: 2, h: 3, active: false },
      { x: 14, y: 27, w: 4, h: 2, active: false },
    ];
    for (const z of shiftZones) {
      if (z.active) stampBlock(z.x, z.y, z.w, z.h);
    }

    return {
      id: 'megastructure-01',
      title: 'Sector 01 · Load-Bearing Trench',
      subtitle: 'Elevation -02 · Unmapped Structural Core',
      mode: 'SANDBOX',
      biome: 'CRYPT',
      act: 1,
      grid,
      wrapAround: true,
      megastructure: true,
      megaDepth: 1,
      shiftZones,
      start: { x: 16, y: 26, dir: 0 },
      exit: { x: 16, y: 7, label: 'SERVICE BULKHEAD 01-B' },
      inscriptions: [
        { x: 16, y: 23, text: 'The Zealot, the Weaver, the Begotten—caretakers with masks stapled to them.' },
        { x: 16, y: 19, text: 'Every run you finish drops the counterweight another inch.' },
        { x: 13, y: 13, text: 'Something settled behind you. Do not check the map. It is not drawing this floor.' },
        { x: 19, y: 13, text: 'The walls here do not stay where you left them.' },
        { x: 16, y: 9, text: 'The air past Bulkhead 01-B smells like wet paper and bone ash.' },
      ],
      entitySlots: [],
      shrines: [],
      scenery: [
        { x: 14, y: 22, kind: 'CONDUIT_STACK' },
        { x: 18, y: 22, kind: 'CONDUIT_STACK' },
        { x: 13, y: 18, kind: 'CONDUIT_STACK' },
        { x: 18, y: 18, kind: 'CONDUIT_STACK' },
        { x: 15, y: 11, kind: 'MEGA_CHAIN' },
        { x: 17, y: 11, kind: 'MEGA_CHAIN' },
        { x: 11, y: 14, kind: 'MEGA_CHAIN' },
        { x: 21, y: 14, kind: 'MEGA_CHAIN' },
        { x: 8, y: 6, kind: 'MEGA_CHAIN' },
        { x: 22, y: 6, kind: 'MEGA_CHAIN' },
        { x: 16, y: 20, kind: 'SIGNAL_PYLON' },
        { x: 12, y: 11, kind: 'SIGNAL_PYLON' },
        { x: 20, y: 11, kind: 'SIGNAL_PYLON' },
        { x: 16, y: 4, kind: 'SIGNAL_PYLON' },
        { x: 7, y: 19, kind: 'OBS_BOOTH' },
        { x: 24, y: 19, kind: 'CARD_MONUMENT' },
      ],
    };
  }

  // SECTOR 02 · COUNTERWEIGHT ABYSS — Colossal ringed vault around Bulkhead 000
  stampBlock(8, 8, 3, 5);
  stampBlock(21, 8, 3, 5);
  stampBlock(8, 19, 3, 5);
  stampBlock(21, 19, 3, 5);
  stampBlock(2, 13, 3, 6);
  stampBlock(27, 13, 3, 6);
  stampBlock(13, 2, 6, 3);

  const shiftZones = [
    { x: 12, y: 19, w: 2, h: 3, active: true },
    { x: 18, y: 19, w: 2, h: 3, active: true },
    { x: 14, y: 11, w: 4, h: 2, active: false },
    { x: 6, y: 15, w: 2, h: 3, active: false },
    { x: 24, y: 15, w: 2, h: 3, active: false },
    { x: 14, y: 24, w: 4, h: 2, active: false },
  ];
  for (const z of shiftZones) {
    if (z.active) stampBlock(z.x, z.y, z.w, z.h);
  }

  return {
    id: 'megastructure-02',
    title: 'Sector 02 · Counterweight Abyss',
    subtitle: 'Elevation -03 · No Floor Plans Past This Depth',
    mode: 'SANDBOX',
    biome: 'CRYPT',
    act: 1,
    grid,
    wrapAround: true,
    megastructure: true,
    megaDepth: 2,
    shiftZones,
    start: { x: 16, y: 28, dir: 0 },
    exit: { x: 16, y: 15, label: 'CONTAINMENT BULKHEAD 000' },
    inscriptions: [
      { x: 16, y: 25, text: 'Elevation -03. There are no floor plans past this depth.' },
      { x: 16, y: 21, text: 'The deck was never a weapon. It was a metronome.' },
      { x: 13, y: 16, text: 'It notices when the shuffling stops.' },
      { x: 19, y: 16, text: 'It notices when the shuffling stops.' },
      { x: 16, y: 18, text: 'If you open Bulkhead 000, the cabin upstairs will remember what you saw.' },
    ],
    entitySlots: [],
    shrines: [],
    scenery: [
      { x: 13, y: 13, kind: 'MEGA_CHAIN' },
      { x: 19, y: 13, kind: 'MEGA_CHAIN' },
      { x: 13, y: 17, kind: 'MEGA_CHAIN' },
      { x: 19, y: 17, kind: 'MEGA_CHAIN' },
      { x: 16, y: 10, kind: 'MEGA_CHAIN' },
      { x: 16, y: 22, kind: 'MEGA_CHAIN' },
      { x: 11, y: 11, kind: 'CONDUIT_STACK' },
      { x: 20, y: 11, kind: 'CONDUIT_STACK' },
      { x: 11, y: 20, kind: 'CONDUIT_STACK' },
      { x: 20, y: 20, kind: 'CONDUIT_STACK' },
      { x: 14, y: 15, kind: 'SIGNAL_PYLON' },
      { x: 18, y: 15, kind: 'SIGNAL_PYLON' },
      { x: 16, y: 12, kind: 'SIGNAL_PYLON' },
      { x: 16, y: 26, kind: 'SIGNAL_PYLON' },
        { x: 11, y: 15, kind: 'CARD_MONUMENT' },
        { x: 21, y: 15, kind: 'OBS_BOOTH' },
    ],
  };
}

export const SANDBOX_DUNGEON: DungeonLayout = getMegastructureSector(0);

// Post-Boss Ceremonial Sanctums (2-3 tile wide promenades & open vaulted halls)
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
      [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
      [1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1],
      [1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1],
      [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
      [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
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
      [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
      [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
      [1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1],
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
      { x: 3, y: 12, kind: 'PILLAR' },
      { x: 7, y: 12, kind: 'PILLAR' },
      { x: 3, y: 6, kind: 'PILLAR' },
      { x: 7, y: 6, kind: 'PILLAR' },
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
      [1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1],
      [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
      [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
      [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
      [1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1],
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
      { x: 4, y: 9, kind: 'PILLAR' },
      { x: 8, y: 9, kind: 'PILLAR' },
      { x: 4, y: 4, kind: 'PILLAR' },
      { x: 8, y: 4, kind: 'PILLAR' },
      { x: 7, y: 2, kind: 'PILLAR' },
      { x: 4, y: 6, kind: 'SARCOPHAGUS' },
      { x: 8, y: 6, kind: 'SARCOPHAGUS' },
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

interface GenRoom {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

/**
 * Generates an open, architectural 19x19 Room-and-Hallway dungeon:
 * - 7 distinct chambers including a Grand Central Courtyard (5x4 or 4x5)
 * - Primary connections are 2 tiles wide (smooth Doom strafing & sweeping sightlines)
 * - 1-2 secondary 1-wide secret shortcuts / alcoves for architectural contrast
 * - Verified BFS critical path so no prop or apparition ever chokes navigation
 */
export function generateProceduralDungeon(seedKey: string, act = 1): DungeonLayout {
  const rng = createSeededRng(`dungeon:${seedKey}`);
  const biome = getBiomeForAct(act);
  const W = 27;
  const H = 27;
  const grid: number[][] = Array.from({ length: H }, () => Array(W).fill(1));
  const rooms: GenRoom[] = [];
  const roomIdAt = Array.from({ length: H }, () => Array(W).fill(-1));

  const carveRoom = (x: number, y: number, w: number, h: number): GenRoom => {
    const clampedX = Math.max(1, Math.min(W - 1 - w, x));
    const clampedY = Math.max(1, Math.min(H - 1 - h, y));
    const id = rooms.length;
    for (let ry = clampedY; ry < clampedY + h; ry++) {
      for (let rx = clampedX; rx < clampedX + w; rx++) {
        grid[ry][rx] = 0;
        roomIdAt[ry][rx] = id;
      }
    }
    const room: GenRoom = {
      id,
      x: clampedX,
      y: clampedY,
      w,
      h,
      cx: clampedX + Math.floor(w / 2),
      cy: clampedY + Math.floor(h / 2),
    };
    rooms.push(room);
    return room;
  };

  // 1. Carve Start Vestibule (4x4 near bottom-left / south-center)
  const startRoom = carveRoom(
    3 + Math.floor(rng() * 4),
    H - 6,
    4,
    4
  );

  // 2. Carve Grand Central Chamber (7x6 or 6x7)
  const grandW = rng() < 0.5 ? 7 : 6;
  const grandH = grandW === 7 ? 6 : 7;
  const grandRoom = carveRoom(
    9 + Math.floor(rng() * 3),
    9 + Math.floor(rng() * 3),
    grandW,
    grandH
  );

  // 3. Sector-based satellite chambers (guarantees well-spaced rooms with zero overlap)
  const sectors: Array<{ minX: number; maxX: number; minY: number; maxY: number }> = [
    { minX: 1, maxX: 4, minY: 1, maxY: 4 },     // NW corner
    { minX: 10, maxX: 13, minY: 1, maxY: 4 },   // N center
    { minX: 19, maxX: 21, minY: 1, maxY: 4 },   // NE corner
    { minX: 1, maxX: 4, minY: 10, maxY: 13 },   // W wing
    { minX: 19, maxX: 21, minY: 10, maxY: 13 }, // E wing
    { minX: 17, maxX: 20, minY: 19, maxY: 21 }, // SE corner
  ];

  // Shuffle sectors lightly so dungeon layouts vary dynamically per seed
  const shuffledSectors = [...sectors];
  for (let i = shuffledSectors.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffledSectors[i], shuffledSectors[j]] = [shuffledSectors[j], shuffledSectors[i]];
  }

  for (let i = 0; i < 5; i++) {
    const sec = shuffledSectors[i];
    const rw = 4 + Math.floor(rng() * 3);
    const rh = 4 + Math.floor(rng() * 3);
    const rx = sec.minX + Math.floor(rng() * Math.max(1, sec.maxX - sec.minX + 1));
    const ry = sec.minY + Math.floor(rng() * Math.max(1, sec.maxY - sec.minY + 1));
    const cx0 = Math.max(1, Math.min(W - 1 - rw, rx));
    const cy0 = Math.max(1, Math.min(H - 1 - rh, ry));

    // Check 1-tile padding from existing rooms
    let overlaps = false;
    for (const r of rooms) {
      if (
        cx0 - 1 < r.x + r.w &&
        cx0 + rw + 1 > r.x &&
        cy0 - 1 < r.y + r.h &&
        cy0 + rh + 1 > r.y
      ) {
        overlaps = true;
        break;
      }
    }
    if (!overlaps) {
      carveRoom(cx0, cy0, rw, rh);
    } else {
      // Fall back to compact 3x3 guaranteed inside sector if 4x4 nudged an edge
      const fx = Math.max(1, Math.min(W - 4, sec.minX));
      const fy = Math.max(1, Math.min(H - 4, sec.minY));
      let fallbackOverlap = false;
      for (const r of rooms) {
        if (fx - 1 < r.x + r.w && fx + 4 > r.x && fy - 1 < r.y + r.h && fy + 4 > r.y) {
          fallbackOverlap = true;
          break;
        }
      }
      if (!fallbackOverlap) {
        carveRoom(fx, fy, 3, 3);
      }
    }
  }

  // Carve an open 1- or 2-wide L-hallway between two centers
  const carveTile = (x: number, y: number) => {
    if (x > 0 && x < W - 1 && y > 0 && y < H - 1) {
      grid[y][x] = 0;
    }
  };

  const carveHall = (x0: number, y0: number, x1: number, y1: number, wide: boolean) => {
    const horizFirst = rng() < 0.5;
    const dx = x1 >= x0 ? 1 : -1;
    const dy = y1 >= y0 ? 1 : -1;
    const sideY = y0 + 1 < H - 1 ? 1 : -1;
    const sideX = x1 + 1 < W - 1 ? 1 : -1;

    if (horizFirst) {
      for (let x = x0; x !== x1 + dx; x += dx) {
        carveTile(x, y0);
        if (wide) carveTile(x, y0 + sideY);
      }
      for (let y = y0; y !== y1 + dy; y += dy) {
        carveTile(x1, y);
        if (wide) carveTile(x1 + sideX, y);
      }
      if (wide) {
        carveTile(x1 + sideX, y0 + sideY);
      }
    } else {
      const startSideX = x0 + 1 < W - 1 ? 1 : -1;
      const endSideY = y1 + 1 < H - 1 ? 1 : -1;
      for (let y = y0; y !== y1 + dy; y += dy) {
        carveTile(x0, y);
        if (wide) carveTile(x0 + startSideX, y);
      }
      for (let x = x0; x !== x1 + dx; x += dx) {
        carveTile(x, y1);
        if (wide) carveTile(x, y1 + endSideY);
      }
      if (wide) {
        carveTile(x0 + startSideX, y1 + endSideY);
      }
    }
  };

  // 4. Connect all rooms via Prim's MST with 2-wide hallways
  const connected = new Set<number>([0]);
  const edges = new Set<string>();
  while (connected.size < rooms.length) {
    let bestU = -1;
    let bestV = -1;
    let bestDist = Infinity;
    for (const u of connected) {
      for (let v = 0; v < rooms.length; v++) {
        if (connected.has(v)) continue;
        const d = Math.abs(rooms[u].cx - rooms[v].cx) + Math.abs(rooms[u].cy - rooms[v].cy);
        if (d < bestDist) {
          bestDist = d;
          bestU = u;
          bestV = v;
        }
      }
    }
    if (bestU === -1 || bestV === -1) break;
    connected.add(bestV);
    const key = bestU < bestV ? `${bestU}-${bestV}` : `${bestV}-${bestU}`;
    edges.add(key);
    carveHall(rooms[bestU].cx, rooms[bestU].cy, rooms[bestV].cx, rooms[bestV].cy, true);
  }

  // Add 2 extra loop passages (1 wide gallery, 1 narrow 1-tile contrast passage)
  let loopsAdded = 0;
  for (let attempt = 0; attempt < 24 && loopsAdded < 2; attempt++) {
    const a = Math.floor(rng() * rooms.length);
    const b = Math.floor(rng() * rooms.length);
    if (a === b) continue;
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (edges.has(key)) continue;
    const d = Math.abs(rooms[a].cx - rooms[b].cx) + Math.abs(rooms[a].cy - rooms[b].cy);
    if (d <= 12) {
      edges.add(key);
      carveHall(rooms[a].cx, rooms[a].cy, rooms[b].cx, rooms[b].cy, loopsAdded === 0);
      loopsAdded++;
    }
  }

  // 5. BFS from start to locate farthest Exit Room + critical path
  const startX = startRoom.cx;
  const startY = startRoom.cy;
  const dist = new Map<string, number>();
  const parent = new Map<string, string>();
  const queue: Array<{ x: number; y: number }> = [{ x: startX, y: startY }];
  dist.set(`${startX},${startY}`, 0);

  let farthestRoom = rooms[rooms.length - 1] || startRoom;
  let maxRoomDist = -1;
  const floorCells: Array<{ x: number; y: number; d: number }> = [];

  while (queue.length > 0) {
    const c = queue.shift()!;
    const cKey = `${c.x},${c.y}`;
    const cd = dist.get(cKey) || 0;
    if (cd >= 3) floorCells.push({ x: c.x, y: c.y, d: cd });

    const rId = roomIdAt[c.y]?.[c.x] ?? -1;
    if (rId > 0 && c.x === rooms[rId].cx && c.y === rooms[rId].cy && cd > maxRoomDist) {
      maxRoomDist = cd;
      farthestRoom = rooms[rId];
    }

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

  const exitX = farthestRoom.cx;
  const exitY = farthestRoom.cy;

  // Choose natural initial facing direction looking out into open floor/hallway
  let startDir = 0;
  let bestOpenRay = -1;
  const cardDirs: Array<[number, number, number]> = [
    [0, -1, 0],
    [1, 0, 1],
    [0, 1, 2],
    [-1, 0, 3],
  ];
  for (const [dx, dy, dirIdx] of cardDirs) {
    let steps = 0;
    while (grid[startY + dy * (steps + 1)]?.[startX + dx * (steps + 1)] === 0 && steps < 8) {
      steps++;
    }
    if (steps > bestOpenRay) {
      bestOpenRay = steps;
      startDir = dirIdx;
    }
  }

  // Reconstruct critical path
  const criticalPath = new Set<string>();
  let trace: string | undefined = `${exitX},${exitY}`;
  while (trace) {
    criticalPath.add(trace);
    trace = parent.get(trace);
  }
  criticalPath.add(`${startX},${startY}`);

  const occupied = new Set<string>([`${startX},${startY}`, `${exitX},${exitY}`]);

  // Featured Exit Guardian off-center inside Exit Chamber
  const exitRoomCells: Array<{ x: number; y: number }> = [];
  for (let ry = farthestRoom.y; ry < farthestRoom.y + farthestRoom.h; ry++) {
    for (let rx = farthestRoom.x; rx < farthestRoom.x + farthestRoom.w; rx++) {
      if ((rx !== exitX || ry !== exitY) && grid[ry][rx] === 0) {
        exitRoomCells.push({ x: rx, y: ry });
      }
    }
  }
  const featuredSlotCell =
    exitRoomCells.find((c) => !criticalPath.has(`${c.x},${c.y}`) && (Math.abs(c.x - exitX) + Math.abs(c.y - exitY) === 1)) ||
    exitRoomCells.find((c) => !criticalPath.has(`${c.x},${c.y}`)) ||
    exitRoomCells[0];

  if (featuredSlotCell) occupied.add(`${featuredSlotCell.x},${featuredSlotCell.y}`);

  // Helper: check if cell is inside a room interior (not in startRoom/exitRoom unless wanted) and count adjacent open cells
  const openAdj = (x: number, y: number) => {
    let n = 0;
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      if (grid[y + dy]?.[x + dx] === 0) n++;
    }
    return n;
  };

  // Pool of room cells outside startRoom & off criticalPath
  const satelliteRoomCells = floorCells.filter((c) => {
    const rId = roomIdAt[c.y]?.[c.x] ?? -1;
    const k = `${c.x},${c.y}`;
    return rId > 0 && rId !== farthestRoom.id && !criticalPath.has(k) && !occupied.has(k);
  });

  for (let i = satelliteRoomCells.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [satelliteRoomCells[i], satelliteRoomCells[j]] = [satelliteRoomCells[j], satelliteRoomCells[i]];
  }

  // 6. Place 3 Optional Apparitions across different rooms
  const entitySlots: DungeonEntitySlot[] = [];
  const usedEntityRooms = new Set<number>();
  for (const c of satelliteRoomCells) {
    if (entitySlots.length >= 3) break;
    const rId = roomIdAt[c.y][c.x];
    if (usedEntityRooms.has(rId)) continue;
    const tooClose = entitySlots.some((e) => Math.abs(e.x - c.x) + Math.abs(e.y - c.y) < 3);
    if (tooClose) continue;
    usedEntityRooms.add(rId);
    occupied.add(`${c.x},${c.y}`);
    entitySlots.push({ x: c.x, y: c.y, featured: false });
  }
  if (featuredSlotCell) {
    entitySlots.push({ x: featuredSlotCell.x, y: featuredSlotCell.y, featured: true });
  }

  // 7. Place 2 Shrines (Wayfinder Brazier & Bone Altar) in distinct chambers
  const shrines: DungeonShrine[] = [];
  const shrineRoomsUsed = new Set<number>();
  const shrineCandidates = satelliteRoomCells.filter((c) => !occupied.has(`${c.x},${c.y}`));
  const pickShrineCell = () => {
    const c = shrineCandidates.find((cand) => {
      const k = `${cand.x},${cand.y}`;
      const rId = roomIdAt[cand.y][cand.x];
      return !occupied.has(k) && !shrineRoomsUsed.has(rId);
    }) || shrineCandidates.find((cand) => !occupied.has(`${cand.x},${cand.y}`));
    if (c) {
      occupied.add(`${c.x},${c.y}`);
      shrineRoomsUsed.add(roomIdAt[c.y][c.x]);
    }
    return c;
  };
  const brazierCell = pickShrineCell();
  if (brazierCell) {
    shrines.push({ id: `shrine-brazier-${seedKey}`, x: brazierCell.x, y: brazierCell.y, kind: 'WAYFINDER_BRAZIER' });
  }
  const altarCell = pickShrineCell();
  if (altarCell) {
    shrines.push({ id: `shrine-altar-${seedKey}`, x: altarCell.x, y: altarCell.y, kind: 'BONE_ALTAR' });
  }

  // 8. Place Room-Interior Scenery Props (only where all 8 surrounding tiles are walkable so nothing ever chokes!)
  const sceneryKindMap: Record<DungeonBiome, DungeonSceneryProp['kind'][]> = {
    CRYPT: ['PILLAR', 'SARCOPHAGUS'],
    FOREST: ['DEAD_TREE'],
    CEMETERY: ['HEADSTONE', 'DEAD_TREE'],
    FLESH: ['BONE_SPIRE'],
    SANCTUM: ['PILLAR'],
  };
  const biomeKinds = sceneryKindMap[biome];
  const scenery: DungeonSceneryProp[] = [];
  const hasAll8Open = (x: number, y: number) => {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        if (grid[y + dy]?.[x + dx] !== 0) return false;
      }
    }
    return true;
  };

  // Prefer symmetrical interior spots inside Grand Courtyard first
  const interiorPropCandidates: Array<{ x: number; y: number }> = [];
  for (const r of rooms) {
    if (r.id === startRoom.id || r.id === farthestRoom.id) continue;
    for (let ry = r.y + 1; ry < r.y + r.h - 1; ry++) {
      for (let rx = r.x + 1; rx < r.x + r.w - 1; rx++) {
        const k = `${rx},${ry}`;
        if (!occupied.has(k) && hasAll8Open(rx, ry)) {
          interiorPropCandidates.push({ x: rx, y: ry });
        }
      }
    }
  }
  // Also allow room-corner decorative props with >= 3 open cardinal sides
  for (const c of satelliteRoomCells) {
    const k = `${c.x},${c.y}`;
    if (!occupied.has(k) && openAdj(c.x, c.y) >= 3) {
      interiorPropCandidates.push({ x: c.x, y: c.y });
    }
  }

  for (const cand of interiorPropCandidates) {
    if (scenery.length >= 7) break;
    const k = `${cand.x},${cand.y}`;
    if (occupied.has(k)) continue;
    const adjToEntityOrShrine =
      scenery.some((s) => Math.abs(s.x - cand.x) <= 1 && Math.abs(s.y - cand.y) <= 1) ||
      shrines.some((s) => Math.abs(s.x - cand.x) + Math.abs(s.y - cand.y) <= 1);
    if (adjToEntityOrShrine) continue;
    occupied.add(k);
    scenery.push({
      x: cand.x,
      y: cand.y,
      kind: biomeKinds[scenery.length % biomeKinds.length],
    });
  }

  // 9. Place 3 Walkable Lore Inscription Seals
  const inscriptionPool = [
    { x: grandRoom.cx, y: grandRoom.cy },
    ...floorCells.filter((c) => !occupied.has(`${c.x},${c.y}`)),
  ].filter((c) => !occupied.has(`${c.x},${c.y}`));
  const shuffledTexts = [...BIOME_INSCRIPTION_POOL[biome]].sort(() => rng() - 0.5);
  const inscriptions: DungeonInscription[] = [];
  for (const c of inscriptionPool) {
    if (inscriptions.length >= 3) break;
    if (inscriptions.some((ins) => Math.abs(ins.x - c.x) + Math.abs(ins.y - c.y) < 4)) continue;
    occupied.add(`${c.x},${c.y}`);
    inscriptions.push({
      x: c.x,
      y: c.y,
      text: shuffledTexts[inscriptions.length % shuffledTexts.length],
    });
  }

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
    exit: { x: exitX, y: exitY, label: 'ASCEND TO SURFACE' },
    inscriptions,
    entitySlots,
    shrines,
    scenery,
  };
}
