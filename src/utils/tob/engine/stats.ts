/**
 * Caverns of Tob engine: what a body adds up to: attributes, AV, DV, speed, weapons, carrying weight, sight and field of view.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import {
  TINKER_TIER_LABEL,
  TINKER_TIER_MIN_INT,
  TINKER_TIER_SKILL,
  type WeaponModKind,
  formatDisassembleGate,
  formatTinkerTierGate,
  getItemMods,
  hasItemMod,
  hasTinkerTierSkill,
} from '../tobArtifacts';
import { BOUGHT_RANK_MAX, getSurgeRankLimit, hasCondition } from '../tobBody';
import { getStatDrain } from '../tobWildcards';
import { buildAnatomyParts, computeEffectiveEgo, computeUncappedMentalRank } from '../tobBuilds';
import { computeEffectiveMoveSpeed, computeEffectiveQuickness, computeMoveEnergyCost } from '../tobCombat';
import { VESSEL_DEFS, getVesselDrams, isVesselItem } from '../tobLiquids';
import {
  getClawsProfile,
  getHornsProfile,
  getMentalMirrorProfile,
  getMultipleLegsProfile,
  getPhotosyntheticProfile,
} from '../tobMutations';
import { BALANCED_OFFHAND_SWING_CHANCE, OFFHAND_HIT_PENALTY, OFFHAND_SWING_CHANCE } from '../tobOutfit';
import { describeRustPenalty, getRustPenalty, hasRustableGear, isRustProne, pickRustTarget } from '../tobRust';
import {
  NEUTRAL_TEMP,
  type ThermalProtection,
  describePhaseArrival,
  formatClockReadout,
  getClockPhase,
  getExposedBodyTarget,
  getHeatThirstMultiplier,
  getSurfaceAmbientTemp,
  getSurfaceVisionModifier,
  getTobTime,
  isChilledAmbient,
} from '../tobTime';
import {
  EYE_MELEE_HIT_COST,
  IRON_DV_COST,
  IRON_SPEED_COST,
  MAKER_DV_COST,
  computeBearing,
  countWornAV,
  getWardMaxFor,
} from '../tobVows';
import { getTeethBonus } from '../tobTeeth';
import { BERSERK_DV, BLUR_DV, BRACE_AV, SLIP_DV, getOpenHandFists } from '../tobSkills';
import { getSubScreenBiome } from '../tobZones';
import type {
  AmmoKind,
  BodyPart,
  BodyPartSlot,
  CyberneticId,
  MutationId,
  OverworldBiome,
  TileCell,
  TileKind,
  TinkerRecipe,
  TinkerRecipeId,
  TobActor,
  TobGameState,
  TobItem,
  WallMaterial,
  WeaponClass,
} from './model';
import {
  MAP_H,
  MAP_W,
  attrMod,
  cloneForMutation,
  idxOf,
  inBounds,
  isSightBlocked,
  nextRand,
  owIdxOf,
  pushLog,
} from './core';
import { MUTATION_DEFS, TINKER_RECIPES, getSkillTurns, hasArt, hasSkill } from './defs';
import { PITON_AV_BONUS } from '../tobHoard';

// ============================================================================
// Body Parts Builder
// ============================================================================
export function buildBodyParts(
  hasMultipleArmsOrMutations: boolean | MutationId[],
  cybernetics: readonly CyberneticId[] = []
): BodyPart[] {
  const muts = Array.isArray(hasMultipleArmsOrMutations)
    ? hasMultipleArmsOrMutations
    : hasMultipleArmsOrMutations
      ? (['multiple_arms'] as MutationId[])
      : [];
  return buildAnatomyParts(muts, cybernetics) as BodyPart[];
}

// ============================================================================
// Derived Combat Stats
// ============================================================================
type GearNumericStatKey =
  | 'maBonus'
  | 'intBonus'
  | 'wilBonus'
  | 'touBonus'
  | 'agiBonus'
  | 'strBonus'
  | 'fovBonus'
  | 'examineBonus';

export function sumEquippedStatBonus(actor: TobActor, key: GearNumericStatKey): number {
  let total = 0;
  for (const bp of actor.bodyParts ?? []) {
    if (bp.severed || !bp.equipped) continue;
    const val = bp.equipped[key];
    if (typeof val === 'number' && Number.isFinite(val)) total += val;
  }
  return total;
}

export function getActorEffectiveEgo(actor: TobActor): number {
  return Math.max(1, computeEffectiveEgo(actor) + (actor.tempEgoBonus ?? 0) - getStatDrain(actor, 'ego'));
}

export function getActorEffectiveInt(actor: TobActor): number {
  const cyberInt = hasCybernetic(actor, 'neural_coprocessor') ? 3 : 0;
  return Math.max(1, actor.attrs.int + sumEquippedStatBonus(actor, 'intBonus') + cyberInt - getStatDrain(actor, 'int'));
}

export function getActorEffectiveWil(actor: TobActor): number {
  return Math.max(1, actor.attrs.wil + sumEquippedStatBonus(actor, 'wilBonus') - getStatDrain(actor, 'wil'));
}

export function getActorEffectiveTou(actor: TobActor): number {
  const ashPenalty = hasCondition(actor, 'ash_lung', 'active') ? -2 : 0;
  return Math.max(1, actor.attrs.tou + sumEquippedStatBonus(actor, 'touBonus') + ashPenalty - getStatDrain(actor, 'tou'));
}

export function getActorEffectiveAgi(actor: TobActor): number {
  const palsyPenalty = hasCondition(actor, 'salt_palsy', 'active') ? -2 : 0;
  const hungerPenalty = actor.isPlayer && actor.hungerState === 'famished' ? -1 : 0;
  return Math.max(1, actor.attrs.agi + sumEquippedStatBonus(actor, 'agiBonus') + palsyPenalty + hungerPenalty - getStatDrain(actor, 'agi'));
}

export function getActorEffectiveStr(actor: TobActor): number {
  const hungerPenalty = actor.isPlayer && actor.hungerState === 'famished' ? -1 : 0;
  return Math.max(1, actor.attrs.str + sumEquippedStatBonus(actor, 'strBonus') + hungerPenalty - getStatDrain(actor, 'str'));
}

export function hasRespiratorGear(actor: TobActor): boolean {
  return (actor.bodyParts ?? []).some((bp) => !bp.severed && Boolean(bp.equipped?.respirator));
}

export function hasThermalGear(actor: TobActor): boolean {
  return (actor.bodyParts ?? []).some((bp) => !bp.severed && Boolean(bp.equipped?.thermalResist));
}

/** Every rank held, those a surge gave but the level does not yet carry included. For counting, never for effects. */
export function getOwnedMutationRank(actor: TobActor, id: MutationId): number {
  if (!actor.mutations.includes(id)) return 0;
  return Math.max(1, actor.mutationRanks?.[id] ?? 1);
}

/** Ranks bought with Mutation Points (1-5). A save from before surges were counted owes anything past 5 to one. */
export function getBoughtMutationRank(actor: TobActor, id: MutationId): number {
  const owned = getOwnedMutationRank(actor, id);
  if (owned === 0) return 0;
  const owedToSurges = MUTATION_DEFS[id]?.category === 'physical' ? Math.max(0, owned - BOUGHT_RANK_MAX) : 0;
  return Math.max(1, owned - (actor.mutationSurges?.[id] ?? owedToSurges));
}

