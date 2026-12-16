import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
import {
  CharacterBuildConfig,
  createInitialTobState,
  CYBERNETIC_DEFS,
  CyberneticId,
  DEFAULT_BUILD,
  describeTile,
  FACTION_LABELS,
  FactionId,
  Genotype,
  getActorAV,
  getActorDV,
  getActorWeapon,
  getAutoExploreStep,
  hasVisibleHostile,
  idxOf,
  inBounds,
  LiquidKind,
  LogTone,
  MAP_H,
  MAP_W,
  MUTATION_DEFS,
  MutationId,
  OW_H,
  OW_W,
  owIdxOf,
  performBuyItem,
  performEnterZone,
  performExitToOverworld,
  performMoveOrAttack,
  performOverworldMove,
  performPickup,
  performSellItem,
  performStairs,
  performUnequipPart,
  performUseAbility,
  performUseOrEquipItem,
  performWait,
  performWaterRitual,
  TobAudioCue,
  TobGameState,
} from '../utils/tobEngine';

export interface CavernsOfTobScreenProps {
  onExit: () => void;
}

const TILE_W = 22;
const TILE_H = 26;
const CANVAS_W = MAP_W * TILE_W;
const CANVAS_H = MAP_H * TILE_H;

const LIQUID_COLORS: Record<LiquidKind, string> = {
  water: '#38bdf8',
  blood: '#dc2626',
  oil: '#78716c',
  acid: '#a3e635',
};

const LOG_TONE_CLASS: Record<LogTone, string> = {
  info: 'text-[#b6b8c4]',
  combat: 'text-[#fde68a]',
  crit: 'text-[#fbbf24] font-bold',
  damage: 'text-[#f87171]',
  loot: 'text-[#4ade80]',
  system: 'text-[#67e8f9]',
  mutation: 'text-[#d8b4fe]',
  water: 'text-[#38bdf8]',
};

const ALL_MUTATIONS = Object.keys(MUTATION_DEFS) as MutationId[];
const ALL_CYBERNETICS = Object.keys(CYBERNETIC_DEFS) as CyberneticId[];
const DISPLAY_FACTIONS: Array<Exclude<FactionId, 'player'>> = [
  'merchants',
  'beasts',
  'hive',
  'undead',
  'zealots',
];

function useTintedSpriteCache() {
  const rawImagesRef = useRef(new Map<string, HTMLImageElement>());
  const tintedCacheRef = useRef(new Map<string, HTMLCanvasElement>());
  const [loadedVersion, setLoadedVersion] = useState(0);

  const getSprite = useCallback((slug: string, tintHex: string): HTMLCanvasElement | null => {
    const key = `${slug}::${tintHex}`;
    const cached = tintedCacheRef.current.get(key);
    if (cached) return cached;

    let img = rawImagesRef.current.get(slug);
    if (!img) {
      img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => setLoadedVersion((v) => v + 1);
      const base = (import.meta as any).env?.BASE_URL || './';
      img.src = `${base}assets/cardart/${slug}.png`;
      rawImagesRef.current.set(slug, img);
      return null;
    }

    if (!img.complete || img.naturalWidth === 0) return null;

    const off = document.createElement('canvas');
    off.width = TILE_W;
    off.height = TILE_H;
    const octx = off.getContext('2d');
    if (!octx) return null;
    octx.imageSmoothingEnabled = false;

    const pad = 2;
    const maxW = TILE_W - pad * 2;
    const maxH = TILE_H - pad * 2;
    const scale = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight);
    const dw = Math.max(1, Math.round(img.naturalWidth * scale));
    const dh = Math.max(1, Math.round(img.naturalHeight * scale));
    const dx = Math.floor((TILE_W - dw) / 2);
    const dy = Math.floor((TILE_H - dh) / 2);

    octx.drawImage(img, dx, dy, dw, dh);
    octx.globalCompositeOperation = 'source-atop';
    octx.fillStyle = tintHex;
    octx.globalAlpha = 0.78;
    octx.fillRect(0, 0, TILE_W, TILE_H);
    octx.globalAlpha = 1;
    octx.globalCompositeOperation = 'source-over';

    tintedCacheRef.current.set(key, off);
    return off;
  }, []);

  return { getSprite, loadedVersion };
}

function playTobAudioCues(cues: TobAudioCue[]) {
  if (!cues.length) return;
  const unique = new Set(cues);
  try {
    if (unique.has('death')) {
      playSound('defeat');
      return;
    }
    if (unique.has('sever')) playSound('heavy_hit');
    if (unique.has('mutation')) ChiptuneAudio.playArcLanceFire?.(1.15, 0.55);
    if (unique.has('stairs')) playSound('stone_move');
    if (unique.has('crit')) {
      ChiptuneAudio.playHeadshotHit?.(unique.has('kill'));
    } else if (unique.has('kill')) {
      ChiptuneAudio.playEnemyHit?.(true);
    } else if (unique.has('hit')) {
      ChiptuneAudio.playEnemyHit?.(false);
    } else if (unique.has('clang')) {
      playSound('armor');
    } else if (unique.has('miss')) {
      playSound('whoosh');
    }
    if (unique.has('hurt')) ChiptuneAudio.playPlayerHurt?.();
    if (unique.has('drink')) playSound('blood_fill');
    else if (unique.has('pickup')) playSound('bone');
    else if (unique.has('step') && unique.size === 1) {
      ChiptuneAudio.playConcreteStep?.(0.92 + Math.random() * 0.16);
    }
  } catch {}
}

