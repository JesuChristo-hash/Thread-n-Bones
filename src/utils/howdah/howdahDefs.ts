/**
 * Howdah: words, layouts and numbers. Pure data, no state and no rules.
 * Lengths are in cells (the screen decides how large a cell is), times in seconds.
 */

export type Side = 'you' | 'foe';
export type OrganId = 'heart' | 'scab' | 'gut' | 'lungs' | 'legs' | 'crop' | 'eye' | 'maw' | 'throat';
/** Organs that take pulse. The gut's share is decided by which weapons are switched on. */
export type PulseOrgan = 'lungs' | 'scab' | 'gut' | 'legs' | 'crop';
export type Trade = 'butcher' | 'suturer' | 'stoker' | 'drover' | 'hand';
export type WeaponId =
  | 'bone_volley' | 'bile_lobe' | 'marrow_lance' | 'quill_burst' | 'rot_spit' | 'tick_pod'
  | 'scald_jet' | 'spine_flurry' | 'mortar_lump' | 'brood_spit' | 'mire_belch'
  | 'spore_glob' | 'needle_spray' | 'tendon_snap' | 'crown_volley' | 'blight_lance';

export interface RoomDef { id: OrganId; x: number; y: number; w: number; h: number; hp: number }
export type MasteryStation = 'eye' | 'gut' | 'scab' | 'legs';
export type CrewMastery = Partial<Record<MasteryStation, number>>;
export interface CrewDef { name: string; trade: Trade; hp?: number; mastery?: CrewMastery; station?: OrganId }
/** Per-beast rule modifiers applied by organ grafts. Unset fields use the global defaults. */
export interface BeastMods {
  woundDrainMult?: number;
  staunchRateMult?: number;
  tickSelfChance?: number;
  rotChargeBonus?: number;
  rotSpreadMult?: number;
  rotBiteMult?: number;
  scabRegrowMult?: number;
  keepScabGrow?: boolean;
  breathLossMult?: number;
  rotStarvesAt?: number;
  feedBloodBonus?: number;
  feedFrenzyBonus?: number;
  hungerDrain?: number;
  cropHealMult?: number;
  cropBloodDrain?: number;
  aimCrewBonus?: number;
  extraWoundChance?: number;
  blindStray?: number;
}
export interface BeastDef {
  name: string;
  /** Cells across, for placing the body on screen. */
  cols: number;
  rows: number;
  blood: number;
  /** Starting blood for this fight when carrying damage across a run. */
  startBlood?: number;
  rooms: RoomDef[];
  crew: CrewDef[];
  weapons: WeaponId[];
  /** Which weapons start switched on, and the pulse every other organ asks for. */
  weaponsOn: boolean[];
  want: Record<Exclude<PulseOrgan, 'gut'>, number>;
  crewStart: OrganId[];
  mods?: BeastMods;
  grafts?: string[];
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
export const MASTERY_STATIONS: readonly MasteryStation[] = ['eye', 'gut', 'scab', 'legs'];
export const MASTERY_XP_RANK1 = 30;
export const MASTERY_XP_RANK2 = 75;
export const MASTERY_AIM_PER_RANK = 0.04;
export const MASTERY_DODGE_PER_RANK = 0.03;
export const MASTERY_HASTE_PER_RANK = 0.08;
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
/** Air drained per second inside a chamber with an open exterior flank vent. */
export const VENT_DRAIN = 36;
/** Per-second airflow equalization coefficient across an open interior sphincter valve. */
export const AIR_EQUALIZE = 2.4;
/** Additional rot snuffing per second when toxic ash-air floods a vented chamber. */
export const VENT_ROT_SNUFF = 26;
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

/** Seconds a tick must chew to breach a closed sphincter door, and rot spread multiplier across one. */
export const DOOR_CHEW_TIME = 6;
export const DOOR_ROT_MULT = 0.25;

// --- Ash-race rules (?howdah&race prototype) -----------------------------------------------
export const RACE_START_LEAD = 60;
export const RACE_WARN_LEAD = 35;
export const RACE_CHOKE_LEAD = 25;
/** Lead lost per second with ruined legs (60 -> 0 in ~34.3s). */
export const RACE_DRAG_RATE = 1.75;
/** Weapon charge speed multiplier while a beast's legs are ruined in race mode. */
export const RACE_RUINED_LEGS_CHARGE_MULT = 0.5;
export const RACE_EXTRA_PULSE_GAIN = 0.55;
export const RACE_CREW_GAIN = 0.38;
export const RACE_GAP_FREE = 10;
export const RACE_AIM_PER_GAP = 0.0042;
export const RACE_MAX_AIM_PENALTY = 0.26;
/** Blood drained per second at 0 lead (40 -> 0 in ~22.9s). */
export const RACE_ASH_BLOOD_DRAIN = 1.75;
export const SPUR_BLOOD_COST = 3;
export const SPUR_DURATION = 5;
export const SPUR_GAIN = 3.2;
export const SPUR_COOLDOWN = 11;
/** Marrow salvaged when the ash claims a foe instead of you (no graft). */
export const RACE_ASH_KILL_MARROW = 18;

// --- Body-as-UI vascular prototype (?howdah&body) ------------------------------------------
export const BODY_BPM_MIN = 40;
/** At or below this BPM, open wounds clot and close on their own and strain drains fast. */
export const BODY_CLOT_BPM = 60;
export const BODY_BPM_NORMAL = 70;
export const BODY_BPM_MAX = 150;
export const BODY_LITRES_PER_BLOOD = 12;
/** Maximum fraction of total clamped-organ capacity cardiac output can feed at once. */
export const BODY_VENOUS_RETURN_CAP = 0.80;
/** Safe continuous BPM ceiling; beating faster builds heart strain (slowly near 70, fast near 150). */
export const BODY_STRAIN_BPM = 70;
export const BODY_STRAIN_LINEAR = 0.036;
export const BODY_STRAIN_QUAD = 3.6;
export const BODY_MILD_COOL_BASE = 1.2;
export const BODY_MILD_COOL_SLOPE = 0.15;
export const BODY_RECOVERY_COOL_BASE = 12.0;
export const BODY_RECOVERY_COOL_SLOPE = 0.45;
/** Autonomous wound clotting rate per second at or below BODY_CLOT_BPM (0 above). */
export const BODY_CLOT_RATE_BASE = 13;
export const BODY_CLOT_RATE_SLOPE = 0.65;
/** Strain threshold where the heart falters (uneven beat and lost flow). */
export const BODY_FALTER_STRAIN = 60;
/** Flow multiplier applied during falter spasms. */
export const BODY_FALTER_FLOW_MULT = 0.62;
/** Loud warning threshold when lungs fail or oxygen drops below this percentage. */
export const BODY_LOW_O2_WARN = 40;
/** Primary anoxic damage per second at 0% O2 (100 HP lasts ~18.5s >= 15s; others stagger). */
export const BODY_ANOXIA_DPS = 5.4;
/** Seconds a collapsed crewmember survives at 0 HP waiting to be dragged to the Crop. */
export const BODY_COLLAPSE_TIME = 20;
/** HP restored when a collapsed crewmember is dragged into the Crop. */
export const BODY_REVIVE_HP = 28;
/** Residual fraction of wound bleeding that still oozes when an organ's vessel clamp is pinched shut. */
export const BODY_CLAMP_BLEED_FLOOR = 0.2;
/** Arterial travel time in seconds from the heart to each clamped organ (near -> far). */
export const BODY_VESSEL_DELAY: Record<PulseOrgan, number> = {
  lungs: 0.25,
  crop: 0.55,
  gut: 0.95,
  scab: 1.45,
  legs: 1.95,
};
export type OrganCondition = 'healthy' | 'bruised' | 'torn' | 'mangled' | 'dead';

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
  scald_jet: {
    name: 'Scald Jet', pulse: 2, charge: 14, shots: 2, damage: 1, rot: 0.85, wound: 0.35,
    blurb: '2 shots, 1 damage each. Usually starts rot and can open a wound.',
  },
  spine_flurry: {
    name: 'Spine Flurry', pulse: 3, charge: 11.5, shots: 4, damage: 1, wound: 0.25,
    blurb: '4 shots, 1 damage each. Shreds heavy scab in one volley.',
  },
  mortar_lump: {
    name: 'Mortar Lump', pulse: 1, charge: 16, shots: 1, damage: 2, wound: 0.25,
    blurb: '1 heavy shot, 2 damage. Stopped by scab.',
  },
  brood_spit: {
    name: 'Brood Spit', pulse: 1, charge: 13.5, shots: 1, damage: 0, ticks: 1, pierce: true,
    blurb: 'Bursts inside and lets out 1 tick.',
  },
  mire_belch: {
    name: 'Mire Belch', pulse: 2, charge: 16.5, shots: 2, damage: 1, rot: 0.85,
    blurb: '2 shots, 1 damage each. Nearly always starts rot.',
  },
  spore_glob: {
    name: 'Spore Glob', pulse: 1, charge: 18, shots: 1, damage: 0, rot: 1, pierce: true,
    blurb: 'Slips past scab and always starts rot.',
  },
  needle_spray: {
    name: 'Needle Spray', pulse: 2, charge: 8.5, shots: 3, damage: 1, wound: 0.35,
    blurb: '3 fast shots, 1 damage each. Leaves wounds behind.',
  },
  tendon_snap: {
    name: 'Tendon Snap', pulse: 1, charge: 11, shots: 1, damage: 1, pierce: true, wound: 0.75,
    blurb: '1 fast shot through scab. Usually opens a wound.',
  },
  crown_volley: {
    name: 'Crown Volley', pulse: 2, charge: 13, shots: 3, damage: 1, wound: 0.35,
    blurb: '3 shots, 1 damage each. Tears scab and opens wounds.',
  },
  blight_lance: {
    name: 'Blight Lance', pulse: 2, charge: 18, shots: 2, damage: 1, pierce: true, rot: 0.6,
    blurb: '2 piercing shots, 1 damage each. Often starts rot.',
  },
};

