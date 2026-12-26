/**
 * Half-wired features: a rule nobody calls, a verb with no button, a status that only counts down, an item nothing
 * drops, words no rule reads. Each of those has shipped here with every other check green.
 * Run: npx tsx scripts/check-tob-wiring.ts            (list what is not wired)
 *
 * It reads the source as text, so it finds candidates, not proofs. What is known and allowed is written down in
 * scripts/tob-wiring-known.txt with a reason. Anything new fails; so does an entry that has since been wired up.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ITEM_TEMPLATES } from '../src/utils/tobEngine';
import { ALL_ITEM_SPRITE_KEYS, ITEM_SPRITE_GRIDS, resolveItemSpriteKey } from '../src/utils/tob/tobItemSprites';
import { ALL_MODAL_ICON_IDS, MODAL_ICON_GRIDS } from '../src/utils/tob/tobModalIcons';
import { ALL_DEATH_KINDS, ALL_ROOM_PROP_FEATURES, DEATH_KIND_ICON } from '../src/utils/tob/tobProps';
import { ALL_BODY_PLANS, PAPER_DOLL_SILHOUETTES } from '../src/utils/tob/tobPaperDoll';
import { ALL_CHRONICLE_KINDS, CHRONICLE_KIND_META } from '../src/utils/tob/tobChronicle';
import { DIORAMA_H, DIORAMA_W, STARTING_VILLAGE_DIORAMAS } from '../src/utils/tob/tobDiorama';
import { LOCAL_BIOME_PALETTES } from '../src/utils/tob/tobLocalTiles';
import { STARTING_VILLAGE_DEFS } from '../src/utils/tobEngine';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const KNOWN_FILE = 'scripts/tob-wiring-known.txt';
const walk = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(`${dir}/${d.name}`) : /\.tsx?$/.test(d.name) ? [`${dir}/${d.name}`] : []));
const strip = (t: string): string => t.replace(/\r/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const load = (files: string[]): Map<string, string> => new Map(files.map((f) => [relative(ROOT, join(ROOT, f)).replace(/\\/g, '/'), strip(readFileSync(join(ROOT, f), 'utf8'))]));

const DOOR = 'src/utils/tobEngine.ts';
const rules = load(walk('src/utils/tob'));
const ui = load([...walk('src/components/tob'), ...readdirSync(join(ROOT, 'src/components')).filter((f) => /Tob.*\.tsx?$/.test(f)).map((f) => `src/components/${f}`)]);
const scripts = load(readdirSync(join(ROOT, 'scripts')).filter((f) => f.endsWith('.ts') && f !== 'check-tob-wiring.ts').map((f) => `scripts/${f}`));

/** Source with its imports and re-exports taken out: what is left really uses a name. */
const body = (t: string): string => t.replace(/^(import|export)\s+(type\s+)?(\{[^}]*\}|\*[^;]*?|\w+)\s+from\s+'[^']*';?$/gm, '').replace(/^import[^;]*;$/gm, '');
const bodies = (m: Map<string, string>): Map<string, string> => new Map([...m].filter(([f]) => f !== DOOR).map(([f, t]) => [f, body(t)]));
const rulesB = bodies(rules);
const uiB = bodies(ui);
const words = (m: Map<string, string>): Map<string, number> => {
  const n = new Map<string, number>();
  for (const t of m.values()) for (const w of t.match(/[A-Za-z_$][\w$]*/g) ?? []) n.set(w, (n.get(w) ?? 0) + 1);
  return n;
};
const inRules = words(rulesB);
const inUi = words(uiB);
const inScripts = words(scripts);

const found = new Map<string, string>();

// 1. Rules nobody calls, and verbs no key, button or card reaches.
for (const [file, text] of rulesB) {
  for (const [, name] of text.matchAll(/^export (?:async )?function (\w+)/gm)) {
    const used = (inRules.get(name) ?? 0) - 1;
    const shown = inUi.get(name) ?? 0;
    if (name.startsWith('perform')) {
      if (shown === 0 && used === 0) found.set(`verb ${name}`, `${file}: no screen calls it`);
      else if (shown > 0 && !inScripts.has(name)) found.set(`untested ${name}`, `${file}: no check or bot ever uses it`);
    } else if (used <= 0 && shown === 0) found.set(`rule ${name}`, `${file}: nothing in the game calls it`);
  }
}

