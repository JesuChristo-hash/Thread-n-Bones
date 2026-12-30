// The Howdah lesson (?howdah, Teach me): pupils of every kind play it, and none may get stuck, lose before the reins, or do
// anything a step did not ask for. Then the fight at its end is played, which must be the ordinary one, won and lost for real.
// npx tsx scripts/check-howdah-lesson.ts [how many mashers]
import { readFileSync } from 'node:fs';
import * as F from '../src/utils/howdah/duel/duelRules';
import * as L from '../src/utils/howdah/duel/duelLesson';
import type { Order } from '../src/utils/howdah/duel/duelLesson';
import { play, PLAYERS } from './howdah-duel-players';

let bad = 0; const check = (ok: boolean, what: string) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++ };
const many = +process.argv[2] || 60, ORDERS: [Order, number[]][] = [['heart', [-1]], ['fire', [-1]], ['run', [-1]], ['mark', [-1]], ['aim', [-1]], ['shut', [1, 2, 3, 4, 5]], ['pick', [0, 1, 2, 3]], ['send', [0, 1, 2, 3, 4, 5, 6]]];
type Kind = 'obedient' | 'slow' | 'contrary' | 'masher';
/** Plays the lesson as the page would: orders ask `may` first, and time stands still while a step freezes it. */
function pupil(kind: Kind, seed: number, dt: number) {
  let sd = seed * 7919 + 13; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const f = F.make('thrip', seed % 12), l = L.open(f), took: number[] = [], seen = new Set<string>(); let sel = -1, t = 0, step = -1, lost = '', loose = '';
  const order = (o: Order, n = -1, bpm = 72) => {
    if (L.may(f, l, o, n)) return;
    seen.add(`${l.i}:${o}`);
    if (o === 'heart') { f.rate += bpm - f.bpm; f.bpm = bpm } else if (o === 'fire') F.fire(f); else if (o === 'run') F.sprint(f); else if (o === 'mark') F.nextMark(f); else if (o === 'shut') F.toggle(f, n); else if (o === 'pick') sel = n; else if (o === 'send' && sel >= 0) { F.send(f, sel, n); sel = -1 } else if (o === 'aim') loose = 'took the sight';
  };
  const obey = () => {
    if (L.waits(l)) { L.next(f, l); return }
    const [, b] = L.words(f, l), on = L.lights(f, l, sel);
    if (/^Drag/.test(b)) order('heart', -1, /up past/.test(b) ? 104 : 76);
    else if (/^Press (Q)/.test(b)) order('mark'); else if (/^Press R/.test(b)) order('run'); else if (/^Press Space/.test(b)) l.stopped = true;
    else if (typeof on === 'string' && on.startsWith('crew')) order('pick', +on[4]);
    else if (sel >= 0 && typeof on === 'number') order('send', on);
    else if (/[Pp]ress F|off the beat/.test(b)) { if (kind === 'contrary' ? !F.onBeat(f) : F.onBeat(f)) order('fire') }
    else if (typeof on === 'number') { const open = /open/.test(b), late = F.blowIn(f) >= 0 && F.blowIn(f) < F.N.late; if (open ? f.shut[on] : !f.shut[on] && (late || kind === 'contrary')) order('shut', on) }
  };
  const mash = () => {
    if (L.waits(l) && rnd() < .1) { L.next(f, l); return }
    if (rnd() < .02) l.stopped = true;
    const [o, ns] = ORDERS[Math.floor(rnd() * ORDERS.length)]; order(o, ns[Math.floor(rnd() * ns.length)], 40 + Math.floor(rnd() * 111));
  };
  while (!l.over && t < 1500) {
    if (l.i !== step) { step = l.i; took.push(t); sel = -1 }
    f.events.length = 0; F.step(f, l.frozen ? 0 : dt); L.tick(f, l, dt); t += dt; if (l.over) break;
    if (f.over) { lost = f.over; break } if (f.blood < .45 || f.ash < 70) loose = `blood ${f.blood.toFixed(2)}, ash ${f.ash.toFixed(0)}`;
    if (kind === 'masher') { if (rnd() < dt * 9) mash() } else if (t - took[took.length - 1] > (kind === 'slow' ? 25 : .8)) obey();
  }
  return { f, l, t, took, seen, end: lost ? `lost: ${lost}` : l.over ? '' : `stuck at step ${l.i + 1}: ${L.STEPS[l.i].a}`, loose };
}
const N = L.STEPS.length;
for (const dt of [1 / 60, .12]) for (const kind of ['obedient', 'slow', 'contrary'] as Kind[]) { const bads: string[] = []; let t = 0; for (let s = 0; s < 6; s++) { const p = pupil(kind, s, dt); t += p.t / 6; if (p.end || p.loose) bads.push(p.end || p.loose) } check(!bads.length, `${kind} at ${Math.round(1 / dt)} frames a second: through all ${N} steps in ${Math.round(t)} s${bads.length ? ' ' + bads[0] : ''}`) }
{ const bads: string[] = []; let t = 0; for (let s = 1; s <= many; s++) { const p = pupil('masher', s, s % 2 ? 1 / 30 : .1); t += p.t / many; if (p.end || p.loose) bads.push(p.end || p.loose) } check(!bads.length, `${many} mashers, none stuck or beaten, ${Math.round(t)} s on average${bads.length ? `: ${bads.length} went wrong, first ${bads[0]}` : ''}`) }
// what each step lets through is what its words ask for
{ const asks: Record<Order, RegExp> = { heart: /Drag/, fire: /press F|Press F/, run: /Press R/, mark: /Press Q/, aim: /$^/, shut: /click the leg|Click the leg|Shut the lungs/, pick: /Click \w+’s name/, send: /Click \w+’s name/ }, wrong: string[] = [];
  const seen = new Set<string>(); for (let s = 1; s <= 30; s++) for (const x of pupil('masher', s, 1 / 30).seen) seen.add(x); const f = F.make(), l = L.open(f);
  for (const x of seen) { const [i, o] = x.split(':'); l.i = +i; l.note = ''; f.sprint = false; const w = L.words(f, l)[1]; if (!asks[o as Order].test(w) && !(o === 'run' && /Press R/.test(w))) wrong.push(`step ${+i + 1} lets ${o} through: ${w}`) }
  check(!wrong.length, `every order let through is one the words ask for${wrong.length ? ': ' + wrong.join('; ') : ''}`); }
