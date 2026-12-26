/**
 * Caverns of Tob engine: junk worth hoarding — salvage oddments, collector curios,
 * floating curios, field gadgets, utility wearables, and deterministic hash placement.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { hydrateBitLocker } from '../tobArtifacts';
import { EVICTED_ROBOT_CAP } from '../tobFugitive';
import { getFactionDisplayName } from '../tobFactions';
import {
  CODEX_ARCHIVIST_NAME,
  CODEX_READ_DRAMS,
  CODEX_REP_CAP,
  CODEX_UNREAD_DRAMS,
  CODEX_UNREAD_REP,
  CODEX_UNREAD_XP,
  CURIO_PATRONS,
  CURIO_REP_CAP_PER_BUYER,
  HOARD_CURIO_KEYS,
  HOARD_FLOATING_KEYS,
  HOARD_GADGET_KEYS,
  HOARD_ODDMENT_KEYS,
  HOARD_WEARABLE_KEYS,
  type CurioPatronId,
  type HoardCurioKey,
  type HoardItemKey,
  buildHoardItem,
  getCurioPatronForNpc,
  getCurioPayoutDrams,
  getHoardBiomes,
  getHoardMinDepth,
} from '../tobHoard';
import { feudRoll } from '../tobFeuds';
import type { NonPlayerFactionId } from '../tobFactions';
import type { TobActor, TobGameState, TobItem } from './model';
import {
  LEGACY_MAP_H,
  LEGACY_MAP_W,
  MAP_H,
  MAP_W,
  cloneForMutation,
  idxOf,
  isHostileToPlayer,
  owIdxOf,
  pushLog,
} from './core';
import { getReachableFloor } from './joinery';
import { isEvicted, isShunnedByTowns } from './act3';
import { settleLevelUps } from './combat';
import { transcribeCodexKnowledge } from './itemUse';

/** True when any intact arm slot wears a Tinker's Magnet-Cuff (caps at +1 total across multi-arm builds). */
export function hasMagnetCuff(actor: TobActor): boolean {
  return (actor.bodyParts ?? []).some((bp) => !bp.severed && Boolean(bp.equipped?.magnetCuff));
}

/** Share (0..1) of intact feet slots covered by Silt-Hide Waders (1 pair = 1.0 on 2 feet, 0.5 on 4 feet). */
export function getAcidWaderCoverage(actor: TobActor): number {
  const feet = (actor.bodyParts ?? []).filter((bp) => bp.slot === 'feet' && !bp.severed);
  if (feet.length === 0) return 0;
  const worn = feet.filter((bp) => Boolean(bp.equipped?.acidWader)).length;
  return Math.min(1, worn / feet.length);
}

/** True while the pilgrim stands on the tile where their Silt-Anchor Piton is driven and before expiry. Render-safe. */
export function isPitonAnchored(state: TobGameState, actor: TobActor): boolean {
  const a = actor.pitonAnchor;
  return Boolean(
    actor.isPlayer &&
      a &&
      actor.x === a.x &&
      actor.y === a.y &&
      state.turn <= a.untilTurn
  );
}

/** Clears the piton anchor if present. Returns true if one was pulled free. */
export function clearPitonAnchor(actor: TobActor): boolean {
  if (!actor.pitonAnchor) return false;
  actor.pitonAnchor = undefined;
  return true;
}

/** Turns of piton anchoring remaining after this turn (0 if unanchored). Render-safe. */
export function getPitonTurnsLeft(state: TobGameState): number {
  const a = state.player.pitonAnchor;
  if (!isPitonAnchored(state, state.player) || !a) return 0;
  return Math.max(0, a.untilTurn - state.turn);
}

export interface CurioTurnInView {
  patronId: CurioPatronId;
  items: TobItem[];
  totalDrams: number;
  totalBits: number;
  totalTierC: number;
  totalXp: number;
  repFaction?: NonPlayerFactionId;
  repGain: number;
  repCapped: boolean;
  label: string;
  note: string;
}

/**
 * Collector curio turn-in offer for `npc`, or null when nothing matches (stolen goods are always skipped).
 * Render-safe: zero RNG, zero `nextId`.
 */
