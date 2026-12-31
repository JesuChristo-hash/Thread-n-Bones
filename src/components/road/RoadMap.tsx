/**
 * The map of an act as a road seen from behind the pawn. The place itself is painted by roadScene; here are the words and banners on it,
 * the mouse, touch and keys, and when it begins: laid out and painted once behind the smoke, set going when that lifts and no cutscene
 * covers it. `onUnable` is called on a machine that cannot draw it, and the old stone map (SlabMapScreen) stands in.
 */
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ActMapData, MapNode } from '../../data/mapGenerator';
import { holdTransition } from '../../utils/transitionGate';
import { isStageCovered } from '../StageWings';
import { getPlaceName, Ledger, PlaceBanner, RoadWaves, type PlaceState } from './RoadBanner';
import { getRoadArt } from './roadArt';
import { createRoad, type Road, type Weather } from './roadScene';
import { loadRoadSound, makeRoadSound } from './roadSound';
import './road.css';

const base = import.meta.env.BASE_URL || './';
const texture = (file: string) => `url("${new URL(`${base}assets/text/${file}`, document.baseURI).href}")`;
const ROMAN = ['I', 'II', 'III', 'IV'];
/** A hand is never quite still: less than this between pressing and letting go, in the screen's own pixels, is a click and not a drag */
const DRAG_PX = { mouse: 8, touch: 14 };
/** The widest the road is drawn, from its middle */
const WIDEST = 900;
/** How finely it is drawn. A slow machine is taken down a step at a time. */
const DETAIL = [1, 0.7, 0.5];
const TOO_SLOW_MS = 24;
const HOPELESS_MS = 42;
const EASY_MS = 10;

/** Where each road has been seen from, so that a place is not announced twice */
const seen = new Set<string>();
/** What this machine turned out to manage, for as long as the game is open */
let detail = 0;
let drawMs = Infinity;

/** The hanging banner: pulled to its height by a spring, swinging as it is caught */
interface Hang { y: number; v: number; a: number; w: number; x: number; on: boolean; id: string }
const AWAY = -850;

interface RoadMapProps {
  mapData: ActMapData;
  deckSize: number;
  overkillBlood: number;
  activeTotem: { head: string | null; body: string | null };
  runSeed?: string;
  lapName?: string;
  isWeathered: boolean;
  liteMode: boolean;
  /** The smoke lies over it, or an act's cutscene plays */
  covered: boolean;
  /** The pawn has been set down there, so nothing about the run changes while it is on its way */
  onSelectNode: (node: MapNode) => void;
  onUnable: () => void;
}

