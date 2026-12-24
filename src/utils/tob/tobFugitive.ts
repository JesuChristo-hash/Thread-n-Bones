/**
 * Act III, step 6: the Ontological Fugitive, a start flag over any build, and Usurp, the verdict only they can
 * give. Pure: no engine import, no RNG. Whether a stratum holds a Purge Patrol is a hash of the seed and place.
 */
import type { FactionId } from './tobFactions';
import { feudRoll } from './tobFeuds';

export const FUGITIVE_NAME = 'Ontological Fugitive';
export const FUGITIVE_BLURB = 'You stepped into the Pylon’s stillness and would not stay filed. Tob’s ledger reads you as an error.';
export const FUGITIVE_BODY =
  'An origin over any build. An Unindexed Shard hangs beside you for good (+1 DV, +1 Willpower). Kiln Zealots and Eater machines are hostile from the first turn, no mask fools the machines, and the towns start wary: no paid work and no rust repairs under 50 Guild standing. Purge Patrols wait on some strata. The Pylon offers one thing, and the Sump’s console offers a verdict no one else may give.';
export const FUGITIVE_LOCKED = 'Locked. Rise from Tob at the Ascension Pylon once, on any seed.';

/** Standing the Fugitive starts with, whatever their calling or caste would add. */
export const FUGITIVE_START_REP: Partial<Record<FactionId, number>> = { zealots: -200, robots: -200, merchants: 25 };
/** While the ledger lists them as an error, the machines never think better of them than this. */
export const EVICTED_ROBOT_CAP = -100;

/** What `TobItem.bound` says of the thing in the Floating slot: hunted, void after Shatter, or the landlord's own. */
export type LedgerMark = 'shard' | 'spent' | 'seal';

export const UNINDEXED_SHARD = {
  id: 'unindexed-shard',
  name: 'Unindexed Shard',
  kind: 'armor' as const,
  slot: 'floating' as const,
  glyph: '&',
  color: '#a78bfa',
  weight: 0,
  valueDrams: 0,
  dv: 1,
  wilBonus: 1,
  bound: 'shard' as LedgerMark,
  description:
    'A splinter of the Pylon’s stillness that followed you out and will not be sent back. It gives no light and cannot be put down. Every Eater machine reads the number on it, and the number is wrong.',
};
export const SPENT_SHARD_TEXT = 'A splinter of the Pylon’s stillness. The ledger that knew its number is slag, and no machine reads it now. It has stayed anyway.';
export const SIGNATORY_SEAL = {
  name: 'Signatory Seal',
  color: '#fde047',
  av: 2,
  egoBonus: 2,
  bound: 'seal' as LedgerMark,
  description:
    'What the shard became when you wrote your name on the landlord’s line. Brackish water runs fresh as you draw it, and Eater machines take your orders. It still cannot be put down.',
};
export const BOUND_LINE = 'It drifts back to your shoulder. This is not a thing you wear; it is a thing you are filed under.';
export const MASK_LINE = 'The machines read the ledger, not the mask: this fools none of them while the shard is on you.';

export const FUGITIVE_ARRIVAL =
  'You are back in Tob with a number the ledger will not accept. The Kiln Zealots have your name, the machines have your signature, and the towns would rather not have either.';
export const FUGITIVE_SHUN_LINE =
  '“Your name doesn’t sit right in the book, pilgrim. I’ll trade with you; drams are drams. No paid work and no mending until the Guild thinks better of you (standing 50).”';

// ----------------------------------------------------------------------------
// Purge Patrols
// ----------------------------------------------------------------------------
/** One new stratum in this many holds a patrol, as with feuds. */
export const PURGE_ODDS = 5;
export const PURGE_DRONE_NAME = 'Purge Drone (Cracked Survey Drone)';
export const PURGE_AUTOMATON_NAME = 'Purge Automaton (Salvage Automaton)';
export const PURGE_HEARD = 'Somewhere on this stratum a flat voice is reading out a number. It is yours.';

/** The patrol on this stratum (template names), or none. */
export function getPurgePatrol(seed: string, owX: number, owY: number, depth: number): string[] {
  if (depth < 1 || feudRoll(seed, owX, owY, depth, 'purge-odds') % PURGE_ODDS !== 0) return [];
  const two = feudRoll(seed, owX, owY, depth, 'purge-size') % 2 === 1;
  if (depth <= 2) return two ? ['Cracked Survey Drone', 'Cracked Survey Drone'] : ['Cracked Survey Drone'];
  if (depth <= 4) return two ? ['Salvage Automaton', 'Cracked Survey Drone'] : ['Salvage Automaton'];
  return two ? ['Salvage Automaton', 'Salvage Automaton'] : ['Salvage Automaton'];
}