// the words against the rules
{ const all = L.STEPS.map((s, i) => { const f = F.make(), l = L.open(f); l.i = i; return s.a + ' ' + L.words(f, l)[1] }).join('\n'), page = readFileSync('src/components/howdah/duel/duelPage.js', 'utf8'), view = readFileSync('src/components/howdah/duel/duelView.js', 'utf8'), from = (k: F.AttackId) => F.ATTACKS[k].from, T = F.LOOKOUTS.thrip;
  { const lies: string[] = []; for (const dt of [1 / 144, 1 / 60, 1 / 30, .05, .12]) for (let s = 0; s < 40; s++) { const f = F.make('thrip'); f.calm = true; Object.assign(f.foe, { mode: 'wind', kind: 'ram', mt: 2 + s * .013, called: true }); f.gap = 5; const at = .2 + s * .045; while (F.blowIn(f) > at) F.step(f, dt); const lit = F.blowIn(f) <= F.N.late; F.toggle(f, F.LEG); while (!f.guarded && f.foe.mode !== 'reel') F.step(f, dt); if (!!f.caught !== lit) lies.push(`${at.toFixed(2)} s at ${Math.round(1 / dt)} frames`) } check(!lies.length, `a valve shut while the line flares always catches the blow, at any speed${lies.length ? ': not ' + lies[0] : ''}`) }
  check(from('ram') === F.LEG && /A ram comes from its leg/.test(all) && from('bite') === F.THROAT && from('spit') === F.LUNGS && from('rear') === F.HEART && from('swipe') === F.HEART && /The throat stops a bite, the lungs stop spit, and when it rears up, the heart stops it/.test(all), 'the lesson names the right organ for breaking each blow');
  check(T.run >= F.N.steady && !/shakes? (my|the) sight|sight shakes/.test(all), 'Thrip never claims a fast heart or a run shakes the sight, since Thrip holds it');
  check(!F.ATTACKS.spit.near && F.ATTACKS.ram.hits === F.LEG && F.ATTACKS.spit.hits === F.LUNGS && F.ATTACKS.swipe.hits === F.SPINE, 'the blows it shows hit what it says they hit');
  check(F.N.hands[1] >= .4 && F.N.hands[2] <= .2 && F.N.loadBlood > 0 && F.N.sprintLoad < 1 && F.N.ashGrow > 0, 'two pairs of hands are plenty, loading costs blood, running starves the gut, the ash gets faster');
  check(F.N.steady < 1 && F.ORGAN_WHY.length === 7 && F.CREW.every(n => view.includes(`['${n}',`)), 'the crew have the same names in the words and on the page');
  for (const k in F.LOOKOUTS) void k; check(/last second, when the line under the shout flares/.test(page) && /toggle\('late',d>=0&&d<=Fight\.N\.late\)/.test(view), 'the line flares exactly while a shut valve would catch the blow'); }
// the reins: the ordinary fight, and a real one
{ const f = L.theReins(pupil('obedient', 1, 1 / 30).f, 0), g = F.make('thrip', 0), plain = (d: F.Duel) => JSON.stringify({ ...d, crew: 0, ph: 0, foe: { ...d.foe, rest: 0 } });
  check(!f.calm && plain(f) === plain(g) && L.may(f, null, 'aim') === '', 'the last fight is the ordinary one: no easier, nothing held back, every order allowed');
  const wins = (who: string) => { let w = 0; for (let s = 1; s <= 60; s++) w += +play(PLAYERS[who], { look: 'thrip', duel: L.theReins(pupil('obedient', s, 1 / 30).f, s % 12) }, s).won; return Math.round(w / .6) }, w = { asleep: wins('asleep'), newcomer: wins('newcomer'), careless: wins('careless') };
  check(w.asleep === 0 && w.newcomer >= 50 && w.newcomer <= 92 && w.careless >= 90, `won by ${w.newcomer}% of newcomers, ${w.careless}% of the careless, and never by doing nothing`);
  const tips = new Set(['The ash caught her.', 'Her heart gave out.', 'She bled dry.'].map(over => L.whyLost({ ...g, over }))); check(tips.size === 3, 'each way to lose has its own advice'); }
{ const p = pupil('obedient', 1, 1 / 60); console.log(`\nobedient pupil, seconds spent on each step: ${p.took.map((t, i) => `${i + 1}: ${((p.took[i + 1] ?? p.t) - t).toFixed(1)}`).join(', ')}`) }
process.exit(bad ? 1 : 0);
