/**
 * Caverns of Tob engine: paid work: offers, hunts, parcels, fences.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { getArtsTaughtBy } from '../tobArts';
import { getFencePrice, isFenceNever, pickTownFence } from '../tobCollisions';
import { emptyCrimeRecord, getOverworldHazardTier, isWardenLike } from '../tobCrime';
import { areActorsHostile } from '../tobFactions';
import { getLockedItemRefusal, isItemProtectedFromBulk } from '../tobItemMeta';
import {
  CONTRACT_ABANDON_REP,
  CONTRACT_OFFER_TURNS,
  CONTRACT_REP,
  type ContractDraft,
  type ContractPlace,
  MAX_OPEN_CONTRACTS,
  PARCEL_CONTENTS,
  PARCEL_OPENED_SUFFIX,
  draftContract,
  getContractReach,
  getContractTier,
} from '../tobQuests';
import { getNextSecret } from '../tobSecrets';
import { resolveSettlementId } from '../tobVillages';
import type { TobActor, TobGameState, TobItem, TobQuest } from './model';
import { MAP_W, cloneForMutation, idxOf, isHostileToPlayer, nextRand, owIdxOf, pushLog } from './core';
import { ITEM_TEMPLATES } from './itemTemplates';
import { ENEMY_TEMPLATES } from './enemyTemplates';
import { createItemFromTemplate } from './items';
import { sellsProduce } from './merchants';
import { buildTemplateEnemy } from './population';
import { getReachableFloor } from './joinery';
import { getSultanSecretsIn, revealHistoricSiteForSultan } from './sultans';
import { carriesQuestItem, getTownFolk, isTownElder, updateQuest } from './quests';
import { isShunnedByTowns } from './act3';
import { isInSettlementTown } from './towns';
import { getSideQuestOffer, getSideQuestTurnIn } from './sideQuests';
import { getCodexTurnIn, getCurioTurnIn } from './hoard';
import { findOpenTileNear, settleLevelUps } from './combat';
import { getPilotBody } from './domination';
import { advanceScheduler } from './scheduler';
import { getAmbushPool } from './travel';
import { getThreatRating } from './look';

export const getOpenContracts = (state: TobGameState): TobQuest[] => (state.quests ?? []).filter((q) => q.contract && !q.completed);

/** Whether this person is the sort who hands out work, here and now. Elders ask for other things. */
export function givesWork(state: TobGameState, npc: TobActor): boolean {
  if (state.viewMode !== 'local' || state.depth !== 0 || !npc.isMerchant || npc.isFollower || npc.provoked) return false;
  if (isHostileToPlayer(state, npc) || isShunnedByTowns(state)) return false;
  return getTownFolk(state, state.overworld[owIdxOf(state.owX, state.owY)]).includes(npc.name);
}

/** The contract this person already has open with the pilgrim. */
export function getContractWith(state: TobGameState, npc: TobActor): TobQuest | undefined {
  return getOpenContracts(state).find((q) => q.giver === npc.name && q.homeX === state.owX && q.homeY === state.owY);
}

/** Creatures of this wild that are hostile to the pilgrim and a fair fight for them at full health. */
function getQuarry(state: TobGameState, place: ContractPlace): Array<{ name: string; depth: number; faction: string }> {
  const biome = state.overworld[owIdxOf(place.x, place.y)].biome;
  const tooMuch = new Set(['Risky', 'Deadly', 'Hopeless']);
  // A shallow copy, so sizing up a creature moves neither the sim RNG nor the id counter.
  const probe: TobGameState = { ...state, player: { ...state.player, hp: state.player.maxHp } };
  return getAmbushPool(state, biome, getContractTier(state.player.level) - 1)
    .filter((t) => !tooMuch.has(getThreatRating(probe, buildTemplateEnemy(probe, t, 0, 0, 0))?.label ?? ''))
    .map((t) => ({ name: t.name, depth: t.minDepth, faction: t.faction }));
}

