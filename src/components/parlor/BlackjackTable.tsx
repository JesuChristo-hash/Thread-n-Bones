import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, InfoPlate, LedgerPanel, OccultPokerCardView, PotPanel, SeatPlate, StackPlate, TableLayout } from '../CardTableUI';
import type { SeatTag } from '../CardTableUI';
import { sound, useKeys, useSession } from './useParlor';
import { isPresent } from '../../utils/parlor/parlorTable';
import type { ParlorSession } from '../../utils/parlor/parlorSession';
import { rankName } from '../../utils/parlor/parlorProgress';
import {
  START_CHIPS, awaitingBets, botTitle, canDoubleHand, canSplitHand, canSurrenderHand, cardValue, fmtNet, handTotal, holeHidden, leastBet,
} from '../../utils/parlor/blackjackEngine';
import type { BjAction, BjHand, BjSeat, BjTable } from '../../utils/parlor/blackjackEngine';

export type BjSession = ParlorSession<BjTable, BjAction>;

const stakeOf = (s?: BjSeat) => (s ? s.hands.reduce((n, h) => n + h.wager, 0) : 0);

function totalText(h: BjHand): string {
  const { total, soft } = handTotal(h.cards);
  if (total > 21) return `Bust ${total}`;
  if (!h.split && h.cards.length === 2 && total === 21) return 'Blackjack';
  return `${soft && total < 21 ? 'Soft ' : ''}${total}`;
}

/** Hard 17 or soft 19: there is nothing left to think about. */
const isStanding = (h: BjHand): boolean => {
  const { total, soft } = handTotal(h.cards);
  return total >= (soft ? 19 : 17);
};

const RESULT_TONE = (h: BjHand) =>
  (h.net ?? 0) > 0 ? 'border-emerald-600 text-emerald-300' : (h.net ?? 0) < 0 ? 'border-red-700 text-red-300' : 'border-[#6e5238] text-[#d6c5ad]';

