import React, { useCallback, useEffect, useRef, useState } from 'react';
import { playSound } from '../audio/ChiptuneAudio';
import type { SoundEffectType } from '../audio/ChiptuneAudio';
import { BREATH_CHOKE, CREW_HP, FOE_ROSTER, ORGANS, TRADES, WEAPONS, YOUR_BEAST } from '../utils/howdah/howdahDefs';
import type { BeastDef, OrganId, PulseOrgan, Side } from '../utils/howdah/howdahDefs';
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

const CUE_SOUNDS: Record<SoundCue, SoundEffectType> = {
  shoot: 'bone', hit: 'hit', heavy: 'heavy_hit', scab: 'armor', miss: 'flip', ticks: 'needle_stitch',
  feed: 'cauldron_devour', dead: 'sacrifice', mended: 'play',
};
const PULSE_ROWS: PulseOrgan[] = ['lungs', 'gut', 'scab', 'legs', 'crop'];
const SLOT_KEYS = ['Q', 'W', 'E'];
const HEAD = "font-['Cinzel',_serif] font-bold uppercase tracking-[0.12em]";
const PANEL = 'bg-[#1b1210] border border-[#4a3228] px-3 py-2';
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

const carryBeast = (b: Beast): BeastDef => {
  const next = cloneBeastDef(b.def);
  next.startBlood = Math.max(1, Math.min(b.maxBlood, Math.ceil(b.blood)));
  next.crew = b.crew.map((c) => ({ name: c.name, trade: c.trade, hp: Math.max(1, Math.min(CREW_HP, Math.ceil(c.hp))) }));
  next.crewStart = b.crew.map((c) => c.room);
  next.weaponsOn = b.weapons.map((w) => w.on);
  next.want = { ...b.want };
  return next;
};

const describeTask = (b: Beast, c: Crew): string => {
  const at = ORGANS[c.room].name.toLowerCase();
  switch (c.task) {
    case 'fated': return 'Walking to the maw';
    case 'walk': return `Going to the ${ORGANS[c.dest].name.toLowerCase()}`;
    case 'fight': return `Fighting ticks in the ${at}`;
    case 'burn': return `Burning rot out of the ${at}`;
    case 'staunch': return `Staunching the ${at}`;
    case 'mend': return `Mending the ${at}`;
    case 'heal': return 'Healing in the crop';
    case 'crew': return `Working the ${at}`;
    default: return b.rooms.length ? `Waiting in the ${at}` : '';
  }
};

const Bar = ({ value, max, colour, label }: { value: number; max: number; colour: string; label: string }) => (
  <div className="relative h-5 flex-1 bg-black/60 border border-[#4a3228]" role="meter" aria-label={label} aria-valuenow={Math.ceil(value)} aria-valuemax={max}>
    <div className="absolute inset-0 origin-left" style={{ background: colour, transform: `scaleX(${Math.max(0, value / max)})` }} />
    <div className="absolute inset-0 flex items-center justify-between px-2 text-[12px] font-semibold text-white [text-shadow:0_1px_2px_#000]">
      <span>{label}</span><span className="tabular-nums">{Math.ceil(value)}/{max}</span>
    </div>
  </div>
);

