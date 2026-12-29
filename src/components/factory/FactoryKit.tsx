import React from 'react';
import boxes from '../../data/cardArtBoxes.json';
import { BASE } from '../../data/gameData';
import { DEX, getLine } from '../../utils/factory/factoryDex';
import type { Unit } from '../../utils/factory/factoryEngine';
import { describeMove, getMove, STAT_NAME } from '../../utils/factory/factoryMoves';
import type { MoveCat, Status } from '../../utils/factory/factoryMoves';
import { ABILITIES, ITEMS, TRAINING } from '../../utils/factory/factoryTraits';
import type { BaseStat } from '../../utils/factory/factoryTraits';
import { getMatchups, TYPE_LOOK } from '../../utils/factory/factoryTypes';
import type { TypeId } from '../../utils/factory/factoryTypes';

/** Battle Factory: the pieces every window is made of. */
export const artOf = (sp: string) => `${BASE}/assets/cardart/${sp}.webp`;
export const sizeOf = (sp: string) => (boxes as unknown as Record<string, { w: number; h: number; b: number }>)[sp];

/** A creature standing on its own feet at the bottom middle of its box. `px` screen pixels to one art pixel: 1 or 2 stay sharp. */
export const Beast: React.FC<{ sp: string; px?: number; max?: number; flip?: boolean; dark?: boolean; className?: string; style?: React.CSSProperties }> = ({ sp, px = 1, max, flip, dark, className = '', style }) => {
  const { w, h } = sizeOf(sp);
  const scale = max ? Math.min(px, max / Math.max(w, h)) : px;
  return (
    <img src={artOf(sp)} alt={dark ? 'Unknown creature' : DEX[sp].name} draggable={false} width={Math.round(w * scale)} height={Math.round(h * scale)}
      className={`${scale % 1 === 0 ? 'bf-pixel' : ''} max-w-none shrink-0 ${className}`}
      style={{ transform: flip ? 'scaleX(-1)' : undefined, filter: dark ? 'brightness(0)' : undefined, ...style }} />
  );
};

export const TypeTag: React.FC<{ t: TypeId; small?: boolean }> = ({ t, small }) => (
  <span className={`inline-flex items-center justify-center font-bold rounded-[2px] ${small ? 'h-[16px] px-1.5 text-[10.5px]' : 'h-[20px] px-2 text-[12px]'}`} style={{ background: TYPE_LOOK[t].bg, color: TYPE_LOOK[t].ink }}>{t}</span>
);

const STATUS_LOOK: Record<Status, [string, string, string]> = {
  BRN: ['Burned', '#e0693a', '#200a02'], PAR: ['Paralysed', '#e5c03c', '#1e1702'], PSN: ['Poisoned', '#b06ac4', '#17051d'], TOX: ['Badly poisoned', '#9444ae', '#fbeaff'],
  SLP: ['Asleep', '#8d9ab8', '#0d1220'], FRZ: ['Frozen', '#8fd6e6', '#042027'],
};
export const StatusTag: React.FC<{ s: Status }> = ({ s }) => <span className="inline-flex h-[17px] items-center rounded-[2px] px-1.5 text-[11px] font-bold" style={{ background: STATUS_LOOK[s][1], color: STATUS_LOOK[s][2] }}>{STATUS_LOOK[s][0]}</span>;

export const HpBar: React.FC<{ hp: number; max: number; h?: number; slow?: boolean }> = ({ hp, max, h = 8, slow }) => {
  const f = Math.max(0, hp / max);
  return (
    <div className="w-full overflow-hidden rounded-[2px]" style={{ height: h, background: '#0a0e10', boxShadow: 'inset 0 0 0 1px #0008' }}>
      <div className="h-full w-full origin-left" style={{ transform: `scaleX(${f})`, background: f > 0.5 ? '#7fbf5a' : f > 0.2 ? '#e0b13c' : '#d2492e', transition: slow ? 'transform 0.45s ease-out, background 0.3s' : undefined }} />
    </div>
  );
};

export const Btn: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { main?: boolean; k?: string }> = ({ main, k, children, className = '', ...rest }) => (
  <button type="button" data-main={main || undefined} {...rest} className={`bf-btn inline-flex items-center justify-center gap-2 ${className}`}>{children}{k && <span className="bf-key">{k}</span>}</button>
);

export const CAT_WORD: Record<MoveCat, string> = { P: 'Physical', S: 'Special', X: 'Status' };
const CAT_TONE: Record<MoveCat, string> = { P: '#a23f22', S: '#34569c', X: '#6b6252' };
const STATS: [BaseStat, string][] = [['hp', 'HP'], ['atk', STAT_NAME.atk], ['def', STAT_NAME.def], ['spa', STAT_NAME.spa], ['spd', STAT_NAME.spd], ['spe', STAT_NAME.spe]];
const STAT_FULL = 230;