/** The work this townsperson has for the pilgrim, or null if they have none to give. Changes nothing. */
export function getContractOffer(state: TobGameState, npc: TobActor): ContractDraft | null {
  if (getSideQuestOffer(state, npc) || getSideQuestTurnIn(state, npc) || getCurioTurnIn(state, npc) || getCodexTurnIn(state, npc)) return null;
  if (!givesWork(state, npc) || getContractWith(state, npc)) return null;
  const town = state.overworld[owIdxOf(state.owX, state.owY)];
  const tier = getContractTier(state.player.level);
  const reach = getContractReach(tier);
  const taken = new Set(getOpenContracts(state).map((q) => `${q.placeX}:${q.placeY}`));
  const wilds = state.overworld.filter((t) => {
    const d = Math.max(Math.abs(t.x - town.x), Math.abs(t.y - town.y));
    return (
      d >= 2 && d <= reach &&
      t.biome !== 'settlement' && t.biome !== 'river' &&
      !t.landmarkId && t.historicSiteSultanIdx === undefined &&
      getOverworldHazardTier(t.biome) <= 1 + tier &&
      !taken.has(`${t.x}:${t.y}`)
    );
  });
  const done = state.quests.filter((q) => q.contract && q.completed && q.giver === npc.name).length;
  const date = Math.floor(state.turn / CONTRACT_OFFER_TURNS);
  return draftContract({
    seedText: `${state.seed}:contract:${town.x}:${town.y}:${npc.name}:${done}:${date}`,
    deckText: `${state.seed}:deck:${town.x}:${town.y}:${date}`,
    seat: getTownFolk(state, town).indexOf(npc.name) + done,
    level: state.player.level,
    town,
    wilds,
    getQuarry: (place) => getQuarry(state, place),
    otherTowns: state.overworld
      .filter((t) => t.biome === 'settlement' && t !== town)
      .map((t) => ({ x: t.x, y: t.y, name: t.name, people: getTownFolk(state, t) })),
  });
}

export function performRequestQuest(prev: TobGameState, npcId: string): TobGameState {
  const npc = prev.enemies.find((e) => e.id === npcId);
  if (prev.gameOver || !npc) return prev;
  const offer = getContractOffer(prev, npc);
  if (!offer) return prev;
  const state = cloneForMutation(prev);
  if (getOpenContracts(state).length >= MAX_OPEN_CONTRACTS) {
    pushLog(state, `You already carry ${MAX_OPEN_CONTRACTS} contracts. Finish one, or give one up in your journal (J).`, 'info');
    return state;
  }
  const q: TobQuest = {
    id: `contract-${state.nextId++}`,
    title: offer.title,
    giver: npc.name,
    description: offer.task,
    kind: offer.kind,
    contract: true,
    homeX: state.owX,
    homeY: state.owY,
    placeX: offer.place?.x,
    placeY: offer.place?.y,
    placeDepth: offer.placeDepth,
    quarry: offer.quarry,
    itemName: offer.item?.name,
    itemDescription: offer.item?.description,
    toName: offer.toName,
    thanks: offer.thanks,
    baseline: offer.kind === 'shrines' ? (state.shrinesInspected ?? 0) + (state.codicesRead ?? 0) : undefined,
    sparedBonus: offer.sparedBonus,
    whereLost: offer.whereLost,
    stallPrice: offer.stallPrice,
    fence: offer.fence,
    targetCount: offer.targetCount,
    progress: 0,
    rewardDrams: offer.rewardDrams,
    rewardXp: offer.rewardXp,
    rewardRep: CONTRACT_REP,
    completed: false,
  };
  if (q.kind === 'deliver') state.player.inventory = [...state.player.inventory, createQuestItem(state, q)];
  state.quests = [...state.quests, q];
  pushLog(state, `Contract taken: ${q.title}. ${q.description}`, 'water');
  state.pendingAudio.push('drink');
  return state;
}

