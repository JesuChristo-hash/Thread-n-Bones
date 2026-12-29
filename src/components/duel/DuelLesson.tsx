import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { DuelLessons } from '../../hooks/useDuelLessons';
import type { Lesson, TablePart } from '../../utils/firstDuel';

interface DuelLessonProps {
  lessons: DuelLessons;
  /** Names in the hand, left to right */
  hand: string[];
  /** The curtain is still across the table */
  isCovered: boolean;
}

interface Box { x: number; y: number; w: number; h: number }

/** Letters written per second, and the pause before the first line while the hand is dealt */
const LETTERS_PER_S = 62;
const DEAL_MS = 900;
/** The light looks again this often: cards lift, fly and fan */
const LOOK_MS = 90;
const PAD = 7;

const ROW_TOP: Record<Lesson['at'], string> = { top: 'top-[8px]', foes: 'top-[176px]', middle: 'top-[350px]' };

const findPart = (root: ParentNode, part: TablePart, hand: string[]): Element | null => {
  const [kind, which] = part.split(':');
  if (kind === 'hand') return root.querySelector(`[data-battle-hand-idx="${hand.indexOf(which)}"]`);
  if (kind === 'crest') return root.querySelector(`[data-battle-hand-idx="${hand.indexOf(which)}"] [data-crest]`);
  if (kind === 'lane') return root.querySelector(`[data-battle-drop-lane="${which}"]`);
  return root.querySelector(`[data-duel-part="${part}"]`);
};

