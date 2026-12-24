# Caverns of Tob: handoff for a new context window

Read this, then `CLAUDE.md` (the rules) and the last sections of `docs/TOB_ROADMAP.md` (what each phase did and why). Everything below is committed and pushed to `main` and deployed (gh-pages). Start with `git pull`.

## Where we are

Act III, "The Aquifer's Reply", is built in six agreed steps. Steps 1 to 4 are done for the **Weir** branch:

| Step | What | Source commit | Check |
| --- | --- | --- | --- |
| 1 | Groundwork: later deeds and the lease, boss ids, timed telegraphs, the Deep Sump landmark | `d7b5abe8` | `check-tob-act3-groundwork.ts` (33) |
| 2 | Weir slice: the chime, the Templar audit and cordon, three seals (two ways each) | `921559b3` | `check-tob-act3-weir.ts` (53) |
| 3 | Three Sump strata, the Manifold Governor, the Cistern-Mind (four ways through) | `c351c1c3` | `check-tob-act3-sump.ts` (63) |
| 4 | The verdict: Ratify (ledger to Templars or Guild) or Shatter the Ledger | `519eb961` | `check-tob-act3-verdict.ts` (27) |
| **5** | **The Flood world state (next)** | | |
| 6 | Fugitive start and Usurp | | |

Before Act III, the same window landed the audit fixes `31d6ec1c` and `a693640e`: the Pyramid salvo is telegraphed, fires are attributed, lids are loud, and an arm takes its hand.

## How to work here

- **One step per pass.** Land it, gate it, document it, commit it, then ask before deploying.
- **Line endings.** `src/utils/tobEngine.ts` is **CRLF**; every other source file is LF.
  - Edit the engine so CRLF survives. In Python: read with `newline=''` and normalise to `\n`, assert each anchor occurs once, then write back with `\r\n`.
  - Afterwards, `grep -c $'\r$'` must equal `wc -l`.
  - On Windows, LF checks use `isCommittedLf`, never the working copy.
- **Locate by symbol, never by line number.** The engine is over 23,000 lines.
- **Render-safe functions never touch the RNG or `nextId`.** The UI calls them on every render. Names are in CLAUDE.md, e.g. `getVerdictRefusal`, `getVerdictLedger`, `getClearanceOffer`, `getSumpSeals`.

### The gate (before every commit)

1. `npx tsc --noEmit`
2. `npx tsx scripts/check-tob-invariance.ts`: legacy 40x25 generation and turn-1 start zones must stay byte-identical. It holds 3,792 fingerprints and matches the pre-Act-III baselines. Use `--write` only when a change is meant to move generation, and say so in the commit.
3. All suites:
   ```bash
   for c in cleanup phase22 phase23 phase24a phase24b playtest-fixes skill-trees questline secrets contracts quirks act3-groundwork act3-weir act3-sump act3-verdict; do echo -n "$c: "; npx tsx scripts/check-tob-$c.ts 2>&1 | tail -1; done
   ```
   Expected counts: 83, 48, 68, 94, 7/7, 26, 44, 54, 17, 24, 307, 33, 53, 63, 27.
4. Playtests (long; run in the background):
   - `npx tsx scripts/playtest-tob-contract-routes.ts all CONTRACTS-8`: count `| ok |`, expect 8.
   - `npx tsx scripts/playtest-tob-questline.ts QUESTLINE-8`: expect `outcome: complete`.
   - `npx tsx scripts/playtest-tob-routes.ts all ROUTES-9`: count `outcome: complete`, expect 8.
   - `npx tsx scripts/playtest-tob-questline.ts bench 8`: expect 7 of 8. BENCH-1 dies to a Pyramid salvo at Spindle -6 at L16; that is known and unchanged.
5. `npm run build`.
6. Commit the source first (`feat:`/`fix:`), then `dist/` alone as `chore: sync stable build`.
   - Revert any `package-lock.json` churn the build makes.
   - Check that the build left `dist/index.html`'s line endings as they were.
   - `deploy.sh` publishes.

## Step 5: the Flood world state (the agreed design, and what is missing)

