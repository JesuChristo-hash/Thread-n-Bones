import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import { WEAPON_DEFS, type MegaWeaponId } from '../../../data/megaWeapons';
import { FpsMegaWeaponState } from '../../../utils/fpsRenderer';
import { filterSameLayerPortals, intersectSameLayerPortalSegment } from '../../../utils/megaCombat';
import { NACHT_WEAPON_STATS, getNachtWeaponDisplayName, getNachtWeaponEffectiveStats } from '../../../utils/nachtMode';
import type { FpsGame, MegaCombat } from '../fpsGame';

/** One shot, or the click of an empty one. */
export function fireWeapon(game: FpsGame) {
  const {
    ARC_LANCE_CONVERGE_RANGE, adsBlendRef, camRef, layoutRef, liveGeoRef, megaCombatRef,
    megaProjectilesRef, megaStoryRef, megaWeaponRef, nachtSessionRef, rangeArmedRef, s06SurveyorRef,
    showWhisper, simRef,
  } = game;

  if (!layoutRef.current.megastructure) return;
  const isNachtMode = layoutRef.current.id === 'mega-nacht-test';
  const isRange = layoutRef.current.id === 'mega-combat-test-range' || isNachtMode;
  if (!(isRange ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon)) return;
  const c = megaCombatRef.current;
  const w = megaWeaponRef.current;
  if ((w.equipAnim ?? 1) < 0.82) return;
  if (c.fireCooldown > 0) return;
  if (w.overheated || w.charge < 1) {
    c.fireCooldown = 0.22;
    w.recoil = Math.max(w.recoil, 0.14);
    const dryWid = (w.weaponId ?? 'ARC_LANCE') as MegaWeaponId;
    try {
      ChiptuneAudio.playArcLanceDryFire?.(WEAPON_DEFS[dryWid].dryFirePitch);
    } catch {}
    if (w.overheated) {
      const rem = Math.max(0.1, w.overheatTimer ?? 0).toFixed(1);
      showWhisper(
        w.manualVent
          ? `${isNachtMode || !WEAPON_DEFS[dryWid].usesOverheat ? 'RELOADING' : 'CAPACITOR VENTING'} // (${rem}s)`
          : `${WEAPON_DEFS[dryWid].hudName} OVERHEATED // COOLING (${rem}s)`,
        900,
        w.manualVent ? 'DEFAULT' : 'CRITICAL'
      );
    } else if (isNachtMode) {
      const remRes = nachtSessionRef.current.ammo[dryWid]?.reserve ?? 0;
      showWhisper(
        remRes > 0 ? '[R] RELOAD' : 'OUT OF AMMO // BUY AMMO OR FIND MAX AMMO',
        1300,
        remRes > 0 ? 'DEFAULT' : 'CRITICAL'
      );
    }
    return;
  }

  const wid: MegaWeaponId = w.weaponId ?? 'ARC_LANCE';
  if (isNachtMode) {
    const nPap = nachtSessionRef.current.packAPunch;
    if (nPap.phase !== 'IDLE' && nPap.weaponId === wid) {
      return;
    }
  }
  const def = WEAPON_DEFS[wid];
  const nEff = isNachtMode ? getNachtWeaponEffectiveStats(nachtSessionRef.current, wid) : null;
  w.charge = Math.max(0, w.charge - 1);
  if (isNachtMode) {
    const ammoEntry = nachtSessionRef.current.ammo[wid];
    if (ammoEntry) ammoEntry.mag = w.charge;
  }
  w.fireFlash = 1.0;
  w.recoil = def.recoil;
  c.fireCooldown = nEff ? nEff.fireCd : def.fireCd;
  c.crosshairBloom = Math.min(1, c.crosshairBloom + def.bloom);
  c.rechargeAcc = 0;
  c.rechargeDelay = 0;
  try {
    if (wid === 'PISTOL') ChiptuneAudio.playPistolFire?.();
    else if (wid === 'VOLT_STRIKER') ChiptuneAudio.playVoltStrikerFire?.();
    else if (wid === 'RAIL_MAGNUM') ChiptuneAudio.playRailMagnumFire?.();
    else if (wid === 'DEFRAGMENTER') ChiptuneAudio.playDefragmenterFire?.();
    else if (wid === 'EDISON_GUN') ChiptuneAudio.playEdisonGunFire?.();
    else ChiptuneAudio.playArcLanceFire?.();
    if (nEff?.upgraded) ChiptuneAudio.playPackAPunchShotLayer?.();
  } catch {}
  if (layoutRef.current.id === 'megastructure-06') {
    const svShot = s06SurveyorRef.current;
    svShot.noiseX = camRef.current.x;
    svShot.noiseY = camRef.current.y;
    svShot.noisePriority = 2;
  }

  if (w.charge === 0) {
    if (isNachtMode) {
      const reloadSec = nEff ? nEff.reloadSec : NACHT_WEAPON_STATS[wid].reloadSec;
      const dispName = getNachtWeaponDisplayName(nachtSessionRef.current, wid);
      const remRes = nachtSessionRef.current.ammo[wid]?.reserve ?? 0;
      if (remRes > 0) {
        w.overheated = true;
        w.manualVent = !def.usesOverheat;
        w.overheatDuration = reloadSec;
        w.overheatTimer = reloadSec;
        try {
          ChiptuneAudio.playArcLanceOverheat?.(def.reloadPitch, 0.96);
        } catch {}
        if (!def.usesOverheat) {
          showWhisper(`${dispName} // RELOADING (${reloadSec.toFixed(1)}s)`, 1300, 'DEFAULT');
        } else {
          showWhisper(`${dispName} // THERMAL OVERLOAD (${reloadSec.toFixed(1)}s)`, 2000, 'CRITICAL');
        }
      } else {
        w.overheated = false;
        w.manualVent = false;
        w.overheatTimer = 0;
        showWhisper(`${dispName} // OUT OF AMMO`, 1500, 'CRITICAL');
      }
    } else {
      w.overheated = true;
      if (!def.usesOverheat) {
        w.manualVent = true;
        w.overheatDuration = def.reloadSec;
        w.overheatTimer = def.reloadSec;
        try {
          ChiptuneAudio.playArcLanceOverheat?.(def.reloadPitch, 0.96);
        } catch {}
        showWhisper(`${def.hudName} // RELOADING (${def.reloadSec.toFixed(1)}s)`, 1300, 'DEFAULT');
      } else {
        w.manualVent = false;
        w.overheatDuration = def.reloadSec;
        w.overheatTimer = def.reloadSec;
        try {
          ChiptuneAudio.playArcLanceOverheat?.(def.reloadPitch, 0.96);
        } catch {}
        showWhisper(`${def.hudName} // THERMAL OVERLOAD (${def.reloadSec.toFixed(1)}s)`, 2400, 'CRITICAL');
      }
    }
  }

  const cam = camRef.current;
  const aimPitch = cam.pitch;
  const kickPitch = adsBlendRef.current > 0.45 ? def.kickPitchAds : def.kickPitchHip;
  cam.pitch = Math.min(0.42, cam.pitch + kickPitch);
  c.recoilPitch = Math.min(0.11, c.recoilPitch + kickPitch);

  const dirX = Math.cos(cam.angle);
  const dirY = Math.sin(cam.angle);
  simRef.current.velX -= dirX * def.pushBack;
  simRef.current.velY -= dirY * def.pushBack;

  const eyeZ = cam.eyeZ ?? 0.5;
  const rightX = -dirY;
  const rightY = dirX;
  const curGrid = liveGeoRef.current.grid;
  const mwG = curGrid[0]?.length || 32;
  const mhG = curGrid.length || 32;

  let spawnDist = 0.72;
  for (let s = 1; s <= 4; s++) {
    const testD = (0.72 * s) / 4;
    const frac = testD / 0.72;
    const testX = cam.x + dirX * testD + rightX * (0.072 * frac);
    const testY = cam.y + dirY * testD + rightY * (0.072 * frac);
    const tgx = Math.floor(testX);
    const tgy = Math.floor(testY);
    const blocked =
      tgx < 0 || tgy < 0 || tgx >= mwG || tgy >= mhG || ((curGrid[tgy]?.[tgx] ?? 1) !== 0 && (curGrid[tgy]?.[tgx] ?? 1) !== 3);
    if (blocked) {
      spawnDist = Math.max(0.18, testD - 0.16);
      break;
    }
  }
  const dRatio = spawnDist / 0.72;
  let sx = cam.x + dirX * spawnDist + rightX * (0.072 * dRatio);
  let sy = cam.y + dirY * spawnDist + rightY * (0.072 * dRatio);
  let sz = eyeZ + aimPitch * spawnDist - 0.048 * dRatio;
  const sameLayerPortals = filterSameLayerPortals(
    liveGeoRef.current.portalSwaps,
    liveGeoRef.current.layerId
  );
  let spawnPortalCd = 0;
  if (sameLayerPortals.length > 0) {
    const spawnCross = intersectSameLayerPortalSegment(
      cam.x,
      cam.y,
      eyeZ,
      sx,
      sy,
      sz,
      sameLayerPortals,
      0.015
    );
    if (spawnCross.crossed) {
      const remFrac = 1 - spawnCross.t;
      sx = spawnCross.exitX + (sx - cam.x) * remFrac;
      sy = spawnCross.exitY + (sy - cam.y) * remFrac;
      sz = (spawnCross.exitZ ?? sz) + (sz - eyeZ) * remFrac;
      spawnPortalCd = 0.08;
    }
  }
  const range = ARC_LANCE_CONVERGE_RANGE;
  const projDamage = nEff ? nEff.damage : def.damage;
  const spread = adsBlendRef.current > 0.45 ? def.spreadAds : def.spreadHip;
  for (let pIdx = 0; pIdx < def.pellets; pIdx++) {
    const yawOff = spread > 0 ? (Math.random() - 0.5) * 2 * spread : 0;
    const pitchOff = spread > 0 ? (Math.random() - 0.5) * 1.4 * spread : 0;
    const pAng = cam.angle + yawOff;
    const tx = cam.x + Math.cos(pAng) * range;
    const ty = cam.y + Math.sin(pAng) * range;
    const tz = eyeZ + (aimPitch + pitchOff) * range;
    const hLen = Math.hypot(tx - cam.x, ty - cam.y) || 1;
    megaProjectilesRef.current.push({
      id: `p-${performance.now()}-${pIdx}-${Math.random()}`,
      owner: 'PLAYER',
      kind: def.projectileKind,
      damage: projDamage,
      x: sx,
      y: sy,
      z: sz,
      vx: ((tx - cam.x) / hLen) * def.projectileSpeed,
      vy: ((ty - cam.y) / hLen) * def.projectileSpeed,
      vz: ((tz - eyeZ) / hLen) * def.projectileSpeed,
      life: def.projectileLife,
      ...(spawnPortalCd > 0 ? { portalCd: spawnPortalCd } : {}),
      ...(nEff?.upgraded ? { upgraded: true } : {}),
    });
  }
}

