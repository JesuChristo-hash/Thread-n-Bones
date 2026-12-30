import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import type { FpsStalkerState } from '../../../utils/fpsRenderer';
import type { FpsGame } from '../fpsGame';
import { buildLiveGeoForLayer } from '../fpsGeo';

/** What the end-to-end tests and the browser console may read and do, on window.__megaDebugHarness. */
export function installDebugHarness(game: FpsGame) {
  const {
    adsHeldRef, camRef, combatRangeActionsRef, combatRangeActive, floorTransitionPhaseRef,
    hasZealotTriadRef, interactTargetRef, layerCacheRef, layoutRef, liveGeoRef, megaCombatRef,
    megaDebugEnabled, megaDebugEnabledRef, megaDebugFlagsRef, megaEnemiesRef, megaProjectilesRef,
    megaStoryRef, megaWeaponRef, nachtMinimapHiddenRef, nachtSessionRef, nachtStatsOpenRef,
    nachtTestActive, rangeArmedRef, rendererStateRef, setIsAds, setMegaDebugFlags, simRef,
    stalkerEnabledRef, stalkerRef, zealotDoorRef,
  } = game;

  if (!megaDebugEnabled && !combatRangeActive && !nachtTestActive) {
    if ((window as any).__megaDebugHarness) {
      delete (window as any).__megaDebugHarness;
    }
    return;
  }
  const harness = {
    getState: () => ({
      x: camRef.current.x,
      y: camRef.current.y,
      angle: camRef.current.angle,
      pitch: camRef.current.pitch,
      eyeZ: camRef.current.eyeZ ?? 0.5,
      velX: simRef.current.velX,
      velY: simRef.current.velY,
      velZ: simRef.current.velZ,
      layerId: liveGeoRef.current.layerId,
      layoutId: layoutRef.current.id,
      megaDepth: layoutRef.current.megaDepth ?? null,
      megastructure: Boolean(layoutRef.current.megastructure),
      floorTransitionPhase: floorTransitionPhaseRef.current,
      hasZealotTriad: hasZealotTriadRef.current,
      zealotDoor: zealotDoorRef.current,
      interactTargetId: interactTargetRef.current?.id ?? null,
      stalkerEnabled: stalkerEnabledRef.current,
      stalker: {
        active: stalkerRef.current.active,
        phase: stalkerRef.current.phase,
        x: stalkerRef.current.x,
        y: stalkerRef.current.y,
        agitation: stalkerRef.current.agitation,
        stareTimer: stalkerRef.current.stareTimer,
        blackoutAlpha: stalkerRef.current.blackoutAlpha,
        alertMode: stalkerRef.current.alertMode,
      },
      exited: simRef.current.exited,
      combatRangeActive: layoutRef.current.id === 'mega-combat-test-range',
      nachtTestActive: layoutRef.current.id === 'mega-nacht-test',
      story: {
        gvUploaded: megaStoryRef.current.gvUploaded,
        hasMegaWeapon: megaStoryRef.current.hasMegaWeapon,
        relaysCount: Object.values(megaStoryRef.current.relaysUnlocked || {}).filter(Boolean).length,
        relaysUnlocked: { ...(megaStoryRef.current.relaysUnlocked || {}) },
        megaEnding: megaStoryRef.current.megaEnding,
      },
      combat: {
        hp: Math.round(megaCombatRef.current.hp),
        shield: Math.round(megaCombatRef.current.shield),
        shieldRegenerating: megaCombatRef.current.hpRegenerating,
        hpRegenerating: megaCombatRef.current.hpRegenerating,
        charge: megaWeaponRef.current.charge,
        overheated: Boolean(megaWeaponRef.current.overheated),
        overheatTimer: +(megaWeaponRef.current.overheatTimer ?? 0).toFixed(2),
        ads: +(megaWeaponRef.current.ads ?? 0).toFixed(2),
        fovScale: +(camRef.current.fovScale ?? 0.74).toFixed(2),
        equipAnim: +(megaWeaponRef.current.equipAnim ?? 1).toFixed(2),
        weaponEquipped:
          layoutRef.current.id === 'mega-combat-test-range' || layoutRef.current.id === 'mega-nacht-test'
            ? rangeArmedRef.current
            : megaStoryRef.current.hasMegaWeapon,
        graceTimer: megaCombatRef.current.weaponGraceTimer,
        barriers: nachtSessionRef.current.barriers.map((b) => ({
          id: b.id,
          x: b.x,
          y: b.y,
          inX: b.inX,
          inY: b.inY,
          planks: b.planks,
          maxPlanks: b.maxPlanks,
        })),
        enemies: megaEnemiesRef.current.map((e) => ({
          id: e.id,
          kind: e.kind,
          x: e.x,
          y: e.y,
          hp: e.hp,
          state: e.state,
          hoverOffset: +(e.hoverOffset ?? 0).toFixed(2),
          flinch: +(e.flinch ?? 0).toFixed(2),
          telegraphCharge: +(e.telegraphCharge ?? 0).toFixed(2),
        })),
        projectiles: megaProjectilesRef.current
          .filter((p) => p.owner !== 'SPARK')
          .map((p) => ({
          id: p.id,
          owner: p.owner,
          x: p.x,
          y: p.y,
          life: p.life,
        })),
        nacht: {
          round: nachtSessionRef.current.round,
          wavePhase: nachtSessionRef.current.wavePhase,
          kills: nachtSessionRef.current.kills,
          points: nachtSessionRef.current.points,
          totalPointsEarned: nachtSessionRef.current.totalPointsEarned,
          weapons: [...nachtSessionRef.current.weapons],
          activeWeaponSlot: nachtSessionRef.current.activeWeaponSlot,
          ammo: Object.fromEntries(
            Object.entries(nachtSessionRef.current.ammo).map(([k, v]) => [k, { ...v }]),
          ),
          drops: nachtSessionRef.current.drops.map((d) => ({ ...d })),
          mysteryBox: { ...nachtSessionRef.current.mysteryBox },
          doublePointsTimer: nachtSessionRef.current.doublePointsTimer,
          instaKillTimer: nachtSessionRef.current.instaKillTimer,
          minimapHidden: nachtMinimapHiddenRef.current,
          statsOpen: nachtStatsOpenRef.current,
          hpRegenDelay: megaCombatRef.current.hpRegenDelay,
          maxHp: megaCombatRef.current.maxHp,
          perks: { ...nachtSessionRef.current.perks },
          upgradedWeapons: { ...nachtSessionRef.current.upgradedWeapons },
          packAPunch: { ...nachtSessionRef.current.packAPunch },
          radioOn: nachtSessionRef.current.radioOn,
          pointPopups: nachtSessionRef.current.pointPopups.map((p) => ({ ...p })),
        },
      },
    }),
    /** Test-only: expose the audio singleton so E2E can count stalker cue calls. */
    audio: ChiptuneAudio as unknown,
    enterCombatRange: () => {
      if (!megaDebugEnabledRef.current) return false;
      combatRangeActionsRef.current.enter(false);
      return true;
    },
    enterNachtTest: () => {
      if (!megaDebugEnabledRef.current) return false;
      combatRangeActionsRef.current.enterNacht(false);
      return true;
    },
    setAds: (held: boolean) => {
      if (!megaDebugEnabledRef.current) return false;
      adsHeldRef.current = Boolean(held);
      setIsAds(Boolean(held));
      return Boolean(held);
    },
    resetMegaStory: (scope: 'RELAYS' | 'WEAPON' | 'FULL' | 'CAMPAIGN' = 'FULL') => {
      if (!megaDebugEnabledRef.current) return false;
      combatRangeActionsRef.current.resetStory(scope);
      return true;
    },
    resetFullCampaign: () => {
      if (!megaDebugEnabledRef.current) return false;
      combatRangeActionsRef.current.resetStory('CAMPAIGN');
      return true;
    },
    toggleFreezeEnemies: (force?: boolean) => {
      if (!megaDebugEnabledRef.current) return false;
      const nextVal = typeof force === 'boolean' ? force : !megaDebugFlagsRef.current.disableEnemies;
      const next = { ...megaDebugFlagsRef.current, disableEnemies: nextVal };
      megaDebugFlagsRef.current = next;
      setMegaDebugFlags(next);
      return nextVal;
    },
    respawnRangeEnemies: () => {
      if (!megaDebugEnabledRef.current) return false;
      combatRangeActionsRef.current.respawn();
      return true;
    },
    fireWeapon: () => {
      if (!megaDebugEnabledRef.current) return false;
      combatRangeActionsRef.current.fire();
      return true;
    },
    interact: () => {
      if (!megaDebugEnabledRef.current) return false;
      combatRangeActionsRef.current.interact();
      return true;
    },
    /** Test-only: force stalker state (e.g. mid-chase / blackout) to verify OFF toggling leaves no stuck state. */
    forceStalker: (patch: Partial<FpsStalkerState>) => {
      if (!megaDebugEnabledRef.current) return false;
      Object.assign(stalkerRef.current, patch);
      return true;
    },
    teleport: (x: number, y: number, angle: number, layerId?: string, eyeZ?: number, pitch?: number) => {
      if (!megaDebugEnabledRef.current) return false;
      if (layerId && layerId !== liveGeoRef.current.layerId) {
        let nextGeo = layerCacheRef.current.get(layerId);
        if (!nextGeo && layoutRef.current.megaLayers?.[layerId]) {
          nextGeo = buildLiveGeoForLayer(layoutRef.current, layerId);
          layerCacheRef.current.set(layerId, nextGeo);
        }
        if (!nextGeo) return false;
        liveGeoRef.current = nextGeo;
      }
      camRef.current.x = x;
      camRef.current.y = y;
      camRef.current.angle = angle;
      camRef.current.pitch = pitch ?? 0;
      const fh = liveGeoRef.current.floorH;
      const groundZ = fh ? (fh[Math.floor(y)]?.[Math.floor(x)] ?? 0) : 0;
      camRef.current.eyeZ = eyeZ !== undefined ? eyeZ : groundZ + 0.5;
      simRef.current.velX = 0;
      simRef.current.velY = 0;
      simRef.current.velZ = 0;
      if (rendererStateRef.current) {
        rendererStateRef.current.prevAngle = angle;
      }
      return true;
    },
  };
  (window as any).__megaDebugHarness = harness;
  return () => {
    if ((window as any).__megaDebugHarness === harness) {
      delete (window as any).__megaDebugHarness;
    }
  };
}
