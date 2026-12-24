/**
 * Phase 13.1: Tob time, calendar & diurnal climate (pure).
 *
 * Time is derived from `state.turn` alone, so every save hydrates with a clock and no schema change.
 * 50 turns = 1 hour, 1,200 turns = 1 day, 30 days = 1 month, 12 months = 1 Tob year.
 * Turn 1 lands on Day 1 at 08:00 so a new pilgrim wakes into the Morning.
 */

export const TURNS_PER_HOUR = 50;
export const HOURS_PER_DAY = 24;
export const TURNS_PER_DAY = TURNS_PER_HOUR * HOURS_PER_DAY;
export const DAYS_PER_MONTH = 30;
export const MONTHS_PER_YEAR = 12;
export const DAYS_PER_YEAR = DAYS_PER_MONTH * MONTHS_PER_YEAR;
/** Hour-of-day that `turn === 1` falls on. */
export const CLOCK_START_HOUR = 8;
/** Reckoning year of the pilgrim's first morning. */
export const TOB_EPOCH_YEAR = 1009;
/** Days in one full lunar wheel of the pale moon. */
export const MOON_CYCLE_DAYS = 16;

export const TOB_MONTHS = [
  'Saltwane',
  'Kilnrise',
  'Brinemoot',
  'Thornmarch',
  'Glassfall',
  'Sultanhold',
  'Ashveil',
  'Cisternbloom',
  'Marrowtide',
  'Spindlewake',
  'Duneturn',
  'Lastwater',
] as const;

export const TOB_WEEKDAYS = ['Wellday', 'Saltday', 'Boneday', 'Kilnday', 'Glassday', 'Hushday'] as const;

export type ClockPhase = 'dawn' | 'morning' | 'high_sun' | 'dusk' | 'night' | 'midnight';

export const CLOCK_PHASE_ORDER: ClockPhase[] = ['midnight', 'dawn', 'morning', 'high_sun', 'dusk', 'night'];

/** First hour (inclusive) of each phase. Midnight wraps 00:00-04:59. */
export const CLOCK_PHASE_START_HOUR: Record<ClockPhase, number> = {
  midnight: 0,
  dawn: 5,
  morning: 8,
  high_sun: 12,
  dusk: 17,
  night: 20,
};

export const CLOCK_PHASE_META: Record<ClockPhase, { label: string; icon: string; color: string; dark: boolean }> = {
  dawn: { label: 'Dawn', icon: '◓', color: '#fda4af', dark: false },
  morning: { label: 'Morning', icon: '☼', color: '#fde68a', dark: false },
  high_sun: { label: 'High Sun', icon: '☀', color: '#fbbf24', dark: false },
  dusk: { label: 'Dusk', icon: '◒', color: '#fb923c', dark: false },
  night: { label: 'Night', icon: '☾', color: '#93c5fd', dark: true },
  midnight: { label: 'Midnight', icon: '☾', color: '#a5b4fc', dark: true },
};

export const MOON_PHASES = [
  { name: 'Hollow Moon', icon: '○' },
  { name: 'Waxing Sliver', icon: '◐' },
  { name: 'Full Pale Moon', icon: '●' },
  { name: 'Waning Sliver', icon: '◑' },
] as const;

export interface TobTime {
  /** Turns elapsed since the epoch (00:00 of Day 1). */
  absTurn: number;
  /** 1-based day count since the pilgrim's first morning. */
  day: number;
  year: number;
  /** 0-based month index into TOB_MONTHS. */
  monthIdx: number;
  monthName: string;
  /** 1-based day of the month. */
  dayOfMonth: number;
  weekday: string;
  hour: number;
  minute: number;
  /** Fractional hour (e.g. 13.5 = 13:30), for smooth climate curves. */
  hourFloat: number;
  phase: ClockPhase;
  phaseLabel: string;
  icon: string;
  color: string;
  isDark: boolean;
  moonName: string;
  moonIcon: string;
  /** "HH:MM" */
  hhmm: string;
}

const pad2 = (n: number): string => (n < 10 ? `0${n}` : `${n}`);