export function BlackjackTable({ session, onLobby }: { session: BjSession; onLobby: () => void }) {
  useSession(session);
  const t = session.table as BjTable;
  const mySeat = session.mySeat;
  const me = t.seats[mySeat];
  const act = (a: BjAction) => session.act(a);
  const busy = session.pending || session.status === 'offline';
  const settled = t.phase === 'RESULT' || t.phase === 'OVER';

  // The wager starts where the last one was, within what the table and the purse allow.
  const [bet, setBetRaw] = useState(10);
  const [pop, setPop] = useState<{ id: number; text: string; up: boolean } | null>(null);
  const [autoStand, setAutoStand] = useState(false);
  const least = me ? leastBet(t, me) : 1;
  const wager = me ? Math.max(least, Math.min(me.chips, bet)) : bet;
  const setBet = (n: number) => {
    const next = Math.max(least, Math.min(me.chips, n));
    if (next === wager) return;
    setBetRaw(next);
    setPop({ id: Date.now(), text: `${next > wager ? '+' : ''}${next - wager}`, up: next > wager });
    sound('bone');
  };

  // ---- sounds follow what changed at the table
  const cards = t.dealer.length + t.seats.reduce((n, s) => n + s.hands.reduce((m, h) => m + h.cards.length, 0), 0);
  const before = useRef({ cards, phase: t.phase });
  useEffect(() => {
    const was = before.current;
    before.current = { cards, phase: t.phase };
    if (cards > was.cards) sound('draw');
    if (was.phase !== t.phase && settled && me?.hands.length) sound(me.lastNet > 0 ? 'bone' : me.lastNet < 0 ? 'hit' : 'draw');
  });

  // ---- what I can do now
  const betting = t.phase === 'BETTING' && me && !me.locked && !busy;
  const broke = Boolean(me && me.chips < 1 && !me.locked && (t.phase === 'BETTING' || t.phase === 'RESULT') && !t.knockout);
  const hand = me?.hands[me.active];
  const myTurn = t.phase === 'PLAYER' && t.turn === mySeat;
  const canAct = Boolean(myTurn && !busy && hand && !hand.done);
  const canDouble = canAct && canDoubleHand(me, hand);
  const canSplit = canAct && canSplitHand(me, hand);
  const canSurrender = canAct && canSurrenderHand(me, hand);
  const canReady = Boolean(!busy && t.phase === 'RESULT' && me && !me.ready && !broke);
  const placeBet = () => act({ type: 'BET', amount: wager });

  useKeys({
    1: betting && !broke && (() => setBet(wager + 5)),
    2: betting && !broke && (() => setBet(wager + 10)),
    3: betting && !broke && (() => setBet(wager + 25)),
    Backspace: betting && !broke && (() => setBet(least)),
    h: canAct && (() => act({ type: 'HIT' })),
    s: canAct && (() => act({ type: 'STAND' })),
    d: canDouble && (() => act({ type: 'DOUBLE' })),
    p: canSplit && (() => act({ type: 'SPLIT' })),
    u: canSurrender && (() => act({ type: 'SURRENDER' })),
    Enter: broke ? !busy && (() => act({ type: 'REBUY' })) : betting ? placeBet : canReady && (() => act({ type: 'READY' })),
  });

  const standNow = autoStand && canAct && hand !== undefined && isStanding(hand);
  useEffect(() => {
    if (!standNow) return;
    const id = window.setTimeout(() => act({ type: 'STAND' }), 450);
    return () => window.clearTimeout(id);
  }, [standNow, me?.active, t.round]);

  // ---- the Dealer
  const hidden = holeHidden(t);
  const up = t.dealer[0];
  const dealerText = !up ? 'Stands on 17' : hidden ? `Shows ${up.rank === 14 ? 'an Ace' : cardValue(up.rank)}` : handTotal(t.dealer).total > 21 ? `Bust ${handTotal(t.dealer).total}` : `Has ${handTotal(t.dealer).total}`;

  // ---- the others
  const renderSeat = (s: BjSeat | undefined) => {
    if (!s || s.kind === 'EMPTY') return t.solo ? null : <SeatPlate name="Open chair" dim />;
    const turn = t.phase === 'PLAYER' && t.turn === s.seat;
    const tags: SeatTag[] = [];
    if (s.out) tags.push({ label: 'Out', tone: 'stone' });
    else if (t.phase === 'BETTING') tags.push({ label: s.locked ? `Bet ${s.bet}` : s.chips >= 1 ? 'Betting' : 'Broke', tone: s.locked ? 'gold' : 'stone' });
    else if (!s.hands.length) tags.push({ label: 'Sitting out', tone: 'stone' });
    else if (settled) tags.push({ label: s.lastNet ? fmtNet(s.lastNet) : 'Even', tone: s.lastNet > 0 ? 'green' : s.lastNet < 0 ? 'red' : 'stone' });
    else tags.push({ label: `Bet ${stakeOf(s)}`, tone: 'gold' });
    const many = s.hands.length > 1;
    return (
      <div className={`flex flex-col items-center gap-1.5 ${s.out || (t.phase !== 'BETTING' && !s.hands.length) ? 'opacity-55' : ''}`}>
        <SeatPlate name={s.name} title={s.away ? 'House plays' : s.kind === 'BOT' ? botTitle(s.name) : rankName(s.rank)} chips={s.chips} active={turn} winner={settled && s.lastNet > 0} tags={tags} />
        <div className={`flex justify-center ${many ? 'gap-2' : ''}`}>
          {s.hands.map((h, i) => (
            <div key={i} className={`flex flex-col items-center gap-1 ${many && turn && i !== s.active ? 'opacity-60' : ''}`}>
              {/* The hand always fits the seat's width, however many cards it holds. */}
              <div className="flex justify-center">
                {h.cards.map((c, ci) => (
                  <div key={`${t.round}-${ci}-${c.id}`} style={{ marginLeft: ci === 0 ? 0 : many ? -48 : h.cards.length > 4 ? -34 : -14 }}>
                    <OccultPokerCardView card={c} faceUp size="xs" />
                  </div>
                ))}
              </div>
              <div className="text-[11px] font-bold text-[#d8c7ae] whitespace-nowrap">
                {totalText(h)}
                {h.result && !many && !totalText(h).startsWith(h.result) ? ` · ${h.result}` : ''}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };
  const others = [1, 2].map((i) => t.seats[(mySeat + i) % t.seats.length]);

  // ---- the middle of the table
  const waiting = awaitingBets(t).filter((s) => s.seat !== mySeat);
  const status = t.phase === 'BETTING' ? (me?.locked ? 'Locked' : 'Place your bet') : t.phase === 'PLAYER' ? (myTurn ? 'Your move' : 'In play') : t.phase === 'DEALER' ? 'The Dealer plays' : 'Settled';
  const amount = t.phase === 'BETTING' ? (me?.locked ? me.bet : broke || !me ? 0 : wager) : stakeOf(me);
  const line = (() => {
    if (t.phase === 'BETTING') {
      if (broke) return 'You are out of Bones. Buy back in to play on.';
      if (me?.locked) return waiting.length ? `Waiting for ${waiting.map((s) => s.name).join(' and ')}.` : 'The cards go round.';
      return t.knockout ? `The lowest wager is ${t.minBet}. Nobody buys back in.` : 'Choose your wager.';
    }
    if (t.phase === 'PLAYER') return myTurn ? (me.hands.length > 1 ? `Playing hand ${me.active + 1} of ${me.hands.length}.` : 'Hit, stand or raise the stakes.') : `${t.seats[t.turn]?.name ?? 'The table'} ${t.seats[t.turn]?.away ? 'is played by the house' : 'is playing'}.`;
    if (t.phase === 'DEALER') return 'The Dealer draws to 17.';
    if (!me?.hands.length) return 'You sat this hand out.';
    // One plain win or loss needs no name; a blackjack, a push or a split hand does.
    const plain = me.hands.length === 1 && /^(Win|Lose)$/.test(me.hands[0].result ?? '');
    return `${plain ? '' : `${me.hands.map((h) => h.result).join(', ')}. `}${me.lastNet > 0 ? `You win ${me.lastNet}.` : me.lastNet < 0 ? `You lose ${-me.lastNet}.` : 'You are even.'}`;
  })();

  const actions = (() => {
    if (!me || t.phase === 'OVER') return null;
    if (broke) return <ActionButton label={`Buy back in for ${START_CHIPS}`} hotkey="Enter" tone="pot" disabled={busy} onClick={() => act({ type: 'REBUY' })} />;
    if (t.phase === 'BETTING') {
      if (me.locked) {
        const late = waiting.filter(isPresent);
        return (
          <>
            <ActionButton label={`Wager locked at ${me.bet}`} tone="fold" disabled onClick={() => {}} />
            {session.isHost && late.length > 0 && <ActionButton label="Deal without them" tone="pot" compact onClick={() => act({ type: 'DEAL_NOW' })} />}
          </>
        );
      }
      return (
        <>
          <div className="grid grid-cols-3 gap-1.5">
            <ActionButton label="+5" hotkey="1" tone="bet" compact onClick={() => setBet(wager + 5)} />
            <ActionButton label="+10" hotkey="2" tone="bet" compact onClick={() => setBet(wager + 10)} />
            <ActionButton label="+25" hotkey="3" tone="bet" compact onClick={() => setBet(wager + 25)} />
            <ActionButton label="-5" tone="neutral" compact onClick={() => setBet(wager - 5)} />
            <ActionButton label={`Least ${least}`} tone="neutral" compact onClick={() => setBet(least)} />
            <ActionButton label={`All ${me.chips}`} tone="allin" compact onClick={() => setBet(me.chips)} />
          </div>
          <ActionButton label={`${t.solo ? 'Deal for' : 'Lock in'} ${wager}`} hotkey="Enter" tone="pot" disabled={!betting} onClick={placeBet} />
        </>
      );
    }
    if (myTurn) {
      return (
        <div className="grid grid-cols-2 gap-1.5">
          <ActionButton label="Hit" hotkey="H" tone="call" disabled={!canAct} onClick={() => act({ type: 'HIT' })} />
          <ActionButton label="Stand" hotkey="S" tone="bet" disabled={!canAct} onClick={() => act({ type: 'STAND' })} />
          <ActionButton label="Double" hotkey="D" tone="pot" compact disabled={!canDouble} onClick={() => act({ type: 'DOUBLE' })} />
          <ActionButton label="Split" hotkey="P" tone="pot" compact disabled={!canSplit} onClick={() => act({ type: 'SPLIT' })} />
          <ActionButton label={`Surrender, keep ${Math.ceil((hand?.wager ?? 0) / 2)}`} hotkey="U" tone="fold" wide compact disabled={!canSurrender} onClick={() => act({ type: 'SURRENDER' })} />
        </div>
      );
    }
    if (t.phase !== 'RESULT') return null;
    const late = t.seats.filter((s) => isPresent(s) && !s.ready && s.chips >= 1 && s.seat !== mySeat).length;
    return me.ready
      ? <ActionButton label={late ? `Waiting for ${late}` : 'Next hand'} tone="fold" disabled onClick={() => {}} />
      : <ActionButton label="Next hand" hotkey="Enter" tone="pot" disabled={!canReady} onClick={() => act({ type: 'READY' })} />;
  })();

  const big = me && me.hands.length === 1 && me.hands[0].cards.length <= 4;

  return (
    <TableLayout
      watermark={me?.hands.length ? undefined : 'Blackjack pays 3 to 2 · The Dealer stands on 17'}
      bottomRightLayout="stack"
      top={
        <div className="flex flex-col items-center gap-1.5">
          <SeatPlate name="The Dealer" title={t.purse !== null ? 'The purse' : 'House'} chips={t.purse} active={t.phase === 'DEALER'} tags={[{ label: dealerText, tone: 'gold' }]} />
          <div className="flex gap-2 items-center h-[118px]">
            {t.dealer.map((c, i) => (
              <OccultPokerCardView key={`${t.round}-${i}`} card={i === 1 && hidden ? undefined : c} faceUp={!(i === 1 && hidden)} dealDelayMs={i < 2 ? i * 90 : 0} size="sm" />
            ))}
          </div>
        </div>
      }
      left={renderSeat(others[0])}
      right={renderSeat(others[1])}
      center={<PotPanel label="Wager" status={status} amount={amount} pill={me && me.hands.length > 1 ? `${me.hands.length} hands` : undefined} discs={Math.min(12, Math.ceil(amount / 5))} pulseKey={amount} pop={t.phase === 'BETTING' ? pop : null} line={line} />}
      ledger={<LedgerPanel lines={t.log} />}
      bottomLeft={me && (
        <>
          <StackPlate name={me.name} chips={me.chips - (t.phase === 'BETTING' && !me.locked && !broke ? wager : 0)} active={canAct || Boolean(betting)} />
          <InfoPlate text={hand ? totalText(me.hands[Math.min(me.active, me.hands.length - 1)]) : broke ? 'Broke' : 'No hand yet'} />
          <button type="button" aria-pressed={autoStand} onClick={() => setAutoStand((v) => !v)} title="Stand by yourself on hard 17 or soft 19 and up"
            className={"w-full py-1.5 px-2 border text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.1em] transition-colors cursor-pointer whitespace-nowrap " + (autoStand ? 'bg-amber-950/90 border-amber-400 text-amber-200' : 'bg-[#120a0b]/90 border-[#5a3c28] text-[#bfa992] hover:border-[#b08749]')}>
            Stand on 17: {autoStand ? 'on' : 'off'}
          </button>
        </>
      )}
      bottomCenter={(me?.hands ?? []).map((h, i) => {
        const many = me.hands.length > 1;
        const active = many && myTurn && i === me.active;
        return (
          <div key={i} className={'flex flex-col items-center gap-1 px-1.5 py-1 border transition-opacity ' + (active ? 'border-amber-400 bg-amber-950/30' : 'border-transparent') + (many && myTurn && !active ? ' opacity-60' : '')}>
            <div className="h-[18px] text-[11px] font-bold text-[#d8c7ae] flex items-center gap-1.5 whitespace-nowrap">
              {many && <span>{totalText(h)}</span>}
              {(many || h.doubled) && <span className="px-1.5 border border-amber-700/80 text-amber-300">{h.wager}{h.doubled ? ' doubled' : ''}</span>}
              {h.result && <span className={`px-1.5 border ${RESULT_TONE(h)}`}>{h.result}</span>}
            </div>
            <div className="flex items-center">
              {h.cards.map((c, ci) => (
                <div key={`${t.round}-${ci}-${c.id}`} style={{ marginLeft: ci === 0 ? 0 : many ? -44 : big ? 8 : -20 }}>
                  <OccultPokerCardView card={c} faceUp isWinner={(h.net ?? 0) > 0} size={big ? 'lg' : 'sm'} dealDelayMs={ci < 2 ? ci * 90 : 0} />
                </div>
              ))}
            </div>
          </div>
        );
      })}
      bottomRight={actions}
    />
  );
}
