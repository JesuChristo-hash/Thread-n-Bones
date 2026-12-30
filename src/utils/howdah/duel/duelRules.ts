// The Howdah duel, without any drawing. You run her insides; the lookout in the howdah watches, aims and calls.
// Pure: no DOM and no dice, so a fight is replayed by the same orders in the same steps.

export const SPINE = 0, LEG = 1, CROP = 2, THROAT = 3, LUNGS = 4, GUT = 5, HEART = 6;
export const NAME = ['spine', 'leg', 'crop', 'throat', 'lungs', 'gut', 'heart'];

export type LookoutId = 'thrip' | 'corvin';
export type AttackId = 'ram' | 'bite' | 'spit' | 'rear' | 'swipe';
export interface Point { x: number; y: number }
export interface Lookout {
  n: string;
  /** Seconds between the shout and the blow being thrown. */
  warn: number;
  /** How far the sight wanders before it settles, and once it has, in body pixels. */
  sway: number; still: number;
  /** Seconds to settle on a mark she stands or walks steadily under. */
  settle: number;
  /** The best they can hold while she sprints or her heart races, 0 to 1. */
  run: number;
  fires: boolean;
  /** The mark they pick when nobody tells them. */
  likes: number;
  blurb: string;
}
export const LOOKOUTS: Record<LookoutId, Lookout> = {
  thrip: { n: 'Thrip', warn: 3.3, sway: 260, still: 17, settle: 2.4, run: .85, fires: false, likes: LEG,
    blurb: 'Shouts early. Slow to settle the sight, but holds it at a run or on a racing heart. Fires only when you say so. Goes for the leg.' },
  corvin: { n: 'Corvin', warn: 2.5, sway: 210, still: 6, settle: 1.3, run: .30, fires: true, likes: HEART,
    blurb: 'Shouts late. Settles fast, but loses the sight at a run or on a racing heart. Fires alone once it’s steady, never on the beat. Goes for the heart. The harder one to work with.' },
};

export const N = {
  /** The beat a fight starts at: enough to hold off the ash for a while, never for good. */
  bpm: 88,
  start: 100, ashSpeed: 10.2, ashGrow: .02, strike: .34, reel: 3.4, reelHit: 1.7,
  /** A valve shut no sooner than this before the blow catches it: the foe reels in full. Shut early it only holds. */
  late: 1.1, reelHeld: 1.9,
  /** A close blow lands only while the foe is between these: level with her, neither passed nor far ahead. */
  near: 30, clear: 3, closing: 1.7, crouch: .66,
  bleed: .0050, gush: .10, crop: .0120, mend: 7, numbAt: 10, numbEvery: 8, load: 17, daze: 6, blind: 11, wake: 3,
  strainAt: 118, strainFor: 22, flight: .55, tear: 105, foeLeg: [1, .93, .78, .35], fearAt: 40, fear: 1.3,
  /** The sprint: how much faster, how many beats it adds, how long a full breath lasts and how long it takes to come back. */
  sprint: .85, ramp: .35, sprintBeats: 48, sprintFor: 4.5, breathBack: 27, sprintMin: .25, spent: 2.6, sprintLoad: .4, legGives: 1.2,
  /** Settled enough to fire. Above `shakeAt` beats the sight starts to shake, and it is at its worst `shakeBy` beats later. */
  steady: .8, shakeAt: 84, shakeBy: 44,
  /** Blood it takes to fill the gut once. */
  loadBlood: .06,
  /** What each further pair of hands in the gut is worth beside the best. */
  hands: [1, .5, .15, .05],
  /** What one of the crew does for a sound organ by being in it. */
  aidLungs: 2, aidLeg: 1.06, aidHeart: 1.35, aidSpine: .5,
  /** Below this much blood everything she does weakens, down to `faint` with none. */
  thin: .6, faint: .55,
  /** What is left of a settled sight when the foe lunges. */
  jolt: .3,
  /** A shot counts as on the beat this near to it: seconds, and never more than this share of a beat, so a racing heart is harder to time. */
  beatAt: .07, beatNear: .125, beatShare: .15,
  /** How fast the crew swim: against the pulse, between two pulses, and riding one. The drover is quicker by `drover`. */
  haul: 185, drift: 70, ride: 640, wave: 760, drover: 1.45,
};

/** What makes one enemy unlike another. A new one is a new row of these. */
export interface FoeKind {
  tough: Record<number, number>; order: AttackId[];
  /** Seconds it gathers itself for a blow, rests between blows, the least it rests, and how much sooner it comes each second. */
  wind: number; rest: number; restMin: number; press: number;
  /** After this many seconds its blows go twice as deep. */
  angry: number;
  /** Seconds to knit one point of its worst wound, and its best pace. */
  mend: number; top: number;
}
export const STALKER: FoeKind = {
  tough: { [HEART]: 8, [LEG]: 9, [LUNGS]: 4, [THROAT]: 4, [GUT]: 7, [CROP]: 6 },
  order: ['ram', 'spit', 'rear', 'swipe', 'bite', 'ram', 'spit', 'swipe', 'bite', 'rear', 'ram', 'spit'],
  wind: 3.6, rest: 4.6, restMin: 2.4, press: .012, angry: 30, mend: 13, top: 13,
};
/** The veins the crew swim, heart to organ: length, how far in the pulse starts, and how much of the end is inside the organ. */
export const ROADS: [number, number, number][] = [[283, 179, 255], [913, 130, 874], [504, 85, 393], [612, 131, 477], [485, 161, 403], [357, 76, 233]];

