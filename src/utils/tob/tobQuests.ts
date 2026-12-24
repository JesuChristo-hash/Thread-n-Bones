/**
 * Phase 20: the main quest's words and the contract board. Pure text, data and arithmetic with no runtime
 * import of tobEngine; the engine owns every quest's state. Contract offers roll on a private generator
 * seeded from the world, the giver and the date, so looking at an offer never moves the sim RNG.
 */
import { compassWord } from './tobErrand';

// ----------------------------------------------------------------------------
// Main quest: The Falling Water
// ----------------------------------------------------------------------------
export const MAIN_QUEST_ID = 'main-falling-water';
export const MAIN_QUEST_TITLE = 'The Falling Water';

/** `progress` of the main quest. Each step names what is still to be done. */
export const MAIN_STEP = { ASK: 0, NAMES: 1, REPORT: 2, CHERUB: 3, WORD: 4, DONE: 5 } as const;

/** Sultans with a tomb on the map. The fourth left no tomb, and the Cherub was never told their name. */
export const NAMES_NEEDED = 3;
/** Paid by the elder who hears the three names, ahead of the reward for finishing. */
export const MAIN_NAMES_DRAMS = 35;
export const MAIN_NAMES_XP = 200;
export const MAIN_REWARD_DRAMS = 80;
export const MAIN_REWARD_XP = 400;

/** What each name spoken in the Cherub's hearing takes off it. */
export const NAME_AV_LOSS = 1;
export const NAME_HP_LOSS = 15;

export const MAIN_WORDS = {
  ask: (site: string, sultan: string, way: string) =>
    `Put your arm in our cistern and feel how far down the water is. A finger lower each year, in every town. The old tally-sticks say the Sultans never drained Tob, they locked it: the deep water lies behind a thing of chrome, and three names hold that thing together. Three Sultans took a name each to the grave, cut into what they loved best. Begin with ${sultan}, in the ${site}, ${way}.`,
  askAllKnown:
    'Put your arm in our cistern and feel how far down the water is. A finger lower each year, in every town. The Sultans locked the deep water behind a thing of chrome, and three names hold it together.',
  nag: (have: number) =>
    have === 0
      ? 'Not one name yet? Then the water is still falling. Look under the tombs, pilgrim, not in front of them.'
      : `${have === 1 ? 'One name' : 'Two names'} of three. Keep them behind your teeth. The water is still falling.`,
  names:
    'Three. Do not say them here! Now listen. Go to Spindle Spire in the northeast mountains and take its shaft five strata down into the Sanctum, where the Cherub stands. Say the names where it can see you. A plate falls for each. Then break what is left.',
  nagCherub: 'Five strata down beneath Spindle Spire. Say the names where the Cherub can see you, and then do not stand still.',
  word:
    'I notched the stick at dawn, and at noon the notch was under water. I went and did it again, because I am old and I do not trust noon. It is rising, pilgrim. Every town on the map will drink because of you. If you still want somewhere to go, Spindle Spire runs down as far as it runs up. Past the sixth stratum there is a pylon that answers to a hand.',
  after: 'We had to cut a new tally-stick. The old one was not long enough.',
  brokenFirst:
    'The water came up the stick at dawn and nobody here could say why. You can, then. No names, no one sent you: you went down under Spindle Spire and broke the thing with its plates still on. The tombs can keep their names. Every town on the map will drink because of you. If you still want somewhere to go, Spindle Spire runs down as far as it runs up.',
};

/** Journal line for each step of the main quest. */
export function describeMainStep(step: number, names: number): string {
  switch (step) {
    case MAIN_STEP.ASK:
      return 'The wells are dropping in every town. Ask any town elder why.';
    case MAIN_STEP.NAMES:
      return `Recover the Sultan relics from under their tombs (Ω). Each has a name cut into it, and reading one shows you the way to the next tomb. ${names} of ${NAMES_NEEDED} names known.`;
    case MAIN_STEP.REPORT:
      return 'You know all three names. Ask any town elder what they are for.';
    case MAIN_STEP.CHERUB:
      return 'Go five strata down beneath Spindle Spire and break the Chrome Cherub. Each name you know knocks a plate off it as soon as it sees you.';
    case MAIN_STEP.WORD:
      return 'The Cherub is broken. Carry word to any town elder.';
    default:
      return 'The water is rising in every town.';
  }
}

