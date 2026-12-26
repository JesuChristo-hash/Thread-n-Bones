import React from 'react';

/**
 * Caverns of Tob — the bottom action bar (Phase 15).
 *
 * One cell shape, one grid, always two rows of the same height, so the bar never reflows:
 *   Row 1: nine slots of powers (1-9) and skill actions (Shift+1-9), then Wait. Past nine, the last slot turns the page.
 *   Row 2: Target (two columns), Attack, Auto, Fire, Stance, Charge, Juke, Disarm, Sprint.
 * Every cell reads [key] label status. Anything new must be one of these cells; labels are at most
 * ACTION_LABEL_MAX characters so they fit their column in full (only a target's name may truncate).
 */
export const ACTION_BAR_COLUMNS = 10;
export const ABILITY_SLOTS = 9;
export const ACTION_LABEL_MAX = 10;

export type ActionCellState = 'ready' | 'active' | 'cooling' | 'off' | 'empty';

export interface ActionCellSpec {
  id: string;
  /** Keycap text; blank when the cell has no key. */
  k: string;
  label: string;
  status?: string;
  state: ActionCellState;
  title: string;
  /** Grid columns taken (default 1). */
  span?: number;
  /** 'ability' tints the label violet, 'target' frames the cell in red. */
  kind?: 'ability' | 'target';
  /** 0-1: thin gauge along the bottom edge (the target's health). */
  gauge?: number;
  onClick?: () => void;
}

const SHELL: Record<ActionCellState, string> = {
  ready: 'bg-[#0e2228] hover:bg-[#163640] border-[#2d6270] cursor-pointer',
  active: 'bg-[#2a2a12] border-[#fde047] cursor-pointer',
  cooling: 'bg-[#0a181d] border-[#1f444f] cursor-default',
  off: 'bg-[#081418] border-[#16333b] cursor-default',
  empty: 'bg-transparent border-[#122a31] cursor-default',
};
const LABEL: Record<ActionCellState, string> = {
  ready: 'text-[#e4f1f3]',
  active: 'text-[#fde047]',
  cooling: 'text-[#7fa4ad]',
  off: 'text-[#4d6e75]',
  empty: 'text-transparent',
};
const STATUS: Record<ActionCellState, string> = {
  ready: 'text-[#5eead4]',
  active: 'text-[#fef08a]',
  cooling: 'text-[#fbbf24]',
  off: 'text-[#4d6e75]',
  empty: 'text-transparent',
};

const ActionCell: React.FC<{ spec: ActionCellSpec }> = ({ spec }) => {
  const { state, kind } = spec;
  const live = (state === 'ready' || state === 'active') && Boolean(spec.onClick);
  const framed = kind === 'target' && state !== 'off';
  return (
    <button
      type="button"
      disabled={!live}
      onClick={spec.onClick}
      title={spec.title}
      aria-label={spec.title}
      data-action={spec.id}
      style={spec.span ? { gridColumn: `span ${spec.span}` } : undefined}
      className={`relative h-[20px] min-w-0 px-1 border flex items-center gap-1 text-left leading-none overflow-hidden transition-colors ${
        spec.label.length >= 9 && spec.status ? 'text-[9px]' : 'text-[10px]'
      } ${
        framed ? 'bg-[#1a0d12] hover:bg-[#2a1219] border-[#7f2d42] cursor-pointer' : SHELL[state]
      }`}
    >
      {spec.k && (
        <span
          className={`shrink-0 min-w-[16px] h-[13px] px-[2px] flex items-center justify-center border text-[9px] ${
            live ? 'border-[#2a5660] bg-[#071216] text-[#fde047]' : 'border-[#16333b] bg-transparent text-[#4d6e75]'
          }`}
        >
          {spec.k}
        </span>
      )}
      <span
        data-combat-label={kind === 'target' || state === 'empty' ? undefined : 'action'}
        className={`flex-1 min-w-0 font-bold leading-[14px] ${kind === 'target' ? 'truncate' : 'whitespace-nowrap shrink-0'} ${
          framed ? 'text-[#fda4af]' : kind === 'ability' && state === 'ready' ? 'text-[#d8b4fe]' : LABEL[state]
        }`}
      >
        {spec.label}
      </span>
      {spec.status && (
        <span className={`shrink-0 whitespace-nowrap ${framed ? 'text-[#e4f1f3]' : STATUS[state]}`}>{spec.status}</span>
      )}
      {spec.gauge !== undefined && (
        <span
          className="absolute left-0 bottom-0 h-[2px] bg-[#f87171]"
          style={{ width: `${Math.round(Math.max(0, Math.min(1, spec.gauge)) * 100)}%` }}
        />
      )}
    </button>
  );
};

/** Pads abilities out to ABILITY_SLOTS numbered slots, so a new mutation fills a slot and moves nothing. */
export const TobActionBar: React.FC<{
  abilities: ActionCellSpec[];
  wait: ActionCellSpec;
  commands: ActionCellSpec[];
}> = ({ abilities, wait, commands }) => {
  const slots: ActionCellSpec[] = [...abilities];
  for (let i = slots.length; i < ABILITY_SLOTS; i++) {
    slots.push({ id: `slot-${i + 1}`, k: '', label: '', state: 'empty', title: 'Empty slot: powers and skill actions go here' });
  }
  const row = 'grid gap-1';
  const columns = (n: number) => ({ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` });
  return (
    <div className="h-[50px] shrink-0 px-2 py-[3px] flex flex-col gap-1 overflow-hidden">
      <div className={row} style={columns(ACTION_BAR_COLUMNS)}>
        <div className={row} style={{ ...columns(slots.length), gridColumn: `span ${ABILITY_SLOTS}` }}>
          {slots.map((s) => (
            <ActionCell key={s.id} spec={s} />
          ))}
        </div>
        <ActionCell spec={wait} />
      </div>
      <div className={row} style={columns(ACTION_BAR_COLUMNS)}>
        {commands.map((c) => (
          <ActionCell key={c.id} spec={c} />
        ))}
      </div>
    </div>
  );
};

/** A long modded name cut to the word that says what it is: "Masterwork Sharp Fullerite Broadsword" -> "Broadsword". */
export function shortWeaponName(name: string): string {
  const base = name.split(' of ')[0].trim().split(/\s+/);
  const word = base[base.length - 1] || name;
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/** Weapon dice as the pilgrim reads them everywhere; a volley shows its shots first ("3×1d5"). */
export function formatDice(w: { diceCount?: number; diceSides?: number; dmgBonus?: number; volley?: number }): string {
  const b = w.dmgBonus ?? 0;
  return `${(w.volley ?? 1) > 1 ? `${w.volley}×` : ''}${w.diceCount ?? 1}d${w.diceSides ?? 4}${b > 0 ? `+${b}` : b < 0 ? b : ''}`;
}
