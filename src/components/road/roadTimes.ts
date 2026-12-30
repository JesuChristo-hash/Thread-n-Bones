/** When things happen on the road, in seconds. The scene and its sound both read these. */
import { mix, part } from '../cutscene/sceneKit';

/** How far apart two rows lie */
export const ROW = 3;

/** The first look, up at him; then the long way back down the road, which builds itself as it comes into view */
export const ARRIVE = { look: 1.0, back: [1.0, 3.35] as const, hand: 3.05, set: 3.62, open: 3.72, end: 4.3 };
/** Back from a fight or an event: close to the place just left, then up and away */
export const RETURN = { fall: 0.34, thud: 0.68, back: [0.3, 1.45] as const, open: 0.98, end: 1.45 };
/** One move: the hand comes, the pawn goes, the place is reached */
export const WALK = { hand: 0.2, lift: 0.17, land: 0.66, end: 0.98 };

export const settle = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
/** Where along the road the eye is, 0 at him and 1 at the pawn */
export const backAt = (t: number) => settle(part(t, ARRIVE.back[0], ARRIVE.back[1]));
/** The moment each row stands up: just as it comes in under the eye */
export const rowTimes = (rows: number) => {
  const out: number[] = [];
  const far = (rows - 1) * ROW;
  for (let r = 0; r < rows; r++) {
    let t = ARRIVE.back[0];
    while (t < ARRIVE.back[1] && mix(far - 15, -10.4, backAt(t)) > r * ROW - 12) t += 1 / 240;
    out[r] = r === rows - 1 ? 0 : t;
  }
  return out;
};
/** The ways one may go light up one after another: when the `i`th does */
export const openAt = (start: number, i: number) => start + i * 0.11;
