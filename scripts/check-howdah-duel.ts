// The Howdah duel (?howdah): checks the lookouts and the sprint, then plays whole fights with five kinds of player.
// npx tsx scripts/check-howdah-duel.ts [fights each] [asleep|newcomer|careless|expert|runner]
// Name a player to play only theirs; the five can run side by side.
import * as F from '../src/utils/howdah/duel/duelRules';
import type { Duel, LookoutId } from '../src/utils/howdah/duel/duelRules';

// numbers can be tried without touching the rules: HOWDAH_TUNE='{"foeTop":13}'
if (process.env.HOWDAH_TUNE) Object.assign(F.N, JSON.parse(process.env.HOWDAH_TUNE));
const n = +process.argv[2] || 100, dt = 1 / 30; let bad = 0, sd = 1;
const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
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
const blow = (id: LookoutId, kind: F.AttackId, react: number, how: 'run' | 'none') => { const f = F.make(id); f.foe.mode = 'wind'; f.foe.kind = kind; f.foe.mt = F.N.wind; let since = -1; run(f, F.N.wind + 1, () => { if (f.foe.called && since < 0) since = 0; if (since >= 0 && (since += dt) >= react && how === 'run' && !f.sprint && f.foe.mode === 'wind') F.sprint(f, true) }); return f };
for (const id of ['thrip', 'corvin'] as LookoutId[]) {
  let late = 0; for (let r = 0; r < 2.5; r += .05) if (blow(id, 'swipe', r, 'run').outrun) late = r;
  check(late >= (id === 'thrip' ? 1.0 : .5), `${id}: a sprint begun up to ${late.toFixed(2)} s after the shout outruns a blow`);
  check(blow(id, 'swipe', 0, 'none').blind > 0, `${id}: standing her ground costs the lookout`);
  check(blow(id, 'spit', 0, 'run').struck === 1, `${id}: spit is not outrun`);
}
{ const f = F.make(); f.calm = true; F.sprint(f, true); let t = 0; while (f.sprint) { F.step(f, dt); t += dt } check(Math.abs(t - F.N.sprintFor) < .2, `a full breath lasts ${t.toFixed(1)} s`); check(F.sprint(f, true) !== '', 'and she cannot go straight off again'); }
{ const f = F.make(); f.calm = true; f.st[F.LEG] = 2; F.sprint(f, true); run(f, 1.5); check(!f.sprint && f.spent > 0, 'a torn leg gives out') }

