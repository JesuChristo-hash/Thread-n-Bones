/**
 * Caverns of Tob engine: corpses, carrion, and Spray-a-Brain.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { actorHasHands } from '../tobAnatomy';
import { getLockedItemRefusal } from '../tobItemMeta';
import {
  type AnimateMaterial,
  type AnimateWake,
  EDGE_REFUSAL,
  OCCUPIED_REFUSAL,
  getAnimateRule,
  getAnimatedBody,
  getRisenBody,
} from '../tobAnimate';
import {
  BUTCHER_TURNS,
  CARRION_SCENT,
  CORPSE_GONE_AT,
  CORPSE_STATE_LABEL,
  type CorpseInfo,
  type CorpseSource,
  FEED_TURNS,
  getButcherYield,
  getCorpseBase,
  getCorpseState,
  getCorpseWeight,
  getRawMeal,
  getRisenLifespan,
  isCarrionFeeder,
} from '../tobCorpses';
import { type FactionId, getFactionDisplayName, hasTileLineOfSight } from '../tobFactions';
import { getFuel } from '../tobFire';
import { buildAnimatedActor } from '../tobMind';
import { getButcherPart } from '../tobRecipes';
import type { ContainerOwner, TobActor, TobGameState, TobItem } from './model';
import {
  MAP_H,
  MAP_W,
  bindStateMap,
  cloneForMutation,
  getActorAt,
  idxOf,
  inBounds,
  isHostileToPlayer,
  isSightBlocked,
  nextRand,
  owIdxOf,
  pushLog,
} from './core';
import { ITEM_TEMPLATES } from './itemTemplates';
import {
  buildBodyParts,
  computeFov,
  getActorMoveCost,
  getDiseaseExposureChance,
  getItemWeight,
  getStateFovRadius,
  rollToughnessSave,
} from './stats';
import { createItemFromTemplate } from './items';
import { isZoneTileWalkable } from './joinery';
import { isStoreGuarded } from './containers';
import { isInSettlementTown } from './towns';
import { type CrimeSceneInput, reportCrime, warnBeforeTheft } from './crime';
import { handleEnemyDeath } from './combat';
import { checkShot, noteShot } from './missiles';
import { performThrowGrenade } from './grenades';
import { stepToward } from './creatures';
import { isUndergrowthHere } from './chemistry';
import { advanceScheduler, hasVisibleHostile } from './scheduler';
import { createExoticItem } from './recipes';

// ============================================================================
// Quirk batch 8: corpses, carrion and Spray-a-Brain (rules in tobCorpses / tobAnimate)
// ============================================================================

export function corpseSourceOf(a: TobActor): CorpseSource {
  return { ...a, faction: a.beguiled?.fromFaction ?? a.faction };
}

/** Lays the body down where it fell. Called once, from handleEnemyDeath. */
export function dropCorpse(state: TobGameState, a: TobActor): void {
  const base = getCorpseBase(a.name);
  const w = a.naturalWeapon;
  const info: CorpseInfo = {
    base,
    faction: a.beguiled?.fromFaction ?? a.faction,
    level: a.level ?? 1,
    maxHp: a.maxHp,
    glyph: a.glyph,
    color: a.color,
    weapon: w
      ? { name: w.name, diceCount: w.diceCount, diceSides: w.diceSides, basePV: w.basePV, maxPV: w.maxPV }
      : { name: 'bite', diceCount: 1, diceSides: 4, basePV: 4, maxPV: 6 },
    av: a.baseAV ?? 0,
    dv: a.baseDV ?? 0,
    quickness: a.quickness ?? 100,
    diedTurn: state.turn,
    ...(a.isLegendary ? { legendary: true } : {}),
  };
  state.groundItems.push({
    id: `item-${state.nextId++}`,
    name: `${base} Corpse`,
    kind: 'consumable',
    glyph: '%',
    color: a.color,
    weight: getCorpseWeight(a.maxHp),
    valueDrams: 0,
    description: `The body of a ${base}. Eat it raw if you must, butcher it at a campfire for jerky, or leave it for whatever comes sniffing.`,
    corpse: info,
    x: a.x,
    y: a.y,
  });
}

/** Bodies left lying three days are gone: picked clean, dragged off, sunk into the ground. */
export function rotAwayCorpses(state: TobGameState): void {
  const gone = (it: TobItem) => Boolean(it.corpse) && state.turn - it.corpse!.diedTurn >= CORPSE_GONE_AT;
  if (state.groundItems.some(gone)) state.groundItems = state.groundItems.filter((it) => !gone(it));
}

