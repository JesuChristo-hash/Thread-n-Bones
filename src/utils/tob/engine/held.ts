/**
 * Caverns of Tob engine: stuns and freezing on the pilgrim.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 *
 * Creatures count their own stun and freeze down in takeNpcTurn's time. The pilgrim never does: `stunTurns` and
 * `freezeTurns` on the player are only a message to advanceScheduler, which takes them with takeHold, runs that many
 * turns without them, and braces them. So no action is ever begun while held, and one hold cannot chain into another.
 */
import type { TobActor, TobGameState } from './model';
import { pushLog } from './core';
import { isPitonAnchored } from './hoard';

/** Turns after a hold in which nothing can stun or freeze the pilgrim. */
export const HOLD_GUARD_TURNS = 5;

/** True while the pilgrim is held, piton-anchored, or has just come round: a new stun or freeze will not take. Render-safe. */
export function isBraced(state: TobGameState, actor: TobActor): boolean {
  return (actor.isPlayer && state.turn <= (actor.bracedUntil ?? 0)) || isPitonAnchored(state, actor);
}

/** Turns of bracing left after this one. Render-safe. */
export function getBracedTurns(state: TobGameState): number {
  const p = state.player;
  const base = Math.max(0, (p.bracedUntil ?? 0) - state.turn);
  const piton = isPitonAnchored(state, p) && p.pitonAnchor ? Math.max(0, p.pitonAnchor.untilTurn - state.turn) : 0;
  return Math.max(base, piton);
}

/** Clears any hold and keeps new ones off for a spell: tonics that settle the nerves. */
export function bracePilgrim(state: TobGameState): void {
  const p = state.player;
  p.stunTurns = 0;
  p.freezeTurns = 0;
  p.bracedUntil = Math.max(p.bracedUntil ?? 0, state.turn + 1 + HOLD_GUARD_TURNS);
}

/** Takes the stun or freeze waiting on the pilgrim and says so. Returns the turns they lose (0 = free to act). */
export function takeHold(state: TobGameState): number {
  const p = state.player;
  const frozen = p.freezeTurns ?? 0;
  const stunned = p.stunTurns ?? 0;
  const turns = Math.max(frozen, stunned);
  p.freezeTurns = 0;
  p.stunTurns = 0;
  if (turns <= 0) return 0;
  if (isBraced(state, p)) {
    pushLog(state, 'You are braced for it now: it does not hold you.', 'info');
    return 0;
  }
  p.bracedUntil = state.turn + turns + HOLD_GUARD_TURNS;
  const lost = `${turns} turn${turns === 1 ? '' : 's'}`;
  pushLog(state, frozen >= stunned ? `You are frozen stiff, and lose ${lost}!` : `You are stunned, and lose ${lost}!`, 'damage');
  state.recentPopups.push({ x: p.x, y: p.y, text: `${frozen >= stunned ? 'FROZEN' : 'STUNNED'} ${turns}t`, color: frozen >= stunned ? '#67e8f9' : '#fde047' });
  state.pendingAudio.push('hurt');
  return turns;
}
