/**
 * Caverns of Tob engine: what the Look card says.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import { type ThreatRating, expectedQudPenetrations, rateThreat } from '../tobCombat';
import { getFactionDisplayName } from '../tobFactions';
import { LIQUID_DEFS } from '../tobLiquids';
import { DUNGEON_CONTAINER_META } from '../tobLoot';
import { getTeethBonus } from '../tobTeeth';
import type { OverworldBiome, TileFeature, TileKind, TobActor, TobGameState } from './model';
import { attrMod, idxOf, inBounds, owIdxOf } from './core';
import {
  getActorAV,
  getActorDV,
  getActorEffectiveAgi,
  getActorEffectiveQuickness,
  getActorWeapons,
  getOffhandTerms,
} from './stats';
import { HARVEST_DEFS } from './population';
import { isContainerForbidden } from './containers';

/** Mean melee damage per 100 ticks: the same hit, penetration and offhand rules as a real swing. */
function estimateMeleeDamage(attacker: TobActor, defender: TobActor, quickness: number): number {
  const dv = getActorDV(defender);
  const av = getActorAV(defender);
  let total = 0;
  getActorWeapons(attacker).forEach((w, i) => {
    const bonus = attrMod(getActorEffectiveAgi(attacker)) + w.hitBonus - (i > 0 ? getOffhandTerms(attacker, w).penalty : 0);
    const hit = Math.max(0.05, Math.min(0.95, (21 - dv + bonus) / 20));
    const swing = i === 0 ? 1 : getOffhandTerms(attacker, w).chance;
    const pens = expectedQudPenetrations(w.uncappedPV ?? w.pv, av, w.maxPV, Boolean(w.isVibro));
    total += swing * hit * pens * ((w.diceCount * (w.diceSides + 1)) / 2 + w.dmgBonus);
    if (w.mods?.includes('electrified')) total += swing * hit * Math.min(1, pens) * 2.5;
  });
  return (total * quickness) / 100;
}

/** Mean damage of an NPC's own bolt per 100 ticks (dice as passed to fireEnemyBolt), 0 if it has none. */
function estimateBoltDamage(attacker: TobActor, defender: TobActor, quickness: number): number {
  const bolt =
    attacker.aiRole === 'turret'
      ? { mean: 6.5, rate: 1 }
      : attacker.aiRole === 'boss'
        ? { mean: 10, rate: 0.3 }
        : attacker.aiRole === 'skirmisher' && attacker.rangedRange
          ? { mean: attacker.bolt ? (attacker.bolt.dice * (attacker.bolt.sides + 1)) / 2 + attacker.bolt.bonus : 5.5, rate: 0.6 }
          : null;
  if (!bolt) return 0;
  const teeth = getTeethBonus(attacker.teeth ?? 0);
  const hit = Math.max(0, Math.min(1, (21 - getActorDV(defender) + attrMod(getActorEffectiveAgi(attacker)) + 2 + teeth.hit) / 20));
  return (bolt.rate * hit * Math.max(1, bolt.mean + teeth.dmg - Math.floor(getActorAV(defender) / 3)) * quickness) / 100;
}

/**
 * How a straight one-on-one fight would go at current health. Melee and innate bolts only: tonics,
 * abilities, missiles and friends are the pilgrim's to add. Null for followers and empty bodies.
 */
export function getThreatRating(state: TobGameState, foe: TobActor): ThreatRating | null {
  if (foe.isPlayer || foe.isFollower || foe.isDormantBody || foe.hp <= 0) return null;
  const ctx = { turn: state.turn, depth: state.depth };
  const foeQn = getActorEffectiveQuickness(foe, ctx);
  const taken = Math.max(estimateMeleeDamage(foe, state.player, foeQn), estimateBoltDamage(foe, state.player, foeQn));
  const dealt =
    (foe.forceBubbleTurns ?? 0) > 0
      ? 0
      : estimateMeleeDamage(state.player, foe, getActorEffectiveQuickness(state.player, ctx));
  return rateThreat((Math.max(1, state.player.hp) * dealt) / (foe.hp * Math.max(0.01, taken)));
}

