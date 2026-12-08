const fs = require('fs');

function patchFile(filePath, replacements) {
  let src = fs.readFileSync(filePath, 'utf8');
  for (const { name, find, replace } of replacements) {
    if (typeof find === 'function') {
      src = find(src);
    } else {
      if (!src.includes(find)) {
        throw new Error(`[${filePath}] Anchor not found: ${name}`);
      }
      src = src.replace(find, replace);
    }
  }
  fs.writeFileSync(filePath, src, 'utf8');
  console.log(`OK: ${filePath}`);
}

// 1. fpsRenderer.ts — non-firing overheat venting hold + 8-shot dual-stage diegetic LEDs
patchFile('src/utils/fpsRenderer.ts', [
  {
    name: 'upgrade Pass 4B overheat hold posture & 8-shot dual-stage bridge/cartridge lights',
    find: `      const r = mw!.recoil ?? 0;
      const isOverheated = Boolean(mw!.overheated);
      const heatDur = Math.max(0.1, mw!.overheatDuration ?? 4.0);
      const heatTimer = Math.max(0, mw!.overheatTimer ?? 0);
      const heatFrac = isOverheated ? Math.max(0, Math.min(1, heatTimer / heatDur)) : 0;

      // Vertical-first recoil: crisp upward muzzle climb, then slight heavy settle-down dip
      const upSnap = Math.pow(r, 1.45);
      const settleDip = Math.sin(r * Math.PI) * (1 - r) * 16;
      // Heavy two-handed carry sway & landing weight (+ slight venting slump & thermal tremor during overheat)
      const strideX = Math.sin(state.swayPhase * 0.88) * 9.0;
      const strideY = Math.abs(Math.cos(state.swayPhase * 0.88)) * 9.0 + Math.sin(t * 1.85) * 2.0;
      const landDip = (cam.landingRecoil ?? 0) * 32;
      const ventDropY = isOverheated ? 14 * Math.min(1, heatFrac * 2.2) : 0;
      const ventJitterX = isOverheated ? Math.sin(t * 43) * 1.8 * heatFrac : 0;
      const ventJitterY = isOverheated ? Math.cos(t * 37) * 1.4 * heatFrac : 0;
      // Right edge sits at 1360 (+80px past W=1280) and bottom at 824 (+104px past H=720)
      const restLeft = cam.isTouch ? 536 : 568;
      const rawLeft =
        restLeft +
        Math.max(-38, Math.min(38, state.weaponLagX * 0.72)) +
        strideX +
        upSnap * 5 +
        ventJitterX;
      const rawTop =
        336 +
        Math.max(-22, Math.min(34, state.weaponLagY * 0.7)) +
        strideY +
        landDip -
        upSnap * 24 +
        settleDip +
        ventDropY +
        ventJitterY;
      const snapX = Math.round(rawLeft / pxScale) * pxScale;
      const snapY = Math.round(rawTop / pxScale) * pxScale;

      ctx.save();
      // Positive (clockwise) rotation around rear stock pivot drives the muzzle sharply UPWARD
      const rotAngle = upSnap * 0.072 - (isOverheated ? 0.022 * Math.min(1, heatFrac * 2.0) : 0);
      if (Math.abs(rotAngle) > 0.002 || upSnap > 0.008) {
        const pivotX = snapX + sw * 0.90;
        const pivotY = snapY + sh * 0.92;
        ctx.translate(pivotX, pivotY);
        ctx.rotate(rotAngle);
        const sc = 1 + upSnap * 0.048;
        ctx.scale(sc, sc);
        ctx.translate(-pivotX, -pivotY);
      }

      const chargeCount = Math.max(0, Math.min(4, Math.floor(mw!.charge ?? 0)));
      const flashHot = mw!.fireFlash > 0.14;`,
    replace: `      const r = mw!.recoil ?? 0;
      const isOverheated = Boolean(mw!.overheated);
      const heatDur = Math.max(0.1, mw!.overheatDuration ?? 4.0);
      const heatTimer = Math.max(0, mw!.overheatTimer ?? 0);
      const heatFrac = isOverheated ? Math.max(0, Math.min(1, heatTimer / heatDur)) : 0;
      const heatElapsed = isOverheated ? Math.max(0, heatDur - heatTimer) : 0;

      const smooth01 = (v: number) => {
        const cl = Math.max(0, Math.min(1, v));
        return cl * cl * (3 - 2 * cl);
      };
      // Smoothly drop & cant into a distinct non-firing venting hold over 0.28s, then heave back onto target in final 0.34s
      const ventPose = isOverheated
        ? smooth01(heatElapsed / 0.28) * smooth01(heatTimer / 0.34)
        : 0;

      // Once settled into the venting pose, dry-fire pulls rattle the locked breech instead of lifting the muzzle
      const lockedDryRattle = isOverheated && heatElapsed > 0.32 ? r : 0;
      const activeRecoil = isOverheated && heatElapsed > 0.32 ? 0 : r;

      // Vertical-first recoil: crisp upward muzzle climb, then slight heavy settle-down dip
      const upSnap = Math.pow(activeRecoil, 1.45);
      const settleDip = Math.sin(activeRecoil * Math.PI) * (1 - activeRecoil) * 16;
      // Heavy two-handed carry sway & landing weight
      const strideX = Math.sin(state.swayPhase * 0.88) * 9.0;
      const strideY = Math.abs(Math.cos(state.swayPhase * 0.88)) * 9.0 + Math.sin(t * 1.85) * 2.0;
      const landDip = (cam.landingRecoil ?? 0) * 32;

      // Distinct low-ready venting cant + slow venting heave + steam tremor & locked dry-fire rattle
      const ventShiftX = ventPose * 12;
      const ventDropY = ventPose * 68 + Math.sin(t * 2.7) * 4.5 * ventPose;
      const ventJitterX =
        (isOverheated ? Math.sin(t * 43) * 2.0 * heatFrac : 0) +
        Math.sin(t * 78) * 5.0 * lockedDryRattle;
      const ventJitterY =
        (isOverheated ? Math.cos(t * 37) * 1.6 * heatFrac : 0) +
        Math.cos(t * 64) * 3.0 * lockedDryRattle;

      // Right edge sits at 1360 (+80px past W=1280) and bottom at 816 (+96px past H=720)
      const restLeft = cam.isTouch ? 536 : 568;
      const rawLeft =
        restLeft +
        Math.max(-38, Math.min(38, state.weaponLagX * (1 - ventPose * 0.28) * 0.72)) +
        strideX +
        upSnap * 5 +
        ventShiftX +
        ventJitterX;
      const rawTop =
        336 +
        Math.max(-22, Math.min(34, state.weaponLagY * 0.7)) +
        strideY +
        landDip -
        upSnap * 24 +
        settleDip +
        ventDropY +
        ventJitterY;
      const snapX = Math.round(rawLeft / pxScale) * pxScale;
      const snapY = Math.round(rawTop / pxScale) * pxScale;

      ctx.save();
      // Firing climbs clockwise (+); overheat cants sharply counter-clockwise (-) off the crosshair to vent
      const rotAngle = upSnap * 0.072 - ventPose * 0.23 + lockedDryRattle * 0.018;
      const sc = 1 + upSnap * 0.048 + ventPose * 0.07;
      if (Math.abs(rotAngle) > 0.002 || Math.abs(sc - 1) > 0.002) {
        const pivotX = snapX + sw * (0.90 - ventPose * 0.05);
        const pivotY = snapY + sh * (0.92 - ventPose * 0.14);
        ctx.translate(pivotX, pivotY);
        ctx.rotate(rotAngle);
        ctx.scale(sc, sc);
        ctx.translate(-pivotX, -pivotY);
      }

      const maxCharge = Math.max(1, Math.floor(mw!.maxCharge ?? 8));
      const chargeCount = Math.max(0, Math.min(maxCharge, Math.floor(mw!.charge ?? 0)));
      const flashHot = mw!.fireFlash > 0.14;`,
  },
  {
    name: 'scale prong spark, bridge LEDs, cartridge bars & louver heat to 8-shot dual-stage cells',
    find: `        const lowWarn = chargeCount === 1;
        ctx.fillStyle = lowWarn ? '#f97316' : '#38bdf8';
        ctx.fillRect(xL, yBase + j1 * pxScale, Math.max(pxScale, midX - xL), pxScale);
        ctx.fillRect(midX, yBase + j2 * pxScale, Math.max(pxScale, xR - midX), pxScale);
        ctx.fillStyle = lowWarn ? '#fef08a' : '#e0f2fe';
        ctx.fillRect(midX - pxScale, yBase + j1 * pxScale, pxScale * 2, pxScale);
      }

      // 3. WEAPON VIEWMODEL SPRITE (cleanly occludes flash & idle arc behind solid metal)
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snapX, snapY, sw, sh);

      // 4. PROMINENT DIEGETIC THERMAL & CHARGE LIGHTS ON THE WEAPON
      //    Color stages: 3-4 = bright cyan, 2 = warm amber, 1 = pulsing redline, OVERHEAT = hot draining crimson
      const redBlink = Math.sin(t * 18) > -0.15;
      const heatCellsLeft = isOverheated ? Math.max(1, Math.ceil(heatFrac * 4)) : 0;

      const stageMain = isOverheated
        ? (redBlink ? '#ef4444' : '#b91c1c')
        : flashHot
          ? '#fef08a'
          : chargeCount >= 3
            ? '#38bdf8'
            : chargeCount === 2
              ? '#f59e0b'
              : (redBlink ? '#ef4444' : '#f97316');
      const stageCore = isOverheated
        ? (redBlink ? '#fecaca' : '#f87171')
        : flashHot
          ? '#ffffff'
          : chargeCount >= 3
            ? '#e0f2fe'
            : chargeCount === 2
              ? '#fef3c7'
              : '#fde047';
      const stageGlowRgb = isOverheated
        ? '239, 68, 68'
        : chargeCount >= 3
          ? '56, 189, 248'
          : chargeCount === 2
            ? '245, 158, 11'
            : '239, 68, 68';

      // 4A. Prominent 4-Cell Top Bridge Capacitor Strip (with soft emissive halos)
      for (let i = 0; i < 4; i++) {
        const [lu, lv] = meta.leds[i];
        const cellW = (7 + i) * pxScale;
        const cellH = (3 + (i >= 2 ? 1 : 0)) * pxScale;
        const cx = snapX + Math.round(lu) * pxScale;
        const cy = snapY + Math.round(lv) * pxScale;
        const lx = cx - Math.round(cellW * 0.5);
        const ly = cy - Math.round(cellH * 0.5);
        const lit = isOverheated ? i < heatCellsLeft : i < chargeCount;

        // Crisp dark recessed socket border
        ctx.fillStyle = '#070a0f';
        ctx.fillRect(lx - pxScale, ly - pxScale, cellW + pxScale * 2, cellH + pxScale * 2);

        if (lit) {
          // Soft emissive bloom halo so remaining cells are unmistakable in peripheral vision
          const haloR = (11 + i * 2) * pxScale;
          const halo = ctx.createRadialGradient(cx, cy, pxScale, cx, cy, haloR);
          halo.addColorStop(0, \`rgba(\${stageGlowRgb}, \${isOverheated ? 0.55 : 0.46})\`);
          halo.addColorStop(0.55, \`rgba(\${stageGlowRgb}, 0.14)\`);
          halo.addColorStop(1, \`rgba(\${stageGlowRgb}, 0)\`);
          ctx.fillStyle = halo;
          ctx.fillRect(cx - haloR, cy - haloR, haloR * 2, haloR * 2);

          ctx.fillStyle = stageMain;
          ctx.fillRect(lx, ly, cellW, cellH);
          ctx.fillStyle = stageCore;
          ctx.fillRect(lx + pxScale, ly + pxScale, Math.max(pxScale, cellW - pxScale * 2), Math.max(pxScale, cellH - pxScale * 2));
        } else {
          // Unlit dark glass cell
          ctx.fillStyle = '#141d29';
          ctx.fillRect(lx, ly, cellW, cellH);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(lx + pxScale, ly, Math.max(pxScale, cellW - pxScale * 2), pxScale);
        }
      }

      // 4B. Live Underside Ammo Cartridge Charge Bars (mirrors exact cell count & overheat state)
      for (let ci = 0; ci < 4; ci++) {
        const [cu, cv] = meta.cartridgeCells[ci];
        const cw = 9 * pxScale;
        const ch = 2 * pxScale;
        const cx = snapX + Math.round(cu) * pxScale - Math.round(cw * 0.5);
        const cy = snapY + Math.round(cv) * pxScale - Math.round(ch * 0.5);
        const lit = isOverheated ? ci < heatCellsLeft : ci < chargeCount;
        ctx.fillStyle = lit ? stageMain : '#0d1520';
        ctx.fillRect(cx, cy, cw, ch);
        if (lit) {
          ctx.fillStyle = stageCore;
          ctx.fillRect(cx + pxScale, cy, Math.max(pxScale, cw - pxScale * 2), pxScale);
        }
      }

      // 4C. Flank Power Conduit + Cooling Louvers Heat Sync
      if (isOverheated || chargeCount <= 2) {
        const [[c0u, c0v], [c1u, c1v]] = meta.conduit;
        ctx.save();
        ctx.strokeStyle = stageMain;
        ctx.lineWidth = pxScale * 2;
        ctx.globalAlpha = isOverheated ? 0.85 : chargeCount === 1 ? 0.78 : 0.45;
        ctx.beginPath();
        ctx.moveTo(snapX + c0u * pxScale, snapY + c0v * pxScale);
        ctx.lineTo(snapX + c1u * pxScale, snapY + c1v * pxScale);
        ctx.stroke();
        ctx.restore();
      }

      if (isOverheated || chargeCount === 1) {
        const ventAlpha = isOverheated ? 0.35 + heatFrac * 0.62 : (redBlink ? 0.45 : 0.18);`,
    replace: `        const lowWarn = chargeCount <= 2;
        ctx.fillStyle = lowWarn ? '#f97316' : '#38bdf8';
        ctx.fillRect(xL, yBase + j1 * pxScale, Math.max(pxScale, midX - xL), pxScale);
        ctx.fillRect(midX, yBase + j2 * pxScale, Math.max(pxScale, xR - midX), pxScale);
        ctx.fillStyle = lowWarn ? '#fef08a' : '#e0f2fe';
        ctx.fillRect(midX - pxScale, yBase + j1 * pxScale, pxScale * 2, pxScale);
      }

      // 3. WEAPON VIEWMODEL SPRITE (cleanly occludes flash & idle arc behind solid metal)
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snapX, snapY, sw, sh);

      // 4. PROMINENT DIEGETIC THERMAL & CHARGE LIGHTS ON THE WEAPON (4 dual-stage cells = 8 shots)
      //    Color stages: 5-8 = bright cyan, 3-4 = warm amber, 1-2 = pulsing redline, OVERHEAT = hot draining crimson
      const redBlink = Math.sin(t * (chargeCount <= 1 ? 22 : 14)) > -0.15;
      const heatStepsLeft = isOverheated ? Math.max(1, Math.ceil(heatFrac * 8)) : 0;
      const isCoolBand = chargeCount >= 5;
      const isWarmBand = chargeCount >= 3 && chargeCount <= 4;

      const stageMain = isOverheated
        ? (redBlink ? '#ef4444' : '#b91c1c')
        : flashHot
          ? '#fef08a'
          : isCoolBand
            ? '#38bdf8'
            : isWarmBand
              ? '#f59e0b'
              : (redBlink ? '#ef4444' : '#f97316');
      const stageCore = isOverheated
        ? (redBlink ? '#fecaca' : '#f87171')
        : flashHot
          ? '#ffffff'
          : isCoolBand
            ? '#e0f2fe'
            : isWarmBand
              ? '#fef3c7'
              : '#fde047';
      const stageGlowRgb = isOverheated
        ? '239, 68, 68'
        : isCoolBand
          ? '56, 189, 248'
          : isWarmBand
            ? '245, 158, 11'
            : '239, 68, 68';

      // 4A. Prominent 4-Cell Top Bridge Capacitor Strip (each cell = 2 shots: full vs. half-lit bar)
      const activePool = isOverheated ? heatStepsLeft : chargeCount;
      for (let i = 0; i < 4; i++) {
        const [lu, lv] = meta.leds[i];
        const cellW = (7 + i) * pxScale;
        const cellH = (3 + (i >= 2 ? 1 : 0)) * pxScale;
        const cx = snapX + Math.round(lu) * pxScale;
        const cy = snapY + Math.round(lv) * pxScale;
        const lx = cx - Math.round(cellW * 0.5);
        const ly = cy - Math.round(cellH * 0.5);
        const cellFill = Math.max(0, Math.min(2, activePool - i * 2));

        // Crisp dark recessed socket border + unlit glass base
        ctx.fillStyle = '#070a0f';
        ctx.fillRect(lx - pxScale, ly - pxScale, cellW + pxScale * 2, cellH + pxScale * 2);
        ctx.fillStyle = '#141d29';
        ctx.fillRect(lx, ly, cellW, cellH);

        if (cellFill > 0) {
          const isHalf = cellFill === 1;
          const drawW = isHalf ? Math.max(pxScale * 3, Math.round((cellW * 0.52) / pxScale) * pxScale) : cellW;
          const haloR = (10 + i * 2) * pxScale;
          const haloAlpha = isOverheated ? (isHalf ? 0.34 : 0.56) : (isHalf ? 0.26 : 0.46);
          const halo = ctx.createRadialGradient(cx, cy, pxScale, cx, cy, haloR);
          halo.addColorStop(0, \`rgba(\${stageGlowRgb}, \${haloAlpha})\`);
          halo.addColorStop(0.55, \`rgba(\${stageGlowRgb}, \${haloAlpha * 0.3})\`);
          halo.addColorStop(1, \`rgba(\${stageGlowRgb}, 0)\`);
          ctx.fillStyle = halo;
          ctx.fillRect(cx - haloR, cy - haloR, haloR * 2, haloR * 2);

          ctx.fillStyle = stageMain;
          ctx.fillRect(lx, ly, drawW, cellH);
          ctx.fillStyle = stageCore;
          ctx.fillRect(lx + pxScale, ly + pxScale, Math.max(pxScale, drawW - pxScale * 2), Math.max(pxScale, cellH - pxScale * 2));
        } else {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(lx + pxScale, ly, Math.max(pxScale, cellW - pxScale * 2), pxScale);
        }
      }

      // 4B. Live Underside Ammo Cartridge Charge Bars (4 dual-stage bars mirroring all 8 shots)
      for (let ci = 0; ci < 4; ci++) {
        const [cu, cv] = meta.cartridgeCells[ci];
        const cw = 9 * pxScale;
        const ch = 2 * pxScale;
        const cx = snapX + Math.round(cu) * pxScale - Math.round(cw * 0.5);
        const cy = snapY + Math.round(cv) * pxScale - Math.round(ch * 0.5);
        const cellFill = Math.max(0, Math.min(2, activePool - ci * 2));
        ctx.fillStyle = '#0d1520';
        ctx.fillRect(cx, cy, cw, ch);
        if (cellFill > 0) {
          const drawW = cellFill === 1 ? Math.round((cw * 0.55) / pxScale) * pxScale : cw;
          ctx.fillStyle = stageMain;
          ctx.fillRect(cx, cy, drawW, ch);
          ctx.fillStyle = stageCore;
          ctx.fillRect(cx + pxScale, cy, Math.max(pxScale, drawW - pxScale * 2), pxScale);
        }
      }

      // 4C. Flank Power Conduit + Cooling Louvers Heat Sync
      if (isOverheated || chargeCount <= 4) {
        const [[c0u, c0v], [c1u, c1v]] = meta.conduit;
        ctx.save();
        ctx.strokeStyle = stageMain;
        ctx.lineWidth = pxScale * 2;
        ctx.globalAlpha = isOverheated ? 0.88 : chargeCount <= 2 ? 0.78 : 0.45;
        ctx.beginPath();
        ctx.moveTo(snapX + c0u * pxScale, snapY + c0v * pxScale);
        ctx.lineTo(snapX + c1u * pxScale, snapY + c1v * pxScale);
        ctx.stroke();
        ctx.restore();
      }

      if (isOverheated || chargeCount <= 2) {
        const ventAlpha = isOverheated ? 0.35 + heatFrac * 0.62 : (redBlink ? 0.48 : 0.20);`,
  },
]);

