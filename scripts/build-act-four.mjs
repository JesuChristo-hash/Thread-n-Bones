/**
 * The pictures of Act IV's cutscene (public/assets/cutscenes/act4/), never made by hand.
 *   node scripts/build-act-four.mjs "<folder of masters>"   cuts the ground along its crack, the flying things and the puppet apart
 *   node scripts/build-act-four.mjs                         only the stills, taken from the living scene itself
 * Run it again after any change to src/components/cutscene/ or to the title's threads (title/titleRig, titleShaders).
 * The Ossifex's face is the one of his own entrance (build-boss-art.mjs). The puppet's joints are `LIMBS` in actFourPuppet.ts.
 */
import { buildAct } from './cutsceneArt.mjs';

/** The whirlpool, the ground on nothing, the twelve things that fly, and the unfinished puppet */
const masters = ['Gemini_Generated_Image_e278885e72c7fdf4.jpeg', 'Gemini_Generated_Image_cfc32c5a43442c77.png', 'Gemini_Generated_Image_1b8b2583d9f8bcc6.png', 'half_puppet.png'];

/** Runs in the page. All places are read off the masters in their own pixels. */
const cut = async (sources) => {
  const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = s; });
  const sheet = (w, h) => { const k = document.createElement('canvas'); k.width = Math.round(w); k.height = Math.round(h); const x = k.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; return [k, x]; };
  const [spiral, ground, things, puppet] = await Promise.all(sources.map(load));
  const out = {};
  const done = (name, c, q = 0.86) => { out[name] = c.toDataURL('image/webp', q); };
  const path = (x, pts, X0, Y0, s) => { x.beginPath(); pts.forEach(([X, Y]) => x.lineTo((X - X0) * s, (Y - Y0) * s)); x.closePath(); };

  // ---------- the whirlpool, set exactly round the middle of its hole ----------
  {
    const [m, mx] = sheet(1024, 1024);
    mx.drawImage(spiral, 0, 0, 1024, 1024);
    const d = mx.getImageData(0, 0, 1024, 1024).data;
    const black = (x, y) => d[(y * 1024 + x) * 4] < 12;
    let [cx, cy] = [512, 512];
    for (let i = 0; i < 4; i++) {
      const run = (dx, dy) => { let n = 0; while (black(Math.round(cx + dx * n), Math.round(cy + dy * n))) n++; return n; };
      cx += (run(1, 0) - run(-1, 0)) / 2; cy += (run(0, 1) - run(0, -1)) / 2;
    }
    let r = 0; for (let k = 0; k < 64; k++) { let n = 0; const [c, s] = [Math.cos(k / 64 * 6.2832), Math.sin(k / 64 * 6.2832)]; while (black(Math.round(cx + c * n), Math.round(cy + s * n))) n++; r += n / 64; }
    const half = Math.min(cx, cy, 1024 - cx, 1024 - cy);
    console.log('hole', cx, cy, 'radius of it by the whole', (r / (2 * half)).toFixed(4));
    const [c, x] = sheet(1500, 1500), k = spiral.width / 1024;
    x.drawImage(spiral, (cx - half) * k, (cy - half) * k, 2 * half * k, 2 * half * k, 0, 0, 1500, 1500);
    done('spiral', c, 0.82);
  }

  // ---------- the ground, parted down the middle of its crack ----------
  {
    const Y0 = 320, s = 0.86;
    const CRACK = [[1512, 300], [1512, 786], [1532, 800], [1522, 812], [1478, 838], [1500, 862], [1538, 884], [1562, 896], [1534, 918], [1500, 948], [1454, 978], [1440, 1010], [1446, 1050], [1436, 1096], [1452, 1150], [1448, 1210], [1462, 1282]];
    for (const [name, side, x0, x1] of [['ground_l', 0, 0, 1580], ['ground_r', 2986, 1420, 2986]]) {
      const [c, x] = sheet((x1 - x0) * s, (1280 - Y0) * s);
      path(x, [[side, 300], ...CRACK, [side, 1282]], x0, Y0, s); x.clip();
      x.drawImage(ground, x0, Y0, x1 - x0, 1280 - Y0, 0, 0, c.width, c.height);
      done(name, c);
    }
  }

  // ---------- what flies ----------
  const THINGS = {
    grave: [166, 34, 518, 478], cross: [862, 38, 1158, 462], coffin: [1406, 62, 1946, 458], lantern: [2194, 34, 2506, 474],
    arch: [106, 574, 586, 974], pew: [726, 550, 1286, 978], fence: [1406, 534, 1958, 978], stone: [2130, 590, 2558, 950],
    tree: [66, 1014, 582, 1490], path: [714, 1082, 1302, 1438], book: [1450, 1058, 1906, 1462], skull: [2174, 1078, 2534, 1442],
  };
  for (const [name, [x0, y0, x1, y1]] of Object.entries(THINGS)) {
    const [c, x] = sheet((x1 - x0) * 0.86, (y1 - y0) * 0.86);
    x.drawImage(things, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height);
    done(name, c);
    console.log(name, x1 - x0, y1 - y0);
  }
  // ---------- bare stone for the ring, off the faces of both gravestones ----------
  {
    const [c, x] = sheet(400, 200);
    x.drawImage(things, 2246, 650, 186, 186, 0, 0, 200, 200);
    x.drawImage(things, 258, 120, 140, 140, 200, 0, 200, 200);
    done('bare', c, 0.9);
  }

  // ---------- the puppet, one picture to each limb, all on the same sheet so that nothing has to be put back ----------
  const LIMBS = {
    head: [[320, 30], [470, 30], [474, 150], [458, 178], [440, 186], [429, 214], [425, 250], [392, 254], [374, 238], [322, 200]],
    arm: [[272, 272], [312, 278], [324, 300], [322, 330], [312, 415], [320, 460], [322, 512], [300, 480], [262, 474], [262, 440], [276, 410]],
    hand: [[262, 448], [318, 448], [322, 512], [308, 560], [312, 590], [330, 690], [326, 712], [306, 742], [250, 716], [254, 650], [228, 640], [228, 598], [262, 590], [272, 520]],
    stump: [[549, 288], [560, 274], [588, 280], [592, 400], [612, 440], [612, 540], [590, 602], [552, 560], [552, 440], [544, 410], [556, 380]],
    peg: [[322, 592], [350, 584], [372, 600], [386, 640], [390, 690], [390, 800], [402, 1020], [362, 1020], [340, 720], [328, 640]],
    thigh: [[506, 590], [520, 584], [552, 592], [552, 630], [530, 750], [566, 780], [566, 822], [528, 822], [500, 828], [470, 812], [470, 780], [492, 736], [506, 640]],
    shin: [[472, 806], [500, 812], [534, 806], [536, 850], [524, 960], [524, 1010], [542, 1112], [452, 1112], [452, 1006], [474, 950]],
  };
  const all = (x, pts) => { path(x, pts, 0, 0, 1); x.fill(); };
  for (const [name, pts] of Object.entries(LIMBS)) {
    const [m, mx] = sheet(864, 1152); mx.filter = 'blur(0.8px)'; all(mx, pts);
    const [c, x] = sheet(864, 1152); x.drawImage(puppet, 0, 0, 864, 1152); x.globalCompositeOperation = 'destination-in'; x.drawImage(m, 0, 0);
    if (name === 'shin') { x.globalCompositeOperation = 'destination-out'; path(x, [[472, 780], [540, 780], [528, 822], [500, 828], [476, 818]], 0, 0, 1); }
    done(`puppet_${name}`, c, 0.88);
  }
  {
    const [c, x] = sheet(864, 1152); x.drawImage(puppet, 0, 0, 864, 1152); x.globalCompositeOperation = 'destination-out'; Object.values(LIMBS).forEach((p) => all(x, p));
    // crumbs of the limbs that lay outside their outlines
    const p = x.getImageData(0, 0, 864, 1152), seen = new Uint8Array(864 * 1152);
    for (let n = 0; n < seen.length; n++) {
      if (seen[n] || p.data[n * 4 + 3] < 8) continue;
      const heap = [n], got = []; seen[n] = 1;
      while (heap.length) { const m = heap.pop(); got.push(m); for (const k of [m - 1, m + 1, m - 864, m + 864]) if (k >= 0 && k < seen.length && !seen[k] && p.data[k * 4 + 3] >= 8) { seen[k] = 1; heap.push(k); } }
      if (got.length < 400) got.forEach((m) => { p.data[m * 4 + 3] = 0; });
    }
    x.putImageData(p, 0, 0);
    done('puppet_body', c, 0.88);
  }
  return out;
};

await buildAct({ act: 4, masters, cut, folder: process.argv[2] });