export function getCurioTurnIn(state: TobGameState, npc: TobActor): CurioTurnInView | null {
  if (
    state.gameOver ||
    state.player.glotrot ||
    npc.hp <= 0 ||
    npc.isFollower ||
    npc.animated ||
    isHostileToPlayer(state, npc) ||
    isShunnedByTowns(state)
  ) {
    return null;
  }
  const patron = getCurioPatronForNpc(npc.name);
  if (!patron) return null;
  const items = state.player.inventory.filter(
    (it) => it.curioPatron === patron.id && !it.stolenFrom && !it.questId && !it.unidentified
  );
  if (items.length === 0) return null;

  let totalDrams = 0;
  let totalBits = 0;
  let totalTierC = 0;
  let totalXp = 0;
  let repGain = 0;
  const usedBefore = state.curioRepCounts?.[patron.id] ?? 0;
  let used = usedBefore;
  const repRoom = patron.repFaction && patron.repAmount ? Math.max(0, CURIO_REP_CAP_PER_BUYER - usedBefore) : 0;

  for (const it of items) {
    totalDrams += getCurioPayoutDrams(it);
    if (patron.bits) totalBits += patron.bits;
    if (patron.tierC) totalTierC += patron.tierC;
    if (patron.xp) totalXp += patron.xp;
    if (patron.repFaction && patron.repAmount && used < CURIO_REP_CAP_PER_BUYER) {
      repGain += patron.repAmount;
      used++;
    }
  }
  const parts: string[] = [];
  if (totalDrams > 0) parts.push(`+${totalDrams} dr`);
  if (totalBits > 0) parts.push(`+${totalBits} bits`);
  if (totalTierC > 0) parts.push(`+${totalTierC} Tier-C`);
  if (totalXp > 0) parts.push(`+${totalXp} XP`);
  if (patron.repFaction && repGain > 0) {
    parts.push(`+${repGain} ${getFactionDisplayName(patron.repFaction, state.sultans)}`);
  } else if (patron.repFaction && patron.repAmount && repRoom === 0) {
    parts.push('rep capped');
  }
  return {
    patronId: patron.id,
    items,
    totalDrams,
    totalBits,
    totalTierC,
    totalXp,
    repFaction: patron.repFaction,
    repGain,
    repCapped: Boolean(patron.repFaction && patron.repAmount && usedBefore >= CURIO_REP_CAP_PER_BUYER),
    label: `Hand over curios (${items.length})`,
    note: parts.join(', '),
  };
}

/** Consumes matching non-stolen curios strictly (never entering the NPC's pocket) and pays rewards. */
export function performTurnInCurios(prev: TobGameState, npcId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev) return prev;
  const offer = getCurioTurnIn(prev, npcPrev);
  if (!offer) return prev;

  const state = cloneForMutation(prev);
  const patron = CURIO_PATRONS[offer.patronId];
  const ids = new Set(offer.items.map((it) => it.id));
  state.player.inventory = state.player.inventory.filter((it) => !ids.has(it.id));
  state.player.waterDrams += offer.totalDrams;
  if (offer.totalBits > 0) state.player.bits = (state.player.bits ?? 0) + offer.totalBits;
  if (offer.totalTierC > 0) {
    const locker = hydrateBitLocker(state.player.bitLocker);
    locker.C += offer.totalTierC;
    state.player.bitLocker = locker;
  }
  if (offer.totalXp > 0) state.player.xp += offer.totalXp;

  if (offer.repFaction && offer.repGain > 0) {
    const prevCount = state.curioRepCounts?.[offer.patronId] ?? 0;
    const used = Math.min(CURIO_REP_CAP_PER_BUYER, prevCount + offer.items.length);
    state.curioRepCounts = { ...(state.curioRepCounts ?? {}), [offer.patronId]: used };
    const next = (state.factionRep[offer.repFaction] ?? 0) + offer.repGain;
    // Respect Ontological Fugitive eviction lock on Eater Automata before Usurp.
    state.factionRep[offer.repFaction] =
      offer.repFaction === 'robots' && isEvicted(state) ? Math.min(next, EVICTED_ROBOT_CAP) : next;
  }

  const npc = state.enemies.find((e) => e.id === npcId);
  if (npc) npc.npcQuote = patron.quote;
  pushLog(
    state,
    `Handed ${offer.items.length} curio${offer.items.length === 1 ? '' : 's'} to ${patron.npcName} (${offer.note}).`,
    'loot'
  );
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `+${offer.totalDrams} DR`, color: '#5eead4' });
  state.pendingAudio.push('pickup');
  settleLevelUps(state);
  return state;
}

