/**
 * Sultan secrets: water-siblings sell each Sultan's two deeds and then five secrets (two of their domain,
 * the relic's pull, where the tomb lies, how they fell), their own cult's Sultan first, with no line said
 * twice in a run, and stop only once every one is known. The tomb secret charts the site.
 * Run: npx tsx scripts/check-tob-secrets.ts
 */
import * as E from '../src/utils/tobEngine';
import { buildEffectiveFactionRep } from '../src/utils/tob/tobHistory';
import { getSecretSalt, SECRET_KINDS } from '../src/utils/tob/tobSecrets';

let passed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) {
    console.error(`FAIL ${name}${detail ? ` (${detail})` : ''}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok   ${name}${detail ? ` (${detail})` : ''}`);
}

/** A run with one peaceful, water-bonded sibling who has rep to spare. */
function sibling(seed: string): { s: E.TobGameState; id: string; faction: string } {
  const s0 = E.createInitialTobState(seed);
  const folk = s0.enemies.find(
    (e) => !E.isHostileToPlayer(s0, e) && !e.isFollower && !e.isMerchant && !E.isTownElder(s0, e),
  )!;
  const s: E.TobGameState = {
    ...s0,
    factionRep: { ...s0.factionRep, [folk.faction]: 99999 },
    enemies: s0.enemies.map((e) => (e.id === folk.id ? { ...e, waterRitualDone: true } : e)),
  };
  return { s, id: folk.id, faction: folk.faction };
}

/** Buys secrets until the sibling has none left; returns every line said and the final state. */
function buyAll(seed: string): { told: string[]; keys: string[]; charted: number; s: E.TobGameState; first: string } {
  let { s, id } = sibling(seed);
  const told: string[] = [];
  let charted = 0;
  let first = '';
  for (let i = 0; i < 60; i++) {
    const next = E.getNextSecretFrom(s, s.enemies.find((e) => e.id === id)!);
    if (!next) break;
    if (!first) first = next.key;
    const before = s.overworld.filter((t) => t.historicSiteRevealed).length;
    const n = s.logs.length;
    s = E.performRitualBuySecret(s, id);
    charted += s.overworld.filter((t) => t.historicSiteRevealed).length - before;
    told.push(s.logs.slice(n).map((l) => l.text).join(' '));
  }
  const keys = s.discoveredLoreIds.filter((k) => k.startsWith('secret-') || k.startsWith('sultan-'));
  return { told, keys, charted, s, first };
}

for (const seed of ['SECRETS-1', 'QUESTLINE-2']) {
  const { s: s0, faction } = sibling(seed);
  const sultans = s0.sultans;
  const { told, keys, charted, s, first } = buyAll(seed);
  const want = sultans.length * (2 + SECRET_KINDS.length);
  check(`${seed}: every Sultan's two deeds and ${SECRET_KINDS.length} secrets can be bought`, told.length === want, `${told.length} of ${want}`);
  check(`${seed}: each is learned once`, new Set(keys).size === keys.length && keys.length === want, `${keys.length} keys`);
  const texts = sultans.flatMap((sul) => E.getSultanSecretsIn(s, sul).map((x) => x.text));
  check(`${seed}: no secret line is said twice in a run`, new Set(texts).size === texts.length, `${texts.length} lines`);
  const own = sultans.find((sul) => sul.faction === faction);
  check(
    `${seed}: a sibling speaks of their own cult's Sultan first`,
    own ? first === `sultan-${own.index}-0` : first === `sultan-${sultans[0].index}-0`,
    `${faction}: ${first}`,
  );
  const entombed = sultans.filter((sul) => !/never entombed/.test(E.getSultanSecretsIn(s, sul).find((x) => x.kind === 'tomb')!.text));
  check(`${seed}: each tomb secret charts its Sultan's site`, charted === entombed.length && charted > 0, `${charted} charted`);

  const n = s.logs.length;
  const rep = s.factionRep[faction as keyof typeof s.factionRep];
  const after = E.performRitualBuySecret(s, sibling(seed).id);
  check(
    `${seed}: once all are known, the sibling says so and takes nothing`,
    after.logs.slice(n).some((l) => /every secret/.test(l.text)) && after.factionRep[faction as keyof typeof s.factionRep] === rep,
  );
}

// Deterministic, and reading costs nothing.
{
  const a = sibling('SECRETS-1');
  const b = sibling('SECRETS-1');
  const lines = (x: E.TobGameState) => x.sultans.flatMap((sul) => E.getSultanSecretsIn(x, sul).map((y) => y.text)).join('\n');
  check('The same seed gives the same secrets', lines(a.s) === lines(b.s));
  const rng = a.s.rngState;
  const id = a.s.nextId;
  E.getNextSecretFrom(a.s, a.s.enemies.find((e) => e.id === a.id)!);
  lines(a.s);
  check('Reading secrets never touches the RNG or nextId', a.s.rngState === rng && a.s.nextId === id);
  check('The salt is stable per seed', getSecretSalt(a.s.seed) === getSecretSalt(b.s.seed));
}

// Too little standing buys nothing.
{
  const { s, id, faction } = sibling('SECRETS-1');
  const poor = { ...s, factionRep: { ...s.factionRep, [faction]: 40 } };
  const after = E.performRitualBuySecret(poor, id);
  check('Under +50 rep, no secret is sold', after.discoveredLoreIds.length === poor.discoveredLoreIds.length);
}

// The relic secret is a true rule: holding the relic raises its cult's standing by 100.
{
  const { s } = sibling('SECRETS-1');
  const sul = s.sultans[0];
  const relicText = E.getSultanSecretsIn(s, sul).find((x) => x.kind === 'relic')!.text;
  const bare = buildEffectiveFactionRep(s.factionRep, { inventory: [] }, s.sultans);
  const held = buildEffectiveFactionRep(s.factionRep, { inventory: [{ sultanIdx: sul.index }] }, s.sultans);
  check(
    'The relic secret tells the truth: carrying it raises its cult by 100',
    relicText.includes(sul.relicName) && held[sul.faction] - bare[sul.faction] === 100,
    `${sul.faction} +${held[sul.faction] - bare[sul.faction]}`,
  );
}

console.log(`\nSultan secrets: ${passed} checks passed.`);
