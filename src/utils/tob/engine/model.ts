/**
 * Caverns of Tob engine: the types: tiles, items, actors, quests and the whole game state. No code.
 * Import it from outside through ../../tobEngine, which re-exports the public names.
 */
import type { SkillDef, SkillId, SkillTree } from '../tobSkills';
export type { SkillDef, SkillId, SkillTree };
import type { ActorCondition, HungerState } from '../tobBody';
import type { ActorStain, ExoticIngredientKind, GasKind } from '../tobMatter';
import type { MetamorphosisForm, PrecogState } from '../tobPrecog';
import type { AttrDrainMap, ImprintedZone, WritLedger } from '../tobWildcards';
import type { CompanionArcState } from '../tobCompanionArc';
import type { DeathProvenance, RecentDeathRecord } from '../tobProps';
import type { SidePerks, SideQuestId, SideQuestOutcome, SideQuestRecord } from '../tobSideQuests';
import type { GolemMake } from '../tobGolem';
import type { AnimateMaterial } from '../tobAnimate';
import type { BitLocker, PowerCellKind, WeaponModKind } from '../tobArtifacts';
import type { ArtId } from '../tobArts';
import type { VowId } from '../tobVows';
import type { CreatureBolt } from '../tobBestiary';
import type { CatalogConsumableEffect, CatalogGrenadeKind, Phase12TinkerRecipeId } from '../tobCatalog';
import type { SpaceTimeVortex } from '../tobChrono';
import type { CombatCooldowns } from '../tobCombat';
import type { CustomMealBuff } from '../tobCooking';
import type { CorpseInfo } from '../tobCorpses';
import type { CrimeRecord, RoadSighting } from '../tobCrime';
import type { LeaseRecord, SultanDeed } from '../tobDeeds';
import type { TobShot } from '../tobEffects';
import type { FourthNamePath } from '../tobEndings';
import type { FactionId } from '../tobFactions';
import type { LedgerMark } from '../tobFugitive';
import type { GadgetKind } from '../tobGadgets';
import type { SultanDomain } from '../tobHistory';
import type { LiquidKind, VesselKind } from '../tobLiquids';
import type { DominationLink } from '../tobMind';
import type { PylonEnding, RecoveryVariant } from '../tobQuests';
import type { SumpLedger, SumpVerdict } from '../tobSump';
import type { MerchantSpecialty, NpcServiceKind, SettlementId } from '../tobVillages';

export type TileKind =
  | 'wall'
  | 'floor'
  | 'rubble'
  | 'pillar'
  | 'door'
  | 'vault_door'
  | 'stairs_down'
  | 'stairs_up'
  | 'shrine'
  | 'furniture';

/** Optional set-dressing tag: drives the Look label, lore and how the tile is drawn. */
export type TileFeature =
  | 'hedge'
  | 'hut_wall'
  | 'hut_floor'
  | 'hut_door'
  | 'fence'
  | 'path'
  | 'crop'
  | 'furrow'
  | 'bed'
  | 'table'
  | 'shelf'
  | 'hearth'
  | 'workbench'
  | 'stall'
  | 'torch'
  | 'standing_stone'
  // Wild growth underfoot: G harvests it (HARVEST_DEFS)
  | 'witchwood_tree'
  | 'glowcap_patch'
  | 'brine_crust'
  | 'old_cistern'
  // Phase 13.1: searchable dungeon containers (furniture; bump to open)
  | 'chest'
  | 'locker'
  | 'scav_pack'
  | 'urn'
  // Quirk batch 6: the conduit behind a chrome bulkhead on the Cherub's stratum
  | 'conduit'
  // Act III: the Deep Sump's collar (tobSump). Flotsam is walkable; the other three are furniture.
  | 'flotsam'
  | 'bio_plug'
  | 'lease_stone'
  | 'pressure_gate'
  | 'heat_vent'
  | 'rust_vent'
  | 'manifold_governor'
  | 'verdict_console'
  // Pass B: lived-in room props (tobProps.ts, hash-placed in settleOnArrival)
  | 'chair'
  | 'brazier'
  | 'altar'
  | 'curio_harp'
  | 'tombstone';

export type OverworldBiome =
  | 'salt_dunes'
  | 'bone_jungle'
  | 'banana_grove'
  | 'kiln_ruins'
  | 'fungal_marshes'
  | 'mountains'
  | 'river'
  | 'settlement'
  | 'brine_reef'
  | 'glass_steppe'
  | 'salt_canyons';

/** `deep_sump` (Act III) is never on the map at worldgen: `chartDeepSump` places it when Act III opens. */
export type LandmarkId = 'rust_wells' | 'golgotha_pit' | 'spindle_spire' | 'deep_sump';

export interface OverworldTile {
  x: number;
  y: number;
  biome: OverworldBiome;
  settlementId?: SettlementId;
  originBiome?: OverworldBiome;
  landmarkId?: LandmarkId;
  historicSiteSultanIdx?: number;
  historicSiteRevealed?: boolean;
  name: string;
  glyph: string;
  color: string;
  visited: boolean;
}


// FactionId re-exported from ./tob/tobFactions (15-faction N×N matrix)

export type LogTone =
  | 'info'
  | 'combat'
  | 'crit'
  | 'damage'
  | 'loot'
  | 'system'
  | 'mutation'
  | 'water';

// WeaponModKind re-exported from ./tob/tobArtifacts (Phase 6.2 3-mod chassis)

