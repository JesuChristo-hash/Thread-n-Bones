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

// 1. ChiptuneAudio.ts — heavier plasma cannon discharge (deep sub concussion + ionized whip + crackle tail)
patchFile('src/audio/ChiptuneAudio.ts', [
  {
    name: 'upgrade playArcLanceFire to heavy plasma cannon discharge',
    find: `  playArcLanceFire() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    // 1. Crisp dry high-voltage snap (high-passed/band-passed noise crack)
    const nLen = Math.floor(this.ctx.sampleRate * 0.095);
    const nBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
    const ch = nBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (nLen * 0.28));
    }
    const nSrc = this.ctx.createBufferSource();
    nSrc.buffer = nBuf;
    const nFilt = this.ctx.createBiquadFilter();
    nFilt.type = 'bandpass';
    nFilt.frequency.setValueAtTime(3900, now);
    nFilt.frequency.exponentialRampToValueAtTime(920, now + 0.085);
    nFilt.Q.setValueAtTime(0.95, now);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.52, now + 0.002);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    nSrc.connect(nFilt);
    nFilt.connect(nGain);
    nGain.connect(dest);
    nSrc.start(now);

    // 2. Sharp magnetic rail whip (bright square/saw transient)
    const osc = this.ctx.createOscillator();
    const oFilt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1680, now);
    osc.frequency.exponentialRampToValueAtTime(165, now + 0.13);
    oFilt.type = 'lowpass';
    oFilt.frequency.setValueAtTime(5400, now);
    oFilt.frequency.exponentialRampToValueAtTime(620, now + 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.145);
    osc.connect(oFilt);
    oFilt.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.155);

    // 3. Tight heavy breech kick (chest punch without mud)
    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(185, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.16);
    sGain.gain.setValueAtTime(0.0001, now);
    sGain.gain.linearRampToValueAtTime(0.46, now + 0.003);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    sub.connect(sGain);
    sGain.connect(dest);
    sub.start(now);
    sub.stop(now + 0.195);
  },`,
    replace: `  playArcLanceFire() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    // 1. Thunderous arc-plasma air crack & ionized sizzle tail
    const nLen = Math.floor(this.ctx.sampleRate * 0.22);
    const nBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
    const ch = nBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) {
      const frac = i / nLen;
      const crackle = frac > 0.22 && (i % 41 < 5) ? 1.55 : 1.0;
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-frac * 4.2) * crackle;
    }
    const nSrc = this.ctx.createBufferSource();
    nSrc.buffer = nBuf;
    const nFilt = this.ctx.createBiquadFilter();
    nFilt.type = 'bandpass';
    nFilt.frequency.setValueAtTime(3400, now);
    nFilt.frequency.exponentialRampToValueAtTime(580, now + 0.20);
    nFilt.Q.setValueAtTime(0.75, now);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.64, now + 0.002);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
    nSrc.connect(nFilt);
    nFilt.connect(nGain);
    nGain.connect(dest);
    nSrc.start(now);

    // 2. Dual detuned high-voltage plasma rail tear
    [1.0, 1.045].forEach((det, idx) => {
      const osc = this.ctx!.createOscillator();
      const oFilt = this.ctx!.createBiquadFilter();
      const gain = this.ctx!.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(1950 * det, now);
      osc.frequency.exponentialRampToValueAtTime(98 * det, now + 0.19);
      oFilt.type = 'lowpass';
      oFilt.frequency.setValueAtTime(6200, now);
      oFilt.frequency.exponentialRampToValueAtTime(420, now + 0.21);
      oFilt.Q.setValueAtTime(2.2, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.34 : 0.20, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
      osc.connect(oFilt);
      oFilt.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.22);
    });

    // 3. Heavy chest-thumping plasma concussion sub-bass punch
    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(155, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.26);
    sGain.gain.setValueAtTime(0.0001, now);
    sGain.gain.linearRampToValueAtTime(0.68, now + 0.004);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    sub.connect(sGain);
    sGain.connect(dest);
    sub.start(now);
    sub.stop(now + 0.29);
  },`,
  },
]);

