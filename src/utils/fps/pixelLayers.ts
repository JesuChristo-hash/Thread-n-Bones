import type { FpsRendererState } from './types';

// Low-res layer used by the megastructure view-model code: draws at the wall buffer's resolution,
// then scales up with nearest-neighbour so the result shares the walls' pixel grid.
export const PIXEL_LAYERS = new WeakMap<object, { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }>();

export function beginPixelLayer(state: FpsRendererState, W: number, H: number): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  const bw = state.offCanvas.width;
  const bh = state.offCanvas.height;
  let layer = PIXEL_LAYERS.get(state);
  if (!layer || layer.canvas.width !== bw || layer.canvas.height !== bh) {
    const canvas = document.createElement('canvas');
    canvas.width = bw;
    canvas.height = bh;
    const lctx = canvas.getContext('2d');
    if (!lctx) return null;
    layer = { canvas, ctx: lctx };
    PIXEL_LAYERS.set(state, layer);
  }
  const lctx = layer.ctx;
  lctx.setTransform(1, 0, 0, 1, 0, 0);
  lctx.clearRect(0, 0, bw, bh);
  lctx.setTransform(bw / W, 0, 0, bh / H, 0, 0);
  lctx.imageSmoothingEnabled = false;
  return lctx;
}

export function endPixelLayer(target: CanvasRenderingContext2D, state: FpsRendererState, W: number, H: number): void {
  const layer = PIXEL_LAYERS.get(state);
  if (!layer) return;
  target.imageSmoothingEnabled = false;
  target.drawImage(layer.canvas, 0, 0, layer.canvas.width, layer.canvas.height, 0, 0, W, H);
}

export let PAP_SHEEN_CANVAS: HTMLCanvasElement | null = null;

export let PAP_SHEEN_CTX: CanvasRenderingContext2D | null = null;

export const PAP_MASK_CACHE = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();

export function getPapWeaponOnlyMask(spr: HTMLCanvasElement): HTMLCanvasElement | null {
  const mw = Math.min(240, spr.width);
  const mh = Math.min(160, spr.height);
  const cached = PAP_MASK_CACHE.get(spr);
  if (cached && cached.width === mw && cached.height === mh) return cached;
  const mc = document.createElement('canvas');
  mc.width = mw;
  mc.height = mh;
  const mctx = mc.getContext('2d');
  if (!mctx) return null;
  mctx.imageSmoothingEnabled = false;
  mctx.drawImage(spr, 0, 0, mw, mh);
  let hasPixels = false;
  try {
    const img = mctx.getImageData(0, 0, mw, mh);
    const d = img.data;
    for (let y = 0; y < mh; y++) {
      for (let x = 0; x < mw; x++) {
        const i = (y * mw + x) * 4;
        const a = d[i + 3];
        if (a === 0) continue;
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];
        // Keep only gun-metal & magenta plasma cores so PaP camo never tints gloves, sleeves, or molten overheat glow
        const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
        const isGunMetal = maxC >= 36 && b > r + 4 && g >= r - 2 && b >= g - 2;
        const isPlasmaCore = r > 185 && b > 95 && r > g + 55;
        if (!isGunMetal && !isPlasmaCore) {
          d[i + 3] = 0;
        } else {
          hasPixels = true;
        }
      }
    }
    if (!hasPixels) return null;
    mctx.putImageData(img, 0, 0);
  } catch {
    return null;
  }
  PAP_MASK_CACHE.set(spr, mc);
  return mc;
}

export function drawPapSheenOverSprite(
  ctx: CanvasRenderingContext2D,
  spr: HTMLCanvasElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  t: number
): void {
  if (typeof document === 'undefined' || spr.width <= 0 || spr.height <= 0) return;
  const mask = getPapWeaponOnlyMask(spr);
  if (!mask) return;
  const w = mask.width;
  const h = mask.height;
  if (!PAP_SHEEN_CANVAS) {
    PAP_SHEEN_CANVAS = document.createElement('canvas');
    PAP_SHEEN_CTX = PAP_SHEEN_CANVAS.getContext('2d');
  }
  const sCanvas = PAP_SHEEN_CANVAS;
  const sctx = PAP_SHEEN_CTX;
  if (!sctx) return;
  if (sCanvas.width !== w || sCanvas.height !== h) {
    sCanvas.width = w;
    sCanvas.height = h;
  }
  sctx.globalCompositeOperation = 'copy';
  sctx.imageSmoothingEnabled = false;
  sctx.drawImage(mask, 0, 0, w, h);
  sctx.globalCompositeOperation = 'source-in';
  const shift = ((t * 0.72) % 1) * w;
  const grad = sctx.createLinearGradient(shift - w * 0.55, 0, shift + w * 0.75, h);
  grad.addColorStop(0.0, '#581c87');
  grad.addColorStop(0.24, '#c026d3');
  grad.addColorStop(0.44, '#22d3ee');
  grad.addColorStop(0.56, '#f0abfc');
  grad.addColorStop(0.76, '#7e22ce');
  grad.addColorStop(1.0, '#38bdf8');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, w, h);
  // Crisp scrolling neon circuit lines drawn OVER the masked gradient (source-atop preserves mask)
  sctx.globalCompositeOperation = 'source-atop';
  sctx.fillStyle = 'rgba(240, 249, 255, 0.55)';
  const bandY = Math.floor((t * 28) % h);
  for (let k = -1; k <= 2; k++) {
    const yy = (bandY + k * 14 + h) % h;
    sctx.fillRect(0, yy, w, 1);
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = 0.58 + 0.16 * Math.sin(t * 5.2);
  ctx.drawImage(sCanvas, dx, dy, dw, dh);
  ctx.restore();
}
