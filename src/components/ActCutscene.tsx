import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ActWeather from './ActWeather';

interface ActCutsceneProps {
  act: number;
  onDone: () => void;
}

const TOTAL_MS = 6400;
const FADE_MS = 700;
const ARM_MS = 600;

// All 8 hand-illustrated cutscene back/front plates share exact 1376x768 framing.
const STAGE_NAT_W = 1376;
const STAGE_NAT_H = 768;
const STAGE_AR = STAGE_NAT_W / STAGE_NAT_H;

// Measured pixel centroid of the dark vortex eye in public/assets/props/endback.jpeg
const VORTEX_CX_PCT = 52.6;
const VORTEX_CY_PCT = 39.0;

// Measured centroid of the blood-red crescent moon in public/assets/props/cemeteryfront.png
const MOON_CX_PCT = 81.1;
const MOON_CY_PCT = 10.1;

interface ActCopy {
  numeral: string;
  title: string;
  sub: string;
  accent: string;
  rule: string;
  glow: string;
  bg: string;
  backAsset: string;
  frontAsset: string;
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
    backAsset: 'assets/props/cemeteryback.jpeg',
    frontAsset: 'assets/props/cemeteryfront.png',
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
    backAsset: 'assets/props/ossuaryback.jpeg',
    frontAsset: 'assets/props/ossuaryfront.png',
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
    backAsset: 'assets/props/chapelback.jpeg',
    frontAsset: 'assets/props/chapelfront.png',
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
    backAsset: 'assets/props/endback.jpeg',
    frontAsset: 'assets/props/endfront.png',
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

const VORTEX_EMBER_ARMS = [0, 1.28, 2.52, 3.8, 5.04].map((phase, idx) => ({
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

export const ActCutscene: React.FC<ActCutsceneProps> = ({ act, onDone }) => {
  const a = Math.min(4, Math.max(1, act));
  const copy = ACT_COPY[a];
  const baseUrl = import.meta.env.BASE_URL || '/';
  const backSrc = `${baseUrl}${copy.backAsset}`;
  const frontSrc = `${baseUrl}${copy.frontAsset}`;

  const [leaving, setLeaving] = useState(false);
  const [imagesReady, setImagesReady] = useState(false);
  const [revealStage, setRevealStage] = useState<number>(0);
  const [viewport, setViewport] = useState<ViewportMetrics>(() => readViewportMetrics());
  const armedRef = useRef(false);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const timers = useRef<number[]>([]);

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

  // Decode both plates into GPU memory before fading in so mobile never flashes blank/partial tiles
  useEffect(() => {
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
    }, 650);

    Promise.all([decodeImg(backSrc), decodeImg(frontSrc)]).then(() => {
      window.clearTimeout(safety);
      if (!cancelled) setImagesReady(true);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(safety);
    };
  }, [backSrc, frontSrc]);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setLeaving(true);
    timers.current.push(window.setTimeout(() => onDoneRef.current(), FADE_MS));
  }, []);

  useEffect(() => {
    // Explicit JS-driven reveal stages so mobile WebKit/Chromium NEVER freeze CSS animation-delay at opacity:0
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
  }, [finish]);

  const isMobile = viewport.mode !== 'desktop';
  const isPortrait = viewport.mode === 'mobile-portrait';

  // Exact aspect-locked cover stage so back image, foreground PNG, and Act 4's Uzumaki
  // spiral share one 1376x768 coordinate space with zero drift across all viewports.
  const stage = useMemo(() => {
    const { w: vw, h: vh } = viewport;
    const width = Math.max(vw, vh * STAGE_AR);
    const height = Math.max(vh, vw / STAGE_AR);
    const desiredLeft = vw * 0.5 - width * (copy.focalX / 100);
    const left = Math.min(0, Math.max(vw - width, desiredLeft));
    const top = (vh - height) * 0.5;
    return { width, height, left, top };
  }, [viewport, copy.focalX]);

  // Exact pixel positions inside the 1376x768 stage frame for Act 4 vortex & Act 1 blood moon
  const vortexCx = stage.width * (VORTEX_CX_PCT / 100);
  const vortexCy = stage.height * (VORTEX_CY_PCT / 100);
  const outerSpiralSize = isMobile ? Math.min(stage.width * 1.06, 940) : stage.width * 1.14;
  const innerSpiralSize = isMobile ? Math.min(stage.width * 0.86, 760) : stage.width * 0.92;
  const coreEyeSize = stage.width * 0.118;

  const moonCx = stage.width * (MOON_CX_PCT / 100);
  const moonCy = stage.height * (MOON_CY_PCT / 100);
  const moonGlowSize = stage.width * 0.16;

  const backAnim = isMobile
    ? 'actCutBackPushMobile 7.5s ease-out both'
    : 'actCutBackPush 7.8s ease-out both';
  const frontAnim = isMobile
    ? 'actCutFrontPushMobile 7.5s ease-out both'
    : 'actCutFrontPush 7.8s ease-out both';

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

  return (
    <div
      onClick={() => { if (armedRef.current) finish(); }}
      data-cutscene-mode={viewport.mode}
      data-cutscene-act={a}
      className="act-cut fixed inset-0 z-[250] overflow-hidden select-none cursor-pointer pointer-events-auto"
      style={{
        width: '100vw',
        height: '100dvh',
        background: '#020103',
        contain: 'layout paint style',
        opacity: leaving ? 0 : 1,
        transition: `opacity ${FADE_MS}ms ease-in`,
      }}
    >
      {/* Fallback atmospheric gradient while image decodes */}
      <div className="absolute inset-0 z-0" style={{ background: copy.bg }} />

      {/* Decoded Stage Wrapper (fades in smoothly once both plates are ready in GPU memory) */}
      <div
        className="absolute inset-0 z-[1]"
        style={{
          opacity: imagesReady ? 1 : 0,
          transition: 'opacity 320ms ease-out',
        }}
      >
        {/* =====================================================================
            PLANE 1 (BACK): Hand-illustrated backdrop plate + Act-specific sky FX
            ===================================================================== */}
        <div className="absolute inset-0 z-[1] overflow-hidden pointer-events-none">
          <div
            className="absolute act-cut-gpu"
            style={{
              left: `${stage.left}px`,
              top: `${stage.top}px`,
              width: `${stage.width}px`,
              height: `${stage.height}px`,
              transformOrigin: `${copy.focalX}% ${copy.focalY}%`,
              animation: imagesReady ? backAnim : undefined,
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

            {/* Act 4: GPU-Native Uzumaki Spiral Rig — ZERO feGaussianBlur / CSS mask-image so mobile locks 60fps */}
            {a === 4 && (
              <div
                data-cutscene-uzumaki="true"
                className="absolute inset-0 overflow-hidden pointer-events-none"
              >
                {/* Layer A (Desktop): Rotating Dark Ash-Rifts using pre-feathered radialGradient (zero SVG blur filter) */}
                {!isMobile && (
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
                )}

                {/* Layer B: Sweeping Logarithmic Fiery Maelstrom Arms (pure GPU-cached radialGradient SVG) */}
                <div
                  className="absolute act-cut-gpu"
                  style={{
                    left: `${vortexCx - outerSpiralSize / 2}px`,
                    top: `${vortexCy - outerSpiralSize / 2}px`,
                    width: `${outerSpiralSize}px`,
                    height: `${outerSpiralSize}px`,
                    mixBlendMode: isMobile ? undefined : 'screen',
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
                      {/* On mobile, fold debris specks right into this single GPU-rotated SVG layer */}
                      {isMobile &&
                        VORTEX_DEBRIS_SPECKS.map((sp, i) => (
                          <ellipse
                            key={`m-${i}`}
                            cx={sp.cx}
                            cy={sp.cy}
                            rx={sp.rx}
                            ry={sp.ry}
                            transform={`rotate(${sp.rot} ${sp.cx} ${sp.cy})`}
                            fill={sp.hot ? 'rgba(255, 168, 92, 0.6)' : 'rgba(220, 56, 32, 0.48)'}
                          />
                        ))}
                    </svg>
                  </div>
                </div>

                {/* Layer C (Desktop): Faster counter-paced swirling ember & debris specks */}
                {!isMobile && (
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
                )}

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

        {/* =====================================================================
            PLANE 2 (MID ATMOSPHERE): Sandwiched weather on desktop; single GPU glow on mobile
            ===================================================================== */}
        {!isMobile && (
          <ActWeather act={a} posClass="absolute inset-0 z-[2]" keyPrefix="cutscene" />
        )}

        {/* Ground-hugging drifting mist layer for depth separation */}
        <div
          className="absolute -inset-x-[10%] bottom-0 h-[34%] z-[2] pointer-events-none act-cut-mist act-cut-gpu"
          style={{
            background:
              a === 4
                ? 'radial-gradient(ellipse 68% 58% at 50% 96%, rgba(212,48,24,0.22) 0%, transparent 74%)'
                : a === 2
                  ? 'radial-gradient(ellipse 68% 58% at 50% 96%, rgba(138,172,198,0.16) 0%, transparent 74%)'
                  : a === 3
                    ? 'radial-gradient(ellipse 68% 58% at 50% 96%, rgba(124,148,204,0.14) 0%, transparent 74%)'
                    : 'radial-gradient(ellipse 72% 58% at 50% 96%, rgba(208,204,196,0.22) 0%, transparent 76%)',
          }}
        />

        {/* =====================================================================
            PLANE 3 (FRONT): Transparent RGBA foreground plate with closer parallax
            ===================================================================== */}
        <div className="absolute inset-0 z-[3] overflow-hidden pointer-events-none">
          <div
            className="absolute act-cut-gpu"
            style={{
              left: `${stage.left}px`,
              top: `${stage.top}px`,
              width: `${stage.width}px`,
              height: `${stage.height}px`,
              transformOrigin: `${copy.focalX}% ${copy.focalY}%`,
              animation: imagesReady ? frontAnim : undefined,
              willChange: 'transform',
            }}
          >
            {/* Act 1: Soft crimson atmospheric halo centered behind the painted blood-red crescent */}
            {a === 1 && (
              <div
                className="absolute rounded-full pointer-events-none act-cut-ember-pulse"
                style={{
                  left: `${moonCx - moonGlowSize / 2}px`,
                  top: `${moonCy - moonGlowSize / 2}px`,
                  width: `${moonGlowSize}px`,
                  height: `${moonGlowSize}px`,
                  background:
                    'radial-gradient(circle, rgba(220,38,38,0.42) 0%, rgba(153,27,27,0.16) 46%, transparent 74%)',
                }}
              />
            )}

            <img
              src={frontSrc}
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              draggable={false}
              className="block w-full h-full object-fill select-none"
            />

            {/* Act 4: Subtle breathing firelight & rune warmth over foreground crypt */}
            {a === 4 && !isMobile && (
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

      {/* Act Title Banner — explicit high-z-index DOM layers */}
      <div
        data-cutscene-banner="true"
        className="absolute inset-x-0 z-[30] pointer-events-none"
        style={{
          top: bannerTop,
          opacity: revealStage >= 1 ? 1 : 0,
          transition: 'opacity 750ms ease-out',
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
          {/* Explicit Top & Bottom Luminous Rules */}
          <div
            className="pointer-events-none absolute top-0 inset-x-0 h-px"
            style={{ background: `linear-gradient(90deg, transparent 0%, ${copy.rule} 18%, ${copy.rule} 82%, transparent 100%)` }}
          />
          <div
            className="pointer-events-none absolute bottom-0 inset-x-0 h-px"
            style={{ background: `linear-gradient(90deg, transparent 0%, ${copy.rule} 18%, ${copy.rule} 82%, transparent 100%)` }}
          />

          {/* Act Roman Numeral */}
          <div
            className="relative z-10 flex items-center justify-center gap-2.5 sm:gap-3.5"
            style={{
              opacity: revealStage >= 2 ? 1 : 0,
              transform: revealStage >= 2 ? 'translate3d(0, 0, 0)' : 'translate3d(0, 10px, 0)',
              transition: 'opacity 700ms ease-out, transform 700ms cubic-bezier(0.2, 0.7, 0.2, 1)',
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

          {/* Main Act Title */}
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
              transform: revealStage >= 3 ? 'translate3d(0, 0, 0)' : 'translate3d(0, 12px, 0)',
              transition: 'opacity 800ms ease-out, transform 800ms cubic-bezier(0.2, 0.7, 0.2, 1)',
            }}
          >
            {copy.title}
          </div>

          {/* Act Subtitle */}
          <div
            className="relative z-10 mt-1 sm:mt-1.5 font-['Cinzel',_serif] italic tracking-[0.14em]"
            style={{
              fontSize: isMobile ? (isPortrait ? '0.85rem' : '0.75rem') : '0.98rem',
              color: copy.accent,
              opacity: revealStage >= 4 ? 0.88 : 0,
              transform: revealStage >= 4 ? 'translate3d(0, 0, 0)' : 'translate3d(0, 10px, 0)',
              transition: 'opacity 800ms ease-out, transform 800ms cubic-bezier(0.2, 0.7, 0.2, 1)',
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
          transition: 'opacity 700ms ease-out',
        }}
      >
        {isMobile ? 'Tap anywhere to continue' : 'Click or press Space to skip'}
      </div>
    </div>
  );
};

export default ActCutscene;
