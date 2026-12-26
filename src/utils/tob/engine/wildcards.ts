/**
 * Caverns of Tob engine: Stat Drain physicker cures, Blank Faction-Rep Writs, and Reprogrammable Recoilers.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { isActorUnderNormality } from '../tobChrono';
import { type NonPlayerFactionId, getFactionDisplayName } from '../tobFactions';
import { DRAIN_CURE_DRAMS, REP_WRIT_BONUS, cureStatDrain, getTotalStatDrain } from '../tobWildcards';
import { makeZoneCacheKey } from '../tobZones';
import type { TobGameState } from './model';
import { MAP_H, MAP_W, cloneForMutation, idxOf, isHostileToPlayer, pushLog } from './core';
import { recallMindBeforeLeaving } from './domination';
import { hasVisibleHostile } from './scheduler';
import { computeFov, getStateFovRadius } from './stats';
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

/** Consumes a Blank Faction-Rep Writ to shift standing with a chosen faction by +150. */
export function performUseRepWrit(
  prev: TobGameState,
  itemId: string,
  faction: NonPlayerFactionId
): TobGameState {
  if (prev.gameOver) return prev;
  const item = prev.player.inventory.find((it) => it.id === itemId && it.isRepWrit);
  if (!item) return prev;
  const state = cloneForMutation(prev);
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
  const recalled = recallMindBeforeLeaving(prev);
  if (recalled) return recalled;

  const target = item.imprintedZone;
  const state = cloneForMutation(prev);
  if (state.viewMode === 'local') {
    const curKey = makeZoneCacheKey(state.owX, state.owY, state.subX ?? 1, state.subY ?? 1, state.depth);
    state.zoneCache = {
      ...state.zoneCache,
      [curKey]: {
        zoneName: state.zoneName,
        biomeTint: state.biomeTint,
        mapW: MAP_W,
        mapH: MAP_H,
        tiles: state.tiles,
        explored: new Uint8Array(state.explored),
        enemies: state.enemies,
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
      arrived.depth = target.depth;
      arrived.zoneName = cached.zoneName;
      arrived.biomeTint = cached.biomeTint;
      arrived.tiles = cached.tiles;
      arrived.explored = new Uint8Array(cached.explored);
      arrived.enemies = cached.enemies;
      arrived.groundItems = cached.groundItems;
      arrived.player.x = cached.playerX;
      arrived.player.y = cached.playerY;
      computeFov(
        arrived.tiles,
        arrived.player.x,
        arrived.player.y,
        getStateFovRadius(arrived),
        arrived.visible,
        arrived.explored
      );
    }
  }
  pushLog(arrived, `The ${item.name} folds space—you materialize in ${arrived.zoneName}!`, 'mutation');
  arrived.recentPopups.push({ x: arrived.player.x, y: arrived.player.y, text: 'RECOILED', color: '#22d3ee' });
  arrived.pendingAudio.push('mutation');
  return arrived;
}
