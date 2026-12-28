/**
 * Howdah: the rules of one fight. Both beasts run on the same code, so whatever hurts one hurts
 * the other. No DOM, no Math.random: every roll comes from the seed, and the same seed with the
 * same orders gives the same fight. `stepFight` changes the state in place.
 */
import {
  AIM_CREW, BLIND_STRAY, BREATH_CHOKE, BREATH_GAIN, BREATH_LOSS, BREATH_ROT_STARVES, BURN_RATE,
  CHOKE_HURT, CREW_HASTE, CREW_HP, CREW_HURT, CREW_SPEED, CROP_HEAL, DODGE_CREW, DODGE_PER_LEG,
  DOOR_CHEW_TIME, DOOR_ROT_MULT, DROVER_SPEED, FEED_BLOOD, FEED_FRENZY, FOE_BEAST, FRENZY_RATE,
  HEART_CREW_PULSE, MEND_TIME, ORGANS, PULSE_PER_HEART, PULSE_PER_SCAB, ROT_BITE, ROT_GROWTH,
  ROT_HURT, ROT_SPREAD_AT, ROT_SPREAD_CHANCE, ROT_START, ROT_STARVE, SCAB_REGROW, SHOT_FLIGHT,
  SHOT_GAP, STAUNCH_RATE, TICK_CHEW, TICK_HP, TICK_HURT, TRADE_BONUS, WEAPONS, WOUND_DRAIN, YOUR_BEAST, MASTERY_AIM_PER_RANK, MASTERY_DODGE_PER_RANK, MASTERY_HASTE_PER_RANK, MASTERY_XP_RANK1, MASTERY_XP_RANK2, AIR_EQUALIZE, VENT_DRAIN, VENT_ROT_SNUFF } from './howdahDefs';
import type { BeastDef, OrganId, PulseOrgan, Side, Trade, WeaponId, MasteryStation } from './howdahDefs';

export const FIXED_DT = 0.05;

export interface Point { x: number; y: number }
export interface Room {
  id: OrganId; x: number; y: number; w: number; h: number;
  hp: number; maxHp: number;
  /** Pulse it gets now (0 for organs that take none). */
  pulse: number;
  mend: number;
  /** 0 to 100 each. */
  rot: number;
  wound: number;
  rotBite: number;
  /** Per-room oxygen pressure (0 to 100). */
  air: number;
}
export type CrewTask = 'walk' | 'fight' | 'burn' | 'staunch' | 'mend' | 'crew' | 'heal' | 'idle' | 'fated';
export interface Crew {
  id: number; name: string; trade: Trade; hp: number;
  x: number; y: number; room: OrganId; dest: OrganId;
  path: Array<Point & { room: OrganId }>;
  task: CrewTask;
  /** Walking to the maw to be eaten. Any other order calls it off. */
  fated: boolean;
  mastery: Record<MasteryStation, number>;
  station: OrganId;
}
export interface Tick { id: number; hp: number; x: number; y: number; room: OrganId; chew: number; path: Array<Point & { room: OrganId }>; lunge: number }
export interface Weapon { id: WeaponId; on: boolean; fed: boolean; charge: number; target: OrganId | null; queued: number; gap: number }
export interface Beast {
  side: Side; def: BeastDef; name: string;
  blood: number; maxBlood: number; breath: number; breathSynced: number;
  scab: number; scabGrow: number; frenzy: number;
  pulseMax: number; pulseUsed: number;
  want: Record<Exclude<PulseOrgan, 'gut'>, number>;
  rooms: Room[]; crew: Crew[]; ticks: Tick[]; weapons: Weapon[];
  doorsClosed: Record<string, boolean>;
  doorChew: Record<string, number>;
  ventsOpen: Partial<Record<OrganId, boolean>>;
  holdFire: boolean;
  /** Next moment its own mind gives orders (the foe, and bots). */
  thinkAt: number;
  hasFed: boolean;
}
export interface Shot { id: number; from: Side; weapon: WeaponId; target: OrganId; t: number; aim: number }
export type FxKind = 'hit' | 'heavy' | 'scab' | 'miss' | 'ticks' | 'feed' | 'dead';
export interface Fx { id: number; kind: FxKind; side: Side; room: OrganId; t: number; text: string }
export interface LogLine { id: number; at: number; text: string; tone: 'good' | 'bad' | 'plain' }
export type SoundCue = 'shoot' | 'hit' | 'heavy' | 'scab' | 'miss' | 'ticks' | 'feed' | 'dead' | 'mended';
export type FightWeather = 'ash_clear' | 'cinder_squall' | 'spore_drift' | 'blood_eclipse';
export type TinctureKind = 'salve' | 'bellows_oil' | 'ash_bile';
export interface Fight {
  rng: number; time: number; nextId: number;
  you: Beast; foe: Beast;
  weather: FightWeather;
  bossPhase: number;
  shots: Shot[]; fx: Fx[]; log: LogLine[];
  /** Sounds asked for since the screen last emptied the list. */
  cues: SoundCue[];
  outcome: null | 'won' | 'lost';
  ending: string;
  stats: { loosed: number; landed: number; taken: number; crewLost: number };
}

