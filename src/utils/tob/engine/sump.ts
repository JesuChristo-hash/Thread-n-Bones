/**
 * Caverns of Tob engine: the Deep Sump: strata, hazards, seals, the Cistern-Mind and the verdict.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { hasGolemWard } from '../tobGolem';
import { AMENDED_ROBOT_REP, AMENDED_SHARD_TEXT, canChooseQuietEnding } from '../tobCompanionArc';
import { getCounterSignatory, getLaterDeeds } from '../tobDeeds';
import { FACTION_LABELS, type FactionId, getFactionDisplayName, hasTileLineOfSight } from '../tobFactions';
import {
  BAILIFF_NAME,
  BAILIFF_QUOTE,
  CORDON_ARRIVAL,
  CORDON_DRONE,
  FUGITIVE_VERDICT_PROMPT,
  PURGE_DRONE_NAME,
  SIGNATORY_SEAL,
  SPENT_SHARD_TEXT,
  USURP_REFUSAL,
  getFugitiveVerdictRep,
} from '../tobFugitive';
import { buildEffectiveFactionRep } from '../tobHistory';
import { readsMinds } from '../tobReactions';
import {
  ACT3_QUEST_ID,
  AUDIT_ENGINEER_NAME,
  CISTERN_MIND_NAME,
  CLEARANCE_DRAMS,
  CLEARANCE_EGO,
  CLEARANCE_GUILD_REP,
  CONSOLE_LAPSE,
  CONSOLE_SETBACK,
  CONSOLE_WORK,
  CORDON_BROKEN,
  CORDON_WARNING,
  FLOOD_ENGINEER_NAME,
  FLOOD_LAYOUT,
  FLOOD_LEAD_NAME,
  FLOOD_LEASE_FOLIO,
  FRAGMENTS_NEEDED,
  FRAGMENTS_WITH_INSIGHT,
  GATE_TINKER_BITS,
  GATE_TINKER_INT,
  GOVERNOR_HP,
  GOVERNOR_SCALD_HEAT,
  HOLD_REACH,
  INTAKE_BROOD,
  INTAKE_BROOD_NAME,
  INTAKE_MOTHER,
  INTAKE_MOTHER_NAME,
  KEY_ROD,
  KEY_ROD_ID,
  KILN_BAND_PV,
  LEAD_AUDITOR_NAME,
  LEASE_FOLIO,
  LEASE_FOLIO_ID,
  MIND_BLAST_COOLDOWN,
  MIND_BLAST_DAMAGE,
  MIND_BLAST_RANGE,
  MIND_MEND,
  MIND_STATS,
  MIND_SWEEP_COOLDOWN,
  MIND_SWEEP_DAMAGE,
  MIND_SWEEP_REACH,
  MIND_WARD_PERIOD,
  MIND_WARD_TURNS,
  MIND_WINDUP_TURNS,
  MIST_RADIUS,
  MIST_TURNS,
  PLUG_HP,
  PLUG_SPORE_DAMAGE,
  PLUG_SPORE_POISON,
  SUMP_DEPTH_OFFSET,
  SUMP_LAYOUT,
  SUMP_STRATA,
  type SumpLedger,
  type SumpStratum,
  type SumpVerdict,
  VENT_HEAT,
  VENT_PERIOD,
  VERDICT_PROMPT,
  VERDICT_STANDING,
  VERDICT_SUMMARY,
  VERDICT_XP,
  type VerdictOutcome,
  findInPlan,
  getBlastTiles,
  getClearanceRefusal,
  getConsoleRefusal,
  getLedgerHolder,
  getSluicePhase,
  getSumpPlan,
  getSweepTiles,
  getVerdictOutcome,
  isInCordon,
  isMistTurn,
  getVentCountdown,
  isVentTurn,
} from '../tobSump';
import type { OverworldBiome, SumpState, TileCell, TobActor, TobGameState, WallMaterial } from './model';
import {
  MAP_H,
  MAP_W,
  cloneForMutation,
  recordChronicleMilestone,
  idxOf,
  inBounds,
  isHostileToPlayer,
  isOpaqueTile,
  isSightBlocked,
  owIdxOf,
  pushLog,
  randInt,
} from './core';
import { ENEMY_TEMPLATES } from './enemyTemplates';
import {
  buildBodyParts,
  getActorAV,
  getActorEffectiveEgo,
  getActorEffectiveInt,
  getActorWeapons,
  rustActorGear,
} from './stats';
import { createItemFromTemplate, pickWeightedItemTemplate } from './items';
import { buildHashedEnemy, buildTemplateEnemy } from './population';
import { assignWallMaterials } from './walls';
import { getReachableFloor } from './joinery';
import { getSetPieceFrame } from './setPieces';
import { canReadSlateHere, completeQuest, getBodyStandingWith } from './sultans';
import { BODY_TEMP_MAX, checkQuestProgress, isItemInWorld } from './quests';
import {
  findBoundPart,
  getAct3Quest,
  getLeaseFragmentCount,
  inSumpRect,
  isFloodRun,
  isInDeepSump,
  keepLedgerTerms,
  patchSump,
  sumpAt,
} from './act3';
import { getStrikeTurn } from './bosses';
import { provokeActor, walkTowardTile } from './towns';
import { getNpcSpotRange } from './stealth';
import { handleEnemyDeath, settleLevelUps } from './combat';
import { checkShot } from './missiles';
import { getPilotBody, killPlayer } from './domination';
import { raiseSteam } from './chemistry';
import { advanceScheduler } from './scheduler';
import { getCostBar, payTinkerCost } from './tinkering';
import { soakWard } from './vows';

// ============================================================================
// Act III, step 3: the strata under the Sump (plans, hazards and numbers in tobSump)
// ============================================================================

/** Which Sump stratum this state's map is, or null. Read at generation too, so it asks no view mode. */
/** What the Look card says of a tile a heat vent reaches: when it next breathes. Null anywhere else. Render-safe. */
export function getVentNotice(state: TobGameState, x: number, y: number): string | null {
  const kind = getSumpStratumHere(state);
  if (!kind || kind === 'spillway' || state.sump?.verdict) return null;
  const reach: Array<[number, number]> = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
  if (!reach.some(([dx, dy]) => inBounds(x + dx, y + dy) && state.tiles[idxOf(x + dx, y + dy)].feature === 'heat_vent')) return null;
  const left = getVentCountdown(state.turn, Boolean(state.sump?.governorBroken));
  if (left === null) return 'VENT: STILL';
  return `VENT BREATHES IN ${left === 0 ? VENT_PERIOD : left}t`;
}

export function getSumpStratumHere(state: TobGameState): SumpStratum | null {
  if (state.depth < 1) return null;
  if (state.overworld?.[owIdxOf(state.owX, state.owY)]?.landmarkId !== 'deep_sump') return null;
  return SUMP_STRATA[state.depth] ?? null;
}

/** The depth creatures are drawn for: deeper under the Sump, the stratum itself everywhere else. */
export function getSpawnDepth(state: TobGameState): number {
  return getSumpStratumHere(state) ? state.depth + SUMP_DEPTH_OFFSET : state.depth;
}

