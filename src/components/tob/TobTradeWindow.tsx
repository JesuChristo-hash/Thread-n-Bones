/**
 * Caverns of Tob: the trade window.
 */
import React from 'react';
import { Droplets } from 'lucide-react';
import { isKnownStolen } from '../../utils/tob/tobCollisions';
import { getItemLore, getItemProvenance } from '../../utils/tob/tobLore';
import { MAX_OPEN_CONTRACTS } from '../../utils/tob/tobQuests';
import {
  type BarterQuote, FACTION_LABELS, FACTION_RITUAL_PROTOCOLS, type FactionId, type TobActor, type TobGameState,
  type TobItem, canBarterWith, getContractOffer, getContractWith, getItemWeight, getMerchantRestockIn,
  getNpcProfile, getOpenContracts, getRitualRecruitCost, getTownAdvice, getTownFence, getTradeBuyPrice,
  getTradeSellPrice, getTradeTerms, isOverburdened, isPlayerOathbreaker, performLeaveTrade,
  performRitualBuySecret, performRitualRecruit, performRitualShareLore, performWaterRitual,
} from '../../utils/tobEngine';
import { ActorPortrait, ItemSprite, renderGearComparison } from './tobScreenShared';

interface TobTradeWindowProps {
  tradeNpc: TobActor;
  game: TobGameState;
  p: TobActor;
  tradeQuote: BarterQuote<TobItem>;
  setGame: React.Dispatch<React.SetStateAction<TobGameState>>;
  applyUpdate: (updater: (prev: TobGameState) => TobGameState) => void;
  tradeStock: TobItem[];
  groupItems: (items: TobItem[]) => { cat: string; items: TobItem[]; }[];
  tradeGroupHead: (cat: string, count: number) => React.JSX.Element;
  stagedBuyIds: string[];
  toggleTradeItem: (side: 'buyIds' | 'sellIds', id: string) => void;
  itemBlurb: (it: TobItem) => string;
  carryWt: number;
  carryCap: number;
  stagedSellIds: string[];
  itemStatLine: (it: TobItem) => string;
  clearTradeOffer: () => void;
  confirmTradeOffer: () => void;
}

