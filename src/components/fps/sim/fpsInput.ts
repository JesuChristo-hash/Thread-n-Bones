import type { FpsCameraState } from '../../../utils/fpsRenderer';
import type { FpsGame, GamepadState } from '../fpsGame';
import { MAX_PITCH } from '../fpsGeo';

interface ReadPadFrame {
  activePad: Gamepad | null;
  cam: FpsCameraState;
  dt: number;
  forwardIn: number;
  gp: GamepadState;
  gpAxis: (idx: number, dz?: number) => number;
  gpBtn: (idx: number) => boolean;
  menuBlocked: boolean;
  strafeIn: number;
}

/** The gamepad's sticks and buttons, added to what the keys want. */
export function readPad(game: FpsGame, frame: ReadPadFrame) {
  const {
    adsBlendRef, adsHeldRef, combatRangeActionsRef, downedStateRef, gamepadActionsRef, interactTargetRef,
    layout, megaStoryRef, megaWeaponRef, mouseFireHeldRef, nachtSessionRef, performNachtMeleeRef,
    rangeArmedRef, reviveKeyHeldRef, setIsAds, throwNachtGrenadeRef,
  } = game;
  const { activePad, cam, dt, gp, gpAxis, gpBtn, menuBlocked } = frame;
  let { forwardIn, strafeIn } = frame;

  if (menuBlocked) {
    forwardIn = 0;
    strafeIn = 0;
  } else if (activePad) {
    const lx = gpAxis(0, 0.16);
    const ly = gpAxis(1, 0.16);
    forwardIn -= ly;
    strafeIn += lx;

    const rx = gpAxis(2, 0.14);
    const ry = gpAxis(3, 0.14);
    const adsB = adsBlendRef.current;
    const sAds = adsB * adsB * (3 - 2 * adsB);
    const lookSens = 1 - sAds * 0.56;
    if (rx !== 0) {
      cam.angle += Math.sign(rx) * Math.pow(Math.abs(rx), 1.55) * 3.15 * lookSens * dt;
    }
    if (ry !== 0) {
      cam.pitch = Math.max(
        -MAX_PITCH,
        Math.min(MAX_PITCH, cam.pitch - Math.sign(ry) * Math.pow(Math.abs(ry), 1.55) * 2.1 * lookSens * dt)
      );
    }

    const l3Now = gpBtn(10);
    if (l3Now && !gp.l3Prev && -ly > 0.25) gp.sprintLatch = !gp.sprintLatch;
    if (-ly < 0.25) gp.sprintLatch = false;
    gp.l3Prev = l3Now;

    const isNachtPad = layout.id === 'mega-nacht-test';
    const hasMegaPad =
      layout.megastructure &&
      ((layout.id === 'mega-combat-test-range' || isNachtPad)
        ? rangeArmedRef.current
        : megaStoryRef.current.hasMegaWeapon);

    const ltNow = (activePad.buttons[6]?.value ?? 0) > 0.25;
    const rtNow = (activePad.buttons[7]?.value ?? 0) > 0.25;
    if (hasMegaPad && !downedStateRef.current.dead) {
      if (ltNow && !gp.ltPrev && !downedStateRef.current.downed) {
        adsHeldRef.current = true;
        if (!megaWeaponRef.current.overheated) setIsAds(true);
      } else if (!ltNow && gp.ltPrev) {
        if (adsHeldRef.current) {
          adsHeldRef.current = false;
          setIsAds(false);
        }
      }
      if (rtNow && !gp.rtPrev) {
        mouseFireHeldRef.current = true;
        combatRangeActionsRef.current.fire();
      } else if (!rtNow && gp.rtPrev) {
        mouseFireHeldRef.current = false;
      }
    } else {
      if (gp.rtPrev) mouseFireHeldRef.current = false;
      if (gp.ltPrev && adsHeldRef.current) {
        adsHeldRef.current = false;
        setIsAds(false);
      }
    }
    gp.ltPrev = ltNow;
    gp.rtPrev = rtNow;

    const xNow = gpBtn(2);
    if (xNow && !gp.xPrev) {
      reviveKeyHeldRef.current = true;
      if (interactTargetRef.current) {
        gamepadActionsRef.current.interact();
      } else {
        gamepadActionsRef.current.vent();
      }
    } else if (!xNow && gp.xPrev) {
      reviveKeyHeldRef.current = false;
    }
    gp.xPrev = xNow;

    const yNow = gpBtn(3);
    if (yNow && !gp.yPrev && isNachtPad) {
      const owned = nachtSessionRef.current.weapons;
      if (owned.length > 1) {
        const nextSlot = (nachtSessionRef.current.activeWeaponSlot + 1) % owned.length;
        gamepadActionsRef.current.switchWeapon(owned[nextSlot]);
      }
    }
    gp.yPrev = yNow;

    const bNow = gpBtn(1);
    const r3Now = gpBtn(11);
    if (((bNow && !gp.bPrev) || (r3Now && !gp.r3Prev)) && isNachtPad) {
      performNachtMeleeRef.current();
    }
    gp.bPrev = bNow;
    gp.r3Prev = r3Now;

    const rbNow = gpBtn(5);
    if (rbNow && !gp.rbPrev && isNachtPad) {
      throwNachtGrenadeRef.current();
    }
    gp.rbPrev = rbNow;

    const selNow = gpBtn(8);
    if (selNow && !gp.selectPrev && isNachtPad) {
      gamepadActionsRef.current.toggleScoreboard();
    }
    gp.selectPrev = selNow;
  }

  return { forwardIn, strafeIn };
}
