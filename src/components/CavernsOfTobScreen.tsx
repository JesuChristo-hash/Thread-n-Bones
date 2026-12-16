import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Compass,
  Droplets,
  Eye,
  Hand,
  Heart,
  Hourglass,
  LogOut,
  Map as MapIcon,
  Shield,
  Sparkles,
  Crosshair,
  FastForward,
  Swords,
  User,
  Users,
  Zap,
} from 'lucide-react';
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
  getPlayerMissileWeapon,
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
  performFireMissile,
  performToggleSprint,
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
  info: 'text-[#cde0e4]',
  combat: 'text-[#fde68a]',
  crit: 'text-[#fbbf24] font-bold',
  damage: 'text-[#f87171]',
  loot: 'text-[#4ade80]',
  system: 'text-[#5eead4]',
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

function dirArrow(dx: number, dy: number): string {
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  if (sx === 0 && sy === 0) return '·';
  if (sx === 0 && sy < 0) return '↑';
  if (sx > 0 && sy < 0) return '↗';
  if (sx > 0 && sy === 0) return '→';
  if (sx > 0 && sy > 0) return '↘';
  if (sx === 0 && sy > 0) return '↓';
  if (sx < 0 && sy > 0) return '↙';
  if (sx < 0 && sy === 0) return '←';
  return '↖';
}

