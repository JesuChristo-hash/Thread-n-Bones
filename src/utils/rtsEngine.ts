import {
  BUILDING_DEFS,
  FACTION_META,
  FACTION_ROSTER,
  RESOURCE_ASSETS,
  SIGIL_DEFS,
  UNIT_DEFS,
} from '../data/rtsData';
import {
  BuildingInstance,
  BuildingKind,
  FactionId,
  FOG_EXPLORED,
  FOG_SHROUD,
  FOG_VISIBLE,
  FxKind,
  ResourceKind,
  ResourceNode,
  RTS_MAP_COLS,
  RTS_MAP_ROWS,
  RTS_TILE_SIZE,
  RtsSfxEvent,
  RtsState,
  SigilUpgradeId,
  Team,
  TeamState,
  TERRAIN_BLOOD_POOL,
  TERRAIN_GROUND,
  TERRAIN_ROCK,
  TERRAIN_WATER,
  UnitInstance,
} from './rtsTypes';

function allocId(state: RtsState, prefix: string): string {
  state.nextId += 1;
  return `${prefix}_${state.nextId}`;
}

function tileCenter(tx: number, ty: number): { x: number; y: number } {
  return {
    x: (tx + 0.5) * RTS_TILE_SIZE,
    y: (ty + 0.5) * RTS_TILE_SIZE,
  };
}

function worldToTile(x: number, y: number): { tx: number; ty: number } {
  return {
    tx: Math.max(0, Math.min(RTS_MAP_COLS - 1, Math.floor(x / RTS_TILE_SIZE))),
    ty: Math.max(0, Math.min(RTS_MAP_ROWS - 1, Math.floor(y / RTS_TILE_SIZE))),
  };
}

function tileIdx(tx: number, ty: number): number {
  return ty * RTS_MAP_COLS + tx;
}

