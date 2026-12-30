import React, { useLayoutEffect, useRef, useState } from 'react';
import { BASE, type CardDef } from '../data/gameData';
import { claimOrigin, isDealt, keepDealt, markDealt, PLAY_FLIGHT_MS, type FlightOrigin } from '../utils/cardFlights';

const DRAW_MS = 400;
const DEAL_GAP_MS = 85;
const GLIDE_MS = 240;
const OPENING_WAIT_MS = 120;

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** How much an ancestor transform magnifies this (unrotated) element */
const scaleOf = (el: HTMLElement) => el.getBoundingClientRect().width / (el.offsetWidth || 1) || 1;

// The creature pile disappears with its last card, so remember where each pile stood
const pileSpots: Record<string, { x: number; y: number; width: number }> = {};
const findPile = (pile: 'S' | 'C') => {
  const el = document.querySelector<HTMLElement>(`[data-draw-pile="${pile}"]`);
  if (el) {
    // On the new table a pile has height: the card leaves from its top
    const r = (el.querySelector('[data-pile-top]') ?? el).getBoundingClientRect();
    pileSpots[pile] = { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width };
  }
  return { el, spot: pileSpots[pile] };
};

/** Slides the cards already held aside when one joins or leaves the hand */
export function useHandGlide(hand: CardDef[]) {
  const rowRef = useRef<HTMLDivElement>(null);
  const lefts = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    findPile('S');
    findPile('C');
    const next = new Map<string, number>();
    const still = reducedMotion();
    row.querySelectorAll<HTMLElement>('[data-battle-hand-idx]').forEach(slot => {
      const id = hand[Number(slot.dataset.battleHandIdx)]?.id;
      if (!id) return;
      next.set(id, slot.offsetLeft);
      const before = lefts.current.get(id);
      const shift = before === undefined ? 0 : before - slot.offsetLeft;
      if (Math.abs(shift) < 1 || still) return;
      slot.animate([{ translate: `${shift}px 0px` }, { translate: '0px 0px' }], {
        duration: GLIDE_MS,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      });
    });
    lefts.current = next;
    keepDealt(hand.map(c => c.id || ''));
  }, [hand]);

  return rowRef;
}

interface HandFlightProps {
  card: CardDef;
  /** Tilt of the slot this card lands in */
  fanAngle: number;
  /** Keep the card on its pile (smoke or a banner is covering the table) */
  held: boolean;
  onLeavePile: () => void;
  children: React.ReactNode;
}

