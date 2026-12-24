/**
 * A blow that reaches a duelist rather than a creature. Purely cosmetic: the combat engine
 * announces it and <DirectBlowLayer> acts it out, so the rules never wait on anything here
 * beyond the short holds below.
 */
export interface DirectBlow {
  /** true = the player was struck; false = the player struck the opponent */
  onPlayer: boolean;
  /** Lane the blow came down, 0-3 */
  lane: number;
  /** 1 a jab, 2 a solid hit, 3 a heavy one, 4 a finisher */
  weight: 1 | 2 | 3 | 4;
  /** How long the attacker hangs at the moment of contact, ms */
  hold: number;
}

/** The attacker hangs this long at contact, by weight. Past about 70ms it reads as lag, not as weight. */
const HOLD_MS = [0, 30, 40, 50, 65];
/** Then this long to feel it before the gauge moves, by weight */
const REEL_ON_PLAYER_MS = [0, 120, 150, 180, 220];
const REEL_ON_FOE_MS = [0, 110, 135, 162, 200];

export function weighBlow(power: number, isLethal: boolean): DirectBlow['weight'] {
  return isLethal || power >= 5 ? 4 : power >= 3 ? 3 : power === 2 ? 2 : 1;
}

export const getBlowHold = (weight: number): number => HOLD_MS[weight];
export const getBlowReel = (weight: number, onPlayer: boolean): number => (onPlayer ? REEL_ON_PLAYER_MS : REEL_ON_FOE_MS)[weight];

let listener: ((blow: DirectBlow) => void) | null = null;

export function onDirectBlow(fn: (blow: DirectBlow) => void): () => void {
  listener = fn;
  return () => {
    if (listener === fn) listener = null;
  };
}

export function landDirectBlow(blow: DirectBlow): void {
  listener?.(blow);
}

/**
 * Freeze the attacker at full stretch, then let it recoil. Returns false when nobody is
 * mid-lunge (trample carries on after the lunge is over).
 */
export function holdLunge(peakMs: number, holdMs: number): boolean {
  const lunges = [...document.querySelectorAll<HTMLElement>('[class*="animate-lunge-"]')].flatMap(el => el.getAnimations());
  if (lunges.length === 0) return false;
  lunges.forEach(a => {
    a.pause();
    a.currentTime = peakMs;
  });
  window.setTimeout(() => lunges.forEach(a => { if (a.playState === 'paused') a.play(); }), holdMs);
  return true;
}
