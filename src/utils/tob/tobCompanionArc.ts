/**
 * Step 2: The Companion & the One Good Ending: Tally-00's words, numbers and state (pure: no engine import, no RNG).
 *
 * It is met at the Rust Wells, asks to be taken to a reading spot (a Sultan shrine or a Becoming Nook, read before
 * or not), and is sent for by head office on the first middle stratum walked for the first time after that. The
 * Auditor holds a standoff until blood is drawn: settled in words the arc ends `reconciled`; settled by blows with
 * Tally-00 still standing it ends `grown`; if Tally-00 falls in that fight, `died`. Nothing here is on a talk card
 * alone: every step is a place reached or a fight had.
 */
export const TALLY_ID = 'companion-tally-00';
export const TALLY_NAME = 'Tally-00, Decommissioned Meter-Clerk';
/** Off the purge list is enough. A clerk the ledger struck off is in no position to ask for more. */
export const TALLY_MIN_ROBOT_REP = 0;
/** How long Tally-00 is away mending itself after a defeat. */
export const TALLY_REPAIR_TURNS = 200;
/** Where it is met: the surface of this landmark, which Act II sends every pilgrim to. */
export const TALLY_LANDMARK = 'rust_wells';
/** How close Tally-00 must stand for its instruments to take the reading, or for the reckoning to be had. */
export const TALLY_READING_REACH = 3;

export const TALLY_QUEST_ID = 'quest-tally-00';
export const TALLY_READING_ID = 'tally-reading';
export const TALLY_READING = {
  id: TALLY_READING_ID,
  name: 'Calibration Reading',
  description:
    'A strip of punched tin, still warm. It says that Tally-00 measured one true thing this century, where, and to how many decimal places.',
};

export const RECKONER_ID = 'tally-reckoner';
export const RECKONER_NAME = 'Reckoner-9, Decommission Auditor';
/** Strata the Auditor is sent to, away from landmarks and only on ground never walked before. */
export const RECKONER_DEPTHS: readonly [number, number] = [2, 4];
export const RECKONER_STATS = {
  hp: 170, av: 11, dv: 5, level: 12, quickness: 100, wil: 18, xpReward: 260,
  weapon: { name: 'cancelling stamp', diceCount: 2, diceSides: 8, basePV: 8, maxPV: 12 },
};
/** Eater standing at which the pilgrim's word outranks the recall. */
export const RECKONER_STANDING = 50;
/** Standing for a reckoning settled in words: the reading only closes the file; being believed opens another. */
export const RECONCILED_REP = { reading: 50, words: 100, standing: 100 } as const;

export type CompanionStage =
  | 'unmet'
  | 'errand_1'
  | 'errand_2'
  | 'loyalty'
  | 'died'
  | 'reconciled'
  | 'grown';

export type LoyaltyOutcome = 'died' | 'reconciled' | 'grown';
export type ReckoningWay = keyof typeof RECONCILED_REP;

export interface CompanionArcState {
  stage: CompanionStage;
  recruited: boolean;
  retreated?: boolean;
  /** Turn it left the field; it is back at the first arrival TALLY_REPAIR_TURNS later. */
  retreatedAt?: number;
  outcome?: LoyaltyOutcome;
  /** Where the Auditor waits, once it has been sent. */
  reckonerAt?: { x: number; y: number; depth: number };
  /** Its line at the door of the sanctum has been said. */
  sanctumSaid?: boolean;
}

export const TALLY_WORDS = {
  seen: 'Someone is reading a dial at the lip of the dry wells. The dial has not moved in a century. They are writing it down.',
  greeting: 'Level: nil. Flow: nil. I was struck off for saying so. I still come. Someone should.',
  reading_what: 'The third dial. It measured the level of a well that is not here now. The zero is still accurate, which is more than can be said for the office I send it to.',
  business: 'A unit is overdue for closing. When it is standing in front of me I will have business. Until then I have a queue.',
  offLedger: 'You are not on the ledger either. I checked. That makes us the same kind of error.',
  hunted: 'Your number is on the purge list. I am decommissioned, not careless. Come back when it is struck.',
  joined: 'closes its book, thinks, and falls in behind you.',
  joinedOffLedger: 'finds no number for you, closes its book, and falls in behind you.',
  read: 'Tally-00 lays its caliper against the old thing and holds still. A strip of tin punches out. “That is a true one,” it says, and gives it to you to carry.',
  recalled: 'Somewhere below, a bell rings twice. Tally-00 stops writing. “That is my number. They have sent someone to close me.”',
  waiting: 'Someone below is stamping forms, one after another, unhurried. It has a folding desk and Tally-00’s number.',
  reckoning: 'Tally-00 steps out from behind you. “I would like to be here for this. All of it.” It will not leave the field for repairs while this is unsettled.',
  demand: 'Unit Tally-00. Struck off, still counting. I am to bring back the book and close the unit. You may state a case. You may not state it twice.',
  reading: 'Reckoner-9 reads the strip twice. “This is correct,” it says, with some distaste, and stamps the recall VOID. Tally-00 is back on the books, on leave.',
  words: 'Reckoner-9 lowers the stamp. “That was not an argument. It was accurate, however.” Tally-00 is back on the books, on leave.',
  standing: 'Reckoner-9 looks you up, and then stands up. “You should have opened with that.” Tally-00 is back on the books, on leave.',
  unmoved: 'Reckoner-9 writes down what you said, reads it over, and raises the stamp. “Noted.”',
  refused: '“No,” says Tally-00, before you can. Reckoner-9 folds its desk away. “Then by hand.”',
  grown:
    'Tally-00 stands over what is left of the desk for a while, then writes its own number in its own book. It takes your palm and scratches a cadence into it. “Wards of our make open to that. I was never supposed to know. I was never supposed to know a number of things.”',
  died: 'Tally-00 goes dark with its book open. The last line is the time, correct to the second.',
  lost: 'Reckoner-9 is past asking anyone anything. Its bell rings twice, somewhere else: they will send the form again.',
  sanctum: '“It is only keeping the books,” Tally-00 says of the thing on the far rim, and lowers its caliper. “None of us will touch it. Unless you mark it. Then we will.”',
} as const;

