import type { TypeId } from './factoryTypes';

/**
 * Battle Factory: every move, typed and numbered as in the fourth generation. What a move says on screen is written
 * from its own numbers by describeMove, so the words cannot drift from the rule.
 */
export type StatId = 'atk' | 'def' | 'spa' | 'spd' | 'spe';
/** Accuracy and evasion rise and fall like the others, but have no number of their own */
export type StageId = StatId | 'acc' | 'eva';
export type Boosts = Partial<Record<StageId, number>>;
export type Status = 'BRN' | 'PAR' | 'PSN' | 'TOX' | 'SLP' | 'FRZ';
export type Weather = 'sun' | 'rain' | 'sand' | 'hail';
/** P strikes Attack against Defence, S Special Attack against Special Defence, X does no damage of its own. */
export type MoveCat = 'P' | 'S' | 'X';

/** Moves with a rule of their own, each handled by name in the engine. */
export type MoveKind =
  | 'protect' | 'substitute' | 'rest' | 'sleeptalk' | 'wish' | 'painsplit' | 'bellydrum' | 'curse' | 'haze' | 'memento'
  | 'leechseed' | 'yawn' | 'taunt' | 'encore' | 'trick' | 'roar' | 'destinybond' | 'perish' | 'batonpass' | 'cure'
  | 'spikes' | 'toxicspikes' | 'stealthrock' | 'reflect' | 'lightscreen' | 'trickroom' | 'tailwind'
  | 'facade' | 'payback' | 'revenge' | 'reversal' | 'gyro' | 'knockoff' | 'pursuit' | 'sucker' | 'fakeout' | 'uturn'
  | 'rapidspin' | 'brickbreak' | 'dreameater' | 'superfang' | 'endeavor' | 'level' | 'counter' | 'weatherball'
  | 'synthesis' | 'transform' | 'bugbite' | 'ohko';

export interface MoveFx {
  prio?: number;
  crit?: number;
  recoil?: number;
  drain?: number;
  hits?: [number, number];
  /** Chances out of 100 */
  brn?: number; par?: number; psn?: number; tox?: number; slp?: number; frz?: number; conf?: number; flinch?: number;
  foe?: Boosts; foeCh?: number;
  self?: Boosts; selfCh?: number;
  heal?: number;
  weather?: Weather;
  kind?: MoveKind;
  /** Turn spent getting ready. `sun` is skipped in sunlight; the others put the user out of reach. */
  charge?: 'sun' | 'sky' | 'earth' | 'shade';
  recharge?: boolean;
  rampage?: boolean;
  selfKO?: boolean;
  thaw?: boolean;
  sound?: boolean;
  punch?: boolean;
  powder?: boolean;
  /** Contact, where it differs from the rule: P touches, S does not. */
  touch?: boolean;
}

export interface Move extends MoveFx {
  id: string;
  name: string;
  type: TypeId;
  cat: MoveCat;
  bp: number;
  /** Out of 100; 0 never misses */
  acc: number;
  pp: number;
  contact: boolean;
}

export const slugify = (name: string): string => name.toLowerCase().replace(/[^a-z0-9]/g, '');

export const MOVES: Record<string, Move> = {};
const add = (type: TypeId, rows: [string, MoveCat, number, number, number, MoveFx?][]) => {
  for (const [name, cat, bp, acc, pp, fx = {}] of rows) {
    const id = slugify(name);
    MOVES[id] = { ...fx, id, name, type, cat, bp, acc, pp, contact: fx.touch ?? cat === 'P' };
  }
};
const far = { touch: false };