function renderAbilityIcon(id: MutationId) {
  if (id === 'light_manipulation') return <Zap className="w-4 h-4 text-[#fde047] shrink-0" />;
  if (id === 'teleportation') return <Sparkles className="w-4 h-4 text-[#d8b4fe] shrink-0" />;
  return <Heart className="w-4 h-4 text-[#38bdf8] shrink-0" />;
}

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
    if (unique.has('fire')) ChiptuneAudio.playPistolFire?.();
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

  // tob-dynamic-bgm: shift soundtrack across overworld, settlements, and subterranean strata
  useEffect(() => {
    if (!ChiptuneAudio.currentTrack) return; // respect muted/stopped audio state
    const biome = game.overworld[owIdxOf(game.owX, game.owY)]?.biome;
    if (game.viewMode === 'overworld') {
      if (ChiptuneAudio.currentTrack !== 'caverns-of-tob') {
        ChiptuneAudio.playCavernsOfTob?.(1.4);
      }
    } else if (game.depth === 0 && biome === 'settlement') {
      if (ChiptuneAudio.currentTrack !== 'parlor') {
        ChiptuneAudio.playParlor?.(1.4);
      }
    } else if (game.depth >= 3) {
      if (ChiptuneAudio.currentTrack !== 'dungeon') {
        ChiptuneAudio.playDungeon?.(1.6);
      }
    } else if (game.depth >= 1) {
      if (ChiptuneAudio.currentTrack !== 'dungeon-secret') {
        ChiptuneAudio.playDungeonSecret?.(1.6);
      }
    } else {
      if (ChiptuneAudio.currentTrack !== 'caverns-of-tob') {
        ChiptuneAudio.playCavernsOfTob?.(1.4);
      }
    }
  }, [game.viewMode, game.depth, game.owX, game.owY, game.overworld]);
  const [lookCursor, setLookCursor] = useState<{ x: number; y: number } | null>(null);
  const [targetingAbility, setTargetingAbility] = useState<MutationId | null>(null);
  const [targetingMissile, setTargetingMissile] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [showFactions, setShowFactions] = useState(false);
  const [autoExploring, setAutoExploring] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const logContainerRef = useRef<HTMLDivElement | null>(null);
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

  const beginMissileTargeting = useCallback(() => {
    if (game.viewMode !== 'local') return;
    if (!getPlayerMissileWeapon(game.player) || game.player.ammo <= 0) return;
    setAutoExploring(false);
    setShowInventory(false);
    setShowFactions(false);
    setTargetingAbility(null);
    setTargetingMissile(true);
    const visibleEnemy = game.enemies.find(
      (e) => !e.isFollower && !e.isMerchant && game.visible[idxOf(e.x, e.y)] === 1
    );
    setLookCursor(
      visibleEnemy ? { x: visibleEnemy.x, y: visibleEnemy.y } : { x: game.player.x, y: game.player.y }
    );
  }, [game]);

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

  // Scroll message log internally (never scrollIntoView so outer 1280x720 stage stays locked)
  useEffect(() => {
    const el = logContainerRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [game.logs.length]);

  // Auto-explore interval loop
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
      applyUpdate((prev) => {
        const next = performMoveOrAttack(prev, step[0], step[1]);
        if (next.player.x === prev.player.x && next.player.y === prev.player.y) {
          setAutoExploring(false);
        }
        return next;
      });
    }, 65);
    return () => window.clearTimeout(timer);
  }, [phase, autoExploring, game, applyUpdate]);

  // Keyboard bindings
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
        } else if (targetingMissile) {
          setTargetingMissile(false);
          setLookCursor(null);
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
        if (e.key === 'Enter' || e.key === '>' || e.key === '.' || e.code === 'Period') {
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

      if (targetingMissile && lookCursor && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        const tx = lookCursor.x;
        const ty = lookCursor.y;
        setTargetingMissile(false);
        setLookCursor(null);
        applyUpdate((prev) => performFireMissile(prev, tx, ty));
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

      if (e.key === 'x' || e.key === 'X') {
        e.preventDefault();
        beginMissileTargeting();
        return;
      }

      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        applyUpdate((prev) => performToggleSprint(prev));
        return;
      }

      if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        setTargetingAbility(null);
        setTargetingMissile(false);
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

      const curTile = game.tiles[idxOf(game.player.x, game.player.y)];
      const isDescendKey =
        e.key === '>' ||
        (e.shiftKey && e.code === 'Period') ||
        ((e.key === '.' || e.code === 'Period') && curTile.kind === 'stairs_down');
      const isAscendKey =
        e.key === '<' ||
        (e.shiftKey && e.code === 'Comma') ||
        ((e.key === ',' || e.code === 'Comma') && curTile.kind === 'stairs_up');

      if (isDescendKey) {
        e.preventDefault();
        applyUpdate((prev) => performStairs(prev, 'down'));
      } else if (isAscendKey) {
        e.preventDefault();
        applyUpdate((prev) => performStairs(prev, 'up'));
      } else if (e.key === 'Enter') {
        if (curTile.kind === 'stairs_down') {
          e.preventDefault();
          applyUpdate((prev) => performStairs(prev, 'down'));
        } else if (curTile.kind === 'stairs_up') {
          e.preventDefault();
          applyUpdate((prev) => performStairs(prev, 'up'));
        }
      } else if (e.key === '.' || e.key === ' ' || e.key === '5') {
        e.preventDefault();
        applyUpdate((prev) => performWait(prev));
      } else if (e.key === 'g' || e.key === 'G' || e.key === ',') {
        e.preventDefault();
        applyUpdate((prev) => performPickup(prev));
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
    targetingMissile,
    beginMissileTargeting,
    showInventory,
    showFactions,
    autoExploring,
    applyUpdate,
    beginTargeting,
  ]);

  // Main Canvas Rendering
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

    ctx.fillStyle = '#040a0c';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (game.viewMode === 'overworld') {
      const biomeBg: Record<string, string> = {
        salt_dunes: '#0b181c',
        bone_jungle: '#071c15',
        kiln_ruins: '#1a1214',
        fungal_marshes: '#130f21',
        mountains: '#111d24',
        river: '#082742',
        settlement: '#0c2d3d',
      };

      for (const tile of game.overworld) {
        const px = tile.x * TILE_W;
        const py = tile.y * TILE_H;
        const cx = px + TILE_W / 2;
        const cy = py + TILE_H / 2 + 1;
        const isCurrent = tile.x === game.owX && tile.y === game.owY;

        ctx.fillStyle = biomeBg[tile.biome] || '#061013';
        ctx.fillRect(px, py, TILE_W, TILE_H);

        ctx.globalAlpha = tile.visited || isCurrent ? 0.95 : 0.62;
        ctx.fillStyle = tile.color;

        if (tile.biome === 'river') {
          ctx.fillStyle = '#1d6fa5';
          ctx.fillRect(px, py, TILE_W, TILE_H);
          ctx.fillStyle = '#7dd3fc';
          ctx.font = 'bold 14px "DejaVu Sans Mono", monospace';
          ctx.fillText('≈', cx, cy);
        } else if (tile.biome === 'mountains') {
          ctx.font = 'bold 15px "DejaVu Sans Mono", monospace';
          ctx.fillText('▲', cx, cy);
        } else if (tile.biome === 'bone_jungle') {
          ctx.font = 'bold 15px "DejaVu Sans Mono", monospace';
          ctx.fillText((tile.x + tile.y) % 2 === 0 ? '♣' : '♠', cx, cy);
        } else if (tile.biome === 'salt_dunes') {
          ctx.font = '14px "DejaVu Sans Mono", monospace';
          ctx.fillText((tile.x * 3 + tile.y) % 2 === 0 ? '~' : '≈', cx, cy);
        } else if (tile.biome === 'settlement') {
          ctx.fillStyle = '#0e3c52';
          ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
          ctx.fillStyle = '#38bdf8';
          ctx.font = 'bold 17px "DejaVu Sans Mono", monospace';
          ctx.fillText('♦', cx, cy);
        } else {
          ctx.font = 'bold 14px "DejaVu Sans Mono", monospace';
          ctx.fillText(tile.glyph, cx, cy);
        }
        ctx.globalAlpha = 1;

        if (isCurrent) {
          ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
          ctx.fillRect(px, py, TILE_W, TILE_H);
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
          ctx.fillStyle = '#fef08a';
          ctx.font = 'bold 17px "DejaVu Sans Mono", monospace';
          ctx.fillText('@', cx, cy);
        }
      }
      return;
    }

    // Local Zone Render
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
          ctx.fillStyle = isVisible ? '#112228' : '#081114';
          ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
          ctx.fillStyle = isVisible ? game.biomeTint : '#26414a';
          ctx.globalAlpha = isVisible ? 0.88 : 0.35;
          ctx.font = 'bold 17px "DejaVu Sans Mono", monospace';
          ctx.fillText('#', cx, cy);
          ctx.globalAlpha = 1;
        } else if (tile.kind === 'pillar') {
          ctx.fillStyle = isVisible ? '#162b32' : '#0a1418';
          ctx.fillRect(px + 2, py + 2, TILE_W - 4, TILE_H - 4);
          ctx.fillStyle = isVisible ? '#cbd5e1' : '#314f59';
          ctx.font = 'bold 16px "DejaVu Sans Mono", monospace';
          ctx.fillText('O', cx, cy);
        } else {
          ctx.fillStyle = isVisible ? '#081316' : '#050b0d';
          ctx.fillRect(px, py, TILE_W, TILE_H);

          if (tile.liquid) {
            ctx.fillStyle = LIQUID_COLORS[tile.liquid.kind];
            ctx.globalAlpha = isVisible ? 0.24 : 0.08;
            ctx.fillRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
            ctx.globalAlpha = isVisible ? 0.92 : 0.3;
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
            ctx.fillStyle = isVisible ? '#5a7882' : '#1e3238';
            ctx.font = '14px "DejaVu Sans Mono", monospace';
            ctx.fillText('%', cx, cy);
          } else {
            ctx.fillStyle = isVisible ? '#29454e' : '#112026';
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
      ctx.font = 'bold 12px "DejaVu Sans Mono", monospace';
      ctx.fillStyle = '#000000';
      ctx.fillText(pop.text, cx + 1, cy + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, cx, cy);
    }

    if (lookCursor) {
      const px = lookCursor.x * TILE_W;
      const py = lookCursor.y * TILE_H;
      ctx.strokeStyle = targetingMissile ? '#f87171' : targetingAbility ? '#d8b4fe' : '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 1, py + 1, TILE_W - 2, TILE_H - 2);
    }
  }, [phase, game, lookCursor, targetingAbility, targetingMissile, getSprite, loadedVersion]);

  // Zone Minimap Canvas
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const mini = minimapRef.current;
    if (!mini) return;
    const ctx = mini.getContext('2d');
    if (!ctx) return;

    const scale = 6;
    const w = MAP_W * scale;
    const h = MAP_H * scale;
    if (mini.width !== w || mini.height !== h) {
      mini.width = w;
      mini.height = h;
    }

    ctx.fillStyle = '#03080a';
    ctx.fillRect(0, 0, w, h);

    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const i = idxOf(x, y);
        if (game.explored[i] !== 1) continue;
        const vis = game.visible[i] === 1;
        const t = game.tiles[i];
        if (t.kind === 'wall' || t.kind === 'pillar') {
          ctx.fillStyle = vis ? '#2f5d68' : '#142a30';
        } else if (t.kind === 'stairs_down') {
          ctx.fillStyle = '#22d3ee';
        } else if (t.kind === 'stairs_up') {
          ctx.fillStyle = '#fde047';
        } else if (t.liquid) {
          ctx.fillStyle = vis ? LIQUID_COLORS[t.liquid.kind] : '#173842';
        } else {
          ctx.fillStyle = vis ? '#102429' : '#081316';
        }
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }

    for (const e of game.enemies) {
      if (game.visible[idxOf(e.x, e.y)] !== 1) continue;
      ctx.fillStyle = e.isMerchant || e.isFollower ? '#38bdf8' : '#ef4444';
      ctx.fillRect(e.x * scale, e.y * scale, scale, scale);
    }

    ctx.fillStyle = '#fef08a';
    ctx.fillRect(game.player.x * scale, game.player.y * scale, scale, scale);
  }, [phase, game]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (game.viewMode === 'overworld') {
      const gx = Math.floor(((e.clientX - rect.left) / rect.width) * OW_W);
      const gy = Math.floor(((e.clientY - rect.top) / rect.height) * OW_H);
      if (gx === game.owX && gy === game.owY) {
        applyUpdate((prev) => performEnterZone(prev));
      } else {
        const dx = Math.sign(gx - game.owX);
        const dy = Math.sign(gy - game.owY);
        applyUpdate((prev) => performOverworldMove(prev, dx, dy));
      }
      return;
    }

    const gx = Math.floor(((e.clientX - rect.left) / rect.width) * MAP_W);
    const gy = Math.floor(((e.clientY - rect.top) / rect.height) * MAP_H);
    if (!inBounds(gx, gy)) return;

    if (targetingMissile) {
      setTargetingMissile(false);
      setLookCursor(null);
      applyUpdate((prev) => performFireMissile(prev, gx, gy));
      return;
    }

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
      <div className="w-full h-full bg-[#061013] text-[#e4f1f3] font-mono flex flex-col p-6 select-none overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#234c57] pb-3 mb-4 shrink-0">
          <div>
            <div className="text-xl font-bold tracking-[0.2em] text-[#fde047]">
              CAVERNS OF TOB — GENOTYPE & CALLING
            </div>
            <div className="text-xs text-[#92b8c2] mt-0.5">
              Shape your vessel before entering the salt wastes.
            </div>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="px-3.5 py-2 bg-[#0e2228] hover:bg-[#193842] border border-[#2f6370] text-xs uppercase tracking-wider text-[#e4f1f3] flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Exit to Splash
          </button>
        </div>

        <div className="grid grid-cols-12 gap-6 flex-1 min-h-0">
          <div className="col-span-4 flex flex-col gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#92b8c2] mb-1.5">
                Pilgrim Name
              </label>
              <input
                type="text"
                value={build.name}
                maxLength={24}
                onChange={(e) => setBuild((prev) => ({ ...prev, name: e.target.value }))}
                className="w-full px-3 py-2 bg-[#0a191e] border border-[#2a5660] focus:border-[#5eead4] outline-none text-sm font-bold text-[#fef08a]"
              />
            </div>

            <div className="space-y-3">
              <div className="text-xs uppercase tracking-wider text-[#92b8c2]">
                Select Genotype
              </div>
              <button
                type="button"
                onClick={() => setGenotype('mutant')}
                className={`w-full text-left p-4 border cursor-pointer transition-colors ${
                  build.genotype === 'mutant'
                    ? 'bg-[#15182b] border-[#d8b4fe] text-[#f3e8ff]'
                    : 'bg-[#0a181d] border-[#1f424c] hover:border-[#3b7280] text-[#9ab7be]'
                }`}
              >
                <div className="font-bold text-sm text-[#d8b4fe]">MUTATED PILGRIM</div>
                <div className="text-xs mt-1 leading-snug">
                  Pick 3 physical or mental mutations. Baseline attributes (18/18/18/16/16/18).
                </div>
              </button>

              <button
                type="button"
                onClick={() => setGenotype('truekin')}
                className={`w-full text-left p-4 border cursor-pointer transition-colors ${
                  build.genotype === 'truekin'
                    ? 'bg-[#0b232e] border-[#38bdf8] text-[#e0f2fe]'
                    : 'bg-[#0a181d] border-[#1f424c] hover:border-[#3b7280] text-[#9ab7be]'
                }`}
              >
                <div className="font-bold text-sm text-[#38bdf8]">TRUE KIN ARISTOCRAT</div>
                <div className="text-xs mt-1 leading-snug">
                  Superior base attributes (20/20/20/18/18/18) + 1 starting cybernetic implant.
                </div>
              </button>
            </div>

            <div className="mt-auto pt-4 border-t border-[#1e3f48]">
              <button
                type="button"
                disabled={!ready}
                onClick={() => startRunWithBuild(build)}
                className={`w-full py-3.5 border text-sm font-bold uppercase tracking-[0.2em] transition-colors ${
                  ready
                    ? 'bg-[#113022] hover:bg-[#194732] border-[#4ade80] text-[#bbf7d0] cursor-pointer'
                    : 'bg-[#0a171b] border-[#23454f] text-[#4d6e75] cursor-not-allowed'
                }`}
              >
                {ready ? 'Enter Oakhaven Cistern' : 'Select 3 Mutations'}
              </button>
            </div>
          </div>

          <div className="col-span-8 bg-[#091519] border border-[#234c57] p-4 flex flex-col min-h-0">
            {build.genotype === 'mutant' ? (
              <>
                <div className="flex items-center justify-between mb-3 shrink-0">
                  <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#d8b4fe]">
                    Mutation Pool (Choose 3)
                  </span>
                  <span className="text-xs font-bold text-[#fde047]">
                    Selected: {build.mutations.length} / 3
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 overflow-y-auto pr-1">
                  {ALL_MUTATIONS.map((id) => {
                    const def = MUTATION_DEFS[id];
                    const picked = build.mutations.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleMutation(id)}
                        className={`text-left p-3.5 border cursor-pointer transition-colors ${
                          picked
                            ? 'bg-[#1b1930] border-[#d8b4fe]'
                            : 'bg-[#0c1c21] border-[#1f424c] hover:border-[#3b7280]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#fef08a]">{def.name}</span>
                          <span
                            className={`text-[10px] uppercase px-1.5 py-0.5 border shrink-0 ${
                              def.category === 'physical'
                                ? 'border-[#4ade80]/60 text-[#4ade80]'
                                : 'border-[#38bdf8]/60 text-[#38bdf8]'
                            }`}
                          >
                            {def.category} {def.active ? '· active' : '· passive'}
                          </span>
                        </div>
                        <div className="text-xs text-[#b7d0d6] mt-1.5 leading-snug">
                          {def.summary}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between mb-3 shrink-0">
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
                            ? 'bg-[#0e2836] border-[#38bdf8]'
                            : 'bg-[#0c1c21] border-[#1f424c] hover:border-[#3b7280]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-[#e0f2fe]">{def.name}</span>
                          <span className="text-xs uppercase text-[#5eead4]">
                            Implant Slot: {def.slot}
                          </span>
                        </div>
                        <div className="text-xs text-[#b7d0d6] mt-1.5">{def.summary}</div>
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
  // ACTIVE GAMEPLAY SCREEN (Qud-Inspired Slate-Teal HUD with Icons & Crisp Type)
  // ============================================================================
  const p = game.player;
  const av = getActorAV(p);
  const dv = getActorDV(p);
  const weapon = getActorWeapon(p);
  const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
  const thirstLabel = p.thirst < 30 ? 'Quenched' : p.thirst < 65 ? 'Thirsty' : 'Parched';
  const thirstColor =
    p.thirst < 30 ? 'text-[#5eead4]' : p.thirst < 65 ? 'text-[#fbbf24]' : 'text-[#f87171]';
  const severedParts = p.bodyParts.filter((bp) => bp.severed);
  const tradeNpc = game.activeTradeNpcId
    ? game.enemies.find((e) => e.id === game.activeTradeNpcId) ?? null
    : null;
  const currentOw = game.overworld[owIdxOf(game.owX, game.owY)];

  const nearbyObjects: Array<{ key: string; glyph: string; color: string; arrow: string; label: string }> = [];
  if (game.viewMode === 'local') {
    for (const e of game.enemies) {
      if (game.visible[idxOf(e.x, e.y)] !== 1) continue;
      nearbyObjects.push({
        key: e.id,
        glyph: e.glyph,
        color: e.isMerchant || e.isFollower ? '#38bdf8' : e.color,
        arrow: dirArrow(e.x - p.x, e.y - p.y),
        label: `${e.name} (${e.hp}/${e.maxHp})`,
      });
    }
    for (const it of game.groundItems) {
      if (it.x === undefined || it.y === undefined) continue;
      if (game.visible[idxOf(it.x, it.y)] !== 1) continue;
      nearbyObjects.push({
        key: it.id,
        glyph: it.glyph,
        color: it.color,
        arrow: dirArrow(it.x - p.x, it.y - p.y),
        label: it.name,
      });
    }
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const i = idxOf(x, y);
        if (game.visible[i] !== 1) continue;
        const k = game.tiles[i].kind;
        if (k === 'stairs_down' || k === 'stairs_up') {
          nearbyObjects.push({
            key: `stair-${x}-${y}`,
            glyph: k === 'stairs_down' ? '>' : '<',
            color: k === 'stairs_down' ? '#22d3ee' : '#fde047',
            arrow: dirArrow(x - p.x, y - p.y),
            label: k === 'stairs_down' ? 'Stairs Down' : game.depth === 0 ? 'Overworld Ridge' : 'Stairs Up',
          });
        }
      }
    }
  }

  const inspectedText =
    game.viewMode === 'overworld'
      ? `OVERWORLD [${game.owX},${game.owY}]: ${currentOw.name} — WASD/Arrows travel (1 dr), Enter or > to enter`
      : targetingMissile
        ? `FIRE MISSILE: Click visible foe or press Enter (Ammo: ${p.ammo}) — Esc cancel`
        : targetingAbility
          ? `TARGETING [${MUTATION_DEFS[targetingAbility].name.toUpperCase()}]: Click tile or press Enter (Esc cancel)`
        : lookCursor
          ? describeTile(game, lookCursor.x, lookCursor.y, true)
          : describeTile(game, p.x, p.y);

  const passiveBadges =
    p.genotype === 'truekin'
      ? p.cybernetic
        ? [CYBERNETIC_DEFS[p.cybernetic].name]
        : []
      : p.mutations.filter((m) => !MUTATION_DEFS[m].active).map((m) => MUTATION_DEFS[m].name);

  return (
    <div className="w-full h-full bg-[#061013] text-[#e4f1f3] font-mono flex flex-col overflow-hidden select-none relative">
      {/* =====================================================================
          TOP QUD VITALS & ICON BAR (62px TOTAL)
         ===================================================================== */}
      <div className="shrink-0 bg-[#0a181d] border-b border-[#244e59] flex flex-col">
        {/* Row 1: Identity, Water, Turn, Core Stats, Exit (30px) */}
        <div className="h-[30px] px-3 border-b border-[#16333b] flex items-center justify-between text-xs">
          <div className="flex items-center gap-2.5">
            <User className="w-3.5 h-3.5 text-[#fde047] shrink-0" />
            <span className="font-bold tracking-[0.1em] text-[#fde047]">{p.name}</span>
            <span className="text-[#2d5d69]">::</span>
            <span className={`font-bold ${thirstColor}`}>{thirstLabel}</span>
            <span className="text-[#2d5d69]">::</span>
            <span className="flex items-center gap-1 text-[#38bdf8] font-bold">
              <Droplets className="w-3.5 h-3.5" /> {p.waterDrams}$
            </span>
            <span className="text-[#2d5d69]">::</span>
            <span className="text-[#92b8c2]">T:{game.turn}</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#92b8c2]">
                QN:<strong className="text-[#fde047] ml-0.5">{p.quickness}</strong>
              </span>
              <span className="text-[#244e59]">::</span>
              <span className="text-[#92b8c2] flex items-center gap-0.5">
                <Shield className="w-3.5 h-3.5 text-[#5eead4]" />
                AV:<strong className="text-[#5eead4] ml-0.5">{av}</strong>
              </span>
              <span className="text-[#244e59]">::</span>
              <span className="text-[#92b8c2]">
                DV:<strong className="text-[#4ade80] ml-0.5">{dv}</strong>
              </span>
              <span className="text-[#244e59]">::</span>
              <span className="text-[#92b8c2]">
                STR <strong className="text-white">{p.attrs.str}</strong> · AGI{' '}
                <strong className="text-white">{p.attrs.agi}</strong> · TOU{' '}
                <strong className="text-white">{p.attrs.tou}</strong> · EGO{' '}
                <strong className="text-white">{p.attrs.ego}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={onExit}
              title="Exit to Splash"
              className="px-2 py-0.5 bg-[#1b1216] hover:bg-[#381b24] border border-[#6b3c46] hover:border-[#f87171] text-[11px] font-bold uppercase tracking-wider text-[#f8d7dc] flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3 h-3" /> Exit
            </button>
          </div>
        </div>

        {/* Row 2: HP Bar + LVL/XP on left, Icon Action Strip on right (32px) */}
        <div className="h-[32px] px-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 max-w-[540px]">
            <div className="relative flex-1 h-[20px] bg-[#1c1012] border border-[#2f5f6b] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#166534] via-[#15803d] to-[#22c55e] transition-all duration-100"
                style={{ width: `${hpPct}%` }}
              />
              <div className="absolute inset-0 px-2.5 flex items-center justify-between text-xs font-bold text-[#f0fdf4] drop-shadow">
                <span>
                  HP: {p.hp} / {p.maxHp}
                </span>
                <span className="text-[#d8f3dc] font-normal">
                  LVL {p.level} · Exp {p.xp}/{p.level * 100}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap text-[11px] font-bold">
            <button
              type="button"
              onClick={() =>
                game.viewMode === 'overworld'
                  ? applyUpdate((prev) => performEnterZone(prev))
                  : applyUpdate((prev) => performExitToOverworld(prev))
              }
              title="Overworld Map (M)"
              className="px-2 py-1 bg-[#0e2228] hover:bg-[#173640] border border-[#2a5660] text-[#38bdf8] flex items-center gap-1 cursor-pointer"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>{game.viewMode === 'overworld' ? 'Zone' : 'Map'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowInventory((v) => !v)}
              title="Anatomy, Limbs & Gear (I)"
              className="px-2 py-1 bg-[#0e2228] hover:bg-[#173640] border border-[#2a5660] text-[#fde68a] flex items-center gap-1 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Limbs</span>
            </button>
            <button
              type="button"
              onClick={() => setShowFactions((v) => !v)}
              title="Faction Reputation (F)"
              className="px-2 py-1 bg-[#0e2228] hover:bg-[#173640] border border-[#2a5660] text-[#fbbf24] flex items-center gap-1 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Rep</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTargetingAbility(null);
                setLookCursor((cur) => (cur ? null : { x: p.x, y: p.y }));
              }}
              title="Look / Inspect (L)"
              className={`px-2 py-1 border flex items-center gap-1 cursor-pointer ${
                lookCursor && !targetingAbility
                  ? 'bg-[#173d4a] border-[#5eead4] text-white'
                  : 'bg-[#0e2228] hover:bg-[#173640] border-[#2a5660] text-[#5eead4]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Look</span>
            </button>
            <button
              type="button"
              onClick={() => applyUpdate((prev) => performPickup(prev))}
              title="Pickup / Scoop Water (G)"
              className="px-2 py-1 bg-[#0e2228] hover:bg-[#173640] border border-[#2a5660] text-[#4ade80] flex items-center gap-1 cursor-pointer"
            >
              <Hand className="w-3.5 h-3.5" />
              <span>Get</span>
            </button>
            <button
              type="button"
              onClick={() => setAutoExploring((v) => !v)}
              title="Auto-Explore (O)"
              className={`px-2 py-1 border flex items-center gap-1 cursor-pointer ${
                autoExploring
                  ? 'bg-[#153b25] border-[#4ade80] text-[#bbf7d0] animate-pulse'
                  : 'bg-[#0e2228] hover:bg-[#173640] border-[#2a5660] text-[#a3e635]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Explore</span>
            </button>
            <button
              type="button"
              onClick={() => applyUpdate((prev) => performStairs(prev, 'up'))}
              title="Ascend Stairs / Overworld (<)"
              className="px-1.5 py-1 bg-[#0e2228] hover:bg-[#173640] border border-[#2a5660] text-[#fde047] flex items-center cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applyUpdate((prev) => performStairs(prev, 'down'))}
              title="Descend Stairs (>)"
              className="px-1.5 py-1 bg-[#0e2228] hover:bg-[#173640] border border-[#2a5660] text-[#22d3ee] flex items-center cursor-pointer"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* =====================================================================
          MIDDLE STAGE: MAIN TILE CANVAS (LEFT) + MINIMAP/NEARBY/LOG (RIGHT)
         ===================================================================== */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Main Playfield Canvas */}
        <div className="flex-1 min-w-0 h-full bg-[#040a0c] relative overflow-hidden flex items-center justify-center border-r border-[#244e59]">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className="w-full h-full block cursor-crosshair"
          />

          {/* Death Overlay */}
          {game.gameOver && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20">
              <div className="w-[440px] bg-[#0a1316] border-2 border-[#ef4444] p-6 text-center shadow-2xl">
                <div className="text-xs tracking-[0.28em] text-[#f87171] uppercase mb-1">
                  Life Extinguished
                </div>
                <div className="text-2xl font-bold text-[#fef08a] tracking-[0.12em] mb-3">
                  YOU HAVE PERISHED
                </div>
                <div className="text-sm text-[#e4f1f3] mb-4">{game.deathCause}</div>
                <div className="text-xs text-[#92b8c2] mb-5">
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
                    className="px-4 py-2 bg-[#0e2228] hover:bg-[#193842] border border-[#2f6370] text-[#e4f1f3] text-xs uppercase tracking-wider cursor-pointer"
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
                className="w-[740px] max-h-[520px] bg-[#08151a] border border-[#38bdf8] p-5 flex flex-col gap-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-[#1d404a] pb-2.5">
                  <div>
                    <div className="text-base font-bold tracking-[0.12em] text-[#38bdf8]">
                      {tradeNpc.name.toUpperCase()} — WATER EXCHANGE
                    </div>
                    <div className="text-xs text-[#a3c6cf] mt-0.5">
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
                      className={`px-3 py-1.5 border text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                        tradeNpc.waterRitualDone
                          ? 'bg-[#0b1c22] border-[#264b54] text-[#5e828a] cursor-default'
                          : 'bg-[#0c2d3f] hover:bg-[#124560] border-[#38bdf8] text-[#e0f2fe] cursor-pointer'
                      }`}
                    >
                      <Droplets className="w-3.5 h-3.5" />
                      {tradeNpc.waterRitualDone
                        ? 'Water Ritual Shared'
                        : 'Share Water Ritual (1 dr)'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setGame((prev) => ({ ...prev, activeTradeNpcId: null }))}
                      className="text-xs font-bold text-[#9ab7be] hover:text-white cursor-pointer px-2"
                    >
                      [ESC]
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 overflow-y-auto">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-[#92b8c2] mb-2">
                      Merchant Wares (Click to Buy)
                    </div>
                    <div className="flex flex-col gap-2 max-h-[360px] overflow-y-auto pr-1">
                      {(tradeNpc.shopStock || []).length === 0 ? (
                        <div className="text-xs text-[#5d828a] italic">Sold out.</div>
                      ) : (
                        (tradeNpc.shopStock || []).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              applyUpdate((prev) => performBuyItem(prev, tradeNpc.id, item.id))
                            }
                            className="text-left px-3 py-2 bg-[#0c1d24] hover:bg-[#15313b] border border-[#224752] hover:border-[#38bdf8] cursor-pointer"
                          >
                            <div className="flex justify-between text-sm">
                              <span style={{ color: item.color }} className="font-bold">
                                [{item.glyph}] {item.name}
                              </span>
                              <span className="text-[#38bdf8] font-bold">
                                {item.valueDrams} dr
                              </span>
                            </div>
                            <div className="text-xs text-[#a3c6cf] mt-0.5">
                              {item.description}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs uppercase tracking-wider text-[#92b8c2] mb-2">
                      Your Satchel (Click to Sell for 70%)
                    </div>
                    <div className="flex flex-col gap-2 max-h-[360px] overflow-y-auto pr-1">
                      {p.inventory.length === 0 ? (
                        <div className="text-xs text-[#5d828a] italic">Nothing to sell.</div>
                      ) : (
                        p.inventory.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              applyUpdate((prev) => performSellItem(prev, tradeNpc.id, item.id))
                            }
                            className="text-left px-3 py-2 bg-[#0c1b21] hover:bg-[#152e36] border border-[#20424c] hover:border-[#4ade80] cursor-pointer"
                          >
                            <div className="flex justify-between text-sm">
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
                className="w-[480px] bg-[#08151a] border border-[#fde047]/80 p-5 space-y-2.5"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-[#1f444f] pb-2">
                  <span className="text-base font-bold tracking-[0.14em] text-[#fde047]">
                    FACTION STANDINGS
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowFactions(false)}
                    className="text-xs font-bold text-[#9ab7be] hover:text-white cursor-pointer"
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
                      className="flex items-center justify-between px-3.5 py-2.5 bg-[#0c1d23] border border-[#1d3f49] text-sm"
                    >
                      <span className="font-bold text-[#e4f1f3]">{FACTION_LABELS[fid]}</span>
                      <span className={`font-bold ${cls}`}>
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
                className="w-[740px] max-h-[520px] bg-[#08151a] border border-[#5eead4]/80 p-5 flex flex-col gap-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-[#1f444f] pb-2">
                  <span className="text-base font-bold tracking-[0.14em] text-[#5eead4]">
                    ANATOMY, LIMBS & SATCHEL
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowInventory(false)}
                    className="text-xs font-bold text-[#9ab7be] hover:text-white cursor-pointer"
                  >
                    [ESC] CLOSE
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4 overflow-y-auto">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-[#92b8c2] mb-2">
                      Body Parts (Click equipped to remove)
                    </div>
                    <div className="flex flex-col gap-1.5 max-h-[380px] overflow-y-auto pr-1">
                      {p.bodyParts.map((part) => (
                        <button
                          key={part.id}
                          type="button"
                          disabled={!part.equipped}
                          onClick={() =>
                            applyUpdate((prev) => performUnequipPart(prev, part.id))
                          }
                          className={`px-3 py-1.5 border text-xs flex justify-between items-center text-left ${
                            part.severed
                              ? 'bg-[#210d0f] border-[#7f1d1d] text-[#f87171]'
                              : part.equipped
                                ? 'bg-[#0e2229] hover:bg-[#16343e] border-[#26515e] cursor-pointer'
                                : 'bg-[#0a171c] border-[#19353d]'
                          }`}
                        >
                          <span className="text-[11px] uppercase text-[#9ab7be] w-36 truncate">
                            {part.label}
                          </span>
                          {part.severed ? (
                            <span className="text-xs font-bold text-[#ef4444]">
                              [SEVERED{part.regrowTurns > 0 ? ` · ${part.regrowTurns}t` : ''}]
                            </span>
                          ) : (
                            <span className={part.equipped ? 'text-[#fde68a] font-bold' : 'text-[#557880]'}>
                              {part.equipped ? part.equipped.name : '— empty —'}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs uppercase tracking-wider text-[#92b8c2] mb-2">
                      Satchel ({p.inventory.length}) — Click to Equip/Use
                    </div>
                    <div className="flex flex-col gap-2 max-h-[380px] overflow-y-auto pr-1">
                      {p.inventory.length === 0 ? (
                        <div className="text-xs text-[#5d828a] italic">Satchel is empty.</div>
                      ) : (
                        p.inventory.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              applyUpdate((prev) => performUseOrEquipItem(prev, item.id))
                            }
                            className="text-left px-3 py-2 bg-[#0c1d24] hover:bg-[#15313b] border border-[#224752] hover:border-[#5eead4] cursor-pointer"
                          >
                            <div className="flex items-center justify-between text-sm">
                              <span style={{ color: item.color }} className="font-bold">
                                [{item.glyph}] {item.name}
                              </span>
                              <span className="text-xs text-[#38bdf8] font-bold">
                                {item.valueDrams} dr
                              </span>
                            </div>
                            <div className="text-xs text-[#a3c6cf] mt-0.5">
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

        {/* RIGHT QUD SIDEBAR (330px: Zone Title + Minimap + Nearby Objects + Message Log) */}
        <div className="w-[330px] shrink-0 h-full bg-[#081519] flex flex-col min-h-0">
          {/* Zone Banner */}
          <div className="px-3 py-1.5 bg-[#0e2228] border-b border-[#244e59] text-xs text-[#5eead4] font-bold truncate">
            {game.viewMode === 'overworld' ? 'Overworld Salt Wastes (40×25)' : game.zoneName}
          </div>

          {/* Live Zone Minimap */}
          <div className="px-3 py-2 border-b border-[#1c3d47] bg-[#050d10] flex items-center justify-center shrink-0">
            <canvas
              ref={minimapRef}
              className="w-[240px] h-[112px] border border-[#1d3e47] block"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>

          {/* Nearby Objects Radar */}
          <div className="px-3 py-2 border-b border-[#1c3d47] bg-[#0a191e] shrink-0">
            <div className="text-[11px] uppercase tracking-[0.14em] text-[#7fa4ad] font-bold mb-1">
              Nearby objects ({nearbyObjects.length})
            </div>
            <div className="max-h-[86px] overflow-y-auto space-y-0.5 text-xs">
              {nearbyObjects.length === 0 ? (
                <div className="text-[#5a7f87] italic">Nothing notable in sight.</div>
              ) : (
                nearbyObjects.slice(0, 8).map((obj) => (
                  <div key={obj.key} className="flex items-center gap-1.5 truncate">
                    <span style={{ color: obj.color }} className="font-bold w-3.5 text-center">
                      {obj.glyph}
                    </span>
                    <span className="text-[#5eead4] w-3.5 text-center">{obj.arrow}</span>
                    <span className="text-[#e4f1f3] truncate">{obj.label}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Message Log */}
          <div className="flex-1 flex flex-col min-h-0 px-3 py-2">
            <div className="text-[11px] uppercase tracking-[0.14em] text-[#7fa4ad] font-bold mb-1 shrink-0">
              Message log
            </div>
            <div
              ref={logContainerRef}
              className="flex-1 overflow-y-auto pr-1 space-y-1.5 text-xs leading-snug"
            >
              {game.logs.map((entry) => (
                <div key={entry.id} className={LOG_TONE_CLASS[entry.tone]}>
                  <span className="text-[#4a7c87] mr-1.5">::</span>
                  {entry.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          BOTTOM QUD ABILITY & EFFECT DOCK (82px TOTAL)
         ===================================================================== */}
      <div className="shrink-0 bg-[#0a181d] border-t border-[#244e59] flex flex-col">
        {/* Inspection + Weapon Status Strip (26px) */}
        <div className="h-[26px] px-3 border-b border-[#16333b] flex items-center justify-between gap-4 text-xs">
          <div className="flex-1 min-w-0 truncate text-[#e4f1f3]" title={inspectedText}>
            <span className="text-[#7fa4ad] mr-1.5 font-bold">
              {game.viewMode === 'overworld'
                ? 'MAP:'
                : targetingAbility
                  ? 'TARGET:'
                  : lookCursor
                    ? 'LOOK:'
                    : 'HERE:'}
            </span>
            {inspectedText}
          </div>
          <div className="shrink-0 flex items-center gap-1.5 text-[#a3c6cf]">
            <Swords className="w-3.5 h-3.5 text-[#fde68a]" />
            <strong className="text-[#fde68a]">{weapon.name}</strong> · PV{' '}
            <strong className="text-[#5eead4]">{weapon.pv}</strong> · {weapon.diceCount}d
            {weapon.diceSides}
          </div>
        </div>

        {/* Bottom Dock: Active Effects (Left) + Ability Cards (56px) */}
        <div className="h-[56px] px-3 py-1.5 flex items-center gap-2.5 overflow-hidden">
          <div className="w-[245px] shrink-0 h-full bg-[#071216] border border-[#1d3f49] px-2.5 py-1 flex flex-col justify-center overflow-hidden">
            <div className="text-[10px] uppercase tracking-[0.14em] text-[#7fa4ad] font-bold">
              Active Effects
            </div>
            <div className="flex items-center gap-1.5 truncate text-xs mt-0.5">
              {game.isLost && (
                <span className="px-1.5 bg-[#3b1c0e] border border-[#f59e0b] text-[#fde68a] font-bold">
                  LOST ({game.lostTurns}t)
                </span>
              )}
              {p.bleedTurns > 0 && (
                <span className="px-1.5 bg-[#3b1215] border border-[#ef4444] text-[#fca5a5] font-bold">
                  BLEED {p.bleedTurns}t
                </span>
              )}
              {severedParts.length > 0 && (
                <span className="px-1.5 bg-[#2e1014] border border-[#f87171] text-[#fecaca]">
                  LIMB -{severedParts.length}
                </span>
              )}
              {p.sprintTurns > 0 && (
                <span className="px-1.5 bg-[#0f2f36] border border-[#5eead4] text-[#99f6e4] font-bold">
                  SPRINT {p.sprintTurns}t
                </span>
              )}
              {p.salveTurns > 0 && (
                <span className="px-1.5 bg-[#0f2e1c] border border-[#4ade80] text-[#bbf7d0] font-bold">
                  SALVE {p.salveTurns}t
                </span>
              )}
              {p.shadeTurns > 0 && (
                <span className="px-1.5 bg-[#201638] border border-[#a78bfa] text-[#ddd6fe] font-bold">
                  PHASE {p.shadeTurns}t
                </span>
              )}
              {!game.isLost && p.bleedTurns === 0 && severedParts.length === 0 && p.sprintTurns === 0 && p.salveTurns === 0 && p.shadeTurns === 0 && (
                <span className="text-[#b7d0d6] truncate">
                  {passiveBadges.length > 0 ? passiveBadges.join(' · ') : 'Healthy'}
                </span>
              )}
            </div>
          </div>

          <div className="flex-1 min-w-0 h-full flex items-center gap-2 overflow-hidden">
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
                  className={`h-full min-w-[185px] px-2.5 border flex items-center gap-2.5 text-left transition-colors ${
                    isActive
                      ? 'bg-[#1c2b3a] border-[#d8b4fe] text-white'
                      : ready
                        ? 'bg-[#0e2228] hover:bg-[#163640] border-[#2d6270] text-[#e4f1f3] cursor-pointer'
                        : 'bg-[#081418] border-[#18333b] text-[#4d6e75] cursor-not-allowed'
                  }`}
                >
                  {renderAbilityIcon(ab.id)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="truncate">{def.name}</span>
                      <span className="text-[10px] px-1 bg-[#071216] border border-[#2a5660] text-[#fde047] ml-1.5">
                        {idx + 1}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#92b8c2]">
                      {ab.cooldownLeft > 0
                        ? `Cooldown: ${ab.cooldownLeft}t`
                        : ab.maxCharges > 0
                          ? `Charges: ${ab.charges}/${ab.maxCharges}`
                          : 'Ready'}
                    </div>
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              disabled={!getPlayerMissileWeapon(p) || p.ammo <= 0}
              onClick={beginMissileTargeting}
              className={`h-full min-w-[155px] px-2.5 border flex items-center gap-2 text-left transition-colors ${
                targetingMissile
                  ? 'bg-[#36161a] border-[#f87171] text-white'
                  : getPlayerMissileWeapon(p) && p.ammo > 0
                    ? 'bg-[#0e2228] hover:bg-[#173640] border-[#2d6270] text-[#e4f1f3] cursor-pointer'
                    : 'bg-[#081418] border-[#18333b] text-[#4d6e75] cursor-not-allowed'
              }`}
            >
              <Crosshair className="w-4 h-4 text-[#f87171] shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="truncate">{getPlayerMissileWeapon(p)?.name || 'No Missile'}</span>
                  <span className="text-[10px] px-1 bg-[#071216] border border-[#2a5660] text-[#f87171] ml-1.5">
                    X
                  </span>
                </div>
                <div className="text-[11px] text-[#92b8c2]">Ammo: {p.ammo}</div>
              </div>
            </button>

            <button
              type="button"
              disabled={p.sprintCooldown > 0 && p.sprintTurns === 0}
              onClick={() => applyUpdate((prev) => performToggleSprint(prev))}
              className={`h-full min-w-[132px] px-2.5 border flex items-center gap-2 text-left transition-colors ${
                p.sprintTurns > 0
                  ? 'bg-[#12383e] border-[#5eead4] text-[#ccfbf1]'
                  : p.sprintCooldown === 0
                    ? 'bg-[#0e2228] hover:bg-[#173640] border-[#2d6270] text-[#e4f1f3] cursor-pointer'
                    : 'bg-[#081418] border-[#18333b] text-[#4d6e75] cursor-not-allowed'
              }`}
            >
              <FastForward className="w-4 h-4 text-[#5eead4] shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>Sprint</span>
                  <span className="text-[10px] px-1 bg-[#071216] border border-[#2a5660] text-[#5eead4] ml-1.5">
                    P
                  </span>
                </div>
                <div className="text-[11px] text-[#92b8c2]">
                  {p.sprintTurns > 0 ? `On (${p.sprintTurns}t)` : p.sprintCooldown > 0 ? `CD ${p.sprintCooldown}t` : 'Ready'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => applyUpdate((prev) => performWait(prev))}
              className="h-full min-w-[130px] px-2.5 bg-[#0c1d22] hover:bg-[#15313a] border border-[#224752] flex items-center gap-2 text-left cursor-pointer"
            >
              <Hourglass className="w-4 h-4 text-[#9ab7be] shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs font-bold text-[#e4f1f3]">
                  <span>Wait</span>
                  <span className="text-[10px] px-1 bg-[#071216] border border-[#2a5660] text-[#9ab7be]">
                    SPC
                  </span>
                </div>
                <div className="text-[11px] text-[#7fa4ad]">Pass 1 turn</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => applyUpdate((prev) => performPickup(prev))}
              className="h-full min-w-[140px] px-2.5 bg-[#0c1d22] hover:bg-[#15313a] border border-[#224752] flex items-center gap-2 text-left cursor-pointer"
            >
              <Hand className="w-4 h-4 text-[#4ade80] shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs font-bold text-[#4ade80]">
                  <span>Get / Scoop</span>
                  <span className="text-[10px] px-1 bg-[#071216] border border-[#2a5660] text-[#4ade80]">
                    G
                  </span>
                </div>
                <div className="text-[11px] text-[#7fa4ad]">Loot or water</div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CavernsOfTobScreen;
