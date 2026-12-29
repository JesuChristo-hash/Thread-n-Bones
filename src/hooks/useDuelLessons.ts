import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getCardDisplayName, type CardDef, type GamePhase, type ItemId } from '../data/gameData';
import { getLesson, mayDo, type Lesson, type LessonId, type TableMove, type TableView } from '../utils/firstDuel';
import { FIRST_BATTLE, getBattleLesson, mayDoInBattle, type BattleView } from '../utils/firstBattle';

/** The first battle of a first run while it is being taught, set when it is dealt */
export interface FirstBattle {
  lead: string;
  /** What the satchel holds, kept out of sight until Relics are explained and put back at the end */
  stock: (ItemId | null)[];
  /** Ounces in the jar when it began */
  ouncesBefore: number;
  isWon: boolean;
}

interface DuelLessonsInput {
  /** The first duel is being taught */
  isFirstDuel: boolean;
  firstBattle: FirstBattle | null;
  turnNumber: number;
  phase: GamePhase;
  hand: CardDef[];
  playerBoard: (CardDef | null)[];
  enemyBoard: (CardDef | null)[];
  blood: number;
  selectedHandIndex: number | null;
  /** The crest being read, if any */
  crestOpen: string | null;
  items: (ItemId | null)[];
  itemTargetMode: ItemId | null;
  ounces: number;
  /** A lesson that is only read has been */
  onLearned: (id: string) => void;
}

export interface DuelLessons {
  lesson: Lesson | null;
  /** The line has been written out before: it comes back whole */
  isHeard: boolean;
  /** Goes up each time a move was turned away */
  refusals: number;
  onSpoken: (id: string) => void;
  onRead: (id: string) => void;
}

const isTouchScreen = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

/**
 * Teaches the first duel (`utils/firstDuel.ts`) and the first battle of the first run (`utils/firstBattle.ts`).
 * `mayDoRef` is asked by every move the player can make, whichever way they make it; while a line is still being
 * written nothing goes through, so no lesson can be clicked past unread.
 */
export const useDuelLessons = ({
  isFirstDuel, firstBattle, turnNumber, phase, hand, playerBoard, enemyBoard, blood, selectedHandIndex, crestOpen,
  items, itemTargetMode, ounces, onLearned,
}: DuelLessonsInput) => {
  const [read, setRead] = useState<string[]>([]);
  const [heard, setHeard] = useState<string[]>([]);
  const [refusals, setRefusals] = useState(0);
  const [press] = useState(() => (isTouchScreen() ? 'Tap' : 'Click'));
  const active = isFirstDuel || Boolean(firstBattle);

  useEffect(() => {
    if (active) return;
    setRead([]);
    setHeard([]);
    setRefusals(0);
  }, [active]);

  const { lesson, allows } = useMemo<{ lesson: Lesson | null; allows: (move: TableMove) => boolean }>(() => {
    const names = {
      turn: turnNumber,
      phase,
      hand: hand.map((c) => c.name),
      board: playerBoard.map((c) => c?.name ?? null),
      blood,
      held: selectedHandIndex === null ? null : hand[selectedHandIndex]?.name ?? null,
    };
    if (isFirstDuel) {
      const view: TableView = { ...names, read: read as LessonId[] };
      return { lesson: getLesson(view, press, getCardDisplayName), allows: (move) => mayDo(view, move) };
    }
    if (firstBattle) {
      const lead = [...playerBoard, ...hand].find((c) => c?.name === firstBattle.lead);
      const view: BattleView = {
        ...names,
        read,
        foe: enemyBoard[FIRST_BATTLE.foe.lane]?.name ?? null,
        lead: firstBattle.lead,
        leadCost: lead?.cost ?? 0,
        leadPower: lead?.attack ?? 0,
        stock: firstBattle.stock.filter((id): id is ItemId => Boolean(id)),
        relics: items.filter((id): id is ItemId => Boolean(id)),
        isAiming: itemTargetMode === 'large_matchbook',
        ounces,
        spilled: ounces - firstBattle.ouncesBefore,
        isWon: firstBattle.isWon,
      };
      return { lesson: getBattleLesson(view, press, getCardDisplayName), allows: (move) => mayDoInBattle(view, move) };
    }
    return { lesson: null, allows: () => true };
  }, [isFirstDuel, firstBattle, turnNumber, phase, hand, playerBoard, enemyBoard, blood, selectedHandIndex, items, itemTargetMode, ounces, read, press]);

  const onLearnedRef = useRef(onLearned);
  onLearnedRef.current = onLearned;
  const onSpoken = useCallback((id: string) => setHeard((prev) => (prev.includes(id) ? prev : [...prev, id])), []);
  const onRead = useCallback((id: string) => {
    setRead((prev) => (prev.includes(id) ? prev : [...prev, id]));
    onLearnedRef.current(id);
  }, []);

  // The crest lesson is over once the crest has been opened and put away again
  const lessonId = lesson?.id;
  const sawCrestRef = useRef(false);
  useEffect(() => {
    if (lessonId !== 'crest') {
      sawCrestRef.current = false;
    } else if (crestOpen) {
      sawCrestRef.current = true;
    } else if (sawCrestRef.current) {
      onRead('crest');
    }
  }, [lessonId, crestOpen, onRead]);

  const mayDoRef = useRef<(move: TableMove) => boolean>(() => true);
  mayDoRef.current = (move) => {
    if (!active) return true;
    const ok = allows(move) && (!lesson || heard.includes(lesson.id));
    // A press that lifts a card is followed by its click: one answer is enough
    if (!ok && move.do !== 'lift') setRefusals((n) => n + 1);
    return ok;
  };

  const lessons = useMemo<DuelLessons>(
    () => ({ lesson, isHeard: Boolean(lesson && heard.includes(lesson.id)), refusals, onSpoken, onRead }),
    [lesson, heard, refusals, onSpoken, onRead]
  );
  return { lessons, mayDoRef };
};
