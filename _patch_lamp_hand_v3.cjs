const fs = require('fs');

const filePath = 'src/utils/fpsRenderer.ts';
let src = fs.readFileSync(filePath, 'utf8');

function replaceExact(name, find, replace) {
  if (!src.includes(find)) {
    throw new Error(`[${filePath}] Anchor not found: ${name}`);
  }
  src = src.replace(find, replace);
}

// 1. Lower the steel pommel slightly so the dropped fist clears the housing lip with exposed neck & pommel
replaceExact(
  'adjust lantern handle length for zero lip clipping',
  `    // 1. MACHINED STEEL HANDLE & POMMEL END-CAP (proportioned for full 4-finger fist + exposed pommel)
    const HANDLE_STEEL = ['#222c3a', '#324154', '#485c73', '#677e96', '#94a9bf'];
    drawVertCyl(LX, LZ, -0.556, -0.534, 0.034, 0.037, HANDLE_STEEL, 12);
    drawVertCyl(LX, LZ, -0.536, -0.376, 0.026, 0.028, HANDLE_STEEL, 12);
    // Crisp collar rings at battery neck & pommel junction
    drawVertCyl(LX, LZ, -0.389, -0.381, 0.029, 0.030, DARK_STEEL, 12);
    drawVertCyl(LX, LZ, -0.537, -0.530, 0.031, 0.031, DARK_STEEL, 12);`,
  `    // 1. MACHINED STEEL HANDLE & POMMEL END-CAP (leaves exposed steel neck below housing lip + pommel below pinky)
    const HANDLE_STEEL = ['#222c3a', '#324154', '#485c73', '#677e96', '#94a9bf'];
    drawVertCyl(LX, LZ, -0.580, -0.556, 0.034, 0.037, HANDLE_STEEL, 12);
    drawVertCyl(LX, LZ, -0.558, -0.376, 0.026, 0.028, HANDLE_STEEL, 12);
    // Crisp collar rings at battery neck & pommel junction
    drawVertCyl(LX, LZ, -0.391, -0.382, 0.029, 0.030, DARK_STEEL, 12);
    drawVertCyl(LX, LZ, -0.559, -0.552, 0.031, 0.031, DARK_STEEL, 12);`
);