/** Rank that works now, before Ego bends mental mutations: surged ranks count only as far as the level carries them. */
export function getBaseMutationRank(actor: TobActor, id: MutationId): number {
  const owned = getOwnedMutationRank(actor, id);
  const bought = getBoughtMutationRank(actor, id);
  return owned === bought ? owned : Math.min(owned, Math.max(bought, getSurgeRankLimit(actor.level)));
}

export function getEffectiveMutationRank(actor: TobActor, id: MutationId): number {
  if (!actor.mutations.includes(id)) return 0;
  const base = getBaseMutationRank(actor, id);
  const isMental = MUTATION_DEFS[id]?.category === 'mental';
  if (!isMental) return base;
  const egoMod = attrMod(getActorEffectiveEgo(actor));
  if (egoMod < 0) return Math.max(1, base + egoMod);
  return computeUncappedMentalRank(base, getActorEffectiveEgo(actor), attrMod);
}

export function getMutationRank(actor: TobActor, id: MutationId): number {
  return getEffectiveMutationRank(actor, id);
}

export function getMentalArmor(actor: TobActor): number {
  let ma = 4 + attrMod(getActorEffectiveWil(actor));
  if (actor.morphotype === 'esper') ma += 1;
  if (actor.mutations.includes('two_headed')) ma += 1;
  if (actor.mutations.includes('mental_mirror')) {
    const mm = getMentalMirrorProfile(getEffectiveMutationRank(actor, 'mental_mirror'));
    ma += mm.passiveMA;
    if ((actor.mentalMirrorTurns ?? 0) > 0) ma += mm.activeMA;
  }
  if (hasCybernetic(actor, 'cranial_faraday_lattice')) ma += 4;
  if ((actor.forceBubbleTurns ?? 0) > 0) ma += 2;
  ma += sumEquippedStatBonus(actor, 'maBonus');
  if ((actor.maPenaltyTurns ?? 0) > 0 && (actor.maPenalty ?? 0) > 0) {
    ma -= actor.maPenalty!;
  }
  return Math.max(1, ma);
}

export interface MentalContestResult {
  success: boolean;
  roll: number;
  attackScore: number;
  defenseMA: number;
  margin: number;
}

export function resolveMentalContest(
  attacker: TobActor,
  defender: TobActor,
  rng: () => number = Math.random,
  opts?: { bonus?: number; defenseBonus?: number }
): MentalContestResult {
  const roll = Math.floor(rng() * 8) + 1;
  const attackScore =
    (attacker.level ?? 1) +
    attrMod(getActorEffectiveEgo(attacker)) +
    (opts?.bonus ?? 0) +
    roll;
  const defenseMA = getMentalArmor(defender) + (opts?.defenseBonus ?? 0);
  const margin = attackScore - defenseMA;
  return { success: attackScore >= defenseMA, roll, attackScore, defenseMA, margin };
}

export interface StatSaveResult {
  success: boolean;
  roll: number;
  total: number;
  dc: number;
}

export function rollWillpowerSave(
  actor: TobActor,
  dc: number,
  rng: () => number = Math.random
): StatSaveResult {
  const roll = Math.floor(rng() * 20) + 1;
  const total = roll + attrMod(getActorEffectiveWil(actor));
  return { success: total >= dc, roll, total, dc };
}

export function rollToughnessSave(
  actor: TobActor,
  dc: number,
  rng: () => number = Math.random
): StatSaveResult {
  const roll = Math.floor(rng() * 20) + 1;
  const total = roll + attrMod(getActorEffectiveTou(actor));
  return { success: total >= dc, roll, total, dc };
}

export function getBrainBrineBacklashChance(actor: TobActor): number {
  let chance = Math.max(0.05, Math.min(0.65, 0.3 - attrMod(getActorEffectiveWil(actor)) * 0.06));
  if (actor.mutations.includes('mental_mirror') || hasCybernetic(actor, 'cranial_faraday_lattice')) {
    chance *= 0.5;
  }
  return Math.max(0.02, chance);
}

export function getDiseaseExposureChance(actor: TobActor, baseChance: number): number {
  const mult = Math.max(0.25, Math.min(1.75, 1 - attrMod(getActorEffectiveTou(actor)) * 0.15));
  return Math.max(0.005, Math.min(0.65, baseChance * mult));
}

export function getPassiveRegenInterval(actor: TobActor): number {
  const touMod = attrMod(getActorEffectiveTou(actor));
  const wilHalf = Math.floor(attrMod(getActorEffectiveWil(actor)) / 2);
  return Math.max(3, Math.min(14, 10 - touMod - wilHalf));
}

export function computeLevelUpSpGain(
  intScore: number,
  currentRemainder = 0
): { spGain: number; nextRemainder: number } {
  // A dull mind learns slowly: under 14 the rate falls below a point a level, and some levels give none.
  const rate = Math.max(0.4, 1 + (intScore - 14) * 0.125);
  const total = currentRemainder + rate;
  const spGain = Math.floor(total + 1e-9);
  const nextRemainder = Number(Math.max(0, total - spGain).toFixed(4));
  return { spGain, nextRemainder };
}

export function canDisassemble(actor: TobActor): boolean {
  return formatDisassembleGate(actor.skills, getActorEffectiveInt(actor)) === null;
}

export function getActorTinkerTier(actor: TobActor): 0 | 1 | 2 | 3 {
  const effInt = getActorEffectiveInt(actor);
  if (hasTinkerTierSkill(actor.skills, 3) && effInt >= TINKER_TIER_MIN_INT[3]) return 3;
  if (hasTinkerTierSkill(actor.skills, 2) && effInt >= TINKER_TIER_MIN_INT[2]) return 2;
  if (hasTinkerTierSkill(actor.skills, 1) && effInt >= TINKER_TIER_MIN_INT[1]) return 1;
  return 0;
}

export const DEFAULT_KNOWN_TINKER_RECIPES: TinkerRecipeId[] = [
  'thermal_grenade',
  'freeze_grenade',
  'lead_slugs',
  'mining_pickaxe',
];

export function getKnownTinkerRecipes(actor: TobActor): TinkerRecipeId[] {
  if (!actor.knownTinkerRecipes) return [...DEFAULT_KNOWN_TINKER_RECIPES];
  return actor.knownTinkerRecipes;
}

export function hasLearnedTinkerRecipe(actor: TobActor, recipeId: TinkerRecipeId): boolean {
  const recipe = TINKER_RECIPES.find((r) => r.id === recipeId);
  if (recipe && recipe.tinkerTier <= 1) return true;
  return getKnownTinkerRecipes(actor).includes(recipeId);
}

