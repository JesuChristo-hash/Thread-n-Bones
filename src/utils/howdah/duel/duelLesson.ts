// Learning the Howdah: five short fights, each handing over one more job. What is not the player's yet runs itself (`hers`).
// Before each fight come a few steps on rails, about the new job only: each step lets through only the orders it asks for, sets up
// what it needs, and sets it up again if it goes wrong, so it cannot be lost, skipped by accident or stuck. Then the fight is real.
// Pure, like the rules: scripts/check-howdah-lesson.ts plays it all with pupils of every kind.
import {
  CROP, GUT, HEART, LEG, LUNGS, N, SPINE, blowIn, crewName, make,
  PUPS, mine, centre,
  type AttackId, type Duel, type FoeKind, type Job,
} from './duelRules';

/** Everything a player can do, as the page asks before doing it. `n` is an organ, or for `pick` one of the crew. */
export type Order = 'heart' | 'fire' | 'run' | 'mark' | 'aim' | 'shut' | 'pick' | 'send';
export interface Lesson {
  /** Which fight, and which of its steps. */
  ch: number; i: number; since: number; frozen: boolean; over: boolean;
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

export interface Chapter { name: string; job: string; hers: Job[]; foe: FoeKind;
  /** How far behind the ash begins, so that the new job is needed soon, and how much faster than usual it comes. */
  ash: number; gale?: number; steps: Step[] }
export const CHAPTERS: Chapter[] = [
  { name: 'Shut and shoot', job: 'Shut what the lookout shouts, and fire. She does the rest.', hers: ['heart', 'run', 'crew', 'fine'], foe: PUPS[0], ash: 100, steps: [
    { a: 'I’m Thrip. You’re inside her, so you can’t see out. I can.', b: 'This lens is what I see. That’s the beast hunting us.', on: 'lens' },
    { a: 'Her gut is our gun, and the crew load it. I aim. The marks close in on the beast, then glow.', b: 'When the marks glow, press F, or click Fire.', on: f => f.lined ? 'fire' : 'lens',
      at: f => { f.foe.hurt.fill(0); f.foe.st.fill(0); f.foe.tears.length = 0; f.load = Math.max(f.load, .8) }, tick: (f, _, dt) => refill(f, dt), may: steadyShot, done: f => f.foe.tears.length > 0 },
    { a: 'Hit! Now it hits back. Its head goes down when it means to ram our leg, and a shut organ can’t be hurt.', b: 'Click her leg to shut it.', on: LEG,
      at: (f, l) => { gather(f, 'ram'); l.base = f.guarded }, tick: (f, l) => { if (f.guarded <= l.base && (f.foe.mode === 'reel' || f.foe.mode === 'run')) gather(f, 'ram') },
      may: (f, o, n) => o === 'shut' && n === LEG && !f.shut[LEG] ? f.foe.called ? '' : 'Wait for my shout.' : NO,
      freeze: f => f.foe.mode === 'wind' && !f.shut[LEG] && f.foe.called && blowIn(f) <= N.late, done: (f, l) => f.guarded > l.base },
    { a: 'It bounced right off! But a shut organ gets no blood, so never leave it shut.', b: 'Click the leg again to open it.', on: LEG,
      may: (f, o, n) => o === 'shut' && n === LEG && f.shut[LEG] ? '' : NO, done: f => !f.shut[LEG] },
    { a: 'Now on your own. I shout the organ, you shut it, and you open it once the blow has landed.', on: LUNGS,
      b: (f, l) => f.guarded > l.base ? 'It held. Now open the lungs again.' : f.shut[LUNGS] ? 'Good. Keep them shut until it lands.' : l.note || 'It’s going to spit at the lungs. Click them to shut them.',
      at: (f, l) => { gather(f, 'spit'); l.base = f.guarded }, may: (f, o, n, l) => o !== 'shut' || n !== LUNGS ? NO : f.shut[LUNGS] ? f.guarded > l.base ? '' : 'Keep them shut until it lands.' : blowIn(f) >= 0 ? '' : 'Wait for my shout.',
      tick: (f, l) => { if (f.guarded <= l.base && (f.foe.mode === 'reel' || f.foe.mode === 'run')) { l.tries++; l.note = l.tries < 3 ? 'It got through. Here it comes again. Click the lungs.' : 'All right, I’ll hold it still. Click the lungs.'; gather(f, 'spit') } },
      freeze: (f, l) => l.tries > 2 && f.guarded <= l.base && f.foe.mode === 'wind' && !f.shut[LUNGS] && f.foe.called && blowIn(f) <= N.late, done: (f, l) => f.guarded > l.base && !f.shut[LUNGS] },
    { a: 'Behind us is the ash. If it catches her, we die. Keep hitting the beast’s leg, and the ash catches it first.', b: 'It creeps in from the left. The bottom row says how far off it is.', on: 'asho' },
    { a: 'That’s your whole job: shut what I shout, open it again, and fire when the marks glow.', b: 'This one is real, so you can lose. Press Space any time to stop and think.', on: 'lens', at: quiet },
  ] },
  { name: 'The heart', job: 'Now her heartbeat is yours too. It sets her pace.', hers: ['run', 'crew', 'fine'], foe: PUPS[1], ash: 50, steps: [
    { a: 'Her heart is yours now. The faster it beats, the faster she runs from the ash.', b: 'Drag the heart up past 110.', on: HEART,
      at: f => { f.bpm = Math.min(f.bpm, 88) }, may: (_, o) => o === 'heart' ? '' : NO, done: f => f.bpm > 110 },
    { a: `Feel that? But wounds bleed quicker, and above ${N.strainAt} it starts to tear itself.`, b: 'Drag it back down below 95.', on: HEART,
      may: (_, o) => o === 'heart' ? '' : NO, done: f => f.bpm < 95 },
    { a: 'When the ash is under 60, beat faster. When you’ve gained some ground, ease back to about 90.', b: 'It’s already close. The rest is as before: shut, open, fire. This one is real.', on: 'asho' },
  ] },
  { name: 'Running', job: 'Now you can make her run, from the ash and from blows.', hers: ['crew', 'fine'], foe: PUPS[2], ash: 65, gale: 2.2, steps: [
    { a: 'Now it’s coming for me! There’s nothing to shut up here, so get us out of its reach!', b: f => f.sprint ? 'Keep running!' : 'Press R to run.', on: 'run',
      at: (f, l) => { gather(f, 'swipe'); f.gap = 5; l.base = f.outrun },
      tick: (f, l) => { if (f.sprint) f.breath = Math.max(.4, f.breath); if (f.outrun <= l.base && (f.foe.mode === 'reel' || f.foe.mode === 'run')) { gather(f, 'swipe'); f.gap = 5 } },
      may: (f, o) => o !== 'run' || f.sprint ? NO : f.foe.called ? '' : 'Wait for my shout.', freeze: f => f.foe.mode === 'wind' && f.foe.called && f.foe.mt < 2.5 && !f.sprint, done: (f, l) => f.outrun > l.base },
    { a: 'Clean past it! But running burns her breath, and the gut fills slower.', b: 'Press R again to ease off and let her breathe.', on: 'run',
      tick: f => { quiet(f); f.breath = Math.max(.4, f.breath) }, may: (f, o) => o === 'run' && f.sprint ? '' : NO, done: f => !f.sprint },
    { a: 'Run when I shout that it’s coming for me, or when the ash is under 45. Then ease off.', b: 'The ash is quicker here than her heart alone can manage. This one is real.', on: 'breatho', at: quiet },
  ] },
  { name: 'The crew', job: 'Now the crew take orders from you: loading, mending, making blood.', hers: ['fine'], foe: PUPS[3], ash: 90, steps: [
    { a: 'The crew have looked after themselves till now. From here, they wait for you. Pell loads the gut fastest.', b: 'Click Pell’s name, then click the gut.', on: 'crew2>5',
      at: f => { f.load = Math.min(f.load, .3) }, tick: f => { f.load = Math.min(f.load, .5) }, may: picks(2, GUT), done: f => sent(f, 2, GUT) },
    { a: 'You won’t stop every blow. That one got the lungs, and stunned Idda.', b: 'Click Wen’s name, then the lungs. Wen mends fastest.', on: 'crew1>4',
      at: f => { quiet(f); f.st[LUNGS] = 1; f.blood = Math.min(f.blood, .86); for (const c of f.crew) if (c.at === LUNGS) { c.daze = 14; c.k = 0 } f.events.push({ k: 'struck', i: LUNGS }) },
      may: picks(1, LUNGS), done: f => sent(f, 1, LUNGS) },
    { a: 'Anyone mends the organ they’re in.', b: 'Give Wen a moment.', on: LUNGS, done: f => !f.st[LUNGS] },
    { a: 'Wounds and shots both cost blood. Run low, and everything about her slows.', b: 'Click Osk’s name, then the crop, to make more.', on: 'crew0>2',
      at: f => { f.blood = Math.min(f.blood, .66) }, may: picks(0, CROP), done: f => sent(f, 0, CROP) },
    { a: 'That one hit the howdah. Thrip is out cold: no lens, no warnings, no shots.', b: 'Click Idda’s name, then the spine, to wake Thrip.', on: f => sent(f, 3, SPINE) ? SPINE : 'crew3>0',
      at: f => { quiet(f); f.crew[3].daze = 0; f.shut.fill(false); f.blind = N.blind; f.struck++; f.events.push({ k: 'blind' }) },
      tick: f => { if (f.crew[3].at !== SPINE) f.blind = Math.max(f.blind, N.blind * .6) }, may: picks(3, SPINE), done: f => f.blind <= 0 },
    { a: 'I’m up, I’m up. So: Pell loads, Wen mends, Osk makes blood, and Idda wakes me.', b: 'They stay where you put them. This one is real.', on: 'crew2' },
  ] },
  { name: 'Timing and aim', job: 'The tricks that turn a close fight. After this you know it all.', hers: [], foe: PUPS[4], ash: N.start, steps: [
    { a: 'You can win without what comes next. You’ll win better with it. A shot on her heartbeat goes deeper.', b: (_, l) => l.note || 'Press F right on her heartbeat. The marks flare with it.', on: 'lens',
      at: (f, l) => { l.base = f.shots; f.load = 1; if (!f.foe.tears.length) f.foe.tears.push({ ...centre(LEG), r: N.tear }) }, may: steadyShot, tick: (f, l, dt) => { refill(f, dt); beats(f, l) }, done: (f, l) => !f.shot && (f.shots > l.base && l.note === '' || l.tries > 3) },
    { a: 'Valves have a beat of their own. Shut one at the last moment and the blow breaks: the beast reels, wide open.', b: 'Wait until the line under my shout flares, then click the leg.', on: LEG,
      at: (f, l) => { gather(f, 'ram'); l.base = f.caught }, tick: (f, l) => { if (f.foe.mode === 'reel' && f.caught <= l.base || f.foe.mode === 'run') gather(f, 'ram') },
      may: (f, o, n) => o !== 'shut' || n !== LEG || f.shut[LEG] ? NO : flares(f) ? '' : 'Not yet. Wait until the line flares.',
      freeze: f => f.foe.mode === 'wind' && !f.shut[LEG] && f.foe.called && blowIn(f) <= N.late - .15, done: (f, l) => f.caught > l.base },
    { a: 'Caught it! Shut it early and it only holds, which is fine too.', b: 'Click the leg again to open it.', on: LEG,
      may: (f, o, n) => o === 'shut' && n === LEG && f.shut[LEG] ? '' : NO, done: f => !f.shut[LEG] },
    { a: 'Best of all, stop a blow before it falls. A ram comes from its leg, so hit the leg on the beat while it gathers.', b: (_, l) => l.note || 'I’m on its leg. Press F right on a heartbeat.', on: 'lens',
      at: (f, l) => { gather(f, 'ram'); f.foe.hurt.fill(0); f.foe.st.fill(0); f.mark = LEG; f.load = 1; f.settle = 1; l.base = f.broken; l.note = '' },
      may: steadyShot, tick: (f, l, dt) => {
        const e = f.foe; refill(f, dt);
        if (e.mode === 'wind') { e.mt = Math.max(e.called ? 1.4 : 0, e.mt); beats(f, l) } else if (f.broken <= l.base) gather(f, 'ram');
      }, done: (f, l) => f.broken > l.base || l.tries > 3 && !f.shot },
    { a: 'The throat stops a bite, the lungs stop spit, and when it rears up, the heart stops it. You choose what I shoot at.', b: 'Press Q until I’m on its lungs.', on: 'markb',
      at: f => { quiet(f); f.foe.hurt.fill(0); f.foe.st.fill(0); f.mark = LEG }, may: (_, o) => o === 'mark' ? '' : NO, done: f => f.mark === LUNGS },
    { a: 'A torn leg slows it, and the ash takes it. Torn lungs tire it. A torn throat can’t spit or bite. Stop the heart and it’s over.', b: 'You can also click the lens and aim yourself. Move away and I take over.', on: 'markb' },
    { a: 'That’s all I know. Everything is yours now. Finish this one, and there’s nothing left but the real beast.', b: 'I’ll still shout, and there’s always a hint at the bottom left.', on: 'lens' },
  ] },
];
/** After a shot, say whether it was on the beat. A pupil who never finds it is let through after a few. */
function beats(f: Duel, l: Lesson) {
  if (f.shots === l.shots) return;
  if (f.hard > l.hard) l.note = ''; else { l.tries++; l.note = 'That was off the beat. Listen while the gut fills, and try again.' }
  l.shots = f.shots; l.hard = f.hard;
}

/** The fight of a chapter, as it stands before its lesson or when it is fought again. */
export function meet(ch: number, start = 0): Duel { const c = CHAPTERS[ch], f = make('thrip', start, c.foe); f.hers = [...c.hers]; f.ash = c.ash; f.gale = c.gale || 0; return f }
const stepOf = (l: Lesson) => CHAPTERS[l.ch].steps[l.i];
export const open = (f: Duel, ch = 0): Lesson => { f.calm = true; const l: Lesson = { ch, i: -1, since: 0, frozen: false, over: false, base: 0, caught: 0, shots: 0, hard: 0, tries: 0, note: '', stopped: false }; next(f, l); return l };
/** Go on to the next step. After the last, `over` is set and the page starts the real fight. */
export function next(f: Duel, l: Lesson) {
  l.i++; l.since = 0; l.frozen = false; l.tries = 0; l.note = ''; l.stopped = false; l.shots = f.shots; l.hard = f.hard;
  if (l.i >= CHAPTERS[l.ch].steps.length) { l.over = true; return }
  stepOf(l).at?.(f, l);
}
/** Whether an order may go through: '' if so, a word on why not, or 'no' for one this step has no use for. */
export const may = (f: Duel, l: Lesson | null, o: Order, n = -1): string => !l || l.over ? '' : stepOf(l).may?.(f, o, n, l) ?? NO;
/** The job behind an order, and what to say to someone reaching for one that is not theirs yet. */
const JOB: Partial<Record<Order, Job>> = { heart: 'heart', run: 'run', mark: 'fine', aim: 'fine', pick: 'crew', send: 'crew' };
const LATER: Record<Job, string> = { heart: 'Her heart looks after itself for now.', run: 'You’ll learn to run her in a later fight.', crew: 'The crew know what to do for now.', fine: 'Leave the aiming to me for now.' };
export const notYet = (f: Duel, o: Order): string => { const j = JOB[o]; return j && !mine(f, j) ? LATER[j] : '' };
export const waits = (l: Lesson): boolean => !stepOf(l).done;
/** Called every frame time is running, before the fight's own step. */
export function tick(f: Duel, l: Lesson, dt: number) {
  if (l.over) return;
  const s = stepOf(l); l.since += dt;
  // a blow the lesson is about must not fall short by itself
  if (blowIn(f) >= 0 && !f.sprint && f.surge <= 0) f.gap = Math.max(-2, Math.min(8, f.gap)); s.tick?.(f, l, dt); l.frozen = !!s.freeze?.(f, l);
  if (s.done && l.since > .25 && s.done(f, l)) next(f, l);
}
export const words = (f: Duel, l: Lesson): [string, string] => { const s = stepOf(l); return [s.a, typeof s.b === 'function' ? s.b(f, l) : s.b] };
/** What to light now. `crew1>4` means the name first, then the organ once it is picked. */
export const lights = (f: Duel, l: Lesson, picked: number): number | string | number[] => {
  const on = stepOf(l).on, x = typeof on === 'function' ? on(f, l) : on, m = typeof x === 'string' && /^crew(\d)>(\d)$/.exec(x);
  return m ? picked === +m[1] ? +m[2] : `crew${m[1]}` : x;
};

/** The fight at the end of a lesson, with the crew wherever the lesson left them. */
export function theReins(f: Duel, ch: number, start: number): Duel {
  const g = meet(ch, start);
  g.crew = f.crew.map(c => ({ ...c, daze: 0, k: 0 })); g.ph = f.ph; g.foe.rest = 6;
  return g;
}
/** What to try next time, from how it was lost and what was in the player's hands. */
export function whyLost(f: Duel): string {
  if (/ash/.test(f.over)) {
    if (!mine(f, 'heart')) return f.shots < 5 ? 'Fire every time the marks glow. Each hit on its leg slows it, until the ash takes it instead of you.' : 'Shut what the shout names, every time, and open it again after. A hurt leg or lungs slows her down.';
    return mine(f, 'run') ? 'Beat faster when the ash is under 60, run when it’s under 45, and keep every shot coming.' : 'When the ash is under 60, drag the heart up past 105. Ease back once you’ve gained some ground.';
  }
  if (/heart/.test(f.over)) return mine(f, 'heart') ? `Her heart tore from beating too fast. Above ${N.strainAt} it strains, so bring it down again once you’ve gained some ground.` : 'Shut what the shout names, every time.';
  return !mine(f, 'crew') ? 'Every blow you don’t shut out bleeds her. Shut what the shout names, then open it again.' : f.crew.some(c => c.at === CROP) ? 'Shut what the shout names, and send someone to mend what gets hit: open wounds bleed the whole time.' : `Send ${crewName(0)} to the crop before her blood falls below ${Math.round(N.thin * 100)}%, and mend what gets hit.`;
}
/** How many of the fights have been won, kept between visits. */
const KEY = 'howdah_fights_won';
export const wonSoFar = (): number => { try { return Math.max(0, Math.min(CHAPTERS.length, Math.floor(+(localStorage.getItem(KEY) || 0)) || 0)) } catch { return 0 } };
export const noteWin = (ch: number): void => { try { if (ch + 1 > wonSoFar()) localStorage.setItem(KEY, String(ch + 1)) } catch { /* no storage: they just start from the first next time */ } };
