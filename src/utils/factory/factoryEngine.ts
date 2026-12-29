import { typeHit, typeMult } from './factoryTypes';
import type { TypeId } from './factoryTypes';
import { ENCORE_TURNS, PERISH_TURNS, SCREEN_TURNS, SLEEP_TURNS, STAT_NAME, TAILWIND_TURNS, TAUNT_TURNS, TRICK_ROOM_TURNS, WEATHER_TURNS, getMove } from './factoryMoves';
import type { Boosts, Move, StageId, StatId, Status, Weather } from './factoryMoves';
import { ABILITIES, isBerry, ITEMS, PINCH, TRAIT, TRAINING, TYPE_ITEM_BOOST } from './factoryTraits';
import type { AbilityId, BaseStat, ItemId } from './factoryTraits';
import { DEX } from './factoryDex';

/**
 * Battle Factory: the rules of a bout, as the fourth generation has them. Pure and seeded: no DOM, no Math.random, no clock. A turn is a generator that
 * writes what happened to `battle.events` and stops to ask whenever somebody has to choose who comes in next.
 *
 * Side 0 is the player, side 1 the foe; both run on the same code.
 */
export type SideId = 0 | 1;
export const LEVEL = 50;

export interface MoveSlot { id: string; pp: number; max: number }

/** All that is forgotten the moment a creature leaves the floor */
export interface Volatile {
  boosts: Record<StageId, number>;
  confused: number;
  flinched: boolean;
  protect: boolean;
  protectRun: number;
  sub: number;
  seeded: boolean;
  yawn: number;
  taunt: number;
  encore: { id: string; t: number } | null;
  perish: number;
  destiny: boolean;
  cursed: boolean;
  charging: string | null;
  away: 'sky' | 'earth' | 'shade' | null;
  recharge: boolean;
  rampage: { id: string; t: number } | null;
  choice: string | null;
  fresh: boolean;
  lastMove: string | null;
  struck: { cat: 'P' | 'S'; dmg: number } | null;
  moved: boolean;
  fire: boolean;
  /** Settled to Roost: until the turn ends its Flying type does not count when it is struck */
  roost: boolean;
  /** Its item went while it was out here */
  light: boolean;
  /** Set while it wears another's shape */
  copy: string | null;
  /** What it was before it copied anything, to be put back when it leaves */
  own: Pick<Unit, 'types' | 'stats' | 'ability' | 'moves'> | null;
}

export interface Unit {
  uid: string;
  sp: string;
  kit: number;
  name: string;
  types: TypeId[];
  stats: Record<BaseStat, number>;
  ability: AbilityId;
  item: ItemId | null;
  moves: MoveSlot[];
  hp: number;
  status: Status | null;
  sleep: number;
  tox: number;
  vol: Volatile;
  iv: number;
  kos: number;
  /** What the other side has seen of it */
  seen: { moves: string[]; ability: boolean; item: boolean };
}

export interface Side {
  units: Unit[];
  active: number;
  spikes: number;
  toxicSpikes: number;
  rocks: boolean;
  reflect: number;
  lightScreen: number;
  tailwind: number;
  /** Turns until a wish comes true */
  wish: number;
}

export interface Battle {
  rng: number;
  turn: number;
  sides: [Side, Side];
  weather: Weather | null;
  /** Turns left, or 0 when an ability brought it and it stays */
  weatherT: number;
  trickRoom: number;
  winner: SideId | null;
  events: Ev[];
  /** Simulations skip the pictures */
  quiet: boolean;
}

export type Action = { k: 'move'; i: number } | { k: 'switch'; to: number };

export interface UnitView { idx: number; sp: string; types: TypeId[]; hp: number; max: number; status: Status | null; boosts: Record<StageId, number>; sub: boolean; away: boolean; confused: boolean; seeded: boolean; taunt: boolean; perish: number; party: { hp: number; max: number; status: Status | null }[] }
export interface FieldView { spikes: number; toxicSpikes: number; rocks: boolean; reflect: number; lightScreen: number; tailwind: number }
export interface View { u: [UnitView, UnitView]; f: [FieldView, FieldView]; weather: Weather | null; weatherT: number; trickRoom: number }

export type EvKind = 'say' | 'move' | 'hit' | 'hurt' | 'heal' | 'boost' | 'drop' | 'status' | 'cure' | 'faint' | 'in' | 'out' | 'ability' | 'item' | 'weather' | 'field' | 'miss' | 'immune' | 'block' | 'fail' | 'sub' | 'shape' | 'end';
export interface Ev {
  k: EvKind;
  side?: SideId;
  text?: string;
  move?: string;
  n?: number;
  eff?: number;
  crit?: boolean;
  status?: Status;
  stat?: StageId;
  view: View;
}

