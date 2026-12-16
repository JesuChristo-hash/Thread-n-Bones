import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChiptuneAudio, playSound } from '../audio/ChiptuneAudio';
import {
  BUILDING_DEFS,
  BUILDING_GUIDE,
  BUILDING_ORDER,
  collectAllRtsAssetPaths,
  COMMAND_ICONS,
  FACTION_GUIDE,
  FACTION_META,
  FACTION_ROSTER,
  getBuildingPrereqChain,
  RTS_RULES,
  SIGIL_DEFS,
  SIGIL_ORDER,
  TECH_TREE_TIERS,
  UNIT_DEFS,
  UNIT_GUIDE,
} from '../data/rtsData';
import {
  canBuildStructure,
  cancelBuildingJob,
  cancelUnitJob,
  canPlaceBuilding,
  canResearchSigil,
  canTrainUnit,
  createInitialRtsState,
  fireSuperweapon,
  issueAttackBuilding,
  issueAttackUnit,
  issueHarvestOrder,
  issueSacrificeOrder,
  issueUnitHold,
  issueUnitMove,
  placeReadyBuilding,
  sellBuilding,
  setPrimaryBarracks,
  startBuildingJob,
  startSigilJob,
  startUnitJob,
  stepRts,
  toggleRepairBuilding,
} from '../utils/rtsEngine';
import {
  BuildingInstance,
  BuildingKind,
  FactionId,
  FOG_EXPLORED,
  FOG_SHROUD,
  FOG_VISIBLE,
  ResourceNode,
  RTS_FIXED_DT,
  RTS_MAP_COLS,
  RTS_MAP_ROWS,
  RTS_TILE_SIZE,
  RtsSfxEvent,
  RtsState,
  SigilUpgradeId,
  TERRAIN_BLOOD_POOL,
  TERRAIN_GROUND,
  TERRAIN_ROCK,
  TERRAIN_WATER,
  UnitInstance,
} from '../utils/rtsTypes';

interface OccultRtsScreenProps {
  onExit: () => void;
}

type SidebarTab = 'buildings' | 'units' | 'sigils';
type ManualTab = 'rules' | 'factions' | 'tech' | 'controls';

type SidebarHover =
  | { kind: 'building'; id: BuildingKind }
  | { kind: 'unit'; id: string }
  | { kind: 'sigil'; id: SigilUpgradeId }
  | { kind: 'superweapon' }
  | null;

interface OrderPing {
  x: number;
  y: number;
  color: string;
  label: string;
  age: number;
  duration: number;
}

interface AlertToast {
  id: number;
  text: string;
  tone: 'info' | 'warn' | 'danger';
  wx?: number;
  wy?: number;
  placeKind?: BuildingKind;
  expiresAt: number;
}

interface PlacementCheck {
  valid: boolean;
  reason: string;
  tiles: boolean[][];
}

const BASE = import.meta.env.BASE_URL;
const WORLD_W = RTS_MAP_COLS * RTS_TILE_SIZE;
const WORLD_H = RTS_MAP_ROWS * RTS_TILE_SIZE;
const MINI_W = 224;
const MINI_H = 160;

const FACTION_PREVIEW_ART: Record<FactionId, string> = {
  beasts: 'cardart/grizzly.png',
  undead: 'cardart/redbehemoth.png',
  hive: 'cardart/ouroboros.png',
};

function assetUrl(rel: string): string {
  return `${BASE}assets/${rel}`;
}

