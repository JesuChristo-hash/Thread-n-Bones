import React, { useCallback, useEffect, useRef, useState } from 'react';
import { playSound } from '../audio/ChiptuneAudio';
import type { SoundEffectType } from '../audio/ChiptuneAudio';
import { BREATH_CHOKE, CREW_HP, FOE_ROSTER, ORGANS, TRADES, WEAPONS, YOUR_BEAST } from '../utils/howdah/howdahDefs';
import type { BeastDef, OrganId, PulseOrgan, Side, WeaponId } from '../utils/howdah/howdahDefs';
import {
  FIXED_DT, aimWeapon, changePulse, createFight, feedCrew, getDodge, getFeedBlood, getFeedRefusal, getHitChance,
  getMaxScab, getPulseRefusal, getRoom, getRotStarvesAt, getSparePulse, getWant, getWeaponRefusal, isBlind,
  isCharged, isCrewed, orderCrew, stepFight, toggleWeapon,
} from '../utils/howdah/howdahEngine';
import type { Beast, Crew, Fight, SoundCue } from '../utils/howdah/howdahEngine';
import { GRAFTS, applyGraft, cloneBeastDef, pickGraftOffers } from '../utils/howdah/howdahGrafts';
import type { GraftDef, GraftId } from '../utils/howdah/howdahGrafts';
import { pickRoadEvent } from '../utils/howdah/howdahEvents';
import type { EventChoice, RoadEvent } from '../utils/howdah/howdahEvents';
import { CELL, FIELD_H, FIELD_W, drawFight, getRoomRect, paintBackdrop, paintBody } from './howdah/howdahDraw';
import type { Picture } from './howdah/howdahDraw';
import { getCrewSprite, getOrganSprite, getShotSprite, getUiIcon, shotKindFor } from './howdah/howdahSprites';
import type { OrganState, UiIconKind } from './howdah/howdahSprites';

const CUE_SOUNDS: Record<SoundCue, SoundEffectType> = {
  shoot: 'bone', hit: 'hit', heavy: 'heavy_hit', scab: 'armor', miss: 'flip', ticks: 'needle_stitch',
  feed: 'cauldron_devour', dead: 'sacrifice', mended: 'play',
};
const PULSE_ROWS: PulseOrgan[] = ['lungs', 'gut', 'scab', 'legs', 'crop'];
const SLOT_KEYS = ['Q', 'W', 'E'];
const HEAD = "font-['Cinzel',_serif] font-bold uppercase tracking-[0.14em]";
const BTN = 'cursor-pointer border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffe2a0]';

type Phase = 'brief' | 'fight' | 'graft' | 'event' | 'event_result';

interface RunStats {
  time: number;
  loosed: number;
  landed: number;
  taken: number;
  crewLost: number;
}
const EMPTY_STATS: RunStats = { time: 0, loosed: 0, landed: 0, taken: 0, crewLost: 0 };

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

const carryBeast = (b: Beast): BeastDef => {
  const next = cloneBeastDef(b.def);
  next.startBlood = Math.max(1, Math.min(b.maxBlood, Math.ceil(b.blood)));
  next.crew = b.crew.map((c) => ({ name: c.name, trade: c.trade, hp: Math.max(1, Math.min(CREW_HP, Math.ceil(c.hp))) }));
  next.crewStart = b.crew.map((c) => c.room);
  next.weaponsOn = b.weapons.map((w) => w.on);
  next.want = { ...b.want };
  return next;
};

const weaponBarColour = (id: WeaponId, ready: boolean): string => {
  const def = WEAPONS[id];
  if (def.ticks) return ready ? '#ffade0' : '#cc3b90';
  if (def.rot) return ready ? '#e8ff99' : '#8cc42d';
  if (def.pierce) return ready ? '#ffd9bf' : '#e3493b';
  return ready ? '#fff4c7' : '#d6a458';
};

const weaponChips = (id: WeaponId): Array<{ text: string; cls: string }> => {
  const d = WEAPONS[id];
  const out: Array<{ text: string; cls: string }> = [];
  if (d.damage > 0) out.push({ text: d.shots > 1 ? `${d.shots}×${d.damage}` : `${d.damage} DMG`, cls: 'bg-[#2a1f18] border-[#6e543e] text-[#f2e2c2]' });
  if (d.pierce) out.push({ text: 'PIERCE', cls: 'bg-[#3d1514] border-[#bd453a] text-[#ffbaa8]' });
  if (d.rot) out.push({ text: d.rot >= 1 ? 'ROT' : `${Math.round(d.rot * 100)}% ROT`, cls: 'bg-[#22300d] border-[#78a629] text-[#d6ff66]' });
  if (d.wound) out.push({ text: `${Math.round(d.wound * 100)}% BLEED`, cls: 'bg-[#3b1214] border-[#ad3232] text-[#ffa199]' });
  if (d.ticks) out.push({ text: `${d.ticks} TICK${d.ticks > 1 ? 'S' : ''}`, cls: 'bg-[#3b122b] border-[#bd3b88] text-[#ffb5e2]' });
  out.push({ text: `${d.charge}s`, cls: 'bg-[#1a1310] border-[#4a392e] text-[#b8a58c]' });
  return out;
};

