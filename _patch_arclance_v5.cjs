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

// 1. fpsRenderer.ts — foreground U-sight occlusion, inward-right punchy recoil, barrel-mouth bolt ramp
patchFile('src/utils/fpsRenderer.ts', [
  {
    name: 'MegaPixelSpriteBank add arcLanceRearSight',
    find: `  arcLanceIdle: HTMLCanvasElement;
  arcLanceFire: HTMLCanvasElement;
  arcLanceMeta: {`,
    replace: `  arcLanceIdle: HTMLCanvasElement;
  arcLanceFire: HTMLCanvasElement;
  arcLanceRearSight: HTMLCanvasElement;
  arcLanceMeta: {`,
  },
  {
    name: 'shift ledSpans forward cleanly ahead of rear U-sight',
    find: `      // 4 top bridge LED cells seated strictly inside the recessed channel in front of the rear sights (z=0.61..0.98)
      const ledSpans: [number, number][] = [
        [0.896, 0.964],
        [0.808, 0.876],
        [0.720, 0.788],
        [0.630, 0.700],
      ];
      const topQuad = (x0: number, x1: number, z0: number, z1: number, y = -0.0725): [number, number][] => [
        projAL(x0, y, z0),
        projAL(x0, y, z1),
        projAL(x1, y, z1),
        projAL(x1, y, z0),
      ];

      const arcLanceMeta = {
        muzzle: projAL(0.22, -0.152, 1.86) as [number, number],
        prongL: projAL(0.168, -0.152, 1.84) as [number, number],
        prongR: projAL(0.272, -0.152, 1.84) as [number, number],
        ledQuads: ledSpans.map(([z0, z1]) => {
          const zMid = (z0 + z1) * 0.5;
          return {
            bezel: topQuad(0.197, 0.243, z0 - 0.008, z1 + 0.008, -0.0732),
            full: topQuad(0.201, 0.239, z0, z1, -0.0725),
            half: topQuad(0.201, 0.239, zMid, z1, -0.0725),
            coreFull: topQuad(0.208, 0.232, z0 + 0.011, z1 - 0.011, -0.0722),
            coreHalf: topQuad(0.208, 0.232, zMid + 0.006, z1 - 0.008, -0.0722),
            center: projAL(0.22, -0.0725, zMid) as [number, number],
          };
        }),`,
    replace: `      // 4 top bridge LED cells seated cleanly forward of the U-shaped rear iron sights (z=0.668..0.974)
      const ledSpans: [number, number][] = [
        [0.910, 0.974],
        [0.830, 0.894],
        [0.750, 0.814],
        [0.668, 0.732],
      ];
      const topQuad = (x0: number, x1: number, z0: number, z1: number, y = -0.0725): [number, number][] => [
        projAL(x0, y, z0),
        projAL(x0, y, z1),
        projAL(x1, y, z1),
        projAL(x1, y, z0),
      ];

      const arcLanceMeta = {
        muzzle: projAL(0.22, -0.152, 1.86) as [number, number],
        prongL: projAL(0.168, -0.152, 1.84) as [number, number],
        prongR: projAL(0.272, -0.152, 1.84) as [number, number],
        ledQuads: ledSpans.map(([z0, z1]) => {
          const zMid = (z0 + z1) * 0.5;
          return {
            bezel: topQuad(0.199, 0.241, z0 - 0.007, z1 + 0.007, -0.0732),
            full: topQuad(0.203, 0.237, z0, z1, -0.0725),
            half: topQuad(0.203, 0.237, zMid, z1, -0.0725),
            coreFull: topQuad(0.209, 0.231, z0 + 0.010, z1 - 0.010, -0.0722),
            coreHalf: topQuad(0.209, 0.231, zMid + 0.005, z1 - 0.008, -0.0722),
            center: projAL(0.22, -0.0725, zMid) as [number, number],
          };
        }),`,
  },
  {
    name: 'deepen U-sight ears & push recessed LED channel forward to z=0.64',
    find: `        // Rear iron-sight wings flanking the bridge back
        drawBox3D(0.188, 0.201, -0.075, -0.064, 0.54, 0.60, {
          top: '#8fa2b8',
          left: '#334155',
          rear: '#475569',
        });
        drawBox3D(0.239, 0.252, -0.075, -0.064, 0.54, 0.60, {
          top: '#8fa2b8',
          left: '#2b3748',
          rear: '#475569',
        });
        // Recessed dark bezel channel seated strictly in front of the rear sight ears (z=0.61..0.98)
        fillPoly(
          [
            projAL(0.196, -0.073, 0.61),
            projAL(0.196, -0.073, 0.98),
            projAL(0.244, -0.073, 0.98),
            projAL(0.244, -0.073, 0.61),
          ],
          '#090d12'
        );`,
    replace: `        // Pronounced U-shaped rear iron sights flanking the bridge back (also rendered on foreground overlay)
        drawBox3D(0.188, 0.202, -0.076, -0.060, 0.54, 0.60, {
          top: '#8fa2b8',
          left: '#334155',
          rear: '#475569',
        });
        drawBox3D(0.238, 0.252, -0.076, -0.060, 0.54, 0.60, {
          top: '#8fa2b8',
          left: '#2b3748',
          rear: '#475569',
        });
        drawBox3D(0.200, 0.240, -0.076, -0.071, 0.54, 0.59, {
          top: '#64768c',
          left: '#2b3748',
          rear: '#3b4a5e',
        });
        // Recessed dark bezel channel seated cleanly ahead of the U-sight ears (z=0.64..0.985)
        fillPoly(
          [
            projAL(0.197, -0.073, 0.64),
            projAL(0.197, -0.073, 0.985),
            projAL(0.243, -0.073, 0.985),
            projAL(0.243, -0.073, 0.64),
          ],
          '#090d12'
        );`,
  },
  {
    name: 'add buildArcLanceRearSight foreground overlay builder',
    find: `        g.putImageData(img, 0, 0);
        return c;
      };`,
    replace: `        g.putImageData(img, 0, 0);
        return c;
      };

      // Transparent foreground U-sight overlay so rear iron-sight ears always occlude the LED cells & glow
      const buildArcLanceRearSight = (): HTMLCanvasElement => {
        const c = document.createElement('canvas');
        c.width = AL_W;
        c.height = AL_H;
        const g = c.getContext('2d')!;
        g.imageSmoothingEnabled = false;
        const img = g.createImageData(AL_W, AL_H);
        const buf = img.data;

        const hexRgb = (hex: string): [number, number, number] => {
          const v = parseInt(hex.slice(1), 16);
          return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
        };
        const setPx = (x: number, y: number, rgb: [number, number, number]) => {
          const ix = x | 0;
          const iy = y | 0;
          if (ix < 0 || ix >= AL_W || iy < 0 || iy >= AL_H) return;
          const o = (iy * AL_W + ix) << 2;
          buf[o] = rgb[0];
          buf[o + 1] = rgb[1];
          buf[o + 2] = rgb[2];
          buf[o + 3] = 255;
        };
        const fillPoly = (pts: [number, number][], hex: string) => {
          const rgb = hexRgb(hex);
          let minY = AL_H;
          let maxY = 0;
          for (const [, py] of pts) {
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
          }
          const yStart = Math.max(0, Math.floor(minY));
          const yEnd = Math.min(AL_H - 1, Math.ceil(maxY));
          const xs: number[] = [];
          for (let y = yStart; y <= yEnd; y++) {
            xs.length = 0;
            const sy = y + 0.5;
            for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
              const [x1, y1] = pts[i];
              const [x2, y2] = pts[j];
              if ((y1 <= sy && y2 > sy) || (y2 <= sy && y1 > sy)) {
                xs.push(x1 + ((sy - y1) * (x2 - x1)) / (y2 - y1));
              }
            }
            xs.sort((a, b) => a - b);
            for (let k = 0; k + 1 < xs.length; k += 2) {
              const xStart = Math.max(0, Math.ceil(xs[k] - 0.5));
              const xEnd = Math.min(AL_W - 1, Math.floor(xs[k + 1] - 0.5));
              for (let x = xStart; x <= xEnd; x++) setPx(x, y, rgb);
            }
          }
        };
        const drawSightBox = (
          x0: number,
          x1: number,
          y0: number,
          y1: number,
          zNear: number,
          zFar: number,
          cols: { top: string; left: string; rear: string }
        ) => {
          const nBL = projAL(x0, y0, zNear);
          const nBR = projAL(x1, y0, zNear);
          const nTL = projAL(x0, y1, zNear);
          const nTR = projAL(x1, y1, zNear);
          const fBL = projAL(x0, y0, zFar);
          const fTL = projAL(x0, y1, zFar);
          const fTR = projAL(x1, y1, zFar);
          fillPoly([nBL, fBL, fTL, nTL], cols.left);
          fillPoly([nTL, fTL, fTR, nTR], cols.top);
          fillPoly([nBL, nBR, nTR, nTL], cols.rear);
        };

        // Far (right) ear, lower U-notch saddle, then near (left) ear
        drawSightBox(0.238, 0.252, -0.076, -0.060, 0.54, 0.60, {
          top: '#8fa2b8',
          left: '#2b3748',
          rear: '#475569',
        });
        drawSightBox(0.200, 0.240, -0.076, -0.071, 0.54, 0.59, {
          top: '#64768c',
          left: '#2b3748',
          rear: '#3b4a5e',
        });
        drawSightBox(0.188, 0.202, -0.076, -0.060, 0.54, 0.60, {
          top: '#8fa2b8',
          left: '#334155',
          rear: '#475569',
        });

        // Crisp 1px #0d1117 outline along top/left/right silhouette of the U-sight ears
        const alphaCopy = new Uint8Array(AL_W * AL_H);
        for (let i = 0; i < AL_W * AL_H; i++) alphaCopy[i] = buf[(i << 2) + 3];
        const outRgb = hexRgb('#0d1117');
        for (let y = 1; y < AL_H - 1; y++) {
          for (let x = 1; x < AL_W - 1; x++) {
            const idx = y * AL_W + x;
            if (alphaCopy[idx] !== 0) continue;
            if (
              alphaCopy[idx - 1] ||
              alphaCopy[idx + 1] ||
              alphaCopy[idx + AL_W]
            ) {
              setPx(x, y, outRgb);
            }
          }
        }

        g.putImageData(img, 0, 0);
        return c;
      };`,
  },
  {
    name: 'export arcLanceRearSight in bank',
    find: `        arcLanceIdle: buildArcLance(false),
        arcLanceFire: buildArcLance(true),
        arcLanceMeta,`,
    replace: `        arcLanceIdle: buildArcLance(false),
        arcLanceFire: buildArcLance(true),
        arcLanceRearSight: buildArcLanceRearSight(),
        arcLanceMeta,`,
  },
  {
    name: 'lower bolt near-plane cull to 0.68u with smooth scale ramp from barrel mouth',
    find: `      // Hold bolt sprite until it clears the behind-muzzle blast (1.25u) so it never double-pops beside the barrel
      if (pr.owner === 'PLAYER' && dist < 1.25) continue;
      const spr = isSpark
        ? megaSprites.arcSparkRaw
        : pr.owner === 'PLAYER'
          ? megaSprites.arcBoltRaw
          : megaSprites.enemyPulseRaw;
      const nearRamp = pr.owner === 'PLAYER' ? Math.min(1, (dist - 1.25) / 0.65) : 1;
      const sparkScale = isSpark
        ? 0.14 + Math.min(1, pr.life / 0.16) * 0.22
        : pr.owner === 'PLAYER'
          ? 0.10 + nearRamp * 0.12
          : 0.20;`,
    replace: `      // Render player bolt cleanly right out of the prong mouth (0.68u) with a tight scale ramp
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
  },
  {
    name: 'replace vertical-only recoil with punchy inward-and-right shoulder slam',
    find: `      // Vertical-first recoil: crisp upward muzzle climb, then slight heavy settle-down dip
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
      }`,
    replace: `      // Punchy inward-and-right shoulder kick with tight spring settle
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
      }`,
  },
  {
    name: 'composite foreground arcLanceRearSight cleanly over LEDs & halos',
    find: `      // 4D. Rising Pixel Steam Wisps from Vents & Copper Coils During 4s Overheat Cooldown`,
    replace: `      // 4E. Foreground U-Shaped Rear Iron Sight — always occludes top LED cells & glow halos
      ctx.drawImage(bank.arcLanceRearSight, snapX, snapY, sw, sh);

      // 4F. Rising Pixel Steam Wisps from Vents & Copper Coils During 4s Overheat Cooldown`,
  },
]);

