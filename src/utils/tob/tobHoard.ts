/**
 * Junk worth hoarding & expanded items: pure definitions, yield curves, collector patrons, and item builders.
 * Pure: no engine import, no sim RNG, no `nextId`.
 */
import type { BitTier } from './tobArtifacts';
import type { NonPlayerFactionId } from './tobFactions';
import type { GadgetKind } from './tobGadgets';

export type CurioPatronId = 'sefa' | 'basha' | 'yael' | 'lin4' | 'thal';

export interface SalvageYield {
  bits: number;
  tier: BitTier;
  tierCount: number;
}

export const CURIO_REP_CAP_PER_BUYER = 2;
export const CODEX_ARCHIVIST_NAME = 'Relic-Assayer Thal';
export const CODEX_UNREAD_DRAMS = 45;
export const CODEX_UNREAD_XP = 60;
export const CODEX_UNREAD_REP = 15;
export const CODEX_READ_DRAMS = 12;
export const CODEX_REP_CAP = 4;
export const MAGNET_CUFF_BONUS_BITS = 1;
export const CAPACITOR_RECHARGE_AMOUNT = 4;
export const SONGBIRD_NOISE_RADIUS = 10;
export const PITON_TURNS = 8;
export const PITON_AV_BONUS = 2;
export const LOUPE_EXAMINE_BONUS = 3;
export const CENSER_RADIUS = 1;

export interface CurioPatronDef {
  id: CurioPatronId;
  npcName: string;
  drams: number;
  bits?: number;
  tierC?: number;
  xp?: number;
  repFaction?: NonPlayerFactionId;
  repAmount?: number;
  quote: string;
}

export const CURIO_PATRONS: Record<CurioPatronId, CurioPatronDef> = {
  sefa: {
    id: 'sefa',
    npcName: 'Sefa the Basket-Weaver',
    drams: 35,
    repFaction: 'hive',
    repAmount: 15,
    quote: 'Good fiber. The marsh keeps better books than the Bazaar ever did.',
  },
  basha: {
    id: 'basha',
    npcName: 'Well-Tender Basha',
    drams: 45,
    repFaction: 'merchants',
    repAmount: 15,
    quote: 'Old aquifer tallies—still true to the finger-breadth. The Guild owes you a clear cup.',
  },
  yael: {
    id: 'yael',
    npcName: 'Tinker-Adept Yael',
    drams: 30,
    bits: 5,
    tierC: 1,
    quote: 'True lead and brass threads. Saves me three hours at the lathe—take the spare stock.',
  },
  lin4: {
    id: 'lin4',
    npcName: 'Physicker Lin-4',
    drams: 55,
    repFaction: 'robots',
    repAmount: 15,
    quote: 'Glass optic, undamaged by kilnhaze. Logged under your entry—if the ledger permits.',
  },
  thal: {
    id: 'thal',
    npcName: 'Relic-Assayer Thal',
    drams: 75,
    xp: 25,
    repFaction: 'merchants',
    repAmount: 15,
    quote: 'Wax still seals the fold. Another piece of the ledger before the water went low.',
  },
};

export function getCurioPatronForNpc(npcName: string): CurioPatronDef | null {
  for (const p of Object.values(CURIO_PATRONS)) {
    if (p.npcName === npcName) return p;
  }
  return null;
}

export type HoardOddmentKey =
  | 'burned_relay_fuse'
  | 'cracked_lens_housing'
  | 'seized_servo_spindle'
  | 'sump_capacitor_coil'
  | 'crysteel_shaving_vial'
  | 'eater_logic_wafer';

export type HoardCurioKey =
  | 'marsh_spindle'
  | 'song_reed'
  | 'cistern_tally'
  | 'surveying_plumb'
  | 'automaton_eye'
  | 'ledger_shard';

export type HoardFloatingKey =
  | 'floating_glow_sphere'
  | 'magnetized_gyro_pebble'
  | 'resonance_chime_orb';

export type HoardGadgetKey =
  | 'phase_silt_censer'
  | 'clockwork_songbird'
  | 'silt_anchor_piton'
  | 'brass_sounding_rod';

export type HoardWearableKey =
  | 'assayers_loupe'
  | 'magnet_cuff'
  | 'silt_hide_waders';

export type HoardItemKey =
  | HoardOddmentKey
  | HoardCurioKey
  | HoardFloatingKey
  | HoardGadgetKey
  | HoardWearableKey;

export const HOARD_ODDMENT_KEYS: readonly HoardOddmentKey[] = [
  'burned_relay_fuse',
  'cracked_lens_housing',
  'seized_servo_spindle',
  'sump_capacitor_coil',
  'crysteel_shaving_vial',
  'eater_logic_wafer',
];

