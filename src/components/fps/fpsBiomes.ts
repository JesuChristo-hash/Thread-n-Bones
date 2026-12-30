import type { DungeonBiome, DungeonLayout, MegaStyle } from '../../data/dungeonLayouts';
import type { ActBossType } from '../../data/mapGenerator';

export interface BiomeVisualConfig {
  id: string;
  label: string;
  biome: DungeonBiome;
  isBossSanctum: boolean;
  wallHeightScale: number;
  openSky: boolean;
  wrapAround?: boolean;
  megastructure?: boolean;
  megaStyle?: MegaStyle;
  megaFogDensity?: number;
  baseAmbientOverride?: number;
  megaFogRgb?: [number, number, number];
  megaLanternRgb?: [number, number, number];
  megaLanternStrength?: number;
  voidColor: string;
  wallRgb: [number, number, number];
  sideRgb: [number, number, number];
  trimHex: string;
  floorTop: string;
  floorBottom: string;
  ceilTop: string;
  ceilBottom: string;
  accentHex: string;
  accentSoft: string;
  portalCore: string;
  portalStroke: string;
  portalGlowRgb: string;
  flameRgb: string;
}

export const BIOME_CONFIGS: Record<Exclude<DungeonBiome, 'SANCTUM'>, BiomeVisualConfig> = {
  CRYPT: {
    id: 'biome-crypt',
    label: 'ACT I · BURIAL CRYPT',
    biome: 'CRYPT',
    isBossSanctum: false,
    wallHeightScale: 1.3,
    openSky: false,
    voidColor: '#09090b',
    wallRgb: [192, 196, 204],
    sideRgb: [144, 148, 156],
    trimHex: '#d4d4d8',
    floorTop: '#16171a',
    floorBottom: '#42454c',
    ceilTop: '#2d3036',
    ceilBottom: '#121316',
    accentHex: '#e4e4e7',
    accentSoft: '#71717a',
    portalCore: 'rgba(228, 228, 231, 0.62)',
    portalStroke: '#e4e4e7',
    portalGlowRgb: '212, 212, 216',
    flameRgb: '244, 215, 139',
  },
  FOREST: {
    id: 'biome-forest',
    label: 'ACT II · DARK WOODLAND THICKET',
    biome: 'FOREST',
    isBossSanctum: false,
    wallHeightScale: 2.0,
    openSky: false,
    voidColor: '#040a07',
    wallRgb: [96, 132, 108],
    sideRgb: [68, 98, 78],
    trimHex: '#6ee7b7',
    floorTop: '#0b1610',
    floorBottom: '#263b2d',
    ceilTop: '#132419',
    ceilBottom: '#08110c',
    accentHex: '#6ee7b7',
    accentSoft: '#2f6f58',
    portalCore: 'rgba(167, 243, 208, 0.62)',
    portalStroke: '#34d399',
    portalGlowRgb: '52, 211, 153',
    flameRgb: '110, 231, 183',
  },
  CEMETERY: {
    id: 'biome-cemetery',
    label: 'ACT III · LOW-WALLED CEMETERY',
    biome: 'CEMETERY',
    isBossSanctum: false,
    wallHeightScale: 0.55,
    openSky: true,
    voidColor: '#07090f',
    wallRgb: [148, 158, 174],
    sideRgb: [110, 120, 136],
    trimHex: '#cbd5e1',
    floorTop: '#121722',
    floorBottom: '#2e3849',
    ceilTop: '#070b14',
    ceilBottom: '#1a2438',
    accentHex: '#e2e8f0',
    accentSoft: '#64748b',
    portalCore: 'rgba(226, 232, 240, 0.68)',
    portalStroke: '#cbd5e1',
    portalGlowRgb: '148, 163, 184',
    flameRgb: '186, 230, 253',
  },
  FLESH: {
    id: 'biome-flesh',
    label: 'ACT IV · VISCERAL OTHERWORLD',
    biome: 'FLESH',
    isBossSanctum: false,
    wallHeightScale: 1.3,
    openSky: false,
    voidColor: '#0d0304',
    wallRgb: [182, 74, 84],
    sideRgb: [134, 48, 56],
    trimHex: '#fda4af',
    floorTop: '#1c0709',
    floorBottom: '#4a181e',
    ceilTop: '#330d12',
    ceilBottom: '#140507',
    accentHex: '#fda4af',
    accentSoft: '#9f1239',
    portalCore: 'rgba(254, 205, 211, 0.68)',
    portalStroke: '#fb7185',
    portalGlowRgb: '244, 63, 94',
    flameRgb: '251, 113, 133',
  },
};