// 2. FirstPersonTestScreen.tsx — tighter recoil decay, aligned barrel-mouth spawn & reduced camera pitch jump
patchFile('src/components/FirstPersonTestScreen.tsx', [
  {
    name: 'align barrel-mouth spawn (d=0.72, right=0.072, zDrop=0.048, range=14) & tighten kickPitch',
    find: `    // Lock shot elevation to player's exact crosshair pitch BEFORE applying recoil climb
    const aimPitch = cam.pitch;
    const kickPitch = 0.024;
    cam.pitch = Math.min(0.42, cam.pitch + kickPitch);
    c.recoilPitch = Math.min(0.065, c.recoilPitch + kickPitch);

    const dirX = Math.cos(cam.angle);
    const dirY = Math.sin(cam.angle);
    simRef.current.velX -= dirX * 0.28;
    simRef.current.velY -= dirY * 0.28;

    const eyeZ = cam.eyeZ ?? 0.5;
    const rightX = -dirY;
    const rightY = dirX;
    const curGrid = liveGeoRef.current.grid;
    const mwG = curGrid[0]?.length || 32;
    const mhG = curGrid.length || 32;

    // Point-blank safety: clamp spawn if flush against a wall or enemy
    let spawnDist = 1.05;
    for (let s = 1; s <= 4; s++) {
      const testD = (1.05 * s) / 4;
      const frac = testD / 1.05;
      const testX = cam.x + dirX * testD + rightX * (0.0982 * frac);
      const testY = cam.y + dirY * testD + rightY * (0.0982 * frac);
      const tgx = Math.floor(testX);
      const tgy = Math.floor(testY);
      const blocked =
        tgx < 0 || tgy < 0 || tgx >= mwG || tgy >= mhG || ((curGrid[tgy]?.[tgx] ?? 1) !== 0 && (curGrid[tgy]?.[tgx] ?? 1) !== 3);
      if (blocked) {
        spawnDist = Math.max(0.18, testD - 0.14);
        break;
      }
      const nearEnemy = megaEnemiesRef.current.some(
        (en) => en.state !== 'DEAD' && Math.hypot(en.x - testX, en.y - testY) < 0.58
      );
      if (nearEnemy) {
        spawnDist = Math.max(0.24, testD - 0.12);
        break;
      }
    }

    const dRatio = spawnDist / 1.05;
    const sx = cam.x + dirX * spawnDist + rightX * (0.0982 * dRatio);
    const sy = cam.y + dirY * spawnDist + rightY * (0.0982 * dRatio);
    const sz = eyeZ + aimPitch * spawnDist - 0.0815 * dRatio;
    const range = 8.0;`,
    replace: `    // Lock shot elevation to player's exact crosshair pitch BEFORE applying recoil climb
    const aimPitch = cam.pitch;
    const kickPitch = 0.014;
    cam.pitch = Math.min(0.42, cam.pitch + kickPitch);
    c.recoilPitch = Math.min(0.055, c.recoilPitch + kickPitch);

    const dirX = Math.cos(cam.angle);
    const dirY = Math.sin(cam.angle);
    simRef.current.velX -= dirX * 0.28;
    simRef.current.velY -= dirY * 0.28;

    const eyeZ = cam.eyeZ ?? 0.5;
    const rightX = -dirY;
    const rightY = dirX;
    const curGrid = liveGeoRef.current.grid;
    const mwG = curGrid[0]?.length || 32;
    const mhG = curGrid.length || 32;

    // Point-blank safety: clamp spawn if flush against a wall or enemy
    let spawnDist = 0.72;
    for (let s = 1; s <= 4; s++) {
      const testD = (0.72 * s) / 4;
      const frac = testD / 0.72;
      const testX = cam.x + dirX * testD + rightX * (0.072 * frac);
      const testY = cam.y + dirY * testD + rightY * (0.072 * frac);
      const tgx = Math.floor(testX);
      const tgy = Math.floor(testY);
      const blocked =
        tgx < 0 || tgy < 0 || tgx >= mwG || tgy >= mhG || ((curGrid[tgy]?.[tgx] ?? 1) !== 0 && (curGrid[tgy]?.[tgx] ?? 1) !== 3);
      if (blocked) {
        spawnDist = Math.max(0.18, testD - 0.14);
        break;
      }
      const nearEnemy = megaEnemiesRef.current.some(
        (en) => en.state !== 'DEAD' && Math.hypot(en.x - testX, en.y - testY) < 0.58
      );
      if (nearEnemy) {
        spawnDist = Math.max(0.24, testD - 0.12);
        break;
      }
    }

    const dRatio = spawnDist / 0.72;
    const sx = cam.x + dirX * spawnDist + rightX * (0.072 * dRatio);
    const sy = cam.y + dirY * spawnDist + rightY * (0.072 * dRatio);
    const sz = eyeZ + aimPitch * spawnDist - 0.048 * dRatio;
    const range = 14.0;`,
  },
  {
    name: 'snappier recoil recovery rate for punchier kickback',
    find: `          w.recoil = Math.max(0, w.recoil - dt * 2.9);`,
    replace: `          w.recoil = Math.max(0, w.recoil - dt * 3.8);`,
  },
]);
