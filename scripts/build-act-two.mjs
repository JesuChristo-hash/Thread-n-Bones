/**
 * The pictures of Act II's cutscene (public/assets/cutscenes/act2/), never made by hand.
 *   node scripts/build-act-two.mjs "<folder of masters>"   cuts the painted ribs into six arches, and the hall at its water
 *   node scripts/build-act-two.mjs                         only the stills, taken from the living scene itself
 * Run it again after any change to src/components/cutscene/ or to the title's threads (title/titleRig, titleShaders).
 * `BOX` in actTwoScene.ts is where each arch lay in the painting: another painting means other numbers there.
 */
import { buildAct } from './cutsceneArt.mjs';

/** The ribs on nothing, and the hall of bones over its black water */
const masters = ['Gemini_Generated_Image_af2200ddb321f535.png', 'Gemini_Generated_Image_18502a2028b25d57.jpeg'];

/** Runs in the page. Curves are read off the ribs at 1400 wide: down the middle of each rib, and where its joint of the spine begins. */
const cut = async ([ribs, hall]) => {
  const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = s; });
  const sheet = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return [k, k.getContext('2d', { willReadFrequently: true })]; };
  const W = 1400, H = 788;
  const PAIRS = [
    { top: -1, l: [[600, 8], [500, 2], [400, 2], [250, 25], [100, 95], [30, 210], [22, 400], [40, 560], [70, 700], [110, 785]], r: [[815, 8], [890, 2], [960, 2], [1150, 25], [1300, 90], [1372, 210], [1385, 400], [1360, 560], [1335, 700], [1290, 785]] },
    { top: 45, l: [[610, 62], [470, 52], [350, 95], [250, 180], [190, 290], [165, 430], [170, 560], [210, 660], [260, 715]], r: [[800, 65], [930, 52], [1050, 95], [1150, 180], [1215, 290], [1240, 430], [1220, 560], [1180, 660], [1130, 715]] },
    { top: 115, l: [[615, 135], [500, 138], [400, 190], [335, 270], [300, 360], [295, 470], [320, 570], [380, 655]], r: [[780, 130], [900, 140], [1000, 190], [1060, 270], [1095, 360], [1100, 470], [1075, 570], [1020, 655]] },
    { top: 170, l: [[630, 190], [540, 200], [460, 250], [425, 300], [405, 360], [400, 420]], r: [[770, 190], [860, 200], [930, 250], [980, 310], [1000, 370], [1005, 420]] },
    { top: 220, l: [[640, 238], [570, 255], [500, 320], [465, 400], [465, 490], [490, 560], [515, 600]], r: [[765, 240], [830, 255], [895, 320], [930, 400], [935, 490], [910, 560], [885, 600]] },
    { top: 262, l: [[650, 275], [590, 290], [540, 340], [518, 430], [525, 510], [555, 570]], r: [[750, 280], [810, 295], [860, 350], [880, 430], [868, 510], [840, 570]] },
  ];
  const image = await load(ribs);
  const [small, x] = sheet(W, H); x.drawImage(image, 0, 0, W, H);
  const a = x.getImageData(0, 0, W, H).data;
  // every pixel of bone belongs to the rib it hangs on: grown outwards from all the curves at once
  const own = new Int8Array(W * H).fill(-1), spine = new Uint8Array(W * H); let edge = [];
  const seed = (X, Y, k, isSpine) => { X |= 0; Y |= 0; if (X < 0 || Y < 0 || X >= W || Y >= H) return; const o = Y * W + X; if (a[o * 4 + 3] > 60 && own[o] < 0) { own[o] = k; spine[o] = isSpine ? 1 : 0; edge.push(o); } };
  PAIRS.forEach((p, k) => {
    for (const c of [p.l, p.r]) for (let i = 1; i < c.length; i++) for (let t = 0; t <= 1; t += 0.01) seed(c[i - 1][0] + (c[i][0] - c[i - 1][0]) * t, c[i - 1][1] + (c[i][1] - c[i - 1][1]) * t, k, false);
    for (let Y = Math.max(0, p.top); Y < (PAIRS[k + 1]?.top ?? 332); Y++) for (let X = 640; X < 762; X++) seed(X, Y, k, true);
  });
  while (edge.length) { const next = []; for (const o of edge) for (const d of [1, -1, W, -W]) { const n = o + d; if (n < 0 || n >= own.length || (Math.abs(d) === 1 && ((n / W) | 0) !== ((o / W) | 0))) continue; if (own[n] < 0 && a[n * 4 + 3] > 10) { own[n] = own[o]; spine[n] = spine[o]; next.push(n); } } edge = next; }
  const out = {};
  PAIRS.forEach((p, k) => {
    const mask = new Uint8ClampedArray(W * H * 4); let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let o = 0; o < own.length; o++) {
      const X = o % W, Y = (o / W) | 0;
      // a little of the joint before it goes with it, or a gap opens as we come nearer
      let v = own[o] === k ? 1 : own[o] === k - 1 && Y > p.top - 60 && X > 596 && X < 804 && (spine[o] || Y > p.top - 14) ? 1 : 0;
      // one pixel over each seam: the source's own edge does the cutting everywhere else
      if (!v && own[o] >= 0) for (const d of [1, -1, W, -W]) if (own[o + d] === k) v = 1;
      if (v) { mask[o * 4 + 3] = 255; x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X); y1 = Math.max(y1, Y); }
    }
    const [mc, mx] = sheet(W, H); mx.putImageData(new ImageData(mask, W, H), 0, 0);
    x0 -= 3; y0 -= 3; x1 += 4; y1 += 4; if (k === 0) { x0 = 0; y0 = 0; x1 = W; y1 = H; }
    const q = image.width / W, s = [0.42, 0.5, 0.62, 0.7, 1, 1][k] * q;
    const [c, y] = sheet(Math.round((x1 - x0) * s), Math.round((y1 - y0) * s)); y.imageSmoothingQuality = 'high';
    y.drawImage(image, x0 * q, y0 * q, (x1 - x0) * q, (y1 - y0) * q, 0, 0, c.width, c.height);
    y.globalCompositeOperation = 'destination-in'; y.drawImage(mc, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height);
    out[`rib_${k + 1}`] = c.toDataURL('image/webp', 0.86); console.log(k + 1, x0, y0, x1, y1);
  });
  // the hall down to its own water line; the water is the game's
  const h = await load(hall); const rows = Math.round(h.height * (862 / 1449));
  const [hc, hx] = sheet(h.width, rows); hx.drawImage(h, 0, 0);
  out.hall = hc.toDataURL('image/webp', 0.86);
  return out;
};

await buildAct({ act: 2, masters, cut, folder: process.argv[2] });
