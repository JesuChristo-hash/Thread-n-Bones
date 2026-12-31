/**
 * Keeps the first-person screen and its renderer in pieces.
 * Run: npx tsx scripts/check-fps-layout.ts
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const SCREEN = 'src/components/FirstPersonTestScreen.tsx';
const PIECES = 'src/components/fps';
const SCREEN_CAP = 2300;
const PIECE_CAP = 900;
const DOOR = 'src/utils/fpsRenderer.ts';
const RENDERER = 'src/utils/fps';
// The renderer's drawing passes are long loops that are faster left whole.
const RENDERER_CAP = 1600;

const problems: string[] = [];
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []
  );
const read = (file: string): string => readFileSync(file, 'utf8');
const lines = (text: string): number => text.split('\n').length - 1;

const cap = (file: string, most: number): void => {
  const n = lines(read(file));
  if (n > most) problems.push(`${file} has ${n} lines, more than ${most}: cut a piece out of it`);
};

cap(SCREEN, SCREEN_CAP);
for (const file of files(PIECES)) {
  const text = read(file);
  cap(file, PIECE_CAP);
  if (/from '[^']*FirstPersonTestScreen'/.test(text)) problems.push(`${file} imports the screen; what it needs comes in as game`);
  if (/\buse(State|Reducer|Ref|Effect|LayoutEffect|Memo|Callback)\(/.test(text)) {
    problems.push(`${file} keeps state or effects of its own; those stay in the screen`);
  }
}

if (/\b(function|const|let|class)\b/.test(read(DOOR).replace(/^\/\/.*$/gm, ''))) problems.push(`${DOOR} is only a door: re-exports, no code`);
for (const file of files(RENDERER)) {
  const text = read(file);
  cap(file, RENDERER_CAP);
  if (/from '\.\.\/fpsRenderer'/.test(text)) problems.push(`${file} goes through the door; import the piece itself`);
  if (/from '[^']*components\//.test(text)) problems.push(`${file} imports from the page`);
}

if (problems.length) {
  console.error(problems.map((p) => `  ${p}`).join('\n'));
  process.exit(1);
}
console.log('first-person screen and renderer: every piece in its place');