export const BOSS_SANCTUM_CONFIGS: Record<'The Weaver' | 'Zealot' | 'The Begotten', BiomeVisualConfig> = {
  'The Weaver': {
    id: 'sanctum-weaver',
    label: 'SANCTUM RELIQUARY · THE WEAVER',
    biome: 'SANCTUM',
    isBossSanctum: true,
    wallHeightScale: 1.45,
    openSky: false,
    voidColor: '#0b0804',
    wallRgb: [206, 180, 132],
    sideRgb: [160, 136, 94],
    trimHex: '#f4d58d',
    floorTop: '#17120a',
    floorBottom: '#473b26',
    ceilTop: '#332919',
    ceilBottom: '#130e08',
    accentHex: '#f4d58d',
    accentSoft: '#9c7838',
    portalCore: 'rgba(254, 243, 199, 0.72)',
    portalStroke: '#f59e0b',
    portalGlowRgb: '245, 185, 66',
    flameRgb: '252, 211, 77',
  },
  Zealot: {
    id: 'sanctum-zealot',
    label: 'SANCTUM RELIQUARY · THE ZEALOT',
    biome: 'SANCTUM',
    isBossSanctum: true,
    wallHeightScale: 1.45,
    openSky: false,
    voidColor: '#0c0405',
    wallRgb: [200, 138, 144],
    sideRgb: [154, 102, 108],
    trimHex: '#fca5a5',
    floorTop: '#180a0c',
    floorBottom: '#472629',
    ceilTop: '#331a1c',
    ceilBottom: '#130809',
    accentHex: '#fca5a5',
    accentSoft: '#991b1b',
    portalCore: 'rgba(254, 226, 226, 0.72)',
    portalStroke: '#ef4444',
    portalGlowRgb: '239, 68, 68',
    flameRgb: '248, 113, 113',
  },
  'The Begotten': {
    id: 'sanctum-begotten',
    label: 'SANCTUM RELIQUARY · THE BEGOTTEN',
    biome: 'SANCTUM',
    isBossSanctum: true,
    wallHeightScale: 1.45,
    openSky: false,
    voidColor: '#0a0605',
    wallRgb: [164, 136, 112],
    sideRgb: [122, 101, 83],
    trimHex: '#cda985',
    floorTop: '#160d09',
    floorBottom: '#3b2b1f',
    ceilTop: '#2a1e16',
    ceilBottom: '#120a07',
    accentHex: '#cda985',
    accentSoft: '#4d3b27',
    portalCore: 'rgba(246, 226, 204, 0.72)',
    portalStroke: '#a87850',
    portalGlowRgb: '168, 120, 80',
    flameRgb: '224, 168, 116',
  },
};

export const MEGASTRUCTURE_CONFIG: BiomeVisualConfig = {
  id: 'biome-megastructure-00',
  label: 'SECTOR 00 // FOUNDATION SUMP',
  biome: 'CRYPT',
  isBossSanctum: false,
  wallHeightScale: 8.8,
  openSky: true,
  wrapAround: true,
  megastructure: true,
  megaStyle: 'SUMP',
  voidColor: '#171c22',
  wallRgb: [112, 119, 128],
  sideRgb: [74, 81, 90],
  trimHex: '#64707d',
  floorTop: '#14191f',
  floorBottom: '#2e353f',
  ceilTop: '#06080b',
  ceilBottom: '#232a33',
  accentHex: '#cbd5e1',
  accentSoft: '#475569',
  portalCore: 'rgba(186, 208, 232, 0.55)',
  portalStroke: '#94a3b8',
  portalGlowRgb: '148, 176, 206',
  flameRgb: '146, 174, 204',
};

