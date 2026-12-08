const fs = require('fs');

const filePath = 'src/utils/fpsRenderer.ts';
let src = fs.readFileSync(filePath, 'utf8');

function replaceExact(name, find, replace) {
  if (!src.includes(find)) {
    throw new Error(`[${filePath}] Anchor not found: ${name}`);
  }
  src = src.replace(find, replace);
}

// 1. Add workLampMeta to MegaPixelSpriteBank interface
replaceExact(
  'MegaPixelSpriteBank add workLampMeta',
  `  workLampOn: HTMLCanvasElement;
  workLampDim: HTMLCanvasElement;`,
  `  workLampOn: HTMLCanvasElement;
  workLampDim: HTMLCanvasElement;
  workLampMeta: {
    bulb: [number, number];
    led: [number, number];
  };`
);

// 2. Replace old flat 88x96 buildLamp with 1-point perspective 168x148 buildLamp + workLampMeta
{
  const startAnchor = '  // 7. Foreground Anchored Gloved Hand & Industrial Cage Work-Lamp (88x96)';
  const sIdx = src.indexOf(startAnchor);
  if (sIdx === -1) throw new Error('buildLamp start anchor not found');
  const fnStart = src.indexOf("const buildLamp", sIdx);
  if (fnStart === -1) throw new Error("const buildLamp not found");
  const openBrace = src.indexOf("{", fnStart);
  let depth = 0, i = openBrace;
  for (; i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}") { depth--; if (depth === 0) break; }
  }
  let returnIdx = i + 1;
  if (src[returnIdx] === ";") returnIdx++;
  while (src[returnIdx] === "\r" || src[returnIdx] === "\n") returnIdx++;

  const newBuildLamp = `  // 7. Perspective-Projected Industrial Cage Work-Lamp & Gloved Right Hand (168x148 -> 504x444 @ 3x)
  // Matches the Arc-Lance 1-point vanishing point, suit materials, copper collar & crisp 1px silhouette
  const WL_W = 168;
  const WL_H = 148;
  const WL_VPX = -69;
  const WL_VPY = -3;
  const WL_FOCAL = 225;
  const projWL = (x: number, y: number, z: number): [number, number] => [
    WL_VPX + (x / z) * WL_FOCAL,
    WL_VPY - (y / z) * WL_FOCAL,
  ];
  const workLampMeta = {
    bulb: projWL(0.64, -0.26, 1.05) as [number, number],
    led: projWL(0.618, -0.376, 0.99) as [number, number],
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

    // Vertical 3D cylinder (for lantern body, frosted bulb, collars & handle)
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

    // Axial 3D tube (for organic forearm, bronze-olive wrist cuff, fingers & handle bars)
    const drawArmTube = (
      a: { cx: number; cy: number; rx: number; ry: number; z: number },
      b: { cx: number; cy: number; rx: number; ry: number; z: number },
      ramp: string[],
      segs = 12
    ) => {
      const lx = -0.38;
      const ly = 0.85;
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

    // Draw a 3D horizontal arc segment of a wire cage ring (front or rear half)
    const drawCageRingHalf = (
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

    // Draw a vertical iron cage strut at azimuth angle a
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
    const GLOVE_RAMP = ['#101013', '#19181c', '#252429', '#343239', '#46434c'];
    const CUFF_RAMP = ['#24201a', '#3d3428', '#5c4b36', '#7d6444', '#a18258'];
    const BULB_RAMP = ['#5b82ab', '#7da8d4', '#a8cef0', '#d6ecff', '#f2f9ff'];

    const LX = 0.64;
    const LZ = 1.05;

    // 1. REAR WIRE CAGE HALF (drawn strictly behind the frosted bulb)
    drawCageRingHalf(LX, LZ, -0.228, 0.072, 0.0055, 0.05, Math.PI - 0.05, 8, '#141a22');
    drawCageRingHalf(LX, LZ, -0.294, 0.072, 0.0055, 0.05, Math.PI - 0.05, 8, '#141a22');
    drawCageStrut(LX, LZ, -0.340, -0.180, 0.071, Math.PI * 0.32, 0.08, '#141a22');
    drawCageStrut(LX, LZ, -0.340, -0.180, 0.071, Math.PI * 0.74, 0.08, '#141a22');

    // 2. LOWER KNURLED HANDLE & HEAVY BASE HOUSING
    drawVertCyl(LX, LZ, -0.555, -0.408, 0.033, 0.035, DARK_STEEL, 12);
    // Machined battery base & copper heatsink ring
    drawVertCyl(LX, LZ, -0.415, -0.352, 0.068, 0.070, STEEL_RAMP, 14, { hex: '#46566a', dither: '#313e4f' });
    drawVertCyl(LX, LZ, -0.354, -0.336, 0.073, 0.071, COPPER_RAMP, 14, { hex: '#bc5f29', dither: '#94431a' });
    // Recessed power LED bezel + blinking red status diode on front-left of battery collar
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

    // 3. FROSTED INDUSTRIAL PHOSPHOR GLASS BULB + INNER HOT FILAMENT CORE
    drawVertCyl(LX, LZ, -0.338, -0.180, 0.056, 0.056, BULB_RAMP, 14);
    // Bright central arc filament column inside the frosted glass
    fillPoly(
      [
        projWL(LX - 0.022, -0.320, LZ - 0.042),
        projWL(LX + 0.020, -0.320, LZ - 0.042),
        projWL(LX + 0.020, -0.198, LZ - 0.042),
        projWL(LX - 0.022, -0.198, LZ - 0.042),
      ],
      '#e6f4ff',
      '#ffffff'
    );
    fillPoly(
      [
        projWL(LX - 0.011, -0.305, LZ - 0.046),
        projWL(LX + 0.010, -0.305, LZ - 0.046),
        projWL(LX + 0.010, -0.214, LZ - 0.046),
        projWL(LX - 0.011, -0.214, LZ - 0.046),
      ],
      '#ffffff'
    );

    // 4. FRONT WIRE GUARD CAGE (wraps in front of the bulb for genuine 3D depth)
    drawCageRingHalf(LX, LZ, -0.228, 0.072, 0.006, -Math.PI + 0.04, -0.04, 10, '#18202a', '#2b3748');
    drawCageRingHalf(LX, LZ, -0.294, 0.072, 0.006, -Math.PI + 0.04, -0.04, 10, '#18202a', '#2b3748');
    drawCageStrut(LX, LZ, -0.344, -0.176, 0.072, -Math.PI * 0.84, 0.085, '#1b2430', '#313e4f');
    drawCageStrut(LX, LZ, -0.344, -0.176, 0.072, -Math.PI * 0.50, 0.085, '#161d27', '#283342');
    drawCageStrut(LX, LZ, -0.344, -0.176, 0.072, -Math.PI * 0.16, 0.085, '#121820', '#202936');

    // 5. CAST-STEEL RIBBED TOP REFLECTOR CAP & 3D CARRY BAIL
    drawVertCyl(LX, LZ, -0.184, -0.172, 0.078, 0.075, DARK_STEEL, 14);
    drawVertCyl(LX, LZ, -0.174, -0.138, 0.074, 0.066, STEEL_RAMP, 14, { hex: '#64768c', dither: '#4f6175' });
    drawVertCyl(LX, LZ, -0.138, -0.126, 0.048, 0.044, DARK_STEEL, 12, { hex: '#526378', dither: '#394759' });
    // Angled steel carry bail arch on top of reflector crown
    const bailPts: [number, number][] = [];
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI - (i / 8) * Math.PI;
      bailPts.push(projWL(LX + Math.cos(a) * 0.042, -0.132 + Math.sin(a) * 0.046, LZ));
    }
    for (let i = 0; i < bailPts.length - 1; i++) {
      const [x0, y0] = bailPts[i];
      const [x1, y1] = bailPts[i + 1];
      drawLinePx(x0, y0, x1, y1, '#64768c');
      drawLinePx(x0, y0 + 1, x1, y1 + 1, '#313e4f');
      drawLinePx(x0, y0 - 1, x1, y1 - 1, '#8fa2b8');
    }

    // 6. MATTE-CHARCOAL RIGHT GLOVE, BRONZE-OLIVE CUFF & FOREARM (matches Arc-Lance suit!)
    // Four segmented gloved fingers wrapping across the front of the knurled handle
    for (let fi = 0; fi < 4; fi++) {
      const fy = -0.428 - fi * 0.028;
      drawArmTube(
        { cx: LX - 0.028, cy: fy, rx: 0.015, ry: 0.011, z: LZ - 0.036 },
        { cx: LX + 0.034, cy: fy - 0.004, rx: 0.016, ry: 0.012, z: LZ - 0.026 },
        GLOVE_RAMP,
        8
      );
    }
    // Gloved right palm heel & thumb clasping the right-upper neck of the handle
    drawArmTube(
      { cx: LX + 0.056, cy: -0.478, rx: 0.042, ry: 0.046, z: 0.96 },
      { cx: LX + 0.024, cy: -0.456, rx: 0.036, ry: 0.042, z: 1.03 },
      GLOVE_RAMP,
      10
    );
    drawArmTube(
      { cx: LX + 0.038, cy: -0.426, rx: 0.017, ry: 0.015, z: 0.98 },
      { cx: LX + 0.010, cy: -0.402, rx: 0.015, ry: 0.013, z: 1.02 },
      GLOVE_RAMP,
      8
    );

    // Ribbed bronze-olive armored wrist cuff (matches Arc-Lance left cuff)
    drawArmTube(
      { cx: 0.768, cy: -0.506, rx: 0.054, ry: 0.046, z: 0.84 },
      { cx: 0.708, cy: -0.484, rx: 0.048, ry: 0.042, z: 0.96 },
      CUFF_RAMP,
      12
    );
    for (let ci = 0; ci < 3; ci++) {
      const cz = 0.865 + ci * 0.030;
      const a = projWL(0.715 + (2 - ci) * 0.014, -0.462 - (2 - ci) * 0.008, cz);
      const b = projWL(0.758 + (2 - ci) * 0.014, -0.496 - (2 - ci) * 0.008, cz);
      drawLinePx(a[0], a[1], b[0], b[1], '#181410');
    }

    // Heavy matte-charcoal suit forearm sweeping continuously off the bottom-right corner
    drawArmTube(
      { cx: 0.885, cy: -0.545, rx: 0.072, ry: 0.062, z: 0.60 },
      { cx: 0.766, cy: -0.506, rx: 0.054, ry: 0.046, z: 0.845 },
      GLOVE_RAMP,
      12
    );
    // Solid corner fill anchor so sway/landing never exposes a right or bottom viewport seam
    fillPoly(
      [
        projWL(0.785, -0.465, 0.82),
        [WL_W, 114],
        [WL_W, WL_H],
        [118, WL_H],
        projWL(0.745, -0.548, 0.84),
      ],
      '#18171c',
      '#222126'
    );

    // 7. CRISP 1PX #0d1117 OUTER SILHOUETTE PASS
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

  src = src.slice(0, sIdx) + newBuildLamp + src.slice(returnIdx);
}

// 3. Export workLampMeta from sprite bank return object
replaceExact(
  'export workLampMeta in sprite bank',
  `    workLampOn: buildLamp(true),
    workLampDim: buildLamp(false),`,
  `    workLampOn: buildLamp(true),
    workLampDim: buildLamp(false),
    workLampMeta,`
);

// 4. Move Arc-Lance bridge LED radial glow halos strictly BEHIND the gun sprite so glow never cuts through the sight side
replaceExact(
  'move Arc-Lance bridge LED halos behind weapon sprite',
  `      // 3. WEAPON VIEWMODEL SPRITE (cleanly occludes flash & idle arc behind solid metal)
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snapX, snapY, sw, sh);

      // 4. PROMINENT DIEGETIC THERMAL & CHARGE LIGHTS ON THE WEAPON (4 dual-stage cells = 8 shots)
      //    Color stages: 5-8 = bright cyan, 3-4 = warm amber, 1-2 = pulsing redline, OVERHEAT = hot draining crimson
      const redBlink = Math.sin(t * (chargeCount <= 1 ? 22 : 14)) > -0.15;
      const heatStepsLeft = isOverheated ? Math.max(1, Math.ceil(heatFrac * 8)) : 0;
      const isCoolBand = chargeCount >= 5;
      const isWarmBand = chargeCount >= 3 && chargeCount <= 4;

      const stageMain = isOverheated
        ? (redBlink ? '#ef4444' : '#b91c1c')
        : flashHot
          ? '#fef08a'
          : isCoolBand
            ? '#38bdf8'
            : isWarmBand
              ? '#f59e0b'
              : (redBlink ? '#ef4444' : '#f97316');
      const stageCore = isOverheated
        ? (redBlink ? '#fecaca' : '#f87171')
        : flashHot
          ? '#ffffff'
          : isCoolBand
            ? '#e0f2fe'
            : isWarmBand
              ? '#fef3c7'
              : '#fde047';
      const stageGlowRgb = isOverheated
        ? '239, 68, 68'
        : isCoolBand
          ? '56, 189, 248'
          : isWarmBand
            ? '245, 158, 11'
            : '239, 68, 68';

      const fillQuad = (pts: [number, number][], color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(snapX + pts[0][0] * pxScale, snapY + pts[0][1] * pxScale);
        for (let k = 1; k < pts.length; k++) {
          ctx.lineTo(snapX + pts[k][0] * pxScale, snapY + pts[k][1] * pxScale);
        }
        ctx.closePath();
        ctx.fill();
      };

      // 4A. Perspective-Aligned 4-Cell Top Bridge Capacitor Strip (seated cleanly in front of rear sights)
      const activePool = isOverheated ? heatStepsLeft : chargeCount;
      for (let i = 0; i < 4; i++) {
        const q = meta.ledQuads[i];
        const cellFill = Math.max(0, Math.min(2, activePool - i * 2));

        // Dark recessed socket border & unlit glass lens
        fillQuad(q.bezel, '#070a0f');
        fillQuad(q.full, '#141d29');

        if (cellFill > 0) {
          const isHalf = cellFill === 1;
          const cx = snapX + q.center[0] * pxScale;
          const cy = snapY + q.center[1] * pxScale;
          const haloR = (9 + i * 2) * pxScale;
          const haloAlpha = isOverheated ? (isHalf ? 0.34 : 0.56) : (isHalf ? 0.26 : 0.46);
          const halo = ctx.createRadialGradient(cx, cy, pxScale, cx, cy, haloR);
          halo.addColorStop(0, \`rgba(\${stageGlowRgb}, \${haloAlpha})\`);
          halo.addColorStop(0.55, \`rgba(\${stageGlowRgb}, \${haloAlpha * 0.28})\`);
          halo.addColorStop(1, \`rgba(\${stageGlowRgb}, 0)\`);
          ctx.fillStyle = halo;
          ctx.fillRect(cx - haloR, cy - haloR, haloR * 2, haloR * 2);

          fillQuad(isHalf ? q.half : q.full, stageMain);
          fillQuad(isHalf ? q.coreHalf : q.coreFull, stageCore);
        }
      }`,
  `      // Compute diegetic thermal stage colors BEFORE drawing weapon sprite so ambient LED halos
      // render strictly BEHIND the solid metal silhouette (zero glow bleed through the sight wall)
      const redBlink = Math.sin(t * (chargeCount <= 1 ? 22 : 14)) > -0.15;
      const heatStepsLeft = isOverheated ? Math.max(1, Math.ceil(heatFrac * 8)) : 0;
      const isCoolBand = chargeCount >= 5;
      const isWarmBand = chargeCount >= 3 && chargeCount <= 4;
      const activePool = isOverheated ? heatStepsLeft : chargeCount;

      const stageMain = isOverheated
        ? (redBlink ? '#ef4444' : '#b91c1c')
        : flashHot
          ? '#fef08a'
          : isCoolBand
            ? '#38bdf8'
            : isWarmBand
              ? '#f59e0b'
              : (redBlink ? '#ef4444' : '#f97316');
      const stageCore = isOverheated
        ? (redBlink ? '#fecaca' : '#f87171')
        : flashHot
          ? '#ffffff'
          : isCoolBand
            ? '#e0f2fe'
            : isWarmBand
              ? '#fef3c7'
              : '#fde047';
      const stageGlowRgb = isOverheated
        ? '239, 68, 68'
        : isCoolBand
          ? '56, 189, 248'
          : isWarmBand
            ? '245, 158, 11'
            : '239, 68, 68';

      // 2B. AMBIENT BRIDGE LED HALOS — drawn behind the rifle so the sight block & bridge cleanly mask them
      for (let i = 0; i < 4; i++) {
        const cellFill = Math.max(0, Math.min(2, activePool - i * 2));
        if (cellFill <= 0) continue;
        const q = meta.ledQuads[i];
        const isHalf = cellFill === 1;
        const cx = snapX + q.center[0] * pxScale;
        const cy = snapY + (q.center[1] - 2) * pxScale;
        const haloR = (10 + i * 1.5) * pxScale;
        const haloAlpha = isOverheated ? (isHalf ? 0.30 : 0.48) : (isHalf ? 0.24 : 0.40);
        const halo = ctx.createRadialGradient(cx, cy, pxScale, cx, cy, haloR);
        halo.addColorStop(0, \`rgba(\${stageGlowRgb}, \${haloAlpha})\`);
        halo.addColorStop(0.55, \`rgba(\${stageGlowRgb}, \${haloAlpha * 0.28})\`);
        halo.addColorStop(1, \`rgba(\${stageGlowRgb}, 0)\`);
        ctx.fillStyle = halo;
        ctx.fillRect(cx - haloR, cy - haloR, haloR * 2, haloR * 2);
      }

      // 3. WEAPON VIEWMODEL SPRITE (cleanly occludes flash, idle arc & downward LED bloom behind solid metal)
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snapX, snapY, sw, sh);

      const fillQuad = (pts: [number, number][], color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(snapX + pts[0][0] * pxScale, snapY + pts[0][1] * pxScale);
        for (let k = 1; k < pts.length; k++) {
          ctx.lineTo(snapX + pts[k][0] * pxScale, snapY + pts[k][1] * pxScale);
        }
        ctx.closePath();
        ctx.fill();
      };

      // 4A. Perspective-Aligned 4-Cell Top Bridge Capacitor Strip (crisp recessed cells, zero side bleed)
      for (let i = 0; i < 4; i++) {
        const q = meta.ledQuads[i];
        const cellFill = Math.max(0, Math.min(2, activePool - i * 2));

        fillQuad(q.bezel, '#070a0f');
        fillQuad(q.full, '#141d29');

        if (cellFill > 0) {
          const isHalf = cellFill === 1;
          fillQuad(isHalf ? q.half : q.full, stageMain);
          fillQuad(isHalf ? q.coreHalf : q.coreFull, stageCore);
        }
      }`
);

// 5. Upgrade Pass 4B work-lamp anchor, behind-sprite cold-phosphor bloom & carry pendulum inertia
replaceExact(
  'upgrade Pass 4B perspective work-lamp render & bloom',
  `    } else {
      const ledOn = Math.sin(t * 2.2) > -0.6;
      const spr = ledOn ? bank.workLampOn : bank.workLampDim;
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
      ctx.restore();
    }`,
  `    } else {
      const ledOn = Math.sin(t * 2.2) > -0.6;
      const spr = ledOn ? bank.workLampOn : bank.workLampDim;
      const wMeta = bank.workLampMeta;
      const sw = spr.width * pxScale;
      const sh = spr.height * pxScale;
      const landDip = (cam.landingRecoil ?? 0) * 26;
      const strideX = Math.sin(state.swayPhase * 0.88) * 7.5;
      const strideY = Math.abs(Math.cos(state.swayPhase * 0.88)) * 8.0 + Math.sin(t * 1.9) * 1.8;
      // Grounded past right (1352) and bottom (812) viewport edges so forearm sleeve never clips
      const restLeft = cam.isTouch ? 776 : 848;
      const rawLeft =
        restLeft +
        Math.max(-34, Math.min(34, state.lanternLagX * 0.9)) +
        strideX;
      const rawTop =
        368 +
        Math.max(-22, Math.min(34, state.lanternLagY * 0.82)) +
        strideY +
        landDip;
      const snapX = Math.round(rawLeft / pxScale) * pxScale;
      const snapY = Math.round(rawTop / pxScale) * pxScale;

      ctx.save();
      // Subtle pendulum carry tilt on turns & footsteps pivoted off the wrist/forearm
      const lampTilt = Math.max(-0.045, Math.min(0.045, state.lanternLagX * 0.0012 + strideX * 0.0014));
      if (Math.abs(lampTilt) > 0.001) {
        const pivotX = snapX + sw * 0.78;
        const pivotY = snapY + sh * 0.88;
        ctx.translate(pivotX, pivotY);
        ctx.rotate(lampTilt);
        ctx.translate(-pivotX, -pivotY);
      }

      // Soft atmospheric cold-phosphor bloom strictly BEHIND the cage & steel housing
      const bx = snapX + Math.round(wMeta.bulb[0]) * pxScale;
      const by = snapY + Math.round(wMeta.bulb[1]) * pxScale;
      const lampPulse = Math.max(0.45, Math.min(1.08, fc.lanStrength / 0.68)) * (0.97 + 0.03 * Math.sin(t * 19.5));
      const glowR = 135 * lampPulse;
      const grad = ctx.createRadialGradient(bx, by, 14, bx, by, glowR);
      grad.addColorStop(0, \`rgba(218, 238, 255, \${0.42 * lampPulse})\`);
      grad.addColorStop(0.36, \`rgba(147, 197, 253, \${0.22 * lampPulse})\`);
      grad.addColorStop(0.72, \`rgba(96, 165, 250, \${0.08 * lampPulse})\`);
      grad.addColorStop(1, 'rgba(96, 165, 250, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(bx - glowR, by - glowR, glowR * 2, glowR * 2);

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snapX, snapY, sw, sh);
      ctx.restore();
    }`
);

fs.writeFileSync(filePath, src, 'utf8');
console.log('OK: fixed Arc-Lance sight glow bleed & overhauled perspective work-lamp in src/utils/fpsRenderer.ts');
