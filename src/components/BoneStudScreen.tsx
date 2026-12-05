import React, { useState, useEffect, useCallback, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
import { RitualReliquaryShell, RitualBrassSlider } from './BattleFlankUI';
import type { RealtimeChannel } from '@supabase/supabase-js';
import BlackjackScreen from './BlackjackScreen';
import BlackjackLobby from './BlackjackLobby';
import type { BjConfig } from './blackjackEngine';
import {
  TableRoot,
  TableHeader,
  TableLayout,
  SeatPlate,
  PotPanel,
  LedgerPanel,
  ActionButton,
  StackPlate,
  InfoPlate,
  OccultPokerCardView,
  SuitLegendModal,
  buildOccultDeck,
} from './CardTableUI';
import type { PokerCard, SeatTag } from './CardTableUI';
import {
  BOT_TITLES,
  BOT_BLURBS,
  evaluateHand,
  compareHands,
  decideStudDraw,
  decideStudBet,
} from './studPokerAI';
import type { EvaluatedHand } from './studPokerAI';

export interface BoneStudScreenProps {
  onExit: () => void;
}

// ============================================================================
// 4-SEAT MULTIPLAYER & SIDE-POT ENGINE
// ============================================================================
type ModeKind = 'LOBBY' | 'SOLO' | 'ONLINE';
type HandPhase = 'DEALING' | 'BET_1' | 'DRAW' | 'BET_2' | 'SHOWDOWN' | 'BUSTED';
type SeatIndex = 0 | 1 | 2 | 3;

interface SeatState {
  seat: SeatIndex;
  seated: boolean;
  active: boolean;
  name: string;
  isBot: boolean;
  chips: number;
  hand: PokerCard[];
  drawPile: PokerCard[];
  roundCommitted: number;
  handCommitted: number;
  folded: boolean;
  allIn: boolean;
  actedThisRound: boolean;
  drewThisHand: boolean;
  discardIndices?: number[];
  revealedCardIndices?: number[];
  lastDrawCount?: number;
}

interface TableSnapshot {
  seats: SeatState[];
  pot: number;
  phase: HandPhase;
  turnSeat: SeatIndex;
  currentBet: number;
  showdownBanner: string;
  handNumber?: number;
  dealerSeat?: SeatIndex;
  anteAmount?: number;
  winnerSeats?: SeatIndex[];
}

interface BroadcastPayload {
  type: 'SYNC_TABLE' | 'ACTION' | 'DRAW_DONE' | 'REQUEST_NEXT_HAND' | 'REQUEST_REMATCH' | 'REQUEST_SYNC';
  table?: TableSnapshot;
  actorSeat?: SeatIndex;
  action?: 'CHECK' | 'BET' | 'CALL' | 'ALL_IN' | 'FOLD';
  amount?: number;
  discardIndices?: number[];
  revealedCardIndices?: number[];
  note?: string;
}

const BOT_NAMES = ['The Dealer', 'The Zealot', 'The Hoarder'];

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `BONE-${code}`;
}

function createEmptySeats(): SeatState[] {
  return [0, 1, 2, 3].map((s) => ({
    seat: s as SeatIndex,
    seated: false,
    active: false,
    name: s === 0 ? 'Host' : `Seat ${s + 1}`,
    isBot: false,
    chips: 100,
    hand: [],
    drawPile: [],
    roundCommitted: 0,
    handCommitted: 0,
    folded: false,
    allIn: false,
    actedThisRound: false,
    drewThisHand: false,
  }));
}

function nextEligibleTurnSeat(seats: SeatState[], fromSeat: SeatIndex): SeatIndex | null {
  for (let offset = 1; offset <= 4; offset++) {
    const idx = ((fromSeat + offset) % 4) as SeatIndex;
    const st = seats[idx];
    if (st && st.active && !st.folded && !st.allIn) {
      return idx;
    }
  }
  return null;
}

function isBettingRoundComplete(seats: SeatState[], currentBet: number): boolean {
  const contenders = seats.filter((s) => s.active && !s.folded);
  if (contenders.length <= 1) return true;
  const canAct = contenders.filter((s) => !s.allIn);
  if (canAct.length === 0) return true;
  return canAct.every((s) => s.actedThisRound && s.roundCommitted === currentBet);
}

// Compute side-pot payouts across up to 4 seats
function computeShowdownPayouts(seats: SeatState[]): {
  winnings: number[];
  summary: string;
} {
  const winnings = [0, 0, 0, 0];
  const activeContenders = seats.filter((s) => s.active && !s.folded && s.hand.length === 5);

  if (activeContenders.length === 0) {
    return { winnings, summary: 'Hand concluded.' };
  }
  if (activeContenders.length === 1) {
    const sole = activeContenders[0];
    const totalPot = seats.reduce((acc, s) => acc + s.handCommitted, 0);
    winnings[sole.seat] = totalPot;
    return {
      winnings,
      summary: `${sole.name} ${sole.name === 'You' ? 'claim' : 'claims'} ${totalPot} Bones uncontested!`,
    };
  }

  const evals = new Map<SeatIndex, EvaluatedHand>();
  for (const c of activeContenders) {
    evals.set(c.seat, evaluateHand(c.hand));
  }

  // Distinct positive contribution thresholds build main pot + side pots
  const levels = Array.from(
    new Set(seats.filter((s) => s.handCommitted > 0).map((s) => s.handCommitted))
  ).sort((a, b) => a - b);

  let prevLevel = 0;
  const contestedWinnings = [0, 0, 0, 0];
  let mainWinners: SeatState[] = [];
  let mainBestEval: EvaluatedHand | null = null;

  for (let lIdx = 0; lIdx < levels.length; lIdx++) {
    const lvl = levels[lIdx];
    const slice = lvl - prevLevel;
    prevLevel = lvl;
    if (slice <= 0) continue;

    let slicePot = 0;
    for (const s of seats) {
      if (s.handCommitted >= lvl) slicePot += slice;
      else if (s.handCommitted > lvl - slice) slicePot += s.handCommitted - (lvl - slice);
    }
    if (slicePot <= 0) continue;

    const eligible = activeContenders.filter((c) => c.handCommitted >= lvl);
    if (eligible.length === 0) continue;

    let bestEval = evals.get(eligible[0].seat)!;
    let winners: SeatState[] = [eligible[0]];
    for (let i = 1; i < eligible.length; i++) {
      const cand = eligible[i];
      const candEval = evals.get(cand.seat)!;
      const cmp = compareHands(candEval, bestEval);
      if (cmp > 0) {
        bestEval = candEval;
        winners = [cand];
      } else if (cmp === 0) {
        winners.push(cand);
      }
    }

    const share = Math.floor(slicePot / winners.length);
    const rem = slicePot - share * winners.length;
    winners.forEach((w, idx) => {
      const amt = share + (idx === 0 ? rem : 0);
      winnings[w.seat] += amt;
      if (eligible.length >= 2) {
        contestedWinnings[w.seat] += amt;
      }
    });

    if (!mainBestEval && eligible.length >= 2) {
      mainBestEval = bestEval;
      mainWinners = winners;
    }
  }

  let mainWinnerText = '';
  if (mainBestEval && mainWinners.length > 0) {
    if (mainWinners.length === 1) {
      const w = mainWinners[0];
      mainWinnerText = `${w.name} ${w.name === 'You' ? 'win' : 'wins'} ${contestedWinnings[w.seat]} Bones with ${mainBestEval.name}!`;
    } else {
      const splitTotal = mainWinners.reduce((sum, w) => sum + contestedWinnings[w.seat], 0);
      mainWinnerText = `Split pot of ${splitTotal} Bones (${mainBestEval.name}) between ${mainWinners
        .map((w) => w.name)
        .join(' & ')}!`;
    }
  }

  return {
    winnings,
    summary: mainWinnerText || 'Showdown complete.',
  };
}

