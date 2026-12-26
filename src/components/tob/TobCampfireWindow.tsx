/**
 * Caverns of Tob: the campfire: cooking, preserving, boiling.
 */
import type React from 'react';
import { getBoiledYield } from '../../utils/tob/tobLiquids';
import { TURNS_PER_HOUR, formatClockReadout, formatTobDate, getTobTime } from '../../utils/tob/tobTime';
import {
  ALL_LIQUID_KINDS, BOIL_TURNS_PER_DRAM, COOKING_INGREDIENT_OPTIONS, COOKING_RECIPES,
  type CookingIngredientChoice, EXOTIC_COOK_DEFS, EXOTIC_INGREDIENTS, EXOTIC_KINDS, LIQUID_DEFS, type LiquidKind, type TobActor, type TobGameState,
  compileCombinatorialMeal, getCarriedLiquidDrams, getRestBlocker, hasVisibleHostile, knowsRecipe, performBoilBrackish,
  performCookCustomMeal, performCookExoticMeal, performCookMeal, performRest,
} from '../../utils/tobEngine';
import { LIQUID_COLORS, ModalPixelIcon } from './tobScreenShared';

interface TobCampfireWindowProps {
  game: TobGameState;
  p: TobActor;
  cookIngA: 'water' | 'glowcap' | 'brine_salt' | 'jerky' | 'witchwood';
  cookIngB: 'water' | 'glowcap' | 'brine_salt' | 'jerky' | 'witchwood';
  setShowCampfire: (v: boolean | ((open: boolean) => boolean)) => void;
  applyUpdate: (updater: (prev: TobGameState) => TobGameState) => void;
  kc: (action: string) => string;
  setCookIngA: React.Dispatch<React.SetStateAction<'water' | 'glowcap' | 'brine_salt' | 'jerky' | 'witchwood'>>;
  setCookIngB: React.Dispatch<React.SetStateAction<'water' | 'glowcap' | 'brine_salt' | 'jerky' | 'witchwood'>>;
  beginPourTargeting: (liquid: LiquidKind, vesselId?: string) => void;
}

