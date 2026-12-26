/**
 * Caverns of Tob engine: raising Tob's Golem at the Pylon, what its catalyst does, and piloting it.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { buildBodyPlanParts } from '../tobAnatomy';
import { areActorsHostile } from '../tobFactions';
import { getLockedItemRefusal } from '../tobItemMeta';
import {
  GOLEM_CATALYST_DRAMS,
  GOLEM_DEAF,
  GOLEM_FRAMES,
  GOLEM_ID,
  type GolemFrameId,
  type GolemMake,
  type GolemTier,
  QUIRK_NUMBERS,
  getGolemCoreTier,
  getGolemQuirk,
  getGolemStats,
  isGolemActor,
  isGolemArmament,
  mountArmament,
} from '../tobGolem';
import { type LiquidKind, drainVessel, getVesselDrams, isVesselItem, isWaterLike } from '../tobLiquids';
import { swapActorBodies } from '../tobMind';
import type { BodyPart, TobActor, TobGameState, TobItem } from './model';
import { cloneForMutation, findOpenBeside, idxOf, inBounds, nextRand, pushLog, recordChronicleMilestone } from './core';
import { carryProvisions, detachNestedRefs, snapBackFromDomination } from './domination';
import { handleEnemyDeath } from './combat';
import { getPylonMissing } from './endings';
import { computeFov, getStateFovRadius } from './stats';

/** `vesselId` of the pilgrim's own drinking water, which no vessel item holds. */
export const GOLEM_RESERVE = 'reserve';

export interface GolemRecipe {
  frame: GolemFrameId;
  vesselId: string;
  weaponId: string;
  coreId: string;
}

export interface GolemStores {
  catalysts: Array<{ id: string; liquid: LiquidKind; drams: number }>;
  armaments: TobItem[];
  cores: Array<{ item: TobItem; tier: GolemTier }>;
}

/** Everything in the pack that could go into a Golem, best first. Render-safe. */
export function getGolemStores(state: TobGameState): GolemStores {
  const p = state.player;
  const catalysts: GolemStores['catalysts'] = p.inventory
    .filter((it) => isVesselItem(it) && it.liquidKind && !it.unidentified && !it.locked && getVesselDrams(it) >= GOLEM_CATALYST_DRAMS)
    .map((it) => ({ id: it.id, liquid: it.liquidKind as LiquidKind, drams: getVesselDrams(it) }));
  if (p.waterDrams >= GOLEM_CATALYST_DRAMS) catalysts.push({ id: GOLEM_RESERVE, liquid: 'water', drams: p.waterDrams });
  const weight = (it: TobItem) => ((it.diceCount ?? 1) * ((it.diceSides ?? 4) + 1)) / 2 + (it.dmgBonus ?? 0) + (it.basePV ?? 0);
  return {
    catalysts,
    armaments: p.inventory.filter(isGolemArmament).sort((a, b) => weight(b) - weight(a)),
    cores: p.inventory
      .flatMap((item) => {
        const tier = getGolemCoreTier(item);
        return tier ? [{ item, tier }] : [];
      })
      .sort((a, b) => b.tier - a.tier),
  };
}

/** Why no Golem can be raised here and now, or null. Render-safe. */
export function getGolemBar(state: TobGameState): string | null {
  if (state.golemBuilt) return 'One was raised already. The lattice remembers the shape and will not hold a second';
  if (state.domination) return 'It wants your own hands';
  if (!state.pylonEnding && getPylonMissing(state).length > 0) return GOLEM_DEAF;
  return null;
}

/** What the recipe would make, or null while a part of it is not in the pack. Render-safe. */
export function previewGolem(state: TobGameState, recipe: GolemRecipe): { make: GolemMake; weapon: TobItem; stats: ReturnType<typeof getGolemStats> } | null {
  const stores = getGolemStores(state);
  const cat = stores.catalysts.find((c) => c.id === recipe.vesselId);
  const weapon = stores.armaments.find((it) => it.id === recipe.weaponId);
  const core = stores.cores.find((c) => c.item.id === recipe.coreId);
  if (!GOLEM_FRAMES[recipe.frame] || !cat || !weapon || !core) return null;
  const make: GolemMake = { frame: recipe.frame, catalyst: cat.liquid, tier: core.tier, armament: weapon.name, core: core.item.name };
  return { make, weapon: mountArmament(weapon), stats: getGolemStats(make) };
}

