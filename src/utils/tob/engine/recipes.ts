/**
 * Caverns of Tob engine: rare ingredients and the recipes the pilgrim has learned (words in ../tobRecipes).
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { feudRoll } from '../tobFeuds';
import { EXOTIC_COOK_DEFS, type ExoticIngredientKind } from '../tobMatter';
import {
  EXOTIC_INGREDIENTS,
  MARSH_SPORE_ODDS,
  NECTAR_CAP,
  NECTAR_LEAF,
  NECTAR_LEAF_DEPTH,
  NECTAR_LEAF_ID,
  NECTAR_MIN_DEPTH,
  NECTAR_VAULT_ODDS,
  RECIPE_SOURCES,
  getRecipeSoldBy,
} from '../tobRecipes';
import type { TobActor, TobGameState, TobItem } from './model';
import { MAP_W, cloneForMutation, idxOf, owIdxOf, pushLog } from './core';
import { getReachableFloor } from './joinery';
import { isItemInWorld } from './quests';
import { canTradeWith } from './towns';

/** Made only here, outside ITEM_TEMPLATES: no loot roll, crate or restock ever turns one up. */
export function createExoticItem(state: { nextId: number }, kind: ExoticIngredientKind): TobItem {
  const def = EXOTIC_INGREDIENTS[kind];
  return {
    id: `item-${state.nextId++}`,
    name: def.item,
    kind: 'consumable',
    glyph: def.glyph,
    color: def.color,
    weight: def.weight,
    valueDrams: def.valueDrams,
    description: def.description,
    exoticIngredient: kind,
  };
}

/** Whether the pilgrim can cook this dish. Render-safe. */
export function knowsRecipe(state: TobGameState, kind: ExoticIngredientKind): boolean {
  return (state.knownRecipes ?? []).includes(kind);
}

/** Writes a recipe down for good. Call on a cloned state. */
export function learnRecipe(state: TobGameState, kind: ExoticIngredientKind): void {
  if (knowsRecipe(state, kind)) return;
  const def = EXOTIC_COOK_DEFS[kind];
  state.knownRecipes = [...(state.knownRecipes ?? []), kind];
  pushLog(state, `You can now cook ${def.name} at a campfire. ${def.summary} It takes ${def.wants}.`, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'RECIPE LEARNED', color: '#fde047' });
  state.pendingAudio.push('mutation');
}

export interface RecipeOffer {
  kind: ExoticIngredientKind;
  name: string;
  summary: string;
  price: number;
  bar: string | null;
}

/** The recipe this trader would sell the pilgrim now, or null. Runs on every render: no RNG, no `nextId`. */
export function getRecipeOffer(state: TobGameState, npc: TobActor): RecipeOffer | null {
  if (!canTradeWith(state, npc)) return null;
  const kind = getRecipeSoldBy({ name: npc.name, specialty: npc.merchantSpecialty });
  if (!kind || knowsRecipe(state, kind)) return null;
  const price = RECIPE_SOURCES[kind]!.priceDrams;
  const { name, summary } = EXOTIC_COOK_DEFS[kind];
  return { kind, name, summary, price, bar: state.player.waterDrams < price ? `Needs ${price} dr` : null };
}

export function performBuyRecipe(prev: TobGameState, npcId: string): TobGameState {
  if (prev.gameOver) return prev;
  const seller = prev.enemies.find((e) => e.id === npcId && e.hp > 0);
  const offer = seller ? getRecipeOffer(prev, seller) : null;
  if (!offer || offer.bar) return prev;
  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  state.player.waterDrams -= offer.price;
  npc.waterDrams = (npc.waterDrams ?? 0) + offer.price;
  pushLog(state, `${npc.name} counts your water, then tells you the recipe quietly, once (-${offer.price} drams).`, 'water');
  learnRecipe(state, offer.kind);
  return state;
}

/** Reading the Stained Kitchen Leaf. Uses up the leaf and no time. */
export function readRecipeLeaf(state: TobGameState, item: TobItem): void {
  state.player.inventory = state.player.inventory.filter((it) => it.id !== item.id);
  pushLog(state, NECTAR_LEAF.read, 'system');
  if (item.recipeLeaf) learnRecipe(state, item.recipeLeaf);
}

/** A glow-cap patch in the marshes, one in a few, has a Luminous Spore-Cap under it. By hash, never the RNG. */
export function hasSporeCapUnder(state: TobGameState, x: number, y: number): boolean {
  if (state.overworld[owIdxOf(state.owX, state.owY)]?.biome !== 'fungal_marshes') return false;
  return feudRoll(state.seed, state.owX, state.owY, state.depth, `spore:${x},${y}`) % MARSH_SPORE_ODDS === 0;
}

/**
 * On arrival. A sealed Chrome Cache on stratum -3 or deeper may hold a Drop of Eater Nectar (never more than
 * `NECTAR_CAP` a run, and never in a cache already looked into), and the leaf that says what to do with it lies
 * on the first stratum -4 or deeper the pilgrim walks into. Which vaults is by hash: the run's RNG is untouched.
 */
export function settleRecipes(state: TobGameState): void {
  if (state.viewMode !== 'local' || state.depth < NECTAR_MIN_DEPTH) return;
  const vaults = state.nectarVaults ?? [];
  const here = `${state.owX},${state.owY},${state.depth}`;
  if (vaults.length < NECTAR_CAP && !vaults.includes(here) && feudRoll(state.seed, state.owX, state.owY, state.depth, 'nectar') % NECTAR_VAULT_ODDS === 0) {
    const at = state.tiles.findIndex((t, i) => t.isHiddenCache && t.kind === 'floor' && state.explored[i] !== 1);
    if (at >= 0) {
      state.nectarVaults = [...vaults, here];
      state.groundItems = [...state.groundItems, { ...createExoticItem(state, 'nectar_drop'), x: at % MAP_W, y: Math.floor(at / MAP_W) }];
    }
  }
  if (state.depth >= NECTAR_LEAF_DEPTH && !knowsRecipe(state, 'nectar_drop') && !isItemInWorld(state, NECTAR_LEAF_ID)) {
    const busy = new Set(state.enemies.map((e) => idxOf(e.x, e.y)));
    const spots = getReachableFloor(state, state.player, busy);
    const unseen = spots.filter((i) => state.visible[i] !== 1);
    const pool = unseen.length > 0 ? unseen : spots;
    if (pool.length === 0) return;
    // The far half of the floor, so it is not lying at the foot of the stairs.
    const half = Math.floor(pool.length / 2);
    const at = pool[half + (feudRoll(state.seed, state.owX, state.owY, state.depth, 'leaf') % (pool.length - half))];
    const { name, glyph, color, description } = NECTAR_LEAF;
    const leaf: TobItem = { id: NECTAR_LEAF_ID, name, kind: 'consumable', glyph, color, weight: 0.1, valueDrams: 0, description, recipeLeaf: 'nectar_drop' };
    state.groundItems = [...state.groundItems, { ...leaf, x: at % MAP_W, y: Math.floor(at / MAP_W) }];
    pushLog(state, NECTAR_LEAF.found, 'loot');
  }
}
