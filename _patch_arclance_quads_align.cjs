const fs = require('fs');

const filePath = 'src/utils/fpsRenderer.ts';
let src = fs.readFileSync(filePath, 'utf8');

function replaceExact(name, find, replace) {
  if (!src.includes(find)) {
    throw new Error(`[${filePath}] Anchor not found: ${name}`);
  }
  src = src.replace(find, replace);
}

// 1. Expand arcLanceMeta type to carry exact perspective quads
replaceExact(
  'MegaPixelSpriteBank arcLanceMeta quad types',
  `  arcLanceMeta: {
    muzzle: [number, number];
    prongL: [number, number];
    prongR: [number, number];
    leds: [number, number][];
    cartridgeCells: [number, number][];
    vents: [number, number][];
    conduit: [[number, number], [number, number]];
  };`,
  `  arcLanceMeta: {
    muzzle: [number, number];
    prongL: [number, number];
    prongR: [number, number];
    ledQuads: {
      bezel: [number, number][];
      full: [number, number][];
      half: [number, number][];
      coreFull: [number, number][];
      coreHalf: [number, number][];
      center: [number, number];
    }[];
    cartridgeQuads: {
      full: [number, number][];
      half: [number, number][];
      coreFull: [number, number][];
      coreHalf: [number, number][];
    }[];
    conduitQuads: {
      outer: [number, number][];
      core: [number, number][];
    }[];
    ventQuads: [number, number][][];
    vents: [number, number][];
  };`
);

// 2. Build perspective-exact quads directly from projAL
replaceExact(
  'compute perspective-projected quads in arcLanceMeta',
  `      const arcLanceMeta = {
        muzzle: projAL(0.22, -0.152, 1.86) as [number, number],
        prongL: projAL(0.168, -0.152, 1.84) as [number, number],
        prongR: projAL(0.272, -0.152, 1.84) as [number, number],
        leds: [0.93, 0.835, 0.74, 0.645].map((z) => projAL(0.22, -0.075, z) as [number, number]),
        cartridgeCells: [0, 1, 2, 3].map((ci) =>
          projAL(0.181, -0.298 + ci * 0.0155, 0.840) as [number, number]
        ),
        vents: [0, 1, 2, 3].map((vi) =>
          projAL(0.168, -0.134, 0.652 + vi * 0.082) as [number, number]
        ),
        conduit: [
          projAL(0.152, -0.168, 0.61) as [number, number],
          projAL(0.154, -0.166, 1.06) as [number, number],
        ] as [[number, number], [number, number]],
      };`,
  `      // Bilinear helper for points lying flush on the slanted left face of the underside magazine
      const cartPt = (s: number, t: number): [number, number] => {
        const y = (-0.316 * (1 - s) + -0.310 * s) * (1 - t) + (-0.242 * (1 - s) + -0.236 * s) * t;
        const z = (0.805 * (1 - s) + 0.885 * s) * (1 - t) + (0.795 * (1 - s) + 0.875 * s) * t;
        return projAL(0.1815, y, z);
      };

      // Helper for tapered perspective quads along the flank power conduit between steel clamps
      const makeConduitQuad = (z0: number, z1: number, rScale: number): [number, number][] => {
        const sample = (z: number) => {
          const f = (z - 0.60) / (1.07 - 0.60);
          return {
            cx: 0.152 + f * 0.002,
            cy: -0.168 + f * 0.002,
            r: (0.009 - f * 0.001) * rScale,
          };
        };
        const a = sample(z0);
        const b = sample(z1);
        const k = 0.68;
        return [
          projAL(a.cx - a.r * k, a.cy - a.r * k, z0),
          projAL(b.cx - b.r * k, b.cy - b.r * k, z1),
          projAL(b.cx + b.r * k, b.cy + b.r * k, z1),
          projAL(a.cx + a.r * k, a.cy + a.r * k, z0),
        ];
      };

      // 4 top bridge LED cells seated strictly inside the recessed channel in front of the rear sights (z=0.61..0.98)
      const ledSpans: [number, number][] = [
        [0.896, 0.964],
        [0.808, 0.876],
        [0.720, 0.788],
        [0.630, 0.700],
      ];
      const topQuad = (x0: number, x1: number, z0: number, z1: number, y = -0.0725): [number, number][] => [
        projAL(x0, y, z0),
        projAL(x0, y, z1),
        projAL(x1, y, z1),
        projAL(x1, y, z0),
      ];

      const arcLanceMeta = {
        muzzle: projAL(0.22, -0.152, 1.86) as [number, number],
        prongL: projAL(0.168, -0.152, 1.84) as [number, number],
        prongR: projAL(0.272, -0.152, 1.84) as [number, number],
        ledQuads: ledSpans.map(([z0, z1]) => {
          const zMid = (z0 + z1) * 0.5;
          return {
            bezel: topQuad(0.197, 0.243, z0 - 0.008, z1 + 0.008, -0.0732),
            full: topQuad(0.201, 0.239, z0, z1, -0.0725),
            half: topQuad(0.201, 0.239, zMid, z1, -0.0725),
            coreFull: topQuad(0.208, 0.232, z0 + 0.011, z1 - 0.011, -0.0722),
            coreHalf: topQuad(0.208, 0.232, zMid + 0.006, z1 - 0.008, -0.0722),
            center: projAL(0.22, -0.0725, zMid) as [number, number],
          };
        }),
        cartridgeQuads: [0, 1, 2, 3].map((ci) => {
          const t0 = 0.08 + ci * 0.215;
          const t1 = t0 + 0.165;
          const tMid = t0 + (t1 - t0) * 0.52;
          return {
            full: [cartPt(0.14, t0), cartPt(0.86, t0), cartPt(0.86, t1), cartPt(0.14, t1)],
            half: [cartPt(0.14, t0), cartPt(0.86, t0), cartPt(0.86, tMid), cartPt(0.14, tMid)],
            coreFull: [cartPt(0.26, t0 + 0.03), cartPt(0.74, t0 + 0.03), cartPt(0.74, t1 - 0.03), cartPt(0.26, t1 - 0.03)],
            coreHalf: [cartPt(0.26, t0 + 0.025), cartPt(0.74, t0 + 0.025), cartPt(0.74, tMid - 0.02), cartPt(0.26, tMid - 0.02)],
          };
        }),
        conduitQuads: (
          [
            [0.605, 0.706],
            [0.739, 0.896],
            [0.929, 1.058],
          ] as [number, number][]
        ).map(([z0, z1]) => ({
          outer: makeConduitQuad(z0, z1, 0.78),
          core: makeConduitQuad(z0, z1, 0.36),
        })),
        ventQuads: [0, 1, 2, 3].map((vi) => {
          const vz0 = 0.63 + vi * 0.082;
          const vz1 = vz0 + 0.044;
          return [
            projAL(0.162, -0.144, vz0),
            projAL(0.162, -0.144, vz1),
            projAL(0.174, -0.124, vz1),
            projAL(0.174, -0.124, vz0),
          ];
        }),
        vents: [0, 1, 2, 3].map((vi) =>
          projAL(0.168, -0.134, 0.652 + vi * 0.082) as [number, number]
        ),
      };`
);

