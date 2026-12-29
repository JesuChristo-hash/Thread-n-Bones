import React from 'react';
import sheet from '../data/crestSheet.json';
import { toAssetSlug } from '../data/gameData';

/**
 * Crests in their metal sockets, from the sheets scripts/build-crests.mjs makes: one sheet for each width, drawn on the
 * pixel grid of the 250x364 card frame.
 */
const [ONE, TWO, THREE, FIVE, MANY] = sheet.tiers;
const PLACE = new Map(sheet.crests.map((slug, i) => [slug, i]));
/** The most crests a card has room to show. */
export const MOST_CRESTS = 8;

const sheetUrl = (base: string, width: number): string => `${base}/assets/cardbases/crests_${width}.webp`;
export const getCrestSheetUrls = (base: string): string[] => sheet.tiers.map((width) => sheetUrl(base, width));

/**
 * Where a card's crests sit, by how many it has: how wide, and the middle of each in frame pixels. All of a card's
 * crests are one size, and all lie between the stat gems (middles 40 and 210, 27 round) and the arch, which ends at 262.
 * The parchment's middle is 125.
 */
export const CREST_LAYOUT: { width: number; at: [number, number][] }[] = [
  { width: ONE, at: [] },
  { width: ONE, at: [[125, 309]] },
  { width: TWO, at: [[97, 312], [153, 312]] },
  { width: THREE, at: [[95, 288], [155, 288], [125, 326]] },
  { width: FIVE, at: [[103, 286], [147, 286], [103, 329], [147, 329]] },
  { width: FIVE, at: [[81, 286], [125, 286], [169, 286], [103, 329], [147, 329]] },
  { width: MANY, at: [[85, 284], [125, 284], [165, 284], [85, 324], [125, 324], [165, 324]] },
  { width: MANY, at: [[65, 284], [105, 284], [145, 284], [185, 284], [85, 324], [125, 324], [165, 324]] },
  { width: MANY, at: [[45, 281], [85, 281], [125, 281], [165, 281], [205, 281], [85, 322], [125, 322], [165, 322]] },
];

/** One crest in its socket, filling the box it is put in. Null for a crest without a picture. */
const CrestSocket: React.FC<{ sigil: string; base: string; width?: number; label?: string; className?: string; style?: React.CSSProperties }> = ({
  sigil,
  base,
  width = ONE,
  label,
  className = '',
  style,
}) => {
  const n = PLACE.get(toAssetSlug(sigil));
  if (n === undefined) return null;
  const [col, row] = [n % sheet.cols, Math.floor(n / sheet.cols)];
  return (
    <div
      role="img"
      aria-label={label}
      className={`rounded-full ${className}`}
      style={{
        backgroundImage: `url(${sheetUrl(base, width)})`,
        backgroundSize: `${sheet.cols * 100}% ${sheet.rows * 100}%`,
        backgroundPosition: `${(col / (sheet.cols - 1)) * 100}% ${(row / (sheet.rows - 1)) * 100}%`,
        ...style,
      }}
    />
  );
};

export const hasCrestPicture = (sigil: string): boolean => PLACE.has(toAssetSlug(sigil));
export default CrestSocket;