/** What a corpse is now, for the pack and the Look line: "fresh", "turning" or "rotten". */
export function getCorpseFreshness(state: TobGameState, item: TobItem): string | null {
  return item.corpse ? CORPSE_STATE_LABEL[getCorpseState(item.corpse.diedTurn, state.turn)] : null;
}

/** A risen corpse's slurry has given out: it falls, and leaves nothing. */
export function crumbleRisen(state: TobGameState, npc: TobActor): void {
  if (state.visible[idxOf(npc.x, npc.y)] === 1) {
    pushLog(state, `The slurry gives out: the ${npc.name} folds up and is only meat again, then not even that.`, 'info');
  }
  npc.hp = 0;
  handleEnemyDeath(state, npc, npc);
}

/** A woken torch sets alight whatever will burn on the tile it walks off. */
export function trailFire(state: TobGameState, npc: TobActor, fx: number, fy: number): void {
  if (npc.animated?.material !== 'flame' || (npc.x === fx && npc.y === fy) || !inBounds(fx, fy)) return;
  const i = idxOf(fx, fy);
  const t = state.tiles[i];
  if ((t.fireTurns ?? 0) > 0) return;
  const fuel = getFuel(t, isUndergrowthHere(state));
  if (fuel > 0) state.tiles[i] = { ...t, fireTurns: fuel, fireBy: npc.id };
}

/**
 * Carrion feeders leave a fight, or a chase, for meat lying in the open: a corpse they can see within
 * CARRION_SCENT that is nearer than whatever they are after, or meat thrown at their very feet, even mid-fight.
 * One that reaches it eats for FEED_TURNS, dropping
 * what it carries in its mouth beside the meal, and keeps eating unless it is wounded. Fed, it takes up again
 * whatever it set down and is still lying there: the meal is the window. Draws no RNG.
 */
export function feedOnCarrion(state: TobGameState, npc: TobActor, target: TobActor | null, dist: number, sees: boolean): boolean {
  if (npc.isFollower || npc.isMerchant || npc.isBoss || npc.isDormantBody || !isCarrionFeeder(npc.name)) return false;
  const seen = state.visible[idxOf(npc.x, npc.y)] === 1;
  if (npc.feeding) {
    const f = npc.feeding;
    const meal = state.groundItems.find((it) => it.id === f.corpseId && it.x === npc.x && it.y === npc.y);
    if (!meal || npc.hp < f.hpAtStart) {
      npc.feeding = undefined;
      if (meal && seen) pushLog(state, `The ${npc.name} leaves its meal, snarling.`, 'combat');
      return false;
    }
    if (f.turnsLeft > 1) {
      npc.feeding = { ...f, turnsLeft: f.turnsLeft - 1 };
    } else {
      npc.feeding = undefined;
      state.groundItems = state.groundItems.filter((it) => it.id !== meal.id);
      npc.hp = Math.min(npc.maxHp, npc.hp + Math.max(2, Math.round((meal.corpse?.maxHp ?? 6) / 3)));
      // Fed, it takes up again whatever it set down, if no one has taken it meanwhile.
      const back = f.setDown
        ? state.groundItems.filter((it) => f.setDown!.ids.includes(it.id) && it.x === f.setDown!.x && it.y === f.setDown!.y)
        : [];
      if (back.length > 0) {
        state.groundItems = state.groundItems.filter((it) => !back.includes(it));
        npc.inventory = [...npc.inventory, ...back.map((it) => ({ ...it, x: undefined, y: undefined }))];
      }
      if (seen) {
        const took = back.length > 0 ? `, and takes up the ${back.map((it) => it.name).join(' and the ')} again` : '';
        pushLog(state, `The ${npc.name} finishes the ${meal.name.toLowerCase()}${took}.`, 'info');
      }
    }
    npc.energy -= 100;
    return true;
  }
  // Meat thrown at its very feet wins even in the middle of a fight; anything further must beat the target.
  const underfoot = state.groundItems.find((it) => it.corpse && it.x === npc.x && it.y === npc.y && !state.enemies.some((e) => e.id !== npc.id && e.feeding?.corpseId === it.id));
  if (target && sees && dist <= 1 && !underfoot) return false;
  let best: TobItem | null = underfoot ?? null;
  let bestD = underfoot ? 0 : Infinity;
  for (const it of underfoot ? [] : state.groundItems) {
    if (!it.corpse || it.x === undefined || it.y === undefined) continue;
    const d = Math.max(Math.abs(it.x - npc.x), Math.abs(it.y - npc.y));
    if (d > CARRION_SCENT || d >= bestD) continue;
    if (sees && target && d >= dist) continue;
    const there = getActorAt(state, it.x, it.y);
    if (there && there.id !== npc.id) continue;
    if (state.enemies.some((e) => e.id !== npc.id && e.feeding?.corpseId === it.id)) continue;
    if (d > 0 && !hasTileLineOfSight(state.tiles, MAP_W, MAP_H, npc.x, npc.y, it.x, it.y, isSightBlocked)) continue;
    best = it;
    bestD = d;
  }
  if (!best) return false;
  if (bestD === 0) {
    const carried = actorHasHands(npc) ? [] : npc.inventory;
    let setDown: { x: number; y: number; ids: string[] } | undefined;
    if (carried.length > 0) {
      const spot = findDropSpotBeside(state, npc.x, npc.y);
      for (const it of carried) state.groundItems.push({ ...it, x: spot.x, y: spot.y });
      npc.inventory = [];
      setDown = { x: spot.x, y: spot.y, ids: carried.map((it) => it.id) };
    }
    npc.feeding = { turnsLeft: FEED_TURNS, hpAtStart: npc.hp, corpseId: best.id, ...(setDown ? { setDown } : {}) };
    if (seen) {
      const dropped = carried.length > 0 ? `drops the ${carried.map((it) => it.name).join(' and the ')} and ` : '';
      pushLog(state, `The ${npc.name} ${dropped}tears into the ${best.name.toLowerCase()}.`, 'combat');
      state.recentPopups.push({ x: npc.x, y: npc.y, text: 'FEEDING', color: '#a3a380' });
    }
    npc.energy -= 100;
    return true;
  }
  const fx = npc.x;
  const fy = npc.y;
  stepToward(state, npc, best.x!, best.y!);
  if (npc.x === fx && npc.y === fy) return false;
  npc.energy -= getActorMoveCost(npc);
  return true;
}

