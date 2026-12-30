import { ChiptuneAudio, playSound } from '../../../audio/ChiptuneAudio';
import { getNachtMapConfig } from '../../../data/dungeonLayouts';
import { createInitialMegaLoadout } from '../../../data/megaWeapons';
import { seedMegaStoryForDepth } from '../../../utils/megastructureLock';
import { NACHT_WEAPON_STATS } from '../../../utils/nachtMode';
import type { FpsGame } from '../fpsGame';

/** Leaves for the title, once. */
export function leaveForMenu(game: FpsGame) {
  const { canvasRef, layout, leavingMegaRef, onExit, showWhisper, simRef, suppressNextUnlockPauseRef } = game;

  if (simRef.current.exited) return;
  simRef.current.exited = true;
  leavingMegaRef.current = true;
  if (document.pointerLockElement === canvasRef.current) {
    suppressNextUnlockPauseRef.current = true;
    try {
      document.exitPointerLock?.();
    } catch {}
  }
  try {
    playSound('draw');
  } catch {}
  showWhisper(layout.exit.label, 2000);
  window.setTimeout(() => onExit(), 220);
}

/** Straight to a sector, for the dev tools and the way back up. */
export function goToSector(game: FpsGame, depth: number, spawnKind: 'START' | 'ASCENT' = 'START') {
  const {
    ARC_LANCE_MAX_CHARGE, adsBlendRef, adsHeldRef, combatRangeActive, leavingMegaRef, mapLabActive,
    megaCombatRef, megaDepth, megaProjectilesRef, megaStoryRef, megaWeaponRef, nachtMinimapHiddenRef,
    nachtStatsOpenRef, nachtTestActive, onMegaDepthChangeRef, pendingSpawnRef, rangeArmedRef,
    resetUplinkGame, screenShakeRef, sector00BootTimersRef, securityAlarmTimerRef, setActiveTerminal,
    setCombatRangeActive, setFloorTransition, setGvInstallAnim, setIsAds, setMapLabActive, setMegaDepth,
    setMegaStory, setNachtMinimapHidden, setNachtStatsOpen, setNachtTestActive, setRangeArmed,
    setSector00Boot, setSectorResetTick, setSecurityAlarm, setShowDepthSelector, showWhisper, simRef,
    transitionTimersRef,
  } = game;

  const clamped = Math.max(0, Math.min(9, Math.floor(depth)));
  for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
  transitionTimersRef.current = [];
  for (const tid of sector00BootTimersRef.current) window.clearTimeout(tid);
  sector00BootTimersRef.current = [];
  setSector00Boot('NONE');
  simRef.current.exited = false;
  leavingMegaRef.current = false;
  setFloorTransition(null);
  setShowDepthSelector(false);
  setActiveTerminal(null);
  setNachtTestActive(false);
  setMapLabActive(false);

  // Seed story flags & relays earned prior to this depth while resetting current sector triggers
  const seedDepth = spawnKind === 'ASCENT' ? Math.min(9, clamped + 1) : clamped;
  const seededStory = seedMegaStoryForDepth(seedDepth, {
    preserveOptionalFrom: megaStoryRef.current,
  });
  megaStoryRef.current = seededStory;
  setMegaStory(seededStory);
  setGvInstallAnim(false);
  setSecurityAlarm(null);
  if (securityAlarmTimerRef.current) {
    window.clearTimeout(securityAlarmTimerRef.current);
    securityAlarmTimerRef.current = null;
  }
  screenShakeRef.current.timer = 0;
  resetUplinkGame();
  rangeArmedRef.current = false;
  setRangeArmed(false);
  adsHeldRef.current = false;
  adsBlendRef.current = 0;
  setIsAds(false);
  megaWeaponRef.current.equipped = seededStory.hasMegaWeapon;
  megaWeaponRef.current.equipAnim = seededStory.hasMegaWeapon ? 1 : 0;
  megaWeaponRef.current.ads = 0;
  megaWeaponRef.current.charge = ARC_LANCE_MAX_CHARGE;
  megaWeaponRef.current.overheated = false;
  megaWeaponRef.current.manualVent = false;
  megaWeaponRef.current.overheatTimer = 0;
  megaCombatRef.current.hp = 100;
  megaCombatRef.current.maxHp = 100;
  megaCombatRef.current.maxShield = 100;
  megaCombatRef.current.shield = 100;
  megaCombatRef.current.hpRegenDelay = 0;
  megaCombatRef.current.hpRegenerating = false;
  megaCombatRef.current.equipBoot = 0;
  megaCombatRef.current.hurtFlash = 0;
  megaCombatRef.current.hitmarker = 0;
  megaCombatRef.current.weaponGraceTimer = 0;
  nachtStatsOpenRef.current = false;
  setNachtStatsOpen(false);
  nachtMinimapHiddenRef.current = false;
  setNachtMinimapHidden(false);
  megaProjectilesRef.current = [];

  pendingSpawnRef.current = { kind: spawnKind };
  onMegaDepthChangeRef.current?.(clamped);
  try {
    ChiptuneAudio.playBulkheadClunk?.();
    ChiptuneAudio.playStructuralShift?.(0, 0.5);
  } catch {}
  setCombatRangeActive(false);
  if (clamped === megaDepth && !combatRangeActive && !nachtTestActive && !mapLabActive) {
    setSectorResetTick((v) => v + 1);
  } else {
    setMegaDepth(clamped);
  }
  showWhisper(
    seededStory.hasMegaWeapon
      ? `DEBUG [N] // SECTOR 0${clamped} (${spawnKind}) — SUIT, LANCE, GV & PRIOR FLAGS ACTIVE`
      : `DEBUG [N] // SECTOR 0${clamped} (${spawnKind}) — PRIOR FLAGS SEEDED (UNARMED)`,
    2600,
    'CRITICAL'
  );
}

