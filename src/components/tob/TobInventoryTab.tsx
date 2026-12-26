/**
 * Caverns of Tob: the Equipment and Tinkering tabs of the character window. Its keys are handled by invKeyRef in the screen.
 */
import type React from 'react';
import {
  type BodyRegionId, PACK_SECTIONS, type PackSectionId, getPackSection,
} from '../../utils/tob/tobEquipment';
import { ITEM_NOTE_MAX_LEN } from '../../utils/tob/tobItemMeta';
import { RUST_REPAIR_COST, describeRustPenalty, isRustProne } from '../../utils/tob/tobRust';
import {
  type BodyPart, LIQUID_DEFS, PHIAL_THROW_RANGE, POWER_CELL_DEFS, type PowerCellKind, SCRAP_JUNK_MAX_VALUE,
  SPLASH_RANGE, TINKER_RECIPES, type TobActor, type TobBlueprint, type TobGameState, type TobItem, UI_MOD_ORDER,
  VESSEL_DEFS, WEAPON_MOD_DEFS, type WeaponModKind, type WeaponProfile, canCraftTinkerRecipe, canHoldPowerCell,
  CURIO_PATRONS, computeActorDisassembleYield, getActorEffectiveInt, getActorTinkerTier, getBearing, getBlueprintBar, getFactionDisplayName,
  getItemMods, getItemWeight, getModBar, getPowerCellBar, getReverseEngineerBar, getRustRepairBar,
  getVesselCapacity, getVesselDrams, getWornAV, hasLearnedTinkerRecipe, isScrapJunk, isVesselItem, isVolatileLiquid,
  performBuildBlueprint, performCraftTinkerItem, performDisassembleItem, performModItem, performRepairRust,
  performReverseEngineerItem, performScrapAllJunk, performSwapPowerCell, performToggleAutoLootFilter,
} from '../../utils/tobEngine';
import { formatDice } from '../TobActionBar';
import {
  type InvPart, ItemSprite, KeyHint, LIQUID_COLORS, type PackRow, PilgrimPortrait, type PopAction, renderGearComparison,
} from './tobScreenShared';

interface TobInventoryTabProps {
  p: TobActor;
  packCategory: (it: TobItem) => string;
  itemBlurb: (it: TobItem) => string;
  game: TobGameState;
  fillVesselAction: (it: TobItem) => void;
  drinkVessel: (it: TobItem) => void;
  drinkConfirmId: string | null;
  pourVesselAction: (it: TobItem) => void;
  beginSplashTargeting: (vesselId: string) => void;
  itemPrimaryLabel: (it: TobItem) => string | null;
  doItemPrimary: (it: TobItem) => void;
  canScrap: (it: TobItem) => boolean;
  applyUpdate: (updater: (prev: TobGameState) => TobGameState) => void;
  setInvFollowId: React.Dispatch<React.SetStateAction<string | null>>;
  carryWt: number;
  carryCap: number;
  setShowInventory: (v: boolean | ((open: boolean) => boolean)) => void;
  renderCharTabs: () => React.JSX.Element;
  setInvTab: React.Dispatch<React.SetStateAction<'tinker' | 'gear'>>;
  invTab: 'tinker' | 'gear';
  invPane: 'equip' | 'pack';
  setInvPane: React.Dispatch<React.SetStateAction<'equip' | 'pack'>>;
  equipRows: { part: BodyPart; }[];
  av: number;
  dv: number;
  ma: number;
  weaponsTitle: string;
  weapons: WeaponProfile[];
  bodyRegions: { id: BodyRegionId; label: string; parts: BodyPart[]; }[];
  eqIdx: number;
  setInvEquipIdx: React.Dispatch<React.SetStateAction<number>>;
  openItemPopup: (it: TobItem, partId?: string) => void;
  openSwap: (part: BodyPart) => void;
  beginGrenadeTargeting: (itemId: string) => void;
  packRows: PackRow[];
  pkIdx: number;
  packCollapsed: PackSectionId[];
  setInvPackIdx: (next: React.SetStateAction<number>) => void;
  togglePackSection: (id: PackSectionId) => void;
  itemStatLine: (it: TobItem) => string;
  cursorPart: BodyPart;
  cursorItem: TobItem | null;
  cursorRow: PackRow;
  tkIdx: number;
  setInvTinkerIdx: React.Dispatch<React.SetStateAction<number>>;
  blueprints: TobBlueprint[];
  rustedGear: TobItem[];
  popupItem: TobItem | null;
  swapPart: BodyPart | null;
  popupActions: (it: TobItem) => PopAction[];
  invPopupIdx: number;
  closeItemPopup: () => void;
  popupPart: BodyPart | null;
  invPopupMode: 'mods' | 'actions' | 'look' | 'note';
  popupModRows: WeaponModKind[];
  setInvPopupIdx: React.Dispatch<React.SetStateAction<number>>;
  setInvPopupMode: React.Dispatch<React.SetStateAction<'mods' | 'actions' | 'look' | 'note'>>;
  invNoteDraft: string;
  setInvNoteDraft: React.Dispatch<React.SetStateAction<string>>;
  saveItemNote: (itemId: string, raw: string) => void;
  runPopupAction: (a: PopAction | undefined) => void;
  setInvSwapPartId: React.Dispatch<React.SetStateAction<string | null>>;
  swapOptions: { key: string; item: TobItem | null; }[];
  swIdx: number;
  setInvSwapIdx: React.Dispatch<React.SetStateAction<number>>;
  applySwap: (opt: { item: TobItem | null; } | undefined) => void;
}

