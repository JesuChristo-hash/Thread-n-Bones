/**
 * The second lesson: the first battle of a player's first run, fought with their own deck and always won. It teaches
 * what the first duel (`firstDuel.ts`) leaves out: Relics, the shunt that holds the runnel on turn 1, and overkill.
 *
 * Pure, and built like the first duel: the lesson on is worked out from the table every time, and `mayDoInBattle` lets
 * through only the move being taught. The win is certain because one creature (`pickLead`) is lent `LENT_POWER`, and
 * the foe sends nothing: the first strike fills the runnel to the shunt and spills over, the second wins and spills more.
 * `scripts/check-first-battle.ts` plays it with every creature a new player can draft.
 */
import type { Lesson, TableMove, TablePart } from './firstDuel';

export const FIRST_BATTLE = {
  /** Stands in the second space until the Matchbook burns it. Left out when the player carries no Matchbook. */
  foe: { name: 'Grizzly', lane: 1 },
  /** Turns on which the foe plays nothing */
  scriptedTurns: 2,
} as const;

/** Power lent to the lead for this battle. With 0 of its own it must still pass the shunt at 4 on turn 1. */
export const LENT_POWER = 6;
/** Where the runnel is held on turn 1 (`useCombatEngine.ts`) */
export const SHUNT_AT = 4;

/** What each starting Relic does, short enough to be told in one breath */
export const RELIC_WORDS: Record<string, string> = {
  coin_purse: 'The Coin Purse holds 4 Bones.',
  magical_hat: 'The Magical Hat gives a Rabbit to your hand, or drops a Boulder on one of your spaces.',
  large_matchbook: 'The Matchbook burns away a creature of theirs.',
};

export type BattleLessonId =
  | 'satchel' | 'stocked' | 'burn' | 'lent' | 'summon' | 'strike' | 'shunt' | 'draw' | 'finish' | 'blood';

const ORDER: BattleLessonId[] = ['satchel', 'stocked', 'burn', 'lent', 'summon', 'strike', 'shunt', 'draw', 'finish', 'blood'];

interface LeadCard { name: string; class?: string; attack?: number; cost?: number; boneCost?: number; sigils?: string[] }

/** Crests that would leave the lead unable to strike twice as it stands */
const UNFIT = ['Brittle', 'Amorphous'];
const COST_ORDER = [1, 0, 2, 3, 4];

/**
 * The creature the battle is taught with: one that asks for blood alone, one drop if there is such a card, full grown,
 * and the strongest of those. -1 when the deck has none, and the battle is then an ordinary one.
 */
export const pickLead = (deck: LeadCard[]): number => {
  let best = -1;
  let bestRank = -Infinity;
  deck.forEach((c, i) => {
    if (c.boneCost || c.name === 'Trade Pelt' || c.name === 'Squirrel' || c.class === 'Terrain') return;
    if (c.sigils?.some((s) => UNFIT.includes(s))) return;
    const cost = COST_ORDER.indexOf(c.cost ?? 0);
    if (cost < 0) return;
    const rank = -cost * 100 - (c.sigils?.includes('Fledgling') ? 50 : 0) + (c.attack ?? 0);
    if (rank > bestRank) {
      best = i;
      bestRank = rank;
    }
  });
  return best;
};

export interface BattleView {
  turn: number;
  phase: string;
  hand: string[];
  board: (string | null)[];
  /** Who stands in the foe's scripted space */
  foe: string | null;
  blood: number;
  held: string | null;
  read: string[];
  lead: string;
  leadCost: number;
  leadPower: number;
  /** What the satchel is stocked with once Relics are explained */
  stock: string[];
  /** What is still in it */
  relics: string[];
  /** The Matchbook is out, waiting for a target */
  isAiming: boolean;
  /** Ounces in the jar, and how many of them this battle has put there */
  ounces: number;
  spilled: number;
  /** The battle is over and the jar has filled */
  isWon: boolean;
}

const hasMatchbook = (view: BattleView) => view.stock.includes('large_matchbook');

const getBattleLessonId = (view: BattleView): BattleLessonId | null => {
  const { turn, phase, board, foe, read, lead } = view;
  if (view.isWon) return read.includes('blood') ? null : 'blood';
  const draws = phase === 'DRAW';
  if (!draws && phase !== 'PLAY') return null;
  if (turn === 1) {
    if (draws) return null;
    if (!read.includes('satchel')) return 'satchel';
    if (view.stock.length > 0 && !read.includes('stocked')) return 'stocked';
    // While it burns the book is gone from the satchel and the foe not yet from the table: nothing to say
    if (foe) return view.relics.includes('large_matchbook') ? 'burn' : null;
    if (!read.includes('lent')) return 'lent';
    return board.includes(lead) ? 'strike' : 'summon';
  }
  if (turn === 2) {
    if (draws) return read.includes('shunt') ? 'draw' : 'shunt';
    return 'finish';
  }
  return null;
};

/** What the lead still wants: Squirrels on the table, then their blood, then a space */
const getSummonStep = ({ board, blood, leadCost }: BattleView): 'squirrel' | 'pay' | 'set' => {
  const owed = leadCost - blood;
  if (owed <= 0) return 'set';
  return board.filter((b) => b === 'Squirrel').length >= owed ? 'pay' : 'squirrel';
};

const lanesWith = (view: BattleView, name: string | null) =>
  [0, 1, 2, 3].filter((l) => view.board[l] === name);