/** A free floor tile next to (x, y) for something set down, or (x, y) itself. */
function findDropSpotBeside(state: TobGameState, x: number, y: number): { x: number; y: number } {
  for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const nx = x + dx;
    const ny = y + dy;
    if (!inBounds(nx, ny) || !isZoneTileWalkable(state.tiles[idxOf(nx, ny)]) || getActorAt(state, nx, ny)) continue;
    return { x: nx, y: ny };
  }
  return { x, y };
}

/** Eat a corpse from the pack, raw: some health back, and a gamble that grows with its age. */
export function performEatCorpse(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver) return prev;
  const item = prev.player.inventory.find((i) => i.id === itemId && i.corpse);
  if (!item || !item.corpse) return prev;
  const state = cloneForMutation(prev);
  const cs = getCorpseState(item.corpse.diedTurn, state.turn);
  const meal = getRawMeal(cs, item.corpse.maxHp);
  const p = state.player;
  state.player.inventory = p.inventory.filter((i) => i.id !== itemId);
  const before = p.hp;
  p.hp = Math.min(p.maxHp, p.hp + meal.heal);
  p.lastAteTurn = state.turn;
  p.hungerState = undefined;
  pushLog(
    state,
    cs === 'rotten'
      ? `You force down the rotten ${item.corpse.base}. There is nothing left in it worth having.`
      : `You eat the ${CORPSE_STATE_LABEL[cs]} ${item.corpse.base} raw (+${p.hp - before} HP).`,
    cs === 'fresh' ? 'info' : 'damage'
  );
  if (!rollToughnessSave(p, meal.saveDc, () => nextRand(state)).success) {
    p.poisonTurns = Math.max(p.poisonTurns ?? 0, meal.poisonTurns);
    pushLog(state, 'It does not sit well. Your gut knots (poisoned).', 'damage');
    state.recentPopups.push({ x: p.x, y: p.y, text: 'SICK', color: '#a3e635' });
  }
  if (meal.diseaseChance > 0 && !p.glotrot && nextRand(state) < getDiseaseExposureChance(p, meal.diseaseChance)) {
    p.glotrot = true;
    pushLog(state, 'Something in the meat takes root in your throat: you have contracted GLOTROT!', 'damage');
  }
  p.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** Cut a corpse from the pack into jerky over a campfire. Needs no hostiles in sight, like any campfire work. */