function inBounds(tx: number, ty: number): boolean {
  return tx >= 0 && ty >= 0 && tx < RTS_MAP_COLS && ty < RTS_MAP_ROWS;
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

function distToBuilding(x: number, y: number, b: BuildingInstance): number {
  const minX = b.tileX * RTS_TILE_SIZE;
  const maxX = (b.tileX + b.w) * RTS_TILE_SIZE;
  const minY = b.tileY * RTS_TILE_SIZE;
  const maxY = (b.tileY + b.h) * RTS_TILE_SIZE;
  const dx = Math.max(minX - x, 0, x - maxX);
  const dy = Math.max(minY - y, 0, y - maxY);
  return Math.hypot(dx, dy);
}

function pushSfx(state: RtsState, ev: RtsSfxEvent, team?: Team): void {
  if (team && team !== 'player') return;
  if (state.pendingSfx.length < 16 && !state.pendingSfx.includes(ev)) {
    state.pendingSfx.push(ev);
  }
}

function spawnFx(state: RtsState, x: number, y: number, kind: FxKind, radius = 18, duration = 0.4): void {
  state.fx.push({
    id: allocId(state, 'fx'),
    x,
    y,
    kind,
    age: 0,
    duration,
    radius,
  });
}

function createTeamState(team: Team, faction: FactionId): TeamState {
  const meta = FACTION_META[faction];
  return {
    team,
    faction,
    bones: 650,
    powerProduced: 0,
    powerConsumed: 0,
    lowPower: false,
    overchargeTimer: 0,
    primaryBarracksId: null,
    unlockedSigils: {
      touch_of_death: false,
      airborne: false,
      unkillable: false,
      sharp_quills: false,
    },
    buildingQueue: null,
    unitQueue: null,
    unitQueueBacklog: [],
    sigilQueue: null,
    superweapon: {
      id: meta.superweaponId,
      cooldown: meta.superweaponCooldown,
      charge: 0,
      unlocked: false,
    },
    stats: {
      unitsTrained: 0,
      unitsLost: 0,
      buildingsDestroyed: 0,
      bonesHarvested: 0,
      sacrifices: 0,
    },
  };
}

function syncPrimaryBarracks(state: RtsState, team: Team): void {
  const ts = state.teams[team];
  if (
    ts.primaryBarracksId &&
    state.buildings.some((b) => b.id === ts.primaryBarracksId && b.team === team && b.kind === 'barracks' && b.hp > 0)
  ) {
    return;
  }
  const fallback = state.buildings.find((b) => b.team === team && b.kind === 'barracks' && b.hp > 0);
  ts.primaryBarracksId = fallback ? fallback.id : null;
}

export function setPrimaryBarracks(state: RtsState, team: Team, buildingId: string): boolean {
  const b = state.buildings.find((x) => x.id === buildingId && x.team === team && x.kind === 'barracks');
  if (!b) return false;
  state.teams[team].primaryBarracksId = b.id;
  pushSfx(state, 'select', team);
  return true;
}

export function rebuildBlockedGrid(state: RtsState): void {
  const total = state.mapCols * state.mapRows;
  for (let i = 0; i < total; i++) {
    const t = state.terrain[i];
    state.blocked[i] = t === TERRAIN_WATER || t === TERRAIN_ROCK ? 1 : 0;
  }
  for (const b of state.buildings) {
    if (b.hp <= 0) continue;
    for (let dy = 0; dy < b.h; dy++) {
      for (let dx = 0; dx < b.w; dx++) {
        const tx = b.tileX + dx;
        const ty = b.tileY + dy;
        if (inBounds(tx, ty)) {
          state.blocked[tileIdx(tx, ty)] = 1;
        }
      }
    }
  }
  state.pathVersion += 1;
}

function addResource(
  state: RtsState,
  kind: ResourceKind,
  tx: number,
  ty: number,
  amount: number,
  assetOverride?: string
): ResourceNode {
  const c = tileCenter(tx, ty);
  const asset =
    assetOverride ||
    (kind === 'timber'
      ? RESOURCE_ASSETS.timber
      : kind === 'blood_pool'
        ? RESOURCE_ASSETS.blood_pools[(tx + ty) % RESOURCE_ASSETS.blood_pools.length]
        : RESOURCE_ASSETS.bone_pile);
  const node: ResourceNode = {
    id: allocId(state, 'res'),
    kind,
    x: c.x,
    y: c.y,
    tileX: tx,
    tileY: ty,
    amount,
    maxAmount: amount,
    asset,
  };
  state.resources.push(node);
  return node;
}

function createBuilding(
  state: RtsState,
  team: Team,
  kind: BuildingKind,
  tileX: number,
  tileY: number
): BuildingInstance {
  const faction = state.teams[team].faction;
  const def = BUILDING_DEFS[kind];
  const x = (tileX + def.footprintW * 0.5) * RTS_TILE_SIZE;
  const y = (tileY + def.footprintH * 0.5) * RTS_TILE_SIZE;
  const dir = team === 'player' ? 1 : -1;
  const b: BuildingInstance = {
    id: allocId(state, 'bld'),
    kind,
    team,
    faction,
    tileX,
    tileY,
    w: def.footprintW,
    h: def.footprintH,
    x,
    y,
    hp: def.maxHp,
    maxHp: def.maxHp,
    rallyX: Math.max(RTS_TILE_SIZE * 2, Math.min((RTS_MAP_COLS - 2) * RTS_TILE_SIZE, x + dir * 96)),
    rallyY: Math.max(RTS_TILE_SIZE * 2, Math.min((RTS_MAP_ROWS - 2) * RTS_TILE_SIZE, y - dir * 80)),
    attackTimer: 0,
    repairing: false,
    asset: def.assetByFaction[faction],
  };
  state.buildings.push(b);
  if (kind === 'barracks' && !state.teams[team].primaryBarracksId) {
    state.teams[team].primaryBarracksId = b.id;
  }
  rebuildBlockedGrid(state);
  return b;
}

export function spawnUnit(
  state: RtsState,
  team: Team,
  defId: string,
  x: number,
  y: number,
  temporaryTimer: number | null = null
): UnitInstance | null {
  const def = UNIT_DEFS[defId];
  if (!def) return null;
  const u: UnitInstance = {
    id: allocId(state, 'unit'),
    defId,
    team,
    faction: state.teams[team].faction,
    role: def.role,
    x,
    y,
    vx: 0,
    vy: 0,
    facing: team === 'player' ? 1 : -1,
    hp: def.maxHp,
    maxHp: def.maxHp,
    order: { kind: 'idle' },
    path: [],
    attackTimer: 0,
    cargo: 0,
    harvestNodeId: null,
    invulnTimer: 0,
    speedBuffTimer: 0,
    temporaryTimer,
    selected: false,
    controlGroup: null,
    lastX: x,
    lastY: y,
    stuckTimer: 0,
    repathTimer: 0,
    pathVersion: state.pathVersion,
  };
  state.units.push(u);
  state.teams[team].stats.unitsTrained += 1;
  return u;
}

function findSpawnPointNear(state: RtsState, b: BuildingInstance): { x: number; y: number } {
  let bestPt: { x: number; y: number } | null = null;
  let bestScore = Infinity;

  for (let pad = 1; pad <= 3; pad++) {
    for (let ty = b.tileY - pad; ty <= b.tileY + b.h - 1 + pad; ty++) {
      for (let tx = b.tileX - pad; tx <= b.tileX + b.w - 1 + pad; tx++) {
        if (!inBounds(tx, ty)) continue;
        if (state.blocked[tileIdx(tx, ty)] !== 0) continue;
        const c = tileCenter(tx, ty);
        const rallyDist = dist(c.x, c.y, b.rallyX, b.rallyY);
        let crowd = 0;
        for (const u of state.units) {
          if (dist(u.x, u.y, c.x, c.y) < 28) crowd += 180;
        }
        const score = rallyDist + crowd;
        if (score < bestScore) {
          bestScore = score;
          bestPt = c;
        }
      }
    }
    if (bestPt) return bestPt;
  }
  return { x: b.x, y: b.y + b.h * RTS_TILE_SIZE * 0.65 };
}

export function createInitialRtsState(
  playerFaction: FactionId = 'beasts',
  enemyFaction: FactionId = 'undead'
): RtsState {
  const total = RTS_MAP_COLS * RTS_MAP_ROWS;
  const terrain = new Uint8Array(total);
  const blocked = new Uint8Array(total);
  const fog = new Uint8Array(total);

  for (let y = 0; y < RTS_MAP_ROWS; y++) {
    for (let x = 0; x < RTS_MAP_COLS; x++) {
      if (x === 0 || y === 0 || x === RTS_MAP_COLS - 1 || y === RTS_MAP_ROWS - 1) {
        terrain[tileIdx(x, y)] = TERRAIN_ROCK;
        continue;
      }
      const diag = x + y * 1.25;
      const onRiver = Math.abs(diag - 62) < 1.8;
      const inCenterFord = x >= 27 && x <= 36;
      const inNorthFord = x >= 11 && x <= 17;
      const inSouthFord = x >= 46 && x <= 52;
      if (onRiver && !inCenterFord && !inNorthFord && !inSouthFord) {
        terrain[tileIdx(x, y)] = TERRAIN_WATER;
      }
    }
  }

  const rockClusters = [
    [22, 17, 3, 2],
    [39, 29, 3, 2],
    [16, 29, 2, 3],
    [46, 16, 2, 3],
  ];
  for (const [rx, ry, rw, rh] of rockClusters) {
    for (let dy = 0; dy < rh; dy++) {
      for (let dx = 0; dx < rw; dx++) {
        if (inBounds(rx + dx, ry + dy)) {
          terrain[tileIdx(rx + dx, ry + dy)] = TERRAIN_ROCK;
        }
      }
    }
  }

  const state: RtsState = {
    tick: 0,
    elapsed: 0,
    paused: false,
    winner: null,
    mapCols: RTS_MAP_COLS,
    mapRows: RTS_MAP_ROWS,
    tileSize: RTS_TILE_SIZE,
    terrain,
    blocked,
    fog,
    pathVersion: 1,
    teams: {
      player: createTeamState('player', playerFaction),
      enemy: createTeamState('enemy', enemyFaction),
    },
    buildings: [],
    units: [],
    resources: [],
    projectiles: [],
    fx: [],
    pings: [],
    alerts: [],
    lastBaseAlertAt: 0,
    ai: {
      phase: 'OPEN_ECON',
      decisionTimer: 1.5,
      waveTimer: 32,
      rallyX: 46 * RTS_TILE_SIZE,
      rallyY: 14 * RTS_TILE_SIZE,
    },
    nextId: 1,
    camera: {
      x: 0,
      y: Math.max(0, (RTS_MAP_ROWS - 22) * RTS_TILE_SIZE),
    },
    placementKind: null,
    activeTool: 'normal',
    pendingSfx: [],
  };

  const pAltar = createBuilding(state, 'player', 'altar', 6, 37);
  createBuilding(state, 'player', 'blood_altar', 10, 39);

  const eAltar = createBuilding(state, 'enemy', 'altar', 55, 7);
  createBuilding(state, 'enemy', 'blood_altar', 51, 6);

  const bonePiles: Array<[number, number, number]> = [
    [4, 32, 650],
    [6, 31, 650],
    [13, 42, 700],
    [15, 41, 700],
    [59, 14, 650],
    [57, 15, 650],
    [50, 4, 700],
    [48, 5, 700],
    [12, 13, 950],
    [14, 12, 950],
    [50, 34, 950],
    [48, 35, 950],
    [30, 23, 1200],
    [33, 24, 1200],
  ];
  for (const [bx, by, amt] of bonePiles) {
    addResource(state, 'bone_pile', bx, by, amt);
  }

  const timbers: Array<[number, number]> = [
    [20, 40],
    [22, 41],
    [43, 6],
    [41, 5],
    [27, 13],
    [36, 34],
  ];
  for (const [tx, ty] of timbers) {
    addResource(state, 'timber', tx, ty, 450);
  }

  const bloodPools: Array<[number, number]> = [
    [18, 34],
    [45, 13],
    [31, 24],
    [15, 16],
    [48, 31],
  ];
  bloodPools.forEach(([bx, by], idx) => {
    terrain[tileIdx(bx, by)] = TERRAIN_BLOOD_POOL;
    addResource(
      state,
      'blood_pool',
      bx,
      by,
      9999,
      RESOURCE_ASSETS.blood_pools[idx % RESOURCE_ASSETS.blood_pools.length]
    );
  });

  const pMeta = FACTION_META[playerFaction];
  const eMeta = FACTION_META[enemyFaction];

  const pHarvPos = findSpawnPointNear(state, pAltar);
  const pHarv = spawnUnit(state, 'player', pMeta.harvesterId, pHarvPos.x, pHarvPos.y);
  if (pHarv) assignNearestHarvest(state, pHarv);

  for (let i = 0; i < 2; i++) {
    const pos = findSpawnPointNear(state, pAltar);
    spawnUnit(state, 'player', pMeta.militiaId, pos.x, pos.y);
  }

  const eHarvPos = findSpawnPointNear(state, eAltar);
  const eHarv = spawnUnit(state, 'enemy', eMeta.harvesterId, eHarvPos.x, eHarvPos.y);
  if (eHarv) assignNearestHarvest(state, eHarv);

  for (let i = 0; i < 2; i++) {
    const pos = findSpawnPointNear(state, eAltar);
    spawnUnit(state, 'enemy', eMeta.militiaId, pos.x, pos.y);
  }

  recomputePower(state);
  updateFogOfWar(state);
  return state;
}

export function teamHasBuilding(state: RtsState, team: Team, kind: BuildingKind): boolean {
  return state.buildings.some((b) => b.team === team && b.kind === kind && b.hp > 0);
}

export function canBuildStructure(state: RtsState, team: Team, kind: BuildingKind): boolean {
  if (!teamHasBuilding(state, team, 'altar')) return false;
  const def = BUILDING_DEFS[kind];
  if (def.requires) {
    for (const req of def.requires) {
      if (!teamHasBuilding(state, team, req)) return false;
    }
  }
  return true;
}

export function canTrainUnit(state: RtsState, team: Team, defId: string): boolean {
  const def = UNIT_DEFS[defId];
  if (!def) return false;
  if (def.faction !== state.teams[team].faction) return false;
  if (def.role === 'harvester') {
    return teamHasBuilding(state, team, 'altar') || teamHasBuilding(state, team, 'barracks');
  }
  if (def.requires) {
    for (const req of def.requires) {
      if (!teamHasBuilding(state, team, req)) return false;
    }
  }
  return true;
}

export function canResearchSigil(state: RtsState, team: Team, sigilId: SigilUpgradeId): boolean {
  const ts = state.teams[team];
  if (ts.unlockedSigils[sigilId]) return false;
  if (ts.sigilQueue) return false;
  return teamHasBuilding(state, team, SIGIL_DEFS[sigilId].requires);
}

export function canPlaceBuilding(
  state: RtsState,
  team: Team,
  kind: BuildingKind,
  tileX: number,
  tileY: number
): boolean {
  const def = BUILDING_DEFS[kind];
  if (
    tileX < 1 ||
    tileY < 1 ||
    tileX + def.footprintW >= state.mapCols ||
    tileY + def.footprintH >= state.mapRows
  ) {
    return false;
  }

  for (let dy = 0; dy < def.footprintH; dy++) {
    for (let dx = 0; dx < def.footprintW; dx++) {
      const idx = tileIdx(tileX + dx, tileY + dy);
      if (state.blocked[idx] !== 0) return false;
      if (state.terrain[idx] !== TERRAIN_GROUND) return false;
    }
  }

  const maxRadius = FACTION_META[state.teams[team].faction].buildRadiusTiles;
  const cx = tileX + def.footprintW * 0.5;
  const cy = tileY + def.footprintH * 0.5;
  let nearFriendly = false;
  for (const b of state.buildings) {
    if (b.team !== team || b.hp <= 0) continue;
    if (b.kind === 'wall' && kind !== 'wall') continue;
    const bx = b.tileX + b.w * 0.5;
    const by = b.tileY + b.h * 0.5;
    if (Math.hypot(cx - bx, cy - by) <= maxRadius) {
      nearFriendly = true;
      break;
    }
  }
  if (!nearFriendly) return false;

  const minX = tileX * RTS_TILE_SIZE;
  const maxX = (tileX + def.footprintW) * RTS_TILE_SIZE;
  const minY = tileY * RTS_TILE_SIZE;
  const maxY = (tileY + def.footprintH) * RTS_TILE_SIZE;
  for (const r of state.resources) {
    if (r.x >= minX - 8 && r.x <= maxX + 8 && r.y >= minY - 8 && r.y <= maxY + 8) {
      return false;
    }
  }
  for (const u of state.units) {
    if (u.hp <= 0 || UNIT_DEFS[u.defId]?.isAir) continue;
    if (u.x >= minX - 4 && u.x <= maxX + 4 && u.y >= minY - 4 && u.y <= maxY + 4) {
      return false;
    }
  }
  return true;
}

export function startBuildingJob(state: RtsState, team: Team, kind: BuildingKind): boolean {
  const ts = state.teams[team];
  if (ts.buildingQueue) return false;
  if (!canBuildStructure(state, team, kind)) return false;
  const def = BUILDING_DEFS[kind];
  ts.buildingQueue = {
    category: 'building',
    itemId: kind,
    totalCost: def.cost,
    paidCost: 0,
    progress: 0,
    buildTime: def.buildTime,
    readyToPlace: false,
  };
  return true;
}

export function cancelBuildingJob(state: RtsState, team: Team): void {
  const ts = state.teams[team];
  if (!ts.buildingQueue) return;
  ts.bones += Math.round(ts.buildingQueue.paidCost);
  ts.buildingQueue = null;
  if (team === 'player') state.placementKind = null;
}

export function placeReadyBuilding(
  state: RtsState,
  team: Team,
  tileX: number,
  tileY: number
): boolean {
  const ts = state.teams[team];
  const job = ts.buildingQueue;
  if (!job || !job.readyToPlace) return false;
  const kind = job.itemId as BuildingKind;
  if (!canPlaceBuilding(state, team, kind, tileX, tileY)) return false;
  createBuilding(state, team, kind, tileX, tileY);
  ts.buildingQueue = null;
  if (team === 'player') {
    state.placementKind = null;
  }
  recomputePower(state);
  pushSfx(state, 'build_place', team);
  return true;
}

export function startUnitJob(state: RtsState, team: Team, defId: string): boolean {
  const ts = state.teams[team];
  if (!canTrainUnit(state, team, defId)) return false;
  const def = UNIT_DEFS[defId];
  if (!ts.unitQueue) {
    ts.unitQueue = {
      category: 'unit',
      itemId: defId,
      totalCost: def.cost,
      paidCost: 0,
      progress: 0,
      buildTime: def.buildTime,
    };
  } else if (ts.unitQueueBacklog.length < 5) {
    ts.unitQueueBacklog.push(defId);
  } else {
    return false;
  }
  return true;
}

export function cancelUnitJob(state: RtsState, team: Team, defId?: string): void {
  const ts = state.teams[team];
  if (defId && ts.unitQueueBacklog.length > 0) {
    const idx = ts.unitQueueBacklog.lastIndexOf(defId);
    if (idx !== -1) {
      ts.unitQueueBacklog.splice(idx, 1);
      return;
    }
  }
  if (!ts.unitQueue) return;
  if (defId && ts.unitQueue.itemId !== defId) return;
  ts.bones += Math.round(ts.unitQueue.paidCost);
  ts.unitQueue = null;
  promoteUnitBacklog(state, team);
}

function promoteUnitBacklog(state: RtsState, team: Team): void {
  const ts = state.teams[team];
  while (!ts.unitQueue && ts.unitQueueBacklog.length > 0) {
    const nextId = ts.unitQueueBacklog.shift()!;
    if (canTrainUnit(state, team, nextId)) {
      const def = UNIT_DEFS[nextId];
      ts.unitQueue = {
        category: 'unit',
        itemId: nextId,
        totalCost: def.cost,
        paidCost: 0,
        progress: 0,
        buildTime: def.buildTime,
      };
    }
  }
}

export function startSigilJob(state: RtsState, team: Team, sigilId: SigilUpgradeId): boolean {
  if (!canResearchSigil(state, team, sigilId)) return false;
  const def = SIGIL_DEFS[sigilId];
  state.teams[team].sigilQueue = {
    category: 'sigil',
    itemId: sigilId,
    totalCost: def.cost,
    paidCost: 0,
    progress: 0,
    buildTime: def.researchTime,
  };
  return true;
}

export function sellBuilding(state: RtsState, team: Team, buildingId: string): boolean {
  const idx = state.buildings.findIndex((b) => b.id === buildingId && b.team === team);
  if (idx === -1) return false;
  const b = state.buildings[idx];
  if (b.kind === 'altar') return false;
  const def = BUILDING_DEFS[b.kind];
  const refund = Math.round(def.cost * 0.5 * (b.hp / b.maxHp));
  state.teams[team].bones += Math.max(20, refund);
  state.buildings.splice(idx, 1);
  syncPrimaryBarracks(state, team);
  rebuildBlockedGrid(state);
  recomputePower(state);
  spawnFx(state, b.x, b.y, 'bone', 26, 0.5);

  const count = b.kind === 'wall' ? 0 : b.kind === 'turret' ? 1 : 2;
  const militia = FACTION_META[state.teams[team].faction].militiaId;
  for (let i = 0; i < count; i++) {
    spawnUnit(state, team, militia, b.x + (i - 0.5) * 18, b.y + 8);
  }
  pushSfx(state, 'sell', team);
  return true;
}

export function toggleRepairBuilding(state: RtsState, team: Team, buildingId: string): boolean {
  const b = state.buildings.find((x) => x.id === buildingId && x.team === team);
  if (!b || b.hp >= b.maxHp) return false;
  b.repairing = !b.repairing;
  pushSfx(state, 'select', team);
  return true;
}

export function fireSuperweapon(state: RtsState, team: Team, wx: number, wy: number): boolean {
  const ts = state.teams[team];
  const sw = ts.superweapon;
  if (!sw.unlocked || sw.charge < sw.cooldown || ts.lowPower) return false;
  sw.charge = 0;
  if (team === 'player') state.activeTool = 'normal';
  pushSfx(state, 'superweapon', team);

  if (sw.id === 'blood_frenzy') {
    spawnFx(state, wx, wy, 'blood', 140, 0.9);
    for (const u of state.units) {
      if (u.team === team && dist(u.x, u.y, wx, wy) <= 150) {
        u.invulnTimer = 6.0;
        u.speedBuffTimer = 6.0;
      }
    }
  } else if (sw.id === 'bone_tide') {
    spawnFx(state, wx, wy, 'bone', 120, 0.9);
    const remaining: ResourceNode[] = [];
    for (const r of state.resources) {
      if (r.kind === 'corpse') {
        spawnUnit(state, team, 'skeleton', r.x, r.y, 26);
        spawnFx(state, r.x, r.y, 'bone', 22, 0.5);
      } else {
        remaining.push(r);
      }
    }
    state.resources = remaining;
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      spawnUnit(state, team, 'skeleton', wx + Math.cos(ang) * 26, wy + Math.sin(ang) * 26, 26);
    }
  } else if (sw.id === 'swarm_shift') {
    const candidates = state.units.filter(
      (u) => u.team === team && u.selected && !UNIT_DEFS[u.defId].isAir
    );
    const pack =
      candidates.length > 0
        ? candidates.slice(0, 8)
        : state.units
            .filter((u) => u.team === team && u.role !== 'harvester' && !UNIT_DEFS[u.defId].isAir)
            .slice(0, 6);
    spawnFx(state, wx, wy, 'warp', 110, 0.8);
    pack.forEach((u, i) => {
      spawnFx(state, u.x, u.y, 'warp', 24, 0.5);
      const ang = (i / Math.max(1, pack.length)) * Math.PI * 2;
      const nx = Math.max(48, Math.min((RTS_MAP_COLS - 2) * RTS_TILE_SIZE, wx + Math.cos(ang) * 24));
      const ny = Math.max(48, Math.min((RTS_MAP_ROWS - 2) * RTS_TILE_SIZE, wy + Math.sin(ang) * 24));
      u.x = nx;
      u.y = ny;
      u.lastX = nx;
      u.lastY = ny;
      u.path = [];
      u.order = { kind: 'attack_move', x: nx, y: ny };
    });
  }
  return true;
}