export function canCraftTinkerRecipe(
  actor: TobActor,
  recipe: TinkerRecipe
): {
  ok: boolean;
  reason?: 'schematic' | 'skill_int' | 'skill' | 'int' | 'bits';
  requiredInt: number;
  requiredBits: number;
  requiredSkill: 'tk_tinker_1' | 'tk_tinker_2' | 'tk_tinker_3';
  requiredSkillLabel: string;
  missingGate: string | null;
  schematicKnown: boolean;
} {
  const effInt = getActorEffectiveInt(actor);
  const requiredSkill = TINKER_TIER_SKILL[recipe.tinkerTier];
  const requiredSkillLabel = TINKER_TIER_LABEL[recipe.tinkerTier];
  const missingGate = formatTinkerTierGate(actor.skills, effInt, recipe.tinkerTier);
  const hasSk = hasTinkerTierSkill(actor.skills, recipe.tinkerTier);
  const hasInt = effInt >= recipe.minInt;
  const schematicKnown = hasLearnedTinkerRecipe(actor, recipe.id);
  if (!schematicKnown) {
    return { ok: false, reason: 'schematic', requiredInt: recipe.minInt, requiredBits: recipe.bitsCost, requiredSkill, requiredSkillLabel, missingGate, schematicKnown: false };
  }
  if (!hasSk && !hasInt) {
    return { ok: false, reason: 'skill_int', requiredInt: recipe.minInt, requiredBits: recipe.bitsCost, requiredSkill, requiredSkillLabel, missingGate, schematicKnown: true };
  }
  if (!hasSk) {
    return { ok: false, reason: 'skill', requiredInt: recipe.minInt, requiredBits: recipe.bitsCost, requiredSkill, requiredSkillLabel, missingGate, schematicKnown: true };
  }
  if (!hasInt) {
    return { ok: false, reason: 'int', requiredInt: recipe.minInt, requiredBits: recipe.bitsCost, requiredSkill, requiredSkillLabel, missingGate, schematicKnown: true };
  }
  if ((actor.bits ?? 0) < recipe.bitsCost) {
    return { ok: false, reason: 'bits', requiredInt: recipe.minInt, requiredBits: recipe.bitsCost, requiredSkill, requiredSkillLabel, missingGate: null, schematicKnown: true };
  }
  return { ok: true, requiredInt: recipe.minInt, requiredBits: recipe.bitsCost, requiredSkill, requiredSkillLabel, missingGate: null, schematicKnown: true };
}

export function getIntDetectionRadius(actor: TobActor): number {
  const effInt = getActorEffectiveInt(actor);
  if (effInt < 14) return 0;
  return Math.min(8, Math.floor((effInt - 12) / 2) + 1);
}

export function scanIntPassiveDetection(state: TobGameState): number {
  const radius = getIntDetectionRadius(state.player);
  if (radius <= 0) return 0;
  let found = 0;
  const px = state.player.x;
  const py = state.player.y;
  for (let y = Math.max(1, py - radius); y <= Math.min(MAP_H - 2, py + radius); y++) {
    for (let x = Math.max(1, px - radius); x <= Math.min(MAP_W - 2, px + radius); x++) {
      const idx = idxOf(x, y);
      const t = state.tiles[idx];
      if (!t?.isHiddenCache || state.explored[idx] === 1) continue;
      state.explored[idx] = 1;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ax = x + dx;
          const ay = y + dy;
          if (!inBounds(ax, ay)) continue;
          const ai = idxOf(ax, ay);
          if (state.tiles[ai]?.kind === 'vault_door') state.explored[ai] = 1;
        }
      }
      found++;
      state.recentPopups.push({ x, y, text: 'CACHE SENSED', color: '#38bdf8' });
    }
  }
  if (found > 0) {
    pushLog(
      state,
      `Your sharp intellect catches a hollow seam — ${found} hidden Chrome Cache${found > 1 ? 's' : ''} mapped nearby!`,
      'system'
    );
  }
  return found;
}

export function rollStrengthKnockbackResist(
  defender: TobActor,
  attacker: TobActor,
  rng: () => number = Math.random,
  attackerBonus = 0
): { resisted: boolean; defScore: number; atkScore: number } {
  const treadBrace = hasCybernetic(defender, 'hydraulic_treads') ? 4 : 0;
  const defScore = Math.floor(rng() * 10) + 1 + attrMod(getActorEffectiveStr(defender)) + treadBrace;
  const atkScore = Math.floor(rng() * 10) + 1 + attrMod(getActorEffectiveStr(attacker)) + attackerBonus;
  return { resisted: defScore >= atkScore + 2, defScore, atkScore };
}

/** Strength modifier (Strength 20) a plain pickaxe needs behind it to bite whole chrome. */
export const CHROME_DIG_MOD = 2;

/** What one blow takes off a wall. Digging is meant to be slow: see getWallDig for what can be dug at all. */
export function getStrengthBreachDamage(
  actor: TobActor,
  tileKind: TileKind,
  hasPickaxe: boolean,
  bestPV: number,
  material?: WallMaterial,
  hasVibroPick = false
): number {
  const strBonus = Math.max(0, attrMod(getActorEffectiveStr(actor)));
  const arm = Math.floor(strBonus / 2);
  // Against 14 HP of salt, 24 of stone and 48 of chrome: a plain pick takes 5, 8 and (once strong enough) 12 blows.
  if (hasPickaxe) return (3 + arm) * (hasVibroPick ? 2 : 1);
  if (material === 'chrome' || tileKind === 'vault_door') return strBonus >= CHROME_DIG_MOD ? 2 : 1;
  return bestPV >= 8 || strBonus >= 2 ? 2 + arm : 1;
}

export function getHazardAvoidanceChance(actor: TobActor): number {
  const agiMod = attrMod(getActorEffectiveAgi(actor));
  let chance = agiMod > 0 ? Math.min(0.45, agiMod * 0.08) : 0;
  if (actor.mutations.includes('multiple_legs')) {
    chance = Math.min(0.65, chance + getMultipleLegsProfile(getBaseMutationRank(actor, 'multiple_legs')).hazardAvoidBonus);
  }
  if (isOverburdened(actor)) chance *= 0.5;
  return chance;
}

export function getRitualRecruitCost(player: TobActor, npc: TobActor): number {
  const delta = attrMod(getActorEffectiveEgo(player)) - attrMod(getActorEffectiveWil(npc));
  return Math.max(100, Math.min(175, 150 - delta * 10));
}

export function getInstalledCybernetics(actor: TobActor): CyberneticId[] {
  const list: CyberneticId[] = [];
  if (actor.cybernetic) list.push(actor.cybernetic);
  if (Array.isArray(actor.installedCybernetics)) {
    for (const c of actor.installedCybernetics) {
      if (!list.includes(c)) list.push(c);
    }
  }
  return list;
}

export function hasCybernetic(actor: TobActor, id: CyberneticId): boolean {
  return actor.cybernetic === id || Boolean(actor.installedCybernetics?.includes(id));
}

export function getPlayerFovRadius(player: TobActor, depth?: number): number {
  let r = hasCybernetic(player, 'night_vision') ? 13 : 9;
  if (hasCybernetic(player, 'nocturnal_thermograph')) r += 2;
  if (player.mutations.includes('lantern_eyes')) r += 3;
  r += sumEquippedStatBonus(player, 'fovBonus');
  if (depth === 0 && player.defects?.includes('sun_blind')) r -= 3;
  return Math.max(3, r);
}

/** Phase 13.3: Nocturnal Thermograph detects warm living/non-robot creatures through walls within 8 tiles. */
export function isActorThermallyDetected(state: TobGameState, actor: TobActor): boolean {
  if (!hasCybernetic(state.player, 'nocturnal_thermograph')) return false;
  if (actor.hp <= 0 || actor.isPlayer) return false;
  if (actor.faction === 'robots' || actor.faction === 'newly_sentient' || actor.aiRole === 'turret') return false;
  const dist = Math.hypot(actor.x - state.player.x, actor.y - state.player.y);
  return dist <= 8.5;
}