function buildGolemBody(frame: GolemFrameId, weapon: TobItem): BodyPart[] {
  const parts = (buildBodyPlanParts(GOLEM_FRAMES[frame].plan, frame === 'gantry' ? ['multiple_arms'] : []) as BodyPart[]).map((bp) => ({ ...bp, severable: false }));
  const slot = weapon.slot === 'missile' ? 'missile' : 'hand';
  if (!parts.some((bp) => bp.slot === slot)) {
    parts.push({ id: 'golem_mount', label: 'Weapon Mount', slot, severable: false, severed: false, regrowTurns: 0, equipped: null });
  }
  parts.find((bp) => bp.slot === slot)!.equipped = weapon;
  if (frame === 'gantry') {
    const second = parts.find((bp) => bp.slot === 'hand' && !bp.equipped);
    if (second) {
      second.equipped = {
        id: `${weapon.id}-counterweight`, name: 'Mounted Counterweight', kind: 'weapon', slot: 'hand', glyph: '/', color: '#94a3b8',
        diceCount: 2, diceSides: 6, basePV: 8, maxPV: 12, weight: 0, valueDrams: 0, description: 'What the other arm is for.',
      };
    }
  }
  return parts;
}

/** Raises the Golem at the Pylon out of what the recipe names. All of it is spent. One per run. */
export function performAssembleGolem(prev: TobGameState, recipe: GolemRecipe): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local' || !prev.pylonPromptOpen) return prev;
  const state = cloneForMutation(prev);
  const bar = getGolemBar(prev);
  const lockedPart = !bar
    ? prev.player.inventory.find(
        (it) =>
          it.locked &&
          (it.id === recipe.weaponId || it.id === recipe.coreId || it.id === recipe.vesselId)
      )
    : undefined;
  if (lockedPart) {
    pushLog(state, getLockedItemRefusal(lockedPart, 'sacrifice to the Golem'), 'info');
    return state;
  }
  const plan = bar ? null : previewGolem(prev, recipe);
  if (!plan) {
    pushLog(state, `${bar ?? 'Something the recipe names is not in your pack'}.`, 'info');
    return state;
  }
  const spot = findOpenBeside(state, state.player.x, state.player.y, 3);
  if (!spot) {
    pushLog(state, 'There is no room here to raise a Golem.', 'info');
    return state;
  }
  if (recipe.vesselId === GOLEM_RESERVE) state.player.waterDrams -= GOLEM_CATALYST_DRAMS;
  state.player.inventory = state.player.inventory
    .filter((it) => it.id !== recipe.weaponId && it.id !== recipe.coreId)
    .map((it) => (it.id === recipe.vesselId ? drainVessel(it, GOLEM_CATALYST_DRAMS).item : it));
  state.golemBuilt = true;
  state.pylonPromptOpen = false;
  const { make, stats, weapon } = plan;
  const golem: TobActor = {
    id: GOLEM_ID,
    name: `Tob Golem (${GOLEM_FRAMES[make.frame].label})`,
    isPlayer: false,
    isFollower: true,
    isGolem: true,
    golem: make,
    aiRole: 'melee',
    faction: 'player',
    genotype: 'truekin',
    mutations: make.frame === 'gantry' ? ['multiple_arms'] : [],
    cybernetic: null,
    abilities: [],
    bodyParts: buildGolemBody(make.frame, weapon),
    x: spot.x,
    y: spot.y,
    hp: stats.hp,
    maxHp: stats.hp,
    attrs: { str: stats.str, agi: 16, tou: stats.tou, int: 14, wil: 18, ego: 12 },
    baseAV: stats.av,
    baseDV: stats.dv,
    quickness: stats.quickness,
    energy: 0,
    level: Math.max(12, state.player.level),
    xp: 0,
    xpReward: 0,
    glyph: 'G',
    color: '#fbbf24',
    spriteSlug: 'automaton',
    // What it falls back on when the armament is a gun with nothing in it.
    naturalWeapon: { name: 'ram', diceCount: 2, diceSides: 8, basePV: 8, maxPV: 13 },
    inventory: [],
    waterDrams: 0,
    thirst: 0,
    bleedTurns: 0,
    ammo: 0,
    ammoPool: { arrow: 0, slug: 0, cell: 0 },
    sprintTurns: 0,
    sprintCooldown: 0,
    salveTurns: 0,
    shadeTurns: 0,
    temp: 25,
    burnTurns: 0,
    freezeTurns: 0,
    poisonTurns: 0,
    glotrot: false,
    glowcrust: false,
    bits: 0,
    hitFlash: 0,
    aiState: 'idle',
    lastSeenPlayer: null,
  };
  state.enemies = [...state.enemies, golem];
  recordChronicleMilestone(
    state,
    'golem',
    `Assembled ${golem.name}`,
    `Raised with ${make.armament} and ${make.core} (${stats.hp} HP, AV ${stats.av}).`,
    'golem-built'
  );
  pushLog(state, `The lattice takes ${make.armament}, takes ${make.core}, and closes. ${golem.name} stands up out of the Pylon’s shadow (${stats.hp} HP, AV ${stats.av}). Press ' beside it to climb in.`, 'mutation');
  state.recentPopups.push({ x: spot.x, y: spot.y, text: 'GOLEM RAISED', color: '#fbbf24' });
  state.pendingAudio.push('mutation');
  return state;
}

