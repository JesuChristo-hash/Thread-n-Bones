import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChiptuneAudio } from '../../audio/ChiptuneAudio';
import { holdTransition } from '../../utils/transitionGate';
import { prefersReducedMotion } from '../event/arrivalPlayer';
import type { Cutscene } from './cutscenes';
import type { CutsceneScene } from './sceneKit';

interface Props {
  /** It stays the same one for as long as this is mounted */
  cutscene: Cutscene;
  /** The smoke is closing or shut: nothing begins behind it */
  covered: boolean;
  lite: boolean;
  onDone: () => void;
}

const FADE_MS = 700;
/** A press that was meant for the screen before must not skip this one */
const ARM_MS = 600;
/** The sound is made behind the smoke; if a slow machine is not done by then, it joins in late */
const SOUND_WAIT_MS = 2500;
/** The picture has this long to be there. Then the act begins without it. */
const GIVE_UP_MS = 7000;
/** Frames slower than this on average, over this many, and the stills take over */
const SLOW_FRAME_MS = 45;
const SLOW_FRAMES = 24;
/** The scene is painted for a stage 720 high, at most this wide to each side */
const MAX_HALF = 900;

/** The living scene was too much for this machine, or would not start */
let livingFailed = false;

const later = (ms: number) => new Promise<void>((done) => { window.setTimeout(done, ms); });

/**
 * Plays the scene that opens an act: the living one or, in Lite Mode, for reduced motion and wherever it cannot run,
 * four stills of it that keep time with the same sound.
 */
