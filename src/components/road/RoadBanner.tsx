/**
 * The map's cloth banners: a rod, dark red weave with a frayed hem, burned away in Act IV. The large one hangs by two threads beside
 * the place being looked at (RoadMap moves it); the small one tells what one carries.
 */
import React from 'react';
import { BOSS_DISPLAY_META, MAP_NODE_META, type ActBossType, type MapNode, type NodeMeta } from '../../data/mapGenerator';
import { getSigilDisplayName } from '../../data/gameData';
import { getFigureUrl } from './roadArt';
import { ROAD_BOSSES } from './roadLook';

const NICKS = [97.2, 98.6, 97.4, 99.2, 97.8, 98.9, 96.6, 99.1, 97.7, 98.8, 97.4, 99.5, 97.6, 98.7, 96.4, 99.2];
const FRAY = `polygon(0% 0%,100% 0%,${Array.from({ length: 101 }, (_, i) => `${100 - i}% ${NICKS[i % 16]}%`).join(',')})`;
const BURNED: Array<[number, number]> = [
  [100, 90.5], [97.8, 95.8], [95.8, 92.2], [93.2, 98.4], [91.2, 91], [88.6, 94.2], [86.8, 92.8], [84.6, 87.8], [81.8, 99.2], [79.6, 93.4],
  [77.2, 95.8], [75, 90.6], [71.8, 98.2], [69.6, 94.4], [67.8, 95.2], [65.6, 88], [63.2, 96.8], [61, 93.2], [58.4, 99.5], [56.2, 92.6],
  [53.4, 90.2], [50.8, 95.6], [48.6, 91.4], [45.8, 98.6], [43.4, 94.2], [41.4, 95.8], [38.8, 88.6], [35.8, 99.3], [33.4, 92.4], [30.8, 94.8],
  [28.6, 91.2], [25.6, 98.4], [23.2, 93], [21, 89.2], [18.2, 96.4], [16, 92.8], [13.2, 99.1], [10.6, 91.4], [8.2, 95.4], [5.8, 93.2],
  [3.4, 97.6], [1.4, 91.8], [0, 89.8],
];
const BURN = `polygon(0% 0%,100% 0%,${BURNED.map(([x, y]) => `${x}% ${y}%`).join(',')})`;
const BURN_LINE = BURNED.map((p) => p.join(',')).join(' ');
const SWAY = ['', 'bannerSwayGentle 7s ease-in-out infinite', 'bannerSwayMid 12s linear infinite', 'bannerSwayBrisk 10s linear infinite', 'bannerSwayGentle 7s ease-in-out infinite'];
const RIPPLE = [0, 5.8, 3, 2.5];
const SHEEN = [0, 0.07, 0.14, 0.18];
const WAVE = [0, 5, 14, 22];

/** The folds the wind puts in the cloth, more of them with each act. Has to be on the page once. */
export const RoadWaves = () => (
  <svg width="0" height="0" className="absolute" aria-hidden="true">
    {[1, 2, 3].map((act) => (
      <filter key={act} id={`road-wave-${act}`} x="-28%" y="-6%" width="156%" height="116%">
        <feTurbulence type="fractalNoise" baseFrequency="0.0028 0.012" numOctaves={1} seed={7} result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale={WAVE[act]} xChannelSelector="R" yChannelSelector="G" />
      </filter>
    ))}
  </svg>
);

const Cloth = ({ act }: { act: number }) =>
  act === 4 ? (
    <>
      <div className="road-cloth" data-burned style={{ clipPath: BURN }}>
        <div className="road-weave" />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <polyline points={BURN_LINE} fill="none" stroke="rgba(234,88,12,.4)" strokeWidth={5} vectorEffect="non-scaling-stroke" />
          <polyline points={BURN_LINE} fill="none" stroke="rgba(255,150,60,.9)" strokeWidth={1.6} vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="road-char" />
      </div>
      <span className="road-cinder lite-hide" style={{ left: '26%' }} />
      <span className="road-cinder lite-hide" style={{ left: '71%', animationDelay: '3.7s' }} />
    </>
  ) : (
    <>
      <div className="road-cloth lite-plain" style={{ clipPath: FRAY, filter: `url(#road-wave-${act})` }}>
        <div className="road-weave" />
        <div className={`road-hem banner-hem banner-hem-s${act} lite-still`} />
        <div className="road-foot" />
      </div>
      <div className="road-sheen" style={{ clipPath: FRAY, opacity: SHEEN[act] }}>
        <div className="lite-still" style={{ animation: `bannerClothRippleGPU ${RIPPLE[act]}s linear infinite` }} />
      </div>
    </>
  );

