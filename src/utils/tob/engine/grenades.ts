/**
 * Caverns of Tob engine: thrown grenades and what they do.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import type { CatalogGrenadeKind } from '../tobCatalog';
import { suppressAstralEffects } from '../tobChrono';
import { STEAM_TURNS } from '../tobCollisions';
import { isChromePyramid } from '../tobEndgame';
import { isWaterLike } from '../tobLiquids';
import { getLockedItemRefusal } from '../tobItemMeta';
import { ACID_MELT_FURNITURE, isRoomPropFeature } from '../tobProps';
import { RUST_CHANCE } from '../tobRust';
import type { TobActor, TobGameState } from './model';
import {
  MAP_H,
  MAP_W,
  cloneForMutation,
  getActorAt,
  idxOf,
  inBounds,
  isWalkableTile,
  nextRand,
  pushLog,
  randInt,
} from './core';
import { getHazardAvoidanceChance, rollToughnessSave, rustActorGear } from './stats';
import { damageWallTile } from './walls';
import { clearBlastDead, handleEnemyDeath, settlePhaseExit } from './combat';
import { checkShot, noteShot } from './missiles';
import { killPlayer, resolveOriginalBodyDeath } from './domination';
import { advanceScheduler } from './scheduler';

export function detonateCatalogGrenade(
  state: TobGameState,
  kind: CatalogGrenadeKind,
  cx: number,
  cy: number
): void {
  if (kind === 'flare') {
    const r = 9;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (inBounds(cx + dx, cy + dy)) state.explored[idxOf(cx + dx, cy + dy)] = 1;
      }
    }
    if (Math.max(Math.abs(state.player.x - cx), Math.abs(state.player.y - cy)) <= 6) {
      state.player.lightTurns = Math.max(state.player.lightTurns ?? 0, 40);
    }
    for (const e of state.enemies) {
      const d = Math.max(Math.abs(e.x - cx), Math.abs(e.y - cy));
      if (d <= 2) {
        e.stunTurns = Math.max(e.stunTurns ?? 0, 2);
        if (d <= 1) {
          e.hp -= 2;
          e.temp = (e.temp ?? 25) + 10;
          state.recentPopups.push({ x: e.x, y: e.y, text: '-2 FLARE', color: '#fde047' });
        } else {
          state.recentPopups.push({ x: e.x, y: e.y, text: 'DAZZLED', color: '#fde047' });
        }
      }
    }
    pushLog(state, 'Magnesium brilliance erupts — terrain mapped and close hostiles dazzled!', 'crit');
  } else if (kind === 'concussion') {
    const actors: TobActor[] = [state.player, ...state.enemies];
    for (const a of actors) {
      if (Math.abs(a.x - cx) <= 1 && Math.abs(a.y - cy) <= 1) {
        a.hp -= 6;
        const save = rollToughnessSave(a, 13, () => nextRand(state));
        if (!save.success) a.stunTurns = Math.max(a.stunTurns ?? 0, 3);
        const dx = Math.sign(a.x - cx);
        const dy = Math.sign(a.y - cy);
        if (dx !== 0 || dy !== 0) {
          const nx = a.x + dx;
          const ny = a.y + dy;
          if (inBounds(nx, ny) && isWalkableTile(state.tiles[idxOf(nx, ny)].kind) && !getActorAt(state, nx, ny)) {
            a.x = nx;
            a.y = ny;
          }
        }
        state.recentPopups.push({ x: a.x, y: a.y, text: save.success ? '-6 SHOCK' : 'STUNNED', color: '#e2e8f0' });
      }
    }
    pushLog(state, 'A bone-rattling concussion wave batters everyone in the blast radius!', 'crit');
  } else if (kind === 'brine') {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = cx + dx;
        const ty = cy + dy;
        if (!inBounds(tx, ty)) continue;
        const tile = state.tiles[idxOf(tx, ty)];
        if (tile.kind === 'wall' || tile.kind === 'pillar' || tile.kind === 'shrine') continue;
        tile.liquid = { kind: 'acid', drams: 2 };
      }
    }
    const actors: TobActor[] = [state.player, ...state.enemies];
    for (const a of actors) {
      if (Math.abs(a.x - cx) <= 1 && Math.abs(a.y - cy) <= 1) {
        const evaded = nextRand(state) < getHazardAvoidanceChance(a);
        const dmg = evaded ? 5 : 9;
        a.struck = true;
        a.hp -= dmg;
        a.temp = (a.temp ?? 25) - 15;
        a.cleavePenalty = Math.max(a.cleavePenalty ?? 0, 2);
        state.recentPopups.push({ x: a.x, y: a.y, text: '-' + dmg + ' BRINE', color: '#2dd4bf' });
      }
    }
    pushLog(state, 'Caustic reef brine splashes across the floor, biting armor and flesh!', 'crit');
  }

  resolveOriginalBodyDeath(state);
  clearBlastDead(state);
}

export function detonateChronoGrenade(
  state: TobGameState,
  kind: 'normality' | 'vortex' | 'emp',
  targetX: number,
  targetY: number
): void {
  if (kind === 'emp') {
    const actors: TobActor[] = [state.player, ...state.enemies];
    for (const a of actors) {
      if (Math.abs(a.x - targetX) <= 1 && Math.abs(a.y - targetY) <= 1) {
        if ((a.forceBubbleTurns ?? 0) > 0) {
          a.forceBubbleTurns = 0;
          state.recentPopups.push({ x: a.x, y: a.y, text: 'SHIELD DOWN!', color: '#38bdf8' });
          pushLog(state, `EMP shatters ${a.isPlayer ? 'your' : `${a.name}'s`} forcefield!`, 'mutation');
        }
        const isMech =
          !a.isPlayer &&
          (a.faction === 'robots' || isChromePyramid(a) || a.name.includes('Chrome') || a.name.includes('Turret'));
        if (isMech) {
          const empDmg = randInt(state, 22, 34);
          a.struck = true;
          a.hp -= empDmg;
          a.stunTurns = Math.max(a.stunTurns ?? 0, 4);
          state.recentPopups.push({ x: a.x, y: a.y, text: `-${empDmg} EMP`, color: '#38bdf8' });
          pushLog(state, `EMP arcs through ${a.name} for ${empDmg} dmg and stuns it for 4 turns!`, 'crit');
          if (a.hp <= 0) handleEnemyDeath(state, a);
        }
      }
    }
    pushLog(state, 'A blinding blue electromagnetic pulse washes across the sector!', 'mutation');
    return;
  }

  if (kind === 'normality') {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const tx = targetX + dx;
        const ty = targetY + dy;
        if (!inBounds(tx, ty)) continue;
        const tile = state.tiles[idxOf(tx, ty)];
        if (tile.kind === 'wall' || tile.kind === 'pillar' || tile.kind === 'shrine') continue;
        tile.normalityTurns = Math.max(tile.normalityTurns ?? 0, 10);
      }
    }
    if (state.vortices && state.vortices.length > 0) {
      const before = state.vortices.length;
      state.vortices = state.vortices.filter(
        (v) => Math.abs(v.x - targetX) > 1 || Math.abs(v.y - targetY) > 1
      );
      if (state.vortices.length < before) {
        pushLog(state, 'Normality vapor collapses the nearby space-time vortex!', 'mutation');
        state.recentPopups.push({ x: targetX, y: targetY, text: 'COLLAPSED!', color: '#cbd5e1' });
      }
    }
    const actors: TobActor[] = [state.player, ...state.enemies];
    for (const a of actors) {
      if (Math.abs(a.x - targetX) <= 1 && Math.abs(a.y - targetY) <= 1) {
        const stripped = suppressAstralEffects(a);
        if (stripped.includes('Phasing')) settlePhaseExit(state, a);
        if (stripped.length > 0) {
          state.recentPopups.push({ x: a.x, y: a.y, text: 'NORMALITY!', color: '#cbd5e1' });
          pushLog(
            state,
            `${a.isPlayer ? 'Your' : `${a.name}'s`} ${stripped.join(', ')} collapses in normality gas!`,
            'mutation'
          );
        }
        if (!a.isPlayer && (a.isBoss || a.name.includes('Glimmer') || a.name.includes('Chrome') || a.name.includes('Hologram'))) {
          a.struck = true;
          a.hp -= 16;
          state.recentPopups.push({ x: a.x, y: a.y, text: '-16 NORM', color: '#cbd5e1' });
          if (a.hp <= 0) handleEnemyDeath(state, a);
        }
      }
    }
    pushLog(state, 'Heavy silver normality vapor blankets the area, pinning reality flat.', 'mutation');
    return;
  }

  // Space-Time Vortex Grenade
  const clampedX = Math.max(1, Math.min(MAP_W - 2, targetX));
  const clampedY = Math.max(1, Math.min(MAP_H - 2, targetY));
  const vTile = state.tiles[idxOf(clampedX, clampedY)];
  if ((vTile.normalityTurns ?? 0) > 0) {
    pushLog(state, 'Normality vapor smothers the vortex core before it can open!', 'info');
    state.recentPopups.push({ x: clampedX, y: clampedY, text: 'FIZZLED', color: '#94a3b8' });
    return;
  }
  if (!state.vortices) state.vortices = [];
  const destDepth = Math.min(12, Math.max(1, state.depth + randInt(state, 1, 3)));
  state.vortices.push({
    id: `vortex-${state.nextId++}`,
    x: clampedX,
    y: clampedY,
    turnsLeft: 10,
    targetDepth: destDepth,
  });
  state.recentPopups.push({ x: clampedX, y: clampedY, text: 'VORTEX!', color: '#c084fc' });
  pushLog(state, `A howling Space-Time Vortex tears open at (${clampedX},${clampedY})!`, 'crit');
}

// ============================================================================
// Phase 2.1: Aimed 3x3 Grenade Throwing
// ============================================================================
export function performThrowGrenade(
  prev: TobGameState,
  itemId: string,
  targetX: number,
  targetY: number
): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const item = prev.player.inventory.find((i) => i.id === itemId && i.grenadeKind);
  if (!item || !item.grenadeKind || !inBounds(targetX, targetY)) return prev;
  if (item.locked) {
    const state = cloneForMutation(prev);
    pushLog(state, getLockedItemRefusal(item, 'throw'), 'info');
    return state;
  }

  const dist = Math.hypot(targetX - prev.player.x, targetY - prev.player.y);
  const state = cloneForMutation(prev);
  if (dist > 9.5) {
    pushLog(state, 'Target is out of throwing range (max 9 tiles).', 'info');
    return state;
  }
  const arc = checkShot(state, state.player, targetX, targetY, 'lob');
  if (arc.verdict === 'wall') {
    pushLog(state, `You cannot throw past ${arc.what}.`, 'info');
    return state;
  }
  noteShot(state, state.player, { x: targetX, y: targetY }, 'lob', item.color);

  state.player.inventory = state.player.inventory.filter((i) => i.id !== itemId);
  const kind = item.grenadeKind;
  pushLog(state, `You hurl ${item.name} at (${targetX},${targetY})!`, 'crit');
  state.pendingAudio.push('mutation');

  if (kind === 'normality' || kind === 'vortex' || kind === 'emp') {
    detonateChronoGrenade(state, kind, targetX, targetY);
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }
  if (kind === 'flare' || kind === 'concussion' || kind === 'brine') {
    detonateCatalogGrenade(state, kind, targetX, targetY);
    if (state.player.hp <= 0 && !state.gameOver) {
      pushLog(state, 'You are caught in your own blast.', 'damage');
      if (killPlayer(state, 'Consumed by your own ' + item.name, { kind: 'blast', killerName: item.name })) {
        state.player.hp = 0;
        return state;
      }
    }
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const tx = targetX + dx;
      const ty = targetY + dy;
      if (!inBounds(tx, ty)) continue;
      const tile = state.tiles[idxOf(tx, ty)];
      const interior = tx > 0 && ty > 0 && tx < MAP_W - 1 && ty < MAP_H - 1;
      if (tile.kind === 'wall' || tile.kind === 'vault_door') {
        if (interior) {
          if (kind === 'acid') {
            damageWallTile(state, tx, ty, tile.material === 'chrome' ? 14 : 26, 'Caustic acid', true, false);
          } else if (kind === 'thermal') {
            damageWallTile(state, tx, ty, tile.material === 'chrome' ? 8 : 18, 'Thermal blast', false, true);
          }
        }
        continue;
      }
      if (tile.kind === 'pillar' || tile.kind === 'shrine') continue;
      if (tile.kind === 'furniture' && !tile.container && interior) {
        if (kind === 'acid' && tile.feature && ACID_MELT_FURNITURE.has(tile.feature)) {
          state.tiles[idxOf(tx, ty)] = {
            ...tile,
            kind: 'floor',
            feature: undefined,
            epitaph: undefined,
            wallHp: undefined,
            maxWallHp: undefined,
            liquid: { kind: 'acid', drams: 4 },
            iceTurns: 0,
          };
          state.recentPopups.push({ x: tx, y: ty, text: 'MELTED', color: '#a3e635' });
          continue;
        }
        if (kind === 'thermal' && isRoomPropFeature(tile.feature)) {
          damageWallTile(state, tx, ty, 10, 'Thermal blast', false, true);
        }
      }
      if (tile.kind === 'door' && (kind === 'thermal' || kind === 'acid')) {
        tile.kind = 'rubble';
      }
      if (kind === 'thermal') {
        tile.iceTurns = 0;
        if (isWaterLike(tile.liquid?.kind)) {
          tile.liquid = null;
          tile.steamTurns = Math.max(tile.steamTurns ?? 0, STEAM_TURNS);
          state.recentPopups.push({ x: tx, y: ty, text: 'STEAM', color: '#e2e8f0' });
        } else {
          tile.fireTurns = Math.max(tile.fireTurns ?? 0, 5);
          tile.fireBy = undefined;
        }
      } else if (kind === 'freeze') {
        tile.fireTurns = 0;
        if (tile.liquid) {
          tile.iceTurns = Math.max(tile.iceTurns ?? 0, 12);
          state.recentPopups.push({ x: tx, y: ty, text: 'FROZEN', color: '#a5f3fc' });
        }
      } else if (kind === 'acid') {
        tile.iceTurns = 0;
        tile.liquid = { kind: 'acid', drams: 4 };
      }
    }
  }

  const blastActors: TobActor[] = [state.player, ...state.enemies];
  for (const a of blastActors) {
    if (Math.abs(a.x - targetX) <= 1 && Math.abs(a.y - targetY) <= 1) {
      a.struck = true;
      if (kind === 'thermal') {
        a.temp = (a.temp ?? 25) + 85;
        a.burnTurns = Math.max(a.burnTurns ?? 0, 3);
        a.hp -= 10;
        state.recentPopups.push({ x: a.x, y: a.y, text: '-10 FIRE', color: '#fb923c' });
      } else if (kind === 'freeze') {
        a.temp = (a.temp ?? 25) - 75;
        a.freezeTurns = Math.max(a.freezeTurns ?? 0, 3);
        a.burnTurns = 0;
        a.hp -= 6;
        state.recentPopups.push({ x: a.x, y: a.y, text: 'FROZEN', color: '#67e8f9' });
      } else if (kind === 'acid') {
        a.hp -= 8;
        state.recentPopups.push({ x: a.x, y: a.y, text: '-8 ACID', color: '#a3e635' });
        rustActorGear(state, a, RUST_CHANCE.acidSplash, ['body', 'arm', 'head', 'hand'], 'The acid burst');
      }
    }
  }

  resolveOriginalBodyDeath(state);
  clearBlastDead(state);

  if (state.player.hp <= 0 && !state.gameOver) {
    pushLog(state, 'You are caught in your own blast.', 'damage');
    if (killPlayer(state, `Consumed by your own ${item.name}`, { kind: item.grenadeKind === 'acid' ? 'acid' : item.grenadeKind === 'thermal' ? 'fire' : 'blast', killerName: item.name })) {
      state.player.hp = 0;
      return state;
    }
  }

  state.player.energy -= 100;
  advanceScheduler(state);
  return state;
}
