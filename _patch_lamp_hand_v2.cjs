const fs = require('fs');

const filePath = 'src/utils/fpsRenderer.ts';
let src = fs.readFileSync(filePath, 'utf8');

function replaceExact(name, find, replace) {
  if (!src.includes(find)) {
    throw new Error(`[${filePath}] Anchor not found: ${name}`);
  }
  src = src.replace(find, replace);
}

// 1. Lengthen machined steel handle slightly to fit a full, non-scrunched 4-finger fist
replaceExact(
  'extend lantern handle for full proportional fist',
  `    // 1. NARROW MACHINED STEEL HANDLE & POMMEL END-CAP (distinct cool metal visibly passing through fist)
    const HANDLE_STEEL = ['#222c3a', '#324154', '#485c73', '#677e96', '#94a9bf'];
    drawVertCyl(LX, LZ, -0.514, -0.495, 0.034, 0.037, HANDLE_STEEL, 12);
    drawVertCyl(LX, LZ, -0.496, -0.376, 0.026, 0.028, HANDLE_STEEL, 12);
    // Subtle dark collar ring right where handle meets battery base & pommel
    drawVertCyl(LX, LZ, -0.388, -0.380, 0.029, 0.030, DARK_STEEL, 12);
    drawVertCyl(LX, LZ, -0.497, -0.491, 0.031, 0.031, DARK_STEEL, 12);`,
  `    // 1. MACHINED STEEL HANDLE & POMMEL END-CAP (proportioned for full 4-finger fist + exposed pommel)
    const HANDLE_STEEL = ['#222c3a', '#324154', '#485c73', '#677e96', '#94a9bf'];
    drawVertCyl(LX, LZ, -0.556, -0.534, 0.034, 0.037, HANDLE_STEEL, 12);
    drawVertCyl(LX, LZ, -0.536, -0.376, 0.026, 0.028, HANDLE_STEEL, 12);
    // Crisp collar rings at battery neck & pommel junction
    drawVertCyl(LX, LZ, -0.389, -0.381, 0.029, 0.030, DARK_STEEL, 12);
    drawVertCyl(LX, LZ, -0.537, -0.530, 0.031, 0.031, DARK_STEEL, 12);`
);

