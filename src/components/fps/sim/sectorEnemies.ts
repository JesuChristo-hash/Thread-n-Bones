import type { DungeonLayout } from '../../../data/dungeonLayouts';
import { setWardStage } from '../../../data/megaLooks';
import { FpsMegaEnemy } from '../../../utils/fpsRenderer';
import { buildMegaSectorEnemies, createMegaEnemyAiMap } from '../../../utils/megaCombat';
import { NACHT_WEAPON_STATS, createEmptyNachtSession, formatNachtRoundBadge, seedNachtSession } from '../../../utils/nachtMode';
import type { FpsGame } from '../fpsGame';
import { buildLiveGeoForLayer } from '../fpsGeo';

/** Who stands in a sector when it is entered, and the state its set pieces start from. */
export function seedSectorEnemies(game: FpsGame, ly: DungeonLayout) {
  const {
    ARC_LANCE_MAX_CHARGE, ARC_LANCE_OVERHEAT_SEC, liveGeoRef, medStationUsesRef, megaCombatRef,
    megaEnemiesRef, megaEnemyAiRef, megaProjectilesRef, megaStoryRef, megaWeaponRef, nachtGameOverRef,
    nachtSessionRef, resetUplinkGame, s05SiegeRef, s06AmberRef, s06SurveyorRef, s07ErrPopupsRef,
    s07GantryRef, s08AnchorKilledRef, s08BreachTimerRef, s08BreachedRef, s08PendingBreachRef,
    s08VaultRef, s09BreakerTrippedRef, s09ConfirmExtractRef, s09RelayStateRef, setMegaHudCombat,
    setNachtGameOver, setNachtHud, setS05HudState, setS06AmberFlood, setS07ErrPopups, setS07HudState,
    setS08AnchorKilled, setS08Breached, setS08HudState, setS09BreakerTripped, setS09LiveClock,
    setS09LocalClock, setS09RelaysAlive, simRef, stalkerRef, syncNachtWeaponToRef,
  } = game;

  resetUplinkGame();
  medStationUsesRef.current = {};
  if (!ly.megastructure) {
    megaEnemiesRef.current = [];
    nachtSessionRef.current = createEmptyNachtSession();
    nachtGameOverRef.current = false;
    setNachtGameOver(null);
    megaEnemyAiRef.current = {};
    return;
  }
  let list: FpsMegaEnemy[] = [];
  if (ly.id === 'mega-nacht-test') {
    const seeded = seedNachtSession(liveGeoRef.current, ly.nachtMapId ?? 'OUTPOST_NACHT');
    nachtSessionRef.current = seeded.session;
    list = seeded.enemies;
    nachtGameOverRef.current = false;
    setNachtGameOver(null);
    setNachtHud({
      round: seeded.session.round,
      roundBadge: formatNachtRoundBadge(seeded.session.round),
      wavePhase: seeded.session.wavePhase,
      phaseTimer: seeded.session.phaseTimer,
      isHoundWave: seeded.session.isHoundWave,
      remaining: seeded.session.remainingToSpawn,
      kills: seeded.session.kills,
      headshots: seeded.session.headshots,
      barriersRepaired: seeded.session.barriersRepaired,
      bestRound: seeded.session.bestRound,
      bannerText: seeded.session.bannerText,
      bannerSub: seeded.session.bannerSub,
      bannerTimer: seeded.session.bannerTimer,
      bannerTone: seeded.session.bannerTone,
      points: seeded.session.points,
      totalPointsEarned: seeded.session.totalPointsEarned,
      pointPopups: [],
      weapons: [...seeded.session.weapons],
      activeWeaponSlot: seeded.session.activeWeaponSlot,
      activeMag: NACHT_WEAPON_STATS.PISTOL.magSize,
      activeReserve: 30,
      weaponAmmos: {
        PISTOL: {
          mag: NACHT_WEAPON_STATS.PISTOL.magSize,
          reserve: 30,
        },
      },
      doublePointsTimer: 0,
      instaKillTimer: 0,
      nukeFlash: 0,
      curFloor: 1,
      unlockedZones: { ...seeded.session.unlockedZones },
      mysteryBoxPhase: 'IDLE',
      mysteryBoxLabel: '',
      perks: { ...seeded.session.perks },
      upgradedWeapons: { ...seeded.session.upgradedWeapons },
      packAPunchPhase: seeded.session.packAPunch.phase,
      radioOn: seeded.session.radioOn,
    });
  } else {
    nachtSessionRef.current = createEmptyNachtSession();
    nachtGameOverRef.current = false;
    setNachtGameOver(null);
    list = buildMegaSectorEnemies(ly);
  }
  megaEnemiesRef.current = list;
  megaEnemyAiRef.current = createMegaEnemyAiMap(list);
  megaProjectilesRef.current = [];
  if (ly.id === 'megastructure-05') {
    setWardStage(ly, 'CLINICAL');
    s05SiegeRef.current = {
      lockedIn: false,
      rising: false,
      riseT: 0,
      riseLocked: false,
      stage: 0,
      shielded: false,
      destroying: false,
      destroyT: 0,
      destroySparkCd: 0,
      destroyBlastDone: false,
      breached: false,
      hatchTriggered: false,
      alarmTimer: 0,
      shockCd: 0.75,
      shockCharge: 0,
      waveActive: false,
      waveRadius: 0,
      waveHitPlayer: false,
      firstWaveEmitted: false,
      gvIntroPlayed: false,
      gvIntroDelay: -1,
      pushVx: 0,
      pushVy: 0,
      pushTimer: 0,
      endlessCd: 4.0,
      endlessSerial: 0,
      lastHudKey: '',
    };
    setS05HudState(null);
    const geo = liveGeoRef.current;
    if (geo && geo.grid && geo.floorH) {
      for (let x = 15; x <= 17; x++) {
        if (geo.grid[24]) geo.grid[24][x] = 0;
      }
      for (let y = 15; y <= 17; y++) {
        if (geo.grid[y]) {
          geo.grid[y][5] = 1;
          geo.grid[y][26] = 1;
        }
        for (let x = 15; x <= 17; x++) {
          if (geo.floorH[y]) geo.floorH[y][x] = -2.55;
        }
      }
      geo.bulkheads = [];
      simRef.current.lastAutomapLayer = '';
    }
  } else {
    setS05HudState(null);
  }
  if (ly.id === 'megastructure-07') {
    const s07Done = Boolean(megaStoryRef.current.relaysUnlocked?.['bridge-07-final']);
    s07GantryRef.current = s07Done
      ? {
          b1State: 'LIT',
          b2State: 'LIT',
          b3State: 'LIT',
          b1Timer: 13.4,
          b2Timer: 14.4,
          b3Timer: 6.8,
          b1Segs: 8,
          b2Segs: 9,
          b3Segs: 13,
          w3Spawned: true,
          w3Cleared: true,
          handshakePct: 99.4,
          errTick: 0,
        }
      : {
          b1State: 'RETRACTED',
          b2State: 'RETRACTED',
          b3State: 'RETRACTED',
          b1Timer: 0,
          b2Timer: 0,
          b3Timer: 0,
          b1Segs: 0,
          b2Segs: 0,
          b3Segs: 0,
          w3Spawned: false,
          w3Cleared: false,
          handshakePct: 90.8,
          errTick: 0,
        };
    const geo7Rst = liveGeoRef.current;
    if (geo7Rst.layerId === '07-A' && geo7Rst.floorH) {
      const b1H = s07Done ? 0.05 : -12.0;
      const b2H = s07Done ? 0.06 : -12.0;
      const b3H = s07Done ? 0.05 : -12.0;
      const lockTile = s07Done ? 14 : 13;
      for (let y = 32; y <= 34; y++) for (let x = 20; x <= 27; x++) if (geo7Rst.floorH[y]) geo7Rst.floorH[y][x] = b1H;
      for (let k = 0; k < 9; k++) {
        const cx = 29 - k;
        const cy = 24 - k;
        if (geo7Rst.floorH[cy]) { geo7Rst.floorH[cy][cx] = b2H; geo7Rst.floorH[cy][cx + 1] = b2H; }
        if (geo7Rst.floorH[cy + 1]) geo7Rst.floorH[cy + 1][cx] = b2H;
      }
      for (let y = 6; y <= 8; y++) for (let x = 21; x <= 33; x++) if (geo7Rst.floorH[y]) geo7Rst.floorH[y][x] = b3H;
      if (geo7Rst.grid[33]) geo7Rst.grid[33][17] = lockTile;
      if (geo7Rst.grid[26]) geo7Rst.grid[26][33] = lockTile;
      if (geo7Rst.grid[10]) geo7Rst.grid[10][19] = lockTile;
    }
    s07ErrPopupsRef.current = [];
    setS07ErrPopups([]);
    setS07HudState({
      errCode: 'PURGE HOST // 0x7F_VOID_BREACH',
      handshakePct: s07Done ? 99.4 : 90.8,
      status: s07Done ? 'BULKHEAD 07-B UNSEALED' : 'OUTBOUND HANDSHAKE CREEPING',
    });
  } else {
    s07ErrPopupsRef.current = [];
    setS07ErrPopups([]);
    setS07HudState(null);
  }
  if (ly.id === 'megastructure-06') {
    s06SurveyorRef.current = {
      mode: 'PATROL',
      wpIndex: 0,
      goalX: 15.5,
      goalY: 13.5,
      nextBfsAt: 0,
      stepX: 21.5,
      stepY: 7.5,
      losConfirm: 0,
      losLost: 0,
      searchPause: 0,
      contactCd: 0,
      recoilPause: 0,
      lingerTimer: 0,
      lastQuadX: 0,
      lastQuadY: 3,
      prevCamX: 2.5,
      prevCamY: 28.5,
      noiseX: null,
      noiseY: null,
      noisePriority: 0,
    };
    if (stalkerRef.current) {
      stalkerRef.current.x = 21.5;
      stalkerRef.current.y = 7.5;
      stalkerRef.current.phase = 'STALK';
      stalkerRef.current.alertMode = 'IDLE';
      stalkerRef.current.agitation = 0.2;
      stalkerRef.current.stareTimer = 0;
      stalkerRef.current.dirX = 0;
      stalkerRef.current.dirY = 1;
    }
    const broken = Boolean(megaStoryRef.current.relaysUnlocked?.['aux-breaker-06']);
    s06AmberRef.current = broken;
    setS06AmberFlood(broken);
    if (broken && liveGeoRef.current.layerId !== '06-AMBER' && ly.megaLayers?.['06-AMBER']) {
      const ambGeo = buildLiveGeoForLayer(ly, '06-AMBER');
      liveGeoRef.current = ambGeo;
      simRef.current.shiftStates = ambGeo.shiftStates;
      simRef.current.lastAutomapLayer = '';
    }
  } else {
    s06AmberRef.current = false;
    setS06AmberFlood(false);
  }
  if (s08BreachTimerRef.current) {
    window.clearTimeout(s08BreachTimerRef.current);
    s08BreachTimerRef.current = null;
  }
  s08PendingBreachRef.current = false;
  if (ly.id === 'megastructure-08') {
    const allCleared = Boolean(megaStoryRef.current.relaysUnlocked?.['sandbox-anchor-08']);
    s08AnchorKilledRef.current = allCleared;
    setS08AnchorKilled(allCleared);
    s08BreachedRef.current = allCleared;
    setS08Breached(allCleared);
    s08VaultRef.current = {
      killed: { W: allCleared, E: allCleared, S: allCleared },
      killedCount: allCleared ? 3 : 0,
      activeWing: null,
      overloadProgress: 0,
      overloadPaused: false,
      midWaveSpawned: false,
      loopbackCd: 0,
      loopbackHits: 0,
      surveyorDropped: false,
      surveyorNextBfsAt: 0,
      surveyorStepX: 22.5,
      surveyorStepY: 12.5,
      surveyorContactCd: 0,
      surveyorRecoilPause: 0,
      endlessCd: 4.5,
      endlessSerial: 0,
      hudTick: 0,
    };
    setS08HudState({
      killedCount: allCleared ? 3 : 0,
      killedW: allCleared,
      killedE: allCleared,
      killedS: allCleared,
      activeWing: null,
      overloadPct: 0,
      overloadRemSec: 0,
      overloadPaused: false,
      surveyorActive: false,
    });
    if (stalkerRef.current) {
      stalkerRef.current.active = false;
      stalkerRef.current.phase = 'DORMANT';
      stalkerRef.current.agitation = 0;
      stalkerRef.current.stareTimer = 0;
      stalkerRef.current.alertMode = 'IDLE';
    }
    if (allCleared && ly.megaLayers?.['08-B']) {
      const bGeo = buildLiveGeoForLayer(ly, '08-B');
      if (bGeo.grid[22]) {
        bGeo.grid[22][3] = 14;
        bGeo.grid[22][40] = 14;
      }
      if (bGeo.grid[40]) bGeo.grid[40][22] = 14;
      if (!megaStoryRef.current.s06BreachLogDecoded && bGeo.grid[38]) {
        bGeo.grid[38][5] = 12;
      }
      liveGeoRef.current = bGeo;
      simRef.current.shiftStates = bGeo.shiftStates;
      simRef.current.lastAutomapLayer = '';
    } else if (ly.megaLayers?.['08-A'] && liveGeoRef.current.layerId !== '08-A') {
      const aGeo = buildLiveGeoForLayer(ly, '08-A');
      liveGeoRef.current = aGeo;
      simRef.current.shiftStates = aGeo.shiftStates;
      simRef.current.lastAutomapLayer = '';
    }
  } else {
    s08BreachedRef.current = false;
    setS08Breached(false);
    s08AnchorKilledRef.current = false;
    setS08AnchorKilled(false);
    setS08HudState({
      killedCount: 0,
      killedW: false,
      killedE: false,
      killedS: false,
      activeWing: null,
      overloadPct: 0,
      overloadRemSec: 0,
      overloadPaused: false,
      surveyorActive: false,
    });
  }

  if (ly.id === 'megastructure-09') {
    s09ConfirmExtractRef.current = false;
    s09BreakerTrippedRef.current = false;
    setS09BreakerTripped(false);
    if (stalkerRef.current) {
      stalkerRef.current.active = false;
      stalkerRef.current.phase = 'DORMANT';
      stalkerRef.current.agitation = 0;
      stalkerRef.current.stareTimer = 0;
      stalkerRef.current.alertMode = 'IDLE';
    }
    const hasS06Trigger = Boolean(megaStoryRef.current.s06BreachLogDecoded);
    if (liveGeoRef.current.grid[21]) {
      liveGeoRef.current.grid[21][8] = 13;
      liveGeoRef.current.grid[21][36] = hasS06Trigger ? 10 : 12;
    }
    const alreadySevered =
      megaStoryRef.current.megaEnding === 'SEVERANCE' ||
      megaStoryRef.current.gvSevered;
    if (alreadySevered) {
      megaEnemiesRef.current = [];
      megaEnemyAiRef.current = {};
      s09RelayStateRef.current = { lastAlive: 0, warnedFirst: true, clockTick: 0 };
      setS09RelaysAlive(0);
    } else {
      const relays: FpsMegaEnemy[] = [
        { id: 's09-relay-nw', kind: 'FIREWALL_CORE', x: 17.5, y: 17.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 0.2, shielded: true, invulnerable: true },
        { id: 's09-relay-ne', kind: 'FIREWALL_CORE', x: 27.5, y: 17.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 1.4, shielded: true, invulnerable: true },
        { id: 's09-relay-sw', kind: 'FIREWALL_CORE', x: 17.5, y: 25.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 2.5, shielded: true, invulnerable: true },
        { id: 's09-relay-se', kind: 'FIREWALL_CORE', x: 27.5, y: 25.5, hp: 4, maxHp: 4, state: 'IDLE', hurtFlash: 0, flinch: 0, telegraphCharge: 0, animPhase: 3.6, shielded: true, invulnerable: true },
      ];
      megaEnemiesRef.current = relays;
      megaEnemyAiRef.current = {};
      s09RelayStateRef.current = { lastAlive: 4, warnedFirst: false, clockTick: 0 };
      setS09RelaysAlive(4);
    }
    setS09LiveClock(new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC');
    setS09LocalClock(new Date().toLocaleTimeString());
  }
  const isNachtLy = ly.id === 'mega-nacht-test';
  megaCombatRef.current.hp = 100;
  megaCombatRef.current.maxHp = 100;
  megaCombatRef.current.maxShield = isNachtLy ? 0 : 100;
  megaCombatRef.current.shield = isNachtLy ? 0 : 100;
  megaCombatRef.current.hurtFlash = 0;
  megaCombatRef.current.hitmarker = 0;
  megaCombatRef.current.hitmarkerKill = false;
  megaCombatRef.current.crosshairBloom = 0;
  megaCombatRef.current.hurtDirAngle = null;
  megaCombatRef.current.hurtDirTimer = 0;
  megaCombatRef.current.stalkerStunTimer = 0;
  megaCombatRef.current.stalkerStunImmuneTimer = 0;
  megaCombatRef.current.enemyTimers = {};
  if (stalkerRef.current) {
    stalkerRef.current.blackoutAlpha = 0;
  }
  if (isNachtLy) {
    syncNachtWeaponToRef(nachtSessionRef.current, { equipAnimVal: 1 });
  } else {
    megaWeaponRef.current.charge = ARC_LANCE_MAX_CHARGE;
    megaWeaponRef.current.overheated = false;
    megaWeaponRef.current.manualVent = false;
    megaWeaponRef.current.overheatTimer = 0;
    megaWeaponRef.current.upgraded = false;
  }
  megaCombatRef.current.rechargeAcc = 0;
  megaCombatRef.current.rechargeDelay = 0;
  megaCombatRef.current.hpRegenDelay = 0;
  megaCombatRef.current.hpRegenerating = false;
  setMegaHudCombat({
    hp: 100,
    maxHp: 100,
    shield: isNachtLy ? 0 : 100,
    weaponId: isNachtLy ? (megaWeaponRef.current.weaponId ?? 'PISTOL') : megaWeaponRef.current.weaponId,
    charge: isNachtLy ? megaWeaponRef.current.charge : ARC_LANCE_MAX_CHARGE,
    maxCharge: isNachtLy ? megaWeaponRef.current.maxCharge : ARC_LANCE_MAX_CHARGE,
    overheated: false,
    manualVent: false,
    overheatTimer: 0,
    overheatDuration: isNachtLy ? NACHT_WEAPON_STATS.PISTOL.reloadSec : ARC_LANCE_OVERHEAT_SEC,
    hurtFlash: 0,
    hitmarker: 0,
    hpRegenerating: false,
    hpRegenDelay: 0,
    equipBoot: megaCombatRef.current.equipBoot,
    hitmarkerKill: false,
    crosshairBloom: 0,
    hurtRelAngle: 0,
    hurtDirAlpha: 0,
    graceTimer: 0,
    hostilesAlive: list.length,
    hostilesTotal: list.length,
  });
}
