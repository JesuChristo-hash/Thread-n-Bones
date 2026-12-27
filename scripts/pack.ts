/**
 * Copies code to the clipboard for a chat model that cannot read files.
 *   npx tsx scripts/pack.ts howdah-rules          a named pack (see PACKS)
 *   npx tsx scripts/pack.ts src/App.tsx:4040-4090 any file, or some of its lines
 *   npx tsx scripts/pack.ts find getSpawnDepth    where a name is used, to choose what to pack
 *   npx tsx scripts/pack.ts check                 type check and Howdah's bots; copies the results
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const H = 'src/utils/howdah/', C = 'src/components/';
const PACKS: Record<string, string[]> = {
  'howdah-rules': ['docs/HOWDAH_HANDOFF.md', `${H}howdahDefs.ts`, `${H}howdahEngine.ts`],
  'howdah-screen': ['docs/HOWDAH_HANDOFF.md', `${H}howdahDefs.ts`, `${C}HowdahScreen.tsx`],
  'howdah-art': ['docs/HOWDAH_HANDOFF.md', `${H}howdahDefs.ts`, `${C}howdah/howdahDraw.ts`],
  'howdah-check': ['scripts/check-howdah.ts'],
};
const RULES = `You cannot read files or run anything. Work only from the code below.
- If you need code that is not here, ask for it by name before writing. Never guess a signature.
- Answer with exact replacements: file path, the OLD text copied character for character (it must occur once), then the NEW text. No "rest unchanged" inside a block.
- One small change at a time, then stop. I will run the check and paste back what it says.
- End by listing what you could not verify.
`;

const copy = (text: string) => {
  if (process.platform !== 'win32' || process.env.PACK_TO_FILE) { // Codespaces has no clipboard to reach
    writeFileSync('pack.txt', text, 'utf8');
    console.log(`Wrote pack.txt (about ${Math.round(text.length / 4000)}k tokens). Open it, select all, copy, and paste it into the chat.`);
    return;
  }
  const dir = mkdtempSync(join(tmpdir(), 'pack-'));
  const file = join(dir, 'pack.txt');
  writeFileSync(file, text, 'utf8');
  try {
    execFileSync('powershell', ['-NoProfile', '-Command', `Set-Clipboard -Value (Get-Content -Raw -Encoding UTF8 -LiteralPath '${file.replace(/'/g, "''")}')`]);
    console.log(`Copied ${text.split('\n').length} lines (about ${Math.round(text.length / 4000)}k tokens). Paste it into the chat.`);
  } finally { rmSync(dir, { recursive: true }); }
};
const read = (spec: string): string => {
  const [, path, from, to] = spec.match(/^(.*?)(?::(\d+)-(\d+))?$/)!;
  const lines = readFileSync(path, 'utf8').replace(/\r\n/g, '\n').split('\n');
  const body = from ? lines.slice(Number(from) - 1, Number(to)) : lines;
  return `\n===== ${path}${from ? ` lines ${from}-${to}` : ''} =====\n${body.join('\n')}\n`;
};
const run = (name: string, args: string[]) => new Promise<string>((done) => {
  let out = '';
  const p = spawn(process.execPath, args);
  p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
  p.on('close', (code) => done(`\n--- ${name}: ${code === 0 ? 'passed' : 'FAILED'}\n${out.split('\n').filter((l) => /error|FAIL\b|FAILED| won /.test(l)).slice(0, 40).join('\n')}\n`));
});

const args = process.argv.slice(2);
if (!args.length) console.log(`Packs: ${Object.keys(PACKS).join(', ')}\nOr: a file path, path:from-to, "find <name>", "check"`);
else if (args[0] === 'find') {
  try { console.log(execFileSync('git', ['grep', '-nwI', args[1], '--', 'src', 'scripts'], { encoding: 'utf8' }).split('\n').slice(0, 40).map((l) => l.slice(0, 160)).join('\n')); } catch { console.log('Not found'); }
} else if (args[0] === 'check') {
  const tsx = 'node_modules/tsx/dist/cli.mjs';
  const out = (await Promise.all([
    run('type check', ['node_modules/typescript/bin/tsc', '--noEmit']),
    ...['asleep', 'newcomer', 'careless', 'expert'].map((k) => run(`howdah ${k}`, [tsx, 'scripts/check-howdah.ts', '300', k])),
  ])).join('');
  console.log(out); copy(`Results of the checks after your change:\n${out}`);
} else copy(RULES + args.flatMap((a) => PACKS[a] ?? [a]).map(read).join(''));
