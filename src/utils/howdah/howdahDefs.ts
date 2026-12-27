/**
 * Howdah: words, layouts and numbers. Pure data, no state and no rules.
 * Lengths are in cells (the screen decides how large a cell is), times in seconds.
 */

export type Side = 'you' | 'foe';
export type OrganId = 'heart' | 'scab' | 'gut' | 'lungs' | 'legs' | 'crop' | 'eye' | 'maw' | 'throat';
/** Organs that take pulse. The gut's share is decided by which weapons are switched on. */
export type PulseOrgan = 'lungs' | 'scab' | 'gut' | 'legs' | 'crop';
export type Trade = 'butcher' | 'suturer' | 'stoker' | 'drover' | 'hand';
export type WeaponId = 'bone_volley' | 'bile_lobe' | 'marrow_lance' | 'quill_burst' | 'rot_spit' | 'tick_pod';

export interface RoomDef { id: OrganId; x: number; y: number; w: number; h: number; hp: number }
export interface CrewDef { name: string; trade: Trade }
export interface BeastDef {
  name: string;
  /** Cells across, for placing the body on screen. */
  cols: number;
  rows: number;
  blood: number;
  rooms: RoomDef[];
  crew: CrewDef[];
  weapons: WeaponId[];
  /** Which weapons start switched on, and the pulse every other organ asks for. */
  weaponsOn: boolean[];
  want: Record<Exclude<PulseOrgan, 'gut'>, number>;
  crewStart: OrganId[];
}

// --- Rules that are quoted on screen -------------------------------------------------------
/** Pulse made by each unhurt part of the heart. */
export const PULSE_PER_HEART = 2;
export const HEART_CREW_PULSE = 1;
/** Pulse needed for each layer of scab. */
export const PULSE_PER_SCAB = 2;
export const SCAB_REGROW = 5.5;
export const DODGE_PER_LEG = 0.07;
export const DODGE_CREW = 0.08;
export const AIM_CREW = 0.1;
/** Chance that a shot loosed by a blind beast strays to some other part. */
export const BLIND_STRAY = 0.6;
/** How much faster a crewed organ works (gut, scab, lungs). */
export const CREW_HASTE = 0.2;
export const CROP_HEAL = 7;

export const BREATH_GAIN = 5;
export const BREATH_LOSS = 2.2;
/** Under this much breath, crew choke. */
export const BREATH_CHOKE = 20;
export const CHOKE_HURT = 5;
/** Under this much breath, rot dies back by itself. */
export const BREATH_ROT_STARVES = 35;

export const ROT_START = 45;
export const ROT_GROWTH = 3.5;
export const ROT_STARVE = 9;
export const ROT_SPREAD_AT = 80;
export const ROT_SPREAD_CHANCE = 0.09;
/** Seconds of rot at half strength or more that cost an organ one part. */
export const ROT_BITE = 7;
export const ROT_HURT = 3.5;

export const WOUND_DRAIN = 0.22;

export const BURN_RATE = 15;
export const STAUNCH_RATE = 14;
/** Seconds for one pair of hands to mend one part of an organ. */
export const MEND_TIME = 4.5;

export const TICK_HP = 40;
export const TICK_HURT = 8;
export const TICK_CHEW = 6.5;
export const CREW_HURT = 9;
export const CREW_HP = 100;
export const CREW_SPEED = 1.7;

/** What a trade does at double rate; a drover walks this much faster instead. */
export const TRADE_BONUS = 2;
export const DROVER_SPEED = 1.7;

export const FEED_BLOOD = 9;
export const FEED_FRENZY = 14;
export const FRENZY_RATE = 2;

export const SHOT_FLIGHT = 1.15;
export const SHOT_GAP = 0.28;

export interface WeaponDef {
  name: string;
  pulse: number;
  charge: number;
  shots: number;
  damage: number;
  pierce?: boolean;
  /** Chance that a hit leaves an open wound or rot behind. */
  wound?: number;
  rot?: number;
  ticks?: number;
  blurb: string;
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  bone_volley: {
    name: 'Bone Volley', pulse: 2, charge: 13.5, shots: 3, damage: 1, wound: 0.15,
    blurb: '3 shots, 1 damage each. Good for tearing off scab.',
  },
  bile_lobe: {
    name: 'Bile Lobe', pulse: 1, charge: 12, shots: 1, damage: 1, rot: 1,
    blurb: '1 shot, 1 damage. A hit always starts rot.',
  },
  marrow_lance: {
    name: 'Marrow Lance', pulse: 2, charge: 19, shots: 1, damage: 2, pierce: true, wound: 0.6,
    blurb: '1 shot, 2 damage. Goes straight through scab, and often opens a wound.',
  },
  quill_burst: {
    name: 'Quill Burst', pulse: 2, charge: 13.5, shots: 3, damage: 1, wound: 0.3,
    blurb: '3 shots, 1 damage each.',
  },
  rot_spit: {
    name: 'Rot Spit', pulse: 1, charge: 15, shots: 1, damage: 1, rot: 1,
    blurb: '1 shot, 1 damage. A hit always starts rot.',
  },
  tick_pod: {
    name: 'Tick Pod', pulse: 1, charge: 24, shots: 1, damage: 0, ticks: 2, pierce: true,
    blurb: 'Bursts inside and lets out 2 ticks.',
  },
};

