import type { HistorySultanLike } from './tobHistory';
import type { LootTag } from './tobLoot';

export type SettlementId = 'oakhaven' | 'salt_well' | 'spindle_bazaar' | 'frontier_village';

export type FrontierOriginBiome = 'salt_dunes' | 'kiln_ruins' | 'fungal_marshes';

export type MerchantSpecialty =
  | 'balanced'
  | 'provisions'
  | 'tinker'
  | 'arms'
  | 'armor'
  | 'apothecary'
  | 'produce';

export type NpcServiceKind = 'purgation' | 'tinker';

export interface SatelliteVillageProfile {
  settlementName: string;
  mayorName: string;
  wardenName: string;
  reveredSultanIdx: number;
  errandNote: string;
}

export interface SettlementNpcSpec {
  role: 'merchant' | 'resident' | 'mayor' | 'warden';
  name: string;
  tx: number;
  ty: number;
  glyph: string;
  color: string;
  spriteSlug?: string;
  specialty?: MerchantSpecialty;
  service?: NpcServiceKind;
  quote: string;
  hp?: number;
  baseAV?: number;
  baseDV?: number;
}

export interface SettlementErrandSpec {
  settlementName: string;
  mayorName: string;
  reveredSultanIdx: number;
  errandNote: string;
}

export interface SettlementBlueprint {
  id: SettlementId;
  settlementName: string;
  originBiome: string;
  pickaxeSpot?: { x: number; y: number };
  npcs: SettlementNpcSpec[];
  errand?: SettlementErrandSpec;
}

export interface SettlementTileLike {
  kind: string;
  material?: 'salt' | 'stone' | 'chrome';
  liquid: { kind: string; drams: number } | null;
  glyphVariant: number;
  feature?: string;
  isBecomingNook?: boolean;
  shrineSultanIdx?: number;
  shrineInspected?: boolean;
  fireTurns?: number;
}

export const MERCHANT_SPECIALTY_TAG_BOOSTS: Record<MerchantSpecialty, Partial<Record<LootTag, number>>> = {
  balanced: { trade: 1.4, salvage: 1.25, tonic: 1.2, desert: 1.2 },
  provisions: { organic: 2.3, tonic: 2.1, trade: 1.65, ammo: 1.4, brine: 1.5, desert: 1.4 },
  tinker: { tech: 2.6, schematic: 2.9, energy: 2.2, cyber: 2.0, salvage: 2.0, mental: 1.85 },
  arms: { weapon: 2.6, ammo: 1.9, trade: 1.4, tech: 1.35, glass: 1.55, brine: 1.45, bone: 1.35 },
  armor: { armor: 2.7, salvage: 1.6, trade: 1.35, glass: 1.55, desert: 1.45, mental: 1.35 },
  apothecary: { tonic: 2.9, organic: 2.4, biohazard: 1.85, fungal: 2.1, mental: 1.75 },
  produce: { organic: 2.5, tonic: 1.8, fungal: 1.55 },
};

const FRONTIER_PREFIXES: Record<FrontierOriginBiome, string[]> = {
  salt_dunes: ['Brine-Step', 'White-Pan', 'Alkali', 'Grit-Well', 'Silt-Crest'],
  kiln_ruins: ['Cinder-Kiln', 'Ash-Vault', 'Slag-Hearth', 'Red-Flue', 'Shard-Gate'],
  fungal_marshes: ['Spore-Gate', 'Cap-Walk', 'Mire-Stilt', 'Mycel-Bend', 'Gill-Cross'],
};

const FRONTIER_SUFFIXES: Record<FrontierOriginBiome, string[]> = {
  salt_dunes: ['Cistern', 'Caravanserai', 'Outpost', 'Waystation'],
  kiln_ruins: ['Redoubt', 'Camp', 'Hold', 'Foundry'],
  fungal_marshes: ['Hamlet', 'Landing', 'Crossing', 'Roost'],
};

// Disjoint procedural name pools (zero overlap with Oakhaven, Salt-Well, or Spindle casts)
const FRONTIER_MAYORS = ['Kestrel', 'Bram', 'Solen', 'Orla', 'Caspian', 'Sable', 'Ivor', 'Maren'];
const FRONTIER_WARDENS = ['Tarin', 'Vela', 'Corvus', 'Dax', 'Rhea', 'Hollis', 'Kaelen', 'Soren'];
const FRONTIER_TRADERS = ['Jorik', 'Nessa', 'Fenn', 'Lira', 'Torvald', 'Zora', 'Perrin', 'Yara'];
const FRONTIER_ARTISANS = ['Sila', 'Oswin', 'Tamsin', 'Gideon', 'Bera', 'Kip', 'Nolan', 'Vesper'];
const FRONTIER_RESIDENTS_A = ['Ansel', 'Mina', 'Dorian', 'Tova', 'Eamon', 'Kira', 'Lukas', 'Faye'];
const FRONTIER_RESIDENTS_B = ['Bryn', 'Otis', 'Hilda', 'Ronan', 'Cora', 'Jude', 'Sera', 'Milo'];

