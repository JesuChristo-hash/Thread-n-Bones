/**
 * Howdah: serializable run controller, Marrow economy, Upgrade Bay,
 * connected 6-column ash-road sector graph, camp/shrine resolvers,
 * tincture satchel, and localStorage persistence.
 */
import {
  CREW_HP, DODGE_PER_LEG, FOE_ROSTER, ORGANS, PULSE_PER_HEART, PULSE_PER_SCAB, RACE_ASH_KILL_MARROW, YOUR_BEAST,
} from './howdahDefs';
import type { BeastDef, OrganId } from './howdahDefs';
import type { Beast, Fight } from './howdahEngine';
import { GRAFTS, applyGraft, cloneBeastDef, pickGraftOffers } from './howdahGrafts';
import type { GraftDef, GraftId } from './howdahGrafts';
import { ROAD_EVENTS, pickRoadEvent } from './howdahEvents';
import type { RoadEvent } from './howdahEvents';

export const HOWDAH_SAVE_KEY = 'howdah_run_v1';
export const HOWDAH_RACE_SAVE_KEY = 'howdah_run_race_v1';
export const STARTING_MARROW = 15;
export const GRAFT_BUTCHER_MARROW = 22;

export type AshWeather = 'ash_clear' | 'cinder_squall' | 'spore_drift' | 'blood_eclipse';
export type RunNodeKind = 'hunt' | 'hazard' | 'event' | 'surgeon' | 'shrine' | 'boss';
export type SavedPhase = 'fight' | 'graft' | 'event' | 'event_result' | 'route' | 'camp';
export type TinctureId = 'salve' | 'bellows_oil' | 'ash_bile';
export type UpgradeOrgan = 'heart' | 'scab' | 'gut' | 'legs' | 'lungs' | 'crop' | 'eye';
export type ServiceId = 'patch_hull' | 'tend_crew' | 'buy_salve' | 'buy_bellows' | 'buy_ash_bile';

export interface RouteNode {
  id: string;
  col: number;
  kind: RunNodeKind;
  label: string;
  sub: string;
  foeIndex: number;
  weather: AshWeather;
  rewardTincture?: TinctureId;
  marrowBonus?: number;
  next?: string[];
  cleared: boolean;
}

export interface AuxSlot {
  id: TinctureId;
  name: string;
  charges: number;
  maxCharges: number;
  hint: string;
}

export interface RunStats {
  time: number;
  loosed: number;
  landed: number;
  taken: number;
  crewLost: number;
}

export interface RunState {
  version: 1;
  seed: number;
  stage: number;
  phase: SavedPhase;
  beast: BeastDef;
  stats: RunStats;
  marrow: number;
  lastMarrowGain: number;
  route: RouteNode[][];
  activeNodeId: string;
  visitedNodeIds: string[];
  graftOfferIds: GraftId[];
  seenEvents: string[];
  activeEventId?: string;
  lastFoeName: string;
  roadTitle: string;
  eventOutcome: string;
  tinctures: AuxSlot[];
}

export const EMPTY_STATS: RunStats = { time: 0, loosed: 0, landed: 0, taken: 0, crewLost: 0 };

export const WEATHER_PROFILES: Record<AshWeather, { label: string; intensity: number; windX: number }> = {
  ash_clear:     { label: 'Ash Drift',      intensity: 0.32, windX: 1.0 },
  cinder_squall: { label: 'Cinder Squall',  intensity: 0.72, windX: 1.85 },
  spore_drift:   { label: 'Spore Mire',     intensity: 0.65, windX: 0.75 },
  blood_eclipse: { label: 'Blood Eclipse',  intensity: 0.85, windX: 1.35 },
};