/** Lays a Sump stratum down from its plan. The Governor's room is left out of the spawn floor (it is sealed). */
export function buildSumpStratum(
  tiles: TileCell[],
  depth: number,
  biome: OverworldBiome,
  kind: SumpStratum
): { spawn: { x: number; y: number }; stairsDown: { x: number; y: number }; stairsUp: { x: number; y: number }; floorCoords: Array<{ x: number; y: number }> } {
  const plan = getSumpPlan(kind);
  const materials = new Map<number, WallMaterial>();
  const gov = findInPlan(plan, 'G');
  const floors: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const ch = plan[y][x];
      const i = idxOf(x, y);
      const cell: TileCell = { kind: 'floor', liquid: null, glyphVariant: (x * 7 + y * 3) % 4 };
      if (ch === '#' || ch === 'C') {
        cell.kind = 'wall';
        materials.set(i, ch === 'C' ? 'chrome' : 'stone');
      } else if (ch === 'P') cell.kind = 'pillar';
      else if (ch === '~') cell.liquid = { kind: 'water', drams: 12 };
      else if (ch === ',') cell.liquid = { kind: 'brackish_water', drams: 12 };
      else if (ch === '^') cell.feature = 'heat_vent';
      else if (ch === '*') cell.feature = 'rust_vent';
      else if (ch === 'S') cell.sluice = true;
      else if (ch === 'G') {
        cell.kind = 'furniture';
        cell.feature = 'manifold_governor';
      } else if (ch === 'K') {
        cell.kind = 'furniture';
        cell.feature = 'verdict_console';
      } else if (ch === 'V') cell.kind = 'vault_door';
      else if (ch === '<') cell.kind = 'stairs_up';
      else if (ch === '>') cell.kind = 'stairs_down';
      tiles[i] = cell;
      const inGovernorRoom = gov && Math.abs(x - gov.x) <= 2 && Math.abs(y - gov.y) <= 2;
      if (cell.kind === 'floor' && !cell.feature && !inGovernorRoom) floors.push({ x, y });
    }
  }
  assignWallMaterials(tiles, depth, biome);
  for (const [i, m] of materials) tiles[i].material = m;
  const up = findInPlan(plan, '<')!;
  const down = findInPlan(plan, '>') ?? findInPlan(plan, 'M')!;
  return { spawn: { x: up.x + 1, y: up.y }, stairsDown: { ...down }, stairsUp: { ...up }, floorCoords: floors };
}

/** What each Sump stratum holds beyond its creatures: the Governor's cache, and the Cistern-Mind. */
export function furnishSumpStratum(state: TobGameState, kind: SumpStratum, occupied: Set<number>): void {
  const plan = getSumpPlan(kind);
  if (kind === 'manifold') {
    // The Governor's room is sealed: whatever wandered into it at generation was never there.
    const g = findInPlan(plan, 'G')!;
    state.enemies = state.enemies.filter((e) => e.isFollower || Math.max(Math.abs(e.x - g.x), Math.abs(e.y - g.y)) > 2);
    const tpl = pickWeightedItemTemplate(state, { depth: getSpawnDepth(state), biome: 'fungal_marshes', mode: 'cache' });
    if (tpl) {
      const it = createItemFromTemplate(state, tpl, g.x, g.y + 1);
      it.unidentified = false;
      state.groundItems.push(it);
    }
  }
  if (kind === 'sanctum') {
    // Only the Mind keeps the sanctum; it waits on the rim before its console.
    state.enemies = state.enemies.filter((e) => e.isFollower);
    if (!state.sump?.mindSilenced) {
      const m = findInPlan(plan, 'M')!;
      occupied.add(idxOf(m.x, m.y));
      state.enemies.push(spawnCisternMind(state, m.x, m.y));
    }
  }
}

function spawnCisternMind(state: TobGameState, x: number, y: number): TobActor {
  return {
    id: `mind-${state.nextId++}`,
    name: CISTERN_MIND_NAME,
    isPlayer: false,
    isFollower: false,
    isBoss: true,
    bossId: 'cistern_mind',
    aiRole: 'melee',
    faction: 'robots',
    mutations: [],
    cybernetic: null,
    abilities: [],
    bodyParts: buildBodyParts(false),
    x,
    y,
    hp: MIND_STATS.hp,
    maxHp: MIND_STATS.hp,
    attrs: { str: 26, agi: 18, tou: 26, int: 24, wil: 24, ego: 22 },
    baseAV: MIND_STATS.av,
    baseDV: MIND_STATS.dv,
    quickness: 100,
    energy: 0,
    level: MIND_STATS.level,
    xp: 0,
    xpReward: MIND_STATS.xpReward,
    glyph: 'Ψ',
    color: '#67e8f9',
    naturalWeapon: { name: 'sluice-arms', diceCount: 3, diceSides: 6, basePV: 14, maxPV: 20 },
    inventory: [],
    waterDrams: 0,
    thirst: 0,
    bleedTurns: 0,
    ammo: 0,
    sprintTurns: 0,
    sprintCooldown: 0,
    salveTurns: 0,
    shadeTurns: 0,
    temp: 25,
    burnTurns: 0,
    freezeTurns: 0,
    poisonTurns: 0,
    glotrot: false,
    glowcrust: false,
    bits: 0,
    hitFlash: 0,
    aiState: 'idle',
    lastSeenPlayer: null,
  };
}

/**
 * The Cistern-Mind, to companions of anyone who learned the cadence: left alone like a runaway hunt's quarry until
 * the pilgrim marks it or lays a hand on it. Whoever wants the fight has it for one key press. Render-safe.
 */
export function isMindSpared(state: TobGameState, e: TobActor): boolean {
  return e.bossId === 'cistern_mind' && e.hp > 0 && !e.struck && state.lockedTargetId !== e.id && Boolean(getPilotBody(state).taughtWardUnbind);
}