export function getAbsoluteClockTurn(turn: number): number {
  const safe = Number.isFinite(turn) ? Math.floor(turn) : 1;
  return Math.max(0, safe - 1) + CLOCK_START_HOUR * TURNS_PER_HOUR;
}

export function getClockPhaseForHour(hour: number): ClockPhase {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  if (h < CLOCK_PHASE_START_HOUR.dawn) return 'midnight';
  if (h < CLOCK_PHASE_START_HOUR.morning) return 'dawn';
  if (h < CLOCK_PHASE_START_HOUR.high_sun) return 'morning';
  if (h < CLOCK_PHASE_START_HOUR.dusk) return 'high_sun';
  if (h < CLOCK_PHASE_START_HOUR.night) return 'dusk';
  return 'night';
}

export function getTobTime(turn: number): TobTime {
  const absTurn = getAbsoluteClockTurn(turn);
  const dayIdx = Math.floor(absTurn / TURNS_PER_DAY);
  const turnOfDay = absTurn - dayIdx * TURNS_PER_DAY;
  const hour = Math.floor(turnOfDay / TURNS_PER_HOUR);
  const minute = Math.floor(((turnOfDay % TURNS_PER_HOUR) * 60) / TURNS_PER_HOUR);
  const yearIdx = Math.floor(dayIdx / DAYS_PER_YEAR);
  const dayOfYear = dayIdx - yearIdx * DAYS_PER_YEAR;
  const monthIdx = Math.floor(dayOfYear / DAYS_PER_MONTH);
  const phase = getClockPhaseForHour(hour);
  const meta = CLOCK_PHASE_META[phase];
  const moon = MOON_PHASES[Math.floor(((dayIdx % MOON_CYCLE_DAYS) / MOON_CYCLE_DAYS) * MOON_PHASES.length)];
  return {
    absTurn,
    day: dayIdx + 1,
    year: TOB_EPOCH_YEAR + yearIdx,
    monthIdx,
    monthName: TOB_MONTHS[monthIdx],
    dayOfMonth: dayOfYear - monthIdx * DAYS_PER_MONTH + 1,
    weekday: TOB_WEEKDAYS[dayIdx % TOB_WEEKDAYS.length],
    hour,
    minute,
    hourFloat: turnOfDay / TURNS_PER_HOUR,
    phase,
    phaseLabel: meta.label,
    icon: meta.dark ? moon.icon : meta.icon,
    color: meta.color,
    isDark: meta.dark,
    moonName: moon.name,
    moonIcon: moon.icon,
    hhmm: `${pad2(hour)}:${pad2(minute)}`,
  };
}

export function getClockPhase(turn: number): ClockPhase {
  return getTobTime(turn).phase;
}

/** Compact HUD readout: "Day 3 · High Sun (13:24)". */
export function formatClockReadout(t: TobTime): string {
  return `Day ${t.day} · ${t.phaseLabel} (${t.hhmm})`;
}

const ordinal = (n: number): string => {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  const mod10 = n % 10;
  return `${n}${mod10 === 1 ? 'st' : mod10 === 2 ? 'nd' : mod10 === 3 ? 'rd' : 'th'}`;
};

/** Long-form calendar line: "Boneday, 3rd of Saltwane, 1009 S.R." */
export function formatTobDate(t: TobTime): string {
  return `${t.weekday}, ${ordinal(t.dayOfMonth)} of ${t.monthName}, ${t.year} S.R.`;
}

/** Turns from `turn` until the clock next reads `hour:00` (always > 0; a full day if already there). */
export function turnsUntilHour(turn: number, hour: number): number {
  const absTurn = getAbsoluteClockTurn(turn);
  const target = ((((Math.floor(hour) % 24) + 24) % 24) * TURNS_PER_HOUR) % TURNS_PER_DAY;
  const turnOfDay = absTurn % TURNS_PER_DAY;
  const delta = (target - turnOfDay + TURNS_PER_DAY) % TURNS_PER_DAY;
  return delta === 0 ? TURNS_PER_DAY : delta;
}

