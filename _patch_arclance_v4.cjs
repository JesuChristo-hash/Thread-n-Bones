const fs = require('fs');

function patchFile(filePath, replacements) {
  let src = fs.readFileSync(filePath, 'utf8');
  for (const { name, find, replace } of replacements) {
    if (find instanceof RegExp) {
      if (!find.test(src)) {
        throw new Error(`[${filePath}] Regex anchor not found: ${name}`);
      }
      src = src.replace(find, replace);
    } else {
      if (!src.includes(find)) {
        throw new Error(`[${filePath}] Anchor not found: ${name}`);
      }
      src = src.replace(find, replace);
    }
  }
  fs.writeFileSync(filePath, src, 'utf8');
  console.log(`OK: ${filePath}`);
}

const rendererSrc = fs.readFileSync('src/utils/fpsRenderer.ts', 'utf8');
const fovMatch = rendererSrc.match(/const\s+FOV_SCALE\s*=\s*([0-9.]+)/);
const FOV_SCALE = fovMatch ? parseFloat(fovMatch[1]) : 0.66;

// Vanishing point locked dead-center on (640, 360):
// restLeft=568, AL_VPX=24 -> 568+72=640; restTop=336, AL_VPY=8 -> 336+24=360
// muzzle = projAL(0.22, -0.152, 1.86) -> u=50.97, v=26.63 -> screen (720.9, 415.9)
const MUZZLE_NX = ((568 + (24 + (0.22 / 1.86) * 228) * 3) - 640) / 640;
const MUZZLE_NY = ((336 + (8 - (-0.152 / 1.86) * 228) * 3) - 360) / 720;
const SPAWN_DIST = 1.05;
const MUZZLE_RIGHT_OFF = +(MUZZLE_NX * FOV_SCALE * SPAWN_DIST).toFixed(4);
const MUZZLE_Z_DROP = +(MUZZLE_NY * SPAWN_DIST).toFixed(4);
console.log(`FOV_SCALE=${FOV_SCALE}, rightOff=${MUZZLE_RIGHT_OFF}, zDrop=${MUZZLE_Z_DROP}`);

