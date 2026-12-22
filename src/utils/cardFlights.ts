/**
 * Where a card on its way into the hand or onto the board is coming from. Purely cosmetic:
 * the rules never read this. Handlers note an origin the moment they create a card, and the
 * matching <HandFlight>/<LaneFlight> claims it when that card first appears.
 */
export interface FlightOrigin {
  /** Viewport centre of the card at take-off */
  x: number;
  y: number;
  /** Viewport width of the card at take-off */
  width: number;
  /** Tilt at take-off, degrees */
  angle: number;
  /** Wait before take-off, ms */
  delay: number;
  /** Tokens that spill out of another card start small */
  spawned: boolean;
}

/** Hand to lane: the card lands this long after it is played */
export const PLAY_FLIGHT_MS = 260;

/** null = it came from nowhere in particular, so it simply rises into place */
const origins = new Map<string, FlightOrigin | null>();
/** Cards already in the hand: they never deal in twice */
const dealt = new Set<string>();

const centre = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

export function noteOrigin(cardId: string | undefined, origin: FlightOrigin | null): void {
  if (!cardId) return;
  if (origins.size > 60) origins.clear();
  origins.set(cardId, origin);
}

/** undefined = nobody noted one */
export function claimOrigin(cardId: string | undefined): FlightOrigin | null | undefined {
  if (!cardId) return undefined;
  const found = origins.get(cardId);
  origins.delete(cardId);
  return found;
}

/** Read where a hand card (or the ghost being dragged) is now. Call before state changes move it. */
export function captureHandCard(handIndex: number): FlightOrigin | null {
  const ghost = document.querySelector<HTMLElement>('[data-battle-drag-ghost] > div');
  if (ghost) {
    const r = ghost.getBoundingClientRect();
    return { ...centre(r), width: r.width, angle: 0, delay: 0, spawned: false };
  }
  const slot = document.querySelector<HTMLElement>(`[data-battle-hand-idx="${handIndex}"]`);
  const row = slot?.parentElement;
  if (!slot || !row) return null;
  const scale = row.getBoundingClientRect().width / (row.offsetWidth || 1);
  const angle = Number(slot.dataset.fan) || 0;
  return { ...centre(slot.getBoundingClientRect()), width: slot.offsetWidth * scale, angle, delay: 0, spawned: false };
}

/** A card that comes out of a creature in one of the player's lanes. Returns the card, for chaining. */
export function fromLane<T extends { id?: string }>(card: T, lane: number, delay = 0): T {
  const slot = document.querySelector<HTMLElement>(`[data-battle-drop-lane="${lane}"]`);
  if (slot) {
    const r = slot.getBoundingClientRect();
    noteOrigin(card.id, { ...centre(r), width: r.width * 0.5, angle: 0, delay, spawned: true });
  }
  return card;
}

export const isDealt = (cardId: string) => dealt.has(cardId);
export const markDealt = (cardId: string) => { dealt.add(cardId); };
export function keepDealt(handIds: string[]): void {
  const inHand = new Set(handIds);
  dealt.forEach(id => { if (!inHand.has(id)) dealt.delete(id); });
}
export function forgetDealt(): void {
  dealt.clear();
  origins.clear();
}
