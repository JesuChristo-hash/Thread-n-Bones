/**
 * Caverns of Tob engine: vessels, pouring, splashing, drinking and boiling.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { cloneItemDeep, isOneOfAKind } from '../tobChrono';
import { CALMED_BY_WATER, WATER_CALM_TURNS, WATER_INDIFFERENT, WATER_INSULT_REP } from '../tobCollisions';
import { isArcActor } from '../tobCompanionArc';
import { getFactionDisplayName } from '../tobFactions';
import {
  ALL_LIQUID_KINDS,
  HARMFUL_LIQUIDS,
  LIQUID_DEFS,
  type LiquidKind,
  VESSEL_DEFS,
  type VesselKind,
  addLiquidToPool,
  describeVesselContents,
  drainVessel,
  fillVessel,
  getBoiledYield,
  getLegacyVesselFor,
  getMixtureSummary,
  getVesselDrams,
  getVesselFreeSpace,
  getVesselRefusal,
  isPotableLiquid,
  isVesselItem,
  isVolatileLiquid,
  isWaterLike,
  normalizeMixture,
  relabelVessel,
  repairVesselValue,
  takeLiquidFromPool,
} from '../tobLiquids';
import { RUST_CHANCE } from '../tobRust';
import { checkVesselMixGuard, compactTileMixture } from '../tobMatter';
import { isGolemActor } from '../tobGolem';
import type { Attributes, TobActor, TobGameState, TobItem } from './model';
import {
  MAP_H,
  MAP_W,
  cloneForMutation,
  idxOf,
  inBounds,
  isHostileToPlayer,
  isOpaqueTile,
  nextRand,
  owIdxOf,
  pushLog,
} from './core';
import { ITEM_TEMPLATES, type ItemTemplate } from './itemTemplates';
import { rollToughnessSave, rollWillpowerSave, rustActorGear } from './stats';
import { createItemFromTemplate } from './items';
import { isZoneTileWalkable } from './joinery';
import { bearsSeal, drinksBrineClean } from './worldgen';
import { provokeActor } from './towns';
import { type CrimeSceneInput, registerAssault, reportCrime, warnBeforeTheft } from './crime';
import { handleEnemyDeath } from './combat';
import { checkShot, noteShot } from './missiles';
import { killPlayer } from './domination';
import { corrodeWithAcid, meltContainer, raiseSteam } from './chemistry';
import { advanceScheduler, hasVisibleHostile } from './scheduler';
import { triggerCustomMealEffect } from './cooking';
import { riskBrinePalsy } from './foulAir';

// ── Phase 13.2: utility vessels & liquid verbs ───────────────────────────────────────────────
// Vessels are inventory items (kind 'waterskin' + vesselKind). Every liquid verb replaces vessel
// items copy-on-write and relies on cloneForMutation's per-cell tile copy, so `prev` is never edited.

/** Drams moved by one pour or splash: 2 for mundane liquids, 1 for exotics. */
export function getLiquidPourDrams(liquid: LiquidKind): number {
  return LIQUID_DEFS[liquid]?.exotic ? 1 : 2;
}
export const SPLASH_RANGE = 4;
export const PHIAL_THROW_RANGE = 5;

const roundDrams = (n: number): number => Math.round(n * 10) / 10;

export function getVesselTemplate(kind: VesselKind): ItemTemplate | undefined {
  return ITEM_TEMPLATES.find((t) => t.vesselKind === kind && !t.liquidKind);
}

/** A fresh vessel item, optionally pre-filled (contents clamped to capacity and safety). */
export function makeVesselItem(
  idSrc: { nextId: number },
  kind: VesselKind,
  liquid?: LiquidKind | null,
  drams = 0
): TobItem {
  const tpl = getVesselTemplate(kind)!;
  const base = createItemFromTemplate(idSrc, tpl);
  if (!liquid || drams <= 0) return base;
  return fillVessel(base, liquid, drams).item;
}

export function getActorVessels(actor: TobActor): TobItem[] {
  return actor.inventory.filter((it) => isVesselItem(it));
}

/** Drams of `liquid` carried in vessels plus any un-migrated legacy flask pool (water ledger excluded). */
export function getCarriedLiquidDrams(actor: TobActor, liquid: LiquidKind): number {
  let total = actor.flasks?.[liquid] ?? 0;
  for (const it of actor.inventory) {
    if (isVesselItem(it) && it.liquidKind === liquid) total += getVesselDrams(it);
  }
  return roundDrams(total);
}

export function replacePlayerItem(state: TobGameState, item: TobItem): void {
  state.player.inventory = state.player.inventory.map((it) => (it.id === item.id ? item : it));
}

/**
 * Draw up to `drams` of `liquid`: from the named vessel only, else from vessels in pack order and
 * then any legacy flask pool. Returns the drams actually drawn.
 */
export function drawCarriedLiquid(
  state: TobGameState,
  liquid: LiquidKind,
  drams: number,
  vesselId?: string
): number {
  let need = roundDrams(drams);
  let drawn = 0;
  for (const it of state.player.inventory) {
    if (need <= 0) break;
    if (!isVesselItem(it) || it.liquidKind !== liquid) continue;
    if (vesselId && it.id !== vesselId) continue;
    const r = drainVessel(it, need);
    if (r.drained > 0) {
      replacePlayerItem(state, r.item);
      need = roundDrams(need - r.drained);
      drawn += r.drained;
    }
  }
  const legacy = state.player.flasks?.[liquid] ?? 0;
  if (!vesselId && need > 0 && legacy > 0) {
    const take = Math.min(legacy, need);
    state.player.flasks = { ...state.player.flasks, [liquid]: roundDrams(legacy - take) };
    drawn += take;
  }
  return roundDrams(drawn);
}

/**
 * Store `drams` of `liquid` in the named vessel, else in same-liquid vessels first and then empty
 * ones. Unsafe vessels are skipped; `refusal` explains a total failure.
 */
