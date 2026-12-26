/**
 * Phase 23: the container window. A chest, locker, urn or pack opens here instead of spilling on the
 * floor: its contents on the left, your pack on the right. Take one, take all, stow, or take and use.
 * Every move goes through the engine (performTakeFromContainer / performStoreInContainer), one action each.
 */
import React, { useEffect, useState } from 'react';
import {
  OpenContainerView,
  TobGameState,
  TobItem,
  getItemWeight,
  performStoreInContainer,
  performTakeFromContainer,
  performUseOrEquipItem,
} from '../utils/tobEngine';
import { isRustProne } from '../utils/tob/tobRust';

interface Props {
  game: TobGameState;
  box: OpenContainerView;
  applyUpdate: (fn: (prev: TobGameState) => TobGameState) => void;
  onClose: () => void;
  keyRef: React.MutableRefObject<((e: KeyboardEvent) => boolean) | null>;
  statLine: (item: TobItem) => string;
  blurb: (item: TobItem) => string;
  /** The pilgrim's pack in the order every other window shows it. */
  pack: TobItem[];
  /** Whether a hostile is in sight: each move here lets the world act. */
  danger: boolean;
}

const shownName = (it: TobItem) => (it.unidentified ? it.unidentifiedName || 'Strange Artifact' : it.name);

const Key: React.FC<{ k: string; children: React.ReactNode }> = ({ k, children }) => (
  <span className="flex items-center gap-1 whitespace-nowrap">
    <span className="px-1 border border-[#2f6370] bg-[#0b1c21] text-[#fde047]">{k}</span>
    <span className="text-[#8cb0b8]">{children}</span>
  </span>
);

/** What a taken item can be put to at once, besides keeping it. */
function quickVerb(it: TobItem): { key: string; label: string } | null {
  if (it.unidentified) return null;
  if (it.isBook) return { key: 'r', label: 'Read' };
  if (it.slot && (it.kind === 'weapon' || it.kind === 'armor')) return { key: 'e', label: 'Equip' };
  return null;
}

