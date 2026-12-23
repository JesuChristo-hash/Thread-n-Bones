/**
 * Phase 11.2: Merchant economy math (pure, no engine imports).
 *
 * Every displayed and charged price flows through `computeTradeTerms` + `getTradeBuyPrice` /
 * `getTradeSellPrice`, and every ledger through `computeBarterQuote`, so the Trade modal can
 * never advertise a deal the engine will not honour.
 */

/**
 * The best sell rate must stay below the best buy rate across ALL merchants, otherwise goods can
 * be bought and resold for free water.
 */
export const TRADE_BUY_MULT_MIN = 0.75;
export const TRADE_BUY_MULT_MAX = 1.35;
export const TRADE_SELL_MULT_MIN = 0.35;
export const TRADE_SELL_MULT_MAX = 0.72;

/** Reputation nudge: 1% per 50 rep, capped at 8% either way. */
export const TRADE_REP_PER_POINT = 1 / 5000;
export const TRADE_REP_NUDGE_CAP = 0.08;
/** Flat nudge once the Water Ritual has been shared with this trader. */
export const TRADE_WATER_SIB_NUDGE = 0.04;

/** Turns between caravan restocks. */
export const MERCHANT_RESTOCK_TURNS = 400;

export interface TradeItemLike {
  id: string;
  valueDrams: number;
  isTradeGood?: boolean;
}

export interface TradeTerms {
  egoMod: number;
  rep: number;
  repNudge: number;
  sibNudge: number;
  /** Phase 12.3: spread charged against an Oathbreaker (0 otherwise). */
  oathbreakerPenalty: number;
  /** Quirk batch 7: a telepath hears the merchant's real floor (0 otherwise). Inside the usual clamps. */
  mindNudge: number;
  buyMult: number;
  sellMult: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Phase 12.3: Oathbreakers pay a flat spread on both sides and lose the Water-Sib nudge (the bond is
 * void). Their clamps widen past the normal band, so the buy > sell invariant still holds:
 * OATHBREAKER_BUY_MULT_MIN (1.05) > OATHBREAKER_SELL_MULT_MAX (0.42).
 */
export const OATHBREAKER_BUY_MULT_MIN = 1.05;
export const OATHBREAKER_BUY_MULT_MAX = 1.75;
export const OATHBREAKER_SELL_MULT_MIN = 0.2;
export const OATHBREAKER_SELL_MULT_MAX = 0.42;

export function computeTradeTerms(
  egoMod: number,
  rep: number,
  isWaterSib: boolean,
  oathbreakerPenalty = 0,
  mindNudge = 0
): TradeTerms {
  const repNudge = clamp(rep * TRADE_REP_PER_POINT, -TRADE_REP_NUDGE_CAP, TRADE_REP_NUDGE_CAP);
  const isOathbreaker = oathbreakerPenalty > 0;
  const sibNudge = isWaterSib && !isOathbreaker ? TRADE_WATER_SIB_NUDGE : 0;
  const standing = repNudge + sibNudge + mindNudge - oathbreakerPenalty;
  const buyLo = isOathbreaker ? OATHBREAKER_BUY_MULT_MIN : TRADE_BUY_MULT_MIN;
  const buyHi = isOathbreaker ? OATHBREAKER_BUY_MULT_MAX : TRADE_BUY_MULT_MAX;
  const sellLo = isOathbreaker ? OATHBREAKER_SELL_MULT_MIN : TRADE_SELL_MULT_MIN;
  const sellHi = isOathbreaker ? OATHBREAKER_SELL_MULT_MAX : TRADE_SELL_MULT_MAX;
  return {
    egoMod,
    rep,
    repNudge,
    sibNudge,
    oathbreakerPenalty,
    mindNudge,
    buyMult: clamp(1 - egoMod * 0.06 - standing, buyLo, buyHi),
    sellMult: clamp(0.55 + egoMod * 0.05 + standing, sellLo, sellHi),
  };
}

/** Drams the player pays for an item. Trade goods always change hands at face value. */
export function getTradeBuyPrice(item: TradeItemLike, terms: TradeTerms): number {
  if (item.isTradeGood) return Math.max(1, item.valueDrams);
  return Math.max(1, Math.round(item.valueDrams * terms.buyMult));
}

/** Drams the player is credited for an item. Trade goods always change hands at face value. */
export function getTradeSellPrice(item: TradeItemLike, terms: TradeTerms): number {
  if (item.isTradeGood) return Math.max(1, item.valueDrams);
  return Math.max(1, Math.round(item.valueDrams * terms.sellMult));
}

export type BarterStatus = 'ok' | 'empty' | 'stale' | 'player_short' | 'merchant_short';

export interface BarterQuote<TItem extends TradeItemLike> {
  buys: TItem[];
  sells: TItem[];
  buyTotal: number;
  sellTotal: number;
  /** Positive: player pays. Negative: trader pays. Zero: even trade. */
  net: number;
  status: BarterStatus;
}

export function computeBarterQuote<TItem extends TradeItemLike>(args: {
  stock: TItem[];
  satchel: TItem[];
  buyIds: string[];
  sellIds: string[];
  terms: TradeTerms;
  playerDrams: number;
  traderDrams: number;
}): BarterQuote<TItem> {
  const buyIds = new Set(args.buyIds);
  const sellIds = new Set(args.sellIds);
  const buys = args.stock.filter((it) => buyIds.has(it.id));
  const sells = args.satchel.filter((it) => sellIds.has(it.id));
  const buyTotal = buys.reduce((sum, it) => sum + getTradeBuyPrice(it, args.terms), 0);
  const sellTotal = sells.reduce((sum, it) => sum + getTradeSellPrice(it, args.terms), 0);
  const net = buyTotal - sellTotal;

  let status: BarterStatus = 'ok';
  if (buys.length !== buyIds.size || sells.length !== sellIds.size) status = 'stale';
  else if (buys.length === 0 && sells.length === 0) status = 'empty';
  else if (net > 0 && args.playerDrams < net) status = 'player_short';
  else if (net < 0 && args.traderDrams < -net) status = 'merchant_short';

  return { buys, sells, buyTotal, sellTotal, net, status };
}

export interface TradeCarrierLike<TItem> {
  isMerchant?: boolean;
  shopStock?: TItem[];
  inventory?: TItem[];
  bodyParts?: Array<{ severed: boolean; equipped: TItem | null }>;
}

/** Dedicated merchants sell stock; everyone else sells what they carry and wear. */
export function getTradeStock<TItem>(npc: TradeCarrierLike<TItem>): TItem[] {
  const carried = [...(npc.shopStock ?? []), ...(npc.inventory ?? [])];
  if (npc.isMerchant) return carried;
  const worn = (npc.bodyParts ?? [])
    .filter((bp) => !bp.severed && bp.equipped)
    .map((bp) => bp.equipped as TItem);
  return [...carried, ...worn];
}
