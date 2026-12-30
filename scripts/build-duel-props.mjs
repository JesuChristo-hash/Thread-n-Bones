/**
 * The duel table: its slab for each act and the solid pieces on it, seen by the table's own camera and inked like the
 * painted figures. The camera never moves, so they are baked, in layers the game moves by hand (`src/components/duel/table/`):
 *   <piece>          as it stands, without blood or light
 *   <piece>_full     only what blood or light changes, laid over it and uncovered as far as wanted
 *   <piece>_front    what lies before the blood: reflections, marks and metal on the near side of the glass
 *   node scripts/build-duel-props.mjs [slab|plinth|runnel|jar|hose|commit|deck ... or one name]      (no names: all)
 * Where everything stands is `src/components/duel/table/tableWorld.json`, read by the game too: change it only there.
 * The shapes are `duel-props/shader.mjs` and `duel-props/slab.mjs`. A picture of the owner's in docs/duel-redesign/art
 * (`duel_iron.png`, `duel_slab1..4.png`) takes the place of the stand-in. ANGLE=gl with a graphics card, else software.
 */
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ink, solid, VERTEX } from './duel-props/shader.mjs';
import { slab } from './duel-props/slab.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public/assets/duel');
const world = JSON.parse(readFileSync(join(root, 'src/components/duel/table/tableWorld.json'), 'utf8'));
const { chromium } = createRequire(import.meta.url)('playwright');
/** Drawn at this many pixels to one of the stage, kept at `KEEP`: the ink's edges are smoothed on the way down */
const DRAW = 4;
const KEEP = 2;
/** The slab covers this much of the stage */
const SLAB = [60, 140, 1160, 580];

const flat = Math.sqrt(1 - world.down ** 2);
/** The point of the table under a point of the stage */
const ground = ([sx, sy]) => {
  const v = 516 - sy;
  const y = (v * world.far) / (world.down * world.far - v * flat);
  return [(sx - 640) / (world.far / (world.far + flat * y)), y];
};
const clampY = (target) => 38 + ((world.runnel.long - 84) * 9) / (target + 5);
const runnelAt = ground(world.runnel.at);
const jarAt = ground(world.jar.at);

const jobs = [];
const add = (piece, name, shared, looks) => jobs.push({ piece, name, box: (world[piece] ?? world.button).box, looks: Object.entries(looks).map(([as, more]) => ({ as, all: { ...shared, ...more } })) });
for (const down of [0, 1]) add('plinth', down ? 'plinth_down' : 'plinth', { at: ground(world.plinth.at), down }, { '': {}, _full: { lit: 1 } });
add('plinth', 'plinth_half', { at: ground(world.plinth.at), blink: 0.4 }, { '': {} });
add('plinth', 'plinth_shut', { at: ground(world.plinth.at), blink: 0.02 }, { '': {} });
for (const target of [5, 10, 15])
  for (const [seal, clamp] of ['open', 'shut', 'burst'].entries())
    add('runnel', `runnel_${target}_${clamp}`, { at: runnelAt, target, seal, long: world.runnel.long }, { '': {}, _full: { fill: 1 }, _front: { front: 1 } });
for (const tier of [1, 2, 3]) {
  const tall = world.jar.tall[tier - 1];
  add('jar', `jar_${tier}`, { at: jarAt, tier, top: tall, brim: world.jar.full[tier - 1] }, { '': {}, _full: { fill: 1 }, _front: { front: 1 } });
  for (const target of [5, 10, 15])
    add('hose', `hose_${target}_${tier}`, { from: [runnelAt[0] + 62, runnelAt[1] + clampY(target), 15], to: [...jarAt, tall + 14] }, { '': {}, _full: { fill: 1 } });
}
for (const word of ['commit', 'committed']) add('commit', word, { at: ground(world.commit.at), size: world.commit.size, word }, { '': {}, _full: { lit: 1 } });
for (const plate of ['button', 'button_low', 'oz']) jobs.push({ piece: 'plate', name: `plate_${plate}`, box: world[plate].box, looks: [{ as: '', all: { at: ground(world[plate].at), size: world[plate].size } }] });
add('bones', 'bones', { at: ground(world.bones.at), size: world.bones.size }, { '': {} });
for (const [n, letter] of ['s', 'c'].entries())
  for (const count of [1, 3, 6, 10]) {
    const [bx, by, bw, bh] = world.deck.box;
    const at = ground([world.piles[n], world.deck.at[1]]);
    jobs.push({ piece: 'deck', name: `deck_${letter}_${count}`, box: [bx + world.piles[n] - world.deck.at[0], by, bw, bh], looks: [{ as: '', all: { at, size: world.deck.size, word: letter, count, from: [0.744, 0, 0] } }] });
  }