export function TobInventoryTab({
  p, packCategory, itemBlurb, game, fillVesselAction, drinkVessel, drinkConfirmId, pourVesselAction,
  beginSplashTargeting, itemPrimaryLabel, doItemPrimary, canScrap, applyUpdate, setInvFollowId, carryWt,
  carryCap, setShowInventory, renderCharTabs, setInvTab, invTab, invPane, setInvPane, equipRows, av, dv, ma,
  weaponsTitle, weapons, bodyRegions, eqIdx, setInvEquipIdx, openItemPopup, openSwap, beginGrenadeTargeting,
  packRows, pkIdx, packCollapsed, setInvPackIdx, togglePackSection, itemStatLine, cursorPart, cursorItem,
  cursorRow, tkIdx, setInvTinkerIdx, blueprints, rustedGear, popupItem, swapPart, popupActions, invPopupIdx,
  closeItemPopup, popupPart, invPopupMode, popupModRows, setInvPopupIdx, setInvPopupMode, invNoteDraft,
  setInvNoteDraft, saveItemNote, runPopupAction, setInvSwapPartId, swapOptions, swIdx, setInvSwapIdx, applySwap,
}: TobInventoryTabProps) {
  const fitsCount = (part: InvPart) =>
    p.inventory.filter((it) => !it.unidentified && it.slot === part.slot).length;
  const tinkerRow = (
    key: string,
    label: string,
    effect: string,
    cost: { bitsCost: number; tier: string },
    bar: string | null,
    about: string,
    run: () => void
  ) => (
    <button
      key={key}
      type="button"
      disabled={Boolean(bar)}
      title={bar ? `${bar}. ${about}` : about}
      onClick={run}
      className={`flex items-center gap-2 px-1.5 py-px text-[10px] text-left border ${
                  bar
                    ? 'bg-[#071216] border-[#18333b] text-[#5b7d86] cursor-not-allowed'
                    : 'bg-[#0b2028] hover:bg-[#153a47] border-[#38bdf8]/70 text-[#bae6fd] cursor-pointer'
                }`}
    >
      <span className="font-bold shrink-0">{label}</span>
      <span className="truncate opacity-80">{effect}</span>
      <span className={`ml-auto shrink-0 ${bar ? '' : 'text-[#fde047]'}`}>
        {cost.bitsCost}b {cost.tier}
      </span>
    </button>
  );
  const renderItemDetail = (it: TobItem, inPack: boolean) => (
    <div className="flex flex-col gap-2">
      <div className="flex items-start gap-2.5">
        <div className="border border-[#1f444f] bg-[#050d10] p-1 shrink-0">
          <ItemSprite item={it} size={28} />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold leading-tight flex items-center gap-1" style={{ color: it.unidentified ? '#e879f9' : it.color }}>
            {it.important && <span className="text-[#fde047] shrink-0" title="Important">★</span>}
            <span className="truncate">{it.unidentified ? it.unidentifiedName || 'Strange Artifact' : it.name}</span>
            {it.locked && <span className="px-1 border border-[#fb923c]/70 text-[9px] text-[#fdba74] shrink-0">LOCK</span>}
          </div>
          <div className="text-[10px] uppercase tracking-wider text-[#5eead4] mt-0.5">
            {packCategory(it)}
            {it.slot ? ` · ${it.slot}` : ''} · {getItemWeight(it)}# · {it.valueDrams}$
          </div>
          {it.note && <div className="text-[11px] italic text-[#99f6e4] mt-0.5">Note: {it.note}</div>}
        </div>
      </div>
      <div className="text-xs leading-relaxed text-[#cfe3e8]">
        {it.unidentified ? 'An unidentified artifact. Examine it to learn what it is.' : itemBlurb(it)}
        {!it.unidentified && it.powerCell && (
          <span className="ml-1.5 text-[#38bdf8] font-bold">
            [{POWER_CELL_DEFS[it.powerCell].label}: {it.cellCharge ?? 0}]
          </span>
        )}
      </div>
      {!it.unidentified && (it.salvageYield || it.curioPatron || it.capacitorCharge || it.magnetCuff || it.acidWader || it.examineBonus || it.isBook) && (
        <div className="flex flex-wrap gap-1 text-[10px]">
          {it.isBook && (
            <span className={`px-1 border ${it.bookRead ? 'border-[#64748b]/70 bg-[#0f172a] text-[#94a3b8]' : 'border-[#fde047]/70 bg-[#1f1a0a] text-[#fef08a]'}`}>
              {it.bookRead ? 'Studied · Paper value with Thal' : 'Unread codex · Archive with Relic-Assayer Thal'}
            </span>
          )}
          {it.salvageYield && (() => {
            const y = computeActorDisassembleYield(p, it);
            return (
              <span className="px-1 border border-[#7e22ce]/70 bg-[#1e1528] text-[#d8b4fe]">
                Scrap: +{y.bits} bits, {y.tierCount}× Tier-{y.tier}
              </span>
            );
          })()}
          {it.capacitorCharge && (
            <span className="px-1 border border-[#38bdf8]/70 bg-[#0b2028] text-[#7dd3fc]">
              Use: +{it.capacitorCharge} cell charge
            </span>
          )}
          {it.curioPatron && (
            <span className="px-1 border border-[#5eead4]/70 bg-[#0c2a2b] text-[#99f6e4]">
              Collector: {CURIO_PATRONS[it.curioPatron].npcName}
            </span>
          )}
          {it.examineBonus && (
            <span className="px-1 border border-[#fde047]/70 bg-[#1f1a0a] text-[#fef08a]">
              +{it.examineBonus} Examine roll
            </span>
          )}
          {it.magnetCuff && (
            <span className="px-1 border border-[#5eead4]/70 bg-[#0c2a2b] text-[#99f6e4]">
              +1 Bit on found scrap (max +1)
            </span>
          )}
          {it.acidWader && (
            <span className="px-1 border border-[#4ade80]/70 bg-[#0c2618] text-[#86efac]">
              Floor-acid rust shield
            </span>
          )}
        </div>
      )}
      {inPack && renderGearComparison(it, p)}
      {inPack && isVesselItem(it) && (() => {
        const vdef = VESSEL_DEFS[it.vesselKind];
        const held = getVesselDrams(it);
        const cap = getVesselCapacity(it);
        const liq = held > 0 && it.liquidKind ? it.liquidKind : null;
        const volatile = liq ? isVolatileLiquid(liq) : false;
        const btn = 'px-2 py-1 border text-[10px] font-bold uppercase cursor-pointer disabled:cursor-not-allowed disabled:opacity-40';
        const local = game.viewMode === 'local';
        return (
          <div className="flex flex-col gap-1.5 pt-1.5 border-t border-[#16313a]">
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider">
              <span className="px-1 border border-[#2f6370] text-[#9ec2cb]">{vdef.label}</span>
              <span className="px-1 border border-[#2f6370] text-[#9ec2cb]">{vdef.trait}</span>
              {liq && (
                <span
                  className={`px-1 border ${volatile ? 'border-[#f97316] text-[#fdba74]' : 'border-[#22c55e] text-[#86efac]'}`}
                >
                  {volatile ? 'volatile' : 'safe'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span
                className="w-3 h-3 shrink-0 border border-[#2f6370]"
                style={{ backgroundColor: liq ? LIQUID_COLORS[liq] : 'transparent' }}
              />
              <span className="text-[#cfe3e8]">{liq ? LIQUID_DEFS[liq].label : 'Empty'}</span>
              <span className="ml-auto text-[#67e8f9] font-bold">
                {held}/{cap} dr
              </span>
            </div>
            <div className="h-1 w-full bg-[#061013]">
              <div
                className="h-full"
                style={{ width: `${cap > 0 ? Math.round((held / cap) * 100) : 0}%`, backgroundColor: liq ? LIQUID_COLORS[liq] : '#1f444f' }}
              />
            </div>
            <div className="text-[10px] text-[#7fa4ad]">
              Holds: {vdef.safe.map((k) => LIQUID_DEFS[k].shortLabel).join(', ')}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => fillVesselAction(it)} disabled={held >= cap}
                className={`${btn} bg-[#0e2a33] hover:bg-[#164250] border-[#38bdf8] text-[#bae6fd]`}>
                <span className="text-[#fde047]">F</span> Fill
              </button>
              <button type="button" onClick={() => drinkVessel(it)} disabled={!liq}
                className={`${btn} ${drinkConfirmId === it.id ? 'bg-[#3a1212] border-[#f87171] text-[#fecaca]' : 'bg-[#0e2a24] hover:bg-[#164238] border-[#4ade80] text-[#bbf7d0]'}`}>
                <span className="text-[#fde047]">D</span> {drinkConfirmId === it.id ? 'Confirm Drink' : 'Drink'}
              </button>
              <button type="button" onClick={() => pourVesselAction(it)} disabled={!liq || !local}
                className={`${btn} bg-[#0e2a33] hover:bg-[#164250] border-[#5eead4] text-[#ccfbf1]`}>
                <span className="text-[#fde047]">P</span> Pour
              </button>
              <button type="button" onClick={() => beginSplashTargeting(it.id)} disabled={!liq || !local}
                className={`${btn} bg-[#2a1a0e] hover:bg-[#402612] border-[#fb923c] text-[#fed7aa]`}>
                <span className="text-[#fde047]">S</span> {vdef.shatters ? `Throw (${PHIAL_THROW_RANGE})` : `Splash (${SPLASH_RANGE})`}
              </button>
            </div>
          </div>
        );
      })()}
      {inPack && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {!isVesselItem(it) && itemPrimaryLabel(it) && (
            <button
              type="button"
              onClick={() => doItemPrimary(it)}
              className="px-2 py-1 bg-[#0e2a24] hover:bg-[#164238] border border-[#4ade80] text-[10px] font-bold uppercase text-[#bbf7d0] cursor-pointer"
            >
              <span className="text-[#fde047]">⏎</span> {itemPrimaryLabel(it)}
            </button>
          )}
          {canScrap(it) && (
            <button
              type="button"
              onClick={() => applyUpdate((prev) => performDisassembleItem(prev, it.id))}
              title={(() => {
                const y = computeActorDisassembleYield(p, it);
                return `Scrap for ${y.bits} bits and ${y.tierCount} ${y.tier} salvage`;
              })()}
              className="px-2 py-1 bg-[#1e1528] hover:bg-[#312142] border border-[#7e22ce] text-[10px] font-bold uppercase text-[#d8b4fe] cursor-pointer"
            >
              <span className="text-[#fde047]">X</span> Scrap
            </button>
          )}
          {canScrap(it) && !it.unidentified && (it.kind === 'weapon' || it.kind === 'armor') && (
            <button
              type="button"
              disabled={Boolean(getReverseEngineerBar(p, it))}
              onClick={() => applyUpdate((prev) => performReverseEngineerItem(prev, it.id))}
              title={getReverseEngineerBar(p, it) ?? 'Destroy it to learn how to build it (+25 XP, salvage but no bits)'}
              className="px-2 py-1 bg-[#0e222a] hover:bg-[#163642] border border-[#22d3ee] text-[10px] font-bold uppercase text-[#a5f3fc] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span className="text-[#fde047]">R</span> RevEng
            </button>
          )}
        </div>
      )}
      {!it.unidentified && canHoldPowerCell(it) && (
        <div className="flex flex-col gap-0.5 pt-1.5 border-t border-[#16313a]" data-cell-panel="1">
          <span className="text-[10px] text-[#7fa4ad]">
            Power cell: {it.powerCell ? `${POWER_CELL_DEFS[it.powerCell].label}, ${it.cellCharge ?? 0} of ${POWER_CELL_DEFS[it.powerCell].maxCharge} charge` : 'none'}
          </span>
          {(Object.keys(POWER_CELL_DEFS) as PowerCellKind[]).map((ck) => {
            const def = POWER_CELL_DEFS[ck];
            const bar = getPowerCellBar(p, ck);
            return tinkerRow(ck, def.label, `${def.maxCharge} charge`, def, bar, 'Replaces the cell inside and any charge left in it', () =>
              applyUpdate((prev) => performSwapPowerCell(prev, it.id, ck))
            );
          })}
        </div>
      )}
      {it.kind === 'weapon' && !it.unidentified && (
        <div className="flex flex-col gap-0.5 pt-1.5 border-t border-[#16313a]" data-mod-panel="1">
          <span className="text-[10px] text-[#7fa4ad]">Mods ({getItemMods(it).length}/3)</span>
          {getItemMods(it).map((m) => (
            <div key={m} className="flex gap-2 px-1.5 text-[10px] text-[#5eead4]" title={WEAPON_MOD_DEFS[m].summary}>
              <span className="font-bold">{WEAPON_MOD_DEFS[m].label}</span>
              <span className="text-[#9ec2cb]">{WEAPON_MOD_DEFS[m].effect}</span>
            </div>
          ))}
          {getItemMods(it).length < 3 &&
            UI_MOD_ORDER.filter((m) => !getItemMods(it).includes(m)).map((m) => {
              const mDef = WEAPON_MOD_DEFS[m];
              return tinkerRow(m, mDef.label, mDef.effect, mDef, getModBar(p, it, m), mDef.summary, () => {
                if (inPack) setInvFollowId(it.id);
                applyUpdate((prev) => performModItem(prev, it.id, m));
              });
            })}
        </div>
      )}
    </div>
  );
  const paneHead = (label: string, active: boolean, right?: React.ReactNode) => (
    <div
      className={`flex items-center justify-between px-2.5 py-1 border-b text-[11px] font-bold uppercase tracking-[0.16em] shrink-0 ${
                  active ? 'bg-[#10282f] border-[#5eead4]/60 text-[#5eead4]' : 'bg-[#0a171c] border-[#1f444f] text-[#7fa4ad]'
                }`}
    >
      <span>{label}</span>
      {right}
    </div>
  );
  const overloaded = carryWt > carryCap;
  return (
    <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-3" onClick={() => setShowInventory(false)}>
      <div
        className="relative w-full max-w-[1100px] h-full max-h-[640px] bg-[#08151a] border border-[#5eead4]/70 flex flex-col font-mono"
        onClick={(e) => e.stopPropagation()}
      >
        {renderCharTabs()}
        {/* Header: tabs + currencies */}
        <div className="flex items-center justify-between gap-3 px-3 py-1.5 border-b border-[#1f444f] shrink-0">
          <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.14em]">
            {(
              [
                ['gear', 'Equipment & Inventory'],
                ['tinker', 'Tinkering'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setInvTab(id)}
                className={`px-2.5 py-1 border cursor-pointer ${
                            invTab === id
                              ? 'bg-[#13303a] border-[#5eead4] text-[#ccfbf1]'
                              : 'bg-[#0a171c] border-[#1f444f] text-[#7fa4ad] hover:border-[#2f6370]'
                          }`}
              >
                {label}
              </button>
            ))}
            <span className="ml-1 text-[10px] text-[#5e8089] normal-case tracking-normal">[T] switch</span>
          </div>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="text-[#38bdf8]">{p.waterDrams}$</span>
            <span className="text-[#c084fc]">
              Bits {p.bits ?? 0}{' '}
              <span className="text-[#7fa4ad]" title="Salvage by grade, from scrapped gear: A is common, D the finest. A finer piece can stand in for a coarser one.">
                [A{p.bitLocker?.A ?? 0} B{p.bitLocker?.B ?? 0} C{p.bitLocker?.C ?? 0} D{p.bitLocker?.D ?? 0}]
              </span>
            </span>
            <button
              type="button"
              onClick={() => setShowInventory(false)}
              className="font-bold text-[#9ab7be] hover:text-white cursor-pointer"
            >
              [Esc] Close
            </button>
          </div>
        </div>

        {invTab === 'gear' ? (
          <div className="flex-1 min-h-0 flex">
            {/* LEFT: body diagram, head to toe (Phase 23) */}
            <div
              className={`w-[400px] shrink-0 flex flex-col min-h-0 border-r ${invPane === 'equip' ? 'border-[#5eead4]/40' : 'border-[#1f444f]'}`}
              onMouseDown={() => setInvPane('equip')}
            >
              {paneHead('Body', invPane === 'equip', <span className="normal-case tracking-normal font-normal text-[#7fa4ad]">{equipRows.length} slots</span>)}
              <div className="flex items-center gap-2.5 px-2.5 py-1.5 border-b border-[#16313a] shrink-0">
                <div className="border border-[#1f444f] bg-[#050d10] p-1">
                  <PilgrimPortrait actor={p} size={34} />
                </div>
                <div className="min-w-0 text-[11px] leading-tight">
                  <div className="text-[#fde047] font-bold truncate">{p.name}</div>
                  <div className="text-[#9ec2cb] mt-0.5">
                    <span className="text-[#5eead4]">AV</span> {av} · <span className={getWornAV(p) > getBearing(p) ? 'text-[#fdba74]' : ''} title="Worn armour against your Bearing: past it, little or none of it counts (Skills tab)">Bearing {getWornAV(p)}/{getBearing(p)}</span> · <span className="text-[#5eead4]">DV</span> {dv} · <span className="text-[#c084fc]">MA</span> {ma} · <span className="text-[#f87171]">HP</span> {p.hp}/{p.maxHp}
                  </div>
                </div>
              </div>
              {/* Every weapon that swings, not just the main hand */}
              <div className="px-2.5 py-1 border-b border-[#16313a] shrink-0 text-[11px] leading-[15px]" title={weaponsTitle}>
                {weapons.map((w, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className={`min-w-0 truncate ${i === 0 ? 'text-[#fde68a]' : 'text-[#c9b27a]'}`}>{w.name}</span>
                    <span className="ml-auto shrink-0 text-[#9ec2cb]">
                      PV<span className="text-[#5eead4]">{w.pv}</span> {formatDice(w)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto pb-1" data-body-diagram="1">
                {bodyRegions.map((r) => {
                  const thrown = r.id === 'thrown' ? p.inventory.filter((it) => it.grenadeKind && !it.unidentified) : [];
                  return (
                    <div key={r.id} data-body-region={r.id}>
                      <div className="flex items-center gap-2 px-2.5 pt-1 text-[9px] font-bold uppercase tracking-[0.18em] text-[#5e8089]">
                        <span>{r.label}</span>
                        <span className="flex-1 border-b border-[#16313a]" />
                        {r.parts.length > 1 && <span className="font-normal tracking-normal">{r.parts.length}</span>}
                      </div>
                      {r.parts.map((part) => {
                        const i = equipRows.findIndex((row) => row.part.id === part.id);
                        const isCur = invPane === 'equip' && i === eqIdx;
                        return (
                          <div
                            key={part.id}
                            data-inv-cursor={isCur ? '1' : undefined}
                            data-body-part={part.id}
                            onMouseMove={isCur ? undefined : () => {
                              setInvPane('equip');
                              setInvEquipIdx(i);
                            }}
                            onClick={() => (part.equipped && !part.severed ? openItemPopup(part.equipped, part.id) : openSwap(part))}
                            className={`flex items-center gap-1 pl-4 pr-2 py-[2px] text-xs cursor-pointer border-l-2 ${
                                        isCur ? 'bg-[#12303a] border-[#fde047]' : i === eqIdx ? 'bg-[#0c1f25] border-transparent' : 'border-transparent hover:bg-[#0c2026]'
                                      }`}
                          >
                            <span className={`shrink-0 ${part.severed ? 'text-[#ef4444] line-through' : isCur ? 'text-[#ecfeff]' : 'text-[#7fa4ad]'}`}>
                              {part.label}
                            </span>
                            <span className="flex-1 border-b border-dotted border-[#16313a] mx-1 translate-y-[3px]" />
                            {part.severed ? (
                              <span className="text-[10px] font-bold text-[#ef4444] shrink-0">SEVERED{part.regrowTurns > 0 ? ` ${part.regrowTurns}t` : ''}</span>
                            ) : part.equipped ? (
                              <>
                                {part.equipped.rusted && (
                                  <span className="px-1 border border-[#c2410c] text-[9px] font-bold text-[#fdba74] shrink-0" title={describeRustPenalty(part.equipped)}>
                                    RUST
                                  </span>
                                )}
                                {part.equipped.isFungus && (
                                  <span className="px-1 border border-[#65a30d] text-[9px] font-bold text-[#bef264] shrink-0" title="Rooted in your flesh; only a cure can strip it.">
                                    ROOTED
                                  </span>
                                )}
                                {part.equipped.important && <span className="text-[#fde047] text-[10px] shrink-0" title="Important">★</span>}
                                {part.equipped.locked && <span className="px-1 border border-[#fb923c]/70 text-[9px] font-bold text-[#fdba74] shrink-0" title="Locked">LOCK</span>}
                                <ItemSprite item={part.equipped} size={14} />
                                <span className="truncate font-bold max-w-[170px]" style={{ color: part.equipped.color }}>
                                  {part.equipped.name}
                                </span>
                              </>
                            ) : (
                              <span className="text-[#3b6570] shrink-0">-</span>
                            )}
                          </div>
                        );
                      })}
                      {r.id === 'floating' && r.parts.length === 0 && (
                        <div className="pl-4 pr-2 py-[2px] text-[11px] text-[#3b6570] italic">Nothing floats beside you.</div>
                      )}
                      {r.id === 'thrown' &&
                        (thrown.length === 0 ? (
                          <div className="pl-4 pr-2 py-[2px] text-[11px] text-[#3b6570] italic">No grenades in the pack.</div>
                        ) : (
                          thrown.map((it) => (
                            <div
                              key={it.id}
                              onClick={() => beginGrenadeTargeting(it.id)}
                              title="Aim and throw"
                              className="flex items-center gap-1 pl-4 pr-2 py-[2px] text-xs cursor-pointer border-l-2 border-transparent hover:bg-[#0c2026]"
                            >
                              <span className="truncate font-bold" style={{ color: it.color }}>
                                {it.name}
                              </span>
                              <span className="ml-auto shrink-0 text-[10px] text-[#fde047]">Aim</span>
                            </div>
                          ))
                        ))}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RIGHT: the pack, nine collapsible sections (Phase 23) */}
            <div className="flex-1 min-w-0 flex flex-col min-h-0" onMouseDown={() => setInvPane('pack')}>
              {paneHead(
                'Pack',
                invPane === 'pack',
                (() => {
                  const junkCount = p.inventory.filter(isScrapJunk).length;
                  return (
                    <span className="flex items-center gap-2 normal-case tracking-normal font-normal text-[#7fa4ad]">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          applyUpdate((prev) => performToggleAutoLootFilter(prev));
                        }}
                        title="Toggle whether Auto-Explore (O) skips heavy (>= 8#) mundane armor & weapons"
                        className={`px-1.5 py-0.5 border text-[10px] font-bold cursor-pointer ${
                                    game.autoLootSkipHeavy
                                      ? 'bg-[#102b35] border-[#38bdf8]/60 text-[#7dd3fc]'
                                      : 'bg-[#08151a] border-[#1f444f] text-[#7fa4ad] hover:text-[#cfe3e8]'
                                  }`}
                      >
                        Auto-Loot: {game.autoLootSkipHeavy ? 'Light' : 'All'}
                      </button>
                      {junkCount > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            applyUpdate((prev) => performScrapAllJunk(prev));
                          }}
                          title={`Scrap all unmodded, identified, non-relic, non-quest gear in pack (spares relics, quests, unidentified, modded & utility items, crysteel, zetachrome, and anything worth ${SCRAP_JUNK_MAX_VALUE}+ drams)`}
                          className="px-1.5 py-0.5 bg-[#20132e] hover:bg-[#2f1c45] border border-[#c084fc]/60 text-[10px] font-bold text-[#e9d5ff] cursor-pointer"
                        >
                          Scrap Junk ({junkCount})
                        </button>
                      )}
                      <span>
                        {p.inventory.length} items · {carryWt}/{carryCap}#
                      </span>
                    </span>
                  );
                })()
              )}
              <div className="flex-1 min-h-0 overflow-y-auto py-1" data-pack-list="1">
                {packRows.length === 0 && <div className="px-3 py-2 text-xs text-[#5d828a] italic">Your pack is empty.</div>}
                {packRows.map((row, i) => {
                  const isCur = invPane === 'pack' && i === pkIdx;
                  if (row.kind === 'head') {
                    const shut = packCollapsed.includes(row.sec.id);
                    return (
                      <div
                        key={`sec-${row.sec.id}`}
                        data-inv-cursor={isCur ? '1' : undefined}
                        data-pack-section={row.sec.id}
                        onMouseMove={isCur ? undefined : () => {
                          setInvPane('pack');
                          setInvPackIdx(i);
                        }}
                        onClick={() => togglePackSection(row.sec.id)}
                        className={`flex items-center gap-2 px-3 pt-1.5 pb-0.5 text-[10px] font-bold uppercase tracking-[0.16em] cursor-pointer border-l-2 ${
                                    isCur ? 'bg-[#12303a] border-[#fde047] text-[#ccfbf1]' : 'border-transparent text-[#5e8089] hover:text-[#9ec2cb]'
                                  }`}
                      >
                        <span className="w-3 text-center">{shut ? '▸' : '▾'}</span>
                        <span>{row.sec.label}</span>
                        <span className="font-normal tracking-normal">({row.sec.items.length})</span>
                        <span className="ml-auto font-normal tracking-normal">{row.sec.weight}#</span>
                      </div>
                    );
                  }
                  const it = row.it;
                  return (
                    <div
                      key={it.id}
                      data-inv-cursor={isCur ? '1' : undefined}
                      data-pack-item={it.id}
                      onMouseMove={isCur ? undefined : () => {
                        setInvPane('pack');
                        setInvPackIdx(i);
                      }}
                      onClick={() => openItemPopup(it)}
                      className={`flex items-center gap-1.5 pl-6 pr-3 py-[2px] text-xs cursor-pointer border-l-2 ${
                                  isCur
                                    ? 'bg-[#12303a] border-[#fde047]'
                                    : it.important
                                      ? 'bg-[#1d1807]/60 border-[#fde047]/45 hover:bg-[#241e09]/80'
                                      : i === pkIdx
                                        ? 'bg-[#0c1f25] border-transparent'
                                        : 'border-transparent hover:bg-[#0c2026]'
                                }`}
                    >
                      <ItemSprite item={it} size={16} />
                      {it.important && <span className="text-[#fde047] text-[10px] shrink-0" title="Important">★</span>}
                      <span className="truncate" style={{ color: it.unidentified ? '#e879f9' : isCur ? '#ecfeff' : it.important ? '#fef3c7' : '#b7d6de' }}>
                        {it.unidentified ? `? ${it.unidentifiedName || 'Strange Artifact'}` : it.name}
                      </span>
                      {it.locked && (
                        <span className="px-1 border border-[#fb923c]/70 text-[9px] font-bold text-[#fdba74] shrink-0" data-item-locked="1" title="Locked">
                          LOCK
                        </span>
                      )}
                      {it.note && (
                        <span className="truncate max-w-[140px] italic text-[10px] text-[#99f6e4]/90" data-item-note="1" title={it.note}>
                          {it.note}
                        </span>
                      )}
                      {it.rusted && (
                        <span className="px-1 border border-[#c2410c] text-[9px] font-bold text-[#fdba74] shrink-0" title={describeRustPenalty(it)}>
                          RUST
                        </span>
                      )}
                      {isVesselItem(it) && (
                        <span
                          className="ml-auto w-2 h-2 shrink-0 border border-[#2f6370]"
                          title={it.liquidKind ? LIQUID_DEFS[it.liquidKind].label : 'Empty'}
                          style={{ backgroundColor: it.liquidKind && getVesselDrams(it) > 0 ? LIQUID_COLORS[it.liquidKind] : 'transparent' }}
                        />
                      )}
                      <span className={`${isVesselItem(it) ? '' : 'ml-auto '}shrink-0 text-[10px] text-[#67e8f9]`}>{itemStatLine(it)}</span>
                      <span className="w-10 text-right shrink-0 text-[11px] text-[#7fa4ad]">{getItemWeight(it)}#</span>
                    </div>
                  );
                })}
              </div>
              {/* What the cursor is on, in brief; ⏎ opens everything about it */}
              {(() => {
                const focus = invPane === 'equip' ? cursorPart?.equipped ?? null : cursorItem;
                return (
                  <div className="px-3 py-1 border-t border-[#1f444f] shrink-0 min-h-[54px] max-h-[68px] text-[11px] leading-snug overflow-hidden" data-inv-brief="1">
                    {focus ? (
                      <>
                        {focus.important && <span className="text-[#fde047] mr-1">★</span>}
                        <span className="font-bold" style={{ color: focus.unidentified ? '#e879f9' : focus.color }}>
                          {focus.unidentified ? focus.unidentifiedName || 'Strange Artifact' : focus.name}
                        </span>
                        <span className="text-[#67e8f9]"> {itemStatLine(focus)}</span>
                        {focus.locked && <span className="text-[#fdba74]"> · [LOCKED]</span>}
                        {focus.rusted && <span className="text-[#fdba74]"> · rusted: {describeRustPenalty(focus)}</span>}
                        {focus.note && <span className="text-[#99f6e4] italic"> · &ldquo;{focus.note}&rdquo;</span>}
                        <span className="block line-clamp-2 text-[#9ec2cb]">{focus.unidentified ? 'An unidentified artifact.' : itemBlurb(focus)}</span>
                      </>
                    ) : (
                      <span className="text-[#5e8089] italic">
                        {invPane === 'pack' && cursorRow?.kind === 'head' ? 'Enter folds or opens this section.' : 'Nothing here.'}
                      </span>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        ) : (
          /* TINKERING tab */
          <div className="flex-1 min-h-0 flex">
            <div className="flex-1 min-w-0 flex flex-col min-h-0 border-r border-[#1f444f]">
              {paneHead(
                'Fabricate from bits',
                true,
                <span className="normal-case tracking-normal font-normal text-[#7fa4ad]">scrap gear with [X] for more bits</span>
              )}
              <div className="flex-1 min-h-0 overflow-y-auto py-1">
                {TINKER_RECIPES.map((rec, i) => {
                  const gate = canCraftTinkerRecipe(p, rec);
                  const canMake = gate.ok;
                  const known = gate.schematicKnown;
                  const intMet = getActorEffectiveInt(p) >= rec.minInt;
                  const isCur = i === tkIdx;
                  return (
                    <div
                      key={rec.id}
                      data-inv-cursor={isCur ? '1' : undefined}
                      onMouseMove={isCur ? undefined : () => setInvTinkerIdx(i)}
                      onClick={() => canMake && applyUpdate((prev) => performCraftTinkerItem(prev, rec.id))}
                      className={`flex items-center gap-2 px-3 py-1 text-xs cursor-pointer border-l-2 ${
                                  isCur ? 'bg-[#12303a] border-[#fde047]' : 'border-transparent hover:bg-[#0c2026]'
                                } ${canMake ? '' : 'opacity-50'}`}
                    >
                      <span className={isCur ? 'text-[#ecfeff] font-bold' : known ? 'text-[#d8b4fe]' : 'text-[#7fa4ad]'}>
                        {known ? rec.name : `[LOCKED] ${rec.name}`}
                      </span>
                      {!known ? (
                        <span className="ml-auto text-[10px] text-[#fbbf24]">
                          NEEDS DISK · T{rec.tinkerTier}
                        </span>
                      ) : (
                        <span className={`ml-auto text-[10px] ${intMet ? 'text-[#7fa4ad]' : 'text-[#f87171]'}`}>
                          T{rec.tinkerTier} · INT {rec.minInt}
                        </span>
                      )}
                      <span className="text-[#fde047] w-7 text-right">{rec.bitsCost}b</span>
                    </div>
                  );
                })}
                <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#22d3ee]">
                  Your blueprints ({blueprints.length})
                </div>
                {blueprints.length === 0 && (
                  <div className="px-3 pb-1 text-[11px] text-[#5e8089] italic">
                    Reverse engineer a weapon or a piece of armour with [R] to learn how to build it.
                  </div>
                )}
                {blueprints.map((bp, j) => {
                  const i = TINKER_RECIPES.length + j;
                  const isCur = i === tkIdx;
                  const bar = getBlueprintBar(p, bp);
                  return (
                    <div
                      key={bp.name}
                      data-inv-cursor={isCur ? '1' : undefined}
                      data-blueprint={bp.name}
                      title={bar ?? undefined}
                      onMouseMove={isCur ? undefined : () => setInvTinkerIdx(i)}
                      onClick={() => !bar && applyUpdate((prev) => performBuildBlueprint(prev, bp.name))}
                      className={`flex items-center gap-2 px-3 py-1 text-xs cursor-pointer border-l-2 ${
                                  isCur ? 'bg-[#12303a] border-[#fde047]' : 'border-transparent hover:bg-[#0c2026]'
                                } ${bar ? 'opacity-50' : ''}`}
                    >
                      <span className="font-bold" style={{ color: bp.template.color }}>
                        {bp.name}
                      </span>
                      <span className="ml-auto text-[10px] text-[#7fa4ad]">INT {bp.minInt}</span>
                      <span className="text-[#fde047] w-14 text-right">
                        {bp.bitsCost}b {bp.tierCost}{bp.tier}
                      </span>
                    </div>
                  );
                })}
                <div className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#fdba74]">
                  Rusted gear ({rustedGear.length})
                </div>
                {rustedGear.length === 0 && (
                  <div className="px-3 pb-1 text-[11px] text-[#5e8089] italic">
                    Nothing you carry is rusted. Acid, corrosive gas, the Rust Wells and some creatures rust metal.
                  </div>
                )}
                {rustedGear.map((it, j) => {
                  const i = TINKER_RECIPES.length + blueprints.length + j;
                  const isCur = i === tkIdx;
                  const bar = getRustRepairBar(p, it);
                  return (
                    <button
                      type="button"
                      key={`rust-${it.id}`}
                      data-inv-cursor={isCur ? '1' : undefined}
                      data-rust-repair={it.id}
                      title={bar ?? `Mend ${it.name}`}
                      aria-disabled={bar ? true : undefined}
                      onMouseMove={isCur ? undefined : () => setInvTinkerIdx(i)}
                      onClick={() => !bar && applyUpdate((prev) => performRepairRust(prev, it.id))}
                      className={`w-full text-left flex items-center gap-2 px-3 py-1 text-xs border-l-2 ${
                                  bar ? 'cursor-not-allowed' : 'cursor-pointer'
                                } ${isCur ? 'bg-[#12303a] border-[#fde047]' : 'border-transparent hover:bg-[#0c2026]'} ${bar ? 'opacity-50' : ''}`}
                    >
                      <span className="font-bold" style={{ color: it.color }}>
                        Mend {it.name}
                      </span>
                      <span className="ml-auto text-[10px] text-[#fdba74]">{describeRustPenalty(it)}</span>
                      <span className="text-[#fde047] w-14 text-right">
                        {RUST_REPAIR_COST.bitsCost}b {RUST_REPAIR_COST.count}{RUST_REPAIR_COST.tier}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="w-[290px] shrink-0 flex flex-col min-h-0">
              {paneHead('Detail', false)}
              {(() => {
                const rusty = rustedGear[tkIdx - TINKER_RECIPES.length - blueprints.length];
                if (rusty) {
                  const bar = getRustRepairBar(p, rusty);
                  return (
                    <div className="p-3 flex flex-col gap-1.5">
                      <div className="text-sm font-bold" style={{ color: rusty.color }}>{rusty.name}</div>
                      <div className="text-[11px] text-[#fdba74]">Rusted: {describeRustPenalty(rusty)}</div>
                      <div className="text-[10px] uppercase tracking-wider text-[#fde047]">
                        Scouring costs {RUST_REPAIR_COST.bitsCost} bits and {RUST_REPAIR_COST.count} {RUST_REPAIR_COST.tier} salvage
                      </div>
                      <div className={`text-[10px] uppercase tracking-wider ${bar ? 'text-[#f87171]' : 'text-[#4ade80]'}`}>{bar ?? 'Ready to mend'}</div>
                      <div className="text-xs leading-relaxed text-[#cfe3e8]">
                        A town tinker, smith or armourer will scour it for drams instead.
                      </div>
                    </div>
                  );
                }
                const bp = blueprints[tkIdx - TINKER_RECIPES.length];
                if (bp) {
                  const bar = getBlueprintBar(p, bp);
                  return (
                    <div className="p-3 flex flex-col gap-1.5">
                      <div className="text-sm font-bold" style={{ color: bp.template.color }}>{bp.name}</div>
                      <div className="text-[11px] text-[#67e8f9]">
                        {itemStatLine({ ...bp.template, id: bp.name, unidentified: false } as TobItem)}
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-[#fde047]">
                        Costs {bp.bitsCost} bits and {bp.tierCost} {bp.tier} salvage · Requires INT {bp.minInt}
                      </div>
                      <div className={`text-[10px] uppercase tracking-wider ${bar ? 'text-[#f87171]' : 'text-[#4ade80]'}`}>
                        {bar ?? 'Ready to build'}
                      </div>
                      <div className="text-xs leading-relaxed text-[#cfe3e8]">{bp.template.description}</div>
                    </div>
                  );
                }
                const activeRec = TINKER_RECIPES[tkIdx];
                const activeKnown = activeRec ? hasLearnedTinkerRecipe(p, activeRec.id) : false;
                return (
                  <div className="p-3 flex flex-col gap-1.5">
                    <div className="text-sm font-bold text-[#d8b4fe]">{activeRec?.name}</div>
                    <div className={`text-[10px] uppercase tracking-wider ${activeKnown ? 'text-[#4ade80]' : 'text-[#fbbf24]'}`}>
                      {activeKnown
                        ? 'Schematic: Learned'
                        : `Schematic: Locked — Find or buy Data Disk: ${activeRec?.name}`}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-[#fde047]">
                      Costs {activeRec?.bitsCost} bits · you have {p.bits ?? 0}
                    </div>
                    <div className={`text-[10px] uppercase tracking-wider ${getActorEffectiveInt(p) >= (activeRec?.minInt ?? 0) ? 'text-[#5eead4]' : 'text-[#f87171]'}`}>
                      Tinker Tier {activeRec?.tinkerTier} · Requires INT {activeRec?.minInt} (your INT: {getActorEffectiveInt(p)}, Tier {getActorTinkerTier(p)})
                    </div>
                    <div className="text-xs leading-relaxed text-[#cfe3e8]">{activeRec?.summary}</div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* Footer: carry weight + key legend */}
        <div className="flex items-center justify-between gap-4 px-3 py-1.5 border-t border-[#1f444f] text-[11px] shrink-0">
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[#7fa4ad]">Weight</span>
            <span className="w-28 h-2 bg-[#0b1b21] border border-[#1f444f] relative overflow-hidden">
              <span
                className={`absolute inset-y-0 left-0 ${overloaded ? 'bg-[#ef4444]' : carryWt / carryCap > 0.8 ? 'bg-[#fbbf24]' : 'bg-[#5eead4]'}`}
                style={{ width: `${Math.min(100, (carryWt / Math.max(1, carryCap)) * 100)}%` }}
              />
            </span>
            <span className={overloaded ? 'text-[#f87171] font-bold' : 'text-[#e4f1f3]'}>
              {carryWt}/{carryCap}#
            </span>
            {overloaded && <span className="text-[#f87171] font-bold">OVERBURDENED</span>}
          </div>
          <div className="flex items-center gap-3 flex-wrap justify-end">
            <KeyHint k="↑↓">Move</KeyHint>
            {invTab === 'gear' ? (
              <>
                <KeyHint k="←→">Pane</KeyHint>
                {invPane === 'equip' ? (
                  <>
                    <KeyHint k="⏎">Actions</KeyHint>
                    <KeyHint k="W">Swap</KeyHint>
                    <KeyHint k="U">Unequip</KeyHint>
                  </>
                ) : (
                  <>
                    {cursorItem && isVesselItem(cursorItem) ? (
                      <>
                        <KeyHint k="F">Fill</KeyHint>
                        <KeyHint k="D">Drink</KeyHint>
                        <KeyHint k="P">Pour</KeyHint>
                        <KeyHint k="S">{VESSEL_DEFS[cursorItem.vesselKind].shatters ? 'Throw' : 'Splash'}</KeyHint>
                      </>
                    ) : (
                      <>
                        <KeyHint k="⏎">{cursorRow?.kind === 'head' ? 'Fold' : 'Actions'}</KeyHint>
                        <KeyHint k="E">{cursorItem ? itemPrimaryLabel(cursorItem) ?? 'Use' : 'Use'}</KeyHint>
                        <KeyHint k="G">Drop</KeyHint>
                        <KeyHint k="X">Scrap</KeyHint>
                      </>
                    )}
                  </>
                )}
              </>
            ) : (
              <KeyHint k="⏎">Fabricate</KeyHint>
            )}
            <span className="text-[#fbbf24]" title="Using, equipping, swapping or removing an item lets everyone else act.">Item actions take a turn</span>
            <KeyHint k="T">Tinker</KeyHint>
            <KeyHint k="Esc">Close</KeyHint>
          </div>
        </div>

        {/* Phase 23: centred item popup — actions, a mod list, or the full look */}
        {popupItem && !swapPart && (() => {
          const it = popupItem;
          const inPack = p.inventory.some((x) => x.id === it.id);
          const acts = popupActions(it);
          const at = Math.min(invPopupIdx, acts.length - 1);
          return (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10" onClick={closeItemPopup}>
              <div
                className="w-[480px] max-h-[540px] bg-[#0a1a20] border border-[#5eead4]/70 flex flex-col"
                data-item-popup={it.id}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-3 py-2 border-b border-[#1f444f] flex items-center justify-between gap-2.5 shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="border border-[#2f6370] bg-[#050d10] p-1 shrink-0" data-item-popup-sprite="1">
                      <ItemSprite item={it} size={44} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate flex items-center gap-1.5" style={{ color: it.unidentified ? '#e879f9' : it.color }}>
                        {it.important && <span className="text-[#fde047] shrink-0" title="Important">★</span>}
                        <span className="truncate">{it.unidentified ? it.unidentifiedName || 'Strange Artifact' : it.name}</span>
                      </div>
                      {it.note && <div className="text-[10px] italic text-[#99f6e4] truncate">{it.note}</div>}
                    </div>
                  </div>
                  <button type="button" onClick={closeItemPopup} className="text-[11px] font-bold text-[#9ab7be] hover:text-white cursor-pointer shrink-0">
                    [Esc]
                  </button>
                </div>
                <div className="px-3 py-1.5 border-b border-[#16313a] shrink-0 text-[10px] uppercase tracking-wider text-[#5eead4] flex flex-wrap gap-x-2">
                  <span>{PACK_SECTIONS.find((sec) => sec.id === getPackSection(it))?.label}</span>
                  {popupPart && <span className="text-[#fde68a]">worn · {popupPart.label}</span>}
                  {it.slot && <span>{it.slot}</span>}
                  <span>{getItemWeight(it)}#</span>
                  <span>{it.valueDrams}$</span>
                  {itemStatLine(it) && <span className="text-[#67e8f9] normal-case">{itemStatLine(it)}</span>}
                  {it.rusted ? (
                    <span className="text-[#fdba74] font-bold" data-rust-badge="1">Rusted: {describeRustPenalty(it)}</span>
                  ) : (
                    isRustProne(it) && <span className="text-[#7fa4ad] normal-case">metal, can rust</span>
                  )}
                  {it.stolenFrom && (
                    <span className="text-[#fca5a5] font-bold" data-stolen-badge="1">
                      Stolen from {getFactionDisplayName(it.stolenFrom, game.sultans)}
                    </span>
                  )}
                  {it.important && <span className="text-[#fde047] font-bold" data-important-badge="1">Important</span>}
                  {it.locked && <span className="text-[#fdba74] font-bold" data-locked-badge="1">Locked</span>}
                </div>
                {invPopupMode === 'note' ? (
                  <div className="p-3 flex flex-col gap-2">
                    <label className="text-[10px] uppercase tracking-wider text-[#99f6e4]">
                      Item note (max {ITEM_NOTE_MAX_LEN} chars, blank clears)
                    </label>
                    <input
                      type="text"
                      autoFocus
                      maxLength={ITEM_NOTE_MAX_LEN}
                      value={invNoteDraft}
                      data-item-note-input="1"
                      onChange={(e) => setInvNoteDraft(e.target.value)}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          saveItemNote(it.id, invNoteDraft);
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          setInvPopupMode('actions');
                        }
                      }}
                      placeholder="e.g. save for deep strata"
                      className="w-full px-2 py-1.5 bg-[#050d10] border border-[#5eead4]/70 text-xs text-[#e4f1f3] focus:outline-none focus:border-[#fde047]"
                    />
                    <div className="flex items-center gap-2 text-[10px]">
                      <button
                        type="button"
                        onClick={() => saveItemNote(it.id, invNoteDraft)}
                        className="px-2.5 py-1 bg-[#0e2a24] hover:bg-[#164238] border border-[#4ade80] font-bold uppercase text-[#bbf7d0] cursor-pointer"
                      >
                        Save [Enter]
                      </button>
                      <button
                        type="button"
                        onClick={() => saveItemNote(it.id, '')}
                        className="px-2.5 py-1 bg-[#2a1212] hover:bg-[#3f1a1a] border border-[#f87171]/70 font-bold uppercase text-[#fecaca] cursor-pointer"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => setInvPopupMode('actions')}
                        className="ml-auto px-2.5 py-1 bg-[#0a171c] hover:bg-[#13303a] border border-[#2f6370] font-bold uppercase text-[#9ab7be] cursor-pointer"
                      >
                        Back [Esc]
                      </button>
                    </div>
                  </div>
                ) : invPopupMode === 'look' ? (
                  <div className="flex-1 min-h-0 overflow-y-auto p-3">{renderItemDetail(it, false)}</div>
                ) : invPopupMode === 'mods' ? (
                  <div className="flex-1 min-h-0 overflow-y-auto py-1">
                    <div className="px-3 pb-1 text-[10px] text-[#7fa4ad]">
                      Fitted: {getItemMods(it).map((m) => WEAPON_MOD_DEFS[m].label).join(', ') || 'none'} ({getItemMods(it).length}/3)
                    </div>
                    {popupModRows.map((m, i) => {
                      const def = WEAPON_MOD_DEFS[m];
                      const bar = getModBar(p, it, m);
                      const isCur = i === Math.min(invPopupIdx, popupModRows.length - 1);
                      return (
                        <div
                          key={m}
                          data-inv-cursor={isCur ? '1' : undefined}
                          onMouseMove={isCur ? undefined : () => setInvPopupIdx(i)}
                          onClick={() => {
                            if (bar) return;
                            setInvFollowId(it.id);
                            applyUpdate((prev) => performModItem(prev, it.id, m));
                            setInvPopupMode('actions');
                          }}
                          title={bar ? `${bar}. ${def.summary}` : def.summary}
                          className={`flex items-center gap-2 px-3 py-1 text-xs border-l-2 ${bar ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'} ${
                                      isCur ? 'bg-[#12303a] border-[#fde047]' : 'border-transparent hover:bg-[#0c2026]'
                                    }`}
                        >
                          <span className="font-bold text-[#bae6fd]">{def.label}</span>
                          <span className="truncate text-[#9ec2cb]">{def.effect}</span>
                          <span className={`ml-auto shrink-0 text-[10px] ${bar ? 'text-[#f87171]' : 'text-[#fde047]'}`}>{bar ?? `${def.bitsCost}b ${def.tier}`}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex-1 min-h-0 overflow-y-auto">
                    <div className="px-3 py-1.5 text-xs leading-relaxed text-[#cfe3e8]">
                      {it.unidentified ? 'An unidentified artifact. Examine it to learn what it is.' : itemBlurb(it)}
                    </div>
                    {inPack && <div className="px-3">{renderGearComparison(it, p)}</div>}
                    <div className="py-1">
                      {acts.map((a, i) => {
                        const isCur = i === at;
                        return (
                          <div
                            key={a.key}
                            data-inv-cursor={isCur ? '1' : undefined}
                            data-popup-action={a.key}
                            onMouseMove={isCur ? undefined : () => setInvPopupIdx(i)}
                            onClick={() => runPopupAction(a)}
                            title={a.bar ?? undefined}
                            className={`flex items-center gap-2 px-3 py-[3px] text-xs border-l-2 ${a.bar ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'} ${
                                        isCur ? 'bg-[#12303a] border-[#fde047]' : 'border-transparent hover:bg-[#0c2026]'
                                      }`}
                          >
                            <span className="w-8 text-center shrink-0 px-1 border border-[#2f6370] bg-[#0b1c21] text-[10px] text-[#fde047]">{a.hot}</span>
                            <span className="font-bold" style={{ color: a.tone }}>
                              {a.label}
                            </span>
                            {a.bar && <span className="ml-auto shrink-0 text-[10px] text-[#f87171]">{a.bar}</span>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                <div className="px-3 py-1 border-t border-[#1f444f] shrink-0 flex items-center gap-3 text-[11px]">
                  <KeyHint k="↑↓">Move</KeyHint>
                  <KeyHint k="⏎">{invPopupMode === 'actions' ? 'Do' : invPopupMode === 'mods' ? 'Fit' : 'Back'}</KeyHint>
                  <KeyHint k="Esc">{invPopupMode === 'actions' ? 'Cancel' : 'Back'}</KeyHint>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Quick-swap popup for the selected limb */}
        {swapPart && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10" onClick={() => setInvSwapPartId(null)}>
            <div
              className="w-[440px] max-h-[440px] bg-[#0a1a20] border border-[#fde047]/70 flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-3 py-1.5 border-b border-[#1f444f] text-[11px] font-bold uppercase tracking-[0.16em] text-[#fde047] flex justify-between">
                <span>Equip: {swapPart.label}</span>
                <span className="text-[#7fa4ad] font-normal tracking-normal normal-case">[Esc] cancel</span>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto py-1">
                {swapOptions.length === 0 && (
                  <div className="px-3 py-3 text-xs text-[#5e8089] italic">
                    Nothing in your pack fits a {swapPart.slot} slot.
                  </div>
                )}
                {swapOptions.map((opt, i) => {
                  const isCur = i === swIdx;
                  return (
                    <div
                      key={opt.key}
                      data-inv-cursor={isCur ? '1' : undefined}
                      onMouseMove={isCur ? undefined : () => setInvSwapIdx(i)}
                      onClick={() => applySwap(opt)}
                      className={`px-3 py-1.5 text-xs cursor-pointer border-l-2 ${
                                  isCur ? 'bg-[#12303a] border-[#fde047]' : 'border-transparent hover:bg-[#0c2026]'
                                }`}
                    >
                      {opt.item ? (
                        <>
                          <div className="flex items-center gap-2">
                            <ItemSprite item={opt.item} size={15} />
                            {opt.item.important && <span className="text-[#fde047] text-[10px]">★</span>}
                            <span className="font-bold truncate" style={{ color: opt.item.color }}>
                              {opt.item.name}
                            </span>
                            {opt.item.locked && <span className="px-1 border border-[#fb923c]/70 text-[9px] font-bold text-[#fdba74] shrink-0">LOCK</span>}
                            <span className="ml-auto text-[10px] text-[#67e8f9]">{itemStatLine(opt.item)}</span>
                            <span className="text-[11px] text-[#7fa4ad]">{getItemWeight(opt.item)}#</span>
                          </div>
                          {isCur && renderGearComparison(opt.item, p)}
                        </>
                      ) : (
                        <span className="text-[#f87171] font-bold">
                          Remove {swapPart.equipped?.name}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