const Banner: React.FC<{ act: number; red?: boolean; delay?: number; children: React.ReactNode }> = ({ act, red, delay = 0, children }) => (
  <>
    <div className="road-rod">
      <u />
      {[8, 30, 70, 92].map((at) => <i key={at} style={{ left: `${at}%` }} />)}
      <b style={{ left: -2 }} />
      <b style={{ right: -2 }} />
    </div>
    <div className="road-sway lite-still" data-red={red || undefined} style={{ animation: SWAY[act], animationDelay: `${delay}s` }}>
      <Cloth act={act} />
      <div className="road-in">
        <div className="road-stitch" />
        <span className="road-corner" data-side="left" />
        <span className="road-corner" data-side="right" />
        {children}
      </div>
    </div>
  </>
);

export type PlaceState = 'open' | 'ahead' | 'cut';
const STATE_WORD: Record<PlaceState, string> = { open: 'Reachable', ahead: 'Ahead', cut: 'Forsaken' };
const WEATHERED: NodeMeta = { ...MAP_NODE_META.start, title: 'Weathered Carving', tag: 'Unknown', desc: 'Rain and lichen have eroded this rune. Step closer to read its omen.', tone: 'neutral' };
export const getPlaceName = (node: MapNode, bossType: ActBossType) => (node.type === 'boss' ? BOSS_DISPLAY_META[bossType].name : MAP_NODE_META[node.type].title);

/** What a place is. `hidden`: the vow that keeps its nature from being read is sworn. */
export const PlaceBanner = React.memo(({ node, act, bossType, state, touch, hidden }: { node: MapNode; act: number; bossType: ActBossType; state: PlaceState; touch: boolean; hidden: boolean }) => {
  const meta = hidden ? WEATHERED : MAP_NODE_META[node.type];
  const boss = node.type === 'boss' ? BOSS_DISPLAY_META[bossType] : null;
  const figure = boss ? ROAD_BOSSES[bossType].figure : hidden ? 'unknown' : node.type;
  const cue = { open: touch ? 'Tap again to advance' : 'Select to advance', ahead: 'Further along the trail', cut: 'Route sealed behind you' }[state];
  return (
    <Banner act={act} red={meta.tone === 'boss' || meta.tone === 'combat'}>
      <div className="road-top"><hr /><span><s data-state={state} />{STATE_WORD[state]}<em>|</em><q>{meta.tag}</q></span><hr /></div>
      <div className="road-niche"><s /><s /><s /><s /><img src={getFigureUrl(figure)} alt="" /></div>
      <h2>{boss ? boss.name : meta.title}</h2>
      {boss && <h3>{boss.title}</h3>}
      <div className="road-rule"><hr /><s /><hr /></div>
      <p>{boss ? boss.desc : meta.desc}</p>
      <div className="road-cue" data-state={state}>{cue}</div>
    </Banner>
  );
});

/** What one carries: cards, blood, and the totem's two halves */
export const Ledger = React.memo(({ act, cards, blood, totem }: { act: number; cards: number; blood: number; totem: { head: string | null; body: string | null } }) => (
  <Banner act={act} delay={-1.8}>
    <div className="road-cols">
      <div>
        <svg viewBox="0 0 24 24" color="#dfc088"><rect x="4" y="4.5" width="9.5" height="14" rx="1.2" transform="rotate(-11 8.5 11.5)" fill="currentColor" opacity=".45" /><rect x="9.5" y="4.5" width="9.5" height="14" rx="1.2" transform="rotate(7 14 11.5)" fill="currentColor" /><polygon points="14.3,9.2 15.9,11.5 14.3,13.8 12.7,11.5" fill="#2a0a0c" /></svg>
        <b>{cards}</b><i>Deck</i>
      </div>
      <div>
        <svg viewBox="0 0 24 24"><path d="M12 2.5S5.6 10 5.6 14.4a6.4 6.4 0 0 0 12.8 0C18.4 10 12 2.5 12 2.5Z" fill="#dc4b3e" /><path d="M9.6 13.6c-.4 1.6.1 3.1 1.2 4.1-.9-.3-1.8-1.4-1.8-3 0-.8.2-1.5.6-2.1Z" fill="#ffd6ce" opacity=".72" /></svg>
        <b className="road-blood">{blood}<small>oz</small></b><i>Blood</i>
      </div>
      <div>
        <svg viewBox="0 0 24 24" fill="#ede0c8"><circle cx="12" cy="5.6" r="3.4" /><path d="M8.4 9.6h7.2l3.6 3.2-1.4 1.6-2.2-1.7.6 8.3h-2.6L12 16l-1.6 5h-2.6l.6-8.3-2.2 1.7-1.4-1.6Z" /><path d="M10.2 12.4l3.6 3.2M13.8 12.4l-3.6 3.2" stroke="#2a0a0c" strokeWidth="1.2" /></svg>
        <b className="road-totem">{totem.head || totem.body ? <>{totem.head ?? '—'}<br />{totem.body ? getSigilDisplayName(totem.body) : '—'}</> : 'Unstitched'}</b><i>Effigy</i>
      </div>
    </div>
  </Banner>
));