// 2. Things a creature, item, tile or run can carry: something must set each, and something must read it.
const model = rules.get('src/utils/tob/engine/model.ts')!;
const everything = [...rulesB].filter(([f]) => f !== 'src/utils/tob/engine/model.ts').map(([, t]) => t).join('\n') + [...uiB.values()].join('\n');
const block = (name: string): string => {
  const at = model.search(new RegExp(`export interface ${name}\\b`));
  if (at < 0) throw new Error(`${name} is not in model.ts`);
  let depth = 0;
  for (let i = model.indexOf('{', at); i < model.length; i++) {
    if (model[i] === '{') depth++;
    if (model[i] === '}' && --depth === 0) return model.slice(model.indexOf('{', at) + 1, i);
  }
  return '';
};
for (const owner of ['TobActor', 'TobItem', 'TileCell', 'TobGameState']) {
  for (const [, field] of block(owner).matchAll(/^  (\w+)\??:/gm)) {
    const f = field;
    const sets = new RegExp(`(\\.${f}\\s*(=(?!=)|\\+=|-=|\\+\\+|--|\\?\\?=))|(\\b${f}\\s*:(?!:))|([{,]\\s*${f}\\s*[,}])`).test(everything);
    // A clock that is only wound down (`if (a.x > 0) { a.x = a.x - 1; if (a.x <= 0) a.x = 0; }`) is not a reader.
    const ticks = everything
      .replace(new RegExp(`if \\(\\(?\\w+(\\.\\w+)*\\.${f}\\b[^{\\n]*\\) \\{\\s*(\\w+(\\.\\w+)*\\.${f} ?(=|-=)[^;]*;\\s*)+(if \\([^{\\n]*\\.${f}\\b[^{\\n]*\\) (\\{\\s*)?(\\w+(\\.\\w+)*\\.\\w+ = [^;]*;\\s*)+\\}?\\s*)?\\}`, 'g'), '')
      .replace(new RegExp(`if \\([^{\\n]*\\.${f}\\b[^{\\n]*\\) \\w+(\\.\\w+)*\\.${f} ?(=|-=)[^;]*;`, 'g'), '')
      .replace(new RegExp(`\\.${f}\\s*(\\+\\+|--|(\\+|-)?=(?!=)[^;\\n]*)`, 'g'), '')
      .replace(new RegExp(`(?<![.\\w])${f}\\s*:[^,\\n]*`, 'g'), '');
    const reads = new RegExp(`\\.${f}\\b|['"]${f}['"]|\\{[^}\\n]*\\b${f}\\b[^}\\n]*\\} = `).test(ticks);
    if (!sets) found.set(`unset ${owner}.${f}`, 'nothing in the game ever sets it');
    else if (!reads) found.set(`unread ${owner}.${f}`, 'set, and perhaps counted down, but no rule or screen acts on it');
  }
}