// === PATHFINDING (Bounded Grid BFS with Nearest-Face Snapping) ===
export function computePath(
  state: RtsState,
  startX: number,
  startY: number,
  goalX: number,
  goalY: number
): Array<{ x: number; y: number }> {
  const s = worldToTile(startX, startY);
  let g = worldToTile(goalX, goalY);
  let snappedGoal = false;

  if (state.blocked[tileIdx(g.tx, g.ty)] !== 0) {
    let bestTile: { tx: number; ty: number } | null = null;
    let bestD = Infinity;
    for (let r = 1; r <= 4; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const nx = g.tx + dx;
          const ny = g.ty + dy;
          if (!inBounds(nx, ny) || state.blocked[tileIdx(nx, ny)] !== 0) continue;
          const c = tileCenter(nx, ny);
          const d = dist(startX, startY, c.x, c.y) + r * 14;
          if (d < bestD) {
            bestD = d;
            bestTile = { tx: nx, ty: ny };
          }
        }
      }
      if (bestTile) break;
    }
    if (!bestTile) return [{ x: goalX, y: goalY }];
    g = bestTile;
    snappedGoal = true;
  }

  const finalPt = snappedGoal ? tileCenter(g.tx, g.ty) : { x: goalX, y: goalY };
  if (s.tx === g.tx && s.ty === g.ty) {
    return [finalPt];
  }

  const total = state.mapCols * state.mapRows;
  const parent = new Int32Array(total).fill(-1);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const startI = tileIdx(s.tx, s.ty);
  const goalI = tileIdx(g.tx, g.ty);
  visited[startI] = 1;
  queue[tail++] = startI;

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ];

  let reached = false;
  let steps = 0;
  const maxSteps = 1800;

  while (head < tail && steps < maxSteps) {
    const cur = queue[head++];
    steps++;
    if (cur === goalI) {
      reached = true;
      break;
    }
    const cx = cur % state.mapCols;
    const cy = Math.floor(cur / state.mapCols);

    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny)) continue;
      const ni = tileIdx(nx, ny);
      if (visited[ni]) continue;
      if (state.blocked[ni] !== 0 && ni !== goalI) continue;
      if (dx !== 0 && dy !== 0) {
        if (state.blocked[tileIdx(cx + dx, cy)] !== 0 || state.blocked[tileIdx(cx, cy + dy)] !== 0) {
          continue;
        }
      }
      visited[ni] = 1;
      parent[ni] = cur;
      queue[tail++] = ni;
    }
  }

  if (!reached) {
    return [finalPt];
  }

  const raw: Array<{ x: number; y: number }> = [];
  let trace = goalI;
  while (trace !== -1 && trace !== startI) {
    const tx = trace % state.mapCols;
    const ty = Math.floor(trace / state.mapCols);
    raw.push(tileCenter(tx, ty));
    trace = parent[trace];
  }
  raw.reverse();
  if (raw.length > 0) {
    raw[raw.length - 1] = finalPt;
  }
  const out: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < raw.length; i++) {
    if (i === raw.length - 1 || i % 2 === 0) {
      out.push(raw[i]);
    }
  }
  return out;
}

