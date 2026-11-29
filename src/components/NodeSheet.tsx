import React from 'react';
import { MapFigurineSharedDefs, MapFigurineToken, type FigurineKind } from './MapFigurineTokens';
import { MAP_NODE_META, BOSS_DISPLAY_META } from '../data/mapGenerator';

const BASE = (import.meta as any).env?.BASE_URL || './';

const BOSS_FIGURINES: [string, string][] = [
  ['boss_zealot', 'Zealot'],
  ['boss_begotten', 'The Begotten'],
  ['boss_weaver', 'The Weaver'],
  ['boss_bonelord', 'BoneLord'],
];

const OTHER_TOKENS: [string, string][] = [
  ['player', 'Player pawn'],
  ['obscured', 'Obscured node (?)'],
];

const BACKGROUNDS = [
  'altarevent.jpg', 'bonelordevent.jpg', 'campfireevent.jpg', 'choiceevent.jpg', 'costeventbg.jpg',
  'merchant_event.jpg', 'trialevent.jpg', 'tribeeventbg.jpg', 'weaverevent.jpg',
  'zealotboss.jpg', 'begottenboss.jpg', 'weaverboss.jpg', 'finalboss.jpg',
  'battlebg1.jpg', 'battlebg2.jpg', 'battlebg3.jpg', 'battlebg4.jpg',
  'crossroads-select.jpg', 'deck-selection.jpg', 'draft.jpg', 'gameover.jpg', 'splash.jpg',
  'fire_altarevent.jpg', 'fire_bonelordevent.jpg', 'fire_campfireevent.jpg', 'fire_choiceevent.jpg',
  'fire_costeventbg.jpg', 'fire_crossroads-select.jpg', 'fire_merchant_event.jpg', 'fire_trialevent.jpg',
  'fire_tribeevent.jpg', 'fire_weaverevent.jpg', 'fire_zealotboss.jpg',
];

const Card: React.FC<{ kind: string; title: string; line2?: string; line3?: string; desc?: string }> = ({
  kind, title, line2, line3, desc,
}) => (
  <div className="flex flex-col items-center gap-1.5 p-4 rounded-sm border border-[#3a2c25] bg-[#14100f] text-center">
    <div
      className="w-44 h-44 flex items-center justify-center rounded-full text-[#dfc088]"
      style={{ background: 'radial-gradient(circle, #2b221e 0%, #0f0b0a 100%)' }}
    >
      <MapFigurineToken kind={kind as FigurineKind} className="w-32 h-32" />
    </div>
    <div className="mt-1 font-['Cinzel',_serif] font-bold text-sm uppercase tracking-[0.14em] text-[#f1e2c6]">{title}</div>
    {line2 && <div className="text-[10px] uppercase tracking-[0.22em] text-[#b88f54]">{line2}</div>}
    {line3 && <div className="font-mono text-[10px] text-[#8c7a68]">{line3}</div>}
    {desc && <div className="text-[11px] leading-snug text-[#a8957f] max-w-[200px]">{desc}</div>}
  </div>
);

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="mb-10">
    <h2 className="mb-4 font-['Cinzel',_serif] font-black text-lg uppercase tracking-[0.2em] text-[#e7c98a] border-b border-[#3a2c25] pb-2">
      {title}
    </h2>
    <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))' }}>{children}</div>
  </section>
);

export const NodeSheet: React.FC = () => {
  const nodeKeys = Object.keys(MAP_NODE_META);
  const bossMeta = BOSS_DISPLAY_META as unknown as Record<string, { name: string; title: string; desc: string }>;
  return (
    <div className="fixed inset-0 overflow-y-auto bg-[#0a0807] text-[#d6c2a5] p-6 sm:p-10 z-[9999]">
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <MapFigurineSharedDefs />
      </svg>
      <h1 className="mb-1 font-['Cinzel',_serif] font-black text-2xl uppercase tracking-[0.22em] text-[#f6dc93]">
        Thread &amp; Bones - Node Contact Sheet
      </h1>
      <p className="mb-8 font-mono text-xs text-[#8c7a68]">
        {nodeKeys.length} node icons, {BOSS_FIGURINES.length} boss figurines, {OTHER_TOKENS.length} other tokens, {BACKGROUNDS.length} backgrounds
      </p>

      <Section title="Node icons">
        {nodeKeys.map((k) => {
          const m = (MAP_NODE_META as any)[k];
          return <Card key={k} kind={k} title={m.title} line2={m.tag} line3={k + '  |  ' + m.tone} desc={m.desc} />;
        })}
      </Section>

      <Section title="Boss figurines">
        {BOSS_FIGURINES.map(([kind, bossKey]) => {
          const b = bossMeta[bossKey];
          return <Card key={kind} kind={kind} title={b ? b.name : kind} line2={b ? b.title : undefined} line3={kind} desc={b ? b.desc : undefined} />;
        })}
      </Section>

      <Section title="Other tokens">
        {OTHER_TOKENS.map(([kind, label]) => (
          <Card key={kind} kind={kind} title={label} line3={kind} />
        ))}
      </Section>

      <Section title="Backgrounds">
        {BACKGROUNDS.map((f) => (
          <div key={f} className="flex flex-col gap-1.5 p-2 rounded-sm border border-[#3a2c25] bg-[#14100f]">
            <img
              src={BASE + 'assets/backgrounds/' + f}
              alt={f}
              loading="lazy"
              className="w-full object-cover rounded-[2px]"
              style={{ aspectRatio: '16 / 9' }}
            />
            <div className="font-mono text-[10px] text-[#8c7a68] text-center">{f}</div>
          </div>
        ))}
      </Section>
    </div>
  );
};

export default NodeSheet;
