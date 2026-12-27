import React from 'react';
import { isCompendiumComplete } from '../data/archive';
import { ChiptuneAudio , playSound } from '../audio/ChiptuneAudio';
import { RitualReliquaryShell } from './BattleFlankUI';
import { ShakyText } from './ShakyText';
import { MenuFade } from './MenuFade';
import { isBrowserKey } from '../hooks/useScreenTransition';

export interface SplashScreenProps {
  discordGif: any;
  severRun: () => void;
  discordError: any;
  discordInput: any;
  getScreenBgStyle: any;
  handleAttemptUnlock: any;
  handleContinueRun: any;
  handleDiscordClick: any;
  isRitualReady: any;
  ritualReadyProgress: any;
  savedRunExists: any;
  archive?: any;
  setArchiveModalTab: any;
  setAudioEnabled: any;
  setDiscordError: any;
  setDiscordInput: any;
  setScreen: any;
  startTutorialDuel?: () => void;
  hasCompletedTutorial?: boolean;
  setShowContinueModal: any;
  setShowDiscordPrompt: any;
  showContinueModal: any;
  showDiscordPrompt: any;
  unlockedDiscordUrl: any;
  isAscended?: boolean;
  isMegastructureLocked?: boolean;
  onResumeMegastructure?: () => void;
}

/** Set once the title menu has been reached; lasts as long as the page */
let introSeen = false;