export interface CodexTurnInView {
  items: TobItem[];
  unreadCount: number;
  readCount: number;
  totalDrams: number;
  totalXp: number;
  repGain: number;
  repCapped: boolean;
  label: string;
  note: string;
}

/**
 * Codex archive turn-in offer for Relic-Assayer Thal (skips stolen/quest/unidentified books).
 * Unread volumes pay full archive drams + XP + capped Water Guild rep; studied ones pay paper drams only.
 * Render-safe: zero RNG, zero `nextId`.
 */
export function getCodexTurnIn(state: TobGameState, npc: TobActor): CodexTurnInView | null {
  if (
    state.gameOver ||
    state.player.glotrot ||
    npc.name !== CODEX_ARCHIVIST_NAME ||
    npc.hp <= 0 ||
    npc.isFollower ||
    npc.animated ||
    isHostileToPlayer(state, npc) ||
    isShunnedByTowns(state)
  ) {
    return null;
  }
  const items = state.player.inventory.filter(
    (it) => Boolean(it.isBook) && !it.stolenFrom && !it.questId && !it.unidentified
  );
  if (items.length === 0) return null;

  let unreadCount = 0;
  let readCount = 0;
  let totalDrams = 0;
  let totalXp = 0;
  let repGain = 0;
  const usedBefore = state.codexRepCount ?? 0;
  let used = usedBefore;

  for (const it of items) {
    if (it.bookRead) {
      readCount++;
      totalDrams += CODEX_READ_DRAMS;
    } else {
      unreadCount++;
      totalDrams += CODEX_UNREAD_DRAMS;
      totalXp += CODEX_UNREAD_XP;
      if (used < CODEX_REP_CAP) {
        repGain += CODEX_UNREAD_REP;
        used++;
      }
    }
  }
  const parts: string[] = [`+${totalDrams} dr`];
  if (totalXp > 0) parts.push(`+${totalXp} XP`);
  if (repGain > 0) parts.push(`+${repGain} ${getFactionDisplayName('merchants', state.sultans)}`);
  else if (unreadCount > 0 && usedBefore >= CODEX_REP_CAP) parts.push('rep capped');
  if (unreadCount === 0) parts.push('paper fee');

  return {
    items,
    unreadCount,
    readCount,
    totalDrams,
    totalXp,
    repGain,
    repCapped: unreadCount > 0 && usedBefore >= CODEX_REP_CAP,
    label: `Archive codices (${items.length})`,
    note: parts.join(', '),
  };
}

/**
 * Hands over non-stolen codices strictly (never placed in Thal's pocket).
 * Unread Sultan clues and Act III lease margins are transcribed straight into the journal before removal.
 */
export function performTurnInCodices(prev: TobGameState, npcId: string): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev) return prev;
  const offer = getCodexTurnIn(prev, npcPrev);
  if (!offer) return prev;

  const state = cloneForMutation(prev);
  const loreBefore = state.discoveredLoreIds.length;
  for (const it of offer.items) {
    transcribeCodexKnowledge(state, it);
  }
  const ids = new Set(offer.items.map((it) => it.id));
  state.player.inventory = state.player.inventory.filter((it) => !ids.has(it.id));
  state.player.waterDrams += offer.totalDrams;
  if (offer.totalXp > 0) state.player.xp += offer.totalXp;
  if (offer.repGain > 0) {
    const used = Math.min(CODEX_REP_CAP, (state.codexRepCount ?? 0) + offer.unreadCount);
    state.codexRepCount = used;
    state.factionRep.merchants = (state.factionRep.merchants ?? 0) + offer.repGain;
  }
  const loreGained = state.discoveredLoreIds.length - loreBefore;
  const npc = state.enemies.find((e) => e.id === npcId);
  if (npc) {
    npc.npcQuote =
      offer.unreadCount > 0
        ? 'Unbroken spines—I will copy the Sultan margins into your journal myself before shelving them.'
        : 'Already thumb-worn, but clean rag-paper still fetches a fair measure.';
  }
  pushLog(
    state,
    `Archived ${offer.items.length} codex${offer.items.length === 1 ? '' : 'es'} with ${CODEX_ARCHIVIST_NAME} (${offer.note}${loreGained > 0 ? `; ${loreGained} lore noted` : ''}).`,
    'loot'
  );
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `+${offer.totalDrams} DR`, color: '#fde047' });
  state.pendingAudio.push('pickup');
  settleLevelUps(state);
  return state;
}

