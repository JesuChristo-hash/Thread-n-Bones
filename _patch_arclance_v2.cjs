const fs = require('fs');

function patchFile(filePath, replacements) {
  let src = fs.readFileSync(filePath, 'utf8');
  for (const { name, find, replace } of replacements) {
    if (!src.includes(find)) {
      throw new Error(`[${filePath}] Anchor not found: ${name}`);
    }
    src = src.replace(find, replace);
  }
  fs.writeFileSync(filePath, src, 'utf8');
  console.log(`OK: ${filePath}`);
}

// 1. ChiptuneAudio.ts — punchier, crisper discharge + subtle mechanical recharge tick
patchFile('src/audio/ChiptuneAudio.ts', [
  {
    name: 'rebalance playArcLanceFire & playArcLanceRecharge',
    find: `  playArcLanceFire() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    // 1. High-voltage air crack (bandpassed noise transient)
    const nLen = Math.floor(this.ctx.sampleRate * 0.11);
    const nBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
    const ch = nBuf.getChannelData(0);
    for (let i = 0; i < nLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (nLen * 0.34));
    }
    const nSrc = this.ctx.createBufferSource();
    nSrc.buffer = nBuf;
    const nFilt = this.ctx.createBiquadFilter();
    nFilt.type = 'bandpass';
    nFilt.frequency.setValueAtTime(2600, now);
    nFilt.frequency.exponentialRampToValueAtTime(680, now + 0.1);
    nFilt.Q.setValueAtTime(1.4, now);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.36, now + 0.003);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.105);
    nSrc.connect(nFilt);
    nFilt.connect(nGain);
    nGain.connect(dest);
    nSrc.start(now);

    // 2. Magnetic rail snap (filtered sawtooth)
    const osc = this.ctx.createOscillator();
    const oFilt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.16);
    oFilt.type = 'lowpass';
    oFilt.frequency.setValueAtTime(3400, now);
    oFilt.frequency.exponentialRampToValueAtTime(420, now + 0.17);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.26, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(oFilt);
    oFilt.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.19);

    // 3. Heavy breech sub-thump (gives two-handed cannon weight)
    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(148, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.23);
    sGain.gain.setValueAtTime(0.0001, now);
    sGain.gain.linearRampToValueAtTime(0.42, now + 0.005);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    sub.connect(sGain);
    sGain.connect(dest);
    sub.start(now);
    sub.stop(now + 0.27);

    // 4. Induction coil ring-out tail
    const ring = this.ctx.createOscillator();
    const rGain = this.ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(520, now + 0.02);
    ring.frequency.exponentialRampToValueAtTime(310, now + 0.24);
    rGain.gain.setValueAtTime(0.0001, now + 0.02);
    rGain.gain.linearRampToValueAtTime(0.075, now + 0.04);
    rGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    ring.connect(rGain);
    rGain.connect(dest);
    ring.start(now + 0.02);
    ring.stop(now + 0.26);
  },

  playArcLanceDryFire() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1550, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.032);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.042);
  },

  playArcLanceRecharge(pip = 1, maxPip = 4) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    const ratio = Math.max(0, Math.min(1, pip / Math.max(1, maxPip)));
    const base = 360 + ratio * 340;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.24, now + 0.055);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.075);
  },`,
    replace: `  playArcLanceFire() {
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
  },

  playArcLanceDryFire() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.028);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.036);
  },

  playArcLanceRecharge(pip = 1, maxPip = 4) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    // Quiet dry relay tick; subtle metallic lock-in when full
    const isFull = pip >= maxPip;
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(isFull ? 960 : 620 + pip * 65, now);
    osc.frequency.exponentialRampToValueAtTime(isFull ? 440 : 280, now + 0.024);
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(isFull ? 1600 : 1100, now);
    filt.Q.setValueAtTime(2.0, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(isFull ? 0.036 : 0.022, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (isFull ? 0.045 : 0.026));
    osc.connect(filt);
    filt.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + (isFull ? 0.05 : 0.03));
  },`,
  },
]);