function setUnitPath(state: RtsState, u: UnitInstance, gx: number, gy: number): void {
  u.path = UNIT_DEFS[u.defId].isAir ? [{ x: gx, y: gy }] : computePath(state, u.x, u.y, gx, gy);
  u.pathVersion = state.pathVersion;
  u.stuckTimer = 0;
}

// === PLAYER & AI UNIT ORDERS ===
export function issueUnitMove(
  state: RtsState,
  units: UnitInstance[],
  wx: number,
  wy: number,
  attackMove = false
): void {
  const n = units.length;
  if (n === 0) return;
  const cols = Math.ceil(Math.sqrt(n));
  units.forEach((u, i) => {
    const ox = ((i % cols) - (cols - 1) * 0.5) * 26;
    const oy = (Math.floor(i / cols) - (Math.ceil(n / cols) - 1) * 0.5) * 26;
    const tx = Math.max(32, Math.min((RTS_MAP_COLS - 1) * RTS_TILE_SIZE - 16, wx + ox));
    const ty = Math.max(32, Math.min((RTS_MAP_ROWS - 1) * RTS_TILE_SIZE - 16, wy + oy));
    u.order = { kind: attackMove ? 'attack_move' : 'move', x: tx, y: ty };
    setUnitPath(state, u, tx, ty);
  });
}

export function issueUnitHold(units: UnitInstance[]): void {
  for (const u of units) {
    u.order = { kind: 'hold' };
    u.path = [];
    u.stuckTimer = 0;
  }
}

export function issueAttackUnit(state: RtsState, units: UnitInstance[], targetId: string): void {
  const tgt = state.units.find((u) => u.id === targetId);
  if (!tgt) return;
  for (const u of units) {
    u.order = { kind: 'attack_unit', targetId };
    u.repathTimer = 0.45;
    setUnitPath(state, u, tgt.x, tgt.y);
  }
}

export function issueAttackBuilding(state: RtsState, units: UnitInstance[], buildingId: string): void {
  const tgt = state.buildings.find((b) => b.id === buildingId);
  if (!tgt) return;
  for (const u of units) {
    u.order = { kind: 'attack_building', targetId: buildingId, x: tgt.x, y: tgt.y };
    setUnitPath(state, u, tgt.x, tgt.y);
  }
}

export function issueSacrificeOrder(state: RtsState, units: UnitInstance[], pitId: string): void {
  const pit = state.buildings.find((b) => b.id === pitId && b.kind === 'blood_altar');
  if (!pit) return;
  for (const u of units) {
    u.order = { kind: 'sacrifice', targetId: pitId, x: pit.x, y: pit.y };
    setUnitPath(state, u, pit.x, pit.y);
  }
}

export function issueHarvestOrder(state: RtsState, units: UnitInstance[], nodeId: string): void {
  const node = state.resources.find((r) => r.id === nodeId && r.kind !== 'blood_pool');
  if (!node) return;
  for (const u of units) {
    if (u.role !== 'harvester') continue;
    u.harvestNodeId = node.id;
    u.order = { kind: 'harvest', targetId: node.id, x: node.x, y: node.y };
    setUnitPath(state, u, node.x, node.y);
  }
}

function assignNearestHarvest(state: RtsState, u: UnitInstance): void {
  let best: ResourceNode | null = null;
  let bestScore = Infinity;
  for (const r of state.resources) {
    if (r.kind === 'blood_pool' || r.amount <= 0) continue;
    const d = dist(u.x, u.y, r.x, r.y);
    const score = r.kind === 'corpse' ? d * 0.72 : d;
    if (score < bestScore) {
      bestScore = score;
      best = r;
    }
  }
  if (best) {
    u.harvestNodeId = best.id;
    u.order = { kind: 'harvest', targetId: best.id, x: best.x, y: best.y };
    setUnitPath(state, u, best.x, best.y);
  } else {
    u.order = { kind: 'idle' };
    u.path = [];
  }
}