add('Normal', [
  ['Quick Attack', 'P', 40, 100, 30, { prio: 1 }],
  ['Extreme Speed', 'P', 80, 100, 5, { prio: 1 }],
  ['Fake Out', 'P', 40, 100, 10, { prio: 1, flinch: 100, kind: 'fakeout' }],
  ['Headbutt', 'P', 70, 100, 15, { flinch: 30 }],
  ['Body Slam', 'P', 85, 100, 15, { par: 30 }],
  ['Hyper Fang', 'P', 80, 90, 15, { flinch: 10 }],
  ['Return', 'P', 102, 100, 20],
  ['Double-Edge', 'P', 120, 100, 15, { recoil: 1 / 3 }],
  ['Double Hit', 'P', 35, 90, 10, { hits: [2, 2] }],
  ['Facade', 'P', 70, 100, 20, { kind: 'facade' }],
  ['Rapid Spin', 'P', 20, 100, 40, { kind: 'rapidspin' }],
  ['Super Fang', 'P', 0, 90, 10, { kind: 'superfang' }],
  ['Endeavor', 'P', 0, 100, 5, { kind: 'endeavor' }],
  ['Giga Impact', 'P', 150, 90, 5, { recharge: true }],
  ['Explosion', 'P', 250, 100, 5, { selfKO: true, ...far }],
  ['Hyper Voice', 'S', 90, 100, 10, { sound: true }],
  ['Tri Attack', 'S', 80, 100, 10, { brn: 7, par: 7, frz: 7 }],
  ['Weather Ball', 'S', 50, 100, 10, { kind: 'weatherball' }],
  ['Swords Dance', 'X', 0, 0, 30, { self: { atk: 2 } }],
  ['Howl', 'X', 0, 0, 40, { self: { atk: 1 } }],
  ['Belly Drum', 'X', 0, 0, 10, { kind: 'bellydrum' }],
  ['Double Team', 'X', 0, 0, 15, { self: { eva: 1 } }],
  ['Sand Attack', 'X', 0, 100, 15, { foe: { acc: -1 } }],
  ['Horn Drill', 'P', 0, 30, 5, { kind: 'ohko' }],
  ['Guillotine', 'P', 0, 30, 5, { kind: 'ohko' }],
  ['Transform', 'X', 0, 0, 10, { kind: 'transform' }],
  ['Protect', 'X', 0, 0, 10, { prio: 3, kind: 'protect' }],
  ['Substitute', 'X', 0, 0, 10, { kind: 'substitute' }],
  ['Recover', 'X', 0, 0, 10, { heal: 0.5 }],
  ['Slack Off', 'X', 0, 0, 10, { heal: 0.5 }],
  ['Milk Drink', 'X', 0, 0, 10, { heal: 0.5 }],
  ['Wish', 'X', 0, 0, 10, { kind: 'wish' }],
  ['Heal Bell', 'X', 0, 0, 5, { kind: 'cure', sound: true }],
  ['Baton Pass', 'X', 0, 0, 40, { kind: 'batonpass' }],
  ['Sleep Talk', 'X', 0, 0, 10, { kind: 'sleeptalk' }],
  ['Pain Split', 'X', 0, 0, 20, { kind: 'painsplit' }],
  ['Yawn', 'X', 0, 0, 10, { kind: 'yawn' }],
  ['Encore', 'X', 0, 100, 5, { kind: 'encore' }],
  ['Roar', 'X', 0, 100, 20, { prio: -6, kind: 'roar', sound: true }],
  ['Whirlwind', 'X', 0, 100, 20, { prio: -6, kind: 'roar' }],
  ['Perish Song', 'X', 0, 0, 5, { kind: 'perish', sound: true }],
  ['Glare', 'X', 0, 75, 30, { par: 100 }],
  ['Screech', 'X', 0, 85, 40, { foe: { def: -2 }, sound: true }],
]);
add('Fire', [
  ['Flame Wheel', 'P', 60, 100, 25, { brn: 10, thaw: true }],
  ['Fire Fang', 'P', 65, 95, 15, { brn: 10, flinch: 10 }],
  ['Fire Punch', 'P', 75, 100, 15, { brn: 10, punch: true }],
  ['Flare Blitz', 'P', 120, 100, 15, { recoil: 1 / 3, brn: 10, thaw: true }],
  ['Lava Plume', 'S', 80, 100, 15, { brn: 30 }],
  ['Flamethrower', 'S', 95, 100, 15, { brn: 10 }],
  ['Heat Wave', 'S', 100, 90, 10, { brn: 10 }],
  ['Fire Blast', 'S', 120, 85, 5, { brn: 10 }],
  ['Overheat', 'S', 140, 90, 5, { self: { spa: -2 } }],
  ['Will-O-Wisp', 'X', 0, 75, 15, { brn: 100 }],
  ['Sunny Day', 'X', 0, 0, 5, { weather: 'sun' }],
]);
add('Water', [
  ['Aqua Jet', 'P', 40, 100, 20, { prio: 1 }],
  ['Waterfall', 'P', 80, 100, 15, { flinch: 20 }],
  ['Aqua Tail', 'P', 90, 90, 10],
  ['Surf', 'S', 95, 100, 15],
  ['Muddy Water', 'S', 95, 85, 10, { foe: { acc: -1 }, foeCh: 30 }],
  ['Hydro Pump', 'S', 120, 80, 5],
  ['Rain Dance', 'X', 0, 0, 5, { weather: 'rain' }],
]);
add('Electric', [
  ['Thunder Fang', 'P', 65, 95, 15, { par: 10, flinch: 10 }],
  ['Thunder Punch', 'P', 75, 100, 15, { par: 10, punch: true }],
  ['Volt Tackle', 'P', 120, 100, 15, { recoil: 1 / 3, par: 10 }],
  ['Charge Beam', 'S', 50, 90, 10, { self: { spa: 1 }, selfCh: 70 }],
  ['Discharge', 'S', 80, 100, 15, { par: 30 }],
  ['Thunderbolt', 'S', 95, 100, 15, { par: 10 }],
  ['Thunder', 'S', 120, 70, 10, { par: 30 }],
  ['Thunder Wave', 'X', 0, 100, 20, { par: 100 }],
]);
add('Grass', [
  ['Seed Bomb', 'P', 80, 100, 15, far],
  ['Leaf Blade', 'P', 90, 100, 15, { crit: 1 }],
  ['Power Whip', 'P', 120, 85, 10],
  ['Wood Hammer', 'P', 120, 100, 15, { recoil: 1 / 3 }],
  ['Giga Drain', 'S', 60, 100, 10, { drain: 0.5 }],
  ['Energy Ball', 'S', 80, 100, 10, { foe: { spd: -1 }, foeCh: 10 }],
  ['Solar Beam', 'S', 120, 100, 10, { charge: 'sun' }],
  ['Leaf Storm', 'S', 140, 90, 5, { self: { spa: -2 } }],
  ['Leech Seed', 'X', 0, 90, 10, { kind: 'leechseed' }],
  ['Spore', 'X', 0, 100, 15, { slp: 100, powder: true }],
  ['Sleep Powder', 'X', 0, 75, 15, { slp: 100, powder: true }],
  ['Stun Spore', 'X', 0, 75, 30, { par: 100, powder: true }],
  ['Synthesis', 'X', 0, 0, 5, { heal: 0.5, kind: 'synthesis' }],
]);
add('Ice', [
  ['Ice Shard', 'P', 40, 100, 30, { prio: 1, ...far }],
  ['Avalanche', 'P', 60, 100, 10, { prio: -4, kind: 'revenge' }],
  ['Ice Fang', 'P', 65, 95, 15, { frz: 10, flinch: 10 }],
  ['Ice Punch', 'P', 75, 100, 15, { frz: 10, punch: true }],
  ['Icy Wind', 'S', 55, 95, 15, { foe: { spe: -1 }, foeCh: 100 }],
  ['Ice Beam', 'S', 95, 100, 10, { frz: 10 }],
  ['Blizzard', 'S', 120, 70, 5, { frz: 10 }],
  ['Sheer Cold', 'S', 0, 30, 5, { kind: 'ohko' }],
  ['Haze', 'X', 0, 0, 30, { kind: 'haze' }],
]);
add('Fighting', [
  ['Mach Punch', 'P', 40, 100, 30, { prio: 1, punch: true }],
  ['Drain Punch', 'P', 60, 100, 5, { drain: 0.5, punch: true }],
  ['Brick Break', 'P', 75, 100, 15, { kind: 'brickbreak' }],
  ['Hammer Arm', 'P', 100, 90, 10, { self: { spe: -1 }, punch: true }],
  ['Cross Chop', 'P', 100, 80, 5, { crit: 1 }],
  ['Dynamic Punch', 'P', 100, 50, 5, { conf: 100, punch: true }],
  ['Close Combat', 'P', 120, 100, 5, { self: { def: -1, spd: -1 } }],
  ['Superpower', 'P', 120, 100, 5, { self: { atk: -1, def: -1 } }],
  ['Reversal', 'P', 0, 100, 15, { kind: 'reversal' }],
  ['Counter', 'P', 0, 100, 20, { prio: -5, kind: 'counter' }],
  ['Vacuum Wave', 'S', 40, 100, 30, { prio: 1 }],
  ['Aura Sphere', 'S', 90, 0, 20],
  ['Focus Blast', 'S', 120, 70, 5, { foe: { spd: -1 }, foeCh: 10 }],
  ['Bulk Up', 'X', 0, 0, 20, { self: { atk: 1, def: 1 } }],
]);
add('Poison', [
  ['Poison Fang', 'P', 50, 100, 15, { tox: 30 }],
  ['Cross Poison', 'P', 70, 100, 20, { crit: 1, psn: 10 }],
  ['Poison Jab', 'P', 80, 100, 20, { psn: 30 }],
  ['Gunk Shot', 'P', 120, 70, 5, { psn: 30, ...far }],
  ['Sludge Bomb', 'S', 90, 100, 10, { psn: 30 }],
  ['Toxic', 'X', 0, 85, 10, { tox: 100 }],
  ['Toxic Spikes', 'X', 0, 0, 20, { kind: 'toxicspikes' }],
]);
add('Ground', [
  ['Bonemerang', 'P', 50, 90, 10, { hits: [2, 2], ...far }],
  ['Bone Club', 'P', 65, 85, 20, { flinch: 10, ...far }],
  ['Dig', 'P', 80, 100, 10, { charge: 'earth' }],
  ['Earthquake', 'P', 100, 100, 10, far],
  ['Mud-Slap', 'S', 20, 100, 10, { foe: { acc: -1 }, foeCh: 100 }],
  ['Fissure', 'P', 0, 30, 5, { kind: 'ohko', ...far }],
  ['Mud Shot', 'S', 55, 95, 15, { foe: { spe: -1 }, foeCh: 100 }],
  ['Earth Power', 'S', 90, 100, 10, { foe: { spd: -1 }, foeCh: 10 }],
  ['Spikes', 'X', 0, 0, 20, { kind: 'spikes' }],
]);
add('Flying', [
  ['Wing Attack', 'P', 60, 100, 35],
  ['Aerial Ace', 'P', 60, 0, 20],
  ['Drill Peck', 'P', 80, 100, 20],
  ['Bounce', 'P', 85, 85, 5, { charge: 'sky', par: 30 }],
  ['Fly', 'P', 90, 95, 15, { charge: 'sky' }],
  ['Brave Bird', 'P', 120, 100, 15, { recoil: 1 / 3 }],
  ['Air Slash', 'S', 75, 95, 20, { flinch: 30 }],
  ['Roost', 'X', 0, 0, 10, { heal: 0.5 }],
  ['Tailwind', 'X', 0, 0, 30, { kind: 'tailwind' }],
  ['Feather Dance', 'X', 0, 100, 15, { foe: { atk: -2 } }],
]);
add('Psychic', [
  ['Psycho Cut', 'P', 70, 100, 20, { crit: 1, ...far }],
  ['Zen Headbutt', 'P', 80, 90, 15, { flinch: 20 }],
  ['Extrasensory', 'S', 80, 100, 30, { flinch: 10 }],
  ['Psychic', 'S', 90, 100, 10, { foe: { spd: -1 }, foeCh: 10 }],
  ['Dream Eater', 'S', 100, 100, 15, { drain: 0.5, kind: 'dreameater' }],
  ['Hypnosis', 'X', 0, 60, 20, { slp: 100 }],
  ['Calm Mind', 'X', 0, 0, 20, { self: { spa: 1, spd: 1 } }],
  ['Cosmic Power', 'X', 0, 0, 20, { self: { def: 1, spd: 1 } }],
  ['Amnesia', 'X', 0, 0, 20, { self: { spd: 2 } }],
  ['Agility', 'X', 0, 0, 30, { self: { spe: 2 } }],
  ['Rest', 'X', 0, 0, 10, { kind: 'rest' }],
  ['Reflect', 'X', 0, 0, 20, { kind: 'reflect' }],
  ['Light Screen', 'X', 0, 0, 30, { kind: 'lightscreen' }],
  ['Trick Room', 'X', 0, 0, 5, { prio: -7, kind: 'trickroom' }],
  ['Trick', 'X', 0, 100, 10, { kind: 'trick' }],
]);
add('Bug', [
  ['Pin Missile', 'P', 14, 85, 20, { hits: [2, 5], ...far }],
  ['Bug Bite', 'P', 60, 100, 20, { kind: 'bugbite' }],
  ['U-turn', 'P', 70, 100, 20, { kind: 'uturn' }],
  ['X-Scissor', 'P', 80, 100, 15],
  ['Attack Order', 'P', 90, 100, 15, { crit: 1, ...far }],
  ['Megahorn', 'P', 120, 85, 10],
  ['Signal Beam', 'S', 75, 100, 15, { conf: 10 }],
  ['Bug Buzz', 'S', 90, 100, 10, { foe: { spd: -1 }, foeCh: 10, sound: true }],
  ['String Shot', 'X', 0, 95, 40, { foe: { spe: -1 } }],
  ['Tail Glow', 'X', 0, 0, 20, { self: { spa: 2 } }],
  ['Defend Order', 'X', 0, 0, 10, { self: { def: 1, spd: 1 } }],
  ['Heal Order', 'X', 0, 0, 10, { heal: 0.5 }],
]);
add('Rock', [
  ['Rock Blast', 'P', 25, 80, 10, { hits: [2, 5], ...far }],
  ['Rock Slide', 'P', 75, 90, 10, { flinch: 30, ...far }],
  ['Stone Edge', 'P', 100, 80, 5, { crit: 1, ...far }],
  ['Head Smash', 'P', 150, 80, 5, { recoil: 1 / 2 }],
  ['Ancient Power', 'S', 60, 100, 5, { self: { atk: 1, def: 1, spa: 1, spd: 1, spe: 1 }, selfCh: 10 }],
  ['Power Gem', 'S', 70, 100, 20],
  ['Rock Polish', 'X', 0, 0, 20, { self: { spe: 2 } }],
  ['Stealth Rock', 'X', 0, 0, 20, { kind: 'stealthrock' }],
  ['Sandstorm', 'X', 0, 0, 10, { weather: 'sand' }],
]);
add('Ghost', [
  ['Shadow Sneak', 'P', 40, 100, 30, { prio: 1 }],
  ['Shadow Punch', 'P', 60, 0, 20, { punch: true }],
  ['Shadow Claw', 'P', 70, 100, 15, { crit: 1 }],
  ['Shadow Force', 'P', 120, 100, 5, { charge: 'shade' }],
  ['Shadow Ball', 'S', 80, 100, 15, { foe: { spd: -1 }, foeCh: 20 }],
  ['Night Shade', 'S', 0, 100, 15, { kind: 'level' }],
  ['Confuse Ray', 'X', 0, 100, 10, { conf: 100 }],
  ['Curse', 'X', 0, 0, 10, { kind: 'curse' }],
  ['Destiny Bond', 'X', 0, 0, 5, { kind: 'destinybond' }],
]);
add('Dragon', [
  ['Dragon Claw', 'P', 80, 100, 15],
  ['Dragon Rush', 'P', 100, 75, 10, { flinch: 20 }],
  ['Outrage', 'P', 120, 100, 15, { rampage: true }],
  ['Dragon Breath', 'S', 60, 100, 20, { par: 30 }],
  ['Dragon Pulse', 'S', 90, 100, 10],
  ['Draco Meteor', 'S', 140, 90, 5, { self: { spa: -2 } }],
  ['Dragon Dance', 'X', 0, 0, 20, { self: { atk: 1, spe: 1 } }],
]);
add('Dark', [
  ['Knock Off', 'P', 20, 100, 20, { kind: 'knockoff' }],
  ['Pursuit', 'P', 40, 100, 20, { kind: 'pursuit' }],
  ['Payback', 'P', 50, 100, 10, { kind: 'payback' }],
  ['Bite', 'P', 60, 100, 25, { flinch: 30 }],
  ['Faint Attack', 'P', 60, 0, 20],
  ['Night Slash', 'P', 70, 100, 15, { crit: 1 }],
  ['Sucker Punch', 'P', 80, 100, 5, { prio: 1, kind: 'sucker' }],
  ['Crunch', 'P', 80, 100, 15, { foe: { def: -1 }, foeCh: 20 }],
  ['Dark Pulse', 'S', 80, 100, 15, { flinch: 20 }],
  ['Nasty Plot', 'X', 0, 0, 20, { self: { spa: 2 } }],
  ['Taunt', 'X', 0, 100, 20, { kind: 'taunt' }],
  ['Switcheroo', 'X', 0, 100, 10, { kind: 'trick' }],
  ['Memento', 'X', 0, 100, 10, { kind: 'memento' }],
]);
add('Steel', [
  ['Bullet Punch', 'P', 40, 100, 30, { prio: 1, punch: true }],
  ['Metal Claw', 'P', 50, 95, 35, { self: { atk: 1 }, selfCh: 10 }],
  ['Steel Wing', 'P', 70, 90, 25, { self: { def: 1 }, selfCh: 10 }],
  ['Iron Head', 'P', 80, 100, 15, { flinch: 30 }],
  ['Meteor Mash', 'P', 100, 85, 10, { self: { atk: 1 }, selfCh: 20, punch: true }],
  ['Gyro Ball', 'P', 0, 100, 5, { kind: 'gyro' }],
  ['Iron Defense', 'X', 0, 0, 15, { self: { def: 2 } }],
]);