/** Phase 13.3: Applies active Clairvoyance scrying window into visible & explored arrays. */
export function applyClairvoyanceToFov(state: TobGameState): void {
  const cv = state.clairvoyance;
  if (!cv || cv.turnsLeft <= 0) return;
  const r2 = cv.radius * cv.radius + 0.5;
  for (let y = Math.max(0, cv.y - cv.radius); y <= Math.min(MAP_H - 1, cv.y + cv.radius); y++) {
    for (let x = Math.max(0, cv.x - cv.radius); x <= Math.min(MAP_W - 1, cv.x + cv.radius); x++) {
      const dx = x - cv.x;
      const dy = y - cv.y;
      if (dx * dx + dy * dy <= r2) {
        const i = idxOf(x, y);
        state.visible[i] = 1;
        state.explored[i] = 1;
      }
    }
  }
}

/** Phase 13.1: biome of the zone the pilgrim stands in (settlement outskirts resolve to their origin biome). */
export function getCurrentZoneBiome(state: TobGameState): OverworldBiome | undefined {
  const ow = state.overworld[owIdxOf(state.owX, state.owY)];
  if (!ow) return undefined;
  if (state.viewMode === 'overworld') return ow.biome;
  return getSubScreenBiome(ow.biome, state.subX ?? 1, state.subY ?? 1, ow.originBiome);
}

/** Phase 13.1: a torch post, hearth or open flame within 4 tiles, or carried flare-light. */
export function isPlayerLit(state: TobGameState): boolean {
  const p = state.player;
  if ((p.lightTurns ?? 0) > 0) return true;
  if (p.bodyParts.some((bp) => !bp.severed && bp.equipped?.lightSource)) return true;
  if (state.viewMode !== 'local' || !state.tiles?.length) return false;
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      const x = p.x + dx;
      const y = p.y + dy;
      if (!inBounds(x, y)) continue;
      const t = state.tiles[idxOf(x, y)];
      if (t && (t.feature === 'torch' || t.feature === 'hearth' || t.feature === 'brazier' || (t.fireTurns ?? 0) > 0)) return true;
    }
  }
  return false;
}

/** Phase 13.1: open-sky radius modifier from the clock (night, heat-shimmer); 0 underground. */
export function getSurfaceVisionModForState(state: TobGameState): number {
  if (state.depth !== 0) return 0;
  const p = state.player;
  return getSurfaceVisionModifier({
    phase: getClockPhase(state.turn),
    depth: state.depth,
    biome: getCurrentZoneBiome(state),
    hasNightVision: hasCybernetic(p, 'night_vision') || hasCybernetic(p, 'nocturnal_thermograph'),
    hasLightMutation: p.mutations.includes('lantern_eyes'),
    fovBonus: sumEquippedStatBonus(p, 'fovBonus'),
    lit: isPlayerLit(state),
  });
}

/** Phase 13.1: the pilgrim's sight radius in this state (base radius + clock/biome surface modifier). */
export function getStateFovRadius(state: TobGameState): number {
  return Math.max(3, getPlayerFovRadius(state.player, state.depth) + getSurfaceVisionModForState(state));
}

export function getPlayerThermalProtection(p: TobActor): ThermalProtection {
  if (hasCybernetic(p, 'dermal_insulation') || p.mealBuff?.id === 'thermal_carapace') return 'insulated';
  if (hasThermalGear(p) || p.mutations.includes('cryo_glands')) return 'gear';
  return 'none';
}

/** Phase 13.1: surface ambient (°) where the pilgrim stands; null underground. */
export function getPlayerAmbientTemp(state: TobGameState): number | null {
  if (state.depth !== 0) return null;
  return getSurfaceAmbientTemp(getCurrentZoneBiome(state), state.turn);
}

export function isPlayerChilled(state: TobGameState): boolean {
  const ambient = getPlayerAmbientTemp(state);
  return ambient !== null && isChilledAmbient(ambient, getPlayerThermalProtection(state.player));
}

export function getPlayerHeatThirstMultiplier(state: TobGameState): number {
  const ambient = getPlayerAmbientTemp(state);
  return ambient === null ? 1 : getHeatThirstMultiplier(ambient, getPlayerThermalProtection(state.player));
}

/** Body temperature the pilgrim drifts toward: surface ambient (softened by thermal gear) or a neutral 25. */
export function getPlayerBodyTempTarget(state: TobGameState): number {
  const ambient = getPlayerAmbientTemp(state);
  return ambient === null ? NEUTRAL_TEMP : getExposedBodyTarget(ambient, getPlayerThermalProtection(state.player));
}

export function announceClockPhase(state: TobGameState, biome: string | undefined, placeName: string): void {
  const t = getTobTime(state.turn);
  pushLog(state, `${t.icon} ${formatClockReadout(t)} — ${describePhaseArrival(t.phase, biome, placeName)}`, 'system');
}

export function inferWeaponClass(item: Pick<TobItem, 'name' | 'weaponClass'>): WeaponClass {
  if (item.weaponClass) return item.weaponClass;
  const n = item.name.toLowerCase();
  if (n.includes('dagger') || n.includes('short sword') || n.includes('knife')) return 'short_blade';
  if (n.includes('axe') || n.includes('cleaver')) return 'axe';
  if (n.includes('cudgel') || n.includes('hammer') || n.includes('maul') || n.includes('mace') || n.includes('club') || n.includes('staff')) {
    return 'cudgel';
  }
  return 'long_blade';
}

export function getMissileAmmoKind(missile: TobItem | null): AmmoKind {
  if (!missile) return 'arrow';
  if (missile.ammoKind) return missile.ammoKind;
  const n = missile.name.toLowerCase();
  if (n.includes('rifle') || n.includes('musket') || n.includes('revolver')) return 'slug';
  if (n.includes('laser') || n.includes('electro') || n.includes('freezing') || n.includes('phase') || n.includes('plasma')) {
    return 'cell';
  }
  return 'arrow';
}

export function getActorAmmoCount(actor: TobActor, kind: AmmoKind): number {
  if (actor.ammoPool) return actor.ammoPool[kind] ?? 0;
  return actor.ammo ?? 0;
}

/** Guns that burn Energy Cells, the recoilers and the bracelets all take a socketed power cell. */
export function canHoldPowerCell(item: TobItem): boolean {
  return (
    Boolean(item.recoilerKind || item.reprogrammable) ||
    item.gadgetKind === 'hologram_bracelet' ||
    item.gadgetKind === 'force_bracelet' ||
    firesCells(item)
  );
}

export function firesCells(item: TobItem): boolean {
  return item.kind === 'weapon' && item.slot === 'missile' && getMissileAmmoKind(item) === 'cell';
}

/** Shots this shooter can still fire: body current if the gun is Jacked, then its socketed cell, then loose ammunition. */
export function getShotsLeft(actor: TobActor, missile: TobItem | null): number {
  const kind = getMissileAmmoKind(missile);
  const loose = getActorAmmoCount(actor, kind);
  if (!missile || kind !== 'cell') return loose;
  const body = !hasItemMod(missile, 'jacked')
    ? 0
    : hasCybernetic(actor, 'biodynamic_power_plant')
      ? Infinity
      : actor.abilities?.find((a) => a.id === 'electrical_generation')?.charges ?? 0;
  return body + (missile.powerCell ? missile.cellCharge ?? 0 : 0) + loose;
}

