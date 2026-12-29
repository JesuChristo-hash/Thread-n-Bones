import { useEffect, useState } from 'react';
import eyes from '../data/cardArtEyes.json';
import { paintBackdrop, paintCreature, type ArtLook, type Pixels } from './cardArtPaint';

/**
 * Keeps the pictures of cloned, crested and sewn cards. Each is painted once, the first time it is asked for, from the
 * plain picture the card would have shown, and kept until the page closes.
 */
const EYES = eyes as unknown as Record<string, number[][]>;
const done = new Map<string, string>();
const under = new Map<string, Promise<string>>();

const slugOf = (url: string): string => /\/(\w+)\.webp/.exec(url)?.[1] || '';
const keyOf = (url: string, look: ArtLook): string => `${look}|${url}`;

const canvas = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingEnabled = false;
  return [c, g];
};

const paint = async (url: string, look: ArtLook): Promise<string> => {
  const img = new Image();
  img.src = url;
  await img.decode();
  // Every picture is saved with each of its pixels as a 2x2 block: painted at one, and handed back as it came
  const [w, h] = [Math.round(img.naturalWidth / 2), Math.round(img.naturalHeight / 2)];
  const [, small] = canvas(w, h);
  small.drawImage(img, 0, 0, w, h);
  const src: Pixels = { w, h, data: small.getImageData(0, 0, w, h).data };
  const slug = slugOf(url);
  const out = slug === 'art_bg' ? paintBackdrop(src, look) : paintCreature(src, look, slug, EYES[slug] ?? []);
  const [flat, flatPen] = canvas(out.w, out.h);
  const pixels = flatPen.createImageData(out.w, out.h);
  pixels.data.set(out.data);
  flatPen.putImageData(pixels, 0, 0);
  const [big, bigPen] = canvas(out.w * 2, out.h * 2);
  bigPen.drawImage(flat, 0, 0, out.w * 2, out.h * 2);
  const blob = await new Promise<Blob | null>(r => big.toBlob(r));
  if (!blob) return url;
  const made = URL.createObjectURL(blob);
  const ready = new Image();
  ready.src = made;
  await ready.decode();
  return made;
};

/** Paints a picture ahead of time. One that cannot be painted falls back to the plain one. */
export const warmArtLook = (url: string, look: ArtLook): Promise<string> => {
  const key = keyOf(url, look);
  let job = under.get(key);
  if (!job) {
    job = paint(url, look).catch(() => url).then(made => (done.set(key, made), made));
    under.set(key, job);
  }
  return job;
};

/** The picture to show, or null for the moment it is still being painted. Without a look it is the plain one. */
export const useArtLook = (url: string, look: ArtLook | null): string | null => {
  const [, seen] = useState(0);
  const made = look ? done.get(keyOf(url, look)) ?? null : url;
  useEffect(() => {
    if (!look || made) return;
    let here = true;
    void warmArtLook(url, look).then(() => here && seen(n => n + 1));
    return () => {
      here = false;
    };
  }, [url, look, made]);
  return made;
};
