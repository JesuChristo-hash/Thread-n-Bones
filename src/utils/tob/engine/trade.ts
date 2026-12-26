/**
 * Caverns of Tob engine: the water ritual and barter.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { KIN_TRADE_REP, isKnownStolen } from '../tobCollisions';
import { OATHBREAKER_TRADE_PENALTY } from '../tobCrime';
import {
  FACTION_LABELS,
  FACTION_RITUAL_PROTOCOLS,
  type FactionId,
  getFactionDisplayName,
  isKinOfHost,
} from '../tobFactions';
import { buildEffectiveFactionRep } from '../tobHistory';
import { getLockedItemRefusal, stripItemQoLFlags } from '../tobItemMeta';
import { MIND_TRADE_NUDGE } from '../tobReactions';
import { type BarterQuote, type TradeTerms, computeBarterQuote, computeTradeTerms, getTradeStock } from '../tobTrade';
import { TONGUE_EGO } from '../tobSkills';
import type { TobActor, TobGameState, TobItem } from './model';
import { attrMod, cloneForMutation, isHostileToPlayer, nextRand, pushLog } from './core';
import { AMMO_LABELS, hasSkill } from './defs';
import { getActorEffectiveEgo, resolveMentalContest } from './stats';
import { getBodyStandingWith, pilgrimReadsMinds, unlockFourthName } from './sultans';
import { checkQuestProgress } from './quests';
import { getPilotBody } from './domination';
import { drawCarriedLiquid, getCarriedLiquidDrams } from './liquids';

// ============================================================================
// Water Ritual & Trading
// ============================================================================
export function performWaterRitual(prev: TobGameState, npcId: string): TobGameState {
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev || npcPrev.waterRitualDone) return prev;
  if (npcPrev.bondBroken) {
    const s = cloneForMutation(prev);
    pushLog(s, `${npcPrev.name} turns the cup over and lets it run into the sand. They will never pour for you again.`, 'damage');
    return s;
  }
  if (isHostileToPlayer(prev, npcPrev)) {
    const s = cloneForMutation(prev);
    pushLog(s, `${npcPrev.name} spits on the ground. There will be no water shared between you.`, 'damage');
    return s;
  }
  if (getPilotBody(prev).oathbreaker) {
    const s = cloneForMutation(prev);
    pushLog(
      s,
      `${npcPrev.name} covers the cup with a palm: "Your last water-sib is still drying in the sand, Oathbreaker. No one in Tob will drink with you."`,
      'damage'
    );
    return s;
  }

  const factionKey = (npcPrev.faction === 'player' ? 'merchants' : npcPrev.faction) as Exclude<FactionId, 'player'>;
  const proto = FACTION_RITUAL_PROTOCOLS[factionKey] || FACTION_RITUAL_PROTOCOLS.merchants;

  if (proto.liquid === 'water') {
    if (prev.player.waterDrams < 1) {
      const s = cloneForMutation(prev);
      pushLog(s, 'You need at least 1 dram of fresh water to share the Water Ritual.', 'water');
      return s;
    }
  } else {
    const flaskAmt = getCarriedLiquidDrams(prev.player, proto.liquid);
    if (flaskAmt < 1) {
      const s = cloneForMutation(prev);
      pushLog(
        s,
        `The ${FACTION_LABELS[factionKey]} observe the ritual in ${proto.liquid} — you need 1 dram of ${proto.liquid} in a vessel.`,
        'water'
      );
      return s;
    }
  }

  const state = cloneForMutation(prev);
  const npc = state.enemies.find((e) => e.id === npcId)!;
  if (proto.liquid === 'water') {
    state.player.waterDrams -= 1;
  } else {
    drawCarriedLiquid(state, proto.liquid, 1);
  }

  npc.waterRitualDone = true;
  npc.waterBonded = true;
  const socialCheck = resolveMentalContest(state.player, npc, () => nextRand(state));
  const persuasionBonus = socialCheck.success ? Math.min(40, 10 + Math.max(0, socialCheck.margin) * 5) : 0;
  const repGain = (state.player.oathbreaker ? 50 : 100) + persuasionBonus;
  state.factionRep[npc.faction] = (state.factionRep[npc.faction] ?? 0) + repGain;
  if (persuasionBonus > 0) {
    pushLog(state, `Your poise impresses ${npc.name} (+${persuasionBonus} persuasion rep).`, 'water');
  }
  state.player.maxHp += 2;
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + 4);
  state.waterBondCount = (state.waterBondCount ?? 0) + 1;
  if (state.waterBondCount >= 2) {
    unlockFourthName(state, `Across shared water-bonds, ${npc.name} pieces together the Fourth Sultan’s override name for you!`, 'water');
  }

  const ripples: string[] = [];
  if (npc.isLegendary) {
    for (const lf of npc.lovedBy ?? []) {
      state.factionRep[lf] = (state.factionRep[lf] ?? 0) + 75;
      ripples.push(`+75 ${FACTION_LABELS[lf as Exclude<FactionId, 'player'>] || lf}`);
    }
    for (const hf of npc.hatedBy ?? []) {
      state.factionRep[hf] = (state.factionRep[hf] ?? 0) - 75;
      ripples.push(`-75 ${FACTION_LABELS[hf as Exclude<FactionId, 'player'>] || hf}`);
    }
  }

  pushLog(
    state,
    `"${proto.greeting}" You bond with ${npc.name} (+${repGain} ${getFactionDisplayName(npc.faction, state.sultans)} rep, +2 Max HP${ripples.length ? `; ${ripples.join(', ')}` : ''}).`,
    'water'
  );
  state.recentPopups.push({ x: npc.x, y: npc.y, text: 'WATER-SIB', color: '#38bdf8' });
  state.pendingAudio.push('drink');
  return state;
}

/** Price terms between the player and this NPC: Ego, effective faction standing, Water-Sib bond. */
export function getTradeTerms(state: TobGameState, npc: TobActor): TradeTerms {
  const effRep = buildEffectiveFactionRep(state.factionRep, state.player, state.sultans);
  const faction: FactionId = npc.faction === 'player' ? 'merchants' : npc.faction;
  // Quirk batch 5: speaking through a host, its own kind deal with one of their own, not with the pilgrim.
  const kin = Boolean(state.domination) && isKinOfHost(state.player, npc);
  // Quirk batch 7: what they make of the body in front of them, and a telepath hearing their real floor.
  const seen = (effRep[faction] ?? 0) + getBodyStandingWith(state, faction);
  return computeTradeTerms(
    attrMod(getActorEffectiveEgo(state.player)) + (hasSkill(state.player, 'ps_tongue') ? TONGUE_EGO : 0),
    kin ? Math.max(seen, KIN_TRADE_REP) : seen,
    Boolean(npc.waterRitualDone),
    !kin && getPilotBody(state).oathbreaker ? OATHBREAKER_TRADE_PENALTY : 0,
    pilgrimReadsMinds(state) ? MIND_TRADE_NUDGE : 0
  );
}