/** Takes one shot from wherever `getShotsLeft` found it, in the same order. */
export function spendShot(actor: TobActor, missile: TobItem): void {
  const kind = getMissileAmmoKind(missile);
  if (kind === 'cell') {
    if (hasItemMod(missile, 'jacked')) {
      if (hasCybernetic(actor, 'biodynamic_power_plant')) return;
      if ((actor.abilities?.find((a) => a.id === 'electrical_generation')?.charges ?? 0) > 0) {
        actor.abilities = actor.abilities.map((a) =>
          a.id === 'electrical_generation' ? { ...a, charges: a.charges - 1 } : a
        );
        return;
      }
    }
    if (missile.powerCell && (missile.cellCharge ?? 0) > 0) {
      const drain = actor.defects?.includes('static_leak') ? 2 : 1;
      updateHeldItem(actor, missile.id, (it) => ({ ...it, cellCharge: Math.max(0, (it.cellCharge ?? 0) - drain) }));
      return;
    }
  }
  const pool = { ...(actor.ammoPool ?? { arrow: actor.ammo ?? 0, slug: 0, cell: 0 }) };
  pool[kind] = Math.max(0, (pool[kind] ?? 0) - 1);
  actor.ammoPool = pool;
  if (actor.isPlayer) actor.ammo = pool.arrow + pool.slug + pool.cell;
}

/** Phase 23: rusts the item on this limb and says so. The limb must belong to a cloned actor. */
function rustPart(state: TobGameState, actor: TobActor, part: BodyPart, cause: string): void {
  if (!part.equipped) return;
  const it: TobItem = { ...part.equipped, rusted: true };
  part.equipped = it;
  if (actor.isPlayer) {
    pushLog(state, `${cause} eats into your ${it.name}: it rusts (${describeRustPenalty(it)}). A tinker can scour it.`, 'damage');
    state.recentPopups.push({ x: actor.x, y: actor.y, text: 'RUSTED', color: '#c2410c' });
  } else if (actor.isFollower || state.visible[idxOf(actor.x, actor.y)] === 1) {
    pushLog(state, `${cause} rusts ${actor.name}'s ${it.name}.`, actor.isFollower ? 'damage' : 'info');
  }
}

/**
 * Phase 23: may rust one piece of exposed metal on this actor (preferring the given slots).
 * Draws from the sim RNG only when something on them could rust, so bare or chrome-clad actors
 * leave every roll where it was.
 */
export function rustActorGear(state: TobGameState, actor: TobActor, chance: number, prefer: BodyPartSlot[], cause: string): boolean {
  if (hasArt(actor, 'rustless_hand') || actor.golem) return false;
  if (chance <= 0 || actor.hp <= 0 || !hasRustableGear(actor.bodyParts)) return false;
  if (nextRand(state) >= chance) return false;
  const partId = pickRustTarget(actor.bodyParts, prefer, nextRand(state));
  const part = partId ? actor.bodyParts.find((bp) => bp.id === partId) : undefined;
  if (!part) return false;
  rustPart(state, actor, part, cause);
  return true;
}

/** Phase 23: the weapon that struck a rusting hide may rust in turn. */
export function rustWieldedWeapon(state: TobGameState, actor: TobActor, weaponName: string, chance: number, cause: string): void {
  if (hasArt(actor, 'rustless_hand') || actor.golem) return;
  const part = actor.bodyParts.find(
    (bp) => !bp.severed && bp.slot === 'hand' && bp.equipped?.kind === 'weapon' && bp.equipped.name === weaponName
  );
  if (!part?.equipped || part.equipped.rusted || !isRustProne(part.equipped) || chance <= 0) return;
  if (nextRand(state) >= chance) return;
  rustPart(state, actor, part, cause);
}

/** Replaces an item in the pack or in hand with a changed copy. */
export function updateHeldItem(actor: TobActor, itemId: string, change: (item: TobItem) => TobItem): void {
  actor.inventory = actor.inventory.map((it) => (it.id === itemId ? change(it) : it));
  for (const bp of actor.bodyParts) if (bp.equipped?.id === itemId) bp.equipped = change(bp.equipped);
}

export function findHeldItem(actor: TobActor, itemId: string): TobItem | undefined {
  return (
    actor.inventory.find((it) => it.id === itemId) ??
    actor.bodyParts.find((bp) => bp.equipped?.id === itemId)?.equipped ??
    undefined
  );
}

export function hasEquippedWeaponClass(actor: TobActor, cls: WeaponClass): boolean {
  return actor.bodyParts.some(
    (bp) => !bp.severed && bp.slot === 'hand' && bp.equipped?.kind === 'weapon' && inferWeaponClass(bp.equipped) === cls
  );
}

/** AV of the gear on every intact part, less rust. What floats beside a body hangs on nothing, so Bearing leaves it alone. */
function sumGearAV(actor: TobActor, floating: boolean): number {
  let worn = 0;
  for (const part of actor.bodyParts) {
    if (!part.severed && part.equipped?.av && (part.slot === 'floating') === floating) worn += Math.max(0, part.equipped.av - getRustPenalty(part.equipped).av);
  }
  return worn;
}

/** Worn armour before Bearing (tobVows). */
export function getWornAV(actor: TobActor): number {
  return sumGearAV(actor, false);
}

/** How much worn AV the pilgrim can really use (tobVows). Render-safe. */
export function getBearing(actor: TobActor): number {
  const skills = (hasSkill(actor, 'tac_steel_skin') ? 2 : 0) + (hasSkill(actor, 'tac_veteran') ? 3 : 0);
  return computeBearing(attrMod(getActorEffectiveStr(actor)), attrMod(actor.attrs.int), actor.vow, skills);
}

/** Vow of the Still Mind: the full ward, 0 without the vow. */
export function getWardMax(actor: TobActor): number {
  if (!actor.isPlayer || actor.vow !== 'mind') return 0;
  return getWardMaxFor(actor.level, attrMod(Math.max(actor.attrs.ego, actor.attrs.wil)));
}

export function getActorAV(actor: TobActor): number {
  let av = actor.baseAV + (actor.glowcrust ? 1 : 0) - (actor.cleavePenalty ?? 0);
  av += actor.naturalAV ?? 0;
  if (actor.mutations.includes('carapace')) av += 2 + getMutationRank(actor, 'carapace');
  if (actor.defects?.includes('brittle_bones')) av = Math.max(0, av - 2);
  if (hasCybernetic(actor, 'dermal_insulation')) av += 1;
  if (hasCybernetic(actor, 'subdermal_aegis_weave')) av += 2;
  if (actor.mealBuff?.id === 'thermal_carapace' || actor.mealBuff?.id === 'vitality_brew') av += 2;
  if (
    actor.isPlayer &&
    actor.skills?.includes('long_blade_stance') &&
    (actor.stance ?? 'dueling') === 'defensive' &&
    hasEquippedWeaponClass(actor, 'long_blade')
  ) {
    av += 1;
  }
  if (getSkillTurns(actor, 'tac_steel_skin') > 0) av += BRACE_AV;
  if (hasSkill(actor, 'tac_veteran')) av += 1;
  if (hasArt(actor, 'brine_ward')) av += 2;
  if (actor.isPlayer && actor.pitonAnchor && actor.x === actor.pitonAnchor.x && actor.y === actor.pitonAnchor.y) {
    av += PITON_AV_BONUS;
  }
  const worn = getWornAV(actor);
  av += sumGearAV(actor, true);
  // Bearing binds the pilgrim (including swapped hosts), while NPC creatures wear what they were made for.
  av += actor.isPlayer ? countWornAV(worn, getBearing(actor), actor.vow) : worn;
  return Math.max(0, av);
}

