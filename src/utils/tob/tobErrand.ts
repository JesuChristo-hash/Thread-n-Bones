import type { SettlementId } from './tobVillages';

/**
 * The first errand: every starting settlement's elder sends a new pilgrim one stratum down the local
 * stair for something the town lost, and wants it back in hand. Pure text and data; tobEngine owns the state.
 */
export interface FirstErrandDef {
  title: string;
  itemName: string;
  itemDescription: string;
  /** Said when the pilgrim first speaks to the giver. */
  ask: string;
  /** Said if the pilgrim comes back empty-handed. */
  nag: string;
  /** Said when the thing is handed over. */
  thanks: string;
}

export const FIRST_ERRANDS: Record<SettlementId, FirstErrandDef> = {
  oakhaven: {
    title: 'The Sluice Key',
    itemName: 'Verdigris Sluice Key',
    itemDescription: 'A forearm of green bronze, toothed at one end. Oakhaven has been losing water since it went missing.',
    ask: 'The cistern drops a finger every night. The sluice below wants closing, and its key went down the old stair with a keeper who did not come back up. One stratum, no deeper. Bring me the key.',
    nag: 'Still dropping, pilgrim. One stratum down the old stair: a green bronze key, long as your forearm.',
    thanks: 'Hah! Feel the weight of it. The water stays where we put it tonight, and you drink as one of ours. Take the lamp, too. The dark out there is not friendly.',
  },
  salt_well: {
    title: 'The Well-Hook',
    itemName: 'Salt-Pitted Well-Hook',
    itemDescription: 'A three-tined iron hook, eaten rough by brine. Without it the deep bucket cannot be raised.',
    ask: 'We lowered the deep bucket and something below took the hook off the rope. Clean off! Go down the stair, one stratum, and find it. The caravans drink from that bucket.',
    nag: 'No hook, no bucket. One stratum down, pilgrim. It is iron, and it has three tines.',
    thanks: 'Pitted, but it will hold. The bucket goes down again before the next caravan. Take this lamp; you will be walking when they are sleeping.',
  },
  spindle_bazaar: {
    title: "The Weighmaster's Seal",
    itemName: "Weighmaster's Seal",
    itemDescription: 'A stamped lead disc on a chain. Every honest measure in Spindle Bazaar is struck against it.',
    ask: 'Our weighmaster hid his seal below when the raiders came, and then died of something quite ordinary. One stratum down the stair. Until it is found, every scale in this bazaar is an opinion.',
    nag: 'Still only opinions on the scales. A lead disc, on a chain, one stratum down.',
    thanks: 'The very one. Forty merchants just became honest, and they will resent you for it. I do not. Take a lamp from the stores.',
  },
  frontier_village: {
    title: 'The Bell-Clapper',
    itemName: "Founder's Bell-Clapper",
    itemDescription: 'A knuckle of black iron on a leather loop. The village bell has been mute without it.',
    ask: 'Our bell has no tongue. Scavengers pulled the clapper and lost it down the stair, one stratum below. A village that cannot ring cannot warn its children. Will you fetch it?',
    nag: 'The bell is still mute. One stratum down, a knuckle of black iron on a loop.',
    thanks: 'Listen to that. They will hear us three dunes away. Take this lamp, and if you are ever lost at night, walk toward the sound.',
  },
};

const COMPASS = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];

/** Screen-space compass word (y grows southward). */
export function compassWord(dx: number, dy: number): string {
  return COMPASS[((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8];
}
