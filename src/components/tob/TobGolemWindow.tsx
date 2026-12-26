/**
 * Caverns of Tob: raising the Golem at the Ascension Pylon. Four columns, one part from each: a frame, a catalyst,
 * an armament and a heart. Everything named goes in for good. The Pylon window decides when it is open.
 */
import type React from 'react';
import { useEffect, useState } from 'react';
import {
  GOLEM_CATALYSTS, GOLEM_CATALYST_DRAMS, GOLEM_FRAMES, GOLEM_RESERVE, GOLEM_TIERS, type GolemFrameId, type GolemRecipe,
  type TobGameState, getGolemStores, performAssembleGolem, previewGolem,
} from '../../utils/tobEngine';
import { formatDice } from '../TobActionBar';

interface TobGolemWindowProps {
  game: TobGameState;
  applyUpdate: (updater: (prev: TobGameState) => TobGameState) => void;
  onBack: () => void;
  keyRef: React.MutableRefObject<((e: KeyboardEvent) => boolean) | null>;
}

interface PartRow {
  id: string;
  name: string;
  note: string;
}

const FRAMES = Object.keys(GOLEM_FRAMES) as GolemFrameId[];

export function TobGolemWindow({ game, applyUpdate, onBack, keyRef }: TobGolemWindowProps) {
  const [col, setCol] = useState(0);
  const [picks, setPicks] = useState([0, 0, 0, 0]);
  const stores = getGolemStores(game);
  const columns: Array<{ title: string; empty: string; rows: PartRow[] }> = [
    { title: 'Frame', empty: '', rows: FRAMES.map((id) => ({ id, name: GOLEM_FRAMES[id].label, note: GOLEM_FRAMES[id].note })) },
    {
      title: `Catalyst · ${GOLEM_CATALYST_DRAMS} dr`,
      empty: `Nothing you carry holds ${GOLEM_CATALYST_DRAMS} drams of anything.`,
      rows: stores.catalysts.filter((c, i, all) => all.findIndex((o) => o.liquid === c.liquid) === i).map((c) => ({
        id: c.id,
        name: `${GOLEM_CATALYSTS[c.liquid].label}${c.id === GOLEM_RESERVE ? ' (your water)' : ''}`,
        note: GOLEM_CATALYSTS[c.liquid].note,
      })),
    },
    {
      title: 'Armament',
      empty: 'No weapon in your pack. Take one off if you mean to give it up.',
      rows: stores.armaments.map((it) => ({ id: it.id, name: it.name, note: `${formatDice(it)} · PV ${it.basePV ?? 4}/${it.maxPV ?? (it.basePV ?? 4) + 2}${it.slot === 'missile' ? ' · needs its shots' : ''}` })),
    },
    {
      title: 'Heart',
      empty: 'It wants a body, a face or a Sultan’s relic. The greater the owner, the greater the Golem.',
      rows: stores.cores.map((c) => ({ id: c.item.id, name: c.item.name, note: `Tier ${GOLEM_TIERS[c.tier].label} · ${GOLEM_TIERS[c.tier].hp} HP, AV ${GOLEM_TIERS[c.tier].av}${c.item.sultanIdx !== undefined ? ' · its standing goes with it' : ''}` })),
    },
  ];
  const at = (c: number) => Math.max(0, Math.min(picks[c], columns[c].rows.length - 1));
  const idOf = (c: number) => columns[c].rows[at(c)]?.id ?? '';
  const recipe: GolemRecipe = { frame: idOf(0) as GolemFrameId, vesselId: idOf(1), weaponId: idOf(2), coreId: idOf(3) };
  const plan = previewGolem(game, recipe);
  const raise = () => plan && applyUpdate((prev) => performAssembleGolem(prev, recipe));
  const pick = (c: number, i: number) => {
    setCol(c);
    setPicks((p) => p.map((v, n) => (n === c ? Math.max(0, Math.min(columns[c].rows.length - 1, i)) : v)));
  };

  keyRef.current = (e) => {
    if (e.key === 'Escape' || e.key === 'Backspace') onBack();
    else if (e.key === 'ArrowUp' || e.key === 'w') pick(col, at(col) - 1);
    else if (e.key === 'ArrowDown' || e.key === 's') pick(col, at(col) + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'a') setCol(Math.max(0, col - 1));
    else if (e.key === 'ArrowRight' || e.key === 'd') setCol(Math.min(3, col + 1));
    else if (e.key === 'Enter') raise();
    return true;
  };
  useEffect(() => () => void (keyRef.current = null), [keyRef]);

  return (
    <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3">
      <div data-golem-window="1" className="relative w-full max-w-[1000px] h-full max-h-[480px] bg-[#08151a] border border-[#fbbf24]/70 flex flex-col font-mono">
        <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#1f444f] shrink-0">
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#fbbf24]">Raise a Golem</span>
          <span className="text-[10px] text-[#7fa4ad] truncate">Once in a run. Whatever goes in stays in.</span>
          <button type="button" onClick={onBack} className="text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer shrink-0">
            [ESC]
          </button>
        </div>
        <div className="grid grid-cols-4 divide-x divide-[#1f444f] flex-1 min-h-0">
          {columns.map((c, ci) => (
            <div key={c.title} className="flex flex-col min-h-0 min-w-0">
              <div className={`px-3 py-1.5 bg-[#061115] border-b border-[#183640] text-[10px] font-bold uppercase tracking-[0.14em] shrink-0 ${ci === col ? 'text-[#fde047]' : 'text-[#7fa4ad]'}`}>
                {c.title}
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {c.rows.length === 0 && <div className="text-[11px] leading-snug text-[#fca5a5] p-1">{c.empty}</div>}
                {c.rows.map((r, i) => (
                  <button
                    key={r.id}
                    type="button"
                    data-golem-part={r.id}
                    onClick={() => pick(ci, i)}
                    className={`w-full text-left px-2 py-1 border text-[11px] cursor-pointer ${
                      i === at(ci) ? (ci === col ? 'bg-[#2a2208] border-[#fde047]' : 'bg-[#1c1808] border-[#8a7430]') : 'bg-[#0a181e] hover:bg-[#132c36] border-[#1f444f]'
                    }`}
                  >
                    <span className="block font-bold text-[#e4f1f3]">{r.name}</span>
                    <span className="block text-[10px] leading-snug text-[#92b8c2]">{r.note}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="px-3 py-2 border-t border-[#1f444f] flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] leading-snug text-[#cfe3e8]" data-golem-preview="1">
            {plan ? (
              <>
                <strong className="text-white">{plan.stats.hp}</strong> HP · AV <strong className="text-[#5eead4]">{plan.stats.av}</strong> · DV {plan.stats.dv} · quickness {plan.stats.quickness}
                <br />
                {plan.weapon.name} {formatDice(plan.weapon)}, PV {plan.weapon.basePV}/{plan.weapon.maxPV} · {GOLEM_CATALYSTS[plan.make.catalyst].note}
              </>
            ) : (
              'One of each, and all from your own pack.'
            )}
          </span>
          <button
            type="button"
            disabled={!plan}
            onClick={raise}
            className={`px-3 py-1.5 border text-xs font-bold uppercase tracking-wider shrink-0 ${
              plan ? 'bg-[#1f1b0a] hover:bg-[#2e2810] border-[#facc15] text-[#fef08a] cursor-pointer' : 'bg-[#081216] border-[#1f3b44] text-[#5c7d85] cursor-not-allowed'
            }`}
          >
            [Enter] Raise it
          </button>
        </div>
        <div className="px-3 py-1 border-t border-[#1f444f] bg-[#061115] text-[10px] text-[#6e929c] flex justify-between shrink-0">
          <span>[←→] part{'  '}[↑↓] choose</span>
          <span>[ESC] back to the Pylon</span>
        </div>
      </div>
    </div>
  );
}
