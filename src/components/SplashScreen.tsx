import React from 'react';
import { getAllCompendiumCardNames, getAllCompendiumSigilNames, hasBeatenFinalBoss, isCompendiumComplete } from '../data/archive';
import { ChiptuneAudio , playSound } from '../audio/ChiptuneAudio';
import { ShakyText } from './ShakyText';
import { MenuFade } from './MenuFade';
import { RitualReliquaryShell } from './BattleFlankUI';
import GameSettings, { SettingSwitch } from './GameSettings';
import { getDesktopVersion } from '../utils/desktopRuntime';
import { isBrowserKey } from '../hooks/useScreenTransition';
import TitleBackdrop from './title/TitleBackdrop';
import { MENU, menuRow, wordBox, type StageBox, type TitlePhase } from './title/titleLayout';
import type { TitleScene } from './title/titleScene';
import { warmUpDuel } from './title/duelWarmup';
import { noteMs, playArrival, playChoice, playNextNote, playSealed, playThreadsCut } from './title/titleTune';

export interface SplashScreenProps {
  discordGif: any;
  severRun: () => void;
  discordError: any;
  discordInput: any;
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
  setShowDiscordPrompt: any;
  showDiscordPrompt: any;
  unlockedDiscordUrl: any;
  isAscended?: boolean;
  isMegastructureLocked?: boolean;
  onResumeMegastructure?: () => void;
  /** Lite Mode: the title is a still picture */
  liteMode?: boolean;
  toggleLiteMode: () => void;
  /** Velvet Tide on the Ascended title, rather than the title's own music */
  ascendedMusic: boolean;
  toggleAscendedMusic: () => void;
  musicVol: number;
  setMusicVol: (volume: number) => void;
  sfxVol: number;
  setSfxVol: (volume: number) => void;
}

/** A line of the menu, each hung on the thread of one finger */
interface TitleDoor {
  id: 'resume' | 'begin' | 'sever' | 'compendium' | 'ledger' | 'arena' | 'options';
  label: string;
  /** Red, and its letters will not keep still: this one costs something */
  dire?: boolean;
  hint: string;
  sealed?: boolean;
  open: () => void;
}

/** A click on BONES moves the camera, and BONES with it. Its place on the title goes on counting for as long as three clicks may take. */
const TRIPLE_CLICK_MS = 1800;
/** The threads part and the logo starts to fall before the smoke comes */
const CUT_MS = 950;

const boxStyle = ({ left, top, width, height }: StageBox): React.CSSProperties => ({ left, top, width, height });

/** Set once the title menu has been reached; lasts as long as the page */
let introSeen = false;