/** Vents or reloads by hand. */
export function ventWeapon(game: FpsGame) {
  const {
    layoutRef, megaCombatRef, megaStoryRef, megaWeaponRef, nachtSessionRef, rangeArmedRef, setIsAds,
    showWhisper,
  } = game;

  if (!layoutRef.current.megastructure) return;
  const isNachtMode = layoutRef.current.id === 'mega-nacht-test';
  const isRange = layoutRef.current.id === 'mega-combat-test-range' || isNachtMode;
  if (!(isRange ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon)) return;
  const c = megaCombatRef.current;
  const w = megaWeaponRef.current;
  if ((w.equipAnim ?? 1) < 0.82) return;
  if (w.overheated || w.charge >= w.maxCharge) return;
  const wid = (w.weaponId ?? 'ARC_LANCE') as MegaWeaponId;
  const def = WEAPON_DEFS[wid];
  if (isNachtMode) {
    const ns = nachtSessionRef.current;
    if (ns.packAPunch.phase !== 'IDLE' && ns.packAPunch.weaponId === wid) return;
    const nEff = getNachtWeaponEffectiveStats(ns, wid);
    const dispName = getNachtWeaponDisplayName(ns, wid);
    const remRes = ns.ammo[wid]?.reserve ?? 0;
    if (remRes <= 0) {
      try {
        ChiptuneAudio.playArcLanceDryFire?.(def.dryFirePitch);
      } catch {}
      showWhisper(`${dispName} // NO RESERVE AMMO`, 1200, 'CRITICAL');
      return;
    }
    const ventDur = nEff.reloadSec;
    w.overheated = true;
    w.manualVent = true;
    w.overheatDuration = ventDur;
    w.overheatTimer = ventDur;
    w.recoil = Math.max(w.recoil, 0.22);
    c.rechargeAcc = 0;
    c.rechargeDelay = 0;
    setIsAds(false);
    try {
      ChiptuneAudio.playArcLanceVent?.(def.reloadPitch, 0.95);
    } catch {}
    showWhisper(`${dispName} // RELOADING (${ventDur.toFixed(1)}s)`, 1300, 'DEFAULT');
    return;
  }
  const missingFrac = (w.maxCharge - w.charge) / Math.max(1, w.maxCharge);
  const ventDur = !def.usesOverheat ? def.reloadSec : +(0.45 + 0.85 * missingFrac).toFixed(2);
  w.overheated = true;
  w.manualVent = true;
  w.overheatDuration = ventDur;
  w.overheatTimer = ventDur;
  w.recoil = Math.max(w.recoil, 0.22);
  c.rechargeAcc = 0;
  c.rechargeDelay = 0;
  setIsAds(false);
  try {
    ChiptuneAudio.playArcLanceVent?.(def.reloadPitch, 0.95);
  } catch {}
  showWhisper(
    !def.usesOverheat
      ? `${def.hudName} // RELOADING (${ventDur.toFixed(1)}s)`
      : `ACTIVE VENT // PURGING CAPACITOR (${ventDur.toFixed(1)}s)`,
    1300,
    'DEFAULT'
  );
}