export const ORGANS: Record<OrganId, { name: string; role: string; does: string }> = {
  heart: { name: 'Heart', role: 'Generates Power', does: `Generates ${PULSE_PER_HEART} pulse per intact bar. Crew here add +${HEART_CREW_PULSE} pulse.` },
  scab: { name: 'Scab', role: 'Grows Shield Armor', does: `Every ${PULSE_PER_SCAB} pulse grows 1 shield layer that blocks 1 shot. Crew speed regrowth.` },
  gut: { name: 'Gut', role: 'Pressurizes Weapons', does: 'Pressurizes your weapons so they charge and fire. Crew here speed up weapon charge.' },
  lungs: { name: 'Lungs', role: 'Supplies Breath', does: `Keeps breath up. Under ${BREATH_CHOKE}% crew choke; under ${BREATH_ROT_STARVES}% rot starves out.` },
  legs: { name: 'Legs', role: 'Evades Shots', does: `Each pulse adds ${Math.round(DODGE_PER_LEG * 100)}% dodge. Crew here add +${Math.round(DODGE_CREW * 100)}%.` },
  crop: { name: 'Crop', role: 'Heals Crew', does: 'When fed pulse, heals crew standing inside.' },
  eye: { name: 'Eye', role: 'Improves Aim & Intel', does: `Crew here add +${Math.round(AIM_CREW * 100)}% hit chance. Ruined eye hides enemy rooms and makes shots stray.` },
  maw: { name: 'Maw', role: 'Devours Crew', does: `Feed a crew member here for +${FEED_BLOOD} blood and a weapon frenzy.` },
  throat: { name: 'Throat', role: 'Passageway', does: 'Passageway connecting chambers.' },
};