/** Where the foe can be hurt, in the same body space as the painting: centre and half size. */
export const SPOTS: Record<number, [number, number, number, number]> = {
  [LEG]: [625, 722, 125, 230], [CROP]: [890, 672, 120, 120], [THROAT]: [1765, 735, 100, 75],
  [LUNGS]: [1575, 735, 95, 110], [GUT]: [990, 880, 200, 90], [HEART]: [1342, 755, 115, 160],
};
/** The marks a lookout can be told to take, in the order the key walks through them, and what each is good for. */
export const MARKS = [HEART, LEG, LUNGS, THROAT];
export const MARK_WHY: Record<number, string> = {
  [HEART]: 'Stop it and it’s over', [LEG]: 'It slows, and the ash gets it', [LUNGS]: 'It tires, and strikes less', [THROAT]: 'No more spitting or biting',
};
/** `hits` is what it goes for in her; `from` is the part of the foe behind the blow: a shot there on the beat breaks it. */
export const ATTACKS: Record<AttackId, { hits: number; from: number; near: boolean; call: string }> = {
  ram: { hits: LEG, from: LEG, near: true, call: 'Head down! Shut the leg!' },
  bite: { hits: THROAT, from: THROAT, near: true, call: 'Jaws open! Shut the throat!' },
  spit: { hits: LUNGS, from: LUNGS, near: false, call: 'It’s swelling to spit! Shut the lungs!' },
  rear: { hits: GUT, from: HEART, near: true, call: 'It’s rearing! Shut the gut!' },
  swipe: { hits: SPINE, from: HEART, near: true, call: 'It’s coming for me! Run!' },
};

/** What a player can be in charge of besides valves and firing. While it is not theirs it runs itself, or stays out of the fight. */
export type Job = 'heart' | 'run' | 'crew' | 'fine';
/** Kinder foes for the fights that teach. They never learn new tricks half way, and they fall sooner. */
const pup = (order: AttackId[], leg: number, more: Partial<FoeKind> = {}): FoeKind => ({ ...STALKER, order, tough: { ...STALKER.tough, [LEG]: leg }, wind: 4, rest: 5.4, restMin: 4.4, press: .004, angry: 999, mend: 20, top: 12.4, ...more });
export const PUPS: FoeKind[] = [
  pup(['ram', 'spit', 'ram', 'bite', 'spit', 'ram'], 6),
  pup(['ram', 'spit', 'bite', 'ram', 'rear', 'spit'], 9, { top: 12.8, rest: 4.2, restMin: 3.2 }),
  pup(['swipe', 'ram', 'swipe', 'spit'], 8, { top: 14, rest: 4.6, restMin: 3.6 }),
  pup(['ram', 'spit', 'swipe', 'bite', 'ram', 'rear'], 7, { top: 13.2, rest: 4.6, restMin: 3.6 }),
  pup(['ram', 'spit', 'rear', 'swipe', 'bite', 'ram', 'spit', 'swipe'], 8, { top: 13, rest: 4.6, restMin: 3.2, press: .008, angry: 80, mend: 16 }),
];

export interface Hand {
  job: 'butcher' | 'suturer' | 'stoker' | 'drover';
  /** The organ they are working in, or -1 on the way; then `road` is the vein they are in and `s` how far along it from the heart. */
  at: number; to: number; go: 'seat' | 'in' | 'wait' | 'out'; road: number; s: number;
  k: number; daze: number;
}
export interface Tear extends Point { r: number }
export interface Foe {
  is: FoeKind;
  st: number[]; hurt: number[]; blood: number; tears: Tear[];
  mode: 'run' | 'wind' | 'strike' | 'reel'; kind: AttackId; mt: number; rest: number; mend: number; speed: number; called: boolean;
}
export interface FightEvent { k: string; i?: number; d?: number; hard?: boolean; rank?: number; kind?: AttackId; shut?: boolean; won?: boolean; c?: Hand; on?: boolean }
export interface Duel {
  look: Lookout; calm: boolean;
  /** Jobs that are not the player's yet: they look after themselves. */
  hers: Job[]; think: number;
  /** How much faster than usual the ash comes. */
  gale: number;
  t: number; over: string; won: boolean; down: boolean; turn: number;
  /** The beat you set, and the beat she is really at. */
  bpm: number; rate: number;
  /** Where in the present beat we are, 0 to 1. */
  ph: number;
  blood: number; air: number; strain: number; st: number[]; shut: boolean[]; shutFor: number[];
  /** Breath is what a sprint is paid with. `surge` is how much of the sprint her legs have reached. */
  breath: number; sprint: boolean; surge: number; ranFor: number; spent: number;
  ash: number; gap: number; load: number; blind: number; crew: Hand[]; foe: Foe;
  /** `mark` is the organ the lookout is on (-1 for a bare place on the hide); `told` once you have picked it. */
  mark: number; told: boolean; order: Point; sight: Point; aim: Point; settle: number; lined: boolean; steadyFor: number; yours: boolean;
  shot: { t: number; x: number; y: number; hard: boolean } | null;
  call: { text: string; rank: number; t: number } | null;
  events: FightEvent[]; seen?: FightEvent[] | null;
  shots: number; hard: number; hits: number; onMark: number; guarded: number; caught: number; broken: number; outrun: number; struck: number;
}

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const spotAt = (x: number, y: number): number => {
  let best = -1, m = 1.25;
  for (const k in SPOTS) { const s = SPOTS[k], d = Math.hypot((x - s[0]) / s[2], (y - s[1]) / s[3]); if (d < m) { m = d; best = +k } }
  return best;
};
export const centre = (i: number): Point => ({ x: SPOTS[i][0], y: SPOTS[i][1] });

