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

// Read exact FOV_SCALE from fpsRenderer.ts so projectile muzzle projection is exact
const rendererSrc = fs.readFileSync('src/utils/fpsRenderer.ts', 'utf8');
const fovMatch = rendererSrc.match(/const\s+FOV_SCALE\s*=\s*([0-9.]+)/);
const FOV_SCALE = fovMatch ? parseFloat(fovMatch[1]) : 0.66;
console.log(`Detected FOV_SCALE = ${FOV_SCALE}`);

// Muzzle screen coordinates at rest (1280x720):
// AL_VPX=24, AL_VPY=12, AL_FOCAL=228, restLeft=568, restTop=344, pxScale=3
// muzzle 3D = (0.22, -0.155, 1.78) -> u=52.18, v=31.85 -> screen (724.5, 439.6)
const MUZZLE_NX = ((568 + (24 + (0.22 / 1.78) * 228) * 3) - 640) / 640;
const MUZZLE_NY = ((344 + (12 - (-0.155 / 1.78) * 228) * 3) - 360) / 720;
const SPAWN_DIST = 0.86;
const MUZZLE_RIGHT_OFF = +(MUZZLE_NX * FOV_SCALE * SPAWN_DIST).toFixed(4);
const MUZZLE_Z_DROP = +(MUZZLE_NY * SPAWN_DIST).toFixed(4);
console.log(`Muzzle spawn offsets @ d=${SPAWN_DIST}: rightOff=${MUZZLE_RIGHT_OFF}, zDrop=${MUZZLE_Z_DROP}`);