// 2. FirstPersonTestScreen.tsx — 8-shot capacity, balanced passive cooling, 8-pip HUD bar
patchFile('src/components/FirstPersonTestScreen.tsx', [
  {
    name: 'bump initial megaWeaponRef & megaHudCombat capacity to 8',
    find: `  const megaWeaponRef = useRef<FpsMegaWeaponState>({
    equipped: false,
    fireFlash: 0,
    recoil: 0,
    charge: 4,
    maxCharge: 4,
    overheated: false,
    overheatTimer: 0,
    overheatDuration: 4.0,
  });`,
    replace: `  const megaWeaponRef = useRef<FpsMegaWeaponState>({
    equipped: false,
    fireFlash: 0,
    recoil: 0,
    charge: 8,
    maxCharge: 8,
    overheated: false,
    overheatTimer: 0,
    overheatDuration: 4.0,
  });`,
  },
  {
    name: 'bump initial megaHudCombat charge to 8',
    find: `  const [megaHudCombat, setMegaHudCombat] = useState({
    hp: 100,
    charge: 4,
    overheated: false,
    overheatTimer: 0,
    hurtFlash: 0,
    hitmarker: 0,
  });`,
    replace: `  const [megaHudCombat, setMegaHudCombat] = useState({
    hp: 100,
    charge: 8,
    overheated: false,
    overheatTimer: 0,
    hurtFlash: 0,
    hitmarker: 0,
  });`,
  },
  {
    name: 'update all charge=4 resets & seedMegaEnemiesForLayout HUD reset to 8',
    find: (src) => {
      let out = src.replace(/megaWeaponRef\.current\.charge = 4;/g, 'megaWeaponRef.current.charge = 8;');
      out = out.replace(
        'setMegaHudCombat({ hp: 100, charge: 4, overheated: false, overheatTimer: 0, hurtFlash: 0, hitmarker: 0 });',
        'setMegaHudCombat({ hp: 100, charge: 8, overheated: false, overheatTimer: 0, hurtFlash: 0, hitmarker: 0 });'
      );
      return out;
    },
  },
  {
    name: 'tune fire cadence & passive cooling rate for 8-shot pool',
    find: `    w.charge = Math.max(0, w.charge - 1);
    w.fireFlash = 1.0;
    w.recoil = 1.0;
    c.fireCooldown = 0.34;
    c.rechargeAcc = 0;
    c.rechargeDelay = 0.58;`,
    replace: `    w.charge = Math.max(0, w.charge - 1);
    w.fireFlash = 1.0;
    w.recoil = 1.0;
    c.fireCooldown = 0.31;
    c.rechargeAcc = 0;
    c.rechargeDelay = 0.55;`,
  },
  {
    name: 'tune passive recharge rate to 0.56s per shot',
    find: `              c.rechargeAcc += dt;
              if (c.rechargeAcc >= 0.95) {`,
    replace: `              c.rechargeAcc += dt;
              if (c.rechargeAcc >= 0.56) {`,
  },
  {
    name: 'update bottom-left ARC-LANCE HUD to 8 color-staged pips',
    find: `              <div className="flex gap-1">
                {[0, 1, 2, 3].map((i) => {
                  const lit = i < megaHudCombat.charge;
                  const pipColor =
                    megaHudCombat.charge >= 3
                      ? 'bg-[#38bdf8]'
                      : megaHudCombat.charge === 2
                        ? 'bg-[#f59e0b]'
                        : 'bg-[#ef4444] animate-pulse';
                  return (
                    <span
                      key={i}
                      className={\`inline-block w-3 h-1.5 \${lit ? pipColor : 'bg-[#1e293b]'}\`}
                    />
                  );
                })}
              </div>`,
    replace: `              <div className="flex gap-[3px]">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
                  const lit = i < megaHudCombat.charge;
                  const pipColor =
                    megaHudCombat.charge >= 5
                      ? 'bg-[#38bdf8]'
                      : megaHudCombat.charge >= 3
                        ? 'bg-[#f59e0b]'
                        : 'bg-[#ef4444] animate-pulse';
                  return (
                    <span
                      key={i}
                      className={\`inline-block w-1.5 h-1.5 \${lit ? pipColor : 'bg-[#1e293b]'}\`}
                    />
                  );
                })}
              </div>`,
  },
]);