export type WeaponClass = 'long_blade' | 'axe' | 'short_blade' | 'cudgel';
export type LongBladeStance = 'defensive' | 'dueling' | 'aggressive';
export type AmmoKind = 'arrow' | 'slug' | 'cell';
export type IngredientKind = 'glowcap' | 'brine_salt' | 'jerky' | 'witchwood';
export type MealBuffId =
  | 'hearth_warmed'
  | 'hydration_surge'
  | 'thermal_carapace'
  | 'sand_strider'
  | 'vitality_brew';

export interface MealBuff {
  id: MealBuffId;
  name: string;
  turns: number;
  summary: string;
}

export interface CookingRecipe {
  id: MealBuffId;
  name: string;
  ingredient?: IngredientKind;
  ingredientLabel: string;
  waterCost?: number;
  turns: number;
  summary: string;
}

export type TinkerRecipeId =
  | 'thermal_grenade'
  | 'freeze_grenade'
  | 'acid_grenade'
  | 'energy_cells'
  | 'lead_slugs'
  | 'oakhaven_recoiler'
  | 'mining_pickaxe'
  | 'spray_a_brain'
  | Phase12TinkerRecipeId;

export interface TinkerRecipe {
  id: TinkerRecipeId;
  name: string;
  bitsCost: number;
  tinkerTier: 1 | 2 | 3;
  minInt: number;
  summary: string;
}

export type BodyPartSlot = 'head' | 'face' | 'body' | 'back' | 'arm' | 'hand' | 'feet' | 'missile' | 'floating';

export type Genotype = 'mutant' | 'truekin';

export type MutationId =
  | 'multiple_arms'
  | 'two_headed'
  | 'carapace'
  | 'regeneration'
  | 'horns'
  | 'wings'
  | 'light_manipulation'
  | 'teleportation'
  | 'beguiling'
  | 'electrical_generation'
  | 'force_bubble'
  | 'phasing'
  | 'domination'
  | 'temporal_fugue'
  | 'brine_gills'
  | 'prehensile_tail'
  | 'ember_blood'
  | 'mule_spine'
  | 'lantern_eyes'
  | 'spore_bellows'
  | 'dowsing'
  | 'kinetic_lash'
  | 'dread_hymn'
  | 'borrowed_years'
  | 'afterimage'
  | 'ancestral_recall'
  | 'multiple_legs'
  | 'photosynthetic_skin'
  | 'cryo_glands'
  | 'corrosive_gas'
  | 'sunder_mind'
  | 'clairvoyance'
  | 'mental_mirror'
  | 'force_wall'
  | 'precognition'
  | 'burgeoning'
  | 'teleport_other'
  | 'metamorphosis'
  | 'burrowing_claws';

export type CyberneticId =
  | 'night_vision'
  | 'carbide_hand_bones'
  | 'biodynamic_power_plant'
  | 'dermal_insulation'
  | 'optical_bioscanner'
  | 'filter_lung'
  | 'spring_tendons'
  | 'cranial_faraday_lattice'
  | 'neural_coprocessor'
  | 'nocturnal_thermograph'
  | 'stabilizer_arm_locks'
  | 'hydraulic_treads'
  | 'intravenous_med_port'
  | 'equipment_rack'
  | 'subdermal_aegis_weave';

export interface MutationDef {
  id: MutationId;
  name: string;
  category: 'physical' | 'mental';
  active: boolean;
  targetKind?: 'enemy' | 'tile' | 'self';
  cooldown: number;
  maxCharges?: number;
  summary: string;
}

export interface CyberneticDef {
  id: CyberneticId;
  name: string;
  slot: string;
  summary: string;
}

// FACTION_LABELS, RitualProtocol, and FACTION_RITUAL_PROTOCOLS re-exported from ./tob/tobFactions

export type PlayMode = 'classic' | 'roleplay' | 'wander' | 'daily';
export type Morphotype = 'standard' | 'chimera' | 'esper';
export type CallingId = 'marauder' | 'gunslinger' | 'warden' | 'pilgrim' | 'tinker' | 'nomad' | 'apothecary';
export type CasteId = 'praetorian' | 'artifex' | 'syzygyrior' | 'consul' | 'hydrarch';
export type DefectId =
  | 'amphibious'
  | 'brittle_bones'
  | 'blinking_tic'
  | 'sun_blind'
  | 'palsied_hands'
  | 'thin_blood'
  | 'tonic_allergy'
  | 'socially_repugnant'
  | 'static_leak';
export type StartingVillageId = 'oakhaven' | 'salt_well' | 'spindle_bazaar' | 'random_frontier';

export interface CharacterBuildConfig {
  name: string;
  playMode?: PlayMode;
  genotype: Genotype;
  morphotype?: Morphotype;
  calling?: CallingId;
  caste?: CasteId;
  attrs?: Attributes;
  mutations: MutationId[];
  defects?: DefectId[];
  unstableGenome?: number;
  cybernetic: CyberneticId | null;
  startingVillage?: StartingVillageId;
  customSeed?: string;
  /**
   * Act III step 6: the Ontological Fugitive, over any build. The screen offers it only once tobUnlocks says so;
   * the engine does not ask, so scripts start one with `{ ...DEFAULT_BUILD, fugitive: true }`.
   */
  fugitive?: boolean;
}

export interface LiquidPool {
  kind: LiquidKind;
  drams: number;
}

export type WallMaterial = 'salt' | 'stone' | 'chrome';

/** Whose stores these are. Opening them is theft, unless that villager has shared water with you. */
export interface ContainerOwner {
  faction: FactionId;
  label: string;
  npcId?: string;
}