/** Changes weapon. */
export function switchWeapon(game: FpsGame, targetId: MegaWeaponId) {
  const {
    adsBlendRef, layoutRef, megaLoadoutRef, megaWeaponRef, nachtSessionRef, rangeArmedRef, setIsAds,
    showWhisper, syncNachtWeaponToRef,
  } = game;

  const lid = layoutRef.current.id;
  if (lid !== 'mega-combat-test-range' && lid !== 'mega-nacht-test') return;
  if (!rangeArmedRef.current) return;
  const w = megaWeaponRef.current;
  if (lid === 'mega-nacht-test') {
    const ns = nachtSessionRef.current;
    const targetSlot = ns.weapons.indexOf(targetId);
    if (targetSlot < 0) return;
    if (ns.packAPunch.phase !== 'IDLE' && ns.packAPunch.weaponId === targetId) {
      showWhisper('WEAPON IN OVERCLOCK FORGE', 1000, 'CRITICAL');
      return;
    }
    const curId: MegaWeaponId = (w.weaponId ?? ns.weapons[ns.activeWeaponSlot] ?? 'PISTOL') as MegaWeaponId;
    if (curId === targetId && ns.activeWeaponSlot === targetSlot) return;
    const curAmmo = ns.ammo[curId];
    if (curAmmo) curAmmo.mag = Math.max(0, w.charge);
    ns.activeWeaponSlot = targetSlot;
    syncNachtWeaponToRef(ns, { equipAnimVal: 0.28 });
    adsBlendRef.current = 0;
    setIsAds(false);
    const nextDef = WEAPON_DEFS[targetId];
    try {
      ChiptuneAudio.playWeaponSwitch?.(nextDef.switchPitch);
    } catch {}
    showWhisper(`EQUIPPED // ${getNachtWeaponDisplayName(ns, targetId)}`, 1100, 'DEFAULT');
    return;
  }
  const curId: MegaWeaponId = w.weaponId ?? 'ARC_LANCE';
  if (curId === targetId) return;
  const curDef = WEAPON_DEFS[curId];
  megaLoadoutRef.current[curId] = {
    charge: w.charge,
    overheated: Boolean(w.overheated),
    manualVent: Boolean(w.manualVent),
    overheatTimer: Math.max(0, w.overheatTimer ?? 0),
    overheatDuration: Math.max(0.1, w.overheatDuration ?? curDef.reloadSec),
  };
  const nextDef = WEAPON_DEFS[targetId];
  const next = megaLoadoutRef.current[targetId];
  w.weaponId = targetId;
  w.maxCharge = nextDef.maxAmmo;
  w.charge = Math.min(w.maxCharge, next.charge);
  w.overheated = next.overheated;
  w.manualVent = next.manualVent;
  w.overheatTimer = next.overheatTimer;
  w.overheatDuration = next.overheatDuration;
  w.fireFlash = 0;
  w.recoil = 0;
  w.equipAnim = 0.28;
  adsBlendRef.current = 0;
  setIsAds(false);
  try { ChiptuneAudio.playWeaponSwitch?.(nextDef.switchPitch); } catch {}
  showWhisper(`EQUIPPED // ${nextDef.equipLabel}`, 1100, 'DEFAULT');
}

