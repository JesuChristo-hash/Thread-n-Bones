/**
 * Howdah: the rules of one fight. Both beasts run on the same code, so whatever hurts one hurts
 * the other. No DOM, no Math.random: every roll comes from the seed, and the same seed with the
 * same orders gives the same fight. `stepFight` changes the state in place.
 */
import {
  AIM_CREW, BLIND_STRAY, BREATH_CHOKE, BREATH_GAIN, BREATH_LOSS, BREATH_ROT_STARVES, BURN_RATE,
  CHOKE_HURT, CREW_HASTE, CREW_HP, CREW_HURT, CREW_SPEED, CROP_HEAL, DODGE_CREW, DODGE_PER_LEG,
  DOOR_CHEW_TIME, DOOR_ROT_MULT, DROVER_SPEED, FEED_BLOOD, FEED_FRENZY, FOE_BEAST, FRENZY_RATE,
  HEART_CREW_PULSE, MEND_TIME, ORGANS, PULSE_PER_HEART, PULSE_PER_SCAB,
  RACE_AIM_PER_GAP, RACE_ASH_BLOOD_DRAIN, RACE_CHOKE_LEAD, RACE_CREW_GAIN, RACE_DRAG_RATE,
  RACE_EXTRA_PULSE_GAIN, RACE_GAP_FREE, RACE_MAX_AIM_PENALTY, RACE_RUINED_LEGS_CHARGE_MULT,
  RACE_START_LEAD, RACE_WARN_LEAD,
  BODY_ANOXIA_DPS, BODY_BPM_MAX, BODY_BPM_MIN, BODY_BPM_NORMAL, BODY_CLAMP_BLEED_FLOOR,
  BODY_CLOT_BPM, BODY_CLOT_RATE_BASE, BODY_CLOT_RATE_SLOPE, BODY_COLLAPSE_TIME,
  BODY_FALTER_FLOW_MULT, BODY_FALTER_STRAIN, BODY_LITRES_PER_BLOOD, BODY_LOW_O2_WARN,
  BODY_MILD_COOL_BASE, BODY_MILD_COOL_SLOPE, BODY_RECOVERY_COOL_BASE, BODY_RECOVERY_COOL_SLOPE,
  BODY_REVIVE_HP, BODY_STRAIN_BPM, BODY_STRAIN_LINEAR, BODY_STRAIN_QUAD,
  BODY_VENOUS_RETURN_CAP, BODY_VESSEL_DELAY,
  ROT_BITE, ROT_GROWTH, ROT_HURT, ROT_SPREAD_AT, ROT_SPREAD_CHANCE, ROT_START, ROT_STARVE,
  SCAB_REGROW, SHOT_FLIGHT, SHOT_GAP, SPUR_BLOOD_COST, SPUR_COOLDOWN, SPUR_DURATION, SPUR_GAIN,
  STAUNCH_RATE, TICK_CHEW, TICK_HP, TICK_HURT, TRADE_BONUS, WEAPONS, WOUND_DRAIN, YOUR_BEAST,
  MASTERY_AIM_PER_RANK, MASTERY_DODGE_PER_RANK, MASTERY_HASTE_PER_RANK, MASTERY_XP_RANK1, MASTERY_XP_RANK2,
  AIR_EQUALIZE, VENT_DRAIN, VENT_ROT_SNUFF } from './howdahDefs';