// 2. fpsRenderer.ts — natural steep-angle lantern arm & fist, 32x32 plasma bolt/blast, heavy-cannon recoil & muzzle shockwave
patchFile('src/utils/fpsRenderer.ts', [
  {
    name: 'rebuild work-lamp gloved fist & steep natural forearm without corner wedge',
    find: (src) => {
      const sAnchor = '    // 7. SOLID GLOVED RIGHT FIST, COMPACT BRONZE CUFF & HEAVY CHARCOAL SUIT FOREARM';
      const eAnchor = '    // 8. CRISP 1PX #0d1117 OUTER SILHOUETTE PASS';
      const sIdx = src.indexOf(sAnchor);
      if (sIdx === -1) throw new Error('work-lamp section 7 anchor not found');
      const eIdx = src.indexOf(eAnchor, sIdx);
      if (eIdx === -1) throw new Error('work-lamp section 8 anchor not found');

      const naturalArm = `    // 7. NATURAL GLOVED RIGHT FIST, BRONZE CUFF & STEEP DOWNWARD-RIGHT FOREARM
    // Solid palm core wrapping completely around the knurled grip
    drawVertCyl(LX + 0.006, LZ - 0.004, -0.478, -0.392, 0.044, 0.045, GLOVE_RAMP, 12);

    // Heavy matte-charcoal forearm dropping steeply (~52 deg) into the bottom edge (where a human elbow actually sits)
    drawArmTube(
      { cx: 0.595, cy: -0.535, rx: 0.082, ry: 0.072, z: 0.56 },
      { cx: 0.585, cy: -0.494, rx: 0.060, ry: 0.054, z: 0.77 },
      GLOVE_RAMP,
      14
    );
    // Ribbed bronze-olive armored wrist cuff angled cleanly perpendicular to the steep forearm
    drawArmTube(
      { cx: 0.585, cy: -0.494, rx: 0.059, ry: 0.053, z: 0.77 },
      { cx: 0.578, cy: -0.468, rx: 0.050, ry: 0.046, z: 0.89 },
      CUFF_RAMP,
      14
    );
    // Dark wrist-seam band separating cuff from glove
    drawArmTube(
      { cx: 0.578, cy: -0.468, rx: 0.051, ry: 0.047, z: 0.888 },
      { cx: 0.577, cy: -0.462, rx: 0.049, ry: 0.045, z: 0.908 },
      ['#0e0e12', '#17161c', '#23222a'],
      12
    );
    // Subtle stitched ribbing across the bronze cuff
    for (let ci = 0; ci < 2; ci++) {
      const f = (ci + 1) / 3;
      const cz = 0.885 - f * 0.11;
      const cxC = 0.578 + f * 0.007;
      const cyC = -0.468 - f * 0.026;
      const a = projWL(cxC - 0.036, cyC + 0.018, cz - 0.016);
      const b = projWL(cxC + 0.030, cyC - 0.024, cz - 0.016);
      drawLinePx(a[0], a[1], b[0], b[1], '#1d1812');
    }

    // Gloved back-of-hand & outer palm heel bridging wrist cleanly into the fist
    drawArmTube(
      { cx: 0.578, cy: -0.462, rx: 0.048, ry: 0.044, z: 0.908 },
      { cx: LX + 0.026, cy: -0.434, rx: 0.046, ry: 0.044, z: 1.005 },
      GLOVE_RAMP,
      12
    );

    // Four chunky, rounded gloved fingers tightly gripping the front of the handle with top-lit knuckles
    for (let fi = 0; fi < 4; fi++) {
      const fy = -0.404 - fi * 0.021;
      const tipX = LX - 0.038 + fi * 0.003;
      const knuckX = LX + 0.040 - fi * 0.002;
      drawArmTube(
        { cx: tipX, cy: fy, rx: 0.017, ry: 0.0135, z: LZ - 0.038 },
        { cx: knuckX, cy: fy - 0.003, rx: 0.020, ry: 0.0145, z: LZ - 0.030 },
        GLOVE_RAMP,
        10
      );
      // Top-lit armored knuckle highlight ridge
      const kA = projWL(tipX + 0.008, fy + 0.006, LZ - 0.048);
      const kB = projWL(knuckX - 0.008, fy + 0.004, LZ - 0.042);
      drawLinePx(kA[0], kA[1], kB[0], kB[1], '#524f5e');
      if (fi < 3) {
        const cA = projWL(tipX + 0.002, fy - 0.010, LZ - 0.050);
        const cB = projWL(knuckX - 0.002, fy - 0.012, LZ - 0.042);
        drawLinePx(cA[0], cA[1], cB[0], cB[1], '#0c0c10');
      }
    }

    // Short, stout gloved thumb bracing naturally over the upper index knuckle (no skinny pointing stick)
    drawArmTube(
      { cx: LX + 0.046, cy: -0.422, rx: 0.021, ry: 0.018, z: 0.985 },
      { cx: LX + 0.006, cy: -0.394, rx: 0.017, ry: 0.015, z: 0.998 },
      GLOVE_RAMP,
      10
    );

`;
      return src.slice(0, sIdx) + naturalArm + src.slice(eIdx);
    },
  },
  {
    name: 'upgrade arcBoltRaw & arcSparkRaw to 32x32 chunky plasma mass & electric detonation',
    find: `        arcBoltRaw: makeRaw(16, 16, (g) => {
          // Outer electric corona & spikes
          g.fillStyle = '#0284c7';
          g.fillRect(1, 7, 14, 2);
          g.fillRect(7, 1, 2, 14);
          g.fillRect(3, 4, 10, 8);
          g.fillRect(4, 3, 8, 10);
          // Bright plasma diamond core
          g.fillStyle = '#38bdf8';
          g.fillRect(4, 5, 8, 6);
          g.fillRect(5, 4, 6, 8);
          // Hot white center
          g.fillStyle = '#e0f2fe';
          g.fillRect(5, 6, 6, 4);
          g.fillStyle = '#ffffff';
          g.fillRect(6, 7, 4, 2);
        }),
        arcSparkRaw: makeRaw(16, 16, (g) => {
          g.fillStyle = '#38bdf8';
          g.fillRect(0, 7, 16, 2);
          g.fillRect(7, 0, 2, 16);
          g.fillRect(2, 2, 3, 3);
          g.fillRect(11, 2, 3, 3);
          g.fillRect(2, 11, 3, 3);
          g.fillRect(11, 11, 3, 3);
          g.fillStyle = '#e0f2fe';
          g.fillRect(4, 5, 8, 6);
          g.fillRect(5, 4, 6, 8);
          g.fillStyle = '#ffffff';
          g.fillRect(6, 6, 4, 4);
        }),`,
    replace: `        arcBoltRaw: makeRaw(32, 32, (g) => {
          // Wide ionized plasma field & jagged electric corona tendrils
          g.fillStyle = '#0369a1';
          g.fillRect(2, 14, 28, 4);
          g.fillRect(14, 2, 4, 28);
          g.fillRect(5, 8, 22, 16);
          g.fillRect(8, 5, 16, 22);
          // Crackling diagonal discharge spurs
          g.fillStyle = '#0284c7';
          g.fillRect(4, 4, 4, 3);
          g.fillRect(24, 5, 4, 3);
          g.fillRect(5, 24, 3, 4);
          g.fillRect(23, 24, 4, 3);
          g.fillRect(7, 7, 18, 18);
          // Superheated cyan plasma body
          g.fillStyle = '#38bdf8';
          g.fillRect(8, 10, 16, 12);
          g.fillRect(10, 8, 12, 16);
          g.fillRect(3, 15, 26, 2);
          g.fillRect(15, 3, 2, 26);
          // Blinding inner plasma halo
          g.fillStyle = '#bae6fd';
          g.fillRect(10, 11, 12, 10);
          g.fillRect(11, 10, 10, 12);
          // Incandescent white-hot core
          g.fillStyle = '#ffffff';
          g.fillRect(12, 12, 8, 8);
          g.fillRect(11, 14, 10, 4);
          g.fillRect(14, 11, 4, 10);
        }),
        arcSparkRaw: makeRaw(32, 32, (g) => {
          // Violent plasma detonation ring & forked electrical arcs
          g.fillStyle = '#0284c7';
          g.fillRect(0, 14, 32, 4);
          g.fillRect(14, 0, 4, 32);
          g.fillRect(4, 4, 5, 5);
          g.fillRect(23, 4, 5, 5);
          g.fillRect(4, 23, 5, 5);
          g.fillRect(23, 23, 5, 5);
          g.fillStyle = '#38bdf8';
          g.fillRect(6, 9, 20, 14);
          g.fillRect(9, 6, 14, 20);
          g.fillRect(2, 15, 28, 2);
          g.fillRect(15, 2, 2, 28);
          g.fillStyle = '#e0f2fe';
          g.fillRect(9, 10, 14, 12);
          g.fillRect(10, 9, 12, 14);
          g.fillStyle = '#ffffff';
          g.fillRect(12, 12, 8, 8);
        }),`,
  },
  {
    name: 'boost dynamic world muzzle light flash on plasma discharge',
    find: `  if (lanceFlash > 0) {
    lanR += lanceFlash * 0.55;
    lanG += lanceFlash * 1.15;
    lanB += lanceFlash * 1.48;
  }`,
    replace: `  if (lanceFlash > 0) {
    lanR += lanceFlash * 0.85;
    lanG += lanceFlash * 1.75;
    lanB += lanceFlash * 2.25;
  }`,
  },
  {
    name: 'double player plasma bolt & impact detonation world scale',
    find: `      // Render player bolt cleanly right out of the prong mouth (0.68u) with a tight scale ramp
      if (pr.owner === 'PLAYER' && dist < 0.68) continue;
      const spr = isSpark
        ? megaSprites.arcSparkRaw
        : pr.owner === 'PLAYER'
          ? megaSprites.arcBoltRaw
          : megaSprites.enemyPulseRaw;
      const nearRamp = pr.owner === 'PLAYER' ? Math.min(1, (dist - 0.68) / 1.1) : 1;
      const sparkScale = isSpark
        ? 0.14 + Math.min(1, pr.life / 0.16) * 0.22
        : pr.owner === 'PLAYER'
          ? 0.065 + nearRamp * 0.145
          : 0.20;`,
    replace: `      // Render big glowing plasma orb right out of the prong mouth (0.62u) with meaty impact bursts
      if (pr.owner === 'PLAYER' && dist < 0.62) continue;
      const spr = isSpark
        ? megaSprites.arcSparkRaw
        : pr.owner === 'PLAYER'
          ? megaSprites.arcBoltRaw
          : megaSprites.enemyPulseRaw;
      const nearRamp = pr.owner === 'PLAYER' ? Math.min(1, (dist - 0.62) / 0.95) : 1;
      const sparkScale = isSpark
        ? 0.34 + Math.min(1, pr.life / 0.18) * 0.42
        : pr.owner === 'PLAYER'
          ? 0.18 + nearRamp * 0.24
          : 0.22;`,
  },
  {
    name: 'upgrade Pass 4B Arc-Lance recoil to 3-phase heavy plasma cannon slam + huge muzzle shockwave',
    find: `      // Punchy inward-and-right shoulder kick with tight spring settle
      const kick = Math.pow(activeRecoil, 1.8);
      const settle = Math.sin(activeRecoil * Math.PI) * (1 - activeRecoil);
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
        kick * 38 -
        settle * 6 +
        ventShiftX +
        ventJitterX;
      const rawTop =
        336 +
        Math.max(-22, Math.min(34, state.weaponLagY * 0.7)) +
        strideY +
        landDip +
        kick * 16 +
        settle * 8 +
        ventDropY +
        ventJitterY;
      const snapX = Math.round(rawLeft / pxScale) * pxScale;
      const snapY = Math.round(rawTop / pxScale) * pxScale;

      ctx.save();
      // Firing pivots on the receiver (0.36, 0.42) so inward scale + clockwise rock slam the gun
      // straight back-right into the shoulder without yanking the muzzle left; overheat blends to stock pivot
      const rotAngle = kick * 0.052 - ventPose * 0.23 + lockedDryRattle * 0.018;
      const sc = 1 + kick * 0.09 + ventPose * 0.07;
      if (Math.abs(rotAngle) > 0.002 || Math.abs(sc - 1) > 0.002) {
        const pivotX = snapX + sw * (0.36 + ventPose * 0.49);
        const pivotY = snapY + sh * (0.42 + ventPose * 0.36);
        ctx.translate(pivotX, pivotY);
        ctx.rotate(rotAngle);
        ctx.scale(sc, sc);
        ctx.translate(-pivotX, -pivotY);
      }

      const maxCharge = Math.max(1, Math.floor(mw!.maxCharge ?? 8));
      const chargeCount = Math.max(0, Math.min(maxCharge, Math.floor(mw!.charge ?? 0)));
      const flashHot = mw!.fireFlash > 0.14;

      // 1. MUZZLE FLASH & LAUNCH STREAK — drawn strictly BEHIND the gun sprite
      //    so the dark tungsten prongs and front sight cleanly silhouette in front of the blast
      if (mw!.fireFlash > 0.04) {
        const fx = snapX + Math.round(meta.muzzle[0]) * pxScale;
        const fy = snapY + Math.round(meta.muzzle[1]) * pxScale;
        const fAlpha = mw!.fireFlash;
        const grad = ctx.createRadialGradient(fx, fy, 4, fx, fy, 138 * fAlpha);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
        grad.addColorStop(0.24, 'rgba(186, 230, 253, 0.58)');
        grad.addColorStop(0.56, 'rgba(56, 189, 248, 0.22)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(fx - 148, fy - 148, 296, 296);

        // Pixel-crisp cyan/white starburst behind the prong fork
        if (flashHot) {
          const rCore = Math.round((6 + fAlpha * 7) * pxScale);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(fx - rCore, fy - pxScale, rCore * 2, pxScale * 2);
          ctx.fillRect(fx - pxScale, fy - rCore, pxScale * 2, rCore * 2);
          ctx.fillStyle = '#e0f2fe';
          const rMid = Math.round(rCore * 0.52);
          ctx.fillRect(fx - rMid, fy - pxScale, rMid * 2, pxScale * 2);
          ctx.fillRect(fx - pxScale, fy - rMid, pxScale * 2, rMid * 2);
        }

        // 1-frame ejection lance shooting out from behind the prong gap toward the crosshair
        if (fAlpha > 0.58) {
          const streakAlpha = Math.min(1, (fAlpha - 0.58) / 0.38);
          ctx.save();
          ctx.globalAlpha = streakAlpha * 0.82;
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + (640 - fx) * 0.62, fy + (360 - fy) * 0.62);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + (640 - fx) * 0.54, fy + (360 - fy) * 0.54);
          ctx.stroke();
          ctx.restore();
        }
      }`,
    replace: `      // 3-phase heavy plasma-cannon recoil:
      // 1) Instant violent full-chassis slam straight back-right & up as one solid mass
      // 2) Brief hydraulic buffer dwell near peak compression (real mechanical weight)
      // 3) Weighted forward return with a subtle settle dip back onto target
      const kickRaw = activeRecoil > 0.72
        ? 0.86 + ((activeRecoil - 0.72) / 0.28) * 0.14
        : Math.pow(activeRecoil / 0.72, 1.35) * 0.86;
      const kick = activeRecoil > 0 ? Math.max(0, Math.min(1, kickRaw)) : 0;
      const settle = activeRecoil > 0 && activeRecoil < 0.55
        ? Math.sin((activeRecoil / 0.55) * Math.PI)
        : 0;
      const blastPeak = activeRecoil > 0.76 ? (activeRecoil - 0.76) / 0.24 : 0;
      const blastShakeX = blastPeak > 0 ? Math.sin(t * 165) * 6.5 * blastPeak : 0;
      const blastShakeY = blastPeak > 0 ? Math.cos(t * 142) * 5.2 * blastPeak : 0;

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
        kick * 40 -
        settle * 10 +
        blastShakeX +
        ventShiftX +
        ventJitterX;
      const rawTop =
        336 +
        Math.max(-22, Math.min(34, state.weaponLagY * 0.7)) +
        strideY +
        landDip -
        kick * 34 +
        settle * 16 +
        blastShakeY +
        ventDropY +
        ventJitterY;
      const snapX = Math.round(rawLeft / pxScale) * pxScale;
      const snapY = Math.round(rawTop / pxScale) * pxScale;

      // Brief ambient cyan concussion wash on the opening blast frames
      if (mw!.fireFlash > 0.35) {
        const washA = ((mw!.fireFlash - 0.35) / 0.65) * 0.14;
        ctx.save();
        ctx.fillStyle = \`rgba(125, 211, 252, \${washA.toFixed(3)})\`;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      ctx.save();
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

      // 2. Heavy full-chassis Z-compression along the barrel's vanishing axis + slight shoulder roll
      if (kick > 0.002) {
        const vpX = snapX + 24 * pxScale;
        const vpY = snapY + 42 * pxScale;
        const zSc = 1 + kick * 0.24;
        ctx.translate(vpX, vpY);
        ctx.scale(zSc, zSc);
        ctx.translate(-vpX, -vpY);

        const rPivotX = snapX + sw * 0.58;
        const rPivotY = snapY + sh * 0.66;
        ctx.translate(rPivotX, rPivotY);
        ctx.rotate(kick * 0.042);
        ctx.translate(-rPivotX, -rPivotY);
      }

      const maxCharge = Math.max(1, Math.floor(mw!.maxCharge ?? 8));
      const chargeCount = Math.max(0, Math.min(maxCharge, Math.floor(mw!.charge ?? 0)));
      const flashHot = mw!.fireFlash > 0.14;

      // 1. HEAVY ARC-PLASMA MUZZLE BLAST, SHOCK RING & FORKED LIGHTNING — strictly BEHIND gun silhouette
      if (mw!.fireFlash > 0.04) {
        const fx = snapX + Math.round(meta.muzzle[0]) * pxScale;
        const fy = snapY + Math.round(meta.muzzle[1]) * pxScale;
        const fAlpha = mw!.fireFlash;
        const blastR = 235 * Math.pow(fAlpha, 0.65);
        const grad = ctx.createRadialGradient(fx, fy, 6, fx, fy, blastR);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
        grad.addColorStop(0.20, 'rgba(224, 242, 254, 0.84)');
        grad.addColorStop(0.48, 'rgba(56, 189, 248, 0.42)');
        grad.addColorStop(0.78, 'rgba(2, 132, 199, 0.14)');
        grad.addColorStop(1, 'rgba(2, 132, 199, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(fx - blastR, fy - blastR, blastR * 2, blastR * 2);

        // Expanding ionized shockwave ring around muzzle on discharge
        const expand = 1 - fAlpha;
        const ringR = (16 + expand * 54) * pxScale;
        ctx.save();
        ctx.strokeStyle = \`rgba(186, 230, 253, \${Math.min(0.85, fAlpha * 0.95)})\`;
        ctx.lineWidth = Math.max(2, pxScale * 2 * fAlpha);
        ctx.beginPath();
        ctx.ellipse(fx, fy, ringR, ringR * 0.72, -0.25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Big pixel-crisp plasma flare + jagged branching discharge arcs
        if (flashHot) {
          const rCore = Math.round((11 + fAlpha * 14) * pxScale);
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(fx - rCore, fy - pxScale * 2, rCore * 2, pxScale * 4);
          ctx.fillRect(fx - pxScale * 2, fy - rCore, pxScale * 4, rCore * 2);
          ctx.fillStyle = '#38bdf8';
          const rSub = Math.round(rCore * 0.75);
          ctx.fillRect(fx - rSub, fy - pxScale * 2, rSub * 2, pxScale * 4);
          ctx.fillRect(fx - pxScale * 2, fy - rSub, pxScale * 4, rSub * 2);
          ctx.fillStyle = '#ffffff';
          const rHot = Math.round(rCore * 0.42);
          ctx.fillRect(fx - rHot, fy - rHot, rHot * 2, rHot * 2);

          // 5 jagged plasma discharge tendrils lashing out from the prong gap
          const tick = Math.floor(t * 48);
          ctx.save();
          ctx.lineCap = 'square';
          for (let ai = 0; ai < 5; ai++) {
            const ang = -2.6 + ai * 0.82 + (((tick * 17 + ai * 31) % 7) - 3) * 0.08;
            const len = (22 + ((tick * 13 + ai * 19) % 16)) * pxScale * fAlpha;
            const mx = fx + Math.cos(ang) * len * 0.52 + (((tick + ai * 7) % 5) - 2) * pxScale * 2;
            const my = fy + Math.sin(ang) * len * 0.52 + (((tick * 3 + ai) % 5) - 2) * pxScale * 2;
            const ex = fx + Math.cos(ang) * len;
            const ey = fy + Math.sin(ang) * len;
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = pxScale * 2;
            ctx.beginPath();
            ctx.moveTo(fx, fy);
            ctx.lineTo(mx, my);
            ctx.lineTo(ex, ey);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = pxScale;
            ctx.stroke();
          }
          ctx.restore();
        }

        // Thick plasma blast plume blasting forward toward the crosshair on opening frames
        if (fAlpha > 0.42) {
          const streakAlpha = Math.min(1, (fAlpha - 0.42) / 0.50);
          const tx = fx + (640 - fx) * 0.74;
          const ty = fy + (360 - fy) * 0.74;
          ctx.save();
          ctx.globalAlpha = streakAlpha * 0.88;
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 22 * streakAlpha;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 11 * streakAlpha;
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 4 * streakAlpha;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + (640 - fx) * 0.62, fy + (360 - fy) * 0.62);
          ctx.stroke();
          ctx.restore();
        }
      }`,
  },
  {
    name: 'seat rebuilt steep-forearm work-lamp cleanly through bottom edge',
    find: `      // Grounded past right (1364) and bottom (810) viewport edges so forearm sleeve never clips
      const restLeft = cam.isTouch ? 756 : 824;
      const rawLeft =
        restLeft +
        Math.max(-34, Math.min(34, state.lanternLagX * 0.9)) +
        strideX;
      const rawTop =
        342 +
        Math.max(-22, Math.min(34, state.lanternLagY * 0.82)) +
        strideY +
        landDip;`,
    replace: `      // Grounded cleanly through bottom edge (y=316..784) so steep forearm never detaches on sway/jump
      const restLeft = cam.isTouch ? 768 : 836;
      const rawLeft =
        restLeft +
        Math.max(-34, Math.min(34, state.lanternLagX * 0.9)) +
        strideX;
      const rawTop =
        316 +
        Math.max(-22, Math.min(34, state.lanternLagY * 0.82)) +
        strideY +
        landDip;`,
  },
]);

