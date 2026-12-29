import React, { useState } from 'react';
import { ChiptuneAudio } from '../../audio/ChiptuneAudio';
import { RitualBrassSlider, RitualReliquaryShell } from '../BattleFlankUI';
import { ActionButton } from '../CardTableUI';
import { BACKS, FELTS } from './parlorLook';
import type { Look } from './parlorLook';
import {
  MARKS_PER_RIVAL, RANKS, TABLES, backsOf, feltsOf, nextRank, rankIndex, rankName, rankOfBack, rankOfFelt, tableAt,
} from '../../utils/parlor/parlorProgress';
import type { BackId, FeltId, ParlorGameKey, ParlorProgress } from '../../utils/parlor/parlorProgress';
import type { SessionStatus } from '../../utils/parlor/parlorSession';
import type { ParlorTable } from '../../utils/parlor/parlorTable';

const CINZEL = "font-['Cinzel',_serif]";

export const pillButton = (active: boolean) =>
  `py-1.5 border text-[10px] ${CINZEL} font-bold uppercase tracking-wider cursor-pointer transition-colors disabled:opacity-35 disabled:cursor-default ` +
  (active ? 'bg-amber-950/85 border-amber-400 text-amber-200' : 'bg-[#0b0607] border-[#4a2b2e] text-[#bfa992] hover:border-[#8c6438]');

export const mainButton =
  `w-full py-2.5 bg-gradient-to-b from-[#3b1517] to-[#1d090b] hover:from-[#4f1c1f] hover:to-[#290d10] border border-[#c49a5c] ${CINZEL} ` +
  'text-xs font-bold uppercase tracking-[0.18em] text-[#fef0c7] cursor-pointer disabled:opacity-40 disabled:cursor-default';

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

// ------------------------------------------------------------------ rank and rewards

function Marks({ marks }: { marks: number }) {
  const at = RANKS[rankIndex(marks)];
  const next = nextRank(marks);
  const pct = next ? ((marks - at.marks) / (next.marks - at.marks)) * 100 : 100;
  return (
    <div className="flex-1 min-w-0">
      <div className="flex items-baseline justify-between gap-3 whitespace-nowrap">
        <span className={`${CINZEL} text-sm font-black uppercase tracking-[0.12em] text-[#fef0c7]`}>{at.name}</span>
        <span className="text-[10px] text-[#cbb69d]">
          {next ? `${plural(next.marks - marks, 'mark')} to ${next.name}` : `${plural(marks, 'mark')}. Nobody stands higher.`}
        </span>
      </div>
      <div className="mt-1.5 h-[7px] bg-[#0a0505] border border-[#4a3524]">
        <div className="h-full transition-[width] duration-700" style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #5e0b0f, #991b1b 55%, #c99449)' }} />
      </div>
    </div>
  );
}

function Swatch({ label, color, chosen, lockedBy, onPick }: { label: string; color: string; chosen: boolean; lockedBy?: string; onPick: () => void }) {
  return (
    <button
      type="button"
      disabled={Boolean(lockedBy)}
      onClick={onPick}
      aria-pressed={chosen}
      title={lockedBy ? `${label}: reach ${lockedBy}` : label}
      aria-label={lockedBy ? `${label}, locked until ${lockedBy}` : label}
      className={
        'w-6 h-6 border-2 flex items-center justify-center transition-colors ' +
        (chosen ? 'border-amber-300 ring-1 ring-amber-400/70' : 'border-[#5a3b2a]') +
        (lockedBy ? ' opacity-45 cursor-default' : ' cursor-pointer hover:border-amber-200')
      }
      style={{ background: lockedBy ? '#120b0c' : color }}
    >
      {lockedBy && (
        <svg viewBox="0 0 12 14" className="w-2.5 h-3" aria-hidden="true">
          <path d="M3 6V4a3 3 0 0 1 6 0v2M2 6h8v7H2z" fill="none" stroke="#8c7352" strokeWidth="1.5" />
        </svg>
      )}
    </button>
  );
}

