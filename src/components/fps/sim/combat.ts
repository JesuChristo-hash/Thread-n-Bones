import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import { WEAPON_DEFS, type MegaWeaponId } from '../../../data/megaWeapons';
import { FpsMegaWeaponState, type FpsCameraState } from '../../../utils/fpsRenderer';
import { stepMegaEnemiesAi, stepMegaProjectiles } from '../../../utils/megaCombat';
import {
  formatNachtRoundBadge,
  getNachtWeaponEffectiveStats,
  recordNachtHit,
  saveNachtBestRound,
} from '../../../utils/nachtMode';
import type { FpsGame, FpsSim, MegaCombat } from '../fpsGame';
import { PROMPT_KEY_DIRTY, buildLiveGeoForLayer, type LiveGeoState } from '../fpsGeo';
import { tickField } from './nachtField';
import { easeCoopEnemies, tickGuestMachines, tickRound } from './nachtRound';
import { tickGantries } from './sector07';
import { tickVault } from './sector08';
import { tickBreakers } from './sector09';
import { coolWeapon } from './weapons';

interface HealOverTimeFrame {
  c: MegaCombat;
  dt: number;
  isNacht: boolean;
}

/** Shield and health coming back. */
export function healOverTime(game: FpsGame, frame: HealOverTimeFrame) {
  const { c, dt, isNacht } = frame;

  if (isNacht) {
    c.shield = 0;
    c.maxShield = 0;
    if (c.hp > 0 && c.hp < c.maxHp) {
      if (c.hpRegenDelay > 0) {
        c.hpRegenDelay = Math.max(0, c.hpRegenDelay - dt);
        c.hpRegenerating = false;
      } else {
        c.hpRegenerating = true;
        c.hp = Math.min(c.maxHp, c.hp + dt * Math.max(30, c.maxHp * 0.28));
        if (c.hp >= c.maxHp) {
          c.hp = c.maxHp;
          c.hpRegenerating = false;
        }
      }
    } else {
      c.hpRegenDelay = 0;
      c.hpRegenerating = false;
    }
  } else if (c.hp > 0 && c.shield < c.maxShield) {
    if (c.hpRegenDelay > 0) {
      c.hpRegenDelay = Math.max(0, c.hpRegenDelay - dt);
      c.hpRegenerating = false;
    } else {
      if (!c.hpRegenerating) {
        c.hpRegenerating = true;
        try {
          ChiptuneAudio.playShieldRechargeStart?.();
        } catch {}
      }
      c.shield = Math.min(c.maxShield, c.shield + dt * 20);
      if (c.shield >= c.maxShield) {
        c.shield = c.maxShield;
        c.hpRegenerating = false;
        try {
          ChiptuneAudio.playShieldFull?.();
        } catch {}
      }
    }
  } else {
    c.hpRegenDelay = 0;
    c.hpRegenerating = false;
  }
}

interface FallOrDieFrame {
  activeGeo: LiveGeoState;
  c: MegaCombat;
  cam: FpsCameraState;
  sim: FpsSim;
}

