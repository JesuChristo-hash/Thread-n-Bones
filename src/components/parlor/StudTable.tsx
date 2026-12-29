import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, InfoPlate, LedgerPanel, OccultPokerCardView, PotPanel, SeatPlate, StackPlate, TableLayout } from '../CardTableUI';
import type { SeatTag } from '../CardTableUI';
import { sound, useKeys, useSession } from './useParlor';
import { isAce } from '../../utils/parlor/parlorDeck';
import { isHousePlayed, isPresent } from '../../utils/parlor/parlorTable';
import type { ParlorSession } from '../../utils/parlor/parlorSession';
import { rankName } from '../../utils/parlor/parlorProgress';
import { BOT_TITLES, evaluateHand } from '../../utils/parlor/studPokerAI';
import { MIN_RAISE, anteFor, mayDraw, owedBy, potOf } from '../../utils/parlor/studEngine';
import type { LastMove, StudAction, StudSeat, StudTable as Table } from '../../utils/parlor/studEngine';

export type StudSession = ParlorSession<Table, StudAction>;

const DEAL_STEP_MS = 110;
const TURN_STEP_MS = 160;

const MUSINGS: Record<string, string[]> = {
  'The Dealer': ['The Dealer studies the draws.', 'The Dealer weighs the pot in silence.', 'The Dealer taps a single Bone against the rail.'],
  'The Zealot': ['The Zealot grins over their cards.', 'The Zealot eyes the pot with hunger.', 'The Zealot drums on the felt.'],
  'The Hoarder': ['The Hoarder counts their pile twice.', 'The Hoarder clutches their stack.', 'The Hoarder squints at the wager.'],
};

function moveTag(s: StudSeat): SeatTag | null {
  if (!s.last) return null;
  const n = s.last.amount;
  const tags: Record<LastMove, SeatTag> = {
    CHECK: { label: 'Check', tone: 'stone' },
    CALL: { label: `Call ${n}`, tone: 'gold' },
    BET: { label: `Bet ${n}`, tone: 'gold' },
    RAISE: { label: `Raise to ${n}`, tone: 'gold' },
    ALL_IN: { label: `All in ${n}`, tone: 'red' },
    FOLD: { label: 'Fold', tone: 'stone' },
    DRAW: { label: `Drew ${n}`, tone: 'green' },
    PAT: { label: 'Stood pat', tone: 'green' },
  };
  return tags[s.last.move];
}

/** Counts 0 to 5, one card at a time, whenever `key` changes; starts full when `instant`. */
function useTurnUp(key: string, stepMs: number, instant: boolean): number {
  const [state, setState] = useState({ key, n: instant ? 5 : 0 });
  const n = state.key === key ? state.n : instant ? 5 : 0;
  useEffect(() => {
    if (n >= 5) return;
    const id = window.setTimeout(() => {
      setState({ key, n: n + 1 });
      sound('draw');
    }, stepMs);
    return () => window.clearTimeout(id);
  }, [key, n, stepMs]);
  return n;
}

