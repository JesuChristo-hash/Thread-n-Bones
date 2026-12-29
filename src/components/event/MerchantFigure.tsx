import React from 'react';

const BASE = import.meta.env.BASE_URL || './';

/** The Merchant's pictures, made by scripts/build-merchant.mjs, which prints their sizes. Awake and asleep lie exactly on each other. */
const PICTURES = {
  /** Standing, scale in one hand and the other held out to be paid */
  whole: [730, 1000],
  /** Leaning over a counter. His body is cut off level at 91% of the way down; only his hands reach below that. */
  awake: [875, 1000],
  asleep: [875, 1000],
  /** One arm from above, coming down from the top, two fingers pressing on whatever it slides */
  arm: [367, 900],
} as const;
export type MerchantPose = keyof typeof PICTURES;
/** How far down the leaning figure his body ends: the counter's far edge goes there */
const COUNTER_AT = 0.913;

const pictureUrl = (pose: MerchantPose): string => `${BASE}assets/merchant/${pose}.webp`;
export const getMerchantUrls = (): string[] => (Object.keys(PICTURES) as MerchantPose[]).map(pictureUrl);

export const MerchantPicture: React.FC<{ pose: MerchantPose; height: number; className?: string }> = ({ pose, height, className = '' }) => {
  const [w, h] = PICTURES[pose];
  return (
    <img
      src={pictureUrl(pose)}
      alt=""
      aria-hidden="true"
      draggable={false}
      width={Math.round((w * height) / h)}
      height={height}
      className={`block max-w-none select-none pointer-events-none ${className}`}
    />
  );
};

/** The whole man on the floor of his crypt, at the left of the stage */
export const MerchantStanding: React.FC<{ height: number }> = ({ height }) => (
  <div className="relative">
    <div
      aria-hidden="true"
      className="absolute -inset-x-10 -inset-y-6"
      style={{ background: 'radial-gradient(ellipse farthest-side at 50% 46%, rgba(138,98,52,0.3) 0%, rgba(96,66,36,0.12) 55%, transparent 100%)' }}
    />
    <div
      aria-hidden="true"
      className="absolute left-[14%] right-[6%] -bottom-3 h-9"
      style={{ background: 'radial-gradient(ellipse farthest-side, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.55) 55%, transparent 100%)' }}
    />
    <MerchantPicture pose="whole" height={height} className="relative" />
  </div>
);

/**
 * Him behind a counter that runs the width of the stage, hands on the wood. `top` is where the figure starts and
 * `middle` where his face is, both in stage pixels; the counter's edge follows from them.
 */
export const MerchantAtCounter: React.FC<{ asleep?: boolean; top: number; middle: number; height: number }> = ({ asleep, top, middle, height }) => {
  const width = (PICTURES.awake[0] * height) / PICTURES.awake[1];
  return (
    <>
      <div
        aria-hidden="true"
        className="absolute"
        style={{
          left: middle - width * 0.8,
          top: top - 20,
          width: width * 1.6,
          height,
          background: 'radial-gradient(ellipse farthest-side at 50% 50%, rgba(138,98,52,0.3) 0%, rgba(96,66,36,0.12) 55%, transparent 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0"
        style={{
          top: Math.round(top + height * COUNTER_AT),
          borderTop: '2px solid #5a3d25',
          backgroundColor: '#1d120b',
          backgroundImage: [
            'radial-gradient(ellipse 46% 120% at 50% 0%, transparent 0%, rgba(5,3,2,0.86) 100%)',
            'linear-gradient(to bottom, rgba(42,26,16,0.45) 0%, rgba(20,12,8,0.72) 60%, rgba(8,5,3,0.9) 100%)',
            `url("${BASE}assets/text/wood.jpg")`,
          ].join(', '),
          backgroundSize: 'auto, auto, 260px 260px',
          boxShadow: '0 -12px 26px rgba(0,0,0,0.55), inset 0 10px 18px rgba(0,0,0,0.5)',
        }}
      />
      <div className={`absolute ${asleep ? 'merchant-sleeps lite-still' : 'merchant-leans'}`} style={{ left: middle - width * 0.465, top }}>
        <MerchantPicture pose={asleep ? 'asleep' : 'awake'} height={height} />
      </div>
    </>
  );
};