/** Where the lit things lie, in the stage's own pixels */
const usePartBoxes = (ref: React.RefObject<HTMLElement | null>, parts: TablePart[], hand: string[]) => {
  const [boxes, setBoxes] = useState<Record<TablePart, Box>>({});
  const key = `${parts.join()}|${hand.join()}`;
  useLayoutEffect(() => {
    const look = () => {
      const layer = ref.current;
      const table = layer?.parentElement;
      if (!layer || !table) return;
      const at = layer.getBoundingClientRect();
      const k = at.width / layer.offsetWidth || 1;
      const next: Record<TablePart, Box> = {};
      for (const part of parts) {
        const el = findPart(table, part, hand);
        const r = el?.getBoundingClientRect();
        if (!r?.width) continue;
        // Room for the word under it
        const below = Number((el as HTMLElement).dataset.partBelow ?? 0);
        next[part] = {
          x: Math.round((r.left - at.left) / k) - PAD,
          y: Math.round((r.top - at.top) / k) - PAD,
          w: Math.round(r.width / k) + PAD * 2,
          h: Math.round(r.height / k) + PAD * 2 + below,
        };
      }
      setBoxes((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    look();
    const timer = window.setInterval(look, LOOK_MS);
    return () => window.clearInterval(timer);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return boxes;
};

const roundRect = ({ x, y, w, h }: Box, r = 7) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;

/** How many letters of the lesson are on the page. A line heard before is there at once. */
const useWriting = (id: string | undefined, length: number, isHeard: boolean, isHeld: boolean, onDone: () => void) => {
  const [shown, setShown] = useState({ id, n: 0 });
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!id || isHeld) return;
    if (isHeard) {
      setShown({ id, n: length });
      return;
    }
    let timer = 0;
    const started = performance.now();
    const step = () => {
      const n = Math.min(length, Math.floor(((performance.now() - started) / 1000) * LETTERS_PER_S));
      setShown({ id, n });
      if (n < length) timer = window.setTimeout(step, 32);
      else done.current();
    };
    step();
    return () => window.clearTimeout(timer);
  }, [id, length, isHeld]); // eslint-disable-line react-hooks/exhaustive-deps
  return shown.id === id ? shown.n : 0;
};

/**
 * The teacher of the first duel and the first battle: the rule being taught, in the voice of the house, with everything else on the table in
 * shadow. Nothing here takes a click but the button of a lesson that is only read: the player learns by the real move.
 */
export const DuelLesson: React.FC<DuelLessonProps> = ({ lessons, hand, isCovered }) => {
  const { lesson, isHeard, refusals, onSpoken, onRead } = lessons;
  const layerRef = useRef<HTMLDivElement>(null);
  const [isDealt, setIsDealt] = useState(false);
  useEffect(() => {
    if (isCovered || isDealt) return;
    const timer = window.setTimeout(() => setIsDealt(true), DEAL_MS);
    return () => window.clearTimeout(timer);
  }, [isCovered, isDealt]);

  // The last lesson stays while it fades
  const [last, setLast] = useState<Lesson | null>(null);
  useEffect(() => {
    if (lesson) setLast(lesson);
  }, [lesson]);
  const isOn = Boolean(lesson) && isDealt;
  const shown = lesson ?? last;

  const length = shown ? shown.lines.join('').length : 0;
  const letters = useWriting(lesson?.id, length, isHeard, !isDealt, () => lesson && onSpoken(lesson.id));
  const isWritten = !lesson || letters >= length;

  const press = isOn && isWritten && shown ? shown.press : [];
  const boxes = usePartBoxes(layerRef, shown ? [...new Set([...shown.show, ...shown.press])] : [], hand);

  const readId = isOn && isWritten && lesson?.button ? lesson.id : null;
  useEffect(() => {
    if (!readId) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== ' ' && e.key !== 'Enter') || e.repeat) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      onRead(readId);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [readId, onRead]);

  // A move turned away: the words give a short shake, and what should be pressed flares
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!refusals || !isOn || !isWritten) return;
    boxRef.current?.animate(
      [0, -5, 4, -2, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      { duration: 210, easing: 'ease-out' }
    );
    layerRef.current?.querySelectorAll('[data-lesson-press]').forEach((el) =>
      el.animate([{ backgroundColor: 'rgba(255,214,140,0.42)' }, { backgroundColor: 'rgba(255,214,140,0)' }], { duration: 420, easing: 'ease-out' })
    );
  }, [refusals]); // eslint-disable-line react-hooks/exhaustive-deps

  let left = letters;
  return (
    <div
      ref={layerRef}
      data-lesson={isOn ? lesson!.id : undefined}
      data-lesson-ready={isOn && isWritten ? 'true' : undefined}
      className={`absolute inset-0 z-[48] pointer-events-none select-none transition-opacity duration-300 ${isOn ? 'opacity-100' : 'opacity-0'}`}
    >
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1280 720" preserveAspectRatio="none" aria-hidden="true">
        <path fill="#050203" fillOpacity={0.6} fillRule="evenodd" d={`M0 0h1280v720h-1280z${Object.entries(boxes).map(([part, b]) => (part.startsWith('crest') ? '' : roundRect(b))).join('')}`} />
      </svg>
      {press.map((part) => {
        const b = boxes[part];
        return b ? (
          <div
            key={part}
            data-lesson-press
            className="lesson-press lite-still absolute rounded-[8px] border-2 border-[#f1c877]"
            style={{ left: b.x, top: b.y, width: b.w, height: b.h }}
          />
        ) : null;
      })}
      {shown && (
        <div className={`absolute left-1/2 -translate-x-1/2 w-[540px] ${ROW_TOP[shown.at]}`}>
          <div
            ref={boxRef}
            role="status"
            aria-label={shown.lines.join(' ')}
            className="relative overflow-hidden px-6 pt-3 pb-4 rounded-[3px] border border-[#8c6747]/80 bg-[#120c08] shadow-[0_8px_25px_rgba(0,0,0,0.95)] flex flex-col items-center text-center font-mono"
          >
            <div className="text-[11.5px] tracking-[0.26em] uppercase mb-1.5 font-bold text-amber-600/90">+-- THEMS THE RULES --+</div>
            {shown.lines.map((line) => {
              const n = Math.max(0, Math.min(line.length, left));
              left -= line.length;
              return (
                <p key={line} aria-hidden="true" className="text-[16px] italic text-amber-100 text-balance leading-[1.35] mb-1 last-of-type:mb-0">
                  {line.slice(0, n)}
                  <span className="text-transparent">{line.slice(n)}</span>
                </p>
              );
            })}
            {shown.button && (
              <button
                type="button"
                disabled={!readId}
                onClick={() => readId && onRead(readId)}
                className={`mt-2.5 bg-[#1e1510] hover:bg-[#2b1e17] active:bg-[#140e0a] border border-[#593d25] rounded-sm shadow-[0_2px_0_#0a0807] transition-opacity duration-300 font-['Cinzel',_serif] font-bold text-xs uppercase tracking-widest text-[#ebd9bf] hover:text-white px-6 py-1.5 ${
                  readId ? 'opacity-100 pointer-events-auto cursor-pointer' : 'opacity-0'
                }`}
              >
                {shown.button}
              </button>
            )}
            {/* The thread pulls through as the lessons go by */}
            <div className="absolute left-0 bottom-0 h-[3px] bg-[#7d1016] transition-[width] duration-500" style={{ width: `${shown.progress * 100}%` }} />
          </div>
        </div>
      )}
    </div>
  );
};