const taskBadge = (c: Crew): { text: string; cls: string } => {
  switch (c.task) {
    case 'fight': return { text: 'FIGHT', cls: 'bg-[#4a1434] text-[#ff9cd6] border-[#cc3b90]' };
    case 'burn': return { text: 'BURN', cls: 'bg-[#24360d] text-[#d6ff66] border-[#8cc42d]' };
    case 'staunch': return { text: 'STAUNCH', cls: 'bg-[#471412] text-[#ff998c] border-[#cc3b2e]' };
    case 'mend': return { text: 'MEND', cls: 'bg-[#162b19] text-[#9be894] border-[#4e9154]' };
    case 'heal': return { text: 'HEAL', cls: 'bg-[#162b19] text-[#9be894] border-[#4e9154]' };
    case 'fated': return { text: 'MAW', cls: 'bg-[#5c1210] text-[#ff8a7a] border-[#e3493b]' };
    case 'walk': return { text: 'MOVE', cls: 'bg-[#2b2116] text-[#f2cf88] border-[#8c6b3a]' };
    case 'crew': return { text: 'WORK', cls: 'bg-[#291e14] text-[#ebc25b] border-[#7a5d36]' };
    default: return { text: 'IDLE', cls: 'bg-[#1b1412] text-[#968678] border-[#3d2e26]' };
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

const InstrumentDesk = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <div className={`relative bg-gradient-to-b from-[#211511] via-[#160e0b] to-[#0f0908] border border-[#6e4a30] shadow-[inset_0_1px_0_rgba(255,228,178,0.12),inset_0_-14px_26px_rgba(0,0,0,0.52)] px-2.5 py-1.5 ${className}`}>
    <span className="pointer-events-none absolute top-[3px] left-[3px] w-2 h-2 border-t border-l border-[#d6a458]/80" />
    <span className="pointer-events-none absolute top-[3px] right-[3px] w-2 h-2 border-t border-r border-[#d6a458]/80" />
    <span className="pointer-events-none absolute bottom-[3px] left-[3px] w-2 h-2 border-b border-l border-[#d6a458]/80" />
    <span className="pointer-events-none absolute bottom-[3px] right-[3px] w-2 h-2 border-b border-r border-[#d6a458]/80" />
    {children}
  </div>
);

const Bar = ({
  value, max, colour, label, sub, marks,
}: {
  value: number; max: number; colour: string; label: string; sub?: string;
  marks?: Array<{ pct: number; colour: string; title: string }>;
}) => (
  <div className="relative h-6 flex-1 bg-[#0a0605] border border-[#6e4a30] shadow-[inset_0_2px_6px_rgba(0,0,0,0.92)] overflow-hidden" role="meter" aria-label={label} aria-valuenow={Math.ceil(value)} aria-valuemax={max}>
    <div className="absolute inset-0 origin-left" style={{ background: `linear-gradient(180deg, ${colour} 0%, rgba(0,0,0,0.44) 135%)`, transform: `scaleX(${Math.max(0, Math.min(1, value / max))})` }} />
    <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-white/20" />
    {marks?.map((m, i) => (
      <div key={i} title={m.title} className="absolute top-0 bottom-0 w-[2px] z-10 pointer-events-none" style={{ left: `${m.pct}%`, background: m.colour }} />
    ))}
    <div className="absolute inset-0 flex items-center justify-between px-2 text-[12px] font-semibold text-white [text-shadow:0_1px_2px_#000]">
      <span className="truncate">{label}{sub ? <span className="ml-1.5 text-[11px] font-normal text-[#f2dfc0]">{sub}</span> : null}</span>
      <span className="tabular-nums ml-2 shrink-0">{Math.ceil(value)}/{max}</span>
    </div>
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
  const fight = useRef<Fight>(null as unknown as Fight);
  if (!fight.current) fight.current = createFight(Math.floor(Math.random() * 0xffffffff), cloneBeastDef(YOUR_BEAST), FOE_ROSTER[0]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stage, setStage] = useState(0);
  const [phase, setPhase] = useState<Phase>('brief');
  const [runBeast, setRunBeast] = useState<BeastDef>(() => cloneBeastDef(YOUR_BEAST));
  const [runStats, setRunStats] = useState<RunStats>(EMPTY_STATS);
  const [graftOffers, setGraftOffers] = useState<GraftDef[]>([]);
  const [seenEvents, setSeenEvents] = useState<string[]>([]);
  const [roadEvent, setRoadEvent] = useState<RoadEvent | null>(null);
  const [eventOutcome, setEventOutcome] = useState('');
  const [paused, setPaused] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [aiming, setAiming] = useState<number | null>(null);
  const [hover, setHover] = useState<Picture['hover']>(null);
  const [feedAsk, setFeedAsk] = useState<number | null>(null);
  const [leaveAsk, setLeaveAsk] = useState(false);
  const [notice, setNotice] = useState<{ text: string; until: number } | null>(null);
  const [, redraw] = useState(0);
  const refresh = useCallback(() => redraw((n) => n + 1), []);

  const s = fight.current;
  const { you, foe } = s;
  const live = useRef({ phase, paused, selected, aiming, hover });
  live.current = { phase, paused, selected, aiming, hover };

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
    let raf = 0, last = performance.now(), owed = 0, hudAt = 0, wasOver = false;
    let hitstop = 0, shake = 0;

    const frame = (now: number) => {
      raf = window.requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const f = fight.current, ui = live.current;
      if (paintedFight !== f) {
        bodies = { you: paintBody(f.you, currentScale), foe: paintBody(f.foe, currentScale) };
        paintedFight = f;
        wasOver = false;
        hitstop = 0;
        shake = 0;
      }
      if (ui.phase === 'fight' && !ui.paused) {
        if (hitstop > 0) {
          hitstop = Math.max(0, hitstop - dt);
        } else {
          owed += dt;
          while (owed >= FIXED_DT) {
            stepFight(f, FIXED_DT);
            owed -= FIXED_DT;
            if (!still && (f.cues.includes('heavy') || f.cues.includes('feed') || f.cues.includes('dead'))) {
              hitstop = 0.045;
              owed = 0;
              break;
            }
          }
        }
      }
      if (f.cues.length) {
        if (!still) {
          if (f.cues.includes('feed') || f.cues.includes('dead')) shake = Math.max(shake, 1);
          else if (f.cues.includes('heavy')) shake = Math.max(shake, 0.78);
          else if (f.cues.includes('hit') || f.cues.includes('scab')) shake = Math.max(shake, 0.28);
        }
        for (const cue of new Set(f.cues)) playSound(CUE_SOUNDS[cue]);
        f.cues = [];
      }
      shake = Math.max(0, shake - dt * 4.2);
      if (f.outcome && !wasOver) playSound(f.outcome === 'won' ? 'victory' : 'defeat');
      wasOver = Boolean(f.outcome);
      drawFight(g, f, {
        now: now / 1000,
        still: still || ui.paused || ui.phase !== 'fight',
        paused: ui.paused && ui.phase === 'fight',
        shake: still || ui.paused ? 0 : shake,
        selected: ui.selected,
        aiming: ui.aiming,
        hover: ui.hover,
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
    if (!b.weapons[slot].on) {
      const no = toggleWeapon(b, slot);
      if (refuse(no)) return;
    }
    setSelected(null); setFeedAsk(null);
    setAiming((cur) => (cur === slot ? null : slot));
    refresh();
  }, [refresh, refuse]);
  const flipHold = useCallback(() => { fight.current.you.holdFire = !fight.current.you.holdFire; playSound('flip'); refresh(); }, [refresh]);
  const begin = useCallback(() => { playSound('bell'); setPhase('fight'); setPaused(false); }, []);

  const launchFight = useCallback((beast: BeastDef, nextStage: number) => {
    fight.current = createFight(Math.floor(Math.random() * 0xffffffff), beast, FOE_ROSTER[nextStage]);
    setStage(nextStage);
    setSelected(null); setAiming(null); setFeedAsk(null); setLeaveAsk(false); setNotice(null); setPaused(false);
    setPhase('fight');
    playSound('bell');
    refresh();
  }, [refresh]);

  const restartRun = useCallback(() => {
    const fresh = cloneBeastDef(YOUR_BEAST);
    setRunBeast(fresh);
    setRunStats(EMPTY_STATS);
    setGraftOffers([]);
    setSeenEvents([]);
    setRoadEvent(null);
    setEventOutcome('');
    launchFight(fresh, 0);
  }, [launchFight]);

  const openHarvest = useCallback(() => {
    const f = fight.current;
    const carried = carryBeast(f.you);
    setRunBeast(carried);
    setRunStats((prev) => ({
      time: prev.time + f.time,
      loosed: prev.loosed + f.stats.loosed,
      landed: prev.landed + f.stats.landed,
      taken: prev.taken + f.stats.taken,
      crewLost: prev.crewLost + f.stats.crewLost,
    }));
    setGraftOffers(pickGraftOffers(f.foe.name, carried.grafts ?? [], Math.random, 3));
    setSelected(null); setAiming(null); setFeedAsk(null);
    playSound('play');
    setPhase('graft');
  }, []);

  const enterEvent = useCallback((beast: BeastDef) => {
    const ev = pickRoadEvent(seenEvents, Math.random);
    setRunBeast(beast);
    setSeenEvents((prev) => [...prev, ev.id]);
    setRoadEvent(ev);
    setEventOutcome('');
    setPhase('event');
  }, [seenEvents]);

  const chooseGraft = useCallback((id: GraftId) => {
    const grafted = applyGraft(runBeast, id);
    playSound('play');
    enterEvent(grafted);
  }, [enterEvent, runBeast]);

  const chooseEvent = useCallback((choice: EventChoice) => {
    const no = choice.disabled?.(runBeast) ?? '';
    if (refuse(no)) return;
    const res = choice.apply(runBeast, Math.random);
    setRunBeast(res.beast);
    setEventOutcome(res.outcome);
    playSound('flip');
    setPhase('event_result');
  }, [refuse, runBeast]);

  const clickYours = (id: OrganId, at: { x: number; y: number }) => {
    const r = getRoom(you, id);
    const hit = you.crew.find((c) => c.room === id && Math.hypot((c.x - r.x) * CELL - at.x, (c.y - r.y) * CELL - at.y) < 18);
    if (hit) { pickCrew(hit.id); return; }
    if (selected === null) { refuse('Pick one of your crew first, then a part of your beast'); return; }
    orderCrew(you, selected, id);
    playSound('pawn_land'); setFeedAsk(null); refresh();
  };
  const clickTheirs = (id: OrganId) => {
    if (aiming === null) { refuse('Pick a weapon first, then a part of the other beast'); return; }
    aimWeapon(you, aiming, id);
    playSound('flip'); setAiming(null); refresh();
  };
  const askFeed = (id: number) => {
    if (refuse(getFeedRefusal(you, id))) return;
    if (feedAsk !== id) { setFeedAsk(id); return; }
    feedCrew(you, id); setFeedAsk(null); refresh();
  };

  const isFinalStage = stage >= FOE_ROSTER.length - 1;
  const fightOver = phase === 'fight' && Boolean(s.outcome);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const over = Boolean(fight.current.outcome);
      const curPhase = live.current.phase;
      const key = e.key.toLowerCase();
      const take = () => { e.preventDefault(); e.stopPropagation(); };
      const onButton = document.activeElement instanceof HTMLButtonElement;
      if (curPhase === 'graft' || curPhase === 'event' || curPhase === 'event_result') return;
      if (curPhase === 'brief' || over) {
        if ((key === 'enter' || key === ' ') && !onButton && !e.repeat) {
          take();
          if (curPhase === 'brief') begin();
          else if (fight.current.outcome === 'won' && stage < FOE_ROSTER.length - 1) openHarvest();
          else restartRun();
        }
        return;
      }
      if (key === 'enter' || e.repeat) return;
      const slot = ['q', 'w', 'e'].indexOf(key), who = ['1', '2', '3', '4', '5'].indexOf(key);
      if (key === ' ') { take(); (document.activeElement as HTMLElement | null)?.blur?.(); setPaused((p) => !p); }
      else if (slot >= 0) { take(); pickWeapon(slot); }
      else if (who >= 0) { take(); pickCrew(who); }
      else if (key === 'f') { take(); flipHold(); }
      else if (key === 'escape') {
        take();
        if (live.current.aiming !== null || live.current.selected !== null) { setAiming(null); setSelected(null); setFeedAsk(null); }
        else setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [begin, flipHold, openHarvest, pickCrew, pickWeapon, restartRun, stage]);

  const chosen = you.crew.find((c) => c.id === selected);
  useEffect(() => { if (selected !== null && !chosen) setSelected(null); }, [selected, chosen]);

  const alerts: Array<{ icon: UiIconKind; text: string; cls: string }> = [];
  const rotCount = you.rooms.filter((r) => r.rot > 0).length;
  const bleedCount = you.rooms.filter((r) => r.wound > 0).length;
  if (you.ticks.length > 0) alerts.push({ icon: 'ticks', text: `×${you.ticks.length}`, cls: 'bg-[#4a1434] border-[#cc3b90] text-[#ffc2e8]' });
  if (rotCount > 0) alerts.push({ icon: 'rot', text: `×${rotCount}`, cls: 'bg-[#24360d] border-[#8cc42d] text-[#dcff8a]' });
  if (bleedCount > 0) alerts.push({ icon: 'bleed', text: `×${bleedCount}`, cls: 'bg-[#4a1210] border-[#e3493b] text-[#ffaba0]' });
  if (isBlind(you)) alerts.push({ icon: 'blind', text: 'BLIND', cls: 'bg-[#4a1210] border-[#e3493b] text-[#ffaba0]' });
  if (you.frenzy > 0) alerts.push({ icon: 'frenzy', text: `${Math.ceil(you.frenzy)}s`, cls: 'bg-[#5c1e12] border-[#ebc25b] text-[#ffe299]' });

  const hint = (() => {
    if (notice && performance.now() < notice.until) return <span className="text-[#ffb199] font-semibold">{notice.text}</span>;
    if (hover) {
      const b = hover.side === 'you' ? you : foe;
      const r = getRoom(b, hover.room);
      const hidden = hover.side === 'foe' && isBlind(you);
      return <><b className="text-[#ffe2a0]">{ORGANS[r.id].name}{r.maxHp > 0 && !hidden ? ` ${r.hp}/${r.maxHp}` : ''}</b> — {ORGANS[r.id].does}</>;
    }
    if (aiming !== null) return <span className="text-[#ffe2a0]">Aiming <b>{WEAPONS[you.weapons[aiming].id].name}</b>: click a chamber on {foe.name}.</span>;
    if (chosen) return <span className="text-[#ffe2a0]">Moving <b>{chosen.name}</b>: click a chamber inside {you.name}. {TRADES[chosen.trade].does || 'General hand.'}</span>;
    if (paused) return <span className="text-[#ebc25b]">Paused — crew, pulse, and targeting orders still work.</span>;
    if (isBlind(you)) return <span className="text-[#ffb199]">Eye ruined: shots stray, enemy interiors and intent plaques are blinded.</span>;
    if (you.breath < BREATH_CHOKE) return <span className="text-[#ffb199]">Crew choking — mend or power the lungs.</span>;
    if (!you.weapons.some((w) => w.target)) return 'Pick a weapon (Q / W / E), then click a chamber on the foe.';
    return 'Hover any chamber to inspect it. Enemy plaques above its brow count down incoming volleys.';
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

  const pulseNote = (id: PulseOrgan): string => {
    const r = getRoom(you, id);
    if (id === 'lungs') return r.pulse > 0 ? (you.breath < 100 ? 'Inhaling' : 'Breathing') : 'Held';
    if (id === 'gut') return 'By weapons';
    if (id === 'scab') { const n = getMaxScab(you); return `${n} layer${n === 1 ? '' : 's'}`; }
    if (id === 'legs') return `${Math.round(getDodge(you) * 100)}% dodge`;
    return r.pulse > 0 ? 'Healing' : 'Off';
  };

  const spare = getSparePulse(you);
  const feedGain = getFeedBlood(you);
  const rotStarvePct = getRotStarvesAt(you);
  const compactCrew = you.def.crew.length > 4;
  const fedCount = you.weapons.filter((w) => w.fed).length;
  const readyCount = you.weapons.filter((w) => w.fed && isCharged(w)).length;
  const foeScabMax = getMaxScab(foe);
  const totalTime = Math.floor(runStats.time + s.time);
  const totalLanded = runStats.landed + s.stats.landed;
  const totalLoosed = runStats.loosed + s.stats.loosed;
  const totalTaken = runStats.taken + s.stats.taken;
  const totalCrewLost = runStats.crewLost + s.stats.crewLost;
  const fightSecs = Math.floor(s.time);
  const showModal = phase !== 'fight' || fightOver;

  return (
    <div className="absolute inset-0 bg-[#0c0908] text-[#eadfc8] select-none overflow-hidden" style={{ fontFamily: 'system-ui, "Segoe UI", sans-serif' }}>
      {/* Top status bar */}
      <div className="absolute inset-x-0 top-0 h-[46px] flex items-center gap-2 px-3 bg-gradient-to-b from-[#241612] to-[#130b09] border-b border-[#6e4a30]">
        <div className="flex items-center gap-1.5 w-[420px] shrink-0">
          <Bar value={you.blood} max={you.maxBlood} colour="#b82920" label={you.name} />
          <div className="w-[144px] shrink-0 flex">
            <Bar
              value={you.breath}
              max={100}
              colour={you.breath < BREATH_CHOKE ? '#b82920' : you.breath < rotStarvePct ? '#a85f24' : '#3a7c91'}
              label="Breath"
              marks={[
                { pct: BREATH_CHOKE, colour: '#ff5244', title: `Crew choke below ${BREATH_CHOKE}%` },
                { pct: rotStarvePct, colour: '#b8e848', title: `Rot starves below ${rotStarvePct}%` },
              ]}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          disabled={phase !== 'fight' || Boolean(s.outcome)}
          className={`${BTN} h-7 w-[124px] shrink-0 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.08em] ${paused ? 'bg-[#ebc25b] text-[#151210] border-[#fff2b8]' : 'bg-[#1a100d] border-[#6e4a30] text-[#eadfc8] hover:border-[#d6a458]'}`}
        >
          {paused ? 'Paused · Space' : 'Pause · Space'}
        </button>

        <div className="flex-1 min-w-0 flex items-center justify-center gap-1.5 overflow-hidden">
          {alerts.map((a, i) => (
            <span key={i} className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-1.5 py-0.5 text-[11px] font-extrabold tracking-[0.05em] border ${a.cls}`}>
              <PixelImg cv={getUiIcon(a.icon)} w={14} h={14} />
              {a.text}
            </span>
          ))}
        </div>

        <div className="flex w-[330px] shrink-0">
          <Bar
            value={foe.blood}
            max={foe.maxBlood}
            colour="#a6241d"
            label={`${stage + 1}/${FOE_ROSTER.length} · ${foe.name}`}
            sub={foeScabMax > 0 ? `· ${foe.scab}/${foeScabMax} scab` : `· ${Math.round(getDodge(foe) * 100)}% dodge`}
          />
        </div>

        <button type="button" onClick={() => (leaveAsk || phase === 'brief' || s.outcome ? onExit() : setLeaveAsk(true))} onBlur={() => setLeaveAsk(false)} className={`${BTN} h-7 w-[90px] shrink-0 whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.08em] bg-[#1a100d] border-[#6e4a30] hover:border-[#d6a458]`}>
          {leaveAsk ? 'Really?' : 'Leave'}
        </button>
      </div>

      {/* Native 2x Pixel Battlefield */}
      <div className="absolute inset-x-0 top-[46px]" style={{ height: FIELD_H }}>
        <canvas ref={canvasRef} className="absolute inset-0" style={{ width: FIELD_W, height: FIELD_H }} />
        {rooms('you', you)}
        {rooms('foe', foe)}
      </div>

      {/* Telemetry & Combat Log Ribbon */}
      <div className="absolute inset-x-0 top-[472px] h-[30px] px-3.5 flex items-center justify-between gap-6 bg-gradient-to-r from-[#110a08] via-[#1c120e] to-[#110a08] border-y border-[#6e4a30] text-[12.5px]">
        <div className="min-w-0 truncate">{hint}</div>
        <div className="shrink-0 text-right font-medium" aria-live="polite">
          {s.log.slice(-1).map((l) => <span key={l.id} className={l.tone === 'good' ? 'text-[#9be894]' : l.tone === 'bad' ? 'text-[#ff9c8a]' : 'text-[#cdbfa6]'}>{l.text}</span>)}
        </div>
      </div>

      {/* Brass-and-Timber Howdah Instrument Desk */}
      <div className="absolute inset-x-0 bottom-0 top-[502px] p-1.5 grid grid-cols-[412px_336px_1fr] gap-1.5 bg-[#0c0908]">
        {/* Crew Portrait Strip */}
        <InstrumentDesk>
          <div className="flex justify-between items-baseline mb-1 border-b border-[#4a3123] pb-1">
            <span className={`${HEAD} text-[11.5px] text-[#ebc25b]`}>Crew</span>
            {(you.def.grafts?.length ?? 0) > 0 && (
              <span className="text-[11px] text-[#c7b396] truncate max-w-[300px]" title={you.def.grafts!.map((id) => GRAFTS[id as GraftId]?.name ?? id).join(', ')}>
                {you.def.grafts!.length} graft{you.def.grafts!.length === 1 ? '' : 's'}: {you.def.grafts!.map((id) => GRAFTS[id as GraftId]?.name ?? id).join(', ')}
              </span>
            )}
          </div>
          <div className={compactCrew ? 'space-y-[3px]' : 'space-y-1'}>
            {you.def.crew.map((def, id) => {
              const c = you.crew.find((k) => k.id === id);
              const rowH = compactCrew ? 'h-[31px]' : 'h-[38px]';
              if (!c) return <div key={id} className={`${rowH} px-2 flex items-center text-[11.5px] text-[#736458] border border-transparent italic`}>{def.name} is gone</div>;
              const on = selected === id;
              const low = c.hp <= 40;
              const badge = taskBadge(c);
              const hpPct = Math.max(0, Math.min(1, c.hp / CREW_HP));
              const hpCol = c.hp > 50 ? '#9be894' : c.hp > 25 ? '#ebc25b' : '#e3493b';
              return (
                <div key={id} className={`${rowH} flex border ${on ? 'border-[#fff2b8] bg-[#382219]' : low ? 'border-[#a82b24] bg-[#24100e]' : 'border-[#452e22] bg-[#120b09]/95 hover:border-[#ba8332]'}`}>
                  <button type="button" onClick={() => pickCrew(id)} className={`${BTN} border-0 flex-1 min-w-0 flex items-center gap-2 px-1.5 text-left`}>
                    {/* Framed Pixel Pilgrim Portrait + Keycap Corner Pip */}
                    <span className={`relative shrink-0 flex items-center justify-center bg-[#0c0908] border border-[#5c3e2b] ${compactCrew ? 'w-7 h-[25px]' : 'w-8 h-[30px]'}`}>
                      <PixelImg cv={getCrewSprite(c.trade, 0, 'you')} w={compactCrew ? 20 : 24} h={compactCrew ? 22 : 27} />
                      <span className="absolute -top-0.5 -left-0.5 px-1 text-[9px] font-black leading-[11px] text-[#151210]" style={{ background: TRADES[c.trade].colour }}>{id + 1}</span>
                    </span>

                    {/* Vertical Blood Vial */}
                    <span className={`relative w-[6px] ${compactCrew ? 'h-[23px]' : 'h-[28px]'} shrink-0 bg-[#090605] border border-[#4f3628] overflow-hidden`}>
                      <span className="absolute inset-x-0 bottom-0" style={{ height: `${Math.round(hpPct * 100)}%`, background: hpCol }} />
                    </span>

                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="flex justify-between items-center gap-1.5 text-[12px]">
                        <span className="truncate">
                          <b className="text-[#faf2dc]">{c.name}</b>{' '}
                          <span className="text-[#b8a58c] text-[10.5px]">{TRADES[c.trade].name}</span>
                        </span>
                        <span className="flex items-center gap-1 shrink-0">
                          <span className={`px-1.5 py-[1px] text-[9px] font-extrabold tracking-[0.05em] border ${badge.cls}`}>{badge.text}</span>
                          <span className={`tabular-nums text-[11px] w-[24px] text-right ${low ? 'text-[#ff8a7a] font-bold' : 'text-[#e3d5b5]'}`}>{Math.ceil(c.hp)}</span>
                        </span>
                      </span>
                      {!compactCrew && (
                        <span className="block text-[10.5px] text-[#a89680] truncate">
                          in {ORGANS[c.room].name}{c.path.length ? ` → ${ORGANS[c.dest].name}` : ''}
                        </span>
                      )}
                    </span>
                  </button>

                  {/* Guarded Flip-Cover Feed Trigger */}
                  {on && (
                    <button
                      type="button"
                      onClick={() => askFeed(id)}
                      style={feedAsk === id ? undefined : { backgroundImage: 'repeating-linear-gradient(-45deg, #2b1210, #2b1210 5px, #1f0c0b 5px, #1f0c0b 10px)' }}
                      className={`${BTN} w-[98px] border-0 border-l text-[10px] font-extrabold uppercase tracking-[0.05em] leading-tight px-1.5 ${feedAsk === id ? 'bg-[#ad2b24] text-[#fff2b8] border-[#ff8a7a]' : 'text-[#ff9c8a] border-[#6e4a30] hover:text-[#fff2b8]'}`}
                    >
                      {feedAsk === id ? `Confirm +${feedGain}` : 'Feed Maw'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </InstrumentDesk>

        {/* Heart-Bellows Pulse Switchboard */}
        <InstrumentDesk>
          <div className="flex justify-between items-baseline mb-1 border-b border-[#4a3123] pb-1">
            <span className={`${HEAD} text-[11.5px] text-[#ebc25b]`}>Pulse Board</span>
            <span className="text-[11.5px] tabular-nums">
              <b className={spare > 0 ? 'text-[#ebc25b]' : 'text-[#cdbfa6]'}>{spare} spare</b> of {you.pulseMax}
              {!isCrewed(you, 'heart') && <span className="text-[#b8a58c]"> (open)</span>}
            </span>
          </div>
          <div className="space-y-[3px]">
            {PULSE_ROWS.map((id) => {
              const r = getRoom(you, id);
              const want = getWant(you, id);
              const no = id === 'gut' ? '' : getPulseRefusal(you, id);
              const hasTicks = you.ticks.some((t) => t.room === id);
              const hasCrisis = r.rot > 0 || r.wound > 0 || r.hp === 0 || hasTicks;
              const oState: OrganState = r.hp === 0 ? 'dead' : r.pulse > 0 ? 'pow' : 'dim';
              const crisisIcon: UiIconKind | null = hasTicks ? 'ticks' : r.rot > 0 ? 'rot' : r.wound > 0 ? 'bleed' : null;
              return (
                <div key={id} className={`h-[31px] flex items-center gap-1.5 px-1.5 border text-[12px] ${hasCrisis ? 'bg-[#2a120f] border-[#ad2b24]' : 'bg-[#120b09]/95 border-[#452e22]'}`} onPointerEnter={() => setHover({ side: 'you', room: id })} onPointerLeave={() => setHover(null)}>
                  <span className="w-[24px] h-[22px] shrink-0 flex items-center justify-center bg-[#0c0908] border border-[#4a3224]">
                    <PixelImg cv={getOrganSprite(id, oState, 0)} w={20} h={17} />
                  </span>
                  <b className={`w-[38px] text-[11.5px] truncate ${r.hp === 0 ? 'text-[#ff8a7a]' : 'text-[#efe1c6]'}`}>{ORGANS[id].name}</b>
                  {id === 'gut' ? <span className="w-[21px]" /> : (
                    <button type="button" aria-label={`Less pulse to the ${id}`} onClick={() => { changePulse(you, id, -1); refresh(); }} disabled={want <= 0} className={`${BTN} w-[21px] h-[21px] font-bold bg-[#2a1b15] border-[#6e4a30] hover:border-[#fff2b8] disabled:opacity-30 disabled:cursor-default`}>−</button>
                  )}
                  <span className="flex gap-[3px] w-[62px]">
                    {Array.from({ length: r.maxHp }, (_, i) => (
                      <span key={i} className="w-[10px] h-[16px] border" style={{ borderColor: i >= r.hp ? '#6e1c1a' : '#ba8332', background: i >= r.hp ? '#2a0b09' : i < r.pulse ? '#ebc25b' : i < want ? '#6e4a1f' : '#1b110e' }} />
                    ))}
                  </span>
                  {id === 'gut' ? <span className="w-[21px]" /> : (
                    <button type="button" aria-label={`More pulse to the ${id}`} aria-disabled={Boolean(no)} onClick={() => { refuse(changePulse(you, id, 1)); refresh(); }} className={`${BTN} w-[21px] h-[21px] font-bold bg-[#2a1b15] border-[#6e4a30] hover:border-[#fff2b8] ${no ? 'opacity-30' : ''}`}>+</button>
                  )}
                  <span className="flex-1 flex items-center justify-end gap-1 text-[11px] text-[#cdbfa6] truncate">
                    {crisisIcon && <PixelImg cv={getUiIcon(crisisIcon)} w={13} h={13} />}
                    <span className="truncate">{pulseNote(id)}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </InstrumentDesk>

        {/* Ordnance Rack with Glass Charge Tubes */}
        <InstrumentDesk className="flex flex-col">
          <div className="flex justify-between items-baseline mb-1 border-b border-[#4a3123] pb-1">
            <span className={`${HEAD} text-[11.5px] text-[#ebc25b]`}>Ordnance Rack</span>
            <span className={`text-[11.5px] tabular-nums ${isBlind(you) ? 'text-[#ff8a7a] font-semibold' : 'text-[#d8c9ae]'}`}>
              {isBlind(you) ? 'Blind: shots stray' : `${Math.round(getHitChance(you, foe) * 100)}% to hit`}
              {you.frenzy > 0 ? ` · Frenzy ${Math.ceil(you.frenzy)}s` : ''}
            </span>
          </div>
          <div className="space-y-1">
            {you.weapons.map((w, i) => {
              const def = WEAPONS[w.id];
              const ready = w.fed && isCharged(w);
              const barCol = weaponBarColour(w.id, ready);
              const chips = weaponChips(w.id);
              const shotCv = getShotSprite(shotKindFor(w.id));
              return (
                <div key={`${w.id}-${i}`} className={`h-[42px] flex border ${aiming === i ? 'border-[#fff2b8] bg-[#382219]' : ready ? 'border-[#ba8332] bg-[#21150f]' : 'border-[#452e22] bg-[#120b09]/95 hover:border-[#ba8332]'}`}>
                  <button type="button" onClick={() => pickWeapon(i)} title={def.blurb} className={`${BTN} border-0 flex-1 min-w-0 flex items-center gap-2 px-1.5 text-left ${w.fed ? '' : 'opacity-55'}`}>
                    {/* Brass Breech Socket with Pixel Projectile + Keycap */}
                    <span className="relative w-8 h-[32px] shrink-0 flex items-center justify-center bg-[#0c0908] border border-[#5c3e2b]">
                      <PixelImg cv={shotCv} w={Math.min(24, shotCv.width * 2)} h={Math.min(20, shotCv.height * 2)} />
                      <span className="absolute -top-0.5 -left-0.5 px-1 text-[9px] font-black leading-[11px] text-[#151210]" style={{ background: barCol }}>{SLOT_KEYS[i]}</span>
                    </span>

                    <span className="min-w-0 flex-1 leading-none">
                      <span className="flex justify-between items-center gap-1.5 text-[12px]">
                        <span className="flex items-center gap-1.5 min-w-0">
                          <b className="truncate text-[#faf2dc]">{def.name}</b>
                          <span className="text-[#b8a58c] text-[10.5px] shrink-0">{def.pulse}p</span>
                          <span className="hidden sm:flex items-center gap-1 overflow-hidden">
                            {chips.map((ch, ci) => (
                              <span key={ci} className={`px-1 py-[1px] text-[9px] font-bold tracking-[0.04em] border whitespace-nowrap ${ch.cls}`}>{ch.text}</span>
                            ))}
                          </span>
                        </span>
                        <span className={`shrink-0 text-[11px] ${ready ? 'text-[#fff2b8] font-bold' : w.target ? 'text-[#e3d5b5]' : 'text-[#ff8a7a]'}`}>
                          {!w.on ? 'Off' : !w.fed ? 'No pulse' : !w.target ? 'Pick target' : `${ready ? 'READY' : 'At'}: ${ORGANS[w.target].name}`}
                        </span>
                      </span>
                      {/* Glass-tube Charge Gauge */}
                      <span className="relative block h-[7px] bg-[#080504] border border-[#4a3326] mt-1.5 overflow-hidden">
                        <span className="block h-full origin-left" style={{ transform: `scaleX(${w.charge / def.charge})`, background: `linear-gradient(180deg, ${barCol} 0%, rgba(0,0,0,0.35) 140%)` }} />
                        <span className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-white/25" />
                        <span className="pointer-events-none absolute inset-y-0 left-1/4 w-[1px] bg-black/55" />
                        <span className="pointer-events-none absolute inset-y-0 left-1/2 w-[1px] bg-black/55" />
                        <span className="pointer-events-none absolute inset-y-0 left-3/4 w-[1px] bg-black/55" />
                      </span>
                    </span>
                  </button>
                  <button type="button" aria-label={`${def.name} ${w.on ? 'off' : 'on'}`} aria-disabled={Boolean(getWeaponRefusal(you, i))} onClick={() => { const no = toggleWeapon(you, i); if (!refuse(no) && !you.weapons[i].on && aiming === i) setAiming(null); refresh(); }} className={`${BTN} w-[46px] border-0 border-l border-[#523728] text-[11px] font-bold bg-[#211510] hover:bg-[#38231a]`}>
                    {w.on ? 'Off' : 'On'}
                  </button>
                </div>
              );
            })}
          </div>
          <button
            type="button"
            onClick={flipHold}
            aria-pressed={you.holdFire}
            className={`${BTN} mt-1 h-[27px] flex items-center justify-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.07em] ${you.holdFire ? (readyCount > 0 && readyCount === fedCount ? 'bg-[#ebc25b] text-[#151210] border-[#fff2b8]' : 'bg-[#ba8332] text-[#151210] border-[#ffe2a0]') : 'bg-[#1a100d] border-[#6e4a30] text-[#e6d8be] hover:border-[#d6a458]'}`}
          >
            <span>{you.holdFire ? `Holding Volley (${readyCount}/${fedCount} Ready) · Press F to Loose` : 'Hold Fire — Sync Volley (F)'}</span>
          </button>
        </InstrumentDesk>
      </div>

      {showModal && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/82 p-4">
          <div className="relative w-[720px] max-w-full bg-gradient-to-b from-[#231612] via-[#170f0c] to-[#100a08] border border-[#ba8332] shadow-[0_24px_60px_rgba(0,0,0,0.96),inset_0_1px_0_rgba(255,236,184,0.12)] p-6">
            <span className="pointer-events-none absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-[#ebc25b]/85" />
            <span className="pointer-events-none absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-[#ebc25b]/85" />
            <span className="pointer-events-none absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-[#ebc25b]/85" />
            <span className="pointer-events-none absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-[#ebc25b]/85" />

            {phase === 'brief' && (
              <>
                <div className="text-[11px] uppercase tracking-[0.22em] text-[#ba8332] mb-0.5">Illuminated Ash-Crossing · Six Beasts</div>
                <h1 className={`${HEAD} text-[32px] text-[#fff2b8] mb-1`}>Howdah</h1>
                <p className="text-[14.5px] leading-relaxed text-[#d8c9ae] mb-4">You live inside {you.name} and drive her across the ash. Six beasts stand between you and the far rim. Butcher each, stitch one of its organs into your hull, and endure what it costs.</p>
                <ul className="text-[13.5px] leading-relaxed space-y-1.5 mb-5">
                  <li><b className="text-[#ebc25b]">Shoot:</b> pick a weapon (Q, W, E), then click a chamber on {foe.name}. Radial rings on the target track charge.</li>
                  <li><b className="text-[#ebc25b]">Crew:</b> pick someone (1 to 5), then click a chamber inside {you.name}. They fight, burn, staunch, mend and work automatically.</li>
                  <li><b className="text-[#ebc25b]">Read Threats:</b> plaques above {foe.name} count down its weapons; warning arcs mark which of your organs is about to be hit—unless your Eye is blinded.</li>
                  <li><b className="text-[#ebc25b]">Pause:</b> Space, at any time. All orders work while paused, and every chamber label reveals itself.</li>
                </ul>
                <p className="text-[13.5px] text-[#cdbfa6] mb-5">Bone scab plates stop one shot per layer. Hold fire (F) to loose every weapon together and crack through.</p>
                <div className="flex gap-3">
                  <button type="button" onClick={begin} className={`${BTN} flex-1 h-11 text-[15px] font-bold bg-[#8f1d16] border-[#ff8a7a] hover:bg-[#ad2b24] text-white`}>Begin (Fight 1 of {FOE_ROSTER.length})</button>
                  <button type="button" onClick={onExit} className={`${BTN} w-[150px] h-11 text-[15px] bg-black/40 border-[#6e4a30] hover:border-[#ebc25b]`}>Leave</button>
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
                  <button type="button" onClick={restartRun} className={`${BTN} flex-1 h-11 text-[15px] font-bold bg-[#8f1d16] border-[#ff8a7a] hover:bg-[#ad2b24] text-white`}>New run</button>
                  <button type="button" onClick={onExit} className={`${BTN} w-[150px] h-11 text-[15px] bg-black/40 border-[#6e4a30] hover:border-[#ebc25b]`}>Leave</button>
                </div>
              </>
            )}

            {phase === 'graft' && (
              <>
                <div className="text-[11px] uppercase tracking-[0.22em] text-[#ba8332] mb-0.5">Field Surgery · Organ Harvest</div>
                <h1 className={`${HEAD} text-[26px] text-[#fff2b8] mb-1`}>Harvest from {foe.name}</h1>
                <p className="text-[13.5px] text-[#d8c9ae] mb-3">Cut one organ while it is still warm and stitch it into {runBeast.name}. Every graft alters her body and extracts a price.</p>
                <BeastStrip b={runBeast} />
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
                  <button type="button" onClick={() => enterEvent(runBeast)} className={`${BTN} w-full h-10 text-[14px] font-bold bg-[#8f1d16] border-[#ff8a7a] text-white`}>Nothing left to graft — move on</button>
                )}
              </>
            )}

            {phase === 'event' && roadEvent && (
              <>
                <div className="text-[11px] uppercase tracking-[0.22em] text-[#ba8332] mb-0.5">On the Ash · Before Fight {stage + 2} of {FOE_ROSTER.length}</div>
                <h1 className={`${HEAD} text-[26px] text-[#fff2b8] mb-2`}>{roadEvent.title}</h1>
                <p className="text-[14px] leading-relaxed text-[#d8c9ae] mb-3 bg-[#0c0807]/70 border-l-2 border-[#ba8332] pl-3 py-1.5">{roadEvent.body}</p>
                <BeastStrip b={runBeast} />
                <div className="space-y-2">
                  {roadEvent.choices.map((ch, idx) => {
                    const no = ch.disabled?.(runBeast) ?? '';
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

            {phase === 'event_result' && roadEvent && (
              <>
                <div className="text-[11px] uppercase tracking-[0.22em] text-[#ba8332] mb-0.5">{roadEvent.title}</div>
                <h1 className={`${HEAD} text-[24px] text-[#fff2b8] mb-2`}>Ahead: {FOE_ROSTER[stage + 1].name}</h1>
                <p className="text-[15px] leading-relaxed text-[#d8c9ae] mb-3 bg-[#0c0807]/70 border-l-2 border-[#ba8332] pl-3 py-2">{eventOutcome}</p>
                <BeastStrip b={runBeast} />
                <button type="button" onClick={() => launchFight(runBeast, stage + 1)} className={`${BTN} w-full h-11 text-[15px] font-bold bg-[#8f1d16] border-[#ff8a7a] hover:bg-[#ad2b24] text-white`}>
                  Meet {FOE_ROSTER[stage + 1].name} (Fight {stage + 2} of {FOE_ROSTER.length})
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
