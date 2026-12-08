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

// 1. ChiptuneAudio.ts — heavy 4-layer Arc-Lance fire, dry-fire click, capacitor recharge tick
patchFile('src/audio/ChiptuneAudio.ts', [
  {
    name: 'interface add dry fire & recharge',
    find: `  playArcLanceFire?: () => void;`,
    replace: `  playArcLanceFire?: () => void;
  playArcLanceDryFire?: () => void;
  playArcLanceRecharge?: (pip?: number, maxPip?: number) => void;`,
  },
  {
    name: 'upgrade playArcLanceFire and add dry/recharge',
    find: `  playArcLanceFire() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    // High-voltage arc snap
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.17);

    // Sub-thump coil discharge
    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.18);
    sGain.gain.setValueAtTime(0.0001, now);
    sGain.gain.linearRampToValueAtTime(0.32, now + 0.005);
    sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    sub.connect(sGain);
    sGain.connect(dest);
    sub.start(now);
    sub.stop(now + 0.22);
  },`,
    replace: `  playArcLanceFire() {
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
  },
]);

// 2. fpsRenderer.ts — two-handed Arc-Lance sprite, heavy weapon inertia, world muzzle flash, bolt & spark sprites
patchFile('src/utils/fpsRenderer.ts', [
  {
    name: 'FpsRendererState add weaponLagX/Y',
    find: `  lanternLagX: number;
  lanternLagY: number;`,
    replace: `  lanternLagX: number;
  lanternLagY: number;
  weaponLagX: number;
  weaponLagY: number;`,
  },
  {
    name: 'MegaPixelSpriteBank add arcSparkRaw',
    find: `  arcBoltRaw: MegaRawSprite;
  enemyPulseRaw: MegaRawSprite;`,
    replace: `  arcBoltRaw: MegaRawSprite;
  arcSparkRaw: MegaRawSprite;
  enemyPulseRaw: MegaRawSprite;`,
  },
  {
    name: 'rebuild buildArcLance as heavy two-handed 3/4 viewmodel',
    find: `      const buildArcLance = (firing: boolean): HTMLCanvasElement => {
        const c = document.createElement('canvas');
        c.width = 88;
        c.height = 96;
        const g = c.getContext('2d')!;
        g.imageSmoothingEnabled = false;
        g.fillStyle = '#1b2028';
        g.fillRect(46, 62, 26, 34);
        g.fillStyle = '#29323d';
        g.fillRect(48, 64, 18, 30);
        g.fillStyle = '#14181f';
        g.fillRect(42, 54, 24, 14);
        g.fillStyle = '#333d4a';
        g.fillRect(28, 34, 34, 28);
        g.fillStyle = '#4b5869';
        g.fillRect(30, 36, 28, 8);
        g.fillStyle = '#1e252e';
        g.fillRect(32, 46, 24, 12);
        g.fillStyle = '#8c4b27';
        g.fillRect(14, 20, 22, 16);
        g.fillStyle = '#c9763d';
        g.fillRect(16, 22, 4, 12);
        g.fillRect(23, 22, 4, 12);
        g.fillRect(30, 22, 4, 12);
        g.fillStyle = '#64748b';
        g.fillRect(6, 14, 12, 5);
        g.fillRect(6, 27, 12, 5);
        g.fillStyle = '#cbd5e1';
        g.fillRect(4, 15, 6, 2);
        g.fillRect(4, 28, 6, 2);
        g.fillStyle = firing ? '#fef08a' : '#38bdf8';
        g.fillRect(35, 39, 4, 3);
        g.fillRect(41, 39, 4, 3);
        g.fillRect(47, 39, 4, 3);
        if (firing) {
          g.fillStyle = 'rgba(56, 189, 248, 0.55)';
          g.fillRect(0, 6, 24, 32);
          g.fillStyle = '#e0f2fe';
          g.fillRect(2, 16, 14, 12);
          g.fillStyle = '#ffffff';
          g.fillRect(4, 19, 8, 6);
        } else {
          g.fillStyle = '#38bdf8';
          g.fillRect(8, 21, 4, 4);
          g.fillStyle = '#e0f2fe';
          g.fillRect(9, 22, 2, 2);
        }
        return c;
      };`,
    replace: `      const buildArcLance = (firing: boolean): HTMLCanvasElement => {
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
  },
  {
    name: 'upgrade arcBoltRaw and add arcSparkRaw',
    find: `        arcBoltRaw: makeRaw(16, 16, (g) => {
          g.fillStyle = '#0284c7';
          g.fillRect(3, 3, 10, 10);
          g.fillStyle = '#38bdf8';
          g.fillRect(4, 4, 8, 8);
          g.fillStyle = '#e0f2fe';
          g.fillRect(6, 6, 4, 4);
        }),`,
    replace: `        arcBoltRaw: makeRaw(16, 16, (g) => {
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
  },
  {
    name: 'init weaponLagX/Y in createFpsRendererState',
    find: `    lanternLagX: 0,
    lanternLagY: 0,`,
    replace: `    lanternLagX: 0,
    lanternLagY: 0,
    weaponLagX: 0,
    weaponLagY: 0,`,
  },
  {
    name: 'FpsMegaProjectile allow SPARK owner',
    find: `export interface FpsMegaProjectile {
  id: string;
  owner: 'PLAYER' | 'ENEMY';`,
    replace: `export interface FpsMegaProjectile {
  id: string;
  owner: 'PLAYER' | 'ENEMY' | 'SPARK';`,
  },
  {
    name: 'compute heavy two-handed weaponLagX/Y in renderDungeonFrame',
    find: `  state.lanternLagX += (targetLagX - state.lanternLagX) * (1 - Math.pow(0.0006, dt));
  state.lanternLagY += (targetLagY - state.lanternLagY) * (1 - Math.pow(0.0004, dt));`,
    replace: `  state.lanternLagX += (targetLagX - state.lanternLagX) * (1 - Math.pow(0.0006, dt));
  state.lanternLagY += (targetLagY - state.lanternLagY) * (1 - Math.pow(0.0004, dt));

  const targetWeapLagX = Math.max(-52, Math.min(52, -angleVel * 13.5 - strafeTilt * 760));
  const targetWeapLagY =
    (cam.bobOffsetY !== undefined ? cam.bobOffsetY * 1.9 : Math.sin(cam.stepBob * Math.PI) * 20) +
    pitch * 46;
  state.weaponLagX += (targetWeapLagX - state.weaponLagX) * (1 - Math.pow(0.018, dt));
  state.weaponLagY += (targetWeapLagY - state.weaponLagY) * (1 - Math.pow(0.012, dt));`,
  },
  {
    name: 'spike world lantern light cyan-white on Arc-Lance muzzle flash',
    find: `  const lanStrength = theme.megastructure
    ? 0.68 * stalkerDim * (0.98 + 0.02 * Math.sin(t * 27.3))
    : 1.05 * flicker;`,
    replace: `  const lanceFlash =
    theme.megastructure && megaWeapon?.equipped && megaWeapon.fireFlash > 0.01
      ? megaWeapon.fireFlash * megaWeapon.fireFlash
      : 0;
  if (lanceFlash > 0) {
    lanR += lanceFlash * 0.55;
    lanG += lanceFlash * 1.15;
    lanB += lanceFlash * 1.48;
  }
  const lanStrength = theme.megastructure
    ? (0.68 + lanceFlash * 1.35) * stalkerDim * (0.98 + 0.02 * Math.sin(t * 27.3))
    : 1.05 * flicker;`,
  },
  {
    name: 'render SPARK bursts and shaped PLAYER bolts in bufProps',
    find: `    } else if (bp.kind === 'MEGA_PROJ' && bp.megaProj) {
      const pr = bp.megaProj;
      const spr = pr.owner === 'PLAYER' ? megaSprites.arcBoltRaw : megaSprites.enemyPulseRaw;
      drawWorldPropSprite(
        fc,
        spr,
        screenXF,
        bp.floorZ + 0.36,
        0.22,
        0.22,
        projScale,
        dist,
        1.6,
        1.6,
        1.6,
        horizFog,
        0,
        false,
        bp.vEyeZ,
        bp.portalSlot
      );`,
    replace: `    } else if (bp.kind === 'MEGA_PROJ' && bp.megaProj) {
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
  },
  {
    name: 'upgrade Pass 4B two-handed Arc-Lance inertia, recoil kick, live charge pips & idle prong spark',
    find: `  if (theme.megastructure) {
    const bank = getMegaPixelSprites();
    const mw = fc.megaWeapon;
    const hasLance = Boolean(mw?.equipped);
    const ledOn = Math.sin(t * 2.2) > -0.6;
    const spr = hasLance
      ? (mw!.fireFlash > 0.15 ? bank.arcLanceFire : bank.arcLanceIdle)
      : (ledOn ? bank.workLampOn : bank.workLampDim);
    const pxScale = 3;
    const sw = spr.width * pxScale;
    const sh = spr.height * pxScale;
    const recoilKick = hasLance ? (mw!.recoil ?? 0) * 34 : 0;
    const recoilY = (cam.landingRecoil ?? 0) * 22 + recoilKick;
    const rawX =
      (cam.isTouch ? 928 : 1072) +
      state.lanternLagX * 0.85 +
      Math.sin(state.swayPhase * 0.85) * 4.2 +
      (hasLance ? recoilKick * 0.35 : 0);
    const rawY =
      746 +
      state.lanternLagY * 0.85 +
      Math.abs(Math.cos(state.swayPhase * 0.85)) * 4.8 +
      recoilY;
    const snapX = Math.round((rawX - sw * 0.5) / pxScale) * pxScale;
    const snapY = Math.round((rawY - sh) / pxScale) * pxScale;

    ctx.save();
    if (hasLance && mw!.fireFlash > 0.05) {
      const fx = snapX + 26;
      const fy = snapY + 62;
      const grad = ctx.createRadialGradient(fx, fy, 4, fx, fy, 110 * mw!.fireFlash);
      grad.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
      grad.addColorStop(0.4, 'rgba(56, 189, 248, 0.35)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(fx - 120, fy - 120, 240, 240);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(spr, snapX, snapY, sw, sh);
    ctx.restore();
  }`,
    replace: `  if (theme.megastructure) {
    const bank = getMegaPixelSprites();
    const mw = fc.megaWeapon;
    const hasLance = Boolean(mw?.equipped);
    const pxScale = 3;

    if (hasLance) {
      const spr = mw!.fireFlash > 0.14 ? bank.arcLanceFire : bank.arcLanceIdle;
      const sw = spr.width * pxScale;
      const sh = spr.height * pxScale;
      const r = mw!.recoil ?? 0;
      const kick = Math.pow(r, 1.35);
      // Heavy two-handed carry sway & landing weight
      const strideX = Math.sin(state.swayPhase * 0.88) * 11.5;
      const strideY = Math.abs(Math.cos(state.swayPhase * 0.88)) * 10.5 + Math.sin(t * 1.85) * 2.1;
      const landDip = (cam.landingRecoil ?? 0) * 38;
      const rawX =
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
      }

      ctx.restore();
    } else {
      const ledOn = Math.sin(t * 2.2) > -0.6;
      const spr = ledOn ? bank.workLampOn : bank.workLampDim;
      const sw = spr.width * pxScale;
      const sh = spr.height * pxScale;
      const recoilY = (cam.landingRecoil ?? 0) * 22;
      const rawX =
        (cam.isTouch ? 928 : 1072) +
        state.lanternLagX * 0.85 +
        Math.sin(state.swayPhase * 0.85) * 4.2;
      const rawY =
        746 +
        state.lanternLagY * 0.85 +
        Math.abs(Math.cos(state.swayPhase * 0.85)) * 4.8 +
        recoilY;
      const snapX = Math.round((rawX - sw * 0.5) / pxScale) * pxScale;
      const snapY = Math.round((rawY - sh) / pxScale) * pxScale;

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snapX, snapY, sw, sh);
      ctx.restore();
    }
  }`,
  },
]);

// 3. FirstPersonTestScreen.tsx — camera kickback, converged fast bolts, impact sparks, enemy knockback/stagger, dry-fire & recharge SFX
patchFile('src/components/FirstPersonTestScreen.tsx', [
  {
    name: 'megaCombatRef add recoilPitch',
    find: `    stalkerStunTimer: 0,
    weaponGraceTimer: 0,
    enemyTimers: {} as Record<string, number>,`,
    replace: `    stalkerStunTimer: 0,
    weaponGraceTimer: 0,
    recoilPitch: 0,
    enemyTimers: {} as Record<string, number>,`,
  },
  {
    name: 'filter SPARK entries out of __megaDebugHarness projectiles telemetry',
    find: `          projectiles: megaProjectilesRef.current.map((p) => ({`,
    replace: `          projectiles: megaProjectilesRef.current
            .filter((p) => p.owner !== 'SPARK')
            .map((p) => ({`,
  },
  {
    name: 'upgrade fireMegaWeapon with dry-fire, camera kickback, pushback & converged fast bolts',
    find: `    const c = megaCombatRef.current;
    const w = megaWeaponRef.current;
    if (c.fireCooldown > 0 || w.charge < 1) return;

    w.charge = Math.max(0, w.charge - 1);
    w.fireFlash = 1.0;
    w.recoil = 1.0;
    c.fireCooldown = 0.28;
    try {
      ChiptuneAudio.playArcLanceFire?.();
    } catch {}

    const cam = camRef.current;
    const dirX = Math.cos(cam.angle);
    const dirY = Math.sin(cam.angle);
    megaProjectilesRef.current.push({
      id: \`p-\${performance.now()}-\${Math.random()}\`,
      owner: 'PLAYER',
      x: cam.x + dirX * 0.45,
      y: cam.y + dirY * 0.45,
      vx: dirX * 16.5,
      vy: dirY * 16.5,
      life: 1.4,
    });`,
    replace: `    const c = megaCombatRef.current;
    const w = megaWeaponRef.current;
    if (c.fireCooldown > 0) return;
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
    } catch {}

    const cam = camRef.current;
    // Tactile camera muzzle climb (smoothly recovered in tick loop)
    const kickPitch = 0.026;
    cam.pitch = Math.min(0.42, cam.pitch + kickPitch);
    c.recoilPitch = Math.min(0.065, c.recoilPitch + kickPitch);

    const dirX = Math.cos(cam.angle);
    const dirY = Math.sin(cam.angle);
    // Subtle two-handed shoulder pushback impulse
    simRef.current.velX -= dirX * 0.28;
    simRef.current.velY -= dirY * 0.28;

    // Spawn slightly right of center at barrel tips, converging dead-center 10u ahead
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
  },
  {
    name: 'heavy recoil decay, smooth camera pitch recovery, recharge SFX, sparks & knockback',
    find: `          w.fireFlash = Math.max(0, w.fireFlash - dt * 5.5);
          w.recoil = Math.max(0, w.recoil - dt * 4.8);
          c.fireCooldown = Math.max(0, c.fireCooldown - dt);
          c.hurtFlash = Math.max(0, c.hurtFlash - dt * 2.4);
          c.hitmarker = Math.max(0, c.hitmarker - dt * 4.2);
          if (w.charge < w.maxCharge) {
            c.rechargeAcc += dt;
            if (c.rechargeAcc >= 1.15) {
              c.rechargeAcc = 0;
              w.charge = Math.min(w.maxCharge, w.charge + 1);
            }
          } else {
            c.rechargeAcc = 0;
          }

          if (c.weaponGraceTimer > 0) {
            c.weaponGraceTimer = Math.max(0, c.weaponGraceTimer - dt);
          }

          // Projectile simulation & collision
          const curGrid = liveGeoRef.current.grid;
          const curFloorH = liveGeoRef.current.floorH;
          const mw = curGrid[0]?.length || 32;
          const mh = curGrid.length || 32;
          const nextProjs: FpsMegaProjectile[] = [];
          for (const pr of megaProjectilesRef.current) {
            pr.x += pr.vx * dt;
            pr.y += pr.vy * dt;
            pr.life -= dt;
            if (pr.life <= 0) continue;
            const gx = Math.floor(pr.x);
            const gy = Math.floor(pr.y);
            if (gx < 0 || gy < 0 || gx >= mw || gy >= mh) continue;
            const tile = curGrid[gy]?.[gx] ?? 1;
            if (tile !== 0 && tile !== 3) continue;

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
                  try { ChiptuneAudio.playEnemyHit?.(false); } catch {}
                  showWhisper('SURVEYOR OPTIC STAGGERED // BREAK LINE OF SIGHT', 1800, 'CRITICAL');
                  hit = true;
                }
              }
              if (!hit) {
                for (const en of megaEnemiesRef.current) {
                  if (en.state === 'DEAD') continue;
                  if (Math.hypot(en.x - pr.x, en.y - pr.y) < 0.65) {
                    en.hp = Math.max(0, en.hp - 1);
                    en.hurtFlash = 1.0;
                    c.hitmarker = 1.0;
                    if (en.hp <= 0) {
                      en.state = 'DEAD';
                      try { ChiptuneAudio.playEnemyHit?.(true); } catch {}
                      showWhisper(
                        en.kind === 'CONSTRUCT' ? 'CONSTRUCT CHASSIS DISCHARGED' : 'SPECIMEN NEUTRALIZED',
                        1400,
                        'DEFAULT'
                      );
                    } else {
                      en.state = 'ALERT';
                      try { ChiptuneAudio.playEnemyHit?.(false); } catch {}
                    }
                    hit = true;
                    break;
                  }
                }
              }
            } else {
              // ENEMY shock orb vs player
              if (Math.hypot(cam.x - pr.x, cam.y - pr.y) < 0.55) {
                c.hp = Math.max(0, c.hp - 14);
                c.hurtFlash = 0.9;
                try { ChiptuneAudio.playPlayerHurt?.(); } catch {}
                hit = true;
              }
            }
            if (!hit) nextProjs.push(pr);
          }`,
    replace: `          w.fireFlash = Math.max(0, w.fireFlash - dt * 7.0);
          w.recoil = Math.max(0, w.recoil - dt * 2.9);
          if (c.recoilPitch > 0.0002) {
            const recover = c.recoilPitch * (1 - Math.pow(0.0004, dt));
            cam.pitch = Math.max(-0.42, cam.pitch - recover);
            c.recoilPitch = Math.max(0, c.recoilPitch - recover);
          } else {
            c.recoilPitch = 0;
          }
          c.fireCooldown = Math.max(0, c.fireCooldown - dt);
          c.hurtFlash = Math.max(0, c.hurtFlash - dt * 2.4);
          c.hitmarker = Math.max(0, c.hitmarker - dt * 4.2);
          if (w.charge < w.maxCharge) {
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
          }

          if (c.weaponGraceTimer > 0) {
            c.weaponGraceTimer = Math.max(0, c.weaponGraceTimer - dt);
          }

          // Projectile simulation, impact sparks & enemy knockback
          const curGrid = liveGeoRef.current.grid;
          const curFloorH = liveGeoRef.current.floorH;
          const mw = curGrid[0]?.length || 32;
          const mh = curGrid.length || 32;
          const nextProjs: FpsMegaProjectile[] = [];
          const spawnSpark = (sx: number, sy: number) => {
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
                  spawnSpark(pr.x, pr.y);
                  try { ChiptuneAudio.playEnemyHit?.(false); } catch {}
                  showWhisper('SURVEYOR OPTIC STAGGERED // BREAK LINE OF SIGHT', 1800, 'CRITICAL');
                  hit = true;
                }
              }
              if (!hit) {
                for (const en of megaEnemiesRef.current) {
                  if (en.state === 'DEAD') continue;
                  if (Math.hypot(en.x - pr.x, en.y - pr.y) < 0.65) {
                    en.hp = Math.max(0, en.hp - 1);
                    en.hurtFlash = 1.0;
                    c.hitmarker = 1.0;
                    spawnSpark(pr.x, pr.y);
                    // Knockback + brief stagger along bolt vector
                    const bLen = Math.hypot(pr.vx, pr.vy) || 1;
                    const kx = en.x + (pr.vx / bLen) * 0.32;
                    const ky = en.y + (pr.vy / bLen) * 0.32;
                    const kgx = Math.floor(kx);
                    const kgy = Math.floor(ky);
                    const kFloorOk =
                      en.kind === 'CONSTRUCT' || !curFloorH || (curFloorH[kgy]?.[kgx] ?? 0) > -5.0;
                    if (
                      kgx > 0 &&
                      kgy > 0 &&
                      kgx < mw - 1 &&
                      kgy < mh - 1 &&
                      curGrid[kgy][kgx] === 0 &&
                      kFloorOk
                    ) {
                      en.x = kx;
                      en.y = ky;
                    }
                    c.enemyTimers[en.id] = Math.max(c.enemyTimers[en.id] ?? 0, 0.22);
                    if (en.hp <= 0) {
                      en.state = 'DEAD';
                      try { ChiptuneAudio.playEnemyHit?.(true); } catch {}
                      showWhisper(
                        en.kind === 'CONSTRUCT' ? 'CONSTRUCT CHASSIS DISCHARGED' : 'SPECIMEN NEUTRALIZED',
                        1400,
                        'DEFAULT'
                      );
                    } else {
                      en.state = 'ALERT';
                      try { ChiptuneAudio.playEnemyHit?.(false); } catch {}
                    }
                    hit = true;
                    break;
                  }
                }
              }
            } else {
              // ENEMY shock orb vs player
              if (Math.hypot(cam.x - pr.x, cam.y - pr.y) < 0.55) {
                c.hp = Math.max(0, c.hp - 14);
                c.hurtFlash = 0.9;
                try { ChiptuneAudio.playPlayerHurt?.(); } catch {}
                hit = true;
              }
            }
            if (!hit) nextProjs.push(pr);
          }`,
  },
]);
