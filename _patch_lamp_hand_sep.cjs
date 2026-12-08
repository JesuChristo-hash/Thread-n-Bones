const fs = require('fs');

const filePath = 'src/utils/fpsRenderer.ts';
let src = fs.readFileSync(filePath, 'utf8');

function replaceExact(name, find, replace) {
  if (!src.includes(find)) {
    throw new Error(`[${filePath}] Anchor not found: ${name}`);
  }
  src = src.replace(find, replace);
}

// 1. Add mask tracking to setPx inside buildLamp so hand, fingers & thumb can get crisp internal 1px outlines
replaceExact(
  'add activeMask hook to buildLamp setPx',
  `    const setPx = (x: number, y: number, rgb: [number, number, number]) => {
      const ix = x | 0;
      const iy = y | 0;
      if (ix < 0 || ix >= WL_W || iy < 0 || iy >= WL_H) return;
      const o = (iy * WL_W + ix) << 2;
      buf[o] = rgb[0];
      buf[o + 1] = rgb[1];
      buf[o + 2] = rgb[2];
      buf[o + 3] = 255;
    };`,
  `    let activeMask: Uint8Array | null = null;
    const setPx = (x: number, y: number, rgb: [number, number, number]) => {
      const ix = x | 0;
      const iy = y | 0;
      if (ix < 0 || ix >= WL_W || iy < 0 || iy >= WL_H) return;
      const idx = iy * WL_W + ix;
      const o = idx << 2;
      buf[o] = rgb[0];
      buf[o + 1] = rgb[1];
      buf[o + 2] = rgb[2];
      buf[o + 3] = 255;
      if (activeMask) activeMask[idx] = 1;
    };
    const outlineMask = (mask: Uint8Array, hex = '#0d1117') => {
      const prev = activeMask;
      activeMask = null;
      const rgb = hexRgb(hex);
      for (let y = 1; y < WL_H - 1; y++) {
        for (let x = 1; x < WL_W - 1; x++) {
          const idx = y * WL_W + x;
          if (mask[idx] !== 0) continue;
          if (mask[idx - 1] || mask[idx + 1] || mask[idx - WL_W] || mask[idx + WL_W]) {
            setPx(x, y, rgb);
          }
        }
      }
      activeMask = prev;
    };`
);

// 2. Slim & brighten the machined steel handle + pommel so exposed metal clearly passes through the fist
replaceExact(
  'refine lantern handle proportions & metallic contrast',
  `    // 1. TERMINATED KNURLED HANDLE & POMMEL END-CAP (finishes cleanly below the fist, no endless pole!)
    drawVertCyl(LX, LZ, -0.506, -0.490, 0.036, 0.038, STEEL_RAMP, 12);
    drawVertCyl(LX, LZ, -0.492, -0.376, 0.031, 0.033, DARK_STEEL, 12);`,
  `    // 1. NARROW MACHINED STEEL HANDLE & POMMEL END-CAP (distinct cool metal visibly passing through fist)
    const HANDLE_STEEL = ['#222c3a', '#324154', '#485c73', '#677e96', '#94a9bf'];
    drawVertCyl(LX, LZ, -0.514, -0.495, 0.034, 0.037, HANDLE_STEEL, 12);
    drawVertCyl(LX, LZ, -0.496, -0.376, 0.026, 0.028, HANDLE_STEEL, 12);
    // Subtle dark collar ring right where handle meets battery base & pommel
    drawVertCyl(LX, LZ, -0.388, -0.380, 0.029, 0.030, DARK_STEEL, 12);
    drawVertCyl(LX, LZ, -0.497, -0.491, 0.031, 0.031, DARK_STEEL, 12);`
);

