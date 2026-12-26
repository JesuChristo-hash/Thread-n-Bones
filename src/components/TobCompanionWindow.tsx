/**
 * Phase 18: the companion window. Who is with you, how they are doing, what they wear and carry, and your pack
 * beside it. One click (or Enter) hands a thing over; the companion decides by itself whether to wear it.
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  AMMO_LABELS,
  AmmoKind,
  GiftVerdict,
  TobActor,
  TobGameState,
  TobItem,
  canTakeFrom,
  getActorAV,
  getActorCarryCap,
  getActorCarryWeight,
  getActorDV,
  getActorWeapons,
  getCompanionBar,
  getCompanions,
  getItemWeight,
  performGiveToCompanion,
  performPassAmmo,
  performTakeFromCompanion,
  performToggleCompanionHold,
  getCompanionOrder,
  COMPANION_ORDER_LABELS,
  previewGift,
  GOLEM_CATALYSTS,
  isGolemActor,
  performBoardGolem,
} from '../utils/tobEngine';
import { AMMO_HANDFUL, hasHands } from '../utils/tob/tobCompanions';

const AMMO_KINDS: readonly AmmoKind[] = ['arrow', 'slug', 'cell'];

const VERDICTS: Record<GiftVerdict, { text: string; color: string }> = {
  wear: { text: 'Will wear', color: '#4ade80' },
  drink: { text: 'Will drink if hurt', color: '#67e8f9' },
  carry: { text: 'Will carry', color: '#7fa4ad' },
  heavy: { text: 'Too heavy', color: '#f87171' },
  keep: { text: 'Promised', color: '#fbbf24' },
};

interface Row {
  key: string;
  name: string;
  color: string;
  stat: string;
  note?: string;
  noteColor?: string;
  title?: string;
  disabled: boolean;
  run: (prev: TobGameState) => TobGameState;
}

interface Props {
  game: TobGameState;
  applyUpdate: (fn: (prev: TobGameState) => TobGameState) => void;
  onClose: () => void;
  keyRef: React.MutableRefObject<((e: KeyboardEvent) => boolean) | null>;
  /** The key that opens this window, as the player has it bound. */
  openKey: string;
  holdKey: string;
  portrait: (actor: TobActor, size: number) => React.ReactNode;
  statLine: (item: TobItem) => string;
  blurb: (item: TobItem) => string;
  /** The pilgrim's pack in the order every other window shows it. */
  pack: TobItem[];
}

const shownName = (it: TobItem) => (it.unidentified ? it.unidentifiedName || 'Strange Artifact' : it.name);