/** Said when the Water Guild's standing has turned every town hostile. `days` until it cools; Infinity if it never will. */
export function describeTownGrudge(days: number): string {
  const threat = 'The Water Guild holds a grudge: in every town the wardens will strike you on sight, and no elder will hear you.';
  if (!Number.isFinite(days))
    return `${threat} Time does nothing for an Oathbreaker. A deed might: bring down a legendary creature the Guild hates (its arrival names who does).`;
  return `${threat} Stay clear and it cools in about ${days === 1 ? 'a day' : `${days} days`}.`;
}

/** What the journal remembers of the steps already behind the pilgrim. */
export const MAIN_STEP_DONE = [
  'An elder told you why the wells are falling.',
  'You read three names off three dead Sultans.',
  'You learned what the names are for.',
  'You broke the Chrome Cherub.',
  'You carried word that the water is rising.',
];

// ----------------------------------------------------------------------------
// Act II: The Souring Tide
// ----------------------------------------------------------------------------
export const ACT2_QUEST_ID = 'main-souring-tide';
export const ACT2_QUEST_TITLE = 'The Souring Tide';
export const ACT2_STEP = { PARTS: 0, NAME: 1, PYLON: 2, DONE: 3 } as const;
/** `breach` is the Fugitive's (tobFugitive): the only thing the Pylon offers them, and offered to no one else. */
export type PylonEnding = 'weir' | 'ascend' | 'flood' | 'breach';

export const ACT2_WORDS = {
  start:
    'Wait—taste that. The rising cistern water is turning iron-red and brackish. The Cherub was not hoarding the aquifer; it was the regulator. To stabilize Tob’s weir without sealing it again, recover the Chrome-Lined Regulator from The Rust Wells (Stratum -2) and the Mycelial Filter-Heart from Golgotha Pit (Stratum -3). Neither lies loose: something down there has taken each of them for its own.',
  needName:
    'Both parts are in hand, along with a Corrupted Fourth-Reign Slate. The Pylon will not answer without the Fourth Sultan’s override name. Three ways lead to it: make the slate legible (Examine in Pack) and carry it to a Sultan Shrine or a Becoming Nook, where it reads; share water with two people, who piece the name together between them; or buy it outright from someone you already share water with, at a price the Zealots will not forgive.',
  pylon:
    'You hold the Fourth Name, the Regulator, and the Filter-Heart. Descend beneath Spindle Spire past Stratum -6 and touch the Ascension Pylon to decide Tob’s fate.',
};

export function describeAct2Step(step: number, hasRegulator: boolean, hasFilterHeart: boolean): string {
  switch (step) {
    case ACT2_STEP.PARTS: {
      const need: string[] = [];
      if (!hasRegulator) need.push('Chrome-Lined Regulator (The Rust Wells, Stratum -2)');
      if (!hasFilterHeart) need.push('Mycelial Filter-Heart (Golgotha Pit, Stratum -3)');
      return need.length > 0
        ? `The rising water is souring. Recover: ${need.join(' & ')}.`
        : 'Both parts recovered.';
    }
    case ACT2_STEP.NAME:
      return 'Learn the Fourth Sultan’s override name: identify the slate (Examine, INT/Tinker) and stand by a Sultan Shrine or Becoming Nook with it; or share water with 2 people (bonds made earlier count); or buy the name from someone you share water with (drams and Zealot standing).';
    case ACT2_STEP.PYLON:
      return 'Descend beneath Spindle Spire past Stratum -6 and use the Ascension Pylon to re-key the weir, ascend, or shatter the counterweight.';
    default:
      return 'The souring tide is settled.';
  }
}

/** Buying the Fourth Name through the water ritual: drams paid, Zealot standing lost, standing needed with the seller. */
export const FOURTH_NAME_PRICE = { drams: 80, zealotRep: 100, sellerRep: 50 } as const;

export const ACT2_STEP_DONE = [
  'You recovered the Regulator from The Rust Wells and the Filter-Heart from Golgotha Pit.',
  'You uncovered the Fourth Sultan’s override name.',
  'You reached the Ascension Pylon beneath Spindle Spire.',
];

// ----------------------------------------------------------------------------
// Contracts
// ----------------------------------------------------------------------------
export type ContractKind = 'hunt' | 'fetch' | 'deliver' | 'depth' | 'shrines';

