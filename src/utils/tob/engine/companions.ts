/**
 * Caverns of Tob engine: companion orders and gear.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { actorHasHands } from '../tobAnatomy';
import {
  AMMO_HANDFUL,
  COMPANION_REACH,
  type RefitResult,
  getDraughtHeal,
  refitCompanion,
} from '../tobCompanions';
import type { AmmoKind, BodyPart, TobActor, TobGameState, TobItem } from './model';
import { cloneForMutation, idxOf, pushLog } from './core';
import { AMMO_LABELS } from './defs';
import { getActorCarryCap, getActorCarryWeight, getItemWeight, getShotsLeft } from './stats';
import { getOpenContracts } from './contracts';
import { advanceScheduler } from './scheduler';

/** Orders every companion here to hold or, if all of them already are, to follow again. Takes no time. */
export type CompanionOrder = 'follow' | 'hold' | 'stand_down';

/** The band's standing order, read from its first member. Pure. */
export function getCompanionOrder(state: TobGameState, npc: TobActor): CompanionOrder {
  if (npc.holdZone === state.zoneName) return 'hold';
  return npc.standDown ? 'stand_down' : 'follow';
}

export const COMPANION_ORDER_LABELS: Record<CompanionOrder, string> = {
  follow: 'follow',
  hold: 'hold',
  stand_down: 'yield',
};

/** Names of quarry the pilgrim's open runaway hunts want brought round alive. Pure. */
export function getSparedQuarryNames(state: TobGameState): Set<string> {
  const names = new Set<string>();
  for (const q of getOpenContracts(state)) {
    if (q.kind === 'hunt' && q.sparedBonus && q.quarry && q.progress < q.targetCount) names.add(q.quarry);
  }
  return names;
}

/** Cycles the band's order: follow (fight what is near), hold this ground, yield (only the marked foe). */
export function performToggleCompanionHold(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const state = cloneForMutation(prev);
  const band = state.enemies.filter((e) => e.isFollower && e.hp > 0);
  if (band.length === 0) {
    pushLog(state, 'You have no companions here to order.', 'info');
    return state;
  }
  const now = getCompanionOrder(state, band[0]);
  const next: CompanionOrder = now === 'follow' ? 'hold' : now === 'hold' ? 'stand_down' : 'follow';
  for (const e of band) {
    e.holdZone = next === 'hold' ? state.zoneName : undefined;
    e.standDown = next === 'stand_down' ? true : undefined;
  }
  const who = band.length === 1 ? band[0].name : 'Your companions';
  const s = band.length === 1 ? 's' : '';
  const words: Record<CompanionOrder, string> = {
    follow: `${who} fall${s} in behind you, ready to fight what comes near.`,
    hold: `${who} hold${s} this ground, striking only what comes close.`,
    stand_down: `${who} yield${s}: they follow, and strike only what you mark.`,
  };
  pushLog(state, words[next], 'system');
  return state;
}

// ============================================================================
// Phase 18: Companion gear
// ============================================================================
/** Everyone fighting at the pilgrim's side here. Holograms are light, not company. */
export function getCompanions(state: TobGameState): TobActor[] {
  return state.enemies.filter((e) => e.isFollower && e.hp > 0 && !e.isDormantBody && e.aiRole !== 'decoy');
}

export function getCompanionWorn(npc: TobActor): TobItem[] {
  return npc.bodyParts.flatMap((bp) => (bp.equipped ? [bp.equipped] : []));
}

/** Why nothing can change hands with this companion right now, or null when it can. */
export function getCompanionBar(state: TobGameState, npc: TobActor): string | null {
  if (npc.isTemporalClone) return npc.aiRole === 'turret' ? 'A turret: nothing in it comes loose.' : 'An echo of you. Its gear is only an image.';
  const d = Math.max(Math.abs(npc.x - state.player.x), Math.abs(npc.y - state.player.y));
  if (d > COMPANION_REACH || state.visible[idxOf(npc.x, npc.y)] !== 1) return 'Too far away. Stand closer.';
  return null;
}

/** A body without hands was born with what it wears: that cannot be taken. */
export function canTakeFrom(npc: TobActor, item: TobItem): boolean {
  return (actorHasHands(npc) && !npc.golem) || npc.inventory.some((it) => it.id === item.id);
}

function refit(npc: TobActor): RefitResult<TobItem> {
  if (npc.golem) return { donned: [], doffed: [] };
  return refitCompanion<TobItem, BodyPart>(npc, (missile) => getShotsLeft(npc, missile) > 0);
}

export type GiftVerdict = 'wear' | 'drink' | 'carry' | 'heavy' | 'keep';

