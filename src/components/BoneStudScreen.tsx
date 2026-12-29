/**
 * The Parlor Room: Bone Stud and Blackjack, alone or in a private room.
 *
 * This file is the room itself: the lobby, which table is open, the overlays and the Escape key. The
 * rules live in `src/utils/parlor/` (see `parlorSession.ts` for how online play works) and the two
 * tables in `src/components/parlor/`. A table's session is held here, so nothing drawn over the table
 * can ever close its line.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChiptuneAudio } from '../audio/ChiptuneAudio';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { RitualReliquaryShell } from './BattleFlankUI';
import { SuitLegendModal, TableHeader, TableRoot } from './CardTableUI';
import { Jobs4BlueStealthOverlay } from './Jobs4BlueStealthOverlay';
import { BlackjackTable } from './parlor/BlackjackTable';
import type { BjSession } from './parlor/BlackjackTable';
import { StudTable } from './parlor/StudTable';
import type { StudSession } from './parlor/StudTable';
import { LookContext } from './parlor/parlorLook';
import { ConnectingPanel, LeaveModal, OfflineStrip, RoomTag, StandingPanel, Staging, TableOver, TableStair, mainButton, pillButton } from './parlor/ParlorPanels';
import { sound, useSession } from './parlor/useParlor';
import { MARKS_PER_RIVAL, TABLES, clearTable, fellRivals, loadProgress, loseTable, rankIndex, saveProgress, tableAt } from '../utils/parlor/parlorProgress';
import type { ParlorGameKey, ParlorProgress } from '../utils/parlor/parlorProgress';
import { openRelay } from '../utils/parlor/parlorRelay';
import { forgetSeat, keepName, myPlayerId, newRoomCode, readRoomCode, saveSeat, savedName, savedSeats, topicOf } from '../utils/parlor/parlorSeats';
import type { SavedSeat } from '../utils/parlor/parlorSeats';
import { ParlorSession } from '../utils/parlor/parlorSession';
import { NAME_MAX, isPresent } from '../utils/parlor/parlorTable';
import type { Who } from '../utils/parlor/parlorTable';
import { BOT_ROSTER, MAX_BOTS, SEAT_COUNT, START_CHIPS, blackjackGame, createBlackjackTable, fillingBots as bjBots, minBetFor } from '../utils/parlor/blackjackEngine';
import type { BjTable } from '../utils/parlor/blackjackEngine';
import { STUD_BOTS, STUD_SEATS, anteFor, createStudTable, fillingBots as studBots, studGame } from '../utils/parlor/studEngine';
import type { StudTable as StudState } from '../utils/parlor/studEngine';
import { BOT_BLURBS, BOT_TITLES } from '../utils/parlor/studPokerAI';

export interface BoneStudScreenProps {
  onExit: () => void;
}

interface SoloRun {
  rung: number;
  /** What this table has already paid, so nothing is counted twice. */
  fell: number;
  gained: number;
  before: number;
  over: boolean;
  won: boolean;
}

type Sitting = { solo: SoloRun | null } & ({ game: 'stud'; session: StudSession } | { game: 'blackjack'; session: BjSession });

const CINZEL = "font-['Cinzel',_serif]";
const GAME_NAMES: Record<ParlorGameKey, string> = { stud: 'Bone Stud', blackjack: 'Blackjack' };
const HOW_IT_GOES: Record<ParlorGameKey, string[]> = {
  stud: ['Five cards each, one draw, two rounds of wagers.', 'Broke is out. The last one holding Bones wins the match.'],
  blackjack: ['Everybody plays the Dealer, not each other.', `Open play: go broke and you may buy back in for ${START_CHIPS}.`],
};
const inPlay = (s: Sitting) => s.session.table !== null && s.session.table.phase !== 'STAGING' && s.session.table.phase !== 'OVER';