/** No health left: down in co-op, the end in Nacht, back to the start of the sector elsewhere. */
export function fallOrDie(game: FpsGame, frame: FallOrDieFrame) {
  const {
    adsBlendRef, adsHeldRef, downedStateRef, layout, liveGeoRef, megaStoryRef, megaWeaponRef,
    nachtCoopRef, nachtGameOverRef, nachtSessionRef, nachtStatsOpenRef, seedMegaEnemiesForLayout,
    setIsAds, setNachtGameOver, setNachtStatsOpen, showWhisper, stalkerRef,
  } = game;
  const { c, cam, sim } = frame;
  let { activeGeo } = frame;

  if (c.hp <= 0) {
    if (layout.id === 'mega-nacht-test' && nachtCoopRef.current?.mode === 'COOP') {
      const ds = downedStateRef.current;
      if (!ds.downed && !ds.dead && !nachtGameOverRef.current) {
        adsHeldRef.current = false;
        adsBlendRef.current = 0;
        setIsAds(false);
        megaWeaponRef.current.ads = 0;
        ds.downed = true;
        ds.bleedTimer = 30.0;
        ds.prevWeaponId = (megaWeaponRef.current.weaponId ?? 'PISTOL') as MegaWeaponId;
        megaWeaponRef.current.weaponId = 'PISTOL';
        megaWeaponRef.current.charge = Math.max(megaWeaponRef.current.charge, 8);
        megaWeaponRef.current.equipAnim = 0.25;
        c.hp = 1;
        c.shield = 0;
        c.hpRegenDelay = 99;
        c.hpRegenerating = false;
        c.hurtFlash = 1.0;
        showWhisper('DOWNED // 30s BLEED-OUT // HOLD OUT FOR REVIVE', 3200, 'CRITICAL');
        try { ChiptuneAudio.playPlayerHurt?.(); } catch {}
      } else {
        c.hp = 1;
      }
    } else if (c.hp <= 0) {
    adsHeldRef.current = false;
    adsBlendRef.current = 0;
    setIsAds(false);
    megaWeaponRef.current.ads = 0;
    if (layout.id === 'mega-nacht-test') {
      c.hp = 0;
      c.shield = 0;
      c.hpRegenDelay = 0;
      c.hpRegenerating = false;
      c.hurtFlash = 1.0;
      const ns = nachtSessionRef.current;
      ns.wavePhase = 'GAME_OVER';
      if (ns.round > ns.bestRound) {
        ns.bestRound = ns.round;
      }
      saveNachtBestRound(ns.bestRound);
      if (!nachtGameOverRef.current) {
        nachtGameOverRef.current = true;
        nachtStatsOpenRef.current = false;
        setNachtStatsOpen(false);
        setNachtGameOver({
          round: ns.round,
          kills: ns.kills,
          headshots: ns.headshots,
          barriersRepaired: ns.barriersRepaired,
          bestRound: ns.bestRound,
          totalPointsEarned: ns.totalPointsEarned,
        });
        try { ChiptuneAudio.playNachtGameOver?.(); } catch {}
      }
    } else {
      c.hp = 100;
      c.shield = 100;
      c.hpRegenDelay = 0;
      c.hpRegenerating = false;
      c.hurtFlash = 1.0;
      let rstX = layout.start.x;
      let rstY = layout.start.y;
      if (layout.id === 'megastructure-02' && megaStoryRef.current.gvUploaded && layout.megaLayers?.['02-ALARM']) {
        const alarmGeo = buildLiveGeoForLayer(layout, '02-ALARM');
        liveGeoRef.current = alarmGeo;
        activeGeo = alarmGeo;
        sim.shiftStates = alarmGeo.shiftStates;
        sim.lastAutomapLayer = '';
        rstX = 24;
        rstY = 4;
      } else if (
        layout.id === 'megastructure-08' &&
        !megaStoryRef.current.relaysUnlocked?.['sandbox-anchor-08'] &&
        layout.megaLayers?.['08-A']
      ) {
        const cleanGeo = buildLiveGeoForLayer(layout, '08-A');
        liveGeoRef.current = cleanGeo;
        activeGeo = cleanGeo;
        sim.shiftStates = cleanGeo.shiftStates;
        sim.lastAutomapLayer = '';
      }
      const rstGroundH = activeGeo.floorH ? (activeGeo.floorH[rstY]?.[rstX] ?? 0) : 0;
      cam.x = rstX + 0.5;
      cam.y = rstY + 0.5;
      cam.eyeZ = rstGroundH + 0.5;
      sim.velX = 0;
      sim.velY = 0;
      sim.velZ = 0;
      sim.lastSafeX = cam.x;
      sim.lastSafeY = cam.y;
      sim.lastSafeZ = cam.eyeZ;
      showWhisper('SUIT INTEGRITY CRITICAL // SECTOR REBOOT', 2800, 'CRITICAL');
      seedMegaEnemiesForLayout(layout);
      if (stalkerRef.current) {
        stalkerRef.current.blackoutAlpha = 0;
      }
      c.weaponGraceTimer = 2.5;
    }
    }
  }

  return { activeGeo };
}

