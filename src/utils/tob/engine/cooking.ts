/**
 * Caverns of Tob engine: campfire meals.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { type CookingIngredientChoice, type CookingTriggerId, compileCombinatorialMeal } from '../tobCooking';
import { isWaterLike } from '../tobLiquids';
import { EXOTIC_COOK_DEFS, GLAZE_TURNS } from '../tobMatter';
import { EXOTIC_INGREDIENTS } from '../tobRecipes';
import { cureStatDrain } from '../tobWildcards';
import type { MealBuffId, TobGameState } from './model';
import { cloneForMutation, idxOf, inBounds, isHostileToPlayer, nextRand, pushLog } from './core';
import { COOKING_RECIPES, hasSkill } from './defs';
import { cureActorCondition } from './body';
import { knowsRecipe } from './recipes';
import { advanceScheduler, hasVisibleHostile } from './scheduler';

/** Long Simmer: half as long again. */
const simmer = (state: TobGameState, turns: number) => (hasSkill(state.player, 'ck_long_simmer') ? Math.round(turns * 1.5) : turns);

/** Shared Pot: companions in sight eat too. A two-ingredient meal feeds them as plain hearth broth. */
function sharePot(state: TobGameState): void {
  if (!hasSkill(state.player, 'ck_shared_pot')) return;
  const fed = state.enemies.filter((e) => e.isFollower && !e.isTemporalClone && e.hp > 0 && state.visible[idxOf(e.x, e.y)] === 1);
  if (fed.length === 0) return;
  const broth = COOKING_RECIPES.find((r) => r.id === 'hearth_warmed')!;
  const dish = state.player.mealBuff ?? { id: broth.id, name: broth.name, turns: simmer(state, broth.turns), summary: broth.summary };
  for (const e of fed) {
    e.hp = Math.min(e.maxHp, e.hp + 10);
    e.mealBuff = { ...dish };
  }
  pushLog(state, `${fed.length === 1 ? fed[0].name : 'Your companions'} eat${fed.length === 1 ? 's' : ''} with you.`, 'water');
}

export function performCookMeal(prev: TobGameState, recipeId: MealBuffId): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  if (hasVisibleHostile(prev)) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Cannot spark a campfire while hostiles are in sight!', 'damage');
    return s;
  }
  const recipe = COOKING_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return prev;

  const state = cloneForMutation(prev);
  const ingItem = recipe.ingredient
    ? state.player.inventory.find((it) => it.ingredientKind === recipe.ingredient)
    : undefined;
  if (recipe.ingredient && !ingItem) {
    pushLog(state, `Missing ingredient: ${recipe.ingredientLabel}.`, 'info');
    return state;
  }
  if (recipe.waterCost && state.player.waterDrams < recipe.waterCost) {
    pushLog(state, `Need ${recipe.waterCost} dram of fresh water to brew ${recipe.name}.`, 'water');
    return state;
  }
  if (ingItem) state.player.inventory = state.player.inventory.filter((it) => it.id !== ingItem.id);
  if (recipe.waterCost) state.player.waterDrams -= recipe.waterCost;

  if (recipe.id === 'hearth_warmed') {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 10);
    state.player.temp = 25;
    state.player.burnTurns = 0;
    state.player.freezeTurns = 0;
  } else if (recipe.id === 'vitality_brew') {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 18);
    state.player.bleedTurns = 0;
    state.player.poisonTurns = 0;
  }

  state.player.mealBuff = {
    id: recipe.id,
    name: recipe.name,
    turns: simmer(state, recipe.turns),
    summary: recipe.summary,
  };
  state.player.lastAteTurn = state.turn;
  state.player.hungerState = undefined;
  if (recipe.id === 'hearth_warmed') {
    cureActorCondition(state, state.player, 'salt_palsy');
  }
  sharePot(state);
  pushLog(state, `You spark a campfire and cook ${recipe.name}: ${recipe.summary}`, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'WELL FED', color: '#fbbf24' });
  state.pendingAudio.push('drink');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

