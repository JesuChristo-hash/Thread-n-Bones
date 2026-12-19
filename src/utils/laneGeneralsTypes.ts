export type LaneId = 'top' | 'mid' | 'bot';
export type Team = 'player' | 'enemy';

export type GeneralCategory = 'rush' | 'defense' | 'attack' | 'infrastructure';
export type CombatCategory = 'rush' | 'defense' | 'attack';

export type MatchPhase = 'PLANNING' | 'LANING';

export const LANE_WORLD_W = 1200;
export const LANE_WORLD_H = 820;
export const LANE_FIXED_DT = 1 / 20;
export const PLANNING_DURATION = 15;
export const LANING_DURATION = 45;
export const INTEL_DELAY_SEC = 10;

export const REINFORCE_COST = 55;
export const REINFORCE_CD = 12;
export const SURGE_COST = 70;
export const SURGE_CD = 18;
export const SURGE_DURATION = 8;
export const RECON_COST = 45;
export const RECON_CD = 15;
export const BRIDGE_CONTROL_INCOME = 3;

export type GeneralModId =
  | 'bloodlust'
  | 'armored'
  | 'sprinter'
  | 'sharp_quills'
  | 'bonedigger'
  | 'dambuilder'
  | 'touch_of_death'
  | 'leech';

export interface GeneralModDef {
  id: GeneralModId;
  name: string;
  shortTag: string;
  description: string;
  cost: number;
  iconAsset: string;
  forInfraOnly?: boolean;
}

export interface GeneralCard {
  id: string;
  name: string;
  title: string;
  category: GeneralCategory;
  rank: 1 | 2 | 3;
  portraitAsset: string;
  cardBaseAsset: string;
  unitAsset: string;
  unitName: string;
  baseWaveCount: number;
  spawnInterval: number;
  resourcePerSec: number;
  unitHp: number;
  unitDamage: number;
  unitSpeed: number;
  unitRange: number;
  unitAttackCd: number;
  unitRadius: number;
  mods: GeneralModId[];
}

export type StructureKind = 'extractor' | 'turret' | 'bastion';

export interface LanePadDef {
  padIndex: 0 | 1 | 2;
  lane: LaneId;
  team: Team;
  kind: StructureKind;
  x: number;
  y: number;
}

export interface LaneStructure {
  id: string;
  lane: LaneId;
  team: Team;
  padIndex: 0 | 1 | 2;
  kind: StructureKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  attackRange: number;
  attackDamage: number;
  attackCooldown: number;
  attackTimer: number;
  resourcePerSec: number;
  asset: string;
}

export interface LaneUnit {
  id: string;
  team: Team;
  lane: LaneId;
  generalId: string;
  category: CombatCategory;
  x: number;
  y: number;
  waypointIdx: number;
  facing: -1 | 1;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  range: number;
  attackCooldown: number;
  attackTimer: number;
  radius: number;
  mods: GeneralModId[];
  asset: string;
}

export interface LaneProjectile {
  id: string;
  team: Team;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  targetId: string | null;
  targetKind: 'unit' | 'structure' | 'nexus';
  speed: number;
  damage: number;
  attackerCategory: CombatCategory | null;
  color: string;
  touchOfDeath: boolean;
}

export interface LaneFx {
  id: string;
  x: number;
  y: number;
  kind: 'hit' | 'kill' | 'build' | 'sacrifice' | 'nexus' | 'surge' | 'recon';
  age: number;
  duration: number;
  radius: number;
}

export interface DelayedIntelEvent {
  id: string;
  forTeam: Team;
  sourceTeam: Team;
  createdAt: number;
  revealAt: number;
  kind: 'swap' | 'infra';
  laneA?: LaneId;
  laneB?: LaneId;
  infraLane?: LaneId | null;
  snapshotLanes: Record<LaneId, string>;
  snapshotInfra: LaneId | null;
  message: string;
}

export interface IntelLogEntry {
  id: string;
  time: number;
  text: string;
  tone: 'intel' | 'phase' | 'infra' | 'warn';
}

export type LaneSfxEvent =
  | 'swap'
  | 'infra'
  | 'phase'
  | 'intel'
  | 'build'
  | 'attack'
  | 'kill'
  | 'upgrade'
  | 'surge'
  | 'victory'
  | 'defeat';

export interface NexusState {
  team: Team;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  attackTimer: number;
}

export interface TeamLaneState {
  team: Team;
  resources: number;
  generals: Record<string, GeneralCard>;
  lanes: Record<LaneId, string>;
  infraGeneralId: string;
  infraLane: LaneId | null;
  infraProgress: Record<LaneId, number>;
  waveTimers: Record<LaneId, number>;
  reinforceCd: Record<LaneId, number>;
  surgeCd: Record<LaneId, number>;
  surgeTimer: Record<LaneId, number>;
  reconCd: number;
  swapsUsedThisPhase: number;
  infraChangesUsedThisPhase: number;
  perceivedEnemyLanes: Record<LaneId, string>;
  perceivedEnemyInfra: LaneId | null;
  stats: {
    unitsSpawned: number;
    unitsTaxedForInfra: number;
    structuresBuilt: number;
    resourcesEarned: number;
    swapsMade: number;
  };
}

export interface LaneGameState {
  tick: number;
  elapsed: number;
  paused: boolean;
  gameSpeed: number;
  winner: Team | null;
  round: number;
  phase: MatchPhase;
  phaseTimer: number;
  laneControl: Record<LaneId, Team | 'neutral'>;
  nexuses: Record<Team, NexusState>;
  teams: Record<Team, TeamLaneState>;
  structures: LaneStructure[];
  units: LaneUnit[];
  projectiles: LaneProjectile[];
  fx: LaneFx[];
  delayedIntel: DelayedIntelEvent[];
  intelLog: IntelLogEntry[];
  aiTimer: number;
  aiRandomSwapAt: number;
  aiPendingReaction: boolean;
  aiCounterDuration: Record<LaneId, number>;
  nextId: number;
  pendingSfx: LaneSfxEvent[];
}