function makeHoardZoneKey(state: TobGameState): string {
  return `${state.owX},${state.owY},${state.subX ?? 1},${state.subY ?? 1},d${state.depth}`;
}

function placeHoardItem(
  state: TobGameState,
  item: TobItem,
  seedTag: string,
  preferContainer: boolean
): boolean {
  if (preferContainer) {
    const boxes = state.tiles
      .map((t, i) => ({ t, i }))
      .filter(({ t, i }) => t.container && !t.container.opened && state.visible[i] !== 1);
    if (boxes.length > 0) {
      const pick = boxes[feudRoll(state.seed, state.owX, state.owY, state.depth, `hb:${seedTag}`) % boxes.length];
      state.tiles[pick.i] = {
        ...pick.t,
        container: {
          ...pick.t.container!,
          loot: [...pick.t.container!.loot, item],
        },
      };
      return true;
    }
  }
  const busy = new Set(state.enemies.map((e) => idxOf(e.x, e.y)));
  const pool = getReachableFloor(state, state.player, busy).filter(
    (i) => state.tiles[i].kind === 'floor' && !state.tiles[i].container && !state.tiles[i].liquid && state.visible[i] !== 1
  );
  if (pool.length === 0) return false;
  const at = pool[feudRoll(state.seed, state.owX, state.owY, state.depth, `hf:${seedTag}`) % pool.length];
  state.groundItems.push({ ...item, x: at % MAP_W, y: Math.floor(at / MAP_W) });
  return true;
}

function pickCurioFor(state: TobGameState, biome: string, depth: number, tag: string): HoardCurioKey | null {
  const pool = HOARD_CURIO_KEYS.filter((k) => {
    if (getHoardMinDepth(k) > depth) return false;
    const biomes = getHoardBiomes(k);
    return !biomes || biomes.includes(biome);
  });
  if (pool.length === 0) return null;
  return pool[feudRoll(state.seed, state.owX, state.owY, depth, tag) % pool.length];
}

function pickByDepth<K extends HoardItemKey>(
  state: TobGameState,
  keys: readonly K[],
  depth: number,
  tag: string
): K | null {
  const pool = keys.filter((k) => getHoardMinDepth(k) <= depth);
  if (pool.length === 0) return null;
  return pool[feudRoll(state.seed, state.owX, state.owY, depth, tag) % pool.length];
}

/**
 * Deterministic hash-only placement of salvage oddments, collector curios, floating curios,
 * field gadgets, and utility wearables. ZERO sim RNG. Never touches legacy 40×25 maps or Turn-1 Oakhaven.
 */