// ============================================================================
// Phase 4.3: Combinatorial Cooking & Hazard-Aware A* Pathfinding
// ============================================================================
export function triggerCustomMealEffect(state: TobGameState, trigger: CookingTriggerId): void {
  const meal = state.player.customMeal;
  if (!meal || meal.turnsLeft <= 0 || meal.trigger !== trigger || state.gameOver) return;
  // At most once per turn, so a turn spent burning or a multi-kill does not chain-fire.
  if (meal.lastProcTurn === state.turn) return;
  if (trigger === 'on_low_hp' && meal.lowHpArmed === false) return;
  state.player.customMeal = {
    ...meal,
    lastProcTurn: state.turn,
    lowHpArmed: trigger === 'on_low_hp' ? false : meal.lowHpArmed,
  };

  if (hasSkill(state.player, 'ck_deep_flavour')) {
    const mend = Math.min(state.player.maxHp - state.player.hp, Math.max(3, Math.round(state.player.maxHp * 0.1)));
    if (mend > 0) {
      state.player.hp += mend;
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `+${mend} HP`, color: '#4ade80' });
    }
  }

  if (meal.effect === 'frost_pulse') {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const tx = state.player.x + dx;
        const ty = state.player.y + dy;
        if (!inBounds(tx, ty)) continue;
        const t = state.tiles[idxOf(tx, ty)];
        if (isWaterLike(t.liquid?.kind) || t.liquid?.kind === 'acid') {
          t.iceTurns = Math.max(t.iceTurns ?? 0, 8);
        }
        for (const e of state.enemies) {
          if (e.x === tx && e.y === ty && isHostileToPlayer(state, e)) {
            e.hp -= 8;
            e.freezeTurns = Math.max(e.freezeTurns ?? 0, 2);
            state.recentPopups.push({ x: e.x, y: e.y, text: '-8 FROST', color: '#38bdf8' });
          }
        }
      }
    }
    pushLog(state, `[${meal.name}] triggers a freezing pulse around you!`, 'mutation');
  } else if (meal.effect === 'phase_shift') {
    state.player.phaseTurns = Math.max(state.player.phaseTurns ?? 0, 3);
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'PHASED', color: '#c084fc' });
    pushLog(state, `[${meal.name}] shifts you out of phase for 3 turns!`, 'mutation');
  } else if (meal.effect === 'blood_mend') {
    const heal = Math.max(4, Math.round(state.player.maxHp * 0.15));
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + heal);
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `+${heal} HP`, color: '#4ade80' });
    pushLog(state, `[${meal.name}] mends your wounds for +${heal} HP!`, 'mutation');
  } else if (meal.effect === 'quickness_burst') {
    state.player.sprintTurns = Math.max(state.player.sprintTurns ?? 0, 4);
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'SURGE', color: '#fde047' });
    pushLog(state, `[${meal.name}] ignites a 4-turn Quickness surge!`, 'mutation');
  } else if (meal.effect === 'cleanse') {
    state.player.burnTurns = 0;
    state.player.poisonTurns = 0;
    state.player.bleedTurns = 0;
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'CLEANSED', color: '#86efac' });
    pushLog(state, `[${meal.name}] purges burning, poison, and bleeding!`, 'mutation');
  }
}