/** Contracts a pilgrim may have open at once; elders' errands do not count. */
export const MAX_OPEN_CONTRACTS = 3;
/** Standing with the Water Guild for finishing a contract, and lost by giving one up. */
export const CONTRACT_REP = 20;
export const CONTRACT_ABANDON_REP = 10;
/** A giver thinks of something else after this many turns (three days). */
export const CONTRACT_OFFER_TURNS = 3600;

export const CONTRACT_KIND_LABELS: Record<ContractKind, string> = {
  hunt: 'Hunt',
  fetch: 'Recovery',
  deliver: 'Delivery',
  depth: 'Sounding',
  shrines: 'Rubbings',
};

const LOST_THINGS: ReadonlyArray<{ name: string; description: string; ask: string }> = [
  { name: 'Cracked Tuning Fork', description: 'Rings a quarter-tone flat. Somebody filed it that way on purpose.', ask: 'My teacher tuned a water-clock with that fork.' },
  { name: 'Tin Box of Teeth', description: 'Milk teeth, eleven of them, each in its own twist of paper.', ask: 'They are my children’s. I will not explain further.' },
  { name: 'Knotted Debt-Cord', description: 'Forty knots, and every one is an amount somebody owes.', ask: 'Half this town forgot what it owes me the day I lost that cord.' },
  { name: 'Glass Eye, Grey', description: 'A very good match for somebody.', ask: 'My brother can wear the brown one, but he does not like to.' },
  { name: 'Folding Survey Rod', description: 'Nine brass joints, the last one bent by something with a grip.', ask: 'It measures true to a hair, and there will never be another.' },
  { name: 'Waxed Seed Packet', description: 'Sealed against damp. The label only says "not yet".', ask: 'My mother saved that seed through two dry years.' },
  { name: 'Copper Hearing-Horn', description: 'Dented, green, and still better than shouting.', ask: 'I have been nodding at people for a month.' },
  { name: 'Half a Marriage Bowl', description: 'Split clean down the glaze. The other half is at home on a shelf.', ask: 'We quarrelled, I threw it down the shaft, and we have stopped quarrelling.' },
];

export const PARCELS: ReadonlyArray<{ name: string; description: string; ask: string }> = [
  { name: 'Wax-Sealed Cask', description: 'Something inside rolls when you tilt it, and then rolls back.', ask: 'Keep it upright as far as you are able.' },
  { name: 'Bundle of Letters', description: 'Tied with reed-cord in a knot you would notice if you undid it.', ask: 'They are only letters. Do not read them.' },
  { name: 'Swaddled Clock', description: 'It still ticks, wrapped in three shawls.', ask: 'If it stops, shake it once. Never twice.' },
  { name: 'Crate of Cuttings', description: 'Damp sacking round a dozen green sticks.', ask: 'They will live if you do not dawdle.' },
  { name: 'Lead-Foil Packet', description: 'Heavier than it ought to be and slightly warm.', ask: 'It is quite safe in the foil. Leave it in the foil.' },
  { name: 'Stoppered Reed Pipe', description: 'Both ends plugged with pitch. It hums when the wind is up.', ask: 'Do not pull the stoppers, however nicely it asks.' },
];

const THANKS: Record<ContractKind, readonly string[]> = {
  hunt: ['I heard nothing in the night. Do you know how good nothing sounds? Here.', 'Good. My goats will not thank you, so I will.'],
  fetch: ['Let me hold it a moment. Yes. Yes! Take your drams before I start crying.', 'I had stopped looking at the door. Here, all of it, as agreed.'],
  deliver: ['It got here, and so did you. I was only betting on one of those.', 'For me? So they do remember. Here is the carriage, as promised.'],
  depth: ['So it does go down that far. I will mark it on the wall, with your name by it.', 'Sounded and returned. Most people only manage the first half.'],
  shrines: ['Read me that last line again. Slower. My grandmother used to say it, and she had it wrong.', 'Good clean passages. I will have them copied before the salt gets them.'],
};

export interface ContractPlace {
  x: number;
  y: number;
  name: string;
}

export interface ContractTown extends ContractPlace {
  /** Who can sign for a parcel there. */
  people: readonly string[];
}

