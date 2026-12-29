import React, { useCallback, useEffect, useRef, useState } from 'react';
import { playSound } from '../../audio/ChiptuneAudio';
import { chooseAction, chooseNext } from '../../utils/factory/factoryAi';
import { DEX } from '../../utils/factory/factoryDex';
import { active, bench, getChoices, getEffect, getMoveType, getView, takeTurn } from '../../utils/factory/factoryEngine';
import type { Action, Ask, Battle, Ev, SideId, Unit, UnitView, View } from '../../utils/factory/factoryEngine';
import { describeMove, getMove, STAT_NAME, WEATHER_NAME } from '../../utils/factory/factoryMoves';
import type { StageId } from '../../utils/factory/factoryMoves';
import type { Run } from '../../utils/factory/factoryRun';
import { ABILITIES, ITEMS } from '../../utils/factory/factoryTraits';
import { getTrainer } from '../../utils/factory/factoryTrainers';
import { TYPE_LOOK, typeMult } from '../../utils/factory/factoryTypes';
import { ART_H, ART_W, getRoom, paintRoom, SPOT } from './factoryArena';
import { artOf, Beast, Btn, CAT_WORD, HpBar, sizeOf, StatusTag, TypeTag } from './FactoryKit';
import { FactoryFx } from './factoryFx';
import { playEvent } from './factorySound';

/** How long each thing is on screen before the next, in milliseconds at ordinary speed */
const HOLD: Record<Ev['k'], number> = {
  say: 850, move: 620, hit: 560, hurt: 650, heal: 620, boost: 780, drop: 780, status: 850, cure: 800, faint: 950, in: 800, out: 480, ability: 850, item: 850,
  weather: 900, field: 800, miss: 850, immune: 850, block: 850, fail: 850, sub: 700, shape: 850, end: 700,
};
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const effWord = (m: number): [string, string] | null => (m === 0 ? ['No effect', '#8e979a'] : m >= 2 ? [m >= 4 ? 'Devastating' : 'Super effective', '#a4e07c'] : m < 1 ? ['Resisted', '#f0a88c'] : null);

interface Props {
  run: Run;
  speed: 1 | 2;
  /** A window is open over the bout */
  paused: boolean;
  /** The battle after each full turn, to be saved */
  onTurn: (b: Battle) => void;
  onDone: (b: Battle) => void;
}

