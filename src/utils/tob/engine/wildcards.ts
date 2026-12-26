/**
 * Caverns of Tob engine: Stat Drain physicker cures, Blank Faction-Rep Writs, and Reprogrammable Recoilers.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { isActorUnderNormality } from '../tobChrono';
import { type NonPlayerFactionId, getFactionDisplayName } from '../tobFactions';
import { feudRoll } from '../tobFeuds';
import {
  DRAIN_CURE_DRAMS,
  RECOILER_CELLS,
  RECOILER_NAME,
  RECOILER_VALUE,
  REP_WRIT_BONUS,
  WRIT_NAME,
  WRIT_SHRINE_CAP,
  WRIT_SHRINE_ODDS,
  WRIT_VALUE,
  type WritLedger,
  cureStatDrain,
  getTotalStatDrain,
} from '../tobWildcards';
import { makeZoneCacheKey, placeRetinueNearPlayer } from '../tobZones';
import type { TobGameState, TobItem } from './model';
import {
  cloneForMutation,
  getMapDims,
  idxOf,
  installZoneMap,
  isHostileToPlayer,
  owIdxOf,
  pushLog,
} from './core';
import { isEvicted } from './act3';
import { recallMindBeforeLeaving } from './domination';
import { isZoneTileWalkable } from './joinery';
import { hasVisibleHostile } from './scheduler';
import { computeFov, getActorAmmoCount, getStateFovRadius, updateHeldItem } from './stats';
import { getSumpStratumHere } from './sump';
import { checkQuestProgress } from './quests';
import { settleOnArrival } from './towns';
import { performEnterZone } from './travel';

/** Pricey Physicker procedure that cures persistent attribute drain (`attrDrain`). */
export function performTownCureDrain(prev: TobGameState, npcId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npc = prev.enemies.find((e) => e.id === npcId && e.hp > 0);
  if (!npc || npc.provoked || isHostileToPlayer(prev, npc)) return prev;
  if (npc.npcService !== 'purgation' && npc.merchantSpecialty !== 'apothecary') {
    const s = cloneForMutation(prev);
    pushLog(s, `${npc.name} has no physicker’s kit for marrow-drain.`, 'info');
    return s;
  }
  if (getTotalStatDrain(prev.player) <= 0) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Your marrow is whole; there is no drain to mend.', 'info');
    return s;
  }
  if (prev.player.waterDrams < DRAIN_CURE_DRAMS) {
    const s = cloneForMutation(prev);
    pushLog(s, `${npc.name} asks ${DRAIN_CURE_DRAMS} drams of fresh water for the purgation.`, 'water');
    return s;
  }
  const state = cloneForMutation(prev);
  state.player.waterDrams -= DRAIN_CURE_DRAMS;
  cureStatDrain(state.player);
  pushLog(state, `${npc.name} purges the sapping rot from your marrow (-${DRAIN_CURE_DRAMS} drams).`, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'MARROW RESTORED', color: '#4ade80' });
  state.pendingAudio.push('drink');
  return state;
}

/** Made only here, outside ITEM_TEMPLATES: no loot roll, no crate and no ordinary restock ever turns one up. */
export function createRepWrit(state: { nextId: number }): TobItem {
  return {
    id: `item-${state.nextId++}`,
    name: WRIT_NAME,
    kind: 'relic',
    glyph: '?',
    color: '#fde047',
    valueDrams: WRIT_VALUE,
    weight: 0.1,
    isRepWrit: true,
    description: `Heavy paper, sealed and witnessed, with the name left out. Sign it over to one faction from the Reputation tab: +${REP_WRIT_BONUS} standing. Nobody honours a second.`,
  };
}

const writsOf = (state: TobGameState): WritLedger => state.writs ?? { shrines: 0, signed: [] };

/** A shrine read for the first time underground: one in a few has a writ under it, two in a run. By hash, never the RNG. */
export function findShrineWrit(state: TobGameState): void {
  const w = writsOf(state);
  if (state.depth < 1 || w.shrines >= WRIT_SHRINE_CAP) return;
  if (feudRoll(state.seed, state.owX, state.owY, state.depth, `writ:${state.player.x},${state.player.y}`) % WRIT_SHRINE_ODDS !== 0) return;
  state.writs = { ...w, shrines: w.shrines + 1 };
  state.player.inventory = [...state.player.inventory, createRepWrit(state)];
  pushLog(state, 'Someone has left a sealed paper under the shrine’s lip: a writ of standing, witnessed, the name left blank.', 'loot');
}