/** Per turn under the Sump: the vents breathe heat, the rust vents breathe mist, and the sanctum's sluices turn. */
export function tickSumpHazards(state: TobGameState): void {
  if (state.viewMode !== 'local') return;
  const kind = getSumpStratumHere(state);
  if (!kind || state.sump?.verdict) return;
  const broken = Boolean(state.sump?.governorBroken);
  for (const t of state.tiles) if ((t.mistTurns ?? 0) > 0) t.mistTurns = (t.mistTurns ?? 1) - 1;
  const living = [state.player, ...state.enemies].filter((a) => a.hp > 0);
  const actorAt = (i: number) => living.find((a) => idxOf(a.x, a.y) === i);
  if (kind !== 'spillway') {
    const vent = isVentTurn(state.turn, broken);
    const warn = !broken && (state.turn + 1) % VENT_PERIOD === 0;
    const mist = isMistTurn(state.turn, broken);
    let warned = false;
    let scalded = false;
    for (let i = 0; i < state.tiles.length; i++) {
      const f = state.tiles[i].feature;
      if (f !== 'heat_vent' && f !== 'rust_vent') continue;
      const vx = i % MAP_W;
      const vy = Math.floor(i / MAP_W);
      if (f === 'heat_vent' && (vent || warn)) {
        for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const tx = vx + dx;
          const ty = vy + dy;
          if (!inBounds(tx, ty)) continue;
          const a = actorAt(idxOf(tx, ty));
          if (!a) continue;
          if (warn && a.isPlayer && !warned) {
            warned = true;
            pushLog(state, 'The vent beside you shudders: it breathes next turn. Step off it and its four neighbours.', 'damage');
          }
          // Bosses keep their own heat (no ground hazard touches them).
          if (vent && !a.isBoss && !hasGolemWard(a, 'heat')) {
            a.temp = Math.min(BODY_TEMP_MAX, a.temp + VENT_HEAT);
            if (state.visible[idxOf(tx, ty)] === 1) state.recentPopups.push({ x: tx, y: ty, text: 'SCALD', color: '#fb923c' });
            if (a.isPlayer) scalded = true;
          }
        }
        if (vent && state.visible[i] === 1) state.recentPopups.push({ x: vx, y: vy, text: 'HISS', color: '#fdba74' });
      }
      if (f === 'rust_vent' && mist) {
        for (let dy = -MIST_RADIUS; dy <= MIST_RADIUS; dy++)
          for (let dx = -MIST_RADIUS; dx <= MIST_RADIUS; dx++) {
            if (Math.abs(dx) + Math.abs(dy) > MIST_RADIUS) continue;
            const tx = vx + dx;
            const ty = vy + dy;
            if (!inBounds(tx, ty)) continue;
            const t = state.tiles[idxOf(tx, ty)];
            if (isOpaqueTile(t.kind) || t.kind === 'pillar') continue;
            t.mistTurns = Math.max(t.mistTurns ?? 0, MIST_TURNS);
          }
      }
    }
    if (scalded) pushLog(state, 'The vent breathes: scalding air rolls over you.', 'damage');
    // The Cistern-Mind draws on the Manifold's heat while the Governor runs it.
    if (vent) {
      for (const m of state.enemies) {
        if (m.bossId !== 'cistern_mind' || m.hp <= 0 || m.hp >= m.maxHp) continue;
        m.hp = Math.min(m.maxHp, m.hp + MIND_MEND);
        if (state.visible[idxOf(m.x, m.y)] === 1) state.recentPopups.push({ x: m.x, y: m.y, text: `+${MIND_MEND}`, color: '#4ade80' });
      }
    }
    // Whoever stands in the mist risks their steel (Rustless Hand, as ever, keeps it).
    for (const a of living) {
      if ((state.tiles[idxOf(a.x, a.y)].mistTurns ?? 0) > 0 && !a.isBoss) {
        rustActorGear(state, a, 0.2, ['hand', 'body', 'arm', 'head', 'feet'], 'The rust mist');
      }
    }
  }
  if (kind === 'sanctum') {
    const phase = getSluicePhase(state.turn, broken);
    if (phase !== getSluicePhase(state.turn - 1, broken) && !state.sump?.mindSilenced) {
      let doused = 0;
      for (let i = 0; i < state.tiles.length; i++) {
        const t = state.tiles[i];
        if (!t.sluice || t.kind !== 'floor') continue;
        if (phase === 0) t.liquid = null;
        else {
          t.liquid = { kind: phase === 1 ? 'water' : 'brackish_water', drams: 8 };
          // Water on a fire puts it out and throws up steam (which hides, but stops nothing).
          if ((t.fireTurns ?? 0) > 0) {
            t.fireTurns = 0;
            t.fireBy = undefined;
            raiseSteam(state, i % MAP_W, Math.floor(i / MAP_W));
            doused++;
          }
        }
      }
      const words =
        phase === 0
          ? 'The sanctum’s sluices drain with a long gargle: the channels stand dry.'
          : phase === 1
            ? 'The sluices open: fresh water sheets across the sanctum floor.'
            : 'The sluices turn: the water in the channels goes brackish.';
      pushLog(state, doused > 0 ? `${words} Fire hisses out into steam.` : words, 'water');
    }
  }
}

/** Damage to the Manifold Governor, from blows or acid. At nothing, it breaks: the vents below go cold. */
export function damageGovernor(state: TobGameState, x: number, y: number, dmg: number, how: string): void {
  if (!state.sump || state.sump.governorBroken) return;
  const left = Math.max(0, (state.sump.governorHp ?? GOVERNOR_HP) - dmg);
  patchSump(state, { governorHp: left });
  state.recentPopups.push({ x, y, text: `-${dmg}`, color: '#fb923c' });
  if (left > 0) {
    pushLog(state, `${how} (-${dmg}, ${left} left).`, 'combat');
    return;
  }
  const i = idxOf(x, y);
  state.tiles[i] = { ...state.tiles[i], kind: 'floor', feature: undefined, scorched: true };
  patchSump(state, { governorBroken: true });
  state.player.xp += 120;
  pushLog(
    state,
    'The Manifold Governor bursts its bleed-valves and dies with a long sigh of steam. Every vent below it goes cold, and somewhere under your feet the sanctum’s cycle falters and slows (+120 XP).',
    'crit'
  );
  state.pendingAudio.push('clang');
  settleLevelUps(state);
}

/**
 * The Cistern-Mind's turn: its ward, and its two strikes. Both are marked two turns ahead (a full two-turn
 * window to get clear) and land on whatever still stands on the marked tiles: the pressure blast on the 3x3
 * round its mark, the ring sweep on everything two or three tiles out. True when it spent its action here.
 */
export function runCisternMind(state: TobGameState, npc: TobActor, target: TobActor | null | undefined, sees: boolean, dist: number): boolean {
  const seen = state.visible[idxOf(npc.x, npc.y)] === 1;
  // What Tally-00 taught is the pilgrim's, in whatever body they came down in.
  const unbound = Boolean(getPilotBody(state).taughtWardUnbind);
  if (unbound && (npc.forceBubbleTurns ?? 0) > 0) {
    npc.forceBubbleTurns = 0;
  }
  if (!state.sump?.nameSpoken && !unbound && state.turn % MIND_WARD_PERIOD === 0 && (npc.forceBubbleTurns ?? 0) <= 0) {
    npc.forceBubbleTurns = MIND_WARD_TURNS;
    if (seen) {
      pushLog(state, `The Cistern-Mind’s administrative ward closes round it: nothing touches it for ${MIND_WARD_TURNS} turns.`, 'crit');
      state.recentPopups.push({ x: npc.x, y: npc.y, text: 'WARD', color: '#22d3ee' });
    }
  }
  if (!npc.windup) {
    if ((npc.specialCooldown ?? 0) > 0) npc.specialCooldown = (npc.specialCooldown ?? 1) - 1;
    if ((npc.reapCooldown ?? 0) > 0) npc.reapCooldown = (npc.reapCooldown ?? 1) - 1;
  }
  if (npc.windup) {
    const strike = getStrikeTurn(npc.windup);
    if (state.turn > strike + 2) {
      npc.windup = null;
      return false;
    }
    if (state.turn < strike) {
      npc.energy -= 100;
      return true;
    }
    const sweep = npc.windup.kind === 'sweep';
    const tiles = new Set(npc.windup.tiles);
    npc.windup = null;
    if (sweep) npc.reapCooldown = MIND_SWEEP_COOLDOWN;
    else npc.specialCooldown = MIND_BLAST_COOLDOWN;
    const [lo, hi] = sweep ? MIND_SWEEP_DAMAGE : MIND_BLAST_DAMAGE;
    if (seen || [...tiles].some((i) => state.visible[i] === 1)) {
      pushLog(state, sweep ? 'The Cistern-Mind sweeps its sluice-arms round in a ring of pressure!' : 'The marked ground bursts with a column of pressure!', 'crit');
    }
    const struck = [state.player, ...state.enemies].filter((a) => a.id !== npc.id && a.hp > 0 && tiles.has(idxOf(a.x, a.y)));
    for (const v of struck) {
      if ((v.forceBubbleTurns ?? 0) > 0) {
        state.recentPopups.push({ x: v.x, y: v.y, text: 'BUBBLE', color: '#22d3ee' });
        continue;
      }
      const dmg = Math.max(8, randInt(state, lo, hi) - getActorAV(v));
      v.hp -= soakWard(state, v, dmg);
      v.hitFlash = 1;
      state.recentPopups.push({ x: v.x, y: v.y, text: `-${dmg} ${sweep ? 'SWEEP' : 'BLAST'}`, color: '#67e8f9' });
      if (v.isPlayer) {
        pushLog(state, `The pressure catches you for ${dmg} damage!`, 'damage');
        if ((state.sump?.consoleWork ?? 0) > 0) {
          patchSump(state, { consoleWork: Math.max(0, (state.sump?.consoleWork ?? 0) - CONSOLE_SETBACK) });
          pushLog(state, 'The blow knocks your hands off the console: the session drops back.', 'damage');
        }
        if (v.hp <= 0)
          killPlayer(state, 'Crushed by the Cistern-Mind’s pressure', {
            kind: 'blast',
            killerName: npc.name,
            killerFaction: npc.faction,
          });
      } else if (v.hp <= 0) handleEnemyDeath(state, v, npc);
      else if (!v.isFollower && !v.isBoss && !v.isDormantBody && v.grudgeId !== npc.id) {
        // Whatever the pressure caught and left standing turns on the Mind.
        v.grudgeId = npc.id;
        v.aiState = 'hunting';
        v.lastSeenPlayer = { x: npc.x, y: npc.y };
      }
    }
    state.pendingAudio.push('clang');
    npc.energy -= 100;
    return true;
  }
  if (!target || !sees) return false;
  if (dist >= 2 && dist <= MIND_SWEEP_REACH && (npc.reapCooldown ?? 0) <= 0) {
    npc.windup = { turn: state.turn, tiles: getSweepTiles(npc.x, npc.y, MAP_W, MAP_H), firesAt: state.turn + MIND_WINDUP_TURNS, kind: 'sweep' };
    pushLog(state, 'The Cistern-Mind spreads its sluice-arms: the ring two and three tiles round it is marked. Step in close, or get clear!', 'crit');
    state.recentPopups.push({ x: npc.x, y: npc.y, text: 'SWEEP', color: '#67e8f9' });
    npc.energy -= 100;
    return true;
  }
  if (dist >= 2 && dist <= MIND_BLAST_RANGE && (npc.specialCooldown ?? 0) <= 0 && checkShot(state, npc, target.x, target.y, 'lob').verdict !== 'wall') {
    npc.windup = { turn: state.turn, tiles: getBlastTiles(target.x, target.y, MAP_W, MAP_H), firesAt: state.turn + MIND_WINDUP_TURNS, kind: 'blast' };
    pushLog(state, `The Cistern-Mind marks the ground ${target.isPlayer ? 'under you' : `under the ${target.name}`}: pressure builds there. Get clear!`, 'crit');
    state.recentPopups.push({ x: target.x, y: target.y, text: 'MARKED', color: '#67e8f9' });
    npc.energy -= 100;
    return true;
  }
  return false;
}

