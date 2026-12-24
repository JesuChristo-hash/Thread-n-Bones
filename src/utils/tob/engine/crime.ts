/**
 * Caverns of Tob engine: witnesses, reports and theft.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import {
  type CrimeKind,
  type CrimeRecord,
  describeAccusation,
  emptyCrimeRecord,
  getCrimeRepPenalty,
  isWardenLike,
  selectCrimeWitnesses,
} from '../tobCrime';
import { type FactionId, getFactionDisplayName, hasTileLineOfSight } from '../tobFactions';
import { getPilotBody } from '../../tobEngine';
import type { TobActor, TobGameState, TobItem } from './model';
import { MAP_H, MAP_W, isHostileToPlayer, isSightBlocked, pushLog } from './core';
import { isInSettlementTown, provokeActor } from './towns';
import { getWitnessRadius } from './stealth';

export interface CrimeSceneInput {
  x: number;
  y: number;
  victimFaction: FactionId;
  victimId?: string;
  /** Victim or stolen thing, for the accusation line. */
  thing: string;
}

export function findCrimeWitnesses(state: TobGameState, scene: CrimeSceneInput, kind?: CrimeKind) {
  return selectCrimeWitnesses(
    state.enemies.filter((a) => !a.asleep),
    {
      x: scene.x,
      y: scene.y,
      offenderX: state.player.x,
      offenderY: state.player.y,
      victimFaction: scene.victimFaction,
      victimId: scene.victimId,
      inSettlement: isInSettlementTown(state),
      rallyWholeTown: kind === 'oathbreaking',
    },
    (a) => isHostileToPlayer(state, a),
    (ax, ay, bx, by) => hasTileLineOfSight(state.tiles, MAP_W, MAP_H, ax, ay, bx, by, isSightBlocked),
    (a) => getWitnessRadius(state, a)
  );
}

/**
 * Records a crime, provokes every witness (plus wardens answering a settlement alarm) and docks
 * the wronged faction's standing when anyone saw it. Witnesses are judged BEFORE any standing
 * changes. Returns how many actors were turned against the player.
 */
export function reportCrime(state: TobGameState, kind: CrimeKind, scene: CrimeSceneInput, victimSawIt = false): number {
  const { witnesses, alarmed } = findCrimeWitnesses(state, scene, kind);
  const witnessed = witnesses.length > 0 || victimSawIt;
  const isTheft = kind === 'theft' || kind === 'water_theft';
  // Quirk batch 5: done in a dominated host's body, it is the host they saw, and the host they blame.
  const host = state.domination ? state.player : null;

  if (!host && (!isTheft || witnessed)) {
    const body = getPilotBody(state);
    const rec: CrimeRecord = { ...(body.crimes ?? emptyCrimeRecord()) };
    if (kind === 'assault') rec.assaults += 1;
    else if (isTheft) rec.thefts += 1;
    else rec.murders += 1;
    rec.lastCrimeTurn = state.turn;
    body.crimes = rec;
  }

  const penalty = host ? 0 : getCrimeRepPenalty(kind, witnessed);
  if (penalty > 0 && scene.victimFaction !== 'player') {
    state.factionRep[scene.victimFaction] = (state.factionRep[scene.victimFaction] ?? 0) - penalty;
  }

  for (const a of [...witnesses, ...alarmed]) {
    provokeActor(state, a);
    if (host) a.blamesHost = host.id;
  }
  if (host && witnesses.length > 0) pushLog(state, `They know the ${host.name}'s face, not yours.`, 'mutation');

  if (witnesses.length > 0) {
    const lead = witnesses[0];
    const repNote =
      penalty > 0 && scene.victimFaction !== 'player'
        ? ` (-${penalty} ${getFactionDisplayName(scene.victimFaction, state.sultans)})`
        : '';
    pushLog(state, `${describeAccusation(kind, lead.name, scene.thing)}${repNote}`, 'damage');
    const others = witnesses.length - 1;
    if (others > 0) pushLog(state, `${others} other witness${others > 1 ? 'es turn' : ' turns'} on you.`, 'damage');
    state.recentPopups.push({
      x: lead.x,
      y: lead.y,
      text: isTheft ? 'THIEF!' : kind === 'oathbreaking' ? 'OATHBREAKER!' : 'ALARM!',
      color: '#f87171',
    });
  }
  if (alarmed.length > 0) {
    pushLog(
      state,
      `${alarmed[0].name} answers the alarm${alarmed.length > 1 ? ` with ${alarmed.length - 1} more` : ''}: "Halt, lawbreaker!"`,
      'damage'
    );
    state.recentPopups.push({
      x: alarmed[0].x,
      y: alarmed[0].y,
      text: isWardenLike(alarmed[0]) ? 'WARDEN AGGRO!' : 'RALLY!',
      color: '#f87171',
    });
  }
  return witnesses.length + alarmed.length;
}

/** The player struck a non-hostile actor: the victim and every witness turn on them. */
export function registerAssault(state: TobGameState, victim: TobActor): void {
  if (victim.provoked) return;
  // A beast that drank your water and was struck for it is no victim of a crime, only of a lesson.
  if ((victim.calmTurns ?? 0) > 0) {
    provokeActor(state, victim);
    pushLog(state, `The ${victim.name} remembers what your water was worth, and turns on you.`, 'damage');
    return;
  }
  const scene: CrimeSceneInput = {
    x: victim.x,
    y: victim.y,
    victimFaction: victim.faction,
    victimId: victim.id,
    thing: victim.name,
  };
  provokeActor(state, victim);
  pushLog(state, `${victim.name} turns on you!`, 'damage');
  reportCrime(state, 'assault', scene, true);
}

/**
 * Theft guard: with witnesses watching, the first attempt only warns (no time passes); the same
 * attempt repeated on the same turn goes through. Returns true when the pickup should stop here.
 */
export function warnBeforeTheft(
  state: TobGameState,
  what: string,
  scene: CrimeSceneInput,
  ownerLabel: string,
  retry = 'Take it again to steal it anyway.'
): boolean {
  const { witnesses } = findCrimeWitnesses(state, scene);
  if (witnesses.length === 0) return false;
  const key = `${state.turn}:${scene.x}:${scene.y}:${what}`;
  if (state.theftWarnKey === key) return false;
  state.theftWarnKey = key;
  pushLog(
    state,
    `${/^[a-z]/.test(scene.thing) ? `The ${scene.thing}` : scene.thing} belongs to ${ownerLabel}, and ${witnesses[0].name} is watching. ${retry}`,
    'damage'
  );
  return true;
}

/**
 * Quirk batch 5: breaking up stolen goods where their owners can see is theft all over again; out of sight it
 * is only a waste. Warns first. Returns true when the act should stop here.
 */
export function judgeStolenBreakup(state: TobGameState, item: TobItem, retry: string): boolean {
  if (!item.stolenFrom) return false;
  const scene: CrimeSceneInput = { x: state.player.x, y: state.player.y, victimFaction: item.stolenFrom, thing: item.name };
  if (warnBeforeTheft(state, `breakup:${item.id}`, scene, getFactionDisplayName(item.stolenFrom, state.sultans), retry)) return true;
  reportCrime(state, 'theft', scene);
  return false;
}
