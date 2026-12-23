/**
 * Side work's other ways through, at the level of the rules: every parcel has contents that exist, the
 * variants (runaways, carried and sold-on recoveries, fences) really turn up in offers, and nothing the
 * talk card or item popup reads moves the RNG. The routes themselves are played by
 * scripts/playtest-tob-contract-routes.ts.
 * Run: npx tsx scripts/check-tob-contracts.ts
 */
import * as E from '../src/utils/tobEngine';
import { CREATURE_HABITATS } from '../src/utils/tob/tobHabitats';
import { ContractBoard, ContractDraft, draftContract, PARCEL_CONTENTS, PARCELS } from '../src/utils/tob/tobQuests';

let passed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  if (!ok) {
    console.error(`FAIL ${name}${detail ? ` (${detail})` : ''}`);
    process.exit(1);
  }
  passed += 1;
  console.log(`ok   ${name}${detail ? ` (${detail})` : ''}`);
}

// Parcels.
for (const p of PARCELS) {
  const c = PARCEL_CONTENTS[p.name];
  check(`${p.name} has contents`, Boolean(c && c.line.length > 20));
  const g = c?.gives;
  if (g && 'item' in g) check(`${p.name} gives a real item`, E.ITEM_TEMPLATES.some((t) => t.name === g.item), g.item);
  if (g && 'creature' in g) check(`${p.name} lets out a real creature`, Boolean(CREATURE_HABITATS[g.creature as keyof typeof CREATURE_HABITATS]), g.creature);
}
check('no contents for a parcel that does not exist', Object.keys(PARCEL_CONTENTS).every((n) => PARCELS.some((p) => p.name === n)));

// Variants turn up, on boards made to offer every kind.
const towns = [0, 1, 2, 3].map((i) => ({ x: 10 + i * 4, y: 10, name: `Town ${i}`, people: [`Person ${i}a`, `Person ${i}b`] }));
const wilds = Array.from({ length: 8 }, (_, i) => ({ x: 5 + i, y: 14, name: `Wild ${i}` }));
const drafts: ContractDraft[] = [];
for (let i = 0; i < 3000; i++) {
  const board: ContractBoard = {
    seedText: `CHECK-${i}`,
    deckText: `deck-${i % 37}`,
    seat: i % 5,
    level: 1 + (i % 12),
    town: towns[0],
    wilds,
    getQuarry: () => [
      { name: 'Dune Skitter', depth: 0, faction: 'beasts' },
      { name: 'Rib Crawler', depth: 1, faction: 'beasts' },
    ],
    otherTowns: towns.slice(1),
  };
  drafts.push(draftContract(board));
}
const of = (k: string) => drafts.filter((d) => d.kind === k);
const share = (part: number, whole: number) => `${part}/${whole}`;
const hunts = of('hunt');
const runaways = hunts.filter((d) => d.sparedBonus);
check('runaway hunts turn up among beast hunts', runaways.length > hunts.length * 0.2 && runaways.length < hunts.length * 0.5, share(runaways.length, hunts.length));
check('runaways say what sparing pays', runaways.every((d) => d.task.includes(`${d.sparedBonus} drams more`)));
check('every hunt says sparing counts', hunts.every((d) => /beguiled or recruited/.test(d.task)));
const fetches = of('fetch');
const stalls = fetches.filter((d) => d.whereLost === 'stall');
const carried = fetches.filter((d) => d.whereLost === 'carried');
check('sold-on recoveries turn up', stalls.length > fetches.length * 0.15 && stalls.length < fetches.length * 0.4, share(stalls.length, fetches.length));
check('carried recoveries turn up', carried.length > fetches.length * 0.15 && carried.length < fetches.length * 0.4, share(carried.length, fetches.length));
check('a stall is in another town, on the surface', stalls.every((d) => d.placeDepth === 0 && towns.slice(1).some((t) => t.x === d.place!.x)));
check('a stall recovery pays more than the price', stalls.every((d) => d.rewardDrams > (d.stallPrice ?? 0)));
const delivers = of('deliver');
const fenced = delivers.filter((d) => d.fence);
check('fences turn up in about half of deliveries', fenced.length > delivers.length * 0.35 && fenced.length < delivers.length * 0.65, share(fenced.length, delivers.length));
check('a fence is in a third town and pays better', fenced.every((d) => d.fence!.x !== d.place!.x && d.fence!.drams > d.rewardDrams));
check('soundings say a mind can go instead', of('depth').every((d) => d.task.includes('mind')));
check('rubbings count codices', of('shrines').every((d) => d.task.includes('codices')));

// Readers the talk card and popup call on every render.
const s0 = E.createInitialTobState('CHECK-CONTRACTS', { ...E.DEFAULT_BUILD, playMode: 'roleplay' });
const before = JSON.stringify({ r: s0.rngState, n: s0.nextId });
for (const npc of s0.enemies) E.getFenceOffer(s0, npc);
for (const it of s0.player.inventory) E.canOpenParcel(s0, it);
check('fence and parcel readers touch neither the RNG nor nextId', JSON.stringify({ r: s0.rngState, n: s0.nextId }) === before);

console.log(`\n${passed} checks passed`);