export function StudTable({ session, onLobby }: { session: StudSession; onLobby: () => void }) {
  useSession(session);
  const t = session.table as Table;
  const mySeat = session.mySeat;
  const me = t.seats[mySeat];
  const act = (a: StudAction) => session.act(a);
  const busy = session.pending || session.status === 'offline';

  // Sat down in the middle of a hand: show it as it stands, without dealing it again.
  const joinedAt = useRef(`${t.hand}`);
  const midHand = joinedAt.current === `${t.hand}` && t.acts > 0;
  const mine = useTurnUp(`mine:${t.hand}`, DEAL_STEP_MS, midHand || !me?.inHand);
  const settled = t.phase === 'SHOWDOWN' || t.phase === 'OVER';
  const showing = (t.phase === 'REVEAL' || settled) && !t.uncontested;
  const theirs = useTurnUp(`theirs:${t.hand}:${showing}`, TURN_STEP_MS, !showing || settled);
  const dealt = mine >= 5;

  const [picks, setPicks] = useState<number[]>([]);
  const [showAce, setShowAce] = useState(false);
  useEffect(() => {
    setPicks([]);
    setShowAce(false);
  }, [t.hand, t.phase]);

  // ---- sounds follow what changed at the table
  const before = useRef({ acts: t.acts, hand: t.hand, phase: t.phase, last: t.seats.map((s) => s.last) });
  useEffect(() => {
    const was = before.current;
    before.current = { acts: t.acts, hand: t.hand, phase: t.phase, last: t.seats.map((s) => s.last) };
    if (was.hand === t.hand && t.acts > was.acts) {
      const moved = t.seats.find((s, i) => s.last && JSON.stringify(s.last) !== JSON.stringify(was.last[i]))?.last?.move;
      if (moved === 'FOLD') sound('sacrifice');
      else if (moved === 'DRAW' || moved === 'PAT') sound('draw');
      else if (moved !== 'CHECK') sound('bone');
    }
    if (was.phase !== t.phase && settled && me?.inHand) sound(me.won > 0 ? 'victory' : 'defeat');
  });

  // ---- what I can do now
  const pot = potOf(t) + (t.payout.length ? 0 : settled ? t.seats.reduce((n, s) => n + s.won, 0) : 0);
  const myTurn = dealt && !busy && (t.phase === 'BET_1' || t.phase === 'BET_2') && t.turn === mySeat;
  const owed = me ? owedBy(t, me) : 0;
  const drawing = dealt && !busy && t.phase === 'DRAW' && me?.inHand && !me.folded && me.drew === null;
  const holdsAce = Boolean(me?.hand.some(isAce));
  const keptAce = Boolean(me?.hand.some((c, i) => isAce(c) && !picks.includes(i)));
  const limit = me ? mayDraw(me.hand) : 3;
  const aceUp = keptAce && (showAce || picks.length === 4);
  const canDraw = drawing && (picks.length < 4 || keptAce);

  const halfPot = Math.max(MIN_RAISE, Math.round(pot / 2 / 5) * 5);
  const wholePot = Math.max(MIN_RAISE * 2, Math.round(pot / 5) * 5);
  const canRaise = (by: number) => Boolean(me && me.chips > owed + by);
  const raise = (by: number) => act({ type: 'RAISE', by });
  const checkOrCall = () => act({ type: owed > 0 ? 'CALL' : 'CHECK' });
  const toggle = (i: number) => {
    sound('bone');
    setPicks((p) => (p.includes(i) ? p.filter((x) => x !== i) : p.length < limit ? [...p, i] : p));
  };
  const confirmDraw = () => act({ type: 'DRAW', discard: picks, reveal: aceUp });

  const canNext = !busy && t.phase === 'SHOWDOWN' && !t.watching && me && !me.out && !me.ready;
  const canRematch = !busy && t.phase === 'OVER' && !t.solo;

  useKeys({
    c: myTurn && checkOrCall,
    r: myTurn && canRaise(MIN_RAISE) && (() => raise(MIN_RAISE)),
    h: myTurn && halfPot > MIN_RAISE && canRaise(halfPot) && (() => raise(halfPot)),
    p: myTurn && canRaise(wholePot) && (() => raise(wholePot)),
    f: myTurn && (() => act({ type: 'FOLD' })),
    ...Object.fromEntries([0, 1, 2, 3, 4].map((i) => [String(i + 1), drawing && (() => toggle(i))])),
    Enter: canNext ? () => act({ type: 'NEXT' }) : canRematch ? () => act({ type: 'REMATCH' }) : canDraw && confirmDraw,
  });

  // ---- the others
  const renderSeat = (s: StudSeat | undefined, top = false) => {
    if (!s || s.kind === 'EMPTY') return null;
    const turn = (t.phase === 'BET_1' || t.phase === 'BET_2') && t.turn === s.seat;
    const won = settled && s.won > 0;
    const faceUp = showing && !s.folded && s.inHand;
    const tags: SeatTag[] = [];
    if (s.out) tags.push({ label: s.hand.length || t.hand > 0 ? 'Out' : 'Waiting', tone: 'stone' });
    else if (faceUp && theirs >= 5) tags.push({ label: evaluateHand(s.hand).name, tone: won ? 'gold' : 'stone' });
    else if (won) tags.push({ label: `Takes ${s.won}`, tone: 'gold' });
    else {
      const tag = turn && dealt ? { label: isHousePlayed(s) ? 'Thinking' : 'To act', tone: 'gold' as const } : moveTag(s);
      // What somebody drew still matters while the last wagers are made.
      if (t.phase === 'BET_2' && s.drew !== null && s.last?.move !== 'DRAW' && s.last?.move !== 'PAT' && !s.folded) tags.push({ label: s.drew ? `Drew ${s.drew}` : 'Pat', tone: 'green' });
      if (tag) tags.push(tag);
    }
    return (
      <div className={`flex flex-col items-center gap-1.5 transition-opacity ${s.folded || s.out ? 'opacity-55' : ''}`}>
        <SeatPlate
          name={s.name}
          title={s.away ? 'House plays' : s.kind === 'BOT' ? BOT_TITLES[s.name] : rankName(s.rank)}
          chips={s.chips}
          isDealer={t.button === s.seat && !s.out}
          active={turn}
          winner={won}
          tags={tags}
        />
        <div className={`flex items-center justify-center ${top ? 'gap-2' : '-space-x-[18px]'}`}>
          {s.hand.map((card, i) => {
            const up = (faceUp && i < theirs) || (s.shown.includes(i) && !s.folded);
            return (
              <OccultPokerCardView key={`${t.hand}-${i}-${s.fresh.includes(i) ? 'new' : 'old'}`} card={up ? card : undefined} faceUp={up}
                isFresh={false} isWinner={won} isFolded={s.folded} dealDelayMs={i * 65} size={top ? 'sm' : 'xs'} />
            );
          })}
        </div>
      </div>
    );
  };
  // Clockwise from the player: left, across, right. A lone rival always sits across.
  const around = [1, 2, 3].map((i) => t.seats[(mySeat + i) % t.seats.length]);
  const seated = around.filter((s) => s.kind !== 'EMPTY');
  const [left, top, right] = seated.length === 1 ? [undefined, seated[0], undefined] : around;

  // ---- the middle of the table
  const status: Record<Table['phase'], string> = {
    STAGING: '', BET_1: 'First wagers', DRAW: 'The draw', BET_2: 'Last wagers', REVEAL: 'Showdown', SHOWDOWN: 'Settled', OVER: 'Match over',
  };
  const line = (() => {
    if (t.phase === 'OVER' && !t.solo) return t.champion === null ? 'Nobody at the table has any Bones left.' : `${t.seats[t.champion].name} clears the table with ${t.seats[t.champion].chips} Bones.`;
    if (settled) return t.banner;
    if (t.phase === 'REVEAL') return 'The hands are turned up.';
    if (!dealt) return 'The cards go round.';
    if (me?.out && !t.watching) return 'You are out. You will be dealt in at the next match.';
    if (t.phase === 'DRAW') {
      if (me?.inHand && !me.folded && me.drew === null) return holdsAce ? 'Pick up to 3 cards to throw back, or 4 if you turn up your Ace.' : 'Pick up to 3 cards to throw back.';
      return 'The others are drawing.';
    }
    if (t.turn === mySeat) return owed > 0 ? `${Math.min(owed, me.chips)} to call.` : 'Your turn. Check, or make them pay.';
    const s = t.seats[t.turn];
    if (!s) return '';
    const lines = s.kind === 'BOT' ? MUSINGS[s.name] : undefined;
    return lines ? lines[(t.hand + t.acts) % lines.length] : s.away ? `The house plays for ${s.name}.` : `Waiting for ${s.name}.`;
  })();

  const myWon = settled && me?.won > 0;
  const actions = (() => {
    if (t.watching) return <ActionButton label="Stop watching" tone="neutral" wide onClick={onLobby} />;
    if (t.phase === 'OVER' && !t.solo) {
      return (
        <>
          <ActionButton label="Rematch" hotkey="Enter" tone="pot" disabled={!canRematch} onClick={() => act({ type: 'REMATCH' })} />
          <ActionButton label="Lobby" tone="neutral" onClick={onLobby} />
        </>
      );
    }
    if (t.phase === 'SHOWDOWN' && !me?.out) {
      const waiting = t.seats.filter((s) => isPresent(s) && !s.out && !s.ready && s.seat !== mySeat).length;
      return me.ready
        ? <ActionButton label={`Waiting for ${waiting}`} tone="fold" wide disabled onClick={() => {}} />
        : <ActionButton label={`Next hand · ante ${anteFor(t.hand + 1, t.stakeStep)}`} hotkey="Enter" tone="pot" wide disabled={!canNext} onClick={() => act({ type: 'NEXT' })} />;
    }
    if (myTurn) {
      return (
        <>
          <ActionButton label={owed > 0 ? `Call ${Math.min(me.chips, owed)}` : 'Check'} hotkey="C" tone={owed > 0 ? 'call' : 'neutral'} onClick={checkOrCall} />
          <ActionButton label="Fold" hotkey="F" tone="fold" onClick={() => act({ type: 'FOLD' })} />
          <ActionButton label={`${t.toMatch > 0 ? 'Raise' : 'Bet'} ${MIN_RAISE}`} hotkey="R" tone="bet" disabled={!canRaise(MIN_RAISE)} onClick={() => raise(MIN_RAISE)} />
          <ActionButton label={`Half pot ${halfPot}`} hotkey="H" tone="bet" disabled={halfPot <= MIN_RAISE || !canRaise(halfPot)} onClick={() => raise(halfPot)} />
          <ActionButton label={`Pot ${wholePot}`} hotkey="P" tone="pot" disabled={!canRaise(wholePot)} onClick={() => raise(wholePot)} />
          <ActionButton label={`All in ${me.chips}`} tone="allin" onClick={() => act({ type: 'ALL_IN' })} />
        </>
      );
    }
    if (drawing) {
      return (
        <>
          {holdsAce && (
            <ActionButton label={aceUp ? 'Ace turned up' : 'Turn up the Ace'} tone={aceUp ? 'call' : 'neutral'} wide compact disabled={!keptAce || picks.length === 4} onClick={() => setShowAce((v) => !v)} />
          )}
          <ActionButton label={picks.length === 0 ? 'Stand pat' : picks.length === 4 && !keptAce ? 'Keep the Ace to draw 4' : `Draw ${picks.length}`} hotkey="Enter" tone="pot" wide disabled={!canDraw} onClick={confirmDraw} />
        </>
      );
    }
    if (session.pending) return <ActionButton label="One moment" tone="fold" wide disabled onClick={() => {}} />;
    return null;
  })();

  return (
    <TableLayout
      top={renderSeat(top, true)}
      left={renderSeat(left)}
      right={renderSeat(right)}
      center={<PotPanel label="Pot" status={status[t.phase]} amount={pot} pill={t.toMatch > 0 ? `${t.toMatch} to match` : undefined} discs={Math.min(12, Math.ceil(pot / 10))} pulseKey={pot} line={line} />}
      ledger={<LedgerPanel lines={t.log} />}
      bottomLeft={me && !t.watching && (
        <>
          <StackPlate name={me.name} chips={me.chips} active={myTurn || Boolean(drawing)} isDealer={t.button === mySeat && !me.out} />
          {me.inHand && dealt && <InfoPlate text={me.folded ? 'Folded' : evaluateHand(me.hand).name} />}
          {me.handBet > 0 && <div className="text-center text-[11px] text-[#cbb69d]">{me.handBet} of yours in the pot</div>}
        </>
      )}
      bottomCenter={
        <div className="flex items-center justify-center gap-2 shrink-0">
          {me?.hand.map((card, i) => {
            const tossing = Boolean(drawing) && picks.includes(i);
            const up = me.shown.includes(i) || (Boolean(drawing) && aceUp && isAce(card) && !tossing);
            return (
              <div key={`${t.hand}-${card.id}`} className="relative">
                {up && !settled && (
                  <div className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 px-1.5 py-0.5 bg-amber-950 border border-amber-400 text-[9px] font-black uppercase tracking-wider text-amber-200 whitespace-nowrap">
                    Turned up
                  </div>
                )}
                <OccultPokerCardView card={card} faceUp={i < mine} isSelected={tossing} isFresh={me.fresh.includes(i) && t.phase !== 'REVEAL' && !settled} isWinner={myWon}
                  isFolded={me.folded} dealDelayMs={me.fresh.includes(i) ? 0 : i * 75} disabled={!drawing} size="lg" onClick={() => toggle(i)} />
              </div>
            );
          })}
        </div>
      }
      bottomRight={actions}
    />
  );
}