// 3. FirstPersonTestScreen.tsx — reliable pit fall-arrest respawn + heavy plasma camera punch & recoil timing
patchFile('src/components/FirstPersonTestScreen.tsx', [
  {
    name: 'heavier camera pitch punch & physical knockback on plasma shot',
    find: `    // Lock shot elevation to player's exact crosshair pitch BEFORE applying recoil climb
    const aimPitch = cam.pitch;
    const kickPitch = 0.014;
    cam.pitch = Math.min(0.42, cam.pitch + kickPitch);
    c.recoilPitch = Math.min(0.055, c.recoilPitch + kickPitch);

    const dirX = Math.cos(cam.angle);
    const dirY = Math.sin(cam.angle);
    simRef.current.velX -= dirX * 0.28;
    simRef.current.velY -= dirY * 0.28;`,
    replace: `    // Lock shot elevation to player's exact crosshair pitch BEFORE applying heavy plasma recoil climb
    const aimPitch = cam.pitch;
    const kickPitch = 0.036;
    cam.pitch = Math.min(0.42, cam.pitch + kickPitch);
    c.recoilPitch = Math.min(0.088, c.recoilPitch + kickPitch);

    const dirX = Math.cos(cam.angle);
    const dirY = Math.sin(cam.angle);
    simRef.current.velX -= dirX * 0.55;
    simRef.current.velY -= dirY * 0.55;`,
  },
  {
    name: 'safe-margin lastSafe tracking & reliable pit fall-arrest respawn (clears velocity + validates deck)',
    find: `          if (groundH > -5.5 && Math.abs(curEyeZ - targetEyeZ) < 0.25) {
            sim.lastSafeX = cam.x;
            sim.lastSafeY = cam.y;
            sim.lastSafeZ = targetEyeZ;
          }`,
    replace: `          if (groundH > -5.5 && Math.abs(curEyeZ - targetEyeZ) < 0.25) {
            // Only record safe deck respawn when a +/-0.40 margin around the player is also solid ground
            // so fall-arrest never drops the player back onto a 1cm razor lip over the pit
            const margin = 0.40;
            const sampleOk = (sx: number, sy: number) => {
              const gxS = ((Math.floor(sx) % mw) + mw) % mw;
              const gyS = ((Math.floor(sy) % mh) + mh) % mh;
              const tileS = activeGeo.grid[gyS]?.[gxS] ?? 1;
              const fhS = activeGeo.floorH?.[gyS]?.[gxS] ?? -12;
              return (tileS === 0 || tileS === 3) && fhS > -5.5;
            };
            if (
              sampleOk(cam.x - margin, cam.y) &&
              sampleOk(cam.x + margin, cam.y) &&
              sampleOk(cam.x, cam.y - margin) &&
              sampleOk(cam.x, cam.y + margin)
            ) {
              sim.lastSafeX = cam.x;
              sim.lastSafeY = cam.y;
              sim.lastSafeZ = targetEyeZ;
            }
          }`,
  },
  {
    name: 'make pit fall arrest trigger cleanly at -2.8, zero velX/velY/velZ, validate safe tile & give tactile feedback',
    find: `          if ((cam.eyeZ ?? 0.5) < -3.8) {
            cam.x = sim.lastSafeX;
            cam.y = sim.lastSafeY;
            cam.eyeZ = sim.lastSafeZ;
            sim.velZ = 0;
            if (stalkerEnabledRef.current && stalkerRef.current) {
              stalkerRef.current.blackoutAlpha = 1.0;
            }
            try {
              ChiptuneAudio.playStructuralShift?.(0, 1.05);
            } catch {}
            showWhisper('FALL ARREST // TELEMETRY RESET TO LAST DECK', 3600, 'CRITICAL');
          }`,
    replace: `          if ((cam.eyeZ ?? 0.5) < -2.8) {
            // Verify lastSafe is still solid deck; otherwise fall back to sector start bay
            const lsGx = ((Math.floor(sim.lastSafeX) % mw) + mw) % mw;
            const lsGy = ((Math.floor(sim.lastSafeY) % mh) + mh) % mh;
            const lsFloor = activeGeo.floorH?.[lsGy]?.[lsGx] ?? -12;
            const lsTile = activeGeo.grid[lsGy]?.[lsGx] ?? 1;
            const safeValid = lsFloor > -5.5 && (lsTile === 0 || lsTile === 3);

            const rstX = safeValid ? sim.lastSafeX : layout.start.x + 0.5;
            const rstY = safeValid ? sim.lastSafeY : layout.start.y + 0.5;
            const rstGx = ((Math.floor(rstX) % mw) + mw) % mw;
            const rstGy = ((Math.floor(rstY) % mh) + mh) % mh;
            const rstZ = safeValid
              ? sim.lastSafeZ
              : (activeGeo.floorH?.[rstGy]?.[rstGx] ?? 0) + 0.5;

            cam.x = rstX;
            cam.y = rstY;
            cam.eyeZ = rstZ;
            cam.landingRecoil = 0.85;
            sim.velX = 0;
            sim.velY = 0;
            sim.velZ = 0;
            megaCombatRef.current.hurtFlash = Math.max(megaCombatRef.current.hurtFlash, 0.55);
            if (stalkerEnabledRef.current && stalkerRef.current) {
              stalkerRef.current.blackoutAlpha = 1.0;
            }
            try {
              ChiptuneAudio.playStructuralShift?.(0, 1.05);
            } catch {}
            showWhisper('FALL ARREST // TELEMETRY RESET TO LAST DECK', 3600, 'CRITICAL');
          }`,
  },
  {
    name: 'tune fireFlash & heavy-cannon recoil recovery pacing',
    find: `          w.fireFlash = Math.max(0, w.fireFlash - dt * 7.0);
          w.recoil = Math.max(0, w.recoil - dt * 3.8);`,
    replace: `          w.fireFlash = Math.max(0, w.fireFlash - dt * 5.2);
          w.recoil = Math.max(0, w.recoil - dt * 2.75);`,
  },
]);
