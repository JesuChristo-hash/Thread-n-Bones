export type FactionId = 'beasts' | 'undead' | 'hive';
export type Team = 'player' | 'enemy';

export const RTS_TILE_SIZE = 32;
export const RTS_MAP_COLS = 64;
export const RTS_MAP_ROWS = 48;
export const RTS_FIXED_DT = 1 / 20;

export const TERRAIN_GROUND = 0;
export const TERRAIN_WATER = 1;
export const TERRAIN_ROCK = 2;
export const TERRAIN_BLOOD_POOL = 3;

export const FOG_SHROUD = 0;
export const FOG_EXPLORED = 1;
export const FOG_VISIBLE = 2;

export type ResourceKind = 'bone_pile' | 'corpse' | 'timber' | 'blood_pool';

export interface ResourceNode {
  id: string;
  kind: ResourceKind;
  x: number;
  y: number;
  tileX: number;
  tileY: number;
  amount: number;
  maxAmount: number;
  asset: string;
}

export type BuildingKind =
  | 'altar'
  | 'barracks'
  | 'armory'
  | 'tech_lab'
  | 'blood_altar'
  | 'wall'
  | 'turret';

export interface BuildingDef {
  kind: BuildingKind;
  name: string;
  cost: number;
  buildTime: number;
  maxHp: number;
  footprintW: number;
  footprintH: number;
  powerDelta: number;
  sight: number;
  requires?: BuildingKind[];
  isWall?: boolean;
  isPowerNode?: boolean;
  attackRange?: number;
  attackDamage?: number;
  attackCooldown?: number;
  canHitAir?: boolean;
  assetByFaction: Record<FactionId, string>;
}

export interface BuildingInstance {
  id: string;
  kind: BuildingKind;
  team: Team;
  faction: FactionId;
  tileX: number;
  tileY: number;
  w: number;
  h: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  rallyX: number;
  rallyY: number;
  attackTimer: number;
  repairing: boolean;
  asset: string;
}

export interface PlacementCheck {
  ok: boolean;
  reason?: string;
  tileValid: boolean[];
}

export type UnitRole = 'harvester' | 'infantry' | 'heavy' | 'air';

export interface UnitDef {
  id: string;
  name: string;
  faction: FactionId;
  role: UnitRole;
  cost: number;
  buildTime: number;
  maxHp: number;
  speed: number;
  radius: number;
  damage: number;
  range: number;
  attackCooldown: number;
  sight: number;
  canCrush: boolean;
  crushable: boolean;
  isAir: boolean;
  canHitAir: boolean;
  carryCapacity?: number;
  requires?: BuildingKind[];
  asset: string;
}

export type UnitOrderKind =
  | 'idle'
  | 'move'
  | 'attack_move'
  | 'attack_unit'
  | 'attack_building'
  | 'hold'
  | 'harvest'
  | 'return_cargo'
  | 'sacrifice';

export interface UnitOrder {
  kind: UnitOrderKind;
  x?: number;
  y?: number;
  targetId?: string;
}

export interface UnitInstance {
  id: string;
  defId: string;
  team: Team;
  faction: FactionId;
  role: UnitRole;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: -1 | 1;
  hp: number;
  maxHp: number;
  order: UnitOrder;
  path: Array<{ x: number; y: number }>;
  lastX: number;
  lastY: number;
  stuckTimer: number;
  repathTimer: number;
  pathVersion: number;
  attackTimer: number;
  cargo: number;
  harvestNodeId: string | null;
  invulnTimer: number;
  speedBuffTimer: number;
  temporaryTimer: number | null;
  selected: boolean;
  controlGroup: number | null;
}

export type SigilUpgradeId =
  | 'touch_of_death'
  | 'airborne'
  | 'unkillable'
  | 'sharp_quills';