export interface ContractDraft {
  kind: ContractKind;
  title: string;
  /** What is asked for, as the journal puts it. */
  task: string;
  /** The giver's own words, shown before accepting. */
  ask: string;
  thanks: string;
  targetCount: number;
  rewardDrams: number;
  rewardXp: number;
  place?: ContractPlace;
  placeDepth?: number;
  quarry?: string;
  item?: { name: string; description: string };
  toName?: string;
  /** Hunt: the pack is someone's runaway animals; each one spared (beguiled or recruited) pays this much more. */
  sparedBonus?: number;
  /** Recovery: where the lost thing is now. On the stratum's floor, carried by something there, or on a stall. */
  whereLost?: RecoveryVariant;
  /** Recovery on a stall: what the trader asks for it (the reward covers it). */
  stallPrice?: number;
  /** Delivery: someone in a third town who pays better for parcels that never arrive. */
  fence?: { name: string; x: number; y: number; town: string; drams: number };
}

export type RecoveryVariant = 'floor' | 'carried' | 'stall';

export interface ContractBoard {
  /** Everything that should make one offer differ from another. */
  seedText: string;
  /** The town and the date: neighbours are dealt different work from one deck. */
  deckText: string;
  /** This giver's seat at that deck. */
  seat: number;
  level: number;
  town: ContractPlace;
  /** Wild tiles work may send a pilgrim to, already filtered for danger and distance. */
  wilds: readonly ContractPlace[];
  /** Creatures native to a wild tile that this pilgrim can be asked to hunt, with the stratum they live on. */
  getQuarry: (place: ContractPlace) => ReadonlyArray<{ name: string; depth: number; faction?: string }>;
  otherTowns: readonly ContractTown[];
}

/** Difficulty band of the work offered, 1 to 4, rising every three levels. */
export function getContractTier(level: number): number {
  return Math.max(1, Math.min(4, 1 + Math.floor((level - 1) / 3)));
}

/** How far from town, in overworld tiles, work of this tier may send someone. */
export function getContractReach(tier: number): number {
  return 3 + tier * 2;
}

function makeRoll(text: string): (n: number) => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  return (n) => {
    h = (h + 0x6d2b79f5) >>> 0;
    let t = Math.imul(h ^ (h >>> 15), h | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n);
  };
}

export function pluralName(name: string, n: number): string {
  if (n === 1) return name;
  if (/(s|x|ch|sh)$/i.test(name)) return `${name}es`;
  return /[^aeiou]y$/i.test(name) ? `${name.slice(0, -1)}ies` : `${name}s`;
}

const tilesApart = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/** "4 tiles northeast", or "here". */
export function describeWay(from: { x: number; y: number }, to: { x: number; y: number }): string {
  const n = tilesApart(from, to);
  return n === 0 ? 'here' : `${n} tile${n === 1 ? '' : 's'} ${compassWord(to.x - from.x, to.y - from.y)}`;
}

/**
 * One person's offer of work. The same board always gives the same offer. Kinds are tried in the town's
 * dealt order, and rubbings need nothing at all, so there is always something to do.
 */
