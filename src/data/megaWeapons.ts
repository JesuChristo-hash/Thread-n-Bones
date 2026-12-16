export type MegaWeaponId =
  | 'ARC_LANCE'
  | 'PISTOL'
  | 'VOLT_STRIKER'
  | 'RAIL_MAGNUM'
  | 'DEFRAGMENTER'
  | 'EDISON_GUN';

export type MegaPlayerProjectileKind =
  | 'ARC_BOLT'
  | 'PISTOL_SLUG'
  | 'VOLT_SLUG'
  | 'RAIL_SLUG'
  | 'DEFRAG_PELLET'
  | 'EDISON_EMP';

export interface MegaWeaponRuntimeState {
  charge: number;
  overheated: boolean;
  manualVent: boolean;
  overheatTimer: number;
  overheatDuration: number;
}

export interface MegaWeaponDef {
  id: MegaWeaponId;
  slot: number;
  hudName: string;
  equipLabel: string;
  maxAmmo: number;
  fireCd: number;
  reloadSec: number;
  isAuto: boolean;
  usesOverheat: boolean;
  pellets: number;
  spreadHip: number;
  spreadAds: number;
  projectileKind: MegaPlayerProjectileKind;
  projectileSpeed: number;
  projectileLife: number;
  damage: number;
  recoil: number;
  bloom: number;
  kickPitchHip: number;
  kickPitchAds: number;
  pushBack: number;
  flashColor: string;
  flashCore: string;
  switchPitch: number;
  reloadPitch: number;
  dryFirePitch: number;
  adsSight?: [number, number];
  hipScale?: number;
  adsRecoilMul?: number;
  sprites?: {
    hipIdle: string;
    hipFire: string;
    adsIdle: string;
    adsFire: string;
    vent?: string;
    overheat?: string;
  };
}

export const COMBAT_TEST_WEAPON_ORDER: MegaWeaponId[] = [
  'ARC_LANCE',
  'PISTOL',
  'VOLT_STRIKER',
  'RAIL_MAGNUM',
  'DEFRAGMENTER',
  'EDISON_GUN',
];