// 3. Remove stray horizontal tan seam sticking past the left cuff edge
replaceExact(
  'remove stray cuff seam line',
  `        // Diagonal cuff-seam highlight ring
        drawSeam3D(0.084, -0.244, 0.81, 0.155, -0.236, 0.81, '#12100e', '#8c724d');`,
  `        // Cuff contour shaded naturally by drawTube3D without protruding edge line`
);

// 4. Strip baked cyan out of the underside cartridge window (Pass 4B owns live cell colors)
replaceExact(
  'neutral dark glass backing for cartridge window',
  `        fillPoly(
          [
            projAL(0.182, -0.308, 0.818),
            projAL(0.182, -0.303, 0.872),
            projAL(0.182, -0.244, 0.864),
            projAL(0.182, -0.249, 0.810),
          ],
          firing ? '#e0f2fe' : '#0284c7',
          firing ? '#ffffff' : '#38bdf8'
        );`,
  `        fillPoly(
          [
            projAL(0.182, -0.308, 0.818),
            projAL(0.182, -0.303, 0.872),
            projAL(0.182, -0.244, 0.864),
            projAL(0.182, -0.249, 0.810),
          ],
          '#0d1520',
          '#131f2e'
        );`
);

// 5. Strip baked cyan out of flank power conduit tube so live color stages never bleed blue
replaceExact(
  'neutral armored housing for flank power conduit',
  `        // Recessed high-voltage cyan conduit tube hugging the left flank into the copper coils
        drawTube3D(
          { cx: 0.152, cy: -0.168, rx: 0.009, ry: 0.009, z: 0.60 },
          { cx: 0.154, cy: -0.166, rx: 0.008, ry: 0.008, z: 1.07 },
          firing ? ['#7dd3fc', '#bae6fd', '#e0f2fe', '#ffffff'] : ['#0369a1', '#0284c7', '#38bdf8', '#bae6fd'],
          8
        );`,
  `        // Armored dark-glass power conduit channel along left flank (live emissive core painted in Pass 4B)
        drawTube3D(
          { cx: 0.152, cy: -0.168, rx: 0.009, ry: 0.009, z: 0.60 },
          { cx: 0.154, cy: -0.166, rx: 0.008, ry: 0.008, z: 1.07 },
          DARK_STEEL,
          8
        );`
);