export function TobTradeWindow({
  tradeNpc, game, p, tradeQuote, setGame, applyUpdate, tradeStock, groupItems, tradeGroupHead, stagedBuyIds,
  toggleTradeItem, itemBlurb, carryWt, carryCap, stagedSellIds, itemStatLine, clearTradeOffer, confirmTradeOffer,
}: TobTradeWindowProps) {
  const prof = getNpcProfile(tradeNpc);
  const fKey = (tradeNpc.faction === 'player' ? 'merchants' : tradeNpc.faction) as Exclude<FactionId, 'player'>;
  const proto = FACTION_RITUAL_PROTOCOLS[fKey] || FACTION_RITUAL_PROTOCOLS.merchants;
  const fRep = game.factionRep[tradeNpc.faction] ?? 0;
  const terms = getTradeTerms(game, tradeNpc);
  const canBarter = canBarterWith(game, tradeNpc);
  // Quirk batch 5: a merchant knows its own faction's stolen goods, and names who might buy them.
  const knownStolen = (it: TobItem) => isKnownStolen(it, tradeNpc.faction);
  const refusedCount = p.inventory.filter((it) => !it.questId && knownStolen(it)).length;
  const fenceName = refusedCount > 0 ? getTownFence(game)?.name ?? null : null;
  const workOpen = getContractWith(game, tradeNpc);
  const workOffer = getContractOffer(game, tradeNpc);
  const advice = getTownAdvice(game, tradeNpc);
  const handsFull = getOpenContracts(game).length >= MAX_OPEN_CONTRACTS;
  const oathbroken = isPlayerOathbreaker(game);
  const recruitCost = getRitualRecruitCost(p, tradeNpc);
  const traderDrams = tradeNpc.waterDrams ?? 0;
  const restockIn = getMerchantRestockIn(game, tradeNpc);
  const wornIds = new Set(
    tradeNpc.isMerchant ? [] : tradeNpc.bodyParts.filter((bp) => bp.equipped).map((bp) => bp.equipped!.id)
  );
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  const signedPct = (n: number) => `${n >= 0 ? '+' : ''}${Math.round(n * 1000) / 10}%`;
  const spreadTitle =
    `Ego modifier ${terms.egoMod >= 0 ? '+' : ''}${terms.egoMod} · ` +
    `Reputation ${terms.rep} (${signedPct(terms.repNudge)}) · ` +
    `Water-Sib ${terms.sibNudge > 0 ? signedPct(terms.sibNudge) : 'not bonded'}` +
    (terms.oathbreakerPenalty > 0 ? ` · Oathbreaker ${signedPct(-terms.oathbreakerPenalty)}` : '') +
    (terms.mindNudge > 0 ? ` · Their real floor, heard ${signedPct(terms.mindNudge)}` : '');
  const sellLabel = (it: TobItem) => (it.unidentified ? it.unidentifiedName || 'Strange Artifact' : it.name);
  const tradeGoodBadge = (
    <span className="px-1 border border-[#fde047]/60 bg-[#262009] text-[9px] font-bold uppercase text-[#fef08a] shrink-0">
      Trade Good (100%)
    </span>
  );
  const { net, status } = tradeQuote;
  const balanceText =
    status === 'empty'
      ? 'Nothing staged'
      : net > 0
        ? `You pay ${net} dr`
        : net < 0
          ? `${tradeNpc.isMerchant ? 'Merchant' : 'Trader'} owes ${-net} dr`
          : 'Even trade';
  const shortText =
    status === 'player_short'
      ? `You are ${net - p.waterDrams} dr short`
      : status === 'merchant_short'
        ? `They hold only ${traderDrams} dr — take goods instead`
        : null;

  return (
    <div
      className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3"
      onClick={() => setGame(performLeaveTrade)}
    >
      <div
        className="relative w-full max-w-[1000px] h-full max-h-[620px] bg-[#08151a] border border-[#38bdf8]/75 flex flex-col font-mono"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#1f444f] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="bg-[#040b0e] border border-[#1f444f] px-1 py-0.5 shrink-0">
              <ActorPortrait actor={tradeNpc} size={22} />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#38bdf8] truncate">
              {tradeNpc.name} — Water Exchange
            </span>
            <span className="text-[10px] text-[#7fa4ad] shrink-0">
              You: <strong className="text-[#38bdf8]">{p.waterDrams} dr</strong>
              {' · '}Them: <strong className="text-[#38bdf8]">{traderDrams} dr</strong>
            </span>
            <span className="text-[10px] text-[#7fa4ad] shrink-0 cursor-help" title={spreadTitle}>
              Buy <strong className="text-[#fde047]">{pct(terms.buyMult)}</strong>
              {' · '}Sell <strong className="text-[#4ade80]">{pct(terms.sellMult)}</strong>
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={Boolean(tradeNpc.waterRitualDone) || oathbroken || p.waterDrams < 1}
              title={oathbroken && !tradeNpc.waterRitualDone ? 'No one in Tob shares water with an Oathbreaker.' : undefined}
              onClick={() => applyUpdate((prev) => performWaterRitual(prev, tradeNpc.id))}
              className={`px-2 py-0.5 border text-[10px] font-bold uppercase flex items-center gap-1 ${
                          tradeNpc.waterRitualDone
                            ? 'bg-[#0b1c22] border-[#264b54] text-[#5e828a] cursor-default'
                            : 'bg-[#0c2d3f] hover:bg-[#124560] border-[#38bdf8] text-[#e0f2fe] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'
                        }`}
            >
              <Droplets className="w-3 h-3" />
              {tradeNpc.waterRitualDone ? 'Ritual Shared' : oathbroken ? 'Ritual Refused' : 'Water Ritual (1 dr)'}
            </button>
            <button
              type="button"
              onClick={() => setGame(performLeaveTrade)}
              className="px-2 py-0.5 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer"
            >
              [ESC]
            </button>
          </div>
        </div>

        {/* NPC Quote, Service & Ritual Exchange Strip */}
        <div className="px-3 py-2 bg-[#061115] border-b border-[#183640] flex flex-col gap-1.5 shrink-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11px] italic text-[#9ec2cb]">&ldquo;{prof.quote}&rdquo;</span>
          </div>
          {tradeNpc.isLegendary && (
            <div className="text-[10px] text-[#f0abfc]">
              Legendary &middot; Loved by{' '}
              <strong>
                {(tradeNpc.lovedBy ?? []).map((f) => FACTION_LABELS[f as Exclude<FactionId, 'player'>] || f).join(', ')}
              </strong>{' '}
              &middot; Hated by{' '}
              <strong className="text-[#fca5a5]">
                {(tradeNpc.hatedBy ?? []).map((f) => FACTION_LABELS[f as Exclude<FactionId, 'player'>] || f).join(', ')}
              </strong>
            </div>
          )}
          <div className="pt-1 border-t border-[#14303a] flex items-center justify-between gap-2 flex-wrap">
            <div className="text-[10px] uppercase tracking-wider text-[#7fa4ad]">
              <span className="font-bold text-[#38bdf8]">{FACTION_LABELS[fKey] || fKey}</span>
              {' · '}Rep <strong className={fRep >= 50 ? 'text-[#4ade80]' : fRep >= 0 ? 'text-[#38bdf8]' : 'text-[#f87171]'}>{fRep >= 0 ? `+${fRep}` : fRep}</strong>
              {' · '}Medium: <strong className="text-[#5eead4]">{proto.liquidLabel}</strong>
            </div>
            {tradeNpc.waterRitualDone ? (
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  disabled={Boolean(tradeNpc.ritualLoreTraded) || game.discoveredLoreIds.length === 0}
                  onClick={() => applyUpdate((prev) => performRitualShareLore(prev, tradeNpc.id))}
                  className="px-2 py-0.5 border border-[#38bdf8]/70 bg-[#0b232e] hover:bg-[#13384a] disabled:opacity-40 text-[10px] font-bold uppercase text-[#bae6fd] cursor-pointer disabled:cursor-not-allowed"
                >
                  {tradeNpc.ritualLoreTraded ? 'Lore Shared' : 'Share Lore (+75 Rep)'}
                </button>
                <button
                  type="button"
                  disabled={fRep < 50}
                  onClick={() => applyUpdate((prev) => performRitualBuySecret(prev, tradeNpc.id))}
                  className="px-2 py-0.5 border border-[#a855f7]/70 bg-[#1a102b] hover:bg-[#2a1a45] disabled:opacity-40 text-[10px] font-bold uppercase text-[#e9d5ff] cursor-pointer disabled:cursor-not-allowed"
                >
                  Sultan Secret (-50 Rep)
                </button>
                {!tradeNpc.isMerchant && !tradeNpc.isFollower && !tradeNpc.isBoss && (
                  <button
                    type="button"
                    disabled={fRep < recruitCost}
                    onClick={() => applyUpdate((prev) => performRitualRecruit(prev, tradeNpc.id))}
                    className="px-2 py-0.5 border border-[#4ade80]/70 bg-[#0e291d] hover:bg-[#16422e] disabled:opacity-40 text-[10px] font-bold uppercase text-[#bbf7d0] cursor-pointer disabled:cursor-not-allowed"
                  >
                    Recruit (-{recruitCost} Rep)
                  </button>
                )}
              </div>
            ) : (
              <span className="text-[10px] text-[#6e929c] italic">
                Share the Water Ritual to unlock lore bartering, skill instruction &amp; recruitment.
              </span>
            )}
          </div>
        </div>

        {/* Split Trade Panes */}
        <div className="grid grid-cols-2 divide-x divide-[#1f444f] flex-1 min-h-0">
          {/* Merchant Wares */}
          <div className="flex flex-col min-h-0">
            <div className="px-3 py-1.5 bg-[#061115] border-b border-[#183640] flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-[#38bdf8] shrink-0">
              <span>
                {tradeNpc.isMerchant ? 'Merchant Wares' : 'Carried Gear'} ({tradeStock.length})
              </span>
              <span className="text-[#6e929c] normal-case tracking-normal font-normal">
                {tradeNpc.isMerchant ? `Restock in ${restockIn} turns · ` : ''}Click to stage
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
              {tradeStock.length === 0 ? (
                <div className="text-xs text-[#5d828a] italic p-1">
                  {tradeNpc.isMerchant ? 'Sold out.' : `${tradeNpc.name} carries nothing to trade.`}
                </div>
              ) : (
                groupItems(tradeStock).map((g) => (
                <React.Fragment key={g.cat}>
                {tradeGroupHead(g.cat, g.items.length)}
                {g.items.map((item) => {
                  const staged = stagedBuyIds.includes(item.id);
                  const prov = getItemProvenance(item, game.sultans);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={staged}
                      disabled={!canBarter}
                      onClick={() => toggleTradeItem('buyIds', item.id)}
                      className={`w-full text-left px-2.5 py-2 border cursor-pointer transition-colors ${
                                  staged
                                    ? 'bg-[#0c2d3f] border-[#38bdf8]'
                                    : 'bg-[#0a181e] hover:bg-[#132c36] border-[#1f444f] hover:border-[#38bdf8]'
                                }`}
                    >
                      <div className="flex justify-between gap-2 text-xs">
                        <span className="flex items-center gap-1.5 min-w-0">
                          <ItemSprite item={item} size={15} />
                          <span style={{ color: item.color }} className="font-bold truncate">
                            {item.name}
                          </span>
                          {item.isTradeGood && tradeGoodBadge}
                          {wornIds.has(item.id) && (
                            <span className="px-1 border border-[#2f6370] text-[9px] font-bold uppercase text-[#9ab7be] shrink-0">
                              Worn
                            </span>
                          )}
                        </span>
                        <span className="font-bold shrink-0 text-[#38bdf8]">
                          {staged ? '✓ ' : ''}{getTradeBuyPrice(item, terms)} dr
                        </span>
                      </div>
                      <div className="text-[11px] text-[#a3c6cf] mt-0.5 leading-snug">{itemBlurb(item)}</div>
                      <div className="text-[10px] text-[#7fa4ad] mt-0.5 space-y-0.5">
                        <div className="uppercase tracking-wide text-[#94a3b8]">
                          {prov.material} · {prov.era} — {prov.makersMark}
                        </div>
                        {(item.bookExcerpt || getItemLore(item.name) !== item.description) && (
                          <div className="italic text-[#7ca6b2] leading-snug">
                            {item.bookExcerpt || getItemLore(item.name)}
                          </div>
                        )}
                      </div>
                      {renderGearComparison(item, p)}
                    </button>
                  );
                })}
                </React.Fragment>
                ))
              )}
            </div>
          </div>

          {/* Player Satchel */}
          <div className="flex flex-col min-h-0">
            <div className="px-3 py-1.5 bg-[#061115] border-b border-[#183640] flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-[#4ade80] shrink-0">
              <span>Your Satchel ({p.inventory.length})</span>
              <span className="text-[#6e929c] normal-case tracking-normal font-normal">
                <span className={isOverburdened(p) ? 'text-[#f87171]' : undefined}>{carryWt}/{carryCap}#</span> · Click to stage
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
              {refusedCount > 0 && (
                <div className="text-[10px] text-[#fca5a5] px-1">
                  {tradeNpc.name} knows {refusedCount === 1 ? 'one thing' : `${refusedCount} things`} here for their own stores and will not buy {refusedCount === 1 ? 'it' : 'them'} back.
                  {fenceName === tradeNpc.name ? ' Not over the stall, anyway: ask them quietly.' : fenceName ? ` ${fenceName} buys what the stalls will not.` : ''}
                </div>
              )}
              {p.inventory.length === 0 ? (
                <div className="text-xs text-[#5d828a] italic p-1">Nothing to sell.</div>
              ) : (
                groupItems(p.inventory.filter((item) => !item.questId && !item.recipeLeaf)).map((g) => (
                <React.Fragment key={g.cat}>
                {tradeGroupHead(g.cat, g.items.length)}
                {g.items.map((item) => {
                  const staged = stagedSellIds.includes(item.id);
                  const refused = knownStolen(item);
                  const locked = Boolean(item.locked);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={staged}
                      disabled={!canBarter || refused || locked}
                      onClick={() => toggleTradeItem('sellIds', item.id)}
                      className={`w-full text-left px-2.5 py-2 border cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                                  staged
                                    ? 'bg-[#0e291d] border-[#4ade80]'
                                    : 'bg-[#0a181e] hover:bg-[#132b26] border-[#1d3d45] hover:border-[#4ade80]'
                                }`}
                    >
                      <div className="flex justify-between gap-2 text-xs">
                        <span className="flex items-center gap-1.5 min-w-0">
                          <ItemSprite item={item} size={15} />
                          {item.important && <span className="text-[#fde047] text-[10px] shrink-0">★</span>}
                          <span style={{ color: item.color }} className="font-bold truncate">
                            {sellLabel(item)}
                          </span>
                          {item.isTradeGood && tradeGoodBadge}
                          {item.note && <span className="italic text-[10px] text-[#99f6e4]/90 truncate max-w-[110px]">{item.note}</span>}
                        </span>
                        <span className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] text-[#67e8f9]">{itemStatLine(item)}</span>
                          <span className="text-[10px] text-[#7fa4ad]">{getItemWeight(item)}#</span>
                          {locked ? (
                            <span className="text-[#fdba74] font-bold">locked</span>
                          ) : refused ? (
                            <span className="text-[#fca5a5] font-bold">stolen</span>
                          ) : (
                            <span className="text-[#4ade80] font-bold">
                              {staged ? '✓ ' : ''}+{getTradeSellPrice(item, terms)} dr
                            </span>
                          )}
                        </span>
                      </div>
                    </button>
                  );
                })}
                </React.Fragment>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Barter Ledger */}
        <div className="px-3 py-2 border-t border-[#1f444f] bg-[#0a1b21] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0 flex-1 text-[10px] text-[#7fa4ad] space-y-0.5">
            <div className="truncate">
              You receive <strong className="text-[#38bdf8]">({tradeQuote.buyTotal} dr)</strong>:{' '}
              {tradeQuote.buys.map((it) => it.name).join(', ') || '—'}
            </div>
            <div className="truncate">
              You give <strong className="text-[#4ade80]">({tradeQuote.sellTotal} dr)</strong>:{' '}
              {tradeQuote.sells.map(sellLabel).join(', ') || '—'}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div
              className={`text-xs font-bold ${
                          shortText
                            ? 'text-[#f87171]'
                            : status === 'empty'
                              ? 'text-[#5d828a]'
                              : net > 0
                                ? 'text-[#38bdf8]'
                                : net < 0
                                  ? 'text-[#4ade80]'
                                  : 'text-[#fde047]'
                        }`}
            >
              {balanceText}
            </div>
            {shortText && <div className="text-[10px] text-[#fca5a5]">{shortText}</div>}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={status === 'empty'}
              onClick={clearTradeOffer}
              className="px-2 py-1 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] text-[10px] font-bold uppercase text-[#9ab7be] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Clear Offer
            </button>
            <button
              type="button"
              disabled={status !== 'ok'}
              onClick={confirmTradeOffer}
              className="px-2 py-1 bg-[#0c2d3f] hover:bg-[#124560] border border-[#38bdf8] text-[10px] font-bold uppercase text-[#e0f2fe] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Confirm Trade
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] flex items-center justify-between shrink-0">
          <span>Ego, faction standing and the Water Ritual all improve your rates.</span>
          <span>[ENTER] Confirm · [X] Clear · [ESC] Close</span>
        </div>
      </div>
    </div>
  );
}