export function getActorDV(actor: TobActor): number {
  let dv = actor.baseDV + attrMod(getActorEffectiveAgi(actor)) + (actor.shadeTurns > 0 ? 10 : 0) - (actor.glowcrust ? 1 : 0);
  if (hasCybernetic(actor, 'optical_bioscanner')) dv += 1;
  if (hasCybernetic(actor, 'subdermal_aegis_weave')) dv += 1;
  if (actor.mutations.includes('wings')) dv += 1 + getMutationRank(actor, 'wings');
  if (actor.mutations.includes('prehensile_tail')) dv += 1;
  if (actor.mealBuff?.id === 'vitality_brew') dv += 2;
  else if (actor.mealBuff?.id === 'hearth_warmed') dv += 1;
  if (actor.isPlayer && actor.skills?.includes('long_blade_stance') && hasEquippedWeaponClass(actor, 'long_blade')) {
    const st = actor.stance ?? 'dueling';
    if (st === 'defensive') dv += 2;
    else if (st === 'aggressive') dv -= 2;
  }
  if (hasSkill(actor, 'tac_footwork')) dv += 1;
  if (hasSkill(actor, 'tac_veteran')) dv += 1;
  if (getSkillTurns(actor, 'ac_slip') > 0) dv += SLIP_DV;
  if (getSkillTurns(actor, 'ac_blur') > 0) dv += BLUR_DV;
  if (getSkillTurns(actor, 'axe_berserk') > 0) dv -= BERSERK_DV;
  if (hasArt(actor, 'brine_ward')) dv += 2;
  if (actor.vow === 'wind') dv += Math.max(0, attrMod(getActorEffectiveAgi(actor)));
  else if (actor.vow === 'iron') dv -= IRON_DV_COST;
  else if (actor.vow === 'maker') dv -= MAKER_DV_COST;
  for (const part of actor.bodyParts) {
    if (!part.severed && part.equipped?.dv) {
      dv += part.equipped.dv - getRustPenalty(part.equipped).dv;
    }
  }
  return Math.max(1, dv);
}

export interface WeaponProfile {
  name: string;
  diceCount: number;
  diceSides: number;
  dmgBonus: number;
  pv: number;
  maxPV?: number;
  uncappedPV?: number;
  isVibro?: boolean;
  hitBonus: number;
  canDismember: boolean;
  weaponClass?: WeaponClass;
  /** Fired from a bow or gun (archery skills apply). */
  isMissile?: boolean;
  /** Crits on a natural 19-20. */
  expandedCrit?: boolean;
  /** Every mod on the weapon. PV, damage and hit bonuses are already in the numbers above. */
  mods?: WeaponModKind[];
  /** Made for the off hand: no accuracy penalty there, and it finds its opening more often. */
  offhand?: boolean;
  /** Chance for a penetrating hit to open a bleed, and how long it runs. */
  bleedChance?: number;
  bleedTurns?: number;
  /** Extra penetration when charging. Weapons with this never skip their swing on a charge. */
  chargePV?: number;
}

export function getActorEffectiveQuickness(
  actor: TobActor,
  clockCtx?: { turn: number; depth: number }
): number {
  let gearQn = 0;
  for (const bp of actor.bodyParts) {
    if (!bp.severed && bp.equipped?.quicknessBonus) {
      gearQn += bp.equipped.quicknessBonus;
    }
  }
  let solarQn = 0;
  if (clockCtx && actor.mutations.includes('photosynthetic_skin')) {
    const photo = getPhotosyntheticProfile(
      getBaseMutationRank(actor, 'photosynthetic_skin'),
      getClockPhase(clockCtx.turn),
      clockCtx.depth
    );
    solarQn = photo.quicknessBonus;
  }
  return computeEffectiveQuickness(actor.quickness, gearQn + solarQn, 0);
}

export function getActorMoveSpeed(actor: TobActor): number {
  let gearMs =
    (hasCybernetic(actor, 'spring_tendons') ? 20 : 0) +
    (hasCybernetic(actor, 'hydraulic_treads') ? 15 : 0) +
    (hasSkill(actor, 'tac_fleet') ? 10 : 0) +
    (hasArt(actor, 'salt_road') ? 15 : 0) -
    (actor.vow === 'iron' ? IRON_SPEED_COST : 0);
  if (actor.mutations.includes('multiple_legs')) {
    gearMs += getMultipleLegsProfile(getBaseMutationRank(actor, 'multiple_legs')).moveSpeedBonus;
  }
  for (const bp of actor.bodyParts) {
    if (!bp.severed && bp.equipped?.moveSpeedBonus) {
      gearMs += bp.equipped.moveSpeedBonus;
    }
  }
  return computeEffectiveMoveSpeed(
    actor.moveSpeed ?? 100,
    gearMs,
    actor.sprintTurns > 0,
    actor.isPlayer && isOverburdened(actor)
  );
}

export function getActorMoveCost(actor: TobActor): number {
  return computeMoveEnergyCost(getActorMoveSpeed(actor));
}

/** How often an extra hand swings, and the to-hit it gives up when it does. */
export function getOffhandTerms(attacker: TobActor, weapon: WeaponProfile): { chance: number; penalty: number } {
  const flurry = attacker.isPlayer && Boolean(attacker.skills?.includes('short_blade_flurry')) && weapon.weaponClass === 'short_blade';
  return {
    chance: flurry ? 0.9 : weapon.offhand ? BALANCED_OFFHAND_SWING_CHANCE : OFFHAND_SWING_CHANCE,
    penalty: weapon.offhand ? 0 : OFFHAND_HIT_PENALTY,
  };
}

/** Flat bonuses the skill trees give a melee weapon of this class (player only). */
function getWeaponSkillBonus(actor: TobActor, wClass: WeaponClass | undefined): { hit: number; pv: number; dmg: number; expandedCrit: boolean } {
  const out = { hit: 0, pv: 0, dmg: 0, expandedCrit: false };
  if (!actor.isPlayer) return out;
  if (hasArt(actor, 'rustless_hand')) { out.hit += 1; out.pv += 1; }
  if (actor.vow === 'eye') out.hit -= EYE_MELEE_HIT_COST;
  if (!wClass) return out;
  if (wClass === 'long_blade') {
    if (hasSkill(actor, 'lb_discipline')) out.hit += 1;
    if (hasSkill(actor, 'lb_master')) { out.dmg += 2; out.expandedCrit = true; }
  } else if (wClass === 'axe') {
    if (hasSkill(actor, 'axe_hew')) out.dmg += 1;
    if (getSkillTurns(actor, 'axe_berserk') > 0) { out.pv += 2; out.dmg += 2; }
  } else if (wClass === 'short_blade') {
    if (hasSkill(actor, 'sb_quick_hands')) out.hit += 1;
    if (hasSkill(actor, 'sb_rapid_jab')) out.expandedCrit = true;
  } else if (wClass === 'cudgel') {
    if (hasSkill(actor, 'cg_shatterer')) out.expandedCrit = true;
  }
  return out;
}

/** A body that has hands, and every one of them severed. Beasts without hands are never armless. */
export function isArmless(actor: TobActor): boolean {
  const hands = actor.bodyParts.filter((bp) => bp.slot === 'hand');
  return hands.length > 0 && hands.every((bp) => bp.severed);
}

/** Burrowing Claws, with a hand left to dig with. */
export function hasDiggingClaws(actor: TobActor): boolean {
  return actor.mutations.includes('burrowing_claws') && !isArmless(actor);
}

