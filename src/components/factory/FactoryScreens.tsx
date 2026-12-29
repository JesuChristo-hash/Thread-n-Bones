import React, { useEffect, useMemo, useRef, useState } from 'react';
import { playSound } from '../../audio/ChiptuneAudio';
import { DEX, SPECIES } from '../../utils/factory/factoryDex';
import type { Unit } from '../../utils/factory/factoryEngine';
import { BOUTS, getBetterCount, getHead, getHint, HEAD_AT, PRINTS, SHELF, TEAM } from '../../utils/factory/factoryRun';
import type { PrintId, Run } from '../../utils/factory/factoryRun';
import type { Records, Registry } from '../../utils/factory/factoryStore';
import { getMove } from '../../utils/factory/factoryMoves';
import { ABILITIES, ITEMS } from '../../utils/factory/factoryTraits';
import { getTrainer } from '../../utils/factory/factoryTrainers';
import { getRoom, paintRoom, ROOM_NAME, SPOT } from './factoryArena';
import { Beast, Btn, SeenFile, StatusTag, TypeTag, UnitCard, UnitFile } from './FactoryKit';
import { playCry } from './factorySound';

const PRINT_TONE: Record<PrintId, [string, string]> = { Silver: ['#c3ccd2', '#262d33'], Gold: ['#ecc04e', '#3d2a05'] };
/** A paw pressed into metal, one for each time the Factory Head can be met */
export const Print: React.FC<{ id: PrintId; got: boolean; size?: number }> = ({ id, got, size = 64 }) => {
  const [bg, ink] = got ? PRINT_TONE[id] : ['#222c30', '#161d20'];
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" role="img" aria-label={`${id} print${got ? '' : ', not earned yet'}`}>
      <path d="M4 0h8v1h2v1h1v2h1v8h-1v2h-1v1h-2v1H4v-1H2v-1H1v-2H0V4h1V2h1V1h2z" fill={bg} />
      {got && <path d="M4 1h7v1H4zM2 2h2v1H3v1H2zM1 4h1v5H1z" fill="#ffffff88" />}
      <path d="M5 3h2v3H5zM9 3h2v3H9zM2 6h2v3H2zM12 6h2v3h-2zM6 8h4v1h1v1h1v2h-1v1H9v-1H7v1H5v-1H4v-2h1V9h1z" fill={ink} />
    </svg>
  );
};

const useRoom = (run: Run) => {
  const trainer = run.foe && getTrainer(run.foe.trainer);
  return trainer ? getRoom(trainer.room, trainer.id === 'brain') : 'eye';
};
const RoomPicture: React.FC<{ room: ReturnType<typeof getRoom>; className?: string }> = ({ room, className = '' }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { ref.current?.getContext('2d')?.drawImage(paintRoom(room), 0, 0); }, [room]);
  return <canvas ref={ref} width={640} height={360} className={`bf-pixel ${className}`} />;
};

