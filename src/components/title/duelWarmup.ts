/**
 * Draws the duel once, unseen, while the player is still on the title.
 *
 * The first time a graphics card meets a way of painting (a gradient in a rounded corner, a blurred shadow under a
 * mask, ...) the browser stops everything to build a small program for it. The duel needs about eighty, which froze the
 * game for a second or two on the way into the first one. Here its markup (`assets/duel_warmup.html`, made from the
 * real duel by scripts/build-duel-warmup.mjs) lies behind the title's painting and is uncovered a few elements at a
 * time, so that the programs are built in small helpings instead.
 */
const URL_ = `${import.meta.env.BASE_URL}assets/duel_warmup.html`;
/** A frame slower than this was building something: take the next helping smaller and let the title move first */
const SLOW_MS = 30;
const MOST_AT_ONCE = 24;

/** Once per page is enough: the programs outlive the elements */
let isWarm = false;

const nextFrame = () => new Promise<number>((done) => requestAnimationFrame(done));

/** `host` must be covered by something opaque. Returns a cancel, which leaves nothing behind. */
export const warmUpDuel = (host: HTMLElement): (() => void) => {
  if (isWarm) return () => {};
  const leaving = new AbortController();
  const { signal } = leaving;
  const layer = document.createElement('div');
  signal.addEventListener('abort', () => layer.remove());

  const run = async () => {
    const answer = await fetch(URL_, { signal });
    if (!answer.ok) return;
    layer.className = 'duel-warmup';
    layer.inert = true;
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = await answer.text();
    await Promise.all(Array.from(layer.querySelectorAll('img'), (image) => image.decode().catch(() => {})));
    if (signal.aborted) return;
    host.prepend(layer);
    const parts = Array.from(layer.querySelectorAll('*')).filter((el) => !el.closest('defs'));
    let atOnce = 2;
    let at = 0;
    while (at < parts.length) {
      for (const part of parts.slice(at, at + atOnce)) part.setAttribute('data-drawn', '');
      at += atOnce;
      const before = await nextFrame();
      await nextFrame();
      const after = await nextFrame();
      if (signal.aborted) return;
      if (after - before > SLOW_MS * 2) {
        atOnce = Math.max(1, Math.floor(atOnce / 3));
        await nextFrame();
        await nextFrame();
      } else atOnce = Math.min(MOST_AT_ONCE, atOnce + 2);
    }
    isWarm = true;
    layer.remove();
  };
  // Without it the first duel only opens as slowly as it used to
  run().catch(() => layer.remove());
  return () => leaving.abort();
};