/** What anything does once it has nothing left to use. */
export const STRUGGLE: Move = { id: 'struggle', name: 'Struggle', type: 'Normal', cat: 'P', bp: 50, acc: 0, pp: 1, contact: true };
export const getMove = (id: string): Move => (id === 'struggle' ? STRUGGLE : MOVES[id]);

// --- Numbers the rules and the words share ---
export const SCREEN_TURNS = 5;
export const WEATHER_TURNS = 5;
export const TRICK_ROOM_TURNS = 5;
export const TAILWIND_TURNS = 3;
/** Anywhere from the first to the second */
export const TAUNT_TURNS: [number, number] = [3, 5];
export const ENCORE_TURNS: [number, number] = [3, 7];
export const SLEEP_TURNS: [number, number] = [1, 4];
export const PERISH_TURNS = 3;

export const STAT_NAME: Record<StageId, string> = { acc: 'Accuracy', eva: 'Evasion', atk: 'Attack', def: 'Defence', spa: 'Sp. Atk', spd: 'Sp. Def', spe: 'Speed' };
export const STATUS_WORD: Record<Status, string> = { BRN: 'burn', PAR: 'paralyse', PSN: 'poison', TOX: 'badly poison', SLP: 'put to sleep', FRZ: 'freeze' };
export const WEATHER_NAME: Record<Weather, string> = { sun: 'harsh sun', rain: 'rain', sand: 'a sandstorm', hail: 'hail' };