export default function SceneCutscene({ cutscene, covered, lite, onDone }: Props) {
  const [living, setLiving] = useState(() => !lite && !livingFailed && !prefersReducedMotion());
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [hint, setHint] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stillsRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<CutsceneScene | null>(null);
  const soundRef = useRef<AudioBuffer | null>(null);
  const stopSoundRef = useRef<(() => void) | null>(null);
  /** When it began, by performance.now() */
  const startRef = useRef<number | null>(null);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  // The smoke stays shut until there is something behind it
  useLayoutEffect(() => {
    if (!ready) return holdTransition();
  }, [ready]);

  useEffect(() => {
    ChiptuneAudio.hushMusic?.(true);
    return () => ChiptuneAudio.hushMusic?.(false);
  }, []);

  const startSound = useCallback(() => {
    if (stopSoundRef.current || startRef.current === null || !soundRef.current || doneRef.current) return;
    stopSoundRef.current = ChiptuneAudio.playScene?.(soundRef.current, (performance.now() - startRef.current) / 1000) ?? null;
  }, []);

  // The whole sound is mixed ahead into one piece, so that nothing of it is worked out while the picture moves
  const [soundIn, setSoundIn] = useState(false);
  useEffect(() => {
    let gone = false;
    const rate = ChiptuneAudio.ctx?.sampleRate;
    if (!rate || ChiptuneAudio.sfxVolume <= 0.001) {
      setSoundIn(true);
      return;
    }
    const mixed = (async () => {
      const put = await cutscene.sound();
      const mix = new OfflineAudioContext(2, Math.ceil(rate * (cutscene.total + cutscene.tail)), rate);
      put(mix, mix.destination);
      const sound = await mix.startRendering();
      if (gone) return;
      soundRef.current = sound;
      startSound();
    })().catch((e) => console.warn(`Act ${cutscene.act}'s cutscene plays without its sound:`, e));
    void Promise.race([mixed, later(SOUND_WAIT_MS)]).then(() => !gone && setSoundIn(true));
    return () => {
      gone = true;
    };
  }, [startSound, cutscene]);

  // The picture
  const [pictureIn, setPictureIn] = useState(false);
  useEffect(() => {
    let gone = false;
    let scene: CutsceneScene | null = null;
    const canvas = canvasRef.current;
    if (living && canvas) {
      (async () => {
        await document.fonts.load('40px Cinzel').catch(() => []);
        if (gone) return;
        const made = await cutscene.open(canvas);
        if (gone) return made.destroy();
        scene = made;
        for (const t of cutscene.rehearse) scene.show(t);
        sceneRef.current = scene;
        setPictureIn(true);
      })().catch((e) => {
        if (gone) return;
        console.warn(`Act ${cutscene.act}'s cutscene cannot move here, showing its stills:`, e);
        livingFailed = true;
        setLiving(false);
      });
    } else {
      const images = Array.from(stillsRef.current?.querySelectorAll('img') ?? []);
      void Promise.allSettled(images.map((image) => image.decode())).then(() => !gone && setPictureIn(true));
    }
    return () => {
      gone = true;
      sceneRef.current = null;
      scene?.destroy();
    };
  }, [living, cutscene]);

  useEffect(() => {
    if (pictureIn && soundIn) setReady(true);
    if (ready) return;
    const giveUp = window.setTimeout(() => setReady(true), GIVE_UP_MS);
    return () => window.clearTimeout(giveUp);
  }, [pictureIn, soundIn, ready]);

  /** `cut`: the player skipped it, so its sound goes too. At its own end it may ring out. */
  const finish = useCallback((cut: boolean) => {
    if (doneRef.current) return;
    doneRef.current = true;
    if (cut) stopSoundRef.current?.();
    ChiptuneAudio.hushMusic?.(false);
    setHint(false);
    setLeaving(true);
    window.setTimeout(() => onDoneRef.current(), FADE_MS);
  }, []);

  // Fitted to the window at its own shape: never stretched, black above and below a tall one
  const fit = useCallback(() => {
    const canvas = canvasRef.current;
    const w = window.innerWidth;
    const h = Math.min(window.innerHeight, (w * 9) / 16);
    const half = Math.min(MAX_HALF, (360 * w) / h);
    for (const box of [canvas, stillsRef.current]) {
      if (!box) continue;
      box.style.width = `${(half / 360) * h}px`;
      box.style.height = `${h}px`;
    }
    if (!canvas) return;
    const fine = window.matchMedia('(pointer: coarse)').matches ? 810 : 1440;
    const k = Math.min(window.devicePixelRatio || 1, fine / h);
    canvas.width = Math.round((half / 360) * h * k);
    canvas.height = Math.round(h * k);
    sceneRef.current?.setHalfWidth(half);
  }, []);
  useLayoutEffect(() => {
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [fit, living, pictureIn]);

  // The smoke lifts, and it runs
  const running = ready && !covered;
  useEffect(() => {
    if (!running) return;
    startRef.current ??= performance.now();
    const start = startRef.current;
    startSound();
    const showHint = window.setTimeout(() => setHint(true), ARM_MS);
    const hideHint = window.setTimeout(() => setHint(false), cutscene.hintUntil * 1000);
    let request = 0;
    let before = 0;
    let slow = 0;
    let frames = 0;
    const frame = (now: number) => {
      request = requestAnimationFrame(frame);
      const t = Math.max(0, (now - start) / 1000);
      if (t >= cutscene.total) return finish(false);
      const scene = sceneRef.current;
      if (scene) {
        scene.show(t);
        const gap = now - before;
        // A tab nobody was looking at is not a slow machine
        if (before && gap < 500 && !document.hidden) {
          frames += 1;
          slow += gap;
        }
        before = now;
        if (frames >= SLOW_FRAMES) {
          if (slow / frames > SLOW_FRAME_MS) {
            livingFailed = true;
            setLiving(false);
          }
          frames = 0;
          slow = 0;
        }
      }
      const images = stillsRef.current?.children;
      if (images) {
        cutscene.stills.forEach((still, i) => {
          const next = cutscene.stills[i + 1]?.from ?? Infinity;
          const lit = !cutscene.apart ? 1 : Math.min(1, (t - still.from) / 0.25, Math.max(0, (next - 0.12 - t) / 0.45));
          (images[i] as HTMLElement).style.opacity = t >= still.from ? String(lit) : '0';
        });
        stillsRef.current!.style.opacity = String(Math.min(1, Math.max(0, (cutscene.dark - t) / Math.max(0.001, cutscene.darkens))));
      }
    };
    request = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(request);
      window.clearTimeout(showHint);
      window.clearTimeout(hideHint);
    };
  }, [running, finish, startSound, cutscene]);

  // Leaving any other way (the page moves on without it) takes the sound along
  useEffect(() => () => {
    if (!doneRef.current) stopSoundRef.current?.();
  }, []);

  const skip = useCallback(() => {
    if (startRef.current !== null && performance.now() - startRef.current > ARM_MS) finish(true);
  }, [finish]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' && e.key !== 'Enter' && e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) skip();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [skip]);

  return createPortal(
    <div
      onClick={skip}
      data-cutscene-act={cutscene.act}
      data-cutscene-mode={living ? 'living' : 'stills'}
      className="fixed inset-0 z-[250] flex items-center justify-center overflow-hidden select-none cursor-pointer pointer-events-auto bg-black"
      style={{ opacity: leaving ? 0 : 1, transition: `opacity ${FADE_MS}ms ease-in` }}
    >
      {living ? (
        <canvas ref={canvasRef} className="block shrink-0" />
      ) : (
        <div ref={stillsRef} className="relative shrink-0 overflow-hidden">
          {cutscene.stills.map((still) => (
            <img
              key={still.file}
              src={still.file}
              alt=""
              draggable={false}
              className="absolute inset-0 w-full h-full object-cover"
              style={{ opacity: 0, transition: cutscene.apart ? undefined : 'opacity 600ms ease-out' }}
            />
          ))}
        </div>
      )}
      <div
        className="absolute bottom-3.5 sm:bottom-5 inset-x-0 text-center text-[9px] font-mono uppercase tracking-[0.28em] text-[#cbb396] pointer-events-none"
        style={{ textShadow: '0 1px 6px rgba(0,0,0,0.95)', opacity: hint ? 0.7 : 0, transition: 'opacity 600ms ease-out' }}
      >
        {window.matchMedia('(pointer: coarse)').matches ? 'Tap to skip' : 'Click or press Space to skip'}
      </div>
    </div>,
    document.body,
  );
}
