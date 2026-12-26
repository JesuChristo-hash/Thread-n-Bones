/**
 * Authored side quests: words, staggered depths, fork rewards, and unique item factories.
 * Pure: no engine import, no RNG, no `nextId`.
 */
import type { NonPlayerFactionId } from './tobFactions';

export type SideQuestId = 'quiet_loom' | 'flat_tone_cistern' | 'glass_eyes' | 'unmarked_crossing';

export type SideQuestOutcome = 'sefa' | 'yael' | 'basha' | 'vex' | 'miri' | 'lin4' | 'mayor' | 'nima';

export interface SideQuestRecord {
  resolved?: SideQuestOutcome;
  deadNpcs?: string[];
}

export interface SidePerks {
  saltWellFreeService?: boolean;
  farShoreFreeRest?: boolean;
}

export const SIDE_QUEST_ORDER: readonly SideQuestId[] = [
  'quiet_loom',
  'flat_tone_cistern',
  'glass_eyes',
  'unmarked_crossing',
];

export const ANTI_LOCK_EXTRA_TURNS = 1;
export const EXILE_COMPASS_WAYFINDING = 2;
export const BRINE_CANTEEN_CAPACITY = 16;
export const FAR_SHORE_REFILL_FLOOR = 30;

export interface SideQuestRewardSpec {
  outcome: SideQuestOutcome;
  turnInLabel: string;
  turnInNote: string;
  quote: string;
  drams?: number;
  xp?: number;
  bits?: number;
  rep?: Partial<Record<NonPlayerFactionId, number>>;
  freeBlueprint?: boolean;
  saltWellFreeService?: boolean;
  farShoreFreeRest?: boolean;
  bonusConsumables?: readonly string[];
  uniqueItem?:
    | 'mycelial_reed_mantle'
    | 'wire_loom_cloak'
    | 'brine_proof_canteen'
    | 'heliograph_monocle'
    | 'anti_lock_prism'
    | 'exile_way_compass'
    | 'chrome_inlaid_signet';
}

export interface SideQuestMeta {
  id: SideQuestId;
  title: string;
  depth: number;
  surfaceCairn?: boolean;
  biomes: readonly string[];
  farShoreOnly?: boolean;
  giver: string | 'far_shore_mayor';
  giverTown: string;
  counter: string;
  counterTown: string;
  itemId: string;
  itemName: string;
  itemDescription: string;
  itemColor: string;
  offerLabel: string;
  offerNote: string;
  offerQuote: string;
  huntTask: (placeName: string, depth: number) => string;
  outcomes: readonly [SideQuestRewardSpec, SideQuestRewardSpec];
  guardName: string;
  guardBase: string;
  guardColor: string;
  guardCarried?: boolean;
  containerKind?: 'locker' | 'urn' | 'chest';
}