export default function BoneStudScreen({ onExit }: BoneStudScreenProps) {
  const [game, setGame] = useState<ParlorGameKey>('stud');
  const [sitting, setSitting] = useState<Sitting | null>(null);
  const sittingRef = useRef<Sitting | null>(null);
  const [progress, setProgressState] = useState<ParlorProgress>(loadProgress);
  const progressRef = useRef(progress);
  const [name, setName] = useState(savedName);
  const [studRivals, setStudRivals] = useState(3);
  const [picks, setPicks] = useState<number[]>([2, 1]);
  const [code, setCode] = useState('');
  const [kept, setKept] = useState<SavedSeat[]>(savedSeats);
  const [stealth, setStealth] = useState(false);
  const [legend, setLegend] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const setProgress = useCallback((p: ParlorProgress) => {
    progressRef.current = p;
    saveProgress(p);
    setProgressState(p);
  }, []);

  const place = useCallback((s: Sitting | null) => {
    sittingRef.current = s;
    setSitting(s);
    setLeaving(false);
  }, []);

  // ---- music, the tab's title, and the line, for as long as the room is open
  useEffect(() => {
    try {
      if (stealth) ChiptuneAudio.stop(0.15);
      else ChiptuneAudio.playParlor(1.1);
    } catch {}
    const title = document.title;
    if (stealth) document.title = 'Jobs4Blue - Agent Dashboard';
    return () => {
      document.title = title;
    };
  }, [stealth]);
  useEffect(
    () => () => {
      sittingRef.current?.session.leave();
      sittingRef.current = null;
      setSitting(null); // a hot reload runs this too, and must not leave a dead table on screen
      try {
        ChiptuneAudio.playMenu(0.9);
      } catch {}
    },
    [],
  );

  // ---- sitting down
  /** Pay out what a solo table has earned since we last looked. */
  const settleSolo = useCallback(
    (s: Sitting) => {
      const run = s.solo;
      const t = s.session.table;
      if (!run || !t || run.over) return;
      let p = progressRef.current;
      const fell = t.felled - run.fell;
      if (fell > 0) {
        p = fellRivals(p, fell);
        run.fell = t.felled;
        run.gained += fell * MARKS_PER_RIVAL;
      }
      if (t.phase === 'OVER') {
        run.over = true;
        run.won = t.champion === 0;
        if (run.won) {
          p = clearTable(p, s.game, run.rung);
          run.gained += tableAt(run.rung).prize;
        } else {
          p = loseTable(p, s.game);
        }
        window.setTimeout(() => sound(run.won ? 'victory' : 'defeat'), 500);
      }
      if (p !== progressRef.current) setProgress(p);
    },
    [setProgress],
  );

  const sitAlone = (g: ParlorGameKey) => {
    const rung = Math.min(TABLES.length - 1, progressRef.current.rung[g]);
    const terms = tableAt(rung);
    const me: Who = { playerId: 'you', name: name.trim() || 'You', rank: rankIndex(progressRef.current.marks) };
    const solo: SoloRun = { rung, fell: 0, gained: 0, before: progressRef.current.marks, over: false, won: false };
    const next: Sitting =
      g === 'stud'
        ? { game: g, solo, session: new ParlorSession({ game: studGame, me, table: createStudTable(me, { rivals: studRivals, ...terms }) }) }
        : { game: g, solo, session: new ParlorSession({ game: blackjackGame, me, table: createBlackjackTable(me, { picks, ...terms }) }) };
    next.session.subscribe(() => settleSolo(next));
    place(next);
  };

  const sitOnline = async (g: ParlorGameKey, room: string, opening: boolean) => {
    const client = supabase;
    if (!client) return;
    keepName(name.trim());
    const me: Who = { playerId: await myPlayerId(), name: name.trim(), rank: rankIndex(progressRef.current.marks) };
    const shared = {
      me,
      room,
      openRelay: (on: Parameters<typeof openRelay>[3]) => openRelay(client, topicOf(g, room), me.playerId, on),
      resume: opening ? null : savedSeats().find((s) => s.room === room && s.game === g) ?? null,
      onSave: (saved: { sealed: string; epoch: number; hostId: string }) => {
        const s = sittingRef.current;
        if (s && s.session.room === room && inPlay(s)) saveSeat({ ...saved, room, game: g });
      },
    };
    place(
      g === 'stud'
        ? { game: g, solo: null, session: new ParlorSession({ ...shared, game: studGame, table: opening ? createStudTable(me) : undefined }) }
        : { game: g, solo: null, session: new ParlorSession({ ...shared, game: blackjackGame, table: opening ? createBlackjackTable(me) : undefined }) },
    );
  };

  // ---- getting up
  const getUp = useCallback(() => {
    const s = sittingRef.current;
    if (s) {
      if (s.solo && !s.solo.over && inPlay(s)) setProgress(loseTable(progressRef.current, s.game));
      if (!s.solo && !inPlay(s)) forgetSeat(s.session.room, s.game);
      s.session.leave();
    }
    place(null);
    setKept(savedSeats());
  }, [place, setProgress]);

  const toTitle = useCallback(() => {
    getUp();
    onExit();
  }, [getUp, onExit]);

  /** Nothing to lose: go at once. Otherwise ask. */
  const askToLeave = useCallback(() => {
    const s = sittingRef.current;
    if (!s) onExit();
    else if (inPlay(s) && !s.solo?.over) setLeaving(true);
    else getUp();
  }, [getUp, onExit]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement)?.tagName);
      if (e.key === 'Escape') {
        if (stealth) setStealth(false);
        else if (legend) setLegend(false);
        else if (leaving) setLeaving(false);
        else askToLeave();
      } else if (!typing && (e.key === '`' || e.key === '~')) setStealth((v) => !v);
      else if (!typing && !stealth && e.key === '?') setLegend((v) => !v);
      // Nothing reaches the table through whatever lies over it.
      else if (!stealth && !legend && !leaving) return;
      else {
        e.stopPropagation();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('keydown', down, true);
    return () => window.removeEventListener('keydown', down, true);
  }, [askToLeave, leaving, legend, stealth]);

  const look = useMemo(() => ({ felt: progress.felt, back: progress.back }), [progress.felt, progress.back]);
  const leaveText = !sitting
    ? ''
    : sitting.solo
      ? sitting.solo.rung > 0
        ? `Walking out counts as losing: you start again at ${TABLES[0].name}. Marks you have earned are yours.`
        : 'This match ends here. Marks you have earned are yours.'
      : 'The house plays your chair while you are gone. Come back from the lobby and take it up where it stands, unless somebody new has sat down in it.';

  return (
    <LookContext.Provider value={look}>
      <TableRoot>
        {sitting ? (
          <SittingView key={sitting.session.room + (sitting.solo ? `solo${sitting.solo.before}` : '')} sitting={sitting} marks={progress.marks} onLegend={() => setLegend(true)} onStealth={() => setStealth(true)}
            onLeave={askToLeave} onLobby={getUp} onNext={() => sitAlone(sitting.game)} />
        ) : (
          <>
            <TableHeader kicker="The back room" title="The Parlor" onOpenLegend={() => setLegend(true)} onAgentView={() => setStealth(true)} onExit={onExit} exitLabel="Leave [Esc]" />
            <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center px-6 py-3 overflow-y-auto">
              <RitualReliquaryShell variant="crimson" className="w-full max-w-4xl p-5">
                <div className="relative z-10">
                  <div className="flex items-center justify-center gap-2">
                    {(['stud', 'blackjack'] as const).map((g) => (
                      <button key={g} type="button" aria-pressed={game === g} onClick={() => setGame(g)} className={`px-8 text-[12px] ${pillButton(game === g)}`}>
                        {GAME_NAMES[g]}
                      </button>
                    ))}
                  </div>
                  <StandingPanel progress={progress} onLook={(l) => setProgress({ ...progress, ...l })} />
                  <div className="mt-3 grid grid-cols-2 gap-4 text-left">
                    <SoloCard game={game} rung={Math.min(TABLES.length - 1, progress.rung[game])} progress={progress} studRivals={studRivals} onStudRivals={setStudRivals} picks={picks} onPicks={setPicks} onSit={() => sitAlone(game)} />
                    <RoomCard game={game} name={name} onName={(v) => { setName(v); keepName(v); }} code={code} onCode={setCode}
                      kept={kept} onReturn={(s) => void sitOnline(s.game, s.room, false)}
                      onHost={() => void sitOnline(game, newRoomCode(game), true)}
                      onJoin={() => { const r = readRoomCode(code, game); if (r) void sitOnline(r.game, r.room, false); }} />
                  </div>
                </div>
              </RitualReliquaryShell>
            </div>
          </>
        )}
        <SuitLegendModal open={legend} onClose={() => setLegend(false)} game={(sitting?.game ?? game) === 'stud' ? 'POKER' : 'BLACKJACK'} />
        {leaving && <LeaveModal text={leaveText} onStay={() => setLeaving(false)} onLobby={getUp} onTitle={toTitle} />}
        {stealth && (
          <div className="absolute inset-0 z-[100]">
            <Jobs4BlueStealthOverlay onExit={() => setStealth(false)} />
          </div>
        )}
      </TableRoot>
    </LookContext.Provider>
  );
}