interface CoolWeaponFrame {
  c: MegaCombat;
  dt: number;
  isNacht: boolean;
  w: FpsMegaWeaponState;
}

/** Venting, reloading and the slow charge back. */
export function coolWeapon(game: FpsGame, frame: CoolWeaponFrame) {
  const { nachtSessionRef, showWhisper } = game;
  const { c, dt, isNacht, w } = frame;

  if (w.overheated) {
    c.rechargeAcc = 0;
    c.rechargeDelay = 0;
    w.overheatTimer = Math.max(0, (w.overheatTimer ?? 0) - dt);
    if (w.overheatTimer <= 0) {
      const wasManual = Boolean(w.manualVent);
      w.overheated = false;
      w.manualVent = false;
      w.overheatTimer = 0;
      const doneWid = (w.weaponId ?? 'ARC_LANCE') as MegaWeaponId;
      const doneDef = WEAPON_DEFS[doneWid];
      if (isNacht) {
        const ns = nachtSessionRef.current;
        const ammoState = ns.ammo[doneWid];
        if (ammoState) {
          const needed = Math.max(0, w.maxCharge - w.charge);
          const take = Math.min(needed, ammoState.reserve);
          w.charge += take;
          ammoState.reserve -= take;
          ammoState.mag = w.charge;
        } else {
          w.charge = w.maxCharge;
        }
        w.recoil = Math.max(w.recoil, 0.18);
        try {
          ChiptuneAudio.playArcLanceCoolComplete?.(doneDef.reloadPitch);
        } catch {}
        const disp = getNachtWeaponDisplayName(ns, doneWid);
        showWhisper(
          !doneDef.usesOverheat
            ? `${disp} // MAGAZINE LOADED`
            : wasManual
              ? `${disp} // CAPACITOR PURGED`
              : `${disp} // COOLED & READY`,
          1200,
          'DEFAULT'
        );
      } else {
        w.charge = w.maxCharge;
        w.recoil = Math.max(w.recoil, 0.20);
        try {
          ChiptuneAudio.playArcLanceCoolComplete?.(doneDef.reloadPitch);
        } catch {}
        showWhisper(
          !doneDef.usesOverheat
            ? `${doneDef.hudName} // MAGAZINE LOADED`
            : wasManual
              ? 'CAPACITOR PURGED // FULL CHARGE'
              : 'ARC-LANCE COOLED // CAPACITOR READY',
          1400,
          'DEFAULT'
        );
      }
    }
  } else {
    c.rechargeAcc = 0;
    c.rechargeDelay = 0;
  }
}
