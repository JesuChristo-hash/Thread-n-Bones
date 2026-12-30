// The Howdah duel (?howdah): checks the lookouts, the beat, the crew and the sprint, then plays whole fights.
// npx tsx scripts/check-howdah-duel.ts [fights each] [asleep|newcomer|careless|expert|pauser]   one player, or all
// npx tsx scripts/check-howdah-duel.ts [fights each] worth [lookout] [player]    what each thing a player does is worth
// npx tsx scripts/check-howdah-duel.ts [fights each] tricks [lookout]   whether doing one thing over and over beats playing
// All of these can run side by side. The players are in howdah-duel-players.ts.
import * as F from '../src/utils/howdah/duel/duelRules';
import type { Duel, FoeKind, LookoutId } from '../src/utils/howdah/duel/duelRules';
import { readFileSync } from 'node:fs';
import { play, PLAYERS, type Plan, type Player, type Skill } from './howdah-duel-players';

// numbers can be tried without touching the rules: HOWDAH_TUNE='{"tear":95}' for the rules, HOWDAH_FOE='{"top":13}' for the enemy
if (process.env.HOWDAH_TUNE) Object.assign(F.N, JSON.parse(process.env.HOWDAH_TUNE));
if (process.env.HOWDAH_FOE) Object.assign(F.STALKER, JSON.parse(process.env.HOWDAH_FOE));
const n = +process.argv[2] || 100, mode = process.argv[3] || '', dt = 1 / 30; let bad = 0;
const check = (ok: boolean, what: string) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++ };
const run = (f: Duel, s: number, each?: () => void) => { for (let t = 0; t < s && !f.over; t += dt) { f.events.length = 0; each?.(); F.step(f, dt) } };

// ---- the lookouts, on their own -------------------------------------------
for (const id of ['thrip', 'corvin'] as LookoutId[]) {
  const L = F.LOOKOUTS[id];
  for (const mark of F.MARKS) {
    let hit = 0, all = 0, wait = 0;
    for (let s = 0; s < 12; s++) {
      const f = F.make(id, s); f.calm = true; F.setMark(f, mark); f.t = s * 3.7; f.load = 0;
      for (let k = 0; k < 4; k++) { let w = 0; f.load = 1; f.foe.hurt.fill(0); f.foe.st.fill(0); while (!f.lined && w < 20) { run(f, dt); w += dt } wait += w; if (!f.shot && !F.whyNot(f)) F.fire(f, false); const b = f.onMark; run(f, .7); all++; if (f.onMark > b) hit++ }
    }
    check(hit >= all * .97, `${L.n} hits the ${F.NAME[mark]} ${hit}/${all}, steady after ${(wait / all).toFixed(1)} s`);
  }
  // running shakes one of them and not the other
  const f = F.make(id); f.calm = true; run(f, 6); F.sprint(f, true); run(f, 3); check(f.lined === (L.run >= F.N.steady), `${L.n} ${L.run >= F.N.steady ? 'holds' : 'loses'} the sight at a run`);
  // told, they obey; and they go back to the hole they made
  const g = F.make(id); g.calm = true; F.setMark(g, F.LUNGS); g.foe.tears.push({ x: 1610, y: 700, r: 105 }); run(g, 5); check(Math.hypot(g.sight.x - 1610, g.sight.y - 700) < 105, `${L.n} aims for the hole`);
}
// ---- the sprint ------------------------------------------------------------
const blow = (id: LookoutId, kind: F.AttackId, react: number, how: 'run' | 'none') => { const f = F.make(id); f.foe.mode = 'wind'; f.foe.kind = kind; f.foe.mt = F.STALKER.wind; let since = -1; run(f, F.STALKER.wind + 1, () => { if (f.foe.called && since < 0) since = 0; if (since >= 0 && (since += dt) >= react && how === 'run' && !f.sprint && f.foe.mode === 'wind') F.sprint(f, true) }); return f };
for (const id of ['thrip', 'corvin'] as LookoutId[]) {
  let late = 0; for (let r = 0; r < 2.5; r += .05) if (blow(id, 'swipe', r, 'run').outrun) late = r;
  check(late >= (id === 'thrip' ? 1.0 : .5), `${id}: a sprint begun up to ${late.toFixed(2)} s after the shout outruns a blow`);
  check(blow(id, 'swipe', 0, 'none').blind > 0, `${id}: standing her ground costs the lookout`);
  check(blow(id, 'spit', 0, 'run').struck === 1, `${id}: spit is not outrun`);
}
{ const f = F.make(); f.calm = true; F.sprint(f, true); let t = 0; while (f.sprint) { F.step(f, dt); t += dt } check(Math.abs(t - F.N.sprintFor) < .2, `a full breath lasts ${t.toFixed(1)} s`); check(F.sprint(f, true) !== '', 'and she cannot go straight off again'); }
{ const f = F.make(); f.calm = true; f.st[F.LEG] = 2; F.sprint(f, true); run(f, 1.5); check(!f.sprint && f.spent > 0, 'a torn leg gives out') }

