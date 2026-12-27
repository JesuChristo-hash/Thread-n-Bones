import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { holdTransition } from '../utils/transitionGate';
import { createPortal } from 'react-dom';
import ActWeather from './ActWeather';

interface ActCutsceneProps {
  act: number;
  onDone: () => void;
}

const TOTAL_MS = 6400;
const FADE_MS = 700;
const ARM_MS = 600;

// Base backdrop stage framing (1376x768)
const STAGE_NAT_W = 1376;
const STAGE_NAT_H = 768;
const STAGE_AR = STAGE_NAT_W / STAGE_NAT_H;

// Measured pixel centroid of the dark vortex eye in public/assets/props/endback.jpeg
const VORTEX_CX_PCT = 52.6;
const VORTEX_CY_PCT = 39.0;

interface PlateSpec {
  asset: string;
  natW: number;
  natH: number;
  /** Width as a fraction of stage.width */
  widthFrac: number;
  /** Horizontal center as a fraction of stage.width (0.5 = centered) */
  cxFrac: number;
  /** Bottom edge as a fraction of stage.height from top */
  bottomFrac: number;
}

function computePlateBox(stage: { width: number; height: number }, spec: PlateSpec) {
  const w = stage.width * spec.widthFrac;
  const h = w * (spec.natH / spec.natW);
  const x = stage.width * spec.cxFrac - w * 0.5;
  const y = stage.height * spec.bottomFrac - h;
  return { x, y, w, h };
}

interface ActCopy {
  numeral: string;
  title: string;
  sub: string;
  accent: string;
  rule: string;
  glow: string;
  bg: string;
  bgTop: string;
  bgMid: string;
  bgBot: string;
  mistRgba: string;
  backAsset: string;
  moonPlate?: PlateSpec;
  midPlate: PlateSpec;
  frontPlate: PlateSpec;
  focalX: number;
  focalY: number;
}

// Titles mirror ACT_THEMES in src/data/mapGenerator.ts.
const ACT_COPY: Record<number, ActCopy> = {
  1: {
    numeral: 'I',
    title: 'The Veiled Approach',
    sub: 'Mist Cloaked Cemetery',
    accent: '#e8dfc9',
    rule: 'rgba(218,205,176,0.72)',
    glow: 'rgba(130,118,98,0.42)',
    bg: 'radial-gradient(ellipse 95% 75% at 50% 28%, #211f28 0%, #0d0c11 58%, #030205 100%)',
    bgTop: '#211f28',
    bgMid: '#0d0c11',
    bgBot: '#030205',
    mistRgba: 'rgba(208,204,196,0.22)',
    backAsset: 'assets/props/cemeteryback.jpeg',
    moonPlate: {
      asset: 'assets/props/cemetarymid.png',
      natW: 573,
      natH: 578,
      widthFrac: 0.14,
      cxFrac: 0.835,
      bottomFrac: 0.39,
    },
    midPlate: {
      asset: 'assets/props/cemeterymid.png',
      natW: 1808,
      natH: 592,
      widthFrac: 1.06,
      cxFrac: 0.5,
      bottomFrac: 0.96,
    },
    frontPlate: {
      asset: 'assets/props/cemeteryfront.png',
      natW: 1584,
      natH: 672,
      widthFrac: 1.05,
      cxFrac: 0.5,
      bottomFrac: 1.05,
    },
    focalX: 50,
    focalY: 54,
  },
  2: {
    numeral: 'II',
    title: 'The Weeping Ossuary',
    sub: 'Sodden Scrap Heap',
    accent: '#c9dce9',
    rule: 'rgba(148,178,204,0.68)',
    glow: 'rgba(46,74,100,0.48)',
    bg: 'radial-gradient(ellipse 95% 75% at 50% 24%, #18232e 0%, #090e14 60%, #020305 100%)',
    bgTop: '#18232e',
    bgMid: '#090e14',
    bgBot: '#020305',
    mistRgba: 'rgba(138,172,198,0.16)',
    backAsset: 'assets/props/ossuaryback.jpeg',
    midPlate: {
      asset: 'assets/props/ossuarymid.png',
      natW: 1584,
      natH: 672,
      widthFrac: 0.98,
      cxFrac: 0.5,
      bottomFrac: 0.98,
    },
    frontPlate: {
      asset: 'assets/props/ossuaryfront.png',
      natW: 1584,
      natH: 672,
      widthFrac: 1.04,
      cxFrac: 0.5,
      bottomFrac: 1.02,
    },
    focalX: 50,
    focalY: 52,
  },
  3: {
    numeral: 'III',
    title: 'The Storm-Wracked Chapel',
    sub: 'City of the Dead',
    accent: '#d5e0fa',
    rule: 'rgba(148,172,235,0.72)',
    glow: 'rgba(42,58,112,0.52)',
    bg: 'radial-gradient(ellipse 95% 75% at 50% 24%, #161c30 0%, #080a14 60%, #020206 100%)',
    bgTop: '#161c30',
    bgMid: '#080a14',
    bgBot: '#020206',
    mistRgba: 'rgba(124,148,204,0.14)',
    backAsset: 'assets/props/chapelback.jpeg',
    midPlate: {
      asset: 'assets/props/chapelmid.png',
      natW: 1584,
      natH: 672,
      widthFrac: 1.06,
      cxFrac: 0.5,
      bottomFrac: 0.97,
    },
    frontPlate: {
      asset: 'assets/props/chapelfront.png',
      natW: 1584,
      natH: 672,
      widthFrac: 1.05,
      cxFrac: 0.5,
      bottomFrac: 1.02,
    },
    focalX: 50,
    focalY: 52,
  },
  4: {
    numeral: 'IV',
    title: 'The End of the World',
    sub: 'Uzumaki',
    accent: '#ffe0bc',
    rule: 'rgba(242,108,46,0.82)',
    glow: 'rgba(168,30,24,0.58)',
    bg: 'radial-gradient(ellipse 100% 82% at 50% 42%, #68130a 0%, #240605 46%, #050203 100%)',
    bgTop: '#68130a',
    bgMid: '#240605',
    bgBot: '#050203',
    mistRgba: 'rgba(212,48,24,0.22)',
    backAsset: 'assets/props/endback.jpeg',
    midPlate: {
      asset: 'assets/props/endmid.png',
      natW: 1584,
      natH: 672,
      widthFrac: 1.06,
      cxFrac: 0.5,
      bottomFrac: 0.93,
    },
    frontPlate: {
      asset: 'assets/props/endfront.png',
      natW: 1376,
      natH: 768,
      widthFrac: 1.0,
      cxFrac: 0.5,
      bottomFrac: 1.0,
    },
    focalX: VORTEX_CX_PCT,
    focalY: VORTEX_CY_PCT,
  },
};

