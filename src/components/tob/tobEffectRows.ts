/**
 * Caverns of Tob: everything working on the pilgrim right now, in words. The chips on the top bar and the Afflictions
 * tab are drawn from this one list, so they cannot disagree. Render-safe: reads the state, never the RNG or `nextId`.
 *
 * Every line must say what the rules really do. When a rule changes, change its row here.
 */
import {
  CONDITION_DEFS, CONDITION_ONSET_TURNS, CYBERNETIC_DEFS, DEFECT_DEFS, MUTATION_DEFS, type AttrKey, type ConditionId, type TobGameState,
  getActorCarryCap, getActorCarryWeight, getDominationStatus, getInstalledCybernetics, getPlayerHeatThirstMultiplier,
  getStatDrain, getTotalStatDrain, getWardMax, hasCondition, isOverburdened, isPlayerChilled, isPlayerOathbreaker,
  EXOTIC_COOK_DEFS, FUNGUS_AV, FUNGUS_DV, FUNGUS_HIVE_REP, GLAZE_BEGUILE_BONUS, PITON_AV_BONUS, getBracedTurns, getPitonTurnsLeft, isPitonAnchored, knowsRecipe,
} from '../../utils/tobEngine';
import { VOW_ORDER, getVowRefusal } from '../../utils/tob/tobVows';

/** What ails the pilgrim, what is at work on them for now, and what is simply theirs. */
export type EffectGroup = 'ailment' | 'passing' | 'trait';

export interface EffectRow {
  key: string;
  group: EffectGroup;
  name: string;
  /** Text of the chip on the top bar; a row without one is shown elsewhere on screen or only in the tab. */
  label?: string;
  tone: string;
  effect: string;
  /** How long it lasts, or the stage it is at. */
  lasts?: string;
  cure?: string;
}

const turns = (n: number): string => `${n} turn${n === 1 ? '' : 's'}`;
const ATTRS: AttrKey[] = ['str', 'agi', 'tou', 'int', 'wil', 'ego'];
const DRAUGHT = 'A Corpus Draught';
const PHYSICKER = 'a water-priest’s purge in town (6 drams, free for a water-sib)';

/** A rare dish is only named as a cure to someone who knows how to cook it. */
const dishCure = (state: TobGameState, kind: 'spore_cap' | 'beast_organ'): string =>
  knowsRecipe(state, kind) ? `, ${EXOTIC_COOK_DEFS[kind].name} at a campfire` : '';

function conditionRow(state: TobGameState, id: ConditionId): EffectRow | null {
  const p = state.player;
  const record = p.conditions?.find((c) => c.id === id);
  // Caught in the wild, Glotrot sets only the old flag: no onset, and nothing to grow later.
  const flagged = (id === 'glotrot' && p.glotrot) || (id === 'glowcrust' && p.glowcrust);
  if (!record && !flagged && !hasCondition(p, id)) return null;
  const onset = record?.stage === 'onset';
  const left = record ? Math.max(1, CONDITION_ONSET_TURNS - (state.turn - record.startedTurn)) : 0;
  const base = { key: id, group: 'ailment' as const, name: CONDITION_DEFS[id].name, label: CONDITION_DEFS[id].name.toUpperCase() };
  const broth = dishCure(state, 'spore_cap');
  const lasts = (once: string): string => (onset ? `Onset: ${once} in ${turns(left)}` : 'Active until cured');
  switch (id) {
    case 'glotrot':
      return { ...base, tone: '#f472b6', effect: 'Your tongue is rotting. You cannot speak, so no one will trade, talk or give you work.', lasts: 'Until cured', cure: `${DRAUGHT}${broth}, or ${PHYSICKER}: they need only look.` };
    case 'glowcrust': {
      const limb = p.bodyParts.find((bp) => bp.equipped?.isFungus);
      const rootedNote = `Luminous Glowcrust (+${FUNGUS_AV} AV, ${FUNGUS_DV} DV, sheds light, +${FUNGUS_HIVE_REP} Spore Hive standing)`;
      return {
        ...base, tone: '#c084fc',
        effect: onset
          ? `Nothing yet. Once it takes hold: +1 AV, -1 DV, and ${rootedNote} roots on a limb, where nothing else can be worn.`
          : `Fungus hardens your skin: +1 AV, -1 DV.${limb ? ` It has rooted on your ${limb.label} too (+${FUNGUS_AV} AV, ${FUNGUS_DV} DV, sheds light, +${FUNGUS_HIVE_REP} Spore Hive standing), where nothing else can be worn.` : ''}`,
        lasts: lasts('it roots on a limb'), cure: `${DRAUGHT}${broth}, or ${PHYSICKER}.`,
      };
    }
    case 'salt_palsy':
      return { ...base, tone: '#fbbf24', effect: onset ? 'Nothing yet. Once it takes hold: -2 AGI.' : '-2 AGI.', lasts: lasts('it takes hold'), cure: `Hearth-Warmed Broth at a campfire${broth}, a Corpus Draught, or ${PHYSICKER}.` };
    case 'ash_lung':
      return { ...base, tone: '#fb923c', effect: onset ? 'Nothing yet. Once it takes hold: -2 TOU, and you thirst 25% faster.' : '-2 TOU, and you thirst 25% faster.', lasts: lasts('it takes hold'), cure: `A campfire meal with Glow-Cap Fungus or Witchwood Bark${broth}, a Corpus Draught, or ${PHYSICKER}.` };
  }
}

