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

// 1. ChiptuneAudio.ts
patchFile('src/audio/ChiptuneAudio.ts', [
  {
    name: 'interface methods',
    find: '  playBulkheadClunk?: () => void;',
    replace: `  playBulkheadClunk?: () => void;
  playArcLanceFire?: () => void;
  playEnemyHit?: (killed?: boolean) => void;
  playPlayerHurt?: () => void;
  playWeaponEquip?: () => void;
  playEnemyTelegraph?: () => void;`,
  },
  {
    name: 'combat sfx implementations',
    find: '  playBulkheadClunk() {',
    replace: `  playArcLanceFire() {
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
  },

  playEnemyHit(killed = false) {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = killed ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(killed ? 340 : 480, now);
    osc.frequency.exponentialRampToValueAtTime(killed ? 58 : 190, now + (killed ? 0.28 : 0.09));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(killed ? 0.26 : 0.18, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (killed ? 0.3 : 0.11));
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + (killed ? 0.32 : 0.12));
  },

  playPlayerHurt() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.24);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.36, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.28);
  },

  playWeaponEquip() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.22);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.3);
  },

  playEnemyTelegraph() {
    if (this.sfxVolume <= 0.001) return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = this.sfxBus || this.ctx.destination;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.18);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.22);
  },

  playBulkheadClunk() {`,
  },
]);

// 2. dungeonLayouts.ts — add WEAPON_CACHE locker in Sector 02-B
patchFile('src/data/dungeonLayouts.ts', [
  {
    name: 'term02W definition',
    find: `    const term02B: MegaTerminal = {`,
    replace: `    const term02W: MegaTerminal = {
      id: 'term-02w',
      x: 13,
      y: 15,
      label: 'LOCKER // ARC-LANCE COIL PROBE',
      header: 'MAINTENANCE CACHE 02-W // HIGH-VOLTAGE CONDUIT DISCHARGER',
      kind: 'WEAPON_CACHE',
      entries: [
        {
          stamp: 'TOOLING // ARC-LANCE MK-IV',
          lines: [
            'INDUSTRIAL CAPACITOR PROBE DESIGNED TO CLEAR SEIZED RELAY ARCS.',
            '4-CELL AUTO-RECHARGING CAPACITOR. LEFT-CLICK OR [F] TO DISCHARGE.',
            'WARNING: DIRECT DISCHARGE DISRUPTS BIOLOGICAL & DRONE CHASSIS.',
          ],
        },
        {
          stamp: 'NOTE // MAINTENANCE CREW 04',
          lines: [
            'THE SURVEYOR DOES NOT DIE. A FULL-CHARGE HIT ONLY STAGGERS ITS OPTIC.',
            'USE THE STAGGER WINDOW TO BREAK LINE OF SIGHT.',
          ],
        },
      ],
    };

    const term02B: MegaTerminal = {`,
  },
  {
    name: 'stamp term02W tile in layer 02-B',
    find: `    gB.g[15][17] = 6; // TERM-02B`,
    replace: `    gB.g[15][17] = 6; // TERM-02B
    gB.g[15][13] = 6; // TERM-02W (WEAPON_CACHE)`,
  },
  {
    name: 'add term02W to layer02B terminals',
    find: `      terminals: [term02A, term02B],`,
    replace: `      terminals: [term02A, term02B, term02W],`,
  },
]);