export const TINCTURE_DEFS: Record<TinctureId, Omit<AuxSlot, 'charges'>> = {
  salve:       { id: 'salve',       name: 'Tallow Salve',   maxCharges: 1, hint: '+6 blood, +25 crew HP, staunch all wounds.' },
  bellows_oil: { id: 'bellows_oil', name: 'Bellows Oil',    maxCharges: 1, hint: '100% breath, 5s frenzy, +1 scab layer.' },
  ash_bile:    { id: 'ash_bile',    name: 'Ash-Bile Flask', maxCharges: 1, hint: '-2 foe blood, -1 foe scab, rot foe gut.' },
};

export const UPGRADE_ORGANS: readonly UpgradeOrgan[] = ['heart', 'scab', 'gut', 'legs', 'lungs', 'crop', 'eye'];

export interface UpgradeSpec {
  id: UpgradeOrgan;
  name: string;
  maxHp: number;
  baseCost: number;
  stepCost: number;
  effect: string;
}

export const UPGRADE_SPECS: Record<UpgradeOrgan, UpgradeSpec> = {
  heart: {
    id: 'heart', name: ORGANS.heart.name, maxHp: 6, baseCost: 28, stepCost: 18,
    effect: `+${PULSE_PER_HEART} max pulse & +1 Heart HP (generates power).`,
  },
  scab: {
    id: 'scab', name: ORGANS.scab.name, maxHp: 6, baseCost: 22, stepCost: 14,
    effect: `+1 Scab cap (every ${PULSE_PER_SCAB} pulse = +1 shield layer).`,
  },
  gut: {
    id: 'gut', name: ORGANS.gut.name, maxHp: 8, baseCost: 20, stepCost: 12,
    effect: '+1 Gut pulse cap & durability (pressurizes weapons).',
  },
  legs: {
    id: 'legs', name: ORGANS.legs.name, maxHp: 5, baseCost: 20, stepCost: 12,
    effect: `+${Math.round(DODGE_PER_LEG * 100)}% max dodge cap & +1 Legs HP (evades shots).`,
  },
  lungs: {
    id: 'lungs', name: ORGANS.lungs.name, maxHp: 4, baseCost: 16, stepCost: 10,
    effect: '+1 Lungs durability & stronger breath buffer.',
  },
  crop: {
    id: 'crop', name: ORGANS.crop.name, maxHp: 4, baseCost: 16, stepCost: 10,
    effect: '+1 Crop durability & higher healing pulse cap (heals crew).',
  },
  eye: {
    id: 'eye', name: ORGANS.eye.name, maxHp: 4, baseCost: 16, stepCost: 10,
    effect: '+1 Eye durability against blinding hits (aim & intel).',
  },
};

export interface ServiceSpec {
  id: ServiceId;
  label: string;
  cost: number;
  effect: string;
}

export const SERVICE_SPECS: readonly ServiceSpec[] = [
  { id: 'patch_hull',   label: 'Patch Hull',     cost: 12, effect: '+4 Blood (up to max).' },
  { id: 'tend_crew',    label: 'Tend Crew',      cost: 14, effect: '+30 HP to every living crew member.' },
  { id: 'buy_salve',    label: 'Tallow Salve',   cost: 22, effect: 'Add 1 Tallow Salve to satchel.' },
  { id: 'buy_bellows',  label: 'Bellows Oil',    cost: 24, effect: 'Add 1 Bellows Oil to satchel.' },
  { id: 'buy_ash_bile', label: 'Ash-Bile Flask', cost: 26, effect: 'Add 1 Ash-Bile Flask to satchel.' },
];

const weatherForFoe = (name: string, idx: number, total: number): AshWeather => {
  if (idx >= total - 1 || name === 'The Pale Sovereign') return 'blood_eclipse';
  if (name === 'The Sump' || name === 'The Hive-Sow') return 'spore_drift';
  if (name === 'The Hare' || name === 'The Caulk') return 'cinder_squall';
  return 'ash_clear';
};