// ---- Lobby -----------------------------------------------------------------------------------------------------
const NOTICES = [
  'Personal decks are to be left at coat check. Rentals only.',
  'No biting the referee.',
  'If a squirrel is faster than you, blame your trades.',
  'Trade often. The desk notices, and puts out better creatures.',
  'Normal and Ghost cannot touch each other. Plan for it.',
  'The management is not responsible for creatures that remember you.',
];
export const Lobby: React.FC<{ saved: Run | null; records: Records; registry: Registry; onNew: () => void; onResume: () => void; onOpen: (w: 'registry' | 'types' | 'records' | 'rules') => void; onLeave: () => void }> = ({ saved, records, registry, onNew, onResume, onOpen, onLeave }) => {
  const belt = useMemo(() => {
    const list = SPECIES.filter((_, i) => i % 5 === new Date().getDate() % 5).slice(0, 12);
    return [...list, ...list];
  }, []);
  const [notice] = useState(() => NOTICES[Math.floor(Math.random() * NOTICES.length)]);
  const [sure, setSure] = useState(false);
  return (
    <div className="bf-floor absolute inset-0 overflow-hidden">
      <div className="absolute left-[80px] top-[64px] z-10 w-[560px]">
        <h1 className="bf-title text-[68px] font-bold leading-[68px]" style={{ color: 'var(--paper)' }}>Battle<br />Factory</h1>
        <p className="mt-5 max-w-[500px] text-[14.5px] leading-[23px]" style={{ color: 'var(--bone-2)' }}>
          You own nothing here. Take {TEAM} creatures out of {SHELF}, win {BOUTS} bouts with them, hand them back and draw again. The Factory Head comes down for your {Object.keys(HEAD_AT)[0]}st.
        </p>
        <div className="mt-7 flex w-[300px] flex-col gap-3">
          {saved && <Btn main autoFocus className="!h-[48px] !text-[16px]" onClick={onResume}>Go on: round {saved.round}, bout {saved.bout + 1}</Btn>}
          {saved && sure
            ? <div className="flex gap-2"><Btn className="flex-1 !px-2" onClick={onNew}>Give it up, start again</Btn><Btn onClick={() => setSure(false)}>No</Btn></div>
            : <Btn main={!saved} autoFocus={!saved} className="!h-[48px] !text-[16px]" onClick={() => (saved ? setSure(true) : onNew())}>New run</Btn>}
          <div className="grid grid-cols-2 gap-3">
            <Btn onClick={() => onOpen('registry')} k="R">Registry</Btn><Btn onClick={() => onOpen('types')} k="T">Type chart</Btn>
            <Btn onClick={() => onOpen('records')} k="H">Records</Btn><Btn onClick={() => onOpen('rules')} k="?">How it works</Btn>
          </div>
          <Btn onClick={onLeave}>Leave</Btn>
        </div>
      </div>
      <div className="absolute right-[80px] top-[76px] w-[420px]">
        <div className="bf-card p-6">
          <div className="flex justify-around">{PRINTS.map(p => <div key={p} className="flex flex-col items-center gap-2"><Print id={p} got={records.prints.includes(p)} size={96} /><span className="text-[12px]" style={{ color: 'var(--ink-2)' }}>{p}</span></div>)}</div>
          <dl className="mt-5 grid grid-cols-4 text-center">
            {([['Longest streak', records.bestStreak], ['Head beaten', records.totalWins], ['Points', records.points], ['On file', `${Object.keys(registry).length}/${SPECIES.length}`]] as const).map(([word, n]) => <div key={word}><dd className="bf-title text-[28px] font-bold leading-[32px]">{n}</dd><dt className="text-[11.5px]" style={{ color: 'var(--ink-2)' }}>{word}</dt></div>)}
          </dl>
        </div>
        <p className="mt-4 text-center text-[12.5px]" style={{ color: 'var(--bone-2)' }}>{notice}</p>
      </div>
      <div className="pointer-events-none absolute bottom-0 left-0 h-[230px] w-full overflow-hidden">
        <div className="absolute bottom-0 h-[34px] w-full" style={{ background: '#0d1214', borderTop: '4px solid #46565c' }} />
        <div className="bf-belt lite-still absolute bottom-[34px] flex w-max items-end">
          {belt.map((s, i) => <span key={i} className="flex w-[210px] justify-center"><Beast sp={s.id} dark={!registry[s.id]} style={registry[s.id] ? undefined : { filter: 'brightness(0) drop-shadow(0 -1px 0 #46565c)' }} /></span>)}
        </div>
        <div className="lite-still absolute bottom-[10px] flex w-full justify-around">{Array.from({ length: 17 }, (_, i) => <i key={i} className="h-[12px] w-[12px] rounded-full" style={{ background: '#2a363b' }} />)}</div>
      </div>
    </div>
  );
};