/** `press` is "Click" with a mouse and "Tap" on a touch screen; `name` gives a card's name as it is shown */
export const getBattleLesson = (view: BattleView, press: string, name: (code: string) => string): Lesson | null => {
  const id = getBattleLessonId(view);
  if (!id) return null;
  const tap = press.toLowerCase();
  const lead = name(view.lead);
  const squirrel = name('Squirrel');
  const foe = name(FIRST_BATTLE.foe.name);
  const foeSpace = `foe:${FIRST_BATTLE.foe.lane}`;
  const laneParts = (lanes: number[]): TablePart[] => lanes.map((l) => `lane:${l}`);
  const step = getSummonStep(view);
  const place = (card: string, lanes: number[]): TablePart[] => (view.held === card ? laneParts(lanes) : [`hand:${card}`]);

  const lessons: Record<BattleLessonId, Omit<Lesson, 'id' | 'progress'>> = {
    satchel: {
      lines: [
        'These three spaces are for Relics. Yours are empty.',
        'A Relic is used on your turn and costs neither blood nor bones. Once used, it is gone.',
      ],
      show: ['relics'],
      press: [],
      button: 'I see it',
      at: 'middle',
    },
    stocked: {
      lines: ['Something to set out with.', ...view.stock.map((id) => RELIC_WORDS[id]).filter(Boolean)],
      show: ['relics'],
      press: [],
      button: 'I see it',
      at: 'middle',
    },
    burn: {
      lines: [
        `Their ${foe} bars the way, and nothing you hold could fell it.`,
        view.isAiming
          ? `The Matchbook is out. ${press} the ${foe}.`
          : `${press} the Matchbook, then ${tap} the ${foe}. Burn first and summon after: the fire hurts your own side too.`,
      ],
      show: [foeSpace, 'relic:large_matchbook'],
      press: [view.isAiming ? foeSpace : 'relic:large_matchbook'],
      at: 'middle',
    },
    lent: {
      lines: [
        ...(hasMatchbook(view) ? ['Ash. They have nothing else to send.'] : []),
        `The house lends to newcomers. For this one battle your ${lead} has ${LENT_POWER} more Power.`,
      ],
      show: [`hand:${view.lead}`],
      press: [],
      button: 'Take it',
      at: 'top',
    },
    summon: {
      lines:
        step === 'set'
          ? [`${press} an empty space to set your ${lead} down.`]
          : [
              `Your ${lead} costs ${view.leadCost} blood.`,
              step === 'squirrel'
                ? `Play a ${squirrel} first, in any space.`
                : `${press} the ${lead}, then ${tap} the ${squirrel} to give it up.`,
            ],
      show: [`hand:${view.lead}`],
      press:
        step === 'squirrel'
          ? place('Squirrel', lanesWith(view, null))
          : step === 'pay'
            ? place(view.lead, lanesWith(view, 'Squirrel'))
            : view.leadCost > 0
              ? laneParts(lanesWith(view, null))
              : place(view.lead, lanesWith(view, null)),
      at: 'top',
    },
    strike: {
      lines: ['The way is open.', `${press} the iron eye, and watch where the runnel stops.`],
      show: ['runnel', ...laneParts(lanesWith(view, view.lead))],
      press: ['commit'],
      at: 'top',
    },
    shunt: {
      lines: [
        `It stopped at ${SHUNT_AT}. On the first turn it goes no higher, however hard you strike: no battle is won in one turn.`,
        `The rest was SHUNTED into this jar: ${view.spilled} ${view.spilled === 1 ? 'ounce' : 'ounces'} of blood, and yours to keep.`,
      ],
      show: ['runnel', 'jar'],
      press: [],
      button: 'I see it',
      at: 'middle',
    },
    draw: {
      lines: ['The shunt is broken now. From here the runnel runs free.', 'Draw from either pile.'],
      show: [],
      press: ['pile:sacrifice', 'pile:main'],
      at: 'middle',
    },
    finish: {
      lines: [`The runnel needs 1 more. Your ${lead} has ${view.leadPower} Power.`, `${press} the iron eye, and watch the jar.`],
      show: ['runnel', 'jar'],
      press: ['commit'],
      at: 'top',
    },
    blood: {
      lines: [
        'Harm past the win is overkill, and it runs into the jar as well.',
        `You hold ${view.ounces} ounces. Peddlers on the road take blood for their Relics.`,
        ...(hasMatchbook(view) ? ['Your Matchbook is given back. What was lent is taken.'] : ['What was lent is taken back.']),
      ],
      show: ['jar', ...(hasMatchbook(view) ? ['relics'] : [])],
      press: [],
      button: 'Go on',
      at: 'middle',
    },
  };
  return { id, ...lessons[id], progress: (ORDER.indexOf(id) + 1) / ORDER.length };
};

/** Whether a move is the one being taught. Past the script the table is free. */
export const mayDoInBattle = (view: BattleView, move: TableMove): boolean => {
  const id = getBattleLessonId(view);
  if (!id) return view.turn > FIRST_BATTLE.scriptedTurns && !view.isWon;
  const selects = (card: string) =>
    (move.do === 'lift' || (move.do === 'select' && view.blood === 0)) && move.card === card;
  const lands = (card: string) => move.do === 'lane' && move.card === card;
  switch (id) {
    case 'burn':
      return (move.do === 'relic' && move.relic === 'large_matchbook') || (move.do === 'burn' && move.lane === FIRST_BATTLE.foe.lane);
    case 'summon': {
      const card = getSummonStep(view) === 'squirrel' ? 'Squirrel' : view.lead;
      return selects(card) || lands(card);
    }
    case 'draw': return move.do === 'draw';
    case 'strike':
    case 'finish': return move.do === 'commit';
    default: return false;
  }
};
