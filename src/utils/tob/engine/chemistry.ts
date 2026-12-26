/**
 * Caverns of Tob engine: fire, acid, steam, electricity, and statuses.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { hasCondition } from '../tobBody';
import { POWER_CELL_DEFS } from '../tobArtifacts';
import { isActorUnderNormality, stepSpaceTimeVortices, suppressAstralEffects } from '../tobChrono';
import { ACID_WALL_DAMAGE, STEAM_TURNS, survivesAcid } from '../tobCollisions';
import { POISON_GAS_DAMAGE, POISON_GAS_TURNS, SLEEP_GAS_SAVE, SLEEP_GAS_STUN } from '../tobFoulAir';
import { FIRE_SPREAD_AT, UNDERGROWTH_BIOMES, burnOut, getFuel, survivesFire } from '../tobFire';
import { ACID_MELT_FURNITURE, type DeathKind } from '../tobProps';
import { hasGolemWard } from '../tobGolem';
import { isWaterLike } from '../tobLiquids';
import { STAIN_DURATION, canBurrowWall, getGasKind } from '../tobMatter';
import { getElectricalProfile } from '../tobMutations';
import { RUST_CHANCE } from '../tobRust';
import { GOVERNOR_ACID_DAMAGE } from '../tobSump';
import { NEUTRAL_TEMP } from '../tobTime';
import type { ActiveAbilityState, TobActor, TobGameState } from './model';
import {
  MAP_H,
  MAP_W,
  getActorAt,
  idxOf,
  inBounds,
  isHostileToPlayer,
  isOpaqueTile,
  isWalkableTile,
  nextRand,
  owIdxOf,
  pickOne,
  pushLog,
  randInt,
} from './core';
import {
  getBaseMutationRank,
  getDiseaseExposureChance,
  getHazardAvoidanceChance,
  getMutationRank,
  getPassiveRegenInterval,
  getPlayerBodyTempTarget,
  hasCybernetic,
  hasRespiratorGear,
  hasThermalGear,
  isPlayerChilled,
  rollToughnessSave,
  rustActorGear,
  updateHeldItem,
} from './stats';
import { damageWallTile } from './walls';
import { breatheSmoke, isFoulAirFor } from './foulAir';
import { infectActorCondition } from './body';
import { getTicGround } from './joinery';
import { BODY_TEMP_MAX, BODY_TEMP_MIN } from './quests';
import { isBraced } from './held';
import { clearPitonAnchor, getAcidWaderCoverage, isPitonAnchored } from './hoard';
import { spillStore } from './containers';
import { damageGovernor, tickSumpHazards } from './sump';
import { getFireKiller } from './bosses';
import { registerAssault } from './crime';
import { handleEnemyDeath, settlePhaseExit } from './combat';
import { killPlayer, resolveOriginalBodyDeath, tickDominationTether } from './domination';
import { warpPlayerViaVortex } from './travel';
import { triggerCustomMealEffect } from './cooking';
import { ensureBecomingNook } from './implants';
import { tickSkills } from './skills';
import { tickGolem } from './golem';

/** Whether bare ground here is dry undergrowth that burns (tobFire). */
export function isUndergrowthHere(state: TobGameState): boolean {
  if (state.viewMode !== 'local' || state.depth !== 0) return false;
  return UNDERGROWTH_BIOMES.has(state.overworld[owIdxOf(state.owX, state.owY)]?.biome ?? '');
}

/** A tile whose fuel is spent: what is left, and what of a container's contents comes through. */
function burnOutTile(state: TobGameState, i: number, undergrowth: boolean): void {
  const t = state.tiles[i];
  const x = i % MAP_W;
  const y = Math.floor(i / MAP_W);
  const loot = t.container?.loot ?? [];
  state.tiles[i] = burnOut(t, undergrowth);
  if (loot.length === 0) return;
  const kept = loot.filter(survivesFire);
  spillStore(state, x, y, t.container?.owner, kept);
  if (state.visible[i] === 1) {
    pushLog(
      state,
      kept.length > 0
        ? `The ${t.feature ?? 'store'} burns away; ${kept.map((it) => it.name).join(', ')} come${kept.length === 1 ? 's' : ''} through the fire.`
        : `The ${t.feature ?? 'store'} burns away with everything in it.`,
      'damage'
    );
  }
}

