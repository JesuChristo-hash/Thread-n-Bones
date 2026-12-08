const fs = require('fs');

const filePath = 'src/utils/fpsRenderer.ts';
let src = fs.readFileSync(filePath, 'utf8');

function replaceExact(name, find, replace) {
  if (!src.includes(find)) {
    throw new Error(`[${filePath}] Anchor not found: ${name}`);
  }
  src = src.replace(find, replace);
}

// 1. Restore crisp #0d1117 underside lip rim on battery housing + cast shadow ring on handle neck
replaceExact(
  'add crisp dark underside lip rim & neck shadow to battery housing',
  `    // 3. BATTERY BASE HOUSING, COPPER HEATSINK COLLAR & BLINKING STATUS LED
    drawVertCyl(LX, LZ, -0.384, -0.324, 0.066, 0.068, STEEL_RAMP, 14, { hex: '#46566a', dither: '#313e4f' });
    drawVertCyl(LX, LZ, -0.326, -0.308, 0.070, 0.068, COPPER_RAMP, 14, { hex: '#bc5f29', dither: '#94431a' });`,
  `    // 3. BATTERY BASE HOUSING, COPPER HEATSINK COLLAR & BLINKING STATUS LED
    // Ambient-occlusion lip shadow band on the steel handle neck right beneath the overhanging battery housing
    drawVertCyl(LX, LZ, -0.397, -0.382, 0.029, 0.030, ['#0d1117', '#141a22', '#1c2430'], 12);
    drawVertCyl(LX, LZ, -0.384, -0.324, 0.066, 0.068, STEEL_RAMP, 14, { hex: '#46566a', dither: '#313e4f' });
    // Crisp 1px #0d1117 bottom-lip outline arc across the front underside of the battery housing
    for (let li = 0; li < 12; li++) {
      const a0 = camAng - Math.PI * 0.52 + (li / 12) * Math.PI * 1.04;
      const a1 = camAng - Math.PI * 0.52 + ((li + 1) / 12) * Math.PI * 1.04;
      const p0 = projWL(LX + Math.cos(a0) * 0.0665, -0.384, LZ + Math.sin(a0) * 0.0665);
      const p1 = projWL(LX + Math.cos(a1) * 0.0665, -0.384, LZ + Math.sin(a1) * 0.0665);
      drawLinePx(p0[0], p0[1], p1[0], p1[1], '#0d1117');
      drawLinePx(p0[0], p0[1] + 1, p1[0], p1[1] + 1, '#0d1117');
    }
    drawVertCyl(LX, LZ, -0.326, -0.308, 0.070, 0.068, COPPER_RAMP, 14, { hex: '#bc5f29', dither: '#94431a' });`
);

// 2. Add matching crisp underside lip arc on top reflector cap
replaceExact(
  'add crisp dark underside lip arc to top reflector cap',
  `    // 6. CAST-STEEL RIBBED TOP REFLECTOR CAP & 3D CARRY BAIL
    drawVertCyl(LX, LZ, -0.166, -0.154, 0.072, 0.070, DARK_STEEL, 14);`,
  `    // 6. CAST-STEEL RIBBED TOP REFLECTOR CAP & 3D CARRY BAIL
    drawVertCyl(LX, LZ, -0.166, -0.154, 0.072, 0.070, DARK_STEEL, 14);
    for (let li = 0; li < 12; li++) {
      const a0 = camAng - Math.PI * 0.52 + (li / 12) * Math.PI * 1.04;
      const a1 = camAng - Math.PI * 0.52 + ((li + 1) / 12) * Math.PI * 1.04;
      const p0 = projWL(LX + Math.cos(a0) * 0.0725, -0.166, LZ + Math.sin(a0) * 0.0725);
      const p1 = projWL(LX + Math.cos(a1) * 0.0725, -0.166, LZ + Math.sin(a1) * 0.0725);
      drawLinePx(p0[0], p0[1], p1[0], p1[1], '#0d1117');
    }`
);

// 3. Upgrade drawCurveTube to support a baseMaskOut so thumb gets a full underside contour without a seam at its base
replaceExact(
  'add baseMaskOut tracking to drawCurveTube for full thumb contour',
  `      tipMaskOut?: Uint8Array,
      tipMaskStartT = 0.28,
      knuckleT = 0.52
    ) => {`,
  `      tipMaskOut?: Uint8Array,
      tipMaskStartT = 0.22,
      knuckleT = 0.50,
      baseMaskOut?: Uint8Array
    ) => {`
);

replaceExact(
  'record baseMaskOut for proximal thumb join in drawCurveTube',
  `      faces.sort((u, v) => v.depth - u.depth);
      const maxI = ramp.length - 1;
      for (const f of faces) {
        activeMask = f.isTip && tipMaskOut ? tipMaskOut : null;
        const scaled = f.lum * maxI;`,
  `      faces.sort((u, v) => v.depth - u.depth);
      const maxI = ramp.length - 1;
      for (const f of faces) {
        activeMask = f.isTip ? (tipMaskOut ?? null) : (baseMaskOut ?? null);
        const scaled = f.lum * maxI;`
);

// 4. Flare out the gloved hand/palm volume cleanly past the pinched wrist
replaceExact(
  'fatten gloved palm & metacarpal mass past pinched wrist',
  `    // Flared gloved hand / palm heel widening back out after the wrist pinch toward the handle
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
    drawLinePx(dpA[0], dpA[1], dpB[0], dpB[1], '#665f75');`,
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
    drawLinePx(dpA[0], dpA[1], dpB[0], dpB[1], '#665f75');`
);

// 5. Replace stubby thumb with full-length articulated thumb reaching cleanly across the front of the index finger
replaceExact(
  'extend articulated thumb across index finger with full lower contour',
  `    // 7D. ARTICULATED GLOVED THUMB — sprouts cleanly from upper palm (ahead of wrist!), bends at a defined knuckle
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
    drawLinePx(webA[0], webA[1], webB[0], webB[1], '#0e0d12');`,
  `    // 7D. FULL-LENGTH ARTICULATED GLOVED THUMB — arches off the upper palm, bends at a distinct IP knuckle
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
    drawLinePx(webA[0], webA[1], webB[0], webB[1], '#0e0d12');`
);

fs.writeFileSync(filePath, src, 'utf8');
console.log('OK: restored lantern lip outline, flared gloved hand & extended articulated thumb in src/utils/fpsRenderer.ts');
