import React from 'react';
import sheet from '../data/crestSheet.json';
import { toAssetSlug } from '../data/gameData';

/**
 * Crests on their sewn leather patches, from the sheets scripts/build-crests.mjs makes: one sheet for each width, drawn on the
 * pixel grid of the 250x364 card frame.
 */
const WIDEST = sheet.tiers[0];
const PLACE = new Map(sheet.crests.map((slug, i) => [slug, i]));

const sheetUrl = (base: string, width: number): string => `${base}/assets/cardbases/crests_${width}.webp`;
export const getCrestSheetUrls = (base: string): string[] => sheet.tiers.map((width) => sheetUrl(base, width));

/**
 * Where a card's crests sit, by how many it has: how wide, and the middle of each in frame pixels. All of a card's crests
 * are one size. The user placed them by hand (the page of scripts/place-crests.mjs, under /layout), so change them there.
 */
export const CREST_LAYOUT = sheet.layout as { width: number; at: [number, number][] }[];
/** The most crests a card has room to show. */
export const MOST_CRESTS = CREST_LAYOUT.length - 1;

/** One crest on its patch, filling the box it is put in. Null for a crest without a picture. */
const CrestSocket: React.FC<{ sigil: string; base: string; width?: number; label?: string; className?: string; style?: React.CSSProperties }> = ({
  sigil,
  base,
  width = WIDEST,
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
