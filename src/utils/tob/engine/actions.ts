/**
 * Caverns of Tob engine: the pilgrim’s basic acts: move, wait, rest, drop, pick up.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { isArcActor } from '../tobCompanionArc';
import { getLockedItemRefusal } from '../tobItemMeta';
import { isRoomPropFeature } from '../tobProps';
import { getFactionDisplayName, isKinOfHost } from '../tobFactions';
import { LIQUID_DEFS, normalizeMixture, takeLiquidFromPool } from '../tobLiquids';
import { type ClockPhase, formatClockReadout, getTobTime, turnsUntilPhase } from '../tobTime';
import type { TobGameState, TobItem } from './model';
import {
  MAP_H,
  MAP_W,
  attrMod,
  cloneForMutation,
  getActorAt,
  idxOf,
  inBounds,
  isHostileToPlayer,
  isWalkableTile,
  owIdxOf,
  pushLog,
} from './core';
import { AMMO_LABELS } from './defs';
import { ITEM_TEMPLATES } from './itemTemplates';
import {
  computeFov,
  getActorEffectiveStr,
  getActorMoveCost,
  getStateFovRadius,
  scanIntPassiveDetection,
} from './stats';
import { createItemFromTemplate } from './items';
import { restockMerchantIfDue } from './merchants';
import { getHarvest } from './population';
import { damageFurnitureTile, getWallDig, getWallSmashRefusal, strikeWall } from './walls';
import { clearPitonAnchor } from './hoard';
import { bearsSeal } from './worldgen';
import { canTalkDown, inspectShrine } from './sultans';
import { talkToQuestFolk } from './quests';
import { openDungeonContainer } from './containers';
import { checkSumpCordon, workSumpSeal } from './sump';
import { canStepPast, isWaterPriest, settleOnArrival } from './towns';
import { WAKE_TURNS, makeNoise } from './stealth';
import { type CrimeSceneInput, reportCrime, warnBeforeTheft } from './crime';
import { resolveMeleeAttack, swapPlacesWithPlayer } from './combat';
import { snapBackFromDomination } from './domination';
import { advanceScheduler, hasVisibleHostile } from './scheduler';
import { DOOR_HP } from './doors';
import { performScreenEdgeTransition } from './travel';
import { storeCarriedLiquid } from './liquids';
import { createExoticItem, hasSporeCapUnder } from './recipes';

export function performMoveOrAttack(
  prev: TobGameState,
  dx: number,
  dy: number,
  forceAttack = false
): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const state = cloneForMutation(prev);
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;

  if (!inBounds(nx, ny)) return performScreenEdgeTransition(prev, nx, ny);

  const conduit = state.tiles[idxOf(nx, ny)];
  if (conduit.kind === 'furniture' && conduit.feature === 'conduit') {
    state.tiles[idxOf(nx, ny)] = { ...conduit, kind: 'floor', feature: undefined, scorched: true };
    state.conduitBroken = true;
    pushLog(state, 'You tear the conduit open in a spray of gold sparks. Somewhere in the vault the Cherub’s halberd falters: its Reaping will come half as often.', 'crit');
    state.recentPopups.push({ x: nx, y: ny, text: 'CONDUIT CUT', color: '#fde047' });
    state.pendingAudio.push('clang');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }
  // Act III: the Sump's seals answer a bump, and its cordon answers a step in sight of the audit.
  const sealed = workSumpSeal(state, nx, ny);
  if (sealed) return sealed;
  if (!getActorAt(state, nx, ny)) {
    const stopped = checkSumpCordon(state, nx, ny);
    if (stopped) return stopped;
  }

  const occupant = state.enemies.find((e) => e.x === nx && e.y === ny);
  if (occupant) {
    if (state.domination?.originalBodyId === occupant.id) {
      snapBackFromDomination(state, 'You lay a borrowed hand on your own brow and fall back into yourself.');
      return state;
    }
    // Companions, and a dominated host's own kind, make way: the host moves through its herd.
    // A merchant of the host's own kind talks and trades instead (getTradeTerms prices it as kin).
    if (!forceAttack && (occupant.isFollower || (isKinOfHost(state.player, occupant) && !occupant.isMerchant))) {
      swapPlacesWithPlayer(state, occupant);
      state.player.energy -= getActorMoveCost(state.player);
      state.pendingAudio.push('step');
      advanceScheduler(state);
      return state;
    }
    if (!forceAttack && !isHostileToPlayer(state, occupant)) {
      const mute = state.player.glotrot;
      if (mute && !isWaterPriest(occupant)) {
        pushLog(state, 'Your tongue is rotted by Glotrot—you cannot speak to barter! A Corpus Draught cures it, and a water-priest will see it for themselves.', 'damage');
        // No words are needed to squeeze by: the card opens with that and nothing else.
        if (canStepPast(state, occupant)) {
          state.activeTalkNpcId = occupant.id;
          state.activeTradeNpcId = null;
        }
        return state;
      }
      // Quirk batch 6: a bump wakes a sleeper gently. No grudge, no crime: night is never a waiting room.
      const groggy = Boolean(occupant.asleep);
      if (groggy) {
        occupant.asleep = false;
        occupant.wokeUntil = state.turn + WAKE_TURNS;
      }
      if (mute) {
        // No words, so no trade, work or errand: the card offers treatment and nothing else until it is cured.
        state.activeTalkNpcId = occupant.id;
        state.activeTradeNpcId = null;
        pushLog(state, `${occupant.name} tilts your chin to the light and looks at your tongue: "Glotrot. Don’t try to talk."`, 'water');
        return state;
      }
      restockMerchantIfDue(state, occupant);
      talkToQuestFolk(state, occupant);
      // Phase 23: a bump opens the dialogue card; trade is one of its choices, for those who trade.
      state.activeTalkNpcId = occupant.id;
      state.activeTradeNpcId = null;
      pushLog(
        state,
        groggy ? `${occupant.name} startles awake and blinks at you: "Mm? At this hour? ...Speak, then."` : `${occupant.name}: "${isArcActor(occupant) && occupant.npcQuote ? occupant.npcQuote : 'Live and drink, pilgrim.'}"`,
        'water'
      );
      return state;
    }
    // Quirk batch 7: one who turned on you over a quarrel may yet be talked down: the first bump opens the card.
    if (!forceAttack && !occupant.talkDownOffered && canTalkDown(state, occupant)) {
      occupant.talkDownOffered = true;
      state.activeTalkNpcId = occupant.id;
      state.activeTradeNpcId = null;
      pushLog(state, `${occupant.name} squares up to you, but has not struck yet. There may still be words for this.`, 'info');
      return state;
    }
    if (forceAttack && (occupant.isFollower || !isHostileToPlayer(state, occupant))) {
      // Phase 12.3: the blow itself (resolveMeleeAttack -> registerAssault) provokes the victim and
      // every witness; no faction-wide hostility is hard-set here.
      occupant.isFollower = false;
      pushLog(state, `You force-attack ${occupant.name}!`, 'damage');
    }
    state.lockedTargetId = occupant.id;
    resolveMeleeAttack(state, state.player, occupant);
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  if (forceAttack) {
    const fTile = state.tiles[idxOf(nx, ny)];
    // Pass B: forced attack / dig smashes lived-in room props.
    if (fTile.kind === 'furniture' && isRoomPropFeature(fTile.feature)) {
      const dmg = Math.max(4, 4 + Math.max(0, attrMod(state.player.attrs.str)));
      damageFurnitureTile(state, nx, ny, dmg, 'You');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    // Phase 22: digging is deliberate. A wall the pilgrim can work (pickaxe, cracked, salt, vault door) is dug.
    const dig = getWallDig(state, fTile, nx, ny);
    if (dig) {
      strikeWall(state, nx, ny, dig.damage, dig.source);
      if (fTile.kind === 'vault_door' && !dig.hasPickaxe && dig.damage <= 3) {
        pushLog(state, 'Tip: Wield a Mining Pickaxe, use Acid/Thermal grenades, or Phase through chrome doors.', 'info');
      }
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    const isInterior = nx > 0 && nx < MAP_W - 1 && ny > 0 && ny < MAP_H - 1;
    // A wall getWallDig turns away does not give to blows: stone wants a pickaxe, chrome a pickaxe or a charge.
    // Walls only ever lose HP through damageWallTile, on its material scale.
    const refusal = isInterior ? getWallSmashRefusal(fTile) : null;
    if (refusal) {
      pushLog(state, refusal, 'info');
      state.recentPopups.push({ x: nx, y: ny, text: 'NO GIVE', color: '#64748b' });
      return state;
    }
    if (isInterior && fTile.kind === 'door') {
      // A shut door is timber: the same DOOR_HP a pursuer's claws work through.
      const curHp = fTile.wallHp ?? DOOR_HP;
      const dmg = Math.max(4, 5 + attrMod(getActorEffectiveStr(state.player)) * 2);
      const nextHp = curHp - dmg;
      if (nextHp <= 0) {
        fTile.openDoor = false;
        fTile.kind = 'floor';
        fTile.wallHp = undefined;
        computeFov(state.tiles, state.player.x, state.player.y, getStateFovRadius(state), state.visible, state.explored);
        state.recentPopups.push({ x: nx, y: ny, text: 'SMASHED', color: '#fb923c' });
        pushLog(state, 'You smash the door to splinters!', 'combat');
      } else {
        fTile.wallHp = nextHp;
        state.recentPopups.push({ x: nx, y: ny, text: `-${dmg}`, color: '#cbd5e1' });
        pushLog(state, `You batter the door (${nextHp}/${DOOR_HP} HP).`, 'info');
      }
      state.pendingAudio.push('hit');
    } else {
      pushLog(state, 'You swing into empty air.', 'info');
      state.pendingAudio.push('miss');
    }
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  const tile = state.tiles[idxOf(nx, ny)];
  if (tile.isAscensionPylon) {
    state.pylonPromptOpen = true;
    return state;
  }
  if (tile.kind === 'shrine') {
    inspectShrine(state, tile);
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }
  if (tile.container) {
    if (!openDungeonContainer(state, nx, ny)) return state;
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }
  if (tile.kind === 'furniture' && tile.feature === 'tombstone') {
    pushLog(state, tile.epitaph ? `Tombstone: "${tile.epitaph}"` : 'The slab has weathered smooth.', 'info');
    return state;
  }
  if (tile.kind === 'furniture' && tile.feature === 'curio_harp') {
    pushLog(state, 'You brush the brass strings; a clear chord rings down the corridor.', 'info');
    state.recentPopups.push({ x: nx, y: ny, text: '♪ CHIME', color: '#fde68a' });
    makeNoise(state, nx, ny, 4, true);
    state.pendingAudio.push('pickup');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }
  if (tile.kind === 'furniture' && tile.feature === 'brazier') {
    if ((state.player.temp ?? 25) < 25) state.player.temp = 25;
    pushLog(state, 'You warm your hands over the iron brazier’s steady pitch-embers.', 'info');
    return state;
  }
  const isInterior = nx > 0 && ny > 0 && nx < MAP_W - 1 && ny < MAP_H - 1;

  if ((tile.forceWallTurns ?? 0) > 0 && (state.player.phaseTurns ?? 0) <= 0) {
    pushLog(state, 'A shimmering Force Wall blocks the passage.', 'info');
    return prev;
  }

  if (!isWalkableTile(tile.kind)) {
    // Phased pilgrims drift straight through solid interior matter
    if ((state.player.phaseTurns ?? 0) > 0 && isInterior) {
      state.player.x = nx;
      state.player.y = ny;
      if (clearPitonAnchor(state.player)) pushLog(state, 'You pull free of the piton.', 'info');
      state.player.energy -= getActorMoveCost(state.player);
      state.pendingAudio.push('step');
      pushLog(state, 'You drift through solid strata out of phase.', 'mutation');
      advanceScheduler(state);
      return state;
    }

    // Standard doors swing open on bump
    if (tile.kind === 'door') {
      tile.kind = 'floor';
      tile.openDoor = true;
      pushLog(state, 'You push open the doorway. (Press H to shut it)', 'info');
      settleOnArrival(state);
      state.pendingAudio.push('stairs');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }

    // Phase 22: walking into a wall never digs it, held keys and all. Digging takes Ctrl + direction (or the
    // Dig key, then a direction); the first workable wall bumped says so once.
    if (!state.digHintShown && getWallDig(state, tile, nx, ny)) {
      state.digHintShown = true;
      pushLog(state, 'This wall could be dug. Hold Ctrl with a direction (or press - then a direction) to dig or smash. It takes many blows, and they carry.', 'system');
      return state;
    }

    return prev;
  }

  state.player.x = nx;
  state.player.y = ny;
  if (clearPitonAnchor(state.player)) {
    pushLog(state, 'You pull free of the piton.', 'info');
  }
  state.player.energy -= getActorMoveCost(state.player);
  state.pendingAudio.push('step');

  const underfoot = state.groundItems.filter((it) => it.x === nx && it.y === ny);
  if (underfoot.length > 0) {
    const names = underfoot.map((it) => it.name).join(', ');
    pushLog(state, `You see here: ${names}. (Press G to pick up)`, 'loot');
  }

  if (tile.kind === 'stairs_down') {
    pushLog(state, 'A jagged spiral stair leads deeper into the dark. (Press > to descend)', 'system');
  } else if (tile.kind === 'stairs_up') {
    pushLog(
      state,
      state.depth === 0
        ? 'A ridge path leads out to the Overworld. (Press < or M)'
        : 'Stone steps ascend toward the upper stratum. (Press < to ascend)',
      'system'
    );
  }

  scanIntPassiveDetection(state);
  advanceScheduler(state);
  return state;
}

export function performWait(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const state = cloneForMutation(prev);
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** Phase 13.1: thirst level at which resting refuses/halts when the waterskin is dry. */
export const REST_THIRST_CRITICAL = 75;
/** Longest single rest: one full day. */
export const REST_MAX_TURNS = 1200;

