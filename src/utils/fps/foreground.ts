import { WEAPON_DEFS } from '../../data/megaWeapons';
import { getMegaPixelSprites } from '../fpsMegaSprites';
import { hash2d } from '../fpsTextures';
import { wrapRel } from './buffer';
import { beginPixelLayer, drawPapSheenOverSprite, endPixelLayer } from './pixelLayers';
import { getLanternCanvases } from './sanctumSprites';
import type { FramePassContext } from './types';

export function renderForegroundAndDebug(fc: FramePassContext): void {
  const {
    ctx,
    state,
    cam,
    layout,
    theme,
    stalker,
    debugOverlay,
    t,
    flicker,
    invDet,
    camX,
    camY,
    dirX,
    dirY,
    planeX,
    planeY,
    halfH,
    eyeZ,
    mapW,
    mapH,
    W,
    H,
  } = fc;

  // ==========================================================================
  // PASS 4B: DIEGETIC FOREGROUND LANTERN / GLOVED HAND CAGE WORK-LAMP
  // ==========================================================================
  const vmLite = fc.liteMode;
  if (theme.megastructure) {
    const mainCtx = ctx;
    const megaVmLayerCtx = vmLite ? beginPixelLayer(state, W, H) : null;
    {
    const ctx = megaVmLayerCtx ?? mainCtx;
    const bank = getMegaPixelSprites();
    const mw = fc.megaWeapon;
    const hasLance = Boolean(mw?.equipped);
    const pxScale = 3;

    const extraSet = hasLance && mw!.weaponId ? bank.extraWeapons?.[mw!.weaponId] : undefined;
    if (hasLance && extraSet && mw!.weaponId) {
      const wDef = WEAPON_DEFS[mw!.weaponId];
      const r = mw!.recoil ?? 0;
      const isReloading = Boolean(mw!.overheated);
      const relDur = Math.max(0.1, mw!.overheatDuration ?? wDef.reloadSec);
      const relTimer = Math.max(0, mw!.overheatTimer ?? 0);
      const relElapsed = isReloading ? Math.max(0, relDur - relTimer) : 0;
      const smooth01 = (v: number) => {
        const cl = Math.max(0, Math.min(1, v));
        return cl * cl * (3 - 2 * cl);
      };
      const relPoseElapsed = Math.max(0, relElapsed - 0.10);
      const relIn = Math.min(0.22, relDur * 0.28);
      const relOut = Math.min(0.24, relDur * 0.30);
      const reloadPose = isReloading ? smooth01(relPoseElapsed / relIn) * smooth01(relTimer / relOut) : 0;
      const equipRaw = Math.max(0, Math.min(1, mw!.equipAnim ?? 1));
      const equipEase = 1 - Math.pow(1 - equipRaw, 3);
      const equipDropY = (1 - equipEase) * 240;
      const equipShiftX = (1 - equipEase) * 80;
      const rawAds = isReloading || equipRaw < 0.85 ? 0 : Math.max(0, Math.min(1, mw!.ads ?? 0));
      const eAds = smooth01(rawAds);
      const inAdsModel = eAds >= 0.48;
      const hipRaise = inAdsModel ? 1 : smooth01(eAds / 0.48);
      const adsSettle = inAdsModel ? smooth01((eAds - 0.48) / 0.52) : 0;
      const flashHot = mw!.fireFlash > 0.18;
      const isCanvasReady = (cv?: HTMLCanvasElement): cv is HTMLCanvasElement => Boolean(cv && cv.dataset.loaded === '1');
      let cooldownSpr: HTMLCanvasElement | undefined;
      if (isReloading) {
        if (mw!.manualVent) {
          cooldownSpr = isCanvasReady(extraSet.vent) ? extraSet.vent : undefined;
        } else {
          cooldownSpr = isCanvasReady(extraSet.overheat)
            ? extraSet.overheat
            : isCanvasReady(extraSet.vent)
              ? extraSet.vent
              : undefined;
        }
      }
      const hasCooldownArt = Boolean(cooldownSpr);
      const spr = cooldownSpr
        ? cooldownSpr
        : inAdsModel
          ? (flashHot ? extraSet.adsFire : extraSet.adsIdle)
          : (flashHot ? extraSet.hipFire : extraSet.hipIdle);
      const vmScale = inAdsModel ? 1.85 : (wDef.hipScale ?? 1.45);
      const sw = Math.round(spr.width * vmScale);
      const sh = Math.round(spr.height * vmScale);
      const rScale = wDef.recoil * (inAdsModel ? (wDef.adsRecoilMul ?? 1) : 1);
      const kickRaw = r > 0.62 ? 0.84 + ((r - 0.62) / 0.38) * 0.16 : Math.pow(Math.max(0, r) / 0.62, 1.35) * 0.84;
      const kick = r > 0 ? Math.max(0, Math.min(1, kickRaw)) : 0;
      const settle = r > 0 && r < 0.48 ? Math.sin((r / 0.48) * Math.PI) : 0;
      const blastPeak = r > 0.66 ? Math.min(1, (r - 0.66) / 0.24) : 0;
      const blastShakeX = blastPeak > 0 ? Math.sin(t * 178) * (inAdsModel ? 3.2 : 6.2) * blastPeak * rScale : 0;
      const blastShakeY = blastPeak > 0 ? Math.cos(t * 154) * (inAdsModel ? 3.4 : 5.4) * blastPeak * rScale : 0;
      const sprintPose = inAdsModel || isReloading ? 0 : Math.max(0, Math.min(1, (cam.sprintBlend ?? 0) * (1 - hipRaise) * (1 - Math.min(1, r * 1.6))));
      const swayDamp = inAdsModel ? 1 - adsSettle * 0.78 : 1 - hipRaise * 0.35;
      const strideBoost = 1 + sprintPose * 1.35;
      const strideX = Math.sin(state.swayPhase * 0.88) * 7.5 * swayDamp * strideBoost;
      const strideY = (Math.abs(Math.cos(state.swayPhase * 0.88)) * 7.5 * strideBoost + Math.sin(t * 1.85) * 1.6) * swayDamp;
      const landDip = (cam.landingRecoil ?? 0) * (inAdsModel ? 14 : 24);
      const isManualVent = isReloading && Boolean(mw!.manualVent);
      const heatFrac = isReloading ? Math.max(0, Math.min(1, relTimer / relDur)) : 0;
      const lockedDryRattle = isReloading && relElapsed > 0.28 ? r : 0;
      const activeKick = isReloading && relElapsed > 0.28 ? 0 : kick;
      const punchScale = 1 + activeKick * (inAdsModel ? 0.042 : 0.068) * rScale;
      const recoilRot = activeKick * (inAdsModel ? 0.028 : 0.085) * rScale;
      const cooldownShiftX = hasCooldownArt ? reloadPose * -18 : 0;
      const cooldownDropY = hasCooldownArt
        ? reloadPose * 38 + Math.sin(relElapsed * 8.5) * 3.5 * reloadPose
        : reloadPose * 140;
      const cooldownTilt = hasCooldownArt ? reloadPose * 0.11 : reloadPose * 0.26;
      const ventJitterX =
        (isReloading ? Math.sin(t * 54) * (isManualVent ? 3.2 : 5.2) * heatFrac : 0) +
        Math.sin(t * 82) * 5.2 * lockedDryRattle;
      const ventJitterY =
        (isReloading ? Math.cos(t * 46) * (isManualVent ? 2.4 : 4.0) * heatFrac : 0) +
        Math.cos(t * 68) * 3.4 * lockedDryRattle;
      let drawX: number;
      let drawY: number;
      if (inAdsModel) {
        const sight = wDef.adsSight ?? [spr.width * 0.5, spr.height * 0.34];
        const adsRestLeft = Math.round(W * 0.5 - sight[0] * vmScale) + (1 - adsSettle) * 28;
        const adsRestTop = Math.round(H * 0.5 - sight[1] * vmScale) + (1 - adsSettle) * 18;
        drawX = adsRestLeft + Math.max(-14, Math.min(14, state.weaponLagX * 0.24)) + strideX + blastShakeX;
        drawY = adsRestTop + Math.max(-12, Math.min(14, state.weaponLagY * 0.24)) + strideY + landDip + activeKick * 22 * rScale - settle * 6 * rScale + blastShakeY + equipDropY;
      } else {
        const restLeft = Math.round(W - sw + (cam.isTouch ? 18 : 42)) - hipRaise * 140;
        const restTop = Math.round(H - sh + 52) - hipRaise * 18;
        drawX = restLeft + Math.max(-32, Math.min(32, state.weaponLagX * 0.65 * swayDamp)) + strideX + activeKick * 40 * rScale - settle * 10 * rScale + blastShakeX + cooldownShiftX + ventJitterX - sprintPose * 22 + equipShiftX;
        drawY = restTop + Math.max(-20, Math.min(30, state.weaponLagY * 0.65 * swayDamp)) + strideY + landDip + activeKick * 30 * rScale - settle * 8 * rScale + blastShakeY + cooldownDropY + ventJitterY + sprintPose * 28 + equipDropY;
      }
      ctx.save();
      const pivX = drawX + sw * 0.55;
      const pivY = drawY + sh * 0.85;
      if (cooldownTilt !== 0 || sprintPose > 0.01 || activeKick > 0.005) {
        ctx.translate(pivX, pivY);
        ctx.rotate(cooldownTilt + sprintPose * -0.14 + recoilRot);
        ctx.scale(punchScale, punchScale);
        ctx.translate(-pivX, -pivY);
      }
      if (mw!.fireFlash > 0.04) {
        const fx = inAdsModel ? W * 0.5 : drawX + sw * 0.44;
        const fy = inAdsModel ? H * 0.44 : drawY + sh * 0.34;
        const br = 110 * Math.pow(mw!.fireFlash, 0.7);
        const grd = ctx.createRadialGradient(fx, fy, 4, fx, fy, br);
        grd.addColorStop(0, mw?.upgraded ? '#fdf4ff' : wDef.flashCore);
        grd.addColorStop(0.35, mw?.upgraded ? '#d946ef' : wDef.flashColor);
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha = mw!.fireFlash * 0.42;
        ctx.fillStyle = grd;
        ctx.fillRect(fx - br, fy - br, br * 2, br * 2);
        ctx.restore();
      }
      if (isReloading && heatFrac > 0.02) {
        const vx = drawX + sw * 0.48;
        const vy = drawY + sh * 0.42;
        const pulse = 0.65 + 0.35 * Math.sin(t * (isManualVent ? 14 : 20));
        const glowR = sw * (0.48 + 0.12 * pulse);
        const glow = ctx.createRadialGradient(vx, vy, 8, vx, vy, glowR);
        if (isManualVent) {
          glow.addColorStop(0, 'rgba(186, 230, 253, ' + (0.62 * heatFrac * pulse).toFixed(3) + ')');
          glow.addColorStop(0.5, 'rgba(56, 189, 248, ' + (0.30 * heatFrac).toFixed(3) + ')');
        } else {
          glow.addColorStop(0, 'rgba(254, 215, 170, ' + (0.68 * heatFrac * pulse).toFixed(3) + ')');
          glow.addColorStop(0.45, 'rgba(249, 115, 22, ' + (0.38 * heatFrac).toFixed(3) + ')');
          glow.addColorStop(0.75, 'rgba(220, 38, 38, ' + (0.18 * heatFrac).toFixed(3) + ')');
        }
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = glow;
        ctx.fillRect(vx - glowR, vy - glowR, glowR * 2, glowR * 2);
        ctx.restore();
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, Math.round(drawX), Math.round(drawY), sw, sh);
      if (mw?.upgraded) {
        drawPapSheenOverSprite(ctx, spr, Math.round(drawX), Math.round(drawY), sw, sh, t);
      }
      if (isReloading && heatFrac > 0.03) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const px = Math.max(3, Math.round(3 * (vmScale / 1.45)));
        const wispCount = 14;
        for (let i = 0; i < wispCount; i++) {
          const cycle = (t * (isManualVent ? 2.15 : 2.35) + i * (1 / wispCount)) % 1;
          const fade = Math.sin(cycle * Math.PI) * heatFrac;
          if (fade <= 0.03) continue;
          const sideDir = isManualVent ? (i % 2 === 0 ? -1 : 1) : 0;
          const rawX =
            drawX +
            sw * (0.30 + (i % 7) * 0.065) +
            sideDir * cycle * sw * 0.28 +
            Math.sin(t * 7.5 + i * 2.3) * 14 * cycle;
          const rawY = drawY + sh * 0.44 - cycle * (sh * (isManualVent ? 0.30 : 0.48));
          const gx = Math.round(rawX / px) * px;
          const gy = Math.round(rawY / px) * px;
          const stage = cycle < 0.28 ? 1 : cycle < 0.68 ? 2 : 3;
          const outerAlpha = ((isManualVent ? 0.52 : 0.56) * fade).toFixed(3);
          const coreAlpha = ((isManualVent ? 0.72 : 0.76) * fade).toFixed(3);
          ctx.fillStyle = isManualVent
            ? 'rgba(56, 189, 248, ' + outerAlpha + ')'
            : 'rgba(249, 115, 22, ' + outerAlpha + ')';
          if (stage === 1) {
            ctx.fillRect(gx - px, gy, px * 3, px);
            ctx.fillRect(gx, gy - px, px, px * 3);
          } else if (stage === 2) {
            ctx.fillRect(gx - px * 2, gy - px, px * 5, px * 2);
            ctx.fillRect(gx - px, gy - px * 2, px * 3, px * 4);
          } else {
            ctx.fillRect(gx - px * 3, gy - px, px * 6, px * 2);
            ctx.fillRect(gx - px * 2, gy - px * 2, px * 4, px * 4);
            ctx.fillRect(gx - px, gy - px * 3, px * 2, px);
          }
          ctx.fillStyle = isManualVent
            ? 'rgba(240, 249, 255, ' + coreAlpha + ')'
            : 'rgba(254, 240, 138, ' + coreAlpha + ')';
          ctx.fillRect(gx - (stage > 1 ? px : 0), gy - (stage > 1 ? px : 0), px * (stage > 1 ? 2 : 1), px * (stage > 1 ? 2 : 1));
        }
        ctx.restore();
      }
      ctx.restore();
    } else if (hasLance && mw!.weaponId === 'PISTOL') {
      const r = mw!.recoil ?? 0;
      const isReloading = Boolean(mw!.overheated);
      const relDur = Math.max(0.1, mw!.overheatDuration ?? 1.15);
      const relTimer = Math.max(0, mw!.overheatTimer ?? 0);
      const relElapsed = isReloading ? Math.max(0, relDur - relTimer) : 0;
      const relProgress = isReloading ? Math.max(0, Math.min(1, relElapsed / relDur)) : 0;
      const smooth01 = (v: number) => {
        const cl = Math.max(0, Math.min(1, v));
        return cl * cl * (3 - 2 * cl);
      };
      // Brief 0.12s delay after last-round shot so recoil & flash play cleanly before canting to reload
      const relPoseElapsed = Math.max(0, relElapsed - 0.12);
      const relIn = Math.min(0.20, relDur * 0.28);
      const relOut = Math.min(0.22, relDur * 0.30);
      const reloadPose = isReloading ? smooth01(relPoseElapsed / relIn) * smooth01(relTimer / relOut) : 0;
      const magInsertBump =
        isReloading && relProgress > 0.34 && relProgress < 0.64
          ? Math.sin(((relProgress - 0.34) / 0.30) * Math.PI) * 14
          : 0;
      const slideRackBump =
        isReloading && relProgress > 0.72 && relProgress < 0.94
          ? -Math.sin(((relProgress - 0.72) / 0.22) * Math.PI) * 11
          : 0;

      // Cubic draw/equip motion matching Arc-Lance craft
      const equipRaw = Math.max(0, Math.min(1, mw!.equipAnim ?? 1));
      const equipEase = 1 - Math.pow(1 - equipRaw, 3);
      const equipOvershoot =
        equipRaw > 0.65 && equipRaw < 1
          ? Math.sin(((equipRaw - 0.65) / 0.35) * Math.PI) * 12
          : 0;
      const equipDropY = (1 - equipEase) * 240 - equipOvershoot;
      const equipShiftX = (1 - equipEase) * 85;
      const equipCant = (1 - equipEase) * 0.24;

      const rawAds = isReloading || equipRaw < 0.85 ? 0 : Math.max(0, Math.min(1, mw!.ads ?? 0));
      const eAds = smooth01(rawAds);
      const inAdsModel = eAds >= 0.48;
      const hipRaise = inAdsModel ? 1 : smooth01(eAds / 0.48);
      const adsSettle = inAdsModel ? smooth01((eAds - 0.48) / 0.52) : 0;

      const flashHot = mw!.fireFlash > 0.18;
      const spr = inAdsModel
        ? (flashHot ? bank.pistolAdsFire : bank.pistolAdsIdle)
        : (flashHot ? bank.pistolFire : bank.pistolIdle);
      const rearSightSpr = inAdsModel ? bank.pistolAdsRearSight : bank.pistolRearSight;
      const meta = inAdsModel ? bank.pistolAdsMeta : bank.pistolMeta;
      const pistolPxScale = pxScale * 0.76;
      const sw = spr.width * pistolPxScale;
      const sh = spr.height * pistolPxScale;

      // 3-phase crisp ballistic recoil & settle
      const kickRaw = r > 0.60 ? 0.82 + ((r - 0.60) / 0.22) * 0.18 : Math.pow(Math.max(0, r) / 0.60, 1.3) * 0.82;
      const kick = r > 0 ? Math.max(0, Math.min(1, kickRaw)) : 0;
      const settle = r > 0 && r < 0.46 ? Math.sin((r / 0.46) * Math.PI) : 0;
      const blastPeak = r > 0.64 ? (r - 0.64) / 0.18 : 0;
      const blastShakeX = blastPeak > 0 ? Math.sin(t * 175) * (inAdsModel ? 2.4 : 4.5) * blastPeak : 0;
      const blastShakeY = blastPeak > 0 ? Math.cos(t * 150) * (inAdsModel ? 2.6 : 4.0) * blastPeak : 0;

      const sprintPose = inAdsModel || isReloading ? 0 : Math.max(0, Math.min(1, (cam.sprintBlend ?? 0) * (1 - hipRaise) * (1 - Math.min(1, r * 1.6))));
      const swayDamp = inAdsModel ? 1 - adsSettle * 0.78 : 1 - hipRaise * 0.35;
      const strideBoost = 1 + sprintPose * 1.35;
      const strideX = Math.sin(state.swayPhase * 0.88) * 7.5 * swayDamp * strideBoost;
      const strideY = (Math.abs(Math.cos(state.swayPhase * 0.88)) * 7.5 * strideBoost + Math.sin(t * 1.85) * 1.6) * swayDamp;
      const landDip = (cam.landingRecoil ?? 0) * (inAdsModel ? 14 : 24);

      let rawLeft: number;
      let rawTop: number;
      if (inAdsModel) {
        const adsRestLeft = Math.round(W * 0.5 - meta.muzzle[0] * pistolPxScale) + (1 - adsSettle) * 32;
        const adsRestTop = Math.round(H * 0.5 - meta.muzzle[1] * pistolPxScale) + (1 - adsSettle) * 20;
        rawLeft = adsRestLeft + Math.max(-14, Math.min(14, state.weaponLagX * 0.24)) + strideX + blastShakeX;
        rawTop = adsRestTop + Math.max(-12, Math.min(14, state.weaponLagY * 0.24)) + strideY + landDip - kick * 7 + settle * 4 + blastShakeY + equipDropY;
      } else {
        const restLeft = (cam.isTouch ? 645 : 690) - hipRaise * 240;
        const restTop = Math.round(H - sh + 46) - hipRaise * 16;
        rawLeft =
          restLeft +
          Math.max(-32, Math.min(32, state.weaponLagX * 0.65 * swayDamp)) +
          strideX +
          kick * 28 -
          settle * 8 +
          blastShakeX -
          sprintPose * 22 +
          equipShiftX;
        rawTop =
          restTop +
          Math.max(-20, Math.min(30, state.weaponLagY * 0.65 * swayDamp)) +
          strideY +
          landDip -
          kick * 11 +
          settle * 5 +
          blastShakeY +
          reloadPose * 124 +
          magInsertBump +
          slideRackBump +
          sprintPose * 28 +
          equipDropY;
      }
      const snapX = Math.round(rawLeft / pistolPxScale) * pistolPxScale;
      const snapY = Math.round(rawTop / pistolPxScale) * pistolPxScale;

      // Subtle warm muzzle flash screen bounce on opening shot frames
      if (mw!.fireFlash > 0.42 && !vmLite) {
        const washA = ((mw!.fireFlash - 0.42) / 0.58) * 0.10;
        ctx.save();
        ctx.fillStyle = `rgba(253, 224, 71, ${washA.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      ctx.save();
      if (equipCant > 0.002) {
        const ePivotX = snapX + sw * 0.72;
        const ePivotY = snapY + sh * 0.84;
        ctx.translate(ePivotX, ePivotY);
        ctx.rotate(equipCant);
        ctx.translate(-ePivotX, -ePivotY);
      }
      if (!inAdsModel && hipRaise > 0.002) {
        const aPivotX = snapX + sw * 0.52;
        const aPivotY = snapY + sh * 0.68;
        ctx.translate(aPivotX, aPivotY);
        ctx.rotate(-hipRaise * 0.065);
        ctx.translate(-aPivotX, -aPivotY);
      }
      if (!inAdsModel && reloadPose > 0.002) {
        const pX = snapX + sw * 0.56;
        const pY = snapY + sh * 0.82;
        ctx.translate(pX, pY);
        ctx.rotate(-reloadPose * 0.34);
        ctx.translate(-pX, -pY);
      }
      if (!inAdsModel && sprintPose > 0.002) {
        const sX = snapX + sw * 0.68;
        const sY = snapY + sh * 0.82;
        ctx.translate(sX, sY);
        ctx.rotate(-sprintPose * (0.15 + Math.sin(state.swayPhase * 0.88) * 0.04));
        ctx.translate(-sX, -sY);
      }
      if (kick > 0.002) {
        const vpX = snapX + (inAdsModel ? meta.muzzle[0] : 56) * pistolPxScale;
        const vpY = snapY + (inAdsModel ? meta.muzzle[1] : 34.5) * pistolPxScale;
        const sc = 1 + kick * (inAdsModel ? 0.18 : 0.22);
        ctx.translate(vpX, vpY);
        ctx.scale(sc, sc);
        ctx.translate(-vpX, -vpY);

        const kX = snapX + sw * 0.50;
        const kY = snapY + sh * 0.72;
        ctx.translate(kX, kY);
        ctx.rotate(kick * (inAdsModel ? 0.018 : 0.085));
        ctx.translate(-kX, -kY);
      }

      const isPapPistol = Boolean(mw?.upgraded);
      // 1. LAYERED BALLISTIC MUZZLE FLASH & COMPENSATOR PORT JETS (strictly behind sprite)
      if (mw!.fireFlash > 0.04) {
        const fx = snapX + Math.round(meta.muzzle[0]) * pistolPxScale;
        const fy = snapY + Math.round(meta.muzzle[1]) * pistolPxScale;
        const fa = mw!.fireFlash;
        const br = 128 * Math.pow(fa, 0.68);
        if (vmLite) {
          ctx.fillStyle = `rgba(${isPapPistol ? '217, 70, 239' : '245, 158, 11'}, ${(fa * 0.34).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(fx, fy, br * 0.68, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(${isPapPistol ? '250, 232, 255' : '254, 243, 199'}, ${(fa * 0.72).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(fx, fy, br * 0.30, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const grd = ctx.createRadialGradient(fx, fy, 4, fx, fy, br);
          grd.addColorStop(0, 'rgba(255,255,255,0.98)');
          grd.addColorStop(0.24, isPapPistol ? 'rgba(250,232,255,0.88)' : 'rgba(254,243,199,0.88)');
          grd.addColorStop(0.54, isPapPistol ? 'rgba(217,70,239,0.44)' : 'rgba(245,158,11,0.42)');
          grd.addColorStop(1, isPapPistol ? 'rgba(217,70,239,0)' : 'rgba(245,158,11,0)');
          ctx.fillStyle = grd;
          ctx.fillRect(fx - br, fy - br, br * 2, br * 2);
        }

        // Expanding muzzle shock ring
        const expand = 1 - fa;
        const ringR = (10 + expand * 34) * pistolPxScale;
        ctx.save();
        ctx.strokeStyle = `rgba(${isPapPistol ? '245, 208, 254' : '254, 243, 199'}, ${Math.min(0.75, fa * 0.85)})`;
        ctx.lineWidth = Math.max(2, pistolPxScale * 1.6 * fa);
        ctx.beginPath();
        ctx.ellipse(fx, fy, ringR, ringR * 0.76, -0.20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        if (flashHot) {
          const rCore = Math.round((8 + fa * 10) * pistolPxScale);
          ctx.fillStyle = isPapPistol ? '#a21caf' : '#d97706';
          ctx.fillRect(fx - rCore, fy - pistolPxScale * 1.5, rCore * 2, pistolPxScale * 3);
          ctx.fillRect(fx - pistolPxScale * 1.5, fy - rCore, pistolPxScale * 3, rCore * 2);
          ctx.fillStyle = isPapPistol ? '#e879f9' : '#fbbf24';
          const rSub = Math.round(rCore * 0.72);
          ctx.fillRect(fx - rSub, fy - pistolPxScale * 1.5, rSub * 2, pistolPxScale * 3);
          ctx.fillRect(fx - pistolPxScale * 1.5, fy - rSub, pistolPxScale * 3, rSub * 2);
          ctx.fillStyle = '#ffffff';
          const rHot = Math.round(rCore * 0.36);
          ctx.fillRect(fx - rHot, fy - rHot, rHot * 2, rHot * 2);

          // Twin angled compensator gas jets erupting off top-left and top-right ports
          for (const [port, ang] of [
            [meta.compPortL, inAdsModel ? -2.18 : -2.32],
            [meta.compPortR, inAdsModel ? -0.96 : -1.32],
          ] as [[number, number], number][]) {
            const px = snapX + Math.round(port[0]) * pistolPxScale;
            const py = snapY + Math.round(port[1]) * pistolPxScale;
            const jLen = (12 + fa * 16) * pistolPxScale;
            const jx = px + Math.cos(ang) * jLen;
            const jy = py + Math.sin(ang) * jLen;
            ctx.save();
            ctx.lineCap = 'square';
            ctx.strokeStyle = isPapPistol ? '#d946ef' : '#f59e0b';
            ctx.lineWidth = pistolPxScale * 3;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(jx, jy);
            ctx.stroke();
            ctx.strokeStyle = isPapPistol ? '#fae8ff' : '#fef3c7';
            ctx.lineWidth = pistolPxScale * 1.5;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px + Math.cos(ang) * jLen * 0.68, py + Math.sin(ang) * jLen * 0.68);
            ctx.stroke();
            ctx.restore();
          }
        }

        if (fa > 0.52) {
          const stA = Math.min(1, (fa - 0.52) / 0.45);
          const tx = fx + (640 - fx) * 0.68;
          const ty = fy + (360 - fy) * 0.68;
          ctx.save();
          ctx.globalAlpha = stA * 0.80;
          ctx.strokeStyle = isPapPistol ? '#d946ef' : '#f59e0b';
          ctx.lineWidth = 10 * stA;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3 * stA;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Compute diegetic 10-round telemetry strip stages (5 pips x 2 rounds each)
      const maxRounds = Math.max(1, Math.floor(mw!.maxCharge ?? 10));
      const curRounds = Math.max(0, Math.min(maxRounds, Math.floor(mw!.charge ?? 0)));
      const visualSteps = isReloading
        ? Math.max(1, Math.min(10, Math.ceil(relProgress * 10)))
        : curRounds <= 0
          ? 0
          : maxRounds === 10
            ? curRounds
            : Math.max(1, Math.min(10, Math.ceil((curRounds * 10) / maxRounds)));
      const roundRatio = curRounds / maxRounds;
      const lowBlink = Math.sin(t * 20) > -0.15;
      const ledMain = isReloading
        ? '#38bdf8'
        : flashHot
          ? '#fef08a'
          : roundRatio >= 0.5
            ? '#38bdf8'
            : roundRatio >= 0.3
              ? '#f59e0b'
              : (lowBlink ? '#ef4444' : '#f97316');
      const ledCore = isReloading
        ? '#e0f2fe'
        : flashHot
          ? '#ffffff'
          : roundRatio >= 0.5
            ? '#e0f2fe'
            : roundRatio >= 0.3
              ? '#fef3c7'
              : '#fde047';
      const ledGlowRgb = isReloading
        ? '56, 189, 248'
        : roundRatio >= 0.5
          ? '56, 189, 248'
          : roundRatio >= 0.3
            ? '245, 158, 11'
            : '239, 68, 68';
      const activeLedQuads = flashHot ? meta.ledQuadsFire : meta.ledQuads;

      // Ambient subtle LED halos behind sprite so sights & frame edges cleanly mask downward bleed
      if (!vmLite) {
        for (let i = 0; i < activeLedQuads.length; i++) {
          const cellFill = Math.max(0, Math.min(2, visualSteps - i * 2));
          if (cellFill <= 0) continue;
          const q = activeLedQuads[i];
          const cx = snapX + q.center[0] * pistolPxScale;
          const cy = snapY + (q.center[1] - 1.5) * pistolPxScale;
          const haloR = (8 + i * 1.0) * pistolPxScale;
          const haloAlpha = cellFill === 1 ? 0.22 : 0.34;
          const halo = ctx.createRadialGradient(cx, cy, pistolPxScale, cx, cy, haloR);
          halo.addColorStop(0, `rgba(${ledGlowRgb}, ${haloAlpha})`);
          halo.addColorStop(0.55, `rgba(${ledGlowRgb}, ${haloAlpha * 0.25})`);
          halo.addColorStop(1, `rgba(${ledGlowRgb}, 0)`);
          ctx.fillStyle = halo;
          ctx.fillRect(cx - haloR, cy - haloR, haloR * 2, haloR * 2);
        }
      }

      // 2. MAIN SCULPTED PISTOL & HANDS VIEWMODEL SPRITE
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snapX, snapY, sw, sh);
      if (mw?.upgraded) {
        drawPapSheenOverSprite(ctx, spr, snapX, snapY, sw, sh, t);
      }

      const fillPistolQuad = (pts: [number, number][], color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(snapX + pts[0][0] * pistolPxScale, snapY + pts[0][1] * pistolPxScale);
        for (let k = 1; k < pts.length; k++) {
          ctx.lineTo(snapX + pts[k][0] * pistolPxScale, snapY + pts[k][1] * pistolPxScale);
        }
        ctx.closePath();
        ctx.fill();
      };

      // 3. LIVE 5-PIP TOP-SLIDE MAGAZINE TELEMETRY STRIP
      for (let i = 0; i < activeLedQuads.length; i++) {
        const q = activeLedQuads[i];
        const cellFill = Math.max(0, Math.min(2, visualSteps - i * 2));
        fillPistolQuad(q.bezel, '#070a0f');
        fillPistolQuad(q.full, '#141d29');
        if (cellFill > 0) {
          const isHalf = cellFill === 1;
          fillPistolQuad(isHalf ? q.half : q.full, ledMain);
          fillPistolQuad(isHalf ? q.coreHalf : q.coreFull, ledCore);
        }
      }

      // 4. FOREGROUND REAR U-NOTCH IRON SIGHT OVERLAY (cleanly occludes LEDs on both idle & fire)
      ctx.drawImage(rearSightSpr, snapX, snapY, sw, sh);

      // 5. EJECTED SPINNING BRASS SHELL CASING & RISING GUNSMOKE WISPS
      const shotActive = (!isReloading || relElapsed < 0.45) && r > 0.12 && (mw!.fireFlash > 0.01 || r > 0.24);
      if (shotActive) {
        const shellT = Math.max(0, Math.min(1, (0.82 - r) / 0.70));
        if (shellT > 0.02 && shellT < 0.98) {
          const ex0 = snapX + meta.ejectionPort[0] * pistolPxScale;
          const ey0 = snapY + meta.ejectionPort[1] * pistolPxScale;
          const ex = ex0 + shellT * (inAdsModel ? 132 : 112);
          const ey = ey0 - Math.sin(shellT * Math.PI) * 58 + shellT * shellT * 92;
          ctx.save();
          ctx.translate(ex, ey);
          ctx.rotate(shellT * 10.5);
          ctx.fillStyle = '#0d1117';
          ctx.fillRect(-pistolPxScale * 3, -pistolPxScale * 1.5, pistolPxScale * 6, pistolPxScale * 3);
          ctx.fillStyle = '#d97706';
          ctx.fillRect(-pistolPxScale * 2.5, -pistolPxScale, pistolPxScale * 5, pistolPxScale * 2);
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(-pistolPxScale * 2, -pistolPxScale, pistolPxScale * 3, pistolPxScale * 0.8);
          ctx.restore();
        }
      }

      if (r > 0.14 && !flashHot) {
        ctx.save();
        const smokeCount = vmLite ? 2 : 3;
        for (let si = 0; si < smokeCount; si++) {
          const phase = Math.max(0, Math.min(1, (0.72 - r) / 0.58 + si * 0.18));
          if (phase <= 0 || phase >= 1) continue;
          const anchor = si === 0 ? meta.muzzle : meta.compPortL;
          const sx = snapX + Math.round(anchor[0] + Math.sin(t * 5 + si * 2) * 4 - phase * 6) * pistolPxScale;
          const sy = snapY + Math.round(anchor[1] - 4 - phase * 22) * pistolPxScale;
          const sz = (2 + Math.floor(phase * 2.5)) * pistolPxScale;
          ctx.globalAlpha = (1 - phase) * 0.34;
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(sx, sy, sz, sz);
        }
        ctx.restore();
      }

      ctx.restore();
    } else if (hasLance) {
      const r = mw!.recoil ?? 0;
      const isOverheated = Boolean(mw!.overheated);
      const isManualVent = isOverheated && Boolean(mw!.manualVent);
      const heatDur = Math.max(0.1, mw!.overheatDuration ?? 3.1);
      const heatTimer = Math.max(0, mw!.overheatTimer ?? 0);
      const heatFrac = isOverheated ? Math.max(0, Math.min(1, heatTimer / heatDur)) : 0;
      const heatElapsed = isOverheated ? Math.max(0, heatDur - heatTimer) : 0;

      const smooth01 = (v: number) => {
        const cl = Math.max(0, Math.min(1, v));
        return cl * cl * (3 - 2 * cl);
      };
      // Smoothly drop & cant into venting hold, scaling entry/exit smoothly for fast active vents
      const ventIn = Math.min(0.24, heatDur * 0.36);
      const ventOut = Math.min(0.28, heatDur * 0.38);
      const ventPose = isOverheated
        ? smooth01(heatElapsed / ventIn) * smooth01(heatTimer / ventOut)
        : 0;

      // Diegetic dispenser rack-up animation (0 = below frame -> 1 = settled into firing posture)
      const equipRaw = Math.max(0, Math.min(1, mw!.equipAnim ?? 1));
      const equipEase = 1 - Math.pow(1 - equipRaw, 3);
      const equipOvershoot =
        equipRaw > 0.65 && equipRaw < 1
          ? Math.sin(((equipRaw - 0.65) / 0.35) * Math.PI) * 14
          : 0;
      const equipDropY = (1 - equipEase) * 285 - equipOvershoot;
      const equipShiftX = (1 - equipEase) * 110;
      const equipCant = (1 - equipEase) * 0.28;

      // Right-click ADS blend: hip-fire lifts inward over 0..0.48, then swaps to centered down-the-barrel sight model
      const rawAds = isOverheated || equipRaw < 0.85 ? 0 : Math.max(0, Math.min(1, mw!.ads ?? 0));
      const eAds = smooth01(rawAds);
      const inAdsModel = eAds >= 0.48;
      const hipRaise = inAdsModel ? 1 : smooth01(eAds / 0.48);
      const adsSettle = inAdsModel ? smooth01((eAds - 0.48) / 0.52) : 0;

      const spr = inAdsModel
        ? (mw!.fireFlash > 0.14 ? bank.arcLanceAdsFire : bank.arcLanceAdsIdle)
        : (mw!.fireFlash > 0.14 ? bank.arcLanceFire : bank.arcLanceIdle);
      const rearSightSpr = inAdsModel ? bank.arcLanceAdsRearSight : bank.arcLanceRearSight;
      const meta = inAdsModel ? bank.arcLanceAdsMeta : bank.arcLanceMeta;
      const arcPxScale =
        inAdsModel && (spr as HTMLCanvasElement & { __nativeAds?: boolean }).__nativeAds
          ? 2.5
          : pxScale * (((spr as HTMLCanvasElement & { __baseW?: number }).__baseW || spr.width) / spr.width) * (inAdsModel ? 1.08 : 1.07);
      const sw = spr.width * arcPxScale;
      const sh = spr.height * arcPxScale;

      // Once settled into the venting pose, dry-fire pulls rattle the locked breech instead of lifting the muzzle
      const lockedDryRattle = isOverheated && heatElapsed > 0.32 ? r : 0;
      const activeRecoil = isOverheated && heatElapsed > 0.32 ? 0 : r;

      // 3-phase heavy plasma-cannon recoil:
      // 1) Instant violent full-chassis slam straight back into the shoulder
      // 2) Brief hydraulic buffer dwell near peak compression
      // 3) Weighted forward return with a subtle settle dip back onto target
      const kickRaw = activeRecoil > 0.72
        ? 0.86 + ((activeRecoil - 0.72) / 0.28) * 0.14
        : Math.pow(activeRecoil / 0.72, 1.35) * 0.86;
      const kick = activeRecoil > 0 ? Math.max(0, Math.min(1, kickRaw)) : 0;
      const settle = activeRecoil > 0 && activeRecoil < 0.55
        ? Math.sin((activeRecoil / 0.55) * Math.PI)
        : 0;
      const blastPeak = activeRecoil > 0.76 ? (activeRecoil - 0.76) / 0.24 : 0;
      const blastShakeX = blastPeak > 0 ? Math.sin(t * 165) * (inAdsModel ? 3.2 : 6.5) * blastPeak : 0;
      const blastShakeY = blastPeak > 0 ? Math.cos(t * 142) * (inAdsModel ? 3.4 : 5.2) * blastPeak : 0;

      // Heavy two-handed carry sway & pronounced sprint pump (pulls out cleanly on ADS, fire, or overheat)
      const sprintPose = inAdsModel || isOverheated ? 0 : Math.max(0, Math.min(1, (cam.sprintBlend ?? 0) * (1 - hipRaise) * (1 - Math.min(1, r * 1.6))));
      const swayDamp = inAdsModel ? 1 - adsSettle * 0.72 : 1 - hipRaise * 0.35;
      const strideBoost = 1 + sprintPose * 1.35;
      const strideX = Math.sin(state.swayPhase * 0.88) * 9.0 * swayDamp * strideBoost;
      const strideY = (Math.abs(Math.cos(state.swayPhase * 0.88)) * 9.0 * strideBoost + Math.sin(t * 1.85) * 2.0) * swayDamp;
      const sprintShiftX = -sprintPose * 26;
      const sprintDropY = sprintPose * 30;
      const sprintCant = -sprintPose * (0.13 + Math.sin(state.swayPhase * 0.88) * 0.035);
      const landDip = (cam.landingRecoil ?? 0) * (inAdsModel ? 18 : 32);

      // Distinct low-ready venting cant + slow venting heave + steam tremor & locked dry-fire rattle
      const ventShiftX = ventPose * 12;
      const ventDropY = ventPose * 68 + Math.sin(t * 2.7) * 4.5 * ventPose;
      const ventJitterX =
        (isOverheated ? Math.sin(t * 50) * (isManualVent ? 3.0 : 4.8) * heatFrac : 0) +
        Math.sin(t * 78) * 5.0 * lockedDryRattle;
      const ventJitterY =
        (isOverheated ? Math.cos(t * 43) * (isManualVent ? 2.2 : 3.6) * heatFrac : 0) +
        Math.cos(t * 64) * 3.0 * lockedDryRattle;

      let rawLeft: number;
      let rawTop: number;
      if (inAdsModel) {
        // Lock ADS front sight notch (meta.muzzle) directly onto viewport center (W/2, H/2)
        const adsRestLeft = Math.round(W * 0.5 - meta.muzzle[0] * arcPxScale) + (1 - adsSettle) * 28;
        const adsRestTop = Math.round(H * 0.5 - meta.muzzle[1] * arcPxScale) + (1 - adsSettle) * 18;
        rawLeft =
          adsRestLeft +
          Math.max(-18, Math.min(18, state.weaponLagX * 0.28)) +
          strideX +
          blastShakeX;
        rawTop =
          adsRestTop +
          Math.max(-14, Math.min(18, state.weaponLagY * 0.28)) +
          strideY +
          landDip -
          kick * 6 +
          settle * 4 +
          blastShakeY;
      } else {
        // Hip-fire rest smoothly lifting inward during first half of ADS raise
        const restLeft = Math.round(W - sw + (cam.isTouch ? 18 : 42)) - hipRaise * 64;
        const restTop = Math.round(H - sh + 68) - hipRaise * 22;
        rawLeft =
          restLeft +
          Math.max(-38, Math.min(38, state.weaponLagX * (1 - ventPose * 0.28) * 0.72 * swayDamp)) +
          strideX +
          kick * 58 -
          settle * 14 +
          blastShakeX +
          ventShiftX +
          ventJitterX +
          sprintShiftX +
          equipShiftX;
        rawTop =
          restTop +
          Math.max(-22, Math.min(34, state.weaponLagY * 0.7 * swayDamp)) +
          strideY +
          landDip -
          kick * 12 +
          settle * 8 +
          blastShakeY +
          ventDropY +
          ventJitterY +
          sprintDropY +
          equipDropY;
      }
      const snapX = Math.round(rawLeft / arcPxScale) * arcPxScale;
      const snapY = Math.round(rawTop / arcPxScale) * arcPxScale;

      // Brief ambient cyan concussion wash on the opening blast frames
      if (mw!.fireFlash > 0.35) {
        const washA = ((mw!.fireFlash - 0.35) / 0.65) * 0.14;
        ctx.save();
        ctx.fillStyle = `rgba(125, 211, 252, ${washA.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      ctx.save();
      // Heavy mechanical tilt while heaving the Arc-Lance up from the dispenser
      if (equipCant > 0.002) {
        const ePivotX = snapX + sw * 0.78;
        const ePivotY = snapY + sh * 0.82;
        ctx.translate(ePivotX, ePivotY);
        ctx.rotate(equipCant);
        ctx.translate(-ePivotX, -ePivotY);
      }

      // Subtle inward shoulder roll during the hip-to-ADS raise transition
      if (!inAdsModel && hipRaise > 0.002) {
        const aPivotX = snapX + sw * 0.55;
        const aPivotY = snapY + sh * 0.65;
        ctx.translate(aPivotX, aPivotY);
        ctx.rotate(-hipRaise * 0.065);
        ctx.translate(-aPivotX, -aPivotY);
      }

      // Pronounced angled low-ready sprint carry cant
      if (!inAdsModel && Math.abs(sprintCant) > 0.002) {
        const sPivotX = snapX + sw * 0.72;
        const sPivotY = snapY + sh * 0.80;
        ctx.translate(sPivotX, sPivotY);
        ctx.rotate(sprintCant);
        ctx.translate(-sPivotX, -sPivotY);
      }

      // 1. Overheat venting hold pivoted off the rear stock
      if (ventPose > 0.002 || lockedDryRattle > 0.002) {
        const vPivotX = snapX + sw * 0.85;
        const vPivotY = snapY + sh * 0.78;
        ctx.translate(vPivotX, vPivotY);
        ctx.rotate(-ventPose * 0.23 + lockedDryRattle * 0.018);
        const vSc = 1 + ventPose * 0.07;
        ctx.scale(vSc, vSc);
        ctx.translate(-vPivotX, -vPivotY);
      }

      // 2. Heavy full-chassis Z-compression along the barrel's vanishing axis
      if (kick > 0.002) {
        if (inAdsModel) {
          // Pure straight-back bore compression into the cheek/shoulder while sighting down the barrel
          const vpX = snapX + meta.muzzle[0] * arcPxScale;
          const vpY = snapY + meta.muzzle[1] * arcPxScale;
          const zSc = 1 + kick * 0.28;
          ctx.translate(vpX, vpY);
          ctx.scale(zSc, zSc);
          ctx.translate(-vpX, -vpY);
        } else {
          const vpX = snapX + 24 * arcPxScale;
          const vpY = snapY + 42 * arcPxScale;
          const zSc = 1 + kick * 0.30;
          ctx.translate(vpX, vpY);
          ctx.scale(zSc, zSc);
          ctx.translate(-vpX, -vpY);

          const rPivotX = snapX + sw * 0.58;
          const rPivotY = snapY + sh * 0.66;
          ctx.translate(rPivotX, rPivotY);
          ctx.rotate(kick * 0.022);
          ctx.translate(-rPivotX, -rPivotY);
        }
      }

      const maxCharge = Math.max(1, Math.floor(mw!.maxCharge ?? 12));
      const rawChargeCount = Math.max(0, Math.min(maxCharge, Math.floor(mw!.charge ?? 0)));
      const chargeCount =
        equipRaw < 0.98
          ? Math.min(rawChargeCount, Math.floor(Math.max(0, (equipRaw - 0.25) / 0.65) * maxCharge))
          : rawChargeCount;

      // Subtle cyan rail ignition flash as the Arc-Lance locks into ready posture
      if (equipRaw > 0.62 && equipRaw < 0.96) {
        const ign = Math.sin(((equipRaw - 0.62) / 0.34) * Math.PI);
        const ix = snapX + Math.round(meta.muzzle[0]) * arcPxScale;
        const iy = snapY + Math.round(meta.muzzle[1]) * arcPxScale;
        const iR = (38 + ign * 52) * arcPxScale * 0.45;
        if (vmLite) {
          ctx.fillStyle = `rgba(125, 211, 252, ${(ign * 0.48).toFixed(3)})`;
          ctx.fillRect(ix - iR * 0.65, iy - iR * 0.65, iR * 1.3, iR * 1.3);
        } else {
          const ig = ctx.createRadialGradient(ix, iy, 2, ix, iy, iR);
          ig.addColorStop(0, `rgba(224, 242, 254, ${(ign * 0.75).toFixed(3)})`);
          ig.addColorStop(0.5, `rgba(56, 189, 248, ${(ign * 0.35).toFixed(3)})`);
          ig.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = ig;
          ctx.fillRect(ix - iR, iy - iR, iR * 2, iR * 2);
        }
      }
      const flashHot = mw!.fireFlash > 0.14;
      const isPapArc = Boolean(mw?.upgraded);

      // 1. HEAVY ARC-PLASMA MUZZLE BLAST, SHOCK RING & FORKED LIGHTNING — strictly BEHIND gun silhouette
      if (mw!.fireFlash > 0.04) {
        const fx = snapX + Math.round(meta.muzzle[0]) * arcPxScale;
        const fy = snapY + Math.round(meta.muzzle[1]) * arcPxScale;
        const fAlpha = mw!.fireFlash;
        const blastR = 235 * Math.pow(fAlpha, 0.65);
        if (vmLite) {
          ctx.fillStyle = `rgba(${isPapArc ? '217, 70, 239' : '56, 189, 248'}, ${(fAlpha * 0.35).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(fx, fy, blastR * 0.72, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(${isPapArc ? '250, 232, 255' : '224, 242, 254'}, ${(fAlpha * 0.75).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(fx, fy, blastR * 0.32, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const grad = ctx.createRadialGradient(fx, fy, 6, fx, fy, blastR);
          grad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
          grad.addColorStop(0.20, isPapArc ? 'rgba(250, 232, 255, 0.86)' : 'rgba(224, 242, 254, 0.84)');
          grad.addColorStop(0.48, isPapArc ? 'rgba(217, 70, 239, 0.44)' : 'rgba(56, 189, 248, 0.42)');
          grad.addColorStop(0.78, isPapArc ? 'rgba(147, 51, 234, 0.15)' : 'rgba(2, 132, 199, 0.14)');
          grad.addColorStop(1, isPapArc ? 'rgba(147, 51, 234, 0)' : 'rgba(2, 132, 199, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(fx - blastR, fy - blastR, blastR * 2, blastR * 2);
        }

        // Expanding ionized shockwave ring around muzzle on discharge
        const expand = 1 - fAlpha;
        const ringR = (16 + expand * 54) * arcPxScale;
        ctx.save();
        ctx.strokeStyle = `rgba(${isPapArc ? '245, 208, 254' : '186, 230, 253'}, ${Math.min(0.85, fAlpha * 0.95)})`;
        ctx.lineWidth = Math.max(2, arcPxScale * 2 * fAlpha);
        ctx.beginPath();
        ctx.ellipse(fx, fy, ringR, ringR * 0.72, -0.25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Big pixel-crisp plasma flare + jagged branching discharge arcs
        if (flashHot) {
          const rCore = Math.round((11 + fAlpha * 14) * arcPxScale);
          ctx.fillStyle = isPapArc ? '#9333ea' : '#0284c7';
          ctx.fillRect(fx - rCore, fy - arcPxScale * 2, rCore * 2, arcPxScale * 4);
          ctx.fillRect(fx - arcPxScale * 2, fy - rCore, arcPxScale * 4, rCore * 2);
          ctx.fillStyle = isPapArc ? '#e879f9' : '#38bdf8';
          const rSub = Math.round(rCore * 0.75);
          ctx.fillRect(fx - rSub, fy - arcPxScale * 2, rSub * 2, arcPxScale * 4);
          ctx.fillRect(fx - arcPxScale * 2, fy - rSub, arcPxScale * 4, rSub * 2);
          ctx.fillStyle = '#ffffff';
          const rHot = Math.round(rCore * 0.42);
          ctx.fillRect(fx - rHot, fy - rHot, rHot * 2, rHot * 2);

          // 5 jagged plasma discharge tendrils lashing out from the prong gap
          const tick = Math.floor(t * 48);
          ctx.save();
          ctx.lineCap = 'square';
          const tendrilCount = vmLite ? 3 : 5;
          for (let ai = 0; ai < tendrilCount; ai++) {
            const ang = -2.6 + ai * 0.82 + (((tick * 17 + ai * 31) % 7) - 3) * 0.08;
            const len = (22 + ((tick * 13 + ai * 19) % 16)) * arcPxScale * fAlpha;
            const mx = fx + Math.cos(ang) * len * 0.52 + (((tick + ai * 7) % 5) - 2) * arcPxScale * 2;
            const my = fy + Math.sin(ang) * len * 0.52 + (((tick * 3 + ai) % 5) - 2) * arcPxScale * 2;
            const ex = fx + Math.cos(ang) * len;
            const ey = fy + Math.sin(ang) * len;
            ctx.strokeStyle = isPapArc ? '#e879f9' : '#38bdf8';
            ctx.lineWidth = arcPxScale * 2;
            ctx.beginPath();
            ctx.moveTo(fx, fy);
            ctx.lineTo(mx, my);
            ctx.lineTo(ex, ey);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = arcPxScale;
            ctx.stroke();
          }
          ctx.restore();
        }


      }

      // 2. IDLE PRONG ELECTRIC ARC — drawn BEHIND the gun sprite inside the open fork gap
      //    Off during overheat lockout; warns amber-red when on the final cell (charge === 1)
      if (!isOverheated && chargeCount > 0 && !flashHot) {
        const tick = Math.floor(t * 18);
        const j1 = ((tick * 13 + 5) % 3) - 1;
        const j2 = ((tick * 29 + 7) % 3) - 1;
        const xL = snapX + Math.round(meta.prongL[0]) * arcPxScale;
        const xR = snapX + Math.round(meta.prongR[0]) * arcPxScale;
        const yBase = snapY + Math.round((meta.prongL[1] + meta.prongR[1]) * 0.5) * arcPxScale;
        const midX = Math.round((xL + xR) * 0.5);
        const lowWarn = chargeCount <= 2;
        ctx.fillStyle = lowWarn ? '#f97316' : '#38bdf8';
        ctx.fillRect(xL, yBase + j1 * arcPxScale, Math.max(arcPxScale, midX - xL), arcPxScale);
        ctx.fillRect(midX, yBase + j2 * arcPxScale, Math.max(arcPxScale, xR - midX), arcPxScale);
        ctx.fillStyle = lowWarn ? '#fef08a' : '#e0f2fe';
        ctx.fillRect(midX - arcPxScale, yBase + j1 * arcPxScale, arcPxScale * 2, arcPxScale);
      }

      // Compute diegetic thermal stage colors BEFORE drawing weapon sprite so ambient LED halos
      // render strictly BEHIND the solid metal silhouette (zero glow bleed through the sight wall)
      const chargeRatio = chargeCount / maxCharge;
      const redBlink = Math.sin(t * (chargeCount <= 2 ? 22 : 14)) > -0.15;
      const pipCount = Math.max(1, meta.ledQuads.length);
      const totalSteps = pipCount * 2;
      const heatStepsLeft = isOverheated
        ? isManualVent
          ? Math.max(1, Math.min(totalSteps, Math.ceil((1 - heatFrac) * totalSteps)))
          : Math.max(1, Math.min(totalSteps, Math.ceil(heatFrac * totalSteps)))
        : 0;
      const visualChargeSteps =
        chargeCount <= 0
          ? 0
          : maxCharge === totalSteps
            ? chargeCount
            : Math.max(1, Math.min(totalSteps, Math.ceil((chargeCount * totalSteps) / maxCharge)));
      const isCoolBand = chargeRatio >= 0.5;
      const isWarmBand = chargeRatio >= 0.25 && chargeRatio < 0.5;
      const activePool = isOverheated ? heatStepsLeft : visualChargeSteps;

      const stageMain = isManualVent
        ? '#38bdf8'
        : isOverheated
          ? (redBlink ? '#ef4444' : '#b91c1c')
          : flashHot
            ? '#fef08a'
            : isCoolBand
              ? '#38bdf8'
              : isWarmBand
                ? '#f59e0b'
                : (redBlink ? '#ef4444' : '#f97316');
      const stageCore = isManualVent
        ? '#e0f2fe'
        : isOverheated
          ? (redBlink ? '#fecaca' : '#f87171')
          : flashHot
            ? '#ffffff'
            : isCoolBand
              ? '#e0f2fe'
              : isWarmBand
                ? '#fef3c7'
                : '#fde047';
      const stageGlowRgb = isManualVent
        ? '56, 189, 248'
        : isOverheated
          ? '239, 68, 68'
          : isCoolBand
            ? '56, 189, 248'
            : isWarmBand
              ? '245, 158, 11'
              : '239, 68, 68';

      // 2B. AMBIENT BRIDGE LED HALOS — drawn behind the rifle so the sight block & bridge cleanly mask them
      if (!vmLite) for (let i = 0; i < pipCount; i++) {
        const cellFill = Math.max(0, Math.min(2, activePool - i * 2));
        if (cellFill <= 0) continue;
        const q = meta.ledQuads[i];
        if (!q) continue;
        const isHalf = cellFill === 1;
        const cx = snapX + q.center[0] * arcPxScale;
        const cy = snapY + (q.center[1] - 2) * arcPxScale;
        const haloR = (9 + i * 1.1) * arcPxScale;
        const haloAlpha = isOverheated ? (isHalf ? 0.30 : 0.48) : (isHalf ? 0.24 : 0.40);
        const halo = ctx.createRadialGradient(cx, cy, arcPxScale, cx, cy, haloR);
        halo.addColorStop(0, `rgba(${stageGlowRgb}, ${haloAlpha})`);
        halo.addColorStop(0.55, `rgba(${stageGlowRgb}, ${haloAlpha * 0.28})`);
        halo.addColorStop(1, `rgba(${stageGlowRgb}, 0)`);
        ctx.fillStyle = halo;
        ctx.fillRect(cx - haloR, cy - haloR, haloR * 2, haloR * 2);
      }

      // 3. WEAPON VIEWMODEL SPRITE (cleanly occludes flash, idle arc & downward LED bloom behind solid metal)
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snapX, snapY, sw, sh);
      if (mw?.upgraded) {
        drawPapSheenOverSprite(ctx, spr, snapX, snapY, sw, sh, t);
      }

      const fillQuad = (pts: [number, number][], color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(snapX + pts[0][0] * arcPxScale, snapY + pts[0][1] * arcPxScale);
        for (let k = 1; k < pts.length; k++) {
          ctx.lineTo(snapX + pts[k][0] * arcPxScale, snapY + pts[k][1] * arcPxScale);
        }
        ctx.closePath();
        ctx.fill();
      };

      // 4A. Perspective-Aligned 6-Cell Top Bridge Capacitor Strip (crisp recessed cells, zero side bleed)
      for (let i = 0; i < pipCount; i++) {
        const q = meta.ledQuads[i];
        if (!q) continue;
        const cellFill = Math.max(0, Math.min(2, activePool - i * 2));

        fillQuad(q.bezel, '#070a0f');
        fillQuad(q.full, '#141d29');

        if (cellFill > 0) {
          const isHalf = cellFill === 1;
          fillQuad(isHalf ? q.half : q.full, stageMain);
          fillQuad(isHalf ? q.coreHalf : q.coreFull, stageCore);
        }
      }

      // 4B. Perspective-Aligned Underside Ammo Cartridge Cells (flush inside slanted magazine window)
      for (let ci = 0; ci < meta.cartridgeQuads.length; ci++) {
        const cq = meta.cartridgeQuads[ci];
        if (!cq) continue;
        const cellFill = Math.max(0, Math.min(2, activePool - ci * 2));
        fillQuad(cq.full, '#0d1520');
        if (cellFill > 0) {
          const isHalf = cellFill === 1;
          fillQuad(isHalf ? cq.half : cq.full, stageMain);
          fillQuad(isHalf ? cq.coreHalf : cq.coreFull, stageCore);
        }
      }

      // 4C. Perspective-Aligned Flank Power Conduit (3 clean segments broken behind the steel clamps)
      for (const seg of meta.conduitQuads) {
        if (activePool > 0 || isOverheated) {
          fillQuad(seg.outer, stageMain);
          fillQuad(seg.core, stageCore);
        } else {
          fillQuad(seg.outer, '#121b26');
        }
      }

      // 4D. Pixel-Exact Cooling Louvers Glow on Redline / Overheat
      if (isOverheated || chargeCount <= 2) {
        const ventAlpha = isOverheated
          ? Math.min(1, 0.25 + heatFrac * 0.95)
          : (redBlink ? 0.92 : 0.42);
        ctx.save();
        ctx.globalAlpha = ventAlpha;
        const ventGlowSpr = isOverheated ? meta.ventGlowHot : meta.ventGlowWarn;
        if (ventGlowSpr) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(ventGlowSpr, snapX, snapY, sw, sh);
        } else {
          for (const vq of meta.ventQuads) {
            fillQuad(vq, isOverheated ? '#f97316' : '#ef4444');
          }
        }
        ctx.restore();
      }

      // 4E. Foreground U-Shaped Rear Iron Sight — always occludes top LED cells & glow halos
      ctx.drawImage(rearSightSpr, snapX, snapY, sw, sh);

      // 4F. Dramatic Steam/Coolant Jets from Vents & Coils During Overheat / Manual Vent
      if (isOverheated && heatFrac > 0.04) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let si = 0; si < 14; si += vmLite ? 2 : 1) {
          const phase = (t * (isManualVent ? 2.1 : 1.85) + si * 0.137) % 1;
          if (!meta.vents.length) break;
          const vAnchor = meta.vents[si % meta.vents.length];
          const sideBlast = isManualVent ? (si % 2 === 0 ? -1 : 1) * phase * 22 : 0;
          const sx =
            snapX +
            Math.round(vAnchor[0] - 4 + sideBlast + Math.sin(t * 4.2 + si * 2.1) * 9 - phase * 10) * arcPxScale;
          const sy = snapY + Math.round(vAnchor[1] - 4 - phase * (isManualVent ? 34 : 52)) * arcPxScale;
          const pSize = (3.5 + Math.floor(phase * 5)) * arcPxScale;
          const alpha = (1 - phase) * Math.min(1, heatFrac * 1.8) * 0.68;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = isManualVent
            ? phase < 0.3 ? '#e0f2fe' : '#38bdf8'
            : phase < 0.25 ? '#fef08a' : phase < 0.6 ? '#fb923c' : '#cbd5e1';
          ctx.fillRect(sx, sy, pSize, pSize);
        }
        ctx.restore();
      }

      ctx.restore();
    } else {
      const ledOn = Math.sin(t * 2.2) > -0.6;
      const spr = ledOn ? bank.workLampOn : bank.workLampDim;
      const wMeta = bank.workLampMeta;
      const sw = spr.width * pxScale;
      const sh = spr.height * pxScale;
      const landDip = (cam.landingRecoil ?? 0) * 26;
      const strideX = Math.sin(state.swayPhase * 0.88) * 7.5;
      const strideY = Math.abs(Math.cos(state.swayPhase * 0.88)) * 8.0 + Math.sin(t * 1.9) * 1.8;
      // Grounded cleanly through bottom edge (y=316..784) so steep forearm never detaches on sway/jump
      const restLeft = cam.isTouch ? 768 : 836;
      const rawLeft =
        restLeft +
        Math.max(-34, Math.min(34, state.lanternLagX * 0.9)) +
        strideX;
      const rawTop =
        316 +
        Math.max(-22, Math.min(34, state.lanternLagY * 0.82)) +
        strideY +
        landDip;
      const snapX = Math.round(rawLeft / pxScale) * pxScale;
      const snapY = Math.round(rawTop / pxScale) * pxScale;

      ctx.save();
      // Subtle pendulum carry tilt on turns & footsteps pivoted off the wrist/forearm
      const lampTilt = Math.max(-0.045, Math.min(0.045, state.lanternLagX * 0.0012 + strideX * 0.0014));
      if (Math.abs(lampTilt) > 0.001) {
        const pivotX = snapX + sw * 0.78;
        const pivotY = snapY + sh * 0.88;
        ctx.translate(pivotX, pivotY);
        ctx.rotate(lampTilt);
        ctx.translate(-pivotX, -pivotY);
      }

      // Soft atmospheric cold-phosphor bloom strictly BEHIND the cage & steel housing
      const bx = snapX + Math.round(wMeta.bulb[0]) * pxScale;
      const by = snapY + Math.round(wMeta.bulb[1]) * pxScale;
      const lampPulse = Math.max(0.45, Math.min(1.08, fc.lanStrength / 0.68)) * (0.97 + 0.03 * Math.sin(t * 19.5));
      const glowR = 135 * lampPulse;
      if (vmLite) {
        ctx.fillStyle = `rgba(147, 197, 253, ${(0.16 * lampPulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bx, by, glowR * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(218, 238, 255, ${(0.30 * lampPulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bx, by, glowR * 0.34, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const grad = ctx.createRadialGradient(bx, by, 14, bx, by, glowR);
        grad.addColorStop(0, `rgba(218, 238, 255, ${0.42 * lampPulse})`);
        grad.addColorStop(0.36, `rgba(147, 197, 253, ${0.22 * lampPulse})`);
        grad.addColorStop(0.72, `rgba(96, 165, 250, ${0.08 * lampPulse})`);
        grad.addColorStop(1, 'rgba(96, 165, 250, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(bx - glowR, by - glowR, glowR * 2, glowR * 2);
      }

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snapX, snapY, sw, sh);
      ctx.restore();
    }
    }
    if (megaVmLayerCtx) endPixelLayer(mainCtx, state, W, H);
    // CO-OP FOOT RING + FACING ARROW
    const footMarkers = (state as any)._coopMarkerFrame === t ? ((state as any)._coopFootMarkers as any[]) : null;
    if (footMarkers && footMarkers.length > 0) {
      const horizScreenY = fc.horizonRow * (H / fc.BUF_H);
      const projPt = (m: any, wx: number, wy: number, wz: number) => {
        const rx = wx - m.camX;
        const ry = wy - m.camY;
        const ty = m.invDetBuf * (-m.planeY * rx + m.planeX * ry);
        if (ty <= 0.18) return null;
        const tx = m.invDetBuf * (m.dirY * rx - m.dirX * ry);
        return {
          x: W * 0.5 * (1 + tx / ty),
          y: horizScreenY + ((m.eyeZ - wz) * fc.projScreenH) / ty,
        };
      };
      mainCtx.save();
      for (const m of footMarkers) {
        const ringR = m.downed ? 0.52 : 0.42;
        const ringZ = m.floorZ + 0.03;
        const segs = 20;
        const alpha = Math.max(0.28, Math.min(0.88, 1.15 - m.dist * 0.045));
        mainCtx.strokeStyle = m.color;
        mainCtx.fillStyle = m.color;
        mainCtx.lineWidth = Math.max(1.5, Math.min(3.5, 9 / Math.max(1.5, m.dist)));
        mainCtx.globalAlpha = alpha * (m.downed ? 0.65 + 0.35 * Math.sin(t * 9) : 0.85);
        mainCtx.beginPath();
        let started = false;
        for (let s = 0; s <= segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          const pt = projPt(m, m.wx + Math.cos(a) * ringR, m.wy + Math.sin(a) * ringR, ringZ);
          if (!pt) {
            started = false;
            continue;
          }
          if (!started) {
            mainCtx.moveTo(pt.x, pt.y);
            started = true;
          } else {
            mainCtx.lineTo(pt.x, pt.y);
          }
        }
        mainCtx.stroke();
        // Forward-facing chevron / caret
        const tip = projPt(m, m.wx + Math.cos(m.angle) * (ringR + 0.34), m.wy + Math.sin(m.angle) * (ringR + 0.34), ringZ);
        const wingL = projPt(m, m.wx + Math.cos(m.angle - 0.55) * (ringR + 0.04), m.wy + Math.sin(m.angle - 0.55) * (ringR + 0.04), ringZ);
        const wingR = projPt(m, m.wx + Math.cos(m.angle + 0.55) * (ringR + 0.04), m.wy + Math.sin(m.angle + 0.55) * (ringR + 0.04), ringZ);
        if (tip && wingL && wingR) {
          mainCtx.globalAlpha = Math.min(1, alpha * 1.15);
          mainCtx.beginPath();
          mainCtx.moveTo(tip.x, tip.y);
          mainCtx.lineTo(wingL.x, wingL.y);
          mainCtx.lineTo(wingR.x, wingR.y);
          mainCtx.closePath();
          mainCtx.fill();
        }
      }
      mainCtx.restore();
    }
    // OVERHEAD LANTERN BUTT-END MELEE BASH
    const mSwing = fc.megaWeapon?.meleeSwing ?? 0;
    if (mSwing > 0.01) {
      const lanternFrames = getLanternCanvases(theme);
      if (lanternFrames.length > 0) {
        const lImg = lanternFrames[Math.abs(Math.floor(flicker * 9)) % lanternFrames.length];
        const p = 1 - Math.max(0, Math.min(1, mSwing)); // 0 -> 1 through swing
        const strike = p < 0.38 ? p / 0.38 : 1 - (p - 0.38) / 0.62;
        const ease = strike * strike * (3 - 2 * strike);
        const pxScale = 3.8 + ease * 1.1;
        const lw = lImg.width * pxScale;
        const lh = lImg.height * pxScale;
        const cx = W * (0.72 - ease * 0.30);
        const cy = H * (0.14 + ease * 0.56);
        const rot = 2.35 + ease * 1.05; // inverted overhead bash with butt end leading
        mainCtx.save();
        mainCtx.imageSmoothingEnabled = false;
        mainCtx.globalAlpha = Math.min(1, mSwing * 2.2);
        // Subtle motion-trail ghost on the downswing
        if (p < 0.45) {
          mainCtx.save();
          mainCtx.globalAlpha = 0.28 * mSwing;
          mainCtx.translate(cx + 34, cy - 42);
          mainCtx.rotate(rot - 0.28);
          mainCtx.drawImage(lImg, -lw * 0.5, -lh * 0.5, lw, lh);
          mainCtx.restore();
        }
        mainCtx.translate(cx, cy);
        mainCtx.rotate(rot);
        mainCtx.drawImage(lImg, -lw * 0.5, -lh * 0.5, lw, lh);
        mainCtx.restore();
      }
    }
  } else {
    const baseX =
      (cam.isTouch ? 945 : 1090) +
      state.lanternLagX +
      Math.sin(state.swayPhase * 0.85) * 4.5;
    const baseY = 674 + state.lanternLagY + Math.abs(Math.cos(state.swayPhase * 0.85)) * 5.5;
    const swingAngle = state.lanternLagX * 0.0045 + Math.sin(state.swayPhase * 0.85) * 0.025;

    // Pixel-art handheld lantern (pre-baked, flame animation driven by the existing flicker)
    const lanternFrames = getLanternCanvases(theme);
    if (lanternFrames.length > 0) {
      const lanternImg = lanternFrames[Math.abs(Math.floor(flicker * 9)) % lanternFrames.length];
      const pxScale = 3;
      const lw = lanternImg.width * pxScale;
      const lh = lanternImg.height * pxScale;
      const swayPx = Math.round((swingAngle * 260) / pxScale) * pxScale;
      const lx = Math.round((baseX - lw * 0.5) / pxScale) * pxScale + swayPx;
      const ly = Math.round((baseY + 26 - lh) / pxScale) * pxScale;
      ctx.save();
      // stepped glow: flat translucent discs instead of a smooth gradient
      const gcx = lx + lw * 0.5;
      const gcy = ly + lh * 0.58;
      ctx.fillStyle = `rgba(${theme.flameRgb}, 0.05)`;
      ctx.beginPath();
      ctx.arc(gcx, gcy, 150 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(${theme.flameRgb}, 0.05)`;
      ctx.beginPath();
      ctx.arc(gcx, gcy, 102 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(${theme.flameRgb}, 0.07)`;
      ctx.beginPath();
      ctx.arc(gcx, gcy, 62 * flicker, 0, Math.PI * 2);
      ctx.fill();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(lanternImg, lx, ly, lw, lh);
      ctx.restore();
    }
  }

  // ==========================================================================
  // PASS 4C: OCCULT VIGNETTE & LIGHTNING SCREEN FLASH
  // ==========================================================================
  if (!theme.megastructure) {
    if (!state.vignetteCanvas && typeof document !== 'undefined') {
      const vc = document.createElement('canvas');
      vc.width = W;
      vc.height = H;
      const vctx = vc.getContext('2d');
      if (vctx) {
        const vig = vctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.30, W * 0.5, H * 0.5, W * 0.68);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(0.75, 'rgba(0,0,0,0.24)');
        vig.addColorStop(1, 'rgba(0,0,0,0.72)');
        vctx.fillStyle = vig;
        vctx.fillRect(0, 0, W, H);
      }
      state.vignetteCanvas = vc;
    }
    if (state.vignetteCanvas) {
      ctx.drawImage(state.vignetteCanvas, 0, 0);
    }
  }

  if (state.lightningAlpha > 0.04) {
    ctx.fillStyle = `rgba(214, 232, 255, ${(state.lightningAlpha * 0.16).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }

  if (theme.megastructure && stalker && stalker.active && stalker.phase !== 'DORMANT') {
    const sdx = wrapRel(stalker.x - camX, mapW, theme.wrapAround);
    const sdy = wrapRel(stalker.y - camY, mapH, theme.wrapAround);
    const sDist = Math.hypot(sdx, sdy);
    if (sDist < 8.5) {
      const isChase = stalker.alertMode === 'CHASE' || stalker.phase === 'CHASE';
      const prox = Math.max(0, Math.min(1, (8.5 - sDist) / 7.2));
      const pulse = 0.72 + 0.28 * Math.sin(t * (isChase ? 11.5 : 4.2));
      const edgeAlpha = prox * (isChase ? 0.34 : 0.16) * pulse;
      if (edgeAlpha > 0.015) {
        ctx.save();
        const dreadGrad = ctx.createRadialGradient(
          W * 0.5,
          H * 0.5,
          H * (isChase ? 0.28 : 0.34),
          W * 0.5,
          H * 0.5,
          W * 0.66
        );
        dreadGrad.addColorStop(0, 'rgba(0,0,0,0)');
        dreadGrad.addColorStop(0.68, `rgba(92, 6, 8, ${(edgeAlpha * 0.42).toFixed(3)})`);
        dreadGrad.addColorStop(1, `rgba(148, 8, 12, ${edgeAlpha.toFixed(3)})`);
        ctx.fillStyle = dreadGrad;
        ctx.fillRect(0, 0, W, H);
        if (sDist < 3.5 && isChase) {
          const tearAlpha = Math.max(0, (3.5 - sDist) / 3.5) * 0.14;
          ctx.fillStyle = `rgba(220, 48, 48, ${tearAlpha.toFixed(3)})`;
          for (let i = 0; i < 3; i++) {
            if (hash2d(i, Math.floor(t * 20), 613) > 0.55) {
              const sy = Math.floor(hash2d(i + 9, Math.floor(t * 28), 619) * H);
              ctx.fillRect(0, sy, W, 2);
            }
          }
        }
        ctx.restore();
      }
    }
  }

  if (theme.megastructure && stalker && stalker.blackoutAlpha > 0.01) {
    const ba = Math.max(0, Math.min(1, stalker.blackoutAlpha));
    ctx.save();
    ctx.fillStyle = `rgba(5, 7, 10, ${Math.min(0.98, ba * 1.15).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    // Horizontal pixel static tears during blackout recovery
    ctx.fillStyle = `rgba(164, 178, 196, ${(ba * 0.22).toFixed(3)})`;
    const bandCount = Math.floor(14 * ba);
    for (let i = 0; i < bandCount; i++) {
      const sy = Math.floor(hash2d(i, Math.floor(t * 24), 733) * H);
      const sh = 2 + (i % 3) * 2;
      ctx.fillRect(0, sy, W, sh);
    }
    ctx.restore();
  }

  // ==========================================================================
  // PASS 4D: MEGASTRUCTURE DEV DEBUG OVERLAYS (BOUNDARIES [J] + STALKER [U])
  // ==========================================================================
  if (theme.megastructure && debugOverlay && (debugOverlay.showBoundaries || debugOverlay.highlightStalker)) {
    const projectPoint = (wx: number, wy: number, wz: number): { sx: number; sy: number; dist: number } | null => {
      const rx = wrapRel(wx - camX, mapW, theme.wrapAround);
      const ry = wrapRel(wy - camY, mapH, theme.wrapAround);
      const tx = invDet * (dirY * rx - dirX * ry);
      const ty = invDet * (-planeY * rx + planeX * ry);
      if (ty <= 0.15) return null;
      return {
        sx: W * 0.5 * (1 + tx / ty),
        sy: halfH + ((eyeZ - wz) * H) / ty,
        dist: ty,
      };
    };

    const drawWorldBox3D = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      z0: number,
      z1: number,
      stroke: string,
      label?: string
    ) => {
      const corners: Array<[number, number, number]> = [
        [x0, y0, z0],
        [x1, y0, z0],
        [x1, y1, z0],
        [x0, y1, z0],
        [x0, y0, z1],
        [x1, y0, z1],
        [x1, y1, z1],
        [x0, y1, z1],
      ];
      const proj = corners.map(([px, py, pz]) => projectPoint(px, py, pz));
      const edges: Array<[number, number]> = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const [a, b] of edges) {
        const pa = proj[a];
        const pb = proj[b];
        if (!pa || !pb) continue;
        ctx.moveTo(pa.sx, pa.sy);
        ctx.lineTo(pb.sx, pb.sy);
      }
      ctx.stroke();
      if (label) {
        const mid = projectPoint((x0 + x1) * 0.5, (y0 + y1) * 0.5, z1 + 0.15);
        if (mid && mid.dist < 28) {
          ctx.fillStyle = stroke;
          ctx.font = 'bold 12px monospace';
          ctx.fillText(label, mid.sx - 28, Math.max(18, Math.min(H - 12, mid.sy)));
        }
      }
    };

    ctx.save();
    if (debugOverlay.showBoundaries) {
      const swaps = layout.portalSwaps;
      const loops = layout.directionalLoops;
      const turnBacks = layout.turnBackZones;
      const shifts = layout.shiftZones;
      const fh = layout.floorH;

      const sampleZ = (cx: number, cy: number) => {
        if (!fh) return 0;
        const ix = Math.max(0, Math.min(mapW - 1, Math.floor(cx)));
        const iy = Math.max(0, Math.min(mapH - 1, Math.floor(cy)));
        const z = fh[iy]?.[ix] ?? 0;
        return z < -5.5 ? 0 : z;
      };

      for (const swp of swaps || []) {
        const x0 = Math.min(swp.x0, swp.x1);
        const x1 = Math.max(swp.x0, swp.x1) + 1;
        const y0 = Math.min(swp.y0, swp.y1);
        const y1 = Math.max(swp.y0, swp.y1) + 1;
        const bz = sampleZ((x0 + x1) * 0.5, (y0 + y1) * 0.5);
        drawWorldBox3D(x0, y0, x1, y1, bz, bz + 2.2, 'rgba(34, 211, 238, 0.85)', `PORTAL→${swp.targetLayerId}`);
      }
      for (const lp of loops || []) {
        const bz = sampleZ(lp.centerX, lp.centerY);
        drawWorldBox3D(
          lp.centerX - lp.maxRadius,
          lp.centerY - lp.maxRadius,
          lp.centerX + lp.maxRadius,
          lp.centerY + lp.maxRadius,
          bz,
          bz + 1.8,
          'rgba(244, 114, 182, 0.85)',
          `LOOP(${lp.triggerSign > 0 ? 'CW' : 'CCW'})`
        );
      }
      for (const tb of turnBacks || []) {
        const bz = sampleZ(tb.centerX, tb.centerY);
        drawWorldBox3D(
          tb.centerX - tb.maxRadius,
          tb.centerY - tb.maxRadius,
          tb.centerX + tb.maxRadius,
          tb.centerY + tb.maxRadius,
          bz,
          bz + 1.9,
          'rgba(167, 139, 250, 0.85)',
          `TURN×${tb.requiredReversals}→${tb.targetLayerId}`
        );
      }
      for (const shz of shifts || []) {
        const bz = sampleZ(shz.x + shz.w * 0.5, shz.y + shz.h * 0.5);
        drawWorldBox3D(
          shz.x,
          shz.y,
          shz.x + shz.w,
          shz.y + shz.h,
          bz,
          bz + 1.6,
          'rgba(251, 191, 36, 0.8)',
          `SHIFT:${shz.kind ?? 'WALL'}`
        );
      }
      // Map perimeter bounds in crimson
      drawWorldBox3D(0.5, 0.5, mapW - 0.5, mapH - 0.5, 0, 2.5, 'rgba(248, 113, 113, 0.55)');
    }

    if (debugOverlay.highlightStalker && stalker && stalker.active) {
      const fh = layout.floorH;
      const sxIdx = Math.max(0, Math.min(mapW - 1, Math.floor(stalker.x)));
      const syIdx = Math.max(0, Math.min(mapH - 1, Math.floor(stalker.y)));
      const szRaw = fh?.[syIdx]?.[sxIdx] ?? 0;
      const sz = szRaw < -5.5 ? 0 : szRaw;
      const dist = Math.hypot(
        wrapRel(stalker.x - camX, mapW, theme.wrapAround),
        wrapRel(stalker.y - camY, mapH, theme.wrapAround)
      );
      drawWorldBox3D(
        stalker.x - 0.55,
        stalker.y - 0.55,
        stalker.x + 0.55,
        stalker.y + 0.55,
        sz,
        sz + 2.85,
        stalker.phase === 'DORMANT' ? 'rgba(148, 163, 184, 0.85)' : 'rgba(248, 113, 113, 0.95)',
        `STALKER [${stalker.phase}] ${dist.toFixed(1)}m`
      );
    }
    ctx.restore();
  }
}