export interface SigilUpgradeDef {
  id: SigilUpgradeId;
  name: string;
  description: string;
  cost: number;
  researchTime: number;
  requires: BuildingKind;
  iconAsset: string;
}

export type SuperweaponId = 'blood_frenzy' | 'bone_tide' | 'swarm_shift';

export interface SuperweaponState {
  id: SuperweaponId;
  cooldown: number;
  charge: number;
  unlocked: boolean;
}

export type QueueCategory = 'building' | 'unit' | 'sigil';

export interface ProductionJob {
  category: QueueCategory;
  itemId: string;
  totalCost: number;
  paidCost: number;
  progress: number;
  buildTime: number;
  readyToPlace?: boolean;
}

export interface Projectile {
  id: string;
  team: Team;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  targetId: string | null;
  speed: number;
  damage: number;
  isAirTarget: boolean;
  color: string;
  touchOfDeath: boolean;
}

export type FxKind =
  | 'hit'
  | 'blood'
  | 'bone'
  | 'crush'
  | 'sacrifice'
  | 'warp'
  | 'explosion';

export interface FxBurst {
  id: string;
  x: number;
  y: number;
  kind: FxKind;
  age: number;
  duration: number;
  radius: number;
}

export interface OrderPing {
  id: string;
  x: number;
  y: number;
  kind: 'move' | 'attack' | 'harvest' | 'sacrifice';
  age: number;
  duration: number;
}

export interface RtsAlert {
  id: string;
  text: string;
  tone: 'info' | 'warn' | 'danger' | 'good';
  x?: number;
  y?: number;
  age: number;
  duration: number;
}

export type RtsSfxEvent =
  | 'select'
  | 'order'
  | 'attack'
  | 'crush'
  | 'sacrifice'
  | 'build_ready'
  | 'build_place'
  | 'sell'
  | 'low_power'
  | 'superweapon'
  | 'death'
  | 'victory'
  | 'defeat';

export interface TeamStats {
  unitsTrained: number;
  unitsLost: number;
  buildingsDestroyed: number;
  bonesHarvested: number;
  sacrifices: number;
}

export interface TeamState {
  team: Team;
  faction: FactionId;
  bones: number;
  powerProduced: number;
  powerConsumed: number;
  lowPower: boolean;
  overchargeTimer: number;
  primaryBarracksId: string | null;
  unlockedSigils: Record<SigilUpgradeId, boolean>;
  buildingQueue: ProductionJob | null;
  unitQueue: ProductionJob | null;
  unitQueueBacklog: string[];
  sigilQueue: ProductionJob | null;
  superweapon: SuperweaponState;
  stats: TeamStats;
}

export type AiPhase =
  | 'OPEN_ECON'
  | 'TECH_UP'
  | 'MASS_WAVE'
  | 'ATTACK_MOVE'
  | 'DEFEND_BASE';

export interface AiControllerState {
  phase: AiPhase;
  decisionTimer: number;
  waveTimer: number;
  rallyX: number;
  rallyY: number;
}

export type ActiveTool =
  | 'normal'
  | 'attack_move'
  | 'sell'
  | 'repair'
  | 'superweapon';

export interface RtsState {
  tick: number;
  elapsed: number;
  paused: boolean;
  winner: Team | null;
  mapCols: number;
  mapRows: number;
  tileSize: number;
  terrain: Uint8Array;
  blocked: Uint8Array;
  fog: Uint8Array;
  pathVersion: number;
  teams: Record<Team, TeamState>;
  buildings: BuildingInstance[];
  units: UnitInstance[];
  resources: ResourceNode[];
  projectiles: Projectile[];
  fx: FxBurst[];
  pings: OrderPing[];
  alerts: RtsAlert[];
  lastBaseAlertAt: number;
  ai: AiControllerState;
  nextId: number;
  camera: { x: number; y: number };
  placementKind: BuildingKind | null;
  activeTool: ActiveTool;
  pendingSfx: RtsSfxEvent[];
}