export interface TileCell {
  kind: TileKind;
  material?: WallMaterial;
  wallHp?: number;
  maxWallHp?: number;
  iceTurns?: number;
  isHiddenCache?: boolean;
  isBecomingNook?: boolean;
  isAscensionPylon?: boolean;
  liquid: LiquidPool | null;
  fireTurns?: number;
  /** Post-audit: the creature (never the pilgrim's side) that lit this fire, carried as it spreads. Absent: the
   *  pilgrim's fire, or nobody's. Read only while `fireTurns` is up. */
  fireBy?: string;
  normalityTurns?: number;
  /** Phase 13.3: translucent solid barrier projected by Force Wall. */
  forceWallTurns?: number;
  /** Phase 13.3: lingering caustic cloud emitted by Corrosive Gas. */
  gasTurns?: number;
  gasDmg?: number;
  gasKind?: GasKind;
  /** Quirk batch 5: steam from water meeting fire or lava. Blocks sight (isSightBlocked), never steps or shots. */
  steamTurns?: number;
  /** Act III: rust mist from a vent under the Sump. Hides nothing; eats unkept steel. */
  mistTurns?: number;
  /** Act III: a sanctum floor tile the Cistern-Mind floods and drains on its cycle. */
  sluice?: boolean;
  glyphVariant: number;
  shrineSultanIdx?: number;
  shrineInspected?: boolean;
  feature?: TileFeature;
  /** Phase 12.3: settlement cistern/pool water; scooping it under watch is theft. */
  civicWater?: boolean;
  /** Phase 13.1: searchable container contents (pre-rolled 'floor'-mode loot); emptied once opened. */
  container?: { loot: TobItem[]; opened?: boolean; owner?: ContainerOwner; forced?: boolean };
  /** True while a door stands open (kind 'floor') and can be shut again; false once it is smashed. */
  openDoor?: boolean;
  /** Burned out (tobFire): ash that will not catch again. */
  scorched?: boolean;
  /** Pass B: engraved inscription on a `tombstone` tile (hash-derived or from recentDeaths). */
  epitaph?: string;
}

export interface Attributes {
  str: number;
  agi: number;
  tou: number;
  int: number;
  wil: number;
  ego: number;
}

export interface TobItem {
  id: string;
  name: string;
  kind: 'weapon' | 'armor' | 'consumable' | 'waterskin' | 'relic' | 'limb' | 'ammo';
  slot?: BodyPartSlot;
  sultanIdx?: number;
  loreText?: string;
  isBook?: boolean;
  bookRead?: boolean;
  bookTitle?: string;
  bookExcerpt?: string;
  bookEra?: string;
  bookAuthor?: string;
  glyph: string;
  color: string;
  spriteSlug?: string;
  diceCount?: number;
  diceSides?: number;
  dmgBonus?: number;
  basePV?: number;
  maxPV?: number;
  hitBonus?: number;
  canDismember?: boolean;
  isPickaxe?: boolean;
  weight?: number;
  isTradeGood?: boolean;
  exoticPhial?: LiquidKind;
  isSprayABrain?: boolean;
  av?: number;
  dv?: number;
  healHp?: number;
  waterDrams?: number;
  /** Phase 13.2: utility vessel (kind 'waterskin'). One liquid at a time; see tobLiquids VESSEL_DEFS. */
  vesselKind?: VesselKind;
  liquidKind?: LiquidKind | null;
  liquidDrams?: number;
  liquidCapacity?: number;
  isRanged?: boolean;
  weaponClass?: WeaponClass;
  ammoKind?: AmmoKind;
  ammoCount?: number;
  ingredientKind?: IngredientKind;
  recoilerKind?: 'oakhaven';
  cyberneticId?: CyberneticId;
  tonicKind?: 'salve' | 'ubernostrum' | 'shade' | 'cure';
  grenadeKind?: 'thermal' | 'freeze' | 'acid' | 'normality' | 'vortex' | 'emp' | CatalogGrenadeKind;
  isEatersNectar?: boolean;
  isBrainBrine?: boolean;
  isOntologicalAnchor?: boolean;
  isCloningDraught?: boolean;
  isMetamorphicPolygel?: boolean;
  unidentified?: boolean;
  unidentifiedName?: string;
  mod?: WeaponModKind;
  mods?: WeaponModKind[];
  powerCell?: PowerCellKind;
  cellCharge?: number;
  isCreditWedge?: boolean;
  valueDrams: number;
  description: string;
  x?: number;
  y?: number;
  isVibro?: boolean;
  /** Phase 21 item rules, one per family; see tobOutfit. */
  volley?: number;
  offhand?: boolean;
  aimBonus?: number;
  wayfinding?: number;
  quicknessBonus?: number;
  moveSpeedBonus?: number;
  egoBonus?: number;
  maBonus?: number;
  intBonus?: number;
  wilBonus?: number;
  touBonus?: number;
  agiBonus?: number;
  strBonus?: number;
  fovBonus?: number;
  respirator?: boolean;
  thermalResist?: boolean;
  consumableEffect?: CatalogConsumableEffect;
  grantsExtraHands?: boolean;
  gadgetKind?: GadgetKind;
  disguiseFaction?: FactionId;
  dataDiskRecipeId?: TinkerRecipeId;
  /** Phase 12.3: town property lying on the ground. Cleared once it changes hands. */
  ownerFaction?: FactionId;
  ownerLabel?: string;
  /**
   * Quirk batch 5: taken from this faction's stores. It stays through the pack, a drop, a companion's hands and
   * being worn; only a fence, or putting it back in that faction's own store, clears it.
   */
  stolenFrom?: FactionId;
  /** Quirk batch 6: an archive rubbing of this Sultan's epitaph. Carried, it gives the name (never the relic's pull). */
  rubbingOf?: number;
  /** Set when the pilgrim drops this item so auto-explore leaves it where it lies. */
  droppedByPlayer?: boolean;
  /** Set when fitted mods are fully counted in this item's own stats. */
  modRules?: number;
  /** Worn, it counts as a burning light (see isPlayerLit). */
  lightSource?: boolean;
  /** Id of the errand this belongs to. It cannot be sold or broken down. */
  questId?: string;
  /** Phase 23: corroded metal. Penalties come from getRustPenalty where stats are read, never baked in. */
  rusted?: boolean;
  /** Quirk batch 8: a body. How fresh it is comes from `corpse.diedTurn` (tobCorpses), never stored. */
  corpse?: CorpseInfo;
  /** The Fugitive's shard, and what it becomes: it cannot be taken off, dropped or copied (tobFugitive). */
  bound?: LedgerMark;
  /** Rooted fungal growth (Glowcrust): only a cure can strip it. */
  isFungus?: boolean;
  /** Step 4: rare world item usable in exotic cooking. */
  exoticIngredient?: ExoticIngredientKind;
  /** The page that teaches this dish when read (tobRecipes). */
  recipeLeaf?: ExoticIngredientKind;
  /** Step 6: blank faction-rep writ & reprogrammable recoiler. */
  isRepWrit?: boolean;
  reprogrammable?: boolean;
  imprintedZone?: ImprintedZone;
  /** Authored side-quest reward flags. */
  brineProof?: boolean;
  antiLock?: boolean;
  /** Junk worth hoarding & expanded items (tobHoard). */
  salvageYield?: { bits: number; tier: import('../tobArtifacts').BitTier; tierCount: number };
  salvageOddment?: boolean;
  capacitorCharge?: number;
  curioPatron?: import('../tobHoard').CurioPatronId;
  magnetCuff?: boolean;
  acidWader?: boolean;
  examineBonus?: number;
  craftedByPlayer?: boolean;
  /** Pass A: player QoL flags (never transferred on duplication or merchant sale). */
  locked?: boolean;
  important?: boolean;
  note?: string;
}