interface ShowCombatFrame {
  c: MegaCombat;
  cam: FpsCameraState;
  w: FpsMegaWeaponState;
}

/** Hands the numbers to the page, thirty times a second at most. */
export function showCombat(game: FpsGame, frame: ShowCombatFrame) {
  const {
    ARC_LANCE_OVERHEAT_SEC, layout, megaEnemiesRef, megaHudSyncRef, nachtSessionRef, setMegaHudCombat,
    setNachtHud,
  } = game;
  const { c, cam, w } = frame;

  if (megaHudSyncRef.current >= 0.033) {
    megaHudSyncRef.current = 0;
    let hurtRelAngle = 0;
    if (c.hurtDirAngle !== null && c.hurtDirTimer > 0.02) {
      const dAng = Math.atan2(
        Math.sin(c.hurtDirAngle - cam.angle),
        Math.cos(c.hurtDirAngle - cam.angle)
      );
      hurtRelAngle = (dAng * 180) / Math.PI;
    }
    let hostilesAlive = 0;
    const hostilesTotal = megaEnemiesRef.current.length;
    for (const en of megaEnemiesRef.current) {
      if (en.state !== 'DEAD') hostilesAlive += 1;
    }
    setMegaHudCombat({
      hp: Math.round(c.hp),
      maxHp: Math.round(c.maxHp),
      shield: Math.round(c.shield),
      weaponId: w.weaponId ?? 'ARC_LANCE',
      charge: w.charge,
      maxCharge: w.maxCharge,
      overheated: Boolean(w.overheated),
      manualVent: Boolean(w.manualVent),
      overheatTimer: Math.max(0, w.overheatTimer ?? 0),
      overheatDuration: Math.max(0.1, w.overheatDuration ?? ARC_LANCE_OVERHEAT_SEC),
      hurtFlash: c.hurtFlash,
      hitmarker: c.hitmarker,
      hpRegenerating: c.hpRegenerating,
      hpRegenDelay: c.hpRegenDelay,
      equipBoot: c.equipBoot,
      hitmarkerKill: c.hitmarkerKill,
      hitmarkerCrit: Boolean(c.hitmarkerCrit),
      crosshairBloom: c.crosshairBloom,
      hurtRelAngle,
      hurtDirAlpha: c.hurtDirTimer,
      graceTimer: Math.max(0, c.weaponGraceTimer),
      hostilesAlive,
      hostilesTotal,
    });
    if (layout.id === 'mega-nacht-test') {
      const ns = nachtSessionRef.current;
      const curWid = (w.weaponId ?? ns.weapons[ns.activeWeaponSlot] ?? 'PISTOL') as MegaWeaponId;
      const activeAmmo = ns.ammo[curWid] ?? { mag: w.charge, reserve: 0 };
      const boxLabel =
        ns.mysteryBox.phase === 'ROLLING'
          ? WEAPON_DEFS[ns.mysteryBox.displayWeapon ?? 'EDISON_GUN'].hudName
          : ns.mysteryBox.phase === 'READY'
            ? WEAPON_DEFS[ns.mysteryBox.resultWeapon ?? 'EDISON_GUN'].hudName
            : '';
      const weaponAmmos: Partial<Record<MegaWeaponId, { mag: number; reserve: number }>> = {};
      for (const k of ns.weapons) {
        const a = ns.ammo[k];
        if (a) {
          weaponAmmos[k] = {
            mag: k === curWid ? w.charge : a.mag,
            reserve: a.reserve,
          };
        }
      }
      setNachtHud({
        round: ns.round,
        roundBadge: formatNachtRoundBadge(ns.round),
        wavePhase: ns.wavePhase,
        phaseTimer: Math.max(0, ns.phaseTimer),
        isHoundWave: ns.isHoundWave,
        remaining: ns.remainingToSpawn + hostilesAlive,
        kills: ns.kills,
        headshots: ns.headshots,
        barriersRepaired: ns.barriersRepaired,
        bestRound: ns.bestRound,
        bannerText: ns.bannerText,
        bannerSub: ns.bannerSub,
        bannerTimer: ns.bannerTimer,
        bannerTone: ns.bannerTone,
        points: ns.points,
        totalPointsEarned: ns.totalPointsEarned,
        pointPopups: ns.pointPopups.map((p) => ({ ...p })),
        weapons: [...ns.weapons],
        activeWeaponSlot: ns.activeWeaponSlot,
        activeMag: w.charge,
        activeReserve: activeAmmo.reserve,
        weaponAmmos,
        doublePointsTimer: ns.doublePointsTimer,
        instaKillTimer: ns.instaKillTimer,
        nukeFlash: ns.nukeFlashTimer,
        curFloor: cam.x < 32 ? 1 : 2,
        unlockedZones: { ...ns.unlockedZones },
        mysteryBoxPhase: ns.mysteryBox.phase,
        mysteryBoxLabel: boxLabel,
        perks: { ...ns.perks },
        upgradedWeapons: { ...ns.upgradedWeapons },
        packAPunchPhase: ns.packAPunch.phase,
        radioOn: ns.radioOn,
      });
    }
  }
}