export function describeTile(state: TobGameState, x: number, y: number, includeSelf = false): string {
  if (!inBounds(x, y)) return 'Void';
  const i = idxOf(x, y);
  if (!state.explored[i]) return 'Unexplored darkness.';

  const visible = state.visible[i] === 1;
  const tile = state.tiles[i];
  const parts: string[] = [];

  if (visible) {
    if (state.player.x === x && state.player.y === y) {
      if (includeSelf) {
        parts.push(`${state.player.name} (HP ${state.player.hp}/${state.player.maxHp}, AV ${getActorAV(state.player)}, DV ${getActorDV(state.player)})`);
      }
    } else {
      const enemy = state.enemies.find((e) => e.x === x && e.y === y);
      if (enemy) {
        const tag = enemy.isDormantBody ? 'DORMANT BODY' : enemy.isFollower ? 'FOLLOWER' : enemy.isMerchant ? 'MERCHANT' : getFactionDisplayName(enemy.faction, state.sultans).toUpperCase();
        const threat = getThreatRating(state, enemy);
        parts.push(
          `${enemy.name} [${tag}] — HP ${enemy.hp}/${enemy.maxHp} | AV ${getActorAV(enemy)} | DV ${getActorDV(enemy)}${threat ? ` | Threat: ${threat.label}` : ''}`
        );
      }
    }
    const items = state.groundItems.filter((it) => it.x === x && it.y === y);
    if (items.length > 0) {
      parts.push(
        `Items: ${items
          .map((it) => `${it.unidentified ? it.unidentifiedName || 'Strange Artifact' : it.name}${it.note ? ` [${it.note}]` : ''}`)
          .join(', ')}`
      );
    }
  }

  const terrainName: Record<TileKind, string> = {
    shrine: 'Ancient Sultan Shrine (&)',
    door: 'stone doorway',
    vault_door: 'chrome vault door',
    wall: 'Cavern Wall',
    floor: 'Stone Floor',
    rubble: 'Cracked Rubble',
    pillar: 'Carved Pillar',
    stairs_down: 'Stairs Descending (>)',
    stairs_up: state.depth === 0 ? 'Surface Ridge (< / M Overworld)' : 'Stairs Ascending (<)',
    furniture: 'Furnishing',
  };
  const zoneBiome = state.overworld[owIdxOf(state.owX, state.owY)]?.biome;
  const SURFACE_FLOOR_NAME: Record<OverworldBiome, string> = {
    salt_dunes: 'Salt Sand',
    bone_jungle: 'Jungle Floor',
    banana_grove: 'Grove Loam',
    kiln_ruins: 'Kiln Tile',
    fungal_marshes: 'Marsh Moss',
    mountains: 'Scree',
    river: 'Riverbank',
    settlement: 'Packed Earth',
    brine_reef: 'Crystal Shelf',
    glass_steppe: 'Vitrified Flat',
    salt_canyons: 'Redrock Wash',
  };
  const SURFACE_WALL_NAME: Record<OverworldBiome, string> = {
    salt_dunes: 'Salt Hummock',
    bone_jungle: 'Bone-Wood Thicket',
    banana_grove: 'Plantain Thicket',
    kiln_ruins: 'Kiln Brick',
    fungal_marshes: 'Fungal Shelf',
    mountains: 'Rock Face',
    river: 'Bank Stone',
    settlement: 'Mud-Brick Wall',
    brine_reef: 'Evaporite Reef',
    glass_steppe: 'Obsidian Ridge',
    salt_canyons: 'Sandstone Cliff',
  };
  let label = terrainName[tile.kind];
  if (tile.kind === 'wall') {
    const mat = tile.material ?? 'stone';
    label =
      mat === 'chrome'
        ? 'Chrome Bulkhead'
        : state.depth === 0 && zoneBiome
          ? SURFACE_WALL_NAME[zoneBiome]
          : mat === 'salt'
            ? 'Rock-Salt Wall'
            : 'Cavern Wall';
  } else if (tile.kind === 'floor' && state.depth === 0 && zoneBiome) {
    label = SURFACE_FLOOR_NAME[zoneBiome];
  }
  const FEATURE_NAME: Partial<Record<TileFeature, string>> = {
    hedge: 'Thorn Hedge',
    hut_wall: 'Mud-Brick Wall',
    hut_floor: 'Swept Clay Floor',
    hut_door: tile.kind === 'door' ? 'Plank Door' : 'Open Doorway',
    fence: 'Wattle Fence',
    path: 'Footpath',
    crop: ['Millet Row', 'Squash Vines', 'Bean Trellis', 'Saltroot Bed'][(x * 3 + y * 5) % 4],
    furrow: 'Tilled Furrow',
    bed: 'Straw Bed',
    table: 'Plank Table',
    shelf: 'Pot Shelf',
    hearth: 'Clay Hearth',
    workbench: "Tinker's Workbench",
    stall: 'Market Stall',
    torch: 'Torch Post',
    standing_stone: 'Standing Stone',
    conduit: 'Chrome Conduit (bump to tear it open)',
    flotsam: 'Dry Flotsam (it would burn)',
    bio_plug: 'Bio-Plug (bump to cut at it; it burns)',
    lease_stone: 'Lease-Stone (bump to speak a name)',
    pressure_gate: 'Pressure Gate (bump to work the valve)',
    heat_vent: 'Heat Vent',
    rust_vent: 'Rust Vent',
    manifold_governor: 'Manifold Governor (bump to smash; acid eats it)',
    verdict_console: 'Verdict Console (bump to work it)',
    chair: 'Carved Chair',
    brazier: 'Iron Brazier (lit; keeps the dark back)',
    altar: 'Votive Altar',
    curio_harp: 'Reed Harp (bump to pluck)',
    tombstone: tile.epitaph ? `Engraved Tombstone — "${tile.epitaph}"` : 'Engraved Tombstone',
    witchwood_tree: `${HARVEST_DEFS.witchwood_tree.label} (G to harvest)`,
    glowcap_patch: `${HARVEST_DEFS.glowcap_patch.label} (G to harvest)`,
    brine_crust: `${HARVEST_DEFS.brine_crust.label} (G to harvest)`,
    old_cistern: 'Old Cistern Stair (>)',
    chest: DUNGEON_CONTAINER_META.chest.name,
    locker: DUNGEON_CONTAINER_META.locker.name,
    scav_pack: DUNGEON_CONTAINER_META.scav_pack.name,
    urn: DUNGEON_CONTAINER_META.urn.name,
  };
  if (tile.feature && FEATURE_NAME[tile.feature]) label = FEATURE_NAME[tile.feature]!;
  if (tile.openDoor && tile.kind === 'floor') label = 'Open Doorway';
  if (tile.container) {
    const owner = isContainerForbidden(state, tile) ? tile.container.owner : undefined;
    const left = tile.container.loot.length;
    label = `${label} ${tile.container.opened ? (left > 0 ? `(searched, ${left} left inside)` : '(searched, empty)') : owner ? `(belongs to ${owner.label})` : '(bump to search)'}`;
  }
  if (tile.isBecomingNook) label = 'Becoming Nook (stand adjacent, N)';
  if ((tile.fireTurns ?? 0) > 0) label = `${label} (burning)`;
  else if (tile.scorched) label = `${label} (scorched)`;
  if ((tile.steamTurns ?? 0) > 0) label = `${label}, veiled in steam`;
  else if ((tile.iceTurns ?? 0) > 0) label = `${label} (iced over)`;
  parts.push(label);

  if (tile.liquid) {
    const note = tile.liquid.kind === 'brackish_water' ? ' (not fit to drink)' : tile.civicWater ? ' (town water)' : '';
    parts.push(`${tile.liquid.drams} drams of ${LIQUID_DEFS[tile.liquid.kind]?.label.toLowerCase() ?? tile.liquid.kind}${note}`);
  }

  return parts.join(' — ');
}
