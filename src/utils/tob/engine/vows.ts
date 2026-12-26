/**
 * Caverns of Tob engine: the pilgrim's vow at work (rules and numbers in ../tobVows).
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { VOWS, type VowId, WARD_REST_TURNS, getVowRefusal, splitWard } from '../tobVows';
import type { TobActor, TobGameState } from './model';
import { attrMod, cloneForMutation, pushLog } from './core';
import { getActorWeapons, getWardMax } from './stats';
import { slipsBlow } from './golem';
import { handleEnemyDeath, isOutOfPhaseWith, resolveSingleWeaponSwing } from './combat';

/** Swears the one vow of the run. It cannot be unsworn. Costs no time. */
export function performSwearVow(prev: TobGameState, vow: VowId): TobGameState {
  if (prev.gameOver || !VOWS[vow]) return prev;
  const refusal = prev.domination ? 'This body is not yours to swear with' : getVowRefusal(vow, prev.player);
  const state = cloneForMutation(prev);
  if (refusal) {
    pushLog(state, `You cannot swear the ${VOWS[vow].name}: ${refusal}.`, 'info');
    return state;
  }
  state.player.vow = vow;
  if (vow === 'mind') state.player.ward = getWardMax(state.player);
  pushLog(state, `You swear the ${VOWS[vow].name}. There is no unswearing it.`, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'SWORN', color: '#fde047' });
  state.pendingAudio.push('mutation');
  return state;
}

/** Vow of the Still Mind: the ward takes what it can of a blow. Returns the damage left for the flesh. */
export function soakWard(state: TobGameState, victim: TobActor, dmg: number): number {
  if (dmg > 0 && slipsBlow(state, victim)) return 0;
  if (!victim.isPlayer || victim.vow !== 'mind' || dmg <= 0) return dmg;
  victim.wardStruckAt = state.turn;
  const split = splitWard(victim.ward ?? 0, dmg);
  if (split.dmg === dmg) return dmg;
  victim.ward = split.ward;
  state.recentPopups.push({ x: victim.x, y: victim.y, text: `WARD ${dmg - split.dmg}`, color: '#c084fc' });
  if (split.ward === 0) pushLog(state, 'Your ward breaks.', 'mutation');
  return split.dmg;
}

/** Once a turn: a ward left alone long enough knits itself back. */
export function tickWard(state: TobGameState): void {
  const p = state.player;
  const max = getWardMax(p);
  if (max === 0 || (p.ward ?? 0) >= max || state.turn - (p.wardStruckAt ?? -99) < WARD_REST_TURNS) return;
  p.ward = Math.min(max, (p.ward ?? 0) + Math.ceil(max / 8));
}

export function mendWardOnPower(state: TobGameState): void {
  const max = getWardMax(state.player);
  if (max > 0) state.player.ward = Math.min(max, (state.player.ward ?? 0) + Math.ceil(max / 3));
}

/** Vow of Flesh: a melee wound dealt feeds the one who dealt it. */
export function supOnWound(state: TobGameState, attacker: TobActor): void {
  if (!attacker.isPlayer || attacker.vow !== 'flesh' || attacker.hp >= attacker.maxHp) return;
  attacker.hp = Math.min(attacker.maxHp, attacker.hp + 1 + Math.max(0, Math.floor(attrMod(attacker.attrs.tou) / 2)));
}

/** Vow of the Maker's Hand: the harness bites whatever wounds its wearer in melee. */
export function shockAttacker(state: TobGameState, attacker: TobActor, defender: TobActor): void {
  if (!defender.isPlayer || attacker.isPlayer || defender.vow !== 'maker' || attacker.hp <= 0) return;
  const dmg = 2 + Math.max(0, attrMod(defender.attrs.int));
  attacker.hp -= dmg;
  attacker.hitFlash = 1;
  state.recentPopups.push({ x: attacker.x, y: attacker.y, text: `-${dmg} HARNESS`, color: '#38bdf8' });
  if (attacker.hp <= 0) handleEnemyDeath(state, attacker, defender);
}

/** Vow of Wind: once a turn, a melee blow that missed is answered with the main hand. */
export function answerMiss(state: TobGameState, attacker: TobActor, defender: TobActor): void {
  if (!defender.isPlayer || !defender.missedThisBlow) return;
  defender.missedThisBlow = undefined;
  if (defender.vow !== 'wind' || defender.answeredAt === state.turn || state.gameOver) return;
  if (attacker.hp <= 0 || defender.hp <= 0 || (defender.stunTurns ?? 0) > 0 || isOutOfPhaseWith(attacker, defender)) return;
  const weapon = getActorWeapons(defender)[0];
  if (!weapon) return;
  defender.answeredAt = state.turn;
  state.recentPopups.push({ x: defender.x, y: defender.y, text: 'ANSWERED', color: '#a7f3d0' });
  resolveSingleWeaponSwing(state, defender, attacker, weapon, false);
}
