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
        g.fillStyle = '#2c292b';
        g.fillRect(10, 40, 4, 22);
        g.fillRect(18, 40, 4, 22);
        g.fillStyle = '#473f3d';
        g.fillRect(9, 18, 14, 22);
        g.fillStyle = '#6b5e59';
        g.fillRect(11, 21, 10, 3);
        g.fillRect(11, 26, 10, 3);
        g.fillRect(11, 31, 10, 3);
        g.fillStyle = '#334155';
        g.fillRect(10, 4, 12, 13);
        g.fillStyle = '#94a3b8';
        g.fillRect(8, 8, 16, 2);
        g.fillStyle = mode === 'ALERT' ? '#ef4444' : '#f59e0b';
        g.fillRect(12, 9, 8, 3);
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
        g.fillStyle = '#334155';
        g.fillRect(8, 8, 16, 22);
        g.fillStyle = '#92400e';
        g.fillRect(6, 12, 20, 14);
        g.fillStyle = '#b45309';
        g.fillRect(10, 10, 12, 18);
        g.fillStyle = '#0f172a';
        g.fillRect(12, 14, 8, 8);
        g.fillStyle = mode === 'ALERT' ? '#ef4444' : '#38bdf8';
        g.fillRect(14, 16, 4, 4);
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
  fireFlash: number;
  recoil: number;
  charge: number;
  maxCharge: number;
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
    BUF_W,`,
    replace: `    stalker,
    megaEnemies,
    BUF_W,`,
  },
  {
    name: 'bufProps interface add MEGA_ENEMY',
    find: `    kind: 'MEGA_CHAIN' | 'CONDUIT_STACK' | 'SIGNAL_PYLON' | 'STALKER';`,
    replace: `    kind: 'MEGA_CHAIN' | 'CONDUIT_STACK' | 'SIGNAL_PYLON' | 'STALKER' | 'MEGA_ENEMY';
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
          underCeil: ch < 50 && cth >= 50,
          vEyeZ: eyeZ,
          vLanX: lanX,
          vLanY: lanY,
          lights: activeLights,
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
    ctx.restore();`,
  },
]);