// ------------------------------------------------------------------ at a table

function SittingView({ sitting, marks, onLegend, onStealth, onLeave, onLobby, onNext }: {
  sitting: Sitting; marks: number; onLegend: () => void; onStealth: () => void; onLeave: () => void; onLobby: () => void; onNext: () => void;
}) {
  const { session, game, solo } = sitting;
  useSession(session as ParlorSession<any, any>);
  const t = session.table;
  const online = session.online;
  const seated = session.mySeat >= 0;
  const staging = t?.phase === 'STAGING';
  const people = t ? t.seats.filter(isPresent).length : 0;

  // Let the last hand be seen before the result covers it.
  const over = Boolean(solo && t?.phase === 'OVER');
  const [shown, setShown] = useState(false);
  useEffect(() => {
    setShown(false);
    if (!over) return;
    const id = window.setTimeout(() => setShown(true), 1900);
    return () => window.clearTimeout(id);
  }, [over]);
  useEffect(() => {
    if (!shown) return;
    const enter = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.repeat) return;
      e.preventDefault();
      onNext();
    };
    window.addEventListener('keydown', enter);
    return () => window.removeEventListener('keydown', enter);
  }, [shown, onNext]);

  const stakes =
    !t || staging
      ? undefined
      : game === 'stud'
        ? `Hand ${(t as StudState).hand} · Ante ${(t as StudState).ante}`
        : `Hand ${Math.max(1, (t as BjTable).round + (t.phase === 'BETTING' ? 1 : 0))}${(t as BjTable).knockout ? ` · Lowest wager ${(t as BjTable).minBet}` : ''}`;
  const rivalsLeft = t ? t.seats.filter((s) => s.kind === 'BOT' && !s.out).length : 0;

  return (
    <>
      <TableHeader
        kicker={solo ? tableAt(solo.rung).name : 'Private room'}
        title={GAME_NAMES[game]}
        pill={stakes}
        extraControls={online && t ? <RoomTag room={session.room} seated={people} of={t.seats.length} /> : undefined}
        onOpenLegend={onLegend}
        onAgentView={onStealth}
        onExit={onLeave}
        exitLabel="Leave [Esc]"
      />
      {!t || !seated ? (
        <ConnectingPanel status={session.status} room={session.room} onLobby={onLobby} />
      ) : staging ? (
        <Staging
          table={t}
          mySeat={session.mySeat}
          isHost={session.isHost}
          room={session.room}
          maxBots={game === 'stud' ? STUD_BOTS.length : MAX_BOTS}
          botNames={game === 'stud' ? STUD_BOTS : (t as BjTable).picks.map((i) => BOT_ROSTER[i].name)}
          bots={game === 'stud' ? studBots(t as StudState) : bjBots(t as BjTable)}
          minPlayers={game === 'stud' ? 2 : 1}
          onFill={(n) => session.act({ type: 'FILL', n })}
          onStart={() => session.act({ type: 'START' })}
        />
      ) : sitting.game === 'stud' ? (
        <StudTable session={sitting.session} onLobby={onLobby} />
      ) : (
        <BlackjackTable session={sitting.session} onLobby={onLobby} />
      )}
      {online && t && session.status === 'offline' && <OfflineStrip />}
      {solo && over && shown && (
        <TableOver
          result={{ game, rung: solo.rung, won: solo.won, gained: solo.gained, before: solo.before, fell: solo.fell, marks }}
          onNext={onNext}
          onLobby={onLobby}
          onWatch={sitting.game === 'stud' && !solo.won && rivalsLeft > 1 ? () => sitting.session.act({ type: 'WATCH' }) : undefined}
        />
      )}
    </>
  );
}