/** Once a turn, after the ground has had its say: what the catalyst does for a Golem, led or piloted. */
export function tickGolem(state: TobGameState): void {
  if (state.viewMode !== 'local') return;
  const g = [state.player, ...state.enemies].find((e) => e.golem && e.hp > 0);
  if (!g) return;
  g.bleedTurns = 0;
  g.poisonTurns = 0;
  const quirk = getGolemQuirk(g);
  if (quirk === 'tidefed' && g.hp < g.maxHp && isWaterLike(state.tiles[idxOf(g.x, g.y)].liquid?.kind)) {
    g.hp = Math.min(g.maxHp, g.hp + QUIRK_NUMBERS.tide);
  } else if (quirk === 'quench') {
    let out = 0;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!inBounds(g.x + dx, g.y + dy)) continue;
        const t = state.tiles[idxOf(g.x + dx, g.y + dy)];
        if ((t.fireTurns ?? 0) <= 0) continue;
        t.fireTurns = 0;
        t.fireBy = undefined;
        out++;
      }
    if (out > 0 && state.visible[idxOf(g.x, g.y)] === 1) state.recentPopups.push({ x: g.x, y: g.y, text: 'QUENCH', color: '#7dd3fc' });
  } else if (quirk === 'radiant') {
    for (const e of [...state.enemies]) {
      if (e.id === g.id || e.hp <= 0 || Math.max(Math.abs(e.x - g.x), Math.abs(e.y - g.y)) !== 1 || !areActorsHostile(g, e, state.factionRep)) continue;
      e.hp -= QUIRK_NUMBERS.radiant;
      state.recentPopups.push({ x: e.x, y: e.y, text: `-${QUIRK_NUMBERS.radiant} FLUX`, color: '#bef264' });
      if (e.hp <= 0) handleEnemyDeath(state, e, g);
    }
  }
}

/** A blow of the Golem's that landed: acid eats armour, lava lights. Never moves the run's RNG. */
export function markGolemBlow(state: TobGameState, attacker: TobActor, defender: TobActor): void {
  const quirk = getGolemQuirk(attacker);
  if (quirk === 'corrode' && (defender.cleavePenalty ?? 0) < QUIRK_NUMBERS.corrodeCap) {
    defender.cleavePenalty = (defender.cleavePenalty ?? 0) + 1;
  } else if (quirk === 'ignite' && !defender.isBoss) {
    defender.burnTurns = Math.max(defender.burnTurns, QUIRK_NUMBERS.igniteTurns);
    defender.burnBy = undefined;
  }
}

