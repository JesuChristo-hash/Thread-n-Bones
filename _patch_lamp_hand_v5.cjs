const fs = require('fs');

const filePath = 'src/utils/fpsRenderer.ts';
let src = fs.readFileSync(filePath, 'utf8');

function replaceExact(name, find, replace) {
  if (!src.includes(find)) {
    throw new Error(`[${filePath}] Anchor not found: ${name}`);
  }
  src = src.replace(find, replace);
}

// 1. Extend handle slightly to accommodate the wider-spread 4-finger grip while keeping the pommel exposed
replaceExact(
  'extend lantern handle slightly for wider finger spread',
  `    // 1. MACHINED STEEL HANDLE & POMMEL END-CAP (leaves exposed steel neck below housing lip + pommel below pinky)
    const HANDLE_STEEL = ['#222c3a', '#324154', '#485c73', '#677e96', '#94a9bf'];
    drawVertCyl(LX, LZ, -0.580, -0.556, 0.034, 0.037, HANDLE_STEEL, 12);
    drawVertCyl(LX, LZ, -0.558, -0.376, 0.026, 0.028, HANDLE_STEEL, 12);
    // Crisp collar rings at battery neck & pommel junction
    drawVertCyl(LX, LZ, -0.391, -0.382, 0.029, 0.030, DARK_STEEL, 12);
    drawVertCyl(LX, LZ, -0.559, -0.552, 0.031, 0.031, DARK_STEEL, 12);`,
  `    // 1. MACHINED STEEL HANDLE & POMMEL END-CAP (leaves exposed steel neck below lip + pommel below spread fingers)
    const HANDLE_STEEL = ['#222c3a', '#324154', '#485c73', '#677e96', '#94a9bf'];
    drawVertCyl(LX, LZ, -0.604, -0.580, 0.034, 0.037, HANDLE_STEEL, 12);
    drawVertCyl(LX, LZ, -0.582, -0.376, 0.026, 0.028, HANDLE_STEEL, 12);
    // Crisp collar rings at battery neck & pommel junction
    drawVertCyl(LX, LZ, -0.391, -0.382, 0.029, 0.030, DARK_STEEL, 12);
    drawVertCyl(LX, LZ, -0.583, -0.576, 0.031, 0.031, DARK_STEEL, 12);`
);

// 2. Soften mid-finger crease color so the knuckle reads as a bend rather than slicing the finger in two
replaceExact(
  'soften mid-finger PIP joint crease shading',
  `      const cTop = ptOnFinger(0.50, 0.42);
      const cBot = ptOnFinger(0.50, -0.42);
      const pcTop = projWL(cTop[0], cTop[1], cTop[2]);
      const pcBot = projWL(cBot[0], cBot[1], cBot[2]);
      drawLinePx(pcTop[0], pcTop[1], pcBot[0], pcBot[1], '#100e14');`,
  `      const cTop = ptOnFinger(0.48, 0.36);
      const cBot = ptOnFinger(0.48, -0.36);
      const pcTop = projWL(cTop[0], cTop[1], cTop[2]);
      const pcBot = projWL(cBot[0], cBot[1], cBot[2]);
      drawLinePx(pcTop[0], pcTop[1], pcBot[0], pcBot[1], '#1b1822');`
);

