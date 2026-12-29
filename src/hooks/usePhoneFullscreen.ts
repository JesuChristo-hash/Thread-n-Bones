import { useEffect } from 'react';

const matches = (query: string) => window.matchMedia(query).matches;

/** Opened from the home screen of a phone or tablet, not as a page in the browser. Asked once: fullscreen changes the answer. */
const IS_INSTALLED_ON_TOUCH =
  typeof window !== 'undefined' &&
  (matches('(display-mode: standalone)') || matches('(display-mode: fullscreen)')) &&
  matches('(pointer: coarse)');

const isSideways = () => matches('(orientation: landscape)');

/**
 * The installed game takes the whole screen, status and navigation bars included, while it is held sideways. A browser
 * allows that only on a touch, so the first one does it, and the next one again after the player has swiped back out.
 *
 * Not done with `"display": "fullscreen"` in manifest.json on purpose: that would hold for every installed copy and every
 * screen, and the word game (upright, its own layout, a player who gets in only that way) must stay as it is. There, and
 * whenever the phone is upright, this does nothing but give the bars back.
 */
export function usePhoneFullscreen(isWordGame: boolean) {
  useEffect(() => {
    if (!IS_INSTALLED_ON_TOUCH || !document.fullscreenEnabled) return;
    const isWanted = () => !isWordGame && isSideways();

    const giveBack = () => {
      if (document.fullscreenElement && !isWanted()) document.exitFullscreen().catch(() => {});
    };
    if (isWordGame) {
      giveBack();
      // The answer to a request made just before may still be on its way
      document.addEventListener('fullscreenchange', giveBack);
      return () => document.removeEventListener('fullscreenchange', giveBack);
    }

    const take = (e: PointerEvent) => {
      if (document.fullscreenElement || !isWanted()) return;
      // The keyboard is coming up for this one: leave the screen alone
      if (e.target instanceof Element && e.target.closest('input, textarea, [contenteditable]')) return;
      document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    };
    const upright = window.matchMedia('(orientation: portrait)');
    // The finger lifting, never landing: a change of size halfway through a drag would drop the card
    window.addEventListener('pointerup', take, true);
    upright.addEventListener('change', giveBack);
    document.addEventListener('fullscreenchange', giveBack);
    return () => {
      window.removeEventListener('pointerup', take, true);
      upright.removeEventListener('change', giveBack);
      document.removeEventListener('fullscreenchange', giveBack);
    };
  }, [isWordGame]);
}