for (const [n, side] of ['left', 'right'].entries()) {
  const [bx, by, bw, bh] = world.lid.box;
  const [x, y] = world.coffin.at[n];
  jobs.push({ piece: 'lid', name: `lid_${side}`, box: [bx + x - world.lid.at[0], by, bw, bh], looks: [{ as: '', all: { at: ground([x, y]) } }] });
}
for (const [lit, name] of ['eye', 'eye_hot'].entries()) jobs.push({ piece: 'eye', name, box: world.eye.box, looks: [{ as: '', all: { at: [world.eye.box[0] + 32, world.eye.box[1] + 32], lit } }] });
for (const act of [1, 2, 3, 4]) jobs.push({ piece: 'slab', name: `slab${act}`, act });
const wanted = process.argv.slice(2);
const todo = jobs.filter((j) => !wanted.length || wanted.some((w) => j.piece === w || j.name === w));

const picture = (f) => `data:image/${/png$/.test(f) ? 'png' : /webp$/.test(f) ? 'webp' : 'jpeg'};base64,${readFileSync(f, 'base64')}`;
const mine = (name, standIn) => { const f = join(root, 'docs/duel-redesign/art', name); return picture(existsSync(f) ? f : join(root, standIn)); };
const art = {
  iron: mine('duel_iron.png', 'public/assets/text/slate.jpg'),
  brass: picture(join(root, 'docs/duel-redesign/art/brass.jpg')),
  bone: picture(join(root, 'docs/duel-redesign/art/bone_surface.jpg')),
  back: picture(join(root, 'public/assets/cardbases/cardbacks.png')),
  star: picture(join(root, 'public/assets/text/plinth.png')),
  s: picture(join(out, 'letter_s.webp')),
  c: picture(join(out, 'letter_c.webp')),
  stones: ['public/assets/props/fullbg1.jpeg', 'public/assets/duel/slab2_stone.webp', 'public/assets/props/fullbg23.jpeg', 'public/assets/props/fullbg4.jpeg'].map((f, i) => mine(`duel_slab${i + 1}.png`, f)),
};
/** COMMIT and COMMITTED in the blocks the game has always written them in */
const WORDS = {
  committed: ` ▄████████  ▄██████▄    ▄▄▄▄███▄▄▄▄     ▄▄▄▄███▄▄▄▄    ▄█     ███         ███        ▄████████ ████████▄  
███    ███ ███    ███ ▄██▀▀▀███▀▀▀██▄ ▄██▀▀▀███▀▀▀██▄ ███  ▀█████████▄ ▀█████████▄  ███    ███ ███   ▀███ 
███    █▀  ███    ███ ███   ███   ███ ███   ███   ███ ███▌   ▀███▀▀██    ▀███▀▀██   ███    █▀  ███    ███ 
███        ███    ███ ███   ███   ███ ███   ███   ███ ███▌    ███   ▀     ███   ▀  ▄███▄▄▄     ███    ███ 
███        ███    ███ ███   ███   ███ ███   ███   ███ ███▌    ███         ███     ▀▀███▀▀▀     ███    ███ 
███    █▄  ███    ███ ███   ███   ███ ███   ███   ███ ███     ███         ███       ███    █▄  ███    ███ 
███    ███ ███    ███ ███   ███   ███ ███   ███   ███ ███     ███         ███       ███    ███ ███   ▄███ 
████████▀   ▀██████▀   ▀█   ███   █▀   ▀█   ███   █▀  █▀    ▄████▀      ▄████▀      ██████████ ████████▀  `,
  commit: ` ▄████████  ▄██████▄    ▄▄▄▄███▄▄▄▄     ▄▄▄▄███▄▄▄▄    ▄█     ███     
 ███    ███ ███    ███ ▄██▀▀▀███▀▀▀██▄ ▄██▀▀▀███▀▀▀██▄ ███  ▀█████████▄ 
███    █▀  ███    ███ ███   ███   ███ ███   ███   ███ ███▌   ▀███▀▀██ 
███        ███    ███ ███   ███   ███ ███   ███   ███ ███▌    ███   ▀ 
███        ███    ███ ███   ███   ███ ███   ███   ███ ███▌    ███     
███    █▄  ███    ███ ███   ███   ███ ███   ███   ███ ███     ███     
███    ███ ███    ███ ███   ███   ███ ███   ███   ███ ███     ███     
████████▀   ▀██████▀   ▀█   ███   █▀   ▀█   ███   █▀  █▀    ▄████▀    `,
};

mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: [`--use-angle=${process.env.ANGLE || 'swiftshader'}`, '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log(String(e)));
  await page.evaluate(async ({ VERTEX, INK, art, WORDS, DRAW, KEEP, camera }) => {
    const c = document.createElement('canvas');
    const g = c.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: false, alpha: true });
    g.getExtension('EXT_color_buffer_float');
    const programs = {};
    const make = (key, f) => {
      if (programs[key]) return programs[key];
      const P = g.createProgram();
      for (const [t, s] of [[g.VERTEX_SHADER, VERTEX], [g.FRAGMENT_SHADER, f]]) {
        const x = g.createShader(t);
        g.shaderSource(x, s); g.compileShader(x);
        if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(`${key}: ${g.getShaderInfoLog(x)}`);
        g.attachShader(P, x);
      }
      g.linkProgram(P);
      if (!g.getProgramParameter(P, g.LINK_STATUS)) throw Error(`${key}: ${g.getProgramInfoLog(P)}`);
      return (programs[key] = P);
    };
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const load = async (src) => { const m = new Image(); m.src = src; await m.decode(); return m; };
    const texture = (unit, source, wrap = g.MIRRORED_REPEAT) => {
      g.activeTexture(g.TEXTURE0 + unit);
      g.bindTexture(g.TEXTURE_2D, g.createTexture());
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, source);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
      for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, wrap);
    };
    texture(0, await load(art.iron));
    texture(1, await load(art.brass));
    texture(5, await load(art.bone));
    texture(6, await load(art.back), g.CLAMP_TO_EDGE);
    // What is cut into the dish: the star's own picture, the inscriptions round it, the cracks. 180 units across.
    const cut = document.createElement('canvas');
    cut.width = cut.height = 1080;
    const x = cut.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 1080, 1080); x.translate(540, 540); x.scale(6, 6);
    const star = document.createElement('canvas');
    star.width = star.height = 450;
    const sx = star.getContext('2d');
    sx.drawImage(await load(art.star), 0, 0, 450, 450);
    const px = sx.getImageData(0, 0, 450, 450);
    for (let i = 0; i < px.data.length; i += 4) { const v = Math.min(255, px.data[i] * 1.25) * px.data[i + 3] / 255; px.data[i] = px.data[i + 1] = px.data[i + 2] = v; px.data[i + 3] = 255; }
    sx.putImageData(px, 0, 0);
    x.globalCompositeOperation = 'lighten';
    x.drawImage(star, -66, -66, 132, 132);
    x.fillStyle = '#fff'; x.font = '700 8.6px "DejaVu Serif", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const verse = 'SANGVIS \u2022 EXCIDIVM \u2022 ALTAR \u2022 OBLATIO \u2022 MORTALIS \u2022 SACRIFICIVM \u2022 VOID \u2022 ';
    for (let i = 0; i < verse.length; i++) { x.save(); x.rotate((i / verse.length) * Math.PI * 2); x.fillText(verse[i], 0, -73); x.restore(); }
    x.strokeStyle = '#d8d8d8'; x.lineWidth = 1; x.lineJoin = x.lineCap = 'round'; x.scale(1.72, 1.72); x.translate(-50, -50);
    for (const d of ['M8 24L14 27L13 33L21 36L24 43L31 45', 'M13 33L6 37', 'M21 36L24 30L22 25', 'M91 74L85 72L84 66L77 64L74 57', 'M84 66L90 63', 'M77 64L79 70L76 76', 'M26 92L29 86L27 80L33 76L32 70', 'M29 86L36 88', 'M76 9L72 14L75 19L70 23L71 29', 'M98 48L92 50L90 55', 'M2 55L8 57L10 62']) x.stroke(new Path2D(d));
    texture(4, cut);
    // Letters stand up from their ground: red where they are, green how high (rounded at the rim), blue the light they throw
    const raised = (w, h, paint) => {
      const flat = document.createElement('canvas');
      flat.width = w; flat.height = h;
      const f = flat.getContext('2d');
      paint(f, w, h);
      const soft = (px) => { const s = document.createElement('canvas'); s.width = w; s.height = h; const q = s.getContext('2d'); q.filter = `blur(${px}px)`; q.drawImage(flat, 0, 0); return q.getImageData(0, 0, w, h).data; };
      const [a, b, l] = [soft(1), soft(h * 0.03), soft(h * 0.09)];
      const to = new ImageData(w, h);
      for (let i = 0; i < a.length; i += 4) { to.data[i] = a[i + 3]; to.data[i + 1] = Math.max(0, Math.min(255, (b[i + 3] - 118) * 1.95)); to.data[i + 2] = l[i + 3]; to.data[i + 3] = 255; }
      return to;
    };
    const words = {};
    for (const [name, text] of Object.entries(WORDS)) {
      const rows = text.split('\n').map((r) => [...r]);
      const wide = Math.max(...rows.map((r) => r.length));
      words[name] = (ratio) => raised(1424, Math.round(1424 / ratio), (f, w, h) => {
        const cell = Math.min((w * 0.98) / wide, ((h * 0.98) / rows.length) * 0.468);
        const line = cell / 0.468, x0 = (w - wide * cell) / 2, y0 = (h - rows.length * line) / 2;
        f.fillStyle = '#fff';
        rows.forEach((r, y) => r.forEach((ch, x) => {
          const part = { '\u2588': [0, 0, 1, 1], '\u2580': [0, 0, 1, 0.5], '\u2584': [0, 0.5, 1, 0.5], '\u258c': [0, 0, 0.5, 1], '\u2590': [0.5, 0, 0.5, 1] }[ch];
          if (part) f.fillRect(x0 + (x + part[0]) * cell - 0.4, y0 + (y + part[1]) * line - 0.4, part[2] * cell + 0.8, part[3] * line + 0.8);
        }));
      });
    }
    for (const name of ['s', 'c']) {
      const m = await load(art[name]);
      words[name] = () => raised(720, 968, (f, w, h) => { const wide = (m.width / m.height) * h; f.drawImage(m, (w - wide) / 2, 0, wide, h); });
    }
    const stones = await Promise.all(art.stones.map(load));

    const use = (P, values) => {
      g.useProgram(P);
      const l = g.getAttribLocation(P, 'a');
      g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
      for (const [n, v] of Object.entries(values)) {
        const at = g.getUniformLocation(P, n);
        if (at) Array.isArray(v) ? g[`uniform${v.length}f`](at, ...v) : g.uniform1f(at, v);
      }
      for (const [n, unit] of Object.entries({ uIron: 0, uBrass: 1, uC: 2, uN: 3, uCut: 4, uBone: 5, uBack: 6, uText: 7, uStone: 8 })) { const at = g.getUniformLocation(P, n); if (at) g.uniform1i(at, unit); }
    };
    const inTiles = (W, H) => {
      g.viewport(0, 0, W, H); g.enable(g.SCISSOR_TEST);
      for (let y = 0; y < H; y += 240) for (let x = 0; x < W; x += 240) { g.scissor(x, y, 240, 240); g.drawArrays(g.TRIANGLES, 0, 3); g.finish(); }
      g.disable(g.SCISSOR_TEST);
    };
    const read = (W, H) => {
      const px = new Uint8Array(W * H * 4);
      g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, px);
      const up = new Uint8ClampedArray(px.length);
      for (let y = 0; y < H; y++) up.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
      return new ImageData(up, W, H);
    };
    const draw = (piece, glsl, [bx, by, bw, bh], u) => {
      const W = bw * DRAW, H = bh * DRAW;
      c.width = W; c.height = H;
      if (u.word) texture(7, words[u.word](u.size[0] / u.size[1]), g.CLAMP_TO_EDGE);
      const fb = g.createFramebuffer();
      g.bindFramebuffer(g.FRAMEBUFFER, fb);
      const made = [2, 3].map((unit, i) => {
        g.activeTexture(g.TEXTURE0 + unit);
        const t = g.createTexture();
        g.bindTexture(g.TEXTURE_2D, t);
        g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA16F, W, H);
        for (const f of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, f, g.NEAREST);
        g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, t, 0);
        return t;
      });
      g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]);
      const uR = [1280 * DRAW, 720 * DRAW], uOff = [bx * DRAW, (720 - by - bh) * DRAW], uAt = u.at ?? [0, 0];
      use(make(piece, glsl), { uR, uOff, uAt, uBox: [W, H], uSize: u.size ?? [1, 1], uFrom: u.from ?? [0, 0, 0], uTo: u.to ?? [0, 0, 0], uTier: u.tier ?? 1, uFill: u.fill ?? 0, uT: u.target ?? 5, uLit: u.lit ?? 0, uSeal: u.seal ?? 0, uDown: u.down ?? 0, uFront: u.front ?? 0, uBlink: u.blink ?? 1, uCount: u.count ?? 1, uTop: u.top ?? 1, uLong: u.long ?? 1, uFullZ: u.brim ?? 1 });
      inTiles(W, H);
      g.bindFramebuffer(g.FRAMEBUFFER, null);
      use(make('ink', INK), { uR, uOff, uAt, uSize2: [W, H], uLit: u.lit ?? 0, uDown: u.down ?? 0, uPlinth: piece === 'plinth' ? 1 : 0, uCam: camera });
      g.viewport(0, 0, W, H); g.disable(g.BLEND); g.drawArrays(g.TRIANGLES, 0, 3);
      const data = read(W, H);
      made.forEach((t) => g.deleteTexture(t)); g.deleteFramebuffer(fb);
      return data;
    };
    const save = (data, scale, quality) => {
      const from = document.createElement('canvas');
      from.width = data.width; from.height = data.height;
      from.getContext('2d').putImageData(data, 0, 0);
      const to = document.createElement('canvas');
      to.width = data.width * scale; to.height = data.height * scale;
      const t = to.getContext('2d');
      t.imageSmoothingQuality = 'high';
      t.drawImage(from, 0, 0, to.width, to.height);
      return to.toDataURL('image/webp', quality);
    };
    window.bake = ({ piece, box, looks }, glsl) => {
      const base = draw(piece, glsl, box, looks[0].all);
      return looks.map(({ as, all }, n) => {
        const now = n ? draw(piece, glsl, box, all) : base;
        if (as === '_full') for (let i = 0; i < base.data.length; i += 4) {
          const d = Math.max(...[0, 1, 2, 3].map((k) => Math.abs(base.data[i + k] - now.data[i + k])));
          now.data[i + 3] *= Math.min(1, Math.max(0, (d - 3) / 12));
        }
        return [as, save(now, KEEP / DRAW, 0.88)];
      });
    };
    window.bakeSlab = ([x, y, w, h], act, glsl) => {
      const S = 3;
      c.width = w * S; c.height = h * S;
      texture(8, stones[act - 1]);
      g.bindFramebuffer(g.FRAMEBUFFER, null);
      use(make('slab', glsl), { uOrigin: [x, y], uScale: S, uH: h * S, uAct: act });
      inTiles(w * S, h * S);
      return [['', save(read(w * S, h * S), 2 / S, 0.82)]];
    };
  }, { VERTEX, INK: ink, art, WORDS, DRAW, KEEP, camera: [world.down, flat, world.far] });

  for (const job of todo) {
    const t0 = Date.now();
    const made = job.act
      ? await page.evaluate(([b, a, s]) => window.bakeSlab(b, a, s), [SLAB, job.act, slab(world)])
      : await page.evaluate(([j, s]) => window.bake(j, s), [job, solid(job.piece, world)]);
    for (const [as, data] of made) writeFileSync(join(out, `${job.name}${as}.webp`), Buffer.from(data.split(',')[1], 'base64'));
    console.log(job.name, `${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
} finally {
  await browser.close();
}
