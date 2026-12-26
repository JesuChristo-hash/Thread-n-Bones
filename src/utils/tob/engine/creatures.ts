/**
 * Caverns of Tob engine: how a creature takes its turn.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { SPORE_PUFFER_GLOWCRUST_CHANCE, hasCondition } from '../tobBody';
import { ANTI_LOCK_EXTRA_TURNS } from '../tobSideQuests';
import { isActorUnderNormality } from '../tobChrono';
import { COMPANION_DRINK_AT, COMPANION_SHOT_RANGE, getDraughtHeal, pickDraught } from '../tobCompanions';
import { isChromePyramid } from '../tobEndgame';
import { areActorsHostile, hasTileLineOfSight, selectNpcTarget } from '../tobFactions';
import { FEUD_WAKE_RANGE } from '../tobFeuds';
import { WOUND_TOUGHNESS_FLOOR } from '../tobFoulAir';
import { buildEffectiveFactionRep } from '../tobHistory';
import type { GridPoint } from '../tobPathfinding';
import { SPOT_RANGE } from '../tobStealth';
import type { TobActor, TobGameState } from './model';
import {
  MAP_H,
  MAP_W,
  getActorAt,
  idxOf,
  inBounds,
  isHostileToPlayer,
  isSightBlocked,
  isWalkableTile,
  nextRand,
  pushLog,
  randInt,
} from './core';
import { AMMO_LABELS } from './defs';
import {
  getActorMoveCost,
  getDiseaseExposureChance,
  getMissileAmmoKind,
  getShotsLeft,
  hasCybernetic,
  hasRespiratorGear,
  rollToughnessSave,
} from './stats';
import { infectActorCondition } from './body';
import { isZoneTileWalkable } from './joinery';
import { isMindSpared, keepHeldPlace, runCisternMind } from './sump';
import {
  PYRAMID_LOCK_TURNS,
  PYRAMID_SHIELD_REST,
  getPyramidSalvoTiles,
  PYRAMID_SALVO_DAMAGE,
  distortNeighbour,
  landGuardianBlow,
  markGuardianBlow,
  payForSalvo,
  getStrikeTurn,
  isCherub,
  runCherubReaping,
} from './bosses';
import { followRoutine, walkTowardTile } from './towns';
import { getNpcSpotRange } from './stealth';
import { handleEnemyDeath, isOutOfPhaseWith, resolveHostileMentalAttack, resolveMeleeAttack } from './combat';
import {
  MISSILE_STREAKS,
  checkShot,
  fireEnemyBolt,
  getPlayerMissileWeapon,
  hasClearShot,
  hasFairShot,
  looseVolley,
  noteShot,
} from './missiles';
import { getOriginalBody, killPlayer } from './domination';
import { getSparedQuarryNames } from './companions';
import { crumbleRisen, feedOnCarrion, trailFire } from './corpses';
import { useEchoAbility } from './scheduler';
import { workDoor } from './doors';
import { getPerilTiles, stepOffPeril } from './peril';
import { soakWard } from './vows';

/** How far round an obstacle a creature will look when the straight way is shut: a pillar, a wall's corner. */
const DETOUR_REACH = 6;

/**
 * The first step of the shortest way round to (tx, ty), over open ground clear of others and of acid and lava.
 * A target further off than DETOUR_REACH steps is headed for by way of the nearest ground to it within reach,
 * so long as that is nearer than here; null if there is none. No RNG.
 */
