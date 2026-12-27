import React, { useCallback, useEffect, useRef, useState } from 'react';
import { playSound } from '../audio/ChiptuneAudio';
import type { SoundEffectType } from '../audio/ChiptuneAudio';
import { BREATH_CHOKE, CREW_HP, DOOR_CHEW_TIME, DOOR_ROT_MULT, FOE_ROSTER, ORGANS, TRADES, WEAPONS } from '../utils/howdah/howdahDefs';
import type { BeastDef, OrganId, PulseOrgan, Side, WeaponId } from '../utils/howdah/howdahDefs';
import {
  FIXED_DT, aimWeapon, changePulse, createFight, feedCrew, getDodge, getDoors, getFeedBlood, getFeedRefusal,
  getHitChance, getMaxScab, getPulseRefusal, getRoom, getRotStarvesAt, getSparePulse, getWant, getWeaponRefusal,
  isBlind, isCharged, isCrewed, isDoorClosed, orderCrew, setAllDoors, stepFight, toggleDoor, toggleWeapon,
  useTincture,
} from '../utils/howdah/howdahEngine';
import type { Beast, Crew, Fight, SoundCue } from '../utils/howdah/howdahEngine';
import { GRAFTS } from '../utils/howdah/howdahGrafts';
import type { GraftId } from '../utils/howdah/howdahGrafts';
import { pickRoadEvent } from '../utils/howdah/howdahEvents';
import type { EventChoice, RoadEvent } from '../utils/howdah/howdahEvents';
import {
  WEATHER_PROFILES, applyCampAction, applyRunGraft, clearRunState, consumeTincture, createFreshRun, getActiveNode,
  loadRunState, openRouteMap, recordEventChoice, recordFightVictory, resolveGraftOffers, saveRunState,
  selectRouteNode, skipRunGraft,
} from '../utils/howdah/howdahRun';
import type { CampAction, RouteNode, RunState, TinctureId } from '../utils/howdah/howdahRun';
import { CELL, FIELD_H, FIELD_W, LEFT, TOP, drawFight, getRoomRect, paintBackdrop, paintBody } from './howdah/howdahDraw';
import type { Picture } from './howdah/howdahDraw';
import { COLLAPSE_DURATION, HowdahAnim } from './howdah/howdahAnim';
import { getCrewSprite, getOrganSprite, getShotSprite, getUiIcon, shotKindFor } from './howdah/howdahSprites';
import type { OrganState, UiIconKind } from './howdah/howdahSprites';

const CUE_SOUNDS: Record<SoundCue, SoundEffectType> = {
  shoot: 'bone', hit: 'hit', heavy: 'heavy_hit', scab: 'armor', miss: 'flip', ticks: 'needle_stitch',
  feed: 'cauldron_devour', dead: 'sacrifice', mended: 'play',
};
const PULSE_ROWS: PulseOrgan[] = ['lungs', 'gut', 'scab', 'legs', 'crop'];
const SLOT_KEYS = ['Q', 'W', 'E', 'R'];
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

const weaponTag = (id: WeaponId): { text: string; cls: string } => {
  const d = WEAPONS[id];
  if (d.ticks) return { text: d.ticks === 1 ? '1 PARASITE' : `${d.ticks} PARASITES`, cls: 'bg-[#3b122b] border-[#bd3b88] text-[#ffb5e2]' };
  if (d.rot) return { text: d.rot >= 1 ? 'ROT' : `${Math.round(d.rot * 100)}% ROT`, cls: 'bg-[#22300d] border-[#78a629] text-[#d6ff66]' };
  if (d.pierce) return { text: `${d.damage} PIERCE`, cls: 'bg-[#3d1514] border-[#bd453a] text-[#ffbaa8]' };
  return { text: d.shots > 1 ? `${d.shots}×${d.damage}` : `${d.damage} DMG`, cls: 'bg-[#2a1f18] border-[#6e543e] text-[#f2e2c2]' };
};

const taskDot = (c: Crew): string => {
  switch (c.task) {
    case 'fight': return '#ff6ec7';
    case 'burn': return '#a8e63d';
    case 'staunch': return '#ff594d';
    case 'mend':
    case 'heal': return '#7ae072';
    case 'fated': return '#ff3b30';
    case 'walk': return '#f2cf88';
    case 'crew': return '#ebc25b';
    default: return '#6b5c50';
  }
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
      <span className="truncate">{label}{sub ? <span className="ml-1.5 text-[10.5px] font-normal text-[#f2dfc0]">{sub}</span> : null}</span>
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
      return (
        <React.Fragment key={node.id}>
          <div
            title={`${idx + 1}. ${node.label} (${WEATHER_PROFILES[node.weather].label})`}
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
            <span className="hidden sm:inline truncate max-w-[78px]">{node.label.replace(/^The /, '')}</span>
          </div>
          {idx < route.length - 1 && (
            <span className={`h-[1px] flex-1 ${isCleared ? 'bg-[#4e9154]' : 'bg-[#452e22]'}`} />
          )}
        </React.Fragment>
      );
    })}
  </div>
);