// ---------------------------------------------------------------------------------------------------------------
// Dice
// ---------------------------------------------------------------------------------------------------------------
export const nextRand = (s: { rng: number }): number => {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const randInt = (s: { rng: number }, lo: number, hi: number): number => lo + Math.floor(nextRand(s) * (hi - lo + 1));
export const pickOne = <T>(s: { rng: number }, from: readonly T[]): T => from[Math.floor(nextRand(s) * from.length)];
const chance = (s: { rng: number }, pct: number): boolean => pct >= 100 || nextRand(s) * 100 < pct;

// ---------------------------------------------------------------------------------------------------------------
// Making a creature
// ---------------------------------------------------------------------------------------------------------------
const noBoosts = (): Record<StageId, number> => ({ atk: 0, def: 0, spa: 0, spd: 0, spe: 0, acc: 0, eva: 0 });
const newVolatile = (): Volatile => ({
  boosts: noBoosts(), confused: 0, flinched: false, protect: false, protectRun: 0, sub: 0, seeded: false, yawn: 0, taunt: 0, encore: null,
  perish: 0, destiny: false, cursed: false, charging: null, away: null, recharge: false, rampage: null, choice: null, fresh: true, lastMove: null,
  struck: null, moved: false, fire: false, roost: false, light: false, copy: null, own: null,
});

export const computeStats = (sp: string, kit: number, iv: number): Record<BaseStat, number> => {
  const { base, kits } = DEX[sp];
  const tr = TRAINING[kits[kit].training];
  const out = {} as Record<BaseStat, number>;
  for (const s of Object.keys(base) as BaseStat[]) {
    const ev = tr.ev.includes(s) ? 63 : 0;
    const raw = Math.floor(((2 * base[s] + iv + ev) * LEVEL) / 100) + (s === 'hp' ? LEVEL + 10 : 5);
    const nature = s === tr.plus ? 1.1 : s === tr.minus ? 0.9 : 1;
    out[s] = Math.floor(raw * nature);
  }
  return out;
};

const slots = (ids: string[], pp?: number): MoveSlot[] => ids.map(id => ({ id, pp: pp ?? getMove(id).pp, max: pp ?? getMove(id).pp }));

export const makeUnit = (sp: string, kit: number, iv: number, uid: string): Unit => {
  const d = DEX[sp];
  const k = d.kits[kit];
  const stats = computeStats(sp, kit, iv);
  return {
    uid, sp, kit, name: d.name, types: d.types, stats, ability: k.ability, item: k.item, moves: slots(k.moves), hp: stats.hp,
    status: null, sleep: 0, tox: 0, vol: newVolatile(), iv, kos: 0,
    seen: { moves: [], ability: false, item: false },
  };
};

/** Rested, mended and re-equipped between bouts; its tally stays. */
export const restoreUnit = (u: Unit): Unit => ({ ...makeUnit(u.sp, u.kit, u.iv, u.uid), kos: u.kos });

const newSide = (units: Unit[]): Side => ({ units, active: 0, spikes: 0, toxicSpikes: 0, rocks: false, reflect: 0, lightScreen: 0, tailwind: 0, wish: 0 });

// ---------------------------------------------------------------------------------------------------------------
// Looking at the floor
// ---------------------------------------------------------------------------------------------------------------
export const other = (s: SideId): SideId => (s === 0 ? 1 : 0);
export const active = (b: Battle, s: SideId): Unit => b.sides[s].units[b.sides[s].active];
export const bench = (b: Battle, s: SideId): number[] => b.sides[s].units.flatMap((u, i) => (i !== b.sides[s].active && u.hp > 0 ? [i] : []));
export const isGrounded = (u: Unit): boolean => !u.types.includes('Flying') && u.ability !== 'levitate';
const has = (u: Unit, ...ids: AbilityId[]): boolean => ids.includes(u.ability);
const isChoice = (item: ItemId | null): boolean => item === 'choiceband' || item === 'choicespecs' || item === 'choicescarf';
export const stageMult = (n: number): number => (n >= 0 ? (2 + n) / 2 : 2 / (2 - n));
/** The stage that counts: Simple doubles whatever is written down, up to the usual limit */
const stageOf = (u: Unit, s: StageId): number => (has(u, 'simple') ? Math.max(-6, Math.min(6, u.vol.boosts[s] * 2)) : u.vol.boosts[s]);

export const getSpeed = (b: Battle, s: SideId): number => {
  const u = active(b, s);
  let v = u.stats.spe * stageMult(stageOf(u, 'spe'));
  if (u.item === 'choicescarf') v *= 1.5;
  if (u.status && has(u, 'quickfeet')) v *= 1.5;
  else if (u.status === 'PAR') v *= 0.25;
  if (u.vol.light && !u.item && has(u, 'unburden')) v *= 2;
  if (b.sides[s].tailwind) v *= 2;
  if ((b.weather === 'sun' && has(u, 'chlorophyll')) || (b.weather === 'rain' && has(u, 'swiftswim'))) v *= 2;
  return Math.floor(v);
};

const viewUnit = (side: Side): UnitView => {
  const u = side.units[side.active];
  return {
    idx: side.active, sp: u.vol.copy ?? u.sp, types: u.types, hp: u.hp, max: u.stats.hp, status: u.status, boosts: { ...u.vol.boosts }, sub: u.vol.sub > 0,
    away: Boolean(u.vol.away), confused: u.vol.confused > 0, seeded: u.vol.seeded, taunt: u.vol.taunt > 0, perish: u.vol.perish,
    party: side.units.map(x => ({ hp: x.hp, max: x.stats.hp, status: x.status })),
  };
};
const viewField = ({ spikes, toxicSpikes, rocks, reflect, lightScreen, tailwind }: Side): FieldView => ({ spikes, toxicSpikes, rocks, reflect, lightScreen, tailwind });
export const getView = (b: Battle): View => ({
  u: [viewUnit(b.sides[0]), viewUnit(b.sides[1])], f: [viewField(b.sides[0]), viewField(b.sides[1])], weather: b.weather, weatherT: b.weatherT, trickRoom: b.trickRoom,
});
const emit = (b: Battle, ev: Omit<Ev, 'view'>) => {
  if (!b.quiet) b.events.push({ ...ev, view: getView(b) });
};

const label = (b: Battle, s: SideId): string => (s === 1 ? `The foe's ${active(b, s).name.replace(/^The /, '')}` : active(b, s).name);
/** The same in the middle of a sentence */
const mid = (b: Battle, s: SideId): string => label(b, s).replace(/^The /, 'the ');
const showAbility = (b: Battle, s: SideId, text?: string) => {
  const u = active(b, s);
  u.seen.ability = true;
  emit(b, { k: 'ability', side: s, text: text ?? `${label(b, s)}: ${ABILITIES[u.ability].name}!` });
};
const showItem = (b: Battle, s: SideId, text: string, use = false) => {
  const u = active(b, s);
  u.seen.item = true;
  if (use) { u.item = null; u.vol.light = true; }
  emit(b, { k: 'item', side: s, text });
};

// ---------------------------------------------------------------------------------------------------------------
// What a blow would do
// ---------------------------------------------------------------------------------------------------------------
export interface HitContext { crit?: boolean; roll?: number; last?: boolean; fleeing?: boolean }

export const getMoveType = (b: Battle, m: Move): TypeId =>
  m.kind === 'weatherball' && b.weather ? ({ sun: 'Fire', rain: 'Water', sand: 'Rock', hail: 'Ice' } as const)[b.weather] : m.type;

/** How a move's type meets a target, abilities that refuse a type included. `why` names the ability that did it. */
export const getEffect = (b: Battle, from: SideId, m: Move): { mult: number; why: AbilityId | null } => {
  const u = active(b, from);
  const foe = active(b, other(from));
  const type = getMoveType(b, m);
  if (m.id === 'struggle') return { mult: 1, why: null };
  if (!has(u, 'moldbreaker')) {
    const refuse: Partial<Record<AbilityId, TypeId>> = { flashfire: 'Fire', waterabsorb: 'Water', dryskin: 'Water', voltabsorb: 'Electric', motordrive: 'Electric', levitate: 'Ground' };
    if (refuse[foe.ability] === type) return { mult: 0, why: foe.ability };
    if (m.sound && has(foe, 'soundproof')) return { mult: 0, why: foe.ability };
    if (m.kind === 'ohko' && has(foe, 'sturdy')) return { mult: 0, why: foe.ability };
  }
  const scrappy = has(u, 'scrappy') && (type === 'Normal' || type === 'Fighting');
  return { mult: foe.types.filter(d => !(foe.vol.roost && d === 'Flying')).reduce((x, d) => x * (scrappy && d === 'Ghost' ? 1 : typeHit(type, d)), 1), why: null };
};

const getPower = (b: Battle, from: SideId, m: Move, ctx: HitContext): number => {
  const u = active(b, from);
  const foe = active(b, other(from));
  switch (m.kind) {
    case 'facade': return u.status && u.status !== 'SLP' && u.status !== 'FRZ' ? m.bp * 2 : m.bp;
    case 'payback': return ctx.last ? m.bp * 2 : m.bp;
    case 'pursuit': return ctx.fleeing ? m.bp * 2 : m.bp;
    case 'revenge': return u.vol.struck ? m.bp * 2 : m.bp;
    case 'weatherball': return b.weather ? m.bp * 2 : m.bp;
    case 'gyro': return Math.max(1, Math.min(150, Math.floor((25 * getSpeed(b, other(from))) / Math.max(1, getSpeed(b, from))) + 1));
    case 'reversal': {
      const left = u.hp / u.stats.hp;
      return left < 0.042 ? 200 : left < 0.105 ? 150 : left < 0.21 ? 100 : left < 0.355 ? 80 : left < 0.688 ? 40 : 20;
    }
    default: return m.bp > 0 && foe.vol.away === 'earth' && m.id === 'earthquake' ? m.bp * 2 : m.bp;
  }
};

/** Whether a berry is about to soften a super effective blow of this type */
const isGuarded = (foe: Unit, type: TypeId): boolean => Boolean(foe.item && !foe.vol.sub && ITEMS[foe.item].resist === type);

/** Damage of one strike, before anything on the receiving end that refuses to die. No dice: crit and roll are passed in. */
export const calcDamage = (b: Battle, from: SideId, m: Move, ctx: HitContext = {}): { dmg: number; mult: number } => {
  const u = active(b, from);
  const foe = active(b, other(from));
  const foeSide = b.sides[other(from)];
  const { mult } = getEffect(b, from, m);
  if (m.cat === 'X' || mult === 0) return { dmg: 0, mult };
  if (m.kind === 'level') return { dmg: LEVEL, mult: 1 };
  if (m.kind === 'superfang') return { dmg: Math.max(1, Math.floor(foe.hp / 2)), mult: 1 };
  if (m.kind === 'endeavor') return { dmg: Math.max(0, foe.hp - u.hp), mult: 1 };
  if (m.kind === 'ohko') return { dmg: foe.stats.hp, mult: 1 };
  if (m.kind === 'counter') return { dmg: u.vol.struck?.cat === 'P' ? u.vol.struck.dmg * 2 : 0, mult: 1 };

  const type = getMoveType(b, m);
  const mold = has(u, 'moldbreaker');
  const guard = (id: AbilityId) => !mold && foe.ability === id;
  const phys = m.cat === 'P';
  const stab = u.types.includes(type) && m.id !== 'struggle';

  let bp = getPower(b, from, m, ctx);
  if (has(u, 'technician') && bp <= 60) bp *= 1.5;
  if (has(u, 'reckless') && m.recoil) bp *= 1.2;
  if (has(u, 'ironfist') && m.punch) bp *= 1.2;
  if (PINCH[u.ability] === type && u.hp <= u.stats.hp / 3) bp *= 1.5;
  if (u.vol.fire && type === 'Fire') bp *= 1.5;
  if (u.item && ITEMS[u.item].type === type) bp *= TYPE_ITEM_BOOST;
  if (u.item === 'muscleband' && phys) bp *= 1.1;
  if (u.item === 'wiseglasses' && !phys) bp *= 1.1;
  if (guard('thickfat') && (type === 'Fire' || type === 'Ice')) bp *= 0.5;
  if (guard('dryskin') && type === 'Fire') bp *= 1.25;
  if (m.id === 'solarbeam' && b.weather && b.weather !== 'sun') bp *= 0.5;

  const [offId, defId]: [StatId, StatId] = phys ? ['atk', 'def'] : ['spa', 'spd'];
  let offStage = guard('unaware') ? 0 : stageOf(u, offId);
  let defStage = has(u, 'unaware') ? 0 : stageOf(foe, defId);
  if (ctx.crit) { offStage = Math.max(0, offStage); defStage = Math.min(0, defStage); }
  let off = u.stats[offId] * stageMult(offStage);
  let def = foe.stats[defId] * stageMult(defStage);
  if (phys) {
    if (has(u, 'hugepower')) off *= 2;
    if (has(u, 'hustle')) off *= 1.5;
    if (has(u, 'guts') && u.status) off *= 1.5;
    if (u.item === 'choiceband') off *= 1.5;
  } else if (u.item === 'choicespecs') off *= 1.5;
  if (phys && foe.status && guard('marvelscale')) def *= 1.5;
  if (!phys && b.weather === 'sand' && foe.types.includes('Rock')) def *= 1.5;
  if (m.selfKO) def *= 0.5;

  let dmg = Math.floor((Math.floor((2 * LEVEL) / 5 + 2) * bp * off) / Math.max(1, def) / 50);
  if (phys && u.status === 'BRN' && !has(u, 'guts')) dmg *= 0.5;
  if (!ctx.crit && (phys ? foeSide.reflect : foeSide.lightScreen) && m.kind !== 'brickbreak') dmg *= 0.5;
  if (b.weather === 'sun') dmg *= type === 'Fire' ? 1.5 : type === 'Water' ? 0.5 : 1;
  if (b.weather === 'rain') dmg *= type === 'Water' ? 1.5 : type === 'Fire' ? 0.5 : 1;
  dmg = Math.floor(dmg) + 2;
  if (ctx.crit) dmg *= has(u, 'sniper') ? 3 : 2;
  if (u.item === 'lifeorb') dmg *= 1.3;
  dmg = Math.floor(dmg * (ctx.roll ?? 1));
  if (stab) dmg = Math.floor(dmg * (has(u, 'adaptability') ? 2 : 1.5));
  dmg = Math.floor(dmg * mult);
  if (mult > 1) {
    if (guard('solidrock')) dmg = Math.floor(dmg * 0.75);
    if (u.item === 'expertbelt') dmg = Math.floor(dmg * 1.2);
  }
  if (mult < 1 && has(u, 'tintedlens')) dmg *= 2;
  if (mult > 1 && isGuarded(foe, type)) dmg = Math.floor(dmg / 2);
  return { dmg: Math.max(1, dmg), mult };
};

/** Out of 100, or 0 when it cannot miss. One-hit knock-outs heed nothing but No Guard. */
export const getAccuracy = (b: Battle, from: SideId, m: Move): number => {
  const u = active(b, from);
  const foe = active(b, other(from));
  if (!m.acc || has(u, 'noguard') || has(foe, 'noguard')) return 0;
  if (m.kind === 'ohko') return m.acc;
  if ((m.id === 'thunder' && b.weather === 'rain') || (m.id === 'blizzard' && b.weather === 'hail')) return 0;
  let acc = m.id === 'thunder' && b.weather === 'sun' ? 50 : m.acc;
  const mold = has(u, 'moldbreaker');
  const n = Math.max(-6, Math.min(6, (!mold && has(foe, 'unaware') ? 0 : stageOf(u, 'acc')) - (has(u, 'unaware') ? 0 : stageOf(foe, 'eva'))));
  acc *= n >= 0 ? (3 + n) / 3 : 3 / (3 - n);
  if (!mold && ((b.weather === 'sand' && has(foe, 'sandveil')) || (b.weather === 'hail' && has(foe, 'snowcloak')))) acc *= 0.8;
  if (u.item === 'widelens') acc *= 1.1;
  if (foe.item === 'brightpowder') acc *= 0.9;
  if (has(u, 'compoundeyes')) acc *= 1.3;
  if (has(u, 'hustle') && m.cat === 'P') acc *= 0.8;
  return acc;
};

// ---------------------------------------------------------------------------------------------------------------
// What may be done
// ---------------------------------------------------------------------------------------------------------------
export interface Choices {
  moves: { i: number; id: string; ok: boolean; why: string }[];
  /** Nothing left to use: the only move is Struggle, index -1 */
  struggle: boolean;
  /** Locked into going on with something */
  forced: Action | null;
  switches: number[];
  /** Why nobody can be sent in */
  held: string;
}

export const getChoices = (b: Battle, s: SideId): Choices => {
  const u = active(b, s);
  const foe = active(b, other(s));
  const locked = u.vol.charging ?? u.vol.rampage?.id ?? null;
  const moves = u.moves.map((m, i) => {
    const def = getMove(m.id);
    const why =
      m.pp <= 0 ? 'No PP left'
      : u.vol.choice && isChoice(u.item) && u.vol.choice !== m.id && u.moves.some(x => x.id === u.vol.choice) ? `Locked in by its ${ITEMS[u.item!].name}`
      : u.vol.encore && u.vol.encore.id !== m.id ? 'Must repeat its last move'
      : u.vol.taunt && def.cat === 'X' ? 'Taunted: attacks only'
      : '';
    return { i, id: m.id, ok: !why, why };
  });
  const forced: Action | null = u.vol.recharge ? { k: 'move', i: 0 } : locked ? { k: 'move', i: Math.max(0, u.moves.findIndex(m => m.id === locked)) } : null;
  const trapped = foe.hp > 0 && ((has(foe, 'arenatrap') && isGrounded(u)) || (has(foe, 'shadowtag') && !has(u, 'shadowtag')));
  const others = bench(b, s);
  return {
    moves, forced, struggle: !moves.some(m => m.ok),
    switches: forced || trapped ? [] : others,
    held: !others.length ? 'Nobody is left to send in' : trapped ? `${foe.name}'s ${ABILITIES[foe.ability].name} holds it here` : forced ? 'It cannot stop now' : '',
  };
};

// ---------------------------------------------------------------------------------------------------------------
// Health, statuses and stat changes
// ---------------------------------------------------------------------------------------------------------------
const share = (u: Unit, f: number): number => Math.max(1, Math.floor(u.stats.hp * f));

const heal = (b: Battle, s: SideId, amount: number, text?: string): boolean => {
  const u = active(b, s);
  const n = Math.min(amount, u.stats.hp - u.hp);
  if (n <= 0 || u.hp <= 0) return false;
  u.hp += n;
  emit(b, { k: 'heal', side: s, n, text });
  return true;
};

const faint = (b: Battle, s: SideId) => {
  const u = active(b, s);
  if (u.hp > 0) return;
  emit(b, { k: 'faint', side: s, text: `${label(b, s)} is out!` });
  unshape(u);
  u.vol = newVolatile();
  u.status = null;
  if (b.winner === null && b.sides[s].units.every(x => x.hp <= 0)) b.winner = other(s);
};

/** Damage from anything but an attack; Struggle's is `sure` to land */
const hurt = (b: Battle, s: SideId, amount: number, text?: string, sure = false) => {
  const u = active(b, s);
  if (u.hp <= 0 || (!sure && has(u, 'magicguard'))) return;
  const n = Math.min(u.hp, Math.max(1, Math.floor(amount)));
  u.hp -= n;
  emit(b, { k: 'hurt', side: s, n, text });
  if (u.hp <= 0) faint(b, s);
  else nibble(b, s);
};

const PINCH_BERRY: Partial<Record<ItemId, StatId>> = { salacberry: 'spe', liechiberry: 'atk', petayaberry: 'spa' };
/** Berries eaten when health runs low */
const nibble = (b: Battle, s: SideId) => {
  const u = active(b, s);
  if (u.hp <= 0 || !u.item) return;
  if ((u.item === 'sitrusberry' && u.hp <= u.stats.hp / 2) || (PINCH_BERRY[u.item] && u.hp <= u.stats.hp / 4)) {
    const { item } = u;
    showItem(b, s, `${label(b, s)} ate its ${ITEMS[item].name}.`, true);
    taste(b, s, item);
  }
};
/** The good of a berry, for whoever has just eaten it */
const taste = (b: Battle, s: SideId, item: ItemId) => {
  const u = active(b, s);
  const stat = PINCH_BERRY[item];
  if (item === 'sitrusberry') heal(b, s, share(u, 0.25));
  if (stat) boost(b, s, { [stat]: 1 });
  if (u.status && (item === 'lumberry' || (item === 'chestoberry' && u.status === 'SLP'))) { u.status = null; emit(b, { k: 'cure', side: s, text: `${label(b, s)} shook it off.` }); }
  if (u.vol.confused && (item === 'lumberry' || item === 'persimberry')) { u.vol.confused = 0; emit(b, { k: 'cure', side: s, text: `${label(b, s)} snapped out of it.` }); }
};

const boost = (b: Battle, s: SideId, by: Boosts, fromFoe = false) => {
  const u = active(b, s);
  if (u.hp <= 0) return;
  let dropped = false;
  for (const [stat, n] of Object.entries(by) as [StageId, number][]) {
    if (fromFoe && n < 0 && stat === 'atk' && has(u, 'hypercutter')) { showAbility(b, s, `${label(b, s)}'s Hyper Cutter keeps its Attack up.`); continue; }
    if (fromFoe && n < 0 && has(u, 'clearbody')) { showAbility(b, s, `${label(b, s)}'s Clear Body keeps its stats up.`); return; }
    const was = u.vol.boosts[stat];
    const now = Math.max(-6, Math.min(6, was + n));
    if (now === was) {
      emit(b, { k: 'say', text: `${label(b, s)}'s ${STAT_NAME[stat]} cannot go any ${n > 0 ? 'higher' : 'lower'}.` });
      continue;
    }
    u.vol.boosts[stat] = now;
    if (now < was) dropped = true;
    const how = Math.abs(now - was) > 1 ? (n > 0 ? ' sharply' : ' harshly') : '';
    emit(b, { k: n > 0 ? 'boost' : 'drop', side: s, stat, n: now - was, text: `${label(b, s)}'s ${STAT_NAME[stat]}${how} ${n > 0 ? 'rose' : 'fell'}!` });
  }
  if (dropped && u.item === 'whiteherb') {
    for (const st of Object.keys(u.vol.boosts) as StageId[]) u.vol.boosts[st] = Math.max(0, u.vol.boosts[st]);
    showItem(b, s, `${label(b, s)}'s White Herb puts its stats right.`, true);
  }
};

const STATUS_TEXT: Record<Status, string> = { BRN: 'was burned', PAR: 'is paralysed', PSN: 'was poisoned', TOX: 'was badly poisoned', SLP: 'fell asleep', FRZ: 'was frozen solid' };

/** Why a status will not take, or an empty string. Shared by the rules, the machine players and the screen. */
export const getStatusRefusal = (b: Battle, s: SideId, status: Status, by: TypeId | null = null): string => {
  const u = active(b, s);
  if (u.hp <= 0) return 'It is out';
  if (u.status) return 'It already has a status';
  const t = (x: TypeId) => u.types.includes(x);
  if ((status === 'BRN' && t('Fire')) || (status === 'FRZ' && t('Ice')) || ((status === 'PSN' || status === 'TOX') && (t('Poison') || t('Steel')))) return `${u.types.join('/')} cannot get it`;
  if (status === 'PAR' && by === 'Electric' && t('Ground')) return 'Electricity does nothing to it';
  if (status === 'FRZ' && b.weather === 'sun') return 'The sun is too strong';
  if ((status === 'SLP' && has(u, 'insomnia')) || (status === 'PAR' && has(u, 'limber')) || ((status === 'PSN' || status === 'TOX') && has(u, 'immunity'))) return `${ABILITIES[u.ability].name} prevents it`;
  return '';
};

/** Moves lost to sleep: an Early Bird loses half */
const rested = (u: Unit, n: number): number => (has(u, 'earlybird') ? Math.floor(n / 2) : n);

const giveStatus = (b: Battle, s: SideId, status: Status, by: TypeId | null = null, passedOn = false): boolean => {
  if (getStatusRefusal(b, s, status, by)) return false;
  const u = active(b, s);
  u.status = status;
  u.tox = 0;
  if (status === 'SLP') u.sleep = rested(u, randInt(b, ...SLEEP_TURNS));
  emit(b, { k: 'status', side: s, status, text: `${label(b, s)} ${STATUS_TEXT[status]}!` });
  if (!passedOn && has(u, 'synchronize') && status !== 'SLP' && status !== 'FRZ' && !getStatusRefusal(b, other(s), status)) {
    showAbility(b, s);
    giveStatus(b, other(s), status === 'TOX' ? 'PSN' : status, null, true);
  }
  lum(b, s);
  return true;
};
const lum = (b: Battle, s: SideId) => {
  const u = active(b, s);
  if (u.hp <= 0 || !((u.item === 'lumberry' && (u.status || u.vol.confused)) || (u.item === 'chestoberry' && u.status === 'SLP') || (u.item === 'persimberry' && u.vol.confused))) return;
  const { item } = u;
  showItem(b, s, `${label(b, s)} ate its ${ITEMS[item].name}.`, true);
  taste(b, s, item);
};
const confuse = (b: Battle, s: SideId): boolean => {
  const u = active(b, s);
  if (u.hp <= 0 || u.vol.confused || has(u, 'owntempo')) return false;
  u.vol.confused = randInt(b, 2, 5);
  emit(b, { k: 'say', side: s, text: `${label(b, s)} is confused!` });
  lum(b, s);
  return true;
};

/** Weather from a move runs out; weather from an ability stays until something else blows it away */
const setWeather = (b: Battle, w: Weather, stays = false) => {
  if (b.weather === w) return false;
  b.weather = w;
  b.weatherT = stays ? 0 : WEATHER_TURNS;
  emit(b, { k: 'weather', text: { sun: 'The furnace doors swing wide: harsh sun!', rain: 'The pipes burst: rain!', sand: 'Slag and grit fly up: a sandstorm!', hail: 'The cold store opens: hail!' }[w] });
  return true;
};

// ---------------------------------------------------------------------------------------------------------------
// Coming and going
// ---------------------------------------------------------------------------------------------------------------
const keepOwn = (u: Unit) => { u.vol.own ??= { types: u.types, stats: u.stats, ability: u.ability, moves: u.moves }; };
const reshape = (u: Unit, like: Unit) => {
  keepOwn(u);
  u.vol.copy = like.vol.copy ?? like.sp;
  u.types = [...like.types];
  u.stats = { ...like.stats, hp: u.stats.hp };
  u.ability = like.ability;
  u.moves = slots(like.moves.map(m => m.id), 5);
  u.vol.boosts = { ...like.vol.boosts };
};
const unshape = (u: Unit) => { if (u.vol.own) Object.assign(u, u.vol.own); };

const leave = (b: Battle, s: SideId) => {
  const u = active(b, s);
  if (u.hp > 0 && has(u, 'naturalcure')) u.status = null;
  unshape(u);
  u.tox = 0;
  u.vol = newVolatile();
};

/** What an ability does on coming in */
const announce = (b: Battle, s: SideId) => {
  const u = active(b, s);
  const foe = active(b, other(s));
  if (u.hp <= 0) return;
  if (has(u, 'drought', 'drizzle', 'sandstream', 'snowwarning')) {
    const w = ({ drought: 'sun', drizzle: 'rain', sandstream: 'sand', snowwarning: 'hail' } as Record<string, Weather>)[u.ability];
    if (b.weather !== w) { showAbility(b, s); setWeather(b, w, true); }
    return;
  }
  if (foe.hp <= 0) return;
  if (has(u, 'intimidate') && !foe.vol.sub) {
    showAbility(b, s);
    boost(b, other(s), { atk: -1 }, true);
  } else if (has(u, 'download') && !foe.vol.sub) {
    showAbility(b, s);
    boost(b, s, foe.stats.def * stageMult(stageOf(foe, 'def')) < foe.stats.spd * stageMult(stageOf(foe, 'spd')) ? { atk: 1 } : { spa: 1 });
  } else if (has(u, 'trace') && !has(foe, 'trace')) {
    u.seen.ability = true;
    keepOwn(u);
    u.ability = foe.ability;
    emit(b, { k: 'ability', side: s, text: `${label(b, s)} traced ${ABILITIES[foe.ability].name}!` });
    announce(b, s);
  } else if (has(u, 'pressure', 'moldbreaker')) showAbility(b, s);
};

/** Puts one on the floor and lets the traps have it; `pass` carries stat changes over. */
const arrive = (b: Battle, s: SideId, to: number, pass?: Pick<Volatile, 'boosts' | 'sub' | 'seeded' | 'confused'>) => {
  const side = b.sides[s];
  side.active = to;
  const u = active(b, s);
  u.vol = newVolatile();
  if (pass) Object.assign(u.vol, pass, { boosts: { ...pass.boosts } });
  emit(b, { k: 'in', side: s, text: s === 0 ? `Go, ${u.name}!` : `${u.name} is sent in!` });
  if (side.rocks) hurt(b, s, (u.stats.hp / 8) * typeMult('Rock', u.types), `Sharp stones bite ${label(b, s)}.`);
  if (u.hp > 0 && isGrounded(u)) {
    if (side.spikes) hurt(b, s, u.stats.hp / [8, 6, 4][side.spikes - 1], `${label(b, s)} trod on the spikes.`);
    if (u.hp > 0 && side.toxicSpikes) {
      if (u.types.includes('Poison')) {
        side.toxicSpikes = 0;
        emit(b, { k: 'field', side: s, text: `${label(b, s)} soaked up the poisoned spikes.` });
      } else if (!has(u, 'magicguard')) giveStatus(b, s, side.toxicSpikes > 1 ? 'TOX' : 'PSN');
    }
  }
};

const switchTo = (b: Battle, s: SideId, to: number, pass?: Pick<Volatile, 'boosts' | 'sub' | 'seeded' | 'confused'>) => {
  if (active(b, s).hp > 0) emit(b, { k: 'out', side: s, text: s === 0 ? `${active(b, s).name}, come back!` : `${active(b, s).name} is called back.` });
  leave(b, s);
  arrive(b, s, to, pass);
  announce(b, s);
};

// ---------------------------------------------------------------------------------------------------------------
// Using a move
// ---------------------------------------------------------------------------------------------------------------
/** Asked whenever a side has to say who comes in */
export interface Ask { side: SideId; why: 'fallen' | 'uturn' | 'baton' }
type Run<T = void> = Generator<Ask, T, number>;

/** A stat of 1 more on the critical ladder is 1/16, 1/8, 1/4, 1/3, 1/2 */
const CRIT = [1 / 16, 1 / 8, 1 / 4, 1 / 3, 1 / 2];

/** Whether it gets to act at all this turn */
const canAct = (b: Battle, s: SideId, m: Move | null): boolean => {
  const u = active(b, s);
  if (u.vol.recharge) {
    u.vol.recharge = false;
    emit(b, { k: 'fail', side: s, text: `${label(b, s)} has to rest.` });
    return false;
  }
  if (u.status === 'SLP') {
    if (u.sleep <= 0) {
      u.status = null;
      emit(b, { k: 'cure', side: s, text: `${label(b, s)} woke up!` });
    } else {
      u.sleep--;
      emit(b, { k: 'status', side: s, status: 'SLP', text: `${label(b, s)} is fast asleep.` });
      if (m?.kind !== 'sleeptalk') return false;
    }
  }
  if (u.status === 'FRZ') {
    if (m?.thaw || chance(b, 20)) {
      u.status = null;
      emit(b, { k: 'cure', side: s, text: `${label(b, s)} thawed out!` });
    } else {
      emit(b, { k: 'status', side: s, status: 'FRZ', text: `${label(b, s)} is frozen solid.` });
      return false;
    }
  }
  if (u.vol.flinched) {
    if (has(u, 'innerfocus')) showAbility(b, s, `${label(b, s)} does not flinch.`);
    else {
      emit(b, { k: 'fail', side: s, text: `${label(b, s)} flinched!` });
      if (has(u, 'steadfast')) { showAbility(b, s); boost(b, s, { spe: 1 }); }
      return false;
    }
  }
  if (u.vol.confused) {
    u.vol.confused--;
    if (!u.vol.confused) emit(b, { k: 'cure', side: s, text: `${label(b, s)} snapped out of it.` });
    else {
      emit(b, { k: 'say', side: s, text: `${label(b, s)} is confused.` });
      if (chance(b, 50)) {
        const dmg = Math.floor((22 * 40 * u.stats.atk * stageMult(stageOf(u, 'atk'))) / (u.stats.def * stageMult(stageOf(u, 'def'))) / 50) + 2;
        u.hp = Math.max(0, u.hp - dmg);
        emit(b, { k: 'hurt', side: s, n: dmg, text: 'It hurt itself.' });
        if (u.hp <= 0) faint(b, s); else nibble(b, s);
        return false;
      }
    }
  }
  if (u.status === 'PAR' && !has(u, 'magicguard') && chance(b, 25)) {
    emit(b, { k: 'status', side: s, status: 'PAR', text: `${label(b, s)} cannot move!` });
    return false;
  }
  return true;
};

const failed = (b: Battle, s: SideId, text = 'But it failed.') => emit(b, { k: 'fail', side: s, text });

/** Lands a blow on whatever is there, a decoy or the creature itself. Returns what it cost and whether it reached the body. */
const land = (b: Battle, from: SideId, dmg: number, m: Move, mult: number, crit: boolean): { dealt: number; body: boolean } => {
  const to = other(from);
  const foe = active(b, to);
  if (foe.vol.sub > 0) {
    const n = Math.min(dmg, foe.vol.sub);
    foe.vol.sub -= n;
    emit(b, { k: 'sub', side: to, eff: mult, crit, move: m.id, text: foe.vol.sub ? 'The decoy takes it.' : 'The decoy breaks!' });
    return { dealt: n, body: false };
  }
  const full = foe.hp === foe.stats.hp;
  let n = Math.min(dmg, foe.hp);
  let saved = '';
  if (dmg >= foe.hp) {
    if (foe.item === 'focusband' && chance(b, 10)) { foe.seen.item = true; saved = 'hung on by its Focus Band!'; }
    else if (full && foe.item === 'focussash') { foe.item = null; foe.vol.light = true; foe.seen.item = true; saved = 'hung on by its Focus Sash!'; }
    if (saved) n = foe.hp - 1;
  }
  foe.hp -= n;
  if (m.cat !== 'X') foe.vol.struck = { cat: m.cat, dmg: n };
  emit(b, { k: 'hit', side: to, move: m.id, n, eff: mult, crit });
  if (saved) emit(b, { k: 'say', side: to, text: `${label(b, to)} ${saved}` });
  return { dealt: n, body: true };
};

const CONTACT_STATUS: Partial<Record<AbilityId, Status>> = { static: 'PAR', poisonpoint: 'PSN', flamebody: 'BRN' };

/** An ability turns a move aside, and may make something of it */
const drinkIn = (b: Battle, to: SideId, why: AbilityId) => {
  const foe = active(b, to);
  showAbility(b, to);
  if (why === 'flashfire') { foe.vol.fire = true; emit(b, { k: 'say', side: to, text: `${label(b, to)} drinks the fire in.` }); return; }
  if (why === 'motordrive') { boost(b, to, { spe: 1 }); return; }
  if (why === 'waterabsorb' || why === 'voltabsorb' || why === 'dryskin') heal(b, to, share(foe, 0.25));
  emit(b, { k: 'immune', side: to, text: `It does nothing to ${mid(b, to)}.` });
};

function* attack(b: Battle, s: SideId, m: Move, ctx: HitContext): Run {
  const u = active(b, s);
  const to = other(s);
  const foe = active(b, to);
  const { mult, why } = getEffect(b, s, m);
  if (mult === 0) {
    if (why) drinkIn(b, to, why);
    else emit(b, { k: 'immune', side: to, text: `It does nothing to ${mid(b, to)}.` });
    return;
  }
  if (m.kind === 'dreameater' && foe.status !== 'SLP') return failed(b, s);
  if (m.kind === 'endeavor' && foe.hp <= u.hp) return failed(b, s);
  if (m.kind === 'counter' && u.vol.struck?.cat !== 'P') return failed(b, s);
  if (m.kind === 'brickbreak') {
    const side = b.sides[to];
    if (side.reflect || side.lightScreen) {
      side.reflect = side.lightScreen = 0;
      emit(b, { k: 'field', side: to, text: 'The screens shatter!' });
    }
  }

  const hits = !m.hits ? 1 : has(u, 'skilllink') ? m.hits[1] : m.hits[0] === m.hits[1] ? m.hits[0] : pickOne(b, [2, 2, 2, 3, 3, 3, 4, 5]);
  const ladder = Math.min(4, (m.crit ?? 0) + (has(u, 'superluck') ? 1 : 0) + (u.item === 'scopelens' || u.item === 'razorclaw' ? 1 : 0));
  const canCrit = !(has(foe, 'battlearmor') && !has(u, 'moldbreaker')) && m.bp > 0;
  let total = 0;
  let count = 0;
  let body = false;
  let anyCrit = false;
  for (let h = 0; h < hits && foe.hp > 0 && u.hp > 0; h++) {
    const crit = canCrit && nextRand(b) < CRIT[ladder];
    const { dmg } = calcDamage(b, s, m, { ...ctx, crit, roll: randInt(b, 85, 100) / 100 });
    const hit = land(b, s, dmg, m, mult, crit);
    total += hit.dealt;
    body = body || hit.body;
    anyCrit = anyCrit || crit;
    count++;
    if (hit.body && mult > 1 && isGuarded(foe, getMoveType(b, m))) showItem(b, to, `${label(b, to)}'s ${ITEMS[foe.item!].name} took the edge off.`, true);
    if (crit && foe.hp > 0 && has(foe, 'angerpoint') && foe.vol.boosts.atk < 6) {
      showAbility(b, to);
      emit(b, { k: 'boost', side: to, stat: 'atk', n: 6 - foe.vol.boosts.atk, text: `${label(b, to)} is beside itself with rage!` });
      foe.vol.boosts.atk = 6;
    }
    if (m.contact && hit.body && u.hp > 0 && has(foe, 'roughskin')) { foe.seen.ability = true; hurt(b, s, u.stats.hp * TRAIT.rough, `${label(b, s)} is hurt by touching ${mid(b, to)}!`); }
  }
  const fixed = m.bp === 0 && m.kind !== 'gyro' && m.kind !== 'reversal';
  if (anyCrit) emit(b, { k: 'say', text: 'A critical hit!' });
  if (!fixed && mult > 1) emit(b, { k: 'say', text: mult > 2 ? 'It is devastating!' : 'It is super effective!' });
  if (!fixed && mult < 1) emit(b, { k: 'say', text: mult < 0.5 ? 'It barely leaves a mark.' : 'It is not very effective.' });
  if (count > 1) emit(b, { k: 'say', text: `It struck ${count} times.` });

  const kill = foe.hp <= 0;
  if (body && !kill) nibble(b, to);

  if (u.hp > 0 && total > 0) {
    if (m.drain) heal(b, s, Math.max(1, Math.floor(total * m.drain)), `${label(b, s)} drank its fill.`);
    if (u.item === 'shellbell') { if (heal(b, s, Math.max(1, Math.floor(total / 8)))) u.seen.item = true; }
  }

  const dusted = has(foe, 'shielddust') && !has(u, 'moldbreaker');
  if (body && !kill && !dusted) {
    const luck = has(u, 'serenegrace') ? 2 : 1;
    const type = getMoveType(b, m);
    for (const [pct, st] of [[m.brn, 'BRN'], [m.par, 'PAR'], [m.psn, 'PSN'], [m.tox, 'TOX'], [m.slp, 'SLP'], [m.frz, 'FRZ']] as [number | undefined, Status][]) {
      if (pct && chance(b, pct * luck)) giveStatus(b, to, st, type);
    }
    if (m.conf && chance(b, m.conf * luck)) confuse(b, to);
    if (m.foe && chance(b, (m.foeCh ?? 100) * luck)) boost(b, to, m.foe, true);
    if (!foe.vol.moved && ((m.flinch && chance(b, m.flinch * luck)) || (u.item === 'kingsrock' && !m.flinch && chance(b, 10)))) foe.vol.flinched = true;
  }
  if (body && !kill) {
    const type = getMoveType(b, m);
    if (foe.item && (m.kind === 'knockoff' || (m.kind === 'bugbite' && isBerry(foe.item)))) {
      if (has(foe, 'stickyhold') && !has(u, 'moldbreaker')) showAbility(b, to, `${label(b, to)}'s Sticky Hold keeps its item.`);
      else {
        const got = foe.item;
        foe.item = null;
        foe.vol.light = true;
        emit(b, { k: 'item', side: to, text: m.kind === 'bugbite' ? `${label(b, s)} ate the ${ITEMS[got].name}!` : `${label(b, to)} lost its ${ITEMS[got].name}!` });
        if (m.kind === 'bugbite' && u.hp > 0) taste(b, s, got);
      }
    }
    if (foe.status === 'FRZ' && type === 'Fire') { foe.status = null; emit(b, { k: 'cure', side: to, text: `${label(b, to)} thawed out!` }); }
  }
  if (m.self && u.hp > 0 && total > 0 && chance(b, (m.selfCh ?? 100) * (m.selfCh && has(u, 'serenegrace') ? 2 : 1))) boost(b, s, m.self);

  if (m.contact && body && u.hp > 0) {
    const st = has(foe, 'effectspore') ? pickOne(b, ['PSN', 'PAR', 'SLP'] as Status[]) : CONTACT_STATUS[foe.ability];
    if (st && chance(b, TRAIT.touch) && !getStatusRefusal(b, s, st)) { showAbility(b, to); giveStatus(b, s, st); }
  }
  if (m.kind === 'rapidspin' && u.hp > 0) {
    const side = b.sides[s];
    if (side.rocks || side.spikes || side.toxicSpikes || u.vol.seeded) {
      side.rocks = false; side.spikes = side.toxicSpikes = 0; u.vol.seeded = false;
      emit(b, { k: 'field', side: s, text: 'The floor is swept clear.' });
    }
  }

  if (kill) {
    const bonded = foe.vol.destiny;
    const burst = has(foe, 'aftermath') && m.contact;
    faint(b, to);
    if (foe.hp <= 0) {
      u.kos++;
      if (u.hp > 0 && burst) hurt(b, s, u.stats.hp / 4, `${label(b, s)} is caught in what is left of it.`);
      if (u.hp > 0 && bonded) {
        u.hp = 0;
        emit(b, { k: 'hurt', side: s, text: `${label(b, s)} is dragged down with it!` });
        faint(b, s);
      }
    }
  }

  if (u.hp > 0 && m.recoil && total > 0 && !has(u, 'rockhead')) hurt(b, s, total * m.recoil, `${label(b, s)} is hurt by the recoil.`);
  if (u.hp > 0 && m.id === 'struggle') hurt(b, s, u.stats.hp / 4, `${label(b, s)} is hurt by the recoil.`, true);
  if (u.hp > 0 && u.item === 'lifeorb' && total > 0) { u.seen.item = true; hurt(b, s, u.stats.hp / 10); }
  if (m.recharge && u.hp > 0) u.vol.recharge = true;

  if (m.kind === 'uturn' && u.hp > 0 && b.winner === null && bench(b, s).length) switchTo(b, s, yield { side: s, why: 'uturn' });
}

/** Moves that never do damage */
function* perform(b: Battle, s: SideId, m: Move): Run {
  const u = active(b, s);
  const to = other(s);
  const foe = active(b, to);
  const mine = b.sides[s];
  const theirs = b.sides[to];
  const screen = u.item === 'lightclay' ? 8 : SCREEN_TURNS;
  const lay = (ok: boolean, set: () => void, side: SideId, text: string) => {
    if (!ok) return failed(b, s);
    set();
    emit(b, { k: 'field', side, text });
  };
  if (m.weather) { if (!setWeather(b, m.weather)) failed(b, s); return; }
  if (m.heal) {
    const part = m.kind !== 'synthesis' || !b.weather ? m.heal : b.weather === 'sun' ? 2 / 3 : 1 / 4;
    if (!heal(b, s, Math.floor(u.stats.hp * part), `${label(b, s)} recovers.`)) failed(b, s);
    else if (m.id === 'roost') u.vol.roost = true;
    return;
  }
  switch (m.kind) {
    case 'protect': {
      if (nextRand(b) < 1 / 2 ** Math.min(3, u.vol.protectRun)) {
        u.vol.protect = true;
        u.vol.protectRun++;
        emit(b, { k: 'block', side: s, text: `${label(b, s)} braces itself.` });
      } else { u.vol.protectRun = 0; failed(b, s); }
      return;
    }
    case 'substitute': {
      const cost = Math.floor(u.stats.hp / 4);
      if (u.vol.sub || u.hp <= cost) return failed(b, s);
      u.hp -= cost;
      u.vol.sub = cost;
      emit(b, { k: 'sub', side: s, text: `${label(b, s)} props up a decoy.` });
      nibble(b, s);
      return;
    }
    case 'rest':
      if (u.hp === u.stats.hp || has(u, 'insomnia')) return failed(b, s);
      u.status = 'SLP';
      u.sleep = rested(u, 2);
      u.hp = u.stats.hp;
      emit(b, { k: 'heal', side: s, text: `${label(b, s)} sleeps it off.` });
      lum(b, s);
      return;
    case 'sleeptalk': return failed(b, s);
    case 'wish': return lay(!mine.wish, () => { mine.wish = 2; }, s, `${label(b, s)} makes a wish.`);
    case 'painsplit': {
      const pool = Math.floor((u.hp + foe.hp) / 2);
      u.hp = Math.min(u.stats.hp, pool);
      foe.hp = Math.min(foe.stats.hp, pool);
      emit(b, { k: 'hurt', side: to, text: 'They share the pain.' });
      return;
    }
    case 'bellydrum': {
      const cost = Math.floor(u.stats.hp / 2);
      if (u.hp <= cost || u.vol.boosts.atk >= 6) return failed(b, s);
      u.hp -= cost;
      u.vol.boosts.atk = 6;
      emit(b, { k: 'boost', side: s, stat: 'atk', n: 6, text: `${label(b, s)} drums its Attack to the limit!` });
      nibble(b, s);
      return;
    }
    case 'curse':
      if (!u.types.includes('Ghost')) return boost(b, s, { atk: 1, def: 1, spe: -1 });
      if (foe.vol.cursed) return failed(b, s);
      foe.vol.cursed = true;
      emit(b, { k: 'status', side: to, text: `${label(b, s)} spends its own life on a curse!` });
      hurt(b, s, u.stats.hp / 2);
      return;
    case 'haze':
      u.vol.boosts = noBoosts();
      foe.vol.boosts = noBoosts();
      emit(b, { k: 'field', text: 'Every stat change is wiped away.' });
      return;
    case 'memento':
      if (!foe.vol.sub) boost(b, to, { atk: -2, spa: -2 }, true);
      u.hp = 0;
      emit(b, { k: 'hurt', side: s });
      return faint(b, s);
    case 'leechseed':
      if (foe.types.includes('Grass')) { emit(b, { k: 'immune', side: to, text: `It does nothing to ${mid(b, to)}.` }); return; }
      return lay(!foe.vol.seeded, () => { foe.vol.seeded = true; }, to, `${label(b, to)} is seeded!`);
    case 'yawn':
      if (foe.vol.yawn || getStatusRefusal(b, to, 'SLP')) return failed(b, s);
      foe.vol.yawn = 2;
      emit(b, { k: 'say', side: to, text: `${label(b, to)} grows drowsy.` });
      return;
    case 'taunt': return lay(!foe.vol.taunt, () => { foe.vol.taunt = randInt(b, ...TAUNT_TURNS); }, to, `${label(b, to)} falls for the taunt!`);
    case 'encore': {
      const id = foe.vol.lastMove;
      return lay(Boolean(id) && !foe.vol.encore && !['encore', 'transform'].includes(id!) && foe.moves.some(x => x.id === id && x.pp > 0), () => { foe.vol.encore = { id: id!, t: randInt(b, ...ENCORE_TURNS) }; }, to, `${label(b, to)} has to do it again!`);
    }
    case 'trick': {
      if (!u.item && !foe.item) return failed(b, s);
      if (has(foe, 'stickyhold')) return showAbility(b, to, `${label(b, to)}'s Sticky Hold keeps its item.`);
      if (u.item) u.vol.light = true;
      if (foe.item) foe.vol.light = true;
      [u.item, foe.item] = [foe.item, u.item];
      u.vol.choice = foe.vol.choice = null;
      u.seen.item = foe.seen.item = true;
      emit(b, { k: 'item', side: s, text: `${label(b, s)} got ${u.item ? `the ${ITEMS[u.item].name}` : 'nothing'}; ${foe.name} got ${foe.item ? `the ${ITEMS[foe.item].name}` : 'nothing'}.` });
      return;
    }
    case 'roar': {
      const left = bench(b, to);
      if (!left.length) return failed(b, s);
      const next = pickOne(b, left);
      emit(b, { k: 'out', side: to, text: `${label(b, to)} is driven off!` });
      leave(b, to);
      arrive(b, to, next);
      announce(b, to);
      return;
    }
    case 'transform':
      if (foe.hp <= 0 || foe.vol.copy || foe.vol.away) return failed(b, s);
      reshape(u, foe);
      emit(b, { k: 'shape', side: s, text: `${label(b, s)} became a copy of ${foe.name}!` });
      return;
    case 'destinybond':
      u.vol.destiny = true;
      emit(b, { k: 'say', side: s, text: `${label(b, s)} ties its fate to the foe's.` });
      return;
    case 'perish':
      if (u.vol.perish && foe.vol.perish) return failed(b, s);
      for (const x of [u, foe]) if (!x.vol.perish && !(x === foe && has(x, 'soundproof'))) x.vol.perish = PERISH_TURNS + 1;
      emit(b, { k: 'field', text: `Everything that heard it falls in ${PERISH_TURNS} turns.` });
      return;
    case 'batonpass': {
      if (!bench(b, s).length) return failed(b, s);
      const { boosts, sub, seeded, confused } = u.vol;
      switchTo(b, s, yield { side: s, why: 'baton' }, { boosts, sub, seeded, confused });
      return;
    }
    case 'cure':
      for (const x of mine.units) if (!has(x, 'soundproof')) x.status = null;
      emit(b, { k: 'cure', side: s, text: 'A bell rings, and the whole team feels well.' });
      return;
    case 'spikes': return lay(theirs.spikes < 3, () => { theirs.spikes++; }, to, 'Spikes are scattered at their feet.');
    case 'toxicspikes': return lay(theirs.toxicSpikes < 2, () => { theirs.toxicSpikes++; }, to, 'Poisoned spikes are scattered at their feet.');
    case 'stealthrock': return lay(!theirs.rocks, () => { theirs.rocks = true; }, to, 'Sharp stones hang in the air around them.');
    case 'reflect': return lay(!mine.reflect, () => { mine.reflect = screen; }, s, 'Reflect: physical blows are halved.');
    case 'lightscreen': return lay(!mine.lightScreen, () => { mine.lightScreen = screen; }, s, 'Light Screen: special blows are halved.');
    case 'tailwind': return lay(!mine.tailwind, () => { mine.tailwind = TAILWIND_TURNS; }, s, 'A wind gets up behind them.');
    case 'trickroom':
      b.trickRoom = b.trickRoom ? 0 : TRICK_ROOM_TURNS;
      emit(b, { k: 'field', text: b.trickRoom ? 'The room turns inside out: the slow go first!' : 'The room is put right again.' });
      return;
    default: break;
  }
  // Plain stat changes and statuses
  if (m.self) boost(b, s, m.self);
  if (m.foe) boost(b, to, m.foe, true);
  for (const [pct, st] of [[m.brn, 'BRN'], [m.par, 'PAR'], [m.tox, 'TOX'], [m.slp, 'SLP']] as [number | undefined, Status][]) {
    if (!pct) continue;
    const no = getStatusRefusal(b, to, st, m.type);
    if (no) failed(b, s, `${no}.`);
    else giveStatus(b, to, st, m.type);
  }
  if (m.conf && !confuse(b, to)) failed(b, s);
}

/** Moves that reach for the foe, and so can be blocked, dodged or missed */
const SELF_KINDS = new Set(['protect', 'substitute', 'rest', 'sleeptalk', 'wish', 'bellydrum', 'haze', 'destinybond', 'perish', 'batonpass', 'cure', 'spikes', 'toxicspikes', 'stealthrock', 'reflect', 'lightscreen', 'trickroom', 'tailwind', 'transform']);
/** What goes round a decoy */
const PAST_DECOY = new Set(['roar', 'curse', 'taunt', 'encore']);
export const isAimed = (m: Move, user: Unit): boolean =>
  m.cat !== 'X' || Boolean(m.foe || m.brn || m.par || m.tox || m.slp || m.conf) || Boolean(m.kind && !SELF_KINDS.has(m.kind) && (m.kind !== 'curse' || user.types.includes('Ghost')));

function* useMove(b: Battle, s: SideId, id: string, ctx: HitContext & { foeAttacks?: boolean; free?: boolean }): Run {
  const u = active(b, s);
  const to = other(s);
  const m = getMove(id);
  const going = u.vol.charging === id || u.vol.rampage?.id === id;
  const slot = u.moves.find(x => x.id === id);
  if (slot && !going && !ctx.free) slot.pp = Math.max(0, slot.pp - (isAimed(m, u) && has(active(b, to), 'pressure') ? 2 : 1));
  if (isChoice(u.item) && !u.vol.choice && id !== 'struggle') u.vol.choice = id;
  if (!u.seen.moves.includes(id) && slot) u.seen.moves.push(id);
  if (m.kind !== 'protect') u.vol.protectRun = 0;
  u.vol.lastMove = id;
  const say = `${label(b, s)} used ${m.name}!`;

  if (m.charge && u.vol.charging !== id) {
    const skip = m.charge === 'sun' && b.weather === 'sun';
    if (!skip && u.item === 'powerherb') { emit(b, { k: 'say', text: say }); showItem(b, s, `${label(b, s)} spent its Power Herb.`, true); }
    else if (!skip) {
      u.vol.charging = id;
      u.vol.away = m.charge === 'sun' ? null : m.charge;
      emit(b, { k: 'out', side: s, move: id, text: { sun: `${label(b, s)} is gathering light!`, sky: `${label(b, s)} sprang out of reach!`, earth: `${label(b, s)} dug itself under!`, shade: `${label(b, s)} is gone!` }[m.charge] });
      return;
    }
  }
  u.vol.charging = null;
  u.vol.away = null;

  if (m.kind === 'sleeptalk') {
    emit(b, { k: 'move', side: s, move: id, text: say });
    const from = u.moves.filter(x => x.id !== id && !getMove(x.id).charge && getMove(x.id).kind !== 'rest');
    if (u.status !== 'SLP' || !from.length) return failed(b, s);
    yield* useMove(b, s, pickOne(b, from).id, { ...ctx, free: true });
    return;
  }

  emit(b, { k: 'move', side: s, move: id, text: say });
  const foe = active(b, to);

  if (m.rampage) {
    if (!u.vol.rampage) u.vol.rampage = { id, t: randInt(b, 2, 3) };
  }
  if ((m.kind === 'fakeout' && !u.vol.fresh) || (m.kind === 'sucker' && !ctx.foeAttacks)) return failed(b, s);

  if (isAimed(m, u)) {
    if (foe.hp <= 0) { failed(b, s, 'There is nothing there to hit.'); }
    else if (foe.vol.protect && m.charge !== 'shade') emit(b, { k: 'block', side: to, text: `${label(b, to)} was ready for it.` });
    else if (foe.vol.away && !(foe.vol.away === 'earth' && id === 'earthquake') && !(foe.vol.away === 'sky' && id === 'thunder') && !has(u, 'noguard') && !has(foe, 'noguard')) emit(b, { k: 'miss', side: to, text: 'There is nothing there to hit.' });
    else {
      const acc = getAccuracy(b, s, m);
      if (acc && !chance(b, acc)) emit(b, { k: 'miss', side: to, text: 'It missed!' });
      else if (m.cat !== 'X') yield* attack(b, s, m, ctx);
      else if (foe.vol.sub && !PAST_DECOY.has(m.kind ?? '')) failed(b, s, 'The decoy does not care.');
      else if (m.sound && has(foe, 'soundproof') && !has(u, 'moldbreaker')) { showAbility(b, to); emit(b, { k: 'immune', side: to, text: 'It hears nothing.' }); }
      else {
        const why = m.brn || m.par ? getEffect(b, s, m).why : null;
        if (why) drinkIn(b, to, why);
        else yield* perform(b, s, m);
      }
    }
  } else yield* perform(b, s, m);

  if (m.selfKO && u.hp > 0) {
    u.hp = 0;
    emit(b, { k: 'hurt', side: s });
    faint(b, s);
  }
  if (u.vol.rampage?.id === id) {
    if (--u.vol.rampage.t <= 0) {
      u.vol.rampage = null;
      if (u.hp > 0 && active(b, s) === u) confuse(b, s);
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The end of a turn
// ---------------------------------------------------------------------------------------------------------------
const tick = (b: Battle) => {
  const order: SideId[] = getSpeed(b, 0) >= getSpeed(b, 1) ? [0, 1] : [1, 0];
  const over = () => b.winner !== null;

  if (b.weather) {
    if (b.weatherT && --b.weatherT <= 0) {
      emit(b, { k: 'weather', text: { sun: 'The furnace doors shut.', rain: 'The pipes run dry.', sand: 'The grit settles.', hail: 'The cold store is sealed.' }[b.weather] });
      b.weather = null;
    } else for (const s of order) {
      const u = active(b, s);
      if (u.hp <= 0) continue;
      if (b.weather === 'sand' && !u.types.some(t => t === 'Rock' || t === 'Ground' || t === 'Steel') && !has(u, 'sandveil')) hurt(b, s, u.stats.hp / 16, `${label(b, s)} is scoured by the grit.`);
      if (b.weather === 'hail' && !u.types.includes('Ice') && !has(u, 'snowcloak', 'icebody')) hurt(b, s, u.stats.hp / 16, `${label(b, s)} is pelted by the hail.`);
      if ((b.weather === 'rain' && has(u, 'raindish')) || (b.weather === 'hail' && has(u, 'icebody'))) { if (heal(b, s, share(u, 1 / 16))) u.seen.ability = true; }
      if (b.weather === 'rain' && has(u, 'dryskin')) { if (heal(b, s, share(u, 1 / 8))) u.seen.ability = true; }
      if (b.weather === 'sun' && has(u, 'dryskin')) { u.seen.ability = true; hurt(b, s, u.stats.hp / 8, `The sun dries ${mid(b, s)} out.`); }
      if (over()) return;
    }
  }
  for (const s of order) {
    const side = b.sides[s];
    if (side.wish && --side.wish === 0) heal(b, s, share(active(b, s), 1 / 2), 'The wish comes true.');
  }
  for (const s of order) {
    const u = active(b, s);
    const foe = active(b, other(s));
    const alive = () => u.hp > 0 && !over();
    if (!alive()) continue;
    if (u.item === 'leftovers' && heal(b, s, share(u, 1 / 16))) u.seen.item = true;
    if (u.item === 'blacksludge') {
      u.seen.item = true;
      if (u.types.includes('Poison')) heal(b, s, share(u, 1 / 16));
      else hurt(b, s, u.stats.hp / 8, `${label(b, s)} is hurt by its Black Sludge.`);
    }
    if (alive() && u.vol.seeded && foe.hp > 0 && !has(u, 'magicguard')) {
      const n = Math.min(u.hp, share(u, 1 / 8));
      hurt(b, s, n, `The seeds drain ${mid(b, s)}.`);
      heal(b, other(s), n);
    }
    if (alive() && u.status) {
      const poisoned = u.status === 'PSN' || u.status === 'TOX';
      if (poisoned && has(u, 'poisonheal')) { if (heal(b, s, share(u, 1 / 8), `${label(b, s)} thrives on the poison.`)) u.seen.ability = true; }
      else if (u.status === 'BRN') hurt(b, s, u.stats.hp / 8, `${label(b, s)} is hurt by its burn.`);
      else if (u.status === 'PSN') hurt(b, s, u.stats.hp / 8, `${label(b, s)} is hurt by the poison.`);
      else if (u.status === 'TOX') hurt(b, s, (u.stats.hp * Math.min(15, ++u.tox)) / 16, `${label(b, s)} is hurt by the poison.`);
      else if (u.status === 'SLP' && foe.hp > 0 && has(foe, 'baddreams')) hurt(b, s, u.stats.hp / 8, `${label(b, s)} is having bad dreams.`);
    }
    if (alive() && u.vol.cursed) hurt(b, s, u.stats.hp / 4, `The curse gnaws at ${mid(b, s)}.`);
    if (!alive()) continue;
    if (u.vol.yawn && --u.vol.yawn === 0) giveStatus(b, s, 'SLP');
    if (u.vol.taunt && --u.vol.taunt === 0) emit(b, { k: 'say', side: s, text: `${label(b, s)} shakes off the taunt.` });
    if (u.vol.encore && (--u.vol.encore.t <= 0 || !u.moves.some(m => m.id === u.vol.encore!.id && m.pp > 0))) {
      u.vol.encore = null;
      emit(b, { k: 'say', side: s, text: `${label(b, s)}'s encore is over.` });
    }
    if (u.status && has(u, 'shedskin') && chance(b, 30)) { u.status = null; showAbility(b, s); emit(b, { k: 'cure', side: s, text: `${label(b, s)} shed its skin.` }); }
    if (!u.status && u.item === 'flameorb' && !getStatusRefusal(b, s, 'BRN')) { u.seen.item = true; giveStatus(b, s, 'BRN'); }
    if (!u.status && u.item === 'toxicorb' && !getStatusRefusal(b, s, 'TOX')) { u.seen.item = true; giveStatus(b, s, 'TOX'); }
    if (has(u, 'speedboost') && !u.vol.fresh && u.vol.boosts.spe < 6) { u.seen.ability = true; boost(b, s, { spe: 1 }); }
    if (u.vol.perish) {
      u.vol.perish--;
      emit(b, { k: 'say', side: s, text: u.vol.perish ? `${label(b, s)} falls in ${u.vol.perish}.` : `${label(b, s)}'s time is up.` });
      if (!u.vol.perish) { u.hp = 0; emit(b, { k: 'hurt', side: s }); faint(b, s); }
    }
  }
  for (const s of [0, 1] as SideId[]) {
    const side = b.sides[s];
    if (side.reflect && --side.reflect === 0) emit(b, { k: 'field', side: s, text: 'Reflect wears off.' });
    if (side.lightScreen && --side.lightScreen === 0) emit(b, { k: 'field', side: s, text: 'Light Screen wears off.' });
    if (side.tailwind && --side.tailwind === 0) emit(b, { k: 'field', side: s, text: 'The wind drops.' });
  }
  if (b.trickRoom && --b.trickRoom === 0) emit(b, { k: 'field', text: 'The room is put right again.' });
};

/** Asks each side with a fallen creature for the next, until everyone standing has survived coming in */
function* refill(b: Battle): Run {
  while (b.winner === null) {
    const empty = ([0, 1] as SideId[]).filter(s => active(b, s).hp <= 0);
    if (!empty.length) return;
    const next: [SideId, number][] = [];
    for (const s of empty) next.push([s, yield { side: s, why: 'fallen' }]);
    for (const [s, to] of next) arrive(b, s, to);
    for (const [s] of next) announce(b, s);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The bout
// ---------------------------------------------------------------------------------------------------------------
export const newBattle = (seed: number, mine: Unit[], theirs: Unit[], quiet = false): Battle => ({
  rng: seed | 0, turn: 0, sides: [newSide(mine), newSide(theirs)], weather: null, weatherT: 0, trickRoom: 0, winner: null, events: [], quiet,
});

/** Both leads step out */
export const openBattle = (b: Battle) => {
  arrive(b, 1, 0);
  arrive(b, 0, 0);
  const order: SideId[] = getSpeed(b, 0) >= getSpeed(b, 1) ? [0, 1] : [1, 0];
  for (const s of order) announce(b, s);
};

export function* takeTurn(b: Battle, acts: [Action, Action]): Run {
  b.turn++;
  /** Who was standing when the orders were given */
  const actors = [active(b, 0), active(b, 1)];
  for (const s of [0, 1] as SideId[]) {
    const v = active(b, s).vol;
    v.flinched = v.protect = v.moved = v.roost = false;
    v.struck = null;
  }
  const moveOf = (s: SideId): Move | null => {
    const a = acts[s];
    if (a.k !== 'move') return null;
    const u = active(b, s);
    return getMove(a.i < 0 ? 'struggle' : u.vol.encore?.id ?? u.moves[a.i].id);
  };
  const moves: [Move | null, Move | null] = [moveOf(0), moveOf(1)];
  const claw: [number, number] = [0, 0];
  for (const s of [0, 1] as SideId[]) if (active(b, s).item === 'quickclaw' && moves[s] && chance(b, 20)) { claw[s] = 1; showItem(b, s, `${label(b, s)}'s Quick Claw lets it move first!`); }
  const speeds = [getSpeed(b, 0), getSpeed(b, 1)];
  const coin = nextRand(b) < 0.5 ? 1 : -1;
  const faster = (): SideId => {
    const d = (speeds[0] - speeds[1]) * (b.trickRoom ? -1 : 1);
    return d === 0 ? (coin > 0 ? 0 : 1) : d > 0 ? 0 : 1;
  };

  // Whoever is leaving goes first, unless something is quick enough to catch them at the door
  const first = faster();
  for (const s of [first, other(first)]) {
    const a = acts[s];
    if (a.k !== 'switch') continue;
    const hunter = other(s);
    const chase = moves[hunter];
    if (chase?.kind === 'pursuit' && !active(b, hunter).vol.moved && canAct(b, hunter, chase)) {
      active(b, hunter).vol.moved = true;
      yield* useMove(b, hunter, chase.id, { fleeing: true });
    } else if (chase?.kind === 'pursuit') active(b, hunter).vol.moved = true;
    if (b.winner !== null) break;
    if (active(b, s).hp > 0) switchTo(b, s, a.to);
  }

  const prio = (s: SideId) => moves[s]?.prio ?? 0;
  const [p0, p1] = [prio(0) + claw[0] * 0.1, prio(1) + claw[1] * 0.1];
  const lead: SideId = p0 !== p1 ? (p0 > p1 ? 0 : 1) : first;
  for (const s of [lead, other(lead)]) {
    if (b.winner !== null) break;
    const m = moves[s];
    const u = active(b, s);
    // Somebody dragged in this turn does not get to act in place of the one that chose
    if (!m || u !== actors[s] || u.hp <= 0 || u.vol.moved) continue;
    const resting = u.vol.recharge;
    u.vol.destiny = false;
    u.vol.moved = true;
    if (!canAct(b, s, m)) {
      if (!resting) { u.vol.charging = null; u.vol.away = null; u.vol.rampage = null; }
      continue;
    }
    const foe = other(s);
    const theirMove = moves[foe];
    // An encore or a taunt that got in first changes the order already given
    const id = u.vol.encore && m.id !== 'struggle' ? u.vol.encore.id : m.id;
    if (u.vol.taunt && getMove(id).cat === 'X') { failed(b, s, `${label(b, s)} is too riled up for ${getMove(id).name}.`); continue; }
    yield* useMove(b, s, id, {
      last: s !== lead || acts[foe].k === 'switch',
      foeAttacks: Boolean(theirMove && theirMove.cat !== 'X' && !active(b, foe).vol.moved),
    });
  }

  if (b.winner === null) {
    for (const u of actors) if (u === active(b, 0) || u === active(b, 1)) u.vol.fresh = false;
    tick(b);
  }
  yield* refill(b);
  if (b.winner !== null) emit(b, { k: 'end', side: b.winner });
}
