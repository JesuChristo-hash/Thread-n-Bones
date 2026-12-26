/**
 * Caverns of Tob engine: authored side quests with staggered depths, fork rewards,
 * world perks, legacy Far Shore guards, and zero-RNG hash placement.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { feudRoll } from '../tobFeuds';
import {
  type SidePerks,
  type SideQuestId,
  type SideQuestOutcome,
  type SideQuestRecord,
  type SideQuestRewardSpec,
  FAR_SHORE_REFILL_FLOOR,
  SIDE_QUEST_META,
  SIDE_QUEST_ORDER,
  buildSideRewardItem,
} from '../tobSideQuests';
import { EVICTED_ROBOT_CAP } from '../tobFugitive';
import type { NonPlayerFactionId } from '../tobFactions';
import type { OverworldTile, TobActor, TobGameState, TobItem, TobQuest } from './model';
import { LEGACY_OW_W, MAP_H, MAP_W, cloneForMutation, idxOf, inBounds, isHostileToPlayer, isWalkableTile, owIdxOf, pushLog } from './core';
import { ENEMY_TEMPLATES } from './enemyTemplates';
import { ITEM_TEMPLATES } from './itemTemplates';
import { isEvicted, isShunnedByTowns } from './act3';
import { createItemFromTemplate } from './items';
import { getReachableFloor } from './joinery';
import { buildHashedEnemy } from './population';
import { isItemInWorld, isTownElder } from './quests';
import { settleLevelUps } from './combat';
import { getLearnedBlueprints } from './tinkering';

const hasLivingNpcName = (state: TobGameState, name: string): boolean => {
  for (const rec of Object.values(state.sideQuests ?? {})) {
    if (rec?.deadNpcs?.includes(name)) return false;
  }
  return true;
};

const isQuestTalkable = (state: TobGameState, npc: TobActor): boolean =>
  npc.hp > 0 &&
  !npc.isFollower &&
  !npc.provoked &&
  !npc.isTemporalClone &&
  !npc.animated &&
  !npc.name.startsWith('Risen ') &&
  !isHostileToPlayer(state, npc);

const recordOf = (state: TobGameState, id: SideQuestId): SideQuestRecord =>
  state.sideQuests?.[id] ?? {};

/** The eastern Far Shore frontier hamlet, or null on legacy pre-expansion saves. Render-safe. */
export function getFarShoreTown(state: TobGameState): OverworldTile | null {
  return (
    state.overworld.find(
      (t) => t.settlementId === 'frontier_village' && t.x >= LEGACY_OW_W
    ) ?? null
  );
}

/** Name of the giver NPC for a side quest, or null on legacy saves missing the Far Shore. Render-safe. */
function getSideQuestGiverName(state: TobGameState, id: SideQuestId): string | null {
  const meta = SIDE_QUEST_META[id];
  if (meta.giver !== 'far_shore_mayor') return meta.giver;
  const town = getFarShoreTown(state);
  if (!town) return null;
  const liveMayor = state.enemies.find(
    (e) => e.faction === 'merchants' && isTownElder(state, e) && state.owX === town.x && state.owY === town.y
  );
  if (liveMayor) return liveMayor.name;
  const existing = state.quests.find((q) => q.kind === 'side' && q.sideId === id);
  if (existing) return existing.giver;
  return null;
}
void getSideQuestGiverName;

/** Overworld tile of a side quest giver's home settlement, or null if unavailable. Render-safe. */
export function getSideQuestHomeTile(state: TobGameState, id: SideQuestId): OverworldTile | null {
  const meta = SIDE_QUEST_META[id];
  if (meta.farShoreOnly) return getFarShoreTown(state);
  return state.overworld.find((t) => t.name === meta.giverTown && t.biome === 'settlement') ?? null;
}

/** Overworld tile of a side quest counter-party's settlement. Render-safe. */
export function getSideQuestCounterTile(state: TobGameState, id: SideQuestId): OverworldTile | null {
  const meta = SIDE_QUEST_META[id];
  return state.overworld.find((t) => t.name === meta.counterTown && t.biome === 'settlement') ?? null;
}