/** One move on paper: what it is, and in words what it does */
export const MoveLine: React.FC<{ id: string }> = ({ id }) => {
  const m = getMove(id);
  return (
    <div className="border-t py-[5px]" style={{ borderColor: '#221b1326' }}>
      <div className="flex items-center gap-2 text-[13px] font-bold leading-[17px]">
        <TypeTag t={m.type} small />
        <span className="flex-1 truncate">{m.name}</span>
        <span className="text-[11px]" style={{ color: CAT_TONE[m.cat] }}>{CAT_WORD[m.cat]}</span>
        <span className="w-[66px] text-right text-[11px] tabular-nums">{m.cat !== 'X' && `Pow ${m.bp || 'varies'}`}</span>
        <span className="w-[58px] text-right text-[11px] tabular-nums">{m.acc ? `Acc ${m.acc}%` : 'Acc sure'}</span>
      </div>
      <div className="mt-[1px] text-[11px] leading-[14px]" style={{ color: 'var(--ink-2)' }}>{describeMove(m)}</div>
    </div>
  );
};

/** Family tree in a row of small pictures, this one ringed */
export const LineRow: React.FC<{ sp: string; known?: (id: string) => boolean; onPick?: (id: string) => void }> = ({ sp, known = () => true, onPick }) => {
  const rows = getLine(sp);
  if (rows.length < 2) return <div className="text-[11.5px]" style={{ color: 'var(--ink-2)' }}>The only one of its kind.</div>;
  return (
    <div className="flex items-center gap-1">
      {rows.map((row, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span aria-hidden="true" className="px-0.5 text-[14px]" style={{ color: 'var(--ink-2)' }}>▸</span>}
          <div className="flex gap-1">
            {row.map(id => (
              <button key={id} type="button" disabled={!onPick || !known(id)} onClick={() => onPick?.(id)} title={known(id) ? DEX[id].name : 'Not seen yet'}
                className="flex h-[44px] w-[46px] items-end justify-center rounded-[2px] pb-[2px]" style={{ background: id === sp ? 'var(--paper-3)' : '#221b1312', boxShadow: id === sp ? 'inset 0 0 0 2px var(--ink-2)' : undefined }}>
                <Beast sp={id} max={38} dark={!known(id)} style={{ opacity: known(id) ? 1 : 0.4 }} />
              </button>
            ))}
          </div>
        </React.Fragment>
      ))}
    </div>
  );
};

const Matchups: React.FC<{ types: TypeId[] }> = ({ types }) => {
  const { weak, resist, immune } = getMatchups(types);
  const row = (word: string, list: { t: TypeId; m: number }[]) => list.length > 0 && (
    <div className="flex items-start gap-2">
      <span className="w-[62px] shrink-0 pt-[2px] text-[11px]" style={{ color: 'var(--ink-2)' }}>{word}</span>
      <span className="flex flex-wrap gap-[3px]">{list.map(({ t, m }) => <span key={t} className="inline-flex items-center gap-[2px]"><TypeTag t={t} small />{(m === 4 || m === 0.25) && <b className="text-[10px]">{m === 4 ? '×4' : '×¼'}</b>}</span>)}</span>
    </div>
  );
  return <div className="flex flex-col gap-1">{row('Weak to', weak)}{row('Resists', resist)}{row('Immune to', immune)}</div>;
};

/** What a trainer's creature let you see of itself. The desk shows no more than this before a swap. */
export const SeenFile: React.FC<{ u: Unit; className?: string }> = ({ u, className = '' }) => {
  const d = DEX[u.sp];
  return (
    <div className={`bf-card flex flex-col gap-3 p-4 ${className}`}>
      <div className="flex gap-3">
        <div className="flex h-[150px] w-[176px] shrink-0 items-end justify-center overflow-hidden rounded-[2px] pb-1" style={{ background: `linear-gradient(180deg, ${TYPE_LOOK[d.types[0]].bg}44, ${TYPE_LOOK[d.types[0]].bg}99)` }}><Beast sp={u.sp} max={144} /></div>
        <div className="min-w-0 flex-1">
          <div className="bf-title text-[21px] font-bold leading-[24px]">{u.name}</div>
          <div className="mt-1 flex gap-1">{d.types.map(t => <TypeTag key={t} t={t} />)}</div>
          <p className="mt-3 text-[12px] leading-[17px]" style={{ color: 'var(--ink-2)' }}>Its file stays shut until it is yours. This is what it showed you in the bout.</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 text-[11px] leading-[14px]" style={{ color: 'var(--ink-2)' }}>
        <div>{u.seen.ability ? <><b className="text-[12.5px]" style={{ color: 'var(--ink)' }}>{ABILITIES[u.ability].name}</b><br />{ABILITIES[u.ability].desc}</> : 'Ability not seen.'}</div>
        <div>{u.seen.item && u.item ? <><b className="text-[12.5px]" style={{ color: 'var(--ink)' }}>{ITEMS[u.item].name}</b><br />{ITEMS[u.item].desc}</> : 'Item not seen.'}</div>
      </div>
      <div>{u.seen.moves.length ? u.seen.moves.map(m => <MoveLine key={m} id={m} />) : <p className="text-[12px]" style={{ color: 'var(--ink-2)' }}>It never got a move in.</p>}</div>
      <Matchups types={d.types} />
    </div>
  );
};