/** Turns until the start of the next `phase` (e.g. 'dawn' for Rest-Until-Dawn). */
export function turnsUntilPhase(turn: number, phase: ClockPhase): number {
  return turnsUntilHour(turn, CLOCK_PHASE_START_HOUR[phase]);
}

/** True when the clock phase differs between two turns (used for once-per-phase log lines). */
export function didClockPhaseChange(prevTurn: number, nextTurn: number): boolean {
  return getClockPhase(prevTurn) !== getClockPhase(nextTurn);
}

// ============================================================================
// Overworld travel time
// ============================================================================

/** Turns consumed by one parasang step, by terrain: 60 = 1h12m on open ground, 100 = 2h on steep ground. */
export const OVERWORLD_STEP_TURNS: Record<string, number> = {
  settlement: 60,
  river: 60,
  salt_dunes: 70,
  glass_steppe: 60,
  brine_reef: 70,
  banana_grove: 75,
  bone_jungle: 85,
  kiln_ruins: 80,
  fungal_marshes: 90,
  salt_canyons: 95,
  mountains: 100,
};

export function getOverworldStepTurns(biome: string): number {
  return OVERWORLD_STEP_TURNS[biome] ?? 75;
}

/** The part of an overworld step that walking off a map's edge always costs: the ground between two maps. */
export const EDGE_CROSSING_FLOOR = 0.25;

/**
 * Turns charged for walking off a local map's edge. The turns already walked since the last crossing count
 * toward the overworld step, so hiking map by map costs about what the same step costs on the world map
 * (it used to cost both). Pure.
 */
export function getEdgeCrossingTurns(stepTurns: number, walkedTurns: number): number {
  const floor = Math.ceil(stepTurns * EDGE_CROSSING_FLOOR);
  return Math.max(floor, stepTurns - Math.max(0, walkedTurns));
}

// ============================================================================
// Diurnal climate
// ============================================================================

/** Arid surface biomes with a brutal High Sun and cold desert nights. */
export const ARID_BIOMES: ReadonlySet<string> = new Set(['salt_dunes', 'glass_steppe', 'salt_canyons']);

export function isAridBiome(biome: string | undefined): boolean {
  return Boolean(biome && ARID_BIOMES.has(biome));
}

/** Daily mean and half-swing (°) per surface biome. ambient = mean + swing * diurnalFactor. */
export const BIOME_CLIMATE: Record<string, { mean: number; swing: number }> = {
  salt_dunes: { mean: 30, swing: 23 },
  salt_canyons: { mean: 31, swing: 22 },
  glass_steppe: { mean: 30, swing: 21 },
  kiln_ruins: { mean: 28, swing: 11 },
  mountains: { mean: 9, swing: 15 },
  brine_reef: { mean: 24, swing: 9 },
  river: { mean: 21, swing: 8 },
  bone_jungle: { mean: 27, swing: 6 },
  banana_grove: { mean: 26, swing: 6 },
  fungal_marshes: { mean: 22, swing: 5 },
  settlement: { mean: 25, swing: 5 },
};

/** Neutral body temperature every actor drifts toward underground. */
export const NEUTRAL_TEMP = 25;
/** Ambient at/above which unprotected pilgrims suffer heat stress (thirst). */
export const HEAT_STRESS_AMBIENT = 38;
/** Ambient at/below which unprotected pilgrims are chilled (no passive regen). */
export const CHILL_AMBIENT = 8;

/** Smooth -1..1 day curve: peaks at 14:30, bottoms out at 02:30. */
export function getDiurnalFactor(hourFloat: number): number {
  return Math.cos((2 * Math.PI * (hourFloat - 14.5)) / 24);
}

/** Surface ambient temperature (°) for a biome at a turn. */
export function getSurfaceAmbientTemp(biome: string | undefined, turn: number): number {
  const climate = (biome && BIOME_CLIMATE[biome]) || { mean: NEUTRAL_TEMP, swing: 6 };
  return Math.round(climate.mean + climate.swing * getDiurnalFactor(getTobTime(turn).hourFloat));
}

export type ThermalProtection = 'none' | 'gear' | 'insulated';