const BeastStrip = ({ b }: { b: BeastDef }) => {
  const blood = b.startBlood ?? b.blood;
  const grafts = (b.grafts ?? []).map((id) => GRAFTS[id as GraftId]?.name ?? id);
  return (
    <div className="mb-4 px-3 py-2 bg-black/40 border border-[#3a2820] text-[12px] text-[#cdbfa6] space-y-1">
      <div className="flex flex-wrap gap-x-4 gap-y-0.5 tabular-nums">
        <span><b className="text-[#ff8d7d]">Blood:</b> {blood}/{b.blood}</span>
        <span><b className="text-[#ffe2a0]">Crew:</b> {b.crew.map((c) => `${c.name} (${c.hp ?? CREW_HP})`).join(', ')}</span>
      </div>
      {grafts.length > 0 && (
        <div><b className="text-[#e6bd8a]">Grafts:</b> {grafts.join(', ')}</div>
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
  // The fight is changed in place; this asks React to read it again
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

  // --- The clock and the picture ---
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
    // The stage is rescaled by its own resize listener, so measure once that has been drawn
    const onResize = () => window.requestAnimationFrame(fit);
    window.addEventListener('resize', onResize);
    let raf = 0, last = performance.now(), owed = 0, hudAt = 0, wasOver = false;
    const frame = (now: number) => {
      raf = window.requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const f = fight.current, ui = live.current;
      if (paintedFight !== f) {
        bodies = { you: paintBody(f.you, currentScale), foe: paintBody(f.foe, currentScale) };
        paintedFight = f;
        wasOver = false;
      }
      if (ui.phase === 'fight' && !ui.paused) {
        owed += dt;
        while (owed >= FIXED_DT) { stepFight(f, FIXED_DT); owed -= FIXED_DT; }
      }
      if (f.cues.length) {
        for (const cue of new Set(f.cues)) playSound(CUE_SOUNDS[cue]);
        f.cues = [];
      }
      if (f.outcome && !wasOver) playSound(f.outcome === 'won' ? 'victory' : 'defeat');
      wasOver = Boolean(f.outcome);
      drawFight(g, f, { now: now / 1000, still: still || ui.paused || ui.phase !== 'fight', selected: ui.selected, aiming: ui.aiming, hover: ui.hover, backdrop, bodies });
      if (now - hudAt > 100) { hudAt = now; refresh(); }
    };
    raf = window.requestAnimationFrame(frame);
    return () => { window.cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); };
  }, [refresh]);

  // Looking away holds the fight
  useEffect(() => {
    const hold = () => { if (document.hidden || !document.hasFocus()) setPaused(true); };
    window.addEventListener('blur', hold);
    document.addEventListener('visibilitychange', hold);
    return () => { window.removeEventListener('blur', hold); document.removeEventListener('visibilitychange', hold); };
  }, []);

  // --- Orders & Run Flow ---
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
    const hit = you.crew.find((c) => c.room === id && Math.hypot((c.x - r.x) * CELL - at.x, (c.y - r.y) * CELL - at.y) < 17);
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
        // Tab and Enter belong to the card's own buttons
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

  // Whoever was picked may have died
  const chosen = you.crew.find((c) => c.id === selected);
  useEffect(() => { if (selected !== null && !chosen) setSelected(null); }, [selected, chosen]);

  // --- The line under the field: what the pointer is on, or what to do next ---
  const hint = (() => {
    if (notice && performance.now() < notice.until) return <span className="text-[#ffb199]">{notice.text}</span>;
    if (hover) {
      const b = hover.side === 'you' ? you : foe;
      const r = getRoom(b, hover.room);
      const hidden = hover.side === 'foe' && isBlind(you);
      return <><b className="text-[#ffe2a0]">{ORGANS[r.id].name}{r.maxHp > 0 && !hidden ? ` ${r.hp}/${r.maxHp}` : ''}</b> {ORGANS[r.id].does}</>;
    }
    if (aiming !== null) return <span className="text-[#ffe2a0]">Click a part of {foe.name} for the {WEAPONS[you.weapons[aiming].id].name}. It keeps firing there until you change it.</span>;
    if (chosen) return <span className="text-[#ffe2a0]">Click a part of {you.name} to send {chosen.name}. {TRADES[chosen.trade].does || 'General hand.'}</span>;
    if (paused) return 'Paused. You can still give every order.';
    if (isBlind(you)) return <span className="text-[#ffb199]">Your eye is ruined: most shots stray, and you cannot see inside {foe.name}.</span>;
    if (you.breath < BREATH_CHOKE) return <span className="text-[#ffb199]">Your crew are choking. Mend the lungs or give them pulse.</span>;
    if (!you.weapons.some((w) => w.target)) return 'Press Q or click a weapon, then click a part of the other beast.';
    return 'Point at any part of either beast to see what it does.';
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
    if (id === 'lungs') return r.pulse > 0 ? (you.breath < 100 ? 'Breathing in' : 'Breathing') : 'Holding breath';
    if (id === 'gut') return 'Set by weapons';
    if (id === 'scab') { const n = getMaxScab(you); return `${n} layer${n === 1 ? '' : 's'}`; }
    if (id === 'legs') return `${Math.round(getDodge(you) * 100)}% dodge`;
    return r.pulse > 0 ? 'Healing' : 'Off';
  };

  const spare = getSparePulse(you);
  const feedGain = getFeedBlood(you);
  const compactCrew = you.def.crew.length > 4;
  const totalTime = Math.floor(runStats.time + s.time);
  const totalLanded = runStats.landed + s.stats.landed;
  const totalLoosed = runStats.loosed + s.stats.loosed;
  const totalTaken = runStats.taken + s.stats.taken;
  const totalCrewLost = runStats.crewLost + s.stats.crewLost;
  const fightSecs = Math.floor(s.time);
  const showModal = phase !== 'fight' || fightOver;

  return (
    <div className="absolute inset-0 bg-[#120d0b] text-[#eadfc8] select-none overflow-hidden" style={{ fontFamily: 'system-ui, "Segoe UI", sans-serif' }}>
      {/* Blood and breath */}
      <div className="absolute inset-x-0 top-0 h-[44px] flex items-center gap-3 px-4 bg-[#1b1210] border-b border-[#4a3228]">
        <div className="flex items-center gap-2 w-[500px]">
          <Bar value={you.blood} max={you.maxBlood} colour="#b3261e" label={you.name} />
          <div className="w-[150px] flex"><Bar value={you.breath} max={100} colour={you.breath < getRotStarvesAt(you) ? '#9c5a2c' : '#3f7486'} label="Breath" /></div>
        </div>
        <button type="button" onClick={() => setPaused((p) => !p)} disabled={phase !== 'fight' || Boolean(s.outcome)} className={`${BTN} h-7 flex-1 text-[13px] font-semibold ${paused ? 'bg-[#e0a13a] text-[#1a0f0c] border-[#ffe2a0]' : 'bg-black/40 border-[#4a3228] hover:border-[#b98f55]'}`}>
          {paused ? 'Paused (Space to go on)' : 'Pause (Space)'}
        </button>
        <div className="flex w-[400px]"><Bar value={foe.blood} max={foe.maxBlood} colour="#b3261e" label={`${stage + 1}/${FOE_ROSTER.length} · ${foe.name}`} /></div>
        <button type="button" onClick={() => (leaveAsk || phase === 'brief' || s.outcome ? onExit() : setLeaveAsk(true))} onBlur={() => setLeaveAsk(false)} className={`${BTN} h-7 w-[104px] text-[13px] bg-black/40 border-[#4a3228] hover:border-[#b98f55]`}>
          {leaveAsk ? 'Really leave?' : 'Leave'}
        </button>
      </div>

      {/* The field */}
      <div className="absolute inset-x-0 top-[44px]" style={{ height: FIELD_H }}>
        <canvas ref={canvasRef} className="absolute inset-0" style={{ width: FIELD_W, height: FIELD_H }} />
        {rooms('you', you)}
        {rooms('foe', foe)}
      </div>

      <div className="absolute inset-x-0 top-[440px] h-[38px] px-4 flex items-center justify-between gap-6 bg-black/70 border-y border-[#4a3228] text-[14px]">
        <div className="min-w-0">{hint}</div>
        <div className="shrink-0 text-right" aria-live="polite">
          {s.log.slice(-1).map((l) => <span key={l.id} className={l.tone === 'good' ? 'text-[#a8d694]' : l.tone === 'bad' ? 'text-[#ff9c8a]' : 'text-[#cdbfa6]'}>{l.text}</span>)}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 top-[478px] p-2 grid grid-cols-[400px_340px_1fr] gap-2">
        {/* Crew */}
        <div className={PANEL}>
          <div className="flex justify-between items-baseline mb-1">
            <span className={`${HEAD} text-[13px] text-[#e6bd8a]`}>Crew</span>
            {(you.def.grafts?.length ?? 0) > 0 && (
              <span className="text-[11px] text-[#b8a88f] truncate max-w-[280px]" title={you.def.grafts!.map((id) => GRAFTS[id as GraftId]?.name ?? id).join(', ')}>
                {you.def.grafts!.length} graft{you.def.grafts!.length === 1 ? '' : 's'}: {you.def.grafts!.map((id) => GRAFTS[id as GraftId]?.name ?? id).join(', ')}
              </span>
            )}
          </div>
          <div className={compactCrew ? 'space-y-0.5' : 'space-y-1'}>
            {you.def.crew.map((def, id) => {
              const c = you.crew.find((k) => k.id === id);
              const rowH = compactCrew ? 'h-[35px]' : 'h-[43px]';
              if (!c) return <div key={id} className={`${rowH} px-2 flex items-center text-[12px] text-[#8a7a6a] border border-transparent`}>{def.name} is gone</div>;
              const on = selected === id;
              return (
                <div key={id} className={`${rowH} flex border ${on ? 'border-[#ffe2a0] bg-[#3a251d]' : 'border-[#3a2820] bg-black/30 hover:border-[#b98f55]'}`}>
                  <button type="button" onClick={() => pickCrew(id)} className={`${BTN} border-0 flex-1 min-w-0 flex items-center gap-2 px-2 text-left`}>
                    <span className={`${compactCrew ? 'w-5 h-5 text-[12px]' : 'w-6 h-6 text-[13px]'} shrink-0 rounded-full flex items-center justify-center font-bold text-[#1a0f0c]`} style={{ background: TRADES[c.trade].colour }}>{id + 1}</span>
                    <span className={`min-w-0 flex-1 ${compactCrew ? 'leading-[13px]' : 'leading-[15px]'}`}>
                      <span className={`flex justify-between ${compactCrew ? 'text-[12px]' : 'text-[13px]'}`}><span><b>{c.name}</b> <span className="text-[#b8a88f]">{TRADES[c.trade].name}</span></span><span className="tabular-nums">{Math.ceil(c.hp)}</span></span>
                      <span className="block h-1 bg-black/70 my-0.5"><span className="block h-full origin-left" style={{ transform: `scaleX(${c.hp / CREW_HP})`, background: c.hp > 50 ? '#8fd07c' : c.hp > 25 ? '#f0b347' : '#ff5a48' }} /></span>
                      <span className={`block ${compactCrew ? 'text-[11px]' : 'text-[12px]'} text-[#cdbfa6] truncate`}>{describeTask(you, c)}</span>
                    </span>
                  </button>
                  {on && (
                    <button type="button" onClick={() => askFeed(id)} className={`${BTN} w-[104px] border-0 border-l text-[11px] leading-tight px-1 ${feedAsk === id ? 'bg-[#8f1d16] text-white border-[#ff5a48]' : 'bg-[#2a1210] text-[#ff9c8a] border-[#4a3228] hover:bg-[#451914]'}`}>
                      {feedAsk === id ? `Feed ${c.name}? +${feedGain} blood` : 'Feed to the beast'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Pulse */}
        <div className={PANEL}>
          <div className="flex justify-between items-baseline mb-1">
            <span className={`${HEAD} text-[13px] text-[#e6bd8a]`}>Pulse</span>
            <span className="text-[13px] tabular-nums"><b className={spare > 0 ? 'text-[#f0b347]' : ''}>{spare} spare</b> of {you.pulseMax}{isCrewed(you, 'heart') ? '' : ' (heart uncrewed)'}</span>
          </div>
          <div className="space-y-1">
            {PULSE_ROWS.map((id) => {
              const r = getRoom(you, id);
              const want = getWant(you, id);
              const no = id === 'gut' ? '' : getPulseRefusal(you, id);
              return (
                <div key={id} className="h-[34px] flex items-center gap-2 px-2 bg-black/30 border border-[#3a2820] text-[13px]" onPointerEnter={() => setHover({ side: 'you', room: id })} onPointerLeave={() => setHover(null)}>
                  <b className="w-[44px]">{ORGANS[id].name}</b>
                  {id === 'gut' ? <span className="w-6" /> : (
                    <button type="button" aria-label={`Less pulse to the ${id}`} onClick={() => { changePulse(you, id, -1); refresh(); }} disabled={want <= 0} className={`${BTN} w-6 h-6 bg-[#2f1f19] border-[#5f4334] hover:border-[#ffe2a0] disabled:opacity-35 disabled:cursor-default`}>−</button>
                  )}
                  <span className="flex gap-1 w-[70px]">
                    {Array.from({ length: r.maxHp }, (_, i) => (
                      <span key={i} className="w-[10px] h-[18px] border" style={{ borderColor: i >= r.hp ? '#5a1a14' : '#a88a62', background: i >= r.hp ? '#2b0f0c' : i < r.pulse ? '#f0b347' : i < want ? '#6b4a20' : 'transparent' }} />
                    ))}
                  </span>
                  {id === 'gut' ? <span className="w-6" /> : (
                    <button type="button" aria-label={`More pulse to the ${id}`} aria-disabled={Boolean(no)} onClick={() => { refuse(changePulse(you, id, 1)); refresh(); }} className={`${BTN} w-6 h-6 bg-[#2f1f19] border-[#5f4334] hover:border-[#ffe2a0] ${no ? 'opacity-35' : ''}`}>+</button>
                  )}
                  <span className="flex-1 text-right text-[12px] text-[#cdbfa6]">{pulseNote(id)}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Weapons */}
        <div className={`${PANEL} flex flex-col`}>
          <div className="flex justify-between items-baseline mb-1">
            <span className={`${HEAD} text-[13px] text-[#e6bd8a]`}>Weapons</span>
            <span className={`text-[13px] tabular-nums ${isBlind(you) ? 'text-[#ffb199]' : ''}`}>{isBlind(you) ? 'Blind: most shots stray' : `${Math.round(getHitChance(you, foe) * 100)}% to hit`}{you.frenzy > 0 ? `, frenzy ${Math.ceil(you.frenzy)}s` : ''}</span>
          </div>
          <div className="space-y-1">
            {you.weapons.map((w, i) => {
              const def = WEAPONS[w.id];
              const ready = isCharged(w);
              return (
                <div key={`${w.id}-${i}`} className={`h-[48px] flex border ${aiming === i ? 'border-[#ffe2a0] bg-[#3a251d]' : 'border-[#3a2820] bg-black/30 hover:border-[#b98f55]'}`}>
                  <button type="button" onClick={() => pickWeapon(i)} title={def.blurb} className={`${BTN} border-0 flex-1 min-w-0 flex items-center gap-2 px-2 text-left ${w.fed ? '' : 'opacity-60'}`}>
                    <span className="w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-[13px] font-bold text-[#1a0f0c] bg-[#ffe2a0]">{SLOT_KEYS[i]}</span>
                    <span className="min-w-0 flex-1 leading-[15px]">
                      <span className="flex justify-between text-[13px]">
                        <span><b>{def.name}</b> <span className="text-[#b8a88f]">{def.pulse} pulse</span></span>
                        <span className={w.target ? '' : 'text-[#ffb199]'}>{!w.on ? 'Off' : !w.fed ? 'No pulse' : !w.target ? 'No target' : `${ready ? 'Ready' : 'At'}: ${ORGANS[w.target].name}`}</span>
                      </span>
                      <span className="block h-1.5 bg-black/70 my-0.5"><span className="block h-full origin-left" style={{ transform: `scaleX(${w.charge / def.charge})`, background: ready ? '#ffe2a0' : '#b06a2c' }} /></span>
                      <span className="block text-[12px] text-[#cdbfa6] truncate">{def.blurb}</span>
                    </span>
                  </button>
                  <button type="button" aria-label={`${def.name} ${w.on ? 'off' : 'on'}`} aria-disabled={Boolean(getWeaponRefusal(you, i))} onClick={() => { const no = toggleWeapon(you, i); if (!refuse(no) && !you.weapons[i].on && aiming === i) setAiming(null); refresh(); }} className={`${BTN} w-[52px] border-0 border-l border-[#4a3228] text-[12px] bg-[#2a1c17] hover:bg-[#3f2a21]`}>
                    {w.on ? 'Turn off' : 'Turn on'}
                  </button>
                </div>
              );
            })}
          </div>
          <button type="button" onClick={flipHold} aria-pressed={you.holdFire} className={`${BTN} mt-1 h-[32px] text-[13px] font-semibold ${you.holdFire ? 'bg-[#e0a13a] text-[#1a0f0c] border-[#ffe2a0]' : 'bg-black/40 border-[#4a3228] hover:border-[#b98f55]'}`}>
            {you.holdFire ? 'Holding fire. Press F to loose everything ready' : 'Hold fire, to loose weapons together (F)'}
          </button>
        </div>
      </div>

      {showModal && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 p-4">
          <div className="w-[700px] max-w-full bg-[#1b1210] border border-[#b98f55] p-6">
            {phase === 'brief' && (
              <>
                <h1 className={`${HEAD} text-[32px] text-[#ffe2a0] mb-1`}>Howdah</h1>
                <p className="text-[15px] leading-relaxed text-[#d8c9ae] mb-4">You live inside {you.name} and drive it across the ash. Six beasts stand between you and the far rim. Kill each, stitch one of its organs into your hull, and live with what it costs.</p>
                <ul className="text-[14px] leading-relaxed space-y-1.5 mb-5">
                  <li><b className="text-[#ffe2a0]">Shoot:</b> pick a weapon (Q, W, E), then click a part of {foe.name}.</li>
                  <li><b className="text-[#ffe2a0]">Crew:</b> pick someone (1 to 5), then click a part of {you.name}. They fight, burn, staunch, mend and work it by themselves.</li>
                  <li><b className="text-[#ffe2a0]">Pulse:</b> there is not enough for every organ. Move it to where it is needed.</li>
                  <li><b className="text-[#ffe2a0]">Pause:</b> Space, at any time. Orders still work while paused.</li>
                </ul>
                <p className="text-[14px] text-[#cdbfa6] mb-5">Its scab stops one shot for each layer. Hold your fire (F), then loose everything at once to break through.</p>
                <div className="flex gap-3">
                  <button type="button" onClick={begin} className={`${BTN} flex-1 h-11 text-[15px] font-bold bg-[#8f1d16] border-[#ff8d7d] hover:bg-[#b3261e] text-white`}>Begin (Fight 1 of {FOE_ROSTER.length})</button>
                  <button type="button" onClick={onExit} className={`${BTN} w-[150px] h-11 text-[15px] bg-black/40 border-[#5f4334] hover:border-[#b98f55]`}>Leave</button>
                </div>
              </>
            )}

            {fightOver && s.outcome === 'won' && !isFinalStage && (
              <>
                <h1 className={`${HEAD} text-[30px] mb-1 text-[#ffe2a0]`}>{foe.name} is down</h1>
                <p className="text-[15px] text-[#d8c9ae] mb-4">{s.ending} Fight {stage + 1} of {FOE_ROSTER.length} cleared.</p>
                <dl className="grid grid-cols-2 gap-y-1 text-[14px] mb-5 tabular-nums">
                  <dt className="text-[#b8a88f]">Fight time</dt><dd>{Math.floor(fightSecs / 60)}:{String(fightSecs % 60).padStart(2, '0')}</dd>
                  <dt className="text-[#b8a88f]">Your shots that hit</dt><dd>{s.stats.landed} of {s.stats.loosed}</dd>
                  <dt className="text-[#b8a88f]">Blood remaining</dt><dd>{Math.ceil(you.blood)} / {you.maxBlood}</dd>
                  <dt className="text-[#b8a88f]">Crew lost</dt><dd>{s.stats.crewLost}</dd>
                </dl>
                <div className="flex gap-3">
                  <button type="button" onClick={openHarvest} className={`${BTN} flex-1 h-11 text-[15px] font-bold bg-[#8f1d16] border-[#ff8d7d] hover:bg-[#b3261e] text-white`}>Harvest an organ</button>
                  <button type="button" onClick={onExit} className={`${BTN} w-[150px] h-11 text-[15px] bg-black/40 border-[#5f4334] hover:border-[#b98f55]`}>Leave</button>
                </div>
              </>
            )}

            {fightOver && (s.outcome === 'lost' || (s.outcome === 'won' && isFinalStage)) && (
              <>
                <h1 className={`${HEAD} text-[30px] mb-1 ${s.outcome === 'won' ? 'text-[#ffe2a0]' : 'text-[#ff8d7d]'}`}>
                  {s.outcome === 'won' ? 'You crossed the ash' : 'You are lost'}
                </h1>
                <p className="text-[15px] text-[#d8c9ae] mb-4">
                  {s.ending} {s.outcome === 'won' ? `All ${FOE_ROSTER.length} beasts lie behind ${you.name}.` : `Fell on fight ${stage + 1} of ${FOE_ROSTER.length} (${foe.name}).`}
                </p>
                {(you.def.grafts?.length ?? 0) > 0 && (
                  <p className="text-[13px] text-[#e6bd8a] mb-4">
                    <b>Stitched body:</b> {you.def.grafts!.map((id) => GRAFTS[id as GraftId]?.name ?? id).join(' · ')}
                  </p>
                )}
                <dl className="grid grid-cols-2 gap-y-1 text-[14px] mb-5 tabular-nums">
                  <dt className="text-[#b8a88f]">Run time</dt><dd>{Math.floor(totalTime / 60)}:{String(totalTime % 60).padStart(2, '0')}</dd>
                  <dt className="text-[#b8a88f]">Shots landed</dt><dd>{totalLanded} of {totalLoosed}</dd>
                  <dt className="text-[#b8a88f]">Hits taken</dt><dd>{totalTaken}</dd>
                  <dt className="text-[#b8a88f]">Crew lost</dt><dd>{totalCrewLost}</dd>
                </dl>
                <div className="flex gap-3">
                  <button type="button" onClick={restartRun} className={`${BTN} flex-1 h-11 text-[15px] font-bold bg-[#8f1d16] border-[#ff8d7d] hover:bg-[#b3261e] text-white`}>New run</button>
                  <button type="button" onClick={onExit} className={`${BTN} w-[150px] h-11 text-[15px] bg-black/40 border-[#5f4334] hover:border-[#b98f55]`}>Leave</button>
                </div>
              </>
            )}

            {phase === 'graft' && (
              <>
                <h1 className={`${HEAD} text-[26px] text-[#ffe2a0] mb-1`}>Harvest from {foe.name}</h1>
                <p className="text-[14px] text-[#d8c9ae] mb-3">Cut one organ while it is still warm and stitch it into {runBeast.name}. Every graft takes its toll.</p>
                <BeastStrip b={runBeast} />
                <div className="grid grid-cols-3 gap-2.5 mb-4">
                  {graftOffers.map((g) => (
                    <button key={g.id} type="button" onClick={() => chooseGraft(g.id)} className={`${BTN} flex flex-col justify-between text-left p-3 bg-black/40 border-[#5f4334] hover:border-[#ffe2a0] hover:bg-[#2a1b16]`}>
                      <div>
                        <div className={`${HEAD} text-[14px] text-[#ffe2a0] mb-2`}>{g.name}</div>
                        <p className="text-[12px] text-[#a8d694] leading-snug mb-2">+ {g.benefit}</p>
                        <p className="text-[12px] text-[#ff9c8a] leading-snug">− {g.cost}</p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-[#3a2820] text-[12px] font-semibold text-[#e6bd8a]">Stitch it in</div>
                    </button>
                  ))}
                </div>
                {graftOffers.length === 0 && (
                  <button type="button" onClick={() => enterEvent(runBeast)} className={`${BTN} w-full h-10 text-[14px] font-bold bg-[#8f1d16] border-[#ff8d7d] text-white`}>Nothing left to graft — move on</button>
                )}
              </>
            )}

            {phase === 'event' && roadEvent && (
              <>
                <div className="text-[12px] uppercase tracking-[0.14em] text-[#b8a88f] mb-0.5">On the ash · Before fight {stage + 2} of {FOE_ROSTER.length}</div>
                <h1 className={`${HEAD} text-[26px] text-[#ffe2a0] mb-2`}>{roadEvent.title}</h1>
                <p className="text-[14px] leading-relaxed text-[#d8c9ae] mb-3">{roadEvent.body}</p>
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
                        className={`${BTN} w-full text-left px-3.5 py-2.5 bg-black/40 border-[#5f4334] ${no ? 'opacity-45 cursor-not-allowed' : 'hover:border-[#ffe2a0] hover:bg-[#2a1b16]'}`}
                      >
                        <div className="flex justify-between items-baseline gap-2">
                          <span className="text-[14px] font-semibold text-[#ffe2a0]">{ch.label}</span>
                          {no && <span className="text-[12px] text-[#ff9c8a]">{no}</span>}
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
                <div className="text-[12px] uppercase tracking-[0.14em] text-[#b8a88f] mb-0.5">{roadEvent.title}</div>
                <h1 className={`${HEAD} text-[24px] text-[#ffe2a0] mb-2`}>Ahead: {FOE_ROSTER[stage + 1].name}</h1>
                <p className="text-[15px] leading-relaxed text-[#d8c9ae] mb-3">{eventOutcome}</p>
                <BeastStrip b={runBeast} />
                <button type="button" onClick={() => launchFight(runBeast, stage + 1)} className={`${BTN} w-full h-11 text-[15px] font-bold bg-[#8f1d16] border-[#ff8d7d] hover:bg-[#b3261e] text-white`}>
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