// ---- The shelf --------------------------------------------------------------------------------------------------
export const Draft: React.FC<{ run: Run; onDraft: (uids: string[]) => void }> = ({ run, onDraft }) => {
  const [picked, setPicked] = useState<string[]>([]);
  const [look, setLook] = useState(run.offer[0]);
  const toggle = (u: Unit) => {
    setLook(u);
    setPicked(p => {
      if (p.includes(u.uid)) { playSound('flip'); return p.filter(x => x !== u.uid); }
      if (p.length >= TEAM) { playSound('gut_punch'); return p; }
      playCry(u.sp);
      return [...p, u.uid];
    });
  };
  useKeys(e => {
    const n = Number(e.key);
    if (n >= 1 && n <= run.offer.length) toggle(run.offer[n - 1]);
    else if (e.key === 'Enter' && picked.length === TEAM) onDraft(picked);
    else return false;
    return true;
  });
  return (
    <Page title={run.round > 1 ? `Round ${run.round}: a new shelf` : 'The rental shelf'} sub={`Take ${TEAM}. The first you pick goes out first.${getBetterCount(run.taken) ? ` For all your trading, ${getBetterCount(run.taken)} of these ${getBetterCount(run.taken) > 1 ? 'are' : 'is'} from the next round.` : ''}`}
      foot={<><span className="flex-1 text-[13px]" style={{ color: 'var(--bone-2)' }}>{picked.length ? picked.map(id => run.offer.find(u => u.uid === id)!.name).join(', ') : 'Nobody picked yet.'}</span><Btn main disabled={picked.length < TEAM} className="!h-[44px] w-[240px] !text-[15px]" onClick={() => onDraft(picked)}>{picked.length < TEAM ? `${TEAM - picked.length} more to pick` : 'Sign for these three'}</Btn></>}>
      <div className="grid flex-1 grid-cols-3 content-start gap-4">
        {run.offer.map((u, i) => {
          const n = picked.indexOf(u.uid);
          return (
            <UnitCard key={u.uid} u={u} on={n >= 0} tag={n >= 0 ? ['Leads', '2nd', '3rd'][n] : <span style={{ color: 'var(--paper-3)' }}>{i + 1}</span>} onClick={() => toggle(u)} onLook={() => setLook(u)}>
              <CardLines u={u} />
            </UnitCard>
          );
        })}
      </div>
      <UnitFile u={look} className="bf-scroll h-full w-[432px] shrink-0" />
    </Page>
  );
};
const CardLines: React.FC<{ u: Unit }> = ({ u }) => (
  <div className="mt-2 text-[11.5px] leading-[15px]" style={{ color: 'var(--ink-2)' }}>
    <div className="truncate">{ABILITIES[u.ability].name}</div><div className="truncate">{u.item ? ITEMS[u.item].name : 'No item'}</div>
  </div>
);

