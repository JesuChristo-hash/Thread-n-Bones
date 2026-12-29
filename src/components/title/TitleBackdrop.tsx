import React from 'react';
import { holdTransition } from '../../utils/transitionGate';
import { setTitleWings } from '../StageWings';
import { createNeedle } from './needleCursor';
import { MENU, menuRow, type TitlePhase } from './titleLayout';
import type { TitleScene } from './titleScene';

/** The stills of Lite Mode, made from the living scene by scripts/build-title-stills.mjs */
export const titleStill = (view: 'title' | 'menu', ascended: boolean) => `assets/title/still_${view}${ascended ? '_gold' : ''}.webp`;

const url = (path: string) => `${import.meta.env.BASE_URL}${path}`;
const UPRIGHT = '(orientation: portrait)';
/** How long a still is looked at before the title takes a key */
const STILL_ARRIVAL_MS = 900;

/** The living title was too much for this machine, or would not start: the stills, for as long as the page is open */
let livingFailed = false;

interface TitleBackdropProps {
  /** Lite Mode: still pictures, nothing drifts */
  lite: boolean;
  phase: TitlePhase;
  rows: number;
  /** The chosen line of the menu, and whether the player chose it */
  pick: number;
  pickQuiet: boolean;
  ascended: boolean;
  rootRef: React.RefObject<HTMLDivElement | null>;
  /** Filled while the living scene runs, null with the stills */
  sceneRef: React.RefObject<TitleScene | null>;
  /** The first picture is up */
  onReady: () => void;
  /** He has arrived, and a key may move on */
  onRisen: () => void;
}

/**
 * Everything on the title that is painted. Living (WebGL) or, in Lite Mode, for reduced motion and wherever the living
 * one cannot run, two stills. No button and no way in depends on which of them is showing.
 */
