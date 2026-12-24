/**
 * Caverns of Tob engine: wall materials, digging, smashing and breaching.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { settleOnArrival } from '../../tobEngine';
import type { OverworldBiome, TileCell, TobGameState, WallMaterial } from './model';
import { MAP_H, MAP_W, attrMod, idxOf, pushLog } from './core';
import { getActorEffectiveStr, getActorWeapons, getStrengthBreachDamage } from './stats';

// ============================================================================
// Phase 3.2: Physical Wall Durability, Materials & Breaching
// ============================================================================
export function assignWallMaterials(tiles: TileCell[], depth: number, biome: OverworldBiome): void {
  const cx = Math.floor(MAP_W / 2);
  const cy = Math.floor(MAP_H / 2);
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const t = tiles[idxOf(x, y)];
      if (t.kind === 'vault_door') {
        t.material = t.material ?? 'chrome';
        t.maxWallHp = t.maxWallHp ?? 28;
        t.wallHp = t.wallHp ?? t.maxWallHp;
      } else if (t.kind === 'wall') {
        if (!t.material) {
          const isBossSanctum =
            depth === 5 && x >= cx - 7 && x <= cx + 7 && y >= cy - 4 && y <= cy + 4;
          if (isBossSanctum) t.material = 'chrome';
          else if (biome === 'salt_dunes' || biome === 'settlement' || biome === 'brine_reef') t.material = 'salt';
          else t.material = 'stone';
        }
        const defaultHp = t.material === 'chrome' ? 48 : t.material === 'salt' ? 14 : 24;
        t.maxWallHp = t.maxWallHp ?? defaultHp;
        t.wallHp = t.wallHp ?? t.maxWallHp;
      }
    }
  }
}

/**
 * Whether the pilgrim can dig the interior wall or vault door at (x, y), and how hard each blow lands.
 * The same rules bump-digging used before Phase 22: a pickaxe, a vault door, a wall already cracked, or salt
 * against a strong arm or a keen edge.
 */
export function getWallDig(
  state: TobGameState,
  tile: TileCell,
  x: number,
  y: number
): { damage: number; source: string; hasPickaxe: boolean } | null {
  const isInterior = x > 0 && y > 0 && x < MAP_W - 1 && y < MAP_H - 1;
  if (!isInterior || (tile.kind !== 'wall' && tile.kind !== 'vault_door')) return null;
  const hasPickaxe = state.player.bodyParts.some((bp) => !bp.severed && bp.equipped?.isPickaxe);
  const bestPV = getActorWeapons(state.player).reduce((acc, w) => Math.max(acc, w.pv), 3);
  const alreadyCracked = tile.wallHp !== undefined && tile.maxWallHp !== undefined && tile.wallHp < tile.maxWallHp;
  const canStrForce = attrMod(getActorEffectiveStr(state.player)) >= 2;
  const workable =
    hasPickaxe || tile.kind === 'vault_door' || alreadyCracked || (tile.material === 'salt' && (bestPV >= 8 || canStrForce));
  if (!workable) return null;
  return {
    damage: getStrengthBreachDamage(state.player, tile.kind, hasPickaxe, bestPV, tile.material),
    source: hasPickaxe ? 'Your Mining Pickaxe' : 'Your strike',
    hasPickaxe,
  };
}

/**
 * Why a forced blow does nothing to a wall, pillar or vault door that getWallDig turned away; null when the tile
 * is not one. Pure: no RNG, no state.
 */
export function getWallSmashRefusal(tile: TileCell): string | null {
  if (tile.kind === 'pillar') return 'The pillar is solid load-bearing stone. It will not give.';
  if (tile.kind !== 'wall' && tile.kind !== 'vault_door') return null;
  const mat: WallMaterial = tile.material ?? (tile.kind === 'vault_door' ? 'chrome' : 'stone');
  if (mat === 'chrome' || tile.kind === 'vault_door') {
    return 'The chrome bulkhead does not so much as scratch. A pickaxe, acid or a thermal charge might.';
  }
  if (mat === 'salt') return 'The salt crust shrugs off the blow. A stronger arm, a keen edge or a pickaxe would bite.';
  return 'The stone wall will not yield to blows. A pickaxe, or acid to crack it first, would.';
}

export function damageWallTile(
  state: TobGameState,
  x: number,
  y: number,
  dmg: number,
  sourceLabel: string,
  leaveAcid: boolean,
  leaveFire: boolean
): void {
  if (x <= 0 || y <= 0 || x >= MAP_W - 1 || y >= MAP_H - 1) return;
  const tile = state.tiles[idxOf(x, y)];
  if (tile.kind !== 'wall' && tile.kind !== 'vault_door') return;

  const mat: WallMaterial = tile.material ?? (tile.kind === 'vault_door' ? 'chrome' : 'stone');
  const maxHp = tile.maxWallHp ?? (tile.kind === 'vault_door' ? 28 : mat === 'chrome' ? 48 : mat === 'salt' ? 14 : 24);
  const curHp = tile.wallHp ?? maxHp;
  const nextHp = curHp - dmg;
  tile.material = mat;
  tile.maxWallHp = maxHp;
  tile.wallHp = nextHp;

  const targetName =
    tile.kind === 'vault_door'
      ? 'chrome vault door'
      : mat === 'chrome'
        ? 'chrome bulkhead'
        : mat === 'salt'
          ? 'salt crust wall'
          : 'stone wall';

  if (nextHp <= 0) {
    tile.kind = 'rubble';
    tile.wallHp = undefined;
    tile.maxWallHp = undefined;
    tile.material = undefined;
    if (leaveAcid) tile.liquid = { kind: 'acid', drams: 4 };
    if (leaveFire) tile.fireTurns = Math.max(tile.fireTurns ?? 0, 4);
    pushLog(state, `${sourceLabel} shatters the ${targetName} into walkable rubble!`, 'crit');
    state.recentPopups.push({ x, y, text: 'BREACHED', color: '#fde047' });
    settleOnArrival(state);
    state.pendingAudio.push('stairs');
  } else {
    pushLog(state, `${sourceLabel} chips the ${targetName} (${nextHp}/${maxHp} HP).`, 'combat');
    state.recentPopups.push({ x, y, text: `-${dmg}`, color: '#cbd5e1' });
    state.pendingAudio.push('clang');
  }
}
