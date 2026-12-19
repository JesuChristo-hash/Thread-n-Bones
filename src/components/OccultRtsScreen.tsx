import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
import {
  CATEGORY_META,
  collectLaneAssetPaths,
  GENERAL_RANK_COSTS,
  getRpsRelation,
  LANE_IDS,
  LANE_LABELS,
  LANE_PADS,
  STRUCTURE_SPECS,
} from '../data/laneGeneralsData';
import {
  buildBakedBoardCanvas,
  drawBoardLiveAtmosphere,
  drawLaneCrest,
  LANE_CREST_POS,
} from '../utils/laneBoardRenderer';
import {
  createInitialLaneState,
  getGeneralEffectiveStats,
  setInfraLane,
  skipPlanningPhase,
  stepLaneGame,
  swapGenerals,
  triggerReconSweep,
  triggerReinforce,
  triggerSiegeSurge,
  upgradeGeneral,
} from '../utils/laneGeneralsEngine';
import {
  BRIDGE_CONTROL_INCOME,
  CombatCategory,
  INTEL_DELAY_SEC,
  LANE_FIXED_DT,
  LANE_WORLD_H,
  LANE_WORLD_W,
  LaneGameState,
  LaneId,
  LaneSfxEvent,
  LANING_DURATION,
  PLANNING_DURATION,
  RECON_COST,
  REINFORCE_COST,
  SURGE_COST,
} from '../utils/laneGeneralsTypes';

interface OccultRtsScreenProps {
  onExit: () => void;
}

const BASE = import.meta.env.BASE_URL;