function findDetourStep(state: TobGameState, actor: TobActor, tx: number, ty: number): GridPoint | null {
  const goal = idxOf(tx, ty);
  const start = idxOf(actor.x, actor.y);
  const first = new Map<number, number>([[start, -1]]);
  let frontier = [start];
  let nearest = -1;
  let nearestDist = (tx - actor.x) ** 2 + (ty - actor.y) ** 2;
  for (let d = 0; d < DETOUR_REACH && frontier.length > 0; d++) {
    const next: number[] = [];
    for (const i of frontier) {
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]]) {
        const x = (i % MAP_W) + dx;
        const y = Math.floor(i / MAP_W) + dy;
        if (!inBounds(x, y)) continue;
        const n = idxOf(x, y);
        if (first.has(n)) continue;
        const lead = i === start ? n : first.get(i)!;
        if (n === goal) return lead === goal && getActorAt(state, x, y) ? null : { x: lead % MAP_W, y: Math.floor(lead / MAP_W) };
        const t = state.tiles[n];
        if (!isWalkableTile(t.kind) || (t.forceWallTurns ?? 0) > 0 || t.liquid?.kind === 'acid' || t.liquid?.kind === 'lava' || getActorAt(state, x, y)) continue;
        first.set(n, lead);
        next.push(n);
        const dist = (tx - x) ** 2 + (ty - y) ** 2;
        if (dist < nearestDist) {
          nearestDist = dist;
          nearest = lead;
        }
      }
    }
    frontier = next;
  }
  return nearest < 0 ? null : { x: nearest % MAP_W, y: Math.floor(nearest / MAP_W) };
}

export function stepToward(state: TobGameState, actor: TobActor, tx: number, ty: number): void {
  if ((actor.pinnedTurns ?? 0) > 0) return;
  const stepX = Math.sign(tx - actor.x);
  const stepY = Math.sign(ty - actor.y);
  const candidates: Array<[number, number]> = [
    [stepX, stepY],
    [stepX, 0],
    [0, stepY],
  ];
  // Terrain across the straight way: the short way round it, before any sidestep (which would only step back
  // again next turn). One pillar once held a hunting Automaton two tiles off for good. Someone else in the way
  // is still a queue: creatures do not flow round each other to surround.
  const ahead = idxOf(actor.x + stepX, actor.y + stepY);
  if ((stepX || stepY) && inBounds(actor.x + stepX, actor.y + stepY) && !isWalkableTile(state.tiles[ahead].kind) && state.tiles[ahead].kind !== 'door') {
    const round = findDetourStep(state, actor, tx, ty);
    if (round) {
      actor.x = round.x;
      actor.y = round.y;
      return;
    }
  }
  for (const [dx, dy] of candidates) {
    if (dx === 0 && dy === 0) continue;
    const nx = actor.x + dx;
    const ny = actor.y + dy;
    if (!inBounds(nx, ny)) continue;
    const stepTile = state.tiles[idxOf(nx, ny)];
    if (!isWalkableTile(stepTile.kind) || ((stepTile.forceWallTurns ?? 0) > 0 && (actor.phaseTurns ?? 0) <= 0)) continue;
    if (getActorAt(state, nx, ny)) continue;
    actor.x = nx;
    actor.y = ny;
    return;
  }
  // No open ground that way: deal with a shut door if one is what stands between.
  for (const [dx, dy] of candidates) {
    if ((dx || dy) && inBounds(actor.x + dx, actor.y + dy) && state.tiles[idxOf(actor.x + dx, actor.y + dy)].kind === 'door') {
      workDoor(state, actor, actor.x + dx, actor.y + dy);
      return;
    }
  }
}

/** A badly hurt companion drinks the best draught in its pack. Costs its turn. */
function drinkWhenHurt(state: TobGameState, npc: TobActor): boolean {
  if (npc.hp > npc.maxHp * COMPANION_DRINK_AT) return false;
  const draught = pickDraught(npc.inventory);
  if (!draught) return false;
  const before = npc.hp;
  npc.hp = Math.min(npc.maxHp, npc.hp + getDraughtHeal(draught));
  npc.bleedTurns = 0;
  if (draught.tonicKind === 'cure') npc.poisonTurns = 0;
  npc.inventory = npc.inventory.filter((it) => it.id !== draught.id);
  pushLog(state, `${npc.name} takes ${draught.name} (+${npc.hp - before} HP).`, 'mutation');
  state.recentPopups.push({ x: npc.x, y: npc.y, text: `+${npc.hp - before} HP`, color: '#4ade80' });
  return true;
}

/**
 * A companion looses its own bolt, or the missile weapon it holds while the shots it was given last, at the
 * marked foe first and then the nearest. Only over a clear line: it never fires through anyone.
 */