// --- Small helpers -------------------------------------------------------------------------
const rand = (s: Fight): number => {
  s.rng = (s.rng + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = <T,>(s: Fight, list: T[]): T => list[Math.floor(rand(s) * list.length)];
export const otherSide = (side: Side): Side => (side === 'you' ? 'foe' : 'you');
export const getRoom = (b: Beast, id: OrganId): Room => {
  const room = b.rooms.find((r) => r.id === id);
  if (!room) throw new Error(`${b.name} has no ${id}`);
  return room;
};
const findRoom = (b: Beast, id: OrganId): Room | undefined => b.rooms.find((r) => r.id === id);

const say = (s: Fight, text: string, tone: LogLine['tone'] = 'plain') => {
  s.log.push({ id: s.nextId++, at: s.time, text, tone });
  if (s.log.length > 40) s.log.shift();
};
const show = (s: Fight, kind: FxKind, side: Side, room: OrganId, text = '') => {
  s.fx.push({ id: s.nextId++, kind, side, room, t: 0, text });
};
/** Good news for one side is bad news for the other. */
const toneFor = (side: Side): LogLine['tone'] => (side === 'you' ? 'bad' : 'good');

/** The gap in the wall between two rooms, or null when they do not touch. */
export function getDoor(a: Room, b: Room): Point | null {
  const x0 = Math.max(a.x, b.x), x1 = Math.min(a.x + a.w, b.x + b.w);
  const y0 = Math.max(a.y, b.y), y1 = Math.min(a.y + a.h, b.y + b.h);
  if (x0 === x1 && y1 > y0) return { x: x0, y: (y0 + y1) / 2 };
  if (y0 === y1 && x1 > x0) return { x: (x0 + x1) / 2, y: y0 };
  return null;
}
export interface DoorInfo { a: OrganId; b: OrganId; key: string; x: number; y: number; upright: boolean }
export const getDoorKey = (a: OrganId, b: OrganId): string => (a < b ? `${a}:${b}` : `${b}:${a}`);
export function getDoors(b: Beast): DoorInfo[] {
  const out: DoorInfo[] = [];
  for (let i = 0; i < b.rooms.length; i++) {
    for (let j = i + 1; j < b.rooms.length; j++) {
      const a = b.rooms[i], c = b.rooms[j];
      const d = getDoor(a, c);
      if (!d) continue;
      out.push({ a: a.id, b: c.id, key: getDoorKey(a.id, c.id), x: d.x, y: d.y, upright: a.x + a.w === c.x || c.x + c.w === a.x });
    }
  }
  return out;
}
export const isDoorClosed = (b: Beast, a: OrganId, c: OrganId): boolean => Boolean(b.doorsClosed[getDoorKey(a, c)]);
export const getDoorChew = (b: Beast, a: OrganId, c: OrganId): number => b.doorChew[getDoorKey(a, c)] ?? 0;
export function toggleDoor(b: Beast, a: OrganId, c: OrganId): boolean {
  const ra = findRoom(b, a), rc = findRoom(b, c);
  if (!ra || !rc || !getDoor(ra, rc)) return false;
  const key = getDoorKey(a, c);
  if (b.doorsClosed[key]) {
    delete b.doorsClosed[key];
    delete b.doorChew[key];
    return false;
  }
  b.doorsClosed[key] = true;
  delete b.doorChew[key];
  return true;
}
export function setAllDoors(b: Beast, closed: boolean): void {
  if (!closed) {
    b.doorsClosed = {};
    b.doorChew = {};
    return;
  }
  for (const d of getDoors(b)) b.doorsClosed[d.key] = true;
}

/** Toggles all interior sphincter valves; opening all also seals open flank vents so the beast cannot silently drain. */
export function toggleAllValves(b: Beast): boolean {
  const anyClosed = getDoors(b).some((d) => isDoorClosed(b, d.a, d.b));
  if (anyClosed) {
    setAllDoors(b, false);
    closeAllVents(b);
    return false;
  }
  setAllDoors(b, true);
  return true;
}

export interface VentInfo {
  room: OrganId;
  edge: 'top' | 'bottom' | 'left' | 'right';
  x: number;
  y: number;
  upright: boolean;
}

const FLANK_VENT_EDGES: Partial<Record<OrganId, VentInfo['edge']>> = {
  scab: 'top',
  lungs: 'top',
  eye: 'top',
  crop: 'left',
  legs: 'bottom',
};

export function getVents(b: Beast): VentInfo[] {
  const out: VentInfo[] = [];
  for (const r of b.rooms) {
    const edge = FLANK_VENT_EDGES[r.id];
    if (!edge) continue;
    if (edge === 'top') out.push({ room: r.id, edge, x: r.x + r.w / 2, y: r.y, upright: false });
    else if (edge === 'bottom') out.push({ room: r.id, edge, x: r.x + r.w / 2, y: r.y + r.h, upright: false });
    else if (edge === 'left') out.push({ room: r.id, edge, x: r.x, y: r.y + r.h / 2, upright: true });
    else out.push({ room: r.id, edge, x: r.x + r.w, y: r.y + r.h / 2, upright: true });
  }
  return out;
}

export const isVentOpen = (b: Beast, room: OrganId): boolean => Boolean(b.ventsOpen[room]);

export function toggleVent(b: Beast, room: OrganId): boolean {
  if (!FLANK_VENT_EDGES[room] || !findRoom(b, room)) return false;
  if (b.ventsOpen[room]) {
    delete b.ventsOpen[room];
    return false;
  }
  b.ventsOpen[room] = true;
  return true;
}

export function closeAllVents(b: Beast): void {
  b.ventsOpen = {};
}

const neighbours = (b: Beast, room: Room): Room[] => b.rooms.filter((r) => r !== room && getDoor(room, r));

function findRoute(b: Beast, from: OrganId, to: OrganId): OrganId[] {
  const prev = new Map<OrganId, OrganId | null>([[from, null]]);
  const queue: OrganId[] = [from];
  while (queue.length) {
    const at = queue.shift()!;
    if (at === to) break;
    for (const n of neighbours(b, getRoom(b, at))) {
      if (!prev.has(n.id)) { prev.set(n.id, at); queue.push(n.id); }
    }
  }
  const route: OrganId[] = [];
  for (let at: OrganId | null | undefined = to; at; at = prev.get(at)) route.unshift(at);
  return route;
}

/** Where the n-th body stands in a room, so nobody stands on anybody. */
const getSlot = (room: Room, n: number, yAt: number): Point => {
  const places = room.w === 2 ? 5 : 3;
  return { x: room.x + ((n % places) + 0.5) * (room.w / places), y: room.y + yAt };
};

// --- Setting up ----------------------------------------------------------------------------
function makeBeast(side: Side, def: BeastDef): Beast {
  const b: Beast = {
    side, def, name: def.name,
    blood: Math.max(1, Math.min(def.blood, def.startBlood ?? def.blood)), maxBlood: def.blood, breath: 100, breathSynced: 100,
    scab: 0, scabGrow: 0, frenzy: 0, pulseMax: 0, pulseUsed: 0, want: { ...def.want },
    rooms: def.rooms.map((r) => ({ id: r.id, x: r.x, y: r.y, w: r.w, h: r.h, hp: r.hp, maxHp: r.hp, pulse: 0, mend: 0, rot: 0, wound: 0, rotBite: 0, air: 100 })),
    crew: [], ticks: [],
    weapons: def.weapons.map((id, i) => ({ id, on: def.weaponsOn[i], fed: false, charge: 0, target: null, queued: 0, gap: 0 })),
    doorsClosed: {}, doorChew: {}, ventsOpen: {},
    holdFire: false, thinkAt: 0, hasFed: false,
  };
  b.crew = def.crew.map((c, i) => {
    const room = getRoom(b, def.crewStart[i] ?? 'heart');
    const savedStation = c.station && findRoom(b, c.station) ? c.station : room.id;
    return {
      id: i, name: c.name, trade: c.trade, hp: Math.max(1, Math.min(CREW_HP, c.hp ?? CREW_HP)),
      ...getSlot(room, i, 0.72), room: room.id, dest: room.id, path: [], task: 'idle', fated: false,
      mastery: {
        eye: c.mastery?.eye ?? 0,
        gut: c.mastery?.gut ?? 0,
        scab: c.mastery?.scab ?? 0,
        legs: c.mastery?.legs ?? 0,
      },
      station: savedStation,
    };
  });
  sharePulse(b);
  b.scab = getMaxScab(b);
  return b;
}

export function createFight(
  seed: number,
  you: BeastDef = YOUR_BEAST,
  foe: BeastDef = FOE_BEAST,
  weather: FightWeather = 'ash_clear',
): Fight {
  const s: Fight = {
    rng: seed >>> 0, time: 0, nextId: 1, you: makeBeast('you', you), foe: makeBeast('foe', foe),
    weather, bossPhase: 0,
    shots: [], fx: [], log: [], cues: [], outcome: null, ending: '',
    stats: { loosed: 0, landed: 0, taken: 0, crewLost: 0 },
  };
  say(s, `${s.foe.name} turns its head. It has your scent.`);
  return s;
}

// --- Readers the screen uses ---------------------------------------------------------------
export const getMaxScab = (b: Beast): number => Math.floor(getRoom(b, 'scab').pulse / PULSE_PER_SCAB);
/** Someone fit to work the organ: standing in it, unharried. */
export const isCrewed = (b: Beast, id: OrganId): boolean =>
  getRoom(b, id).hp > 0 && b.crew.some((c) => c.room === id && c.task === 'crew');
export const isMasteryStation = (id: OrganId): id is MasteryStation =>
  id === 'eye' || id === 'gut' || id === 'scab' || id === 'legs';
export const getCrewMasteryRank = (c: Crew, id: MasteryStation): 0 | 1 | 2 => {
  const xp = c.mastery[id] ?? 0;
  return xp >= MASTERY_XP_RANK2 ? 2 : xp >= MASTERY_XP_RANK1 ? 1 : 0;
};
export const getStationMasteryRank = (b: Beast, id: OrganId): 0 | 1 | 2 => {
  if (!isMasteryStation(id) || getRoom(b, id).hp <= 0) return 0;
  let best: 0 | 1 | 2 = 0;
  for (const c of b.crew) {
    if (c.room === id && c.task === 'crew') {
      const r = getCrewMasteryRank(c, id);
      if (r > best) best = r;
    }
  }
  return best;
};
const grantStationXp = (b: Beast, id: MasteryStation, xp: number) => {
  for (const c of b.crew) {
    if (c.room === id && c.task === 'crew') {
      c.mastery[id] = Math.min(MASTERY_XP_RANK2, c.mastery[id] + xp);
    }
  }
};
export const getDodge = (b: Beast): number => {
  const legs = getRoom(b, 'legs');
  const crewed = legs.pulse > 0 && isCrewed(b, 'legs');
  return legs.pulse * DODGE_PER_LEG + (crewed ? DODGE_CREW + getStationMasteryRank(b, 'legs') * MASTERY_DODGE_PER_RANK : 0);
};
export const isBlind = (b: Beast): boolean => getRoom(b, 'eye').hp <= 0;
export const getFeedBlood = (b: Beast): number => FEED_BLOOD + (b.def.mods?.feedBloodBonus ?? 0);
export const getFeedFrenzy = (b: Beast): number => FEED_FRENZY + (b.def.mods?.feedFrenzyBonus ?? 0);
export const getScabRegrow = (b: Beast): number => SCAB_REGROW * (b.def.mods?.scabRegrowMult ?? 1);
export const getRotStarvesAt = (b: Beast): number => b.def.mods?.rotStarvesAt ?? BREATH_ROT_STARVES;
export const getHitChance = (from: Beast, at: Beast): number =>
  Math.max(0.1, Math.min(1, 1 - getDodge(at) + (isCrewed(from, 'eye') ? AIM_CREW + getStationMasteryRank(from, 'eye') * MASTERY_AIM_PER_RANK + (from.def.mods?.aimCrewBonus ?? 0) : 0)));
export const getGutWant = (b: Beast): number => b.weapons.reduce((n, w) => n + (w.on ? WEAPONS[w.id].pulse : 0), 0);
export const getWant = (b: Beast, id: PulseOrgan): number => (id === 'gut' ? getGutWant(b) : b.want[id]);
export const getSparePulse = (b: Beast): number => b.pulseMax - b.pulseUsed;
export const isCharged = (w: Weapon): boolean => w.charge >= WEAPONS[w.id].charge;

/** Pulse goes to the organs in this order, so a failing heart starves the crop and legs first. */
export const PULSE_ORDER: PulseOrgan[] = ['lungs', 'gut', 'scab', 'legs', 'crop'];

function sharePulse(b: Beast) {
  b.pulseMax = getRoom(b, 'heart').hp * PULSE_PER_HEART + (isCrewed(b, 'heart') ? HEART_CREW_PULSE : 0);
  let left = b.pulseMax;
  for (const id of PULSE_ORDER) {
    const room = findRoom(b, id);
    if (!room) continue;
    room.pulse = Math.max(0, Math.min(getWant(b, id), room.hp, left));
    left -= room.pulse;
  }
  b.pulseUsed = b.pulseMax - left;
  let gut = getRoom(b, 'gut').pulse;
  for (const w of b.weapons) {
    const cost = WEAPONS[w.id].pulse;
    w.fed = w.on && cost <= gut;
    if (w.fed) gut -= cost;
  }
}

// --- Orders --------------------------------------------------------------------------------
export function orderCrew(b: Beast, crewId: number, to: OrganId) {
  const c = b.crew.find((k) => k.id === crewId);
  const room = findRoom(b, to);
  if (!c || !room) return;
  c.fated = false;
  c.dest = to;
  const taken = b.crew.filter((k) => k !== c && k.dest === to);
  // The first place nobody else has claimed
  let slot = getSlot(room, 0, 0.72);
  for (let i = 0; i < 5; i++) {
    slot = getSlot(room, i, 0.72);
    const at = slot;
    if (!taken.some((k) => { const end = k.path[k.path.length - 1] ?? k; return Math.abs(end.x - at.x) < 0.15; })) break;
  }
  const route = findRoute(b, c.room, to);
  c.path = [];
  for (let i = 1; i < route.length; i++) {
    const door = getDoor(getRoom(b, route[i - 1]), getRoom(b, route[i]))!;
    c.path.push({ ...door, room: route[i] });
  }
  c.path.push({ ...slot, room: to });
}

export function orderCrewGroup(b: Beast, crewIds: readonly number[], to: OrganId) {
  for (const id of crewIds) orderCrew(b, id, to);
}

export function saveStations(b: Beast) {
  for (const c of b.crew) c.station = c.dest;
}

export function returnToStations(b: Beast) {
  for (const c of b.crew) {
    if (c.dest !== c.station || c.room !== c.station || c.fated) orderCrew(b, c.id, c.station);
  }
}

/** Why the pulse cannot go up, or '' when it can. */
export function getPulseRefusal(b: Beast, id: PulseOrgan): string {
  const room = findRoom(b, id);
  if (!room) return 'No such organ';
  if (id === 'gut') return b.weapons.every((w) => w.on) ? 'Every weapon is already on' : '';
  if (b.want[id] >= room.maxHp) return `${ORGANS[id].name} takes no more pulse`;
  if (b.want[id] >= room.hp) return `${ORGANS[id].name} is too hurt to take more`;
  if (getSparePulse(b) < 1) return 'No pulse to spare';
  return '';
}
export function changePulse(b: Beast, id: Exclude<PulseOrgan, 'gut'>, by: 1 | -1): string {
  if (by > 0) {
    const no = getPulseRefusal(b, id);
    if (no) return no;
  }
  b.want[id] = Math.max(0, b.want[id] + by);
  sharePulse(b);
  return '';
}
export function getWeaponRefusal(b: Beast, slot: number): string {
  const w = b.weapons[slot];
  if (w.on) return '';
  const cost = WEAPONS[w.id].pulse;
  if (getSparePulse(b) < cost) return `${WEAPONS[w.id].name} needs ${cost} pulse to spare`;
  if (getRoom(b, 'gut').hp < getGutWant(b) + cost) return 'The gut is too hurt to pressurize it';
  return '';
}
export function toggleWeapon(b: Beast, slot: number): string {
  const no = getWeaponRefusal(b, slot);
  if (no) return no;
  b.weapons[slot].on = !b.weapons[slot].on;
  sharePulse(b);
  return '';
}
export const aimWeapon = (b: Beast, slot: number, target: OrganId | null) => { b.weapons[slot].target = target; };

/** Why this one cannot be fed to the beast, or ''. */
export function getFeedRefusal(b: Beast, crewId: number): string {
  if (!b.crew.some((c) => c.id === crewId)) return 'Nobody to feed';
  if (b.crew.length < 2) return 'Somebody has to drive';
  return '';
}
export function feedCrew(b: Beast, crewId: number): string {
  const no = getFeedRefusal(b, crewId);
  if (no) return no;
  orderCrew(b, crewId, 'maw');
  b.crew.find((c) => c.id === crewId)!.fated = true;
  return '';
}

export function useTincture(s: Fight, kind: TinctureKind): string {
  if (s.outcome) return 'The fight is already over';
  if (kind === 'salve') {
    s.you.blood = Math.min(s.you.maxBlood, s.you.blood + 6);
    for (const c of s.you.crew) c.hp = Math.min(CREW_HP, c.hp + 25);
    for (const r of s.you.rooms) r.wound = 0;
    s.cues.push('mended');
    show(s, 'feed', 'you', 'heart', '+6');
    say(s, 'Tallow Salve seals your hull and steadies the crew.', 'good');
    return '';
  }
  if (kind === 'bellows_oil') {
    s.you.breath = 100;
    s.you.breathSynced = 100;
    for (const r of s.you.rooms) r.air = 100;
    s.you.frenzy = Math.max(s.you.frenzy, 5);
    const maxScab = getMaxScab(s.you);
    if (s.you.scab < maxScab) s.you.scab++;
    s.cues.push('mended');
    show(s, 'feed', 'you', 'lungs', 'AIR');
    say(s, 'Bellows Oil floods the lungs and stokes the heart!', 'good');
    return '';
  }
  s.foe.blood = Math.max(0, s.foe.blood - 2);
  if (s.foe.scab > 0) { s.foe.scab--; s.foe.scabGrow = 0; }
  const foeGut = getRoom(s.foe, 'gut');
  if (foeGut.rot < ROT_START) foeGut.rot = ROT_START;
  s.cues.push('heavy');
  show(s, 'heavy', 'foe', 'gut', '-2');
  say(s, 'Ash-Bile splashes across the foe’s gut!', 'good');
  judge(s);
  return '';
}

// --- One step of the world -----------------------------------------------------------------
export function stepFight(s: Fight, dt: number = FIXED_DT) {
  for (const f of s.fx) f.t += dt;
  s.fx = s.fx.filter((f) => f.t < 1.4);
  if (s.outcome) return;
  s.time += dt;
  if (s.time >= s.foe.thinkAt) thinkFor(s, s.foe);
  for (const b of [s.you, s.foe]) {
    sharePulse(b);
    stepBody(s, b, dt);
    stepCrew(s, b, dt);
    stepTicks(s, b, dt);
    stepWeapons(s, b, dt);
  }
  for (const shot of s.shots) shot.t += dt / SHOT_FLIGHT;
  const landed = s.shots.filter((k) => k.t >= 1);
  s.shots = s.shots.filter((k) => k.t < 1);
  for (const shot of landed) landShot(s, shot);
  if (s.bossPhase === 0 && s.foe.name === 'The Pale Sovereign' && s.foe.blood > 0 && s.foe.blood <= s.foe.maxBlood * 0.5) {
    s.bossPhase = 1;
    s.foe.frenzy = Math.max(s.foe.frenzy, 8);
    s.foe.scab = Math.max(s.foe.scab, getMaxScab(s.foe));
    s.foe.scabGrow = 0;
    s.cues.push('feed');
    show(s, 'heavy', 'foe', 'heart', 'AWAKENS');
    say(s, 'The Pale Sovereign sheds its shroud! Its scab hardens and its blood boils.', 'bad');
  }
  clearDead(s, s.you);
  clearDead(s, s.foe);
  judge(s);
}

function stepBody(s: Fight, b: Beast, dt: number) {
  const mods = b.def.mods;
  const lungs = getRoom(b, 'lungs');
  const haste = (id: OrganId) => (isCrewed(b, id) ? 1 + CREW_HASTE : 1);
  const weatherBreath = s.weather === 'cinder_squall' ? 1.25 : 1;
  const breathLoss = BREATH_LOSS * (mods?.breathLossMult ?? 1) * weatherBreath;
  // Honor direct b.breath writes (tests/scripts) before stepping per-room O2 pressure
  if (Math.abs(b.breath - b.breathSynced) > 0.001) {
    const synced = Math.max(0, Math.min(100, b.breath));
    for (const r of b.rooms) r.air = synced;
  }
  const baseAirDelta = dt * (lungs.pulse > 0 ? BREATH_GAIN * haste('lungs') : -breathLoss);
  for (const r of b.rooms) {
    r.air += baseAirDelta;
    if (isVentOpen(b, r.id)) r.air -= VENT_DRAIN * dt;
  }
  const flow = new Map<OrganId, number>();
  const flowRate = Math.min(0.45, AIR_EQUALIZE * dt);
  for (const d of getDoors(b)) {
    if (isDoorClosed(b, d.a, d.b)) continue;
    const ra = getRoom(b, d.a);
    const rc = getRoom(b, d.b);
    const delta = (ra.air - rc.air) * flowRate;
    flow.set(d.a, (flow.get(d.a) ?? 0) - delta);
    flow.set(d.b, (flow.get(d.b) ?? 0) + delta);
  }
  let airSum = 0;
  for (const r of b.rooms) {
    r.air = Math.max(0, Math.min(100, r.air + (flow.get(r.id) ?? 0)));
    airSum += r.air;
  }
  b.breath = airSum / Math.max(1, b.rooms.length);
  b.breathSynced = b.breath;
  b.frenzy = Math.max(0, b.frenzy - dt);
  if (b.hasFed && b.frenzy <= 0 && mods?.hungerDrain) b.blood -= mods.hungerDrain * dt;

  const max = getMaxScab(b);
  const regrow = getScabRegrow(b);
  if (b.scab > max) b.scab = max;
  if (b.scab < max) {
    const scabHaste = isCrewed(b, 'scab') ? 1 + CREW_HASTE + getStationMasteryRank(b, 'scab') * MASTERY_HASTE_PER_RANK : 1;
    b.scabGrow += dt * scabHaste;
    if (b.scabGrow >= regrow) { b.scab++; b.scabGrow = 0; grantStationXp(b, 'scab', 2.5); }
  } else b.scabGrow = 0;

  const woundDrain = WOUND_DRAIN * (mods?.woundDrainMult ?? 1) * (s.weather === 'blood_eclipse' ? 1.3 : 1);
  const rotStarves = getRotStarvesAt(b);
  const rotBite = ROT_BITE * (mods?.rotBiteMult ?? 1);
  const rotSpread = ROT_SPREAD_CHANCE * (mods?.rotSpreadMult ?? 1);
  const rotGrow = ROT_GROWTH * (s.weather === 'spore_drift' ? 1.35 : 1);

  for (const r of b.rooms) {
    if (r.wound > 0) b.blood -= woundDrain * dt;
    if (r.rot <= 0) continue;
    const rotDelta = r.air < rotStarves ? -(ROT_STARVE + (isVentOpen(b, r.id) ? VENT_ROT_SNUFF : 0)) : rotGrow;
    r.rot = Math.max(0, Math.min(100, r.rot + dt * rotDelta));
    if (r.rot >= 50 && r.hp > 0) {
      r.rotBite += dt;
      if (r.rotBite >= rotBite) { r.rotBite = 0; hurtOrgan(s, b, r, 1); }
    }
    if (r.rot >= ROT_SPREAD_AT && rand(s) < rotSpread * dt) {
      const clean = neighbours(b, r).filter((n) => n.rot <= 0);
      if (clean.length) {
        const to = pick(s, clean);
        if (isDoorClosed(b, r.id, to.id) && rand(s) >= DOOR_ROT_MULT) continue;
        to.rot = 25;
        say(s, `Rot spreads to ${ownWord(b)} ${ORGANS[to.id].name.toLowerCase()}.`, toneFor(b.side));
      }
    }
  }
}

const ownWord = (b: Beast): string => (b.side === 'you' ? 'your' : 'its');

const isMany = (id: OrganId): boolean => id === 'lungs' || id === 'legs';

function hurtOrgan(s: Fight, b: Beast, r: Room, by: number) {
  if (r.hp <= 0) return;
  r.hp = Math.max(0, r.hp - by);
  r.mend = 0;
  if (r.hp === 0) say(s, b.side === 'you' ? `Your ${ORGANS[r.id].name.toLowerCase()} ${isMany(r.id) ? 'fail' : 'fails'}!` : `${b.name}'s ${ORGANS[r.id].name.toLowerCase()} ${isMany(r.id) ? 'fail' : 'fails'}.`, toneFor(b.side));
}

/** What someone standing in a room turns to first. */
function chooseTask(b: Beast, c: Crew): CrewTask {
  if (c.path.length) return c.fated ? 'fated' : 'walk';
  const r = getRoom(b, c.room);
  if (b.ticks.some((t) => t.room === r.id)) return 'fight';
  if (r.rot > 0) return 'burn';
  if (r.wound > 0) return 'staunch';
  if (r.hp < r.maxHp) return 'mend';
  if (r.id === 'crop' && r.pulse > 0 && c.hp < CREW_HP) return 'heal';
  return r.maxHp > 0 && r.id !== 'crop' ? 'crew' : 'idle';
}

function stepCrew(s: Fight, b: Beast, dt: number) {
  for (const c of b.crew) {
    let walk = CREW_SPEED * (c.trade === 'drover' ? DROVER_SPEED : 1) * dt;
    while (walk > 0 && c.path.length) {
      const next = c.path[0];
      const d = Math.hypot(next.x - c.x, next.y - c.y);
      if (d <= walk) { c.x = next.x; c.y = next.y; c.room = next.room; c.path.shift(); walk -= d; }
      else { c.x += ((next.x - c.x) / d) * walk; c.y += ((next.y - c.y) / d) * walk; walk = 0; }
    }
    c.task = chooseTask(b, c);
    const r = getRoom(b, c.room);
    const twice = (trade: Trade) => (c.trade === trade ? TRADE_BONUS : 1);
    if (c.task === 'fight') {
      const foe = b.ticks.find((t) => t.room === r.id);
      if (foe) foe.hp -= CREW_HURT * twice('butcher') * dt;
    } else if (c.task === 'burn') {
      r.rot = Math.max(0, r.rot - BURN_RATE * (s.weather === 'spore_drift' ? 0.85 : 1) * twice('stoker') * dt);
    } else if (c.task === 'staunch') {
      r.wound = Math.max(0, r.wound - STAUNCH_RATE * (b.def.mods?.staunchRateMult ?? 1) * twice('suturer') * dt);
    } else if (c.task === 'mend') {
      r.mend += (dt / MEND_TIME) * twice('suturer');
      if (r.mend >= 1) { r.mend = 0; r.hp++; if (b.side === 'you') s.cues.push('mended'); }
    }
    if (r.id === 'crop' && r.pulse > 0 && !c.path.length) {
      const hurt = c.hp < CREW_HP;
      c.hp = Math.min(CREW_HP, c.hp + CROP_HEAL * (b.def.mods?.cropHealMult ?? 1) * dt);
      if (hurt && b.def.mods?.cropBloodDrain) b.blood -= b.def.mods.cropBloodDrain * dt;
    }
    if (r.rot > 0 && c.trade !== 'stoker') c.hp -= ROT_HURT * dt;
    if (r.air < BREATH_CHOKE) c.hp -= CHOKE_HURT * dt;
  }
  const meal = b.crew.find((c) => c.fated && !c.path.length && c.room === 'maw');
  if (meal) swallow(s, b, meal);
}

function swallow(s: Fight, b: Beast, c: Crew) {
  const gain = getFeedBlood(b);
  b.crew = b.crew.filter((k) => k !== c);
  b.blood = Math.min(b.maxBlood, b.blood + gain);
  b.frenzy = getFeedFrenzy(b);
  b.hasFed = true;
  if (b.side === 'you') s.stats.crewLost++;
  s.cues.push('feed');
  show(s, 'feed', b.side, 'maw', `+${gain}`);
  say(s, b.side === 'you' ? `${b.name} swallows ${c.name}. Its blood is up.` : `${b.name} swallows one of its own. Its blood is up.`, 'bad');
}

function stepTicks(s: Fight, b: Beast, dt: number) {
  for (const t of b.ticks) {
    if (getRoom(b, t.room).air < BREATH_CHOKE) t.hp -= CHOKE_HURT * 1.4 * dt;
    if (t.lunge > 0) t.lunge = Math.max(0, t.lunge - dt * 4);
    if (t.path.length) {
      let walk = CREW_SPEED * 0.85 * dt;
      while (walk > 0 && t.path.length) {
        const next = t.path[0];
        const d = Math.hypot(next.x - t.x, next.y - t.y);
        if (d <= walk) {
          if (next.room !== t.room && isDoorClosed(b, t.room, next.room)) {
            t.x = next.x;
            t.y = next.y;
            const victim = b.crew.find((c) => c.room === t.room && !c.path.length);
            if (victim) {
              victim.hp -= TICK_HURT * dt;
              if (t.lunge <= 0) t.lunge = 1;
            } else {
              const key = getDoorKey(t.room, next.room);
              b.doorChew[key] = (b.doorChew[key] ?? 0) + dt;
              if (t.lunge <= 0) t.lunge = 0.85;
              if (b.doorChew[key] >= DOOR_CHEW_TIME) {
                delete b.doorsClosed[key];
                delete b.doorChew[key];
                s.cues.push('hit');
                show(s, 'hit', b.side, next.room, 'BREACH');
                say(s, `Ticks breach the seal into ${ownWord(b)} ${ORGANS[next.room].name.toLowerCase()}!`, toneFor(b.side));
                t.room = next.room;
                t.path.shift();
              }
            }
            walk = 0;
            break;
          }
          t.x = next.x; t.y = next.y; t.room = next.room; t.path.shift(); walk -= d;
        } else { t.x += ((next.x - t.x) / d) * walk; t.y += ((next.y - t.y) / d) * walk; walk = 0; }
      }
      continue;
    }
    const victim = b.crew.find((c) => c.room === t.room && !c.path.length);
    if (victim) {
      victim.hp -= TICK_HURT * dt;
      if (t.lunge <= 0) t.lunge = 1;
      continue;
    }
    const r = getRoom(b, t.room);
    t.chew += dt;
    if (t.chew < TICK_CHEW) continue;
    t.chew = 0;
    if (r.hp > 0) {
      t.lunge = 1;
      hurtOrgan(s, b, r, 1);
      show(s, 'hit', b.side, r.id, '-1');
      continue;
    }
    // Nothing left to eat here — skitter through an open doorway, or chew a sealed one if trapped
    const adj = neighbours(b, r);
    const openAdj = adj.filter((n) => !isDoorClosed(b, r.id, n.id));
    const to = pick(s, openAdj.length ? openAdj : adj);
    const door = getDoor(r, to);
    const n = b.ticks.filter((k) => k !== t && k.room === to.id).length;
    const slot = getSlot(to, n, 0.42);
    t.path = door ? [{ ...door, room: to.id }, { ...slot, room: to.id }] : [{ ...slot, room: to.id }];
  }
}

function stepWeapons(s: Fight, b: Beast, dt: number) {
  const mods = b.def.mods;
  const rotBoost = mods?.rotChargeBonus && b.rooms.some((r) => r.rot > 0) ? 1 + mods.rotChargeBonus : 1;
  const weatherCharge = s.weather === 'blood_eclipse' ? 1.15 : s.weather === 'cinder_squall' ? 1.1 : 1;
  const gutHaste = isCrewed(b, 'gut') ? 1 + CREW_HASTE + getStationMasteryRank(b, 'gut') * MASTERY_HASTE_PER_RANK : 1;
  const rate = (b.frenzy > 0 ? FRENZY_RATE : 1) * gutHaste * rotBoost * weatherCharge;
  const strayChance = mods?.blindStray ?? BLIND_STRAY;
  const aimVal = AIM_CREW + getStationMasteryRank(b, 'eye') * MASTERY_AIM_PER_RANK + (mods?.aimCrewBonus ?? 0);
  for (const w of b.weapons) {
    const def = WEAPONS[w.id];
    if (w.queued > 0) {
      w.gap -= dt;
      if (w.gap <= 0 && w.target) {
        w.queued--;
        w.gap = SHOT_GAP;
        const at = isBlind(b) && rand(s) < strayChance ? pick(s, (b.side === 'you' ? s.foe : s.you).rooms).id : w.target;
        s.shots.push({ id: s.nextId++, from: b.side, weapon: w.id, target: at, t: 0, aim: isCrewed(b, 'eye') ? aimVal : 0 });
        grantStationXp(b, 'gut', 0.6);
        s.cues.push('shoot');
        if (b.side === 'you') s.stats.loosed++;
        if (def.ticks && mods?.tickSelfChance && rand(s) < mods.tickSelfChance) {
          const gut = getRoom(b, 'gut');
          const n = b.ticks.filter((t) => t.room === 'gut').length;
          b.ticks.push({ id: s.nextId++, hp: TICK_HP, room: 'gut', chew: 0, path: [], lunge: 0, ...getSlot(gut, n, 0.42) });
          s.cues.push('ticks');
          show(s, 'ticks', b.side, 'gut', 'hatched!');
          say(s, `A tick hatches inside ${ownWord(b)} gut!`, toneFor(b.side));
        }
      }
      continue;
    }
    if (!w.fed) { w.charge = Math.max(0, w.charge - dt * 2); continue; }
    w.charge = Math.min(def.charge, w.charge + dt * rate);
    if (!isCharged(w) || !w.target || b.holdFire) continue;
    w.charge = 0;
    w.queued = def.shots;
    w.gap = 0;
  }
}

function landShot(s: Fight, shot: Shot) {
  const from = s[shot.from];
  const at = shot.from === 'you' ? s.foe : s.you;
  const def = WEAPONS[shot.weapon];
  const r = getRoom(at, shot.target);
  const chance = Math.max(0.1, Math.min(1, 1 - getDodge(at) + shot.aim));
  if (rand(s) >= chance) { grantStationXp(at, 'legs', 2.5); s.cues.push('miss'); show(s, 'miss', at.side, r.id, 'missed'); return; }
  grantStationXp(from, 'eye', 1);
  if (at.scab > 0 && !def.pierce) {
    at.scab--;
    if (!at.def.mods?.keepScabGrow) at.scabGrow = 0;
    s.cues.push('scab');
    show(s, 'scab', at.side, r.id, 'scab');
    return;
  }
  if (shot.from === 'you') s.stats.landed++; else s.stats.taken++;
  if (def.damage > 0) {
    at.blood -= def.damage;
    hurtOrgan(s, at, r, def.damage);
    for (const c of at.crew) if (c.room === r.id) c.hp -= def.damage * 8;
    s.cues.push(def.damage > 1 ? 'heavy' : 'hit');
    show(s, def.damage > 1 ? 'heavy' : 'hit', at.side, r.id, `-${def.damage}`);
  }
  if (def.rot && rand(s) < def.rot && r.rot < ROT_START) {
    r.rot = ROT_START;
    say(s, at.side === 'you' ? `Rot takes hold in your ${ORGANS[r.id].name.toLowerCase()}.` : `Rot takes hold in its ${ORGANS[r.id].name.toLowerCase()}.`, toneFor(at.side));
  }
  const woundChance = def.damage > 0 && from.def.mods?.extraWoundChance
    ? Math.min(1, (def.wound ?? 0) + from.def.mods.extraWoundChance)
    : (def.wound ?? 0);
  if (woundChance > 0 && rand(s) < woundChance) {
    r.wound = 100;
    say(s, at.side === 'you' ? `Your ${ORGANS[r.id].name.toLowerCase()} ${isMany(r.id) ? 'are' : 'is'} bleeding.` : `Its ${ORGANS[r.id].name.toLowerCase()} ${isMany(r.id) ? 'are' : 'is'} bleeding.`, toneFor(at.side));
  }
  if (def.ticks) {
    for (let i = 0; i < def.ticks; i++) {
      const n = at.ticks.filter((t) => t.room === r.id).length;
      at.ticks.push({ id: s.nextId++, hp: TICK_HP, room: r.id, chew: 0, path: [], lunge: 0, ...getSlot(r, n, 0.42) });
    }
    s.cues.push('ticks');
    show(s, 'ticks', at.side, r.id, 'ticks!');
    say(s, `Ticks burst out in ${ownWord(at)} ${ORGANS[r.id].name.toLowerCase()}!`, toneFor(at.side));
  }
}

function clearDead(s: Fight, b: Beast) {
  b.ticks = b.ticks.filter((t) => t.hp > 0);
  for (const c of b.crew) {
    if (c.hp > 0) continue;
    if (b.side === 'you') { s.stats.crewLost++; say(s, `${c.name} is dead.`, 'bad'); } else say(s, `One of ${b.name}'s crew is dead.`, 'good');
    s.cues.push('dead');
    show(s, 'dead', b.side, c.room, '');
  }
  b.crew = b.crew.filter((c) => c.hp > 0);
}

function judge(s: Fight) {
  const { you, foe } = s;
  // When both fall together the pilgrim's beast falls too: a dead beast carries nobody home
  if (you.blood <= 0) { s.outcome = 'lost'; s.ending = `${you.name} folds at the knees and does not get up.`; }
  else if (!you.crew.length) { s.outcome = 'lost'; s.ending = `Nobody is left to drive ${you.name}. It wanders off into the ash.`; }
  else if (foe.blood <= 0) { s.outcome = 'won'; s.ending = `${foe.name} goes down in its own shadow.`; }
  else if (!foe.crew.length) { s.outcome = 'won'; s.ending = `${foe.name} has no one left to drive it. It lies down and waits.`; }
  if (you.blood < 0) you.blood = 0;
  if (foe.blood < 0) foe.blood = 0;
}

// --- A mind for a beast: the foe always, and the bots that test the balance ------------------
/** Sends hands where they are needed, and the rest to work the organs that matter. */
export function commandCrew(b: Beast) {
  const free = b.crew.filter((c) => !c.fated);
  const hurt = findRoom(b, 'crop');
  for (const c of [...free]) {
    if (!hurt || c.hp > (c.dest === 'crop' ? 80 : 30)) continue;
    if (c.dest !== 'crop') orderCrew(b, c.id, 'crop');
    free.splice(free.indexOf(c), 1);
  }
  const need = (r: Room): number => {
    const here = b.ticks.filter((t) => t.room === r.id).length;
    if (here) return 100 + here;
    if (r.rot > 0) return 80 + r.rot / 10;
    if (r.wound > 0) return 70;
    if (r.hp < r.maxHp) return (r.id === 'heart' || r.id === 'lungs' ? 60 : r.id === 'gut' || r.id === 'scab' ? 50 : 40) - r.hp;
    return 0;
  };
  const jobs = b.rooms.map((r) => ({ id: r.id, need: need(r), room: r })).filter((j) => j.need > 0).sort((p, q) => q.need - p.need);
  const send = (id: OrganId, suits?: (c: Crew) => boolean) => {
    if (!free.length) return;
    const room = getRoom(b, id);
    const cost = (c: Crew) => Math.hypot(c.x - room.x - room.w / 2, c.y - room.y - 0.5) - (suits?.(c) ? 4 : 0) - (c.dest === id ? 1.5 : 0);
    const c = free.reduce((best, k) => (cost(k) < cost(best) ? k : best));
    free.splice(free.indexOf(c), 1);
    if (c.dest !== id) orderCrew(b, c.id, id);
  };
  for (const j of jobs) {
    if (j.need >= 100) { send(j.id, (c) => c.trade === 'butcher'); send(j.id); }
    else if (j.need >= 80) send(j.id, (c) => c.trade === 'stoker');
    else send(j.id, (c) => c.trade === 'suturer');
  }
  for (const id of ['heart', 'gut', 'legs', 'eye'] as OrganId[]) send(id);
}

const FOE_AIMS: OrganId[] = ['heart', 'gut', 'gut', 'scab', 'scab', 'lungs', 'legs', 'crop', 'eye', 'throat'];

function thinkFor(s: Fight, b: Beast) {
  b.thinkAt = s.time + 1.2;
  commandCrew(b);
  const prey = b.side === 'you' ? s.foe : s.you;
  for (const w of b.weapons) {
    if (w.queued > 0) continue;
    if (!w.target || rand(s) < 0.15) {
      const aims = FOE_AIMS.filter((id) => findRoom(prey, id));
      w.target = pick(s, aims);
    }
  }
  if (!b.hasFed && b.blood < b.maxBlood * 0.3 && b.crew.length > 1) {
    const last = b.crew.reduce((p, c) => (c.hp < p.hp ? c : p));
    if (!b.crew.some((c) => c.fated)) feedCrew(b, last.id);
  }
}