/** Hand back a contract. Costs a little standing, and whatever was carried for it. */
export function performAbandonQuest(prev: TobGameState, questId: string): TobGameState {
  const q = prev.quests.find((o) => o.id === questId);
  if (prev.gameOver || (!q?.contract && q?.kind !== 'side') || q.completed) return prev;
  const state = cloneForMutation(prev);
  const keep = (it: TobItem) => it.questId !== questId;
  state.quests = state.quests.filter((o) => o.id !== questId);
  state.player.inventory = state.player.inventory.filter(keep);
  state.groundItems = state.groundItems.filter(keep);
  state.zoneCache = Object.fromEntries(
    Object.entries(state.zoneCache).map(([k, z]) => [k, z.groundItems.every(keep) ? z : { ...z, groundItems: z.groundItems.filter(keep) }])
  );
  if (q.kind === 'side') {
    pushLog(state, `You set aside "${q.title}".`, 'info');
    return state;
  }
  state.factionRep.merchants = (state.factionRep.merchants ?? 0) - CONTRACT_ABANDON_REP;
  pushLog(state, `You give up on "${q.title}". The Water Guild makes a note of it (-${CONTRACT_ABANDON_REP} rep).`, 'info');
  return state;
}

/** Puts a quest's pennant on the map, or takes it off. */
export function performToggleQuestMarker(prev: TobGameState, questId: string): TobGameState {
  return { ...prev, quests: prev.quests.map((q) => (q.id === questId ? { ...q, unmarked: !q.unmarked } : q)) };
}

function createQuestItem(state: TobGameState, q: TobQuest, at?: { x: number; y: number }): TobItem {
  return {
    id: `item-${state.nextId++}`,
    name: q.itemName ?? 'Sealed Parcel',
    kind: 'relic',
    glyph: '*',
    color: '#5eead4',
    valueDrams: 0,
    weight: 1,
    questId: q.id,
    description: q.itemDescription ?? '',
    ...at,
  };
}

/**
 * The first time the pilgrim stands on a contract's stratum, the lost thing or the pack is put there, out
 * of sight. Done on arrival, not at worldgen, so it also works in places visited before.
 */