function shootAsCompanion(state: TobGameState, npc: TobActor, hostiles: TobActor[], marked?: TobActor): boolean {
  const missile = npc.isTemporalClone ? null : getPlayerMissileWeapon(npc);
  const ammoKind = missile && getMissileAmmoKind(missile);
  const armed = Boolean(missile && getShotsLeft(npc, missile) > 0);
  const innate = npc.rangedRange && (npc.aiRole === 'turret' || npc.aiRole === 'skirmisher') ? npc.rangedRange : 0;
  const range = Math.max(armed ? COMPANION_SHOT_RANGE : 0, innate);
  if (range === 0) return false;
  const far = (h: TobActor) => Math.max(Math.abs(h.x - npc.x), Math.abs(h.y - npc.y));
  const target = hostiles
    .filter((h) => far(h) >= 2 && far(h) <= range && checkShot(state, npc, h.x, h.y).verdict === 'clear')
    .sort((a, b) => Number(b.id === marked?.id) - Number(a.id === marked?.id) || far(a) - far(b))[0];
  if (!target) return false;

  if (innate > 0 && far(target) <= innate) {
    if (npc.aiRole === 'turret') {
      const spring = npc.bolt ?? { name: 'laser pulse', dice: 1, sides: 8, bonus: 2, thermal: true };
      fireEnemyBolt(state, npc, target, spring.name, spring.dice, spring.sides, spring.bonus, Boolean(spring.thermal));
      return true;
    }
    if (nextRand(state) < 0.6) {
      const bolt = npc.bolt ?? { name: 'sun-bolt', dice: 1, sides: 6, bonus: 2 };
      fireEnemyBolt(state, npc, target, bolt.name, bolt.dice, bolt.sides, bolt.bonus, Boolean(bolt.thermal));
      return true;
    }
  }
  if (!armed || !missile || !ammoKind) return false;
  state.pendingAudio.push('fire');
  noteShot(state, npc, target, 'bolt', MISSILE_STREAKS[ammoKind]);
  looseVolley(state, npc, target);
  if (getShotsLeft(npc, getPlayerMissileWeapon(npc)) <= 0) pushLog(state, `${npc.name} is out of ${AMMO_LABELS[ammoKind].toLowerCase()}.`, 'info');
  return true;
}

