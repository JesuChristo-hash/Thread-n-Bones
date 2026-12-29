/** The first battle of a first run, played with every deck a new player can bring. Run: npx tsx scripts/check-first-battle.ts */
import { readFileSync } from 'node:fs';
import { ALL_CARD_LOOKUP, ALL_ITEMS, MAIN_DECK_POOL, getCardDisplayName, type CardDef } from '../src/data/gameData';
import { LINEAGE_STARTERS } from '../src/data/lineages';
import { isStarterDraftEligible } from '../src/engine/gameRules';
import type { TableMove } from '../src/utils/firstDuel';
import {
  FIRST_BATTLE, LENT_POWER, RELIC_WORDS, SHUNT_AT, getBattleLesson, mayDoInBattle, pickLead, type BattleView,
} from '../src/utils/firstBattle';
import { askWhetherNew } from '../src/utils/lessonFlags';

let failed = 0;
const check = (what: string, ok: boolean) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
};
const STOCK = ['coin_purse', 'magical_hat', 'large_matchbook'];

/** Plays one battle by the lessons alone, always the first allowed move that changes something */
const play = (lead: CardDef, stock: string[]) => {
  const view: BattleView = {
    turn: 1, phase: 'PLAY', blood: 0, held: null, read: [], isAiming: false, ounces: 0, spilled: 0, isWon: false,
    hand: [...Array(Math.max(1, lead.cost ?? 0)).fill('Squirrel'), lead.name], board: [null, null, null, null],
    foe: stock.includes('large_matchbook') ? FIRST_BATTLE.foe.name : null,
    lead: lead.name, leadCost: lead.cost ?? 0, leadPower: lead.attack, stock, relics: [...stock],
  };
  let runnel = 0;
  const seen: string[] = [];
  const cards = ['Squirrel', lead.name];
  const moves: TableMove[] = [
    ...stock.map((relic): TableMove => ({ do: 'relic', relic })),
    ...[0, 1, 2, 3].map((lane): TableMove => ({ do: 'burn', lane })),
    ...cards.map((card): TableMove => ({ do: 'select', card })),
    ...cards.flatMap((card) => [0, 1, 2, 3].map((lane): TableMove => ({ do: 'lane', lane, card }))),
    { do: 'draw', pile: 'main' }, { do: 'commit' },
  ];
  const apply = (m: TableMove): boolean => {
    if (m.do === 'relic') { if (view.isAiming) return false; view.isAiming = true; return true; }
    if (m.do === 'burn') {
      if (!view.isAiming || !view.foe) return false;
      view.isAiming = false; view.foe = null; view.relics = view.relics.filter((r) => r !== 'large_matchbook'); return true;
    }
    if (m.do === 'select') { if (view.held === m.card || !view.hand.includes(m.card)) return false; view.held = m.card; return true; }
    if (m.do === 'lane') {
      if (!m.card || view.held !== m.card) return false;
      const cost = m.card === lead.name ? view.leadCost : 0;
      if (view.board[m.lane]) {
        if (view.blood >= cost || view.board[m.lane] !== 'Squirrel') return false;
        view.board[m.lane] = null; view.blood += 1; return true;
      }
      if (view.blood < cost) return false;
      view.blood = 0; view.board[m.lane] = m.card; view.held = null;
      view.hand.splice(view.hand.indexOf(m.card), 1); return true;
    }
    if (m.do === 'draw') { view.phase = 'PLAY'; return true; }
    if (m.do !== 'commit') return false;
    if (!view.board.includes(lead.name)) return false;
    for (let i = 0; i < view.leadPower; i++) {
      if (view.turn === 1 && runnel >= SHUNT_AT) view.ounces += 1;
      else runnel += 1;
    }
    if (runnel >= 5) { view.ounces += runnel - 5; view.isWon = true; view.phase = 'GAME_OVER'; } else { view.turn += 1; view.phase = 'DRAW'; }
    view.spilled = view.ounces;
    return true;
  };
  for (let i = 0; i < 80; i++) {
    const lesson = getBattleLesson(view, 'Click', getCardDisplayName);
    if (!lesson) return { seen, view, isDone: view.isWon, spilt: view.ounces };
    if (seen[seen.length - 1] !== lesson.id) seen.push(lesson.id);
    if (lesson.id === 'shunt' && view.spilled < 1) return { seen, view, isDone: false, spilt: 0 };
    if (lesson.button) {
      if (moves.some((m) => mayDoInBattle(view, m))) return { seen, view, isDone: false, spilt: 0 };
      if (lesson.id === 'lent') view.leadPower += LENT_POWER;
      view.read = [...view.read, lesson.id];
    } else if (!moves.some((m) => mayDoInBattle(view, m) && apply(m))) return { seen, view, isDone: false, spilt: 0 };
  }
  return { seen, view, isDone: false, spilt: 0 };
};