// 3. fpsRenderer.ts — types, sprites, enemy Z-buffered draw, Arc-Lance viewmodel
patchFile('src/utils/fpsRenderer.ts', [
  {
    name: 'FramePassContext megaEnemies & megaWeapon',
    find: `  stalker: FpsStalkerState | null;`,
    replace: `  stalker: FpsStalkerState | null;
  megaEnemies: FpsMegaEnemy[];
  megaWeapon: FpsMegaWeaponState | null;`,
  },
  {
    name: 'MegaPixelSpriteBank fields',
    find: `  workLampOn: HTMLCanvasElement;
  workLampDim: HTMLCanvasElement;`,
    replace: `  workLampOn: HTMLCanvasElement;
  workLampDim: HTMLCanvasElement;
  arcLanceIdle: HTMLCanvasElement;
  arcLanceFire: HTMLCanvasElement;
  specimenIdleRaw: MegaRawSprite;
  specimenAlertRaw: MegaRawSprite;
  specimenDeadRaw: MegaRawSprite;
  constructIdleRaw: MegaRawSprite;
  constructAlertRaw: MegaRawSprite;
  constructDeadRaw: MegaRawSprite;`,
  },
  {
    name: 'build Arc-Lance & enemy sprites',
    find: `    workLampOn: buildLamp(true),
    workLampDim: buildLamp(false),`,
    replace: `    workLampOn: buildLamp(true),
    workLampDim: buildLamp(false),
    ...(() => {
      const buildArcLance = (firing: boolean): HTMLCanvasElement => {
        const c = document.createElement('canvas');
        c.width = 88;
        c.height = 96;
        const g = c.getContext('2d')!;
        g.imageSmoothingEnabled = false;
        // Gloved forearm & grip (bottom-right)
        g.fillStyle = '#1b2028';
        g.fillRect(46, 62, 26, 34);
        g.fillStyle = '#29323d';
        g.fillRect(48, 64, 18, 30);
        g.fillStyle = '#14181f';
        g.fillRect(42, 54, 24, 14);
        // Main heavy slate receiver housing
        g.fillStyle = '#333d4a';
        g.fillRect(28, 34, 34, 28);
        g.fillStyle = '#4b5869';
        g.fillRect(30, 36, 28, 8);
        g.fillStyle = '#1e252e';
        g.fillRect(32, 46, 24, 12);
        // Copper induction coils along barrel
        g.fillStyle = '#8c4b27';
        g.fillRect(14, 20, 22, 16);
        g.fillStyle = '#c9763d';
        g.fillRect(16, 22, 4, 12);
        g.fillRect(23, 22, 4, 12);
        g.fillRect(30, 22, 4, 12);
        // Twin steel prongs
        g.fillStyle = '#64748b';
        g.fillRect(6, 14, 12, 5);
        g.fillRect(6, 27, 12, 5);
        g.fillStyle = '#cbd5e1';
        g.fillRect(4, 15, 6, 2);
        g.fillRect(4, 28, 6, 2);
        // Charge status LEDs on receiver
        g.fillStyle = firing ? '#fef08a' : '#38bdf8';
        g.fillRect(35, 39, 4, 3);
        g.fillRect(41, 39, 4, 3);
        g.fillRect(47, 39, 4, 3);
        // Arc discharge flash when firing
        if (firing) {
          g.fillStyle = 'rgba(56, 189, 248, 0.55)';
          g.fillRect(0, 6, 24, 32);
          g.fillStyle = '#e0f2fe';
          g.fillRect(2, 16, 14, 12);
          g.fillStyle = '#ffffff';
          g.fillRect(4, 19, 8, 6);
        } else {
          // Subtle idle plasma bead
          g.fillStyle = '#38bdf8';
          g.fillRect(8, 21, 4, 4);
          g.fillStyle = '#e0f2fe';
          g.fillRect(9, 22, 2, 2);
        }
        return c;
      };

      const makeRaw = (w: number, h: number, drawFn: (g: CanvasRenderingContext2D) => void): MegaRawSprite => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const g = c.getContext('2d')!;
        g.imageSmoothingEnabled = false;
        drawFn(g);
        const img = g.getImageData(0, 0, w, h);
        const rgba = new Uint32Array(w * h);
        const d = img.data;
        for (let i = 0; i < w * h; i++) {
          const a = d[i * 4 + 3];
          rgba[i] = a > 127 ? ((a << 24) | (d[i * 4 + 2] << 16) | (d[i * 4 + 1] << 8) | d[i * 4]) >>> 0 : 0;
        }
        return { w, h, rgba };
      };

      const drawSpecimen = (g: CanvasRenderingContext2D, mode: 'IDLE' | 'ALERT' | 'DEAD') => {
        if (mode === 'DEAD') {
          g.fillStyle = '#2b2626';
          g.fillRect(4, 52, 24, 10);
          g.fillStyle = '#4a3d3d';
          g.fillRect(8, 54, 16, 6);
          g.fillStyle = '#7f1d1d';
          g.fillRect(12, 56, 8, 4);
          return;
        }
        // Legs
        g.fillStyle = '#2c292b';
        g.fillRect(10, 40, 4, 22);
        g.fillRect(18, 40, 4, 22);
        // Gaunt ribcage torso
        g.fillStyle = '#473f3d';
        g.fillRect(9, 18, 14, 22);
        g.fillStyle = '#6b5e59';
        g.fillRect(11, 21, 10, 3);
        g.fillRect(11, 26, 10, 3);
        g.fillRect(11, 31, 10, 3);
        // Bolted cranial restraint frame
        g.fillStyle = '#334155';
        g.fillRect(10, 4, 12, 13);
        g.fillStyle = '#94a3b8';
        g.fillRect(8, 8, 16, 2);
        // Optic visor slit
        g.fillStyle = mode === 'ALERT' ? '#ef4444' : '#f59e0b';
        g.fillRect(12, 9, 8, 3);
        // Long arms
        g.fillStyle = '#3b3432';
        if (mode === 'ALERT') {
          g.fillRect(3, 14, 6, 18);
          g.fillRect(23, 14, 6, 18);
        } else {
          g.fillRect(5, 20, 4, 24);
          g.fillRect(23, 20, 4, 24);
        }
      };

      const drawConstruct = (g: CanvasRenderingContext2D, mode: 'IDLE' | 'ALERT' | 'DEAD') => {
        if (mode === 'DEAD') {
          g.fillStyle = '#1e293b';
          g.fillRect(6, 38, 20, 8);
          g.fillStyle = '#78350f';
          g.fillRect(10, 40, 12, 4);
          return;
        }
        // Outer brass/slate ring chassis
        g.fillStyle = '#334155';
        g.fillRect(8, 8, 16, 22);
        g.fillStyle = '#92400e';
        g.fillRect(6, 12, 20, 14);
        g.fillStyle = '#b45309';
        g.fillRect(10, 10, 12, 18);
        // Central sensor lens
        g.fillStyle = '#0f172a';
        g.fillRect(12, 14, 8, 8);
        g.fillStyle = mode === 'ALERT' ? '#ef4444' : '#38bdf8';
        g.fillRect(14, 16, 4, 4);
        // Lower thruster/antennae fins
        g.fillStyle = '#475569';
        g.fillRect(10, 30, 3, 10);
        g.fillRect(19, 30, 3, 10);
        if (mode === 'ALERT') {
          g.fillStyle = '#fde047';
          g.fillRect(15, 17, 2, 2);
        }
      };

      return {
        arcLanceIdle: buildArcLance(false),
        arcLanceFire: buildArcLance(true),
        specimenIdleRaw: makeRaw(32, 64, (g) => drawSpecimen(g, 'IDLE')),
        specimenAlertRaw: makeRaw(32, 64, (g) => drawSpecimen(g, 'ALERT')),
        specimenDeadRaw: makeRaw(32, 64, (g) => drawSpecimen(g, 'DEAD')),
        constructIdleRaw: makeRaw(32, 48, (g) => drawConstruct(g, 'IDLE')),
        constructAlertRaw: makeRaw(32, 48, (g) => drawConstruct(g, 'ALERT')),
        constructDeadRaw: makeRaw(32, 48, (g) => drawConstruct(g, 'DEAD')),
      };
    })(),`,
  },
  {
    name: 'export FpsMegaEnemy and FpsMegaWeaponState',
    find: `export interface FpsStalkerState {`,
    replace: `export interface FpsMegaEnemy {
  id: string;
  kind: 'SPECIMEN' | 'CONSTRUCT';
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  state: 'IDLE' | 'ALERT' | 'TELEGRAPH' | 'DEAD';
  hurtFlash: number;
  animPhase: number;
}

export interface FpsMegaWeaponState {
  equipped: boolean;
  fireFlash: number; // 0..1
  recoil: number;    // 0..1
  charge: number;    // 0..4
  maxCharge: number; // 4
}

export interface FpsStalkerState {`,
  },
  {
    name: 'RenderDungeonFrameParams megaEnemies & megaWeapon',
    find: `  stalker?: FpsStalkerState | null;`,
    replace: `  stalker?: FpsStalkerState | null;
  megaEnemies?: FpsMegaEnemy[];
  megaWeapon?: FpsMegaWeaponState | null;`,
  },
  {
    name: 'renderDungeonFrame destructure',
    find: `  stalker = null,`,
    replace: `  stalker = null,
  megaEnemies = [],
  megaWeapon = null,`,
  },
  {
    name: 'fc object megaEnemies & megaWeapon',
    find: `    stalker,
    debugOverlay,`,
    replace: `    stalker,
    megaEnemies,
    megaWeapon,
    debugOverlay,`,
  },
  {
    name: 'bufProps destructure megaEnemies',
    find: `    stalker,
  } = fc;`,
    replace: `    stalker,
    megaEnemies,
  } = fc;`,
  },
  {
    name: 'bufProps interface add MEGA_ENEMY',
    find: `    kind: 'CHAIN' | 'CONDUIT' | 'PYLON' | 'STALKER';`,
    replace: `    kind: 'CHAIN' | 'CONDUIT' | 'PYLON' | 'STALKER' | 'MEGA_ENEMY';
    megaEnemy?: FpsMegaEnemy;`,
  },
  {
    name: 'push megaEnemies into bufProps',
    find: `  if (stalker && stalker.active && stalker.phase !== 'DORMANT') {`,
    replace: `  for (const en of megaEnemies) {
    const rx = wrapRel(en.x - camX, mapW, theme.wrapAround);
    const ry = wrapRel(en.y - camY, mapH, theme.wrapAround);
    const ty = invDetBuf * (-planeY * rx + planeX * ry);
    if (ty > 0.25 && ty < 48.0) {
      const tx = invDetBuf * (dirY * rx - dirX * ry);
      if (Math.abs(tx) <= ty * 1.15 + 1.5) {
        const egx = Math.floor(en.x);
        const egy = Math.floor(en.y);
        const fh = getCellFloorH(floorHGrid, egx, egy, mapW, mapH);
        const ch = getCellCeilH(ceilHGrid, egx, egy, mapW, mapH);
        const cth = getCellCeilTop(ceilTopGrid, egx, egy, mapW, mapH);
        bufProps.push({
          kind: 'MEGA_ENEMY',
          megaEnemy: en,
          wx: camX + rx,
          wy: camY + ry,
          rx,
          ry,
          tx,
          ty,
          floorZ: fh < -5.5 ? 0 : fh,
          ceilZ: ch,
          ceilTopZ: cth,
          vEyeZ: eyeZ,
          portalSlot: null,
        });
      }
    }
  }

  if (stalker && stalker.active && stalker.phase !== 'DORMANT') {`,
  },
  {
    name: 'draw MEGA_ENEMY in bufProps loop',
    find: `    } else if (bp.kind === 'STALKER' && stalker) {`,
    replace: `    } else if (bp.kind === 'MEGA_ENEMY' && bp.megaEnemy) {
      const en = bp.megaEnemy;
      const isConstruct = en.kind === 'CONSTRUCT';
      const spr =
        en.state === 'DEAD'
          ? isConstruct
            ? megaSprites.constructDeadRaw
            : megaSprites.specimenDeadRaw
          : en.state === 'TELEGRAPH' || en.state === 'ALERT'
            ? isConstruct
              ? megaSprites.constructAlertRaw
              : megaSprites.specimenAlertRaw
            : isConstruct
              ? megaSprites.constructIdleRaw
              : megaSprites.specimenIdleRaw;
      const hoverZ =
        en.state === 'DEAD'
          ? 0
          : isConstruct
            ? 0.55 + Math.sin(en.animPhase * 2.4) * 0.14
            : Math.abs(Math.sin(en.animPhase * 3.1)) * 0.04;
      const flashBoost = en.hurtFlash > 0 ? 1 + en.hurtFlash * 1.8 : 1;
      drawWorldPropSprite(
        fc,
        spr,
        screenXF,
        bp.floorZ + hoverZ,
        isConstruct ? 1.05 : 1.12,
        isConstruct ? 1.65 : 2.25,
        projScale,
        dist,
        lr * flashBoost,
        lg * (en.hurtFlash > 0 ? 0.55 : 1),
        lb * (en.hurtFlash > 0 ? 0.55 : 1),
        horizFog,
        flatMix,
        en.state !== 'DEAD',
        bp.vEyeZ,
        bp.portalSlot
      );
    } else if (bp.kind === 'STALKER' && stalker) {`,
  },
  {
    name: 'PASS 4B Arc-Lance viewmodel swap',
    find: `  if (theme.megastructure) {
    const bank = getMegaPixelSprites();
    const ledOn = Math.sin(t * 2.2) > -0.6;
    const spr = ledOn ? bank.workLampOn : bank.workLampDim;
    const pxScale = 3; // Crisp 3x integer pixel scale for detailed 88x96 forearm+glove+worklamp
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
    ctx.restore();`,
    replace: `  if (theme.megastructure) {
    const bank = getMegaPixelSprites();
    const mw = fc.megaWeapon;
    const hasLance = Boolean(mw?.equipped);
    const ledOn = Math.sin(t * 2.2) > -0.6;
    const spr = hasLance
      ? (mw!.fireFlash > 0.15 ? bank.arcLanceFire : bank.arcLanceIdle)
      : (ledOn ? bank.workLampOn : bank.workLampDim);
    const pxScale = 3; // Crisp 3x integer pixel scale for detailed 88x96 viewmodel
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
    ctx.restore();`,
  },
]);