// ---- the beat and the crew -------------------------------------------------
for (const bpm of [50, 72, 110, 150]) { const f = F.make(); f.calm = true; f.bpm = bpm; let on = 0, all = 0; run(f, 20, () => { all++; if (F.onBeat(f)) on++ }); check(on / all < .45, `at ${bpm} bpm ${Math.round(100 * on / all)}% of the time is on the beat`) }
{ const f = F.make(); f.calm = true; F.toggle(f, F.GUT); F.send(f, 1, F.GUT); run(f, 8); check(f.crew[1].at < 0 && f.crew[1].road === F.GUT, 'a shut valve holds a swimmer outside'); F.toggle(f, F.GUT); run(f, 3); check(f.crew[1].at === F.GUT, 'and lets them in once it opens') }
for (const bpm of [60, 72, 110]) { const t: string[] = []; for (const [i, to] of [[1, F.LUNGS], [2, F.GUT], [3, 0]]) { const f = F.make(); f.calm = true; f.bpm = bpm; F.send(f, i, to); let s = 0; while (f.crew[i].at !== to && s < 30) { F.step(f, dt); s += dt } t.push(`${f.crew[i].job} to the ${F.NAME[to]} ${s.toFixed(1)} s`); if (s > 12) bad++ } console.log(`     at ${bpm} bpm: ${t.join(', ')}`) }

// ---- the words say what the rules do ----------------------------------------
{ const page = readFileSync('src/components/howdah/duel/duelPage.js', 'utf8'), from = (k: F.AttackId) => F.ATTACKS[k].from;
  check(from('ram') === F.LEG && from('bite') === F.THROAT && from('spit') === F.LUNGS && from('rear') === F.HEART && from('swipe') === F.HEART && /leg for a ram, the throat for a bite, the lungs for spit, the heart when it rears/.test(page), 'Help names the right organ for breaking each blow');
  check(F.N.late <= 1.2 && /last second/.test(page) && F.N.reel > F.N.reelHeld * 1.5, 'a late valve is worth what Help says');
  check(F.N.numbAt === 10 && /After ten seconds it goes numb/.test(page), 'numb after ten seconds, as Help says');
  // a hard shot only breaks the blow it is aimed at the source of
  const shotAt = (i: number, k: F.AttackId) => { const f = F.make(); f.foe.mode = 'wind'; f.foe.kind = k; f.foe.mt = 3; f.load = 1; F.setMark(f, i); f.sight = { x: F.SPOTS[i][0], y: F.SPOTS[i][1] }; f.settle = 1; F.fire(f, true); run(f, .7); return f.broken };
  for (const [i, k] of [[F.LEG, 'ram'], [F.THROAT, 'bite'], [F.LUNGS, 'spit'], [F.HEART, 'rear']] as [number, F.AttackId][]) check(shotAt(i, k) === 1 && shotAt(i === F.LEG ? F.LUNGS : F.LEG, k) === 0, `a hard shot in the ${F.NAME[i]} breaks a ${k}, one elsewhere does not`);
  for (const [lead, held] of [[.6, false], [2, true]] as [number, boolean][]) { const f = F.make(); f.foe.mode = 'wind'; f.foe.kind = 'ram'; f.foe.mt = 3; f.gap = 8; let shut = false; run(f, 4, () => { if (!shut && f.foe.mode === 'wind' && f.foe.mt + F.N.strike <= lead) { F.toggle(f, F.LEG); shut = true } }); check(f.guarded === 1 && f.caught === (held ? 0 : 1), `shut ${lead} s before the blow: ${held ? 'only held' : 'caught'}`) }
}

