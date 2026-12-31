import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import {
  clearMegaRelaysState,
  resetFullMegastructureCampaign,
  resetMegaStoryState,
  toggleS06BreachDecodeState,
  writeMegaStoryState,
} from '../../../utils/megastructureLock';
import type { FpsGame } from '../fpsGame';
import { PROMPT_KEY_DIRTY } from '../fpsGeo';

/** The whole campaign from the beginning. */
export function wipeCampaign(game: FpsGame) {
  const {
    ARC_LANCE_MAX_CHARGE, adsBlendRef, adsHeldRef, combatRangeActive, gvCommTimerRef, leavingMegaRef,
    mapLabActive, medStationUsesRef, megaCombatRef, megaDepth, megaEnemiesRef, megaEnemyAiRef,
    megaProjectilesRef, megaStoryRef, megaWeaponRef, nachtMinimapHiddenRef, nachtStatsOpenRef,
    nachtTestActive, onMegaDepthChangeRef, pendingSpawnRef, rangeArmedRef, resetUplinkGame,
    s01StraightRepeatRef, screenShakeRef, sector00BootTimersRef, securityAlarmTimerRef,
    setActiveTerminal, setCombatRangeActive, setFloorTransition, setGvCommLine, setGvInstallAnim,
    setIsAds, setMapLabActive, setMegaDepth, setMegaStory, setNachtMinimapHidden, setNachtStatsOpen,
    setNachtTestActive, setRangeArmed, setSector00Boot, setSectorResetTick, setSecurityAlarm,
    setShowDepthSelector, showWhisper, simRef, transitionTimersRef,
  } = game;

  for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
  transitionTimersRef.current = [];
  for (const tid of sector00BootTimersRef.current) window.clearTimeout(tid);
  sector00BootTimersRef.current = [];
  if (securityAlarmTimerRef.current) {
    window.clearTimeout(securityAlarmTimerRef.current);
    securityAlarmTimerRef.current = null;
  }
  if (gvCommTimerRef.current) {
    window.clearTimeout(gvCommTimerRef.current);
    gvCommTimerRef.current = null;
  }
  simRef.current.exited = false;
  leavingMegaRef.current = false;

  const fresh = resetFullMegastructureCampaign({ keepLockAtSector00: true });
  megaStoryRef.current = fresh;
  setMegaStory(fresh);

  setFloorTransition(null);
  setShowDepthSelector(false);
  setActiveTerminal(null);
  setGvInstallAnim(false);
  setSecurityAlarm(null);
  setGvCommLine('');
  setSector00Boot('NONE');
  screenShakeRef.current.timer = 0;
  resetUplinkGame();

  rangeArmedRef.current = false;
  setRangeArmed(false);
  adsHeldRef.current = false;
  adsBlendRef.current = 0;
  setIsAds(false);
  megaWeaponRef.current.equipped = false;
  megaWeaponRef.current.equipAnim = 0;
  megaWeaponRef.current.ads = 0;
  megaWeaponRef.current.charge = ARC_LANCE_MAX_CHARGE;
  megaWeaponRef.current.overheated = false;
  megaWeaponRef.current.manualVent = false;
  megaWeaponRef.current.overheatTimer = 0;
  megaCombatRef.current.hp = 100;
  megaCombatRef.current.maxHp = 100;
  megaCombatRef.current.maxShield = 100;
  megaCombatRef.current.shield = 100;
  nachtStatsOpenRef.current = false;
  setNachtStatsOpen(false);
  nachtMinimapHiddenRef.current = false;
  setNachtMinimapHidden(false);
  megaCombatRef.current.hpRegenDelay = 0;
  megaCombatRef.current.hpRegenerating = false;
  megaCombatRef.current.equipBoot = 0;
  megaCombatRef.current.hurtFlash = 0;
  megaCombatRef.current.hitmarker = 0;
  megaCombatRef.current.weaponGraceTimer = 0;
  megaProjectilesRef.current = [];
  megaEnemiesRef.current = [];
  megaEnemyAiRef.current = {};
  medStationUsesRef.current = {};
  s01StraightRepeatRef.current = 0;

  pendingSpawnRef.current = { kind: 'START' };
  onMegaDepthChangeRef.current?.(0);
  try {
    ChiptuneAudio.playBulkheadClunk?.();
    ChiptuneAudio.playStructuralShift?.(0, 0.72);
  } catch {}

  setCombatRangeActive(false);
  setNachtTestActive(false);
  setMapLabActive(false);
  if (megaDepth === 0 && !combatRangeActive && !nachtTestActive && !mapLabActive) {
    setSectorResetTick((v) => v + 1);
  } else {
    setMegaDepth(0);
  }
  showWhisper('CAMPAIGN RESET // ALL STORY FLAGS & TRIGGERS CLEARED — SECTOR 00', 2800, 'CRITICAL');
}