export function takeNpcTurn(state: TobGameState, npc: TobActor): void {
  if (npc.animated?.crumblesAt !== undefined && state.turn >= npc.animated.crumblesAt) {
    crumbleRisen(state, npc);
    return;
  }
  if ((npc.stunTurns ?? 0) > 0 || (npc.freezeTurns ?? 0) > 0) {
    npc.energy -= 100;
    return;
  }
  if ((npc.specialCooldown ?? 0) > 0) {
    npc.specialCooldown = (npc.specialCooldown ?? 1) - 1;
  }
  if (npc.bleedTurns > 0) {
    npc.bleedTurns -= 1;
    npc.hp -= 1;
    if (npc.hp <= 0) {
      handleEnemyDeath(state, npc);
      return;
    }
  }

  // A feud holds its standoff until the pilgrim comes near enough to see it, or someone draws blood.
  if (npc.feud?.waiting) {
    if (Math.max(Math.abs(npc.x - state.player.x), Math.abs(npc.y - state.player.y)) > FEUD_WAKE_RANGE && npc.hp >= npc.maxHp) {
      npc.energy -= 100;
      return;
    }
    const key = npc.feud.key;
    for (const e of state.enemies) if (e.feud?.key === key) e.feud = { ...e.feud, waiting: false };
    pushLog(state, 'The standoff breaks: the two bands fall on each other.', 'combat');
  }

  // Phase 12.3: traders idle at their stalls until provoked or until their faction turns on you.
  // Quirk batch 6: at peace, they keep their routine instead: work by day, bed by night.
  if (npc.isDormantBody || (npc.isMerchant && !isHostileToPlayer(state, npc))) {
    if (!npc.isDormantBody) followRoutine(state, npc);
    npc.energy -= 100;
    return;
  }
  // Act III: an auditor at truce keeps its post, unless something it would fight comes within three steps.
  if (npc.auditTruce && !npc.provoked && !isHostileToPlayer(state, npc)) {
    const threat = state.enemies.some(
      (e) => e.id !== npc.id && e.hp > 0 && Math.max(Math.abs(e.x - npc.x), Math.abs(e.y - npc.y)) <= 3 && areActorsHostile(npc, e, state.factionRep)
    );
    if (!threat) {
      // Back to the post after seeing something off.
      if (npc.post !== undefined && npc.post !== idxOf(npc.x, npc.y)) walkTowardTile(state, npc, npc.post);
      npc.energy -= 100;
      return;
    }
  }

  if (npc.isFollower) {
    // Won over mid-swing: whatever it had marked is let go.
    if (npc.windup) npc.windup = null;
    if (npc.aiRole === 'decoy') {
      npc.energy -= 100;
      return;
    }
    // Off ground that is about to be struck before anything else, orders to hold it included.
    const peril = getPerilTiles(state);
    if (stepOffPeril(state, npc, peril)) {
      npc.energy -= getActorMoveCost(npc);
      return;
    }
    if (drinkWhenHurt(state, npc)) {
      npc.energy -= 100;
      return;
    }
    // Companions know the pilgrim's work: runaways to be brought round alive are left alone unless marked,
    // and so, to anyone Tally-00 has taught, is the Cistern-Mind. One told to yield strikes only the marked foe.
    const spare = getSparedQuarryNames(state);
    const hostiles = state.enemies.filter(
      (e) =>
        e.id !== npc.id && e.hp > 0 && areActorsHostile(npc, e, state.factionRep) &&
        (e.id === state.lockedTargetId || (!npc.standDown && !spare.has(e.name) && !isMindSpared(state, e)))
    );
    let nearest: TobActor | null = null;
    let bestD = Infinity;
    for (const h of hostiles) {
      const d = Math.max(Math.abs(h.x - npc.x), Math.abs(h.y - npc.y));
      if (d < bestD) {
        bestD = d;
        nearest = h;
      }
    }
    // The pilgrim's target lock is an order: companions close on it before anything else.
    const marked = hostiles.find((h) => h.id === state.lockedTargetId);
    const markedD = marked ? Math.max(Math.abs(marked.x - npc.x), Math.abs(marked.y - npc.y)) : Infinity;
    if (npc.holdZone && npc.holdZone !== state.zoneName) npc.holdZone = undefined;
    if (npc.holdZone) {
      // Holding: strike what is adjacent (the marked foe first) or shoot what is in range, never take a step.
      const struck = markedD === 1 ? marked : bestD === 1 ? nearest : null;
      if (struck) resolveMeleeAttack(state, npc, struck);
      else shootAsCompanion(state, npc, hostiles, marked);
      npc.energy -= 100;
      return;
    }
    if (marked && markedD <= 8) {
      nearest = marked;
      bestD = markedD;
    }
    const prevFx = npc.x;
    const prevFy = npc.y;
    // Never into a marked blow either: it waits at the edge for it to land.
    const advance = (x: number, y: number) => {
      stepToward(state, npc, x, y);
      if (peril.has(idxOf(npc.x, npc.y)) && !peril.has(idxOf(prevFx, prevFy))) {
        npc.x = prevFx;
        npc.y = prevFy;
      }
    };
    if (npc.isTemporalClone && nearest && useEchoAbility(state, npc, hostiles, nearest, bestD)) {
      npc.energy -= 100;
      return;
    }
    if (nearest && bestD === 1) {
      resolveMeleeAttack(state, npc, nearest);
      npc.energy -= 100;
    } else if (shootAsCompanion(state, npc, hostiles, marked)) {
      npc.energy -= 100;
    } else if (nearest && bestD <= 8) {
      advance(nearest.x, nearest.y);
      trailFire(state, npc, prevFx, prevFy);
      npc.energy -= npc.x !== prevFx || npc.y !== prevFy ? getActorMoveCost(npc) : 100;
    } else {
      const pDist = Math.max(Math.abs(state.player.x - npc.x), Math.abs(state.player.y - npc.y));
      if (pDist > 2) advance(state.player.x, state.player.y);
      trailFire(state, npc, prevFx, prevFy);
      npc.energy -= npc.x !== prevFx || npc.y !== prevFy ? getActorMoveCost(npc) : 100;
    }
    return;
  }

  // Phase 6.1/6.4: Decentered N×N Faction AI Targeting + Engraved Sultan Rep Aura
  const effRep = buildEffectiveFactionRep(state.factionRep, state.player, state.sultans);
  const allActors: TobActor[] = [state.player, ...state.enemies];
  // Quirk batch 6: darkness (and an eyeless hide) shortens how far it first picks out the pilgrim's side.
  const spot = getNpcSpotRange(state, npc);
  let { target: targetActor, dist, seesTarget } = selectNpcTarget(
    npc,
    allActors,
    effRep,
    state.tiles,
    MAP_W,
    MAP_H,
    isSightBlocked,
    SPOT_RANGE,
    (cand) => (cand.isPlayer || cand.isFollower ? spot : SPOT_RANGE)
  );

  // A dominator's abandoned body is helpless, not invisible: foes of the player will go for it. One sealed in the
  // Golem's cockpit lies nowhere on the map.
  const emptyBody = state.domination?.cockpit ? null : getOriginalBody(state);
  if (emptyBody && emptyBody.hp > 0) {
    const bodyDist = Math.max(Math.abs(emptyBody.x - npc.x), Math.abs(emptyBody.y - npc.y));
    if (
      bodyDist <= 9 &&
      (!seesTarget || bodyDist < dist) &&
      areActorsHostile(npc, { ...emptyBody, isDormantBody: false }, effRep) &&
      hasTileLineOfSight(state.tiles, MAP_W, MAP_H, npc.x, npc.y, emptyBody.x, emptyBody.y, isSightBlocked)
    ) {
      targetActor = emptyBody;
      dist = bodyDist;
      seesTarget = true;
    }
  }

  if (targetActor && seesTarget) {
    npc.aiState = 'hunting';
    npc.lastSeenPlayer = { x: targetActor.x, y: targetActor.y };
  }

  // Phase 2.4: Distinct AI Behaviors (Puffer, Turret, Skirmisher, Boss)
  if (npc.aiRole === 'puffer') {
    if (targetActor && seesTarget && dist <= 2 && (npc.specialCooldown ?? 0) <= 0) {
      npc.specialCooldown = 3;
      const observedBurst = state.visible[idxOf(npc.x, npc.y)] === 1;
      if (observedBurst) {
        pushLog(state, `The ${npc.name} vents a billowing violet spore cloud!`, 'mutation');
        state.recentPopups.push({ x: npc.x, y: npc.y, text: 'SPORE BURST', color: '#d946ef' });
      }
      const victims: TobActor[] = [state.player, ...state.enemies].filter(
        (a) =>
          a.id !== npc.id &&
          a.faction !== 'hive' &&
          a.faction !== 'robots' &&
          a.faction !== 'oozes' &&
          a.hp > 0 &&
          Math.max(Math.abs(a.x - npc.x), Math.abs(a.y - npc.y)) <= 2
      );
      for (const v of victims) {
        if (v.isPlayer && (v.forceBubbleTurns ?? 0) > 0) {
          pushLog(state, 'Your Force Bubble seals out the spore cloud!', 'mutation');
          continue;
        }
        if (isOutOfPhaseWith(v, npc)) continue;
        const sporeSave = rollToughnessSave(v, 12, () => nextRand(state));
        const sporeDmg = sporeSave.success ? 3 : 5;
        const sporePoison = sporeSave.success ? 1 : 3;
        v.hp -= sporeDmg;
        v.poisonTurns = Math.max(v.poisonTurns ?? 0, sporePoison);
        if (observedBurst || v.isPlayer) {
          state.recentPopups.push({ x: v.x, y: v.y, text: `-${sporeDmg} SPORES`, color: '#d946ef' });
        }
        if (v.isPlayer) {
          pushLog(
            state,
            sporeSave.success
              ? `Your constitution dulls the spore cloud (-${sporeDmg} HP, brief poison).`
              : `Toxic spores sear your lungs (-${sporeDmg} HP, Poisoned)!`,
            'damage'
          );
          if (
            !v.golem &&
            !hasCondition(v, 'glowcrust') &&
            !hasCybernetic(v, 'filter_lung') &&
            !hasRespiratorGear(v) &&
            nextRand(state) <
              Math.max(
                SPORE_PUFFER_GLOWCRUST_CHANCE * WOUND_TOUGHNESS_FLOOR,
                getDiseaseExposureChance(v, SPORE_PUFFER_GLOWCRUST_CHANCE)
              )
          ) {
            infectActorCondition(state, v, 'glowcrust');
          }
          if (v.hp <= 0) {
            killPlayer(state, `Suffocated by a Spore Puffer in ${state.zoneName}`, {
              kind: 'spores',
              killerName: 'Spore Puffer',
              killerFaction: npc.faction,
            });
          }
        } else if (v.hp <= 0) {
          handleEnemyDeath(state, v, npc);
        }
      }
      npc.energy -= 100;
      return;
    }
    if (targetActor && dist === 1) {
      resolveMeleeAttack(state, npc, targetActor);
    }
    npc.energy -= 100;
    return;
  }

  if (npc.aiRole === 'turret') {
    const maxR = npc.rangedRange ?? 7;
    if (targetActor && seesTarget && dist <= maxR && hasClearShot(state, npc, targetActor)) {
      fireEnemyBolt(state, npc, targetActor, 'laser pulse', 1, 8, 2, true);
    }
    npc.energy -= 100;
    return;
  }

  if (isCherub(npc) && npc.hp <= Math.floor(npc.maxHp / 2) && (npc.bossPhase ?? 1) < 2) {
    npc.bossPhase = 2;
    npc.quickness += 20;
    npc.specialCooldown = 0;
    pushLog(
      state,
      `PHASE II: ${npc.name}'s chrome carapace fractures, venting a blinding Sultanic shockwave (+20 QN)!`,
      'crit'
    );
    state.recentPopups.push({ x: npc.x, y: npc.y, text: 'PHASE II: OVERCLOCK', color: '#fde047' });
    state.pendingAudio.push('mutation');
    const shockTargets = [state.player, ...state.enemies].filter(
      (a) => a.id !== npc.id && a.hp > 0 && Math.max(Math.abs(a.x - npc.x), Math.abs(a.y - npc.y)) <= 3
    );
    for (const st of shockTargets) {
      const sdmg = randInt(state, 5, 10);
      st.hp -= soakWard(state, st, sdmg);
      st.temp = (st.temp ?? 25) + 40;
      state.recentPopups.push({ x: st.x, y: st.y, text: `-${sdmg} NOVA`, color: '#fb923c' });
      if (st.isPlayer && st.hp <= 0) {
        killPlayer(state, `Vaporized by ${npc.name}'s Phase II shockwave`, {
          kind: 'blast',
          killerName: npc.name,
          killerFaction: npc.faction,
        });
      } else if (!st.isPlayer && st.hp <= 0) {
        handleEnemyDeath(state, st, npc);
      }
    }
    npc.energy -= 100;
    return;
  }

  if (isChromePyramid(npc)) {
    const underNorm = isActorUnderNormality(state.tiles[idxOf(npc.x, npc.y)], npc);
    // Once down, the field recharges before it can snap back: a window worth waiting for. Without one it was
    // up four turns in five, and its fights were lost to attrition rather than to anything the pilgrim did.
    if ((npc.forceBubbleTurns ?? 0) > 0) npc.shieldDownAt = undefined;
    else if (npc.shieldDownAt === undefined) {
      npc.shieldDownAt = state.turn;
      if (state.visible[idxOf(npc.x, npc.y)] === 1) {
        state.recentPopups.push({ x: npc.x, y: npc.y, text: 'SHIELD DOWN!', color: '#38bdf8' });
        pushLog(state, `The ${npc.name}'s forcefield gutters out. It needs ${PYRAMID_SHIELD_REST} turns to recharge: strike now!`, 'crit');
      }
    }
    const recharged = state.turn - (npc.shieldDownAt ?? state.turn) >= PYRAMID_SHIELD_REST;
    if (!underNorm && recharged && (npc.forceBubbleTurns ?? 0) <= 0 && (npc.stunTurns ?? 0) <= 0 && nextRand(state) < 0.35) {
      npc.forceBubbleTurns = 6;
      npc.shieldDownAt = undefined;
      // Only worth a line when you can see it; out of sight it crowded the log every few turns.
      if (state.visible[idxOf(npc.x, npc.y)] === 1) {
        state.recentPopups.push({ x: npc.x, y: npc.y, text: 'SHIELD UP', color: '#22d3ee' });
        pushLog(state, `The ${npc.name}'s forcefield snaps back online in C-sharp!`, 'crit');
      }
    }
    // Post-audit: the salvo is telegraphed like the Gilded Reaping. Unwarned, it killed five honest pilgrims
    // in eight at Spindle Spire -5. It locks the 3x3 round its mark and fires two turns later: the mark stands
    // in the middle, so getting clear takes two steps. What still stands there is hit. A stale lock lapses.
    if (npc.windup && state.turn > getStrikeTurn(npc.windup) + 2) npc.windup = null;
    if (npc.windup && state.turn < getStrikeTurn(npc.windup)) {
      npc.energy -= 100;
      return;
    }
    if (!npc.windup && targetActor && seesTarget && dist <= 8 && (npc.specialCooldown ?? 0) <= 0 && checkShot(state, npc, targetActor.x, targetActor.y, 'lob').verdict !== 'wall' && hasFairShot(state, npc, targetActor)) {
      const prismBonus = targetActor.bodyParts.some((bp) => !bp.severed && bp.equipped?.antiLock) ? ANTI_LOCK_EXTRA_TURNS : 0;
      npc.windup = { turn: state.turn, tiles: getPyramidSalvoTiles(targetActor.x, targetActor.y), firesAt: state.turn + PYRAMID_LOCK_TURNS + prismBonus, atPilgrim: Boolean(targetActor.isPlayer || targetActor.isFollower) };
      if (state.visible[idxOf(npc.x, npc.y)] === 1 || targetActor.isPlayer) {
        pushLog(state, `The ${npc.name}'s Swarm Rack whirs and locks on${targetActor.isPlayer ? ' to you' : ` to the ${targetActor.name}`}: the ground around ${targetActor.isPlayer ? 'you' : 'it'} is marked.${prismBonus > 0 ? ' Your Anti-Lock Prism scrambles the lock for a moment!' : ''} Get clear!`, 'crit');
        state.recentPopups.push({ x: npc.x, y: npc.y, text: 'LOCKING ON', color: '#fb923c' });
      }
      npc.energy -= 100;
      return;
    }
    if (npc.windup) {
      const { tiles: locked, atPilgrim } = npc.windup;
      npc.windup = null;
      npc.specialCooldown = 2;
      const mid = locked[Math.floor(locked.length / 2)] ?? locked[0];
      const aim = { x: mid % MAP_W, y: Math.floor(mid / MAP_W) };
      if (state.visible[idxOf(npc.x, npc.y)] === 1 || locked.some((i) => state.visible[i] === 1)) pushLog(state, `The ${npc.name} unleashes a Swarm Rack missile salvo!`, 'crit');
      state.pendingAudio.push('fire');
      noteShot(state, npc, aim, 'lob', '#fb923c');
      for (const ti of locked) {
        const bx = ti % MAP_W;
        const by = Math.floor(ti / MAP_W);
        const bTile = state.tiles[idxOf(bx, by)];
        if (bTile.kind === 'wall' && bTile.material !== 'chrome') {
          bTile.kind = 'rubble';
        }
        const victim = getActorAt(state, bx, by);
        // A sworn machine's salvo is addressed: it does not land on the signatory or theirs.
        if (npc.ledgerSworn && (victim?.isPlayer || victim?.isFollower)) continue;
        if (victim && victim.id !== npc.id) {
          if ((victim.forceBubbleTurns ?? 0) > 0) {
            state.recentPopups.push({ x: bx, y: by, text: 'BUBBLE', color: '#22d3ee' });
            continue;
          }
          const dmg = randInt(state, PYRAMID_SALVO_DAMAGE[0], PYRAMID_SALVO_DAMAGE[1]);
          victim.hp -= soakWard(state, victim, dmg);
          victim.hitFlash = 1;
          state.recentPopups.push({ x: bx, y: by, text: `-${dmg} SWARM`, color: '#fb923c' });
          if (victim.isPlayer && victim.hp <= 0) {
            killPlayer(state, `Obliterated by a ${npc.name}'s Swarm Rack missile salvo`, {
              kind: 'blast',
              killerName: npc.name,
              killerFaction: npc.faction,
            });
          } else if (!victim.isPlayer && victim.hp <= 0) {
            handleEnemyDeath(state, victim, npc);
          }
        }
      }
      if (atPilgrim) payForSalvo(state, npc);
      npc.energy -= 100;
      return;
    }
  }

  if (isCherub(npc) && runCherubReaping(state, npc, targetActor, seesTarget, dist)) return;
  if (npc.bossId === 'cistern_mind' && runCisternMind(state, npc, targetActor, seesTarget, dist)) return;

  const bossMinDist = (npc.bossPhase ?? 1) >= 2 ? 1 : 2;
  if (targetActor && isCherub(npc) && npc.aiRole === 'boss' && seesTarget && dist >= bossMinDist && dist <= 7 && (npc.specialCooldown ?? 0) <= 0 && hasClearShot(state, npc, targetActor)) {
    npc.specialCooldown = (npc.bossPhase ?? 1) >= 2 ? 2 : 3;
    fireEnemyBolt(state, npc, targetActor, 'Sultanic Lase Lance', 2, 6, 4, true);
    npc.energy -= 100;
    return;
  }

  if (
    targetActor &&
    npc.id.startsWith('glimmer-hunter-') &&
    seesTarget &&
    dist >= 2 &&
    dist <= (npc.rangedRange ?? 7) &&
    (npc.specialCooldown ?? 0) <= 0 &&
    hasFairShot(state, npc, targetActor)
  ) {
    npc.specialCooldown = 3;
    resolveHostileMentalAttack(state, npc, targetActor, 'psionic sunder', 2, 5);
    npc.energy -= 100;
    return;
  }

  // Quirk batch 8: a woken hedge or tree strikes what stands next to it and never takes a step.
  if (npc.animated?.rooted) {
    if (targetActor && dist === 1) resolveMeleeAttack(state, npc, targetActor);
    npc.energy -= 100;
    return;
  }
  if (landGuardianBlow(state, npc)) return;
  if (feedOnCarrion(state, npc, targetActor, dist, seesTarget)) return;
  if (keepHeldPlace(state, npc, targetActor, dist, seesTarget)) return;
  if (markGuardianBlow(state, npc, targetActor, seesTarget, dist)) return;

  if (targetActor && npc.aiRole === 'skirmisher' && npc.rangedRange && seesTarget && dist >= 2 && dist <= npc.rangedRange && hasClearShot(state, npc, targetActor) && nextRand(state) < 0.6) {
    const bolt = npc.bolt ?? { name: 'sun-bolt', dice: 1, sides: 6, bonus: 2 };
    fireEnemyBolt(state, npc, targetActor, bolt.name, bolt.dice, bolt.sides, bolt.bonus, Boolean(bolt.thermal));
    npc.energy -= 100;
    return;
  }

  if (targetActor && dist === 1) {
    resolveMeleeAttack(state, npc, targetActor);
    if (isChromePyramid(npc) && npc.hp > 0) distortNeighbour(state, npc, targetActor);
    npc.energy -= 100;
    return;
  }

  let goal = npc.aiState === 'hunting' ? npc.lastSeenPlayer : null;
  if (goal && goal.x === npc.x && goal.y === npc.y) {
    npc.aiState = 'idle';
    npc.lastSeenPlayer = null;
    goal = null;
  }

  const moveStartX = npc.x;
  const moveStartY = npc.y;
  if (goal) {
    stepToward(state, npc, goal.x, goal.y);
  } else if ((npc.pinnedTurns ?? 0) <= 0 && nextRand(state) < 0.35) {
    const dx = randInt(state, -1, 1);
    const dy = randInt(state, -1, 1);
    const nx = npc.x + dx;
    const ny = npc.y + dy;
    if (
      (dx !== 0 || dy !== 0) &&
      inBounds(nx, ny) &&
      isZoneTileWalkable(state.tiles[idxOf(nx, ny)]) &&
      !getActorAt(state, nx, ny)
    ) {
      npc.x = nx;
      npc.y = ny;
    }
  }

  trailFire(state, npc, moveStartX, moveStartY);
  npc.energy -= npc.x !== moveStartX || npc.y !== moveStartY ? getActorMoveCost(npc) : 100;
}
