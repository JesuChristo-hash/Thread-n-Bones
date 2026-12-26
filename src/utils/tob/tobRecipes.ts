/**
 * The four exotic dishes: what each is made from, where that comes from, and who will part with the recipe.
 * Pure words and numbers: no engine imports, no RNG. Rules that touch the run are in engine/recipes.ts.
 */
import type { ExoticIngredientKind } from './tobMatter';

export const EXOTIC_KINDS: readonly ExoticIngredientKind[] = ['beast_organ', 'spore_cap', 'love_resin', 'nectar_drop'];

export interface ExoticIngredientDef {
  /** Item names are unique: these are not in ITEM_TEMPLATES, so no loot roll or stall ever turns one up. */
  item: string;
  glyph: string;
  color: string;
  weight: number;
  valueDrams: number;
  description: string;
  /** What the campfire says while the recipe is unknown. It must not name the dish or what it does. */
  hint: string;
}

export const EXOTIC_INGREDIENTS: Record<ExoticIngredientKind, ExoticIngredientDef> = {
  beast_organ: {
    item: 'Beast Heart',
    glyph: '%',
    color: '#ef4444',
    weight: 1,
    valueDrams: 8,
    description: 'Heavy as a stone, and slow to cool. Cut from something big enough to need it. A cook would know what to do with this; you may not.',
    hint: 'This could become something. People who sell provisions talk about it.',
  },
  spore_cap: {
    item: 'Luminous Spore-Cap',
    glyph: ',',
    color: '#4ade80',
    weight: 1,
    valueDrams: 8,
    description: 'A fat cap that glows through its own skin. Raw, it is a bad idea. Healers buy them and do not say why.',
    hint: 'This could become something. An apothecary would know what.',
  },
  love_resin: {
    item: 'Pheromone Resin',
    glyph: ',',
    color: '#f472b6',
    weight: 1,
    valueDrams: 16,
    description: 'An amber lump from behind an insect’s jaw. Everyone nearby keeps finding reasons to look at it.',
    hint: 'This could become something. One trader in Spindle Bazaar deals in the trick of it.',
  },
  nectar_drop: {
    item: 'Drop of Eater Nectar',
    glyph: '!',
    color: '#fde047',
    weight: 0.1,
    valueDrams: 60,
    description: 'One gold drop in a sealed bead, older than the Sultans. It is warm, and it is not alive, and both of those took some checking.',
    hint: 'This could become something. Nobody sells the how of it. It was written down once, a long way under.',
  },
};

/** Where a dish's recipe can be bought, and what a water-sib of that trade asks in standing to teach it. */
export interface RecipeSource {
  priceDrams: number;
  lessonRep: number;
  /** Trade that sells it, or the one trader who does. */
  specialty?: 'provisions' | 'apothecary';
  sellerName?: string;
  /** Skill tree whose teachers know it. */
  tree: 'cooking' | 'physic';
}

/** Eater’s Nectar has no row: it is found, never sold and never taught. */
export const RECIPE_SOURCES: Partial<Record<ExoticIngredientKind, RecipeSource>> = {
  beast_organ: { priceDrams: 40, lessonRep: 40, specialty: 'provisions', tree: 'cooking' },
  spore_cap: { priceDrams: 60, lessonRep: 60, specialty: 'apothecary', tree: 'physic' },
  love_resin: { priceDrams: 120, lessonRep: 100, sellerName: 'Relic-Assayer Thal', tree: 'cooking' },
};

/** The dish this trader sells the recipe for, or null. */
export function getRecipeSoldBy(npc: { name: string; specialty?: string }): ExoticIngredientKind | null {
  for (const kind of EXOTIC_KINDS) {
    const src = RECIPE_SOURCES[kind];
    if (src && (src.sellerName ? src.sellerName === npc.name : src.specialty === npc.specialty)) return kind;
  }
  return null;
}

/** Recipes someone who teaches these skill trees can pass on. */
export function getRecipesTaughtBy(trees: readonly string[]): ExoticIngredientKind[] {
  return EXOTIC_KINDS.filter((k) => {
    const src = RECIPE_SOURCES[k];
    return Boolean(src) && trees.includes(src!.tree);
  });
}

// ---- What a body gives ----

/** A beast or ape this big has a heart worth keeping. */
export const HEART_MIN_HP = 40;
const RESIN_BASES = new Set(['Mantis Stalker']);
const SPORE_BASES = new Set(['Spore Puffer', 'Mycelial Stalker']);

/** The rare part a fresh body gives when butchered, besides its meat, or null. */
export function getButcherPart(corpse: { base: string; faction: string; maxHp: number; legendary?: boolean }): ExoticIngredientKind | null {
  if (SPORE_BASES.has(corpse.base)) return 'spore_cap';
  if (RESIN_BASES.has(corpse.base) || (corpse.faction === 'insects' && corpse.legendary)) return 'love_resin';
  if ((corpse.faction === 'beasts' || corpse.faction === 'apes') && (corpse.legendary || corpse.maxHp >= HEART_MIN_HP)) return 'beast_organ';
  return null;
}

/** One marsh glow-cap patch in this many hides a Luminous Spore-Cap (by hash). */
export const MARSH_SPORE_ODDS = 4;

// ---- Eater nectar and the leaf that explains it ----

/** Shallowest stratum whose sealed Chrome Cache may hold a drop, how many may, and how many a run ever has. */
export const NECTAR_MIN_DEPTH = 3;
export const NECTAR_VAULT_ODDS = 2;
export const NECTAR_CAP = 3;

/** The leaf lies on the first stratum this deep the pilgrim walks into. */
export const NECTAR_LEAF_DEPTH = 4;
export const NECTAR_LEAF_ID = 'recipe-leaf-nectar';
export const NECTAR_LEAF = {
  name: 'Stained Kitchen Leaf',
  glyph: '?',
  color: '#fde68a',
  description: 'One page out of a very old kitchen book, stained gold down one side. The hand is neat. Someone has underlined "slowly" three times.',
  found: 'Somewhere on this stratum a loose page is turning over in the draught, and turning back.',
  read: 'You read the Stained Kitchen Leaf until you could cook from it blind, and it comes apart at the folds.',
};