/** Body temperature an exposed actor drifts toward; thermal gear shaves 60% off the deviation. */
export function getExposedBodyTarget(ambient: number, protection: ThermalProtection): number {
  if (protection === 'insulated') return NEUTRAL_TEMP;
  if (protection === 'gear') return Math.round(NEUTRAL_TEMP + (ambient - NEUTRAL_TEMP) * 0.4);
  return ambient;
}

/** Thirst-drain multiplier from heat: ~1.45x at a 52° High Sun bare-headed, ~1.2x with thermal gear. */
export function getHeatThirstMultiplier(ambient: number, protection: ThermalProtection): number {
  if (protection === 'insulated') return 1;
  const excess = Math.max(0, ambient - (HEAT_STRESS_AMBIENT - 2));
  return 1 + excess * (protection === 'gear' ? 0.012 : 0.03);
}

export function isChilledAmbient(ambient: number, protection: ThermalProtection): boolean {
  return protection === 'none' && ambient <= CHILL_AMBIENT;
}

// ============================================================================
// Surface vision
// ============================================================================

export interface SurfaceVisionInput {
  phase: ClockPhase;
  depth: number;
  biome?: string;
  hasNightVision: boolean;
  /** Bioluminescent / light-emitting mutation (e.g. Lantern Eyes). */
  hasLightMutation: boolean;
  /** Equipped fovBonus total: offsets the dark penalty point for point. */
  fovBonus: number;
  /** Standing near a torch/hearth, or carrying a burning flare. */
  lit: boolean;
}

/** Raw darkness penalty by phase (before mitigation). */
export const NIGHT_FOV_PENALTY: Record<ClockPhase, number> = {
  dawn: 0,
  morning: 0,
  high_sun: 0,
  dusk: 1,
  night: 3,
  midnight: 4,
};

/**
 * Radius modifier (<= 0) for open-sky vision. Subterranean strata keep their normal radius.
 * Darkness: Dusk -1, Night -3, Midnight -4; erased by night vision, light mutations or a light source,
 * otherwise reduced by fovBonus gear. High Sun heat-shimmer costs 1 tile in arid biomes.
 */
export function getSurfaceVisionModifier(v: SurfaceVisionInput): number {
  if (v.depth !== 0) return 0;
  let mod = 0;
  const dark = NIGHT_FOV_PENALTY[v.phase];
  if (dark > 0 && !v.hasNightVision && !v.hasLightMutation && !v.lit) {
    mod -= Math.max(0, dark - Math.max(0, v.fovBonus));
  }
  if (v.phase === 'high_sun' && isAridBiome(v.biome)) mod -= 1;
  return mod;
}

/** Night travel: unlit, eyes-only pilgrims stray off the trail more often. */
export function getNightTravelLostMultiplier(phase: ClockPhase, hasNightVision: boolean): number {
  if (hasNightVision) return 1;
  if (phase === 'midnight') return 1.6;
  if (phase === 'night') return 1.4;
  return 1;
}

/** One-line flavor for a surface phase change; heat-shimmer and frost lines for arid/exposed biomes. */
export function describePhaseArrival(phase: ClockPhase, biome: string | undefined, zoneName: string): string {
  const arid = isAridBiome(biome);
  switch (phase) {
    case 'dawn':
      return arid
        ? `Dawn bleeds pink over ${zoneName}. The night frost on the salt hisses into vapor.`
        : `Dawn greys the sky over ${zoneName}.`;
    case 'morning':
      return `Morning light fills ${zoneName}.`;
    case 'high_sun':
      return arid
        ? `The High Sun hammers ${zoneName}. Heat-shimmer swallows the far ground and your waterskin feels lighter.`
        : `The sun stands at its height over ${zoneName}.`;
    case 'dusk':
      return `Dusk stretches the shadows across ${zoneName}.`;
    case 'night':
      return arid || biome === 'mountains'
        ? `Night falls on ${zoneName}. The heat leaves the ground all at once; your sight narrows to the starlight.`
        : `Night falls on ${zoneName}. Your sight narrows to what the stars allow.`;
    case 'midnight':
      return `The salt-wind drops to nothing over ${zoneName}; only the stars keep watch.`;
    default:
      return '';
  }
}