// 2. Replace section 7 with true cylindrical-arc wrapped fingers & seamlessly connected thumb/palm
{
  const sAnchor = '    // 7. SCULPTED GLOVED RIGHT HAND, ROUNDED WRAPPED FINGERS, CUFF & STEEP FOREARM';
  const eAnchor = '    // 8. CRISP 1PX #0d1117 OUTER SILHOUETTE PASS';
  const sIdx = src.indexOf(sAnchor);
  if (sIdx === -1) throw new Error('work-lamp section 7 anchor not found');
  const eIdx = src.indexOf(eAnchor, sIdx);
  if (eIdx === -1) throw new Error('work-lamp section 8 anchor not found');

  const wrappedHand = `    // 7. ANATOMICALLY PROPORTIONED GLOVED RIGHT FIST: CURVED WRAPPED FINGERS + SEAMLESS THUMB
    const HAND_RAMP = ['#141218', '#221f28', '#332f3b', '#464150', '#5e586b'];

    // Helper: outline a mask while skipping pixels belonging to an optional exclusion mask (for seamless joins)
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

    // Helper: sweep a 3D cylindrical finger arc tightly around the lantern handle (physically wraps past left edge!)
    const drawWrappedFinger = (
      yStart: number,
      ySlope: number,
      rWrap: number,
      rRad: number,
      rY: number,
      aStart: number,
      aEnd: number
    ) => {
      const arcSteps = 10;
      const ringSegs = 8;
      const ldx = -0.38;
      const ldy = 0.72;
      const ldz = -0.58;
      const faces: { pts: [number, number][]; depth: number; lum: number }[] = [];

      const ptOnFinger = (t: number, phi: number): [number, number, number] => {
        const a = aStart + (aEnd - aStart) * t;
        const yc = yStart + ySlope * t;
        const radial = rWrap + Math.cos(phi) * rRad;
        return [LX + Math.cos(a) * radial, yc + Math.sin(phi) * rY, LZ + Math.sin(a) * radial];
      };

      for (let si = 0; si < arcSteps; si++) {
        const t0 = si / arcSteps;
        const t1 = (si + 1) / arcSteps;
        const tm = (t0 + t1) * 0.5;
        const am = aStart + (aEnd - aStart) * tm;
        for (let ri = 0; ri < ringSegs; ri++) {
          const phi0 = -Math.PI * 0.62 + (ri / ringSegs) * Math.PI * 1.24;
          const phi1 = -Math.PI * 0.62 + ((ri + 1) / ringSegs) * Math.PI * 1.24;
          const phim = (phi0 + phi1) * 0.5;

          const nx = Math.cos(am) * Math.cos(phim);
          const ny = Math.sin(phim);
          const nz = Math.sin(am) * Math.cos(phim);
          const m = ptOnFinger(tm, phim);
          // Backface cull relative to camera at origin
          if (nx * -m[0] + ny * -m[1] + nz * -m[2] < -0.04) continue;

          const p0 = ptOnFinger(t0, phi0);
          const p1 = ptOnFinger(t1, phi0);
          const p2 = ptOnFinger(t1, phi1);
          const p3 = ptOnFinger(t0, phi1);
          const lum = Math.max(0, Math.min(1, (nx * ldx + ny * ldy + nz * ldz) * 0.48 + 0.50));
          faces.push({
            pts: [projWL(p0[0], p0[1], p0[2]), projWL(p1[0], p1[1], p1[2]), projWL(p2[0], p2[1], p2[2]), projWL(p3[0], p3[1], p3[2])],
            depth: m[0] * m[0] + m[1] * m[1] + m[2] * m[2],
            lum,
          });
        }
      }

      faces.sort((u, v) => v.depth - u.depth);
      const maxI = HAND_RAMP.length - 1;
      for (const f of faces) {
        const scaled = f.lum * maxI;
        const i0 = Math.min(maxI, Math.floor(scaled));
        const i1 = Math.min(maxI, i0 + 1);
        const frac = scaled - i0;
        fillPoly(f.pts, HAND_RAMP[i0], frac > 0.34 && frac < 0.70 ? HAND_RAMP[i1] : undefined);
      }

      // Rounded fingertip pad tucking into the palm on the right end
      const tipCenter = ptOnFinger(1, 0);
      const tipPts: [number, number][] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        tipPts.push(projWL(tipCenter[0] + Math.cos(a) * rRad * 0.65, tipCenter[1] + Math.sin(a) * rY * 0.92, tipCenter[2]));
      }
      fillPoly(tipPts, HAND_RAMP[2], HAND_RAMP[1]);
    };

    // Helper: sweep a smooth 3D quadratic-Bezier tube for the seamlessly connected thumb
    const drawCurveTube = (
      p0: [number, number, number],
      p1: [number, number, number],
      p2: [number, number, number],
      r0: number,
      r2: number,
      steps: number,
      ramp: string[],
      tipMaskOut?: Uint8Array,
      tipMaskStartT = 0.32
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
        // Stable up-ish normal frame perpendicular to curve tangent
        let ux = 0, uy = 1, uz = 0;
        const dot = tan[1];
        if (Math.abs(dot) > 0.92) {
          ux = 0; uy = 0; uz = 1;
        }
        // b = normalize(cross(tan, up))
        let bx = tan[1] * uz - tan[2] * uy;
        let by = tan[2] * ux - tan[0] * uz;
        let bz = tan[0] * uy - tan[1] * ux;
        const bLen = Math.hypot(bx, by, bz) || 1;
        bx /= bLen; by /= bLen; bz /= bLen;
        // n = cross(b, tan)
        const nx = by * tan[2] - bz * tan[1];
        const ny = bz * tan[0] - bx * tan[2];
        const nz = bx * tan[1] - by * tan[0];
        const r = r0 + (r2 - r0) * t;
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
          const lum = Math.max(0, Math.min(1, (nrmX * ldx + nrmY * ldy + nrmZ * ldz) * 0.50 + 0.48));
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

      // Rounded thumb tip cap
      activeMask = tipMaskOut ?? null;
      const tipPts: [number, number][] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        tipPts.push(projWL(p2[0] + Math.cos(a) * r2 * 0.85, p2[1] + Math.sin(a) * r2 * 0.88, p2[2] - r2 * 0.25));
      }
      fillPoly(tipPts, ramp[3], ramp[2]);
      activeMask = null;
    };

    // 7A. Forearm, bronze wrist cuff & outer right palm heel (drawn behind the wrapped fingers)
    const armPalmMask = new Uint8Array(WL_W * WL_H);
    activeMask = armPalmMask;

    // Steep downward-right matte-charcoal suit forearm exiting cleanly through the bottom edge
    drawArmTube(
      { cx: 0.672, cy: -0.562, rx: 0.080, ry: 0.070, z: 0.60 },
      { cx: 0.648, cy: -0.525, rx: 0.060, ry: 0.054, z: 0.78 },
      HAND_RAMP,
      14
    );
    // Ribbed bronze-olive armored wrist cuff
    drawArmTube(
      { cx: 0.648, cy: -0.525, rx: 0.059, ry: 0.053, z: 0.78 },
      { cx: 0.625, cy: -0.495, rx: 0.050, ry: 0.046, z: 0.89 },
      CUFF_RAMP,
      14
    );
    // Dark wrist-seal band separating cuff from glove
    drawArmTube(
      { cx: 0.625, cy: -0.495, rx: 0.051, ry: 0.047, z: 0.888 },
      { cx: 0.621, cy: -0.489, rx: 0.049, ry: 0.045, z: 0.908 },
      ['#0e0e12', '#17161c', '#23222a'],
      12
    );
    for (let ci = 0; ci < 2; ci++) {
      const f = (ci + 1) / 3;
      const cz = 0.885 - f * 0.105;
      const cxC = 0.625 + f * 0.023;
      const cyC = -0.495 - f * 0.030;
      const a = projWL(cxC - 0.034, cyC + 0.018, cz - 0.016);
      const b = projWL(cxC + 0.030, cyC - 0.022, cz - 0.016);
      drawLinePx(a[0], a[1], b[0], b[1], '#1d1812');
    }

    // Gloved palm & hand heel bridging the wrist squarely into the right side of the grip
    drawArmTube(
      { cx: 0.621, cy: -0.489, rx: 0.048, ry: 0.044, z: 0.908 },
      { cx: LX + 0.038, cy: -0.456, rx: 0.036, ry: 0.044, z: 0.990 },
      HAND_RAMP,
      12
    );
    outlineMask(armPalmMask, '#0d1117');

    // 7B. Four generous, curved 3D gloved fingers wrapping tightly around the left & front of the handle
    //     Bottom-to-top (pinky -> index); each wraps past camAng - 1.66 so zero handle pokes out on the left
    const fingerSpecs = [
      { yStart: -0.490, ySlope: -0.010, rWrap: 0.0310, rRad: 0.0115, rY: 0.0128, aStart: camAng - 1.62, aEnd: camAng + 0.42 }, // pinky
      { yStart: -0.464, ySlope: -0.011, rWrap: 0.0325, rRad: 0.0125, rY: 0.0142, aStart: camAng - 1.68, aEnd: camAng + 0.45 }, // ring
      { yStart: -0.437, ySlope: -0.011, rWrap: 0.0332, rRad: 0.0130, rY: 0.0148, aStart: camAng - 1.72, aEnd: camAng + 0.47 }, // middle
      { yStart: -0.410, ySlope: -0.010, rWrap: 0.0325, rRad: 0.0128, rY: 0.0145, aStart: camAng - 1.68, aEnd: camAng + 0.44 }, // index
    ];
    for (const fs of fingerSpecs) {
      const fMask = new Uint8Array(WL_W * WL_H);
      activeMask = fMask;
      drawWrappedFinger(fs.yStart, fs.ySlope, fs.rWrap, fs.rRad, fs.rY, fs.aStart, fs.aEnd);
      outlineMask(fMask, '#0d1117');
    }

    // 7C. Connected gloved thumb & thenar pad curving seamlessly out of the palm over the index/middle tips
    //     Only the upper/outer thumb overlapping the fingers & handle receives a dark contour — zero seam at base!
    const thumbTipMask = new Uint8Array(WL_W * WL_H);
    drawCurveTube(
      [0.614, -0.474, 0.935],
      [0.592, -0.426, 0.968],
      [LX - 0.010, -0.402, LZ - 0.044],
      0.027,
      0.0145,
      10,
      HAND_RAMP,
      thumbTipMask,
      0.34
    );
    outlineMaskExcluding(thumbTipMask, armPalmMask, '#0d1117');
    activeMask = null;

`;
  src = src.slice(0, sIdx) + wrappedHand + src.slice(eIdx);
}

fs.writeFileSync(filePath, src, 'utf8');
console.log('OK: rebuilt wrapped fingers & seamless connected thumb in src/utils/fpsRenderer.ts');