export interface BodyPart {
  id: string;
  label: string;
  slot: BodyPartSlot;
  severable: boolean;
  severed: boolean;
  regrowTurns: number;
  equipped: TobItem | null;
  grantedByItemId?: string;
  grantedByCyberneticId?: string;
}

export interface ActiveAbilityState {
  id: MutationId;
  cooldownLeft: number;
  charges: number;
  maxCharges: number;
  rechargeCounter: number;
}

export interface TobActor {
  id: string;
  name: string;
  isPlayer: boolean;
  isFollower?: boolean;
  /** Companion told to hold. Names the zone, so the order lapses as soon as they leave it. */
  holdZone?: string;
  /** Companion order: strike only what the pilgrim marks (target lock), wherever they go. */
  standDown?: boolean;
  /** Authored piton anchor underfoot: cleared on step or expiry (tobHoard). */
  pitonAnchor?: { x: number; y: number; untilTurn: number };
  /** Attribute points the pilgrim has earned and not yet spent. */
  attributePoints?: number;
  isMerchant?: boolean;
  waterRitualDone?: boolean;
  shopStock?: TobItem[];
  /** Turn this merchant last took on stock; undefined means never (or a pre-11.2 save). */
  lastRestockTurn?: number;
  merchantSpecialty?: MerchantSpecialty;
  npcService?: NpcServiceKind;
  npcQuote?: string;
  /** Phase 20: what they say when no quest puts other words in their mouth. Set the first time you talk. */
  homeQuote?: string;
  /** Phase 20: names already spoken in the Cherub's hearing, so each costs it a plate only once. */
  namesSpoken?: number;
  faction: FactionId;
  genotype?: Genotype;
  mutations: MutationId[];
  cybernetic: CyberneticId | null;
  abilities: ActiveAbilityState[];
  bodyParts: BodyPart[];
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  attrs: Attributes;
  baseAV: number;
  baseDV: number;
  quickness: number;
  moveSpeed?: number;
  energy: number;
  level: number;
  xp: number;
  xpReward: number;
  glyph: string;
  color: string;
  spriteSlug?: string;
  naturalWeapon: {
    name: string;
    diceCount: number;
    diceSides: number;
    basePV: number;
    maxPV: number;
  };
  inventory: TobItem[];
  waterDrams: number;
  thirst: number;
  /** Phase 13.1: turns of carried flare-light left; lifts the surface night vision penalty. */
  lightTurns?: number;
  bleedTurns: number;
  ammo: number;
  ammoPool?: Record<AmmoKind, number>;
  skillPoints?: number;
  spRemainder?: number;
  skills?: SkillId[];
  knownTinkerRecipes?: TinkerRecipeId[];
  stance?: LongBladeStance;
  cleavePenalty?: number;
  stunTurns?: number;
  /** Pilgrim only: the last turn on which nothing can stun or freeze them (engine/held.ts). */
  bracedUntil?: number;
  flasks?: Partial<Record<LiquidKind, number>>;
  mealBuff?: MealBuff | null;
  installedCybernetics?: CyberneticId[];
  mutationPoints?: number;
  mutationRanks?: Partial<Record<MutationId, number>>;
  /** How many of those ranks came from Rapid Advancement. They work only up to getSurgeRankLimit(level). */
  mutationSurges?: Partial<Record<MutationId, number>>;
  morphotype?: Morphotype;
  calling?: CallingId;
  caste?: CasteId;
  defects?: DefectId[];
  unstableGenome?: number;
  forceBubbleTurns?: number;
  phaseTurns?: number;
  /** Phase 13.3: active Mental Mirror turns (+MA and reflects hostile psionics). */
  mentalMirrorTurns?: number;
  /** Phase 13.3: temporary Mental Armor shred inflicted by Sunder Mind. */
  maPenalty?: number;
  maPenaltyTurns?: number;
  isLegendary?: boolean;
  lovedBy?: FactionId[];
  hatedBy?: FactionId[];
  waterBonded?: boolean;
  ritualLoreTraded?: boolean;
  oathbreaker?: boolean;
  /** Speaks for this town since its elder died (see seatNewElder). */
  tookElderSeat?: boolean;
  /** A 'decoy' is made of light: it stands where it was cast and never strikes. */
  aiRole?: 'melee' | 'turret' | 'puffer' | 'skirmisher' | 'boss' | 'decoy';
  /** Phase 17: what a skirmisher looses, if not the zealots' sun-bolt. */
  bolt?: CreatureBolt;
  isBoss?: boolean;
  /** Which boss this is (Act III groundwork). Missing on a boss means the Cherub (saves before it). */
  bossId?: BossId;
  rangedRange?: number;
  specialCooldown?: number;
  sprintTurns: number;
  sprintCooldown: number;
  salveTurns: number;
  shadeTurns: number;
  temp: number;
  burnTurns: number;
  /** Post-audit: who set this creature alight, when it was not the pilgrim's side (see `TileCell.fireBy`). */
  burnBy?: string;
  freezeTurns: number;
  poisonTurns: number;
  glotrot: boolean;
  glowcrust: boolean;
  conditions?: ActorCondition[];
  lastAteTurn?: number;
  hungerState?: HungerState;
  rapidAdvancePending?: number;
  stain?: ActorStain;
  tempEgoBonus?: number;
  tempEgoTurns?: number;
  tempBeguileTurns?: number;
  tradeRefused?: boolean;
  metamorphosis?: MetamorphosisForm;
  attrDrain?: AttrDrainMap;
  isLoyaltyCompanion?: boolean;
  taughtWardUnbind?: boolean;
  isGolem?: boolean;
  /** What it was made of (tobGolem): its wards and quirk are read from here, never baked in. */
  golem?: GolemMake;
  bits: number;
  bitLocker?: BitLocker;
  licenseTier?: number;
  learnedBlueprints?: string[];
  /** Arts (tobArts): taught only by their masters, after a trial. */
  arts?: ArtId[];
  /** Creatures of the deep: how much harder than their kind they bite (tobTeeth). */
  teeth?: number;
  /** The one vow (tobVows) sworn this run. */
  vow?: VowId;
  /** Vow of the Still Mind: the ward left, the turn it was last struck. */
  ward?: number;
  wardStruckAt?: number;
  /** Vow of Wind: the turn of the last answered miss. */
  answeredAt?: number;
  /** Set by a melee blow that missed the pilgrim; read and cleared before the attacker's turn ends. */
  missedThisBlow?: boolean;
  hitFlash: number;
  aiState: 'idle' | 'hunting';
  lastSeenPlayer: { x: number; y: number } | null;
  naturalAV?: number;
  customMeal?: CustomMealBuff | null;
  isDormantBody?: boolean;
  combatCooldowns?: CombatCooldowns;
  /** Turns until each skill action can be used again (tobSkills). Player only. */
  skillCooldowns?: Partial<Record<SkillId, number>>;
  /** Turns left of a skill action that lasts: Brace, Blur, Berserk, a steadied aim. Player only. */
  skillTurns?: Partial<Record<SkillId, number>>;
  /** Where Steady Aim was taken, "x,y": a step spoils it. */
  aimedFrom?: string;
  /** Pinned by a shot: cannot take a step, can still strike and shoot. */
  pinnedTurns?: number;
  /** Brought round by Win Over: only one follower at a time is. */
  wonOver?: boolean;
  bossPhase?: number;
  /** Carries an Act II part: always hostile to the pilgrim, whatever their standing, but not a boss. */
  isGuardian?: boolean;
  /** Act III: a Templar auditor under the audit's truce, at peace with the pilgrim's side until provoked. */
  auditTruce?: boolean;
  /** Usurp: an Eater machine under the pilgrim's orders (areActorsHostile). Set by keepLedgerTerms. */
  ledgerSworn?: boolean;
  /** Sent for the Fugitive: `new` until the pilgrim has been told. */
  purge?: 'new' | 'heard';
  /**
   * Act III, the Flood: holds a place (tile index) and leaves it only for a foe within HOLD_REACH, or once hurt.
   * `brood` crabs gather where one of them feeds and go to `wallow` while calmed; a `watch` leaves its place
   * for the pilgrim's side on sight.
   */
  holds?: { post: number; wallow?: number; brood?: boolean; watch?: boolean };
  /** Quirk batch 8: woken by Spray-a-Brain. `material` for fire, `crumblesAt` for a risen corpse's last turn. */
  animated?: { material: AnimateMaterial; rooted?: boolean; crumblesAt?: number };
  /**
   * Quirk batch 8: a carrion feeder at a corpse: turns left, its health when it began (a wound stops it), and
   * what it set down to eat (picked back up after a full meal, if it is still lying there).
   */
  feeding?: { turnsLeft: number; hpAtStart: number; corpseId: string; setDown?: { x: number; y: number; ids: string[] } };
  /** Fights in a stratum's feud (tobFeuds): the rival side, and the feud's key in `state.feudAid`. */
  feud?: { rival: FactionId; key: string; waiting?: boolean; heard?: string };
  /** Quirk batch 5: turns left at peace with the player side after drinking fresh water poured for it. */
  calmTurns?: number;
  /** Quirk batch 6: asleep at their sleeping spot (town routine, see followRoutine). */
  asleep?: boolean;
  /** Awake whatever the hour until this turn (woken by a bump or a noise). */
  wokeUntil?: number;
  /** Where this townsperson works (tile index), set the first time their routine runs. */
  post?: number;
  /** This purse has been lifted once already. */
  purseLifted?: boolean;
  /** A water-bond broken by a caught hand: they will never pour for the pilgrim again. */
  bondBroken?: boolean;
  /** Quirk batch 7: the pilgrim has tried once to talk this provoked person down. */
  talkDownTried?: boolean;
  /** Quirk batch 7: the standoff card has opened once for them; after that a bump strikes. */
  talkDownOffered?: boolean;
  /** Quirk batch 7: the pilgrim has reached into this mind once for the Fourth Name. */
  mindPulled?: boolean;
  /** A score to settle with this actor id, stronger than any standing (areActorsHostile). */
  grudgeId?: string;
  /** Quirk batch 5: provoked by a crime done in this host's body; forgiven when the pilgrim goes home. */
  blamesHost?: string;
  /** The Cherub's telegraphed Gilded Reaping: the tiles it will strike, and the turn it raised the halberd. */
  /** A telegraphed blow: raised on `turn`, lands on `firesAt` (read `getStrikeTurn`; missing means turn + 1). */
  windup?: { turn: number; tiles: number[]; firesAt?: number; kind?: 'blast' | 'sweep'; atPilgrim?: boolean } | null;
  /** Until this turn, no second limb is taken from one of the pilgrim's side (`getSeverChance`). */
  limbGuardUntil?: number;
  /** A Chrome Pyramid's forcefield: the turn it last went down, while it is down. */
  shieldDownAt?: number;
  /** Salvos a Chrome Pyramid has fired: past PYRAMID_RACK each one costs it hull. */
  salvosFired?: number;
  /** Cherub turns until it can raise the Gilded Reaping again. */
  reapCooldown?: number;
  isTemporalClone?: boolean;
  temporalTurnsLeft?: number;
  /** Set while held by Beguiling (as opposed to hired, recruited or summoned followers). */
  beguiled?: { fromFaction: FactionId; sinceTurn: number; bonusHp: number };
  /** Phase 12.3: personally wronged by the player; hostile to the player side whatever its faction thinks. */
  provoked?: boolean;
  /** The turn they were last wronged: townsfolk let it go after PERSONAL_GRUDGE_DAYS (coolTownGrudges). */
  provokedAt?: number;
  /** Struck by the pilgrim's own hand: a foe companions were sparing is fair game from then on (isMindSpared). */
  struck?: boolean;
  /** Phase 12.3: crime tally, kept on the pilot body (see getPilotBody). Deep-copied in cloneForMutation. */
  crimes?: CrimeRecord;
}

