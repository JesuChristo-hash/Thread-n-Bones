/**
 * What a wound can carry, and the foul air shut up underground. Pure: no engine import, no RNG.
 *
 * Every number the player is told about these comes from here, so the words and the rules cannot drift apart.
 */
import { unwrapActorBaseName } from './tobActorSprites';
import { CONDITION_DEFS, type ConditionId } from './tobBody';
import type { GasKind } from './tobMatter';
import type { AttrKey } from './tobWildcards';

export interface WoundTaint {
  condition?: ConditionId;
  drain?: AttrKey;
  /** Chance per wound before Toughness has its say. */
  chance: number;
  /** What the log says when it takes. */
  line: string;
}

/** Creatures whose wounds leave something behind in the pilgrim. A named or legendary one counts as its base. */
export const WOUND_TAINT: Record<string, WoundTaint> = {
  'Saltback Zealot': { condition: 'salt_palsy', chance: 0.25, line: 'Salt from its hide grinds into the cut.' },
  'Zealot Acolyte': { condition: 'salt_palsy', chance: 0.35, line: 'Hot salt spills from the censer into the cut.' },
  'Brine Crab': { condition: 'salt_palsy', chance: 0.35, line: 'The claw leaves brine in the cut.' },
  'Kiln Penitent': { condition: 'ash_lung', chance: 0.45, line: 'It breathes a mouthful of kiln-ash in your face.' },
  'Tile-Sweeper': { condition: 'ash_lung', chance: 0.35, line: 'Its brushes throw up a cloud of old ash.' },
  'Salvage Automaton': { condition: 'ash_lung', chance: 0.3, line: 'Its vents cough old soot over you as it lands the blow.' },
  'Rib Crawler': { drain: 'agi', chance: 0.25, line: 'It drinks from the bone.' },
  'Ossuary Hound': { drain: 'str', chance: 0.2, line: 'Its teeth find marrow.' },
  'Strata Amalgam': { drain: 'tou', chance: 0.3, line: 'Something in you goes to join the rest of it.' },
  'Mycelial Stalker': { condition: 'glowcrust', chance: 0.3, line: 'Mycelial filaments dust the wound with luminous spores.' },
};

/** The Look card's warning about what this creature leaves behind, or ''. */
export function getWoundNote(name: string): string {
  const base = unwrapActorBaseName(name);
  if (base === 'Spore Puffer') return 'puffs Glowcrust spores and bursts into poison gas when it dies';
  const t = WOUND_TAINT[base];
  if (!t) return '';
  return t.condition ? `its wounds can leave ${CONDITION_DEFS[t.condition].name}` : `its wounds can drain ${t.drain!.toUpperCase()}`;
}

/** The wound is already open: Toughness can cut a carrier's odds to this share, no further. */
export const WOUND_TOUGHNESS_FLOOR = 0.5;
/** A creature's bite never drains one attribute past this. */
export const WOUND_DRAIN_MAX = 3;
/** Chance that a dram of raw brackish water leaves Salt-Palsy behind. */
export const BRINE_PALSY_CHANCE = 0.06;
/** Chance that a tile burning out beside the pilgrim leaves Ash-Lung behind. */
export const SMOKE_ASH_CHANCE = 0.05;

/** One sealed vault in this many was sealed with sleep gas in it. */
export const VAULT_GAS_ODDS = 3;
/** One stone wall in this many, from FIREDAMP_MIN_DEPTH down, has firedamp behind it. */
export const FIREDAMP_ODDS = 8;
export const FIREDAMP_MIN_DEPTH = 2;

/** How far each cloud reaches from where it is let out (steps over open ground), and how long it hangs. */
export const CLOUDS = {
  vault: { kind: 'sleep', radius: 2, turns: 6 },
  firedamp: { kind: 'flammable', radius: 2, turns: 14 },
  puffer: { kind: 'poison', radius: 1, turns: 4 },
} as const satisfies Record<string, { kind: GasKind; radius: number; turns: number }>;

export const SLEEP_GAS_SAVE = 14;
export const SLEEP_GAS_STUN = 2;
export const POISON_GAS_DAMAGE = 2;
export const POISON_GAS_TURNS = 3;

/** The Look card's line for each gas. */
export const GAS_LOOK: Record<GasKind, string> = {
  corrosive: 'Eats flesh and rusts metal. A respirator halves it.',
  sleep: `A Toughness save each turn or lose ${SLEEP_GAS_STUN} turns. A respirator keeps it out.`,
  poison: `-${POISON_GAS_DAMAGE} HP a turn, and poison. A respirator keeps it out.`,
  flammable: 'Harmless to breathe. Any flame lights all of it.',
};

const MACHINE_LUNGS: ReadonlySet<string> = new Set(['robots', 'oozes', 'undead']);

/** Whether a creature of this faction has lungs for the gas at all. The hive breathes its own spores. */
export function breathesGas(faction: string, kind: GasKind): boolean {
  if (kind === 'corrosive') return true;
  if (kind === 'flammable' || MACHINE_LUNGS.has(faction)) return false;
  return !(kind === 'poison' && faction === 'hive');
}