export function draftContract(board: ContractBoard): ContractDraft {
  const roll = makeRoll(board.seedText);
  const pick = <T>(list: readonly T[]): T => list[roll(list.length)];
  const tier = getContractTier(board.level);
  const deal = makeRoll(board.deckText);
  const left: ContractKind[] = ['hunt', 'hunt', 'fetch', 'fetch', 'deliver', 'depth', 'shrines'];
  const deck: ContractKind[] = [];
  while (left.length > 0) deck.push(left.splice(deal(left.length), 1)[0]);
  const lost = LOST_THINGS[(deal(LOST_THINGS.length) + board.seat) % LOST_THINGS.length];
  const parcel = PARCELS[(deal(PARCELS.length) + board.seat) % PARCELS.length];
  const base = (far: number) => 20 + tier * 12 + far * 2;
  const xp = 60 + tier * 40;

  for (let n = 0; n < deck.length; n++) {
    const kind = deck[(board.seat + n) % deck.length];
    const thanks = pick(THANKS[kind]);

    if (kind === 'deliver') {
      const towns = board.otherTowns.filter((t) => t.people.length > 0);
      if (towns.length === 0) continue;
      const to = pick(towns);
      const toName = pick(to.people);
      const far = tilesApart(board.town, to);
      const rewardDrams = 15 + far * 3;
      // Half the time, word has it that someone in a third town pays better for parcels that never arrive.
      const fenceTowns = towns.filter((t) => t !== to);
      const fenceTown = fenceTowns.length > 0 && roll(2) === 0 ? pick(fenceTowns) : null;
      const fence = fenceTown
        ? { name: pick(fenceTown.people), x: fenceTown.x, y: fenceTown.y, town: fenceTown.name, drams: Math.round(rewardDrams * 1.6) + 10 }
        : undefined;
      return {
        kind,
        title: `Carry: ${parcel.name}`,
        task:
          `Carry the ${parcel.name} to ${toName} in ${to.name}. They pay on delivery.` +
          (fence ? ` Word is that ${fence.name} in ${fence.town} pays better for parcels that never arrive.` : ''),
        ask: `This goes to ${toName} in ${to.name}. ${parcel.ask}`,
        thanks,
        targetCount: 1,
        rewardDrams,
        rewardXp: 50 + far * 6,
        place: { x: to.x, y: to.y, name: to.name },
        item: { name: parcel.name, description: parcel.description },
        toName,
        fence,
      };
    }

    if (kind === 'shrines') {
      const count = tier >= 3 ? 3 : 2;
      return {
        kind,
        title: `Rubbings of ${count === 3 ? 'Three' : 'Two'} Shrines`,
        task: `Read ${count} Sultan Shrines (&) or codices you have not read before, anywhere in Tob.`,
        ask: `Salt is eating the shrines faster than we can copy them. Read ${count} for me, any ${count}, and remember how they go.`,
        thanks,
        targetCount: count,
        rewardDrams: 20 + count * 15,
        rewardXp: 60 + count * 40,
      };
    }

    if (board.wilds.length === 0) continue;
    const place = pick(board.wilds);
    const far = tilesApart(board.town, place);
    const where = `the ${place.name} at (${place.x}, ${place.y})`;

    if (kind === 'hunt') {
      const natives = board.getQuarry(place);
      if (natives.length === 0) continue;
      const quarry = pick(natives);
      const count = 2 + roll(Math.min(3, tier + 1));
      const many = pluralName(quarry.name, count);
      const den = `${where}${quarry.depth > 0 ? `, Stratum -${quarry.depth}` : ''}`;
      const rewardDrams = base(far) + count * 5;
      // A third of the beasts are somebody's animals gone wild: spared ones are worth more than dead ones.
      if (quarry.faction === 'beasts' && roll(3) === 0) {
        const sparedBonus = Math.round(rewardDrams / count) + 5;
        return {
          kind,
          title: `Runaways: ${count} ${many}`,
          task: `Deal with ${count} ${many} that ran wild from a pen; they den in ${den}. Each one beguiled or recruited instead of killed pays ${sparedBonus} drams more.`,
          ask: `${count} of my ${many} got out and went feral. They den in ${where}${quarry.depth > 0 ? ', below the stair' : ''}. Put them down if you must, but I raised them, and I pay more for any you bring round alive.`,
          thanks,
          targetCount: count,
          rewardDrams,
          rewardXp: xp + quarry.depth * 20,
          place,
          placeDepth: quarry.depth,
          quarry: quarry.name,
          sparedBonus,
        };
      }
      return {
        kind,
        title: `Hunt: ${count} ${many}`,
        task: `Kill ${count} ${many}. A pack dens in ${den}; any others count too, and so does one beguiled or recruited.`,
        ask: `${many} have been following people home. They den in ${where}${quarry.depth > 0 ? ', below the stair' : ''}. ${count} fewer would do.`,
        thanks,
        targetCount: count,
        rewardDrams,
        rewardXp: xp + quarry.depth * 20,
        place,
        placeDepth: quarry.depth,
        quarry: quarry.name,
      };
    }

    const depth = 1 + roll(Math.min(kind === 'fetch' ? 3 : 4, tier + (kind === 'fetch' ? 0 : 1)));
    if (kind === 'fetch') {
      const way = roll(4);
      const stallTowns = board.otherTowns.filter((t) => t.people.length > 0);
      // A quarter of the time somebody fished it out and sold it on: it is on a stall in another town.
      if (way === 0 && stallTowns.length > 0) {
        const stall = pick(stallTowns);
        const stallPrice = 20 + tier * 10;
        return {
          kind,
          title: `Lost: ${lost.name}`,
          task: `Buy the ${lost.name} back from a trader in ${stall.name}; it was fished out of Stratum -${depth} beneath ${where} and sold on. The pay covers the price.`,
          ask: `I lost a ${lost.name.toLowerCase()} on Stratum -${depth}, beneath ${where}, and now I hear it is on a stall in ${stall.name}. ${lost.ask} I will cover what they ask.`,
          thanks,
          targetCount: 1,
          rewardDrams: base(far) + stallPrice + 10,
          rewardXp: xp + 25,
          place: { x: stall.x, y: stall.y, name: stall.name },
          placeDepth: 0,
          item: { name: lost.name, description: lost.description },
          whereLost: 'stall',
          stallPrice,
        };
      }
      // A quarter of the time something down there picked it up, and still carries it.
      const carried = way === 1;
      return {
        kind,
        title: `Lost: ${lost.name}`,
        whereLost: carried ? 'carried' : 'floor',
        task: carried
          ? `Find the ${lost.name} on Stratum -${depth}, beneath ${where}. Something down there took it, and it is still carrying it.`
          : `Find the ${lost.name} on Stratum -${depth}, beneath ${where}.`,
        ask: carried
          ? `I lost a ${lost.name.toLowerCase()} on Stratum -${depth}, beneath ${where}, and something picked it up and walked off with it. ${lost.ask}`
          : `I lost a ${lost.name.toLowerCase()} on Stratum -${depth}, beneath ${where}. ${lost.ask}`,
        thanks,
        targetCount: 1,
        rewardDrams: base(far) + depth * 12,
        rewardXp: xp + depth * 25,
        place,
        placeDepth: depth,
        item: { name: lost.name, description: lost.description },
      };
    }
    return {
      kind,
      title: `Sound the ${place.name}`,
      task: `Go down to Stratum -${depth} beneath ${where}, and come back able to say so. A fall or a chute there counts, and so does a mind that can see that far down.`,
      ask: `Nobody knows how far down it goes beneath ${where}. Stand on Stratum -${depth} and come back. That is all. It is enough.`,
      thanks,
      targetCount: 1,
      rewardDrams: base(far) + depth * 10,
      rewardXp: xp + depth * 25,
      place,
      placeDepth: depth,
    };
  }
  // Unreachable: rubbings always qualify.
  throw new Error('no contract could be drafted');
}