interface TickCombatFrame {
  activeGeo: LiveGeoState;
  cam: FpsCameraState;
  dt: number;
  now: number;
  sim: FpsSim;
}

/** Everything that shoots, heals, cools and bites, one step. */
export function tickCombat(game: FpsGame, frame: TickCombatFrame) {
  const {
    ARC_LANCE_MAX_CHARGE, ARC_LANCE_OVERHEAT_SEC, adsBlendRef, adsHeldRef, combatRangeActionsRef,
    downedStateRef, hasLineOfSight, layout, liveGeoRef, megaCombatRef, megaDebugFlagsRef, megaEnemiesRef,
    megaEnemyAiRef, megaHudSyncRef, megaProjectilesRef, megaStoryRef, megaWeaponRef, modalPausedRef,
    mouseFireHeldRef, nachtCoopRef, nachtGameOverRef, nachtSessionRef, rangeArmedRef,
    remoteCoopPlayersRef, sendCoopHostEvent, sendCoopIntent, setIsAds, showWhisper, simRef,
    stalkerEnabledRef, stalkerRef, tickSector02Pressure, tickSector05Siege, touchFireHeldRef,
  } = game;
  const { cam, dt, now, sim } = frame;
  let { activeGeo } = frame;

  if (layout.megastructure) {
    const c = megaCombatRef.current;
    const w = megaWeaponRef.current;
    const isNacht = layout.id === 'mega-nacht-test';
    const isRange = layout.id === 'mega-combat-test-range' || isNacht;
    const hasWeaponNow = isRange ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon;
    w.equipped = hasWeaponNow;
    if (layout.id !== 'mega-combat-test-range' && layout.id !== 'mega-nacht-test' && (w.weaponId ?? 'ARC_LANCE') !== 'ARC_LANCE') {
      w.weaponId = 'ARC_LANCE';
      w.maxCharge = ARC_LANCE_MAX_CHARGE;
      w.charge = ARC_LANCE_MAX_CHARGE;
      w.overheated = false;
      w.manualVent = false;
      w.overheatTimer = 0;
      w.overheatDuration = ARC_LANCE_OVERHEAT_SEC;
    }
    if (hasWeaponNow) {
      if ((w.equipAnim ?? 1) < 1) {
        const equipRate = isNacht && nachtSessionRef.current.perks.SERVO_LOADER ? 1.85 : 1.15;
        w.equipAnim = Math.min(1, (w.equipAnim ?? 0) + dt * equipRate);
      }
    } else {
      w.equipAnim = 0;
    }
    c.equipBoot = Math.max(0, c.equipBoot - dt);
    healOverTime(game, { c, dt, isNacht });
    const canAdsNow = hasWeaponNow && (w.equipAnim ?? 1) > 0.85 && !w.overheated && !modalPausedRef.current;
    const targetAds = canAdsNow && adsHeldRef.current ? 1 : 0;
    if (modalPausedRef.current && adsHeldRef.current) {
      adsHeldRef.current = false;
      setIsAds(false);
    } else if (!canAdsNow && adsBlendRef.current > 0.02) {
      setIsAds(false);
    } else if (targetAds === 1 && adsBlendRef.current < 0.02) {
      setIsAds(true);
    }
    const adsRate = targetAds > adsBlendRef.current ? 9.5 : 11.0;
    adsBlendRef.current += (targetAds - adsBlendRef.current) * Math.min(1, dt * adsRate);
    if (Math.abs(adsBlendRef.current - targetAds) < 0.002) adsBlendRef.current = targetAds;
    w.ads = adsBlendRef.current;
    const sAds = adsBlendRef.current * adsBlendRef.current * (3 - 2 * adsBlendRef.current);
    const sprintFovBoost = (cam.sprintBlend ?? 0) * (1 - sAds) * 0.045;
    cam.fovScale = 0.74 + sprintFovBoost + (0.48 - 0.74) * sAds;
    w.fireFlash = Math.max(0, w.fireFlash - dt * 6.8);
    w.recoil = Math.max(0, w.recoil - dt * 4.4);
    if (c.recoilPitch > 0.0002) {
      const recover = c.recoilPitch * (1 - Math.pow(0.00015, dt));
      cam.pitch = Math.max(-0.42, cam.pitch - recover);
      c.recoilPitch = Math.max(0, c.recoilPitch - recover);
    } else {
      c.recoilPitch = 0;
    }
    c.fireCooldown = Math.max(0, c.fireCooldown - dt);
    if (
      (touchFireHeldRef.current || mouseFireHeldRef.current) &&
      hasWeaponNow &&
      !modalPausedRef.current &&
      c.fireCooldown <= 0 &&
      !w.overheated &&
      (isNacht
        ? getNachtWeaponEffectiveStats(nachtSessionRef.current, w.weaponId ?? 'ARC_LANCE').isAuto
        : WEAPON_DEFS[w.weaponId ?? 'ARC_LANCE'].isAuto) &&
      w.charge >= 1
    ) {
      combatRangeActionsRef.current.fire();
    }
    c.hurtFlash = Math.max(0, c.hurtFlash - dt * 2.4);
    c.hitmarker = Math.max(0, c.hitmarker - dt * 4.2);
    c.crosshairBloom = Math.max(0, c.crosshairBloom - dt * 6.5);
    c.hurtDirTimer = Math.max(0, c.hurtDirTimer - dt * 1.25);
    coolWeapon(game, { c, dt, isNacht, w });

    if (c.weaponGraceTimer > 0) {
      c.weaponGraceTimer = Math.max(0, c.weaponGraceTimer - dt);
    }

    // Projectile simulation, impact sparks & enemy knockback
    megaProjectilesRef.current = stepMegaProjectiles({
      dt,
      cam,
      geo: liveGeoRef.current,
      combat: c,
      enemies: megaEnemiesRef.current,
      enemyAi: megaEnemyAiRef.current,
      projectiles: megaProjectilesRef.current,
      stalkerEnabled: stalkerEnabledRef.current,
      stalker: stalkerRef.current,
      showWhisper,
      wrapAround: Boolean(layout.wrapAround),
      portalSwaps: liveGeoRef.current.portalSwaps,
      activeLayerId: liveGeoRef.current.layerId,
      isNacht,
      nachtInstaKill: isNacht && nachtSessionRef.current.instaKillTimer > 0,
      onNachtEnemyHit: isNacht
        ? (ev) => {
            const remAlive = megaEnemiesRef.current.reduce(
              (cnt, en) => cnt + (en.state !== 'DEAD' && en.hp > 0 ? 1 : 0),
              0
            );
            recordNachtHit(nachtSessionRef.current, ev, remAlive);
            const cCfg = nachtCoopRef.current;
            if (cCfg && cCfg.mode === 'COOP' && !cCfg.isHost) {
              sendCoopIntent({
                type: 'HIT_ENEMY',
                enemyId: ev.enemy.id,
                damage: ev.damage,
                headshot: ev.headshot,
                senderId: cCfg.playerId,
              });
            }
          }
        : undefined,
    });

    // Enemy AI tick (dormant until player has Arc-Lance + grace window; Peaceful debug freezes AI)
    const godhoodActive = megaStoryRef.current.megaEnding === 'COMPLIANCE' || megaStoryRef.current.megaEnding === 'THIRD_PATH';
    const aiFrozen = Boolean(megaDebugFlagsRef.current.disableEnemies);
    const combatActive = (!godhoodActive || isRange) && hasWeaponNow && c.weaponGraceTimer <= 0 && !aiFrozen;
    const cCfgLoop = nachtCoopRef.current;
    const isCoopSession = Boolean(isNacht && cCfgLoop && cCfgLoop.mode === 'COOP');
    const isCoopClient = Boolean(isCoopSession && !cCfgLoop!.isHost);
    easeCoopEnemies(game, { cCfgLoop, cam, dt, isCoopClient, isNacht });
    // Client-side Pack-a-Punch forge tick
    tickGuestMachines(game, { dt, isCoopClient, isNacht });
    tickRound(game, { cCfgLoop, cam, combatActive, dt, isCoopClient, isCoopSession, isNacht, sim });
    const aiStepRes = isCoopClient
      ? { dirtyPrompt: false }
      : stepMegaEnemiesAi({
      dt,
      cam,
      geo: liveGeoRef.current,
      combat: c,
      enemies: megaEnemiesRef.current,
      enemyAi: megaEnemyAiRef.current,
      projectiles: megaProjectilesRef.current,
      isNacht,
      nachtSession: nachtSessionRef.current,
      combatActive,
      aiFrozen,
      hasLineOfSight,
      wrapAround: Boolean(layout.wrapAround),
      portalSwaps: liveGeoRef.current.portalSwaps,
      activeLayerId: liveGeoRef.current.layerId,
          coopTargets: isCoopSession
            ? Array.from(remoteCoopPlayersRef.current.values()).map((rp) => ({
                id: rp.id,
                x: rp.x,
                y: rp.y,
                downed: rp.downed,
              }))
            : undefined,
          localDowned: nachtGameOverRef.current || downedStateRef.current.downed || downedStateRef.current.dead,
          onRemotePlayerHit: isCoopSession
            ? (targetId, damage, fromX, fromY) => {
                sendCoopHostEvent({ type: 'PLAYER_HIT', targetId, damage, fromX, fromY });
              }
            : undefined,
        });
    if (aiStepRes.dirtyPrompt) simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
    tickSector02Pressure(dt, aiFrozen);
    tickSector05Siege(dt, aiFrozen);
    tickGantries(game, { aiFrozen, dt, now });

    // Sector 08 // Live 127.0.0.1 North Causeway Loopback + 3-Anchor Overload Holdout
    tickVault(game, { activeGeo, aiFrozen, c, cam, dt, sim });

    // Sector 09 // Silent Optical Core live clock & physical relay destruction watcher
    tickBreakers(game, { dt });

    // Step 4: Melee, Frag Grenades, Downed Bleed-Out & Revive
    tickField(game, { c, cam, dt, now });

    // Emergency sector reboot (or Nacht Game Over) at 0% Vitality
    ({ activeGeo } = fallOrDie(game, { activeGeo, c, cam, sim }));

    // Throttled HUD sync (~30Hz)
    megaHudSyncRef.current += dt;
    showCombat(game, { c, cam, w });

    if (c.stalkerStunTimer > 0) {
      c.stalkerStunTimer = Math.max(0, c.stalkerStunTimer - dt);
    }
    if (c.stalkerStunImmuneTimer > 0) {
      c.stalkerStunImmuneTimer = Math.max(0, c.stalkerStunImmuneTimer - dt);
    }
  }

  return { activeGeo };
}