/** The first Sultan's relic read has one folded into it. */
export function findRelicWrit(state: TobGameState): void {
  const w = writsOf(state);
  if (w.relic) return;
  state.writs = { ...w, relic: true };
  state.player.inventory = [...state.player.inventory, createRepWrit(state)];
  pushLog(state, 'A paper has been folded into it for a very long time: a writ of standing, sealed, the name left blank.', 'loot');
}

/** The only one ever sold: on one specialist's stall, in one town the seed picks, from the pilgrim's first visit. */
export function stockWrit(state: TobGameState): void {
  const w = writsOf(state);
  if (w.stocked || state.viewMode !== 'local' || state.depth !== 0) return;
  const here = state.overworld[owIdxOf(state.owX, state.owY)];
  if (!here?.settlementId || here.settlementId === 'frontier_village') return;
  const towns = state.overworld.filter((t) => t.settlementId && t.settlementId !== 'frontier_village');
  const at = towns[feudRoll(state.seed, 0, 0, 0, 'writ-town') % towns.length];
  if (at.x !== here.x || at.y !== here.y) return;
  const sellers = state.enemies.filter((e) => e.isMerchant && e.shopStock && e.merchantSpecialty && !['balanced', 'produce', 'provisions'].includes(e.merchantSpecialty));
  if (sellers.length === 0) return;
  const seller = sellers[feudRoll(state.seed, here.x, here.y, 0, 'writ-stall') % sellers.length];
  seller.shopStock = [...seller.shopStock!, createRepWrit(state)];
  state.writs = { ...w, stocked: true };
}

/** Made only here, outside ITEM_TEMPLATES, so no loot roll moves. */
export function createImprintRecoiler(state: { nextId: number }): TobItem {
  return {
    id: `item-${state.nextId++}`,
    name: RECOILER_NAME,
    kind: 'relic',
    glyph: '*',
    color: '#67e8f9',
    valueDrams: RECOILER_VALUE,
    weight: 1,
    reprogrammable: true,
    description: `Imprint it where you stand, stratum or surface, and it brings you and your company back there. A jump burns ${RECOILER_CELLS} Energy Cells, or ${RECOILER_CELLS} charge from a socketed cell.`,
  };
}

/** The only one ever sold: on one stall, in one town the seed picks, from the pilgrim's first visit. */
export function stockRecoiler(state: TobGameState): void {
  if (state.recoilerStocked || state.viewMode !== 'local' || state.depth !== 0) return;
  const here = state.overworld[owIdxOf(state.owX, state.owY)];
  // Oakhaven has a single produce stall, and a recoiler of its own.
  const sells = (id?: string | null) => Boolean(id) && id !== 'frontier_village' && id !== 'oakhaven';
  if (!sells(here?.settlementId)) return;
  const towns = state.overworld.filter((t) => sells(t.settlementId));
  const at = towns[feudRoll(state.seed, 0, 0, 0, 'recoiler-town') % towns.length];
  if (at.x !== here.x || at.y !== here.y) return;
  const stalls = state.enemies.filter((e) => e.isMerchant && e.shopStock && e.merchantSpecialty !== 'produce');
  if (stalls.length === 0) return;
  const makers = stalls.filter((e) => e.merchantSpecialty === 'tinker' || e.npcService === 'tinker' || e.merchantSpecialty === 'arms');
  const from = makers.length > 0 ? makers : stalls;
  const seller = from[feudRoll(state.seed, here.x, here.y, 0, 'recoiler-stall') % from.length];
  seller.shopStock = [...seller.shopStock!, createImprintRecoiler(state)];
  state.recoilerStocked = true;
}

/** Why a faction would not honour a writ, or null. Render-safe. */
export function getWritRefusal(state: TobGameState, faction: NonPlayerFactionId): string | null {
  if (writsOf(state).signed.includes(faction)) return 'They have honoured one already';
  if (faction === 'robots' && isEvicted(state)) return 'The ledger has no name of yours to put on it';
  return null;
}

