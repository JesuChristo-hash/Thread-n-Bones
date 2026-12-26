/**
 * Tob's Golem: what it may be made of and what each part comes to (pure: no engine import, no RNG).
 *
 * It is raised at the Ascension Pylon, once in a run, from things the run survived: a frame the lattice can hold,
 * four drams of something carried there, a weapon given up for good, and a body or a relic for its heart. No water
 * is charged: the price is what goes in.
 */
import type { BodyPlanId } from './tobAnatomy';
import type { LiquidKind } from './tobLiquids';

export type GolemFrameId = 'construct' | 'quadruped' | 'gantry';
export type GolemTier = 1 | 2 | 3;
/** Ground and air a sealed Golem ignores. Gas, venom and bleeding trouble none of them: nothing inside breathes. */
export type GolemWard = 'heat' | 'acid';
export type GolemQuirkId = 'quench' | 'tidefed' | 'quick' | 'corrode' | 'ignite' | 'bloodfed' | 'recast' | 'radiant' | 'static';

/** What a finished Golem carries of its making, on the actor. */
export interface GolemMake {
  frame: GolemFrameId;
  catalyst: LiquidKind;
  tier: GolemTier;
  armament: string;
  core: string;
  /** The Cloning Draught's second casting has been spent. */
  recast?: boolean;
}

export const GOLEM_ID = 'companion-tob-golem';
export const GOLEM_CATALYST_DRAMS = 4;

export const GOLEM_FRAMES: Record<GolemFrameId, { label: string; plan: BodyPlanId; hp: number; av: number; dv: number; quickness: number; note: string }> = {
  construct: { label: 'Heavy Construct', plan: 'construct', hp: 20, av: 1, dv: 2, quickness: 95, note: '+20 HP, +1 AV, slow' },
  quadruped: { label: 'Quadruped Siege-Frame', plan: 'quadruped', hp: 0, av: 0, dv: 7, quickness: 115, note: 'fast, +5 DV' },
  gantry: { label: 'Four-Armed Gantry', plan: 'humanoid', hp: 0, av: 0, dv: 4, quickness: 100, note: 'a second, lighter arm strikes too' },
};

export const GOLEM_CATALYSTS: Record<LiquidKind, { label: string; wards: readonly GolemWard[]; quirk: GolemQuirkId; note: string }> = {
  water: { label: 'Fresh Water', wards: ['heat'], quirk: 'quench', note: 'Heatproof. Puts out fire within a tile.' },
  brackish_water: { label: 'Brackish Water', wards: ['acid'], quirk: 'tidefed', note: 'Acidproof. Mends 4 HP a turn standing in water.' },
  blood: { label: 'Blood', wards: [], quirk: 'bloodfed', note: 'Mends 25 HP for everything it kills.' },
  oil: { label: 'Oil', wards: [], quirk: 'quick', note: '+20 quickness.' },
  acid: { label: 'Acid', wards: ['acid'], quirk: 'corrode', note: 'Acidproof. Each blow eats a point of armour, up to 4.' },
  lava: { label: 'Lava', wards: ['heat'], quirk: 'ignite', note: 'Heatproof. Its blows set things alight.' },
  cloning_draught: { label: 'Cloning Draught', wards: [], quirk: 'recast', note: 'Destroyed, it casts itself again, once, at half its HP.' },
  neutron_flux: { label: 'Neutron Flux', wards: ['heat'], quirk: 'radiant', note: 'Heatproof, +1 AV. Whatever stands beside it hostile takes 4 a turn.' },
  warm_static: { label: 'Warm Static', wards: [], quirk: 'static', note: 'One blow in five finds nothing there.' },
};

/** The heart sets the scale: 280, 300 or 320 HP and 18, 19 or 20 AV before the frame has its say. */
export const GOLEM_TIERS: Record<GolemTier, { label: string; hp: number; av: number }> = {
  1: { label: 'I', hp: 280, av: 18 },
  2: { label: 'II', hp: 300, av: 19 },
  3: { label: 'III', hp: 320, av: 20 },
};