/** Dev tools: Sector 06's decoded breach log, on or off. */
export function toggleS06Trace(game: FpsGame) {
  const { layoutRef, liveGeoRef, megaEnemiesRef, megaStoryRef, setMegaStory, showWhisper, simRef } = game;

  const next = toggleS06BreachDecodeState();
  megaStoryRef.current = next;
  setMegaStory(next);
  if (
    layoutRef.current.id === 'megastructure-08' &&
    liveGeoRef.current.layerId === '08-B' &&
    liveGeoRef.current.grid[38]
  ) {
    liveGeoRef.current.grid[38][5] = next.s06BreachLogDecoded ? 6 : 12;
  }
  if (layoutRef.current.id === 'megastructure-09') {
    if (liveGeoRef.current.grid[21]) {
      liveGeoRef.current.grid[21][8] = next.s06BreachLogDecoded ? 13 : 12;
      liveGeoRef.current.grid[21][36] = next.s06BreachLogDecoded ? 10 : 12;
    }
    for (const e of megaEnemiesRef.current) {
      if (e.kind === 'FIREWALL_CORE') {
        e.invulnerable = !next.s06BreachLogDecoded;
      }
    }
  }
  simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
  try {
    ChiptuneAudio.playTerminalBeep?.(next.s06BreachLogDecoded ? 'confirm' : 'close');
  } catch {}
  showWhisper(
    `DEBUG // S06 BREACH TRACE ${next.s06BreachLogDecoded ? 'DECODED (4/4)' : 'CLEARED'}`,
    2200,
    'CRITICAL'
  );
}

/** Dev tools: forget relays, weapon or everything. */
export function resetStory(game: FpsGame, scope: 'RELAYS' | 'WEAPON' | 'FULL' | 'CAMPAIGN' = 'FULL') {
  const {
    ARC_LANCE_MAX_CHARGE, megaCombatRef, megaProjectilesRef, megaStoryRef, megaWeaponRef, rangeArmedRef,
    resetFullCampaignInGame, setGvInstallAnim, setMegaStory, setRangeArmed, showWhisper,
  } = game;

  if (scope === 'CAMPAIGN') {
    resetFullCampaignInGame();
    return;
  }
  if (scope === 'RELAYS') {
    const next = clearMegaRelaysState();
    megaStoryRef.current = next;
    setMegaStory(next);
    showWhisper('DEBUG // SECTOR 03 INTERLOCK RELAYS RESET', 2200, 'CRITICAL');
    return;
  }
  if (scope === 'WEAPON') {
    const next = writeMegaStoryState({ hasMegaWeapon: true, gvUploaded: true });
    megaStoryRef.current = next;
    setMegaStory(next);
    rangeArmedRef.current = true;
    setRangeArmed(true);
    megaWeaponRef.current.equipped = true;
    megaWeaponRef.current.equipAnim = 1;
    megaWeaponRef.current.charge = ARC_LANCE_MAX_CHARGE;
    megaWeaponRef.current.overheated = false;
    megaWeaponRef.current.manualVent = false;
    megaWeaponRef.current.overheatTimer = 0;
    megaCombatRef.current.hp = 100;
    megaCombatRef.current.shield = 100;
    megaCombatRef.current.weaponGraceTimer = 0;
    try {
      ChiptuneAudio.playWeaponEquip?.();
    } catch {}
    showWhisper('DEBUG // SUIT, ARC-LANCE & GV UPLINK ACTIVE', 2200, 'CRITICAL');
    return;
  }
  const next = resetMegaStoryState();
  megaStoryRef.current = next;
  setMegaStory(next);
  setGvInstallAnim(false);
  rangeArmedRef.current = false;
  setRangeArmed(false);
  megaWeaponRef.current.equipped = false;
  megaWeaponRef.current.equipAnim = 0;
  megaWeaponRef.current.charge = ARC_LANCE_MAX_CHARGE;
  megaWeaponRef.current.overheated = false;
  megaWeaponRef.current.manualVent = false;
  megaWeaponRef.current.overheatTimer = 0;
  megaCombatRef.current.hp = 100;
  megaCombatRef.current.shield = 100;
  megaCombatRef.current.weaponGraceTimer = 0;
  megaProjectilesRef.current = [];
  showWhisper('DEBUG // FULL MEGASTRUCTURE STORY RESET', 2400, 'CRITICAL');
}