// 1. fpsRenderer.ts — underside ammo cartridge, taller hollow bridge, clean open fork gap, behind-sprite flash & arc
patchFile('src/utils/fpsRenderer.ts', [
  {
    name: 'update AL_VPY, arcLanceMeta & add drawPrism3D helper',
    find: `      const AL_W = 264;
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
      };`,
    replace: `      const AL_W = 264;
      const AL_H = 160;
      const AL_VPX = 24;
      const AL_VPY = 8;
      const AL_FOCAL = 228;
      const projAL = (x: number, y: number, z: number): [number, number] => [
        AL_VPX + (x / z) * AL_FOCAL,
        AL_VPY - (y / z) * AL_FOCAL,
      ];

      const arcLanceMeta = {
        muzzle: projAL(0.22, -0.152, 1.86) as [number, number],
        prongL: projAL(0.168, -0.152, 1.84) as [number, number],
        prongR: projAL(0.272, -0.152, 1.84) as [number, number],
        leds: [0.92, 0.83, 0.74, 0.65].map((z) => projAL(0.22, -0.077, z) as [number, number]),
      };`,
  },
  {
    name: 'upgrade prongs, underside ammo cartridge, trigger guard & raised hollow bridge',
    find: `        // ====================================================================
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
        );`,
    replace: `        // Tapered 3D prism helper for angled underside magazine & mechanical housings
        const drawPrism3D = (
          a: { x0: number; x1: number; y0: number; y1: number; z: number },
          b: { x0: number; x1: number; y0: number; y1: number; z: number },
          cols: { top: string; left: string; rear?: string; right?: string; edge?: string; leftDither?: string }
        ) => {
          const e = cols.edge;
          const aBL = projAL(a.x0, a.y0, a.z);
          const aBR = projAL(a.x1, a.y0, a.z);
          const aTL = projAL(a.x0, a.y1, a.z);
          const aTR = projAL(a.x1, a.y1, a.z);
          const bBL = projAL(b.x0, b.y0, b.z);
          const bBR = projAL(b.x1, b.y0, b.z);
          const bTL = projAL(b.x0, b.y1, b.z);
          const bTR = projAL(b.x1, b.y1, b.z);
          if (cols.right) fillPoly([aBR, bBR, bTR, aTR], cols.right, undefined, e);
          fillPoly([aBL, bBL, bTL, aTL], cols.left, cols.leftDither, e);
          fillPoly([aTL, bTL, bTR, aTR], cols.top, undefined, e);
          if (cols.rear) fillPoly([aBL, aBR, aTR, aTL], cols.rear, undefined, e);
        };

        // ====================================================================
        // 1. FORWARD STREAMLINED RAIL PRONGS (OPEN FORK GAP z=1.60..1.88)
        // ====================================================================
        // Far (right) tapered tungsten rail prong extending cleanly past the bore
        drawTube3D(
          { cx: 0.274, cy: -0.152, rx: 0.015, ry: 0.017, z: 1.38 },
          { cx: 0.274, cy: -0.152, rx: 0.011, ry: 0.012, z: 1.88 },
          STEEL_RAMP,
          8
        );
        // Inner cyan electrode rail facing the open fork gap on the right prong
        fillPoly(
          [
            projAL(0.260, -0.158, 1.44),
            projAL(0.260, -0.158, 1.86),
            projAL(0.260, -0.145, 1.86),
            projAL(0.260, -0.145, 1.44),
          ],
          firing ? '#ffffff' : '#38bdf8'
        );

        // Cylindrical inner plasma bore stops at z=1.60, leaving a true open fork gap ahead of it
        drawTube3D(
          { cx: 0.22, cy: -0.156, rx: 0.026, ry: 0.024, z: 1.38 },
          { cx: 0.22, cy: -0.156, rx: 0.021, ry: 0.019, z: 1.60 },
          firing ? ['#0369a1', '#0ea5e9', '#38bdf8', '#bae6fd', '#ffffff'] : DARK_STEEL,
          10
        );
        fillPoly(
          [
            projAL(0.205, -0.140, 1.38),
            projAL(0.205, -0.140, 1.60),
            projAL(0.235, -0.140, 1.60),
            projAL(0.235, -0.140, 1.38),
          ],
          firing ? '#ffffff' : '#0284c7',
          firing ? '#bae6fd' : '#38bdf8'
        );

        // Near (left) tapered tungsten rail prong (naturally occludes behind-sprite spark & flash)
        drawTube3D(
          { cx: 0.166, cy: -0.152, rx: 0.015, ry: 0.017, z: 1.38 },
          { cx: 0.166, cy: -0.152, rx: 0.011, ry: 0.012, z: 1.88 },
          STEEL_RAMP,
          8
        );

        // Tall tapered front sight post seated behind the fork gap on the forward collar (z=1.42..1.49)
        fillPoly(
          [
            projAL(0.212, -0.128, 1.42),
            projAL(0.228, -0.128, 1.42),
            projAL(0.224, -0.088, 1.45),
            projAL(0.216, -0.088, 1.45),
          ],
          '#55667a',
          '#3d4c5e',
          '#111822'
        );
        fillPoly(
          [
            projAL(0.212, -0.128, 1.42),
            projAL(0.216, -0.088, 1.45),
            projAL(0.216, -0.088, 1.50),
            projAL(0.212, -0.128, 1.50),
          ],
          '#273342'
        );`,
  },
  {
    name: 'add underside high-voltage ammo cartridge, trigger guard & taller hollow sight bridge',
    find: `        // ====================================================================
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
        );`,
    replace: `        // ====================================================================
        // 4A. UNDERSIDE HIGH-VOLTAGE AMMO CARTRIDGE / CAPACITOR MAGAZINE
        //     Canted forward beneath the receiver behind the left wrist cuff
        // ====================================================================
        // Heavy copper/bronze bottom contact baseplate of the cartridge
        drawPrism3D(
          { x0: 0.180, x1: 0.260, y0: -0.362, y1: -0.336, z: 0.77 },
          { x0: 0.180, x1: 0.260, y0: -0.354, y1: -0.328, z: 0.97 },
          {
            top: '#a85525',
            left: '#7c3a18',
            leftDither: '#96471d',
            rear: '#8f4820',
          }
        );
        // Main canted gunmetal capacitor cartridge body dropping out of the mag well
        drawPrism3D(
          { x0: 0.184, x1: 0.256, y0: -0.338, y1: -0.214, z: 0.75 },
          { x0: 0.184, x1: 0.256, y0: -0.330, y1: -0.210, z: 0.94 },
          {
            top: '#384657',
            left: '#25303f',
            leftDither: '#1d2734',
            rear: '#2e3b4d',
          }
        );
        // Horizontal structural ribs across the cartridge flank
        for (let mr = 0; mr < 3; mr++) {
          const my = -0.244 - mr * 0.032;
          drawSeam3D(0.183, my, 0.76, 0.183, my + 0.006, 0.94, '#111822', '#44556b');
        }
        // Recessed glowing cyan charge-cell window along left face of the cartridge
        fillPoly(
          [
            projAL(0.183, -0.316, 0.805),
            projAL(0.183, -0.310, 0.885),
            projAL(0.183, -0.236, 0.875),
            projAL(0.183, -0.242, 0.795),
          ],
          '#0c131c'
        );
        fillPoly(
          [
            projAL(0.182, -0.308, 0.818),
            projAL(0.182, -0.303, 0.872),
            projAL(0.182, -0.244, 0.864),
            projAL(0.182, -0.249, 0.810),
          ],
          firing ? '#e0f2fe' : '#0284c7',
          firing ? '#ffffff' : '#38bdf8'
        );
        // Horizontal cell divider bars across the glowing cartridge window
        for (let cb = 0; cb < 3; cb++) {
          const cy = -0.258 - cb * 0.017;
          drawSeam3D(0.181, cy, 0.812, 0.181, cy + 0.004, 0.868, '#0c131c');
        }
        // Flared magazine well locking housing bolted under the receiver
        drawBox3D(0.172, 0.268, -0.238, -0.194, 0.71, 0.96, {
          top: '#3b4a5c',
          left: '#1e2733',
          rear: '#283444',
        });
        // Brass mag-release latch tab on the left flank of the mag well
        drawBox3D(0.165, 0.175, -0.224, -0.204, 0.75, 0.80, {
          top: '#d97706',
          left: '#92400e',
          rear: '#b45309',
        });
        // Carved trigger guard & lower grip housing behind the cartridge (z=0.56..0.72)
        drawBox3D(0.194, 0.246, -0.278, -0.264, 0.56, 0.72, {
          top: '#2b3644',
          left: '#161e28',
          rear: '#1f2834',
        });
        drawBox3D(0.194, 0.246, -0.268, -0.214, 0.69, 0.72, {
          top: '#2b3644',
          left: '#161e28',
        });
        // Rear pistol grip neck descending cleanly below the trigger guard
        drawPrism3D(
          { x0: 0.186, x1: 0.254, y0: -0.345, y1: -0.210, z: 0.45 },
          { x0: 0.188, x1: 0.252, y0: -0.335, y1: -0.210, z: 0.57 },
          { top: '#1e2733', left: '#141a22', rear: '#1b232e' }
        );

        // ====================================================================
        // 4B. SCULPTED RECEIVER CHASSIS & TALL HOLLOW CARRY/CAPACITOR BRIDGE
        // ====================================================================
        // Heavy contoured lower receiver body (wider industrial housing above the mag well)
        drawBox3D(0.160, 0.280, -0.214, -0.172, 0.55, 1.00, {
          top: '#313e4f',
          left: '#1b2430',
          rear: '#25303f',
        });
        // Main rounded-octagonal upper receiver hull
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
        for (const cz of [0.71, 0.90]) {
          drawTube3D(
            { cx: 0.153, cy: -0.167, rx: 0.013, ry: 0.013, z: cz },
            { cx: 0.153, cy: -0.167, rx: 0.013, ry: 0.013, z: cz + 0.025 },
            STEEL_RAMP,
            8
          );
        }

        // Recessed cooling slots along upper-left receiver chamfer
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

        // Tall M16-inspired carry/capacitor bridge with genuine open sight gap underneath!
        // Front sloped bridge strut
        drawPrism3D(
          { x0: 0.194, x1: 0.246, y0: -0.114, y1: -0.078, z: 0.94 },
          { x0: 0.196, x1: 0.244, y0: -0.114, y1: -0.082, z: 1.01 },
          { top: '#64768c', left: '#2b3748', rear: '#3b4a5e' }
        );
        // Rear thicker aperture-sight bridge strut
        drawPrism3D(
          { x0: 0.190, x1: 0.250, y0: -0.116, y1: -0.072, z: 0.54 },
          { x0: 0.194, x1: 0.246, y0: -0.116, y1: -0.076, z: 0.62 },
          { top: '#64768c', left: '#2b3748', rear: '#3b4a5e' }
        );
        // Elevated top capacitor bridge bar spanning front-to-rear pillars
        drawBox3D(0.192, 0.248, -0.087, -0.074, 0.55, 1.00, {
          top: '#718399',
          topDither: '#5b6c82',
          left: '#2f3d4f',
          rear: '#445468',
        });
        // Rear iron-sight wings flanking the bridge back
        drawBox3D(0.188, 0.201, -0.075, -0.064, 0.54, 0.60, {
          top: '#8fa2b8',
          left: '#334155',
          rear: '#475569',
        });
        drawBox3D(0.239, 0.252, -0.075, -0.064, 0.54, 0.60, {
          top: '#8fa2b8',
          left: '#2b3748',
          rear: '#475569',
        });
        // Recessed dark LED channel along the bridge crown
        fillPoly(
          [
            projAL(0.204, -0.073, 0.61),
            projAL(0.204, -0.073, 0.96),
            projAL(0.236, -0.073, 0.96),
            projAL(0.236, -0.073, 0.61),
          ],
          '#0d1117'
        );`,
  },
  {
    name: 'remove over-painted Step 8 Bayer bloom from buildArcLance(true) so flash never covers the gun',
    find: `        // ====================================================================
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
        }`,
    replace: `        // Firing muzzle flash is rendered strictly BEHIND the gun silhouette in Pass 4B
        // so the tungsten prongs and front sight cleanly frame the blast without occluding the barrel`,
  },
  {
    name: 'suppress near-plane bolt double-pop until bolt clears muzzle flash (dist >= 1.25)',
    find: `      // Skip drawing player bolts only when practically inside the visor (< 0.50u)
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
    replace: `      // Hold bolt sprite until it clears the behind-muzzle blast (1.25u) so it never double-pops beside the barrel
      if (pr.owner === 'PLAYER' && dist < 1.25) continue;
      const spr = isSpark
        ? megaSprites.arcSparkRaw
        : pr.owner === 'PLAYER'
          ? megaSprites.arcBoltRaw
          : megaSprites.enemyPulseRaw;
      const nearRamp = pr.owner === 'PLAYER' ? Math.min(1, (dist - 1.25) / 0.65) : 1;
      const sparkScale = isSpark
        ? 0.14 + Math.min(1, pr.life / 0.16) * 0.22
        : pr.owner === 'PLAYER'
          ? 0.10 + nearRamp * 0.12
          : 0.20;`,
  },
  {
    name: 'draw muzzle flash, launch streak & idle prong arc strictly BEHIND gun sprite in Pass 4B',
    find: `      const rawTop =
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
    replace: `      const rawTop =
        336 +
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

      const chargeCount = Math.max(0, Math.min(4, Math.floor(mw!.charge ?? 0)));
      const flashHot = mw!.fireFlash > 0.14;

      // 1. MUZZLE FLASH & LAUNCH STREAK — drawn strictly BEHIND the gun sprite
      //    so the dark tungsten prongs and front sight cleanly silhouette in front of the blast
      if (mw!.fireFlash > 0.04) {
        const fx = snapX + Math.round(meta.muzzle[0]) * pxScale;
        const fy = snapY + Math.round(meta.muzzle[1]) * pxScale;
        const fAlpha = mw!.fireFlash;
        const grad = ctx.createRadialGradient(fx, fy, 4, fx, fy, 138 * fAlpha);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
        grad.addColorStop(0.24, 'rgba(186, 230, 253, 0.58)');
        grad.addColorStop(0.56, 'rgba(56, 189, 248, 0.22)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(fx - 148, fy - 148, 296, 296);

        // Pixel-crisp cyan/white starburst behind the prong fork
        if (flashHot) {
          const rCore = Math.round((6 + fAlpha * 7) * pxScale);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(fx - rCore, fy - pxScale, rCore * 2, pxScale * 2);
          ctx.fillRect(fx - pxScale, fy - rCore, pxScale * 2, rCore * 2);
          ctx.fillStyle = '#e0f2fe';
          const rMid = Math.round(rCore * 0.52);
          ctx.fillRect(fx - rMid, fy - pxScale, rMid * 2, pxScale * 2);
          ctx.fillRect(fx - pxScale, fy - rMid, pxScale * 2, rMid * 2);
        }

        // 1-frame ejection lance shooting out from behind the prong gap toward the crosshair
        if (fAlpha > 0.58) {
          const streakAlpha = Math.min(1, (fAlpha - 0.58) / 0.38);
          ctx.save();
          ctx.globalAlpha = streakAlpha * 0.82;
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + (640 - fx) * 0.62, fy + (360 - fy) * 0.62);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.lineTo(fx + (640 - fx) * 0.54, fy + (360 - fy) * 0.54);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 2. IDLE PRONG ELECTRIC ARC — drawn BEHIND the gun sprite so it only crackles
      //    inside the open fork gap between the twin prongs (never overlapping the metal)
      if (chargeCount > 0 && !flashHot) {
        const tick = Math.floor(t * 18);
        const j1 = ((tick * 13 + 5) % 3) - 1;
        const j2 = ((tick * 29 + 7) % 3) - 1;
        const xL = snapX + Math.round(meta.prongL[0]) * pxScale;
        const xR = snapX + Math.round(meta.prongR[0]) * pxScale;
        const yBase = snapY + Math.round((meta.prongL[1] + meta.prongR[1]) * 0.5) * pxScale;
        const midX = Math.round((xL + xR) * 0.5);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(xL, yBase + j1 * pxScale, Math.max(pxScale, midX - xL), pxScale);
        ctx.fillRect(midX, yBase + j2 * pxScale, Math.max(pxScale, xR - midX), pxScale);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(midX - pxScale, yBase + j1 * pxScale, pxScale * 2, pxScale);
      }

      // 3. WEAPON VIEWMODEL SPRITE (cleanly occludes flash & idle arc behind solid metal)
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, snapX, snapY, sw, sh);

      // 4. DIEGETIC 4-CELL CAPACITOR LED STRIP on top of the raised bridge spine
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
      }`,
  },
]);