export const QUIET_ENDING_PROMPT =
  'A third line sits beneath the lease, unnumbered: amend the ledger’s terms in plain ink, leaving the basin to settle its own flow.';

export const QUIET_ENDING_SUMMARY =
  'You amended the cistern ledger without fanfare and left the console humming quietly. Nobody in Tob cheers; the water simply runs clean.';

export const QUIET_ENDING_CONSEQUENCES: readonly string[] = [
  'The Sump’s machinery settles on fresh water; no Chrome Pyramid or Cherub wakes again.',
  'The audit packs up and leaves the Deep Sump without a parade.',
  'Everything above ground goes on much as before, except the cisterns do not sour.',
];
/** The Fugitive's third line has a number on it. */
export const QUIET_ENDING_EVICTED: readonly string[] = [
  ...QUIET_ENDING_CONSEQUENCES,
  'Your number comes off the purge list in the same plain ink: Eater machines hold nothing against you, and the shard goes dark.',
];
export const AMENDED_SHARD_TEXT = 'A splinter of the Pylon’s stillness. Its number was struck from the purge list in plain ink, by someone with good handwriting. It has stayed anyway.';
/** Where the machines stand toward a Fugitive who amended the ledger, if they stood lower. */
export const AMENDED_ROBOT_REP = 0;

/** True when the actor is Tally-00. */
export function isTallyActor(actor: { id?: string; isLoyaltyCompanion?: boolean }): boolean {
  return Boolean(actor.isLoyaltyCompanion || actor.id === TALLY_ID);
}

export function isReckoner(actor: { id?: string }): boolean {
  return actor.id === RECKONER_ID;
}

/** Tally-00 and the Auditor answer to the arc alone: never beguiled, dominated, hired, ordered or copied. */
export function isArcActor(actor: { id?: string; isLoyaltyCompanion?: boolean }): boolean {
  return isTallyActor(actor) || isReckoner(actor);
}

/**
 * Refusal reason for recruiting Tally-00, or null when ready. A Fugitive needs no standing, and could never have
 * any while the ledger hunts them: they are off it, and so is Tally-00.
 */
export function getTallyRecruitRefusal(robotRep: number, arc?: CompanionArcState, evicted = false): string | null {
  if (arc?.recruited) return 'Tally-00 is already traveling with you.';
  if (arc?.stage === 'died') return 'Tally-00’s chassis lies still.';
  if (!evicted && robotRep < TALLY_MIN_ROBOT_REP) return `Eater Automata standing ${robotRep}: it needs ${TALLY_MIN_ROBOT_REP}`;
  return null;
}

/** What the journal says of Tally-00 now. The quiet ending is never hinted at. */
export function describeTallyStep(arc: CompanionArcState | undefined, hasReading: boolean): string {
  switch (arc?.stage) {
    case 'errand_1':
      return 'Tally-00 wants to take one true measurement. Bring it to any Sultan shrine or Becoming Nook, and let it stand there with you while nothing hostile is in sight.';
    case 'errand_2':
      return `Head office has recalled Tally-00, and an auditor is coming down to collect it. It will be waiting on a stratum you have never walked, -${RECKONER_DEPTHS[0]} to -${RECKONER_DEPTHS[1]}, away from the great landmarks. Go with Tally-00 beside you.`;
    case 'loyalty':
      return `Reckoner-9 has come to close Tally-00. State a case, or refuse. ${hasReading ? 'You carry the reading it took. ' : ''}Tally-00 will not retreat from this one: if it falls here, it is gone.`;
    case 'reconciled':
      return 'Tally-00 is back on the books, on leave, and spending it with you.';
    case 'grown':
      return 'Tally-00 answers to its own book now.';
    case 'died':
      return 'Tally-00 went dark with its book open.';
    default:
      return 'Tally-00 reads a dead dial at the Rust Wells.';
  }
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