/** Every effect on the pilgrim, worst first. `skillsKey` is the key that opens the Skills tab. */
export function getEffectRows(state: TobGameState, skillsKey: string): EffectRow[] {
  const p = state.player;
  const rows: EffectRow[] = [];
  const add = (when: unknown, row: () => EffectRow): void => {
    if (when) rows.push(row());
  };
  const gear = (test: (it: { respirator?: boolean; thermalResist?: boolean }) => boolean): boolean =>
    p.bodyParts.some((bp) => !bp.severed && bp.equipped && test(bp.equipped));
  const respirator = gear((it) => Boolean(it.respirator));
  const insulated = gear((it) => Boolean(it.thermalResist));
  const domination = getDominationStatus(state);

  add(p.vow === 'mind', () => ({ key: 'ward', group: 'passing', name: 'Ward of the Still Mind', label: `WARD ${p.ward ?? 0}/${getWardMax(p)}`, tone: '#e9d5ff', effect: 'Takes wounds before you do. Mends when left alone, and when you use a power.' }));
  add(!state.domination && !p.vow && VOW_ORDER.some((v) => getVowRefusal(v, p) === null), () => ({ key: 'vow', group: 'passing', name: 'A vow to swear', label: `VOW: ${skillsKey.toUpperCase()}`, tone: '#fde047', effect: 'You can swear a vow: one, for the whole run (Skills tab).' }));
  add(isPlayerOathbreaker(state), () => ({ key: 'oath', group: 'ailment', name: 'Oathbreaker', label: 'OATHBREAKER', tone: '#ef4444', effect: 'You slew a water-sib. No one will share the Water Ritual with you, every trade is worse, and the roads are more dangerous.', lasts: 'For the whole run', cure: 'None.' }));
  add(isOverburdened(p), () => ({ key: 'over', group: 'ailment', name: 'Overburdened', label: 'OVERBURDENED', tone: '#ef4444', effect: `Carrying ${getActorCarryWeight(p)} of ${getActorCarryCap(p)} lbs: every step takes twice as long, overworld legs too. No Sprint, Charge or Juke. Attacks are not slowed.`, lasts: 'Until you are under the limit', cure: 'Drop, sell, store or scrap something.' }));
  add(domination, () => ({
    key: 'dominating', group: 'passing', tone: '#e879f9',
    name: domination!.golem ? 'In the Golem' : 'Domination', label: domination!.golem ? 'IN THE GOLEM' : `PILOTING ${domination!.turnsLeft}t`,
    effect: domination!.golem ? 'At the controls. Press R to climb out.' : `You are inside ${domination!.hostName}. Press R to return.`,
    lasts: domination!.golem ? undefined : turns(domination!.turnsLeft),
  }));
  add(state.isLost, () => ({ key: 'lost', group: 'ailment', name: 'Lost', label: `LOST ${state.lostTurns}t`, tone: '#f59e0b', effect: 'You cannot return to the world map.', lasts: turns(state.lostTurns), cure: 'Time. Any turn spent here counts.' }));
  add((p.burnTurns ?? 0) > 0, () => ({ key: 'burn', group: 'ailment', name: 'Burning', label: `BURN ${p.burnTurns}t`, tone: '#fb923c', effect: insulated ? '-1 HP a turn (your insulated gear takes the rest).' : '-3 HP a turn. Insulated gear cuts it to 1.', lasts: `${turns(p.burnTurns)}, and again while your body is at 100° or more`, cure: 'Step into water, or cool down.' }));
  // A stun or freeze is spent before the pilgrim can look at it (engine/held.ts), so what shows is the bracing after.
  add(isPitonAnchored(state, p), () => ({ key: 'anchored', group: 'passing', name: 'Anchored', label: `ANCHORED ${getPitonTurnsLeft(state)}t`, tone: '#cbd5e1', effect: `Pinned by a Silt-Anchor Piton: +${PITON_AV_BONUS} AV, braced against stun and freeze, teleport-immune. Stepping off breaks it.`, lasts: turns(getPitonTurnsLeft(state)) }));
  add(getBracedTurns(state) > 0, () => ({ key: 'braced', group: 'passing', name: 'Braced', label: `BRACED ${getBracedTurns(state)}t`, tone: '#fde047', effect: 'Nothing can stun you or freeze you stiff. A stun or a freeze takes your turns; this follows, so that one cannot run into the next.', lasts: turns(getBracedTurns(state)) }));
  add((p.poisonTurns ?? 0) > 0, () => ({ key: 'poison', group: 'ailment', name: 'Poison', label: `POISON ${p.poisonTurns}t`, tone: '#a3e635', effect: `${respirator ? '-1 HP a turn (your respirator takes the rest)' : '-2 HP a turn. A respirator cuts it to 1'}. Each turn a Toughness save can shorten it.`, lasts: turns(p.poisonTurns), cure: `${DRAUGHT}, an Alkali Purger Ampoule, Witchwood Decoction at a campfire${dishCure(state, 'beast_organ')}, or ${PHYSICKER}.` }));
  add(p.bleedTurns > 0, () => ({ key: 'bleed', group: 'ailment', name: 'Bleeding', label: `BLEED ${p.bleedTurns}t`, tone: '#ef4444', effect: p.defects?.includes('thin_blood') ? '-2 HP a turn: Thin Blood doubles it, and it will not clot early.' : '-1 HP a turn. Each turn a Toughness save can shorten it.', lasts: turns(p.bleedTurns), cure: `Ubernostrum, an Alkali Purger Ampoule, Witchwood Decoction at a campfire${dishCure(state, 'beast_organ')}, or ${PHYSICKER}.` }));
  for (const id of ['glotrot', 'glowcrust', 'salt_palsy', 'ash_lung'] as const) {
    const row = conditionRow(state, id);
    if (row) rows.push(row);
  }
  add(getTotalStatDrain(p) > 0, () => ({ key: 'drain', group: 'ailment', name: 'Marrow Drain', label: `DRAIN -${getTotalStatDrain(p)}`, tone: '#f43f5e', effect: `${ATTRS.filter((k) => getStatDrain(p, k) > 0).map((k) => `-${getStatDrain(p, k)} ${k.toUpperCase()}`).join(', ')}.`, lasts: 'Until cured', cure: 'An apothecary or water-priest in town, for 60 drams. Rarer dishes are said to mend it too.' }));
  const severed = p.bodyParts.filter((bp) => bp.severed);
  add(severed.length > 0, () => {
    const regrowing = p.mutations.includes('regeneration') ? Math.min(...severed.map((bp) => Math.max(1, bp.regrowTurns))) : 0;
    return { key: 'limb', group: 'ailment', name: 'Severed limb', label: `LIMB -${severed.length}`, tone: '#f87171', effect: `Lost: ${severed.map((bp) => bp.label).join(', ')}. Nothing can be worn or held there.`, lasts: regrowing > 0 ? `Regeneration knits the next one back in ${turns(regrowing)}` : 'Until restored', cure: 'Ubernostrum (one limb a dose), the Bonesetter skill, or the Regeneration mutation.' };
  });
  // Thirst, hunger, heat and cold have their place on the ribbon above, so they carry no chip.
  add(p.thirst >= 65, () => ({ key: 'thirst', group: 'ailment', name: 'Parched', tone: '#f87171', effect: p.thirst >= 90 ? 'Dehydration: -1 HP a turn, and wounds mend more slowly.' : `${p.thirst >= 75 ? 'Wounds mend more slowly. ' : ''}Left dry, it will cost 1 HP a turn.`, lasts: 'Until you drink', cure: 'Fresh water. You sip by yourself while you carry any.' }));
  add(p.hungerState === 'famished', () => ({ key: 'hunger', group: 'ailment', name: 'Famished', tone: '#f87171', effect: '-1 STR, -1 AGI.', lasts: 'Until you eat', cure: 'Rations, or a campfire meal.' }));
  add(p.hungerState === 'hungry', () => ({ key: 'hunger', group: 'ailment', name: 'Hungry', tone: '#fbbf24', effect: 'Nothing yet. Famished comes next: -1 STR, -1 AGI.', lasts: 'Until you eat', cure: 'Rations, or a campfire meal.' }));
  const heat = getPlayerHeatThirstMultiplier(state);
  add(heat > 1.01, () => ({ key: 'heat', group: 'ailment', name: 'Hot air', tone: '#fb923c', effect: `You thirst x${heat.toFixed(2)}.`, lasts: 'Until the day cools', cure: 'Insulated gear, shade underground, or evening.' }));
  add(isPlayerChilled(state), () => ({ key: 'cold', group: 'ailment', name: 'Chilled', tone: '#67e8f9', effect: 'You do not heal by yourself.', lasts: 'Until it warms', cure: 'Insulated gear, going underground, or daylight.' }));

  add(p.sprintTurns > 0, () => ({ key: 'sprint', group: 'passing', name: 'Sprinting', label: `SPRINT ${p.sprintTurns}t`, tone: '#5eead4', effect: '+100 Move Speed.', lasts: turns(p.sprintTurns) }));
  add(p.salveTurns > 0, () => ({ key: 'salve', group: 'passing', name: 'Salve', label: `SALVE ${p.salveTurns}t`, tone: '#4ade80', effect: `+${p.vow === 'flesh' ? 2 : 3} HP a turn.`, lasts: turns(p.salveTurns) }));
  add(p.shadeTurns > 0, () => ({ key: 'shade', group: 'passing', name: 'Shade Oil', label: `PHASE ${p.shadeTurns}t`, tone: '#a78bfa', effect: '+10 DV. Wounds do not bleed and pools of acid do not burn you.', lasts: turns(p.shadeTurns) }));
  add((p.phaseTurns ?? 0) > 0, () => ({ key: 'phased', group: 'passing', name: 'Phased', label: `PHASED ${p.phaseTurns}t`, tone: '#c084fc', effect: 'Blows pass through you, and you walk through walls. Be in open ground when it ends.', lasts: turns(p.phaseTurns!) }));
  add((p.forceBubbleTurns ?? 0) > 0, () => ({ key: 'bubble', group: 'passing', name: 'Force Bubble', label: `BUBBLE ${p.forceBubbleTurns}t`, tone: '#22d3ee', effect: 'Turns blows and shots aside, but for the few that pierce force. +2 MA.', lasts: turns(p.forceBubbleTurns!) }));
  add((p.mentalMirrorTurns ?? 0) > 0, () => ({ key: 'mirror', group: 'passing', name: 'Mental Mirror', label: `MIRROR ${p.mentalMirrorTurns}t`, tone: '#e879f9', effect: 'More MA, and hostile psychic attacks go back to whoever sent them.', lasts: turns(p.mentalMirrorTurns!) }));
  add((state.clairvoyance?.turnsLeft ?? 0) > 0, () => ({ key: 'scry', group: 'passing', name: 'Clairvoyance', label: `SCRY ${state.clairvoyance!.turnsLeft}t`, tone: '#c084fc', effect: 'You see a distant place through solid rock.', lasts: turns(state.clairvoyance!.turnsLeft) }));
  add((p.tempEgoTurns ?? 0) > 0, () => ({ key: 'ego', group: 'passing', name: 'Heady Meal', label: `EGO +${p.tempEgoBonus ?? 0} ${p.tempEgoTurns}t`, tone: '#f472b6', effect: `+${p.tempEgoBonus ?? 0} EGO.${(p.tempBeguileTurns ?? 0) > 0 && p.mutations.includes('beguiling') ? ` +${GLAZE_BEGUILE_BONUS} to every Beguile.` : ''}`, lasts: turns(p.tempEgoTurns!) }));
  add(p.mealBuff, () => ({ key: 'meal', group: 'passing', name: p.mealBuff!.name, label: `${p.mealBuff!.name} ${p.mealBuff!.turns}t`, tone: '#fbbf24', effect: p.mealBuff!.summary, lasts: turns(p.mealBuff!.turns) }));
  add(p.customMeal && p.customMeal.turnsLeft > 0, () => ({ key: 'cmeal', group: 'passing', name: p.customMeal!.name, label: `${p.customMeal!.name} ${p.customMeal!.turnsLeft}t`, tone: '#fbbf24', effect: p.customMeal!.summary, lasts: turns(p.customMeal!.turnsLeft) }));

  const trait = (key: string, name: string, effect: string, chip: boolean): EffectRow => ({ key, group: 'trait', name, label: chip ? name : undefined, tone: '#5e8089', effect });
  if (p.genotype === 'truekin') {
    for (const id of getInstalledCybernetics(p)) rows.push(trait(`pas-${id}`, CYBERNETIC_DEFS[id].name, CYBERNETIC_DEFS[id].summary, true));
  } else {
    for (const m of p.mutations) if (!MUTATION_DEFS[m].active) rows.push(trait(`pas-${m}`, MUTATION_DEFS[m].name, MUTATION_DEFS[m].summary, true));
  }
  for (const d of p.defects ?? []) rows.push(trait(`def-${d}`, DEFECT_DEFS[d].name, DEFECT_DEFS[d].summary, false));
  return rows;
}

/** The hover text of a chip: everything its row in the tab says, on one line. */
export function describeEffect(row: EffectRow): string {
  return [row.effect, row.lasts && !row.lasts.startsWith('Until') ? `${row.lasts}.` : '', row.cure ? `Cure: ${row.cure}` : ''].filter(Boolean).join(' ');
}