/** Act III, the sanctum and the strata above it: the Null Name, the Spillway's payoff and the steps. */
export function advanceSumpStrata(state: TobGameState, kind: SumpStratum): void {
  if (!state.sump) return;
  if (kind === 'sanctum' && state.sump.nameKnown && !state.sump.nameSpoken && state.lease) {
    const mind = state.enemies.find((e) => e.bossId === 'cistern_mind' && e.hp > 0 && state.visible[idxOf(e.x, e.y)] === 1);
    if (mind) {
      patchSump(state, { nameSpoken: true });
      mind.baseAV = Math.ceil(mind.baseAV / 2);
      mind.forceBubbleTurns = 0;
      pushLog(state, `You speak the Null Name: ${getCounterSignatory(state.lease)}. The Cistern-Mind falters, hearing the other party to its own lease. Its ward falls away and does not close again (AV halved).`, 'crit');
      state.recentPopups.push({ x: mind.x, y: mind.y, text: 'WARD BROKEN', color: '#fde047' });
      state.pendingAudio.push('mutation');
    }
  }
  if (kind === 'spillway' && state.sump.spillwaySide && !state.sump.spillwayHeld) {
    const key = `${state.owX},${state.owY},${state.depth}`;
    const band = state.enemies.filter((e) => e.hp > 0 && e.feud?.key === key);
    const winners = band.filter((e) => e.faction === state.sump!.spillwaySide && !e.provoked);
    if (winners.length > 0 && band.every((e) => e.faction === state.sump!.spillwaySide)) {
      const up = state.tiles.findIndex((t) => t.kind === 'stairs_up');
      const ux = up % MAP_W;
      const uy = Math.floor(up / MAP_W);
      const posts = getReachableFloor(state, { x: ux, y: uy }, new Set([up]))
        .filter((i) => Math.max(Math.abs((i % MAP_W) - ux), Math.abs(Math.floor(i / MAP_W) - uy)) <= 3)
        .slice(0, winners.length);
      winners.forEach((w, n) => {
        w.feud = undefined;
        w.auditTruce = true;
        w.provoked = false;
        w.aiState = 'idle';
        w.lastSeenPlayer = null;
        if (posts[n] !== undefined) w.post = posts[n];
      });
      patchSump(state, { spillwayHeld: true });
      const side = getFactionDisplayName(state.sump.spillwaySide, state.sultans);
      pushLog(
        state,
        isFloodRun(state)
          ? `The last of the other pack goes down. The ${side} you fought beside settle across the stairs up, full and incurious. Nothing will follow you past them.`
          : `The last of the other band goes down. The ${side} you fought beside take the stairs up and say they will hold them behind you.`,
        'loot'
      );
    }
  }
}

// ----------------------------------------------------------------------------
// Act III, step 4: the verdict on the lease (words and numbers in tobSump)
// ----------------------------------------------------------------------------

/** Who would hold the ledger if the pilgrim ratified now. Render-safe. */
export function getVerdictLedger(state: TobGameState): SumpLedger {
  // Under the Flood no one keeps the meter: the drowned basin itself is what the lease now holds to.
  if (isFloodRun(state)) return 'basin';
  const eff = buildEffectiveFactionRep(state.factionRep, state.player, state.sultans);
  return getLedgerHolder(eff.chrome_zealots ?? 0);
}

/** Which of Act III's endings verdict `v` is (or was) in this run. Render-safe. */
export function getVerdictOutcomeOf(state: TobGameState, v: SumpVerdict): VerdictOutcome {
  return getVerdictOutcome(v, state.sump?.ledger ?? getVerdictLedger(state), isFloodRun(state), Boolean(state.fugitive));
}

/** Why a verdict cannot be given now, or null. Render-safe. */
export function getVerdictRefusal(state: TobGameState, v: SumpVerdict): string | null {
  const s = state.sump;
  if (!s?.mindSilenced) return 'The Cistern-Mind still holds the console';
  if (s.verdict) return 'The lease has had its answer';
  if (v === 'amend') return canChooseQuietEnding(state) ? null : 'The ledger offers no other line';
  if (v === 'ratify' && state.fugitive) return FUGITIVE_VERDICT_PROMPT.ratify;
  if (v === 'usurp' && !state.fugitive) return USURP_REFUSAL;
  if (v === 'ratify' && !s.nameKnown) return VERDICT_PROMPT.ratifyNeedsName;
  return null;
}

export function performDismissVerdictPrompt(prev: TobGameState): TobGameState {
  if (!prev.verdictPromptOpen) return prev;
  const state = cloneForMutation(prev);
  state.verdictPromptOpen = false;
  pushLog(state, 'You step back from the console. It waits.', 'info');
  return state;
}

export function performDismissVerdictCard(prev: TobGameState): TobGameState {
  if (!prev.sump?.verdict || prev.sump.verdictCardClosed) return prev;
  const state = cloneForMutation(prev);
  patchSump(state, { verdictCardClosed: true });
  return state;
}

/**
 * Gives the verdict. Ratify signs the lease as its other party (the Null Name): the Weir holds for good and
 * the ledger goes to the Templars by charter or to the towns through the Guild, by Templar standing. Shatter
 * burns the ledger: fresh ground is no longer sweetened, no Chrome Pyramid or Cherub wakes again, and the audit
 * leaves. Under the Flood, Ratify makes the drowned basin the lease's own terms (no holder) and Shatter lets the
 * tide out of fresh ground. Either settles the Sump's machinery and closes Act III. One action.
 */