// ---- Before a bout ----------------------------------------------------------------------------------------------
export const Scout: React.FC<{ run: Run; onLead: (i: number) => void; onFight: () => void }> = ({ run, onLead, onFight }) => {
  const foe = run.foe!;
  const t = getTrainer(foe.trainer);
  const room = useRoom(run);
  const [look, setLook] = useState<string | null>(null);
  const hint = getHint(run);
  const names = hint.names.map(sp => DEX[sp].name);
  const word = hint.move ? getMove(hint.move) : null;
  const shown = run.squad.find(u => u.uid === look) ?? null;
  useKeys(e => {
    if (e.key === 'Enter' || e.key === ' ') onFight();
    else if (['1', '2', '3'].includes(e.key) && run.squad[Number(e.key) - 1]) onLead(Number(e.key) - 1);
    else return false;
    return true;
  });
  return (
    <div className="absolute inset-0 overflow-hidden">
      <RoomPicture room={room} className="absolute left-0 top-0 h-[720px] w-[1280px]" />
      <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, #0b0f11ee 0%, #0b0f11cc 38%, #0b0f1133 70%, #0b0f1166 100%)' }} />
      <div className="absolute left-[60px] top-[74px] w-[560px]">
        <p className="text-[13px]" style={{ color: 'var(--brass)' }}>Round {run.round}, bout {run.bout + 1} of {BOUTS}. {ROOM_NAME[room]}</p>
        <h2 className="bf-title mt-2 text-[46px] font-bold leading-[50px]">{t.name}</h2>
        <p className="text-[15px]" style={{ color: 'var(--bone-2)' }}>{t.title}</p>
        <p className="mt-5 max-w-[500px] text-[19px] leading-[28px]">“{t.hello}”</p>
        <div className="bf-plate mt-6 max-w-[500px] px-4 py-3 text-[14px] leading-[22px]">
          <span style={{ color: 'var(--brass)' }}>The desk says: </span>
          {names.length === TEAM ? `they have rented ${names[0]}, ${names[1]} and ${names[2]}.`
            : names.length === 2 ? `${names[0]} goes out first, and ${names[1]} is behind it. The third is not on the sheet.`
            : <>{names.length ? `${names[0]} goes out first. ` : ''}{word && <>{names.length ? 'It knows ' : 'Whichever goes out first knows '}<b>{word.name}</b> <TypeTag t={word.type} small />.</>}{hint.type && <>of their three, the type you will see most is <TypeTag t={hint.type} small />.</>}</>}
        </div>
      </div>
      {hint.names.map((sp, i) => {
        // On their disc, the first of them nearest the middle of the room
        const x = SPOT[1].x * 2 + (i - (hint.names.length - 1) / 2) * 148;
        const one = hint.names.length === 1;
        return (
          <div key={sp}>
            <div className="absolute flex -translate-x-1/2 justify-center" style={{ left: x, bottom: 720 - SPOT[1].y * 2 }}>
              <i className="absolute -bottom-[7px] h-[16px] w-[76%] rounded-[50%]" style={{ background: '#0006' }} />
              <Beast sp={sp} px={one ? 2 : 1} max={one ? 250 : 142} className="relative" />
            </div>
            <p className="absolute w-[148px] -translate-x-1/2 text-center text-[13px] font-bold leading-[16px]" style={{ left: x, top: SPOT[1].y * 2 + 52, textShadow: '0 1px 3px #000, 0 0 6px #000' }}>{DEX[sp].name}{i === 0 ? ', first' : ''}</p>
          </div>
        );
      })}
      <div className="absolute bottom-0 left-0 flex w-full items-end gap-4 px-[60px] pb-6 pt-4" style={{ background: 'linear-gradient(0deg, #0b0f11 70%, transparent)' }}>
        {run.squad.map((u, i) => (
          <button key={u.uid} type="button" className="bf-card flex h-[126px] w-[258px] items-stretch overflow-hidden text-left" data-on={i === 0} onClick={() => { if (i) { playCry(u.sp); onLead(i); } }} onMouseEnter={() => setLook(u.uid)} onMouseLeave={() => setLook(null)} onFocus={() => setLook(u.uid)} onBlur={() => setLook(null)}>
            <span className="flex w-[104px] shrink-0 items-end justify-center pb-2" style={{ background: 'var(--paper-2)' }}><Beast sp={u.sp} max={96} flip /></span>
            <span className="flex min-w-0 flex-1 flex-col gap-1 p-2.5">
              <span className="text-[11.5px] font-bold" style={{ color: i ? 'var(--ink-2)' : '#a23f22' }}>{i ? <>Send first <span className="bf-key" style={{ background: '#221b1322' }}>{i + 1}</span></> : 'Goes out first'}</span>
              <b className="bf-title truncate text-[17px] leading-[19px]">{u.name}</b>
              <span className="flex gap-1">{u.types.map(x => <TypeTag key={x} t={x} small />)}</span>
              <span className="truncate text-[11px]" style={{ color: 'var(--ink-2)' }}>{u.item ? ITEMS[u.item].name : 'No item'}</span>
            </span>
          </button>
        ))}
        <span className="flex-1" />
        <Btn main className="!h-[56px] w-[220px] !text-[18px]" onClick={onFight} k="Enter">Begin</Btn>
      </div>
      {shown && <UnitFile u={shown} className="pointer-events-none absolute left-[60px] top-[38px] z-20 w-[570px] shadow-2xl" />}
    </div>
  );
};

