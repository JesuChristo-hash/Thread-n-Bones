/**
 * The painting behind the Caverns of Tob title. App starts fetching it together with the mode's own code, and the
 * title holds the screen cover until it is decoded, so the menu is never seen without it. The full-size original
 * is `tob_bg.jpeg`, beside it.
 */
export const TOB_TITLE_ART = `${import.meta.env.BASE_URL}assets/backgrounds/tob_title.webp`;

let ready = false;
let loading: Promise<void> | null = null;

/** Safe to call as often as you like. A picture that fails to load counts as ready: the menu still has to open. */
export function loadTobTitleArt(): Promise<void> {
  loading ??= new Promise<void>((resolve) => {
    const done = () => {
      ready = true;
      resolve();
    };
    const img = new Image();
    img.onload = () => { img.decode().then(done, done); };
    img.onerror = done;
    img.src = TOB_TITLE_ART;
  });
  return loading;
}

export const isTobTitleArtReady = (): boolean => ready;