export const SIDE_QUEST_REWARDS: Record<SideQuestOutcome, SideQuestRewardSpec> = {
  sefa: {
    outcome: 'sefa',
    turnInLabel: 'Leave the loom rooted for Sefa',
    turnInNote: '+75 Spore Hive, +30 Guild, Reed Mantle',
    quote: 'Good. We only cut what the marsh lets go. Wrap this across your shoulders—the reeds breathe clean.',
    xp: 220,
    rep: { hive: 75, merchants: 30 },
    uniqueItem: 'mycelial_reed_mantle',
  },
  yael: {
    outcome: 'yael',
    turnInLabel: 'Hand the relay core to Yael',
    turnInNote: '+12 bits, schematic, Wire-Loom Cloak, -50 Hive',
    quote: 'Copper woven through living tissue. Crude, brilliant, and ours now. Take the cloak—it filters the worst of the rot.',
    xp: 220,
    bits: 12,
    rep: { hive: -50 },
    freeBlueprint: true,
    uniqueItem: 'wire_loom_cloak',
  },
  basha: {
    outcome: 'basha',
    turnInLabel: 'Seal the siphon for Basha',
    turnInNote: '+60 Guild, free Salt-Well care, Brine-Proof Canteen',
    quote: 'Then Salt-Well drinks straight again. My basin and the tinker’s scour-stone are yours for nothing, pilgrim. Take this canteen—it leaves the salt behind.',
    xp: 260,
    rep: { merchants: 60 },
    saltWellFreeService: true,
    uniqueItem: 'brine_proof_canteen',
  },
  vex: {
    outcome: 'vex',
    turnInLabel: 'Sell the stamped valve to Vex',
    turnInNote: '+120 dr, +60 Templars, -40 Guild',
    quote: 'Bazaar brass with a magistrate’s stamp. I would rather own it than have it found in a dry well. Keep your voice down and your canteen full.',
    drams: 120,
    xp: 260,
    rep: { chrome_zealots: 60, merchants: -40 },
  },
  miri: {
    outcome: 'miri',
    turnInLabel: 'Deliver the prisms to Miri',
    turnInNote: '+70 dr, +50 Guild, Heliograph Monocle',
    quote: 'Uncut steppe glass! Three days on the wheel and the Spire will blink from ridge to ridge. Wear this one—I ground it for eyes that travel far.',
    drams: 70,
    xp: 320,
    rep: { merchants: 50 },
    uniqueItem: 'heliograph_monocle',
  },
  lin4: {
    outcome: 'lin4',
    turnInLabel: 'Let Lin-4 etch the targeting lenses',
    turnInNote: '+60 Automata, Anti-Lock Prism, tonics',
    quote: 'Those are not storm-glass. They were ground to lock Swarm Racks onto living heat. Scorched blind now—and the ledger notices who spares it trouble.',
    xp: 320,
    rep: { robots: 60 },
    bonusConsumables: ['Cortex Grounding Ampoule', 'Cortex Grounding Ampoule', 'Ubernostrum Injector'],
    uniqueItem: 'anti_lock_prism',
  },
  mayor: {
    outcome: 'mayor',
    turnInLabel: 'Return the Boundary Charter',
    turnInNote: '+60 Guild, free rest/refill, Way-Compass',
    quote: 'Ink still holds. As long as our mark stands on the eastern shore, no Bazaar charter wipes us off the cistern. Rest and fill your skins here for nothing.',
    xp: 300,
    rep: { merchants: 60 },
    farShoreFreeRest: true,
    uniqueItem: 'exile_way_compass',
  },
  nima: {
    outcome: 'nima',
    turnInLabel: 'Hand the Charter to Exarch Nima',
    turnInNote: '+140 dr, +90 Templars, -60 Guild, Signet',
    quote: 'Old claims rot the water-rights of living towns. You did the Spindle a clean turn. Wear this signet—the highland gates remember.',
    drams: 140,
    xp: 300,
    rep: { chrome_zealots: 90, merchants: -60 },
    uniqueItem: 'chrome_inlaid_signet',
  },
};