export function make(lookout: LookoutId = 'thrip', start = 0, is: FoeKind = STALKER): Duel {
  const look = LOOKOUTS[lookout], at = centre(look.likes), jobs: [Hand['job'], number][] = [['butcher', GUT], ['suturer', HEART], ['stoker', LEG], ['drover', LUNGS]];
  return {
    look, calm: false, hers: [], think: 0, gale: 0, t: 0, over: '', won: false, down: false, turn: start, bpm: N.bpm, rate: N.bpm, ph: 0, blood: 1, air: 1, strain: 0,
    st: [0, 0, 0, 0, 0, 0, 0], shut: Array(7).fill(false), shutFor: Array(7).fill(0), breath: 1, sprint: false, surge: 0, ranFor: 0, spent: 0,
    ash: N.start, gap: 34, load: .35, blind: 0, crew: jobs.map(([job, i]) => ({ job, at: i, to: i, go: 'seat', road: i, s: 0, k: 0, daze: 0 })),
    foe: { is, st: [0, 0, 0, 0, 0, 0, 0], hurt: [0, 0, 0, 0, 0, 0, 0], blood: 1, tears: [], mode: 'run', kind: 'ram', mt: 0, rest: 9, mend: is.mend, speed: 10, called: false },
    mark: look.likes, told: false, order: { ...at }, sight: { x: at.x, y: at.y - 60 }, aim: { ...at }, settle: 0, lined: false, steadyFor: 0, yours: false,
    shot: null, call: null, events: [], shots: 0, hard: 0, hits: 0, onMark: 0, guarded: 0, caught: 0, broken: 0, outrun: 0, struck: 0,
  };
}

const ev = (f: Duel, k: string, d: Omit<FightEvent, 'k'> = {}) => { f.events.push({ k, ...d }) };
/** One voice at a time: a warning always beats chatter. */
const call = (f: Duel, text: string, rank: number, hold = 3) => {
  if (f.blind > 0 && rank < 9) return;
  if (f.call && f.call.rank > rank && f.call.t > 0) return;
  f.call = { text, rank, t: hold }; ev(f, 'call', { rank });
};
const shout = (f: Duel, text: string, rank: number, hold = 3) => { f.call = null; call(f, text, rank, hold) };
const wound = (f: Duel, i: number, by = 1) => { f.st[i] = Math.min(3, f.st[i] + by) };
const crewAt = (f: Duel, i: number) => f.crew.filter(c => c.at === i && c.daze <= 0);
const aid = (f: Duel, i: number, by: number) => !f.shut[i] && crewAt(f, i).length ? by : 1;
const them = (i: number) => i === LUNGS ? 'them' : 'it';

export const mine = (f: Duel, job: Job): boolean => !f.hers.includes(job);
/** 1 while she has blood enough, less as it runs thin. */
export const vigour = (f: Duel): number => clamp(N.faint + (1 - N.faint) * f.blood / N.thin, 0, 1);
export const speed = (f: Duel): number => f.down ? 3 : 10 * clamp(.76 + (f.bpm - 40) * .0076, .7, 1.4) * (1 + N.sprint * f.surge) * (f.spent > 0 ? .74 : 1)
  * [1, .9, .70, .3][f.st[LEG]] * (f.shut[LEG] ? .72 : aid(f, LEG, N.aidLeg)) * (.72 + .28 * f.air) * (.5 + .5 * vigour(f));
export const loadRate = (f: Duel): number => {
  if (f.shut[GUT]) return 0;
  let w = .30; crewAt(f, GUT).map(c => c.job === 'stoker' ? 1.15 : .7).sort((a, b) => b - a).forEach((x, i) => { w += x * N.hands[i] });
  return w / N.load * [1, .75, .45, 0][f.st[GUT]] * (.6 + .4 * f.air) * vigour(f) * (1 - (1 - N.sprintLoad) * f.surge);
};
export const bleeding = (f: Duel): number => f.st.reduce((a, s, i) => a + s * (f.shut[i] ? .12 : 1), 0) * N.bleed * (.45 + .55 * f.rate / 70);
/** Seconds until the blow the lookout has called, or -1. */
export const blowIn = (f: Duel): number => f.blind > 0 || !f.foe.called ? -1 : f.foe.mode === 'wind' ? f.foe.mt + N.strike : f.foe.mode === 'strike' ? f.foe.mt : -1;