export const QUIRK_NUMBERS = { tide: 4, blood: 25, corrodeCap: 4, igniteTurns: 3, radiant: 4, staticChance: 0.2 } as const;

export const GOLEM_DEAF = 'The Pylon raises nothing for someone it cannot hear: it wants both parts and the Fourth Name first, or its question already answered';

export const GOLEM_RIVETED = 'Everything on the Golem is riveted. It wears nothing it was not raised with.';

interface GolemItem {
  id?: string;
  name: string;
  kind: string;
  slot?: string;
  unidentified?: boolean;
  rusted?: boolean;
  questId?: string;
  bound?: string;
  sultanIdx?: number;
  egoBonus?: number;
  diceCount?: number;
  diceSides?: number;
  basePV?: number;
  maxPV?: number;
  corpse?: { level: number; maxHp: number };
  locked?: boolean;
}

/** A weapon that can be given up to the frame. Quest goods, bound marks, locked gear and dead metal cannot. */
export function isGolemArmament(it: GolemItem): boolean {
  return it.kind === 'weapon' && (it.slot === 'hand' || it.slot === 'missile') && !it.unidentified && !it.questId && !it.bound && !it.locked && it.sultanIdx === undefined;
}

/** How good a heart something makes, or null: a body by how much of a body it was, a face by its bearer. A Sultan's relic is a middling
 * one: every pilgrim comes to the Pylon with three, so only something great, killed and carried there, does better. */
export function getGolemCoreTier(it: GolemItem): GolemTier | null {
  if (it.questId || it.bound || it.locked) return null;
  if (it.sultanIdx !== undefined && it.kind === 'relic') return 2;
  if (it.corpse) return it.corpse.level >= 12 || it.corpse.maxHp >= 90 ? 3 : it.corpse.level >= 7 || it.corpse.maxHp >= 45 ? 2 : 1;
  if (it.slot === 'face' && /severed face/i.test(it.name)) return (it.egoBonus ?? 1) >= 4 ? 3 : (it.egoBonus ?? 1) >= 3 ? 2 : 1;
  return null;
}

/** The weapon as the Golem swings it: a die heavier, and never less than an arm that size would do. Mods, edge and all go with it. */
export function mountArmament<T extends GolemItem>(it: T): T {
  const far = it.slot === 'missile';
  const base = it.basePV ?? 4;
  const max = it.maxPV ?? base + 2;
  return {
    ...it,
    name: `Mounted ${it.name}`,
    rusted: undefined,
    diceCount: (it.diceCount ?? 1) + 1,
    basePV: far ? base + 3 : Math.max(9, base + 3),
    maxPV: far ? max + 5 : Math.max(14, max + 5),
  };
}

export function isGolemActor(actor: { id?: string; isGolem?: boolean }): boolean {
  return Boolean(actor.isGolem || actor.id === GOLEM_ID);
}

export function hasGolemWard(actor: { golem?: GolemMake }, ward: GolemWard): boolean {
  return Boolean(actor.golem && GOLEM_CATALYSTS[actor.golem.catalyst].wards.includes(ward));
}

export function getGolemQuirk(actor: { golem?: GolemMake }): GolemQuirkId | null {
  return actor.golem ? GOLEM_CATALYSTS[actor.golem.catalyst].quirk : null;
}

/** The body the parts come to: 280-340 HP and 18-22 AV. */
export function getGolemStats(make: Pick<GolemMake, 'frame' | 'catalyst' | 'tier'>) {
  const f = GOLEM_FRAMES[make.frame];
  const t = GOLEM_TIERS[make.tier];
  const quirk = GOLEM_CATALYSTS[make.catalyst].quirk;
  return {
    hp: t.hp + f.hp,
    av: t.av + f.av + (quirk === 'radiant' ? 1 : 0),
    dv: f.dv,
    quickness: f.quickness + (quirk === 'quick' ? 20 : 0),
    str: 24,
    tou: 24,
  };
}