export const ORGANS: Record<OrganId, { name: string; does: string }> = {
  heart: { name: 'Heart', does: `Each unhurt part makes ${PULSE_PER_HEART} pulse. Crew here add ${HEART_CREW_PULSE} more.` },
  scab: { name: 'Scab', does: `Every ${PULSE_PER_SCAB} pulse grows a layer that stops one shot. Crew here make it regrow faster.` },
  gut: { name: 'Gut', does: 'Feeds the weapons. Crew here make them charge faster.' },
  lungs: { name: 'Lungs', does: `Keeps breath up. Under ${BREATH_CHOKE}% the crew choke, but under ${BREATH_ROT_STARVES}% rot dies back.` },
  legs: { name: 'Legs', does: `Each pulse adds ${Math.round(DODGE_PER_LEG * 100)}% dodge. Crew here add ${Math.round(DODGE_CREW * 100)}% more.` },
  crop: { name: 'Crop', does: 'With pulse, it heals the crew standing in it.' },
  eye: { name: 'Eye', does: `Crew here add ${Math.round(AIM_CREW * 100)}% to hit. A ruined eye makes most shots stray.` },
  maw: { name: 'Maw', does: `Feed it one of your crew for ${FEED_BLOOD} blood and a frenzy.` },
  throat: { name: 'Throat', does: 'Only a way through.' },
};

export const TRADES: Record<Trade, { name: string; does: string; colour: string }> = {
  butcher: { name: 'Butcher', does: 'Kills ticks twice as fast', colour: '#d9584a' },
  suturer: { name: 'Suturer', does: 'Mends and staunches twice as fast', colour: '#e8e0c8' },
  stoker: { name: 'Stoker', does: 'Burns out rot twice as fast, and it never hurts them', colour: '#e59a3c' },
  drover: { name: 'Drover', does: 'Walks much faster', colour: '#6fb3c8' },
  hand: { name: 'Hand', does: '', colour: '#9a9088' },
};

export const YOUR_BEAST: BeastDef = {
  name: 'Mother Tallow',
  cols: 8,
  rows: 3,
  blood: 40,
  rooms: [
    { id: 'scab', x: 2, y: 0, w: 2, h: 1, hp: 4 },
    { id: 'lungs', x: 4, y: 0, w: 2, h: 1, hp: 2 },
    { id: 'eye', x: 7, y: 0, w: 1, h: 1, hp: 2 },
    { id: 'crop', x: 1, y: 1, w: 2, h: 1, hp: 2 },
    { id: 'heart', x: 3, y: 1, w: 2, h: 1, hp: 4 },
    { id: 'throat', x: 5, y: 1, w: 2, h: 1, hp: 0 },
    { id: 'maw', x: 7, y: 1, w: 1, h: 1, hp: 0 },
    { id: 'legs', x: 1, y: 2, w: 2, h: 1, hp: 3 },
    { id: 'gut', x: 3, y: 2, w: 2, h: 1, hp: 5 },
  ],
  crew: [
    { name: 'Osk', trade: 'butcher' },
    { name: 'Wen', trade: 'suturer' },
    { name: 'Pell', trade: 'stoker' },
    { name: 'Idda', trade: 'drover' },
  ],
  weapons: ['bone_volley', 'bile_lobe', 'marrow_lance'],
  weaponsOn: [true, true, false],
  want: { lungs: 1, scab: 2, legs: 2, crop: 0 },
  crewStart: ['gut', 'heart', 'legs', 'eye'],
};

export const FOE_BEAST: BeastDef = {
  name: 'The Gaunt',
  cols: 6,
  rows: 3,
  blood: 34,
  rooms: [
    { id: 'eye', x: 0, y: 0, w: 1, h: 1, hp: 2 },
    { id: 'maw', x: 0, y: 1, w: 1, h: 1, hp: 0 },
    { id: 'throat', x: 1, y: 1, w: 1, h: 1, hp: 0 },
    { id: 'lungs', x: 2, y: 0, w: 2, h: 1, hp: 2 },
    { id: 'heart', x: 2, y: 1, w: 2, h: 1, hp: 5 },
    { id: 'gut', x: 2, y: 2, w: 2, h: 1, hp: 5 },
    { id: 'scab', x: 4, y: 0, w: 2, h: 1, hp: 4 },
    { id: 'legs', x: 4, y: 1, w: 2, h: 1, hp: 2 },
  ],
  crew: [
    { name: 'a hand', trade: 'hand' },
    { name: 'a hand', trade: 'hand' },
    { name: 'a hand', trade: 'hand' },
  ],
  weapons: ['quill_burst', 'rot_spit', 'tick_pod'],
  weaponsOn: [true, true, true],
  want: { lungs: 1, scab: 4, legs: 2, crop: 0 },
  crewStart: ['gut', 'heart', 'legs'],
};