/** Builds the connected 6-column sector graph (Hunts, Hazards, Ash Events, Surgeon, Shrine -> Boss). */
export function buildCrossingRoute(): RouteNode[][] {
  const total = FOE_ROSTER.length;
  const f = (idx: number) => FOE_ROSTER[Math.min(total - 1, idx)];
  return [
    [
      {
        id: 'c0_0', col: 0, kind: 'hunt', label: f(0).name, sub: 'First crossing · ~28 Marrow',
        foeIndex: 0, weather: 'ash_clear', next: ['c1_0', 'c1_1'], cleared: false,
      },
    ],
    [
      {
        id: 'c1_0', col: 1, kind: 'hunt', label: f(1).name, sub: 'Standard hunt · ~40 Marrow',
        foeIndex: 1, weather: weatherForFoe(f(1).name, 1, total), next: ['c2_0', 'c2_1'], cleared: false,
      },
      {
        id: 'c1_1', col: 1, kind: 'hazard', label: f(1).name, sub: 'Cinder squall · +18 Marrow & Bellows Oil',
        foeIndex: 1, weather: 'cinder_squall', rewardTincture: 'bellows_oil', marrowBonus: 18,
        next: ['c2_1', 'c2_2'], cleared: false,
      },
    ],
    [
      {
        id: 'c2_0', col: 2, kind: 'event', label: 'Ash Encounter', sub: `Strange road omen · +16 Marrow · Then ${f(2).name}`,
        foeIndex: 2, weather: 'ash_clear', marrowBonus: 16, next: ['c3_0', 'c3_1'], cleared: false,
      },
      {
        id: 'c2_1', col: 2, kind: 'hunt', label: f(2).name, sub: 'Standard hunt · ~52 Marrow',
        foeIndex: 2, weather: weatherForFoe(f(2).name, 2, total), next: ['c3_0', 'c3_1', 'c3_2'], cleared: false,
      },
      {
        id: 'c2_2', col: 2, kind: 'surgeon', label: 'Bone Surgeon', sub: `Mend hull (+10) or decant Salve · Then ${f(2).name}`,
        foeIndex: 2, weather: 'ash_clear', next: ['c3_1', 'c3_2'], cleared: false,
      },
    ],
    [
      {
        id: 'c3_0', col: 3, kind: 'hazard', label: f(3).name, sub: 'Spore mire · +20 Marrow & Ash-Bile',
        foeIndex: 3, weather: 'spore_drift', rewardTincture: 'ash_bile', marrowBonus: 20,
        next: ['c4_0', 'c4_1'], cleared: false,
      },
      {
        id: 'c3_1', col: 3, kind: 'hunt', label: f(3).name, sub: 'Standard hunt · ~64 Marrow',
        foeIndex: 3, weather: weatherForFoe(f(3).name, 3, total), next: ['c4_0', 'c4_1', 'c4_2'], cleared: false,
      },
      {
        id: 'c3_2', col: 3, kind: 'event', label: 'Ash Encounter', sub: `Derelict wreck · +18 Marrow · Then ${f(3).name}`,
        foeIndex: 3, weather: 'ash_clear', marrowBonus: 18, next: ['c4_1', 'c4_2'], cleared: false,
      },
    ],
    [
      {
        id: 'c4_0', col: 4, kind: 'hunt', label: f(4).name, sub: 'Standard hunt · ~76 Marrow',
        foeIndex: 4, weather: weatherForFoe(f(4).name, 4, total), next: ['c5_0'], cleared: false,
      },
      {
        id: 'c4_1', col: 4, kind: 'shrine', label: 'Ash Shrine', sub: `Anoint hull, recruit hand, or draw oil · Then ${f(4).name}`,
        foeIndex: 4, weather: 'ash_clear', next: ['c5_0'], cleared: false,
      },
      {
        id: 'c4_2', col: 4, kind: 'hazard', label: f(4).name, sub: 'Cinder squall · +24 Marrow & Salve',
        foeIndex: 4, weather: 'cinder_squall', rewardTincture: 'salve', marrowBonus: 24,
        next: ['c5_0'], cleared: false,
      },
    ],
    [
      {
        id: 'c5_0', col: 5, kind: 'boss', label: f(total - 1).name, sub: 'The far rim · Sovereign showdown',
        foeIndex: total - 1, weather: 'blood_eclipse', next: [], cleared: false,
      },
    ],
  ];
}