export function performResolveVerdict(prev: TobGameState, v: SumpVerdict): TobGameState {
  if (prev.gameOver) return prev;
  const why = getVerdictRefusal(prev, v);
  const state = cloneForMutation(prev);
  state.verdictPromptOpen = false;
  if (why) {
    pushLog(state, `${why}.`, 'info');
    return state;
  }
  const moves: Partial<Record<FactionId, number>> = {};
  const settled = state.fugitive && v !== 'ratify' && v !== 'amend' ? getFugitiveVerdictRep(v, state.factionRep) : null;
  if (v === 'amend') {
    patchSump(state, { verdict: 'amend' });
    state.cherubBroken = true;
    if (isInDeepSump(state)) state.enemies = state.enemies.filter((e) => !e.auditTruce);
    if (state.fugitive) {
      const mark = findBoundPart(state);
      if (mark?.equipped) mark.equipped = { ...mark.equipped, bound: 'spent', description: AMENDED_SHARD_TEXT };
      if ((state.factionRep.robots ?? 0) < AMENDED_ROBOT_REP) moves.robots = AMENDED_ROBOT_REP - (state.factionRep.robots ?? 0);
    }
    pushLog(state, VERDICT_SUMMARY.amended, 'mutation');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'LEDGER AMENDED', color: '#a7f3d0' });
  } else if (v === 'usurp') {
    patchSump(state, { verdict: 'usurp' });
    const mark = findBoundPart(state);
    if (mark?.equipped) mark.equipped = { ...mark.equipped, ...SIGNATORY_SEAL };
    pushLog(state, VERDICT_SUMMARY.usurped, 'crit');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'SIGNATORY', color: '#fde047' });
  } else if (v === 'ratify') {
    const ledger = getVerdictLedger(state);
    patchSump(state, { verdict: 'ratify', ledger });
    Object.assign(moves, VERDICT_STANDING[ledger]);
    pushLog(state, VERDICT_SUMMARY[ledger], 'crit');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'LEASE RATIFIED', color: '#4ade80' });
  } else {
    patchSump(state, { verdict: 'shatter' });
    const outcome = isFloodRun(state) ? 'ebb' : state.fugitive ? 'voided' : 'shatter';
    if (outcome === 'voided') {
      const mark = findBoundPart(state);
      if (mark?.equipped) mark.equipped = { ...mark.equipped, bound: 'spent', description: SPENT_SHARD_TEXT };
    } else Object.assign(moves, VERDICT_STANDING[outcome]);
    state.cherubBroken = true;
    // Anything of the audit still standing here leaves with its charter.
    if (isInDeepSump(state)) state.enemies = state.enemies.filter((e) => !e.auditTruce);
    pushLog(state, VERDICT_SUMMARY[outcome], 'crit');
    state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'LEDGER SHATTERED', color: '#38bdf8' });
  }
  for (const [f, to] of Object.entries(settled ?? {}) as Array<[FactionId, number]>) moves[f] = to - (state.factionRep[f] ?? 0);
  for (const [f, d] of Object.entries(moves) as Array<[FactionId, number]>) {
    state.factionRep[f] = (state.factionRep[f] ?? 0) + d;
    const label = FACTION_LABELS[f as Exclude<FactionId, 'player'>] ?? f;
    pushLog(state, `${label}: ${d >= 0 ? '+' : ''}${d} standing.`, d >= 0 ? 'loot' : 'damage');
  }
  // The sanctum goes quiet at once.
  for (let i = 0; i < state.tiles.length; i++) {
    const t = state.tiles[i];
    if (t.sluice && t.liquid) state.tiles[i] = { ...t, liquid: v !== 'shatter' ? { kind: isFloodRun(state) && v !== 'amend' ? 'brackish_water' : 'water', drams: 8 } : null };
    if ((t.mistTurns ?? 0) > 0) state.tiles[i] = { ...state.tiles[i], mistTurns: 0 };
  }
  keepLedgerTerms(state);
  recordChronicleMilestone(
    state,
    'ending',
    `Verdict: ${v.toUpperCase()}`,
    `Delivered the ${v} verdict at the Deep Sump console.`,
    `verdict:${v}`
  );
  state.player.xp += VERDICT_XP;
  state.quests = state.quests.map((q) => (q.kind === 'act3' && !q.completed ? completeQuest(state, { ...q, rewardRep: 0 }) : q));
  settleLevelUps(state);
  state.pendingAudio.push('mutation');
  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}

/** Puts the name together once the pilgrim has enough of it: three fragments, two for a cipher-reading mind, or the folio. */
export function resolveCounterSignatory(state: TobGameState): void {
  if (!state.sump || state.sump.nameKnown || !state.lease) return;
  const frags = getLeaseFragmentCount(state);
  const insight = canReadSlateHere(state);
  const folio = state.player.inventory.some((i) => i.id === LEASE_FOLIO_ID);
  const path: SumpState['namePath'] = folio ? 'folio' : frags >= FRAGMENTS_NEEDED ? 'deeds' : insight && frags >= FRAGMENTS_WITH_INSIGHT ? 'insight' : undefined;
  if (!path) return;
  patchSump(state, { nameKnown: true, namePath: path });
  const who = getCounterSignatory(state.lease);
  const how =
    path === 'folio'
      ? 'You break the folio’s wax. The second signature on the Fourth Sultan’s water-lease is written out plain'
      : path === 'deeds'
        ? 'The three fragments fit: a title, the head of a name and its tail. The Fourth Sultan leased the basin'
        : 'Two fragments are enough for a mind that reads ciphers: the rest of the name falls into place. The Fourth Sultan leased the basin';
  pushLog(state, `${how}: from ${who}. Speak it at the Sump’s lease-stone.`, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'COUNTER-SIGNATORY', color: '#fde047' });
  state.pendingAudio.push('mutation');
}

/**
 * The Flood's first seal: the throat is open once the Intake-Mother is dead or on the pilgrim's side, or once
 * the pilgrim (in their own skin or a host's) stands inside the collar. Past that the brood gives the throat up
 * for its pools, so whoever went in can come out, and a host's walk opens the way for the body it left behind.
 */
export function openFloodThroat(state: TobGameState): void {
  if (!state.sump?.bandPlaced) return;
  const { ox } = getSetPieceFrame();
  const inside = inSumpRect(state.player.x, state.player.y, SUMP_LAYOUT.collar) && state.player.x - ox > SUMP_LAYOUT.plug.x;
  const mother = state.enemies.some((e) => e.name === INTAKE_MOTHER_NAME && e.hp > 0 && !e.isFollower && !e.isTemporalClone);
  if (mother && !inside) return;
  patchSump(state, { plugOpen: true });
  const pools = [FLOOD_LAYOUT.wallowIn, FLOOD_LAYOUT.wallowOut].map(sumpAt);
  for (const e of state.enemies) {
    if (!e.holds?.brood) continue;
    const far = (p: { x: number; y: number }) => Math.max(Math.abs(p.x - e.x), Math.abs(p.y - e.y));
    const pool = far(pools[0]) <= far(pools[1]) ? pools[0] : pools[1];
    e.holds = { ...e.holds, post: idxOf(pool.x, pool.y) };
  }
  pushLog(
    state,
    !mother
      ? 'Nothing holds the Sump’s throat now but brine.'
      : state.domination
        ? 'You walk in on borrowed legs, and the brood takes it that the throat is one of its own’s to mind. The Intake-Mother heaves off toward the pools: the way is open for anyone.'
        : 'You are past the Intake-Mother. With the throat already lost, the brood gives it up and makes for the pools.',
    'loot'
  );
}