/** Hash-chosen target overworld tile for a side quest, or null on legacy saves lacking valid ground. Render-safe. */
export function pickSideQuestTile(state: TobGameState, id: SideQuestId): OverworldTile | null {
  const meta = SIDE_QUEST_META[id];
  const pool = state.overworld.filter((t) => {
    if (t.biome === 'settlement' || t.biome === 'river' || t.landmarkId || t.historicSiteSultanIdx !== undefined) {
      return false;
    }
    if (meta.farShoreOnly && t.x < LEGACY_OW_W) return false;
    return meta.biomes.includes(t.biome);
  });
  if (pool.length === 0) return null;
  const home = getSideQuestHomeTile(state, id);
  const sorted = home
    ? [...pool].sort(
        (a, b) =>
          Math.abs(a.x - home.x) +
          Math.abs(a.y - home.y) -
          (Math.abs(b.x - home.x) + Math.abs(b.y - home.y))
      )
    : pool;
  const band = sorted.slice(0, Math.min(sorted.length, 8));
  return band[feudRoll(state.seed, 0, 0, meta.depth, `sq-site:${id}`) % band.length];
}

const isSideMayor = (state: TobGameState, npc: TobActor): boolean => {
  const town = getFarShoreTown(state);
  if (!town || state.viewMode !== 'local' || state.depth !== 0) return false;
  if (state.owX !== town.x || state.owY !== town.y) return false;
  return isTownElder(state, npc);
};

const carriesSideItem = (state: TobGameState, questId: string): boolean =>
  state.player.inventory.some((it) => it.questId === questId);

export interface SideQuestOffer {
  sideId: SideQuestId;
  title: string;
  label: string;
  note: string;
}

/** Actionable offer for a side quest giver, or null if started, resolved, or unavailable. Render-safe. */
export function getSideQuestOffer(state: TobGameState, npc: TobActor): SideQuestOffer | null {
  if (!isQuestTalkable(state, npc) || state.player.glotrot || isShunnedByTowns(state)) return null;
  for (const id of SIDE_QUEST_ORDER) {
    if (recordOf(state, id).resolved) continue;
    if (state.quests.some((q) => q.kind === 'side' && q.sideId === id)) continue;
    const meta = SIDE_QUEST_META[id];
    const matches =
      meta.giver === 'far_shore_mayor' ? isSideMayor(state, npc) : npc.name === meta.giver;
    if (!matches) continue;
    const home = getSideQuestHomeTile(state, id);
    const target = pickSideQuestTile(state, id);
    if (!home || !target) continue;
    if (state.viewMode === 'local' && (state.owX !== home.x || state.owY !== home.y || state.depth !== 0)) {
      continue;
    }
    return {
      sideId: id,
      title: meta.title,
      label: meta.offerLabel,
      note: meta.offerNote,
    };
  }
  return null;
}

export interface SideQuestTurnIn {
  quest: TobQuest;
  sideId: SideQuestId;
  outcome: SideQuestOutcome;
  label: string;
  note: string;
}

/** Actionable fork turn-in for either party once the quest item is in the pilgrim's pack. Render-safe. */
export function getSideQuestTurnIn(state: TobGameState, npc: TobActor): SideQuestTurnIn | null {
  if (!isQuestTalkable(state, npc) || state.player.glotrot || isShunnedByTowns(state)) return null;
  for (const q of state.quests) {
    if (q.kind !== 'side' || q.completed || !q.sideId) continue;
    if (recordOf(state, q.sideId).resolved) continue;
    if (!carriesSideItem(state, q.id)) continue;
    const meta = SIDE_QUEST_META[q.sideId];
    const isGiver =
      meta.giver === 'far_shore_mayor'
        ? npc.name === q.giver || isSideMayor(state, npc)
        : npc.name === meta.giver;
    const isCounter = npc.name === meta.counter;
    if (!isGiver && !isCounter) continue;
    const spec = isGiver ? meta.outcomes[0] : meta.outcomes[1];
    return {
      quest: q,
      sideId: q.sideId,
      outcome: spec.outcome,
      label: spec.turnInLabel,
      note: spec.turnInNote,
    };
  }
  return null;
}

/** Next overworld target for a side quest (site while hunting, surviving turn-in town once held). Render-safe. */
export function getSideQuestPlace(
  state: TobGameState,
  q: TobQuest
): { x: number; y: number; name: string; depth?: number } | null {
  if (q.completed || !q.sideId) return null;
  const meta = SIDE_QUEST_META[q.sideId];
  if (meta.farShoreOnly && !getFarShoreTown(state)) return null;
  const at = (x: number | undefined, y: number | undefined, depth?: number) => {
    const t = x === undefined || y === undefined ? undefined : state.overworld[owIdxOf(x, y)];
    return t ? { x: t.x, y: t.y, name: t.name, depth } : null;
  };
  if (carriesSideItem(state, q.id)) {
    if (hasLivingNpcName(state, q.giver)) return at(q.homeX, q.homeY, 0);
    if (q.counterName && hasLivingNpcName(state, q.counterName)) return at(q.counterX, q.counterY, 0);
    return null;
  }
  return at(q.placeX, q.placeY, q.placeDepth ?? meta.depth);
}