export function getActorWeapons(actor: TobActor): WeaponProfile[] {
  // Vow of the Maker's Hand: the harness drives the blow when the mind behind it is the better arm.
  const strBonus = attrMod(actor.vow === 'maker' ? Math.max(getActorEffectiveStr(actor), actor.attrs.int) : getActorEffectiveStr(actor));
  // The pilgrim's short blades go in by quickness or by weight, whichever is better.
  const edgeBonus = actor.isPlayer ? Math.max(strBonus, attrMod(getActorEffectiveAgi(actor))) : strBonus;
  const carbideBonus = hasCybernetic(actor, 'carbide_hand_bones') ? 2 : 0;
  const weapons: WeaponProfile[] = [];

  for (const part of actor.bodyParts) {
    if (part.severed) continue;
    const eq = part.equipped;
    if (part.slot !== 'hand' && !(part.slot === 'missile' && eq?.slot === 'hand')) continue;
    if (eq && eq.kind === 'weapon') {
      const wClass = inferWeaponClass(eq);
      const push = wClass === 'short_blade' ? edgeBonus : strBonus;
      const lbActive =
        actor.isPlayer &&
        actor.skills?.includes('long_blade_stance') &&
        wClass === 'long_blade';
      const st = actor.stance ?? 'dueling';
      const stancePV = lbActive ? (st === 'aggressive' ? 2 : st === 'dueling' ? 1 : 0) : 0;
      const stanceHit = lbActive && st === 'dueling' ? 2 : 0;
      const stanceDmg = lbActive && st === 'aggressive' ? 2 : 0;
      const sk = getWeaponSkillBonus(actor, wClass);
      const mealPV = (actor.mealBuff?.id === 'sand_strider' ? 1 : 0) + sk.pv;
      const mealHit = (actor.mealBuff?.id === 'sand_strider' ? 2 : 0) + (hasCybernetic(actor, 'optical_bioscanner') ? 2 : 0) + sk.hit;
      const rust = getRustPenalty(eq);
      const sharpPV = (eq.basePV ?? 4) + carbideBonus + stancePV + mealPV;
      const basePV = sharpPV - rust.pv;
      const maxPV = (eq.maxPV ?? sharpPV + 2) + carbideBonus + stancePV + mealPV - rust.pv;
      weapons.push({
        name: eq.name,
        diceCount: eq.diceCount ?? 1,
        diceSides: eq.diceSides ?? 4,
        dmgBonus: (eq.dmgBonus ?? 0) + stanceDmg + sk.dmg - rust.dmg,
        expandedCrit: sk.expandedCrit,
        pv: Math.max(1, Math.min(maxPV, basePV + push)),
        maxPV,
        uncappedPV: Math.max(1, basePV + push),
        isVibro: Boolean(eq.isVibro),
        hitBonus: (eq.hitBonus ?? 0) + stanceHit + mealHit,
        canDismember: Boolean(eq.canDismember) || (wClass === 'axe' && Boolean(actor.skills?.includes('axe_cleave'))),
        weaponClass: wClass,
        offhand: Boolean(eq.offhand),
        mods: getItemMods(eq),
      });
    }
  }

  if (weapons.length === 0) {
    if (hasSkill(actor, 'rs_open_hand') && !isArmless(actor)) {
      // Resolve: a body with a will behind it needs no weapon. Every free hand strikes.
      const fists = getOpenHandFists(actor.level);
      const will = Math.max(strBonus, attrMod(getActorEffectiveWil(actor)));
      const hands = actor.bodyParts.filter((bp) => bp.slot === 'hand' && !bp.severed).length;
      for (let i = 0; i < Math.min(2, hands); i++) {
        weapons.push({
          name: i === 0 ? 'open hand' : 'other hand',
          diceCount: fists.diceCount,
          diceSides: fists.diceSides,
          dmgBonus: carbideBonus,
          pv: Math.max(1, Math.min(fists.maxPV + carbideBonus, fists.basePV + carbideBonus + will)),
          maxPV: fists.maxPV + carbideBonus,
          uncappedPV: Math.max(1, fists.basePV + carbideBonus + will),
          hitBonus: 1,
          canDismember: false,
          offhand: true,
        });
      }
    } else if (hasDiggingClaws(actor)) {
      const claws = getClawsProfile(getMutationRank(actor, 'burrowing_claws'));
      weapons.push({
        name: 'digging claws',
        diceCount: 1,
        diceSides: claws.diceSides,
        dmgBonus: 0,
        pv: Math.max(1, Math.min(claws.maxPV + carbideBonus, claws.basePV + carbideBonus + strBonus)),
        maxPV: claws.maxPV + carbideBonus,
        uncappedPV: Math.max(1, claws.basePV + carbideBonus + strBonus),
        hitBonus: 1,
        canDismember: false,
      });
    } else if (hasCybernetic(actor, 'carbide_hand_bones') && !isArmless(actor)) {
      weapons.push({
        name: 'carbide fists',
        diceCount: 1,
        diceSides: 8,
        dmgBonus: 1,
        pv: Math.max(1, Math.min(10, 7 + strBonus)),
        maxPV: 10,
        uncappedPV: Math.max(1, 7 + strBonus),
        hitBonus: 1,
        canDismember: false,
      });
    } else if (isArmless(actor) && /fist/i.test(actor.naturalWeapon.name)) {
      // No hand left to make a fist: a kick while there are feet, else the forehead. A torso once went on
      // punching "with bare fists" after a Mantis Stalker took both arms.
      const feet = actor.bodyParts.some((bp) => bp.slot === 'feet' && !bp.severed);
      weapons.push({
        name: feet ? 'a desperate kick' : 'a headbutt',
        diceCount: 1,
        diceSides: feet ? 3 : 2,
        dmgBonus: 0,
        pv: Math.max(1, Math.min(feet ? 4 : 3, (feet ? 2 : 1) + strBonus)),
        maxPV: feet ? 4 : 3,
        uncappedPV: Math.max(1, (feet ? 2 : 1) + strBonus),
        hitBonus: -2,
        canDismember: false,
      });
    } else {
      const nw = actor.naturalWeapon;
      weapons.push({
        name: nw.name,
        diceCount: nw.diceCount,
        diceSides: nw.diceSides,
        dmgBonus: 0,
        pv: Math.max(1, Math.min(nw.maxPV, nw.basePV + strBonus)),
        maxPV: nw.maxPV,
        uncappedPV: Math.max(1, nw.basePV + strBonus),
        hitBonus: 0,
        canDismember: nw.name.includes('cleaver') || nw.name.includes('scythe') || nw.name.includes('maul'),
      });
    }
  }

  if (actor.mutations.includes('prehensile_tail')) {
    weapons.push({
      name: 'tail-lash',
      diceCount: 1,
      diceSides: 4,
      dmgBonus: 0,
      pv: Math.max(1, Math.min(7, 5 + strBonus)),
      hitBonus: 0,
      canDismember: false,
    });
  }

  if (actor.mutations.includes('horns')) {
    const head = actor.bodyParts.find((bp) => bp.slot === 'head');
    if (!head || !head.severed) {
      const horns = getHornsProfile(getMutationRank(actor, 'horns'));
      weapons.push({
        name: 'jagged horns',
        diceCount: 1,
        diceSides: horns.diceSides,
        dmgBonus: horns.dmgBonus,
        pv: Math.max(1, Math.min(horns.maxPV, horns.basePV + strBonus)),
        maxPV: horns.maxPV,
        uncappedPV: Math.max(1, horns.basePV + strBonus),
        hitBonus: horns.hitBonus,
        canDismember: false,
        bleedChance: horns.bleedChance,
        bleedTurns: horns.bleedTurns,
        chargePV: horns.chargePV,
      });
    }
  }

  if (actor.teeth && !actor.isPlayer) {
    const t = getTeethBonus(actor.teeth);
    for (const w of weapons) {
      w.hitBonus += t.hit;
      w.dmgBonus += t.dmg;
      w.pv += t.pv;
      if (w.maxPV !== undefined) w.maxPV += t.pv;
      if (w.uncappedPV !== undefined) w.uncappedPV += t.pv;
    }
  }

  return weapons;
}