export const TobCompanionWindow: React.FC<Props> = ({
  game,
  applyUpdate,
  onClose,
  keyRef,
  openKey,
  holdKey,
  portrait,
  statLine,
  blurb,
  pack,
}) => {
  const band = getCompanions(game);
  const [selId, setSelId] = useState<string | null>(null);
  const [pane, setPane] = useState<'theirs' | 'mine'>('mine');
  const [cursor, setCursor] = useState({ theirs: 0, mine: 0 });
  const npc = band.find((e) => e.id === selId) ?? band[0];
  const bar = npc ? getCompanionBar(game, npc) : null;

  const rows = useMemo((): { theirs: Row[]; mine: Row[] } => {
    if (!npc) return { theirs: [], mine: [] };
    const id = npc.id;
    const shots = (from: 'theirs' | 'mine'): Row[] =>
      AMMO_KINDS.flatMap((kind) => {
        const n = (from === 'mine' ? game.player : npc).ammoPool?.[kind] ?? 0;
        if (n <= 0 || npc.isTemporalClone || !hasHands(npc.name)) return [];
        return [
          {
            key: `ammo-${kind}`,
            name: AMMO_LABELS[kind],
            color: '#eab308',
            stat: `x${n}`,
            note: `${from === 'mine' ? 'Pass' : 'Take'} ${Math.min(AMMO_HANDFUL, n)}`,
            noteColor: '#eab308',
            title: 'A companion with a missile weapon needs shots of its own.',
            disabled: Boolean(bar),
            run: (prev: TobGameState) => performPassAmmo(prev, id, kind, from === 'mine' ? 1 : -1),
          },
        ];
      });
    const take = (it: TobItem, note: string): Row => {
      const fixed = !canTakeFrom(npc, it);
      return {
        key: it.id,
        name: shownName(it),
        color: it.color,
        stat: statLine(it),
        note: fixed ? 'Part of it' : note,
        noteColor: fixed ? '#f87171' : '#7fa4ad',
        title: blurb(it),
        disabled: Boolean(bar) || fixed,
        run: (prev) => performTakeFromCompanion(prev, id, it.id),
      };
    };
    return {
      theirs: [
        ...npc.bodyParts.flatMap((bp) => (bp.equipped ? [take(bp.equipped, bp.label)] : [])),
        ...npc.inventory.map((it) => take(it, 'In pack')),
        ...shots('theirs'),
      ],
      mine: [
        ...shots('mine'),
        ...pack.map((it): Row => {
          const verdict = npc.isTemporalClone ? 'carry' : previewGift(npc, it);
          return {
            key: it.id,
            name: shownName(it),
            color: it.color,
            stat: statLine(it) || `${getItemWeight(it)}#`,
            note: VERDICTS[verdict].text,
            noteColor: VERDICTS[verdict].color,
            title: blurb(it),
            disabled: Boolean(bar) || verdict === 'heavy' || verdict === 'keep',
            run: (prev) => performGiveToCompanion(prev, id, it.id),
          };
        }),
      ],
    };
  }, [game, npc, bar, pack, statLine, blurb]);

  const golem = npc && isGolemActor(npc) ? npc : null;
  const afar = golem ? Math.max(Math.abs(golem.x - game.player.x), Math.abs(golem.y - game.player.y)) > 1 : false;
  const board = () => {
    if (!golem || afar || game.domination) return;
    onClose();
    applyUpdate(performBoardGolem);
  };

  const at = (side: 'theirs' | 'mine') => Math.max(0, Math.min(cursor[side], rows[side].length - 1));

  useEffect(() => {
    document.querySelector('[data-band-cursor="1"]')?.scrollIntoView({ block: 'nearest' });
  }, [pane, cursor, npc?.id]);

  keyRef.current = (e) => {
    const step = (by: number) =>
      setCursor((c) => ({ ...c, [pane]: Math.max(0, Math.min(rows[pane].length - 1, at(pane) + by)) }));
    const pick = (i: number) => {
      const next = band[i];
      if (next) {
        setSelId(next.id);
        setCursor((c) => ({ ...c, theirs: 0 }));
      }
    };
    if (e.key === "'") onClose();
    else if (e.key === 'ArrowUp' || e.key === 'w') step(-1);
    else if (e.key === 'ArrowDown' || e.key === 's') step(1);
    else if (e.key === 'ArrowLeft' || e.key === 'a') setPane('theirs');
    else if (e.key === 'ArrowRight' || e.key === 'd') setPane('mine');
    else if (e.key === 'Tab') {
      const now = band.findIndex((b) => b.id === npc?.id);
      pick((now + (e.shiftKey ? band.length - 1 : 1)) % Math.max(1, band.length));
    } else if (/^[1-9]$/.test(e.key)) pick(Number(e.key) - 1);
    else if (e.key === ';') applyUpdate(performToggleCompanionHold);
    else if (golem && (e.key === 'b' || e.key === 'B')) board();
    else if (e.key === 'Enter' || e.key === ' ') {
      const row = rows[pane][at(pane)];
      if (row && !row.disabled) applyUpdate(row.run);
    } else return false;
    return true;
  };
  useEffect(() => () => void (keyRef.current = null), [keyRef]);

  const column = (side: 'theirs' | 'mine', title: string, aside: React.ReactNode, empty: string) => (
    <div className="flex flex-col min-h-0 min-w-0" data-band-pane={side}>
      <div
        className={`px-3 py-1.5 bg-[#061115] border-b border-[#183640] flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.14em] shrink-0 ${
          side === 'theirs' ? 'text-[#38bdf8]' : 'text-[#4ade80]'
        }`}
      >
        <span className="truncate">{title}</span>
        <span className="text-[#6e929c] normal-case tracking-normal font-normal shrink-0">{aside}</span>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {rows[side].length === 0 && <div className="text-xs text-[#5d828a] italic p-1">{empty}</div>}
        {rows[side].map((r, i) => {
          const here = pane === side && i === at(side);
          return (
            <button
              key={r.key}
              type="button"
              title={r.title}
              disabled={r.disabled}
              data-band-cursor={here ? '1' : undefined}
              onClick={() => {
                setPane(side);
                setCursor((c) => ({ ...c, [side]: i }));
                applyUpdate(r.run);
              }}
              className={`w-full text-left px-2 py-1 border text-[11px] flex items-center justify-between gap-2 cursor-pointer disabled:cursor-not-allowed ${
                here ? 'bg-[#12303b] border-[#5eead4]' : 'bg-[#0a181e] hover:bg-[#132c36] border-[#1f444f]'
              } ${r.disabled ? 'opacity-60' : ''}`}
            >
              <span className="font-bold truncate min-w-0" style={{ color: r.color }}>
                {r.name}
              </span>
              <span className="flex items-center gap-2 shrink-0 text-[10px]">
                <span className="text-[#67e8f9]">{r.stat}</span>
                <span style={{ color: r.noteColor }}>{r.note}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3" onClick={onClose}>
      <div
        data-band-window="1"
        className="relative w-full max-w-[1000px] h-full max-h-[560px] bg-[#08151a] border border-[#38bdf8]/75 flex flex-col font-mono"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#1f444f] shrink-0">
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#38bdf8]">
            Companions ({band.length})
          </span>
          <span className="text-[10px] text-[#7fa4ad] truncate">They put on whatever beats what they have. Each exchange takes a turn.</span>
          <button type="button" onClick={onClose} className="text-[10px] font-bold text-[#9ab7be] hover:text-white cursor-pointer shrink-0">
            [ESC]
          </button>
        </div>

        {!npc ? (
          <div className="flex-1 flex items-center justify-center px-16 text-center text-xs text-[#9ec2cb] leading-relaxed">
            No one walks with you. Share the Water Ritual with someone and recruit them, or bend a creature to your will with
            Beguiling.
          </div>
        ) : (
          <div className="grid grid-cols-[250px_1fr_1fr] divide-x divide-[#1f444f] flex-1 min-h-0">
            <div className="overflow-y-auto p-2 space-y-1">
              {band.map((c, i) => {
                const pct = Math.max(0, Math.min(100, Math.round((c.hp / Math.max(1, c.maxHp)) * 100)));
                const weapon = getActorWeapons(c)[0];
                const ails = [
                  c.bleedTurns > 0 && 'Bleeding',
                  (c.poisonTurns ?? 0) > 0 && 'Poisoned',
                  (c.burnTurns ?? 0) > 0 && 'Burning',
                  (c.stunTurns ?? 0) > 0 && 'Stunned',
                  ...c.bodyParts.filter((bp) => bp.severed).map((bp) => `Lost ${bp.label}`),
                ].filter(Boolean);
                return (
                  <button
                    key={c.id}
                    type="button"
                    data-band-member={c.name}
                    onClick={() => setSelId(c.id)}
                    className={`w-full text-left p-2 border cursor-pointer space-y-1 ${
                      c.id === npc.id ? 'bg-[#0c2d3f] border-[#38bdf8]' : 'bg-[#0a181e] hover:bg-[#132c36] border-[#1f444f]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="bg-[#040b0e] border border-[#1f444f] p-0.5 shrink-0">{portrait(c, 24)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] font-bold text-[#e4f1f3] truncate">
                          <span className="text-[#fde047]">{i + 1}</span> {c.name}
                        </span>
                        <span className="block text-[10px] text-[#7fa4ad]">
                          {c.isTemporalClone ? 'Echo' : c.beguiled ? 'Thrall' : 'Companion'} ·{' '}
                          {COMPANION_ORDER_LABELS[getCompanionOrder(game, c)]}
                        </span>
                      </span>
                    </div>
                    <div className="h-1.5 bg-[#1b0c0e] border border-[#2c4e57]">
                      <div
                        className="h-full"
                        style={{ width: `${pct}%`, backgroundColor: pct > 60 ? '#4ade80' : pct > 30 ? '#f59e0b' : '#ef4444' }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-[#92b8c2]">
                      <span>
                        HP <strong className="text-white">{c.hp}/{c.maxHp}</strong>
                      </span>
                      <span>
                        AV <strong className="text-[#5eead4]">{getActorAV(c)}</strong> DV{' '}
                        <strong className="text-[#4ade80]">{getActorDV(c)}</strong>
                      </span>
                    </div>
                    <div className="text-[10px] text-[#92b8c2] truncate">
                      {weapon.name} <span className="text-[#67e8f9]">PV{weapon.pv} {weapon.diceCount}d{weapon.diceSides}</span>
                    </div>
                    {ails.length > 0 && <div className="text-[10px] text-[#fca5a5] leading-snug">{ails.join(' · ')}</div>}
                  </button>
                );
              })}
            </div>
            {column(
              'theirs',
              `${npc.name}`,
              `${Math.round(getActorCarryWeight(npc))}/${getActorCarryCap(npc)}#`,
              hasHands(npc.name) ? 'Empty-handed.' : 'It has no hands to hold or wear gear, but it can carry things for you.'
            )}
            {column(
              'mine',
              `Your pack (${pack.length})`,
              `${Math.round(getActorCarryWeight(game.player))}/${getActorCarryCap(game.player)}#`,
              'Your pack is empty.'
            )}
          </div>
        )}

        {golem && (
          <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-t border-[#1f444f] shrink-0" data-golem-hatch="1">
            <span className="text-[11px] text-[#cfe3e8] truncate">
              {golem.golem
                ? `${GOLEM_CATALYSTS[golem.golem.catalyst].label}: ${GOLEM_CATALYSTS[golem.golem.catalyst].note} Its heart is ${golem.golem.core}.`
                : 'The hatch is stiff, but it opens.'}
            </span>
            <button
              type="button"
              disabled={afar || Boolean(game.domination)}
              onClick={board}
              className="px-2 py-1 border text-[11px] font-bold shrink-0 bg-[#1f1b0a] hover:bg-[#2e2810] border-[#facc15] text-[#fef08a] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              [B] {afar ? 'Climb in (stand beside it)' : 'Climb in'}
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 px-3 py-1 border-t border-[#1f444f] text-[10px] text-[#7fa4ad] shrink-0">
          <span className={bar ? 'text-[#fbbf24]' : undefined} data-band-bar="1">
            {bar ?? (npc && !hasHands(npc.name) ? `${npc.name} has no hands: it carries, but cannot wear.` : '[ENTER] give or take  [←→] side  [↑↓] item')}
          </span>
          <span className="shrink-0">
            [TAB] next companion{'  '}[{holdKey}] follow / hold / yield{'  '}[{openKey}] close
          </span>
        </div>
      </div>
    </div>
  );
};
