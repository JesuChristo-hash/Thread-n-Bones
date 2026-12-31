/**
 * The first duel, taught by playing it. Pure: no React, no DOM.
 *
 * Which lesson is on is worked out from the table every time (`getLesson`), never counted, so undoing a move simply
 * brings its lesson back. The cards, the draws and the foe's first moves are fixed here, and `mayDo` lets through only
 * the move being taught, so what a line says is always what lies on the table. After the last lesson the duel is free.
 * `scripts/check-first-duel.ts` plays it and holds the words to the rules.
 */

/** Cards by code name. The foe's Coyote stands in lane 1 (the second); its Geck comes in lane 2 behind it. */
export const FIRST_DUEL = {
  hand: ['Squirrel', 'Stoat', 'Opossum'],
  /** Drawn from the end */
  deck: ['Bullfrog', 'Wolf', 'Sparrow'],
  foe: { name: 'Coyote', lane: 1 },
  next: { name: 'Geck', lane: 2 },
  /** Turns on which the foe does only what is written here */
  scriptedTurns: 4,
} as const;

const FOE_LANE = FIRST_DUEL.foe.lane;
const NEXT_LANE = FIRST_DUEL.next.lane;

/** What the foe puts in its back row at the end of a turn: a card, nothing, or `undefined` once it plays by itself */
export const getFirstDuelQueue = (turn: number): { name: string; lane: number } | null | undefined =>
  turn === 1 ? FIRST_DUEL.next : turn <= FIRST_DUEL.scriptedTurns ? null : undefined;

export type LessonId =
  | 'squirrel' | 'blood' | 'set' | 'strike'
  | 'queue' | 'draw' | 'block' | 'open'
  | 'runnel' | 'own' | 'bones' | 'bear'
  | 'feed' | 'crest' | 'soar' | 'finish';

const ORDER: LessonId[] = [
  'squirrel', 'blood', 'set', 'strike', 'queue', 'draw', 'block', 'open',
  'runnel', 'own', 'bones', 'bear', 'feed', 'crest', 'soar', 'finish',
];

/** A thing on the table: `hand:Stoat`, `crest:Sparrow`, `lane:1`, `foe:1`, `queue:2`, `commit`, `pile:sacrifice`, `pile:main`, `runnel`, `bones`, `jar`, `relics`, `relic:coin_purse` */
export type TablePart = string;

export interface TableView {
  turn: number;
  phase: string;
  hand: string[];
  /** Names by lane */
  board: (string | null)[];
  blood: number;
  /** The card picked up from the hand */
  held: string | null;
  /** Lessons that are only read, and have been */
  read: LessonId[];
}

export interface Lesson {
  id: string;
  lines: string[];
  /** Lit, to be looked at */
  show: TablePart[];
  /** Lit and pulsing: what to press now */
  press: TablePart[];
  /** On a lesson that is only read, the words on its button */
  button?: string;
  /** Which row of the table the words lie over, clear of what is lit */
  at: 'top' | 'foes' | 'middle';
  /** How far through, 0 to 1 */
  progress: number;
}

export type TableMove =
  /** Picked up to be dragged: goes on after the card has been paid for, where a click would let it go */
  | { do: 'lift'; card: string }
  | { do: 'select'; card: string }
  | { do: 'lane'; lane: number; card: string | null }
  | { do: 'draw'; pile: 'sacrifice' | 'main' }
  | { do: 'commit' }
  /** A Relic taken up or used, by its id, and the foe's space a Matchbook or Stamp is then put to */
  | { do: 'relic'; relic: string }
  | { do: 'burn'; lane: number };

const getLessonId = ({ turn, phase, hand, board, blood, read }: TableView): LessonId | null => {
  const draws = phase === 'DRAW';
  if (!draws && phase !== 'PLAY') return null;
  switch (turn) {
    case 1:
      if (draws) return null;
      if (board.includes('Stoat')) return 'strike';
      if (blood > 0) return 'set';
      return board.includes('Squirrel') ? 'blood' : 'squirrel';
    case 2:
      if (draws) return read.includes('queue') ? 'draw' : 'queue';
      return hand.includes('Squirrel') ? 'block' : 'open';
    case 3:
      if (draws) return read.includes('runnel') ? 'own' : 'runnel';
      return hand.includes('Opossum') ? 'bones' : 'bear';
    case 4:
      if (draws) return 'feed';
      if (!read.includes('crest')) return 'crest';
      return hand.includes('Sparrow') ? 'soar' : 'finish';
    default:
      return null;
  }
};

