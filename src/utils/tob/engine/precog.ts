/**
 * Caverns of Tob engine: Precognition timeline anchor and Metamorphosis form exit.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { PRECOG_COOLDOWN, PRECOG_DURATION, getPrecogRefusal } from '../tobPrecog';
import type { TobGameState } from './model';
import { bindStateMap, cloneForMutation, pushLog } from './core';
import { applyWillpowerCooldown, computeFov, getStateFovRadius } from './stats';

export function isInPrecognition(state: TobGameState): boolean {
  return Boolean(state.precog);
}

/** The anchor keeps every charted map (the zone cache's included), which plain JSON turns into bare objects. */
const freezeAnchor = (state: TobGameState): string =>
  JSON.stringify(state, (_k, v) => (v instanceof Uint8Array ? { u8: Array.from(v) } : v));
const thawAnchor = (json: string): TobGameState =>
  JSON.parse(json, (_k, v) => (v && typeof v === 'object' && Array.isArray(v.u8) ? Uint8Array.from(v.u8) : v));

function billPrecogCooldown(state: TobGameState): void {
  const cd = applyWillpowerCooldown(state.player, PRECOG_COOLDOWN);
  const existing = state.player.abilities.find((a) => a.id === 'precognition');
  if (existing) {
    existing.cooldownLeft = Math.max(existing.cooldownLeft, cd);
  } else {
    state.player.abilities = [
      ...state.player.abilities,
      { id: 'precognition', cooldownLeft: cd, charges: 0, maxCharges: 0, rechargeCounter: 0 },
    ];
  }
}

/** Begins a precognitive vision, snapshotting clean state + exact rngState. */
export function performStartPrecognition(prev: TobGameState): TobGameState {
  const refusal = getPrecogRefusal(prev);
  if (refusal) {
    const s = cloneForMutation(prev);
    pushLog(s, refusal, 'info');
    return s;
  }
  const anchorJson = freezeAnchor({ ...prev, precog: undefined });
  const state = cloneForMutation(prev);
  state.precog = {
    turnsLeft: PRECOG_DURATION,
    anchorTurn: prev.turn,
    anchorRngState: prev.rngState,
    anchorJson,
  };
  pushLog(state, `Your mind splits along a ${PRECOG_DURATION}-turn precognitive thread.`, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'PRECOGNITION', color: '#c084fc' });
  state.pendingAudio.push('mutation');
  return state;
}

/** In-place revert used when the pilgrim dies inside a vision. */
export function restorePrecogAnchor(state: TobGameState, reason: string): boolean {
  if (!state.precog) return false;
  const parsed = thawAnchor(state.precog.anchorJson);
  const anchorRng = state.precog.anchorRngState;
  for (const k of Object.keys(state) as Array<keyof TobGameState>) {
    delete (state as any)[k];
  }
  Object.assign(state, parsed);
  state.precog = undefined;
  state.rngState = anchorRng;
  state.gameOver = false;
  state.deathCause = null;
  state.deathProvenance = null;
  billPrecogCooldown(state);
  bindStateMap(state);
  computeFov(state.tiles, state.player.x, state.player.y, getStateFovRadius(state), state.visible, state.explored);
  pushLog(state, reason, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'TIMELINE REVERTED', color: '#c084fc' });
  state.pendingAudio.push('mutation');
  return true;
}

/** Manually ends the vision by returning to the exact anchor state and rngState. */
export function performRevertPrecognition(
  prev: TobGameState,
  reason = 'You fold the vision shut and step back to your anchor in time.'
): TobGameState {
  if (!prev.precog) return prev;
  const state = cloneForMutation(prev);
  restorePrecogAnchor(state, reason);
  return state;
}

/** Commits the current timeline as real and bills Precognition's cooldown. */
export function performCommitPrecognition(prev: TobGameState): TobGameState {
  if (!prev.precog || prev.gameOver) return prev;
  const state = cloneForMutation(prev);
  state.precog = undefined;
  billPrecogCooldown(state);
  pushLog(state, 'The precognitive thread solidifies into reality.', 'mutation');
  state.pendingAudio.push('mutation');
  return state;
}

/** Ticks active Precognition each turn, committing automatically when it expires. */
export function tickPrecognition(state: TobGameState): void {
  if (!state.precog || state.gameOver) return;
  const next = state.precog.turnsLeft - 1;
  if (next <= 0) {
    state.precog = undefined;
    billPrecogCooldown(state);
    pushLog(state, 'Your precognition settles into the waking timeline.', 'mutation');
    return;
  }
  state.precog = { ...state.precog, turnsLeft: next };
}

/** Restores the pilgrim's original physical frame after Metamorphosis. */
export function performEndMetamorphosis(prev: TobGameState): TobGameState {
  if (!prev.player.metamorphosis || prev.gameOver) return prev;
  const form = prev.player.metamorphosis;
  const state = cloneForMutation(prev);
  const p = state.player;
  p.name = form.originalName;
  p.glyph = form.originalGlyph;
  p.color = form.originalColor;
  p.spriteSlug = form.originalSpriteSlug;
  p.attrs = {
    ...p.attrs,
    str: form.originalStr,
    agi: form.originalAgi,
    tou: form.originalTou,
  };
  p.baseAV = form.originalBaseAV;
  p.baseDV = form.originalBaseDV;
  p.quickness = form.originalQuickness;
  p.naturalWeapon = form.originalNaturalWeapon;
  // What the borrowed limbs were wearing comes back to the pack.
  p.inventory = [...p.inventory, ...p.bodyParts.flatMap((bp) => (bp.equipped ? [bp.equipped] : []))];
  p.bodyParts = form.originalBodyParts;
  p.metamorphosis = undefined;
  pushLog(state, `Your flesh flows back into ${form.originalName}.`, 'mutation');
  state.recentPopups.push({ x: p.x, y: p.y, text: 'REVERTED FORM', color: '#e879f9' });
  state.pendingAudio.push('mutation');
  return state;
}
