/**
 * Caverns of Tob engine: assembling and piloting Tob's Golem.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { buildBodyPlanParts } from '../tobAnatomy';
import {
  GOLEM_FRAME_LABELS,
  GOLEM_ID,
  GOLEM_MIN_DRAMS,
  type GolemSpec,
  buildGolemStats,
  isGolemActor,
} from '../tobGolem';
import { swapActorBodies } from '../tobMind';
import type { BodyPart, TobActor, TobGameState } from './model';
import { cloneForMutation, findOpenBeside, pushLog } from './core';
import { carryProvisions, detachNestedRefs, snapBackFromDomination } from './domination';
import { computeFov, getStateFovRadius } from './stats';

/** Assembles a bespoke pilotable Golem from the pilgrim's chosen frame, catalyst, trophy, and armament. */
export function performAssembleGolem(prev: TobGameState, spec: GolemSpec): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  if (prev.golemBuilt) {
    const s = cloneForMutation(prev);
    pushLog(s, 'You have already assembled your Golem in this run.', 'info');
    return s;
  }
  if (prev.player.waterDrams < GOLEM_MIN_DRAMS) {
    const s = cloneForMutation(prev);
    pushLog(s, `Need ${GOLEM_MIN_DRAMS} drams of fresh water to bind the Golem’s core.`, 'water');
    return s;
  }

  const state = cloneForMutation(prev);
  const spot = findOpenBeside(state, state.player.x, state.player.y, 3);
  if (!spot) {
    pushLog(state, 'There is no room here to raise a Golem.', 'info');
    return state;
  }
  state.player.waterDrams -= GOLEM_MIN_DRAMS;
  state.golemBuilt = true;

  const stats = buildGolemStats(spec);
  const golem: TobActor = {
    id: GOLEM_ID,
    name: `Tob Golem (${GOLEM_FRAME_LABELS[spec.frame]})`,
    isPlayer: false,
    isFollower: true,
    isGolem: true,
    aiRole: 'melee',
    faction: 'player',
    genotype: 'truekin',
    mutations: [],
    cybernetic: null,
    abilities: [],
    bodyParts: buildBodyPlanParts(spec.frame) as BodyPart[],
    x: spot.x,
    y: spot.y,
    hp: stats.hp,
    maxHp: stats.hp,
    attrs: { str: stats.str, agi: 16, tou: stats.tou, int: 14, wil: 18, ego: 12 },
    baseAV: stats.av,
    baseDV: stats.dv,
    quickness: stats.quickness,
    energy: 0,
    level: Math.max(10, state.player.level),
    xp: 0,
    xpReward: 0,
    glyph: 'G',
    color: '#fbbf24',
    spriteSlug: 'automaton',
    naturalWeapon: stats.naturalWeapon,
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

  state.enemies = [...state.enemies, golem];
  pushLog(state, `The ${golem.name} shudders awake! Step into its chassis to pilot it.`, 'mutation');
  state.recentPopups.push({ x: spot.x, y: spot.y, text: 'GOLEM FORGED', color: '#fbbf24' });
  state.pendingAudio.push('mutation');
  return state;
}

/**
 * Boards the assembled Golem, letting the pilgrim pilot it directly with no psychic tether decay. The pilgrim's
 * body rides in `domination.cockpit`, in no roster: it leaves every zone with the Golem and cannot be struck. Their
 * water and hunger come aboard too.
 */
export function performBoardGolem(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.domination || prev.viewMode !== 'local') return prev;
  const golem = prev.enemies.find((e) => isGolemActor(e) && e.hp > 0);
  if (!golem) {
    const s = cloneForMutation(prev);
    pushLog(s, 'There is no Golem here to board.', 'info');
    return s;
  }
  const state = cloneForMutation(prev);
  const target = state.enemies.find((e) => e.id === golem.id)!;
  if (Math.max(Math.abs(target.x - state.player.x), Math.abs(target.y - state.player.y)) > 1) {
    pushLog(state, 'You have to be standing at its hatch to climb in.', 'info');
    return state;
  }
  const origId = state.player.id;
  const pilgrim = state.player;
  carryProvisions(pilgrim, target);
  state.domination = {
    originalBodyId: origId,
    turnsLeft: 9999,
    bodyHpStart: pilgrim.hp,
    hostXpStart: target.xp ?? 0,
    golemPilot: true,
    cockpit: pilgrim,
  };
  const { nextPlayer, nextEnemies } = swapActorBodies(state.player, target, state.enemies, true);
  state.player = detachNestedRefs(nextPlayer);
  state.enemies = nextEnemies.filter((e) => e.id !== origId);
  state.player.energy = 100;
  state.lockedTargetId = null;
  computeFov(state.tiles, state.player.x, state.player.y, getStateFovRadius(state), state.visible, state.explored);
  pushLog(state, `You climb into the ${state.player.name} and seal the hatch.`, 'mutation');
  state.recentPopups.push({ x: state.player.x, y: state.player.y, text: 'PILOTING GOLEM', color: '#fbbf24' });
  state.pendingAudio.push('mutation');
  return state;
}

/** Exits the Golem cockpit back to the pilgrim's original body. */
export function performExitGolem(prev: TobGameState): TobGameState {
  if (prev.gameOver || !prev.domination?.golemPilot) return prev;
  const state = cloneForMutation(prev);
  snapBackFromDomination(state, 'You unseal the Golem hatch and step out.');
  return state;
}