// 2. FirstPersonTestScreen.tsx — capture pre-kick aimPitch & tighten convergence from barrel mouth to crosshair
patchFile('src/components/FirstPersonTestScreen.tsx', [
  {
    name: 'capture pre-kick aimPitch and update barrel-mouth spawn convergence',
    find: /    const cam = camRef\.current;[\s\S]*?life: 1\.15,\n    \}\);/,
    replace: `    const cam = camRef.current;
    // Lock shot elevation to player's exact crosshair pitch BEFORE applying recoil climb
    const aimPitch = cam.pitch;
    const kickPitch = 0.024;
    cam.pitch = Math.min(0.42, cam.pitch + kickPitch);
    c.recoilPitch = Math.min(0.065, c.recoilPitch + kickPitch);

    const dirX = Math.cos(cam.angle);
    const dirY = Math.sin(cam.angle);
    simRef.current.velX -= dirX * 0.28;
    simRef.current.velY -= dirY * 0.28;

    const eyeZ = cam.eyeZ ?? 0.5;
    const rightX = -dirY;
    const rightY = dirX;
    const curGrid = liveGeoRef.current.grid;
    const mwG = curGrid[0]?.length || 32;
    const mhG = curGrid.length || 32;

    // Point-blank safety: clamp spawn if flush against a wall or enemy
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
    const sz = eyeZ + aimPitch * spawnDist - ${MUZZLE_Z_DROP} * dRatio;
    const range = 8.0;
    const tx = cam.x + dirX * range;
    const ty = cam.y + dirY * range;
    const tz = eyeZ + aimPitch * range;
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
