import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { SoundEffectType } from '../../audio/ChiptuneAudio';
import { holdTransition } from '../../utils/transitionGate';
import { buildArrival, playArrival, prefersReducedMotion, rehearse } from '../event/arrivalPlayer';
import { ENTRANCES } from './bossEntrances';
import { BossNameplate, BossScene } from './BossScenery';
import { pictureUrl } from './BossFigure';
import type { BossIntro } from './bossIntros';

interface Props {
  intro: BossIntro;
  /** The curtains are closing or shut */
  covered: boolean;
  lite: boolean;
  onClose: () => void;
  triggerSfx: (type: SoundEffectType) => void;
}

/** Art that will not load must not keep the player behind the curtains */
const ART_WAIT_MS = 2500;

/**
 * A boss comes in, over the board, once the curtains part. The first press or key only skips to the end; the next one
 * (or Space, see App) begins the fight. Set up and shown once behind the curtains, as the events are.
 */
export const BossEntrance: React.FC<Props> = ({ intro, covered, lite, onClose, triggerSfx }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const animationsRef = useRef<Animation[]>([]);
  const [arriving, setArriving] = useState(true);
  const [plain] = useState(() => lite || prefersReducedMotion());
  const sfxRef = useRef(triggerSfx);
  sfxRef.current = triggerSfx;
  const arrival = ENTRANCES[intro.art][intro.brief ? 'brief' : 'full'];

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!arriving || !root) return;
    animationsRef.current = buildArrival(root, arrival, plain);
    const release = holdTransition();
    const giveUp = window.setTimeout(release, ART_WAIT_MS);
    const name = new Image();
    name.src = pictureUrl(`name_${intro.art}`);
    let gone = false;
    Promise.allSettled([name, ...root.querySelectorAll('img')].map((img) => img.decode()))
      .then(() => rehearse(animationsRef.current, () => gone))
      .then(release);
    return () => {
      gone = true;
      window.clearTimeout(giveUp);
      release();
      animationsRef.current.forEach((a) => a.cancel());
      animationsRef.current = [];
    };
  }, [arriving, arrival, plain, intro.art]);

  useEffect(() => {
    if (!arriving || covered) return;
    return playArrival(animationsRef.current, arrival, plain, sfxRef.current, () => setArriving(false));
  }, [arriving, covered, arrival, plain]);

  return (
    <div
      ref={rootRef}
      onClick={() => { if (!arriving) onClose(); }}
      className="absolute inset-0 z-[60] overflow-hidden bg-[#060404] cursor-pointer select-none"
    >
      <div data-arrive="stage" className="absolute left-1/2 top-1/2 w-[1280px] h-[720px] -ml-[640px] -mt-[360px]">
        <BossScene boss={intro.art} />
        <div className="absolute inset-x-0 bottom-[14px] flex flex-col items-center text-center">
          <span data-arrive="eyebrow" className={`${intro.art === 'begotten' ? 'mb-5' : 'mb-1.5'} text-xs font-mono font-bold uppercase tracking-[0.36em] text-[#d8c3a0] [text-shadow:0_1px_5px_#000,0_0_2px_#000]`}>
            {intro.eyebrow}
          </span>
          <BossNameplate boss={intro.art} />
          <p data-arrive="subtitle" className="mt-2.5 font-['Cinzel',_serif] italic text-sm tracking-[0.08em] text-[#eadabd] [text-shadow:0_1px_4px_#000]">
            {intro.subtitle}
          </p>
          <div data-arrive="hint" className="mt-1.5 text-[11px] font-mono uppercase tracking-[0.28em] text-[#a8906f]">
            Click or press Space to begin
          </div>
        </div>
      </div>
    </div>
  );
};