/** Brings a card into the hand: off its pile and turned over on the way, or out of the creature that made it */
export const HandFlight: React.FC<HandFlightProps> = ({ card, fanAngle, held, onLeavePile, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLImageElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const back = backRef.current;
    const slot = el?.closest<HTMLElement>('[data-battle-hand-idx]');
    const row = slot?.parentElement;
    if (!el || !slot || !row || !card.id || held || isDealt(card.id)) return;

    // Cards arriving together leave one after another
    const arriving = Array.from(row.querySelectorAll<HTMLElement>('[data-hand-flight]')).filter(
      other => !isDealt(other.dataset.handFlight || '')
    );
    const order = Number(row.dataset.dealOrder || 0);
    // The opening hand waits a moment for the smoke to thin
    if (order === 0) row.dataset.dealWait = arriving.length > 1 && arriving.length === row.children.length ? String(OPENING_WAIT_MS) : '0';
    const wait = Number(row.dataset.dealWait || 0);
    row.dataset.dealOrder = arriving.length > 1 ? String(order + 1) : '0';
    markDealt(card.id);
    if (reducedMotion()) return;

    const noted = claimOrigin(card.id);
    const pile = card.name === 'Squirrel' ? 'S' : 'C';
    let from: FlightOrigin | null = noted ?? null;
    let pileEl: HTMLElement | null = null;
    if (noted === undefined) {
      const { el: found, spot } = findPile(pile);
      pileEl = found;
      if (spot) from = { ...spot, angle: 0, delay: 0, spawned: false };
    }
    const delay = (from?.delay ?? 0) + wait + order * DEAL_GAP_MS;

    if (!from) {
      el.animate(
        [{ transform: 'translateY(35px) scale(0.85)', opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: 300, delay, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' }
      );
      return;
    }

    const scale = scaleOf(row);
    const box = el.getBoundingClientRect();
    const vx = (from.x - (box.left + box.width / 2)) / scale;
    const vy = (from.y - (box.top + box.height / 2)) / scale;
    // The slot is tilted, so turn the offset into its own axes
    const rad = (-fanAngle * Math.PI) / 180;
    const dx = vx * Math.cos(rad) - vy * Math.sin(rad);
    const dy = vx * Math.sin(rad) + vy * Math.cos(rad);
    const startScale = from.width / scale / (el.offsetWidth || 112);
    const fromPile = !from.spawned;
    const lift = fromPile ? 46 : 30;

    const steps = 16;
    const frames: Keyframe[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = easeInOut(t);
      const s = startScale + (1 - startScale) * easeOut(t);
      const turn = fromPile ? Math.max(0.03, Math.abs(Math.cos(Math.PI * Math.min(1, Math.max(0, (t - 0.22) / 0.46))))) : 1;
      const tilt = (from.angle - fanAngle) * (1 - p) - Math.sin(Math.PI * t) * 7;
      frames.push({
        offset: t,
        transform: `translate(${(dx * (1 - p)).toFixed(1)}px, ${(dy * (1 - p) - Math.sin(Math.PI * t) * lift).toFixed(1)}px) rotate(${tilt.toFixed(2)}deg) scale(${(s * turn).toFixed(3)}, ${s.toFixed(3)})`,
        // Unseen until it lifts off, so waiting cards never cover the pile
        opacity: i === 0 ? 0 : 1,
      });
    }
    const timing: KeyframeAnimationOptions = { duration: DRAW_MS, delay, fill: 'backwards' };
    const flight = el.animate(frames, timing);
    el.dataset.flight = fromPile ? 'pile' : '1';
    flight.onfinish = flight.oncancel = () => { delete el.dataset.flight; };

    if (fromPile) {
      // The new table's letter floats over its pile: the card is drawn from under it
      document.querySelector(`[data-pile-letter="${pile}"]`)?.animate([{ zIndex: 16 }, { zIndex: 16 }], { duration: DRAW_MS * 0.45, delay });
      back?.animate(
        [{ opacity: 1, offset: 0 }, { opacity: 1, offset: 0.45 }, { opacity: 0, offset: 0.4501 }, { opacity: 0, offset: 1 }],
        timing
      );
      // The pile gives as its top card is pulled away
      pileEl?.animate(
        [{ transform: 'none' }, { transform: 'translate(-2px, 3px) rotate(-1.2deg)' }, { transform: 'none' }],
        { duration: 200, delay, easing: 'ease-out' }
      );
      if (order > 0 || wait > 0) window.setTimeout(onLeavePile, delay);
    }
    // Only ever runs for the arrival itself; the slot's tilt may change afterwards
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card.id, held]);

  return (
    <div ref={ref} data-hand-flight={card.id} className="relative flex" style={held && !isDealt(card.id || '') ? { visibility: 'hidden' } : undefined}>
      {children}
      <img
        ref={backRef}
        src={`${BASE}/assets/cardbases/cardbacks.png`}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[60] w-full h-full object-fill opacity-0"
        style={{ imageRendering: 'pixelated' }}
      />
    </div>
  );
};

/** 1 to 3: how hard a creature lands, by what it cost to call */
const landingWeight = (card: CardDef) => {
  const cost = Math.max(card.cost || 0, (card.boneCost || 0) / 2);
  return cost >= 3 ? 3 : cost >= 2 ? 2 : 1;
};

const DUST = ['#d8c39c', '#b59c76', '#efe0bd', '#8d7756'];

/** Dust rolls out from under the card's edges, with grit thrown clear of it */
export const LandingDust: React.FC<{ weight: number }> = ({ weight }) => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0">
    {Array.from({ length: 4 + weight * 2 }, (_, i) => {
      const count = 3 + weight * 2;
      const across = (i / count) * 2 - 1; // -1 at the left corner, 1 at the right
      const size = 20 + weight * 5 + ((i * 13) % 9);
      return (
        <span
          key={`puff-${i}`}
          className="land-puff"
          style={{
            left: `calc(${50 + across * 48}% - ${size / 2}px)`,
            bottom: -size * 0.55,
            width: size,
            height: size,
            '--dx': `${across * (10 + weight * 8)}px`,
            '--dy': `${-2 - weight * 2 - ((i * 7) % 5)}px`,
            '--puff': 0.55 + weight * 0.13,
          } as React.CSSProperties}
        />
      );
    })}
    {Array.from({ length: 6 + weight * 5 }, (_, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const spread = ((i * 37 + 11) % 100) / 100;
      const low = i % 3 !== 0;
      const size = 3 + (i % 3) + weight * 0.7;
      return (
        <span
          key={i}
          className="land-dust"
          style={{
            left: side < 0 ? `${low ? spread * 45 : -1}%` : `${low ? 55 + spread * 45 : 98}%`,
            top: low ? '98%' : `${40 + spread * 55}%`,
            width: size,
            height: size,
            background: DUST[i % DUST.length],
            '--dx': `${side * (12 + spread * 12 * weight + weight * 6)}px`,
            '--dy': `${low ? 9 - spread * 14 : -5 - spread * 10 * weight}px`,
            animationDuration: `${320 + spread * 140 + weight * 40}ms`,
          } as React.CSSProperties}
        />
      );
    })}
  </div>
);

