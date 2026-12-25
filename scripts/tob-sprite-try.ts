/**
 * For redrawing a player sprite: see drafts beside the classes in the game, then put one in.
 *   npx tsx scripts/tob-sprite-try.ts lineup out.png [Label=draft.txt:player_consul ...]   all twelve classes, then drafts
 *   npx tsx scripts/tob-sprite-try.ts only out.png Label=player_consul Label=draft.txt:player_consul ...   just these
 *   npx tsx scripts/tob-sprite-try.ts fit out.png consul hydrarch ...   each with every mutation or implant
 *   npx tsx scripts/tob-sprite-try.ts set player_consul draft.txt "headTop: [1, 7], eye: [4, 9], ..."   writes the grid and anchors
 * A draft is a text file of 20 rows of 16 characters. It is drawn in the palette of the sprite it names.
 * Needs a Chromium that Playwright can find, like export-tob-sprites.mjs ("set" does not).
 */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ACTOR_SPRITES, resolveActorVisual } from '../src/utils/tob/tobActorSprites';

interface Cell { label: string; grid: string[]; palette: Record<string, string> }

const MUTANTS = ['marauder', 'gunslinger', 'warden', 'pilgrim', 'tinker', 'nomad', 'apothecary'];
const KIN = ['praetorian', 'artifex', 'syzygyrior', 'consul', 'hydrarch'];
const MUTATIONS = ['', 'morph:esper', 'morph:chimera', 'wings', 'horns', 'multiple_arms', 'multiple_legs', 'carapace', 'two_headed', 'prehensile_tail', 'lantern_eyes', 'brine_gills', 'ember_blood', 'photosynthetic_skin', 'cryo_glands', 'corrosive_gas'];
const IMPLANTS = ['', 'night_vision', 'optical_bioscanner', 'nocturnal_thermograph', 'biodynamic_power_plant', 'carbide_hand_bones', 'cranial_faraday_lattice', 'equipment_rack', 'hydraulic_treads', 'subdermal_aegis_weave'];
/** The game's own ground, near enough. Never judge a sprite on teal with a black outline: it flatters thin gaps. */
const GROUND = '#090908';
const sprites = ACTOR_SPRITES as unknown as Record<string, { grid: string[]; palette: Record<string, string> }>;

function readGrid(file: string): string[] {
  const g = readFileSync(file, 'utf8').trim().split(/\s+/);
  if (g.length !== 20 || g.some((r) => r.length !== 16)) throw new Error(`${file}: need 20 rows of 16, got ${g.length} rows of ${[...new Set(g.map((r) => r.length))]}`);
  return g;
}

function parseCell(arg: string): Cell {
  const eq = arg.indexOf('=');
  const label = arg.slice(0, eq);
  const rest = arg.slice(eq + 1);
  const cut = rest.lastIndexOf(':');
  const id = cut < 0 ? rest : rest.slice(cut + 1);
  const def = sprites[id];
  if (eq < 1 || !def) throw new Error(`${arg}: want Label=player_x or Label=draft.txt:player_x`);
  return { label, grid: cut < 0 ? [...def.grid] : readGrid(rest.slice(0, cut)), palette: def.palette };
}

function wear(id: string, extra: string): Cell {
  const mutant = MUTANTS.includes(id);
  const visual = resolveActorVisual({
    id: 'player', name: 'P', isPlayer: true, hp: 9, genotype: mutant ? 'mutant' : 'truekin',
    calling: id, caste: id,
    morphotype: extra.startsWith('morph:') ? extra.slice(6) : undefined,
    mutations: mutant && extra && !extra.startsWith('morph:') ? [extra] : [],
    installedCybernetics: !mutant && extra ? [extra] : [],
  } as unknown as Parameters<typeof resolveActorVisual>[0]);
  if (visual.spriteId !== `player_${id}`) throw new Error(`${id} was drawn as ${visual.spriteId}`);
  return { label: extra.replace('morph:', '').split('_').slice(0, 2).join(' ') || id, grid: [...visual.grid], palette: visual.palette as Record<string, string> };
}

