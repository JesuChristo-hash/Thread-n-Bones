/** The first duel, played through by its own rules, and its words held to the game's. Run: npx tsx scripts/check-first-duel.ts */
import { readFileSync } from 'node:fs';
import { ALL_CARD_LOOKUP, getCardDisplayName } from '../src/data/gameData';
import { FIRST_DUEL, FIRST_DUEL_PARTING, getFirstDuelQueue, getLesson, mayDo, type LessonId, type TableMove, type TableView } from '../src/utils/firstDuel';

let failed = 0;
const check = (what: string, ok: boolean) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
};
const card = (name: string) => ALL_CARD_LOOKUP[name];

// The table, by the duel's rules: ours strike first, then theirs step up and strike
const view: TableView = { turn: 1, phase: 'PLAY', hand: [...FIRST_DUEL.hand], board: [null, null, null, null], blood: 0, held: null, read: [] };
const deck: string[] = [...FIRST_DUEL.deck];
const foes: ({ name: string; hp: number } | null)[] = [null, null, null, null];
const queue: (string | null)[] = [null, null, null, null];
foes[FIRST_DUEL.foe.lane] = { name: FIRST_DUEL.foe.name, hp: card(FIRST_DUEL.foe.name).health };
let bones = 0;
let runnel = 0;
const runnelAfter: number[] = [];
const seen: string[] = [];

const EVERY: TableMove[] = [
  ...['Squirrel', 'Stoat', 'Opossum', 'Sparrow'].flatMap((c): TableMove[] => [
    { do: 'select', card: c },
    ...[0, 1, 2, 3].map((lane): TableMove => ({ do: 'lane', lane, card: c })),
  ]),
  { do: 'draw', pile: 'sacrifice' }, { do: 'draw', pile: 'main' }, { do: 'commit' },
];

const apply = (m: TableMove): boolean => {
  if (m.do === 'draw') {
    if (view.phase !== 'DRAW') return false;
    view.hand = [...view.hand, m.pile === 'main' ? deck.pop()! : 'Squirrel'];
    view.phase = 'PLAY';
    return true;
  }
  if (view.phase !== 'PLAY') return false;
  if (m.do === 'select') {
    if (!view.hand.includes(m.card) || view.held === m.card) return false;
    view.held = m.card;
    return true;
  }
  if (m.do === 'lane') {
    if (!m.card || view.held !== m.card) return false;
    const c = card(m.card);
    if (view.board[m.lane]) {
      if (!c.cost || view.blood >= c.cost) return false;
      view.board = view.board.map((b, l) => (l === m.lane ? null : b));
      view.blood += 1;
      bones += 1;
      return true;
    }
    if (view.blood < (c.cost || 0) || bones < (c.boneCost || 0)) return false;
    view.blood = 0;
    bones -= c.boneCost || 0;
    view.board = view.board.map((b, l) => (l === m.lane ? m.card : b));
    view.hand = view.hand.filter((_, i) => i !== view.hand.indexOf(m.card!));
    view.held = null;
    return true;
  }
  if (m.do !== 'commit') return false;
  view.board.forEach((name, l) => {
    if (!name) return;
    const power = card(name).attack;
    const foe = foes[l];
    if (foe && !card(name).sigils.includes('Airborne')) {
      foe.hp -= power;
      if (foe.hp <= 0) foes[l] = null;
    } else runnel += power;
  });
  runnelAfter.push(runnel);
  queue.forEach((name, l) => {
    if (name && !foes[l]) { foes[l] = { name, hp: card(name).health }; queue[l] = null; }
  });
  foes.forEach((foe, l) => {
    if (!foe || runnel >= 5) return;
    const mine = view.board[l];
    if (!mine) runnel -= card(foe.name).attack;
    else if (card(mine).health <= card(foe.name).attack) { view.board = view.board.map((b, i) => (i === l ? null : b)); bones += 1; }
  });
  const next = getFirstDuelQueue(view.turn);
  if (next) queue[next.lane] = next.name;
  view.turn += 1;
  view.phase = 'DRAW';
  view.held = null;
  return true;
};

let steps = 0;
while (runnel < 5 && steps++ < 60) {
  const lesson = getLesson(view, 'Click', getCardDisplayName);
  if (!lesson) break;
  if (seen[seen.length - 1] !== lesson.id) seen.push(lesson.id);
  const said = lesson.lines.join(' ');
  if (lesson.id === 'bones') check(`"You have 2" bones (${bones})`, bones === 2 && said.includes('You have 2') && card('Opossum').boneCost === 2);
  if (lesson.id === 'runnel') check(`the runnel rose by 1 (${runnel})`, runnel === 1 && card('Stoat').attack === 1);
  if (lesson.id === 'bear') check('the foe strikes for 1', card(FIRST_DUEL.next.name).attack === 1);
  if (lesson.id === 'finish') check(`3 more to win, 3 creatures of 1 Power (${runnel})`, runnel === 2 && view.board.filter((b) => b && card(b).attack === 1).length === 3);
  if (lesson.button || lesson.id === 'crest') {
    check(`${lesson.id}: nothing but reading`, EVERY.every((m) => !mayDo(view, m)));
    view.read = [...view.read, lesson.id as LessonId];
    continue;
  }
  const allowed = EVERY.filter((m) => mayDo(view, m));
  if (!allowed.some(apply)) { check(`${lesson.id}: a move goes through`, false); break; }
}
check(`won on turn 4 (turn ${view.turn - 1}, runnel ${runnelAfter.join(', ')})`, view.turn === 5 && runnel >= 5);
check(`every lesson came once, in order: ${seen.join(' ')}`, new Set(seen).size === seen.length && seen.length === 16);
check('the foe falls to one blow', card(FIRST_DUEL.foe.name).health === 1);
check('the Ermine costs one blood, the Squirrel nothing', card('Stoat').cost === 1 && !card('Squirrel').cost && !card('Squirrel').boneCost);
check('the bird flies and the foe cannot reach it', card('Sparrow').sigils.includes('Airborne') && !card(FIRST_DUEL.next.name).sigils.includes('Mighty Leap'));
check('past the script the table is free', EVERY.every((m) => mayDo({ ...view, turn: 5, phase: 'PLAY' }, m)));
const words = readFileSync('src/utils/firstDuel.ts', 'utf8') + FIRST_DUEL_PARTING.join(' ');
check('no line promises scars carry over', !/scars/i.test(words));
if (failed) { console.log(`${failed} failed`); process.exit(1); }