/** Mode-aware organ explanation quoting active constants. */
export function getOrganDoes(id: OrganId, isRace = false): string {
  if (isRace && id === 'legs') {
    return `Holds stride (+${Math.round(DODGE_PER_LEG * 100)}% dodge/pulse, +${Math.round(DODGE_CREW * 100)}% crewed). Ruined legs drag toward the ash and slow weapon charge by ${Math.round((1 - RACE_RUINED_LEGS_CHARGE_MULT) * 100)}%.`;
  }
  return ORGANS[id].does;
}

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
  blood: 28,
  rooms: [
    { id: 'eye', x: 0, y: 0, w: 1, h: 1, hp: 2 },
    { id: 'maw', x: 0, y: 1, w: 1, h: 1, hp: 0 },
    { id: 'throat', x: 1, y: 1, w: 1, h: 1, hp: 0 },
    { id: 'lungs', x: 2, y: 0, w: 2, h: 1, hp: 2 },
    { id: 'heart', x: 2, y: 1, w: 2, h: 1, hp: 4 },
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
  want: { lungs: 1, scab: 4, legs: 1, crop: 0 },
  crewStart: ['gut', 'heart', 'legs'],
};

export const FOE_HARE: BeastDef = {
  name: 'The Hare',
  cols: 6,
  rows: 3,
  blood: 18,
  rooms: [
    { id: 'eye', x: 0, y: 0, w: 1, h: 1, hp: 2 },
    { id: 'maw', x: 0, y: 1, w: 1, h: 1, hp: 0 },
    { id: 'throat', x: 1, y: 1, w: 1, h: 1, hp: 0 },
    { id: 'lungs', x: 2, y: 0, w: 2, h: 1, hp: 2 },
    { id: 'heart', x: 2, y: 1, w: 2, h: 1, hp: 4 },
    { id: 'legs', x: 2, y: 2, w: 2, h: 1, hp: 4 },
    { id: 'scab', x: 4, y: 0, w: 2, h: 1, hp: 2 },
    { id: 'gut', x: 4, y: 1, w: 2, h: 1, hp: 3 },
  ],
  crew: [
    { name: 'a drover', trade: 'drover' },
    { name: 'a drover', trade: 'drover' },
    { name: 'a hand', trade: 'hand' },
  ],
  weapons: ['needle_spray', 'tendon_snap'],
  weaponsOn: [true, true],
  want: { lungs: 1, scab: 0, legs: 4, crop: 0 },
  crewStart: ['legs', 'gut', 'heart'],
};

