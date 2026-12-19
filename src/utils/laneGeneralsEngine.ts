import {
  CATEGORY_META,
  createDefaultGenerals,
  GENERAL_MODS,
  GENERAL_RANK_COSTS,
  getRpsDamageMultiplier,
  getRpsRelation,
  LANE_IDS,
  LANE_LABELS,
  LANE_PADS,
  LANE_WAYPOINTS,
  NEXUS_POS,
  STRUCTURE_SPECS,
} from '../data/laneGeneralsData';
import {
  CombatCategory,
  GeneralCard,
  GeneralModId,
  INTEL_DELAY_SEC,
  LaneFx,
  LaneGameState,
  LaneId,
  LaneSfxEvent,
  LaneStructure,
  LaneUnit,
  LANING_DURATION,
  PLANNING_DURATION,
  Team,
  TeamLaneState,
} from './laneGeneralsTypes';

function allocId(st: LaneGameState, prefix: string): string {
  st.nextId += 1;
  return `${prefix}_${st.nextId}`;
}

function pushSfx(st: LaneGameState, ev: LaneSfxEvent, team?: Team): void {
  if (team && team !== 'player') return;
  if (st.pendingSfx.length < 16 && !st.pendingSfx.includes(ev)) {
    st.pendingSfx.push(ev);
  }
}

function pushLog(
  st: LaneGameState,
  text: string,
  tone: 'intel' | 'phase' | 'infra' | 'warn' = 'intel'
): void {
  st.intelLog.unshift({
    id: allocId(st, 'log'),
    time: st.elapsed,
    text,
    tone,
  });
  if (st.intelLog.length > 24) st.intelLog.length = 24;
}