// 2. fpsRenderer.ts — 3D projectile z, near-plane pop fix, foreshortened grounded 2-handed Arc-Lance
patchFile('src/utils/fpsRenderer.ts', [
  {
    name: 'FpsMegaProjectile add z & vz',
    find: `export interface FpsMegaProjectile {
  id: string;
  owner: 'PLAYER' | 'ENEMY' | 'SPARK';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}`,
    replace: `export interface FpsMegaProjectile {
  id: string;
  owner: 'PLAYER' | 'ENEMY' | 'SPARK';
  x: number;
  y: number;
  z?: number;
  vx: number;
  vy: number;
  vz?: number;
  life: number;
}`,
  },
  {
    name: 'rebuild buildArcLance with proper forward foreshortening & seamless grounded forearms',
    find: `      const buildArcLance = (firing: boolean): HTMLCanvasElement => {
        const c = document.createElement('canvas');
        c.width = 156;
        c.height = 108;
        const g = c.getContext('2d')!;
        g.imageSmoothingEnabled = false;

        const px = (x: number, y: number, w: number, h: number, col: string) => {
          g.fillStyle = col;
          g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
        };

        const diag = (
          x0: number,
          y0: number,
          steps: number,
          dx: number,
          dy: number,
          w: number,
          h: number,
          col: string
        ) => {
          g.fillStyle = col;
          for (let i = 0; i < steps; i++) {
            g.fillRect(Math.round(x0 + dx * i), Math.round(y0 + dy * i), w, h);
          }
        };

        // --- 1. UPPER (FAR) RAIL PRONG extending forward-left toward crosshair ---
        diag(18, 12, 28, 1.0, 0.52, 4, 6, '#0d1117');
        diag(19, 13, 27, 1.0, 0.52, 3, 4, '#475569');
        diag(19, 13, 26, 1.0, 0.52, 3, 1, '#94a3b8');
        px(16, 12, 6, 3, '#cbd5e1');
        px(15, 13, 3, 2, '#f8fafc');

        // --- 2. CENTRAL PLASMA CHANNEL & INSULATOR CORE ---
        diag(26, 19, 28, 1.0, 0.52, 5, 11, '#0d1117');
        diag(28, 21, 24, 1.0, 0.52, 4, 7, '#1b2430');
        diag(31, 23, 18, 1.0, 0.52, 3, 3, firing ? '#bae6fd' : '#0369a1');
        if (firing) {
          diag(29, 23, 20, 1.0, 0.52, 2, 2, '#ffffff');
        }

        // --- 3. THREE HEAVY COPPER INDUCTION COILS ---
        for (let ci = 0; ci < 3; ci++) {
          const cx = 42 + ci * 10;
          const cy = 23 + ci * 5;
          // Outer dark casing
          px(cx - 1, cy - 1, 9, 20, '#0d1117');
          // Stepped cylinder shading
          px(cx, cy, 7, 18, '#8f4820');
          px(cx, cy + 12, 7, 6, '#5c2c12');
          px(cx + 1, cy + 1, 5, 7, firing ? '#f59e0b' : '#c9763d');
          px(cx + 2, cy + 2, 3, 3, firing ? '#fef08a' : '#eba367');
          // Top cooling clamp bridge
          px(cx + 1, cy - 2, 5, 2, '#334155');
          px(cx + 2, cy - 2, 3, 1, '#64748b');
        }

        // --- 4. LOWER (NEAR) RAIL PRONG ---
        diag(11, 24, 34, 1.0, 0.52, 5, 8, '#0d1117');
        diag(12, 25, 33, 1.0, 0.52, 4, 6, '#334155');
        diag(12, 25, 32, 1.0, 0.52, 4, 2, '#64748b');
        diag(12, 25, 22, 1.0, 0.52, 3, 1, '#cbd5e1');
        px(9, 24, 6, 4, '#cbd5e1');
        px(8, 25, 3, 2, '#ffffff');

        // --- 5. UNDER-BARREL INSULATED FOREGRIP HOUSING ---
        diag(38, 43, 28, 1.0, 0.52, 6, 12, '#0d1117');
        diag(40, 45, 25, 1.0, 0.52, 5, 8, '#1e252e');
        for (let r = 0; r < 5; r++) {
          px(42 + r * 5, 48 + Math.round(r * 2.5), 3, 7, '#0f141b');
        }

        // --- 6. MAIN HEAVY RECEIVER CHASSIS (beveled industrial gunmetal) ---
        diag(68, 34, 58, 1.0, 0.52, 12, 34, '#0d1117');
        diag(70, 36, 54, 1.0, 0.52, 10, 30, '#333f4f');
        // Sloped top deck bevel
        diag(71, 36, 52, 1.0, 0.52, 9, 8, '#4b5869');
        diag(72, 36, 48, 1.0, 0.52, 6, 2, '#7c8ca1');
        // Underside shadow belly
        diag(70, 56, 52, 1.0, 0.52, 10, 10, '#1e252e');
        // Recessed cooling louvers along near flank
        for (let v = 0; v < 4; v++) {
          const vx = 76 + v * 7;
          const vy = 53 + Math.round(v * 3.5);
          px(vx, vy, 5, 9, '#0d1117');
          px(vx + 1, vy + 1, 3, 7, firing ? '#38bdf8' : '#182230');
          if (firing) px(vx + 2, vy + 2, 1, 5, '#e0f2fe');
        }
        // Rivet bolts & brass serial plate
        px(73, 46, 2, 2, '#94a3b8');
        px(110, 65, 2, 2, '#94a3b8');
        px(72, 64, 12, 5, '#0d1117');
        for (let s = 0; s < 3; s++) {
          px(73 + s * 4, 65, 2, 3, '#d97706');
        }

        // Top Diegetic Capacitor Bezel (4 physical LED slots painted live in Pass 4B)
        diag(78, 39, 32, 1.0, 0.52, 6, 8, '#0d1117');
        diag(79, 40, 30, 1.0, 0.52, 4, 6, '#141c26');

        // Rear heavy battery stock extending off bottom-right
        px(116, 60, 40, 48, '#0d1117');
        px(118, 62, 38, 46, '#26303d');
        px(120, 62, 36, 10, '#3e4c5e');
        px(122, 62, 34, 2, '#64748b');

        // --- 7. LEFT SUPPORT HAND & FOREARM (bracing under-barrel foregrip) ---
        // Armored sleeve entering from bottom-left
        diag(2, 92, 34, 1.0, -0.78, 18, 22, '#0d1117');
        diag(4, 94, 32, 1.0, -0.78, 14, 18, '#1b222b');
        diag(6, 94, 28, 1.0, -0.78, 6, 14, '#293340');
        // Wrist cuff seam
        px(28, 68, 16, 10, '#0d1117');
        px(30, 70, 12, 6, '#334155');
        px(31, 70, 10, 2, '#475569');
        // Heavy gloved palm + 4 curled fingers wrapping up the near side of the foregrip
        px(36, 54, 29, 22, '#0d1117');
        px(38, 56, 25, 18, '#1e2630');
        for (let f = 0; f < 4; f++) {
          const fx = 38 + f * 6;
          const fy = 52 + Math.round(f * 2.2);
          px(fx - 1, fy - 1, 6, 15, '#0d1117');
          px(fx, fy, 4, 13, '#2b3644');
          px(fx, fy, 4, 3, '#465569'); // knuckle highlight
          px(fx + 1, fy + 6, 3, 2, '#182029'); // joint crease
        }

        // --- 8. RIGHT TRIGGER HAND & FOREARM (braced on rear grip/stock) ---
        // Rear forearm entering from bottom-right
        diag(116, 86, 36, 1.0, 0.55, 24, 26, '#0d1117');
        diag(118, 88, 34, 1.0, 0.55, 20, 22, '#1a2028');
        diag(122, 88, 30, 1.0, 0.55, 8, 18, '#28323f');
        // Right gloved wrist & palm wrapping the rear pistol grip
        px(100, 68, 28, 30, '#0d1117');
        px(102, 70, 24, 26, '#232c38');
        px(104, 72, 18, 16, '#303b4a');
        px(105, 72, 14, 3, '#475569');
        // Trigger hand fingers stacked along rear grip
        for (let rf = 0; rf < 3; rf++) {
          px(97, 74 + rf * 7, 13, 6, '#0d1117');
          px(98, 75 + rf * 7, 11, 4, '#2b3644');
          px(98, 75 + rf * 7, 9, 1, '#465569');
        }
        // Gloved thumb resting on upper receiver cheek
        px(98, 56, 14, 9, '#0d1117');
        px(100, 58, 10, 5, '#334155');
        px(101, 58, 7, 2, '#475569');

        // --- 9. FIRING BAYER-DITHERED MUZZLE BLOOM & ELECTRIC FORKS ---
        if (firing) {
          const cx = 14;
          const cy = 20;
          for (let y = 0; y < 44; y++) {
            for (let x = 0; x < 40; x++) {
              const d = Math.hypot(x - cx, y - cy);
              const bayer = ((x & 1) ^ (y & 1)) === 0;
              if (d < 5.2) {
                px(x, y, 1, 1, '#ffffff');
              } else if (d < 9.5) {
                px(x, y, 1, 1, bayer ? '#ffffff' : '#bae6fd');
              } else if (d < 15.5) {
                if (bayer || d < 12) px(x, y, 1, 1, '#38bdf8');
              } else if (d < 21 && bayer && ((x + y) % 3 === 0)) {
                px(x, y, 1, 1, '#0284c7');
              }
            }
          }
          // Jagged white-cyan lightning forks across prongs
          px(4, 15, 7, 2, '#ffffff');
          px(10, 8, 2, 7, '#bae6fd');
          px(18, 7, 4, 2, '#38bdf8');
          px(3, 27, 8, 2, '#bae6fd');
          px(19, 31, 6, 2, '#38bdf8');
          px(24, 16, 8, 2, '#e0f2fe');
        }
        return c;
      };`,
    replace: `      const buildArcLance = (firing: boolean): HTMLCanvasElement => {
        // Foreshortened first-person two-handed rail cannon aimed forward into the room
        // Extra height at bottom (124px) keeps forearms planted off-screen during recoil/sway
        const c = document.createElement('canvas');
        c.width = 152;
        c.height = 124;
        const g = c.getContext('2d')!;
        g.imageSmoothingEnabled = false;

        const px = (x: number, y: number, w: number, h: number, col: string) => {
          g.fillStyle = col;
          g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
        };

        const sweep = (
          x0: number,
          y0: number,
          steps: number,
          dx: number,
          dy: number,
          w0: number,
          h0: number,
          dw: number,
          dh: number,
          col: string
        ) => {
          g.fillStyle = col;
          for (let i = 0; i < steps; i++) {
            const t = steps > 1 ? i / (steps - 1) : 0;
            g.fillRect(
              Math.round(x0 + dx * i),
              Math.round(y0 + dy * i),
              Math.max(1, Math.round(w0 + dw * t)),
              Math.max(1, Math.round(h0 + dh * t))
            );
          }
        };

        // --- 1. TWIN FORESHORTENED RAIL PRONGS (pointing forward-up-left toward crosshair) ---
        // Upper-left rail prong
        sweep(34, 13, 22, 0.72, 0.86, 5, 5, 4, 3, '#0d1117');
        sweep(35, 14, 21, 0.72, 0.86, 3, 3, 4, 3, '#475569');
        sweep(35, 14, 20, 0.72, 0.86, 3, 1, 3, 1, '#94a3b8');
        px(33, 12, 5, 3, '#cbd5e1');
        px(33, 12, 3, 2, '#f8fafc');

        // Upper-right rail prong
        sweep(49, 10, 22, 0.84, 0.84, 5, 5, 4, 3, '#0d1117');
        sweep(50, 11, 21, 0.84, 0.84, 3, 3, 4, 3, '#3b4758');
        sweep(50, 11, 20, 0.84, 0.84, 3, 1, 3, 1, '#94a3b8');
        px(48, 9, 5, 3, '#cbd5e1');
        px(49, 9, 3, 2, '#f8fafc');

        // Central glowing plasma rail channel between the prongs
        sweep(42, 16, 26, 0.78, 0.86, 6, 5, 5, 4, '#0d1117');
        sweep(43, 17, 25, 0.78, 0.86, 4, 3, 4, 3, '#17212c');
        sweep(44, 18, 22, 0.78, 0.86, 2, 2, 2, 2, firing ? '#bae6fd' : '#0369a1');
        if (firing) {
          sweep(44, 18, 22, 0.78, 0.86, 2, 1, 1, 1, '#ffffff');
        }

        // --- 2. THREE STEPPED COPPER INDUCTION COILS (growing larger toward camera) ---
        for (let ci = 0; ci < 3; ci++) {
          const cx = 44 + ci * 9;
          const cy = 24 + ci * 9;
          const cw = 22 + ci * 5;
          const ch = 12 + ci * 2;
          // Dark bevel housing
          px(cx - 2, cy - 1, cw + 4, ch + 3, '#0d1117');
          // Underside shadow copper
          px(cx, cy, cw, ch, '#6b3315');
          // Mid copper wrap
          px(cx + 1, cy, cw - 2, Math.round(ch * 0.7), '#a85525');
          // Top specular copper band
          px(cx + 3, cy + 1, cw - 6, Math.max(3, Math.round(ch * 0.35)), firing ? '#f59e0b' : '#d68246');
          px(cx + 6, cy + 1, cw - 12, 2, firing ? '#fef08a' : '#f2b57e');
          // Side steel clamping rails
          px(cx - 1, cy + 1, 3, ch - 1, '#334155');
          px(cx + cw - 2, cy + 1, 3, ch - 1, '#334155');
          px(cx, cy + 1, 1, ch - 2, '#64748b');
        }

        // --- 3. UNDER-BARREL RIBBED FOREGRIP ---
        sweep(48, 42, 22, 0.82, 0.85, 16, 10, 8, 6, '#0d1117');
        sweep(50, 44, 20, 0.82, 0.85, 12, 7, 7, 5, '#1d242e');

        // --- 4. HEAVY ARMORED RECEIVER CHASSIS (thick perspective block) ---
        sweep(62, 46, 46, 0.86, 0.88, 34, 22, 22, 18, '#0d1117');
        // Main gunmetal body
        sweep(64, 48, 44, 0.86, 0.88, 30, 18, 20, 16, '#313d4d');
        // Bright sloped upper deck
        sweep(66, 48, 42, 0.86, 0.88, 26, 7, 18, 6, '#4b5869');
        sweep(68, 48, 40, 0.86, 0.88, 22, 2, 14, 2, '#7d8ea3');
        // Dark left cheek bevel (near face)
        sweep(64, 56, 40, 0.86, 0.88, 7, 12, 4, 8, '#1e2631');
        // Cooling louver vents along left flank
        for (let v = 0; v < 4; v++) {
          const vx = 68 + v * 6;
          const vy = 58 + v * 6;
          px(vx, vy, 6, 8, '#0d1117');
          px(vx + 1, vy + 1, 4, 6, firing ? '#38bdf8' : '#15202b');
          if (firing) px(vx + 2, vy + 2, 2, 4, '#e0f2fe');
        }
        // Brass industrial warning stripes on near cheek
        px(72, 75, 13, 5, '#0d1117');
        for (let s = 0; s < 3; s++) {
          px(73 + s * 4, 76, 2, 3, '#d97706');
        }

        // Top Diegetic 4-Cell Capacitor Bezel (live LEDs drawn in Pass 4B)
        sweep(75, 51, 24, 0.86, 0.88, 12, 6, 4, 2, '#0d1117');
        sweep(76, 52, 22, 0.86, 0.88, 10, 4, 3, 1, '#141c26');

        // Rear heavy battery stock bleeding cleanly off bottom-right corner
        px(98, 78, 54, 46, '#0d1117');
        px(100, 80, 52, 44, '#242e3b');
        px(102, 80, 50, 10, '#3a4859');
        px(104, 80, 48, 2, '#64748b');

        // --- 5. LEFT SUPPORT ARM & GLOVED HAND (continuous from bottom edge up onto foregrip) ---
        // Solid heavy sleeve sweeping cleanly from bottom-left (y=124) into wrist without any gap
        sweep(14, 114, 36, 0.88, -1.22, 32, 26, -8, -8, '#0d1117');
        sweep(17, 116, 34, 0.88, -1.22, 26, 22, -7, -6, '#1a212b');
        sweep(20, 116, 32, 0.88, -1.22, 11, 20, -3, -5, '#283240');
        // Solid bottom fill anchor so forearm never clips off bottom
        px(6, 102, 44, 22, '#0d1117');
        px(9, 104, 38, 20, '#1a212b');
        px(12, 104, 14, 20, '#283240');
        // Armored wrist cuff
        px(38, 66, 22, 12, '#0d1117');
        px(40, 68, 18, 8, '#334155');
        px(41, 68, 15, 2, '#475569');
        // Left gloved palm & 4 curled fingers tightly gripping the under-barrel foregrip
        px(44, 52, 26, 22, '#0d1117');
        px(46, 54, 22, 18, '#1e2630');
        for (let f = 0; f < 4; f++) {
          const fx = 46 + f * 5;
          const fy = 49 + Math.round(f * 3.2);
          px(fx - 1, fy - 1, 6, 14, '#0d1117');
          px(fx, fy, 4, 12, '#2d3948');
          px(fx, fy, 4, 3, '#4b5c70');
          px(fx + 1, fy + 6, 3, 2, '#182029');
        }

        // --- 6. RIGHT TRIGGER HAND & ARM (grounded into bottom-right) ---
        px(108, 92, 44, 32, '#0d1117');
        px(110, 94, 42, 30, '#1a212b');
        px(114, 94, 18, 30, '#283240');
        // Right glove palm + wrapped trigger fingers on rear stock cheek
        px(94, 74, 30, 34, '#0d1117');
        px(96, 76, 26, 30, '#232c38');
        px(98, 78, 18, 18, '#313d4d');
        px(99, 78, 14, 3, '#4b5c70');
        for (let rf = 0; rf < 3; rf++) {
          px(90, 81 + rf * 7, 13, 6, '#0d1117');
          px(91, 82 + rf * 7, 11, 4, '#2d3948');
          px(91, 82 + rf * 7, 9, 1, '#4b5c70');
        }
        // Gloved thumb resting firmly on upper receiver rail
        px(93, 65, 14, 9, '#0d1117');
        px(95, 67, 10, 5, '#334155');
        px(96, 67, 7, 2, '#4b5c70');

        // --- 7. FIRING BAYER-DITHERED MUZZLE BLOOM AT PRONG TIPS ---
        if (firing) {
          const cx = 42;
          const cy = 15;
          for (let y = 0; y < 38; y++) {
            for (let x = 18; x < 68; x++) {
              const d = Math.hypot(x - cx, y - cy);
              const bayer = ((x & 1) ^ (y & 1)) === 0;
              if (d < 5.5) {
                px(x, y, 1, 1, '#ffffff');
              } else if (d < 10.0) {
                px(x, y, 1, 1, bayer ? '#ffffff' : '#bae6fd');
              } else if (d < 16.0) {
                if (bayer || d < 12.5) px(x, y, 1, 1, '#38bdf8');
              } else if (d < 21 && bayer && ((x + y) % 3 === 0)) {
                px(x, y, 1, 1, '#0284c7');
              }
            }
          }
          // Crisp arc forks shooting outward from tips
          px(25, 11, 8, 2, '#ffffff');
          px(38, 2, 2, 8, '#bae6fd');
          px(52, 5, 7, 2, '#38bdf8');
          px(28, 22, 7, 2, '#bae6fd');
          px(50, 21, 8, 2, '#e0f2fe');
        }
        return c;
      };`,
  },
  {
    name: 'render MEGA_PROJ at true 3D pr.z and suppress giant near-plane pop',
    find: `    } else if (bp.kind === 'MEGA_PROJ' && bp.megaProj) {
      const pr = bp.megaProj;
      const isSpark = pr.owner === 'SPARK';
      const spr = isSpark
        ? megaSprites.arcSparkRaw
        : pr.owner === 'PLAYER'
          ? megaSprites.arcBoltRaw
          : megaSprites.enemyPulseRaw;
      const sparkScale = isSpark ? 0.16 + Math.min(1, pr.life / 0.16) * 0.24 : pr.owner === 'PLAYER' ? 0.26 : 0.22;
      const zOff = isSpark ? 0.34 : 0.36;
      const glow = isSpark ? 2.1 : 1.75;
      drawWorldPropSprite(
        fc,
        spr,
        screenXF,
        bp.floorZ + zOff,
        sparkScale,
        sparkScale,
        projScale,
        dist,
        glow,
        glow,
        glow,
        horizFog,
        0,
        false,
        bp.vEyeZ,
        bp.portalSlot
      );`,
    replace: `    } else if (bp.kind === 'MEGA_PROJ' && bp.megaProj) {
      const pr = bp.megaProj;
      const isSpark = pr.owner === 'SPARK';
      // Skip drawing player bolts inside 0.68u so they exit cleanly past the muzzle flash without popping huge
      if (pr.owner === 'PLAYER' && dist < 0.68) continue;
      const spr = isSpark
        ? megaSprites.arcSparkRaw
        : pr.owner === 'PLAYER'
          ? megaSprites.arcBoltRaw
          : megaSprites.enemyPulseRaw;
      const nearRamp = pr.owner === 'PLAYER' ? Math.min(1, (dist - 0.68) / 0.45) : 1;
      const sparkScale = isSpark
        ? 0.14 + Math.min(1, pr.life / 0.16) * 0.22
        : pr.owner === 'PLAYER'
          ? 0.11 + nearRamp * 0.11
          : 0.20;
      const zCenter = pr.z !== undefined ? pr.z : bp.floorZ + 0.46;
      const zBot = zCenter - sparkScale * 0.5;
      const glow = isSpark ? 2.1 : 1.75;
      drawWorldPropSprite(
        fc,
        spr,
        screenXF,
        zBot,
        sparkScale,
        sparkScale,
        projScale,
        dist,
        glow,
        glow,
        glow,
        horizFog,
        0,
        false,
        bp.vEyeZ,
        bp.portalSlot
      );`,
  },
  {
    name: 'ground Pass 4B Arc-Lance position, shoulder-kick recoil, LED strip & prong arc',
    find: `      const rawX =
        (cam.isTouch ? 775 : 832) +
        state.weaponLagX +
        strideX +
        kick * 30;
      const rawY =
        758 +
        state.weaponLagY +
        strideY +
        landDip +
        kick * 44;
      const snapX = Math.round((rawX - sw * 0.5) / pxScale) * pxScale;
      const snapY = Math.round((rawY - sh) / pxScale) * pxScale;

      ctx.save();
      // Shoulder-kick pivot transform during active recoil
      if (kick > 0.01) {
        const pivotX = snapX + sw * 0.82;
        const pivotY = snapY + sh * 0.86;
        ctx.translate(pivotX, pivotY);
        ctx.rotate(kick * 0.085);
        const sc = 1 + kick * 0.085;
        ctx.scale(sc, sc);
        ctx.translate(-pivotX, -pivotY);
      }

      if (mw!.fireFlash > 0.04) {
        const fx = snapX + 14 * pxScale;
        const fy = snapY + 20 * pxScale;
        const grad = ctx.createRadialGradient(fx, fy, 6, fx, fy, 165 * mw!.fireFlash);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
        grad.addColorStop(0.28, 'rgba(186, 230, 253, 0.55)');
        grad.addColorStop(0.6, 'rgba(56, 189, 248, 0.22)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(fx - 175, fy - 175, 350, 350);
      }

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snapX, snapY, sw, sh);

      // Diegetic 4-cell capacitor LED strip on top receiver bezel
      const chargeCount = Math.max(0, Math.min(4, Math.floor(mw!.charge ?? 0)));
      const flashHot = mw!.fireFlash > 0.14;
      for (let i = 0; i < 4; i++) {
        const lx = snapX + (81 + i * 7) * pxScale;
        const ly = snapY + Math.round(41 + i * 3.6) * pxScale;
        const lit = i < chargeCount;
        ctx.fillStyle = lit ? (flashHot ? '#fef08a' : '#38bdf8') : '#1e293b';
        ctx.fillRect(lx, ly, 4 * pxScale, 3 * pxScale);
        if (lit) {
          ctx.fillStyle = flashHot ? '#ffffff' : '#e0f2fe';
          ctx.fillRect(lx + pxScale, ly + pxScale, 2 * pxScale, pxScale);
        }
      }

      // Live electric static arc hopping between twin prongs when charged
      if (chargeCount > 0 && !flashHot) {
        const tick = Math.floor(t * 16);
        const jitterA = ((tick * 13 + 5) % 5) - 2;
        const jitterB = ((tick * 29 + 3) % 5) - 2;
        const ax = snapX + (14 + jitterA) * pxScale;
        const ay = snapY + 17 * pxScale;
        const bx = snapX + (12 + jitterB) * pxScale;
        const by = snapY + 23 * pxScale;
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(ax, ay, 2 * pxScale, 3 * pxScale);
        ctx.fillRect(bx, by, 2 * pxScale, 3 * pxScale);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(Math.round((ax + bx) * 0.5), ay + 2 * pxScale, pxScale, 3 * pxScale);
      }`,
    replace: `      // Anchor low enough that extended sleeves/stock stay grounded below H=720 even on sway & recoil
      const rawX =
        (cam.isTouch ? 800 : 856) +
        state.weaponLagX * 0.85 +
        strideX +
        kick * 22;
      const rawY =
        792 +
        Math.max(-22, state.weaponLagY * 0.78) +
        strideY +
        landDip +
        kick * 36;
      const snapX = Math.round((rawX - sw * 0.5) / pxScale) * pxScale;
      const snapY = Math.round((rawY - sh) / pxScale) * pxScale;

      ctx.save();
      // Heavy straight-back shoulder slam + subtle muzzle-up kick (never lifts forearms off bottom edge)
      if (kick > 0.01) {
        const pivotX = snapX + sw * 0.78;
        const pivotY = snapY + sh * 0.96;
        ctx.translate(pivotX, pivotY);
        ctx.rotate(-kick * 0.032);
        const sc = 1 + kick * 0.075;
        ctx.scale(sc, sc);
        ctx.translate(-pivotX, -pivotY);
      }

      if (mw!.fireFlash > 0.04) {
        const fx = snapX + 42 * pxScale;
        const fy = snapY + 15 * pxScale;
        const grad = ctx.createRadialGradient(fx, fy, 6, fx, fy, 175 * mw!.fireFlash);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
        grad.addColorStop(0.28, 'rgba(186, 230, 253, 0.55)');
        grad.addColorStop(0.6, 'rgba(56, 189, 248, 0.22)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(fx - 185, fy - 185, 370, 370);
      }

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snapX, snapY, sw, sh);

      // Diegetic 4-cell capacitor LED strip along top receiver spine
      const chargeCount = Math.max(0, Math.min(4, Math.floor(mw!.charge ?? 0)));
      const flashHot = mw!.fireFlash > 0.14;
      for (let i = 0; i < 4; i++) {
        const lx = snapX + Math.round(78 + i * 4.8) * pxScale;
        const ly = snapY + Math.round(53 + i * 4.9) * pxScale;
        const lit = i < chargeCount;
        ctx.fillStyle = lit ? (flashHot ? '#fef08a' : '#38bdf8') : '#1e293b';
        ctx.fillRect(lx, ly, 5 * pxScale, 3 * pxScale);
        if (lit) {
          ctx.fillStyle = flashHot ? '#ffffff' : '#e0f2fe';
          ctx.fillRect(lx + pxScale, ly + pxScale, 3 * pxScale, pxScale);
        }
      }

      // Live electric static arc jumping between upper-left & upper-right prong tips
      if (chargeCount > 0 && !flashHot) {
        const tick = Math.floor(t * 16);
        const jitterA = ((tick * 13 + 5) % 5) - 2;
        const jitterB = ((tick * 29 + 3) % 5) - 2;
        const ax = snapX + (39 + jitterA) * pxScale;
        const ay = snapY + 13 * pxScale;
        const bx = snapX + (46 + jitterB) * pxScale;
        const by = snapY + 12 * pxScale;
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(ax, ay, 3 * pxScale, 2 * pxScale);
        ctx.fillRect(bx, by, 3 * pxScale, 2 * pxScale);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(Math.round((ax + bx) * 0.5), ay, 2 * pxScale, pxScale);
      }`,
  },
]);