export const SIDE_QUEST_META: Record<SideQuestId, SideQuestMeta> = {
  quiet_loom: {
    id: 'quiet_loom',
    title: 'The Quiet Loom',
    depth: 1,
    biomes: ['fungal_marshes'],
    giver: 'Sefa the Basket-Weaver',
    giverTown: 'Oakhaven Cistern',
    counter: 'Tinker-Adept Yael',
    counterTown: 'Oakhaven Cistern',
    itemId: 'sq-quiet-loom-core',
    itemName: 'Live Relay Core',
    itemDescription: 'A pre-collapse brass relay braided tight with living marsh-reed wire. It hums faintly when held near spore-dust.',
    itemColor: '#5eead4',
    offerLabel: 'Ask about the copper reeds',
    offerNote: 'side quest · Fungal Marshes -1',
    offerQuote: 'The reeds out in the Fungal Marshes have started growing copper wire down their spines. My basket knives chip on them. One stratum down sits an old iron locker where the thread begins—bring back the relay core, or let Yael strip it if you trust the bench more than the marsh.',
    huntTask: (placeName, depth) =>
      `Search Stratum -${depth} beneath ${placeName} for the Live Relay Core inside the old locker.`,
    outcomes: [SIDE_QUEST_REWARDS.sefa, SIDE_QUEST_REWARDS.yael],
    guardName: 'Spore-Stalker Guard (Mycelial Stalker)',
    guardBase: 'Mycelial Stalker',
    guardColor: '#a3e635',
    containerKind: 'locker',
  },
  flat_tone_cistern: {
    id: 'flat_tone_cistern',
    title: 'The Flat-Tone Cistern',
    depth: 2,
    biomes: ['brine_reef', 'salt_canyons'],
    giver: 'Well-Tender Basha',
    giverTown: 'Salt-Well Outpost',
    counter: 'Chrome-Broker Vex',
    counterTown: 'Spindle Bazaar',
    itemId: 'sq-flat-tone-valve',
    itemName: 'Stamped Siphon Valve',
    itemDescription: 'Heavy brass gate-valve stamped with a blurred Spindle Bazaar seal. Someone has been bleeding Salt-Well’s aquifer through it.',
    itemColor: '#38bdf8',
    offerLabel: 'Ask why the well rings flat',
    offerNote: 'side quest · Reef/Canyon -2',
    offerQuote: 'Strike our standpipe at dawn and it rings flat, like the vein beneath us is half-empty. Two strata down under the brine country a siphoner has fitted a stamped valve to our feeder line. Bring me that valve—or carry it up to Chrome-Broker Vex in Spindle Bazaar, if you would rather be paid for silence.',
    huntTask: (placeName, depth) =>
      `Reach Stratum -${depth} beneath ${placeName} and recover the Stamped Siphon Valve carried by the Cistern Siphoner (lift, beguile, or slay).`,
    outcomes: [SIDE_QUEST_REWARDS.basha, SIDE_QUEST_REWARDS.vex],
    guardName: 'Cistern Siphoner (Saltback Zealot)',
    guardBase: 'Saltback Zealot',
    guardColor: '#fbbf24',
    guardCarried: true,
  },
  glass_eyes: {
    id: 'glass_eyes',
    title: 'Glass Eyes of the Spindle',
    depth: 3,
    biomes: ['glass_steppe', 'kiln_ruins'],
    giver: 'Lens-Grinder Miri',
    giverTown: 'Spindle Bazaar',
    counter: 'Physicker Lin-4',
    counterTown: 'Spindle Bazaar',
    itemId: 'sq-glass-eyes-prisms',
    itemName: 'Eater Optical Prisms',
    itemDescription: 'Three facets of dark leaded glass that catch heat better than daylight. They hum whenever chrome moves nearby.',
    itemColor: '#c084fc',
    offerLabel: 'Ask about the storm heliograph',
    offerNote: 'side quest · Steppe/Kiln -3',
    offerQuote: 'I need three uncut steppe prisms to rebuild the mountain heliograph. A sealed urn holds them three strata beneath the vitrified flats. Bring them back to my bench—though Physicker Lin-4 keeps warning they were never made for sunlight.',
    huntTask: (placeName, depth) =>
      `Descend to Stratum -${depth} beneath ${placeName} and claim the Eater Optical Prisms from the sealed urn.`,
    outcomes: [SIDE_QUEST_REWARDS.miri, SIDE_QUEST_REWARDS.lin4],
    guardName: 'Lens-Warden (Salvage Automaton)',
    guardBase: 'Salvage Automaton',
    guardColor: '#67e8f9',
    containerKind: 'urn',
  },
  unmarked_crossing: {
    id: 'unmarked_crossing',
    title: 'The Unmarked Crossing',
    depth: 2,
    surfaceCairn: true,
    biomes: ['salt_dunes', 'kiln_ruins', 'fungal_marshes'],
    farShoreOnly: true,
    giver: 'far_shore_mayor',
    giverTown: 'the Far Shore hamlet',
    counter: 'Exarch Nima of Spindle',
    counterTown: 'Spindle Bazaar',
    itemId: 'sq-unmarked-crossing-charter',
    itemName: 'Boundary Charter',
    itemDescription: 'Water-stained vellum sealed in bone wax, naming the eastern hamlet’s oldest cistern rights.',
    itemColor: '#fde047',
    offerLabel: 'Ask about the buried charter',
    offerNote: 'side quest · Far Shore -2',
    offerQuote: 'Out on the eastern flats a scout party from Spindle is hunting our old Boundary Charter. The cairn on the surface hides the shaft down; two strata below sits the iron box itself. Bring the charter home to us—or sell our shore out to Exarch Nima in Spindle Bazaar.',
    huntTask: (placeName, depth) =>
      `Cross the Far Shore to ${placeName}, descend via the surface cairn to Stratum -${depth}, and recover the Boundary Charter.`,
    outcomes: [SIDE_QUEST_REWARDS.mayor, SIDE_QUEST_REWARDS.nima],
    guardName: 'Charter-Hunter (Chrome Templar Squire)',
    guardBase: 'Chrome Templar Squire',
    guardColor: '#fde047',
    containerKind: 'chest',
  },
};