/** Into the combat test range. */
export function goToCombatRange(game: FpsGame, _armed = false) {
  const {
    ARC_LANCE_MAX_CHARGE, adsBlendRef, adsHeldRef, combatRangeActive, megaCombatRef, megaWeaponRef,
    nachtGameOverRef, nachtMinimapHiddenRef, nachtStatsOpenRef, pendingSpawnRef, rangeArmedRef,
    setCombatRangeActive, setFloorTransition, setIsAds, setMapLabActive, setNachtGameOver,
    setNachtMinimapHidden, setNachtStatsOpen, setNachtTestActive, setRangeArmed, setSectorResetTick,
    setShowDepthSelector, showWhisper, simRef, transitionTimersRef,
  } = game;

  for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
  transitionTimersRef.current = [];
  simRef.current.exited = false;
  setFloorTransition(null);
  setShowDepthSelector(false);
  pendingSpawnRef.current = { kind: 'START' };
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
  megaCombatRef.current.hpRegenDelay = 0;
  megaCombatRef.current.hpRegenerating = false;
  megaCombatRef.current.equipBoot = 0;
  megaCombatRef.current.weaponGraceTimer = 0;
  try {
    ChiptuneAudio.playBulkheadClunk?.();
  } catch {}
  nachtGameOverRef.current = false;
  setNachtGameOver(null);
  nachtStatsOpenRef.current = false;
  setNachtStatsOpen(false);
  nachtMinimapHiddenRef.current = false;
  setNachtMinimapHidden(false);
  setNachtTestActive(false);
  setMapLabActive(false);
  if (combatRangeActive) {
    setSectorResetTick((v) => v + 1);
  } else {
    setCombatRangeActive(true);
  }
  showWhisper('DEV // COMBAT TEST RANGE — PICK UP ARC-LANCE AT LOCKER', 2800, 'CRITICAL');
}

/** Into Nacht der Untoten. */
export function goToNacht(game: FpsGame, _armed = false) {
  const {
    activeNachtMapId, adsBlendRef, adsHeldRef, megaCombatRef, megaLoadoutRef, megaWeaponRef,
    nachtGameOverRef, nachtMinimapHiddenRef, nachtStatsOpenRef, nachtTestActive, pendingSpawnRef,
    rangeArmedRef, setCombatRangeActive, setFloorTransition, setIsAds, setMapExpanded, setMapLabActive,
    setNachtGameOver, setNachtMinimapHidden, setNachtStatsOpen, setNachtTestActive, setRangeArmed,
    setSectorResetTick, setShowDepthSelector, showWhisper, simRef, transitionTimersRef,
  } = game;

  for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
  transitionTimersRef.current = [];
  simRef.current.exited = false;
  setFloorTransition(null);
  setShowDepthSelector(false);
  setMapExpanded(false);
  nachtGameOverRef.current = false;
  setNachtGameOver(null);
  nachtStatsOpenRef.current = false;
  setNachtStatsOpen(false);
  nachtMinimapHiddenRef.current = false;
  setNachtMinimapHidden(false);
  setCombatRangeActive(false);
  pendingSpawnRef.current = { kind: 'START' };
  rangeArmedRef.current = true;
  setRangeArmed(true);
  adsHeldRef.current = false;
  adsBlendRef.current = 0;
  setIsAds(false);
  megaLoadoutRef.current = createInitialMegaLoadout();
  megaWeaponRef.current.equipped = true;
  megaWeaponRef.current.weaponId = 'PISTOL';
  megaWeaponRef.current.equipAnim = 1;
  megaWeaponRef.current.ads = 0;
  megaWeaponRef.current.maxCharge = NACHT_WEAPON_STATS.PISTOL.magSize;
  megaWeaponRef.current.charge = NACHT_WEAPON_STATS.PISTOL.magSize;
  megaWeaponRef.current.overheated = false;
  megaWeaponRef.current.manualVent = false;
  megaWeaponRef.current.overheatTimer = 0;
  megaWeaponRef.current.overheatDuration = NACHT_WEAPON_STATS.PISTOL.reloadSec;
  megaCombatRef.current.hp = 100;
  megaCombatRef.current.maxHp = 100;
  megaCombatRef.current.maxShield = 0;
  megaCombatRef.current.shield = 0;
  megaCombatRef.current.hpRegenDelay = 0;
  megaCombatRef.current.hpRegenerating = false;
  megaCombatRef.current.equipBoot = 0;
  megaCombatRef.current.weaponGraceTimer = 0;
  try {
    ChiptuneAudio.playBulkheadClunk?.();
    ChiptuneAudio.playNachtBunker?.(0.8);
  } catch {}
  setMapLabActive(false);
  if (nachtTestActive) setSectorResetTick((v) => v + 1);
  else setNachtTestActive(true);
  showWhisper(getNachtMapConfig(activeNachtMapId).arrivalWhisper, 2800, 'CRITICAL');
}

