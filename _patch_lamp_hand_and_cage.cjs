const fs = require('fs');

const filePath = 'src/utils/fpsRenderer.ts';
let src = fs.readFileSync(filePath, 'utf8');

function replaceExact(name, find, replace) {
  if (!src.includes(find)) {
    throw new Error(`[${filePath}] Anchor not found: ${name}`);
  }
  src = src.replace(find, replace);
}

// 1. Rebuild perspective work-lamp with camera-aligned cage, finished pommel handle & chunky gloved fist
{
  const startAnchor = '  // 7. Perspective-Projected Industrial Cage Work-Lamp & Gloved Right Hand (168x148 -> 504x444 @ 3x)';
  const sIdx = src.indexOf(startAnchor);
  if (sIdx === -1) throw new Error('perspective buildLamp start anchor not found');

  const fnStart = src.indexOf('const buildLamp', sIdx);
  if (fnStart === -1) throw new Error('const buildLamp not found');
  const openBrace = src.indexOf('{', fnStart);
  let depth = 0;
  let i = openBrace;
  for (; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') {
      depth--;
      if (depth === 0) break;
    }
  }
  let endIdx = i + 1;
  if (src[endIdx] === ';') endIdx++;
  while (src[endIdx] === '\r' || src[endIdx] === '\n') endIdx++;

  const rebuiltLamp = `  // 7. Perspective-Projected Industrial Cage Work-Lamp & Gloved Right Fist (180x156 -> 540x468 @ 3x)
  // Camera-aligned wire cage (no stacked side struts), terminated pommel handle & solid Arc-Lance-matched glove
  const WL_W = 180;
  const WL_H = 156;
  const WL_VPX = -62;
  const WL_VPY = -4;
  const WL_FOCAL = 220;
  const projWL = (x: number, y: number, z: number): [number, number] => [
    WL_VPX + (x / z) * WL_FOCAL,
    WL_VPY - (y / z) * WL_FOCAL,
  ];
  const WL_LX = 0.56;
  const WL_LZ = 1.04;
  const workLampMeta = {
    bulb: projWL(WL_LX, -0.236, WL_LZ) as [number, number],
    led: projWL(WL_LX - 0.022, -0.348, WL_LZ - 0.062) as [number, number],
  };

  const buildLamp = (ledOn: boolean): HTMLCanvasElement => {
    const c = makeCanvas(WL_W, WL_H);
    const g = c.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    const img = g.createImageData(WL_W, WL_H);
    const buf = img.data;

    const hexRgb = (hex: string): [number, number, number] => {
      const v = parseInt(hex.slice(1), 16);
      return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
    };
    const setPx = (x: number, y: number, rgb: [number, number, number]) => {
      const ix = x | 0;
      const iy = y | 0;
      if (ix < 0 || ix >= WL_W || iy < 0 || iy >= WL_H) return;
      const o = (iy * WL_W + ix) << 2;
      buf[o] = rgb[0];
      buf[o + 1] = rgb[1];
      buf[o + 2] = rgb[2];
      buf[o + 3] = 255;
    };
    const drawLinePx = (x0: number, y0: number, x1: number, y1: number, hex: string) => {
      const rgb = hexRgb(hex);
      let ix0 = Math.round(x0);
      let iy0 = Math.round(y0);
      const ix1 = Math.round(x1);
      const iy1 = Math.round(y1);
      const dx = Math.abs(ix1 - ix0);
      const dy = Math.abs(iy1 - iy0);
      const sx = ix0 < ix1 ? 1 : -1;
      const sy = iy0 < iy1 ? 1 : -1;
      let err = dx - dy;
      for (let guard = 0; guard < 500; guard++) {
        setPx(ix0, iy0, rgb);
        if (ix0 === ix1 && iy0 === iy1) break;
        const e2 = err * 2;
        if (e2 > -dy) {
          err -= dy;
          ix0 += sx;
        }
        if (e2 < dx) {
          err += dx;
          iy0 += sy;
        }
      }
    };
    const fillPoly = (pts: [number, number][], hex: string, ditherHex?: string, outlineHex?: string) => {
      if (pts.length < 3) return;
      const rgb = hexRgb(hex);
      const dRgb = ditherHex ? hexRgb(ditherHex) : null;
      let minY = WL_H;
      let maxY = 0;
      for (const [, py] of pts) {
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
      const yStart = Math.max(0, Math.floor(minY));
      const yEnd = Math.min(WL_H - 1, Math.ceil(maxY));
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
          const xEnd = Math.min(WL_W - 1, Math.floor(xs[k + 1] - 0.5));
          for (let x = xStart; x <= xEnd; x++) {
            const useD = dRgb && ((x & 1) ^ (y & 1)) === 0;
            setPx(x, y, useD ? dRgb! : rgb);
          }
        }
      }
      if (outlineHex) {
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % pts.length];
          drawLinePx(a[0], a[1], b[0], b[1], outlineHex);
        }
      }
    };

    const drawVertCyl = (
      cx: number,
      cz: number,
      yBot: number,
      yTop: number,
      rxBot: number,
      rxTop: number,
      ramp: string[],
      segs = 14,
      topCap?: { hex: string; dither?: string }
    ) => {
      const lx = -0.45;
      const lz = -0.65;
      const faces: { pts: [number, number][]; depth: number; lum: number }[] = [];
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const am = (a0 + a1) * 0.5;
        const nx = Math.cos(am);
        const nz = Math.sin(am);
        const rMid = (rxBot + rxTop) * 0.5;
        const mx = cx + nx * rMid;
        const mz = cz + nz * rMid;
        if (nx * -mx + nz * -mz < -0.06) continue;

        const p0 = projWL(cx + Math.cos(a0) * rxBot, yBot, cz + Math.sin(a0) * rxBot);
        const p1 = projWL(cx + Math.cos(a1) * rxBot, yBot, cz + Math.sin(a1) * rxBot);
        const p2 = projWL(cx + Math.cos(a1) * rxTop, yTop, cz + Math.sin(a1) * rxTop);
        const p3 = projWL(cx + Math.cos(a0) * rxTop, yTop, cz + Math.sin(a0) * rxTop);
        const lum = Math.max(0, Math.min(1, (nx * lx + nz * lz) * 0.52 + 0.52));
        faces.push({ pts: [p0, p1, p2, p3], depth: mx * mx + mz * mz, lum });
      }
      faces.sort((u, v) => v.depth - u.depth);
      const maxI = ramp.length - 1;
      for (const f of faces) {
        const scaled = f.lum * maxI;
        const i0 = Math.min(maxI, Math.floor(scaled));
        const i1 = Math.min(maxI, i0 + 1);
        const frac = scaled - i0;
        fillPoly(f.pts, ramp[i0], frac > 0.32 && frac < 0.72 ? ramp[i1] : undefined);
      }
      if (topCap) {
        const capPts: [number, number][] = [];
        for (let i = 0; i < segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          capPts.push(projWL(cx + Math.cos(a) * rxTop, yTop, cz + Math.sin(a) * rxTop));
        }
        fillPoly(capPts, topCap.hex, topCap.dither);
      }
    };

    const drawArmTube = (
      a: { cx: number; cy: number; rx: number; ry: number; z: number },
      b: { cx: number; cy: number; rx: number; ry: number; z: number },
      ramp: string[],
      segs = 12
    ) => {
      const lx = -0.36;
      const ly = 0.86;
      const faces: { pts: [number, number][]; depth: number; lum: number }[] = [];
      for (let i = 0; i < segs; i++) {
        const t0 = (i / segs) * Math.PI * 2;
        const t1 = ((i + 1) / segs) * Math.PI * 2;
        const tm = (t0 + t1) * 0.5;
        const nx = Math.cos(tm);
        const ny = Math.sin(tm);
        const mx = (a.cx + b.cx) * 0.5 + nx * (a.rx + b.rx) * 0.5;
        const my = (a.cy + b.cy) * 0.5 + ny * (a.ry + b.ry) * 0.5;
        const mz = (a.z + b.z) * 0.5;
        if (nx * -mx + ny * -my < -0.06) continue;
        const p0 = projWL(a.cx + Math.cos(t0) * a.rx, a.cy + Math.sin(t0) * a.ry, a.z);
        const p1 = projWL(a.cx + Math.cos(t1) * a.rx, a.cy + Math.sin(t1) * a.ry, a.z);
        const p2 = projWL(b.cx + Math.cos(t1) * b.rx, b.cy + Math.sin(t1) * b.ry, b.z);
        const p3 = projWL(b.cx + Math.cos(t0) * b.rx, b.cy + Math.sin(t0) * b.ry, b.z);
        const lum = Math.max(0, Math.min(1, (nx * lx + ny * ly) * 0.52 + 0.52));
        faces.push({ pts: [p0, p1, p2, p3], depth: mx * mx + my * my + mz * mz, lum });
      }
      faces.sort((u, v) => v.depth - u.depth);
      const maxI = ramp.length - 1;
      for (const f of faces) {
        const scaled = f.lum * maxI;
        const i0 = Math.min(maxI, Math.floor(scaled));
        const i1 = Math.min(maxI, i0 + 1);
        const frac = scaled - i0;
        fillPoly(f.pts, ramp[i0], frac > 0.32 && frac < 0.72 ? ramp[i1] : undefined);
      }
    };

    const drawCageRingArc = (
      cx: number,
      cz: number,
      y: number,
      r: number,
      thickY: number,
      aStart: number,
      aEnd: number,
      steps: number,
      hex: string,
      hiHex?: string
    ) => {
      for (let i = 0; i < steps; i++) {
        const a0 = aStart + ((aEnd - aStart) * i) / steps;
        const a1 = aStart + ((aEnd - aStart) * (i + 1)) / steps;
        const p0 = projWL(cx + Math.cos(a0) * r, y - thickY, cz + Math.sin(a0) * r);
        const p1 = projWL(cx + Math.cos(a1) * r, y - thickY, cz + Math.sin(a1) * r);
        const p2 = projWL(cx + Math.cos(a1) * r, y + thickY, cz + Math.sin(a1) * r);
        const p3 = projWL(cx + Math.cos(a0) * r, y + thickY, cz + Math.sin(a0) * r);
        fillPoly([p0, p1, p2, p3], hex, hiHex);
      }
    };

    const drawCageStrut = (
      cx: number,
      cz: number,
      yBot: number,
      yTop: number,
      r: number,
      angle: number,
      halfArc: number,
      hex: string,
      hiHex?: string
    ) => {
      const a0 = angle - halfArc;
      const a1 = angle + halfArc;
      const p0 = projWL(cx + Math.cos(a0) * r, yBot, cz + Math.sin(a0) * r);
      const p1 = projWL(cx + Math.cos(a1) * r, yBot, cz + Math.sin(a1) * r);
      const p2 = projWL(cx + Math.cos(a1) * r, yTop, cz + Math.sin(a1) * r);
      const p3 = projWL(cx + Math.cos(a0) * r, yTop, cz + Math.sin(a0) * r);
      fillPoly([p0, p1, p2, p3], hex, hiHex);
    };

    const STEEL_RAMP = ['#141a22', '#202936', '#313e4f', '#46566a', '#64768c', '#8fa2b8'];
    const DARK_STEEL = ['#10151c', '#1a222d', '#283342', '#394759', '#526378'];
    const COPPER_RAMP = ['#471d0b', '#6d2f12', '#94431a', '#bc5f29', '#dc8243', '#f2b179'];
    const GLOVE_RAMP = ['#141418', '#1f1e24', '#2c2b33', '#3d3b46', '#514e5c'];
    const CUFF_RAMP = ['#24201a', '#3d3428', '#5c4b36', '#7d6444', '#a18258'];
    const BULB_RAMP = ['#5b82ab', '#7da8d4', '#a8cef0', '#d6ecff', '#f2f9ff'];

    const LX = WL_LX;
    const LZ = WL_LZ;
    // Exact azimuth from lantern center toward camera at origin so front/rear cage halves split cleanly
    const camAng = Math.atan2(-LZ, -LX);
    const CAGE_R = 0.062;

    // 1. TERMINATED KNURLED HANDLE & POMMEL END-CAP (finishes cleanly below the fist, no endless pole!)
    drawVertCyl(LX, LZ, -0.506, -0.490, 0.036, 0.038, STEEL_RAMP, 12);
    drawVertCyl(LX, LZ, -0.492, -0.376, 0.031, 0.033, DARK_STEEL, 12);

    // 2. REAR WIRE CAGE HALF (strictly behind the frosted bulb relative to camAng)
    drawCageRingArc(LX, LZ, -0.205, CAGE_R, 0.0045, camAng + Math.PI * 0.5, camAng + Math.PI * 1.5, 8, '#1b2430');
    drawCageRingArc(LX, LZ, -0.266, CAGE_R, 0.0045, camAng + Math.PI * 0.5, camAng + Math.PI * 1.5, 8, '#1b2430');

    // 3. BATTERY BASE HOUSING, COPPER HEATSINK COLLAR & BLINKING STATUS LED
    drawVertCyl(LX, LZ, -0.384, -0.324, 0.066, 0.068, STEEL_RAMP, 14, { hex: '#46566a', dither: '#313e4f' });
    drawVertCyl(LX, LZ, -0.326, -0.308, 0.070, 0.068, COPPER_RAMP, 14, { hex: '#bc5f29', dither: '#94431a' });
    const [lu, lv] = workLampMeta.led;
    const ixL = Math.round(lu);
    const iyL = Math.round(lv);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) setPx(ixL + dx, iyL + dy, hexRgb('#0c1016'));
    }
    const ledCol = hexRgb(ledOn ? '#ef4444' : '#521518');
    const ledHi = hexRgb(ledOn ? '#fecaca' : '#7f1d1d');
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) setPx(ixL + dx, iyL + dy, ledCol);
    }
    setPx(ixL, iyL, ledHi);

    // 4. FROSTED INDUSTRIAL PHOSPHOR GLASS BULB & INNER ARC FILAMENT
    drawVertCyl(LX, LZ, -0.310, -0.162, 0.054, 0.054, BULB_RAMP, 14);
    const fx = Math.cos(camAng);
    const fz = Math.sin(camAng);
    const rx = -fz;
    const rz = fx;
    fillPoly(
      [
        projWL(LX + fx * 0.044 - rx * 0.020, -0.292, LZ + fz * 0.044 - rz * 0.020),
        projWL(LX + fx * 0.044 + rx * 0.020, -0.292, LZ + fz * 0.044 + rz * 0.020),
        projWL(LX + fx * 0.044 + rx * 0.020, -0.180, LZ + fz * 0.044 + rz * 0.020),
        projWL(LX + fx * 0.044 - rx * 0.020, -0.180, LZ + fz * 0.044 - rz * 0.020),
      ],
      '#e6f4ff',
      '#ffffff'
    );
    fillPoly(
      [
        projWL(LX + fx * 0.048 - rx * 0.010, -0.280, LZ + fz * 0.048 - rz * 0.010),
        projWL(LX + fx * 0.048 + rx * 0.010, -0.280, LZ + fz * 0.048 + rz * 0.010),
        projWL(LX + fx * 0.048 + rx * 0.010, -0.194, LZ + fz * 0.048 + rz * 0.010),
        projWL(LX + fx * 0.048 - rx * 0.010, -0.194, LZ + fz * 0.048 - rz * 0.010),
      ],
      '#ffffff'
    );

    // 5. FRONT WIRE GUARD CAGE (symmetrical around camAng — zero stacked black bar on the left!)
    drawCageRingArc(LX, LZ, -0.205, CAGE_R, 0.0052, camAng - Math.PI * 0.49, camAng + Math.PI * 0.49, 10, '#222c38', '#364556');
    drawCageRingArc(LX, LZ, -0.266, CAGE_R, 0.0052, camAng - Math.PI * 0.49, camAng + Math.PI * 0.49, 10, '#222c38', '#364556');
    // Left-edge, two front-framing, and right-edge guard struts hugging the glass cleanly
    drawCageStrut(LX, LZ, -0.314, -0.158, CAGE_R, camAng - 1.32, 0.065, '#1e2733', '#313e4f');
    drawCageStrut(LX, LZ, -0.314, -0.158, CAGE_R, camAng - 0.42, 0.070, '#222c38', '#394759');
    drawCageStrut(LX, LZ, -0.314, -0.158, CAGE_R, camAng + 0.42, 0.070, '#1e2733', '#313e4f');
    drawCageStrut(LX, LZ, -0.314, -0.158, CAGE_R, camAng + 1.32, 0.065, '#1a222d', '#2b3748');

    // 6. CAST-STEEL RIBBED TOP REFLECTOR CAP & 3D CARRY BAIL
    drawVertCyl(LX, LZ, -0.166, -0.154, 0.072, 0.070, DARK_STEEL, 14);
    drawVertCyl(LX, LZ, -0.156, -0.122, 0.069, 0.062, STEEL_RAMP, 14, { hex: '#64768c', dither: '#4f6175' });
    drawVertCyl(LX, LZ, -0.122, -0.111, 0.044, 0.040, DARK_STEEL, 12, { hex: '#526378', dither: '#394759' });
    const bailPts: [number, number][] = [];
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI - (i / 8) * Math.PI;
      bailPts.push(projWL(LX + Math.cos(a) * 0.039, -0.116 + Math.sin(a) * 0.042, LZ));
    }
    for (let i = 0; i < bailPts.length - 1; i++) {
      const [x0, y0] = bailPts[i];
      const [x1, y1] = bailPts[i + 1];
      drawLinePx(x0, y0, x1, y1, '#64768c');
      drawLinePx(x0, y0 + 1, x1, y1 + 1, '#313e4f');
      drawLinePx(x0, y0 - 1, x1, y1 - 1, '#8fa2b8');
    }

    // 7. SOLID GLOVED RIGHT FIST, COMPACT BRONZE CUFF & HEAVY CHARCOAL SUIT FOREARM
    // Inner closed-fist palm wrap completely enclosing the handle (zero pole gaps between fingers)
    drawVertCyl(LX + 0.004, LZ - 0.006, -0.478, -0.394, 0.043, 0.044, GLOVE_RAMP, 12);

    // Four thick, tightly-packed gloved fingers curling around the front of the grip
    for (let fi = 0; fi < 4; fi++) {
      const fy = -0.405 - fi * 0.021;
      const tipX = LX - 0.034 + fi * 0.003;
      const knuckX = LX + 0.044 - fi * 0.002;
      drawArmTube(
        { cx: tipX, cy: fy, rx: 0.015, ry: 0.013, z: LZ - 0.034 },
        { cx: knuckX, cy: fy - 0.004, rx: 0.018, ry: 0.014, z: LZ - 0.026 },
        GLOVE_RAMP,
        8
      );
      // Crisp dark leather crease separating each finger
      if (fi < 3) {
        const cA = projWL(tipX + 0.002, fy - 0.010, LZ - 0.046);
        const cB = projWL(knuckX - 0.002, fy - 0.013, LZ - 0.038);
        drawLinePx(cA[0], cA[1], cB[0], cB[1], '#0d0d11');
      }
    }

    // Chunky gloved back-of-hand & armored knuckle bridge connecting fingers to wrist
    drawArmTube(
      { cx: LX + 0.036, cy: -0.436, rx: 0.040, ry: 0.042, z: 1.01 },
      { cx: 0.658, cy: -0.460, rx: 0.046, ry: 0.042, z: 0.95 },
      GLOVE_RAMP,
      12
    );
    // Gloved thumb curving naturally over the top of the index finger onto the upper collar neck
    drawArmTube(
      { cx: LX + 0.048, cy: -0.422, rx: 0.019, ry: 0.017, z: 0.98 },
      { cx: LX - 0.006, cy: -0.386, rx: 0.015, ry: 0.014, z: 1.00 },
      GLOVE_RAMP,
      10
    );

    // Compact ribbed bronze-olive armored wrist cuff (matches Arc-Lance left cuff)
    drawArmTube(
      { cx: 0.658, cy: -0.460, rx: 0.048, ry: 0.043, z: 0.95 },
      { cx: 0.706, cy: -0.478, rx: 0.052, ry: 0.046, z: 0.89 },
      CUFF_RAMP,
      12
    );
    for (let ci = 0; ci < 3; ci++) {
      const f = (ci + 1) / 4;
      const cz = 0.95 - f * 0.06;
      const cxC = 0.658 + f * 0.048;
      const cyC = -0.460 - f * 0.018;
      const a = projWL(cxC - 0.024, cyC + 0.028, cz - 0.018);
      const b = projWL(cxC + 0.026, cyC - 0.018, cz - 0.018);
      drawLinePx(a[0], a[1], b[0], b[1], '#1a1611');
    }

    // Heavy matte-charcoal suit forearm clearly visible behind cuff and sweeping off bottom-right
    drawArmTube(
      { cx: 0.704, cy: -0.477, rx: 0.053, ry: 0.047, z: 0.892 },
      { cx: 0.880, cy: -0.535, rx: 0.074, ry: 0.064, z: 0.64 },
      GLOVE_RAMP,
      12
    );
    // Solid bottom-right corner anchor fill so sway/landing never exposes a right or bottom seam
    fillPoly(
      [
        projWL(0.735, -0.450, 0.84),
        [WL_W, 114],
        [WL_W, WL_H],
        [124, WL_H],
        projWL(0.700, -0.525, 0.86),
      ],
      '#1a191f',
      '#24232b'
    );

    // 8. CRISP 1PX #0d1117 OUTER SILHOUETTE PASS
    const alphaCopy = new Uint8Array(WL_W * WL_H);
    for (let i = 0; i < WL_W * WL_H; i++) alphaCopy[i] = buf[(i << 2) + 3];
    const outRgb = hexRgb('#0d1117');
    for (let y = 1; y < WL_H - 1; y++) {
      for (let x = 1; x < WL_W - 1; x++) {
        const idx = y * WL_W + x;
        if (alphaCopy[idx] !== 0) continue;
        if (
          alphaCopy[idx - 1] ||
          alphaCopy[idx + 1] ||
          alphaCopy[idx - WL_W] ||
          alphaCopy[idx + WL_W]
        ) {
          setPx(x, y, outRgb);
        }
      }
    }

    g.putImageData(img, 0, 0);
    return c;
  };

`;

  src = src.slice(0, sIdx) + rebuiltLamp + src.slice(endIdx);
}