/** The whole rental file of one creature */
export const UnitFile: React.FC<{ u: Unit; children?: React.ReactNode; className?: string }> = ({ u, children, className = '' }) => {
  const d = DEX[u.sp];
  const tr = TRAINING[d.kits[u.kit].training];
  return (
    <div className={`bf-card flex flex-col gap-2 p-4 ${className}`}>
      <div className="flex gap-3">
        <div className="flex h-[150px] w-[176px] shrink-0 items-end justify-center overflow-hidden rounded-[2px] pb-1" style={{ background: `linear-gradient(180deg, ${TYPE_LOOK[d.types[0]].bg}44, ${TYPE_LOOK[d.types[0]].bg}99)` }}><Beast sp={u.sp} max={144} /></div>
        <div className="min-w-0 flex-1">
          <div className="bf-title text-[21px] font-bold leading-[24px]">{u.name}</div>
          <div className="mt-1 flex gap-1">{u.types.map(t => <TypeTag key={t} t={t} />)}</div>
          <div className="mt-2 grid gap-[3px]">
            {STATS.map(([s, word]) => (
              <div key={s} className="flex items-center gap-1.5 text-[11.5px] leading-[13px]">
                <span className="w-[56px]" style={{ color: tr.plus === s ? '#a23f22' : tr.minus === s ? '#34569c' : 'var(--ink-2)' }} title={tr.plus === s ? `Raised by a ${tr.nature} nature` : tr.minus === s ? `Lowered by a ${tr.nature} nature` : undefined}>{word}</span>
                <span className="h-[7px] flex-1 overflow-hidden rounded-[1px]" style={{ background: '#221b1322' }}><i className="block h-full" style={{ width: `${Math.min(100, (u.stats[s] / STAT_FULL) * 100)}%`, background: 'var(--ink-2)' }} /></span>
                <b className="w-[25px] text-right tabular-nums">{u.stats[s]}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 text-[11px] leading-[14px]" style={{ color: 'var(--ink-2)' }}>
        <div><b className="text-[12.5px]" style={{ color: 'var(--ink)' }}>{ABILITIES[u.ability].name}</b><br />{ABILITIES[u.ability].desc}</div>
        <div>{u.item ? <><b className="text-[12.5px]" style={{ color: 'var(--ink)' }}>{ITEMS[u.item].name}</b><br />{ITEMS[u.item].desc}</> : 'Holds nothing.'}</div>
      </div>
      <div>{u.moves.map(m => <MoveLine key={m.id} id={m.id} />)}</div>
      <Matchups types={u.types} />
      {children}
    </div>
  );
};

/** A creature at a glance, to pick from a row of them */
export const UnitCard: React.FC<{ u: Unit; on?: boolean; tag?: React.ReactNode; onClick?: () => void; onLook?: () => void; children?: React.ReactNode; disabled?: boolean; /** For two rows on one screen */ low?: boolean }> = ({ u, on, tag, onClick, onLook, children, disabled, low }) => {
  const d = DEX[u.sp];
  return (
    <button type="button" className="bf-card flex flex-col overflow-hidden text-left" data-on={on} onClick={onClick} onMouseEnter={onLook} onFocus={onLook} disabled={disabled} aria-pressed={on}>
      <div className={`relative flex w-full items-end justify-center ${low ? 'h-[118px]' : 'h-[142px]'}`} style={{ background: `linear-gradient(180deg, ${TYPE_LOOK[d.types[0]].bg}55, ${TYPE_LOOK[d.types[d.types.length - 1]].bg}aa)` }}>
        <span aria-hidden="true" className="absolute bottom-[3px] h-[13px] w-[110px] rounded-[50%]" style={{ background: '#221b1333' }} />
        <Beast sp={u.sp} max={low ? 110 : 134} className="relative mb-[7px]" />
        {tag && <span className="absolute left-0 top-0 rounded-br-[3px] px-2 py-1 text-[12px] font-bold" style={{ background: 'var(--ink)', color: 'var(--brass)' }}>{tag}</span>}
      </div>
      <div className="w-full px-3 py-2">
        <div className="bf-title truncate text-[17px] font-bold leading-[20px]">{u.name}</div>
        <div className="mt-1 flex gap-1">{u.types.map(t => <TypeTag key={t} t={t} small />)}</div>
        {children}
      </div>
    </button>
  );
};