/**
 * Non-hostile dedicated merchants always barter; any other non-hostile NPC does while carrying
 * something. Provoked or faction-hostile traders refuse outright (Phase 12.3).
 */
export function canBarterWith(state: TobGameState, npc: TobActor): boolean {
  if (npc.hp <= 0 || npc.isFollower || npc.isDormantBody) return false;
  if (npc.provoked || isHostileToPlayer(state, npc)) return false;
  if (npc.isMerchant) return true;
  return !isHostileToPlayer(state, npc) && getTradeStock<TobItem>(npc).length > 0;
}

export function quoteBarterTrade(
  state: TobGameState,
  npc: TobActor,
  buyIds: string[],
  sellIds: string[]
): BarterQuote<TobItem> {
  return computeBarterQuote<TobItem>({
    stock: getTradeStock<TobItem>(npc),
    satchel: state.player.inventory.filter((it) => !it.questId && !it.recipeLeaf && !it.locked && !isKnownStolen(it, npc.faction)),
    buyIds,
    sellIds,
    terms: getTradeTerms(state, npc),
    playerDrams: state.player.waterDrams,
    traderDrams: npc.waterDrams ?? 0,
  });
}

/**
 * Swaps every staged item and the net water balance in one step, or changes nothing but the log.
 */
export function performBarterTrade(
  prev: TobGameState,
  npcId: string,
  buyIds: string[],
  sellIds: string[]
): TobGameState {
  if (prev.gameOver) return prev;
  const npcPrev = prev.enemies.find((e) => e.id === npcId);
  if (!npcPrev || !canBarterWith(prev, npcPrev)) return prev;
  const lockedSell = prev.player.inventory.find((it) => sellIds.includes(it.id) && it.locked);
  if (lockedSell) {
    const state = cloneForMutation(prev);
    pushLog(state, getLockedItemRefusal(lockedSell, 'sell'), 'info');
    return state;
  }
  const quote = quoteBarterTrade(prev, npcPrev, buyIds, sellIds);
  if (quote.status === 'empty' || quote.status === 'stale') return prev;

  const state = cloneForMutation(prev);
  if (quote.status === 'player_short') {
    pushLog(state, `Not enough fresh water (${quote.net} drams required).`, 'water');
    return state;
  }
  if (quote.status === 'merchant_short') {
    pushLog(
      state,
      `${npcPrev.name} has only ${npcPrev.waterDrams ?? 0} drams and cannot cover ${-quote.net}. Take goods in exchange.`,
      'water'
    );
    return state;
  }

  const npc = state.enemies.find((e) => e.id === npcId)!;
  const bought = new Set(quote.buys.map((it) => it.id));
  const sold = new Set(quote.sells.map((it) => it.id));

  npc.shopStock = npc.shopStock?.filter((it) => !bought.has(it.id));
  npc.inventory = (npc.inventory ?? []).filter((it) => !bought.has(it.id));
  for (const bp of npc.bodyParts) {
    if (bp.equipped && bought.has(bp.equipped.id)) bp.equipped = null;
  }
  state.player.inventory = state.player.inventory.filter((it) => !sold.has(it.id));

  const received = quote.sells.map((it) => stripItemQoLFlags({ ...it, x: undefined, y: undefined }));
  if (npc.isMerchant) npc.shopStock = [...(npc.shopStock ?? []), ...received];
  else npc.inventory = [...npc.inventory, ...received];

  for (const it of quote.buys) {
    if (it.kind === 'ammo' && it.ammoKind && it.ammoCount) {
      const pool = { ...(state.player.ammoPool ?? { arrow: state.player.ammo, slug: 0, cell: 0 }) };
      pool[it.ammoKind] = (pool[it.ammoKind] ?? 0) + it.ammoCount;
      state.player.ammoPool = pool;
      state.player.ammo = pool.arrow + pool.slug + pool.cell;
    } else {
      // Poured Cloning Draught twins share item ids with their source.
      const id = state.player.inventory.some((own) => own.id === it.id) ? `item-${state.nextId++}` : it.id;
      state.player.inventory.push({ ...it, id, x: undefined, y: undefined });
    }
  }

  state.player.waterDrams -= quote.net;
  npc.waterDrams = (npc.waterDrams ?? 0) + quote.net;

  const soldNames = quote.sells.map((it) => (it.unidentified ? it.unidentifiedName || 'Strange Artifact' : it.name));
  const boughtNames = quote.buys.map((it) =>
    it.kind === 'ammo' && it.ammoKind && it.ammoCount ? `${it.ammoCount} ${AMMO_LABELS[it.ammoKind]}` : it.name
  );
  const deal =
    boughtNames.length > 0 && soldNames.length > 0
      ? `You barter ${soldNames.join(', ')} for ${boughtNames.join(', ')}`
      : boughtNames.length > 0
        ? `Purchased ${boughtNames.join(', ')}`
        : `Sold ${soldNames.join(', ')}`;
  const balance =
    quote.net > 0
      ? `paying ${quote.net} drams of fresh water`
      : quote.net < 0
        ? `receiving ${-quote.net} drams of fresh water`
        : 'an even trade';
  pushLog(state, `${deal}, ${balance}.`, 'water');
  state.pendingAudio.push('drink');
  // A contract's lost thing bought off a stall counts at once, not a turn later.
  if (quote.buys.some((it) => it.questId)) checkQuestProgress(state);
  return state;
}