export default function SplashScreen({
  discordGif,
  severRun,
  discordError,
  discordInput,
  getScreenBgStyle,
  handleAttemptUnlock,
  handleContinueRun,
  handleDiscordClick,
  isRitualReady,
  ritualReadyProgress,
  savedRunExists,
  archive,
  setArchiveModalTab,
  setAudioEnabled,
  setDiscordError,
  setDiscordInput,
  setScreen,
  startTutorialDuel,
  hasCompletedTutorial = true,
  setShowContinueModal,
  setShowDiscordPrompt,
  showContinueModal,
  showDiscordPrompt,
  unlockedDiscordUrl,
  isAscended = false,
  isMegastructureLocked = false,
  onResumeMegastructure
}: SplashScreenProps) {
  // The rite of arrival is seen once; coming back from a run or another mode leads straight to the menu
  const [isReturning] = React.useState(introSeen);
  const [introPhase, setIntroPhase] = React.useState<'pentagram' | 'title' | 'menu'>(isReturning ? 'menu' : 'pentagram');
  const [pentagramReady, setPentagramReady] = React.useState(isReturning);
  React.useEffect(() => {
    if (introPhase === 'menu') introSeen = true;
  }, [introPhase]);
  const [ampHoldGlow, setAmpHoldGlow] = React.useState(0);
  const ampHoldStartRef = React.useRef<number | null>(null);
  const ampHoldRafRef = React.useRef<number | null>(null);
  const ampHoldTriggeredRef = React.useRef(false);
  const ampWasLongPressRef = React.useRef(false);
  const nachtClicksRef = React.useRef<number[]>([]);
  const rtsClicksRef = React.useRef<number[]>([]);
  const tobClicksRef = React.useRef<number[]>([]);
  const triggerSecretBoneStud = React.useCallback(() => {
    try { playSound('bone'); } catch {}
    setAudioEnabled(true);
    setScreen('BONE_STUD');
  }, [setAudioEnabled, setScreen]);
  const cancelAmpHold = React.useCallback(() => {
    if (ampHoldRafRef.current !== null) {
      window.cancelAnimationFrame(ampHoldRafRef.current);
      ampHoldRafRef.current = null;
    }
    ampHoldStartRef.current = null;
    if (!ampHoldTriggeredRef.current) {
      setAmpHoldGlow(0);
    }
  }, []);

  const startAmpHold = React.useCallback((e: React.PointerEvent<HTMLPreElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();
    if (ampHoldRafRef.current !== null) {
      window.cancelAnimationFrame(ampHoldRafRef.current);
    }
    ampHoldTriggeredRef.current = false;
    ampWasLongPressRef.current = false;
    ampHoldStartRef.current = performance.now();
    setAmpHoldGlow(0);

    const step = (now: number) => {
      if (ampHoldStartRef.current === null) return;
      const elapsed = now - ampHoldStartRef.current;
      if (elapsed >= 350) ampWasLongPressRef.current = true;
      if (elapsed >= 4000) {
        ampHoldStartRef.current = null;
        ampHoldRafRef.current = null;
        ampHoldTriggeredRef.current = true;
        setAmpHoldGlow(1);
        triggerSecretBoneStud();
        return;
      }
      if (elapsed >= 800) {
        const t = Math.min(1, (elapsed - 800) / 3200);
        setAmpHoldGlow(t * (0.25 + 0.75 * t));
      }
      ampHoldRafRef.current = window.requestAnimationFrame(step);
    };
    ampHoldRafRef.current = window.requestAnimationFrame(step);
  }, [triggerSecretBoneStud]);

  React.useEffect(() => {
    return () => {
      if (ampHoldRafRef.current !== null) {
        window.cancelAnimationFrame(ampHoldRafRef.current);
      }
    };
  }, []);
  const triggerSecretNachtCoop = React.useCallback(() => {
    try { playSound('bone'); } catch {}
    setAudioEnabled(true);
    setScreen('NACHT_COOP');
  }, [setAudioEnabled, setScreen]);
  const triggerSecretOccultRts = React.useCallback(() => {
    try { playSound('bone'); } catch {}
    setAudioEnabled(true);
    setScreen('OCCULT_RTS');
  }, [setAudioEnabled, setScreen]);
  const triggerSecretCavernsOfTob = React.useCallback(() => {
    try { playSound('stone_move'); } catch {}
    setAudioEnabled(true);
    setScreen('CAVERNS_OF_TOB');
  }, [setAudioEnabled, setScreen]);
  const [scrabbleHoldGlow, setScrabbleHoldGlow] = React.useState(0);
  const scrabbleHoldStartRef = React.useRef<number | null>(null);
  const scrabbleHoldRafRef = React.useRef<number | null>(null);
  const scrabbleHoldTriggeredRef = React.useRef(false);
  const scrabbleWasLongPressRef = React.useRef(false);

  const closeDiscordPrompt = () => {
    setShowDiscordPrompt(false);
    setDiscordError(false);
    setDiscordInput('');
  };

  const triggerSecretScrabble = React.useCallback(() => {
    try { playSound('bone'); } catch {}
    setShowDiscordPrompt(false);
    setDiscordError(false);
    setScreen('SCRABBLE');
  }, [setDiscordError, setScreen, setShowDiscordPrompt]);

  const cancelScrabbleHold = React.useCallback(() => {
    if (scrabbleHoldRafRef.current !== null) {
      window.cancelAnimationFrame(scrabbleHoldRafRef.current);
      scrabbleHoldRafRef.current = null;
    }
    scrabbleHoldStartRef.current = null;
    if (!scrabbleHoldTriggeredRef.current) {
      setScrabbleHoldGlow(0);
    }
  }, []);

  const startScrabbleHold = React.useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (scrabbleHoldRafRef.current !== null) {
      window.cancelAnimationFrame(scrabbleHoldRafRef.current);
    }
    scrabbleHoldTriggeredRef.current = false;
    scrabbleWasLongPressRef.current = false;
    scrabbleHoldStartRef.current = performance.now();
    setScrabbleHoldGlow(0);

    const step = (now: number) => {
      if (scrabbleHoldStartRef.current === null) return;
      const elapsed = now - scrabbleHoldStartRef.current;
      if (elapsed >= 350) scrabbleWasLongPressRef.current = true;
      if (elapsed >= 4000) {
        scrabbleHoldStartRef.current = null;
        scrabbleHoldRafRef.current = null;
        scrabbleHoldTriggeredRef.current = true;
        setScrabbleHoldGlow(0);
        triggerSecretScrabble();
        return;
      }
      if (elapsed >= 800) {
        const t = Math.min(1, (elapsed - 800) / 3200);
        setScrabbleHoldGlow(t * (0.25 + 0.75 * t));
      }
      scrabbleHoldRafRef.current = window.requestAnimationFrame(step);
    };
    scrabbleHoldRafRef.current = window.requestAnimationFrame(step);
  }, [triggerSecretScrabble]);

  React.useEffect(() => {
    if (!showDiscordPrompt) cancelScrabbleHold();
    return () => {
      if (scrabbleHoldRafRef.current !== null) {
        window.cancelAnimationFrame(scrabbleHoldRafRef.current);
      }
    };
  }, [showDiscordPrompt, cancelScrabbleHold]);

  React.useEffect(() => {
    const onSecretShortcut = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'P' || e.key === 'p')) {
        e.preventDefault();
        triggerSecretBoneStud();
      } else if (e.ctrlKey && e.shiftKey && (e.key === 'N' || e.key === 'n')) {
        e.preventDefault();
        triggerSecretNachtCoop();
      } else if (e.altKey && e.shiftKey && (e.key === 'R' || e.key === 'r')) {
        e.preventDefault();
        triggerSecretOccultRts();
      } else if (e.altKey && e.shiftKey && (e.key === 'Q' || e.key === 'q')) {
        e.preventDefault();
        triggerSecretCavernsOfTob();
      }
    };
    window.addEventListener('keydown', onSecretShortcut);
    return () => window.removeEventListener('keydown', onSecretShortcut);
  }, [triggerSecretBoneStud, triggerSecretNachtCoop, triggerSecretOccultRts, triggerSecretCavernsOfTob]);
  React.useEffect(() => {
    const img = new Image();
    (img as any).fetchPriority = 'high';
    const done = () => setPentagramReady(true);
    img.onload = () => { (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(done); };
    img.onerror = done;
    img.src = `${import.meta.env.BASE_URL}assets/text/pentagram.png`;
  }, []);

  React.useEffect(() => {
    if (!pentagramReady) return;
    const t = window.setTimeout(() => {
      setIntroPhase(prev => (prev === 'pentagram' ? 'title' : prev));
    }, 1000);
    return () => window.clearTimeout(t);
  }, [pentagramReady]);

  React.useEffect(() => {
    if (!showContinueModal) return;
    const handleModalKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const isSpace = e.code === 'Space' || e.key === ' ';
      if (isSpace && resumeDialogRef.current?.querySelector(':focus-visible')) return; // it presses the marked choice
      if (isSpace || e.key === 'Escape') {
        e.preventDefault();
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        setShowContinueModal(false);
      }
    };
    window.addEventListener('keydown', handleModalKey);
    return () => window.removeEventListener('keydown', handleModalKey);
  }, [showContinueModal]);

  /** The last thing used was the keyboard, so the title shows where it stands */
  const usingKeysRef = React.useRef(false);
  /** The title button the keyboard was last on */
  const markRef = React.useRef<HTMLButtonElement | null>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const resumeDialogRef = React.useRef<HTMLDivElement>(null);

  const moveFocusTo = (el: HTMLElement | undefined) => {
    if (!el || el === document.activeElement) return;
    el.focus({ preventScroll: true });
    ChiptuneAudio.playWoodTick?.(0.9);
  };

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isBrowserKey(e) || ['Shift', 'CapsLock', 'NumLock'].includes(e.key)) return;
      if (!showDiscordPrompt) usingKeysRef.current = true;
      if (e.key === 'Escape') {
        // Whatever this closes hands the keyboard back to the button it was opened from
        requestAnimationFrame(() => {
          if (document.activeElement === document.body) markRef.current?.focus({ preventScroll: true });
        });
      }
      if (e.defaultPrevented) return;
      if (showDiscordPrompt) {
        if (e.key === 'Escape') closeDiscordPrompt();
        return;
      }
      if (document.querySelector('[data-archive-modal="true"][role="dialog"]:not([inert])')) return;

      if (introPhase !== 'menu') {
        if (e.key === 'Tab') return;
        e.preventDefault();
        if (e.repeat) return;
        if (introPhase === 'title') setIntroPhase('menu');
        else if (pentagramReady) setIntroPhase('title');
        return;
      }

      const buttonsIn = (box: HTMLElement | null) =>
        Array.from(box?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);
      const active = document.activeElement as HTMLElement | null;

      if (showContinueModal) {
        const choices = buttonsIn(resumeDialogRef.current);
        const at = choices.indexOf(active as HTMLButtonElement);
        const back = e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey);
        if (!back && e.key !== 'ArrowDown' && e.key !== 'Tab') return;
        e.preventDefault();
        moveFocusTo(choices[(at + (back ? -1 : 1) + choices.length) % choices.length]);
        return;
      }

      // "Begin a Ritual" above, everything else in one row below it
      const [begin, ...row] = buttonsIn(menuRef.current);
      const at = row.indexOf(active as HTMLButtonElement);
      const isIdle = !active || active === document.body;
      const mark = [begin, ...row].find((b) => b === markRef.current) ?? begin;
      if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        if (at < 0 && active !== begin) moveFocusTo(mark);
        else if (e.key === 'ArrowUp') moveFocusTo(begin);
        else if (e.key === 'ArrowDown') moveFocusTo(at < 0 ? row[0] : undefined);
        else if (at >= 0) moveFocusTo(row[at + (e.key === 'ArrowLeft' ? -1 : 1)]);
      } else if ((e.key === 'Enter' || e.key === ' ') && isIdle && !e.repeat && begin) {
        e.preventDefault();
        begin.focus({ preventScroll: true });
        begin.click();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Arriving by keyboard, or closing the resume dialog, leaves the keyboard somewhere
  React.useEffect(() => {
    if (introPhase !== 'menu' || !isRitualReady || showContinueModal || !usingKeysRef.current) return;
    menuRef.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
  }, [introPhase, isRitualReady, showContinueModal]);

  // Enter resumes the run; a ring shows only for someone who came here by keyboard
  React.useEffect(() => {
    if (showContinueModal) resumeDialogRef.current?.querySelector('button')?.focus({ preventScroll: true });
  }, [showContinueModal]);

  // Taking up the mouse again puts the keyboard's mark away
  const onPointerMove = (e: React.PointerEvent) => {
    if (!usingKeysRef.current || (!e.movementX && !e.movementY)) return;
    usingKeysRef.current = false;
    if (!showDiscordPrompt && document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
  };

  return (
    <>
        <style>{`
          @keyframes splashPentagramSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .splash-pentagram-spin { animation: splashPentagramSpin 120s linear infinite; will-change: transform; }
        @keyframes splashPentagramGlowIn {
            0% { opacity: 0; transform: scale(0.9); filter: drop-shadow(0 0 0px rgba(220,38,38,0)); }
            65% { opacity: 1; transform: scale(1.02); filter: drop-shadow(0 0 26px rgba(220,38,38,0.65)); }
            100% { opacity: 1; transform: scale(1); filter: drop-shadow(0 0 14px rgba(185,28,28,0.4)); }
          }
          @keyframes splashAltarTitleIn {
            0% {
              opacity: 0;
              transform: translateY(18px) scale(1.04);
              filter: brightness(2.6) contrast(1.4) blur(6px) drop-shadow(0 0 28px rgba(239,68,68,0.95));
            }
            45% {
              opacity: 1;
              transform: translateY(-2px) scale(0.995);
              filter: brightness(1.65) contrast(1.2) blur(1px) drop-shadow(0 0 22px rgba(239,68,68,0.8));
            }
            100% {
              opacity: 1;
              transform: translateY(0) scale(1);
              filter: brightness(1) contrast(1) blur(0px) drop-shadow(0 0 10px rgba(239,68,68,0.35));
            }
          }
          @keyframes splashMenuRise {
            0% { opacity: 0; transform: translateY(18px); }
            100% { opacity: 1; transform: translateY(0); }
          }
        `}</style>
        <div 
          data-splash-ascended={isAscended ? 'true' : 'false'}
          onPointerMove={onPointerMove}
          onClick={() => {
            if (introPhase === 'title' && !showDiscordPrompt && !showContinueModal) {
              setIntroPhase('menu');
            }
          }}
          className={`absolute inset-0 z-50 flex flex-col items-center justify-center p-4 overflow-hidden select-none ${introPhase === 'title' ? 'cursor-pointer' : ''}`}
          style={getScreenBgStyle('splash.jpg')}
        >
          {/* Blood-Red / Ascended Gilded Eclipse Vignette & Subtle CRT Scanlines */}
          <div
            className="absolute inset-0 pointer-events-none z-10"
            style={{
              background: isAscended
                ? 'radial-gradient(circle at center, rgba(245,196,81,0.12) 0%, rgba(72,26,10,0.42) 38%, rgba(16,6,5,0.86) 72%, rgba(0,0,0,0.98) 100%)'
                : 'radial-gradient(circle at center, transparent 15%, rgba(14,4,4,0.85) 70%, rgba(0,0,0,0.98) 100%)',
            }}
          />
          <div
            className="absolute inset-0 pointer-events-none z-10 opacity-20"
            style={{
              backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.6) 0px, rgba(0,0,0,0.6) 1px, transparent 1px, transparent 3px)',
            }}
          />
          {/* Eerie Candle/Ritual Backlight Glow (transforms into radiant Gilded Eclipse Aura at 100%) */}
          <div
            className={`absolute ${isAscended ? 'w-[760px] h-[520px]' : 'w-[640px] h-[420px]'} rounded-full pointer-events-none z-10 lite-still animate-candle-breath`}
            style={{
              background: isAscended
                ? 'radial-gradient(circle, rgba(245, 185, 66, 0.34) 0%, rgba(185, 42, 24, 0.2) 42%, transparent 72%)'
                : 'radial-gradient(circle, rgba(127, 29, 29, 0.28) 0%, rgba(127, 29, 29, 0.08) 45%, transparent 72%)',
              willChange: 'transform, opacity',
            }}
          />
          
          {/* Splash Ambient Atmosphere: Drifting Ritual Mist & Slow-Rising Embers */}
          <div
            className="pointer-events-none absolute inset-0 z-[12] overflow-hidden"
            style={{ contain: 'strict' }}
          >
            <div
              className="lite-still absolute -inset-x-[15%] bottom-[-14%] h-[56%]"
              style={{
                background: isAscended
                  ? 'radial-gradient(ellipse at 32% 82%, rgba(217,145,42,0.28) 0%, rgba(135,34,18,0.14) 45%, transparent 74%)'
                  : 'radial-gradient(ellipse at 32% 82%, rgba(153,27,27,0.26) 0%, rgba(90,18,18,0.12) 45%, transparent 74%)',
                willChange: 'transform',
                animation: 'weatherMistDriftA 24s ease-in-out infinite',
              }}
            />
            <div
              className="lite-still absolute -inset-x-[15%] bottom-[-10%] h-[46%]"
              style={{
                background: isAscended
                  ? 'radial-gradient(ellipse at 70% 85%, rgba(245,196,81,0.22) 0%, rgba(120,45,18,0.11) 48%, transparent 74%)'
                  : 'radial-gradient(ellipse at 70% 85%, rgba(120,45,32,0.2) 0%, rgba(60,20,16,0.09) 48%, transparent 74%)',
                willChange: 'transform',
                animation: 'weatherMistDriftB 31s ease-in-out infinite',
              }}
            />
            {Array.from({ length: isAscended ? 18 : 14 }, (_, i) => {
              const leftPct = (i * 37.9 + 5) % 94;
              const sizePx = 3 + (i % 3) * 1.4;
              const duration = (5.4 + ((i * 11) % 8) * 0.55).toFixed(2);
              const delay = -(((i * 0.83) % 7.2).toFixed(2));
              const drift = (i % 2 === 0 ? 1 : -1) * (14 + (i % 4) * 10);
              const core = isAscended
                ? (i % 3 === 0 ? '#fef08a' : i % 2 === 0 ? '#f59e0b' : '#ef4444')
                : (i % 3 === 0 ? '#fca5a5' : i % 2 === 0 ? '#f97316' : '#dc2626');
              const halo = isAscended ? 'rgba(245,185,66,0.58)' : 'rgba(239,68,68,0.5)';
              return (
                <span
                  key={`splash-ember-${i}`}
                  className="lite-hide absolute -bottom-3 rounded-full"
                  style={{
                    left: `${leftPct}%`,
                    width: `${sizePx * 2.2}px`,
                    height: `${sizePx * 2.2}px`,
                    background: `radial-gradient(circle, ${core} 0%, ${halo} 45%, transparent 74%)`,
                    willChange: 'transform, opacity',
                    ['--ember-drift' as any]: `${drift}px`,
                    animation: `weatherEmberRise ${duration}s ease-out ${delay}s infinite`,
                  }}
                />
              );
            })}
          </div>

          {/* Centered Glowing Stylized Pentagram (+ Gilded Eclipse Halo Ring when 100% Ascended) */}
          <div
            className="lite-plain absolute inset-0 flex items-center justify-center pointer-events-none z-10"
            style={
              isReturning
                ? { filter: 'drop-shadow(0 0 14px rgba(185,28,28,0.4))' }
                : pentagramReady ? { animation: 'splashPentagramGlowIn 0.95s ease-out forwards' } : { opacity: 0 }
            }
          >
            {isAscended && (
              <svg
                viewBox="0 0 200 200"
                aria-hidden="true"
                className="absolute w-[650px] h-[650px] opacity-45"
                style={{ animation: 'actCutSpinRev 72s linear infinite', willChange: 'transform' }}
              >
                <circle cx="100" cy="100" r="94" fill="none" stroke="rgba(245,198,92,0.55)" strokeWidth="0.7" strokeDasharray="3 5" />
                <circle cx="100" cy="100" r="88" fill="none" stroke="rgba(217,119,6,0.45)" strokeWidth="0.5" />
                <circle cx="100" cy="100" r="76" fill="none" stroke="rgba(254,240,138,0.28)" strokeWidth="0.45" strokeDasharray="1.5 6" />
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                  <g key={deg} transform={`rotate(${deg} 100 100)`}>
                    <polygon points="100,4 102.2,9 100,12 97.8,9" fill="rgba(253,224,71,0.75)" />
                  </g>
                ))}
              </svg>
            )}
            <div
              className="w-[560px] h-[560px] lite-still splash-pentagram-spin"
              style={{ willChange: 'transform' }}
            >
              <img
                src={`${import.meta.env.BASE_URL}assets/text/pentagram.png`}
                alt=""
                draggable={false}
                fetchPriority="high"
                className="w-full h-full object-contain select-none pointer-events-none"
                style={{
                  mixBlendMode: 'screen',
                  opacity: isAscended ? 0.42 : 0.28,
                  filter: isAscended ? 'sepia(1) saturate(3.2) hue-rotate(-14deg) brightness(1.18)' : undefined,
                }}
              />
            </div>
          </div>

          {!pentagramReady && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center pointer-events-none select-none px-4">
              <div className="flex flex-col items-center gap-2.5 bg-[#0b090a]/75 border border-[#3a2a1e]/80 px-6 py-3.5 rounded-[2px] shadow-[0_12px_32px_rgba(0,0,0,0.9)]">
                <div className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#d6c2a5]/90 animate-pulse">
                  Kindling Altar... {typeof ritualReadyProgress === 'number' ? `${ritualReadyProgress}%` : ''}
                </div>
                <div className="w-48 h-1 bg-[#1b1412] border border-[#3a2a1e]/70 overflow-hidden rounded-full">
                  <div
                    className="h-full bg-gradient-to-r from-[#7f1d1d] via-[#dc2626] to-[#f4d78b] transition-all duration-300"
                    style={{ width: `${Math.max(8, Number(ritualReadyProgress) || 0)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          <div className="relative z-20 flex flex-col items-center justify-center text-center max-w-4xl w-full mx-auto my-auto">
  
  {/* Direct, Frame-less High-Fidelity ASCII Title Display */}
  <div
    className={`lite-plain flex flex-col items-center justify-center w-full px-2 overflow-visible transition-transform duration-700 ease-out ${
      introPhase === 'pentagram'
        ? 'opacity-0 pointer-events-none'
        : introPhase === 'title'
          ? 'translate-y-0'
          : '-translate-y-2 sm:-translate-y-4'
    }`}
    style={
      introPhase !== 'pentagram'
        ? { animation: isReturning ? undefined : 'splashAltarTitleIn 0.85s ease-out forwards', background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.35) 45%, transparent 72%)' }
        : undefined
    }
  >
  {/* THREAD (Secret 3-Click Occult RTS Entry) */}
  <pre
    onClick={(e) => {
      e.stopPropagation();
      const now = Date.now();
      const recent = rtsClicksRef.current.filter((t) => now - t < 1800);
      recent.push(now);
      rtsClicksRef.current = recent;
      if (recent.length >= 3) {
        rtsClicksRef.current = [];
        triggerSecretOccultRts();
      } else if (introPhase === 'title' && !showDiscordPrompt && !showContinueModal) {
        setIntroPhase('menu');
      }
    }} 
    style={{ 
      fontFamily: '"ArtMono", "DejaVu Sans Mono", monospace', 
      letterSpacing: '0px', 
      lineHeight: '0.92',
      fontVariantLigatures: 'none',
      WebkitTextSizeAdjust: '100%',
      backgroundImage: isAscended
        ? 'linear-gradient(180deg, #fff6cf 0%, #f6d379 34%, #d99b38 72%, #8a4b14 100%)'
        : 'linear-gradient(180deg, #ff8585 0%, #ef4444 36%, #b91c1c 74%, #6b0f12 100%)',
      backgroundOrigin: 'content-box',
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      color: 'transparent',
      textShadow: 'none',
      filter: isAscended
        ? 'drop-shadow(0 2px 4px rgba(10,4,2,0.85)) drop-shadow(0 0 2px rgba(10,4,2,0.65)) drop-shadow(0 0 10px rgba(245,180,55,0.42)) drop-shadow(0 0 22px rgba(185,28,28,0.28))'
        : 'drop-shadow(0 2px 4px rgba(10,4,2,0.85)) drop-shadow(0 0 2px rgba(10,4,2,0.65)) drop-shadow(0 0 10px rgba(239,68,68,0.38)) drop-shadow(0 0 20px rgba(127,29,29,0.28))'
    }}
    className={`${isAscended ? 'text-[#f6d379]' : 'text-red-500'} font-normal lite-still animate-occult-pulse text-[11px] whitespace-pre inline-block text-left mx-auto select-none tracking-normal p-3 overflow-visible`}
  >
{`    ███        ▄█    █▄       ▄████████    ▄████████    ▄████████ ████████▄  
▀█████████▄   ███    ███     ███    ███   ███    ███   ███    ███ ███   ▀███ 
   ▀███▀▀██   ███    ███     ███    ███   ███    █▀    ███    ███ ███    ███ 
    ███   ▀  ▄███▄▄▄▄███▄▄  ▄███▄▄▄▄██▀  ▄███▄▄▄       ███    ███ ███    ███ 
    ███     ▀▀███▀▀▀▀███▀  ▀▀███▀▀▀▀▀   ▀▀███▀▀▀     ▀███████████ ███    ███ 
    ███       ███    ███   ▀███████████   ███    █▄    ███    ███ ███    ███ 
    ███       ███    ███     ███    ███   ███    ███   ███    ███ ███   ▄███ 
   ▄████▀     ███    █▀      ███    ███   ██████████   ███    █▀  ████████▀  
    ██                       ███    ███                                      `}
  </pre>

  {/* & (Centered - Secret 4s Hold Bone Stud Entry) */}
  <pre
    onPointerDown={startAmpHold}
    onPointerUp={cancelAmpHold}
    onPointerLeave={cancelAmpHold}
    onPointerCancel={cancelAmpHold}
    onClick={(e) => {
      e.stopPropagation();
      if (ampWasLongPressRef.current || ampHoldTriggeredRef.current) {
        ampWasLongPressRef.current = false;
        return;
      }
      if (introPhase === 'title' && !showDiscordPrompt && !showContinueModal) {
        setIntroPhase('menu');
      }
    }}
    
    style={{ 
      fontFamily: '"ArtMono", "DejaVu Sans Mono", monospace', 
      letterSpacing: '0px', 
      lineHeight: '0.92',
      fontVariantLigatures: 'none',
      WebkitTextSizeAdjust: '100%',
      backgroundImage: isAscended
        ? 'linear-gradient(180deg, #fff6cf 0%, #f6d379 34%, #d99b38 72%, #8a4b14 100%)'
        : 'linear-gradient(180deg, #ff8585 0%, #ef4444 36%, #b91c1c 74%, #6b0f12 100%)',
      backgroundOrigin: 'content-box',
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      color: 'transparent',
      textShadow: 'none',
      filter: isAscended
        ? 'drop-shadow(0 2px 4px rgba(10,4,2,0.85)) drop-shadow(0 0 2px rgba(10,4,2,0.65)) drop-shadow(0 0 10px rgba(245,180,55,0.42)) drop-shadow(0 0 22px rgba(185,28,28,0.28))'
        : 'drop-shadow(0 2px 4px rgba(10,4,2,0.85)) drop-shadow(0 0 2px rgba(10,4,2,0.65)) drop-shadow(0 0 10px rgba(239,68,68,0.38)) drop-shadow(0 0 20px rgba(127,29,29,0.28))',
      ...(ampHoldGlow > 0
        ? {
            filter: `drop-shadow(0 0 ${(10 + ampHoldGlow * 22).toFixed(1)}px rgba(251, 191, 36, ${(0.32 + ampHoldGlow * 0.68).toFixed(2)})) drop-shadow(0 0 ${(18 + ampHoldGlow * 36).toFixed(1)}px rgba(220, 38, 38, ${(0.25 + ampHoldGlow * 0.7).toFixed(2)})) brightness(${(1 + ampHoldGlow * 0.75).toFixed(2)})`,
            transform: `scale(${(1 + ampHoldGlow * 0.05).toFixed(3)})`,
            transition: 'none',
          }
        : {
            transition: 'filter 220ms ease-out, transform 220ms ease-out',
          })
    }}
    className={`${isAscended ? 'text-[#fde68a]' : 'text-red-500'} font-normal lite-still animate-occult-pulse text-[11px] whitespace-pre inline-block text-left mx-auto select-none tracking-normal p-1 overflow-visible my-0.5`}
  >
{`    ▄▄▄▄     
   ██  ██    
   ▀██▄█▀    
   ▄████▄▄█▀ 
   ██▀  ██▄   
   ▀█▄▄██▀▀█▄ `}
  </pre>

  {/* BONES (Centered ? Secret 3-Click Nacht Co-op Entry) */}
  <pre
    onClick={(e) => {
      e.stopPropagation();
      const now = Date.now();
      const recent = nachtClicksRef.current.filter((t) => now - t < 1800);
      recent.push(now);
      nachtClicksRef.current = recent;
      if (recent.length >= 3) {
        nachtClicksRef.current = [];
        triggerSecretNachtCoop();
      } else if (introPhase === 'title' && !showDiscordPrompt && !showContinueModal) {
        setIntroPhase('menu');
      }
    }}
    style={{ 
      fontFamily: '"ArtMono", "DejaVu Sans Mono", monospace', 
      letterSpacing: '0px', 
      lineHeight: '0.92',
      fontVariantLigatures: 'none',
      WebkitTextSizeAdjust: '100%',
      backgroundImage: isAscended
        ? 'linear-gradient(180deg, #fff6cf 0%, #f6d379 34%, #d99b38 72%, #8a4b14 100%)'
        : 'linear-gradient(180deg, #ff8585 0%, #ef4444 36%, #b91c1c 74%, #6b0f12 100%)',
      backgroundOrigin: 'content-box',
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      color: 'transparent',
      textShadow: 'none',
      filter: isAscended
        ? 'drop-shadow(0 2px 4px rgba(10,4,2,0.85)) drop-shadow(0 0 2px rgba(10,4,2,0.65)) drop-shadow(0 0 10px rgba(245,180,55,0.42)) drop-shadow(0 0 22px rgba(185,28,28,0.28))'
        : 'drop-shadow(0 2px 4px rgba(10,4,2,0.85)) drop-shadow(0 0 2px rgba(10,4,2,0.65)) drop-shadow(0 0 10px rgba(239,68,68,0.38)) drop-shadow(0 0 20px rgba(127,29,29,0.28))'
    }}
    className={`${isAscended ? 'text-[#e5a93c]' : 'text-red-600'} font-normal lite-still animate-occult-pulse text-[11px] whitespace-pre inline-block text-left mx-auto select-none tracking-normal p-3 overflow-visible`}
  >
{`  ▀█████████▄   ▄██████▄  ███▄▄▄▄      ▄████████    ▄████████ 
    ███    ███ ███    ███ ███▀▀▀██▄   ███    ███   ███    ███ 
    ███    ███ ███    ███ ███   ███   ███    █▀    ███    █▀  
   ▄███▄▄▄██▀  ███    ███ ███   ███  ▄███▄▄▄       ███        
  ▀▀███▀▀▀██▄  ███    ███ ███   ███ ▀▀███▀▀▀     ▀███████████ 
    ███    ██▄ ███    ███ ███   ███   ███    █▄           ███ 
    ███    ███ ███    ███ ███   ███   ███    ███    ▄█    ███ 
  ▄█████████▀   ▀██████▀   ▀█   █▀    ██████████  ▄████████▀  `}
  </pre>
</div>

  {/* Persistent Discord Link (Cryptographically Gated) */}
   <a
     href={unlockedDiscordUrl || "#"}
     target={unlockedDiscordUrl ? "_blank" : undefined}
     rel={unlockedDiscordUrl ? "noopener noreferrer" : undefined}
     onClick={(e) => { e.stopPropagation(); handleDiscordClick(e); }}
     className={`fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 transition-transform duration-150 hover:scale-110 active:scale-95 cursor-pointer ${
       isAscended
         ? 'drop-shadow-[0_0_10px_rgba(245,185,66,0.62)]'
         : 'drop-shadow-[0_0_10px_rgba(239,68,68,0.6)]'
     }`}
     title={unlockedDiscordUrl ? "[SIDE HUSTLE]" : "[SEALED RITUAL]"}
   >
     <img
       src={discordGif}
       alt="Discord Community"
       className={`w-11 h-11 sm:w-14 sm:h-14 object-contain [image-rendering:pixelated] ${
         !unlockedDiscordUrl ? 'brightness-75 contrast-125 sepia-[0.3]' : ''
       }`}
     />
   </a>

   {/* Secret 3-Click Caverns of Tob Entry (Invisible Corner Hotspot) */}
   <div
     role="presentation"
     onClick={(e) => {
       e.stopPropagation();
       const now = Date.now();
       const recent = tobClicksRef.current.filter((t) => now - t < 1800);
       recent.push(now);
       tobClicksRef.current = recent;
       if (recent.length >= 3) {
         tobClicksRef.current = [];
         triggerSecretCavernsOfTob();
       }
     }}
     className="fixed bottom-0 left-0 z-40 w-10 h-10 opacity-0 select-none cursor-default"
   />

   {/* Occult Passcode Challenge Modal */}
   <MenuFade>{showDiscordPrompt && (
     <div
       onClick={(e) => e.stopPropagation()}
       className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 select-none animate-menu-fade-in"
     >
       <div className="relative w-full max-w-[360px] p-6 sm:p-7 bg-gradient-to-b from-[#170f0e] via-[#100909] to-[#090505] border border-[#5c3c2e]/90 shadow-[0_24px_60px_rgba(0,0,0,0.96),0_0_40px_rgba(127,29,29,0.22),inset_0_1px_0_rgba(255,224,180,0.08)] text-center overflow-hidden">
         {/* Inner Hairline Frame */}
         <div className="pointer-events-none absolute inset-[5px] border border-[#3a221c]/70" />

         {/* Corner Brass/Crimson Brackets */}
         <span className="pointer-events-none absolute top-2 left-2 w-2.5 h-2.5 border-t-2 border-l-2 border-[#a37d4c]/80" />
         <span className="pointer-events-none absolute top-2 right-2 w-2.5 h-2.5 border-t-2 border-r-2 border-[#a37d4c]/80" />
         <span className="pointer-events-none absolute bottom-2 left-2 w-2.5 h-2.5 border-b-2 border-l-2 border-[#a37d4c]/80" />
         <span className="pointer-events-none absolute bottom-2 right-2 w-2.5 h-2.5 border-b-2 border-r-2 border-[#a37d4c]/80" />

         {/* Subtle Crimson Candlelight Wash */}
         <div
           className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-64 h-36 rounded-full"
           style={{
             background: 'radial-gradient(circle, rgba(185,28,28,0.24) 0%, rgba(127,29,29,0.08) 55%, transparent 78%)',
           }}
         />

         <div className="relative z-10">
           <div className="flex items-center justify-center gap-2.5 mb-2">
             <div className="h-px w-8 bg-gradient-to-r from-transparent to-[#8f3028]/80" />
             <span className="font-mono text-[9px] uppercase tracking-[0.34em] text-red-400/80">
               秘密のパスワード
             </span>
             <div className="h-px w-8 bg-gradient-to-l from-transparent to-[#8f3028]/80" />
           </div>

           <h3 className="font-['Cinzel',_serif] text-lg sm:text-xl font-bold tracking-[0.2em] uppercase text-[#ebe0cc] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] mb-1.5">
             これについては誰かに聞いてみてください。
           </h3>
           <p className="font-mono text-[11px] text-[#a39081] mb-5 tracking-wide">
             秘密のパスワードを入力してください
           </p>

           <form onSubmit={handleAttemptUnlock} className="flex flex-col gap-3.5">
             <div className="relative">
               <input
                 type="password"
                 autoFocus
                 value={discordInput}
                 onChange={(e) => {
                   setDiscordInput(e.target.value);
                   setDiscordError(false);
                 }}
                 placeholder="• • • • • •"
                 className={`w-full px-4 py-2.5 bg-[#070404]/95 border font-mono ${
                   discordError
                     ? 'border-red-600/90 shadow-[0_0_16px_rgba(220,38,38,0.35),inset_0_2px_8px_rgba(0,0,0,0.9)] animate-shake'
                     : 'border-[#3d2720] focus:border-[#b88b52] shadow-[inset_0_2px_10px_rgba(0,0,0,0.95)] focus:shadow-[0_0_16px_rgba(185,28,28,0.25),inset_0_2px_10px_rgba(0,0,0,0.95)]'
                 } text-[#f3dfb8] placeholder:text-[#4f3a32] text-center tracking-[0.35em] text-xs outline-none transition-all`}
               />
             </div>

             {discordError && (
               <span
                 style={{ textShadow: '0 0 8px rgba(239, 68, 68, 0.5)' }}
                 className="font-mono text-[10px] text-red-500 font-bold uppercase tracking-[0.2em]"
               >
                 次はもっとうまくいくといいですね
               </span>
             )}

             <div className="flex gap-3 justify-center mt-2">
               <button
                type="submit"
                onPointerDown={startScrabbleHold}
                onPointerUp={cancelScrabbleHold}
                onPointerLeave={cancelScrabbleHold}
                onPointerCancel={cancelScrabbleHold}
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => {
                  if (scrabbleWasLongPressRef.current || scrabbleHoldTriggeredRef.current) {
                    e.preventDefault();
                    e.stopPropagation();
                    scrabbleWasLongPressRef.current = false;
                  }
                }}
                style={
                  scrabbleHoldGlow > 0
                    ? {
                        boxShadow: `0 0 ${(10 + scrabbleHoldGlow * 24).toFixed(1)}px rgba(251, 191, 36, ${(0.3 + scrabbleHoldGlow * 0.65).toFixed(2)}), 0 0 ${(16 + scrabbleHoldGlow * 34).toFixed(1)}px rgba(220, 38, 38, ${(0.35 + scrabbleHoldGlow * 0.6).toFixed(2)})`,
                        filter: `brightness(${(1 + scrabbleHoldGlow * 0.65).toFixed(2)})`,
                        transition: 'none',
                      }
                    : undefined
                }
                className="flex-1 py-2 px-4 bg-gradient-to-b from-[#3d1414] to-[#220909] hover:from-[#521a1a] hover:to-[#2e0c0c] border border-[#8f3028]/90 hover:border-[#d49a6a]/90 text-[#f3dfb8] hover:text-white font-['Cinzel',_serif] font-bold text-xs uppercase tracking-[0.22em] shadow-[0_4px_14px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,200,160,0.12)] active:translate-y-[1px] transition-all cursor-pointer touch-none select-none"
              >
                ロック解除
              </button>
               <button
                 type="button"
                 onClick={closeDiscordPrompt}
                 className="px-4 py-2 bg-[#110b0a]/90 hover:bg-[#1c1210] border border-[#3a2620] hover:border-[#6e4c3b] text-[#8f7b6e] hover:text-[#d6c2a5] font-mono text-[11px] uppercase tracking-[0.2em] active:translate-y-[1px] transition-all cursor-pointer"
               >
                 終了
               </button>
             </div>
           </form>
         </div>
       </div>
     </div>
   )}</MenuFade>

{introPhase === 'menu' && (
            <div
              ref={menuRef}
              onFocus={(e) => {
                if (e.target instanceof HTMLButtonElement) markRef.current = e.target;
              }}
              className="flex flex-col items-center justify-center w-full"
              style={{ animation: isReturning ? undefined : 'splashMenuRise 0.55s ease-out forwards', background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.3) 45%, transparent 72%)' }}
            >
            {/* Ritual Action Button */}
            <button
              disabled={!isRitualReady}
              onClick={() => {
                if (!isRitualReady) return;
              ChiptuneAudio.init();
              playSound('ritual_begin');
                try {
                  ChiptuneAudio.init();
                  ChiptuneAudio.playAmbient();
                } catch (e) {
                  console.warn("Audio autostart blocked:", e);
                }
                setAudioEnabled(true);
                if (isMegastructureLocked && onResumeMegastructure) {
                  onResumeMegastructure();
                  return;
                }
                if (savedRunExists) {
                  setShowContinueModal(true);
                } else {
                  if (hasCompletedTutorial || !startTutorialDuel) { setScreen('DECK_SELECT'); } else { startTutorialDuel(); }
                }
              }}
              className={`group mt-3 sm:mt-5 bg-transparent border-0 p-1 focus:outline-none transition-all duration-300 flex flex-col items-center justify-center overflow-visible ${
                isRitualReady
                  ? 'cursor-pointer opacity-100 hover:scale-105 focus-visible:scale-105 focus-visible:brightness-125 active:scale-95'
                  : 'cursor-wait opacity-45 grayscale'
              }`}
            >
              <pre 
                style={{ 
                  fontFamily: '"ArtMono", "DejaVu Sans Mono", monospace', 
                  letterSpacing: '0px', 
                  lineHeight: '0.92',
                  fontVariantLigatures: 'none',
                  WebkitTextSizeAdjust: '100%',
                  backgroundImage: isAscended
                    ? 'linear-gradient(180deg, #fde68a 0%, #e5a93c 50%, #92400e 100%)'
                    : 'linear-gradient(180deg, #fca5a5 0%, #dc2626 50%, #7f1d1d 100%)',
                  backgroundOrigin: 'content-box',
                  WebkitBackgroundClip: 'text',
                  backgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  color: 'transparent',
                  textShadow: 'none',
                  filter: isAscended
                    ? 'drop-shadow(0 1.5px 3px rgba(10,4,2,0.85)) drop-shadow(0 0 1.5px rgba(10,4,2,0.6)) drop-shadow(0 0 7px rgba(245,178,52,0.38))'
                    : 'drop-shadow(0 1.5px 3px rgba(10,4,2,0.85)) drop-shadow(0 0 1.5px rgba(10,4,2,0.6)) drop-shadow(0 0 7px rgba(239,68,68,0.35))'
                }} 
                className={`${isAscended ? 'text-[#d99b38] group-hover:text-[#fde68a]' : 'text-red-600 group-hover:text-red-400'} font-normal lite-still animate-occult-pulse text-[8.5px] whitespace-pre select-none p-2 overflow-visible group-hover:brightness-125 transition-[filter] duration-200`}
              >
{`          ▀█████████▄   ▄████████    ▄██████▄   ▄█  ███▄▄▄▄           ▄████████  ▄█     ███     ███    █▄     ▄████████  ▄█       
           ███    ███  ███    ███   ███    ███ ███  ███▀▀▀██▄        ███    ███ ███ ▀█████████▄ ███    ███   ███    ███ ███       
           ███    ███  ███    █▀    ███    █▀  ███▌ ███   ███        ███    ███ ███▌   ▀███▀▀██ ███    ███   ███    ███ ███       
          ▄███▄▄▄██▀  ▄███▄▄▄      ▄███        ███▌ ███   ███       ▄███▄▄▄▄██▀ ███▌    ███   ▀ ███    ███   ███    ███ ███       
         ▀▀███▀▀▀██▄ ▀▀███▀▀▀     ▀▀███ ████▄  ███▌ ███   ███      ▀▀███▀▀▀▀▀   ███▌    ███     ███    ███ ▀███████████ ███       
           ███    ██▄  ███    █▄    ███    ███ ███  ███   ███      ▀███████████ ███     ███     ███    ███   ███    ███ ███       
           ███    ███  ███    ███   ███    ███ ███  ███   ███        ███    ███ ███     ███     ███    ███   ███    ███ ███▌    ▄ 
         ▄█████████▀   ██████████   ████████▀  █▀    ▀█   █▀         ███    ███ █▀     ▄████▀   ████████▀    ███    █▀  █████▄▄██ 
                                                                     ███    ███                                             ▀     `}
    </pre>
    <span
                aria-hidden="true"
                className={`pointer-events-none -mt-1 h-px w-0 transition-all duration-300 group-focus-visible:w-2/5 ${
                  isAscended ? 'bg-[#f6d379]/85' : 'bg-red-400/80'
                }`}
                style={{ boxShadow: isAscended ? '0 0 8px rgba(245,196,81,0.85)' : '0 0 8px rgba(239,68,68,0.8)' }}
              />
    {!isRitualReady && (
                <span className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.25em] text-amber-400/80 animate-pulse">
                  [ Kindling Altar... {ritualReadyProgress}% ]
                </span>
              )}
        </button>

        {isRitualReady && (
          <div className="mt-4 sm:mt-5 flex items-center justify-center gap-6 sm:gap-9">
            <button
              type="button"
              onClick={() => setArchiveModalTab('COMPENDIUM')}
              className="group relative px-1 py-1 bg-transparent border-0 focus:outline-none transition-transform duration-150 active:scale-95"
            >
              <span
                className={`block font-['Cinzel',_serif] text-[12px] sm:text-[14px] font-bold uppercase tracking-[0.4em] transition-all duration-300 ${
                  isAscended
                    ? 'text-[#d8ac5e]/80 group-hover:text-[#fef0c7] group-focus-visible:text-[#fef0c7]'
                    : 'text-red-500/70 group-hover:text-red-300 group-focus-visible:text-red-300'
                }`}
                style={{
                  textShadow: isAscended
                    ? '0 0 0.4em rgba(0,0,0,0.95), 0 0 12px rgba(217,154,48,0.5)'
                    : '0 0 0.4em rgba(0,0,0,0.95), 0 0 12px rgba(185,28,28,0.45)',
                }}
              >
                Compendium
              </span>
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute left-1/2 -bottom-0.5 h-px w-0 -translate-x-1/2 transition-all duration-300 group-hover:w-full group-focus-visible:w-full ${
                  isAscended ? 'bg-[#f6d379]/85' : 'bg-red-400/80'
                }`}
                style={{
                  boxShadow: isAscended
                    ? '0 0 8px rgba(245,196,81,0.85)'
                    : '0 0 8px rgba(239,68,68,0.8)',
                }}
              />
            </button>
            <span
              aria-hidden="true"
              className="animate-occult-pulse select-none pointer-events-none block w-[7px] h-[12px] sm:w-[8px] sm:h-[14px]"
              style={{
                background: isAscended
                  ? 'radial-gradient(ellipse at 50% 70%, #fffbeb 0%, #fde047 36%, #d97706 62%, rgba(180,83,9,0.0) 80%)'
                  : 'radial-gradient(ellipse at 50% 70%, #ffd9a0 0%, #ef4444 40%, rgba(127,29,29,0.0) 75%)',
                borderRadius: '50% 50% 50% 50% / 65% 65% 35% 35%',
                filter: isAscended
                  ? 'drop-shadow(0 0 7px rgba(250,204,21,0.92))'
                  : 'drop-shadow(0 0 6px rgba(239,68,68,0.9))',
              }}
            />
            <button
              type="button"
              onClick={() => setArchiveModalTab('LEDGER')}
              className="group relative px-1 py-1 bg-transparent border-0 focus:outline-none transition-transform duration-150 active:scale-95"
            >
              <span
                className={`block font-['Cinzel',_serif] text-[12px] sm:text-[14px] font-bold uppercase tracking-[0.4em] transition-all duration-300 ${
                  isAscended
                    ? 'text-[#d8ac5e]/80 group-hover:text-[#fef0c7] group-focus-visible:text-[#fef0c7]'
                    : 'text-red-500/70 group-hover:text-red-300 group-focus-visible:text-red-300'
                }`}
                style={{
                  textShadow: isAscended
                    ? '0 0 0.4em rgba(0,0,0,0.95), 0 0 12px rgba(217,154,48,0.5)'
                    : '0 0 0.4em rgba(0,0,0,0.95), 0 0 12px rgba(185,28,28,0.45)',
                }}
              >
                Ledger
              </span>
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute left-1/2 -bottom-0.5 h-px w-0 -translate-x-1/2 transition-all duration-300 group-hover:w-full group-focus-visible:w-full ${
                  isAscended ? 'bg-[#f6d379]/85' : 'bg-red-400/80'
                }`}
                style={{
                  boxShadow: isAscended
                    ? '0 0 8px rgba(245,196,81,0.85)'
                    : '0 0 8px rgba(239,68,68,0.8)',
                }}
              />
            </button>
            <span
              aria-hidden="true"
              className="animate-occult-pulse select-none pointer-events-none block w-[7px] h-[12px] sm:w-[8px] sm:h-[14px]"
              style={{
                background: isAscended
                  ? 'radial-gradient(ellipse at 50% 70%, #fffbeb 0%, #fde047 36%, #d97706 62%, rgba(180,83,9,0.0) 80%)'
                  : 'radial-gradient(ellipse at 50% 70%, #ffd9a0 0%, #ef4444 40%, rgba(127,29,29,0.0) 75%)',
                borderRadius: '50% 50% 50% 50% / 65% 65% 35% 35%',
                filter: isAscended
                  ? 'drop-shadow(0 0 7px rgba(250,204,21,0.92))'
                  : 'drop-shadow(0 0 6px rgba(239,68,68,0.9))',
              }}
            />
            {(() => {
              const arenaUnlocked = isCompendiumComplete(archive);
              return (
                <button
                  type="button"
                  disabled={!arenaUnlocked}
                  title={
                    arenaUnlocked
                      ? 'Enter the Creature Arena'
                      : 'Sealed — Complete 100% of the Compendium to unlock Arena'
                  }
                  onClick={() => {
                    if (!arenaUnlocked) return;
                    try { playSound('bone'); } catch {}
                    setAudioEnabled(true);
                    setScreen('CREATURE_ARENA');
                  }}
                  className={`group relative px-1 py-1 bg-transparent border-0 focus:outline-none transition-transform duration-150 ${
                    arenaUnlocked
                      ? 'active:scale-95 cursor-pointer'
                      : 'opacity-40 cursor-not-allowed'
                  }`}
                >
                  <span
                    className={`block font-['Cinzel',_serif] text-[12px] sm:text-[14px] font-bold uppercase tracking-[0.4em] transition-all duration-300 ${
                      !arenaUnlocked
                        ? 'text-stone-500'
                        : isAscended
                          ? 'text-[#d8ac5e]/80 group-hover:text-[#fef0c7] group-focus-visible:text-[#fef0c7]'
                          : 'text-red-500/70 group-hover:text-red-300 group-focus-visible:text-red-300'
                    }`}
                    style={{
                      textShadow: !arenaUnlocked
                        ? '0 0 0.4em rgba(0,0,0,0.95)'
                        : isAscended
                          ? '0 0 0.4em rgba(0,0,0,0.95), 0 0 12px rgba(217,154,48,0.5)'
                          : '0 0 0.4em rgba(0,0,0,0.95), 0 0 12px rgba(185,28,28,0.45)',
                    }}
                  >
                    {arenaUnlocked ? 'Arena' : 'Arena 🔒'}
                  </span>
                  {arenaUnlocked && (
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute left-1/2 -bottom-0.5 h-px w-0 -translate-x-1/2 transition-all duration-300 group-hover:w-full group-focus-visible:w-full ${
                        isAscended ? 'bg-[#f6d379]/85' : 'bg-red-400/80'
                      }`}
                      style={{
                        boxShadow: isAscended
                          ? '0 0 8px rgba(245,196,81,0.85)'
                          : '0 0 8px rgba(239,68,68,0.8)',
                      }}
                    />
                  )}
                </button>
              );
            })()}
          </div>
        )}
            </div>
          )}
      </div>
    </div>

  {/* =========================================================================
      CONTINUE / SEVER RUN RELIQUARY MODAL
     ========================================================================= */}
  <MenuFade>{showContinueModal && (
    <div
      ref={resumeDialogRef}
      onPointerMove={onPointerMove}
      onClick={() => setShowContinueModal(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Resume Expedition"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/86 backdrop-blur-[4px] p-4 font-mono select-none"
    >
      <RitualReliquaryShell
        variant="crimson"
        onClick={(e) => e.stopPropagation()}
        className="animate-sigil-modal-in w-full max-w-[440px]"
      >
        <div className="relative z-10 px-6 sm:px-8 pt-6 pb-6 text-center flex flex-col items-center">
          {/* Sculpted Wax & Brass Thread Medallion */}
          <div className="relative mb-3.5 w-14 h-14 rounded-full bg-[#130908] border border-[#b08749]/85 shadow-[inset_0_2px_10px_rgba(0,0,0,0.95),0_0_22px_rgba(185,28,28,0.34)] flex items-center justify-center">
            <div className="absolute inset-[4px] rounded-full border border-dashed border-[#c49a5c]/45 pointer-events-none" />
            <svg viewBox="0 0 32 32" className="w-7 h-7" fill="none" aria-hidden="true">
              <path d="M 6 24 C 11 19, 13 13, 18 11 C 21 10, 24 12, 26 8" stroke="#ef4444" strokeWidth="1.9" strokeLinecap="round" />
              <path d="M 9 8 L 23 22" stroke="#e5c185" strokeWidth="2" strokeLinecap="round" />
              <path d="M 21 20 L 24.5 23.5" stroke="#f5e6c8" strokeWidth="1.4" strokeLinecap="round" />
              <ellipse cx="10.5" cy="9.5" rx="2.2" ry="1.1" transform="rotate(45 10.5 9.5)" fill="#160708" stroke="#e5c185" strokeWidth="1.1" />
            </svg>
          </div>

          {/* Engraved Header */}
          <div className="flex items-center justify-center gap-2.5 mb-1">
            <div className="h-px w-8 sm:w-12 bg-gradient-to-r from-transparent to-[#c49a5c]/70" />
            <span className="text-[9.5px] font-['Cinzel',_serif] font-bold text-[#e2be7d] uppercase tracking-[0.28em]">
              ◆ Occult Seal Detected ◆
            </span>
            <div className="h-px w-8 sm:w-12 bg-gradient-to-l from-transparent to-[#c49a5c]/70" />
          </div>

          <h3
            className="font-['Cinzel',_serif] text-xl sm:text-2xl font-bold text-[#f5e6c8] uppercase tracking-[0.2em]"
            style={{ textShadow: '0 2px 10px rgba(0,0,0,0.98)' }}
          >
            Resume Expedition?
          </h3>

          {/* Recessed Lore Plaque */}
          <div className="relative w-full mt-4 mb-5 px-4 py-3 bg-[#0c0707]/85 border border-[#4a3322]/80 shadow-[inset_0_2px_10px_rgba(0,0,0,0.92)]">
            <span className="pointer-events-none absolute top-0.5 left-0.5 w-2 h-2 border-t border-l border-[#b08749]/50" />
            <span className="pointer-events-none absolute top-0.5 right-0.5 w-2 h-2 border-t border-r border-[#b08749]/50" />
            <span className="pointer-events-none absolute bottom-0.5 left-0.5 w-2 h-2 border-b border-l border-[#b08749]/50" />
            <span className="pointer-events-none absolute bottom-0.5 right-0.5 w-2 h-2 border-b border-r border-[#b08749]/50" />
            <p className="text-[11.5px] text-[#d8c7ae]/92 font-mono leading-relaxed">
              A bound thread lingers upon this altar. Resume your descent into the dark, or sever the thread and begin anew?
            </p>
          </div>

          {/* Action Stack */}
          <div className="w-full flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleContinueRun}
              className="focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[3px] focus-visible:outline-[#f4d78b] relative w-full py-2.5 px-5 bg-gradient-to-b from-[#341410] to-[#1a0908] hover:from-[#471b16] hover:to-[#240d0b] active:translate-y-[1px] border border-[#c49a5c]/90 hover:border-[#f4d78b] rounded-[2px] shadow-[0_6px_18px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(244,215,139,0.16)] font-['Cinzel',_serif] font-bold text-xs uppercase tracking-[0.22em] text-[#f5e3be] hover:text-white transition-all cursor-pointer"
            >
              Resume Expedition
            </button>

            <button
              type="button"
              onClick={() => {
                severRun();
                setShowContinueModal(false);
                if (hasCompletedTutorial || !startTutorialDuel) { setScreen('DECK_SELECT'); } else { startTutorialDuel(); }
              }}
              className="focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[3px] focus-visible:outline-[#f4d78b] relative w-full py-2.5 px-5 bg-gradient-to-b from-[#23090b] to-[#130506] hover:from-[#360d10] hover:to-[#1d0709] active:translate-y-[1px] border border-[#7f1d1d]/85 hover:border-red-500/90 rounded-[2px] shadow-[0_4px_14px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(248,113,113,0.1)] font-['Cinzel',_serif] font-bold text-[11px] uppercase tracking-[0.18em] text-red-300/95 hover:text-red-100 transition-all cursor-pointer"
            >
              <ShakyText text="Sever Thread (New Game)" />
            </button>

            <button
              type="button"
              onClick={() => setShowContinueModal(false)}
              className="focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[3px] focus-visible:outline-[#f4d78b] mt-1 px-3 py-1.5 text-[10px] font-['Cinzel',_serif] font-bold text-[#a89275] hover:text-[#f2dfc0] uppercase tracking-[0.24em] transition-colors cursor-pointer"
            >
              ← Back to Title
            </button>
          </div>
        </div>
      </RitualReliquaryShell>
    </div>
  )}</MenuFade>
    </>
  );
}