// 3. Every kind of gas needs something that lets it out.
const gases = /export type GasKind = ([^;]*);/.exec(rules.get('src/utils/tob/tobMatter.ts')!)![1].match(/\w+/g)!;
// Let out by name (gasKind = 'x'), or as a row of CLOUDS (tobFoulAir) that some rule asks for.
const clouds = [...rules.get('src/utils/tob/tobFoulAir.ts')!.matchAll(/(\w+): \{ kind: '(\w+)'/g)].filter((m) => new RegExp(`CLOUDS\\.${m[1]}\\.kind`).test(everything)).map((m) => m[2]);
for (const id of gases) if (!clouds.includes(id) && !new RegExp(`gasKind\\s*[:=]\\s*'${id}'`).test(everything)) found.set(`gas ${id}`, 'nothing in the game releases it');

// 4. A list row that lights up on onMouseEnter also does so when the list opens under a resting mouse: Enter then
// takes a row the player never pointed at. Use onMouseMove.
for (const [file, text] of ui) if (/\bonMouseEnter=/.test(text)) found.set(`hover ${file}`, 'onMouseEnter fires under a resting mouse; use onMouseMove');

// 5. Pass A: every ITEM_TEMPLATE must resolve to a real sprite key, and every sprite key must be used by a template or dynamic archetype.
const usedSpriteKeys = new Set<string>();
for (const tpl of ITEM_TEMPLATES) {
  const key = resolveItemSpriteKey(tpl);
  if (!key || !ITEM_SPRITE_GRIDS[key]) {
    found.set(`sprite ${tpl.name}`, 'ITEM_TEMPLATES entry does not resolve to an ITEM_SPRITE_GRIDS key');
  } else {
    usedSpriteKeys.add(key);
  }
}
const dynamicArchetypes = [
  { kind: 'consumable', color: '#fff', corpse: { name: 'x', diedTurn: 0, level: 1, maxHp: 1 } },
  { kind: 'consumable', color: '#fff', isBook: true },
  { kind: 'consumable', color: '#fff', isRepWrit: true },
  { kind: 'consumable', color: '#fff', reprogrammable: true },
  { kind: 'relic', color: '#fff', salvageOddment: true },
  { kind: 'relic', color: '#fff', sultanIdx: 0 },
  { kind: 'relic', color: '#fff', unidentified: true },
  { kind: 'limb', color: '#fff' },
  { kind: 'consumable', color: '#fff', exoticIngredient: 'spore_cap' },
];
for (const arch of dynamicArchetypes) {
  const key = resolveItemSpriteKey(arch);
  if (key && ITEM_SPRITE_GRIDS[key]) usedSpriteKeys.add(key);
}
for (const key of ALL_ITEM_SPRITE_KEYS) {
  if (!usedSpriteKeys.has(key)) found.set(`dead-sprite ${key}`, 'sprite key in ALL_ITEM_SPRITE_KEYS is not used by any template or dynamic archetype');
}

// 6. Pass A: every TileFeature in model.ts must be accounted for in tobAnimate.ts (FEATURE_ANIMATION) and tobLocalTiles.ts.
const featureBlock = /export type TileFeature =([\s\S]*?);/.exec(model)?.[1] ?? '';
const allTileFeatures = [...featureBlock.matchAll(/'([a-z0-9_]+)'/g)].map((m) => m[1]);
const animateSrc = rules.get('src/utils/tob/tobAnimate.ts') ?? '';
const localTilesSrc = rules.get('src/utils/tob/tobLocalTiles.ts') ?? '';
for (const feat of allTileFeatures) {
  if (!new RegExp(`\\b${feat}\\s*:`).test(animateSrc)) found.set(`feature-animate ${feat}`, 'missing from tobAnimate.ts FEATURE_ANIMATION');
  if (!new RegExp(`'${feat}'|\\b${feat}\\s*:`).test(localTilesSrc)) found.set(`feature-tile ${feat}`, 'missing from tobLocalTiles.ts');
}

// 7. Pass B: every DeathKind maps to a valid ModalIconId, and every modal icon grid is rectangular and valid.
for (const dk of ALL_DEATH_KINDS) {
  const icon = DEATH_KIND_ICON[dk];
  if (!icon || !MODAL_ICON_GRIDS[icon]) found.set(`death-icon ${dk}`, 'DeathKind does not map to a valid ModalIconId');
}
for (const id of ALL_MODAL_ICON_IDS) {
  const spec = MODAL_ICON_GRIDS[id];
  const w = spec?.grid[0]?.length ?? 0;
  const bad = !spec || w === 0 || spec.grid.some((row) => row.length !== w || [...row].some((ch) => ch !== '.' && !spec.palette[ch]));
  if (bad) found.set(`modal-icon ${id}`, 'modal icon grid is empty, ragged, or references missing palette token');
}

// 8. Pass B: every RoomPropFeature must be wired in FEATURE_ANIMATION, FURNITURE_SPRITES, look.ts, and tobLore.ts.
const lookSrc = rules.get('src/utils/tob/engine/look.ts') ?? '';
const loreSrc = rules.get('src/utils/tob/tobLore.ts') ?? '';
for (const prop of ALL_ROOM_PROP_FEATURES) {
  if (!new RegExp(`\\b${prop}\\s*:`).test(animateSrc)) found.set(`prop-animate ${prop}`, 'missing from tobAnimate.ts');
  if (!new RegExp(`\\b${prop}\\s*:\\s*\\{`).test(localTilesSrc)) found.set(`prop-stamp ${prop}`, 'missing bespoke FURNITURE_SPRITES stamp in tobLocalTiles.ts');
  if (!new RegExp(`\\b${prop}\\s*:`).test(lookSrc)) found.set(`prop-look ${prop}`, 'missing from look.ts FEATURE_NAME');
  if (!new RegExp(`\\b${prop}\\s*:`).test(loreSrc)) found.set(`prop-lore ${prop}`, 'missing from tobLore.ts');
}

// 9. Pass C: every BodyPlanId in ALL_BODY_PLANS has a PAPER_DOLL_SILHOUETTES entry with non-empty svgPaths.
for (const plan of ALL_BODY_PLANS) {
  const sil = PAPER_DOLL_SILHOUETTES[plan];
  if (!sil || !Array.isArray(sil.svgPaths) || sil.svgPaths.length === 0) {
    found.set(`paper-doll ${plan}`, 'BodyPlanId missing from PAPER_DOLL_SILHOUETTES or has empty svgPaths');
  }
}

// 10. Pass C: every ChronicleKind maps to a valid ModalIconId, and every StartingVillageId has a 32-tile diorama with a valid biome palette.
for (const ck of ALL_CHRONICLE_KINDS) {
  const meta = CHRONICLE_KIND_META[ck];
  if (!meta || !MODAL_ICON_GRIDS[meta.icon]) {
    found.set(`chronicle-kind ${ck}`, 'ChronicleKind does not map to a valid ModalIconId');
  }
}
for (const vid of Object.keys(STARTING_VILLAGE_DEFS) as Array<keyof typeof STARTING_VILLAGE_DEFS>) {
  const dio = STARTING_VILLAGE_DIORAMAS[vid];
  if (!dio || dio.tiles.length !== DIORAMA_W * DIORAMA_H || !LOCAL_BIOME_PALETTES[dio.biome]) {
    found.set(`diorama ${vid}`, 'StartingVillageId missing valid 8x4 diorama or biome palette');
  }
}

const known = new Map<string, string>();
for (const line of readFileSync(join(ROOT, KNOWN_FILE), 'utf8').replace(/\r/g, '').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  const [key, ...why] = line.split(' -- ');
  known.set(key.trim(), why.join(' -- ').trim());
}
const fresh = [...found].filter(([k]) => !known.has(k));
const stale = [...known.keys()].filter((k) => !found.has(k));
const bare = [...known].filter(([, why]) => !/^(GAP|OK): .{10,}/.test(why)).map(([k]) => k);
for (const [k, why] of fresh) console.log(`FAIL  ${k}  (${why})`);
for (const k of stale) console.log(`FAIL  ${k}  (listed in ${KNOWN_FILE}, but it is wired now or gone: take the line out)`);
for (const k of bare) console.log(`FAIL  ${k}  (needs '-- GAP: what is missing' or '-- OK: why this is fine')`);
const gaps = [...known].filter(([, why]) => why.startsWith('GAP'));
if (gaps.length > 0) console.log(`\nUnfinished, and a player would notice:`);
for (const [k, why] of gaps) console.log(`  ${k}: ${why.slice(5)}`);
// Whoever adds an exception should not be the only one who knows.
let before: string | null = null;
try {
  before = execFileSync('git', ['show', `HEAD:${KNOWN_FILE}`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
} catch {
  // Not committed yet, or no git here.
}
const added = before === null ? [] : [...known.keys()].filter((k) => !before!.includes(`${k} -- `));
if (added.length > 0) console.log(`\nEXCEPTIONS ADDED SINCE THE LAST COMMIT (the user has to agree to each):\n${added.map((k) => `  ${k}: ${known.get(k)}`).join('\n')}`);
console.log(`\nWiring: ${fresh.length} new, ${stale.length} out of date, ${gaps.length} known gaps, ${known.size - gaps.length} known and fine.`);
if (fresh.length + stale.length + bare.length > 0) process.exit(1);