type ViewportMode = 'desktop' | 'mobile-landscape' | 'mobile-portrait';

interface ViewportMetrics {
  w: number;
  h: number;
  mode: ViewportMode;
}

function readViewportMetrics(): ViewportMetrics {
  if (typeof window === 'undefined') {
    return { w: 1280, h: 720, mode: 'desktop' };
  }
  const vv = window.visualViewport;
  const w = Math.max(1, Math.round(vv ? vv.width : window.innerWidth));
  const h = Math.max(1, Math.round(vv ? vv.height : window.innerHeight));
  const isCoarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const isMobile = w <= 960 || h <= 540 || isCoarse;
  const mode: ViewportMode = !isMobile ? 'desktop' : h > w ? 'mobile-portrait' : 'mobile-landscape';
  return { w, h, mode };
}

// Logarithmic tapered vortex ribbon matching endback.jpeg's broad hurricane-pitch arms.
// Rotating clockwise (actCutSpin) pulls every sweeping arm smoothly inward into the dark eye.
const buildLogVortexRibbon = (
  turns: number,
  startR: number,
  maxR: number,
  maxHalfWidth: number,
  phase: number,
  steps = 76
) => {
  const outer: string[] = [];
  const inner: string[] = [];
  const ratio = maxR / startR;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const t = phase + u * turns * Math.PI * 2;
    const r = startR * Math.pow(ratio, u);
    const hw = maxHalfWidth * Math.sin(Math.PI * Math.pow(u, 0.72)) * (0.35 + 0.65 * (r / maxR));
    const cos = Math.cos(t);
    const sin = Math.sin(t);
    outer.push(`${(50 + cos * (r + hw)).toFixed(2)} ${(50 + sin * (r + hw)).toFixed(2)}`);
    inner.push(`${(50 + cos * Math.max(0.8, r - hw)).toFixed(2)} ${(50 + sin * Math.max(0.8, r - hw)).toFixed(2)}`);
  }
  return `M ${outer[0]} L ${outer.slice(1).join(' L ')} L ${inner.reverse().join(' L ')} Z`;
};

const buildLogSpiralStroke = (turns: number, startR: number, maxR: number, phase: number, steps = 84) => {
  const ratio = maxR / startR;
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const t = phase + u * turns * Math.PI * 2;
    const r = startR * Math.pow(ratio, u);
    d += `${i === 0 ? 'M' : ' L'}${(50 + Math.cos(t) * r).toFixed(2)} ${(50 + Math.sin(t) * r).toFixed(2)}`;
  }
  return d;
};

const VORTEX_PHASES = [0, 1.28, 2.52, 3.8, 5.04];

const VORTEX_EMBER_ARMS = VORTEX_PHASES.map((phase, idx) => ({
  wide: buildLogVortexRibbon(1.38, 4.4, 49.4, idx % 2 === 0 ? 3.5 : 2.6, phase),
  mid: buildLogVortexRibbon(1.38, 4.5, 49.0, idx % 2 === 0 ? 1.85 : 1.35, phase + 0.02),
  core: buildLogSpiralStroke(1.38, 4.8, 48.2, phase + 0.04),
}));

const VORTEX_ASH_RIFTS = [0.62, 1.9, 3.16, 4.42, 5.66].map((phase, idx) =>
  buildLogVortexRibbon(1.34, 4.6, 49.2, idx % 2 === 0 ? 3.6 : 2.8, phase)
);

const VORTEX_DEBRIS_SPECKS = Array.from({ length: 24 }, (_, i) => {
  const u = (i + 0.5) / 24;
  const phase = (i * 2.39996) % (Math.PI * 2);
  const r = 6.5 * Math.pow(46.5 / 6.5, u);
  const t = phase + u * 1.45 * Math.PI * 2;
  const cx = 50 + Math.cos(t) * r;
  const cy = 50 + Math.sin(t) * r;
  const rot = (t * 180) / Math.PI + 78;
  return {
    cx: Number(cx.toFixed(2)),
    cy: Number(cy.toFixed(2)),
    rx: Number((0.46 + (i % 4) * 0.2).toFixed(2)),
    ry: Number((0.18 + (i % 3) * 0.08).toFixed(2)),
    rot: Number(rot.toFixed(1)),
    hot: i % 3 !== 0,
  };
});

// Precomputed normalized ([-0.5, 0.5]) spiral arm polylines for ultra-fast mobile 2D canvas rendering
const CANVAS_SPIRAL_ARMS = VORTEX_PHASES.map((phase) => {
  const pts: Array<{ x: number; y: number; w: number }> = [];
  const steps = 44;
  const startR = 0.045;
  const maxR = 0.49;
  const ratio = maxR / startR;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const t = phase + u * 1.36 * Math.PI * 2;
    const r = startR * Math.pow(ratio, u);
    pts.push({
      x: Math.cos(t) * r,
      y: Math.sin(t) * r,
      w: Math.sin(Math.PI * Math.pow(u, 0.72)) * (0.35 + 0.65 * (r / maxR)),
    });
  }
  return pts;
});