const drafts = MAIN_DECK_POOL.filter(isStarterDraftEligible);
const kinds: Record<string, string[]> = { vanilla: ['Stoat', 'Bullfrog', 'Wolf'], ...LINEAGE_STARTERS };
let decks = 0;
let least = Infinity;
let most = 0;
const bad: string[] = [];
const leads = new Set<string>();
for (const [kind, names] of Object.entries(kinds)) {
  for (const a of drafts) for (const b of drafts) {
    const deck = [...names.map((n) => ALL_CARD_LOOKUP[n]), a, b];
    const lead = deck[pickLead(deck)];
    decks += 1;
    if (!lead) { bad.push(`${kind}: no lead`); continue; }
    if (leads.has(lead.name)) continue;
    leads.add(lead.name);
    for (const stock of [STOCK, []]) {
      const run = play(lead, stock);
      least = Math.min(least, run.spilt);
      most = Math.max(most, run.spilt);
      if (!run.isDone || run.view.turn !== 2) bad.push(`${lead.name}: ${run.seen.join(' ')}`);
    }
  }
}
check(`${decks} decks have a lead, and all ${leads.size} leads win on turn 2${bad.length ? `: ${bad.slice(0, 3)}` : ''}`, bad.length === 0);
console.log(`     leads: ${[...leads].map((n) => getCardDisplayName(n)).join(', ')}`);
check(`the jar ends with ${least} to ${most} ounces: at least a Relic's price (4), never two of the dearest (16)`, least >= 4 && most < 16);
const full = play(ALL_CARD_LOOKUP['Black Goat'], STOCK).seen;
check(`every lesson comes once, in order: ${full.join(' ')}`, full.length === 10 && new Set(full).size === 10);
for (const cost of [0, 1, 2, 3]) {
  const lead = { ...ALL_CARD_LOOKUP['Wolf'], cost };
  check(`a lead of cost ${cost} can be paid for`, play(lead, STOCK).isDone);
}

const engine = readFileSync('src/hooks/useCombatEngine.ts', 'utf8');
check(`the shunt holds at ${SHUNT_AT} on turn 1`, engine.split(`turnNumber === 1 && currentScale >= ${SHUNT_AT}`).length === 3);
check('the Coin Purse holds 4 Bones', /\+4 Bones/i.test(ALL_ITEMS.coin_purse.description) && RELIC_WORDS.coin_purse.includes('4 Bones'));
check('the words name every starting Relic', STOCK.every((id) => RELIC_WORDS[id]));
check('the fire does reach your own side', /affectedCols[\s\S]*setPlayerBoard/.test(readFileSync('src/hooks/useDuelInteraction.ts', 'utf8')));

// Who is taught
const store = (init: Record<string, string>) => {
  const m = new Map(Object.entries(init));
  return { get length() { return m.size; }, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m } as unknown as Storage & { m: Map<string, string> };
};
const isSpared = (s: { m: Map<string, string> }) => s.m.get('sacrificial_scales_tutorial_done') === 'true' && s.m.get('sacrificial_scales_first_battle_done') === 'true';
const fresh = store({});
askWhetherNew(fresh);
fresh.setItem('thread_bones_lite_mode', 'true');
askWhetherNew(fresh);
check('a fresh copy is taught, also after its second start', !fresh.m.has('sacrificial_scales_tutorial_done') && !fresh.m.has('sacrificial_scales_first_battle_done'));
for (const old of [{ sacrificial_scales_tutorial_done: 'true' }, { sacrificial_scales_archive_v1: '{}' }, { thread_bones_run_save: '{}' }, { thread_bones_lite_mode: 'false' }] as Record<string, string>[]) {
  const s = store(old);
  askWhetherNew(s);
  check(`a copy that holds ${Object.keys(old)[0]} is spared both`, isSpared(s));
}
if (failed) { console.log(`${failed} failed`); process.exit(1); }