function assetUrl(rel: string): string {
  return `${BASE}assets/${rel}`;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function rankRoman(rank: 1 | 2 | 3): string {
  return rank === 1 ? 'I' : rank === 2 ? 'II' : 'III';
}

export default function OccultRtsScreen({ onExit }: OccultRtsScreenProps) {
  const [stateReady, setStateReady] = useState(false);
  const [swapSourceLane, setSwapSourceLane] = useState<LaneId | null>(null);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [gameSpeed, setGameSpeed] = useState<number>(0.75);
  const [, setHudPulse] = useState(0);

  const stateRef = useRef<LaneGameState | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef(new Map<string, HTMLImageElement>());
  const bakedBoardRef = useRef<HTMLCanvasElement | null>(null);
  const boardDirtyRef = useRef(true);
  const mouseWorldRef = useRef<{ x: number; y: number; inside: boolean }>({
    x: 0,
    y: 0,
    inside: false,
  });
  const viewTransformRef = useRef<{ scale: number; ox: number; oy: number }>({
    scale: 1,
    ox: 0,
    oy: 0,
  });
  const sfxThrottleRef = useRef<Record<string, number>>({});
  const rulesAutoPausedRef = useRef(false);
  const gameSpeedRef = useRef<number>(0.75);
  const lastPerceivedRef = useRef<{ lanes: Record<LaneId, string>; infra: LaneId | null } | null>(null);
  const intelFlashRef = useRef<Record<LaneId, number>>({ top: 0, mid: 0, bot: 0 });

  useEffect(() => {
    const map = imagesRef.current;
    for (const rel of collectLaneAssetPaths()) {
      if (map.has(rel)) continue;
      const img = new Image();
      img.onload = () => {
        boardDirtyRef.current = true;
      };
      img.src = assetUrl(rel);
      map.set(rel, img);
    }
  }, []);

  const resetMatch = useCallback(() => {
    try {
      playSound('bone');
    } catch {}
    const fresh = createInitialLaneState();
    fresh.gameSpeed = gameSpeedRef.current;
    stateRef.current = fresh;
    lastPerceivedRef.current = null;
    intelFlashRef.current = { top: 0, mid: 0, bot: 0 };
    setSwapSourceLane(null);
    setShowPauseModal(false);
    setShowRulesModal(false);
    rulesAutoPausedRef.current = false;
    setStateReady(true);
    setHudPulse((n) => n + 1);
  }, []);

  useEffect(() => {
    resetMatch();
  }, [resetMatch]);

  const toggleRules = useCallback((force?: boolean) => {
    setShowRulesModal((prev) => {
      const next = force !== undefined ? force : !prev;
      const st = stateRef.current;
      if (st && !st.winner) {
        if (next && !st.paused) {
          st.paused = true;
          rulesAutoPausedRef.current = true;
        } else if (!next && rulesAutoPausedRef.current) {
          st.paused = false;
          rulesAutoPausedRef.current = false;
        }
      }
      return next;
    });
  }, []);

  const playLaneSfx = useCallback((ev: LaneSfxEvent) => {
    const now = performance.now();
    if (ev === 'attack' || ev === 'kill') {
      const last = sfxThrottleRef.current[ev] || 0;
      if (now - last < 150) return;
      sfxThrottleRef.current[ev] = now;
    }
    try {
      switch (ev) {
        case 'swap':
          ChiptuneAudio.playWoodTick?.(1.16);
          break;
        case 'infra':
          ChiptuneAudio.playWoodTick?.(0.84);
          break;
        case 'phase':
          ChiptuneAudio.playNachtRoundStart?.(1, false);
          break;
        case 'intel':
          ChiptuneAudio.playTerminalBeep?.('open');
          break;
        case 'build':
          ChiptuneAudio.playBulkheadClunk?.();
          break;
        case 'upgrade':
          ChiptuneAudio.playNachtPurchase?.();
          break;
        case 'surge':
          ChiptuneAudio.playNachtPowerUp?.('INSTA_KILL');
          break;
        case 'attack':
          ChiptuneAudio.playEnemyHit?.(false);
          break;
        case 'kill':
          ChiptuneAudio.playEnemyHit?.(true);
          break;
        case 'victory':
          ChiptuneAudio.playVictory?.(1.5);
          break;
        case 'defeat':
          ChiptuneAudio.playGameOver?.(1.5);
          break;
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!stateReady) return;
    const wrap = canvasWrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const sync = () => {
      const w = Math.max(320, Math.floor(wrap.clientWidth));
      const h = Math.max(240, Math.floor(wrap.clientHeight));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [stateReady]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const st = stateRef.current;
      if (!st) return;

      if (e.key === 'F1') {
        e.preventDefault();
        toggleRules();
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showRulesModal) {
          toggleRules(false);
          return;
        }
        if (swapSourceLane) {
          setSwapSourceLane(null);
          return;
        }
        st.paused = !st.paused;
        setShowPauseModal(st.paused);
        setHudPulse((n) => n + 1);
        return;
      }
      if (e.code === 'Space' && st.phase === 'PLANNING' && !st.paused && !st.winner) {
        e.preventDefault();
        skipPlanningPhase(st);
        setSwapSourceLane(null);
        setHudPulse((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showRulesModal, swapSourceLane, toggleRules]);

  useEffect(() => {
    if (!stateReady) return;
    let rafId = 0;
    let lastTime = performance.now();
    let acc = 0;
    let hudTimer = 0;

    const getImg = (rel: string): HTMLImageElement | null => {
      const img = imagesRef.current.get(rel);
      if (img && img.complete && img.naturalWidth > 0) return img;
      return null;
    };

    const drawBoard = (st: LaneGameState, canvas: HTMLCanvasElement) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;

      const cw = canvas.width;
      const ch = canvas.height;
      const scale = Math.min(cw / LANE_WORLD_W, ch / LANE_WORLD_H);
      const ox = (cw - LANE_WORLD_W * scale) * 0.5;
      const oy = (ch - LANE_WORLD_H * scale) * 0.5;
      viewTransformRef.current = { scale, ox, oy };

      ctx.fillStyle = '#080606';
      ctx.fillRect(0, 0, cw, ch);

      ctx.save();
      ctx.translate(ox, oy);
      ctx.scale(scale, scale);

      if (!bakedBoardRef.current || boardDirtyRef.current) {
        bakedBoardRef.current = buildBakedBoardCanvas(imagesRef.current);
        boardDirtyRef.current = false;
      }
      ctx.drawImage(bakedBoardRef.current, 0, 0);

      drawBoardLiveAtmosphere(ctx, st, swapSourceLane);

      for (const lane of LANE_IDS) {
        drawLaneCrest(ctx, st, lane, swapSourceLane, intelFlashRef.current[lane] > st.elapsed);
      }

      const hover = mouseWorldRef.current;
      let hoverTip: { title: string; detail: string; accent: string } | null = null;

      // Infrastructure Pads
      for (const pad of LANE_PADS) {
        const built = st.structures.find(
          (s) => s.team === pad.team && s.lane === pad.lane && s.padIndex === pad.padIndex
        );
        const isHovered = hover.inside && Math.hypot(hover.x - pad.x, hover.y - pad.y) <= 26;

        if (!built) {
          const activeInfra = st.teams[pad.team].infraLane === pad.lane;
          ctx.save();
          ctx.fillStyle =
            pad.team === 'player'
              ? activeInfra
                ? 'rgba(22, 101, 52, 0.32)'
                : 'rgba(255, 255, 255, 0.04)'
              : 'rgba(88, 28, 135, 0.14)';
          ctx.beginPath();
          ctx.arc(pad.x, pad.y, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.25;
          ctx.strokeStyle =
            pad.team === 'player'
              ? activeInfra
                ? '#4ade80'
                : 'rgba(168, 162, 158, 0.35)'
              : 'rgba(192, 132, 252, 0.35)';
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(214, 211, 209, 0.5)';
          ctx.font = 'bold 8px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(
            pad.kind === 'extractor' ? 'EXT' : pad.kind === 'turret' ? 'TUR' : 'BST',
            pad.x,
            pad.y + 3
          );
          ctx.textAlign = 'left';
          ctx.restore();

          if (isHovered) {
            const spec = STRUCTURE_SPECS[pad.kind];
            hoverTip = {
              title: `${pad.team === 'player' ? 'Friendly' : 'Enemy'} Pad \u00b7 ${spec.name}`,
              detail:
                pad.team === 'player'
                  ? `Assign Infrastructure to ${LANE_LABELS[pad.lane]} to build (+${spec.resourcePerSec} Res/s${
                      spec.attackDamage > 0 ? `, ${spec.attackDamage} DMG turret` : ''
                    })`
                  : 'Enemy Infrastructure construction pad',
              accent: pad.team === 'player' ? '#4ade80' : '#c084fc',
            };
          }
        } else {
          if (isHovered && built.attackRange > 0) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(built.x, built.y, built.attackRange, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(74, 222, 128, 0.06)';
            ctx.fill();
            ctx.strokeStyle =
              built.team === 'player' ? 'rgba(74, 222, 128, 0.5)' : 'rgba(192, 132, 252, 0.5)';
            ctx.setLineDash([5, 5]);
            ctx.stroke();
            ctx.restore();
          }

          ctx.fillStyle = built.team === 'player' ? 'rgba(20, 83, 45, 0.72)' : 'rgba(88, 28, 135, 0.72)';
          ctx.beginPath();
          ctx.arc(built.x, built.y, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = isHovered ? 2.5 : 1.8;
          ctx.strokeStyle = built.team === 'player' ? '#4ade80' : '#c084fc';
          ctx.stroke();

          const img = getImg(built.asset);
          if (img) ctx.drawImage(img, built.x - 16, built.y - 16, 32, 32);

          const frac = Math.max(0, built.hp / built.maxHp);
          ctx.fillStyle = 'rgba(0,0,0,0.85)';
          ctx.fillRect(built.x - 20, built.y - 29, 40, 5);
          ctx.fillStyle = frac > 0.5 ? '#4ade80' : frac > 0.25 ? '#facc15' : '#ef4444';
          ctx.fillRect(built.x - 20, built.y - 29, 40 * frac, 5);

          if (isHovered) {
            const spec = STRUCTURE_SPECS[built.kind];
            hoverTip = {
              title: `${built.team === 'player' ? 'Friendly' : 'Enemy'} ${spec.name}`,
              detail: `HP ${Math.ceil(built.hp)}/${built.maxHp} \u00b7 +${built.resourcePerSec} Res/s${
                built.attackDamage > 0 ? ` \u00b7 ${built.attackDamage} DMG` : ''
              }`,
              accent: built.team === 'player' ? '#4ade80' : '#c084fc',
            };
          }
        }
      }

      // Nexuses
      for (const team of ['player', 'enemy'] as const) {
        const nex = st.nexuses[team];
        const isHov = hover.inside && Math.hypot(hover.x - nex.x, hover.y - nex.y) <= 46;
        ctx.save();
        ctx.fillStyle = team === 'player' ? 'rgba(127, 29, 29, 0.45)' : 'rgba(88, 28, 135, 0.45)';
        ctx.beginPath();
        ctx.arc(nex.x, nex.y, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = isHov ? 3 : 2.2;
        ctx.strokeStyle = team === 'player' ? '#ef4444' : '#c084fc';
        ctx.stroke();

        const img = getImg(team === 'player' ? 'props/bonelordaltar.png' : 'text/pentagram.png');
        if (img) ctx.drawImage(img, nex.x - 32, nex.y - 32, 64, 64);

        const frac = Math.max(0, nex.hp / nex.maxHp);
        ctx.fillStyle = 'rgba(0,0,0,0.9)';
        ctx.fillRect(nex.x - 42, nex.y - 56, 84, 8);
        ctx.fillStyle = team === 'player' ? '#ef4444' : '#c084fc';
        ctx.fillRect(nex.x - 42, nex.y - 56, 84 * frac, 8);
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.strokeRect(nex.x - 42, nex.y - 56, 84, 8);

        ctx.fillStyle = '#f5f5f4';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          `${team === 'player' ? 'YOUR ALTAR' : 'ENEMY NEXUS'} ${Math.ceil(nex.hp)}`,
          nex.x,
          nex.y + 58
        );
        ctx.textAlign = 'left';
        ctx.restore();

        if (isHov) {
          hoverTip = {
            title: team === 'player' ? 'Your Bone Altar (Nexus)' : 'Enemy Pentagram Nexus',
            detail: `HP ${Math.ceil(nex.hp)}/${nex.maxHp} - Destroy the enemy Nexus to win`,
            accent: team === 'player' ? '#ef4444' : '#c084fc',
          };
        }
      }

      // Units
      const sortedUnits = [...st.units].sort((a, b) => a.y - b.y);
      for (const u of sortedUnits) {
        const catColor = CATEGORY_META[u.category].color;
        const bob = st.phase === 'PLANNING' ? 0 : Math.sin(st.elapsed * 9 + u.x * 0.08) * 1.6;
        const isHov = hover.inside && Math.hypot(hover.x - u.x, hover.y - u.y) <= u.radius + 8;
        const isSurging = st.teams[u.team].surgeTimer[u.lane] > 0;

        ctx.fillStyle = 'rgba(0,0,0,0.48)';
        ctx.beginPath();
        ctx.ellipse(u.x, u.y + u.radius * 0.55, u.radius * 0.85, u.radius * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();

        if (isSurging) {
          ctx.beginPath();
          ctx.arc(u.x, u.y, u.radius + 5, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
          ctx.lineWidth = 1.75;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.ellipse(u.x, u.y + u.radius * 0.4, u.radius + 2.5, u.radius * 0.6, 0, 0, Math.PI * 2);
        ctx.lineWidth = isHov ? 2.5 : 1.6;
        ctx.strokeStyle = u.team === 'player' ? catColor : '#c084fc';
        ctx.stroke();

        const sz = u.radius * 2.5;
        const img = getImg(u.asset);
        if (img) {
          ctx.save();
          ctx.translate(u.x, u.y + bob);
          if (u.facing < 0) ctx.scale(-1, 1);
          ctx.drawImage(img, -sz * 0.5, -sz * 0.55, sz, sz);
          ctx.restore();
        } else {
          ctx.fillStyle = catColor;
          ctx.beginPath();
          ctx.arc(u.x, u.y, u.radius, 0, Math.PI * 2);
          ctx.fill();
        }

        const bw = Math.max(22, u.radius * 2);
        const frac = Math.max(0, u.hp / u.maxHp);
        ctx.fillStyle = 'rgba(0,0,0,0.85)';
        ctx.fillRect(u.x - bw * 0.5, u.y - u.radius - 10, bw, 4);
        ctx.fillStyle = u.team === 'player' ? '#4ade80' : '#e879f9';
        ctx.fillRect(u.x - bw * 0.5, u.y - u.radius - 10, bw * frac, 4);

        ctx.fillStyle = catColor;
        ctx.fillRect(u.x - bw * 0.5 - 5, u.y - u.radius - 10, 4, 4);

        const hasRpsAdv = st.units.some(
          (o) =>
            o.team !== u.team &&
            o.lane === u.lane &&
            Math.hypot(o.x - u.x, o.y - u.y) <= u.range + 42 &&
            getRpsRelation(u.category, o.category) === 'advantage'
        );
        if (hasRpsAdv) {
          ctx.fillStyle = '#4ade80';
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('\u25b2', u.x, u.y - u.radius - 13);
          ctx.textAlign = 'left';
        }

        if (isHov) {
          const gen = st.teams[u.team].generals[u.generalId];
          hoverTip = {
            title: `${u.team === 'enemy' ? 'Enemy ' : ''}${gen?.unitName || 'Unit'} (${CATEGORY_META[u.category].label})${isSurging ? ' [SURGE]' : ''}`,
            detail: `HP ${Math.ceil(u.hp)}/${u.maxHp} \u00b7 DMG ${u.damage} \u00b7 ${LANE_LABELS[u.lane]} Lane`,
            accent: catColor,
          };
        }
      }

      // Projectiles & FX
      for (const p of st.projectiles) {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const f of st.fx) {
        const t = f.age / Math.max(0.01, f.duration);
        const alpha = Math.max(0, 1 - t);
        const r = f.radius * (0.4 + 0.9 * t);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineWidth = f.kind === 'build' || f.kind === 'nexus' || f.kind === 'recon' ? 3 : 2;
        ctx.strokeStyle =
          f.kind === 'build'
            ? '#4ade80'
            : f.kind === 'sacrifice' || f.kind === 'surge'
              ? '#fbbf24'
              : f.kind === 'recon'
                ? '#38bdf8'
                : f.kind === 'nexus'
                  ? '#ef4444'
                  : f.kind === 'kill'
                    ? '#f87171'
                    : '#e7e5e4';
        ctx.beginPath();
        ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (st.phase === 'PLANNING') {
        ctx.save();
        ctx.fillStyle = 'rgba(251, 191, 36, 0.08)';
        ctx.fillRect(0, 0, LANE_WORLD_W, 40);
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          `PLANNING PHASE (PAUSED) - SWAP GENERALS & PICK INFRA (${st.phaseTimer.toFixed(1)}s) \u00b7 [SPACE] TO LAUNCH`,
          LANE_WORLD_W * 0.5,
          25
        );
        ctx.textAlign = 'left';
        ctx.restore();
      }

      ctx.restore();

      if (hoverTip) {
        ctx.font = 'bold 11px monospace';
        const w1 = ctx.measureText(hoverTip.title).width;
        ctx.font = '10px monospace';
        const w2 = ctx.measureText(hoverTip.detail).width;
        const boxW = Math.max(w1, w2) + 20;
        const bx = 12;
        const by = ch - 48;
        ctx.fillStyle = 'rgba(12, 8, 8, 0.93)';
        ctx.fillRect(bx, by, boxW, 38);
        ctx.strokeStyle = hoverTip.accent;
        ctx.lineWidth = 1.25;
        ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, 37);
        ctx.fillStyle = '#f5f5f4';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(hoverTip.title, bx + 10, by + 15);
        ctx.fillStyle = '#a8a29e';
        ctx.font = '10px monospace';
        ctx.fillText(hoverTip.detail, bx + 10, by + 30);
      }
    };

    const tickLoop = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      const st = stateRef.current;
      const canvas = canvasRef.current;
      if (st && canvas) {
        acc += dt;
        while (acc >= LANE_FIXED_DT) {
          stepLaneGame(st, LANE_FIXED_DT);
          acc -= LANE_FIXED_DT;
        }
        while (st.pendingSfx.length > 0) {
          playLaneSfx(st.pendingSfx.shift()!);
        }

        const curLanes = st.teams.player.perceivedEnemyLanes;
        const curInfra = st.teams.player.perceivedEnemyInfra;
        if (lastPerceivedRef.current && st.phase === 'LANING') {
          for (const lane of LANE_IDS) {
            if (lastPerceivedRef.current.lanes[lane] !== curLanes[lane]) {
              intelFlashRef.current[lane] = st.elapsed + 3.5;
            }
          }
          if (lastPerceivedRef.current.infra !== curInfra && curInfra) {
            intelFlashRef.current[curInfra] = st.elapsed + 3.5;
          }
        }
        lastPerceivedRef.current = { lanes: { ...curLanes }, infra: curInfra };

        drawBoard(st, canvas);

        hudTimer += dt;
        if (hudTimer >= 0.12) {
          hudTimer = 0;
          setHudPulse((n) => (n + 1) % 100000);
        }
      }

      rafId = requestAnimationFrame(tickLoop);
    };

    rafId = requestAnimationFrame(tickLoop);
    return () => cancelAnimationFrame(rafId);
  }, [stateReady, swapSourceLane, playLaneSfx]);

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = (e.clientX - rect.left) * (canvas.width / Math.max(1, rect.width));
    const sy = (e.clientY - rect.top) * (canvas.height / Math.max(1, rect.height));
    const tf = viewTransformRef.current;
    mouseWorldRef.current = {
      x: (sx - tf.ox) / Math.max(0.01, tf.scale),
      y: (sy - tf.oy) / Math.max(0.01, tf.scale),
      inside: true,
    };
  };

  const st = stateRef.current;
  if (!st) return null;

  const pTeam = st.teams.player;
  const eTeam = st.teams.enemy;
  const infraCard = pTeam.generals[pTeam.infraGeneralId];
  const canSwapNow = st.phase === 'PLANNING' || pTeam.swapsUsedThisPhase < 1;
  const canInfraNow = st.phase === 'PLANNING' || pTeam.infraChangesUsedThisPhase < 1;
  const phaseTotal = st.phase === 'PLANNING' ? PLANNING_DURATION : LANING_DURATION;
  const phasePct = Math.max(0, Math.min(100, (st.phaseTimer / phaseTotal) * 100));
  const outgoingCovert = st.delayedIntel.filter((ev) => ev.sourceTeam === 'player');
  const bridgesHeld = LANE_IDS.filter((l) => st.laneControl[l] === 'player').length;
  const canRecon = st.phase === 'LANING' && pTeam.reconCd <= 0 && pTeam.resources >= RECON_COST;

  const handleLaneCardClick = (lane: LaneId) => {
    if (!canSwapNow || st.winner) {
      ChiptuneAudio.playNachtDenied?.();
      return;
    }
    if (!swapSourceLane) {
      setSwapSourceLane(lane);
      ChiptuneAudio.playWoodTick?.(1.05);
      return;
    }
    if (swapSourceLane === lane) {
      setSwapSourceLane(null);
      return;
    }
    swapGenerals(st, 'player', swapSourceLane, lane);
    setSwapSourceLane(null);
    setHudPulse((n) => n + 1);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = (e.clientX - rect.left) * (canvas.width / Math.max(1, rect.width));
    const sy = (e.clientY - rect.top) * (canvas.height / Math.max(1, rect.height));
    const tf = viewTransformRef.current;
    const wx = (sx - tf.ox) / Math.max(0.01, tf.scale);
    const wy = (sy - tf.oy) / Math.max(0.01, tf.scale);

    for (const lane of LANE_IDS) {
      const pos = LANE_CREST_POS[lane];
      if (wx >= pos.x - 76 && wx <= pos.x + 76 && wy >= pos.y - 24 && wy <= pos.y + 24) {
        handleLaneCardClick(lane);
        return;
      }
    }
  };

  return (
    <div className="relative w-full h-full flex-1 min-h-0 flex bg-[#090707] text-stone-200 select-none overflow-hidden">
      {/* LEFT: TOP PHASE BAR + INTEL STRIP + 3-LANE BATTLEFIELD */}
      <div className="relative flex-1 min-w-0 flex flex-col">
        <div className="h-11 shrink-0 flex items-center justify-between px-3 bg-[#130d0c] border-b border-[#4a2f25] font-mono text-xs gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider border ${
                st.phase === 'PLANNING'
                  ? 'border-amber-400 bg-amber-950/70 text-amber-200'
                  : 'border-red-500 bg-red-950/70 text-red-200'
              }`}
            >
              R{st.round} {'\u00b7'} {st.phase} {st.phaseTimer.toFixed(1)}s
            </span>

            <div className="w-24 h-2 bg-black border border-stone-700 overflow-hidden hidden sm:block">
              <div
                className={st.phase === 'PLANNING' ? 'h-full bg-amber-400' : 'h-full bg-red-500'}
                style={{ width: `${phasePct}%` }}
              />
            </div>

            {st.phase === 'PLANNING' ? (
              <button
                type="button"
                onClick={() => {
                  skipPlanningPhase(st);
                  setSwapSourceLane(null);
                  setHudPulse((n) => n + 1);
                }}
                className="px-2 py-0.5 text-[10px] uppercase border border-emerald-500/80 bg-emerald-950/50 hover:bg-emerald-900/70 text-emerald-200 cursor-pointer"
              >
                Start Laning [Space]
              </button>
            ) : (
              <div className="flex items-center gap-2 text-[10px]">
                <span className={canSwapNow ? 'text-amber-300' : 'text-stone-500 line-through'}>
                  Swap: {canSwapNow ? '1/1' : '0/1'}
                </span>
                <span className="text-stone-600">|</span>
                <span className={canInfraNow ? 'text-emerald-300' : 'text-stone-500 line-through'}>
                  Infra: {canInfraNow ? '1/1' : '0/1'}
                </span>
                {bridgesHeld > 0 && (
                  <>
                    <span className="text-stone-600">|</span>
                    <span className="text-red-300 font-bold">
                      +{bridgesHeld * BRIDGE_CONTROL_INCOME}R/s Bridge
                    </span>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="hidden lg:flex items-center gap-3 text-[11px]">
            <span className="text-red-400 font-bold">
              ALTAR {Math.ceil(st.nexuses.player.hp)}
            </span>
            <span className="text-stone-600">VS</span>
            <span className="text-purple-400 font-bold">
              FOE {Math.ceil(st.nexuses.enemy.hp)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="px-2 py-0.5 bg-black/60 border border-amber-700/80 text-amber-300 font-bold">
              {Math.floor(pTeam.resources)} RES
            </span>
            <button
              type="button"
              title="Adjust Game Speed in Menu"
              onClick={() => {
                st.paused = true;
                setShowPauseModal(true);
                setHudPulse((n) => n + 1);
              }}
              className="px-2 py-0.5 text-[10px] uppercase border border-stone-700 text-stone-300 hover:border-amber-400 cursor-pointer"
            >
              {Math.round(gameSpeed * 100)}%
            </button>
            <button
              type="button"
              onClick={() => toggleRules()}
              className="px-2 py-0.5 text-[10px] uppercase border border-amber-800/80 text-amber-300 hover:border-amber-400 cursor-pointer"
            >
              Rules [F1]
            </button>
            <button
              type="button"
              onClick={() => {
                st.paused = !st.paused;
                setShowPauseModal(st.paused);
                setHudPulse((n) => n + 1);
              }}
              className="px-2 py-0.5 text-[10px] uppercase border border-stone-700 text-stone-300 hover:border-red-400 cursor-pointer"
            >
              Menu [Esc]
            </button>
          </div>
        </div>

        {/* Known Enemy Intel Strip + Active Recon Sweep */}
        <div className="bg-[#0e0a0a] border-b border-[#2e1c16] px-3 py-1 text-[10px] font-mono flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-purple-300 font-bold uppercase tracking-wider">Known Enemy:</span>
            {LANE_IDS.map((lane) => {
              const eCard = eTeam.generals[pTeam.perceivedEnemyLanes[lane]];
              const eCat = (eCard?.category || 'defense') as CombatCategory;
              return (
                <span key={lane} className="text-stone-300">
                  {LANE_LABELS[lane]}{' '}
                  <span style={{ color: CATEGORY_META[eCat].color }} className="font-bold">
                    {CATEGORY_META[eCat].label}
                  </span>
                </span>
              );
            })}
            <span className="text-stone-400">
              Infra:{' '}
              <span className="text-emerald-300 font-bold">
                {pTeam.perceivedEnemyInfra ? LANE_LABELS[pTeam.perceivedEnemyInfra] : 'NONE'}
              </span>
            </span>
          </div>
          <button
            type="button"
            disabled={!canRecon}
            title="Clear the 10-second intel delay immediately and reveal enemy live lanes"
            onClick={() => {
              if (triggerReconSweep(st, 'player')) {
                setHudPulse((n) => n + 1);
              }
            }}
            className={`px-2 py-0.5 text-[9px] uppercase border shrink-0 ${
              canRecon
                ? 'border-sky-500 bg-sky-950/60 hover:bg-sky-900/70 text-sky-200 cursor-pointer'
                : 'border-stone-800 bg-black/40 text-stone-500 cursor-not-allowed'
            }`}
          >
            {pTeam.reconCd > 0 ? `Recon ${Math.ceil(pTeam.reconCd)}s` : `Recon Sweep (${RECON_COST}R)`}
          </button>
        </div>

        {/* 3-Lane MOBA Canvas */}
        <div ref={canvasWrapRef} className="relative flex-1 min-h-0 bg-[#080606] overflow-hidden">
          {outgoingCovert.length > 0 && (
            <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-10 px-3 py-1 bg-amber-950/90 border border-amber-500/80 shadow-[0_6px_18px_rgba(0,0,0,0.85)] text-[10px] font-mono text-amber-200 flex items-center gap-3 whitespace-nowrap">
              <span>
                COVERT MOVE ACTIVE - Enemy intel delayed{' '}
                {Math.max(0, outgoingCovert[0].revealAt - st.elapsed).toFixed(1)}s
              </span>
              <span className="text-amber-400/80">({INTEL_DELAY_SEC}s lag)</span>
            </div>
          )}
          <canvas
            ref={canvasRef}
            onMouseMove={handleCanvasMouseMove}
            onClick={handleCanvasClick}
            onMouseLeave={() => {
              mouseWorldRef.current.inside = false;
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              setSwapSourceLane(null);
            }}
            className="block w-full h-full"
          />
        </div>
      </div>

      {/* RIGHT: GENERALS COMMAND DECK & INTEL FEED */}
      <aside className="w-[344px] shrink-0 flex flex-col bg-[#120c0b] border-l border-[#4a2f25] overflow-hidden">
        <div className="px-3 py-1.5 bg-[#0c0808] border-b border-[#3a241d] text-[10px] font-mono flex items-center justify-between">
          <span className="text-sky-400 font-bold">DEF</span>
          <span className="text-stone-500">&gt;</span>
          <span className="text-amber-400 font-bold">RUSH</span>
          <span className="text-stone-500">&gt;</span>
          <span className="text-red-400 font-bold">ATK</span>
          <span className="text-stone-500">&gt;</span>
          <span className="text-sky-400 font-bold">DEF</span>
          <span className="text-[9px] text-stone-400 ml-1">(+38% DMG)</span>
        </div>

        {/* 3 Lane General Cards */}
        <div className="p-2 space-y-2 border-b border-[#3a241d] overflow-y-auto">
          <div className="flex items-center justify-between text-[10px] font-mono px-0.5">
            <span className="uppercase tracking-wider text-stone-300 font-bold">
              Lane Generals
            </span>
            <span className="text-amber-300/90">
              {swapSourceLane
                ? `Pick lane to swap with ${LANE_LABELS[swapSourceLane]}`
                : canSwapNow
                  ? 'Click 2 lanes to swap'
                  : 'Laning swap used'}
            </span>
          </div>

          {LANE_IDS.map((lane) => {
            const card = pTeam.generals[pTeam.lanes[lane]];
            const meta = CATEGORY_META[card.category];
            const stats = getGeneralEffectiveStats(card);
            const enemyCard = eTeam.generals[pTeam.perceivedEnemyLanes[lane]];
            const enemyCat = (enemyCard?.category || 'defense') as CombatCategory;
            const rel = getRpsRelation(card.category as CombatCategory, enemyCat);
            const isInfra = pTeam.infraLane === lane;
            const isPicked = swapSourceLane === lane;
            const upgCost = card.rank < 3 ? GENERAL_RANK_COSTS[card.rank as 1 | 2] : null;
            const canUpg = upgCost !== null && pTeam.resources >= upgCost;
            const builtPads = st.structures.filter(
              (s) => s.team === 'player' && s.lane === lane
            ).length;
            const laneUnits = st.units.filter((u) => u.lane === lane);
            let pushPct = 50;
            if (laneUnits.length > 0) {
              const avgProg =
                laneUnits.reduce((acc, u) => {
                  const dP = Math.hypot(u.x - st.nexuses.player.x, u.y - st.nexuses.player.y);
                  const dE = Math.hypot(u.x - st.nexuses.enemy.x, u.y - st.nexuses.enemy.y);
                  return acc + dP / Math.max(1, dP + dE);
                }, 0) / laneUnits.length;
              pushPct = Math.max(8, Math.min(92, Math.round(avgProg * 100)));
            }
            const wavePct =
              st.phase === 'LANING' && card.spawnInterval > 0
                ? Math.max(0, Math.min(100, (1 - pTeam.waveTimers[lane] / card.spawnInterval) * 100))
                : 0;
            const intelFlash = intelFlashRef.current[lane] > st.elapsed;
            const holdsBridge = st.laneControl[lane] === 'player';
            const canReinforce =
              st.phase === 'LANING' && pTeam.reinforceCd[lane] <= 0 && pTeam.resources >= REINFORCE_COST;
            const canSurge =
              st.phase === 'LANING' && pTeam.surgeCd[lane] <= 0 && pTeam.resources >= SURGE_COST;
            const isSurging = pTeam.surgeTimer[lane] > 0;

            return (
              <div
                key={lane}
                className={`relative border p-2 transition ${
                  intelFlash
                    ? 'border-amber-400 bg-amber-950/45 ring-1 ring-amber-400'
                    : isPicked
                      ? 'border-amber-300 bg-amber-950/35 ring-1 ring-amber-300'
                      : isSurging
                        ? 'border-amber-400 bg-[#1e170e]'
                        : isInfra
                          ? 'border-emerald-500/80 bg-[#131814]'
                          : 'border-[#4a3026] bg-[#160f0d]'
                }`}
              >
                <div className="flex items-start gap-2">
                  <button
                    type="button"
                    onClick={() => handleLaneCardClick(lane)}
                    title={canSwapNow ? 'Click to swap this General to another lane (1.5s ambush wave in Laning)' : 'Swap used for this Laning phase'}
                    className={`relative w-12 h-14 shrink-0 border overflow-hidden flex items-center justify-center bg-black ${
                      canSwapNow ? 'border-stone-600 hover:border-amber-300 cursor-pointer' : 'border-stone-800 opacity-75 cursor-not-allowed'
                    }`}
                  >
                    <img
                      src={assetUrl(card.cardBaseAsset)}
                      alt=""
                      className="absolute inset-0 w-full h-full object-cover opacity-50 [image-rendering:pixelated]"
                    />
                    <img
                      src={assetUrl(card.portraitAsset)}
                      alt={card.name}
                      className="relative w-10 h-10 object-contain [image-rendering:pixelated]"
                    />
                    <span className="absolute top-0 left-0 px-1 bg-black/85 text-[8px] font-mono font-bold text-stone-100">
                      {LANE_LABELS[lane]}
                    </span>
                  </button>

                  <div className="min-w-0 flex-1 font-mono">
                    <div className="flex items-center justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => handleLaneCardClick(lane)}
                        className="text-left text-[11px] font-bold text-stone-100 truncate hover:text-amber-200 cursor-pointer"
                      >
                        {card.name} <span className="text-amber-300">{rankRoman(card.rank)}</span>
                      </button>
                      <span
                        className={`px-1.5 py-0.5 text-[9px] font-bold border ${meta.bgClass} ${meta.borderClass} text-stone-100`}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[9px] mt-0.5">
                      <span className="text-stone-400">
                        {stats.waveCount}x {card.unitName} {'\u00b7'} +{stats.resourcePerSec}R/s
                      </span>
                      <span
                        className={
                          rel === 'advantage'
                            ? 'text-emerald-400 font-bold'
                            : rel === 'disadvantage'
                              ? 'text-red-400 font-bold'
                              : 'text-stone-400'
                        }
                      >
                        vs {CATEGORY_META[enemyCat].label}
                      </span>
                    </div>

                    {/* Active Directives + Rank Upgrade */}
                    <div className="flex items-center justify-between gap-1 mt-1.5">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={!canReinforce}
                          title={`Deploy an instant bonus half-wave in ${LANE_LABELS[lane]} (${REINFORCE_COST} Res)`}
                          onClick={() => {
                            if (triggerReinforce(st, 'player', lane)) setHudPulse((n) => n + 1);
                          }}
                          className={`px-1.5 py-0.5 text-[8px] uppercase border ${
                            canReinforce
                              ? 'border-emerald-500/90 bg-emerald-950/60 hover:bg-emerald-900/70 text-emerald-200 cursor-pointer'
                              : 'border-stone-800 bg-black/40 text-stone-500 cursor-not-allowed'
                          }`}
                        >
                          {pTeam.reinforceCd[lane] > 0
                            ? `REINF ${Math.ceil(pTeam.reinforceCd[lane])}s`
                            : `+WAVE ${REINFORCE_COST}`}
                        </button>
                        <button
                          type="button"
                          disabled={!canSurge}
                          title={`Siege Surge in ${LANE_LABELS[lane]}: +35% speed & +40% structure damage for 8s (${SURGE_COST} Res)`}
                          onClick={() => {
                            if (triggerSiegeSurge(st, 'player', lane)) setHudPulse((n) => n + 1);
                          }}
                          className={`px-1.5 py-0.5 text-[8px] uppercase border ${
                            isSurging
                              ? 'border-amber-300 bg-amber-900/70 text-amber-100 font-bold'
                              : canSurge
                                ? 'border-amber-600/90 bg-amber-950/60 hover:bg-amber-900/70 text-amber-200 cursor-pointer'
                                : 'border-stone-800 bg-black/40 text-stone-500 cursor-not-allowed'
                          }`}
                        >
                          {isSurging
                            ? `SURGE ${Math.ceil(pTeam.surgeTimer[lane])}s`
                            : pTeam.surgeCd[lane] > 0
                              ? `CD ${Math.ceil(pTeam.surgeCd[lane])}s`
                              : `SURGE ${SURGE_COST}`}
                        </button>
                      </div>

                      {upgCost !== null && (
                        <button
                          type="button"
                          disabled={!canUpg}
                          onClick={() => {
                            upgradeGeneral(st, 'player', card.id);
                            setHudPulse((n) => n + 1);
                          }}
                          className={`px-1.5 py-0.5 text-[9px] border ${
                            canUpg
                              ? 'border-amber-500 bg-amber-950/60 hover:bg-amber-900/70 text-amber-200 cursor-pointer'
                              : 'border-stone-800 bg-black/40 text-stone-600 cursor-not-allowed'
                          }`}
                        >
                          {'\u2191'}{upgCost}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Lane Push Tug-of-War & Wave Cadence */}
                <div className="mt-1.5 pt-1 border-t border-stone-800/80 grid grid-cols-2 gap-2 text-[8px] font-mono">
                  <div>
                    <div className="flex justify-between text-stone-400 mb-0.5">
                      <span>{holdsBridge ? `BRIDGE +${BRIDGE_CONTROL_INCOME}R/s` : 'PUSH'}</span>
                      <span
                        className={
                          holdsBridge
                            ? 'text-red-300 font-bold'
                            : pushPct >= 55
                              ? 'text-emerald-400'
                              : pushPct <= 45
                                ? 'text-purple-300'
                                : 'text-stone-400'
                        }
                      >
                        {pushPct}%
                      </span>
                    </div>
                    <div className="h-1 bg-purple-950/80 border border-stone-800 overflow-hidden">
                      <div className="h-full bg-red-500" style={{ width: `${pushPct}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-stone-400 mb-0.5">
                      <span>{intelFlash ? 'INTEL!' : 'NEXT WAVE'}</span>
                      <span className={intelFlash ? 'text-amber-300 font-bold' : 'text-stone-300'}>
                        {st.phase === 'LANING' ? `${Math.max(0, pTeam.waveTimers[lane]).toFixed(1)}s` : 'HOLD'}
                      </span>
                    </div>
                    <div className="h-1 bg-black border border-stone-800 overflow-hidden">
                      <div className="h-full bg-amber-400/85" style={{ width: `${wavePct}%` }} />
                    </div>
                  </div>
                </div>

                {isInfra && (
                  <div className="mt-1.5 pt-1 border-t border-emerald-900/70 flex items-center justify-between gap-2 text-[9px] font-mono">
                    <span className="text-emerald-300">
                      INFRA TAX (-40% wave) {'\u00b7'} Pads {builtPads}/3
                    </span>
                    <div className="w-20 h-1.5 bg-black border border-emerald-800">
                      <div
                        className="h-full bg-emerald-400"
                        style={{ width: `${Math.min(100, pTeam.infraProgress[lane])}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Infrastructure General Panel */}
        <div className="p-2 border-b border-[#3a241d] bg-[#101511] font-mono space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={assetUrl(infraCard.portraitAsset)}
                alt=""
                className="w-8 h-8 object-contain [image-rendering:pixelated] bg-black/60 p-0.5 border border-emerald-700/70"
              />
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-emerald-200 truncate">
                  {infraCard.name} {rankRoman(infraCard.rank)}
                </div>
                <div className="text-[9px] text-stone-400">
                  Taxes lane wave to build Extractors &amp; Turrets
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {infraCard.rank < 3 && (
                <button
                  type="button"
                  disabled={pTeam.resources < GENERAL_RANK_COSTS[infraCard.rank as 1 | 2]}
                  onClick={() => {
                    upgradeGeneral(st, 'player', infraCard.id);
                    setHudPulse((n) => n + 1);
                  }}
                  className={`px-1.5 py-0.5 text-[9px] border ${
                    pTeam.resources >= GENERAL_RANK_COSTS[infraCard.rank as 1 | 2]
                      ? 'border-emerald-500 bg-emerald-950/60 text-emerald-200 cursor-pointer'
                      : 'border-stone-800 text-stone-600 cursor-not-allowed'
                  }`}
                >
                  {'\u2191'}{GENERAL_RANK_COSTS[infraCard.rank as 1 | 2]}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {([null, 'top', 'mid', 'bot'] as Array<LaneId | null>).map((target) => {
              const active = pTeam.infraLane === target;
              return (
                <button
                  key={target || 'none'}
                  type="button"
                  disabled={!canInfraNow && !active}
                  onClick={() => {
                    if (setInfraLane(st, 'player', target)) {
                      setHudPulse((n) => n + 1);
                    }
                  }}
                  className={`py-1 text-[10px] uppercase border ${
                    active
                      ? 'border-emerald-400 bg-emerald-900/65 text-emerald-100 font-bold'
                      : canInfraNow
                        ? 'border-stone-700 bg-black/50 text-stone-300 hover:border-emerald-500 cursor-pointer'
                        : 'border-stone-800 bg-black/40 text-stone-600 cursor-not-allowed'
                  }`}
                >
                  {target ? LANE_LABELS[target] : 'NONE'}
                </button>
              );
            })}
          </div>
        </div>

        {/* Delayed Intel & Event Ticker */}
        <div className="flex-1 min-h-[96px] flex flex-col bg-[#0b0707] overflow-hidden">
          <div className="px-2.5 py-1 border-b border-[#2e1c16] text-[9px] font-mono uppercase tracking-widest text-stone-400 flex justify-between">
            <span>Intel &amp; Phase Log</span>
            <span>{formatClock(st.elapsed)}</span>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1 font-mono text-[10px]">
            {st.intelLog.map((entry) => (
              <div
                key={entry.id}
                className={`px-1.5 py-1 border-l-2 leading-snug ${
                  entry.tone === 'intel'
                    ? 'border-amber-400 bg-amber-950/25 text-amber-100'
                    : entry.tone === 'phase'
                      ? 'border-red-500 bg-red-950/20 text-stone-200'
                      : entry.tone === 'infra'
                        ? 'border-emerald-400 bg-emerald-950/20 text-emerald-200'
                        : 'border-stone-600 text-stone-400'
                }`}
              >
                <span className="text-stone-500 mr-1.5">[{formatClock(entry.time)}]</span>
                {entry.text}
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* RULES MODAL */}
      {showRulesModal && (
        <div className="absolute inset-0 z-35 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-[640px] p-5 border border-[#5c3c2e] bg-[#140d0c] space-y-3 font-mono shadow-[0_24px_60px_rgba(0,0,0,0.95)]">
            <div className="flex items-center justify-between border-b border-[#3a241d] pb-2.5">
              <div>
                <div className="text-[10px] uppercase tracking-[0.28em] text-red-400">
                  3-Lane Generals Prototype
                </div>
                <div className="font-serif text-lg uppercase tracking-[0.2em] text-stone-100">
                  How to Play
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleRules(false)}
                className="px-3 py-1 text-xs uppercase border border-red-500 bg-red-900/70 text-stone-100 cursor-pointer"
              >
                Close [Esc]
              </button>
            </div>

            <div className="space-y-2.5 text-[11px] text-stone-300 leading-relaxed max-h-[380px] overflow-y-auto pr-1">
              <div className="bg-black/45 border border-stone-800 p-3">
                <div className="text-amber-300 font-bold uppercase mb-1">1. Goal, Bridge Control &amp; Combat Triangle</div>
                Destroy the enemy Nexus in the top-right corner.{' '}
                <span className="text-sky-400 font-bold">Defense</span> &gt;{' '}
                <span className="text-amber-400 font-bold">Rush</span> &gt;{' '}
                <span className="text-red-400 font-bold">Attack</span> &gt;{' '}
                <span className="text-sky-400 font-bold">Defense</span> (+38% damage dealt, -28% taken). Holding a lane past the river bridge pays{' '}
                <span className="text-red-300 font-bold">+{BRIDGE_CONTROL_INCOME} Res/s</span>.
              </div>
              <div className="bg-black/45 border border-stone-800 p-3">
                <div className="text-emerald-300 font-bold uppercase mb-1">2. Proactive Laning Directives</div>
                Spend Resources during Laning to seize tempo: <span className="text-emerald-200">+WAVE ({REINFORCE_COST}R)</span> drops an instant bonus half-wave; <span className="text-amber-200">SURGE ({SURGE_COST}R)</span> boosts lane speed (+35%) and siege damage (+40%) for 8s; <span className="text-sky-200">Recon Sweep ({RECON_COST}R)</span> clears the 10-second fog immediately.
              </div>
              <div className="bg-black/45 border border-stone-800 p-3">
                <div className="text-red-300 font-bold uppercase mb-1">3. 15s Planning / 45s Laning &amp; 10s Ambush Window</div>
                <span className="text-amber-200">Planning (15s)</span> freezes combat so you can freely arrange Generals and Infrastructure. During <span className="text-red-200">Laning (45s)</span>, your single General swap triggers an <span className="text-amber-200">Ambush Spike</span> (next wave deploys in 1.5s) while enemy intel lags by 10 seconds.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PAUSE MODAL */}
      {showPauseModal && !showRulesModal && !st.winner && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 backdrop-blur-sm">
          <div className="w-[300px] p-5 border border-[#5c3c2e] bg-[#130c0b] text-center space-y-3">
            <div className="font-serif text-lg uppercase tracking-[0.24em] text-stone-100">
              Match Paused
            </div>
            <button
              type="button"
              onClick={() => {
                st.paused = false;
                setShowPauseModal(false);
                setHudPulse((n) => n + 1);
              }}
              className="w-full py-2 font-mono text-xs uppercase tracking-widest bg-red-900/75 hover:bg-red-800 border border-red-500 text-stone-100 cursor-pointer"
            >
              Resume
            </button>
            <div className="bg-black/55 border border-stone-800 p-2.5 text-left font-mono space-y-1.5">
              <div className="flex items-center justify-between text-[10px] uppercase">
                <span className="text-stone-300">Game Speed</span>
                <span className="text-amber-300 font-bold">{Math.round(gameSpeed * 100)}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={200}
                step={5}
                value={Math.round(gameSpeed * 100)}
                onChange={(e) => {
                  const val = Number(e.target.value) / 100;
                  gameSpeedRef.current = val;
                  setGameSpeed(val);
                  if (stateRef.current) {
                    stateRef.current.gameSpeed = val;
                  }
                }}
                className="w-full accent-amber-400 cursor-pointer"
              />
              <div className="flex justify-between text-[9px] text-stone-500">
                <span>50%</span>
                <span>100%</span>
                <span>200%</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowPauseModal(false);
                setShowRulesModal(true);
              }}
              className="w-full py-2 font-mono text-xs uppercase tracking-widest bg-black/60 hover:border-amber-400 border border-amber-800 text-amber-200 cursor-pointer"
            >
              Rules [F1]
            </button>
            <button
              type="button"
              onClick={resetMatch}
              className="w-full py-2 font-mono text-xs uppercase tracking-widest bg-black/60 hover:border-stone-400 border border-stone-700 text-stone-300 cursor-pointer"
            >
              Restart Match
            </button>
            <button
              type="button"
              onClick={onExit}
              className="w-full py-2 font-mono text-xs uppercase tracking-widest bg-black/60 hover:border-red-500 border border-stone-800 text-stone-400 hover:text-red-300 cursor-pointer"
            >
              Exit to Altar
            </button>
          </div>
        </div>
      )}

      {/* VICTORY / DEFEAT MODAL */}
      {st.winner && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="w-[390px] p-6 border border-[#5c3c2e] bg-[#140c0b] text-center space-y-4 shadow-[0_24px_60px_rgba(0,0,0,0.95)]">
            <div
              className={`font-serif text-2xl uppercase tracking-[0.26em] ${
                st.winner === 'player' ? 'text-amber-300' : 'text-red-500'
              }`}
            >
              {st.winner === 'player' ? 'Enemy Nexus Shattered' : 'Altar Overrun'}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono text-left bg-black/50 border border-stone-800 p-3">
              <div className="text-stone-400">Duration / Round:</div>
              <div className="text-right text-stone-100">
                {formatClock(st.elapsed)} (R{st.round})
              </div>
              <div className="text-stone-400">Units Deployed:</div>
              <div className="text-right text-stone-100">{pTeam.stats.unitsSpawned}</div>
              <div className="text-stone-400">Taxed for Infra:</div>
              <div className="text-right text-stone-100">{pTeam.stats.unitsTaxedForInfra}</div>
              <div className="text-stone-400">Structures Built:</div>
              <div className="text-right text-stone-100">{pTeam.stats.structuresBuilt}</div>
              <div className="text-stone-400">General Swaps:</div>
              <div className="text-right text-stone-100">{pTeam.stats.swapsMade}</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={resetMatch}
                className="py-2.5 font-mono text-xs uppercase tracking-widest bg-red-900/80 hover:bg-red-800 border border-red-500 text-stone-100 cursor-pointer"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={onExit}
                className="py-2.5 font-mono text-xs uppercase tracking-widest bg-black/60 hover:border-stone-400 border border-stone-700 text-stone-300 cursor-pointer"
              >
                Exit to Altar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