const frac = (n: number) => (n === 0.5 ? 'half' : n < 0.4 ? 'a third' : `${Math.round(n * 100)}%`);
const list = (parts: string[]) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0]);
const boostWords = (b: Boosts) => {
  const entries = Object.entries(b) as [StageId, number][];
  if (entries.length === 5) return 'raises all five stats by 1';
  const by = new Map<number, string[]>();
  for (const [s, n] of entries) by.set(n, [...(by.get(n) ?? []), STAT_NAME[s]]);
  return list([...by].map(([n, names]) => `${n > 0 ? 'raises' : 'lowers'} ${list(names)} by ${Math.abs(n)}`));
};

const KIND_WORDS: Record<MoveKind, string> = {
  protect: 'Blocks every attack this turn. Less likely to work twice running.',
  substitute: 'Spends a quarter of its health on a decoy that takes the blows.',
  rest: 'Sleeps for two turns and wakes fully healed.',
  sleeptalk: 'Uses one of its other moves at random while asleep.',
  wish: 'At the end of next turn, whoever is standing there gets back half their health.',
  painsplit: "Pools both creatures' health and shares it out evenly.",
  bellydrum: 'Spends half its health to raise Attack to the limit.',
  curse: 'Raises Attack and Defence by 1, lowers Speed by 1. A Ghost instead pays half its health to drain the foe by a quarter each turn.',
  haze: 'Wipes every stat change on both sides.',
  memento: 'The user falls, and the foe loses 2 Attack and 2 Sp. Atk.',
  leechseed: 'Drains an eighth of the foe every turn and feeds it to the user. Grass types are immune.',
  yawn: 'The foe falls asleep at the end of its next turn unless it leaves.',
  taunt: `The foe can only use attacks for ${TAUNT_TURNS.join(' to ')} turns.`,
  encore: `The foe must repeat its last move for ${ENCORE_TURNS.join(' to ')} turns.`,
  trick: 'Swaps held items with the foe.',
  roar: 'Drives the foe out and drags in another at random. Goes last.',
  destinybond: 'If the user is knocked out before it moves again, so is the attacker.',
  perish: `Everything on the field falls in ${PERISH_TURNS} turns unless it leaves.`,
  batonpass: 'Switches out and hands its stat changes to the next one in.',
  cure: 'Cures the whole team of burns, sleep, poison and the rest.',
  spikes: 'Hurts grounded foes as they come in. Lays up to three deep.',
  toxicspikes: 'Poisons grounded foes as they come in; two layers poison badly.',
  stealthrock: 'Hurts every foe that comes in, more if it is weak to Rock.',
  reflect: `Halves physical damage to your side for ${SCREEN_TURNS} turns.`,
  lightscreen: `Halves special damage to your side for ${SCREEN_TURNS} turns.`,
  trickroom: `The slower creature moves first for ${TRICK_ROOM_TURNS} turns.`,
  tailwind: `Doubles your side's Speed for ${TAILWIND_TURNS} turns.`,
  facade: 'Doubles in power if the user is burned, poisoned or paralysed.',
  payback: 'Doubles in power if the user moves last.',
  revenge: 'Goes late, and doubles in power if the foe has struck this turn.',
  reversal: 'Stronger the less health the user has left, up to 200 power.',
  gyro: 'Stronger the slower the user is beside the foe, up to 150 power.',
  knockoff: "Knocks away the foe's held item for the rest of the bout.",
  pursuit: 'Doubles in power, and strikes first, if the foe is switching out.',
  sucker: 'Fails unless the foe is about to attack.',
  fakeout: 'Only works on the turn the user comes in.',
  uturn: 'The user then switches out.',
  rapidspin: 'Clears traps and leech seeds from your side.',
  brickbreak: 'Breaks Reflect and Light Screen.',
  dreameater: 'Only works on a sleeping foe.',
  superfang: "Halves the foe's remaining health.",
  endeavor: "Cuts the foe's health down to match the user's.",
  level: 'Always deals 50 damage.',
  counter: 'Goes last and returns double the physical damage taken this turn.',
  weatherball: 'Doubles in power and changes type to suit the weather.',
  synthesis: 'Two thirds in harsh sun, a quarter in any other weather.',
  transform: 'Becomes a copy of the foe, with 5 PP for each of its moves.',
  bugbite: "Eats the foe's berry and gets the good of it.",
  ohko: 'Knocks the foe out if it lands.',
};

