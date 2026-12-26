/**
 * Step 3B: The Body & Build Spikes — unified conditions, wearable limb-slot fungus,
 * soft turn-derived hunger, and Rapid Advancement (pure, no runtime engine imports, no RNG).
 */
import type { DynamicBodyPartLike, DynamicItemLike } from './tobBuilds';

export type ConditionId = 'glotrot' | 'glowcrust' | 'salt_palsy' | 'ash_lung';

export interface ActorCondition {
  id: ConditionId;
  stage: 'onset' | 'active';
  startedTurn: number;
  limbId?: string;
}

export type HungerState = 'sated' | 'hungry' | 'famished';

export const CONDITION_ONSET_TURNS = 120;
export const FUNGUS_AV = 2;
export const FUNGUS_DV = -1;
export const FUNGUS_HIVE_REP = 150;
export const SPORE_PUFFER_GLOWCRUST_CHANCE = 0.25;
export const HUNGER_HUNGRY_TURNS = 400;
export const HUNGER_FAMISHED_TURNS = 900;
export const RAPID_ADVANCE_FIRST = 5;
export const RAPID_ADVANCE_EVERY = 10;
export const RAPID_ADVANCE_BONUS = 3;
/** Most ranks Mutation Points can buy in one mutation. Ranks from a surge come on top. */
export const BOUGHT_RANK_MAX = 5;
export const ASH_LUNG_THIRST_MULT = 1.25;

export const CONDITION_DEFS: Record<
  ConditionId,
  { id: ConditionId; name: string; onsetLine: string; activeLine: string; cureHint: string }
> = {
  glotrot: {
    id: 'glotrot',
    name: 'Glotrot',
    onsetLine: 'A sour metallic taste settles on your tongue (Glotrot onset).',
    activeLine: 'Your throat blisters and blackens—Glotrot has taken hold!',
    cureHint: 'Drink a Corpus Draught, or show a water-priest your tongue.',
  },
  glowcrust: {
    id: 'glowcrust',
    name: 'Glowcrust',
    onsetLine: 'Pale, luminous spores prickle beneath your skin (Glowcrust onset).',
    activeLine: 'A luminous fungal crust erupts across your limb—Glowcrust has rooted!',
    cureHint: 'Purge with a Corpus Draught or a physicker.',
  },
  salt_palsy: {
    id: 'salt_palsy',
    name: 'Salt-Palsy',
    onsetLine: 'Fine salt-crystals stiffen your joints (Salt-Palsy onset).',
    activeLine: 'Salt-Palsy locks your tendons (-2 AGI)!',
    cureHint: 'Warm yourself with Hearth-Warmed Broth at a campfire, or drink a Corpus Draught.',
  },
  ash_lung: {
    id: 'ash_lung',
    name: 'Ash-Lung',
    onsetLine: 'Dry kiln-ash coats your windpipe (Ash-Lung onset).',
    activeLine: 'Ash-Lung rasps in your chest (-2 TOU, +25% thirst)!',
    cureHint: 'Brew a campfire meal with Glow-Cap Fungus or Witchwood Bark, or drink a Corpus Draught.',
  },
};

export interface ConditionActorLike {
  conditions?: ActorCondition[];
  glotrot?: boolean;
  glowcrust?: boolean;
}

/** Checks whether an actor currently carries a condition (optionally at a specific stage). */
export function hasCondition(
  actor: ConditionActorLike,
  id: ConditionId,
  stage?: 'onset' | 'active'
): boolean {
  if (actor.conditions && actor.conditions.length > 0) {
    return actor.conditions.some((c) => c.id === id && (!stage || c.stage === stage));
  }
  if (stage === 'onset') return false;
  if (id === 'glotrot') return Boolean(actor.glotrot);
  if (id === 'glowcrust') return Boolean(actor.glowcrust);
  return false;
}

/** Mirrors glotrot and glowcrust legacy boolean flags from `actor.conditions`. */
export function syncLegacyConditionFlags(actor: ConditionActorLike): void {
  const list = actor.conditions ?? [];
  actor.glotrot = list.some((c) => c.id === 'glotrot');
  actor.glowcrust = list.some((c) => c.id === 'glowcrust' && c.stage === 'active');
}

/** Whether a limb slot can host a rooted fungal growth. Refuses severed, floating, missile, bound, or already-fungal slots. */
export function canHostFungus<TItem extends DynamicItemLike & { bound?: string; isFungus?: boolean }>(
  part: DynamicBodyPartLike<TItem>
): boolean {
  if (part.severed) return false;
  if (part.slot === 'floating' || part.slot === 'missile') return false;
  if (part.equipped?.bound || part.equipped?.isFungus) return false;
  return true;
}

/** Builds a wearable fungal growth item rooted onto a limb slot. */
export function makeFungalGrowthItem(id: string, slot: string) {
  return {
    id,
    name: 'Luminous Glowcrust',
    kind: 'armor' as const,
    slot,
    glyph: '*',
    color: '#a3e635',
    av: FUNGUS_AV,
    dv: FUNGUS_DV,
    lightSource: true,
    isFungus: true,
    weight: 0,
    valueDrams: 0,
    description: `A living shelf-fungus rooted in your flesh (+${FUNGUS_AV} AV, ${FUNGUS_DV} DV, sheds light, +${FUNGUS_HIVE_REP} Spore Hive standing). Only a cure can strip it.`,
  };
}

/** Derives soft hunger state strictly from `turn - lastAteTurn`. */
export function getHungerState(
  turn: number,
  lastAteTurn?: number,
  opts?: { photosynthetic?: boolean; daylightSurface?: boolean; slowHunger?: boolean }
): HungerState {
  if (opts?.photosynthetic && opts?.daylightSurface) return 'sated';
  const elapsed = Math.max(0, turn - (lastAteTurn ?? turn));
  const mult = opts?.slowHunger ? 1.5 : 1;
  if (elapsed >= HUNGER_FAMISHED_TURNS * mult) return 'famished';
  if (elapsed >= HUNGER_HUNGRY_TURNS * mult) return 'hungry';
  return 'sated';
}

/** True on levels that grant a mutant Rapid Advancement (+3 ranks to a physical mutation): 5, 15, 25 and so on. */
export function isRapidAdvanceLevel(level: number): boolean {
  return level >= RAPID_ADVANCE_FIRST && (level - RAPID_ADVANCE_FIRST) % RAPID_ADVANCE_EVERY === 0;
}

/** The rank up to which surged ranks work at this level. Bought ranks always work in full. */
export function getSurgeRankLimit(level: number): number {
  return Math.floor(level / 2) + 1;
}

/** The first level at which a mutation of `rank` works in full, however it got there. */
export function getSurgeRankLevel(rank: number): number {
  return Math.max(1, (rank - 1) * 2);
}