export function getActorWeapon(actor: TobActor): WeaponProfile {
  return getActorWeapons(actor)[0];
}

// ============================================================================
// Recursive Shadowcasting FOV
// ============================================================================
const OCTANT_TRANSFORMS: readonly [number, number, number, number][] = [
  [1, 0, 0, 1],
  [0, 1, 1, 0],
  [0, -1, 1, 0],
  [-1, 0, 0, 1],
  [-1, 0, 0, -1],
  [0, -1, -1, 0],
  [0, 1, -1, 0],
  [1, 0, 0, -1],
];

export function computeFov(
  tiles: TileCell[],
  originX: number,
  originY: number,
  radius: number,
  visible: Uint8Array,
  explored: Uint8Array
): void {
  visible.fill(0);
  if (inBounds(originX, originY)) {
    const oIdx = idxOf(originX, originY);
    visible[oIdx] = 1;
    explored[oIdx] = 1;
  }

  const r2 = radius * radius;

  const castLight = (
    row: number,
    startSlope: number,
    endSlope: number,
    xx: number,
    xy: number,
    yx: number,
    yy: number
  ) => {
    if (startSlope < endSlope) return;
    let nextStart = startSlope;

    for (let j = row; j <= radius; j++) {
      let dx = -j - 1;
      const dy = -j;
      let blocked = false;

      while (dx <= 0) {
        dx += 1;
        const mapX = originX + dx * xx + dy * xy;
        const mapY = originY + dx * yx + dy * yy;
        const lSlope = (dx - 0.5) / (dy + 0.5);
        const rSlope = (dx + 0.5) / (dy - 0.5);

        if (startSlope < rSlope) continue;
        if (endSlope > lSlope) break;

        if (inBounds(mapX, mapY)) {
          if (dx * dx + dy * dy <= r2) {
            const i = idxOf(mapX, mapY);
            visible[i] = 1;
            explored[i] = 1;
          }

          const opaque = isSightBlocked(tiles[idxOf(mapX, mapY)]);
          if (blocked) {
            if (opaque) {
              nextStart = rSlope;
            } else {
              blocked = false;
              startSlope = nextStart;
            }
          } else if (opaque && j < radius) {
            blocked = true;
            castLight(j + 1, startSlope, lSlope, xx, xy, yx, yy);
            nextStart = rSlope;
          }
        }
      }
      if (blocked) break;
    }
  };

  for (const [xx, xy, yx, yy] of OCTANT_TRANSFORMS) {
    castLight(1, 1.0, 0.0, xx, xy, yx, yy);
  }
}

// ============================================================================
// Phase 3.5: Encumbrance (Weight), Trade Goods & Qud Stat Parity Helpers
// ============================================================================
export function getItemWeight(item: TobItem): number {
  if (isVesselItem(item)) {
    const tare = VESSEL_DEFS[item.vesselKind].tare;
    return Math.round((tare + getVesselDrams(item) * 0.25) * 100) / 100;
  }
  if (typeof item.weight === 'number') return item.weight;
  if (item.isTradeGood) return 0.5;
  if (item.kind === 'armor') return item.slot === 'body' ? 14 : 4;
  if (item.kind === 'weapon') {
    if (item.isPickaxe) return 8;
    if (item.slot === 'missile') return 6;
    if (item.weaponClass === 'axe' || item.weaponClass === 'cudgel') return 7;
    if (item.weaponClass === 'short_blade') return 2;
    return 5;
  }
  if (item.grenadeKind) return 1;
  if (item.kind === 'consumable') return 0.5;
  if (item.kind === 'limb') return 2;
  if (item.kind === 'relic') return 1.5;
  if (item.kind === 'ammo') return 2;
  if (item.kind === 'waterskin') return 4;
  return 1.5;
}

export function getActorCarryCap(actor: TobActor): number {
  let cap = Math.max(60, getActorEffectiveStr(actor) * 15);
  if (actor.mutations.includes('mule_spine')) cap += 75;
  if (actor.mutations.includes('multiple_legs')) {
    cap += getMultipleLegsProfile(getBaseMutationRank(actor, 'multiple_legs')).carryCapBonus;
  }
  if (hasCybernetic(actor, 'equipment_rack')) cap += 40;
  return cap;
}

export function getActorCarryWeight(actor: TobActor): number {
  let total = 0;
  for (const bp of actor.bodyParts) {
    if (bp.equipped) total += getItemWeight(bp.equipped);
  }
  for (const it of actor.inventory) {
    total += getItemWeight(it);
  }
  // Every dram of fresh water & flask liquid weighs 0.25 lbs (Qud standard)
  total += Math.max(0, actor.waterDrams) * 0.25;
  if (actor.flasks) {
    const flaskDrams = Object.values(actor.flasks).reduce((s, v) => s + (v ?? 0), 0);
    total += flaskDrams * 0.25;
  }
  return Math.round(total * 10) / 10;
}

export function isOverburdened(actor: TobActor): boolean {
  return getActorCarryWeight(actor) > getActorCarryCap(actor);
}

/** Logs the moment the pilgrim goes over, or back under, their carry limit. Call on every committed update. */
export function noteBurdenChange(prev: TobGameState, next: TobGameState): TobGameState {
  if (next === prev || next.gameOver || prev.player.id !== next.player.id) return next;
  const now = isOverburdened(next.player);
  if (now === isOverburdened(prev.player)) return next;
  const state = { ...next, logs: [...next.logs] };
  const load = `${getActorCarryWeight(state.player)}/${getActorCarryCap(state.player)} lbs`;
  pushLog(
    state,
    now
      ? `You are OVERBURDENED (${load}): every step takes twice as long, and you cannot Sprint, Charge or Juke.`
      : `You shed enough weight to move freely again (${load}).`,
    now ? 'damage' : 'system'
  );
  return state;
}

/** Overburdened pilgrims cannot burst into motion. Returns the refusal, or null when they can. */
export function refuseWhenOverburdened(prev: TobGameState, verb: string): TobGameState | null {
  if (!isOverburdened(prev.player)) return null;
  const s = cloneForMutation(prev);
  pushLog(
    s,
    `You carry too much to ${verb} (${getActorCarryWeight(prev.player)}/${getActorCarryCap(prev.player)} lbs). Drop, sell or scrap something.`,
    'info'
  );
  return s;
}

export function applyWillpowerCooldown(actor: TobActor, baseCooldown: number): number {
  // Under 16 it runs the other way: a weak will takes longer to gather itself.
  const wilOver = Math.max(-8, actor.attrs.wil - 16);
  const headMult = actor.mutations.includes('two_headed') ? 0.8 : 1;
  const mult = Math.max(0.35, (1 - wilOver * 0.05) * headMult);
  return Math.max(2, Math.round(baseCooldown * mult));
}
