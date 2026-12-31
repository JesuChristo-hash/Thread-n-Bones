import type { FpsGame } from '../fpsGame';
import { MAX_PITCH } from '../fpsGeo';

/** Mouse look, fire and aim, and the held keys that revive and rebuild. */
export function listenToMouse(game: FpsGame) {
  const {
    adsBlendRef, adsHeldRef, camRef, canvasRef, combatRangeActionsRef, coopMenuOpenRef, downedStateRef,
    dragLookRef, layoutRef, megaStoryRef, megaWeaponRef, modalPausedRef, mouseFireHeldRef,
    performNachtMeleeRef, rangeArmedRef, reviveKeyHeldRef, setIsAds, throwNachtGrenadeRef,
  } = game;

  const onMouseMove = (e: MouseEvent) => {
    if (modalPausedRef.current || coopMenuOpenRef.current) return;
    if (document.pointerLockElement === canvasRef.current) {
      const cam = camRef.current;
      const adsB = adsBlendRef.current;
      const sAds = adsB * adsB * (3 - 2 * adsB);
      const adsSens = 1 - sAds * 0.58;
      cam.angle += e.movementX * 0.0028 * adsSens;
      cam.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, cam.pitch - e.movementY * 0.0018 * adsSens));
    }
  };
  const onWindowPointerUp = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if ((e.buttons & 1) === 0) {
      dragLookRef.current.active = false;
      mouseFireHeldRef.current = false;
    }
    if (e.button === 2 || (e.buttons & 2) === 0) {
      if (adsHeldRef.current) {
        adsHeldRef.current = false;
        setIsAds(false);
      }
    }
  };
  // Chorded LMB while holding RMB (ADS) does not fire pointerdown in Pointer Events; catch it via mousedown
  const onWindowMouseDown = (e: MouseEvent) => {
    if (modalPausedRef.current || coopMenuOpenRef.current) return;
    const ly = layoutRef.current;
    const hasMegaLance =
      ly.megastructure &&
      ((ly.id === 'mega-combat-test-range' || ly.id === 'mega-nacht-test') ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon);
    if (!hasMegaLance) return;
    if (e.button === 3 && ly.id === 'mega-nacht-test') {
      e.preventDefault();
      performNachtMeleeRef.current();
      return;
    }
    if (e.button === 4 && ly.id === 'mega-nacht-test') {
      e.preventDefault();
      throwNachtGrenadeRef.current();
      return;
    }
    if (downedStateRef.current.dead) return;
    if (e.button === 0) {
      mouseFireHeldRef.current = true;
      if (adsHeldRef.current) combatRangeActionsRef.current.fire();
    } else if (e.button === 2 && !downedStateRef.current.downed) {
      adsHeldRef.current = true;
      if (!megaWeaponRef.current.overheated) setIsAds(true);
    }
  };
  const onWindowMouseUp = (e: MouseEvent) => {
    if (e.button === 0 || (e.buttons & 1) === 0) {
      mouseFireHeldRef.current = false;
    }
    if (e.button === 2 || (e.buttons & 2) === 0) {
      if (adsHeldRef.current) {
        adsHeldRef.current = false;
        setIsAds(false);
      }
    }
  };
  const onWindowBlur = () => {
    dragLookRef.current.active = false;
    mouseFireHeldRef.current = false;
    if (adsHeldRef.current) {
      adsHeldRef.current = false;
      setIsAds(false);
    }
  };
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mousedown', onWindowMouseDown);
  window.addEventListener('mouseup', onWindowMouseUp);
  window.addEventListener('pointerup', onWindowPointerUp);
  window.addEventListener('pointercancel', onWindowPointerUp);
  const onWindowAuxClick = (e: MouseEvent) => {
    if ((e.button === 3 || e.button === 4) && layoutRef.current.id === 'mega-nacht-test') {
      e.preventDefault();
    }
  };
  const onReviveKeyDown = (e: KeyboardEvent) => {
    if (e.key.toLowerCase() === 'e') reviveKeyHeldRef.current = true;
  };
  const onReviveKeyUp = (e: KeyboardEvent) => {
    if (e.key.toLowerCase() === 'e') reviveKeyHeldRef.current = false;
  };
  window.addEventListener('auxclick', onWindowAuxClick);
  window.addEventListener('keydown', onReviveKeyDown);
  window.addEventListener('keyup', onReviveKeyUp);
  window.addEventListener('blur', onWindowBlur);
  return () => {
    window.removeEventListener('auxclick', onWindowAuxClick);
    window.removeEventListener('keydown', onReviveKeyDown);
    window.removeEventListener('keyup', onReviveKeyUp);
    window.removeEventListener('blur', onWindowBlur);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mousedown', onWindowMouseDown);
    window.removeEventListener('mouseup', onWindowMouseUp);
    window.removeEventListener('pointerup', onWindowPointerUp);
    window.removeEventListener('pointercancel', onWindowPointerUp);
  };
}
