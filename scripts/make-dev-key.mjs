// Makes the key that opens the Dev Menu in the desktop app, and writes its hash into the game.
//   node scripts/make-dev-key.mjs         make a key, if there is none yet
//   node scripts/make-dev-key.mjs --new   replace it: the old key stops working from the next release on
// The key stays in your home folder and never enters the repo. For another machine, copy the file to the same place.
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const keyFile = join(homedir(), '.thread-n-bones-dev.key'); // the same name as in src-tauri/src/lib.rs
const hashFile = fileURLToPath(new URL('../src/utils/devKeyHash.ts', import.meta.url));

const old = readFileSync(hashFile, 'utf8');
const known = old.match(/DEV_KEY_SHA256 = '([0-9a-f]*)'/)?.[1];
if (known === undefined) throw new Error(`No hash line in ${hashFile}`);
const hasFile = existsSync(keyFile);
if (known && !hasFile && !process.argv.includes('--new')) {
  console.error(`The game already has a key, made on another machine. Copy that file to ${keyFile}, or run again with --new.`);
  process.exit(1);
}
if (!hasFile || process.argv.includes('--new')) writeFileSync(keyFile, randomBytes(32).toString('hex'), { mode: 0o600 });
const hash = createHash('sha256').update(readFileSync(keyFile, 'utf8').trim()).digest('hex');
if (hash !== known) writeFileSync(hashFile, old.replace(/DEV_KEY_SHA256 = '[0-9a-f]*'/, `DEV_KEY_SHA256 = '${hash}'`));
console.log(`Key: ${keyFile}\nIts hash ${hash === known ? 'was already' : 'is now'} in src/utils/devKeyHash.ts. It takes effect with the next desktop release.`);
