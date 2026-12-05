import React, { useEffect, useRef, useState } from 'react';
import { playSound } from '../audio/ChiptuneAudio';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import {
  TableRoot,
  TableHeader,
  TableLayout,
  SeatPlate,
  StackPlate,
  InfoPlate,
  PotPanel,
  LedgerPanel,
  ActionButton,
  SuitLegendModal,
} from './CardTableUI';
import type { SeatTag } from './CardTableUI';
import {
  START_CHIPS,
  SEAT_COUNT,
  applyAction,
  allLocked,
  awaitingBets,
  botBet,
  botDecide,
  botTitle,
  canSplitHand,
  canSurrenderHand,
  cardValue,
  createTable,
  dealRound,
  dealerCards,
  dealerStep,
  fmtNet,
  handTotal,
  lockBet,
  makeShoe,
  maskTable,
  openBetting,
  seatBot,
  seatHuman,
  seatLeft,
} from './blackjackEngine';
import type { BjAction, BjCard, BjConfig, BjPhase, BjSeat, BjTable, Shoe } from './blackjackEngine';

interface BlackjackScreenProps {
  onExit: () => void;
  onAgentView?: () => void;
  CardView: React.ComponentType<any>;
  buildDeck: () => BjCard[];
  config: BjConfig | null;
}

let savedBank = START_CHIPS;

function tick(name: string) {
  try {
    playSound(name as any);
  } catch {}
}

