import React, { useMemo } from 'react';

interface ShakyTextProps {
  text: string;
  intensity?: 'low' | 'mid' | 'high';
  mode?: 'twitch' | 'tremble';
  density?: number; // 0..1, share of letters that move (twitch mode)
  className?: string;
}

const hash = (n: number, a: number, b: number, c: number) =>
  Math.abs(Math.sin(n * a + b) * c) % 1;

const AMP = { low: 0.6, mid: 1, high: 1.7 };
const X_SCALE = 0.3; // horizontal travel relative to vertical
const Y_SCALE = 0.7;
const ROT_DEG = 2.4;

interface Glyph {
  ch: string;
  style?: React.CSSProperties;
}

// twitch: every letter flinches in staggered, quick hops with holds between. tremble: constant shiver.
export const ShakyText = React.memo<ShakyTextProps>(
  ({ text, intensity = 'mid', mode = 'twitch', density = 1, className }) => {
    const words = useMemo(() => {
      const amp = AMP[intensity];
      let n = 0;
      return text.split(' ').map((word) => {
        const glyphs: Glyph[] = Array.from(word).map((ch) => {
          const i = n++;
          const h1 = hash(i, 12.9898, 78.233, 43758.5453);
          const h2 = hash(i, 93.9898, 67.345, 24634.6345);
          const h3 = hash(i, 41.2317, 19.871, 15731.7431);
          const h4 = hash(i, 7.1311, 3.917, 9371.1129);
          const moving = mode === 'tremble' || h4 < density;
          if (!moving) return { ch };
          const dur = mode === 'tremble' ? 0.22 + h1 * 0.2 : 0.9 + h1 * 1.0;
          return {
            ch,
            style: {
              ['--sx' as any]: ((h2 - 0.5) * 2.6 * amp * X_SCALE).toFixed(2),
              ['--sy' as any]: ((h3 - 0.5) * 2.6 * amp * Y_SCALE).toFixed(2),
              ['--sr' as any]: ((h1 - 0.5) * ROT_DEG * amp).toFixed(2),
              animation:
                (mode === 'tremble' ? 'shakyTremble ' : 'shakyTwitch ') +
                dur.toFixed(2) + 's cubic-bezier(0.2, 0.8, 0.2, 1) ' + (-(h2 * dur)).toFixed(2) + 's infinite',
            } as React.CSSProperties,
          };
        });
        return glyphs;
      });
    }, [text, intensity, mode, density]);

    return (
      <span className={className} aria-label={text}>
        {words.map((glyphs, w) => (
          <React.Fragment key={w}>
            {w > 0 && ' '}
            <span aria-hidden="true" style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>
              {glyphs.map((g, k) =>
                g.style ? (
                  <span key={k} className="shaky-glyph" style={g.style}>
                    {g.ch}
                  </span>
                ) : (
                  g.ch
                )
              )}
            </span>
          </React.Fragment>
        ))}
      </span>
    );
  }
);

export default ShakyText;