/** The crew, in the order of `Duel.crew`. */
export const CREW = ['Osk', 'Wen', 'Pell', 'Idda'];
export const crewName = (i: number): string => CREW[i];
/** What one of the crew is doing where they sit, for the list of names. */
export const POSTS = ['holding the sight', 'driving the leg', 'making blood', 'in the way of the shot', 'working the lungs', 'filling the gut', 'steadying the beat'];
/** What each organ is for. Short: all seven stand side by side over her while time is stopped. */
export const ORGAN_WHY = ['steadies the sight', 'running', 'makes blood', 'fires the shot', 'breath', 'fills with shot', 'her speed'];
// ---- sprinting -------------------------------------------------------------
export function whyNotSprint(f: Duel): string {
  if (f.over) return 'It is over.';
  if (f.down) return 'She is down.';
  if (f.shut[LEG]) return 'The leg is shut. Open it first.';
  if (f.st[LEG] > 2) return 'Her leg is ruined.';
  if (f.spent > 0 || f.breath < N.sprintMin) return 'She is out of breath.';
  return '';
}
/** Off or on. Returns why not, or nothing. */
export function sprint(f: Duel, on = !f.sprint): string {
  if (on === f.sprint) return '';
  if (on) { const no = whyNotSprint(f); if (no) return no }
  f.sprint = on; f.ranFor = 0; ev(f, 'sprint', { on }); return '';
}
function stepSprint(f: Duel, dt: number) {
  f.spent = Math.max(0, f.spent - dt);
  if (f.sprint) {
    f.ranFor += dt;
    f.breath = Math.max(0, f.breath - dt / N.sprintFor * [1, 1.35, 1.9, 3][f.st[LUNGS]] * (f.shut[LUNGS] ? 2.5 : 1));
    if (f.shut[LEG] || f.down) sprint(f, false);
    else if (f.st[LEG] > 1 && f.ranFor > N.legGives) { f.sprint = false; f.spent = N.spent; ev(f, 'stumble'); call(f, 'Her leg gave out!', 6) }
    else if (f.breath <= 0) { f.sprint = false; f.spent = N.spent; ev(f, 'winded'); call(f, 'She’s out of breath!', 5) }
  } else f.breath = Math.min(1, f.breath + dt / N.breathBack * aid(f, LUNGS, N.aidLungs) * f.air * (f.shut[LUNGS] ? 0 : 1));
  f.surge = clamp(f.surge + dt * (f.sprint ? 1 / N.ramp : -1 / .8), 0, 1);
  f.rate = Math.min(172, f.bpm + N.sprintBeats * f.surge);
}

// ---- the heartbeat, and the crew who ride it -------------------------------
export const beating = (f: Duel): boolean => f.st[HEART] < 3 && f.blood > 0;
export const beatLong = (f: Duel): number => 60 / f.rate;
/** Seconds from now to the nearest beat: less than nothing if it has just gone. */
export const toBeat = (f: Duel): number => { const d = f.ph - N.beatAt / beatLong(f); return -(d - Math.round(d)) * beatLong(f) };
/** Seconds either side of a beat that count as on it. A hand on the heart keeps it even, and widens it. */
export const beatWindow = (f: Duel): number => Math.min(N.beatNear, N.beatShare * beatLong(f)) * aid(f, HEART, N.aidHeart);
export const onBeat = (f: Duel): boolean => beating(f) && Math.abs(toBeat(f)) <= beatWindow(f);
/** Send one of the crew. Returns why not. */
export function send(f: Duel, i: number, to: number): '' | 'there' | 'coming' | 'shut' | 'dazed' {
  const c = f.crew[i];
  if (c.to === to) return c.go === 'seat' ? 'there' : 'coming';
  if (c.daze > 0) return 'dazed';
  if (c.go === 'seat' && f.shut[c.at]) return 'shut';
  c.to = to; c.k = 0;
  if (c.go === 'seat') { if (c.at === HEART) c.go = 'wait'; else { c.go = 'in'; c.road = c.at; c.s = ROADS[c.at][0] } c.at = -1 }
  else if (c.go === 'out' && c.road !== to) c.go = 'in';
  else if (c.go === 'in' && c.road === to) c.go = 'out';
  return '';
}
const sit = (c: Hand, i: number) => { c.go = 'seat'; c.at = c.road = i; c.k = 0 };
/** The heart beats and the crew swim. The page also calls this while no fight is running. */
export function flow(f: Duel, dt: number) {
  if (!beating(f)) return;
  const per = beatLong(f), was = f.ph * per, out = .07 * Math.min(1, per / .75); f.ph = (f.ph + dt / per) % 1;
  const tau = f.ph * per, beat = was < out ? tau >= out || tau < was : tau < was && tau >= out;
  for (const c of f.crew) {
    if (c.go === 'seat') continue;
    if (c.go === 'wait') { if (c.to === HEART) sit(c, HEART); else if (beat) { c.go = 'out'; c.road = c.to; c.s = 20 } continue }
    const [len, root, tail] = ROADS[c.road], fast = c.job === 'drover' ? N.drover : 1; let w = 0;
    for (let j = 0; j < 4; j++) w += Math.exp(-(((c.s - root - (tau + j * per) * N.wave) / 75) ** 2));
    w = Math.min(1, w);
    if (c.go === 'out') {
      c.s += dt * (N.drift + N.ride * w) * fast; if (f.shut[c.road]) c.s = Math.min(c.s, len - tail - 30);
      if (c.s >= len) sit(c, c.road);
    } else { c.s -= dt * N.haul * (1 - .85 * w) * fast; if (c.s <= 0) { c.go = 'wait'; c.road = HEART } }
  }
}

