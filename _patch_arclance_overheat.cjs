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

// 1. ChiptuneAudio.ts — thermal breaker pop + pressurized vent hiss, plus cooldown-complete latch chime
patchFile('src/audio/ChiptuneAudio.ts', [
  {
    name: 'interface add playArcLanceOverheat & playArcLanceCoolComplete',
    find: `  playArcLanceRecharge?: (pip?: number, maxPip?: number) => void;`,
    replace: `  playArcLanceRecharge?: (pip?: number, maxPip?: number) => void;
  playArcLanceOverheat?: () => void;
  playArcLanceCoolComplete?: () => void;`,
  },
  {
    name: 'implement playArcLanceOverheat & playArcLanceCoolComplete',
    find: `    osc.start(now);
    osc.stop(now + (isFull ? 0.05 : 0.03));
  },`,
    replace: `    osc.start(now);
    osc.stop(now + (isFull ? 0.05 : 0.03));
  },

  playArcLanceOverheat() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    // 1. Thermal breaker trip clunk + descending warning whine
    const trip = this.ctx.createOscillator();
    const tGain = this.ctx.createGain();
    trip.type = 'sawtooth';
    trip.frequency.setValueAtTime(520, now);
    trip.frequency.exponentialRampToValueAtTime(92, now + 0.34);
    tGain.gain.setValueAtTime(0.0001, now);
    tGain.gain.linearRampToValueAtTime(0.24, now + 0.008);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    trip.connect(tGain);
    tGain.connect(dest);
    trip.start(now);
    trip.stop(now + 0.38);

    // 2. Pressurized steam vent hiss (~1.15s)
    const dur = 1.15;
    const nLen = Math.floor(this.ctx.sampleRate * dur);
    const nBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
    const ch = nBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) {
      const env = Math.min(1, i / (nLen * 0.06)) * Math.exp(-i / (nLen * 0.45));
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const nSrc = this.ctx.createBufferSource();
    nSrc.buffer = nBuf;
    const nFilt = this.ctx.createBiquadFilter();
    nFilt.type = 'bandpass';
    nFilt.frequency.setValueAtTime(2800, now);
    nFilt.frequency.exponentialRampToValueAtTime(980, now + dur);
    nFilt.Q.setValueAtTime(1.1, now);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.28, now + 0.03);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    nSrc.connect(nFilt);
    nFilt.connect(nGain);
    nGain.connect(dest);
    nSrc.start(now);
  },

  playArcLanceCoolComplete() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    // Crisp mechanical relay latch
    const click = this.ctx.createOscillator();
    const cGain = this.ctx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime(1100, now);
    click.frequency.exponentialRampToValueAtTime(360, now + 0.028);
    cGain.gain.setValueAtTime(0.0001, now);
    cGain.gain.linearRampToValueAtTime(0.11, now + 0.002);
    cGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    click.connect(cGain);
    cGain.connect(dest);
    click.start(now);
    click.stop(now + 0.036);

    // Clean two-step capacitor online chime
    const notes = [520, 780];
    notes.forEach((freq, idx) => {
      const t0 = now + 0.035 + idx * 0.065;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.08, t0 + 0.09);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.09, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t0);
      osc.stop(t0 + 0.12);
    });
  },`,
  },
]);