export type RestTarget = { kind: 'turns'; turns: number } | { kind: 'phase'; phase: ClockPhase } | { kind: 'healed' };

/** Why a rest could not start (null = it may). */
export function getRestBlocker(state: TobGameState): string | null {
  if (state.gameOver) return 'You are dead.';
  if (state.viewMode !== 'local') return 'Enter a zone to make camp before resting.';
  if (hasVisibleHostile(state)) return 'You cannot rest with hostiles in sight.';
  if (state.player.thirst >= REST_THIRST_CRITICAL && state.player.waterDrams <= 0) {
    return 'You are too parched to rest — find water first.';
  }
  return null;
}

/**
 * Phase 13.1: safe wait. Steps whole turns through the normal scheduler and halts the moment a
 * hostile enters line of sight, the pilgrim loses HP, or thirst turns critical with no water left.
 */
export function performRest(prev: TobGameState, target: RestTarget): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const state = cloneForMutation(prev);
  const blocker = getRestBlocker(state);
  if (blocker) {
    pushLog(state, blocker, 'info');
    return state;
  }
  if (target.kind === 'healed' && state.player.hp >= state.player.maxHp) {
    pushLog(state, 'You have no wounds to sleep off.', 'info');
    return state;
  }
  const goal =
    target.kind === 'healed'
      ? REST_MAX_TURNS
      : target.kind === 'turns'
      ? Math.max(1, Math.min(REST_MAX_TURNS, Math.floor(target.turns)))
      : Math.min(REST_MAX_TURNS, turnsUntilPhase(state.turn, target.phase));
  const startTurn = state.turn;
  const startDrams = state.player.waterDrams;
  const firstRestLogId = state.nextId;
  let halt: string | null = null;
  for (let i = 0; i < goal && !state.gameOver; i++) {
    const hpBefore = state.player.hp;
    state.player.energy -= 100;
    advanceScheduler(state);
    if (state.gameOver) break;
    if (state.player.hp < hpBefore) {
      halt = 'Pain jolts you out of your rest!';
      break;
    }
    if (hasVisibleHostile(state)) {
      halt = 'Something hostile comes into view — you scramble up!';
      break;
    }
    if (state.player.thirst >= REST_THIRST_CRITICAL && state.player.waterDrams <= 0) {
      halt = 'Your throat is cracking — you cannot rest without water.';
      break;
    }
    if (target.kind === 'healed' && state.player.hp >= state.player.maxHp) break;
  }
  state.pendingAudio = Array.from(new Set(state.pendingAudio));
  // Fold the per-dram sips of a long rest into one line (the log keeps only the last 140 entries).
  const SIP_LINE = 'You sip a dram of cool water from your waterskin.';
  state.logs = state.logs.filter((l) => l.id < firstRestLogId || l.text !== SIP_LINE);
  if (!state.gameOver) {
    const t = getTobTime(state.turn);
    const elapsed = state.turn - startTurn;
    const drank = startDrams - state.player.waterDrams;
    if (drank > 0) pushLog(state, `You drank ${drank} dram${drank === 1 ? '' : 's'} of water while resting.`, 'water');
    pushLog(
      state,
      halt
        ? `${halt} (rested ${elapsed} turns · ${formatClockReadout(t)})`
        : `You rest for ${elapsed} turns. ${t.icon} ${formatClockReadout(t)}.`,
      halt ? 'damage' : 'system'
    );
  }
  return state;
}