export default function TitleBackdrop(props: TitleBackdropProps) {
  const { lite, phase, rows, pick, pickQuiet, ascended, rootRef, sceneRef } = props;
  const mayLive = () => !lite && !livingFailed && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [living, setLiving] = React.useState(mayLive);
  /** The living scene has something to show. Until then the stills stay, if they were there. */
  const [isSceneUp, setIsSceneUp] = React.useState(false);
  const hadStillsRef = React.useRef(!living);
  const [stillLoaded, setStillLoaded] = React.useState(false);

  // Lite Mode switched while the title is up. Neither picture goes before the other can take its place.
  const wasLiteRef = React.useRef(lite);
  React.useEffect(() => {
    if (wasLiteRef.current === lite) return;
    wasLiteRef.current = lite;
    if (!lite) {
      livingFailed = false; // asked for by hand, so it may try again
      setLiving(mayLive());
      return;
    }
    let isStale = false;
    const stills = (['title', 'menu'] as const).map((view) => {
      const image = new Image();
      image.src = url(titleStill(view, latest.current.ascended));
      return image.decode().catch(() => {});
    });
    void Promise.all(stills).then(() => {
      if (isStale) return;
      setStillLoaded(true);
      setLiving(false);
    });
    return () => {
      isStale = true;
    };
  }, [lite]);
  // On an upright phone all this is behind "rotate your device", which is also a way in: load nothing there
  const [wasSeen, setWasSeen] = React.useState(() => !window.matchMedia(UPRIGHT).matches);
  React.useEffect(() => {
    if (wasSeen) return;
    const query = window.matchMedia(UPRIGHT);
    const look = () => !query.matches && setWasSeen(true);
    look();
    query.addEventListener('change', look);
    return () => query.removeEventListener('change', look);
  }, [wasSeen]);

  const hostRef = React.useRef<HTMLDivElement>(null);
  const latest = React.useRef(props);
  latest.current = props;
  const releaseRef = React.useRef<(() => void) | null>(null);

  // Coming back from elsewhere, the cover stays shut until there is something to see
  React.useLayoutEffect(() => {
    if (window.matchMedia(UPRIGHT).matches) return;
    const release = holdTransition();
    releaseRef.current = release;
    return release;
  }, []);
  const showFirst = React.useCallback(() => {
    releaseRef.current?.();
    latest.current.onReady();
  }, []);

  React.useEffect(() => {
    if (!living || !wasSeen) return;
    const host = hostRef.current;
    const root = rootRef.current;
    if (!host || !root) return;
    const leaving = new AbortController();
    const canvas = document.createElement('canvas');
    canvas.className = 'title-canvas';
    canvas.style.visibility = 'hidden';
    host.appendChild(canvas);
    const fail = () => {
      if (leaving.signal.aborted) return;
      livingFailed = true;
      setLiving(false);
    };
    const now = latest.current;
    import('./titleScene')
      .then(({ createTitleScene }) =>
        createTitleScene(
          {
            canvas,
            root,
            gold: now.ascended,
            phase: latest.current.phase,
            rows: now.rows,
            onReady: () => {
              canvas.style.visibility = '';
              setIsSceneUp(true);
              showFirst();
            },
            onRisen: () => latest.current.onRisen(),
            onGiveUp: fail,
          },
          leaving.signal,
        ),
      )
      .then((scene) => {
        if (leaving.signal.aborted) return scene.destroy();
        const { phase: p, rows: r, pick: k, ascended: g } = latest.current;
        scene.setPhase(p);
        scene.setRows(r);
        scene.setPick(k, true);
        scene.setGold(g);
        sceneRef.current = scene;
      })
      .catch((e) => {
        if (leaving.signal.aborted) return;
        console.warn('The living title cannot run here, showing the stills:', e);
        fail();
      });
    return () => {
      sceneRef.current = null;
      leaving.abort();
      canvas.remove();
      hadStillsRef.current = true;
      setIsSceneUp(false);
    };
  }, [living, wasSeen, rootRef, sceneRef, showFirst]);

  React.useEffect(() => sceneRef.current?.setPhase(phase), [phase, sceneRef]);
  React.useEffect(() => sceneRef.current?.setRows(rows), [rows, sceneRef]);
  React.useEffect(() => sceneRef.current?.setPick(pick, pickQuiet), [pick, pickQuiet, sceneRef]);
  React.useEffect(() => sceneRef.current?.setGold(ascended), [ascended, sceneRef]);

  // ---------- the stills ----------
  const isStill = !living && wasSeen;
  const showStills = wasSeen && (!living || (hadStillsRef.current && !isSceneUp));
  React.useEffect(() => {
    if (!isStill || !rootRef.current) return;
    const needle = createNeedle(rootRef.current, { tail: false });
    needle.setGold(ascended);
    return needle.destroy;
  }, [isStill, ascended, rootRef]);
  const isArriving = phase === 'arrival';
  React.useEffect(() => {
    if (!isStill || !stillLoaded || !isArriving) return;
    const timer = window.setTimeout(() => latest.current.onRisen(), STILL_ARRIVAL_MS);
    return () => window.clearTimeout(timer);
  }, [isStill, stillLoaded, isArriving]);

  const first = phase === 'menu' ? 'menu' : 'title';
  // Beside the stage, on a screen wider than it. The living scene comes out of the dark first, so there it waits for him.
  const wings = wasSeen && (living ? isSceneUp && !isArriving : stillLoaded) ? url(`assets/title/wings_${first}${ascended ? '_gold' : ''}.webp`) : null;
  React.useEffect(() => setTitleWings(wings), [wings]);
  React.useEffect(() => () => setTitleWings(null), []);

  return (
    <div ref={hostRef} className="title-backdrop" aria-hidden="true">
      {showStills &&
        (['title', 'menu'] as const).map((view) => {
          const settled = () => {
            if (view !== first) return;
            setStillLoaded(true);
            showFirst();
          };
          return (
            <img
              key={view}
              src={url(titleStill(view, ascended))}
              alt=""
              draggable={false}
              data-on={(stillLoaded && view === first) || undefined}
              onLoad={settled}
              onError={settled}
            />
          );
        })}
      {showStills && phase === 'menu' && <PlumbLine rows={rows} pick={pick} />}
    </div>
  );
}

/** The menu's thread, let down from the foot of the &. The living scene draws its own. */
function PlumbLine({ rows, pick }: { rows: number; pick: number }) {
  const x = 134;
  const left = MENU.x + 640;
  const rowY = (i: number) => MENU.y + 360 + menuRow(rows) * (i + 0.5);
  const branch = (i: number) => `M${x} ${rowY(i) - 2}Q${(x + left) / 2} ${rowY(i) + (i === pick ? 1 : 5)} ${left + (i === pick ? 8 : -4)} ${rowY(i) + 1}`;
  const line = `M127 454Q${x + 2} 470 ${x} ${rowY(0) - 2}V${rowY(rows - 1) + 20}`;
  const all = [line, ...Array.from({ length: rows }, (_, i) => branch(i))];
  return (
    <svg viewBox="0 0 1280 720" className="title-plumb">
      <path d={all.join('')} className="title-plumb-edge" />
      <path d={all.join('')} className="title-plumb-thread" />
      {pick >= 0 && <path d={branch(pick)} className="title-plumb-lit" />}
    </svg>
  );
}