export const FOE_CAULK: BeastDef = {
  name: 'The Caulk',
  cols: 6,
  rows: 3,
  blood: 40,
  rooms: [
    { id: 'eye', x: 0, y: 0, w: 1, h: 1, hp: 2 },
    { id: 'maw', x: 0, y: 1, w: 1, h: 1, hp: 0 },
    { id: 'throat', x: 1, y: 1, w: 1, h: 1, hp: 0 },
    { id: 'lungs', x: 2, y: 0, w: 2, h: 1, hp: 2 },
    { id: 'heart', x: 2, y: 1, w: 2, h: 1, hp: 6 },
    { id: 'gut', x: 2, y: 2, w: 2, h: 1, hp: 4 },
    { id: 'scab', x: 4, y: 0, w: 2, h: 1, hp: 6 },
    { id: 'legs', x: 4, y: 1, w: 2, h: 1, hp: 1 },
  ],
  crew: [
    { name: 'a suturer', trade: 'suturer' },
    { name: 'a hand', trade: 'hand' },
    { name: 'a hand', trade: 'hand' },
  ],
  weapons: ['marrow_lance', 'mortar_lump', 'rot_spit'],
  weaponsOn: [true, true, true],
  want: { lungs: 1, scab: 6, legs: 1, crop: 0 },
  crewStart: ['scab', 'heart', 'gut'],
};