/** What a parcel holds when opened, and whether its recipient can tell. Each matches its own description. */
export interface ParcelContents {
  /** Said as it is opened. */
  line: string;
  /** What comes out: an item by template name, the next Sultan secret, a creature by name, or nothing. */
  gives: { item: string } | { secret: true } | { creature: string } | null;
  /** The recipient can tell it was opened: they pay half, and the Guild hears of it. */
  noticed: boolean;
}

export const PARCEL_CONTENTS: Record<string, ParcelContents> = {
  'Wax-Sealed Cask': {
    line: 'You ease the bung out. Inside, a stoppered phial rolls in straw, and something in it crackles. The wax goes back over the bung well enough.',
    gives: { item: 'Phial of Warm Static' },
    noticed: false,
  },
  'Bundle of Letters': {
    line: 'You undo the reed-cord and read. Most of it is family. One letter is not: it tells something about a Sultan that nobody was meant to write down. The knot will not go back the way it was.',
    gives: { secret: true },
    noticed: true,
  },
  'Swaddled Clock': {
    line: 'You unwrap the shawls. The clock stops at once. Shaking it twice does nothing; a chem cell drops out of the back.',
    gives: { item: 'Chem Energy Cell' },
    noticed: true,
  },
  'Crate of Cuttings': {
    line: 'You lift the sacking. A dozen green sticks, damp and alive. Nobody will miss one strip of bark.',
    gives: { item: 'Witchwood Bark' },
    noticed: false,
  },
  'Lead-Foil Packet': {
    line: 'You peel back the foil. A gem sits inside, warm as a hand. The foil does not fold back flat.',
    gives: { item: 'Crystalline Gem' },
    noticed: true,
  },
  'Stoppered Reed Pipe': {
    line: 'You pull the stoppers. The humming stops, and something folds itself out of the pipe and unfolds into the room.',
    gives: { creature: 'Cracked Survey Drone' },
    noticed: true,
  },
};

export const PARCEL_OPENED_SUFFIX = ' (Opened)';