// 1. fpsRenderer.ts — cylindrical/beveled Arc-Lance, no right arm, natural left arm, vertical recoil, muzzle streak
patchFile('src/utils/fpsRenderer.ts', [
  {
    name: 'replace buildArcLance with rounded tubular geometry, natural left arm, no right arm',
    find: `      // True 1-point perspective pixel-art Arc-Lance (260x150 -> 780x450 at 3x scale)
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
        muzzle: projAL(0.22, -0.152, 1.71) as [number, number],
        prongL: projAL(0.162, -0.150, 1.73) as [number, number],
        prongR: projAL(0.278, -0.150, 1.73) as [number, number],
        leds: [0.91, 0.83, 0.75, 0.67].map((z) => projAL(0.22, -0.109, z) as [number, number]),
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

        // Helper: 2x2 pixel industrial hex rivet at a 3D surface point
        const drawRivet3D = (x: number, y: number, z: number) => {
          const [rx, ry] = projAL(x, y, z);
          const ix = Math.round(rx);
          const iy = Math.round(ry);
          setPx(ix, iy, hexRgb('#94a3b8'));
          setPx(ix + 1, iy, hexRgb('#64748b'));
          setPx(ix, iy + 1, hexRgb('#1e293b'));
          setPx(ix + 1, iy + 1, hexRgb('#0d1117'));
        };

        // Helper: panel seam line projected between two 3D points
        const drawSeam3D = (
          x0: number,
          y0: number,
          z0: number,
          x1: number,
          y1: number,
          z1: number,
          dark = '#111822',
          hi?: string
        ) => {
          const a = projAL(x0, y0, z0);
          const b = projAL(x1, y1, z1);
          drawLinePx(a[0], a[1], b[0], b[1], dark);
          if (hi) drawLinePx(a[0], a[1] + 1, b[0], b[1] + 1, hi);
        };

        // ====================================================================
        // 1. FORWARD FORKED TUNGSTEN RAIL PRONGS & PLASMA CHANNEL (z = 1.76 -> 1.36)
        // ====================================================================
        // Far (right) tungsten rail prong — wider fork for unmistakable silhouette
        drawBox3D(0.264, 0.300, -0.174, -0.130, 1.36, 1.75, {
          top: '#94a3b8',
          topDither: '#64748b',
          left: '#2b3748',
          rear: '#475569',
        });
        // Inner cyan electrode rail facing the plasma gap on the right prong
        fillPoly(
          [
            projAL(0.263, -0.160, 1.40),
            projAL(0.263, -0.160, 1.73),
            projAL(0.263, -0.142, 1.73),
            projAL(0.263, -0.142, 1.40),
          ],
          firing ? '#ffffff' : '#38bdf8'
        );
        // Bright beveled tungsten tip on right prong
        drawBox3D(0.266, 0.298, -0.168, -0.128, 1.68, 1.77, {
          top: '#e2e8f0',
          left: '#64748b',
        });

        // Central plasma accelerator trough & glowing guide strip
        drawBox3D(0.176, 0.264, -0.184, -0.156, 1.00, 1.66, {
          top: firing ? '#bae6fd' : '#182230',
          left: '#111822',
        });
        fillPoly(
          [
            projAL(0.202, -0.155, 1.04),
            projAL(0.202, -0.155, 1.64),
            projAL(0.238, -0.155, 1.64),
            projAL(0.238, -0.155, 1.04),
          ],
          firing ? '#ffffff' : '#0284c7',
          firing ? '#bae6fd' : '#38bdf8'
        );

        // Near (left) tungsten rail prong
        drawBox3D(0.140, 0.176, -0.174, -0.130, 1.36, 1.75, {
          top: '#94a3b8',
          topDither: '#cbd5e1',
          left: '#475569',
          rear: '#64748b',
        });
        drawBox3D(0.142, 0.174, -0.168, -0.128, 1.68, 1.77, {
          top: '#f8fafc',
          left: '#94a3b8',
        });

        // ====================================================================
        // 2. UNDER-BARREL RIBBED FOREGRIP & PROUD COPPER INDUCTION COILS
        // ====================================================================
        // Ribbed insulated under-barrel foregrip block
        drawBox3D(0.164, 0.276, -0.234, -0.180, 0.98, 1.44, {
          top: '#242e3b',
          left: '#151c24',
          rear: '#1c242f',
        });
        // Foregrip grip-rib grooves on left face
        for (let ri = 0; ri < 4; ri++) {
          const rz = 1.06 + ri * 0.085;
          drawSeam3D(0.163, -0.230, rz, 0.163, -0.184, rz, '#0a0e13', '#2a3442');
        }

        // Three heavy protruding copper induction coils (bulge wider than receiver so they read clearly!)
        const coilZs: [number, number][] = [
          [1.30, 1.38],
          [1.17, 1.25],
          [1.04, 1.12],
        ];
        for (const [zn, zf] of coilZs) {
          // Dark heatsink spacer collar
          drawBox3D(0.152, 0.288, -0.194, -0.126, zn - 0.018, zf + 0.018, {
            top: '#2b3644',
            left: '#19212b',
          });
          // Bulging wound copper induction ring
          drawBox3D(0.132, 0.308, -0.192, -0.114, zn, zf, {
            top: firing ? '#fbbf24' : '#e08a4c',
            topDither: firing ? '#fef08a' : '#c2692e',
            left: firing ? '#d97706' : '#96471d',
            rear: firing ? '#f59e0b' : '#b45a26',
          });
          // Copper winding turn line along each coil
          drawSeam3D(0.131, -0.188, (zn + zf) * 0.5, 0.131, -0.116, (zn + zf) * 0.5, '#59260d');
          drawSeam3D(0.134, -0.113, (zn + zf) * 0.5, 0.306, -0.113, (zn + zf) * 0.5, '#7c3614');
          // Top steel clamp bridge over coil spine
          drawBox3D(0.198, 0.242, -0.114, -0.107, zn, zf, {
            top: '#64748b',
            left: '#334155',
          });
        }

        // ====================================================================
        // 3. LEFT SUPPORT FOREARM & MATTE-CHARCOAL RUBBERIZED GLOVE
        //    (distinct warm-charcoal suit palette separated from cool gunmetal)
        // ====================================================================
        // Armored insulated left forearm sweeping cleanly from bottom edge up to wrist
        drawPrism3D(
          { x0: 0.005, x1: 0.095, y0: -0.375, y1: -0.282, z: 0.44 },
          { x0: 0.108, x1: 0.174, y0: -0.278, y1: -0.218, z: 0.92 },
          { top: '#2b2a2e', topDither: '#222125', left: '#18171a', right: '#151417' }
        );
        // Subtle fabric sleeve folds across left forearm
        drawSeam3D(0.042, -0.264, 0.62, 0.118, -0.254, 0.62, '#121114', '#39373d');
        drawSeam3D(0.072, -0.246, 0.76, 0.145, -0.236, 0.76, '#121114', '#39373d');

        // Industrial olive-slate wrist cuff + strap clasp
        drawBox3D(0.108, 0.186, -0.278, -0.212, 0.90, 0.99, {
          top: '#474c45',
          topDither: '#3b4039',
          left: '#2b2f2a',
          rear: '#353a33',
        });
        drawBox3D(0.106, 0.122, -0.252, -0.226, 0.92, 0.97, {
          top: '#8c6d46',
          left: '#5c462b',
        });

        // Heavy rubberized left glove palm cupping underneath foregrip
        drawBox3D(0.124, 0.274, -0.266, -0.212, 0.99, 1.24, {
          top: '#262529',
          topDither: '#1f1e22',
          left: '#161518',
          rear: '#1e1d21',
        });
        // Four clearly segmented gloved fingers gripping up the left-lower foregrip rail
        for (let fi = 0; fi < 4; fi++) {
          const fzn = 1.00 + fi * 0.056;
          drawBox3D(0.122, 0.166, -0.252, -0.204, fzn, fzn + 0.045, {
            top: '#3b393f',
            topDither: '#302e34',
            left: '#212024',
          });
        }
        // Distinct gloved left thumb pressed forward along the left foregrip cheek
        drawBox3D(0.126, 0.164, -0.208, -0.172, 0.97, 1.18, {
          top: '#45434a',
          topDither: '#38363c',
          left: '#252428',
          rear: '#2e2c31',
        });

        // ====================================================================
        // 4. HEAVY ARMORED MAIN RECEIVER CHASSIS (z = 1.02 -> 0.58)
        // ====================================================================
        // Lower receiver belly housing
        drawBox3D(0.156, 0.284, -0.234, -0.184, 0.58, 1.02, {
          top: '#25303d',
          left: '#161d26',
          rear: '#1d2632',
        });
        // Main heavy gunmetal receiver block
        drawBox3D(0.148, 0.292, -0.194, -0.118, 0.58, 1.02, {
          top: '#4b5869',
          topDither: '#3d4a5b',
          left: '#283341',
          rear: '#323f50',
        });
        // Forward receiver collar & front iron-sight ears framing the barrel
        drawBox3D(0.152, 0.174, -0.118, -0.102, 0.96, 1.02, {
          top: '#7c8ca1',
          left: '#3a4859',
          rear: '#4b5869',
        });
        drawBox3D(0.266, 0.288, -0.118, -0.102, 0.96, 1.02, {
          top: '#7c8ca1',
          left: '#334155',
          rear: '#4b5869',
        });

        // Top beveled capacitor deck & recessed LED channel
        drawBox3D(0.172, 0.268, -0.118, -0.108, 0.60, 0.98, {
          top: '#64748b',
          topDither: '#526175',
          left: '#334155',
          rear: '#475569',
        });
        fillPoly(
          [
            projAL(0.194, -0.107, 0.62),
            projAL(0.194, -0.107, 0.96),
            projAL(0.246, -0.107, 0.96),
            projAL(0.246, -0.107, 0.62),
          ],
          '#0d1117'
        );

        // Panel seam lines & corner hex rivets breaking up the flat top/side slabs
        drawSeam3D(0.150, -0.117, 0.78, 0.290, -0.117, 0.78, '#1a222d', '#64748b');
        drawSeam3D(0.147, -0.192, 0.78, 0.147, -0.120, 0.78, '#141b24');
        drawRivet3D(0.160, -0.117, 0.64);
        drawRivet3D(0.280, -0.117, 0.64);
        drawRivet3D(0.160, -0.117, 0.93);
        drawRivet3D(0.280, -0.117, 0.93);

        // Recessed glowing cooling louvers on left receiver flank
        for (let vi = 0; vi < 4; vi++) {
          const vz0 = 0.64 + vi * 0.084;
          const vz1 = vz0 + 0.052;
          fillPoly(
            [
              projAL(0.147, -0.168, vz0),
              projAL(0.147, -0.168, vz1),
              projAL(0.147, -0.130, vz1),
              projAL(0.147, -0.130, vz0),
            ],
            '#0d1117'
          );
          fillPoly(
            [
              projAL(0.146, -0.163, vz0 + 0.008),
              projAL(0.146, -0.163, vz1 - 0.008),
              projAL(0.146, -0.135, vz1 - 0.008),
              projAL(0.146, -0.135, vz0 + 0.008),
            ],
            firing ? '#38bdf8' : '#131d28',
            firing ? '#e0f2fe' : undefined
          );
        }

        // Exterior high-voltage cyan power conduit running along lower-left flank into the coils
        drawBox3D(0.136, 0.150, -0.184, -0.171, 0.61, 1.06, {
          top: firing ? '#e0f2fe' : '#38bdf8',
          left: firing ? '#7dd3fc' : '#0284c7',
          rear: '#0369a1',
        });
        // Two steel clamps strapping the power conduit to the hull
        for (const cz of [0.72, 0.90]) {
          drawBox3D(0.133, 0.152, -0.188, -0.168, cz, cz + 0.028, {
            top: '#64748b',
            left: '#334155',
          });
        }

        // Crisp amber/black hazard caution stripe plate on lower-left breech
        fillPoly(
          [
            projAL(0.147, -0.214, 0.62),
            projAL(0.147, -0.214, 0.86),
            projAL(0.147, -0.193, 0.86),
            projAL(0.147, -0.193, 0.62),
          ],
          '#0d1117'
        );
        for (let hi = 0; hi < 4; hi++) {
          const hz0 = 0.635 + hi * 0.056;
          fillPoly(
            [
              projAL(0.146, -0.211, hz0),
              projAL(0.146, -0.211, hz0 + 0.030),
              projAL(0.146, -0.196, hz0 + 0.044),
              projAL(0.146, -0.196, hz0 + 0.014),
            ],
            '#d97706',
            '#f59e0b'
          );
        }

        // ====================================================================
        // 5. CARVED GRIP WAIST & HEAVY REAR BATTERY STOCK (z = 0.58 -> 0.22)
        // ====================================================================
        // Narrowed pistol-grip neck (carves space so the right hand visibly wraps it!)
        drawBox3D(0.178, 0.262, -0.204, -0.138, 0.42, 0.59, {
          top: '#2e3a4a',
          left: '#1b232e',
          rear: '#232d3b',
        });
        // Pistol grip descending under the waist
        drawBox3D(0.186, 0.254, -0.320, -0.200, 0.44, 0.57, {
          top: '#181f29',
          left: '#121820',
        });
        // Rear flared shoulder stock & battery block behind the hand (z = 0.22..0.43)
        drawBox3D(0.160, 0.282, -0.218, -0.126, 0.22, 0.43, {
          top: '#3d4a5c',
          topDither: '#313d4d',
          left: '#1f2834',
          rear: '#283341',
        });
        // Raised top cheek-rest rail + rivets on rear stock
        drawBox3D(0.178, 0.264, -0.128, -0.116, 0.22, 0.42, {
          top: '#59697d',
          topDither: '#4b5869',
          left: '#2b3644',
        });
        drawSeam3D(0.162, -0.125, 0.33, 0.280, -0.125, 0.33, '#141b24', '#64748b');
        drawRivet3D(0.170, -0.125, 0.39);
        drawRivet3D(0.272, -0.125, 0.39);

        // ====================================================================
        // 6. RIGHT TRIGGER HAND & MATTE-CHARCOAL GLOVE (visibly clasping grip waist)
        // ====================================================================
        // Distinct right gloved thumb wrapping clearly OVER the left-top ridge of the waist
        drawBox3D(0.158, 0.224, -0.156, -0.120, 0.45, 0.56, {
          top: '#47454c',
          topDither: '#3a383e',
          left: '#242327',
          rear: '#302e34',
        });
        // Thumb knuckle crease highlight
        drawSeam3D(0.162, -0.119, 0.50, 0.220, -0.119, 0.50, '#18171a', '#59565f');

        // Right gloved hand back & armored knuckle pad gripping the right flank of the waist
        drawBox3D(0.236, 0.324, -0.242, -0.130, 0.41, 0.55, {
          top: '#38363c',
          topDither: '#2d2b30',
          left: '#201f23',
          rear: '#28272c',
        });
        // Three segmented gloved fingers curling downward along the grip
        for (let rf = 0; rf < 3; rf++) {
          const ry0 = -0.236 + rf * 0.033;
          drawBox3D(0.232, 0.316, ry0, ry0 + 0.025, 0.43, 0.53, {
            top: '#49474f',
            topDither: '#3b3940',
            left: '#242327',
          });
        }

        // Olive-slate armored right wrist cuff (clearly separates hand from forearm & stock)
        drawBox3D(0.258, 0.354, -0.252, -0.146, 0.35, 0.43, {
          top: '#474c45',
          topDither: '#3b4039',
          left: '#2b2f2a',
          rear: '#353a33',
        });

        // Heavy matte-charcoal right forearm sweeping cleanly off bottom-right corner
        drawPrism3D(
          { x0: 0.270, x1: 0.386, y0: -0.264, y1: -0.156, z: 0.36 },
          { x0: 0.375, x1: 0.565, y0: -0.315, y1: -0.186, z: 0.17 },
          { top: '#2b2a2e', topDither: '#222125', left: '#18171a', right: '#151417' }
        );
        // Solid corner anchor fill so extreme leftward sway never exposes a right/bottom seam
        fillPoly(
          [
            projAL(0.275, -0.178, 0.37),
            [AL_W, 102],
            [AL_W, AL_H],
            [172, AL_H],
            projAL(0.238, -0.255, 0.42),
          ],
          '#1b1a1e',
          '#242328'
        );`,
    replace: `      // True 1-point perspective pixel-art Arc-Lance (264x160 -> 792x480 at 3x scale)
      // Cylindrical & chamfered rifle silhouette (HL1/MP40 posture: left support arm only, sleek stock off bottom-right)
      const AL_W = 264;
      const AL_H = 160;
      const AL_VPX = 24;
      const AL_VPY = 12;
      const AL_FOCAL = 228;
      const projAL = (x: number, y: number, z: number): [number, number] => [
        AL_VPX + (x / z) * AL_FOCAL,
        AL_VPY - (y / z) * AL_FOCAL,
      ];

      const arcLanceMeta = {
        muzzle: projAL(0.22, -0.155, 1.78) as [number, number],
        prongL: projAL(0.168, -0.152, 1.80) as [number, number],
        prongR: projAL(0.272, -0.152, 1.80) as [number, number],
        leds: [0.91, 0.82, 0.73, 0.64].map((z) => projAL(0.22, -0.091, z) as [number, number]),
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

        // Smooth cylindrical/elliptical 3D tube with soft directional shading (eliminates boxy edges)
        const drawTube3D = (
          a: { cx: number; cy: number; rx: number; ry: number; z: number },
          b: { cx: number; cy: number; rx: number; ry: number; z: number },
          ramp: string[],
          segs = 12,
          capNear?: string
        ) => {
          const lx = -0.32;
          const ly = 0.88;
          const lz = -0.35;
          const faces: { pts: [number, number][]; depth: number; lum: number }[] = [];
          for (let i = 0; i < segs; i++) {
            const t0 = (i / segs) * Math.PI * 2;
            const t1 = ((i + 1) / segs) * Math.PI * 2;
            const tm = (t0 + t1) * 0.5;
            const nx = Math.cos(tm);
            const ny = Math.sin(tm);
            // Backface cull approximate against camera at origin
            const mx = (a.cx + b.cx) * 0.5 + nx * (a.rx + b.rx) * 0.5;
            const my = (a.cy + b.cy) * 0.5 + ny * (a.ry + b.ry) * 0.5;
            const mz = (a.z + b.z) * 0.5;
            if (nx * -mx + ny * -my < -0.05) continue;

            const p0 = projAL(a.cx + Math.cos(t0) * a.rx, a.cy + Math.sin(t0) * a.ry, a.z);
            const p1 = projAL(a.cx + Math.cos(t1) * a.rx, a.cy + Math.sin(t1) * a.ry, a.z);
            const p2 = projAL(b.cx + Math.cos(t1) * b.rx, b.cy + Math.sin(t1) * b.ry, b.z);
            const p3 = projAL(b.cx + Math.cos(t0) * b.rx, b.cy + Math.sin(t0) * b.ry, b.z);
            const lum = Math.max(0, Math.min(1, (nx * lx + ny * ly - 0.1 * lz) * 0.5 + 0.52));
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
          if (capNear) {
            const capPts: [number, number][] = [];
            for (let i = 0; i < segs; i++) {
              const t0 = (i / segs) * Math.PI * 2;
              capPts.push(projAL(a.cx + Math.cos(t0) * a.rx, a.cy + Math.sin(t0) * a.ry, a.z));
            }
            fillPoly(capPts, capNear);
          }
        };

        // Soft-edged 3D beveled box (internal edges stay clean metallic tones, never heavy cartoon borders)
        const drawBox3D = (
          x0: number,
          x1: number,
          y0: number,
          y1: number,
          zNear: number,
          zFar: number,
          cols: { top: string; left: string; rear?: string; right?: string; edge?: string; topDither?: string }
        ) => {
          const e = cols.edge;
          const nBL = projAL(x0, y0, zNear);
          const nBR = projAL(x1, y0, zNear);
          const nTL = projAL(x0, y1, zNear);
          const nTR = projAL(x1, y1, zNear);
          const fBL = projAL(x0, y0, zFar);
          const fBR = projAL(x1, y0, zFar);
          const fTL = projAL(x0, y1, zFar);
          const fTR = projAL(x1, y1, zFar);

          if (cols.right) fillPoly([nBR, fBR, fTR, nTR], cols.right, undefined, e);
          fillPoly([nBL, fBL, fTL, nTL], cols.left, undefined, e);
          fillPoly([nTL, fTL, fTR, nTR], cols.top, cols.topDither, e);
          if (cols.rear) fillPoly([nBL, nBR, nTR, nTL], cols.rear, undefined, e);
        };

        const drawSeam3D = (
          x0: number,
          y0: number,
          z0: number,
          x1: number,
          y1: number,
          z1: number,
          dark = '#141c26',
          hi?: string
        ) => {
          const a = projAL(x0, y0, z0);
          const b = projAL(x1, y1, z1);
          drawLinePx(a[0], a[1], b[0], b[1], dark);
          if (hi) drawLinePx(a[0], a[1] + 1, b[0], b[1] + 1, hi);
        };

        const drawRivet3D = (x: number, y: number, z: number) => {
          const [rx, ry] = projAL(x, y, z);
          const ix = Math.round(rx);
          const iy = Math.round(ry);
          setPx(ix, iy, hexRgb('#94a3b8'));
          setPx(ix + 1, iy, hexRgb('#64748b'));
          setPx(ix, iy + 1, hexRgb('#1e293b'));
        };

        const STEEL_RAMP = ['#141a22', '#202936', '#313e4f', '#46566a', '#64768c', '#8fa2b8'];
        const DARK_STEEL = ['#10151c', '#1a222d', '#283342', '#394759', '#526378'];
        const COPPER_RAMP = firing
          ? ['#6b2908', '#9a3c0c', '#c75916', '#ea8424', '#fbbf24', '#fef08a']
          : ['#471d0b', '#6d2f12', '#94431a', '#bc5f29', '#dc8243', '#f2b179'];
        const GLOVE_RAMP = ['#101013', '#19181c', '#252429', '#343239', '#46434c'];
        const CUFF_RAMP = ['#24201a', '#3d3428', '#5c4b36', '#7d6444', '#a18258'];

        // ====================================================================
        // 1. FORWARD STREAMLINED RAIL PRONGS, FRONT SIGHT & PLASMA BORE (z=1.82->1.40)
        // ====================================================================
        // Cylindrical inner plasma accelerator barrel
        drawTube3D(
          { cx: 0.22, cy: -0.156, rx: 0.026, ry: 0.024, z: 1.38 },
          { cx: 0.22, cy: -0.156, rx: 0.022, ry: 0.020, z: 1.73 },
          firing ? ['#0369a1', '#0ea5e9', '#38bdf8', '#bae6fd', '#ffffff'] : DARK_STEEL,
          10
        );

        // Far (right) tapered tungsten rail prong
        drawTube3D(
          { cx: 0.272, cy: -0.152, rx: 0.015, ry: 0.017, z: 1.38 },
          { cx: 0.270, cy: -0.152, rx: 0.011, ry: 0.012, z: 1.81 },
          STEEL_RAMP,
          8
        );
        // Inner cyan electrode rail on right prong
        fillPoly(
          [
            projAL(0.258, -0.158, 1.42),
            projAL(0.258, -0.158, 1.79),
            projAL(0.258, -0.145, 1.79),
            projAL(0.258, -0.145, 1.42),
          ],
          firing ? '#ffffff' : '#38bdf8'
        );

        // Glowing central plasma guide channel
        fillPoly(
          [
            projAL(0.204, -0.140, 1.38),
            projAL(0.204, -0.140, 1.72),
            projAL(0.236, -0.140, 1.72),
            projAL(0.236, -0.140, 1.38),
          ],
          firing ? '#ffffff' : '#0284c7',
          firing ? '#bae6fd' : '#38bdf8'
        );

        // Near (left) tapered tungsten rail prong
        drawTube3D(
          { cx: 0.168, cy: -0.152, rx: 0.015, ry: 0.017, z: 1.38 },
          { cx: 0.170, cy: -0.152, rx: 0.011, ry: 0.012, z: 1.81 },
          STEEL_RAMP,
          8
        );

        // Sleek tapered front iron-sight post (echoes M16/MP40 rifle silhouette)
        fillPoly(
          [
            projAL(0.212, -0.130, 1.50),
            projAL(0.228, -0.130, 1.50),
            projAL(0.224, -0.095, 1.54),
            projAL(0.216, -0.095, 1.54),
          ],
          '#4b5c70',
          '#334155',
          '#111822'
        );
        fillPoly(
          [
            projAL(0.212, -0.130, 1.50),
            projAL(0.216, -0.095, 1.54),
            projAL(0.216, -0.095, 1.59),
            projAL(0.212, -0.130, 1.59),
          ],
          '#273342'
        );

        // ====================================================================
        // 2. CYLINDRICAL RIBBED HANDGUARD & THREE ROUND COPPER INDUCTION COILS
        // ====================================================================
        // Lower cylindrical ribbed handguard shroud (where left hand cradles underneath)
        drawTube3D(
          { cx: 0.22, cy: -0.184, rx: 0.056, ry: 0.044, z: 0.98 },
          { cx: 0.22, cy: -0.174, rx: 0.046, ry: 0.036, z: 1.46 },
          DARK_STEEL,
          12
        );
        // Upper cylindrical barrel jacket underneath the copper coils
        drawTube3D(
          { cx: 0.22, cy: -0.154, rx: 0.052, ry: 0.044, z: 0.98 },
          { cx: 0.22, cy: -0.154, rx: 0.044, ry: 0.038, z: 1.44 },
          STEEL_RAMP,
          12
        );

        // Three genuine ROUND bulging copper induction coils (far to near)
        const coilRings: [number, number][] = [
          [1.32, 1.40],
          [1.19, 1.27],
          [1.06, 1.14],
        ];
        for (const [zn, zf] of coilRings) {
          // Dark machined cooling collar
          drawTube3D(
            { cx: 0.22, cy: -0.154, rx: 0.056, ry: 0.047, z: zn - 0.015 },
            { cx: 0.22, cy: -0.154, rx: 0.056, ry: 0.047, z: zf + 0.015 },
            DARK_STEEL,
            12
          );
          // Wound cylindrical copper induction ring
          drawTube3D(
            { cx: 0.22, cy: -0.154, rx: 0.068, ry: 0.056, z: zn },
            { cx: 0.22, cy: -0.154, rx: 0.066, ry: 0.055, z: zf },
            COPPER_RAMP,
            14
          );
          // Slim top steel tension strap across the crown of each copper ring
          drawBox3D(0.206, 0.234, -0.100, -0.094, zn, zf, {
            top: '#64748b',
            left: '#334155',
          });
        }

        // ====================================================================
        // 3. LEFT SUPPORT ARM & GLOVED HAND (diagonally cradling under handguard
        //    from bottom-center-left — directly matching HL1 M16 / MP40 posture)
        // ====================================================================
        // Gloved fingers cupping the far-lower curve of the handguard
        drawTube3D(
          { cx: 0.195, cy: -0.228, rx: 0.052, ry: 0.024, z: 1.00 },
          { cx: 0.205, cy: -0.216, rx: 0.048, ry: 0.022, z: 1.24 },
          GLOVE_RAMP,
          10
        );
        // Sculpted curved left thumb wrapping naturally up the left side of the handguard
        drawTube3D(
          { cx: 0.154, cy: -0.205, rx: 0.018, ry: 0.016, z: 0.99 },
          { cx: 0.152, cy: -0.172, rx: 0.014, ry: 0.013, z: 1.19 },
          GLOVE_RAMP,
          8
        );
        // Gloved palm heel bridging wrist into the underside of the foregrip
        drawTube3D(
          { cx: 0.148, cy: -0.244, rx: 0.044, ry: 0.032, z: 0.93 },
          { cx: 0.172, cy: -0.222, rx: 0.046, ry: 0.028, z: 1.06 },
          GLOVE_RAMP,
          10
        );
        // Ridged bronze-olive industrial wrist cuff (clean contrast separating limb from weapon)
        drawTube3D(
          { cx: 0.118, cy: -0.266, rx: 0.052, ry: 0.042, z: 0.80 },
          { cx: 0.146, cy: -0.244, rx: 0.047, ry: 0.036, z: 0.94 },
          CUFF_RAMP,
          12
        );
        // Dark ribbed vent slits along the armored wrist cuff (nod to classic suit cuff detail)
        for (let ci = 0; ci < 3; ci++) {
          const cz = 0.83 + ci * 0.034;
          drawSeam3D(0.088 + ci * 0.008, -0.254 + ci * 0.006, cz, 0.132 + ci * 0.008, -0.228 + ci * 0.006, cz, '#181410');
        }
        // Tapered heavy suit forearm sweeping smoothly from bottom-center-left up into the cuff
        drawTube3D(
          { cx: -0.025, cy: -0.370, rx: 0.072, ry: 0.058, z: 0.34 },
          { cx: 0.118, cy: -0.266, rx: 0.050, ry: 0.040, z: 0.81 },
          GLOVE_RAMP,
          12
        );
        // Diagonal cuff-seam highlight ring
        drawSeam3D(0.084, -0.244, 0.81, 0.155, -0.236, 0.81, '#12100e', '#8c724d');

        // ====================================================================
        // 4. SCULPTED ROUNDED RECEIVER & ELEVATED CAPACITOR RAIL BRIDGE (z=1.02->0.54)
        // ====================================================================
        // Lower contoured magazine/battery well
        drawTube3D(
          { cx: 0.22, cy: -0.205, rx: 0.054, ry: 0.034, z: 0.56 },
          { cx: 0.22, cy: -0.196, rx: 0.052, ry: 0.034, z: 1.00 },
          DARK_STEEL,
          10
        );
        // Main rounded-octagonal upper receiver tube (smooth shading, no boxy brick edges)
        drawTube3D(
          { cx: 0.22, cy: -0.156, rx: 0.068, ry: 0.050, z: 0.54 },
          { cx: 0.22, cy: -0.154, rx: 0.064, ry: 0.048, z: 1.02 },
          STEEL_RAMP,
          12
        );

        // Recessed high-voltage cyan conduit tube hugging the left flank into the copper coils
        drawTube3D(
          { cx: 0.152, cy: -0.168, rx: 0.009, ry: 0.009, z: 0.60 },
          { cx: 0.154, cy: -0.166, rx: 0.008, ry: 0.008, z: 1.07 },
          firing ? ['#7dd3fc', '#bae6fd', '#e0f2fe', '#ffffff'] : ['#0369a1', '#0284c7', '#38bdf8', '#bae6fd'],
          8
        );
        // Two slim machined clamps holding the conduit
        for (const cz of [0.71, 0.90]) {
          drawTube3D(
            { cx: 0.153, cy: -0.167, rx: 0.013, ry: 0.013, z: cz },
            { cx: 0.153, cy: -0.167, rx: 0.013, ry: 0.013, z: cz + 0.025 },
            STEEL_RAMP,
            8
          );
        }

        // Subtle cooling slots recessed along the upper-left chamfer of the receiver
        for (let vi = 0; vi < 4; vi++) {
          const vz0 = 0.63 + vi * 0.082;
          const vz1 = vz0 + 0.044;
          fillPoly(
            [
              projAL(0.162, -0.144, vz0),
              projAL(0.162, -0.144, vz1),
              projAL(0.174, -0.124, vz1),
              projAL(0.174, -0.124, vz0),
            ],
            firing ? '#38bdf8' : '#0f1620',
            firing ? '#e0f2fe' : undefined
          );
        }

        // Elevated carry/capacitor bridge rail on top of receiver (with real front & rear pillars!)
        // Front sight-bridge pillar
        drawBox3D(0.194, 0.246, -0.114, -0.095, 0.94, 1.00, {
          top: '#64748b',
          left: '#2b3748',
          rear: '#3b4a5e',
        });
        // Rear sight-bridge pillar
        drawBox3D(0.192, 0.248, -0.116, -0.095, 0.57, 0.63, {
          top: '#64748b',
          left: '#2b3748',
          rear: '#3b4a5e',
        });
        // Top beveled capacitor spine spanning the pillars (leaving a real hollow shadow gap beneath!)
        drawBox3D(0.190, 0.250, -0.099, -0.089, 0.57, 1.00, {
          top: '#6e8096',
          topDither: '#58697d',
          left: '#2f3d4f',
          rear: '#445468',
        });
        // Recessed dark LED channel along the bridge crown
        fillPoly(
          [
            projAL(0.203, -0.088, 0.60),
            projAL(0.203, -0.088, 0.96),
            projAL(0.237, -0.088, 0.96),
            projAL(0.237, -0.088, 0.60),
          ],
          '#0d1117'
        );

        // Subtle panel seam & rivets on receiver
        drawSeam3D(0.162, -0.145, 0.78, 0.168, -0.185, 0.78, '#141c26', '#4b5c70');
        drawRivet3D(0.182, -0.112, 0.66);
        drawRivet3D(0.258, -0.112, 0.66);
        drawRivet3D(0.182, -0.112, 0.92);

        // ====================================================================
        // 5. SLEEK TUBULAR BUFFER NECK & SHOULDER STOCK (NO RIGHT ARM!)
        //    Sweeps cleanly off the bottom-right corner like the HL1/MP40 refs
        // ====================================================================
        // Machined locking ring collar behind the receiver
        drawTube3D(
          { cx: 0.22, cy: -0.158, rx: 0.062, ry: 0.048, z: 0.48 },
          { cx: 0.22, cy: -0.156, rx: 0.068, ry: 0.050, z: 0.55 },
          DARK_STEEL,
          12
        );
        // Smooth cylindrical rear stock / buffer tube tapering continuously off bottom-right
        drawTube3D(
          { cx: 0.22, cy: -0.166, rx: 0.072, ry: 0.058, z: 0.16 },
          { cx: 0.22, cy: -0.158, rx: 0.056, ry: 0.044, z: 0.49 },
          STEEL_RAMP,
          14
        );
        // Slim top cheek-rib running along the rear stock tube
        drawBox3D(0.204, 0.236, -0.116, -0.106, 0.18, 0.49, {
          top: '#64768c',
          topDither: '#4f6075',
          left: '#2b3644',
        });
        // Subtle lower stock swell running cleanly into the bottom-right corner
        drawTube3D(
          { cx: 0.22, cy: -0.215, rx: 0.054, ry: 0.048, z: 0.16 },
          { cx: 0.22, cy: -0.184, rx: 0.044, ry: 0.036, z: 0.46 },
          DARK_STEEL,
          10
        );`,
  },
  {
    name: 'allow MEGA_PROJ to render right out of the barrel mouth cleanly',
    find: `      // Skip drawing player bolts inside 0.68u so they exit cleanly past the muzzle flash without popping huge
      if (pr.owner === 'PLAYER' && dist < 0.68) continue;
      const spr = isSpark
        ? megaSprites.arcSparkRaw
        : pr.owner === 'PLAYER'
          ? megaSprites.arcBoltRaw
          : megaSprites.enemyPulseRaw;
      const nearRamp = pr.owner === 'PLAYER' ? Math.min(1, (dist - 0.68) / 0.45) : 1;
      const sparkScale = isSpark
        ? 0.14 + Math.min(1, pr.life / 0.16) * 0.22
        : pr.owner === 'PLAYER'
          ? 0.11 + nearRamp * 0.11
          : 0.20;`,
    replace: `      // Skip drawing player bolts only when practically inside the visor (< 0.50u)
      if (pr.owner === 'PLAYER' && dist < 0.50) continue;
      const spr = isSpark
        ? megaSprites.arcSparkRaw
        : pr.owner === 'PLAYER'
          ? megaSprites.arcBoltRaw
          : megaSprites.enemyPulseRaw;
      const nearRamp = pr.owner === 'PLAYER' ? Math.min(1, (dist - 0.50) / 0.55) : 1;
      const sparkScale = isSpark
        ? 0.14 + Math.min(1, pr.life / 0.16) * 0.22
        : pr.owner === 'PLAYER'
          ? 0.10 + nearRamp * 0.12
          : 0.20;`,
  },
  {
    name: 'switch Pass 4B Arc-Lance to vertical-first recoil, new anchor & 1-frame muzzle plasma streak',
    find: `      const r = mw!.recoil ?? 0;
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
      }`,
    replace: `      const r = mw!.recoil ?? 0;
      // Vertical-first recoil: crisp upward muzzle climb, then slight heavy settle-down dip
      const upSnap = Math.pow(r, 1.45);
      const settleDip = Math.sin(r * Math.PI) * (1 - r) * 16;
      // Heavy two-handed carry sway & landing weight
      const strideX = Math.sin(state.swayPhase * 0.88) * 9.0;
      const strideY = Math.abs(Math.cos(state.swayPhase * 0.88)) * 9.0 + Math.sin(t * 1.85) * 2.0;
      const landDip = (cam.landingRecoil ?? 0) * 32;
      // Right edge sits at 1360 (+80px past W=1280) and bottom at 824 (+104px past H=720)
      // so vertical muzzle climb & sway never lift the forearm or rear stock off screen
      const restLeft = cam.isTouch ? 536 : 568;
      const rawLeft =
        restLeft +
        Math.max(-38, Math.min(38, state.weaponLagX * 0.72)) +
        strideX +
        upSnap * 5;
      const rawTop =
        344 +
        Math.max(-22, Math.min(34, state.weaponLagY * 0.7)) +
        strideY +
        landDip -
        upSnap * 24 +
        settleDip;
      const snapX = Math.round(rawLeft / pxScale) * pxScale;
      const snapY = Math.round(rawTop / pxScale) * pxScale;

      ctx.save();
      // Positive (clockwise) rotation around rear stock pivot drives the muzzle sharply UPWARD
      if (upSnap > 0.008) {
        const pivotX = snapX + sw * 0.90;
        const pivotY = snapY + sh * 0.92;
        ctx.translate(pivotX, pivotY);
        ctx.rotate(upSnap * 0.072);
        const sc = 1 + upSnap * 0.048;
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

        // 1-frame bright plasma ejection lance connecting the barrel mouth toward the crosshair
        if (mw!.fireFlash > 0.52) {
          const streakAlpha = Math.min(1, (mw!.fireFlash - 0.52) / 0.42);
          ctx.save();
          ctx.globalAlpha = streakAlpha * 0.9;
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + (640 - fx) * 0.72, fy + (360 - fy) * 0.72);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + (640 - fx) * 0.65, fy + (360 - fy) * 0.65);
          ctx.stroke();
          ctx.restore();
        }
      }`,
  },
]);

