/**
 * Phase 21: the road kit (pure, no engine imports).
 *
 * What a new pilgrim should own before a long road, which wares every settlement must keep on a shelf so
 * that it can be bought, and the words that teach it. The journal, the townsfolk and the shops all read
 * from here, so the advice can never name something the town does not sell.
 */

export type RoadKitId = 'armor' | 'gun' | 'healing' | 'light' | 'recall';

/** The kit stops being shown once a pilgrim has outgrown it. */
export const ROAD_KIT_MAX_LEVEL = 5;
/** Armour at which early claws and teeth mostly skate off. */
export const ROAD_KIT_AV = 6;
export const ROAD_KIT_HEALS = 2;

export interface RoadKitFacts {
  av: number;
  /** Shots ready for the best slug or energy gun carried; -1 with no such gun. */
  gunShots: number;
  heals: number;
  hasLight: boolean;
  hasRecall: boolean;
}

export interface RoadKitStep {
  id: RoadKitId;
  label: string;
  /** How it stands now, short enough for one line. */
  status: string;
  done: boolean;
}

export function getRoadKitSteps(f: RoadKitFacts): RoadKitStep[] {
  return [
    { id: 'armor', label: `Wear ${ROAD_KIT_AV} armour`, status: `AV ${f.av}/${ROAD_KIT_AV}`, done: f.av >= ROAD_KIT_AV },
    {
      id: 'gun',
      label: 'Carry a loaded gun for armoured foes',
      status: f.gunShots < 0 ? 'no gun' : f.gunShots === 0 ? 'no shots' : `${f.gunShots} shots`,
      done: f.gunShots > 0,
    },
    {
      id: 'healing',
      label: `Keep ${ROAD_KIT_HEALS} healing draughts`,
      status: `${Math.min(f.heals, 99)}/${ROAD_KIT_HEALS}`,
      done: f.heals >= ROAD_KIT_HEALS,
    },
    { id: 'light', label: 'Own a light for the night', status: f.hasLight ? 'have it' : 'none', done: f.hasLight },
    { id: 'recall', label: 'Carry a way home', status: f.hasRecall ? 'have it' : 'none', done: f.hasRecall },
  ];
}

/** The parts of an item these rules look at. */
export interface KitWare {
  name: string;
  kind: string;
  slot?: string;
  av?: number;
  valueDrams: number;
  ammoKind?: string;
  tonicKind?: string;
  ingredientKind?: string;
  lightSource?: boolean;
  recoilerKind?: string;
  unidentified?: boolean;
}

export interface TownEssential {
  /** Which part of the kit it serves. */
  kit: RoadKitId;
  /** What to stock when no shelf in town has anything that will do. */
  stock: string;
  /** Trades most likely to carry it, best first. */
  trades: string[];
  fits: (w: KitWare) => boolean;
}

const cheapArmor = (slot: string) => (w: KitWare): boolean =>
  !w.unidentified && w.kind === 'armor' && w.slot === slot && (w.av ?? 0) >= 1 && w.valueDrams <= 20;

/** One of each is always for sale somewhere in a settlement. Four plates at about 57 drams take anyone to 6 AV. */
export const TOWN_ESSENTIALS: TownEssential[] = [
  { kit: 'armor', stock: 'Skullcap Helm', trades: ['armor', 'balanced', 'arms'], fits: cheapArmor('head') },
  { kit: 'armor', stock: 'Bone Visor', trades: ['armor', 'provisions', 'balanced'], fits: cheapArmor('face') },
  { kit: 'armor', stock: 'Hide Boots', trades: ['armor', 'provisions', 'balanced'], fits: cheapArmor('feet') },
  { kit: 'armor', stock: 'Buckler of Ribs', trades: ['armor', 'balanced', 'arms'], fits: cheapArmor('arm') },
  {
    kit: 'gun',
    stock: 'Scrap Pistol',
    trades: ['arms', 'tinker', 'balanced'],
    fits: (w) => !w.unidentified && w.slot === 'missile' && w.ammoKind === 'slug' && w.valueDrams <= 36,
  },
  { kit: 'healing', stock: 'Salve Injector', trades: ['apothecary', 'provisions', 'balanced'], fits: (w) => w.tonicKind === 'salve' },
  { kit: 'light', stock: 'Brinefat Lamp', trades: ['provisions', 'tinker', 'balanced'], fits: (w) => Boolean(w.lightSource) },
];

/** What still has to be put on a shelf, given everything the town sells. */
export function getMissingEssentials(wares: readonly KitWare[]): TownEssential[] {
  return TOWN_ESSENTIALS.filter((e) => !wares.some(e.fits));
}

/** The best of these traders to carry an essential: the first trade it names that is present, else anyone. */
export function pickEssentialSeller<T extends { merchantSpecialty?: string }>(e: TownEssential, sellers: readonly T[]): T | undefined {
  for (const trade of e.trades) {
    const hit = sellers.find((s) => (s.merchantSpecialty ?? 'balanced') === trade);
    if (hit) return hit;
  }
  return sellers[0];
}

/** Something a trader in this town has that would fill a gap in the kit. */
export interface KitOffer {
  seller: string;
  item: string;
  cost: number;
}

const KIT_WORDS: Record<RoadKitId, (offer?: KitOffer) => string> = {
  armor: (o) =>
    `Count your plate before you count your blades. At six, most teeth out there skid.${o ? ` ${o.seller} has a ${o.item} for ${o.cost} drams.` : ''}`,
  gun: (o) =>
    `Steel skips off a shell. A slug does not. Carry a gun, and keep its lead for the thick-skinned ones.${o ? ` ${o.seller} will part with a ${o.item} for ${o.cost}.` : ''}`,
  healing: (o) => `Two draughts in the pack: one to live, and one to walk home.${o ? ` ${o.seller} has a ${o.item} for ${o.cost} drams.` : ''}`,
  light: (o) => `What hunts at night sees you first, unless you carry a flame.${o ? ` ${o.seller} has a ${o.item}, ${o.cost} drams.` : ''}`,
  recall: (o) => `Never go farther than you can come back from.${o ? ` ${o.seller} keeps an ${o.item} for ${o.cost} drams. Save up for it.` : ''}`,
};

/** Habits no shop can sell. Each one is true of the rules as they stand. */
export const ROAD_HABITS: string[] = [
  'Look at a thing before you hit it (L). If it says Deadly, it was not boasting. Walk away.',
  'Outmatched? Put a wall between you and it. A hunter only goes to where it last saw you.',
  'Cross the sands by day and keep to their edges, with other country in sight. People who cut through the middle in the dark go missing.',
];

/**
 * What a townsperson tells a new pilgrim. `turn` is the speaker's place among those who give advice here,
 * so no two of them say the same thing: first what the kit still lacks, then the habits.
 */
export function getRoadAdvice(steps: readonly RoadKitStep[], offers: Partial<Record<RoadKitId, KitOffer>>, turn: number): string {
  const lines = [
    ...steps.filter((s) => !s.done).map((s) => KIT_WORDS[s.id](offers[s.id])),
    ...ROAD_HABITS,
  ];
  return lines[turn % lines.length];
}