// ---- After a bout won -------------------------------------------------------------------------------------------
export const Spoils: React.FC<{ run: Run; onTrade: (mine: number, theirs: number) => void; onNext: () => void }> = ({ run, onTrade, onNext }) => {
  const foe = run.foe!;
  const t = getTrainer(foe.trainer);
  const [mine, setMine] = useState<number | null>(null);
  const [theirs, setTheirs] = useState<number | null>(null);
  const [look, setLook] = useState(foe.team[0].uid);
  const left = foe.team.find(u => u.uid === look);
  const canTrade = !run.traded && mine !== null && theirs !== null;
  useKeys(e => { if (e.key !== 'Enter') return false; onNext(); return true; });
  const card = (u: Unit, i: number, side: 'mine' | 'theirs') => {
    const on = side === 'mine' ? mine === i : theirs === i;
    return (
      <UnitCard key={u.uid} low u={u} on={on} disabled={run.traded && side === 'theirs'} onLook={() => setLook(u.uid)} onClick={() => { playSound('flip'); setLook(u.uid); if (!run.traded) (side === 'mine' ? setMine : setTheirs)(on ? null : i); }}>
        {side === 'mine' && <div className="mt-1.5 truncate text-[11px]" style={{ color: 'var(--ink-2)' }}>{ABILITIES[u.ability].name}{u.item ? `, ${ITEMS[u.item].name}` : ''}</div>}
      </UnitCard>
    );
  };
  return (
    <Page title={`${t.name} is beaten`} sub={`“${t.beaten}”`}
      foot={<>
        <span className="flex-1 text-[13px] leading-[19px]" style={{ color: 'var(--bone-2)' }}>
          {run.traded ? 'The trade is done. One to an interval.' : canTrade ? `${run.squad[mine!].name} for ${foe.team[theirs!].name}. ${run.squad[mine!].name} does not come back.` : 'You may trade one of yours for one of theirs. You see its file once it is yours.'}
        </span>
        {!run.traded && <Btn disabled={!canTrade} className="!h-[44px] w-[130px] !text-[15px]" onClick={() => { onTrade(mine!, theirs!); setMine(null); setTheirs(null); }}>Trade</Btn>}
        <Btn main className="!h-[44px] w-[220px] !text-[15px]" onClick={onNext}>{getHead(run.streak) ? 'To the Factory Head' : 'Next bout'}</Btn>
      </>}>
      <div className="flex flex-1 flex-col gap-3">
        <h3 className="text-[13px] font-bold" style={{ color: 'var(--brass)' }}>Yours</h3>
        <div className="grid h-[214px] grid-cols-3 content-start gap-4">{run.squad.map((u, i) => card(u, i, 'mine'))}</div>
        <h3 className="text-[13px] font-bold" style={{ color: 'var(--brass)' }}>Theirs</h3>
        <div className="grid grid-cols-3 gap-4">{foe.team.map((u, i) => card(u, i, 'theirs'))}</div>
      </div>
      {left ? <SeenFile u={left} className="bf-scroll h-full w-[432px] shrink-0" /> : <UnitFile u={run.squad.find(u => u.uid === look) ?? run.squad[mine ?? 0]} className="bf-scroll h-full w-[432px] shrink-0" />}
    </Page>
  );
};

// ---- A round won ------------------------------------------------------------------------------------------------
export const RoundWon: React.FC<{ run: Run; packet: { n: number; of: number; text: string } | null; onGo: () => void; onRetire: () => void }> = ({ run, packet, onGo, onRetire }) => {
  const print = getHead(run.streak - 1)?.print;
  const next = Object.keys(HEAD_AT).map(Number).find(n => n > run.streak);
  useKeys(e => { if (e.key !== 'Enter') return false; onGo(); return true; });
  return (
    <div className="bf-floor absolute inset-0 flex flex-col items-center justify-center gap-5 pt-[44px]">
      <h2 className="bf-title text-[44px] font-bold leading-[50px]">{print ? 'The Factory Head is beaten' : `Round ${run.round - 1} is yours`}</h2>
      <div className="flex items-end gap-6">{print && <div className="bf-rise flex w-[180px] flex-col items-center gap-3"><Print id={print} got size={144} /><p className="text-[16px]">The {print} Print</p></div>}{run.squad.map(u => <div key={u.uid} className="flex w-[180px] flex-col items-center gap-1"><Beast sp={u.sp} max={150} /><b className="bf-title text-[16px]">{u.name}</b><span className="text-[12px]" style={{ color: 'var(--bone-2)' }}>{u.kos} knocked out</span></div>)}</div>
      <p className="max-w-[640px] text-center text-[14px] leading-[21px]" style={{ color: 'var(--bone-2)' }}>
        {run.streak} won in a row, {run.points} Battle Points so far. These three go back on the shelf and you draw again.{next ? ` The Factory Head comes down for bout ${next}.` : ''}
      </p>
      {packet && (
        <div className="w-[760px] rounded-[3px] border border-dashed p-4 text-[13px] leading-[20px]" style={{ borderColor: '#5f9c6a', background: '#07100b', color: '#a8e0b0' }}>
          <div className="mb-1 text-[11.5px]" style={{ color: '#5f9c6a' }}>UNCATALOGED PACKET // HANDSHAKE LEAK {String(packet.n).padStart(2, '0')}/{String(packet.of).padStart(2, '0')}</div>{packet.text}
        </div>
      )}
      <div className="flex gap-3"><Btn main className="!h-[46px] w-[220px] !text-[16px]" onClick={onGo}>On to round {run.round}</Btn><Btn className="!h-[46px]" onClick={onRetire}>Retire here</Btn></div>
    </div>
  );
};

