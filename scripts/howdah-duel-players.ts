// Players for the Howdah duel with the limits a person has: one pair of hands, late eyes, an unsteady sense of the beat.
// They see only what the page shows, and act only through the calls the page makes. Used by check-howdah-duel.ts.
import * as F from '../src/utils/howdah/duel/duelRules';
import type { Duel, FoeKind, LookoutId } from '../src/utils/howdah/duel/duelRules';

/** Things a player can be told never to do, to see what each is worth. */
export type Skill = 'guard' | 'run' | 'flee' | 'beat' | 'wait' | 'mark' | 'mend' | 'load' | 'crop' | 'wake' | 'heart' | 'calm' | 'late' | 'stations' | 'reopen' | 'shoot' | 'read' | 'breath';
export interface Player {
  /** Seconds one order keeps the hands busy. Sending crew takes two clicks, so half as long again. */
  hands: number;
  /** Seconds to take in a shout, on average, and how often one is missed or answered with the wrong organ. */
  react: number; miss: number; mixUp: number;
  /** Seconds between looks at everything that is not being shouted about, and how often a look finds a given thing that wants doing. */
  look: number; notices: number;
  /** How far off the beat they press, in seconds (one deviation), and how often they bother to wait for it. */
  beat: number; tries: number;
  /** How often they wait for a steady sight before firing. */
  patience: number;
  /** How often they hold a valve back to catch the blow, and how far off their timing is. */
  late: number; off: number;
  /** Seconds before they think of opening what they shut. */
  reopen: number;
  /** Gives every order with time stopped: busy hands no longer matter, but a shot then never lands on the beat. */
  pauses?: boolean;
}
export const PLAYERS: Record<string, Player | null> = {
  asleep: null,
  newcomer: { hands: 1.1, react: 1.15, miss: .22, mixUp: .10, look: 3.2, notices: .5, beat: .16, tries: .3, patience: .55, late: 0, off: .5, reopen: 3.5 },
  careless: { hands: .6, react: .75, miss: .12, mixUp: .03, look: 1.8, notices: .75, beat: .10, tries: .5, patience: .8, late: .3, off: .35, reopen: 1.8 },
  expert: { hands: .28, react: .42, miss: .02, mixUp: 0, look: .6, notices: 1, beat: .045, tries: 1, patience: 1, late: .9, off: .15, reopen: .4 },
  pauser: { hands: .28, react: .6, miss: .03, mixUp: 0, look: .8, notices: .95, beat: .045, tries: 0, patience: 1, late: .9, off: .1, reopen: .5, pauses: true },
};
export interface Plan {
  look: LookoutId; marks?: number[]; without?: Skill[]; foe?: FoeKind;
  /** A fight already set up, such as the one at the end of the lesson. */
  duel?: Duel;
  /** Where the suturer and the drover wait when nothing is hurt. */
  posts?: [number, number];
  /** Organs whose blows are let through, to see what the foe's plan does to someone who does not answer it. */
  unguarded?: number[];
  /** Something done over and over instead of, or on top of, playing properly. */
  trick?: 'runs from everything' | 'shuts everything' | 'keeps the leg and lungs shut' | 'races the heart' | 'idles the heart' | 'aims alone' | 'mashes fire' | 'crew all in the gut' | 'aims at anything';
}