function tileHash(x: number, y: number): number {
  let n = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatUnitOrder(u: UnitInstance): string {
  switch (u.order.kind) {
    case 'move':
      return 'Moving';
    case 'attack_move':
      return 'Attack-Moving';
    case 'attack_unit':
      return 'Engaging';
    case 'attack_building':
      return 'Sieging';
    case 'hold':
      return 'Holding';
    case 'harvest':
      return 'Harvesting';
    case 'return_cargo':
      return 'Hauling Bones';
    case 'sacrifice':
      return 'To Sacrifice Pit';
    default:
      return 'Idle';
  }
}

function inspectPlacement(
  st: RtsState,
  kind: BuildingKind,
  tileX: number,
  tileY: number
): PlacementCheck {
  const def = BUILDING_DEFS[kind];
  const tiles: boolean[][] = [];
  let outOfBounds = false;
  let terrainBlocked = false;
  let resourceBlocked = false;
  let unitBlocked = false;

  for (let dy = 0; dy < def.footprintH; dy++) {
    const row: boolean[] = [];
    for (let dx = 0; dx < def.footprintW; dx++) {
      const tx = tileX + dx;
      const ty = tileY + dy;
      let ok = true;
      if (tx < 1 || ty < 1 || tx >= st.mapCols - 1 || ty >= st.mapRows - 1) {
        ok = false;
        outOfBounds = true;
      } else {
        const idx = ty * st.mapCols + tx;
        if (st.blocked[idx] !== 0 || st.terrain[idx] !== TERRAIN_GROUND) {
          ok = false;
          terrainBlocked = true;
        }
        const minX = tx * RTS_TILE_SIZE;
        const maxX = (tx + 1) * RTS_TILE_SIZE;
        const minY = ty * RTS_TILE_SIZE;
        const maxY = (ty + 1) * RTS_TILE_SIZE;
        if (
          ok &&
          st.resources.some(
            (r) => r.x >= minX - 8 && r.x <= maxX + 8 && r.y >= minY - 8 && r.y <= maxY + 8
          )
        ) {
          ok = false;
          resourceBlocked = true;
        }
        if (
          ok &&
          st.units.some(
            (u) =>
              !UNIT_DEFS[u.defId]?.isAir &&
              u.x >= minX - 4 &&
              u.x <= maxX + 4 &&
              u.y >= minY - 4 &&
              u.y <= maxY + 4
          )
        ) {
          ok = false;
          unitBlocked = true;
        }
      }
      row.push(ok);
    }
    tiles.push(row);
  }

  const maxRadius = FACTION_META[st.teams.player.faction].buildRadiusTiles;
  const cx = tileX + def.footprintW * 0.5;
  const cy = tileY + def.footprintH * 0.5;
  let nearFriendly = false;
  for (const b of st.buildings) {
    if (b.team !== 'player') continue;
    if (b.kind === 'wall' && kind !== 'wall') continue;
    if (Math.hypot(cx - (b.tileX + b.w * 0.5), cy - (b.tileY + b.h * 0.5)) <= maxRadius) {
      nearFriendly = true;
      break;
    }
  }

  const engineValid = canPlaceBuilding(st, 'player', kind, tileX, tileY);
  let reason = 'Left-click to place ? Right-click to cancel';
  if (!engineValid) {
    if (outOfBounds) reason = 'Too close to map edge';
    else if (!nearFriendly) reason = 'Outside friendly build radius';
    else if (terrainBlocked) reason = 'Blocked by terrain or structure';
    else if (resourceBlocked) reason = 'Cannot build over resource node';
    else if (unitBlocked) reason = 'Move ground units out of footprint';
    else reason = 'Invalid placement tile';
  }
  return { valid: engineValid, reason, tiles };
}

function getPoolController(st: RtsState, r: ResourceNode): 'player' | 'enemy' | 'contested' | 'neutral' {
  const pNear =
    st.units.some((u) => u.team === 'player' && Math.hypot(u.x - r.x, u.y - r.y) <= 145) ||
    st.buildings.some((b) => b.team === 'player' && Math.hypot(b.x - r.x, b.y - r.y) <= 155);
  const eNear =
    st.units.some((u) => u.team === 'enemy' && Math.hypot(u.x - r.x, u.y - r.y) <= 145) ||
    st.buildings.some((b) => b.team === 'enemy' && Math.hypot(b.x - r.x, b.y - r.y) <= 155);
  if (pNear && eNear) return 'contested';
  if (pNear) return 'player';
  if (eNear) return 'enemy';
  return 'neutral';
}

function FieldManualContent({
  tab,
  setTab,
  st,
}: {
  tab: ManualTab;
  setTab: (t: ManualTab) => void;
  st: RtsState | null;
}) {
  const hasBld = (kind: BuildingKind) =>
    Boolean(st && st.buildings.some((b) => b.team === 'player' && b.kind === kind && b.hp > 0));
  const factions: FactionId[] = ['beasts', 'undead', 'hive'];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 border border-[#4a2f25] text-[11px] font-mono uppercase">
        {(['rules', 'factions', 'tech', 'controls'] as ManualTab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`py-1.5 border-r last:border-r-0 border-[#3a241d] cursor-pointer ${
              tab === t
                ? 'bg-red-950/70 text-amber-200 font-bold'
                : 'bg-black/40 text-stone-400 hover:text-stone-200'
            }`}
          >
            {t === 'rules' ? 'How to Play' : t === 'factions' ? 'Factions' : t === 'tech' ? 'Tech Tiers' : 'Controls'}
          </button>
        ))}
      </div>

      {tab === 'rules' && (
        <div className="space-y-3 max-h-[370px] overflow-y-auto pr-1">
          {RTS_RULES.map((sec) => (
            <div key={sec.heading} className="bg-black/45 border border-stone-800 p-3">
              <div className="text-xs font-serif uppercase tracking-widest text-amber-300 mb-1.5">
                {sec.heading}
              </div>
              <ul className="space-y-1 text-[11px] font-mono text-stone-300 leading-relaxed list-disc pl-4">
                {sec.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {tab === 'factions' && (
        <div className="space-y-2.5 max-h-[370px] overflow-y-auto pr-1">
          {factions.map((fid) => {
            const meta = FACTION_META[fid];
            const guide = FACTION_GUIDE[fid];
            const isYours = st?.teams.player.faction === fid;
            return (
              <div
                key={fid}
                className={`p-3 border font-mono ${
                  isYours
                    ? 'border-red-500/80 bg-red-950/20'
                    : 'border-stone-800 bg-black/45'
                }`}
              >
                <div className="flex items-start gap-3">
                  <img
                    src={assetUrl(FACTION_PREVIEW_ART[fid])}
                    alt={meta.name}
                    className="w-11 h-11 object-contain [image-rendering:pixelated] bg-black/60 p-1 border border-stone-800 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-sm font-serif uppercase tracking-widest text-stone-100">
                        {meta.name}
                        {isYours && (
                          <span className="ml-2 text-[9px] font-mono px-1.5 py-0.5 bg-red-900/70 border border-red-500 text-amber-200">
                            YOUR LINEAGE
                          </span>
                        )}
                      </span>
                      <span className="text-[10px] text-amber-300">
                        Build Radius: {meta.buildRadiusTiles} tiles
                      </span>
                    </div>
                    <div className="text-[11px] text-red-300 font-bold mt-0.5">{guide.specialty}</div>
                    <div className="text-[11px] text-stone-300 mt-0.5">{guide.passive}</div>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2.5 text-[10px]">
                  <div className="bg-black/40 border border-stone-800/80 p-2">
                    <div className="text-emerald-400 uppercase font-bold mb-1">Strengths</div>
                    <ul className="space-y-0.5 text-stone-300 list-disc pl-3.5">
                      {guide.strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-black/40 border border-stone-800/80 p-2">
                    <div className="text-amber-400 uppercase font-bold mb-1">Watch Out For</div>
                    <ul className="space-y-0.5 text-stone-300 list-disc pl-3.5">
                      {guide.weaknesses.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="mt-2 text-[10px] text-stone-300 space-y-1">
                  <div>
                    <span className="text-amber-300 font-bold">Key Units:</span> {guide.keyUnits}
                  </div>
                  <div>
                    <span className="text-red-300 font-bold">Tier 3 Rite ? {meta.superweaponName}:</span>{' '}
                    {meta.superweaponDesc}
                  </div>
                  <div>
                    <span className="text-emerald-300 font-bold">Gameplan:</span> {guide.gameplan}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'tech' && (
        <div className="space-y-2 max-h-[370px] overflow-y-auto pr-1">
          {TECH_TREE_TIERS.map((step) => {
            const built = hasBld(step.building);
            const def = BUILDING_DEFS[step.building];
            return (
              <div
                key={step.building}
                className={`flex items-start gap-3 p-2.5 border ${
                  built
                    ? 'border-emerald-600/80 bg-emerald-950/20'
                    : 'border-stone-800 bg-black/45'
                }`}
              >
                <img
                  src={assetUrl(def.assetByFaction[st?.teams.player.faction || 'beasts'])}
                  alt=""
                  className="w-10 h-10 object-contain [image-rendering:pixelated] bg-black/60 p-1 border border-stone-800 shrink-0"
                />
                <div className="min-w-0 flex-1 font-mono">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-stone-100">{step.title}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 border ${
                        built
                          ? 'border-emerald-500 text-emerald-300 bg-emerald-950/60'
                          : 'border-stone-700 text-stone-400'
                      }`}
                    >
                      {built ? 'BUILT' : def.cost > 0 ? `${def.cost} Bones` : 'START'}
                    </span>
                  </div>
                  <div className="text-[10px] text-amber-300/90 mt-0.5">{step.requiresText}</div>
                  <div className="text-[11px] text-stone-300 mt-1 leading-snug">
                    <span className="text-stone-400">Unlocks:</span> {step.unlocksSummary}
                  </div>
                </div>
              </div>
            );
          })}
          <div className="p-2.5 border border-stone-800 bg-black/45 font-mono text-[11px] text-stone-300">
            <span className="text-amber-300 font-bold">Sigil Upgrades:</span> Etched in the{' '}
            <span className="text-stone-100">Sigils</span> sidebar tab.{' '}
            <span className="text-stone-100">Touch of Death</span> &amp;{' '}
            <span className="text-stone-100">Sharp Quills</span> require a{' '}
            <span className="text-amber-200">Bone Anvil</span>;{' '}
            <span className="text-stone-100">Unkillable</span> &amp;{' '}
            <span className="text-stone-100">Airborne</span> require an{' '}
            <span className="text-amber-200">Occult Loom</span>.
          </div>
        </div>
      )}

      {tab === 'controls' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono max-h-[370px] overflow-y-auto pr-1">
          {[
            ['Left-Click / Drag', 'Select unit, structure, or box-select squad'],
            ['Double-Click Unit', 'Select all visible units of that same type'],
            ['Right-Click Map/Foe', 'Smart Move, Attack, Harvest, or Sacrifice at Pit'],
            ['Right-Click (Building)', 'Move Rally Flag for selected War Camp / Altar'],
            ['A + Left-Click', 'Attack-Move (engage enemies along the route)'],
            ['H / X', 'Hold Position / March selected to Sacrifice Pit'],
            ['Ctrl+1?5 / 1?5', 'Assign / Recall control groups (double-tap centers)'],
            ['WASD / Arrows / Mid-Drag', 'Pan camera (Edge Scroll can be toggled in Menu)'],
            ['Space / F1 / Esc', 'Center Altar / Field Manual / Cancel or Pause'],
            ['Right-Click Cameo', 'Cancel active queue & refund paid Bones'],
          ].map(([k, v]) => (
            <div key={k} className="bg-black/45 border border-stone-800 p-2">
              <div className="text-amber-300 font-bold">{k}</div>
              <div className="text-stone-300 mt-0.5 leading-snug">{v}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function OccultRtsScreen({ onExit }: OccultRtsScreenProps) {
  const [phase, setPhase] = useState<'setup' | 'playing'>('setup');
  const [setupView, setSetupView] = useState<'factions' | 'manual'>('factions');
  const [manualTab, setManualTab] = useState<ManualTab>('rules');
  const [playerFaction, setPlayerFaction] = useState<FactionId>('beasts');
  const [enemyFaction, setEnemyFaction] = useState<FactionId>('undead');
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('buildings');
  const [sidebarHover, setSidebarHover] = useState<SidebarHover>(null);
  const [showPauseOverlay, setShowPauseOverlay] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [edgeScrollEnabled, setEdgeScrollEnabled] = useState(true);
  const [alerts, setAlerts] = useState<AlertToast[]>([]);
  const [, setHudPulse] = useState(0);

  const stateRef = useRef<RtsState | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const miniRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef(new Map<string, HTMLImageElement>());
  const keysRef = useRef<Set<string>>(new Set());
  const mouseWorldRef = useRef<{ x: number; y: number }>({ x: 300, y: 1200 });
  const mouseScreenRef = useRef<{ x: number; y: number; inside: boolean }>({ x: 0, y: 0, inside: false });
  const edgeScrollRef = useRef(true);
  const edgeDwellRef = useRef(0);
  const dragRef = useRef<{ active: boolean; sx: number; sy: number; cx: number; cy: number }>({
    active: false,
    sx: 0,
    sy: 0,
    cx: 0,
    cy: 0,
  });
  const panDragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });
  const miniDragRef = useRef(false);
  const selectedBuildingIdRef = useRef<string | null>(null);
  const lastClickRef = useRef<{ time: number; unitId: string | null }>({ time: 0, unitId: null });
  const lastGroupTapRef = useRef<{ group: number; time: number }>({ group: -1, time: 0 });
  const sfxThrottleRef = useRef<Record<string, number>>({});
  const orderPingsRef = useRef<OrderPing[]>([]);
  const alertSeqRef = useRef(1);
  const lastAltarHpRef = useRef<number>(1500);
  const lastAltarAlertAtRef = useRef<number>(0);
  const lastSwReadyRef = useRef<boolean>(false);
  const manualAutoPausedRef = useRef<boolean>(false);

  useEffect(() => {
    const map = imagesRef.current;
    for (const rel of collectAllRtsAssetPaths()) {
      if (map.has(rel)) continue;
      const img = new Image();
      img.src = assetUrl(rel);
      map.set(rel, img);
    }
  }, []);

  const toggleManualModal = useCallback((force?: boolean) => {
    setShowManualModal((prev) => {
      const next = force !== undefined ? force : !prev;
      const st = stateRef.current;
      if (st && !st.winner) {
        if (next && !st.paused) {
          st.paused = true;
          manualAutoPausedRef.current = true;
        } else if (!next && manualAutoPausedRef.current) {
          st.paused = false;
          manualAutoPausedRef.current = false;
        }
      }
      return next;
    });
  }, []);

  const pushAlert = useCallback(
    (
      text: string,
      tone: 'info' | 'warn' | 'danger' = 'info',
      opts?: { wx?: number; wy?: number; placeKind?: BuildingKind; ttlMs?: number }
    ) => {
      const id = alertSeqRef.current++;
      const now = performance.now();
      const ttl = opts?.ttlMs ?? 4500;
      setAlerts((prev) => [
        ...prev.filter((a) => a.expiresAt > now).slice(-3),
        {
          id,
          text,
          tone,
          wx: opts?.wx,
          wy: opts?.wy,
          placeKind: opts?.placeKind,
          expiresAt: now + ttl,
        },
      ]);
    },
    []
  );

  const emitPing = useCallback((x: number, y: number, color: string, label: string) => {
    orderPingsRef.current.push({ x, y, color, label, age: 0, duration: 0.65 });
  }, []);

  const playRtsSfx = useCallback((ev: RtsSfxEvent) => {
    const now = performance.now();
    if (ev === 'attack' || ev === 'death') {
      const last = sfxThrottleRef.current[ev] || 0;
      if (now - last < 140) return;
      sfxThrottleRef.current[ev] = now;
    }
    try {
      switch (ev) {
        case 'select':
          ChiptuneAudio.playWoodTick?.(1.18);
          break;
        case 'order':
          ChiptuneAudio.playWoodTick?.(0.86);
          break;
        case 'attack':
          ChiptuneAudio.playEnemyHit?.(false);
          break;
        case 'crush':
          ChiptuneAudio.playHeadshotHit?.(true);
          break;
        case 'sacrifice':
          ChiptuneAudio.playNachtPowerUp?.('INSTA_KILL');
          break;
        case 'build_ready':
        case 'sell':
          ChiptuneAudio.playNachtPurchase?.();
          break;
        case 'build_place':
          ChiptuneAudio.playBulkheadClunk?.();
          break;
        case 'low_power':
          ChiptuneAudio.playNachtDenied?.();
          break;
        case 'superweapon':
          ChiptuneAudio.playNachtNuke?.();
          break;
        case 'death':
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

  const centerCameraOn = useCallback((wx: number, wy: number) => {
    const st = stateRef.current;
    const canvas = canvasRef.current;
    if (!st || !canvas) return;
    st.camera.x = Math.max(0, Math.min(WORLD_W - canvas.width, wx - canvas.width * 0.5));
    st.camera.y = Math.max(0, Math.min(WORLD_H - canvas.height, wy - canvas.height * 0.5));
  }, []);

  const startSkirmish = useCallback(
    (pf: FactionId, ef: FactionId) => {
      try {
        playSound('bone');
      } catch {}
      const fresh = createInitialRtsState(pf, ef);
      stateRef.current = fresh;
      selectedBuildingIdRef.current = null;
      orderPingsRef.current = [];
      lastAltarHpRef.current = BUILDING_DEFS.altar.maxHp;
      lastAltarAlertAtRef.current = 0;
      lastSwReadyRef.current = false;
      manualAutoPausedRef.current = false;
      edgeDwellRef.current = 0;
      setAlerts([]);
      setShowPauseOverlay(false);
      setShowManualModal(false);
      setSidebarTab('buildings');
      setSidebarHover(null);
      setPhase('playing');
      setHudPulse((n) => n + 1);
      requestAnimationFrame(() => {
        const altar = fresh.buildings.find((b) => b.team === 'player' && b.kind === 'altar');
        if (altar) centerCameraOn(altar.x + 120, altar.y - 80);
      });
    },
    [centerCameraOn]
  );

  useEffect(() => {
    if (phase !== 'playing') return;
    const wrap = canvasWrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const syncSize = () => {
      const w = Math.max(320, Math.floor(wrap.clientWidth));
      const h = Math.max(240, Math.floor(wrap.clientHeight));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [phase]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const st = stateRef.current;
      if (!st) return;
      const k = e.key.toLowerCase();
      keysRef.current.add(k);

      if (e.key === 'F1') {
        e.preventDefault();
        toggleManualModal();
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (showManualModal) {
          toggleManualModal(false);
          return;
        }
        if (st.placementKind || st.activeTool !== 'normal') {
          st.placementKind = null;
          st.activeTool = 'normal';
          setHudPulse((n) => n + 1);
          return;
        }
        st.paused = !st.paused;
        setShowPauseOverlay(st.paused);
        setHudPulse((n) => n + 1);
        return;
      }

      if (st.paused || st.winner) return;

      if (k === 'a' && !e.ctrlKey && !e.metaKey) {
        const hasSel = st.units.some((u) => u.team === 'player' && u.selected);
        if (hasSel) {
          st.activeTool = st.activeTool === 'attack_move' ? 'normal' : 'attack_move';
          st.placementKind = null;
          setHudPulse((n) => n + 1);
        }
      } else if (k === 'h') {
        const sel = st.units.filter((u) => u.team === 'player' && u.selected);
        if (sel.length > 0) {
          issueUnitHold(sel);
          playRtsSfx('order');
          setHudPulse((n) => n + 1);
        }
      } else if (k === 'x') {
        const sel = st.units.filter((u) => u.team === 'player' && u.selected);
        const pit = st.buildings.find((b) => b.team === 'player' && b.kind === 'blood_altar');
        if (sel.length > 0 && pit) {
          issueSacrificeOrder(st, sel, pit.id);
          emitPing(pit.x, pit.y, '#ef4444', 'SACRIFICE');
          playRtsSfx('order');
        }
      } else if (e.code === 'Space') {
        e.preventDefault();
        const altar = st.buildings.find((b) => b.team === 'player' && b.kind === 'altar');
        if (altar) centerCameraOn(altar.x, altar.y);
      } else if (['1', '2', '3', '4', '5'].includes(k)) {
        const grp = Number(k);
        if (e.ctrlKey) {
          e.preventDefault();
          for (const u of st.units) {
            if (u.team !== 'player') continue;
            if (u.selected) u.controlGroup = grp;
            else if (u.controlGroup === grp) u.controlGroup = null;
          }
          playRtsSfx('select');
          setHudPulse((n) => n + 1);
        } else {
          const members = st.units.filter((u) => u.team === 'player' && u.controlGroup === grp);
          if (members.length > 0) {
            for (const u of st.units) u.selected = u.team === 'player' && u.controlGroup === grp;
            selectedBuildingIdRef.current = null;
            const now = performance.now();
            if (lastGroupTapRef.current.group === grp && now - lastGroupTapRef.current.time < 350) {
              const cx = members.reduce((a, u) => a + u.x, 0) / members.length;
              const cy = members.reduce((a, u) => a + u.y, 0) / members.length;
              centerCameraOn(cx, cy);
            }
            lastGroupTapRef.current = { group: grp, time: now };
            playRtsSfx('select');
            setHudPulse((n) => n + 1);
          }
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [phase, showManualModal, centerCameraOn, emitPing, playRtsSfx, toggleManualModal]);

  useEffect(() => {
    if (phase !== 'playing') return;
    let rafId = 0;
    let lastTime = performance.now();
    let acc = 0;
    let hudTimer = 0;

    const getImg = (rel: string): HTMLImageElement | null => {
      const img = imagesRef.current.get(rel);
      if (img && img.complete && img.naturalWidth > 0) return img;
      return null;
    };

    const drawWorld = (st: RtsState, canvas: HTMLCanvasElement) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      const cw = canvas.width;
      const ch = canvas.height;
      const camX = Math.floor(st.camera.x);
      const camY = Math.floor(st.camera.y);
      const mwx = mouseWorldRef.current.x;
      const mwy = mouseWorldRef.current.y;
      const mInside = mouseScreenRef.current.inside;
      const hasSelUnits = st.units.some((u) => u.team === 'player' && u.selected);

      ctx.fillStyle = '#090707';
      ctx.fillRect(0, 0, cw, ch);

      const startCol = Math.max(0, Math.floor(camX / RTS_TILE_SIZE));
      const endCol = Math.min(RTS_MAP_COLS - 1, Math.ceil((camX + cw) / RTS_TILE_SIZE));
      const startRow = Math.max(0, Math.floor(camY / RTS_TILE_SIZE));
      const endRow = Math.min(RTS_MAP_ROWS - 1, Math.ceil((camY + ch) / RTS_TILE_SIZE));

      for (let ty = startRow; ty <= endRow; ty++) {
        for (let tx = startCol; tx <= endCol; tx++) {
          const idx = ty * RTS_MAP_COLS + tx;
          const fogVal = st.fog[idx];
          const sx = tx * RTS_TILE_SIZE - camX;
          const sy = ty * RTS_TILE_SIZE - camY;
          if (fogVal === FOG_SHROUD) {
            ctx.fillStyle = '#070505';
            ctx.fillRect(sx, sy, RTS_TILE_SIZE, RTS_TILE_SIZE);
            continue;
          }

          const t = st.terrain[idx];
          const h = tileHash(tx, ty);
          if (t === TERRAIN_WATER) {
            ctx.fillStyle = h > 0.5 ? '#0f2230' : '#0c1c28';
            ctx.fillRect(sx, sy, RTS_TILE_SIZE, RTS_TILE_SIZE);
            const wave = Math.sin(st.elapsed * 2.2 + tx * 0.7 + ty) * 3;
            ctx.fillStyle = 'rgba(125, 211, 252, 0.14)';
            ctx.fillRect(sx + 5 + wave, sy + 14, 14, 2);
          } else if (t === TERRAIN_ROCK) {
            ctx.fillStyle = '#1f1a18';
            ctx.fillRect(sx, sy, RTS_TILE_SIZE, RTS_TILE_SIZE);
            ctx.fillStyle = '#2d2623';
            ctx.fillRect(sx + 3, sy + 3, RTS_TILE_SIZE - 8, RTS_TILE_SIZE - 10);
            ctx.fillStyle = '#13100f';
            ctx.fillRect(sx + 2, sy + RTS_TILE_SIZE - 6, RTS_TILE_SIZE - 4, 4);
          } else if (t === TERRAIN_BLOOD_POOL) {
            ctx.fillStyle = '#231413';
            ctx.fillRect(sx, sy, RTS_TILE_SIZE, RTS_TILE_SIZE);
          } else {
            ctx.fillStyle = h > 0.65 ? '#1b1714' : h > 0.3 ? '#171311' : '#14110f';
            ctx.fillRect(sx, sy, RTS_TILE_SIZE, RTS_TILE_SIZE);
            if (h > 0.88) {
              ctx.fillStyle = 'rgba(255, 224, 190, 0.04)';
              ctx.fillRect(sx + 10, sy + 12, 4, 4);
            }
          }
          ctx.strokeStyle = 'rgba(255,255,255,0.028)';
          ctx.strokeRect(sx + 0.5, sy + 0.5, RTS_TILE_SIZE, RTS_TILE_SIZE);
        }
      }

      let hoverInfo: { title: string; detail: string; accent: string } | null = null;
      let hoveredUnitId: string | null = null;
      let hoveredBldId: string | null = null;
      let hoveredResId: string | null = null;

      if (mInside && !st.placementKind && !dragRef.current.active) {
        const hu = st.units.find((u) => {
          const tx = Math.max(0, Math.min(RTS_MAP_COLS - 1, Math.floor(u.x / RTS_TILE_SIZE)));
          const ty = Math.max(0, Math.min(RTS_MAP_ROWS - 1, Math.floor(u.y / RTS_TILE_SIZE)));
          if (u.team === 'enemy' && st.fog[ty * RTS_MAP_COLS + tx] !== FOG_VISIBLE) return false;
          return Math.hypot(u.x - mwx, u.y - mwy) <= (UNIT_DEFS[u.defId]?.radius || 12) + 10;
        });
        if (hu) {
          hoveredUnitId = hu.id;
          const d = UNIT_DEFS[hu.defId];
          const g = UNIT_GUIDE[hu.defId];
          hoverInfo = {
            title: `${hu.team === 'enemy' ? 'Enemy ' : ''}${d.name} ? ${g?.roleTag || d.role}`,
            detail: `HP ${Math.ceil(hu.hp)}/${hu.maxHp} ? DMG ${d.damage}${d.canCrush ? ' ? Tramples Infantry' : ''}${
              hu.team === 'player' ? ` ? ${formatUnitOrder(hu)}` : ''
            }`,
            accent: hu.team === 'player' ? '#f87171' : '#c084fc',
          };
        } else {
          const hb = st.buildings.find((b) => {
            if (b.team === 'enemy' && st.fog[b.tileY * RTS_MAP_COLS + b.tileX] === FOG_SHROUD) return false;
            return (
              mwx >= b.tileX * RTS_TILE_SIZE &&
              mwx <= (b.tileX + b.w) * RTS_TILE_SIZE &&
              mwy >= b.tileY * RTS_TILE_SIZE &&
              mwy <= (b.tileY + b.h) * RTS_TILE_SIZE
            );
          });
          if (hb) {
            hoveredBldId = hb.id;
            const d = BUILDING_DEFS[hb.kind];
            const g = BUILDING_GUIDE[hb.kind];
            const pitHint =
              hb.team === 'player' && hb.kind === 'blood_altar' && hasSelUnits
                ? ' ? R-Click: Sacrifice for Overcharge'
                : '';
            const pwrText =
              d.powerDelta !== 0 ? ` ? Power ${d.powerDelta > 0 ? '+' : ''}${d.powerDelta}` : '';
            hoverInfo = {
              title: `${hb.team === 'enemy' ? 'Enemy ' : ''}${d.name} ? ${g.roleTag}`,
              detail: `HP ${Math.ceil(hb.hp)}/${hb.maxHp}${pwrText}${pitHint}`,
              accent: hb.team === 'player' ? '#f87171' : '#c084fc',
            };
          } else {
            const hr = st.resources.find((r) => {
              if (st.fog[r.tileY * RTS_MAP_COLS + r.tileX] === FOG_SHROUD) return false;
              return Math.hypot(r.x - mwx, r.y - mwy) <= (r.kind === 'blood_pool' ? 30 : 22);
            });
            if (hr) {
              hoveredResId = hr.id;
              if (hr.kind === 'blood_pool') {
                const ctrl = getPoolController(st, hr);
                hoverInfo = {
                  title: 'Blood Pool (+22 Blood Power)',
                  detail:
                    ctrl === 'player'
                      ? 'Controlled by you ? boosts Blood Power grid'
                      : ctrl === 'enemy'
                        ? 'Held by enemy ? park units nearby to seize'
                        : ctrl === 'contested'
                          ? 'Contested ? clear enemies to claim'
                          : 'Neutral ? park units nearby to claim +22 Power',
                  accent: '#ef4444',
                };
              } else {
                hoverInfo = {
                  title:
                    hr.kind === 'corpse'
                      ? 'Fresh Corpse (Fast-Harvest Bones)'
                      : hr.kind === 'timber'
                        ? 'Felled Timber (Bones)'
                        : 'Bone Pile (Primary Resource)',
                  detail: `${Math.ceil(hr.amount)} Bones remaining`,
                  accent: hr.kind === 'corpse' ? '#f59e0b' : '#d6d3d1',
                };
              }
            }
          }
        }
      }

      for (const r of st.resources) {
        const idx = r.tileY * RTS_MAP_COLS + r.tileX;
        if (st.fog[idx] === FOG_SHROUD) continue;
        const sx = r.x - camX;
        const sy = r.y - camY;
        if (sx < -48 || sy < -48 || sx > cw + 48 || sy > ch + 48) continue;

        const isHovered = hoveredResId === r.id;

        if (r.kind === 'blood_pool') {
          const ctrl = getPoolController(st, r);
          const pulse = 0.72 + Math.sin(st.elapsed * 3.5) * 0.28;
          ctx.save();
          ctx.beginPath();
          ctx.arc(sx, sy, 29, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(127, 29, 29, 0.36)';
          ctx.fill();
          ctx.lineWidth = isHovered ? 3 : 2;
          ctx.strokeStyle =
            ctrl === 'player'
              ? `rgba(248, 113, 113, ${pulse})`
              : ctrl === 'enemy'
                ? `rgba(192, 132, 252, ${pulse})`
                : ctrl === 'contested'
                  ? `rgba(250, 204, 21, ${pulse})`
                  : 'rgba(168, 162, 158, 0.45)';
          ctx.stroke();
          ctx.restore();
          const img = getImg(r.asset);
          if (img) ctx.drawImage(img, sx - 20, sy - 20, 40, 40);
          if (ctrl === 'player' || ctrl === 'enemy') {
            ctx.fillStyle = ctrl === 'player' ? '#fca5a5' : '#e9d5ff';
            ctx.font = 'bold 9px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('+22 PWR', sx, sy + 39);
            ctx.textAlign = 'left';
          }
        } else {
          if (r.kind === 'corpse') {
            ctx.fillStyle = 'rgba(245, 158, 11, 0.24)';
            ctx.beginPath();
            ctx.arc(sx, sy, 14, 0, Math.PI * 2);
            ctx.fill();
          }
          if (isHovered) {
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(sx, sy, 19, 0, Math.PI * 2);
            ctx.stroke();
          }
          const img = getImg(r.asset);
          const sz = r.kind === 'corpse' ? 22 : 30;
          if (img) {
            ctx.drawImage(img, sx - sz * 0.5, sy - sz * 0.5, sz, sz);
          } else {
            ctx.fillStyle = r.kind === 'timber' ? '#78350f' : '#d6d3d1';
            ctx.fillRect(sx - 8, sy - 8, 16, 16);
          }
          if (r.kind !== 'corpse') {
            const frac = Math.max(0, Math.min(1, r.amount / r.maxAmount));
            ctx.fillStyle = 'rgba(0,0,0,0.65)';
            ctx.fillRect(sx - 12, sy + 14, 24, 3);
            ctx.fillStyle = '#e7e5e4';
            ctx.fillRect(sx - 12, sy + 14, 24 * frac, 3);
          }
        }
      }

      for (const u of st.units) {
        if (u.team !== 'player' || !u.selected) continue;
        let dest: { x: number; y: number } | null = null;
        let lineColor = 'rgba(74, 222, 128, 0.45)';
        if (u.order.kind === 'move' && u.order.x !== undefined && u.order.y !== undefined) {
          dest = { x: u.order.x, y: u.order.y };
        } else if (u.order.kind === 'attack_move' && u.order.x !== undefined && u.order.y !== undefined) {
          dest = { x: u.order.x, y: u.order.y };
          lineColor = 'rgba(248, 113, 113, 0.55)';
        } else if (u.order.kind === 'attack_unit' && u.order.targetId) {
          const tgt = st.units.find((x) => x.id === u.order.targetId);
          if (tgt) {
            dest = { x: tgt.x, y: tgt.y };
            lineColor = 'rgba(239, 68, 68, 0.7)';
          }
        } else if (u.order.kind === 'attack_building' && u.order.targetId) {
          const tgt = st.buildings.find((b) => b.id === u.order.targetId);
          if (tgt) {
            dest = { x: tgt.x, y: tgt.y };
            lineColor = 'rgba(239, 68, 68, 0.7)';
          }
        } else if (u.order.kind === 'sacrifice' && u.order.x !== undefined && u.order.y !== undefined) {
          dest = { x: u.order.x, y: u.order.y };
          lineColor = 'rgba(220, 38, 38, 0.75)';
        } else if (
          (u.order.kind === 'harvest' || u.order.kind === 'return_cargo') &&
          u.order.x !== undefined &&
          u.order.y !== undefined
        ) {
          dest = { x: u.order.x, y: u.order.y };
          lineColor = 'rgba(251, 191, 36, 0.5)';
        }
        if (dest) {
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = lineColor;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(u.x - camX, u.y - camY);
          ctx.lineTo(dest.x - camX, dest.y - camY);
          ctx.stroke();
          ctx.restore();
        }
      }

      const pTeam = st.teams.player;
      const primaryBarracks =
        (pTeam.primaryBarracksId &&
          st.buildings.find((b) => b.id === pTeam.primaryBarracksId && b.team === 'player')) ||
        st.buildings.find((b) => b.team === 'player' && b.kind === 'barracks');
      const firstPlayerAltar = st.buildings.find((b) => b.team === 'player' && b.kind === 'altar');

      for (const b of st.buildings) {
        const idx = b.tileY * RTS_MAP_COLS + b.tileX;
        if (b.team === 'enemy' && st.fog[idx] === FOG_SHROUD) continue;
        const bx = b.tileX * RTS_TILE_SIZE - camX;
        const by = b.tileY * RTS_TILE_SIZE - camY;
        const bw = b.w * RTS_TILE_SIZE;
        const bh = b.h * RTS_TILE_SIZE;
        if (bx + bw < -16 || by + bh < -16 || bx > cw + 16 || by > ch + 16) continue;

        const def = BUILDING_DEFS[b.kind];
        const isSel = selectedBuildingIdRef.current === b.id;
        const isHov = hoveredBldId === b.id;
        const isPitDropHighlight =
          isHov && b.team === 'player' && b.kind === 'blood_altar' && hasSelUnits;

        if (isSel && def.attackRange) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(b.x - camX, b.y - camY, def.attackRange, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(251, 191, 36, 0.06)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
          ctx.setLineDash([5, 5]);
          ctx.lineWidth = 1.25;
          ctx.stroke();
          ctx.restore();
        }

        ctx.fillStyle = b.team === 'player' ? 'rgba(69, 10, 10, 0.74)' : 'rgba(59, 7, 100, 0.74)';
        ctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
        ctx.lineWidth = isSel || isPitDropHighlight ? 2.5 : isHov ? 2 : 1.5;
        ctx.strokeStyle = isPitDropHighlight
          ? '#f87171'
          : isSel
            ? '#fde047'
            : isHov
              ? '#fef08a'
              : b.team === 'player'
                ? '#ef4444'
                : '#a855f7';
        ctx.strokeRect(bx + 1.5, by + 1.5, bw - 3, bh - 3);

        const img = getImg(b.asset);
        if (img) {
          ctx.drawImage(img, bx + 4, by + 4, bw - 8, bh - 8);
        }

        if (b.team === 'player' && b.kind === 'barracks' && b.id === pTeam.primaryBarracksId) {
          ctx.fillStyle = 'rgba(0,0,0,0.8)';
          ctx.fillRect(bx + 2, by + 2, 22, 10);
          ctx.fillStyle = '#fde047';
          ctx.font = 'bold 8px monospace';
          ctx.fillText('PRI', bx + 5, by + 10);
        }

        if (b.kind === 'turret' && st.teams[b.team].lowPower) {
          ctx.fillStyle = 'rgba(0,0,0,0.78)';
          ctx.fillRect(bx + 1, by + bh * 0.5 - 7, bw - 2, 13);
          ctx.fillStyle = '#facc15';
          ctx.font = 'bold 8px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('OFF', bx + bw * 0.5, by + bh * 0.5 + 3);
          ctx.textAlign = 'left';
        }

        if (b.repairing) {
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 2;
          ctx.strokeRect(bx - 1, by - 1, bw + 2, bh + 2);
          ctx.fillStyle = '#4ade80';
          ctx.font = 'bold 8px monospace';
          ctx.fillText('REP', bx + 3, by + bh - 4);
        }

        if (b.team === 'player') {
          let activeProgress: number | null = null;
          let progressColor = '#ef4444';
          if (pTeam.unitQueue) {
            const uDef = UNIT_DEFS[pTeam.unitQueue.itemId];
            const isProducer =
              uDef?.role === 'harvester'
                ? b.id === firstPlayerAltar?.id
                : b.id === (primaryBarracks?.id || firstPlayerAltar?.id);
            if (isProducer) {
              activeProgress = pTeam.unitQueue.progress;
              progressColor = pTeam.bones < 1 ? '#f59e0b' : '#f87171';
            }
          }
          if (activeProgress === null && pTeam.sigilQueue) {
            const sDef = SIGIL_DEFS[pTeam.sigilQueue.itemId as SigilUpgradeId];
            if (sDef && b.kind === sDef.requires) {
              activeProgress = pTeam.sigilQueue.progress;
              progressColor = '#fbbf24';
            }
          }
          if (activeProgress !== null) {
            ctx.fillStyle = 'rgba(0,0,0,0.85)';
            ctx.fillRect(bx + 2, by + bh + 2, bw - 4, 4);
            ctx.fillStyle = progressColor;
            ctx.fillRect(bx + 2, by + bh + 2, (bw - 4) * activeProgress, 4);
          }
        }

        if (b.hp < b.maxHp || isSel || isHov) {
          const frac = Math.max(0, b.hp / b.maxHp);
          ctx.fillStyle = 'rgba(0,0,0,0.85)';
          ctx.fillRect(bx + 2, by - 8, bw - 4, 5);
          ctx.fillStyle = frac > 0.5 ? '#22c55e' : frac > 0.25 ? '#eab308' : '#ef4444';
          ctx.fillRect(bx + 2, by - 8, (bw - 4) * frac, 5);
        }

        if (isSel && b.team === 'player' && (b.kind === 'barracks' || b.kind === 'altar')) {
          const rx = b.rallyX - camX;
          const ry = b.rallyY - camY;
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.8)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(b.x - camX, b.y - camY);
          ctx.lineTo(rx, ry);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.strokeStyle = '#fde047';
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx, ry - 14);
          ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.moveTo(rx, ry - 14);
          ctx.lineTo(rx + 10, ry - 10);
          ctx.lineTo(rx, ry - 6);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      const sortedUnits = [...st.units].sort((a, b) => {
        const aAir = UNIT_DEFS[a.defId]?.isAir ? 1 : 0;
        const bAir = UNIT_DEFS[b.defId]?.isAir ? 1 : 0;
        return aAir - bAir || a.y - b.y;
      });

      for (const u of sortedUnits) {
        const def = UNIT_DEFS[u.defId];
        if (!def) continue;
        const tx = Math.max(0, Math.min(RTS_MAP_COLS - 1, Math.floor(u.x / RTS_TILE_SIZE)));
        const ty = Math.max(0, Math.min(RTS_MAP_ROWS - 1, Math.floor(u.y / RTS_TILE_SIZE)));
        if (u.team === 'enemy' && st.fog[ty * RTS_MAP_COLS + tx] !== FOG_VISIBLE) continue;

        const sx = u.x - camX;
        const sy = u.y - camY;
        if (sx < -40 || sy < -40 || sx > cw + 40 || sy > ch + 40) continue;

        const lift = def.isAir ? 11 : 0;
        const isHov = hoveredUnitId === u.id;

        ctx.fillStyle = 'rgba(0,0,0,0.48)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + def.radius * 0.55, def.radius * 0.85, def.radius * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(sx, sy + def.radius * 0.4, def.radius + 2.5, def.radius * 0.6, 0, 0, Math.PI * 2);
        ctx.lineWidth = u.selected ? 2.4 : isHov ? 2 : 1.25;
        ctx.strokeStyle = u.selected
          ? '#fde047'
          : isHov
            ? '#fef08a'
            : u.team === 'player'
              ? 'rgba(239, 68, 68, 0.82)'
              : 'rgba(192, 132, 252, 0.88)';
        ctx.stroke();

        if (u.invulnTimer > 0) {
          ctx.beginPath();
          ctx.arc(sx, sy - lift, def.radius + 6, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(248, 113, 113, 0.92)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        const sz = def.radius * 2.5;
        const img = getImg(def.asset);
        if (img) {
          ctx.save();
          ctx.translate(sx, sy - lift);
          if (u.facing < 0) ctx.scale(-1, 1);
          if (u.temporaryTimer !== null) ctx.globalAlpha = 0.78;
          ctx.drawImage(img, -sz * 0.5, -sz * 0.55, sz, sz);
          ctx.restore();
        } else {
          ctx.fillStyle = u.team === 'player' ? '#ef4444' : '#a855f7';
          ctx.beginPath();
          ctx.arc(sx, sy - lift, def.radius, 0, Math.PI * 2);
          ctx.fill();
        }

        if (u.hp < u.maxHp || u.selected || isHov) {
          const bw = Math.max(24, def.radius * 2);
          const frac = Math.max(0, u.hp / u.maxHp);
          ctx.fillStyle = 'rgba(0,0,0,0.85)';
          ctx.fillRect(sx - bw * 0.5, sy - lift - def.radius - 10, bw, 4);
          ctx.fillStyle = frac > 0.5 ? '#4ade80' : frac > 0.25 ? '#facc15' : '#ef4444';
          ctx.fillRect(sx - bw * 0.5, sy - lift - def.radius - 10, bw * frac, 4);
        }

        if (u.role === 'harvester' && u.cargo > 1) {
          const cap = def.carryCapacity || 90;
          const frac = Math.min(1, u.cargo / cap);
          ctx.fillStyle = 'rgba(0,0,0,0.85)';
          ctx.fillRect(sx - 12, sy + def.radius + 3, 24, 3);
          ctx.fillStyle = '#f5f5f4';
          ctx.fillRect(sx - 12, sy + def.radius + 3, 24 * frac, 3);
        }

        if (u.selected && u.controlGroup !== null) {
          ctx.fillStyle = 'rgba(0,0,0,0.8)';
          ctx.fillRect(sx + def.radius - 1, sy - lift - def.radius - 9, 10, 11);
          ctx.fillStyle = '#fde047';
          ctx.font = 'bold 9px monospace';
          ctx.fillText(String(u.controlGroup), sx + def.radius + 1, sy - lift - def.radius);
        }
      }

      for (const p of st.projectiles) {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x - camX, p.y - camY, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const f of st.fx) {
        const t = f.age / Math.max(0.01, f.duration);
        const alpha = Math.max(0, 1 - t);
        const r = f.radius * (0.4 + 0.85 * t);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineWidth = f.kind === 'explosion' || f.kind === 'sacrifice' ? 3 : 2;
        ctx.strokeStyle =
          f.kind === 'blood' || f.kind === 'sacrifice'
            ? '#ef4444'
            : f.kind === 'warp'
              ? '#eab308'
              : f.kind === 'explosion'
                ? '#f97316'
                : f.kind === 'crush'
                  ? '#fca5a5'
                  : '#e7e5e4';
        ctx.beginPath();
        ctx.arc(f.x - camX, f.y - camY, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (const ping of orderPingsRef.current) {
        const t = ping.age / ping.duration;
        const alpha = Math.max(0, 1 - t);
        const px = ping.x - camX;
        const py = ping.y - camY;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = ping.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 6 + t * 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = ping.color;
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(ping.label, px, py - 10 - t * 10);
        ctx.textAlign = 'left';
        ctx.restore();
      }

      ctx.fillStyle = 'rgba(7, 5, 5, 0.56)';
      for (let ty = startRow; ty <= endRow; ty++) {
        for (let tx = startCol; tx <= endCol; tx++) {
          if (st.fog[ty * RTS_MAP_COLS + tx] === FOG_EXPLORED) {
            ctx.fillRect(tx * RTS_TILE_SIZE - camX, ty * RTS_TILE_SIZE - camY, RTS_TILE_SIZE, RTS_TILE_SIZE);
          }
        }
      }

      if (st.placementKind) {
        const kind = st.placementKind;
        const def = BUILDING_DEFS[kind];
        const buildR = FACTION_META[st.teams.player.faction].buildRadiusTiles * RTS_TILE_SIZE;

        ctx.save();
        for (const b of st.buildings) {
          if (b.team !== 'player' || (b.kind === 'wall' && kind !== 'wall')) continue;
          ctx.beginPath();
          ctx.arc(b.x - camX, b.y - camY, buildR, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(34, 197, 94, 0.04)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(74, 222, 128, 0.34)';
          ctx.setLineDash([6, 6]);
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.restore();

        const tx = Math.floor(mwx / RTS_TILE_SIZE - def.footprintW * 0.5 + 0.5);
        const ty = Math.floor(mwy / RTS_TILE_SIZE - def.footprintH * 0.5 + 0.5);
        const check = inspectPlacement(st, kind, tx, ty);
        const gx = tx * RTS_TILE_SIZE - camX;
        const gy = ty * RTS_TILE_SIZE - camY;
        const gw = def.footprintW * RTS_TILE_SIZE;
        const gh = def.footprintH * RTS_TILE_SIZE;

        if (def.attackRange) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(gx + gw * 0.5, gy + gh * 0.5, def.attackRange, 0, Math.PI * 2);
          ctx.strokeStyle = check.valid ? 'rgba(251, 191, 36, 0.55)' : 'rgba(239, 68, 68, 0.35)';
          ctx.setLineDash([5, 5]);
          ctx.lineWidth = 1.25;
          ctx.stroke();
          ctx.restore();
        }

        for (let dy = 0; dy < def.footprintH; dy++) {
          for (let dx = 0; dx < def.footprintW; dx++) {
            const tileOk = check.valid && check.tiles[dy]?.[dx];
            const cellX = gx + dx * RTS_TILE_SIZE;
            const cellY = gy + dy * RTS_TILE_SIZE;
            ctx.fillStyle = tileOk ? 'rgba(34, 197, 94, 0.32)' : 'rgba(239, 68, 68, 0.42)';
            ctx.fillRect(cellX + 1, cellY + 1, RTS_TILE_SIZE - 2, RTS_TILE_SIZE - 2);
            ctx.strokeStyle = tileOk ? '#4ade80' : '#f87171';
            ctx.lineWidth = 1.25;
            ctx.strokeRect(cellX + 1, cellY + 1, RTS_TILE_SIZE - 2, RTS_TILE_SIZE - 2);
          }
        }

        const img = getImg(def.assetByFaction[st.teams.player.faction]);
        if (img) {
          ctx.save();
          ctx.globalAlpha = 0.78;
          ctx.drawImage(img, gx + 4, gy + 4, gw - 8, gh - 8);
          ctx.restore();
        }

        ctx.strokeStyle = check.valid ? '#86efac' : '#fca5a5';
        ctx.lineWidth = 2;
        ctx.strokeRect(gx, gy, gw, gh);

        ctx.font = 'bold 10px monospace';
        const pillW = ctx.measureText(check.reason).width + 16;
        const pillX = Math.max(8, Math.min(cw - pillW - 8, gx + gw * 0.5 - pillW * 0.5));
        const pillY = Math.min(ch - 26, gy + gh + 8);
        ctx.fillStyle = 'rgba(10, 7, 7, 0.92)';
        ctx.fillRect(pillX, pillY, pillW, 18);
        ctx.strokeStyle = check.valid ? '#22c55e' : '#ef4444';
        ctx.lineWidth = 1;
        ctx.strokeRect(pillX + 0.5, pillY + 0.5, pillW - 1, 17);
        ctx.fillStyle = check.valid ? '#bbf7d0' : '#fecaca';
        ctx.fillText(check.reason, pillX + 8, pillY + 12);
      }

      if (st.activeTool === 'superweapon' || st.activeTool === 'attack_move') {
        const mx = mwx - camX;
        const my = mwy - camY;
        ctx.save();
        ctx.strokeStyle = st.activeTool === 'superweapon' ? '#f59e0b' : '#ef4444';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(mx, my, st.activeTool === 'superweapon' ? 120 : 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (dragRef.current.active) {
        const x1 = Math.min(dragRef.current.sx, dragRef.current.cx);
        const y1 = Math.min(dragRef.current.sy, dragRef.current.cy);
        const w = Math.abs(dragRef.current.cx - dragRef.current.sx);
        const h = Math.abs(dragRef.current.cy - dragRef.current.sy);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.14)';
        ctx.fillRect(x1, y1, w, h);
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x1 + 0.5, y1 + 0.5, w, h);
      }

      if (hoverInfo) {
        ctx.font = 'bold 11px monospace';
        const w1 = ctx.measureText(hoverInfo.title).width;
        ctx.font = '10px monospace';
        const w2 = ctx.measureText(hoverInfo.detail).width;
        const boxW = Math.max(w1, w2) + 20;
        const boxH = 38;
        const bx = 10;
        const by = ch - boxH - 10;
        ctx.fillStyle = 'rgba(14, 9, 8, 0.92)';
        ctx.fillRect(bx, by, boxW, boxH);
        ctx.strokeStyle = hoverInfo.accent;
        ctx.lineWidth = 1.25;
        ctx.strokeRect(bx + 0.5, by + 0.5, boxW - 1, boxH - 1);
        ctx.fillStyle = '#f5f5f4';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(hoverInfo.title, bx + 10, by + 15);
        ctx.fillStyle = '#a8a29e';
        ctx.font = '10px monospace';
        ctx.fillText(hoverInfo.detail, bx + 10, by + 30);
      }
    };

    const drawMinimap = (st: RtsState, mini: HTMLCanvasElement, mainCanvas: HTMLCanvasElement) => {
      const ctx = mini.getContext('2d');
      if (!ctx) return;
      const sx = MINI_W / RTS_MAP_COLS;
      const sy = MINI_H / RTS_MAP_ROWS;

      if (st.teams.player.lowPower) {
        ctx.fillStyle = '#0c0909';
        ctx.fillRect(0, 0, MINI_W, MINI_H);
        for (let i = 0; i < 160; i++) {
          const rx = Math.random() * MINI_W;
          const ry = Math.random() * MINI_H;
          ctx.fillStyle = Math.random() > 0.5 ? 'rgba(239,68,68,0.22)' : 'rgba(255,255,255,0.12)';
          ctx.fillRect(rx, ry, 10 + Math.random() * 24, 2);
        }
        ctx.fillStyle = '#f87171';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('LOW BLOOD POWER', MINI_W * 0.5, MINI_H * 0.48);
        ctx.fillStyle = '#a8a29e';
        ctx.font = '10px monospace';
        ctx.fillText('BUILD SACRIFICE PIT', MINI_W * 0.5, MINI_H * 0.6);
        ctx.textAlign = 'left';
        return;
      }

      ctx.fillStyle = '#070505';
      ctx.fillRect(0, 0, MINI_W, MINI_H);

      for (let ty = 0; ty < RTS_MAP_ROWS; ty++) {
        for (let tx = 0; tx < RTS_MAP_COLS; tx++) {
          const idx = ty * RTS_MAP_COLS + tx;
          const fog = st.fog[idx];
          if (fog === FOG_SHROUD) continue;
          const t = st.terrain[idx];
          ctx.fillStyle =
            t === TERRAIN_WATER
              ? '#1e3a5f'
              : t === TERRAIN_ROCK
                ? '#3f3632'
                : t === TERRAIN_BLOOD_POOL
                  ? '#991b1b'
                  : fog === FOG_VISIBLE
                    ? '#29221e'
                    : '#181412';
          ctx.fillRect(tx * sx, ty * sy, sx + 0.5, sy + 0.5);
        }
      }

      for (const r of st.resources) {
        if (st.fog[r.tileY * RTS_MAP_COLS + r.tileX] === FOG_SHROUD) continue;
        ctx.fillStyle = r.kind === 'blood_pool' ? '#ef4444' : r.kind === 'corpse' ? '#f59e0b' : '#d6d3d1';
        ctx.fillRect(r.tileX * sx, r.tileY * sy, Math.max(2, sx), Math.max(2, sy));
      }

      for (const b of st.buildings) {
        if (b.team === 'enemy' && st.fog[b.tileY * RTS_MAP_COLS + b.tileX] === FOG_SHROUD) continue;
        ctx.fillStyle = b.team === 'player' ? '#ef4444' : '#c084fc';
        ctx.fillRect(b.tileX * sx, b.tileY * sy, Math.max(3, b.w * sx), Math.max(3, b.h * sy));
      }

      for (const u of st.units) {
        const tx = Math.floor(u.x / RTS_TILE_SIZE);
        const ty = Math.floor(u.y / RTS_TILE_SIZE);
        if (u.team === 'enemy' && st.fog[ty * RTS_MAP_COLS + tx] !== FOG_VISIBLE) continue;
        ctx.fillStyle = u.selected ? '#fde047' : u.team === 'player' ? '#fca5a5' : '#e879f9';
        ctx.fillRect((u.x / WORLD_W) * MINI_W - 1, (u.y / WORLD_H) * MINI_H - 1, 2.5, 2.5);
      }

      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1;
      ctx.strokeRect(
        (st.camera.x / WORLD_W) * MINI_W,
        (st.camera.y / WORLD_H) * MINI_H,
        (mainCanvas.width / WORLD_W) * MINI_W,
        (mainCanvas.height / WORLD_H) * MINI_H
      );
    };

    const tickLoop = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      const st = stateRef.current;
      const canvas = canvasRef.current;
      const mini = miniRef.current;

      if (st && canvas) {
        if (!st.paused && !st.winner) {
          const panSpeed = 540 * dt;
          let dx = 0;
          let dy = 0;
          const keys = keysRef.current;
          if (keys.has('w') || keys.has('arrowup')) dy -= 1;
          if (keys.has('s') || keys.has('arrowdown')) dy += 1;
          if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
          if (keys.has('d') || keys.has('arrowright')) dx += 1;

          // 180ms hover dwell prevents unintentional pans when moving mouse to sidebar/topbar
          const ms = mouseScreenRef.current;
          if (edgeScrollRef.current && ms.inside && !dragRef.current.active && !panDragRef.current.active) {
            const margin = 10;
            let edx = 0;
            let edy = 0;
            if (ms.x < margin) edx -= 0.75;
            else if (ms.x > canvas.width - margin) edx += 0.75;
            if (ms.y < margin) edy -= 0.75;
            else if (ms.y > canvas.height - margin) edy += 0.75;

            if (edx !== 0 || edy !== 0) {
              edgeDwellRef.current += dt;
              if (edgeDwellRef.current >= 0.18) {
                dx += edx;
                dy += edy;
              }
            } else {
              edgeDwellRef.current = 0;
            }
          } else {
            edgeDwellRef.current = 0;
          }

          if (dx !== 0 || dy !== 0) {
            st.camera.x = Math.max(0, Math.min(WORLD_W - canvas.width, st.camera.x + dx * panSpeed));
            st.camera.y = Math.max(0, Math.min(WORLD_H - canvas.height, st.camera.y + dy * panSpeed));
          }
        }

        acc += dt;
        while (acc >= RTS_FIXED_DT) {
          stepRts(st, RTS_FIXED_DT);
          acc -= RTS_FIXED_DT;
        }

        for (const p of orderPingsRef.current) p.age += dt;
        orderPingsRef.current = orderPingsRef.current.filter((p) => p.age < p.duration);

        while (st.pendingSfx.length > 0) {
          const ev = st.pendingSfx.shift()!;
          playRtsSfx(ev);
          if (ev === 'build_ready' && st.teams.player.buildingQueue?.readyToPlace) {
            const kind = st.teams.player.buildingQueue.itemId as BuildingKind;
            pushAlert(`${BUILDING_DEFS[kind].name} ready ? click to place`, 'info', {
              placeKind: kind,
              ttlMs: 6500,
            });
          } else if (ev === 'low_power') {
            pushAlert('Low Blood Power ? turrets offline & 50% build speed', 'warn', { ttlMs: 5500 });
          } else if (ev === 'sacrifice') {
            pushAlert('Blood Overcharge active ? build speed surged', 'info', { ttlMs: 4000 });
          }
        }

        const pAltar = st.buildings.find((b) => b.team === 'player' && b.kind === 'altar');
        if (pAltar) {
          if (pAltar.hp < lastAltarHpRef.current - 5 && now - lastAltarAlertAtRef.current > 12000) {
            lastAltarAlertAtRef.current = now;
            pushAlert('Bone Altar under attack ? click to jump', 'danger', {
              wx: pAltar.x,
              wy: pAltar.y,
              ttlMs: 6000,
            });
          }
          lastAltarHpRef.current = pAltar.hp;
        }
        const swNow =
          st.teams.player.superweapon.unlocked &&
          st.teams.player.superweapon.charge >= st.teams.player.superweapon.cooldown &&
          !st.teams.player.lowPower;
        if (swNow && !lastSwReadyRef.current) {
          pushAlert(`${FACTION_META[st.teams.player.faction].superweaponName} charged`, 'info', {
            ttlMs: 5500,
          });
        }
        lastSwReadyRef.current = swNow;

        drawWorld(st, canvas);
        if (mini) drawMinimap(st, mini, canvas);

        hudTimer += dt;
        if (hudTimer >= 0.14) {
          hudTimer = 0;
          setAlerts((prev) => (prev.some((a) => a.expiresAt <= now) ? prev.filter((a) => a.expiresAt > now) : prev));
          setHudPulse((n) => (n + 1) % 100000);
        }
      }

      rafId = requestAnimationFrame(tickLoop);
    };

    rafId = requestAnimationFrame(tickLoop);
    return () => cancelAnimationFrame(rafId);
  }, [phase, playRtsSfx, pushAlert]);

  const getCanvasPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const sx = (e.clientX - rect.left) * (canvas.width / Math.max(1, rect.width));
    const sy = (e.clientY - rect.top) * (canvas.height / Math.max(1, rect.height));
    const st = stateRef.current;
    return {
      sx,
      sy,
      wx: sx + (st ? st.camera.x : 0),
      wy: sy + (st ? st.camera.y : 0),
    };
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (!st || st.paused || st.winner) return;

    if (e.button === 1) {
      e.preventDefault();
      panDragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
      return;
    }

    const { sx, sy, wx, wy } = getCanvasPos(e);
    mouseWorldRef.current = { x: wx, y: wy };

    if (e.button === 2) {
      if (st.placementKind || st.activeTool !== 'normal') {
        st.placementKind = null;
        st.activeTool = 'normal';
        setHudPulse((n) => n + 1);
        return;
      }

      const selUnits = st.units.filter((u) => u.team === 'player' && u.selected);
      if (selUnits.length === 0 && selectedBuildingIdRef.current) {
        const b = st.buildings.find((x) => x.id === selectedBuildingIdRef.current && x.team === 'player');
        if (b && (b.kind === 'barracks' || b.kind === 'altar')) {
          b.rallyX = wx;
          b.rallyY = wy;
          emitPing(wx, wy, '#fde047', 'RALLY');
          playRtsSfx('order');
        }
        return;
      }
      if (selUnits.length === 0) return;

      const hitEnemyUnit = st.units.find(
        (u) => u.team === 'enemy' && Math.hypot(u.x - wx, u.y - wy) <= (UNIT_DEFS[u.defId]?.radius || 12) + 12
      );
      if (hitEnemyUnit) {
        issueAttackUnit(st, selUnits, hitEnemyUnit.id);
        emitPing(hitEnemyUnit.x, hitEnemyUnit.y, '#ef4444', 'ATTACK');
        playRtsSfx('order');
        return;
      }

      const hitEnemyBld = st.buildings.find(
        (b) =>
          b.team === 'enemy' &&
          wx >= b.tileX * RTS_TILE_SIZE &&
          wx <= (b.tileX + b.w) * RTS_TILE_SIZE &&
          wy >= b.tileY * RTS_TILE_SIZE &&
          wy <= (b.tileY + b.h) * RTS_TILE_SIZE
      );
      if (hitEnemyBld) {
        issueAttackBuilding(st, selUnits, hitEnemyBld.id);
        emitPing(hitEnemyBld.x, hitEnemyBld.y, '#ef4444', 'SIEGE');
        playRtsSfx('order');
        return;
      }

      const hitPit = st.buildings.find(
        (b) =>
          b.team === 'player' &&
          b.kind === 'blood_altar' &&
          wx >= b.tileX * RTS_TILE_SIZE &&
          wx <= (b.tileX + b.w) * RTS_TILE_SIZE &&
          wy >= b.tileY * RTS_TILE_SIZE &&
          wy <= (b.tileY + b.h) * RTS_TILE_SIZE
      );
      if (hitPit) {
        issueSacrificeOrder(st, selUnits, hitPit.id);
        emitPing(hitPit.x, hitPit.y, '#dc2626', 'SACRIFICE');
        playRtsSfx('order');
        return;
      }

      const hitRes = st.resources.find(
        (r) => r.kind !== 'blood_pool' && Math.hypot(r.x - wx, r.y - wy) <= 24
      );
      if (hitRes && selUnits.some((u) => u.role === 'harvester')) {
        issueHarvestOrder(st, selUnits, hitRes.id);
        emitPing(hitRes.x, hitRes.y, '#f59e0b', 'HARVEST');
        playRtsSfx('order');
        return;
      }

      issueUnitMove(st, selUnits, wx, wy, false);
      emitPing(wx, wy, '#4ade80', 'MOVE');
      playRtsSfx('order');
      return;
    }

    if (e.button !== 0) return;

    if (st.placementKind) {
      const def = BUILDING_DEFS[st.placementKind];
      const tx = Math.floor(wx / RTS_TILE_SIZE - def.footprintW * 0.5 + 0.5);
      const ty = Math.floor(wy / RTS_TILE_SIZE - def.footprintH * 0.5 + 0.5);
      if (placeReadyBuilding(st, 'player', tx, ty)) {
        emitPing(
          (tx + def.footprintW * 0.5) * RTS_TILE_SIZE,
          (ty + def.footprintH * 0.5) * RTS_TILE_SIZE,
          '#4ade80',
          'PLACED'
        );
      } else {
        playRtsSfx('low_power');
      }
      setHudPulse((n) => n + 1);
      return;
    }

    if (st.activeTool === 'attack_move') {
      const sel = st.units.filter((u) => u.team === 'player' && u.selected);
      if (sel.length > 0) {
        issueUnitMove(st, sel, wx, wy, true);
        emitPing(wx, wy, '#ef4444', 'ATK-MOVE');
        playRtsSfx('order');
      }
      st.activeTool = 'normal';
      setHudPulse((n) => n + 1);
      return;
    }
    if (st.activeTool === 'sell') {
      const b = st.buildings.find(
        (x) =>
          x.team === 'player' &&
          wx >= x.tileX * RTS_TILE_SIZE &&
          wx <= (x.tileX + x.w) * RTS_TILE_SIZE &&
          wy >= x.tileY * RTS_TILE_SIZE &&
          wy <= (x.tileY + x.h) * RTS_TILE_SIZE
      );
      if (b) {
        if (!sellBuilding(st, 'player', b.id)) {
          playRtsSfx('low_power');
          pushAlert('Cannot sell your primary Bone Altar', 'warn', { ttlMs: 3000 });
        } else if (selectedBuildingIdRef.current === b.id) {
          selectedBuildingIdRef.current = null;
        }
      }
      st.activeTool = 'normal';
      setHudPulse((n) => n + 1);
      return;
    }
    if (st.activeTool === 'repair') {
      const b = st.buildings.find(
        (x) =>
          x.team === 'player' &&
          wx >= x.tileX * RTS_TILE_SIZE &&
          wx <= (x.tileX + x.w) * RTS_TILE_SIZE &&
          wy >= x.tileY * RTS_TILE_SIZE &&
          wy <= (x.tileY + x.h) * RTS_TILE_SIZE
      );
      if (b) {
        if (!toggleRepairBuilding(st, 'player', b.id)) {
          pushAlert(`${BUILDING_DEFS[b.kind].name} is already at full health`, 'info', { ttlMs: 2500 });
        }
      }
      st.activeTool = 'normal';
      setHudPulse((n) => n + 1);
      return;
    }
    if (st.activeTool === 'superweapon') {
      if (fireSuperweapon(st, 'player', wx, wy)) {
        emitPing(wx, wy, '#f59e0b', 'RITE');
      }
      setHudPulse((n) => n + 1);
      return;
    }

    dragRef.current = { active: true, sx, sy, cx: sx, cy: sy };
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    const canvas = canvasRef.current;
    if (panDragRef.current.active && st && canvas) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / Math.max(1, rect.width);
      const scaleY = canvas.height / Math.max(1, rect.height);
      const dx = (e.clientX - panDragRef.current.lastX) * scaleX;
      const dy = (e.clientY - panDragRef.current.lastY) * scaleY;
      panDragRef.current.lastX = e.clientX;
      panDragRef.current.lastY = e.clientY;
      st.camera.x = Math.max(0, Math.min(WORLD_W - canvas.width, st.camera.x - dx));
      st.camera.y = Math.max(0, Math.min(WORLD_H - canvas.height, st.camera.y - dy));
    }

    const { sx, sy, wx, wy } = getCanvasPos(e);
    mouseWorldRef.current = { x: wx, y: wy };
    mouseScreenRef.current = { x: sx, y: sy, inside: true };
    if (dragRef.current.active) {
      dragRef.current.cx = sx;
      dragRef.current.cy = sy;
    }
  };

  const handleCanvasMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button === 1) {
      panDragRef.current.active = false;
      return;
    }
    if (e.button !== 0 || !dragRef.current.active) return;
    const st = stateRef.current;
    const d = dragRef.current;
    dragRef.current.active = false;
    if (!st) return;

    const dragDist = Math.hypot(d.cx - d.sx, d.cy - d.sy);
    const additive = e.shiftKey;

    if (dragDist < 8) {
      const wx = d.cx + st.camera.x;
      const wy = d.cy + st.camera.y;
      const hitUnit = st.units.find(
        (u) => u.team === 'player' && Math.hypot(u.x - wx, u.y - wy) <= (UNIT_DEFS[u.defId]?.radius || 12) + 8
      );
      if (hitUnit) {
        const now = performance.now();
        const isDouble = lastClickRef.current.unitId === hitUnit.id && now - lastClickRef.current.time < 320;
        lastClickRef.current = { time: now, unitId: hitUnit.id };
        selectedBuildingIdRef.current = null;
        if (isDouble) {
          const canvas = canvasRef.current!;
          for (const u of st.units) {
            if (u.team !== 'player') continue;
            const onScreen =
              u.x >= st.camera.x &&
              u.x <= st.camera.x + canvas.width &&
              u.y >= st.camera.y &&
              u.y <= st.camera.y + canvas.height;
            u.selected = (additive && u.selected) || (u.defId === hitUnit.defId && onScreen);
          }
        } else {
          for (const u of st.units) {
            if (!additive) u.selected = false;
          }
          hitUnit.selected = true;
        }
        playRtsSfx('select');
      } else {
        const hitBld = st.buildings.find(
          (b) =>
            b.team === 'player' &&
            wx >= b.tileX * RTS_TILE_SIZE &&
            wx <= (b.tileX + b.w) * RTS_TILE_SIZE &&
            wy >= b.tileY * RTS_TILE_SIZE &&
            wy <= (b.tileY + b.h) * RTS_TILE_SIZE
        );
        for (const u of st.units) u.selected = false;
        selectedBuildingIdRef.current = hitBld ? hitBld.id : null;
        if (hitBld) playRtsSfx('select');
      }
    } else {
      const x1 = Math.min(d.sx, d.cx) + st.camera.x;
      const x2 = Math.max(d.sx, d.cx) + st.camera.x;
      const y1 = Math.min(d.sy, d.cy) + st.camera.y;
      const y2 = Math.max(d.sy, d.cy) + st.camera.y;
      let any = false;
      for (const u of st.units) {
        if (u.team !== 'player') continue;
        const inside = u.x >= x1 && u.x <= x2 && u.y >= y1 && u.y <= y2;
        u.selected = additive ? u.selected || inside : inside;
        if (u.selected) any = true;
      }
      if (any) {
        selectedBuildingIdRef.current = null;
        playRtsSfx('select');
      }
    }
    setHudPulse((n) => n + 1);
  };

  const panFromMinimap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const mini = miniRef.current;
    if (!mini) return;
    const rect = mini.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (MINI_W / Math.max(1, rect.width));
    const my = (e.clientY - rect.top) * (MINI_H / Math.max(1, rect.height));
    centerCameraOn((mx / MINI_W) * WORLD_W, (my / MINI_H) * WORLD_H);
  };

  // === SETUP SCREEN ===
  if (phase === 'setup') {
    const factions: FactionId[] = ['beasts', 'undead', 'hive'];
    const selectedGuide = FACTION_GUIDE[playerFaction];
    const selectedMeta = FACTION_META[playerFaction];

    return (
      <div className="relative w-full h-full flex-1 min-h-0 flex items-center justify-center bg-[#080606] text-stone-200 select-none overflow-y-auto p-4">
        <div className="w-full max-w-[860px] max-h-full overflow-y-auto border border-[#5c3c2e] bg-gradient-to-b from-[#160e0d] via-[#100a09] to-[#090606] shadow-[0_24px_70px_rgba(0,0,0,0.95)] p-5">
          <div className="flex items-center justify-between border-b border-[#3d261e] pb-3 mb-4 gap-3">
            <div>
              <div className="text-[10px] tracking-[0.35em] uppercase text-red-500/80 font-mono">
                Forbidden Skirmish Protocol // Red Alert Chassis
              </div>
              <h1 className="text-2xl font-serif tracking-[0.18em] uppercase text-stone-100 mt-0.5">
                Occult Skirmish
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (setupView === 'factions') {
                    setManualTab('rules');
                    setSetupView('manual');
                  } else {
                    setSetupView('factions');
                  }
                }}
                className={`px-3 py-1.5 text-xs font-mono uppercase tracking-wider border cursor-pointer ${
                  setupView === 'manual'
                    ? 'border-amber-400 bg-amber-950/50 text-amber-200'
                    : 'border-amber-800/80 text-amber-300 hover:border-amber-400'
                }`}
              >
                {setupView === 'manual' ? 'Back to Setup' : 'How to Play & Guide'}
              </button>
              <button
                type="button"
                onClick={onExit}
                className="px-3 py-1.5 text-xs font-mono uppercase tracking-wider border border-stone-700 text-stone-300 hover:border-red-500 hover:text-red-300 cursor-pointer"
              >
                Exit to Altar
              </button>
            </div>
          </div>

          {setupView === 'manual' ? (
            <div className="mb-4">
              <FieldManualContent tab={manualTab} setTab={setManualTab} st={null} />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-[0.25em] text-amber-400/90 mb-2">
                    Your Lineage
                  </div>
                  <div className="space-y-2">
                    {factions.map((fid) => {
                      const m = FACTION_META[fid];
                      const g = FACTION_GUIDE[fid];
                      const active = playerFaction === fid;
                      return (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => setPlayerFaction(fid)}
                          className={`w-full flex items-center gap-3 p-2.5 text-left border transition cursor-pointer ${
                            active
                              ? 'border-red-500 bg-red-950/35'
                              : 'border-stone-800 bg-black/40 hover:border-stone-600'
                          }`}
                        >
                          <img
                            src={assetUrl(FACTION_PREVIEW_ART[fid])}
                            alt={m.name}
                            className="w-11 h-11 object-contain [image-rendering:pixelated] bg-black/50 p-1 border border-stone-800 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-serif uppercase tracking-widest text-stone-100">
                              {m.name}
                            </div>
                            <div className="text-[11px] text-red-300/95 font-mono leading-tight">{g.specialty}</div>
                            <div className="text-[10px] font-mono text-stone-400 mt-0.5 truncate">
                              Rite: {m.superweaponName} ? {m.buildRadiusTiles}t Radius
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-mono uppercase tracking-[0.25em] text-purple-400/90 mb-2">
                    Opposing Force
                  </div>
                  <div className="space-y-2">
                    {factions.map((fid) => {
                      const m = FACTION_META[fid];
                      const g = FACTION_GUIDE[fid];
                      const active = enemyFaction === fid;
                      return (
                        <button
                          key={fid}
                          type="button"
                          onClick={() => setEnemyFaction(fid)}
                          className={`w-full flex items-center gap-3 p-2.5 text-left border transition cursor-pointer ${
                            active
                              ? 'border-purple-500 bg-purple-950/35'
                              : 'border-stone-800 bg-black/40 hover:border-stone-600'
                          }`}
                        >
                          <img
                            src={assetUrl(FACTION_PREVIEW_ART[fid])}
                            alt={m.name}
                            className="w-11 h-11 object-contain [image-rendering:pixelated] bg-black/50 p-1 border border-stone-800 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-serif uppercase tracking-widest text-stone-100">
                              {m.name}
                            </div>
                            <div className="text-[11px] text-purple-300/90 font-mono leading-tight">{g.specialty}</div>
                            <div className="text-[10px] font-mono text-stone-400 mt-0.5 truncate">
                              Rite: {m.superweaponName}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Selected Faction Specialization Dossier */}
              <div className="bg-black/50 border border-[#4a2f25] p-3 mb-3 font-mono text-[11px] space-y-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-amber-300 uppercase font-bold tracking-wider">
                    {selectedMeta.name} Dossier ? {selectedGuide.specialty}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setManualTab('factions');
                      setSetupView('manual');
                    }}
                    className="text-[10px] text-amber-200 underline hover:text-white cursor-pointer"
                  >
                    Compare All 3 Factions
                  </button>
                </div>
                <div className="text-stone-300">{selectedGuide.passive}</div>
                <div className="text-stone-400">
                  <span className="text-stone-200">Key Units:</span> {selectedGuide.keyUnits}
                </div>
                <div className="text-stone-400">
                  <span className="text-emerald-300">How to Play {selectedMeta.name}:</span> {selectedGuide.gameplan}
                </div>
              </div>

              {/* Quick Win & Economy Briefing */}
              <div className="bg-black/45 border border-stone-800/90 p-3 mb-4 space-y-1 text-[11px] font-mono">
                <div className="text-red-300 uppercase tracking-wider font-bold">
                  How to Play &amp; Win
                </div>
                <div className="text-stone-300">
                  Destroy all enemy non-wall buildings. Harvesters gather <span className="text-stone-100">Bones</span> automatically; build <span className="text-stone-100">Sacrifice Pits</span> (+55) or hold red <span className="text-red-300">Blood Pools</span> (+22) to keep Blood Power green.
                </div>
                <div className="text-stone-400">
                  <span className="text-stone-200">Tech Ladder:</span> Bone Altar ? War Camp (T1) ? Bone Anvil (T2 Heavies &amp; Sigils) ? Occult Loom (T3 Air/Apex &amp; Rite). Press <span className="text-amber-200">F1</span> in-match anytime.
                </div>
              </div>
            </>
          )}

          <button
            type="button"
            onClick={() => startSkirmish(playerFaction, enemyFaction)}
            className="w-full py-3 font-serif uppercase tracking-[0.3em] text-sm font-bold bg-red-900/80 hover:bg-red-800 border border-red-500/80 text-stone-100 shadow-[0_0_24px_rgba(185,28,28,0.4)] cursor-pointer"
          >
            Commence Skirmish
          </button>
        </div>
      </div>
    );
  }

  // === ACTIVE MATCH ===
  const st = stateRef.current;
  if (!st) return null;
  const pTeam = st.teams.player;
  const pMeta = FACTION_META[pTeam.faction];
  const selUnits: UnitInstance[] = st.units.filter((u) => u.team === 'player' && u.selected);
  const selBld: BuildingInstance | null = selectedBuildingIdRef.current
    ? st.buildings.find((b) => b.id === selectedBuildingIdRef.current) || null
    : null;

  const hasBld = (kind: BuildingKind) =>
    st.buildings.some((b) => b.team === 'player' && b.kind === kind && b.hp > 0);
  const barracksCount = st.buildings.filter((b) => b.team === 'player' && b.kind === 'barracks').length;
  const prodSpeedMul = 1 + Math.max(0, barracksCount - 1) * 0.35;
  const isStalled =
    pTeam.bones < 1 &&
    Boolean(
      (pTeam.buildingQueue && !pTeam.buildingQueue.readyToPlace) ||
        pTeam.unitQueue ||
        pTeam.sigilQueue
    );

  const powerMax = Math.max(100, pTeam.powerProduced, pTeam.powerConsumed);
  const prodPct = Math.min(100, (pTeam.powerProduced / powerMax) * 100);
  const consPct = Math.min(100, (pTeam.powerConsumed / powerMax) * 100);
  const swReady =
    pTeam.superweapon.unlocked &&
    pTeam.superweapon.charge >= pTeam.superweapon.cooldown &&
    !pTeam.lowPower;
  const swPct = pTeam.superweapon.unlocked
    ? Math.min(100, (pTeam.superweapon.charge / pTeam.superweapon.cooldown) * 100)
    : 0;

  let activeBanner: { label: string; hint: string; colorClass: string } | null = null;
  if (st.placementKind) {
    activeBanner = {
      label: `PLACING: ${BUILDING_DEFS[st.placementKind].name.toUpperCase()}`,
      hint: 'Left-click green footprint ? Right-click or Esc to cancel',
      colorClass: 'border-emerald-500/90 bg-emerald-950/90 text-emerald-100',
    };
  } else if (st.activeTool === 'attack_move') {
    activeBanner = {
      label: 'ATTACK-MOVE ORDER',
      hint: 'Left-click map destination ? Right-click or Esc to cancel',
      colorClass: 'border-red-500/90 bg-red-950/90 text-red-100',
    };
  } else if (st.activeTool === 'sell') {
    activeBanner = {
      label: 'SELL STRUCTURE (50% BONES + SURVIVORS)',
      hint: 'Click any friendly structure except Bone Altar ? Right-click to cancel',
      colorClass: 'border-amber-500/90 bg-amber-950/90 text-amber-100',
    };
  } else if (st.activeTool === 'repair') {
    activeBanner = {
      label: 'REPAIR STRUCTURE (TRICKLE BONES)',
      hint: 'Click any damaged friendly structure to toggle repair ? Right-click to cancel',
      colorClass: 'border-emerald-500/90 bg-emerald-950/90 text-emerald-100',
    };
  } else if (st.activeTool === 'superweapon') {
    activeBanner = {
      label: `TARGETING RITE: ${pMeta.superweaponName.toUpperCase()}`,
      hint: `${pMeta.superweaponDesc} ? Left-click target area`,
      colorClass: 'border-amber-400 bg-red-950/95 text-amber-100',
    };
  }

  const nextGoalText = pTeam.lowPower
    ? 'Low Power: Build a Sacrifice Pit (+55P) or park units on a red Blood Pool (+22P).'
    : !hasBld('barracks')
      ? 'Next Tier (T1): Build a War Camp to train troops, place turrets, and unlock Bone Anvil.'
      : !hasBld('armory')
        ? 'Next Tier (T2): Build a Bone Anvil to unlock Heavy Tramplers, Sigils & Occult Loom.'
        : !hasBld('tech_lab')
          ? 'Next Tier (T3): Build an Occult Loom for Air/Apex units, Tier 3 Sigils & your Rite.'
          : 'All Tech Unlocked: Etch Sigils, charge your Rite, and raze every enemy structure.';

  const renderPrereqChain = (chain: BuildingKind[]) => {
    if (chain.length === 0) return null;
    return (
      <div className="flex items-center flex-wrap gap-1 text-[9px] font-mono mt-1">
        <span className="text-stone-400">Path:</span>
        {chain.map((req, idx) => {
          const ok = hasBld(req);
          return (
            <React.Fragment key={req}>
              {idx > 0 && <span className="text-stone-600">?</span>}
              <span className={ok ? 'text-emerald-400' : 'text-red-300 font-bold'}>
                {ok ? '?' : '?'} {BUILDING_DEFS[req].name}
              </span>
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  const renderInspectorPanel = () => {
    if (!sidebarHover) {
      return (
        <div className="h-[118px] shrink-0 border-t border-[#4a2f25] bg-[#130d0c] p-2 font-mono flex flex-col justify-between overflow-hidden">
          <div>
            <div className="text-[9px] uppercase tracking-widest text-amber-300 font-bold">
              Field Objective ? Hover Cameos for Info
            </div>
            <div className="text-[10px] text-stone-300 leading-snug mt-1">{nextGoalText}</div>
          </div>
          <div className="flex items-center justify-between text-[9px] text-stone-500 border-t border-stone-800/80 pt-1">
            <span>L-Click: Queue / Place</span>
            <span>R-Click: Cancel</span>
          </div>
        </div>
      );
    }

    if (sidebarHover.kind === 'building') {
      const def = BUILDING_DEFS[sidebarHover.id];
      const guide = BUILDING_GUIDE[sidebarHover.id];
      const chain = getBuildingPrereqChain(sidebarHover.id);
      return (
        <div className="h-[118px] shrink-0 border-t border-[#5c3c2e] bg-[#150e0c] p-2 font-mono overflow-y-auto">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-bold text-stone-100 truncate">
              {def.name} <span className="text-[9px] text-stone-400">T{guide.tier}</span>
            </span>
            <span className="text-[10px] text-amber-300 shrink-0">
              {def.cost}B ? {def.powerDelta >= 0 ? `+${def.powerDelta}` : def.powerDelta}P
            </span>
          </div>
          <div className="text-[9px] uppercase text-red-400/90">{guide.roleTag} ? HP {def.maxHp}</div>
          <div className="text-[10px] text-stone-300 leading-snug mt-0.5">{guide.summary}</div>
          <div className="text-[9px] text-amber-200/90 mt-1">
            <span className="text-stone-400">Unlocks:</span> {guide.unlocks.join(', ')}
          </div>
          {renderPrereqChain(chain)}
        </div>
      );
    }

    if (sidebarHover.kind === 'unit') {
      const def = UNIT_DEFS[sidebarHover.id];
      const guide = UNIT_GUIDE[sidebarHover.id];
      const reqBld = def.requires?.[0];
      const chain = reqBld ? [...getBuildingPrereqChain(reqBld), reqBld] : [];
      return (
        <div className="h-[118px] shrink-0 border-t border-[#5c3c2e] bg-[#150e0c] p-2 font-mono overflow-y-auto">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-bold text-stone-100 truncate">
              {def.name} <span className="text-[9px] text-stone-400">T{guide?.tier ?? 1}</span>
            </span>
            <span className="text-[10px] text-amber-300 shrink-0">{def.cost} Bones</span>
          </div>
          <div className="text-[9px] text-stone-400 flex items-center flex-wrap gap-1.5">
            <span className="text-red-300 uppercase">{guide?.roleTag || def.role}</span>
            <span>HP {def.maxHp}</span>
            <span>DMG {def.damage}</span>
            {def.canCrush && <span className="text-amber-300">TRAMPLE</span>}
            {def.isAir && <span className="text-sky-300">AIR</span>}
            {def.canHitAir && !def.isAir && <span className="text-emerald-300">ANTI-AIR</span>}
          </div>
          <div className="text-[10px] text-stone-300 leading-snug mt-0.5">{guide?.summary}</div>
          {renderPrereqChain(chain)}
        </div>
      );
    }

    if (sidebarHover.kind === 'sigil') {
      const def = SIGIL_DEFS[sidebarHover.id];
      const chain = [...getBuildingPrereqChain(def.requires), def.requires];
      const tier = def.requires === 'tech_lab' ? 3 : 2;
      return (
        <div className="h-[118px] shrink-0 border-t border-[#5c3c2e] bg-[#150e0c] p-2 font-mono overflow-y-auto">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-bold text-amber-200 truncate">
              {def.name} <span className="text-[9px] text-stone-400">T{tier} Sigil</span>
            </span>
            <span className="text-[10px] text-amber-300 shrink-0">{def.cost} Bones</span>
          </div>
          <div className="text-[10px] text-stone-200 leading-snug mt-1">{def.description}</div>
          <div className="text-[9px] text-stone-400 mt-1">Applies permanently to all your units.</div>
          {renderPrereqChain(chain)}
        </div>
      );
    }

    const swChain: BuildingKind[] = ['barracks', 'armory', 'tech_lab'];
    return (
      <div className="h-[118px] shrink-0 border-t border-red-700/80 bg-[#180d0c] p-2 font-mono overflow-y-auto">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-bold text-amber-200 truncate">{pMeta.superweaponName}</span>
          <span className="text-[9px] text-red-300 uppercase">Tier 3 Rite</span>
        </div>
        <div className="text-[10px] text-stone-200 leading-snug mt-1">{pMeta.superweaponDesc}</div>
        <div className="text-[9px] text-stone-400 mt-0.5">
          Charges automatically while powered ({pMeta.superweaponCooldown}s cooldown).
        </div>
        {renderPrereqChain(swChain)}
      </div>
    );
  };

  return (
    <div className="relative w-full h-full flex-1 min-h-0 flex bg-[#090707] text-stone-200 select-none overflow-hidden">
      <div className="relative flex-1 min-w-0 flex flex-col">
        <div className="h-8 shrink-0 flex items-center justify-between px-3 bg-[#120c0b] border-b border-[#3a241d] text-[11px] font-mono">
          <div className="flex items-center gap-3 min-w-0">
            <span className="uppercase tracking-[0.2em] text-red-400 font-bold">{pMeta.name}</span>
            <span className="text-stone-400">TIME {formatClock(st.elapsed)}</span>
            {pTeam.overchargeTimer > 0 && (
              <span className="px-1.5 py-0.5 bg-red-900/70 border border-red-500 text-amber-200 animate-pulse">
                OVERCHARGE {pTeam.overchargeTimer.toFixed(0)}s
              </span>
            )}
            {pTeam.lowPower && (
              <span className="px-1.5 py-0.5 bg-amber-950/80 border border-amber-500 text-amber-300 animate-pulse">
                LOW BLOOD POWER (50% SPD)
              </span>
            )}
            {isStalled && (
              <span className="px-1.5 py-0.5 bg-stone-900 border border-amber-500/80 text-amber-300">
                STALLED ? 0 BONES
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => toggleManualModal()}
              className={`px-2 py-0.5 border cursor-pointer ${
                showManualModal
                  ? 'border-amber-400 bg-amber-950/60 text-amber-200'
                  : 'border-amber-800/80 text-amber-300 hover:border-amber-400'
              }`}
            >
              Rules [F1]
            </button>
            <button
              type="button"
              onClick={() => {
                const altar = st.buildings.find((b) => b.team === 'player' && b.kind === 'altar');
                if (altar) centerCameraOn(altar.x, altar.y);
              }}
              className="px-2 py-0.5 border border-stone-700 hover:border-stone-400 text-stone-300 cursor-pointer"
            >
              Altar [Space]
            </button>
            <button
              type="button"
              onClick={() => {
                st.paused = !st.paused;
                setShowPauseOverlay(st.paused);
                setHudPulse((n) => n + 1);
              }}
              className="px-2 py-0.5 border border-stone-700 hover:border-red-400 text-stone-300 cursor-pointer"
            >
              Menu [Esc]
            </button>
          </div>
        </div>

        <div ref={canvasWrapRef} className="relative flex-1 min-h-0 overflow-hidden bg-black">
          <canvas
            ref={canvasRef}
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={handleCanvasMouseMove}
            onMouseUp={handleCanvasMouseUp}
            onMouseLeave={() => {
              mouseScreenRef.current.inside = false;
              dragRef.current.active = false;
              panDragRef.current.active = false;
              edgeDwellRef.current = 0;
            }}
            onContextMenu={(e) => e.preventDefault()}
            className={`block w-full h-full ${
              st.placementKind
                ? 'cursor-cell'
                : st.activeTool === 'attack_move' || st.activeTool === 'superweapon'
                  ? 'cursor-crosshair'
                  : st.activeTool === 'sell' || st.activeTool === 'repair'
                    ? 'cursor-pointer'
                    : 'cursor-default'
            }`}
          />

          {activeBanner && (
            <div
              className={`pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 px-3.5 py-1.5 border text-center font-mono shadow-[0_6px_20px_rgba(0,0,0,0.85)] ${activeBanner.colorClass}`}
            >
              <div className="text-[11px] font-bold tracking-wider">{activeBanner.label}</div>
              <div className="text-[10px] opacity-85">{activeBanner.hint}</div>
            </div>
          )}

          {alerts.length > 0 && (
            <div className="absolute top-2 left-2.5 flex flex-col gap-1.5 max-w-[300px] z-10">
              {alerts.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    if (a.placeKind && pTeam.buildingQueue?.readyToPlace && pTeam.buildingQueue.itemId === a.placeKind) {
                      st.placementKind = a.placeKind;
                      st.activeTool = 'normal';
                      setHudPulse((n) => n + 1);
                    } else if (a.wx !== undefined && a.wy !== undefined) {
                      centerCameraOn(a.wx, a.wy);
                    }
                  }}
                  className={`text-left px-2.5 py-1 text-[10px] font-mono border shadow-md cursor-pointer ${
                    a.tone === 'danger'
                      ? 'border-red-500 bg-red-950/90 text-red-100'
                      : a.tone === 'warn'
                        ? 'border-amber-500 bg-amber-950/90 text-amber-100'
                        : 'border-[#6c4738] bg-[#160f0d]/92 text-stone-100'
                  }`}
                >
                  {a.text}
                </button>
              ))}
            </div>
          )}

          {(selUnits.length > 0 || selBld) && (
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-3 px-3 py-2 bg-[#120c0b]/95 border border-[#5c3c2e] shadow-[0_8px_28px_rgba(0,0,0,0.92)] max-w-[92%]">
              {selUnits.length > 0 ? (
                <>
                  {selUnits.length === 1 ? (
                    <>
                      <div className="relative w-12 h-14 shrink-0 border border-stone-700 bg-black flex items-center justify-center overflow-hidden">
                        <img
                          src={assetUrl(pMeta.cardBase)}
                          alt=""
                          className="absolute inset-0 w-full h-full object-cover opacity-55 [image-rendering:pixelated]"
                        />
                        <img
                          src={assetUrl(UNIT_DEFS[selUnits[0].defId].asset)}
                          alt=""
                          className="relative w-10 h-10 object-contain [image-rendering:pixelated]"
                        />
                      </div>
                      <div className="min-w-[160px] max-w-[240px] text-[11px] font-mono">
                        <div className="text-stone-100 font-bold uppercase tracking-wider flex items-center gap-1.5">
                          <span>{UNIT_DEFS[selUnits[0].defId].name}</span>
                          {UNIT_DEFS[selUnits[0].defId].canCrush && (
                            <span className="text-[9px] px-1 bg-red-950 border border-red-700 text-red-300">
                              TRAMPLE
                            </span>
                          )}
                          {UNIT_DEFS[selUnits[0].defId].isAir && (
                            <span className="text-[9px] px-1 bg-sky-950 border border-sky-700 text-sky-300">
                              AIR
                            </span>
                          )}
                        </div>
                        <div className="text-stone-300">
                          HP {Math.ceil(selUnits[0].hp)}/{selUnits[0].maxHp} ? DMG {UNIT_DEFS[selUnits[0].defId].damage}
                        </div>
                        <div className="text-[10px] text-amber-300/90">
                          {formatUnitOrder(selUnits[0])}
                          {selUnits[0].role === 'harvester' &&
                            ` ? Cargo ${Math.floor(selUnits[0].cargo)}/${UNIT_DEFS[selUnits[0].defId].carryCapacity || 90}`}
                        </div>
                        <div className="text-[9px] text-stone-400 truncate">
                          {UNIT_GUIDE[selUnits[0].defId]?.roleTag}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col gap-1">
                      <div className="text-[10px] font-mono text-stone-300 flex items-center justify-between gap-3">
                        <span className="font-bold uppercase tracking-wider text-stone-100">
                          {selUnits.length} Units Selected
                        </span>
                        <span className="text-stone-500">Click: Isolate ? Shift: Type</span>
                      </div>
                      <div className="flex items-center gap-1 flex-wrap max-w-[300px]">
                        {selUnits.slice(0, 10).map((u) => {
                          const frac = Math.max(0, u.hp / u.maxHp);
                          return (
                            <button
                              key={u.id}
                              type="button"
                              title={`${UNIT_DEFS[u.defId].name} (${Math.ceil(u.hp)}/${u.maxHp})`}
                              onClick={(ev) => {
                                for (const other of st.units) {
                                  if (other.team !== 'player') continue;
                                  other.selected = ev.shiftKey
                                    ? other.selected && other.defId === u.defId
                                    : other.id === u.id;
                                }
                                playRtsSfx('select');
                                setHudPulse((n) => n + 1);
                              }}
                              className="relative w-8 h-9 border border-stone-700 hover:border-amber-400 bg-black/75 flex flex-col items-center justify-between p-0.5 cursor-pointer"
                            >
                              <img
                                src={assetUrl(UNIT_DEFS[u.defId].asset)}
                                alt=""
                                className="w-6 h-6 object-contain [image-rendering:pixelated]"
                              />
                              <div className="w-full h-1 bg-stone-900">
                                <div
                                  className={
                                    frac > 0.5
                                      ? 'h-full bg-emerald-400'
                                      : frac > 0.25
                                        ? 'h-full bg-amber-400'
                                        : 'h-full bg-red-500'
                                  }
                                  style={{ width: `${frac * 100}%` }}
                                />
                              </div>
                            </button>
                          );
                        })}
                        {selUnits.length > 10 && (
                          <span className="text-[10px] font-mono text-stone-400 px-1">
                            +{selUnits.length - 10}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 border-l border-stone-800 pl-2.5 shrink-0">
                    <button
                      type="button"
                      title="Attack-Move [A]"
                      onClick={() => {
                        st.placementKind = null;
                        st.activeTool = st.activeTool === 'attack_move' ? 'normal' : 'attack_move';
                        setHudPulse((n) => n + 1);
                      }}
                      className={`flex flex-col items-center px-2 py-1 border text-[9px] font-mono cursor-pointer ${
                        st.activeTool === 'attack_move'
                          ? 'border-red-400 bg-red-900/60 text-white'
                          : 'border-stone-700 bg-black/50 hover:border-stone-400 text-stone-300'
                      }`}
                    >
                      <img src={assetUrl(COMMAND_ICONS.attackMove)} alt="" className="w-5 h-5 [image-rendering:pixelated]" />
                      ATK [A]
                    </button>
                    <button
                      type="button"
                      title="Hold Position [H]"
                      onClick={() => {
                        issueUnitHold(selUnits);
                        playRtsSfx('order');
                        setHudPulse((n) => n + 1);
                      }}
                      className="flex flex-col items-center px-2 py-1 border border-stone-700 bg-black/50 hover:border-stone-400 text-[9px] font-mono text-stone-300 cursor-pointer"
                    >
                      <img src={assetUrl(COMMAND_ICONS.hold)} alt="" className="w-5 h-5 [image-rendering:pixelated]" />
                      HOLD [H]
                    </button>
                    {selUnits.some((u) => u.role === 'harvester') && (
                      <button
                        type="button"
                        title="Send harvesters to nearest Bone Pile or Corpse"
                        onClick={() => {
                          const harv = selUnits.filter((u) => u.role === 'harvester');
                          const nearest = st.resources
                            .filter((r) => r.kind !== 'blood_pool' && r.amount > 0)
                            .sort(
                              (a, b) =>
                                Math.hypot(a.x - harv[0].x, a.y - harv[0].y) -
                                Math.hypot(b.x - harv[0].x, b.y - harv[0].y)
                            )[0];
                          if (nearest) {
                            issueHarvestOrder(st, harv, nearest.id);
                            emitPing(nearest.x, nearest.y, '#f59e0b', 'HARVEST');
                            playRtsSfx('order');
                          }
                        }}
                        className="flex flex-col items-center px-2 py-1 border border-amber-800 bg-amber-950/40 hover:border-amber-400 text-[9px] font-mono text-amber-200 cursor-pointer"
                      >
                        <img src={assetUrl(COMMAND_ICONS.harvest)} alt="" className="w-5 h-5 [image-rendering:pixelated]" />
                        HAUL
                      </button>
                    )}
                    <button
                      type="button"
                      title="March to Sacrifice Pit for burst Bones + Overcharge [X]"
                      onClick={() => {
                        const pit = st.buildings.find((b) => b.team === 'player' && b.kind === 'blood_altar');
                        if (pit) {
                          issueSacrificeOrder(st, selUnits, pit.id);
                          emitPing(pit.x, pit.y, '#dc2626', 'SACRIFICE');
                          playRtsSfx('order');
                        } else {
                          playRtsSfx('low_power');
                          pushAlert('Build a Sacrifice Pit first', 'warn', { ttlMs: 3000 });
                        }
                      }}
                      className="flex flex-col items-center px-2 py-1 border border-red-900/90 bg-red-950/40 hover:border-red-400 text-[9px] font-mono text-red-200 cursor-pointer"
                    >
                      <img src={assetUrl(COMMAND_ICONS.sacrifice)} alt="" className="w-5 h-5 [image-rendering:pixelated]" />
                      SAC [X]
                    </button>
                  </div>
                </>
              ) : selBld ? (
                <>
                  <img
                    src={assetUrl(selBld.asset)}
                    alt=""
                    className="w-11 h-11 object-contain [image-rendering:pixelated] bg-black/60 p-1 border border-stone-700"
                  />
                  <div className="text-[11px] font-mono min-w-[180px] max-w-[290px]">
                    <div className="text-stone-100 font-bold uppercase tracking-wider flex items-center gap-1.5">
                      <span>{BUILDING_DEFS[selBld.kind].name}</span>
                      <span className="text-[9px] text-amber-300/80">
                        T{BUILDING_GUIDE[selBld.kind].tier}
                      </span>
                    </div>
                    <div className="text-stone-300">
                      HP {Math.ceil(selBld.hp)}/{selBld.maxHp}
                      {BUILDING_DEFS[selBld.kind].powerDelta !== 0 && (
                        <span
                          className={
                            BUILDING_DEFS[selBld.kind].powerDelta > 0
                              ? ' text-emerald-400'
                              : ' text-amber-300'
                          }
                        >
                          {' '}
                          ? {BUILDING_DEFS[selBld.kind].powerDelta > 0 ? '+' : ''}
                          {BUILDING_DEFS[selBld.kind].powerDelta} PWR
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-stone-400 leading-tight mt-0.5">
                      {selBld.kind === 'turret' && pTeam.lowPower
                        ? 'OFFLINE ? Build a Sacrifice Pit or claim a Blood Pool.'
                        : selBld.kind === 'barracks' || selBld.kind === 'altar'
                          ? `${BUILDING_GUIDE[selBld.kind].roleTag} ? R-Click map to set Rally Flag`
                          : BUILDING_GUIDE[selBld.kind].summary}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 border-l border-stone-800 pl-2.5 shrink-0">
                    {selBld.kind === 'barracks' && barracksCount > 1 && (
                      <button
                        type="button"
                        disabled={pTeam.primaryBarracksId === selBld.id}
                        onClick={() => {
                          setPrimaryBarracks(st, 'player', selBld.id);
                          setHudPulse((n) => n + 1);
                        }}
                        className={`px-2 py-1.5 border text-[10px] font-mono uppercase ${
                          pTeam.primaryBarracksId === selBld.id
                            ? 'border-amber-500/80 bg-amber-950/50 text-amber-200 cursor-default'
                            : 'border-stone-700 bg-black/50 hover:border-amber-400 text-stone-200 cursor-pointer'
                        }`}
                      >
                        {pTeam.primaryBarracksId === selBld.id ? 'Primary' : 'Set Primary'}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={selBld.hp >= selBld.maxHp}
                      onClick={() => {
                        toggleRepairBuilding(st, 'player', selBld.id);
                        setHudPulse((n) => n + 1);
                      }}
                      className={`px-2 py-1.5 border text-[10px] font-mono uppercase ${
                        selBld.hp >= selBld.maxHp
                          ? 'border-stone-800 text-stone-600 cursor-not-allowed'
                          : selBld.repairing
                            ? 'border-emerald-400 bg-emerald-950/60 text-emerald-200 cursor-pointer'
                            : 'border-stone-700 bg-black/50 hover:border-emerald-400 text-stone-200 cursor-pointer'
                      }`}
                    >
                      {selBld.repairing ? 'Repairing' : 'Repair'}
                    </button>
                    {selBld.kind !== 'altar' && (
                      <button
                        type="button"
                        onClick={() => {
                          if (sellBuilding(st, 'player', selBld.id)) {
                            selectedBuildingIdRef.current = null;
                            setHudPulse((n) => n + 1);
                          }
                        }}
                        className="px-2 py-1.5 border border-amber-800 bg-amber-950/40 hover:border-amber-400 text-[10px] font-mono uppercase text-amber-200 cursor-pointer"
                      >
                        Sell
                      </button>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: CLASSIC RED ALERT SIDEBAR */}
      <aside className="w-[272px] shrink-0 flex bg-[#120c0b] border-l border-[#4a2f25]">
        <div
          className="w-5 shrink-0 bg-[#090606] border-r border-[#33201a] flex flex-col justify-end relative p-0.5"
          title={`Blood Power: +${pTeam.powerProduced} produced / -${pTeam.powerConsumed} consumed`}
        >
          <div
            className={`w-full transition-all duration-200 ${
              pTeam.lowPower
                ? 'bg-red-600 animate-pulse'
                : pTeam.powerProduced - pTeam.powerConsumed < 20
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
            }`}
            style={{ height: `${prodPct}%` }}
          />
          <div
            className="absolute left-0 right-0 h-0.5 bg-red-300 shadow-[0_0_6px_#ef4444]"
            style={{ bottom: `${consPct}%` }}
          />
        </div>

        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <div className="p-2 border-b border-[#3a241d] bg-[#0b0707] flex flex-col items-center">
            <canvas
              ref={miniRef}
              width={MINI_W}
              height={MINI_H}
              onMouseDown={(e) => {
                miniDragRef.current = true;
                panFromMinimap(e);
              }}
              onMouseMove={(e) => {
                if (miniDragRef.current) panFromMinimap(e);
              }}
              onMouseUp={() => {
                miniDragRef.current = false;
              }}
              onMouseLeave={() => {
                miniDragRef.current = false;
              }}
              className="w-[224px] h-[160px] border border-[#5c3c2e] cursor-pointer block"
            />
          </div>

          <div className="grid grid-cols-2 gap-1 px-2.5 py-1.5 border-b border-[#3a241d] bg-[#160e0d] font-mono text-xs">
            <div className="bg-black/60 border border-stone-800 px-2 py-1">
              <div className="text-[9px] uppercase text-stone-400">Bones</div>
              <div className={`text-sm font-bold ${isStalled ? 'text-amber-400' : 'text-stone-100'}`}>
                {Math.floor(pTeam.bones)}
              </div>
            </div>
            <div className="bg-black/60 border border-stone-800 px-2 py-1">
              <div className="text-[9px] uppercase text-stone-400">Blood Pwr</div>
              <div className={`text-sm font-bold ${pTeam.lowPower ? 'text-red-400' : 'text-emerald-400'}`}>
                {pTeam.powerProduced}/{pTeam.powerConsumed}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1 px-2 py-1.5 border-b border-[#3a241d] bg-[#110b0a]">
            <button
              type="button"
              onClick={() => {
                st.placementKind = null;
                st.activeTool = st.activeTool === 'repair' ? 'normal' : 'repair';
                setHudPulse((n) => n + 1);
              }}
              className={`py-1 text-[10px] font-mono uppercase border cursor-pointer ${
                st.activeTool === 'repair'
                  ? 'border-emerald-400 bg-emerald-950/60 text-emerald-200'
                  : 'border-stone-700 bg-black/50 text-stone-300 hover:border-stone-500'
              }`}
            >
              Repair
            </button>
            <button
              type="button"
              onClick={() => {
                st.placementKind = null;
                st.activeTool = st.activeTool === 'sell' ? 'normal' : 'sell';
                setHudPulse((n) => n + 1);
              }}
              className={`py-1 text-[10px] font-mono uppercase border cursor-pointer ${
                st.activeTool === 'sell'
                  ? 'border-amber-400 bg-amber-950/60 text-amber-200'
                  : 'border-stone-700 bg-black/50 text-stone-300 hover:border-stone-500'
              }`}
            >
              Sell 50%
            </button>
            <button
              type="button"
              onMouseEnter={() => setSidebarHover({ kind: 'superweapon' })}
              onMouseLeave={() => setSidebarHover(null)}
              onClick={() => {
                if (!swReady) {
                  playRtsSfx('low_power');
                  return;
                }
                st.placementKind = null;
                st.activeTool = st.activeTool === 'superweapon' ? 'normal' : 'superweapon';
                setHudPulse((n) => n + 1);
              }}
              className={`relative overflow-hidden py-1 text-[10px] font-mono uppercase border ${
                swReady
                  ? 'border-red-400 bg-red-900/70 text-amber-100 animate-pulse cursor-pointer'
                  : 'border-stone-800 bg-black/60 text-stone-400 hover:border-stone-600 cursor-help'
              }`}
            >
              <span
                className="pointer-events-none absolute inset-y-0 left-0 bg-red-700/35"
                style={{ width: `${swPct}%` }}
              />
              <span className="relative">
                {swReady ? 'RITE!' : pTeam.superweapon.unlocked ? `${Math.floor(swPct)}%` : 'RITE ??'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-3 border-b border-[#3a241d] text-[10px] font-mono uppercase">
            {(['buildings', 'units', 'sigils'] as SidebarTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setSidebarTab(tab);
                  setSidebarHover(null);
                }}
                className={`py-1.5 border-r last:border-r-0 border-[#2e1c16] cursor-pointer relative ${
                  sidebarTab === tab
                    ? 'bg-red-950/60 text-amber-200 font-bold'
                    : 'bg-[#0e0908] text-stone-400 hover:text-stone-200'
                }`}
              >
                {tab === 'buildings' ? 'Struct' : tab === 'units' ? 'Units' : 'Sigils'}
                {tab === 'buildings' && pTeam.buildingQueue?.readyToPlace && (
                  <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                )}
              </button>
            ))}
          </div>

          {sidebarTab === 'units' && barracksCount > 1 && (
            <div className="px-2 py-1 bg-[#160f0d] border-b border-[#2e1c16] text-[9px] font-mono text-emerald-400 flex justify-between">
              <span>{barracksCount}x War Camps</span>
              <span>Queue Speed x{prodSpeedMul.toFixed(2)}</span>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-2 grid grid-cols-2 gap-1.5 content-start bg-[#0c0807]">
            {sidebarTab === 'buildings' &&
              BUILDING_ORDER.map((kind: BuildingKind) => {
                const def = BUILDING_DEFS[kind];
                const unlocked = canBuildStructure(st, 'player', kind);
                const job = pTeam.buildingQueue;
                const isThisJob = job?.itemId === kind;
                const ready = Boolean(isThisJob && job?.readyToPlace);
                const pct = isThisJob && job ? Math.round(job.progress * 100) : 0;
                const reqName = def.requires?.[0] ? BUILDING_DEFS[def.requires[0]].name : null;

                return (
                  <button
                    key={kind}
                    type="button"
                    onMouseEnter={() => setSidebarHover({ kind: 'building', id: kind })}
                    onMouseLeave={() => setSidebarHover(null)}
                    onClick={() => {
                      if (ready) {
                        st.placementKind = st.placementKind === kind ? null : kind;
                        st.activeTool = 'normal';
                      } else if (!job && unlocked) {
                        startBuildingJob(st, 'player', kind);
                        playRtsSfx('select');
                      } else if (!unlocked) {
                        playRtsSfx('low_power');
                      }
                      setHudPulse((n) => n + 1);
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      if (isThisJob) {
                        cancelBuildingJob(st, 'player');
                        playRtsSfx('order');
                        setHudPulse((n) => n + 1);
                      }
                    }}
                    className={`relative h-[76px] border flex flex-col items-center justify-between p-1 overflow-hidden text-left ${
                      ready
                        ? st.placementKind === kind
                          ? 'border-emerald-300 bg-emerald-900/55 ring-1 ring-emerald-300 cursor-pointer'
                          : 'border-emerald-400 bg-emerald-950/45 animate-pulse cursor-pointer'
                        : isThisJob
                          ? 'border-amber-400 bg-[#1c1310] cursor-pointer'
                          : unlocked
                            ? 'border-[#4a3026] bg-[#160f0d] hover:border-red-400 cursor-pointer'
                            : 'border-stone-800/70 bg-black/50 opacity-55 hover:opacity-80 cursor-not-allowed'
                    }`}
                  >
                    {isThisJob && !ready && (
                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 bg-amber-500/25"
                        style={{ height: `${pct}%` }}
                      />
                    )}
                    {def.powerDelta !== 0 && (
                      <span
                        className={`absolute top-0.5 left-1 text-[8px] font-mono ${
                          def.powerDelta > 0 ? 'text-emerald-400' : 'text-stone-400'
                        }`}
                      >
                        {def.powerDelta > 0 ? `+${def.powerDelta}` : def.powerDelta}P
                      </span>
                    )}
                    <img
                      src={assetUrl(def.assetByFaction[pTeam.faction])}
                      alt={def.name}
                      className="relative w-9 h-9 object-contain [image-rendering:pixelated] mt-1"
                    />
                    <div className="relative w-full flex items-center justify-between text-[9px] font-mono leading-none">
                      <span className="truncate text-stone-200">{def.name}</span>
                      <span className="text-amber-300">{def.cost}</span>
                    </div>
                    {!unlocked && reqName && (
                      <span className="absolute inset-x-0 bottom-4 text-center bg-black/85 text-[8px] font-mono text-red-300 py-0.5">
                        Req: {reqName}
                      </span>
                    )}
                    {ready && (
                      <span className="absolute top-0.5 right-0.5 px-1 bg-emerald-500 text-[8px] font-mono font-bold text-black">
                        {st.placementKind === kind ? 'PLACING' : 'PLACE'}
                      </span>
                    )}
                    {isThisJob && !ready && (
                      <span className="absolute top-0.5 right-0.5 px-1 bg-black/85 text-[8px] font-mono text-amber-300">
                        {pTeam.bones < 1 ? 'WAIT' : `${pct}%`}
                      </span>
                    )}
                  </button>
                );
              })}

            {sidebarTab === 'units' &&
              FACTION_ROSTER[pTeam.faction].map((defId) => {
                const def = UNIT_DEFS[defId];
                const unlocked = canTrainUnit(st, 'player', defId);
                const job = pTeam.unitQueue;
                const isActive = job?.itemId === defId;
                const queuedCount =
                  (isActive ? 1 : 0) + pTeam.unitQueueBacklog.filter((id) => id === defId).length;
                const pct = isActive && job ? Math.round(job.progress * 100) : 0;
                const reqName = def.requires?.[0] ? BUILDING_DEFS[def.requires[0]].name : null;

                return (
                  <button
                    key={defId}
                    type="button"
                    onMouseEnter={() => setSidebarHover({ kind: 'unit', id: defId })}
                    onMouseLeave={() => setSidebarHover(null)}
                    onClick={() => {
                      if (!unlocked) {
                        playRtsSfx('low_power');
                        return;
                      }
                      if (startUnitJob(st, 'player', defId)) {
                        playRtsSfx('select');
                        setHudPulse((n) => n + 1);
                      }
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      if (queuedCount > 0) {
                        cancelUnitJob(st, 'player', defId);
                        playRtsSfx('order');
                        setHudPulse((n) => n + 1);
                      }
                    }}
                    className={`relative h-[76px] border flex flex-col items-center justify-between p-1 overflow-hidden ${
                      isActive
                        ? 'border-red-400 bg-[#1e1210] cursor-pointer'
                        : unlocked
                          ? 'border-[#4a3026] bg-[#160f0d] hover:border-red-400 cursor-pointer'
                          : 'border-stone-800/70 bg-black/50 opacity-55 hover:opacity-80 cursor-not-allowed'
                    }`}
                  >
                    <img
                      src={assetUrl(pMeta.cardBase)}
                      alt=""
                      className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-20 [image-rendering:pixelated]"
                    />
                    {isActive && (
                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 bg-red-600/30"
                        style={{ height: `${pct}%` }}
                      />
                    )}
                    {(def.canCrush || def.isAir) && (
                      <span className="absolute top-0.5 left-1 text-[7px] font-mono uppercase text-stone-300 bg-black/75 px-0.5">
                        {def.isAir ? 'AIR' : 'CRUSH'}
                      </span>
                    )}
                    <img
                      src={assetUrl(def.asset)}
                      alt={def.name}
                      className="relative w-9 h-9 object-contain [image-rendering:pixelated] mt-1"
                    />
                    <div className="relative w-full flex items-center justify-between text-[9px] font-mono leading-none">
                      <span className="truncate text-stone-200">{def.name}</span>
                      <span className="text-amber-300">{def.cost}</span>
                    </div>
                    {!unlocked && reqName && (
                      <span className="absolute inset-x-0 bottom-4 text-center bg-black/85 text-[8px] font-mono text-red-300 py-0.5">
                        Req: {reqName}
                      </span>
                    )}
                    {queuedCount > 0 && (
                      <span className="absolute top-0.5 right-0.5 px-1 bg-black/85 text-[9px] font-mono font-bold text-amber-300">
                        {isActive ? (pTeam.bones < 1 ? 'WAIT' : `${pct}%`) : ''}
                        {queuedCount > 1 ? ` x${queuedCount}` : ''}
                      </span>
                    )}
                  </button>
                );
              })}

            {sidebarTab === 'sigils' &&
              SIGIL_ORDER.map((sid: SigilUpgradeId) => {
                const def = SIGIL_DEFS[sid];
                const done = pTeam.unlockedSigils[sid];
                const isActive = pTeam.sigilQueue?.itemId === sid;
                const avail = canResearchSigil(st, 'player', sid);
                const pct = isActive && pTeam.sigilQueue ? Math.round(pTeam.sigilQueue.progress * 100) : 0;
                const reqName = BUILDING_DEFS[def.requires].name;

                return (
                  <button
                    key={sid}
                    type="button"
                    onMouseEnter={() => setSidebarHover({ kind: 'sigil', id: sid })}
                    onMouseLeave={() => setSidebarHover(null)}
                    onClick={() => {
                      if (!avail) {
                        if (!done) playRtsSfx('low_power');
                        return;
                      }
                      if (startSigilJob(st, 'player', sid)) {
                        playRtsSfx('select');
                        setHudPulse((n) => n + 1);
                      }
                    }}
                    className={`relative h-[82px] border flex flex-col items-center justify-between p-1.5 overflow-hidden ${
                      done
                        ? 'border-emerald-600/80 bg-emerald-950/30'
                        : isActive
                          ? 'border-amber-400 bg-[#1d1410]'
                          : avail
                            ? 'border-[#4a3026] bg-[#160f0d] hover:border-amber-400 cursor-pointer'
                            : 'border-stone-800/70 bg-black/50 opacity-55 hover:opacity-80 cursor-not-allowed'
                    }`}
                  >
                    {isActive && (
                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 bg-amber-500/25"
                        style={{ height: `${pct}%` }}
                      />
                    )}
                    <img
                      src={assetUrl(def.iconAsset)}
                      alt={def.name}
                      className="relative w-8 h-8 object-contain [image-rendering:pixelated]"
                    />
                    <div className="relative text-[9px] font-mono text-center leading-tight text-stone-200">
                      {def.name}
                    </div>
                    <div className="relative text-[8px] font-mono text-amber-300">
                      {done
                        ? 'ETCHED'
                        : isActive
                          ? pTeam.bones < 1
                            ? 'WAIT'
                            : `${pct}%`
                          : avail
                            ? `${def.cost} B`
                            : `Req: ${reqName}`}
                    </div>
                  </button>
                );
              })}
          </div>

          {renderInspectorPanel()}
        </div>
      </aside>

      {/* IN-MATCH FIELD MANUAL MODAL */}
      {showManualModal && (
        <div className="absolute inset-0 z-[35] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-[700px] p-5 border border-[#5c3c2e] bg-[#130c0b] shadow-[0_24px_60px_rgba(0,0,0,0.95)] space-y-4">
            <div className="flex items-center justify-between border-b border-[#3a241d] pb-2.5">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.28em] text-red-400">
                  Skirmish Paused
                </div>
                <div className="font-serif text-lg uppercase tracking-[0.22em] text-stone-100">
                  Occult Skirmish Field Manual
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleManualModal(false)}
                className="px-3 py-1 text-xs font-mono uppercase border border-red-500/80 bg-red-900/70 hover:bg-red-800 text-stone-100 cursor-pointer"
              >
                Close [Esc]
              </button>
            </div>
            <FieldManualContent tab={manualTab} setTab={setManualTab} st={st} />
          </div>
        </div>
      )}

      {showPauseOverlay && !showManualModal && !st.winner && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 backdrop-blur-sm">
          <div className="w-[320px] p-5 border border-[#5c3c2e] bg-[#130c0b] text-center space-y-3">
            <div className="font-serif text-lg uppercase tracking-[0.25em] text-stone-100">
              Skirmish Paused
            </div>
            <button
              type="button"
              onClick={() => {
                st.paused = false;
                setShowPauseOverlay(false);
                setHudPulse((n) => n + 1);
              }}
              className="w-full py-2 font-mono text-xs uppercase tracking-widest bg-red-900/75 hover:bg-red-800 border border-red-500 text-stone-100 cursor-pointer"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={() => {
                setShowPauseOverlay(false);
                setShowManualModal(true);
              }}
              className="w-full py-2 font-mono text-xs uppercase tracking-widest bg-black/60 hover:border-amber-400 border border-amber-800/80 text-amber-200 cursor-pointer"
            >
              Field Manual &amp; Factions
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !edgeScrollEnabled;
                edgeScrollRef.current = next;
                edgeDwellRef.current = 0;
                setEdgeScrollEnabled(next);
              }}
              className="w-full py-2 font-mono text-xs uppercase tracking-widest bg-black/60 hover:border-stone-400 border border-stone-700 text-stone-300 cursor-pointer"
            >
              Edge Scroll: {edgeScrollEnabled ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="w-full py-2 font-mono text-xs uppercase tracking-widest bg-black/60 hover:border-stone-400 border border-stone-700 text-stone-300 cursor-pointer"
            >
              Change Factions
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

      {st.winner && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="w-[400px] p-6 border border-[#5c3c2e] bg-[#140c0b] text-center space-y-4 shadow-[0_24px_60px_rgba(0,0,0,0.95)]">
            <div
              className={`font-serif text-2xl uppercase tracking-[0.28em] ${
                st.winner === 'player' ? 'text-amber-300' : 'text-red-500'
              }`}
            >
              {st.winner === 'player' ? 'Dominion Claimed' : 'Altar Fallen'}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono text-left bg-black/50 border border-stone-800 p-3">
              <div className="text-stone-400">Duration:</div>
              <div className="text-right text-stone-100">{formatClock(st.elapsed)}</div>
              <div className="text-stone-400">Bones Harvested:</div>
              <div className="text-right text-stone-100">{pTeam.stats.bonesHarvested}</div>
              <div className="text-stone-400">Units Trained / Lost:</div>
              <div className="text-right text-stone-100">
                {pTeam.stats.unitsTrained} / {pTeam.stats.unitsLost}
              </div>
              <div className="text-stone-400">Structures Razed:</div>
              <div className="text-right text-stone-100">{pTeam.stats.buildingsDestroyed}</div>
              <div className="text-stone-400">Sacrifices Offered:</div>
              <div className="text-right text-stone-100">{pTeam.stats.sacrifices}</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => startSkirmish(playerFaction, enemyFaction)}
                className="py-2.5 font-mono text-xs uppercase tracking-widest bg-red-900/80 hover:bg-red-800 border border-red-500 text-stone-100 cursor-pointer"
              >
                Rematch
              </button>
              <button
                type="button"
                onClick={onExit}
                className="py-2.5 font-mono text-xs uppercase tracking-widest bg-black/60 hover:border-stone-400 border border-stone-700 text-stone-300 cursor-pointer"
              >
                Return to Altar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
