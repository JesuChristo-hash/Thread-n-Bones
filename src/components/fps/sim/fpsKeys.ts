import { ChiptuneAudio } from '../../../audio/ChiptuneAudio';
import type { MegaWeaponId } from '../../../data/megaWeapons';
import { readMegaStoryState, writeMegaStoryState } from '../../../utils/megastructureLock';
import type { FpsGame } from '../fpsGame';
import { PROMPT_KEY_DIRTY, buildLiveGeoForLayer } from '../fpsGeo';

/** The keyboard. */
export function listenToKeys(game: FpsGame) {
  const {
    activeShrine, activeTerminal, dragLookRef, fireMegaWeapon, interactTargetRef,
    interactWithCurrentTarget, isPaused, jumpQueuedRef, keysRef, lastUnlockPauseAtRef, layout, layoutRef,
    liveGeoRef, mapExpanded, megaDebugEnabledRef, megaDebugFlagsRef, megaEnemiesRef, megaEnemyAiRef,
    megaProjectilesRef, megaStoryRef, modalPausedRef, mode, nachtGameOverRef, nachtMinimapHiddenRef,
    nachtSessionRef, nachtStatsOpenRef, nachtTabDownAtRef, nachtTabOpenedOnDownRef, offeringEntity,
    performNachtMeleeRef, rangeArmedRef, reseedEntities, resetUplinkGame, resumePointerLock,
    s08PendingBreachRef, setActiveShrine, setActiveTerminal, setGvInstallAnim, setMapExpanded,
    setMegaDebugFlags, setMegaStory, setNachtMinimapHidden, setNachtStatsOpen, setOfferingEntity,
    setShowDepthSelector, setShowNachtDevPanel, setTerminalEntryIdx, showDepthSelector, showDevTools,
    showNachtDevPanel, showWhisper, simRef, stealthModeRef, switchMegaWeapon, throwNachtGrenadeRef,
    triggerS08LoopbackBreachRef, ventMegaWeapon, wantResumeLockRef,
  } = game;

  const onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();

    if (k === 'escape') {
      if (performance.now() - lastUnlockPauseAtRef.current < 160) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        return;
      }
      if (showNachtDevPanel) {
        e.preventDefault();
        e.stopPropagation();
        setShowNachtDevPanel(false);
        resumePointerLock();
        return;
      }
      if (showDepthSelector) {
        e.preventDefault();
        e.stopPropagation();
        setShowDepthSelector(false);
        resumePointerLock();
        return;
      }
      if (activeTerminal) {
        e.preventDefault();
        e.stopPropagation();
        const wasS08Core = activeTerminal.id === 'term-08-core' && s08PendingBreachRef.current;
        setActiveTerminal(null);
        try {
          ChiptuneAudio.playTerminalBeep?.('close');
        } catch {}
        resumePointerLock();
        if (wasS08Core) triggerS08LoopbackBreachRef.current();
        return;
      }
      if (offeringEntity) {
        e.preventDefault();
        e.stopPropagation();
        setOfferingEntity(null);
        resumePointerLock();
        return;
      }
      if (activeShrine) {
        e.preventDefault();
        e.stopPropagation();
        setActiveShrine(null);
        resumePointerLock();
        return;
      }
      if (mapExpanded) {
        e.preventDefault();
        e.stopPropagation();
        setMapExpanded(false);
        resumePointerLock();
        return;
      }
      return;
    }

    if (isPaused) return;

    // If a modal was just closed via Escape (which Chrome suppresses pointer-lock on), re-lock on first movement/action key
    if (
      wantResumeLockRef.current &&
      !activeTerminal &&
      !offeringEntity &&
      !activeShrine &&
      !mapExpanded &&
      !showDepthSelector &&
      k !== 'tab'
    ) {
      resumePointerLock();
    }

    if (activeTerminal) {
      if (e.key === 'ArrowLeft' || k === 'a') {
        e.preventDefault();
        e.stopPropagation();
        const len = activeTerminal.entries.length;
        if (len > 1) {
          setTerminalEntryIdx((idx) => (idx - 1 + len) % len);
          try {
            ChiptuneAudio.playTerminalBeep?.('scroll');
          } catch {}
        }
      } else if (e.key === 'ArrowRight' || k === 'd') {
        e.preventDefault();
        e.stopPropagation();
        const len = activeTerminal.entries.length;
        if (len > 1) {
          setTerminalEntryIdx((idx) => (idx + 1) % len);
          try {
            ChiptuneAudio.playTerminalBeep?.('scroll');
          } catch {}
        }
      }
      return;
    }

    if (layout.megastructure && showDevTools && !e.repeat && k === 'n') {
      if (!offeringEntity && !activeShrine && !mapExpanded) {
        e.preventDefault();
        e.stopPropagation();
        setShowDepthSelector((prev) => !prev);
        return;
      }
    }

    if (layoutRef.current.id === 'mega-nacht-test' && mode !== 'POST_BOSS') {
      if (k === 'm' && !e.repeat && !offeringEntity && !activeShrine && !showDepthSelector && !activeTerminal && !nachtGameOverRef.current) {
        e.preventDefault();
        e.stopPropagation();
        setNachtMinimapHidden((prev) => {
          const next = !prev;
          nachtMinimapHiddenRef.current = next;
          if (!next) simRef.current.lastAutomapLayer = '';
          return next;
        });
        return;
      }
      if (k === 'tab' && !offeringEntity && !activeShrine && !showDepthSelector && !activeTerminal && !nachtGameOverRef.current) {
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) {
          if (!nachtStatsOpenRef.current) {
            nachtStatsOpenRef.current = true;
            setNachtStatsOpen(true);
            nachtTabDownAtRef.current = performance.now();
            nachtTabOpenedOnDownRef.current = true;
          } else {
            nachtStatsOpenRef.current = false;
            setNachtStatsOpen(false);
            nachtTabOpenedOnDownRef.current = false;
          }
        }
        return;
      }
    }

    if ((k === 'm' || k === 'tab') && mode !== 'POST_BOSS') {
      if (!offeringEntity && !activeShrine && !showDepthSelector) {
        e.preventDefault();
        e.stopPropagation();
        setMapExpanded((prev) => !prev);
        return;
      }
    }

    if (stealthModeRef.current) return;

    if (offeringEntity || activeShrine || mapExpanded || showDepthSelector) return;

    if (layout.megastructure && megaDebugEnabledRef.current && !e.repeat) {
      if (k === 'j') {
        e.preventDefault();
        const nextVal = !megaDebugFlagsRef.current.showBoundaries;
        const next = { ...megaDebugFlagsRef.current, showBoundaries: nextVal };
        megaDebugFlagsRef.current = next;
        setMegaDebugFlags(next);
        showWhisper(`DEBUG [J] // BOUNDARIES ${nextVal ? 'ON' : 'OFF'}`, 2000, 'CRITICAL');
        return;
      }
      if (k === 'u') {
        e.preventDefault();
        const nextVal = !megaDebugFlagsRef.current.highlightStalker;
        const next = { ...megaDebugFlagsRef.current, highlightStalker: nextVal };
        megaDebugFlagsRef.current = next;
        setMegaDebugFlags(next);
        showWhisper(`DEBUG [U] // STALKER TRACKING ${nextVal ? 'ON' : 'OFF'}`, 2000, 'CRITICAL');
        return;
      }
      if (k === 'k') {
        e.preventDefault();
        const nextVal = !megaDebugFlagsRef.current.disableEnemies;
        const next = { ...megaDebugFlagsRef.current, disableEnemies: nextVal };
        megaDebugFlagsRef.current = next;
        setMegaDebugFlags(next);
        showWhisper(`DEBUG [K] // ENEMY AI ${nextVal ? 'FROZEN' : 'ACTIVE'}`, 2000, 'CRITICAL');
        return;
      }
      if (k === 'l' && layoutRef.current.id === 'mega-nacht-test') {
        e.preventDefault();
        const nextVal = !megaDebugFlagsRef.current.freePurchases;
        const next = { ...megaDebugFlagsRef.current, freePurchases: nextVal };
        megaDebugFlagsRef.current = next;
        setMegaDebugFlags(next);
        nachtSessionRef.current.freePurchases = nextVal;
        simRef.current.lastPromptKey = PROMPT_KEY_DIRTY;
        showWhisper(`DEBUG [L] // $0 PURCHASES ${nextVal ? 'ON' : 'OFF'}`, 2000, 'CRITICAL');
        return;
      }
      if (k === 'o' && layoutRef.current.id === 'mega-nacht-test') {
        e.preventDefault();
        setShowNachtDevPanel((prev) => !prev);
        return;
      }
      if (k === 'g') {
        e.preventDefault();
        const nextStory = writeMegaStoryState({ gvUploaded: false });
        setMegaStory(nextStory);
        setGvInstallAnim(false);
        resetUplinkGame();
        if (layoutRef.current.id === 'megastructure-02') {
          writeMegaStoryState({ relaysUnlocked: { 'core-02': false }, hasMegaWeapon: false });
          setMegaStory(readMegaStoryState());
          megaEnemiesRef.current = [];
          megaEnemyAiRef.current = {};
          megaProjectilesRef.current = [];
          if (layoutRef.current.megaLayers?.['02-INIT']) {
            const initGeo = buildLiveGeoForLayer(layoutRef.current, '02-INIT');
            liveGeoRef.current = initGeo;
            simRef.current.shiftStates = initGeo.shiftStates;
            simRef.current.lastAutomapLayer = '';
          }
        }
        showWhisper('DEBUG [G] // GV UPLINK RESET', 2200, 'CRITICAL');
        return;
      }
    }

    if (
      (k === 'f' || e.code === 'KeyF') &&
      !e.repeat &&
      layout.megastructure &&
      ((layout.id === 'mega-combat-test-range' || layout.id === 'mega-nacht-test') ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon) &&
      !modalPausedRef.current
    ) {
      e.preventDefault();
      fireMegaWeapon();
      return;
    }

    // Megastructure: Space is reserved for JUMP only (never fires E prompts)
    if (k === ' ' && layout.megastructure) {
      if (!e.repeat) {
        e.preventDefault();
        jumpQueuedRef.current = true;
      }
      return;
    }

    if (k === 'e' || k === ' ' || k === 'enter') {
      if (!e.repeat && interactTargetRef.current) {
        e.preventDefault();
        e.stopPropagation();
        interactWithCurrentTarget();
        return;
      }
    }

    if (
      (k === 'v' || e.code === 'KeyV') &&
      layoutRef.current.id === 'mega-nacht-test' &&
      !e.repeat &&
      !modalPausedRef.current
    ) {
      e.preventDefault();
      performNachtMeleeRef.current();
      return;
    }

    if (
      (k === 'g' || e.code === 'KeyG') &&
      layoutRef.current.id === 'mega-nacht-test' &&
      !e.repeat &&
      !modalPausedRef.current
    ) {
      e.preventDefault();
      throwNachtGrenadeRef.current();
      return;
    }

    if (
      (k === 'q' || e.code === 'KeyQ') &&
      layoutRef.current.id === 'mega-nacht-test' &&
      !e.repeat &&
      !modalPausedRef.current
    ) {
      const owned = nachtSessionRef.current.weapons;
      if (owned.length > 1) {
        e.preventDefault();
        const nextSlot = (nachtSessionRef.current.activeWeaponSlot + 1) % owned.length;
        switchMegaWeapon(owned[nextSlot]);
      }
      return;
    }

    if (
      (layout.id === 'mega-combat-test-range' || layout.id === 'mega-nacht-test') &&
      !e.repeat &&
      !modalPausedRef.current
    ) {
      if (layout.id === 'mega-nacht-test') {
        if (k === '1' || e.code === 'Digit1') {
          e.preventDefault();
          const w0 = nachtSessionRef.current.weapons[0];
          if (w0) switchMegaWeapon(w0);
          return;
        }
        if (k === '2' || e.code === 'Digit2') {
          e.preventDefault();
          const w1 = nachtSessionRef.current.weapons[1];
          if (w1) switchMegaWeapon(w1);
          return;
        }
        if (['3', '4', '5', '6'].includes(k)) return;
      } else {
        const slotMap: Record<string, MegaWeaponId> = {
          Digit1: 'ARC_LANCE',
          '1': 'ARC_LANCE',
          Digit2: 'PISTOL',
          '2': 'PISTOL',
          Digit3: 'VOLT_STRIKER',
          '3': 'VOLT_STRIKER',
          Digit4: 'RAIL_MAGNUM',
          '4': 'RAIL_MAGNUM',
          Digit5: 'DEFRAGMENTER',
          '5': 'DEFRAGMENTER',
          Digit6: 'EDISON_GUN',
          '6': 'EDISON_GUN',
        };
        const picked = slotMap[e.code] || slotMap[k];
        if (picked) {
          e.preventDefault();
          switchMegaWeapon(picked);
          return;
        }
      }
    }

    if (k === 'r' && layout.megastructure && !e.repeat && !modalPausedRef.current) {
      e.preventDefault();
      ventMegaWeapon();
      return;
    }

    if (k === 'r' && mode === 'SANDBOX' && !layout.megastructure && !e.repeat) {
      e.preventDefault();
      reseedEntities();
      return;
    }

    if (
      k === 'w' ||
      k === 'a' ||
      k === 's' ||
      k === 'd' ||
      k === 'shift' ||
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown' ||
      e.key === 'ArrowLeft' ||
      e.key === 'ArrowRight'
    ) {
      e.preventDefault();
      keysRef.current.add(e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight' ? e.key : k);
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    keysRef.current.delete(k);
    keysRef.current.delete(e.key);
    if (
      k === 'tab' &&
      layoutRef.current.id === 'mega-nacht-test' &&
      nachtTabOpenedOnDownRef.current &&
      performance.now() - nachtTabDownAtRef.current >= 260
    ) {
      nachtStatsOpenRef.current = false;
      setNachtStatsOpen(false);
      nachtTabOpenedOnDownRef.current = false;
    }
  };

  const onBlur = () => {
    keysRef.current.clear();
    dragLookRef.current.active = false;
    if (nachtTabOpenedOnDownRef.current) {
      nachtStatsOpenRef.current = false;
      setNachtStatsOpen(false);
      nachtTabOpenedOnDownRef.current = false;
    }
  };

  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  return () => {
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
  };
}
