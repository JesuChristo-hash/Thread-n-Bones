/**
 * Caverns of Tob engine: the first errand.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { FIRST_ERRANDS, compassWord } from '../tobErrand';
import { resolveSettlementId } from '../tobVillages';
import type { TobActor, TobGameState, TobQuest } from './model';
import { MAP_W, owIdxOf, pushLog } from './core';
import { createBrinefatLamp } from './merchants';
import { getReachableFloor } from './joinery';
import { checkQuestProgress } from './quests';

export function getOpenErrand(state: TobGameState): TobQuest | undefined {
  return (state.quests ?? []).find((q) => q.kind === 'errand' && !q.completed);
}

/** The open errand, while its item still waits in this very stratum: the first one under its town's centre. */
export function getErrandHere(state: TobGameState): TobQuest | undefined {
  const q = getOpenErrand(state);
  if (!q || q.progress >= 2 || state.depth !== 1 || q.homeX !== state.owX || q.homeY !== state.owY) return undefined;
  return (state.subX ?? 1) === 1 && (state.subY ?? 1) === 1 ? q : undefined;
}

/** Leaves the first errand's item a fair walk from the stair. */
export function placeErrandItem(state: TobGameState, spawn: { x: number; y: number }, occupied: Set<number>): void {
  const q = getErrandHere(state);
  if (!q?.settlementId) return;
  const spots = getReachableFloor(state, spawn, occupied);
  if (spots.length === 0) return;
  // Breadth-first order is walking distance, so this lands well away from the stair.
  const at = spots[Math.floor((spots.length - 1) * 0.8)];
  const def = FIRST_ERRANDS[q.settlementId];
  state.groundItems.push({
    id: `item-${state.nextId++}`,
    name: def.itemName,
    kind: 'relic',
    glyph: '*',
    color: '#5eead4',
    valueDrams: 0,
    weight: 1,
    questId: q.id,
    description: def.itemDescription,
    x: at % MAP_W,
    y: Math.floor(at / MAP_W),
  });
}

/** The starting town's elder wants a word. Nothing happens if the pilgrim wakes somewhere without one. */
export function offerFirstErrand(state: TobGameState): void {
  const giver =
    state.enemies.find((e) => e.id.startsWith('mayor-')) ??
    state.enemies.find((e) => e.isMerchant && e.npcService === 'purgation');
  const town = state.overworld[owIdxOf(state.owX, state.owY)];
  if (!giver || town?.biome !== 'settlement') return;
  const settlementId = resolveSettlementId(town);
  const def = FIRST_ERRANDS[settlementId];
  const way = compassWord(giver.x - state.player.x, giver.y - state.player.y);
  const steps = [
    `${giver.name} wants a word. Look ${way} of where you arrived in ${town.name}, and bump into them to talk.`,
    `Take the stair down (>) from ${town.name} and search the first stratum for the ${def.itemName}.`,
    `You have the ${def.itemName}. Carry it back to ${giver.name} in ${town.name}.`,
    `${giver.name} has the ${def.itemName} back.`,
  ];
  state.quests = [
    {
      id: 'errand-first',
      title: def.title,
      giver: giver.name,
      description: steps[0],
      kind: 'errand',
      steps,
      homeX: state.owX,
      homeY: state.owY,
      settlementId,
      targetCount: 3,
      progress: 0,
      rewardDrams: 30,
      rewardXp: 120,
      completed: false,
    },
    ...state.quests,
  ];
  pushLog(state, `${giver.name}, ${way} of you, is asking after a pair of willing hands. (J for your journal)`, 'loot');
}

/** Talking to an errand's giver moves it along. Their words land in npcQuote, where the talk window shows them. */
export function talkToErrandGiver(state: TobGameState, npc: TobActor): boolean {
  const q = getOpenErrand(state);
  if (!q?.settlementId || q.giver !== npc.name || q.homeX !== state.owX || q.homeY !== state.owY) return false;
  const def = FIRST_ERRANDS[q.settlementId];
  const setProgress = (progress: number) => {
    state.quests = state.quests.map((o) => (o.id === q.id ? { ...o, progress, description: o.steps?.[progress] ?? o.description } : o));
  };
  if (state.player.inventory.some((it) => it.questId === q.id)) {
    state.player.inventory = state.player.inventory.filter((it) => it.questId !== q.id);
    state.player.inventory.push(createBrinefatLamp(state));
    setProgress(3);
    npc.npcQuote = def.thanks;
    pushLog(state, `${npc.name} takes the ${def.itemName} and presses a Brinefat Lamp into your hands.`, 'loot');
    checkQuestProgress(state);
    return true;
  }
  if (q.progress === 0) pushLog(state, `Errand accepted: ${def.title}. One stratum down the stair.`, 'loot');
  npc.npcQuote = q.progress === 0 ? def.ask : def.nag;
  setProgress(1);
  return true;
}