/** First arrival at the Sump: the Templar audit takes up its posts, and the plug's keeper waits inside. */
export function placeSumpAudit(state: TobGameState): void {
  if (!state.sump || state.sump.bandPlaced) return;
  patchSump(state, { bandPlaced: true });
  // The ground was rolled moments ago: the wild that spawned inside the sealed collar, or in the audit's
  // camp, was never there. (Under the Flood, nothing else contests the brood's threshold either.) The keeper is the collar's only tenant, and the camp starts quiet.
  const { ox, oy } = getSetPieceFrame();
  const c = SUMP_LAYOUT.collar;
  const lead = sumpAt(SUMP_LAYOUT.lead);
  state.enemies = state.enemies.filter(
    (e) =>
      e.isFollower ||
      e.isMerchant ||
      !(
        (e.x - ox >= c.x0 && e.x - ox <= c.x1 && e.y - oy >= c.y0 && e.y - oy <= c.y1) ||
        Math.max(Math.abs(e.x - lead.x), Math.abs(e.y - lead.y)) <= 8 ||
        (isFloodRun(state) && Math.max(Math.abs(e.x - ox - SUMP_LAYOUT.plug.x), Math.abs(e.y - oy - SUMP_LAYOUT.plug.y)) <= 9)
      )
  );
  if (isFloodRun(state)) {
    placeFloodBand(state);
    return;
  }
  const tpl = ENEMY_TEMPLATES.find((t) => t.name === 'Chrome Templar Squire');
  const occupied = new Set([idxOf(state.player.x, state.player.y), ...state.enemies.map((e) => idxOf(e.x, e.y))]);
  const near = (p: { x: number; y: number }): { x: number; y: number } | null => {
    const at = sumpAt(p);
    for (let r = 0; r <= 3; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const x = at.x + dx;
          const y = at.y + dy;
          if (!inBounds(x, y) || occupied.has(idxOf(x, y))) continue;
          const t = state.tiles[idxOf(x, y)];
          if (t.kind !== 'floor' || t.feature || t.liquid) continue;
          occupied.add(idxOf(x, y));
          return { x, y };
        }
    return null;
  };
  const audit = (p: { x: number; y: number }, name?: string, carry?: { id: string; name: string; description: string }, lead = false, also?: typeof KEY_ROD): void => {
    const at = near(p);
    if (!tpl || !at) return;
    const a = buildTemplateEnemy(state, tpl, at.x, at.y, 2);
    a.auditTruce = true;
    a.post = idxOf(at.x, at.y);
    if (name) a.name = name;
    if (lead) {
      a.maxHp = Math.round(a.maxHp * 1.6);
      a.hp = a.maxHp;
      a.baseAV += 1;
      a.color = '#fde047';
    }
    for (const thing of [carry, also]) {
      if (!thing) continue;
      a.inventory = [
        ...(a.inventory ?? []),
        { id: thing.id, name: thing.name, kind: 'relic', glyph: '~', color: '#e2e8f0', weight: 0.5, valueDrams: 0, questId: ACT3_QUEST_ID, description: thing.description },
      ];
    }
    state.enemies.push(a);
  };
  const folio = isItemInWorld(state, LEASE_FOLIO_ID) ? undefined : LEASE_FOLIO;
  const rod = isItemInWorld(state, KEY_ROD_ID) ? undefined : KEY_ROD;
  if (state.fugitive) {
    // The Purge Cordon: machines that shoot, and one living bailiff at their head with everything that needs a pocket.
    patchSump(state, { cleared: true });
    audit(SUMP_LAYOUT.lead, BAILIFF_NAME, folio, true, rod);
    for (const e of state.enemies) if (e.name === BAILIFF_NAME) e.npcQuote = BAILIFF_QUOTE;
    const drone = ENEMY_TEMPLATES.find((t) => t.name === 'Cracked Survey Drone');
    for (const post of [SUMP_LAYOUT.engineer, ...SUMP_LAYOUT.posts]) {
      const at = near(post);
      if (!drone || !at) continue;
      const d = buildHashedEnemy(state, drone, idxOf(at.x, at.y), 0);
      Object.assign(d, { name: PURGE_DRONE_NAME, hp: CORDON_DRONE.hp, maxHp: CORDON_DRONE.hp, baseAV: CORDON_DRONE.av, level: CORDON_DRONE.level, xpReward: CORDON_DRONE.xpReward, bolt: CORDON_DRONE.bolt, rangedRange: 7 });
      d.holds = { post: idxOf(at.x, at.y), watch: true };
      d.purge = 'heard';
      state.enemies.push(d);
    }
  } else {
    audit(SUMP_LAYOUT.lead, LEAD_AUDITOR_NAME, folio, true);
    audit(SUMP_LAYOUT.engineer, AUDIT_ENGINEER_NAME, rod);
    for (const post of SUMP_LAYOUT.posts) audit(post);
  }
  // The plug's keeper, shut in the collar with it: whoever opens the throat meets it.
  const keeperTpl = ENEMY_TEMPLATES.find((t) => t.name === 'Mycelial Stalker');
  const kAt = state.tiles.some((t) => t.feature === 'bio_plug') ? near(SUMP_LAYOUT.keeper) : null;
  if (keeperTpl && kAt) {
    const k = buildTemplateEnemy(state, keeperTpl, kAt.x, kAt.y, 3);
    k.name = 'Sump-Keeper (Mycelial Stalker)';
    state.enemies.push(k);
  }
  if (state.fugitive) pushLog(state, CORDON_ARRIVAL, 'damage');
  else pushLog(state, `A Chrome Templar audit has staked the Sump: survey flags, a folding desk, and ${LEAD_AUDITOR_NAME} with a ledger open.`, 'info');
}

/** The Flood's tenants: Kiln Zealots in the drowned audit's camp, and the brood in the throat. */
function placeFloodBand(state: TobGameState): void {
  const taken = new Set([idxOf(state.player.x, state.player.y), ...state.enemies.map((e) => idxOf(e.x, e.y))]);
  const near = (p: { x: number; y: number }): { x: number; y: number } | null => {
    const at = sumpAt(p);
    for (let r = 0; r <= 3; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const x = at.x + dx;
          const y = at.y + dy;
          if (!inBounds(x, y) || taken.has(idxOf(x, y)) || state.tiles[idxOf(x, y)].kind !== 'floor') continue;
          taken.add(idxOf(x, y));
          return { x, y };
        }
    return null;
  };
  const place = (template: string, p: { x: number; y: number }, scale: number, holds: Omit<NonNullable<TobActor['holds']>, 'post'>): TobActor | null => {
    const tpl = ENEMY_TEMPLATES.find((t) => t.name === template);
    const at = near(p);
    if (!tpl || !at) return null;
    const a = buildTemplateEnemy(state, tpl, at.x, at.y, scale);
    a.holds = { ...holds, post: idxOf(at.x, at.y) };
    if (holds.watch) a.naturalWeapon = { ...a.naturalWeapon, basePV: a.naturalWeapon.basePV + KILN_BAND_PV, maxPV: a.naturalWeapon.maxPV + KILN_BAND_PV };
    state.enemies.push(a);
    return a;
  };
  const give = (a: TobActor | null, thing: { id: string; name: string; description: string }) => {
    if (!a || isItemInWorld(state, thing.id)) return;
    a.inventory = [
      ...(a.inventory ?? []),
      { id: thing.id, name: thing.name, kind: 'relic', glyph: '~', color: '#e2e8f0', weight: 0.5, valueDrams: 0, questId: ACT3_QUEST_ID, description: thing.description },
    ];
  };
  const prior = place('Saltback Zealot', SUMP_LAYOUT.lead, 9, { watch: true });
  if (prior) {
    prior.name = FLOOD_LEAD_NAME;
    prior.maxHp = Math.round(prior.maxHp * 1.6);
    prior.hp = prior.maxHp;
    prior.baseAV += 1;
    prior.color = '#fde047';
  }
  give(prior, FLOOD_LEASE_FOLIO);
  const breaker = place('Saltback Zealot', SUMP_LAYOUT.engineer, 9, { watch: true });
  if (breaker) breaker.name = FLOOD_ENGINEER_NAME;
  give(breaker, KEY_ROD);
  for (const post of SUMP_LAYOUT.posts) place('Zealot Acolyte', post, 11, { watch: true });

  const pool = sumpAt(FLOOD_LAYOUT.wallowIn);
  const outer = sumpAt(FLOOD_LAYOUT.wallowOut);
  const crab = (at: { x: number; y: number }, wallow: { x: number; y: number }, name: string, k: typeof INTAKE_BROOD) => {
    const a = place('Brine Crab', at, 0, { brood: true, wallow: idxOf(wallow.x, wallow.y) });
    if (!a) return;
    a.name = name;
    a.hp = a.maxHp = k.hp;
    a.baseAV = k.av;
    a.level = k.level;
    a.xpReward = k.xpReward;
    a.naturalWeapon = { ...a.naturalWeapon, diceCount: k.diceCount, diceSides: k.diceSides, basePV: k.basePV, maxPV: k.maxPV };
  };
  crab(FLOOD_LAYOUT.mother, pool, INTAKE_MOTHER_NAME, INTAKE_MOTHER);
  for (const b of FLOOD_LAYOUT.brood) crab(b, outer, INTAKE_BROOD_NAME, INTAKE_BROOD);
  pushLog(
    state,
    `Kiln Zealots have moved into a drowned Templar camp: soot-flags over survey flags, and ${FLOOD_LEAD_NAME} reading a dead auditor’s papers. Beyond them something very large fills the Sump’s throat.`,
    'info'
  );
}