function spawnFx(
  st: LaneGameState,
  x: number,
  y: number,
  kind: LaneFx['kind'],
  radius = 18,
  duration = 0.42
): void {
  st.fx.push({
    id: allocId(st, 'fx'),
    x,
    y,
    kind,
    age: 0,
    duration,
    radius,
  });
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

function getLanePath(lane: LaneId, team: Team): Array<{ x: number; y: number }> {
  const pts = LANE_WAYPOINTS[lane];
  return team === 'player' ? pts : [...pts].reverse();
}

function createTeamLaneState(team: Team, enemyGenerals: Record<string, GeneralCard>): TeamLaneState {
  const generals = createDefaultGenerals(team);
  const p = team === 'player' ? 'p' : 'e';
  const ep = team === 'player' ? 'e' : 'p';
  const enemyIds = Object.keys(enemyGenerals);
  const eTop = enemyIds.find((id) => id === `${ep}_defense`) || `${ep}_defense`;
  const eMid = enemyIds.find((id) => id === `${ep}_attack`) || `${ep}_attack`;
  const eBot = enemyIds.find((id) => id === `${ep}_rush`) || `${ep}_rush`;

  return {
    team,
    resources: 120,
    generals,
    lanes:
      team === 'player'
        ? { top: `${p}_rush`, mid: `${p}_defense`, bot: `${p}_attack` }
        : { top: `${p}_defense`, mid: `${p}_attack`, bot: `${p}_rush` },
    infraGeneralId: `${p}_infra`,
    infraLane: null,
    infraProgress: { top: 0, mid: 0, bot: 0 },
    waveTimers: { top: 1.5, mid: 2.0, bot: 2.5 },
    swapsUsedThisPhase: 0,
    infraChangesUsedThisPhase: 0,
    perceivedEnemyLanes:
      team === 'player'
        ? { top: eTop, mid: eMid, bot: eBot }
        : { top: `${ep}_rush`, mid: `${ep}_defense`, bot: `${ep}_attack` },
    perceivedEnemyInfra: null,
    stats: {
      unitsSpawned: 0,
      unitsTaxedForInfra: 0,
      structuresBuilt: 0,
      resourcesEarned: 0,
      swapsMade: 0,
    },
  };
}

export function createInitialLaneState(): LaneGameState {
  const enemyGens = createDefaultGenerals('enemy');
  const playerGens = createDefaultGenerals('player');

  const playerTeam = createTeamLaneState('player', enemyGens);
  const enemyTeam = createTeamLaneState('enemy', playerGens);
  playerTeam.generals = playerGens;
  enemyTeam.generals = enemyGens;

  const st: LaneGameState = {
    tick: 0,
    elapsed: 0,
    paused: false,
    gameSpeed: 0.75,
    winner: null,
    round: 1,
    phase: 'PLANNING',
    phaseTimer: PLANNING_DURATION,
    nexuses: {
      player: {
        team: 'player',
        x: NEXUS_POS.player.x,
        y: NEXUS_POS.player.y,
        hp: 2200,
        maxHp: 2200,
        attackTimer: 0,
      },
      enemy: {
        team: 'enemy',
        x: NEXUS_POS.enemy.x,
        y: NEXUS_POS.enemy.y,
        hp: 2200,
        maxHp: 2200,
        attackTimer: 0,
      },
    },
    teams: {
      player: playerTeam,
      enemy: enemyTeam,
    },
    structures: [],
    units: [],
    projectiles: [],
    fx: [],
    delayedIntel: [],
    intelLog: [
      {
        id: 'log_0',
        time: 0,
        text: 'Round 1 Planning (15s): Swap Generals freely & pick 1 Infrastructure lane (or none).',
        tone: 'phase',
      },
    ],
    aiTimer: 2.2,
    aiRandomSwapAt: 15,
    aiPendingReaction: false,
    aiCounterDuration: { top: 0, mid: 0, bot: 0 },
    nextId: 10,
    pendingSfx: [],
  };

  return st;
}

export function getGeneralEffectiveStats(card: GeneralCard) {
  const rankMul = 1 + (card.rank - 1) * 0.24;
  const hasBloodlust = card.mods.includes('bloodlust');
  const hasArmored = card.mods.includes('armored');
  const hasSprinter = card.mods.includes('sprinter');
  const hasBonedigger = card.mods.includes('bonedigger');
  const hasDambuilder = card.mods.includes('dambuilder');

  return {
    hp: Math.round(card.unitHp * rankMul * (hasArmored ? 1.25 : 1)),
    damage: Math.round(card.unitDamage * rankMul * (hasBloodlust ? 1.22 : 1)),
    speed: Math.round(card.unitSpeed * (hasSprinter ? 1.24 : 1)),
    waveCount: card.baseWaveCount + (card.rank === 3 ? 1 : 0),
    resourcePerSec: card.resourcePerSec + (card.rank - 1) * 2 + (hasBonedigger ? 4 : 0),
    buildSpeedMul: (1 + (card.rank - 1) * 0.25) * (hasDambuilder ? 1.35 : 1),
    turretSpeedMul: hasDambuilder ? 1.2 : 1,
    structureHpMul: hasArmored ? 1.25 : 1,
    turretDmgMul: hasBloodlust ? 1.22 : 1,
  };
}

// === PLAYER & AI COMMANDS ===
export function swapGenerals(
  st: LaneGameState,
  team: Team,
  laneA: LaneId,
  laneB: LaneId
): boolean {
  if (laneA === laneB || st.winner) return false;
  const ts = st.teams[team];
  if (st.phase === 'LANING' && ts.swapsUsedThisPhase >= 1) return false;

  const tmp = ts.lanes[laneA];
  ts.lanes[laneA] = ts.lanes[laneB];
  ts.lanes[laneB] = tmp;
  ts.stats.swapsMade += 1;

  if (st.phase === 'LANING') {
    ts.swapsUsedThisPhase += 1;
    const other: Team = team === 'player' ? 'enemy' : 'player';
    const catA = CATEGORY_META[ts.generals[ts.lanes[laneA]].category].label;
    const catB = CATEGORY_META[ts.generals[ts.lanes[laneB]].category].label;
    st.delayedIntel.push({
      id: allocId(st, 'intel'),
      forTeam: other,
      sourceTeam: team,
      createdAt: st.elapsed,
      revealAt: st.elapsed + INTEL_DELAY_SEC,
      kind: 'swap',
      laneA,
      laneB,
      snapshotLanes: { ...ts.lanes },
      snapshotInfra: ts.infraLane,
      message: `INTEL (10s delay): Enemy swapped ${LANE_LABELS[laneA]} (${catA}) ? ${LANE_LABELS[laneB]} (${catB}).`,
    });
  }

  pushSfx(st, 'swap', team);
  return true;
}

export function setInfraLane(
  st: LaneGameState,
  team: Team,
  lane: LaneId | null
): boolean {
  if (st.winner) return false;
  const ts = st.teams[team];
  if (ts.infraLane === lane) return false;
  if (st.phase === 'LANING' && ts.infraChangesUsedThisPhase >= 1) return false;

  ts.infraLane = lane;

  if (st.phase === 'LANING') {
    ts.infraChangesUsedThisPhase += 1;
    const other: Team = team === 'player' ? 'enemy' : 'player';
    st.delayedIntel.push({
      id: allocId(st, 'intel'),
      forTeam: other,
      sourceTeam: team,
      createdAt: st.elapsed,
      revealAt: st.elapsed + INTEL_DELAY_SEC,
      kind: 'infra',
      infraLane: lane,
      snapshotLanes: { ...ts.lanes },
      snapshotInfra: ts.infraLane,
      message: lane
        ? `INTEL (10s delay): Enemy redirected Infrastructure to ${LANE_LABELS[lane]} lane.`
        : 'INTEL (10s delay): Enemy pulled Infrastructure off all lanes.',
    });
  }

  pushSfx(st, 'infra', team);
  return true;
}

export function upgradeGeneral(
  st: LaneGameState,
  team: Team,
  generalId: string
): boolean {
  if (st.winner) return false;
  const ts = st.teams[team];
  const card = ts.generals[generalId];
  if (!card || card.rank >= 3) return false;
  const cost = GENERAL_RANK_COSTS[card.rank as 1 | 2];
  if (ts.resources < cost) return false;
  ts.resources -= cost;
  card.rank = (card.rank + 1) as 2 | 3;
  pushSfx(st, 'upgrade', team);
  if (team === 'player') {
    pushLog(st, `${card.name} promoted to Rank ${card.rank}.`, 'infra');
  }
  return true;
}

export function setGeneralMod(
  st: LaneGameState,
  team: Team,
  generalId: string,
  slot: 0 | 1,
  modId: GeneralModId,
  freeInPlanning = false
): boolean {
  if (st.winner) return false;
  const ts = st.teams[team];
  const card = ts.generals[generalId];
  if (!card) return false;
  if (card.mods[slot] === modId) return false;
  const otherSlot: 0 | 1 = slot === 0 ? 1 : 0;
  if (card.mods[otherSlot] === modId) return false;

  const modDef = GENERAL_MODS[modId];
  const cost = freeInPlanning && st.phase === 'PLANNING' && st.round === 1 ? 0 : modDef.cost;
  if (ts.resources < cost) return false;
  ts.resources -= cost;
  card.mods[slot] = modId;
  pushSfx(st, 'upgrade', team);
  return true;
}

export function skipPlanningPhase(st: LaneGameState): void {
  if (st.phase !== 'PLANNING' || st.winner) return;
  runAiPlanningChoices(st);
  enterLaningPhase(st);
}

// === PHASE TRANSITIONS ===
function enterLaningPhase(st: LaneGameState): void {
  st.phase = 'LANING';
  st.phaseTimer = LANING_DURATION;

  for (const team of ['player', 'enemy'] as Team[]) {
    const ts = st.teams[team];
    ts.swapsUsedThisPhase = 0;
    ts.infraChangesUsedThisPhase = 0;
    ts.waveTimers = { top: 0.6, mid: 1.0, bot: 1.4 };
  }

  // Simultaneous reveal of Planning commitments at Laning bell
  st.teams.player.perceivedEnemyLanes = { ...st.teams.enemy.lanes };
  st.teams.player.perceivedEnemyInfra = st.teams.enemy.infraLane;
  st.teams.enemy.perceivedEnemyLanes = { ...st.teams.player.lanes };
  st.teams.enemy.perceivedEnemyInfra = st.teams.player.infraLane;
  st.delayedIntel = [];
  st.aiRandomSwapAt = 10 + Math.random() * 20;
  st.aiPendingReaction = false;
  st.aiCounterDuration = { top: 0, mid: 0, bot: 0 };
  st.aiTimer = 1.2;

  const eLanes = st.teams.enemy.lanes;
  const eGens = st.teams.enemy.generals;
  const eInf = st.teams.enemy.infraLane;
  pushLog(
    st,
    `Round ${st.round} LANING (45s): Enemy opens TOP ${CATEGORY_META[eGens[eLanes.top].category].label}, MID ${CATEGORY_META[eGens[eLanes.mid].category].label}, BOT ${CATEGORY_META[eGens[eLanes.bot].category].label}${eInf ? ` ? Infra ${LANE_LABELS[eInf]}` : ''}.`,
    'phase'
  );
  pushSfx(st, 'phase');
}

function enterPlanningPhase(st: LaneGameState): void {
  st.round += 1;
  st.phase = 'PLANNING';
  st.phaseTimer = PLANNING_DURATION;
  st.teams.player.swapsUsedThisPhase = 0;
  st.teams.player.infraChangesUsedThisPhase = 0;
  st.teams.enemy.swapsUsedThisPhase = 0;
  st.teams.enemy.infraChangesUsedThisPhase = 0;
  st.delayedIntel = [];
  st.aiTimer = 3.0;

  pushLog(
    st,
    `Round ${st.round} PLANNING (15s): Reassign Generals & Infrastructure freely before the next wave cycle.`,
    'phase'
  );
  pushSfx(st, 'phase');
}

// === WAVE SPAWNS & INFRASTRUCTURE SNOWBALL ===
function buildOrRepairInfraPad(st: LaneGameState, team: Team, lane: LaneId): void {
  const ts = st.teams[team];
  const infraCard = ts.generals[ts.infraGeneralId];
  const infraStats = getGeneralEffectiveStats(infraCard);
  const pads = LANE_PADS.filter((p) => p.team === team && p.lane === lane).sort(
    (a, b) => a.padIndex - b.padIndex
  );

  for (const pad of pads) {
    const existing = st.structures.find(
      (s) => s.team === team && s.lane === lane && s.padIndex === pad.padIndex
    );
    if (!existing) {
      const spec = STRUCTURE_SPECS[pad.kind];
      const maxHp = Math.round(spec.maxHp * infraStats.structureHpMul);
      const structure: LaneStructure = {
        id: allocId(st, 'str'),
        lane,
        team,
        padIndex: pad.padIndex,
        kind: pad.kind,
        x: pad.x,
        y: pad.y,
        hp: maxHp,
        maxHp,
        attackRange: spec.attackRange,
        attackDamage: Math.round(spec.attackDamage * infraStats.turretDmgMul),
        attackCooldown: spec.attackCooldown / infraStats.turretSpeedMul,
        attackTimer: 0,
        resourcePerSec: spec.resourcePerSec,
        asset: spec.asset,
      };
      st.structures.push(structure);
      ts.stats.structuresBuilt += 1;
      spawnFx(st, pad.x, pad.y, 'build', 32, 0.6);
      pushSfx(st, 'build', team);
      if (team === 'player') {
        pushLog(st, `${spec.name} constructed in ${LANE_LABELS[lane]} lane!`, 'infra');
      }
      return;
    }
  }

  // All 3 pads built: repair damaged pads and pay a snowball resource dividend
  let repaired = false;
  for (const s of st.structures) {
    if (s.team === team && s.lane === lane && s.hp < s.maxHp) {
      s.hp = Math.min(s.maxHp, s.hp + 140);
      spawnFx(st, s.x, s.y, 'build', 20, 0.4);
      repaired = true;
    }
  }
  const dividend = 45;
  ts.resources += dividend;
  ts.stats.resourcesEarned += dividend;
  if (team === 'player' && !repaired) {
    pushLog(st, `${LANE_LABELS[lane]} Infrastructure maxed ? +${dividend} bonus Resources.`, 'infra');
  }
}

function spawnLaneWave(st: LaneGameState, team: Team, lane: LaneId): void {
  const ts = st.teams[team];
  const genId = ts.lanes[lane];
  const card = ts.generals[genId];
  if (!card || card.category === 'infrastructure') return;

  const stats = getGeneralEffectiveStats(card);
  let count = stats.waveCount;

  // Infrastructure taxes ~40% of spawned units in this lane to construct buildings
  if (ts.infraLane === lane) {
    const infraCard = ts.generals[ts.infraGeneralId];
    const infraStats = getGeneralEffectiveStats(infraCard);
    const taxed = Math.max(1, Math.round(count * 0.4));
    count = Math.max(1, count - taxed);
    ts.stats.unitsTaxedForInfra += taxed;

    const buildGain = 42 * infraStats.buildSpeedMul;
    ts.infraProgress[lane] += buildGain;
    const nexus = st.nexuses[team];
    spawnFx(st, nexus.x, nexus.y, 'sacrifice', 24, 0.45);

    if (ts.infraProgress[lane] >= 100) {
      ts.infraProgress[lane] -= 100;
      buildOrRepairInfraPad(st, team, lane);
    }
  }

  const path = getLanePath(lane, team);
  const start = path[0];
  const next = path[1];
  const ang = Math.atan2(next.y - start.y, next.x - start.x);
  const perpX = -Math.sin(ang);
  const perpY = Math.cos(ang);

  for (let i = 0; i < count; i++) {
    const spread = (i - (count - 1) * 0.5) * 18;
    const stagger = (i % 2) * 14;
    const ux = start.x + Math.cos(ang) * (36 + stagger) + perpX * spread;
    const uy = start.y + Math.sin(ang) * (36 + stagger) + perpY * spread;
    const u: LaneUnit = {
      id: allocId(st, 'u'),
      team,
      lane,
      generalId: card.id,
      category: card.category as CombatCategory,
      x: ux,
      y: uy,
      waypointIdx: 1,
      facing: team === 'player' ? 1 : -1,
      hp: stats.hp,
      maxHp: stats.hp,
      damage: stats.damage,
      speed: stats.speed,
      range: card.unitRange,
      attackCooldown: card.unitAttackCd,
      attackTimer: 0,
      radius: card.unitRadius,
      mods: [...card.mods],
      asset: card.unitAsset,
    };
    st.units.push(u);
    ts.stats.unitsSpawned += 1;
  }
}

// === COMBAT ===
function applyDamageToUnit(
  st: LaneGameState,
  target: LaneUnit,
  rawDmg: number,
  attackerCat: CombatCategory | null,
  attackerUnit: LaneUnit | null,
  touchOfDeath: boolean
): void {
  if (target.hp <= 0) return;
  const mult = getRpsDamageMultiplier(attackerCat, target.category);
  const dmg = rawDmg * mult;
  target.hp -= dmg;

  if (touchOfDeath && target.hp > 0 && target.hp / target.maxHp < 0.22) {
    target.hp = 0;
  }

  if (attackerUnit && attackerUnit.hp > 0) {
    if (attackerUnit.mods.includes('leech')) {
      attackerUnit.hp = Math.min(attackerUnit.maxHp, attackerUnit.hp + dmg * 0.2);
    }
    if (attackerUnit.range <= 42 && target.mods.includes('sharp_quills')) {
      attackerUnit.hp -= 10;
      if (attackerUnit.hp <= 0) {
        spawnFx(st, attackerUnit.x, attackerUnit.y, 'kill', 16, 0.35);
      }
    }
  }

  spawnFx(st, target.x, target.y, 'hit', 10, 0.2);
  if (target.hp <= 0) {
    const killerTeam: Team = target.team === 'player' ? 'enemy' : 'player';
    st.teams[killerTeam].resources += 8;
    st.teams[killerTeam].stats.resourcesEarned += 8;
    spawnFx(st, target.x, target.y, 'kill', 18, 0.38);
    pushSfx(st, 'kill', killerTeam);
  }
}

function stepUnits(st: LaneGameState, dt: number): void {
  for (const u of st.units) {
    if (u.hp <= 0) continue;
    if (u.attackTimer > 0) u.attackTimer = Math.max(0, u.attackTimer - dt);

    const enemyTeam: Team = u.team === 'player' ? 'enemy' : 'player';
    const aggroR = Math.max(120, u.range + 55);

    // 1. Acquire nearest enemy unit in same lane (or very close)
    let tgtUnit: LaneUnit | null = null;
    let bestUd = aggroR;
    for (const o of st.units) {
      if (o.team === u.team || o.hp <= 0) continue;
      if (o.lane !== u.lane && dist(u.x, u.y, o.x, o.y) > 85) continue;
      const d = dist(u.x, u.y, o.x, o.y);
      if (d < bestUd) {
        bestUd = d;
        tgtUnit = o;
      }
    }

    // 2. Acquire nearest enemy lane structure
    let tgtStr: LaneStructure | null = null;
    if (!tgtUnit) {
      let bestSd = aggroR + 25;
      for (const s of st.structures) {
        if (s.team === u.team || s.hp <= 0 || s.lane !== u.lane) continue;
        const d = dist(u.x, u.y, s.x, s.y);
        if (d < bestSd) {
          bestSd = d;
          tgtStr = s;
        }
      }
    }

    // 3. Check enemy Nexus
    const enemyNexus = st.nexuses[enemyTeam];
    const dNexus = dist(u.x, u.y, enemyNexus.x, enemyNexus.y);

    let moveGoal: { x: number; y: number } | null = null;
    let fighting = false;

    if (tgtUnit) {
      if (bestUd <= u.range + tgtUnit.radius + 4) {
        fighting = true;
        u.facing = tgtUnit.x >= u.x ? 1 : -1;
        if (u.attackTimer <= 0) {
          u.attackTimer = u.attackCooldown;
          if (u.range > 48) {
            st.projectiles.push({
              id: allocId(st, 'pr'),
              team: u.team,
              x: u.x,
              y: u.y,
              targetX: tgtUnit.x,
              targetY: tgtUnit.y,
              targetId: tgtUnit.id,
              targetKind: 'unit',
              speed: 340,
              damage: u.damage,
              attackerCategory: u.category,
              color: CATEGORY_META[u.category].color,
              touchOfDeath: u.mods.includes('touch_of_death'),
            });
          } else {
            applyDamageToUnit(st, tgtUnit, u.damage, u.category, u, u.mods.includes('touch_of_death'));
          }
          pushSfx(st, 'attack', u.team);
        }
      } else {
        moveGoal = { x: tgtUnit.x, y: tgtUnit.y };
      }
    } else if (tgtStr) {
      const sd = dist(u.x, u.y, tgtStr.x, tgtStr.y);
      if (sd <= u.range + 22) {
        fighting = true;
        u.facing = tgtStr.x >= u.x ? 1 : -1;
        if (u.attackTimer <= 0) {
          u.attackTimer = u.attackCooldown;
          const siegeBonus = u.category === 'attack' ? 1.35 : 1;
          tgtStr.hp -= u.damage * siegeBonus;
          spawnFx(st, tgtStr.x, tgtStr.y, 'hit', 14, 0.22);
          if (tgtStr.hp <= 0) {
            st.teams[u.team].resources += 35;
            st.teams[u.team].stats.resourcesEarned += 35;
            spawnFx(st, tgtStr.x, tgtStr.y, 'kill', 30, 0.5);
            pushSfx(st, 'kill');
          }
        }
      } else {
        moveGoal = { x: tgtStr.x, y: tgtStr.y };
      }
    } else if (dNexus <= u.range + 42) {
      fighting = true;
      u.facing = enemyNexus.x >= u.x ? 1 : -1;
      if (u.attackTimer <= 0) {
        u.attackTimer = u.attackCooldown;
        const siegeBonus = u.category === 'attack' ? 1.25 : 1;
        enemyNexus.hp = Math.max(0, enemyNexus.hp - u.damage * siegeBonus);
        spawnFx(st, enemyNexus.x, enemyNexus.y, 'nexus', 26, 0.3);
        pushSfx(st, 'attack', u.team);
      }
    } else {
      const path = getLanePath(u.lane, u.team);
      const wp = path[Math.min(u.waypointIdx, path.length - 1)];
      if (dist(u.x, u.y, wp.x, wp.y) < 28 && u.waypointIdx < path.length - 1) {
        u.waypointIdx += 1;
      }
      moveGoal = path[Math.min(u.waypointIdx, path.length - 1)];
    }

    let vx = 0;
    let vy = 0;
    if (!fighting && moveGoal) {
      const dx = moveGoal.x - u.x;
      const dy = moveGoal.y - u.y;
      const d = Math.hypot(dx, dy);
      if (d > 1) {
        vx = (dx / d) * u.speed;
        vy = (dy / d) * u.speed;
        u.facing = dx >= 0 ? 1 : -1;
      }
    }

    // Light local separation so waves fan out cleanly in lane
    let sepX = 0;
    let sepY = 0;
    const sepWeight = fighting ? 24 : 52;
    for (const o of st.units) {
      if (o.id === u.id || o.hp <= 0) continue;
      const dx = u.x - o.x;
      const dy = u.y - o.y;
      const d = Math.hypot(dx, dy);
      const minD = u.radius + o.radius + 2;
      if (d > 0.01 && d < minD) {
        const push = ((minD - d) / minD) * sepWeight;
        sepX += (dx / d) * push;
        sepY += (dy / d) * push;
      }
    }

    u.x = Math.max(24, Math.min(1176, u.x + (vx + sepX) * dt));
    u.y = Math.max(24, Math.min(796, u.y + (vy + sepY) * dt));
  }

  st.units = st.units.filter((u) => u.hp > 0);
  st.structures = st.structures.filter((s) => s.hp > 0);
}

function stepStructuresAndNexuses(st: LaneGameState, dt: number): void {
  // Lane structures generate resources & defend
  for (const s of st.structures) {
    if (s.hp <= 0) continue;
    if (s.resourcePerSec > 0) {
      const gain = s.resourcePerSec * dt;
      st.teams[s.team].resources += gain;
      st.teams[s.team].stats.resourcesEarned += gain;
    }
    if (s.attackRange <= 0) continue;
    if (s.attackTimer > 0) {
      s.attackTimer = Math.max(0, s.attackTimer - dt);
      continue;
    }
    let best: LaneUnit | null = null;
    let bestD = s.attackRange;
    for (const u of st.units) {
      if (u.team === s.team || u.hp <= 0) continue;
      const d = dist(s.x, s.y, u.x, u.y);
      if (d < bestD) {
        bestD = d;
        best = u;
      }
    }
    if (best) {
      s.attackTimer = s.attackCooldown;
      st.projectiles.push({
        id: allocId(st, 'pr'),
        team: s.team,
        x: s.x,
        y: s.y - 8,
        targetX: best.x,
        targetY: best.y,
        targetId: best.id,
        targetKind: 'unit',
        speed: 400,
        damage: s.attackDamage,
        attackerCategory: null,
        color: s.team === 'player' ? '#4ade80' : '#c084fc',
        touchOfDeath: false,
      });
    }
  }

  // Nexuses have light self-defense shots
  for (const team of ['player', 'enemy'] as Team[]) {
    const nex = st.nexuses[team];
    if (nex.hp <= 0) continue;
    if (nex.attackTimer > 0) {
      nex.attackTimer = Math.max(0, nex.attackTimer - dt);
      continue;
    }
    let best: LaneUnit | null = null;
    let bestD = 185;
    for (const u of st.units) {
      if (u.team === team || u.hp <= 0) continue;
      const d = dist(nex.x, nex.y, u.x, u.y);
      if (d < bestD) {
        bestD = d;
        best = u;
      }
    }
    if (best) {
      nex.attackTimer = 0.85;
      st.projectiles.push({
        id: allocId(st, 'pr'),
        team,
        x: nex.x,
        y: nex.y - 12,
        targetX: best.x,
        targetY: best.y,
        targetId: best.id,
        targetKind: 'unit',
        speed: 420,
        damage: 28,
        attackerCategory: null,
        color: team === 'player' ? '#fbbf24' : '#e879f9',
        touchOfDeath: false,
      });
    }
  }
}

function stepProjectilesAndFx(st: LaneGameState, dt: number): void {
  const next = [];
  for (const p of st.projectiles) {
    if (p.targetId && p.targetKind === 'unit') {
      const u = st.units.find((x) => x.id === p.targetId && x.hp > 0);
      if (u) {
        p.targetX = u.x;
        p.targetY = u.y;
      }
    }
    const dx = p.targetX - p.x;
    const dy = p.targetY - p.y;
    const d = Math.hypot(dx, dy);
    const step = p.speed * dt;
    if (d <= step + 8) {
      if (p.targetId && p.targetKind === 'unit') {
        const u = st.units.find((x) => x.id === p.targetId && x.hp > 0);
        if (u) applyDamageToUnit(st, u, p.damage, p.attackerCategory, null, p.touchOfDeath);
      }
    } else {
      p.x += (dx / d) * step;
      p.y += (dy / d) * step;
      next.push(p);
    }
  }
  st.projectiles = next;

  for (const f of st.fx) f.age += dt;
  st.fx = st.fx.filter((f) => f.age < f.duration);
}

// === HONEST 10-SECOND DELAYED INTEL DELIVERY ===
function stepDelayedIntel(st: LaneGameState): void {
  const remaining = [];
  for (const ev of st.delayedIntel) {
    if (st.elapsed >= ev.revealAt) {
      const receiver = st.teams[ev.forTeam];
      receiver.perceivedEnemyLanes = { ...ev.snapshotLanes };
      receiver.perceivedEnemyInfra = ev.snapshotInfra;
      if (ev.forTeam === 'enemy') {
        st.aiPendingReaction = true;
      }
      if (ev.forTeam === 'player') {
        pushLog(st, ev.message, 'intel');
        pushSfx(st, 'intel', 'player');
      }
    } else {
      remaining.push(ev);
    }
  }
  st.delayedIntel = remaining;
}

// === HONEST AI (Reads strictly from perceivedEnemyLanes / perceivedEnemyInfra) ===
function desiredCounterCategory(enemyCat: CombatCategory): CombatCategory {
  if (enemyCat === 'rush') return 'defense';
  if (enemyCat === 'attack') return 'rush';
  return 'attack';
}

function isEnemyPastMidpoint(st: LaneGameState, lane: LaneId): boolean {
  const pNex = st.nexuses.player;
  const eNex = st.nexuses.enemy;
  for (const u of st.units) {
    if (u.team !== 'player' || u.lane !== lane || u.hp <= 0) continue;
    const dPlayer = dist(u.x, u.y, pNex.x, pNex.y);
    const dEnemy = dist(u.x, u.y, eNex.x, eNex.y);
    if (dPlayer / Math.max(1, dPlayer + dEnemy) > 0.5) {
      return true;
    }
  }
  return false;
}

function pickAiInfraLane(st: LaneGameState, requireFiveSecCounter: boolean): LaneId | null {
  const ai = st.teams.enemy;
  const playerGens = st.teams.player.generals;

  const nonMaxed = LANE_IDS.filter(
    (l) => st.structures.filter((s) => s.team === 'enemy' && s.lane === l).length < 3
  );
  if (nonMaxed.length === 0) return null;

  const counterLanes = nonMaxed.filter((lane) => {
    if (requireFiveSecCounter) return st.aiCounterDuration[lane] >= 5;
    const pGen = playerGens[ai.perceivedEnemyLanes[lane]];
    const aGen = ai.generals[ai.lanes[lane]];
    if (!pGen || pGen.category === 'infrastructure' || aGen.category === 'infrastructure') return false;
    return getRpsRelation(aGen.category as CombatCategory, pGen.category as CombatCategory) === 'advantage';
  });

  if (counterLanes.length > 0) {
    return counterLanes[0];
  }

  const safeLanes = nonMaxed.filter((lane) => !isEnemyPastMidpoint(st, lane));
  if (safeLanes.length > 0) {
    return safeLanes[Math.floor(Math.random() * safeLanes.length)];
  }

  return null;
}

function runAiPlanningChoices(st: LaneGameState): void {
  const ai = st.teams.enemy;
  const playerGens = st.teams.player.generals;

  // Deterministically counter the player's last known lanes during Planning
  for (const lane of LANE_IDS) {
    const knownPlayerGen = playerGens[ai.perceivedEnemyLanes[lane]];
    if (!knownPlayerGen || knownPlayerGen.category === 'infrastructure') continue;
    const wantCat = desiredCounterCategory(knownPlayerGen.category as CombatCategory);
    const curCat = ai.generals[ai.lanes[lane]].category;
    if (curCat !== wantCat) {
      const otherLane = LANE_IDS.find(
        (l) => l !== lane && ai.generals[ai.lanes[l]].category === wantCat
      );
      if (otherLane) {
        swapGenerals(st, 'enemy', lane, otherLane);
      }
    }
  }

  // Pick Infrastructure lane (prefer countering lane or safe lane)
  setInfraLane(st, 'enemy', pickAiInfraLane(st, false));

  // Upgrade lowest-rank General if AI has surplus resources
  const upgradeable = Object.values(ai.generals)
    .filter((g) => g.rank < 3)
    .sort((a, b) => a.rank - b.rank);
  if (upgradeable.length > 0) {
    upgradeGeneral(st, 'enemy', upgradeable[0].id);
  }
}

function tryAiLaningSwap(st: LaneGameState, allowRandom: boolean): boolean {
  const ai = st.teams.enemy;
  if (ai.swapsUsedThisPhase >= 1) return false;
  const playerGens = st.teams.player.generals;

  const losingLanes = LANE_IDS.filter((lane) => {
    const pGen = playerGens[ai.perceivedEnemyLanes[lane]];
    const aGen = ai.generals[ai.lanes[lane]];
    if (!pGen || pGen.category === 'infrastructure' || aGen.category === 'infrastructure') return false;
    return getRpsRelation(aGen.category as CombatCategory, pGen.category as CombatCategory) === 'disadvantage';
  });

  if (losingLanes.length >= 2) {
    return swapGenerals(st, 'enemy', losingLanes[0], losingLanes[1]);
  }
  if (losingLanes.length === 1) {
    const targetLane = losingLanes[0];
    const pGen = playerGens[ai.perceivedEnemyLanes[targetLane]];
    const wantCat = desiredCounterCategory(pGen.category as CombatCategory);
    const bestSwap =
      LANE_IDS.find((l) => l !== targetLane && ai.generals[ai.lanes[l]].category === wantCat) ||
      LANE_IDS.find((l) => l !== targetLane);
    if (bestSwap) return swapGenerals(st, 'enemy', targetLane, bestSwap);
  }

  if (allowRandom) {
    const a = LANE_IDS[Math.floor(Math.random() * LANE_IDS.length)];
    const others = LANE_IDS.filter((l) => l !== a);
    const b = others[Math.floor(Math.random() * others.length)];
    return swapGenerals(st, 'enemy', a, b);
  }
  return false;
}

function stepAi(st: LaneGameState, dt: number): void {
  const ai = st.teams.enemy;
  const playerGens = st.teams.player.generals;

  // Track how long each AI lane General has countered the player's perceived General
  if (st.phase === 'LANING') {
    for (const lane of LANE_IDS) {
      const pGen = playerGens[ai.perceivedEnemyLanes[lane]];
      const aGen = ai.generals[ai.lanes[lane]];
      const countering =
        pGen &&
        pGen.category !== 'infrastructure' &&
        aGen.category !== 'infrastructure' &&
        getRpsRelation(aGen.category as CombatCategory, pGen.category as CombatCategory) === 'advantage';
      st.aiCounterDuration[lane] = countering ? st.aiCounterDuration[lane] + dt : 0;
    }
  }

  st.aiTimer -= dt;
  if (st.aiTimer > 0) return;

  if (st.phase === 'PLANNING') {
    st.aiTimer = 6.5;
    runAiPlanningChoices(st);
    return;
  }

  st.aiTimer = 1.5;

  // Spend surplus resources on General rank upgrades
  for (const g of Object.values(ai.generals)) {
    if (g.rank < 3 && ai.resources >= GENERAL_RANK_COSTS[g.rank as 1 | 2] + 40) {
      upgradeGeneral(st, 'enemy', g.id);
      break;
    }
  }

  const laningElapsed = LANING_DURATION - st.phaseTimer;

  // 1. Mid-laning General swap (max 1): react to delayed player intel OR random 10-30s into Laning
  if (ai.swapsUsedThisPhase < 1) {
    if (st.aiPendingReaction) {
      st.aiPendingReaction = false;
      tryAiLaningSwap(st, false);
    } else if (laningElapsed >= st.aiRandomSwapAt && st.phaseTimer > 5) {
      tryAiLaningSwap(st, true);
    }
  }

  // 2. Mid-laning Infrastructure change (max 1): pick lane countering >5s or where no enemies passed midpoint
  if (ai.infraChangesUsedThisPhase < 1 && laningElapsed >= 5 && st.phaseTimer > 6) {
    const cur = ai.infraLane;
    const curMaxed =
      cur !== null && st.structures.filter((s) => s.team === 'enemy' && s.lane === cur).length >= 3;
    const curUnsafe = cur !== null && isEnemyPastMidpoint(st, cur) && st.aiCounterDuration[cur] < 5;

    if (cur === null || curMaxed || curUnsafe) {
      const best = pickAiInfraLane(st, true);
      if (best !== cur) {
        setInfraLane(st, 'enemy', best);
      }
    }
  }
}

// === MAIN FIXED-TIMESTEP ENTRY ===
export function stepLaneGame(st: LaneGameState, dt: number): void {
  if (st.paused || st.winner) return;

  st.tick += 1;
  st.elapsed += dt;
  st.phaseTimer -= dt;

  // Phase clock transition (runs in real 1:1 time)
  if (st.phaseTimer <= 0) {
    if (st.phase === 'PLANNING') {
      enterLaningPhase(st);
    } else {
      enterPlanningPhase(st);
    }
  }

  // Planning pauses spawning, movement, attacks, building production, and resource generation
  if (st.phase === 'PLANNING') {
    stepAi(st, dt);
    return;
  }

  // Scale movement, attack rate, unit production, resource generation, and building production
  const simDt = dt * st.gameSpeed;

  // Passive resource income from Generals
  for (const team of ['player', 'enemy'] as Team[]) {
    const ts = st.teams[team];
    let income = 0;
    for (const lane of LANE_IDS) {
      const card = ts.generals[ts.lanes[lane]];
      if (card) income += getGeneralEffectiveStats(card).resourcePerSec;
    }
    if (ts.infraLane) {
      income += getGeneralEffectiveStats(ts.generals[ts.infraGeneralId]).resourcePerSec;
    }
    const delta = income * simDt;
    ts.resources += delta;
    ts.stats.resourcesEarned += delta;
  }

  // Spawn waves & advance Infrastructure building production during LANING
  for (const team of ['player', 'enemy'] as Team[]) {
    const ts = st.teams[team];
    for (const lane of LANE_IDS) {
      ts.waveTimers[lane] -= simDt;
      if (ts.waveTimers[lane] <= 0) {
        const card = ts.generals[ts.lanes[lane]];
        ts.waveTimers[lane] = card ? card.spawnInterval : 6.5;
        spawnLaneWave(st, team, lane);
      }
    }
  }

  stepDelayedIntel(st);
  stepUnits(st, simDt);
  stepStructuresAndNexuses(st, simDt);
  stepProjectilesAndFx(st, simDt);
  stepAi(st, dt);

  if (st.nexuses.enemy.hp <= 0) {
    st.winner = 'player';
    pushSfx(st, 'victory');
  } else if (st.nexuses.player.hp <= 0) {
    st.winner = 'enemy';
    pushSfx(st, 'defeat');
  }
}
