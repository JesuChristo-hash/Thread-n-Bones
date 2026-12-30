// The Howdah lesson. On rails until the last step: each step lets through only the orders it asks for, sets up what it needs,
// and sets it up again if it goes wrong, so it cannot be lost, skipped by accident or stuck. Then a real fight begins.
// Pure, like the rules: scripts/check-howdah-duel.ts plays it with an obedient pupil and with ones who press everything.
import {
  CROP, GUT, HEART, LEG, LUNGS, N, SPINE, blowIn, crewName, make,
  type AttackId, type Duel,
} from './duelRules';

/** Everything a player can do, as the page asks before doing it. `n` is an organ, or for `pick` one of the crew. */
export type Order = 'heart' | 'fire' | 'run' | 'mark' | 'aim' | 'shut' | 'pick' | 'send';
export interface Lesson {
  i: number; since: number; frozen: boolean; over: boolean;
  /** Counters as they stood when the step began, how often it was tried, and what went wrong last. */
  base: number; caught: number; shots: number; hard: number; tries: number; note: string;
  /** The page sets this when time has been stopped. */
  stopped: boolean;
}
interface Step {
  a: string; b: string | ((f: Duel, l: Lesson) => string);
  /** What to light: an organ, the lens, one of the crew (`crew1`), a button, or a place on the picture. */
  on: number | string | number[] | ((f: Duel, l: Lesson) => number | string | number[]);
  /** '' lets the order through; anything else is why not. Left out, nothing gets through. */
  may?: (f: Duel, o: Order, n: number, l: Lesson) => string;
  at?: (f: Duel, l: Lesson) => void;
  tick?: (f: Duel, l: Lesson, dt: number) => void;
  freeze?: (f: Duel, l: Lesson) => boolean;
  /** Left out, the step waits for Go on. */
  done?: (f: Duel, l: Lesson) => boolean;
}

const NO = 'no';
/** Set the foe gathering for a blow, close enough to land it, with nothing in the way of the lesson. */
const gather = (f: Duel, kind: AttackId) => {
  f.shot = null; f.sprint = false; f.surge = 0; f.breath = 1; f.spent = 0; f.blind = 0; f.gap = 8; f.shut.fill(false); f.shutFor.fill(0); f.st.fill(0);
  for (const c of f.crew) c.daze = 0;
  Object.assign(f.foe, { mode: 'wind', kind, mt: f.foe.is.wind, called: false });
};
const quiet = (f: Duel) => { if (f.foe.mode !== 'run') { f.foe.mode = 'run'; f.foe.called = false } f.call = null };
/** Fill the gut quickly, so nobody waits for the next try. */
const refill = (f: Duel, dt: number) => { if (!f.shot) f.load = Math.min(1, f.load + dt * .6) };
const picks = (who: number, to: number) => (_: Duel, o: Order, n: number) => o === 'pick' && n === who || o === 'send' && n === to ? '' : NO;
const sent = (f: Duel, who: number, to: number) => f.crew[who].to === to;
const steadyShot = (f: Duel, o: Order) => o !== 'fire' ? NO : f.shot ? NO : f.lined ? '' : 'Not yet. Wait for the marks to close in and glow.';
const flares = (f: Duel) => { const d = blowIn(f); return d >= 0 && d <= N.late };

