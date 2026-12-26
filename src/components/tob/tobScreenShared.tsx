/**
 * Caverns of Tob: small pieces and tables the screen shares with its windows.
 */
import React from 'react';
import { useRef, useState } from 'react';
import { type EffectRow, describeEffect } from './tobEffectRows';
import {
  ACTOR_RASTER_H, ACTOR_RASTER_W, type ActorSpriteInput, buildActorPortraitRects, resolveActorVisual,
} from '../../utils/tob/tobActorSprites';
import type { PackSectionId } from '../../utils/tob/tobEquipment';
import type { SumpVerdict } from '../../utils/tob/tobSump';
import { type ItemSpriteInput, buildItemSpriteRects } from '../../utils/tob/tobItemSprites';
import { type ModalIconId, buildModalIconRects } from '../../utils/tob/tobModalIcons';
import { canChooseQuietEnding } from '../../utils/tob/tobCompanionArc';
import {
  ALL_NON_PLAYER_FACTIONS, type Attributes, type BodyPart, CYBERNETIC_DEFS, type CyberneticId, type FactionId,
  type LiquidKind, type LogTone, MUTATION_DEFS, type MutationId, type TobActor, type TobGameState, type TobItem,
} from '../../utils/tobEngine';
import { VIEW_COLS, VIEW_ROWS } from '../../utils/tob/tobCamera';
import { formatDice } from '../TobActionBar';

export const TILE_W = 22;

export const TILE_H = 26;

export const CANVAS_W = VIEW_COLS * TILE_W;

export const CANVAS_H = VIEW_ROWS * TILE_H;

export const LIQUID_COLORS: Record<LiquidKind, string> = {
  water: '#38bdf8',
  brackish_water: '#6b8f71',
  blood: '#dc2626',
  oil: '#78716c',
  acid: '#a3e635',
  cloning_draught: '#f472b6',
  neutron_flux: '#e879f9',
  lava: '#f97316',
  warm_static: '#2dd4bf',
};

export const LOG_TONE_CLASS: Record<LogTone, string> = {
  info: 'text-[#cde0e4]',
  combat: 'text-[#fde68a]',
  crit: 'text-[#fbbf24] font-bold',
  damage: 'text-[#f87171]',
  loot: 'text-[#4ade80]',
  system: 'text-[#5eead4]',
  mutation: 'text-[#d8b4fe]',
  water: 'text-[#38bdf8]',
};

export const ALL_MUTATIONS = Object.keys(MUTATION_DEFS) as MutationId[];

export const ALL_CYBERNETICS = Object.keys(CYBERNETIC_DEFS) as CyberneticId[];

export const DISPLAY_FACTIONS: Array<Exclude<FactionId, 'player'>> = ALL_NON_PLAYER_FACTIONS;

// ============================================================================
// Phase 14.1: Crisp 16x20 (+1px halo -> 18x22) Actor Portrait (SVG)
// Used in Chargen, HUD, Equipment, Inspect card, and Trade modal.
// ============================================================================
export const ActorPortrait: React.FC<{ actor: ActorSpriteInput; size?: number }> = ({
  actor,
  size = 22,
}) => {
  const visual = resolveActorVisual(actor);
  const rects = buildActorPortraitRects(visual);
  const width = Math.max(10, Math.round((size * ACTOR_RASTER_W) / ACTOR_RASTER_H));
  return (
    <svg
      width={width}
      height={size}
      viewBox={`0 0 ${ACTOR_RASTER_W} ${ACTOR_RASTER_H}`}
      shapeRendering="crispEdges"
      style={{ opacity: visual.alpha }}
      className="shrink-0"
    >
      {rects.map((rect, i) => (
        <rect
          key={i}
          x={rect.x}
          y={rect.y}
          width={1}
          height={1}
          fill={rect.fill}
          fillOpacity={rect.opacity}
        />
      ))}
    </svg>
  );
};

export const PilgrimPortrait = ActorPortrait;

/**
 * Pass A: inline pixel-calligraphy item sprite (SVG) backed by tobItemSprites.ts.
 * Falls back to ASCII glyph only if the item kind is genuinely unmapped.
 */