// ------------------------------------------------------------------ the lobby's two cards

const card = 'p-4 bg-[#120a0b]/92 border border-[#6e5238]/85 flex flex-col justify-between min-h-[430px]';
const cardTitle = `${CINZEL} text-sm font-black text-[#f5e6c8]`;

function RivalRow({ name, title, blurb, chosen, onClick }: { name: string; title: string; blurb: string; chosen: boolean; onClick?: () => void }) {
  return (
    <button type="button" disabled={!onClick} aria-pressed={chosen} onClick={onClick}
      className={'w-full px-2.5 py-1.5 border text-left transition-colors ' + (chosen ? 'bg-[#211214] border-[#b08749] text-[#fef0c7]' : 'bg-[#090506] border-[#3d2527] text-[#9c8789]') + (onClick ? ' cursor-pointer hover:border-amber-300' : ' cursor-default')}>
      <span className="flex items-center justify-between text-[10.5px] font-bold">
        <span className={CINZEL}>{name}</span>
        <span className="text-[9px] uppercase tracking-wider text-amber-200/90">{title}</span>
      </span>
      <span className="block text-[9.5px] text-[#bfa992] leading-tight mt-0.5">{blurb}</span>
    </button>
  );
}

function SoloCard({ game, rung, progress, studRivals, onStudRivals, picks, onPicks, onSit }: {
  game: ParlorGameKey; rung: number; progress: ParlorProgress; studRivals: number; onStudRivals: (n: number) => void; picks: number[]; onPicks: (p: number[]) => void; onSit: () => void;
}) {
  const terms = tableAt(rung);
  const stud = game === 'stud';
  const best = progress.best[game];
  return (
    <div className={card}>
      <div>
        <div className="flex items-baseline justify-between">
          <span className={cardTitle}>Play alone</span>
          <span className="text-[10px] text-[#bfa992]">{best > 0 ? `Best run: ${best} in a row` : 'Knock everybody out'}</span>
        </div>
        <TableStair rung={rung} />
        <div className="mt-3 flex gap-1.5">
          {(stud ? [1, 2, 3] : [0, 1, 2]).map((n) => {
            const on = stud ? studRivals === n : picks.length === n;
            return (
              <button key={n} type="button" aria-pressed={on} className={`flex-1 ${pillButton(on)}`}
                onClick={() => (stud ? onStudRivals(n) : onPicks([...picks, ...[2, 1, 0].filter((i) => !picks.includes(i))].slice(0, n)))}>
                {n === 0 ? 'The Dealer alone' : n === 1 ? '1 rival' : `${n} rivals`}
              </button>
            );
          })}
        </div>
        <div className="mt-2 space-y-1">
          {stud
            ? STUD_BOTS.map((b, i) => <RivalRow key={b} name={b} title={BOT_TITLES[b]} blurb={BOT_BLURBS[b]} chosen={i < studRivals} />)
            : BOT_ROSTER.map((b, i) => (
                <RivalRow key={b.name} name={b.name} title={b.title} blurb={b.blurb} chosen={picks.includes(i)}
                  onClick={() => onPicks(picks.includes(i) ? picks.filter((x) => x !== i) : [...picks, i].slice(-MAX_BOTS))} />
              ))}
        </div>
        <p className="text-[10px] text-[#bfa992] mt-2 leading-snug">
          You sit down with {START_CHIPS} Bones, {stud || picks.length ? 'each rival' : 'the Dealer'} with {terms.rivalChips}. {stud ? `The ante starts at ${anteFor(1, terms.stakeStep)}` : `The lowest wager starts at ${minBetFor(1, terms.stakeStep)}`} and climbs.
        </p>
      </div>
      <button type="button" onClick={onSit} className={`mt-3 ${mainButton}`}>Sit at {terms.name}</button>
    </div>
  );
}