/** Carries a played creature from the hand to its lane and sets it down with the weight of its cost */
export const LaneFlight: React.FC<{ card: CardDef; children: React.ReactNode }> = ({ card, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [landed, setLanded] = useState(false);
  const weight = landingWeight(card);

  useLayoutEffect(() => {
    const el = ref.current;
    const from = claimOrigin(card.id);
    const slot = el?.closest<HTMLElement>('[data-battle-drop-lane]');
    if (!el || !slot || !from || reducedMotion()) return;

    const scale = scaleOf(slot);
    const box = el.getBoundingClientRect();
    const dx = (from.x - (box.left + box.width / 2)) / scale;
    const dy = (from.y - (box.top + box.height / 2)) / scale;
    const startScale = from.width / scale / (el.offsetWidth || 112);
    const peak = from.spawned ? 1.05 : 1.08 + weight * 0.035;

    // Over the lane by 70% of the way, then straight down
    const steps = 14;
    const frames: Keyframe[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = easeOut(Math.min(1, t / 0.7));
      const drop = Math.max(0, (t - 0.7) / 0.3);
      const s = (startScale + (peak - startScale) * p) * (1 - drop * drop) + drop * drop;
      const hover = 14 * p * (1 - drop * drop);
      frames.push({
        offset: t,
        transform: `translate(${(dx * (1 - p)).toFixed(1)}px, ${(dy * (1 - p) - hover).toFixed(1)}px) rotate(${(from.angle * (1 - p)).toFixed(2)}deg) scale(${s.toFixed(3)})`,
        opacity: from.spawned && i === 0 ? 0 : 1,
      });
    }
    const flight = el.animate(frames, { duration: PLAY_FLIGHT_MS, delay: from.delay, fill: 'backwards' });
    el.dataset.flight = '1';
    let dustTimer = 0;
    flight.oncancel = () => { delete el.dataset.flight; };
    flight.onfinish = () => {
      delete el.dataset.flight;
      setLanded(true);
      dustTimer = window.setTimeout(() => setLanded(false), 620);
      const give = 0.018 + weight * 0.014;
      el.animate(
        [
          { transform: `scale(${1 + give}, ${1 - give * 1.6})`, offset: 0 },
          { transform: `scale(${1 - give * 0.4}, ${1 + give * 0.5})`, offset: 0.55 },
          { transform: 'none', offset: 1 },
        ],
        { duration: 130 + weight * 25, easing: 'ease-out' }
      );
      if (weight < 2 || from.spawned) return;
      // Heavy creatures make their neighbours jump
      const lane = Number(slot.dataset.battleDropLane);
      const hop = weight === 3 ? -6 : -3;
      [lane - 1, lane + 1].forEach(other => {
        document
          .querySelector<HTMLElement>(`[data-battle-drop-lane="${other}"] [data-lane-card]`)
          ?.animate(
            [
              { transform: 'none' },
              { transform: `translateY(${hop}px) rotate(${(other - lane) * weight * 0.5}deg)`, offset: 0.35 },
              { transform: 'none' },
            ],
            { duration: 190, delay: 20, easing: 'ease-out' }
          );
      });
    };
    return () => window.clearTimeout(dustTimer);
    // The arrival belongs to this card alone
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card.id]);

  return (
    <div ref={ref} data-lane-card className="relative flex">
      {landed && <LandingDust weight={weight} />}
      {children}
    </div>
  );
};
