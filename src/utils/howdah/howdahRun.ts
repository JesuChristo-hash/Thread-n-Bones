/**
 * Howdah: serializable run controller, branching 6-column ash-road route graph,
 * camp/shrine resolvers, tincture satchel, and localStorage persistence.
 */
import { CREW_HP, FOE_ROSTER, YOUR_BEAST } from './howdahDefs';
import type { BeastDef } from './howdahDefs';
import type { Beast, Fight } from './howdahEngine';
import { GRAFTS, applyGraft, cloneBeastDef, pickGraftOffers } from './howdahGrafts';
import type { GraftDef, GraftId } from './howdahGrafts';

export const HOWDAH_SAVE_KEY = 'howdah_run_v1';

export type AshWeather = 'ash_clear' | 'cinder_squall' | 'spore_drift' | 'blood_eclipse';
export type RunNodeKind = 'hunt' | 'hazard' | 'surgeon' | 'shrine' | 'boss';
export type SavedPhase = 'fight' | 'graft' | 'event' | 'event_result' | 'route' | 'camp';
export type TinctureId = 'salve' | 'bellows_oil' | 'ash_bile';

export interface RouteNode {
  id: string;
  col: number;
  kind: RunNodeKind;
  label: string;
  sub: string;
  foeIndex: number;
  weather: AshWeather;
  rewardTincture?: TinctureId;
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
  route: RouteNode[][];
  activeNodeId: string;
  graftOfferIds: GraftId[];
  seenEvents: string[];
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
  bellows_oil: { id: 'bellows_oil', name: 'Bellows Oil',    maxCharges: 1, hint: '100% air, 5s frenzy, +1 armor layer.' },
  ash_bile:    { id: 'ash_bile',    name: 'Ash-Bile Flask', maxCharges: 1, hint: '-2 foe blood, -1 foe armor, rot foe Weapons.' },
};

const weatherForFoe = (name: string, idx: number, total: number): AshWeather => {
  if (idx >= total - 1 || name === 'The Pale Sovereign') return 'blood_eclipse';
  if (name === 'The Sump' || name === 'The Hive-Sow') return 'spore_drift';
  if (name === 'The Hare' || name === 'The Caulk') return 'cinder_squall';
  return 'ash_clear';
};

/** Builds the 6-column branching crossing graph (Hunts, Hazards, Bone Surgeon, Pilgrimage Shrine -> Boss). */
export function buildCrossingRoute(): RouteNode[][] {
  const total = FOE_ROSTER.length;
  return FOE_ROSTER.map((foe, idx) => {
    const baseWeather = weatherForFoe(foe.name, idx, total);
    if (idx === 0) {
      return [{
        id: 'c0_0', col: 0, kind: 'hunt', label: foe.name, sub: 'First crossing',
        foeIndex: 0, weather: 'ash_clear', cleared: false,
      }];
    }
    if (idx === total - 1) {
      return [{
        id: `c${idx}_0`, col: idx, kind: 'boss', label: foe.name, sub: 'The far rim',
        foeIndex: idx, weather: 'blood_eclipse', cleared: false,
      }];
    }
    const primary: RouteNode = {
      id: `c${idx}_0`, col: idx, kind: 'hunt', label: foe.name, sub: 'Standard hunt',
      foeIndex: idx, weather: baseWeather, cleared: false,
    };
    if (idx === 1) {
      return [primary, {
        id: 'c1_1', col: 1, kind: 'hazard', label: foe.name, sub: 'Cinder squall · +Bellows Oil',
        foeIndex: 1, weather: 'cinder_squall', rewardTincture: 'bellows_oil', cleared: false,
      }];
    }
    if (idx === 2) {
      return [primary, {
        id: 'c2_1', col: 2, kind: 'surgeon', label: 'Bone Surgeon', sub: 'Mend hull or brew salve',
        foeIndex: 2, weather: 'ash_clear', cleared: false,
      }];
    }
    if (idx === 3) {
      return [primary, {
        id: 'c3_1', col: 3, kind: 'hazard', label: foe.name, sub: 'Spore mire · +Ash-Bile',
        foeIndex: 3, weather: 'spore_drift', rewardTincture: 'ash_bile', cleared: false,
      }];
    }
    return [primary, {
      id: `c${idx}_1`, col: idx, kind: 'shrine', label: 'Ash Shrine', sub: 'Bless hull or recruit hand',
      foeIndex: idx, weather: 'ash_clear', cleared: false,
    }];
  });
}

