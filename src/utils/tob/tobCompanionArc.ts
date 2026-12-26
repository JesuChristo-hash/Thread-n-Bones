/**
 * Step 2: The Companion & the One Good Ending — pure state types, constants, and
 * unmarked quiet-ending helpers (no runtime engine imports, no RNG).
 */
export const TALLY_ID = 'companion-tally-00';
export const TALLY_NAME = 'Tally-00, Decommissioned Meter-Clerk';
export const TALLY_MIN_ROBOT_REP = 50;
/** How long Tally-00 is away mending itself after a defeat. */
export const TALLY_REPAIR_TURNS = 200;

export type CompanionStage =
  | 'unmet'
  | 'errand_1'
  | 'errand_2'
  | 'loyalty'
  | 'died'
  | 'reconciled'
  | 'grown';

export type LoyaltyOutcome = 'died' | 'reconciled' | 'grown';

export interface CompanionArcState {
  stage: CompanionStage;
  recruited: boolean;
  retreated?: boolean;
  /** Turn it left the field; it is back at the first arrival TALLY_REPAIR_TURNS later. */
  retreatedAt?: number;
  outcome?: LoyaltyOutcome;
}

export const QUIET_ENDING_PROMPT =
  'A third line sits beneath the lease, unnumbered: amend the ledger’s terms in plain ink, leaving the basin to settle its own flow.';

export const QUIET_ENDING_SUMMARY =
  'You amended the cistern ledger without fanfare and left the console humming quietly. Nobody in Tob cheers; the water simply runs clean.';

export const QUIET_ENDING_CONSEQUENCES: readonly string[] = [
  'The Sump’s machinery settles on fresh water; no Chrome Pyramid or Cherub wakes again.',
  'The audit packs up and leaves the Deep Sump without a parade.',
  'Everything above ground goes on much as before, except the cisterns do not sour.',
];

/** True when the actor is Tally-00. */
export function isTallyActor(actor: { id?: string; isLoyaltyCompanion?: boolean }): boolean {
  return Boolean(actor.isLoyaltyCompanion || actor.id === TALLY_ID);
}

/** Refusal reason for recruiting Tally-00, or null when ready. */
export function getTallyRecruitRefusal(
  robotRep: number,
  arc?: CompanionArcState
): string | null {
  if (arc?.recruited) return 'Tally-00 is already traveling with you.';
  if (arc?.stage === 'died') return 'Tally-00’s chassis lies still.';
  if (robotRep < TALLY_MIN_ROBOT_REP) {
    return `Tally-00 will not hear you out (needs ${TALLY_MIN_ROBOT_REP}+ Eater Machine standing).`;
  }
  return null;
}

/** True only when Tally-00 reached `grown` and the Cistern-Mind was silenced by override (not killed). */
export function canChooseQuietEnding(state: {
  companionArc?: CompanionArcState;
  sump?: { mindSilenced?: string; verdict?: string };
}): boolean {
  if (state.sump?.verdict) return false;
  if (state.sump?.mindSilenced !== 'override') return false;
  return state.companionArc?.outcome === 'grown';
}
