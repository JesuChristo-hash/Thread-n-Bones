/**
 * Step 5: Mind, Precognition & Sandbox Powers — pure state types, constants, and
 * refusal helpers (no runtime engine imports, no RNG).
 */
export const PRECOG_DURATION = 40;
export const PRECOG_COOLDOWN = 80;
export const MERCHANT_DOM_MA_BONUS = 2;
export const GLIMMER_HUNTER_EGO_CHANCE = 0.15;

export interface PrecogState {
  turnsLeft: number;
  anchorTurn: number;
  anchorRngState: number;
  anchorJson: string;
}

export interface MetamorphosisForm {
  originalName: string;
  originalGlyph: string;
  originalColor: string;
  originalSpriteSlug?: string;
  originalStr: number;
  originalAgi: number;
  originalTou: number;
  originalBaseAV: number;
  originalBaseDV: number;
  originalQuickness: number;
  originalNaturalWeapon: any;
  originalBodyParts: any[];
  formName: string;
}

/** Refuses starting Precognition when dead or already inside a vision (no nesting). */
export function getPrecogRefusal(state: { gameOver: boolean; precog?: PrecogState }): string | null {
  if (state.gameOver) return 'The vision has already closed.';
  if (state.precog) return 'You are already walking inside a precognitive vision.';
  return null;
}