// ---- the lookout -----------------------------------------------------------
/** Tell the lookout what to go for. */
export function setMark(f: Duel, i: number) {
  f.mark = i; f.told = true; f.order = centre(i); f.settle = Math.min(f.settle, .2);
  call(f, `Its ${NAME[i]}. On it.`, 4, 2);
}
export function nextMark(f: Duel): number {
  const live = MARKS.filter(i => f.foe.st[i] < 3), i = live[(live.indexOf(f.mark) + 1) % live.length];
  setMark(f, i); return i;
}
/** Leave the sight to the lookout: they stay on what you were pointing at. */
export function handBack(f: Duel) {
  if (!f.yours) return;
  f.yours = false; f.told = true; f.mark = spotAt(f.order.x, f.order.y); f.settle = Math.min(f.settle, .5);
}
/** The hole over the mark if there is one, since only a shot through a hole goes deep; else the middle of the mark. */
function aimPoint(f: Duel): Point {
  if (f.yours || f.mark < 0) return f.order;
  const s = SPOTS[f.mark]; let best: Tear | null = null;
  for (const t of f.foe.tears) if (spotAt(t.x, t.y) === f.mark && (!best || t.r > best.r)) best = t;
  if (!best) return centre(f.mark);
  // as near the middle of the organ as the hole allows
  const dx = s[0] - best.x, dy = s[1] - best.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, best.r * .55 / d);
  return { x: best.x + dx * k, y: best.y + dy * k };
}
/** The set beat above which this lookout cannot hold a steady sight. */
export const steadyBelow = (f: Duel): number => f.look.run >= N.steady ? 999 : Math.floor(N.shakeAt + N.shakeBy * (1 - N.steady) / (1 - f.look.run) / aid(f, SPINE, N.aidSpine));
/** How badly she shakes the sight, 0 to 1. */
export const shake = (f: Duel): number => Math.max(f.surge, clamp((f.bpm - N.shakeAt) / N.shakeBy, 0, 1)) * aid(f, SPINE, N.aidSpine);
function stepLookout(f: Duel, dt: number) {
  const L = f.look, e = f.foe;
  if (f.blind > 0) {
    f.blind -= dt * (crewAt(f, SPINE).length ? N.blind / N.wake : 1); f.settle = 0; f.lined = false; f.steadyFor = 0;
    if (f.blind <= 0) { f.blind = 0; call(f, 'I’m up, I’m up. I can see it.', 5); ev(f, 'awake') }
    return;
  }
  // a dead mark is no use to anyone, and an untold lookout goes for what they like
  if (!f.yours && f.mark >= 0 && e.st[f.mark] > 2) {
    f.mark = [L.likes, HEART, LEG].find(i => e.st[i] < 3) ?? HEART; f.told = false; f.order = centre(f.mark); f.settle = Math.min(f.settle, .2);
    call(f, `That’s finished. Going for its ${NAME[f.mark]}.`, 5);
  }
  const p = f.aim = aimPoint(f), was = f.settle >= N.steady;
  const best = 1 - (1 - L.run) * shake(f), w = f.yours ? 14 + 34 * shake(f) : L.still + L.sway * (1 - f.settle) ** 1.5, near = far(f.sight, p) < 90 + w * 1.3;
  if (f.yours) f.settle = Math.min(best, f.settle + dt * 1.5);
  else if (f.settle > best) f.settle = Math.max(best, f.settle - dt * 1.6);
  else if (near) f.settle = Math.min(best, f.settle + dt / L.settle * (e.mode === 'reel' ? 1.8 : 1));
  const q = f.t, k = Math.min(1, dt * (f.yours ? 9 : 4));
  f.sight.x += (p.x + w * (Math.sin(q * 1.13) * .7 + Math.sin(q * 2.9 + 1) * .3) - f.sight.x) * k;
  f.sight.y += (p.y + w * .8 * (Math.cos(q * .87) * .7 + Math.sin(q * 2.3) * .3) - f.sight.y) * k;
  f.lined = f.settle >= N.steady && far(f.sight, p) < 45 && Math.abs(f.gap) < 80;
  const ready = f.lined && !whyNot(f);
  f.steadyFor = ready ? f.steadyFor + dt : 0;
  if (f.yours || !ready) return;
  if (!L.fires) { if (!was || f.steadyFor <= dt) call(f, 'I’ve got it! Fire!', 4, 2.5); return }
  // an opening is worth waiting for: a shot at a reeling beast goes deeper, so hold while a blow is on its way
  if (e.mode === 'reel' ? f.steadyFor > .35 : f.steadyFor > 1.3 && !(e.mode === 'wind' && e.called) && e.mode !== 'strike') fire(f, false);
}