/** What a companion would do with an item. 'heavy' and 'keep' (errand goods) cannot be given. */
export function previewGift(npc: TobActor, item: TobItem): GiftVerdict {
  if (item.questId) return 'keep';
  if (getActorCarryWeight(npc) + getItemWeight(item) > getActorCarryCap(npc)) return 'heavy';
  if (getDraughtHeal(item) > 0) return 'drink';
  const trial = { ...npc, bodyParts: npc.bodyParts.map((bp) => ({ ...bp })), inventory: [...npc.inventory, item] };
  return refit(trial).donned.some((it) => it.id === item.id) ? 'wear' : 'carry';
}

/** Shared opening of every exchange: the copied state, and the companion unless something stands in the way. */
function openExchange(prev: TobGameState, npcId: string): { state: TobGameState; npc: TobActor | null } {
  const state = cloneForMutation(prev);
  const npc = getCompanions(state).find((e) => e.id === npcId);
  const bar = npc && getCompanionBar(state, npc);
  if (npc && bar) pushLog(state, `${npc.name}: ${bar}`, 'info');
  return { state, npc: npc && !bar ? npc : null };
}

/** Lets the companion dress itself again, says what changed, and spends the pilgrim's turn. */
function closeExchange(state: TobGameState, npc: TobActor, line: string): TobGameState {
  const { donned, doffed } = refit(npc);
  const names = (items: TobItem[]) => items.map((it) => it.name).join(', ');
  const change =
    donned.length > 0
      ? ` They put on ${names(donned)}${doffed.length > 0 ? ` in place of ${names(doffed)}` : ''}.`
      : doffed.length > 0
        ? ` They put away ${names(doffed)}.`
        : '';
  pushLog(state, `${line}${change}`, 'loot');
  state.pendingAudio.push('pickup');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** Hands one item to a companion within reach. They wear it if it beats what they have. Takes a turn. */
export function performGiveToCompanion(prev: TobGameState, npcId: string, itemId: string): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const item = prev.player.inventory.find((it) => it.id === itemId);
  if (!item) return prev;
  const { state, npc } = openExchange(prev, npcId);
  if (!npc) return state;
  const name = item.unidentified ? item.unidentifiedName || 'Strange Artifact' : item.name;
  const verdict = previewGift(npc, item);
  if (verdict === 'keep' || verdict === 'heavy') {
    pushLog(state, verdict === 'keep' ? `${name} is promised to someone. Keep it yourself.` : `${npc.name} cannot carry ${name} as well.`, 'info');
    return state;
  }
  state.player.inventory = state.player.inventory.filter((it) => it.id !== itemId);
  // A poured twin can hold an item with the same id as yours.
  const clash = [...npc.inventory, ...getCompanionWorn(npc)].some((it) => it.id === itemId);
  npc.inventory = [...npc.inventory, { ...item, id: clash ? `item-${state.nextId++}` : itemId, x: undefined, y: undefined }];
  return closeExchange(state, npc, `You hand ${name} to ${npc.name}.`);
}

/** Takes back anything a companion wears or carries. Takes a turn. */
export function performTakeFromCompanion(prev: TobGameState, npcId: string, itemId: string): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const { state, npc } = openExchange(prev, npcId);
  if (!npc) return state;
  const part = npc.bodyParts.find((bp) => bp.equipped?.id === itemId);
  const item = part?.equipped ?? npc.inventory.find((it) => it.id === itemId);
  if (!item) return prev;
  if (!canTakeFrom(npc, item)) {
    pushLog(state, `The ${item.name} is part of ${npc.name}. It does not come off.`, 'info');
    return state;
  }
  if (part) part.equipped = null;
  else npc.inventory = npc.inventory.filter((it) => it.id !== itemId);
  const clash = state.player.inventory.some((it) => it.id === itemId);
  state.player.inventory.push({ ...item, id: clash ? `item-${state.nextId++}` : itemId });
  return closeExchange(state, npc, `You take ${item.name} from ${npc.name}.`);
}

/** Passes a handful of shots over (`dir` 1) or takes one back (-1). Takes a turn. */
export function performPassAmmo(prev: TobGameState, npcId: string, kind: AmmoKind, dir: 1 | -1): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const { state, npc } = openExchange(prev, npcId);
  if (!npc) return state;
  const p = state.player;
  const mine = { arrow: 0, slug: 0, cell: 0, ...p.ammoPool };
  const theirs = { arrow: 0, slug: 0, cell: 0, ...npc.ammoPool };
  const n = Math.min(AMMO_HANDFUL, dir === 1 ? mine[kind] : theirs[kind]);
  if (n <= 0) return prev;
  mine[kind] -= dir * n;
  theirs[kind] += dir * n;
  p.ammoPool = mine;
  p.ammo = mine.arrow + mine.slug + mine.cell;
  npc.ammoPool = theirs;
  const shots = `${n} ${AMMO_LABELS[kind].toLowerCase()}`;
  return closeExchange(state, npc, dir === 1 ? `You pass ${npc.name} ${shots}.` : `${npc.name} hands back ${shots}.`);
}