function hashStr32(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeLocalLcg(seedNum: number): () => number {
  let s = (seedNum || 1) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function pickLocal<T>(rand: () => number, arr: T[]): T {
  return arr[Math.floor(rand() * arr.length) % arr.length];
}

export function generateFrontierVillageName(seedNum: number, originBiome: FrontierOriginBiome): string {
  const rand = makeLocalLcg(seedNum ^ 0x4f1bbcdc);
  const pre = pickLocal(rand, FRONTIER_PREFIXES[originBiome]);
  const suf = pickLocal(rand, FRONTIER_SUFFIXES[originBiome]);
  return `${pre} ${suf}`;
}

export function resolveSettlementId(
  owTile: { settlementId?: SettlementId; name?: string } | undefined
): SettlementId {
  if (owTile?.settlementId) return owTile.settlementId;
  const n = owTile?.name ?? '';
  if (n === 'Salt-Well Outpost') return 'salt_well';
  if (n === 'Spindle Bazaar') return 'spindle_bazaar';
  if (n === 'Oakhaven Cistern' || !n) return 'oakhaven';
  return 'frontier_village';
}

export function getSatelliteVillageProfile(
  settlementName: string,
  sultans: HistorySultanLike[]
): SatelliteVillageProfile | null {
  if (settlementName === 'Salt-Well Outpost') {
    const s = sultans[0];
    const target = s?.historicSiteName
      ? `${s.historicSiteName} (${s.historicSiteCoords?.x},${s.historicSiteCoords?.y})`
      : 'the northern ruins';
    return {
      settlementName,
      mayorName: 'Mayor Tarek of Salt-Well',
      wardenName: 'Warden Kessa',
      reveredSultanIdx: 0,
      errandNote: `Recover ${s?.relicName || 'the lost relic'} from ${target}.`,
    };
  }
  if (settlementName === 'Spindle Bazaar') {
    const s = sultans[1] || sultans[0];
    const target = s?.historicSiteName
      ? `${s.historicSiteName} (${s.historicSiteCoords?.x},${s.historicSiteCoords?.y})`
      : 'the eastern catacombs';
    return {
      settlementName,
      mayorName: 'Exarch Nima of Spindle',
      wardenName: 'Warden Oren-9',
      reveredSultanIdx: s?.index ?? 1,
      errandNote: `Bring up the ${s?.relicName || 'lost relic'} from under ${target}. Our scribes want an hour with it.`,
    };
  }
  return null;
}

export function getSettlementBlueprint(args: {
  settlementId: SettlementId;
  settlementName: string;
  originBiome?: string;
  seed: string;
  owX: number;
  owY: number;
  sultans: HistorySultanLike[];
}): SettlementBlueprint {
  const { settlementId, settlementName, sultans } = args;
  const originBiome = args.originBiome || (
    settlementId === 'salt_well'
      ? 'salt_dunes'
      : settlementId === 'spindle_bazaar'
        ? 'mountains'
        : 'bone_jungle'
  );

  if (settlementId === 'oakhaven') {
    return {
      id: 'oakhaven',
      settlementName: 'Oakhaven Cistern',
      originBiome: 'bone_jungle',
      pickaxeSpot: { x: 30, y: 5 },
      npcs: [
        {
          role: 'merchant',
          name: 'Dromader Water-Keeper',
          tx: 12,
          ty: 16,
          glyph: 'D',
          color: '#38bdf8',
          spriteSlug: 'dromedary',
          specialty: 'balanced',
          quote: 'Fresh drams only — no brackish well-slop. My caravan pulls steel straight off the salt flats.',
        },
        {
          role: 'merchant',
          name: 'Cistern Factor',
          tx: 16,
          ty: 16,
          glyph: 'D',
          color: '#38bdf8',
          spriteSlug: 'dromedary',
          specialty: 'provisions',
          quote: 'Munitions, injectors, and recoilers. Keep your cells topped off before you take the stairs down.',
        },
        {
          role: 'merchant',
          name: 'Elder Mehmed',
          tx: 8,
          ty: 6,
          glyph: 'E',
          color: '#fde047',
          specialty: 'balanced',
          service: 'purgation',
          quote: "The cistern keeps our blood cool and the salt keeps the Sultans' ghosts quiet. Live and drink, pilgrim.",
        },
        {
          role: 'merchant',
          name: 'Tinker-Adept Yael',
          tx: 32,
          ty: 6,
          glyph: 'T',
          color: '#22d3ee',
          specialty: 'tinker',
          service: 'tinker',
          quote: 'Bring me dead chrome and unlabelled relics. Half the things down there bite if you press the wrong stud.',
        },
        {
          role: 'resident',
          name: 'Farmer Odile',
          tx: 26,
          ty: 17,
          glyph: 'f',
          color: '#a3e635',
          specialty: 'produce',
          quote: 'Roots pull sweet if you mulch them with cistern silt. Buy a bunch before the dunes dry you out.',
        },
        {
          role: 'resident',
          name: 'Goatherd Pell',
          tx: 11,
          ty: 12,
          glyph: 'g',
          color: '#e7d3a1',
          specialty: 'produce',
          quote: 'Keep clear of the hedge-gap at dusk; the goats smell snapjaws before the torches catch.',
        },
        {
          role: 'resident',
          name: 'Sefa the Basket-Weaver',
          tx: 34,
          ty: 18,
          glyph: 'w',
          color: '#fbbf24',
          specialty: 'produce',
          quote: 'Reed-cord holds tighter than rusted wire once the brine gets into it. Take some cured strips for the road.',
        },
        {
          role: 'warden',
          name: 'Warden Ysolde Sluicekeeper',
          tx: 20,
          ty: 13,
          glyph: 'W',
          color: '#93c5fd',
          quote: 'Drink what you are given and the cistern forgets your face. Dip a skin without asking and it never will.',
        },
      ],
    };
  }

  if (settlementId === 'salt_well') {
    const sat = getSatelliteVillageProfile('Salt-Well Outpost', sultans)!;
    return {
      id: 'salt_well',
      settlementName: 'Salt-Well Outpost',
      originBiome: 'salt_dunes',
      pickaxeSpot: { x: 30, y: 17 },
      errand: {
        settlementName: sat.settlementName,
        mayorName: sat.mayorName,
        reveredSultanIdx: sat.reveredSultanIdx,
        errandNote: sat.errandNote,
      },
      npcs: [
        {
          role: 'mayor',
          name: sat.mayorName,
          tx: 7,
          ty: 19,
          glyph: 'M',
          color: '#fde047',
          specialty: 'provisions',
          quote: `Every caravan crossing the western dunes pays a dram at our wellhouse. ${sat.errandNote}`,
        },
        {
          role: 'warden',
          name: sat.wardenName,
          tx: 20,
          ty: 12,
          glyph: 'W',
          color: '#38bdf8',
          quote: 'Hands off the well-ropes unless you have paid your tally. The salt-winds bury troublemakers by morning.',
        },
        {
          role: 'merchant',
          name: 'Caravan-Master Halim',
          tx: 15,
          ty: 16,
          glyph: 'D',
          color: '#f59e0b',
          spriteSlug: 'dromedary',
          specialty: 'provisions',
          quote: 'Waterskins, cured jerky, and dune-salts. You will not survive three parasangs west on an empty canteen.',
        },
        {
          role: 'merchant',
          name: 'Salt-Wright Maram',
          tx: 32,
          ty: 19,
          glyph: 'T',
          color: '#38bdf8',
          specialty: 'armor',
          service: 'tinker',
          quote: 'Hardened hides, lacquered plate, and clean appraisals. Salt eats bad steel in a fortnight.',
        },
        {
          role: 'merchant',
          name: 'Well-Tender Basha',
          tx: 17,
          ty: 7,
          glyph: 'h',
          color: '#67e8f9',
          specialty: 'apothecary',
          service: 'purgation',
          quote: 'Draw from the deep vein, not the brine pan. Step close if the dunes have blistered your hide.',
        },
        {
          role: 'resident',
          name: 'Camel-Drover Zayd',
          tx: 25,
          ty: 16,
          glyph: 'g',
          color: '#e7d3a1',
          specialty: 'produce',
          quote: 'My beasts can smell a sand-raider two screens off. Spare a dram for dried travel-stores?',
        },
        {
          role: 'resident',
          name: 'Brine-Curer Soraya',
          tx: 32,
          ty: 6,
          glyph: 'w',
          color: '#fbbf24',
          specialty: 'produce',
          quote: 'Two days in the salt crust and meat keeps for a season. Take a parcel before you head below.',
        },
      ],
    };
  }

  if (settlementId === 'spindle_bazaar') {
    const sat = getSatelliteVillageProfile('Spindle Bazaar', sultans)!;
    return {
      id: 'spindle_bazaar',
      settlementName: 'Spindle Bazaar',
      originBiome: 'mountains',
      pickaxeSpot: { x: 9, y: 5 },
      errand: {
        settlementName: sat.settlementName,
        mayorName: sat.mayorName,
        reveredSultanIdx: sat.reveredSultanIdx,
        errandNote: sat.errandNote,
      },
      npcs: [
        {
          role: 'mayor',
          name: sat.mayorName,
          tx: 17,
          ty: 5,
          glyph: 'M',
          color: '#fde047',
          specialty: 'tinker',
          quote: `The Spire hums above our stalls and drops Eater shards into the scree. ${sat.errandNote}`,
        },
        {
          role: 'warden',
          name: sat.wardenName,
          tx: 20,
          ty: 10,
          glyph: 'W',
          color: '#22d3ee',
          quote: 'Bazaar ordinance seven: blades remain sheathed above the lower arch. Compliance preserves chassis integrity.',
        },
        {
          role: 'merchant',
          name: 'Chrome-Broker Vex',
          tx: 7,
          ty: 5,
          glyph: 'T',
          color: '#22d3ee',
          specialty: 'tinker',
          service: 'tinker',
          quote: 'Data disks, charged cells, and live schematics. Bring me mystery chrome and I will read its serials.',
        },
        {
          role: 'merchant',
          name: 'Relic-Assayer Thal',
          tx: 32,
          ty: 5,
          glyph: 'D',
          color: '#e879f9',
          spriteSlug: 'dromedary',
          specialty: 'arms',
          quote: 'Carbide, vibro-edge, and highland trade bullion. Everything down the shaft hits harder than iron.',
        },
        {
          role: 'merchant',
          name: 'Physicker Lin-4',
          tx: 7,
          ty: 20,
          glyph: 'p',
          color: '#67e8f9',
          specialty: 'apothecary',
          service: 'purgation',
          quote: 'Salve injectors, anti-spore washes, and full decon. Mountain altitude makes bleeding twice as messy.',
        },
        {
          role: 'resident',
          name: 'Scrap-Sorter Jori',
          tx: 13,
          ty: 12,
          glyph: 's',
          color: '#94a3b8',
          specialty: 'produce',
          quote: 'Half the stalls sell tin painted chrome. Stick to the upper terrace if you want real Eater alloy.',
        },
        {
          role: 'resident',
          name: 'Lens-Grinder Miri',
          tx: 27,
          ty: 12,
          glyph: 'l',
          color: '#c084fc',
          specialty: 'produce',
          quote: 'Clear quartz from the Spindle crags—polishes bright enough to spot a stalker in the fog.',
        },
      ],
    };
  }

  // 4th Settlement: Seeded Procedural Frontier Village
  const fBiome: FrontierOriginBiome =
    originBiome === 'kiln_ruins' || originBiome === 'fungal_marshes' ? originBiome : 'salt_dunes';
  const rand = makeLocalLcg(hashStr32(`${args.seed}:frontier:${args.owX}:${args.owY}`));
  const mayorBase = pickLocal(rand, FRONTIER_MAYORS);
  const wardenBase = pickLocal(rand, FRONTIER_WARDENS);
  const traderBase = pickLocal(rand, FRONTIER_TRADERS);
  const artisanBase = pickLocal(rand, FRONTIER_ARTISANS);
  const resABase = pickLocal(rand, FRONTIER_RESIDENTS_A);
  const resBBase = pickLocal(rand, FRONTIER_RESIDENTS_B);

  const s = sultans[2] || sultans[0];
  const target = s?.historicSiteName
    ? `${s.historicSiteName} (${s.historicSiteCoords?.x},${s.historicSiteCoords?.y})`
    : 'the outlying ruins';
  const errandNote = `Retrieve ${s?.relicName || 'the frontier relic'} from ${target}.`;

  const posByBiome: Record<
    FrontierOriginBiome,
    {
      mayor: [number, number];
      warden: [number, number];
      trader: [number, number];
      artisan: [number, number];
      resA: [number, number];
      resB: [number, number];
      pickaxe: { x: number; y: number };
      traderSpec: MerchantSpecialty;
      artisanSpec: MerchantSpecialty;
      traderTitle: string;
      artisanTitle: string;
      mayorQuote: string;
      traderQuote: string;
      artisanQuote: string;
    }
  > = {
    salt_dunes: {
      mayor: [28, 6],
      warden: [18, 12],
      trader: [21, 14],
      artisan: [32, 16],
      resA: [12, 15],
      resB: [24, 19],
      pickaxe: { x: 31, y: 15 },
      traderSpec: 'provisions',
      artisanSpec: 'armor',
      traderTitle: 'Salt-Peddler',
      artisanTitle: 'Oasis-Healer',
      mayorQuote: `Few caravans stray this deep into the dunes. ${errandNote}`,
      traderQuote: 'Dried rations, waterskins, and dune-salvage pulled off the windward ridges.',
      artisanQuote: 'Cool spring water washes the alkali sting out of any wound. Rest here while you can.',
    },
    kiln_ruins: {
      mayor: [20, 12],
      warden: [11, 12],
      trader: [29, 14],
      artisan: [28, 6],
      resA: [15, 19],
      resB: [26, 19],
      pickaxe: { x: 27, y: 7 },
      traderSpec: 'arms',
      artisanSpec: 'tinker',
      traderTitle: 'Kiln-Salvager',
      artisanTitle: 'Ash-Tinker',
      mayorQuote: `We rebuilt these kiln-walls from slag and stubbornness. ${errandNote}`,
      traderQuote: 'Fire-tempered blades and scavenged slugs—plenty of raiders test our walls after dark.',
      artisanQuote: 'The old kiln vaults still cough up live schematics. Let me inspect whatever you haul up.',
    },
    fungal_marshes: {
      mayor: [20, 6],
      warden: [14, 14],
      trader: [23, 14],
      artisan: [9, 8],
      resA: [28, 17],
      resB: [12, 19],
      pickaxe: { x: 10, y: 9 },
      traderSpec: 'apothecary',
      artisanSpec: 'tinker',
      traderTitle: 'Spore-Apothecary',
      artisanTitle: 'Mire-Herbalist',
      mayorQuote: `Keep to the dry boardwalks or the marsh takes your boots. ${errandNote}`,
      traderQuote: 'Tonics, salves, and cured caps distilled right off the gill-beds.',
      artisanQuote: 'Breathe through damp linen out here. Step over if the spores have turned your blood sour.',
    },
  };

  const cfg = posByBiome[fBiome];
  const mayorName = `Reeve ${mayorBase} of ${settlementName}`;
  const wardenName = `Warden ${wardenBase}`;
  const artisanService: NpcServiceKind = fBiome === 'kiln_ruins' ? 'tinker' : 'purgation';

  return {
    id: 'frontier_village',
    settlementName,
    originBiome: fBiome,
    pickaxeSpot: cfg.pickaxe,
    errand: {
      settlementName,
      mayorName,
      reveredSultanIdx: s?.index ?? 2,
      errandNote,
    },
    npcs: [
      {
        role: 'mayor',
        name: mayorName,
        tx: cfg.mayor[0],
        ty: cfg.mayor[1],
        glyph: 'M',
        color: '#fde047',
        specialty: cfg.traderSpec,
        quote: cfg.mayorQuote,
      },
      {
        role: 'warden',
        name: wardenName,
        tx: cfg.warden[0],
        ty: cfg.warden[1],
        glyph: 'W',
        color: '#38bdf8',
        quote: 'Out on the frontier we settle disputes fast. Keep peace inside the perimeter.',
      },
      {
        role: 'merchant',
        name: `${cfg.traderTitle} ${traderBase}`,
        tx: cfg.trader[0],
        ty: cfg.trader[1],
        glyph: 'D',
        color: '#38bdf8',
        spriteSlug: 'dromedary',
        specialty: cfg.traderSpec,
        service: fBiome === 'kiln_ruins' ? 'purgation' : 'tinker',
        quote: cfg.traderQuote,
      },
      {
        role: 'merchant',
        name: `${cfg.artisanTitle} ${artisanBase}`,
        tx: cfg.artisan[0],
        ty: cfg.artisan[1],
        glyph: artisanService === 'tinker' ? 'T' : 'h',
        color: artisanService === 'tinker' ? '#22d3ee' : '#67e8f9',
        specialty: cfg.artisanSpec,
        service: artisanService,
        quote: cfg.artisanQuote,
      },
      {
        role: 'resident',
        name: `Forager ${resABase}`,
        tx: cfg.resA[0],
        ty: cfg.resA[1],
        glyph: 'f',
        color: '#a3e635',
        specialty: 'produce',
        quote: 'Slim pickings out past the boundary stakes, but I always keep a bundle spare to barter.',
      },
      {
        role: 'resident',
        name: `Tanner ${resBBase}`,
        tx: cfg.resB[0],
        ty: cfg.resB[1],
        glyph: 'w',
        color: '#fbbf24',
        specialty: 'produce',
        quote: 'Watch the horizon at dusk—pack-scavengers circle any camp that forgets its torches.',
      },
    ],
  };
}

/**
 * Stamps one of the distinct settlement floor plans onto `tiles` (40x25 grid).
 */
export function buildSettlementLayout(args: {
  settlementId: SettlementId;
  originBiome?: string;
  tiles: SettlementTileLike[];
  mapW: number;
  mapH: number;
  idxOf: (x: number, y: number) => number;
  nextRand: () => number;
}): {
  spawn: { x: number; y: number };
  stairsDown: { x: number; y: number };
  stairsUp: { x: number; y: number };
  floorCoords: Array<{ x: number; y: number }>;
} {
  const { settlementId, originBiome, tiles, mapW, mapH, idxOf, nextRand } = args;
  const cx = Math.floor(mapW / 2);
  const cy = Math.floor(mapH / 2);

  const T = (x: number, y: number) => tiles[idxOf(x, y)];
  const put = (
    x: number,
    y: number,
    kind: string,
    feature?: string,
    material?: 'salt' | 'stone' | 'chrome'
  ) => {
    if (x < 0 || y < 0 || x >= mapW || y >= mapH) return;
    const cell: SettlementTileLike = {
      kind,
      liquid: null,
      glyphVariant: (x * 7 + y * 3) % 4,
      feature,
    };
    if (kind === 'wall') cell.material = material ?? 'stone';
    tiles[idxOf(x, y)] = cell;
  };

  type Hut = {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    doors: Array<[number, number]>;
    furniture: Array<[number, number, string]>;
    wallMat?: 'salt' | 'stone' | 'chrome';
    wallFeat?: string;
  };

  const stampHut = (h: Hut) => {
    for (let y = h.y1; y <= h.y2; y++) {
      for (let x = h.x1; x <= h.x2; x++) {
        const edge = x === h.x1 || x === h.x2 || y === h.y1 || y === h.y2;
        put(
          x,
          y,
          edge ? 'wall' : 'floor',
          edge ? (h.wallFeat ?? 'hut_wall') : 'hut_floor',
          edge ? (h.wallMat ?? 'stone') : undefined
        );
      }
    }
    for (const [dx, dy] of h.doors) {
      put(dx, dy, 'door', 'hut_door');
    }
    for (const [fx, fy, f] of h.furniture) {
      put(fx, fy, 'furniture', f);
    }
  };

  const collectFloors = (): Array<{ x: number; y: number }> => {
    const out: Array<{ x: number; y: number }> = [];
    for (let y = 2; y < mapH - 2; y++) {
      for (let x = 2; x < mapW - 2; x++) {
        const t = tiles[idxOf(x, y)];
        if (t.kind === 'floor' && t.feature !== 'crop') out.push({ x, y });
      }
    }
    return out;
  };

  // =========================================================================
  // 1. OAKHAVEN CISTERN — Canonical green oasis farming village & cistern
  // =========================================================================
  if (settlementId === 'oakhaven') {
    for (let y = 0; y < mapH; y++) {
      for (let x = 0; x < mapW; x++) {
        const border = x === 0 || y === 0 || x === mapW - 1 || y === mapH - 1;
        const nearGate = Math.abs(x - cx) <= 2 && y >= mapH - 3;
        const ragged =
          !nearGate && (x === 1 || y === 1 || x === mapW - 2 || y === mapH - 2) && nextRand() < 0.35;
        put(x, y, border || ragged ? 'wall' : 'floor', border || ragged ? 'hedge' : undefined);
      }
    }

    for (let y = 2; y <= mapH - 2; y++) put(cx, y, 'floor', 'path');
    for (let x = 2; x <= mapW - 3; x++) put(x, cy, 'floor', 'path');

    for (let y = cy - 3; y <= cy + 3; y++) {
      for (let x = cx - 5; x <= cx + 5; x++) {
        const d = Math.hypot((x - cx) / 3.6, (y - cy) / 2.2);
        if (d <= 1) {
          tiles[idxOf(x, y)] = { kind: 'floor', liquid: { kind: 'water', drams: 24 }, glyphVariant: 0 };
        } else if (d <= 1.45) {
          put(x, y, 'floor', 'path');
        }
      }
    }

    const huts: Hut[] = [
      { x1: 4, y1: 3, x2: 11, y2: 8, doors: [[8, 8]], furniture: [[5, 4, 'bed'], [6, 4, 'bed'], [10, 4, 'hearth'], [8, 5, 'table'], [5, 7, 'shelf']] },
      { x1: 13, y1: 3, x2: 17, y2: 7, doors: [[15, 7]], furniture: [[14, 4, 'bed'], [16, 4, 'hearth'], [16, 6, 'shelf']] },
      { x1: 28, y1: 3, x2: 35, y2: 9, doors: [[28, 6]], furniture: [[33, 4, 'workbench'], [34, 4, 'workbench'], [29, 4, 'shelf'], [34, 8, 'shelf'], [31, 8, 'hearth']] },
      { x1: 4, y1: 16, x2: 9, y2: 21, doors: [[9, 18]], furniture: [[5, 17, 'bed'], [5, 20, 'bed'], [7, 20, 'table'], [8, 17, 'hearth']] },
      { x1: 32, y1: 16, x2: 37, y2: 21, doors: [[32, 18]], furniture: [[36, 17, 'bed'], [34, 20, 'table'], [36, 20, 'shelf']] },
    ];
    for (const h of huts) stampHut(h);

    for (let y = 9; y < cy; y++) put(8, y, 'floor', 'path');
    for (let y = 8; y < cy; y++) put(15, y, 'floor', 'path');
    for (let x = 21; x < 28; x++) put(x, 6, 'floor', 'path');
    for (let x = 10; x < cx; x++) if (T(x, 18).kind === 'floor' && !T(x, 18).feature) put(x, 18, 'floor', 'path');
    for (let x = cx + 1; x < 32; x++) if (T(x, 18).kind === 'floor' && !T(x, 18).feature) put(x, 18, 'floor', 'path');
    tiles[idxOf(33, 7)].isBecomingNook = true;

    const plot = (x1: number, y1: number, x2: number, y2: number, fenced: boolean, gate: [number, number] | null) => {
      for (let y = y1; y <= y2; y++) {
        for (let x = x1; x <= x2; x++) {
          const edge = fenced && (x === x1 || x === x2 || y === y1 || y === y2);
          if (edge) {
            if (gate && x === gate[0] && y === gate[1]) put(x, y, 'floor', 'path');
            else put(x, y, 'wall', 'fence');
          } else {
            const row = fenced ? y - y1 : y - y1 + 1;
            put(x, y, 'floor', row % 2 === 1 ? (nextRand() < 0.92 ? 'crop' : 'furrow') : 'furrow');
          }
        }
      }
    };
    plot(23, 15, 30, 21, true, [26, 15]);
    plot(21, 2, 26, 9, true, [23, 9]);
    plot(12, 19, 17, 21, false, null);

    for (const sx of [11, 13, 15, 17]) put(sx, 15, 'furniture', 'stall');
    for (const [sx, sy] of [[12, 9], [14, 8], [16, 9]] as Array<[number, number]>) put(sx, sy, 'furniture', 'standing_stone');
    tiles[idxOf(14, 10)] = { kind: 'shrine', liquid: null, glyphVariant: 0, shrineSultanIdx: 0, shrineInspected: false };

    for (const [tx, ty] of [
      [cx - 1, mapH - 3],
      [cx + 1, mapH - 3],
      [cx + 6, cy - 2],
      [cx - 6, cy + 2],
      [10, 9],
      [27, 7],
      [10, 17],
      [31, 19],
    ] as Array<[number, number]>) {
      if (T(tx, ty).kind === 'floor' && !T(tx, ty).liquid) put(tx, ty, 'furniture', 'torch');
    }

    const newSpawn = { x: cx, y: mapH - 5 };
    const newUp = { x: cx, y: mapH - 2 };
    const newDown = { x: 37, y: 11 };
    put(newUp.x, newUp.y, 'stairs_up', undefined);
    put(newDown.x, newDown.y, 'stairs_down', 'old_cistern');
    return { spawn: newSpawn, stairsDown: newDown, stairsUp: newUp, floorCoords: collectFloors() };
  }

  // =========================================================================
  // 2. SALT-WELL OUTPOST — Fortified desert wellhouse & caravan stockade
  // =========================================================================
  if (settlementId === 'salt_well') {
    for (let y = 0; y < mapH; y++) {
      for (let x = 0; x < mapW; x++) {
        const border = x === 0 || y === 0 || x === mapW - 1 || y === mapH - 1;
        const innerBastion =
          (x === 1 || y === 1 || x === mapW - 2 || y === mapH - 2) &&
          !(Math.abs(y - cy) <= 2 && (x === 1 || x === mapW - 2));
        if (border || innerBastion) {
          put(x, y, 'wall', undefined, 'salt');
        } else {
          put(x, y, 'floor');
        }
      }
    }

    // East-west caravan salt-road across the outpost
    for (let x = 2; x <= mapW - 3; x++) {
      put(x, cy, 'floor', 'path');
      if (x <= 6 || x >= mapW - 7) {
        put(x, cy - 1, 'floor', 'path');
        put(x, cy + 1, 'floor', 'path');
      }
    }
    // North-south feeder from wellhouse to caravan yard
    for (let y = 11; y <= 21; y++) put(cx, y, 'floor', 'path');

    // Fortified Central Wellhouse (stone blockhouse around the deep aquifer shaft)
    stampHut({
      x1: 14,
      y1: 3,
      x2: 26,
      y2: 10,
      doors: [[18, 10], [22, 10]],
      furniture: [[15, 4, 'torch'], [25, 4, 'torch'], [15, 9, 'shelf'], [25, 9, 'shelf']],
      wallMat: 'stone',
      wallFeat: undefined,
    });
    for (let y = 6; y <= 8; y++) {
      for (let x = 18; x <= 22; x++) {
        tiles[idxOf(x, y)] = { kind: 'floor', liquid: { kind: 'water', drams: 32 }, glyphVariant: 0 };
      }
    }
    for (const [px, py] of [[16, 5], [24, 5], [16, 8], [24, 8]] as Array<[number, number]>) {
      put(px, py, 'pillar');
    }

    // NW Salt-Obelisk Shrine Courtyard
    for (const [sx, sy] of [[5, 4], [9, 4], [5, 8], [9, 8]] as Array<[number, number]>) {
      put(sx, sy, 'furniture', 'standing_stone');
    }
    tiles[idxOf(7, 6)] = { kind: 'shrine', liquid: null, glyphVariant: 0, shrineSultanIdx: 0, shrineInspected: false };
    for (let y = 7; y < cy; y++) put(7, y, 'floor', 'path');

    // NE Warden Watch-Bastion
    stampHut({
      x1: 29,
      y1: 3,
      x2: 36,
      y2: 8,
      doors: [[32, 8]],
      furniture: [[30, 4, 'bed'], [35, 4, 'hearth'], [30, 7, 'table'], [35, 7, 'shelf']],
      wallMat: 'salt',
    });
    for (let y = 9; y < cy; y++) put(32, y, 'floor', 'path');

    // SW Mayor's Command House
    stampHut({
      x1: 3,
      y1: 16,
      x2: 11,
      y2: 22,
      doors: [[7, 16]],
      furniture: [[4, 17, 'bed'], [4, 21, 'shelf'], [10, 17, 'hearth'], [10, 20, 'table']],
      wallMat: 'stone',
    });
    for (let y = cy + 1; y < 16; y++) put(7, y, 'floor', 'path');

    // SE Outfitter's Depot & Becoming Nook
    stampHut({
      x1: 28,
      y1: 16,
      x2: 36,
      y2: 22,
      doors: [[32, 16]],
      furniture: [[29, 21, 'workbench'], [30, 21, 'workbench'], [35, 17, 'shelf'], [35, 21, 'hearth']],
      wallMat: 'stone',
    });
    tiles[idxOf(34, 19)].isBecomingNook = true;
    for (let y = cy + 1; y < 16; y++) put(32, y, 'floor', 'path');

    // South-Central Caravan Stockade & Watering Trough
    for (let x = 13; x <= 26; x++) put(x, 22, 'wall', 'fence');
    for (let y = 17; y <= 22; y++) {
      put(13, y, 'wall', 'fence');
      put(26, y, 'wall', 'fence');
    }
    for (const sx of [14, 16, 23, 25]) put(sx, 15, 'furniture', 'stall');
    for (let x = 19; x <= 21; x++) {
      tiles[idxOf(x, 19)] = { kind: 'floor', liquid: { kind: 'water', drams: 18 }, glyphVariant: 0 };
    }

    // Caravan gate torches
    for (const [tx, ty] of [[3, 10], [3, 14], [36, 10], [36, 14], [17, 11], [23, 11]] as Array<[number, number]>) {
      if (T(tx, ty).kind === 'floor' && !T(tx, ty).liquid) put(tx, ty, 'furniture', 'torch');
    }

    const newSpawn = { x: 4, y: cy };
    const newUp = { x: 2, y: cy };
    const newDown = { x: 20, y: 4 };
    put(newUp.x, newUp.y, 'stairs_up', undefined);
    put(newDown.x, newDown.y, 'stairs_down', 'old_cistern');
    return { spawn: newSpawn, stairsDown: newDown, stairsUp: newUp, floorCoords: collectFloors() };
  }

  // =========================================================================
  // 3. SPINDLE BAZAAR — Tiered chrome-salvage plaza & highland trade terrace
  // =========================================================================
  if (settlementId === 'spindle_bazaar') {
    for (let y = 0; y < mapH; y++) {
      for (let x = 0; x < mapW; x++) {
        const border = x === 0 || y === 0 || x === mapW - 1 || y === mapH - 1;
        if (border) {
          const mat = y === 0 && x >= 10 && x <= 30 ? 'chrome' : 'stone';
          put(x, y, 'wall', undefined, mat);
        } else {
          put(x, y, 'floor');
        }
      }
    }

    // Central grand boulevard & plaza promenades
    for (let y = 8; y <= mapH - 2; y++) put(cx, y, 'floor', 'path');
    for (let x = 3; x <= mapW - 4; x++) {
      put(x, 9, 'floor', 'path');
      put(x, 13, 'floor', 'path');
    }

    // Upper Chrome Terrace: Exarch's Spire Hall (center)
    stampHut({
      x1: 14,
      y1: 2,
      x2: 26,
      y2: 7,
      doors: [[18, 7], [22, 7]],
      furniture: [[15, 3, 'shelf'], [25, 3, 'shelf'], [15, 6, 'hearth'], [25, 6, 'table']],
      wallMat: 'chrome',
      wallFeat: undefined,
    });
    tiles[idxOf(20, 4)] = { kind: 'shrine', liquid: null, glyphVariant: 0, shrineSultanIdx: 1, shrineInspected: false };
    tiles[idxOf(24, 4)].isBecomingNook = true;

    // Upper West: Salvage Foundry
    stampHut({
      x1: 3,
      y1: 2,
      x2: 11,
      y2: 7,
      doors: [[7, 7]],
      furniture: [[4, 3, 'workbench'], [5, 3, 'workbench'], [10, 3, 'shelf'], [4, 6, 'hearth']],
      wallMat: 'chrome',
      wallFeat: undefined,
    });
    tiles[idxOf(9, 4)] = { kind: 'floor', liquid: { kind: 'oil', drams: 12 }, glyphVariant: 0 };

    // Upper East: Reliquary Vault-Shop
    stampHut({
      x1: 29,
      y1: 2,
      x2: 36,
      y2: 7,
      doors: [[32, 7]],
      furniture: [[30, 3, 'shelf'], [35, 3, 'shelf'], [35, 6, 'workbench'], [30, 6, 'table']],
      wallMat: 'chrome',
      wallFeat: undefined,
    });

    // Stepped Bazaar Market Rows (two facing tiers)
    for (const sx of [11, 13, 15, 25, 27, 29]) {
      put(sx, 11, 'furniture', 'stall');
      put(sx, 15, 'furniture', 'stall');
    }

    // Central Chrome Obelisk Fountain
    for (const [px, py] of [[18, 12], [22, 12], [18, 14], [22, 14]] as Array<[number, number]>) {
      put(px, py, 'pillar');
    }
    tiles[idxOf(20, 13)] = { kind: 'floor', liquid: { kind: 'water', drams: 28 }, glyphVariant: 0 };

    // Western Salvage Shaft Plaza
    for (const [px, py] of [[5, 12], [7, 12], [5, 14], [7, 14]] as Array<[number, number]>) {
      put(px, py, 'pillar');
    }

    // Lower Caravan Hostels & Clinic
    stampHut({
      x1: 3,
      y1: 18,
      x2: 12,
      y2: 22,
      doors: [[12, 20]],
      furniture: [[4, 19, 'bed'], [4, 21, 'bed'], [10, 19, 'shelf'], [10, 21, 'hearth']],
      wallMat: 'stone',
    });
    stampHut({
      x1: 28,
      y1: 18,
      x2: 36,
      y2: 22,
      doors: [[28, 20]],
      furniture: [[35, 19, 'bed'], [35, 21, 'workbench'], [30, 19, 'table'], [30, 21, 'shelf']],
      wallMat: 'stone',
    });
    for (let x = 13; x < cx; x++) put(x, 20, 'floor', 'path');
    for (let x = cx + 1; x < 28; x++) put(x, 20, 'floor', 'path');

    // Terrace torches
    for (const [tx, ty] of [[17, 8], [23, 8], [18, 22], [22, 22], [9, 13], [31, 13]] as Array<[number, number]>) {
      if (T(tx, ty).kind === 'floor' && !T(tx, ty).liquid) put(tx, ty, 'furniture', 'torch');
    }

    const newSpawn = { x: cx, y: 21 };
    const newUp = { x: cx, y: mapH - 2 };
    const newDown = { x: 6, y: 13 };
    put(newUp.x, newUp.y, 'stairs_up', undefined);
    put(newDown.x, newDown.y, 'stairs_down', 'old_cistern');
    return { spawn: newSpawn, stairsDown: newDown, stairsUp: newUp, floorCoords: collectFloors() };
  }

  // =========================================================================
  // 4. FRONTIER VILLAGE — 3 Biome-Adapted Procedural Archetypes
  // =========================================================================
  const fBiome: FrontierOriginBiome =
    originBiome === 'kiln_ruins' || originBiome === 'fungal_marshes' ? originBiome : 'salt_dunes';

  if (fBiome === 'kiln_ruins') {
    // Reclaimed Kiln Redoubt: stone ruins, central keep, east ash-yard, west gate
    for (let y = 0; y < mapH; y++) {
      for (let x = 0; x < mapW; x++) {
        const border = x === 0 || y === 0 || x === mapW - 1 || y === mapH - 1;
        const ruinedRim =
          (x === 1 || y === 1 || x === mapW - 2 || y === mapH - 2) &&
          !(x === 1 && Math.abs(y - cy) <= 2) &&
          nextRand() < 0.55;
        put(x, y, border || ruinedRim ? 'wall' : 'floor', undefined, 'stone');
      }
    }
    for (let x = 2; x <= 35; x++) put(x, cy, 'floor', 'path');
    for (let y = 4; y <= 20; y++) put(20, y, 'floor', 'path');

    // Central Reclaimed Keep
    stampHut({
      x1: 15,
      y1: 8,
      x2: 24,
      y2: 15,
      doors: [[15, 12], [24, 12], [20, 8]],
      furniture: [[16, 9, 'hearth'], [23, 9, 'shelf'], [16, 14, 'table'], [23, 14, 'bed']],
      wallMat: 'stone',
    });
    // NE Ash-Tinker Workshop with Becoming Nook
    stampHut({
      x1: 26,
      y1: 3,
      x2: 33,
      y2: 9,
      doors: [[26, 6]],
      furniture: [[31, 4, 'workbench'], [32, 4, 'workbench'], [32, 8, 'shelf']],
      wallMat: 'chrome',
      wallFeat: undefined,
    });
    tiles[idxOf(30, 7)].isBecomingNook = true;

    // SW & SE Ruined Bunkhouses
    stampHut({
      x1: 7,
      y1: 17,
      x2: 14,
      y2: 22,
      doors: [[11, 17]],
      furniture: [[8, 18, 'bed'], [13, 21, 'hearth']],
      wallMat: 'stone',
    });
    stampHut({
      x1: 25,
      y1: 17,
      x2: 33,
      y2: 22,
      doors: [[29, 17]],
      furniture: [[32, 18, 'bed'], [26, 21, 'table']],
      wallMat: 'stone',
    });

    // NW Ruined Kiln Shrine & Cooling Cistern
    tiles[idxOf(8, 5)] = { kind: 'shrine', liquid: null, glyphVariant: 0, shrineSultanIdx: 2, shrineInspected: false };
    for (const [px, py] of [[6, 4], [10, 4], [6, 7], [10, 7]] as Array<[number, number]>) put(px, py, 'pillar');
    for (let x = 11; x <= 13; x++) {
      tiles[idxOf(x, 6)] = { kind: 'floor', liquid: { kind: 'water', drams: 20 }, glyphVariant: 0 };
    }
    for (const sx of [27, 29, 31]) put(sx, 13, 'furniture', 'stall');
    for (const [tx, ty] of [[5, 11], [5, 13], [14, 11], [25, 11]] as Array<[number, number]>) {
      if (T(tx, ty).kind === 'floor' && !T(tx, ty).liquid) put(tx, ty, 'furniture', 'torch');
    }

    const newSpawn = { x: 5, y: cy };
    const newUp = { x: 3, y: cy };
    const newDown = { x: 35, y: 6 };
    put(newUp.x, newUp.y, 'stairs_up', undefined);
    put(newDown.x, newDown.y, 'stairs_down', 'old_cistern');
    return { spawn: newSpawn, stairsDown: newDown, stairsUp: newUp, floorCoords: collectFloors() };
  }

  if (fBiome === 'fungal_marshes') {
    // Stilt-Ring Mire Hamlet: boardwalks over marsh pools, clustered huts, spore beds
    for (let y = 0; y < mapH; y++) {
      for (let x = 0; x < mapW; x++) {
        const border = x === 0 || y === 0 || x === mapW - 1 || y === mapH - 1;
        const mireEdge = (x === 1 || y === 1 || x === mapW - 2 || y === mapH - 2) && nextRand() < 0.45;
        put(x, y, border || mireEdge ? 'wall' : 'floor', border || mireEdge ? 'hedge' : undefined);
      }
    }
    // Shallow marsh pools in outer quadrants (avoiding boardwalks)
    for (const [mx, my, rx, ry] of [
      [15, 10, 3.0, 2.0],
      [28, 10, 3.2, 2.2],
      [21, 18, 3.4, 2.0],
    ] as Array<[number, number, number, number]>) {
      for (let y = Math.floor(my - ry); y <= Math.ceil(my + ry); y++) {
        for (let x = Math.floor(mx - rx); x <= Math.ceil(mx + rx); x++) {
          if (x > 2 && x < mapW - 3 && y > 2 && y < mapH - 3) {
            if (Math.hypot((x - mx) / rx, (y - my) / ry) <= 1) {
              tiles[idxOf(x, y)] = { kind: 'floor', liquid: { kind: 'water', drams: 16 }, glyphVariant: 0 };
            }
          }
        }
      }
    }
    // Boardwalk ring connecting causeways and huts
    for (let x = 6; x <= 33; x++) put(x, 14, 'floor', 'path');
    for (let y = 5; y <= 22; y++) put(6, y, 'floor', 'path');
    for (let y = 5; y <= 14; y++) put(20, y, 'floor', 'path');
    for (let y = 5; y <= 18; y++) put(33, y, 'floor', 'path');

    stampHut({
      x1: 16,
      y1: 3,
      x2: 24,
      y2: 8,
      doors: [[20, 8]],
      furniture: [[17, 4, 'bed'], [23, 4, 'hearth'], [23, 7, 'shelf']],
      wallMat: 'stone',
    });
    stampHut({
      x1: 5,
      y1: 5,
      x2: 12,
      y2: 11,
      doors: [[12, 8]],
      furniture: [[6, 6, 'workbench'], [6, 10, 'shelf'], [11, 6, 'hearth']],
      wallMat: 'stone',
    });
    stampHut({
      x1: 26,
      y1: 16,
      x2: 34,
      y2: 21,
      doors: [[26, 18]],
      furniture: [[33, 17, 'bed'], [33, 20, 'table'], [28, 20, 'shelf']],
      wallMat: 'stone',
    });

    // Spore-crop beds
    for (let y = 17; y <= 21; y++) {
      for (let x = 10; x <= 16; x++) {
        put(x, y, 'floor', y % 2 === 1 ? 'crop' : 'furrow');
      }
    }
    for (const sx of [21, 23, 25]) put(sx, 13, 'furniture', 'stall');
    tiles[idxOf(28, 5)] = { kind: 'shrine', liquid: null, glyphVariant: 0, shrineSultanIdx: 2, shrineInspected: false };
    for (const [sx, sy] of [[26, 5], [30, 5]] as Array<[number, number]>) put(sx, sy, 'furniture', 'standing_stone');
    for (const [tx, ty] of [[5, 20], [7, 20], [19, 13], [32, 13]] as Array<[number, number]>) {
      if (T(tx, ty).kind === 'floor' && !T(tx, ty).liquid) put(tx, ty, 'furniture', 'torch');
    }

    const newSpawn = { x: 6, y: 20 };
    const newUp = { x: 6, y: 22 };
    const newDown = { x: 33, y: 5 };
    put(newUp.x, newUp.y, 'stairs_up', undefined);
    put(newDown.x, newDown.y, 'stairs_down', 'old_cistern');
    return { spawn: newSpawn, stairsDown: newDown, stairsUp: newUp, floorCoords: collectFloors() };
  }

  // Default Frontier: salt_dunes Sunken Dune Oasis / Salt-Pan Camp
  for (let y = 0; y < mapH; y++) {
    for (let x = 0; x < mapW; x++) {
      const border = x === 0 || y === 0 || x === mapW - 1 || y === mapH - 1;
      const duneDrift =
        (x === 1 || y === 1 || x === mapW - 2 || y === mapH - 2) &&
        !(y === 1 && Math.abs(x - 10) <= 2) &&
        nextRand() < 0.45;
      put(x, y, border || duneDrift ? 'wall' : 'floor', undefined, 'salt');
    }
  }
  // Asymmetric western oasis spring
  for (let y = 8; y <= 14; y++) {
    for (let x = 5; x <= 12; x++) {
      if (Math.hypot((x - 8.5) / 3.3, (y - 11) / 2.4) <= 1) {
        tiles[idxOf(x, y)] = { kind: 'floor', liquid: { kind: 'water', drams: 26 }, glyphVariant: 0 };
      }
    }
  }
  for (let y = 2; y <= 18; y++) put(15, y, 'floor', 'path');
  for (let x = 10; x <= 32; x++) put(x, 12, 'floor', 'path');
  for (let x = 10; x <= 15; x++) put(x, 3, 'floor', 'path');

  // Three staggered salt-brick shelters on the east side
  stampHut({
    x1: 24,
    y1: 3,
    x2: 33,
    y2: 8,
    doors: [[28, 8]],
    furniture: [[25, 4, 'bed'], [32, 4, 'hearth'], [25, 7, 'table'], [32, 7, 'shelf']],
    wallMat: 'salt',
  });
  stampHut({
    x1: 28,
    y1: 13,
    x2: 36,
    y2: 19,
    doors: [[28, 16]],
    furniture: [[35, 14, 'workbench'], [35, 18, 'shelf'], [30, 18, 'hearth']],
    wallMat: 'salt',
  });
  stampHut({
    x1: 18,
    y1: 17,
    x2: 26,
    y2: 22,
    doors: [[22, 17]],
    furniture: [[19, 18, 'bed'], [25, 21, 'table'], [19, 21, 'shelf']],
    wallMat: 'salt',
  });

  // Central camp stalls & desert shrine
  for (const sx of [19, 21, 23]) put(sx, 13, 'furniture', 'stall');
  tiles[idxOf(8, 19)] = { kind: 'shrine', liquid: null, glyphVariant: 0, shrineSultanIdx: 2, shrineInspected: false };
  for (const [sx, sy] of [[6, 19], [10, 19], [8, 17]] as Array<[number, number]>) put(sx, sy, 'furniture', 'standing_stone');
  for (const [tx, ty] of [[9, 4], [11, 4], [14, 11], [27, 11]] as Array<[number, number]>) {
    if (T(tx, ty).kind === 'floor' && !T(tx, ty).liquid) put(tx, ty, 'furniture', 'torch');
  }

  const newSpawn = { x: 10, y: 4 };
  const newUp = { x: 10, y: 2 };
  const newDown = { x: 31, y: 21 };
  put(newUp.x, newUp.y, 'stairs_up', undefined);
  put(newDown.x, newDown.y, 'stairs_down', 'old_cistern');
  return { spawn: newSpawn, stairsDown: newDown, stairsUp: newUp, floorCoords: collectFloors() };
}