// ---- shooting --------------------------------------------------------------
export function whyNot(f: Duel): string {
  if (f.over) return 'It is over.';
  if (f.shot) return 'The last shot is still in the air.';
  if (f.blind > 0) return 'Nobody is aiming. The lookout is down.';
  if (f.shut[THROAT]) return 'The throat is shut.';
  if (f.crew.some(c => c.at === THROAT)) return 'Someone is in the throat!';
  if (f.load < 1) return 'The gut is not full yet.';
  if (f.st[THROAT] > 2) return 'Her throat is ruined.';
  return '';
}
export function fire(f: Duel, hard = onBeat(f)): string {
  const no = whyNot(f); if (no) return no;
  f.load = 0; f.shots++; if (hard) f.hard++; f.steadyFor = 0; f.shot = { t: N.flight, x: f.sight.x, y: f.sight.y, hard }; f.settle = Math.min(f.settle, .35); ev(f, 'fire', { hard }); return '';
}
/** A wound shows in thirds: bruised, torn, dead. */
const harm = (e: Foe, i: number, d: number) => { const t = e.is.tough[i]; e.hurt[i] = clamp(e.hurt[i] + d, 0, t); e.st[i] = Math.floor(3 * e.hurt[i] / t + 1e-6) };
function land(f: Duel) {
  const s = f.shot!, e = f.foe; f.shot = null;
  const i = spotAt(s.x, s.y), open = e.tears.find(t => far(t, s) < t.r * 1.05), reeling = e.mode === 'reel';
  if (Math.abs(f.gap) > 85) { call(f, 'Too far. It fell short.', 3); ev(f, 'miss'); return }
  if (i >= 0 && (i === f.mark || f.yours)) f.onMark++;
  if (open) open.r = Math.min(190, open.r + 26); else { e.tears.push({ x: s.x, y: s.y, r: N.tear }); if (e.tears.length > 4) e.tears.shift() }
  e.blood -= .04;
  let d = (open ? 1 : 0) + (s.hard ? 1 : 0) + (reeling ? 1 : 0); if (i === HEART && !open) d = 0;
  d = Math.min(2, d);
  if (i >= 0 && d) { harm(e, i, d); f.hits++ }
  ev(f, 'hit', { i, d, hard: s.hard });
  const what = i < 0 ? 'Only hide.' : e.st[i] > 2 ? `You killed its ${NAME[i]}!` : d > 1 ? `Deep into the ${NAME[i]}!` : d ? `Hit the ${NAME[i]}!` : `The hide’s torn open over the ${NAME[i]}. Again!`;
  if (e.mode === 'wind' && s.hard && i === ATTACKS[e.kind].from && (d || i === HEART)) { f.broken++; e.mode = 'reel'; e.mt = N.reel; shout(f, 'You broke its charge!', 8) } else call(f, what, 4);
}

// ---- the foe ---------------------------------------------------------------
const daze = (f: Duel, i: number) => { for (const c of f.crew) if (c.at === i) { c.daze = N.daze; c.k = 0 } };
function strike(f: Duel) {
  const e = f.foe, a = ATTACKS[e.kind], i = a.hits; let landed = false, early = false; f.settle = Math.min(f.settle, N.jolt);
  if (a.near && (f.gap > N.near || f.gap < -N.clear)) { f.outrun++; ev(f, 'short'); shout(f, f.gap < 0 ? 'You outran it! Now shoot!' : 'It fell short!', 7) }
  else if (i === SPINE) { landed = true; f.blind = N.blind; handBack(f); f.call = null; f.struck++; daze(f, SPINE); ev(f, 'blind') }
  else if (f.shut[i]) { early = f.shutFor[i] + e.mt > N.late + 1e-6; /* as `blowIn` read when it was shut, so the flare never lies */ f.guarded++; if (!early) f.caught++; ev(f, 'guard', { i, hard: !early }); shout(f, early ? 'It held.' : 'Caught it! Now shoot!', 7) }
  else {
    landed = true; wound(f, i, f.t > e.is.angry && !f.calm ? 2 : 1); f.blood -= N.gush; f.struck++; f.settle *= .3;
    daze(f, i);
    ev(f, 'struck', { i }); shout(f, `It got the ${NAME[i]}!`, 6);
  }
  e.mode = 'reel'; e.mt = landed ? N.reelHit : early ? N.reelHeld : N.reel;
}
function stepFoe(f: Duel, dt: number) {
  const e = f.foe;
  e.blood -= e.st.reduce((a, s) => a + s, 0) * .0018 * dt; e.mend -= dt;
  if (e.mend <= 0) {
    e.mend = e.is.mend; let i = -1; e.hurt.forEach((h, j) => { if (h > 0 && e.st[j] < 3 && (i < 0 || h > e.hurt[i])) i = j });
    if (i >= 0) { harm(e, i, -1); const t = e.tears.find(t => spotAt(t.x, t.y) === i); if (t) t.r *= .75 }
  }
  // a lesson is the same fight with its teeth drawn
  if (f.calm) { f.blood = Math.max(.6, f.blood); f.strain = Math.min(.5, f.strain); e.blood = Math.max(.5, e.blood); e.mend = e.is.mend; if (e.hurt[HEART] > 5) harm(e, HEART, 5 - e.hurt[HEART]); if (f.gap < -30) f.gap = -30 }
  if (e.mode === 'run') {
    e.rest -= (f.calm ? 0 : dt) * [1, .85, .6, .4][e.st[LUNGS]];
    if (e.rest > 0) return;
    const mute = e.st[THROAT] > 1; let k: AttackId | '' = e.is.order[f.turn++ % e.is.order.length];
    if (mute && (k === 'spit' || k === 'bite')) k = 'ram';
    if (ATTACKS[k].near && f.gap < -45) k = mute ? '' : 'spit';
    if (!k) { e.rest = 3; return }
    e.kind = k; e.mode = 'wind'; e.mt = e.is.wind; e.called = false; ev(f, 'wind', { kind: k }); return;
  }
  e.mt -= dt;
  if (e.mode === 'wind') {
    if (!e.called && e.mt <= f.look.warn) { e.called = true; if (f.blind <= 0) shout(f, ATTACKS[e.kind].call, 8, 3.7) }
    if (e.mt <= 0) { e.mode = 'strike'; e.mt += N.strike }
  } else if (e.mode === 'strike') { if (e.mt <= 0) strike(f) }
  else if (e.mt <= 0) { e.mode = 'run'; e.called = false; e.rest = Math.max(e.is.restMin, e.is.rest - f.t * e.is.press) }
}

