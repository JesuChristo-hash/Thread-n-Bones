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

patchFile('src/utils/fpsRenderer.ts', [
  {
    name: 'MegaPixelSpriteBank add arcLanceMeta',
    find: `  arcLanceIdle: HTMLCanvasElement;
  arcLanceFire: HTMLCanvasElement;`,
    replace: `  arcLanceIdle: HTMLCanvasElement;
  arcLanceFire: HTMLCanvasElement;
  arcLanceMeta: {
    muzzle: [number, number];
    prongL: [number, number];
    prongR: [number, number];
    leds: [number, number][];
  };`,
  },
  {
    name: 'replace buildArcLance with true 1-point perspective pixel-art renderer',
    find: `      const buildArcLance = (firing: boolean): HTMLCanvasElement => {
        // Foreshortened first-person two-handed rail cannon aimed forward into the room
        // Extra height at bottom (124px) keeps forearms planted off-screen during recoil/sway
        const c = document.createElement('canvas');
        c.width = 152;
        c.height = 124;
        const g = c.getContext('2d')!;
        g.imageSmoothingEnabled = false;

        const px = (x: number, y: number, w: number, h: number, col: string) => {
          g.fillStyle = col;
          g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
        };

        const sweep = (
          x0: number,
          y0: number,
          steps: number,
          dx: number,
          dy: number,
          w0: number,
          h0: number,
          dw: number,
          dh: number,
          col: string
        ) => {
          g.fillStyle = col;
          for (let i = 0; i < steps; i++) {
            const t = steps > 1 ? i / (steps - 1) : 0;
            g.fillRect(
              Math.round(x0 + dx * i),
              Math.round(y0 + dy * i),
              Math.max(1, Math.round(w0 + dw * t)),
              Math.max(1, Math.round(h0 + dh * t))
            );
          }
        };

        // --- 1. TWIN FORESHORTENED RAIL PRONGS (pointing forward-up-left toward crosshair) ---
        // Upper-left rail prong
        sweep(34, 13, 22, 0.72, 0.86, 5, 5, 4, 3, '#0d1117');
        sweep(35, 14, 21, 0.72, 0.86, 3, 3, 4, 3, '#475569');
        sweep(35, 14, 20, 0.72, 0.86, 3, 1, 3, 1, '#94a3b8');
        px(33, 12, 5, 3, '#cbd5e1');
        px(33, 12, 3, 2, '#f8fafc');

        // Upper-right rail prong
        sweep(49, 10, 22, 0.84, 0.84, 5, 5, 4, 3, '#0d1117');
        sweep(50, 11, 21, 0.84, 0.84, 3, 3, 4, 3, '#3b4758');
        sweep(50, 11, 20, 0.84, 0.84, 3, 1, 3, 1, '#94a3b8');
        px(48, 9, 5, 3, '#cbd5e1');
        px(49, 9, 3, 2, '#f8fafc');

        // Central glowing plasma rail channel between the prongs
        sweep(42, 16, 26, 0.78, 0.86, 6, 5, 5, 4, '#0d1117');
        sweep(43, 17, 25, 0.78, 0.86, 4, 3, 4, 3, '#17212c');
        sweep(44, 18, 22, 0.78, 0.86, 2, 2, 2, 2, firing ? '#bae6fd' : '#0369a1');
        if (firing) {
          sweep(44, 18, 22, 0.78, 0.86, 2, 1, 1, 1, '#ffffff');
        }

        // --- 2. THREE STEPPED COPPER INDUCTION COILS (growing larger toward camera) ---
        for (let ci = 0; ci < 3; ci++) {
          const cx = 44 + ci * 9;
          const cy = 24 + ci * 9;
          const cw = 22 + ci * 5;
          const ch = 12 + ci * 2;
          // Dark bevel housing
          px(cx - 2, cy - 1, cw + 4, ch + 3, '#0d1117');
          // Underside shadow copper
          px(cx, cy, cw, ch, '#6b3315');
          // Mid copper wrap
          px(cx + 1, cy, cw - 2, Math.round(ch * 0.7), '#a85525');
          // Top specular copper band
          px(cx + 3, cy + 1, cw - 6, Math.max(3, Math.round(ch * 0.35)), firing ? '#f59e0b' : '#d68246');
          px(cx + 6, cy + 1, cw - 12, 2, firing ? '#fef08a' : '#f2b57e');
          // Side steel clamping rails
          px(cx - 1, cy + 1, 3, ch - 1, '#334155');
          px(cx + cw - 2, cy + 1, 3, ch - 1, '#334155');
          px(cx, cy + 1, 1, ch - 2, '#64748b');
        }

        // --- 3. UNDER-BARREL RIBBED FOREGRIP ---
        sweep(48, 42, 22, 0.82, 0.85, 16, 10, 8, 6, '#0d1117');
        sweep(50, 44, 20, 0.82, 0.85, 12, 7, 7, 5, '#1d242e');

        // --- 4. HEAVY ARMORED RECEIVER CHASSIS (thick perspective block) ---
        sweep(62, 46, 46, 0.86, 0.88, 34, 22, 22, 18, '#0d1117');
        // Main gunmetal body
        sweep(64, 48, 44, 0.86, 0.88, 30, 18, 20, 16, '#313d4d');
        // Bright sloped upper deck
        sweep(66, 48, 42, 0.86, 0.88, 26, 7, 18, 6, '#4b5869');
        sweep(68, 48, 40, 0.86, 0.88, 22, 2, 14, 2, '#7d8ea3');
        // Dark left cheek bevel (near face)
        sweep(64, 56, 40, 0.86, 0.88, 7, 12, 4, 8, '#1e2631');
        // Cooling louver vents along left flank
        for (let v = 0; v < 4; v++) {
          const vx = 68 + v * 6;
          const vy = 58 + v * 6;
          px(vx, vy, 6, 8, '#0d1117');
          px(vx + 1, vy + 1, 4, 6, firing ? '#38bdf8' : '#15202b');
          if (firing) px(vx + 2, vy + 2, 2, 4, '#e0f2fe');
        }
        // Brass industrial warning stripes on near cheek
        px(72, 75, 13, 5, '#0d1117');
        for (let s = 0; s < 3; s++) {
          px(73 + s * 4, 76, 2, 3, '#d97706');
        }

        // Top Diegetic 4-Cell Capacitor Bezel (live LEDs drawn in Pass 4B)
        sweep(75, 51, 24, 0.86, 0.88, 12, 6, 4, 2, '#0d1117');
        sweep(76, 52, 22, 0.86, 0.88, 10, 4, 3, 1, '#141c26');

        // Rear heavy battery stock bleeding cleanly off bottom-right corner
        px(98, 78, 54, 46, '#0d1117');
        px(100, 80, 52, 44, '#242e3b');
        px(102, 80, 50, 10, '#3a4859');
        px(104, 80, 48, 2, '#64748b');

        // --- 5. LEFT SUPPORT ARM & GLOVED HAND (continuous from bottom edge up onto foregrip) ---
        // Solid heavy sleeve sweeping cleanly from bottom-left (y=124) into wrist without any gap
        sweep(14, 114, 36, 0.88, -1.22, 32, 26, -8, -8, '#0d1117');
        sweep(17, 116, 34, 0.88, -1.22, 26, 22, -7, -6, '#1a212b');
        sweep(20, 116, 32, 0.88, -1.22, 11, 20, -3, -5, '#283240');
        // Solid bottom fill anchor so forearm never clips off bottom
        px(6, 102, 44, 22, '#0d1117');
        px(9, 104, 38, 20, '#1a212b');
        px(12, 104, 14, 20, '#283240');
        // Armored wrist cuff
        px(38, 66, 22, 12, '#0d1117');
        px(40, 68, 18, 8, '#334155');
        px(41, 68, 15, 2, '#475569');
        // Left gloved palm & 4 curled fingers tightly gripping the under-barrel foregrip
        px(44, 52, 26, 22, '#0d1117');
        px(46, 54, 22, 18, '#1e2630');
        for (let f = 0; f < 4; f++) {
          const fx = 46 + f * 5;
          const fy = 49 + Math.round(f * 3.2);
          px(fx - 1, fy - 1, 6, 14, '#0d1117');
          px(fx, fy, 4, 12, '#2d3948');
          px(fx, fy, 4, 3, '#4b5c70');
          px(fx + 1, fy + 6, 3, 2, '#182029');
        }

        // --- 6. RIGHT TRIGGER HAND & ARM (grounded into bottom-right) ---
        px(108, 92, 44, 32, '#0d1117');
        px(110, 94, 42, 30, '#1a212b');
        px(114, 94, 18, 30, '#283240');
        // Right glove palm + wrapped trigger fingers on rear stock cheek
        px(94, 74, 30, 34, '#0d1117');
        px(96, 76, 26, 30, '#232c38');
        px(98, 78, 18, 18, '#313d4d');
        px(99, 78, 14, 3, '#4b5c70');
        for (let rf = 0; rf < 3; rf++) {
          px(90, 81 + rf * 7, 13, 6, '#0d1117');
          px(91, 82 + rf * 7, 11, 4, '#2d3948');
          px(91, 82 + rf * 7, 9, 1, '#4b5c70');
        }
        // Gloved thumb resting firmly on upper receiver rail
        px(93, 65, 14, 9, '#0d1117');
        px(95, 67, 10, 5, '#334155');
        px(96, 67, 7, 2, '#4b5c70');

        // --- 7. FIRING BAYER-DITHERED MUZZLE BLOOM AT PRONG TIPS ---
        if (firing) {
          const cx = 42;
          const cy = 15;
          for (let y = 0; y < 38; y++) {
            for (let x = 18; x < 68; x++) {
              const d = Math.hypot(x - cx, y - cy);
              const bayer = ((x & 1) ^ (y & 1)) === 0;
              if (d < 5.5) {
                px(x, y, 1, 1, '#ffffff');
              } else if (d < 10.0) {
                px(x, y, 1, 1, bayer ? '#ffffff' : '#bae6fd');
              } else if (d < 16.0) {
                if (bayer || d < 12.5) px(x, y, 1, 1, '#38bdf8');
              } else if (d < 21 && bayer && ((x + y) % 3 === 0)) {
                px(x, y, 1, 1, '#0284c7');
              }
            }
          }
          // Crisp arc forks shooting outward from tips
          px(25, 11, 8, 2, '#ffffff');
          px(38, 2, 2, 8, '#bae6fd');
          px(52, 5, 7, 2, '#38bdf8');
          px(28, 22, 7, 2, '#bae6fd');
          px(50, 21, 8, 2, '#e0f2fe');
        }
        return c;
      };`,
    replace: `      // True 1-point perspective pixel-art Arc-Lance (260x150 -> 780x450 at 3x scale)
      // Vanishing point sits on the screen crosshair so every barrel edge converges into depth
      const AL_W = 260;
      const AL_H = 150;
      const AL_VPX = 20;
      const AL_VPY = 4;
      const AL_FOCAL = 218;
      const projAL = (x: number, y: number, z: number): [number, number] => [
        AL_VPX + (x / z) * AL_FOCAL,
        AL_VPY - (y / z) * AL_FOCAL,
      ];

      const arcLanceMeta = {
        muzzle: projAL(0.22, -0.155, 1.66) as [number, number],
        prongL: projAL(0.172, -0.155, 1.69) as [number, number],
        prongR: projAL(0.268, -0.155, 1.69) as [number, number],
        leds: [0.90, 0.82, 0.74, 0.66].map((z) => projAL(0.22, -0.109, z) as [number, number]),
      };

      const buildArcLance = (firing: boolean): HTMLCanvasElement => {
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

        const fillRectPx = (x: number, y: number, w: number, h: number, hex: string) => {
          const rgb = hexRgb(hex);
          const x0 = Math.max(0, Math.round(x));
          const y0 = Math.max(0, Math.round(y));
          const x1 = Math.min(AL_W, Math.round(x + w));
          const y1 = Math.min(AL_H, Math.round(y + h));
          for (let yy = y0; yy < y1; yy++) {
            for (let xx = x0; xx < x1; xx++) setPx(xx, yy, rgb);
          }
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
          for (let guard = 0; guard < 600; guard++) {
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

        const fillPoly = (
          pts: [number, number][],
          hex: string,
          ditherHex?: string,
          outlineHex?: string
        ) => {
          if (pts.length < 3) return;
          const rgb = hexRgb(hex);
          const dRgb = ditherHex ? hexRgb(ditherHex) : null;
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

        // 3D axis-aligned box in weapon space (viewer is at origin, gun is to right & below -> top, left, front/rear faces visible)
        const drawBox3D = (
          x0: number,
          x1: number,
          y0: number,
          y1: number,
          zNear: number,
          zFar: number,
          cols: { top: string; left: string; rear?: string; right?: string; edge?: string; topDither?: string }
        ) => {
          const e = cols.edge ?? '#0d1117';
          const nBL = projAL(x0, y0, zNear);
          const nBR = projAL(x1, y0, zNear);
          const nTL = projAL(x0, y1, zNear);
          const nTR = projAL(x1, y1, zNear);
          const fBL = projAL(x0, y0, zFar);
          const fBR = projAL(x1, y0, zFar);
          const fTL = projAL(x0, y1, zFar);
          const fTR = projAL(x1, y1, zFar);

          // Draw right face only if box extends left of camera (not typical) or explicitly requested
          if (cols.right) {
            fillPoly([nBR, fBR, fTR, nTR], cols.right, undefined, e);
          }
          // Left face (facing camera because x0 > 0)
          fillPoly([nBL, fBL, fTL, nTL], cols.left, undefined, e);
          // Top face (facing camera because y1 < 0)
          fillPoly([nTL, fTL, fTR, nTR], cols.top, cols.topDither, e);
          // Near cap (facing camera)
          if (cols.rear) {
            fillPoly([nBL, nBR, nTR, nTL], cols.rear, undefined, e);
          }
        };

        // 3D tapered prism (for organic forearms / angled grip)
        const drawPrism3D = (
          a: { x0: number; x1: number; y0: number; y1: number; z: number },
          b: { x0: number; x1: number; y0: number; y1: number; z: number },
          cols: { top: string; left: string; right?: string; edge?: string; topDither?: string }
        ) => {
          const e = cols.edge ?? '#0d1117';
          const aBL = projAL(a.x0, a.y0, a.z);
          const aBR = projAL(a.x1, a.y0, a.z);
          const aTL = projAL(a.x0, a.y1, a.z);
          const aTR = projAL(a.x1, a.y1, a.z);
          const bBL = projAL(b.x0, b.y0, b.z);
          const bBR = projAL(b.x1, b.y0, b.z);
          const bTL = projAL(b.x0, b.y1, b.z);
          const bTR = projAL(b.x1, b.y1, b.z);
          if (cols.right) fillPoly([aBR, bBR, bTR, aTR], cols.right, undefined, e);
          fillPoly([aBL, bBL, bTL, aTL], cols.left, undefined, e);
          fillPoly([aTL, bTL, bTR, aTR], cols.top, cols.topDither, e);
        };

        // ====================================================================
        // 1. FORWARD RAIL PRONGS & PLASMA ACCELERATOR CHANNEL (z = 1.72 -> 1.32)
        // ====================================================================
        // Far (right) tungsten rail prong
        drawBox3D(0.254, 0.286, -0.172, -0.138, 1.32, 1.72, {
          top: '#94a3b8',
          left: '#334155',
          rear: '#475569',
        });
        // Bright tungsten tip bevel on right prong
        drawBox3D(0.256, 0.284, -0.168, -0.136, 1.66, 1.73, {
          top: '#e2e8f0',
          left: '#64748b',
        });

        // Central plasma accelerator rail & insulator floor
        drawBox3D(0.184, 0.256, -0.182, -0.156, 1.00, 1.64, {
          top: firing ? '#bae6fd' : '#1b2634',
          left: '#121922',
        });
        // Glowing plasma strip running down the center channel
        fillPoly(
          [
            projAL(0.205, -0.155, 1.04),
            projAL(0.205, -0.155, 1.62),
            projAL(0.235, -0.155, 1.62),
            projAL(0.235, -0.155, 1.04),
          ],
          firing ? '#ffffff' : '#0284c7',
          firing ? '#bae6fd' : '#38bdf8'
        );

        // Near (left) tungsten rail prong
        drawBox3D(0.154, 0.186, -0.172, -0.138, 1.32, 1.72, {
          top: '#94a3b8',
          left: '#475569',
          rear: '#64748b',
        });
        drawBox3D(0.156, 0.184, -0.168, -0.136, 1.66, 1.73, {
          top: '#f8fafc',
          left: '#94a3b8',
        });

        // ====================================================================
        // 2. UNDER-BARREL RIBBED FOREGRIP & THREE COPPER INDUCTION COILS
        // ====================================================================
        // Ribbed insulated under-barrel foregrip block
        drawBox3D(0.168, 0.272, -0.232, -0.178, 0.96, 1.40, {
          top: '#242e3b',
          left: '#171e27',
          rear: '#1e2733',
        });

        // Three heavy beveled copper induction coils (far to near in true perspective!)
        const coilZs: [number, number][] = [
          [1.29, 1.37],
          [1.16, 1.24],
          [1.03, 1.11],
        ];
        for (const [zn, zf] of coilZs) {
          // Dark steel collar separating coils
          drawBox3D(0.162, 0.278, -0.188, -0.130, zn - 0.015, zf + 0.015, {
            top: '#334155',
            left: '#1e2631',
          });
          // Copper winding ring
          drawBox3D(0.154, 0.286, -0.186, -0.124, zn, zf, {
            top: firing ? '#f59e0b' : '#d68246',
            topDither: firing ? '#fef08a' : '#b8622b',
            left: firing ? '#b45309' : '#7c3a18',
            rear: firing ? '#d97706' : '#9a4c21',
          });
          // Top steel clamp strap over each coil
          drawBox3D(0.204, 0.236, -0.124, -0.118, zn, zf, {
            top: '#64748b',
            left: '#334155',
          });
        }

        // ====================================================================
        // 3. LEFT SUPPORT FOREARM & GLOVED HAND (cradling foregrip from below)
        // ====================================================================
        // Heavy armored left sleeve entering smoothly from the bottom edge (never touching left edge)
        drawPrism3D(
          { x0: -0.025, x1: 0.068, y0: -0.365, y1: -0.285, z: 0.44 },
          { x0: 0.112, x1: 0.172, y0: -0.275, y1: -0.222, z: 0.90 },
          { top: '#2b3644', topDither: '#212a36', left: '#171e27', right: '#141a22' }
        );
        // Armored wrist cuff
        drawBox3D(0.115, 0.185, -0.274, -0.214, 0.88, 0.96, {
          top: '#475569',
          left: '#27313f',
          rear: '#334155',
        });
        // Gloved left palm cupping underneath the under-barrel foregrip
        drawBox3D(0.132, 0.268, -0.262, -0.212, 0.96, 1.22, {
          top: '#2e3a4a',
          left: '#1d2530',
          rear: '#25303e',
        });
        // Four gloved knuckle segments curving underneath the foregrip rail
        for (let fi = 0; fi < 4; fi++) {
          const fzn = 0.98 + fi * 0.056;
          drawBox3D(0.128, 0.168, -0.252, -0.208, fzn, fzn + 0.044, {
            top: '#465569',
            left: '#293442',
          });
        }
        // Gloved left thumb wrapped firmly UP along the left cheek of the foregrip (natural rifle support grip)
        drawBox3D(0.138, 0.166, -0.212, -0.172, 0.96, 1.15, {
          top: '#4b5c70',
          left: '#2c3746',
          rear: '#364354',
        });

        // ====================================================================
        // 4. HEAVY ARMORED MAIN RECEIVER CHASSIS (z = 1.00 -> 0.56)
        // ====================================================================
        // Lower receiver belly
        drawBox3D(0.156, 0.284, -0.236, -0.184, 0.56, 1.00, {
          top: '#26303d',
          left: '#181f29',
          rear: '#1f2833',
        });
        // Main heavy gunmetal receiver block
        drawBox3D(0.146, 0.294, -0.194, -0.116, 0.56, 1.00, {
          top: '#4b5869',
          topDither: '#3e4b5c',
          left: '#293442',
          rear: '#334155',
        });
        // Top beveled rail spine & recessed capacitor housing
        drawBox3D(0.174, 0.266, -0.116, -0.106, 0.58, 0.98, {
          top: '#64748b',
          left: '#334155',
          rear: '#475569',
        });
        // Recessed dark channel for the 4 live capacitor LEDs
        fillPoly(
          [
            projAL(0.194, -0.105, 0.61),
            projAL(0.194, -0.105, 0.95),
            projAL(0.246, -0.105, 0.95),
            projAL(0.246, -0.105, 0.61),
          ],
          '#0d1117'
        );

        // Recessed cooling louvers on near-left receiver flank
        for (let vi = 0; vi < 4; vi++) {
          const vz0 = 0.64 + vi * 0.082;
          const vz1 = vz0 + 0.052;
          fillPoly(
            [
              projAL(0.145, -0.178, vz0),
              projAL(0.145, -0.178, vz1),
              projAL(0.145, -0.132, vz1),
              projAL(0.145, -0.132, vz0),
            ],
            '#0d1117'
          );
          fillPoly(
            [
              projAL(0.144, -0.172, vz0 + 0.008),
              projAL(0.144, -0.172, vz1 - 0.008),
              projAL(0.144, -0.138, vz1 - 0.008),
              projAL(0.144, -0.138, vz0 + 0.008),
            ],
            firing ? '#38bdf8' : '#141e29',
            firing ? '#e0f2fe' : undefined
          );
        }
        // Subtle brass industrial warning plate near lower-left breech
        fillPoly(
          [
            projAL(0.145, -0.208, 0.66),
            projAL(0.145, -0.208, 0.82),
            projAL(0.145, -0.190, 0.82),
            projAL(0.145, -0.190, 0.66),
          ],
          '#b45309',
          '#d97706',
          '#0d1117'
        );

        // ====================================================================
        // 5. REAR BATTERY STOCK & PISTOL GRIP NECK (extending past bottom-right)
        // ====================================================================
        drawBox3D(0.168, 0.278, -0.210, -0.132, 0.24, 0.57, {
          top: '#384657',
          topDither: '#2e3a4a',
          left: '#1e2733',
          rear: '#26303d',
        });
        // Sloped top cheek rest running off bottom-right
        drawBox3D(0.182, 0.264, -0.134, -0.122, 0.24, 0.56, {
          top: '#526175',
          left: '#2b3644',
        });
        // Rear pistol grip descending underneath the receiver
        drawBox3D(0.184, 0.258, -0.320, -0.205, 0.44, 0.58, {
          top: '#1b222c',
          left: '#151b23',
        });

        // ====================================================================
        // 6. RIGHT TRIGGER HAND & ARMORED FOREARM (firmly gripping rear stock,
        //    running continuously past BOTH right & bottom canvas boundaries)
        // ====================================================================
        // Right gloved thumb hooked cleanly over the left-top ridge of the grip neck
        drawBox3D(0.160, 0.215, -0.165, -0.128, 0.47, 0.57, {
          top: '#4b5c70',
          left: '#2b3644',
          rear: '#364354',
        });
        // Right gloved hand wrapping around the right side & back of the pistol grip
        drawBox3D(0.242, 0.322, -0.258, -0.148, 0.43, 0.57, {
          top: '#3b495c',
          topDither: '#313d4d',
          left: '#232c38',
          rear: '#2c3746',
        });
        // Armored knuckle ridges along right trigger hand
        for (let rf = 0; rf < 3; rf++) {
          const ry0 = -0.248 + rf * 0.032;
          drawBox3D(0.236, 0.312, ry0, ry0 + 0.025, 0.44, 0.53, {
            top: '#4b5c70',
            left: '#283240',
          });
        }
        // Heavy armored right wrist cuff
        drawBox3D(0.264, 0.356, -0.265, -0.162, 0.37, 0.45, {
          top: '#475569',
          left: '#26303d',
          rear: '#334155',
        });
        // Heavy right forearm sweeping continuously off the bottom-right corner (past u=260 & v=150)
        drawPrism3D(
          { x0: 0.275, x1: 0.385, y0: -0.272, y1: -0.168, z: 0.38 },
          { x0: 0.380, x1: 0.560, y0: -0.315, y1: -0.190, z: 0.18 },
          { top: '#2b3644', topDither: '#212a36', left: '#171e27', right: '#141a22' }
        );
        // Solid corner anchor fill so even extreme leftward sway never shows a seam on the right/bottom
        fillPoly(
          [
            projAL(0.278, -0.190, 0.39),
            [AL_W, 108],
            [AL_W, AL_H],
            [170, AL_H],
            projAL(0.240, -0.265, 0.44),
          ],
          '#1b232e',
          '#232d3b'
        );

        // ====================================================================
        // 7. CRISP 1PX #0d1117 SILHOUETTE OUTLINE PASS (matches work-lamp craft)
        // ====================================================================
        const alphaCopy = new Uint8Array(AL_W * AL_H);
        for (let i = 0; i < AL_W * AL_H; i++) {
          alphaCopy[i] = buf[(i << 2) + 3];
        }
        const outRgb = hexRgb('#0d1117');
        for (let y = 1; y < AL_H - 1; y++) {
          for (let x = 1; x < AL_W - 1; x++) {
            const idx = y * AL_W + x;
            if (alphaCopy[idx] !== 0) continue;
            if (
              alphaCopy[idx - 1] ||
              alphaCopy[idx + 1] ||
              alphaCopy[idx - AL_W] ||
              alphaCopy[idx + AL_W]
            ) {
              setPx(x, y, outRgb);
            }
          }
        }

        // ====================================================================
        // 8. FIRING BAYER-DITHERED MUZZLE BLOOM AT EXACT PROJECTED PRONG TIPS
        // ====================================================================
        if (firing) {
          const [mx, my] = arcLanceMeta.muzzle;
          const cx = Math.round(mx);
          const cy = Math.round(my);
          const cW = hexRgb('#ffffff');
          const cL = hexRgb('#bae6fd');
          const cM = hexRgb('#38bdf8');
          const cD = hexRgb('#0284c7');
          for (let y = Math.max(0, cy - 22); y < Math.min(AL_H, cy + 22); y++) {
            for (let x = Math.max(0, cx - 24); x < Math.min(AL_W, cx + 24); x++) {
              const d = Math.hypot(x - cx, y - cy);
              const bayer = ((x & 1) ^ (y & 1)) === 0;
              if (d < 5.2) {
                setPx(x, y, cW);
              } else if (d < 9.5) {
                setPx(x, y, bayer ? cW : cL);
              } else if (d < 15.0) {
                if (bayer || d < 11.8) setPx(x, y, cM);
              } else if (d < 20.0 && bayer && (x + y) % 3 === 0) {
                setPx(x, y, cD);
              }
            }
          }
          // Jagged electric forks radiating from the prong tips
          fillRectPx(cx - 16, cy - 3, 9, 2, '#ffffff');
          fillRectPx(cx - 3, cy - 14, 2, 9, '#bae6fd');
          fillRectPx(cx + 8, cy - 7, 8, 2, '#38bdf8');
          fillRectPx(cx - 12, cy + 7, 8, 2, '#bae6fd');
          fillRectPx(cx + 7, cy + 6, 9, 2, '#e0f2fe');
        }

        g.putImageData(img, 0, 0);
        return c;
      };`,
  },
  {
    name: 'export arcLanceMeta from megaPixelSprites return object',
    find: `        arcLanceIdle: buildArcLance(false),
        arcLanceFire: buildArcLance(true),`,
    replace: `        arcLanceIdle: buildArcLance(false),
        arcLanceFire: buildArcLance(true),
        arcLanceMeta,`,
  },
  {
    name: 'anchor Pass 4B Arc-Lance cleanly past right & bottom edges and use arcLanceMeta',
    find: `      const spr = mw!.fireFlash > 0.14 ? bank.arcLanceFire : bank.arcLanceIdle;
      const sw = spr.width * pxScale;
      const sh = spr.height * pxScale;
      const r = mw!.recoil ?? 0;
      const kick = Math.pow(r, 1.35);
      // Heavy two-handed carry sway & landing weight
      const strideX = Math.sin(state.swayPhase * 0.88) * 11.5;
      const strideY = Math.abs(Math.cos(state.swayPhase * 0.88)) * 10.5 + Math.sin(t * 1.85) * 2.1;
      const landDip = (cam.landingRecoil ?? 0) * 38;
      // Anchor low enough that extended sleeves/stock stay grounded below H=720 even on sway & recoil
      const rawX =
        (cam.isTouch ? 800 : 856) +
        state.weaponLagX * 0.85 +
        strideX +
        kick * 22;
      const rawY =
        792 +
        Math.max(-22, state.weaponLagY * 0.78) +
        strideY +
        landDip +
        kick * 36;
      const snapX = Math.round((rawX - sw * 0.5) / pxScale) * pxScale;
      const snapY = Math.round((rawY - sh) / pxScale) * pxScale;

      ctx.save();
      // Heavy straight-back shoulder slam + subtle muzzle-up kick (never lifts forearms off bottom edge)
      if (kick > 0.01) {
        const pivotX = snapX + sw * 0.78;
        const pivotY = snapY + sh * 0.96;
        ctx.translate(pivotX, pivotY);
        ctx.rotate(-kick * 0.032);
        const sc = 1 + kick * 0.075;
        ctx.scale(sc, sc);
        ctx.translate(-pivotX, -pivotY);
      }

      if (mw!.fireFlash > 0.04) {
        const fx = snapX + 42 * pxScale;
        const fy = snapY + 15 * pxScale;
        const grad = ctx.createRadialGradient(fx, fy, 6, fx, fy, 175 * mw!.fireFlash);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
        grad.addColorStop(0.28, 'rgba(186, 230, 253, 0.55)');
        grad.addColorStop(0.6, 'rgba(56, 189, 248, 0.22)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(fx - 185, fy - 185, 370, 370);
      }

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snapX, snapY, sw, sh);

      // Diegetic 4-cell capacitor LED strip along top receiver spine
      const chargeCount = Math.max(0, Math.min(4, Math.floor(mw!.charge ?? 0)));
      const flashHot = mw!.fireFlash > 0.14;
      for (let i = 0; i < 4; i++) {
        const lx = snapX + Math.round(78 + i * 4.8) * pxScale;
        const ly = snapY + Math.round(53 + i * 4.9) * pxScale;
        const lit = i < chargeCount;
        ctx.fillStyle = lit ? (flashHot ? '#fef08a' : '#38bdf8') : '#1e293b';
        ctx.fillRect(lx, ly, 5 * pxScale, 3 * pxScale);
        if (lit) {
          ctx.fillStyle = flashHot ? '#ffffff' : '#e0f2fe';
          ctx.fillRect(lx + pxScale, ly + pxScale, 3 * pxScale, pxScale);
        }
      }

      // Live electric static arc jumping between upper-left & upper-right prong tips
      if (chargeCount > 0 && !flashHot) {
        const tick = Math.floor(t * 16);
        const jitterA = ((tick * 13 + 5) % 5) - 2;
        const jitterB = ((tick * 29 + 3) % 5) - 2;
        const ax = snapX + (39 + jitterA) * pxScale;
        const ay = snapY + 13 * pxScale;
        const bx = snapX + (46 + jitterB) * pxScale;
        const by = snapY + 12 * pxScale;
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(ax, ay, 3 * pxScale, 2 * pxScale);
        ctx.fillRect(bx, by, 3 * pxScale, 2 * pxScale);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(Math.round((ax + bx) * 0.5), ay, 2 * pxScale, pxScale);
      }`,
    replace: `      const spr = mw!.fireFlash > 0.14 ? bank.arcLanceFire : bank.arcLanceIdle;
      const meta = bank.arcLanceMeta;
      const sw = spr.width * pxScale;
      const sh = spr.height * pxScale;
      const r = mw!.recoil ?? 0;
      const kick = Math.pow(r, 1.35);
      // Heavy two-handed carry sway & landing weight
      const strideX = Math.sin(state.swayPhase * 0.88) * 10.0;
      const strideY = Math.abs(Math.cos(state.swayPhase * 0.88)) * 9.5 + Math.sin(t * 1.85) * 2.0;
      const landDip = (cam.landingRecoil ?? 0) * 34;
      // Right edge at rest sits at 1360 (+80px past W=1280) and bottom at 800 (+80px past H=720)
      // so neither forearm nor rear stock can ever slice off inside the viewport
      const restLeft = cam.isTouch ? 548 : 580;
      const rawLeft =
        restLeft +
        Math.max(-44, Math.min(44, state.weaponLagX * 0.78)) +
        strideX +
        kick * 18;
      const rawTop =
        350 +
        Math.max(-24, Math.min(36, state.weaponLagY * 0.72)) +
        strideY +
        landDip +
        kick * 28;
      const snapX = Math.round(rawLeft / pxScale) * pxScale;
      const snapY = Math.round(rawTop / pxScale) * pxScale;

      ctx.save();
      // Shoulder-braced backward slam + subtle muzzle climb (pivoted off bottom-right so sleeves stay planted)
      if (kick > 0.01) {
        const pivotX = snapX + sw * 0.88;
        const pivotY = snapY + sh * 0.98;
        ctx.translate(pivotX, pivotY);
        ctx.rotate(-kick * 0.026);
        const sc = 1 + kick * 0.068;
        ctx.scale(sc, sc);
        ctx.translate(-pivotX, -pivotY);
      }

      if (mw!.fireFlash > 0.04) {
        const fx = snapX + Math.round(meta.muzzle[0]) * pxScale;
        const fy = snapY + Math.round(meta.muzzle[1]) * pxScale;
        const grad = ctx.createRadialGradient(fx, fy, 6, fx, fy, 170 * mw!.fireFlash);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
        grad.addColorStop(0.28, 'rgba(186, 230, 253, 0.55)');
        grad.addColorStop(0.6, 'rgba(56, 189, 248, 0.22)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(fx - 180, fy - 180, 360, 360);
      }

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snapX, snapY, sw, sh);

      // Diegetic 4-cell capacitor LED strip aligned directly onto projected top receiver spine
      const chargeCount = Math.max(0, Math.min(4, Math.floor(mw!.charge ?? 0)));
      const flashHot = mw!.fireFlash > 0.14;
      for (let i = 0; i < 4; i++) {
        const [lu, lv] = meta.leds[i];
        const cellW = (4 + (i >= 2 ? 1 : 0)) * pxScale;
        const cellH = (2 + (i >= 2 ? 1 : 0)) * pxScale;
        const lx = snapX + Math.round(lu) * pxScale - Math.round(cellW * 0.5);
        const ly = snapY + Math.round(lv) * pxScale - Math.round(cellH * 0.5);
        const lit = i < chargeCount;
        ctx.fillStyle = lit ? (flashHot ? '#fef08a' : '#38bdf8') : '#1e293b';
        ctx.fillRect(lx, ly, cellW, cellH);
        if (lit) {
          ctx.fillStyle = flashHot ? '#ffffff' : '#e0f2fe';
          ctx.fillRect(lx + pxScale, ly, Math.max(pxScale, cellW - pxScale * 2), pxScale);
        }
      }

      // Live electric static arc jumping between projected left & right rail tips
      if (chargeCount > 0 && !flashHot) {
        const tick = Math.floor(t * 16);
        const jitterY = ((tick * 13 + 5) % 3) - 1;
        const xL = snapX + Math.round(meta.prongL[0] + 2) * pxScale;
        const xR = snapX + Math.round(meta.prongR[0] - 2) * pxScale;
        const yMid = snapY + Math.round((meta.prongL[1] + meta.prongR[1]) * 0.5 + jitterY) * pxScale;
        const span = Math.max(pxScale * 3, xR - xL);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(xL, yMid, span, 2 * pxScale);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(xL + Math.round(span * 0.25), yMid, Math.max(pxScale, Math.round(span * 0.5)), pxScale);
      }`,
  },
]);