function RoomCard({ game, name, onName, code, onCode, kept, onReturn, onHost, onJoin }: {
  game: ParlorGameKey; name: string; onName: (v: string) => void; code: string; onCode: (v: string) => void; kept: SavedSeat[]; onReturn: (s: SavedSeat) => void; onHost: () => void; onJoin: () => void;
}) {
  const field = 'w-full bg-[#090506] border border-[#6e5238] px-2.5 py-2 text-xs text-[#fef0c7] placeholder-[#8a7678] focus:outline-none focus:border-[#f4d78b]';
  const seats = game === 'stud' ? STUD_SEATS : SEAT_COUNT;
  return (
    <div className={card}>
      <div>
        <div className="flex items-baseline justify-between">
          <span className={cardTitle}>Play with friends</span>
          <span className={`text-[10px] ${isSupabaseConfigured ? 'text-emerald-300' : 'text-amber-300'}`}>{isSupabaseConfigured ? 'Relay ready' : 'Relay not set up'}</span>
        </div>
        <p className="text-[11px] text-[#cbb69d] mt-2 leading-relaxed">
          Open a room for up to {seats} and send them the code. Empty chairs can go to bots. If somebody drops, the house plays their chair until they are back.
        </p>
        {kept.length === 0 && (
          <ul className="mt-3 px-3 py-2.5 border border-[#4a2b2e] bg-[#0b0607] text-[10.5px] text-[#bfa992] leading-relaxed space-y-1">
            {HOW_IT_GOES[game].map((line) => <li key={line}>{line}</li>)}
          </ul>
        )}
        {kept.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {kept.map((s) => (
              <button key={s.game + s.room} type="button" onClick={() => onReturn(s)} className="w-full px-3 py-2 bg-[#2a180c] border-2 border-amber-500 hover:border-amber-200 flex items-center justify-between gap-2 cursor-pointer text-left">
                <span className="text-[11px] text-[#fef0c7]"><strong className="tracking-widest">{s.room}</strong> · {GAME_NAMES[s.game]}</span>
                <span className={`${CINZEL} text-[10.5px] font-bold uppercase tracking-wider text-amber-200`}>Take my chair back</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="mt-3 space-y-2">
        <label className="block">
          <span className="block text-[10px] text-[#cbb89d] mb-1">Your name at the table</span>
          <input type="text" maxLength={NAME_MAX} placeholder="Guest" value={name} onChange={(e) => onName(e.target.value)} className={field} />
        </label>
        <button type="button" disabled={!isSupabaseConfigured} onClick={onHost} className={mainButton}>Open a {GAME_NAMES[game]} room</button>
        <form className="flex gap-1.5" onSubmit={(e) => { e.preventDefault(); onJoin(); }}>
          <input type="text" maxLength={9} aria-label="Room code" placeholder="Room code" value={code} onChange={(e) => onCode(e.target.value.toUpperCase())} className={`${field} uppercase tracking-widest`} />
          <button type="submit" disabled={!isSupabaseConfigured || !readRoomCode(code, game)} className={`px-5 ${pillButton(true)}`}>Join</button>
        </form>
      </div>
    </div>
  );
}