// 6. Seat top LED recessed bezel strictly in front of the rear iron sights (z >= 0.61)
replaceExact(
  'seat top LED bezel cleanly in front of rear sight wings',
  `        // Prominent wide recessed dark bezel channel along the bridge crown for diegetic charge lights
        fillPoly(
          [
            projAL(0.196, -0.073, 0.59),
            projAL(0.196, -0.073, 0.98),
            projAL(0.244, -0.073, 0.98),
            projAL(0.244, -0.073, 0.59),
          ],
          '#090d12'
        );`,
  `        // Recessed dark bezel channel seated strictly in front of the rear sight ears (z=0.61..0.98)
        fillPoly(
          [
            projAL(0.196, -0.073, 0.61),
            projAL(0.196, -0.073, 0.98),
            projAL(0.244, -0.073, 0.98),
            projAL(0.244, -0.073, 0.61),
          ],
          '#090d12'
        );`
);

// 7. Render Pass 4B sections 4A, 4B, 4C using exact perspective quads
replaceExact(
  'render Pass 4B top LEDs, cartridge bars, flank conduit & vents as true perspective quads',
  `      // 4A. Prominent 4-Cell Top Bridge Capacitor Strip (each cell = 2 shots: full vs. half-lit bar)
      const activePool = isOverheated ? heatStepsLeft : chargeCount;
      for (let i = 0; i < 4; i++) {
        const [lu, lv] = meta.leds[i];
        const cellW = (7 + i) * pxScale;
        const cellH = (3 + (i >= 2 ? 1 : 0)) * pxScale;
        const cx = snapX + Math.round(lu) * pxScale;
        const cy = snapY + Math.round(lv) * pxScale;
        const lx = cx - Math.round(cellW * 0.5);
        const ly = cy - Math.round(cellH * 0.5);
        const cellFill = Math.max(0, Math.min(2, activePool - i * 2));

        // Crisp dark recessed socket border + unlit glass base
        ctx.fillStyle = '#070a0f';
        ctx.fillRect(lx - pxScale, ly - pxScale, cellW + pxScale * 2, cellH + pxScale * 2);
        ctx.fillStyle = '#141d29';
        ctx.fillRect(lx, ly, cellW, cellH);

        if (cellFill > 0) {
          const isHalf = cellFill === 1;
          const drawW = isHalf ? Math.max(pxScale * 3, Math.round((cellW * 0.52) / pxScale) * pxScale) : cellW;
          const haloR = (10 + i * 2) * pxScale;
          const haloAlpha = isOverheated ? (isHalf ? 0.34 : 0.56) : (isHalf ? 0.26 : 0.46);
          const halo = ctx.createRadialGradient(cx, cy, pxScale, cx, cy, haloR);
          halo.addColorStop(0, \`rgba(\${stageGlowRgb}, \${haloAlpha})\`);
          halo.addColorStop(0.55, \`rgba(\${stageGlowRgb}, \${haloAlpha * 0.3})\`);
          halo.addColorStop(1, \`rgba(\${stageGlowRgb}, 0)\`);
          ctx.fillStyle = halo;
          ctx.fillRect(cx - haloR, cy - haloR, haloR * 2, haloR * 2);

          ctx.fillStyle = stageMain;
          ctx.fillRect(lx, ly, drawW, cellH);
          ctx.fillStyle = stageCore;
          ctx.fillRect(lx + pxScale, ly + pxScale, Math.max(pxScale, drawW - pxScale * 2), Math.max(pxScale, cellH - pxScale * 2));
        } else {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(lx + pxScale, ly, Math.max(pxScale, cellW - pxScale * 2), pxScale);
        }
      }

      // 4B. Live Underside Ammo Cartridge Charge Bars (4 dual-stage bars mirroring all 8 shots)
      for (let ci = 0; ci < 4; ci++) {
        const [cu, cv] = meta.cartridgeCells[ci];
        const cw = 9 * pxScale;
        const ch = 2 * pxScale;
        const cx = snapX + Math.round(cu) * pxScale - Math.round(cw * 0.5);
        const cy = snapY + Math.round(cv) * pxScale - Math.round(ch * 0.5);
        const cellFill = Math.max(0, Math.min(2, activePool - ci * 2));
        ctx.fillStyle = '#0d1520';
        ctx.fillRect(cx, cy, cw, ch);
        if (cellFill > 0) {
          const drawW = cellFill === 1 ? Math.round((cw * 0.55) / pxScale) * pxScale : cw;
          ctx.fillStyle = stageMain;
          ctx.fillRect(cx, cy, drawW, ch);
          ctx.fillStyle = stageCore;
          ctx.fillRect(cx + pxScale, cy, Math.max(pxScale, drawW - pxScale * 2), pxScale);
        }
      }

      // 4C. Flank Power Conduit + Cooling Louvers Heat Sync
      if (isOverheated || chargeCount <= 4) {
        const [[c0u, c0v], [c1u, c1v]] = meta.conduit;
        ctx.save();
        ctx.strokeStyle = stageMain;
        ctx.lineWidth = pxScale * 2;
        ctx.globalAlpha = isOverheated ? 0.88 : chargeCount <= 2 ? 0.78 : 0.45;
        ctx.beginPath();
        ctx.moveTo(snapX + c0u * pxScale, snapY + c0v * pxScale);
        ctx.lineTo(snapX + c1u * pxScale, snapY + c1v * pxScale);
        ctx.stroke();
        ctx.restore();
      }

      if (isOverheated || chargeCount <= 2) {
        const ventAlpha = isOverheated ? 0.35 + heatFrac * 0.62 : (redBlink ? 0.48 : 0.20);
        for (let vi = 0; vi < meta.vents.length; vi++) {
          const [vu, vv] = meta.vents[vi];
          const vx = snapX + Math.round(vu) * pxScale;
          const vy = snapY + Math.round(vv) * pxScale;
          ctx.save();
          ctx.globalAlpha = ventAlpha;
          ctx.fillStyle = isOverheated ? '#f97316' : '#ef4444';
          ctx.fillRect(vx - 3 * pxScale, vy - 2 * pxScale, 6 * pxScale, 4 * pxScale);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(vx - pxScale, vy - pxScale, 2 * pxScale, 2 * pxScale);
          ctx.restore();
        }
      }`,
  `      const fillQuad = (pts: [number, number][], color: string) => {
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
      }

      // 4B. Perspective-Aligned Underside Ammo Cartridge Cells (flush inside slanted magazine window)
      for (let ci = 0; ci < 4; ci++) {
        const cq = meta.cartridgeQuads[ci];
        const cellFill = Math.max(0, Math.min(2, activePool - ci * 2));
        fillQuad(cq.full, '#0d1520');
        if (cellFill > 0) {
          const isHalf = cellFill === 1;
          fillQuad(isHalf ? cq.half : cq.full, stageMain);
          fillQuad(isHalf ? cq.coreHalf : cq.coreFull, stageCore);
        }
      }

      // 4C. Perspective-Aligned Flank Power Conduit (3 clean segments broken behind the steel clamps)
      for (const seg of meta.conduitQuads) {
        if (activePool > 0 || isOverheated) {
          fillQuad(seg.outer, stageMain);
          fillQuad(seg.core, stageCore);
        } else {
          fillQuad(seg.outer, '#121b26');
        }
      }

      // 4D. Perspective-Aligned Slanted Cooling Louvers Glow on Redline / Overheat
      if (isOverheated || chargeCount <= 2) {
        const ventAlpha = isOverheated ? 0.38 + heatFrac * 0.6 : (redBlink ? 0.52 : 0.20);
        ctx.save();
        ctx.globalAlpha = ventAlpha;
        for (const vq of meta.ventQuads) {
          fillQuad(vq, isOverheated ? '#f97316' : '#ef4444');
        }
        ctx.restore();
      }`
);

fs.writeFileSync(filePath, src, 'utf8');
console.log('OK: aligned Arc-Lance bridge LEDs, conduit, cartridge & louvers in src/utils/fpsRenderer.ts');