export function placeContractThings(state: TobGameState): void {
  if (state.viewMode !== 'local' || (state.subX ?? 1) !== 1 || (state.subY ?? 1) !== 1) return;
  for (const q of getOpenContracts(state)) {
    if (q.placed || (q.kind !== 'fetch' && q.kind !== 'hunt')) continue;
    if (q.placeX !== state.owX || q.placeY !== state.owY || q.placeDepth !== state.depth) continue;
    const busy = new Set(state.enemies.map((e) => idxOf(e.x, e.y)));
    let spots = getReachableFloor(state, state.player, busy).filter((i) => state.visible[i] !== 1);
    if (spots.length === 0) continue;
    if (q.kind === 'hunt') {
      // Nothing that cannot be driven off (a legendary, a boss, a guardian) may be camped by the den: a
      // Legendary Silverback ate a whole pack of hounds before the pilgrim found them.
      const tpl = ENEMY_TEMPLATES.find((t) => t.name === q.quarry);
      const pack = { id: 'contract-pack', faction: tpl?.faction ?? 'beasts' } as TobActor;
      const strong = state.enemies.filter(
        (e) => (e.isLegendary || e.isBoss || e.isGuardian) && e.name !== q.quarry && areActorsHostile(pack, e, state.factionRep)
      );
      const clear = spots.filter((i) => strong.every((e) => Math.hypot(e.x - (i % MAP_W), e.y - Math.floor(i / MAP_W)) >= 10));
      if (clear.length > 0) spots = clear;
    }
    const at = spots[Math.floor(spots.length * (0.6 + nextRand(state) * 0.35))];
    const ax = at % MAP_W;
    const ay = Math.floor(at / MAP_W);
    if (q.kind === 'fetch' && q.whereLost === 'stall') {
      // Sold on: it sits on a trader's stall here, priced like anything else (the pay covers it).
      const stall = state.enemies.find((e) => e.isMerchant && !e.isFollower && !sellsProduce(e) && !isHostileToPlayer(state, e))
        ?? state.enemies.find((e) => e.isMerchant && !e.isFollower && !isHostileToPlayer(state, e));
      if (!stall) continue;
      const item = { ...createQuestItem(state, q), valueDrams: q.stallPrice ?? 20 };
      stall.shopStock = [...(stall.shopStock ?? []), item];
      pushLog(state, `Word in the square: ${stall.name} has a ${q.itemName} on the stall.`, 'loot');
    } else if (q.kind === 'fetch' && q.whereLost === 'carried') {
      // Something down here picked it up and carries it still; it spills when the carrier dies, and a carrier
      // made a companion hands it over like any of its gear.
      // Only something the work is fair for picks it up: never the stratum's apex (a Cavern Silverback
      // carried one at level 5), judged as hunts judge their quarry.
      const tooMuch = new Set(['Risky', 'Deadly', 'Hopeless']);
      const probe: TobGameState = { ...state, player: { ...state.player, hp: state.player.maxHp } };
      // ...and only something standing where the pilgrim can walk to (a Mantis Stalker sealed in a side
      // pocket carried one out of reach).
      const walkable = new Set(getReachableFloor(state, state.player, new Set()));
      const carriers = state.enemies.filter(
        (e) => !e.isMerchant && !e.isFollower && !e.isBoss && !e.isGuardian && !e.isLegendary && !e.isDormantBody && e.hp > 0 &&
          walkable.has(idxOf(e.x, e.y)) && state.visible[idxOf(e.x, e.y)] !== 1 && !tooMuch.has(getThreatRating(probe, e)?.label ?? '')
      );
      // ...and, as a den is, kept 10+ tiles from anything that would prey on it and cannot be driven off: in the
      // dark a legendary Mantis Stalker that could not see the pilgrim ate the carrier instead.
      const preyedOn = (c: TobActor) =>
        state.enemies.some(
          (e) => (e.isLegendary || e.isBoss || e.isGuardian) && e.id !== c.id && areActorsHostile(c, e, state.factionRep) && Math.hypot(e.x - c.x, e.y - c.y) < 10
        );
      // Best of all, nothing hostile within 8 at all: a Hulking Baboon beside it ate the carrier in three turns.
      const alone = (c: TobActor) => !state.enemies.some((e) => e.id !== c.id && areActorsHostile(c, e, state.factionRep) && Math.hypot(e.x - c.x, e.y - c.y) < 8);
      const safe = carriers.filter((c) => !preyedOn(c));
      const quiet = safe.filter(alone);
      const carrier = (quiet.length > 0 ? quiet : safe.length > 0 ? safe : carriers).sort((a, b) => Math.hypot(a.x - ax, a.y - ay) - Math.hypot(b.x - ax, b.y - ay))[0];
      if (carrier) {
        carrier.inventory = [...carrier.inventory, createQuestItem(state, q)];
        updateQuest(state, q.id, { carrierName: carrier.name });
      } else {
        state.groundItems = [...state.groundItems, createQuestItem(state, q, { x: ax, y: ay })];
      }
    } else if (q.kind === 'fetch') {
      state.groundItems = [...state.groundItems, createQuestItem(state, q, { x: ax, y: ay })];
    } else {
      const tpl = ENEMY_TEMPLATES.find((t) => t.name === q.quarry);
      if (!tpl) continue;
      // A restock tops the den up to what is still owed, counting the quarry still about.
      const about = q.refills ? state.enemies.filter((e) => e.name === q.quarry).length : 0;
      const need = Math.max(0, q.targetCount - q.progress - about);
      // The pack has driven off as many of the usual creatures, so the place is no more crowded for it.
      const ordinary = state.enemies.filter(
        (e) => !e.isMerchant && !e.isFollower && !e.isLegendary && !e.isBoss && !e.isDormantBody && e.name !== q.quarry &&
          isHostileToPlayer(state, e) && state.visible[idxOf(e.x, e.y)] !== 1
      );
      // A pack that has taken a den has cleared it: anything near that would prey on it goes first (Banana
      // Groves' roaming Sunder-Banana Trees ate whole packs of rats before the pilgrim arrived), then the
      // nearest of the rest, as many as the pack is strong.
      const pack = { id: 'contract-pack', faction: tpl.faction } as TobActor;
      const fromDen = (e: TobActor) => Math.hypot(e.x - ax, e.y - ay);
      const preys = (e: TobActor) => areActorsHostile(pack, e, state.factionRep);
      const predators = ordinary.filter((e) => preys(e) && fromDen(e) <= 12);
      const rest = ordinary.filter((e) => !predators.includes(e)).sort((a, b) => fromDen(a) - fromDen(b));
      const driven = new Set([...predators, ...rest.slice(0, Math.max(0, need - predators.length))].map((e) => e.id));
      state.enemies = state.enemies.filter((e) => !driven.has(e.id));
      const den = [...spots].sort(
        (a, b) => Math.hypot((a % MAP_W) - ax, Math.floor(a / MAP_W) - ay) - Math.hypot((b % MAP_W) - ax, Math.floor(b / MAP_W) - ay)
      );
      for (const i of den.slice(0, need)) {
        state.enemies.push(buildTemplateEnemy(state, tpl, i % MAP_W, Math.floor(i / MAP_W), Math.max(0, state.depth - tpl.minDepth)));
      }
    }
    updateQuest(state, q.id, { placed: true });
  }
}