// 2. Update Pass 4B work-lamp rest anchor for the new 180x156 canvas so cuff, fist & pommel sit cleanly in view
replaceExact(
  'adjust Pass 4B work-lamp rest anchor for 180x156 sprite',
  `      // Grounded past right (1352) and bottom (812) viewport edges so forearm sleeve never clips
      const restLeft = cam.isTouch ? 776 : 848;
      const rawLeft =
        restLeft +
        Math.max(-34, Math.min(34, state.lanternLagX * 0.9)) +
        strideX;
      const rawTop =
        368 +
        Math.max(-22, Math.min(34, state.lanternLagY * 0.82)) +
        strideY +
        landDip;`,
  `      // Grounded past right (1364) and bottom (810) viewport edges so forearm sleeve never clips
      const restLeft = cam.isTouch ? 756 : 824;
      const rawLeft =
        restLeft +
        Math.max(-34, Math.min(34, state.lanternLagX * 0.9)) +
        strideX;
      const rawTop =
        342 +
        Math.max(-22, Math.min(34, state.lanternLagY * 0.82)) +
        strideY +
        landDip;`
);

fs.writeFileSync(filePath, src, 'utf8');
console.log('OK: fixed work-lamp cage alignment & gloved fist in src/utils/fpsRenderer.ts');