/**
 * Act III, the Flood: one that holds a place. Returns whether its turn is spent keeping (or going back to) it;
 * false hands the turn to the ordinary hunt. Runs after carrion, so meat still draws the brood. No RNG.
 */
export function keepHeldPlace(state: TobGameState, npc: TobActor, target: TobActor | null, dist: number, sees: boolean): boolean {
  const h = npc.holds;
  if (!h || npc.provoked) return false;
  let goal = h.post;
  if (h.brood) {
    // The brood eats together: one at a meal draws the rest off to it.
    const feeder = state.enemies.find((e) => e.id !== npc.id && e.holds?.brood && e.feeding && e.hp > 0);
    if (feeder && !(target && sees && dist <= 1)) {
      if (Math.max(Math.abs(feeder.x - npc.x), Math.abs(feeder.y - npc.y)) > 1) walkTowardTile(state, npc, idxOf(feeder.x, feeder.y));
      npc.energy -= 100;
      return true;
    }
    if ((npc.calmTurns ?? 0) > 0 && h.wallow !== undefined && !state.sump?.plugOpen) goal = h.wallow;
  }
  if (target && sees && (dist <= HOLD_REACH || npc.hp < npc.maxHp || (h.watch && (target.isPlayer || target.isFollower || target.isDormantBody)))) return false;
  if (goal !== idxOf(npc.x, npc.y)) walkTowardTile(state, npc, goal);
  npc.aiState = 'idle';
  npc.energy -= 100;
  return true;
}

/** An auditor at truce sees the pilgrim (fixed sight: range and line, no dice). */
function auditorSeesPilgrim(state: TobGameState): boolean {
  return state.enemies.some(
    (e) =>
      e.auditTruce &&
      !e.provoked &&
      e.hp > 0 &&
      !e.asleep &&
      Math.max(Math.abs(e.x - state.player.x), Math.abs(e.y - state.player.y)) <= getNpcSpotRange(state, e) &&
      hasTileLineOfSight(state.tiles, MAP_W, MAP_H, e.x, e.y, state.player.x, state.player.y, isSightBlocked)
  );
}

/**
 * The cordon: stepping into the collar's ground while an auditor at truce can see you, without clearance.
 * The first time is a warning and the step is refused at no cost; after that the step is taken and the band
 * draws. Returns a state to hand back (the refusal), or null to let the move go on.
 */
export function checkSumpCordon(state: TobGameState, nx: number, ny: number): TobGameState | null {
  if (!state.sump?.bandPlaced || state.sump.cleared || !isInDeepSump(state) || !getAct3Quest(state)) return null;
  const { ox, oy } = getSetPieceFrame();
  if (!isInCordon(nx - ox, ny - oy) || isInCordon(state.player.x - ox, state.player.y - oy)) return null;
  if (!auditorSeesPilgrim(state)) return null;
  if (!state.sump.warned) {
    patchSump(state, { warned: true });
    pushLog(state, `${LEAD_AUDITOR_NAME}: ${CORDON_WARNING}`, 'damage');
    return state;
  }
  for (const e of state.enemies) if (e.auditTruce && !e.provoked) provokeActor(state, e);
  pushLog(state, CORDON_BROKEN, 'crit');
  return null;
}

/** Whether the Lead Auditor sells clearance, and if not why; 'Not now' hides the choice. Render-safe. */
export function getClearanceOffer(state: TobGameState, npc: TobActor): string | null {
  return getClearanceRefusal({
    isLeadAuditor: Boolean(npc.auditTruce) && npc.name === LEAD_AUDITOR_NAME && isInDeepSump(state),
    questOpen: Boolean(getAct3Quest(state)),
    cleared: Boolean(state.sump?.cleared),
    provoked: Boolean(npc.provoked) || isHostileToPlayer(state, npc),
    templarRep: (state.factionRep.chrome_zealots ?? 0) + getBodyStandingWith(state, 'chrome_zealots'),
    ego: getActorEffectiveEgo(state.player),
    drams: getPilotBody(state).waterDrams,
  });
}

export function performBuyClearance(prev: TobGameState, npcId: string): TobGameState {
  const npc = prev.enemies.find((e) => e.id === npcId);
  if (prev.gameOver || !npc) return prev;
  const why = getClearanceOffer(prev, npc);
  const state = cloneForMutation(prev);
  if (why) {
    pushLog(state, why === 'Not now' ? `${npc.name} has nothing to sell you.` : `${npc.name} closes the ledger: ${why}.`, 'info');
    return state;
  }
  getPilotBody(state).waterDrams -= CLEARANCE_DRAMS;
  state.factionRep.merchants = (state.factionRep.merchants ?? 0) - CLEARANCE_GUILD_REP;
  patchSump(state, { cleared: true });
  const talked = (state.factionRep.chrome_zealots ?? 0) < 0 && getActorEffectiveEgo(state.player) >= CLEARANCE_EGO;
  const who = state.enemies.find((e) => e.id === npcId);
  if (who) who.npcQuote = talked ? 'Hm. You do not sound like a thief. Clearance granted; mind the plug.' : 'Clearance granted. The intake is yours to inspect. Mind the plug.';
  pushLog(
    state,
    `You pay the Templars’ tithe on the basin’s water (-${CLEARANCE_DRAMS} drams, -${CLEARANCE_GUILD_REP} Water Guild): inspection clearance${talked ? ', talked out of a sceptic' : ''}.`,
    'water'
  );
  return state;
}