// 3. FirstPersonTestScreen.tsx — 3D pitch-aimed bolts, floor sparks, left-click weapon-only on pointerDown
patchFile('src/components/FirstPersonTestScreen.tsx', [
  {
    name: '3D pitch-aimed projectile launch in fireMegaWeapon',
    find: `    // Spawn slightly right of center at barrel tips, converging dead-center 10u ahead
    const rightX = -dirY;
    const rightY = dirX;
    const sx = cam.x + dirX * 0.5 + rightX * 0.08;
    const sy = cam.y + dirY * 0.5 + rightY * 0.08;
    const tx = cam.x + dirX * 10;
    const ty = cam.y + dirY * 10;
    const vLen = Math.hypot(tx - sx, ty - sy) || 1;
    const speed = 22.5;
    megaProjectilesRef.current.push({
      id: \`p-\${performance.now()}-\${Math.random()}\`,
      owner: 'PLAYER',
      x: sx,
      y: sy,
      vx: ((tx - sx) / vLen) * speed,
      vy: ((ty - sy) / vLen) * speed,
      life: 1.2,
    });`,
    replace: `    // True 3D aim: converge from barrel tips onto exact crosshair height (eyeZ + pitch * range)
    const eyeZ = cam.eyeZ ?? 0.5;
    const rightX = -dirY;
    const rightY = dirX;
    const sx = cam.x + dirX * 0.36 + rightX * 0.08;
    const sy = cam.y + dirY * 0.36 + rightY * 0.08;
    const sz = eyeZ - 0.04;
    const range = 14.0;
    const tx = cam.x + dirX * range;
    const ty = cam.y + dirY * range;
    const tz = eyeZ + cam.pitch * range;
    const hLen = Math.hypot(tx - sx, ty - sy) || 1;
    const speed = 24.5;
    megaProjectilesRef.current.push({
      id: \`p-\${performance.now()}-\${Math.random()}\`,
      owner: 'PLAYER',
      x: sx,
      y: sy,
      z: sz,
      vx: ((tx - sx) / hLen) * speed,
      vy: ((ty - sy) / hLen) * speed,
      vz: ((tz - sz) / hLen) * speed,
      life: 1.2,
    });`,
  },
  {
    name: 'simulate 3D pr.z, floor impact sparks & pass z to sparks',
    find: `          const spawnSpark = (sx: number, sy: number) => {
            nextProjs.push({
              id: \`sp-\${performance.now()}-\${Math.random()}\`,
              owner: 'SPARK',
              x: sx,
              y: sy,
              vx: 0,
              vy: 0,
              life: 0.16,
            });
          };
          for (const pr of megaProjectilesRef.current) {
            pr.life -= dt;
            if (pr.life <= 0) continue;
            if (pr.owner === 'SPARK') {
              nextProjs.push(pr);
              continue;
            }
            const prevX = pr.x;
            const prevY = pr.y;
            pr.x += pr.vx * dt;
            pr.y += pr.vy * dt;
            const gx = Math.floor(pr.x);
            const gy = Math.floor(pr.y);
            if (gx < 0 || gy < 0 || gx >= mw || gy >= mh) continue;
            const tile = curGrid[gy]?.[gx] ?? 1;
            if (tile !== 0 && tile !== 3) {
              spawnSpark(prevX, prevY);
              continue;
            }

            let hit = false;
            if (pr.owner === 'PLAYER') {
              // Check Surveyor stagger
              if (stalkerEnabledRef.current && stalkerRef.current.active && stalkerRef.current.phase !== 'DORMANT') {
                const st = stalkerRef.current;
                if (Math.hypot(st.x - pr.x, st.y - pr.y) < 0.7) {
                  c.stalkerStunTimer = 2.5;
                  st.phase = 'FROZEN';
                  st.alertMode = 'LENS';
                  st.agitation = Math.min(1, st.agitation + 0.18);
                  c.hitmarker = 1.0;
                  spawnSpark(pr.x, pr.y);`,
    replace: `          const spawnSpark = (sx: number, sy: number, sz?: number) => {
            nextProjs.push({
              id: \`sp-\${performance.now()}-\${Math.random()}\`,
              owner: 'SPARK',
              x: sx,
              y: sy,
              z: sz,
              vx: 0,
              vy: 0,
              vz: 0,
              life: 0.16,
            });
          };
          for (const pr of megaProjectilesRef.current) {
            pr.life -= dt;
            if (pr.life <= 0) continue;
            if (pr.owner === 'SPARK') {
              nextProjs.push(pr);
              continue;
            }
            const prevX = pr.x;
            const prevY = pr.y;
            const prevZ = pr.z;
            pr.x += pr.vx * dt;
            pr.y += pr.vy * dt;
            if (pr.z !== undefined || pr.vz !== undefined) {
              pr.z = (pr.z ?? 0.45) + (pr.vz ?? 0) * dt;
            }
            const gx = Math.floor(pr.x);
            const gy = Math.floor(pr.y);
            if (gx < 0 || gy < 0 || gx >= mw || gy >= mh) continue;
            const tile = curGrid[gy]?.[gx] ?? 1;
            if (tile !== 0 && tile !== 3) {
              spawnSpark(prevX, prevY, prevZ);
              continue;
            }
            if (pr.owner === 'PLAYER' && pr.z !== undefined) {
              const tileFh = curFloorH ? (curFloorH[gy]?.[gx] ?? 0) : 0;
              if (tileFh > -5.5 && pr.z <= tileFh + 0.03) {
                spawnSpark(pr.x, pr.y, tileFh + 0.08);
                continue;
              }
            }

            let hit = false;
            if (pr.owner === 'PLAYER') {
              // Check Surveyor stagger
              if (stalkerEnabledRef.current && stalkerRef.current.active && stalkerRef.current.phase !== 'DORMANT') {
                const st = stalkerRef.current;
                if (Math.hypot(st.x - pr.x, st.y - pr.y) < 0.7) {
                  c.stalkerStunTimer = 2.5;
                  st.phase = 'FROZEN';
                  st.alertMode = 'LENS';
                  st.agitation = Math.min(1, st.agitation + 0.18);
                  c.hitmarker = 1.0;
                  spawnSpark(pr.x, pr.y, pr.z);`,
  },
  {
    name: 'pass pr.z to enemy hit spark',
    find: `                    c.hitmarker = 1.0;
                    spawnSpark(pr.x, pr.y);`,
    replace: `                    c.hitmarker = 1.0;
                    spawnSpark(pr.x, pr.y, pr.z);`,
  },
  {
    name: 'left-click weapon-only on pointerDown & remove left-click interact on pointerUp',
    find: `    if (!wasLocked && canvasRef.current?.requestPointerLock) {
      try {
        const res = canvasRef.current.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {}
    }
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (!dragLookRef.current.active || modalPausedRef.current) return;
    if (document.pointerLockElement === canvasRef.current) return; // Handled by mousemove movementX

    const dx = e.clientX - dragLookRef.current.lastX;
    const dy = e.clientY - dragLookRef.current.lastY;
    dragLookRef.current.lastX = e.clientX;
    dragLookRef.current.lastY = e.clientY;
    dragLookRef.current.totalDist += Math.hypot(dx, dy);

    camRef.current.angle += dx * 0.0044;
    camRef.current.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, camRef.current.pitch - dy * 0.0018));
  };

  const handleViewportPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const { wasLocked, totalDist } = dragLookRef.current;
    dragLookRef.current.active = false;
    // If already pointer-locked and user clicked cleanly without dragging, interact with crosshair target!
    if (wasLocked && totalDist < 6 && !modalPausedRef.current) {
      if (interactTargetRef.current) {
        interactWithCurrentTarget();
      } else if (
        layout.megastructure &&
        (layout.id === 'mega-combat-test-range' ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon)
      ) {
        fireMegaWeapon();
      }
    }
  };`,
    replace: `    // Left-click is strictly weapon fire when locked (interaction is [E] only)
    if (
      e.button === 0 &&
      wasLocked &&
      layout.megastructure &&
      (layout.id === 'mega-combat-test-range' ? rangeArmedRef.current : megaStoryRef.current.hasMegaWeapon)
    ) {
      fireMegaWeapon();
      return;
    }

    if (!wasLocked && canvasRef.current?.requestPointerLock) {
      try {
        const res = canvasRef.current.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {}
    }
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (!dragLookRef.current.active || modalPausedRef.current) return;
    if (document.pointerLockElement === canvasRef.current) return; // Handled by mousemove movementX

    const dx = e.clientX - dragLookRef.current.lastX;
    const dy = e.clientY - dragLookRef.current.lastY;
    dragLookRef.current.lastX = e.clientX;
    dragLookRef.current.lastY = e.clientY;
    dragLookRef.current.totalDist += Math.hypot(dx, dy);

    camRef.current.angle += dx * 0.0044;
    camRef.current.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, camRef.current.pitch - dy * 0.0018));
  };

  const handleViewportPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    dragLookRef.current.active = false;
  };`,
  },
]);