export const HOARD_CURIO_KEYS: readonly HoardCurioKey[] = [
  'marsh_spindle',
  'song_reed',
  'cistern_tally',
  'surveying_plumb',
  'automaton_eye',
  'ledger_shard',
];

export const HOARD_FLOATING_KEYS: readonly HoardFloatingKey[] = [
  'floating_glow_sphere',
  'magnetized_gyro_pebble',
  'resonance_chime_orb',
];

export const HOARD_GADGET_KEYS: readonly HoardGadgetKey[] = [
  'phase_silt_censer',
  'clockwork_songbird',
  'silt_anchor_piton',
  'brass_sounding_rod',
];

export const HOARD_WEARABLE_KEYS: readonly HoardWearableKey[] = [
  'assayers_loupe',
  'magnet_cuff',
  'silt_hide_waders',
];

export interface HoardItemShape {
  id: string;
  name: string;
  kind: 'relic' | 'armor' | 'consumable';
  slot?: 'floating' | 'face' | 'arm' | 'feet';
  glyph: string;
  color: string;
  weight: number;
  valueDrams: number;
  minDepth: number;
  biomes?: readonly string[];
  av?: number;
  dv?: number;
  maBonus?: number;
  intBonus?: number;
  fovBonus?: number;
  lightSource?: boolean;
  salvageOddment?: boolean;
  salvageYield?: SalvageYield;
  capacitorCharge?: number;
  curioPatron?: CurioPatronId;
  gadgetKind?: GadgetKind;
  powerCell?: 'solar' | 'chem';
  cellCharge?: number;
  examineBonus?: number;
  magnetCuff?: boolean;
  acidWader?: boolean;
  description: string;
}

export const HOARD_CURIO_DRAMS: Partial<Record<HoardCurioKey, number>> = {
  marsh_spindle: 35,
  song_reed: 40,
  cistern_tally: 45,
  surveying_plumb: 30,
  automaton_eye: 55,
  ledger_shard: 75,
};

export function getCurioPayoutDrams(item: { name: string; curioPatron?: CurioPatronId }): number {
  if (!item.curioPatron) return 0;
  if (item.name === 'Chitinous Song-Reed') return 40;
  return CURIO_PATRONS[item.curioPatron].drams;
}

export function getHoardMinDepth(key: HoardItemKey): number {
  return buildHoardItem(key, 'tmp').minDepth;
}

export function getHoardBiomes(key: HoardCurioKey): readonly string[] | undefined {
  return buildHoardItem(key, 'tmp').biomes;
}