// 2. FirstPersonTestScreen.tsx — spawn projectile cleanly at projected barrel mouth with point-blank wall guard
patchFile('src/components/FirstPersonTestScreen.tsx', [
  {
    name: 'spawn bolt at projected barrel mouth with wall guard',
    find: `    // True 3D aim: converge from barrel tips onto exact crosshair height (eyeZ + pitch * range)
    const eyeZ = cam.eyeZ ?? 0.5;
    const rightX = -dirY;
    const rightY = dirX;
    const sx = cam.x + dirX * 0.36 + rightX * 0.08;
    const sy = cam.y + dirY * 0.36 + rightY * 0.08;
    const sz = eyeZ - 0.04;
    const range = 14.0;
    const tx = cam.x + dirX * range;
    const ty = cam.y + dirY * range;
    const tz = eyeZ + cam.pitch * range;
    const hLen = Math.hypot(tx - sx, ty - sy) || 1;
    const speed = 24.5;
    megaProjectilesRef.current.push({
      id: \`p-\${performance.now()}-\${Math.random()}\`,
      owner: 'PLAYER',
      x: sx,
      y: sy,
      z: sz,
      vx: ((tx - sx) / hLen) * speed,
      vy: ((ty - sy) / hLen) * speed,
      vz: ((tz - sz) / hLen) * speed,
      life: 1.2,
    });`,
    replace: `    // True 3D barrel-mouth spawn: matches exact screen muzzle position at d=${SPAWN_DIST}u and converges onto crosshair
    const eyeZ = cam.eyeZ ?? 0.5;
    const rightX = -dirY;
    const rightY = dirX;
    const curGrid = liveGeoRef.current.grid;
    const mwG = curGrid[0]?.length || 32;
    const mhG = curGrid.length || 32;

    // Point-blank safety: if standing flush against a wall/enemy inside barrel length, clamp spawn so it never tunnels
    let spawnDist = ${SPAWN_DIST};
    for (let s = 1; s <= 4; s++) {
      const testD = (${SPAWN_DIST} * s) / 4;
      const frac = testD / ${SPAWN_DIST};
      const testX = cam.x + dirX * testD + rightX * (${MUZZLE_RIGHT_OFF} * frac);
      const testY = cam.y + dirY * testD + rightY * (${MUZZLE_RIGHT_OFF} * frac);
      const tgx = Math.floor(testX);
      const tgy = Math.floor(testY);
      const blocked =
        tgx < 0 || tgy < 0 || tgx >= mwG || tgy >= mhG || ((curGrid[tgy]?.[tgx] ?? 1) !== 0 && (curGrid[tgy]?.[tgx] ?? 1) !== 3);
      if (blocked) {
        spawnDist = Math.max(0.18, testD - 0.14);
        break;
      }
      const nearEnemy = megaEnemiesRef.current.some(
        (en) => en.state !== 'DEAD' && Math.hypot(en.x - testX, en.y - testY) < 0.58
      );
      if (nearEnemy) {
        spawnDist = Math.max(0.24, testD - 0.12);
        break;
      }
    }

    const dRatio = spawnDist / ${SPAWN_DIST};
    const sx = cam.x + dirX * spawnDist + rightX * (${MUZZLE_RIGHT_OFF} * dRatio);
    const sy = cam.y + dirY * spawnDist + rightY * (${MUZZLE_RIGHT_OFF} * dRatio);
    const sz = eyeZ + cam.pitch * spawnDist - ${MUZZLE_Z_DROP} * dRatio;
    const range = 14.0;
    const tx = cam.x + dirX * range;
    const ty = cam.y + dirY * range;
    const tz = eyeZ + cam.pitch * range;
    const hLen = Math.hypot(tx - sx, ty - sy) || 1;
    const speed = 26.0;
    megaProjectilesRef.current.push({
      id: \`p-\${performance.now()}-\${Math.random()}\`,
      owner: 'PLAYER',
      x: sx,
      y: sy,
      z: sz,
      vx: ((tx - sx) / hLen) * speed,
      vy: ((ty - sy) / hLen) * speed,
      vz: ((tz - sz) / hLen) * speed,
      life: 1.15,
    });`,
  },
]);