// 2. fpsRenderer.ts — overheat weapon fields, prominent charge LEDs, live cartridge/louver/conduit heat & steam vents
patchFile('src/utils/fpsRenderer.ts', [
  {
    name: 'MegaPixelSpriteBank expand arcLanceMeta',
    find: `  arcLanceMeta: {
    muzzle: [number, number];
    prongL: [number, number];
    prongR: [number, number];
    leds: [number, number][];
  };`,
    replace: `  arcLanceMeta: {
    muzzle: [number, number];
    prongL: [number, number];
    prongR: [number, number];
    leds: [number, number][];
    cartridgeCells: [number, number][];
    vents: [number, number][];
    conduit: [[number, number], [number, number]];
  };`,
  },
  {
    name: 'compute cartridgeCells, vents & conduit in arcLanceMeta',
    find: `      const arcLanceMeta = {
        muzzle: projAL(0.22, -0.152, 1.86) as [number, number],
        prongL: projAL(0.168, -0.152, 1.84) as [number, number],
        prongR: projAL(0.272, -0.152, 1.84) as [number, number],
        leds: [0.92, 0.83, 0.74, 0.65].map((z) => projAL(0.22, -0.077, z) as [number, number]),
      };`,
    replace: `      const arcLanceMeta = {
        muzzle: projAL(0.22, -0.152, 1.86) as [number, number],
        prongL: projAL(0.168, -0.152, 1.84) as [number, number],
        prongR: projAL(0.272, -0.152, 1.84) as [number, number],
        leds: [0.93, 0.835, 0.74, 0.645].map((z) => projAL(0.22, -0.075, z) as [number, number]),
        cartridgeCells: [0, 1, 2, 3].map((ci) =>
          projAL(0.181, -0.298 + ci * 0.0155, 0.840) as [number, number]
        ),
        vents: [0, 1, 2, 3].map((vi) =>
          projAL(0.168, -0.134, 0.652 + vi * 0.082) as [number, number]
        ),
        conduit: [
          projAL(0.152, -0.168, 0.61) as [number, number],
          projAL(0.154, -0.166, 1.06) as [number, number],
        ] as [[number, number], [number, number]],
      };`,
  },
  {
    name: 'widen recessed LED bezel on top bridge for more prominent charge lights',
    find: `        // Recessed dark LED channel along the bridge crown
        fillPoly(
          [
            projAL(0.204, -0.073, 0.61),
            projAL(0.204, -0.073, 0.96),
            projAL(0.236, -0.073, 0.96),
            projAL(0.236, -0.073, 0.61),
          ],
          '#0d1117'
        );`,
    replace: `        // Prominent wide recessed dark bezel channel along the bridge crown for diegetic charge lights
        fillPoly(
          [
            projAL(0.196, -0.073, 0.59),
            projAL(0.196, -0.073, 0.98),
            projAL(0.244, -0.073, 0.98),
            projAL(0.244, -0.073, 0.59),
          ],
          '#090d12'
        );`,
  },
  {
    name: 'add overheat fields to FpsMegaWeaponState',
    find: `export interface FpsMegaWeaponState {
  equipped: boolean;
  fireFlash: number;
  recoil: number;
  charge: number;
  maxCharge: number;
}`,
    replace: `export interface FpsMegaWeaponState {
  equipped: boolean;
  fireFlash: number;
  recoil: number;
  charge: number;
  maxCharge: number;
  overheated?: boolean;
  overheatTimer?: number;
  overheatDuration?: number;
}`,
  },
  {
    name: 'add subtle red-orange thermal glow to world lantern light while overheated',
    find: `  if (lanceFlash > 0) {
    lanR += lanceFlash * 0.55;
    lanG += lanceFlash * 1.15;
    lanB += lanceFlash * 1.48;
  }`,
    replace: `  if (lanceFlash > 0) {
    lanR += lanceFlash * 0.55;
    lanG += lanceFlash * 1.15;
    lanB += lanceFlash * 1.48;
  }
  if (theme.megastructure && megaWeapon?.equipped && megaWeapon.overheated) {
    const heatRatio = Math.max(0, Math.min(1, (megaWeapon.overheatTimer ?? 0) / Math.max(0.1, megaWeapon.overheatDuration ?? 4)));
    const heatPulse = (0.55 + 0.45 * Math.sin(t * 11)) * heatRatio;
    lanR += heatPulse * 0.42;
    lanG += heatPulse * 0.10;
  }`,
  },
  {
    name: 'render prominent color-staged bridge LEDs, live cartridge bars, louver/conduit heat & venting steam in Pass 4B',
    find: `      const r = mw!.recoil ?? 0;
      // Vertical-first recoil: crisp upward muzzle climb, then slight heavy settle-down dip
      const upSnap = Math.pow(r, 1.45);
      const settleDip = Math.sin(r * Math.PI) * (1 - r) * 16;
      // Heavy two-handed carry sway & landing weight
      const strideX = Math.sin(state.swayPhase * 0.88) * 9.0;
      const strideY = Math.abs(Math.cos(state.swayPhase * 0.88)) * 9.0 + Math.sin(t * 1.85) * 2.0;
      const landDip = (cam.landingRecoil ?? 0) * 32;
      // Right edge sits at 1360 (+80px past W=1280) and bottom at 824 (+104px past H=720)
      // so vertical muzzle climb & sway never lift the forearm or rear stock off screen
      const restLeft = cam.isTouch ? 536 : 568;
      const rawLeft =
        restLeft +
        Math.max(-38, Math.min(38, state.weaponLagX * 0.72)) +
        strideX +
        upSnap * 5;
      const rawTop =
        336 +
        Math.max(-22, Math.min(34, state.weaponLagY * 0.7)) +
        strideY +
        landDip -
        upSnap * 24 +
        settleDip;
      const snapX = Math.round(rawLeft / pxScale) * pxScale;
      const snapY = Math.round(rawTop / pxScale) * pxScale;

      ctx.save();
      // Positive (clockwise) rotation around rear stock pivot drives the muzzle sharply UPWARD
      if (upSnap > 0.008) {
        const pivotX = snapX + sw * 0.90;
        const pivotY = snapY + sh * 0.92;
        ctx.translate(pivotX, pivotY);
        ctx.rotate(upSnap * 0.072);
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
  },
  {
    name: 'suppress prong spark while overheated and upgrade Pass 4B prominent diegetic lights + steam',
    find: `      // 2. IDLE PRONG ELECTRIC ARC — drawn BEHIND the gun sprite so it only crackles
      //    inside the open fork gap between the twin prongs (never overlapping the metal)
      if (chargeCount > 0 && !flashHot) {
        const tick = Math.floor(t * 18);
        const j1 = ((tick * 13 + 5) % 3) - 1;
        const j2 = ((tick * 29 + 7) % 3) - 1;
        const xL = snapX + Math.round(meta.prongL[0]) * pxScale;
        const xR = snapX + Math.round(meta.prongR[0]) * pxScale;
        const yBase = snapY + Math.round((meta.prongL[1] + meta.prongR[1]) * 0.5) * pxScale;
        const midX = Math.round((xL + xR) * 0.5);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(xL, yBase + j1 * pxScale, Math.max(pxScale, midX - xL), pxScale);
        ctx.fillRect(midX, yBase + j2 * pxScale, Math.max(pxScale, xR - midX), pxScale);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(midX - pxScale, yBase + j1 * pxScale, pxScale * 2, pxScale);
      }

      // 3. WEAPON VIEWMODEL SPRITE (cleanly occludes flash & idle arc behind solid metal)
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snapX, snapY, sw, sh);

      // 4. DIEGETIC 4-CELL CAPACITOR LED STRIP on top of the raised bridge spine
      for (let i = 0; i < 4; i++) {
        const [lu, lv] = meta.leds[i];
        const cellW = (4 + (i >= 2 ? 1 : 0)) * pxScale;
        const cellH = (2 + (i >= 2 ? 1 : 0)) * pxScale;
        const lx = snapX + Math.round(lu) * pxScale - Math.round(cellW * 0.5);
        const ly = snapY + Math.round(lv) * pxScale - Math.round(cellH * 0.5);
        const lit = i < chargeCount;
        ctx.fillStyle = lit ? (flashHot ? '#fef08a' : '#38bdf8') : '#1e293b';
        ctx.fillRect(lx, ly, cellW, cellH);
        if (lit) {
          ctx.fillStyle = flashHot ? '#ffffff' : '#e0f2fe';
          ctx.fillRect(lx + pxScale, ly, Math.max(pxScale, cellW - pxScale * 2), pxScale);
        }
      }`,
    replace: `      // 2. IDLE PRONG ELECTRIC ARC — drawn BEHIND the gun sprite inside the open fork gap
      //    Off during overheat lockout; warns amber-red when on the final cell (charge === 1)
      if (!isOverheated && chargeCount > 0 && !flashHot) {
        const tick = Math.floor(t * 18);
        const j1 = ((tick * 13 + 5) % 3) - 1;
        const j2 = ((tick * 29 + 7) % 3) - 1;
        const xL = snapX + Math.round(meta.prongL[0]) * pxScale;
        const xR = snapX + Math.round(meta.prongR[0]) * pxScale;
        const yBase = snapY + Math.round((meta.prongL[1] + meta.prongR[1]) * 0.5) * pxScale;
        const midX = Math.round((xL + xR) * 0.5);
        const lowWarn = chargeCount === 1;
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
        const ventAlpha = isOverheated ? 0.35 + heatFrac * 0.62 : (redBlink ? 0.45 : 0.18);
        for (let vi = 0; vi < meta.vents.length; vi++) {
          const [vu, vv] = meta.vents[vi];
          const vx = snapX + Math.round(vu) * pxScale;
          const vy = snapY + Math.round(vv) * pxScale;
          ctx.save();
          ctx.globalAlpha = ventAlpha;
          ctx.fillStyle = isOverheated ? '#f97316' : '#ef4444';
          ctx.fillRect(vx - 3 * pxScale, vy - 2 * pxScale, 6 * pxScale, 4 * pxScale);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(vx - pxScale, vy - pxScale, 2 * pxScale, 2 * pxScale);
          ctx.restore();
        }
      }

      // 4D. Rising Pixel Steam Wisps from Vents & Copper Coils During 4s Overheat Cooldown
      if (isOverheated && heatFrac > 0.04) {
        ctx.save();
        for (let si = 0; si < 7; si++) {
          const phase = (t * 1.45 + si * 0.173) % 1;
          const vAnchor = meta.vents[si % meta.vents.length];
          const sx =
            snapX +
            Math.round(vAnchor[0] - 4 + Math.sin(t * 3.2 + si * 2.1) * 7 - phase * 10) * pxScale;
          const sy = snapY + Math.round(vAnchor[1] - 4 - phase * 42) * pxScale;
          const pSize = (3 + Math.floor(phase * 4)) * pxScale;
          const alpha = (1 - phase) * Math.min(1, heatFrac * 1.6) * 0.42;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = phase < 0.25 ? '#fed7aa' : '#cbd5e1';
          ctx.fillRect(sx, sy, pSize, pSize);
        }
        ctx.restore();
      }`,
  },
]);

// 3. FirstPersonTestScreen.tsx — 4.0s overheat lockout, passive charge management, HUD & harness sync
patchFile('src/components/FirstPersonTestScreen.tsx', [
  {
    name: 'expose overheated & overheatTimer on __megaDebugHarness',
    find: `          charge: megaWeaponRef.current.charge,`,
    replace: `          charge: megaWeaponRef.current.charge,
          overheated: Boolean(megaWeaponRef.current.overheated),
          overheatTimer: +(megaWeaponRef.current.overheatTimer ?? 0).toFixed(2),`,
  },
  {
    name: 'init overheat fields on megaWeaponRef, megaCombatRef & megaHudCombat',
    find: `  const megaWeaponRef = useRef<FpsMegaWeaponState>({
    equipped: false,
    fireFlash: 0,
    recoil: 0,
    charge: 4,
    maxCharge: 4,
  });
  const megaCombatRef = useRef({
    hp: 100,
    maxHp: 100,
    hurtFlash: 0,
    hitmarker: 0,
    fireCooldown: 0,
    rechargeAcc: 0,
    stalkerStunTimer: 0,
    weaponGraceTimer: 0,
    recoilPitch: 0,
    enemyTimers: {} as Record<string, number>,
  });
  const [megaHudCombat, setMegaHudCombat] = useState({ hp: 100, charge: 4, hurtFlash: 0, hitmarker: 0 });`,
    replace: `  const megaWeaponRef = useRef<FpsMegaWeaponState>({
    equipped: false,
    fireFlash: 0,
    recoil: 0,
    charge: 4,
    maxCharge: 4,
    overheated: false,
    overheatTimer: 0,
    overheatDuration: 4.0,
  });
  const megaCombatRef = useRef({
    hp: 100,
    maxHp: 100,
    hurtFlash: 0,
    hitmarker: 0,
    fireCooldown: 0,
    rechargeAcc: 0,
    rechargeDelay: 0,
    stalkerStunTimer: 0,
    weaponGraceTimer: 0,
    recoilPitch: 0,
    enemyTimers: {} as Record<string, number>,
  });
  const [megaHudCombat, setMegaHudCombat] = useState({
    hp: 100,
    charge: 4,
    overheated: false,
    overheatTimer: 0,
    hurtFlash: 0,
    hitmarker: 0,
  });`,
  },
  {
    name: 'reset overheat state in seedMegaEnemiesForLayout',
    find: `    megaWeaponRef.current.charge = 4;
    setMegaHudCombat({ hp: 100, charge: 4, hurtFlash: 0, hitmarker: 0 });`,
    replace: `    megaWeaponRef.current.charge = 4;
    megaWeaponRef.current.overheated = false;
    megaWeaponRef.current.overheatTimer = 0;
    megaCombatRef.current.rechargeAcc = 0;
    megaCombatRef.current.rechargeDelay = 0;
    setMegaHudCombat({ hp: 100, charge: 4, overheated: false, overheatTimer: 0, hurtFlash: 0, hitmarker: 0 });`,
  },
  {
    name: 'reset overheat state in enterCombatTestRange, resetMegaStoryAction & lockers',
    find: (src) => {
      const target = `      megaWeaponRef.current.charge = 4;`;
      const repl = `      megaWeaponRef.current.charge = 4;
      megaWeaponRef.current.overheated = false;
      megaWeaponRef.current.overheatTimer = 0;`;
      let out = src;
      const count = (out.match(/megaWeaponRef\.current\.charge = 4;/g) || []).length;
      if (count < 4) throw new Error(`Expected >=4 charge=4 resets, found ${count}`);
      out = out.replace(/([ \t]*)megaWeaponRef\.current\.charge = 4;/g, (m, indent) => {
        if (out.includes(m + '\n' + indent + 'megaWeaponRef.current.overheated = false;')) return m;
        return `${indent}megaWeaponRef.current.charge = 4;\n${indent}megaWeaponRef.current.overheated = false;\n${indent}megaWeaponRef.current.overheatTimer = 0;`;
      });
      return out;
    },
  },
  {
    name: 'wire 4.0s overheat trigger & lockout guard in fireMegaWeapon',
    find: `    if (c.fireCooldown > 0) return;
    if (w.charge < 1) {
      c.fireCooldown = 0.22;
      w.recoil = Math.max(w.recoil, 0.16);
      try {
        ChiptuneAudio.playArcLanceDryFire?.();
      } catch {}
      return;
    }

    w.charge = Math.max(0, w.charge - 1);
    w.fireFlash = 1.0;
    w.recoil = 1.0;
    c.fireCooldown = 0.34;
    try {
      ChiptuneAudio.playArcLanceFire?.();
    } catch {}`,
    replace: `    if (c.fireCooldown > 0) return;
    if (w.overheated || w.charge < 1) {
      c.fireCooldown = 0.22;
      w.recoil = Math.max(w.recoil, 0.14);
      try {
        ChiptuneAudio.playArcLanceDryFire?.();
      } catch {}
      if (w.overheated) {
        const rem = Math.max(0.1, w.overheatTimer ?? 0).toFixed(1);
        showWhisper(\`ARC-LANCE OVERHEATED // COOLING (\${rem}s)\`, 900, 'CRITICAL');
      }
      return;
    }

    w.charge = Math.max(0, w.charge - 1);
    w.fireFlash = 1.0;
    w.recoil = 1.0;
    c.fireCooldown = 0.34;
    c.rechargeAcc = 0;
    c.rechargeDelay = 0.58;
    try {
      ChiptuneAudio.playArcLanceFire?.();
    } catch {}

    // Firing the final cell (1 -> 0) trips the 4.0s thermal lockout
    if (w.charge === 0) {
      w.overheated = true;
      w.overheatDuration = 4.0;
      w.overheatTimer = 4.0;
      try {
        ChiptuneAudio.playArcLanceOverheat?.();
      } catch {}
      showWhisper('THERMAL OVERLOAD // 4.0s VENTING LOCKOUT', 2600, 'CRITICAL');
    }`,
  },
  {
    name: 'update tick loop with 4.0s overheat cooldown & passive charge cooling',
    find: `          if (w.charge < w.maxCharge) {
            c.rechargeAcc += dt;
            if (c.rechargeAcc >= 1.15) {
              c.rechargeAcc = 0;
              w.charge = Math.min(w.maxCharge, w.charge + 1);
              try {
                ChiptuneAudio.playArcLanceRecharge?.(w.charge, w.maxCharge);
              } catch {}
            }
          } else {
            c.rechargeAcc = 0;
          }`,
    replace: `          if (w.overheated) {
            c.rechargeAcc = 0;
            c.rechargeDelay = 0;
            w.overheatTimer = Math.max(0, (w.overheatTimer ?? 0) - dt);
            if (w.overheatTimer <= 0) {
              w.overheated = false;
              w.overheatTimer = 0;
              w.charge = w.maxCharge;
              w.recoil = Math.max(w.recoil, 0.24);
              try {
                ChiptuneAudio.playArcLanceCoolComplete?.();
              } catch {}
              showWhisper('ARC-LANCE COOLED // CAPACITOR READY', 1600, 'DEFAULT');
            }
          } else if (w.charge < w.maxCharge) {
            if (c.rechargeDelay > 0) {
              c.rechargeDelay = Math.max(0, c.rechargeDelay - dt);
            } else {
              c.rechargeAcc += dt;
              if (c.rechargeAcc >= 0.95) {
                c.rechargeAcc = 0;
                w.charge = Math.min(w.maxCharge, w.charge + 1);
                try {
                  ChiptuneAudio.playArcLanceRecharge?.(w.charge, w.maxCharge);
                } catch {}
              }
            }
          } else {
            c.rechargeAcc = 0;
            c.rechargeDelay = 0;
          }`,
  },
  {
    name: 'sync overheated & overheatTimer into setMegaHudCombat in tick loop',
    find: (src) => {
      const idx = src.indexOf('megaHudSyncRef.current');
      if (idx === -1) throw new Error('megaHudSyncRef.current not found');
      const syncBlock = src.slice(idx, idx + 450);
      const m = syncBlock.match(/setMegaHudCombat\(\{[\s\S]*?\}\);/);
      if (!m) throw new Error('setMegaHudCombat call near megaHudSyncRef not found');
      const replacement = `setMegaHudCombat({
              hp: Math.round(c.hp),
              charge: w.charge,
              overheated: Boolean(w.overheated),
              overheatTimer: Math.max(0, w.overheatTimer ?? 0),
              hurtFlash: c.hurtFlash,
              hitmarker: c.hitmarker,
            });`;
      const absStart = idx + m.index;
      return src.slice(0, absStart) + replacement + src.slice(absStart + m[0].length);
    },
  },
  {
    name: 'update bottom-left ARC-LANCE HUD indicator for color staging & 4.0s overheat bar',
    find: `          <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[#94a3b8]">
            <span>ARC-LANCE</span>
            <div className="flex gap-1">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={
                    i < megaHudCombat.charge
                      ? 'inline-block w-3 h-1.5 bg-[#38bdf8]'
                      : 'inline-block w-3 h-1.5 bg-[#1e293b]'
                  }
                />
              ))}
            </div>
          </div>`,
    replace: `          <div className="flex items-center justify-between text-[10px] tracking-[0.14em] text-[#94a3b8]">
            <span className={megaHudCombat.overheated ? 'text-[#ef4444] font-bold animate-pulse' : ''}>
              {megaHudCombat.overheated ? \`OVERHEAT \${megaHudCombat.overheatTimer.toFixed(1)}s\` : 'ARC-LANCE'}
            </span>
            {megaHudCombat.overheated ? (
              <div className="w-16 h-1.5 bg-[#1e293b] overflow-hidden">
                <div
                  className="h-full bg-[#ef4444] transition-all duration-75"
                  style={{ width: \`\${Math.min(100, (megaHudCombat.overheatTimer / 4.0) * 100)}%\` }}
                />
              </div>
            ) : (
              <div className="flex gap-1">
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
              </div>
            )}
          </div>`,
  },
]);