export function settleHoardItems(state: TobGameState): void {
  if (state.viewMode !== 'local') return;
  if (MAP_W === LEGACY_MAP_W && MAP_H === LEGACY_MAP_H) return;
  const owTile = state.overworld[owIdxOf(state.owX, state.owY)];
  if (!owTile) return;
  // Never touch Turn-1 Oakhaven Cistern surface (preserves invariance baseline byte-identically).
  if (state.depth === 0 && owTile.settlementId === 'oakhaven') return;

  const key = makeHoardZoneKey(state);
  if (state.hoardSettled?.includes(key)) return;
  state.hoardSettled = [...(state.hoardSettled ?? []), key];

  const biome = owTile.originBiome ?? owTile.biome;

  // Non-Oakhaven settlements: stock 1-2 wearables/floating/gadgets on specialists. NEVER Salvage Oddments.
  if (state.depth === 0 && owTile.settlementId) {
    const specialists = state.enemies.filter(
      (e) =>
        e.isMerchant &&
        !e.isFollower &&
        !e.isDormantBody &&
        (e.merchantSpecialty === 'tinker' || e.merchantSpecialty === 'apothecary' || e.merchantSpecialty === 'balanced')
    );
    if (specialists.length === 0) return;
    const gearPool: readonly HoardItemKey[] = [
      ...HOARD_WEARABLE_KEYS,
      ...HOARD_FLOATING_KEYS,
      ...HOARD_GADGET_KEYS,
    ];
    const shopDepth = owTile.settlementId === 'spindle_bazaar' ? 3 : owTile.settlementId === 'salt_well' ? 2 : 1;
    const pick1 = pickByDepth(state, gearPool, shopDepth, `shop1:${key}`);
    if (pick1) {
      const m = specialists[feudRoll(state.seed, state.owX, state.owY, 0, `shopm1:${key}`) % specialists.length];
      const item = buildHoardItem(pick1, `hoard-shop-${key}-0`) as TobItem;
      m.shopStock = [...(m.shopStock ?? []), item];
    }
    if (specialists.length >= 2 && feudRoll(state.seed, state.owX, state.owY, 0, `shop2on:${key}`) % 100 < 60) {
      const pick2 = pickByDepth(state, HOARD_GADGET_KEYS, shopDepth, `shop2:${key}`);
      if (pick2 && pick2 !== pick1) {
        const m = specialists[feudRoll(state.seed, state.owX, state.owY, 0, `shopm2:${key}`) % specialists.length];
        const item = buildHoardItem(pick2, `hoard-shop-${key}-1`) as TobItem;
        m.shopStock = [...(m.shopStock ?? []), item];
      }
    }
    return;
  }

  // Wilderness surface zones: ~40% collector curio or field gadget.
  if (state.depth === 0) {
    if (feudRoll(state.seed, state.owX, state.owY, 0, `wild-curio:${key}`) % 100 < 40) {
      const cKey = pickCurioFor(state, biome, 0, `wild-ck:${key}`);
      if (cKey) {
        placeHoardItem(state, buildHoardItem(cKey, `hoard-${key}-c`) as TobItem, `wc:${key}`, true);
      }
    }
    if (feudRoll(state.seed, state.owX, state.owY, 0, `wild-gad:${key}`) % 100 < 20) {
      const gKey = pickByDepth(state, HOARD_GADGET_KEYS, 1, `wild-gk:${key}`);
      if (gKey) {
        placeHoardItem(state, buildHoardItem(gKey, `hoard-${key}-g`) as TobItem, `wg:${key}`, false);
      }
    }
    return;
  }

  // Underground strata (depth >= 1): 1-2 salvage oddments, ~55% curio, ~35% floating/gadget/wearable.
  const oddCount = feudRoll(state.seed, state.owX, state.owY, state.depth, `odd-n:${key}`) % 100 < 50 ? 2 : 1;
  for (let n = 0; n < oddCount; n++) {
    const oKey = pickByDepth(state, HOARD_ODDMENT_KEYS, state.depth, `odd-${n}:${key}`);
    if (oKey) {
      placeHoardItem(state, buildHoardItem(oKey, `hoard-${key}-o${n}`) as TobItem, `o${n}:${key}`, n === 0);
    }
  }
  if (feudRoll(state.seed, state.owX, state.owY, state.depth, `cur-on:${key}`) % 100 < 55) {
    const cKey = pickCurioFor(state, biome, state.depth, `cur-k:${key}`);
    if (cKey) {
      placeHoardItem(state, buildHoardItem(cKey, `hoard-${key}-c`) as TobItem, `c:${key}`, true);
    }
  }
  if (feudRoll(state.seed, state.owX, state.owY, state.depth, `gear-on:${key}`) % 100 < 35) {
    const gearPool: readonly HoardItemKey[] = [
      ...HOARD_FLOATING_KEYS,
      ...HOARD_GADGET_KEYS,
      ...HOARD_WEARABLE_KEYS,
    ];
    const gKey = pickByDepth(state, gearPool, state.depth, `gear-k:${key}`);
    if (gKey) {
      placeHoardItem(state, buildHoardItem(gKey, `hoard-${key}-g`) as TobItem, `g:${key}`, true);
    }
  }
}
