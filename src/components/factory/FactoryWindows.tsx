import React, { useState } from 'react';
import { ChiptuneAudio, playSound } from '../../audio/ChiptuneAudio';
import { DEX, getLine, SPECIES } from '../../utils/factory/factoryDex';
import { LEVEL, makeUnit } from '../../utils/factory/factoryEngine';
import { BETTER_MAX, BOUTS, HEAD_AT, OPEN_ROUND, SHELF, TAKEN_PER_BETTER, TEAM } from '../../utils/factory/factoryRun';
import type { Records, Registry, RunRecord } from '../../utils/factory/factoryStore';
import { ABILITIES, ITEMS } from '../../utils/factory/factoryTraits';
import { TYPE_LOOK, typeHit, TYPES } from '../../utils/factory/factoryTypes';
import type { TypeId } from '../../utils/factory/factoryTypes';
import { RitualBrassSlider } from '../BattleFlankUI';
import { Beast, Btn, LineRow, UnitFile } from './FactoryKit';
import { playCry } from './factorySound';

const Window: React.FC<{ title: string; aside?: React.ReactNode; onClose: () => void; children: React.ReactNode; w?: number; h?: number }> = ({ title, aside, onClose, children, w = 1180, h = 650 }) => (
  <div className="absolute inset-0 z-50 flex items-center justify-center" style={{ background: '#070a0be6' }} role="dialog" aria-label={title} onClick={onClose}>
    <div className="bf-plate flex flex-col" style={{ width: w, height: h, maxHeight: 690 }} onClick={e => e.stopPropagation()}>
      <header className="flex items-center gap-4 border-b px-5 py-3" style={{ borderColor: 'var(--seam)' }}><h2 className="bf-title text-[23px] font-bold leading-[26px]">{title}</h2><span className="flex-1 text-[13px]" style={{ color: 'var(--bone-2)' }}>{aside}</span><Btn onClick={onClose} k="Esc" className="!h-[30px]">Close</Btn></header>
      <div className="min-h-0 flex-1 p-5">{children}</div>
    </div>
  </div>
);

/** Families together, in the order the roster is written */
const ORDER = SPECIES.filter(s => !s.from).flatMap(s => getLine(s.id).flat());
export const RegistryWindow: React.FC<{ registry: Registry; onClose: () => void }> = ({ registry, onClose }) => {
  const [at, setAt] = useState(() => ORDER.find(id => registry[id]) ?? ORDER[0]);
  const [kit, setKit] = useState(0);
  const pick = (id: string) => { setAt(id); setKit(0); playCry(id); };
  const how = registry[at] ?? 0;
  const count = (n: number) => Object.values(registry).filter(k => k >= n).length;
  const d = DEX[at];
  return (
    <Window title="Registry" aside={`${count(1)} of ${SPECIES.length} seen, ${count(2)} held`} onClose={onClose}>
      <div className="flex h-full gap-5">
        <div className="bf-scroll grid flex-1 content-start gap-[5px] pr-2" style={{ gridTemplateColumns: 'repeat(9, 1fr)' }}>
          {ORDER.map(id => {
            const k = registry[id] ?? 0;
            return (
              <button key={id} type="button" disabled={!k} onClick={() => pick(id)} title={k ? DEX[id].name : 'Not seen yet'} aria-label={k ? DEX[id].name : 'Not seen yet'} className="relative flex h-[68px] items-end justify-center rounded-[2px] pb-1"
                style={{ background: k ? `${TYPE_LOOK[DEX[id].types[0]].bg}55` : '#141b1e', boxShadow: id === at ? '0 0 0 2px var(--brass)' : undefined }}>
                <Beast sp={id} max={58} dark={!k} style={{ opacity: k ? 1 : 0.45 }} />
                {k > 1 && <i title="Held" className="absolute right-1 top-1 h-[8px] w-[8px] rotate-45" style={{ background: 'var(--brass)' }} />}
              </button>
            );
          })}
        </div>
        <div className="bf-scroll w-[440px] shrink-0">
          {how ? (
            <>
              <p className="bf-card mb-2 px-4 py-2.5 text-[13px] leading-[19px]">{d.note}</p>
              {d.kits.length > 1 && <div className="mb-2 flex gap-2">{d.kits.map((k, i) => <Btn key={i} aria-pressed={kit === i} className="flex-1 !h-[40px] flex-col !gap-0 !px-1 !text-[11.5px]" style={{ borderColor: kit === i ? 'var(--brass)' : undefined, color: kit === i ? 'var(--brass)' : undefined }} onClick={() => setKit(i)}><span>{ABILITIES[k.ability].name}</span><span className="font-normal">{ITEMS[k.item].name}</span></Btn>)}</div>}
              <UnitFile u={makeUnit(at, kit, 0, 'registry')}><LineRow sp={at} known={id => Boolean(registry[id])} onPick={pick} /></UnitFile>
            </>
          ) : <p className="text-[14px]" style={{ color: 'var(--bone-2)' }}>Nothing on file yet. Every creature you meet on the floor is entered here.</p>}
        </div>
      </div>
    </Window>
  );
};