function findNearestDropoff(state: RtsState, team: Team, x: number, y: number): BuildingInstance | null {
  let best: BuildingInstance | null = null;
  let bestD = Infinity;
  for (const b of state.buildings) {
    if (b.team !== team || b.hp <= 0) continue;
    if (b.kind !== 'altar' && b.kind !== 'blood_altar') continue;
    const d = distToBuilding(x, y, b);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}

// === POWER & PRODUCTION ===
export function recomputePower(state: RtsState): void {
  for (const team of ['player', 'enemy'] as Team[]) {
    const ts = state.teams[team];
    const wasLow = ts.lowPower;
    let produced = 0;
    let consumed = 0;

    for (const b of state.buildings) {
      if (b.team !== team || b.hp <= 0) continue;
      const def = BUILDING_DEFS[b.kind];
      if (def.powerDelta > 0) {
        produced += Math.round(def.powerDelta * (0.5 + 0.5 * (b.hp / b.maxHp)));
      } else if (def.powerDelta < 0) {
        consumed += Math.abs(def.powerDelta);
      }
    }

    for (const r of state.resources) {
      if (r.kind !== 'blood_pool') continue;
      const friendlyNear =
        state.units.some((u) => u.team === team && u.hp > 0 && dist(u.x, u.y, r.x, r.y) <= 145) ||
        state.buildings.some((b) => b.team === team && b.hp > 0 && dist(b.x, b.y, r.x, r.y) <= 155);
      const enemyNear =
        state.units.some((u) => u.team !== team && u.hp > 0 && dist(u.x, u.y, r.x, r.y) <= 145) ||
        state.buildings.some((b) => b.team !== team && b.hp > 0 && dist(b.x, b.y, r.x, r.y) <= 155);
      if (friendlyNear && !enemyNear) {
        produced += 22;
      }
    }

    ts.powerProduced = produced;
    ts.powerConsumed = consumed;
    ts.lowPower = consumed > produced;
    ts.superweapon.unlocked = teamHasBuilding(state, team, 'tech_lab');

    if (ts.lowPower && !wasLow) {
      pushSfx(state, 'low_power', team);
    }
  }
}

function advanceJob(
  ts: TeamState,
  job: { totalCost: number; paidCost: number; progress: number; buildTime: number },
  speedMul: number,
  dt: number
): boolean {
  const stepFrac = (dt * speedMul) / Math.max(0.1, job.buildTime);
  const remainFrac = Math.max(0, 1 - job.progress);
  const wantedFrac = Math.min(remainFrac, stepFrac);
  const costNeeded = wantedFrac * job.totalCost;

  if (costNeeded > 0 && ts.bones <= 0) {
    return false;
  }

  let actualFrac = wantedFrac;
  if (costNeeded > ts.bones) {
    actualFrac = wantedFrac * (ts.bones / costNeeded);
    job.paidCost += ts.bones;
    ts.bones = 0;
  } else {
    ts.bones -= costNeeded;
    job.paidCost += costNeeded;
  }

  job.progress = Math.min(1, job.progress + actualFrac);
  return job.progress >= 0.999;
}

function stepProduction(state: RtsState, dt: number): void {
  for (const team of ['player', 'enemy'] as Team[]) {
    const ts = state.teams[team];
    syncPrimaryBarracks(state, team);

    if (ts.overchargeTimer > 0) {
      ts.overchargeTimer = Math.max(0, ts.overchargeTimer - dt);
    }
    const powerMul = ts.lowPower ? 0.5 : 1.0;
    const overMul = ts.overchargeTimer > 0 ? 1.85 : 1.0;

    if (ts.buildingQueue && !ts.buildingQueue.readyToPlace) {
      if (!teamHasBuilding(state, team, 'altar')) {
        cancelBuildingJob(state, team);
      } else {
        const done = advanceJob(ts, ts.buildingQueue, powerMul * overMul, dt);
        if (done) {
          ts.buildingQueue.readyToPlace = true;
          pushSfx(state, 'build_ready', team);
        }
      }
    }

    if (ts.unitQueue) {
      if (!canTrainUnit(state, team, ts.unitQueue.itemId)) {
        cancelUnitJob(state, team);
      } else {
        const barracksCount = state.buildings.filter(
          (b) => b.team === team && b.kind === 'barracks' && b.hp > 0
        ).length;
        const multiBoost = 1 + Math.max(0, barracksCount - 1) * 0.35;
        const done = advanceJob(ts, ts.unitQueue, powerMul * overMul * multiBoost, dt);
        if (done) {
          const defId = ts.unitQueue.itemId;
          const def = UNIT_DEFS[defId];
          const primaryBarracks = ts.primaryBarracksId
            ? state.buildings.find((b) => b.id === ts.primaryBarracksId && b.team === team && b.hp > 0)
            : null;
          const spawner =
            (def.role !== 'harvester'
              ? primaryBarracks || state.buildings.find((b) => b.team === team && b.kind === 'barracks' && b.hp > 0)
              : null) ||
            state.buildings.find((b) => b.team === team && b.kind === 'altar' && b.hp > 0) ||
            state.buildings.find((b) => b.team === team && b.hp > 0);

          if (spawner) {
            const pt = findSpawnPointNear(state, spawner);
            const u = spawnUnit(state, team, defId, pt.x, pt.y);
            if (u) {
              if (u.role === 'harvester') {
                assignNearestHarvest(state, u);
              } else {
                issueUnitMove(state, [u], spawner.rallyX, spawner.rallyY, true);
              }
            }
          }
          ts.unitQueue = null;
          promoteUnitBacklog(state, team);
          pushSfx(state, 'build_ready', team);
        }
      }
    }

    if (ts.sigilQueue) {
      const sigilId = ts.sigilQueue.itemId as SigilUpgradeId;
      if (!teamHasBuilding(state, team, SIGIL_DEFS[sigilId].requires)) {
        ts.bones += Math.round(ts.sigilQueue.paidCost);
        ts.sigilQueue = null;
      } else {
        const done = advanceJob(ts, ts.sigilQueue, powerMul * overMul, dt);
        if (done) {
          ts.unlockedSigils[sigilId] = true;
          ts.sigilQueue = null;
          pushSfx(state, 'build_ready', team);
        }
      }
    }

    if (ts.superweapon.unlocked && !ts.lowPower) {
      ts.superweapon.charge = Math.min(ts.superweapon.cooldown, ts.superweapon.charge + dt);
    }

    for (const b of state.buildings) {
      if (b.team !== team || !b.repairing || b.hp <= 0) continue;
      if (b.hp >= b.maxHp) {
        b.repairing = false;
        continue;
      }
      const heal = 34 * dt;
      const cost = 10 * dt;
      if (ts.bones >= cost) {
        ts.bones -= cost;
        b.hp = Math.min(b.maxHp, b.hp + heal);
      }
    }
  }
}

// === DAMAGE & DEATH ===
function damageUnit(
  state: RtsState,
  target: UnitInstance,
  rawDamage: number,
  attackerTeam: Team,
  attackerUnit: UnitInstance | null,
  touchOfDeath: boolean
): void {
  if (target.hp <= 0 || target.invulnTimer > 0) return;
  let dmg = rawDamage;
  if (touchOfDeath) {
    dmg *= 1.3;
  }
  target.hp -= dmg;

  const tDef = UNIT_DEFS[target.defId];
  if (touchOfDeath && target.hp > 0 && tDef.role !== 'heavy' && target.hp / target.maxHp < 0.3) {
    target.hp = 0;
  }

  if (
    attackerUnit &&
    attackerUnit.hp > 0 &&
    UNIT_DEFS[attackerUnit.defId].range <= 45 &&
    state.teams[target.team].unlockedSigils.sharp_quills &&
    attackerUnit.invulnTimer <= 0
  ) {
    attackerUnit.hp -= 9;
    if (attackerUnit.hp <= 0) {
      onUnitKilled(state, attackerUnit, target.team);
    }
  }

  spawnFx(state, target.x, target.y, 'hit', 12, 0.22);
  if (target.hp <= 0) {
    onUnitKilled(state, target, attackerTeam);
  }
}

function onUnitKilled(state: RtsState, u: UnitInstance, killerTeam: Team): void {
  const def = UNIT_DEFS[u.defId];
  const ts = state.teams[u.team];
  ts.stats.unitsLost += 1;

  if (ts.unlockedSigils.unkillable && u.temporaryTimer === null) {
    ts.bones += Math.round(def.cost * 0.5);
  }

  if (u.temporaryTimer === null) {
    const undeadBonus = state.teams[killerTeam].faction === 'undead' ? 1.8 : 1.0;
    const boneYield = Math.max(25, Math.round(def.cost * 0.35 * undeadBonus));
    const { tx, ty } = worldToTile(u.x, u.y);
    if (state.resources.length < 75 && state.terrain[tileIdx(tx, ty)] === TERRAIN_GROUND) {
      addResource(state, 'corpse', tx, ty, boneYield);
    }
  }
  spawnFx(state, u.x, u.y, 'blood', 20, 0.45);
  pushSfx(state, 'death', u.team);
}

function damageBuilding(state: RtsState, b: BuildingInstance, dmg: number, attackerTeam: Team): void {
  if (b.hp <= 0) return;
  b.hp -= dmg;
  spawnFx(state, b.x + (Math.random() - 0.5) * 18, b.y + (Math.random() - 0.5) * 18, 'hit', 16, 0.25);
  if (b.hp <= 0) {
    state.teams[attackerTeam].stats.buildingsDestroyed += 1;
    spawnFx(state, b.x, b.y, 'explosion', 42, 0.65);
    pushSfx(state, 'death');

    if (b.kind !== 'wall') {
      const militia = FACTION_META[state.teams[b.team].faction].militiaId;
      spawnUnit(state, b.team, militia, b.x, b.y);
    }
    const { tx, ty } = worldToTile(b.x, b.y);
    addResource(state, 'corpse', tx, ty, 85);
  }
}

// === UNIT AI, MOVEMENT, COMBAT & TRAMPLE ===
function findEnemyUnitInRange(
  state: RtsState,
  team: Team,
  x: number,
  y: number,
  maxRange: number,
  canHitAir: boolean
): UnitInstance | null {
  let best: UnitInstance | null = null;
  let bestD = maxRange;
  for (const other of state.units) {
    if (other.team === team || other.hp <= 0) continue;
    if (UNIT_DEFS[other.defId].isAir && !canHitAir) continue;
    const d = dist(x, y, other.x, other.y);
    if (d < bestD) {
      bestD = d;
      best = other;
    }
  }
  return best;
}

function findEnemyBuildingInRange(
  state: RtsState,
  team: Team,
  x: number,
  y: number,
  maxRange: number
): BuildingInstance | null {
  let best: BuildingInstance | null = null;
  let bestD = maxRange;
  for (const b of state.buildings) {
    if (b.team === team || b.hp <= 0) continue;
    const d = distToBuilding(x, y, b);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}

function performAttack(
  state: RtsState,
  u: UnitInstance,
  tx: number,
  ty: number,
  targetUnit: UnitInstance | null,
  targetBld: BuildingInstance | null
): void {
  const def = UNIT_DEFS[u.defId];
  const ts = state.teams[u.team];
  let dmg = def.damage;
  if (def.isAir && ts.unlockedSigils.airborne) {
    dmg *= 1.25;
  }
  u.attackTimer = def.attackCooldown;
  u.facing = tx >= u.x ? 1 : -1;

  if (def.range > 48) {
    state.projectiles.push({
      id: allocId(state, 'proj'),
      team: u.team,
      x: u.x,
      y: u.y,
      targetX: tx,
      targetY: ty,
      targetId: targetUnit ? targetUnit.id : targetBld ? targetBld.id : null,
      speed: 330,
      damage: dmg,
      isAirTarget: Boolean(targetUnit && UNIT_DEFS[targetUnit.defId].isAir),
      color: u.team === 'player' ? '#f87171' : '#c084fc',
      touchOfDeath: ts.unlockedSigils.touch_of_death,
    });
  } else if (targetUnit) {
    damageUnit(state, targetUnit, dmg, u.team, u, ts.unlockedSigils.touch_of_death);
  } else if (targetBld) {
    damageBuilding(state, targetBld, dmg, u.team);
  }
  pushSfx(state, 'attack', u.team);
}

function repathForCurrentOrder(state: RtsState, u: UnitInstance): void {
  const ord = u.order;
  if (ord.kind === 'move' || ord.kind === 'attack_move') {
    if (ord.x !== undefined && ord.y !== undefined) {
      setUnitPath(state, u, ord.x, ord.y);
    }
  } else if (ord.kind === 'attack_unit' && ord.targetId) {
    const tgt = state.units.find((x) => x.id === ord.targetId && x.hp > 0);
    if (tgt) setUnitPath(state, u, tgt.x, tgt.y);
  } else if (ord.kind === 'attack_building' && ord.targetId) {
    const b = state.buildings.find((x) => x.id === ord.targetId && x.hp > 0);
    if (b) setUnitPath(state, u, b.x, b.y);
  } else if (ord.kind === 'sacrifice' && ord.targetId) {
    const pit = state.buildings.find((x) => x.id === ord.targetId && x.hp > 0);
    if (pit) setUnitPath(state, u, pit.x, pit.y);
  } else if (ord.kind === 'harvest' && ord.targetId) {
    const r = state.resources.find((x) => x.id === ord.targetId && x.amount > 0);
    if (r) setUnitPath(state, u, r.x, r.y);
  } else if (ord.kind === 'return_cargo' && ord.targetId) {
    const drop = state.buildings.find((x) => x.id === ord.targetId && x.hp > 0);
    if (drop) setUnitPath(state, u, drop.x, drop.y);
  }
}

function stepUnits(state: RtsState, dt: number): void {
  for (const u of state.units) {
    if (u.hp <= 0) continue;
    const def = UNIT_DEFS[u.defId];
    const ts = state.teams[u.team];

    if (u.attackTimer > 0) u.attackTimer = Math.max(0, u.attackTimer - dt);
    if (u.invulnTimer > 0) u.invulnTimer = Math.max(0, u.invulnTimer - dt);
    if (u.speedBuffTimer > 0) u.speedBuffTimer = Math.max(0, u.speedBuffTimer - dt);
    if (u.repathTimer > 0) u.repathTimer = Math.max(0, u.repathTimer - dt);

    if (u.temporaryTimer !== null) {
      u.temporaryTimer -= dt;
      if (u.temporaryTimer <= 0) {
        u.hp = 0;
        spawnFx(state, u.x, u.y, 'bone', 14, 0.35);
        continue;
      }
    }

    // Recompute stale paths whenever buildings/walls changed the grid
    if (!def.isAir && u.pathVersion !== state.pathVersion && u.order.kind !== 'idle' && u.order.kind !== 'hold') {
      repathForCurrentOrder(state, u);
    }

    // Auto-resume idle harvesters (unless player explicitly set Hold)
    if (u.role === 'harvester' && u.order.kind === 'idle' && u.repathTimer <= 0) {
      u.repathTimer = 1.0;
      if (u.cargo > 1) {
        const drop = findNearestDropoff(state, u.team, u.x, u.y);
        if (drop) {
          u.order = { kind: 'return_cargo', targetId: drop.id, x: drop.x, y: drop.y };
          setUnitPath(state, u, drop.x, drop.y);
        }
      } else {
        assignNearestHarvest(state, u);
      }
    }

    let moveTarget: { x: number; y: number } | null = null;
    let inMeleeEngage = false;

    // 1. Sacrifice Pit run (AABB edge check so every side/corner works)
    if (u.order.kind === 'sacrifice') {
      const pit = state.buildings.find((b) => b.id === u.order.targetId && b.team === u.team && b.hp > 0);
      if (!pit) {
        u.order = { kind: 'idle' };
        u.path = [];
      } else if (distToBuilding(u.x, u.y, pit) <= def.radius + 18) {
        const gain = Math.max(60, Math.round(def.cost * 1.4));
        ts.bones += gain;
        ts.overchargeTimer = Math.max(ts.overchargeTimer, 10);
        ts.stats.sacrifices += 1;
        u.hp = 0;
        spawnFx(state, pit.x, pit.y, 'sacrifice', 42, 0.7);
        pushSfx(state, 'sacrifice', u.team);
        continue;
      } else {
        moveTarget = u.path.length > 0 ? u.path[0] : { x: pit.x, y: pit.y };
      }
    }
    // 2. Harvester loop
    else if (u.role === 'harvester' && (u.order.kind === 'harvest' || u.order.kind === 'return_cargo')) {
      const cap = def.carryCapacity || 85;
      if (u.order.kind === 'harvest') {
        let node = state.resources.find((r) => r.id === u.order.targetId && r.amount > 0);
        if (!node) {
          assignNearestHarvest(state, u);
          node = state.resources.find((r) => r.id === u.order.targetId && r.amount > 0);
        }
        if (node) {
          if (dist(u.x, u.y, node.x, node.y) <= 36) {
            const rate = node.kind === 'corpse' ? 46 : 26;
            const take = Math.min(node.amount, cap - u.cargo, rate * dt);
            node.amount -= take;
            u.cargo += take;
            if (u.cargo >= cap - 0.5 || node.amount <= 0.5) {
              const drop = findNearestDropoff(state, u.team, u.x, u.y);
              if (drop) {
                u.order = { kind: 'return_cargo', targetId: drop.id, x: drop.x, y: drop.y };
                setUnitPath(state, u, drop.x, drop.y);
              }
            }
          } else {
            moveTarget = u.path.length > 0 ? u.path[0] : { x: node.x, y: node.y };
          }
        }
      } else {
        const drop =
          state.buildings.find((b) => b.id === u.order.targetId && b.team === u.team && b.hp > 0) ||
          findNearestDropoff(state, u.team, u.x, u.y);
        if (!drop) {
          u.order = { kind: 'idle' };
          u.path = [];
        } else if (distToBuilding(u.x, u.y, drop) <= def.radius + 20) {
          const delivered = Math.round(u.cargo);
          ts.bones += delivered;
          ts.stats.bonesHarvested += delivered;
          u.cargo = 0;
          spawnFx(state, drop.x, drop.y - 12, 'bone', 18, 0.35);
          if (u.harvestNodeId && state.resources.some((r) => r.id === u.harvestNodeId && r.amount > 0)) {
            const node = state.resources.find((r) => r.id === u.harvestNodeId)!;
            u.order = { kind: 'harvest', targetId: node.id, x: node.x, y: node.y };
            setUnitPath(state, u, node.x, node.y);
          } else {
            assignNearestHarvest(state, u);
          }
        } else {
          moveTarget = u.path.length > 0 ? u.path[0] : { x: drop.x, y: drop.y };
        }
      }
    }
    // 3. Direct Attack Unit (uses BFS chase around water/buildings)
    else if (u.order.kind === 'attack_unit') {
      const tgt = state.units.find((x) => x.id === u.order.targetId && x.hp > 0);
      if (!tgt || (UNIT_DEFS[tgt.defId].isAir && !def.canHitAir)) {
        u.order = { kind: 'idle' };
        u.path = [];
      } else {
        const d = dist(u.x, u.y, tgt.x, tgt.y);
        if (d <= def.range + UNIT_DEFS[tgt.defId].radius + 2) {
          inMeleeEngage = def.range <= 48;
          if (u.attackTimer <= 0) {
            performAttack(state, u, tgt.x, tgt.y, tgt, null);
          }
        } else {
          if (!def.isAir && d > 84 && u.repathTimer <= 0) {
            setUnitPath(state, u, tgt.x, tgt.y);
            u.repathTimer = 0.5;
          }
          moveTarget = !def.isAir && u.path.length > 0 && d > 68 ? u.path[0] : { x: tgt.x, y: tgt.y };
        }
      }
    }
    // 4. Direct Attack Building (uses AABB edge distance)
    else if (u.order.kind === 'attack_building') {
      const tgt = state.buildings.find((b) => b.id === u.order.targetId && b.hp > 0);
      if (!tgt) {
        u.order = { kind: 'idle' };
        u.path = [];
      } else {
        const edgeD = distToBuilding(u.x, u.y, tgt);
        if (edgeD <= def.range + def.radius + 4) {
          inMeleeEngage = def.range <= 48;
          if (u.attackTimer <= 0) {
            performAttack(state, u, tgt.x, tgt.y, null, tgt);
          }
        } else {
          moveTarget = u.path.length > 0 ? u.path[0] : { x: tgt.x, y: tgt.y };
        }
      }
    }
    // 5. Move / Attack-Move / Idle / Hold
    else {
      const aggroRadius = u.order.kind === 'hold' ? def.range + 16 : Math.max(def.range + 60, 175);
      let engaged = false;

      if (u.role !== 'harvester' && u.order.kind !== 'move') {
        const enemyU = findEnemyUnitInRange(state, u.team, u.x, u.y, aggroRadius, def.canHitAir);
        if (enemyU) {
          const d = dist(u.x, u.y, enemyU.x, enemyU.y);
          if (d <= def.range + UNIT_DEFS[enemyU.defId].radius + 2) {
            inMeleeEngage = def.range <= 48;
            if (u.attackTimer <= 0) performAttack(state, u, enemyU.x, enemyU.y, enemyU, null);
            engaged = true;
          } else if (u.order.kind !== 'hold') {
            moveTarget = { x: enemyU.x, y: enemyU.y };
            engaged = true;
          }
        } else {
          const enemyB = findEnemyBuildingInRange(state, u.team, u.x, u.y, aggroRadius);
          if (enemyB) {
            if (distToBuilding(u.x, u.y, enemyB) <= def.range + def.radius + 4) {
              inMeleeEngage = def.range <= 48;
              if (u.attackTimer <= 0) performAttack(state, u, enemyB.x, enemyB.y, null, enemyB);
              engaged = true;
            } else if (u.order.kind !== 'hold') {
              moveTarget = { x: enemyB.x, y: enemyB.y };
              engaged = true;
            }
          }
        }
      }

      if (!engaged && (u.order.kind === 'move' || u.order.kind === 'attack_move')) {
        if (u.path.length > 0) {
          moveTarget = u.path[0];
        } else if (u.order.x !== undefined && u.order.y !== undefined) {
          if (dist(u.x, u.y, u.order.x, u.order.y) > 16) {
            moveTarget = { x: u.order.x, y: u.order.y };
          } else {
            u.order = { kind: 'idle' };
          }
        }
      }
    }

    // Steering + Boid separation
    let vx = 0;
    let vy = 0;
    let spd = def.speed;
    if (ts.unlockedSigils.airborne) {
      spd *= def.isAir ? 1.25 : 1.18;
    }
    if (u.speedBuffTimer > 0) spd *= 1.45;

    if (moveTarget) {
      const dx = moveTarget.x - u.x;
      const dy = moveTarget.y - u.y;
      const d = Math.hypot(dx, dy);
      if (d <= 14 && u.path.length > 0) {
        u.path.shift();
      } else if (d > 1) {
        vx = (dx / d) * spd;
        vy = (dy / d) * spd;
        u.facing = dx >= 0 ? 1 : -1;
      }
    }

    let sepX = 0;
    let sepY = 0;
    const sepStrength = inMeleeEngage ? 32 : 70;
    for (const other of state.units) {
      if (other.id === u.id || other.hp <= 0) continue;
      const oDef = UNIT_DEFS[other.defId];
      if (oDef.isAir !== def.isAir) continue;

      const dx = u.x - other.x;
      const dy = u.y - other.y;
      const d = Math.hypot(dx, dy);

      // Red Alert Heavy Trample
      if (
        def.canCrush &&
        oDef.crushable &&
        other.team !== u.team &&
        other.invulnTimer <= 0 &&
        d < def.radius + oDef.radius - 1 &&
        (Math.abs(vx) > 5 || Math.abs(vy) > 5)
      ) {
        other.hp = 0;
        onUnitKilled(state, other, u.team);
        spawnFx(state, other.x, other.y, 'crush', 24, 0.5);
        pushSfx(state, 'crush');
        continue;
      }

      const minDist = def.radius + oDef.radius + 2;
      if (d > 0.01 && d < minDist) {
        const push = ((minDist - d) / minDist) * sepStrength;
        sepX += (dx / d) * push;
        sepY += (dy / d) * push;
      }
    }

    u.vx = vx + sepX;
    u.vy = vy + sepY;

    const nx = Math.max(RTS_TILE_SIZE, Math.min((RTS_MAP_COLS - 1) * RTS_TILE_SIZE, u.x + u.vx * dt));
    const ny = Math.max(RTS_TILE_SIZE, Math.min((RTS_MAP_ROWS - 1) * RTS_TILE_SIZE, u.y + u.vy * dt));

    if (def.isAir) {
      u.x = nx;
      u.y = ny;
    } else {
      const curT = worldToTile(u.x, u.y);
      const nextTx = worldToTile(nx, u.y);
      const nextTy = worldToTile(u.x, ny);
      if (state.blocked[tileIdx(nextTx.tx, curT.ty)] === 0) u.x = nx;
      if (state.blocked[tileIdx(curT.tx, nextTy.ty)] === 0) u.y = ny;
    }

    // Stuck detection & automatic recovery
    if (moveTarget && !def.isAir) {
      const moved = dist(u.x, u.y, u.lastX, u.lastY);
      if (moved < spd * dt * 0.22) {
        u.stuckTimer += dt;
        if (u.stuckTimer >= 0.7) {
          if (
            (u.order.kind === 'move' || u.order.kind === 'attack_move') &&
            u.order.x !== undefined &&
            u.order.y !== undefined &&
            dist(u.x, u.y, u.order.x, u.order.y) <= 64
          ) {
            u.order = { kind: 'idle' };
            u.path = [];
            u.stuckTimer = 0;
          } else {
            repathForCurrentOrder(state, u);
          }
        }
      } else {
        u.stuckTimer = Math.max(0, u.stuckTimer - dt * 2);
      }
    } else {
      u.stuckTimer = 0;
    }
    u.lastX = u.x;
    u.lastY = u.y;
  }

  state.units = state.units.filter((u) => u.hp > 0);
  state.resources = state.resources.filter((r) => r.kind === 'blood_pool' || r.amount > 0.5);
}

function stepTurrets(state: RtsState, dt: number): void {
  let bldDestroyed = false;
  for (const b of state.buildings) {
    if (b.hp <= 0) {
      bldDestroyed = true;
      continue;
    }
    const def = BUILDING_DEFS[b.kind];
    if (!def.attackRange || !def.attackDamage || !def.attackCooldown) continue;
    if (state.teams[b.team].lowPower) continue;

    if (b.attackTimer > 0) {
      b.attackTimer = Math.max(0, b.attackTimer - dt);
      continue;
    }

    const tgt = findEnemyUnitInRange(state, b.team, b.x, b.y, def.attackRange, Boolean(def.canHitAir));
    if (tgt) {
      b.attackTimer = def.attackCooldown;
      state.projectiles.push({
        id: allocId(state, 'proj'),
        team: b.team,
        x: b.x,
        y: b.y - 10,
        targetX: tgt.x,
        targetY: tgt.y,
        targetId: tgt.id,
        speed: 400,
        damage: def.attackDamage,
        isAirTarget: UNIT_DEFS[tgt.defId].isAir,
        color: b.team === 'player' ? '#fbbf24' : '#e879f9',
        touchOfDeath: state.teams[b.team].unlockedSigils.touch_of_death,
      });
      pushSfx(state, 'attack', b.team);
    }
  }

  if (bldDestroyed || state.buildings.some((b) => b.hp <= 0)) {
    state.buildings = state.buildings.filter((b) => b.hp > 0);
    syncPrimaryBarracks(state, 'player');
    syncPrimaryBarracks(state, 'enemy');
    rebuildBlockedGrid(state);
    recomputePower(state);
  }
}

function stepProjectilesAndFx(state: RtsState, dt: number): void {
  const nextProj = [];
  for (const p of state.projectiles) {
    if (p.targetId) {
      const u = state.units.find((x) => x.id === p.targetId && x.hp > 0);
      if (u) {
        p.targetX = u.x;
        p.targetY = u.y;
      } else {
        const b = state.buildings.find((x) => x.id === p.targetId && x.hp > 0);
        if (b) {
          p.targetX = b.x;
          p.targetY = b.y;
        }
      }
    }
    const dx = p.targetX - p.x;
    const dy = p.targetY - p.y;
    const d = Math.hypot(dx, dy);
    const step = p.speed * dt;
    if (d <= step + 8) {
      const u = p.targetId ? state.units.find((x) => x.id === p.targetId && x.hp > 0) : null;
      if (u) {
        damageUnit(state, u, p.damage, p.team, null, p.touchOfDeath);
      } else {
        const b = p.targetId ? state.buildings.find((x) => x.id === p.targetId && x.hp > 0) : null;
        if (b) damageBuilding(state, b, p.damage, p.team);
      }
    } else {
      p.x += (dx / d) * step;
      p.y += (dy / d) * step;
      nextProj.push(p);
    }
  }
  state.projectiles = nextProj;

  for (const f of state.fx) {
    f.age += dt;
  }
  state.fx = state.fx.filter((f) => f.age < f.duration);
}

// === FOG OF WAR ===
export function updateFogOfWar(state: RtsState): void {
  const total = state.mapCols * state.mapRows;
  for (let i = 0; i < total; i++) {
    if (state.fog[i] === FOG_VISIBLE) {
      state.fog[i] = FOG_EXPLORED;
    }
  }

  const revealCircle = (wx: number, wy: number, radiusTiles: number) => {
    const { tx, ty } = worldToTile(wx, wy);
    const r2 = radiusTiles * radiusTiles;
    const rCeil = Math.ceil(radiusTiles);
    for (let dy = -rCeil; dy <= rCeil; dy++) {
      for (let dx = -rCeil; dx <= rCeil; dx++) {
        if (dx * dx + dy * dy > r2) continue;
        const nx = tx + dx;
        const ny = ty + dy;
        if (inBounds(nx, ny)) {
          state.fog[tileIdx(nx, ny)] = FOG_VISIBLE;
        }
      }
    }
  };

  for (const b of state.buildings) {
    if (b.team !== 'player' || b.hp <= 0) continue;
    revealCircle(b.x, b.y, BUILDING_DEFS[b.kind].sight);
  }
  for (const u of state.units) {
    if (u.team !== 'player' || u.hp <= 0) continue;
    revealCircle(u.x, u.y, UNIT_DEFS[u.defId].sight);
  }
}

// === SKIRMISH AI ===
function findAiPlacement(state: RtsState, kind: BuildingKind): { tx: number; ty: number } | null {
  const altar = state.buildings.find((b) => b.team === 'enemy' && b.kind === 'altar');
  if (!altar) return null;
  for (let r = 3; r <= 8; r++) {
    for (let attempt = 0; attempt < 20; attempt++) {
      const ang = Math.random() * Math.PI * 2;
      const tx = Math.round(altar.tileX + Math.cos(ang) * r);
      const ty = Math.round(altar.tileY + Math.sin(ang) * r);
      if (canPlaceBuilding(state, 'enemy', kind, tx, ty)) {
        return { tx, ty };
      }
    }
  }
  return null;
}

function stepSkirmishAi(state: RtsState, dt: number): void {
  const ai = state.ai;
  const ts = state.teams.enemy;
  ai.decisionTimer -= dt;
  ai.waveTimer -= dt;

  if (ts.buildingQueue && ts.buildingQueue.readyToPlace) {
    const kind = ts.buildingQueue.itemId as BuildingKind;
    const spot = findAiPlacement(state, kind);
    if (spot) {
      placeReadyBuilding(state, 'enemy', spot.tx, spot.ty);
    } else {
      cancelBuildingJob(state, 'enemy');
    }
  }

  if (ai.decisionTimer > 0) return;
  ai.decisionTimer = 1.6;

  const enemyAltar = state.buildings.find((b) => b.team === 'enemy' && b.kind === 'altar');
  if (!enemyAltar) return;

  const myUnits = state.units.filter((u) => u.team === 'enemy');
  const myHarvesters = myUnits.filter((u) => u.role === 'harvester');
  const myArmy = myUnits.filter((u) => u.role !== 'harvester');

  for (const h of myHarvesters) {
    if (h.order.kind === 'idle') assignNearestHarvest(state, h);
  }

  const threat = state.units.find(
    (u) => u.team === 'player' && dist(u.x, u.y, enemyAltar.x, enemyAltar.y) < 340
  );
  if (threat) {
    ai.phase = 'DEFEND_BASE';
    const defenders = myArmy.filter(
      (u) => u.order.kind === 'idle' || dist(u.x, u.y, enemyAltar.x, enemyAltar.y) < 420
    );
    if (defenders.length > 0) {
      issueUnitMove(state, defenders, threat.x, threat.y, true);
    }
  }

  if (!ts.buildingQueue) {
    const hasBarracks = teamHasBuilding(state, 'enemy', 'barracks');
    const hasArmory = teamHasBuilding(state, 'enemy', 'armory');
    const hasTech = teamHasBuilding(state, 'enemy', 'tech_lab');
    const turretCount = state.buildings.filter((b) => b.team === 'enemy' && b.kind === 'turret').length;

    if (ts.lowPower || ts.powerProduced - ts.powerConsumed < 15) {
      startBuildingJob(state, 'enemy', 'blood_altar');
    } else if (!hasBarracks) {
      startBuildingJob(state, 'enemy', 'barracks');
    } else if (turretCount < 2 && state.elapsed > 28) {
      startBuildingJob(state, 'enemy', 'turret');
    } else if (!hasArmory && state.elapsed > 40) {
      startBuildingJob(state, 'enemy', 'armory');
      ai.phase = 'TECH_UP';
    } else if (!hasTech && state.elapsed > 95) {
      startBuildingJob(state, 'enemy', 'tech_lab');
    }
  }

  if (!ts.sigilQueue && ts.bones > 360) {
    if (canResearchSigil(state, 'enemy', 'touch_of_death')) {
      startSigilJob(state, 'enemy', 'touch_of_death');
    } else if (canResearchSigil(state, 'enemy', 'sharp_quills')) {
      startSigilJob(state, 'enemy', 'sharp_quills');
    }
  }

  if (!ts.unitQueue) {
    const meta = FACTION_META[ts.faction];
    const roster = FACTION_ROSTER[ts.faction];
    if (myHarvesters.length < 2) {
      startUnitJob(state, 'enemy', meta.harvesterId);
    } else {
      const trainable = roster.filter(
        (id) => UNIT_DEFS[id].role !== 'harvester' && canTrainUnit(state, 'enemy', id)
      );
      if (trainable.length > 0) {
        const pick =
          Math.random() < 0.55
            ? trainable[trainable.length - 1]
            : trainable[Math.floor(Math.random() * trainable.length)];
        startUnitJob(state, 'enemy', pick);
      }
    }
  }

  if (ts.superweapon.unlocked && ts.superweapon.charge >= ts.superweapon.cooldown && !ts.lowPower) {
    const playerAltar = state.buildings.find((b) => b.team === 'player' && b.kind === 'altar');
    if (playerAltar) {
      const targetPos =
        ts.superweapon.id === 'blood_frenzy' && myArmy.length > 0
          ? { x: myArmy[0].x, y: myArmy[0].y }
          : { x: playerAltar.x, y: playerAltar.y };
      fireSuperweapon(state, 'enemy', targetPos.x, targetPos.y);
    }
  }

  if (ai.waveTimer <= 0 && myArmy.length >= 4 && !threat) {
    const playerTarget =
      state.buildings.find((b) => b.team === 'player' && b.kind === 'altar') ||
      state.buildings.find((b) => b.team === 'player');
    if (playerTarget) {
      ai.phase = 'ATTACK_MOVE';
      issueUnitMove(state, myArmy, playerTarget.x, playerTarget.y, true);
      ai.waveTimer = Math.max(22, 38 - state.elapsed * 0.04);
    }
  }
}

// === MAIN FIXED-TIMESTEP ENTRY ===
export function stepRts(state: RtsState, dt: number): void {
  if (state.paused || state.winner) return;

  state.tick += 1;
  state.elapsed += dt;

  if (state.tick % 10 === 0) {
    recomputePower(state);
  }

  stepProduction(state, dt);
  stepUnits(state, dt);
  stepTurrets(state, dt);
  stepProjectilesAndFx(state, dt);
  stepSkirmishAi(state, dt);

  if (state.tick % 4 === 0) {
    updateFogOfWar(state);
  }

  const playerAlive = state.buildings.some((b) => b.team === 'player' && b.kind !== 'wall');
  const enemyAlive = state.buildings.some((b) => b.team === 'enemy' && b.kind !== 'wall');
  if (!enemyAlive) {
    state.winner = 'player';
    pushSfx(state, 'victory');
  } else if (!playerAlive) {
    state.winner = 'enemy';
    pushSfx(state, 'defeat');
  }
}