The agreed design (Gemini's blueprint, accepted):
- **The surface.** Flood (The Bloom) already drowns unvisited surface ground with brackish basins, makes a third more creatures roam (`FLOOD_SPAWN_FACTOR` 1.35) and makes brine drinkable (`tobEndings.ts`, `applyEndingToFreshZone`, `drinksBrineClean`).
- **Pariah standing.** The Zealots declare anathema and settlements pull back behind their walls. **Agreed correction: backlash comes only through standing and refused services, never by rebuilding visited walls.** The pilgrim leans on fences, outcasts, beguiled beasts and burglary rather than elders.
- **Getting there.** Act III should start for Flood too: a surviving scout or an intercepted signal says the brine broke an older lock below.
- **The Flood entry.** The Sump's entry should differ: a reef-flooded intake overrun by brine fauna and hostile Zealots.
  - *Cut through*: clear the flooded perimeter.
  - *Ecology route*: pour fresh water beside a territorial brine beast to calm it for two hours, or throw fresh carrion to pull scavengers off the intake stairs.
  - *Host proxy*: dominate an unaffected local creature to scout and open the path.
- **The Spillway (-1) under Flood.** Its feud becomes Sump-scavengers against brine predators, not Templars against machines.
- **Ratify under Flood.** It formalises the drowned, high-wildlife basin as the permanent baseline ("an amphibious Tob that stops pretending it's a dry desert"). Shatter stays available to every branch.

What exists to build on:
- Right now `performResolvePylon('weir')` alone sets `state.sump.chimeAt`, and hydrate does the same only for old Weir saves. Flood and Ascend hear nothing.
- `advanceAct3` charts the Sump and opens the quest. The surface layout is the Weir collar (`SUMP_LAYOUT`).
- `placeSumpAudit` places the Templar band. Seals are in `workSumpSeal`. The strata, hazards, Mind, console and verdict are shared.
- `SPILLWAY_FEUD` is forced in `populateStratum` through `placeFeud(..., forced)` and must stay out of `FEUDS`, or existing seeds' feuds move.
- `VERDICT_CONSEQUENCES` and `VERDICT_SUMMARY` (in `tobSump.ts`) have rows for `charter`, `guild` and `shatter` only. Flood's Ratify needs its own row and logic in `performResolveVerdict`, and the modal reads `getVerdictLedger`, so decide what "ledger" means under Flood.
- The Act III card and the journal read `sump.verdict` and `sump.ledger`.

Decide before building, and ask the user if the design does not settle it:
- What the Flood surface entry looks like (the same 40x25 frame with a different layout, or the Weir collar re-dressed).
- Which of the three seals change under Flood.
- Whether the Zealot anathema is a one-time standing drop at the Flood ending or applied when Act III starts. Note: Flood runs that ended before this change need a hydrate path, like the Weir chime's.

## Invariants to keep (all also in CLAUDE.md)

- **Generation.** A 40x25 zone generates byte-identically. Sump spawns read `getSpawnDepth` (depth + 5), never `state.depth`, and only under the Sump.
- **State.** `state.sump` changes only through `patchSump` (copy-on-write); its flags are one-way.
- **Bosses.** Ask `isCherub` for the Cherub's own rules and `bossId === 'cistern_mind'` for the Mind's; `isBoss` covers only generic boss rules.
- **Telegraphs.** Every one sets `windup.firesAt` and is read through `getStrikeTurn`/`getTelegraphs`. The Mind's two strikes give a full two-turn window.
- **Deaths.** Every death goes through `handleEnemyDeath` or `clearBlastDead`.
- **Sump layout.** `joinStairsToArrival` must keep skipping `deep_sump`. The Deep Sump is charted only through `chartDeepSump`, never at worldgen.
- **Late Act III effects.** Shatter's effects are read where they apply (`applyEndingToFreshZone`, `pyramidCap`, `cherubBroken`). The audit leaves at the top of `advanceAct3`, which runs even after Act III is closed.
- **Lore.** It stays original to Tob. Chrome Templars = `chrome_zealots`; Water Guild = `merchants`. There is no Oakhaven.
- **Usurp.** Strictly Fugitive-only, unlocked through the meta key `caverns_of_tob_meta_v2`, never by owning an Ontological Anchor (a common -3 trinket).

## Tuning notes (honest L16 to L19 pilgrims, from step 3)

**The Cistern-Mind** (400 HP, AV 14):
- **Strikes:** blast 46-64 and sweep 38-52, minus AV; ward every 14 turns for 3 turns; mends 10 at each vent pulse while the Governor runs.
- **Straight fight:** 100-370 turns and up to 15 tonics. With the Null Name: 75-130 turns, no tonics.

**The console** (16 turns of work, 6-turn lapse, setback 3):
- **Tanking it:** an AV 27-30 pilgrim pays about a third of their HP; a fresh pilgrim dies.
- **Dodging:** dodging and coming back fits inside the lapse.

**Fight sims.** Snapshots for fight sims are not in the repo. Regenerate them with an honest questline run (`new Pilgrim(state, { assist: false })` plus `runMainline`, then `serializeTobPayload`).

## Loose threads (outside the current scope)

- BENCH-1: a Pyramid salvo at -6 kills an L16 pilgrim.
- One d2 Mantis Stalker took five limbs from an L6 pilgrim. The dismemberment rate deserves a look.
- Two contract runs on seed CONTRACTS-9 (`hunt-spared`, `depth-scried`) and one route run on seed ROUTES-10 (`filter-heart-baited`) fail. The previous commit fails them the same way, so they are bot behaviour, not regressions.
- The Null Name is spoken the turn after the Mind first comes into view, because sight updates at the end of the action. Harmless.

## Persona and preferences (from the user)

- Tone: deadpan, coy and unsycophantic, like a veteran collaborator. Keep replies brief unless the details matter.
- Never end with offers, follow-up questions or "Would you like me to...". The one exception: ask before deploying.