export const STEPS: Step[] = [
  { a: 'I’m Thrip. You’re inside her, so you can’t see a thing. I can.', b: 'This lens is what I see. That’s the beast hunting us.', on: 'lens' },
  { a: 'Behind us is the ash. It never stops, it only gets faster, and if it catches her we all die.', b: 'It creeps in from the left as it gains on you.', on: [120, 560, 150] },
  { a: 'Her heart sets her pace. Beat faster, and we pull away from the ash.', b: 'Drag the heart up past 100.', on: HEART,
    at: f => { f.bpm = Math.min(f.bpm, 72) }, may: (_, o) => o === 'heart' ? '' : NO, done: f => f.bpm > 100 },
  { a: 'But a fast heart bleeds more, its beat is harder to hit, and too fast for too long tears it.', b: 'Drag it back down below 80.', on: HEART,
    may: (_, o) => o === 'heart' ? '' : NO, done: f => f.bpm < 80 },
  { a: 'The gut is our gun. It fills with her own blood, and has to be full before we can fire.', b: 'Click Pell’s name, then click the gut.', on: 'crew2>5',
    at: f => { f.load = Math.min(f.load, .3) }, tick: f => { f.load = Math.min(f.load, .5) }, may: picks(2, GUT), done: f => sent(f, 2, GUT) },
  { a: 'There Pell goes. The crew ride her blood, out through the heart and on. Two pairs of hands are plenty in there.', b: 'Wait for the gut to fill. It glows as it does.', on: GUT,
    tick: (f, _, dt) => { if (f.crew[2].at === GUT) refill(f, dt * .6); else f.load = Math.min(f.load, .7) }, done: f => f.load >= 1 },
  { a: 'Loaded! Watch the marks in the lens. They close in as I steady, and glow when a shot will land.', b: 'When they glow, press F, or click Fire.', on: f => f.lined ? 'fire' : 'lens',
    at: f => { f.foe.hurt.fill(0); f.foe.st.fill(0); f.foe.tears.length = 0 }, tick: (f, _, dt) => refill(f, dt), may: steadyShot, done: f => f.foe.tears.length > 0 },
  { a: 'That tore its hide open. Now every shot through the hole goes deep, and deeper still on a heartbeat.', b: (_, l) => l.note || 'Press F right on her heartbeat. The marks flare with it.', on: 'lens',
    at: (f, l) => { l.base = f.shots }, may: steadyShot, tick: (f, l, dt) => { refill(f, dt); beats(f, l) }, done: (f, l) => !f.shot && (f.shots > l.base && l.note === '' || l.tries > 3) },
  { a: 'Now it hits back. Its head goes down when it means to ram our leg. A shut organ can’t be hurt.', b: 'Wait until the line under my shout flares, then click the leg.', on: LEG,
    at: (f, l) => { gather(f, 'ram'); l.base = f.caught }, tick: (f, l) => { if (f.foe.mode === 'reel' && f.caught <= l.base || f.foe.mode === 'run') gather(f, 'ram') },
    may: (f, o, n) => o !== 'shut' || n !== LEG || f.shut[LEG] ? NO : flares(f) ? '' : 'Not yet. Wait until the line flares.',
    freeze: f => f.foe.mode === 'wind' && !f.shut[LEG] && f.foe.called && blowIn(f) <= N.late - .15, done: (f, l) => f.caught > l.base },
  { a: 'Caught it! Shut it late like that and the blow breaks: it reels, and a shot goes deep. Shut it early and it only holds.', b: 'But a shut organ gets no blood. Click the leg again to open it.', on: LEG,
    may: (f, o, n) => o === 'shut' && n === LEG && f.shut[LEG] ? '' : NO, done: f => !f.shut[LEG] },
  { a: 'Again, and this time I won’t hold it still for you. When it swells up it’s going to spit, and spit goes for the lungs.', on: LUNGS,
    b: (f, l) => f.guarded > l.base && f.shut[LUNGS] ? 'It held. Now open them again.' : l.note || 'Shut the lungs when the line flares.',
    at: (f, l) => { gather(f, 'spit'); l.base = f.guarded; l.caught = f.caught }, may: (f, o, n) => o === 'shut' && n === LUNGS && (blowIn(f) >= 0 || f.shut[LUNGS]) ? '' : NO,
    tick: (f, l) => {
      const e = f.foe; if (e.mode === 'wind' || e.mode === 'strike') return;
      if (f.guarded <= l.base) { l.tries++; l.note = l.tries < 3 ? 'It got through. Here it comes again: shut the lungs when the line flares.' : 'All right, I’ll hold it still. Shut the lungs when the line flares.'; gather(f, 'spit'); return }
      // held, but too soon to break it: worth another go, though never for ever
      if (f.caught <= l.caught && l.tries < 3) { l.tries++; l.note = 'Held, but too early to break it. Wait for the flare this time.'; gather(f, 'spit'); l.base = f.guarded }
    }, freeze: (f, l) => l.tries > 2 && f.guarded <= l.base && f.foe.mode === 'wind' && !f.shut[LUNGS] && f.foe.called && blowIn(f) <= N.late - .15, done: (f, l) => f.guarded > l.base && !f.shut[LUNGS] },
  { a: 'Now it’s coming for me. There’s nothing to shut up here, so get us out of its reach!', b: f => f.sprint ? 'Keep running!' : 'Press R to run.', on: 'run',
    at: (f, l) => { gather(f, 'swipe'); f.gap = 5; l.base = f.outrun },
    tick: (f, l) => { if (f.sprint) f.breath = Math.max(.4, f.breath); if (f.outrun <= l.base && (f.foe.mode === 'reel' || f.foe.mode === 'run')) { gather(f, 'swipe'); f.gap = 5 } },
    may: (f, o) => o === 'run' && !f.sprint ? '' : NO, freeze: f => f.foe.mode === 'wind' && f.foe.called && f.foe.mt < 2.5 && !f.sprint, done: (f, l) => f.outrun > l.base },
  { a: 'Clean past it! Running beats any blow but spit. It burns her breath, though, and the gut fills slower.', b: 'Press R again to ease off and let her breathe.', on: 'run',
    tick: f => { quiet(f); f.breath = Math.max(.4, f.breath) }, may: (f, o) => o === 'run' && f.sprint ? '' : NO, done: f => !f.sprint },
  { a: 'Here’s a better trick. A ram comes from its leg. Hit the leg on the beat while it gathers, and you break the blow.', b: (_, l) => l.note || 'I’m on its leg. Press F right on a heartbeat.', on: 'lens',
    at: (f, l) => { gather(f, 'ram'); f.foe.hurt.fill(0); f.foe.st.fill(0); f.mark = LEG; f.load = 1; f.settle = 1; l.base = f.broken; l.note = '' },
    may: steadyShot, tick: (f, l, dt) => {
      const e = f.foe; refill(f, dt);
      if (e.mode === 'wind') { e.mt = Math.max(e.called ? 1.4 : 0, e.mt); beats(f, l) } else if (f.broken <= l.base) gather(f, 'ram');
    }, done: (f, l) => f.broken > l.base || l.tries > 3 && !f.shot },
  { a: 'The throat stops a bite, the lungs stop spit, and when it rears up, the heart stops it.', b: 'So what I’m aiming at decides which blows you can break.', on: 'lens', at: quiet },
  { a: 'You won’t stop them all. That one got the lungs, and stunned Idda.', b: 'Click Wen’s name, then the lungs. Wen mends fastest.', on: 'crew1>4',
    at: f => { quiet(f); f.st[LUNGS] = 1; f.blood = Math.min(f.blood, .86); for (const c of f.crew) if (c.at === LUNGS) { c.daze = 14; c.k = 0 } f.events.push({ k: 'struck', i: LUNGS }) },
    may: picks(1, LUNGS), done: f => sent(f, 1, LUNGS) },
  { a: 'Anyone mends the organ they’re in. In a sound one they help it work: breath in the lungs, speed in the leg, a steadier beat in the heart.', b: 'Give Wen a moment.', on: LUNGS, done: f => !f.st[LUNGS] },
  { a: 'Wounds and shots both cost blood. Run low, and everything about her slows.', b: 'Click Osk’s name, then the crop, to make more.', on: 'crew0>2',
    at: f => { f.blood = Math.min(f.blood, .66) }, may: picks(0, CROP), done: f => sent(f, 0, CROP) },
  { a: 'You choose what I shoot at: its heart, its leg, its lungs or its throat.', b: 'Press Q until I’m on its lungs.', on: 'markb',
    at: f => { f.foe.hurt.fill(0); f.foe.st.fill(0); f.mark = LEG }, may: (_, o) => o === 'mark' ? '' : NO, done: f => f.mark === LUNGS },
  { a: 'A torn leg slows it, and the ash takes it. Torn lungs tire it. A torn throat can’t spit or bite. Stop the heart and it’s over.', b: 'You can also click the lens and aim yourself. Move away and I take over.', on: 'markb' },
  { a: 'That one hit the howdah. Thrip is out cold: no lens, no warnings, no shots.', b: 'Click Idda’s name, then the spine, to wake Thrip.', on: f => sent(f, 3, SPINE) ? SPINE : 'crew3>0',
    at: f => { quiet(f); f.crew[3].daze = 0; f.shut.fill(false); f.blind = N.blind; f.struck++; f.events.push({ k: 'blind' }) },
    tick: f => { if (f.crew[3].at !== SPINE) f.blind = Math.max(f.blind, N.blind * .6) }, may: picks(3, SPINE), done: f => f.blind <= 0 },
  { a: 'I’m up, I’m up. If it all comes too fast, stop time. You can still give orders.', b: (_, l) => l.stopped ? 'Press Space again to go on.' : 'Press Space.', on: 'pause', done: (_, l) => l.stopped },
  { a: 'That’s all I know. The next one is no lesson. Beat it, or it beats us.', b: 'I’ll still shout, and there’s always a hint at the bottom left.', on: 'lens' },
];
/** After a shot, say whether it was on the beat. A pupil who never finds it is let through after a few. */
function beats(f: Duel, l: Lesson) {
  if (f.shots === l.shots) return;
  if (f.hard > l.hard) l.note = ''; else { l.tries++; l.note = 'That was off the beat. Listen while the gut fills, and try again.' }
  l.shots = f.shots; l.hard = f.hard;
}