export const CavernsOfTobScreen: React.FC<CavernsOfTobScreenProps> = ({ onExit }) => {
  const [phase, setPhase] = useState<'CHARGEN' | 'PLAYING'>('CHARGEN');
  const [build, setBuild] = useState<CharacterBuildConfig>(DEFAULT_BUILD);

  const [game, setGame] = useState<TobGameState>(() => createInitialTobState(undefined, DEFAULT_BUILD));
  const [lookCursor, setLookCursor] = useState<{ x: number; y: number } | null>(null);
  const [targetingAbility, setTargetingAbility] = useState<MutationId | null>(null);
  const [showInventory, setShowInventory] = useState(false);
  const [showFactions, setShowFactions] = useState(false);
  const [autoExploring, setAutoExploring] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const logEndRef = useRef<HTMLDivElement | null>(null);
  const { getSprite, loadedVersion } = useTintedSpriteCache();

  const startRunWithBuild = useCallback((cfg: CharacterBuildConfig) => {
    setGame(createInitialTobState(undefined, cfg));
    setLookCursor(null);
    setTargetingAbility(null);
    setShowInventory(false);
    setShowFactions(false);
    setAutoExploring(false);
    setPhase('PLAYING');
    try {
      playSound('ritual_begin');
    } catch {}
  }, []);

  const applyUpdate = useCallback((updater: (prev: TobGameState) => TobGameState) => {
    setGame((prev) => {
      const next = updater(prev);
      if (next !== prev && next.pendingAudio.length > 0) {
        playTobAudioCues(next.pendingAudio);
      }
      return next;
    });
  }, []);

  const beginTargeting = useCallback(
    (abId: MutationId) => {
      if (game.viewMode !== 'local') return;
      const ab = game.player.abilities.find((a) => a.id === abId);
      if (!ab || ab.cooldownLeft > 0 || (ab.maxCharges > 0 && ab.charges <= 0)) return;
      setAutoExploring(false);
      setShowInventory(false);
      setShowFactions(false);
      setTargetingAbility(abId);
      if (MUTATION_DEFS[abId].targetKind === 'enemy') {
        const visibleEnemy = game.enemies.find(
          (e) => !e.isFollower && !e.isMerchant && game.visible[idxOf(e.x, e.y)] === 1
        );
        setLookCursor(
          visibleEnemy ? { x: visibleEnemy.x, y: visibleEnemy.y } : { x: game.player.x, y: game.player.y }
        );
      } else {
        setLookCursor({ x: game.player.x, y: game.player.y });
      }
    },
    [game]
  );

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [game.logs.length]);

  useEffect(() => {
    if (phase !== 'PLAYING' || !autoExploring || game.viewMode !== 'local') return;
    if (game.gameOver || hasVisibleHostile(game)) {
      setAutoExploring(false);
      return;
    }
    const timer = window.setTimeout(() => {
      const step = getAutoExploreStep(game);
      if (!step) {
        setAutoExploring(false);
        return;
      }
      applyUpdate((prev) => performMoveOrAttack(prev, step[0], step[1]));
    }, 65);
    return () => window.clearTimeout(timer);
  }, [phase, autoExploring, game, applyUpdate]);

  useEffect(() => {
    if (phase !== 'PLAYING') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (autoExploring) setAutoExploring(false);

      if (e.key === 'Escape') {
        e.preventDefault();
        if (game.activeTradeNpcId) {
          setGame((prev) => ({ ...prev, activeTradeNpcId: null }));
        } else if (showInventory) {
          setShowInventory(false);
        } else if (showFactions) {
          setShowFactions(false);
        } else if (targetingAbility) {
          setTargetingAbility(null);
          setLookCursor(null);
        } else if (lookCursor) {
          setLookCursor(null);
        }
        return;
      }

      if (game.gameOver) {
        if (e.key === 'r' || e.key === 'R' || e.key === 'Enter') {
          e.preventDefault();
          setPhase('CHARGEN');
        }
        return;
      }

      if (game.activeTradeNpcId) return;

      if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        setShowFactions(false);
        setTargetingAbility(null);
        setLookCursor(null);
        setShowInventory((v) => !v);
        return;
      }

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        setShowInventory(false);
        setShowFactions((v) => !v);
        return;
      }

      if (showInventory || showFactions) return;

      // Overworld controls
      if (game.viewMode === 'overworld') {
        if (e.key === 'Enter' || e.key === '>') {
          e.preventDefault();
          applyUpdate((prev) => performEnterZone(prev));
          return;
        }
        let dx = 0;
        let dy = 0;
        if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') dy = -1;
        else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') dy = 1;
        else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') dx = -1;
        else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') dx = 1;
        if (dx !== 0 || dy !== 0) {
          e.preventDefault();
          applyUpdate((prev) => performOverworldMove(prev, dx, dy));
        }
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        applyUpdate((prev) => performExitToOverworld(prev));
        return;
      }

      if (targetingAbility && lookCursor && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const ab = targetingAbility;
        const tx = lookCursor.x;
        const ty = lookCursor.y;
        setTargetingAbility(null);
        setLookCursor(null);
        applyUpdate((prev) => performUseAbility(prev, ab, tx, ty));
        return;
      }

      if (!e.location && (e.key === '1' || e.key === '2' || e.key === '3')) {
        const idx = Number(e.key) - 1;
        const ab = game.player.abilities[idx];
        if (ab) {
          e.preventDefault();
          beginTargeting(ab.id);
          return;
        }
      }

      if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        setTargetingAbility(null);
        setLookCursor((cur) => (cur ? null : { x: game.player.x, y: game.player.y }));
        return;
      }

      let dx = 0;
      let dy = 0;
      switch (e.key) {
        case 'w':
        case 'W':
        case 'ArrowUp':
        case '8':
          dy = -1;
          break;
        case 's':
        case 'S':
        case 'ArrowDown':
        case '2':
          dy = 1;
          break;
        case 'a':
        case 'A':
        case 'ArrowLeft':
        case '4':
          dx = -1;
          break;
        case 'd':
        case 'D':
        case 'ArrowRight':
        case '6':
          dx = 1;
          break;
        case 'q':
        case 'Q':
        case '7':
          dx = -1;
          dy = -1;
          break;
        case 'e':
        case 'E':
        case '9':
          dx = 1;
          dy = -1;
          break;
        case 'z':
        case 'Z':
        case '1':
          dx = -1;
          dy = 1;
          break;
        case 'c':
        case 'C':
        case '3':
          dx = 1;
          dy = 1;
          break;
        default:
          break;
      }

      if (dx !== 0 || dy !== 0) {
        e.preventDefault();
        if (lookCursor) {
          setLookCursor((cur) =>
            cur
              ? {
                  x: Math.max(0, Math.min(MAP_W - 1, cur.x + dx)),
                  y: Math.max(0, Math.min(MAP_H - 1, cur.y + dy)),
                }
              : null
          );
        } else {
          applyUpdate((prev) => performMoveOrAttack(prev, dx, dy));
        }
        return;
      }

      if (lookCursor) return;

      if (e.key === '.' || e.key === ' ' || e.key === '5') {
        e.preventDefault();
        applyUpdate((prev) => performWait(prev));
      } else if (e.key === 'g' || e.key === 'G' || e.key === ',') {
        e.preventDefault();
        applyUpdate((prev) => performPickup(prev));
      } else if (e.key === '>') {
        e.preventDefault();
        applyUpdate((prev) => performStairs(prev, 'down'));
      } else if (e.key === '<') {
        e.preventDefault();
        applyUpdate((prev) => performStairs(prev, 'up'));
      } else if (e.key === 'o' || e.key === 'O') {
        e.preventDefault();
        if (!hasVisibleHostile(game)) setAutoExploring(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    game,
    lookCursor,
    targetingAbility,
    showInventory,
    showFactions,
    autoExploring,
    applyUpdate,
    beginTargeting,
  ]);

  // Canvas rendering (Local Zone OR 7x7 Overworld)
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== CANVAS_W * dpr || canvas.height !== CANVAS_H * dpr) {
      canvas.width = CANVAS_W * dpr;
      canvas.height = CANVAS_H * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#050608';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (game.viewMode === 'overworld') {
      const cellW = 86;
      const cellH = 74;
      const ox = Math.floor((CANVAS_W - OW_W * cellW) / 2);
      const oy = Math.floor((CANVAS_H - OW_H * cellH) / 2);

      for (const tile of game.overworld) {
        const px = ox + tile.x * cellW;
        const py = oy + tile.y * cellH;
        const isCurrent = tile.x === game.owX && tile.y === game.owY;

        ctx.fillStyle = isCurrent ? '#17202e' : tile.visited ? '#0e1118' : '#08090d';
        ctx.fillRect(px + 3, py + 3, cellW - 6, cellH - 6);
        ctx.strokeStyle = isCurrent ? '#fde047' : tile.biome === 'settlement' ? '#38bdf8' : '#262b36';
        ctx.lineWidth = isCurrent ? 2 : 1;
        ctx.strokeRect(px + 3, py + 3, cellW - 6, cellH - 6);

        ctx.fillStyle = tile.color;
        ctx.font = 'bold 26px "DejaVu Sans Mono", monospace';
        ctx.fillText(tile.glyph, px + cellW / 2, py + cellH / 2 - 8);

        ctx.fillStyle = isCurrent ? '#fef08a' : '#94a3b8';
        ctx.font = '10px "DejaVu Sans Mono", monospace';
        ctx.fillText(tile.name.slice(0, 12), px + cellW / 2, py + cellH - 14);

        if (isCurrent) {
          ctx.fillStyle = '#fde047';
          ctx.font = 'bold 14px "DejaVu Sans Mono", monospace';
          ctx.fillText('@', px + 14, py + 16);
        }
      }
      return;
    }

    // LOCAL ZONE RENDER
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const i = idxOf(x, y);
        if (game.explored[i] !== 1) continue;

        const isVisible = game.visible[i] === 1;
        const tile = game.tiles[i];
        const px = x * TILE_W;
        const py = y * TILE_H;
        const cx = px + TILE_W / 2;
        const cy = py + TILE_H / 2 + 1;

        if (tile.kind === 'wall') {
          ctx.fillStyle = isVisible ? '#181a20' : '#0b0c10';
          ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
          ctx.fillStyle = isVisible ? game.biomeTint : '#333844';
          ctx.globalAlpha = isVisible ? 0.85 : 0.35;
          ctx.font = 'bold 17px "DejaVu Sans Mono", monospace';
          ctx.fillText('#', cx, cy);
          ctx.globalAlpha = 1;
        } else if (tile.kind === 'pillar') {
          ctx.fillStyle = isVisible ? '#1e2028' : '#0d0e12';
          ctx.fillRect(px + 2, py + 2, TILE_W - 4, TILE_H - 4);
          ctx.fillStyle = isVisible ? '#cbd5e1' : '#3f4554';
          ctx.font = 'bold 16px "DejaVu Sans Mono", monospace';
          ctx.fillText('O', cx, cy);
        } else {
          ctx.fillStyle = isVisible ? '#0b0d11' : '#07080a';
          ctx.fillRect(px, py, TILE_W, TILE_H);

          if (tile.liquid) {
            ctx.fillStyle = LIQUID_COLORS[tile.liquid.kind];
            ctx.globalAlpha = isVisible ? 0.22 : 0.08;
            ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
            ctx.globalAlpha = isVisible ? 0.9 : 0.3;
            ctx.font = 'bold 16px "DejaVu Sans Mono", monospace';
            ctx.fillText('~', cx, cy);
            ctx.globalAlpha = 1;
          } else if (tile.kind === 'stairs_down') {
            ctx.fillStyle = isVisible ? '#22d3ee' : '#155e75';
            ctx.font = 'bold 18px "DejaVu Sans Mono", monospace';
            ctx.fillText('>', cx, cy);
          } else if (tile.kind === 'stairs_up') {
            ctx.fillStyle = isVisible ? '#fde047' : '#713f12';
            ctx.font = 'bold 18px "DejaVu Sans Mono", monospace';
            ctx.fillText('<', cx, cy);
          } else if (tile.kind === 'rubble') {
            ctx.fillStyle = isVisible ? '#646b7a' : '#252933';
            ctx.font = '14px "DejaVu Sans Mono", monospace';
            ctx.fillText('%', cx, cy);
          } else {
            ctx.fillStyle = isVisible ? '#323846' : '#171a21';
            ctx.font = '14px "DejaVu Sans Mono", monospace';
            ctx.fillText('·', cx, cy);
          }
        }
      }
    }

    for (const item of game.groundItems) {
      if (item.x === undefined || item.y === undefined) continue;
      if (game.visible[idxOf(item.x, item.y)] !== 1) continue;
      const cx = item.x * TILE_W + TILE_W / 2;
      const cy = item.y * TILE_H + TILE_H / 2 + 1;
      ctx.fillStyle = item.color;
      ctx.font = 'bold 17px "DejaVu Sans Mono", monospace';
      ctx.fillText(item.glyph, cx, cy);
    }

    for (const enemy of game.enemies) {
      if (game.visible[idxOf(enemy.x, enemy.y)] !== 1) continue;
      const px = enemy.x * TILE_W;
      const py = enemy.y * TILE_H;
      const tint =
        enemy.hitFlash > 0
          ? '#ffffff'
          : enemy.isFollower || enemy.isMerchant
            ? '#38bdf8'
            : enemy.color;

      if (enemy.isFollower || enemy.isMerchant) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
      }

      const sprite = enemy.spriteSlug ? getSprite(enemy.spriteSlug, tint) : null;
      if (sprite) {
        ctx.drawImage(sprite, px, py);
      } else {
        ctx.fillStyle = tint;
        ctx.font = 'bold 18px "DejaVu Sans Mono", monospace';
        ctx.fillText(enemy.glyph, px + TILE_W / 2, py + TILE_H / 2 + 1);
      }

      if (enemy.hp < enemy.maxHp) {
        const pct = Math.max(0, enemy.hp / enemy.maxHp);
        ctx.fillStyle = '#2a0e10';
        ctx.fillRect(px + 2, py + TILE_H - 3, TILE_W - 4, 2);
        ctx.fillStyle = enemy.isFollower ? '#38bdf8' : pct > 0.4 ? '#f59e0b' : '#ef4444';
        ctx.fillRect(px + 2, py + TILE_H - 3, Math.round((TILE_W - 4) * pct), 2);
      }
    }

    {
      const p = game.player;
      const px = p.x * TILE_W;
      const py = p.y * TILE_H;
      const tint = p.hitFlash > 0 ? '#f87171' : p.color;
      ctx.fillStyle = 'rgba(254, 240, 138, 0.12)';
      ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
      const sprite = p.spriteSlug ? getSprite(p.spriteSlug, tint) : null;
      if (sprite) {
        ctx.drawImage(sprite, px, py);
      } else {
        ctx.fillStyle = tint;
        ctx.font = 'bold 19px "DejaVu Sans Mono", monospace';
        ctx.fillText('@', px + TILE_W / 2, py + TILE_H / 2 + 1);
      }
    }

    for (const pop of game.recentPopups) {
      const cx = pop.x * TILE_W + TILE_W / 2;
      const cy = pop.y * TILE_H - 2;
      ctx.font = 'bold 11px "DejaVu Sans Mono", monospace';
      ctx.fillStyle = '#000000';
      ctx.fillText(pop.text, cx + 1, cy + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, cx, cy);
    }

    if (lookCursor) {
      const px = lookCursor.x * TILE_W;
      const py = lookCursor.y * TILE_H;
      ctx.strokeStyle = targetingAbility ? '#d8b4fe' : '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
    }
  }, [phase, game, lookCursor, targetingAbility, getSprite, loadedVersion]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (game.viewMode === 'overworld') {
      applyUpdate((prev) => performEnterZone(prev));
      return;
    }

    const gx = Math.floor(((e.clientX - rect.left) / rect.width) * MAP_W);
    const gy = Math.floor(((e.clientY - rect.top) / rect.height) * MAP_H);
    if (!inBounds(gx, gy)) return;

    if (targetingAbility) {
      const ab = targetingAbility;
      setTargetingAbility(null);
      setLookCursor(null);
      applyUpdate((prev) => performUseAbility(prev, ab, gx, gy));
      return;
    }

    if (lookCursor) {
      setLookCursor({ x: gx, y: gy });
      return;
    }

    const dx = Math.sign(gx - game.player.x);
    const dy = Math.sign(gy - game.player.y);
    if (dx === 0 && dy === 0) {
      applyUpdate((prev) => performWait(prev));
    } else {
      applyUpdate((prev) => performMoveOrAttack(prev, dx, dy));
    }
  };

  // ============================================================================
  // CHARACTER CREATION SCREEN
  // ============================================================================
  if (phase === 'CHARGEN') {
    const toggleMutation = (id: MutationId) => {
      setBuild((prev) => {
        const has = prev.mutations.includes(id);
        if (has) return { ...prev, mutations: prev.mutations.filter((m) => m !== id) };
        if (prev.mutations.length >= 3) return prev;
        return { ...prev, mutations: [...prev.mutations, id] };
      });
    };

    const setGenotype = (g: Genotype) => {
      setBuild((prev) => ({
        ...prev,
        genotype: g,
        cybernetic: g === 'truekin' ? prev.cybernetic || 'night_vision' : null,
      }));
    };

    const ready =
      build.genotype === 'truekin' ? Boolean(build.cybernetic) : build.mutations.length === 3;

    return (
      <div className="w-[1280px] h-[720px] bg-[#050608] text-[#e6d5a7] font-mono flex flex-col p-6 select-none overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#262b36] pb-3 mb-4">
          <div>
            <div className="text-lg font-bold tracking-[0.22em] text-[#fde047]">
              CAVERNS OF TOB — GENOTYPE & CALLING
            </div>
            <div className="text-xs text-[#94a3b8]">
              Shape your vessel before entering the salt wastes.
            </div>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="px-3 py-1.5 bg-[#141218] hover:bg-[#261820] border border-[#475569] text-xs uppercase tracking-wider text-[#cbd5e1] cursor-pointer"
          >
            Exit to Splash
          </button>
        </div>

        <div className="grid grid-cols-12 gap-6 flex-1 min-h-0">
          <div className="col-span-4 flex flex-col gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#94a3b8] mb-1.5">
                Pilgrim Name
              </label>
              <input
                type="text"
                value={build.name}
                maxLength={24}
                onChange={(e) => setBuild((prev) => ({ ...prev, name: e.target.value }))}
                className="w-full px-3 py-2 bg-[#0b0e14] border border-[#334155] focus:border-[#67e8f9] outline-none text-sm text-[#fef08a]"
              />
            </div>

            <div className="space-y-2.5">
              <div className="text-[11px] uppercase tracking-wider text-[#94a3b8]">
                Select Genotype
              </div>
              <button
                type="button"
                onClick={() => setGenotype('mutant')}
                className={`w-full text-left p-3.5 border cursor-pointer transition-colors ${
                  build.genotype === 'mutant'
                    ? 'bg-[#161024] border-[#d8b4fe] text-[#f3e8ff]'
                    : 'bg-[#0b0d12] border-[#262b36] hover:border-[#475569] text-[#94a3b8]'
                }`}
              >
                <div className="font-bold text-sm text-[#d8b4fe]">MUTATED PILGRIM</div>
                <div className="text-[11px] mt-1 leading-snug">
                  Pick 3 physical or mental mutations. Baseline attributes (18/18/18/16/16/18).
                </div>
              </button>

              <button
                type="button"
                onClick={() => setGenotype('truekin')}
                className={`w-full text-left p-3.5 border cursor-pointer transition-colors ${
                  build.genotype === 'truekin'
                    ? 'bg-[#0b1b24] border-[#38bdf8] text-[#e0f2fe]'
                    : 'bg-[#0b0d12] border-[#262b36] hover:border-[#475569] text-[#94a3b8]'
                }`}
              >
                <div className="font-bold text-sm text-[#38bdf8]">TRUE KIN ARISTOCRAT</div>
                <div className="text-[11px] mt-1 leading-snug">
                  Superior base attributes (20/20/20/18/18/18) + 1 starting cybernetic implant.
                </div>
              </button>
            </div>

            <div className="mt-auto pt-4 border-t border-[#262b36]">
              <button
                type="button"
                disabled={!ready}
                onClick={() => startRunWithBuild(build)}
                className={`w-full py-3 border text-sm font-bold uppercase tracking-[0.2em] transition-colors ${
                  ready
                    ? 'bg-[#13261a] hover:bg-[#1c3a27] border-[#4ade80] text-[#bbf7d0] cursor-pointer'
                    : 'bg-[#111318] border-[#334155] text-[#475569] cursor-not-allowed'
                }`}
              >
                {ready ? 'Enter Oakhaven Cistern' : 'Select 3 Mutations'}
              </button>
            </div>
          </div>

          <div className="col-span-8 bg-[#090b10] border border-[#262b36] p-4 flex flex-col min-h-0">
            {build.genotype === 'mutant' ? (
              <>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#d8b4fe]">
                    Mutation Pool (Choose 3)
                  </span>
                  <span className="text-xs text-[#fde047]">
                    Selected: {build.mutations.length} / 3
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 overflow-y-auto pr-1">
                  {ALL_MUTATIONS.map((id) => {
                    const def = MUTATION_DEFS[id];
                    const picked = build.mutations.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleMutation(id)}
                        className={`text-left p-3 border cursor-pointer transition-colors ${
                          picked
                            ? 'bg-[#1a122b] border-[#d8b4fe]'
                            : 'bg-[#0e1118] border-[#232938] hover:border-[#475569]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#fef08a]">{def.name}</span>
                          <span
                            className={`text-[9px] uppercase px-1.5 py-0.5 border ${
                              def.category === 'physical'
                                ? 'border-[#4ade80]/50 text-[#4ade80]'
                                : 'border-[#38bdf8]/50 text-[#38bdf8]'
                            }`}
                          >
                            {def.category} {def.active ? '· active' : '· passive'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#94a3b8] mt-1.5 leading-snug">
                          {def.summary}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#38bdf8]">
                    Starting Cybernetic Implant (Choose 1)
                  </span>
                </div>
                <div className="space-y-3">
                  {ALL_CYBERNETICS.map((id) => {
                    const def = CYBERNETIC_DEFS[id];
                    const picked = build.cybernetic === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setBuild((prev) => ({ ...prev, cybernetic: id }))}
                        className={`w-full text-left p-4 border cursor-pointer transition-colors ${
                          picked
                            ? 'bg-[#0c202c] border-[#38bdf8]'
                            : 'bg-[#0e1118] border-[#232938] hover:border-[#475569]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-[#e0f2fe]">{def.name}</span>
                          <span className="text-[10px] uppercase text-[#67e8f9]">
                            Implant Slot: {def.slot}
                          </span>
                        </div>
                        <div className="text-xs text-[#94a3b8] mt-1.5">{def.summary}</div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // ACTIVE GAMEPLAY SCREEN
  // ============================================================================
  const p = game.player;
  const av = getActorAV(p);
  const dv = getActorDV(p);
  const weapon = useMemo(() => getActorWeapon(p), [p]);
  const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
  const thirstLabel = p.thirst < 30 ? 'Quenched' : p.thirst < 65 ? 'Thirsty' : 'Parched';
  const thirstColor =
    p.thirst < 30 ? 'text-[#38bdf8]' : p.thirst < 65 ? 'text-[#fbbf24]' : 'text-[#f87171]';
  const severedCount = p.bodyParts.filter((bp) => bp.severed).length;
  const tradeNpc = game.activeTradeNpcId
    ? game.enemies.find((e) => e.id === game.activeTradeNpcId) ?? null
    : null;
  const currentOw = game.overworld[owIdxOf(game.owX, game.owY)];

  const inspectedText =
    game.viewMode === 'overworld'
      ? `OVERWORLD [${game.owX},${game.owY}]: ${currentOw.name} — WASD/Arrows to travel (1 dram/step), Enter or > to enter`
      : targetingAbility
        ? `TARGETING [${MUTATION_DEFS[targetingAbility].name.toUpperCase()}]: Click tile or press Enter (Esc cancel)`
        : lookCursor
          ? describeTile(game, lookCursor.x, lookCursor.y)
          : describeTile(game, p.x, p.y);

  return (
    <div className="w-[1280px] h-[720px] bg-[#050608] text-[#e6d5a7] font-mono flex overflow-hidden select-none relative">
      {/* LEFT MAIN STAGE (880 x 720) */}
      <div className="w-[880px] h-[720px] flex flex-col border-r border-[#262b36]">
        {/* Top Zone Header */}
        <div className="h-[34px] px-3 bg-[#0a0c10] border-b border-[#262b36] flex items-center justify-between text-[12px]">
          <div className="flex items-center gap-3">
            <span className="font-bold tracking-[0.18em] text-[#fde047]">CAVERNS OF TOB</span>
            <span className="text-[#475569]">|</span>
            <span className="text-[#67e8f9]">
              {game.viewMode === 'overworld' ? 'OVERWORLD MAP (7×7)' : game.zoneName}
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-[#94a3b8]">
            <span>TURN {game.turn}</span>
            {p.bleedTurns > 0 && (
              <span className="text-[#ef4444] font-bold animate-pulse">BLEEDING ({p.bleedTurns})</span>
            )}
            {severedCount > 0 && (
              <span className="text-[#f87171] font-bold">LIMBS LOST: {severedCount}</span>
            )}
            {autoExploring && (
              <span className="text-[#4ade80] animate-pulse font-bold">[AUTO-EXPLORE]</span>
            )}
            {targetingAbility && (
              <span className="text-[#d8b4fe] font-bold">[TARGETING]</span>
            )}
          </div>
        </div>

        {/* Tile Grid / Overworld Canvas */}
        <div className="w-[880px] h-[650px] bg-[#050608] relative">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className="w-[880px] h-[650px] block cursor-crosshair"
          />

          {/* Death Overlay */}
          {game.gameOver && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20">
              <div className="w-[420px] bg-[#0d0a0c] border-2 border-[#ef4444] p-6 text-center shadow-2xl">
                <div className="text-[11px] tracking-[0.28em] text-[#f87171] uppercase mb-1">
                  Life Extinguished
                </div>
                <div className="text-xl font-bold text-[#fef08a] tracking-[0.12em] mb-3">
                  YOU HAVE PERISHED
                </div>
                <div className="text-xs text-[#cbd5e1] mb-4">{game.deathCause}</div>
                <div className="text-[11px] text-[#94a3b8] mb-5">
                  Stratum {game.depth} · Level {p.level} · Turn {game.turn}
                </div>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPhase('CHARGEN')}
                    className="px-4 py-2 bg-[#231515] hover:bg-[#3a1d1d] border border-[#f87171] text-[#fee2e2] text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    New Pilgrim (R)
                  </button>
                  <button
                    type="button"
                    onClick={onExit}
                    className="px-4 py-2 bg-[#11151d] hover:bg-[#1e2636] border border-[#475569] text-[#cbd5e1] text-xs uppercase tracking-wider cursor-pointer"
                  >
                    Exit to Splash
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Trade & Water Ritual Modal */}
          {tradeNpc && !game.gameOver && (
            <div
              className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-6"
              onClick={() => setGame((prev) => ({ ...prev, activeTradeNpcId: null }))}
            >
              <div
                className="w-[720px] max-h-[560px] bg-[#080d12] border border-[#38bdf8] p-4 flex flex-col gap-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-[#1e293b] pb-2">
                  <div>
                    <div className="text-sm font-bold tracking-[0.14em] text-[#38bdf8]">
                      {tradeNpc.name.toUpperCase()} — WATER EXCHANGE
                    </div>
                    <div className="text-[11px] text-[#94a3b8]">
                      Your Fresh Water: <strong className="text-[#38bdf8]">{p.waterDrams} drams</strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={Boolean(tradeNpc.waterRitualDone) || p.waterDrams < 1}
                      onClick={() =>
                        applyUpdate((prev) => performWaterRitual(prev, tradeNpc.id))
                      }
                      className={`px-3 py-1.5 border text-[11px] font-bold uppercase tracking-wider ${
                        tradeNpc.waterRitualDone
                          ? 'bg-[#0f172a] border-[#334155] text-[#64748b] cursor-default'
                          : 'bg-[#0c2d3f] hover:bg-[#124560] border-[#38bdf8] text-[#e0f2fe] cursor-pointer'
                      }`}
                    >
                      {tradeNpc.waterRitualDone
                        ? 'Water Ritual Shared'
                        : 'Share Water Ritual (1 dr)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setGame((prev) => ({ ...prev, activeTradeNpcId: null }))}
                      className="text-xs text-[#94a3b8] hover:text-white cursor-pointer px-2"
                    >
                      [ESC]
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 overflow-y-auto">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-[#94a3b8] mb-2">
                      Merchant Wares (Click to Buy)
                    </div>
                    <div className="flex flex-col gap-1.5 max-h-[380px] overflow-y-auto pr-1">
                      {(tradeNpc.shopStock || []).length === 0 ? (
                        <div className="text-xs text-[#475569] italic">Sold out.</div>
                      ) : (
                        (tradeNpc.shopStock || []).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              applyUpdate((prev) => performBuyItem(prev, tradeNpc.id, item.id))
                            }
                            className="text-left px-2.5 py-1.5 bg-[#0e1520] hover:bg-[#172436] border border-[#243247] hover:border-[#38bdf8] cursor-pointer"
                          >
                            <div className="flex justify-between text-xs">
                              <span style={{ color: item.color }} className="font-bold">
                                [{item.glyph}] {item.name}
                              </span>
                              <span className="text-[#38bdf8] font-bold">
                                {item.valueDrams} dr
                              </span>
                            </div>
                            <div className="text-[10px] text-[#94a3b8] mt-0.5">
                              {item.description}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-[#94a3b8] mb-2">
                      Your Satchel (Click to Sell for 70%)
                    </div>
                    <div className="flex flex-col gap-1.5 max-h-[380px] overflow-y-auto pr-1">
                      {p.inventory.length === 0 ? (
                        <div className="text-xs text-[#475569] italic">Nothing to sell.</div>
                      ) : (
                        p.inventory.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              applyUpdate((prev) => performSellItem(prev, tradeNpc.id, item.id))
                            }
                            className="text-left px-2.5 py-1.5 bg-[#10141c] hover:bg-[#1c2330] border border-[#262e3d] hover:border-[#4ade80] cursor-pointer"
                          >
                            <div className="flex justify-between text-xs">
                              <span style={{ color: item.color }} className="font-bold">
                                [{item.glyph}] {item.name}
                              </span>
                              <span className="text-[#4ade80] font-bold">
                                +{Math.max(1, Math.floor(item.valueDrams * 0.7))} dr
                              </span>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Faction Reputation Modal */}
          {showFactions && !game.gameOver && (
            <div
              className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-6"
              onClick={() => setShowFactions(false)}
            >
              <div
                className="w-[460px] bg-[#090b0f] border border-[#fde047]/70 p-4 space-y-2.5"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-[#262b36] pb-2">
                  <span className="text-sm font-bold tracking-[0.16em] text-[#fde047]">
                    FACTION STANDINGS
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowFactions(false)}
                    className="text-xs text-[#94a3b8] hover:text-white cursor-pointer"
                  >
                    [ESC]
                  </button>
                </div>
                {DISPLAY_FACTIONS.map((fid) => {
                  const rep = game.factionRep[fid] ?? 0;
                  const status = rep >= 50 ? 'Friendly' : rep >= 0 ? 'Neutral' : 'Hostile';
                  const cls =
                    rep >= 50
                      ? 'text-[#4ade80]'
                      : rep >= 0
                        ? 'text-[#38bdf8]'
                        : 'text-[#f87171]';
                  return (
                    <div
                      key={fid}
                      className="flex items-center justify-between px-3 py-2 bg-[#0e1118] border border-[#1f2633] text-xs"
                    >
                      <span className="font-bold text-[#e2e8f0]">{FACTION_LABELS[fid]}</span>
                      <span className={cls}>
                        {status} ({rep >= 0 ? `+${rep}` : rep})
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Limbs & Equipment Modal */}
          {showInventory && !game.gameOver && (
            <div
              className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 p-6"
              onClick={() => setShowInventory(false)}
            >
              <div
                className="w-[700px] max-h-[560px] bg-[#090b0f] border border-[#67e8f9]/70 p-4 flex flex-col gap-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-[#262b36] pb-2">
                  <span className="text-sm font-bold tracking-[0.16em] text-[#67e8f9]">
                    ANATOMY, LIMBS & SATCHEL
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowInventory(false)}
                    className="text-xs text-[#94a3b8] hover:text-white cursor-pointer"
                  >
                    [ESC] CLOSE
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4 overflow-y-auto">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-[#94a3b8] mb-2">
                      Body Parts (Click equipped to remove)
                    </div>
                    <div className="flex flex-col gap-1 max-h-[420px] overflow-y-auto pr-1">
                      {p.bodyParts.map((part) => (
                        <button
                          key={part.id}
                          type="button"
                          disabled={!part.equipped}
                          onClick={() =>
                            applyUpdate((prev) => performUnequipPart(prev, part.id))
                          }
                          className={`px-2.5 py-1.5 border text-xs flex justify-between items-center text-left ${
                            part.severed
                              ? 'bg-[#210d0f] border-[#7f1d1d] text-[#f87171]'
                              : part.equipped
                                ? 'bg-[#101622] hover:bg-[#192336] border-[#2a3449] cursor-pointer'
                                : 'bg-[#0d1017] border-[#1c2230]'
                          }`}
                        >
                          <span className="text-[10px] uppercase text-[#94a3b8] w-32 truncate">
                            {part.label}
                          </span>
                          {part.severed ? (
                            <span className="text-[10px] font-bold text-[#ef4444]">
                              [SEVERED{part.regrowTurns > 0 ? ` · ${part.regrowTurns}t` : ''}]
                            </span>
                          ) : (
                            <span className={part.equipped ? 'text-[#fde68a]' : 'text-[#475569]'}>
                              {part.equipped ? part.equipped.name : '— empty —'}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-[#94a3b8] mb-2">
                      Satchel ({p.inventory.length}) — Click to Equip/Use
                    </div>
                    <div className="flex flex-col gap-1.5 max-h-[420px] overflow-y-auto pr-1">
                      {p.inventory.length === 0 ? (
                        <div className="text-xs text-[#475569] italic">Satchel is empty.</div>
                      ) : (
                        p.inventory.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              applyUpdate((prev) => performUseOrEquipItem(prev, item.id))
                            }
                            className="text-left px-2.5 py-1.5 bg-[#11151f] hover:bg-[#1a2233] border border-[#2b3345] hover:border-[#67e8f9] cursor-pointer"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span style={{ color: item.color }} className="font-bold">
                                [{item.glyph}] {item.name}
                              </span>
                              <span className="text-[10px] text-[#38bdf8]">
                                {item.valueDrams} dr
                              </span>
                            </div>
                            <div className="text-[10px] text-[#94a3b8] mt-0.5">
                              {item.description}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Inspection & Hotkey Bar */}
        <div className="h-[36px] px-3 bg-[#0a0c10] border-t border-[#262b36] flex items-center justify-between text-[11px]">
          <div className="truncate text-[#cbd5e1] max-w-[440px]">
            <span className="text-[#64748b] mr-1.5">
              {game.viewMode === 'overworld' ? 'MAP:' : targetingAbility ? 'CAST:' : lookCursor ? 'LOOK:' : 'HERE:'}
            </span>
            {inspectedText}
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-[#94a3b8]">
            <button
              type="button"
              onClick={() =>
                game.viewMode === 'overworld'
                  ? applyUpdate((prev) => performEnterZone(prev))
                  : applyUpdate((prev) => performExitToOverworld(prev))
              }
              className="px-1.5 py-0.5 bg-[#121620] hover:bg-[#1e2636] border border-[#334155] text-[#38bdf8] cursor-pointer"
            >
              {game.viewMode === 'overworld' ? '[Enter] Enter' : '[M] Overworld'}
            </button>
            <button
              type="button"
              onClick={() => applyUpdate((prev) => performPickup(prev))}
              className="px-1.5 py-0.5 bg-[#121620] hover:bg-[#1e2636] border border-[#334155] text-[#4ade80] cursor-pointer"
            >
              [G] Get
            </button>
            <button
              type="button"
              onClick={() => setShowInventory((v) => !v)}
              className="px-1.5 py-0.5 bg-[#121620] hover:bg-[#1e2636] border border-[#334155] text-[#fde68a] cursor-pointer"
            >
              [I] Limbs
            </button>
            <button
              type="button"
              onClick={() => setShowFactions((v) => !v)}
              className="px-1.5 py-0.5 bg-[#121620] hover:bg-[#1e2636] border border-[#334155] text-[#fbbf24] cursor-pointer"
            >
              [F] Rep
            </button>
            <button
              type="button"
              onClick={() => setAutoExploring((v) => !v)}
              className="px-1.5 py-0.5 bg-[#121620] hover:bg-[#1e2636] border border-[#334155] text-[#a3e635] cursor-pointer"
            >
              [O] Explore
            </button>
            <button
              type="button"
              onClick={() => applyUpdate((prev) => performStairs(prev, 'down'))}
              className="px-1.5 py-0.5 bg-[#121620] hover:bg-[#1e2636] border border-[#334155] text-[#22d3ee] cursor-pointer"
            >
              [&gt;] Down
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT QUD SIDEBAR (400 x 720) */}
      <div className="w-[400px] h-[720px] bg-[#080a0e] flex flex-col">
        <div className="px-3.5 py-2 border-b border-[#262b36] flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-[#fef08a] tracking-wide">{p.name}</div>
            <div className="text-[10.5px] text-[#94a3b8]">
              {p.genotype === 'truekin' ? 'True Kin' : 'Mutant'} · LVL {p.level} · XP {p.xp}/
              {p.level * 100}
            </div>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="px-2.5 py-1 bg-[#171216] hover:bg-[#2a1820] border border-[#475569] hover:border-[#f87171] text-[10px] uppercase tracking-wider text-[#cbd5e1] cursor-pointer"
          >
            Exit
          </button>
        </div>

        <div className="px-3.5 py-2.5 border-b border-[#262b36] space-y-2">
          <div>
            <div className="flex justify-between text-[11px] mb-0.5">
              <span className="text-[#f87171] font-bold">HP</span>
              <span className="text-[#f1f5f9]">
                {p.hp} / {p.maxHp}
              </span>
            </div>
            <div className="h-2.5 bg-[#1f1013] border border-[#4c1d24] p-[1px]">
              <div
                className="h-full bg-gradient-to-r from-[#b91c1c] to-[#ef4444] transition-all duration-100"
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] bg-[#0d1119] border border-[#1f2937] px-2.5 py-1">
            <span className={thirstColor}>● {thirstLabel}</span>
            <span className="text-[#38bdf8] font-bold">{p.waterDrams} drams water</span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="bg-[#0d1119] border border-[#242c3b] py-1">
              <div className="text-[9px] text-[#64748b]">AV</div>
              <div className="text-sm font-bold text-[#67e8f9]">{av}</div>
            </div>
            <div className="bg-[#0d1119] border border-[#242c3b] py-1">
              <div className="text-[9px] text-[#64748b]">DV</div>
              <div className="text-sm font-bold text-[#4ade80]">{dv}</div>
            </div>
            <div className="bg-[#0d1119] border border-[#242c3b] py-1">
              <div className="text-[9px] text-[#64748b]">QN</div>
              <div className="text-sm font-bold text-[#fde047]">{p.quickness}</div>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-1 text-center text-[10px]">
            {(
              [
                ['STR', p.attrs.str],
                ['AGI', p.attrs.agi],
                ['TOU', p.attrs.tou],
                ['INT', p.attrs.int],
                ['WIL', p.attrs.wil],
                ['EGO', p.attrs.ego],
              ] as const
            ).map(([label, val]) => (
              <div key={label} className="bg-[#0c0f16] border border-[#1e2430] py-0.5">
                <div className="text-[9px] text-[#64748b]">{label}</div>
                <div className="text-[#e2e8f0] font-bold">{val}</div>
              </div>
            ))}
          </div>

          <div className="bg-[#0c0f16] border border-[#232938] px-2.5 py-1 text-[11px] flex items-center justify-between">
            <span className="text-[#fde68a] font-bold truncate">{weapon.name}</span>
            <span className="text-[#94a3b8] shrink-0">
              PV <strong className="text-[#67e8f9]">{weapon.pv}</strong> · {weapon.diceCount}d
              {weapon.diceSides}
            </span>
          </div>
        </div>

        <div className="px-3.5 py-2 border-b border-[#262b36]">
          <div className="text-[10px] uppercase tracking-[0.18em] text-[#64748b] mb-1.5">
            {p.genotype === 'truekin' ? 'Cybernetic Implant' : 'Abilities & Mutations'}
          </div>
          {p.genotype === 'truekin' ? (
            <div className="px-2.5 py-1.5 bg-[#0b1822] border border-[#38bdf8]/50 text-[11px] text-[#e0f2fe]">
              {p.cybernetic ? CYBERNETIC_DEFS[p.cybernetic].name : 'None'}
            </div>
          ) : p.abilities.length > 0 ? (
            <div className="flex flex-col gap-1">
              {p.abilities.map((ab, idx) => {
                const def = MUTATION_DEFS[ab.id];
                const ready = ab.cooldownLeft === 0 && (ab.maxCharges === 0 || ab.charges > 0);
                const isActive = targetingAbility === ab.id;
                return (
                  <button
                    key={ab.id}
                    type="button"
                    disabled={!ready}
                    onClick={() => beginTargeting(ab.id)}
                    className={`px-2.5 py-1 border text-[11px] flex items-center justify-between transition-colors ${
                      isActive
                        ? 'bg-[#2a1545] border-[#d8b4fe] text-white'
                        : ready
                          ? 'bg-[#140f21] hover:bg-[#211738] border-[#7e22ce]/70 text-[#e9d5ff] cursor-pointer'
                          : 'bg-[#0d0e14] border-[#1f2430] text-[#475569] cursor-not-allowed'
                    }`}
                  >
                    <span>
                      [{idx + 1}] {def.name}
                    </span>
                    <span className="text-[10px]">
                      {ab.cooldownLeft > 0
                        ? `CD ${ab.cooldownLeft}`
                        : ab.maxCharges > 0
                          ? `${ab.charges}/${ab.maxCharges}`
                          : 'READY'}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-[11px] text-[#64748b] italic">Passive mutations only.</div>
          )}
        </div>

        <div className="flex-1 flex flex-col min-h-0 px-3.5 py-2">
          <div className="text-[10px] uppercase tracking-[0.2em] text-[#64748b] mb-1">
            Chronicle Log
          </div>
          <div className="flex-1 overflow-y-auto pr-1 space-y-1 text-[11px] leading-snug">
            {game.logs.map((entry) => (
              <div key={entry.id} className={LOG_TONE_CLASS[entry.tone]}>
                <span className="text-[#475569] mr-1.5">[{entry.turn}]</span>
                {entry.text}
              </div>
            ))}
            <div ref={logEndRef} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default CavernsOfTobScreen;