const FactoryBattle: React.FC<Props> = ({ run, speed, paused, onTurn, onDone }) => {
  const battleRef = useRef<Battle | null>(null);
  battleRef.current ??= structuredClone(run.battle!);
  const b = battleRef.current;
  const foe = run.foe!;
  const trainer = getTrainer(foe.trainer);
  const opening = useRef(b.events.length > 0);
  const [view, setView] = useState<View>(() => b.events[0]?.view ?? getView(b));
  const [up, setUp] = useState<[boolean, boolean]>(() => (opening.current ? [false, false] : [b.sides[0].units[b.sides[0].active].hp > 0, true]));
  const [mode, setMode] = useState<'play' | 'choose' | 'pick'>('play');
  const [line, setLine] = useState(opening.current ? trainer.hello : '');
  const [log, setLog] = useState<string[]>([]);
  const [showLog, setShowLog] = useState(false);
  const [look, setLook] = useState<number>(0);
  const [peek, setPeek] = useState(false);
  const [pops, setPops] = useState<{ id: number; side: SideId; text: string; tone: string }[]>([]);

  const roomRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);
  const fx = useRef(new FactoryFx());
  const bodies = [useRef<HTMLDivElement>(null), useRef<HTMLDivElement>(null)];
  const genRef = useRef<Generator<Ask, void, number> | null>(null);
  const askRef = useRef<Ask | null>(null);
  const played = useRef(0);
  const live = useRef({ speed, paused, hurry: null as null | (() => void) });
  live.current.speed = speed;
  live.current.paused = paused;

  const room = getRoom(trainer.room, trainer.id === 'brain');
  useEffect(() => { roomRef.current?.getContext('2d')?.drawImage(paintRoom(room), 0, 0); }, [room]);

  // ---- Effects canvas ----
  useEffect(() => {
    let frame = 0;
    let clean = false;
    const still = reduced() || document.documentElement.hasAttribute('data-lite');
    let last = performance.now();
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const now = performance.now();
      const ms = now - last;
      last = now;
      const c = fxRef.current?.getContext('2d');
      if (!c || (!fx.current.busy && clean)) return;
      clean = !fx.current.busy;
      fx.current.draw(c, ms * live.current.speed, still);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const act = useCallback((side: SideId, frames: Keyframe[], ms: number, keep = false) => {
    const el = bodies[side].current;
    if (!el || (reduced() && !keep)) return;
    el.animate(frames, { duration: ms / live.current.speed, easing: 'ease-out', fill: keep ? 'forwards' : 'none' });
    // Refs never change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const show = useCallback((e: Ev) => {
    const s = e.side ?? 0;
    const lean = s === 0 ? 1 : -1;
    setView(e.view);
    fx.current.weather = e.view.weather;
    if (e.text) { setLine(e.text); setLog(l => [...l.slice(-120), e.text!]); }
    playEvent(e, e.view.u[s].sp);
    const pop = (text: string, tone: string) => {
      const id = Math.random();
      setPops(p => [...p, { id, side: s, text, tone }]);
      window.setTimeout(() => setPops(p => p.filter(x => x.id !== id)), 950);
    };
    switch (e.k) {
      case 'move': {
        const m = getMove(e.move!);
        const u = active(b, s);
        const self = m.cat === 'X' && !m.foe && !m.brn && !m.par && !m.psn && !m.tox && !m.slp && !m.conf && !['leechseed', 'yawn', 'taunt', 'encore', 'trick', 'roar', 'spikes', 'toxicspikes', 'stealthrock', 'perish', 'memento', 'painsplit'].includes(m.kind ?? '');
        if (!reduced()) fx.current.move(m, s, u ? getMoveType(b, m) : m.type, self);
        act(s, m.contact && m.cat !== 'X'
          ? [{ transform: 'none' }, { transform: `translate(${-18 * lean}px, 4px)`, offset: 0.28 }, { transform: `translate(${96 * lean}px, ${-42 * lean}px)`, offset: 0.56 }, { transform: 'none' }]
          : [{ transform: 'none' }, { transform: 'translateY(-12px)', offset: 0.3 }, { transform: 'none' }], 640);
        break;
      }
      case 'hit':
        act(s, [0, 9, -8, 6, -4, 0].map((x, i) => ({ transform: `translateX(${x}px)`, opacity: i % 2 ? 0.35 : 1 })), 380);
        if (e.n) pop(`-${e.n}`, e.crit ? '#ffe27a' : '#ffffff');
        break;
      case 'hurt': act(s, [0, 5, -5, 0].map(x => ({ transform: `translateX(${x}px)` })), 260); if (e.n) pop(`-${e.n}`, '#ffb09a'); break;
      case 'heal': if (e.n) pop(`+${e.n}`, '#b4f08c'); fx.current.aura(s, '#b4f08c', true); break;
      case 'boost': fx.current.aura(s, '#ffd27a', true); break;
      case 'drop': fx.current.aura(s, '#8fb4e8', false); break;
      case 'out': act(s, [{ transform: 'none', opacity: 1 }, { transform: 'scale(0.4)', opacity: 0 }], 360, true); window.setTimeout(() => setUp(v => (s ? [v[0], false] : [false, v[1]])), 340 / live.current.speed); break;
      case 'faint': act(s, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(70px)', opacity: 0 }], 620, true); window.setTimeout(() => setUp(v => (s ? [v[0], false] : [false, v[1]])), 600 / live.current.speed); break;
      case 'in':
        bodies[s].current?.getAnimations().forEach(a => a.cancel());
        setUp(v => (s ? [v[0], true] : [true, v[1]]));
        act(s, [{ transform: 'translateY(-130px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: 0.6 }, { transform: 'scale(1.06, 0.92)', offset: 0.75 }, { transform: 'none' }], 460);
        window.setTimeout(() => fx.current.dust(s), 260 / live.current.speed);
        break;
      case 'shape': act(s, [{ filter: 'brightness(4)' }, { filter: 'none' }], 500); break;
      default:
    }
    // `b` is the one battle of this mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [act, b]);

  const hold = useCallback((ms: number) => new Promise<void>(done => {
    const start = performance.now();
    let over = false;
    const end = () => { if (!over) { over = true; live.current.hurry = null; done(); } };
    live.current.hurry = () => { if (performance.now() - start > 90) end(); };
    const wait = () => { if (over) return; if (live.current.paused) window.setTimeout(wait, 80); else end(); };
    window.setTimeout(wait, ms / live.current.speed);
  }), []);

  const alive = useRef(0);
  /** Shows what has happened since last time, then hands over: to the player, or to the end */
  const playOn = useCallback(async () => {
    const mine = alive.current;
    setMode('play');
    while (played.current < b.events.length) {
      const e = b.events[played.current++];
      show(e);
      await hold(HOLD[e.k] + (e.text && e.k !== 'move' ? Math.max(0, e.text.length - 30) * 14 : 0));
      if (mine !== alive.current) return;
    }
    if (b.winner !== null) { onDone(b); return; }
    setView(getView(b));
    if (askRef.current) { setMode('pick'); setLine('Who goes in?'); setLook(4 + bench(b, 0)[0]); return; }
    const c = getChoices(b, 0);
    if (c.forced) { void takeRef.current(c.forced); return; }
    setLook(l => (c.moves[l]?.ok ? l : Math.max(0, c.moves.findIndex(m => m.ok))));
    setMode('choose');
  }, [b, hold, onDone, show]);

  /** Runs the turn on until it needs the player or is over */
  const step = useCallback((answer: number) => {
    const g = genRef.current!;
    let r = g.next(answer);
    while (!r.done && r.value.side === 1) r = g.next(chooseNext(b, r.value, foe.skill));
    askRef.current = r.done ? null : r.value;
    if (r.done) { genRef.current = null; onTurn(b); }
    void playOn();
  }, [b, foe.skill, onTurn, playOn]);

  const take = useCallback(async (a: Action) => {
    if (genRef.current) return;
    setPeek(false);
    genRef.current = takeTurn(b, [a, chooseAction(b, 1, foe.skill)]);
    step(0);
  }, [b, foe.skill, step]);
  const takeRef = useRef(take);
  takeRef.current = take;

  useEffect(() => {
    alive.current++;
    fx.current.weather = b.weather;
    const timer = window.setTimeout(() => void playOn(), opening.current ? 1500 : 60);
    const skip = () => { window.clearTimeout(timer); };
    return () => { alive.current++; skip(); };
    // Once a bout
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- Orders ----
  const choices = getChoices(b, 0);
  const others = bench(b, 0);
  const squad = b.sides[0].units;
  const sendable = mode === 'pick' ? others : choices.switches;
  const useMoveAt = (i: number) => {
    if (mode !== 'choose') return;
    if (choices.struggle) { playSound('flip'); void take({ k: 'move', i: -1 }); return; }
    if (!choices.moves[i]?.ok) { playSound('gut_punch'); return; }
    playSound('flip');
    void take({ k: 'move', i });
  };
  const send = (idx: number) => {
    if (!sendable.includes(idx)) return;
    playSound('flip');
    if (mode === 'pick') { askRef.current = null; step(idx); } else if (mode === 'choose') void take({ k: 'switch', to: idx });
  };
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = e => {
    if (paused || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    const go = k === 'enter' || k === ' ';
    if (k === 'l') { setShowLog(v => !v); return; }
    if (mode === 'play') { if (go) { e.preventDefault(); live.current.hurry?.(); } return; }
    if (mode === 'choose' && '1234'.includes(k)) useMoveAt(Number(k) - 1);
    else if ('567'.includes(k)) send(Number(k) - 5);
    else if (k === 'i') setPeek(v => !v);
    else if (go) { e.preventDefault(); if (look < 4) useMoveAt(look); else send(look - 4); }
    else if (k.startsWith('arrow')) {
      e.preventDefault();
      // Moves are 0 1 / 2 3; the squad 4 5 6 stands to their right
      setLook(l => {
        const pool = mode === 'pick' ? sendable.map(i => i + 4) : [0, 1, 2, 3, 4, 5, 6].filter(i => i < 4 + squad.length);
        if (mode === 'pick') return pool[(pool.indexOf(l) + (k === 'arrowleft' || k === 'arrowup' ? pool.length - 1 : 1)) % pool.length] ?? pool[0];
        const next = l < 4
          ? k === 'arrowright' ? (l % 2 ? (l === 1 ? 4 : 5) : l + 1) : k === 'arrowleft' ? (l % 2 ? l - 1 : l) : k === 'arrowup' ? l % 2 : l % 2 + 2
          : k === 'arrowleft' ? (l === 4 ? 1 : 3) : k === 'arrowup' ? Math.max(4, l - 1) : k === 'arrowdown' ? l + 1 : l;
        return pool.includes(next) ? next : l;
      });
    }
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  const me = active(b, 0);
  const them = active(b, 1);
  const ordering = mode !== 'play';
  const lookMove = look < 4 && mode === 'choose' && !choices.struggle ? me.moves[look] : null;
  const lookUnit = look >= 4 ? squad[look - 4] : null;
  /** From what the player knows: types always, abilities once shown */
  const effOf = (id: string): number | null => {
    const m = getMove(id);
    if (m.cat === 'X' || ['level', 'superfang', 'endeavor', 'counter'].includes(m.kind ?? '')) return them.types.length && typeMult(m.type, them.types) === 0 && m.cat !== 'X' ? 0 : null;
    return them.seen.ability || m.kind === 'weatherball' ? getEffect(b, 0, m).mult : typeMult(getMoveType(b, m), them.types);
  };

  return (
    <div className="absolute inset-0 overflow-hidden" onClick={() => mode === 'play' && live.current.hurry?.()}>
      {/* The room */}
      <canvas ref={roomRef} width={ART_W} height={ART_H} className="bf-pixel absolute left-0 top-0 h-[720px] w-[1280px]" />
      {([1, 0] as SideId[]).map(s => {
        const v = view.u[s];
        const { h } = sizeOf(v.sp);
        return (
          <div key={s} className="absolute" style={{ left: SPOT[s].x * 2, top: SPOT[s].y * 2 }}>
            <div ref={bodies[s]} style={{ visibility: up[s] ? 'visible' : 'hidden', transformOrigin: '50% 100%' }} className="absolute">
              <span aria-hidden="true" className="absolute h-[22px] rounded-[50%]" style={{ width: sizeOf(v.sp).w * 1.6, left: -sizeOf(v.sp).w * 0.8, top: -11, background: '#0a0a0a55' }} />
              {v.sub ? <Effigy flip={s === 0} /> : (
                <div className={`absolute ${v.status === 'FRZ' || v.status === 'SLP' ? '' : 'bf-breathe lite-still'}`} style={{ left: -sizeOf(v.sp).w, top: -h * 2 + 4, opacity: v.away ? 0 : 1 }}>
                  <img src={artOf(v.sp)} alt={DEX[v.sp].name} draggable={false} width={sizeOf(v.sp).w * 2} height={h * 2} className="bf-pixel max-w-none" style={{ transform: s === 0 ? 'scaleX(-1)' : undefined, filter: v.status === 'FRZ' ? 'brightness(1.25) saturate(0.35) hue-rotate(150deg)' : undefined }} />
                </div>
              )}
            </div>
            {pops.filter(p => p.side === s).map(p => <span key={p.id} className="bf-pop bf-title absolute z-20 text-[34px] font-bold" style={{ left: 0, top: -Math.min(230, h * 1.4), color: p.tone, textShadow: '0 3px 0 #000, 2px 0 0 #000, -2px 0 0 #000, 0 -2px 0 #000' }}>{p.text}</span>)}
          </div>
        );
      })}
      <canvas ref={fxRef} width={ART_W} height={ART_H} className="bf-pixel pointer-events-none absolute left-0 top-0 z-10 h-[720px] w-[1280px]" />

      <Plate v={view.u[1]} f={view.f[1]} name={b.sides[1].units[view.u[1].idx].name} show={up[1]} className="left-[40px] top-[62px]" owner={trainer.name} onPeek={() => setPeek(p => !p)} />
      <Plate v={view.u[0]} f={view.f[0]} name={squad[view.u[0].idx].name} show={up[0]} numbers className="right-[40px] top-[392px]" owner="You" />

      {(view.weather || view.trickRoom > 0) && (
        <div className="absolute right-[40px] top-[62px] z-10 flex flex-col items-end gap-1 text-[12px]">
          {view.weather && <span className="bf-plate px-2.5 py-1">{WEATHER_NAME[view.weather].replace(/^a /, '').replace(/^./, c => c.toUpperCase())}{view.weatherT > 0 && `, ${view.weatherT} turns left`}</span>}
          {view.trickRoom > 0 && <span className="bf-plate px-2.5 py-1">Trick Room, {view.trickRoom} turns left: slowest first</span>}
        </div>
      )}
      {peek && <FoeNotes u={them} className="left-[40px] top-[186px]" />}
      {showLog && (
        <div className="bf-plate bf-scroll absolute right-[40px] top-[62px] z-20 flex h-[310px] w-[400px] flex-col-reverse p-3 text-[12px] leading-[18px]" onClick={e => e.stopPropagation()}>
          <div>{log.map((t, i) => <div key={i}>{t}</div>)}</div>
        </div>
      )}

      {/* Orders */}
      <div className="absolute bottom-0 left-0 z-20 flex h-[186px] w-full gap-3 border-t-[3px] px-5 py-3" style={{ background: 'var(--floor)', borderColor: 'var(--seam)' }}>
        {!ordering ? (
          <div className="bf-card flex flex-1 items-center px-8" aria-live="polite">
            <p className="flex-1 text-[21px] leading-[30px]">{line}</p>
            <span className="self-end text-[11.5px]" style={{ color: 'var(--ink-2)' }}>Space or click to hurry, L for the log</span>
          </div>
        ) : (
          <>
            <div className="grid w-[600px] shrink-0 grid-cols-2 grid-rows-2 gap-2">
              {mode === 'pick' ? <div className="bf-card col-span-2 row-span-2 flex items-center px-8 text-[21px]">Who goes in?</div>
                : choices.struggle ? <button type="button" className="bf-card col-span-2 row-span-2 px-6 text-left text-[18px] font-bold" onClick={() => useMoveAt(0)}>Struggle<div className="mt-1 text-[12px] font-normal">Nothing else is left to use.</div></button>
                : me.moves.map((slot, i) => {
                  const m = getMove(slot.id);
                  const look_ = TYPE_LOOK[getMoveType(b, m)];
                  const c = choices.moves[i];
                  const e = effOf(slot.id);
                  const word = e === null ? null : effWord(e);
                  return (
                    <button key={slot.id} type="button" disabled={!c.ok} onClick={() => useMoveAt(i)} onMouseEnter={() => setLook(i)} onFocus={() => setLook(i)}
                      className="relative flex flex-col justify-center rounded-[3px] pl-5 pr-3 text-left"
                      style={{ background: look_.bg, color: look_.ink, opacity: c.ok ? 1 : 0.42, boxShadow: look === i ? '0 0 0 3px var(--bone)' : 'inset 0 -4px 0 #0003' }}>
                      <span className="flex w-full items-baseline gap-2"><b className="flex-1 truncate text-[18px]">{m.name}</b><span className="bf-key">{i + 1}</span></span>
                      <span className="mt-1 flex w-full items-center gap-2 text-[12px]"><b>{getMoveType(b, m)}</b>{!(word && c.ok) && <span>{CAT_WORD[m.cat]}</span>}<span className="flex-1" />{word && c.ok && <b className="whitespace-nowrap rounded-[2px] px-1.5 py-[1px] text-[11px]" style={{ background: '#0d1214', color: word[1] }}>{word[0]}</b>}<span className="tabular-nums">{slot.pp}/{slot.max}</span></span>
                    </button>
                  );
                })}
            </div>
            <div className="bf-card min-w-0 flex-1 overflow-hidden px-4 py-3 text-[12.5px] leading-[17px]">
              {lookMove ? <MoveNotes id={lookMove.id} why={choices.moves[look].why} /> : lookUnit ? <SquadNotes u={lookUnit} out={lookUnit === me && mode === 'choose'} held={choices.held} /> : null}
            </div>
            <div className="flex w-[292px] shrink-0 flex-col gap-[6px]">
              {squad.map((u, i) => {
                const ok = sendable.includes(i);
                return (
                  <button key={u.uid} type="button" disabled={!ok} onClick={() => send(i)} onMouseEnter={() => setLook(4 + i)} onFocus={() => setLook(4 + i)}
                    className="bf-plate flex min-h-0 flex-1 items-center gap-2 pr-2 text-left" style={{ background: ok ? 'var(--plate-2)' : 'var(--plate)', opacity: u.hp > 0 ? 1 : 0.4, boxShadow: look === 4 + i ? '0 0 0 3px var(--bone)' : undefined }}>
                    <span className="flex w-[52px] shrink-0 items-end justify-center"><Beast sp={u.sp} max={42} flip /></span>
                    <span className="min-w-0 flex-1"><span className="flex items-center gap-2 text-[12.5px] font-bold"><span className="truncate">{u.name}</span>{u.status && <StatusTag s={u.status} />}</span><HpBar hp={u.hp} max={u.stats.hp} h={6} /></span>
                    <span className="text-[11px]" style={{ color: 'var(--bone-2)' }}>{ok ? <span className="bf-key">{i + 5}</span> : u.hp <= 0 ? 'Out' : u === me ? 'In' : ''}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
      {ordering && (
        <div className="absolute bottom-[196px] right-[40px] z-20 flex gap-2">
          <Btn className="!h-[28px] !text-[12px]" onClick={() => setPeek(p => !p)} k="I">What you know of it</Btn>
          <Btn className="!h-[28px] !text-[12px]" onClick={() => setShowLog(v => !v)} k="L">Log</Btn>
        </div>
      )}
    </div>
  );
};

/** Straw and sacking, for whoever is hiding behind a Substitute */
const EFFIGY = ['....bbbb....', '...bssssb...', '...bskskb...', '...bssssb...', '....bttb....', '.bbbssssbbb.', 'bssssssssssb', 'bbbssttssbbb', '..bssssssb..', '..bsttttsb..', '..bssssssb..', '..bssbbssb..', '..bssb.bssb.', '..bbb..bbb..'];
const EFFIGY_TONE: Record<string, string> = { b: '#3b2a18', s: '#d8b56c', k: '#1a120a', t: '#a63a22' };
const Effigy: React.FC<{ flip: boolean }> = ({ flip }) => (
  <svg width={144} height={168} viewBox="0 0 12 14" shapeRendering="crispEdges" className="absolute" style={{ left: -72, top: -164, transform: flip ? 'scaleX(-1)' : undefined }} aria-label="Substitute">
    {EFFIGY.flatMap((row, y) => [...row].map((c, x) => (c === '.' ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={EFFIGY_TONE[c]} />)))}
  </svg>
);

const Chip: React.FC<{ children: React.ReactNode; tone?: string }> = ({ children, tone = 'var(--bone-2)' }) => <span className="rounded-[2px] px-1.5 text-[11px] leading-[16px]" style={{ background: '#0008', color: tone }}>{children}</span>;

const Plate: React.FC<{ v: UnitView; f: View['f'][0]; name: string; show: boolean; numbers?: boolean; className: string; owner: string; onPeek?: () => void }> = ({ v, f, name, show, numbers, className, owner, onPeek }) => (
  <div className={`absolute z-10 w-[350px] ${className}`} style={{ cursor: onPeek ? 'help' : undefined }} onClick={e => { if (onPeek) { e.stopPropagation(); onPeek(); } }}>
    <div className="bf-plate px-3 py-2" style={{ opacity: show ? 1 : 0.75 }}>
      <div className="flex items-center gap-2">
        <span className="bf-title flex-1 truncate text-[18px] font-bold leading-[22px]">{show ? name : owner}</span>
        {show && v.types.map(t => <TypeTag key={t} t={t} small />)}
      </div>
      <div className="mt-1.5 flex items-center gap-2">
        <HpBar hp={show ? v.hp : 0} max={v.max} h={11} slow />
        <span className="w-[62px] shrink-0 text-right text-[13px] font-bold tabular-nums">{!show ? '' : numbers ? `${v.hp}/${v.max}` : `${Math.max(v.hp > 0 ? 1 : 0, Math.round((v.hp / v.max) * 100))}%`}</span>
      </div>
      <div className="mt-1.5 flex min-h-[17px] items-center gap-1">
        {show && v.status && <StatusTag s={v.status} />}
        {show && v.confused && <Chip tone="#ffd27a">Confused</Chip>}
        {show && v.seeded && <Chip tone="#9be070">Seeded</Chip>}
        {show && v.taunt && <Chip tone="#ff9d8a">Taunted</Chip>}
        {show && v.perish > 0 && <Chip tone="#ff9d8a">Falls in {v.perish}</Chip>}
        <span className="flex-1" />
        {v.party.map((p, i) => <i key={i} title={p.hp > 0 ? 'Standing' : 'Out'} className="block h-[11px] w-[11px] rotate-45 rounded-[1px]" style={{ background: p.hp <= 0 ? '#0a0e10' : p.status ? '#c98ad8' : 'var(--brass)', boxShadow: '0 0 0 1px #0a0e10' }} />)}
      </div>
    </div>
    <div className="mt-1 flex flex-wrap gap-1">
      {show && (Object.entries(v.boosts) as [StageId, number][]).filter(([, n]) => n).map(([s, n]) => <Chip key={s} tone={n > 0 ? '#ffd27a' : '#9ec0f0'}>{STAT_NAME[s]} {n > 0 ? `+${n}` : n}</Chip>)}
      {f.rocks && <Chip>Stealth Rock</Chip>}
      {f.spikes > 0 && <Chip>Spikes{f.spikes > 1 && ` ×${f.spikes}`}</Chip>}
      {f.toxicSpikes > 0 && <Chip>Toxic Spikes{f.toxicSpikes > 1 && ` ×${f.toxicSpikes}`}</Chip>}
      {f.reflect > 0 && <Chip>Reflect, {f.reflect}</Chip>}
      {f.lightScreen > 0 && <Chip>Light Screen, {f.lightScreen}</Chip>}
      {f.tailwind > 0 && <Chip>Tailwind, {f.tailwind}</Chip>}
    </div>
  </div>
);

const MoveNotes: React.FC<{ id: string; why: string }> = ({ id, why }) => {
  const m = getMove(id);
  return (
    <>
      <div className="mb-1 flex items-center gap-4 text-[12px]" style={{ color: 'var(--ink-2)' }}>
        <span>Power <b style={{ color: 'var(--ink)' }}>{m.bp || (m.cat === 'X' ? 'none' : 'varies')}</b></span>
        <span>Accuracy <b style={{ color: 'var(--ink)' }}>{m.acc ? `${m.acc}%` : 'sure'}</b></span>
        <span>{CAT_WORD[m.cat]}{m.contact && ', contact'}</span>
      </div>
      <p className="text-[13.5px] leading-[19px]">{describeMove(m)}</p>
      {why && <p className="mt-1 font-bold" style={{ color: '#a23f22' }}>{why}.</p>}
    </>
  );
};
const SquadNotes: React.FC<{ u: Unit; out: boolean; held: string }> = ({ u, out, held }) => (
  <>
    <div className="flex items-center gap-2"><b className="text-[15px]">{u.name}</b>{u.types.map(t => <TypeTag key={t} t={t} small />)}<span className="flex-1" /><span className="tabular-nums">{u.hp}/{u.stats.hp}</span></div>
    <p className="mt-1 text-[12px] leading-[16px]" style={{ color: 'var(--ink-2)' }}><b style={{ color: 'var(--ink)' }}>{ABILITIES[u.ability].name}</b> {ABILITIES[u.ability].desc}{u.item && <> <b style={{ color: 'var(--ink)' }}>{ITEMS[u.item].name}</b> {ITEMS[u.item].desc}</>}</p>
    <div className="mt-1.5 flex flex-wrap gap-1">{u.moves.map(m => <span key={m.id} className="rounded-[2px] px-1.5 text-[11.5px] font-bold" style={{ background: TYPE_LOOK[getMove(m.id).type].bg, color: TYPE_LOOK[getMove(m.id).type].ink }}>{getMove(m.id).name}</span>)}</div>
    {!out && held && u.hp > 0 && <p className="mt-1 font-bold" style={{ color: '#a23f22' }}>{held}.</p>}
  </>
);
const FoeNotes: React.FC<{ u: Unit; className: string }> = ({ u, className }) => (
  <div className={`bf-card absolute z-20 w-[350px] p-3 text-[12px] leading-[16px] ${className}`} onClick={e => e.stopPropagation()}>
    <b className="text-[14px]">{u.name}, as seen so far</b>
    <p className="mt-1"><b>Ability</b> {u.seen.ability ? `${ABILITIES[u.ability].name}. ${ABILITIES[u.ability].desc}` : 'not shown yet'}</p>
    <p className="mt-1"><b>Holds</b> {u.seen.item ? (u.item ? `${ITEMS[u.item].name}. ${ITEMS[u.item].desc}` : 'nothing now') : 'not shown yet'}</p>
    <div className="mt-1.5 flex flex-wrap gap-1">{u.seen.moves.length ? u.seen.moves.map(id => <span key={id} className="rounded-[2px] px-1.5 text-[11.5px] font-bold" style={{ background: TYPE_LOOK[getMove(id).type].bg, color: TYPE_LOOK[getMove(id).type].ink }}>{getMove(id).name}</span>) : <span>No moves shown yet.</span>}</div>
  </div>
);

/** One mount is one bout: the caller gives it a new key for each */
export default FactoryBattle;
