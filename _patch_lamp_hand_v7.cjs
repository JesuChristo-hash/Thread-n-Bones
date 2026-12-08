const fs = require('fs');

const filePath = 'src/utils/fpsRenderer.ts';
let src = fs.readFileSync(filePath, 'utf8');

function replaceExact(name, find, replace) {
  if (!src.includes(find)) {
    throw new Error(`[${filePath}] Anchor not found: ${name}`);
  }
  src = src.replace(find, replace);
}

replaceExact(
  'raise palm to pinky level and layer lower steel handle in front of palm',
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

    // 7C. FOUR THICKER WRAPPED FINGERS — raised start (+0.013) & gentler slope (+0.006) so they tilt slightly`,
  `    // Two-stage gloved hand / metacarpal palm raised cleanly to pinky level (no sagging below grip)
    drawArmTube(
      { cx: 0.633, cy: -0.482, rx: 0.044, ry: 0.042, z: 0.898 },
      { cx: 0.619, cy: -0.478, rx: 0.062, ry: 0.063, z: 0.946 },
      HAND_RAMP,
      14
    );
    drawArmTube(
      { cx: 0.619, cy: -0.478, rx: 0.062, ry: 0.063, z: 0.945 },
      { cx: LX + 0.046, cy: -0.476, rx: 0.048, ry: 0.059, z: 1.004 },
      HAND_RAMP,
      14
    );
    // Crisp dark wrist-flexion crease separating the pinched wrist from the hand
    const wfA = projWL(0.618, -0.448, 0.896);
    const wfB = projWL(0.644, -0.510, 0.896);
    drawLinePx(wfA[0], wfA[1], wfB[0], wfB[1], '#0e0d12');
    // Armored dorsal metacarpal highlight along the upper back of the glove
    const dpA = projWL(0.606, -0.436, 0.958);
    const dpB = projWL(0.624, -0.452, 0.922);
    drawLinePx(dpA[0], dpA[1], dpB[0], dpB[1], '#665f75');

    outlineMaskExcluding(wristHandMask, forearmCuffMask, '#0d1117');

    // 7B-2. Re-layer lower steel handle & pommel IN FRONT of the palm/heel (and behind the wrapped fingers)
    const lowerHandleMask = new Uint8Array(WL_W * WL_H);
    activeMask = lowerHandleMask;
    drawVertCyl(LX, LZ, -0.604, -0.580, 0.034, 0.037, HANDLE_STEEL, 16);
    drawVertCyl(LX, LZ, -0.582, -0.445, 0.026, 0.028, HANDLE_STEEL, 16);
    drawVertCyl(LX, LZ, -0.583, -0.576, 0.031, 0.031, DARK_STEEL, 16);
    outlineMask(lowerHandleMask, '#0d1117');

    // 7C. FOUR THICKER WRAPPED FINGERS — raised start (+0.013) & gentler slope (+0.006) so they tilt slightly`
);

fs.writeFileSync(filePath, src, 'utf8');
console.log('OK: raised palm & layered steel handle in front of palm in src/utils/fpsRenderer.ts');
