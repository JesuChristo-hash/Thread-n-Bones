// Learning the Howdah (?howdah): six short fights, each with a few steps on rails first. Pupils of every kind play the steps, and
// none may get stuck, lose before the fight, or do anything a step did not ask for. Then beginners who know only what they have
// been taught play each fight: most of them must win it, doing nothing must lose it, and skipping the new job must cost them.
// npx tsx scripts/check-howdah-lesson.ts [how many mashers a chapter] [steps|fights]
import { readFileSync } from 'node:fs';
import * as F from '../src/utils/howdah/duel/duelRules';
import * as L from '../src/utils/howdah/duel/duelLesson';
import type { Order } from '../src/utils/howdah/duel/duelLesson';
import { play, PLAYERS, type Player, type Skill } from './howdah-duel-players';

let bad = 0; const check = (ok: boolean, what: string) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) bad++ };
const many = +process.argv[2] || 20, part = process.argv[3] || '', C = L.CHAPTERS, ORDERS: [Order, number[]][] = [['heart', [-1]], ['fire', [-1]], ['run', [-1]], ['mark', [-1]], ['aim', [-1]], ['shut', [1, 2, 3, 4, 5]], ['pick', [0, 1, 2, 3]], ['send', [0, 1, 2, 3, 4, 5, 6]], ['call', [0, 1, 2, 3, 4, 5, 6]]];
type Kind = 'obedient' | 'slow' | 'contrary' | 'masher';
/** Plays the lesson as the page would: orders ask `may` first, and time stands still while a step freezes it. */
function pupil(kind: Kind, seed: number, dt: number, ch: number) {
  let sd = seed * 7919 + 13; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const f = L.meet(ch, seed % 12), l = L.open(f, ch), took: number[] = [], seen = new Set<string>(); let sel = -1, t = 0, step = -1, lost = '', loose = '';
  const order = (o: Order, n = -1, bpm = 72) => {
    if (L.may(f, l, o, n)) return;
    seen.add(`${l.i}:${o}`);
    if (o === 'heart') F.push(f, bpm); else if (o === 'fire') F.fire(f); else if (o === 'run') F.sprint(f); else if (o === 'mark') F.nextMark(f); else if (o === 'shut') F.toggle(f, n); else if (o === 'pick') sel = n; else if (o === 'send' && sel >= 0) { F.send(f, sel, n); sel = -1 } else if (o === 'call') F.summon(f, n); else if (o === 'aim') loose = 'took the sight';
  };
  const obey = () => {
    if (L.waits(l)) { L.next(f, l); return }
    const [, b] = L.words(f, l), on = L.lights(f, l, sel);
    if (/^Drag/.test(b)) order('heart', -1, /up past/.test(b) ? 116 : 88);
    else if (/^Press (Q)/.test(b)) order('mark'); else if (/^Press R/.test(b)) order('run'); else if (/^Right-click/.test(b)) order('call', on as number);
    else if (typeof on === 'string' && on.startsWith('crew')) order('pick', +on[4]);
    else if (sel >= 0 && typeof on === 'number') order('send', on);
    else if (/[Pp]ress Space|off the beat/.test(b)) { if (kind === 'contrary' ? !F.onBeat(f) : F.onBeat(f)) order('fire') }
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
  return { f, l, t, took, seen, end: lost ? `lost: ${lost}` : l.over ? '' : `stuck at step ${l.i + 1} of ${C[ch].name}: ${C[ch].steps[l.i].a}`, loose };
}
if (part !== 'fights') {
  // HOWDAH_FIGHT=4 plays only that one
  for (let ch = 0; ch < C.length; ch++) { if (process.env.HOWDAH_FIGHT && +process.env.HOWDAH_FIGHT !== ch + 1) continue;
    const bads: string[] = []; let quick = 0, mashed = 0; const note = (p: ReturnType<typeof pupil>, who: string) => { if (p.end || p.loose) bads.push(`${who} ${p.end || p.loose}`); return p.t };
    for (const dt of [1 / 60, .12]) for (const kind of ['obedient', 'slow', 'contrary'] as Kind[]) for (let s = 0; s < 4; s++) { const t = note(pupil(kind, s, dt, ch), kind); if (kind === 'obedient') quick += t / 8 }
    for (let s = 1; s <= many; s++) mashed += note(pupil('masher', s, s % 2 ? 1 / 30 : .1, ch), 'masher') / many;
    check(!bads.length, `${ch + 1}. ${C[ch].name}: every pupil gets through its ${C[ch].steps.length} steps, ${Math.round(quick)} s doing as told, ${Math.round(mashed)} s mashing${bads.length ? `. ${bads.length} did not: ${bads[0]}` : ''}`);
    // what each step lets through is what its words ask for
    const asks: Record<Order, RegExp> = { heart: /Drag/, fire: /[Pp]ress Space/, run: /Press R/, mark: /Press Q/, aim: /$^/, shut: /[Cc]lick (her leg|the leg|the lungs|them)|open the lungs/, pick: /Click \w+’s name/, send: /Click \w+’s name/, call: /^Right-click/ }, wrong = new Set<string>();
    for (let s = 1; s <= 12; s++) for (const x of pupil('masher', s, 1 / 30, ch).seen) { const [i, o] = x.split(':'), f = L.meet(ch), l = L.open(f, ch); l.i = +i; if (!asks[o as Order].test(L.words(f, l)[1])) wrong.add(`step ${+i + 1} lets ${o} through`) }
    check(!wrong.size, `   and each step lets through only what its words ask for${wrong.size ? ': ' + [...wrong].join('; ') : ''}`);
  }
  const say = (ch: number) => C[ch].steps.map((s, i) => { const f = L.meet(ch), l = L.open(f, ch); l.i = i; return s.a + ' ' + L.words(f, l)[1] }).join('\n'), all = C.map((_, i) => say(i)).join('\n'), page = readFileSync('src/components/howdah/duel/duelPage.js', 'utf8'), view = readFileSync('src/components/howdah/duel/duelView.js', 'utf8'), from = (k: F.AttackId) => F.ATTACKS[k].from, T = F.LOOKOUTS.thrip;
  { const lies: string[] = []; for (const dt of [1 / 144, 1 / 60, 1 / 30, .05, .12]) for (let s = 0; s < 40; s++) { const f = F.make('thrip'); f.calm = true; Object.assign(f.foe, { mode: 'wind', kind: 'ram', mt: 2 + s * .013, called: true }); f.gap = 5; const at = .2 + s * .045; while (F.blowIn(f) > at) F.step(f, dt); const lit = F.blowIn(f) <= F.N.late; F.toggle(f, F.LEG); while (!f.guarded && f.foe.mode !== 'reel') F.step(f, dt); if (!!f.caught !== lit) lies.push(`${at.toFixed(2)} s at ${Math.round(1 / dt)} frames`) } check(!lies.length, `a valve shut while the line flares always catches the blow, at any speed${lies.length ? ': not ' + lies[0] : ''}`) }
  check(from('ram') === F.LEG && /A ram comes from its leg/.test(all) && from('bite') === F.THROAT && from('spit') === F.LUNGS && from('rear') === F.GUT && /rams with the leg, bites with the throat, spits with the lungs and rears up on the gut/.test(all) && /Stop it three times running/.test(all) && F.N.patience === 3, 'the right organ is named for breaking each blow');
  check(T.run >= F.N.steady && !/shakes? (my|the) sight|sight shakes/.test(all), 'Thrip never claims a fast heart or a run shakes the sight, since Thrip holds it');
  check(F.CREW.every(n => view.includes(`['${n}',`)) && /toggle\('late',d>=0&&d<=Fight\.N\.late\)/.test(view) && /when the line under the shout flares/.test(page), 'names and the flaring line are the same in the words and on the page');
  // nothing is asked for, hinted at or thrown at anyone before it is taught
  const early: Record<F.Job, RegExp> = { heart: /[Dd]rag|heart up/, run: /Press R|press R/, crew: /Click a name|Click \w+’s name|Send |Shift|[Cc]all someone|Right-click|send someone/, fine: /heartbeat|flares/, aim: /Press Q|with Q/ }, bad2: string[] = [];
  C.forEach((c, ch) => {
    for (const j of c.hers) if (early[j].test(say(ch))) bad2.push(`lesson ${ch + 1} asks for ${j}`);
    if (c.hers.includes('run') && c.foe.order.includes('swipe')) bad2.push(`fight ${ch + 1} swipes before running is taught`);
    for (let s = 0; s < 8; s++) { const f = L.meet(ch, s); while (!f.over && f.t < 200) { F.step(f, .1); if (s % 2) F.fire(f); const a = F.advice(f); for (const j of c.hers) if (early[j].test(a)) bad2.push(`the hint in fight ${ch + 1} asks for ${j}: ${a}`) } if (c.hers.some(j => early[j].test(L.whyLost(f)))) bad2.push(`the tip after fight ${ch + 1}: ${L.whyLost(f)}`) }
    if (ch && c.hers.length !== C[ch - 1].hers.length - 1) bad2.push(`fight ${ch + 1} hands over more than one job`);
  });
  check(!bad2.length, `no lesson, hint, tip or blow asks for a job before its fight, and each fight adds one${bad2.length ? ': ' + bad2[0] : ''}`);
  check(!L.meet(5).hers.length && !F.make('corvin').hers.length && !F.make().gale, 'by the last fight every job is the player’s, and an ordinary fight holds nothing back');
}
if (part !== 'steps') {
  // what a beginner has been taught by each fight, and the job that is new in it
  const KNOWS: Skill[][] = [['guard', 'reopen', 'shoot', 'wait'], ['heart', 'calm', 'breath'], ['run', 'flee'], ['mend', 'load', 'crop', 'wake', 'stations'], ['beat', 'late'], ['mark', 'read']], ALL: Skill[] = [...KNOWS.flat()];
  const slow: Player = { ...PLAYERS.newcomer!, hands: 1.6, react: 1.6, miss: .3, look: 4, notices: .4, beat: .3, tries: 0 }, n = 40;
  // slower and more muddled than any of them, as a real first try often is
  const lost: Player = { hands: 2.2, react: 2.2, miss: .45, mixUp: .2, look: 6, notices: .3, beat: .3, tries: 0, patience: .6, late: 0, off: .5, reopen: 6 };
  // HOWDAH_FIGHT=4 plays only that one
  for (let ch = 0; ch < C.length; ch++) { if (process.env.HOWDAH_FIGHT && +process.env.HOWDAH_FIGHT !== ch + 1) continue;
    const known = KNOWS.slice(0, ch + 1).flat(), go = (p: Player | null, can: Skill[]) => { let w = 0, t = 0; const why: Record<string, number> = {}; for (let s = 1; s <= n; s++) { const f = play(p, { look: 'thrip', marks: ch === 5 && can.includes('mark') ? [[F.LEG], [F.GUT, F.THROAT], [F.LUNGS, F.HEART]][s % 3] : undefined, duel: L.meet(ch, s % 12), without: ALL.filter(x => !can.includes(x)) }, s); w += +f.won; t += f.t / n; if (!f.won) why[f.over || 'endless'] = (why[f.over || 'endless'] || 0) + 1 } return { w: Math.round(w / n * 100), t: Math.round(t), why } };
    const a = go(PLAYERS.newcomer, known), b = go(slow, known), c = go(PLAYERS.newcomer, KNOWS.slice(0, ch).flat()), d = go(null, []), e = go(lost, known);
    const last = ch >= 4; check(d.w === 0 && a.w >= 80 && b.w >= 60 && e.w >= (last ? 25 : 40) && (last || c.w <= a.w - 30) && a.t <= (last ? 160 : 110), `${ch + 1}. ${C[ch].name}: won by ${a.w}% of newcomers in ${a.t} s and ${b.w}% of very slow ones, ${e.w}% of the lost; ${c.w}% without the new job, ${d.w}% doing nothing ${JSON.stringify(a.why)}`);
  }
}
process.exit(bad ? 1 : 0);