/** Journal description for a side quest. Render-safe. */
export function getSideQuestTask(state: TobGameState, q: TobQuest): string {
  if (!q.sideId) return q.description;
  const meta = SIDE_QUEST_META[q.sideId];
  if (q.completed) {
    const out = q.outcome;
    const spec = out ? meta.outcomes.find((o) => o.outcome === out) : undefined;
    return spec ? `Resolved: ${spec.turnInLabel} (${spec.turnInNote}).` : q.description;
  }
  if (carriesSideItem(state, q.id)) {
    const home = q.homeX !== undefined && q.homeY !== undefined ? state.overworld[owIdxOf(q.homeX, q.homeY)]?.name ?? meta.giverTown : meta.giverTown;
    const cTown = q.counterX !== undefined && q.counterY !== undefined ? state.overworld[owIdxOf(q.counterX, q.counterY)]?.name ?? meta.counterTown : meta.counterTown;
    const options: string[] = [];
    if (hasLivingNpcName(state, q.giver)) options.push(`${q.giver} (${home})`);
    if (q.counterName && hasLivingNpcName(state, q.counterName)) options.push(`${q.counterName} (${cTown})`);
    return options.length > 0
      ? `You carry the ${meta.itemName}. Bring it to ${options.join(' — or to ')}.`
      : `You carry the ${meta.itemName}, but neither claimant remains.`;
  }
  const site =
    q.placeX !== undefined && q.placeY !== undefined
      ? state.overworld[owIdxOf(q.placeX, q.placeY)]?.name ?? 'the target site'
      : 'the target site';
  return meta.huntTask(site, q.placeDepth ?? meta.depth);
}

/** True when Basha's Salt-Well free service perk applies to this NPC right now. Render-safe. */
export function isSaltWellFreeService(state: TobGameState, npc: TobActor): boolean {
  if (!state.sidePerks?.saltWellFreeService) return false;
  if (state.viewMode !== 'local' || state.depth !== 0) return false;
  const here = state.overworld[owIdxOf(state.owX, state.owY)];
  return here?.settlementId === 'salt_well' && (npc.npcService === 'purgation' || npc.npcService === 'tinker' || npc.merchantSpecialty === 'tinker');
}

/** True when the Far Shore Mayor's free rest & refill perk applies right now. Render-safe. */
export function isFarShoreFreeRest(state: TobGameState, npc: TobActor): boolean {
  if (!state.sidePerks?.farShoreFreeRest || !isQuestTalkable(state, npc)) return false;
  return isSideMayor(state, npc);
}

/** Starts an authored side quest (does not count toward MAX_OPEN_CONTRACTS). */
export function performTakeSideQuest(
  prev: TobGameState,
  npcId: string,
  sideId: SideQuestId
): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev) return prev;
  const offer = getSideQuestOffer(prev, npcPrev);
  if (!offer || offer.sideId !== sideId) return prev;
  const meta = SIDE_QUEST_META[sideId];
  const target = pickSideQuestTile(prev, sideId);
  const home = getSideQuestHomeTile(prev, sideId);
  const counterTile = getSideQuestCounterTile(prev, sideId);
  if (!target || !home) return prev;

  const state = cloneForMutation(prev);
  const quest: TobQuest = {
    id: `side-${sideId}`,
    title: meta.title,
    giver: npcPrev.name,
    description: meta.huntTask(target.name, meta.depth),
    kind: 'side',
    sideId,
    counterName: meta.counter,
    counterX: counterTile?.x,
    counterY: counterTile?.y,
    homeX: home.x,
    homeY: home.y,
    placeX: target.x,
    placeY: target.y,
    placeDepth: meta.depth,
    itemName: meta.itemName,
    itemDescription: meta.itemDescription,
    targetCount: 1,
    progress: carriesSideItem(state, `side-${sideId}`) ? 1 : 0,
    completed: false,
    rewardDrams: 0,
    rewardXp: 0,
    rewardRep: 0,
  };
  state.quests = [...state.quests, quest];
  const npc = state.enemies.find((e) => e.id === npcId);
  if (npc) npc.npcQuote = meta.offerQuote;
  pushLog(state, `Side quest begun: ${meta.title}. ${quest.description}`, 'loot');
  state.pendingAudio.push('pickup');
  return state;
}

