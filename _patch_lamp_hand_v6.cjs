const fs = require('fs');

const filePath = 'src/utils/fpsRenderer.ts';
let src = fs.readFileSync(filePath, 'utf8');

function replaceExact(name, find, replace) {
  if (!src.includes(find)) {
    throw new Error(`[${filePath}] Anchor not found: ${name}`);
  }
  src = src.replace(find, replace);
}

// 1. Smooth drawVertCyl to 24 segments by default so cylinder rims match the smooth cage & lip arcs
replaceExact(
  'increase drawVertCyl default segments to 24 for clean curved alignment',
  `      ramp: string[],
      segs = 14,
      topCap?: { hex: string; dither?: string }`,
  `      ramp: string[],
      segs = 24,
      topCap?: { hex: string; dither?: string }`
);

// 2. Align battery base, copper collar, bulb & reflector cap cylinders to 24 segments and match lip arc spans
replaceExact(
  'align battery base & copper collar segments and lip arc',
  `    drawVertCyl(LX, LZ, -0.384, -0.324, 0.066, 0.068, STEEL_RAMP, 14, { hex: '#46566a', dither: '#313e4f' });
    // Crisp 1px #0d1117 bottom-lip outline arc across the front underside of the battery housing
    for (let li = 0; li < 12; li++) {
      const a0 = camAng - Math.PI * 0.52 + (li / 12) * Math.PI * 1.04;
      const a1 = camAng - Math.PI * 0.52 + ((li + 1) / 12) * Math.PI * 1.04;
      const p0 = projWL(LX + Math.cos(a0) * 0.0665, -0.384, LZ + Math.sin(a0) * 0.0665);
      const p1 = projWL(LX + Math.cos(a1) * 0.0665, -0.384, LZ + Math.sin(a1) * 0.0665);
      drawLinePx(p0[0], p0[1], p1[0], p1[1], '#0d1117');
      drawLinePx(p0[0], p0[1] + 1, p1[0], p1[1] + 1, '#0d1117');
    }
    drawVertCyl(LX, LZ, -0.326, -0.308, 0.070, 0.068, COPPER_RAMP, 14, { hex: '#bc5f29', dither: '#94431a' });`,
  `    drawVertCyl(LX, LZ, -0.384, -0.324, 0.066, 0.068, STEEL_RAMP, 24, { hex: '#46566a', dither: '#313e4f' });
    // Crisp #0d1117 bottom-lip outline arc matched strictly to the visible front hemisphere of the housing
    for (let li = 0; li < 16; li++) {
      const a0 = camAng - Math.PI * 0.48 + (li / 16) * Math.PI * 0.96;
      const a1 = camAng - Math.PI * 0.48 + ((li + 1) / 16) * Math.PI * 0.96;
      const p0 = projWL(LX + Math.cos(a0) * 0.066, -0.384, LZ + Math.sin(a0) * 0.066);
      const p1 = projWL(LX + Math.cos(a1) * 0.066, -0.384, LZ + Math.sin(a1) * 0.066);
      drawLinePx(p0[0], p0[1], p1[0], p1[1], '#0d1117');
      drawLinePx(p0[0], p0[1] + 1, p1[0], p1[1] + 1, '#0d1117');
    }
    drawVertCyl(LX, LZ, -0.326, -0.308, 0.070, 0.068, COPPER_RAMP, 24, { hex: '#bc5f29', dither: '#94431a' });`
);

replaceExact(
  'align frosted bulb & top reflector cap segments and lip arc',
  `    // 4. FROSTED INDUSTRIAL PHOSPHOR GLASS BULB & INNER ARC FILAMENT
    drawVertCyl(LX, LZ, -0.310, -0.162, 0.054, 0.054, BULB_RAMP, 14);`,
  `    // 4. FROSTED INDUSTRIAL PHOSPHOR GLASS BULB & INNER ARC FILAMENT
    drawVertCyl(LX, LZ, -0.310, -0.162, 0.054, 0.054, BULB_RAMP, 24);`
);