const BeastStrip = ({ b }: { b: BeastDef }) => {
  const blood = b.startBlood ?? b.blood;
  const grafts = (b.grafts ?? []).map((id) => GRAFTS[id as GraftId]?.name ?? id);
  return (
    <div className="mb-4 px-3 py-2 bg-[#0c0807]/90 border border-[#5c3e2b] text-[12px] text-[#d6c6ac] space-y-1.5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums">
        <span className="flex items-center gap-1.5">
          <PixelImg cv={getUiIcon('bleed')} w={14} h={14} />
          <b className="text-[#ff8a7a]">Blood:</b> {blood}/{b.blood}
        </span>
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

export default function HowdahScreen({ onExit }: { onExit: () => void }) {
  const [savedRun, setSavedRun] = useState<RunState | null>(() => loadRunState());
  const [run, setRun] = useState<RunState>(() => createFreshRun());
  const [phase, setPhase] = useState<ScreenPhase>('brief');
  const [roadEvent, setRoadEvent] = useState<RoadEvent | null>(null);
  const [paused, setPaused] = useState(false);
  const [collapseDone, setCollapseDone] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [aiming, setAiming] = useState<number | null>(null);
  const [hover, setHover] = useState<Picture['hover']>(null);
  const [hoverDoor, setHoverDoor] = useState<string | null>(null);
  const [feedAsk, setFeedAsk] = useState<number | null>(null);
  const [leaveAsk, setLeaveAsk] = useState(false);
  const [notice, setNotice] = useState<{ text: string; until: number } | null>(null);
  const [, redraw] = useState(0);
  const refresh = useCallback(() => redraw((n) => n + 1), []);

  const fight = useRef<Fight>(null as unknown as Fight);
  if (!fight.current) fight.current = createFight(run.seed, run.beast, FOE_ROSTER[run.stage]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<HowdahAnim | null>(null);
  if (!animRef.current) animRef.current = new HowdahAnim();

  const s = fight.current;
  const { you, foe } = s;
  const live = useRef({ phase, paused, collapseDone, selected, aiming, hover, hoverDoor, stage: run.stage });
  live.current = { phase, paused, collapseDone, selected, aiming, hover, hoverDoor, stage: run.stage };

  const applyWeatherForRun = useCallback((r: RunState) => {
    const node = getActiveNode(r);
    const kind = node?.weather ?? 'ash_clear';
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
      const shown = (cv.getBoundingClientRect().width / FIELD_W) * (window.devicePixelRatio || 1);
      currentScale = lite ? 1 : Math.max(1, Math.min(2, shown));
      cv.width = Math.round(FIELD_W * currentScale); cv.height = Math.round(FIELD_H * currentScale);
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
          clearRunState();
          setSavedRun(null);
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
      drawFight(g, f, {
        now: now / 1000,
        still: still || ui.phase !== 'fight' || (Boolean(f.outcome) && ui.collapseDone),
        paused: ui.paused && ui.phase === 'fight' && !f.outcome,
        anim,
        selected: ui.selected,
        aiming: ui.aiming,
        hover: ui.hover,
        hoverDoor: ui.hoverDoor,
        backdrop,
        bodies,
      });
      if (now - hudAt > 100) { hudAt = now; refresh(); }
    };
    raf = window.requestAnimationFrame(frame);
    return () => { window.cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); };
  }, [refresh]);

  useEffect(() => {
    const hold = () => { if (document.hidden || !document.hasFocus()) setPaused(true); };
    window.addEventListener('blur', hold);
    document.addEventListener('visibilitychange', hold);
    return () => { window.removeEventListener('blur', hold); document.removeEventListener('visibilitychange', hold); };
  }, []);

  const pickCrew = useCallback((id: number) => {
    setAiming(null); setFeedAsk(null);
    if (fight.current.you.crew.some((c) => c.id === id)) setSelected((cur) => (cur === id ? null : id));
  }, []);
  const pickWeapon = useCallback((slot: number) => {
    const b = fight.current.you;
    if (slot < 0 || slot >= b.weapons.length) return;
    if (!b.weapons[slot].on) {
      const no = toggleWeapon(b, slot);
      if (refuse(no)) return;
    }
    setSelected(null); setFeedAsk(null);
    setAiming((cur) => (cur === slot ? null : slot));
    refresh();
  }, [refresh, refuse]);
  const flipHold = useCallback(() => { fight.current.you.holdFire = !fight.current.you.holdFire; playSound('flip'); refresh(); }, [refresh]);

  const launchStage = useCallback((nextRun: RunState) => {
    const seeded = { ...nextRun, phase: 'fight' as const };
    const weather = getActiveNode(seeded)?.weather ?? 'ash_clear';
    fight.current = createFight(Math.floor(Math.random() * 0xffffffff), seeded.beast, FOE_ROSTER[seeded.stage], weather);
    applyWeatherForRun(seeded);
    setRun(seeded);
    saveRunState(seeded);
    setSavedRun(seeded);
    setCollapseDone(false);
    setSelected(null); setAiming(null); setHoverDoor(null); setFeedAsk(null); setLeaveAsk(false); setNotice(null); setPaused(false);
    setPhase('fight');
    playSound('bell');
    refresh();
  }, [applyWeatherForRun, refresh]);

  const startFreshRun = useCallback(() => {
    clearRunState();
    setRoadEvent(null);
    launchStage(createFreshRun());
  }, [launchStage]);

  const resumeSavedRun = useCallback(() => {
    if (!savedRun) return;
    applyWeatherForRun(savedRun);
    setRun(savedRun);
    if (savedRun.phase === 'graft') {
      fight.current = createFight(savedRun.seed, savedRun.beast, FOE_ROSTER[savedRun.stage]);
      setPhase('graft');
      playSound('play');
      refresh();
      return;
    }
    if (savedRun.phase === 'event') {
      fight.current = createFight(savedRun.seed, savedRun.beast, FOE_ROSTER[savedRun.stage]);
      setRoadEvent(pickRoadEvent(savedRun.seenEvents, Math.random));
      setPhase('event');
      playSound('play');
      refresh();
      return;
    }
    if (savedRun.phase === 'event_result' || savedRun.phase === 'route' || savedRun.phase === 'camp') {
      fight.current = createFight(savedRun.seed, savedRun.beast, FOE_ROSTER[savedRun.stage]);
      setPhase(savedRun.phase);
      playSound('play');
      refresh();
      return;
    }
    launchStage(savedRun);
  }, [applyWeatherForRun, launchStage, refresh, savedRun]);

  const openHarvest = useCallback(() => {
    const next = recordFightVictory(run, fight.current, Math.random);
    setRun(next);
    saveRunState(next);
    setSavedRun(next);
    setSelected(null); setAiming(null); setFeedAsk(null);
    playSound('play');
    setPhase('graft');
  }, [run]);

  const enterEvent = useCallback((nextRun: RunState) => {
    const ev = pickRoadEvent(nextRun.seenEvents, Math.random);
    setRun(nextRun);
    saveRunState(nextRun);
    setSavedRun(nextRun);
    setRoadEvent(ev);
    setPhase('event');
  }, []);

  const chooseGraft = useCallback((id: GraftId) => {
    playSound('play');
    enterEvent(applyRunGraft(run, id));
  }, [enterEvent, run]);

  const chooseEvent = useCallback((choice: EventChoice) => {
    if (!roadEvent) return;
    const no = choice.disabled?.(run.beast) ?? '';
    if (refuse(no)) return;
    const res = choice.apply(run.beast, Math.random);
    const next = recordEventChoice(run, roadEvent.id, roadEvent.title, res.beast, res.outcome);
    setRun(next);
    saveRunState(next);
    setSavedRun(next);
    playSound('flip');
    setPhase('event_result');
  }, [refuse, roadEvent, run]);

  const proceedToRoute = useCallback(() => {
    const next = openRouteMap(run);
    const col = next.route[next.stage] ?? [];
    if (col.length <= 1) {
      launchStage(selectRouteNode(next, col[0]?.id ?? ''));
      return;
    }
    setRun(next);
    saveRunState(next);
    setSavedRun(next);
    playSound('flip');
    setPhase('route');
  }, [launchStage, run]);

  const pickRouteBranch = useCallback((nodeId: string) => {
    const chosen = selectRouteNode(run, nodeId);
    if (chosen.phase === 'camp') {
      setRun(chosen);
      saveRunState(chosen);
      setSavedRun(chosen);
      playSound('play');
      setPhase('camp');
      return;
    }
    launchStage(chosen);
  }, [launchStage, run]);

  const pickCampAction = useCallback((action: CampAction) => {
    const next = applyCampAction(run, action);
    setRun(next);
    saveRunState(next);
    setSavedRun(next);
    playSound('play');
    setPhase('event_result');
  }, [run]);

  const clickYours = (id: OrganId, at: { x: number; y: number }) => {
    if (s.outcome && !collapseDone) { setCollapseDone(true); return; }
    const r = getRoom(you, id);
    const hit = you.crew.find((c) => c.room === id && Math.hypot((c.x - r.x) * CELL - at.x, (c.y - r.y) * CELL - at.y) < 18);
    if (hit) { pickCrew(hit.id); return; }
    if (selected === null) { refuse('Pick one of your crew first, then a part of your beast'); return; }
    orderCrew(you, selected, id);
    playSound('pawn_land'); setFeedAsk(null); refresh();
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
    const next = { ...run, tinctures: consumeTincture(run.tinctures, id) };
    setRun(next);
    saveRunState(next);
    setSavedRun(next);
    refresh();
  };

  const stage = run.stage;
  const isFinalStage = stage >= FOE_ROSTER.length - 1;
  const fightOver = phase === 'fight' && Boolean(s.outcome) && collapseDone;
  const graftOffers = resolveGraftOffers(run.graftOfferIds);
  const activeNode = getActiveNode(run);
  const activeWeather = WEATHER_PROFILES[activeNode?.weather ?? 'ash_clear'];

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
      if (curPhase === 'brief' || (over && live.current.collapseDone)) {
        if ((key === 'enter' || key === ' ') && !onButton && !e.repeat) {
          take();
          if (curPhase === 'brief') {
            if (savedRun) resumeSavedRun();
            else startFreshRun();
          } else if (fight.current.outcome === 'won' && live.current.stage < FOE_ROSTER.length - 1) {
            openHarvest();
          } else {
            startFreshRun();
          }
        }
        return;
      }
      if (key === 'enter' || e.repeat) return;
      const slot = ['q', 'w', 'e', 'r'].indexOf(key), who = ['1', '2', '3', '4', '5'].indexOf(key);
      if (key === ' ') { take(); (document.activeElement as HTMLElement | null)?.blur?.(); setPaused((p) => !p); }
      else if (slot >= 0 && slot < fight.current.you.weapons.length) { take(); pickWeapon(slot); }
      else if (who >= 0) { take(); pickCrew(who); }
      else if (key === 'f') { take(); flipHold(); }
      else if (key === 'd') {
        take();
        const you = fight.current.you;
        const anyClosed = getDoors(you).some((d) => isDoorClosed(you, d.a, d.b));
        setAllDoors(you, !anyClosed);
        playSound(anyClosed ? 'flip' : 'armor');
        refresh();
      }
      else if (key === 'escape') {
        take();
        if (live.current.aiming !== null || live.current.selected !== null) { setAiming(null); setSelected(null); setFeedAsk(null); }
        else setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [flipHold, openHarvest, pickCrew, pickWeapon, refresh, resumeSavedRun, savedRun, startFreshRun]);

  const chosen = you.crew.find((c) => c.id === selected);
  useEffect(() => { if (selected !== null && !chosen) setSelected(null); }, [selected, chosen]);

  const alerts: Array<{ icon: UiIconKind; text: string; cls: string }> = [];
  const rotCount = you.rooms.filter((r) => r.rot > 0).length;
  const bleedCount = you.rooms.filter((r) => r.wound > 0).length;
  if (you.ticks.length > 0) alerts.push({ icon: 'ticks', text: `×${you.ticks.length}`, cls: 'bg-[#4a1434]/90 border-[#cc3b90] text-[#ffc2e8]' });
  if (rotCount > 0) alerts.push({ icon: 'rot', text: `×${rotCount}`, cls: 'bg-[#24360d]/90 border-[#8cc42d] text-[#dcff8a]' });
  if (bleedCount > 0) alerts.push({ icon: 'bleed', text: `×${bleedCount}`, cls: 'bg-[#4a1210]/90 border-[#e3493b] text-[#ffaba0]' });
  if (isBlind(you)) alerts.push({ icon: 'blind', text: 'BLIND', cls: 'bg-[#4a1210]/90 border-[#e3493b] text-[#ffaba0]' });
  if (you.frenzy > 0) alerts.push({ icon: 'frenzy', text: `${Math.ceil(you.frenzy)}s`, cls: 'bg-[#5c1e12]/90 border-[#ebc25b] text-[#ffe299]' });

  const hint = (() => {
    if (s.outcome && !collapseDone) {
      return <span className="text-[#ebc25b] font-semibold">{s.outcome === 'won' ? `${foe.name} buckles into the ash…` : `${you.name} gives way…`}</span>;
    }
    if (notice && performance.now() < notice.until) return <span className="text-[#ffb199] font-semibold">{notice.text}</span>;
    if (hoverDoor) {
      const door = getDoors(you).find((d) => d.key === hoverDoor);
      if (door) {
        const closed = isDoorClosed(you, door.a, door.b);
        return (
          <>
            <b className="text-[#ffe2a0]">{ORGANS[door.a].name}–{ORGANS[door.b].name} valve ({closed ? 'sealed' : 'open'})</b>
            {' '}— {closed ? `delays parasites ${DOOR_CHEW_TIME}s, cuts rot spread ${Math.round((1 - DOOR_ROT_MULT) * 100)}%. Click or D to open.` : 'click to seal (D toggles all).'}
          </>
        );
      }
    }
    if (hover) {
      const b = hover.side === 'you' ? you : foe;
      const r = getRoom(b, hover.room);
      const hidden = hover.side === 'foe' && isBlind(you);
      return <><b className="text-[#ffe2a0]">{ORGANS[r.id].name}{r.maxHp > 0 && !hidden ? ` ${r.hp}/${r.maxHp}` : ''}</b> — {ORGANS[r.id].does}</>;
    }
    if (aiming !== null) return <span className="text-[#ffe2a0]">Aiming <b>{WEAPONS[you.weapons[aiming].id].name}</b>: click a chamber on {foe.name}.</span>;
    if (chosen) return <span className="text-[#ffe2a0]">Moving <b>{chosen.name}</b>: click a chamber inside {you.name}.</span>;
    if (paused) return <span className="text-[#ebc25b]">Paused — orders &amp; power switches active.</span>;
    if (isBlind(you)) return <span className="text-[#ffb199]">Eye ruined: shots stray, foe blinded.</span>;
    if (you.breath < BREATH_CHOKE) return <span className="text-[#ffb199]">Crew choking — mend or power Lungs.</span>;
    return 'Left-click organ stacks for +power, right-click for −power.';
  })();

  const rooms = (side: Side, b: Beast) => b.rooms.map((r) => {
    const k = getRoomRect(side, r);
    return (
      <button
        key={side + r.id}
        type="button"
        aria-label={`${b.name}: ${ORGANS[r.id].name}`}
        className={`${BTN} absolute border-transparent bg-transparent`}
        style={{ left: k.x, top: k.y, width: k.w, height: k.h }}
        onPointerEnter={() => setHover({ side, room: r.id })}
        onPointerLeave={() => setHover(null)}
        onContextMenu={(e) => { e.preventDefault(); if (side === 'you') clickYours(r.id, { x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY }); }}
        onClick={(e) => (side === 'you' ? clickYours(r.id, { x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY }) : clickTheirs(r.id))}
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
  const compactWeapons = you.weapons.length >= 4;
  const totalTime = Math.floor(run.stats.time + s.time);
  const totalLanded = run.stats.landed + s.stats.landed;
  const totalLoosed = run.stats.loosed + s.stats.loosed;
  const totalTaken = run.stats.taken + s.stats.taken;
  const totalCrewLost = run.stats.crewLost + s.stats.crewLost;
  const fightSecs = Math.floor(s.time);
  const showModal = phase !== 'fight' || fightOver;

  return (
    <div className="absolute inset-0 bg-[#0c0908] text-[#eadfc8] select-none overflow-hidden" style={{ fontFamily: 'system-ui, "Segoe UI", sans-serif' }}>
      {/* Full-Bleed Native 2x Pixel Battlefield (1280x720) */}
      <div className="absolute inset-0" style={{ height: FIELD_H }}>
        <canvas ref={canvasRef} className="absolute inset-0" style={{ width: FIELD_W, height: FIELD_H }} />
        {rooms('you', you)}
        {getDoors(you).map((d) => {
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
              onPointerEnter={() => { setHover(null); setHoverDoor(d.key); }}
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
        {rooms('foe', foe)}
      </div>

      {/* === PERIMETER FLOATING HUD (pointer-events-none wrapper) === */}
      <div className="pointer-events-none absolute inset-0 z-10">
        {/* TOP-LEFT: Hull Blood, Scab Pips, Dodge/Breath, and Slim Crew Strip */}
        <div className="pointer-events-auto absolute top-2.5 left-2.5 flex flex-col gap-1.5">
          <div className="w-[260px] flex flex-col gap-1 bg-[#120b09]/80 border border-[#6e4a30]/90 p-1.5 backdrop-blur-[1px]">
            <Bar value={you.blood} max={you.maxBlood} colour="#b82920" label={you.name} />
            <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold tracking-[0.05em]">
              {/* Carapace Shield Pips */}
              <div className="flex items-center gap-1" title={`Carapace Shields: ${you.scab}/${youScabMax} layers`}>
                <span className="text-[#b8a58c] uppercase">Armor</span>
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
              <span className="tabular-nums text-[#d8c9ae]">DODGE <b className="text-[#ffe2a0]">{Math.round(getDodge(you) * 100)}%</b></span>
              <span className={`tabular-nums ${you.breath < BREATH_CHOKE ? 'text-[#ff7a6e]' : you.breath < rotStarvePct ? 'text-[#ebc25b]' : 'text-[#7dc4d9]'}`}>
                AIR <b>{Math.ceil(you.breath)}%</b>
              </span>
            </div>
          </div>

          {/* Slim FTL-style Crew Strip */}
          <div className="flex flex-col gap-1 w-[144px]">
            {you.def.crew.map((def, id) => {
              const c = you.crew.find((k) => k.id === id);
              if (!c) {
                return (
                  <div key={id} className="h-[26px] flex items-center gap-1.5 px-1.5 bg-[#0f0908]/75 border border-[#3a261d] text-[10.5px] text-[#7a695c]">
                    <PixelImg cv={getUiIcon('skull')} w={12} h={12} className="opacity-70" />
                    <span className="truncate">{def.name}</span>
                    <span className="ml-auto text-[9px] uppercase tracking-[0.08em] text-[#9e655b]">Lost</span>
                  </div>
                );
              }
              const on = selected === id;
              const low = c.hp <= 40;
              const hpPct = Math.max(0, Math.min(1, c.hp / CREW_HP));
              const hpCol = c.hp > 50 ? '#9be894' : c.hp > 25 ? '#ebc25b' : '#e3493b';
              return (
                <div key={id} className="relative flex items-center">
                  <button
                    type="button"
                    onClick={() => pickCrew(id)}
                    title={`${c.name} (${TRADES[c.trade].name}) in ${ORGANS[c.room].name}`}
                    className={`${BTN} w-full h-[28px] flex items-center gap-1.5 px-1 text-left ${
                      on
                        ? 'bg-[#382219]/95 border-[#fff2b8]'
                        : low
                          ? 'bg-[#2a100e]/90 border-[#ad2b24]'
                          : 'bg-[#120b09]/80 border-[#573a28] hover:border-[#ba8332]'
                    }`}
                  >
                    <span className="relative w-[22px] h-[22px] shrink-0 flex items-center justify-center bg-[#0a0605] border border-[#4a3224]">
                      <PixelImg cv={getCrewSprite(c.trade, 0, 'you')} w={16} h={18} />
                      <span className="absolute -top-0.5 -left-0.5 px-[3px] text-[8px] font-black leading-[10px] text-[#151210]" style={{ background: TRADES[c.trade].colour }}>{id + 1}</span>
                    </span>
                    <span className="min-w-0 flex-1 leading-none">
                      <span className="flex items-center justify-between gap-1 text-[11px]">
                        <b className="truncate text-[#faf2dc]">{c.name}</b>
                        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: taskDot(c) }} />
                      </span>
                      <span className="block h-[3px] mt-1 bg-[#080504] overflow-hidden">
                        <span className="block h-full origin-left" style={{ transform: `scaleX(${hpPct})`, background: hpCol }} />
                      </span>
                    </span>
                  </button>
                  {on && (
                    <button
                      type="button"
                      onClick={() => askFeed(id)}
                      className={`${BTN} absolute left-[148px] h-[26px] px-2 whitespace-nowrap text-[10px] font-extrabold uppercase tracking-[0.05em] ${
                        feedAsk === id ? 'bg-[#ad2b24] text-[#fff2b8] border-[#ff8a7a]' : 'bg-[#26100e]/95 text-[#ff9c8a] border-[#8f2d24] hover:text-[#fff2b8]'
                      }`}
                    >
                      {feedAsk === id ? `Confirm +${feedGain}` : 'Feed Maw'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* TOP-CENTER: Pause, Leave & Crisis Pills */}
        <div className="pointer-events-auto absolute top-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            disabled={phase !== 'fight' || Boolean(s.outcome)}
            className={`${BTN} h-7 px-3 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.08em] ${paused ? 'bg-[#ebc25b] text-[#151210] border-[#fff2b8]' : 'bg-[#120b09]/85 border-[#6e4a30] text-[#eadfc8] hover:border-[#d6a458]'}`}
          >
            {paused ? 'Paused · Space' : 'Pause · Space'}
          </button>
          {alerts.map((a, i) => (
            <span key={i} className={`inline-flex items-center gap-1 whitespace-nowrap px-1.5 h-7 text-[11px] font-extrabold tracking-[0.05em] border ${a.cls}`}>
              <PixelImg cv={getUiIcon(a.icon)} w={14} h={14} />
              {a.text}
            </span>
          ))}
          <button
            type="button"
            onClick={() => (leaveAsk || phase === 'brief' || s.outcome ? onExit() : setLeaveAsk(true))}
            onBlur={() => setLeaveAsk(false)}
            className={`${BTN} h-7 px-2.5 whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.08em] bg-[#120b09]/85 border-[#6e4a30] hover:border-[#d6a458]`}
          >
            {leaveAsk ? 'Really?' : 'Leave'}
          </button>
        </div>

        {/* TOP-RIGHT: Floating Target Plaque (sits cleanly above canvas weapon countdowns at y=54) */}
        <div className="pointer-events-auto absolute top-2.5 right-2.5 w-[310px] bg-[#120b09]/80 border border-[#6e4a30]/90 p-1.5 backdrop-blur-[1px]">
          <Bar
            value={foe.blood}
            max={foe.maxBlood}
            colour="#a6241d"
            label={`${stage + 1}/${FOE_ROSTER.length} · ${foe.name}`}
            sub={foeScabMax > 0 ? `· ${foe.scab}/${foeScabMax} armor` : `· ${Math.round(getDodge(foe) * 100)}% dodge`}
          />
        </div>

        {/* BOTTOM PERIMETER DOCK: Flex-anchored so Pulse, Ordnance, and Log never overlap */}
        <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex items-end justify-between gap-2">
          {/* BOTTOM-LEFT: FTL-Style Vertical Heart-Pulse Dock (left-click + / right-click -) */}
          <div className="pointer-events-auto shrink-0 flex items-end gap-1.5 bg-[#120b09]/85 border border-[#6e4a30] px-2 py-1.5 backdrop-blur-[1px]">
          {/* Vertical Spare-Power Reactor Column */}
          <div className="flex flex-col items-center pr-1.5 border-r border-[#4a3123]" title={`Heart Power: ${spare} spare of ${you.pulseMax}`}>
            <div className="flex flex-col-reverse gap-[2px] mb-1">
              {Array.from({ length: Math.max(1, you.pulseMax) }, (_, i) => (
                <span
                  key={i}
                  className="w-[14px] h-[5px] border"
                  style={{
                    borderColor: i < spare ? '#fff2b8' : '#523828',
                    background: i < spare ? '#ebc25b' : '#1a100c',
                  }}
                />
              ))}
            </div>
            <span className="text-[10px] font-extrabold tabular-nums text-[#ebc25b] leading-none">{spare}</span>
          </div>

          {/* 5 Vertical Organ Pip Stacks */}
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
                title={isGut ? 'Weapons: powered automatically by active weapons' : `${ORGANS[id].name}: Left-click +power, Right-click −power`}
                onPointerEnter={() => setHover({ side: 'you', room: id })}
                onPointerLeave={() => setHover(null)}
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
                className={`${BTN} flex flex-col items-center px-1 py-1 bg-transparent border-transparent hover:bg-[#261812]/80 hover:border-[#8c643b]`}
              >
                <span className="flex flex-col-reverse gap-[2px] mb-1.5 min-h-[34px] justify-start">
                  {Array.from({ length: r.maxHp }, (_, i) => (
                    <span
                      key={i}
                      className="w-[16px] h-[5px] border"
                      style={{
                        borderColor: i >= r.hp ? '#6e1c1a' : '#ba8332',
                        background: i >= r.hp ? '#2a0b09' : i < r.pulse ? '#ebc25b' : i < want ? '#6e4a1f' : '#1b110e',
                      }}
                    />
                  ))}
                </span>
                <span className={`w-[28px] h-[24px] flex items-center justify-center bg-[#0a0605] border ${hasCrisis ? 'border-[#e3493b]' : r.pulse > 0 ? 'border-[#ba8332]' : 'border-[#4a3224]'}`}>
                  <PixelImg cv={getOrganSprite(id, oState, 0)} w={20} h={17} />
                </span>
                <span className={`mt-0.5 text-[9px] font-bold uppercase tracking-[0.06em] ${r.hp === 0 ? 'text-[#ff8a7a]' : 'text-[#cdbfa6]'}`}>
                  {ORGANS[id].name}
                </span>
              </button>
            );
          })}
        </div>

          {/* BOTTOM-CENTER: Side-by-Side Ordnance Cards + Hold Fire & Tinctures */}
          <div className="pointer-events-auto shrink-0 flex items-end gap-1.5">
          <div className="flex items-end gap-1.5 bg-[#120b09]/85 border border-[#6e4a30] p-1.5 backdrop-blur-[1px]">
            {you.weapons.map((w, i) => {
              const def = WEAPONS[w.id];
              const ready = w.fed && isCharged(w);
              const barCol = weaponBarColour(w.id, ready);
              const tag = weaponTag(w.id);
              const shotCv = getShotSprite(shotKindFor(w.id));
              const slotKey = SLOT_KEYS[i] ?? String(i + 1);
              return (
                <div
                  key={`${w.id}-${i}`}
                  className={`relative ${compactWeapons ? 'w-[144px]' : 'w-[184px]'} h-[64px] flex border ${
                    aiming === i
                      ? 'border-[#fff2b8] bg-[#382219]/95'
                      : ready
                        ? 'border-[#ebc25b] bg-[#24160f]/95'
                        : 'border-[#4f3425] bg-[#0f0908]/90 hover:border-[#ba8332]'
                  }`}
                >
                  {/* Vertical Glass Charge Tube on Left Edge */}
                  <div className={`relative ${compactWeapons ? 'w-[6px]' : 'w-[8px]'} h-full bg-[#070403] border-r border-[#4a3326] overflow-hidden shrink-0`}>
                    <div
                      className="absolute inset-x-0 bottom-0 origin-bottom"
                      style={{
                        height: `${Math.round((w.charge / def.charge) * 100)}%`,
                        background: barCol,
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => pickWeapon(i)}
                    title={def.blurb}
                    className={`${BTN} border-0 flex-1 min-w-0 flex flex-col justify-between ${compactWeapons ? 'p-1' : 'p-1.5'} text-left ${w.fed ? '' : 'opacity-55'}`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span className="px-1 text-[9px] font-black leading-[12px] text-[#151210] shrink-0" style={{ background: barCol }}>{slotKey}</span>
                      <b className={`truncate ${compactWeapons ? 'text-[10.5px]' : 'text-[11.5px]'} text-[#faf2dc]`}>{def.name}</b>
                    </span>

                    <span className="flex items-center justify-between gap-1">
                      <span className="flex items-center gap-1 min-w-0">
                        <PixelImg cv={shotCv} w={Math.min(14, shotCv.width * 2)} h={Math.min(12, shotCv.height * 2)} />
                        <span className={`${compactWeapons ? 'px-0.5 text-[8px]' : 'px-1 text-[8.5px]'} py-[1px] font-bold border whitespace-nowrap ${tag.cls}`}>{tag.text}</span>
                        <span className="text-[9.5px] text-[#b8a58c] shrink-0">{def.pulse}p</span>
                      </span>
                      <span className={`truncate ${compactWeapons ? 'text-[9.5px]' : 'text-[10px]'} ${ready ? 'text-[#fff2b8] font-bold' : w.target ? 'text-[#e3d5b5]' : 'text-[#ff8a7a]'}`}>
                        {!w.on ? 'Off' : !w.fed ? 'No power' : !w.target ? 'Aim' : ORGANS[w.target].name}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-label={`${def.name} ${w.on ? 'off' : 'on'}`}
                    aria-disabled={Boolean(getWeaponRefusal(you, i))}
                    onClick={() => {
                      const no = toggleWeapon(you, i);
                      if (!refuse(no) && !you.weapons[i].on && aiming === i) setAiming(null);
                      refresh();
                    }}
                    className={`${BTN} ${compactWeapons ? 'w-[22px] text-[9px]' : 'w-[26px] text-[9.5px]'} border-0 border-l border-[#4f3425] font-bold uppercase bg-[#1a100c] hover:bg-[#332017] text-[#cdbfa6]`}
                  >
                    {w.on ? 'On' : 'Off'}
                  </button>
                </div>
              );
            })}

            {/* Hold Fire + Tinctures / Weather Stack */}
            <div className={`flex flex-col justify-between h-[64px] ${compactWeapons ? 'w-[100px]' : 'w-[112px]'} gap-1`}>
              <button
                type="button"
                onClick={flipHold}
                aria-pressed={you.holdFire}
                className={`${BTN} flex-1 px-1.5 text-[10px] font-extrabold uppercase tracking-[0.06em] leading-tight ${
                  you.holdFire
                    ? (readyCount > 0 && readyCount === fedCount ? 'bg-[#ebc25b] text-[#151210] border-[#fff2b8]' : 'bg-[#ba8332] text-[#151210] border-[#ffe2a0]')
                    : 'bg-[#1a100d] border-[#6e4a30] text-[#e6d8be] hover:border-[#d6a458]'
                }`}
              >
                {you.holdFire ? `Hold (${readyCount}/${fedCount}) · F` : 'Hold Fire (F)'}
              </button>

              {run.tinctures.length > 0 ? (
                <div className="flex gap-1 h-[24px]">
                  {run.tinctures.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      title={`${t.name}: ${t.hint}`}
                      disabled={phase !== 'fight' || Boolean(s.outcome)}
                      onClick={() => triggerTincture(t.id)}
                      className={`${BTN} flex-1 px-1 text-[9.5px] font-bold uppercase bg-[#261711] border-[#ba8332] hover:border-[#fff2b8] text-[#fff2b8] disabled:opacity-40 truncate`}
                    >
                      {t.name.split(' ')[0]}{t.charges > 1 ? `×${t.charges}` : ''}
                    </button>
                  ))}
                </div>
              ) : (
                <div
                  title={`Hit chance: ${Math.round(getHitChance(you, foe) * 100)}% · ${activeWeather.label}`}
                  className="h-[24px] px-1.5 flex items-center justify-between bg-[#0e0807] border border-[#4a3224] text-[9.5px] uppercase tracking-[0.05em] text-[#b8a58c]"
                >
                  <span className="truncate">{activeWeather.label}</span>
                  <b className="text-[#ffe2a0] tabular-nums ml-1">{Math.round(getHitChance(you, foe) * 100)}%</b>
                </div>
              )}
            </div>
          </div>
        </div>

          {/* BOTTOM-RIGHT: Compact Floating Hint & Combat Log */}
          <div className="pointer-events-none flex-1 min-w-[180px] max-w-[310px] bg-[#120b09]/78 border border-[#5c3e2b]/85 px-2.5 py-1.5 text-[11px] leading-snug backdrop-blur-[1px]">
            <div className="truncate text-[#e6d7bd]">{hint}</div>
            <div className="truncate mt-0.5 font-medium" aria-live="polite">
              {s.log.slice(-1).map((l) => (
                <span key={l.id} className={l.tone === 'good' ? 'text-[#9be894]' : l.tone === 'bad' ? 'text-[#ff9c8a]' : 'text-[#b8a58c]'}>
                  {l.text}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Unified Ash-Crossing Codex Modal Shell */}
      {showModal && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/82 p-4">
          <div className="relative w-[730px] max-w-full bg-gradient-to-b from-[#231612] via-[#170f0c] to-[#100a08] border border-[#ba8332] shadow-[0_24px_60px_rgba(0,0,0,0.96),inset_0_1px_0_rgba(255,236,184,0.12)] p-6">
            <span className="pointer-events-none absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-[#ebc25b]/85" />
            <span className="pointer-events-none absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-[#ebc25b]/85" />
            <span className="pointer-events-none absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-[#ebc25b]/85" />
            <span className="pointer-events-none absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-[#ebc25b]/85" />

            <CrossingTrack route={(phase === 'brief' && savedRun ? savedRun : run).route} activeNodeId={(phase === 'brief' && savedRun ? savedRun : run).activeNodeId} />

            {phase === 'brief' && (
              <>
                <div className="text-[11px] uppercase tracking-[0.22em] text-[#ba8332] mb-0.5">Illuminated Ash-Crossing · Six Beasts</div>
                <h1 className={`${HEAD} text-[32px] text-[#fff2b8] mb-1`}>Howdah</h1>
                <p className="text-[14.5px] leading-relaxed text-[#d8c9ae] mb-4">You live inside {you.name} and drive her across the ash. Six beasts stand between you and the far rim. Butcher each, stitch one of its organs into your hull, and endure what it costs.</p>
                <ul className="text-[13.5px] leading-relaxed space-y-1.5 mb-4">
                  <li><b className="text-[#ebc25b]">Shoot:</b> pick a weapon (Q–R), then click a chamber on {foe.name}. Radial rings on the target track charge.</li>
                  <li><b className="text-[#ebc25b]">Crew:</b> pick someone (1 to 5), then click a chamber inside {you.name}. They fight, burn, staunch, mend and work automatically.</li>
                  <li><b className="text-[#ebc25b]">Power:</b> left-click organ stacks at bottom-left to feed power, right-click to pull it back.</li>
                  <li><b className="text-[#ebc25b]">Valves:</b> click chamber seams or press D to seal valves against parasites and rot.</li>
                  <li><b className="text-[#ebc25b]">Pause:</b> Space, at any time. All orders work while paused, and every chamber label reveals itself.</li>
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
                <h1 className={`${HEAD} text-[30px] mb-1 text-[#fff2b8]`}>{foe.name} is down</h1>
                <p className="text-[15px] text-[#d8c9ae] mb-4">{s.ending}</p>
                <dl className="grid grid-cols-2 gap-y-1 text-[14px] mb-5 tabular-nums bg-[#0c0807]/80 border border-[#4a3224] px-3.5 py-2.5">
                  <dt className="text-[#b8a88f]">Fight time</dt><dd>{Math.floor(fightSecs / 60)}:{String(fightSecs % 60).padStart(2, '0')}</dd>
                  <dt className="text-[#b8a88f]">Your shots that hit</dt><dd>{s.stats.landed} of {s.stats.loosed}</dd>
                  <dt className="text-[#b8a88f]">Blood remaining</dt><dd>{Math.ceil(you.blood)} / {you.maxBlood}</dd>
                  <dt className="text-[#b8a88f]">Crew lost</dt><dd>{s.stats.crewLost}</dd>
                </dl>
                <div className="flex gap-3">
                  <button type="button" onClick={openHarvest} className={`${BTN} flex-1 h-11 text-[15px] font-bold bg-[#8f1d16] border-[#ff8a7a] hover:bg-[#ad2b24] text-white`}>Harvest an organ</button>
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
                <BeastStrip b={run.beast} />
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
                {graftOffers.length === 0 && (
                  <button type="button" onClick={() => enterEvent(skipRunGraft(run))} className={`${BTN} w-full h-10 text-[14px] font-bold bg-[#8f1d16] border-[#ff8a7a] text-white`}>Nothing left to graft — move on</button>
                )}
              </>
            )}

            {phase === 'event' && roadEvent && (
              <>
                <div className="text-[11px] uppercase tracking-[0.22em] text-[#ba8332] mb-0.5">On the Ash · Before Fight {stage + 2} of {FOE_ROSTER.length}</div>
                <h1 className={`${HEAD} text-[26px] text-[#fff2b8] mb-2`}>{roadEvent.title}</h1>
                <p className="text-[14px] leading-relaxed text-[#d8c9ae] mb-3 bg-[#0c0807]/70 border-l-2 border-[#ba8332] pl-3 py-1.5">{roadEvent.body}</p>
                <BeastStrip b={run.beast} />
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
                <h1 className={`${HEAD} text-[24px] text-[#fff2b8] mb-2`}>Leg {Math.min(FOE_ROSTER.length, stage + 2)} of {FOE_ROSTER.length}</h1>
                <p className="text-[15px] leading-relaxed text-[#d8c9ae] mb-3 bg-[#0c0807]/70 border-l-2 border-[#ba8332] pl-3 py-2">{run.eventOutcome}</p>
                <BeastStrip b={run.beast} />
                <button type="button" onClick={proceedToRoute} className={`${BTN} w-full h-11 text-[15px] font-bold bg-[#8f1d16] border-[#ff8a7a] hover:bg-[#ad2b24] text-white`}>
                  {(run.route[stage + 1]?.length ?? 1) > 1 ? 'Chart Next Leg' : `Meet ${FOE_ROSTER[Math.min(FOE_ROSTER.length - 1, stage + 1)].name}`}
                </button>
              </>
            )}

            {phase === 'route' && (
              <>
                <div className="text-[11px] uppercase tracking-[0.22em] text-[#ba8332] mb-0.5">Ash-Road Fork · Leg {stage + 1} of {FOE_ROSTER.length}</div>
                <h1 className={`${HEAD} text-[26px] text-[#fff2b8] mb-1`}>Choose Your Way</h1>
                <p className="text-[13.5px] text-[#d8c9ae] mb-3">Two tracks cut across the ash ahead. Pick the fight you can survive—or detour for salvage.</p>
                <BeastStrip b={run.beast} />
                <div className="grid grid-cols-2 gap-3">
                  {(run.route[stage] ?? []).map((node) => (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => pickRouteBranch(node.id)}
                      className={`${BTN} flex flex-col justify-between text-left p-4 bg-[#0f0908]/95 border-[#5c3e2b] hover:border-[#fff2b8] hover:bg-[#2a1b16]`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] px-1.5 py-0.5 border border-[#6e4a30] bg-[#1c120e] text-[#ebc25b]">
                            {node.kind}
                          </span>
                          <span className="text-[11px] text-[#b8a58c]">{WEATHER_PROFILES[node.weather].label}</span>
                        </div>
                        <div className={`${HEAD} text-[17px] text-[#fff2b8] mb-1`}>{node.label}</div>
                        <p className="text-[12.5px] text-[#cdbfa6]">{node.sub}</p>
                      </div>
                      <div className="mt-4 pt-2 border-t border-[#3a2820] text-[12px] font-bold uppercase tracking-[0.08em] text-[#ebc25b]">
                        Take this track →
                      </div>
                    </button>
                  ))}
                </div>
              </>
            )}

            {phase === 'camp' && activeNode && (
              <>
                <div className="text-[11px] uppercase tracking-[0.22em] text-[#ba8332] mb-0.5">Waystation · Leg {stage + 1} of {FOE_ROSTER.length}</div>
                <h1 className={`${HEAD} text-[26px] text-[#fff2b8] mb-1`}>{activeNode.label}</h1>
                <p className="text-[14px] text-[#d8c9ae] mb-3">
                  {activeNode.kind === 'surgeon'
                    ? 'A bone-cutter’s lantern swings from a rib-arch. You have time for one treatment before the ash closes in.'
                    : 'A blackened pilgrimage brazier still smolders in the lee of a fallen beast.'}
                </p>
                <BeastStrip b={run.beast} />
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