export default function BlackjackScreen({ onExit, onAgentView, CardView, buildDeck, config }: BlackjackScreenProps) {
  const cfg: BjConfig = config || { kind: 'SOLO', bots: 2, botIndices: [2, 1] };
  const onlineCfg = cfg.kind === 'ONLINE' ? cfg : null;
  const online = onlineCfg !== null;
  const isHost = !onlineCfg || onlineCfg.role === 'HOST';
  const botCount = cfg.kind === 'SOLO' ? cfg.bots : 0;
  const soloBotIndices = cfg.kind === 'SOLO' && cfg.botIndices?.length ? cfg.botIndices : [2, 1, 0];

  const clientIdRef = useRef<string>('');
  if (!clientIdRef.current) clientIdRef.current = Math.random().toString(36).slice(2, 10);
  const clientId = clientIdRef.current;

  const shoeRef = useRef<Shoe | null>(null);
  if (!shoeRef.current) shoeRef.current = makeShoe(buildDeck);
  const channelRef = useRef<any>(null);

  const [table, setTable] = useState<BjTable>(() => {
    const t = createTable();
    if (isHost) {
      seatHuman(t, 0, onlineCfg ? onlineCfg.name : 'You', clientId, !online && savedBank >= 1 ? savedBank : START_CHIPS);
      for (let i = 0; i < botCount; i++) seatBot(t, i + 1, soloBotIndices[i] ?? i);
      openBetting(t);
    }
    return t;
  });
  const tableRef = useRef<BjTable>(table);
  const [mySeat, setMySeat] = useState<number>(isHost ? 0 : -1);
  const [conn, setConn] = useState<string>('');
  const [hostGone, setHostGone] = useState<boolean>(false);
  const [bet, setBet] = useState<number>(0);
  const [pop, setPop] = useState<{ id: number; text: string; up: boolean } | null>(null);
  const [autoStand, setAutoStand] = useState<boolean>(false);
  const [showLegend, setShowLegend] = useState<boolean>(false);
  const [staging, setStaging] = useState<boolean>(online);
  const stagingRef = useRef<boolean>(online);
  const [onlineBotCount, setOnlineBotCount] = useState<0 | 1 | 2>(0);

  const broadcastSnap = (t: BjTable) => {
    if (channelRef.current) {
      channelRef.current.send({ type: 'broadcast', event: 'snap', payload: { table: maskTable(t), staging: stagingRef.current } });
    }
  };

  const commit = (mut: (x: BjTable) => void) => {
    const next: BjTable = JSON.parse(JSON.stringify(tableRef.current));
    mut(next);
    tableRef.current = next;
    setTable(next);
    if (online && isHost) broadcastSnap(next);
  };

  const send = (a: BjAction) => {
    if (mySeat < 0) return;
    if (isHost) {
      commit((x) => {
        applyAction(x, shoeRef.current as Shoe, mySeat, a);
      });
    } else if (channelRef.current) {
      channelRef.current.send({ type: 'broadcast', event: 'act', payload: { clientId, action: a } });
    }
  };

  const t = table;
  const me: BjSeat | undefined = t.seats[mySeat];
  const awaiting = awaitingBets(t);

  // ---------- Escape + global flags ----------
  useEffect(() => {
    (window as any).__bjOpen = true;
    (window as any).__bjOnline = online;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '?' && (e.target as HTMLElement)?.tagName !== 'INPUT') {
        e.preventDefault();
        setShowLegend((v) => !v);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showLegend) {
          setShowLegend(false);
          return;
        }
        onExit();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      (window as any).__bjOpen = false;
      (window as any).__bjOnline = false;
      window.removeEventListener('keydown', onKey, true);
    };
  }, [onExit, online, showLegend]);

  // ---------- Relay channel (online only) ----------
  useEffect(() => {
    if (!onlineCfg) return;
    if (!supabase || !isSupabaseConfigured) {
      setConn('The relay is not configured (missing Supabase keys).');
      return;
    }
    const ch: any = (supabase as any).channel('blackjack:' + onlineCfg.room, {
      config: { broadcast: { self: false }, presence: { key: clientId } },
    });
    channelRef.current = ch;
    let joinTimer: ReturnType<typeof setInterval> | undefined;

    ch.on('broadcast', { event: 'snap' }, ({ payload }: any) => {
      if (isHost || !payload || !payload.table) return;
      const tbl = payload.table as BjTable;
      tableRef.current = tbl;
      setTable(tbl);
      const idx = tbl.seats.findIndex((s) => s.clientId === clientId);
      setMySeat(idx);
      if (idx >= 0) setConn('');
      if (typeof payload.staging === 'boolean') {
        stagingRef.current = payload.staging;
        setStaging(payload.staging);
      }
    });

    ch.on('broadcast', { event: 'full' }, ({ payload }: any) => {
      if (!isHost && payload && payload.clientId === clientId) setConn('That table is full.');
    });

    if (isHost) {
      ch.on('broadcast', { event: 'join' }, ({ payload }: any) => {
        if (!payload || !payload.clientId) return;
        let full = false;
        commit((x) => {
          if (x.seats.some((s) => s.clientId === payload.clientId)) return;
          const free = x.seats.find((s) => s.kind === 'EMPTY');
          if (!free) {
            full = true;
            return;
          }
          seatHuman(x, free.seat, String(payload.name || 'Guest').slice(0, 14), payload.clientId);
        });
        if (full) ch.send({ type: 'broadcast', event: 'full', payload: { clientId: payload.clientId } });
      });
      ch.on('broadcast', { event: 'act' }, ({ payload }: any) => {
        if (!payload || !payload.action) return;
        commit((x) => {
          const s = x.seats.find((q) => q.clientId === payload.clientId);
          if (s) applyAction(x, shoeRef.current as Shoe, s.seat, payload.action as BjAction);
        });
      });
    }

    ch.on('presence', { event: 'leave' }, ({ leftPresences }: any) => {
      for (const p of leftPresences || []) {
        if (isHost) {
          commit((x) => {
            const s = x.seats.find((q) => q.clientId === p.clientId);
            if (s) seatLeft(x, s.seat);
          });
        } else if (p.role === 'HOST') {
          setHostGone(true);
        }
      }
    });

    ch.subscribe(async (status: string) => {
      if (status === 'SUBSCRIBED') {
        try {
          await ch.track({ clientId, name: onlineCfg.name, role: onlineCfg.role });
        } catch {}
        if (isHost) {
          broadcastSnap(tableRef.current);
        } else {
          const sendJoin = () =>
            ch.send({ type: 'broadcast', event: 'join', payload: { clientId, name: onlineCfg.name } });
          sendJoin();
          let tries = 0;
          joinTimer = setInterval(() => {
            if (tableRef.current.seats.some((s) => s.clientId === clientId)) {
              if (joinTimer) clearInterval(joinTimer);
              return;
            }
            tries++;
            if (tries > 8) {
              if (joinTimer) clearInterval(joinTimer);
              setConn('No table answered at ' + onlineCfg.room + '.');
              return;
            }
            sendJoin();
          }, 1500);
        }
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        setConn('Could not reach the relay.');
      }
    });

    return () => {
      if (joinTimer) clearInterval(joinTimer);
      try {
        (supabase as any).removeChannel(ch);
      } catch {}
      channelRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- Host loop: bots, dealer, round flow ----------
  useEffect(() => {
    if (!isHost) return;
    const shoe = shoeRef.current as Shoe;
    let timer: ReturnType<typeof setTimeout> | undefined;

    if (t.phase === 'BETTING') {
      const bot = t.seats.find((s) => s.kind === 'BOT' && !s.locked && s.chips >= 1);
      if (bot) {
        timer = setTimeout(
          () =>
            commit((x) => {
              lockBet(x, bot.seat, botBet(x.seats[bot.seat]));
            }),
          550
        );
      } else if (allLocked(t)) {
        timer = setTimeout(
          () =>
            commit((x) => {
              dealRound(x, shoe);
            }),
          700
        );
      }
    } else if (t.phase === 'PLAYER') {
      const idx = t.turn;
      const s = t.seats[idx];
      if (s && s.kind === 'BOT') {
        timer = setTimeout(
          () =>
            commit((x) => {
              if (x.phase !== 'PLAYER' || x.turn !== idx || x.seats[idx].kind !== 'BOT') return;
              if (!applyAction(x, shoe, idx, botDecide(x, idx))) applyAction(x, shoe, idx, { type: 'STAND' });
            }),
          900
        );
      }
    } else if (t.phase === 'DEALER') {
      timer = setTimeout(
        () =>
          commit((x) => {
            dealerStep(x, shoe);
          }),
        750
      );
    } else if (t.phase === 'RESULT') {
      if (t.seats.some((s) => s.kind === 'BOT' && !s.ready)) {
        timer = setTimeout(
          () =>
            commit((x) => {
              for (const s of x.seats) if (s.kind === 'BOT') s.ready = true;
            }),
          1400
        );
      } else if (t.seats.filter((s) => s.kind === 'HUMAN').every((s) => s.ready || (online && s.chips < 1))) {
        timer = setTimeout(
          () =>
            commit((x) => {
              openBetting(x);
            }),
          500
        );
      }
    }
    return () => {
      if (timer) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table]);

  // ---------- Bank memory across Agent View (solo only) ----------
  useEffect(() => {
    if (online) return;
    const s = table.seats[0];
    if (!s || s.kind !== 'HUMAN') return;
    const live = table.phase === 'PLAYER' || table.phase === 'DEALER' ? s.hands.reduce((n, h) => n + h.wager, 0) : table.phase === 'BETTING' && s.locked ? s.bet : 0;
    savedBank = s.chips + live;
  }, [table, online]);

  // ---------- Phase + card sounds ----------
  const prevPhase = useRef<BjPhase>(table.phase);
  useEffect(() => {
    if (prevPhase.current !== t.phase) {
      if (t.phase === 'BETTING') setBet((b) => Math.min(b, me ? me.chips : 0));
      if (t.phase === 'RESULT' && me && me.hands.length) tick(me.lastNet > 0 ? 'bone' : me.lastNet === 0 ? 'draw' : 'hit');
      prevPhase.current = t.phase;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t.phase]);

  const cardCount = t.dealer.length + t.seats.reduce((n, s) => n + s.hands.reduce((m, h) => m + h.cards.length, 0), 0);
  const prevCards = useRef<number>(cardCount);
  useEffect(() => {
    if (cardCount > prevCards.current) tick('draw');
    prevCards.current = cardCount;
  }, [cardCount]);

  // ---------- Derived state ----------
  const myTurn = t.phase === 'PLAYER' && t.turn === mySeat;
  const myHand = me ? me.hands[me.active] : undefined;
  const canAct = !!(myTurn && myHand && !myHand.done);
  const canDouble = !!(canAct && me && myHand && myHand.cards.length === 2 && me.chips >= myHand.wager);
  const canSplit = !!(canAct && canSplitHand(me, myHand));
  const canSurrender = !!(canAct && canSurrenderHand(me, myHand));
  const holeUp = t.phase === 'DEALER' || t.phase === 'RESULT';
  const dAll = dealerCards(t);
  const dShown = holeUp ? handTotal(dAll) : dAll[0] ? { total: cardValue(dAll[0].rank), soft: dAll[0].rank === 14 } : { total: 0, soft: false };
  const stakeOf = (s?: BjSeat) => (s ? s.hands.reduce((n, h) => n + h.wager, 0) : 0);

  const changeBet = (next: number) => {
    if (!me) return;
    const nb = Math.max(0, Math.min(me.chips, next));
    const delta = nb - bet;
    if (delta === 0) return;
    setBet(nb);
    setPop({ id: Date.now(), text: (delta > 0 ? '+' : '') + delta, up: delta > 0 });
  };

  const statusText =
    t.phase === 'BETTING'
      ? me && me.locked
        ? 'Wager Locked'
        : 'Place Your Bets'
      : t.phase === 'PLAYER'
        ? myTurn
          ? 'Your Move'
          : 'Waiting'
        : t.phase === 'DEALER'
          ? 'Dealer Plays'
          : 'Settled';

  const potAmount = t.phase === 'BETTING' ? (me && me.locked ? me.bet : bet) : stakeOf(me);

  let potLine = '';
  if (t.phase === 'BETTING') {
    if (me && me.locked) potLine = awaiting.length ? 'Waiting for ' + awaiting.map((s) => s.name).join(', ') + '.' : 'Dealing...';
    else potLine = bet === 0 ? 'Place a wager to deal.' : online ? 'Lock your wager when ready.' : 'Deal when you are ready.';
  } else if (t.phase === 'PLAYER') {
    potLine = myTurn ? 'Hit, stand, double, or split.' : t.seats[t.turn] ? t.seats[t.turn].name + ' is playing...' : '';
  } else if (t.phase === 'DEALER') {
    potLine = 'The Dealer plays...';
  } else {
    potLine = me && me.hands.length ? me.hands.map((h) => h.result).join(' · ') + ' (' + fmtNet(me.lastNet) + ' Bones)' : 'You sat this hand out.';
  }

  const totalPlate = (() => {
    if (!me || !me.hands.length) return 'Place Bet';
    const h = me.hands[Math.min(me.active, me.hands.length - 1)];
    const tt = handTotal(h.cards);
    if (me.hands.length > 1) return 'Hand ' + (me.active + 1) + ' · ' + tt.total;
    if (tt.total > 21) return 'Bust · ' + tt.total;
    if (!h.split && h.cards.length === 2 && tt.total === 21) return 'Blackjack';
    return 'Total ' + tt.total + (tt.soft && tt.total < 21 ? ' (soft)' : '');
  })();

  const seatedCount = t.seats.filter((s) => s.kind !== 'EMPTY').length;
  const pill = online
    ? 'Room ' + (onlineCfg ? onlineCfg.room : '') + ' · ' + seatedCount + '/' + SEAT_COUNT + ' Seated' + (t.round > 0 ? ' · Hand #' + t.round : '')
    : t.round > 0
      ? 'Hand #' + t.round + ' · Dealer stands 17'
      : undefined;

  // ---------- Seat rendering ----------
  const renderSeat = (s: BjSeat | undefined) => {
    if (!s) return null;
    if (s.kind === 'EMPTY') {
      return (
        <div className="flex flex-col items-center gap-1.5">
          <SeatPlate name="Empty Seat" dim tags={[{ label: online ? 'Open' : 'Vacant', tone: 'stone' }]} />
        </div>
      );
    }
    const turn = t.phase === 'PLAYER' && t.turn === s.seat;
    const tags: SeatTag[] = [];
    if (t.phase === 'BETTING') tags.push({ label: s.locked ? 'Bet ' + s.bet : s.chips >= 1 ? 'Betting...' : 'Broke', tone: s.locked ? 'gold' : 'stone' });
    else if (s.hands.length) tags.push({ label: 'In: ' + stakeOf(s), tone: 'gold' });
    else tags.push({ label: 'Sitting out', tone: 'stone' });
    if (t.phase === 'RESULT' && s.hands.length) tags.push({ label: fmtNet(s.lastNet), tone: s.lastNet > 0 ? 'gold' : s.lastNet < 0 ? 'red' : 'stone' });
    return (
      <div className={'relative flex flex-col items-center gap-1.5 ' + (t.phase !== 'BETTING' && !s.hands.length ? 'opacity-50' : '')}>
        <SeatPlate
          name={s.name}
          title={s.kind === 'BOT' ? botTitle(s.name) : undefined}
          chips={s.chips}
          active={turn}
          winner={t.phase === 'RESULT' && s.lastNet > 0}
          tags={tags}
        />
        <div className="flex flex-col items-center gap-1">
          {s.hands.map((h, i) => (
            <div key={i} className="flex flex-col items-center gap-0.5">
              <div className="flex flex-wrap justify-center gap-1 max-w-[280px]">
                {h.cards.map((c, ci) => (
                  <CardView key={ci} card={c} faceUp size="xs" />
                ))}
              </div>
              <div className="text-[10px] uppercase tracking-[0.15em] text-[#bfa992]">
                {handTotal(h.cards).total}
                {h.result ? ' · ' + h.result : ''}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const others = t.seats.filter((s) => s.seat !== mySeat);

  // ---------- Action panel ----------
  const actions: React.ReactNode = (() => {
    if (!me) return null;
    if (t.phase === 'BETTING') {
      if (me.chips < 1 && !me.locked) {
        return <ActionButton label={'Out of Bones · Rebuy +' + START_CHIPS} tone="pot" wide onClick={() => send({ type: 'REBUY' })} />;
      }
      if (me.locked) {
        return (
          <div className="flex flex-col gap-2">
            <ActionButton label={'Wager locked: ' + me.bet + ' Bones'} tone="fold" wide disabled onClick={() => {}} />
            {online && isHost && awaiting.length > 0 && (
              <ActionButton
                label="Deal Now"
                tone="pot"
                wide
                onClick={() =>
                  commit((x) => {
                    dealRound(x, shoeRef.current as Shoe);
                  })
                }
              />
            )}
          </div>
        );
      }
      return (
        <div className="flex flex-col gap-1.5">
          <div className="grid grid-cols-3 gap-1.5">
            <ActionButton label="+5" tone="bet" compact onClick={() => changeBet(bet + 5)} />
            <ActionButton label="+10" tone="bet" compact onClick={() => changeBet(bet + 10)} />
            <ActionButton label="+25" tone="bet" compact onClick={() => changeBet(bet + 25)} />
            <ActionButton label="-5" tone="call" compact onClick={() => changeBet(bet - 5)} />
            <ActionButton label="Clear" tone="fold" compact onClick={() => changeBet(0)} />
            <ActionButton label={'All-In (' + me.chips + ')'} tone="allin" compact onClick={() => changeBet(me.chips)} />
          </div>
          <ActionButton
            label={online ? `Lock Wager (${bet} Bones)` : `Deal Hand (${bet} Bones)`}
            tone="pot"
            disabled={bet < 1 || bet > me.chips}
            onClick={() => send({ type: 'BET', amount: bet })}
          />
        </div>
      );
    }
    if (t.phase === 'PLAYER') {
      if (!myTurn) return <ActionButton label="Waiting for the table..." tone="fold" wide disabled onClick={() => {}} />;
      return (
        <div className="flex flex-col gap-1.5">
          <div className="grid grid-cols-2 gap-1.5">
            <ActionButton label="Hit" tone="call" compact disabled={!canAct} onClick={() => send({ type: 'HIT' })} />
            <ActionButton label="Stand" tone="bet" compact disabled={!canAct} onClick={() => send({ type: 'STAND' })} />
            <ActionButton label="Double" tone="pot" compact disabled={!canDouble} onClick={() => send({ type: 'DOUBLE' })} />
            <ActionButton label="Split" tone="pot" compact disabled={!canSplit} onClick={() => send({ type: 'SPLIT' })} />
          </div>
          {canSurrender && (
            <ActionButton
              label="Surrender (½ Wager Back)"
              tone="fold"
              compact
              onClick={() => send({ type: 'SURRENDER' })}
            />
          )}
        </div>
      );
    }
    if (t.phase === 'DEALER') return <ActionButton label="The Dealer plays..." tone="fold" wide disabled onClick={() => {}} />;
    if (me.chips < 1) {
      return (
        <ActionButton
          label={'Out of Bones · Rebuy +' + START_CHIPS}
          tone="pot"
          wide
          onClick={() => send({ type: 'REBUY' })}
        />
      );
    }
    if (!me.ready) return <ActionButton label="Next Hand" tone="pot" wide onClick={() => send({ type: 'READY' })} />;
    return <ActionButton label="Waiting for others..." tone="fold" wide disabled onClick={() => {}} />;
  })();

  useEffect(() => {
    if (!autoStand || t.phase !== 'PLAYER' || !myTurn || !canAct) return;
    const id = window.setTimeout(() => send({ type: 'STAND' }), 320);
    return () => window.clearTimeout(id);
  }, [autoStand, t.phase, t.turn, myTurn, canAct]);

  const bigCards = !!me && me.hands.length === 1 && me.hands[0].cards.length <= 5;

  const header = (
    <TableHeader
      kicker="Secret Parlor · Twenty-One"
      title="Blackjack"
      pill={pill}
      onOpenLegend={() => setShowLegend(true)}
      onAgentView={onAgentView}
      onExit={onExit}
      exitLabel="Leave Table [ESC]"
    />
  );

  if (hostGone || (online && !isHost && !me)) {
    return (
      <TableRoot>
        {header}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center gap-4">
          <div className="font-['Cinzel',_serif] text-xl font-black uppercase tracking-[0.2em] text-[#f5e6c8]">
            {hostGone ? 'The host left the table.' : conn || 'Joining ' + (onlineCfg ? onlineCfg.room : '') + '...'}
          </div>
          <div className="w-60">
            <ActionButton label="Leave" tone="fold" wide onClick={onExit} />
          </div>
        </div>
      </TableRoot>
    );
  }

  if (online && staging) {
    const humans = t.seats.filter((q) => q.kind === 'HUMAN');
    const maxBots = Math.max(0, 3 - humans.length) as 0 | 1 | 2;
    const effBots = Math.min(onlineBotCount, maxBots) as 0 | 1 | 2;
    const startOnlineTable = () => {
      stagingRef.current = false;
      setStaging(false);
      commit((x) => {
        let added = 0;
        for (let i = 0; i < x.seats.length && added < effBots; i++) {
          if (x.seats[i].kind === 'EMPTY') {
            seatBot(x, i, added);
            added++;
          }
        }
        openBetting(x);
      });
    };

    return (
      <TableRoot>
        {header}
        <div className="relative z-10 flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-[520px] bg-[#0b0708]/95 border-2 border-[#6e5238] shadow-[0_20px_50px_rgba(0,0,0,0.9)] p-6 flex flex-col items-center gap-4">
            <div className="text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.26em] text-[#c49a5c]">
              ✦ PARLOR STAGING TABLE ({humans.length + effBots} / 3 SEATED) ✦
            </div>
            <div className="px-7 py-2.5 bg-[#060405] border border-[#b08749]/80 font-['Cinzel',_serif] text-2xl font-black tracking-[0.28em] text-[#fef0c7]">
              {onlineCfg?.room}
            </div>

            {isHost && (
              <div className="w-full flex items-center justify-center gap-2">
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#bfa992]">Fill Empty Seats:</span>
                {([0, 1, 2] as const).map((n) => {
                  const disabled = n > maxBots;
                  const active = effBots === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      disabled={disabled}
                      onClick={() => setOnlineBotCount(n)}
                      className={
                        "px-2.5 py-1 border text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-wider cursor-pointer disabled:opacity-35 " +
                        (active
                          ? 'bg-amber-950/90 border-amber-400 text-amber-200'
                          : 'bg-[#0b0607] border-[#4a2b2e] text-[#bfa992] hover:border-[#b08749]')
                      }
                    >
                      {n === 0 ? 'No Bots' : n === 1 ? '+1 Bot' : '+2 Bots'}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="w-full grid grid-cols-1 gap-2">
              {t.seats.map((seat, idx) => {
                const isHuman = seat.kind === 'HUMAN';
                const openIdx = t.seats.slice(0, idx).filter((q) => q.kind === 'EMPTY').length;
                const willBeBot = !isHuman && isHost && openIdx < effBots;
                return (
                  <div
                    key={seat.seat}
                    className={
                      'px-3.5 py-2.5 border flex items-center justify-between text-xs ' +
                      (isHuman
                        ? 'bg-[#170e0c] border-[#b08749] text-[#fef0c7]'
                        : willBeBot
                          ? 'bg-[#120b0c] border-[#6e5238]/80 text-[#d6c5ad]'
                          : 'bg-[#090506]/80 border-[#3a2426] text-[#7a6466]')
                    }
                  >
                    <span className="font-['Cinzel',_serif] font-bold">
                      Seat {idx + 1}: {isHuman ? seat.name : willBeBot ? 'AI Rival' : 'Open'}
                    </span>
                    <span className="text-[9.5px] uppercase tracking-[0.2em] text-[#c49a5c]">
                      {idx === 0 && isHuman ? 'HOST' : isHuman ? 'READY' : willBeBot ? 'BOT' : ''}
                    </span>
                  </div>
                );
              })}
            </div>

            {isHost ? (
              <button
                type="button"
                onClick={startOnlineTable}
                className="w-full py-2.5 bg-gradient-to-b from-[#3b1517] to-[#1d090b] hover:from-[#4f1c1f] hover:to-[#290d10] border border-[#c49a5c] font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.2em] text-[#fef0c7] cursor-pointer"
              >
                Deal &amp; Open Table
              </button>
            ) : (
              <div className="w-full py-2.5 text-center border border-[#4a2b2e] bg-[#0b0607] font-['Cinzel',_serif] text-[11px] uppercase tracking-[0.2em] text-[#bfa992]">
                Waiting for Host to Deal...
              </div>
            )}
          </div>
        </div>
      </TableRoot>
    );
  }

  return (
    <TableRoot>
      {header}
      <TableLayout
        watermark="BLACKJACK PAYS 3 TO 2 · DEALER STANDS ON ALL 17"
        bottomRightLayout="stack"
        top={
          <div className="flex flex-col items-center gap-1.5">
            <SeatPlate
              name="The Dealer"
              title="House"
              active={t.phase === 'DEALER'}
              tags={[
                {
                  label:
                    t.dealer.length > 0
                      ? !holeUp && dShown.soft
                        ? 'Shows Ace (1/11)'
                        : 'Total ' + dShown.total + (holeUp ? '' : '+')
                      : 'Stands on 17',
                  tone: 'gold',
                },
              ]}
            />
            <div className="flex gap-2 items-center min-h-[126px]">
              {t.dealer.map((c, i) => (
                <CardView key={'d' + i} card={c || undefined} faceUp={!!c && (i === 0 || holeUp)} size="sm" />
              ))}
            </div>
          </div>
        }
        left={renderSeat(others[0])}
        right={renderSeat(others[1])}
        center={
          <PotPanel
            label="Wager"
            status={statusText}
            amount={potAmount}
            pill={t.phase === 'BETTING' && me && !me.locked && bet > 0 ? 'Left: ' + (me.chips - bet) : me && me.hands.length > 1 ? me.hands.length + ' Hands' : undefined}
            discs={Math.min(12, Math.ceil(potAmount / 5))}
            pulseKey={potAmount}
            pop={t.phase === 'BETTING' ? pop : null}
            line={potLine}
          />
        }
        ledger={<LedgerPanel lines={t.log} />}
        bottomLeft={
          <>
            <StackPlate name="You" chips={me ? me.chips : 0} active={myTurn} />
            <InfoPlate text={totalPlate} />
            <button
              type="button"
              onClick={() => setAutoStand((v) => !v)}
              className={
                "w-full py-1.5 px-2.5 border text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer " +
                (autoStand
                  ? 'bg-amber-950/90 border-amber-400 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.25)]'
                  : 'bg-[#120a0b]/90 border-[#5a3c28] text-[#bfa992] hover:border-[#b08749] hover:text-[#f5e6c8]')
              }
            >
              Auto-Stand: {autoStand ? 'ON' : 'OFF'}
            </button>
          </>
        }
        bottomCenter={
          <>
            {(me ? me.hands : []).map((h, i) => {
              const tt = handTotal(h.cards);
              const isActive = t.phase === 'PLAYER' && me && i === me.active && me.hands.length > 1 && myTurn;
              return (
                <div
                  key={i}
                  className={
                    'flex flex-col items-center gap-1.5 px-2 py-1.5 border ' +
                    (isActive ? 'border-amber-400 bg-amber-950/30' : 'border-transparent') +
                    (t.phase === 'PLAYER' && h.done && me && me.hands.length > 1 ? ' opacity-60' : '')
                  }
                >
                  <div className="text-[10px] uppercase tracking-[0.2em] text-[#bfa992] flex items-center gap-2">
                    {me && me.hands.length > 1 && (
                      <span>
                        Hand {i + 1} · {tt.total}
                      </span>
                    )}
                    <span className="px-1.5 py-0.5 border border-amber-700/80 text-amber-300">
                      {h.wager}
                      {h.doubled ? ' x2' : ''}
                    </span>
                    {h.result && (
                      <span
                        className={
                          'px-1.5 py-0.5 border font-bold ' +
                          ((h.net || 0) > 0
                            ? 'border-emerald-600 text-emerald-300'
                            : (h.net || 0) < 0
                              ? 'border-red-700 text-red-300'
                              : 'border-[#6e5238] text-[#d6c5ad]')
                        }
                      >
                        {h.result}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2 items-center">
                    {h.cards.map((c, ci) => (
                      <CardView key={'p' + i + '-' + ci} card={c} faceUp size={bigCards ? 'lg' : 'sm'} />
                    ))}
                  </div>
                </div>
              );
            })}
          </>
        }
        bottomRight={actions}
      />
      <SuitLegendModal open={showLegend} onClose={() => setShowLegend(false)} game="BLACKJACK" />
    </TableRoot>
  );
}