export function getActiveNode(run: RunState): RouteNode | undefined {
  for (const col of run.route) {
    const hit = col.find((n) => n.id === run.activeNodeId);
    if (hit) return hit;
  }
  return run.route[run.stage]?.[0];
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
  return {
    version: 1,
    seed,
    stage: 0,
    phase: 'fight',
    beast: cloneBeastDef(YOUR_BEAST),
    stats: { ...EMPTY_STATS },
    route,
    activeNodeId: route[0]?.[0]?.id ?? 'c0_0',
    graftOfferIds: [],
    seenEvents: [],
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
  const nextTinctures = active?.rewardTincture ? grantTincture(run.tinctures, active.rewardTincture) : run.tinctures;
  const route = run.route.map((col) =>
    col.map((node) => (node.id === run.activeNodeId ? { ...node, cleared: true } : node)),
  );
  return {
    ...run,
    phase: 'graft',
    beast: carried,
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
  return { ...run, phase: 'event', beast: applyGraft(run.beast, id), graftOfferIds: [] };
}

export function skipRunGraft(run: RunState): RunState {
  return { ...run, phase: 'event', graftOfferIds: [] };
}

export function recordEventChoice(
  run: RunState,
  eventId: string,
  roadTitle: string,
  nextBeast: BeastDef,
  outcome: string,
): RunState {
  return {
    ...run,
    phase: 'event_result',
    beast: nextBeast,
    roadTitle,
    eventOutcome: outcome,
    seenEvents: run.seenEvents.includes(eventId) ? run.seenEvents : [...run.seenEvents, eventId],
  };
}

export function openRouteMap(run: RunState): RunState {
  const nextStage = Math.min(FOE_ROSTER.length - 1, run.stage + 1);
  return {
    ...run,
    stage: nextStage,
    phase: 'route',
    graftOfferIds: [],
    roadTitle: '',
    eventOutcome: '',
  };
}

export function selectRouteNode(run: RunState, nodeId: string): RunState {
  const col = run.route[run.stage] ?? [];
  const chosen = col.find((n) => n.id === nodeId) ?? col[0];
  if (!chosen) return { ...run, phase: 'fight' };
  const nextPhase: SavedPhase = chosen.kind === 'surgeon' || chosen.kind === 'shrine' ? 'camp' : 'fight';
  return {
    ...run,
    activeNodeId: chosen.id,
    phase: nextPhase,
  };
}

export type CampAction = 'surgeon_mend' | 'surgeon_salve' | 'shrine_blood' | 'shrine_recruit' | 'shrine_oil';

export function applyCampAction(run: RunState, action: CampAction): RunState {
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

  const route = run.route.map((col) =>
    col.map((node) => (node.id === run.activeNodeId ? { ...node, cleared: true } : node)),
  );
  return {
    ...run,
    beast: nextBeast,
    tinctures: nextTinctures,
    route,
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
      route: parsed.route,
      activeNodeId: typeof parsed.activeNodeId === 'string' ? parsed.activeNodeId : `c${parsed.stage}_0`,
      graftOfferIds: Array.isArray(parsed.graftOfferIds)
        ? parsed.graftOfferIds.filter((id): id is GraftId => Boolean(GRAFTS[id as GraftId]))
        : [],
      seenEvents: Array.isArray(parsed.seenEvents) ? parsed.seenEvents.filter((s): s is string => typeof s === 'string') : [],
      lastFoeName: typeof parsed.lastFoeName === 'string' ? parsed.lastFoeName : FOE_ROSTER[parsed.stage].name,
      roadTitle: typeof parsed.roadTitle === 'string' ? parsed.roadTitle : '',
      eventOutcome: typeof parsed.eventOutcome === 'string' ? parsed.eventOutcome : '',
      tinctures: Array.isArray(parsed.tinctures) ? parsed.tinctures : [],
    };
  } catch {
    return null;
  }
}

export function saveRunState(run: RunState): void {
  if (typeof window === 'undefined' || !('localStorage' in window)) return;
  try {
    window.localStorage.setItem(HOWDAH_SAVE_KEY, serializeRunState(run));
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

export function loadRunState(): RunState | null {
  if (typeof window === 'undefined' || !('localStorage' in window)) return null;
  try {
    return deserializeRunState(window.localStorage.getItem(HOWDAH_SAVE_KEY));
  } catch {
    return null;
  }
}

export function clearRunState(): void {
  if (typeof window === 'undefined' || !('localStorage' in window)) return;
  try {
    window.localStorage.removeItem(HOWDAH_SAVE_KEY);
  } catch {
    // Ignore storage errors
  }
}