export function StandingPanel({ progress, onLook }: { progress: ParlorProgress; onLook: (look: Look) => void }) {
  const look = { felt: progress.felt, back: progress.back };
  const felts = feltsOf(progress.marks);
  const backs = backsOf(progress.marks);
  return (
    <div className="mt-4 px-4 py-2.5 bg-[#0d0708]/92 border border-[#6e5238]/85 flex items-center gap-6 text-left">
      <Marks marks={progress.marks} />
      <div className="flex items-center gap-4 shrink-0">
        <div>
          <div className="text-[9px] uppercase tracking-[0.18em] text-[#a89485] mb-1">Felt</div>
          <div className="flex gap-1">
            {(Object.keys(FELTS) as FeltId[]).map((id) => (
              <Swatch key={id} label={`${FELTS[id].name} felt`} color={FELTS[id].swatch} chosen={look.felt === id}
                lockedBy={felts.includes(id) ? undefined : rankOfFelt(id).name} onPick={() => onLook({ ...look, felt: id })} />
            ))}
          </div>
        </div>
        <div>
          <div className="text-[9px] uppercase tracking-[0.18em] text-[#a89485] mb-1">Card back</div>
          <div className="flex gap-1">
            {(Object.keys(BACKS) as BackId[]).map((id) => (
              <Swatch key={id} label={`${BACKS[id].name} back`} color={BACKS[id].swatch} chosen={look.back === id}
                lockedBy={backs.includes(id) ? undefined : rankOfBack(id).name} onPick={() => onLook({ ...look, back: id })} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** The five solo tables, and which one is next. */
export function TableStair({ rung }: { rung: number }) {
  const t = tableAt(rung);
  return (
    <div className="mt-3 px-2.5 py-2 bg-[#0a0607] border border-[#5a3b2a]">
      <div className="flex items-center justify-between gap-2">
        <span className={`${CINZEL} text-[11.5px] font-black text-amber-200`}>{t.name}</span>
        <span className="flex gap-1" aria-label={`Table ${rung + 1} of ${TABLES.length}`}>
          {TABLES.map((x, i) => (
            <span key={x.name} title={x.name} className={'w-3.5 h-1.5 border ' + (i < rung ? 'bg-amber-600 border-amber-500' : i === rung ? 'bg-amber-200 border-amber-100' : 'bg-transparent border-[#5a3b2a]')} />
          ))}
        </span>
      </div>
      <div className="text-[10px] text-[#cbb69d] leading-snug mt-1">
        Clear it for {t.prize} marks, and {MARKS_PER_RIVAL} for each rival knocked out.{' '}
        {rung < TABLES.length - 1 ? 'The next table plays higher.' : 'There is no higher table.'}
      </div>
    </div>
  );
}

export interface SoloResult {
  game: ParlorGameKey;
  rung: number;
  won: boolean;
  /** Marks earned at this table, and what they stood at before it. */
  gained: number;
  before: number;
  fell: number;
  marks: number;
}

export function TableOver({ result, onNext, onLobby, onWatch }: { result: SoloResult; onNext: () => void; onLobby: () => void; onWatch?: () => void }) {
  const { won, rung, gained, before, marks, fell } = result;
  const terms = tableAt(rung);
  const news = RANKS.slice(rankIndex(before) + 1, rankIndex(marks) + 1);
  const gifts = news.flatMap((r) => [r.felt && `the ${FELTS[r.felt].name} felt`, r.back && `the ${BACKS[r.back].name} card back`]).filter(Boolean);
  const last = rung >= TABLES.length - 1;
  const nextTable = won ? tableAt(rung + 1) : TABLES[0];
  return (
    <div className="absolute inset-0 z-40 bg-black/60 flex items-center justify-center" style={{ animation: 'tblFade 0.35s ease-out both' }}>
      <RitualReliquaryShell variant={won ? 'crimson' : 'obsidian'} className="w-full max-w-md p-6 text-center">
        <div className="relative z-10">
          <div className={`text-[10px] ${CINZEL} uppercase tracking-[0.28em] text-[#e2be7d]`}>{terms.name}</div>
          <h3 className={`${CINZEL} text-2xl font-black uppercase tracking-[0.16em] text-[#f5e6c8] mt-1`}>{won ? 'Table Cleared' : 'Out of Bones'}</h3>
          <p className="text-xs text-[#d8c7ae] mt-2 leading-relaxed">
            {won
              ? fell
                ? `${gained} marks: ${terms.prize} for the table and ${fell * MARKS_PER_RIVAL} for ${plural(fell, 'rival')} knocked out.`
                : `${terms.prize} marks for the table.`
              : gained
                ? `You knocked out ${plural(fell, 'rival')} first: ${plural(gained, 'mark')}.`
                : 'No marks this time.'}
          </p>
          <div className="mt-4 px-3 py-2.5 bg-[#090505]/80 border border-[#4a3524]/75 text-left">
            <Marks marks={marks} />
          </div>
          {news.length > 0 && (
            <div className="mt-3 text-xs font-bold text-amber-200">
              You are now {news[news.length - 1].name}. The house gives you {gifts.join(' and ')}.
            </div>
          )}
          <div className="mt-5 grid grid-cols-2 gap-2">
            <ActionButton label={won ? (last ? `Play ${nextTable.name} again` : `On to ${nextTable.name}`) : `Back to ${nextTable.name}`} tone="pot" wide hotkey="Enter" onClick={onNext} />
            {onWatch && <ActionButton label="Watch the rest" tone="call" compact onClick={onWatch} />}
            <ActionButton label="Lobby" tone="neutral" compact wide={!onWatch} onClick={onLobby} />
          </div>
        </div>
      </RitualReliquaryShell>
    </div>
  );
}

// ------------------------------------------------------------------ online

export function RoomTag({ room, seated, of }: { room: string; seated: number; of: number }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(room).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1400);
      },
      () => undefined,
    );
  };
  return (
    <button type="button" onClick={copy} title="Copy the room code" className="px-3 py-1 bg-[#160c0e] border border-[#7c5c3e] hover:border-amber-300 text-xs text-[#f4d78b] cursor-pointer">
      <span className="font-bold tracking-widest">{room}</span> · {copied ? 'Copied' : `${seated}/${of} here`}
    </button>
  );
}

const WAITING: Record<SessionStatus, [string, string]> = {
  joining: ['Finding your chair', 'Knocking at the room. This takes a few seconds.'],
  silent: ['No answer', 'Nobody is at that table. Check the code, or wait here: we keep knocking.'],
  full: ['No free chair', 'Every chair at that table is taken.'],
  offline: ['Connection lost', 'Trying to reach the relay again.'],
  live: ['Finding your chair', ''],
  solo: ['', ''],
};

export function ConnectingPanel({ status, room, onLobby }: { status: SessionStatus; room: string; onLobby: () => void }) {
  const [title, text] = WAITING[status];
  return (
    <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center p-6">
      <RitualReliquaryShell variant="obsidian" className="w-full max-w-md p-6 text-center">
        <div className="relative z-10" role="status">
          <div className={`${CINZEL} text-2xl font-black tracking-[0.22em] text-[#fef0c7]`}>{room}</div>
          <h3 className={`${CINZEL} mt-3 text-base font-black uppercase tracking-[0.16em] text-amber-200`}>{title}</h3>
          <p className="mt-1.5 mb-5 text-xs text-[#cbb69d]">{text}</p>
          <ActionButton label="Lobby" tone="neutral" compact onClick={onLobby} />
        </div>
      </RitualReliquaryShell>
    </div>
  );
}

/** Shown over a running table while this player's own line is down. */
export function OfflineStrip() {
  return (
    <div role="status" className="absolute left-1/2 -translate-x-1/2 top-[66px] z-40 px-4 py-2 bg-[#2d1012]/95 border-2 border-red-400 text-xs font-bold text-red-100 shadow-[0_8px_24px_rgba(0,0,0,0.9)]">
      Connection lost. The house plays your chair until you are back; reconnecting now.
    </div>
  );
}

export function Staging({
  table, mySeat, isHost, room, maxBots, botNames, bots, minPlayers, onFill, onStart,
}: {
  table: ParlorTable;
  mySeat: number;
  isHost: boolean;
  room: string;
  maxBots: number;
  botNames: string[];
  bots: number;
  minPlayers: number;
  onFill: (n: number) => void;
  onStart: () => void;
}) {
  const people = table.seats.filter((s) => s.kind === 'HUMAN');
  const open = table.seats.length - people.length;
  const host = people.find((s) => s.playerId === table.hostId);
  const ready = people.length + bots >= minPlayers;
  let bot = 0;
  return (
    <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center p-6">
      <RitualReliquaryShell variant="obsidian" className="w-full max-w-lg p-6 text-center">
        <div className="relative z-10">
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#c49a5c]">Send your friends this code</div>
          <div className={`mt-2 inline-block ${CINZEL} text-3xl font-black tracking-[0.25em] text-[#fef0c7] px-6 py-2.5 bg-[#140a0c] border border-[#c49a5c] select-text`}>{room}</div>
          <div className="mt-4 flex items-center justify-center gap-2">
            <span className="text-[10px] uppercase tracking-wider text-[#bfa992]">Bots in empty chairs</span>
            {Array.from({ length: maxBots + 1 }, (_, n) => (
              <button key={n} type="button" disabled={!isHost || n > open} onClick={() => onFill(n)} aria-pressed={bots === n} className={`px-3 ${pillButton(bots === n)}`}>
                {n === 0 ? 'None' : n}
              </button>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-left">
            {table.seats.map((s) => {
              const name = s.kind === 'HUMAN' ? s.name : bot < bots ? botNames[bot++] : null;
              return (
                <div key={s.seat} className={'p-2.5 border text-xs flex items-center justify-between gap-2 ' + (s.kind === 'HUMAN' ? 'bg-[#170d0e] border-[#b08749] text-[#fef0c7]' : name ? 'bg-[#140c10] border-[#6e5238] text-[#d6c5ad]' : 'bg-[#0b0607] border-[#332022] text-[#8a7476]')}>
                  <strong className="truncate">{name ?? 'Open chair'}</strong>
                  <span className="text-[9px] uppercase text-amber-300 shrink-0">
                    {s.kind === 'HUMAN' ? (s.playerId === table.hostId ? 'Host' : s.seat === mySeat ? 'You' : rankName(s.rank)) : name ? 'Bot' : ''}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-5">
            {isHost ? (
              <button type="button" disabled={!ready} onClick={onStart} className={mainButton}>
                {ready ? 'Deal the first hand' : 'Add a bot or wait for a friend'}
              </button>
            ) : (
              <div className="py-2.5 text-xs text-amber-300">Waiting for {host?.name ?? 'the host'} to deal.</div>
            )}
          </div>
        </div>
      </RitualReliquaryShell>
    </div>
  );
}

// ------------------------------------------------------------------ leaving

export function LeaveModal({ text, onStay, onLobby, onTitle }: { text: string; onStay: () => void; onLobby: () => void; onTitle: () => void }) {
  const [music, setMusic] = useState(ChiptuneAudio.musicVolume ?? 0.3);
  const [sfx, setSfx] = useState(ChiptuneAudio.sfxVolume ?? 0.5);
  return (
    <div onClick={onStay} className="absolute inset-0 z-[80] bg-black/85 flex items-center justify-center p-4">
      <RitualReliquaryShell variant="crimson" onClick={(e) => e.stopPropagation()} className="w-full max-w-md p-6 text-center">
        <div className="relative z-10">
          <h3 className={`${CINZEL} text-xl font-black uppercase tracking-[0.18em] text-[#f5e6c8]`}>Leave the table?</h3>
          <p className="text-xs text-[#d0bca2] mt-2 leading-relaxed">{text}</p>
          <div className="w-full mt-4 py-3 px-4 flex flex-col gap-3 text-left bg-[#090505]/80 border border-[#4a3524]/75">
            <RitualBrassSlider label="Music Volume" value={music} onChange={(v) => { setMusic(v); ChiptuneAudio.setMusicVolume(v); }} />
            <RitualBrassSlider label="Sound FX Volume" value={sfx} onChange={(v) => { setSfx(v); ChiptuneAudio.setSfxVolume(v); }} onPointerUp={() => ChiptuneAudio.playSfxPreview()} />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <ActionButton label="Stay" hotkey="Esc" tone="pot" wide onClick={onStay} />
            <ActionButton label="Parlor lobby" tone="fold" compact onClick={onLobby} />
            <ActionButton label="Title screen" tone="fold" compact onClick={onTitle} />
          </div>
        </div>
      </RitualReliquaryShell>
    </div>
  );
}
