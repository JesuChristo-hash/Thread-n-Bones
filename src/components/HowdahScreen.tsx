import React, { useCallback, useEffect, useRef, useState } from 'react';
import { playSound } from '../audio/ChiptuneAudio';
import type { SoundEffectType } from '../audio/ChiptuneAudio';
import {
  BODY_BPM_MAX, BODY_BPM_MIN, BODY_CLOT_BPM, BODY_COLLAPSE_TIME, BODY_FALTER_STRAIN,
  BODY_LITRES_PER_BLOOD, BODY_LOW_O2_WARN, BODY_STRAIN_BPM,
  BREATH_CHOKE, CREW_HP, DOOR_CHEW_TIME, DOOR_ROT_MULT, FOE_ROSTER, ORGANS,
  RACE_ASH_KILL_MARROW, RACE_CHOKE_LEAD, RACE_RUINED_LEGS_CHARGE_MULT, RACE_START_LEAD, RACE_WARN_LEAD,
  SPUR_BLOOD_COST, SPUR_COOLDOWN, SPUR_DURATION, SPUR_GAIN,
  TRADES, WEAPONS, YOUR_BEAST, MASTERY_STATIONS, MASTERY_XP_RANK1, MASTERY_XP_RANK2, MasteryStation, getOrganDoes,
} from '../utils/howdah/howdahDefs';
import type { BeastDef, OrganId, PulseOrgan, Side, WeaponId } from '../utils/howdah/howdahDefs';
import {
  FIXED_DT, aimWeapon, changePulse, createFight, cycleVesselClamp, feedCrew, getDodge, getDoors, getFeedBlood, getFeedRefusal,
  getGaitLabel, getHitChance, getMaxScab, getPulseRefusal, getRoom, getRotStarvesAt, getSparePulse, getSpurRefusal,
  getStride, getWant, getWeaponRefusal,
  isBlind, isCharged, isCrewed, isDoorClosed, orderCrew, orderRescueCrew, setHeartRate, setVesselClamp, spurBeast, stepFight, toggleAllValves, toggleDoor, toggleWeapon,
  useTincture, getCrewMasteryRank, getStationMasteryRank, isMasteryStation, orderCrewGroup, returnToStations, saveStations, closeAllVents, getVents, isVentOpen, toggleVent } from '../utils/howdah/howdahEngine';
import type { Beast, Crew, Fight, SoundCue } from '../utils/howdah/howdahEngine';
import { GRAFTS } from '../utils/howdah/howdahGrafts';
import type { GraftId } from '../utils/howdah/howdahGrafts';
import type { EventChoice, RoadEvent } from '../utils/howdah/howdahEvents';
import {
  HOWDAH_RACE_SAVE_KEY, HOWDAH_SAVE_KEY,
  WEATHER_PROFILES, applyCampAction, applyRunGraft, clearRunState, consumeTincture, createFreshRun, enterLegFight, getActiveNode,
  getActiveRoadEvent, getLegFightSpec, getStageWeather, isAwaitingLegFight,
  loadRunState, openRouteMap, recordAshVictory, recordEventChoice, recordFightVictory, resolveGraftOffers, saveRunState,
  selectRouteNode, skipRunGraft, GRAFT_BUTCHER_MARROW, SERVICE_SPECS, UPGRADE_ORGANS, UPGRADE_SPECS, buyRunService, calcVictoryMarrow, getOrganUpgradeCost, getReachableNodeIds, getServiceDisabledReason, upgradeRunOrgan, RunNodeKind, ServiceId, UpgradeOrgan } from '../utils/howdah/howdahRun';
import type { CampAction, RouteNode, RunState, TinctureId } from '../utils/howdah/howdahRun';
import { CELL, FIELD_H, FIELD_W, LEFT, TOP, drawFight, getRoomRect, paintBackdrop, paintBody } from './howdah/howdahDraw';
import type { Picture } from './howdah/howdahDraw';
import { MAX_LEAD_SLIDE_RATE, drawRaceFight, hitTestRacePoint } from './howdah/howdahRaceDraw';
import type { RaceHit } from './howdah/howdahRaceDraw';
import { BODY_FIELD_H, BODY_FIELD_W, drawBodyFight, hitTestBodyPoint } from './howdah/howdahBodyDraw';
import type { BodyHit } from './howdah/howdahBodyDraw';
import { COLLAPSE_DURATION, HowdahAnim } from './howdah/howdahAnim';
import { getCrewSprite, getOrganSprite, getShotSprite, getUiIcon, shotKindFor } from './howdah/howdahSprites';
import type { OrganState, UiIconKind } from './howdah/howdahSprites';

const CUE_SOUNDS: Record<SoundCue, SoundEffectType> = {
  shoot: 'bone', hit: 'hit', heavy: 'heavy_hit', scab: 'armor', miss: 'flip', ticks: 'needle_stitch',
  feed: 'cauldron_devour', dead: 'sacrifice', mended: 'play', falter: 'talisman_prick', air_alarm: 'item_bone_horn',
};
const PULSE_ROWS: PulseOrgan[] = ['lungs', 'gut', 'scab', 'legs', 'crop'];
const SLOT_KEYS = ['1', '2', '3', '4'];
const HEAD = "font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em]";
const BTN = 'cursor-pointer border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffe2a0]';

type ScreenPhase = 'brief' | 'fight' | 'graft' | 'event' | 'event_result' | 'route' | 'camp';

const SPRITE_URLS = new WeakMap<HTMLCanvasElement, string>();
const spriteUrl = (cv: HTMLCanvasElement): string => {
  let url = SPRITE_URLS.get(cv);
  if (!url) {
    url = cv.toDataURL();
    SPRITE_URLS.set(cv, url);
  }
  return url;
};

const GRAFT_SPECIMENS: Record<GraftId, () => HTMLCanvasElement> = {
  bile_bladder: () => getShotSprite('rot'),
  ossified_hide: () => getOrganSprite('scab', 'pow', 0),
  spine_sac: () => getShotSprite('bone'),
  stalk_eyes: () => getOrganSprite('eye', 'pow', 0),
  parasite_twin: () => getCrewSprite('hand', 0, 'you'),
  twin_heart: () => getOrganSprite('heart', 'pow', 1),
  brood_sac: () => getShotSprite('ticks'),
  rotting_furnace: () => getUiIcon('rot'),
  tallow_gland: () => getUiIcon('scab'),
  black_maw: () => getOrganSprite('maw', 'pow', 0),
  blood_crop: () => getOrganSprite('crop', 'pow', 0),
  needle_eye: () => getOrganSprite('eye', 'pow', 1),
};

const weaponBarColour = (id: WeaponId, ready: boolean): string => {
  const def = WEAPONS[id];
  if (def.ticks) return ready ? '#ffade0' : '#cc3b90';
  if (def.rot) return ready ? '#e8ff99' : '#8cc42d';
  if (def.pierce) return ready ? '#ffd9bf' : '#e3493b';
  return ready ? '#fff4c7' : '#d6a458';
};

const ORGAN_SHORT: Record<PulseOrgan, string> = {
  lungs: 'Lungs',
  gut: 'Gut',
  scab: 'Scab',
  legs: 'Legs',
  crop: 'Crop',
};

const weaponTag = (id: WeaponId): { text: string; cls: string } => {
  const d = WEAPONS[id];
  if (d.ticks) return { text: `${d.ticks} TICK${d.ticks > 1 ? 'S' : ''}`, cls: 'bg-[#3b122b] border-[#bd3b88] text-[#ffb5e2]' };
  if (d.rot) return { text: d.rot >= 1 ? 'ROT' : `${Math.round(d.rot * 100)}% ROT`, cls: 'bg-[#22300d] border-[#78a629] text-[#d6ff66]' };
  if (d.pierce) return { text: `${d.damage} PRC`, cls: 'bg-[#3d1514] border-[#bd453a] text-[#ffbaa8]' };
  return { text: d.shots > 1 ? `${d.shots}×${d.damage}` : `${d.damage} DMG`, cls: 'bg-[#2a1f18] border-[#6e543e] text-[#f2e2c2]' };
};

const MASTERY_LABELS: Record<MasteryStation, string> = {
  eye: 'EYE',
  gut: 'GUT',
  scab: 'SCAB',
  legs: 'LEGS',
};

// Consolidated 3 primary visual states (Combat / Repair / Manning) + quiet transit states
const TASK_META: Record<Crew['task'], { group: string; label: string; sym: string; colour: string; icon?: UiIconKind }> = {
  fight:   { group: 'Combat',  label: 'Combat (fighting ticks)',   sym: '⚔', colour: '#ff6ec7', icon: 'ticks' },
  burn:    { group: 'Repair',  label: 'Repair (extinguishing rot)',  sym: '+', colour: '#7ae072', icon: 'mend' },
  staunch: { group: 'Repair',  label: 'Repair (staunching bleed)',   sym: '+', colour: '#7ae072', icon: 'mend' },
  mend:    { group: 'Repair',  label: 'Repair (mending chamber)',    sym: '+', colour: '#7ae072', icon: 'mend' },
  crew:    { group: 'Manning', label: 'Manning station',             sym: '◆', colour: '#ebc25b' },
  heal:    { group: 'Healing', label: 'Healing in Crop',             sym: '+', colour: '#9be894' },
  fated:   { group: 'Maw',     label: 'Marching to Maw',             sym: '×', colour: '#ff3b30', icon: 'skull' },
  walk:      { group: 'Moving',    label: 'Moving chambers',             sym: '→', colour: '#f2cf88' },
  rescue:    { group: 'Rescue',    label: 'Dragging fallen crew to Crop', sym: '✚', colour: '#ffe2a0', icon: 'mend' },
  collapsed: { group: 'Collapsed', label: 'Collapsed — drag to Crop',    sym: '!', colour: '#ff473d', icon: 'bleed' },
  idle:      { group: 'Idle',      label: 'Standing by',                 sym: '·', colour: '#7a695c' },
};

const PixelImg = ({ cv, w, h, alt = '', className = '' }: { cv: HTMLCanvasElement; w: number; h: number; alt?: string; className?: string }) => (
  <img
    src={spriteUrl(cv)}
    width={w}
    height={h}
    alt={alt}
    draggable={false}
    className={`shrink-0 pointer-events-none select-none [image-rendering:pixelated] ${className}`}
  />
);

const Bar = ({
  value, max, colour, label, sub, marks,
}: {
  value: number; max: number; colour: string; label: string; sub?: string;
  marks?: Array<{ pct: number; colour: string; title: string }>;
}) => (
  <div className="relative h-5 w-full shrink-0 bg-[#0a0605]/90 border border-[#7a5436] shadow-[inset_0_2px_6px_rgba(0,0,0,0.92)] overflow-hidden" role="meter" aria-label={label} aria-valuenow={Math.ceil(value)} aria-valuemax={max}>
    <div className="absolute inset-0 origin-left" style={{ background: `linear-gradient(180deg, ${colour} 0%, rgba(0,0,0,0.44) 135%)`, transform: `scaleX(${Math.max(0, Math.min(1, value / max))})` }} />
    <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-white/20" />
    {marks?.map((m, i) => (
      <div key={i} title={m.title} className="absolute bottom-0 z-10 pointer-events-none flex flex-col items-center -translate-x-1/2" style={{ left: `${m.pct}%` }}>
        <span className="w-[2px] h-[3px]" style={{ background: m.colour }} />
        <span className="w-0 h-0 border-l-[3px] border-r-[3px] border-b-[3px] border-l-transparent border-r-transparent" style={{ borderBottomColor: m.colour }} />
      </div>
    ))}
    <div className="absolute inset-0 flex items-center justify-between px-2 text-[11px] font-semibold text-white [text-shadow:0_1px_2px_#000]">
      <span className="truncate">{label}{sub ? <span className="ml-1 text-[9.5px] font-semibold tracking-[-0.01em] text-[#ffd8a8]">{sub}</span> : null}</span>
      <span className="tabular-nums ml-2 shrink-0">{Math.ceil(value)}/{max}</span>
    </div>
  </div>
);

const CrossingTrack = ({ route, activeNodeId }: { route: RouteNode[][]; activeNodeId: string }) => (
  <div className="flex items-center gap-1 mb-4 pb-3 border-b border-[#4a3224]">
    {route.map((col, idx) => {
      const node = col[0];
      if (!node) return null;
      const isActive = col.some((n) => n.id === activeNodeId);
      const isCleared = col.some((n) => n.cleared);
      const beastName = (FOE_ROSTER[idx]?.name ?? node.label).replace(/^The /, '');
      return (
        <React.Fragment key={node.id}>
          <div
            title={`${idx + 1}. ${FOE_ROSTER[idx]?.name ?? node.label} (${WEATHER_PROFILES[node.weather].label})`}
            className={`flex items-center gap-1.5 px-2 py-1 border text-[10.5px] font-bold tracking-[0.04em] ${
              isActive
                ? 'bg-[#361d15] border-[#ebc25b] text-[#fff2b8]'
                : isCleared
                  ? 'bg-[#192416] border-[#4e9154] text-[#9be894]'
                  : node.kind === 'boss'
                    ? 'bg-[#211010] border-[#8c2f27] text-[#e69b8e]'
                    : 'bg-[#120b09] border-[#452e22] text-[#9c8b7a]'
            }`}
          >
            <span className="tabular-nums">{idx + 1}</span>
            <span className="hidden sm:inline truncate max-w-[78px]">{beastName}</span>
          </div>
          {idx < route.length - 1 && (
            <span className={`h-[1px] flex-1 ${isCleared ? 'bg-[#4e9154]' : 'bg-[#452e22]'}`} />
          )}
        </React.Fragment>
      );
    })}
  </div>
);

const NODE_STYLE: Record<RunNodeKind, { badge: string; border: string; bg: string; tag: string }> = {
  hunt:    { badge: 'text-[#ffe2a0] border-[#8a5c32] bg-[#24160e]', border: 'border-[#ba8332]', bg: 'bg-[#1a110d]', tag: 'HUNT' },
  hazard:  { badge: 'text-[#ffd099] border-[#c46321] bg-[#36180a]', border: 'border-[#e37d2b]', bg: 'bg-[#21110a]', tag: 'HAZARD' },
  event:   { badge: 'text-[#bfefff] border-[#4e8a9c] bg-[#10242b]', border: 'border-[#6ea8ba]', bg: 'bg-[#101c21]', tag: 'OMEN' },
  surgeon: { badge: 'text-[#9be894] border-[#4e9154] bg-[#132615]', border: 'border-[#6bb864]', bg: 'bg-[#121f13]', tag: 'SURGEON' },
  shrine:  { badge: 'text-[#fff2b8] border-[#ba8332] bg-[#2e2010]', border: 'border-[#ebc25b]', bg: 'bg-[#1f170e]', tag: 'SHRINE' },
  boss:    { badge: 'text-[#ffaba0] border-[#c43429] bg-[#3b100d]', border: 'border-[#e3493b]', bg: 'bg-[#260d0b]', tag: 'SOVEREIGN' },
};

const BeastStrip = ({ b, marrow }: { b: BeastDef; marrow?: number }) => {
  const blood = b.startBlood ?? b.blood;
  const grafts = (b.grafts ?? []).map((id) => GRAFTS[id as GraftId]?.name ?? id);
  return (
    <div className="mb-4 px-3 py-2 bg-[#0c0807]/90 border border-[#5c3e2b] text-[12px] text-[#d6c6ac] space-y-1.5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
        <span className="flex items-center gap-1.5">
          <PixelImg cv={getUiIcon('bleed')} w={14} h={14} />
          <b className="text-[#ff8a7a]">Blood:</b> {blood}/{b.blood}
        </span>
        {typeof marrow === 'number' && (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#24180d] border border-[#ba8332] text-[#fff2b8] font-bold">
            <span className="text-[#ebc25b]">◆</span> {marrow} Marrow
          </span>
        )}
        <span className="flex flex-wrap items-center gap-2">
          {b.crew.map((c, idx) => (
            <span key={idx} className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#1a110e] border border-[#473024]">
              <PixelImg cv={getCrewSprite(c.trade, 0, 'you')} w={14} h={16} />
              <b className="text-[#ffe2a0]">{c.name}</b>
              <span className="text-[#b8a58c]">{c.hp ?? CREW_HP}</span>
            </span>
          ))}
        </span>
      </div>
      {grafts.length > 0 && (
        <div className="text-[11.5px]"><b className="text-[#ebc25b]">Stitched Grafts:</b> {grafts.join(' · ')}</div>
      )}
    </div>
  );
};

/** Populates the worst-case crowded room (?howdah&race&crowded) for readability verification. */
function applyCrowdedStressState(f: Fight) {
  f.you.lead = 18;
  f.foe.lead = 21;
  f.you.breath = 44;
  f.you.breathSynced = 44;
  f.foe.breath = 52;
  f.foe.breathSynced = 52;
  const yh = getRoom(f.you, 'heart');
  yh.hp = 2; yh.rot = 68; yh.wound = 100; yh.air = 18;
  f.you.crew[0] = { ...f.you.crew[0], room: 'heart', dest: 'heart', path: [], x: 3.5, y: 1.72, hp: 72, task: 'fight' };
  f.you.crew[1] = { ...f.you.crew[1], room: 'heart', dest: 'heart', path: [], x: 4.0, y: 1.72, hp: 84, task: 'staunch' };
  f.you.crew[2] = { ...f.you.crew[2], room: 'heart', dest: 'heart', path: [], x: 4.5, y: 1.72, hp: 56, task: 'burn' };
  f.you.crew[3] = {
    ...f.you.crew[3], room: 'throat', dest: 'heart', x: 5.8, y: 1.5, hp: 90, task: 'walk',
    path: [{ x: 5.0, y: 1.5, room: 'heart' }, { x: 4.2, y: 1.72, room: 'heart' }],
  };
  f.you.ticks.push(
    { id: 9101, hp: 32, room: 'heart', x: 4.3, y: 1.42, chew: 0, path: [], lunge: 0 },
    { id: 9102, hp: 40, room: 'heart', x: 4.7, y: 1.42, chew: 0, path: [], lunge: 0 },
  );
  const fh = getRoom(f.foe, 'heart');
  fh.hp = 2; fh.rot = 62; fh.wound = 100; fh.air = 19;
  f.foe.crew.forEach((c, idx) => {
    f.foe.crew[idx] = { ...c, room: 'heart', dest: 'heart', path: [], x: 2.5 + idx * 0.4, y: 1.72, hp: 64 + idx * 10, task: 'fight' };
  });
  f.foe.ticks.push(
    { id: 9201, hp: 28, room: 'heart', x: 3.3, y: 1.42, chew: 0, path: [], lunge: 0 },
    { id: 9202, hp: 40, room: 'heart', x: 3.7, y: 1.42, chew: 0, path: [], lunge: 0 },
  );
  if (f.foe.weapons[1]) {
    f.foe.weapons[1].on = true;
    f.foe.weapons[1].fed = true;
    f.foe.weapons[1].target = 'heart';
    f.foe.weapons[1].charge = WEAPONS[f.foe.weapons[1].id].charge * 0.9;
  }
  if (f.you.weapons[0]) f.you.weapons[0].target = 'heart';
  f.log.push({ id: 9300, at: 0, text: 'Ash smoke floods Mother Tallow’s lungs!', tone: 'bad' });
}