export interface LogEntry {
  id: number;
  turn: number;
  text: string;
  tone: LogTone;
}

export type TobAudioCue =
  | 'step'
  | 'hit'
  | 'crit'
  | 'miss'
  | 'clang'
  | 'hurt'
  | 'kill'
  | 'pickup'
  | 'drink'
  | 'stairs'
  | 'death'
  | 'mutation'
  | 'sever'
  | 'fire';

export interface SultanRecord {
  index: number;
  name: string;
  epithet: string;
  era: string;
  faction: FactionId;
  relicName: string;
  deeds: string[];
  domains?: SultanDomain[];
  hatedFaction?: FactionId;
  historicSiteName?: string;
  historicSiteCoords?: { x: number; y: number };
  /** Act III groundwork (tobDeeds): favours with strings attached, and the lease lines. */
  laterDeeds?: SultanDeed[];
}

/** Act III: where the Weir's reckoning stands. Every flag only ever goes from unset to true. */
export interface SumpState {
  /** The turn the chime sounds and the Deep Sump is charted. */
  chimeAt: number;
  charted?: boolean;
  /** The Flood: the Zealots' anathema has been read, once (tobSump). */
  anathema?: boolean;
  /** The audit band and the plug's keeper are placed (on first arrival). */
  bandPlaced?: boolean;
  /** Inspection clearance bought: the cordon lets the pilgrim through. */
  cleared?: boolean;
  /** The cordon's one warning has been given. */
  warned?: boolean;
  /** What is left of the Bio-Plug, once it has been cut at. */
  plugHp?: number;
  plugOpen?: boolean;
  nameKnown?: boolean;
  namePath?: 'deeds' | 'insight' | 'folio' | 'pulled';
  /** The lease-stone heard the name: the shaft is drained. */
  drained?: boolean;
  gateOpen?: boolean;
  // Step 3: the strata under the Sump.
  /** The side of the Spillway's feud the pilgrim last fought for, and whether its survivors now hold the stairs. */
  spillwaySide?: FactionId;
  spillwayHeld?: boolean;
  governorHp?: number;
  /** The Manifold Governor is broken: the vents go cold and the sanctum's mist and sluices slow. */
  governorBroken?: boolean;
  /** The Null Name was spoken in the Cistern-Mind's sight: its ward is gone. */
  nameSpoken?: boolean;
  /** Turns of work at the console, and the turn of the last. */
  consoleWork?: number;
  consoleWorkTurn?: number;
  /** How the Cistern-Mind was silenced. */
  mindSilenced?: 'broken' | 'override';
  // Step 4: the verdict on the lease.
  verdict?: SumpVerdict;
  /** Who holds a ratified lease's ledger. */
  ledger?: SumpLedger;
  /** The Act III card has been closed. */
  verdictCardClosed?: boolean;
}