/** How often a hunt's den restocks after something else killed the quarry. */
const HUNT_DEN_REFILLS = 2;

/**
 * The quarry died at its den by another hand (a carnivorous tree, a rival pack): that kill is not the
 * pilgrim's, so the den restocks out of sight, a couple of times at most, rather than leave the job
 * unfinishable.
 */
export function noteQuarryLostToWild(state: TobGameState, dead: TobActor): void {
  if (state.viewMode !== 'local') return;
  for (const q of getOpenContracts(state)) {
    if (q.kind !== 'hunt' || !q.placed || q.progress >= q.targetCount || (q.refills ?? 0) >= HUNT_DEN_REFILLS) continue;
    if (dead.name !== q.quarry) continue;
    if (q.placeX !== state.owX || q.placeY !== state.owY || q.placeDepth !== state.depth) continue;
    updateQuest(state, q.id, { placed: false, refills: (q.refills ?? 0) + 1 });
  }
}

/** A hunt's quarry beguiled or recruited instead of killed: it is off the land all the same, and counts. */
export function noteQuarrySpared(state: TobGameState, spared: TobActor): void {
  if (spared.isFollower) return;
  for (const q of getOpenContracts(state)) {
    if (q.kind !== 'hunt' || q.progress >= q.targetCount) continue;
    if (spared.name !== q.quarry && !spared.name.endsWith(`(Legendary ${q.quarry})`)) continue;
    const progress = q.progress + 1;
    updateQuest(state, q.id, { progress, spared: (q.spared ?? 0) + 1 });
    pushLog(state, `${q.title}: ${progress} of ${q.targetCount} (spared).`, 'loot');
    if (progress >= q.targetCount) announceReady(state, q);
    return;
  }
}

/** Counts a kill toward every hunt for that creature, wherever it fell. */
export function noteQuarryKill(state: TobGameState, dead: TobActor): void {
  for (const q of getOpenContracts(state)) {
    if (q.kind !== 'hunt' || q.progress >= q.targetCount) continue;
    if (dead.name !== q.quarry && !dead.name.endsWith(`(Legendary ${q.quarry})`)) continue;
    const progress = q.progress + 1;
    updateQuest(state, q.id, { progress });
    pushLog(state, `${q.title}: ${progress} of ${q.targetCount}.`, 'loot');
    if (progress >= q.targetCount) announceReady(state, q);
  }
}

export function announceReady(state: TobGameState, q: TobQuest): void {
  const home = q.homeX === undefined || q.homeY === undefined ? null : state.overworld[owIdxOf(q.homeX, q.homeY)];
  pushLog(state, `"${q.title}" is done. ${q.giver}${home ? ` in ${home.name}` : ''} will pay when you return.`, 'loot');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'JOB DONE', color: '#fde047' });
}

/** The delivery whose parcel this is, while it is still open work. */
function getParcelQuest(state: TobGameState, item: TobItem): TobQuest | null {
  if (!item.questId) return null;
  const q = state.quests.find((o) => o.id === item.questId);
  return q && q.kind === 'deliver' && !q.completed ? q : null;
}

/** Whether a carried item is an unopened parcel that can be opened. Pure. */
export function canOpenParcel(state: TobGameState, item: TobItem): boolean {
  const q = getParcelQuest(state, item);
  return Boolean(q && !q.parcelOpened && PARCEL_CONTENTS[q.itemName ?? '']);
}

/**
 * Opens a parcel on the way. What comes out depends on the parcel (PARCEL_CONTENTS); the recipient pays
 * half for one they can tell was opened, and the Guild hears of it (completeQuest).
 */