export function storeCarriedLiquid(
  state: TobGameState,
  liquid: LiquidKind,
  drams: number,
  vesselId?: string
): { stored: number; refusal: string | null } {
  const vessels = state.player.inventory.filter(
    (it): it is TobItem & { vesselKind: VesselKind } => isVesselItem(it) && (!vesselId || it.id === vesselId)
  );
  if (vessels.length === 0) {
    return { stored: 0, refusal: vesselId ? 'That vessel is no longer in your pack.' : 'You carry no vessel to hold it.' };
  }
  const ordered = vesselId
    ? vessels
    : [
        ...vessels.filter((v) => v.liquidKind === liquid && getVesselDrams(v) > 0),
        ...vessels.filter((v) => getVesselDrams(v) <= 0),
      ];
  let left = roundDrams(drams);
  let stored = 0;
  let refusal: string | null = null;
  for (const v of ordered) {
    if (left <= 0) break;
    const why = getVesselRefusal(v, liquid);
    if (why) {
      refusal = refusal ?? why;
      continue;
    }
    const r = fillVessel(v, liquid, left);
    if (r.accepted > 0) {
      replacePlayerItem(state, r.item);
      left = roundDrams(left - r.accepted);
      stored += r.accepted;
    }
  }
  if (stored > 0) return { stored: roundDrams(stored), refusal: null };
  return {
    stored: 0,
    refusal: refusal ?? `No vessel in your pack has room for ${LIQUID_DEFS[liquid]?.label.toLowerCase() ?? liquid}.`,
  };
}

/**
 * Legacy saves: move loose `flasks` drams into real vessels (water rejoins the ledger) and turn
 * old consumable exotic phials into Glass Phial vessels, and correct vessels saved with the
 * name or value of contents they no longer hold. Idempotent; mutates the hydrating state.
 */
export function migrateLegacyFlasks(state: TobGameState): void {
  const actor = state.player;
  actor.inventory = actor.inventory.map((it) =>
    it.exoticPhial && !it.vesselKind && it.kind === 'consumable'
      ? {
          ...it,
          kind: 'waterskin' as const,
          vesselKind: 'glass_phial' as VesselKind,
          liquidKind: it.exoticPhial,
          liquidDrams: 2,
          liquidCapacity: VESSEL_DEFS.glass_phial.capacity,
        }
      : repairVesselValue(relabelVessel(it), it.exoticPhial)
  );
  const flasks = actor.flasks;
  if (!flasks) return;
  for (const kind of ALL_LIQUID_KINDS) {
    let drams = roundDrams(flasks[kind] ?? 0);
    if (drams <= 0) continue;
    if (kind === 'water') {
      actor.waterDrams += drams;
      continue;
    }
    actor.inventory = actor.inventory.map((it) => {
      if (drams <= 0 || !isVesselItem(it) || it.liquidKind !== kind) return it;
      const r = fillVessel(it, kind, drams);
      drams = roundDrams(drams - r.accepted);
      return r.item;
    });
    while (drams > 0) {
      const v = makeVesselItem(state, getLegacyVesselFor(kind), kind, drams);
      const got = getVesselDrams(v);
      if (got <= 0) break;
      actor.inventory.push(v);
      drams = roundDrams(drams - got);
    }
  }
  actor.flasks = {};
}

type LiquidImpactMode = 'pour' | 'splash' | 'shatter';

/**
 * Quirk batch 5: how a creature takes water that lands on it. A beast drinks fresh water set down for it and
 * forgets its quarrel (calmTurns); a person who was not on fire takes water in the face as an insult.
 */
function answerWater(state: TobGameState, a: TobActor, liquid: LiquidKind, mode: LiquidImpactMode, wasBurning: boolean, wasPeaceful: boolean): void {
  if (a.isPlayer || a.isFollower || a.isDormantBody || a.hp <= 0) return;
  const seen = state.visible[idxOf(a.x, a.y)] === 1;
  if (CALMED_BY_WATER.has(a.faction)) {
    if (mode !== 'pour') return;
    if (liquid !== 'water') {
      if (seen) pushLog(state, `The ${a.name} sniffs the brackish water and turns away.`, 'info');
      return;
    }
    if (a.isBoss || a.isGuardian || a.isLegendary || a.provoked) {
      if (seen) pushLog(state, `The ${a.name} pays the water no mind.`, 'info');
      return;
    }
    a.calmTurns = WATER_CALM_TURNS;
    a.aiState = 'idle';
    a.lastSeenPlayer = null;
    state.recentPopups.push({ x: a.x, y: a.y, text: 'CALMED', color: '#7dd3fc' });
    pushLog(state, `The ${a.name} laps at the water and loses interest in you.`, 'water');
    return;
  }
  if (WATER_INDIFFERENT.has(a.faction) || a.faction === 'player') return;
  if (wasBurning) {
    if (wasPeaceful) pushLog(state, `The ${a.name} gasps, steaming, and thanks you.`, 'water');
    return;
  }
  if (mode === 'pour' || !wasPeaceful || a.isBoss || a.isGuardian) return;
  state.factionRep[a.faction] = (state.factionRep[a.faction] ?? 0) - WATER_INSULT_REP;
  provokeActor(state, a);
  state.recentPopups.push({ x: a.x, y: a.y, text: 'INSULTED', color: '#f87171' });
  pushLog(
    state,
    `The ${a.name} splutters, dripping: "Water is for drinking, salt-rat!" (-${WATER_INSULT_REP} ${getFactionDisplayName(a.faction, state.sultans)})`,
    'damage'
  );
}

interface LiquidImpactOpts {
  /** Drams delivered to the primary tile. */
  drams: number;
  mode: LiquidImpactMode;
  /** False for the spatter ring around a shattered phial: weaker, quiet, no singular effects. */
  primary: boolean;
  /** Collects ids of actors the liquid hurt (for the assault check). */
  harmed: Set<string>;
}

