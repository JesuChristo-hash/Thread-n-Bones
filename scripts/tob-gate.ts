/**
 * The whole gate in one command: npm run tob:gate
 * Type check, build and every scripts/check-tob-*.ts, side by side. Prints what failed and exits 1 if anything did.
 * `--no-build` leaves dist/ alone (deploy.sh builds for itself).
 */
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const bin = (pkg: string, name: string): string => {
  const dir = join(ROOT, 'node_modules', pkg);
  const b = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).bin;
  return join(dir, typeof b === 'string' ? b : b[name]);
};
interface Job { name: string; args: string[] }
const jobs: Job[] = [
  { name: 'tsc', args: [bin('typescript', 'tsc'), '--noEmit'] },
  ...(process.argv.includes('--no-build') ? [] : [{ name: 'build', args: [bin('vite', 'vite'), 'build'] }]),
  ...readdirSync(join(ROOT, 'scripts'))
    .filter((f) => /^check-tob-.*\.ts$/.test(f))
    .map((f) => ({ name: f.slice(0, -3), args: [bin('tsx', 'tsx'), `scripts/${f}`] })),
];

const failed: Array<{ name: string; out: string }> = [];
let notes = '';
const run = (job: Job): Promise<void> =>
  new Promise((done) => {
    let out = '';
    const p = spawn(process.execPath, job.args, { cwd: ROOT });
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (out += d));
    p.on('error', (e) => (out += String(e)));
    p.on('close', (code) => {
      console.log(`${code === 0 ? 'ok   ' : 'FAIL '} ${job.name}`);
      if (code !== 0) failed.push({ name: job.name, out });
      else if (job.name === 'check-tob-wiring') notes = out;
      done();
    });
  });

const queue = [...jobs];
const lanes = Math.max(2, Math.min(9, cpus().length - 3));
await Promise.all(Array.from({ length: lanes }, async () => { for (let j = queue.shift(); j; j = queue.shift()) await run(j); }));

for (const f of failed) {
  const lines = f.out.trim().split('\n');
  const bad = lines.filter((l) => /FAIL|not ok|error|✗|mismatch/i.test(l));
  console.log(`\n--- ${f.name}\n${(bad.length > 0 ? bad.slice(0, 30) : lines.slice(-15)).join('\n')}`);
}
if (notes) console.log(`\n${notes.trim()}`);
console.log(failed.length === 0 ? `\nGATE PASSED: ${jobs.length} of ${jobs.length}.` : `\nGATE FAILED: ${failed.map((f) => f.name).join(', ')}.`);
process.exit(failed.length === 0 ? 0 : 1);