function grantSideReward(state: TobGameState, spec: SideQuestRewardSpec): void {
  const p = state.player;
  if (spec.drams) p.waterDrams += spec.drams;
  if (spec.xp) p.xp += spec.xp;
  if (spec.bits) p.bits = (p.bits ?? 0) + spec.bits;
  if (spec.freeBlueprint) {
    const known = new Set(getLearnedBlueprints(p).map((b) => b.name));
    const candidate = ITEM_TEMPLATES.find(
      (t) => (t.kind === 'weapon' || t.kind === 'armor') && (t.valueDrams ?? 0) >= 60 && !known.has(t.name)
    );
    if (candidate) {
      p.learnedBlueprints = [...(p.learnedBlueprints ?? []), candidate.name];
      pushLog(state, `Yael scribes the blueprint for ${candidate.name} into your kit.`, 'loot');
    }
  }
  if (spec.rep) {
    for (const [fid, delta] of Object.entries(spec.rep) as Array<[NonPlayerFactionId, number]>) {
      const next = (state.factionRep[fid] ?? 0) + delta;
      // Obey Ontological Fugitive eviction lock: automata never pardon an unindexed exile before Usurp.
      state.factionRep[fid] = fid === 'robots' && isEvicted(state) ? Math.min(next, EVICTED_ROBOT_CAP) : next;
    }
  }
  if (spec.uniqueItem) {
    const rewardItem = buildSideRewardItem(spec.uniqueItem, `item-${state.nextId++}`) as TobItem;
    p.inventory = [...p.inventory, rewardItem];
    pushLog(state, `Received ${rewardItem.name}!`, 'loot');
  }
  if (spec.bonusConsumables) {
    for (const name of spec.bonusConsumables) {
      const tpl = ITEM_TEMPLATES.find((t) => t.name === name);
      if (tpl) {
        const it = createItemFromTemplate(state, tpl);
        p.inventory = [...p.inventory, it];
      }
    }
  }
  if (spec.saltWellFreeService || spec.farShoreFreeRest) {
    const perks: SidePerks = { ...(state.sidePerks ?? {}) };
    if (spec.saltWellFreeService) perks.saltWellFreeService = true;
    if (spec.farShoreFreeRest) perks.farShoreFreeRest = true;
    state.sidePerks = perks;
  }
}

/** Resolves a side quest along the chosen fork, consuming the quest item so it can never be double-dipped. */
export function performResolveSideQuest(
  prev: TobGameState,
  npcId: string,
  sideId: SideQuestId
): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev) return prev;
  const turnIn = getSideQuestTurnIn(prev, npcPrev);
  if (!turnIn || turnIn.sideId !== sideId) return prev;

  const state = cloneForMutation(prev);
  const meta = SIDE_QUEST_META[sideId];
  const spec = meta.outcomes.find((o) => o.outcome === turnIn.outcome)!;

  // Consume strictly: never placed into the NPC's pocket, closing midnight pickpocket double-dips.
  state.player.inventory = state.player.inventory.filter((it) => it.questId !== turnIn.quest.id);
  state.sideQuests = {
    ...(state.sideQuests ?? {}),
    [sideId]: { ...recordOf(state, sideId), resolved: turnIn.outcome },
  };
  state.quests = state.quests.map((q) =>
    q.id === turnIn.quest.id ? { ...q, completed: true, progress: 1, outcome: turnIn.outcome } : q
  );
  grantSideReward(state, spec);
  const npc = state.enemies.find((e) => e.id === npcId);
  if (npc) npc.npcQuote = spec.quote;
  pushLog(state, `SIDE QUEST COMPLETE: ${meta.title} (${spec.turnInNote}).`, 'loot');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'QUEST COMPLETE', color: '#fde047' });
  state.pendingAudio.push('mutation');
  settleLevelUps(state);
  return state;
}