function snapshotPeacefulActors(state: TobGameState): Set<string> {
  return new Set(
    state.enemies
      .filter((a) => !a.isFollower && !a.isDormantBody && !isHostileToPlayer(state, a))
      .map((a) => a.id)
  );
}

/**
 * Shared reaction core for pour / splash / shatter. Potency scales the classic 2-dram pour
 * numbers (acid 6, lava 14, flux 32) by drams delivered; a shatter hits its centre 25% harder
 * and spatters the ring at half strength.
 */
function applyLiquidImpact(
  state: TobGameState,
  liquid: LiquidKind,
  targetX: number,
  targetY: number,
  opts: LiquidImpactOpts
): void {
  if (!inBounds(targetX, targetY)) return;
  const tile = state.tiles[idxOf(targetX, targetY)];
  if (tile.kind === 'wall' || tile.kind === 'pillar') return;
  const { primary, mode, harmed } = opts;
  const quiet = !primary;
  let potency = Math.max(0.25, Math.min(3, opts.drams / getLiquidPourDrams(liquid)));
  if (mode === 'shatter') potency *= primary ? 1.25 : 0.5;
  const poolDrams = roundDrams(primary ? Math.max(0.5, opts.drams) : 0.5);
  const verb = mode === 'pour' ? 'pour' : mode === 'splash' ? 'splash' : 'spatter';
  const log = (msg: string, kind: Parameters<typeof pushLog>[2]) => {
    if (!quiet) pushLog(state, msg, kind);
  };
  const hurt = (a: TobActor, dmg: number, text: string, color: string) => {
    const d = Math.max(1, Math.round(dmg));
    a.hp -= d;
    a.hitFlash = 1;
    harmed.add(a.id);
    state.recentPopups.push({ x: a.x, y: a.y, text: `-${d} ${text}`, color });
  };
  const targetActors: TobActor[] = [state.player, ...state.enemies].filter(
    (a) => a.x === targetX && a.y === targetY && a.hp > 0
  );
  const onSelf = targetX === state.player.x && targetY === state.player.y;

  if (isWaterLike(liquid)) {
    // Brackish water is still water to a fire or a lava flow; only a throat can tell the difference.
    const wetName = liquid === 'water' ? 'fresh water' : 'brackish water';
    const wasBurning = (tile.fireTurns ?? 0) > 0;
    tile.fireTurns = 0;
    if (tile.liquid?.kind === 'lava') {
      tile.liquid = null;
      raiseSteam(state, targetX, targetY);
      log(`${liquid === 'water' ? 'Fresh' : 'Brackish'} water hisses against molten lava, solidifying it into walkable shale!`, 'water');
    } else {
      const burning = new Set(targetActors.filter((a) => (a.burnTurns ?? 0) > 0).map((a) => a.id));
      const peacefulHere = new Set(targetActors.filter((a) => !a.isPlayer && !isHostileToPlayer(state, a)).map((a) => a.id));
      const hadAcid = (normalizeMixture(tile.liquid).acid ?? 0) > 0;
      if (hadAcid) tile.liquid = takeLiquidFromPool(tile.liquid, 'acid', 999).remaining;
      tile.liquid = addLiquidToPool(tile.liquid, liquid, poolDrams);
      let doused = false;
      for (const a of targetActors) {
        if ((a.burnTurns ?? 0) > 0) doused = true;
        a.burnTurns = 0;
        a.temp = Math.min(a.temp ?? 25, 22);
      }
      if (wasBurning || doused) raiseSteam(state, targetX, targetY);
      log(
        `You ${verb} ${wetName}${doused ? ', dousing the flames' : ''}${hadAcid ? ' and rinsing the acid away' : ''}${wasBurning || doused ? ' in a cloud of steam' : ''} (${getMixtureSummary(tile.liquid)}).`,
        'water'
      );
      if (primary) {
        for (const a of targetActors) answerWater(state, a, liquid, mode, burning.has(a.id), peacefulHere.has(a.id));
      }
    }
  } else if (liquid === 'oil') {
    tile.liquid = addLiquidToPool(tile.liquid, 'oil', poolDrams);
    log(`You ${verb} a slick of oil (${getMixtureSummary(tile.liquid)}).`, 'info');
  } else if (liquid === 'acid') {
    tile.liquid = addLiquidToPool(tile.liquid, 'acid', poolDrams);
    if (primary && tile.container) meltContainer(state, targetX, targetY);
    for (const a of targetActors) {
      hurt(a, 6 * potency, 'ACID', '#a3e635');
      rustActorGear(state, a, primary ? RUST_CHANCE.acidSplash : RUST_CHANCE.acidSplash / 2, ['body', 'arm', 'head', 'hand'], 'Splashed acid');
    }
    log(`You ${verb} corrosive acid (${getMixtureSummary(tile.liquid)})!`, 'combat');
  } else if (liquid === 'blood') {
    tile.liquid = addLiquidToPool(tile.liquid, 'blood', poolDrams);
    log(`You ${verb} blood (${getMixtureSummary(tile.liquid)}).`, 'info');
  } else if (liquid === 'cloning_draught') {
    if (!primary) return;
    if (targetActors.length > 0) {
      const src = targetActors[0];
      if (isArcActor(src) || isGolemActor(src)) {
        pushLog(state, `${src.name}’s sealed chassis rejects the Cloning Draught.`, 'info');
        return;
      }
      const spawnSpot = (() => {
        for (let r = 1; r <= 3; r++) {
          for (let dy = -r; dy <= r; dy++) {
            for (let dx = -r; dx <= r; dx++) {
              const tx = src.x + dx;
              const ty = src.y + dy;
              if (
                inBounds(tx, ty) &&
                isZoneTileWalkable(state.tiles[idxOf(tx, ty)]) &&
                !(state.player.x === tx && state.player.y === ty) &&
                !state.enemies.some((e) => e.x === tx && e.y === ty)
              ) {
                return { x: tx, y: ty };
              }
            }
          }
        }
        return null;
      })();

      if (spawnSpot) {
        const nextId = () => state.nextId++;
        const cloneId = `clone_${nextId()}`;
        const clonedParts = src.bodyParts.map((bp) => ({
          ...bp,
          equipped: bp.equipped && !isOneOfAKind(bp.equipped) ? cloneItemDeep(bp.equipped, nextId) : null,
        }));
        const clonedInventory = src.isMerchant ? [] : src.inventory.filter((it) => !isOneOfAKind(it)).map((it) => cloneItemDeep(it, nextId));
        const clone: TobActor = {
          ...JSON.parse(JSON.stringify(src)),
          id: cloneId,
          name: src.name.startsWith('Clone of ') ? src.name : `Clone of ${src.name}`,
          x: spawnSpot.x,
          y: spawnSpot.y,
          isPlayer: false,
          isFollower: src.isPlayer ? true : src.isFollower,
          isMerchant: false,
          merchantSpecialty: undefined,
          lastRestockTurn: undefined,
          faction: src.isPlayer ? 'player' : src.faction,
          hp: src.maxHp,
          bodyParts: clonedParts,
          inventory: clonedInventory,
          shopStock: undefined,
          energy: 0,
        };
        state.enemies.push(clone);
        state.recentPopups.push({ x: clone.x, y: clone.y, text: 'CLONED!', color: '#f472b6' });
        pushLog(
          state,
          `Iridescent pink mist coalesces! ${clone.name} steps out of the Cloning Draught!`,
          'mutation'
        );
      } else {
        tile.liquid = addLiquidToPool(tile.liquid, 'cloning_draught', 1);
        pushLog(state, 'Cloning Draught pools on the floor — no adjacent space for a twin to form.', 'mutation');
      }
    } else {
      tile.liquid = addLiquidToPool(tile.liquid, 'cloning_draught', 1);
      pushLog(state, `You ${verb} shimmering Cloning Draught onto the ground.`, 'mutation');
    }
  } else if (liquid === 'neutron_flux') {
    if (!primary) return;
    if (onSelf && mode === 'pour') {
      if (nextRand(state) < 0.15) {
        const dmg = 45;
        state.player.hp -= dmg;
        state.player.hitFlash = 1;
        state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `-${dmg} COLLAPSE`, color: '#e879f9' });
        pushLog(state, 'GRAVITATIONAL COLLAPSE! The Neutron Flux crushes your frame for 45 damage!', 'damage');
      } else {
        state.player.naturalAV = (state.player.naturalAV ?? 0) + 1;
        state.recentPopups.push({ x: state.player.x, y: state.player.y, text: '+1 AV', color: '#e879f9' });
        pushLog(state, 'Your cells condense under degenerate pressure! Permanently gained +1 Natural AV.', 'mutation');
      }
    } else {
      // Micro-singularity detonation (3x3, enemies only, as the classic pour).
      const dmg = 32 * Math.min(1.5, potency);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const tx = targetX + dx;
          const ty = targetY + dy;
          if (!inBounds(tx, ty)) continue;
          const t = state.tiles[idxOf(tx, ty)];
          if (t.kind === 'wall' || t.kind === 'door' || t.kind === 'vault_door') {
            if (tx > 0 && tx < MAP_W - 1 && ty > 0 && ty < MAP_H - 1) {
              if (t.kind === 'door') t.openDoor = false;
              t.kind = 'floor';
            }
          }
          for (const e of state.enemies) {
            if (e.x === tx && e.y === ty && e.hp > 0) hurt(e, dmg, 'FLUX', '#e879f9');
          }
        }
      }
      pushLog(state, 'NEUTRON FLUX DETONATION! A micro-singularity shears through stone and flesh!', 'crit');
    }
  } else if (liquid === 'lava') {
    if (isWaterLike(tile.liquid?.kind) || (tile.iceTurns ?? 0) > 0) {
      tile.liquid = null;
      tile.iceTurns = 0;
      log('Molten lava hisses against water/ice and cools into walkable shale!', 'info');
    } else if (!primary) {
      // Spatter ring: embers ignite whatever they land on.
      tile.fireTurns = Math.max(tile.fireTurns ?? 0, 4);
      tile.fireBy = undefined;
      for (const a of targetActors) {
        hurt(a, 14 * potency, 'LAVA', '#f97316');
        a.burnTurns = Math.max(a.burnTurns ?? 0, 3);
      }
    } else {
      tile.liquid = addLiquidToPool(tile.liquid, 'lava', Math.min(4, roundDrams(2 * potency)));
      tile.fireTurns = 8;
      tile.fireBy = undefined;
      for (const a of targetActors) {
        hurt(a, 14 * potency, 'LAVA', '#f97316');
        a.burnTurns = Math.max(a.burnTurns ?? 0, 4);
        a.temp = Math.max(a.temp ?? 25, 180);
      }
      pushLog(state, mode === 'shatter' ? 'The phial bursts into a fan of incandescent lava!' : `You ${verb} incandescent Molten Lava!`, 'combat');
    }
  } else if (liquid === 'warm_static') {
    if (!primary) {
      tile.liquid = addLiquidToPool(tile.liquid, 'warm_static', 0.5);
      return;
    }
    const targetEnemy = state.enemies.find((e) => e.x === targetX && e.y === targetY && e.hp > 0);
    const groundItemIdx = state.groundItems.findIndex((it) => it.x === targetX && it.y === targetY);

    if (onSelf) {
      const keys: Array<keyof Attributes> = ['str', 'agi', 'tou', 'int', 'wil', 'ego'];
      const up = keys[Math.floor(nextRand(state) * keys.length)];
      const down = keys[Math.floor(nextRand(state) * keys.length)];
      state.player.attrs[up] += 2;
      if (down !== up) state.player.attrs[down] = Math.max(8, state.player.attrs[down] - 1);
      state.recentPopups.push({ x: state.player.x, y: state.player.y, text: `${up.toUpperCase()} +2`, color: '#2dd4bf' });
      pushLog(
        state,
        `Warm Static scrambles your timeline! ${up.toUpperCase()} +2${down !== up ? `, ${down.toUpperCase()} -1` : ''}.`,
        'mutation'
      );
    } else if (targetEnemy) {
      const glyphs = ['&', '%', '?', '@', 'X', 'W', 'S'];
      const colors = ['#2dd4bf', '#f472b6', '#fde047', '#a855f7', '#fb923c'];
      targetEnemy.glyph = glyphs[Math.floor(nextRand(state) * glyphs.length)];
      targetEnemy.color = colors[Math.floor(nextRand(state) * colors.length)];
      targetEnemy.name = `Entropic ${targetEnemy.name.replace(/^Entropic /, '')}`;
      targetEnemy.hp = Math.max(1, Math.round(targetEnemy.maxHp * (0.4 + nextRand(state) * 0.8)));
      state.recentPopups.push({ x: targetEnemy.x, y: targetEnemy.y, text: 'GLITCHED', color: '#2dd4bf' });
      pushLog(state, `Warm Static scrambles ${targetEnemy.name} into an entropic anomaly!`, 'mutation');
    } else if (groundItemIdx !== -1) {
      const tpl = ITEM_TEMPLATES[Math.floor(nextRand(state) * ITEM_TEMPLATES.length)];
      const replacement = createItemFromTemplate(state, tpl);
      replacement.x = targetX;
      replacement.y = targetY;
      const oldName = state.groundItems[groundItemIdx].name;
      state.groundItems[groundItemIdx] = replacement;
      state.recentPopups.push({ x: targetX, y: targetY, text: 'TRANSMUTED', color: '#2dd4bf' });
      pushLog(state, `Warm Static transmutes ${oldName} into ${replacement.name}!`, 'loot');
    } else {
      tile.liquid = addLiquidToPool(tile.liquid, 'warm_static', 1);
      pushLog(state, 'Warm Static crackles across the floor in shifting cyan-gold static.', 'mutation');
    }
  }
}

