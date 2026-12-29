/**
 * What a player has been taught, kept by copy of the game and not by run. Imported before anything else (`main.tsx`),
 * because it asks once, on the first start that knows of these lessons, whether this copy has been played: whoever has
 * anything saved at all is spared both duels for good, and only a fresh copy is taught.
 */
const FIRST_DUEL_KEY = 'sacrificial_scales_tutorial_done';
const FIRST_BATTLE_KEY = 'sacrificial_scales_first_battle_done';
/** Events whose note has been read (`event/eventNotes.ts`) */
export const EVENT_NOTES_KEY = 'sacrificial_scales_event_notes_read';
/** Bosses whose whole entrance has been seen (`boss/bossIntros.ts`) */
export const BOSSES_MET_KEY = 'sacrificial_scales_bosses_met';
/** Set once the question above has been asked */
const ASKED_KEY = 'sacrificial_scales_lessons_asked';

const DONE = 'true';

export const askWhetherNew = (store: Storage) => {
  if (store.getItem(ASKED_KEY)) return;
  if (store.length > 0) {
    store.setItem(FIRST_DUEL_KEY, DONE);
    store.setItem(FIRST_BATTLE_KEY, DONE);
  }
  store.setItem(ASKED_KEY, DONE);
};

try {
  askWhetherNew(window.localStorage);
} catch {
  // Nothing can be kept here, so nothing is ever taught twice over: see `isDone`
}

const isDone = (key: string) => {
  try {
    return localStorage.getItem(key) === DONE;
  } catch {
    return true;
  }
};
const markDone = (key: string) => {
  try {
    localStorage.setItem(key, DONE);
  } catch {
    // Told again next time
  }
};

export const hasDoneFirstDuel = () => isDone(FIRST_DUEL_KEY);
export const markFirstDuelDone = () => markDone(FIRST_DUEL_KEY);
export const hasDoneFirstBattle = () => isDone(FIRST_BATTLE_KEY);
export const markFirstBattleDone = () => markDone(FIRST_BATTLE_KEY);

/** Dev menu: both duels and every event's note come again, as for a new player. Runs and progress stay. */
export const forgetLessons = () => {
  try {
    [FIRST_DUEL_KEY, FIRST_BATTLE_KEY, EVENT_NOTES_KEY, BOSSES_MET_KEY].forEach((key) => localStorage.removeItem(key));
  } catch {
    // Nothing was kept
  }
};