export function buildHoardItem(key: HoardItemKey, id: string): HoardItemShape {
  switch (key) {
    // ── Salvage Oddments (never stocked on merchant shelves; pure ones bulk-scrap cleanly) ──
    case 'burned_relay_fuse':
      return {
        id,
        name: 'Burned Relay Fuse',
        kind: 'relic',
        glyph: ',',
        color: '#fb923c',
        weight: 0.2,
        valueDrams: 8,
        minDepth: 1,
        salvageOddment: true,
        salvageYield: { bits: 3, tier: 'B', tierCount: 2 },
        description: 'Scorched filament tube. Looks worthless at a stall, but strips cleanly for +3 bits and 2× Tier-B salvage.',
      };
    case 'cracked_lens_housing':
      return {
        id,
        name: 'Cracked Lens-Housing',
        kind: 'relic',
        glyph: ',',
        color: '#a78bfa',
        weight: 0.4,
        valueDrams: 12,
        minDepth: 2,
        salvageOddment: true,
        salvageYield: { bits: 3, tier: 'C', tierCount: 1 },
        description: 'Banded brass bezel with fractured steppe glass. Strips for +3 bits and 1× Tier-C salvage.',
      };
    case 'seized_servo_spindle':
      return {
        id,
        name: 'Seized Servo-Spindle',
        kind: 'relic',
        glyph: '%',
        color: '#94a3b8',
        weight: 0.6,
        valueDrams: 14,
        minDepth: 2,
        salvageOddment: true,
        salvageYield: { bits: 4, tier: 'C', tierCount: 2 },
        description: 'Grit-locked drive pin from an old hauler. Strips for +4 bits and 2× Tier-C salvage.',
      };
    case 'sump_capacitor_coil':
      return {
        id,
        name: 'Sump Capacitor Coil',
        kind: 'relic',
        glyph: '~',
        color: '#38bdf8',
        weight: 0.5,
        valueDrams: 18,
        minDepth: 3,
        salvageOddment: true,
        salvageYield: { bits: 5, tier: 'C', tierCount: 2 },
        capacitorCharge: CAPACITOR_RECHARGE_AMOUNT,
        description: `Wound coil still holding a bite of charge. Use to recharge a powered item (+${CAPACITOR_RECHARGE_AMOUNT} charge), or strip manually for +5 bits and 2× Tier-C salvage.`,
      };
    case 'crysteel_shaving_vial':
      return {
        id,
        name: 'Crysteel Shaving Vial',
        kind: 'relic',
        glyph: '!',
        color: '#67e8f9',
        weight: 0.3,
        valueDrams: 22,
        minDepth: 4,
        salvageOddment: true,
        salvageYield: { bits: 5, tier: 'D', tierCount: 2 },
        description: 'Stoppered cylinder of bright green lathe swarf. Strips for +5 bits and 2× Tier-D salvage.',
      };
    case 'eater_logic_wafer':
      return {
        id,
        name: 'Eater Logic-Wafer',
        kind: 'relic',
        glyph: '=',
        color: '#e879f9',
        weight: 0.2,
        valueDrams: 26,
        minDepth: 4,
        salvageOddment: true,
        salvageYield: { bits: 6, tier: 'D', tierCount: 3 },
        description: 'Fine etched tile with hairline gold traces. Strips for +6 bits and 3× Tier-D salvage.',
      };

    // ── Collector Curios (hoardable town turn-ins; NOT questId, destructible by fire/acid) ──
    case 'marsh_spindle':
      return {
        id,
        name: 'Copper-Braided Marsh Spindle',
        kind: 'relic',
        glyph: '*',
        color: '#a3e635',
        weight: 0.3,
        valueDrams: 12,
        minDepth: 0,
        biomes: ['fungal_marshes', 'banana_grove'],
        curioPatron: 'sefa',
        description: 'Wild marsh-reed braided tight around green wire. Traders pay little; Sefa the Basket-Weaver pays well (+35 dr, +15 Spore Hive while capped).',
      };
    case 'song_reed':
      return {
        id,
        name: 'Chitinous Song-Reed',
        kind: 'relic',
        glyph: '*',
        color: '#84cc16',
        weight: 0.2,
        valueDrams: 14,
        minDepth: 0,
        biomes: ['bone_jungle', 'fungal_marshes'],
        curioPatron: 'sefa',
        description: 'Hollow ridge-reed that whistles in a breeze. Sefa the Basket-Weaver prizes them (+40 dr, +15 Spore Hive while capped).',
      };
    case 'cistern_tally':
      return {
        id,
        name: 'Brine-Etched Cistern Tally',
        kind: 'relic',
        glyph: '*',
        color: '#38bdf8',
        weight: 0.4,
        valueDrams: 15,
        minDepth: 0,
        biomes: ['brine_reef', 'salt_canyons'],
        curioPatron: 'basha',
        description: 'Notched ceramic dip-rod marked in an older guild’s measure. Well-Tender Basha buys them (+45 dr, +15 Water Guild while capped).',
      };
    case 'surveying_plumb':
      return {
        id,
        name: 'Pre-Collapse Surveying Plumb',
        kind: 'relic',
        glyph: '*',
        color: '#fbbf24',
        weight: 0.7,
        valueDrams: 16,
        minDepth: 2,
        curioPatron: 'yael',
        description: 'Weighted brass bob hung on fine filament. Tinker-Adept Yael trades well for them (+30 dr, +5 bits, +1 Tier-C).',
      };
    case 'automaton_eye':
      return {
        id,
        name: 'Vitrified Automaton Eye',
        kind: 'relic',
        glyph: 'o',
        color: '#c084fc',
        weight: 0.3,
        valueDrams: 20,
        minDepth: 3,
        biomes: ['glass_steppe', 'kiln_ruins'],
        curioPatron: 'lin4',
        description: 'Intact lens bead from an ancient surveyor. Physicker Lin-4 logs them (+55 dr, +15 Eater Automata while capped).',
      };
    case 'ledger_shard':
      return {
        id,
        name: 'Wax-Sealed Ledger Shard',
        kind: 'relic',
        glyph: '*',
        color: '#fde047',
        weight: 0.3,
        valueDrams: 22,
        minDepth: 1,
        biomes: ['kiln_ruins', 'salt_dunes', 'glass_steppe'],
        curioPatron: 'thal',
        description: 'Broken clay tablet still bearing a crimson seal. Relic-Assayer Thal pays generously (+75 dr, +25 XP, +15 Water Guild while capped).',
      };

    // ── Floating Slot Curios ──
    case 'floating_glow_sphere':
      return {
        id,
        name: 'Floating Glow-Sphere',
        kind: 'armor',
        slot: 'floating',
        glyph: 'o',
        color: '#fef08a',
        weight: 0.5,
        valueDrams: 75,
        minDepth: 1,
        lightSource: true,
        description: 'A quiet hovering lamp that leaves both hands free. Light makes you easier to spot in dark places (5→9 tiles); unequip it to keep to shadow.',
      };
    case 'magnetized_gyro_pebble':
      return {
        id,
        name: 'Magnetized Gyro-Pebble',
        kind: 'armor',
        slot: 'floating',
        glyph: 'o',
        color: '#67e8f9',
        weight: 0.4,
        valueDrams: 95,
        minDepth: 2,
        dv: 2,
        description: 'A smooth dark stone spinning lazily beside your temple (+2 DV).',
      };
    case 'resonance_chime_orb':
      return {
        id,
        name: 'Resonance Chime-Orb',
        kind: 'armor',
        slot: 'floating',
        glyph: 'o',
        color: '#c4b5fd',
        weight: 0.4,
        valueDrams: 115,
        minDepth: 3,
        maBonus: 1,
        fovBonus: 1,
        description: 'A pale orbiting bell that hums before a psychic blow (+1 MA, +1 FOV).',
      };

    // ── Active Field Gadgets ──
    case 'phase_silt_censer':
      return {
        id,
        name: 'Phase-Silt Censer',
        kind: 'consumable',
        glyph: '&',
        color: '#99f6e4',
        weight: 0.8,
        valueDrams: 36,
        minDepth: 1,
        gadgetKind: 'phase_silt_censer',
        description: 'Single-use censer that clears noxious gas clouds and Sump rust mist in a 3×3 burst around you. Leaves plain steam intact.',
      };
    case 'clockwork_songbird':
      return {
        id,
        name: 'Clockwork Songbird',
        kind: 'consumable',
        glyph: 'b',
        color: '#fde68a',
        weight: 0.6,
        valueDrams: 52,
        minDepth: 1,
        gadgetKind: 'clockwork_songbird',
        powerCell: 'solar',
        cellCharge: 5,
        description: `Solar-celled brass decoy. Chirps loudly (radius ${SONGBIRD_NOISE_RADIUS}, stopped by walls and shut doors) to wake sleepers or lure distant foes without flagging a crime.`,
      };
    case 'silt_anchor_piton':
      return {
        id,
        name: 'Silt-Anchor Piton',
        kind: 'consumable',
        glyph: 'T',
        color: '#cbd5e1',
        weight: 1.0,
        valueDrams: 32,
        minDepth: 2,
        gadgetKind: 'silt_anchor_piton',
        description: `Single-use mooring spike. Anchors your footing for ${PITON_TURNS} turns (+${PITON_AV_BONUS} AV, braced against stun/freeze, teleport-immune). Stepping off the tile breaks the anchor.`,
      };
    case 'brass_sounding_rod':
      return {
        id,
        name: 'Brass Sounding Rod',
        kind: 'consumable',
        glyph: '/',
        color: '#fbbf24',
        weight: 0.8,
        valueDrams: 62,
        minDepth: 2,
        gadgetKind: 'sounding_rod',
        powerCell: 'chem',
        cellCharge: 4,
        description: 'Chem-celled acoustic spike. Pings the current stratum only, revealing stairs, sealed vault doors, and unopened containers.',
      };

    // ── Utility Wearables (non-rusting materials audited against tobRust) ──
    case 'assayers_loupe':
      return {
        id,
        name: 'Assayer’s Loupe',
        kind: 'armor',
        slot: 'face',
        glyph: 'o',
        color: '#fde047',
        weight: 0.3,
        valueDrams: 58,
        minDepth: 1,
        intBonus: 1,
        examineBonus: LOUPE_EXAMINE_BONUS,
        description: `Gilded folding magnifier lens (+1 INT, +${LOUPE_EXAMINE_BONUS} on Examine rolls).`,
      };
    case 'magnet_cuff':
      return {
        id,
        name: 'Tinker’s Magnet-Cuff',
        kind: 'armor',
        slot: 'arm',
        glyph: '=',
        color: '#5eead4',
        weight: 0.8,
        valueDrams: 64,
        minDepth: 1,
        magnetCuff: true,
        description: `Leather arm-cuff inlaid with a lodestone bar. Grants +${MAGNET_CUFF_BONUS_BITS} bonus Bit when disassembling found items (caps at +1 across all arms; ignores player-crafted gear).`,
      };
    case 'silt_hide_waders':
      return {
        id,
        name: 'Silt-Hide Waders',
        kind: 'armor',
        slot: 'feet',
        glyph: ']',
        color: '#86efac',
        weight: 2.0,
        valueDrams: 74,
        minDepth: 2,
        av: 1,
        dv: 1,
        acidWader: true,
        description: 'Tall waxed hide boots (+1 AV, +1 DV). Blocks floor-acid boot rust and reduces acid pool burn by your covered foot slots (100% on 2 feet, 50% on 4 feet per pair).',
      };
  }
}