/**
 * After any liquid verb: a peaceful NPC that a harmful liquid hurt but did not kill is assaulted
 * (crime + provocation); the dead go through handleEnemyDeath (which reports murder for the
 * wronged); a player killed by their own liquid dies properly.
 */
function finishLiquidVerb(
  state: TobGameState,
  liquid: LiquidKind,
  peaceful: Set<string>,
  harmed: Set<string>,
  cause: string
): void {
  if (HARMFUL_LIQUIDS.has(liquid)) {
    for (const e of state.enemies) {
      if (harmed.has(e.id)) e.struck = true;
      if (e.hp > 0 && harmed.has(e.id) && peaceful.has(e.id)) registerAssault(state, e);
    }
  }
  for (const e of state.enemies.filter((en) => en.hp <= 0)) handleEnemyDeath(state, e, state.player);
  if (state.player.hp <= 0 && !state.gameOver) killPlayer(state, cause, { kind: liquid === 'acid' ? 'acid' : liquid === 'lava' ? 'fire' : undefined });
}

export function performPourLiquid(
  prev: TobGameState,
  liquid: LiquidKind,
  targetX: number,
  targetY: number,
  vesselId?: string
): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local' || !inBounds(targetX, targetY)) return prev;
  const dist = Math.max(Math.abs(targetX - prev.player.x), Math.abs(targetY - prev.player.y));
  const state = cloneForMutation(prev);
  if (dist > 1) {
    pushLog(state, 'You can only pour liquids onto yourself or an adjacent tile.', 'info');
    return state;
  }
  const tile = state.tiles[idxOf(targetX, targetY)];
  const interior = targetX > 0 && targetY > 0 && targetX < MAP_W - 1 && targetY < MAP_H - 1;
  // Quirk batch 5: acid is a key for anything a pickaxe would open, and for a door.
  const corrodes =
    liquid === 'acid' && interior && (tile.kind === 'wall' || tile.kind === 'vault_door' || tile.kind === 'door' || tile.feature === 'manifold_governor');
  if (!corrodes && (tile.kind === 'wall' || tile.kind === 'pillar' || tile.kind === 'vault_door')) {
    pushLog(state, 'You cannot pour liquid into solid stone.', 'info');
    return state;
  }

  const label = LIQUID_DEFS[liquid]?.label ?? liquid;
  const pourAmount = getLiquidPourDrams(liquid);
  let drawn = 0;
  if (vesselId) {
    const v = state.player.inventory.find((it) => it.id === vesselId);
    if (!v || !isVesselItem(v) || v.liquidKind !== liquid || getVesselDrams(v) <= 0) {
      pushLog(state, `That vessel holds no ${label.toLowerCase()}.`, 'info');
      return state;
    }
    drawn = drawCarriedLiquid(state, liquid, pourAmount, vesselId);
  } else if (liquid === 'water') {
    if (state.player.waterDrams < 2) {
      pushLog(state, 'Need at least 2 drams of fresh water to pour.', 'water');
      return state;
    }
    state.player.waterDrams -= 2;
    drawn = 2;
  } else {
    drawn = drawCarriedLiquid(state, liquid, pourAmount);
    if (drawn <= 0) {
      pushLog(state, `You carry no ${label.toLowerCase()}.`, 'info');
      return state;
    }
  }

  if (corrodes) {
    corrodeWithAcid(state, targetX, targetY, drawn / pourAmount);
  } else {
    const peaceful = snapshotPeacefulActors(state);
    const harmed = new Set<string>();
    applyLiquidImpact(state, liquid, targetX, targetY, { drams: drawn, mode: 'pour', primary: true, harmed });
    finishLiquidVerb(state, liquid, peaceful, harmed, `Killed by your own ${label} in ${state.zoneName}`);
  }

  state.player.energy -= 100;
  state.pendingAudio.push('drink');
  advanceScheduler(state);
  return state;
}