// 2. Rebuild section 7: beefy forearm, compact cuff, pinched wrist, flared hand & sculpted knuckles
{
  const sAnchor = '    // 7. ANATOMICALLY PROPORTIONED GLOVED RIGHT FIST: CURVED WRAPPED FINGERS + SEAMLESS THUMB';
  const eAnchor = '    // 8. CRISP 1PX #0d1117 OUTER SILHOUETTE PASS';
  const sIdx = src.indexOf(sAnchor);
  if (sIdx === -1) throw new Error('work-lamp section 7 anchor not found');
  const eIdx = src.indexOf(eAnchor, sIdx);
  if (eIdx === -1) throw new Error('work-lamp section 8 anchor not found');

  const rebuiltHand = `    // 7. BEEFY FOREARM, COMPACT CUFF, PINCHED WRIST, FLARED PALM & KNUCKLE-SCULPTED FIST
    const HAND_RAMP = ['#141218', '#221f28', '#332f3b', '#464150', '#5e586b'];

    const outlineMaskExcluding = (mask: Uint8Array, exclude: Uint8Array | null, hex = '#0d1117') => {
      const prev = activeMask;
      activeMask = null;
      const rgb = hexRgb(hex);
      for (let y = 1; y < WL_H - 1; y++) {
        for (let x = 1; x < WL_W - 1; x++) {
          const idx = y * WL_W + x;
          if (mask[idx] !== 0) continue;
          if (exclude && exclude[idx] !== 0) continue;
          if (mask[idx - 1] || mask[idx + 1] || mask[idx - WL_W] || mask[idx + WL_W]) {
            setPx(x, y, rgb);
          }
        }
      }
      activeMask = prev;
    };

    // Cylindrical finger arc with raised PIP & DIP knuckle bulges, specular knuckle pads & joint creases
    const drawWrappedFinger = (
      yStart: number,
      ySlope: number,
      rWrap: number,
      rRad: number,
      rY: number,
      aStart: number,
      aEnd: number
    ) => {
      const arcSteps = 12;
      const ringSegs = 8;
      const ldx = -0.38;
      const ldy = 0.74;
      const ldz = -0.56;
      const faces: { pts: [number, number][]; depth: number; lum: number }[] = [];

      const knuckleProfile = (t: number) => {
        const pip = Math.exp(-Math.pow((t - 0.36) / 0.13, 2));
        const dip = Math.exp(-Math.pow((t - 0.76) / 0.12, 2));
        return {
          radScale: 1 + pip * 0.28 + dip * 0.15,
          yScale: 1 + pip * 0.14 + dip * 0.08,
          pip,
          dip,
        };
      };

      const ptOnFinger = (t: number, phi: number): [number, number, number] => {
        const a = aStart + (aEnd - aStart) * t;
        const yc = yStart + ySlope * t;
        const kp = knuckleProfile(t);
        const radial = rWrap + Math.cos(phi) * (rRad * kp.radScale);
        return [LX + Math.cos(a) * radial, yc + Math.sin(phi) * (rY * kp.yScale), LZ + Math.sin(a) * radial];
      };

      for (let si = 0; si < arcSteps; si++) {
        const t0 = si / arcSteps;
        const t1 = (si + 1) / arcSteps;
        const tm = (t0 + t1) * 0.5;
        const am = aStart + (aEnd - aStart) * tm;
        const kp = knuckleProfile(tm);
        for (let ri = 0; ri < ringSegs; ri++) {
          const phi0 = -Math.PI * 0.62 + (ri / ringSegs) * Math.PI * 1.24;
          const phi1 = -Math.PI * 0.62 + ((ri + 1) / ringSegs) * Math.PI * 1.24;
          const phim = (phi0 + phi1) * 0.5;

          const nx = Math.cos(am) * Math.cos(phim);
          const ny = Math.sin(phim);
          const nz = Math.sin(am) * Math.cos(phim);
          const m = ptOnFinger(tm, phim);
          if (nx * -m[0] + ny * -m[1] + nz * -m[2] < -0.04) continue;

          const p0 = ptOnFinger(t0, phi0);
          const p1 = ptOnFinger(t1, phi0);
          const p2 = ptOnFinger(t1, phi1);
          const p3 = ptOnFinger(t0, phi1);
          const bumpLight = (kp.pip * 0.22 + kp.dip * 0.12) * Math.max(0, ny * 0.6 + 0.5);
          const lum = Math.max(0, Math.min(1, (nx * ldx + ny * ldy + nz * ldz) * 0.46 + 0.46 + bumpLight));
          faces.push({
            pts: [
              projWL(p0[0], p0[1], p0[2]),
              projWL(p1[0], p1[1], p1[2]),
              projWL(p2[0], p2[1], p2[2]),
              projWL(p3[0], p3[1], p3[2]),
            ],
            depth: m[0] * m[0] + m[1] * m[1] + m[2] * m[2],
            lum,
          });
        }
      }

      faces.sort((u, v) => v.depth - v.depth);
      const maxI = HAND_RAMP.length - 1;
      for (const f of faces) {
        const scaled = f.lum * maxI;
        const i0 = Math.min(maxI, Math.floor(scaled));
        const i1 = Math.min(maxI, i0 + 1);
        const frac = scaled - i0;
        fillPoly(f.pts, HAND_RAMP[i0], frac > 0.34 && frac < 0.70 ? HAND_RAMP[i1] : undefined);
      }

      // Rounded fingertip pad tucking into the palm crease
      const tipCenter = ptOnFinger(1, 0);
      const tipPts: [number, number][] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        tipPts.push(projWL(tipCenter[0] + Math.cos(a) * rRad * 0.62, tipCenter[1] + Math.sin(a) * rY * 0.90, tipCenter[2]));
      }
      fillPoly(tipPts, HAND_RAMP[2], HAND_RAMP[1]);

      // Sculpted PIP knuckle highlight cap & crisp vertical joint crease right behind the knuckle
      const kHi0 = ptOnFinger(0.32, 0.35);
      const kHi1 = ptOnFinger(0.41, 0.30);
      const pHi0 = projWL(kHi0[0], kHi0[1], kHi0[2]);
      const pHi1 = projWL(kHi1[0], kHi1[1], kHi1[2]);
      drawLinePx(pHi0[0], pHi0[1], pHi1[0], pHi1[1], '#736c82');

      const cTop = ptOnFinger(0.50, 0.42);
      const cBot = ptOnFinger(0.50, -0.42);
      const pcTop = projWL(cTop[0], cTop[1], cTop[2]);
      const pcBot = projWL(cBot[0], cBot[1], cBot[2]);
      drawLinePx(pcTop[0], pcTop[1], pcBot[0], pcBot[1], '#100e14');

      // Secondary DIP knuckle accent before the fingertip
      const dHi = ptOnFinger(0.76, 0.28);
      const pdHi = projWL(dHi[0], dHi[1], dHi[2]);
      setPx(Math.round(pdHi[0]), Math.round(pdHi[1]), hexRgb('#686175'));
    };

    // Smooth 3D curve tube with an optional mid-curve knuckle swell for the articulated thumb
    const drawCurveTube = (
      p0: [number, number, number],
      p1: [number, number, number],
      p2: [number, number, number],
      r0: number,
      r2: number,
      steps: number,
      ramp: string[],
      tipMaskOut?: Uint8Array,
      tipMaskStartT = 0.28,
      knuckleT = 0.52
    ) => {
      const samplePos = (t: number): [number, number, number] => {
        const u = 1 - t;
        return [
          u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
          u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
          u * u * p0[2] + 2 * u * t * p1[2] + t * t * p2[2],
        ];
      };
      const sampleTan = (t: number): [number, number, number] => {
        const tx = 2 * (1 - t) * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
        const ty = 2 * (1 - t) * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
        const tz = 2 * (1 - t) * (p1[2] - p0[2]) + 2 * t * (p2[2] - p1[2]);
        const len = Math.hypot(tx, ty, tz) || 1;
        return [tx / len, ty / len, tz / len];
      };
      const ringSegs = 10;
      const faces: { pts: [number, number][]; depth: number; lum: number; isTip: boolean }[] = [];

      const frameAt = (t: number) => {
        const c = samplePos(t);
        const tan = sampleTan(t);
        let ux = 0, uy = 1, uz = 0;
        if (Math.abs(tan[1]) > 0.92) {
          ux = 0; uy = 0; uz = 1;
        }
        let bx = tan[1] * uz - tan[2] * uy;
        let by = tan[2] * ux - tan[0] * uz;
        let bz = tan[0] * uy - tan[1] * ux;
        const bLen = Math.hypot(bx, by, bz) || 1;
        bx /= bLen; by /= bLen; bz /= bLen;
        const nx = by * tan[2] - bz * tan[1];
        const ny = bz * tan[0] - bx * tan[2];
        const nz = bx * tan[1] - by * tan[0];
        const kSwell = Math.exp(-Math.pow((t - knuckleT) / 0.16, 2)) * 0.0036;
        const r = r0 + (r2 - r0) * t + kSwell;
        return { c, b: [bx, by, bz] as [number, number, number], n: [nx, ny, nz] as [number, number, number], r };
      };

      const rings = Array.from({ length: steps + 1 }, (_, i) => frameAt(i / steps));
      const ldx = -0.38;
      const ldy = 0.78;
      const ldz = -0.50;

      for (let si = 0; si < steps; si++) {
        const f0 = rings[si];
        const f1 = rings[si + 1];
        const tm = (si + 0.5) / steps;
        const kGlow = Math.exp(-Math.pow((tm - knuckleT) / 0.15, 2)) * 0.16;
        for (let ri = 0; ri < ringSegs; ri++) {
          const a0 = (ri / ringSegs) * Math.PI * 2;
          const a1 = ((ri + 1) / ringSegs) * Math.PI * 2;
          const am = (a0 + a1) * 0.5;
          const ca0 = Math.cos(a0), sa0 = Math.sin(a0);
          const ca1 = Math.cos(a1), sa1 = Math.sin(a1);
          const cam = Math.cos(am), sam = Math.sin(am);

          const nrmX = f0.b[0] * cam + f0.n[0] * sam;
          const nrmY = f0.b[1] * cam + f0.n[1] * sam;
          const nrmZ = f0.b[2] * cam + f0.n[2] * sam;
          const mx = (f0.c[0] + f1.c[0]) * 0.5 + nrmX * (f0.r + f1.r) * 0.5;
          const my = (f0.c[1] + f1.c[1]) * 0.5 + nrmY * (f0.r + f1.r) * 0.5;
          const mz = (f0.c[2] + f1.c[2]) * 0.5 + nrmZ * (f0.r + f1.r) * 0.5;
          if (nrmX * -mx + nrmY * -my + nrmZ * -mz < -0.05) continue;

          const mk = (f: typeof f0, ca: number, sa: number) =>
            projWL(
              f.c[0] + (f.b[0] * ca + f.n[0] * sa) * f.r,
              f.c[1] + (f.b[1] * ca + f.n[1] * sa) * f.r,
              f.c[2] + (f.b[2] * ca + f.n[2] * sa) * f.r
            );
          const lum = Math.max(0, Math.min(1, (nrmX * ldx + nrmY * ldy + nrmZ * ldz) * 0.48 + 0.46 + kGlow));
          faces.push({
            pts: [mk(f0, ca0, sa0), mk(f1, ca0, sa0), mk(f1, ca1, sa1), mk(f0, ca1, sa1)],
            depth: mx * mx + my * my + mz * mz,
            lum,
            isTip: tm >= tipMaskStartT,
          });
        }
      }

      faces.sort((u, v) => v.depth - u.depth);
      const maxI = ramp.length - 1;
      for (const f of faces) {
        activeMask = f.isTip && tipMaskOut ? tipMaskOut : null;
        const scaled = f.lum * maxI;
        const i0 = Math.min(maxI, Math.floor(scaled));
        const i1 = Math.min(maxI, i0 + 1);
        const frac = scaled - i0;
        fillPoly(f.pts, ramp[i0], frac > 0.34 && frac < 0.70 ? ramp[i1] : undefined);
      }

      // Rounded thumb tip pad
      activeMask = tipMaskOut ?? null;
      const tipPts: [number, number][] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        tipPts.push(projWL(p2[0] + Math.cos(a) * r2 * 0.85, p2[1] + Math.sin(a) * r2 * 0.88, p2[2] - r2 * 0.25));
      }
      fillPoly(tipPts, ramp[3], ramp[2]);

      // Defined thumb IP knuckle highlight + subtle dark bend crease
      const kPos = samplePos(knuckleT);
      const kA = projWL(kPos[0] - 0.005, kPos[1] + 0.009, kPos[2] - 0.014);
      const kB = projWL(kPos[0] + 0.006, kPos[1] + 0.005, kPos[2] - 0.014);
      drawLinePx(kA[0], kA[1], kB[0], kB[1], '#736c82');
      const crA = projWL(kPos[0] + 0.004, kPos[1] + 0.002, kPos[2] - 0.015);
      const crB = projWL(kPos[0] + 0.009, kPos[1] - 0.008, kPos[2] - 0.015);
      drawLinePx(crA[0], crA[1], crB[0], crB[1], '#100e14');
      activeMask = null;
    };

    // 7A. BEEFY MATTE-CHARCOAL FOREARM & COMPACT ARMORED BRONZE CUFF (clearly visible in lower-right)
    const forearmCuffMask = new Uint8Array(WL_W * WL_H);
    activeMask = forearmCuffMask;

    // Thick suit forearm sweeping boldly into frame from bottom-right
    drawArmTube(
      { cx: 0.585, cy: -0.402, rx: 0.098, ry: 0.088, z: 0.50 },
      { cx: 0.628, cy: -0.456, rx: 0.078, ry: 0.068, z: 0.75 },
      HAND_RAMP,
      16
    );
    // Compact bronze-olive armored cuff ring (z=0.75..0.84) with stepped overhang over the pinched wrist
    drawArmTube(
      { cx: 0.628, cy: -0.456, rx: 0.079, ry: 0.070, z: 0.748 },
      { cx: 0.638, cy: -0.478, rx: 0.065, ry: 0.058, z: 0.842 },
      CUFF_RAMP,
      14
    );
    // Dark seam between charcoal forearm and bronze cuff + two cuff rib lines
    for (const f of [0.04, 0.42, 0.76]) {
      const cz = 0.75 + f * 0.09;
      const cxC = 0.628 + f * 0.010;
      const cyC = -0.456 - f * 0.022;
      const a = projWL(cxC - 0.044, cyC + 0.024, cz - 0.018);
      const b = projWL(cxC + 0.040, cyC - 0.030, cz - 0.018);
      drawLinePx(a[0], a[1], b[0], b[1], f < 0.1 ? '#0e0d12' : '#211b13');
    }
    outlineMask(forearmCuffMask, '#0d1117');

    // 7B. DISTINCT PINCHED WRIST JOINT + FLARED GLOVED HAND / PALM MASS (breaks the continuous tube!)
    const wristHandMask = new Uint8Array(WL_W * WL_H);
    activeMask = wristHandMask;

    // Narrowed wrist emerging from inside the bronze cuff
    drawArmTube(
      { cx: 0.638, cy: -0.479, rx: 0.048, ry: 0.043, z: 0.840 },
      { cx: 0.633, cy: -0.486, rx: 0.041, ry: 0.037, z: 0.902 },
      HAND_RAMP,
      12
    );
    // Dark articulated wrist-cinch strap right at the narrowest point of the wrist
    drawArmTube(
      { cx: 0.636, cy: -0.482, rx: 0.047, ry: 0.042, z: 0.858 },
      { cx: 0.634, cy: -0.485, rx: 0.044, ry: 0.039, z: 0.884 },
      ['#0b0b0f', '#141319', '#1e1c25'],
      12
    );
    // Flared gloved hand / palm heel widening back out after the wrist pinch toward the handle
    drawArmTube(
      { cx: 0.633, cy: -0.486, rx: 0.042, ry: 0.038, z: 0.900 },
      { cx: LX + 0.042, cy: -0.474, rx: 0.046, ry: 0.052, z: 0.986 },
      HAND_RAMP,
      14
    );
    // Crisp dark wrist-flexion crease separating the pinched wrist from the flared hand
    const wfA = projWL(0.620, -0.456, 0.896);
    const wfB = projWL(0.642, -0.508, 0.896);
    drawLinePx(wfA[0], wfA[1], wfB[0], wfB[1], '#0e0d12');
    // Subtle dorsal hand knuckle-plate ridge highlight
    const dpA = projWL(0.614, -0.448, 0.955);
    const dpB = projWL(0.626, -0.462, 0.922);
    drawLinePx(dpA[0], dpA[1], dpB[0], dpB[1], '#665f75');

    outlineMaskExcluding(wristHandMask, forearmCuffMask, '#0d1117');

    // 7C. FOUR WRAPPED FINGERS WITH SCULPTED KNUCKLES — seated cleanly BELOW the housing lip (v >= 88 vs lip v=83)
    const fingerSpecs = [
      { yStart: -0.511, ySlope: -0.009, rWrap: 0.0305, rRad: 0.0112, rY: 0.0118, aStart: camAng - 1.62, aEnd: camAng + 0.42 }, // pinky
      { yStart: -0.487, ySlope: -0.010, rWrap: 0.0320, rRad: 0.0120, rY: 0.0128, aStart: camAng - 1.68, aEnd: camAng + 0.45 }, // ring
      { yStart: -0.462, ySlope: -0.010, rWrap: 0.0328, rRad: 0.0125, rY: 0.0134, aStart: camAng - 1.72, aEnd: camAng + 0.46 }, // middle
      { yStart: -0.437, ySlope: -0.009, rWrap: 0.0320, rRad: 0.0122, rY: 0.0128, aStart: camAng - 1.68, aEnd: camAng + 0.43 }, // index
    ];
    for (const fs of fingerSpecs) {
      const fMask = new Uint8Array(WL_W * WL_H);
      activeMask = fMask;
      drawWrappedFinger(fs.yStart, fs.ySlope, fs.rWrap, fs.rRad, fs.rY, fs.aStart, fs.aEnd);
      outlineMask(fMask, '#0d1117');
    }

    // 7D. ARTICULATED GLOVED THUMB — sprouts cleanly from upper palm (ahead of wrist!), bends at a defined knuckle
    //     and crosses horizontally over the upper index finger well below the grey lantern base lip
    const thumbTipMask = new Uint8Array(WL_W * WL_H);
    drawCurveTube(
      [0.616, -0.482, 0.954],
      [0.594, -0.432, 0.974],
      [LX - 0.004, -0.428, LZ - 0.044],
      0.025,
      0.0132,
      10,
      HAND_RAMP,
      thumbTipMask,
      0.30,
      0.52
    );
    outlineMaskExcluding(thumbTipMask, wristHandMask, '#0d1117');
    // Small curved web crease separating the thenar thumb base from the palm
    const webA = projWL(0.606, -0.456, 0.958);
    const webB = projWL(0.618, -0.478, 0.946);
    drawLinePx(webA[0], webA[1], webB[0], webB[1], '#0e0d12');
    activeMask = null;

`;
  src = src.slice(0, sIdx) + rebuiltHand + src.slice(eIdx);
}

fs.writeFileSync(filePath, src, 'utf8');
console.log('OK: fixed lantern lip clearance, wrist pinch, forearm mass & knuckle definition in src/utils/fpsRenderer.ts');