replaceExact(
  'align top reflector cap cylinders and lip arc',
  `    // 6. CAST-STEEL RIBBED TOP REFLECTOR CAP & 3D CARRY BAIL
    drawVertCyl(LX, LZ, -0.166, -0.154, 0.072, 0.070, DARK_STEEL, 14);
    for (let li = 0; li < 12; li++) {
      const a0 = camAng - Math.PI * 0.52 + (li / 12) * Math.PI * 1.04;
      const a1 = camAng - Math.PI * 0.52 + ((li + 1) / 12) * Math.PI * 1.04;
      const p0 = projWL(LX + Math.cos(a0) * 0.0725, -0.166, LZ + Math.sin(a0) * 0.0725);
      const p1 = projWL(LX + Math.cos(a1) * 0.0725, -0.166, LZ + Math.sin(a1) * 0.0725);
      drawLinePx(p0[0], p0[1], p1[0], p1[1], '#0d1117');
    }
    drawVertCyl(LX, LZ, -0.156, -0.122, 0.069, 0.062, STEEL_RAMP, 14, { hex: '#64768c', dither: '#4f6175' });`,
  `    // 6. CAST-STEEL RIBBED TOP REFLECTOR CAP & 3D CARRY BAIL
    drawVertCyl(LX, LZ, -0.166, -0.154, 0.072, 0.070, DARK_STEEL, 24);
    for (let li = 0; li < 16; li++) {
      const a0 = camAng - Math.PI * 0.48 + (li / 16) * Math.PI * 0.96;
      const a1 = camAng - Math.PI * 0.48 + ((li + 1) / 16) * Math.PI * 0.96;
      const p0 = projWL(LX + Math.cos(a0) * 0.072, -0.166, LZ + Math.sin(a0) * 0.072);
      const p1 = projWL(LX + Math.cos(a1) * 0.072, -0.166, LZ + Math.sin(a1) * 0.072);
      drawLinePx(p0[0], p0[1], p1[0], p1[1], '#0d1117');
    }
    drawVertCyl(LX, LZ, -0.156, -0.122, 0.069, 0.062, STEEL_RAMP, 24, { hex: '#64768c', dither: '#4f6175' });`
);

// 3. Thicken lower palm so it doesn't curve upward under the pinky, and thicken/realign the 4 wrapped fingers
replaceExact(
  'fill out lower palm edge and thicken & realign wrapped fingers',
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
    ];`,
  `    // Two-stage thicker gloved hand / metacarpal palm with full lower heel (no upward notch under pinky)
    drawArmTube(
      { cx: 0.633, cy: -0.490, rx: 0.044, ry: 0.043, z: 0.898 },
      { cx: 0.618, cy: -0.490, rx: 0.066, ry: 0.073, z: 0.946 },
      HAND_RAMP,
      14
    );
    drawArmTube(
      { cx: 0.618, cy: -0.490, rx: 0.066, ry: 0.073, z: 0.945 },
      { cx: LX + 0.038, cy: -0.492, rx: 0.058, ry: 0.072, z: 0.992 },
      HAND_RAMP,
      14
    );
    // Crisp dark wrist-flexion crease separating the pinched wrist from the thicker hand
    const wfA = projWL(0.618, -0.456, 0.896);
    const wfB = projWL(0.644, -0.520, 0.896);
    drawLinePx(wfA[0], wfA[1], wfB[0], wfB[1], '#0e0d12');
    // Armored dorsal metacarpal highlight along the upper back of the glove
    const dpA = projWL(0.606, -0.440, 0.958);
    const dpB = projWL(0.624, -0.456, 0.922);
    drawLinePx(dpA[0], dpA[1], dpB[0], dpB[1], '#665f75');

    outlineMaskExcluding(wristHandMask, forearmCuffMask, '#0d1117');

    // 7C. FOUR THICKER WRAPPED FINGERS — raised start (+0.013) & gentler slope (+0.006) so they tilt slightly
    //     downward in perspective while aligning cleanly with the right side of the thicker hand
    const fingerSpecs = [
      { yStart: -0.522, ySlope: 0.006, rWrap: 0.0312, rRad: 0.0132, rY: 0.0130, aStart: camAng - 1.64, aEnd: camAng + 0.45 }, // pinky
      { yStart: -0.493, ySlope: 0.006, rWrap: 0.0326, rRad: 0.0138, rY: 0.0138, aStart: camAng - 1.70, aEnd: camAng + 0.47 }, // ring
      { yStart: -0.464, ySlope: 0.006, rWrap: 0.0334, rRad: 0.0144, rY: 0.0144, aStart: camAng - 1.74, aEnd: camAng + 0.48 }, // middle
      { yStart: -0.435, ySlope: 0.006, rWrap: 0.0326, rRad: 0.0140, rY: 0.0138, aStart: camAng - 1.70, aEnd: camAng + 0.46 }, // index
    ];`
);

fs.writeFileSync(filePath, src, 'utf8');
console.log('OK: aligned lantern curves, filled lower palm & thickened/realigned fingers in src/utils/fpsRenderer.ts');