export const TobContainerWindow: React.FC<Props> = ({ game, box, applyUpdate, onClose, keyRef, statLine, blurb, pack, danger }) => {
  const [pane, setPane] = useState<'box' | 'pack'>(box.loot.length > 0 ? 'box' : 'pack');
  const [cursor, setCursor] = useState({ box: 0, pack: 0 });
  const [look, setLook] = useState(false);
  const lists = { box: box.loot, pack };
  const at = (side: 'box' | 'pack') => Math.max(0, Math.min(lists[side].length - 1, cursor[side]));
  const cur = lists[pane][at(pane)] ?? null;

  const take = (id: string | 'all') => applyUpdate((prev) => performTakeFromContainer(prev, id));
  const takeAndUse = (it: TobItem) => {
    const id = it.id;
    applyUpdate((prev) => {
      const got = performTakeFromContainer(prev, id);
      return got.player.inventory.some((x) => x.id === id) ? performUseOrEquipItem(got, id) : got;
    });
  };
  const store = (id: string) => applyUpdate((prev) => performStoreInContainer(prev, id));

  keyRef.current = (e) => {
    const k = e.key;
    const step = (by: number) =>
      setCursor((c) => ({ ...c, [pane]: Math.max(0, Math.min(lists[pane].length - 1, at(pane) + by)) }));
    if (k === 'Escape' || k === 'Backspace') onClose();
    else if (k === 'ArrowUp' || k === '8') step(-1);
    else if (k === 'ArrowDown' || k === '2') step(1);
    else if (k === 'PageUp') step(-8);
    else if (k === 'PageDown') step(8);
    else if (k === 'ArrowLeft' || k === '4') setPane('box');
    else if (k === 'ArrowRight' || k === '6') setPane('pack');
    else if (k === 'Tab') setPane((p) => (p === 'box' ? 'pack' : 'box'));
    else if (k === 'a' || k === 'A') {
      if (box.loot.length > 0) take('all');
    } else if (k === 'l' || k === 'L') setLook((v) => !v);
    else if (!cur) return true;
    else if (k === 'Enter' || k === ' ' || k === 'g' || k === 'G') {
      if (pane === 'box') take(cur.id);
      else store(cur.id);
    } else if (pane === 'box' && (k === 's' || k === 'S')) setPane('pack');
    else if (pane === 'pack' && (k === 's' || k === 'S')) store(cur.id);
    else if (pane === 'box' && quickVerb(cur) && k.toLowerCase() === quickVerb(cur)!.key) takeAndUse(cur);
    else return true;
    return true;
  };
  useEffect(() => () => void (keyRef.current = null), [keyRef]);

  useEffect(() => {
    document.querySelector('[data-box-cursor="1"]')?.scrollIntoView({ block: 'nearest' });
  }, [pane, cursor, box.loot.length, pack.length]);

  const row = (side: 'box' | 'pack', it: TobItem, i: number) => {
    const isCur = side === pane && i === at(side);
    const verb = side === 'box' ? quickVerb(it) : null;
    return (
      <div
        key={it.id}
        data-box-cursor={isCur ? '1' : undefined}
        data-box-item={it.id}
        onMouseMove={isCur ? undefined : () => {
          setPane(side);
          setCursor((c) => ({ ...c, [side]: i }));
        }}
        onClick={() => (side === 'box' ? take(it.id) : store(it.id))}
        title={blurb(it)}
        className={`group flex items-center gap-2 px-2 py-[3px] text-xs cursor-pointer border-l-2 ${
          isCur ? 'bg-[#12303a] border-[#fde047]' : 'border-transparent hover:bg-[#0c2026]'
        }`}
      >
        <span className="w-4 text-center font-bold shrink-0" style={{ color: it.unidentified ? '#e879f9' : it.color }}>
          {it.glyph}
        </span>
        <span className="truncate" style={{ color: it.unidentified ? '#e879f9' : isCur ? '#ecfeff' : '#b7d6de' }}>
          {shownName(it)}
        </span>
        {it.rusted && <span className="px-1 border border-[#c2410c] text-[9px] font-bold text-[#fdba74] shrink-0">RUSTED</span>}
        {it.questId && <span className="px-1 border border-[#fde047]/70 text-[9px] font-bold text-[#fef08a] shrink-0">QUEST</span>}
        <span className="ml-auto shrink-0 text-[10px] text-[#67e8f9]">{statLine(it)}</span>
        <span className="w-9 text-right shrink-0 text-[11px] text-[#7fa4ad]">{getItemWeight(it)}#</span>
        {side === 'box' && verb && (
          <button
            type="button"
            onClick={(ev) => {
              ev.stopPropagation();
              takeAndUse(it);
            }}
            className="px-1 border border-[#4ade80]/70 bg-[#0e2a24] text-[9px] font-bold uppercase text-[#bbf7d0] cursor-pointer shrink-0"
          >
            {verb.label}
          </button>
        )}
      </div>
    );
  };

  const head = (side: 'box' | 'pack', title: string, aside: string) => (
    <div
      className={`flex items-center justify-between px-2.5 py-1 border-b text-[11px] font-bold uppercase tracking-[0.16em] shrink-0 ${
        pane === side ? 'bg-[#10282f] border-[#5eead4]/60 text-[#5eead4]' : 'bg-[#0a171c] border-[#1f444f] text-[#7fa4ad]'
      }`}
    >
      <span className="truncate">{title}</span>
      <span className="normal-case tracking-normal font-normal text-[#7fa4ad] shrink-0">{aside}</span>
    </div>
  );
  const weight = (items: TobItem[]) => Math.round(items.reduce((n, it) => n + getItemWeight(it), 0) * 10) / 10;

  return (
    <div className="absolute inset-0 bg-black/75 flex items-center justify-center z-20 p-3" onClick={onClose} data-container-window="1">
      <div
        className="relative w-full max-w-[860px] h-full max-h-[520px] bg-[#08151a] border border-[#fbbf24]/70 flex flex-col font-mono"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#1f444f] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[#fbbf24] font-bold">¤</span>
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#fde68a] truncate">{box.name}</span>
            {box.owner && <span className="text-[10px] text-[#fca5a5] shrink-0">belongs to {box.owner.label}</span>}
            {danger && <span className="text-[10px] font-bold text-[#f87171] shrink-0">HOSTILE IN SIGHT</span>}
          </div>
          <div className="flex items-center gap-3 text-[11px] shrink-0">
            <span className="text-[#38bdf8]">{game.player.waterDrams}$</span>
            <button type="button" onClick={onClose} className="font-bold text-[#9ab7be] hover:text-white cursor-pointer">
              [Esc] Close
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-2">
          <div className="flex flex-col min-h-0 border-r border-[#1f444f]" onMouseDown={() => setPane('box')}>
            {head('box', 'Contents', `${box.loot.length} · ${weight(box.loot)}#`)}
            <div className="flex-1 min-h-0 overflow-y-auto py-1">
              {box.loot.length === 0 && <div className="px-3 py-2 text-xs text-[#5d828a] italic">Empty. Stow something with [S] or [⏎] from your pack.</div>}
              {box.loot.map((it, i) => row('box', it, i))}
            </div>
          </div>
          <div className="flex flex-col min-h-0" onMouseDown={() => setPane('pack')}>
            {head('pack', 'Your pack', `${pack.length} · ${weight(pack)}#`)}
            <div className="flex-1 min-h-0 overflow-y-auto py-1">
              {pack.length === 0 && <div className="px-3 py-2 text-xs text-[#5d828a] italic">Your pack is empty.</div>}
              {pack.map((it, i) => row('pack', it, i))}
            </div>
          </div>
        </div>

        {cur && (
          <div className={`px-3 py-1.5 border-t border-[#1f444f] shrink-0 text-[11px] leading-snug ${look ? 'max-h-[120px] overflow-y-auto' : ''}`} data-box-look={look ? '1' : undefined}>
            <span className="font-bold" style={{ color: cur.unidentified ? '#e879f9' : cur.color }}>
              {shownName(cur)}
            </span>
            <span className="text-[#67e8f9]"> {statLine(cur)}</span>
            {cur.rusted && <span className="text-[#fdba74]"> · rusted</span>}
            {!cur.rusted && isRustProne(cur) && <span className="text-[#7fa4ad]"> · metal</span>}
            <span className={`block text-[#cfe3e8] ${look ? '' : 'truncate'}`}>{blurb(cur)}</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-t border-[#1f444f] text-[11px] shrink-0">
          <span className="text-[#fbbf24]" title="Each take or stow lets everyone else act.">Each move takes a turn</span>
          <div className="flex items-center gap-3 flex-wrap justify-end">
            <Key k="↑↓">Move</Key>
            <Key k="←→">Pane</Key>
            <Key k="⏎">{pane === 'box' ? 'Get' : 'Store'}</Key>
            <Key k="A">Take all</Key>
            {pane === 'box' && cur && quickVerb(cur) && <Key k={quickVerb(cur)!.key.toUpperCase()}>{quickVerb(cur)!.label}</Key>}
            <Key k="L">Look</Key>
            <Key k="Esc">Close</Key>
          </div>
        </div>
      </div>
    </div>
  );
};