export default function HowdahScreen({ onExit }: { onExit: () => void }) {
  const [modeFlags] = useState(() => {
    if (typeof window === 'undefined') return { race: false, crowded: false, body: false, nolabels: false };
    const q = new URLSearchParams(window.location.search);
    const body = q.has('body');
    const race = !body && q.has('race');
    return { race, crowded: race && q.has('crowded'), body, nolabels: body && (q.has('nolabels') || q.has('clean')) };
  });
  const bodyMode = modeFlags.body;
  const raceMode = modeFlags.race;
  const crowdedMode = modeFlags.crowded;
  const saveKey = raceMode ? HOWDAH_RACE_SAVE_KEY : HOWDAH_SAVE_KEY;

  const [initialSaved] = useState<RunState | null>(() => (crowdedMode || bodyMode ? null : loadRunState(saveKey)));
  const [savedRun, setSavedRun] = useState<RunState | null>(initialSaved);
  const [run, setRun] = useState<RunState>(() => initialSaved ?? createFreshRun());
  const [phase, setPhase] = useState<ScreenPhase>(crowdedMode || bodyMode ? 'fight' : 'brief');
  const [roadEvent, setRoadEvent] = useState<RoadEvent | null>(null);
  const [paused, setPaused] = useState(crowdedMode || (bodyMode && !modeFlags.nolabels));
  const [bodyIntroOpen, setBodyIntroOpen] = useState(bodyMode && !modeFlags.nolabels);
  const [collapseDone, setCollapseDone] = useState(false);
  const [selected, setSelected] = useState<number[]>(() => (crowdedMode ? [0] : []));
  const [aiming, setAiming] = useState<number | null>(null);
  const [hover, setHover] = useState<Picture['hover']>(null);
  const [hoverDoor, setHoverDoor] = useState<string | null>(null);
  const [hoverVent, setHoverVent] = useState<OrganId | null>(null);
  const [raceHover, setRaceHover] = useState<RaceHit>(null);
  const [bodyHover, setBodyHover] = useState<BodyHit>(null);
  const [hideLabels, setHideLabels] = useState<boolean>(modeFlags.nolabels);
  const [bodyAimDragTo, setBodyAimDragTo] = useState<{ x: number; y: number } | null>(null);
  const [bodyClampDrag, setBodyClampDrag] = useState<PulseOrgan | null>(null);
  const [bodyHeartDragBpm, setBodyHeartDragBpm] = useState<number | null>(null);
  const [hubTab, setHubTab] = useState<'map' | 'bay'>('map');
  const [previewNodeId, setPreviewNodeId] = useState<string | null>(null);
  const [hoverExtra, setHoverExtra] = useState<
    | { kind: 'weapon'; slot: number }
    | { kind: 'crew'; id: number }
    | { kind: 'tincture'; id: TinctureId }
    | { kind: 'valves' }
    | { kind: 'vents' }
    | { kind: 'spur' }
    | { kind: 'stations'; mode: 'save' | 'return' }
    | null
  >(null);
  const battlefieldRef = useRef<HTMLDivElement>(null);
  const dragOriginRef = useRef<{ x: number; y: number; additive: boolean } | null>(null);
  const justDraggedRef = useRef(false);
  const [dragBox, setDragBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [feedAsk, setFeedAsk] = useState<number | null>(null);
  const [leaveAsk, setLeaveAsk] = useState(false);
  const [notice, setNotice] = useState<{ text: string; until: number } | null>(null);
  const [, redraw] = useState(0);
  const refresh = useCallback(() => redraw((n) => n + 1), []);

  const fight = useRef<Fight>(null as unknown as Fight);
  if (!fight.current) {
    if (bodyMode) {
      fight.current = createFight(run.seed, YOUR_BEAST, FOE_ROSTER[0], 'ash_clear', true, true);
    } else {
      const spec = getLegFightSpec(run);
      fight.current = createFight(run.seed, run.beast, spec.foe, spec.weather, raceMode);
      if (crowdedMode) applyCrowdedStressState(fight.current);
    }
  }
  const raceDisplayLeadRef = useRef<Record<Side, number>>({ you: fight.current.you.lead, foe: fight.current.foe.lead });
  const raceScrollRef = useRef(0);
  const ecgRef = useRef<HTMLCanvasElement>(null);
  const ecgSamplesRef = useRef<number[]>([]);
  const ecgPhaseRef = useRef(0);
  const bodyBeatRef = useRef(0.4);
  const bodyBleedSndRef = useRef(1.5);
  const bodyBeatToggleRef = useRef(false);
  const bodyAirSndRef = useRef(1.2);
  const bodyAimMissUntilRef = useRef(0);
  const bodyPointerRef = useRef<{ x: number; y: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<HowdahAnim | null>(null);
  if (!animRef.current) {
    const anim = new HowdahAnim();
    const initWeather = getStageWeather(run);
    const prof = WEATHER_PROFILES[initWeather];
    anim.setWeather(initWeather, prof.intensity, prof.windX);
    animRef.current = anim;
  }

  const s = fight.current;
  const { you, foe } = s;
  const showVents = hoverExtra?.kind === 'vents';
  const live = useRef({
    phase, paused, bodyIntroOpen, collapseDone, selected, aiming, hover, hoverDoor, hoverVent, raceHover,
    bodyHover, hideLabels, bodyAimDragTo, bodyClampDrag, bodyHeartDragBpm, feedAsk,
    showVents, stage: run.stage, raceMode, bodyMode,
  });
  live.current = {
    phase, paused, bodyIntroOpen, collapseDone, selected, aiming, hover, hoverDoor, hoverVent, raceHover,
    bodyHover, hideLabels, bodyAimDragTo, bodyClampDrag, bodyHeartDragBpm, feedAsk,
    showVents, stage: run.stage, raceMode, bodyMode,
  };

  const applyWeatherForRun = useCallback((r: RunState) => {
    const kind = getStageWeather(r);
    const prof = WEATHER_PROFILES[kind];
    animRef.current?.setWeather(kind, prof.intensity, prof.windX);
  }, []);

  const refuse = useCallback((text: string) => {
    if (!text) return false;
    playSound('stone_move');
    setNotice({ text, until: performance.now() + 2600 });
    return true;
  }, []);

  useEffect(() => {
    const cv = canvasRef.current;
    const g = cv?.getContext('2d');
    if (!cv || !g) return;
    const lite = document.documentElement.hasAttribute('data-lite');
    const still = lite || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let backdrop: HTMLCanvasElement, bodies: Picture['bodies'];
    let paintedFight: Fight | null = null, currentScale = 1;
    const fit = () => {
      const fw = live.current.bodyMode ? BODY_FIELD_W : FIELD_W;
      const fh = live.current.bodyMode ? BODY_FIELD_H : FIELD_H;
      const shown = (cv.getBoundingClientRect().width / fw) * (window.devicePixelRatio || 1);
      currentScale = lite ? 1 : Math.max(1, Math.min(2, shown));
      cv.width = Math.round(fw * currentScale); cv.height = Math.round(fh * currentScale);
      g.setTransform(currentScale, 0, 0, currentScale, 0, 0);
      backdrop = paintBackdrop(currentScale);
      bodies = { you: paintBody(fight.current.you, currentScale), foe: paintBody(fight.current.foe, currentScale) };
      paintedFight = fight.current;
    };
    fit();
    const onResize = () => window.requestAnimationFrame(fit);
    window.addEventListener('resize', onResize);
    let raf = 0, last = performance.now(), owed = 0, hudAt = 0, wasOver = false, collapseSent = false, collapseTimer = 0;
    const anim = animRef.current!;

    const frame = (now: number) => {
      raf = window.requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const f = fight.current, ui = live.current;
      if (paintedFight !== f) {
        bodies = { you: paintBody(f.you, currentScale), foe: paintBody(f.foe, currentScale) };
        paintedFight = f;
        raceDisplayLeadRef.current = { you: f.you.lead, foe: f.foe.lead };
        wasOver = false;
        collapseSent = false;
        collapseTimer = 0;
        anim.reset(f);
      }
      if (ui.phase === 'fight' && !ui.paused && !f.outcome) {
        if (anim.hitstop > 0) {
          anim.hitstop = Math.max(0, anim.hitstop - dt);
        } else {
          owed += dt;
          while (owed >= FIXED_DT) {
            stepFight(f, FIXED_DT);
            owed -= FIXED_DT;
            if (!still && (f.cues.includes('heavy') || f.cues.includes('feed') || f.cues.includes('dead'))) {
              anim.requestHitstop(0.045);
              owed = 0;
              break;
            }
          }
        }
      }
      if (f.cues.length) {
        if (!still) {
          if (f.cues.includes('feed') || f.cues.includes('dead')) anim.triggerShake(1);
          else if (f.cues.includes('heavy')) anim.triggerShake(0.78);
          else if (f.cues.includes('hit') || f.cues.includes('scab')) anim.triggerShake(0.28);
        }
        for (const cue of new Set(f.cues)) playSound(CUE_SOUNDS[cue]);
        f.cues = [];
      }
      if (f.outcome && !wasOver) {
        wasOver = true;
        playSound(f.outcome === 'won' ? 'victory' : 'defeat');
        if (!still) anim.triggerShake(0.95);
        if (f.outcome === 'lost' || ui.stage >= FOE_ROSTER.length - 1) {
          if (!ui.bodyMode) {
            clearRunState(saveKey);
            setSavedRun(null);
          }
        }
      }
      const collapsing = ui.phase === 'fight' && Boolean(f.outcome) && !ui.collapseDone;
      if (collapsing && !collapseSent) {
        collapseTimer += dt;
        if (still || anim.collapse.progress >= 1 || collapseTimer >= COLLAPSE_DURATION + 0.12) {
          collapseSent = true;
          setCollapseDone(true);
        }
      }
      if (ui.bodyMode) {
        if (ui.phase === 'fight' && !ui.paused && !f.outcome) {
          const maxStep = MAX_LEAD_SLIDE_RATE * dt;
          for (const side of ['you', 'foe'] as const) {
            const cur = raceDisplayLeadRef.current[side];
            const tgt = f[side].lead;
            const diff = tgt - cur;
            raceDisplayLeadRef.current[side] = Math.abs(diff) <= maxStep ? tgt : cur + Math.sign(diff) * maxStep;
          }
          if (!still) raceScrollRef.current += dt * (44 + getRoom(f.you, 'legs').pulse * 12);

          // Procedural heartbeat (irregular & warning-toned under strain/falter) & wound-bleed cues
          bodyBeatRef.current -= dt;
          if (bodyBeatRef.current <= 0) {
            const strained = f.you.heartStrain >= BODY_FALTER_STRAIN || f.you.heartFaltering;
            const basePeriod = 60 / Math.max(BODY_BPM_MIN, f.you.heartRate);
            bodyBeatToggleRef.current = !bodyBeatToggleRef.current;
            bodyBeatRef.current = strained ? basePeriod * (bodyBeatToggleRef.current ? 0.62 : 1.48) : basePeriod;
            if (strained && bodyBeatToggleRef.current) playSound('talisman_prick');
            else if (f.you.heartStrain >= 35 || f.you.heartRate >= 115 || f.you.blood <= 12) playSound('gut_punch');
            else playSound('pawn_land');
          }
          if (f.you.rooms.some((r) => r.wound > 0)) {
            bodyBleedSndRef.current -= dt;
            if (bodyBleedSndRef.current <= 0) {
              bodyBleedSndRef.current = Math.max(1.2, 3.8 * (75 / Math.max(BODY_BPM_MIN, f.you.heartRate)));
              playSound('blood_drain');
            }
          }
          if (getRoom(f.you, 'lungs').hp <= 0 || f.you.breath < BODY_LOW_O2_WARN) {
            bodyAirSndRef.current -= dt;
            if (bodyAirSndRef.current <= 0) {
              bodyAirSndRef.current = 3.6;
              playSound(f.you.breath <= 2 ? 'bell' : 'whoosh');
            }
          } else {
            bodyAirSndRef.current = 1.2;
          }
        }
        const missLeft = bodyAimMissUntilRef.current - now;
        const aimMissPulse = missLeft > 0 ? Math.min(1, missLeft / 450) : 0;
        drawBodyFight(g, f, {
          now: now / 1000,
          still: still || ui.phase !== 'fight' || (ui.paused && !collapsing),
          paused: ui.paused && ui.phase === 'fight' && !f.outcome,
          scrollDist: raceScrollRef.current,
          youLead: raceDisplayLeadRef.current.you,
          foeLead: raceDisplayLeadRef.current.foe,
          selected: ui.selected,
          aiming: ui.aiming,
          hover: ui.bodyHover,
          hideLabels: ui.hideLabels,
          heartDragBpm: ui.bodyHeartDragBpm,
          clampDrag: ui.bodyClampDrag,
          aimDragTo: ui.bodyAimDragTo,
          aimMissPulse,
          feedAsk: ui.feedAsk,
          pointer: bodyPointerRef.current,
        });

        // Scrolling ECG heartbeat trace in the bottom strip (irregular/dropped beats under strain)
        const ecgCv = ecgRef.current;
        const eg = ecgCv?.getContext('2d');
        if (ecgCv && eg) {
          const ew = ecgCv.width, eh = ecgCv.height;
          if (ecgSamplesRef.current.length !== ew) {
            ecgSamplesRef.current = new Array(ew).fill(0);
          }
          const strained = f.you.heartStrain >= BODY_FALTER_STRAIN || f.you.heartFaltering;
          if (!ui.paused && !f.outcome && !still) {
            const bps = f.you.heartRate / 60;
            const amp = Math.max(0.15, f.you.blood / Math.max(1, f.you.maxBlood)) * (strained ? 1.12 : 1);
            for (let k = 0; k < 2; k++) {
              const rateMod = strained ? (Math.sin(now * 0.011) > 0.25 ? 0.38 : 1.35) : 1;
              ecgPhaseRef.current = (ecgPhaseRef.current + (dt * 0.5) * bps * rateMod) % 1;
              const ph = ecgPhaseRef.current;
              let v = 0;
              if (f.you.blood > 0 && !(f.you.heartFaltering && ph > 0.14 && ph < 0.22 && Math.sin(now * 0.008) > 0.15)) {
                if (ph > 0.08 && ph < 0.14) v = -0.22 * amp;
                else if (ph >= 0.14 && ph < 0.19) v = 0.96 * amp;
                else if (ph >= 0.19 && ph < 0.25) v = -0.38 * amp;
                else if (ph > 0.34 && ph < 0.44) v = 0.28 * amp;
              }
              ecgSamplesRef.current.shift();
              ecgSamplesRef.current.push(Math.max(-1, Math.min(1, v)));
            }
          } else if (still) {
            // Static representative wave for Lite Mode / reduced motion
            const amp = Math.max(0.15, f.you.blood / Math.max(1, f.you.maxBlood));
            const cycles = Math.max(1.5, f.you.heartRate / 38);
            for (let x = 0; x < ew; x++) {
              const ph = ((x / ew) * cycles) % 1;
              let v = 0;
              if (f.you.blood > 0) {
                if (ph > 0.12 && ph < 0.18) v = -0.22 * amp;
                else if (ph >= 0.18 && ph < 0.23) v = 0.92 * amp;
                else if (ph >= 0.23 && ph < 0.29) v = -0.36 * amp;
                else if (ph > 0.38 && ph < 0.48) v = 0.26 * amp;
              }
              ecgSamplesRef.current[x] = v;
            }
          }
          eg.fillStyle = '#090605';
          eg.fillRect(0, 0, ew, eh);
          eg.strokeStyle = '#241714';
          eg.lineWidth = 1;
          eg.beginPath(); eg.moveTo(0, eh * 0.62); eg.lineTo(ew, eh * 0.62); eg.stroke();
          eg.strokeStyle = strained ? '#ff7ab3' : f.you.breath < BREATH_CHOKE ? '#6eb2ff' : f.you.blood < 12 ? '#ffd099' : '#ff4c40';
          eg.lineWidth = 1.8;
          eg.beginPath();
          for (let x = 0; x < ew; x++) {
            const y = eh * 0.62 - ecgSamplesRef.current[x] * (eh * 0.5);
            if (x === 0) eg.moveTo(x, y);
            else eg.lineTo(x, y);
          }
          eg.stroke();
        }
      } else if (ui.raceMode) {
        // Nothing slides while paused; otherwise cap display slide so rooms never jump out from under the mouse
        if (ui.phase === 'fight' && !ui.paused && !f.outcome) {
          const maxStep = MAX_LEAD_SLIDE_RATE * dt;
          for (const side of ['you', 'foe'] as const) {
            const cur = raceDisplayLeadRef.current[side];
            const tgt = f[side].lead;
            const diff = tgt - cur;
            raceDisplayLeadRef.current[side] = Math.abs(diff) <= maxStep ? tgt : cur + Math.sign(diff) * maxStep;
          }
          if (!still) {
            raceScrollRef.current += dt * (44 + getRoom(f.you, 'legs').pulse * 12);
          }
        }
        drawRaceFight(g, f, {
          now: now / 1000,
          still: still || ui.phase !== 'fight' || (ui.paused && !collapsing),
          paused: ui.paused && ui.phase === 'fight' && !f.outcome,
          scrollDist: raceScrollRef.current,
          leads: raceDisplayLeadRef.current,
          selected: ui.selected,
          aiming: ui.aiming,
          hover: ui.raceHover,
          showVents: ui.showVents,
          weather: f.weather,
        });
      } else {
        drawFight(g, f, {
          now: now / 1000,
          still: still || ui.phase !== 'fight' || (ui.paused && !collapsing) || (Boolean(f.outcome) && ui.collapseDone),
          paused: ui.paused && ui.phase === 'fight' && !f.outcome,
          anim,
          selected: ui.selected,
          aiming: ui.aiming,
          hover: ui.hover,
          hoverDoor: ui.hoverDoor,
          hoverVent: ui.hoverVent,
          showVents: ui.showVents,
          backdrop,
          bodies,
        });
      }
      if (now - hudAt > 100) { hudAt = now; refresh(); }
    };
    raf = window.requestAnimationFrame(frame);
    return () => { window.cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); };
  }, [refresh, saveKey]);

  useEffect(() => {
    const hold = () => { if (document.hidden || !document.hasFocus()) setPaused(true); };
    window.addEventListener('blur', hold);
    document.addEventListener('visibilitychange', hold);
    return () => { window.removeEventListener('blur', hold); document.removeEventListener('visibilitychange', hold); };
  }, []);

  const pickCrew = useCallback((id: number, additive = false) => {
    setAiming(null); setFeedAsk(null);
    if (!fight.current.you.crew.some((c) => c.id === id)) return;
    setSelected((cur) => {
      if (additive) return cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      return [id];
    });
  }, []);
  const pickWeapon = useCallback((slot: number) => {
    const b = fight.current.you;
    if (slot < 0 || slot >= b.weapons.length) return;
    if (!b.weapons[slot].on) {
      const no = toggleWeapon(b, slot);
      if (refuse(no)) return;
    }
    setSelected([]); setFeedAsk(null);
    setAiming((cur) => (cur === slot ? null : slot));
    refresh();
  }, [refresh, refuse]);
  const flipHold = useCallback(() => { fight.current.you.holdFire = !fight.current.you.holdFire; playSound('flip'); refresh(); }, [refresh]);
  const fireSpur = useCallback(() => {
    if ((!raceMode && !bodyMode) || phase !== 'fight' || fight.current.outcome) return;
    if (refuse(spurBeast(fight.current, fight.current.you))) return;
    playSound('heavy_hit');
    refresh();
  }, [bodyMode, phase, raceMode, refresh, refuse]);

  const restartBodyFight = useCallback(() => {
    fight.current = createFight(Math.floor(Math.random() * 0xffffffff), YOUR_BEAST, FOE_ROSTER[0], 'ash_clear', true, true);
    raceDisplayLeadRef.current = { you: RACE_START_LEAD, foe: RACE_START_LEAD };
    bodyAimMissUntilRef.current = 0;
    bodyBeatToggleRef.current = false;
    setCollapseDone(false);
    setBodyIntroOpen(false);
    setSelected([]); setAiming(null); setBodyHover(null); setFeedAsk(null); setPaused(false);
    setBodyAimDragTo(null); setBodyClampDrag(null); setBodyHeartDragBpm(null);
    playSound('bell');
    refresh();
  }, [refresh]);

  const launchStage = useCallback((nextRun: RunState) => {
    const seeded = enterLegFight(nextRun);
    const spec = getLegFightSpec(seeded);
    fight.current = createFight(Math.floor(Math.random() * 0xffffffff), seeded.beast, spec.foe, spec.weather, raceMode);
    raceDisplayLeadRef.current = { you: RACE_START_LEAD, foe: RACE_START_LEAD };
    applyWeatherForRun(seeded);
    setRun(seeded);
    saveRunState(seeded, saveKey);
    setSavedRun(seeded);
    setCollapseDone(false);
    setSelected([]); setAiming(null); setHoverDoor(null); setHoverVent(null); setRaceHover(null); setHoverExtra(null); setFeedAsk(null); setLeaveAsk(false); setNotice(null); setPaused(false);
    setPhase('fight');
    playSound('bell');
    refresh();
  }, [applyWeatherForRun, raceMode, refresh, saveKey]);

  const startFreshRun = useCallback(() => {
    clearRunState(saveKey);
    setSavedRun(null);
    setRoadEvent(null);
    launchStage(createFreshRun());
  }, [launchStage, saveKey]);

  const resumeSavedRun = useCallback(() => {
    if (!savedRun) return;
    applyWeatherForRun(savedRun);
    setRun(savedRun);
    const spec = getLegFightSpec(savedRun);
    if (savedRun.phase === 'graft') {
      fight.current = createFight(savedRun.seed, savedRun.beast, spec.foe, spec.weather, raceMode);
      setPhase('graft');
      playSound('play');
      refresh();
      return;
    }
    if (savedRun.phase === 'event') {
      fight.current = createFight(savedRun.seed, savedRun.beast, spec.foe, spec.weather, raceMode);
      setRoadEvent(getActiveRoadEvent(savedRun));
      setPhase('event');
      playSound('play');
      refresh();
      return;
    }
    if (savedRun.phase === 'event_result' || savedRun.phase === 'route' || savedRun.phase === 'camp') {
      fight.current = createFight(savedRun.seed, savedRun.beast, spec.foe, spec.weather, raceMode);
      setPhase(savedRun.phase);
      playSound('play');
      refresh();
      return;
    }
    launchStage(savedRun);
  }, [applyWeatherForRun, launchStage, raceMode, refresh, savedRun]);

  const openHarvest = useCallback(() => {
    const next = recordFightVictory(run, fight.current, Math.random);
    setRun(next);
    saveRunState(next, saveKey);
    setSavedRun(next);
    setSelected([]); setAiming(null); setFeedAsk(null);
    playSound('play');
    setPhase('graft');
  }, [run, saveKey]);

  const continueFromAshVictory = useCallback(() => {
    const next = recordAshVictory(run, fight.current);
    setRun(next);
    saveRunState(next, saveKey);
    setSavedRun(next);
    setSelected([]); setAiming(null); setFeedAsk(null);
    setHubTab('map');
    setPreviewNodeId(null);
    playSound('flip');
    setPhase('route');
  }, [run, saveKey]);

  const openHub = useCallback((nextRun: RunState, tab: 'map' | 'bay' = 'map') => {
    setRun(nextRun);
    saveRunState(nextRun, saveKey);
    setSavedRun(nextRun);
    setHubTab(tab);
    setPreviewNodeId(null);
    setPhase('route');
  }, [saveKey]);

  const chooseGraft = useCallback((id: GraftId) => {
    playSound('play');
    openHub(applyRunGraft(run, id));
  }, [openHub, run]);

  const butcherForMarrow = useCallback(() => {
    playSound('flip');
    openHub(skipRunGraft(run));
  }, [openHub, run]);

  const handleUpgradeOrgan = useCallback((organ: UpgradeOrgan) => {
    const cost = getOrganUpgradeCost(run.beast, organ);
    if (cost === null) return;
    if (run.marrow < cost) { refuse(`Need ${cost} Marrow`); return; }
    const next = upgradeRunOrgan(run, organ);
    setRun(next);
    saveRunState(next, saveKey);
    setSavedRun(next);
    playSound('armor');
  }, [refuse, run, saveKey]);

  const handleBuyService = useCallback((id: ServiceId) => {
    const no = getServiceDisabledReason(run, id);
    if (refuse(no)) return;
    const next = buyRunService(run, id);
    setRun(next);
    saveRunState(next, saveKey);
    setSavedRun(next);
    playSound('play');
  }, [refuse, run, saveKey]);

  const chooseEvent = useCallback((choice: EventChoice) => {
    if (!roadEvent) return;
    const no = choice.disabled?.(run.beast) ?? '';
    if (refuse(no)) return;
    const res = choice.apply(run.beast, Math.random);
    const next = recordEventChoice(run, roadEvent.id, roadEvent.title, res.beast, res.outcome);
    setRun(next);
    saveRunState(next, saveKey);
    setSavedRun(next);
    playSound('flip');
    setPhase('event_result');
  }, [refuse, roadEvent, run, saveKey]);

  const pickRouteBranch = useCallback((nodeId: string) => {
    const chosen = selectRouteNode(run, nodeId);
    if (chosen === run) return;
    if (chosen.phase === 'event') {
      const ev = getActiveRoadEvent(chosen);
      setRun(chosen);
      saveRunState(chosen, saveKey);
      setSavedRun(chosen);
      setRoadEvent(ev);
      playSound('flip');
      setPhase('event');
      return;
    }
    if (chosen.phase === 'camp') {
      setRun(chosen);
      saveRunState(chosen, saveKey);
      setSavedRun(chosen);
      playSound('play');
      setPhase('camp');
      return;
    }
    launchStage(chosen);
  }, [launchStage, run, saveKey]);

  const pickCampAction = useCallback((action: CampAction) => {
    const next = applyCampAction(run, action);
    setRun(next);
    saveRunState(next, saveKey);
    setSavedRun(next);
    playSound('play');
    setPhase('event_result');
  }, [run, saveKey]);

  const clickYours = (id: OrganId, at: { x: number; y: number }, opts?: { additive?: boolean; forceOrder?: boolean }) => {
    if (justDraggedRef.current) { justDraggedRef.current = false; return; }
    if (s.outcome && !collapseDone) { setCollapseDone(true); return; }
    const r = getRoom(you, id);
    if (!opts?.forceOrder) {
      const hit = you.crew.find((c) => c.room === id && Math.hypot((c.x - r.x) * CELL - at.x, (c.y - r.y) * CELL - at.y) < 18);
      if (hit) { pickCrew(hit.id, Boolean(opts?.additive)); return; }
    }
    if (selected.length === 0) { refuse('Select crew (click, F1–F5, or drag-box) then click a chamber'); return; }
    orderCrewGroup(you, selected, id);
    playSound('pawn_land'); setFeedAsk(null); refresh();
  };

  const onBattlefieldPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!raceMode || phase !== 'fight') return;
    const el = battlefieldRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * FIELD_W;
    const y = ((e.clientY - rect.top) / rect.height) * FIELD_H;
    const hit = hitTestRacePoint(fight.current, raceDisplayLeadRef.current, x, y);
    setRaceHover(hit);
    if (!hit) { clearHovers(); return; }
    if (hit.kind === 'room') inspectOrgan(hit.side, hit.room);
    else if (hit.kind === 'door') inspectDoor(hit.key);
    else if (hit.kind === 'vent') inspectVent(hit.room);
    else if (hit.kind === 'crew') inspectExtra({ kind: 'crew', id: hit.id });
  };

  const onBattlefieldPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== 'fight') return;
    const el = battlefieldRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x0 = ((e.clientX - rect.left) / rect.width) * FIELD_W;
    const y0 = ((e.clientY - rect.top) / rect.height) * FIELD_H;

    // Race mode handles clicks on pointerdown using the exact rendered positions at press time
    if (raceMode) {
      if (s.outcome && !collapseDone) { setCollapseDone(true); return; }
      const hit = hitTestRacePoint(fight.current, raceDisplayLeadRef.current, x0, y0, { forceRoomOrder: e.button === 2 });
      if (!hit) return;
      e.preventDefault();
      if (hit.kind === 'vent') {
        if (s.outcome) return;
        const nowOpen = toggleVent(you, hit.room);
        playSound(nowOpen ? 'flip' : 'armor');
        refresh();
        return;
      }
      if (hit.kind === 'door') {
        const nowClosed = toggleDoor(you, hit.a, hit.b);
        playSound(nowClosed ? 'armor' : 'flip');
        refresh();
        return;
      }
      if (hit.kind === 'crew' && e.button === 0) {
        pickCrew(hit.id, e.shiftKey);
        return;
      }
      if (hit.kind === 'room') {
        if (hit.side === 'you') {
          if (selected.length === 0) { refuse('Select crew (click token, F1–F5) then click a chamber'); return; }
          orderCrewGroup(you, selected, hit.room);
          playSound('pawn_land'); setFeedAsk(null); refresh();
        } else {
          if (aiming === null) { refuse('Pick a weapon first, then a part of the other beast'); return; }
          aimWeapon(you, aiming, hit.room);
          playSound('flip'); setAiming(null); refresh();
        }
      }
      return;
    }

    if (e.button !== 0 || Boolean(s.outcome) || aiming !== null) return;
    if (x0 > FIELD_W * 0.54) return;
    dragOriginRef.current = { x: x0, y: y0, additive: e.shiftKey };

    const onMove = (ev: PointerEvent) => {
      const orig = dragOriginRef.current;
      if (!orig) return;
      const curX = Math.max(0, Math.min(FIELD_W, ((ev.clientX - rect.left) / rect.width) * FIELD_W));
      const curY = Math.max(0, Math.min(FIELD_H, ((ev.clientY - rect.top) / rect.height) * FIELD_H));
      if (Math.hypot(curX - orig.x, curY - orig.y) < 8) return;
      setDragBox({
        x: Math.min(orig.x, curX),
        y: Math.min(orig.y, curY),
        w: Math.abs(curX - orig.x),
        h: Math.abs(curY - orig.y),
      });
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      const orig = dragOriginRef.current;
      dragOriginRef.current = null;
      if (!orig) return;
      const curX = Math.max(0, Math.min(FIELD_W, ((ev.clientX - rect.left) / rect.width) * FIELD_W));
      const curY = Math.max(0, Math.min(FIELD_H, ((ev.clientY - rect.top) / rect.height) * FIELD_H));
      setDragBox(null);
      if (Math.hypot(curX - orig.x, curY - orig.y) < 8) return;

      justDraggedRef.current = true;
      window.setTimeout(() => { justDraggedRef.current = false; }, 0);
      const minX = Math.min(orig.x, curX) - 14;
      const maxX = Math.max(orig.x, curX) + 14;
      const minY = Math.min(orig.y, curY) - 16;
      const maxY = Math.max(orig.y, curY) + 16;
      const hits = fight.current.you.crew
        .filter((c) => {
          const cx = LEFT.you + c.x * CELL;
          const cy = TOP + c.y * CELL;
          return cx >= minX && cx <= maxX && cy >= minY && cy <= maxY;
        })
        .map((c) => c.id);
      setAiming(null);
      setFeedAsk(null);
      setSelected((cur) => (orig.additive ? Array.from(new Set([...cur, ...hits])) : hits));
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };
  const clickTheirs = (id: OrganId) => {
    if (s.outcome && !collapseDone) { setCollapseDone(true); return; }
    if (aiming === null) { refuse('Pick a weapon first, then a part of the other beast'); return; }
    aimWeapon(you, aiming, id);
    playSound('flip'); setAiming(null); refresh();
  };
  const askFeed = (id: number) => {
    if (refuse(getFeedRefusal(you, id))) return;
    if (feedAsk !== id) { setFeedAsk(id); return; }
    feedCrew(you, id); setFeedAsk(null); refresh();
  };

  const triggerTincture = (id: TinctureId) => {
    if (phase !== 'fight' || fight.current.outcome) return;
    const no = useTincture(fight.current, id);
    if (refuse(no)) return;
    // Keep the pre-fight localStorage snapshot untouched so reloading mid-fight restores spent tinctures
    setRun({ ...run, tinctures: consumeTincture(run.tinctures, id) });
    refresh();
  };

  const stage = run.stage;
  const isFinalStage = stage >= FOE_ROSTER.length - 1;
  const fightOver = phase === 'fight' && Boolean(s.outcome) && collapseDone;
  const graftOffers = resolveGraftOffers(run.graftOfferIds);
  const activeNode = getActiveNode(run);
  const activeWeather = WEATHER_PROFILES[getStageWeather(run)];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const over = Boolean(fight.current.outcome);
      const curPhase = live.current.phase;
      const key = e.key.toLowerCase();
      const take = () => { e.preventDefault(); e.stopPropagation(); };
      const onButton = document.activeElement instanceof HTMLButtonElement;
      if (curPhase === 'graft' || curPhase === 'event' || curPhase === 'event_result' || curPhase === 'route' || curPhase === 'camp') return;
      if (curPhase === 'fight' && over && !live.current.collapseDone) {
        if ((key === 'enter' || key === ' ') && !e.repeat) { take(); setCollapseDone(true); }
        return;
      }
      if (over && live.current.collapseDone) {
        if (key === ' ') take();
        return;
      }
      if (curPhase === 'brief') {
        if ((key === 'enter' || key === ' ') && !onButton && !e.repeat) {
          take();
          if (savedRun) resumeSavedRun();
          else startFreshRun();
        }
        return;
      }
      if (key === 'enter' || e.repeat) return;
      const slot = ['1', '2', '3', '4'].indexOf(key), who = ['f1', 'f2', 'f3', 'f4', 'f5'].indexOf(key);
      if (key === ' ') {
        take();
        (document.activeElement as HTMLElement | null)?.blur?.();
        if (live.current.bodyIntroOpen) { setBodyIntroOpen(false); setPaused(false); }
        else setPaused((p) => !p);
      }
      else if (bodyMode && key === 'arrowup') { take(); setHeartRate(fight.current.you, fight.current.you.heartRate + (e.shiftKey ? 15 : 5)); refresh(); }
      else if (bodyMode && key === 'arrowdown') { take(); setHeartRate(fight.current.you, fight.current.you.heartRate - (e.shiftKey ? 15 : 5)); refresh(); }
      else if (bodyMode && key === 'h') { take(); setHideLabels((h) => !h); }
      else if (slot >= 0 && slot < fight.current.you.weapons.length) { take(); pickWeapon(slot); }
      else if (who >= 0) { take(); pickCrew(who, e.shiftKey); }
      else if (key === 'f') { take(); flipHold(); }
      else if ((raceMode || bodyMode) && key === 's') { take(); fireSpur(); }
      else if (key === 'd') {
        take();
        const sealed = toggleAllValves(fight.current.you);
        playSound(sealed ? 'armor' : 'flip');
        refresh();
      }
      else if (key === 'v') {
        take();
        closeAllVents(fight.current.you);
        playSound('armor');
        refresh();
      }
      else if (key === 'escape') {
        take();
        if (live.current.aiming !== null || live.current.selected.length > 0) { setAiming(null); setSelected([]); setFeedAsk(null); }
        else setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [bodyMode, fireSpur, flipHold, pickCrew, pickWeapon, raceMode, refresh, resumeSavedRun, savedRun, startFreshRun]);

  const selectedCrew = you.crew.filter((c) => selected.includes(c.id));
  const anyOffStation = you.crew.some((c) => c.dest !== c.station || c.room !== c.station || c.fated);
  useEffect(() => {
    const aliveIds = new Set(you.crew.map((c) => c.id));
    if (selected.some((id) => !aliveIds.has(id))) {
      setSelected((cur) => cur.filter((id) => aliveIds.has(id)));
    }
    if (feedAsk !== null && (!aliveIds.has(feedAsk) || !selected.includes(feedAsk))) {
      setFeedAsk(null);
    }
  }, [feedAsk, selected, you.crew]);

  const alerts: Array<{ icon: UiIconKind; text: string; cls: string }> = [];
  const rotCount = you.rooms.filter((r) => r.rot > 0).length;
  const bleedCount = you.rooms.filter((r) => r.wound > 0).length;
  if (you.ticks.length > 0) alerts.push({ icon: 'ticks', text: `×${you.ticks.length}`, cls: 'bg-[#4a1434]/90 border-[#cc3b90] text-[#ffc2e8]' });
  if (rotCount > 0) alerts.push({ icon: 'rot', text: `×${rotCount}`, cls: 'bg-[#24360d]/90 border-[#8cc42d] text-[#dcff8a]' });
  if (bleedCount > 0) alerts.push({ icon: 'bleed', text: `×${bleedCount}`, cls: 'bg-[#4a1210]/90 border-[#e3493b] text-[#ffaba0]' });
  if (isBlind(you)) alerts.push({ icon: 'blind', text: 'BLIND', cls: 'bg-[#4a1210]/90 border-[#e3493b] text-[#ffaba0]' });
  const openVentCount = getVents(you).filter((v) => isVentOpen(you, v.room)).length;
  if (openVentCount > 0) alerts.push({ icon: 'frenzy', text: `VENT ×${openVentCount}`, cls: 'bg-[#3d2514]/95 border-[#ebc25b] text-[#ffe2a0]' });
  if (you.frenzy > 0) alerts.push({ icon: 'frenzy', text: `${Math.ceil(you.frenzy)}s`, cls: 'bg-[#5c1e12]/90 border-[#ebc25b] text-[#ffe299]' });

  const clearHovers = () => { setHover(null); setHoverDoor(null); setHoverVent(null); setHoverExtra(null); };
  const inspectOrgan = (side: Side, room: OrganId) => { setHoverDoor(null); setHoverVent(null); setHoverExtra(null); setHover({ side, room }); };
  const inspectDoor = (key: string) => { setHover(null); setHoverVent(null); setHoverExtra(null); setHoverDoor(key); };
  const inspectVent = (room: OrganId) => { setHover(null); setHoverDoor(null); setHoverExtra(null); setHoverVent(room); };
  const inspectExtra = (next: typeof hoverExtra) => { setHover(null); setHoverDoor(null); setHoverVent(null); setHoverExtra(next); };

  const rooms = (side: Side, b: Beast) => b.rooms.map((r) => {
    const k = getRoomRect(side, r);
    return (
      <button
        key={side + r.id}
        type="button"
        aria-label={`${b.name}: ${ORGANS[r.id].name}`}
        className={`${BTN} absolute border-transparent bg-transparent`}
        style={{ left: k.x, top: k.y, width: k.w, height: k.h }}
        onPointerEnter={() => inspectOrgan(side, r.id)}
        onPointerLeave={() => setHover((cur) => (cur?.side === side && cur.room === r.id ? null : cur))}
        onContextMenu={(e) => { e.preventDefault(); if (side === 'you') clickYours(r.id, { x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY }, { forceOrder: true }); }}
        onClick={(e) => (side === 'you' ? clickYours(r.id, { x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY }, { additive: e.shiftKey }) : clickTheirs(r.id))}
      />
    );
  });

  const spare = getSparePulse(you);
  const feedGain = getFeedBlood(you);
  const rotStarvePct = getRotStarvesAt(you);
  const youScabMax = getMaxScab(you);
  const foeScabMax = getMaxScab(foe);
  const fedCount = you.weapons.filter((w) => w.fed).length;
  const readyCount = you.weapons.filter((w) => w.fed && isCharged(w)).length;
  const anyDoorClosed = getDoors(you).some((d) => isDoorClosed(you, d.a, d.b));
  const totalTime = Math.floor(run.stats.time + s.time);
  const totalLanded = run.stats.landed + s.stats.landed;
  const totalLoosed = run.stats.loosed + s.stats.loosed;
  const totalTaken = run.stats.taken + s.stats.taken;
  const totalCrewLost = run.stats.crewLost + s.stats.crewLost;
  const fightSecs = Math.floor(s.time);
  const showModal = phase !== 'fight' || fightOver;

  const activeNotice = notice && performance.now() < notice.until ? notice.text : null;

  const inspector = (() => {
    if (s.outcome && !collapseDone) {
      return (
        <div className="h-full flex flex-col justify-center gap-1">
          <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#ebc25b]">
            {s.outcome === 'won' ? 'Foe Broken' : 'Howdah Fallen'}
          </div>
          <p className="text-[11px] leading-[1.3] text-[#eadfc8]">
            {s.outcome === 'won' ? `${foe.name} buckles into the ash…` : `${you.name} gives way…`}
          </p>
        </div>
      );
    }

    if (activeNotice) {
      return (
        <div className="h-full flex flex-col justify-center gap-1">
          <div className="text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-[#ff8a7a]">Cannot Execute</div>
          <p className="text-[11.5px] font-semibold leading-[1.3] text-[#ffd4cc]">{activeNotice}</p>
        </div>
      );
    }

    if (hoverExtra?.kind === 'weapon') {
      const w = you.weapons[hoverExtra.slot];
      if (w) {
        const def = WEAPONS[w.id];
        const tag = weaponTag(w.id);
        const targetText = !w.on ? 'OFF' : !w.fed ? 'NO PLS' : !w.target ? 'UNSET' : ORGANS[w.target].name.toUpperCase();
        return (
          <div className="h-full flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <b className="text-[11.5px] text-[#ffe2a0]">{def.name}</b>
              <span className="text-[10px] font-bold tabular-nums text-[#ebc25b] shrink-0">
                {def.pulse} PLS · {def.charge}s
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <span className={`px-1.5 py-[1px] text-[9px] font-bold border ${tag.cls}`}>{tag.text}</span>
              {def.wound ? <span className="px-1.5 py-[1px] text-[9px] font-bold border bg-[#4a1210] border-[#e3493b] text-[#ffaba0]">{Math.round(def.wound * 100)}% BLEED</span> : null}
              {raceMode && getRoom(you, 'legs').hp <= 0 ? (
                <span className="px-1.5 py-[1px] text-[9px] font-bold border bg-[#4a1210] border-[#e3493b] text-[#ffaba0]">
                  LEGS RUINED · −{Math.round((1 - RACE_RUINED_LEGS_CHARGE_MULT) * 100)}% SPD
                </span>
              ) : null}
              <span className="px-1.5 py-[1px] text-[9px] font-bold border bg-[#1c120e] border-[#5c3e2b] text-[#d6c6ac]">TGT: {targetText}</span>
            </div>
            <p className="text-[10.5px] leading-[1.28] text-[#d6c6ac]">{def.blurb}</p>
            <div className="text-[9.5px] text-[#9e8b74]">L-Click aim · R-Click clear target · Rail toggles power</div>
          </div>
        );
      }
    }

    if (hoverExtra?.kind === 'crew') {
      const def = you.def.crew[hoverExtra.id];
      const c = you.crew.find((k) => k.id === hoverExtra.id);
      if (def) {
        if (!c) {
          return (
            <div className="h-full flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <b className="text-[11.5px] text-[#ff8a7a]">{def.name}</b>
                <span className="text-[9.5px] font-bold uppercase text-[#9e655b]">Lost</span>
              </div>
              <p className="text-[10.5px] leading-[1.3] text-[#a69582]">Fallen during this crossing.</p>
              <div className="text-[9.5px] text-[#7a695c]">Trade: {TRADES[def.trade].name}</div>
            </div>
          );
        }
        const tm = TASK_META[c.task];
        return (
          <div className="h-full flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <b className="text-[11.5px] text-[#ffe2a0]">{c.name}</b>
              <span className="text-[10px] font-bold tabular-nums text-[#9be894]">HP {Math.ceil(c.hp)}/{CREW_HP}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <span className="px-1.5 py-[1px] text-[9px] font-black uppercase text-[#151210]" style={{ background: TRADES[c.trade].colour }}>
                {TRADES[c.trade].name}
              </span>
              <span className="px-1.5 py-[1px] text-[9px] font-bold border bg-[#1c120e] border-[#5c3e2b] text-[#e3d5b5]">
                {ORGANS[c.room].name}
              </span>
              <span className="px-1.5 py-[1px] text-[9px] font-bold border bg-[#1c120e] border-[#5c3e2b]" style={{ color: tm.colour }}>
                {tm.label}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {MASTERY_STATIONS.map((st) => {
                const xp = c.mastery[st];
                const rank = getCrewMasteryRank(c, st);
                const pct = Math.min(100, Math.round((xp / MASTERY_XP_RANK2) * 100));
                return (
                  <div key={st} className="bg-[#0b0706] border border-[#3d281c] px-1 py-0.5">
                    <div className="flex items-center justify-between text-[8.5px] font-bold">
                      <span className={rank > 0 ? 'text-[#ffe2a0]' : 'text-[#8f7d68]'}>{MASTERY_LABELS[st]}</span>
                      <span className="flex gap-[2px]">
                        {[0, 1].map((pi) => (
                          <span key={pi} className={`w-[4px] h-[4px] ${pi < rank ? 'bg-[#ebc25b]' : 'bg-[#2a1d16]'}`} />
                        ))}
                      </span>
                    </div>
                    <div className="h-[3px] mt-0.5 bg-[#1a110e] overflow-hidden">
                      <div className="h-full bg-[#ebc25b]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="text-[9.5px] text-[#9e8b74] truncate">
              {TRADES[c.trade].does || 'Shift-click or drag-box to select squad'} · Post: {ORGANS[c.station].name}
            </div>
          </div>
        );
      }
    }

    if (hoverExtra?.kind === 'tincture') {
      const t = run.tinctures.find((x) => x.id === hoverExtra.id);
      if (t) {
        return (
          <div className="h-full flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <b className="text-[11.5px] text-[#ffe2a0]">{t.name}</b>
              <span className="text-[10px] font-bold tabular-nums text-[#ebc25b]">×{t.charges}</span>
            </div>
            <p className="text-[10.5px] leading-[1.3] text-[#d6c6ac]">{t.hint}</p>
            <div className="text-[9.5px] text-[#9e8b74]">Click to use immediately (consumes 1 charge)</div>
          </div>
        );
      }
    }

    if (hoverExtra?.kind === 'stations') {
      const isSave = hoverExtra.mode === 'save';
      return (
        <div className="h-full flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <b className="text-[11.5px] text-[#ffe2a0]">{isSave ? 'Save Crew Stations' : 'Return to Stations'}</b>
            <span className="text-[9.5px] font-bold uppercase text-[#ebc25b]">{anyOffStation ? 'Out of Post' : 'All Posted'}</span>
          </div>
          <p className="text-[10.5px] leading-[1.3] text-[#d6c6ac]">
            {isSave
              ? 'Memorizes every living crew member’s current chamber as their home station for this crossing.'
              : 'Orders every crew member back to their saved station in one click after repelling crises.'}
          </p>
          <div className="text-[9.5px] text-[#9e8b74]">Stations carry between fights</div>
        </div>
      );
    }

    if (hoverExtra?.kind === 'valves') {
      return (
        <div className="h-full flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <b className="text-[11.5px] text-[#ffe2a0]">Sphincter Valves</b>
            <span className="text-[10px] font-bold uppercase text-[#ebc25b]">{anyDoorClosed ? 'Some Sealed' : 'All Open'}</span>
          </div>
          <p className="text-[10.5px] leading-[1.3] text-[#d6c6ac]">
            Sealed valves block toxic ash-air from vented rooms, delay ticks {DOOR_CHEW_TIME}s, and cut rot spread {Math.round((1 - DOOR_ROT_MULT) * 100)}%. Opening all valves also seals any open flank vents.
          </p>
          <div className="text-[9.5px] text-[#9e8b74]">Click valves on the beast or press D to toggle all</div>
        </div>
      );
    }

    if (hoverExtra?.kind === 'spur') {
      const no = getSpurRefusal(you, raceMode);
      return (
        <div className="h-full flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <b className="text-[11.5px] text-[#ffe2a0]">Spur</b>
            <span className="text-[10px] font-bold tabular-nums text-[#ff9c8a]">−{SPUR_BLOOD_COST} Blood</span>
          </div>
          <p className="text-[10.5px] leading-[1.3] text-[#d6c6ac]">
            Pay {SPUR_BLOOD_COST} blood for {SPUR_DURATION}s of +{SPUR_GAIN.toFixed(1)} lead/s stride away from the ash wall. {SPUR_COOLDOWN}s cooldown.
          </p>
          <div className="text-[9.5px] text-[#9e8b74]">{no || 'Click button or press S (works while paused)'}</div>
        </div>
      );
    }

    if (hoverExtra?.kind === 'vents') {
      return (
        <div className="h-full flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <b className="text-[11.5px] text-[#ffe2a0]">Flank Vents</b>
            <span className="text-[10px] font-bold uppercase text-[#ebc25b]">{openVentCount > 0 ? `${openVentCount} Open` : 'All Sealed'}</span>
          </div>
          <p className="text-[10.5px] leading-[1.3] text-[#d6c6ac]">
            Click a [VENT] hatch on Mother Tallow’s outer hull to drain that chamber, snuff rot, and choke ticks. Works while paused.
          </p>
          <div className="text-[9.5px] text-[#9e8b74]">Press V or click this button to seal all open vents</div>
        </div>
      );
    }

    if (hoverVent) {
      const r = getRoom(you, hoverVent);
      const open = isVentOpen(you, hoverVent);
      const airPct = Math.round(r.air);
      return (
        <div className="h-full flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <b className="text-[11px] text-[#ffe2a0]">{ORGANS[hoverVent].name} Flank Vent</b>
            <span className={`px-1.5 py-[1px] text-[9px] font-bold uppercase border ${open ? 'bg-[#3d2514] border-[#ebc25b] text-[#fff2b8]' : 'bg-[#1c120e] border-[#5c3e2b] text-[#b8a58c]'}`}>
              {open ? `Open · ${airPct}% O₂` : `Sealed · ${airPct}% O₂`}
            </span>
          </div>
          <p className="text-[10.5px] leading-[1.3] text-[#d6c6ac]">
            Floods this chamber with toxic ash-air — draining O₂ to 0%, rapidly snuffing Rot, and suffocating Ticks. Seal interior Valves to protect nearby crew.
          </p>
          <div className="text-[9.5px] text-[#9e8b74]">Click louver to {open ? 'seal' : 'vent'} · Press V to seal all vents</div>
        </div>
      );
    }

    if (hoverDoor) {
      const door = getDoors(you).find((d) => d.key === hoverDoor);
      if (door) {
        const closed = isDoorClosed(you, door.a, door.b);
        return (
          <div className="h-full flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <b className="text-[11px] text-[#ffe2a0]">{ORGANS[door.a].name}–{ORGANS[door.b].name} Valve</b>
              <span className={`px-1.5 py-[1px] text-[9px] font-bold uppercase border ${closed ? 'bg-[#382219] border-[#ebc25b] text-[#fff2b8]' : 'bg-[#1c120e] border-[#5c3e2b] text-[#b8a58c]'}`}>
                {closed ? 'Sealed' : 'Open'}
              </span>
            </div>
            <p className="text-[10.5px] leading-[1.3] text-[#d6c6ac]">
              Delays ticks {DOOR_CHEW_TIME}s and cuts rot spread {Math.round((1 - DOOR_ROT_MULT) * 100)}% when sealed.
            </p>
            <div className="text-[9.5px] text-[#9e8b74]">Click valve to {closed ? 'open' : 'seal'} · Press D for all valves</div>
          </div>
        );
      }
    }

    if (hover) {
      const b = hover.side === 'you' ? you : foe;
      const other = hover.side === 'you' ? foe : you;
      const r = getRoom(b, hover.room);
      const hidden = hover.side === 'foe' && isBlind(you);
      const organ = ORGANS[r.id];
      const crewed = !hidden && isCrewed(b, r.id);
      const ticksHere = !hidden ? b.ticks.filter((t) => t.room === r.id).length : 0;

      const pills: Array<{ text: string; cls: string }> = [];
      if (!hidden) {
        if (r.id === 'heart') {
          pills.push({ text: `${b.pulseMax} MAX PULSE`, cls: 'bg-[#2a1f12] border-[#ba8332] text-[#ffe2a0]' });
          if (b.side === 'you') pills.push({ text: `${getSparePulse(b)} SPARE`, cls: 'bg-[#1c120e] border-[#6e4a30] text-[#e3d5b5]' });
        } else if (r.id === 'scab') {
          pills.push({ text: `${b.scab}/${getMaxScab(b)} SCAB`, cls: 'bg-[#2a1f12] border-[#ba8332] text-[#ffe2a0]' });
        } else if (r.id === 'gut') {
          pills.push({ text: `${b.weapons.filter((w) => w.fed).length}/${b.weapons.length} ARMED`, cls: 'bg-[#2a1f12] border-[#ba8332] text-[#ffe2a0]' });
        } else if (r.id === 'lungs') {
          pills.push({ text: `${Math.round(b.breath)}% BREATH`, cls: 'bg-[#11242b] border-[#4b8ca3] text-[#9ee3f7]' });
        } else if (r.id === 'legs') {
          pills.push({ text: `${Math.round(getDodge(b) * 100)}% DODGE`, cls: 'bg-[#2a1f12] border-[#ba8332] text-[#ffe2a0]' });
          if (raceMode && r.hp <= 0) {
            pills.push({ text: `CHARGE −${Math.round((1 - RACE_RUINED_LEGS_CHARGE_MULT) * 100)}%`, cls: 'bg-[#4a1210] border-[#e3493b] text-[#ffaba0]' });
          }
        } else if (r.id === 'crop') {
          pills.push({ text: r.pulse > 0 ? 'HEALING' : 'OFF', cls: r.pulse > 0 ? 'bg-[#173014] border-[#6ab85e] text-[#b4f5a8]' : 'bg-[#1c120e] border-[#5c3e2b] text-[#9e8b74]' });
        } else if (r.id === 'eye') {
          pills.push({ text: isBlind(b) ? 'BLINDED' : `${Math.round(getHitChance(b, other, raceMode) * 100)}% AIM`, cls: isBlind(b) ? 'bg-[#4a1210] border-[#e3493b] text-[#ffaba0]' : 'bg-[#2a1f12] border-[#ba8332] text-[#ffe2a0]' });
        } else if (r.id === 'maw') {
          pills.push({ text: `+${getFeedBlood(b)} BLOOD`, cls: 'bg-[#4a1210] border-[#e3493b] text-[#ffaba0]' });
        }
        if (crewed) {
          const mRank = getStationMasteryRank(b, r.id);
          pills.push({
            text: mRank > 0 ? `★ CREWED · LV${mRank}` : '★ CREWED',
            cls: 'bg-[#2a2210] border-[#ebc25b] text-[#fff2b8]',
          });
        }
        if (isVentOpen(b, r.id)) {
          pills.push({ text: 'VENTING', cls: 'bg-[#3d2514] border-[#ebc25b] text-[#ffe2a0]' });
        }
        if (b.side === 'you' || r.air < 99) {
          const airPct = Math.round(r.air);
          const airCls = r.air < BREATH_CHOKE
            ? 'bg-[#4a1210] border-[#e3493b] text-[#ffaba0]'
            : r.air < getRotStarvesAt(b)
              ? 'bg-[#173038] border-[#6ea8ba] text-[#bfefff]'
              : 'bg-[#1a110e] border-[#4f3827] text-[#b8a58c]';
          pills.push({ text: `BREATH ${airPct}%`, cls: airCls });
        }
        if (r.rot > 0) pills.push({ text: 'ROT', cls: 'bg-[#24360d] border-[#8cc42d] text-[#dcff8a]' });
        if (r.wound > 0) pills.push({ text: 'BLEED', cls: 'bg-[#4a1210] border-[#e3493b] text-[#ffaba0]' });
        if (ticksHere > 0) pills.push({ text: `×${ticksHere} TICKS`, cls: 'bg-[#4a1434] border-[#cc3b90] text-[#ffc2e8]' });
      }

      return (
        <div className="h-full flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <b className="text-[11.5px] text-[#ffe2a0] truncate">
              {hover.side === 'foe' ? `Foe ${organ.name}` : organ.name}
              {!hidden && <span className="font-normal text-[#d6c6ac]">: {organ.role}</span>}
            </b>
            {!hidden && r.maxHp > 0 && (
              <span className="text-[10px] font-bold tabular-nums text-[#e3d5b5] shrink-0">
                HP {r.hp}/{r.maxHp}{r.id !== 'heart' && r.id !== 'eye' && r.id !== 'maw' && r.id !== 'throat' ? ` · PLS ${r.pulse}` : ''}
              </span>
            )}
          </div>
          {pills.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              {pills.map((p, idx) => (
                <span key={idx} className={`px-1.5 py-[1px] text-[9px] font-bold border tabular-nums ${p.cls}`}>{p.text}</span>
              ))}
            </div>
          )}
          <p className="text-[10.5px] leading-[1.28] text-[#d6c6ac]">
            {hidden ? 'Eye ruined — mend your Eye to inspect enemy chambers.' : getOrganDoes(r.id, raceMode)}
          </p>
        </div>
      );
    }

    if (aiming !== null) {
      return (
        <div className="h-full flex flex-col justify-between">
          <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#ebc25b]">
            Aiming: {WEAPONS[you.weapons[aiming].id].name}
          </div>
          <p className="text-[11px] leading-[1.3] text-[#eadfc8]">
            Click any chamber on <b>{foe.name}</b> to lock target.
          </p>
          <div className="text-[9.5px] text-[#9e8b74]">Right-click weapon card or press Esc to cancel</div>
        </div>
      );
    }

    if (selectedCrew.length > 0) {
      return (
        <div className="h-full flex flex-col justify-between">
          <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#ebc25b]">
            {selectedCrew.length === 1 ? `Ordering: ${selectedCrew[0].name}` : `Ordering Squad (${selectedCrew.length})`}
          </div>
          <p className="text-[11px] leading-[1.3] text-[#eadfc8]">
            {selectedCrew.length === 1
              ? <>Click any chamber inside <b>{you.name}</b> to send them there.</>
              : <>Selected: <b>{selectedCrew.map((c) => c.name).join(', ')}</b>. Click a chamber to move all.</>}
          </p>
          <div className="text-[9.5px] text-[#9e8b74]">Right-click any chamber to order · Shift adds/removes · Esc clears</div>
        </div>
      );
    }

    if (paused) {
      return (
        <div className="h-full flex flex-col justify-between">
          <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#ebc25b]">Tactical Pause</div>
          <p className="text-[10.5px] leading-[1.3] text-[#d6c6ac]">
            Assign crew, shift organ power, toggle valves, and lock weapon targets while time is frozen.
          </p>
          <div className="text-[9.5px] text-[#9e8b74]">Press Space to resume</div>
        </div>
      );
    }

    return (
      <div className="h-full flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#b89660]">Inspector</span>
          <span className="text-[9.5px] uppercase tracking-[0.05em] text-[#8f7d68]">{activeWeather.label}</span>
        </div>
        <p className="text-[10.5px] leading-[1.3] text-[#b8a58c]">
          Hover any chamber, organ stack, crew member, or weapon for live stats.
        </p>
        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9.5px] text-[#9e8b74]">
          <span><b className="text-[#d6c6ac]">1–4</b> Weapons</span>
          <span><b className="text-[#d6c6ac]">F1–F5</b> Crew</span>
          <span><b className="text-[#d6c6ac]">Space</b> Pause</span>
          <span><b className="text-[#d6c6ac]">F / D</b> Hold / Valves</span>
        </div>
      </div>
    );
  })();

  const weaponSlots = Array.from({ length: Math.max(4, you.weapons.length) }, (_, i) => i);

  const youGait = raceMode ? getGaitLabel(you) : 'gallop';
  const foeGait = raceMode ? getGaitLabel(foe) : 'gallop';
  const youRaceBadge = raceMode
    ? you.lead <= 0 ? { text: 'ASH BURN!', cls: 'text-[#ffaba0] font-black' }
      : you.lead < RACE_CHOKE_LEAD ? { text: 'CHOKING', cls: 'text-[#ff8a7a] font-black' }
        : you.lead < RACE_WARN_LEAD && getStride(you) < -0.1 ? { text: 'SLIPPING', cls: 'text-[#ffd099] font-black' }
          : you.spur > 0 ? { text: `SPUR ${Math.ceil(you.spur)}s`, cls: 'text-[#fff2b8] font-black' }
            : { text: youGait.toUpperCase(), cls: youGait === 'drag' ? 'text-[#ff8a7a]' : youGait === 'limp' ? 'text-[#ffd099]' : 'text-[#9be894]' }
    : null;
  const foeRaceBadge = raceMode
    ? foe.lead <= 0 ? { text: 'ASH·NO GRAFT', cls: 'text-[#ffaba0] font-black' }
      : foe.lead < RACE_CHOKE_LEAD ? { text: 'SLIPPING: KILL IT FOR THE GRAFT', cls: 'text-[#ffd099] font-black' }
        : { text: foeGait.toUpperCase(), cls: foeGait === 'drag' ? 'text-[#ff8a7a]' : foeGait === 'limp' ? 'text-[#ffd099]' : 'text-[#d6c6ac]' }
    : null;

  if (bodyMode) {
    const toBodyPt = (e: { clientX: number; clientY: number }, el: HTMLElement) => {
      const rect = el.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * BODY_FIELD_W,
        y: ((e.clientY - rect.top) / rect.height) * BODY_FIELD_H,
      };
    };
    const missLeft = bodyAimMissUntilRef.current - performance.now();
    const makePic = () => ({
      now: performance.now() / 1000,
      still: false,
      paused,
      scrollDist: raceScrollRef.current,
      youLead: raceDisplayLeadRef.current.you,
      foeLead: raceDisplayLeadRef.current.foe,
      selected,
      aiming,
      hover: bodyHover,
      hideLabels,
      heartDragBpm: bodyHeartDragBpm,
      clampDrag: bodyClampDrag,
      aimDragTo: bodyAimDragTo,
      aimMissPulse: missLeft > 0 ? Math.min(1, missLeft / 450) : 0,
      feedAsk,
      pointer: bodyPointerRef.current,
    });
    const triggerAimMiss = () => {
      bodyAimMissUntilRef.current = performance.now() + 2200;
      refuse(`Aim missed — click one of ${foe.name}'s glowing organs to aim`);
    };
    const rescueCollapsed = (victimId: number) => {
      const preferred = selected.find((id) => {
        const k = you.crew.find((c) => c.id === id);
        return Boolean(k && k.collapsed <= 0);
      });
      const no = orderRescueCrew(you, victimId, preferred);
      if (refuse(no)) return;
      const v = you.crew.find((c) => c.id === victimId);
      setNotice({ text: `Sending help to drag ${v?.name ?? 'crew'} to the Crop`, until: performance.now() + 2200 });
      playSound('pawn_land');
      refresh();
    };
    const onBodyMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const pt = toBodyPt(e, e.currentTarget);
      bodyPointerRef.current = pt;
      setBodyHover(hitTestBodyPoint(fight.current, makePic(), pt.x, pt.y));
    };
    const onBodyDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const cv = e.currentTarget;
      const pt = toBodyPt(e, cv);
      const hit = hitTestBodyPoint(fight.current, makePic(), pt.x, pt.y);
      if (s.outcome && !collapseDone) { setCollapseDone(true); return; }
      if (!hit) {
        if (aiming !== null) triggerAimMiss();
        return;
      }
      e.preventDefault();

      if (hit.kind === 'clamp' && e.button === 0) {
        const id = hit.id;
        const startY = e.clientY;
        const startOpen = you.clamps[id];
        let moved = false;
        setBodyClampDrag(id);
        const onMv = (ev: PointerEvent) => {
          const dy = ev.clientY - startY;
          if (Math.abs(dy) >= 5) moved = true;
          if (moved) {
            setVesselClamp(you, id, startOpen - dy / 70);
            refresh();
          }
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMv);
          window.removeEventListener('pointerup', onUp);
          setBodyClampDrag(null);
          if (!moved) {
            cycleVesselClamp(you, id);
            playSound('flip');
            refresh();
          } else {
            playSound('armor');
          }
        };
        window.addEventListener('pointermove', onMv);
        window.addEventListener('pointerup', onUp);
        return;
      }

      if (hit.kind === 'organ' && hit.side === 'you' && hit.room === 'heart' && e.button === 0) {
        const startY = e.clientY;
        const startBpm = you.heartRate;
        let moved = false;
        setBodyHeartDragBpm(startBpm);
        const onMv = (ev: PointerEvent) => {
          const dy = ev.clientY - startY;
          if (Math.abs(dy) >= 5) moved = true;
          if (moved) {
            const next = Math.max(BODY_BPM_MIN, Math.min(BODY_BPM_MAX, Math.round(startBpm - dy * 1.1)));
            setHeartRate(you, next);
            setBodyHeartDragBpm(next);
            refresh();
          }
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMv);
          window.removeEventListener('pointerup', onUp);
          setBodyHeartDragBpm(null);
          if (!moved) {
            if (aiming !== null) triggerAimMiss();
            else if (selected.length > 0) {
              orderCrewGroup(you, selected, 'heart');
              playSound('pawn_land'); setFeedAsk(null); refresh();
            }
          }
        };
        window.addEventListener('pointermove', onMv);
        window.addEventListener('pointerup', onUp);
        return;
      }

      if (hit.kind === 'weapon' && hit.side === 'you') {
        if (e.button === 2) {
          if (you.weapons[hit.slot]) you.weapons[hit.slot].target = null;
          if (aiming === hit.slot) setAiming(null);
          playSound('flip'); refresh();
          return;
        }
        const slot = hit.slot;
        setSelected([]); setFeedAsk(null); setAiming(slot);
        setBodyAimDragTo(pt);
        let moved = false;
        const onMv = (ev: PointerEvent) => {
          const p2 = toBodyPt(ev, cv);
          if (Math.hypot(p2.x - pt.x, p2.y - pt.y) >= 12) moved = true;
          setBodyAimDragTo(p2);
        };
        const onUp = (ev: PointerEvent) => {
          window.removeEventListener('pointermove', onMv);
          window.removeEventListener('pointerup', onUp);
          setBodyAimDragTo(null);
          if (!moved) return;
          const p2 = toBodyPt(ev, cv);
          const drop = hitTestBodyPoint(fight.current, makePic(), p2.x, p2.y);
          if (drop && ((drop.kind === 'organ' && drop.side === 'foe') || (drop.kind === 'weapon' && drop.side === 'foe') || drop.kind === 'foe_silhouette')) {
            const target = drop.kind === 'organ' ? drop.room : 'gut';
            aimWeapon(you, slot, target);
            bodyAimMissUntilRef.current = 0;
            playSound('flip'); setAiming(null); refresh();
          } else {
            triggerAimMiss();
          }
        };
        window.addEventListener('pointermove', onMv);
        window.addEventListener('pointerup', onUp);
        return;
      }

      if (hit.kind === 'vent') {
        const nowOpen = toggleVent(you, hit.room);
        playSound(nowOpen ? 'flip' : 'armor'); refresh(); return;
      }
      if (hit.kind === 'door') {
        const nowClosed = toggleDoor(you, hit.a, hit.b);
        playSound(nowClosed ? 'armor' : 'flip'); refresh(); return;
      }
      if (hit.kind === 'crew' && e.button === 0) {
        const clickedCrew = you.crew.find((c) => c.id === hit.id);
        if (clickedCrew && clickedCrew.collapsed > 0) { rescueCollapsed(clickedCrew.id); return; }
        pickCrew(hit.id, e.shiftKey); return;
      }
      if (hit.kind === 'organ' && hit.side === 'you') {
        if (aiming !== null) { triggerAimMiss(); return; }
        const fallenHere = you.crew.find((c) => c.room === hit.room && c.collapsed > 0 && c.carriedBy === null);
        if (fallenHere && (selected.length === 0 || hit.room !== 'crop')) {
          rescueCollapsed(fallenHere.id); return;
        }
        if (selected.length === 0) { refuse('Select a crew face first, then click an organ'); return; }
        if (hit.room === 'maw' && selected.length === 1) {
          askFeed(selected[0]); return;
        }
        orderCrewGroup(you, selected, hit.room);
        playSound('pawn_land'); setFeedAsk(null); refresh(); return;
      }
      if ((hit.kind === 'organ' && hit.side === 'foe') || (hit.kind === 'weapon' && hit.side === 'foe') || hit.kind === 'foe_silhouette') {
        if (aiming === null) { refuse('Click a weapon sac first (or 1–3), then an enemy organ'); return; }
        const target = hit.kind === 'organ' ? hit.room : 'gut';
        aimWeapon(you, aiming, target);
        bodyAimMissUntilRef.current = 0;
        playSound('flip'); setAiming(null); refresh();
      }
    };
    const onBodyWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
      if (bodyHover?.kind === 'organ' && bodyHover.side === 'you' && bodyHover.room === 'heart') {
        e.preventDefault();
        setHeartRate(you, you.heartRate + (e.deltaY < 0 ? 5 : -5));
        refresh();
      }
    };
    const spurNo = getSpurRefusal(you, true);
    const bloodLitres = Math.ceil(you.blood * BODY_LITRES_PER_BLOOD);
    const maxLitres = you.maxBlood * BODY_LITRES_PER_BLOOD;
    const noticeLive = notice && notice.until > performance.now();
    const strained = you.heartStrain >= BODY_FALTER_STRAIN || you.heartFaltering;
    const feedTarget = feedAsk !== null ? you.crew.find((c) => c.id === feedAsk) : null;

    return (
      <div
        className="absolute inset-0 bg-[#0c0908] text-[#eadfc8] select-none overflow-hidden flex flex-col"
        style={{ fontFamily: 'system-ui, "Segoe UI", sans-serif' }}
      >
        <div className="relative w-full flex-1 min-h-0 overflow-hidden bg-[#130c0b]">
          <canvas
            ref={canvasRef}
            onPointerMove={onBodyMove}
            onPointerLeave={() => { bodyPointerRef.current = null; setBodyHover(null); }}
            onPointerDown={onBodyDown}
            onContextMenu={(e) => e.preventDefault()}
            onWheel={onBodyWheel}
            className="block w-full h-full cursor-pointer"
          />

          {/* Aim-miss / status toast pill */}
          {noticeLive && !hideLabels && !bodyIntroOpen && (
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 bg-[#1a0e0c]/95 border border-[#ebc25b] text-[12.5px] font-bold text-[#fff2b8] shadow-lg">
              {notice.text}
            </div>
          )}

          {/* Maw sacrifice confirm */}
          {feedTarget && !hideLabels && !bodyIntroOpen && (
            <div className="absolute top-3 right-3 z-20 w-[300px] bg-[#1a0c0b]/95 border border-[#e3493b] px-4 py-3 shadow-xl">
              <div className="text-[12px] font-bold text-[#ffaba0] mb-2">
                Feed {feedTarget.name} to the Maw for +{getFeedBlood(you) * BODY_LITRES_PER_BLOOD} L?
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => { feedCrew(you, feedTarget.id); setFeedAsk(null); refresh(); }} className={`${BTN} flex-1 h-8 text-[11.5px] font-bold bg-[#8f1d16] border-[#ff8a7a] text-white`}>
                  Feed {feedTarget.name}
                </button>
                <button type="button" onClick={() => setFeedAsk(null)} className={`${BTN} px-3 h-8 text-[11.5px] bg-black/40 border-[#6e4a30]`}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Start-paused instruction card */}
          {bodyIntroOpen && !hideLabels && !s.outcome && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/45">
              <div className="w-[460px] bg-[#140d0b]/96 border border-[#ba8332] px-6 py-5 shadow-2xl">
                <h1 className={`${HEAD} text-[20px] text-[#fff2b8] mb-2`}>Her Body Is the Controls</h1>
                <ul className="space-y-1.5 text-[12.5px] leading-[1.35] text-[#dfd1b8] mb-4">
                  <li><b className="text-[#ffaba0]">Drag her Heart</b> (or ↑/↓) to set her rhythm. Above {BODY_STRAIN_BPM} BPM surges weapons, legs &amp; air while building strain; at or below {BODY_CLOT_BPM} BPM wounds clot on their own and strain drains fast.</li>
                  <li><b className="text-[#ffe2a0]">Click or drag a Clamp</b> on an artery to ration blood and slow bleeding wounds.</li>
                  <li><b className="text-[#ebc25b]">Click a Belly Sac</b> (or 1–3), then click one of <b>{foe.name}’s</b> organs to aim.</li>
                  <li><b className="text-[#9be894]">Space</b> pauses and unpauses at any time. Every order works while paused.</li>
                </ul>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => { setBodyIntroOpen(false); setPaused(false); playSound('bell'); }}
                    className={`${BTN} flex-1 h-10 text-[13px] font-bold bg-[#8f1d16] border-[#ff8a7a] hover:bg-[#ad2b24] text-white`}
                  >
                    Begin Fight (Space)
                  </button>
                  <button
                    type="button"
                    onClick={() => { setBodyIntroOpen(false); setPaused(true); playSound('flip'); }}
                    className={`${BTN} w-[150px] h-10 text-[12.5px] bg-black/40 border-[#6e4a30] hover:border-[#ebc25b]`}
                  >
                    Stay Paused
                  </button>
                </div>
              </div>
            </div>
          )}

          {s.outcome && collapseDone && !hideLabels && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/55">
              <div className="w-[440px] bg-[#140d0b] border border-[#ba8332] px-6 py-5 shadow-2xl">
                <h1 className={`${HEAD} text-[26px] mb-1 ${s.outcome === 'won' ? 'text-[#fff2b8]' : 'text-[#ff8a7a]'}`}>
                  {s.outcome === 'won' ? (s.wonByAsh ? 'The Gaunt lost to the ash' : 'The Gaunt is down') : 'Mother Tallow falls'}
                </h1>
                <p className="text-[14px] text-[#d8c9ae] mb-4">{s.ending}</p>
                <div className="flex gap-2.5">
                  <button type="button" onClick={restartBodyFight} className={`${BTN} flex-1 h-10 text-[13px] font-bold bg-[#8f1d16] border-[#ff8a7a] hover:bg-[#ad2b24] text-white`}>
                    Fight Again
                  </button>
                  <button type="button" onClick={onExit} className={`${BTN} w-[110px] h-10 text-[13px] bg-black/40 border-[#6e4a30] hover:border-[#ebc25b]`}>
                    Leave
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* === COMPACT <= 80px BOTTOM STRIP (76px exact at 1280x720) === */}
        <div className="h-[76px] shrink-0 w-full bg-[#0e0908] border-t border-[#4a3224] px-3 flex items-center gap-3">
          {/* Crew Faces */}
          <div className="flex items-center gap-1.5 shrink-0">
            {you.def.crew.map((def, i) => {
              const alive = you.crew.find((c) => c.id === i);
              const collapsed = Boolean(alive && alive.collapsed > 0);
              const sel = Boolean(alive && !collapsed && selected.includes(i));
              const hpPct = alive ? Math.max(0, Math.min(1, alive.hp / CREW_HP)) : 0;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={!alive}
                  title={hideLabels ? undefined : collapsed ? `${def.name} is collapsed (${Math.ceil(alive!.collapsed)}s)! Click to rescue to Crop.` : `${def.name} (${TRADES[def.trade].name}) · F${i + 1}`}
                  onClick={() => {
                    if (!alive) return;
                    if (collapsed) rescueCollapsed(i);
                    else pickCrew(i, false);
                  }}
                  className={`${BTN} relative w-[48px] h-[54px] flex flex-col items-center justify-center bg-[#18100d] ${
                    !alive ? 'opacity-30 border-[#2e1e17]'
                      : collapsed ? 'border-[#ff473d] bg-[#361110]'
                        : sel ? 'border-[#fff2b8] bg-[#362218]'
                          : 'border-[#5c3e2b] hover:border-[#ebc25b]'
                  }`}
                >
                  <PixelImg cv={getCrewSprite(def.trade, 0, 'you')} w={22} h={26} className={collapsed ? 'rotate-90 opacity-80' : ''} />
                  {!hideLabels && (
                    <span className={`text-[8.5px] font-bold leading-none mt-0.5 truncate max-w-[44px] ${collapsed ? 'text-[#ff8a7a]' : 'text-[#e3d5b5]'}`}>
                      {collapsed ? `${Math.ceil(alive!.collapsed)}s` : def.name}
                    </span>
                  )}
                  <span className="absolute inset-x-0.5 bottom-0.5 h-[3px] bg-[#0a0605]">
                    <span className="block h-full" style={{ width: `${Math.round((collapsed ? (alive!.collapsed / BODY_COLLAPSE_TIME) : hpPct) * 100)}%`, background: collapsed ? '#ff473d' : hpPct > 0.5 ? '#9be894' : hpPct > 0.25 ? '#ebc25b' : '#e3493b' }} />
                  </span>
                </button>
              );
            })}
          </div>

          {/* Live ECG Heartbeat Trace + Heart Rate & Strain Controls */}
          <div className="flex items-center gap-2 shrink-0 pl-2 border-l border-[#3d281c]">
            <canvas ref={ecgRef} width={152} height={48} className="border border-[#3d281c] bg-[#090605] shrink-0" />
            <div className="flex flex-col items-center justify-center w-[94px] shrink-0">
              {!hideLabels && (
                <div className="flex flex-col items-center leading-none mb-1">
                  <span className={`text-[13.5px] font-black tabular-nums ${strained ? 'text-[#ff6e9c]' : you.heartRate > BODY_STRAIN_BPM ? 'text-[#ff9f66]' : 'text-[#fff2b8]'}`}>
                    {Math.round(you.heartRate)} <span className="text-[8.5px] font-bold text-[#b89660]">BPM</span>
                  </span>
                  <span className={`text-[8.5px] font-extrabold tabular-nums mt-0.5 ${strained ? 'text-[#ff6a5c]' : you.heartStrain >= 20 ? 'text-[#ffd099]' : 'text-[#8f7d68]'}`}>
                    {you.heartFaltering ? 'FALTER!' : `STR ${Math.round(you.heartStrain)}%`}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Slow heart rate"
                  onClick={() => { setHeartRate(you, you.heartRate - 10); refresh(); }}
                  className={`${BTN} w-7 h-5 text-[13px] font-bold bg-[#1a100d] border-[#6e4a30] hover:border-[#ebc25b] flex items-center justify-center`}
                >
                  {hideLabels ? <span className="block w-2.5 h-[2px] bg-[#eadfc8]" /> : '−'}
                </button>
                <button
                  type="button"
                  aria-label="Raise heart rate"
                  onClick={() => { setHeartRate(you, you.heartRate + 10); refresh(); }}
                  className={`${BTN} w-7 h-5 text-[13px] font-bold bg-[#2c1512] border-[#a64035] hover:border-[#ff8a7a] flex items-center justify-center`}
                >
                  {hideLabels ? <span className="relative block w-2.5 h-2.5"><span className="absolute inset-x-0 top-1 h-[2px] bg-[#ffaba0]" /><span className="absolute inset-y-0 left-1 w-[2px] bg-[#ffaba0]" /></span> : '+'}
                </button>
              </div>
            </div>
          </div>

          {/* Plain Numeric Readings (no bars — body colour & ECG carry the rest) */}
          <div className="flex items-center gap-5 flex-1 min-w-0 pl-3 border-l border-[#3d281c]">
            {!hideLabels ? (
              <>
                <div className="shrink-0">
                  <div className="text-[9px] font-bold tracking-[0.08em] text-[#b8867a]">BLOOD</div>
                  <div className={`text-[18px] font-black tabular-nums leading-none ${you.blood < you.maxBlood * 0.35 ? 'text-[#ff8a7a]' : 'text-[#f2d6ce]'}`}>
                    {bloodLitres} <span className="text-[11px] font-bold text-[#9c786e]">/ {maxLitres} L</span>
                  </div>
                </div>
                <div className={`shrink-0 ${getRoom(you, 'lungs').hp <= 0 || you.breath < BODY_LOW_O2_WARN ? 'bg-[#3d1010] border border-[#ff5c4d] px-2 py-0.5' : ''}`}>
                  <div className={`text-[9px] font-bold tracking-[0.08em] ${getRoom(you, 'lungs').hp <= 0 || you.breath < BODY_LOW_O2_WARN ? 'text-[#ffaba0]' : 'text-[#78a6b8]'}`}>
                    {getRoom(you, 'lungs').hp <= 0 ? 'LUNGS DEAD!' : you.breath < BODY_LOW_O2_WARN ? 'LOW O₂!' : 'O₂'}
                  </div>
                  <div className={`text-[18px] font-black tabular-nums leading-none ${getRoom(you, 'lungs').hp <= 0 || you.breath < BODY_LOW_O2_WARN ? 'text-[#fff2b8]' : 'text-[#9ee3f7]'}`}>
                    {Math.ceil(you.breath)}%
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1" />
            )}
          </div>

          {/* Compact Action Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={Boolean(s.outcome)}
              onClick={fireSpur}
              className={`${BTN} h-[42px] px-2.5 text-[10.5px] font-extrabold uppercase ${
                you.spur > 0 ? 'bg-[#ebc25b] text-[#151210] border-[#fff2b8]'
                  : spurNo ? 'bg-[#170e0c] border-[#4a3224] text-[#7a695c] opacity-65'
                    : 'bg-[#5c1812] border-[#ff8a7a] text-[#fff2b8] hover:bg-[#80221a]'
              }`}
            >
              {hideLabels ? <span className="inline-block w-3 h-3 rounded-full bg-[#ff6a5c]" /> : you.spur > 0 ? `Spur ${Math.ceil(you.spur)}s` : you.spurCooldown > 0 ? `Spur ${Math.ceil(you.spurCooldown)}s` : `Spur −${SPUR_BLOOD_COST * BODY_LITRES_PER_BLOOD}L`}
            </button>
            <button
              type="button"
              aria-pressed={you.holdFire}
              onClick={flipHold}
              className={`${BTN} h-[42px] px-2.5 text-[10.5px] font-extrabold uppercase ${you.holdFire ? 'bg-[#ebc25b] text-[#151210] border-[#fff2b8]' : 'bg-[#1a100d] border-[#6e4a30] text-[#e6d8be]'}`}
            >
              {hideLabels ? <span className="inline-block w-3 h-3 border-2 border-[#ebc25b]" /> : you.holdFire ? 'Hold On' : 'Hold'}
            </button>
            <button
              type="button"
              onClick={() => { if (bodyIntroOpen) { setBodyIntroOpen(false); setPaused(false); } else setPaused((p) => !p); }}
              className={`${BTN} h-[42px] px-2.5 text-[10.5px] font-extrabold uppercase ${paused ? 'bg-[#ebc25b] text-[#151210] border-[#fff2b8]' : 'bg-[#1a100d] border-[#6e4a30] text-[#e6d8be]'}`}
            >
              {hideLabels ? <span className="inline-block w-2.5 h-3 border-x-2 border-[#fff2b8]" /> : paused ? 'Paused' : 'Pause'}
            </button>
            <button
              type="button"
              aria-label="Help"
              onClick={() => { setBodyIntroOpen((o) => !o); setPaused(true); }}
              className={`${BTN} h-[42px] w-8 text-[12px] font-bold bg-[#1a100d] border-[#6e4a30] text-[#e6d8be] flex items-center justify-center`}
            >
              {hideLabels ? <span className="inline-block w-2 h-2 rounded-full border border-[#e6d8be]" /> : '?'}
            </button>
            <button
              type="button"
              aria-label="Toggle labels"
              onClick={() => setHideLabels((h) => !h)}
              className={`${BTN} h-[42px] px-2 text-[10px] font-bold uppercase ${hideLabels ? 'bg-[#2a2210] border-[#ebc25b]' : 'bg-[#1a100d] border-[#6e4a30] text-[#b8a58c]'}`}
            >
              {hideLabels ? <span className="inline-block w-3 h-2 rounded-full border border-[#ebc25b]" /> : 'Text · H'}
            </button>
            <button
              type="button"
              onClick={onExit}
              className={`${BTN} h-[42px] px-2.5 text-[10px] font-bold uppercase bg-[#1a100d] border-[#6e4a30] text-[#b8a58c]`}
            >
              {hideLabels ? <span className="inline-block w-2.5 h-2.5 rotate-45 border border-[#b8a58c]" /> : 'Leave'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="absolute inset-0 bg-[#0c0908] text-[#eadfc8] select-none overflow-hidden"
      style={{ fontFamily: 'system-ui, "Segoe UI", sans-serif' }}
    >
      {/* === TOP TELEMETRY STRIP (overlay y=0..50, clears canvas PAUSED & enemy weapon timers at y=54) === */}
      <div className="pointer-events-none absolute top-0 inset-x-0 z-10 h-[50px] px-2.5 py-1 bg-gradient-to-b from-[#110b09]/95 via-[#110b09]/85 to-transparent flex items-start justify-between gap-3">
        {/* TOP-LEFT: Mother Tallow Plaque */}
        <div className="pointer-events-auto w-[360px] shrink-0 bg-[#0b0706]/92 border border-[#6e4a30] px-2 py-1 flex flex-col gap-1">
            <Bar value={you.blood} max={you.maxBlood} colour="#b82920" label={you.name} sub={youRaceBadge ? `· ${youRaceBadge.text}` : undefined} />
            <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold tracking-[0.04em] tabular-nums">
              <div
                className="flex items-center gap-1 cursor-help"
                title={`${ORGANS.scab.name}: ${ORGANS.scab.role}`}
                onPointerEnter={() => inspectOrgan('you', 'scab')}
                onPointerLeave={clearHovers}
              >
                <PixelImg cv={getUiIcon('scab')} w={12} h={12} />
                <span className="flex gap-1">
                  {Array.from({ length: Math.max(1, youScabMax) }, (_, i) => (
                    <span
                      key={i}
                      className={`w-2.5 h-2.5 rotate-45 border ${
                        i >= youScabMax
                          ? 'border-[#3a2820] bg-[#140c0a]'
                          : i < you.scab
                            ? 'border-[#fff2b8] bg-[#e3d5b5]'
                            : 'border-[#8c6b3a] bg-[#2a1c14]'
                      }`}
                    />
                  ))}
                </span>
              </div>
              <span
                className="text-[#d8c9ae] cursor-help"
                title={`${ORGANS.legs.name}: ${ORGANS.legs.role}`}
                onPointerEnter={() => inspectOrgan('you', 'legs')}
                onPointerLeave={clearHovers}
              >
                DODGE <b className="text-[#ffe2a0]">{Math.round(getDodge(you) * 100)}%</b>
              </span>
              <span
                className="text-[#d8c9ae] cursor-help"
                title={`${ORGANS.eye.name}: ${ORGANS.eye.role}`}
                onPointerEnter={() => inspectOrgan('you', 'eye')}
                onPointerLeave={clearHovers}
              >
                AIM <b className={isBlind(you) ? 'text-[#ff7a6e]' : 'text-[#ffe2a0]'}>{isBlind(you) ? 'BLIND' : `${Math.round(getHitChance(you, foe, raceMode) * 100)}%`}</b>
              </span>
              <span
                className={`cursor-help ${you.breath < BREATH_CHOKE ? 'text-[#ff7a6e]' : you.breath < rotStarvePct ? 'text-[#ebc25b]' : 'text-[#7dc4d9]'}`}
                title={`${ORGANS.lungs.name}: ${ORGANS.lungs.role}`}
                onPointerEnter={() => inspectOrgan('you', 'lungs')}
                onPointerLeave={clearHovers}
              >
                BREATH <b>{Math.ceil(you.breath)}%</b>
              </span>
              <span className="ml-auto text-[#ebc25b] font-bold" title="Harvested Marrow for the Upgrade Bay">
                ◆ {run.marrow}
              </span>
            </div>
          </div>

        {/* TOP-CENTER: Primary Controls & Alert Rail */}
        <div className="pointer-events-auto flex-1 min-w-0 flex flex-col items-center justify-start gap-0.5">
            <div className="flex items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                disabled={phase !== 'fight' || Boolean(s.outcome)}
                className={`${BTN} h-7 px-3 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.08em] ${paused ? 'bg-[#ebc25b] text-[#151210] border-[#fff2b8]' : 'bg-[#1a110e] border-[#6e4a30] text-[#eadfc8] hover:border-[#d6a458]'}`}
              >
                {paused ? 'Paused · Space' : 'Pause · Space'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const sealed = toggleAllValves(you);
                  playSound(sealed ? 'armor' : 'flip');
                  refresh();
                }}
                onPointerEnter={() => inspectExtra({ kind: 'valves' })}
                onPointerLeave={clearHovers}
                disabled={phase !== 'fight' || Boolean(s.outcome)}
                className={`${BTN} h-7 px-2.5 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.07em] ${anyDoorClosed ? 'bg-[#382219] border-[#ebc25b] text-[#fff2b8]' : 'bg-[#1a110e] border-[#6e4a30] text-[#d6c6ac] hover:border-[#d6a458]'}`}
              >
                {anyDoorClosed ? 'Open Valves · D' : 'Seal Valves · D'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (openVentCount > 0) {
                    closeAllVents(you);
                    playSound('armor');
                    refresh();
                  } else {
                    setNotice({ text: 'All flank vents sealed — click a [VENT] hatch on Mother Tallow’s outer hull to vent a chamber', until: performance.now() + 2600 });
                  }
                }}
                onPointerEnter={() => inspectExtra({ kind: 'vents' })}
                onPointerLeave={clearHovers}
                disabled={phase !== 'fight' || Boolean(s.outcome)}
                className={`${BTN} h-7 px-2.5 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.07em] ${openVentCount > 0 ? 'bg-[#3d2514] border-[#ebc25b] text-[#fff2b8]' : 'bg-[#1a110e] border-[#6e4a30] text-[#d6c6ac] hover:border-[#d6a458]'}`}
              >
                {openVentCount > 0 ? `Seal Vents (${openVentCount}) · V` : 'Vents · V'}
              </button>
              <button
                type="button"
                onClick={() => (leaveAsk || phase === 'brief' || s.outcome ? onExit() : setLeaveAsk(true))}
                onBlur={() => setLeaveAsk(false)}
                className={`${BTN} h-7 px-2.5 whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.08em] bg-[#1a110e] border-[#6e4a30] text-[#d6c6ac] hover:border-[#d6a458]`}
              >
                {leaveAsk ? 'Really?' : 'Leave'}
              </button>
            </div>

            <div className="h-[24px] flex items-center justify-center gap-1.5">
              {alerts.length > 0 ? (
                alerts.map((a, i) => (
                  <span key={i} className={`inline-flex items-center gap-1 whitespace-nowrap px-1.5 h-[22px] text-[10.5px] font-extrabold tracking-[0.05em] border ${a.cls}`}>
                    <PixelImg cv={getUiIcon(a.icon)} w={13} h={13} />
                    {a.text}
                  </span>
                ))
              ) : (
                <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7a695c]">
                  Crossing {stage + 1} of {FOE_ROSTER.length} · {activeWeather.label}
                </span>
              )}
            </div>
          </div>

        {/* TOP-RIGHT: Symmetric Enemy Plaque */}
        <div className="pointer-events-auto w-[360px] shrink-0 bg-[#0b0706]/92 border border-[#6e4a30] px-2 py-1 flex flex-col gap-1">
            <Bar value={foe.blood} max={foe.maxBlood} colour="#a6241d" label={foe.name} sub={foeRaceBadge ? `· ${foeRaceBadge.text}` : undefined} />
            <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold tracking-[0.04em] tabular-nums">
              <div
                className="flex items-center gap-1 cursor-help"
                title={`${ORGANS.scab.name}: ${ORGANS.scab.role}`}
                onPointerEnter={() => inspectOrgan('foe', 'scab')}
                onPointerLeave={clearHovers}
              >
                <PixelImg cv={getUiIcon('scab')} w={12} h={12} />
                <span className="flex gap-1">
                  {Array.from({ length: Math.max(1, foeScabMax) }, (_, i) => (
                    <span
                      key={i}
                      className={`w-2.5 h-2.5 rotate-45 border ${
                        i >= foeScabMax
                          ? 'border-[#3a2820] bg-[#140c0a]'
                          : i < foe.scab
                            ? 'border-[#fff2b8] bg-[#e3d5b5]'
                            : 'border-[#8c6b3a] bg-[#2a1c14]'
                      }`}
                    />
                  ))}
                </span>
              </div>
              <span
                className="text-[#d8c9ae] cursor-help"
                title={`${ORGANS.legs.name}: ${ORGANS.legs.role}`}
                onPointerEnter={() => inspectOrgan('foe', 'legs')}
                onPointerLeave={clearHovers}
              >
                DODGE <b className="text-[#ffe2a0]">{Math.round(getDodge(foe) * 100)}%</b>
              </span>
              <span
                className={`cursor-help ${foe.breath < BREATH_CHOKE ? 'text-[#ff7a6e]' : 'text-[#7dc4d9]'}`}
                title={`${ORGANS.lungs.name}: ${ORGANS.lungs.role}`}
                onPointerEnter={() => inspectOrgan('foe', 'lungs')}
                onPointerLeave={clearHovers}
              >
                BREATH <b>{Math.ceil(foe.breath)}%</b>
              </span>
              <span className="text-[#ebc25b]">FOE {stage + 1}/{FOE_ROSTER.length}</span>
            </div>
          </div>
        </div>

      {/* === FULL-BLEED NATIVE 2X PIXEL BATTLEFIELD (1280 x 720) === */}
      <div
        ref={battlefieldRef}
        onPointerMove={onBattlefieldPointerMove}
        onPointerLeave={() => { if (raceMode) { setRaceHover(null); clearHovers(); } }}
        onPointerDown={onBattlefieldPointerDown}
        onContextMenu={(e) => { if (raceMode) e.preventDefault(); }}
        className="absolute inset-0"
        style={{ width: FIELD_W, height: FIELD_H }}
      >
          <canvas ref={canvasRef} className="absolute inset-0" style={{ width: FIELD_W, height: FIELD_H }} />
          {!raceMode && rooms('you', you)}
          {!raceMode && getVents(you).map((v) => {
            const open = isVentOpen(you, v.room);
            const w = v.upright ? 20 : 38;
            const h = v.upright ? 38 : 20;
            const cx = LEFT.you + v.x * CELL;
            const cy = TOP + v.y * CELL;
            return (
              <button
                key={`vent-${v.room}`}
                type="button"
                aria-label={`${ORGANS[v.room].name} flank vent (${open ? 'open' : 'sealed'})`}
                className={`${BTN} absolute z-[6] border-transparent bg-transparent`}
                style={{ left: cx - w / 2, top: cy - h / 2, width: w, height: h }}
                onPointerEnter={() => inspectVent(v.room)}
                onPointerLeave={clearHovers}
                onClick={(e) => {
                  e.stopPropagation();
                  if (s.outcome) return;
                  const nowOpen = toggleVent(you, v.room);
                  playSound(nowOpen ? 'flip' : 'armor');
                  refresh();
                }}
              />
            );
          })}
          {!raceMode && getDoors(you).map((d) => {
            const closed = isDoorClosed(you, d.a, d.b);
            const w = d.upright ? 18 : 34;
            const h = d.upright ? 34 : 18;
            const cx = LEFT.you + d.x * CELL;
            const cy = TOP + d.y * CELL;
            return (
              <button
                key={`door-${d.key}`}
                type="button"
                aria-label={`${ORGANS[d.a].name}–${ORGANS[d.b].name} valve (${closed ? 'sealed' : 'open'})`}
                className={`${BTN} absolute z-[2] border-transparent bg-transparent`}
                style={{ left: cx - w / 2, top: cy - h / 2, width: w, height: h }}
                onPointerEnter={() => inspectDoor(d.key)}
                onPointerLeave={() => setHoverDoor((cur) => (cur === d.key ? null : cur))}
                onClick={() => {
                  if (s.outcome && !collapseDone) { setCollapseDone(true); return; }
                  const nowClosed = toggleDoor(you, d.a, d.b);
                  playSound(nowClosed ? 'armor' : 'flip');
                  refresh();
                }}
              />
            );
          })}
          {!raceMode && rooms('foe', foe)}
          {dragBox && (
            <div
              className="pointer-events-none absolute z-[8] border border-[#ffe2a0] bg-[#ebc25b]/15"
              style={{ left: dragBox.x, top: dragBox.y, width: dragBox.w, height: dragBox.h }}
            />
          )}
        </div>

      {/* === BOTTOM COMMAND DECK (1280 x 206, pinned y=514..720 below ground line) === */}
      <div className="absolute bottom-0 inset-x-0 z-10 h-[206px] bg-[#110b09]/95 border-t border-[#5c3e2b] flex">
          {/* COL 1: CREW ROSTER (248px) */}
          <div className="w-[248px] shrink-0 border-r border-[#3d281c] p-2 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-1 mb-1">
              <span className="text-[9.5px] font-extrabold uppercase tracking-[0.1em] text-[#b89660]">Crew</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onPointerEnter={() => inspectExtra({ kind: 'stations', mode: 'save' })}
                  onPointerLeave={clearHovers}
                  onClick={() => {
                    saveStations(you);
                    playSound('flip');
                    refresh();
                  }}
                  className={`${BTN} h-[18px] px-1.5 text-[8.5px] font-extrabold uppercase tracking-[0.05em] bg-[#1a110e] border-[#5c3e2b] text-[#d6c6ac] hover:border-[#ebc25b] hover:text-[#ffe2a0]`}
                >
                  Save
                </button>
                <button
                  type="button"
                  onPointerEnter={() => inspectExtra({ kind: 'stations', mode: 'return' })}
                  onPointerLeave={clearHovers}
                  onClick={() => {
                    returnToStations(you);
                    playSound('pawn_land');
                    refresh();
                  }}
                  className={`${BTN} h-[18px] px-1.5 text-[8.5px] font-extrabold uppercase tracking-[0.05em] ${
                    anyOffStation
                      ? 'bg-[#332114] border-[#ebc25b] text-[#fff2b8] hover:bg-[#472e1b]'
                      : 'bg-[#1a110e] border-[#4a3123] text-[#8f7d68] hover:border-[#ba8332] hover:text-[#d6c6ac]'
                  }`}
                >
                  Return
                </button>
              </div>
            </div>

            <div className="flex-1 flex flex-col gap-[3px] overflow-hidden">
              {you.def.crew.map((def, id) => {
                const c = you.crew.find((k) => k.id === id);
                if (!c) {
                  return (
                    <div
                      key={id}
                      onPointerEnter={() => inspectExtra({ kind: 'crew', id })}
                      onPointerLeave={clearHovers}
                      className="h-[27px] flex items-center gap-1.5 px-1.5 bg-[#0c0706] border border-[#322119] text-[10.5px] text-[#7a695c]"
                    >
                      <PixelImg cv={getUiIcon('skull')} w={12} h={12} className="opacity-70 shrink-0" />
                      <span className="truncate">{def.name}</span>
                      <span className="ml-auto text-[9px] uppercase tracking-[0.08em] text-[#9e655b]">Lost</span>
                    </div>
                  );
                }
                const on = selected.includes(id);
                const low = c.hp <= 40;
                const hpPct = Math.max(0, Math.min(1, c.hp / CREW_HP));
                const hpCol = c.hp > 50 ? '#9be894' : c.hp > 25 ? '#ebc25b' : '#e3493b';
                const tm = TASK_META[c.task];
                const topRank = Math.max(...MASTERY_STATIONS.map((st) => getCrewMasteryRank(c, st)));
                const feedNo = getFeedRefusal(you, id);
                return (
                  <div
                    key={id}
                    onPointerEnter={() => inspectExtra({ kind: 'crew', id })}
                    onPointerLeave={clearHovers}
                    className={`w-full h-[27px] flex items-center gap-1 px-1 border transition-colors ${
                      on
                        ? 'bg-[#382219] border-[#fff2b8]'
                        : low
                          ? 'bg-[#2a100e] border-[#ad2b24]'
                          : 'bg-[#0b0706] border-[#4a3123] hover:border-[#ba8332]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => pickCrew(id, e.shiftKey)}
                      className="flex-1 min-w-0 h-full flex items-center gap-1.5 text-left cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffe2a0]"
                    >
                      <span
                        className="w-[20px] h-[18px] shrink-0 flex items-center justify-center text-[8.5px] font-black text-[#151210]"
                        style={{ background: TRADES[c.trade].colour }}
                      >
                        F{id + 1}
                      </span>
                      <span className="w-[16px] h-[20px] shrink-0 flex items-center justify-center">
                        <PixelImg cv={getCrewSprite(c.trade, 0, 'you')} w={14} h={16} />
                      </span>
                      <span className="min-w-0 flex-1 leading-none">
                        <span className="flex items-center justify-between gap-1">
                          <span className="truncate text-[10.5px] font-bold text-[#faf2dc]">{c.name}</span>
                          <span className="flex items-center gap-1 shrink-0">
                            {topRank > 0 && (
                              <span className="flex gap-[2px]" aria-label={`Mastery rank ${topRank}`}>
                                {Array.from({ length: topRank }, (_, pi) => (
                                  <span key={pi} className="w-[4px] h-[4px] bg-[#ebc25b]" />
                                ))}
                              </span>
                            )}
                            <span className="text-[8.5px] font-bold tabular-nums text-[#cdbfa6]">{Math.ceil(c.hp)}</span>
                          </span>
                        </span>
                        <span className="block h-[3px] mt-1 bg-[#1a110e] overflow-hidden">
                          <span className="block h-full origin-left" style={{ transform: `scaleX(${hpPct})`, background: hpCol }} />
                        </span>
                      </span>
                    </button>
                    {on && (
                      c.fated ? (
                        <span
                          className="shrink-0 h-[18px] px-1.5 flex items-center bg-[#4a1210] border border-[#ff8a7a] text-[8.5px] font-extrabold uppercase tracking-[0.04em] text-[#fff2b8]"
                          title={`${c.name} is marching to the Maw`}
                        >
                          MAW…
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            askFeed(id);
                          }}
                          aria-label={feedNo ? `Cannot feed ${c.name}: ${feedNo}` : `Feed ${c.name} to Maw`}
                          aria-disabled={Boolean(feedNo)}
                          title={feedNo || `Feed ${c.name} to Maw (+${feedGain} Blood & frenzy)`}
                          className={`${BTN} shrink-0 h-[18px] px-1.5 text-[8.5px] font-extrabold uppercase tracking-[0.05em] ${
                            feedAsk === id
                              ? 'bg-[#c92a22] border-[#fff2b8] text-[#fff2b8] font-black'
                              : `bg-[#6b1611] border-[#e3493b] text-[#ffe0d9] hover:bg-[#9c221b] hover:text-white hover:border-[#ff9c8a] ${feedNo ? 'opacity-45' : ''}`
                          }`}
                        >
                          {feedAsk === id ? 'FEED?' : 'FEED'}
                        </button>
                      )
                    )}
                    <span
                      className="w-[18px] h-[18px] shrink-0 flex items-center justify-center bg-[#140c0a] border border-[#3d281c] text-[11px] font-black leading-none"
                      style={{ color: tm.colour }}
                      title={tm.label}
                    >
                      {tm.icon ? <PixelImg cv={getUiIcon(tm.icon)} w={12} h={12} /> : tm.sym}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="h-[24px] mt-1 flex items-center gap-1.5">
              {feedAsk !== null ? (
                <>
                  <span className="flex-1 truncate text-[9.5px] font-bold text-[#ff9c8a]">
                    Confirm FEED? (+{feedGain} Blood)
                  </span>
                  <button
                    type="button"
                    onClick={() => setFeedAsk(null)}
                    className={`${BTN} h-[20px] px-2 text-[8.5px] font-bold uppercase tracking-[0.05em] bg-[#1a110e] border-[#5c3e2b] text-[#d6c6ac] hover:border-[#ebc25b] hover:text-[#fff2b8]`}
                  >
                    Cancel
                  </button>
                </>
              ) : selectedCrew.length > 0 ? (
                <span className="w-full text-center text-[9.5px] font-semibold text-[#ebc25b] truncate">
                  {selectedCrew.length === 1 ? selectedCrew[0].name : `${selectedCrew.length} selected`} · Click chamber
                </span>
              ) : (
                <span className="w-full text-center text-[9.5px] text-[#7a695c]">Drag-box or Shift-click for squad</span>
              )}
            </div>
          </div>

          {/* COL 2: HEART PULSE & ORGAN ALLOCATION (332px) */}
          <div className="w-[332px] shrink-0 border-r border-[#3d281c] p-2 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[9.5px] font-extrabold uppercase tracking-[0.1em] text-[#b89660]">
              <span>Heart Pulse</span>
              <span className="tabular-nums text-[#ebc25b]">{spare}/{you.pulseMax} Spare</span>
            </div>

            <div className="flex-1 flex items-end gap-2 py-1">
              {/* Bounded 2-Column Spare Pulse Pips */}
              <div
                className="w-[54px] shrink-0 flex flex-col items-center justify-end pr-2 border-r border-[#3d281c] cursor-help"
                title={`${ORGANS.heart.name}: ${ORGANS.heart.role}`}
                onPointerEnter={() => inspectOrgan('you', 'heart')}
                onPointerLeave={clearHovers}
              >
                <div className="w-[41px] h-[94px] flex flex-wrap-reverse content-start gap-[3px]">
                  {Array.from({ length: Math.max(1, you.pulseMax) }, (_, i) => (
                    <span
                      key={i}
                      className="w-[19px] h-[7px] border"
                      style={{
                        borderColor: i < spare ? '#fff2b8' : '#523828',
                        background: i < spare ? '#ebc25b' : '#1a100c',
                      }}
                    />
                  ))}
                </div>
                <span className="mt-1.5 text-[9.5px] font-extrabold uppercase tracking-[0.06em] text-[#ebc25b] leading-none">Heart</span>
              </div>

              {/* 5 Uniform Organ Power Columns */}
              <div className="flex-1 grid grid-cols-5 gap-1">
                {PULSE_ROWS.map((id) => {
                  const r = getRoom(you, id);
                  const want = getWant(you, id);
                  const hasTicks = you.ticks.some((t) => t.room === id);
                  const hasCrisis = r.rot > 0 || r.wound > 0 || r.hp === 0 || hasTicks;
                  const oState: OrganState = r.hp === 0 ? 'dead' : r.pulse > 0 ? 'pow' : 'dim';
                  const isGut = id === 'gut';
                  return (
                    <button
                      key={id}
                      type="button"
                      title={`${ORGANS[id].name}: ${ORGANS[id].role}`}
                      onPointerEnter={() => inspectOrgan('you', id)}
                      onPointerLeave={clearHovers}
                      onClick={() => {
                        if (isGut) return;
                        refuse(changePulse(you, id, 1));
                        refresh();
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        if (isGut) return;
                        changePulse(you, id, -1);
                        refresh();
                      }}
                      className={`${BTN} flex flex-col items-center py-1 bg-[#0b0706]/80 border-[#322119] hover:bg-[#221510] hover:border-[#8c643b]`}
                    >
                      <span className="flex flex-col-reverse gap-[2px] h-[64px] justify-start mb-1.5">
                        {Array.from({ length: r.maxHp }, (_, i) => (
                          <span
                            key={i}
                            className="w-[22px] h-[6px] border"
                            style={{
                              borderColor: i >= r.hp ? '#6e1c1a' : '#ba8332',
                              background: i >= r.hp ? '#2a0b09' : i < r.pulse ? '#ebc25b' : i < want ? '#6e4a1f' : '#1b110e',
                            }}
                          />
                        ))}
                      </span>
                      <span className={`w-[32px] h-[26px] flex items-center justify-center bg-[#0a0605] border ${hasCrisis ? 'border-[#e3493b]' : r.pulse > 0 ? 'border-[#ba8332]' : 'border-[#4a3224]'}`}>
                        <PixelImg cv={getOrganSprite(id, oState, 0)} w={22} h={18} />
                      </span>
                      <span className={`mt-1 text-[9.5px] font-bold uppercase tracking-[0.04em] leading-none ${r.hp === 0 ? 'text-[#ff8a7a]' : 'text-[#d6c6ac]'}`}>
                        {ORGAN_SHORT[id]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="text-[9.5px] text-center text-[#7a695c]">L-Click +Pulse · R-Click −Pulse (Gut auto-draws)</div>
          </div>

          {/* COL 3: ORDNANCE & TINCTURES (436px) */}
          <div className="w-[436px] shrink-0 border-r border-[#3d281c] p-2 flex flex-col gap-1.5">
            {/* Hold Fire + Spur (race) + Tincture Bar */}
            <div className="h-[28px] shrink-0 flex items-center gap-1.5">
              <button
                type="button"
                onClick={flipHold}
                aria-pressed={you.holdFire}
                className={`${BTN} ${raceMode ? 'w-[108px]' : 'w-[144px]'} h-full shrink-0 px-1.5 text-[10px] font-extrabold uppercase tracking-[0.05em] ${
                  you.holdFire
                    ? (readyCount > 0 && readyCount === fedCount ? 'bg-[#ebc25b] text-[#151210] border-[#fff2b8]' : 'bg-[#ba8332] text-[#151210] border-[#ffe2a0]')
                    : 'bg-[#1a100d] border-[#6e4a30] text-[#e6d8be] hover:border-[#d6a458]'
                }`}
              >
                {you.holdFire ? `Hold (${readyCount}/${fedCount}) · F` : raceMode ? 'Hold · F' : 'Hold Fire · F'}
              </button>
              {raceMode && (() => {
                const spurNo = getSpurRefusal(you, true);
                const spurLabel = you.spur > 0
                  ? `Spur ${Math.ceil(you.spur)}s`
                  : you.spurCooldown > 0
                    ? `Spur ${Math.ceil(you.spurCooldown)}s`
                    : `Spur −${SPUR_BLOOD_COST} · S`;
                return (
                  <button
                    type="button"
                    disabled={phase !== 'fight' || Boolean(s.outcome)}
                    aria-disabled={Boolean(spurNo)}
                    onPointerEnter={() => inspectExtra({ kind: 'spur' })}
                    onPointerLeave={clearHovers}
                    onClick={fireSpur}
                    className={`${BTN} w-[112px] h-full shrink-0 px-1.5 text-[10px] font-extrabold uppercase tracking-[0.04em] ${
                      you.spur > 0
                        ? 'bg-[#ebc25b] text-[#151210] border-[#fff2b8]'
                        : spurNo
                          ? 'bg-[#170e0c] border-[#4a3224] text-[#8f7d68] opacity-65'
                          : 'bg-[#5c1812] border-[#ff8a7a] text-[#fff2b8] hover:bg-[#80221a]'
                    }`}
                  >
                    {spurLabel}
                  </button>
                );
              })()}

              <div className="flex-1 h-full flex items-center gap-1.5 min-w-0">
                {run.tinctures.length > 0 ? (
                  run.tinctures.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      disabled={phase !== 'fight' || Boolean(s.outcome)}
                      onPointerEnter={() => inspectExtra({ kind: 'tincture', id: t.id })}
                      onPointerLeave={clearHovers}
                      onClick={() => triggerTincture(t.id)}
                      className={`${BTN} flex-1 h-full px-2 text-[10px] font-bold uppercase bg-[#261711] border-[#ba8332] hover:border-[#fff2b8] text-[#fff2b8] disabled:opacity-40 truncate`}
                    >
                      {t.name}{t.charges > 1 ? ` ×${t.charges}` : ''}
                    </button>
                  ))
                ) : (
                  <div className="flex-1 h-full flex items-center justify-center bg-[#0b0706] border border-[#2e1e17] text-[9.5px] uppercase tracking-[0.08em] text-[#6b5c50]">
                    No Tinctures Carried
                  </div>
                )}
              </div>
            </div>

            {/* Permanent 2x2 Weapon Bay (zero shrinking at 4 weapons) */}
            <div className="flex-1 grid grid-cols-2 grid-rows-2 gap-1.5">
              {weaponSlots.map((i) => {
                const w = you.weapons[i];
                const slotKey = SLOT_KEYS[i] ?? String(i + 1);
                if (!w) {
                  return (
                    <div
                      key={`empty-${i}`}
                      className="h-full flex items-center justify-center bg-[#0a0605]/70 border border-dashed border-[#322119] text-[9.5px] font-bold uppercase tracking-[0.08em] text-[#57483d]"
                    >
                      Slot {slotKey} · Empty
                    </div>
                  );
                }
                const def = WEAPONS[w.id];
                const ready = w.fed && isCharged(w);
                const barCol = weaponBarColour(w.id, ready);
                const tag = weaponTag(w.id);
                const shotCv = getShotSprite(shotKindFor(w.id));
                return (
                  <div
                    key={`${w.id}-${i}`}
                    onPointerEnter={() => inspectExtra({ kind: 'weapon', slot: i })}
                    onPointerLeave={clearHovers}
                    className={`relative h-full flex border ${
                      aiming === i
                        ? 'border-[#fff2b8] bg-[#382219]'
                        : ready
                          ? 'border-[#ebc25b] bg-[#24160f]'
                          : 'border-[#4f3425] bg-[#0b0706] hover:border-[#ba8332]'
                    }`}
                  >
                    {/* Vertical Charge Tube */}
                    <div className="relative w-[8px] h-full bg-[#070403] border-r border-[#4a3326] overflow-hidden shrink-0">
                      <div
                        className="absolute inset-x-0 bottom-0 origin-bottom"
                        style={{
                          height: `${Math.round((w.charge / def.charge) * 100)}%`,
                          background: barCol,
                        }}
                      />
                    </div>

                    {/* Aim / Target Surface */}
                    <button
                      type="button"
                      onClick={() => pickWeapon(i)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        if (fight.current.you.weapons[i]?.target) {
                          fight.current.you.weapons[i].target = null;
                          if (aiming === i) setAiming(null);
                          playSound('flip');
                          refresh();
                        }
                      }}
                      className={`${BTN} border-0 flex-1 min-w-0 flex flex-col justify-between px-2 py-1.5 text-left ${w.fed ? '' : 'opacity-55'}`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span className="px-1 text-[9.5px] font-black leading-[13px] text-[#151210] shrink-0" style={{ background: barCol }}>{slotKey}</span>
                        <b className="truncate flex-1 text-[11.5px] text-[#faf2dc]">{def.name}</b>
                        <span className="flex items-center gap-[2px] shrink-0" aria-label={`${def.pulse} power`}>
                          {Array.from({ length: def.pulse }, (_, pi) => (
                            <span
                              key={pi}
                              className="w-[5px] h-[5px] border"
                              style={{
                                borderColor: w.fed ? '#fff2b8' : '#6e4a30',
                                background: w.fed ? '#ebc25b' : '#241712',
                              }}
                            />
                          ))}
                        </span>
                      </span>

                      <span className="flex items-center justify-between gap-1.5">
                        <span className="flex items-center gap-1 shrink-0">
                          <PixelImg cv={shotCv} w={Math.min(14, shotCv.width * 2)} h={Math.min(12, shotCv.height * 2)} />
                          <span className={`px-1 py-[1px] text-[8.5px] font-bold border whitespace-nowrap ${tag.cls}`}>{tag.text}</span>
                          {raceMode && w.on && getRoom(you, 'legs').hp <= 0 && (
                            <span className="px-1 py-[1px] text-[8px] font-extrabold border bg-[#4a1210] border-[#e3493b] text-[#ffaba0] whitespace-nowrap">
                              −{Math.round((1 - RACE_RUINED_LEGS_CHARGE_MULT) * 100)}% SPD
                            </span>
                          )}
                        </span>
                        <span className={`text-[10.5px] font-semibold whitespace-nowrap ${ready ? 'text-[#fff2b8]' : w.target ? 'text-[#e3d5b5]' : 'text-[#ff8a7a]'}`}>
                          {!w.on ? 'Off' : !w.fed ? 'No Pulse' : !w.target ? 'Aim' : ORGANS[w.target].name}
                        </span>
                      </span>
                    </button>

                    {/* Tactile Power-Toggle Rail */}
                    <button
                      type="button"
                      aria-label={`${def.name} ${w.on ? 'off' : 'on'}`}
                      aria-disabled={Boolean(getWeaponRefusal(you, i))}
                      onClick={() => {
                        const no = toggleWeapon(you, i);
                        if (!refuse(no) && !you.weapons[i].on && aiming === i) setAiming(null);
                        refresh();
                      }}
                      className={`${BTN} w-[20px] shrink-0 border-0 border-l border-[#4f3425] flex flex-col items-center justify-center gap-1 ${
                        w.on ? 'bg-[#2a1b11] hover:bg-[#3d2817]' : 'bg-[#120b09] hover:bg-[#24160f]'
                      }`}
                    >
                      <span className={`w-[6px] h-[22px] border ${w.on ? 'bg-[#ebc25b] border-[#fff2b8]' : 'bg-[#1a100c] border-[#4a3224]'}`} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* COL 4: DEDICATED INSPECTOR & WRAPPING COMBAT LOG (264px) */}
          <div className="w-[264px] shrink-0 flex flex-col">
            <div className="h-[128px] shrink-0 px-2.5 py-2 border-b border-[#3d281c] overflow-hidden">
              {inspector}
            </div>
            <div className="h-[78px] shrink-0 px-2.5 py-1.5 bg-[#0b0706] flex flex-col justify-end gap-1 overflow-hidden" aria-live="polite">
              {s.log.slice(-2).map((l, idx, arr) => {
                const latest = idx === arr.length - 1;
                return (
                  <div
                    key={l.id}
                    className={`${latest ? 'text-[10.5px] font-medium leading-[1.25]' : 'text-[9.5px] opacity-60 leading-[1.2]'} ${
                      l.tone === 'good' ? 'text-[#9be894]' : l.tone === 'bad' ? 'text-[#ff9c8a]' : 'text-[#b8a58c]'
                    }`}
                  >
                    {l.text}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      {/* Unified Ash-Crossing Codex Modal Shell */}
      {showModal && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/82 p-4">
          <div className={`relative ${phase === 'route' ? 'w-[820px]' : 'w-[730px]'} max-w-full max-h-[680px] overflow-y-auto bg-gradient-to-b from-[#231612] via-[#170f0c] to-[#100a08] border border-[#ba8332] shadow-[0_24px_60px_rgba(0,0,0,0.96),inset_0_1px_0_rgba(255,236,184,0.12)] p-5`}>
            <span className="pointer-events-none absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-[#ebc25b]/85" />
            <span className="pointer-events-none absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-[#ebc25b]/85" />
            <span className="pointer-events-none absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-[#ebc25b]/85" />
            <span className="pointer-events-none absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-[#ebc25b]/85" />

            {phase !== 'route' && (
              <CrossingTrack route={(phase === 'brief' && savedRun ? savedRun : run).route} activeNodeId={(phase === 'brief' && savedRun ? savedRun : run).activeNodeId} />
            )}

            {phase === 'brief' && (
              <>
                <div className="text-[11px] uppercase tracking-[0.22em] text-[#ba8332] mb-0.5">Illuminated Ash-Crossing · Six Beasts</div>
                <h1 className={`${HEAD} text-[32px] text-[#fff2b8] mb-1`}>Howdah</h1>
                <p className="text-[14.5px] leading-relaxed text-[#d8c9ae] mb-4">You live inside {you.name} and drive her across the ash. Six beasts stand between you and the far rim. Butcher each, stitch one of its organs into your hull, and endure what it costs.</p>
                <ul className="text-[13.5px] leading-relaxed space-y-1.5 mb-4">
                  <li><b className="text-[#ebc25b]">Shoot:</b> pick a weapon (1 to 4), then click a chamber on {foe.name}. Radial rings on the target track charge.</li>
                  <li><b className="text-[#ebc25b]">Crew:</b> pick someone (F1 to F5), then click a chamber inside {you.name}. They fight, burn, staunch, mend and work automatically.</li>
                  <li><b className="text-[#ebc25b]">Pulse:</b> left-click organ stacks at bottom-left to feed pulse, right-click to pull it back.</li>
                  <li><b className="text-[#ebc25b]">Valves:</b> click chamber seams or press D to seal valves against ticks and rot.</li>
                  <li><b className="text-[#ebc25b]">Pause:</b> Space, at any time. All orders work while paused, and every chamber label reveals itself.</li>
                  {raceMode && (
                    <li><b className="text-[#ff8a7a]">Race:</b> both beasts flee the ash wall. Keep legs running or press <b>S</b> to Spur (−{SPUR_BLOOD_COST} blood); ash kills drop {RACE_ASH_KILL_MARROW} Marrow and no graft.</li>
                  )}
                </ul>
                {savedRun && (
                  <div className="mb-4 px-3 py-2 bg-[#1a110d] border border-[#ba8332]/75 text-[12.5px] text-[#e6d5b8] flex items-center justify-between gap-4">
                    <span>
                      <b className="text-[#fff2b8]">Saved crossing waiting:</b> Fight {savedRun.stage + 1}/{FOE_ROSTER.length} ({FOE_ROSTER[savedRun.stage].name}) · {savedRun.beast.startBlood ?? savedRun.beast.blood}/{savedRun.beast.blood} blood · {savedRun.beast.crew.length} crew
                    </span>
                    <span className="text-[11px] uppercase tracking-[0.12em] text-[#ebc25b] shrink-0">{savedRun.phase.replace('_', ' ')}</span>
                  </div>
                )}
                <div className="flex gap-3">
                  {savedRun ? (
                    <>
                      <button type="button" onClick={resumeSavedRun} className={`${BTN} flex-1 h-11 text-[15px] font-bold bg-[#8f1d16] border-[#ff8a7a] hover:bg-[#ad2b24] text-white`}>
                        Resume Crossing (Fight {savedRun.stage + 1}/{FOE_ROSTER.length})
                      </button>
                      <button type="button" onClick={startFreshRun} className={`${BTN} w-[160px] h-11 text-[14px] font-semibold bg-[#241612] border-[#ba8332] hover:bg-[#362018] text-[#fff2b8]`}>
                        New Crossing
                      </button>
                    </>
                  ) : (
                    <button type="button" onClick={startFreshRun} className={`${BTN} flex-1 h-11 text-[15px] font-bold bg-[#8f1d16] border-[#ff8a7a] hover:bg-[#ad2b24] text-white`}>
                      Begin Crossing (Fight 1 of {FOE_ROSTER.length})
                    </button>
                  )}
                  <button type="button" onClick={onExit} className={`${BTN} w-[110px] h-11 text-[14px] bg-black/40 border-[#6e4a30] hover:border-[#ebc25b]`}>Leave</button>
                </div>
              </>
            )}

            {fightOver && s.outcome === 'won' && !isFinalStage && (
              <>
                <div className="text-[11px] uppercase tracking-[0.22em] text-[#ba8332] mb-0.5">Fight {stage + 1} of {FOE_ROSTER.length} Cleared</div>
                <h1 className={`${HEAD} text-[30px] mb-1 text-[#fff2b8]`}>{s.wonByAsh ? `${foe.name} lost to the ash` : `${foe.name} is down`}</h1>
                <p className="text-[15px] text-[#d8c9ae] mb-4">
                  {s.ending}
                  {s.wonByAsh ? ` Nothing is left to graft — only ${RACE_ASH_KILL_MARROW} Marrow salvaged.` : ''}
                </p>
                <dl className="grid grid-cols-2 gap-y-1 text-[14px] mb-5 tabular-nums bg-[#0c0807]/80 border border-[#4a3224] px-3.5 py-2.5">
                  <dt className="text-[#b8a88f]">Fight time</dt><dd>{Math.floor(fightSecs / 60)}:{String(fightSecs % 60).padStart(2, '0')}</dd>
                  <dt className="text-[#b8a88f]">Your shots that hit</dt><dd>{s.stats.landed} of {s.stats.loosed}</dd>
                  <dt className="text-[#b8a88f]">Blood remaining</dt><dd>{Math.ceil(you.blood)} / {you.maxBlood}</dd>
                  <dt className="text-[#b8a88f]">Crew lost</dt><dd>{s.stats.crewLost}</dd>
                  <dt className="text-[#ebc25b] font-semibold">Marrow harvested</dt><dd className="text-[#fff2b8] font-bold">+{s.wonByAsh ? RACE_ASH_KILL_MARROW : calcVictoryMarrow(run, s)} ◆</dd>
                </dl>
                <div className="flex gap-3">
                  {s.wonByAsh ? (
                    <button type="button" onClick={continueFromAshVictory} className={`${BTN} flex-1 h-11 text-[15px] font-bold bg-[#5c3e2b] border-[#ebc25b] hover:bg-[#7a5436] text-white`}>
                      Continue Crossing (+{RACE_ASH_KILL_MARROW} ◆, No Graft)
                    </button>
                  ) : (
                    <button type="button" onClick={openHarvest} className={`${BTN} flex-1 h-11 text-[15px] font-bold bg-[#8f1d16] border-[#ff8a7a] hover:bg-[#ad2b24] text-white`}>Harvest an organ</button>
                  )}
                  <button type="button" onClick={onExit} className={`${BTN} w-[150px] h-11 text-[15px] bg-black/40 border-[#6e4a30] hover:border-[#ebc25b]`}>Leave</button>
                </div>
              </>
            )}

            {fightOver && (s.outcome === 'lost' || (s.outcome === 'won' && isFinalStage)) && (
              <>
                <div className="text-[11px] uppercase tracking-[0.22em] text-[#ba8332] mb-0.5">
                  {s.outcome === 'won' ? 'The Far Rim Reached' : `Fell on Fight ${stage + 1} of ${FOE_ROSTER.length}`}
                </div>
                <h1 className={`${HEAD} text-[30px] mb-1 ${s.outcome === 'won' ? 'text-[#fff2b8]' : 'text-[#ff8a7a]'}`}>
                  {s.outcome === 'won' ? 'You crossed the ash' : 'You are lost'}
                </h1>
                <p className="text-[15px] text-[#d8c9ae] mb-4">
                  {s.ending} {s.outcome === 'won' ? `All ${FOE_ROSTER.length} beasts lie behind ${you.name}.` : `${foe.name} claimed the road.`}
                </p>
                {(you.def.grafts?.length ?? 0) > 0 && (
                  <p className="text-[13px] text-[#ebc25b] mb-4">
                    <b>Stitched body:</b> {you.def.grafts!.map((id) => GRAFTS[id as GraftId]?.name ?? id).join(' · ')}
                  </p>
                )}
                <dl className="grid grid-cols-2 gap-y-1 text-[14px] mb-5 tabular-nums bg-[#0c0807]/80 border border-[#4a3224] px-3.5 py-2.5">
                  <dt className="text-[#b8a88f]">Run time</dt><dd>{Math.floor(totalTime / 60)}:{String(totalTime % 60).padStart(2, '0')}</dd>
                  <dt className="text-[#b8a88f]">Shots landed</dt><dd>{totalLanded} of {totalLoosed}</dd>
                  <dt className="text-[#b8a88f]">Hits taken</dt><dd>{totalTaken}</dd>
                  <dt className="text-[#b8a88f]">Crew lost</dt><dd>{totalCrewLost}</dd>
                </dl>
                <div className="flex gap-3">
                  <button type="button" onClick={startFreshRun} className={`${BTN} flex-1 h-11 text-[15px] font-bold bg-[#8f1d16] border-[#ff8a7a] hover:bg-[#ad2b24] text-white`}>New Crossing</button>
                  <button type="button" onClick={onExit} className={`${BTN} w-[150px] h-11 text-[15px] bg-black/40 border-[#6e4a30] hover:border-[#ebc25b]`}>Leave</button>
                </div>
              </>
            )}

            {phase === 'graft' && (
              <>
                <div className="text-[11px] uppercase tracking-[0.22em] text-[#ba8332] mb-0.5">Field Surgery · Organ Harvest</div>
                <h1 className={`${HEAD} text-[26px] text-[#fff2b8] mb-1`}>Harvest from {run.lastFoeName}</h1>
                <p className="text-[13.5px] text-[#d8c9ae] mb-3">Cut one organ while it is still warm and stitch it into {run.beast.name}. Every graft alters her body and extracts a price.</p>
                <BeastStrip b={run.beast} marrow={run.marrow} />
                <div className="grid grid-cols-3 gap-2.5 mb-4">
                  {graftOffers.map((g) => {
                    const spec = GRAFT_SPECIMENS[g.id]();
                    return (
                      <button key={g.id} type="button" onClick={() => chooseGraft(g.id)} className={`${BTN} flex flex-col justify-between text-left p-3 bg-[#0f0908]/90 border-[#5c3e2b] hover:border-[#fff2b8] hover:bg-[#2a1b16]`}>
                        <div>
                          <div className="flex items-center gap-2 mb-2 pb-2 border-b border-[#3d281f]">
                            <span className="w-10 h-9 shrink-0 flex items-center justify-center bg-[#18100d] border border-[#5c3e2b]">
                              <PixelImg cv={spec} w={Math.min(32, spec.width * 2)} h={Math.min(30, spec.height * 2)} />
                            </span>
                            <div className={`${HEAD} text-[13px] leading-tight text-[#fff2b8]`}>{g.name}</div>
                          </div>
                          <p className="text-[12px] text-[#9be894] leading-snug mb-2">+ {g.benefit}</p>
                          <p className="text-[12px] text-[#ff9c8a] leading-snug">− {g.cost}</p>
                        </div>
                        <div className="mt-3 pt-2 border-t border-[#3a2820] text-[12px] font-bold uppercase tracking-[0.06em] text-[#ebc25b]">Stitch it in</div>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-[12px] text-[#ebc25b]">
                    +{run.lastMarrowGain} ◆ Marrow secured from {run.lastFoeName}.
                  </span>
                  <button
                    type="button"
                    onClick={butcherForMarrow}
                    className={`${BTN} px-3.5 h-9 text-[12.5px] font-bold bg-[#241612] border-[#ba8332] hover:border-[#fff2b8] hover:bg-[#362018] text-[#fff2b8]`}
                  >
                    {graftOffers.length === 0
                      ? `Render Carcass (+${GRAFT_BUTCHER_MARROW} ◆) → Map`
                      : `Skip Graft · Render for +${GRAFT_BUTCHER_MARROW} ◆ Marrow`}
                  </button>
                </div>
              </>
            )}

            {phase === 'event' && roadEvent && (
              <>
                <div className="text-[11px] uppercase tracking-[0.22em] text-[#ba8332] mb-0.5">On the Ash · Before Fight {stage + 1} of {FOE_ROSTER.length} ({FOE_ROSTER[stage].name})</div>
                <h1 className={`${HEAD} text-[26px] text-[#fff2b8] mb-2`}>{roadEvent.title}</h1>
                <p className="text-[14px] leading-relaxed text-[#d8c9ae] mb-3 bg-[#0c0807]/70 border-l-2 border-[#ba8332] pl-3 py-1.5">{roadEvent.body}</p>
                <BeastStrip b={run.beast} marrow={run.marrow} />
                <div className="space-y-2">
                  {roadEvent.choices.map((ch, idx) => {
                    const no = ch.disabled?.(run.beast) ?? '';
                    return (
                      <button
                        key={idx}
                        type="button"
                        aria-disabled={Boolean(no)}
                        onClick={() => chooseEvent(ch)}
                        className={`${BTN} w-full text-left px-3.5 py-2.5 bg-[#0f0908]/90 border-[#5c3e2b] ${no ? 'opacity-45 cursor-not-allowed' : 'hover:border-[#fff2b8] hover:bg-[#2a1b16]'}`}
                      >
                        <div className="flex justify-between items-baseline gap-2">
                          <span className="text-[14px] font-semibold text-[#fff2b8]">{ch.label}</span>
                          {no && <span className="text-[12px] text-[#ff8a7a]">{no}</span>}
                        </div>
                        <div className="text-[12px] text-[#cdbfa6] mt-0.5">{ch.hint}</div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {phase === 'event_result' && (
              <>
                <div className="text-[11px] uppercase tracking-[0.22em] text-[#ba8332] mb-0.5">{run.roadTitle || 'On the Ash'}</div>
                <h1 className={`${HEAD} text-[24px] text-[#fff2b8] mb-2`}>Leg {stage + 1} of {FOE_ROSTER.length} · {FOE_ROSTER[stage].name} Ahead</h1>
                <p className="text-[15px] leading-relaxed text-[#d8c9ae] mb-3 bg-[#0c0807]/70 border-l-2 border-[#ba8332] pl-3 py-2">{run.eventOutcome}</p>
                <BeastStrip b={run.beast} marrow={run.marrow} />
                <div className="flex gap-3">
                  <button type="button" onClick={() => launchStage(openRouteMap(run))} className={`${BTN} flex-1 h-11 text-[15px] font-bold bg-[#8f1d16] border-[#ff8a7a] hover:bg-[#ad2b24] text-white`}>
                    Face {FOE_ROSTER[stage].name} →
                  </button>
                  <button type="button" onClick={() => { playSound('flip'); openHub(openRouteMap(run), 'bay'); }} className={`${BTN} w-[230px] h-11 text-[13.5px] font-bold bg-[#241612] border-[#ba8332] hover:border-[#fff2b8] hover:bg-[#362018] text-[#fff2b8]`}>
                    Upgrade Bay &amp; Map · ◆ {run.marrow}
                  </button>
                </div>
              </>
            )}

            {phase === 'route' && (() => {
              const awaitingFight = isAwaitingLegFight(run);
              const nextFoeName = FOE_ROSTER[stage].name;
              const reachable = getReachableNodeIds(run);
              const visited = new Set(run.visitedNodeIds);
              const allNodes = run.route.flat();
              const nodeCoords = new Map<string, { x: number; y: number; node: RouteNode }>();
              run.route.forEach((col, cIdx) => {
                const x = 62 + cIdx * 127;
                col.forEach((n, rIdx) => {
                  const y = col.length === 1 ? 112 : col.length === 2 ? (rIdx === 0 ? 60 : 164) : 42 + rIdx * 70;
                  nodeCoords.set(n.id, { x, y, node: n });
                });
              });
              const defaultPreview = awaitingFight
                ? activeNode
                : (run.route[stage] ?? []).find((n) => reachable.has(n.id)) ?? run.route[stage]?.[0];
              const previewNode = allNodes.find((n) => n.id === previewNodeId) ?? defaultPreview;
              const previewReachable = previewNode ? reachable.has(previewNode.id) : false;

              return (
                <>
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div>
                      <div className="text-[10.5px] uppercase tracking-[0.22em] text-[#ba8332]">
                        Ash-Crossing Hub · Sector {stage + 1} of {FOE_ROSTER.length}
                      </div>
                      <h1 className={`${HEAD} text-[24px] text-[#fff2b8] leading-tight`}>
                        {hubTab === 'map' ? 'Sector Chart' : 'Organ Upgrade Bay'}
                      </h1>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => { setHubTab('map'); playSound('flip'); }}
                        className={`${BTN} h-9 px-3.5 text-[12px] font-bold uppercase tracking-[0.08em] ${hubTab === 'map' ? 'bg-[#8f1d16] border-[#ff8a7a] text-white' : 'bg-[#170f0c] border-[#5c3e2b] text-[#d6c6ac] hover:border-[#ebc25b]'}`}
                      >
                        Sector Map
                      </button>
                      <button
                        type="button"
                        onClick={() => { setHubTab('bay'); playSound('flip'); }}
                        className={`${BTN} h-9 px-3.5 text-[12px] font-bold uppercase tracking-[0.08em] ${hubTab === 'bay' ? 'bg-[#8f1d16] border-[#ff8a7a] text-white' : 'bg-[#170f0c] border-[#ba8332] text-[#fff2b8] hover:border-[#ffe2a0]'}`}
                      >
                        Upgrade Bay · ◆ {run.marrow}
                      </button>
                    </div>
                  </div>

                  <BeastStrip b={run.beast} marrow={run.marrow} />

                  {hubTab === 'map' ? (
                    <>
                      <div className="relative h-[224px] w-full bg-[#0b0706] border border-[#5c3e2b] mb-3 overflow-hidden">
                        <svg viewBox="0 0 760 224" className="absolute inset-0 w-full h-full pointer-events-none">
                          {allNodes.map((n) => {
                            const from = nodeCoords.get(n.id);
                            if (!from || !n.next) return null;
                            return n.next.map((tid) => {
                              const to = nodeCoords.get(tid);
                              if (!to) return null;
                              const isTrail = visited.has(n.id) && visited.has(tid);
                              const isNextEdge = n.id === run.activeNodeId && reachable.has(tid);
                              return (
                                <line
                                  key={`${n.id}-${tid}`}
                                  x1={from.x}
                                  y1={from.y}
                                  x2={to.x}
                                  y2={to.y}
                                  stroke={isTrail ? '#6bb864' : isNextEdge ? '#ebc25b' : '#4a3224'}
                                  strokeWidth={isTrail ? 2.5 : isNextEdge ? 2.2 : 1.4}
                                  strokeDasharray={isNextEdge ? '5 4' : undefined}
                                  opacity={isTrail || isNextEdge ? 0.95 : 0.65}
                                />
                              );
                            });
                          })}
                        </svg>

                        {allNodes.map((n) => {
                          const pos = nodeCoords.get(n.id);
                          if (!pos) return null;
                          const st = NODE_STYLE[n.kind];
                          const isCurrent = n.id === run.activeNodeId;
                          const isReachable = reachable.has(n.id);
                          const isPreview = previewNode?.id === n.id;
                          const isDone = n.cleared || (visited.has(n.id) && !isCurrent);
                          const isLockedPast = n.col <= stage && !isReachable && !isCurrent && !isDone;
                          const hasWaitBeast = n.kind === 'event' || n.kind === 'surgeon' || n.kind === 'shrine';
                          return (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => {
                                setPreviewNodeId(n.id);
                                playSound('flip');
                              }}
                              style={{ left: `${(pos.x / 760) * 100}%`, top: `${(pos.y / 224) * 100}%` }}
                              className={`${BTN} absolute -translate-x-1/2 -translate-y-1/2 w-[108px] px-1.5 py-1 text-left transition-transform ${st.bg} ${
                                isPreview
                                  ? 'border-[#fff2b8] ring-2 ring-[#ffe2a0] scale-[1.04] shadow-[0_0_14px_rgba(255,226,160,0.42)]'
                                  : isReachable
                                    ? 'border-[#ffe2a0] ring-1 ring-[#ebc25b]/70 hover:scale-[1.03] cursor-pointer shadow-[0_0_12px_rgba(235,194,91,0.28)]'
                                    : isCurrent
                                      ? 'border-[#9be894] ring-1 ring-[#9be894]/50'
                                      : isDone
                                        ? 'border-[#4e9154] opacity-75'
                                        : isLockedPast
                                          ? 'border-[#33221a] opacity-30'
                                          : `${st.border} opacity-65`
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 text-[8.5px] font-extrabold uppercase tracking-[0.06em]">
                                <span className={`px-1 border ${st.badge}`}>{st.tag}</span>
                                <span className="text-[#9e8b74] tabular-nums">{n.col + 1}</span>
                              </div>
                              <div className="truncate text-[10.5px] font-bold text-[#faf2dc] mt-0.5">
                                {n.label.replace(/^The /, '')}
                              </div>
                              {hasWaitBeast && (
                                <div className="truncate text-[8.5px] font-semibold text-[#ebc25b] leading-tight">
                                  → {FOE_ROSTER[n.foeIndex].name.replace(/^The /, '')}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {awaitingFight ? (
                        <div className="flex items-center justify-between gap-4 px-3.5 py-2.5 bg-[#0f0908] border border-[#ebc25b]">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className="text-[9.5px] font-extrabold uppercase tracking-[0.12em] px-1.5 py-0.5 border text-[#fff2b8] border-[#ba8332] bg-[#2e2010]">
                                NEXT FIGHT
                              </span>
                              <b className="text-[14px] text-[#fff2b8] truncate">{nextFoeName}</b>
                              <span className="text-[11px] text-[#b8a58c]">· {WEATHER_PROFILES[getStageWeather(run)].label}</span>
                            </div>
                            <div className="text-[12px] text-[#cdbfa6]">
                              {activeNode?.label} complete — spend Marrow in the Upgrade Bay, then face {nextFoeName}.
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => launchStage(run)}
                            className={`${BTN} shrink-0 h-9 px-4 text-[12.5px] font-bold uppercase tracking-[0.06em] bg-[#8f1d16] border-[#ff8a7a] hover:bg-[#ad2b24] text-white`}
                          >
                            Face {nextFoeName} →
                          </button>
                        </div>
                      ) : previewNode && (
                        <div className="flex items-center justify-between gap-4 px-3.5 py-2.5 bg-[#0f0908] border border-[#5c3e2b]">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className={`text-[9.5px] font-extrabold uppercase tracking-[0.12em] px-1.5 py-0.5 border ${NODE_STYLE[previewNode.kind].badge}`}>
                                {NODE_STYLE[previewNode.kind].tag}
                              </span>
                              <b className="text-[14px] text-[#fff2b8] truncate">{previewNode.label}</b>
                              <span className="text-[11px] text-[#b8a58c]">· {WEATHER_PROFILES[previewNode.weather].label}</span>
                            </div>
                            <div className="text-[12px] text-[#cdbfa6]">{previewNode.sub}</div>
                          </div>
                          {previewReachable ? (
                            <button
                              type="button"
                              onClick={() => pickRouteBranch(previewNode.id)}
                              className={`${BTN} shrink-0 h-9 px-4 text-[12.5px] font-bold uppercase tracking-[0.06em] bg-[#8f1d16] border-[#ff8a7a] hover:bg-[#ad2b24] text-white`}
                            >
                              Jump Here →
                            </button>
                          ) : (
                            <span className="shrink-0 text-[11px] uppercase tracking-[0.08em] text-[#8f7d68]">
                              {previewNode.id === run.activeNodeId ? 'Current Position' : previewNode.cleared ? 'Cleared' : 'Click a glowing node'}
                            </span>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="grid grid-cols-[1.55fr_1fr] gap-3">
                      {/* Organ Upgrades */}
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#b89660]">
                          Organs &amp; Heart Pulse
                        </div>
                        {UPGRADE_ORGANS.map((oid) => {
                          const spec = UPGRADE_SPECS[oid];
                          const room = run.beast.rooms.find((r) => r.id === oid);
                          const hp = room?.hp ?? 0;
                          const cost = getOrganUpgradeCost(run.beast, oid);
                          const canAfford = cost !== null && run.marrow >= cost;
                          return (
                            <div
                              key={oid}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#0f0908] border border-[#4a3123]"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <b className="text-[12px] text-[#fff2b8] shrink-0">{spec.name}</b>
                                  <span className="text-[10px] text-[#cdbfa6] truncate">· {ORGANS[oid].role}</span>
                                  <span className="flex gap-[2px] shrink-0">
                                    {Array.from({ length: spec.maxHp }, (_, pi) => (
                                      <span
                                        key={pi}
                                        className={`w-[7px] h-[7px] border ${pi < hp ? 'bg-[#ebc25b] border-[#fff2b8]' : 'bg-[#1a110e] border-[#4f3827]'}`}
                                      />
                                    ))}
                                  </span>
                                </div>
                                <div className="text-[10.5px] text-[#b8a58c] truncate">{spec.effect}</div>
                              </div>
                              <button
                                type="button"
                                disabled={!canAfford}
                                onClick={() => handleUpgradeOrgan(oid)}
                                className={`${BTN} shrink-0 h-7 px-2.5 text-[11px] font-bold tabular-nums ${
                                  cost === null
                                    ? 'bg-[#15100e] border-[#3d281c] text-[#7a695c] cursor-default'
                                    : canAfford
                                      ? 'bg-[#2e1e12] border-[#ebc25b] text-[#fff2b8] hover:bg-[#472d18]'
                                      : 'bg-[#15100e] border-[#3d281c] text-[#7a695c] opacity-60 cursor-not-allowed'
                                }`}
                              >
                                {cost === null ? 'MAX' : `+1 · ${cost} ◆`}
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {/* Field Patching & Tincture Refills */}
                      <div className="flex flex-col justify-between gap-2">
                        <div className="space-y-1.5">
                          <div className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#b89660]">
                            Field Surgery &amp; Satchel
                          </div>
                          {SERVICE_SPECS.map((svc) => {
                            const no = getServiceDisabledReason(run, svc.id);
                            return (
                              <button
                                key={svc.id}
                                type="button"
                                disabled={Boolean(no)}
                                onClick={() => handleBuyService(svc.id)}
                                className={`${BTN} w-full text-left px-2.5 py-2 bg-[#0f0908] border ${
                                  no
                                    ? 'border-[#3d281c] opacity-50 cursor-not-allowed'
                                    : 'border-[#5c3e2b] hover:border-[#ebc25b] hover:bg-[#241612]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <b className="text-[12px] text-[#fff2b8]">{svc.label}</b>
                                  <span className="text-[11px] font-bold text-[#ebc25b] tabular-nums">{svc.cost} ◆</span>
                                </div>
                                <div className="text-[10.5px] text-[#b8a58c] mt-0.5">{no || svc.effect}</div>
                              </button>
                            );
                          })}
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setHubTab('map')}
                            className={`${BTN} ${awaitingFight ? 'w-[120px]' : 'w-full'} h-9 text-[12px] font-bold uppercase tracking-[0.08em] bg-[#241612] border-[#ba8332] hover:border-[#fff2b8] text-[#fff2b8]`}
                          >
                            ← Sector Map
                          </button>
                          {awaitingFight && (
                            <button
                              type="button"
                              onClick={() => launchStage(run)}
                              className={`${BTN} flex-1 h-9 px-3 text-[12px] font-bold uppercase tracking-[0.06em] bg-[#8f1d16] border-[#ff8a7a] hover:bg-[#ad2b24] text-white truncate`}
                            >
                              Face {nextFoeName} →
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              );
            })()}

            {phase === 'camp' && activeNode && (
              <>
                <div className="text-[11px] uppercase tracking-[0.22em] text-[#ba8332] mb-0.5">Waystation · Before Fight {stage + 1} of {FOE_ROSTER.length} ({FOE_ROSTER[stage].name})</div>
                <h1 className={`${HEAD} text-[26px] text-[#fff2b8] mb-1`}>{activeNode.label}</h1>
                <p className="text-[14px] text-[#d8c9ae] mb-3">
                  {activeNode.kind === 'surgeon'
                    ? 'A bone-cutter’s lantern swings from a rib-arch. You have time for one treatment before the ash closes in.'
                    : 'A blackened pilgrimage brazier still smolders in the lee of a fallen beast.'}
                </p>
                <BeastStrip b={run.beast} marrow={run.marrow} />
                <div className="space-y-2">
                  {activeNode.kind === 'surgeon' ? (
                    <>
                      <button type="button" onClick={() => pickCampAction('surgeon_mend')} className={`${BTN} w-full text-left px-3.5 py-2.5 bg-[#0f0908]/90 border-[#5c3e2b] hover:border-[#fff2b8] hover:bg-[#2a1b16]`}>
                        <div className="text-[14px] font-semibold text-[#fff2b8]">Stitch the Hull &amp; Dress Crew</div>
                        <div className="text-[12px] text-[#9be894]">+10 blood and +35 HP to every surviving crew member</div>
                      </button>
                      <button type="button" onClick={() => pickCampAction('surgeon_salve')} className={`${BTN} w-full text-left px-3.5 py-2.5 bg-[#0f0908]/90 border-[#5c3e2b] hover:border-[#fff2b8] hover:bg-[#2a1b16]`}>
                        <div className="text-[14px] font-semibold text-[#fff2b8]">Decant Tallow Salve</div>
                        <div className="text-[12px] text-[#ebc25b]">Add 1 Tallow Salve to your auxiliary satchel</div>
                      </button>
                    </>
                  ) : (
                    <>
                      <button type="button" onClick={() => pickCampAction('shrine_blood')} className={`${BTN} w-full text-left px-3.5 py-2.5 bg-[#0f0908]/90 border-[#5c3e2b] hover:border-[#fff2b8] hover:bg-[#2a1b16]`}>
                        <div className="text-[14px] font-semibold text-[#fff2b8]">Anoint the Hide</div>
                        <div className="text-[12px] text-[#9be894]">+4 max blood and +6 blood</div>
                      </button>
                      {run.beast.crew.length < 5 && (
                        <button type="button" onClick={() => pickCampAction('shrine_recruit')} className={`${BTN} w-full text-left px-3.5 py-2.5 bg-[#0f0908]/90 border-[#5c3e2b] hover:border-[#fff2b8] hover:bg-[#2a1b16]`}>
                          <div className="text-[14px] font-semibold text-[#fff2b8]">Take on a Pilgrim</div>
                          <div className="text-[12px] text-[#ebc25b]">Recruit Tarn (Hand, full HP) into your crew</div>
                        </button>
                      )}
                      <button type="button" onClick={() => pickCampAction('shrine_oil')} className={`${BTN} w-full text-left px-3.5 py-2.5 bg-[#0f0908]/90 border-[#5c3e2b] hover:border-[#fff2b8] hover:bg-[#2a1b16]`}>
                        <div className="text-[14px] font-semibold text-[#fff2b8]">Draw Bellows Oil</div>
                        <div className="text-[12px] text-[#ebc25b]">Add 1 Bellows Oil to your auxiliary satchel</div>
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