/** `press` is "Click" with a mouse and "Tap" on a touch screen; `name` gives a card's name as it is shown */
export const getLesson = (view: TableView, press: string, name: (code: string) => string): Lesson | null => {
  const id = getLessonId(view);
  if (!id) return null;
  const { held, board, blood } = view;
  const tap = press.toLowerCase();
  const foe = name(FIRST_DUEL.foe.name);
  const next = name(FIRST_DUEL.next.name);
  const squirrel = name('Squirrel');
  const ermine = name('Stoat');
  const possum = name('Opossum');
  const bird = name('Sparrow');
  /** First the card, then where it goes */
  const place = (card: string, ...lanes: number[]): TablePart[] =>
    held === card ? lanes.map((l) => `lane:${l}`) : [`hand:${card}`];

  const lessons: Record<LessonId, Omit<Lesson, 'id' | 'progress'>> = {
    squirrel: {
      lines: [`A ${squirrel} costs nothing to play.`, `${press} it, then ${tap} the space across from their ${foe}.`],
      show: [`foe:${FOE_LANE}`, `lane:${FOE_LANE}`],
      press: place('Squirrel', FOE_LANE),
      at: 'top',
    },
    blood: {
      lines: [
        `The ${ermine} costs blood: one drop, there in its corner. Blood comes from sacrifice.`,
        `${press} the ${ermine}, then ${tap} the ${squirrel} to give it up.`,
      ],
      show: ['hand:Stoat', `lane:${FOE_LANE}`],
      press: place('Stoat', FOE_LANE),
      at: 'top',
    },
    set: {
      lines: [`The ${squirrel} has paid.`, `${press} the empty space to set the ${ermine} down.`],
      show: ['hand:Stoat'],
      press: [`lane:${FOE_LANE}`],
      at: 'top',
    },
    strike: {
      lines: [
        'The number on the left of a card is Power, the harm it does. On the right is Health, the harm it can take.',
        `${press} the iron eye to end your turn. Your side strikes first.`,
      ],
      show: [`foe:${FOE_LANE}`, `lane:${FOE_LANE}`],
      press: ['commit'],
      at: 'top',
    },
    queue: {
      lines: [
        `Their ${foe} had 1 Health and your ${ermine} has 1 Power. That was enough.`,
        `Their back row shows what comes next. On their turn the ${next} steps forward and strikes.`,
      ],
      show: [`queue:${NEXT_LANE}`],
      press: [],
      button: 'I see it',
      at: 'middle',
    },
    draw: {
      lines: [
        'Each turn begins with one card: a Squirrel from the left pile, or one of your own creatures from the right.',
        `Take a ${squirrel}.`,
      ],
      show: ['pile:main'],
      press: ['pile:sacrifice'],
      at: 'middle',
    },
    block: {
      lines: [
        'A creature strikes whatever stands across from it. If nothing does, it strikes the player.',
        `Put the ${squirrel} in the ${next}'s way.`,
      ],
      show: [`queue:${NEXT_LANE}`, `lane:${NEXT_LANE}`],
      press: place('Squirrel', NEXT_LANE),
      at: 'foes',
    },
    open: {
      lines: [`Nothing stands across from your ${ermine} now.`, `${press} the iron eye, and watch the runnel.`],
      show: [`lane:${FOE_LANE}`, `foe:${FOE_LANE}`, 'runnel'],
      press: ['commit'],
      at: 'top',
    },
    runnel: {
      lines: [
        `The ${ermine} struck them, and the runnel rose by 1: its Power.`,
        'Raise it 5 above the middle and you win. Let it sink 5 below, and you lose.',
      ],
      show: ['runnel'],
      press: [],
      button: 'I see it',
      at: 'middle',
    },
    own: {
      lines: ['Draw again. This time, take one of your own creatures.'],
      show: [],
      press: ['pile:main'],
      at: 'middle',
    },
    bones: {
      lines: [
        `Every creature of yours that dies leaves a Bone. You have 2, and the ${possum} costs 2 Bones and no blood.`,
        `${press} the ${possum}, then ${tap} either lit space.`,
      ],
      show: ['bones', 'lane:0', 'lane:3'],
      press: place('Opossum', 0, 3),
      at: 'top',
    },
    bear: {
      lines: [
        `The ${next} has nothing in its way now, so it will strike you for 1. You can bear it.`,
        `${press} the iron eye.`,
      ],
      show: [`foe:${NEXT_LANE}`, `lane:${NEXT_LANE}`],
      press: ['commit'],
      at: 'top',
    },
    feed: {
      lines: [`Take a ${squirrel}. You will want its blood.`],
      show: [],
      press: ['pile:sacrifice'],
      at: 'middle',
    },
    crest: {
      lines: [
        'The round mark on a card is its crest: a rule that creature carries.',
        `${press} the ${bird}'s crest and read it.`,
      ],
      show: ['hand:Sparrow'],
      press: ['crest:Sparrow'],
      at: 'top',
    },
    soar: {
      lines: [
        `The ${next} cannot stop what flies over it.`,
        `Play the ${squirrel} across from the ${next}, sacrifice it, and set the ${bird} in its place.`,
      ],
      show: [`foe:${NEXT_LANE}`, `lane:${NEXT_LANE}`],
      press: view.hand.includes('Squirrel')
        ? place('Squirrel', NEXT_LANE)
        : blood > 0 || (held === 'Sparrow' && board[NEXT_LANE])
          ? [`lane:${NEXT_LANE}`]
          : place('Sparrow', NEXT_LANE),
      at: 'top',
    },
    finish: {
      lines: ['Three creatures with 1 Power each, and nothing to stop them. The runnel needs 3 more.', `${press} the iron eye.`],
      show: ['runnel'],
      press: ['commit'],
      at: 'top',
    },
  };
  return { id, ...lessons[id], progress: (ORDER.indexOf(id) + 1) / ORDER.length };
};