// 3. Replace flat palm cylinder & stretched fingers with sculpted 3D finger capsules + layered contour outlines
{
  const sAnchor = '    // 7. NATURAL GLOVED RIGHT FIST, BRONZE CUFF & STEEP DOWNWARD-RIGHT FOREARM';
  const eAnchor = '    // 8. CRISP 1PX #0d1117 OUTER SILHOUETTE PASS';
  const sIdx = src.indexOf(sAnchor);
  if (sIdx === -1) throw new Error('work-lamp section 7 anchor not found');
  const eIdx = src.indexOf(eAnchor, sIdx);
  if (eIdx === -1) throw new Error('work-lamp section 8 anchor not found');

  const sculptedHand = `    // 7. SCULPTED GLOVED RIGHT HAND, ROUNDED WRAPPED FINGERS, CUFF & STEEP FOREARM
    // Horizontal YZ-swept 3D capsule for fingers & thumb (true cylindrical top-to-bottom shading + rounded tip)
    const drawFingerCapsule = (
      xL: number,
      yL: number,
      zL: number,
      xR: number,
      yR: number,
      zR: number,
      ryL: number,
      ryR: number,
      rz: number,
      ramp: string[]
    ) => {
      const segs = 10;
      const faces: { pts: [number, number][]; depth: number; lum: number }[] = [];
      for (let i = 0; i < segs; i++) {
        // Sweep across front-facing half (-PI/2 bottom -> 0 front -> +PI/2 top)
        const a0 = -Math.PI * 0.55 + (i / segs) * Math.PI * 1.1;
        const a1 = -Math.PI * 0.55 + ((i + 1) / segs) * Math.PI * 1.1;
        const am = (a0 + a1) * 0.5;
        const ny = Math.sin(am);
        const nz = -Math.cos(am); // faces -z (camera)
        const p0 = projWL(xL, yL + Math.sin(a0) * ryL, zL - Math.cos(a0) * rz);
        const p1 = projWL(xR, yR + Math.sin(a0) * ryR, zR - Math.cos(a0) * rz);
        const p2 = projWL(xR, yR + Math.sin(a1) * ryR, zR - Math.cos(a1) * rz);
        const p3 = projWL(xL, yL + Math.sin(a1) * ryL, zL - Math.cos(a1) * rz);
        const lum = Math.max(0, Math.min(1, ny * 0.52 + (-nz) * 0.34 + 0.36));
        faces.push({ pts: [p0, p1, p2, p3], depth: -Math.cos(am), lum });
      }
      faces.sort((u, v) => u.depth - v.depth);
      const maxI = ramp.length - 1;
      for (const f of faces) {
        const scaled = f.lum * maxI;
        const i0 = Math.min(maxI, Math.floor(scaled));
        const i1 = Math.min(maxI, i0 + 1);
        const frac = scaled - i0;
        fillPoly(f.pts, ramp[i0], frac > 0.35 && frac < 0.7 ? ramp[i1] : undefined);
      }
      // Rounded left fingertip pad protruding slightly past the left edge of the metal grip
      const tipPts: [number, number][] = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        tipPts.push(projWL(xL + Math.cos(a) * ryL * 0.95, yL + Math.sin(a) * ryL * 0.96, zL - rz * 0.35));
      }
      fillPoly(tipPts, ramp[2], ramp[3]);
      // Soft top-ridge knuckle highlight
      const hA = projWL(xL + 0.005, yL + ryL * 0.55, zL - rz * 0.85);
      const hB = projWL(xR - 0.004, yR + ryR * 0.55, zR - rz * 0.85);
      drawLinePx(hA[0], hA[1], hB[0], hB[1], ramp[maxI]);
    };

    const HAND_RAMP = ['#141218', '#221f28', '#332f3b', '#464150', '#5e586b'];

    // 7A. Forearm, bronze wrist cuff & dorsal back-of-hand (outlined cleanly against the steel lantern)
    const handBaseMask = new Uint8Array(WL_W * WL_H);
    activeMask = handBaseMask;

    // Steep downward-right matte-charcoal suit forearm exiting through bottom edge
    drawArmTube(
      { cx: 0.595, cy: -0.538, rx: 0.082, ry: 0.072, z: 0.56 },
      { cx: 0.585, cy: -0.494, rx: 0.060, ry: 0.054, z: 0.77 },
      HAND_RAMP,
      14
    );
    // Ribbed bronze-olive armored wrist cuff
    drawArmTube(
      { cx: 0.585, cy: -0.494, rx: 0.059, ry: 0.053, z: 0.77 },
      { cx: 0.578, cy: -0.468, rx: 0.050, ry: 0.046, z: 0.89 },
      CUFF_RAMP,
      14
    );
    // Dark wrist-seal collar separating cuff from glove
    drawArmTube(
      { cx: 0.578, cy: -0.468, rx: 0.051, ry: 0.047, z: 0.888 },
      { cx: 0.577, cy: -0.462, rx: 0.049, ry: 0.045, z: 0.908 },
      ['#0e0e12', '#17161c', '#23222a'],
      12
    );
    for (let ci = 0; ci < 2; ci++) {
      const f = (ci + 1) / 3;
      const cz = 0.885 - f * 0.11;
      const cxC = 0.578 + f * 0.007;
      const cyC = -0.468 - f * 0.026;
      const a = projWL(cxC - 0.036, cyC + 0.018, cz - 0.016);
      const b = projWL(cxC + 0.030, cyC - 0.024, cz - 0.016);
      drawLinePx(a[0], a[1], b[0], b[1], '#1d1812');
    }

    // Gloved dorsal back-of-hand & outer heel (stays cleanly on the RIGHT side of the handle)
    drawArmTube(
      { cx: 0.578, cy: -0.462, rx: 0.047, ry: 0.043, z: 0.908 },
      { cx: LX + 0.035, cy: -0.436, rx: 0.031, ry: 0.036, z: 0.996 },
      HAND_RAMP,
      12
    );
    // Armored knuckle-guard highlight ridge on the back of the glove
    const dA = projWL(LX + 0.038, -0.414, 0.968);
    const dB = projWL(0.580, -0.448, 0.916);
    drawLinePx(dA[0], dA[1], dB[0], dB[1], '#5e586b');

    outlineMask(handBaseMask, '#0d1117');

    // 7B. Four individually outlined, organically staggered gloved fingers wrapping around the steel handle
    //     Drawn bottom-to-top (pinky -> index) so each upper finger cleanly overlaps the one below it
    const fingerSpecs = [
      { yL: -0.462, yR: -0.465, xL: LX - 0.031, xR: LX + 0.033, ryL: 0.0086, ryR: 0.0094 }, // pinky
      { yL: -0.444, yR: -0.447, xL: LX - 0.036, xR: LX + 0.037, ryL: 0.0096, ryR: 0.0104 }, // ring
      { yL: -0.425, yR: -0.428, xL: LX - 0.039, xR: LX + 0.039, ryL: 0.0100, ryR: 0.0108 }, // middle
      { yL: -0.406, yR: -0.409, xL: LX - 0.035, xR: LX + 0.037, ryL: 0.0098, ryR: 0.0106 }, // index
    ];
    for (const fs of fingerSpecs) {
      const fMask = new Uint8Array(WL_W * WL_H);
      activeMask = fMask;
      drawFingerCapsule(fs.xL, fs.yL, LZ - 0.031, fs.xR, fs.yR, LZ - 0.025, fs.ryL, fs.ryR, 0.012, HAND_RAMP);
      outlineMask(fMask, '#0d1117');
    }

    // 7C. Distinct gloved thumb angling up-left over the upper index knuckle & grip neck
    const thumbMask = new Uint8Array(WL_W * WL_H);
    activeMask = thumbMask;
    drawFingerCapsule(
      LX - 0.006,
      -0.394,
      LZ - 0.044,
      LX + 0.045,
      -0.422,
      0.968,
      0.0112,
      0.0155,
      0.014,
      HAND_RAMP
    );
    outlineMask(thumbMask, '#0d1117');
    activeMask = null;

`;
  src = src.slice(0, sIdx) + sculptedHand + src.slice(eIdx);
}

fs.writeFileSync(filePath, src, 'utf8');
console.log('OK: sculpted separated gloved fingers, thumb & steel handle in src/utils/fpsRenderer.ts');