export function performCookCustomMeal(
  prev: TobGameState,
  ingA: CookingIngredientChoice,
  ingB: CookingIngredientChoice
): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  if (hasVisibleHostile(prev)) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Cannot spark a campfire while hostiles are in sight!', 'damage');
    return s;
  }

  // Check the whole recipe before consuming anything (the same ingredient twice needs two of it).
  const need = new Map<CookingIngredientChoice, number>();
  for (const c of [ingA, ingB]) need.set(c, (need.get(c) ?? 0) + 1);
  const missing: string[] = [];
  for (const [choice, count] of need) {
    const have =
      choice === 'water'
        ? prev.player.waterDrams
        : prev.player.inventory.filter((it) => it.ingredientKind === choice).length;
    if (have < count) missing.push(`${count}x ${choice.replace('_', ' ')}`);
  }
  if (missing.length > 0) {
    const s = cloneForMutation(prev);
    pushLog(s, `Missing ingredients: ${missing.join(', ')}.`, 'info');
    return s;
  }

  const state = cloneForMutation(prev);
  for (const choice of [ingA, ingB]) {
    if (choice === 'water') {
      state.player.waterDrams -= 1;
    } else {
      const idx = state.player.inventory.findIndex((it) => it.ingredientKind === choice);
      state.player.inventory.splice(idx, 1);
    }
  }

  const meal = compileCombinatorialMeal(ingA, ingB);
  state.player.customMeal = { ...meal, turnsLeft: simmer(state, meal.turnsLeft) };
  state.player.lastAteTurn = state.turn;
  state.player.hungerState = undefined;
  if (ingA === 'glowcap' || ingB === 'glowcap' || ingA === 'witchwood' || ingB === 'witchwood') {
    cureActorCondition(state, state.player, 'ash_lung');
  }
  sharePot(state);
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + 8);
  pushLog(state, `Cooked ${meal.name}! ${meal.summary}`, 'mutation');
  state.pendingAudio.push('drink');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** Step 4: cooks a rare exotic world ingredient into a cross-system buff or cure. */
export function performCookExoticMeal(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  if (hasVisibleHostile(prev)) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Cannot spark a campfire while hostiles are in sight!', 'damage');
    return s;
  }
  const item = prev.player.inventory.find((it) => it.id === itemId && it.exoticIngredient);
  if (!item || !item.exoticIngredient) return prev;
  const kind = item.exoticIngredient;
  if (!knowsRecipe(prev, kind)) {
    const s = cloneForMutation(prev);
    pushLog(s, `You turn the ${item.name} over by the fire. ${EXOTIC_INGREDIENTS[kind].hint}`, 'info');
    return s;
  }
  if (prev.player.waterDrams < 1) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Need 1 dram of fresh water to cook.', 'water');
    return s;
  }

  const state = cloneForMutation(prev);
  state.player.inventory = state.player.inventory.filter((it) => it.id !== itemId);
  state.player.waterDrams -= 1;
  state.player.lastAteTurn = state.turn;
  state.player.hungerState = undefined;

  const def = EXOTIC_COOK_DEFS[kind];
  if (kind === 'love_resin') {
    state.player.tempEgoBonus = 4;
    state.player.tempEgoTurns = GLAZE_TURNS;
    state.player.tempBeguileTurns = GLAZE_TURNS;
  } else if (kind === 'nectar_drop') {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 15);
    if (cureStatDrain(state.player)) {
      pushLog(state, 'The nectar restores your drained marrow!', 'mutation');
    }
    if (nextRand(state) < 0.25) {
      state.player.attrs = {
        str: state.player.attrs.str + 1,
        agi: state.player.attrs.agi + 1,
        tou: state.player.attrs.tou + 1,
        int: state.player.attrs.int + 1,
        wil: state.player.attrs.wil + 1,
        ego: state.player.attrs.ego + 1,
      };
      state.player.maxHp += state.player.level;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + state.player.level);
      pushLog(state, 'The nectar rewrites your marrow (+1 to all attributes)!', 'mutation');
    } else {
      state.player.maxHp += 4;
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + 4);
    }
  } else if (kind === 'spore_cap') {
    for (const id of ['glotrot', 'glowcrust', 'ash_lung', 'salt_palsy'] as const) cureActorCondition(state, state.player, id);
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 10);
  } else if (kind === 'beast_organ') {
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 25);
    state.player.bleedTurns = 0;
    state.player.poisonTurns = 0;
    if (cureStatDrain(state.player)) {
      pushLog(state, 'The rich heart-stew mends your drained marrow!', 'mutation');
    }
  }

  pushLog(state, `Cooked ${def.name}! ${def.summary}`, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: def.name.toUpperCase(), color: '#fde047' });
  state.pendingAudio.push('drink');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}