// ---- whole fights ----------------------------------------------------------
interface Sum { won: number; time: number; taken: number; held: number; caught: number; broken: number; outrun: number; shots: number; hard: number; on: number; blood: number; why: Record<string, number> }
const many = (p: Player | null, plan: Plan, count = n): Sum => {
  const s: Sum = { won: 0, time: 0, taken: 0, held: 0, caught: 0, broken: 0, outrun: 0, shots: 0, hard: 0, on: 0, blood: 0, why: {} };
  for (let i = 1; i <= count; i++) { const f = play(p, plan, i); s.won += +f.won; s.time += f.t; s.taken += f.struck; s.held += f.guarded; s.caught += f.caught; s.broken += f.broken; s.outrun += f.outrun; s.shots += f.shots; s.hard += f.hard; s.on += f.onMark; s.blood += f.won ? f.blood : 0; const k = f.over.split(' ').slice(-2).join(' ') || 'unfinished'; s.why[k] = (s.why[k] || 0) + 1 }
  return s;
};
const line = (name: string, s: Sum, count = n) => { const a = (x: number, w = 6) => (x / count).toFixed(1).padStart(w); console.log(name.padEnd(34), `${Math.round(100 * s.won / count)}%`.padStart(4), `${Math.round(s.time / count)}s`.padStart(5), a(s.taken), a(s.held), a(s.caught), a(s.broken), a(s.outrun), a(s.shots), `${Math.round(100 * s.hard / Math.max(1, s.shots))}%`.padStart(6), `${Math.round(100 * s.on / Math.max(1, s.shots))}%`.padStart(6), ' ' + JSON.stringify(s.why)) };
const head = (what: string) => console.log(`\n${what.padEnd(34)} wins  time  taken  held caught broke outrun shots onbeat onmark`);
/** The first foe is an opener, so nearly everything beats it. Worth is measured against one that forgives less. */
const MEAN: FoeKind = { ...F.STALKER, rest: 4, restMin: 2, angry: 20, mend: 12, top: 14, tough: Object.fromEntries(Object.entries(F.STALKER.tough).map(([k, v]) => [k, Math.round(v * 1.15)])) };
const looks: LookoutId[] = (['thrip', 'corvin'] as LookoutId[]).filter(l => !process.argv[4] || process.argv[4] === l);

if (mode === 'worth') {
  // judged with Corvin: Thrip shouts early and holds a sight at any pace, so a player can neglect more beside them
  const who = process.argv[5] || 'careless', P = PLAYERS[who];
  for (const look of looks) {
    head(`${who}, meaner foe, ${F.LOOKOUTS[look].n}`); const all = many(P, { look, foe: MEAN }); line('everything', all);
    for (const s of ['guard', 'run', 'flee', 'beat', 'wait', 'mend', 'load', 'crop', 'wake', 'heart', 'calm', 'late', 'stations', 'reopen', 'shoot'] as Skill[]) { const r = many(P, { look, foe: MEAN, without: [s] }); line('  never: ' + s, r); if (who === 'careless' && look === 'corvin' && ['guard', 'flee', 'beat', 'mend', 'load', 'crop', 'heart', 'reopen'].includes(s)) check(all.won - r.won >= n * .05 || r.time > all.time * 1.1, `it costs something never to ${s === 'crop' ? 'make blood' : s === 'heart' ? 'change the beat' : s === 'beat' ? 'fire on the beat' : s}`) }
    for (const post of [F.GUT, F.CROP, F.LEG, F.LUNGS, 0]) line('  Idda waits in the ' + F.NAME[post], many(P, { look, foe: MEAN, posts: [F.HEART, post] }));
    for (const marks of [[F.HEART], [F.LEG], [F.LUNGS, F.HEART], [F.THROAT, F.HEART], [F.LUNGS, F.LEG], [F.THROAT, F.LEG], [F.LUNGS, F.THROAT, F.HEART]]) line('  aims at ' + marks.map(m => F.NAME[m]).join(', '), many(P, { look, foe: MEAN, marks }));
  }
} else if (mode === 'tricks') {
  for (const look of looks) for (const [who, foe] of [['careless', MEAN], ['expert', MEAN]] as [string, FoeKind][]) {
    head(`${who}, ${foe === MEAN ? 'meaner foe' : 'first foe'}, ${F.LOOKOUTS[look].n}`); const fair = many(PLAYERS[who], { look, foe }); line('plays properly', fair);
    for (const t of ['runs from everything', 'shuts everything', 'keeps the leg and lungs shut', 'races the heart', 'idles the heart', 'aims alone', 'mashes fire', 'crew all in the gut'] as const) { const r = many(PLAYERS[who], { look, foe, trick: t }); line('  ' + t, r); if (who === 'careless') check(r.won <= fair.won + n * .08, `${t}: no better than playing properly`) }
  }
} else {
  // the first foe is an opener: anyone paying attention should beat it
  const BAND: Record<string, [number, number]> = { asleep: [0, 0], newcomer: [35, 70], careless: [90, 100], expert: [92, 100], pauser: [85, 100] };
  head('player, lookout, mark');
  for (const who in PLAYERS) {
    if (mode && mode !== who) continue;
    let won = 0, games = 0, taken = 0;
    for (const look of looks) for (const mark of who === 'asleep' ? [0] : [0, F.HEART, F.LEG]) { const s = many(PLAYERS[who], { look, marks: mark ? [mark] : undefined }); won += s.won; games += n; taken += s.taken; line(`${who}, ${look}, ${mark ? F.NAME[mark] : 'theirs'}`, s) }
    const w = 100 * won / games, [lo, hi] = BAND[who]; check(w >= lo && w <= hi, `${who} wins ${w.toFixed(0)}% (${lo} to ${hi})`);
    if (who === 'expert') check(taken / games < 1, `the expert is hit ${(taken / games).toFixed(1)} times a fight (under 1)`);
  }
}
process.exit(bad ? 1 : 0);