/** Far Shore Mayor's free hospitality perk once the Boundary Charter is returned. */
export function performFarShoreRest(prev: TobGameState, npcId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev || !isFarShoreFreeRest(prev, npcPrev)) return prev;
  const state = cloneForMutation(prev);
  state.player.hp = state.player.maxHp;
  state.player.thirst = 0;
  if (state.player.waterDrams < FAR_SHORE_REFILL_FLOOR) {
    state.player.waterDrams = FAR_SHORE_REFILL_FLOOR;
  }
  const npc = state.enemies.find((e) => e.id === npcId);
  if (npc) npc.npcQuote = 'Drink deep and sleep dry. The cistern remembers who kept the charter.';
  pushLog(state, `You rest and refill at the frontier cistern (HP full, thirst cleared, at least ${FAR_SHORE_REFILL_FLOOR} dr).`, 'water');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'RESTORED', color: '#38bdf8' });
  state.pendingAudio.push('drink');
  return state;
}

/** Places side-quest fixtures, items, and hashed guards idempotently on arrival (zero sim RNG). */
export function settleSideQuests(state: TobGameState): void {
  if (state.viewMode !== 'local') return;
  for (const id of SIDE_QUEST_ORDER) {
    if (recordOf(state, id).resolved) continue;
    const meta = SIDE_QUEST_META[id];
    const target = pickSideQuestTile(state, id);
    if (!target || state.owX !== target.x || state.owY !== target.y) continue;
    if (isItemInWorld(state, meta.itemId)) continue;

    // Far Shore surface cairn + guaranteed shaft down.
    if (meta.surfaceCairn && state.depth === 0) {
      if (!state.tiles.some((t) => t.kind === 'stairs_down')) {
        const open = getReachableFloor(state, state.player, new Set(state.enemies.map((e) => idxOf(e.x, e.y))));
        const pick = open[feudRoll(state.seed, state.owX, state.owY, 0, `sq-stair:${id}`) % Math.max(1, open.length)];
        if (pick !== undefined) {
          state.tiles[pick] = { ...state.tiles[pick], kind: 'stairs_down', feature: undefined };
        }
      }
      if (!state.enemies.some((e) => e.name.startsWith('Charter-Scout '))) {
        const busy = new Set(state.enemies.map((e) => idxOf(e.x, e.y)));
        const reach = getReachableFloor(state, state.player, busy).filter((i) => state.visible[i] !== 1);
        const pool = reach.length > 0 ? reach : getReachableFloor(state, state.player, busy);
        const spot = pool[feudRoll(state.seed, state.owX, state.owY, 0, `sq-scout:${id}`) % Math.max(1, pool.length)];
        const tpl = ENEMY_TEMPLATES.find((t) => t.name === meta.guardBase);
        if (spot !== undefined && tpl) {
          const scout = buildHashedEnemy(state, tpl, spot, 1);
          scout.name = `Charter-Scout (${meta.guardBase})`;
          scout.color = meta.guardColor;
          scout.x = spot % MAP_W;
          scout.y = Math.floor(spot / MAP_W);
          state.enemies.push(scout);
        }
      }
      continue;
    }

    if (state.depth !== meta.depth) continue;
    const busy = new Set(state.enemies.map((e) => idxOf(e.x, e.y)));
    const spots = getReachableFloor(state, state.player, busy).filter(
      (i) => state.tiles[i].kind === 'floor' && !state.tiles[i].container && !state.tiles[i].liquid
    );
    const ring: Array<[number, number]> = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
    const isNonBlocking = (i: number): boolean => {
      const x = i % MAP_W;
      const y = Math.floor(i / MAP_W);
      if (x <= 0 || x >= MAP_W - 1 || y <= 0 || y >= MAP_H - 1) return false;
      const around = ring.map(([dx, dy]) => state.tiles[idxOf(x + dx, y + dy)]);
      if (around.some((a) => a.kind === 'door' || a.kind === 'stairs_up' || a.kind === 'stairs_down')) return false;
      const open = around.map((a) => isWalkableTile(a.kind));
      return open.filter((o, k) => o && !open[(k + 7) % 8]).length === 1;
    };
    const pool = spots.filter((i) => state.visible[i] !== 1);
    const safeSpots = meta.guardCarried ? spots : spots.filter(isNonBlocking);
    const safePool = meta.guardCarried ? pool : pool.filter(isNonBlocking);
    const usable =
      safePool.length > 0 ? safePool : safeSpots.length > 0 ? safeSpots : pool.length > 0 ? pool : spots;
    if (usable.length === 0) continue;
    const at = usable[feudRoll(state.seed, state.owX, state.owY, state.depth, `sq-place:${id}`) % usable.length];
    const ax = at % MAP_W;
    const ay = Math.floor(at / MAP_W);

    const questItem: TobItem = {
      id: meta.itemId,
      questId: `side-${id}`,
      name: meta.itemName,
      kind: 'relic',
      glyph: '*',
      color: meta.itemColor,
      weight: 1,
      valueDrams: 0,
      description: meta.itemDescription,
    };

    const guardTpl = ENEMY_TEMPLATES.find((t) => t.name === meta.guardBase);
    if (meta.guardCarried && guardTpl) {
      const carrier = buildHashedEnemy(state, guardTpl, at, Math.max(1, meta.depth));
      carrier.name = meta.guardName;
      carrier.color = meta.guardColor;
      carrier.inventory = [...carrier.inventory, questItem];
      carrier.x = ax;
      carrier.y = ay;
      state.enemies.push(carrier);
    } else {
      const kind = meta.containerKind ?? 'chest';
      state.tiles[at] = {
        ...state.tiles[at],
        kind: 'furniture',
        feature: kind,
        liquid: null,
        container: {
          opened: false,
          loot: [questItem],
        },
      };
      if (guardTpl) {
        const adj = [
          [ax + 1, ay], [ax - 1, ay], [ax, ay + 1], [ax, ay - 1],
        ].find(([x, y]) => inBounds(x, y) && isWalkableTile(state.tiles[idxOf(x, y)].kind) && !busy.has(idxOf(x, y)));
        const gx = adj ? adj[0] : ax;
        const gy = adj ? adj[1] : ay;
        const g = buildHashedEnemy(state, guardTpl, idxOf(gx, gy), Math.max(1, meta.depth));
        g.name = meta.guardName;
        g.color = meta.guardColor;
        g.x = gx;
        g.y = gy;
        if (gx !== ax || gy !== ay) state.enemies.push(g);
      }
    }
    pushLog(state, `Somewhere on this stratum lies the ${meta.itemName}.`, 'info');
  }
}