/** Whether a move is the one being taught. With no lesson on, everything is allowed. */
export const mayDo = (view: TableView, move: TableMove): boolean => {
  const id = getLessonId(view);
  if (!id) return view.turn > FIRST_DUEL.scriptedTurns || view.phase === 'COMBAT';
  const selects = (card: string) =>
    (move.do === 'lift' || (move.do === 'select' && view.blood === 0)) && move.card === card;
  const lands = (card: string, ...lanes: number[]) => move.do === 'lane' && move.card === card && lanes.includes(move.lane);
  switch (id) {
    case 'squirrel': return selects('Squirrel') || lands('Squirrel', FOE_LANE);
    case 'blood': return selects('Stoat') || lands('Stoat', FOE_LANE);
    case 'set': return selects('Stoat') || lands('Stoat', FOE_LANE);
    case 'draw':
    case 'feed': return move.do === 'draw' && move.pile === 'sacrifice';
    case 'block': return selects('Squirrel') || lands('Squirrel', NEXT_LANE);
    case 'own': return move.do === 'draw' && move.pile === 'main';
    case 'bones': return selects('Opossum') || lands('Opossum', 0, 3);
    case 'soar':
      return view.hand.includes('Squirrel')
        ? selects('Squirrel') || lands('Squirrel', NEXT_LANE)
        : selects('Sparrow') || lands('Sparrow', NEXT_LANE);
    case 'strike':
    case 'open':
    case 'bear':
    case 'finish': return move.do === 'commit';
    default: return false;
  }
};

/** What the table cannot show, told once at the end. Each is a rule: see `check-first-duel.ts`. */
export const FIRST_DUEL_PARTING = [
  'Creatures that fall come back to your deck when the duel is over.',
  'At this table a loss costs nothing. On the road, one lost duel ends the run.',
];