interface SurviveTerminalFrame {
  activeGeo: LiveGeoState;
  cam: FpsCameraState;
  dt: number;
  sim: FpsSim;
}

/** The world goes on while a live terminal is open. */
export function surviveTerminal(game: FpsGame, frame: SurviveTerminalFrame) {
  const {
    ARC_LANCE_OVERHEAT_SEC, adsBlendRef, adsHeldRef, hasLineOfSight, layout, liveGeoRef,
    liveTerminalCombatRef, megaCombatRef, megaDebugFlagsRef, megaEnemiesRef, megaEnemyAiRef,
    megaHudSyncRef, megaProjectilesRef, megaStoryRef, megaWeaponRef, nachtSessionRef,
    seedMegaEnemiesForLayout, setActiveTerminal, setIsAds, setMegaHudCombat, showWhisper, stalkerRef,
    tickSector02Pressure, tickSector05Siege, wantResumeLockRef,
  } = game;
  const { cam, dt, sim } = frame;
  let { activeGeo } = frame;

  if (liveTerminalCombatRef.current && !sim.exited && layout.megastructure) {
    const c = megaCombatRef.current;
    const w = megaWeaponRef.current;
    const hasWeaponNow = megaStoryRef.current.hasMegaWeapon;
    const vitalBefore = c.hp + c.shield;

    c.hurtFlash = Math.max(0, c.hurtFlash - dt * 2.4);
    c.hitmarker = Math.max(0, c.hitmarker - dt * 4.2);
    c.hurtDirTimer = Math.max(0, c.hurtDirTimer - dt * 1.25);

    if (w.overheated) {
      c.rechargeAcc = 0;
      c.rechargeDelay = 0;
      w.overheatTimer = Math.max(0, (w.overheatTimer ?? 0) - dt);
      if (w.overheatTimer <= 0) {
        w.overheated = false;
        w.manualVent = false;
        w.overheatTimer = 0;
        w.charge = w.maxCharge;
        try { ChiptuneAudio.playArcLanceCoolComplete?.(w.weaponId === 'PISTOL' ? 1.38 : 1.0); } catch {}
      }
    } else {
      c.rechargeAcc = 0;
      c.rechargeDelay = 0;
    }

    const inS04Abyss = layout.id === 'megastructure-04' && liveGeoRef.current.layerId === '04-ABYSS';
    megaProjectilesRef.current = stepMegaProjectiles({
      dt,
      cam,
      geo: liveGeoRef.current,
      combat: c,
      enemies: inS04Abyss ? [] : megaEnemiesRef.current,
      enemyAi: megaEnemyAiRef.current,
      projectiles: megaProjectilesRef.current,
      stalkerEnabled: false,
      stalker: stalkerRef.current,
      showWhisper,
      wrapAround: Boolean(layout.wrapAround),
      portalSwaps: liveGeoRef.current.portalSwaps,
      activeLayerId: liveGeoRef.current.layerId,
    });

    const aiFrozen = Boolean(megaDebugFlagsRef.current.disableEnemies);
    const combatActive = hasWeaponNow && !aiFrozen;
    if (!inS04Abyss) {
      stepMegaEnemiesAi({
        dt,
        cam,
        geo: liveGeoRef.current,
        combat: c,
        enemies: megaEnemiesRef.current,
        enemyAi: megaEnemyAiRef.current,
        projectiles: megaProjectilesRef.current,
        isNacht: false,
        nachtSession: nachtSessionRef.current,
        combatActive,
        aiFrozen,
        hasLineOfSight,
        wrapAround: Boolean(layout.wrapAround),
        portalSwaps: liveGeoRef.current.portalSwaps,
        activeLayerId: liveGeoRef.current.layerId,
      });
    }

    tickSector02Pressure(dt, aiFrozen);
    tickSector05Siege(dt, aiFrozen);

    // Auto-eject from Uplink console on incoming damage so the player can fight back
    if (c.hp > 0 && c.hp + c.shield < vitalBefore - 0.01) {
      setActiveTerminal(null);
      wantResumeLockRef.current = true;
      try { ChiptuneAudio.playTerminalBeep?.('close'); } catch {}
      showWhisper('UPLINK INTERRUPTED // INCOMING FIRE — PROGRESS SAVED', 2800, 'CRITICAL');
    }

    // Emergency sector reboot at 0% Vitality
    if (c.hp <= 0) {
      setActiveTerminal(null);
      adsHeldRef.current = false;
      adsBlendRef.current = 0;
      setIsAds(false);
      megaWeaponRef.current.ads = 0;
      c.hp = 100;
      c.shield = 100;
      c.hpRegenDelay = 0;
      c.hpRegenerating = false;
      c.hurtFlash = 1.0;
      let rstX = layout.start.x;
      let rstY = layout.start.y;
      if (layout.id === 'megastructure-02' && megaStoryRef.current.gvUploaded && layout.megaLayers?.['02-ALARM']) {
        const alarmGeo = buildLiveGeoForLayer(layout, '02-ALARM');
        liveGeoRef.current = alarmGeo;
        activeGeo = alarmGeo;
        sim.shiftStates = alarmGeo.shiftStates;
        sim.lastAutomapLayer = '';
        rstX = 24;
        rstY = 4;
      } else if (
        layout.id === 'megastructure-08' &&
        !megaStoryRef.current.relaysUnlocked?.['sandbox-anchor-08'] &&
        layout.megaLayers?.['08-A']
      ) {
        const cleanGeo = buildLiveGeoForLayer(layout, '08-A');
        liveGeoRef.current = cleanGeo;
        activeGeo = cleanGeo;
        sim.shiftStates = cleanGeo.shiftStates;
        sim.lastAutomapLayer = '';
      }
      const rstGroundH = activeGeo.floorH ? (activeGeo.floorH[rstY]?.[rstX] ?? 0) : 0;
      cam.x = rstX + 0.5;
      cam.y = rstY + 0.5;
      cam.eyeZ = rstGroundH + 0.5;
      sim.velX = 0;
      sim.velY = 0;
      sim.velZ = 0;
      sim.lastSafeX = cam.x;
      sim.lastSafeY = cam.y;
      sim.lastSafeZ = cam.eyeZ;
      showWhisper('SUIT INTEGRITY CRITICAL // SECTOR REBOOT', 2800, 'CRITICAL');
      seedMegaEnemiesForLayout(layout);
      c.weaponGraceTimer = 2.5;
    }

    // Throttled HUD sync while wired into live terminal
    megaHudSyncRef.current += dt;
    if (megaHudSyncRef.current >= 0.033) {
      megaHudSyncRef.current = 0;
      let hostilesAlive = 0;
      const hostilesTotal = megaEnemiesRef.current.length;
      for (const en of megaEnemiesRef.current) {
        if (en.state !== 'DEAD') hostilesAlive += 1;
      }
      setMegaHudCombat((prev) => ({
        ...prev,
        hp: Math.round(c.hp),
        maxHp: Math.round(c.maxHp),
        shield: Math.round(c.shield),
        charge: w.charge,
        maxCharge: w.maxCharge,
        overheated: Boolean(w.overheated),
        manualVent: Boolean(w.manualVent),
        overheatTimer: Math.max(0, w.overheatTimer ?? 0),
        overheatDuration: Math.max(0.1, w.overheatDuration ?? ARC_LANCE_OVERHEAT_SEC),
        hurtFlash: c.hurtFlash,
        hostilesAlive,
        hostilesTotal,
      }));
    }
  }

  return { activeGeo };
}