/** Warm static: some blows find nothing there. Rolls only for a Golem cast with it. */
export function slipsBlow(state: TobGameState, victim: TobActor): boolean {
  if (getGolemQuirk(victim) !== 'static' || nextRand(state) >= QUIRK_NUMBERS.staticChance) return false;
  state.recentPopups.push({ x: victim.x, y: victim.y, text: 'STATIC', color: '#67e8f9' });
  return true;
}

/** The second casting: a Golem of Cloning Draught stands up once more where it fell. True when it did. */
export function recastGolem(state: TobGameState, g: TobActor): boolean {
  if (getGolemQuirk(g) !== 'recast' || g.golem!.recast) return false;
  g.golem = { ...g.golem!, recast: true };
  g.hp = Math.ceil(g.maxHp / 2);
  pushLog(state, `${g.name} comes apart, thinks better of it, and pours itself back into the same shape.`, 'mutation');
  state.recentPopups.push({ x: g.x, y: g.y, text: 'SECOND CASTING', color: '#f0abfc' });
  return true;
}

/** Bled into its joints: what a Golem of blood takes from a kill. */
export function feedGolem(state: TobGameState, killer: TobActor | undefined): void {
  if (!killer || getGolemQuirk(killer) !== 'bloodfed' || killer.hp <= 0 || killer.hp >= killer.maxHp) return;
  killer.hp = Math.min(killer.maxHp, killer.hp + QUIRK_NUMBERS.blood);
  state.recentPopups.push({ x: killer.x, y: killer.y, text: `+${QUIRK_NUMBERS.blood}`, color: '#4ade80' });
}

/**
 * Boards the assembled Golem, letting the pilgrim pilot it directly with no psychic tether decay. The pilgrim's
 * body rides in `domination.cockpit`, in no roster: it leaves every zone with the Golem and cannot be struck. Their
 * water and hunger come aboard too.
 */
export function performBoardGolem(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.domination || prev.viewMode !== 'local') return prev;
  const golem = prev.enemies.find((e) => isGolemActor(e) && e.hp > 0);
  if (!golem) {
    const s = cloneForMutation(prev);
    pushLog(s, 'There is no Golem here to board.', 'info');
    return s;
  }
  const state = cloneForMutation(prev);
  const target = state.enemies.find((e) => e.id === golem.id)!;
  if (Math.max(Math.abs(target.x - state.player.x), Math.abs(target.y - state.player.y)) > 1) {
    pushLog(state, 'You have to be standing at its hatch to climb in.', 'info');
    return state;
  }
  const origId = state.player.id;
  const pilgrim = state.player;
  carryProvisions(pilgrim, target);
  state.domination = {
    originalBodyId: origId,
    turnsLeft: 9999,
    bodyHpStart: pilgrim.hp,
    hostXpStart: target.xp ?? 0,
    golemPilot: true,
    cockpit: pilgrim,
  };
  const { nextPlayer, nextEnemies } = swapActorBodies(state.player, target, state.enemies, true);
  state.player = detachNestedRefs(nextPlayer);
  state.enemies = nextEnemies.filter((e) => e.id !== origId);
  state.player.energy = 100;
  state.lockedTargetId = null;
  computeFov(state.tiles, state.player.x, state.player.y, getStateFovRadius(state), state.visible, state.explored);
  pushLog(state, `You climb into the ${state.player.name} and seal the hatch. Press R to climb out.`, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'PILOTING GOLEM', color: '#fbbf24' });
  state.pendingAudio.push('mutation');
  return state;
}

/** Exits the Golem cockpit back to the pilgrim's original body. */
export function performExitGolem(prev: TobGameState): TobGameState {
  if (prev.gameOver || !prev.domination?.golemPilot) return prev;
  const state = cloneForMutation(prev);
  snapBackFromDomination(state, 'You unseal the Golem hatch and step out.');
  return state;
}