/** What is not the player's to do yet, done plainly and no better than that, one thing at a time. Nobody goes up to wake the lookout. */
function keepHouse(f: Duel, dt: number) {
  if ((f.think -= dt) > 0) return; f.think = 1;
  if (!mine(f, 'heart')) { const want = f.strain > .4 ? 88 : f.ash < 45 ? 112 : f.ash < 70 ? 104 : 94; f.bpm += clamp(want - f.bpm, -5, 5) }
  if (mine(f, 'crew')) return;
  const hurt = [HEART, LEG, LUNGS, GUT, THROAT, CROP].filter(i => f.st[i]).sort((a, b) => f.st[b] - f.st[a]);
  const want = [f.blood < .7 || f.crew[0].to === CROP && f.blood < .92 ? CROP : GUT, hurt[0] ?? HEART, GUT, hurt[1] ?? LUNGS];
  for (const i of [3, 1, 2, 0]) if (f.crew[i].to !== want[i] && f.crew[i].daze <= 0 && send(f, i, want[i]) === '') return;
}
export function step(f: Duel, dt: number) {
  if (f.over || dt <= 0) return;
  f.t += dt; const e = f.foe; if (f.hers.length) keepHouse(f, dt);
  if (f.call && (f.call.t -= dt) <= 0) f.call = null;
  // her body
  const lungs = [1, .8, .5, .1][f.st[LUNGS]] * (f.shut[LUNGS] ? .15 : 1); f.air += (lungs - f.air) * Math.min(1, dt * (lungs < f.air ? .16 : .5));
  stepSprint(f, dt); flow(f, dt);
  f.blood = clamp(f.blood - bleeding(f) * dt, 0, 1);
  if (!f.shut[CROP] && f.st[CROP] < 3 && crewAt(f, CROP).length) f.blood = Math.min(1, f.blood + N.crop * [1, .7, .4][f.st[CROP]] * dt);
  f.strain = clamp(f.strain + dt * (f.bpm > N.strainAt ? (f.bpm - N.strainAt + 14) / 20 / N.strainFor / aid(f, HEART, N.aidHeart) : -.05), 0, 1);
  if (f.strain >= 1) { f.strain = .35; wound(f, HEART); ev(f, 'strain') }
  const was = f.load; f.load = Math.min(1, f.load + loadRate(f) * dt); f.blood = Math.max(0, f.blood - (f.load - was) * N.loadBlood);
  if (was < 1 && f.load >= 1) { ev(f, 'loaded'); if (!f.lined) call(f, f.sprint ? 'Loaded! Hold her steady for me.' : 'Loaded! Lining up.', 3) }
  for (let i = 1; i < 6; i++) {
    if (!f.shut[i]) { f.shutFor[i] = Math.max(0, f.shutFor[i] - dt * 2); continue }
    const b = f.shutFor[i]; f.shutFor[i] += dt; if (f.calm) { f.shutFor[i] = Math.min(N.numbAt - 5, f.shutFor[i]); continue } if (b < N.numbAt - 4 && f.shutFor[i] >= N.numbAt - 4) ev(f, 'numbing', { i });
    if (f.shutFor[i] >= N.numbAt) { f.shutFor[i] -= N.numbEvery; wound(f, i); ev(f, 'numb', { i }) }
  }
  for (const c of f.crew) {
    if (c.daze > 0) { c.daze -= dt; continue }
    if (c.at >= 0 && f.st[c.at]) { c.k += dt * (c.job === 'suturer' ? 2 : 1); if (c.k >= N.mend) { c.k = 0; f.st[c.at]--; ev(f, 'mend', { i: c.at, c }) } } else c.k = 0;
  }
  stepLookout(f, dt);
  if (f.shot && (f.shot.t -= dt) <= 0) land(f);
  // the race: a beast gathering itself for a close blow draws level, but cannot run flat out while it does,
  // and one with the ash at its heels finds more speed, unless its leg is torn
  const scared = f.ash + f.gap < N.fearAt && e.st[LEG] < 2, ashAt = N.ashSpeed + f.gale + f.t * N.ashGrow;
  const v = speed(f), close = e.mode === 'wind' && ATTACKS[e.kind].near, top = e.is.top * N.foeLeg[e.st[LEG]] * [1, .97, .9, .8][e.st[LUNGS]] * (e.mode === 'reel' ? .85 : close ? N.crouch : 1) * (scared ? N.fear : 1);
  const want = close ? 4 : e.mode === 'reel' ? -8 : e.mode === 'strike' ? 0 : 30;
  const ve = e.speed = Math.max(clamp(v + (want - f.gap) * (close ? N.closing : .45), 2, top), scared ? Math.min(top, ashAt + 1.5) : 0); f.gap = clamp(f.gap + (ve - v) * dt, -160, 70);
  f.ash = clamp(f.ash + (v - ashAt) * dt, f.calm ? 72 : -9, 110);
  stepFoe(f, dt);
  // chatter, only when nothing presses
  if (!f.call && f.blind <= 0) { if (f.ash < 32) call(f, 'The ash is on us! Run!', 2, 4); else if (f.gap < -70) call(f, 'It’s dropping back. Let the ash have it!', 1, 4) }
  const end = (won: boolean, why: string) => { f.over = why; f.won = won; f.sprint = false; ev(f, 'over', { won }) };
  if (e.st[HEART] > 2) end(true, 'Its heart stopped.'); else if (e.blood <= 0) end(true, 'It bled out.'); else if (f.ash + f.gap <= 0) end(true, 'It fell behind, and the ash took it.');
  else if (f.st[HEART] > 2) end(false, 'Her heart gave out.'); else if (f.blood <= 0) end(false, 'She bled dry.'); else if (f.ash <= 0) end(false, 'The ash caught her.');
}