/** Quirk batch 5: acid eats a store and spills what it cannot eat. A guarded store's goods stay owned on the floor. */
export function meltContainer(state: TobGameState, x: number, y: number): void {
  const i = idxOf(x, y);
  const t = state.tiles[i];
  if (!t.container) return;
  const loot = t.container.loot;
  const kept = loot.filter(survivesAcid);
  state.tiles[i] = { ...t, kind: 'floor', feature: undefined, container: undefined };
  spillStore(state, x, y, t.container.owner, kept);
  if (state.openContainer?.x === x && state.openContainer?.y === y) state.openContainer = null;
  if (state.visible[i] === 1) {
    const name = t.feature ?? 'store';
    pushLog(
      state,
      kept.length > 0
        ? `The acid eats the ${name} away; ${kept.map((it) => it.name).join(', ')} come${kept.length === 1 ? 's' : ''} through it.`
        : loot.length > 0
          ? `The acid eats the ${name} away, and all it held.`
          : `The acid eats the empty ${name} away.`,
      'damage'
    );
  }
}

/** Quirk batch 5: water on fire or lava throws up a cloud that hides what is behind it for a few turns. */
export function raiseSteam(state: TobGameState, x: number, y: number): void {
  for (const [dx, dy] of [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const tx = x + dx;
    const ty = y + dy;
    if (!inBounds(tx, ty)) continue;
    const t = state.tiles[idxOf(tx, ty)];
    if (isOpaqueTile(t.kind) || t.kind === 'pillar') continue;
    t.steamTurns = Math.max(t.steamTurns ?? 0, STEAM_TURNS);
  }
  state.recentPopups.push({ x, y, text: 'STEAM', color: '#e2e8f0' });
}

/** Quirk batch 5: acid poured on a door, wall or vault door. Doors go at once; walls lose HP by material. */
export function corrodeWithAcid(state: TobGameState, x: number, y: number, potency: number): void {
  const i = idxOf(x, y);
  const tile = state.tiles[i];
  if (tile.feature === 'manifold_governor') {
    damageGovernor(state, x, y, Math.max(1, Math.round(GOVERNOR_ACID_DAMAGE * Math.max(0.25, Math.min(3, potency)))), 'The acid eats into the Governor');
    return;
  }
  if (tile.kind === 'door') {
    state.tiles[i] = { ...tile, kind: 'rubble', liquid: { kind: 'acid', drams: 1 } };
    pushLog(state, 'The acid eats the door off its hinges.', 'combat');
    state.recentPopups.push({ x, y, text: 'EATEN', color: '#a3e635' });
    return;
  }
  if (tile.kind === 'furniture' && !tile.container && tile.feature && ACID_MELT_FURNITURE.has(tile.feature)) {
    const what = tile.feature.replace(/_/g, ' ');
    state.tiles[i] = {
      ...tile,
      kind: 'floor',
      feature: undefined,
      epitaph: undefined,
      wallHp: undefined,
      maxWallHp: undefined,
      liquid: { kind: 'acid', drams: 1 },
    };
    pushLog(state, `The acid dissolves the ${what} into sludge.`, 'combat');
    state.recentPopups.push({ x, y, text: 'MELTED', color: '#a3e635' });
    return;
  }
  const mat = tile.kind === 'vault_door' ? 'vault' : tile.material ?? 'stone';
  const dmg = Math.max(1, Math.round(ACID_WALL_DAMAGE[mat] * Math.max(0.25, Math.min(3, potency))));
  damageWallTile(state, x, y, dmg, 'The acid', true, false);
}

export function tickChemistryAndStatuses(state: TobGameState): void {
  ensureBecomingNook(state);
  tickSumpHazards(state);
  const undergrowth = isUndergrowthHere(state);

  // 1. Spread fire across oil (at once) and anything else that burns (on a clock), tick down burning tiles
  const newlyIgnited: number[] = [];
  const catching = new Map<number, number>();
  const spreadBy = new Map<number, string | undefined>();
  const burnedOut: number[] = [];
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const i = idxOf(x, y);
      const t = state.tiles[i];
      if ((t.steamTurns ?? 0) > 0) t.steamTurns = (t.steamTurns ?? 1) - 1;
      if (t.fireBy && !((t.fireTurns ?? 0) > 0)) t.fireBy = undefined;
      if ((t.fireTurns ?? 0) > 0) {
        const dirs = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
        for (const [dx, dy] of dirs) {
          const nx = x + dx;
          const ny = y + dy;
          if (!inBounds(nx, ny)) continue;
          const ni = idxOf(nx, ny);
          const nt = state.tiles[ni];
          if (nt.liquid?.kind === 'oil' && !(nt.fireTurns && nt.fireTurns > 0)) {
            newlyIgnited.push(ni);
            spreadBy.set(ni, t.fireBy);
          }
        }
        if ((t.iceTurns ?? 0) > 0) {
          t.iceTurns = 0;
        }
        if (isWaterLike(t.liquid?.kind)) {
          t.liquid = null;
          t.fireTurns = 0;
          t.fireBy = undefined;
          continue;
        }
        t.fireTurns = (t.fireTurns ?? 1) - 1;
        if (t.fireTurns === FIRE_SPREAD_AT) {
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            if (!inBounds(x + dx, y + dy)) continue;
            const ni = idxOf(x + dx, y + dy);
            const nt = state.tiles[ni];
            const fuel = (nt.fireTurns ?? 0) > 0 ? 0 : getFuel(nt, undergrowth);
            if (fuel > 0) {
              catching.set(ni, fuel);
              if (!spreadBy.has(ni)) spreadBy.set(ni, t.fireBy);
            }
          }
        }
        if (t.fireTurns <= 0) {
          t.fireTurns = 0;
          t.fireBy = undefined;
          if (t.liquid?.kind === 'oil') t.liquid = null;
          if (getFuel(t, undergrowth) > 0) burnedOut.push(i);
        }
      } else if ((t.iceTurns ?? 0) > 0) {
        t.iceTurns = (t.iceTurns ?? 1) - 1;
      }
      if ((t.normalityTurns ?? 0) > 0) {
        t.normalityTurns = (t.normalityTurns ?? 1) - 1;
        if ((t.forceWallTurns ?? 0) > 0) t.forceWallTurns = 0;
      }
      if ((t.forceWallTurns ?? 0) > 0) {
        t.forceWallTurns = (t.forceWallTurns ?? 1) - 1;
      }
      if ((t.gasTurns ?? 0) > 0) {
        const gKind = getGasKind(t);
        if (gKind === 'flammable') {
          // Flame on the tile or beside it, lava, or anyone alight standing in it.
          let nearFire = [state.player, ...state.enemies].some((a) => a.burnTurns > 0 && a.x === x && a.y === y);
          let litBy = t.fireBy;
          for (const [fdx, fdy] of [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0]]) {
            if (nearFire || !inBounds(x + fdx, y + fdy)) continue;
            const f = state.tiles[idxOf(x + fdx, y + fdy)];
            if ((f.fireTurns ?? 0) <= 0 && f.liquid?.kind !== 'lava') continue;
            nearFire = true;
            litBy = f.fireBy;
          }
          if (nearFire) {
            if ((t.fireTurns ?? 0) <= 0) t.fireBy = litBy;
            t.fireTurns = Math.max(t.fireTurns ?? 0, 4);
            t.gasTurns = 0;
            t.gasDmg = 0;
            t.gasKind = undefined;
            continue;
          }
        } else if (gKind === 'corrosive' && (t.gasDmg ?? 0) >= 6) {
          for (const [edx, edy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
            const ex = x + edx;
            const ey = y + edy;
            if (inBounds(ex, ey) && canBurrowWall(state.tiles[idxOf(ex, ey)], ex, ey, MAP_W, MAP_H)) {
              damageWallTile(state, ex, ey, 3, 'Corrosive gas', false, false);
            }
          }
        }
        t.gasTurns = (t.gasTurns ?? 1) - 1;
        if (t.gasTurns <= 0) {
          t.gasTurns = 0;
          t.gasDmg = 0;
          t.gasKind = undefined;
        }
      }
    }
  }
  for (const ni of newlyIgnited) {
    state.tiles[ni].fireTurns = 6;
    state.tiles[ni].fireBy = spreadBy.get(ni);
  }
  for (const [ni, fuel] of catching) {
    if ((state.tiles[ni].fireTurns ?? 0) === 0) {
      state.tiles[ni].fireTurns = fuel;
      state.tiles[ni].fireBy = spreadBy.get(ni);
    }
  }
  for (const i of burnedOut) burnOutTile(state, i, undergrowth);
  breatheSmoke(state, burnedOut);

  // 1b. Tick Temporal Fugue clones, Normality suppression, and Space-Time Vortices
  state.enemies = state.enemies.filter((e) => {
    if (e.isTemporalClone) {
      e.temporalTurnsLeft = (e.temporalTurnsLeft ?? 1) - 1;
      if (e.temporalTurnsLeft <= 0) {
        state.recentPopups.push({ x: e.x, y: e.y, text: 'DISSOLVED', color: '#a855f7' });
        pushLog(state, e.aiRole === 'turret' ? `${e.name} winds down and falls to scrap.` : `${e.name} snaps back into its parent timeline.`, 'info');
        return false;
      }
    }
    return true;
  });

  if (state.vortices && state.vortices.length > 0) {
    const vRes = stepSpaceTimeVortices({
      vortices: state.vortices,
      tiles: state.tiles,
      mapW: MAP_W,
      mapH: MAP_H,
      player: state.player,
      enemies: state.enemies,
      groundItems: state.groundItems,
      randInt: (min, max) => randInt(state, min, max),
      isWalkable: isWalkableTile,
      // One thrown grenade is not a way past the last boss. (A swallowed Cherub is replaced at once instead.)
      isAnchored: (a) => a.bossId === 'cistern_mind',
      onLog: (msg, tone) => pushLog(state, msg, tone),
      onPopup: (x, y, text, color) => state.recentPopups.push({ x, y, text, color }),
    });
    state.vortices = vRes.survivingVortices;
    if (vRes.removedItemIds.size > 0) {
      state.groundItems = state.groundItems.filter((it) => !vRes.removedItemIds.has(it.id));
    }
    if (vRes.swallowedEnemyIds.size > 0) {
      state.enemies = state.enemies.filter((e) => !vRes.swallowedEnemyIds.has(e.id));
    }
    if (vRes.playerWarpDepth !== null) {
      warpPlayerViaVortex(state, vRes.playerWarpDepth);
      return;
    }
  }

  // 2. Apply thermal/liquid/status ticks to player and enemies
  const allActors: TobActor[] = [state.player, ...state.enemies];
  for (const a of allActors) {
    const aTile = state.tiles[idxOf(a.x, a.y)];
    if (isActorUnderNormality(aTile, a)) {
      const stripped = suppressAstralEffects(a);
      if (stripped.length > 0) {
        state.recentPopups.push({ x: a.x, y: a.y, text: 'NORMALITY!', color: '#cbd5e1' });
        pushLog(
          state,
          `${a.isPlayer ? 'Your' : `${a.name}'s`} ${stripped.join(', ')} is suppressed by normality!`,
          'mutation'
        );
        if (stripped.includes('Phasing')) settlePhaseExit(state, a);
      }
    }
  }
  const lethal: { hit: { cause: string; kind: DeathKind; killerName?: string } | null } = { hit: null };
  const notePlayerHit = (cause: string, kind: DeathKind, killerName?: string) => {
    if (state.player.hp <= 0 && !lethal.hit) lethal.hit = { cause, kind, killerName };
  };
  for (const a of allActors) {
    if (a.hp <= 0) continue;
    a.temp = a.temp ?? 25;
    a.burnTurns = a.burnTurns ?? 0;
    a.freezeTurns = a.freezeTurns ?? 0;
    a.poisonTurns = a.poisonTurns ?? 0;
    if ((a.calmTurns ?? 0) > 0) a.calmTurns = (a.calmTurns ?? 1) - 1;

    const tile = state.tiles[idxOf(a.x, a.y)];
    // Winged or out-of-phase actors never touch burning or acid ground.
    // Post-audit: the Cherub strides through its Sanctum's braziers unhurt. Idling over them, it once burned
    // itself to half its HP with no one in the room.
    const isFlying = a.mutations.includes('wings') || (a.phaseTurns ?? 0) > 0 || Boolean(a.isBoss);
    // Thermal Carapace meal / Dermal Insulation: genuinely immune to fire, burning and freezing.
    const thermalImmune =
      hasGolemWard(a, 'heat') || (a.isPlayer && (a.mealBuff?.id === 'thermal_carapace' || hasCybernetic(a, 'dermal_insulation')));
    if ((tile.fireTurns ?? 0) > 0 && !isFlying) {
      if (!thermalImmune) {
        if (nextRand(state) < getHazardAvoidanceChance(a)) {
          if (a.isPlayer) pushLog(state, 'You sidestep the licking flames cleanly!', 'info');
        } else {
          const tGear = hasThermalGear(a);
          const tSpike = tGear ? 17 : 35;
          const fDmg = tGear ? 1 : 3;
          a.temp += tSpike;
          a.hp -= fDmg;
          a.burnBy = tile.fireBy;
          if (a.isPlayer) {
            pushLog(state, tGear ? 'Insulated gear blunts the flames (-1 HP).' : 'Flames sear you for 3 damage!', 'damage');
            triggerCustomMealEffect(state, 'on_fire_damage');
            const fk = getFireKiller(state, a);
            notePlayerHit(fk ? `Incinerated by ${fk.name}’s fire` : `Burned to ash in ${state.zoneName}`, 'fire', fk?.name);
          }
        }
      }
    } else if (isWaterLike(tile.liquid?.kind)) {
      if (a.burnTurns > 0) {
        a.burnTurns = 0;
        raiseSteam(state, a.x, a.y);
        if (a.isPlayer) pushLog(state, 'The water douses the flames in a gout of steam.', 'info');
      }
      if (a.temp > 25) a.temp = Math.max(25, a.temp - 25);
      // Phase 23: the Rust Wells bleed orange water that corrodes whatever wades through it.
      if (!isFlying && state.viewMode === 'local' && state.overworld[owIdxOf(state.owX, state.owY)]?.landmarkId === 'rust_wells') {
        rustActorGear(state, a, RUST_CHANCE.rustWater, ['feet'], 'The orange water of the Rust Wells');
      }
    } else if (tile.liquid?.kind === 'acid' && a.shadeTurns === 0 && !isFlying && !hasGolemWard(a, 'acid') && !(tile.iceTurns && tile.iceTurns > 0)) {
      if (nextRand(state) < getHazardAvoidanceChance(a)) {
        if (a.isPlayer) pushLog(state, 'You pick your footing cleanly over the caustic acid!', 'info');
      } else {
        const cov = getAcidWaderCoverage(a);
        const burn = cov >= 1 ? 1 : cov > 0 ? 2 : 3;
        a.hp -= burn;
        const rustOdds = RUST_CHANCE.acidPool * (1 - cov);
        if (rustOdds > 0) rustActorGear(state, a, rustOdds, ['feet'], 'The acid underfoot');
        if (a.isPlayer) {
          pushLog(
            state,
            cov >= 1
              ? `Your waders blunt the acid underfoot (-${burn} HP, boots spared).`
              : cov > 0
                ? `Your waders cover half your footing against the acid (-${burn} HP).`
                : 'Acid burns your feet for 3 damage!',
            'damage'
          );
          if (!a.glotrot && nextRand(state) < getDiseaseExposureChance(a, 0.08)) {
            a.glotrot = true;
            pushLog(state, 'Caustic fumes blister your throat — you have contracted GLOTROT!', 'damage');
          }
          notePlayerHit(`Dissolved by caustic acid in ${state.zoneName}`, 'acid');
        }
      }
    }
    const gKind = getGasKind(tile);
    if (
      gKind !== null &&
      (a.phaseTurns ?? 0) <= 0 &&
      (a.forceBubbleTurns ?? 0) <= 0 &&
      !a.golem &&
      !hasCybernetic(a, 'filter_lung')
    ) {
      if (gKind === 'corrosive' && !a.mutations.includes('corrosive_gas')) {
        const baseGas = tile.gasDmg ?? 3;
        const gDmg = hasRespiratorGear(a) ? Math.max(1, Math.floor(baseGas / 2)) : baseGas;
        const wasHostile = !a.isPlayer && isHostileToPlayer(state, a);
        a.hp -= gDmg;
        a.hitFlash = 1;
        rustActorGear(state, a, RUST_CHANCE.gas, ['body', 'head', 'face', 'arm'], 'The corrosive cloud');
        if (a.isPlayer) {
          pushLog(state, hasRespiratorGear(a) ? `Respirator dampens the corrosive cloud (-${gDmg} HP).` : `Corrosive gas sears you (-${gDmg} HP)!`, 'damage');
          notePlayerHit(`Dissolved in a corrosive cloud in ${state.zoneName}`, 'acid');
        } else if (a.hp > 0 && !wasHostile && !a.isFollower && !a.isDormantBody) {
          registerAssault(state, a);
        }
      } else if (gKind === 'sleep' && isFoulAirFor(a, tile)) {
        if (!isBraced(state, a) && !rollToughnessSave(a, SLEEP_GAS_SAVE, () => nextRand(state)).success) {
          a.stunTurns = Math.max(a.stunTurns ?? 0, SLEEP_GAS_STUN);
          if (a.isPlayer) pushLog(state, 'Sleep gas overwhelms you (stunned)!', 'damage');
        }
      } else if (gKind === 'poison' && isFoulAirFor(a, tile)) {
        a.poisonTurns = Math.max(a.poisonTurns, POISON_GAS_TURNS);
        a.hp -= POISON_GAS_DAMAGE;
        a.hitFlash = 1;
        if (a.isPlayer) {
          pushLog(state, `Toxic vapour chokes you (-${POISON_GAS_DAMAGE} HP, poisoned)!`, 'damage');
          notePlayerHit(`Suffocated in toxic gas in ${state.zoneName}`, 'spores');
        }
      }
    }
    if (!isFlying && tile.liquid && !tile.civicWater && tile.liquid.drams >= 2 && !(tile.iceTurns && tile.iceTurns > 0)) {
      a.stain = { liquid: tile.liquid.kind, turns: STAIN_DURATION[tile.liquid.kind] ?? 10 };
    } else if (a.stain) {
      if (a.stain.liquid === 'oil' && a.burnTurns > 0) {
        a.burnTurns += 2;
        a.hp -= 2;
        a.hitFlash = 1;
        a.stain = undefined;
        if (a.isPlayer) pushLog(state, 'Oil on your clothes flares into searing flame (-2 HP)!', 'damage');
      } else if (isWaterLike(a.stain.liquid) && a.burnTurns > 0) {
        a.burnTurns = 0;
        if (a.isPlayer) pushLog(state, 'Water soaking your gear quenches the flames.', 'info');
      } else if (a.stain.liquid === 'acid' && !hasGolemWard(a, 'acid')) {
        a.hp -= 1;
        if (a.isPlayer) {
          pushLog(state, 'Acid soaking your gear stings (-1 HP).', 'damage');
          notePlayerHit(`Dissolved by acid-soaked gear in ${state.zoneName}`, 'acid');
        }
      }
      if (a.stain) {
        const nextTurns = a.stain.turns - 1;
        a.stain = nextTurns > 0 ? { liquid: a.stain.liquid, turns: nextTurns } : undefined;
      }
    }
    if ((a.forceBubbleTurns ?? 0) > 0) {
      a.forceBubbleTurns = (a.forceBubbleTurns ?? 1) - 1;
      if (a.forceBubbleTurns === 0 && a.isPlayer) {
        pushLog(state, 'Your Force Bubble flickers and collapses.', 'info');
      }
    }
    if ((a.mentalMirrorTurns ?? 0) > 0) {
      a.mentalMirrorTurns = (a.mentalMirrorTurns ?? 1) - 1;
      if (a.mentalMirrorTurns === 0 && a.isPlayer) {
        pushLog(state, 'Your Mental Mirror dims.', 'info');
      }
    }
    if ((a.maPenaltyTurns ?? 0) > 0) {
      a.maPenaltyTurns = (a.maPenaltyTurns ?? 1) - 1;
      if (a.maPenaltyTurns <= 0) {
        a.maPenaltyTurns = 0;
        a.maPenalty = 0;
      }
    }
    if ((a.tempEgoTurns ?? 0) > 0) {
      a.tempEgoTurns = (a.tempEgoTurns ?? 1) - 1;
      if (a.tempEgoTurns <= 0) {
        a.tempEgoTurns = 0;
        a.tempEgoBonus = 0;
      }
    }
    if ((a.tempBeguileTurns ?? 0) > 0) {
      a.tempBeguileTurns = (a.tempBeguileTurns ?? 1) - 1;
    }
    if ((a.phaseTurns ?? 0) > 0) {
      a.phaseTurns = (a.phaseTurns ?? 1) - 1;
      if (a.phaseTurns === 0) {
        if (!settlePhaseExit(state, a) && a.isPlayer) {
          pushLog(state, 'Your phase stabilizes — you return to normal matter.', 'info');
        }
      } else if (a.isPlayer && a.phaseTurns <= 2 && !isWalkableTile(state.tiles[idxOf(a.x, a.y)].kind)) {
        pushLog(state, `Your phase is failing (${a.phaseTurns}t) and you are still inside solid matter!`, 'damage');
      }
    }
    if (a.combatCooldowns) {
      if ((a.combatCooldowns.charge ?? 0) > 0) a.combatCooldowns.charge = Math.max(0, (a.combatCooldowns.charge ?? 0) - 1);
      if ((a.combatCooldowns.juke ?? 0) > 0) a.combatCooldowns.juke = Math.max(0, (a.combatCooldowns.juke ?? 0) - 1);
      if ((a.combatCooldowns.disarm ?? 0) > 0) a.combatCooldowns.disarm = Math.max(0, (a.combatCooldowns.disarm ?? 0) - 1);
    }
    tickSkills(state, a);
    if (a.isPlayer && a.customMeal && a.customMeal.turnsLeft > 0) {
      if (a.customMeal.trigger === 'on_low_hp') {
        if (a.hp > 0 && a.hp < a.maxHp / 3) triggerCustomMealEffect(state, 'on_low_hp');
        else if (a.hp > a.maxHp / 2 && a.customMeal) a.customMeal.lowHpArmed = true;
      }
    }
    if (a.isPlayer && a.customMeal && a.customMeal.turnsLeft > 0) {
      a.customMeal.turnsLeft -= 1;
      if (a.customMeal.turnsLeft <= 0) {
        a.customMeal = null;
        pushLog(state, 'Your alchemical meal buff fades.', 'info');
      }
    }
    // Natural TOU + WIL regen when not actively bleeding/burning/poisoned
    if (a.isPlayer && a.hp < a.maxHp && a.bleedTurns === 0 && a.burnTurns === 0 && a.poisonTurns === 0 && !isPlayerChilled(state)) {
      const regenInterval = getPassiveRegenInterval(a);
      if (state.turn % regenInterval === 0) {
        a.hp = Math.min(a.maxHp, a.hp + 1);
      }
    }
    if (a.isPlayer && a.pitonAnchor && (state.turn > a.pitonAnchor.untilTurn || a.x !== a.pitonAnchor.x || a.y !== a.pitonAnchor.y)) {
      const expired = state.turn > a.pitonAnchor.untilTurn;
      clearPitonAnchor(a);
      if (expired) pushLog(state, 'Your Silt-Anchor Piton works loose and gives way.', 'info');
    }
    if (a.isPlayer && a.hitFlash >= 0.9 && a.defects?.includes('blinking_tic') && nextRand(state) < 0.18) {
      if (isPitonAnchored(state, a)) {
        pushLog(state, 'Your piton holds you fast against the Blinking Tic!', 'info');
      } else {
      const candidates: Array<{ x: number; y: number }> = [];
      const joined = getTicGround(state, a);
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = a.x + dx;
          const ny = a.y + dy;
          if (!inBounds(nx, ny)) continue;
          if (!isWalkableTile(state.tiles[idxOf(nx, ny)].kind)) continue;
          if (getActorAt(state, nx, ny)) continue;
          if (joined && !joined.has(idxOf(nx, ny))) continue;
          candidates.push({ x: nx, y: ny });
        }
      }
      if (candidates.length > 0) {
        const dst = pickOne(state, candidates);
        a.x = dst.x;
        a.y = dst.y;
        pushLog(state, 'Blinking Tic! Spatial spasm teleports you across the room!', 'mutation');
        state.recentPopups.push({ x: dst.x, y: dst.y, text: 'TIC BLINK', color: '#e879f9' });
        state.pendingAudio.push('mutation');
      }
      }
    }

    // Drift toward ambient: the open-sky diurnal temperature for the pilgrim on the surface, 25C otherwise
    const driftTarget = a.isPlayer ? getPlayerBodyTempTarget(state) : NEUTRAL_TEMP;
    // A body holds only so much heat or cold. Uncapped, a turret's laser (+85 a hit against 8 a turn of
    // cooling) stacked a pilgrim to tens of thousands of degrees, to burn for thousands of turns after.
    a.temp = Math.max(BODY_TEMP_MIN, Math.min(BODY_TEMP_MAX, a.temp));
    if (a.temp > driftTarget) a.temp = Math.max(driftTarget, a.temp - 8);
    else if (a.temp < driftTarget) a.temp = Math.min(driftTarget, a.temp + 8);

    if (thermalImmune) {
      a.temp = 25;
      a.burnTurns = 0;
      a.freezeTurns = 0;
    }
    if (a.temp >= 100 && a.burnTurns === 0) a.burnTurns = 3;
    if (a.temp <= -20 && a.freezeTurns === 0 && !isBraced(state, a)) a.freezeTurns = 2;

    if (a.burnTurns > 0) {
      a.burnTurns -= 1;
      const bDmg = hasThermalGear(a) ? 1 : 3;
      a.hp -= bDmg;
      if (tile.liquid?.kind === 'oil') {
        if (!((tile.fireTurns ?? 0) > 0)) tile.fireBy = a.burnBy;
        tile.fireTurns = Math.max(tile.fireTurns ?? 0, 6);
      }
      // A burning creature sets what it stands on alight, if it will burn.
      else if ((tile.fireTurns ?? 0) === 0) {
        const fuel = getFuel(tile, isUndergrowthHere(state));
        if (fuel > 0) {
          tile.fireTurns = fuel;
          tile.fireBy = a.burnBy;
        }
      }
      if (a.isPlayer) {
        pushLog(state, bDmg === 1 ? 'Your insulation dampens the burn (-1 HP).' : 'You burn for 3 damage!', 'damage');
        triggerCustomMealEffect(state, 'on_fire_damage');
        const fk = getFireKiller(state, a);
        notePlayerHit(fk ? `Incinerated by ${fk.name}’s fire` : `Burned to ash in ${state.zoneName}`, 'fire', fk?.name);
      }
    }
    // The pilgrim's are spent by advanceScheduler, a lost turn each (engine/held.ts).
    if (a.freezeTurns > 0 && !a.isPlayer) {
      a.freezeTurns -= 1;
    }
    if ((a.stunTurns ?? 0) > 0 && !a.isPlayer) {
      a.stunTurns = (a.stunTurns ?? 0) - 1;
    }
    if (thermalImmune && (tile.fireTurns ?? 0) > 0 && a.mealBuff?.id === 'thermal_carapace') {
      a.hp = Math.min(a.maxHp, a.hp + 2);
    }
    if (a.mealBuff && (a.isPlayer || a.isFollower)) {
      if (a.mealBuff.id === 'sand_strider' && state.turn % 4 === 0 && a.hp < a.maxHp) {
        a.hp = Math.min(a.maxHp, a.hp + 1);
      }
      a.mealBuff.turns -= 1;
      if (a.mealBuff.turns <= 0) {
        if (a.isPlayer) pushLog(state, `The lingering effect of ${a.mealBuff.name} fades.`, 'info');
        a.mealBuff = null;
      }
    }
    if (a.poisonTurns > 0 && a.isPlayer && hasCybernetic(a, 'filter_lung')) {
      a.poisonTurns = 0;
      pushLog(state, 'Your Filter Lung scrubs the venom from your blood.', 'mutation');
    }
    if (a.poisonTurns > 0) {
      a.poisonTurns -= 1;
      const pGear = hasRespiratorGear(a);
      const pDmg = pGear ? 1 : 2;
      a.hp -= pDmg;
      if (a.isPlayer) {
        pushLog(state, pGear ? 'Respirator filters ease the venom (-1 HP).' : 'Venom courses through your veins (-2 HP).', 'damage');
        notePlayerHit(`Succumbed to venom in ${state.zoneName}`, 'poison');
      }
      if (a.poisonTurns > 0 && rollToughnessSave(a, pGear ? 10 : 14, () => nextRand(state)).success) {
        a.poisonTurns = Math.max(0, a.poisonTurns - 1);
        if (a.isPlayer && a.poisonTurns === 0) {
          pushLog(state, 'Your constitution burns off the last of the venom.', 'info');
        }
      }
    }

    // Fungal Marshes spore infection
    if (
      a.isPlayer &&
      !a.golem &&
      !hasCondition(a, 'glowcrust') &&
      !hasCybernetic(a, 'filter_lung') &&
      !hasRespiratorGear(a) &&
      state.zoneName.includes('Fungal Marshes') &&
      nextRand(state) < getDiseaseExposureChance(a, 0.015)
    ) {
      infectActorCondition(state, a, 'glowcrust');
    }
  }

  tickGolem(state);

  // Clean up enemies slain by fire/acid/poison. Every death goes through handleEnemyDeath, as a bleed does:
  // a Cherub that burned or bled out here once left the roster unbroken, and its Sanctum was cached without
  // it for good (Act I could never end), and companions dying this way dropped none of their gear.
  resolveOriginalBodyDeath(state);
  for (const e of state.enemies.filter((en) => en.hp <= 0)) {
    if (state.visible[idxOf(e.x, e.y)] === 1) pushLog(state, `The ${e.name} succumbs to the elements.`, 'combat');
    handleEnemyDeath(state, e, getFireKiller(state, e));
  }

  if (state.player.hp <= 0 && !state.gameOver) {
    const finalCause = lethal.hit?.cause ?? `Claimed by the caverns in ${state.zoneName}`;
    if (killPlayer(state, finalCause, lethal.hit ? { kind: lethal.hit.kind, killerName: lethal.hit.killerName } : undefined)) {
      state.player.hp = 0;
      pushLog(state, 'You collapse in the caverns.', 'damage');
    }
  }
  tickDominationTether(state);
}