export interface TobQuest {
  id: string;
  title: string;
  giver: string;
  description: string;
  /** 'errand' progress: 1 = spoken to the giver, 2 = item in hand, 3 = returned. 'main' progress: see MAIN_STEP. */
  kind: 'main' | 'act2' | 'act3' | 'errand' | 'relic' | 'shrines' | 'depth' | 'hunt' | 'fetch' | 'deliver' | 'trial' | 'tally' | 'side';
  /** Authored side quests (tobSideQuests). */
  sideId?: SideQuestId;
  counterName?: string;
  counterX?: number;
  counterY?: number;
  outcome?: SideQuestOutcome;
  /** Trials (tobArts): the art a master teaches once the trial's deeds are done. */
  artId?: ArtId;
  /** Phase 20: taken from a townsperson, who pays when you come back (a delivery pays on arrival). */
  contract?: boolean;
  /** Phase 20: overworld tile and stratum the work is at, until it is done and the way leads home. */
  placeX?: number;
  placeY?: number;
  placeDepth?: number;
  /** Hunts: the creature's plain name. */
  quarry?: string;
  /** Recoveries and deliveries: the thing, and who signs for it. */
  itemName?: string;
  itemDescription?: string;
  toName?: string;
  /** Said when the work is paid for. */
  thanks?: string;
  /** Rubbings: shrines already read when the work was taken. */
  baseline?: number;
  /** The lost thing or the pack has been put in its stratum. */
  placed?: boolean;
  /** Times a hunt's den has been restocked after wildlife killed the quarry (at most HUNT_DEN_REFILLS). */
  refills?: number;
  /** Hunts: quarry beguiled or recruited rather than killed (they count as progress too). */
  spared?: number;
  /** Runaway hunts: extra drams for each one spared. */
  sparedBonus?: number;
  /** Recoveries: on the stratum's floor, carried by something there, or on a stall in a town (see tobQuests). */
  whereLost?: RecoveryVariant;
  stallPrice?: number;
  /** Carried recoveries: what picked the thing up (set when it is placed). */
  carrierName?: string;
  /** Deliveries: someone in a third town who buys parcels that never arrive. */
  fence?: { name: string; x: number; y: number; town: string; drams: number };
  /** Deliveries: the parcel was opened on the way. */
  parcelOpened?: boolean;
  /** Standing with the Water Guild on completion (50 unless set). */
  rewardRep?: number;
  /** Left off the map by the pilgrim. */
  unmarked?: boolean;
  /** Errands: what the journal says at each step, and the overworld tile they belong to. */
  steps?: string[];
  homeX?: number;
  homeY?: number;
  settlementId?: SettlementId;
  targetCount: number;
  progress: number;
  rewardDrams: number;
  rewardXp: number;
  completed: boolean;
  targetSultanIdx?: number;
}

