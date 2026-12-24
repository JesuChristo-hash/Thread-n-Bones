/**
 * The engine is split over src/utils/tob/engine/ behind one door, src/utils/tobEngine.ts. This keeps it that way:
 * nobody outside goes round the door, the files read while others load import nothing that leads back to them, and no
 * file grows back into the old one. The screen's windows, in src/components/tob/, are held to the same.
 * Run: npx tsx scripts/check-tob-engine-layout.ts
 */
import { readFileSync, readdirSync } from 'node:fs';
import { isCommittedLf } from './tobSourceEol';

const MAX_LINES = 1600;
const MAX_SCREEN_LINES = 3600;
/** Tables and types: read by other files while they load, so they may import only what is listed. */
const GROUND: Record<string, readonly string[]> = {
  model: [],
  core: ['model'],
  defs: ['model', 'core'],
  itemTemplates: ['model'],
  enemyTemplates: ['model', 'itemTemplates'],
};

let passed = 0;
function check(name: string, bad: string[]): void {
  if (bad.length) {
    console.error(`FAIL ${name}\n  ${bad.join('\n  ')}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok   ${name}`);
}
const root = new URL('../', import.meta.url);
const read = (f: string) => readFileSync(new URL(f, root), 'utf8');
const dir = 'src/utils/tob/engine/';
const files = readdirSync(new URL(dir, root)).filter((f) => f.endsWith('.ts'));
/** Every module this source names after `from` or in `import()`. */
const importsOf = (src: string) => [...src.matchAll(/(?:from\s+|import\s*\(\s*|import\s+)['"]([^'"]+)['"]/g)].map((m) => m[1]);

const outside = (readdirSync(new URL('src', root), { recursive: true }) as string[])
  .map((f) => `src/${f.replace(/\\/g, '/')}`)
  .concat(readdirSync(new URL('scripts', root)).map((f) => `scripts/${f}`))
  .filter((f) => /\.tsx?$/.test(f) && !f.startsWith(dir) && f !== 'src/utils/tobEngine.ts');
check('Only tobEngine.ts reaches into the engine folder', outside.filter((f) => importsOf(read(f)).some((i) => i.startsWith('.') && new URL(i, `file:///${f}`).pathname.startsWith(`/${dir}`))));
check('No engine file imports its own door', files.filter((f) => importsOf(read(dir + f)).some((i) => /tobEngine$/.test(i))));
check(
  'Types and tables import nothing that leads back to them',
  Object.entries(GROUND).flatMap(([m, ok]) =>
    importsOf(read(`${dir}${m}.ts`)).filter((i) => i.startsWith('./') && !ok.includes(i.slice(2))).map((i) => `${m}.ts imports ${i}`)
  )
);
check('The door holds no rules of its own', /^(export )?(function|const|let|class|interface|type \w+ =)/m.test(read('src/utils/tobEngine.ts')) ? ['src/utils/tobEngine.ts'] : []);
check(`No engine file is over ${MAX_LINES} lines`, files.map((f) => [f, read(dir + f).split('\n').length] as const).filter(([, n]) => n > MAX_LINES).map(([f, n]) => `${f}: ${n}`));
check('Engine files are LF', files.filter((f) => !isCommittedLf(dir + f)).concat(isCommittedLf('src/utils/tobEngine.ts') ? [] : ['tobEngine.ts']));
const readme = read(`${dir}README.md`);
check('Every engine file has its line in the README', files.filter((f) => !readme.includes(`\`${f}\``)));

const ui = 'src/components/tob/';
const windows = readdirSync(new URL(ui, root)).filter((f) => /\.tsx?$/.test(f));
check('No window imports the screen that hosts it', windows.filter((f) => importsOf(read(ui + f)).some((i) => /CavernsOfTobScreen$/.test(i))));
check(`No window is over ${MAX_LINES} lines, nor the screen over ${MAX_SCREEN_LINES}`, windows.filter((f) => read(ui + f).split('\n').length > MAX_LINES).concat(read('src/components/CavernsOfTobScreen.tsx').split('\n').length > MAX_SCREEN_LINES ? ['CavernsOfTobScreen.tsx'] : []));
check('Window files are LF', windows.filter((f) => !isCommittedLf(ui + f)));

console.log(`\nEngine layout: ${passed} checks passed.`);
