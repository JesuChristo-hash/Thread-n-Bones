/**
 * The title's block lettering, drawn as one outline per word. Typed as text, each block was a separate glyph: thin
 * seams showed between them, and the colour started over under the letters' feet.
 */
import React from 'react';

/** █ is a whole block, ▀ ▄ its upper and lower half, ▌ its left half */
export const THREAD_ROWS = [
  '    ███        ▄█    █▄       ▄████████    ▄████████    ▄████████ ████████▄',
  '▀█████████▄   ███    ███     ███    ███   ███    ███   ███    ███ ███   ▀███',
  '   ▀███▀▀██   ███    ███     ███    ███   ███    █▀    ███    ███ ███    ███',
  '    ███   ▀  ▄███▄▄▄▄███▄▄  ▄███▄▄▄▄██▀  ▄███▄▄▄       ███    ███ ███    ███',
  '    ███     ▀▀███▀▀▀▀███▀  ▀▀███▀▀▀▀▀   ▀▀███▀▀▀     ▀███████████ ███    ███',
  '    ███       ███    ███   ▀███████████   ███    █▄    ███    ███ ███    ███',
  '    ███       ███    ███     ███    ███   ███    ███   ███    ███ ███   ▄███',
  '   ▄████▀     ███    █▀      ███    ███   ██████████   ███    █▀  ████████▀',
  '    ██                       ███    ███',
];
export const AMPERSAND_ROWS = [
  '    ▄▄▄▄',
  '   ██  ██',
  '   ▀██▄█▀',
  '   ▄████▄▄█▀',
  '   ██▀  ██▄',
  '   ▀█▄▄██▀▀█▄',
];
export const BONES_ROWS = [
  '  ▀█████████▄   ▄██████▄  ███▄▄▄▄      ▄████████    ▄████████',
  '    ███    ███ ███    ███ ███▀▀▀██▄   ███    ███   ███    ███',
  '    ███    ███ ███    ███ ███   ███   ███    █▀    ███    █▀',
  '   ▄███▄▄▄██▀  ███    ███ ███   ███  ▄███▄▄▄       ███',
  '  ▀▀███▀▀▀██▄  ███    ███ ███   ███ ▀▀███▀▀▀     ▀███████████',
  '    ███    ██▄ ███    ███ ███   ███   ███    █▄           ███',
  '    ███    ███ ███    ███ ███   ███   ███    ███    ▄█    ███',
  '  ▄█████████▀   ▀██████▀   ▀█   █▀    ██████████  ▄████████▀',
];
export const BEGIN_RITUAL_ROWS = [
  '          ▀█████████▄   ▄████████    ▄██████▄   ▄█  ███▄▄▄▄           ▄████████  ▄█     ███     ███    █▄     ▄████████  ▄█',
  '           ███    ███  ███    ███   ███    ███ ███  ███▀▀▀██▄        ███    ███ ███ ▀█████████▄ ███    ███   ███    ███ ███',
  '           ███    ███  ███    █▀    ███    █▀  ███▌ ███   ███        ███    ███ ███▌   ▀███▀▀██ ███    ███   ███    ███ ███',
  '          ▄███▄▄▄██▀  ▄███▄▄▄      ▄███        ███▌ ███   ███       ▄███▄▄▄▄██▀ ███▌    ███   ▀ ███    ███   ███    ███ ███',
  '         ▀▀███▀▀▀██▄ ▀▀███▀▀▀     ▀▀███ ████▄  ███▌ ███   ███      ▀▀███▀▀▀▀▀   ███▌    ███     ███    ███ ▀███████████ ███',
  '           ███    ██▄  ███    █▄    ███    ███ ███  ███   ███      ▀███████████ ███     ███     ███    ███   ███    ███ ███',
  '           ███    ███  ███    ███   ███    ███ ███  ███   ███        ███    ███ ███     ███     ███    ███   ███    ███ ███▌    ▄',
  '         ▄█████████▀   ██████████   ████████▀  █▀    ▀█   █▀         ███    ███ █▀     ▄████▀   ████████▀    ███    █▀  █████▄▄██',
  '                                                                     ███    ███                                             ▀',
];

/** How far the glyph's ink reaches over its cell, as [left, top, right, bottom] in half cells */
const INK: Record<string, [number, number, number, number]> = {
  '█': [0, 0, 2, 2], '▀': [0, 0, 2, 1], '▄': [0, 1, 2, 2], '▌': [0, 0, 1, 2],
};

interface Outline {
  path: string;
  /** Size of the ink itself, in blocks */
  cols: number;
  rows: number;
}

/** Walks round the ink's edge, so no two pieces of a letter ever meet in a visible line */
function traceOutline(art: string[]): Outline {
  const filled = new Set<string>();
  let minX = Infinity;
  let maxX = 0;
  art.forEach((row, y) => [...row].forEach((glyph, x) => {
    const ink = INK[glyph];
    if (!ink) return;
    for (let iy = ink[1]; iy < ink[3]; iy++) for (let ix = ink[0]; ix < ink[2]; ix++) filled.add(`${x * 2 + ix},${y * 2 + iy}`);
    minX = Math.min(minX, x * 2 + ink[0]);
    maxX = Math.max(maxX, x * 2 + ink[2]);
  }));
  const next = new Map<string, string[]>();
  const edge = (x1: number, y1: number, x2: number, y2: number) => {
    const from = `${x1},${y1}`;
    next.set(from, [...(next.get(from) ?? []), `${x2},${y2}`]);
  };
  filled.forEach((cell) => {
    const [x, y] = cell.split(',').map(Number);
    if (!filled.has(`${x},${y - 1}`)) edge(x, y, x + 1, y);
    if (!filled.has(`${x + 1},${y}`)) edge(x + 1, y, x + 1, y + 1);
    if (!filled.has(`${x},${y + 1}`)) edge(x + 1, y + 1, x, y + 1);
    if (!filled.has(`${x - 1},${y}`)) edge(x, y + 1, x, y);
  });
  const place = (point: string) => {
    const [x, y] = point.split(',').map(Number);
    return `${(x - minX) / 2} ${y / 2}`;
  };
  let path = '';
  for (const start of next.keys()) {
    while (next.get(start)?.length) {
      let at = start;
      path += `M${place(at)}`;
      do {
        at = next.get(at)!.pop()!;
        path += `L${place(at)}`;
      } while (at !== start);
      path += 'z';
    }
  }
  return { path, cols: (maxX - minX) / 2, rows: art.length };
}
const outlines = new Map<string[], Outline>();

interface BlockLetteringProps {
  art: string[];
  /** One block, in stage pixels */
  cell: [number, number];
  /** Colours from the top of the word to its foot, as [colour, place] */
  colours: Array<[string, number]>;
  className?: string;
  style?: React.CSSProperties;
}

export const BlockLettering: React.FC<BlockLetteringProps> = ({ art, cell: [w, h], colours, className, style }) => {
  const id = React.useId().replace(/:/g, '');
  if (!outlines.has(art)) outlines.set(art, traceOutline(art));
  const { path, cols, rows } = outlines.get(art)!;
  return (
    <svg
      width={cols * w}
      height={rows * h}
      viewBox={`0 0 ${cols} ${rows}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`block overflow-visible pointer-events-none ${className ?? ''}`}
      style={style}
    >
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={rows}>
        {colours.map(([colour, at]) => <stop key={at} offset={at} stopColor={colour} />)}
      </linearGradient>
      <path d={path} fill={`url(#${id})`} fillRule="evenodd" />
    </svg>
  );
};