export function performButcherCorpse(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const item = prev.player.inventory.find((i) => i.id === itemId && i.corpse);
  if (!item || !item.corpse) return prev;
  const state = cloneForMutation(prev);
  if (hasVisibleHostile(prev)) {
    pushLog(state, 'Cannot spark a campfire while hostiles are in sight!', 'damage');
    return state;
  }
  const cs = getCorpseState(item.corpse.diedTurn, state.turn);
  const strips = getButcherYield(cs, item.corpse.maxHp);
  if (strips <= 0) {
    pushLog(state, `The ${item.name.toLowerCase()} is past cutting. There is nothing on it you would keep.`, 'info');
    return state;
  }
  const jerky = ITEM_TEMPLATES.find((t) => t.ingredientKind === 'jerky');
  if (!jerky) return state;
  state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
  for (let n = 0; n < strips; n++) state.player.inventory.push(createItemFromTemplate(state, jerky));
  pushLog(state, `You spark a campfire and cut the ${item.corpse.base} into ${strips} strip${strips > 1 ? 's' : ''} of ${jerky.name}.`, 'loot');
  const part = cs === 'fresh' ? getButcherPart(item.corpse) : null;
  if (part) {
    const rare = createExoticItem(state, part);
    state.player.inventory.push(rare);
    pushLog(state, `You set something else aside, whole: ${rare.name}.`, 'loot');
  }
  state.pendingAudio.push('pickup');
  for (let i = 0; i < BUTCHER_TURNS && !state.gameOver; i++) {
    state.player.energy -= 100;
    advanceScheduler(state);
    if (hasVisibleHostile(state)) {
      pushLog(state, 'Something hostile comes into view as the meat smokes!', 'damage');
      break;
    }
  }
  return state;
}

/** How far a corpse can be thrown: heavier bodies go less far. */
export function getCorpseThrowRange(item: TobItem): number {
  return Math.max(2, 6 - Math.floor(getItemWeight(item) / 10));
}