// ---- The end ----------------------------------------------------------------------------------------------------
export const Over: React.FC<{ run: Run; records: Records; best: boolean; onAgain: () => void; onLobby: () => void }> = ({ run, records, best, onAgain, onLobby }) => {
  const t = run.foe && getTrainer(run.foe.trainer);
  const lost = run.phase === 'over';
  useKeys(e => { if (e.key !== 'Enter') return false; onAgain(); return true; });
  return (
    <div className="bf-floor absolute inset-0 flex flex-col items-center justify-center gap-5">
      <h2 className="bf-title text-[44px] font-bold">{lost ? `${t?.name} holds the floor` : 'Signed out, undefeated'}</h2>
      <p className="text-[17px]" style={{ color: 'var(--bone-2)' }}>{lost ? `“${t?.wins}”` : 'The creatures go back on the shelf. One of them looks round.'}</p>
      <div className="flex items-end gap-6">{run.squad.map(u => <div key={u.uid} className="flex w-[180px] flex-col items-center gap-1"><Beast sp={u.sp} max={150} style={{ opacity: u.hp > 0 ? 1 : 0.45 }} /><b className="bf-title text-[16px]">{u.name}</b><span className="text-[12px]" style={{ color: 'var(--bone-2)' }}>{u.kos} knocked out</span></div>)}</div>
      {lost && run.foe && <div className="bf-plate flex items-center gap-6 px-6 py-3 text-[13px]"><span style={{ color: 'var(--bone-2)' }}>They had</span>{run.foe.team.map(u => <span key={u.uid} className="flex items-center gap-2" style={{ opacity: u.hp > 0 ? 1 : 0.5 }}><Beast sp={u.sp} max={44} /><span><b>{u.name}</b><br /><span style={{ color: 'var(--bone-2)' }}>{u.hp > 0 ? `${Math.max(1, Math.round((u.hp / u.stats.hp) * 100))}% left` : 'out'}</span></span>{u.hp > 0 && u.status && <StatusTag s={u.status} />}</span>)}</div>}
      <dl className="flex gap-12 text-center">{([['Bouts won', run.streak], ['Knocked out', run.kos], ['Trades', run.trades], ['Longest streak', records.bestStreak]] as const).map(([word, n]) => <div key={word}><dd className="bf-title text-[34px] font-bold leading-[38px]" style={{ color: word === 'Longest streak' && best ? 'var(--brass)' : undefined }}>{n}</dd><dt className="text-[12px]" style={{ color: 'var(--bone-2)' }}>{word === 'Longest streak' && best ? 'Longest streak, just set' : word}</dt></div>)}</dl>
      <div className="flex gap-3"><Btn main className="!h-[46px] w-[200px] !text-[16px]" onClick={onAgain}>New run</Btn><Btn className="!h-[46px]" onClick={onLobby}>Back to the lobby</Btn></div>
    </div>
  );
};

// ---- Shared ------------------------------------------------------------------------------------------------------
const Page: React.FC<{ title: string; sub: string; foot: React.ReactNode; children: React.ReactNode }> = ({ title, sub, foot, children }) => (
  <div className="bf-floor absolute inset-0 flex flex-col px-[36px] pb-4 pt-[56px]">
    <header className="mb-3 flex items-baseline gap-5"><h2 className="bf-title text-[28px] font-bold leading-[32px]">{title}</h2><p className="text-[14px]" style={{ color: 'var(--bone-2)' }}>{sub}</p></header>
    <div className="flex min-h-0 flex-1 gap-6">{children}</div>
    <footer className="mt-3 flex items-center gap-3">{foot}</footer>
  </div>
);

/** Keys for one screen. The handler says whether it used the key; nothing is heard while a window is open over it. */
export const KeyGate = React.createContext(false);
export function useKeys(handler: (e: KeyboardEvent) => boolean, first = false) {
  const shut = React.useContext(KeyGate);
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (shut) return;
    const on = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      // A button reached with Tab answers Enter and Space itself; one that was only clicked does not keep them
      if ((e.key === 'Enter' || e.key === ' ') && document.activeElement?.matches('button:focus-visible')) return;
      if (ref.current(e)) { e.preventDefault(); e.stopPropagation(); }
    };
    window.addEventListener('keydown', on, first);
    return () => window.removeEventListener('keydown', on, first);
  }, [shut, first]);
}