/** Builds bodily charge; once full, trickles the surplus into the first drained power cell carried. */
export function tickElectricalCapacitor(state: TobGameState, ab: ActiveAbilityState): void {
  const profile = getElectricalProfile(getMutationRank(state.player, 'electrical_generation'));
  ab.maxCharges = profile.maxCharges;
  ab.rechargeCounter += 1;
  if (ab.charges < ab.maxCharges) {
    if (ab.rechargeCounter >= profile.chargeInterval) {
      ab.rechargeCounter = 0;
      ab.charges += 1;
    }
    return;
  }
  ab.charges = ab.maxCharges;
  if (ab.rechargeCounter < profile.cellTrickleInterval) return;
  ab.rechargeCounter = 0;
  const worn = state.player.bodyParts.flatMap((bp) => (bp.equipped ? [bp.equipped] : []));
  const drained = [...worn, ...state.player.inventory].find(
    (it) => it.powerCell && (it.cellCharge ?? 0) < POWER_CELL_DEFS[it.powerCell].maxCharge
  );
  if (!drained?.powerCell) return;
  const nextCharge = (drained.cellCharge ?? 0) + 1;
  updateHeldItem(state.player, drained.id, (it) => ({ ...it, cellCharge: nextCharge }));
  pushLog(
    state,
    `Surplus voltage seeps into your ${drained.name} (${nextCharge}/${POWER_CELL_DEFS[drained.powerCell].maxCharge} charge).`,
    'mutation'
  );
}

/** Aligns the stored charge pool with the rank; saves from before 11.3 have no pool at all. */
export function syncElectricalPool(actor: TobActor, refill = false): void {
  const ab = actor.abilities?.find((a) => a.id === 'electrical_generation');
  if (!ab) return;
  const { maxCharges } = getElectricalProfile(getMutationRank(actor, 'electrical_generation'));
  const hadPool = ab.maxCharges > 0;
  ab.maxCharges = maxCharges;
  ab.charges = refill || !hadPool ? maxCharges : Math.min(ab.charges, maxCharges);
}

/** Sizes every charge pool that depends on a rank to the rank that works now. `refill` also fills them. */
export function syncRankPools(actor: TobActor, refill = false): void {
  syncElectricalPool(actor, refill);
  const light = actor.abilities?.find((a) => a.id === 'light_manipulation');
  if (!light || !actor.mutations.includes('light_manipulation')) return;
  light.maxCharges = 3 + getBaseMutationRank(actor, 'light_manipulation');
  light.charges = refill ? light.maxCharges : Math.min(light.charges, light.maxCharges);
}