function computeStageRect(vw: number, vh: number, focalX: number) {
  const width = Math.max(vw, vh * STAGE_AR);
  const height = Math.max(vh, vw / STAGE_AR);
  const desiredLeft = vw * 0.5 - width * (focalX / 100);
  const left = Math.min(0, Math.max(vw - width, desiredLeft));
  const top = (vh - height) * 0.5;
  return { width, height, left, top };
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

/**
 * Single-surface 2D canvas compositor for mobile devices.
 * Eliminates mobile WebKit/Chrome GPU layer-tree eviction (blank screens, missing plates,
 * elements popping in/out, and stutter) by compositing Back + Sky FX + Mid + Front plates
 * onto ONE GPU texture with zero nested CSS transforms or SVG filter layers.
 */
const MobileCutsceneCanvas: React.FC<{
  act: number;
  copy: ActCopy;
  backSrc: string;
  midSrc: string;
  frontSrc: string;
  moonSrc: string | null;
  viewport: ViewportMetrics;
}> = ({ act, copy, backSrc, midSrc, frontSrc, moonSrc, viewport }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let backImg: HTMLImageElement | null = null;
    let midImg: HTMLImageElement | null = null;
    let frontImg: HTMLImageElement | null = null;
    let moonImg: HTMLImageElement | null = null;
    let backReadyAt: number | null = null;
    let midReadyAt: number | null = null;
    let frontReadyAt: number | null = null;
    let moonReadyAt: number | null = null;
    const startMs = performance.now();

    const loadPlate = (src: string, onReady: (img: HTMLImageElement) => void) => {
      const img = new Image();
      img.decoding = 'async';
      const finish = () => {
        if (cancelled) return;
        if (img.naturalWidth > 0) {
          onReady(img);
        }
      };
      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().then(finish).catch(finish);
        } else {
          finish();
        }
      };
      img.onerror = () => {
        if (!cancelled && !src.includes('?r=')) {
          img.src = `${src}?r=${Date.now()}`;
        }
      };
      img.src = src;
      if (img.complete && img.naturalWidth > 0) {
        finish();
      }
    };

    loadPlate(backSrc, (img) => {
      backImg = img;
      backReadyAt = performance.now();
    });
    loadPlate(midSrc, (img) => {
      midImg = img;
      midReadyAt = performance.now();
    });
    loadPlate(frontSrc, (img) => {
      frontImg = img;
      frontReadyAt = performance.now();
    });
    if (moonSrc) {
      loadPlate(moonSrc, (img) => {
        moonImg = img;
        moonReadyAt = performance.now();
      });
    }

    const drawFrame = (now: number) => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }

      const { w: vw, h: vh } = viewportRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const targetW = Math.max(1, Math.round(vw * dpr));
      const targetH = Math.max(1, Math.round(vh * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      // 0. Guaranteed opaque atmospheric backdrop (never pitch-black blank)
      const bgGrad = ctx.createRadialGradient(vw * 0.5, vh * 0.32, 10, vw * 0.5, vh * 0.42, Math.max(vw, vh) * 0.85);
      bgGrad.addColorStop(0, copy.bgTop);
      bgGrad.addColorStop(0.55, copy.bgMid);
      bgGrad.addColorStop(1, copy.bgBot);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, vw, vh);

      const elapsed = (now - startMs) / 1000;
      const pushProgress = easeOutCubic(elapsed / 7.5);
      const stage = computeStageRect(vw, vh, copy.focalX);
      const focalOffX = stage.width * (copy.focalX / 100);
      const focalOffY = stage.height * (copy.focalY / 100);
      const anchorX = stage.left + focalOffX;
      const anchorY = stage.top + focalOffY;

      // 1. BACK PLATE + SKY FX (gentle parallax push)
      if (backImg && backReadyAt !== null) {
        const alpha = Math.min(1, (now - backReadyAt) / 280);
        const backScale = 1.0 + 0.035 * pushProgress;
        const backShiftY = stage.height * (0.003 - 0.006 * pushProgress);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(anchorX, anchorY + backShiftY);
        ctx.scale(backScale, backScale);
        ctx.drawImage(backImg, -focalOffX, -focalOffY, stage.width, stage.height);

        // Act 1: Blood Moon rising in upper-right sky behind mid/front trees
        if (act === 1 && copy.moonPlate && moonImg && moonReadyAt !== null) {
          const mBox = computePlateBox(stage, copy.moonPlate);
          const moonAlpha = Math.min(1, (now - moonReadyAt) / 300);
          const moonPulse = 0.72 + 0.28 * (0.5 + 0.5 * Math.sin((elapsed / 3.4) * Math.PI * 2));
          const mcx = -focalOffX + mBox.x + mBox.w * 0.5;
          const mcy = -focalOffY + mBox.y + mBox.h * 0.5;
          const mr = mBox.w * 1.15;

          ctx.save();
          ctx.globalAlpha = alpha * moonAlpha;
          const mGrad = ctx.createRadialGradient(mcx, mcy, mBox.w * 0.18, mcx, mcy, mr);
          mGrad.addColorStop(0, `rgba(220,38,38,${(0.46 * moonPulse).toFixed(3)})`);
          mGrad.addColorStop(0.5, `rgba(153,27,27,${(0.18 * moonPulse).toFixed(3)})`);
          mGrad.addColorStop(1, 'rgba(153,27,27,0)');
          ctx.fillStyle = mGrad;
          ctx.beginPath();
          ctx.arc(mcx, mcy, mr, 0, Math.PI * 2);
          ctx.fill();
          ctx.drawImage(moonImg, -focalOffX + mBox.x, -focalOffY + mBox.y, mBox.w, mBox.h);
          ctx.restore();
        }

        // Act 3: Intermittent storm lightning behind chapel ruins
        if (act === 3) {
          const cycle = (elapsed % 5.6) / 5.6;
          let flash = 0;
          if (cycle > 0.34 && cycle < 0.38) flash = 0.45 * Math.sin(((cycle - 0.34) / 0.04) * Math.PI);
          else if (cycle > 0.74 && cycle < 0.79) flash = 0.58 * Math.sin(((cycle - 0.74) / 0.05) * Math.PI);
          if (flash > 0.01) {
            const lx = -focalOffX + stage.width * 0.34;
            const ly = -focalOffY + stage.height * 0.26;
            const lGrad = ctx.createRadialGradient(lx, ly, 4, lx, ly, stage.width * 0.38);
            lGrad.addColorStop(0, `rgba(214,230,255,${(flash * 0.85).toFixed(3)})`);
            lGrad.addColorStop(0.45, `rgba(124,158,230,${(flash * 0.32).toFixed(3)})`);
            lGrad.addColorStop(1, 'rgba(124,158,230,0)');
            ctx.fillStyle = lGrad;
            ctx.fillRect(-focalOffX, -focalOffY, stage.width, stage.height);
          }
        }

        // Act 4: Pure 2D-canvas logarithmic Uzumaki spiral + swirling debris + obsidian eye
        if (act === 4) {
          const spiralDiam = Math.min(stage.width * 1.05, 920);
          const halfDiam = spiralDiam * 0.5;
          const spinAngle = (elapsed / 28) * Math.PI * 2;
          ctx.save();
          ctx.rotate(spinAngle);

          const wideGrad = ctx.createRadialGradient(0, 0, halfDiam * 0.08, 0, 0, halfDiam);
          wideGrad.addColorStop(0, 'rgba(196, 38, 22, 0)');
          wideGrad.addColorStop(0.18, 'rgba(196, 38, 22, 0.22)');
          wideGrad.addColorStop(0.5, 'rgba(180, 32, 20, 0.24)');
          wideGrad.addColorStop(0.82, 'rgba(140, 24, 20, 0.08)');
          wideGrad.addColorStop(1, 'rgba(120, 20, 18, 0)');

          const midGrad = ctx.createRadialGradient(0, 0, halfDiam * 0.08, 0, 0, halfDiam * 0.94);
          midGrad.addColorStop(0, 'rgba(249, 115, 22, 0)');
          midGrad.addColorStop(0.2, 'rgba(234, 88, 12, 0.24)');
          midGrad.addColorStop(0.52, 'rgba(220, 38, 38, 0.20)');
          midGrad.addColorStop(0.84, 'rgba(185, 28, 28, 0.06)');
          midGrad.addColorStop(1, 'rgba(127, 29, 29, 0)');

          const coreGrad = ctx.createRadialGradient(0, 0, halfDiam * 0.1, 0, 0, halfDiam * 0.88);
          coreGrad.addColorStop(0, 'rgba(255, 168, 92, 0)');
          coreGrad.addColorStop(0.22, 'rgba(255, 152, 82, 0.34)');
          coreGrad.addColorStop(0.54, 'rgba(249, 115, 22, 0.22)');
          coreGrad.addColorStop(0.86, 'rgba(220, 38, 38, 0.05)');
          coreGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');

          for (let aIdx = 0; aIdx < CANVAS_SPIRAL_ARMS.length; aIdx++) {
            const pts = CANVAS_SPIRAL_ARMS[aIdx];
            ctx.beginPath();
            for (let i = 0; i < pts.length; i++) {
              const px = pts[i].x * spiralDiam;
              const py = pts[i].y * spiralDiam;
              if (i === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.strokeStyle = wideGrad;
            ctx.lineWidth = spiralDiam * 0.042;
            ctx.lineCap = 'round';
            ctx.stroke();

            ctx.strokeStyle = midGrad;
            ctx.lineWidth = spiralDiam * 0.018;
            ctx.stroke();

            ctx.strokeStyle = coreGrad;
            ctx.lineWidth = Math.max(1.2, spiralDiam * 0.0045);
            ctx.stroke();
          }

          for (let i = 0; i < VORTEX_DEBRIS_SPECKS.length; i++) {
            const sp = VORTEX_DEBRIS_SPECKS[i];
            const sx = ((sp.cx - 50) / 100) * spiralDiam;
            const sy = ((sp.cy - 50) / 100) * spiralDiam;
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate((sp.rot * Math.PI) / 180);
            ctx.fillStyle = sp.hot ? 'rgba(255, 168, 92, 0.52)' : 'rgba(220, 56, 32, 0.40)';
            ctx.beginPath();
            ctx.ellipse(0, 0, (sp.rx / 100) * spiralDiam, (sp.ry / 100) * spiralDiam, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();

          const pulse = 0.96 + 0.08 * (0.5 + 0.5 * Math.sin((elapsed / 4.2) * Math.PI * 2));
          const coreR = stage.width * 0.062 * pulse;
          const eyeGrad = ctx.createRadialGradient(0, 0, coreR * 0.1, 0, 0, coreR);
          eyeGrad.addColorStop(0, 'rgba(2,1,2,0.98)');
          eyeGrad.addColorStop(0.56, 'rgba(4,1,2,0.9)');
          eyeGrad.addColorStop(0.76, 'rgba(196,34,22,0.46)');
          eyeGrad.addColorStop(0.88, 'rgba(251,146,60,0.2)');
          eyeGrad.addColorStop(1, 'rgba(251,146,60,0)');
          ctx.fillStyle = eyeGrad;
          ctx.beginPath();
          ctx.arc(0, 0, coreR, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // 2. MIDGROUND PLATE (intermediate parallax depth between sky and foreground)
      if (midImg && midReadyAt !== null) {
        const alpha = Math.min(1, (now - midReadyAt) / 280);
        const midScale = 1.015 + 0.095 * pushProgress;
        const midShiftY = stage.height * (0.014 - 0.028 * pushProgress);
        const midBox = computePlateBox(stage, copy.midPlate);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(anchorX, anchorY + midShiftY);
        ctx.scale(midScale, midScale);
        ctx.drawImage(midImg, -focalOffX + midBox.x, -focalOffY + midBox.y, midBox.w, midBox.h);
        ctx.restore();
      }

      // 3. MID-TO-FRONT ATMOSPHERE: Soft drifting ground mist separating midground from foreground
      const mistShift = Math.sin((elapsed / 16) * Math.PI * 2) * vw * 0.03;
      const mistRadius = Math.min(vw * 0.58, vh * 0.72);
      const mistGrad = ctx.createRadialGradient(vw * 0.5 + mistShift, vh * 1.02, 8, vw * 0.5 + mistShift, vh * 1.02, mistRadius);
      mistGrad.addColorStop(0, copy.mistRgba);
      mistGrad.addColorStop(0.55, copy.mistRgba.replace(/[\d.]+\)$/, '0.07)'));
      mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, 0, vw, vh);

      // 4. FRONT PLATE (closest parallax push)
      if (frontImg && frontReadyAt !== null) {
        const alpha = Math.min(1, (now - frontReadyAt) / 280);
        const frontScale = 1.03 + 0.165 * pushProgress;
        const frontShiftY = stage.height * (0.028 - 0.052 * pushProgress);
        const frontBox = computePlateBox(stage, copy.frontPlate);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(anchorX, anchorY + frontShiftY);
        ctx.scale(frontScale, frontScale);
        ctx.drawImage(frontImg, -focalOffX + frontBox.x, -focalOffY + frontBox.y, frontBox.w, frontBox.h);
        ctx.restore();
      }

      // 5. CINEMATIC EDGE VIGNETTE
      const vig = ctx.createRadialGradient(vw * 0.5, vh * 0.5, Math.min(vw, vh) * 0.34, vw * 0.5, vh * 0.5, Math.max(vw, vh) * 0.74);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.72)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, vw, vh);

      ctx.restore();
      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [act, copy, backSrc, midSrc, frontSrc, moonSrc]);

  return (
    <canvas
      ref={canvasRef}
      data-cutscene-mobile-canvas="true"
      aria-hidden="true"
      className="absolute inset-0 w-full h-full block pointer-events-none"
    />
  );
};

export const ActCutscene: React.FC<ActCutsceneProps> = ({ act, onDone }) => {
  const a = Math.min(4, Math.max(1, act));
  const copy = ACT_COPY[a];
  const baseUrl = import.meta.env.BASE_URL || './';
  const backSrc = `${baseUrl}${copy.backAsset}`;
  const midSrc = `${baseUrl}${copy.midPlate.asset}`;
  const frontSrc = `${baseUrl}${copy.frontPlate.asset}`;
  const moonSrc = copy.moonPlate ? `${baseUrl}${copy.moonPlate.asset}` : null;

  const [leaving, setLeaving] = useState(false);
  const [imagesReady, setImagesReady] = useState(false);
  const [revealStage, setRevealStage] = useState<number>(0);
  const [viewport, setViewport] = useState<ViewportMetrics>(() => readViewportMetrics());
  const armedRef = useRef(false);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const timers = useRef<number[]>([]);

  const isMobile = viewport.mode !== 'desktop';
  const isPortrait = viewport.mode === 'mobile-portrait';

  useEffect(() => {
    const onResize = () => setViewport(readViewportMetrics());
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, []);

  // Desktop: decode all plates into GPU memory before fading in
  useEffect(() => {
    if (isMobile) {
      setImagesReady(true);
      return;
    }
    let cancelled = false;
    setImagesReady(false);
    const decodeImg = (src: string) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.src = src;
        const done = () => resolve();
        if (img.complete) {
          if (typeof img.decode === 'function') {
            img.decode().then(done).catch(done);
          } else {
            done();
          }
          return;
        }
        img.onload = () => {
          if (typeof img.decode === 'function') {
            img.decode().then(done).catch(done);
          } else {
            done();
          }
        };
        img.onerror = done;
      });

    const safety = window.setTimeout(() => {
      if (!cancelled) setImagesReady(true);
    }, 950);

    const urls = [backSrc, midSrc, frontSrc];
    if (moonSrc) urls.push(moonSrc);
    Promise.all(urls.map(decodeImg)).then(() => {
      window.clearTimeout(safety);
      if (!cancelled) setImagesReady(true);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(safety);
    };
  }, [backSrc, midSrc, frontSrc, moonSrc, isMobile]);

  // The smoke stays down until the plates are painted, and the title does not start behind it
  useLayoutEffect(() => {
    if (!imagesReady) return holdTransition();
  }, [imagesReady]);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setLeaving(true);
    timers.current.push(window.setTimeout(() => onDoneRef.current(), FADE_MS));
  }, []);

  useEffect(() => {
    if (!imagesReady) return;
    timers.current.push(window.setTimeout(() => setRevealStage(1), 160));
    timers.current.push(window.setTimeout(() => setRevealStage(2), 520));
    timers.current.push(window.setTimeout(() => setRevealStage(3), 900));
    timers.current.push(window.setTimeout(() => setRevealStage(4), 1350));
    timers.current.push(window.setTimeout(() => { armedRef.current = true; }, ARM_MS));
    timers.current.push(window.setTimeout(finish, TOTAL_MS));
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (armedRef.current) finish();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
      window.removeEventListener('keydown', onKey, true);
    };
  }, [finish, imagesReady]);

  const stage = useMemo(
    () => computeStageRect(viewport.w, viewport.h, copy.focalX),
    [viewport.w, viewport.h, copy.focalX]
  );

  const midBox = useMemo(() => computePlateBox(stage, copy.midPlate), [stage, copy.midPlate]);
  const frontBox = useMemo(() => computePlateBox(stage, copy.frontPlate), [stage, copy.frontPlate]);
  const moonBox = useMemo(
    () => (copy.moonPlate ? computePlateBox(stage, copy.moonPlate) : null),
    [stage, copy.moonPlate]
  );

  // Exact pixel positions inside the 1376x768 stage frame for desktop Act 4 vortex
  const vortexCx = stage.width * (VORTEX_CX_PCT / 100);
  const vortexCy = stage.height * (VORTEX_CY_PCT / 100);
  const outerSpiralSize = stage.width * 1.14;
  const innerSpiralSize = stage.width * 0.92;
  const coreEyeSize = stage.width * 0.118;

  const bannerTop =
    a === 4
      ? isMobile
        ? isPortrait
          ? '9%'
          : '4%'
        : '7%'
      : isMobile
        ? isPortrait
          ? '12%'
          : '6%'
        : '11%';

  const content = (
    <div
      onClick={() => { if (armedRef.current) finish(); }}
      data-cutscene-mode={viewport.mode}
      data-cutscene-act={a}
      className="act-cut fixed inset-0 z-[250] overflow-hidden select-none cursor-pointer pointer-events-auto"
      style={{
        width: '100%',
        height: '100%',
        background: '#020103',
        opacity: leaving ? 0 : 1,
        transition: `opacity ${FADE_MS}ms ease-in`,
      }}
    >
      {isMobile ? (
        <MobileCutsceneCanvas
          act={a}
          copy={copy}
          backSrc={backSrc}
          midSrc={midSrc}
          frontSrc={frontSrc}
          moonSrc={moonSrc}
          viewport={viewport}
        />
      ) : (
        <>
          {/* Fallback atmospheric gradient while image decodes */}
          <div className="absolute inset-0 z-0" style={{ background: copy.bg }} />

          {/* Decoded Stage Wrapper (Desktop 3-plane parallax DOM rig) */}
          <div
            className="absolute inset-0 z-[1]"
            style={{
              opacity: imagesReady ? 1 : 0,
              transition: 'opacity 320ms ease-out',
            }}
          >
            {/* PLANE 1 (BACK): Hand-illustrated backdrop plate + Act-specific sky FX */}
            <div className="absolute inset-0 z-[1] overflow-hidden pointer-events-none">
              <div
                className="absolute act-cut-gpu"
                style={{
                  left: `${stage.left}px`,
                  top: `${stage.top}px`,
                  width: `${stage.width}px`,
                  height: `${stage.height}px`,
                  transformOrigin: `${copy.focalX}% ${copy.focalY}%`,
                  animation: imagesReady ? 'actCutBackPush 7.8s ease-out both' : undefined,
                  willChange: 'transform',
                }}
              >
                <img
                  src={backSrc}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="async"
                  draggable={false}
                  className="block w-full h-full object-fill select-none"
                />

                {/* Act 1: Blood Moon rising in upper-right sky behind mausoleums & dead tree */}
                {a === 1 && moonSrc && moonBox && (
                  <>
                    <div
                      className="absolute rounded-full pointer-events-none act-cut-ember-pulse"
                      style={{
                        left: `${moonBox.x + moonBox.w * 0.5 - moonBox.w * 1.15}px`,
                        top: `${moonBox.y + moonBox.h * 0.5 - moonBox.w * 1.15}px`,
                        width: `${moonBox.w * 2.3}px`,
                        height: `${moonBox.w * 2.3}px`,
                        background:
                          'radial-gradient(circle, rgba(220,38,38,0.46) 0%, rgba(153,27,27,0.18) 48%, transparent 74%)',
                      }}
                    />
                    <img
                      src={moonSrc}
                      alt=""
                      aria-hidden="true"
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      className="absolute block select-none pointer-events-none"
                      style={{
                        left: `${moonBox.x}px`,
                        top: `${moonBox.y}px`,
                        width: `${moonBox.w}px`,
                        height: `${moonBox.h}px`,
                      }}
                    />
                  </>
                )}

                {/* Act 3: Intermittent storm lightning sheet flashing behind chapel ruins */}
                {a === 3 && (
                  <div
                    className="absolute inset-0 pointer-events-none act-cut-lightning"
                    style={{
                      background:
                        'radial-gradient(ellipse 46% 58% at 34% 26%, rgba(214,230,255,0.58) 0%, rgba(124,158,230,0.2) 42%, transparent 72%)',
                    }}
                  />
                )}

                {/* Act 4: GPU-Native Uzumaki Spiral Rig */}
                {a === 4 && (
                  <div
                    data-cutscene-uzumaki="true"
                    className="absolute inset-0 overflow-hidden pointer-events-none"
                  >
                    {/* Layer A: Rotating Dark Ash-Rifts */}
                    <div
                      className="absolute act-cut-gpu"
                      style={{
                        left: `${vortexCx - outerSpiralSize / 2}px`,
                        top: `${vortexCy - outerSpiralSize / 2}px`,
                        width: `${outerSpiralSize}px`,
                        height: `${outerSpiralSize}px`,
                        mixBlendMode: 'multiply',
                        opacity: 0.52,
                      }}
                    >
                      <div
                        className="w-full h-full act-cut-gpu"
                        style={{ animation: 'actCutSpin 42s linear infinite', willChange: 'transform' }}
                      >
                        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
                          <defs>
                            <radialGradient id="uzumaki-ash-grad" cx="50%" cy="50%" r="50%">
                              <stop offset="0%" stopColor="#0e0404" stopOpacity="0" />
                              <stop offset="12%" stopColor="#0e0404" stopOpacity="0.72" />
                              <stop offset="56%" stopColor="#0e0404" stopOpacity="0.82" />
                              <stop offset="84%" stopColor="#0e0404" stopOpacity="0.28" />
                              <stop offset="100%" stopColor="#0e0404" stopOpacity="0" />
                            </radialGradient>
                          </defs>
                          {VORTEX_ASH_RIFTS.map((d, i) => (
                            <path key={i} d={d} fill="url(#uzumaki-ash-grad)" />
                          ))}
                        </svg>
                      </div>
                    </div>

                    {/* Layer B: Sweeping Logarithmic Fiery Maelstrom Arms */}
                    <div
                      className="absolute act-cut-gpu"
                      style={{
                        left: `${vortexCx - outerSpiralSize / 2}px`,
                        top: `${vortexCy - outerSpiralSize / 2}px`,
                        width: `${outerSpiralSize}px`,
                        height: `${outerSpiralSize}px`,
                        mixBlendMode: 'screen',
                      }}
                    >
                      <div
                        className="w-full h-full act-cut-gpu"
                        style={{ animation: 'actCutSpin 30s linear infinite', willChange: 'transform' }}
                      >
                        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
                          <defs>
                            <radialGradient id="uzumaki-ember-wide" cx="50%" cy="50%" r="50%">
                              <stop offset="0%" stopColor="#c42616" stopOpacity="0" />
                              <stop offset="11%" stopColor="#c42616" stopOpacity="0.26" />
                              <stop offset="46%" stopColor="#c42616" stopOpacity="0.34" />
                              <stop offset="78%" stopColor="#991b1b" stopOpacity="0.14" />
                              <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0" />
                            </radialGradient>
                            <radialGradient id="uzumaki-ember-mid" cx="50%" cy="50%" r="50%">
                              <stop offset="0%" stopColor="#f97316" stopOpacity="0" />
                              <stop offset="13%" stopColor="#ea580c" stopOpacity="0.32" />
                              <stop offset="48%" stopColor="#dc2626" stopOpacity="0.3" />
                              <stop offset="80%" stopColor="#b91c1c" stopOpacity="0.1" />
                              <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0" />
                            </radialGradient>
                            <radialGradient id="uzumaki-core-stroke" cx="50%" cy="50%" r="50%">
                              <stop offset="0%" stopColor="#ff9454" stopOpacity="0" />
                              <stop offset="14%" stopColor="#ff9454" stopOpacity="0.48" />
                              <stop offset="50%" stopColor="#fb923c" stopOpacity="0.34" />
                              <stop offset="82%" stopColor="#ef4444" stopOpacity="0.1" />
                              <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
                            </radialGradient>
                          </defs>
                          {VORTEX_EMBER_ARMS.map((arm, i) => (
                            <React.Fragment key={i}>
                              <path d={arm.wide} fill="url(#uzumaki-ember-wide)" />
                              <path d={arm.mid} fill="url(#uzumaki-ember-mid)" />
                              <path
                                d={arm.core}
                                fill="none"
                                stroke="url(#uzumaki-core-stroke)"
                                strokeWidth="0.52"
                                strokeLinecap="round"
                              />
                            </React.Fragment>
                          ))}
                        </svg>
                      </div>
                    </div>

                    {/* Layer C: Faster counter-paced swirling ember & debris specks */}
                    <div
                      className="absolute act-cut-gpu"
                      style={{
                        left: `${vortexCx - innerSpiralSize / 2}px`,
                        top: `${vortexCy - innerSpiralSize / 2}px`,
                        width: `${innerSpiralSize}px`,
                        height: `${innerSpiralSize}px`,
                        mixBlendMode: 'screen',
                      }}
                    >
                      <div
                        className="w-full h-full act-cut-gpu"
                        style={{ animation: 'actCutSpin 22s linear infinite', willChange: 'transform' }}
                      >
                        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
                          {VORTEX_DEBRIS_SPECKS.map((sp, i) => (
                            <ellipse
                              key={i}
                              cx={sp.cx}
                              cy={sp.cy}
                              rx={sp.rx}
                              ry={sp.ry}
                              transform={`rotate(${sp.rot} ${sp.cx} ${sp.cy})`}
                              fill={sp.hot ? 'rgba(255, 168, 92, 0.68)' : 'rgba(220, 56, 32, 0.52)'}
                            />
                          ))}
                        </svg>
                      </div>
                    </div>

                    {/* Breathing Obsidian Abyss Eye Core locked to exact vortex centroid */}
                    <div
                      className="absolute rounded-full act-cut-gpu"
                      style={{
                        left: `${vortexCx - coreEyeSize / 2}px`,
                        top: `${vortexCy - coreEyeSize / 2}px`,
                        width: `${coreEyeSize}px`,
                        height: `${coreEyeSize}px`,
                        background:
                          'radial-gradient(circle closest-side, rgba(2,1,2,0.98) 0%, rgba(4,1,2,0.9) 56%, rgba(196,34,22,0.46) 76%, rgba(251,146,60,0.2) 88%, transparent 100%)',
                        animation: 'actCutCorePulse 4.2s ease-in-out infinite',
                        willChange: 'transform, opacity',
                      }}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* PLANE 2 (MIDGROUND): Transparent RGBA midground plate with intermediate parallax */}
            <div className="absolute inset-0 z-[2] overflow-hidden pointer-events-none">
              <div
                className="absolute act-cut-gpu"
                style={{
                  left: `${stage.left}px`,
                  top: `${stage.top}px`,
                  width: `${stage.width}px`,
                  height: `${stage.height}px`,
                  transformOrigin: `${copy.focalX}% ${copy.focalY}%`,
                  animation: imagesReady ? 'actCutMidPush 7.8s ease-out both' : undefined,
                  willChange: 'transform',
                }}
              >
                <img
                  src={midSrc}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="async"
                  draggable={false}
                  className="absolute block select-none"
                  style={{
                    left: `${midBox.x}px`,
                    top: `${midBox.y}px`,
                    width: `${midBox.w}px`,
                    height: `${midBox.h}px`,
                  }}
                />
              </div>
            </div>

            {/* PLANE 3 (ATMOSPHERE): Weather particles & drifting ground mist separating mid from front */}
            <ActWeather act={a} posClass="absolute inset-0 z-[3]" keyPrefix="cutscene" />

            <div
              className="absolute -inset-x-[10%] bottom-0 h-[34%] z-[3] pointer-events-none act-cut-mist act-cut-gpu"
              style={{
                background: `radial-gradient(ellipse 68% 58% at 50% 96%, ${copy.mistRgba} 0%, transparent 74%)`,
              }}
            />

            {/* PLANE 4 (FRONT): Transparent RGBA foreground plate with closest parallax */}
            <div className="absolute inset-0 z-[4] overflow-hidden pointer-events-none">
              <div
                className="absolute act-cut-gpu"
                style={{
                  left: `${stage.left}px`,
                  top: `${stage.top}px`,
                  width: `${stage.width}px`,
                  height: `${stage.height}px`,
                  transformOrigin: `${copy.focalX}% ${copy.focalY}%`,
                  animation: imagesReady ? 'actCutFrontPush 7.8s ease-out both' : undefined,
                  willChange: 'transform',
                }}
              >
                <img
                  src={frontSrc}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="async"
                  draggable={false}
                  className="absolute block select-none"
                  style={{
                    left: `${frontBox.x}px`,
                    top: `${frontBox.y}px`,
                    width: `${frontBox.w}px`,
                    height: `${frontBox.h}px`,
                  }}
                />

                {a === 4 && (
                  <div
                    className="absolute inset-x-0 bottom-0 h-[44%] pointer-events-none act-cut-ember-pulse"
                    style={{
                      background:
                        'radial-gradient(ellipse 62% 52% at 52% 92%, rgba(249,115,22,0.2) 0%, rgba(185,28,28,0.12) 48%, transparent 78%)',
                      mixBlendMode: 'screen',
                    }}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Cinematic Edge Vignette */}
          <div
            className="absolute inset-0 z-[6] pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse at center, transparent 46%, rgba(0,0,0,0.72) 100%)',
            }}
          />
        </>
      )}

      {/* Act Title Banner — clean high-z-index DOM layer */}
      <div
        data-cutscene-banner="true"
        className="absolute inset-x-0 z-[30] pointer-events-none"
        style={{
          top: bannerTop,
          opacity: revealStage >= 1 ? 1 : 0,
          transition: 'opacity 650ms ease-out',
        }}
      >
        <div
          className={`relative w-full text-center ${
            isMobile ? (isPortrait ? 'py-4 px-5' : 'py-2.5 px-4') : 'py-6 px-6'
          }`}
          style={{
            background: `radial-gradient(ellipse closest-side at 50% 50%, ${copy.glow} 0%, transparent 100%), linear-gradient(90deg, rgba(4,3,6,0.22) 0%, rgba(4,3,6,0.78) 22%, rgba(4,3,6,0.84) 50%, rgba(4,3,6,0.78) 78%, rgba(4,3,6,0.22) 100%)`,
          }}
        >
          <div
            className="pointer-events-none absolute top-0 inset-x-0 h-px"
            style={{ background: `linear-gradient(90deg, transparent 0%, ${copy.rule} 18%, ${copy.rule} 82%, transparent 100%)` }}
          />
          <div
            className="pointer-events-none absolute bottom-0 inset-x-0 h-px"
            style={{ background: `linear-gradient(90deg, transparent 0%, ${copy.rule} 18%, ${copy.rule} 82%, transparent 100%)` }}
          />

          <div
            className="relative z-10 flex items-center justify-center gap-2.5 sm:gap-3.5"
            style={{
              opacity: revealStage >= 2 ? 1 : 0,
              transition: 'opacity 600ms ease-out',
            }}
          >
            <span className="h-px w-10 sm:w-24" style={{ background: `linear-gradient(to right, transparent, ${copy.rule})` }} />
            <span className="w-1.5 h-1.5 rotate-45 opacity-85" style={{ background: copy.accent }} />
            <span
              className="font-mono text-[10px] sm:text-xs font-bold uppercase tracking-[0.46em]"
              style={{ color: copy.accent }}
            >
              Act {copy.numeral}
            </span>
            <span className="w-1.5 h-1.5 rotate-45 opacity-85" style={{ background: copy.accent }} />
            <span className="h-px w-10 sm:w-24" style={{ background: `linear-gradient(to left, transparent, ${copy.rule})` }} />
          </div>

          <div
            data-cutscene-title="true"
            className="relative z-10 mt-1.5 sm:mt-2 font-['Cinzel',_serif] font-black uppercase leading-tight"
            style={{
              fontSize: isMobile
                ? (isPortrait ? 'clamp(1.35rem, 6.4vw, 2.05rem)' : 'clamp(1.15rem, 3.6vw, 1.75rem)')
                : 'clamp(1.75rem, 4.1vw, 3.15rem)',
              letterSpacing: isMobile ? '0.13em' : '0.17em',
              color: copy.accent,
              textShadow: `0 2px 24px ${copy.rule}, 0 2px 8px rgba(0,0,0,1)`,
              opacity: revealStage >= 3 ? 1 : 0,
              transition: 'opacity 700ms ease-out',
            }}
          >
            {copy.title}
          </div>

          <div
            className="relative z-10 mt-1 sm:mt-1.5 font-['Cinzel',_serif] italic tracking-[0.14em]"
            style={{
              fontSize: isMobile ? (isPortrait ? '0.85rem' : '0.75rem') : '0.98rem',
              color: copy.accent,
              opacity: revealStage >= 4 ? 0.88 : 0,
              transition: 'opacity 700ms ease-out',
            }}
          >
            {copy.sub}
          </div>
        </div>
      </div>

      {/* Skip Prompt */}
      <div
        className="absolute bottom-3.5 sm:bottom-5 inset-x-0 text-center text-[9px] font-mono uppercase tracking-[0.28em] text-[#cbb396] z-[30] pointer-events-none"
        style={{
          textShadow: '0 1px 6px rgba(0,0,0,0.95)',
          opacity: revealStage >= 2 ? 0.85 : 0,
          transition: 'opacity 600ms ease-out',
        }}
      >
        {isMobile ? 'Tap anywhere to continue' : 'Click or press Space to skip'}
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(content, document.body);
  }
  return content;
};

export default ActCutscene;
