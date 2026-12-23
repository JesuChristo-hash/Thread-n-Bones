/**
 * Arts (Phase 2 quirk, batch 4): a handful of powerful skills that no skill point buys. Each is known to one
 * master in one town, who teaches it only to a water-sib the Guild (and sometimes another faction) thinks
 * well of, and only after a trial: deeds done after the master asks for them. Pure: no engine import at
 * runtime, no RNG.
 *
 * Every rule written here is a rule the engine applies (see hasArt in tobEngine): change both together.
 */
import type { NonPlayerFactionId } from './tobFactions';

export type ArtId = 'dry_fast' | 'rustless_hand' | 'salt_road' | 'stanching' | 'brine_ward';

/** What a trial counts: deeds done after the trial is set. */
export type ArtDeed = 'town_contracts' | 'deliveries' | 'water_bonds' | 'feud_aid';

export interface ArtDef {
  id: ArtId;
  name: string;
  /** The rule, as the pilgrim reads it. */
  rule: string;
  /** The master: a town, and in it a named person or that town's elder. */
  teacher: { settlement: string; name?: string; elder?: boolean };
  /** Standing the master asks for before setting the trial, and again before teaching. */
  standing: Array<{ faction: NonPlayerFactionId; min: number }>;
  /** Standing the lesson itself costs, taken from the master's own people. */
  price: number;
  trial: { deed: ArtDeed; count: number; ask: string };
  /** What the master says of the art. */
  quote: string;
}

export const ARTS: readonly ArtDef[] = [
  {
    id: 'dry_fast',
    name: 'The Dry Fast',
    rule: 'Your thirst runs at three fifths of its pace.',
    teacher: { settlement: 'oakhaven', name: 'Elder Mehmed' },
    standing: [{ faction: 'merchants', min: 250 }],
    price: 100,
    trial: { deed: 'town_contracts', count: 3, ask: 'Do three pieces of work for the folk of this cistern.' },
    quote: 'The cistern keeps what it is given. So can a body, if it is taught to stop asking.',
  },
  {
    id: 'rustless_hand',
    name: 'Rustless Hand',
    rule: 'Nothing you wear or wield ever rusts, and every melee blow lands at +1 to hit and +1 PV.',
    teacher: { settlement: 'spindle_bazaar', elder: true },
    standing: [
      { faction: 'merchants', min: 200 },
      { faction: 'chrome_zealots', min: 0 },
    ],
    price: 120,
    trial: { deed: 'town_contracts', count: 2, ask: 'Do two pieces of work for the Bazaar.' },
    quote: 'The Templars taught me this before they taught me to hate them. They will want to know you are no enemy of theirs.',
  },
  {
    id: 'salt_road',
    name: 'Salt-Road Stride',
    rule: 'You never lose the road on the overworld, and you move 15 faster.',
    teacher: { settlement: 'salt_well', name: 'Caravan-Master Halim' },
    standing: [{ faction: 'merchants', min: 200 }],
    price: 100,
    trial: { deed: 'deliveries', count: 2, ask: 'Carry two parcels to where they are going.' },
    quote: 'A drover who gets lost is a drover who gets eaten. Walk my roads for me first.',
  },
  {
    id: 'stanching',
    name: 'Stanching Hands',
    rule: 'Your maximum HP rises by 10, and a bleeding wound closes after a single turn.',
    teacher: { settlement: 'spindle_bazaar', name: 'Physicker Lin-4' },
    standing: [{ faction: 'merchants', min: 200 }],
    price: 100,
    trial: { deed: 'water_bonds', count: 2, ask: 'Share water with two more living things. Hands that close wounds should know whose blood they hold.' },
    quote: 'The body wants to keep its water. I only show it how.',
  },
  {
    id: 'brine_ward',
    name: 'Brine Ward',
    rule: 'You stand harder: +2 AV and +2 DV.',
    teacher: { settlement: 'frontier_village', elder: true },
    standing: [{ faction: 'merchants', min: 300 }],
    price: 150,
    trial: { deed: 'feud_aid', count: 20, ask: 'Find a feud under the salt and take a side in it, until those you stood with owe you twenty standing.' },
    quote: 'Our wardens learned this holding the gate. You learn it by standing somewhere it costs you.',
  },
];

export const ART_IDS = ARTS.map((a) => a.id);

export function getArt(id: string): ArtDef | undefined {
  return ARTS.find((a) => a.id === id);
}

/** The arts this person teaches, given the town they stand in and whether they are its elder. */
export function getArtsTaughtBy(settlement: string | undefined, name: string, isElder: boolean): ArtDef[] {
  if (!settlement) return [];
  return ARTS.filter((a) => a.teacher.settlement === settlement && (a.teacher.name ? a.teacher.name === name : Boolean(a.teacher.elder && isElder)));
}

/** The first standing an art asks for that the pilgrim lacks, as a short bar, or null. */
export function getArtStandingBar(art: ArtDef, rep: Partial<Record<string, number>>, label: (f: NonPlayerFactionId) => string): string | null {
  for (const s of art.standing) {
    if ((rep[s.faction] ?? 0) < s.min) return `Needs ${label(s.faction)} ${s.min >= 0 ? '+' : ''}${s.min}`;
  }
  return null;
}