// ---- whole fights ----------------------------------------------------------
interface Player { react: number; guard: number; beat: number; wait: number; crew: number; slow: number; reopen: number; runs: number; spam?: boolean }
const PLAYERS: Record<string, Player | null> = {
  asleep: null,
  newcomer: { react: 1.9, guard: .45, beat: .2, wait: .5, crew: 3.5, slow: 1.6, reopen: 4, runs: .3 },
  careless: { react: 1.1, guard: .72, beat: .4, wait: .8, crew: 1.8, slow: .7, reopen: 2, runs: .6 },
  expert: { react: .6, guard: .96, beat: .85, wait: 1, crew: .6, slow: .25, reopen: .4, runs: .95 },
  // never guards, only runs: quick as the expert, but it must be hit far more often
  runner: { react: .6, guard: 0, beat: .4, wait: .8, crew: 1.8, slow: .7, reopen: 2, runs: 1, spam: true },
};
// the first foe is an opener: anyone paying attention should beat it
const BAND: Record<string, [number, number]> = { asleep: [0, 0], newcomer: [30, 65], careless: [75, 100], expert: [90, 100], runner: [0, 100] };
function play(who: string, look: LookoutId, seed: number, target: number) {
  sd = seed * 7919 + 13; const f = F.make(look, seed % 12), p = PLAYERS[who], go: ({ to: number; t: number } | null)[] = f.crew.map(() => null);
  let guard: { i: number; t: number; run: boolean } | null = null, think = 0, held = 0, last = -1, patience = true, open: { i: number; t: number }[] = [];
  const send = (i: number, to: number) => { const c = f.crew[i]; if (go[i] || c.at === to || c.daze > 0 || c.at >= 0 && f.shut[c.at] || f.shut[to]) return; c.at = -1; go[i] = { to, t: (3 + rnd() * 2.5) * (c.job === 'drover' ? .7 : 1) } };
  if (target && p) F.setMark(f, target);
  while (!f.over && f.t < 600) {
    f.events.length = 0; go.forEach((g, i) => { if (g && (g.t -= dt) <= 0 && !f.shut[g.to]) { f.crew[i].at = g.to; go[i] = null } });
    if (p) {
      const e = f.foe;
      if (F.blowIn(f) >= 0 && last !== f.turn) {
        last = f.turn; const a = F.ATTACKS[e.kind], i = a.hits, run = a.near && (p.spam || i === F.SPINE);
        if (run ? rnd() < p.runs : i && rnd() < p.guard) guard = { i, t: p.react, run };
      }
      if (guard && (guard.t -= dt) <= 0) { if (guard.run) F.sprint(f, true); else { if (!f.shut[guard.i]) F.toggle(f, guard.i); open.push({ i: guard.i, t: 3.6 + p.reopen }) } guard = null }
      if (f.sprint && (F.blowIn(f) < 0 && f.ash > 60 || f.breath < .06)) F.sprint(f, false);
      for (const o of open) if ((o.t -= dt) <= 0 && f.shut[o.i]) F.toggle(f, o.i); open = open.filter(o => o.t > 0);
      if ((think -= dt) <= 0) {
        think = p.crew; const w = f.st.map((s, i) => [s, i]).filter(x => x[0]).sort((a, b) => b[0] - a[0]);
        if (f.blind > 4) send(3, 0); else if (f.crew[3].at === 0) send(3, 4);
        if (w[0]) send(1, w[0][1]); else send(1, 6); if (w[1] && f.blind <= 0) send(3, w[1][1]); send(2, 5); if (f.blood < .75) send(0, 2); else if (f.blood > .92) send(0, 5);
        for (let i = 0; i < 4; i++) if (f.crew[i].at === 3 && !f.st[3]) send(i, 4);
        if (f.ash < 40 && f.breath > .7 && F.blowIn(f) < 0 && rnd() < p.runs) F.sprint(f, true);
        const want = f.ash < 35 ? 116 : f.ash < 60 ? 98 : f.ash < 80 ? 84 : who === 'newcomer' ? 72 : 66; f.bpm += Math.sign(want - f.bpm) * Math.min(18, Math.abs(want - f.bpm));
      }
      // no help with the aim: some wait for the lookout to steady, some just press the button
      if (!F.whyNot(f)) { if (!held) patience = rnd() < p.wait; if ((f.lined || !patience) && (held += dt) > p.slow && (!f.look.fires || rnd() < p.beat * .1)) { F.fire(f, rnd() < p.beat); held = 0 } } else held = 0;
    }
    F.step(f, dt);
  }
  return f;
}
console.log('\nplayer     lookout  mark    wins  time  taken  held  outrun  shots  on the mark');
for (const who in PLAYERS) {
  if (process.argv[3] && process.argv[3] !== who) continue;
  let won = 0, games = 0, taken = 0;
  for (const look of ['thrip', 'corvin'] as LookoutId[]) for (const target of who === 'asleep' ? [0] : [0, F.HEART, F.LEG]) {
    const s = { w: 0, t: 0, st: 0, g: 0, o: 0, sh: 0, on: 0 }, why: Record<string, number> = {};
    for (let i = 1; i <= n; i++) { const f = play(who, look, i, target); s.w += +f.won; s.t += f.t; s.st += f.struck; s.g += f.guarded; s.o += f.outrun; s.sh += f.shots; s.on += f.onMark; const k = f.over.split(' ').slice(-2).join(' ') || 'unfinished'; why[k] = (why[k] || 0) + 1 }
    won += s.w; games += n; taken += s.st; const a = (x: number) => (x / n).toFixed(1).padStart(5);
    console.log(who.padEnd(10), look.padEnd(8), (target ? F.NAME[target] : 'theirs').padEnd(7), `${Math.round(100 * s.w / n)}%`.padStart(4), `${Math.round(s.t / n)}s`.padStart(5), a(s.st), a(s.g), ' ' + a(s.o), ' ' + a(s.sh), `  ${Math.round(100 * s.on / Math.max(1, s.sh))}%`, JSON.stringify(why));
  }
  const w = 100 * won / games, [lo, hi] = BAND[who]; check(w >= lo && w <= hi, `${who} wins ${w.toFixed(0)}% (${lo} to ${hi})`);
  if (who === 'expert') check(taken / games < .5, `the expert is hit ${(taken / games).toFixed(1)} times a fight (under 0.5)`);
  if (who === 'runner') check(taken / games > 1.5, `the runner is hit ${(taken / games).toFixed(1)} times a fight (over 1.5)`);
}
process.exit(bad ? 1 : 0);