/** Signs a Blank Writ of Standing over to one faction. */
export function performUseRepWrit(
  prev: TobGameState,
  itemId: string,
  faction: NonPlayerFactionId
): TobGameState {
  if (prev.gameOver) return prev;
  const item = prev.player.inventory.find((it) => it.id === itemId && it.isRepWrit);
  if (!item) return prev;
  const state = cloneForMutation(prev);
  const refusal = getWritRefusal(prev, faction);
  if (refusal) {
    pushLog(state, `${refusal}.`, 'info');
    return state;
  }
  const w = writsOf(state);
  state.writs = { ...w, signed: [...w.signed, faction] };
  state.player.inventory = state.player.inventory.filter((it) => it.id !== itemId);
  state.factionRep[faction] = (state.factionRep[faction] ?? 0) + REP_WRIT_BONUS;
  const label = getFactionDisplayName(faction, state.sultans);
  pushLog(state, `You sign the ${item.name} in ${label}’s name (+${REP_WRIT_BONUS} standing).`, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `+${REP_WRIT_BONUS} REP`, color: '#fde047' });
  state.pendingAudio.push('mutation');
  return state;
}

/** Imprints the pilgrim's current local zone onto a Reprogrammable Recoiler. */
export function performImprintRecoiler(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  if (hasVisibleHostile(prev)) {
    const s = cloneForMutation(prev);
    pushLog(s, 'Cannot calibrate a recoiler with hostiles in sight.', 'damage');
    return s;
  }
  const item = prev.player.inventory.find((it) => it.id === itemId && it.reprogrammable);
  if (!item) return prev;
  const state = cloneForMutation(prev);
  const subX = state.subX ?? 1;
  const subY = state.subY ?? 1;
  state.player.inventory = state.player.inventory.map((it) =>
    it.id === itemId
      ? {
          ...it,
          imprintedZone: {
            owX: state.owX,
            owY: state.owY,
            subX,
            subY,
            depth: state.depth,
            zoneName: state.zoneName,
          },
        }
      : it
  );
  pushLog(state, `Imprinted ${state.zoneName} onto ${item.name}.`, 'mutation');
  state.pendingAudio.push('pickup');
  return state;
}