export function getActiveNode(run: RunState): RouteNode | undefined {
  for (const col of run.route) {
    const hit = col.find((n) => n.id === run.activeNodeId);
    if (hit) return hit;
  }
  return run.route[run.stage]?.[0];
}

function hashEventRoll(seed: number, key: string): number {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** True after an event or camp in the current leg has finished and only this leg's beast remains. */
export function isAwaitingLegFight(run: RunState): boolean {
  if (run.phase !== 'route') return false;
  const active = getActiveNode(run);
  return Boolean(active && active.col === run.stage);
}

export function getReachableNodeIds(run: RunState): Set<string> {
  if (isAwaitingLegFight(run)) return new Set<string>();
  const col = run.route[run.stage] ?? [];
  const colIds = new Set(col.map((n) => n.id));
  const active = getActiveNode(run);
  if (active && Array.isArray(active.next) && active.next.length > 0) {
    const linked = active.next.filter((id) => colIds.has(id));
    if (linked.length > 0) return new Set(linked);
  }
  return colIds;
}

export function getStageWeather(run: RunState): AshWeather {
  const active = getActiveNode(run);
  if (active && active.col === run.stage) return active.weather;
  const col = run.route[run.stage] ?? [];
  const reachable = getReachableNodeIds(run);
  const firstReachable = col.find((n) => reachable.has(n.id));
  return firstReachable?.weather ?? col[0]?.weather ?? 'ash_clear';
}

export function getActiveRoadEvent(run: RunState): RoadEvent {
  if (run.activeEventId) {
    const hit = ROAD_EVENTS.find((e) => e.id === run.activeEventId);
    if (hit) return hit;
  }
  return pickRoadEvent(run.seenEvents, () => hashEventRoll(run.seed, `${run.stage}:${run.activeNodeId}`));
}

export function getLegFightSpec(run: RunState): { foe: BeastDef; weather: AshWeather; stage: number } {
  const active = getActiveNode(run);
  const weather = active && active.col === run.stage ? active.weather : getStageWeather(run);
  return { foe: FOE_ROSTER[run.stage], weather, stage: run.stage };
}

export function calcVictoryMarrow(run: RunState, fight: Fight): number {
  const active = getActiveNode(run);
  const base = 28 + run.stage * 12;
  const hazard = active?.marrowBonus ?? (active?.kind === 'hazard' ? 18 : 0);
  const cleanCrew = fight.stats.crewLost === 0 ? 10 : 0;
  return base + hazard + cleanCrew;
}

export function grantTincture(tinctures: readonly AuxSlot[], id: TinctureId): AuxSlot[] {
  const existing = tinctures.find((t) => t.id === id);
  if (existing) {
    return tinctures.map((t) => (t.id === id ? { ...t, charges: t.charges + 1 } : t));
  }
  return [...tinctures, { ...TINCTURE_DEFS[id], charges: 1 }];
}

export function consumeTincture(tinctures: readonly AuxSlot[], id: TinctureId): AuxSlot[] {
  const out: AuxSlot[] = [];
  for (const t of tinctures) {
    if (t.id !== id) { out.push(t); continue; }
    if (t.charges > 1) out.push({ ...t, charges: t.charges - 1 });
  }
  return out;
}

export function createFreshRun(seed = Math.floor(Math.random() * 0xffffffff)): RunState {
  const route = buildCrossingRoute();
  const startId = route[0]?.[0]?.id ?? 'c0_0';
  return {
    version: 1,
    seed,
    stage: 0,
    phase: 'fight',
    beast: cloneBeastDef(YOUR_BEAST),
    stats: { ...EMPTY_STATS },
    marrow: STARTING_MARROW,
    lastMarrowGain: 0,
    route,
    activeNodeId: startId,
    visitedNodeIds: [startId],
    graftOfferIds: [],
    seenEvents: [],
    activeEventId: '',
    lastFoeName: FOE_ROSTER[0].name,
    roadTitle: '',
    eventOutcome: '',
    tinctures: [],
  };
}

export function carryBeastFromFight(b: Beast): BeastDef {
  const next = cloneBeastDef(b.def);
  next.startBlood = Math.max(1, Math.min(b.maxBlood, Math.ceil(b.blood)));
  next.crew = b.crew.map((c) => ({
    name: c.name,
    trade: c.trade,
    hp: Math.max(1, Math.min(CREW_HP, Math.ceil(c.hp))),
    mastery: { ...c.mastery },
    station: c.station,
  }));
  next.crewStart = b.crew.map((c) => c.room);
  next.weaponsOn = b.weapons.map((w) => w.on);
  next.want = { ...b.want };
  return next;
}

export function recordFightVictory(run: RunState, fight: Fight, rng: () => number = Math.random): RunState {
  const carried = carryBeastFromFight(fight.you);
  const offers = pickGraftOffers(fight.foe.name, carried.grafts ?? [], rng, 3);
  const active = getActiveNode(run);
  const gainedMarrow = calcVictoryMarrow(run, fight);
  const nextTinctures = active?.rewardTincture ? grantTincture(run.tinctures, active.rewardTincture) : run.tinctures;
  const route = run.route.map((col) =>
    col.map((node) => (node.id === run.activeNodeId ? { ...node, cleared: true } : node)),
  );
  return {
    ...run,
    phase: 'graft',
    beast: carried,
    marrow: run.marrow + gainedMarrow,
    lastMarrowGain: gainedMarrow,
    route,
    tinctures: nextTinctures,
    lastFoeName: fight.foe.name,
    graftOfferIds: offers.map((g) => g.id),
    stats: {
      time: run.stats.time + fight.time,
      loosed: run.stats.loosed + fight.stats.loosed,
      landed: run.stats.landed + fight.stats.landed,
      taken: run.stats.taken + fight.stats.taken,
      crewLost: run.stats.crewLost + fight.stats.crewLost,
    },
  };
}

export function applyRunGraft(run: RunState, id: GraftId): RunState {
  const nextStage = Math.min(FOE_ROSTER.length - 1, run.stage + 1);
  return {
    ...run,
    stage: nextStage,
    phase: 'route',
    beast: applyGraft(run.beast, id),
    graftOfferIds: [],
    roadTitle: '',
    eventOutcome: '',
  };
}

export function skipRunGraft(run: RunState): RunState {
  const nextStage = Math.min(FOE_ROSTER.length - 1, run.stage + 1);
  return {
    ...run,
    stage: nextStage,
    phase: 'route',
    marrow: run.marrow + GRAFT_BUTCHER_MARROW,
    graftOfferIds: [],
    roadTitle: '',
    eventOutcome: '',
  };
}

/** Victory when the ash swallows the foe: advances stage with small salvage marrow and NO graft. */
export function recordAshVictory(run: RunState, fight: Fight): RunState {
  const carried = carryBeastFromFight(fight.you);
  const nextStage = Math.min(FOE_ROSTER.length - 1, run.stage + 1);
  const route = run.route.map((col) =>
    col.map((node) => (node.id === run.activeNodeId ? { ...node, cleared: true } : node)),
  );
  return {
    ...run,
    stage: nextStage,
    phase: 'route',
    beast: carried,
    marrow: run.marrow + RACE_ASH_KILL_MARROW,
    lastMarrowGain: RACE_ASH_KILL_MARROW,
    route,
    graftOfferIds: [],
    lastFoeName: fight.foe.name,
    roadTitle: '',
    eventOutcome: '',
    stats: {
      time: run.stats.time + fight.time,
      loosed: run.stats.loosed + fight.stats.loosed,
      landed: run.stats.landed + fight.stats.landed,
      taken: run.stats.taken + fight.stats.taken,
      crewLost: run.stats.crewLost + fight.stats.crewLost,
    },
  };
}

export function recordEventChoice(
  run: RunState,
  eventId: string,
  roadTitle: string,
  nextBeast: BeastDef,
  outcome: string,
): RunState {
  if (run.phase !== 'event') return run;
  const active = getActiveNode(run);
  const bonus = active?.marrowBonus ?? 14;
  return {
    ...run,
    phase: 'event_result',
    beast: nextBeast,
    marrow: run.marrow + bonus,
    lastMarrowGain: bonus,
    activeEventId: '',
    roadTitle,
    eventOutcome: `${outcome} (+${bonus} Marrow salvaged)`,
    seenEvents: run.seenEvents.includes(eventId) ? run.seenEvents : [...run.seenEvents, eventId],
  };
}

/** Closes an event/camp outcome into the hub without advancing stage, leaving this leg's beast waiting. */
export function openRouteMap(run: RunState): RunState {
  if (run.phase !== 'event_result') return run;
  return {
    ...run,
    phase: 'route',
    graftOfferIds: [],
    roadTitle: '',
    eventOutcome: '',
    activeEventId: '',
  };
}

/** Shared transition into the current leg's fight (used by both HowdahScreen and check-howdah bots). */
export function enterLegFight(run: RunState): RunState {
  const cur = run.phase === 'event_result' ? openRouteMap(run) : run;
  if (cur.phase !== 'fight' && !(cur.phase === 'route' && isAwaitingLegFight(cur))) {
    throw new Error(`Cannot enter leg ${cur.stage + 1} fight from phase "${cur.phase}" without resolving a node in column ${cur.stage}`);
  }
  return {
    ...cur,
    phase: 'fight',
    activeEventId: '',
  };
}

export function selectRouteNode(run: RunState, nodeId: string): RunState {
  if (run.phase !== 'route' || isAwaitingLegFight(run)) return run;
  const col = run.route[run.stage] ?? [];
  const reachable = getReachableNodeIds(run);
  const chosen = col.find((n) => n.id === nodeId && reachable.has(n.id))
    ?? col.find((n) => reachable.has(n.id))
    ?? col[0];
  if (!chosen) return { ...run, phase: 'fight' };
  const nextPhase: SavedPhase = chosen.kind === 'surgeon' || chosen.kind === 'shrine'
    ? 'camp'
    : chosen.kind === 'event'
      ? 'event'
      : 'fight';
  const visitedNodeIds = run.visitedNodeIds.includes(chosen.id)
    ? run.visitedNodeIds
    : [...run.visitedNodeIds, chosen.id];
  const activeEventId = nextPhase === 'event'
    ? pickRoadEvent(run.seenEvents, () => hashEventRoll(run.seed, `${run.stage}:${chosen.id}`)).id
    : '';
  return {
    ...run,
    activeNodeId: chosen.id,
    visitedNodeIds,
    activeEventId,
    phase: nextPhase,
  };
}

export function getOrganUpgradeCost(beast: BeastDef, organ: UpgradeOrgan): number | null {
  const spec = UPGRADE_SPECS[organ];
  const room = beast.rooms.find((r) => r.id === organ);
  if (!room || room.hp >= spec.maxHp) return null;
  const baseHp = YOUR_BEAST.rooms.find((r) => r.id === organ)?.hp ?? room.hp;
  const steps = Math.max(0, room.hp - baseHp);
  return spec.baseCost + steps * spec.stepCost;
}

export function upgradeRunOrgan(run: RunState, organ: UpgradeOrgan): RunState {
  const cost = getOrganUpgradeCost(run.beast, organ);
  if (cost === null || run.marrow < cost) return run;
  const nextBeast = cloneBeastDef(run.beast);
  const room = nextBeast.rooms.find((r) => r.id === organ);
  if (!room) return run;
  room.hp += 1;
  return {
    ...run,
    marrow: run.marrow - cost,
    beast: nextBeast,
  };
}

export function getServiceDisabledReason(run: RunState, id: ServiceId): string {
  const spec = SERVICE_SPECS.find((s) => s.id === id);
  if (!spec) return 'Unavailable';
  if (run.marrow < spec.cost) return `Need ${spec.cost} Marrow`;
  const curBlood = run.beast.startBlood ?? run.beast.blood;
  if (id === 'patch_hull' && curBlood >= run.beast.blood) return 'Hull already full';
  if (id === 'tend_crew' && run.beast.crew.every((c) => (c.hp ?? CREW_HP) >= CREW_HP)) return 'Crew already healthy';
  return '';
}

export function buyRunService(run: RunState, id: ServiceId): RunState {
  if (getServiceDisabledReason(run, id)) return run;
  const spec = SERVICE_SPECS.find((s) => s.id === id)!;
  const nextBeast = cloneBeastDef(run.beast);
  let nextTinctures = run.tinctures;
  const curBlood = nextBeast.startBlood ?? nextBeast.blood;

  if (id === 'patch_hull') {
    nextBeast.startBlood = Math.min(nextBeast.blood, curBlood + 4);
  } else if (id === 'tend_crew') {
    nextBeast.crew = nextBeast.crew.map((c) => ({ ...c, hp: Math.min(CREW_HP, (c.hp ?? CREW_HP) + 30) }));
  } else if (id === 'buy_salve') {
    nextTinctures = grantTincture(nextTinctures, 'salve');
  } else if (id === 'buy_bellows') {
    nextTinctures = grantTincture(nextTinctures, 'bellows_oil');
  } else if (id === 'buy_ash_bile') {
    nextTinctures = grantTincture(nextTinctures, 'ash_bile');
  }

  return {
    ...run,
    marrow: run.marrow - spec.cost,
    beast: nextBeast,
    tinctures: nextTinctures,
  };
}

export type CampAction = 'surgeon_mend' | 'surgeon_salve' | 'shrine_blood' | 'shrine_recruit' | 'shrine_oil';

export function applyCampAction(run: RunState, action: CampAction): RunState {
  if (run.phase !== 'camp') return run;
  const nextBeast = cloneBeastDef(run.beast);
  let nextTinctures = run.tinctures;
  let outcome = '';
  const curBlood = nextBeast.startBlood ?? nextBeast.blood;

  if (action === 'surgeon_mend') {
    nextBeast.startBlood = Math.min(nextBeast.blood, curBlood + 10);
    nextBeast.crew = nextBeast.crew.map((c) => ({ ...c, hp: Math.min(CREW_HP, (c.hp ?? CREW_HP) + 35) }));
    outcome = 'The bone surgeon staples torn hide and dresses every burn (+10 blood, +35 crew HP).';
  } else if (action === 'surgeon_salve') {
    nextTinctures = grantTincture(nextTinctures, 'salve');
    outcome = 'You trade a strip of tallow for a sealed vial of Tallow Salve.';
  } else if (action === 'shrine_blood') {
    nextBeast.blood += 4;
    nextBeast.startBlood = Math.min(nextBeast.blood, curBlood + 6);
    outcome = 'Warm ash-oil seals the hull (+4 max blood, +6 blood).';
  } else if (action === 'shrine_recruit' && nextBeast.crew.length < 5) {
    nextBeast.crew.push({ name: 'Tarn', trade: 'hand', hp: CREW_HP });
    nextBeast.crewStart = [...(nextBeast.crewStart ?? []), 'throat'];
    outcome = 'A quiet pilgrim named Tarn climbs into the throat and takes a post.';
  } else {
    nextTinctures = grantTincture(nextTinctures, 'bellows_oil');
    outcome = 'You decant a flask of Bellows Oil from the shrine brazier.';
  }

  return {
    ...run,
    beast: nextBeast,
    tinctures: nextTinctures,
    activeEventId: '',
    roadTitle: getActiveNode(run)?.label ?? 'Ash Camp',
    eventOutcome: outcome,
    phase: 'event_result',
  };
}

export function resolveGraftOffers(ids: readonly GraftId[]): GraftDef[] {
  const out: GraftDef[] = [];
  for (const id of ids) {
    const def = GRAFTS[id];
    if (def) out.push(def);
  }
  return out;
}

export function serializeRunState(run: RunState): string {
  return JSON.stringify(run);
}

export function deserializeRunState(raw: string | null): RunState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<RunState>;
    if (!parsed || parsed.version !== 1) return null;
    if (typeof parsed.stage !== 'number' || parsed.stage < 0 || parsed.stage >= FOE_ROSTER.length) return null;
    if (!parsed.beast || !Array.isArray(parsed.beast.crew) || parsed.beast.crew.length === 0) return null;
    if (!Array.isArray(parsed.beast.rooms) || !Array.isArray(parsed.beast.weapons)) return null;
    if (!Array.isArray(parsed.route) || parsed.route.length !== FOE_ROSTER.length) return null;
    const validPhases: SavedPhase[] = ['fight', 'graft', 'event', 'event_result', 'route', 'camp'];
    if (!parsed.phase || !validPhases.includes(parsed.phase)) return null;
    const activeNodeId = typeof parsed.activeNodeId === 'string' ? parsed.activeNodeId : `c${parsed.stage}_0`;
    return {
      version: 1,
      seed: typeof parsed.seed === 'number' ? parsed.seed : 1,
      stage: parsed.stage,
      phase: parsed.phase,
      beast: cloneBeastDef(parsed.beast),
      stats: {
        time: Number(parsed.stats?.time) || 0,
        loosed: Number(parsed.stats?.loosed) || 0,
        landed: Number(parsed.stats?.landed) || 0,
        taken: Number(parsed.stats?.taken) || 0,
        crewLost: Number(parsed.stats?.crewLost) || 0,
      },
      marrow: typeof parsed.marrow === 'number' && Number.isFinite(parsed.marrow) ? Math.max(0, Math.floor(parsed.marrow)) : STARTING_MARROW,
      lastMarrowGain: typeof parsed.lastMarrowGain === 'number' ? Math.max(0, Math.floor(parsed.lastMarrowGain)) : 0,
      route: parsed.route,
      activeNodeId,
      visitedNodeIds: Array.isArray(parsed.visitedNodeIds)
        ? parsed.visitedNodeIds.filter((s): s is string => typeof s === 'string')
        : [activeNodeId],
      graftOfferIds: Array.isArray(parsed.graftOfferIds)
        ? parsed.graftOfferIds.filter((id): id is GraftId => Boolean(GRAFTS[id as GraftId]))
        : [],
      seenEvents: Array.isArray(parsed.seenEvents) ? parsed.seenEvents.filter((s): s is string => typeof s === 'string') : [],
      activeEventId: typeof parsed.activeEventId === 'string' ? parsed.activeEventId : '',
      lastFoeName: typeof parsed.lastFoeName === 'string' ? parsed.lastFoeName : FOE_ROSTER[parsed.stage].name,
      roadTitle: typeof parsed.roadTitle === 'string' ? parsed.roadTitle : '',
      eventOutcome: typeof parsed.eventOutcome === 'string' ? parsed.eventOutcome : '',
      tinctures: Array.isArray(parsed.tinctures) ? parsed.tinctures : [],
    };
  } catch {
    return null;
  }
}

export function saveRunState(run: RunState, key: string = HOWDAH_SAVE_KEY): void {
  if (typeof window === 'undefined' || !('localStorage' in window)) return;
  try {
    window.localStorage.setItem(key, serializeRunState(run));
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

export function loadRunState(key: string = HOWDAH_SAVE_KEY): RunState | null {
  if (typeof window === 'undefined' || !('localStorage' in window)) return null;
  try {
    return deserializeRunState(window.localStorage.getItem(key));
  } catch {
    return null;
  }
}

export function clearRunState(key: string = HOWDAH_SAVE_KEY): void {
  if (typeof window === 'undefined' || !('localStorage' in window)) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}