import type { BeastDef, OrganCondition, OrganId, PulseOrgan, Side, Trade, WeaponId, MasteryStation } from './howdahDefs';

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
export type CrewTask = 'walk' | 'fight' | 'burn' | 'staunch' | 'mend' | 'crew' | 'heal' | 'idle' | 'fated' | 'collapsed' | 'rescue';
export interface Crew {
  id: number; name: string; trade: Trade; hp: number;
  x: number; y: number; room: OrganId; dest: OrganId;
  path: Array<Point & { room: OrganId }>;
  task: CrewTask;
  /** Walking to the maw to be eaten. Any other order calls it off. */
  fated: boolean;
  /** Body mode only: > 0 means collapsed on the floor with this many seconds left before death. */
  collapsed: number;
  /** Crew id currently dragging this collapsed crewmate to the Crop. */
  carriedBy: number | null;
  /** Collapsed crew id this standing crewmate is heading to grab or carrying to the Crop. */
  rescuingId: number | null;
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
  /** Ash-race state (unused unless Fight.race is true). */
  lead: number;
  spur: number;
  spurCooldown: number;
  ashStage: 0 | 1 | 2 | 3;
  ashKilled: boolean;
  /** Vascular flow state (used only when Fight.body is true). */
  heartRate: number;
  heartStrain: number;
  heartFaltering: boolean;
  lowAirWarned: boolean;
  lungsDeadWarned: boolean;
  flowOut: number;
  clamps: Record<PulseOrgan, number>;
  organFill: Record<PulseOrgan, number>;
  vesselWave: Record<PulseOrgan, number[]>;
}
export interface Shot { id: number; from: Side; weapon: WeaponId; target: OrganId; t: number; aim: number }
export type FxKind = 'hit' | 'heavy' | 'scab' | 'miss' | 'ticks' | 'feed' | 'dead';
export interface Fx { id: number; kind: FxKind; side: Side; room: OrganId; t: number; text: string }
export interface LogLine { id: number; at: number; text: string; tone: 'good' | 'bad' | 'plain' }
export type SoundCue = 'shoot' | 'hit' | 'heavy' | 'scab' | 'miss' | 'ticks' | 'feed' | 'dead' | 'mended' | 'falter' | 'air_alarm';
export type FightWeather = 'ash_clear' | 'cinder_squall' | 'spore_drift' | 'blood_eclipse';
export type TinctureKind = 'salve' | 'bellows_oil' | 'ash_bile';
export interface Fight {
  rng: number; time: number; nextId: number;
  you: Beast; foe: Beast;
  weather: FightWeather;
  race: boolean;
  body: boolean;
  wonByAsh: boolean;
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
    lead: RACE_START_LEAD, spur: 0, spurCooldown: 0, ashStage: 0, ashKilled: false,
    heartRate: BODY_BPM_NORMAL, heartStrain: 0, heartFaltering: false, lowAirWarned: false, lungsDeadWarned: false, flowOut: 0,
    clamps: { lungs: 0.5, scab: 0.5, gut: 0.6, legs: 0.5, crop: 0 },
    organFill: { lungs: 0, scab: 0, gut: 0, legs: 0, crop: 0 },
    vesselWave: { lungs: [], scab: [], gut: [], legs: [], crop: [] },
  };
  b.crew = def.crew.map((c, i) => {
    const room = getRoom(b, def.crewStart[i] ?? 'heart');
    const savedStation = c.station && findRoom(b, c.station) ? c.station : room.id;
    return {
      id: i, name: c.name, trade: c.trade, hp: Math.max(1, Math.min(CREW_HP, c.hp ?? CREW_HP)),
      ...getSlot(room, i, 0.72), room: room.id, dest: room.id, path: [], task: 'idle', fated: false,
      collapsed: 0, carriedBy: null, rescuingId: null,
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

function toRaceFoeDef(def: BeastDef): BeastDef {
  if (def.name === 'The Gaunt') {
    return {
      ...def,
      rooms: def.rooms.map((r) => (r.id === 'heart' ? { ...r, hp: 5 } : r)),
    };
  }
  return def;
}

export const isPulseOrgan = (id: OrganId): id is PulseOrgan =>
  id === 'lungs' || id === 'scab' || id === 'gut' || id === 'legs' || id === 'crop';

export function getHeartDrive(bpm: number): number {
  const clamped = Math.max(BODY_BPM_MIN, Math.min(BODY_BPM_MAX, bpm));
  const t = (clamped - BODY_BPM_MIN) / (BODY_BPM_MAX - BODY_BPM_MIN);
  return 0.36 + 1.08 * Math.pow(t, 1.35);
}

export function getBodyMaxFlow(b: Beast, faltering = b.heartFaltering): number {
  const rawCap = getRoom(b, 'heart').hp * PULSE_PER_HEART + (isCrewed(b, 'heart') ? HEART_CREW_PULSE : 0);
  const intactBed = PULSE_ORDER.reduce((sum, id) => sum + Math.max(0, findRoom(b, id)?.hp ?? 0), 0);
  const baseFlow = Math.min(rawCap * getHeartDrive(b.heartRate), intactBed * BODY_VENOUS_RETURN_CAP);
  return faltering ? baseFlow * BODY_FALTER_FLOW_MULT : baseFlow;
}

function initBodyFlow(b: Beast) {
  b.heartRate = BODY_BPM_NORMAL;
  b.heartStrain = 0;
  b.heartFaltering = false;
  const baseGutWant = b.def.weapons.reduce((n, w, i) => n + (b.def.weaponsOn[i] ? WEAPONS[w].pulse : 0), 0);
  b.flowOut = getBodyMaxFlow(b, false);
  b.pulseMax = Math.round(b.flowOut);
  const ask: Record<PulseOrgan, number> = { lungs: 0, scab: 0, gut: 0, legs: 0, crop: 0 };
  for (const id of PULSE_ORDER) {
    const r = findRoom(b, id);
    if (!r || r.maxHp <= 0) { b.clamps[id] = 0; continue; }
    const baseWant = id === 'gut' ? baseGutWant : b.def.want[id];
    b.clamps[id] = Math.max(0, Math.min(1, baseWant / r.maxHp));
    ask[id] = r.hp * b.clamps[id];
  }
  const totalAsk = PULSE_ORDER.reduce((sum, id) => sum + ask[id], 0);
  const split = totalAsk > 0 ? Math.min(1, b.flowOut / totalAsk) : 0;
  for (const id of PULSE_ORDER) {
    const r = findRoom(b, id);
    const len = Math.max(1, Math.round(BODY_VESSEL_DELAY[id] / FIXED_DT));
    const eq = r ? Math.min(r.hp, ask[id] * split) : 0;
    b.vesselWave[id] = Array.from({ length: len }, () => eq);
    b.organFill[id] = eq;
    if (r) r.pulse = Math.max(0, Math.min(r.hp, Math.round(eq)));
  }
  for (const w of b.weapons) w.on = true;
  applyBodyWeaponFeed(b);
  b.scab = getMaxScab(b);
}

function applyBodyWeaponFeed(b: Beast) {
  let used = 0;
  for (const id of PULSE_ORDER) {
    const r = findRoom(b, id);
    if (r) used += r.pulse;
  }
  b.pulseUsed = used;
  let gut = findRoom(b, 'gut')?.pulse ?? 0;
  for (const w of b.weapons) {
    const cost = WEAPONS[w.id].pulse;
    w.fed = w.on && cost <= gut;
    if (w.fed) gut -= cost;
  }
}

function stepBodyFlow(s: Fight, b: Beast, dt: number) {
  const heart = getRoom(b, 'heart');
  const prevStrain = b.heartStrain;
  if (heart.hp <= 0) {
    b.heartStrain = 0;
    b.heartFaltering = false;
  } else if (b.heartRate > BODY_STRAIN_BPM) {
    const over = (b.heartRate - BODY_STRAIN_BPM) / (BODY_BPM_MAX - BODY_STRAIN_BPM);
    const gain = BODY_STRAIN_LINEAR * (b.heartRate - BODY_STRAIN_BPM) + BODY_STRAIN_QUAD * Math.pow(over, 2.1);
    b.heartStrain += gain * dt;
  } else if (b.heartRate <= BODY_CLOT_BPM) {
    const cool = BODY_RECOVERY_COOL_BASE + (BODY_CLOT_BPM - b.heartRate) * BODY_RECOVERY_COOL_SLOPE;
    b.heartStrain = Math.max(0, b.heartStrain - cool * dt);
  } else {
    const cool = BODY_MILD_COOL_BASE + (BODY_STRAIN_BPM - b.heartRate) * BODY_MILD_COOL_SLOPE;
    b.heartStrain = Math.max(0, b.heartStrain - cool * dt);
  }
  if (prevStrain < BODY_FALTER_STRAIN && b.heartStrain >= BODY_FALTER_STRAIN) {
    s.cues.push('falter');
    say(
      s,
      b.side === 'you'
        ? `${b.name}'s heart strains and skips beats — ease her pace!`
        : `${b.name}'s heart stumbles under the strain.`,
      toneFor(b.side),
    );
  }
  if (b.heartStrain >= 100 && heart.hp > 0) {
    b.heartStrain = 66;
    b.blood -= 1.5;
    hurtOrgan(s, b, heart, 1);
    s.cues.push('heavy', 'falter');
    show(s, 'heavy', b.side, 'heart', 'STRAIN');
    say(s, `${b.name}'s heart tears under the strain!`, toneFor(b.side));
  }
  if (heart.hp > 0 && b.heartStrain >= BODY_FALTER_STRAIN) {
    const wave = Math.sin(s.time * 5.6 + (b.side === 'you' ? 0 : 1.9));
    b.heartFaltering = wave > 0.08;
  } else {
    b.heartFaltering = false;
  }

  b.flowOut = getBodyMaxFlow(b, b.heartFaltering);
  b.pulseMax = Math.round(b.flowOut);

  const ask: Record<PulseOrgan, number> = { lungs: 0, scab: 0, gut: 0, legs: 0, crop: 0 };
  for (const id of PULSE_ORDER) {
    const r = findRoom(b, id);
    if (!r || r.hp <= 0) { ask[id] = 0; continue; }
    ask[id] = r.hp * b.clamps[id];
  }
  const totalAsk = PULSE_ORDER.reduce((sum, id) => sum + ask[id], 0);
  const split = totalAsk > 0 ? Math.min(1, b.flowOut / totalAsk) : 0;

  for (const id of PULSE_ORDER) {
    const r = findRoom(b, id);
    const inflow = ask[id] * split;
    const wave = b.vesselWave[id];
    const targetLen = Math.max(1, Math.round(BODY_VESSEL_DELAY[id] / FIXED_DT));
    if (wave.length !== targetLen) {
      b.vesselWave[id] = Array.from({ length: targetLen }, () => inflow);
    }
    b.vesselWave[id].push(inflow);
    const arriving = b.vesselWave[id].shift() ?? inflow;
    const target = r && r.hp > 0 ? Math.min(r.hp, arriving) : 0;
    const blend = Math.min(1, dt / 0.32);
    b.organFill[id] += (target - b.organFill[id]) * blend;
    if (b.organFill[id] < 0.001) b.organFill[id] = 0;
    if (r) r.pulse = Math.max(0, Math.min(r.hp, Math.round(b.organFill[id])));
  }
  applyBodyWeaponFeed(b);
}

export function setHeartRate(b: Beast, bpm: number): void {
  b.heartRate = Math.max(BODY_BPM_MIN, Math.min(BODY_BPM_MAX, Math.round(bpm)));
}

export function setVesselClamp(b: Beast, id: PulseOrgan, open: number): void {
  if (!findRoom(b, id)) return;
  b.clamps[id] = Math.max(0, Math.min(1, open));
}

export function cycleVesselClamp(b: Beast, id: PulseOrgan): number {
  const cur = b.clamps[id];
  const next = cur > 0.75 ? 0.5 : cur > 0.2 ? 0 : 1;
  setVesselClamp(b, id, next);
  return next;
}

export function getBodyBreathDelta(s: Fight, b: Beast): number {
  const mods = b.def.mods;
  const lungs = getRoom(b, 'lungs');
  const haste = isCrewed(b, 'lungs') ? 1 + CREW_HASTE : 1;
  const weatherBreath = s.weather === 'cinder_squall' ? 1.25 : 1;
  const lossMult = (mods?.breathLossMult ?? 1) * weatherBreath;
  const fill = lungs.hp > 0 ? b.organFill.lungs : 0;
  const t = (b.heartRate - BODY_BPM_MIN) / (BODY_BPM_MAX - BODY_BPM_MIN);
  const metabolic = (1.55 + 2.45 * t) * lossMult;
  const supply = fill > 0.15 ? (0.55 + 3.65 * fill) * haste : -1.25 * lossMult;
  return supply - metabolic;
}

export function getBodyWoundDrainRate(s: Fight, b: Beast, r: Room): number {
  const mods = b.def.mods;
  const base = WOUND_DRAIN * (mods?.woundDrainMult ?? 1) * (s.weather === 'blood_eclipse' ? 1.3 : 1);
  const clamp = isPulseOrgan(r.id) ? b.clamps[r.id] : 1;
  const clampFactor = BODY_CLAMP_BLEED_FLOOR + (1 - BODY_CLAMP_BLEED_FLOOR) * clamp;
  const t = (b.heartRate - BODY_BPM_MIN) / (BODY_BPM_MAX - BODY_BPM_MIN);
  const rateFactor = 0.28 + 1.57 * t;
  return base * rateFactor * clampFactor;
}

export function getOrganCondition(r: Room): OrganCondition {
  if (r.maxHp <= 0) {
    return r.rot >= 50 || r.wound > 0 ? 'torn' : r.rot > 0 ? 'bruised' : 'healthy';
  }
  if (r.hp <= 0) return 'dead';
  const frac = r.hp / r.maxHp;
  if (frac >= 0.99 && r.wound <= 0 && r.rot < 25) return 'healthy';
  if (frac >= 0.66) return 'bruised';
  if (frac >= 0.34) return 'torn';
  return 'mangled';
}

export function describeBodyOrgan(s: Fight, b: Beast, id: OrganId): string {
  const r = getRoom(b, id);
  const name = ORGANS[id].name;
  const cond = getOrganCondition(r);
  const many = id === 'lungs' || id === 'legs';
  const head = r.maxHp > 0
    ? (r.hp <= 0 ? `${name}: dead. Failed.` : `${name}: ${cond}. ${r.hp} more hit${r.hp === 1 ? '' : 's'} and ${many ? 'they fail' : 'it fails'}.`)
    : `${name}: ${cond}.`;
  let detail = '';
  if (id === 'heart') detail = `${Math.round(b.heartRate)} BPM (${b.flowOut.toFixed(1)} flow) · ${Math.round(b.heartStrain)}% strain${b.heartFaltering ? ' FALTERING' : ''} (≤ ${BODY_CLOT_BPM} clots wounds & cools; > ${BODY_STRAIN_BPM} surges & strains; falters at ${BODY_FALTER_STRAIN}%).`;
  else if (id === 'lungs') detail = `${Math.round(b.breath)}% O₂ (${getBodyBreathDelta(s, b) >= 0 ? '+' : ''}${getBodyBreathDelta(s, b).toFixed(1)}/s). Warning below ${BODY_LOW_O2_WARN}%; chokes below ${BREATH_CHOKE}%.`;
  else if (id === 'legs') detail = `${Math.round(getDodge(b) * 100)}% dodge. Ruined legs drag toward the ash and slow weapon charge by ${Math.round((1 - RACE_RUINED_LEGS_CHARGE_MULT) * 100)}%.`;
  else if (id === 'scab') detail = `${b.scab}/${getMaxScab(b)} hide plates (regrows every ${getScabRegrow(b).toFixed(1)}s).`;
  else if (id === 'gut') detail = `Flow ${b.organFill.gut.toFixed(1)} feeds ${b.weapons.filter((w) => w.fed).length}/${b.weapons.length} sacs.`;
  else if (id === 'crop') detail = `${r.pulse > 0 ? 'Healing crew inside.' : 'Dry — open its clamp to heal.'} Drag collapsed crew here within ${BODY_COLLAPSE_TIME}s to save them.`;
  else if (id === 'eye') detail = r.hp <= 0 ? 'Ruined — foe organs hidden and shots stray.' : `Crewed aim +${Math.round(AIM_CREW * 100)}%.`;
  else if (id === 'maw') detail = `Feed crew here for +${getFeedBlood(b) * BODY_LITRES_PER_BLOOD} L blood and frenzy.`;
  else detail = 'Passageway linking chambers.';
  const flags: string[] = [];
  if (r.wound > 0) flags.push(`Bleeds ${(getBodyWoundDrainRate(s, b, r) * BODY_LITRES_PER_BLOOD).toFixed(1)} L/s`);
  if (r.rot > 0) flags.push(`Rot ${Math.ceil(r.rot)}%`);
  if (b.ticks.some((t) => t.room === r.id)) flags.push(`${b.ticks.filter((t) => t.room === r.id).length} tick${b.ticks.filter((t) => t.room === r.id).length > 1 ? 's' : ''}`);
  return `${head} ${detail}${flags.length ? ` [${flags.join(', ')}]` : ''}`;
}

export function describeVesselClamp(b: Beast, id: PulseOrgan): string {
  return `${ORGANS[id].name} clamp: ${Math.round(b.clamps[id] * 100)}% open (${BODY_VESSEL_DELAY[id].toFixed(2)}s travel). Pinching cuts wound bleeding by ${Math.round((1 - BODY_CLAMP_BLEED_FLOOR) * 100)}%.`;
}

export function createFight(
  seed: number,
  you: BeastDef = YOUR_BEAST,
  foe: BeastDef = FOE_BEAST,
  weather: FightWeather = 'ash_clear',
  race = false,
  body = false,
): Fight {
  const useRace = race || body;
  const s: Fight = {
    rng: seed >>> 0, time: 0, nextId: 1, you: makeBeast('you', you), foe: makeBeast('foe', useRace ? toRaceFoeDef(foe) : foe),
    weather, race: useRace, body, wonByAsh: false, bossPhase: 0,
    shots: [], fx: [], log: [], cues: [], outcome: null, ending: '',
    stats: { loosed: 0, landed: 0, taken: 0, crewLost: 0 },
  };
  if (body) {
    initBodyFlow(s.you);
    initBodyFlow(s.foe);
  } else if (useRace) {
    balanceFoeRacePulse(s.foe, true);
  }
  say(s, useRace ? `${s.foe.name} pulls alongside you ahead of the ash.` : `${s.foe.name} turns its head. It has your scent.`);
  return s;
}

// --- Readers the screen uses ---------------------------------------------------------------
export const getMaxScab = (b: Beast): number => Math.floor(getRoom(b, 'scab').pulse / PULSE_PER_SCAB);
/** Someone fit to work the organ: standing in it, unharried. */
export const isCrewed = (b: Beast, id: OrganId): boolean =>
  getRoom(b, id).hp > 0 && b.crew.some((c) => c.collapsed <= 0 && c.room === id && c.task === 'crew');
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
    if (c.collapsed <= 0 && c.room === id && c.task === 'crew') {
      const r = getCrewMasteryRank(c, id);
      if (r > best) best = r;
    }
  }
  return best;
};
const grantStationXp = (b: Beast, id: MasteryStation, xp: number) => {
  for (const c of b.crew) {
    if (c.collapsed <= 0 && c.room === id && c.task === 'crew') {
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
/** Baseline leg pulse required to hold lead against the ash (uses starting want for your beast). */
export const getInnateLegPulse = (b: Beast): number => {
  const legs = getRoom(b, 'legs');
  const raw = b.side === 'you' ? YOUR_BEAST.want.legs : b.def.want.legs;
  return Math.max(1, Math.min(legs.maxHp, raw || 1));
};
export const getStride = (b: Beast): number => {
  const legs = getRoom(b, 'legs');
  const base = getInnateLegPulse(b);
  let stride = 0;
  if (legs.hp <= 0) {
    stride = -RACE_DRAG_RATE;
  } else {
    if (legs.pulse <= base) stride = -RACE_DRAG_RATE * (1 - legs.pulse / base);
    else stride = (legs.pulse - base) * RACE_EXTRA_PULSE_GAIN;
    if (legs.pulse > 0 && legs.hp < legs.maxHp) {
      stride = Math.max(-RACE_DRAG_RATE, stride - 0.25 * (1 - legs.hp / legs.maxHp));
    }
    if (legs.pulse > 0 && isCrewed(b, 'legs')) {
      stride += RACE_CREW_GAIN + getStationMasteryRank(b, 'legs') * 0.08;
    }
    if (b.flowOut > 0 && legs.pulse >= base && !b.heartFaltering && b.heartRate > 95) {
      stride += ((b.heartRate - 95) / (BODY_BPM_MAX - 95)) * 0.68;
    }
  }
  if (b.spur > 0) stride += SPUR_GAIN;
  return stride;
};
export const getGaitLabel = (b: Beast): 'gallop' | 'labour' | 'limp' | 'drag' => {
  const legs = getRoom(b, 'legs');
  if ((legs.hp <= 0 || legs.pulse <= 0) && b.spur <= 0) return 'drag';
  const stride = getStride(b);
  if (b.spur > 0 || stride >= -0.05) return legs.hp < legs.maxHp && b.spur <= 0 ? 'labour' : 'gallop';
  return stride > -0.85 ? 'limp' : 'drag';
};
export const getLeadGap = (a: Beast, b: Beast): number => Math.abs(a.lead - b.lead);
export const getGapAimPenalty = (a: Beast, b: Beast, isRace = false): number => {
  if (!isRace) return 0;
  const gap = Math.abs(a.lead - b.lead);
  return gap <= RACE_GAP_FREE ? 0 : Math.min(RACE_MAX_AIM_PENALTY, (gap - RACE_GAP_FREE) * RACE_AIM_PER_GAP);
};
export const getHitChance = (from: Beast, at: Beast, isRace = false): number =>
  Math.max(
    0.1,
    Math.min(
      1,
      1 - getDodge(at) - getGapAimPenalty(from, at, isRace)
      + (isCrewed(from, 'eye') ? AIM_CREW + getStationMasteryRank(from, 'eye') * MASTERY_AIM_PER_RANK + (from.def.mods?.aimCrewBonus ?? 0) : 0),
    ),
  );
export const getSpurRefusal = (b: Beast, isRace = true): string => {
  if (!isRace) return 'Not in a race';
  if (b.spur > 0) return 'Already spurring';
  if (b.spurCooldown > 0) return `Spur ready in ${Math.ceil(b.spurCooldown)}s`;
  if (b.blood <= SPUR_BLOOD_COST) return `Needs over ${SPUR_BLOOD_COST} blood`;
  return '';
};
export function spurBeast(s: Fight, b: Beast): string {
  if (s.outcome) return 'The fight is already over';
  const no = getSpurRefusal(b, s.race);
  if (no) return no;
  b.blood -= SPUR_BLOOD_COST;
  b.spur = SPUR_DURATION;
  b.spurCooldown = SPUR_COOLDOWN;
  s.cues.push('hit');
  show(s, 'feed', b.side, 'legs', 'SPUR');
  say(
    s,
    b.side === 'you'
      ? `You spur ${b.name} (-${SPUR_BLOOD_COST} blood). She surges ahead.`
      : `${b.name} spurs its flanks and surges ahead.`,
    b.side === 'you' ? 'plain' : 'bad',
  );
  return '';
}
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
  if (!c || !room || c.collapsed > 0) return;
  if (c.rescuingId !== null) {
    const victim = b.crew.find((k) => k.id === c.rescuingId);
    if (to !== 'crop' || !victim || victim.carriedBy !== c.id) {
      if (victim && victim.carriedBy === c.id) victim.carriedBy = null;
      c.rescuingId = null;
    }
  }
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

export function orderRescueCrew(b: Beast, victimId: number, preferredRescuerId?: number): string {
  const victim = b.crew.find((k) => k.id === victimId);
  if (!victim || victim.collapsed <= 0) return 'They are already standing';
  if (!findRoom(b, 'crop')) return 'No crop aboard to revive them';
  const standing = b.crew.filter((k) => k.id !== victimId && k.collapsed <= 0 && !k.fated);
  if (!standing.length) return 'Nobody else is conscious to carry them';
  const vRoom = getRoom(b, victim.room);
  const pickRescuer =
    (preferredRescuerId !== undefined ? standing.find((k) => k.id === preferredRescuerId) : undefined)
    ?? standing.reduce((best, k) => {
      const db = Math.hypot(best.x - vRoom.x - vRoom.w / 2, best.y - vRoom.y - 0.5);
      const dk = Math.hypot(k.x - vRoom.x - vRoom.w / 2, k.y - vRoom.y - 0.5);
      return dk < db ? k : best;
    });
  for (const k of b.crew) {
    if (k.id !== pickRescuer.id && k.rescuingId === victim.id) k.rescuingId = null;
  }
  if (pickRescuer.rescuingId !== null && pickRescuer.rescuingId !== victim.id) {
    const oldV = b.crew.find((k) => k.id === pickRescuer.rescuingId);
    if (oldV && oldV.carriedBy === pickRescuer.id) oldV.carriedBy = null;
  }
  pickRescuer.rescuingId = victim.id;
  if (pickRescuer.room === victim.room && !pickRescuer.path.length) {
    victim.carriedBy = pickRescuer.id;
    orderCrew(b, pickRescuer.id, 'crop');
  } else {
    orderCrew(b, pickRescuer.id, victim.room);
    pickRescuer.rescuingId = victim.id;
  }
  return '';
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
  const c = b.crew.find((k) => k.id === crewId);
  if (!c) return 'Nobody to feed';
  if (c.collapsed > 0) return 'Collapsed crew cannot walk to the maw';
  if (b.crew.filter((k) => k.collapsed <= 0).length < 2) return 'Somebody has to drive';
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
  if (s.race && s.foe.blood <= 0) s.foe.ashKilled = false;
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
    if (s.body) stepBodyFlow(s, b, dt);
    else sharePulse(b);
    stepBody(s, b, dt);
    if (s.race) stepRace(s, b, dt);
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
  const baseAirDelta = s.body
    ? dt * getBodyBreathDelta(s, b)
    : dt * (lungs.pulse > 0 ? BREATH_GAIN * haste('lungs') : -breathLoss);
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
  if (s.body) {
    if (lungs.hp <= 0 && !b.lungsDeadWarned) {
      b.lungsDeadWarned = true;
      if (b.side === 'you') s.cues.push('air_alarm');
      show(s, 'heavy', b.side, 'lungs', 'LUNGS DEAD!');
      say(s, b.side === 'you' ? 'Your lungs collapse! Mend them before the crew suffocate!' : `${b.name}'s lungs collapse!`, toneFor(b.side));
    } else if (lungs.hp > 0 && b.lungsDeadWarned) {
      b.lungsDeadWarned = false;
    }
    if (b.breath < BODY_LOW_O2_WARN && !b.lowAirWarned) {
      b.lowAirWarned = true;
      if (b.side === 'you') s.cues.push('air_alarm');
      show(s, 'heavy', b.side, 'lungs', 'LOW O₂!');
      say(s, b.side === 'you' ? `Oxygen below ${BODY_LOW_O2_WARN}%! Open the lungs clamp and pump air!` : `${b.name} is gasping for air.`, toneFor(b.side));
    } else if (b.breath >= BODY_LOW_O2_WARN + 5 && b.lowAirWarned) {
      b.lowAirWarned = false;
    }
  }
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
    if (r.wound > 0) {
      b.blood -= (s.body ? getBodyWoundDrainRate(s, b, r) : woundDrain) * dt;
      if (s.body && b.heartRate <= BODY_CLOT_BPM) {
        const clamp = isPulseOrgan(r.id) ? b.clamps[r.id] : 1;
        const clot = (BODY_CLOT_RATE_BASE + (BODY_CLOT_BPM - b.heartRate) * BODY_CLOT_RATE_SLOPE) * (clamp <= 0.35 ? 1.35 : 1);
        r.wound = Math.max(0, r.wound - clot * dt);
      }
    }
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

function stepRace(s: Fight, b: Beast, dt: number) {
  b.spur = Math.max(0, b.spur - dt);
  b.spurCooldown = Math.max(0, b.spurCooldown - dt);
  const stride = getStride(b);
  b.lead = Math.max(0, Math.min(100, b.lead + stride * dt));

  if (b.lead <= 0) {
    if (b.ashStage < 3) {
      b.ashStage = 3;
      say(
        s,
        b.side === 'you'
          ? `The ash wall has ${b.name}! Her hide is burning!`
          : `The ash wall engulfs ${b.name} — kill it now or lose the graft!`,
        'bad',
      );
    }
  } else if (b.lead < RACE_CHOKE_LEAD) {
    if (b.ashStage < 2) {
      b.ashStage = 2;
      say(
        s,
        b.side === 'you'
          ? `Ash smoke floods ${b.name}'s lungs!`
          : `${b.name} slips into the ash smoke — finish it before the wall takes it!`,
        b.side === 'you' ? 'bad' : 'plain',
      );
    }
  } else if (b.lead < RACE_WARN_LEAD && stride < -0.1) {
    if (b.ashStage < 1) {
      b.ashStage = 1;
      say(
        s,
        b.side === 'you' ? `${b.name} is losing ground toward the ash.` : `${b.name} is losing stride.`,
        'plain',
      );
    }
  }

  if (b.ashStage === 3 && b.lead >= 4) b.ashStage = 2;
  if (b.ashStage === 2 && b.lead >= RACE_CHOKE_LEAD + 4) b.ashStage = 1;
  if (b.ashStage === 1 && b.lead >= RACE_WARN_LEAD + 4) b.ashStage = 0;

  if (b.lead < RACE_CHOKE_LEAD) {
    const depth = (RACE_CHOKE_LEAD - b.lead) / RACE_CHOKE_LEAD;
    const drain = (7.2 + 4.8 * depth) * dt;
    let sum = 0;
    for (const r of b.rooms) {
      r.air = Math.max(0, Math.min(100, r.air - drain));
      sum += r.air;
    }
    b.breath = sum / Math.max(1, b.rooms.length);
    b.breathSynced = b.breath;
  }

  if (b.lead <= 0) {
    b.blood -= RACE_ASH_BLOOD_DRAIN * dt;
    if (b.blood <= 0) b.ashKilled = true;
  }
}

const isMany = (id: OrganId): boolean => id === 'lungs' || id === 'legs';

function hurtOrgan(s: Fight, b: Beast, r: Room, by: number) {
  if (r.hp <= 0) return;
  r.hp = Math.max(0, r.hp - by);
  r.mend = 0;
  if (r.hp === 0) say(s, b.side === 'you' ? `Your ${ORGANS[r.id].name.toLowerCase()} ${isMany(r.id) ? 'fail' : 'fails'}!` : `${b.name}'s ${ORGANS[r.id].name.toLowerCase()} ${isMany(r.id) ? 'fail' : 'fails'}.`, toneFor(b.side));
}

/** What someone standing in a room turns to first. */
function chooseTask(b: Beast, c: Crew): CrewTask {
  if (c.collapsed > 0) return 'collapsed';
  if (c.rescuingId !== null) return 'rescue';
  if (c.path.length) return c.fated ? 'fated' : 'walk';
  const r = getRoom(b, c.room);
  if (b.ticks.some((t) => t.room === r.id)) return 'fight';
  if (r.rot > 0) return 'burn';
  if (r.wound > 0) return 'staunch';
  if (r.hp < r.maxHp) return 'mend';
  if (r.id === 'crop' && r.pulse > 0 && c.hp < CREW_HP) return 'heal';
  return r.maxHp > 0 && r.id !== 'crop' ? 'crew' : 'idle';
}

function reviveInCrop(s: Fight, b: Beast, c: Crew) {
  if (c.carriedBy !== null) {
    const carrier = b.crew.find((k) => k.id === c.carriedBy);
    if (carrier && carrier.rescuingId === c.id) carrier.rescuingId = null;
  }
  c.collapsed = 0;
  c.carriedBy = null;
  c.hp = BODY_REVIVE_HP;
  c.path = [];
  c.dest = 'crop';
  c.room = 'crop';
  c.task = 'heal';
  s.cues.push('mended');
  show(s, 'feed', b.side, 'crop', 'SAVED');
  say(
    s,
    b.side === 'you'
      ? `${c.name} is dragged into the crop and draws breath!`
      : `${b.name} drags a fallen hand into its crop.`,
    b.side === 'you' ? 'good' : 'bad',
  );
}

function stepCrew(s: Fight, b: Beast, dt: number) {
  const hasCrop = Boolean(findRoom(b, 'crop'));
  for (const c of b.crew) {
    if (c.collapsed <= 0 && c.task !== 'collapsed') continue;
    if (c.carriedBy !== null) {
      const carrier = b.crew.find((k) => k.id === c.carriedBy && k.collapsed <= 0 && k.rescuingId === c.id);
      if (!carrier) c.carriedBy = null;
    }
    c.collapsed = Math.max(0, c.collapsed - dt * (c.carriedBy !== null ? 0.65 : 1));
    c.task = 'collapsed';
    if (hasCrop && c.room === 'crop') {
      const helped = c.carriedBy !== null || b.crew.some((k) => k.id !== c.id && k.collapsed <= 0 && k.task !== 'collapsed' && k.room === 'crop' && !k.path.length);
      if (helped) reviveInCrop(s, b, c);
    }
  }

  const chokingRank = new Map<number, number>();
  if (s.body) {
    const gaspers = b.crew
      .filter((k) => k.collapsed <= 0 && k.task !== 'collapsed' && getRoom(b, k.room).air < BREATH_CHOKE)
      .sort((a, z) => (a.hp + a.id * 0.01) - (z.hp + z.id * 0.01));
    gaspers.forEach((k, idx) => chokingRank.set(k.id, idx));
  }

  for (const c of b.crew) {
    if (c.collapsed > 0 || c.task === 'collapsed') continue;
    let carrying: Crew | undefined;
    if (c.rescuingId !== null) {
      const victim = b.crew.find((k) => k.id === c.rescuingId && k.collapsed > 0);
      if (!victim || !hasCrop) {
        c.rescuingId = null;
      } else if (victim.carriedBy === c.id) {
        carrying = victim;
      } else if (victim.carriedBy === null && c.room === victim.room && !c.path.length) {
        victim.carriedBy = c.id;
        carrying = victim;
        orderCrew(b, c.id, 'crop');
        c.rescuingId = victim.id;
      }
    }
    let walk = CREW_SPEED * (c.trade === 'drover' ? DROVER_SPEED : 1) * (carrying ? 0.82 : 1) * dt;
    while (walk > 0 && c.path.length) {
      const next = c.path[0];
      const d = Math.hypot(next.x - c.x, next.y - c.y);
      if (d <= walk) { c.x = next.x; c.y = next.y; c.room = next.room; c.path.shift(); walk -= d; }
      else { c.x += ((next.x - c.x) / d) * walk; c.y += ((next.y - c.y) / d) * walk; walk = 0; }
    }
    if (carrying) {
      carrying.x = c.x - 0.16;
      carrying.y = c.y + 0.05;
      carrying.room = c.room;
      if (c.room === 'crop' && !c.path.length) {
        reviveInCrop(s, b, carrying);
        carrying = undefined;
      }
    } else if (hasCrop && !c.fated && !c.path.length && c.rescuingId === null) {
      const fallen = b.crew.find((k) => k.collapsed > 0 && k.carriedBy === null && k.room === c.room && !b.crew.some((o) => o.rescuingId === k.id));
      if (fallen && c.room !== 'crop') {
        fallen.carriedBy = c.id;
        c.rescuingId = fallen.id;
        carrying = fallen;
        orderCrew(b, c.id, 'crop');
        c.rescuingId = fallen.id;
      }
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
      const clamp = isPulseOrgan(r.id) ? b.clamps[r.id] : 1;
      const bodyStaunchMult = !s.body ? 1 : b.heartRate <= BODY_CLOT_BPM ? 1.2 : Math.max(0.25, 1 - ((b.heartRate - BODY_CLOT_BPM) / 100) * (0.4 + 0.6 * clamp));
      r.wound = Math.max(0, r.wound - STAUNCH_RATE * bodyStaunchMult * (b.def.mods?.staunchRateMult ?? 1) * twice('suturer') * dt);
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
    if (r.air < BREATH_CHOKE) {
      if (!s.body) {
        c.hp -= CHOKE_HURT * dt;
      } else if (r.air > 2) {
        if (c.hp > 94) c.hp = Math.max(94, c.hp - 0.8 * dt);
      } else {
        const rank = chokingRank.get(c.id) ?? 0;
        const rankMult = rank === 0 ? 1.0 : rank === 1 ? 0.48 : rank === 2 ? 0.28 : 0.18;
        c.hp -= BODY_ANOXIA_DPS * rankMult * dt;
      }
    }
  }
  const meal = b.crew.find((c) => c.collapsed <= 0 && c.fated && !c.path.length && c.room === 'maw');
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
            const victim = b.crew.find((c) => c.collapsed <= 0 && c.room === t.room && !c.path.length);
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
    const victim = b.crew.find((c) => c.collapsed <= 0 && c.room === t.room && !c.path.length);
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

/** Pure reader for weapon charge rate multiplier (also used by screen timers). */
export function getWeaponChargeRate(s: Fight, b: Beast): number {
  const mods = b.def.mods;
  const rotBoost = mods?.rotChargeBonus && b.rooms.some((r) => r.rot > 0) ? 1 + mods.rotChargeBonus : 1;
  const weatherCharge = s.weather === 'blood_eclipse' ? 1.15 : s.weather === 'cinder_squall' ? 1.1 : 1;
  const gutHaste = isCrewed(b, 'gut') ? 1 + CREW_HASTE + getStationMasteryRank(b, 'gut') * MASTERY_HASTE_PER_RANK : 1;
  const legsMult = s.race && getRoom(b, 'legs').hp <= 0 ? RACE_RUINED_LEGS_CHARGE_MULT : 1;
  const bodyPace = !s.body ? 1 : (0.72 + 0.58 * ((b.heartRate - BODY_BPM_MIN) / (BODY_BPM_MAX - BODY_BPM_MIN))) * (b.heartFaltering ? 0.62 : 1);
  return (b.frenzy > 0 ? FRENZY_RATE : 1) * gutHaste * rotBoost * weatherCharge * legsMult * bodyPace;
}

function stepWeapons(s: Fight, b: Beast, dt: number) {
  const mods = b.def.mods;
  const rate = getWeaponChargeRate(s, b);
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
  const chance = Math.max(0.1, Math.min(1, 1 - getDodge(at) - (s.race ? getGapAimPenalty(from, at, true) : 0) + shot.aim));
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
    if (s.race && at.blood <= 0) at.ashKilled = false;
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
  if (s.body) {
    for (const c of b.crew) {
      if (c.hp <= 0 && c.task !== 'collapsed' && c.collapsed <= 0) {
        if (c.rescuingId !== null) {
          const carried = b.crew.find((k) => k.id === c.rescuingId);
          if (carried && carried.carriedBy === c.id) carried.carriedBy = null;
          c.rescuingId = null;
        }
        c.hp = 0;
        c.collapsed = BODY_COLLAPSE_TIME;
        c.carriedBy = null;
        c.fated = false;
        c.path = [];
        c.dest = c.room;
        c.task = 'collapsed';
        s.cues.push('hit');
        show(s, 'heavy', b.side, c.room, 'DOWN!');
        say(
          s,
          b.side === 'you'
            ? `${c.name} collapses! Drag them to the crop within ${BODY_COLLAPSE_TIME}s.`
            : `One of ${b.name}'s crew collapses.`,
          toneFor(b.side),
        );
      }
    }
    const dead = b.crew.filter((c) => c.hp <= 0 && c.task === 'collapsed' && c.collapsed <= 0.0001);
    for (const c of dead) {
      if (b.side === 'you') { s.stats.crewLost++; say(s, `${c.name} is dead.`, 'bad'); }
      else say(s, `One of ${b.name}'s crew is dead.`, 'good');
      s.cues.push('dead');
      show(s, 'dead', b.side, c.room, '');
    }
    b.crew = b.crew.filter((c) => !dead.includes(c));
    return;
  }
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
  const youDrivers = s.body ? you.crew.filter((c) => c.collapsed <= 0).length : you.crew.length;
  const foeDrivers = s.body ? foe.crew.filter((c) => c.collapsed <= 0).length : foe.crew.length;
  if (s.race) {
    if (!youDrivers && you.lead < RACE_CHOKE_LEAD) you.ashKilled = true;
    if (!foeDrivers && foe.lead < RACE_CHOKE_LEAD) foe.ashKilled = true;
  }
  // When both fall together the pilgrim's beast falls too: a dead beast carries nobody home
  if (you.blood <= 0) {
    s.outcome = 'lost';
    s.ending = s.race && you.ashKilled
      ? `${you.name} slips into the burning ash and does not come out.`
      : `${you.name} folds at the knees and does not get up.`;
  } else if (!youDrivers) {
    s.outcome = 'lost';
    s.ending = s.race && you.ashKilled
      ? `Nobody is left to drive ${you.name}. She slows and the ash takes her.`
      : `Nobody is left to drive ${you.name}. It wanders off into the ash.`;
  } else if (foe.blood <= 0) {
    s.outcome = 'won';
    if (s.race && foe.ashKilled) {
      s.wonByAsh = true;
      s.ending = `The ash wall swallows ${foe.name}. Nothing is left to butcher.`;
    } else {
      s.ending = `${foe.name} goes down in its own shadow.`;
    }
  } else if (!foeDrivers) {
    s.outcome = 'won';
    if (s.race && foe.ashKilled) {
      s.wonByAsh = true;
      s.ending = `Nobody is left aboard ${foe.name}. The ash wall claims it whole.`;
    } else {
      s.ending = `${foe.name} has no one left to drive it. It lies down and waits.`;
    }
  }
  if (you.blood < 0) you.blood = 0;
  if (foe.blood < 0) foe.blood = 0;
}

// --- A mind for a beast: the foe always, and the bots that test the balance ------------------
/** Sends hands where they are needed, and the rest to work the organs that matter. */
export function commandCrew(b: Beast, isRace = false, isBody = false) {
  const free = b.crew.filter((c) => !c.fated && c.collapsed <= 0 && c.rescuingId === null);
  const hurt = findRoom(b, 'crop');
  if (isBody && hurt) {
    const collapsed = b.crew.filter((c) => c.collapsed > 0 && c.carriedBy === null && !b.crew.some((o) => o.rescuingId === c.id));
    for (const v of collapsed) {
      if (!free.length) break;
      const vRoom = getRoom(b, v.room);
      const rescuer = free.reduce((best, k) => {
        const db = Math.hypot(best.x - vRoom.x - vRoom.w / 2, best.y - vRoom.y - 0.5);
        const dk = Math.hypot(k.x - vRoom.x - vRoom.w / 2, k.y - vRoom.y - 0.5);
        return dk < db ? k : best;
      });
      free.splice(free.indexOf(rescuer), 1);
      orderRescueCrew(b, v.id, rescuer.id);
    }
  }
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
    if (r.hp < r.maxHp) {
      const base = (r.id === 'heart' || r.id === 'lungs' ? 60 : r.id === 'gut' || r.id === 'scab' ? 50 : 40) - r.hp;
      if (isRace && r.id === 'legs' && b.lead < 42) {
        return Math.max(base, b.lead < RACE_CHOKE_LEAD ? 96 : 86);
      }
      return base;
    }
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
  const stations: OrganId[] = isRace && b.lead < 45 ? ['heart', 'legs', 'gut', 'eye'] : ['heart', 'gut', 'legs', 'eye'];
  for (const id of stations) send(id);
}

const FOE_AIMS: OrganId[] = ['heart', 'gut', 'gut', 'scab', 'scab', 'lungs', 'legs', 'crop', 'eye', 'throat'];

function balanceFoeRacePulse(b: Beast, allowScabBorrow: boolean) {
  const legs = getRoom(b, 'legs');
  const scab = findRoom(b, 'scab');
  const base = getInnateLegPulse(b);
  const wantLegs = Math.min(legs.hp, Math.min(legs.maxHp, b.lead < RACE_CHOKE_LEAD ? base + 1 : base));
  while (b.want.legs < wantLegs) {
    if (getSparePulse(b) < 1 && allowScabBorrow && b.want.scab > 0) changePulse(b, 'scab', -1);
    else if (getSparePulse(b) < 1 && b.want.crop > 0) changePulse(b, 'crop', -1);
    if (changePulse(b, 'legs', 1)) break;
  }
  while ((allowScabBorrow || legs.pulse < base) && legs.pulse < wantLegs && b.want.scab > 0) {
    changePulse(b, 'scab', -1);
  }
  if (b.lead > 46) {
    while (b.want.legs > base) changePulse(b, 'legs', -1);
    if (scab) {
      while (b.want.scab < Math.min(scab.hp, b.def.want.scab) && getSparePulse(b) > 0) {
        if (changePulse(b, 'scab', 1)) break;
      }
    }
  }
  b.scab = Math.min(b.scab, getMaxScab(b));
}

function thinkBodyFor(b: Beast) {
  const lungs = getRoom(b, 'lungs');
  const scab = findRoom(b, 'scab');
  const gut = findRoom(b, 'gut');
  const legs = getRoom(b, 'legs');
  const crop = findRoom(b, 'crop');
  const bleedingRooms = b.rooms.filter((r) => r.wound > 0).length;

  setVesselClamp(b, 'lungs', b.breath < 55 || lungs.hp <= 1 ? 1 : 0.5);
  if (crop) setVesselClamp(b, 'crop', b.crew.some((c) => c.collapsed <= 0 && c.hp < 55 && c.room === 'crop') ? 1 : 0);
  setVesselClamp(b, 'legs', b.lead < 32 ? 1 : legs.hp < legs.maxHp ? 0.75 : 0.45);
  if (scab) {
    const lowBloodBleed = scab.wound > 0 && b.blood < b.maxBlood * 0.55;
    setVesselClamp(b, 'scab', lowBloodBleed ? 0.2 : b.scab >= getMaxScab(b) ? 0.55 : 0.9);
  }
  if (gut) setVesselClamp(b, 'gut', gut.wound > 0 && b.blood < b.maxBlood * 0.35 ? 0.65 : 1);

  const sinking = b.heartRate <= BODY_CLOT_BPM;
  if (sinking) {
    if (b.heartStrain > 22) {
      setHeartRate(b, 58);
    } else {
      setHeartRate(b, b.lead < 26 ? 104 : 92);
    }
  } else if (b.heartStrain >= 58) {
    setHeartRate(b, 58);
  } else if (b.lead < 26) {
    setHeartRate(b, 104);
  } else {
    setHeartRate(b, 92);
  }
}

function thinkFor(s: Fight, b: Beast) {
  b.thinkAt = s.time + 1.2;
  commandCrew(b, s.race, s.body);
  const prey = b.side === 'you' ? s.foe : s.you;
  for (const w of b.weapons) {
    if (w.queued > 0) continue;
    if (!w.target || rand(s) < 0.15) {
      const aims = FOE_AIMS.filter((id) => findRoom(prey, id));
      w.target = pick(s, aims);
    }
  }
  if (s.body) {
    thinkBodyFor(b);
  } else if (s.race) {
    balanceFoeRacePulse(b, b.lead < 28);
  }
  if (s.race) {
    if (b.lead < 20 && b.blood > Math.max(8, b.maxBlood * 0.25) && !getSpurRefusal(b, true)) {
      spurBeast(s, b);
    }
  }
  const standing = b.crew.filter((c) => c.collapsed <= 0);
  if (!b.hasFed && b.blood < b.maxBlood * 0.3 && standing.length > 1) {
    const last = standing.reduce((p, c) => (c.hp < p.hp ? c : p));
    if (!standing.some((c) => c.fated)) feedCrew(b, last.id);
  }
}