/** Returns the pilgrim to the zone imprinted on a Reprogrammable Recoiler. */
export function performTriggerImprintedRecoiler(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver) return prev;
  const item = prev.player.inventory.find((it) => it.id === itemId && it.reprogrammable);
  if (!item || !item.imprintedZone) {
    const s = cloneForMutation(prev);
    pushLog(s, 'That recoiler has not been imprinted with a destination yet.', 'info');
    return s;
  }
  if (prev.viewMode === 'local') {
    if (hasVisibleHostile(prev)) {
      const s = cloneForMutation(prev);
      pushLog(s, 'Cannot fold space with hostiles in sight!', 'damage');
      return s;
    }
    if (isActorUnderNormality(prev.tiles[idxOf(prev.player.x, prev.player.y)], prev.player)) {
      const s = cloneForMutation(prev);
      pushLog(s, 'Ontological normality anchors you here—the recoiler whines and stalls.', 'info');
      return s;
    }
  }
  const target = item.imprintedZone;
  if (
    prev.viewMode === 'local' && prev.owX === target.owX && prev.owY === target.owY && prev.depth === target.depth &&
    (prev.subX ?? 1) === target.subX && (prev.subY ?? 1) === target.subY
  ) {
    const s = cloneForMutation(prev);
    pushLog(s, `You are already standing in ${target.zoneName}.`, 'info');
    return s;
  }
  const charged = Boolean(item.powerCell) && (item.cellCharge ?? 0) >= RECOILER_CELLS;
  if (!charged && getActorAmmoCount(prev.player, 'cell') < RECOILER_CELLS) {
    const s = cloneForMutation(prev);
    pushLog(s, `The ${item.name} needs ${RECOILER_CELLS} Energy Cells, or a socketed cell with ${RECOILER_CELLS} charge, to fold space.`, 'damage');
    return s;
  }
  const recalled = recallMindBeforeLeaving(prev);
  if (recalled) return recalled;

  const state = cloneForMutation(prev);
  if (charged) {
    updateHeldItem(state.player, item.id, (it) => ({ ...it, cellCharge: (it.cellCharge ?? 0) - RECOILER_CELLS }));
  } else {
    const pool = { ...(state.player.ammoPool ?? { arrow: 0, slug: 0, cell: state.player.ammo }) };
    pool.cell = Math.max(0, (pool.cell ?? 0) - RECOILER_CELLS);
    state.player.ammoPool = pool;
    state.player.ammo = pool.arrow + pool.slug + pool.cell;
  }
  if (state.viewMode === 'local') {
    const srcDims = getMapDims(state);
    // Every companion comes, one told to hold included, as on any other road out: a zone never keeps followers.
    const migratingFollowers = state.enemies
      .filter((e) => e.isFollower && !e.isTemporalClone)
      .map((f) => ({ ...f }));
    const departingResidents = state.enemies.filter((e) => !e.isFollower);
    if (migratingFollowers.length > 0) {
      state.retinue = [...(state.retinue ?? []), ...migratingFollowers];
    }
    const curKey = makeZoneCacheKey(state.owX, state.owY, state.subX ?? 1, state.subY ?? 1, state.depth);
    state.zoneCache = {
      ...state.zoneCache,
      [curKey]: {
        zoneName: state.zoneName,
        biomeTint: state.biomeTint,
        mapW: srcDims.w,
        mapH: srcDims.h,
        tiles: state.tiles,
        explored: new Uint8Array(state.explored),
        enemies: departingResidents,
        groundItems: state.groundItems,
        playerX: state.player.x,
        playerY: state.player.y,
      },
    };
  }

  state.owX = target.owX;
  state.owY = target.owY;
  state.subX = target.subX;
  state.subY = target.subY;
  state.depth = 0;
  state.isLost = false;
  state.lostTurns = 0;
  state.viewMode = 'overworld';
  state.roadOffer = null;

  const arrived = performEnterZone(state);
  if (target.depth > 0) {
    const deepKey = makeZoneCacheKey(target.owX, target.owY, target.subX, target.subY, target.depth);
    const cached = arrived.zoneCache[deepKey];
    if (cached) {
      const deepFollowers = arrived.enemies
        .filter((e) => e.isFollower && !e.isTemporalClone)
        .map((f) => ({ ...f }));
      const dims = getMapDims(cached);
      arrived.depth = target.depth;
      arrived.zoneName = cached.zoneName;
      arrived.biomeTint = cached.biomeTint;
      installZoneMap(arrived, cached.tiles, dims.w, dims.h);
      arrived.explored = new Uint8Array(cached.explored);
      arrived.visible = new Uint8Array(dims.w * dims.h);
      arrived.groundItems = cached.groundItems;
      arrived.player.x = cached.playerX;
      arrived.player.y = cached.playerY;
      const residentEnemies = (cached.enemies || []).filter((e) => !e.isFollower);
      const placedFollowers = placeRetinueNearPlayer(
        deepFollowers,
        arrived.tiles,
        isZoneTileWalkable,
        residentEnemies,
        arrived.player.x,
        arrived.player.y,
        dims.w,
        dims.h
      );
      arrived.enemies = [...residentEnemies, ...placedFollowers];
      computeFov(
        arrived.tiles,
        arrived.player.x,
        arrived.player.y,
        getStateFovRadius(arrived),
        arrived.visible,
        arrived.explored
      );
      settleOnArrival(arrived);
      if (getSumpStratumHere(arrived)) checkQuestProgress(arrived);
    } else {
      pushLog(arrived, 'The stratum it remembers has fallen in. It sets you down on the ground above.', 'info');
    }
  }
  pushLog(arrived, `The ${item.name} folds space (-${RECOILER_CELLS} ${charged ? 'charge' : 'Energy Cells'}). You materialize in ${arrived.zoneName}!`, 'mutation');
  arrived.recentPopups.push({ x: arrived.player.x, y: arrived.player.y, text: 'RECOILED', color: '#22d3ee' });
  arrived.pendingAudio.push('mutation');
  return arrived;
}