export const TypeWindow: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [at, setAt] = useState<{ a: TypeId | null; d: TypeId | null }>({ a: null, d: null });
  const look: Record<number, [string, string, string]> = { 2: ['2', '#6fae4a', '#0a1504'], 0.5: ['½', '#a5492f', '#fff0e4'], 0: ['0', '#0a0e10', '#8e979a'], 1: ['', 'transparent', ''] };
  const word = at.a && at.d ? `${at.a} against ${at.d}: ${{ 2: 'double damage', 1: 'ordinary damage', 0.5: 'half damage', 0: 'no effect' }[typeHit(at.a, at.d)]}` : 'Attacks down the side, defenders along the top. A creature with two types multiplies both.';
  return (
    <Window title="Type chart" aside={word} onClose={onClose}>
      <div className="grid gap-[2px]" style={{ gridTemplateColumns: '92px repeat(17, 1fr)', gridAutoRows: 28 }} onMouseLeave={() => setAt({ a: null, d: null })}>
        <span />
        {TYPES.map(d => <span key={d} className="flex items-center justify-center overflow-hidden text-[10.5px] font-bold" style={{ background: TYPE_LOOK[d].bg, color: TYPE_LOOK[d].ink, opacity: at.d && at.d !== d ? 0.5 : 1 }} title={d}>{d}</span>)}
        {TYPES.map(a => (
          <React.Fragment key={a}>
            <span className="flex items-center justify-center text-[12px] font-bold" style={{ background: TYPE_LOOK[a].bg, color: TYPE_LOOK[a].ink, opacity: at.a && at.a !== a ? 0.5 : 1 }}>{a}</span>
            {TYPES.map(d => {
              const [t, bg, ink] = look[typeHit(a, d)];
              return <span key={d} onMouseEnter={() => setAt({ a, d })} className="flex items-center justify-center text-[14px] font-bold" style={{ background: bg === 'transparent' ? (at.a === a || at.d === d ? '#35454b' : '#202a2e') : bg, color: ink }}>{t}</span>;
            })}
          </React.Fragment>
        ))}
      </div>
    </Window>
  );
};

const RunRow: React.FC<{ r: RunRecord }> = ({ r }) => (
  <div className="flex items-center gap-3 border-b py-2 text-[12.5px]" style={{ borderColor: 'var(--seam)' }}>
    <span className="flex w-[150px] items-end gap-1">{r.team.slice(0, 3).map((u, i) => (u.sp && DEX[u.sp] ? <span key={i} title={u.name} className="flex w-[46px] justify-center"><Beast sp={u.sp} max={42} /></span> : null))}</span>
    <span className="min-w-0 flex-1"><b className="block truncate">{r.team.map(u => u.name).join(', ')}</b><span style={{ color: 'var(--bone-2)' }}>{r.roundReached} won, {r.totalKOs} knocked out{r.fallenTo ? `, stopped by ${r.fallenTo}` : ''}</span></span>
    <span className="text-[11.5px]" style={{ color: 'var(--bone-2)' }}>{r.timestamp}</span>
  </div>
);
export const RecordsWindow: React.FC<{ records: Records; onClose: () => void }> = ({ records, onClose }) => (
  <Window title="Records" aside={`${records.totalRuns} runs, ${records.totalWins} times over the Factory Head, ${records.totalTrades} trades, ${records.points} Battle Points`} onClose={onClose}>
    <div className="grid h-full grid-cols-2 gap-8">
      {([['Beat the Factory Head', records.hallOfFame, 'Nobody yet. The first three to beat the Factory Head hang here.'], ['Lately', records.runHistory, 'No runs finished yet.']] as const).map(([title, list, none]) => (
        <section key={title} className="flex min-h-0 flex-col"><h3 className="mb-1 text-[14px] font-bold" style={{ color: 'var(--brass)' }}>{title}</h3><div className="bf-scroll min-h-0 flex-1 pr-2">{list.length ? list.map((r, i) => <RunRow key={r.id + i} r={r} />) : <p className="pt-2 text-[13px]" style={{ color: 'var(--bone-2)' }}>{none}</p>}</div></section>
      ))}
    </div>
  </Window>
);