/** Keeps side quest progress synced to item possession (never kills) and closes dead-end quests cleanly. */
export function syncSideQuests(state: TobGameState): void {
  for (let i = 0; i < state.quests.length; i++) {
    const q = state.quests[i];
    if (q.kind !== 'side' || q.completed || !q.sideId) continue;
    const rec = recordOf(state, q.sideId);
    if (rec.resolved) {
      state.quests[i] = { ...q, completed: true, progress: 1, outcome: rec.resolved };
      continue;
    }
    const giverDead = !hasLivingNpcName(state, q.giver);
    const counterDead = !q.counterName || !hasLivingNpcName(state, q.counterName);
    if (giverDead && counterDead) {
      state.quests[i] = { ...q, completed: true };
      pushLog(state, `"${q.title}" closes quietly — neither claimant remains.`, 'info');
      continue;
    }
    const want = carriesSideItem(state, q.id) ? 1 : 0;
    if (q.progress !== want) {
      state.quests[i] = { ...q, progress: want };
      if (want === 1) pushLog(state, getSideQuestTask(state, { ...q, progress: want }), 'loot');
    }
  }
}

/** Records the death of a named side quest giver or counter-party without breaking the alternate fork. */
export function noteSideNpcDeath(state: TobGameState, dead: TobActor): void {
  if (dead.isTemporalClone || dead.animated || dead.name.startsWith('Risen ')) return;
  for (const id of SIDE_QUEST_ORDER) {
    const meta = SIDE_QUEST_META[id];
    const q = state.quests.find((o) => o.kind === 'side' && o.sideId === id && !o.completed);
    const giverName = meta.giver === 'far_shore_mayor' ? q?.giver : meta.giver;
    const hit = dead.name === giverName || dead.name === meta.counter;
    if (!hit) continue;
    const prev = recordOf(state, id);
    const deadNpcs = prev.deadNpcs?.includes(dead.name) ? prev.deadNpcs : [...(prev.deadNpcs ?? []), dead.name];
    state.sideQuests = { ...(state.sideQuests ?? {}), [id]: { ...prev, deadNpcs } };
    if (q && !prev.resolved) {
      const other = dead.name === giverName ? meta.counter : giverName;
      if (other && !deadNpcs.includes(other)) {
        pushLog(state, `${dead.name} is dead; ${other} can still close "${meta.title}".`, 'info');
      }
    }
  }
}

/** Small sanity clamp so unused imports stay clean on strict builds. */
void MAP_H;