const CHARGE_WORDS = {
  sun: 'Gathers light for a turn first, unless the sun is out.',
  sky: 'Climbs out of reach, then strikes next turn.',
  earth: 'Digs out of reach, then strikes next turn.',
  shade: 'Vanishes, then strikes next turn, even through Protect.',
};

/** The whole of what a move does beyond its power, in plain words. */
export const describeMove = (m: Move): string => {
  const out: string[] = [];
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  if (m.hits) out.push(m.hits[0] === m.hits[1] ? 'Strikes twice.' : `Strikes ${m.hits[0]} to ${m.hits[1]} times.`);
  if (m.charge) out.push(CHARGE_WORDS[m.charge]);
  if (m.kind && m.kind !== 'synthesis') out.push(KIND_WORDS[m.kind]);
  if (m.prio && m.prio > 0 && m.prio < 3) out.push('Goes first.');
  if (!m.acc && m.cat !== 'X') out.push('Never misses.');
  if (m.crit) out.push('Often lands a critical hit.');
  if (m.drain) out.push(`Heals the user by ${frac(m.drain)} of the damage.`);
  if (m.recoil) out.push(`The user takes ${frac(m.recoil)} of the damage back.`);
  if (m.selfKO) out.push('The user falls. Halves the Defence it strikes.');
  if (m.recharge) out.push('The user must rest next turn.');
  if (m.rampage) out.push('Locks the user in for 2 to 3 turns, then leaves it confused.');
  if (m.heal) out.push(`Restores ${frac(m.heal)} of its health.`);
  if (m.kind === 'synthesis') out.push(KIND_WORDS.synthesis);
  if (m.weather) out.push(`Brings ${WEATHER_NAME[m.weather]} for ${WEATHER_TURNS} turns.`);
  if (m.brn && m.par && m.frz) out.push(`${m.brn}% each to burn, paralyse or freeze.`);
  else {
    const ch: [number | undefined, Status][] = [[m.brn, 'BRN'], [m.par, 'PAR'], [m.psn, 'PSN'], [m.tox, 'TOX'], [m.slp, 'SLP'], [m.frz, 'FRZ']];
    for (const [n, s] of ch) if (n) out.push(n >= 100 ? (s === 'SLP' ? 'Puts the foe to sleep.' : `${cap(STATUS_WORD[s])}s the foe.`) : `${n}% to ${STATUS_WORD[s]}.`);
  }
  if (m.conf) out.push(m.conf >= 100 ? 'Confuses the foe.' : `${m.conf}% to confuse.`);
  if (m.flinch) out.push(m.flinch >= 100 ? 'The foe flinches.' : `${m.flinch}% to make the foe flinch.`);
  if (m.foe) out.push(m.foeCh && m.foeCh < 100 ? `${m.foeCh}%: ${boostWords(m.foe).replace(/^(raises|lowers)/, "$1 the foe's")}.` : `${cap(boostWords(m.foe).replace(/^(raises|lowers)/, "$1 the foe's"))}.`);
  if (m.self) out.push(m.selfCh && m.selfCh < 100 ? `${m.selfCh}%: ${boostWords(m.self)}.` : m.bp ? `${cap(boostWords(m.self))} for the user.` : `${cap(boostWords(m.self))}.`);
  if (m.id === 'thunder') out.push('Never misses in rain.');
  if (m.id === 'blizzard') out.push('Never misses in hail.');
  return out.join(' ') || 'A plain, honest blow.';
};
