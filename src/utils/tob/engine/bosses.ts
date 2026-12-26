/**
 * Caverns of Tob engine: boss rules and telegraphs: the Cherub, the Chrome Pyramid, the vault.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { CONDUIT_REAP_FACTOR } from '../tobStealth';
import type { BossId, TobActor, TobGameState } from './model';
import { MAP_H, MAP_W, idxOf, inBounds, pushLog, randInt } from './core';
import { buildBodyParts, getActorAV } from './stats';
import { handleEnemyDeath } from './combat';
import { killPlayer } from './domination';
import { soakWard } from './vows';

/** Raw damage of the Gilded Reaping, before the victim's AV: telegraphed, so it may hit as hard as the old spike. */
export const CHERUB_REAP_DAMAGE: readonly [number, number] = [40, 60];
/** Extra raw damage once the Cherub's carapace has cracked (phase II). */
export const CHERUB_REAP_PHASE2_BONUS = 10;
/** Cherub turns between one Reaping and the next wind-up. */
export const CHERUB_REAP_COOLDOWN = 4;

/**
 * The Chrome Cherub of Act I: its Reaping, its names, its conduit and its death breaking Act I. Never ask
 * `isBoss` for these. A boss with no `bossId` is the Cherub (every boss before Act III was).
 */
export function isCherub(a: { isBoss?: boolean; bossId?: BossId }): boolean {
  return Boolean(a.isBoss) && (a.bossId ?? 'cherub') === 'cherub';
}

/** Every tile the Gilded Reaping will strike: the eight around the Cherub. */
export function getCherubReapTiles(x: number, y: number): number[] {
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && inBounds(x + dx, y + dy)) out.push(idxOf(x + dx, y + dy));
  return out;
}

/** Turns between a Chrome Pyramid's lock-on and its salvo: two steps clear a 3x3 from its middle. */
export const PYRAMID_LOCK_TURNS = 2;
/** Turns a Chrome Pyramid's forcefield stays down before it can snap back. */
export const PYRAMID_SHIELD_REST = 4;
/** The 3x3 a Chrome Pyramid's Swarm Rack locks round its mark, centre in the middle of the list. */
export function getPyramidSalvoTiles(x: number, y: number): number[] {
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (inBounds(x + dx, y + dy)) out.push(idxOf(x + dx, y + dy));
  return out;
}

/**
 * Post-audit: whoever lit the fire that killed a burning creature, when it was not the pilgrim's side: a woken
 * torch's trail and everything it spread to are the torch's, so they pay no hunt, feud or standing to the
 * pilgrim. Gone already (a torch that guttered out), it stands in as 'wildfire'. Undefined: the pilgrim's fire,
 * or nobody's, credited as before.
 */
export function getFireKiller(state: TobGameState, e: TobActor): TobActor | undefined {
  if (!e.burnBy) return undefined;
  const t = state.tiles[idxOf(e.x, e.y)];
  if (!(e.burnTurns > 0 || (t.fireTurns ?? 0) > 0 || e.temp >= 100)) return undefined;
  const lit = state.enemies.find((o) => o.id === e.burnBy && o.id !== e.id);
  if (lit) return lit;
  return { ...e, id: e.burnBy, name: 'wildfire', isPlayer: false, isFollower: false };
}

/** The turn a telegraphed blow lands. A wind-up from before Act III's groundwork lands the turn after. */
export function getStrikeTurn(w: { turn: number; firesAt?: number }): number {
  return w.firesAt ?? w.turn + 1;
}

/** Tiles under any telegraphed blow in the zone in play (a Reaping, a Swarm Rack lock), for the playfield and the Look card. */
export function getTelegraphedTiles(state: TobGameState): Set<number> {
  const out = new Set<number>();
  for (const e of state.enemies) for (const i of e.windup?.tiles ?? []) out.add(i);
  return out;
}

/**
 * Every telegraph in the zone, with the pilgrim's moves left before it lands (1: one step, then it
 * lands). One contract for the playfield, the pilgrim and the bot: a new burst sets `firesAt` and needs
 * nothing else to be read right.
 */
export function getTelegraphs(state: TobGameState): Array<{ by: string; tiles: number[]; movesLeft: number }> {
  return state.enemies
    .filter((e) => e.windup && e.hp > 0)
    .map((e) => ({ by: e.id, tiles: e.windup!.tiles, movesLeft: Math.max(0, getStrikeTurn(e.windup!) - state.turn + 1) }));
}

/**
 * The Cherub's heavy blow, on a two-step cycle. Beside its target and off cooldown, it raises the halberd and
 * locks the eight tiles around it (logged, drawn and shown on the Look card). It strikes on its next action,
 * but never before the pilgrim has had a turn to step out, cover or raise a Force Bubble; whatever is still
 * on a locked tile is hit. A wind-up older than three turns (the pilgrim left and came back) lapses unswung.
 * Deaths go through handleEnemyDeath. True when the Cherub spent its action here.
 */