export interface SideRewardItemShape {
  id: string;
  name: string;
  kind: 'armor' | 'waterskin' | 'relic';
  slot?: 'back' | 'face' | 'arm';
  glyph: string;
  color: string;
  weight: number;
  valueDrams: number;
  av?: number;
  dv?: number;
  maBonus?: number;
  intBonus?: number;
  wilBonus?: number;
  egoBonus?: number;
  fovBonus?: number;
  respirator?: boolean;
  antiLock?: boolean;
  wayfinding?: number;
  vesselKind?: 'waterskin';
  liquidKind?: 'water' | null;
  liquidDrams?: number;
  liquidCapacity?: number;
  brineProof?: boolean;
  description: string;
}

export function buildSideRewardItem(
  key: NonNullable<SideQuestRewardSpec['uniqueItem']>,
  id: string
): SideRewardItemShape {
  switch (key) {
    case 'mycelial_reed_mantle':
      return {
        id,
        name: 'Mycelial Reed Mantle',
        kind: 'armor',
        slot: 'back',
        glyph: '[',
        color: '#a3e635',
        weight: 2,
        valueDrams: 110,
        av: 1,
        wilBonus: 2,
        respirator: true,
        description: 'Woven marsh-reed cloak threaded with living mycelium (+1 AV, +2 WIL, Respirator).',
      };
    case 'wire_loom_cloak':
      return {
        id,
        name: 'Wire-Loom Cloak',
        kind: 'armor',
        slot: 'back',
        glyph: '[',
        color: '#5eead4',
        weight: 3,
        valueDrams: 115,
        av: 2,
        dv: 1,
        respirator: true,
        description: 'Dense reed-and-copper weave stripped from an old relay trunk (+2 AV, +1 DV, Respirator).',
      };
    case 'brine_proof_canteen':
      return {
        id,
        name: 'Brine-Proof Canteen',
        kind: 'waterskin',
        vesselKind: 'waterskin',
        glyph: '~',
        color: '#38bdf8',
        weight: 1.5,
        valueDrams: 140,
        liquidKind: null,
        liquidDrams: 0,
        liquidCapacity: BRINE_CANTEEN_CAPACITY,
        brineProof: true,
        description: `Salt-Well leather canteen lined with charcoal silt-screens (${BRINE_CANTEEN_CAPACITY} drams). Brackish water drinks clean from it with no Salt-Palsy risk; acid still eats it.`,
      };
    case 'heliograph_monocle':
      return {
        id,
        name: 'Heliograph Monocle',
        kind: 'armor',
        slot: 'face',
        glyph: 'o',
        color: '#fde68a',
        weight: 0.5,
        valueDrams: 160,
        fovBonus: 2,
        intBonus: 1,
        description: 'Steppe-glass lens ground on Miri’s wheel (+2 FOV, +1 INT).',
      };
    case 'anti_lock_prism':
      return {
        id,
        name: 'Anti-Lock Prism',
        kind: 'armor',
        slot: 'face',
        glyph: '◊',
        color: '#c084fc',
        weight: 0.5,
        valueDrams: 175,
        maBonus: 2,
        antiLock: true,
        description: `Scorched Eater targeting lens worn over the brow (+2 MA, +${ANTI_LOCK_EXTRA_TURNS} turn warning against Chrome Pyramid Swarm Racks).`,
      };
    case 'exile_way_compass':
      return {
        id,
        name: 'Exile’s Way-Compass',
        kind: 'relic',
        glyph: '*',
        color: '#fde047',
        weight: 0.5,
        valueDrams: 130,
        wayfinding: EXILE_COMPASS_WAYFINDING,
        description: `Bone-ringed sun compass from the Far Shore. Works from your pack (+${EXILE_COMPASS_WAYFINDING} wayfinding against getting lost).`,
      };
    case 'chrome_inlaid_signet':
      return {
        id,
        name: 'Chrome-Inlaid Signet',
        kind: 'armor',
        slot: 'arm',
        glyph: '=',
        color: '#e2e8f0',
        weight: 0.5,
        valueDrams: 165,
        egoBonus: 2,
        maBonus: 1,
        description: 'Highland chrome bracer stamped with Exarch Nima’s seal (+2 EGO, +1 MA).',
      };
  }
}