/** Bumping one of the Sump's seals. Returns the state to hand back, or null if the tile is not a seal. */
export function workSumpSeal(state: TobGameState, nx: number, ny: number): TobGameState | null {
  const i = idxOf(nx, ny);
  const tile = state.tiles[i];
  if (tile.kind !== 'furniture') return null;
  const spend = () => {
    state.player.energy -= 100;
    advanceScheduler(state);
    checkQuestProgress(state);
    return state;
  };
  if (tile.feature === 'bio_plug') {
    const w = getActorWeapons(state.player)[0];
    let dmg = w ? w.dmgBonus : 0;
    for (let d = 0; d < (w?.diceCount ?? 1); d++) dmg += randInt(state, 1, w?.diceSides ?? 3);
    dmg = Math.max(1, dmg);
    const left = Math.max(0, (state.sump?.plugHp ?? PLUG_HP) - dmg);
    patchSump(state, { plugHp: left });
    state.recentPopups.push({ x: nx, y: ny, text: `-${dmg}`, color: '#c084fc' });
    if (left <= 0) {
      state.tiles[i] = { ...tile, kind: 'floor', feature: undefined, liquid: null };
      pushLog(state, 'You cut the last of the Bio-Plug out of the throat. It slumps, wet and grey, and the Sump breathes cold air at you.', 'crit');
      state.pendingAudio.push('clang');
    } else {
      const spore = randInt(state, PLUG_SPORE_DAMAGE[0], PLUG_SPORE_DAMAGE[1]);
      state.player.hp -= spore;
      state.player.poisonTurns = (state.player.poisonTurns ?? 0) + PLUG_SPORE_POISON;
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `-${spore} SPORES`, color: '#86efac' });
      pushLog(state, `You hack at the Bio-Plug (-${dmg}, ${left} left). It coughs spores in your face (-${spore} HP, poisoned).`, 'combat');
      if (state.player.hp <= 0 && killPlayer(state, 'Choked by the Bio-Plug’s spores', { kind: 'spores', killerName: 'Bio-Plug' })) return state;
    }
    return spend();
  }
  if (tile.feature === 'lease_stone') {
    resolveCounterSignatory(state);
    if (!state.sump?.nameKnown || !state.lease) {
      pushLog(state, 'The lease-stone’s first panel bears the Fourth Sultan’s seal. The second waits blank for the other party’s name, and you do not have it.', 'info');
      return state;
    }
    if (state.sump.drained) {
      pushLog(state, 'Both panels of the lease-stone are lit. It has heard the name.', 'info');
      return state;
    }
    patchSump(state, { drained: true });
    state.player.xp += 150;
    state.recentPopups.push({ x: nx, y: ny, text: 'SHAFT DRAINS', color: '#38bdf8' });
    pushLog(state, `You speak ${getCounterSignatory(state.lease)} to the lease-stone. The second panel lights, and somewhere below the collar a great volume of water goes down a drain it has waited a dynasty to use (+150 XP).`, 'crit');
    state.pendingAudio.push('mutation');
    settleLevelUps(state);
    return spend();
  }
  if (tile.feature === 'manifold_governor') {
    const w = getActorWeapons(state.player)[0];
    let dmg = w ? w.dmgBonus : 0;
    for (let d = 0; d < (w?.diceCount ?? 1); d++) dmg += randInt(state, 1, w?.diceSides ?? 3);
    damageGovernor(state, nx, ny, Math.max(1, dmg), 'You smash at the Manifold Governor');
    if (state.tiles[i].feature === 'manifold_governor') {
      state.player.temp = Math.min(BODY_TEMP_MAX, state.player.temp + GOVERNOR_SCALD_HEAT);
      pushLog(state, 'A bleed-valve spits scalding steam at you.', 'damage');
    }
    return spend();
  }
  if (tile.feature === 'verdict_console') {
    const mind = state.enemies.find((e) => e.bossId === 'cistern_mind' && e.hp > 0);
    if (state.sump?.mindSilenced || !mind) {
      if (!state.sump?.mindSilenced) patchSump(state, { mindSilenced: 'broken' });
      if (state.sump?.verdict) {
        pushLog(state, 'The console is dark. The lease has had its answer.', 'info');
        return state;
      }
      // The choice costs no time until it is made.
      state.verdictPromptOpen = true;
      return state;
    }
    const why = getConsoleRefusal({
      nameKnown: Boolean(state.sump?.nameKnown),
      int: getActorEffectiveInt(state.player),
      telepath: readsMinds(state.player.mutations),
    });
    if (why) {
      pushLog(state, `${why}.`, 'info');
      return state;
    }
    const lapsed = state.sump?.consoleWorkTurn !== undefined && state.turn - state.sump.consoleWorkTurn > CONSOLE_LAPSE;
    const work = (lapsed ? 0 : state.sump?.consoleWork ?? 0) + 1;
    if (lapsed && (state.sump?.consoleWork ?? 0) > 0) pushLog(state, 'The console has timed your session out. You start again.', 'info');
    patchSump(state, { consoleWork: work, consoleWorkTurn: state.turn });
    if (work >= CONSOLE_WORK) {
      // Administrative hold: the Mind folds itself down into the sluice and is gone. Not a kill.
      state.enemies = state.enemies.filter((e) => e.id !== mind.id);
      patchSump(state, { mindSilenced: 'override', consoleWork: 0 });
      state.player.xp += 600;
      pushLog(state, `You countersign as the lease’s other party and order an administrative hold. The Cistern-Mind stops mid-motion, folds its sluice-arms, and sinks into the channel beneath it (+600 XP).`, 'crit');
      state.pendingAudio.push('mutation');
      settleLevelUps(state);
    } else {
      pushLog(state, `You work the console, countersigning line by line (${work}/${CONSOLE_WORK}). The Mind knows what you are doing.`, 'mutation');
    }
    return spend();
  }
  if (tile.feature === 'pressure_gate') {
    const rod = state.player.inventory.some((it) => it.id === KEY_ROD_ID);
    const sharp = getActorEffectiveInt(state.player) >= GATE_TINKER_INT;
    const bar = sharp ? getCostBar(state.player, GATE_TINKER_BITS, 'C', 1) : `Needs INT ${GATE_TINKER_INT}`;
    if (!rod && bar) {
      pushLog(state, `The Pressure Gate’s valve takes a hexagonal key-rod, ${isFloodRun(state) ? `which ${FLOOD_ENGINEER_NAME} took off a drowned Templar` : 'which a Templar engineer would carry'}; or a tinker’s hand (INT ${GATE_TINKER_INT} and ${GATE_TINKER_BITS} bits: ${bar}). The walls either side are only stone.`, 'info');
      return state;
    }
    if (rod) {
      state.player.inventory = state.player.inventory.filter((it) => it.id !== KEY_ROD_ID);
      pushLog(state, 'You seat the key-rod and lean on it. The valve cycles with a sigh, and the Pressure Gate swings up off the shaft. The rod stays in the housing.', 'crit');
    } else {
      payTinkerCost(state.player, GATE_TINKER_BITS, 'C', 1);
      pushLog(state, `You open the valve housing and bridge its cycle by hand (-${GATE_TINKER_BITS} bits). The Pressure Gate swings up off the shaft.`, 'crit');
    }
    state.tiles[i] = { ...tile, kind: 'floor', feature: undefined };
    patchSump(state, { gateOpen: true });
    state.pendingAudio.push('clang');
    return spend();
  }
  return null;
}

/** Act III: the Sump's later deeds, told during Act III. Lease lines first, favours once all else is told. */
export function getNextLaterDeed(state: TobGameState, npc: TobActor, kind: 'lease' | 'favour') {
  const order = [...(state.sultans ?? [])].sort(
    (a, b) => Number(b.faction === npc.faction) - Number(a.faction === npc.faction) || a.index - b.index
  );
  for (const s of order)
    for (const d of getLaterDeeds(s))
      if (d.kind === kind && !state.discoveredLoreIds.includes(d.key)) return { key: d.key, sultanIdx: s.index, kind: 'deed' as const, text: d.text };
  return null;
}

/** A codex of a Sultan who keeps a lease fragment, read (or read again) during Act III, gives it up. */
export function readLeaseMargin(state: TobGameState, sultanIdx: number | undefined): void {
  if (typeof sultanIdx !== 'number' || !getAct3Quest(state)) return;
  const d = getLaterDeeds(state.sultans?.[sultanIdx] ?? {}).find((x) => x.leaseFragment !== undefined);
  if (!d || state.discoveredLoreIds.includes(d.key)) return;
  state.discoveredLoreIds = [...state.discoveredLoreIds, d.key];
  pushLog(state, `Read with the lease in mind, a later hand in the margin: “${d.text}”`, 'mutation');
}
