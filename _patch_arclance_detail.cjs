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
  'update arcLanceMeta prong coordinates for wider forked rails',
  `      const arcLanceMeta = {
        muzzle: projAL(0.22, -0.155, 1.66) as [number, number],
        prongL: projAL(0.172, -0.155, 1.69) as [number, number],
        prongR: projAL(0.268, -0.155, 1.69) as [number, number],
        leds: [0.90, 0.82, 0.74, 0.66].map((z) => projAL(0.22, -0.109, z) as [number, number]),
      };`,
  `      const arcLanceMeta = {
        muzzle: projAL(0.22, -0.152, 1.71) as [number, number],
        prongL: projAL(0.162, -0.150, 1.73) as [number, number],
        prongR: projAL(0.278, -0.150, 1.73) as [number, number],
        leds: [0.91, 0.83, 0.75, 0.67].map((z) => projAL(0.22, -0.109, z) as [number, number]),
      };`
);

replaceExact(
  'refine Arc-Lance geometry, coils, rivets, conduit & separated matte-charcoal gloves',
  `        // ====================================================================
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
        );`,
  `        // Helper: 2x2 pixel industrial hex rivet at a 3D surface point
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
        );`
);

fs.writeFileSync(filePath, src, 'utf8');
console.log('OK: refined Arc-Lance details in src/utils/fpsRenderer.ts');