export default function SplashScreen({
  discordGif,
  severRun,
  discordError,
  discordInput,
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
  setShowDiscordPrompt,
  showDiscordPrompt,
  unlockedDiscordUrl,
  isAscended = false,
  isMegastructureLocked = false,
  onResumeMegastructure,
  liteMode = false,
  toggleLiteMode,
  ascendedMusic,
  toggleAscendedMusic,
  musicVol,
  setMusicVol,
  sfxVol,
  setSfxVol,
}: SplashScreenProps) {
  // His arrival is seen once; coming back from a run or another mode leads straight to the menu
  const [isReturning] = React.useState(introSeen);
  const [phase, setPhase] = React.useState<TitlePhase>(isReturning ? 'menu' : 'arrival');
  const [isBackdropUp, setIsBackdropUp] = React.useState(false);
  React.useEffect(() => {
    if (phase === 'menu') introSeen = true;
  }, [phase]);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const sceneRef = React.useRef<TitleScene | null>(null);
  /** The threads' tune is in the key and the time of the music under it */
  const isVelvet = isAscended && ascendedMusic;
  const [isOptionsOpen, setIsOptionsOpen] = React.useState(false);
  /** Asked whether the saved run may really end */
  const [isSevering, setIsSevering] = React.useState(false);
  const isPanelOpen = isOptionsOpen || isSevering;
  const [appVersion, setAppVersion] = React.useState<string | null>(null);
  React.useEffect(() => {
    let here = true;
    void getDesktopVersion().then((v) => {
      if (here) setAppVersion(v);
    });
    return () => {
      here = false;
    };
  }, []);
  const optionsRef = React.useRef<HTMLDivElement>(null);
  const severRef = React.useRef<HTMLDivElement>(null);
  /** The threads are cut and the next screen is on its way */
  const [isLeaving, setIsLeaving] = React.useState(false);
  // Once he has risen the painting covers everything, and there is time to spare the first duel its freeze
  const mayWarmUp = isBackdropUp && isRitualReady && phase !== 'arrival' && !isLeaving;
  React.useEffect(() => (mayWarmUp && rootRef.current ? warmUpDuel(rootRef.current) : undefined), [mayWarmUp]);

  const [ampHoldGlow, setAmpHoldGlow] = React.useState(0);
  const ampHoldStartRef = React.useRef<number | null>(null);
  const ampHoldRafRef = React.useRef<number | null>(null);
  const ampHoldTriggeredRef = React.useRef(false);
  const ampWasLongPressRef = React.useRef(false);
  const nachtClicksRef = React.useRef<number[]>([]);
  const tobClicksRef = React.useRef<number[]>([]);
  const howdahClicksRef = React.useRef<number[]>([]);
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

  const startAmpHold = React.useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();
    if (ampHoldRafRef.current !== null) {
      window.cancelAnimationFrame(ampHoldRafRef.current);
    }
    ampHoldTriggeredRef.current = false;
    ampWasLongPressRef.current = false;
    ampHoldStartRef.current = e.timeStamp;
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
  // Every hold is judged by when the finger came down and went up: a slow machine may draw no frame in time
  const endAmpHold = (e: React.PointerEvent) => {
    const isDone = ampHoldStartRef.current !== null && e.timeStamp - ampHoldStartRef.current >= 4000;
    if (isDone) {
      ampHoldTriggeredRef.current = true;
      ampWasLongPressRef.current = true;
      setAmpHoldGlow(1);
    }
    cancelAmpHold();
    if (isDone) triggerSecretBoneStud();
  };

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
  const triggerSecretCavernsOfTob = React.useCallback(() => {
    try { playSound('stone_move'); } catch {}
    setAudioEnabled(true);
    setScreen('CAVERNS_OF_TOB');
  }, [setAudioEnabled, setScreen]);
  const triggerSecretHowdah = React.useCallback(() => {
    try { playSound('bell'); } catch {}
    setAudioEnabled(true);
    setScreen('HOWDAH');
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
    scrabbleHoldStartRef.current = e.timeStamp;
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

  // Judged by when the finger came down and went up: a slow machine may draw no frame in time
  const endScrabbleHold = (e: React.PointerEvent) => {
    const isDone = scrabbleHoldStartRef.current !== null && e.timeStamp - scrabbleHoldStartRef.current >= 4000;
    if (isDone) {
      scrabbleHoldTriggeredRef.current = true;
      scrabbleWasLongPressRef.current = true;
      setScrabbleHoldGlow(0);
    }
    cancelScrabbleHold();
    if (isDone) triggerSecretScrabble();
  };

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
      } else if (e.altKey && e.shiftKey && (e.key === 'Q' || e.key === 'q')) {
        e.preventDefault();
        triggerSecretCavernsOfTob();
      } else if (e.altKey && e.shiftKey && (e.key === 'H' || e.key === 'h')) {
        e.preventDefault();
        triggerSecretHowdah();
      }
    };
    window.addEventListener('keydown', onSecretShortcut);
    return () => window.removeEventListener('keydown', onSecretShortcut);
  }, [triggerSecretBoneStud, triggerSecretNachtCoop, triggerSecretCavernsOfTob, triggerSecretHowdah]);

  const enterMenu = () => {
    if (phase !== 'title' || showDiscordPrompt) return;
    setPhase('menu');
    try {
      ChiptuneAudio.init();
      const ctx: AudioContext | null = ChiptuneAudio.ctx;
      const awake = ctx && ctx.state !== 'running' ? ctx.resume() : Promise.resolve();
      void awake.then(() => playArrival(isVelvet)).catch(() => {});
    } catch {}
  };
  /** Any key or click: past his arrival, then into the menu */
  const moveOn = () => {
    if (phase === 'title') enterMenu();
    else if (phase === 'arrival' && isBackdropUp) setPhase('title');
  };

  const cutTimerRef = React.useRef<number | null>(null);
  React.useEffect(() => () => {
    if (cutTimerRef.current !== null) window.clearTimeout(cutTimerRef.current);
  }, []);
  /** A new expedition: the threads are cut, and the logo falls. A saved run ends only then, with the menu gone. */
  const setOut = () =>
    leaveBy(() => {
      if (savedRunExists) severRun();
      if (hasCompletedTutorial || !startTutorialDuel) { setScreen('DECK_SELECT'); } else { startTutorialDuel(); }
    });
  /** The first duel once more, from Options. A saved run stays as it is. */
  const replayTutorial = () => {
    if (isLeaving || !startTutorialDuel) return;
    setIsOptionsOpen(false);
    leaveBy(startTutorialDuel);
  };
  const leaveBy = (go: () => void) => {
    setIsLeaving(true);
    if (!sceneRef.current) {
      go();
      return;
    }
    sceneRef.current.cutThreads();
    playThreadsCut();
    cutTimerRef.current = window.setTimeout(go, CUT_MS);
  };

  const wakeAudio = () => {
    ChiptuneAudio.init();
    playSound('ritual_begin');
    try {
      ChiptuneAudio.playAmbient();
    } catch (e) {
      console.warn("Audio autostart blocked:", e);
    }
    setAudioEnabled(true);
  };

  // The Arena is not spoken of before the Ossifex has fallen once; the Compendium still seals it after that
  const arenaKnown = hasBeatenFinalBoss(archive);
  const arenaUnlocked = isCompendiumComplete(archive);
  const compendium = React.useMemo(() => {
    const cards = getAllCompendiumCardNames();
    const sigils = getAllCompendiumSigilNames();
    const seen = new Set<string>([...(archive?.seenCards ?? []), ...(archive?.seenSigils ?? [])]);
    return { found: [...cards, ...sigils].filter((name) => seen.has(name)).length, all: cards.length + sigils.length };
  }, [archive]);

  // The menu does not change any more once the player has chosen
  const hadRunRef = React.useRef(savedRunExists);
  if (!isLeaving) hadRunRef.current = savedRunExists;
  const hasRun = hadRunRef.current;
  const doors: TitleDoor[] = [];
  if (isMegastructureLocked && onResumeMegastructure) {
    doors.push({
      id: 'resume',
      label: 'Resume Expedition',
      hint: 'The Megastructure still holds you',
      open: () => {
        wakeAudio();
        onResumeMegastructure();
      },
    });
  } else {
    const begin = () => {
      wakeAudio();
      setOut();
    };
    if (hasRun) {
      doors.push(
        {
          id: 'resume',
          label: 'Resume Expedition',
          hint: 'Your expedition is waiting',
          open: () => {
            wakeAudio();
            handleContinueRun();
          },
        },
        { id: 'sever', label: 'Sever Thread (New Game)', dire: true, hint: 'End your saved expedition and begin another', open: () => setIsSevering(true) },
      );
    } else {
      doors.push({ id: 'begin', label: 'Begin Ritual', hint: 'Set out on a new expedition', open: begin });
    }
  }
  doors.push(
    {
      id: 'compendium',
      label: 'Compendium',
      hint: `Beasts and crests met so far: ${compendium.found} of ${compendium.all}`,
      open: () => setArchiveModalTab('COMPENDIUM'),
    },
    { id: 'ledger', label: 'Ledger', hint: 'Your deeds and achievements', open: () => setArchiveModalTab('LEDGER') },
  );
  if (arenaKnown) {
    doors.push({
      id: 'arena',
      label: 'Arena',
      hint: arenaUnlocked ? 'Set creature against creature' : `Sealed until the Compendium is complete: ${compendium.found} of ${compendium.all}`,
      sealed: !arenaUnlocked,
      open: () => {
        try { playSound('bone'); } catch {}
        setAudioEnabled(true);
        setScreen('CREATURE_ARENA');
      },
    });
  }
  doors.push({ id: 'options', label: 'Options', hint: 'Sound and Lite Mode', open: () => setIsOptionsOpen(true) });

  // The line his finger is on. The first one is his choice, every other one the player's, and that plays a note.
  const [choice, setChoice] = React.useState({ row: 0, quiet: true });
  const pick = Math.min(choice.row, doors.length - 1);
  const choose = (row: number) => {
    if (row === pick || isLeaving) return;
    setChoice({ row, quiet: false });
    playNextNote(isVelvet);
  };
  const openDoor = (row: number) => {
    const door = doors[row];
    if (!door || !isRitualReady || isLeaving) return;
    if (door.sealed) {
      sceneRef.current?.tug(row, 3);
      playSealed(isVelvet);
      return;
    }
    sceneRef.current?.tug(row, 4);
    playChoice(isVelvet);
    door.open();
  };

  /** The last thing used was the keyboard, so the title shows where it stands */
  const usingKeysRef = React.useRef(false);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const rowButtons = () => Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);

  const panelParts = () => Array.from((isSevering ? severRef : optionsRef).current?.querySelectorAll<HTMLElement>('input, button') ?? []);

  const moveFocusTo = (el: HTMLElement | undefined) => {
    if (!el || el === document.activeElement) return;
    el.focus({ preventScroll: true });
  };

  // A held arrow walks the lines at the tune's own tempo, not at the keyboard's repeat rate. A tap answers at once.
  const heldRef = React.useRef<{ key: string; timer: number } | null>(null);
  const lastStepRef = React.useRef(0);
  const isArchiveOpen = () => !!document.querySelector('[data-archive-modal="true"][role="dialog"]:not([inert])');
  const letGo = () => {
    if (heldRef.current) window.clearInterval(heldRef.current.timer);
    heldRef.current = null;
  };
  const stepLine = (key: string) => {
    const buttons = rowButtons();
    if (phase !== 'menu' || isLeaving || isPanelOpen || showDiscordPrompt || !buttons.length || isArchiveOpen()) return letGo();
    moveFocusTo(buttons[(pick + (key === 'ArrowUp' ? -1 : 1) + buttons.length) % buttons.length]);
  };
  const stepLineRef = React.useRef(stepLine);
  stepLineRef.current = stepLine;
  React.useEffect(() => {
    const onRelease = (e: KeyboardEvent) => e.key === heldRef.current?.key && letGo();
    const onOther = (e: KeyboardEvent) => e.key !== heldRef.current?.key && letGo();
    window.addEventListener('keyup', onRelease, true);
    window.addEventListener('keydown', onOther, true);
    window.addEventListener('pointerdown', letGo, true);
    window.addEventListener('blur', letGo);
    return () => {
      letGo();
      window.removeEventListener('keyup', onRelease, true);
      window.removeEventListener('keydown', onOther, true);
      window.removeEventListener('pointerdown', letGo, true);
      window.removeEventListener('blur', letGo);
    };
  }, []);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isBrowserKey(e) || ['Shift', 'CapsLock', 'NumLock'].includes(e.key)) return;
      if (!showDiscordPrompt) usingKeysRef.current = true;
      if (e.key === 'Escape') {
        // Whatever this closes hands the keyboard back to the line it was opened from
        requestAnimationFrame(() => {
          if (document.activeElement === document.body) rowButtons()[pick]?.focus({ preventScroll: true });
        });
      }
      if (e.defaultPrevented) return;
      if (showDiscordPrompt) {
        if (e.key === 'Escape') closeDiscordPrompt();
        return;
      }
      if (isArchiveOpen()) return;

      if (phase !== 'menu') {
        if (e.key === 'Tab') return;
        e.preventDefault();
        if (!e.repeat) moveOn();
        return;
      }

      if (e.key === 'Tab' || isPanelOpen) {
        if (e.repeat && ['Tab', 'ArrowUp', 'ArrowDown'].includes(e.key) && performance.now() - lastStepRef.current < noteMs(isVelvet)) {
          e.preventDefault();
          return;
        }
        lastStepRef.current = performance.now();
      }

      const active = document.activeElement as HTMLElement | null;
      if (isPanelOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setIsOptionsOpen(false);
          setIsSevering(false);
          return;
        }
        const isRow = isSevering && (e.key === 'ArrowLeft' || e.key === 'ArrowRight');
        const back = e.key === 'ArrowUp' || (isRow && e.key === 'ArrowLeft') || (e.key === 'Tab' && e.shiftKey);
        if (!back && !isRow && e.key !== 'ArrowDown' && e.key !== 'Tab') return; // left and right move a slider by themselves
        e.preventDefault();
        const parts = panelParts();
        const at = parts.indexOf(active as HTMLElement);
        moveFocusTo(parts[at < 0 ? 0 : (at + (back ? -1 : 1) + parts.length) % parts.length]);
        return;
      }

      const buttons = rowButtons();
      if (!buttons.length) return;
      const isIdle = !active || active === document.body;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (e.repeat) return; // the timer below keeps the beat
        const { key } = e;
        letGo();
        stepLine(key);
        heldRef.current = { key, timer: window.setInterval(() => stepLineRef.current(key), noteMs(isVelvet)) };
      } else if ((e.key === 'Enter' || e.key === ' ') && isIdle && !e.repeat) {
        e.preventDefault();
        buttons[pick]?.focus({ preventScroll: true });
        openDoor(pick);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Arriving by keyboard, or closing the options, leaves the keyboard somewhere
  React.useEffect(() => {
    // The question about the saved run stands on its safe answer, however it was asked
    if (isSevering || (isOptionsOpen && usingKeysRef.current)) panelParts()[0]?.focus({ preventScroll: true });
    if (phase !== 'menu' || !isRitualReady || isPanelOpen || !usingKeysRef.current) return;
    rowButtons()[pick]?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, isRitualReady, isOptionsOpen, isSevering]);

  // Taking up the mouse again puts the keyboard's mark away
  const onPointerMove = (e: React.PointerEvent) => {
    if (!usingKeysRef.current || (!e.movementX && !e.movementY)) return;
    usingKeysRef.current = false;
    if (!showDiscordPrompt && document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
  };

  // ---------- the logo's hidden ways in ----------
  const view = phase === 'menu' ? 1 : 0;
  const wordsAwake = phase !== 'arrival' && !isLeaving;
  const [bonesEcho, setBonesEcho] = React.useState(false);
  React.useEffect(() => {
    if (!bonesEcho) return;
    const timer = window.setTimeout(() => setBonesEcho(false), TRIPLE_CLICK_MS);
    return () => window.clearTimeout(timer);
  }, [bonesEcho]);
  const clickBones = (e: React.MouseEvent) => {
    e.stopPropagation();
    const now = Date.now();
    const recent = nachtClicksRef.current.filter((t) => now - t < TRIPLE_CLICK_MS);
    recent.push(now);
    nachtClicksRef.current = recent;
    if (recent.length >= 3) {
      nachtClicksRef.current = [];
      triggerSecretNachtCoop();
    } else if (phase === 'title' && !showDiscordPrompt) {
      setBonesEcho(true);
      enterMenu();
    }
  };

  return (
    <>
      <div
        ref={rootRef}
        data-splash-ascended={isAscended ? 'true' : 'false'}
        data-phase={phase}
        data-leaving={isLeaving || undefined}
        data-returning={isReturning || undefined}
        onPointerMove={onPointerMove}
        onClick={() => {
          if (!showDiscordPrompt) moveOn();
        }}
        className="title-screen absolute inset-0 z-50 overflow-hidden select-none"
      >
        <TitleBackdrop
          lite={liteMode}
          phase={phase}
          rows={doors.length}
          pick={pick}
          pickQuiet={choice.quiet}
          ascended={isAscended}
          rootRef={rootRef}
          sceneRef={sceneRef}
          onReady={() => setIsBackdropUp(true)}
          onRisen={() => setPhase((now) => (now === 'arrival' ? 'title' : now))}
        />
        <h1 className="sr-only">Thread &amp; Bones</h1>

        {!isBackdropUp && !isReturning && <div className="title-kindling">Kindling the altar</div>}

        {/* The logo's words, wherever the camera has them. BONES (secret 3-click Nacht co-op entry) */}
        {wordsAwake && (
          <>
            <div role="presentation" data-secret="bones" onClick={clickBones} className="title-word" style={boxStyle(wordBox('bones', view))} />
            {phase === 'menu' && bonesEcho && (
              <div role="presentation" data-secret="bones-echo" onClick={clickBones} className="title-word" style={boxStyle(wordBox('bones', 0))} />
            )}
            {/* & (secret 4s hold Bone Stud entry) */}
            <div
              role="presentation"
              data-secret="ampersand"
              onPointerDown={startAmpHold}
              onPointerUp={endAmpHold}
              onPointerLeave={cancelAmpHold}
              onPointerCancel={cancelAmpHold}
              onContextMenu={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                if (ampWasLongPressRef.current || ampHoldTriggeredRef.current) {
                  ampWasLongPressRef.current = false;
                  return;
                }
                enterMenu();
              }}
              className="title-word touch-none"
              style={boxStyle(wordBox('amp', view))}
            >
              <div className="title-amp-glow" style={{ opacity: ampHoldGlow, transform: `scale(${(0.7 + ampHoldGlow * 0.5).toFixed(3)})` }} />
            </div>
          </>
        )}

        <div className="title-any" aria-hidden={phase !== 'title'}>
          {window.matchMedia('(pointer: coarse)').matches ? 'Tap to enter' : 'Press any key'}
        </div>

        {phase === 'menu' && (
          <nav
            ref={menuRef}
            aria-label="Main menu"
            inert={isLeaving}
            className="title-menu"
            style={{ left: MENU.x + 640, top: MENU.y + 360 }}
          >
            {doors.map((door, i) => (
              <button
                key={door.id}
                type="button"
                data-door={door.id}
                data-dire={door.dire || undefined}
                data-on={i === pick || undefined}
                disabled={!isRitualReady}
                aria-disabled={door.sealed || undefined}
                aria-describedby={i === pick ? 'title-hint' : undefined}
                onPointerMove={() => choose(i)}
                onFocus={() => choose(i)}
                onClick={(e) => {
                  e.stopPropagation();
                  choose(i);
                  openDoor(i);
                }}
                style={{ height: menuRow(doors.length), ['--row' as any]: i }}
              >
                {door.dire ? <ShakyText text={door.label} intensity="high" /> : door.label}
                {door.sealed && (
                  <svg viewBox="0 0 12 14" aria-hidden="true">
                    <path d="M3 6V4a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M1 6h10v8H1z M6 8.4a1.1 1.1 0 0 0-.6 2V12h1.2v-1.6a1.1 1.1 0 0 0-.6-2z" fill="currentColor" fillRule="evenodd" />
                  </svg>
                )}
              </button>
            ))}
            <div id="title-hint" className="title-hint">
              {isRitualReady ? doors[pick]?.hint : `Kindling Altar... ${ritualReadyProgress}%`}
            </div>
          </nav>
        )}

  {/* Persistent Discord Link (Cryptographically Gated). In the dark until the menu comes, but its place can always be pressed */}
   <a
     href={unlockedDiscordUrl || "#"}
     target={unlockedDiscordUrl ? "_blank" : undefined}
     rel={unlockedDiscordUrl ? "noopener noreferrer" : undefined}
     onClick={(e) => { e.stopPropagation(); handleDiscordClick(e); }}
     tabIndex={phase === 'menu' ? undefined : -1}
     className={`title-badge fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 transition-transform duration-150 hover:scale-110 active:scale-95 cursor-pointer ${
       isAscended
         ? 'drop-shadow-[0_0_10px_rgba(245,185,66,0.62)]'
         : 'drop-shadow-[0_0_10px_rgba(239,68,68,0.6)]'
     }`}
     title={phase !== 'menu' ? undefined : unlockedDiscordUrl ? "[SIDE HUSTLE]" : "[SEALED RITUAL]"}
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

   {/* Secret 3-Click Howdah Entry (Invisible Top-Left Corner Hotspot) */}
   <div
     role="presentation"
     onClick={(e) => {
       e.stopPropagation();
       const now = Date.now();
       const recent = howdahClicksRef.current.filter((t) => now - t < 1800);
       recent.push(now);
       howdahClicksRef.current = recent;
       if (recent.length >= 3) {
         howdahClicksRef.current = [];
         triggerSecretHowdah();
       }
     }}
     className="fixed top-0 left-0 z-40 w-12 h-12 opacity-0 select-none cursor-default"
   />


   <MenuFade>{isOptionsOpen && (
     <div
       onClick={(e) => {
         e.stopPropagation();
         setIsOptionsOpen(false);
       }}
       role="dialog"
       aria-modal="true"
       aria-label="Options"
       className="title-options absolute inset-0 z-[900] flex items-center justify-center bg-black/70 select-none"
     >
       <div ref={optionsRef} onClick={(e) => e.stopPropagation()} className="w-[392px]">
         <RitualReliquaryShell variant="crimson" className="animate-sigil-modal-in w-full text-center">
           <div className="px-7 pt-7 pb-6 flex flex-col gap-4">
             <h2 className="text-[25px] font-bold text-[#f3dfb8] leading-tight" style={{ textShadow: '0 2px 6px #000' }}>Options</h2>
             <GameSettings
               musicVol={musicVol}
               setMusicVol={setMusicVol}
               sfxVol={sfxVol}
               setSfxVol={setSfxVol}
               liteMode={liteMode}
               toggleLiteMode={toggleLiteMode}
               setAudioEnabled={setAudioEnabled}
             >
               {hasCompletedTutorial && startTutorialDuel && (
                 <button type="button" onClick={replayTutorial} className="self-center px-4 py-0.5 text-[17px] font-bold text-[#ded2bb] hover:text-[#fff6e2]">
                   Replay Tutorial
                 </button>
               )}
               {isAscended && (
                 <SettingSwitch
                   label="Ascended Music"
                   note={ascendedMusic ? 'Velvet Tide on this menu' : 'The Flooded Tomb on this menu'}
                   on={ascendedMusic}
                   onToggle={toggleAscendedMusic}
                 />
               )}
             </GameSettings>
             <button type="button" onClick={() => setIsOptionsOpen(false)} className="self-center px-6 py-1.5 text-[17px] font-bold text-[#ded2bb] hover:text-[#fff6e2]">
               Back
             </button>
             {appVersion && <div className="-mt-1.5 text-[11px] font-mono text-[#9d8b74] leading-tight">Version {appVersion}</div>}
           </div>
         </RitualReliquaryShell>
       </div>
     </div>
   )}</MenuFade>

   {/* A saved run ends only on a second, deliberate press */}
   <MenuFade>{isSevering && (
     <div
       onClick={(e) => {
         e.stopPropagation();
         setIsSevering(false);
       }}
       role="alertdialog"
       aria-modal="true"
       aria-labelledby="sever-title"
       aria-describedby="sever-text"
       className="title-options absolute inset-0 z-[900] flex items-center justify-center bg-black/70 select-none"
     >
       <div ref={severRef} onClick={(e) => e.stopPropagation()} className="w-[440px]">
         <RitualReliquaryShell variant="crimson" className="animate-sigil-modal-in w-full text-center">
           <div className="px-9 pt-8 pb-7 flex flex-col gap-4">
             <h2 id="sever-title" className="text-[25px] font-bold text-[#f3dfb8] leading-tight" style={{ textShadow: '0 2px 6px #000' }}>Sever the thread?</h2>
             <p id="sever-text" className="text-[16px] leading-[1.45] text-[#e3d9c6]">
               Your saved expedition ends for good, and a new one begins. Your Compendium and Ledger stay.
             </p>
             <div className="mt-1 flex items-center justify-center gap-5">
               <button type="button" data-sever="keep" onClick={() => setIsSevering(false)} className="px-4 py-1.5 text-[17px] font-bold text-[#ded2bb] hover:text-[#fff6e2]">
                 Keep it
               </button>
               <button
                 type="button"
                 data-sever="cut"
                 onClick={() => {
                   setIsSevering(false);
                   wakeAudio();
                   setOut();
                 }}
                 className="px-4 py-1.5 text-[17px] font-bold text-[#e35a4c] hover:text-[#ff8372]"
               >
                 Sever Thread
               </button>
             </div>
           </div>
         </RitualReliquaryShell>
       </div>
     </div>
   )}</MenuFade>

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
                onPointerUp={endScrabbleHold}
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
      </div>
    </>
  );
}