export default function BoneStudScreen({ onExit }: BoneStudScreenProps) {
  const [musicVol, setMusicVol] = useState<number>(() => (typeof ChiptuneAudio.musicVolume === 'number' ? ChiptuneAudio.musicVolume : 0.3));
  const [sfxVol, setSfxVol] = useState<number>(() => (typeof ChiptuneAudio.sfxVolume === 'number' ? ChiptuneAudio.sfxVolume : 0.5));
  const [mode, setMode] = useState<ModeKind>('LOBBY');
  const [mySeat, setMySeat] = useState<SeatIndex>(0);
  const [playerName, setPlayerName] = useState<string>(() => {
    try {
      return localStorage.getItem('bone_stud_alias') || '';
    } catch {
      return '';
    }
  });
  const [soloSeatCount, setSoloSeatCount] = useState<2 | 4>(4);
  const [pokerGame, setPokerGame] = useState<'STUD' | 'BLACKJACK'>('STUD');
  const [bjOpen, setBjOpen] = useState<boolean>(false);
  const [bjConfig, setBjConfig] = useState<BjConfig | null>(null);
  const [onlineBotCount, setOnlineBotCount] = useState<0 | 1 | 2>(0);
  const [roomCode, setRoomCode] = useState<string>(() => generateRoomCode());
  const [joinInput, setJoinInput] = useState<string>('');
  const [onlineOccupants, setOnlineOccupants] = useState<
    Array<{ clientId: string; name: string; joinedAt: number }>
  >([]);
  const [connStatus, setConnStatus] = useState<string>('');
  const [confirmExit, setConfirmExit] = useState<boolean>(false);

  // Canonical 4-seat table state
  const [seats, setSeats] = useState<SeatState[]>(() => createEmptySeats());
  const [pot, setPot] = useState<number>(0);
  const [phase, setPhase] = useState<HandPhase>('BET_1');
  const [turnSeat, setTurnSeat] = useState<SeatIndex>(0);
  const [currentBet, setCurrentBet] = useState<number>(0);
  const [showdownBanner, setShowdownBanner] = useState<string>('');
  const [showdownSettled, setShowdownSettled] = useState<boolean>(false);
  const [matchOutcome, setMatchOutcome] = useState<'VICTORY' | 'DEFEAT' | null>(null);
  const [handNumber, setHandNumber] = useState<number>(0);
  const [dealerSeat, setDealerSeat] = useState<SeatIndex>(0);
  const [anteAmount, setAnteAmount] = useState<number>(5);
  const [raisesThisRound, setRaisesThisRound] = useState<number>(0);
  const [winnerSeats, setWinnerSeats] = useState<SeatIndex[]>([]);
  const [stealthMode, setStealthMode] = useState<boolean>(false);
  const [showLegend, setShowLegend] = useState<boolean>(false);
  const [spectatingBots, setSpectatingBots] = useState<boolean>(false);
  const [autoDealSpectator, setAutoDealSpectator] = useState<boolean>(true);

  // Flip & choreography states
  const [myRevealedCount, setMyRevealedCount] = useState<number>(5);
  const [oppRevealedCount, setOppRevealedCount] = useState<number>(0);
  const [flippingDownIndices, setFlippingDownIndices] = useState<number[]>([]);
  const [myFreshIndices, setMyFreshIndices] = useState<number[]>([]);
  const [actingStatusText, setActingStatusText] = useState<string>('');
  const [thinkingSeat, setThinkingSeat] = useState<SeatIndex | null>(null);
  const [seatActions, setSeatActions] = useState<
    Partial<
      Record<
        SeatIndex,
        {
          kind: 'CHECK' | 'CALL' | 'BET' | 'RAISE' | 'ALL_IN' | 'FOLD' | 'DRAW' | 'STAND_PAT';
          label: string;
        }
      >
    >
  >({});
  const [selectedDiscards, setSelectedDiscards] = useState<number[]>([]);
  const [revealAceForDraw, setRevealAceForDraw] = useState<boolean>(false);
  const [tableLog, setTableLog] = useState<string[]>([
    'Four bone piles rest upon the crimson felt.',
  ]);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const clientIdRef = useRef<string>(Math.random().toString(36).slice(2, 10));
  const timersRef = useRef<number[]>([]);
  const latestRef = useRef({
    seats,
    pot,
    phase,
    turnSeat,
    currentBet,
    raisesThisRound,
    spectatingBots,
    showdownBanner,
    mySeat,
    handNumber,
    dealerSeat,
    anteAmount,
    winnerSeats,
  });
  latestRef.current = {
    seats,
    pot,
    phase,
    turnSeat,
    currentBet,
    raisesThisRound,
    spectatingBots,
    showdownBanner,
    mySeat,
    handNumber,
    dealerSeat,
    anteAmount,
    winnerSeats,
  };

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const pushLog = useCallback((line: string) => {
    setTableLog((prev) => [line, ...prev].slice(0, 6));
  }, []);

  useEffect(() => {
    if (phase !== 'SHOWDOWN') {
      setActingStatusText('');
    }
    setThinkingSeat(null);
    if (phase === 'DEALING' || phase === 'DRAW' || phase === 'BET_2') {
      setSeatActions({});
    }
  }, [phase]);

  useEffect(() => {
    return () => {
      clearScheduledTimers();
      try {
        ChiptuneAudio.playMenu(0.9);
      } catch {}
    };
  }, [clearScheduledTimers]);

  useEffect(() => {
    try {
      if (stealthMode) {
        ChiptuneAudio.stop(0.15);
      } else {
        ChiptuneAudio.playParlor(1.1);
      }
    } catch {}
  }, [stealthMode]);

  useEffect(() => {
    const prevTitle = document.title;
    if (stealthMode) {
      document.title = 'Jobs4Blue - Agent Dashboard';
    }
    return () => {
      document.title = prevTitle;
    };
  }, [stealthMode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '?' && (e.target as HTMLElement)?.tagName !== 'INPUT' && !(window as any).__bjOpen) {
        e.preventDefault();
        setShowLegend((prev) => !prev);
        return;
      }
      if (e.key === '`' || e.key === '~') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        e.stopPropagation();
        setStealthMode((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (stealthMode) {
          setStealthMode(false);
          return;
        }
        if ((window as any).__bjOpen) {
          return;
        }
        if (showLegend) {
          setShowLegend(false);
          return;
        }
        if (mode === 'LOBBY') {
          onExit();
        } else {
          setMusicVol(ChiptuneAudio.musicVolume ?? 0.3); setSfxVol(ChiptuneAudio.sfxVolume ?? 0.5); setConfirmExit((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [mode, onExit, stealthMode, showLegend]);

  useEffect(() => {
    return () => {
      if (channelRef.current && supabase) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, []);

  const broadcast = useCallback((payload: BroadcastPayload) => {
    if (channelRef.current) {
      channelRef.current.send({
        type: 'broadcast',
        event: 'poker',
        payload,
      });
    }
  }, []);

  const runStaggeredDealFlip = useCallback(
    (onComplete?: () => void) => {
      setMyRevealedCount(0);
      setOppRevealedCount(0);
      setFlippingDownIndices([]);
      for (let i = 1; i <= 5; i++) {
        schedule(() => {
          setMyRevealedCount(i);
          try {
            playSound('draw');
          } catch {}
          if (i === 5 && onComplete) {
            schedule(onComplete, 200);
          }
        }, i * 125);
      }
    },
    [schedule]
  );

  // ============================================================================
  // DEAL NEW HAND ACROSS ALL ACTIVE SEATS (2..4)
  // ============================================================================
  const dealNewHand = useCallback(
    (baseSeats: SeatState[], broadcastToPeers: boolean, resetMatch = false) => {
      clearScheduledTimers();
      const nextHandNum = resetMatch ? 1 : latestRef.current.handNumber + 1;
      const anteSchedule = [5, 10, 15, 25];
      const nextAnte = anteSchedule[Math.min(anteSchedule.length - 1, Math.floor((nextHandNum - 1) / 4))];

      const fundedSeats = baseSeats.filter((s) => s.active && s.chips >= 1);
      if (fundedSeats.length < 2) {
        setPhase('BUSTED');
        setOppRevealedCount(5);
        setSpectatingBots(false);
        const champion = fundedSeats[0];
        setMatchOutcome(
          champion && champion.seat === latestRef.current.mySeat ? 'VICTORY' : 'DEFEAT'
        );
        setShowdownBanner(
          champion
            ? `${champion.name} ${champion.name === 'You' ? 'stand' : 'stands'} alone with ${champion.chips} Bones!`
            : 'Table chips exhausted.'
        );
        return;
      }

      const prevDealer = resetMatch ? (3 as SeatIndex) : latestRef.current.dealerSeat;
      let nextDealer = prevDealer;
      for (let offset = 1; offset <= 4; offset++) {
        const cand = ((prevDealer + offset) % 4) as SeatIndex;
        if (baseSeats[cand]?.active && baseSeats[cand].chips >= 1) {
          nextDealer = cand;
          break;
        }
      }

      const freshDeck = buildOccultDeck();
      let cursor = 0;
      let nextPot = 0;

      const dealtSeats = baseSeats.map((s) => {
        if (!s.active || s.chips < 1) {
          return {
            ...s,
            active: false,
            hand: [],
            drawPile: [],
            roundCommitted: 0,
            handCommitted: 0,
            folded: true,
            allIn: false,
            actedThisRound: true,
            drewThisHand: true,
            discardIndices: undefined,
            revealedCardIndices: undefined,
            lastDrawCount: undefined,
          };
        }
        const hand = freshDeck.slice(cursor, cursor + 5);
        const drawPile = freshDeck.slice(cursor + 5, cursor + 10);
        cursor += 10;
        const ante = Math.min(s.chips, nextAnte);
        const remChips = s.chips - ante;
        nextPot += ante;
        return {
          ...s,
          chips: remChips,
          hand,
          drawPile,
          discardIndices: undefined,
          revealedCardIndices: undefined,
          lastDrawCount: undefined,
          roundCommitted: 0,
          handCommitted: ante,
          folded: false,
          allIn: remChips === 0,
          actedThisRound: false,
          drewThisHand: false,
        };
      });

      const activeAfterAnte = dealtSeats.filter((s) => s.active && !s.folded);
      const canActAfterAnte = activeAfterAnte.filter((s) => !s.allIn);
      const openingPhase: HandPhase =
        canActAfterAnte.length <= 1 ? (activeAfterAnte.length >= 2 ? 'DRAW' : 'BET_1') : 'BET_1';

      const firstSeat =
        nextEligibleTurnSeat(dealtSeats, nextDealer) ??
        ((dealtSeats.find((s) => s.active && !s.allIn)?.seat ?? 0) as SeatIndex);

      setHandNumber(nextHandNum);
      setDealerSeat(nextDealer);
      setAnteAmount(nextAnte);
      setRaisesThisRound(0);
      setWinnerSeats([]);
      setSeatActions({});
      setThinkingSeat(null);
      setSeats(dealtSeats);
      setPot(nextPot);
      setPhase('DEALING');
      setTurnSeat(firstSeat);
      setCurrentBet(0);
      setSelectedDiscards([]);
      setRevealAceForDraw(false);
      setFlippingDownIndices([]);
      setMyFreshIndices([]);
      setActingStatusText('');
      setShowdownBanner('');
      setShowdownSettled(false);
      setMatchOutcome(null);
      const handNote = `Hand #${nextHandNum} · Dealer: ${dealtSeats[nextDealer]?.name || 'Seat 1'} · ${nextAnte} Bone ante.`;
      pushLog(handNote);

      if (broadcastToPeers) {
        broadcast({
          type: 'SYNC_TABLE',
          table: {
            seats: dealtSeats,
            pot: nextPot,
            phase: openingPhase,
            turnSeat: firstSeat,
            currentBet: 0,
            showdownBanner: '',
            handNumber: nextHandNum,
            dealerSeat: nextDealer,
            anteAmount: nextAnte,
            winnerSeats: [],
          },
          note: handNote,
        });
      }

      const localEliminated = !dealtSeats[latestRef.current.mySeat]?.active;
      if (latestRef.current.spectatingBots || localEliminated) {
        setMyRevealedCount(5);
        setOppRevealedCount(0);
        schedule(() => {
          setPhase(openingPhase);
          if (openingPhase === 'DRAW') {
            pushLog('Ante forced all-in — straight to Draw Phase.');
          }
        }, 280);
      } else {
        runStaggeredDealFlip(() => {
          setPhase(openingPhase);
          if (openingPhase === 'DRAW') {
            pushLog('Ante forced all-in — straight to Draw Phase.');
          }
        });
      }
    },
    [broadcast, clearScheduledTimers, pushLog, runStaggeredDealFlip, schedule]
  );

  // ============================================================================
  // RESOLVE SHOWDOWN WITH SIDE-POTS & SEQUENTIAL CARD REVEAL
  // ============================================================================
  const resolveShowdown = useCallback(
    (finalSeats: SeatState[]) => {
      setShowdownSettled(false);
      setPhase('SHOWDOWN');
      setActingStatusText('Revealing hands...');

      const revealStepMs = latestRef.current.spectatingBots ? 85 : 160;
      const settleDelayMs = latestRef.current.spectatingBots ? 490 : 940;

      for (let i = 1; i <= 5; i++) {
        schedule(() => {
          setOppRevealedCount(i);
          try {
            playSound('draw');
          } catch {}
        }, i * revealStepMs);
      }

      schedule(() => {
        setShowdownSettled(true);
        setActingStatusText('');
        const { winnings, summary } = computeShowdownPayouts(finalSeats);
        const winList = ([0, 1, 2, 3] as SeatIndex[]).filter((idx) => winnings[idx] > 0);
        setWinnerSeats(winList);
        const awardedSeats = finalSeats.map((s) => ({
          ...s,
          chips: s.chips + winnings[s.seat],
        }));
        setSeats(awardedSeats);

        const localSeatIdx = latestRef.current.mySeat;
        const localSeat = awardedSeats[localSeatIdx];
        const survivors = awardedSeats.filter((s) => s.active && s.chips >= 1);

        if (mode === 'SOLO') {
          if (latestRef.current.spectatingBots) {
            if (survivors.length <= 1) {
              const champ = survivors[0];
              setPhase('BUSTED');
              setMatchOutcome('DEFEAT');
              setSpectatingBots(false);
              const champMsg = champ
                ? `Table Champion: ${champ.name} swept the parlor with ${champ.chips} Bones!`
                : 'All bone piles exhausted.';
              setShowdownBanner(champMsg);
              pushLog(champMsg);
              return;
            }
            setShowdownBanner(summary);
            pushLog(summary);
            return;
          }

          if (localSeat && localSeat.chips < 1) {
            setPhase('BUSTED');
            setMatchOutcome('DEFEAT');
            const defeatMsg = 'Your bone pile is exhausted. The house claims your wager.';
            setShowdownBanner(defeatMsg);
            pushLog(defeatMsg);
            try { playSound('defeat'); } catch {}
            return;
          }
          if (survivors.length <= 1 && survivors[0]?.seat === localSeatIdx) {
            setPhase('BUSTED');
            setMatchOutcome('VICTORY');
            const winMsg = `Parlor Cleared! ${localSeat.name} ${localSeat.name === 'You' ? 'sweep' : 'sweeps'} the table with ${localSeat.chips} Bones!`;
            setShowdownBanner(winMsg);
            pushLog(winMsg);
            try { playSound('victory'); } catch {}
            return;
          }
        } else if (mode === 'ONLINE') {
          const humanSurvivors = survivors.filter((s) => !s.isBot);
          if (survivors.length <= 1 || humanSurvivors.length === 0) {
            const champ = survivors[0];
            const didIWin = Boolean(champ && champ.seat === localSeatIdx);
            setPhase('BUSTED');
            setMatchOutcome(didIWin ? 'VICTORY' : 'DEFEAT');
            const endMsg = champ
              ? didIWin
                ? `Victory! You swept the parlor with ${champ.chips} Bones!`
                : `Defeat — ${champ.name} claimed the table with ${champ.chips} Bones.`
              : 'All bone piles exhausted.';
            setShowdownBanner(endMsg);
            pushLog(endMsg);
            try { playSound(didIWin ? 'victory' : 'defeat'); } catch {}
            return;
          }
          if (localSeat && localSeat.chips < 1) {
            setMatchOutcome('DEFEAT');
          }
        }

        setShowdownBanner(summary);
        pushLog(summary);
        try {
          playSound(winnings[localSeatIdx] > 0 ? 'victory' : 'defeat');
        } catch {}
      }, settleDelayMs);
    },
    [mode, pushLog, schedule]
  );

  // ============================================================================
  // APPLY BETTING ACTION (CHECK / BET / CALL / ALL_IN / FOLD)
  // ============================================================================
  const applyBetAction = useCallback(
    (
      actorSeat: SeatIndex,
      action: 'CHECK' | 'BET' | 'CALL' | 'ALL_IN' | 'FOLD',
      betAmount = 10
    ) => {
      const curSeats = latestRef.current.seats;
      const curPot = latestRef.current.pot;
      const curBet = latestRef.current.currentBet;
      const curPhase = latestRef.current.phase;
      const actor = curSeats[actorSeat];
      if (!actor || !actor.active || actor.folded) return;

      const nextSeats = curSeats.map((s) => ({ ...s }));
      const me = nextSeats[actorSeat];
      let nextPot = curPot;
      let nextBet = curBet;

      if (action === 'FOLD') {
        me.folded = true;
        me.actedThisRound = true;
        setSeatActions((prev) => ({
          ...prev,
          [actorSeat]: { kind: 'FOLD', label: '✕ Folded' },
        }));
        pushLog(`${me.name} folded.`);
        try {
          playSound('sacrifice');
        } catch {}
      } else if (action === 'CHECK') {
        me.actedThisRound = true;
        setSeatActions((prev) => ({
          ...prev,
          [actorSeat]: { kind: 'CHECK', label: '✓ Check' },
        }));
        pushLog(`${me.name} checked.`);
      } else if (action === 'CALL') {
        const toCall = Math.max(0, curBet - me.roundCommitted);
        const paid = Math.min(me.chips, toCall);
        me.chips -= paid;
        me.roundCommitted += paid;
        me.handCommitted += paid;
        me.actedThisRound = true;
        if (me.chips === 0) me.allIn = true;
        nextPot += paid;
        setSeatActions((prev) => ({
          ...prev,
          [actorSeat]:
            me.allIn && paid < toCall
              ? { kind: 'ALL_IN', label: `🔥 Call All-In (${paid})` }
              : { kind: 'CALL', label: `🪙 Call ${paid}` },
        }));
        pushLog(
          me.allIn && paid < toCall
            ? `${me.name} called ALL-IN for ${paid} Bones!`
            : `${me.name} called ${paid} Bones.`
        );
        try {
          playSound('bone');
        } catch {}
      } else if (action === 'BET' || action === 'ALL_IN') {
        const desiredTotal =
          action === 'ALL_IN'
            ? me.roundCommitted + me.chips
            : Math.max(curBet + betAmount, me.roundCommitted + betAmount);
        const maxPossibleTotal = me.roundCommitted + me.chips;
        const targetTotal = Math.min(desiredTotal, maxPossibleTotal);
        const added = Math.max(0, targetTotal - me.roundCommitted);
        if (added <= 0) return;

        me.chips -= added;
        me.roundCommitted += added;
        me.handCommitted += added;
        me.actedThisRound = true;
        if (me.chips === 0) me.allIn = true;
        nextPot += added;

        if (me.roundCommitted > nextBet) {
          if (curBet > 0) {
            setRaisesThisRound((r) => r + 1);
          }
          nextBet = me.roundCommitted;
          nextSeats.forEach((s) => {
            if (s.seat !== actorSeat && s.active && !s.folded && !s.allIn) {
              s.actedThisRound = false;
            }
          });
        }

        setSeatActions((prev) => ({
          ...prev,
          [actorSeat]:
            action === 'ALL_IN' || me.allIn
              ? { kind: 'ALL_IN', label: `🔥 All-In (+${added})` }
              : curBet > 0
                ? { kind: 'RAISE', label: `⬆ Raise to ${me.roundCommitted}` }
                : { kind: 'BET', label: `⬆ Bet ${added}` },
        }));
        pushLog(
          action === 'ALL_IN' || me.allIn
            ? `${me.name} shoved ALL-IN (+${added} Bones)!`
            : curBet > 0
              ? `${me.name} raised to ${me.roundCommitted} Bones.`
              : `${me.name} wagered ${added} Bones.`
        );
        try {
          playSound('bone');
        } catch {}
      }

      setSeats(nextSeats);
      setPot(nextPot);
      setCurrentBet(nextBet);
      setActingStatusText('');

      const remaining = nextSeats.filter((s) => s.active && !s.folded);
      if (remaining.length <= 1) {
        schedule(() => resolveShowdown(nextSeats), latestRef.current.spectatingBots ? 240 : 380);
        return;
      }

      if (isBettingRoundComplete(nextSeats, nextBet)) {
        const resetSeats = nextSeats.map((s) => ({
          ...s,
          roundCommitted: 0,
          actedThisRound: false,
        }));
        setSeats(resetSeats);
        setCurrentBet(0);
        setRaisesThisRound(0);

        if (curPhase === 'BET_1') {
          schedule(() => {
            setPhase('DRAW');
            pushLog('Draw Phase: discard up to 3 cards (up to 4 revealing an Ace).');
          }, latestRef.current.spectatingBots ? 260 : 420);
        } else {
          schedule(() => {
            resolveShowdown(resetSeats);
          }, latestRef.current.spectatingBots ? 260 : 420);
        }
      } else {
        const nextSeat = nextEligibleTurnSeat(nextSeats, actorSeat);
        if (nextSeat !== null) {
          setTurnSeat(nextSeat);
        }
      }
    },
    [pushLog, resolveShowdown, schedule]
  );

  // ============================================================================
  // APPLY DRAW PHASE (DETERMINISTIC PER-SEAT DRAW PILE)
  // ============================================================================
  const applyDraw = useCallback(
    (actorSeat: SeatIndex, discardIndices: number[], explicitRevealed?: number[]) => {
      const curActor = latestRef.current.seats[actorSeat];
      const isAce = (rank: number) => rank === 14 || rank === 1;
      const hasAce = Boolean(curActor?.hand?.some((c) => c && isAce(c.rank)));
      const maxDiscard = hasAce ? 4 : 3;

      const cleanIdx = Array.from(new Set(discardIndices))
        .filter((i) => i >= 0 && i < 5)
        .slice(0, maxDiscard);

      const finishSwap = () => {
        const curSeats = latestRef.current.seats;
        const nextSeats = curSeats.map((s) => ({ ...s }));
        const actor = nextSeats[actorSeat];
        if (!actor || !actor.active || actor.folded || actor.drewThisHand) return;

        const discardSet = new Set(cleanIdx);
        const pile = [...actor.drawPile];
        const hand = [...actor.hand];
        for (const idx of cleanIdx) {
          const drawn = pile.shift();
          if (drawn) hand[idx] = drawn;
        }

        const keptAceIndices = hand
          .map((c, idx) => (!discardSet.has(idx) && c && isAce(c.rank) ? idx : -1))
          .filter((idx) => idx >= 0);

        const nextRevealed = Array.from(
          new Set([
            ...(actor.revealedCardIndices || []).filter((idx) => !discardSet.has(idx)),
            ...(explicitRevealed || []).filter((idx) => !discardSet.has(idx)),
            ...(cleanIdx.length === 4 ? keptAceIndices : []),
          ])
        );

        actor.drawPile = pile;
        actor.hand = hand;
        actor.drewThisHand = true;
        actor.discardIndices = cleanIdx;
        actor.lastDrawCount = cleanIdx.length;
        actor.revealedCardIndices = nextRevealed;

        setSeats(nextSeats);

        if (actorSeat === latestRef.current.mySeat && cleanIdx.length > 0) {
          setFlippingDownIndices([]);
          setMyFreshIndices(cleanIdx);
          schedule(() => setMyFreshIndices([]), 1200);
        }

        setSeatActions((prev) => ({
          ...prev,
          [actorSeat]:
            cleanIdx.length === 0
              ? { kind: 'STAND_PAT', label: '✋ Stood Pat' }
              : {
                  kind: 'DRAW',
                  label: `↻ Drew ${cleanIdx.length} Card${cleanIdx.length === 1 ? '' : 's'}`,
                },
        }));
        pushLog(
          cleanIdx.length === 0
            ? `${actor.name} stood pat.`
            : `${actor.name} discarded ${cleanIdx.length} card${cleanIdx.length === 1 ? '' : 's'}.`
        );
        try {
          playSound('draw');
        } catch {}

        const contenders = nextSeats.filter((s) => s.active && !s.folded);
        const allDrew = contenders.every((s) => s.drewThisHand);
        if (allDrew) {
          schedule(() => {
            const canStillBet = contenders.filter((s) => !s.allIn);
            if (canStillBet.length <= 1) {
              resolveShowdown(nextSeats);
            } else {
              const firstBetSeat =
                nextEligibleTurnSeat(nextSeats, latestRef.current.dealerSeat) ??
                canStillBet[0].seat;
              setRaisesThisRound(0);
              setPhase('BET_2');
              setTurnSeat(firstBetSeat);
              setCurrentBet(0);
              pushLog('Final Betting Round.');
            }
          }, latestRef.current.spectatingBots ? 260 : 520);
        }
      };

      if (actorSeat === latestRef.current.mySeat && cleanIdx.length > 0) {
        setFlippingDownIndices(cleanIdx);
        try {
          playSound('bone');
        } catch {}
        schedule(finishSwap, 250);
      } else {
        finishSwap();
      }
    },
    [pushLog, resolveShowdown, schedule]
  );

  // ============================================================================
  // AI BOTS (SOLO OR HOST-AUTHORITATIVE IN ONLINE ROOMS)
  // ============================================================================
  useEffect(() => {
    const canDriveBots = mode === 'SOLO' || (mode === 'ONLINE' && mySeat === 0);
    if (!canDriveBots) return;
    if (phase === 'DEALING' || phase === 'SHOWDOWN' || phase === 'BUSTED') return;

    const BOT_THINK_FLAVOR: Record<string, string[]> = {
      'The Dealer': [
        'The Dealer studies pot odds & draw tells...',
        'The Dealer calculates the equity quietly...',
        'The Dealer taps a single bone against the rail...',
      ],
      'The Zealot': [
        'The Zealot grins wildly over their cards...',
        'The Zealot eyes the pot with reckless hunger...',
        'The Zealot drums impatient fingers on the felt...',
      ],
      'The Hoarder': [
        'The Hoarder counts their bone pile twice...',
        'The Hoarder clutches their stack tightly...',
        'The Hoarder squints distrustfully at the bet...',
      ],
    };

    if (phase === 'DRAW') {
      const humansPending = seats.some(
        (s) => s.active && !s.isBot && !s.folded && !s.drewThisHand
      );
      if (humansPending) return;

      const nextBotToDraw = seats.find(
        (s) => s.active && s.isBot && !s.folded && !s.drewThisHand
      );
      if (!nextBotToDraw) return;

      setThinkingSeat(nextBotToDraw.seat);
      setActingStatusText(`${nextBotToDraw.name} is evaluating draws...`);
      const drawDelay = spectatingBots ? 480 : 1050 + Math.floor(Math.random() * 450);
      const timer = window.setTimeout(() => {
        setThinkingSeat(null);
        setActingStatusText('');
        const { discardIndices, revealedCardIndices } = decideStudDraw(
          nextBotToDraw.hand,
          nextBotToDraw.name
        );

        applyDraw(nextBotToDraw.seat, discardIndices, revealedCardIndices);
        if (mode === 'ONLINE') {
          broadcast({
            type: 'DRAW_DONE',
            actorSeat: nextBotToDraw.seat,
            discardIndices,
            revealedCardIndices,
          });
        }
      }, drawDelay);
      return () => window.clearTimeout(timer);
    }

    if (phase === 'BET_1' || phase === 'BET_2') {
      const actor = seats[turnSeat];
      if (!actor || !actor.active || !actor.isBot || actor.folded || actor.allIn) return;

      const isAce = (rank: number) => rank === 14 || rank === 1;
      const ev = evaluateHand(actor.hand);
      const toCall = Math.max(0, currentBet - actor.roundCommitted);
      const liveOpponents = seats.filter(
        (s) => s.active && !s.folded && s.seat !== actor.seat
      );

      const oppRevealedAce = liveOpponents.some((s) =>
        (s.revealedCardIndices || []).some((rIdx) => {
          const card = s.hand[rIdx];
          return card && isAce(card.rank);
        })
      );
      const bigDrawOpponents = liveOpponents.filter((s) => (s.lastDrawCount ?? 0) >= 3).length;
      const standPatOpponents = liveOpponents.filter(
        (s) => s.drewThisHand && (s.lastDrawCount ?? 0) === 0
      ).length;

      const aggressor = [...liveOpponents].sort(
        (a, b) => b.roundCommitted - a.roundCommitted
      )[0];
      const aggDraw = aggressor?.lastDrawCount ?? 0;
      const aggRevealedAce = Boolean(
        aggressor?.revealedCardIndices?.some((rIdx) => {
          const card = aggressor.hand[rIdx];
          return card && isAce(card.rank);
        })
      );

      const lines = BOT_THINK_FLAVOR[actor.name] || [`${actor.name} weighs the pot...`];
      const tellLine = lines[Math.floor(Math.random() * lines.length)];

      setThinkingSeat(actor.seat);
      setActingStatusText(tellLine);

      const thinkMs = spectatingBots
        ? 450 + Math.floor(Math.random() * 200)
        : toCall > 0 || ev.tier >= 2 || oppRevealedAce
          ? 1250 + Math.floor(Math.random() * 550)
          : 950 + Math.floor(Math.random() * 400);

      const timer = window.setTimeout(() => {
        setThinkingSeat(null);
        setActingStatusText('');
        const { action: chosenAction, amount: chosenAmount } = decideStudBet({
          actorName: actor.name,
          chips: actor.chips,
          roundCommitted: actor.roundCommitted,
          currentBet,
          pot,
          hand: actor.hand,
          evalHand: ev,
          phase,
          standPatOpponents,
          bigDrawOpponents,
          oppRevealedAce,
          aggRevealedAce,
          aggDraw,
          raisesThisRound,
          maxRaisesPerRound: 3,
        });

        applyBetAction(actor.seat, chosenAction, chosenAmount);
        if (mode === 'ONLINE') {
          broadcast({
            type: 'ACTION',
            actorSeat: actor.seat,
            action: chosenAction,
            amount: chosenAmount,
          });
        }
      }, thinkMs);
      return () => window.clearTimeout(timer);
    }
  }, [
    mode,
    mySeat,
    phase,
    seats,
    turnSeat,
    currentBet,
    pot,
    raisesThisRound,
    spectatingBots,
    applyBetAction,
    applyDraw,
    broadcast,
  ]);

  // Spectator Auto-Deal loop when observing bot-only poker after player busts
  useEffect(() => {
    if (mode !== 'SOLO' || !spectatingBots || !autoDealSpectator) return;
    if (phase !== 'SHOWDOWN' || !showdownSettled || actingStatusText) return;
    const funded = seats.filter((s) => s.active && s.chips >= 1);
    if (funded.length < 2) return;
    const timer = window.setTimeout(() => {
      dealNewHand(seats, false);
    }, 1850);
    return () => window.clearTimeout(timer);
  }, [mode, spectatingBots, autoDealSpectator, phase, showdownSettled, actingStatusText, seats, dealNewHand]);

  // ============================================================================
  // SUPABASE REALTIME 4-SEAT ROOM PAIRING
  // ============================================================================
  const connectToRoom = (code: string, isHost: boolean) => {
    if (!supabase) {
      setConnStatus('Supabase keys missing in .env.local — use Solo Table.');
      return;
    }
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    const cleanCode = code.trim().toUpperCase();
    const cleanName = playerName.trim() || (isHost ? 'Host' : 'Traveler');
    try {
      localStorage.setItem('bone_stud_alias', cleanName);
    } catch {}
    setRoomCode(cleanCode);
    setMode('ONLINE');
    setConnStatus(`Tuning ritual channel ${cleanCode}...`);

    const ch = supabase.channel(`bone-stud:${cleanCode}`, {
      config: {
        broadcast: { self: false },
        presence: { key: clientIdRef.current },
      },
    });

    ch.on('presence', { event: 'sync' }, () => {
      const state = ch.presenceState();
      const list: Array<{ clientId: string; name: string; joinedAt: number }> = [];
      for (const [key, metas] of Object.entries(state)) {
        const m = (metas as any[])[0];
        list.push({
          clientId: key,
          name: m?.name || 'Traveler',
          joinedAt: m?.joinedAt || 0,
        });
      }
      list.sort((a, b) => a.joinedAt - b.joinedAt);
      const capped = list.slice(0, 4);
      setOnlineOccupants(capped);

      const idx = capped.findIndex((o) => o.clientId === clientIdRef.current);
      if (idx >= 0 && idx <= 3) {
        setMySeat(idx as SeatIndex);
      }

      if (capped.length < 2) {
        setConnStatus(`Share code ${cleanCode} — awaiting players (${capped.length}/4 seated)...`);
      } else {
        setConnStatus(`${capped.length}/4 players seated at the parlor.`);
        if (!isHost && latestRef.current.seats[0].hand.length === 0) {
          ch.send({ type: 'broadcast', event: 'poker', payload: { type: 'REQUEST_SYNC' } });
        }
      }
    });

    ch.on('broadcast', { event: 'poker' }, ({ payload }: { payload: BroadcastPayload }) => {
      if (!payload) return;
      if (payload.type === 'REQUEST_SYNC' && latestRef.current.mySeat === 0) {
        const cur = latestRef.current;
        if (cur.seats[0].hand.length > 0) {
          broadcast({
            type: 'SYNC_TABLE',
            table: {
              seats: cur.seats,
              pot: cur.pot,
              phase: cur.phase,
              turnSeat: cur.turnSeat,
              currentBet: cur.currentBet,
              showdownBanner: cur.showdownBanner,
            },
          });
        }
      } else if (payload.type === 'SYNC_TABLE' && payload.table) {
        clearScheduledTimers();
        const t = payload.table;
        setSeats(t.seats);
        setPot(t.pot);
        setPhase('DEALING');
        setTurnSeat(t.turnSeat);
        setCurrentBet(t.currentBet);
        if (typeof t.handNumber === 'number') setHandNumber(t.handNumber);
        if (typeof t.dealerSeat === 'number') setDealerSeat(t.dealerSeat);
        if (typeof t.anteAmount === 'number') setAnteAmount(t.anteAmount);
        setWinnerSeats(t.winnerSeats || []);
        setSelectedDiscards([]);
        setFlippingDownIndices([]);
        setMyFreshIndices([]);
        setActingStatusText('');
        setShowdownBanner(t.showdownBanner || '');
        if (t.phase !== 'BUSTED') setMatchOutcome(null);
        if (payload.note) pushLog(payload.note);
        runStaggeredDealFlip(() => setPhase(t.phase === 'DEALING' ? 'BET_1' : t.phase));
      } else if (
        payload.type === 'ACTION' &&
        typeof payload.actorSeat === 'number' &&
        payload.action
      ) {
        applyBetAction(payload.actorSeat, payload.action, payload.amount || 10);
      } else if (payload.type === 'DRAW_DONE' && typeof payload.actorSeat === 'number') {
        applyDraw(
          payload.actorSeat,
          payload.discardIndices || [],
          payload.revealedCardIndices
        );
      } else if (payload.type === 'REQUEST_NEXT_HAND' && latestRef.current.mySeat === 0) {
        dealNewHand(latestRef.current.seats, true);
      } else if (payload.type === 'REQUEST_REMATCH' && latestRef.current.mySeat === 0) {
        const restacked = latestRef.current.seats.map((s) =>
          s.seated ? { ...s, active: true, chips: 100 } : s
        );
        dealNewHand(restacked, true, true);
      }
    });

    ch.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await ch.track({ name: cleanName, joinedAt: Date.now() });
      }
    });

    channelRef.current = ch;
  };

  const startOnlineMatchFromLobby = () => {
    const next = createEmptySeats();
    const humans = onlineOccupants.slice(0, 4);
    humans.forEach((occ, i) => {
      next[i] = {
        ...next[i],
        seated: true,
        active: true,
        name: occ.name,
        isBot: false,
        chips: 100,
      };
    });
    const botsToAdd = Math.min(onlineBotCount, 4 - humans.length);
    for (let b = 0; b < botsToAdd; b++) {
      const slot = humans.length + b;
      next[slot] = {
        ...next[slot],
        seated: true,
        active: true,
        name: BOT_NAMES[b],
        isBot: true,
        chips: 100,
      };
    }
    dealNewHand(next, true, true);
  };

  const startSoloTable = (seatCount: 2 | 4) => {
    setMode('SOLO');
    setMySeat(0);
    setSpectatingBots(false);
    const next = createEmptySeats();
    next[0] = {
      ...next[0],
      seated: true,
      active: true,
      name: playerName.trim() || 'You',
      isBot: false,
      chips: 100,
    };
    for (let i = 1; i < seatCount; i++) {
      next[i] = {
        ...next[i],
        seated: true,
        active: true,
        name: BOT_NAMES[i - 1],
        isBot: true,
        chips: 100,
      };
    }
    dealNewHand(next, false, true);
  };

  const handlePlayerBetAction = (
    action: 'CHECK' | 'BET' | 'CALL' | 'ALL_IN' | 'FOLD',
    amount = 10
  ) => {
    if (turnSeat !== mySeat || phase === 'DEALING') return;
    applyBetAction(mySeat, action, amount);
    if (mode === 'ONLINE') {
      broadcast({ type: 'ACTION', actorSeat: mySeat, action, amount });
    }
  };

  const handlePlayerConfirmDraw = () => {
    const me = seats[mySeat];
    if (phase !== 'DRAW' || !me || me.folded || me.drewThisHand) return;
    const isAceRank = (r: number) => r === 14 || r === 1;
    const myAceIndices = me.hand
      .map((c, i) => (c && isAceRank(c.rank) ? i : -1))
      .filter((i) => i >= 0);
    const picks = [...selectedDiscards];
    const revealedPicks =
      revealAceForDraw || picks.length === 4
        ? myAceIndices.filter((i) => !picks.includes(i))
        : [];
    setSelectedDiscards([]);
    setRevealAceForDraw(false);
    applyDraw(mySeat, picks, revealedPicks);
    if (mode === 'ONLINE') {
      broadcast({
        type: 'DRAW_DONE',
        actorSeat: mySeat,
        discardIndices: picks,
        revealedCardIndices: revealedPicks,
      });
    }
  };

  const handleNextHand = () => {
    if (mode === 'SOLO' || mySeat === 0) {
      dealNewHand(seats, mode === 'ONLINE');
    } else {
      broadcast({ type: 'REQUEST_NEXT_HAND' });
    }
  };

  const handleRematch = () => {
    setSpectatingBots(false);
    const restacked = seats.map((s) =>
      s.seated ? { ...s, active: true, chips: 100 } : s
    );
    if (mode === 'SOLO' || mySeat === 0) {
      dealNewHand(restacked, mode === 'ONLINE', true);
    } else {
      broadcast({ type: 'REQUEST_REMATCH' });
      pushLog('Rematch requested from Host...');
    }
  };

  const handleWatchBots = () => {
    if (mode !== 'SOLO') return;
    setSpectatingBots(true);
    setAutoDealSpectator(true);
    latestRef.current.spectatingBots = true;
    const botContinued = seats.map((s) =>
      s.seat === mySeat
        ? { ...s, active: false, chips: 0, folded: true }
        : { ...s, active: s.chips >= 1 }
    );
    pushLog('Spectating remaining bots play for the table!');
    dealNewHand(botContinued, false, false);
  };

  const returnToParlorLobby = () => {
    clearScheduledTimers();
    if (channelRef.current && supabase) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
    setSpectatingBots(false);
    setSeats(createEmptySeats());
    setOnlineOccupants([]);
    setOnlineBotCount(0);
    setPot(0);
    setCurrentBet(0);
    setRaisesThisRound(0);
    setShowdownBanner('');
    setShowdownSettled(false);
    setMatchOutcome(null);
    setConnStatus('');
    setMode('LOBBY');
  };

  // Relative seat mapping: local player is always bottom; others sit Top, Left, Right
  const myState = seats[mySeat];
  const leftSeat = seats[((mySeat + 1) % 4) as SeatIndex];
  const topSeat = seats[((mySeat + 2) % 4) as SeatIndex];
  const rightSeat = seats[((mySeat + 3) % 4) as SeatIndex];

  const toCall = myState ? Math.max(0, currentBet - myState.roundCommitted) : 0;
  const myEval =
    myState && myState.active && myState.hand.length === 5 && myRevealedCount >= 5
      ? evaluateHand(myState.hand)
      : null;
  const activeHandStarted =
    seats.some((s) => s.active && s.hand.length === 5) ||
    (mode !== 'LOBBY' && (phase === 'BUSTED' || spectatingBots));
  const fundedBotCount = seats.filter((s) => s.isBot && s.chips >= 1).length;

  const ACTION_BADGE_STYLES: Record<
    'CHECK' | 'CALL' | 'BET' | 'RAISE' | 'ALL_IN' | 'FOLD' | 'DRAW' | 'STAND_PAT',
    string
  > = {
    CHECK: 'bg-stone-900/95 border-stone-400 text-stone-100',
    CALL: 'bg-amber-950/95 border-amber-400 text-amber-200',
    BET: 'bg-[#361316]/95 border-amber-300 text-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.3)]',
    RAISE: 'bg-[#451317]/95 border-amber-300 text-amber-100 shadow-[0_0_14px_rgba(251,191,36,0.4)]',
    ALL_IN: 'bg-red-950/95 border-red-400 text-red-100 shadow-[0_0_16px_rgba(239,68,68,0.5)]',
    FOLD: 'bg-stone-950/95 border-stone-600 text-stone-400',
    DRAW: 'bg-[#1b1224]/95 border-purple-400/80 text-purple-200',
    STAND_PAT: 'bg-[#121c18]/95 border-emerald-400/80 text-emerald-200',
  };

  const renderOpponentSeat = (seatObj: SeatState, position: 'TOP' | 'LEFT' | 'RIGHT') => {
    if (!seatObj || (!seatObj.active && !(spectatingBots && seatObj.seated && seatObj.isBot))) return null;
    const isOut = !seatObj.active || (seatObj.chips < 1 && !seatObj.allIn && seatObj.hand.length === 0);
    const isTurn =
      !isOut &&
      (((phase === 'BET_1' || phase === 'BET_2') && turnSeat === seatObj.seat) ||
        (phase === 'DRAW' && !seatObj.folded && !seatObj.drewThisHand && thinkingSeat === seatObj.seat));
    const isThinking = thinkingSeat === seatObj.seat;
    const isOnlineWaiting =
      mode === 'ONLINE' &&
      !seatObj.isBot &&
      ((phase === 'BET_1' || phase === 'BET_2') && turnSeat === seatObj.seat);
    const isReveal = (phase === 'SHOWDOWN' || phase === 'BUSTED') && !seatObj.folded && seatObj.hand.length === 5;
    const isDealer = dealerSeat === seatObj.seat;
    const isWinner = winnerSeats.includes(seatObj.seat) && (phase === 'SHOWDOWN' || phase === 'BUSTED');
    const lastAction = seatActions[seatObj.seat];
    const seatEval =
      isReveal && oppRevealedCount >= 5 && seatObj.hand.length === 5
        ? evaluateHand(seatObj.hand)
        : null;

    const tags: SeatTag[] = [];
    if (isOut) tags.push({ label: 'ELIMINATED', tone: 'stone' });
    else {
      if (seatObj.roundCommitted > 0 && (phase === 'BET_1' || phase === 'BET_2')) {
        tags.push({ label: `In: ${seatObj.roundCommitted}`, tone: 'gold' });
      }
      if (seatObj.allIn) tags.push({ label: 'ALL-IN', tone: 'red' });
      if (seatObj.folded) tags.push({ label: 'FOLD', tone: 'stone' });
      if (seatEval) tags.push({ label: seatEval.name, tone: isWinner ? 'gold' : 'red' });
    }

    return (
      <div
        className={`relative flex flex-col items-center gap-1.5 transition-all ${
          seatObj.folded || isOut ? 'opacity-50' : ''
        }`}
      >
        <SeatPlate
          name={seatObj.name}
          title={seatObj.isBot ? BOT_TITLES[seatObj.name] : undefined}
          chips={seatObj.chips}
          isDealer={isDealer && !isOut}
          active={isTurn}
          winner={isWinner}
          dim={seatObj.folded || isOut}
          tags={tags}
        />

        {!isOut && (
          <div className="relative flex flex-col items-center">
            {(isThinking || isOnlineWaiting || lastAction) && !isReveal && (
              <div className="mb-1 z-20 flex items-center justify-center">
                {isThinking || isOnlineWaiting ? (
                  <span className="px-2.5 py-0.5 bg-[#1a0d0e]/95 border border-amber-400 text-[11px] font-['Cinzel',_serif] font-black uppercase tracking-wider text-amber-200 shadow-[0_4px_14px_rgba(0,0,0,0.9)] flex items-center gap-1.5 animate-pulse">
                    <span>⏳</span>
                    <span>{isThinking ? 'Thinking…' : 'Acting…'}</span>
                  </span>
                ) : lastAction ? (
                  <span
                    className={`px-2.5 py-0.5 border text-[11px] font-['Cinzel',_serif] font-black uppercase tracking-wider shadow-[0_4px_14px_rgba(0,0,0,0.9)] ${ACTION_BADGE_STYLES[lastAction.kind]}`}
                  >
                    {lastAction.label}
                  </span>
                ) : null}
              </div>
            )}

            <div className={`flex items-center justify-center ${position === 'TOP' ? 'gap-2' : '-space-x-2.5'}`}>
              {seatObj.hand.map((card, i) => (
                <OccultPokerCardView
                  key={`seat-${seatObj.seat}-${card.id}-${i}`}
                  card={card}
                  faceUp={isReveal && i < oppRevealedCount}
                  isFresh={isWinner}
                  isFolded={seatObj.folded}
                  dealDelayMs={i * 65}
                  size={position === 'TOP' ? 'sm' : 'xs'}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  if (stealthMode) {
    const todayStr = new Date().toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
    });
    const mainRows = [
      {
        client: 'Raritan Twp, Hunterdon County, NJ',
        customer: 'Valiant Energy Service',
        job: '28283',
        date: todayStr,
        times: '800-1700',
        address: '412 Old York Rd',
        desc: 'Traffic Control - Replacing Poles & Electrical Equipment',
        signups: 0,
        needed: 1,
        immed: 'No',
        awarded: `${todayStr} 12:52:35 PM`,
        selected: true,
      },
      {
        client: 'Rahway, NJ',
        customer: 'Verizon',
        job: '6283',
        date: todayStr,
        times: '700-1500',
        address: '1180 St Georges Ave',
        desc: 'Traffic Control - Manhole Work',
        signups: 5,
        needed: 2,
        immed: 'No',
        awarded: `${todayStr} 12:59:28 PM`,
      },
      {
        client: 'Bradley Beach, NJ',
        customer: 'JCP&L- Long Branch',
        job: '4867',
        date: todayStr,
        times: '800-1400',
        address: '604 Main St',
        desc: 'Traffic Control - Replace pole and OH transformer',
        signups: 0,
        needed: 1,
        immed: 'No',
        awarded: `${todayStr} 1:00:00 PM`,
      },
      {
        client: 'Bradley Beach, NJ',
        customer: 'Fernandes Construction Inc.',
        job: '4868',
        date: todayStr,
        times: '730-1700',
        address: '215 Ocean Park Ave',
        desc: 'Traffic Control',
        signups: 0,
        needed: 3,
        immed: 'No',
        awarded: `${todayStr} 1:00:00 PM`,
      },
      {
        client: 'Roselle Park, Union County, NJ',
        customer: 'Lantier Construction',
        job: '10017',
        date: todayStr,
        times: '700-1700',
        address: '309 Westfield Ave E',
        desc: 'Traffic Control',
        signups: 3,
        needed: 1,
        immed: 'No',
        awarded: `${todayStr} 1:00:00 PM`,
      },
      {
        client: 'Roselle Park, Union County, NJ',
        customer: 'Crossroads Paving Company',
        job: '10018',
        date: todayStr,
        times: '700-1700',
        address: '142 Chestnut St',
        desc: 'Traffic Control - TOWN JOB ** UPDATED LOCATION: Chestnut St / Colfax Ave *** as of 11/18 @ 3PM',
        signups: 2,
        needed: 1,
        immed: 'No',
        awarded: `${todayStr} 1:00:00 PM`,
      },
      {
        client: 'Plainville, CT',
        customer: 'Kovacs Construction',
        job: '11777',
        date: todayStr,
        times: '700-1500',
        address: '88 New Britain Ave',
        desc: 'Traffic Control - Unloading Concrete Pump Station',
        signups: 1,
        needed: 1,
        immed: 'No',
        awarded: `${todayStr} 1:04:49 PM`,
      },
      {
        client: 'Cranford, NJ',
        customer: 'Frank Galbraith & Son',
        job: '25475',
        date: todayStr,
        times: '1500-1900',
        address: '510 South Ave E',
        desc: 'EMERGENCY Traffic Control - Curb Box Replacement',
        signups: 0,
        needed: 1,
        immed: 'No',
        awarded: `${todayStr} 1:06:08 PM`,
      },
      {
        client: 'Byram, NJ',
        customer: 'Gray Supply',
        job: '439',
        date: todayStr,
        times: '1900-500',
        address: '19 Route 206 N',
        desc: 'Traffic Control OVERNIGHT - GAS INSTALLATION',
        signups: 0,
        needed: 1,
        immed: 'No',
        awarded: `${todayStr} 1:07:40 PM`,
      },
    ];

    const transferRows = [
      {
        client: 'Carneys Point, NJ',
        customer: 'Atlantic City Electric',
        job: '424',
        date: todayStr,
        times: '800-1700',
        address: 'North Stumpy Rd/NJ-48',
        desc: 'Traffic Control',
        agency: 'Pennsville',
        needed: 1,
        awarded: `${todayStr} 1:01:00 PM`,
      },
      {
        client: 'Pohatcong, NJ',
        customer: 'NPK',
        job: '1516',
        date: todayStr,
        times: '800-1400',
        address: '105 County Rd 639, Bloomsbury',
        desc: 'Traffic Control - 1 Lane Closure to load Matting in JCPL Right of way',
        agency: 'Hackettstown',
        needed: 1,
        awarded: `${todayStr} 1:45:00 PM`,
      },
      {
        client: 'Pohatcong, NJ',
        customer: 'CRJ Contracting Corp.',
        job: '1517',
        date: todayStr,
        times: '1100-1500',
        address: '1401 Chestnut St',
        desc: 'Traffic control - water main project - 1 OFFICER NEEDED 1 FULL SHIFT AND 1 OFFICER 1100-1500',
        agency: 'Hackettstown',
        needed: 1,
        awarded: `${todayStr} 1:45:00 PM`,
      },
      {
        client: 'Pohatcong, NJ',
        customer: 'CRJ Contracting Corp.',
        job: '1521',
        date: todayStr,
        times: '700-1500',
        address: '1401 Chestnut St',
        desc: 'Traffic control - water main project OFFICER NEEDED 1 FULL SHIFT AND 1 OFFICER 1100-1500',
        agency: 'Hackettstown',
        needed: 1,
        awarded: `${todayStr} 1:45:00 PM`,
      },
      {
        client: 'Pohatcong, NJ',
        customer: 'CRJ Contracting Corp.',
        job: '1509',
        date: todayStr,
        times: '700-1500',
        address: '1401 Chestnut St Phillipsburg',
        desc: 'Traffic control - water main project',
        agency: 'Hackettstown',
        needed: 1,
        awarded: `${todayStr} 1:45:00 PM`,
      },
    ];

    const mainCols = [
      'Client',
      'Customer',
      'Job #',
      'Date',
      'Times',
      'Address',
      'Description',
      'Signups',
      'Needed',
      'Immed Award',
      'Award Date/Time',
    ];

    const transferCols = [
      'Client',
      'Customer',
      'Job #',
      'Date',
      'Times',
      'Address',
      'Description',
      'Transfer Agency',
      'Needed',
      'Award Date/Time',
    ];

    return (
      <div
        style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}
        className="relative w-full h-full bg-white text-[#222222] overflow-auto select-text flex flex-col"
      >
        <div className="px-3 py-2 bg-white flex items-center justify-between shrink-0">
          <div className="flex items-baseline gap-1.5">
            <div className="flex items-center font-black tracking-tighter text-[22px] leading-none">
              <span className="text-[#004b8d]">JOBS</span>
              <span className="mx-0.5 px-1 py-0.5 bg-[#f59e0b] text-white text-[19px] leading-none rounded-[1px]">
                4
              </span>
              <span className="text-[#004b8d]">BLUE</span>
            </div>
            <span className="text-[7.5px] font-bold tracking-[0.08em] text-[#4b5563] uppercase">
              MANAGED SERVICES FOR EXTRA DUTY
            </span>
          </div>
        </div>

        <div className="px-4 py-2 bg-[#1c2126] text-white text-[11px] flex items-center justify-between shrink-0">
          <span className="font-normal">Agent Dashboard</span>
          <button
            type="button"
            onClick={() => setStealthMode(false)}
            className="text-white hover:underline cursor-pointer bg-transparent border-0 p-0 text-[11px]"
          >
            Logout
          </button>
        </div>

        <div className="px-3 pt-2.5 pb-2 bg-white flex flex-wrap items-center gap-4 shrink-0">
          <div className="flex flex-col gap-1">
            <div className="text-[11px] text-[#333333] text-center">Select Dates</div>
            <div className="flex items-center gap-1">
              <input
                type="text"
                readOnly
                value={todayStr}
                className="w-[74px] px-1.5 py-0.5 border border-[#b8b8b8] text-[10.5px] text-[#222222] bg-white"
              />
              <span className="px-1 py-0.5 border border-[#b8b8b8] bg-[#f3f3f3] text-[9px] text-[#555555]">
                📅
              </span>
              <input
                type="text"
                readOnly
                value={todayStr}
                className="w-[74px] px-1.5 py-0.5 border border-[#b8b8b8] text-[10.5px] text-[#222222] bg-white"
              />
              <span className="px-1 py-0.5 border border-[#b8b8b8] bg-[#f3f3f3] text-[9px] text-[#555555]">
                📅
              </span>
            </div>
            <select
              aria-label="Filter Preset"
              className="w-full px-1 py-0.5 border border-[#93c5fd] text-[10.5px] bg-white text-[#222222]"
            >
              <option value=""></option>
              <option value="all">All Active Shifts</option>
            </select>
          </div>

          <button
            type="button"
            className="px-7 py-2 bg-[#f8f8f8] hover:bg-[#eeeeee] border border-[#cccccc] text-[11px] font-bold text-[#111111] shadow-[0_1px_1px_rgba(0,0,0,0.06)]"
          >
            Clients (All)
          </button>

          <button
            type="button"
            className="px-7 py-2 bg-gradient-to-b from-[#f9f9f9] to-[#e9e9e9] hover:from-[#f0f0f0] hover:to-[#e0e0e0] border border-[#bdbdbd] text-[11px] text-[#222222] shadow-[0_1px_1px_rgba(0,0,0,0.08)]"
          >
            Search
          </button>

          <button
            type="button"
            onClick={() => setStealthMode(false)}
            title="Return to Table (~ or ESC)"
            className="px-6 py-2 bg-[#f8f8f8] hover:bg-[#eeeeee] border border-[#cccccc] text-[11px] font-bold text-[#111111] shadow-[0_1px_1px_rgba(0,0,0,0.06)] cursor-pointer"
          >
            Exit Award Mode
          </button>
        </div>

        <div className="px-2">
          <div className="border border-[#c5c9ce] overflow-x-auto">
            <table className="w-full border-collapse text-[10.5px] leading-tight">
              <thead>
                <tr className="bg-[#004b8d] text-white text-left">
                  {mainCols.map((col) => (
                    <th
                      key={col}
                      className="px-2 py-1.5 font-bold border-r border-[#0a5ca3] last:border-r-0 whitespace-nowrap"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
                <tr className="bg-[#dcdfe3] border-b border-[#b8bdc4]">
                  {mainCols.map((col) => (
                    <th key={`filter-${col}`} className="px-1.5 py-1 border-r border-[#c5c9ce] last:border-r-0">
                      <input
                        type="text"
                        aria-label={`Filter ${col}`}
                        className="w-full max-w-[78px] h-[18px] px-1 bg-white border border-[#b4b9c0] text-[10px] text-[#222222]"
                      />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {mainRows.map((row) => (
                  <tr
                    key={row.job}
                    className={
                      row.selected
                        ? 'bg-[#73808c] text-[#11161b] border-b border-[#b8bdc4]'
                        : 'bg-white hover:bg-[#f1f5f9] text-[#222222] border-b border-[#e5e7eb]'
                    }
                  >
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.client}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.customer}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.job}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.date}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.times}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.address}</td>
                    <td className="px-2 py-1.5 max-w-[230px]">{row.desc}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.signups}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.needed}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.immed}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.awarded}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-2 mt-6 pb-4">
          <div className="text-center font-bold text-[12.5px] text-[#111111] mb-1">
            Open Transfers
          </div>
          <div className="border border-[#c5c9ce] overflow-x-auto">
            <table className="w-full border-collapse text-[10.5px] leading-tight">
              <thead>
                <tr className="bg-[#004b8d] text-white text-left">
                  {transferCols.map((col) => (
                    <th
                      key={col}
                      className="px-2 py-1.5 font-bold border-r border-[#0a5ca3] last:border-r-0 whitespace-nowrap"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
                <tr className="bg-[#dcdfe3] border-b border-[#b8bdc4]">
                  {transferCols.map((col) => (
                    <th key={`tr-filter-${col}`} className="px-1.5 py-1 border-r border-[#c5c9ce] last:border-r-0">
                      <input
                        type="text"
                        aria-label={`Filter Transfer ${col}`}
                        className="w-full max-w-[78px] h-[18px] px-1 bg-white border border-[#b4b9c0] text-[10px] text-[#222222]"
                      />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {transferRows.map((row) => (
                  <tr
                    key={row.job}
                    className="bg-white hover:bg-[#f1f5f9] text-[#222222] border-b border-[#e5e7eb]"
                  >
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.client}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.customer}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.job}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.date}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.times}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">
                      <span className="underline text-[#111111]">{row.address}</span>
                    </td>
                    <td className="px-2 py-1.5 max-w-[260px]">{row.desc}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.agency}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.needed}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap">{row.awarded}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  const tableStatusText =
    phase === 'DEALING'
      ? 'Dealing'
      : phase === 'BET_1'
        ? 'Opening Wagers'
        : phase === 'DRAW'
          ? 'Draw Phase'
          : phase === 'BET_2'
            ? 'Final Wagers'
            : phase === 'BUSTED'
              ? 'Match Complete'
              : 'Showdown';

  const centerLine: React.ReactNode = showdownBanner ? (
    <span className="text-amber-300">{showdownBanner}</span>
  ) : actingStatusText ? (
    <span className="text-red-300 animate-pulse">{actingStatusText}</span>
  ) : phase === 'DEALING' ? (
    'Dealing cards onto the baize...'
  ) : spectatingBots ? (
    `Spectating AI showdown — Hand #${handNumber}`
  ) : phase === 'DRAW' ? (
    myState?.folded ? (
      'You folded this hand.'
    ) : myState?.drewThisHand ? (
      'Awaiting other seats to draw...'
    ) : (
      'Click up to 4 cards (Ace reveals face-up) to discard & redraw'
    )
  ) : turnSeat === mySeat ? (
    toCall > 0 ? (
      `Your Turn — ${toCall} Bones to Call`
    ) : (
      'Your Turn — Check, Wager, or Shove All-In'
    )
  ) : (
    `Awaiting ${seats[turnSeat]?.name || 'rival'}...`
  );

  const pokerActions: React.ReactNode = (() => {
    if (spectatingBots) {
      return (
        <>
          <ActionButton
            label={phase === 'SHOWDOWN' && showdownSettled ? 'Deal Next Bot Hand' : `Bots Playing (${tableStatusText})`}
            tone="pot"
            wide
            disabled={phase !== 'SHOWDOWN' || !showdownSettled || Boolean(actingStatusText)}
            onClick={handleNextHand}
          />
          <ActionButton
            label={autoDealSpectator ? 'Auto-Deal: ON' : 'Auto-Deal: OFF'}
            tone={autoDealSpectator ? 'call' : 'neutral'}
            compact
            onClick={() => setAutoDealSpectator((v) => !v)}
          />
          <ActionButton label="Replay (100)" tone="bet" compact onClick={handleRematch} />
          <ActionButton label="Lobby" tone="fold" wide compact onClick={returnToParlorLobby} />
        </>
      );
    }

    if (
      (phase === 'BET_1' || phase === 'BET_2') &&
      myState &&
      turnSeat === mySeat &&
      !myState.folded &&
      !myState.allIn &&
      !actingStatusText
    ) {
      const halfPotAmt = Math.max(10, Math.round(pot / 2 / 5) * 5);
      const fullPotAmt = Math.max(20, Math.round(pot / 5) * 5);
      return (
        <>
          {toCall === 0 ? (
            <ActionButton label="Check" tone="neutral" onClick={() => handlePlayerBetAction('CHECK')} />
          ) : (
            <ActionButton
              label={`Call ${Math.min(myState.chips, toCall)}`}
              tone="call"
              onClick={() => handlePlayerBetAction('CALL')}
            />
          )}
          {myState.chips > toCall + 10 && (
            <ActionButton
              label={toCall > 0 ? 'Raise +10' : 'Bet +10'}
              tone="bet"
              onClick={() => handlePlayerBetAction('BET', 10)}
            />
          )}
          {halfPotAmt > 10 && myState.chips > toCall + halfPotAmt && (
            <ActionButton
              label={`½ Pot (+${halfPotAmt})`}
              tone="bet"
              onClick={() => handlePlayerBetAction('BET', halfPotAmt)}
            />
          )}
          {fullPotAmt > halfPotAmt && myState.chips > toCall + fullPotAmt && (
            <ActionButton
              label={`Pot (+${fullPotAmt})`}
              tone="pot"
              onClick={() => handlePlayerBetAction('BET', fullPotAmt)}
            />
          )}
          {myState.chips > 0 && (
            <ActionButton
              label={`All-In (${myState.chips})`}
              tone="allin"
              onClick={() => handlePlayerBetAction('ALL_IN')}
            />
          )}
          <ActionButton label="Fold" tone="fold" onClick={() => handlePlayerBetAction('FOLD')} />
        </>
      );
    }

    if (phase === 'DRAW' && myState && !myState.folded && !myState.drewThisHand && !actingStatusText) {
      const hasAceInHand = myState.hand.some((c) => c && (c.rank === 14 || c.rank === 1));
      return (
        <>
          {hasAceInHand && (
            <ActionButton
              label={
                revealAceForDraw || selectedDiscards.length === 4
                  ? '✦ Ace Revealed (Draw ≤4)'
                  : 'Reveal Ace (Unlock 4-Draw)'
              }
              tone={revealAceForDraw || selectedDiscards.length === 4 ? 'call' : 'neutral'}
              wide
              compact
              onClick={() => setRevealAceForDraw((v) => !v)}
            />
          )}
          <ActionButton
            label={
              selectedDiscards.length === 0
                ? 'Stand Pat (Keep 5)'
                : `Discard & Draw ${selectedDiscards.length}`
            }
            tone="pot"
            wide
            onClick={handlePlayerConfirmDraw}
          />
        </>
      );
    }

    if (phase === 'SHOWDOWN' && showdownSettled && !actingStatusText && !(mode === 'ONLINE' && myState && myState.chips < 1)) {
      return (
        <ActionButton
          label={`Deal Next Hand (Ante ${[5, 10, 15, 25][Math.min(3, Math.floor(handNumber / 4))]})`}
          tone="pot"
          wide
          onClick={handleNextHand}
        />
      );
    }

    if (phase === 'SHOWDOWN' && showdownSettled && mode === 'ONLINE' && myState && myState.chips < 1 && !actingStatusText) {
      return (
        <>
          <ActionButton label="Eliminated (0 Bones)" tone="fold" wide disabled onClick={() => {}} />
          <ActionButton label="Parlor Lobby" tone="bet" wide onClick={returnToParlorLobby} />
        </>
      );
    }

    if (phase === 'BUSTED') {
      return (
        <>
          <ActionButton
            label={
              matchOutcome === 'VICTORY'
                ? '◆ Parlor Victory ◆'
                : fundedBotCount === 1 && !myState?.active
                  ? '◆ Bot Championship Settled ◆'
                  : '☠ Out of Bones'
            }
            tone={matchOutcome === 'VICTORY' ? 'pot' : 'fold'}
            wide
            disabled
            compact
            onClick={() => {}}
          />
          {mode === 'SOLO' && fundedBotCount >= 2 && (
            <ActionButton
              label={`Watch Bots Finish (${fundedBotCount} left)`}
              tone="call"
              wide
              compact
              onClick={handleWatchBots}
            />
          )}
          <ActionButton
            label={mode === 'ONLINE' && mySeat !== 0 ? 'Rematch' : 'Replay (100)'}
            tone="pot"
            compact
            onClick={handleRematch}
          />
          <ActionButton label="Lobby" tone="neutral" compact onClick={returnToParlorLobby} />
        </>
      );
    }

    return null;
  })();

  return (
    <TableRoot>
      <TableHeader
        kicker="Secret Parlor · 5-Card Draw"
        title="Bone Stud"
        pill={
          mode !== 'LOBBY' && handNumber > 0
            ? `Hand #${handNumber} · Ante ${anteAmount}`
            : undefined
        }
        extraControls={
          <>
            {spectatingBots && (
              <span className="px-2.5 py-1 bg-red-950/90 border border-red-500/80 text-[11px] font-bold uppercase tracking-wider text-red-200">
                Spectator Cam
              </span>
            )}
            {mode === 'ONLINE' && (
              <div className="px-3 py-1 bg-[#160c0e] border border-[#7c5c3e] text-xs text-[#f4d78b]">
                Room: <span className="font-bold tracking-widest">{roomCode}</span> ·{' '}
                {onlineOccupants.length}/4 Seated
              </div>
            )}
          </>
        }
        onOpenLegend={() => setShowLegend(true)}
        onAgentView={() => setStealthMode(true)}
        onExit={() => {
          if (mode === 'LOBBY') {
            onExit();
          } else {
            setMusicVol(ChiptuneAudio.musicVolume ?? 0.3);
            setSfxVol(ChiptuneAudio.sfxVolume ?? 0.5);
            setConfirmExit(true);
          }
        }}
        exitLabel="Altar [ESC]"
      />

      {bjOpen && (
        <div className="fixed inset-0 z-[60]">
          <BlackjackScreen
            onExit={() => setBjOpen(false)}
            onAgentView={() => setStealthMode(true)}
            config={bjConfig}
            CardView={OccultPokerCardView}
            buildDeck={buildOccultDeck}
          />
        </div>
      )}

      {mode === 'LOBBY' && (
        <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center p-6 overflow-y-auto">
          <RitualReliquaryShell variant="crimson" className="w-full max-w-3xl p-6">
            <div className="relative z-10 text-center">
              <div className="text-[10px] font-['Cinzel',_serif] uppercase tracking-[0.3em] text-[#e2be7d]">
                ◆ Hidden Back-Room Parlor ◆
              </div>
              <h3 className="font-['Cinzel',_serif] text-2xl font-black uppercase tracking-[0.2em] text-[#f5e6c8] mt-1">
                Wager Your Bones
              </h3>

              <div className="mt-4 flex justify-center gap-2">
                {([['STUD', 'Bone Stud'], ['BLACKJACK', 'Blackjack']] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPokerGame(id)}
                    className={
                      "px-5 py-1.5 border font-['Cinzel',_serif] text-[11px] font-bold uppercase tracking-[0.18em] cursor-pointer " +
                      (pokerGame === id
                        ? 'bg-amber-950/80 border-amber-400 text-amber-200'
                        : 'bg-[#0b0607] border-[#4a2b2e] text-[#bfa992]')
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>

              {pokerGame === 'BLACKJACK' && (
                <BlackjackLobby
                  onStart={(c: BjConfig) => {
                    setBjConfig(c);
                    setBjOpen(true);
                  }}
                />
              )}

              <div className={'mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left ' + (pokerGame === 'BLACKJACK' ? 'hidden' : '')}>
                {/* Solo Table */}
                <div className="p-4 bg-[#120a0b]/92 border border-[#6e5238]/85 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.2em] text-amber-300">
                        Solo Table
                      </span>
                      <span className="text-[9px] px-1.5 py-0.5 border border-amber-700/80 bg-amber-950/40 text-amber-200 font-bold">
                        Fool Wild
                      </span>
                    </div>
                    <div className="font-['Cinzel',_serif] text-sm font-black text-[#f5e6c8] mt-0.5">
                      Face The Parlor House
                    </div>
                    <p className="text-[10.5px] text-[#bfa992] mt-1.5 leading-relaxed">
                      5-Card Draw Stud. Discard up to 3 (or 4 revealing an Ace). Watch bots battle if you bust out!
                    </p>

                    <div className="mt-3 flex gap-2">
                      {([2, 4] as const).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setSoloSeatCount(cnt)}
                          className={`flex-1 py-1.5 border text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-wider cursor-pointer ${
                            soloSeatCount === cnt
                              ? 'bg-amber-950/80 border-amber-400 text-amber-200'
                              : 'bg-[#0b0607] border-[#4a2b2e] text-[#bfa992]'
                          }`}
                        >
                          {cnt === 2 ? '1v1 Heads-Up' : '4-Seat Table'}
                        </button>
                      ))}
                    </div>

                    <div className="mt-2.5 space-y-1">
                      {(soloSeatCount === 2 ? BOT_NAMES.slice(0, 1) : BOT_NAMES).map((bn) => (
                        <div key={bn} className="px-2 py-1 bg-[#0a0607] border border-[#3d2527] text-[10px]">
                          <div className="flex items-center justify-between text-[#fef0c7] font-bold">
                            <span className="font-['Cinzel',_serif]">{bn}</span>
                            <span className="text-[9px] uppercase text-amber-300">{BOT_TITLES[bn]}</span>
                          </div>
                          <div className="text-[9px] text-[#a89485]">{BOT_BLURBS[bn]}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startSoloTable(soloSeatCount)}
                    className="mt-4 w-full py-2.5 bg-gradient-to-b from-[#3b1517] to-[#1d090b] hover:from-[#4f1c1f] hover:to-[#290d10] border border-[#c49a5c] font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.18em] text-[#fef0c7] cursor-pointer"
                  >
                    Sit at {soloSeatCount}-Seat Table
                  </button>
                </div>

                {/* Online 2-4 Player Room */}
                <div className="p-4 bg-[#12090a]/92 border border-red-900/80 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-[0.2em] text-red-400">
                        2–4 Player Link
                      </span>
                      <span
                        className={`text-[9px] px-1.5 py-0.5 border ${
                          isSupabaseConfigured
                            ? 'border-emerald-600/80 text-emerald-300 bg-emerald-950/50'
                            : 'border-amber-700/80 text-amber-300 bg-amber-950/40'
                        }`}
                      >
                        {isSupabaseConfigured ? 'Relay Ready' : 'Needs .env Keys'}
                      </span>
                    </div>
                    <div className="font-['Cinzel',_serif] text-sm font-black text-[#f5e6c8] mt-0.5">
                      Private Bone Room
                    </div>
                    <p className="text-[10.5px] text-[#bfa992] mt-1.5 leading-relaxed">
                      Host a room code for up to 4 players or enter a friend&apos;s code to join.
                    </p>
                  </div>

                  <div className="mt-3 space-y-2">
                    <div>
                      <label className="block text-[9px] uppercase tracking-[0.2em] text-[#cbb89d] mb-1">
                        Your Table Name
                      </label>
                      <input
                        type="text"
                        maxLength={14}
                        placeholder="Enter your name..."
                        value={playerName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPlayerName(val);
                          try {
                            localStorage.setItem('bone_stud_alias', val);
                          } catch {}
                        }}
                        className="w-full bg-[#090506] border border-[#6e5238] px-2.5 py-1.5 text-xs text-[#fef0c7] placeholder-[#6f5d5f] focus:outline-none focus:border-[#f4d78b]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => connectToRoom(generateRoomCode(), true)}
                      className="w-full py-2 bg-[#230e10] hover:bg-[#331417] border border-red-700/85 font-['Cinzel',_serif] text-[11px] font-bold uppercase tracking-[0.16em] text-red-100 cursor-pointer"
                    >
                      Host New Room (Up to 4)
                    </button>

                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        maxLength={9}
                        placeholder="BONE-XXXX"
                        value={joinInput}
                        onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                        className="flex-1 bg-[#090506] border border-[#4a2b2e] px-2.5 py-1.5 text-xs text-[#f5e6c8] placeholder-[#6f5d5f] uppercase tracking-widest focus:outline-none focus:border-[#c49a5c]"
                      />
                      <button
                        type="button"
                        disabled={joinInput.trim().length < 4}
                        onClick={() => connectToRoom(joinInput, false)}
                        className="px-3.5 py-1.5 bg-[#1b1112] hover:bg-[#2a191b] disabled:opacity-40 border border-[#b08749] font-['Cinzel',_serif] text-[10.5px] font-bold uppercase tracking-wider text-[#f3dfb8] cursor-pointer"
                      >
                        Join
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {connStatus && (
                <div className="mt-4 text-xs text-amber-300 font-bold">{connStatus}</div>
              )}
            </div>
          </RitualReliquaryShell>
        </div>
      )}

      {mode === 'ONLINE' && !activeHandStarted && (
        <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center p-6">
          <RitualReliquaryShell variant="obsidian" className="w-full max-w-lg p-6 text-center">
            <div className="relative z-10">
              <div className="text-[10px] uppercase tracking-[0.3em] text-[#c49a5c]">
                ◆ Parlor Staging Table ({onlineOccupants.length} / 4 Seated) ◆
              </div>
              <div className="mt-2 inline-block font-['Cinzel',_serif] text-3xl font-black tracking-[0.25em] text-[#fef0c7] px-6 py-2.5 bg-[#140a0c] border border-[#c49a5c]">
                {roomCode}
              </div>

              <div className="mt-3 flex items-center justify-center gap-2">
                <span className="text-[10px] uppercase tracking-wider text-[#bfa992]">
                  Name:
                </span>
                <input
                  type="text"
                  maxLength={14}
                  placeholder="Enter your name..."
                  value={playerName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPlayerName(val);
                    try {
                      localStorage.setItem('bone_stud_alias', val);
                    } catch {}
                    if (channelRef.current) {
                      channelRef.current.track({
                        name: val.trim() || (mySeat === 0 ? 'Host' : 'Traveler'),
                        joinedAt:
                          onlineOccupants.find((o) => o.clientId === clientIdRef.current)
                            ?.joinedAt || Date.now(),
                      });
                    }
                  }}
                  className="w-44 bg-[#090506] border border-[#6e5238] px-2.5 py-1 text-xs text-[#fef0c7] text-center focus:outline-none focus:border-[#f4d78b]"
                />
              </div>

              {(() => {
                const maxAllowedBots = Math.max(0, Math.min(2, 4 - onlineOccupants.length));
                const effectiveBots = Math.min(onlineBotCount, maxAllowedBots);
                const totalSeated = onlineOccupants.length + effectiveBots;

                return (
                  <>
                    {mySeat === 0 && (
                      <div className="mt-3 flex items-center justify-center gap-2">
                        <span className="text-[10px] uppercase tracking-wider text-[#bfa992]">
                          Fill Empty Seats:
                        </span>
                        {([0, 1, 2] as const).map((cnt) => {
                          const disabled = cnt > maxAllowedBots;
                          const active = effectiveBots === cnt;
                          return (
                            <button
                              key={cnt}
                              type="button"
                              disabled={disabled}
                              onClick={() => setOnlineBotCount(cnt)}
                              className={`px-2.5 py-1 border text-[10px] font-['Cinzel',_serif] font-bold uppercase tracking-wider cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                                active
                                  ? 'bg-amber-950/85 border-amber-400 text-amber-200'
                                  : 'bg-[#0b0607] border-[#4a2b2e] text-[#bfa992] hover:border-[#8c6438]'
                              }`}
                            >
                              {cnt === 0 ? 'No Bots' : `+${cnt} Bot${cnt > 1 ? 's' : ''}`}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="mt-3 grid grid-cols-2 gap-2 text-left">
                      {[0, 1, 2, 3].map((slot) => {
                        const occ = onlineOccupants[slot];
                        const botIndex = slot - onlineOccupants.length;
                        const isBotSlot = !occ && botIndex >= 0 && botIndex < effectiveBots;
                        return (
                          <div
                            key={slot}
                            className={`p-2.5 border text-xs flex items-center justify-between ${
                              occ
                                ? 'bg-[#170d0e] border-[#b08749] text-[#fef0c7]'
                                : isBotSlot
                                  ? 'bg-[#140c10] border-red-800/80 text-red-200'
                                  : 'bg-[#0b0607] border-[#332022] text-[#6e5a5c]'
                            }`}
                          >
                            <span>
                              Seat {slot + 1}:{' '}
                              <strong>
                                {occ ? occ.name : isBotSlot ? BOT_NAMES[botIndex] : 'Open'}
                              </strong>
                            </span>
                            {slot === 0 && occ && (
                              <span className="text-[9px] text-amber-300 uppercase">Host</span>
                            )}
                            {isBotSlot && (
                              <span className="text-[9px] text-red-400 uppercase font-bold">
                                AI Bot
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-5">
                      {mySeat === 0 ? (
                        <button
                          type="button"
                          disabled={totalSeated < 2}
                          onClick={startOnlineMatchFromLobby}
                          className="px-6 py-2.5 bg-gradient-to-b from-[#3b1517] to-[#1d090b] hover:from-[#4f1c1f] hover:to-[#290d10] disabled:opacity-40 border border-[#f4d78b] font-['Cinzel',_serif] text-xs font-black uppercase tracking-[0.2em] text-[#fef0c7] cursor-pointer"
                        >
                          {totalSeated < 2
                            ? 'Add a Bot or Wait for 1 Rival...'
                            : `Deal Hand (${onlineOccupants.length} Player${
                                onlineOccupants.length === 1 ? '' : 's'
                              }${
                                effectiveBots > 0
                                  ? ` + ${effectiveBots} Bot${effectiveBots > 1 ? 's' : ''}`
                                  : ''
                              })`}
                        </button>
                      ) : (
                        <div className="text-xs text-amber-300 animate-pulse">
                          Waiting for Host ({onlineOccupants[0]?.name || 'Seat 1'}) to deal the first
                          hand...
                        </div>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
          </RitualReliquaryShell>
        </div>
      )}

      {/* =====================================================================
          4-SEAT OVAL CABIN POKER TABLE (SHARED CARD TABLE UI)
         ===================================================================== */}
      {mode !== 'LOBBY' && activeHandStarted && (
        <TableLayout
          watermark={`5-CARD BONE STUD · ANTE ${anteAmount} · THE FOOL IS WILD`}
          top={renderOpponentSeat(topSeat, 'TOP')}
          left={renderOpponentSeat(leftSeat, 'LEFT')}
          right={renderOpponentSeat(rightSeat, 'RIGHT')}
          center={
            <PotPanel
              label="Pot"
              status={tableStatusText}
              amount={pot}
              pill={currentBet > 0 ? `To Match: ${currentBet}` : undefined}
              discs={Math.min(12, Math.ceil(pot / 5))}
              pulseKey={pot}
              line={centerLine}
            />
          }
          ledger={<LedgerPanel lines={tableLog} />}
          bottomLeft={
            spectatingBots ? (
              <>
                <StackPlate name="Spectating" chips={0} active={false} />
                <InfoPlate text={`${fundedBotCount} Rivals Left`} />
              </>
            ) : myState ? (
              <>
                <StackPlate
                  name={myState.name}
                  chips={myState.chips}
                  active={turnSeat === mySeat && (phase === 'BET_1' || phase === 'BET_2')}
                  isDealer={dealerSeat === mySeat}
                />
                {myEval && !myState.folded && <InfoPlate text={myEval.name} />}
                {phase === 'DRAW' && !myState.folded && !myState.drewThisHand && !actingStatusText && (() => {
                  const hasAceInHand = myState.hand.some(
                    (c) => c && (c.rank === 14 || c.rank === 1)
                  );
                  const maxAllowed = hasAceInHand || revealAceForDraw ? 4 : 3;
                  return (
                    <div className="px-2.5 py-1.5 bg-[#0f0809]/92 border border-[#593326] text-[11px] text-[#d8c7ae] text-center leading-snug">
                      {selectedDiscards.length === 0
                        ? hasAceInHand
                          ? 'Ace held: select 0–4 cards (reveals Ace)'
                          : 'Click cards to discard (0–3)'
                        : `Marked ${selectedDiscards.length} of ${maxAllowed} to toss`}
                    </div>
                  );
                })()}
              </>
            ) : null
          }
          bottomCenter={
            spectatingBots ? (
              <div className="w-full max-w-lg px-5 py-4 bg-[#10090a]/92 border-2 border-[#7c5c3e] text-center shadow-[0_14px_34px_rgba(0,0,0,0.92)]">
                <div className="text-[10px] font-['Cinzel',_serif] uppercase tracking-[0.26em] text-amber-300 font-bold">
                  ◆ Spectating Bot Showdown · Hand #{handNumber} ◆
                </div>
                <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
                  {seats
                    .filter((s) => s.isBot && s.seated)
                    .map((b) => (
                      <div
                        key={b.seat}
                        className={`p-2 border ${
                          b.chips >= 1
                            ? 'bg-[#190e10] border-[#8c6438] text-[#fef0c7]'
                            : 'bg-[#0b0607] border-[#3d2527] text-stone-500'
                        }`}
                      >
                        <div className="font-['Cinzel',_serif] font-bold truncate">{b.name}</div>
                        <div className="text-amber-300 font-black mt-0.5">
                          {b.chips >= 1 || b.allIn ? `🦴 ${b.chips}` : 'OUT'}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            ) : myState ? (
              <div className="flex items-center justify-center gap-2 shrink-0">
                {myState.hand.map((card, idx) => {
                  const isDiscarding = phase === 'DRAW' && selectedDiscards.includes(idx);
                  const isFlippingDown = flippingDownIndices.includes(idx);
                  const isMyWin =
                    winnerSeats.includes(mySeat) && (phase === 'SHOWDOWN' || phase === 'BUSTED');
                  const canSelect =
                    phase === 'DRAW' &&
                    !myState.folded &&
                    !myState.drewThisHand &&
                    !actingStatusText;
                  const isAceCard = Boolean(card && (card.rank === 14 || card.rank === 1));
                  const isExposedAce =
                    phase !== 'SHOWDOWN' &&
                    phase !== 'BUSTED' &&
                    ((phase === 'DRAW' && isAceCard && (revealAceForDraw || selectedDiscards.length === 4) && !isDiscarding) ||
                      Boolean(myState.revealedCardIndices?.includes(idx)));
                  const hasAceInHand = myState.hand.some(
                    (c) => c && (c.rank === 14 || c.rank === 1)
                  );
                  const maxAllowed = hasAceInHand || revealAceForDraw ? 4 : 3;
                  return (
                    <div key={`my-${card.id}-${idx}`} className="relative">
                      {isExposedAce && (
                        <div className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 px-1.5 py-0.5 bg-amber-950 border border-amber-400 text-[9px] font-black uppercase tracking-wider text-amber-200 whitespace-nowrap shadow">
                          ACE REVEALED
                        </div>
                      )}
                      <OccultPokerCardView
                        card={card}
                        faceUp={idx < myRevealedCount && !isFlippingDown}
                        isSelected={isDiscarding}
                        isFresh={myFreshIndices.includes(idx) || isMyWin}
                        isFolded={myState.folded}
                        dealDelayMs={idx * 75}
                        disabled={!canSelect}
                        size="lg"
                        onClick={() => {
                          try {
                            playSound('bone');
                          } catch {}
                          setSelectedDiscards((prev) => {
                            if (prev.includes(idx)) {
                              const next = prev.filter((i) => i !== idx);
                              if (next.length < 4 && !isAceCard) setRevealAceForDraw(false);
                              return next;
                            }
                            if (prev.length >= maxAllowed) return prev;
                            const next = [...prev, idx];
                            if (next.length === 4 && hasAceInHand) setRevealAceForDraw(true);
                            return next;
                          });
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            ) : null
          }
          bottomRight={pokerActions}
        />
      )}

      <SuitLegendModal open={showLegend} onClose={() => setShowLegend(false)} game="POKER" />

      {/* Exit Confirmation Modal */}
      {confirmExit && (
        <div
          onClick={() => setConfirmExit(false)}
          className="absolute inset-0 z-50 bg-black/86 backdrop-blur-[3px] flex items-center justify-center p-4"
        >
          <RitualReliquaryShell
            variant="crimson"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md p-6 text-center"
          >
            <div className="relative z-10">
              <div className="text-[10px] font-['Cinzel',_serif] uppercase tracking-[0.28em] text-[#e2be7d]">
                ◆ Leave the Parlor? ◆
              </div>
              <h3 className="font-['Cinzel',_serif] text-xl font-black uppercase tracking-[0.18em] text-[#f5e6c8] mt-1">
                Cash Out &amp; Return?
              </h3>
              <p className="text-xs text-[#bfa992] mt-2">
                Your current table session will close and return you to the title altar.
              </p>

              {/* Recessed Carved-Slate Audio Chamber */}
              <div className="relative w-full mt-4 py-3 px-4 flex flex-col gap-3 text-left bg-[#090505]/80 border border-[#4a3524]/75 shadow-[inset_0_3px_12px_rgba(0,0,0,0.92)]">
                <span className="pointer-events-none absolute top-0.5 left-0.5 w-2 h-2 border-t border-l border-[#b08749]/55" />
                <span className="pointer-events-none absolute top-0.5 right-0.5 w-2 h-2 border-t border-r border-[#b08749]/55" />
                <span className="pointer-events-none absolute bottom-0.5 left-0.5 w-2 h-2 border-b border-l border-[#b08749]/55" />
                <span className="pointer-events-none absolute bottom-0.5 right-0.5 w-2 h-2 border-b border-r border-[#b08749]/55" />

                <RitualBrassSlider
                  label="Music Volume"
                  value={musicVol}
                  onChange={(val) => {
                    setMusicVol(val);
                    ChiptuneAudio.setMusicVolume(val);
                  }}
                />

                <RitualBrassSlider
                  label="Sound FX Volume"
                  value={sfxVol}
                  onChange={(val) => {
                    setSfxVol(val);
                    ChiptuneAudio.setSfxVolume(val);
                  }}
                  onPointerUp={() => ChiptuneAudio.playSfxPreview()}
                />
              </div>
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmExit(false);
                    onExit();
                  }}
                  className="px-5 py-2 bg-[#2d1012] hover:bg-[#421619] border border-red-500 font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.18em] text-red-100 cursor-pointer"
                >
                  Leave Table
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmExit(false)}
                  className="px-5 py-2 bg-[#161012] hover:bg-[#241a1d] border border-[#c49a5c] font-['Cinzel',_serif] text-xs font-bold uppercase tracking-[0.18em] text-[#fef0c7] cursor-pointer"
                >
                  Stay [ESC]
                </button>
              </div>
            </div>
          </RitualReliquaryShell>
        </div>
      )}
    </TableRoot>
  );
}