export function TobCampfireWindow({ game, p, cookIngA, cookIngB, setShowCampfire, applyUpdate, kc, setCookIngA, setCookIngB, beginPourTargeting }: TobCampfireWindowProps) {
  const campHostile = hasVisibleHostile(game);
  const ingCount = (id: CookingIngredientChoice) =>
    id === 'water'
      ? p.waterDrams
      : p.inventory.filter((it) => it.ingredientKind === id).length;
  const stewPreview = compileCombinatorialMeal(cookIngA, cookIngB);
  const stewNeed = new Map<CookingIngredientChoice, number>();
  for (const c of [cookIngA, cookIngB]) stewNeed.set(c, (stewNeed.get(c) ?? 0) + 1);
  const stewMissing = [...stewNeed]
    .filter(([id, n]) => ingCount(id) < n)
    .map(([id, n]) => `${n}x ${COOKING_INGREDIENT_OPTIONS.find((o) => o.id === id)?.label ?? id}`);
  const stewWhy = campHostile
    ? 'Hostiles in sight'
    : stewMissing.length > 0
      ? `Missing: ${stewMissing.join(', ')}`
      : '';
  const POUR_NOTES: Partial<Record<LiquidKind, string>> = {
    water: 'Douses fire, cools whoever it lands on, and hardens lava into shale.',
    brackish_water: 'Douses fire and hardens lava like fresh water. Not fit to drink.',
    oil: 'Slicks the tile. Inert until a flame finds it, then it burns.',
    acid: '6 damage to whoever stands there, and leaves an acid pool.',
    blood: 'Pools on the tile. Inert, but it mixes with other liquids.',
  };
  const flaskRows = ALL_LIQUID_KINDS.filter(
    (k) => !LIQUID_DEFS[k].exotic || getCarriedLiquidDrams(p, k) > 0
  ).map((k) => {
    const def = LIQUID_DEFS[k];
    const cost = def.exotic ? 1 : 2;
    return {
      kind: k,
      label: k === 'water' ? `${def.label} (reserve)` : `${def.label} (vessels)`,
      count: k === 'water' ? p.waterDrams : getCarriedLiquidDrams(p, k),
      cost,
      note: `${POUR_NOTES[k] ?? def.description} Pours ${cost} dr.`,
    };
  });
  return (
  <div
    className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-6"
    onClick={() => setShowCampfire(false)}
  >
    <div
      className="w-[740px] max-h-[560px] bg-[#08151a] border border-[#f59e0b]/80 p-5 flex flex-col gap-3"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between border-b border-[#1f444f] pb-2">
        <div className="flex items-center gap-2.5">
          <ModalPixelIcon id="campfire" size={26} />
          <div>
            <span className="text-base font-bold tracking-[0.14em] text-[#fde68a]">
              CAMPFIRE COOKING &amp; UTILITY FLASKS
            </span>
          {(p.mealBuff || p.customMeal) && (
            <div className="mt-0.5">
          {p.mealBuff && (
            <span className="mr-3 text-xs font-bold text-[#4ade80]">
              Meal: {p.mealBuff.name} ({p.mealBuff.turns}t)
            </span>
          )}
          {p.customMeal && (
            <span className="text-xs font-bold text-[#5eead4]" title={p.customMeal.summary}>
              Stew: {p.customMeal.name} ({p.customMeal.turnsLeft}t)
            </span>
          )}
            </div>
          )}
          {campHostile && (
            <div className="text-[11px] font-bold text-[#f87171] mt-0.5">
              Hostiles in sight &mdash; the fire won&apos;t catch.
            </div>
          )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowCampfire(false)}
          className="text-xs font-bold text-[#9ab7be] hover:text-white cursor-pointer"
        >
          [ESC / C] CLOSE
        </button>
      </div>

      {(() => {
        const clk = getTobTime(game.turn);
        const restWhy = getRestBlocker(game);
        const restBtn = (label: string, hint: string, run: () => void) => (
          <button
            type="button"
            disabled={Boolean(restWhy)}
            title={restWhy ?? hint}
            onClick={() => {
              run();
              setShowCampfire(false);
            }}
            className={`px-2.5 py-1 text-[11px] font-bold border ${
                        restWhy
                          ? 'border-[#1f444f] text-[#4b6b73] cursor-not-allowed'
                          : 'border-[#2f6370] bg-[#0b1a20] text-[#d7eef2] hover:border-[#5eead4] cursor-pointer'
                      }`}
          >
            {label}
          </button>
        );
        return (
          <div className="flex items-center justify-between gap-3 border-b border-[#1f444f] pb-2">
            <div className="text-xs">
              <span className="font-bold" style={{ color: clk.color }}>
                {clk.icon} {formatClockReadout(clk)}
              </span>
              <span className="ml-2 text-[#7fa4ad]">{formatTobDate(clk)}</span>
              {restWhy && <div className="text-[11px] text-[#f87171] mt-0.5">{restWhy}</div>}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {restBtn('Wait 10t', 'Wait 10 turns.', () => applyUpdate((prev) => performRest(prev, { kind: 'turns', turns: 10 })))}
              {restBtn('Wait 1h [Z]', 'Wait one hour (50 turns).', () =>
                applyUpdate((prev) => performRest(prev, { kind: 'turns', turns: TURNS_PER_HOUR }))
              )}
              {restBtn(`Rest until Healed [${kc('`')}]`, 'Sleep until your wounds close. Halts if a hostile appears, you take damage, or thirst turns critical.', () =>
                applyUpdate((prev) => performRest(prev, { kind: 'healed' }))
              )}
              {restBtn('Rest until Dawn [Shift+Z]', 'Sleep until 05:00. Halts if a hostile appears, you take damage, or thirst turns critical.', () =>
                applyUpdate((prev) => performRest(prev, { kind: 'phase', phase: 'dawn' }))
              )}
            </div>
          </div>
        );
      })()}

      <div className="grid grid-cols-12 gap-4 overflow-y-auto pr-1">
        <div className="col-span-7 flex flex-col gap-2">
          <div className="text-xs uppercase tracking-wider text-[#fbbf24]">
            Campfire Recipes (Requires no hostiles in sight)
          </div>
          {COOKING_RECIPES.map((rec) => {
            const hasIng = rec.ingredient
              ? p.inventory.some((it) => it.ingredientKind === rec.ingredient)
              : true;
            const hasWater = rec.waterCost ? p.waterDrams >= rec.waterCost : true;
            const canCook = hasIng && hasWater && !campHostile && game.viewMode === 'local';
            const why = campHostile
              ? 'Hostiles in sight'
              : !hasIng
                ? `Need ${rec.ingredientLabel}`
                : !hasWater
                  ? `Need ${rec.waterCost} dr water`
                  : '';
            return (
              <div
                key={rec.id}
                className="p-2.5 border border-[#244e59] bg-[#0b1a20] flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-xs font-bold text-[#fde68a]">
                    {rec.name}{' '}
                    <span className="text-[10px] font-normal text-[#9ec2cb]">
                      ({rec.ingredientLabel})
                    </span>
                  </div>
                  <div className="text-[11px] text-[#9ec2cb] mt-0.5">{rec.summary}</div>
                  {why && <div className="text-[10px] text-[#b45309] mt-0.5">{why}</div>}
                </div>
                <button
                  type="button"
                  disabled={!canCook}
                  title={why || undefined}
                  onClick={() => {
                    setShowCampfire(false);
                    applyUpdate((prev) => performCookMeal(prev, rec.id));
                  }}
                  className={`px-2.5 py-1 border text-[10px] font-bold uppercase shrink-0 ${
                              canCook
                                ? 'bg-[#2b1a0c] hover:bg-[#402612] border-[#f59e0b] text-[#fde68a] cursor-pointer'
                                : 'bg-[#081317] border-[#1b363e] text-[#4d6e75] cursor-not-allowed'
                            }`}
                >
                  Cook
                </button>
              </div>
            );
          })}
      <div className="mt-2 pt-2 border-t border-[#2a4d57] space-y-2">
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#fde047]">
          COMBINATORIAL STEW (TRIGGER + EFFECT)
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          <select
            value={cookIngA}
            onChange={(e) => setCookIngA(e.target.value as CookingIngredientChoice)}
            className="px-2 py-1 text-xs bg-[#040d10] border border-[#244e59] text-[#d7eef2]"
          >
            {COOKING_INGREDIENT_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                Trigger: {opt.label} [{ingCount(opt.id)}]
              </option>
            ))}
          </select>
          <select
            value={cookIngB}
            onChange={(e) => setCookIngB(e.target.value as CookingIngredientChoice)}
            className="px-2 py-1 text-xs bg-[#040d10] border border-[#244e59] text-[#d7eef2]"
          >
            {COOKING_INGREDIENT_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                Effect: {opt.label} [{ingCount(opt.id)}]
              </option>
            ))}
          </select>
        </div>
        <div className="text-[11px] text-[#5eead4] bg-[#040d10] border border-[#1d3f49] px-2 py-1.5">
          {stewPreview.name}: {stewPreview.summary}
          {p.customMeal && (
            <div className="text-[10px] text-[#b45309] mt-0.5">
              Replaces your current stew ({p.customMeal.name}).
            </div>
          )}
        </div>
        {stewWhy && <div className="text-[10px] text-[#b45309]">{stewWhy}</div>}
        <button
          type="button"
          disabled={!!stewWhy}
          title={stewWhy || undefined}
          onClick={() => {
            applyUpdate((prev) => performCookCustomMeal(prev, cookIngA, cookIngB));
            setShowCampfire(false);
          }}
          className={`w-full py-1.5 text-xs font-bold uppercase tracking-wider border ${
                      stewWhy
                        ? 'bg-[#081317] border-[#1b363e] text-[#4d6e75] cursor-not-allowed'
                        : 'bg-[#2a1c08] hover:bg-[#3f2a0c] border-[#f59e0b]/70 text-[#fde68a] cursor-pointer'
                    }`}
        >
          Cook Combinatorial Meal (1 turn)
        </button>
      </div>
      {(() => {
        const exoticItems = p.inventory.filter((it) => it.exoticIngredient);
        // Dishes learned but with nothing in the pack to make them from: what they are and what they want.
        const waiting = EXOTIC_KINDS.filter((k) => knowsRecipe(game, k) && !exoticItems.some((it) => it.exoticIngredient === k));
        if (exoticItems.length === 0 && waiting.length === 0) return null;
        return (
          <div className="mt-2 pt-2 border-t border-[#2a4d57] space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e879f9]">
              Exotic Reductions
            </div>
            {exoticItems.map((it) => {
              const kind = it.exoticIngredient!;
              // An unknown dish is never named, nor what it does: only that there is one, and who might know.
              if (!knowsRecipe(game, kind)) {
                return (
                  <div key={it.id} data-exotic-unknown={kind} className="p-2 border border-[#3b2a4d] bg-[#0e0a14]">
                    <div className="text-xs font-bold text-[#c4b5fd] truncate">{it.name}</div>
                    <div className="text-[11px] text-[#cbd5e1] mt-0.5">{EXOTIC_INGREDIENTS[kind].hint}</div>
                  </div>
                );
              }
              const def = EXOTIC_COOK_DEFS[kind];
              const why = campHostile
                ? 'Hostiles in sight'
                : game.viewMode !== 'local'
                  ? 'Only in a zone'
                  : p.waterDrams < 1
                    ? 'Needs 1 dram of water'
                    : '';
              const canCook = !why;
              return (
                <div
                  key={it.id}
                  data-exotic-known={kind}
                  className="p-2 border border-[#581c87]/70 bg-[#140a1e] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#f0abfc] truncate">
                      {it.name} <span className="text-[10px] font-normal text-[#c4b5fd]">({def.name})</span>
                    </div>
                    <div className="text-[10px] text-[#cbd5e1] mt-0.5">{def.summary}</div>
                    {why && <div className="text-[10px] text-[#b45309] mt-0.5">{why}</div>}
                  </div>
                  <button
                    type="button"
                    disabled={!canCook}
                    onClick={() => {
                      applyUpdate((prev) => performCookExoticMeal(prev, it.id));
                      setShowCampfire(false);
                    }}
                    className={`px-2.5 py-1 border text-[10px] font-bold uppercase shrink-0 ${
                      canCook
                        ? 'bg-[#2b1240] hover:bg-[#3f1b5e] border-[#e879f9] text-[#fae8ff] cursor-pointer'
                        : 'bg-[#081317] border-[#1b363e] text-[#4d6e75] cursor-not-allowed'
                    }`}
                  >
                    Cook
                  </button>
                </div>
              );
            })}
            {waiting.map((k) => (
              <div key={k} data-exotic-waiting={k} className="p-2 border border-[#3b2a4d] bg-[#0e0a14]">
                <div className="text-xs font-bold text-[#c4b5fd]">{EXOTIC_COOK_DEFS[k].name}</div>
                <div className="text-[11px] text-[#cbd5e1] mt-0.5">{EXOTIC_COOK_DEFS[k].summary}</div>
                <div className="text-[11px] text-[#b45309] mt-0.5">Needs {EXOTIC_COOK_DEFS[k].wants}.</div>
              </div>
            ))}
          </div>
        );
      })()}
        </div>

        <div className="col-span-5 flex flex-col gap-2">
          <div className="text-xs uppercase tracking-wider text-[#5eead4]">
            Liquids (Pour on self / adjacent)
          </div>
          <div className="text-[11px] text-[#8cb0b8]">
            Press <strong>G</strong> on a puddle to bottle it into a safe vessel. Fill, splash or throw single vessels from the pack. Pouring costs a turn.
          </div>
          {flaskRows.map((fl) => {
            const canPour =
              game.viewMode === 'local' &&
              (fl.kind === 'water' ? fl.count >= fl.cost : fl.count > 0);
            return (
              <div
                key={fl.kind}
                className="p-2.5 border border-[#244e59] bg-[#0b1a20] flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-xs font-bold" style={{ color: fl.kind === 'oil' ? '#94a3b8' : LIQUID_COLORS[fl.kind] }}>
                    {fl.label}: {fl.count} dr
                  </div>
                  <div className="text-[10px] text-[#8cb0b8]">{fl.note}</div>
                </div>
                {fl.kind === 'brackish_water' && (() => {
                  const yieldDr = getBoiledYield(fl.count);
                  const canBoil = game.viewMode === 'local' && !campHostile && yieldDr > 0;
                  return (
                    <button
                      type="button"
                      disabled={!canBoil}
                      title={campHostile ? 'Hostiles in sight' : `Boil all of it down to ${yieldDr} dr of fresh water for the reserve (${Math.max(10, yieldDr * BOIL_TURNS_PER_DRAM)} turns).`}
                      onClick={() => applyUpdate(performBoilBrackish)}
                      className={`px-2.5 py-1 border text-[10px] font-bold uppercase shrink-0 ${
                                  canBoil
                                    ? 'bg-[#2a1c08] hover:bg-[#3f2a0c] border-[#f59e0b]/70 text-[#fde68a] cursor-pointer'
                                    : 'bg-[#081317] border-[#1b363e] text-[#4d6e75] cursor-not-allowed'
                                }`}
                    >
                      Boil +{yieldDr}
                    </button>
                  );
                })()}
                <button
                  type="button"
                  disabled={!canPour}
                  onClick={() => beginPourTargeting(fl.kind)}
                  className={`px-2.5 py-1 border text-[10px] font-bold uppercase shrink-0 ${
                              canPour
                                ? 'bg-[#0e2a33] hover:bg-[#164250] border-[#38bdf8] text-[#bae6fd] cursor-pointer'
                                : 'bg-[#081317] border-[#1b363e] text-[#4d6e75] cursor-not-allowed'
                            }`}
                >
                  Pour
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  </div>
  );
}