export function performOpenParcel(prev: TobGameState, itemId: string): TobGameState {
  if (prev.gameOver) return prev;
  const itemPrev = prev.player.inventory.find((it) => it.id === itemId);
  if (!itemPrev || !canOpenParcel(prev, itemPrev)) return prev;
  const state = cloneForMutation(prev);
  const q = getParcelQuest(state, itemPrev)!;
  const contents = PARCEL_CONTENTS[q.itemName ?? '']!;
  state.player.inventory = state.player.inventory.map((it) =>
    it.id === itemId ? { ...it, name: `${q.itemName}${PARCEL_OPENED_SUFFIX}` } : it
  );
  updateQuest(state, q.id, { parcelOpened: true });
  pushLog(state, contents.line, 'loot');
  const gives = contents.gives;
  if (gives && 'item' in gives) {
    const tpl = ITEM_TEMPLATES.find((t) => t.name === gives.item);
    if (tpl) {
      const found = createItemFromTemplate(state, tpl);
      state.player.inventory = [...state.player.inventory, found];
      pushLog(state, `You keep the ${found.name}.`, 'loot');
    }
  } else if (gives && 'secret' in gives) {
    const secret = getNextSecret(state.sultans, state.discoveredLoreIds, undefined, (sul) => getSultanSecretsIn(state, sul));
    if (secret) {
      state.discoveredLoreIds = [...state.discoveredLoreIds, secret.key];
      state.player.xp += 20;
      pushLog(state, `The letter says: ${secret.text}`, 'mutation');
      if (secret.kind === 'tomb') revealHistoricSiteForSultan(state, secret.sultanIdx);
      settleLevelUps(state);
    } else {
      pushLog(state, 'It tells you nothing you did not already know.', 'info');
    }
  } else if (gives && 'creature' in gives) {
    const tpl = ENEMY_TEMPLATES.find((t) => t.name === gives.creature);
    const at = state.viewMode === 'local' ? findOpenTileNear(state, state.player.x, state.player.y) : null;
    if (tpl && at) {
      const it = buildTemplateEnemy(state, tpl, at.x, at.y, Math.max(0, state.depth - tpl.minDepth));
      state.enemies.push(it);
      state.recentPopups.push({ x: at.x, y: at.y, text: 'UNFOLDS', color: '#f87171' });
    } else {
      pushLog(state, 'Out here under the sky it has nowhere to unfold, and goes back in.', 'info');
    }
  }
  if (contents.noticed) pushLog(state, `${q.toName ?? 'Whoever signs for it'} will be able to tell.`, 'info');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** What this townsperson pays for a parcel that never reaches its recipient, or null. Pure. */
export function getFenceOffer(state: TobGameState, npc: TobActor): { questId: string; itemName: string; drams: number } | null {
  if (state.depth !== 0) return null;
  for (const q of getOpenContracts(state)) {
    if (q.kind !== 'deliver' || !q.fence || q.fence.name !== npc.name) continue;
    if (q.fence.x !== state.owX || q.fence.y !== state.owY || !carriesQuestItem(state, q)) continue;
    return { questId: q.id, itemName: q.itemName ?? 'parcel', drams: q.fence.drams };
  }
  return null;
}

/**
 * Quirk batch 5: the one stallholder in this town who also buys what should not be sold, or null. Picked by hash
 * among ordinary townsfolk (never an elder, warden, healer, tinker, master of an art or keeper of the town's
 * water), so it is stable for a seed. Render-safe: no RNG, no nextId.
 */
export function getTownFence(state: TobGameState): TobActor | null {
  if (!isInSettlementTown(state)) return null;
  const town = state.overworld[owIdxOf(state.owX, state.owY)];
  const settlement = resolveSettlementId(town);
  const people = state.enemies.filter(
    (e) =>
      e.hp > 0 &&
      e.faction === 'merchants' &&
      !e.npcService &&
      !isFenceNever(e.name) &&
      getArtsTaughtBy(settlement, e.name, false).length === 0 &&
      !e.isFollower &&
      !e.isDormantBody &&
      !e.isBoss &&
      !e.isGuardian &&
      !e.id.startsWith('bounty-') &&
      !isWardenLike(e) &&
      !isTownElder(state, e)
  );
  return pickTownFence(people, state.seed, state.zoneName);
}

export interface StolenGoodsOffer {
  items: TobItem[];
  drams: number;
}

/** What the town fence would give for the stolen goods in the pack, or null. Render-safe. */
export function getStolenGoodsOffer(state: TobGameState, npc: TobActor): StolenGoodsOffer | null {
  if (state.gameOver || npc.provoked || isHostileToPlayer(state, npc)) return null;
  if (getTownFence(state)?.id !== npc.id) return null;
  const items = state.player.inventory.filter((it) => it.stolenFrom && !it.questId && !isItemProtectedFromBulk(it));
  if (items.length === 0) return null;
  return { items, drams: items.reduce((n, it) => n + getFencePrice(it.valueDrams), 0) };
}

/** Sells every stolen thing in the pack to the town fence, at half its worth, with no questions and no record. */
export function performFenceStolenGoods(prev: TobGameState, npcId: string): TobGameState {
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  const offer = npcPrev ? getStolenGoodsOffer(prev, npcPrev) : null;
  if (!npcPrev || !offer) {
    if (npcPrev && !npcPrev.provoked && !isHostileToPlayer(prev, npcPrev) && getTownFence(prev)?.id === npcPrev.id) {
      const lockedStolen = prev.player.inventory.find((it) => it.stolenFrom && !it.questId && it.locked);
      if (lockedStolen) {
        const state = cloneForMutation(prev);
        pushLog(state, getLockedItemRefusal(lockedStolen, 'fence'), 'info');
        return state;
      }
    }
    return prev;
  }
  const state = cloneForMutation(prev);
  const ids = new Set(offer.items.map((it) => it.id));
  state.player.inventory = state.player.inventory.filter((it) => !ids.has(it.id));
  getPilotBody(state).waterDrams += offer.drams;
  const names = offer.items.map((it) => it.name);
  pushLog(
    state,
    `${npcPrev.name} turns over ${names.length > 3 ? `${names.slice(0, 3).join(', ')} and ${names.length - 3} more` : names.join(', ')} and pays ${offer.drams} drams. Whatever they were, they are nobody's now.`,
    'water'
  );
  state.enemies.find((e) => e.id === npcId)!.npcQuote = 'Never saw them. Never saw you.';
  state.pendingAudio.push('drink');
  return state;
}

/** Standing lost with the Water Guild when a parcel is fenced. */
export const FENCED_PARCEL_REP = CONTRACT_ABANDON_REP * 3;

/**
 * Sells a parcel to the fence instead of delivering it: paid at once, the contract is dropped, and the
 * Water Guild remembers it (FENCED_PARCEL_REP) as theft from those who trusted it to you.
 */
export function performSellToFence(prev: TobGameState, npcId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  const offer = npcPrev ? getFenceOffer(prev, npcPrev) : null;
  if (!npcPrev || !offer || isHostileToPlayer(prev, npcPrev)) return prev;
  const parcel = prev.player.inventory.find((it) => it.questId === offer.questId);
  if (parcel?.locked) {
    const state = cloneForMutation(prev);
    pushLog(state, getLockedItemRefusal(parcel, 'fence'), 'info');
    return state;
  }
  const state = cloneForMutation(prev);
  const q = state.quests.find((o) => o.id === offer.questId)!;
  state.player.inventory = state.player.inventory.filter((it) => it.questId !== q.id);
  state.quests = state.quests.filter((o) => o.id !== q.id);
  getPilotBody(state).waterDrams += offer.drams;
  state.factionRep.merchants = (state.factionRep.merchants ?? 0) - FENCED_PARCEL_REP;
  const body = getPilotBody(state);
  body.crimes = { ...(body.crimes ?? emptyCrimeRecord()), thefts: (body.crimes?.thefts ?? 0) + 1, lastCrimeTurn: state.turn };
  pushLog(
    state,
    `${npcPrev.name} weighs the ${offer.itemName} and pays ${offer.drams} drams without a word. ${q.toName} will wait in vain, and the Water Guild hears of it (-${FENCED_PARCEL_REP} rep).`,
    'water'
  );
  const npc = state.enemies.find((e) => e.id === npcId)!;
  npc.npcQuote = 'Never saw you. Never saw it.';
  return state;
}