/** Into the map lab. */
export function goToMapLab(game: FpsGame) {
  const {
    mapLabActive, megaCombatRef, nachtGameOverRef, nachtMinimapHiddenRef, nachtStatsOpenRef,
    pendingSpawnRef, setCombatRangeActive, setFloorTransition, setMapLabActive, setNachtGameOver,
    setNachtMinimapHidden, setNachtStatsOpen, setNachtTestActive, setSectorResetTick,
    setShowDepthSelector, showWhisper, simRef, transitionTimersRef,
  } = game;

  for (const tid of transitionTimersRef.current) window.clearTimeout(tid);
  transitionTimersRef.current = [];
  simRef.current.exited = false;
  setFloorTransition(null);
  setShowDepthSelector(false);
  nachtGameOverRef.current = false;
  setNachtGameOver(null);
  nachtStatsOpenRef.current = false;
  setNachtStatsOpen(false);
  nachtMinimapHiddenRef.current = false;
  setNachtMinimapHidden(false);
  megaCombatRef.current.hp = 100;
  megaCombatRef.current.maxHp = 100;
  megaCombatRef.current.maxShield = 100;
  megaCombatRef.current.shield = 100;
  setCombatRangeActive(false);
  setNachtTestActive(false);
  pendingSpawnRef.current = { kind: 'START' };
  try { ChiptuneAudio.playBulkheadClunk?.(); } catch {}
  if (mapLabActive) setSectorResetTick((v) => v + 1);
  else setMapLabActive(true);
  showWhisper('DEV // MAP LAB — N:ELEV  W:SHIFT  E:PORTAL  SW:LAYERS  S:TILES', 3200, 'CRITICAL');
}

/** The stealth page: another title, no sound, and everything back afterwards. */
export function hideAsJobPage(game: FpsGame) {
  const {
    adsHeldRef, keysRef, mouseFireHeldRef, setIsAds, stealthAudioSavedRef, stealthMode,
    suppressNextUnlockPauseRef,
  } = game;

  const prevTitle = document.title;
  const audioAny = ChiptuneAudio as any;
  if (stealthMode) {
    document.title = 'Jobs4Blue - Agent Dashboard';
    keysRef.current.clear();
    mouseFireHeldRef.current = false;
    adsHeldRef.current = false;
    setIsAds(false);
    if (document.pointerLockElement) {
      suppressNextUnlockPauseRef.current = true;
      try { document.exitPointerLock?.(); } catch {}
    }
    try {
      stealthAudioSavedRef.current = {
        music: typeof audioAny.musicVolume === 'number' ? audioAny.musicVolume : 0.3,
        sfx: typeof audioAny.sfxVolume === 'number' ? audioAny.sfxVolume : 0.5,
      };
      if (typeof audioAny.setMusicVolume === 'function') audioAny.setMusicVolume(0);
      else audioAny.musicVolume = 0;
      if (typeof audioAny.setSfxVolume === 'function') audioAny.setSfxVolume(0);
      else audioAny.sfxVolume = 0;
    } catch {}
  } else if (stealthAudioSavedRef.current) {
    const saved = stealthAudioSavedRef.current;
    stealthAudioSavedRef.current = null;
    try {
      if (typeof audioAny.setMusicVolume === 'function') audioAny.setMusicVolume(saved.music);
      else audioAny.musicVolume = saved.music;
      if (typeof audioAny.setSfxVolume === 'function') audioAny.setSfxVolume(saved.sfx);
      else audioAny.sfxVolume = saved.sfx;
    } catch {}
  }
  return () => {
    document.title = prevTitle;
    if (stealthAudioSavedRef.current) {
      const saved = stealthAudioSavedRef.current;
      stealthAudioSavedRef.current = null;
      try {
        if (typeof audioAny.setMusicVolume === 'function') audioAny.setMusicVolume(saved.music);
        else audioAny.musicVolume = saved.music;
        if (typeof audioAny.setSfxVolume === 'function') audioAny.setSfxVolume(saved.sfx);
        else audioAny.sfxVolume = saved.sfx;
      } catch {}
    }
  };
}