function drawCell(c: Cell, x: number, y: number, k: number): string {
  let s = '';
  c.grid.forEach((row, j) => [...row].forEach((ch, i) => {
    const fill = c.palette[ch];
    if (fill) s += `<rect x="${x + i * k}" y="${y + j * k}" width="${k}" height="${k}" fill="${fill}"/>`;
  }));
  return s;
}

async function save(out: string, w: number, h: number, body: string): Promise<void> {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    await page.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" shape-rendering="crispEdges" font-family="sans-serif" fill="#fde047"><rect width="100%" height="100%" fill="${GROUND}"/>${body}</svg></body>`);
    await page.screenshot({ path: out });
  } finally {
    await browser.close();
  }
  console.log(`${out} ${w}x${h}`);
}

async function sheet(out: string, cells: Cell[]): Promise<void> {
  const cols = Math.min(6, cells.length);
  const small = Math.ceil(cells.length / cols) * 390 + 20;
  let body = '';
  cells.forEach((c, i) => {
    const x = 20 + (i % cols) * 270;
    const y = Math.floor(i / cols) * 390;
    body += `<text x="${x}" y="${y + 30}" font-size="22">${c.label}</text>${drawCell(c, x, y + 48, 15)}`;
    body += drawCell(c, 20 + i * 64, small, 3) + drawCell(c, 20 + i * 32, small + 76, 1);
  });
  await save(out, Math.max(cols * 270 + 20, cells.length * 64 + 40), small + 110, body);
}

async function fit(out: string, ids: string[]): Promise<void> {
  let body = '';
  ids.forEach((id, j) => {
    if (!sprites[`player_${id}`]) throw new Error(`no class ${id}`);
    (MUTANTS.includes(id) ? MUTATIONS : IMPLANTS).forEach((m, i) => {
      const c = wear(id, m);
      body += `<text x="${10 + i * 100}" y="${j * 135 + 16}" font-size="11">${c.label}</text>${drawCell(c, 10 + i * 100, j * 135 + 24, 5)}`;
    });
  });
  await save(out, 1620, ids.length * 135 + 10, body);
}

function put(id: string, file: string, anchors: string): void {
  const names = ['headTop', 'eye', 'backShoulder', 'frontShoulder', 'frontHand', 'hip', 'tailBase'];
  if (!names.every((n) => new RegExp(`\\b${n}: \\[\\d+, \\d+\\]`).test(anchors ?? ''))) throw new Error(`anchors need all of ${names.join(', ')}, each [row, column]`);
  const path = fileURLToPath(new URL('../src/utils/tob/tobActorSprites.ts', import.meta.url));
  const src = readFileSync(path, 'utf8');
  const grid = readGrid(file).map((r) => `      '${r}',\n`).join('');
  const block = new RegExp(`(\\n  ${id}: \\{\\r?\\n    id: [\\s\\S]*?grid: \\[\\r?\\n)[\\s\\S]*?(    \\],)`);
  const row = new RegExp(`\\n  ${id}: \\{ headTop[^\\n\\r]*`);
  if (!block.test(src) || !row.test(src)) throw new Error(`${id}: no grid or no anchor row`);
  writeFileSync(path, src.replace(block, (_m, a: string, b: string) => a + grid + b).replace(row, `\n  ${id}: { ${anchors} },`));
  console.log(`${id} written`);
}

const [mode, a, ...rest] = process.argv.slice(2);
if (mode === 'lineup' && a) await sheet(a, [...[...MUTANTS, ...KIN].map((id) => wear(id, '')), ...rest.map(parseCell)]);
else if (mode === 'only' && a && rest.length) await sheet(a, rest.map(parseCell));
else if (mode === 'fit' && a && rest.length) await fit(a, rest);
else if (mode === 'set' && a && rest.length === 2) put(a, rest[0], rest[1]);
else throw new Error('see the top of this file for how to run it');