export function resolveBiomeConfig(layout: DungeonLayout, bossKey?: ActBossType): BiomeVisualConfig {
  if (layout.megastructure) {
    if (layout.id === 'mega-combat-test-range') {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-mega-test-range',
        label: 'DEV // COMBAT TEST RANGE',
        megaStyle: 'GALLERY',
        wallHeightScale: 6.4,
        megaFogDensity: 0.025,
        baseAmbientOverride: 0.62,
        ceilTop: '#16202c',
        ceilBottom: '#3c4c60',
      };
    }
    if (layout.id === 'mega-nacht-test') {
      if (layout.nachtMapId === 'REACTOR_YARD') {
        return {
          ...MEGASTRUCTURE_CONFIG,
          id: 'biome-mega-nacht-reactor',
          label: 'BLACKSITE // PROVING GROUNDS',
          megaStyle: 'FOUNDRY_YARD',
          wallHeightScale: 4.0,
          megaFogDensity: 0.044,
          baseAmbientOverride: 0.48,
          megaFogRgb: [36, 17, 16],
          megaLanternRgb: [1.0, 0.80, 0.58],
          megaLanternStrength: 0.58,
          ceilTop: '#14060b',
          ceilBottom: '#5e231a',
        };
      }
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-mega-nacht-test',
        label: 'OUTPOST // CYBORG RISING',
        megaStyle: 'NACHT',
        wallHeightScale: 4.0,
        megaFogDensity: 0.068,
        baseAmbientOverride: 0.42,
        megaFogRgb: [16, 21, 18],
        megaLanternRgb: [0.95, 0.88, 0.72],
        megaLanternStrength: 0.56,
        ceilTop: '#070a09',
        ceilBottom: '#1a221f',
      };
    }
    if (layout.id === 'mega-map-lab') {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-mega-map-lab',
        label: 'DEV // MAP LAB',
        megaStyle: 'GALLERY',
        wallHeightScale: 5.2,
        megaFogDensity: 0.02,
        baseAmbientOverride: 0.68,
        ceilTop: '#16202c',
        ceilBottom: '#3c4c60',
      };
    }
    const depth = layout.megaDepth ?? 0;
    if (depth === 1) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        wrapAround: Boolean(layout.wrapAround),
        id: 'biome-megastructure-01',
        label: 'SECTOR 01 // SPATIAL LOOP',
        megaStyle: layout.megaStyle ?? 'TRENCH',
        wallHeightScale: 4.5,
        megaFogDensity: 0.105,
        baseAmbientOverride: 0.46,
        megaFogRgb: [14, 18, 22],
        megaLanternRgb: [0.86, 0.80, 0.70],
        megaLanternStrength: 0.44,
        ceilTop: '#040609',
        ceilBottom: '#1a222b',
      };
    }
    if (depth === 2) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        wrapAround: Boolean(layout.wrapAround),
        id: 'biome-megastructure-02',
        label: 'SECTOR 02 // UPLINK RELAY DECK',
        megaStyle: layout.megaStyle ?? 'GALLERY',
        wallHeightScale: 5.4,
        megaFogDensity: 0.078,
        baseAmbientOverride: 0.46,
        megaFogRgb: [16, 21, 28],
        megaLanternRgb: [0.82, 0.90, 0.98],
        megaLanternStrength: 0.44,
        ceilTop: '#06090e',
        ceilBottom: '#222b38',
      };
    }
    if (depth === 3) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-megastructure-03',
        label: 'SECTOR 03 // HELIX SHAFT',
        megaStyle: layout.megaStyle ?? 'LABYRINTH',
        wallHeightScale: 13.5,
        megaFogDensity: 0.095,
        baseAmbientOverride: 0.44,
        megaFogRgb: [10, 14, 22],
        megaLanternRgb: [0.76, 0.84, 0.96],
        megaLanternStrength: 0.42,
        ceilTop: '#04060a',
        ceilBottom: '#151c26',
      };
    }
    if (depth === 4) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-megastructure-04',
        label: 'SECTOR 04 // HELIX SHAFT',
        megaStyle: layout.megaStyle ?? 'HELIX',
        wallHeightScale: 12.0,
        megaFogDensity: 0.092,
        baseAmbientOverride: 0.42,
        megaFogRgb: [12, 14, 20],
        megaLanternRgb: [0.84, 0.78, 0.72],
        megaLanternStrength: 0.42,
        ceilTop: '#04060a',
        ceilBottom: '#19202a',
      };
    }
    if (depth === 5) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-megastructure-05',
        label: 'SECTOR 05 // QUARANTINE WARD',
        megaStyle: layout.megaStyle ?? 'FIREWALL',
        wallHeightScale: 9.6,
        megaFogDensity: 0.044,
        baseAmbientOverride: 0.56,
        megaFogRgb: [12, 24, 34],
        megaLanternRgb: [0.78, 0.94, 1.0],
        megaLanternStrength: 0.46,
        ceilTop: '#0a1926',
        ceilBottom: '#213c50',
      };
    }
    if (depth === 6) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-megastructure-06',
        label: 'SECTOR 06 // COLD-STORAGE DATA TRENCH',
        megaStyle: layout.megaStyle ?? 'TRENCH',
        wallHeightScale: 2.4,
        megaFogDensity: 0.25,
        baseAmbientOverride: 0.026,
        megaFogRgb: [2, 4, 7],
        megaLanternRgb: [0.38, 0.66, 0.86],
        megaLanternStrength: 0.30,
        ceilTop: '#010204',
        ceilBottom: '#05080d',
      };
    }
    if (depth === 7) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        wrapAround: false,
        id: 'biome-megastructure-07',
        label: 'SECTOR 07 // ABYSS GANTRY',
        megaStyle: layout.megaStyle ?? 'ABYSS',
        wallHeightScale: 12.2,
        megaFogDensity: 0.036,
        baseAmbientOverride: 0.46,
        voidColor: '#080407',
        ceilTop: '#060306',
        ceilBottom: '#1c1218',
      };
    }
    if (depth === 8) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        wrapAround: false,
        id: 'biome-megastructure-08-sandbox',
        label: 'SECTOR 08 // LOOPBACK CHAMBER',
        megaStyle: 'GALLERY',
        wallHeightScale: 5.8,
        megaFogDensity: 0.032,
        baseAmbientOverride: 0.64,
        megaFogRgb: [188, 198, 206],
        megaLanternRgb: [0.92, 0.98, 1.0],
        megaLanternStrength: 0.45,
        voidColor: '#b8c4ce',
        ceilTop: '#dce6ec',
        ceilBottom: '#b8c8d4',
      };
    }
    if (depth >= 9) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        id: 'biome-megastructure-09',
        label: 'SECTOR 09 // INJECTION CORE',
        megaStyle: layout.megaStyle ?? 'ABYSS',
        wallHeightScale: 15.0,
        baseAmbientOverride: 0.24,
        megaFogDensity: 0.042,
        ceilTop: '#03050a',
        ceilBottom: '#14263b',
      };
    }
    if (depth === 0) {
      return {
        ...MEGASTRUCTURE_CONFIG,
        wrapAround: Boolean(layout.wrapAround),
        id: 'biome-megastructure-00',
        label: 'SECTOR 00 // ERROR 803: UNDEFINED STATE',
        megaStyle: layout.megaStyle ?? 'ABYSS',
        wallHeightScale: 9.2,
        megaFogDensity: 0.068,
        baseAmbientOverride: 0.50,
        megaFogRgb: [8, 12, 18],
        megaLanternRgb: [0.76, 0.88, 1.0],
        megaLanternStrength: 0.42,
        voidColor: '#04060a',
        ceilTop: '#020408',
        ceilBottom: '#141e2b',
      };
    }
    return {
      ...MEGASTRUCTURE_CONFIG,
      megaStyle: layout.megaStyle ?? 'SUMP',
      megaFogDensity: 0.105,
    };
  }
  if (layout.mode === 'POST_BOSS' || layout.biome === 'SANCTUM') {
    const key = bossKey || layout.bossKey;
    if (key === 'Zealot' || key === 'The Begotten' || key === 'The Weaver') {
      return BOSS_SANCTUM_CONFIGS[key];
    }
    return BOSS_SANCTUM_CONFIGS['The Weaver'];
  }
  return BIOME_CONFIGS[layout.biome] || BIOME_CONFIGS.CRYPT;
}