/**
 * Ranged liquid use. A shattering vessel (Glass Phial) is thrown whole (range 5) and bursts over a
 * 3x3; any other vessel flings one pour's worth (range 4) onto a single tile. Both need a clear
 * line of sight and a non-solid target.
 */
export function performSplashLiquid(
  prev: TobGameState,
  vesselId: string,
  targetX: number,
  targetY: number
): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local' || !inBounds(targetX, targetY)) return prev;
  const v = prev.player.inventory.find((it) => it.id === vesselId);
  if (!v || !isVesselItem(v)) return prev;
  const state = cloneForMutation(prev);
  const def = VESSEL_DEFS[v.vesselKind];
  const held = getVesselDrams(v);
  const liquid = v.liquidKind;
  if (!liquid || held <= 0) {
    pushLog(state, `The ${v.name} is empty.`, 'info');
    return state;
  }
  const label = LIQUID_DEFS[liquid]?.label ?? liquid;
  const { x: px, y: py } = state.player;
  if (targetX === px && targetY === py) {
    pushLog(state, 'To use it on yourself, pour it instead.', 'info');
    return state;
  }
  const range = def.shatters ? PHIAL_THROW_RANGE : SPLASH_RANGE;
  if (Math.hypot(targetX - px, targetY - py) > range + 0.5) {
    pushLog(state, `Out of reach: ${def.shatters ? 'a phial carries' : 'a splash carries'} ${range} tiles.`, 'info');
    return state;
  }
  const tile = state.tiles[idxOf(targetX, targetY)];
  if (isOpaqueTile(tile.kind) || tile.kind === 'pillar') {
    pushLog(state, 'There is no open ground there to hit.', 'info');
    return state;
  }
  const arc = checkShot(state, state.player, targetX, targetY, 'lob');
  if (arc.verdict === 'wall') {
    pushLog(state, `You have no clear line to that spot: ${arc.what} is in the way.`, 'info');
    return state;
  }
  noteShot(state, state.player, { x: targetX, y: targetY }, 'lob', LIQUID_DEFS[liquid]?.color ?? '#bae6fd');

  const peaceful = snapshotPeacefulActors(state);
  const harmed = new Set<string>();
  if (def.shatters) {
    state.player.inventory = state.player.inventory.filter((it) => it.id !== v.id);
    pushLog(state, `You hurl the ${v.name}; it bursts in a spray of ${label.toLowerCase()}!`, 'combat');
    state.recentPopups.push({ x: targetX, y: Math.max(0, targetY - 1), text: 'SHATTER', color: LIQUID_DEFS[liquid]?.color ?? '#bae6fd' });
    applyLiquidImpact(state, liquid, targetX, targetY, { drams: held, mode: 'shatter', primary: true, harmed });
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        applyLiquidImpact(state, liquid, targetX + dx, targetY + dy, { drams: held, mode: 'shatter', primary: false, harmed });
      }
    }
  } else {
    const drawn = drawCarriedLiquid(state, liquid, getLiquidPourDrams(liquid), v.id);
    pushLog(state, `You fling ${drawn} drams of ${label.toLowerCase()} from the ${def.label.toLowerCase()}.`, 'info');
    applyLiquidImpact(state, liquid, targetX, targetY, { drams: drawn, mode: 'splash', primary: true, harmed });
  }
  finishLiquidVerb(state, liquid, peaceful, harmed, `Caught in your own ${label} in ${state.zoneName}`);

  state.player.energy -= 100;
  state.pendingAudio.push(def.shatters ? 'mutation' : 'drink');
  advanceScheduler(state);
  return state;
}