// 3. Thicken the gloved hand past the pinched wrist, level & spread the 4 wrapped fingers, and anchor the thumb higher
replaceExact(
  'thicken gloved palm, align & spread fingers, raise thumb origin',
  `    // Two-stage flared gloved hand / metacarpal palm & outer heel widening solidly past the pinched wrist
    drawArmTube(
      { cx: 0.633, cy: -0.486, rx: 0.042, ry: 0.039, z: 0.898 },
      { cx: 0.618, cy: -0.480, rx: 0.057, ry: 0.059, z: 0.946 },
      HAND_RAMP,
      14
    );
    drawArmTube(
      { cx: 0.618, cy: -0.480, rx: 0.057, ry: 0.059, z: 0.945 },
      { cx: LX + 0.038, cy: -0.474, rx: 0.052, ry: 0.058, z: 0.992 },
      HAND_RAMP,
      14
    );
    // Crisp dark wrist-flexion crease separating the pinched wrist from the meatier hand
    const wfA = projWL(0.618, -0.454, 0.896);
    const wfB = projWL(0.644, -0.512, 0.896);
    drawLinePx(wfA[0], wfA[1], wfB[0], wfB[1], '#0e0d12');
    // Armored dorsal metacarpal highlight & subtle shadow crease across the back of the glove
    const dpA = projWL(0.606, -0.444, 0.960);
    const dpB = projWL(0.624, -0.460, 0.922);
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

    // 7D. FULL-LENGTH ARTICULATED GLOVED THUMB — arches off the upper palm, bends at a distinct IP knuckle
    //     and reaches cleanly across the front of the index finger well below the lantern battery lip
    const thumbTipMask = new Uint8Array(WL_W * WL_H);
    const thumbBaseMask = new Uint8Array(WL_W * WL_H);
    drawCurveTube(
      [0.626, -0.478, 0.936],
      [0.584, -0.422, 0.962],
      [LX - 0.042, -0.428, LZ - 0.052],
      0.028,
      0.0135,
      12,
      HAND_RAMP,
      thumbTipMask,
      0.24,
      0.48,
      thumbBaseMask
    );
    // Outlines both top silhouette AND bottom crease across palm web & index finger while leaving the base seamless
    outlineMaskExcluding(thumbTipMask, thumbBaseMask, '#0d1117');
    // Curved thenar-web shadow crease anchoring thumb muscle into the flared palm
    const webA = projWL(0.604, -0.456, 0.956);
    const webB = projWL(0.618, -0.480, 0.942);
    drawLinePx(webA[0], webA[1], webB[0], webB[1], '#0e0d12');`,
  `    // Two-stage thicker gloved hand / metacarpal palm matching the full vertical span of the spread fingers
    drawArmTube(
      { cx: 0.633, cy: -0.488, rx: 0.043, ry: 0.041, z: 0.898 },
      { cx: 0.618, cy: -0.484, rx: 0.064, ry: 0.069, z: 0.946 },
      HAND_RAMP,
      14
    );
    drawArmTube(
      { cx: 0.618, cy: -0.484, rx: 0.064, ry: 0.069, z: 0.945 },
      { cx: LX + 0.040, cy: -0.478, rx: 0.056, ry: 0.068, z: 0.992 },
      HAND_RAMP,
      14
    );
    // Crisp dark wrist-flexion crease separating the pinched wrist from the thicker hand
    const wfA = projWL(0.618, -0.456, 0.896);
    const wfB = projWL(0.644, -0.516, 0.896);
    drawLinePx(wfA[0], wfA[1], wfB[0], wfB[1], '#0e0d12');
    // Armored dorsal metacarpal highlight along the upper back of the glove
    const dpA = projWL(0.606, -0.440, 0.958);
    const dpB = projWL(0.624, -0.456, 0.922);
    drawLinePx(dpA[0], dpA[1], dpB[0], dpB[1], '#665f75');

    outlineMaskExcluding(wristHandMask, forearmCuffMask, '#0d1117');

    // 7C. FOUR SPREAD, PERSPECTIVE-LEVELED WRAPPED FINGERS — positive ySlope (+0.017) cancels perspective drop
    //     so left curl and opposite front knuckles stay horizontally aligned, with natural spread between digits
    const fingerSpecs = [
      { yStart: -0.537, ySlope: 0.017, rWrap: 0.0308, rRad: 0.0110, rY: 0.0108, aStart: camAng - 1.62, aEnd: camAng + 0.44 }, // pinky
      { yStart: -0.508, ySlope: 0.017, rWrap: 0.0322, rRad: 0.0118, rY: 0.0118, aStart: camAng - 1.68, aEnd: camAng + 0.46 }, // ring
      { yStart: -0.478, ySlope: 0.017, rWrap: 0.0330, rRad: 0.0122, rY: 0.0124, aStart: camAng - 1.72, aEnd: camAng + 0.47 }, // middle
      { yStart: -0.448, ySlope: 0.017, rWrap: 0.0322, rRad: 0.0120, rY: 0.0118, aStart: camAng - 1.68, aEnd: camAng + 0.45 }, // index
    ];
    for (const fs of fingerSpecs) {
      const fMask = new Uint8Array(WL_W * WL_H);
      activeMask = fMask;
      drawWrappedFinger(fs.yStart, fs.ySlope, fs.rWrap, fs.rRad, fs.rY, fs.aStart, fs.aEnd);
      outlineMask(fMask, '#0d1117');
    }

    // 7D. FULL-LENGTH ARTICULATED GLOVED THUMB — originates high on the upper radial side of the thicker hand
    //     and crosses horizontally across the index/middle junction without slicing down into the lower palm
    const thumbTipMask = new Uint8Array(WL_W * WL_H);
    const thumbBaseMask = new Uint8Array(WL_W * WL_H);
    drawCurveTube(
      [0.624, -0.448, 0.938],
      [0.588, -0.422, 0.966],
      [LX - 0.036, -0.432, LZ - 0.052],
      0.022,
      0.0132,
      12,
      HAND_RAMP,
      thumbTipMask,
      0.30,
      0.50,
      thumbBaseMask
    );
    outlineMaskExcluding(thumbTipMask, thumbBaseMask, '#0d1117');
    // Subtle upper thumb-web crease seated high on the hand
    const webA = projWL(0.606, -0.444, 0.954);
    const webB = projWL(0.618, -0.462, 0.942);
    drawLinePx(webA[0], webA[1], webB[0], webB[1], '#0e0d12');`
);

fs.writeFileSync(filePath, src, 'utf8');
console.log('OK: leveled & spread wrapped fingers, thickened hand & raised thumb origin in src/utils/fpsRenderer.ts');