export default function RoadMap({ mapData, deckSize, overkillBlood, activeTotem, runSeed, lapName, isWeathered, liteMode, covered, onSelectNode, onUnable }: RoadMapProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const names = useRef(new Map<string, HTMLButtonElement>());
  const { act, bossType } = mapData;
  const seed = runSeed || mapData.seed || '';
  const mapKey = `${seed}:${act}:${mapData.currentNodeId}`;
  const isTouch = useMemo(() => window.matchMedia('(pointer: coarse)').matches, []);
  const isReduced = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  // Lite Mode keeps a little rain and ember where drawing them costs next to nothing, and stands still elsewhere
  const weather: Weather = isReduced || (liteMode && drawMs > EASY_MS) ? 'none' : liteMode ? 'light' : 'full';

  const [road, setRoad] = useState<Road | null>(null);
  const [open, setOpen] = useState<string[]>([]);
  const [told, setTold] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [isWhole, setIsWhole] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);
  const [title, setTitle] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isDim, setIsDim] = useState(false);
  const [half, setHalf] = useState(640);

  const visited = useMemo(() => new Set(mapData.visitedNodeIds), [mapData]);
  const { reachable, ahead, hidden } = useMemo(() => {
    const byId = new Map(mapData.nodes.map((n) => [n.id, n]));
    const reachable = new Set(byId.get(mapData.currentNodeId)?.nextIds ?? []);
    const ahead = new Set([mapData.currentNodeId]);
    for (const id of ahead) for (const next of byId.get(id)?.nextIds ?? []) ahead.add(next); // a Set hands out what is added on the way
    const isHidden = (n: MapNode) => isWeathered && n.type !== 'start' && n.type !== 'boss' && n.id !== mapData.currentNodeId && !visited.has(n.id) && !reachable.has(n.id);
    return { reachable, ahead, hidden: new Set(mapData.nodes.filter(isHidden).map((n) => n.id)) };
  }, [mapData, visited, isWeathered]);
  const stateOf = (id: string): PlaceState => (reachable.has(id) ? 'open' : ahead.has(id) ? 'ahead' : 'cut');

  const live = useRef({ mapData, hidden, onSelectNode, onUnable, covered, mapKey });
  live.current = { mapData, hidden, onSelectNode, onUnable, covered, mapKey };
  const sound = useMemo(() => makeRoadSound(act), [act]);
  const hang = useRef<Hang>({ y: AWAY, v: 0, a: 0, w: 0, x: 462, on: false, id: '' });
  /** Which map lies there, and the place the pawn has just been moved to */
  const laid = useRef('');
  const walkedTo = useRef<string | null>(null);
  const dirty = useRef(true);

  /** The canvas follows the window; on a wide one the road runs on past the stage */
  const fit = useCallback((scene: Road | null) => {
    const canvas = canvasRef.current, root = rootRef.current;
    if (!canvas || !root) return;
    const scale = root.getBoundingClientRect().width / 1280 || 1;
    const next = Math.min(WIDEST, Math.max(640, Math.ceil(document.documentElement.clientWidth / scale / 2 - 2)));
    const fine = Math.min((liteMode ? 1600 : 1920) / 1280, scale * Math.min(2, window.devicePixelRatio || 1)) * DETAIL[detail];
    const [w, h] = [Math.round(next * 2 * fine), Math.round(720 * fine)];
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    canvas.style.width = `${next * 2}px`;
    scene?.setHalfWidth(next);
    setHalf(next);
    dirty.current = true;
  }, [liteMode]);

  const point = useCallback((id: string | null) => {
    if (!road || (id && (road.busy() || walkedTo.current))) return;
    const T = hang.current;
    setHovered((was) => {
      if (was !== id && id) sound.pluck(road.open().includes(id));
      return id;
    });
    road.hover(id);
    dirty.current = true;
    if (!id) { T.on = false; return; }
    if (T.id !== id) { T.w += T.on ? (T.x > 0 ? 1.3 : -1.3) : 0.9; if (T.on) T.v -= 160; }
    T.id = id;
    const s = road.spotOf(id);
    if (s && (!T.on || (T.x > 0 ? s.x > 270 : s.x < -270))) {
      const x = s.x > (T.x > 0 ? 210 : -210) ? -462 : 462;
      if (x !== T.x) { T.x = x; T.y = AWAY + 90; T.v = 0; }
    }
    T.on = true;
    setTold(id);
  }, [road, sound]);

  const go = useCallback((id: string) => {
    if (!road || road.busy() || walkedTo.current || !road.open().includes(id)) return;
    point(null);
    setOpen([]);
    walkedTo.current = id;
    road.walk(id);
    if (isReduced) road.skip();
  }, [road, point, isReduced]);

  const lay = useCallback((scene: Road, how: 'arrive' | 'return' | 'stand') => {
    const { mapData: map, hidden: secret, mapKey: key } = live.current;
    laid.current = key;
    walkedTo.current = null;
    scene.enter(map, how, secret);
    dirty.current = true;
    return how;
  }, []);
  const howToEnter = useCallback((): 'arrive' | 'return' | 'stand' => {
    const { mapData: map, mapKey: key } = live.current;
    if (isReduced || seen.has(key)) return 'stand';
    return map.nodes.find((n) => n.id === map.currentNodeId)?.type === 'start' ? 'arrive' : 'return';
  }, [isReduced]);

  // ---- laid out behind the smoke ----
  const how = useRef<'arrive' | 'return' | 'stand'>('stand');
  useEffect(() => {
    let gone = false;
    let scene: Road | null = null;
    const release = holdTransition();
    const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
    (async () => {
      how.current = howToEnter();
      fit(null);
      const sounds = loadRoadSound(act, how.current === 'arrive');
      const made = await createRoad({
        canvas: canvasRef.current!,
        art: getRoadArt(act, bossType),
        halfWidth: Math.round(parseFloat(canvasRef.current!.style.width) / 2),
        onCue: (cue, i) => {
          if (cue === 'hand') sound.hand();
          else if (cue === 'land') sound.land(live.current.mapData.nodes.find((n) => n.id === walkedTo.current)?.type ?? '');
          else if (cue === 'open') sound.open(i ?? 0);
          else if (cue === 'fall') sound.fall();
          else if (cue === 'thud' && i === undefined) sound.stone();
          else if (cue === 'flash' && i === undefined) sound.flash();
        },
        onArrived: (id) => {
          const node = live.current.mapData.nodes.find((n) => n.id === id);
          if (node) live.current.onSelectNode(node);
        },
      });
      scene = made;
      if (gone) { made.destroy(); return; }
      lay(made, 'stand');
      // Too slow for it? Then less finely, and if that does not help, not at all.
      made.pace();
      let ms = made.pace();
      while (ms > TOO_SLOW_MS && detail < DETAIL.length - 1) { detail += 1; fit(made); made.pace(); ms = made.pace(); }
      drawMs = ms;
      if (ms > HOPELESS_MS) throw new Error(`the road takes ${Math.round(ms)} ms to draw`);
      // The first time a graphics card meets a way of painting, everything waits: every kind is shown once now, the banner too
      setTold(made.open()[0] ?? null);
      const T = hang.current;
      T.y = -276;
      for (let i = 0; i < 6; i++) {
        if (gone) return;
        if (tagRef.current) tagRef.current.style.transform = `translate(${640 + T.x - 150 - i}px,${76 + i}px) rotate(${0.01 * i}rad)`;
        if (i === 2 && how.current === 'arrive') { lay(made, 'arrive'); made.step(0.02); made.step(1.4); }
        if (i === 3) made.step(2.2);
        made.draw();
        await frame();
      }
      T.y = AWAY;
      // Out of sight at once: nothing moves it until the map runs, and a cutscene fades away over the map before that
      if (tagRef.current) tagRef.current.style.visibility = 'hidden';
      if (gone) return;
      setIsWaiting(how.current === 'arrive');
      lay(made, how.current);
      made.step(0);
      made.draw();
      await Promise.race([Promise.all([sounds, document.fonts.load('16px "Cinzel"')]), new Promise((r) => setTimeout(r, 4000))]);
      if (!gone) setRoad(made);
    })().catch((e) => {
      console.warn('The road map cannot be shown:', e);
      if (!gone) live.current.onUnable();
    }).finally(release);
    return () => { gone = true; release(); scene?.destroy(); sound.stop(); };
    // One road for one act and boss: MapScreen gives another one its own key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { road?.setWeather(weather); fit(road); }, [road, weather, fit]);
  useEffect(() => {
    const onResize = () => fit(road);
    // The stage takes its new size a moment after the window does
    const late = () => { onResize(); window.setTimeout(onResize, 80); window.setTimeout(onResize, 400); };
    window.addEventListener('resize', late);
    return () => window.removeEventListener('resize', late);
  }, [road, fit]);

  // ---- it runs ----
  const isRunning = !!road && !covered;
  const begun = useRef(false);
  useEffect(() => {
    if (!road || !isRunning) return;
    if (!begun.current) {
      begun.current = true;
      seen.add(live.current.mapKey);
      sound.enter(how.current);
      setTitle(how.current === 'arrive');
    }
    let odd = false;
    let raf = 0, last = 0, slow = 0, frames = 0;
    let openNow = '';
    let waitNow: boolean | null = null;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const gap = last ? now - last : 16;
      last = now;
      const dt = Math.min(0.05, gap / 1000);
      const wasMoving = road.moving();
      road.step(dt);
      sound.keep();
      const T = hang.current, size = isTouch ? 1.16 : 1, rest = isTouch ? -292 : T.x < 0 ? -262 : -276;
      if (isReduced) { T.y = T.on ? rest : AWAY; T.v = T.a = T.w = 0; } else {
        T.v += ((T.on ? rest : AWAY) - T.y) * (T.on ? 95 : 60) * dt - T.v * (T.on ? 13 : 12) * dt;
        T.y += T.v * dt;
        T.w += -T.a * 60 * dt - T.w * 3.6 * dt;
        T.a += T.w * dt * 0.35;
      }
      const out = !T.on && T.y < -800;
      if (out) { T.y = AWAY; T.v = 0; }
      const x = isTouch ? Math.sign(T.x) * 454 : T.x;
      road.tag(out ? null : { x, y: T.y, angle: T.a, half: 128 * size });
      if (tagRef.current) {
        tagRef.current.style.visibility = out ? 'hidden' : '';
        tagRef.current.style.transform = `translate(${640 + x - 150}px,${360 + T.y - 8}px) rotate(${T.a}rad) scale(${size})`;
      }
      const swings = !out && (Math.abs(T.v) + Math.abs(T.w) * 40 + Math.abs(T.a) * 60 > 0.4 || !T.on);
      // While only the light weather moves, every second frame will do
      const moves = dirty.current || wasMoving || road.moving() || swings;
      odd = !odd;
      const draws = moves || weather === 'full' || (weather === 'light' && odd);
      if (draws) { road.draw(); dirty.current = swings; }
      const ids = road.arriving() ? [] : road.open();
      if (ids.join() !== openNow) { openNow = ids.join(); setOpen(ids); }
      const wait = road.arriving();
      if (wait !== waitNow) { waitNow = wait; setIsWaiting(wait); }
      for (const [id, el] of names.current) {
        const s = road.spotOf(id);
        if (!s) continue;
        el.style.transform = `translate(${640 + s.x}px,${360 + s.top - 16}px) translate(-50%,-50%)`;
        el.style.opacity = String(road.isSurvey() ? 0 : s.shown);
        el.style.pointerEvents = road.isSurvey() || s.shown < 0.5 ? 'none' : '';
      }
      // A machine that falls behind while it runs is taken down a step too
      if (draws && gap < 400 && !document.hidden) {
        frames += 1;
        if (gap > 34) slow += 1;
        if (frames >= 90) {
          if (slow > 45 && detail < DETAIL.length - 1) { detail += 1; fit(road); }
          frames = slow = 0;
        }
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [road, isRunning, weather, isReduced, isTouch, sound, fit]);

  // Another place without having left the map (the Dev Menu, or a choice that led nowhere): it is laid out anew
  useEffect(() => {
    if (!road || laid.current === mapKey) return;
    const timer = window.setTimeout(() => {
      seen.add(mapKey);
      lay(road, 'stand');
    }, walkedTo.current ? 2500 : 0);
    return () => window.clearTimeout(timer);
  }, [road, mapKey, lay]);

  const isMenuOver = useCallback(() => {
    const stage = document.getElementById('game-container');
    return !!stage && isStageCovered(stage, rootRef.current);
  }, []);
  useEffect(() => {
    if (half <= 640) return;
    const timer = window.setInterval(() => setIsDim(isMenuOver()), 250);
    return () => window.clearInterval(timer);
  }, [half, isMenuOver]);

  // ---- mouse, touch and keys ----
  const toStage = (e: { clientX: number; clientY: number }): [number, number, number] => {
    const r = rootRef.current!.getBoundingClientRect(), k = r.width / 1280 || 1;
    return [(e.clientX - r.left) / k - 640, (e.clientY - r.top) / k - 360, k];
  };
  const placeAt = (e: React.PointerEvent): string | null =>
    (e.target as HTMLElement).closest<HTMLElement>('[data-place]')?.dataset.place ?? road?.pick(...(toStage(e).slice(0, 2) as [number, number])) ?? null;
  const press = useRef<{ x: number; y: number; at: number; drags: boolean } | null>(null);
  const hurry = () => {
    if (!road) return;
    setTitle(false);
    road.skip();
    sound.skip();
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!road || !isRunning) return;
    const p = press.current;
    if (p && (e.buttons || e.pointerType !== 'mouse')) {
      if (!p.drags && Math.abs(e.clientY - p.y) > (e.pointerType === 'mouse' ? DRAG_PX.mouse : DRAG_PX.touch)) { p.drags = true; p.at = e.clientY; }
      if (p.drags) { road.look(((e.clientY - p.at) / toStage(e)[2]) * 0.035); p.at = e.clientY; }
      return;
    }
    if (e.pointerType === 'mouse') { const id = placeAt(e); if (id !== hovered) point(id); }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const p = press.current;
    press.current = null;
    if (!road || !isRunning || !p || p.drags || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('[data-road-button]')) return;
    if (road.busy()) { hurry(); return; }
    const id = placeAt(e);
    if (!id) { point(null); return; }
    // A finger cannot hover: the first tap shows the place, the second goes there
    if (e.pointerType !== 'mouse' && hovered !== id) { point(id); return; }
    go(id);
  };

  const survey = () => {
    if (!road || road.busy() || walkedTo.current) return;
    point(null);
    road.survey(!road.isSurvey());
    setIsWhole(road.isSurvey());
    sound.hand();
    dirty.current = true;
  };
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e) => {
    if (!road || !isRunning || walkedTo.current || e.ctrlKey || e.altKey || e.metaKey) return;
    const arrows = e.key === 'ArrowUp' || e.key === 'ArrowDown';
    const enters = e.key === 'Enter' || e.key === ' ';
    if (!arrows && !enters && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && !/^m$/i.test(e.key)) return;
    if ((e.repeat && !arrows) || (e.target as HTMLElement)?.closest?.('input, textarea, select') || isMenuOver()) return;
    const focus = document.activeElement as HTMLElement | null;
    if (enters) {
      // A button the player has tabbed to keeps its own Enter
      if (focus && focus !== document.body && focus.closest('button, a, [role=button]') && focus.matches(':focus-visible')) return;
      e.preventDefault();
      if (road.busy()) hurry();
      else if (hovered) go(hovered);
      return;
    }
    if (road.busy()) return;
    if (arrows) { e.preventDefault(); road.look(e.key === 'ArrowUp' ? 1.6 : -1.6); return; }
    if (/^m$/i.test(e.key)) { survey(); return; }
    e.preventDefault();
    const ids = road.open(), at = hovered ? ids.indexOf(hovered) : -1, left = e.key === 'ArrowLeft';
    if (ids.length) point(ids[at < 0 ? (left ? 0 : ids.length - 1) : Math.max(0, Math.min(ids.length - 1, at + (left ? -1 : 1)))]);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyRef.current(e);
    const onWheel = (e: WheelEvent) => { e.preventDefault(); if (live.current.covered) return; road?.look(-Math.sign(e.deltaY) * Math.min(120, Math.abs(e.deltaY)) * 0.02); };
    const root = rootRef.current;
    window.addEventListener('keydown', onKey);
    root?.addEventListener('wheel', onWheel, { passive: false });
    return () => { window.removeEventListener('keydown', onKey); root?.removeEventListener('wheel', onWheel); };
  }, [road]);

  const copySeed = () => {
    void navigator.clipboard?.writeText(seed).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  const vars = useMemo(() => ({ '--road-cloth': texture('cloth.jpg'), '--road-wood': texture('wood.jpg') }) as React.CSSProperties, []);
  useLayoutEffect(() => { for (const id of names.current.keys()) if (!open.includes(id)) names.current.delete(id); }, [open]);
  const toldNode = told ? mapData.nodes.find((n) => n.id === told) : undefined;
  const actName = `Act ${ROMAN[act - 1] ?? 'I'}`;

  return (
    <div
      ref={rootRef}
      className="road-map"
      data-map-screen="road"
      data-ready={road ? true : undefined}
      data-wait={isWaiting || undefined}
      data-touch={isTouch || undefined}
      data-dim={isDim || undefined}
      data-whole={isWhole || undefined}
      style={{ ...vars, cursor: hovered && reachable.has(hovered) ? 'pointer' : undefined }}
      onPointerDown={(e) => { press.current = { x: e.clientX, y: e.clientY, at: e.clientY, drags: false }; }}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => { press.current = null; }}
      onPointerLeave={(e) => { press.current = null; if (e.pointerType === 'mouse' && hovered) point(null); }}
    >
      <canvas ref={canvasRef} className="road-canvas" aria-hidden="true" />
      {half > 640 && (['left', 'right'] as const).map((side) => <div key={side} className="road-side" data-side={side} />)}
      <RoadWaves />
      {open.map((id) => {
        const node = mapData.nodes.find((n) => n.id === id);
        return node && (
          <button key={id} type="button" data-place={id} data-on={hovered === id || undefined} className="road-name" style={{ opacity: 0 }}
            ref={(el) => { if (el) names.current.set(id, el); }}
            onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) point(id); }}
            onClick={(e) => { if (e.detail === 0) go(id); /* a pointer's own click has been answered already */ }}>
            {getPlaceName(node, bossType)}
          </button>
        );
      })}
      <div ref={tagRef} className="road-tag" aria-live="polite">
        {toldNode && <PlaceBanner node={toldNode} act={act} bossType={bossType} state={stateOf(toldNode.id)} touch={isTouch} hidden={hidden.has(toldNode.id)} />}
      </div>
      <div className="road-title" data-go={title || undefined}><i>{actName}</i>{mapData.actTitle}</div>
      <div className="road-where">
        <div>
          <span>{lapName ? `${lapName} · ${actName}` : actName}</span>
          {seed && <button type="button" data-road-button className="road-seed" onClick={copySeed} title="Copy this run's seed">{copied ? 'Copied' : `Seed ${seed}`}</button>}
        </div>
        <strong>{mapData.actTitle}</strong>
        <div className="road-ledger"><Ledger act={act} cards={deckSize} blood={overkillBlood} totem={activeTotem} /></div>
      </div>
      <button type="button" data-road-button className="road-key" onClick={survey}>{isWhole ? 'Back to the road' : 'See the whole road'}<kbd>M</kbd></button>
    </div>
  );
}