export const open = (f: Duel): Lesson => { f.calm = true; const l: Lesson = { i: -1, since: 0, frozen: false, over: false, base: 0, caught: 0, shots: 0, hard: 0, tries: 0, note: '', stopped: false }; next(f, l); return l };
/** Go on to the next step. After the last, `over` is set and the page starts the real fight. */
export function next(f: Duel, l: Lesson) {
  l.i++; l.since = 0; l.frozen = false; l.tries = 0; l.note = ''; l.stopped = false; l.shots = f.shots; l.hard = f.hard;
  if (l.i >= STEPS.length) { l.over = true; return }
  STEPS[l.i].at?.(f, l);
}
/** Whether an order may go through: '' if so, a word on why not, or 'no' for one this step has no use for. */
export const may = (f: Duel, l: Lesson | null, o: Order, n = -1): string => !l || l.over ? '' : STEPS[l.i].may?.(f, o, n, l) ?? NO;
export const waits = (l: Lesson): boolean => !STEPS[l.i].done;
/** Called every frame time is running, before the fight's own step. */
export function tick(f: Duel, l: Lesson, dt: number) {
  if (l.over) return;
  const s = STEPS[l.i]; l.since += dt; s.tick?.(f, l, dt); l.frozen = !!s.freeze?.(f, l);
  if (s.done && l.since > .25 && s.done(f, l)) next(f, l);
}
export const words = (f: Duel, l: Lesson): [string, string] => { const s = STEPS[l.i]; return [s.a, typeof s.b === 'function' ? s.b(f, l) : s.b] };
/** What to light now. `crew1>4` means the name first, then the organ once it is picked. */
export const lights = (f: Duel, l: Lesson, picked: number): number | string | number[] => {
  const on = STEPS[l.i].on, x = typeof on === 'function' ? on(f, l) : on, m = typeof x === 'string' && /^crew(\d)>(\d)$/.exec(x);
  return m ? picked === +m[1] ? +m[2] : `crew${m[1]}` : x;
};

/** The fight at the end of the lesson: the ordinary first fight with Thrip, no easier, with the crew wherever the lesson left them. */
export function theReins(f: Duel, start: number): Duel {
  const g = make('thrip', start);
  g.crew = f.crew.map(c => ({ ...c, daze: 0, k: 0 })); g.ph = f.ph; g.foe.rest = 6;
  return g;
}
/** What to try next time, from how it was lost. */
export function whyLost(f: Duel): string {
  if (/ash/.test(f.over)) return f.foe.st[HEART] + f.foe.st[LEG] > 1 ? 'You had it hurt. Watch the ash in the bottom row: beat faster when it nears 60, and run when it nears 40.' : 'The ash gains the whole time. Beat faster when it nears 60, run when it nears 40, and keep every shot coming.';
  if (/heart/.test(f.over)) return `Her heart tore from beating too fast. Above ${N.strainAt} it strains, so bring it down again once you’ve gained some ground.`;
  return f.crew.some(c => c.at === CROP) ? 'Shut what the shout names, and send someone to mend what gets hit: open wounds bleed the whole time.' : `Send ${crewName(0)} to the crop before her blood falls below ${Math.round(N.thin * 100)}%, and mend what gets hit.`;
}