export interface CachedZone {
  zoneName: string;
  biomeTint: string;
  /** Phase 24A: this zone's map size; missing in older saves (40x25). */
  mapW?: number;
  mapH?: number;
  biome?: OverworldBiome;
  owX?: number;
  owY?: number;
  subX?: number;
  subY?: number;
  depth?: number;
  tiles: TileCell[];
  explored: Uint8Array;
  enemies: TobActor[];
  groundItems: TobItem[];
  playerX: number;
  playerY: number;
}

export interface TobGameState {
  seed: string;
  /** Phase 24A: the live local map's size (see getMapDims; missing in older saves, which were 40x25). */
  mapW?: number;
  mapH?: number;
  rngState: number;
  turn: number;
  viewMode: 'overworld' | 'local';
  overworld: OverworldTile[];
  zoneCache: Record<string, CachedZone>;
  sultans: SultanRecord[];
  /** Act III groundwork: the water-lease the Fourth Sultan signed, and with whom (tobDeeds). */
  lease?: LeaseRecord | null;
  quests: TobQuest[];
  discoveredLoreIds: string[];
  /** Count of Sultan Shrines the player has inspected (quest progress). */
  shrinesInspected?: number;
  /** Codices read for the first time (they count toward rubbings contracts). */
  codicesRead?: number;
  /** Standing each feud (by key) has paid the pilgrim for taking its side (tobFeuds). */
  feudAid?: Record<string, number>;
  /** Phase 20: Sultans (by index) whose relic has been held and whose name is therefore known for good. */
  sultanNames?: number[];
  /** Phase 20: the Chrome Cherub is dead, and with it every Sanctum in Tob stands open. */
  cherubBroken?: boolean;
  /** Sultans (by index) whose named relic has been made this run. Each exists once (see `isFloorRelicFree`). */
  relicsMinted?: number[];
  /** Act II: the Fourth Sultan's override name has been uncovered. */
  fourthNameKnown?: boolean;
  /** How the Fourth Name was learned (water-bonds, the slate at a shrine, or bought). */
  fourthNamePath?: FourthNamePath | null;
  /** How many souls the pilgrim has shared water with, ever. Two give the Fourth Name in Act II. */
  waterBondCount?: number;
  /** Quirk batch 6: the zone whose townsfolk were last settled into their routine (cleared by installZoneMap). */
  routineZoneKey?: string;
  /** The chrome conduit on the Cherub's stratum: placed once; broken, the Reaping comes half as often. */
  conduitPlaced?: boolean;
  conduitBroken?: boolean;
  /** Act II: player bumped the Ascension Pylon and is choosing an ending. */
  pylonPromptOpen?: boolean;
  /** Act III: the Verdict Console's choice is on screen. */
  verdictPromptOpen?: boolean;
  /** Act II: which ending the pilgrim chose at the Ascension Pylon. */
  pylonEnding?: PylonEnding | null;
  /** Act III step 6: this pilgrim is an Ontological Fugitive (tobFugitive). */
  fugitive?: boolean;
  /** Act III (tobSump): the Deep Sump's chime, audit and seals. Copy-on-write: replace, never mutate. */
  sump?: SumpState;
  /** When true, auto-explore skips heavy mundane gear (>= 8#) on the floor. */
  autoLootSkipHeavy?: boolean;
  /** Phase 22: the one-time "Ctrl + direction digs" hint has been shown. */
  digHintShown?: boolean;
  /** Step 5: active Precognition timeline anchor. */
  precog?: PrecogState;
  /** Set when a death ends a vision mid-turn: the anchor's energy, so the rest of that turn is dropped. Transient. */
  timelineReverted?: number;
  /** Step 2: Tally-00 companion arc state. */
  companionArc?: CompanionArcState;
  /** Step 7: bespoke Act III Golem assembled. */
  golemBuilt?: boolean;
  /** Blank Writs of Standing: how many shrines and relics have given up, whether the one for sale is out, who has honoured one. */
  writs?: WritLedger;
  /** The one Reprogrammable Recoiler ever sold is out on its stall (or sold). */
  recoilerStocked?: boolean;
  /** Exotic dishes the pilgrim can cook, by ingredient (tobRecipes). */
  knownRecipes?: ExoticIngredientKind[];
  /** Strata (`owX,owY,depth`) whose vault was given a Drop of Eater Nectar. */
  nectarVaults?: string[];
  /** Authored side quests: resolution outcome and dead named parties. */
  sideQuests?: Partial<Record<SideQuestId, SideQuestRecord>>;
  /** Permanent town perks earned from authored side quests. */
  sidePerks?: SidePerks;
  /** Collector curio standing payouts claimed per buyer (capped at CURIO_REP_CAP_PER_BUYER). */
  curioRepCounts?: Partial<Record<import('../tobHoard').CurioPatronId, number>>;
  /** Unread codex standing payouts claimed from Relic-Assayer Thal (capped at CODEX_REP_CAP). */
  codexRepCount?: number;
  /** Zone keys already populated with hash-placed hoard items/stock (never touches legacy 40×25 or Turn-1 Oakhaven). */
  hoardSettled?: string[];
  owX: number;
  owY: number;
  subX?: number;
  subY?: number;
  retinue?: TobActor[];
  isLost: boolean;
  lostTurns: number;
  /** Phase 17: something noticed off the trail on this overworld tile, waiting for the pilgrim to look or walk on. */
  roadOffer?: RoadOffer | null;
  /** Phase 17: overworld legs left that nothing may interrupt. */
  roadCalm?: number;
  /** The turn the pilgrim last walked off one surface map onto the next; cleared by any step on the world map. */
  hikeSince?: number;
  /** Phase 17: which standing rules this save was last played under. */
  repRules?: number;
  /** Phase 12.3: "turn:x:y:what" of the last theft warning; a second identical attempt goes through. */
  theftWarnKey?: string | null;
  depth: number; // 0 = Surface, 1+ = Subterranean Strata
  zoneName: string;
  biomeTint: string;
  factionRep: Record<FactionId, number>;
  activeTradeNpcId: string | null;
  /** Phase 23: the person whose dialogue card is open. Trade opens from it (performOpenTrade). */
  activeTalkNpcId?: string | null;
  /** Phase 23: the container whose window is open, keyed to the zone it stands in. Never saved. */
  openContainer?: { x: number; y: number; zoneKey: string } | null;
  tiles: TileCell[];
  visible: Uint8Array;
  explored: Uint8Array;
  player: TobActor;
  enemies: TobActor[];
  groundItems: TobItem[];
  logs: LogEntry[];
  nextId: number;
  gameOver: boolean;
  deathCause: string | null;
  /** Pass B: structured real provenance for TobGameOverWindow (null while alive / reverted by Precog). */
  deathProvenance?: DeathProvenance | null;
  /** Pass B: recent fallen followers, legendaries, and bosses commemorated on tombstones (capped at 12). */
  recentDeaths?: RecentDeathRecord[];
  /** Pass B: zone keys already furnished with hash-placed room props (prevents respawn after smash/wake). */
  furnishedPropZones?: string[];
  /** Pass C: Journal Chronology milestones with compact 11x7 tile snapshots (capped at 20, zero base64 PNGs). */
  chronicle?: import('../tobChronicle').ChronicleEntry[];
  victory?: boolean;
  victoryDismissed?: boolean;
  victorySummary?: string | null;
  playMode?: PlayMode;
  startingVillage?: StartingVillageId;
  visitedZoneKeys?: string[];
  pendingAudio: TobAudioCue[];
  recentPopups: Array<{ x: number; y: number; text: string; color: string }>;
  /** Phase 16: shots loosed by the last action, for the effects layer only. Transient, like recentPopups. */
  recentShots?: TobShot[];
  /** `cockpit`: the pilgrim's own body, sealed in the Golem they pilot. It is in no roster, goes where the Golem goes, and nothing outside can touch it. */
  domination?: (DominationLink & { cockpit?: TobActor }) | null;
  lockedTargetId?: string | null;
  vortices?: SpaceTimeVortex[];
  /** Phase 13.3: active Clairvoyance remote scrying window. */
  clairvoyance?: { x: number; y: number; radius: number; turnsLeft: number } | null;
}

/** A sighting with its creatures already chosen, so the prompt names what is really there. */
export interface RoadOffer extends RoadSighting {
  creatures: string[];
  /** Prompt text: "2 Cliff Vultures at rest". */
  line: string;
}

/** The bosses Tob knows (Act III groundwork). Each answers to its own rules; `isBoss` alone is any boss. */
export type BossId = 'cherub' | 'cistern_mind';