export function play(p: Player | null, plan: Plan, seed: number, limit = 300): Duel {
  let sd = seed * 7919 + 13; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const bell = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
  const f = plan.duel || F.make(plan.look, seed % 12, plan.foe), dt = 1 / 30, can = (s: Skill) => !plan.without?.includes(s), trick = plan.trick;
  if (!p) { while (!f.over && f.t < limit) { f.events.length = 0; F.step(f, dt) } return f }
  let busy = 0, looked = 0, heard = -1, answer: { at: number; organ: number; run: boolean } | null = null, waiting = -1, willWait = true, onTheBeat = true, shutAt: number[] = Array(7).fill(-1), resolved = -1;
  // one order with one pair of hands: false if they are still busy with the last
  const order = (go: () => void, cost = 1) => { if (busy > 0) return false; go(); if (!p.pauses) busy = p.hands * cost * (.7 + .6 * rnd()); return true };
  const shut = (i: number, on: boolean) => { if (f.shut[i] !== on) { F.toggle(f, i); shutAt[i] = f.t } };
  const send = (i: number, to: number) => { const c = f.crew[i]; if (c.to === to || c.daze > 0 || c.go === 'seat' && f.shut[c.at]) return true; return order(() => F.send(f, i, to), 1.5) };
  // a call takes one press and finds its own hands; a post takes a name and a place
  const need = (to: number) => f.crew.some(c => c.to === to && c.daze <= 0) || F.best(f, to) < 0 || order(() => { F.summon(f, to) });
  const post = (i: number, to: number) => f.crew[i].post === to || f.crew[i].to !== f.crew[i].post || send(i, to);
  const goal = () => can('mark') ? plan.marks?.find(m => f.foe.st[m] < (m === F.HEART || m === F.LEG ? 3 : 2)) : undefined;
  let aimed = 0; { const g = goal(); if (g) F.setMark(f, g) }
  if (trick === 'aims alone') f.yours = true;
  while (!f.over && f.t < limit) {
    f.events.length = 0; busy -= dt; const e = f.foe, due = F.blowIn(f);
    // the shout: heard late, sometimes missed, sometimes muddled
    if (due >= 0 && heard !== f.turn) {
      heard = f.turn; const a = F.ATTACKS[e.kind];
      const run = a.near && (a.hits === F.SPINE || trick === 'runs from everything'), soon = p.react * (.7 + .6 * rnd()), hold = !run && can('late') && rnd() < p.late ? due - .62 + bell() * p.off : 0;
      if (rnd() > p.miss) answer = { at: f.t + Math.max(soon, hold), organ: rnd() < p.mixUp ? 1 + Math.floor(rnd() * 5) : a.hits, run };
    }
    if (due < 0 && resolved !== heard && (e.mode === 'reel' || e.mode === 'run')) { resolved = heard; answer = null }
    if (answer && f.t >= answer.at) {
      const a = answer;
      if (a.run) { if (!can('run') || F.whyNotSprint(f) || order(() => { F.sprint(f, true) })) answer = null }
      else if (a.organ === F.SPINE || plan.unguarded?.includes(a.organ) || !can('guard') || trick === 'runs from everything') answer = null;
      else if (trick === 'shuts everything') { if (order(() => { for (let i = 1; i < 6; i++) shut(i, true) }, 3)) answer = null }
      else if (order(() => shut(a.organ, true))) answer = null;
    }
    // over: ease off, and open up again
    if (f.sprint && (f.breath < .08 || due < 0 && (f.ash > 62 || f.breath < .3) && e.mode !== 'strike')) order(() => { F.sprint(f, false) });
    if (can('reopen') && due < 0 && e.mode !== 'strike') for (let i = 1; i < 6; i++) if (f.shut[i] && !(trick === 'keeps the leg and lungs shut' && (i === F.LEG || i === F.LUNGS) && f.shutFor[i] < F.N.numbAt - 1) && f.t - shutAt[i] > p.reopen + .8) { order(() => shut(i, false)); break }
    if (trick === 'keeps the leg and lungs shut') for (const i of [F.LEG, F.LUNGS]) if (!f.shut[i] && f.shutFor[i] <= 0) order(() => shut(i, true));
    // the shot
    if (can('shoot') && !F.whyNot(f)) {
      if (waiting < 0) { waiting = f.t; willWait = can('wait') && trick !== 'mashes fire' && rnd() < p.patience; onTheBeat = can('beat') && trick !== 'mashes fire' && rnd() < p.tries }
      if (f.lined || !willWait || f.t - waiting > 14) {
        // aim for the next beat, and miss it by as much as their hands do
        if (onTheBeat && !p.pauses) { const d = F.toBeat(f); if (busy <= 0 && Math.abs(d) < dt) { const off = Math.abs(bell() * p.beat); order(() => F.fire(f, F.beating(f) && off <= F.beatWindow(f))) } }
        else if (!f.look.fires || !willWait) order(() => F.fire(f, p.pauses ? false : F.onBeat(f)));
      }
    } else waiting = -1;
    // everything that is not shouted, one thing at a time, worst first
    if (f.t >= looked && busy <= 0) {
      looked = f.t + p.look * (.7 + .6 * rnd()); const hurt = f.st.map((s, i) => [s, i]).filter(x => x[0]).sort((a, b) => b[0] - a[0] || (b[1] === F.HEART ? 1 : -1)).map(x => x[1]);
      const jobs: (() => boolean)[] = [], idle = trick === 'crew all in the gut';
      if (f.blind > 3.5 && can('wake')) jobs.push(() => need(0));
      const aiming = can('calm') && f.load > .7 && !f.shot && f.ash > 30 && f.look.run < F.N.steady ? 88 : 150;
      const want = Math.min(aiming, trick === 'races the heart' ? 150 : trick === 'idles the heart' ? 46 : !can('heart') ? f.want : f.strain > .3 ? F.strainLine(f) - 4 : can('breath') && f.breath < F.N.short + .1 && !f.sprint && f.ash > 25 ? F.evenBeat(f) - 12 : f.ash < 35 ? 116 : f.ash < 60 ? 104 : f.ash < 80 ? 92 : 78);
      if (Math.abs(want - f.want) > 7) jobs.push(() => order(() => { F.push(f, f.want + Math.sign(want - f.want) * Math.min(26, Math.abs(want - f.want))) }));
      if (can('flee') && f.ash < 40 && f.breath > .7 && due < 0 && !f.sprint) jobs.push(() => order(() => { F.sprint(f, true) }));
      if (can('mend') && !idle) { for (const h of hurt.slice(0, 2)) jobs.push(() => need(h)) }
      // someone who listens to what it is after gets the crop going before the blood runs low
      if (f.blood < (can('read') && f.foe.plan === 'blood' ? .8 : .62) && can('crop') && !idle) jobs.push(() => need(F.CROP));
      if (can('load')) jobs.push(() => post(2, F.GUT));
      if (idle) jobs.push(() => post(1, F.GUT), () => post(3, F.GUT));
      else for (const c of [1, 3]) if (can('stations')) jobs.push(() => post(c, (plan.posts || [can('read') && f.foe.plan === 'ash' ? F.LEG : F.HEART, F.LUNGS])[c === 1 ? 0 : 1]));
      for (const j of jobs) { if (rnd() > p.notices) continue; if (busy > 0) { looked = f.t + busy; break } j() }
      if (trick === 'aims at anything' && aimed !== f.shots) { aimed = f.shots; const live = F.MARKS.filter(m => f.foe.st[m] < 3 && m !== f.mark); F.setMark(f, live[Math.floor(rnd() * live.length)]) }
      const g = goal(); if (g && f.mark !== g && !f.yours) order(() => F.setMark(f, g));
    }
    F.step(f, dt);
  }
  return f;
}