export const RulesWindow: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <Window title="How it works" onClose={onClose} w={900} h={620}>
    <div className="grid h-full grid-cols-2 content-start gap-x-10 gap-y-5 text-[13.5px] leading-[20px]">
      {([
        ['Rent', `Take ${TEAM} of ${SHELF}. No two share a kind or an item. Every creature is level ${LEVEL} with a set ability, item and four moves, and is mended between bouts.`],
        ['Win a round', `${BOUTS} bouts make a round. Then the ${TEAM} go back and you draw a fresh ${SHELF}: full grown ones from round 4, and anything at all from round ${OPEN_ROUND}.`],
        ['Ask at the desk', 'Before a bout the desk tells you something about the next trainer. All three names in round 1, less each round, and from round 5 only their commonest type.'],
        ['Trade', `After each win but the last of a round you may swap one of yours for one of theirs, unseen but for what it showed you. Every ${TAKEN_PER_BETTER} creatures taken put a better one on your next shelf, up to ${BETTER_MAX}.`],
        ['Fight', 'The rules are those of the fourth generation. Faster goes first unless a move says otherwise, and a switch costs the turn. Super effective doubles a blow; a move of its own type hits half as hard again.'],
        ['Watch the sky', 'Weather called up by a move lasts five turns. Weather an ability brings stays until something else replaces it.'],
        ['Beat the Head', `The Factory Head rents like everyone else, and comes down for bouts ${Object.keys(HEAD_AT).join(' and ')}, with a Silver Print and a Gold one.`],
        ['Come back later', 'The run is kept after every turn. One lost bout ends it.'],
      ] as const).map(([t, x]) => <section key={t}><h3 className="bf-title mb-0.5 text-[18px] font-bold" style={{ color: 'var(--brass)' }}>{t}</h3><p>{x}</p></section>)}
    </div>
  </Window>
);

export const PauseWindow: React.FC<{ inRun: boolean; speed: 1 | 2; onSpeed: (n: 1 | 2) => void; onClose: () => void; onLeave: () => void; onLobby: () => void }> = ({ inRun, speed, onSpeed, onClose, onLeave, onLobby }) => {
  const [music, setMusic] = useState(ChiptuneAudio.musicVolume ?? 0.3);
  const [sfx, setSfx] = useState(ChiptuneAudio.sfxVolume ?? 0.5);
  return (
    <Window title="Paused" onClose={onClose} w={440} h={inRun ? 440 : 400}>
      <div className="flex h-full flex-col gap-5">
        <RitualBrassSlider label="Music" value={music} onChange={(v: number) => { setMusic(v); ChiptuneAudio.setMusicVolume(v); }} />
        <RitualBrassSlider label="Sound" value={sfx} onChange={(v: number) => { setSfx(v); ChiptuneAudio.setSfxVolume(v); }} onPointerUp={() => playSound('hit')} />
        <div className="flex items-center gap-3 text-[13px]"><span className="flex-1">Bout speed</span>{([1, 2] as const).map(n => <Btn key={n} aria-pressed={speed === n} style={{ borderColor: speed === n ? 'var(--brass)' : undefined, color: speed === n ? 'var(--brass)' : undefined }} onClick={() => onSpeed(n)}>{n === 1 ? 'Ordinary' : 'Fast'}</Btn>)}</div>
        <span className="flex-1" />
        {inRun && <p className="text-[12.5px]" style={{ color: 'var(--bone-2)' }}>The run is kept. You can come back to it.</p>}
        <div className="flex gap-2"><Btn main autoFocus className="flex-1" onClick={onClose}>Go on</Btn>{inRun && <Btn onClick={onLobby}>Lobby</Btn>}<Btn onClick={onLeave}>Leave the Factory</Btn></div>
      </div>
    </Window>
  );
};