/** Phase 23: set a pack item down at your feet (local zones only). Errand goods stay with you. */
export function performDropItem(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const item = prev.player.inventory.find((it) => it.id === itemId);
  if (!item) return prev;
  const state = cloneForMutation(prev);
  if (item.questId) {
    pushLog(state, `You keep the ${item.name}. Someone is waiting for it.`, 'info');
    return state;
  }
  if (item.locked) {
    pushLog(state, getLockedItemRefusal(item, 'drop'), 'info');
    return state;
  }
  state.player.inventory = state.player.inventory.filter((it) => it.id !== itemId);
  const droppedItem =
    prev.domination && prev.player.isMerchant
      ? { ...item, x: state.player.x, y: state.player.y, droppedByPlayer: true, stolenFrom: 'merchants' as const }
      : { ...item, x: state.player.x, y: state.player.y, droppedByPlayer: true };
  state.groundItems.push(droppedItem);
  pushLog(state, `You set down ${item.unidentified ? item.unidentifiedName || 'a strange artifact' : item.name}.`, 'info');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

export function performPickup(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const { x, y } = prev.player;
  const found = prev.groundItems.filter((it) => it.x === x && it.y === y);
  if (found.length === 0) {
    const cell = prev.tiles[idxOf(x, y)];
    const harvest = getHarvest(cell);
    const harvestTpl = harvest && ITEM_TEMPLATES.find((t) => t.ingredientKind === harvest.ingredient);
    if (harvest && harvestTpl) {
      const state = cloneForMutation(prev);
      state.tiles[idxOf(x, y)] = { ...state.tiles[idxOf(x, y)], feature: undefined };
      const item = createItemFromTemplate(state, harvestTpl);
      state.player.inventory.push(item);
      pushLog(state, `${harvest.line} (+${item.name})`, 'loot');
      if (harvest.ingredient === 'glowcap' && hasSporeCapUnder(state, x, y)) {
        const cap = createExoticItem(state, 'spore_cap');
        state.player.inventory.push(cap);
        pushLog(state, `Under the common ones is one that lights your whole hand. (+${cap.name})`, 'loot');
      }
      state.pendingAudio.push('pickup');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    if (cell.feature === 'crop') {
      const state = cloneForMutation(prev);
      pushLog(state, 'These crops are weeks from ripe, and somebody is counting the rows.', 'info');
      return state;
    }
    if (cell.liquid && cell.liquid.drams > 0) {
      const state = cloneForMutation(prev);
      const tIdx = idxOf(x, y);
      const lKind = cell.liquid.kind;
      const purified = lKind === 'brackish_water' && bearsSeal(state);
      if (lKind === 'water' || purified) {
        // Water rejoins the hydration/currency ledger; the whole (possibly mixed) pool is scooped.
        const scooped = cell.liquid.drams;
        const isTownWater = Boolean(cell.civicWater);
        const townName = state.overworld[owIdxOf(state.owX, state.owY)]?.name ?? 'the settlement';
        const waterScene: CrimeSceneInput = { x, y, victimFaction: 'merchants', thing: `${scooped} drams of cistern water` };
        if (isTownWater && warnBeforeTheft(state, 'water', waterScene, townName)) return state;
        // Copy-on-write: never touch the cell object `prev.tiles` still holds.
        state.tiles[tIdx] = { ...state.tiles[tIdx], liquid: null };
        if (isTownWater && reportCrime(state, 'water_theft', waterScene) === 0) {
          pushLog(state, 'No one sees you dip into the town water.', 'info');
        }
        state.player.waterDrams += scooped;
        pushLog(state, purified ? `The brine runs clear as you draw it: ${scooped} drams of fresh water.` : `You collect ${scooped} drams of fresh water from the pool.`, 'water');
      } else {
        // Anything else needs a vessel that can safely hold it; the rest stays on the ground.
        const avail = normalizeMixture(cell.liquid)[lKind] ?? 0;
        const res = storeCarriedLiquid(state, lKind, avail);
        if (res.stored <= 0) {
          pushLog(state, `${res.refusal} The ${LIQUID_DEFS[lKind]?.label.toLowerCase() ?? lKind} stays where it is.`, 'info');
          return state;
        }
        state.tiles[tIdx] = { ...state.tiles[tIdx], liquid: takeLiquidFromPool(cell.liquid, lKind, res.stored).remaining };
        pushLog(
          state,
          lKind === 'brackish_water'
            ? `You bottle ${res.stored} drams of brackish water. Not fit to drink: boil it at a campfire (C) for fresh.`
            : `You bottle ${res.stored} drams of ${LIQUID_DEFS[lKind]?.label.toLowerCase() ?? lKind} into your vessels (pour, splash or throw from the pack).`,
          'loot'
        );
      }
      state.pendingAudio.push('drink');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
    return prev;
  }

  const state = cloneForMutation(prev);
  // A body in the pile is picked up last, and only on purpose.
  const picked = found.find((it) => !it.corpse) ?? found[0];
  if (picked.ownerFaction) {
    const owner = picked.ownerLabel ?? getFactionDisplayName(picked.ownerFaction, state.sultans);
    const itemScene: CrimeSceneInput = { x, y, victimFaction: picked.ownerFaction, thing: picked.name };
    if (warnBeforeTheft(state, picked.id, itemScene, owner)) return state;
    if (reportCrime(state, 'theft', itemScene) === 0) {
      pushLog(state, `No one sees you lift the ${picked.name}.`, 'info');
    }
  }
  state.groundItems = state.groundItems.filter((it) => it.id !== picked.id);

  if (picked.kind === 'waterskin' && picked.waterDrams) {
    state.player.waterDrams += picked.waterDrams;
    pushLog(state, `You pour ${picked.waterDrams} drams of fresh water into your waterskin.`, 'water');
    state.pendingAudio.push('drink');
  } else if (picked.kind === 'ammo' && picked.ammoKind && picked.ammoCount) {
    const pool = state.player.ammoPool ?? { arrow: state.player.ammo, slug: 0, cell: 0 };
    pool[picked.ammoKind] = (pool[picked.ammoKind] ?? 0) + picked.ammoCount;
    state.player.ammoPool = pool;
    state.player.ammo = pool.arrow + pool.slug + pool.cell;
    pushLog(state, `Picked up ${picked.ammoCount} ${AMMO_LABELS[picked.ammoKind]}.`, 'loot');
    state.pendingAudio.push('pickup');
  } else {
    // Stolen goods stay stolen (stolenFrom) whoever holds them; only a fence or the owners' own store clears it.
    const cleanItem: TobItem = {
      ...picked,
      x: undefined,
      y: undefined,
      ownerFaction: undefined,
      ownerLabel: undefined,
      droppedByPlayer: undefined,
      stolenFrom: picked.ownerFaction ?? picked.stolenFrom,
    };
    state.player.inventory.push(cleanItem);
    pushLog(state, `Picked up ${cleanItem.name}.`, 'loot');
    state.pendingAudio.push('pickup');
  }

  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}