export function runCherubReaping(state: TobGameState, npc: TobActor, target: TobActor | null | undefined, sees: boolean, dist: number): boolean {
  if ((npc.reapCooldown ?? 0) > 0 && !npc.windup) npc.reapCooldown = (npc.reapCooldown ?? 1) - 1;
  if (npc.windup) {
    const firesAt = getStrikeTurn(npc.windup);
    if (state.turn > firesAt + 2) {
      npc.windup = null;
      return false;
    }
    // Holds the stance until the pilgrim has had their turn.
    if (state.turn < firesAt) {
      npc.energy -= 100;
      return true;
    }
    const tiles = new Set(npc.windup.tiles);
    npc.windup = null;
    npc.reapCooldown = CHERUB_REAP_COOLDOWN * (state.conduitBroken ? CONDUIT_REAP_FACTOR : 1);
    const seen = state.visible[idxOf(npc.x, npc.y)] === 1;
    if (seen) pushLog(state, `${npc.name} brings the halberd round in a gilded arc!`, 'crit');
    const bonus = (npc.bossPhase ?? 1) >= 2 ? CHERUB_REAP_PHASE2_BONUS : 0;
    const struck = [state.player, ...state.enemies].filter((a) => a.id !== npc.id && a.hp > 0 && tiles.has(idxOf(a.x, a.y)));
    for (const v of struck) {
      if ((v.forceBubbleTurns ?? 0) > 0) {
        state.recentPopups.push({ x: v.x, y: v.y, text: 'BUBBLE', color: '#22d3ee' });
        continue;
      }
      const dmg = Math.max(8, randInt(state, CHERUB_REAP_DAMAGE[0], CHERUB_REAP_DAMAGE[1]) + bonus - getActorAV(v));
      v.hp -= soakWard(state, v, dmg);
      v.hitFlash = 1;
      state.recentPopups.push({ x: v.x, y: v.y, text: `-${dmg} REAP`, color: '#fde047' });
      if (v.isPlayer) {
        pushLog(state, `The Gilded Reaping cuts into you for ${dmg} damage!`, 'damage');
        if (v.hp <= 0)
          killPlayer(state, `Reaped by ${npc.name}'s gilded halberd`, {
            kind: 'decapitation',
            killerName: npc.name,
            killerFaction: npc.faction,
          });
      } else if (v.hp <= 0) handleEnemyDeath(state, v, npc);
      else if (!v.isFollower && !v.isBoss && !v.isDormantBody && v.grudgeId !== npc.id) {
        // Quirk batch 6: whatever the arc cut and left standing turns on the Cherub, whatever its colours.
        v.grudgeId = npc.id;
        v.aiState = 'hunting';
        v.lastSeenPlayer = { x: npc.x, y: npc.y };
        if (seen) pushLog(state, `The ${v.name} wheels on ${npc.name}: the Reaping has made an enemy of it.`, 'combat');
      }
    }
    if (struck.length === 0 && seen) pushLog(state, 'The arc cuts only air.', 'info');
    state.pendingAudio.push('clang');
    npc.energy -= 100;
    return true;
  }
  if (!target || !sees || dist !== 1 || (npc.reapCooldown ?? 0) > 0) return false;
  npc.windup = { turn: state.turn, tiles: getCherubReapTiles(npc.x, npc.y), firesAt: state.turn + 1 };
  pushLog(state, `${npc.name} raises its halberd high: the tiles around it are marked. Step away!`, 'crit');
  state.recentPopups.push({ x: npc.x, y: npc.y, text: 'WINDING UP', color: '#fde047' });
  npc.energy -= 100;
  return true;
}

export function spawnSultanVaultBoss(
  state: TobGameState,
  floorCoords: Array<{ x: number; y: number }>,
  occupied: Set<number>
): void {
  const cx = Math.floor(MAP_W / 2);
  const cy = Math.floor(MAP_H / 2);
  const spot =
    floorCoords
      .filter((p) => !occupied.has(idxOf(p.x, p.y)) && Math.hypot(p.x - state.player.x, p.y - state.player.y) >= 4)
      .sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))[0] || { x: cx, y: cy };

  occupied.add(idxOf(spot.x, spot.y));
  const sultanName = state.sultans[0]?.name || 'the Chrome Sultan';
  const boss: TobActor = {
    id: `boss-${state.nextId++}`,
    name: `${sultanName}'s Chrome Cherub`,
    isPlayer: false,
    isFollower: false,
    isBoss: true,
    bossId: 'cherub',
    aiRole: 'boss',
    rangedRange: 7,
    specialCooldown: 1,
    faction: 'zealots',
    mutations: [],
    cybernetic: null,
    abilities: [],
    bodyParts: buildBodyParts(false),
    x: spot.x,
    y: spot.y,
    hp: 195,
    maxHp: 195,
    attrs: { str: 24, agi: 20, tou: 24, int: 18, wil: 20, ego: 20 },
    baseAV: 11,
    baseDV: 8,
    quickness: 110,
    energy: 0,
    level: 6,
    xp: 0,
    xpReward: 450,
    glyph: 'C',
    color: '#fde047',
    spriteSlug: 'cherub',
    naturalWeapon: {
      name: 'sultanic halberd',
      diceCount: 2,
      diceSides: 8,
      // Trimmed from PV 13/17 (37 a turn on average, 113 at worst, against AV 3): the burst now comes
      // from the telegraphed Gilded Reaping, which a pilgrim can see coming and step out of.
      basePV: 9,
      maxPV: 12,
    },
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
  state.enemies.push(boss);
  pushLog(
    state,
    `A harmonic chime shakes the vault — ${boss.name} awakens inside the Stratum -5 Sanctum!`,
    'crit'
  );
}
