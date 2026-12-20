// ============================================================================
// Caverns of Tob — Creature habitats (Phase 17)
// Who lives where. One table feeds zone spawns, road ambushes and roadside sightings alike.
// ============================================================================

import type { FactionId } from './tobFactions';

/** Relative spawn weight by biome. `any` applies wherever no biome is named; 1 or more means native. */
export type Habitat = { any: number } & Partial<Record<string, number>>;

export const CREATURE_HABITATS: Record<string, Habitat> = {
  // Wanderers
  'Cave Rat': { any: 0.3, kiln_ruins: 1, mountains: 1, banana_grove: 1 },
  'Worker Ant': { any: 0.2, bone_jungle: 1, salt_canyons: 1, banana_grove: 1 },
  'Skeletal Thrall': { any: 0.2, bone_jungle: 1.2, kiln_ruins: 1.5 },
  'Snapjaw Scavenger': { any: 0.3, river: 1.2, salt_canyons: 1.5, glass_steppe: 1, salt_dunes: 1 },
  // Dunes and canyons
  'Salt Coyote': { any: 0.1, salt_dunes: 2, salt_canyons: 1.5, glass_steppe: 1 },
  'Dune Skitter': { any: 0.05, salt_dunes: 2, glass_steppe: 1 },
  'Sand Adder': { any: 0.05, salt_dunes: 2, salt_canyons: 1.5 },
  'Cliff Vulture': { any: 0.05, salt_canyons: 2, mountains: 1.5, salt_dunes: 1 },
  'Cave Scorpion': { any: 0.3, salt_dunes: 2, salt_canyons: 2 },
  'Red Stray': { any: 0.4, salt_canyons: 1.5, mountains: 1.5, salt_dunes: 1 },
  'Saltback Zealot': { any: 0.4, salt_dunes: 2, salt_canyons: 2 },
  'Zealot Acolyte': { any: 0.4, kiln_ruins: 1.5, salt_canyons: 1.5, salt_dunes: 1, glass_steppe: 1 },
  // River and reef
  'Mud-Stilt Heron': { any: 0.05, river: 2, brine_reef: 1, fungal_marshes: 1 },
  'Brine Crab': { any: 0.05, brine_reef: 2.5, river: 2 },
  'Weeping Jelly': { any: 0.05, brine_reef: 2, river: 1 },
  'Caustic Ooze': { any: 0.4, brine_reef: 2.5, river: 1.5, fungal_marshes: 1.5 },
  // Mountains
  'Scree Ram': { any: 0.05, mountains: 2.5, salt_canyons: 1 },
  'Albino Ape': { any: 0.2, mountains: 3 },
  // Glass steppe and ruins
  'Glassback Tick': { any: 0.05, glass_steppe: 2.5 },
  'Cracked Survey Drone': { any: 0.05, glass_steppe: 1.5, kiln_ruins: 1 },
  'Tile-Sweeper': { any: 0.05, kiln_ruins: 2 },
  'Kiln Penitent': { any: 0.05, kiln_ruins: 1.5, salt_canyons: 1 },
  'Eater Laser Turret': { any: 0.4, kiln_ruins: 2, glass_steppe: 2 },
  'Salvage Automaton': { any: 0.4, kiln_ruins: 2, glass_steppe: 1.5 },
  'Chrome Beetle': { any: 0.4, glass_steppe: 2, kiln_ruins: 1.5 },
  'Chrome Templar Squire': { any: 0.4, kiln_ruins: 2, glass_steppe: 1.5 },
  'First-Reign Cultist': { any: 0.4, kiln_ruins: 1 },
  'Second-Reign Devotee': { any: 0.4, kiln_ruins: 1 },
  'Third-Reign Acolyte': { any: 0.4, kiln_ruins: 1 },
  'Chrome Pyramid': { any: 1 },
  // Jungle and marsh
  'Rib Crawler': { any: 0.05, bone_jungle: 2 },
  'Ossuary Hound': { any: 0.3, bone_jungle: 1.5, kiln_ruins: 1.2, mountains: 1 },
  'Strata Amalgam': { any: 0.5, bone_jungle: 1.5, kiln_ruins: 1.5 },
  'Mantis Stalker': { any: 0.4, bone_jungle: 1.5, banana_grove: 1.5 },
  Sporeling: { any: 0.05, fungal_marshes: 2.5, bone_jungle: 0.6 },
  'Spore Puffer': { any: 0.2, fungal_marshes: 3, banana_grove: 1 },
  'Mycelial Stalker': { any: 0.2, fungal_marshes: 3 },
  // Grove
  'Stone-Chucking Baboon': { any: 0.05, banana_grove: 2, mountains: 1.5, bone_jungle: 0.8 },
  'Hulking Baboon': { any: 0.1, banana_grove: 2, bone_jungle: 1 },
  'Cavern Silverback': { any: 0.2, banana_grove: 2.5, mountains: 2, bone_jungle: 1 },
  'Sunder-Banana Tree': { any: 0, banana_grove: 2 },
  'Luminous Plantain': { any: 0, banana_grove: 1.5, fungal_marshes: 1 },
};

/** Named landmarks keep their own company on top of the biome around them. */
export const LANDMARK_FACTION_WEIGHTS: Record<string, Partial<Record<FactionId, number>>> = {
  rust_wells: { robots: 2.5, oozes: 1.5 },
  golgotha_pit: { oozes: 2.5, undead: 2.5 },
  spindle_spire: { robots: 2, chrome_zealots: 3, zealots: 1.5 },
};

/** Rooted or bolted down: these never track anyone along a road. */
const STATIONARY: ReadonlySet<string> = new Set(['Sunder-Banana Tree', 'Luminous Plantain', 'Eater Laser Turret']);

export interface HabitatPlace {
  biome: string;
  depth: number;
  landmarkId?: string;
}

/** Spawn weight of a creature in a place. The surface is strict; each stratum down mixes the neighbours more. */
export function getHabitatWeight(creature: { name: string; faction: FactionId }, place: HabitatPlace): number {
  const home = CREATURE_HABITATS[creature.name];
  const base = home ? home[place.biome] ?? home.any : 1;
  const landmark = (place.landmarkId && LANDMARK_FACTION_WEIGHTS[place.landmarkId]?.[creature.faction]) || 1;
  return Math.pow(base, Math.max(0.4, 1 - place.depth * 0.15)) * landmark;
}

/** Creatures that could be met on the road through this biome. */
export function isRoadNative(creature: { name: string }, biome: string): boolean {
  return (CREATURE_HABITATS[creature.name]?.[biome] ?? 0) >= 1 && !STATIONARY.has(creature.name);
}