/**
 * Fill a vessel from the pool underfoot, else an adjacent pool, else (water only) from the water
 * reserve. Unsafe liquids are refused with a warning and cost no time; town cistern water is
 * theft when witnessed (warn first, then report).
 */
export function performFillVessel(prev: TobGameState, vesselId: string): TobGameState {
  if (prev.gameOver) return prev;
  const v0 = prev.player.inventory.find((it) => it.id === vesselId);
  if (!v0 || !isVesselItem(v0)) return prev;
  const state = cloneForMutation(prev);
  const v = state.player.inventory.find((it) => it.id === vesselId) as TobItem & { vesselKind: VesselKind };
  const vLabel = v.name;
  if (getVesselFreeSpace(v) <= 0) {
    pushLog(state, `The ${vLabel} is full.`, 'info');
    return state;
  }
  const heldKind = getVesselDrams(v) > 0 ? v.liquidKind ?? null : null;

  let refusal: string | null = null;
  if (state.viewMode === 'local') {
    const { x: px, y: py } = state.player;
    const spots: Array<[number, number]> = [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
    for (const [dx, dy] of spots) {
      const x = px + dx;
      const y = py + dy;
      if (!inBounds(x, y)) continue;
      const idx = idxOf(x, y);
      const cell = state.tiles[idx];
      if (!cell.liquid || cell.liquid.drams <= 0) continue;
      // The Signatory Seal draws brackish water as fresh, into anything that would hold fresh water.
      const mix = normalizeMixture(cell.liquid);
      const purify = bearsSeal(state) && (heldKind === null ? cell.liquid.kind === 'brackish_water' : heldKind === 'water' && !(mix.water ?? 0) && (mix.brackish_water ?? 0) > 0);
      const kind = purify ? 'water' : heldKind ?? cell.liquid.kind;
      const drawn: LiquidKind = purify ? 'brackish_water' : kind;
      const avail = mix[drawn] ?? 0;
      if (avail <= 0) {
        refusal = refusal ?? `There is no ${LIQUID_DEFS[kind]?.label.toLowerCase() ?? kind} here to top up the ${vLabel}.`;
        continue;
      }
      const mixGuard = checkVesselMixGuard(v, kind);
      if (mixGuard) {
        refusal = refusal ?? mixGuard;
        continue;
      }
      const why = getVesselRefusal(v, kind);
      if (why) {
        refusal = refusal ?? why;
        continue;
      }
      const want = Math.min(getVesselFreeSpace(v), avail);
      const isTownWater = kind === 'water' && Boolean(cell.civicWater);
      const townName = state.overworld[owIdxOf(state.owX, state.owY)]?.name ?? 'the settlement';
      const scene: CrimeSceneInput = { x, y, victimFaction: 'merchants', thing: `${roundDrams(want)} drams of cistern water` };
      if (isTownWater && warnBeforeTheft(state, 'water', scene, townName)) return state;
      const { taken, remaining } = takeLiquidFromPool(cell.liquid, drawn, want);
      state.tiles[idx] = { ...cell, liquid: compactTileMixture(remaining) ?? null };
      if (isTownWater && reportCrime(state, 'water_theft', scene) === 0) {
        pushLog(state, 'No one sees you dip into the town water.', 'info');
      }
      const r = fillVessel(v, kind, taken);
      replacePlayerItem(state, r.item);
      pushLog(
        state,
        `You fill the ${vLabel} with ${r.accepted} drams of ${LIQUID_DEFS[kind]?.label.toLowerCase() ?? kind} [${describeVesselContents(r.item)}].`,
        isVolatileLiquid(kind) ? 'mutation' : 'water'
      );
      state.pendingAudio.push('drink');
      state.player.energy -= 100;
      advanceScheduler(state);
      return state;
    }
  }

  if (!refusal && (heldKind === null || heldKind === 'water') && state.player.waterDrams > 0 && !getVesselRefusal(v, 'water')) {
    const amt = Math.min(getVesselFreeSpace(v), state.player.waterDrams);
    const r = fillVessel(v, 'water', amt);
    state.player.waterDrams = roundDrams(state.player.waterDrams - r.accepted);
    replacePlayerItem(state, r.item);
    pushLog(state, `You decant ${r.accepted} drams from your water reserve into the ${vLabel} [${describeVesselContents(r.item)}].`, 'water');
    state.pendingAudio.push('drink');
    state.player.energy -= 100;
    advanceScheduler(state);
    return state;
  }

  pushLog(state, refusal ?? 'There is no liquid here to collect.', refusal ? 'damage' : 'info');
  return state;
}

const DRINK_WARNINGS: Record<LiquidKind, string> = {
  water: '',
  brackish_water: 'Salt and silt: it will leave you thirstier, may turn your stomach, and now and then settles in the joints (Salt-Palsy). Boil it at a campfire first.',
  blood: 'Your stomach may not keep it down.',
  oil: 'It will not go down kindly.',
  acid: 'It will burn all the way down.',
  cloning_draught: 'Your self may not stay singular.',
  neutron_flux: 'Degenerate matter does not care about your organs.',
  lava: 'This is a very bad idea.',
  warm_static: 'Your timeline will notice.',
};

/** Thirst one dram of brackish water adds (a waterskin sip resets at 35). */
export const BRACKISH_THIRST = 15;
/** Toughness save against a turned stomach after drinking brackish water. */
export const BRACKISH_NAUSEA_DC = 12;
/** Turns a campfire boil takes per fresh dram it yields (at least 10). */
export const BOIL_TURNS_PER_DRAM = 5;

/**
 * Boil every dram of brackish water carried in vessels down to fresh water for the reserve, at half yield
 * (`getBoiledYield`). Needs no hostiles in sight, like any campfire work, and takes time.
 */
export function performBoilBrackish(prev: TobGameState): TobGameState {
  if (prev.gameOver || prev.viewMode !== 'local') return prev;
  const state = cloneForMutation(prev);
  if (hasVisibleHostile(prev)) {
    pushLog(state, 'Cannot spark a campfire while hostiles are in sight!', 'damage');
    return state;
  }
  const held = getCarriedLiquidDrams(state.player, 'brackish_water');
  const fresh = getBoiledYield(held);
  if (fresh <= 0) {
    pushLog(state, 'You need at least 2 drams of brackish water in your vessels to boil anything worth drinking.', 'info');
    return state;
  }
  state.player.inventory = state.player.inventory.map((it) =>
    isVesselItem(it) && it.liquidKind === 'brackish_water' ? drainVessel(it, getVesselDrams(it)).item : it
  );
  if (state.player.flasks?.brackish_water) delete state.player.flasks.brackish_water;
  state.player.waterDrams += fresh;
  const turns = Math.max(10, fresh * BOIL_TURNS_PER_DRAM);
  pushLog(state, `You boil ${held} drams of brackish water down to ${fresh} drams of fresh water, leaving a crust of salt in the pot.`, 'water');
  state.pendingAudio.push('drink');
  for (let i = 0; i < turns && !state.gameOver; i++) {
    state.player.energy -= 100;
    advanceScheduler(state);
    if (hasVisibleHostile(state)) {
      pushLog(state, 'Something hostile comes into view as the pot cools!', 'damage');
      break;
    }
  }
  return state;
}

/** Drink one dram from a vessel. Anything but water warns first and needs `confirm`. */
export function performDrinkVessel(prev: TobGameState, vesselId: string, confirm = false): TobGameState {
  if (prev.gameOver) return prev;
  const v = prev.player.inventory.find((it) => it.id === vesselId);
  if (!v || !isVesselItem(v)) return prev;
  const state = cloneForMutation(prev);
  const liquid = v.liquidKind;
  if (!liquid || getVesselDrams(v) <= 0) {
    pushLog(state, `The ${v.name} is empty.`, 'info');
    return state;
  }
  const label = LIQUID_DEFS[liquid]?.label ?? liquid;
  const gillsDrinkBrine = liquid === 'brackish_water' && (drinksBrineClean(prev) || Boolean(v.brineProof));
  if (!isPotableLiquid(liquid) && !gillsDrinkBrine && !confirm) {
    pushLog(state, `Drink ${label.toLowerCase()}? ${DRINK_WARNINGS[liquid]} Drink again to commit.`, 'damage');
    return state;
  }
  drawCarriedLiquid(state, liquid, 1, vesselId);
  const p = state.player;
  const rng = () => nextRand(state);
  const hurt = (dmg: number, text: string, color: string) => {
    const d = Math.max(1, Math.round(dmg));
    p.hp -= d;
    p.hitFlash = 1;
    state.recentPopups.push({ x: p.x, y: p.y, text: `-${d} ${text}`, color });
  };

  if (liquid === 'water') {
    p.thirst = 0;
    pushLog(state, `You drink a dram of water from the ${v.name}.`, 'water');
    triggerCustomMealEffect(state, 'on_drink');
    if (p.mealBuff?.id === 'hydration_surge' && p.hp < p.maxHp) {
      const before = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + 6);
      pushLog(state, `Your Spiced Brine Stew surges as you drink (+${p.hp - before} HP)!`, 'mutation');
    }
  } else if (liquid === 'brackish_water') {
    if (gillsDrinkBrine) {
      p.thirst = 0;
      pushLog(
        state,
        p.mutations.includes('brine_gills')
          ? `Your brine gills sieve the salt out. The ${v.name} gives you a clean dram.`
          : v.brineProof
          ? `The ${v.name}’s charcoal silt-screens strip the salt out. You drink clean.`
          : bearsSeal(state)
          ? `The Seal turns once at your shoulder, and the salt is struck from the record. The ${v.name} gives you a clean dram.`
          : `Since the Flood, salt sits in your blood like a native's. The ${v.name} gives you a clean dram.`,
        'water'
      );
    } else {
      // Phase 22: salt water parches. A dram of it costs more thirst than it slakes.
      p.thirst += BRACKISH_THIRST;
      if (rollToughnessSave(p, BRACKISH_NAUSEA_DC, rng).success) {
        pushLog(state, 'Salt-sour and gritty. Your mouth is drier than before you drank.', 'damage');
      } else {
        p.poisonTurns = Math.max(p.poisonTurns ?? 0, 2);
        pushLog(state, 'The brackish water turns your stomach and leaves you parched (nauseous).', 'damage');
      }
      riskBrinePalsy(state);
    }
  } else if (liquid === 'blood') {
    p.thirst = Math.max(0, p.thirst - 10);
    if (rollToughnessSave(p, 11, rng).success) {
      pushLog(state, 'Warm and coppery. It wets the throat, at least.', 'info');
    } else {
      p.poisonTurns = Math.max(p.poisonTurns ?? 0, 3);
      pushLog(state, 'You gag on the blood and it sours in your gut (poisoned).', 'damage');
    }
  } else if (liquid === 'oil') {
    if (rollToughnessSave(p, 13, rng).success) {
      pushLog(state, 'You force the oil down. Nothing good comes of it, but nothing bad either.', 'info');
    } else {
      hurt(3, 'OIL', '#475569');
      p.poisonTurns = Math.max(p.poisonTurns ?? 0, 5);
      pushLog(state, 'You retch black oil and your guts cramp (poisoned).', 'damage');
    }
  } else if (liquid === 'acid') {
    const save = rollToughnessSave(p, 15, rng);
    hurt(save.success ? 4 : 9, 'ACID', '#a3e635');
    pushLog(state, save.success ? 'Acid scalds your throat; you spit most of it out.' : 'Acid sears all the way down!', 'damage');
  } else if (liquid === 'lava') {
    const save = rollToughnessSave(p, 18, rng);
    hurt(save.success ? 11 : 22, 'LAVA', '#f97316');
    p.burnTurns = Math.max(p.burnTurns ?? 0, 4);
    p.temp = Math.max(p.temp ?? 25, 180);
    pushLog(state, 'You swallow molten rock. Your insides glow.', 'damage');
  } else if (liquid === 'cloning_draught') {
    if (rollWillpowerSave(p, 15, rng).success) {
      const harmed = new Set<string>();
      applyLiquidImpact(state, 'cloning_draught', p.x, p.y, { drams: 1, mode: 'pour', primary: true, harmed });
    } else {
      p.stunTurns = Math.max(p.stunTurns ?? 0, 2);
      pushLog(state, 'Your outline doubles and smears; you lose track of which of you is moving (stunned).', 'mutation');
    }
  } else if (liquid === 'neutron_flux') {
    if (rollToughnessSave(p, 17, rng).success) {
      p.naturalAV = (p.naturalAV ?? 0) + 1;
      state.recentPopups.push({ x: p.x, y: p.y, text: '+1 AV', color: '#e879f9' });
      pushLog(state, 'The flux settles into your bones. Permanently gained +1 Natural AV.', 'mutation');
    } else {
      hurt(40, 'COLLAPSE', '#e879f9');
      pushLog(state, 'The flux collapses inside you!', 'damage');
    }
  } else if (liquid === 'warm_static') {
    if (rollWillpowerSave(p, 14, rng).success) {
      const keys: Array<keyof Attributes> = ['str', 'agi', 'tou', 'int', 'wil', 'ego'];
      const up = keys[Math.floor(rng() * keys.length)];
      p.attrs[up] += 1;
      state.recentPopups.push({ x: p.x, y: p.y, text: `${up.toUpperCase()} +1`, color: '#2dd4bf' });
      pushLog(state, `You hold your timeline steady through the static. ${up.toUpperCase()} +1.`, 'mutation');
    } else {
      const harmed = new Set<string>();
      applyLiquidImpact(state, 'warm_static', p.x, p.y, { drams: 1, mode: 'pour', primary: true, harmed });
      p.stunTurns = Math.max(p.stunTurns ?? 0, 1);
    }
  }

  if (p.hp <= 0 && !state.gameOver) killPlayer(state, `Drank ${label.toLowerCase()} in ${state.zoneName}`, { kind: liquid === 'acid' ? 'acid' : liquid === 'lava' ? 'fire' : 'poison' });
  for (const e of state.enemies.filter((en) => en.hp <= 0)) handleEnemyDeath(state, e, state.player);
  p.energy -= 100;
  state.pendingAudio.push('drink');
  advanceScheduler(state);
  return state;
}