export const ItemSprite: React.FC<{
  item: ItemSpriteInput & { glyph?: string };
  size?: number;
  className?: string;
}> = ({ item, size = 16, className }) => {
  const built = buildItemSpriteRects(item, true);
  if (!built) {
    return (
      <span
        data-item-sprite-fallback="1"
        className={`inline-flex items-center justify-center font-bold shrink-0 ${className ?? ''}`}
        style={{ width: size, height: size, color: item.unidentified ? '#e879f9' : item.color }}
      >
        {item.unidentified ? '?' : item.glyph ?? '?'}
      </span>
    );
  }
  const width = Math.max(8, Math.round((size * built.w) / built.h));
  return (
    <svg
      width={width}
      height={size}
      viewBox={`0 0 ${built.w} ${built.h}`}
      shapeRendering="crispEdges"
      data-item-sprite={built.key}
      className={`shrink-0 ${className ?? ''}`}
    >
      {built.rects.map((rect, i) => (
        <rect key={i} x={rect.x} y={rect.y} width={1} height={1} fill={rect.fill} />
      ))}
    </svg>
  );
};

/**
 * Pass B: crisp negative-space pixel-calligraphy icon for modals, tombstones, and death cards.
 */
export const ModalPixelIcon: React.FC<{
  id: ModalIconId;
  size?: number;
  className?: string;
}> = ({ id, size = 32, className }) => {
  const built = buildModalIconRects(id, true);
  const width = Math.max(12, Math.round((size * built.w) / built.h));
  return (
    <svg
      width={width}
      height={size}
      viewBox={`0 0 ${built.w} ${built.h}`}
      shapeRendering="crispEdges"
      data-modal-icon={id}
      className={`shrink-0 ${className ?? ''}`}
    >
      {built.rects.map((rect, i) => (
        <rect key={i} x={rect.x} y={rect.y} width={1} height={1} fill={rect.fill} />
      ))}
    </svg>
  );
};