// ----------------------------------------------------------------------------
// The breach, the cordon and the Spillway
// ----------------------------------------------------------------------------
export const BREACH_PROMPT = {
  title: 'Force the Breach',
  text: 'Fit both parts, speak the Fourth Name, and push. It will not re-key anything for you. It will notice you, and so will whatever it reports to.',
  needs: 'Requires Chrome-Lined Regulator, Mycelial Filter-Heart, and the Fourth Name.',
};
export const BREACH_SUMMARY =
  'You forced the Pylon with two stolen parts and a dead Sultan’s name. It turned no water, sweet or salt. It rang downstairs.';

export const BREACH_ACT3_WORDS = {
  giver: 'the Ascension Pylon',
  chime:
    'The Pylon speaks, in a voice with no one in it. “NOTICE OF EVICTION. The occupant is not on file. Collection has been dispatched to the Deep Sump. The occupant may attend.”',
  start:
    'The Pylon was never the source of Tob’s water. It was a meter, and the meter answers to a ledger under the Deep Sump. That is where your number is wrong. Go down and correct it.',
  seals:
    'The Sump’s collar is shut three ways: a living plug in its throat, a lease-stone that wants the name of the other party, and a pressure gate over the shaft. A Purge Cordon holds the ground outside, and a bailiff of flesh and blood holds the cordon’s papers.',
};

export const BAILIFF_NAME = 'Ledger-Bailiff Corvane';
export const BAILIFF_QUOTE = 'You are the occupant? You are not on file. That is rather the point. I am paid to hold the papers, not the weapon. Please do not make me find the other form.';
export const CORDON_DRONE = { hp: 90, av: 10, level: 9, xpReward: 90, bolt: { name: 'eviction beam', dice: 2, sides: 8, bonus: 4, thermal: true } };
export const CORDON_ARRIVAL = `Survey Drones ring the Sump, reading your number to each other. ${BAILIFF_NAME} stands among them with a folio and a key-rod, and does not draw: that is what the drones are for.`;

export const FUGITIVE_SPILLWAY_FEUD = {
  id: 'sump_spillway_fugitive',
  a: 'chrome_zealots' as const,
  b: 'robots' as const,
  minDepth: 1,
  heard: 'Shouting and lase-fire over the water: {A} and {B} are fighting over which of them has jurisdiction. The matter in dispute is you.',
};

// ----------------------------------------------------------------------------
// Usurp
// ----------------------------------------------------------------------------
export const USURP_ROBOT_REP = 250;
export const USURP_ZEALOT_REP = 50;
export const USURP_TEMPLAR_REP = -200;
export const USURP_GUILD_BONUS = 50;
/** Once the ledger is slag the machines hold no more against the Fugitive than against anyone. */
export const VOIDED_ROBOT_REP = -125;
export const SENTRY_NAME = 'Patrol Sentry (Cracked Survey Drone)';
export const SENTRIES_PER_ZONE = 2;

/** Standing after the Fugitive's verdict, from what it was. */
export function getFugitiveVerdictRep(v: 'usurp' | 'shatter', rep: Record<FactionId, number>): Partial<Record<FactionId, number>> {
  if (v === 'shatter')
    return { robots: Math.max(rep.robots, VOIDED_ROBOT_REP), chrome_zealots: rep.chrome_zealots - 100, merchants: rep.merchants + 25 };
  return {
    robots: USURP_ROBOT_REP,
    zealots: Math.max(rep.zealots, USURP_ZEALOT_REP),
    chrome_zealots: Math.min(rep.chrome_zealots, USURP_TEMPLAR_REP),
    merchants: Math.max(USURP_GUILD_BONUS, rep.merchants + USURP_GUILD_BONUS),
  };
}

export const FUGITIVE_VERDICT_PROMPT = {
  intro:
    'The console’s verdict panel is lit. It will not let you countersign: the ledger does not recognise the hand. But the landlord’s line has stood empty since the Fourth Sultan died, and nothing here checks who fills it.',
  ratify: 'You cannot countersign a lease under a name the ledger refuses to recognise.',
  shatter: 'Overload the console. No ledger, no number, no one left to evict you.',
  usurp: 'Write your own name on the landlord’s line. Someone has to be the signatory.',
};
export const USURP_REFUSAL = 'The landlord’s line is not yours to write on: the ledger already has you filed';
export const ZEALOT_SIGNATORY_LINE = '“Signatory.” They say it as if it hurt. “The kilns are still hot. We burn nothing of yours without leave.”';