export const WEAPON_DEFS: Record<MegaWeaponId, MegaWeaponDef> = {
  ARC_LANCE: {
    id: 'ARC_LANCE',
    slot: 1,
    hudName: 'ARC-LANCE',
    equipLabel: 'ARC-LANCE',
    maxAmmo: 12,
    fireCd: 0.20,
    reloadSec: 3.1,
    isAuto: true,
    usesOverheat: true,
    pellets: 1,
    spreadHip: 0,
    spreadAds: 0,
    projectileKind: 'ARC_BOLT',
    projectileSpeed: 48.0,
    projectileLife: 1.05,
    damage: 1,
    recoil: 1.0,
    bloom: 0.42,
    kickPitchHip: 0.024,
    kickPitchAds: 0.015,
    pushBack: 0.28,
    flashColor: '#38bdf8',
    flashCore: '#e0f2fe',
    switchPitch: 0.95,
    reloadPitch: 1.0,
    dryFirePitch: 1.0,
  },
  PISTOL: {
    id: 'PISTOL',
    slot: 2,
    hudName: 'MK-II PISTOL',
    equipLabel: 'MK-II SERVICE PISTOL',
    maxAmmo: 10,
    fireCd: 0.15,
    reloadSec: 1.15,
    isAuto: false,
    usesOverheat: false,
    pellets: 1,
    spreadHip: 0,
    spreadAds: 0,
    projectileKind: 'PISTOL_SLUG',
    projectileSpeed: 65.0,
    projectileLife: 0.85,
    damage: 1,
    recoil: 0.82,
    bloom: 0.28,
    kickPitchHip: 0.018,
    kickPitchAds: 0.011,
    pushBack: 0.08,
    flashColor: '#f59e0b',
    flashCore: '#fef3c7',
    switchPitch: 1.32,
    reloadPitch: 1.48,
    dryFirePitch: 1.42,
  },
  VOLT_STRIKER: {
    id: 'VOLT_STRIKER',
    slot: 3,
    hudName: 'VOLT-STRIKER',
    equipLabel: 'VOLT-STRIKER SMG',
    maxAmmo: 20,
    fireCd: 0.10,
    reloadSec: 2.4,
    isAuto: true,
    usesOverheat: true,
    pellets: 1,
    spreadHip: 0.024,
    spreadAds: 0.008,
    projectileKind: 'VOLT_SLUG',
    projectileSpeed: 68.0,
    projectileLife: 0.78,
    damage: 0.75,
    recoil: 0.62,
    bloom: 0.24,
    kickPitchHip: 0.013,
    kickPitchAds: 0.008,
    pushBack: 0.05,
    flashColor: '#22d3ee',
    flashCore: '#cffafe',
    switchPitch: 1.45,
    reloadPitch: 1.55,
    dryFirePitch: 1.55,
    adsSight: [240, 86],
    sprites: {
      hipIdle: '/assets/weapons/volt_hip_idle.png',
      hipFire: '/assets/weapons/volt_hip_fire.png',
      adsIdle: '/assets/weapons/volt_ads_idle.png',
      adsFire: '/assets/weapons/volt_ads_fire.png',
      vent: '/assets/weapons/volt_vent.png',
      overheat: '/assets/weapons/volt_overheat.png',
    },
  },
  RAIL_MAGNUM: {
    id: 'RAIL_MAGNUM',
    slot: 4,
    hudName: 'RAIL-MAGNUM',
    equipLabel: 'RAIL-MAGNUM REVOLVER',
    maxAmmo: 6,
    fireCd: 0.38,
    reloadSec: 2.7,
    isAuto: false,
    usesOverheat: true,
    pellets: 1,
    spreadHip: 0.004,
    spreadAds: 0,
    projectileKind: 'RAIL_SLUG',
    projectileSpeed: 84.0,
    projectileLife: 1.15,
    damage: 2.5,
    recoil: 1.65,
    bloom: 0.78,
    kickPitchHip: 0.064,
    kickPitchAds: 0.062,
    pushBack: 0.48,
    flashColor: '#fbbf24',
    flashCore: '#fef3c7',
    switchPitch: 0.82,
    reloadPitch: 0.92,
    dryFirePitch: 0.90,
    adsSight: [240, 84],
    hipScale: 1.25,
    adsRecoilMul: 1.75,
    sprites: {
      hipIdle: '/assets/weapons/railmag_hip_idle.png',
      hipFire: '/assets/weapons/railmag_hip_fire.png',
      adsIdle: '/assets/weapons/railmag_ads_idle.png',
      adsFire: '/assets/weapons/railmag_ads_fire.png',
      vent: '/assets/weapons/railmag_vent.png',
      overheat: '/assets/weapons/railmag_overheat.png',
    },
  },
  DEFRAGMENTER: {
    id: 'DEFRAGMENTER',
    slot: 5,
    hudName: 'DEFRAGMENTER',
    equipLabel: 'DEFRAGMENTER SHOTGUN',
    maxAmmo: 8,
    fireCd: 0.56,
    reloadSec: 2.9,
    isAuto: false,
    usesOverheat: true,
    pellets: 6,
    spreadHip: 0.082,
    spreadAds: 0.046,
    projectileKind: 'DEFRAG_PELLET',
    projectileSpeed: 54.0,
    projectileLife: 0.42,
    damage: 0.65,
    recoil: 1.22,
    bloom: 0.68,
    kickPitchHip: 0.042,
    kickPitchAds: 0.028,
    pushBack: 0.42,
    flashColor: '#f97316',
    flashCore: '#ffedd5',
    switchPitch: 0.72,
    reloadPitch: 0.82,
    dryFirePitch: 0.78,
    adsSight: [240, 90],
    sprites: {
      hipIdle: '/assets/weapons/defrag_hip_idle.png',
      hipFire: '/assets/weapons/defrag_hip_fire.png',
      adsIdle: '/assets/weapons/defrag_ads_idle.png',
      adsFire: '/assets/weapons/defrag_ads_fire.png',
      vent: '/assets/weapons/defrag_vent.png',
      overheat: '/assets/weapons/defrag_overheat.png',
    },
  },
  EDISON_GUN: {
    id: 'EDISON_GUN',
    slot: 6,
    hudName: 'EDISON GUN',
    equipLabel: 'EDISON TESLA RAYGUN',
    maxAmmo: 20,
    fireCd: 0.18,
    reloadSec: 2.8,
    isAuto: false,
    usesOverheat: true,
    pellets: 1,
    spreadHip: 0.012,
    spreadAds: 0.004,
    projectileKind: 'EDISON_EMP',
    projectileSpeed: 56.0,
    projectileLife: 0.95,
    damage: 1.35,
    recoil: 0.85,
    bloom: 0.34,
    kickPitchHip: 0.020,
    kickPitchAds: 0.012,
    pushBack: 0.14,
    flashColor: '#ef4444',
    flashCore: '#fecaca',
    switchPitch: 1.18,
    reloadPitch: 1.26,
    dryFirePitch: 1.25,
    adsSight: [240, 117],
    sprites: {
      hipIdle: '/assets/weapons/edison_hip_idle.png',
      hipFire: '/assets/weapons/edison_hip_fire.png',
      adsIdle: '/assets/weapons/edison_ads_idle.png',
      adsFire: '/assets/weapons/edison_ads_fire.png',
      vent: '/assets/weapons/edison_vent.png',
      overheat: '/assets/weapons/edison_overheat.png',
    },
  },
};

export function createInitialMegaLoadout(): Record<MegaWeaponId, MegaWeaponRuntimeState> {
  const out = {} as Record<MegaWeaponId, MegaWeaponRuntimeState>;
  for (const id of COMBAT_TEST_WEAPON_ORDER) {
    const def = WEAPON_DEFS[id];
    out[id] = {
      charge: def.maxAmmo,
      overheated: false,
      manualVent: false,
      overheatTimer: 0,
      overheatDuration: def.reloadSec,
    };
  }
  return out;
}