// ============================================================================
// Phase 2.1: 12x12 Procedural Pixel World, Loot, & Bestiary Sprites
// ============================================================================
// Local 22x26 tiles, autotiled walls/liquids, flora, props & ground items live in src/utils/tob/tobLocalTiles.ts.
export function renderGearComparison(item: TobItem, actor: TobActor): React.ReactNode {
  if (item.unidentified || (item.kind !== 'weapon' && item.kind !== 'armor') || !item.slot) {
    return null;
  }

  const equippedParts = actor.bodyParts.filter(
    (bp) => !bp.severed && bp.slot === item.slot && bp.equipped && bp.equipped.kind === item.kind
  );

  const shortLabel = (raw: string) =>
    raw
      .replace(/Lower Right|lower_r|r2/i, 'Low R')
      .replace(/Lower Left|lower_l|l2/i, 'Low L')
      .replace(/^r_|Right/i, 'R')
      .replace(/^l_|Left/i, 'L')
      .replace(/[_\s]*(Hand|Arm)/gi, '')
      .replace(/_2$/i, ' 2')
      .trim() || raw;

  const fmtDelta = (key: string, label: string, diff: number) => {
    if (diff === 0) return null;
    const pos = diff > 0;
    return (
      <span
        key={key}
        className={`px-1 py-0.5 text-[10px] font-bold border ${
          pos
            ? 'bg-[#092418] border-[#4ade80]/60 text-[#86efac]'
            : 'bg-[#2b1014] border-[#f87171]/60 text-[#fca5a5]'
        }`}
      >
        {label} {pos ? `+${diff}` : diff}
      </span>
    );
  };

  const isMultiSlot = item.slot === 'hand' || item.slot === 'arm';

  if (item.kind === 'weapon') {
    const pv = item.basePV ?? 4;
    const volley = Math.max(1, item.volley ?? 1);
    const dice = formatDice(item);
    const avg = volley * ((item.diceCount ?? 1) * (((item.diceSides ?? 4) + 1) / 2) + (item.dmgBonus ?? 0));

    return (
      <div className="flex flex-col gap-1 mt-1">
        <div className="flex flex-wrap items-center gap-1">
          <span className="px-1 py-0.5 text-[10px] bg-[#071419] border border-[#1f444f] text-[#cbd5e1]">
            {dice} &middot; PV {pv}
          </span>
          {item.offhand && (
            <span className="px-1 py-0.5 text-[10px] bg-[#0b1f27] border border-[#2c5d6b] text-[#5eead4]">Off-hand blade</span>
          )}
        </div>
        {equippedParts.map((bp) => {
          const eq = bp.equipped!;
          const eqPv = eq.basePV ?? 4;
          const eqAvg = Math.max(1, eq.volley ?? 1) * ((eq.diceCount ?? 1) * (((eq.diceSides ?? 4) + 1) / 2) + (eq.dmgBonus ?? 0));
          const pvDiff = pv - eqPv;
          const dmgDiff = Math.round((avg - eqAvg) * 10) / 10;
          return (
            <div key={bp.id} className="flex flex-wrap items-center gap-1">
              {isMultiSlot && (
                <span className="text-[9px] uppercase tracking-wider text-[#7fa4ad]">
                  vs {shortLabel(bp.label)}:
                </span>
              )}
              {fmtDelta(`${bp.id}-pv`, 'PV', pvDiff)}
              {fmtDelta(`${bp.id}-dmg`, 'DMG', dmgDiff)}
              {pvDiff === 0 && dmgDiff === 0 && (
                <span className="px-1 py-0.5 text-[10px] bg-[#0b1b21] border border-[#244e59] text-[#8cb0b8]">
                  same
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  const av = item.av ?? 0;
  const dv = item.dv ?? 0;
  const extras: string[] = [];
  if (item.maBonus) extras.push('MA ' + (item.maBonus > 0 ? '+' : '') + item.maBonus);
  if (item.intBonus) extras.push('INT ' + (item.intBonus > 0 ? '+' : '') + item.intBonus);
  if (item.wilBonus) extras.push('WIL ' + (item.wilBonus > 0 ? '+' : '') + item.wilBonus);
  if (item.touBonus) extras.push('TOU ' + (item.touBonus > 0 ? '+' : '') + item.touBonus);
  if (item.agiBonus) extras.push('AGI ' + (item.agiBonus > 0 ? '+' : '') + item.agiBonus);
  if (item.strBonus) extras.push('STR ' + (item.strBonus > 0 ? '+' : '') + item.strBonus);
  if (item.egoBonus) extras.push('EGO ' + (item.egoBonus > 0 ? '+' : '') + item.egoBonus);
  if (item.fovBonus) extras.push('FOV +' + item.fovBonus);
  if (item.quicknessBonus) extras.push('QN +' + item.quicknessBonus);
  if (item.moveSpeedBonus) extras.push('MS +' + item.moveSpeedBonus);
  if (item.aimBonus) extras.push('AIM +' + item.aimBonus);
  if (item.wayfinding) extras.push('LOST -' + Math.round(item.wayfinding * 100) + '%');
  if (item.respirator) extras.push('Respirator');
  if (item.thermalResist) extras.push('Insulated');
  return (
    <div className="flex flex-col gap-1 mt-1">
      <div className="flex flex-wrap items-center gap-1">
        <span className="px-1 py-0.5 text-[10px] bg-[#071419] border border-[#1f444f] text-[#cbd5e1]">
          AV {av >= 0 ? `+${av}` : av} &middot; DV {dv >= 0 ? `+${dv}` : dv}
        </span>
        {extras.length > 0 && (
          <span className="px-1 py-0.5 text-[10px] bg-[#0b1f27] border border-[#2c5d6b] text-[#5eead4]">
            {extras.join(' · ')}
          </span>
        )}
      </div>
      {equippedParts.map((bp) => {
        const eq = bp.equipped!;
        const avDiff = av - (eq.av ?? 0);
        const dvDiff = dv - (eq.dv ?? 0);
        return (
          <div key={bp.id} className="flex flex-wrap items-center gap-1">
            {isMultiSlot && (
              <span className="text-[9px] uppercase tracking-wider text-[#7fa4ad]">
                vs {shortLabel(bp.label)}:
              </span>
            )}
            {fmtDelta(`${bp.id}-av`, 'AV', avDiff)}
            {fmtDelta(`${bp.id}-dv`, 'DV', dvDiff)}
            {avDiff === 0 && dvDiff === 0 && (
              <span className="px-1 py-0.5 text-[10px] bg-[#0b1b21] border border-[#244e59] text-[#8cb0b8]">
                same
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Wrapping effect tags that never clip: whatever does not fit collapses into a "+N" tag whose tooltip lists it.
 * Every tag opens the Afflictions tab, at its own row; "+N" opens it at the first one hidden.
 */
export const EffectChips: React.FC<{ chips: EffectRow[]; onOpen: (key: string | null) => void }> = ({ chips, onOpen }) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(chips.length);
  const signature = chips.map((c) => c.key + c.label).join('|');
  React.useLayoutEffect(() => {
    setVisible(chips.length);
  }, [signature, chips.length]);
  React.useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box || visible < chips.length) return;
    const kids = Array.from(box.children) as HTMLElement[];
    const limit = box.clientHeight;
    const fit = kids.filter((k) => k.offsetTop + k.offsetHeight <= limit + 1).length;
    if (fit < chips.length) setVisible(Math.max(0, fit - 1));
  }, [visible, signature, chips.length]);
  if (chips.length === 0) {
    return (
      <div className="flex-1 text-left">
        <button type="button" data-effect-chip="none" title="Nothing ails you. Click for the Afflictions tab." onClick={() => onOpen(null)} className="text-[10px] leading-[15px] text-[#5e8089] hover:text-white cursor-pointer">Healthy</button>
      </div>
    );
  }
  const hidden = chips.slice(visible);
  return (
    <div
      ref={boxRef}
      className="relative flex-1 min-w-0 min-h-0 flex flex-wrap content-start gap-1 overflow-hidden"
    >
      {chips.slice(0, visible).map((c) => (
        <button
          type="button"
          key={c.key}
          data-effect-chip={c.key}
          data-combat-label="effect-chip"
          title={`${c.name}: ${describeEffect(c)}`}
          onClick={() => onOpen(c.key)}
          className={`shrink-0 px-1 text-[10px] leading-[13px] border whitespace-nowrap cursor-pointer hover:brightness-150 ${c.group === 'trait' ? '' : 'font-bold'}`}
          style={{ color: c.group === 'trait' ? '#9ec2cb' : c.tone, borderColor: `${c.tone}99`, background: `${c.tone}1f` }}
        >
          {c.label}
        </button>
      ))}
      {hidden.length > 0 && (
        <button
          type="button"
          data-effect-chip="more"
          className="px-1 text-[10px] leading-[13px] border border-[#5eead4]/60 text-[#5eead4] font-bold whitespace-nowrap cursor-pointer hover:brightness-150"
          title={`${hidden.map((c) => `${c.name}: ${describeEffect(c)}`).join('\n')}\nClick to read them all.`}
          onClick={() => onOpen(hidden[0].key)}
        >
          +{hidden.length}
        </button>
      )}
    </div>
  );
};

/** Action-bar names, at most ACTION_LABEL_MAX characters so they always fit; tooltips carry the full name. */
export const ABILITY_BAR_LABELS: Partial<Record<MutationId, string>> = {
  light_manipulation: 'Light Beam',
  teleportation: 'Teleport',
  beguiling: 'Beguile',
  electrical_generation: 'Discharge',
  force_bubble: 'Bubble',
  phasing: 'Phase',
  domination: 'Dominate',
  temporal_fugue: 'Fugue',
  spore_bellows: 'Spores',
  dowsing: 'Dowse',
  kinetic_lash: 'Lash',
  dread_hymn: 'Dread Hymn',
  borrowed_years: 'Borrow Yrs',
  cryo_glands: 'Cryo',
  corrosive_gas: 'Gas Cloud',
  sunder_mind: 'Sunder',
  clairvoyance: 'Scry',
  mental_mirror: 'Mirror',
  force_wall: 'Force Wall',
};

/** Icon + keycap pill for the top ribbon; the tooltip carries the full name. */
export const NavPill: React.FC<{
  icon: React.ReactNode;
  k: string;
  title: string;
  tone: string;
  active?: boolean;
  badge?: number;
  className?: string;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
}> = ({ icon, k, title, tone, active, badge, className, onClick }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    onClick={onClick}
    className={`h-[18px] px-1 border flex items-center gap-1 text-[10px] leading-none font-bold cursor-pointer ${
      active ? 'bg-[#173d4a] border-[#5eead4]' : 'bg-[#0e2228] hover:bg-[#173640] border-[#2a5660]'
    } ${className ?? ''}`}
    style={{ color: tone }}
  >
    {icon}
    {badge ? <span className="text-[#fef08a]">{badge}</span> : null}
    <span className="text-[#fde047]">{k}</span>
  </button>
);

/** One "LABEL value" telemetry cell. */
export const Stat: React.FC<{ k: string; tone?: string; title?: string; children: React.ReactNode }> = ({ k, tone, title, children }) => (
  <span className="text-[#7fa4ad]" title={title}>
    {k} <strong style={{ color: tone ?? '#ffffff' }}>{children}</strong>
  </span>
);

export const ATTRIBUTE_ROWS: ReadonlyArray<[keyof Attributes, string]> = [
  ['str', 'Strength: melee penetration, how much you can carry and how much armour you can use (Bearing)'],
  ['agi', 'Agility: aim and dodge, short blades, Acrobatics'],
  ['tou', 'Toughness: hit points for every level, and faster healing. Low, each level gives as little as 2'],
  ['int', 'Intelligence: more skill points per level, finding your way, Physic and Tinkering. Low, some levels give none'],
  ['wil', 'Willpower: shorter cooldowns, a guarded mind and Resolve. Under 16, everything rests longer'],
  ['ego', 'Ego: mental mutations, better prices and Persuasion'],
];

/** A Jacked gun on a power plant never runs dry. */
export const shotsText = (n: number) => (Number.isFinite(n) ? String(n) : '∞');

/**
 * Phase 22: the character window. One tabbed shell over the core info screens; each tab is a view of an
 * existing panel (Equipment and Tinkering share the pack, Quests and Journal share the journal).
 */
export type CharTab = 'skills' | 'equipment' | 'tinkering' | 'journal' | 'quests' | 'reputation' | 'afflictions' | 'log';

/** The verdicts the console shows this pilgrim, in key order. */
export const getVerdictChoices = (game: TobGameState): SumpVerdict[] => {
  const base: SumpVerdict[] = game.fugitive ? ['shatter', 'usurp'] : ['ratify', 'shatter'];
  return canChooseQuietEnding(game) ? [...base, 'amend'] : base;
};

export const VERDICT_TONES: Record<SumpVerdict, { label: string; box: string; list: string }> = {
  ratify: { label: 'Ratify the Lease', box: 'bg-[#0b241b] hover:bg-[#12382b] border-[#4ade80] text-[#bbf7d0]', list: 'text-[#9fd8b8]' },
  shatter: { label: 'Shatter the Ledger', box: 'bg-[#0d1c2b] hover:bg-[#142c44] border-[#38bdf8] text-[#bae6fd]', list: 'text-[#8cc4e0]' },
  usurp: { label: 'Usurp the Ledger', box: 'bg-[#1f1b0a] hover:bg-[#2e2810] border-[#facc15] text-[#fef08a]', list: 'text-[#dccf8a]' },
  amend: { label: 'Amend the Ledger', box: 'bg-[#0e1f1c] hover:bg-[#152e29] border-[#6ee7b7] text-[#d1fae5]', list: 'text-[#a7f3d0]' },
};

export type CcRow = {
  key: string;
  kind: 'header' | 'option' | 'adjust' | 'input' | 'action';
  label: string;
  blurb?: string;
  right?: React.ReactNode;
  tag?: string;
  accent?: string;
  marker?: 'radio' | 'check';
  selected?: boolean;
  disabled?: boolean;
  advance?: boolean;
  onActivate?: () => void;
  onAdjust?: (delta: number) => void;
  inputValue?: string;
  placeholder?: string;
  onInput?: (value: string) => void;
  inspect?: { title: string; subtitle?: string; body: string; meta?: string };
};

export const KeyHint: React.FC<{ k: string; children: React.ReactNode }> = ({ k, children }) => (
  <span className="flex items-center gap-1 whitespace-nowrap">
    <span className="px-1 border border-[#2f6370] bg-[#0b1c21] text-[#fde047]">{k}</span>
    <span className="text-[#8cb0b8]">{children}</span>
  </span>
);

/** A line of the pack: a section heading, or an item under it. */
export type PackRow = { kind: 'head'; sec: { id: PackSectionId; label: string; items: TobItem[]; weight: number } } | { kind: 'item'; it: TobItem };

/** A body part as the Equipment tab lists it. */
export type InvPart = BodyPart;

/** One line of the item popup: its hotkey, and why it is barred, if it is. */
export type PopAction = { key: string; hot: string; label: string; bar?: string | null; tone: string; run: () => void; stay?: boolean };