/** Throw a grenade, or a corpse to bait whatever eats carrion. One entry point for the throw cursor. */
export function performThrowItem(prev: TobGameState, itemId: string, targetX: number, targetY: number): TobGameState {
  const item = prev.player.inventory.find((i) => i.id === itemId);
  if (!item) return prev;
  if (item.locked) {
    const state = cloneForMutation(prev);
    pushLog(state, getLockedItemRefusal(item, 'throw'), 'info');
    return state;
  }
  if (item.grenadeKind) return performThrowGrenade(prev, itemId, targetX, targetY);
  if (!item.corpse || prev.gameOver || prev.viewMode !== 'local' || !inBounds(targetX, targetY)) return prev;
  const state = cloneForMutation(prev);
  const range = getCorpseThrowRange(item);
  if (Math.hypot(targetX - state.player.x, targetY - state.player.y) > range + 0.5) {
    pushLog(state, `The ${item.name.toLowerCase()} is too heavy to throw that far (${range} tiles).`, 'info');
    return state;
  }
  const arc = checkShot(state, state.player, targetX, targetY, 'lob');
  if (arc.verdict === 'wall' || !isZoneTileWalkable(state.tiles[idxOf(targetX, targetY)])) {
    pushLog(state, `It would only thud against ${arc.verdict === 'wall' ? arc.what : 'that'}.`, 'info');
    return state;
  }
  noteShot(state, state.player, { x: targetX, y: targetY }, 'lob', item.color);
  state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
  state.groundItems.push({ ...item, x: targetX, y: targetY, droppedByPlayer: true });
  const struck = getActorAt(state, targetX, targetY);
  pushLog(
    state,
    struck && !struck.isPlayer
      ? `The ${item.name.toLowerCase()} thuds against the ${struck.name} and flops to the ground.`
      : `You heave the ${item.name.toLowerCase()}. It lands with a wet slap.`,
    'info'
  );
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

type SprayTarget =
  | { ok: false; why: string }
  | { ok: true; noun: string; owner: ContainerOwner | null; corpse?: TobItem; rule?: AnimateWake };

/** What Spray-a-Brain would wake at (x, y), whose it is, or why nothing will. Reads only; safe on every render. */
function getSprayTarget(state: TobGameState, x: number, y: number): SprayTarget {
  if (!inBounds(x, y)) return { ok: false, why: EDGE_REFUSAL };
  if (getActorAt(state, x, y)) return { ok: false, why: OCCUPIED_REFUSAL };
  const body = [...state.groundItems].reverse().find((it) => it.corpse && it.x === x && it.y === y);
  if (body) return { ok: true, noun: body.name, owner: null, corpse: body };
  const t = state.tiles[idxOf(x, y)];
  const edge = x <= 0 || y <= 0 || x >= MAP_W - 1 || y >= MAP_H - 1;
  const town = isInSettlementTown(state);
  const rule = getAnimateRule(t, edge, town && t.kind === 'wall' && !t.feature);
  if (!rule.wakes) return { ok: false, why: rule.why };
  const store = t.container?.owner && isStoreGuarded(state, t.container.owner) ? t.container.owner : null;
  const townName = state.overworld[owIdxOf(state.owX, state.owY)]?.name ?? 'the settlement';
  const owner = store ?? (town ? { faction: 'merchants' as FactionId, label: townName } : null);
  return { ok: true, noun: rule.noun, owner, rule };
}

/** The line Spray-a-Brain would refuse with in that direction, or null if something would wake. */
export function getSprayRefusal(state: TobGameState, dx: number, dy: number): string | null {
  bindStateMap(state);
  const t = getSprayTarget(state, state.player.x + dx, state.player.y + dy);
  return t.ok ? null : t.why;
}

/**
 * Quirk batch 8: Spray-a-Brain, aimed. The thing in that direction wakes as a Newly Sentient Being of its own
 * (tobAnimate decides what, or refuses at no cost), at whatever the pilgrim's standing with them is. Waking
 * someone's property is theft, warned first like any other.
 */
export function performSprayABrain(prev: TobGameState, itemId: string, dx: number, dy: number): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local' || (dx === 0 && dy === 0)) return prev;
  if (!prev.player.inventory.some((i) => i.id === itemId && i.isSprayABrain)) return prev;
  const state = cloneForMutation(prev);
  const x = state.player.x + dx;
  const y = state.player.y + dy;
  const target = getSprayTarget(state, x, y);
  if (!target.ok) {
    pushLog(state, target.why, 'info');
    return state;
  }
  const scene: CrimeSceneInput | null = target.owner
    ? { x, y, victimFaction: target.owner.faction, thing: target.noun.toLowerCase() }
    : null;
  if (scene && warnBeforeTheft(state, `spray:${x}:${y}`, scene, target.owner!.label, 'Spray it again to wake it anyway.')) return state;

  state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
  let woken: TobActor;
  if (target.corpse) {
    const info = target.corpse.corpse!;
    const lifespan = getRisenLifespan(getCorpseState(info.diedTurn, state.turn));
    woken = buildAnimatedActor(`animated_${state.nextId++}`, x, y, getRisenBody(info), {
      material: 'flesh',
      crumblesAt: state.turn + lifespan,
    }) as TobActor;
    state.groundItems = state.groundItems.filter((it) => it.id !== target.corpse!.id);
    pushLog(state, `The slurry soaks in. The ${info.base} twitches, then stands: the ${woken.name} is up, and its own, for a while.`, 'mutation');
  } else {
    const rule = target.rule!;
    const i = idxOf(x, y);
    const t = state.tiles[i];
    const body = getAnimatedBody(rule, state.depth);
    woken = buildAnimatedActor(`animated_${state.nextId++}`, x, y, body, {
      material: rule.material as AnimateMaterial,
      ...(body.rooted ? { rooted: true } : {}),
    }) as TobActor;
    if (rule.shape === 'chest') {
      woken.inventory = (t.container?.loot ?? []).map((it) => (target.owner ? { ...it, stolenFrom: target.owner.faction } : { ...it }));
    }
    state.tiles[i] = {
      ...t,
      kind: 'floor',
      feature: undefined,
      container: undefined,
      wallHp: undefined,
      maxWallHp: undefined,
      openDoor: undefined,
      fireTurns: undefined,
    };
    const held = woken.inventory.length > 0 ? `, still holding ${woken.inventory.length === 1 ? 'what was in it' : `all ${woken.inventory.length} things that were in it`}` : '';
    pushLog(
      state,
      body.rooted
        ? `The slurry takes. The ${rule.noun.toLowerCase()} stirs and turns toward you where it stands: the ${woken.name} is awake, and its own.`
        : `The slurry takes. The ${rule.noun.toLowerCase()} shudders and pulls itself loose${held}: the ${woken.name} is awake, and its own.`,
      'mutation'
    );
  }
  woken.bodyParts = buildBodyParts(false);
  state.enemies.push(woken);
  state.recentPopups.push({ x, y, text: 'AWAKENED!', color: '#5eead4' });
  if (isHostileToPlayer(state, woken)) {
    pushLog(state, `It looks at you the way the ${getFactionDisplayName('newly_sentient', state.sultans)} have learned to.`, 'damage');
  } else {
    pushLog(state, 'It owes you nothing. Water, or a stronger mind, might change that.', 'info');
  }
  if (scene && reportCrime(state, 'theft', scene) === 0) pushLog(state, 'No one sees you at it.', 'info');
  computeFov(state.tiles, state.player.x, state.player.y, getStateFovRadius(state), state.visible, state.explored);
  state.pendingAudio.push('mutation');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}