/** The one thing most worth doing now. */
export function advice(f: Duel): string {
  const e = f.foe, who = f.look.n, on = (i: number) => f.crew.some(c => c.to === i), a = ATTACKS[e.kind], i = a.hits;
  const fine = mine(f, 'fine'), runs = mine(f, 'run'), beats = mine(f, 'heart'), orders = mine(f, 'crew');
  if (blowIn(f) >= 0) {
    if (fine && e.mode === 'wind' && e.mt > N.flight + .4 && f.lined && f.mark === a.from && !whyNot(f)) return `Fire on a heartbeat now, and a hit on its ${NAME[a.from]} breaks the blow. Or ${i === SPINE ? 'run' : `shut the ${NAME[i]}`}.`;
    if (f.sprint) return a.near ? 'Keep running until the blow falls short.' : `Running won’t stop spit. Click the ${NAME[i]} to shut ${them(i)}.`;
    if (i === SPINE) return whyNotSprint(f) ? `She can’t run. ${orders ? `Be ready to wake ${who}` : `${who} is about to be knocked out`}.` : 'Press R to run from it. Shutting won’t help.';
    if (f.shut[i]) return `Good. Keep the ${NAME[i]} shut until the blow lands.`;
    const flee = a.near && runs && !whyNotSprint(f) ? ', or press R to run' : '';
    if (!fine) return `Click the ${NAME[i]} to shut ${them(i)}${flee}.`;
    // a hand needs a moment, so the word comes a little before the line flares
    return blowIn(f) <= N.late + .3 ? `Now! Click the ${NAME[i]} to shut ${them(i)}.` : `Get ready to shut the ${NAME[i]} when the line flares${flee}.`;
  }
  if (f.sprint && f.breath < .35) return 'Her breath is going. Press R to ease off.';
  if (f.blind > 0) return !orders ? `${who} is out cold for a while: no lens, no warnings, no shots.` : on(SPINE) ? `Help is on the way to ${who}. Listen for the blow.` : `${who} is down. Click a name, then the spine, to wake them.`;
  const s = f.shut.findIndex(Boolean); if (s > 0 && e.mode !== 'strike') return `Click the ${NAME[s]} again to open ${them(s)}. ${s === LUNGS ? 'They need' : 'It needs'} blood.`;
  if (beats && f.strain > .5) return 'Her heart is straining. Drag it down.';
  if (runs && f.ash < 45 && !f.sprint && !whyNotSprint(f) && f.breath >= .5) return 'The ash is close. Press R to run from it.';
  if (beats && f.ash < 62 && !f.sprint && f.bpm < 104 && f.strain < .3) return `The ash is ${f.ash < 45 ? 'close' : 'gaining'}. Drag the heart up past 105 to speed her up.`;
  if (runs && f.ash < 45 && !f.sprint) return 'The ash is close. Let her breathe, then run.';
  if (orders) { let w = -1; f.st.forEach((x, k) => { if (x && !on(k) && (w < 0 || x > f.st[w])) w = k }); if (w >= 0) return `The ${NAME[w]} ${w === LUNGS ? 'are' : 'is'} hurt. Click a name, then the ${NAME[w]}, to mend ${them(w)}.` }
  if (f.load >= 1 && !f.shot) {
    if (f.crew.some(c => c.at === THROAT)) return 'Get the crew out of the throat before you fire.';
    if (!f.lined && !f.sprint && 1 - (1 - f.look.run) * shake(f) < N.steady) return `Loaded, but her heart shakes the sight. Drag it below ${steadyBelow(f)} to shoot.`;
    if (!f.lined) return f.sprint && f.look.run < N.steady ? `Loaded, but ${who} can’t hold the sight at a run. Press R to ease off.` : `Loaded. Wait for ${who} to steady the sight.`;
    if (!fine) return 'Steady! Press F to fire.';
    return f.look.fires ? `Steady. ${who} will fire, or press F on a heartbeat to hit harder.` : 'Steady! Press F to fire, on a heartbeat if you can.';
  }
  if (orders && f.blood < N.thin + .05 && !on(CROP)) return 'Her blood runs thin, and she weakens. Send someone to the crop to make more.';
  if (orders && !on(GUT)) return 'Nobody is loading. Send someone to the gut.';
  if (beats && f.bpm > 112 && f.ash > 85) return 'The ash is far back. Slow the heart to save blood.';
  return 'Loading. Watch the lens for the next blow.';
}
export const toggle = (f: Duel, i: number): boolean => { if (i < 1 || i > 5) return false; f.shut[i] = !f.shut[i]; ev(f, 'valve', { i, shut: f.shut[i] }); return true };