export const FOE_HIVE_SOW: BeastDef = {
  name: 'The Hive-Sow',
  cols: 6,
  rows: 3,
  blood: 36,
  rooms: [
    { id: 'eye', x: 0, y: 0, w: 1, h: 1, hp: 2 },
    { id: 'maw', x: 0, y: 1, w: 1, h: 1, hp: 0 },
    { id: 'throat', x: 1, y: 1, w: 1, h: 1, hp: 0 },
    { id: 'crop', x: 0, y: 2, w: 2, h: 1, hp: 2 },
    { id: 'lungs', x: 2, y: 0, w: 2, h: 1, hp: 2 },
    { id: 'heart', x: 2, y: 1, w: 2, h: 1, hp: 4 },
    { id: 'gut', x: 2, y: 2, w: 2, h: 1, hp: 5 },
    { id: 'scab', x: 4, y: 0, w: 2, h: 1, hp: 4 },
    { id: 'legs', x: 4, y: 1, w: 2, h: 1, hp: 2 },
  ],
  crew: [
    { name: 'a drover', trade: 'drover' },
    { name: 'a hand', trade: 'hand' },
    { name: 'a hand', trade: 'hand' },
  ],
  weapons: ['tick_pod', 'brood_spit', 'quill_burst'],
  weaponsOn: [true, true, true],
  want: { lungs: 1, scab: 4, legs: 1, crop: 1 },
  crewStart: ['gut', 'heart', 'scab'],
};

export const FOE_SUMP: BeastDef = {
  name: 'The Sump',
  cols: 6,
  rows: 3,
  blood: 40,
  rooms: [
    { id: 'eye', x: 0, y: 0, w: 1, h: 1, hp: 2 },
    { id: 'maw', x: 0, y: 1, w: 1, h: 1, hp: 0 },
    { id: 'throat', x: 1, y: 1, w: 1, h: 1, hp: 0 },
    { id: 'lungs', x: 2, y: 0, w: 2, h: 1, hp: 3 },
    { id: 'gut', x: 2, y: 1, w: 2, h: 1, hp: 6 },
    { id: 'heart', x: 2, y: 2, w: 2, h: 1, hp: 6 },
    { id: 'scab', x: 4, y: 0, w: 2, h: 1, hp: 4 },
    { id: 'legs', x: 4, y: 1, w: 2, h: 1, hp: 2 },
  ],
  crew: [
    { name: 'a stoker', trade: 'stoker' },
    { name: 'a hand', trade: 'hand' },
    { name: 'a hand', trade: 'hand' },
  ],
  weapons: ['quill_burst', 'mire_belch', 'spore_glob'],
  weaponsOn: [true, true, true],
  want: { lungs: 1, scab: 4, legs: 2, crop: 0 },
  crewStart: ['gut', 'heart', 'legs'],
};

export const FOE_SOVEREIGN: BeastDef = {
  name: 'The Pale Sovereign',
  cols: 6,
  rows: 3,
  blood: 50,
  rooms: [
    { id: 'eye', x: 0, y: 0, w: 1, h: 1, hp: 3 },
    { id: 'maw', x: 0, y: 1, w: 1, h: 1, hp: 0 },
    { id: 'throat', x: 1, y: 1, w: 1, h: 1, hp: 0 },
    { id: 'crop', x: 0, y: 2, w: 2, h: 1, hp: 2 },
    { id: 'lungs', x: 2, y: 0, w: 2, h: 1, hp: 3 },
    { id: 'heart', x: 2, y: 1, w: 2, h: 1, hp: 6 },
    { id: 'gut', x: 2, y: 2, w: 2, h: 1, hp: 6 },
    { id: 'scab', x: 4, y: 0, w: 2, h: 1, hp: 6 },
    { id: 'legs', x: 4, y: 1, w: 2, h: 1, hp: 2 },
  ],
  crew: [
    { name: 'a butcher', trade: 'butcher' },
    { name: 'a suturer', trade: 'suturer' },
    { name: 'a stoker', trade: 'stoker' },
    { name: 'a drover', trade: 'drover' },
  ],
  weapons: ['crown_volley', 'blight_lance', 'tick_pod'],
  weaponsOn: [true, true, true],
  want: { lungs: 1, scab: 4, legs: 2, crop: 1 },
  crewStart: ['heart', 'scab', 'gut', 'legs'],
};

export const FOE_ROSTER: BeastDef[] = [
  FOE_BEAST,
  FOE_HARE,
  FOE_CAULK,
  FOE_HIVE_SOW,
  FOE_SUMP,
  FOE_SOVEREIGN,
];
