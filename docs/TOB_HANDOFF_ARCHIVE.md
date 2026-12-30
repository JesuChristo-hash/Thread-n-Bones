# Caverns of Tob — Archived Handoff Logs

Verbatim historical handoff sections moved out of `docs/TOB_HANDOFF.md` on 2026-12-30. Superseded by `docs/TOB_HANDOFF.md` and `docs/TOB_RULES.md`.

---

# Caverns of Tob: handoff for a new context window

**What to build next is in `docs/TOB_PLAN_HANDOFF.md`.** For sprite work, read only `docs/TOB_SPRITE_HANDOFF.md`. Read this, then `CLAUDE.md` (the rules) and the last sections of `docs/TOB_ROADMAP.md` (what each phase did and why). Start with `git pull`, then `git status -sb`: anything ahead of `origin/main` is committed here but not pushed.

## Not a walk in the park (latest)

The user does not want the game easy. The last pass had cut what a Chrome Pyramid costs, and careless play cost almost nothing anywhere.

- **Bench by who plays:** `playtest-tob-bench.ts --skill=expert,careless,newcomer`, table 1a, with health bars lost and scares per run. Targets: expert 80-90%, careless about half, newcomer seldom.
- **Chrome Pyramid:** hull 260 (was 220); a salvo does 32-52 to whoever still stands on its marks (was 6-20); its distortion field does 6-16 to whoever it strikes at arm's length. Neither asks about armour; a Force Bubble stops both. It can no longer be parleyed, won over or beguiled (it can still be dominated). Its Look card says so. Pyramids in old saves keep their old hull.
- **Teeth** (`tobTeeth.ts`): from stratum -2 (was -3), +4 in the Souring (was +3), 6 HP a point (was 4). The surface and stratum -1 are untouched.
- **Guardians' own bonus lowered** (`GUARDIAN_BLOWS`: Oxblood teeth 1, health x3.2; Marrowgrin 0, x2.4), since the stratum's teeth stack under it. Left alone, Marrowgrin took Consul to 4/12.
- **Tried and dropped:** 3 teeth a stratum with full damage (expert 7/15); three quarters of teeth as damage (Marrowgrin killed 3 Consuls in 3).

| `BENCH-1..8`, 7 builds | wins | health bars lost a run |
|---|---|---|
| Expert | 52/56 (93%) | 1.7 |
| Careless | 37/56 (66%) | 2.5 |
| Newcomer (measured just before the guardians were eased) | 2/56 (4%) | 2.8 |

Before this pass, on a smaller and rougher sample (4 builds, 6 seeds, the same kinds of player): 23, 22 and 8 of 24. The 12 roles won 40/48 before the guardians were eased (`MATRIX-1..4`; 68/72 before this pass). The thin builds, after: Consul 8/12, Hydrarch 7/12 (`MATRIX-1..12`). Expert and careless both sit a little above their targets. No `STUCK` anywhere. Pyramid: 36 turns to kill (median), 64 HP lost (mean; 16 before), worst fight 91 turns (235 before).

- **The Pyramid is the wall:** it kills 15 of the 23 experts and careless players who die, and 28 of the 54 newcomers, at Spindle Spire -5 and -6. If real first-timers bounce off it, lower `PYRAMID_SALVO_DAMAGE` before anything else.
- `playtest-tob-oddroutes.ts` and `routes`: 21 of 24 outcomes complete, 3 `DIED` (two to a Chrome Templar Squire, `heist` to the Bounty Warden as before).
- `playtest-tob-systems.ts` `burrow-recoiler`: its staged hound died to the harder stratum -2 before the jump it tests, so it is staged sturdier now, and says so if it dies.
- Seen in the browser: the field's hit, its log line and the Look card. Not seen: the new refusals to Parley, Win Over and Beguiling.

## Guardians, Parley and the Chrome Pyramid

Three balance steps after the bot repairs below, each benched before and after.

- **Act II guardians** (`src/utils/tob/tobGuardians.ts`, `engine/bosses.ts`). The wild now leaves them alone, as it does the Cherub (`areActorsHostile`): 54 in 138 used to die unseen, now none. Each has a marked blow with two moves' warning: Oxblood's red tide (two steps round it, may rust), Marrowgrin's leap (the 3x3 it marks, bleeds; it lands there). More health and teeth, by row. Four extra teeth on Marrowgrin killed 15 Consuls in 24 (with no Parley), so it has two.
- **Guardian art.** `boss_oxblood` and `boss_marrowgrin` were never drawn: the sprite was looked up by the unwrapped name (Caustic Ooze, Ossuary Hound). Fixed in `resolveActorSpriteId`.
- **The bot parleys** (`Pilgrim.parley`, `court`), and an envoy buys Win Over first (`tob-bot-builds.ts`). `PILGRIM_PARLEY=0` turns both off.
- **Chrome Pyramid.** A salvo at the pilgrim's side opens its own forcefield for the usual `PYRAMID_SHIELD_REST`; past `PYRAMID_RACK` (4) salvos each costs it `PYRAMID_FORGE_COST` (15) hull, never its last point. Salvos at the wild open nothing.
- **Bench flag:** `playtest-tob-bench.ts --lanes=N` (default 10).

**Bench, before and after** (honest):

| | before | after |
|---|---|---|
| `BENCH-1..24`, 7 builds | 161/168 | 164/168, 4 died, 0 `STUCK` |
| 12 roles, `MATRIX-1..6` | 66/72 | 68/72 |
| Consul, `MATRIX-1..24` | 12/24 | 18/24 (4/24 without Parley, while Marrowgrin still had four extra teeth) |
| Guardian: turns to kill (median), HP lost (mean), unseen deaths | 3, 2.2, 54 | 6, 5.3, 0 |
| Pyramid: turns to kill (median, worst), HP lost (mean), shielded | 55, 359, 42.5, 56% | 27, 235, 16.4, 28% |

**How much of a win is the bot's skill** (default, salt_taur, gunwing, mind_scribe on `BENCH-1..6`, 24 runs an arm, so rough): full bot 23; ignoring half its dodges and healing 22; no vow, skills or ranks 18; that plus no powers, skill actions, cooking or vaults, and half its dodges and healing ignored 8. Reactions matter little; building and knowing the systems matter most. Nearly every death is at Spindle Spire -5 and -6.

Seen in the browser: both guardians' marks, blows, Look card and art; the Pyramid's opening and hull cost. Not seen there: Parley and Win Over (no UI change). `heist` in `playtest-tob-oddroutes.ts` still ends `DIED`; `sump-gently` now completes.

## Bot repairs

Scripts only: no engine, UI or balance change. The boss, tonic and `mind_scribe` readings in the next section came from faulty instruments; use these instead.

- **Refused attacks no longer freeze a fight** (`tob-pilgrim-bot.ts`, `spentTime`). A refusal such as "No clear approach" is a new state that costs no time, and `act()` alone calls it success. An Artifex (MATRIX-2, no vaults) stood for ever behind its own Field Turret. Ask `spentTime(before)` whenever a verb can refuse.
- **Healing.** `getHealWorth` (`tob-bot-tactics.ts`, pure) says what an item gives in a fight; under 8% of full health (`HEAL_WORTH_SHARE`) it is not worth the beat, and witchwood never is beside a foe. Then the Force Bubble, then `retreat()`: stairs it knows, over them (nothing follows), rest, back; at most 3 a stratum. Most of the 40 "tonics" pilgrims died with were jerky (+6).
- **Boss table is one row per fight** (`BossFight`, from `getTelemetry().bossFights`): killed, left open, slew the pilgrim, or fell unseen. TTK runs from first wound to death, counting only turns in sight. `hpLost` includes blows from the boss's company.
- **`playtest-tob-bench.ts`:** with `--act3` a run is complete only if every branch is, and the branches' fights and deaths are counted; `full` now includes the presets (`mind_scribe` was missing); `--build=ID,ID`; every build is checked against the creation budgets (`role_syzygyrior_wind` spent 11 of 10); the ablation table shows how many baseline runs used what an arm removes. An arm few runs lean on proves nothing.
- **`playtest-tob-systems.ts`:** `burrow-recoiler` passed only on SYS-1. Its 30 cells were overwritten with 0, and staged moves left sight at the old tile: move the pilgrim only with `placePilgrim`. It passes on SYS-1 to SYS-8.
- **Bench** (`BENCH-1..24`, 7 builds, honest): 161/168, 7 died, 0 `STUCK` (was 157/168); `mind_scribe` 21/24, up from 18. On MATRIX seeds, 64 paired games went from 57 to 60 wins and none was lost that had been won.
- **What the repaired tables say, not acted on:** Act II guardians hurt nobody in 63 of 77 meetings, and 49 more fell before the pilgrim ever saw them. The Chrome Pyramid already has a re-shield rest (`PYRAMID_SHIELD_REST`); in a separate probe the 99-turn opening shield was about a quarter of the time it stood in sight. Consul wins 12 of 24 (7 with the old bot); with the old bot it won 10 of 12 under the Vow of Iron against 4 of 12 under the Still Mind.
- **`playtest-tob-side-quests.ts`:** the Cistern Siphoner can be at peace with the pilgrim, and keeps the valve until it is struck, robbed or won over. The playtest now strikes it.
- **Not done:** the bot never uses Parley or buys persuasion skills. In `playtest-tob-oddroutes.ts` on ODD-1, `heist` and `sump-gently` still end `DIED`, before and after these repairs (one 57 HP action at level 3 on the road; the Abyss at Spindle Spire -6).

## Bot Coverage Upgrade, Recoiler Bug Fix & Unified Balance Matrix

Closed the bot myopia, persistence/mode fuzzing, missing-verb systems, and balance-matrix gaps strictly for Caverns of Tob (no other modes touched). Uncovered and fixed a **real engine bug** in `performActivateRecoiler` (`src/utils/tob/engine/travel.ts`) where activating an Oakhaven Recoiler stranded companions in `zoneCache` under a legacy 3-part cache key instead of migrating them via `state.retinue` with `makeZoneCacheKey`.

- **Step 1 — Bot myopia fixed (`scripts/tob-bot-tactics.ts`, `scripts/tob-pilgrim-bot.ts`, `scripts/playtest-tob-questline.ts`):**
  - `scoreArmor` is now Bearing- & Vow-aware (`countWornAV` marginal cap, `wind` DV weight `2.8`, light vows `2.2`, `iron`/`maker` `1.2`, plus `aimBonus`/`moveSpeedBonus`/`wayfinding`).
  - `scoreWeapon` is now weapon-class-skill-, `volley`-, `offhand`-, and non-baked Tinker-mod-aware (never double-counting Phase 19 baked PV/dmg/hit).
  - Added pure `pickGrenadeThrow` + `Pilgrim.throwGrenade()` (`performThrowGrenade`, skipping `vortex`/`flare`, avoiding self/ally blasts, matching `emp`/`normality` to mechs/shields/bosses) and extended `tendTinkering()` with `performSwapPowerCell` and `performModItem`.
  - **168-run honest re-baseline (`BENCH-1..24` × 7 builds):** **157/168 complete, 11 died, 0 `STUCK`, 0 errors** (prior: `158/168`, 10 died). Per build: `default` 24/24, `salt_taur` 24/24, `gunwing` 23/24 (1 thirst death), `mind_scribe` 18/24 (was 19/24 — confirms Esper early squishiness is real balance, not armor myopia), `praetorian` 22/24, `artifex` 23/24 (+1), `apostle_static` 23/24 (+1).
- **Step 2 — Periodic save/reload & play-mode fuzzing (`scripts/tob-pilgrim-bot.ts`, `playtest-tob-questline.ts`, `playtest-tob-act3.ts`, `playtest-tob-oddroutes.ts`):**
  - Added `reloadEvery` / `PILGRIM_RELOAD_EVERY` + `fuzzReload()` asserting no base64 images, Chronicle length `<= 20`, `< 10MB` payload, and exact round-trip preservation of player stats, inventory `locked`/`important`/`note` flags, quests, `companionArc`, `sump`, `rngState`, `turn`, and `playMode`.
  - Added exported `resolvePlayMode()` (`mode=classic|roleplay|wander|daily` / `PILGRIM_MODE`).
  - Verified: `QUESTLINE-1 default honest` (19 reloads) complete; `ACT3-1 honest ratify` (`PILGRIM_RELOAD_EVERY=250`) complete; `mode=wander` **6/6 complete**, `mode=classic` **6/6 complete**, 0 `STUCK`.
- **Step 3 — Systems runner, oddroutes & engine bug fix (`src/utils/tob/engine/travel.ts`, `scripts/playtest-tob-systems.ts`, `scripts/playtest-tob-oddroutes.ts`, `scripts/playtest-tob-companion.ts`, `scripts/tob-wiring-known.txt`):**
  - Fixed `performActivateRecoiler` (`travel.ts`): extracts non-clone followers into `state.retinue`, caches only `departingResidents` with `makeZoneCacheKey(owX, owY, subX ?? 1, subY ?? 1, depth)` and `getMapDims(state)`, and resets `subX = 1, subY = 1` on arrival.
  - New `scripts/playtest-tob-systems.ts` (**5/5 pass**): `becoming-nook` (`praetorian`/`artifex` wedge redeem → `equipment_rack` install → gear on `arm_rack` → `-1` + reload → extract), `edge-hiking` (all 4 cardinal 64×40 borders via `performMoveOrAttack` with companion + world-edge refusal), `burrow-recoiler` (`burrowing_claws` breaking stone + real Firedamp cloud + Oakhaven/Imprinted Recoilers + domination snap-back), `survival-arts` (bench + town rust repair, brackish pool fill + campfire boil, `stanching` art trial, water-sib skill & schematic teaching), and `checkpoint-reload` (real death on `-1` → roleplay checkpoint hydrate → exit cleanly).
  - Extended `playtest-tob-oddroutes.ts`: `heist` now runs `performTalkDown` + `performFenceStolenGoods`; added `usurp-orders` (`performOrderMachine`), `spray-meta-transit` (`performSprayABrain` + `metamorphosis` across stairs/reload + `performEndMetamorphosis`), and `combat-verbs` (`performCycleStance`, `performToggleSprint`, `performCloseDoor`, `performCharge`, `performJuke`, `performDisarm`). Replaced direct inventory injection in `playtest-tob-companion.ts` (`died`) with real `performGiveToCompanion` + `performPassAmmo`.
  - Pruned all 8 newly covered `untested` lines from `scripts/tob-wiring-known.txt` (`28` → **`20` known and fine**; `0 new, 0 out of date, 0 known gaps`).
- **Step 4 — Unified balance matrix & ablation bench (`scripts/tob-pilgrim-bot.ts`, `scripts/playtest-tob-bench.ts`, NOT in `tob:gate`):**
  - Added read-only telemetry to `Pilgrim` (`dramsMin`/`dramsPeak`, `thirstNearMisses`, `bitsPeak`, per-boss `fights`/`kills`/`turns`/`dmgTaken`, `act`/`depth`/`killer`).
  - Created `playtest-tob-bench.ts` with parallel worker lanes, `smoke` (4 seeds × 12 roles) and `full` (24 seeds + defects + Fugitive + optional `--act3` / `--ablation` / `--mode` / `--reload-every` / `--json`).
  - **Smoke Matrix (`smoke`, 48 honest runs across 12 roles):** **44/48 complete, 4 died, 0 `STUCK`** (`role_consul` 2/4, `role_tinker` 3/4, `role_syzygyrior_wind` 3/4 — updated afterwards with `forceVow: "wind"` and verified `complete`, L17, AV 11 / DV 38; rest 4/4). Boss telemetry: `Act II Guardian` avgTTK 5.6t / avgDmg 1.9; `Chrome Cherub` avgTTK 11.9t / avgDmg 9.0; `Chrome Pyramid` avgTTK 91.9t (max 318!) / avgDmg 35.1.
  - **Untested defects (`--seeds=2 --group=defects`):** **12/12 complete, 0 `STUCK`**.
  - **Fugitive Act III (`--seeds=2 --group=fugitive --act3`):** **2/2 complete** (`usurp` 2/2, `void` 2/2), 0 `STUCK`.
  - **Ablation check (`--seeds=1 --group=presets --ablation`):** baseline `7/7`, `nobuild` `3/7 (-57.1pp)`, `no_gear` `1/7 (-85.7pp)`, `no_points` `4/7 (-42.9pp)`, `no_shots` `6/7 (-14.3pp)`, `no_cooking` `6/7 (-14.3pp)`, `no_tonics`/`no_vaults` `7/7`.
- **Verification:** `npm run tob:gate` passed (see latest gate output). No `deploy.sh` run; source changes uncommitted.

## Sculpted Diagnostic Paper-Doll Upgrade (latest)

Upgraded all 9 body-plan silhouettes (`humanoid`, `quadruped`, `insect`, `avian`, `serpent`, `ooze`, `flora`, `construct`, `turret`) into closed volumetric anatomical diagnostic plates with live cursor/equipment/severed/rusted/chrome reactivity and orbital readouts, while keeping every Pass C / `tob:gate` contract (`svgPaths`, all `data-*` attributes) intact.

- **`src/utils/tob/tobPaperDoll.ts`** (LF-only): Added `PaperDollZone`, `PaperDollSegment`, `PaperDollJoint`, extended `PaperDollSilhouette` with `segments`, `details`, and `joints`, and kept `svgPaths` populated from `segments.map((s) => s.d)` via `makeSilhouette`.
- **`src/components/tob/TobPaperDollPlate.tsx`** (new sibling, LF-only): Extracted the reactive diagnostic plate `<svg viewBox="0 0 100 120" data-doll-silhouette={dollLayout.plan}>` with `<defs>` (grid pattern, base/equipped/cursor/severed gradients, `#tob-doll-glow` filter), top-left floating relic diamond halo, top-right missile rangefinder reticle, etched internal linework, and surgical joint nodes (`#38bdf8` chrome rings for True Kin implants & `RACK` slots, crimson trauma slashes when severed).
- **`src/components/tob/TobInventoryTab.tsx`**: Replaced the inline wireframe silhouette card inside `data-doll-band="center"` with `<TobPaperDollPlate ... />`, keeping `TobInventoryTab.tsx` at **1,395 lines** (below `check-tob-engine-layout`'s 1,600-line window cap).
- **Verification:** `npm run tob:gate` **44/44 passed** (`Wiring: 0 new, 0 out of date, 0 known gaps, 28 known and fine`, `tsc`, `build`, `check-tob-engine-layout`, `check-tob-passc`, `check-tob-wiring`, `check-tob-invariance`). Committed (source and `dist/` separately) and deployed via `deploy.sh`.

## 5-Item Qud Polish & Tightening Batch

Landed dual-gated Tinkering ladder, 12 distinct declarative starting packs, HUD/modal long-name triage, `LASER` popup + non-clipping combat telemetry, and the `describeSeveredLimb` grammar engine. `ITEM_TEMPLATES` untouched; `npm run tob:gate` **44/44** green (`Wiring: 0 new, 0 out of date, 0 known gaps, 28 known and fine`), `check-tob-invariance.ts` **3,792/3,792**, `check-tob-polish-batch.ts` **130/130**, **168-run honest bench 158/168 complete, 10 died, 0 `STUCK`**, and live **1280×800 Chromium verification with 0 console errors**.

### What landed

- **1. Dual-gated Tinkering ladder (`tobSkills.ts`, `tobArtifacts.ts`, `defs.ts`, `tobCatalog.ts`, `chargen.ts`, `stats.ts`, `tinkering.ts`, `itemUse.ts`, `TobInventoryTab.tsx`, `CavernsOfTobScreen.tsx`):**
  - Added `tk_tinker_1` (Step 1, no prereq, INT 18), `tk_tinker_2` (INT 22), and `tk_tinker_3` (INT 26) under `tinkering`; updated `tk_strip` summary to unlock Disassembly at any INT (`DISASSEMBLE_MIN_INT = 15` otherwise).
  - Pure single source of truth in `tobArtifacts.ts`: `DISASSEMBLE_MIN_INT`, `TINKER_TIER_MIN_INT` (`{ 1: 18, 2: 22, 3: 26 }`), `TINKER_TIER_SKILL`, `TINKER_TIER_LABEL`, `bitTierToTinkerTier`, `hasTinkerTierSkill`, `formatTinkerTierGate`, `formatDisassembleGate`, and `BLUEPRINT_MIN_INT` (`{ A: 18, B: 18, C: 22, D: 26 }`).
  - Starting skills: `tinker` (`['tk_strip', 'tk_tinker_1', 'tk_overload']`), `artifex` (`['tk_strip', 'tk_tinker_1', 'tk_tinker_2']`).
  - `canDisassemble` gates `performDisassembleItem` / `performScrapAllJunk`; `formatTinkerTierGate` gates `getActorTinkerTier`, `canCraftTinkerRecipe`, `getReverseEngineerBar`, `getBlueprintBar`, `getModBar`, `getPowerCellBar`, and Data Disk decoding in `itemUse.ts` (refusal preserves the disk). Rust repair stays basic field maintenance.
  - `itemBlurb` renders Data Disk requirements dynamically from `TINKER_RECIPES` (so `ITEM_TEMPLATES` stays untouched). Tinkering tab surfaces both missing gates inline (e.g., `Requires Tinker I · INT 18 (you: 15)`).
  - Updated `scripts/tob-bot-builds.ts` (`MAKER` order) and `scripts/tob-pilgrim-bot.ts` (guards `performScrapAllJunk` with `E.canDisassemble` and adds `tendTinkering()` for Tinker I+ bots only).
- **2. Distinct starting packs (`tobBuilds.ts`, `engine/newGame.ts`, `TobCharacterCreation.tsx`):**
  - Added pure `STARTING_PACK_DEFS` (12 distinct calling/caste kits, universal `Waterskin` first, zero live RNG, zero `ITEM_TEMPLATES` edits), `FRONTIER_BONUS_PACK`, and `getStartingPackDisplayItems`. Starter codices for `pilgrim`/`consul` use a local hash-seeded PRNG (`hashSeed("${actualSeed}:starter-codex:${roleId}")`). `warden` keeps exactly 4 pack items (`idGen.nextId === 9`) preserving `3,792/3,792` invariance.
  - Rendered directly from `getStartingPackDisplayItems` on Chargen Step 3 (`meta`) and Step 7 Summary (`data-starting-pack="1"`).
- **3. Long player & location names (`TobHud.tsx`, `TobInventoryTab.tsx`, `TobSkillsTab.tsx`, `TobEndingWindows.tsx`, `TobCharacterCreation.tsx`, `TobJournalTab.tsx`, `TobInspectCard.tsx`):**
  - `TobHud.tsx`: widened player/zone flex priority (`min-w-0`), stepped font down to `text-[10px] tracking-[-0.02em]` over 20 chars before ellipsis, split compact depth pill (`SURF` / `-D{n}` / `MAP`) from `[data-hud-zone-name="1"]`, kept full `title` tooltips.
  - Zero truncation (`break-words`) on Paper-Doll banner (`[data-paper-doll-name="1"]`), Character Sheet header (`[data-char-sheet-name="1"]`), Death Card epitaph (`max-w-[412px]`), Build Sheet header, Chronicle zone labels, and Inspect Card header.
- **4. Cut-off UI damage text (`missiles.ts`, `combat.ts`, `tobEffects.ts`, `TobHud.tsx`, `TobActionBar.tsx`, `tobScreenShared.tsx`, `TobInspectCard.tsx`, `TobInventoryTab.tsx`):**
  - Fixed `LASE` → `LASER` in `fireEnemyBolt` and `fireLaseBeam`.
  - Added pure `clampPopupX` using `ctx.measureText` + `[pad, viewWidth - pad]` clamping in `drawPopupText` (plus vertical bounds clamping).
  - Removed narrow `truncate` / `max-w-[62%] overflow-hidden` clipping on combat readouts, adding `whitespace-nowrap shrink-0` and `data-combat-label` tags on weapon readouts (up to 3 full + `+N`), target prompt pills, vital warning badges, non-target action bar buttons, effect chips, and inspect status pills.
- **5. Severed limb grammar (`tobAnatomy.ts`, `combat.ts`, `scheduler.ts`, `itemUse.ts`):**
  - Added pure `ALL_BODY_PLAN_IDS`, `isPluralLimbLabel`, `selectIndefiniteArticle`, and `describeSeveredLimb` handling paired/plural limbs (`Feet`, `Hands`, `Pincers`, `Treads`, `Wings`, etc.), singular `-s` nouns (`Chassis`, `Gelatinous Mass`, etc.), and `a`/`an` agreement (incl. silent `h` and vowel-leading limbs like `Arm`, `Antenna`, `Eye`, `Abdomen`).
  - Wired into `attemptDismember` (loot description + `They hit` / `It hits`), `scheduler.ts` (`knit`/`knits`), and `itemUse.ts` (`regrow`/`regrows`).
- **Verification & metrics:**
  - `npm run tob:gate`: **44/44 passed** (`Wiring: 0 new, 0 out of date, 0 known gaps, 28 known and fine` after removing `performBuildBlueprint`, `performSwapPowerCell`, `performCraftTinkerItem` from `scripts/tob-wiring-known.txt`; `check-tob-invariance.ts` **3,792/3,792**; `check-tob-polish-batch.ts` **130/130**; `tsc` + `vite build` clean).
  - **168-run honest bench (`BENCH-1..24` × 7 builds):** **158/168 complete, 10 died, 0 `STUCK`** (`default` 24/24, `salt_taur` 24/24, `gunwing` 24/24, `mind_scribe` 19/24, `praetorian` 23/24, `artifex` **22/24** vs. 19/24 in Pass B, `apostle_static` 22/24). Note: `default` `BENCH-21` turned in 4 codices; `praetorian` `BENCH-17`/`21` turned in 11/9 codices.
  - **Chromium `1280×800` (`http://localhost:3000/`, 0 console errors):** Verified distinct Step 7 starting packs (`Artifex` 8 items, `Salt Taur` 5 items), long name `Scolt, the Gangstalker of Oakhaven` stepped down cleanly in HUD (`[data-hud-player-name="1"]`, `10px`, full tooltip), wrapped cleanly with zero clipping in Skills (`[data-char-sheet-name="1"]`), Paper-Doll (`[data-paper-doll-name="1"]`), and Build Sheet, Tinkering dual-gates (`Requires Tinker I · INT 18 (you: 15)`, `NEEDS DISK · Tinker II · INT 22`, `NEEDS DISK · Tinker III · INT 26`), separate `SURF` / `-D1` depth pills, Artifex `Laser Pistol` + loaded `Chem Energy Cell`, zero `LASE...` strings, and `[data-combat-label]` width checks passing on Salt Taur surface (19/19), Stratum `-1` combat (18/18), and Artifex surface (13/13) via bounding-box checks (`page.evaluate` is disabled in the browser worker).
- **Note on git:** Source & handoff changes are uncommitted in the working tree; `dist/` was rebuilt by `npm run tob:gate`. `deploy.sh` was not run.

## Pass C — Dynamic Paper-Doll, Embedded Quest Map, Journal Snapshots & Chargen Dioramas

Pass C of the Qud UI alignment landed with full Producer → Consumer → Persister → Renderer wiring, `npm run tob:gate` **43/43** green (`Wiring: 0 new, 0 out of date, 0 known gaps, 31 known and fine`), `check-tob-invariance.ts` **3,792/3,792**, `check-tob-engine-layout.ts` **10/10**, `check-tob-passc.ts` **59/59**, and live Chromium verification at `1280×800` across both non-humanoid (`Salt Taur` — Khor, 15 limbs) and True Kin (`Praetorian` — `Cassian of Ibul`) plus the combined Pass B death card / Stratum `-1` lighting & prop sign-offs with **0 console errors**. Rule zero kept: `TobHud.tsx` live stats, `BITS`/`GLIM`, minimap, and Nearby Objects radar untouched. `CavernsOfTobScreen.tsx` untouched.

### What landed

- **`src/utils/tob/tobPaperDoll.ts`** (pure, LF, zero RNG, zero calling/caste hardcodes): exhaustive 9-plan `ALL_BODY_PLANS` / `PAPER_DOLL_SILHOUETTES`, slot-derived `buildPaperDollLayout` (orbital `floating`/`missile`, `crown`, paired left/right limb stacks, wireframe SVG + `body`/`back` center, `feet`, overflow safety so zero slots ever drop), and `CYBERNETIC_SLOT_GROUPS`.
- **`src/utils/tob/tobChronicle.ts`** (pure, LF, zero RNG): `11×7` ASCII tile-grid snapshot encoder (`encodeChronicleSnapshot`, zero base64 PNGs), `CHRONICLE_MAX_ENTRIES = 20`, `dedupeKey` deduplication, backward-compatible `hydrateChronicle`, and `getChronicleSummary`.
- **`src/utils/tob/tobDiorama.ts`** (pure, LF, zero RNG): exhaustive `STARTING_VILLAGE_DIORAMAS` (`8×4` `LocalTileLike` scenes rendered directly via `drawLocalTileOnCanvas` / `tobLocalTiles.ts`) and `buildStartingRepPreview` matching `engine/newGame.ts` faction standing math identically.
- **Engine milestone hooks & persistence (`model.ts`, `core.ts`, `saves.ts`, `tobEngine.ts`):**
  - `TobGameState.chronicle?: ChronicleEntry[]` recorded deterministically via `recordChronicleMilestone` (zero RNG, zero `nextId++`) on real play hooks: `travel.ts` (`performStairs` downward only), `sultans.ts` (`inspectShrine`), `itemUse.ts` (codex read), `combat.ts` (`isBoss` / `isLegendary` death), `endings.ts` (`performResolvePylon`), `sump.ts` (`performResolveVerdict`), `golem.ts` (`performAssembleGolem`), and `implants.ts` (`performInstallCybernetic`). Never called in `newGame.ts`.
  - Backward-compatible `hydrateChronicle` in `saves.ts`; exact rollback under Precognition (`precog.ts`). Compact chronicle tally line in `TobEndingWindows.tsx` (`TobVictoryWindow` & `TobGameOverWindow`).
- **UI (`TobInventoryTab.tsx`, `TobJournalTab.tsx`, `TobCharacterCreation.tsx`, zero `onMouseEnter=`):**
  - `TobInventoryTab.tsx`: 2D spatial paper-doll (`data-paper-doll="1"`, `w-[460px]`) with inline `ItemSprite` + `BND`/`FNG`/`RST`/`LCK`/`★`/`SEV`/`RACK`/`HH` badges. Cybernetics Overlay toggle (`data-toggle-cyber-overlay="1"`, `data-cyber-overlay="1"`) uses browser-safe **`Shift+Tab`** (no OS-intercepted `Alt+Tab`, no `C` Campfire clash — `c` stays Campfire in `tobKeymap.ts`). True Kin view puts **License Tier** + **Installed Chrome** (with Becoming Nook `Extract`) above a compact 2-column **Chassis Slots** grid so implants like `Carbide Hand Bones` sit above the fold; mutated actors see active mutations/defects.
  - `TobJournalTab.tsx`: two-column Quests tab (`data-quest-map="1"`, `<canvas data-quest-map-canvas="1">`) reusing `drawOverworldTerrain` + `drawOverworldMarkers` + render-safe `getQuestMarkers` with pre-Far-Shore 40-column (`LEGACY_OW_W`) guard; two-column Journal tab adding **Pilgrim's Chronicle** (`data-chronicle-list="1"`, live `11×7` `<canvas data-chronicle-canvas="1">`) beside preserved **Seeded Sultan History**.
  - `TobCharacterCreation.tsx`: live `<BiomeDioramaCanvas />` rendered in the left panel on both `6 Location` and `7 Summary` (`data-biome-diorama`), compact `Build Sheet` (`portrait 56px`, `p-2.5`, `gap-1.5`) with live 2×2 `[data-rep-preview="1"]` faction chips and all mutation/implant pills fitting cleanly above `800px` at `1280×800`.
- **Gates (`scripts/check-tob-passc.ts`, `scripts/check-tob-wiring.ts`):**
  - Added wiring Checks 9 (`PAPER_DOLL_SILHOUETTES` exhaustiveness) and 10 (`CHRONICLE_KIND_META` icons + `STARTING_VILLAGE_DIORAMAS` palettes/dimensions). Removed now-covered `performToggleQuestMarker`, `performInstallCybernetic`, and `performRedeemCreditWedge` from `scripts/tob-wiring-known.txt` (`34` → `31` known and fine).
  - `check-tob-passc.ts` **59/59** zero-staging checks green: LF/no-RNG/no-runtime-import hygiene, zero calling/caste hardcodes in `tobPaperDoll.ts`, `Salt Taur` 15 limbs, True Kin Becoming Nook `equipment_rack` (`RACK` + `becoming` milestone), Fugitive bound `Floating Nearby` shard, limb fungus, non-humanoid + dominated `insect`/`construct` hosts, `Shift+Tab` keybind guard (no `Alt+Tab`, no `C`), render-safe `getQuestMarkers` + pre-Far-Shore 40-column guard, real descent/dedupe/codex milestones, Precognition revert wiping in-vision milestones, 20-entry cap, `< 8 KB` serialized save delta with zero base64 PNGs, save/load round-trip, legacy empty hydration, and live chargen rep/skill parity.
- **Combined Pass B + Pass C Chromium eye test (`1280×800`, `http://localhost:3000/`, 0 console errors):**
  - Pass B death card verified live (`step_46.png`: pixel skull icon, engraved epitaph `Here lies Khor the Salt Taur / Slain by Worker Ant in Banana Grove (Surface)`, provenance line, zero clipping).
  - Pass B Stratum `-1` lighting + prop inspect verified live (`step_109_shot_1_stratum-passb.png`: `Iron Brazier (lit; keeps the dark back)` cleanly inside `[data-testid="tob-inspect-card"]`, radial 5-tile darkness falloff + dashed stealth ring, `[data-sky-widget="1"]` `SHADOW 5t`).
  - `Salt Taur` 15-limb paper-doll + CRT crispness + `Shift+Tab` toggle (`step_14_shot_1_paper-doll.png`), Quests embedded regional map (`step_18_shot_1_quest-map.png`), Chronicle `11×7` descent snapshot beside Sultan History (`step_118_shot_1_chronicle-snap.png`), True Kin `Praetorian` Cybernetics Overlay above the fold (`step_139_shot_1_truekin-chrome-fixed.png`), and Chargen `6 Location` / `7 Summary` dioramas + full Build Sheet above `800px` (`step_149_shot_1_chargen-loc-clean.png`, `step_151_shot_1_chargen-sum-clean.png`).

## Pass B — Terminal Unity, Readable Lighting & Lived-In Props

Pass B of the Qud UI alignment landed with full Producer → Consumer → Persister → Renderer wiring, `npm run tob:gate` **42/42** green (`Wiring: 0 new, 0 out of date, 0 known gaps, 34 known and fine`), `check-tob-invariance.ts` **3,792/3,792**, `check-tob-passb.ts` **36/36**, `check-tob-foul-air.ts` green, the 168-run honest bench **158/168 complete, 10 died, 0 `STUCK`**, and the 4-point Chromium eye test on `Salt Taur` (`http://localhost:3000/`, **0 console errors**). Rule zero kept: `TobHud.tsx` live stats, `BITS`/`GLIM`, minimap, and Nearby Objects radar untouched.

### What landed

- **`src/utils/tob/tobModalIcons.ts`** (pure, LF, zero RNG): 17 `ModalIconId` pixel-calligraphy grids (`skull`, `decapitation`, `fire`, `acid`, `poison`, `bleed`, `thirst`, `psychic`, `blast`, `laser`, `spores`, `tombstone`, `pylon`, `nook`, `verdict`, `campfire`, `trophy`) with `#05080c` contrast halo. Rendered via `<ModalPixelIcon />` in Campfire (`campfire`), Nook (`nook`), Pylon (`pylon`), Verdict (`verdict`), Victory (`trophy`), `TobGameOverWindow` death cards, and `TobInspectCard` tombstones.
- **`src/utils/tob/tobProps.ts`** (pure, LF, zero RNG): 5 `RoomPropFeature` types (`chair`, `brazier`, `altar`, `curio_harp`, `tombstone`) with exhaustive `ROOM_PROP_RULES`, `ACID_MELT_FURNITURE`, `DeathKind` / `DEATH_KIND_ICON`, `DeathProvenance`, `RecentDeathRecord`, `inferDeathKind`, `formatDeathEpitaph`, and hash-only `buildTombstoneEpitaph` / `pickRoomPropFeature`.
- **Engine consumers & persistence:**
  - `tobAnimate.ts` exhaustive `FEATURE_ANIMATION` rows for all 5 props (Spray-a-Brain wakes cleanly); `tobFire.ts` burns `chair` and `curio_harp` (`fuelTurns: 6`).
  - `tobStealth.ts` exports `SLEEP_WINDOW_START = 21`, `SLEEP_WINDOW_END = 5`; `getPilgrimDetectionRadius(state)` (`engine/stealth.ts`, re-exported via `tobEngine.ts`) exposes exact 5 dark vs. 9 lit stealth ring radius; `isPlayerLit` (`engine/stats.ts`) counts `brazier`.
  - `damageFurnitureTile` (`engine/walls.ts`) wired through `damageWallTile`, forced melee attack (`actions.ts`), acid puddles (`chemistry.ts`), and acid/thermal grenades (`grenades.ts`).
  - `settleRoomProps(state)` (`engine/towns.ts`) runs hash-only inside `settleOnArrival`, guarded by `furnishedPropZones`, skipping legacy `40×25` maps, Sump strata, and active hazard/gas/fire/steam/normality/force-wall tiles, enforcing the single-open-run ring test and non-adjacency to doors/stairs/shrines.
  - Real death provenance: `killPlayer(state, cause, meta?)` (`domination.ts`) records `state.deathProvenance` across all callsites (`bosses.ts`, `chemistry.ts`, `combat.ts`, `creatures.ts`, `grenades.ts`, `liquids.ts`, `missiles.ts`, `scheduler.ts`, `stealth.ts`, `sump.ts`, `tinkering.ts`); `handleEnemyDeath` appends fallen followers/legendaries/bosses to `state.recentDeaths` (capped at 12). Initialized/cleared in `newGame.ts`, `precog.ts`, and `saves.ts`.
  - Labels/epitaphs/lore in `look.ts`, `tobLore.ts`, and 5 bespoke stamps in `FURNITURE_SPRITES` (`tobLocalTiles.ts`).
- **UI:**
  - `tobPlayfield.ts`: Batch 6 radial darkness falloff gradient + dashed stealth-boundary ring at exact `getPilgrimDetectionRadius(game).radius`.
  - `TobHud.tsx`: compact `TobSkyWidget` (`data-sky-widget="1"`) above Live Zone Minimap showing sun/moon orb, shaded `21:00–05:00` sleep window, and `DAY 9t` / `SHADOW 5t` / `TOWNS ASLEEP`. Minimap, Nearby, and Message Log untouched.
  - `TobMenuWindows.tsx` & `CavernsOfTobScreen.tsx`: `tob_terminal_crt` toggle (`[data-toggle-crt="1"]`, default ON) and `pointer-events-none` scanline + vignette overlay (`[data-terminal-crt="1|0"]`).
  - `TobEndingWindows.tsx`: engraved provenance death card (`data-death-card="1"`, `data-death-kind`) and modal pixel icons.
  - `TobInspectCard.tsx`: `[data-tombstone-epitaph="1"]` epitaph readout with `<ModalPixelIcon id="tombstone" size={28} />`.
- **Mid-pass catches:**
  - `settleRoomProps` initially placed props on active gas tiles when `ventBreach` ran before `settleOnArrival` (caught by `check-tob-foul-air.ts`); fixed by excluding `gasTurns`, `fireTurns`, `steamTurns`, `normalityTurns`, and `forceWallTurns > 0`.
  - `grenades.ts` only called `damageWallTile` on `wall`/`vault_door` (caught by `check-tob-passb.ts`); fixed to melt `ACID_MELT_FURNITURE` on acid blasts and damage room props on thermal blasts.
- **Gates (`scripts/check-tob-passb.ts`, `scripts/check-tob-wiring.ts`):**
  - Added wiring Checks 7 (`DeathKind` → valid `ModalIconId` + rectangular grids) and 8 (`RoomPropFeature` in `tobAnimate.ts`, `FURNITURE_SPRITES`, `look.ts`, `tobLore.ts`).
  - `check-tob-passb.ts` **36/36** zero-staging checks green (hygiene, registry exhaustiveness, `settleOnArrival` placement & idempotence, `40×25` exclusion, ring/door invariant, brazier 5→9t lighting, bump interactions, smash persistence, acid melts chair / spares altar, Spray-a-Brain wakes, real `fireBy` provenance, `recentDeaths`, save/load, Precognition rollback).
- **168-run honest bench (`BENCH-1..24` × 7 builds):** **158/168 complete, 10 died, 0 `STUCK`** (`default` 24/24, `salt_taur` 24/24, `gunwing` 24/24, `mind_scribe` 19/24, `praetorian` 24/24, `artifex` 19/24, `apostle_static` 24/24).
- **4-point Chromium eye test (`Salt Taur`, `http://localhost:3000/`, 0 console errors):**
  - CRT toggle (`[data-terminal-crt="1"]` ↔ `"0"` via `[data-toggle-crt="1"]`): inline sprites & small HUD numerals stay crisp under scanlines (`step_14_shot_1.png`).
  - Campfire modal `<svg data-modal-icon="campfire">` renders sharp with `#05080c` halo (`step_18_media_0.png`).
  - `Shard-Gate Hold — Stratum -1` live playfield: radial 5-tile darkness falloff + dashed stealth ring, `[data-sky-widget="1"]` (`DAY 9t` / `SHADOW 5t` + `21:00–05:00` sleep-window bands) above minimap/Nearby/Log, bespoke `Carved Chair` distinct from floor/rubble (`step_86_shot_1.png`).
  - Look (`L`) on `Carved Chair` at `(53, 9)`: clean `[data-testid="tob-inspect-card"]` with zero clipping (`step_117_shot_1.png`). Tombstone epitaph card and `TobGameOverWindow` death provenance card covered by `check-tob-passb.ts` (36/36).

## Pass A — Inventory QoL & Inline Pixel Sprites

Pass A of the Qud UI alignment landed with full Producer → Consumer → Persister → Renderer wiring, `npm run tob:gate` **41/41** green (`Wiring: 0 new, 0 out of date, 0 known gaps, 34 known and fine`), `check-tob-invariance.ts` **3,792/3,792**, and live Chromium verification on `Salt-Taur` (non-humanoid 15-slot body plan) with **0 console errors**. Rule zero kept: `TobHud.tsx` live stats, `BITS`/`GLIM`, minimap, and Nearby Objects radar untouched.

### What landed

- **`src/utils/tob/tobItemMeta.ts`** (pure, LF, zero RNG): `ITEM_NOTE_MAX_LEN = 80`, `sanitizeItemNote`, `getItemDisplayLabel`, `getLockedItemRefusal`, `isItemProtectedFromBulk`, `comparePackItems` (pins `important` items first), and `stripItemQoLFlags`.
- **`src/utils/tob/tobItemSprites.ts`** (pure, LF, zero RNG): single shared 33-key `ItemSpriteKey` / `ITEM_SPRITE_GRIDS` registry (`resolveItemSpriteKey` returns `null` for unknown kinds, no silent `'relic'` default), `buildItemSpriteRects` with `#05080c` contrast halo. `tobLocalTiles.ts` re-exports `GROUND_ITEM_SPRITES` and delegates `resolveGroundItemSpriteKey` to it; `scripts/sprites/sheets.ts` exercises all 33 keys.
- **Engine consumers (`TobItem.locked?`, `important?`, `note?` in `model.ts`):**
  - Producers (0 turn cost, 0 RNG, work on pack and equipped items): `performToggleItemLock`, `performToggleItemImportant`, `performSetItemNote` (`engine/itemUse.ts`, re-exported via `tobEngine.ts`).
  - `locked` enforced in engine: `performDropItem` (`actions.ts`), `quoteBarterTrade`/`performBarterTrade` (`trade.ts`), `performDisassembleItem`/`isScrapJunk`/`getReverseEngineerBar`/`performReverseEngineerItem`/`performScrapAllJunk` (`tinkering.ts`), `performThrowItem` (`corpses.ts`), `performThrowGrenade` (`grenades.ts`), `isGolemArmament`/`getGolemCoreTier`/`getGolemStores`/`performAssembleGolem` (`tobGolem.ts`, `golem.ts`), `getStolenGoodsOffer`/`performFenceStolenGoods`/`performSellToFence` (`contracts.ts`).
  - `important` pins in pack/satchel sorting (`comparePackItems`) and spares from `Scrap Junk` and bulk fencing.
  - `note` appears on ground Look (`describeTile` in `look.ts`) and is normalized on load (`saves.ts`); all 3 fields round-trip backward-compatibly in `saves.ts` and revert exactly with `rngState` under Precognition (`precog.ts`).
  - Explicit flag stripping via `stripItemQoLFlags` in `cloneItemDeep` (`tobChrono.ts` — Polygel/Cloning/Fugue) and merchant barter transfer (`trade.ts`).
- **UI (`<ItemSprite />` in `tobScreenShared.tsx`, `TobInventoryTab.tsx`, `TobTradeWindow.tsx`, `TobInspectCard.tsx`, `CavernsOfTobScreen.tsx`):**
  - Inline pixel SVG sprites replace ASCII `it.glyph` in pack rows, body rows, quick-swap popup, centered item popup (zoomed 44px preview), Look detail, Trade panes, and ground item Look cards.
  - Popup actions `[H]` Mark important, `[K]` Lock, `[A]` Add/edit note (inline editor `invPopupMode === 'note'`); `LOCK` / `★` / italic note badges across pack, body, brief, Trade satchel (`disabled` when locked), and Inspect card.
- **Gates (`scripts/check-tob-item-qol.ts`, `scripts/check-tob-wiring.ts`):**
  - New zero-staging suite `check-tob-item-qol.ts` exercises real `salt_taur` + `fugitive` runs, real overworld exit/re-entry (`settleOnArrival`), real merchant/fence/Golem/Polygel consumers, save/load, and Precognition rollback.
  - `check-tob-wiring.ts` now audits 100% `ITEM_TEMPLATES` sprite coverage, zero dead sprite keys, and `TileFeature` presence in `tobAnimate.ts` and `tobLocalTiles.ts`. Removed now-covered `untested performReverseEngineerItem` from `scripts/tob-wiring-known.txt`.
- **Minor notes (out of Pass A scope):** `Folded Carbide Battleaxe` and `Fullerite Battleaxe` lack `weaponClass: 'axe'` in `itemTemplates.ts`, so they display the sword sprite instead of the axe sprite (left untouched to avoid shifting combat weapon-skill classification). Chromium verification ran live on `Salt-Taur` (`Alt+Shift+Q`, 0 console errors); Fugitive origin is locked in the clean browser profile and was verified in `check-tob-item-qol.ts`.

## Landmarks spread out

- The Spire, the Rust Wells and Golgotha stood at fixed coordinates from the forty-column world: the Spire was 3.6 tiles from Spindle Bazaar in every run and the far shore held nothing. `spreadLandmarks` (`engine/worldgen.ts`) now sets them by seed hash over all fifty columns. The Spire keeps to the northeast mountains, 9 tiles from any town where there is room (never under 7.5); the other two keep 7.5 from every town, tomb and landmark (never under 7); the old hamlet keeps 6 (was 4.5).
- New worlds only. A save keeps its landmarks where they were. The run's RNG is untouched: every start zone rolls as before.
- `tob-invariance-baseline.txt` was rewritten on purpose: only the tiles the landmarks and hamlets left or took, and the overworld hashes, moved.
- Guarded by `check-tob-far-shore.ts` (60 seeds). Seen on the map in the browser.
- 168-run honest bench (`BENCH-1..24`, 7 builds): **160/168 complete** (155 before), 8 died, 0 `STUCK`. Finished runs take 17,050 turns on average (14,170 before): the roads are longer. The one thirst death (`BENCH-16` `gunwing`) is the same on the old map, on the same turn.
- Not done: a larger world map. It would need a scrolling overworld view, since fifty columns fill the screen at a readable tile size.

## Codex turn-ins & debt sweep

Verified in a live browser (`http://localhost:3000/`, Stratum `-1`: `Burned Relay Fuse` inline brief bar wraps cleanly with zero `2× Tie..` clipping, action popup drops `line-clamp-3`, read `Data-Slate: Saboth Breaker of Spindles` and verified `Studied · Paper value with Thal` badge on `L Look`, **0 console errors**).

- **Codex turn-ins (`isBook` → `Relic-Assayer Thal` in `engine/hoard.ts`, `engine/itemUse.ts`, `tobHoard.ts`):**
  - Unread codex (`!bookRead`): `+45 dr`, `+60 XP`, `+15 Water Guild` (capped at `CODEX_REP_CAP = 4`, max `+60` standing/run); **transcribes Sultan deeds, historic site reveals, and Act III lease margins via shared `transcribeCodexKnowledge` before removing the book**, so archiving never strands clues.
  - Studied codex (`bookRead`): flat `+12 dr` paper fee only (`0 XP`, `0 rep` — zero double-dip after the `+30 XP` read).
  - Reuses hoard guardrails: skips `stolenFrom`, `questId`, and unidentified books; refuses muted/shunned/Risen Thal; consumes strictly (never enters Thal's pocket); suppresses rotating contracts when active.
  - `TobTalkCard` merges curio + codex turn-ins into a single `Archive curios & codices (N)` row when both are held, keeping Thal strictly `<= 6` choices.
  - `TobInventoryTab` shows `Unread codex · Archive with Relic-Assayer Thal` / `Studied · Paper value with Thal` badges.
- **Debt sweep:**
  - Removed `salt` from `FIREPROOF` (`tobFire.ts`) and `ACIDPROOF` (`tobCollisions.ts`) and added `prism`: `Salt-Cured Leather`, `Salt-Hide Duster`, `Quilted Salt-Jack`, `Salt-Crust Waders`, `Cured Brine Salt`, and `Mnemon-Salt Inhaler` now burn and dissolve normally, while `Alkalisalt Prism` still survives both.
  - Fixed `TobInventoryTab` inline brief bar (`min-h-[54px] max-h-[68px]`, `line-clamp-2` instead of `truncate`) and dropped `line-clamp-3` from the scrollable action popup description.
  - Already clean on `main`: `dist/index.html` LF-only via `plainLineEndings()` in `vite.config.ts`, `Varies by fork` footer in `TobJournalTab`, and Tally-00 / Golem / Cistern-Mind hold-fire.
- **Browser & bot coverage:** Thal's actual `Archive codices` / combined `Archive curios & codices` talk-card handover was verified by `check-tob-codex.ts` rather than walked in the browser; `codex_turned` was `0` in the 168-run bench because the Pilgrim bot does not detour to Spindle Bazaar specifically for books.
- **Gate & 168-run honest bench (`BENCH-1..24`, 7 builds):**
  - `npm run tob:gate`: **40/40 passed** (`Wiring: 0 new, 0 out of date, 0 known gaps, 35 known and fine`; `check-tob-invariance.ts` `3,792/3,792`; `check-tob-codex.ts`, `check-tob-quirks.ts`, `check-tob-phase23.ts` all passed; `supabaseClient-D9_51dGR.js` = `218,842` bytes).
  - Honest bench: **155/168 complete**, **13 died**, **0 `STUCK`**, **0 errors** (`hoard_turned` 7/168, `codex_turned` 0/168).

## Junk worth hoarding & expanded items

Verified in a live browser (`http://localhost:3000/`, Stratum `-1` beneath Oakhaven Cistern: looted `Burned Relay Fuse` from an abandoned Scavenger Pack, inspected `Scrap: +3 bits, 2× Tier-B` badge + `X Scrap (+3 bits, 2B)` action, clicked `Scrap Junk (2)` → `Bits 5 [A0 B3 C0 D0]`, **0 console errors**).

- **Roster (22 items in `tobHoard.ts`, zero `ITEM_TEMPLATES` changes, zero `"salt"` substring traps):**
  - **6 Salvage Oddments** (`salvageOddment: true`, NEVER stocked on merchant shelves): `Burned Relay Fuse` (-1+), `Cracked Lens-Housing` (-2+), `Seized Servo-Spindle` (-2+), `Sump Capacitor Coil` (-3+, `capacitorCharge: 4`, spared by bulk `Scrap Junk`), `Crysteel Shaving Vial` (-4+), `Eater Logic-Wafer` (-4+).
  - **6 Collector Curios** (`curioPatron`, NO `questId`, destructible by fire/acid, spared by bulk `Scrap Junk`): `Copper-Braided Marsh Spindle` / `Chitinous Song-Reed` (`sefa`), `Brine-Etched Cistern Tally` (`basha`), `Pre-Collapse Surveying Plumb` (`yael`), `Vitrified Automaton Eye` (`lin4`), `Wax-Sealed Ledger Shard` (`thal`).
  - **3 Floating Curios** (`slot: 'floating'`): `Floating Glow-Sphere` (-1+, `lightSource: true`, warns 5→9 dark spot range), `Magnetized Gyro-Pebble` (-2+, `+2 DV`), `Resonance Chime-Orb` (-3+, `+1 MA, +1 FOV` — never eclipses `Anti-Lock Prism`).
  - **4 Active Field Gadgets:** `Phase-Silt Censer` (3×3 clears gas + Sump rust mist, keeps Steam), `Clockwork Songbird` (`solar`, radius-10 `makeNoise`, blocked by walls/doors, skips waiting feuds), `Silt-Anchor Piton` (8t braced + `+2 AV` + teleport-immune, breaks on step/stairs/exit), `Brass Sounding Rod` (`chem`, reveals stairs/vaults/sealed containers on active stratum only).
  - **3 Utility Wearables** (all `!isRustProne`): `Assayer’s Loupe` (`face`, `+1 INT`, `+3` Examine), `Tinker’s Magnet-Cuff` (`arm`, `+1` Bit on found scrap, capped at `+1`, `+0` on `craftedByPlayer`), `Silt-Hide Waders` (`feet`, `1 AV / 1 DV`, `worn / feet.length` floor-acid rust shield & scaled burn).
- **Placement & invariants (`engine/hoard.ts`):** `settleHoardItems` runs hash-only via `feudRoll` in `settleOnArrival`, strictly out of sight (`state.visible[i] !== 1`), skipping legacy 40×25 maps and Turn-1 Oakhaven Cistern. `performDisassembleItem` and `performScrapAllJunk` share `computeActorDisassembleYield`. `getCurioTurnIn` caps standing at `CURIO_REP_CAP_PER_BUYER` (2 per buyer, drams-only after), respects `isEvicted` on `lin4`, skips `stolenFrom`, consumes strictly (never enters NPC pockets), and suppresses rotating contracts so `TobTalkCard` stays `<= 6` choices. `CavernsOfTobScreen.tsx` blocks equipping floating items while the Fugitive's bound shard occupies the slot. `tobEffectRows.ts` shows `ANCHORED` while piton-anchored.
- **Browser & minor notes:** only `Burned Relay Fuse` (loot, badge, Look modal, bulk scrap) was clicked through in the browser; collector turn-ins, floating gear, gadgets, and wearables were verified by `check-tob-hoard.ts` and Pilgrim bots. On the Equipment/Pack single-line inline preview before opening `L Look`, long oddment descriptions truncate slightly at the right edge (`2× Tie..`).
- **Gate & 168-run honest bench (`BENCH-1..24`, 7 builds):**
  - `npm run tob:gate`: **39/39 passed** (`Wiring: 0 new, 0 out of date, 0 known gaps, 35 known and fine`; `check-tob-invariance.ts` `3,792/3,792`; `check-tob-foul-air.ts` `69/69`; `check-tob-hoard.ts` `27/27`; `tsc` + `vite build` clean; `supabaseClient-D9_51dGR.js` = `218,842` bytes).
  - Honest bench: **155/168 complete** (exact match to 155/168 baseline: `default` 23/24, `salt_taur` 24/24, `gunwing` 23/24, `mind_scribe` 20/24, `praetorian` 19/24, `artifex` 23/24, `apostle_static` 23/24), **13 died**, **0 `STUCK`**, **0 errors**. Encountered: `hoard_odd` **168/168** (2,470 total), `hoard_curio` **168/168** (908 total), `hoard_gear` **158/168** (442 total), `hoard_turned` **7/168** (25 total, all `gunwing`).

## Authored side quests

Clicked through end to end in a live browser (`http://localhost:3000/`, Oakhaven Cistern, `Sefa the Basket-Weaver` → accepted *The Quiet Loom* → verified `Varies by fork` in Quests tab → walked to Fungal Marshes `[27, 11]`, descended to Stratum `-1`, looted `Live Relay Core` from `Rusted Locker`, returned to Sefa's turn-in card `[2] Leave the loom rooted for Sefa · +75 Spore Hive, +30 Guild, Reed Mantle`, **0 console errors**).

- **Roster & staggered depths (`tobSideQuests.ts`, `engine/sideQuests.ts`):**
  - *The Quiet Loom* (Oakhaven: `Sefa the Basket-Weaver` ↔ `Tinker-Adept Yael`): `Fungal Marshes`, Stratum `-1` (locker, `Live Relay Core`).
  - *The Flat-Tone Cistern* (Salt-Well: `Well-Tender Basha` ↔ `Chrome-Broker Vex`): `Brine Reef`/`Salt Canyons`, Stratum `-2` (carried by `Cistern Siphoner`, `Stamped Siphon Valve`).
  - *Glass Eyes of the Spindle* (Spindle Bazaar: `Lens-Grinder Miri` ↔ `Physicker Lin-4`): `Vitrified Steppe`/`Kiln Ruins`, Stratum `-3` (urn, `Eater Optical Prisms`).
  - *The Unmarked Crossing* (Far Shore hamlet Mayor ↔ `Exarch Nima of Spindle`): Far Shore (`x >= LEGACY_OW_W`) surface cairn (`depth: 0`) + Stratum `-2` (chest, `Boundary Charter`); legacy pre-Far-Shore saves hide it cleanly.
- **Reward seams:** `Anti-Lock Prism` wears on `face` (`+2 MA`, `+ANTI_LOCK_EXTRA_TURNS` warning vs. Chrome Pyramid Swarm Racks — never collides with the Fugitive's bound `floating` shard); Lin-4's `+60` Eater Automata obeys `isEvicted(state)` (`<= EVICTED_ROBOT_CAP`); `Brine-Proof Canteen` (16-dram `waterskin`, `brineProof: true`) drinks brackish water clean and is NOT acid-safe; `Exile's Way-Compass` (`kind: 'relic'`) grants `+2` wayfinding passively from pack; Salt-Well free care (`isSaltWellFreeService`) zeroes purgation and rust-scour quotes; Far Shore free rest restores HP/thirst and refills water to at least 30 drams. All 7 unique rewards sit outside `ITEM_TEMPLATES` and pass `!isRustProne`.
- **Verb-collision & wiring discipline:** Turning in consumes the `questId` item strictly (never placed into the NPC's pocket) and locks `state.sideQuests[id].resolved`. Quest containers place as `kind: 'furniture'` with `liquid: null` using the `furnishHomes` single-open-run ring test so they never block 1-tile corridors or stairs (fixed `unmarked_crossing -> nima` bot stall). `check-tob-side-quests.ts` (67/67) exercises real arrival, real `performLift` no-kill stealth recovery, double-dip refusal, Spray-a-Brain on quest locker + Risen NPC, fire/acid/Polygel/Scrap Junk protection, mid-quest NPC death, Precognition revert, legacy save guard, and the Miri-as-fence `TobTalkCard` `<= 6` choice ceiling. `scripts/tob-pilgrim-bot.ts` now navigates doors for awake indoor NPCs (`Physicker Lin-4`).
- **Browser coverage:** *The Quiet Loom* (offer, Quests tab `Varies by fork` footer, locker pickup in Fungal Marshes `-1`, and Sefa's turn-in card) was played and verified in the live browser. *Glass Eyes*, *Flat-Tone Cistern*, and *Unmarked Crossing* turn-ins were verified by engine checks and Pilgrim bots rather than clicked in the browser.
- **Gate, playtest & 168-run honest bench (`BENCH-1..24`, 7 builds):**
  - `npm run tob:gate`: **38/38 passed** (`Wiring: 0 new, 0 out of date, 0 known gaps, 35 known and fine`; `check-tob-invariance.ts` `3,792/3,792`; `check-tob-engine-layout.ts` `10/10`; `tsc` + `vite build` clean; `supabaseClient-D9_51dGR.js` = `218,842` bytes).
  - `playtest-tob-side-quests.ts SIDEQUEST-1`: **8/8 ok**.
  - Honest bench: **155/168 complete** (`default` 23/24, `salt_taur` 24/24, `gunwing` 24/24, `mind_scribe` 19/24, `praetorian` 23/24, `artifex` 19/24, `apostle_static` 23/24), **13 died**, **0 `STUCK`**, **0 errors**; `glowcrust` in 32/168, `rooted` in 20/168.

## Wearable fungus

Not yet clicked through in a live browser.

- **Sources:** Spore Puffer spore-cloud attacks (`engine/creatures.ts`, `SPORE_PUFFER_GLOWCRUST_CHANCE = 0.25` with `WOUND_TOUGHNESS_FLOOR`), Fungal Marshes ambient spores (`engine/chemistry.ts`, `0.015`/tick), and Mycelial Stalker wounds (`tobFoulAir.ts` `WOUND_TAINT`, `0.3`). Respirators and `filter_lung` block all three.
- **Effect:** onset (`CONDITION_ONSET_TURNS = 120`) applies no AV/DV change and does not root early (`syncLegacyConditionFlags`). Once active, skin gives `+1 AV, -1 DV` and `Luminous Glowcrust` roots onto a hash-chosen eligible limb (`feudRoll` in `engine/body.ts`: `FUNGUS_AV = +2`, `FUNGUS_DV = -1`, `lightSource`, `isFungus`, refusing `floating`, `missile`, `bound`, and already-fungal slots). Rooted fungus grants `+FUNGUS_HIVE_REP` (`+150`) Spore Hive effective standing in `buildEffectiveFactionRep` (`tobHistory.ts`), calming unprovoked Spore Hive creatures.
- **Screen:** `tobEffectRows.ts` (onset says `"Nothing yet"`, active names the limb + Hive standing), `TobInventoryTab.tsx` (`ROOTED` badge), `CavernsOfTobScreen.tsx` (`openSwap` blocked, popup `Swap`/`Unequip` show refusal bar), `TobReputationTab.tsx` (shows effective standing alongside base when bent), and Look card `BEWARE` lines.
- **Way out & saves:** Corpus Draught, `Purified Mycelial Broth` (`spore_cap`), or a water-priest's purge clears both condition and rooted limb item (and drops the Hive standing bonus). Round-trips cleanly across `serializeTobPayload` → `hydrateTobPayload`.
- **Gate & 168-run honest bench (`BENCH-1..24`, 7 builds):** `npm run tob:gate` **37/37** (`Wiring: 0 new, 0 out of date, 0 known gaps, 35 known and fine`; `check-tob-invariance.ts` `3792/3792`). Honest bench: **144/168** finished (vs. `146/168` baseline on seeds 1–24), **24 died**, **0 `STUCK`**; caught `glowcrust` in **35/168** runs (`30/35` finished), `rooted` in **25/168** runs (`22/25` finished).

## The ten gaps, closed

`scripts/tob-wiring-known.txt` holds no GAP lines any more. Words and numbers: `src/utils/tob/tobFoulAir.ts` (pure). Rules: `engine/foulAir.ts`. Guard: `scripts/check-tob-foul-air.ts`, which gets everything the way a pilgrim does and stages nothing by hand; the vents are in `check-tob-act3-sump.ts`.

| Was unfinished | Now |
| --- | --- |
| Salt-Palsy | Wounds from Saltback Zealots, Zealot Acolytes and Brine Crabs; now and then, raw brackish water |
| Ash-Lung | Wounds from Kiln Penitents, Tile-Sweepers and Salvage Automata; now and then, standing beside something as it burns out. A respirator stops both |
| Marrow drain | Wounds from Rib Crawlers (AGI), Ossuary Hounds (STR) and Strata Amalgams (TOU), 1 at a time, at most `WOUND_DRAIN_MAX` an attribute |
| Sleep gas | One sealed vault in three breathes it out when its door breaks |
| Poison gas | A Spore Puffer's sac bursts when it dies |
| Flammable gas | Firedamp, behind one stone wall in eight from stratum -2 down. Any flame lights the whole cloud |
| Burrowing claws | A 3-point mutation, `burrowing_claws`: digs salt and stone, and is the weapon of an empty hand. `TobActor.burrower` is gone |
| Reprogrammable Recoiler | One for sale in a run (`stockRecoiler`: the Spindle Bazaar or the Salt Well, 120 drams). A jump now burns 2 Energy Cells or charge |
| Vent countdown | On the Look card, over a heat vent and its four neighbours |
| Bricked gear, mixed vessels | Removed: nothing ever set them |

- The Look card names each gas and says what it does, each has its own colour on the map, and a carrier's card has a BEWARE line. Auto-explore stops at bad air and says for how long. Companions walk out of it.
- **Every creature was drawn as the pilgrim** in every build since Step 3A (`1cb0dfe9`), the live site included: 3A gave creatures a `genotype`, and `isPilgrimActor` took anyone with one for a pilgrim. Every check was green, because none looked at a creature built by the game. `check-tob-anatomy.ts` does now.
- **Bots:** 336 honest runs a side (7 builds, seeds 1-48). Finished: 310 before, 294 now. None `STUCK`; one new-build run died of thirst (`BENCH-5` `artifex`: set out on a long walk with too little water). By seeds 1-24, 153 then 146; by 25-48, 157 then 148. 38 runs were lost that used to finish and 22 won that used not to, so the game is probably a little harder now. `mind_scribe` paid most (38 to 30 of 48). Which of the new things costs it was not isolated. Caught, in 336 runs: sleep gas in 249, poison gas in 65, marrow drain in 32, Ash-Lung in 15, Salt-Palsy in 6; 40 of the 49 runs with an ailment finished.
- **How rare is too rare:** with the first odds not one of 168 runs caught either disease, and every check was green. Pilgrims end tough (Toughness 22-29 cut the odds to a quarter) and shoot most carriers before they arrive. So Toughness can only halve a wound's odds (`WOUND_TOUGHNESS_FLOOR`), and two creatures that do reach people carry something. Count who really wounds a pilgrim before you pick a carrier.
- Bots: `breakBounce` hunted only within 8 tiles while a lamp shows foes further off, so one rocked back and forth for 7,000 turns and "died of thirst"; it looks 14 out now. They also keep water back when they pay for a cure. A thirst death in the bench is worth a trace: it is often a bot that is stuck.
- **Playtests:** routes, odd routes, Act III (both starts), Golem, companion and contracts: none `STUCK` that was the game's fault. Two rules in `playtest-tob-companion.ts` cried wolf on new seeds and were corrected; it now finishes all six scenarios on `TALLY-2`, `-3` and `-4`. Some fixed seeds end in an honest death now, before their point is reached, so play another: `TALLY-1` (a mantis at -6), `ODD-1` for `beeline` and `oathbreaker` (the Cherub; `ODD-2` to `-4` finish) and for `part-swallowed` (three foes at -7; `ODD-2` and `ODD-3` finish).
- A trader can fall asleep in the only doorway of a house and shut in whoever sleeps behind them until morning. Nobody is locked out for good, so it was left alone.
- **Not played by any bot:** Burrowing Claws and the recoiler (checks, and by hand in the browser). Firedamp too: bots hardly dig stone.

## Afflictions tab, slower digging, Rapid Advancement on Qud's timing

- **Afflictions tab** (`TobAfflictionsTab.tsx`, `tobEffectRows.ts`, `scripts/check-tob-afflictions.ts`): what each effect does, how long it lasts and what cures it. Every chip, `+N` and the ribbon's HUNGRY/FAMISHED/COLD/THIRST open it at their own row. Chips and tab share one list.
- **Digging** (`engine/walls.ts`, `scripts/check-tob-digging.ts`): a plain pickaxe takes 5 blows on salt and 8 on stone, 6 on stone at Strength 20. Whole chrome needs Strength 20 (12 blows), the Harmonic Salt-Pick (twice as fast), or cracking first. Every blow makes `DIG_NOISE` (12 steps) and sets hostiles hunting.
- **Rapid Advancement**: levels 5, 15, 25 and so on; +3 ranks apart from the five points can buy; surged ranks work up to half the level plus one. Old saves count physical ranks past five as surged. Phasing's rest grew past rank 9 so it cannot be endless.
- **Bots:** 56 honest runs (7 builds, 8 seeds) finished 50 before and 50 after; none stuck.
- **The invariance baseline was rewritten** for item descriptions only (the Mining Pickaxe, and three tonics that now brace against stuns). No map, creature, roll or RNG state moved.
- **Glotrot** no longer shuts out the one who can cure it: bumping a water-priest (`isWaterPriest`) opens their card with treatment only (`MUTE_CHOICES`); everyone else still turns a mute pilgrim away.
- **Stuns and freezing** (`engine/held.ts`, `scripts/check-tob-held.ts`) now cost the pilgrim the turns they name, then `HOLD_GUARD_TURNS` (5) in which neither can land (BRACED on the top bar). Cortex Grounding, the Normality Phial and a lucid Mycelium Extract give the same bracing beforehand. Creatures are unchanged. Sleep gas was released by nothing then; vaults do now. 168 honest runs (7 builds, 24 seeds) finished 149 before and 149 after; nearly every hold was Witchwood chewed mid-fight.
- **Peddlers underground could seal the way for good** (about 1 stratum in 1,500; two of 168 honest runs, `BENCH-13` `salt_taur` and `BENCH-20` `mind_scribe`): they never move, and `canStepPast` refused every merchant. Now only traders in a town refuse; a mute pilgrim can step past too; and a new peddler is never set down on a stair (`clearOfStairs`, no RNG, not on 40x25 maps).
- **Done:** exotic cooking. Ingredients come from butchering (hearts, resin, spore-caps), marsh glow-caps and sealed vaults on stratum -3 and deeper (nectar, at most three a run). Dishes must be learned: bought from provisioners (40 drams), apothecaries (60) or Relic-Assayer Thal (120), taught by a water-sib, or, for nectar only, read off the Stained Kitchen Leaf on the first stratum -4 or deeper. `scripts/check-tob-cooking.ts` guards it.
- **The bots cook** (`scripts/tob-bot-kitchen.ts`: butchers, sells spare arms to pay for recipes, breaks into vaults, cooks when a dish would help). Off with `PILGRIM_WITHOUT=cooking`; `=vaults` for the vaults alone. 168 honest runs (7 builds, 24 seeds), none stuck: 153 finished cooking, 151 not cooking. That is within luck, so cooking is not yet a reason to win or lose.
  - Heart-Stew earns its 40 drams: bought in 147 runs, eaten 235 times in 99.
  - The Broth hardly does: bought in 165 runs, needed in 7. Spore-caps are common (7 or 8 a run), disease is not.
  - Nectar: a drop in 111 runs, the leaf read in 78, both in time to cook in 50. The bot takes the first way down, so it misses more floor than a person would.
  - The bot smashes open about 7 vaults a run; leaving them alone changed nothing (153 of 168 either way, measured just before the last bot fix).
  - Only 20 runs bought the Glaze, and 9 cooked it, so its price and strength are still not really tested.
- **Half-wired features** are caught by `scripts/check-tob-wiring.ts`, and what is still unfinished is listed in `scripts/tob-wiring-known.txt`. `npm run tob:gate` runs everything; `deploy.sh` runs it first and stops on a failure. See "Definition of Done" in `CLAUDE.md`.
- **Lists light up on `onMouseMove`, never `onMouseEnter`**, which also fires when a list opens under a resting mouse (Enter then dropped the item).

## Tally-00, writs, the Golem and the quiet ending

The four decisions left open below were made by the user and are built, with screens.

- **The errands happen in the world.** Tally-00 stands at the Rust Wells. The Calibration is taken at any shrine or console once it is within 3 tiles and nothing hostile is in sight. Reckoner-9 then waits on the first unvisited stratum -2 to -4, under a truce until blood is drawn. `reconciled`: hand over the reading (+50 machines), argue it (Ego, or Will for a telepath, once, +100) or show standing of 50 (+100). `grown`: refuse, and win with Tally-00 alive. `died`: refuse, and lose it for good. If something else kills the Auditor, another is sent.
- **Standing.** Tally-00 asks for 0. Writs of Standing are +60, one per faction: two at most under shrines, one in the first Sultan's relic, one on a single stall in the world.
- **Fugitives** get a direct bypass: Tally-00 is off the ledger too. The quiet ending is open to them; `amend` strikes their number and lifts the machines to 0.
- **The Golem** is raised at the Pylon (its prompt, `[G]`) once the Pylon can hear the pilgrim, or after its question is answered. Frame, 4 drams of a liquid, a weapon and a heart: 280 to 340 HP, AV 18 to 22. A Sultan's relic is a tier II heart, because every run arrives with three or four; tier III is a great body or a strong severed face.
- **Companions step off marked ground** (`engine/peril.ts`), the Sump's vents included. Some catalysts are heatproof or acidproof.
- **The Cistern-Mind** is spared by the whole band once the ward is taught, until marked or struck. Tally-00 says one line at the sanctum's door.

**Measured**

- The 72 and 125 blows on the old Golem were single melee swings that penetrated several times, not telegraphs or vents. AV did more for it than dodging. Honest `sump` 5 of 5 and `follow` 5 of 5 finish; the Golem itself survives 3 of 5 in each (0 of 3 before). Chrome Pyramids and the Spillway crowd are what still kill it.
- Standing earned with nothing staged (`playtest-tob-companion.ts earned`, six seeds): two reached 0, both helped by a relic's pull on the machines; three were still short, at -15, -90 and -125; one died. A writ is worth 60 of the 125; feuds pay 10 a kill, but the bands are about three strong and the machines often win before the pilgrim lands one.
- Honest `amend` with `mind_scribe`: 2 of 9 finish. Most die before the Pylon.

**Known and left alone:** `playtest-tob-contract-routes.ts` `deliver-opened` fails ("Stoppered Reed Pipe: not paid"), and did before this work. `playtest-tob-oddroutes.ts heist ODD-1` now dies where it used to finish; ODD-2 to 4 are unchanged.

## Steps 2 and 3A–7

All seven planned Qud-parity steps are implemented, gated, and deployed (source `1cb0dfe9`, build `b67a5c70`). All 29 `scripts/check-tob-*.ts` suites pass and `check-tob-invariance.ts` matches all 3,792/3,792 fingerprints.

### What landed

- **Step 3A — Anatomy & Symmetry** (`src/utils/tob/tobAnatomy.ts`, `scripts/check-tob-anatomy.ts` 12/12): `BodyPlanId`, `buildBodyPlanParts`, `inferBodyPlan`, `actorHasHands`, `inferSpeciesProfile`. Wired into `enemyTemplates.ts`, `population.ts`, `stats.ts` (Bearing now binds `actor.isPlayer`), `tobBuilds.ts` (`construct` uses `missile` mount for `Swarm Rack`), `companions.ts`, `corpses.ts`, and `saves.ts`.
- **Step 3B — The Body & Build Spikes** (`src/utils/tob/tobBody.ts`, `src/utils/tob/engine/body.ts`, `scripts/check-tob-body.ts` 19/19): unified `ActorCondition` list, wearable `Luminous Glowcrust` fungus (refuses `bound` shard slot), `salt_palsy` & `ash_lung` with odd cures, turn-derived soft hunger (`getHungerState`, `lastAteTurn`), `tonic_allergy` / `socially_repugnant` / `static_leak` defects, and mutant Rapid Advancement (`rapidAdvancePending`, `getRapidAdvanceChoices`, `performRapidAdvance` every 5 levels for `+3` physical mutation ranks).
- **Step 4 — Matter, Chemistry & Exotic Cooking** (`src/utils/tob/tobMatter.ts`, `scripts/check-tob-matter.ts` 15/15): gas clouds (`GasKind`), actor staining (`ActorStain`, guarded by `!tile.civicWater`), vessel mix guard (`checkVesselMixGuard`), sparse pool mixture compaction (`compactTileMixture`), wall burrowing (`performBurrowStep` in `walls.ts`), and exotic single-ingredient cooking (`performCookExoticMeal` in `cooking.ts`).
- **Step 5 — Mind, Precognition & Sandbox Powers** (`src/utils/tob/tobPrecog.ts`, `src/utils/tob/engine/precog.ts`, `scripts/check-tob-mind.ts` 19/19): `performStartPrecognition`, `performReturnToPrecogAnchor`, `performDismissPrecogVision` (exact `rngState` + `Uint8Array` FOV restore, no nesting, death-in-vision revert, save/checkpoint excluded); `burgeoning`, `teleport_other`, `metamorphosis`; Glimmer Hunter 15% `+1` permanent Ego; Merchant Domination allowed (`+2` MA bonus, `stolenFrom: 'merchants'` on forced drops, snap-back `tradeRefused` + `provoked` + `-25` Water Guild rep).
- **Step 6 — Wildcards & Faction Play** (`src/utils/tob/tobWildcards.ts`, `src/utils/tob/engine/wildcards.ts`, `scripts/check-tob-wildcards.ts` 12/12): persistent friction-curable `attrDrain` (cured by Physicker 60 drams or exotic `nectar_drop`/`beast_organ`), bounded Polygel & stripped-stock Cloning Draught (`tobChrono.ts`, `liquids.ts`), `performUseRepWrit`, and `performImprintRecoiler` / `performTriggerImprintedRecoiler`.
- **Step 2 — Tally-00 & Quiet Ending** (`src/utils/tob/tobCompanionArc.ts`, `src/utils/tob/engine/companionArc.ts`, `scripts/check-tob-companion-arc.ts` 18/18): Tally-00 decommissioned meter-clerk (`50+` `robots` rep, retreats outside loyalty climax, immune to beguiling/domination/cloning, 3 loyalty outcomes; `grown` teaches `taughtWardUnbind`), unmarked quiet ending `'amend'`/`'amended'` wired into `tobSump.ts`, `sump.ts`, `TobEndingWindows.tsx`, and `tobScreenShared.tsx`.
- **Step 7 — Pilotable Golem** (`src/utils/tob/tobGolem.ts`, `src/utils/tob/engine/golem.ts`, `scripts/check-tob-golem.ts` 14/14): `performAssembleGolem`, `performBoardGolem`, `performExitGolem`; `golemPilot: true` on `DominationLink` exempt from tether countdown and `recallMindBeforeLeaving`.

### Bot sweep baseline (at `b67a5c70`, before the retune)

- `playtest-tob-questline.ts QUESTLINE-8`: `complete` (T12893, L16).
- `playtest-tob-routes.ts all ROUTES-9`: all `complete`.
- `playtest-tob-act3.ts BENCH-1 honest` (plain & `fugitive`): all 7 plain + `usurp`/`void` `complete`.
- `playtest-tob-oddroutes.ts all ODD-1`: 9/10 `complete`; `sump-gently` died to 2 Albino Apes on Stratum -6 (`-222/221 HP`) and passed on `ODD-2`.
- `playtest-tob-contracts.ts CONTRACTS-1`: 14/15 `paid` (L9 fetch carrier baboon escaped).
- `playtest-tob-contract-routes.ts all CONTRACTS-8`: 7/8 `ok` (8/8 since the retune, as are CONTRACTS-9 and 10); `fetch-carried-beguile` stalled 6 tiles short of the beguiled Skeletal Thrall while trading shots with a baboon (`CONTRACTS-1..10`: 9/10 `ok`).

### Bots retuned for them, and what that turned up

**Read this first: part of what landed cannot be reached by a player yet.** Every verb now has its key, button or talk-card row, and since the ten gaps closed (first section) only the wearable fungus has no source.

- On screen: Rapid Advancement (Skills tab), exotic meals (campfire), burrowing (Ctrl + direction or Dig with a pickaxe; it steps into the gap), the imprinted recoiler (item popup), the marrow-drain cure (talk card), and hunger, condition and drain chips. `TobPrecogBar` floats over the playfield: never put it in the HUD's rows, which must keep their heights or the map is squashed.
- Nothing in the world causes wearable fungus: exposures set the plain `glowcrust` flag.

So the playtests call for these by name and label what they hand over ("staged: ...").

**New playtests** (each keeps a rule checked after every single action, through `BotOptions.watch`)

| Script | Scenarios | Result |
| --- | --- | --- |
| `playtest-tob-companion.ts [scenario\|all] [seed] [honest]` | `road` (Acts I and II with Tally-00), `died`, `reconciled`, `grown` (console, `amend`, then goes to look whether the card told the truth), `unbound` (the ward never closes in a real fight), `earned` (standing with nothing staged) | TALLY-1: all finish. Honest `road` (TALLY-1 to 5): 3 of 5 |
| `playtest-tob-golem.ts [scenario\|all] [seed] [honest]` (`GOLEM=frame,catalyst`) | `road` (in and out of the cockpit), `felled`, `sump` (the last act from the cockpit), `follow` (the last act with it at heel); all start at the Pylon | HATCH-1: all finish. Honest: see above |
| `playtest-tob-act3.ts ... preset=mind_scribe amend` | The quiet ending; only when named | Assisted: finishes. Honest: 1 of 5, all deaths in the Sump, much like `console` for that build (0 of 3) |
| `playtest-tob-oddroutes.ts` | `foreseen`, `heist`, `twins` added | ODD-1: all finish |

**The pilgrim** now spends Rapid Advancement, eats when hungry, has conditions and drain treated in town, looks ahead with Precognition before a grim fight and is wary after a foreseen death, and uses Teleport Other and Burgeoning. It does not burrow when stuck: that would hide soft-locks. Honest questline, seven builds by four seeds: **27/28** (was 23/28). With `PILGRIM_BUILD=0`: **10/28**, still meant to lose.

**Fixed in the game**

- Leaving a zone at the Golem's controls stranded the pilgrim for good. Their body now rides in `domination.cockpit`. Creatures could also claw it through the shut hatch and drag the pilot out.
- A death inside a vision lost the zone cache's charted maps and let the rest of the dead turn play out. Precognition and Metamorphosis can be ended by using them again; Metamorphosis had no way out, and lost gear worn on the borrowed limbs.
- A Cloning Draught twin carried copies of the Act II parts and wore copies of Sultans' relics (`isOneOfAKind`).
- Tally-00 never came back after a retreat, and its gear went with it. It returns at the first arrival 200 turns later. A death during the reckoning left the arc open.
- `amend` said the audit leaves, no Pyramid wakes and the water runs clean, and did none of it. It does now.
- A fresh run gets hungry. Hunger counts from the first turn lived, so `newGame.ts` and the invariance baseline are untouched.
- Town purgation now cures the new conditions.

## The main quest test: all three acts played by the bot

The user asked for the main quest to be tested from start to finish. **The bot has now played all three acts, on every ending, with no `STUCK`** (results below). What it cannot judge is still open: nobody has walked the quest in a browser, and the balance questions below are the user's.

**The acts**

| Act | From | To |
| --- | --- | --- |
| I | the errand, then the elder | three names from the tombs, reported; the Cherub broken in the Spindle Spire (stratum -5); word carried back |
| II | the elder's word | the regulator (Rust Wells -2), the Filter-Heart (Golgotha Pit -3), the Fourth Name, the Pylon's choice (Spindle Spire -6) |
| III | the Pylon (Weir, Flood, or a Fugitive's breach) | the Deep Sump, the Cistern-Mind, the verdict, and home into a fresh stratum |

**The tools**

- `scripts/playtest-tob-questline.ts [seed] [preset|default] [honest|assisted] [fugitive]` plays Acts I and II. `bench [runs] [preset] [fugitive]` plays honest runs and prints one line per seed.
- `scripts/playtest-tob-act3.ts [seed] [honest|assisted] [fugitive] [preset=id] [branch...]` plays Acts I and II once, then each Act III branch from that moment. `PILGRIM_SNAP=dir` keeps the moment at the Pylon, so later runs skip the first two acts; `PILGRIM_LOG=n` prints the last n log lines of a branch that fails.
- `scripts/playtest-tob-routes.ts all [seed]` plays Acts I and II out of order.
- Add `act1` to `playtest-tob-questline.ts` (single run or `bench`) to stop once Act I is closed. `runToPylon` is `runActOne` then `runActTwo`.
- `assisted` heals the bot before each action, so it tests only the quest logic. `honest` tests the balance too. A `STUCK` is a bug in the game or the bot; a `DIED` is a fight.

**Act I: result** (honest, seeds BENCH-1 to 12, seven builds, plain and Fugitive: 168 runs)

139 finish, 29 die, none `STUCK`.

| Build | Plain | Fugitive |
| --- | --- | --- |
| default | 11/12 | 12/12 |
| salt_taur | 11/12 | 12/12 |
| gunwing | 6/12 | 11/12 |
| mind_scribe | 4/12 | 6/12 |
| praetorian | 12/12 | 12/12 |
| artifex | 10/12 | 11/12 |
| apostle_static | 11/12 | 10/12 |

- **Fixed: the towns' grudge.** Every elder is Water Guild. Killing one legendary the Guild loves costs 100 standing; a Fugitive has about 75 after the errand, so every town turned hostile at once with no word why. The log and the journal (on the steps that need an elder) now say so and how long it lasts (`getTownGrudgeDays`, `describeTownGrudge`). The rule itself is unchanged. The bot now waits it out (`waitOutTownGrudge`) instead of killing the elder.
- Glimmer Assassins made 10 of the 29 deaths, 9 of them Mind Scribes, but that bot never used a power: see "What carries a run".
- Not looked at in the browser.

**All three acts: result** (honest, the same 168 runs at `d7fdbb46`; each run that reaches the Pylon then plays every ending open to it: seven plain, two Fugitive)

145 of 168 reach the Pylon; 23 die before it. Of the 645 endings played from there, 606 finish and 39 die. None `STUCK`, none over the four-minute cap.

| Build | Pylon, plain | Pylon, Fugitive | Endings, plain | Endings, Fugitive |
| --- | --- | --- | --- | --- |
| default | 10/12 | 12/12 | 68/70 | 22/24 |
| salt_taur | 12/12 | 12/12 | 84/84 | 24/24 |
| gunwing | 7/12 | 12/12 | 47/49 | 24/24 |
| mind_scribe | 7/12 | 7/12 | 46/49 | 14/14 |
| praetorian | 12/12 | 9/12 | 80/84 | 12/18 |
| artifex | 12/12 | 11/12 | 70/84 | 22/22 |
| apostle_static | 11/12 | 11/12 | 71/77 | 22/22 |

| Ending | Finish |
| --- | --- |
| ratify, shatter | 69/71 each |
| polite | 68/71 |
| governor | 70/71 |
| console | 58/71 |
| flood-ratify, flood-shatter | 66/71 each |
| usurp, void | 70/74 each |

- The endings of one run share its pilgrim, so they are not independent: one weak pilgrim can lose all seven.
- **Deaths before the Pylon (23):** 7 Glimmer Assassins, 5 Chrome Pyramid salvos, 11 others.
- **Deaths after it (39):** 25 the Cistern-Mind, 10 the Flood's brood and its mother, 4 a Chrome Pyramid on the Thermal Manifold.
- **Fixed in the game: Blinking Tic** could throw the pilgrim through rock into a sealed pocket (about one stratum in nine has one), with no way out without a pickaxe. It keeps to ground they could walk to (`getTicGround`).
- **Fixed in the game: hunters** more than 6 steps off froze behind a single pillar or chest (`findDetourStep`).
- **Fixed in the bot:** it missed a town's shrine at night and went to the Pylon without the Fourth Name; it waited for ever on a foe sealed behind the Sump's plug, or in a walled room. A Pylon that refuses is now a `STUCK`, not a silent pass.
- These runs used no active power and spent no mutation point, so the table compares gear, not classes: see "What carries a run".

**What carries a run** (honest, Acts I and II, plain, seeds BENCH-1 to 8 or 12)

An honest bot now ranks up and uses its powers (`PILGRIM_POWERS=0` for the old one). `PILGRIM_WITHOUT=gear,points,tonics,shots` takes a crutch away.

| Bot | Finish |
| --- | --- |
| Powers on: mind_scribe, gunwing, apostle_static | 11/12, 12/12, 9/12 |
| Powers off: the same three | 7/12, 7/12, 11/12 |
| Powers off: default, salt_taur | 8/8, 8/8 |
| default, no healing tonics | 8/8 |
| default, no attribute points spent | 6/8 |
| default, no shooting | 6/8 |
| default, never changes its starting gear | **0/8** |
| salt_taur, never changes its starting gear | **0/8** |

- **Armour found on the floor is the build.** Builds start at AV 2 to 8 and three sampled runs all ended at 16 to 24, every one in a Chrome Plate Harness. They ended with 24 to 29 skill points and 17 to 18 mutation points unspent.
- The Mind Scribe's Assassin filter was mostly the old bot: with powers, 1 death in 12, and not to an Assassin. No class was retuned. Small samples: a run or two either way is noise.
- **Open, for the user:** make builds matter (agreed as the problem, not yet designed).

**Unusual routes** (`scripts/playtest-tob-oddroutes.ts [route|all] [seed] [honest]`, seeds ODD-1 and 2, assisted: 20 of 20 finish)

| Route | What happens |
| --- | --- |
| `beeline` | No errand, no tombs, no slate: Cherub first, a stranger's elder, two water-bonds. About T8,400 against 13,000; 4 of 4 honest runs finish |
| `mind-vortexed` | Was one grenade past the last boss. The user ruled that out: the Mind is anchored (`isAnchored`), the Vortex snaps shut, and the fight goes on. One grenade of any other kind costs it at most 6% |
| `cherub-vortexed` | Another Cherub unfolds at once: it must be broken |
| `oathbreaker` | Shut out of every town for good, unless a legendary the Guild hates dies. The journal now says so. The bot leaves alone a legend the Guild loves (killing those kept it shut out): ODD-1 to 8 all finish |
| `no-elders` | Was a soft-lock. A town now seats a new elder when the pilgrim walks back in (`seatNewElder`) |
| `part-swallowed` | An Act II part can now be set down again at every step of the act |
| `pylon-as-ape`, `verdict-as-ape`, `usurp-as-ape` | A dominated ape can do all three |
| `sump-gently` | Clearance bought, console overridden, no auditor hurt |
| `foreseen` | Killed in a vision two strata off: back at the fork, the world compared field by field |
| `heist` | A trader made to rob themself: Guild -25, no more trade, and the quest still finishes |
| `twins` | Polygel and Cloning Draught at the Pylon: nothing one of a kind comes out twice |

- **Fixed in the game: followers doubled** on every arrival in fresh ground (one thrall became 54). `populateStratum` no longer keeps them; its callers place them. Old saves shed the doubles in `hydrateTobPayload`.
- **Fixed in the game:** a click-walk no longer goes through the Pylon, which reopened its question and stopped the walk.

**Known going in**

- The bot reads the engine, not the screen. Nobody has looked at the last balance pass (hunters, limbs, Pyramid shield, hiking) or walked Act III in the browser since it landed, so prompts, the journal, markers and modals are untested by it.
- The bot never retreats and never uses EMP, Normality, a Phase Cannon, or the peaceful ways into the Flood's throat.
- Three "failures" from earlier notes are settled; see Loose threads.

## Deploying: build it here, not in the cloud

The Supabase keys live in `.env.local`, which is not in git. A build made in the cloud or Codespaces without them compiles `supabase` to `null`, and online multiplayer goes dead on the live site. It happened with `10bbf85f` (24 December 2026). To check a build: `dist/assets/supabaseClient-*.js` is about 219 KB with the keys and 24 bytes without. Two environments also give different file hashes for the same source, so a `dist/` that changes after a pull is expected.

## The engine was split (read this if you have unpushed engine work)

`src/utils/tobEngine.ts` was 24,384 lines. It is now a door that re-exports the public names; the rules are in `src/utils/tob/engine/`. The code was moved by a script that copies each statement word for word, in ten commits, and nothing was rewritten. Eight whole playthroughs (about 43,000 actions, one per build and a Fugitive) gave the same turn, RNG state, health, position and log line after every action, and the same final save.

- An unpushed change to the old `tobEngine.ts` will not merge by itself: find each symbol in the engine folder and apply the change there. Never restore the old file.
- `CavernsOfTobScreen.tsx` was split the same way: 9,482 lines to about 3,300, with its windows in `src/components/tob/`. State, keys and pointer handling stayed in the screen. The old and new builds were driven through every window with a frozen clock and fixed dice, and gave the same page and canvases. The same warning applies to unpushed changes to it.

## Skills and attributes (latest)

Step 1 of matching Qud's systems one by one (the plan is at the end of `docs/TOB_ROADMAP.md`). Not merged or deployed: it is on `claude/gifted-edison-09yx52`.

- 52 skills in 14 trees; 25 are actions on the bar (Shift+1-9, or the bare digits for a body with no powers; `\` turns the bar's page). New trees: Acrobatics, Resolve, Persuasion, Wayfaring, Cooking, Physic, Tinkering.
- Deeper skills need an attribute (16, 19, 22 by cost). A score can be sold at creation, 4 below base, for a point a step, and each one hurts.
- Tables and numbers: `src/utils/tob/tobSkills.ts`. Rules: `src/utils/tob/engine/skills.ts`. Check: `scripts/check-tob-skill-actions.ts`.
- Balance pass: 10 creation points (was 18), True Kin start from 17, and every calling and caste starts with three skills. Presets win 26 of 28 with a build and 4 of 21 without one. The full table is in `docs/TOB_PLAN_HANDOFF.md`.

## Buildcrafting

The user's complaint: every class won on found armour and a plain weapon, with nothing built. Measured before this pass, an honest pilgrim reached the Pylon in 19 of 21 runs with every skill point unspent, and every class ended with 13 to 31 points of worn armour.

- **Bearing**: worn AV counts in full up to it, past it one point in three. From Strength, Brace (+2) and Battle-Hardened (+3).
- **Six vows** (Skills tab, level 3, one per run, permanent): Iron, Wind, the Still Mind, the Long Eye, the Maker's Hand, Flesh.
- **Teeth**: creatures from stratum -3 down, and everything underground once Act II opens, hit truer and deeper and have more health. The Look card says DEEP-SET.
- **Bug fixed**: the walk-to search gave up after 1,600 steps, so a corridor with one lava tile read as "no way there" on new-size maps.

Honest runs to the Pylon, seven presets by three seeds, same bodies with and without a build (`PILGRIM_BUILD=0`: no vow, skills or mutation ranks; Strength and Toughness in turn):

| Seeds | No build | Build |
| --- | --- | --- |
| BENCH-1 to 3 (tuned on) | 10/21 | 19/21 |
| FRESH-1 to 3 (before the Maker's blows used Intelligence) | 9/21 | 16/21 |
| FINAL-1 to 3 (untouched) | 5/21 | 18/21 |

Act III on one seed (FRESH-2), three branches each: built pilgrims who reached it finished 9 of 9; unbuilt ones 0 of 12.

Open: Flesh and Wind are checked as rules but no preset's bot picks Wind, so its strength is unmeasured. Iron with a carapace (AV 32) is hardly scratched in Act III. Old saves load, but their armour may count for less. Next with the user: the companion loyalty quest and the single good ending, then side distractions.

## Where we are

Act III, "The Aquifer's Reply", was built in six agreed steps, and all six are done:

| Step | What | Source commit | Check |
| --- | --- | --- | --- |
| 1 | Groundwork: later deeds and the lease, boss ids, timed telegraphs, the Deep Sump landmark | `d7b5abe8` | `check-tob-act3-groundwork.ts` (33) |
| 2 | Weir slice: the chime, the Templar audit and cordon, three seals (two ways each) | `921559b3` | `check-tob-act3-weir.ts` (53) |
| 3 | Three Sump strata, the Manifold Governor, the Cistern-Mind (four ways through) | `c351c1c3` | `check-tob-act3-sump.ts` (73) |
| 4 | The verdict: Ratify (ledger to Templars or Guild) or Shatter the Ledger | `519eb961` | `check-tob-act3-verdict.ts` (27) |
| 5 | The Flood: the news, the anathema, the drowned intake, its feud and its verdict | see git log | `check-tob-act3-flood.ts` (59) |
| 6 | The Fugitive: origin and unlock, Purge Patrols, the breach, the Purge Cordon, Usurp | see git log | `check-tob-act3-fugitive.ts` (84) |

Before Act III, the same window landed the audit fixes `31d6ec1c` and `a693640e`: the Pyramid salvo is telegraphed, fires are attributed, lids are loud, and an arm takes its hand.

## How to work here

- **One step per pass.** Land it, gate it, document it, commit it, then ask before deploying.
- **Line endings.** Every source file is LF, the engine included since it was split. On Windows, LF checks use `isCommittedLf`, never the working copy.
- **Locate by symbol, never by line number.** The engine is about 50 files in `src/utils/tob/engine/`; its `README.md` is the map.
- **Render-safe functions never touch the RNG or `nextId`.** The UI calls them on every render. Names are in CLAUDE.md, e.g. `getVerdictRefusal`, `getVerdictLedger`, `getClearanceOffer`, `getSumpSeals`.

### The gate (before every commit)

**`npm run tob:gate` does 1, 2, 3 and 5 at once (about 45 seconds) and lists what is still unfinished.** The playtests in 4 stay by hand.

1. `npx tsc --noEmit`
2. `npx tsx scripts/check-tob-invariance.ts`: legacy 40x25 generation and turn-1 start zones must stay byte-identical. It holds 3,792 fingerprints and matches the pre-Act-III baselines. Use `--write` only when a change is meant to move generation, and say so in the commit.
3. All suites:
   ```bash
   for c in cleanup phase22 phase23 phase24a phase24b playtest-fixes skill-trees questline secrets contracts quirks act3-groundwork act3-weir act3-sump act3-verdict act3-flood act3-fugitive engine-layout builds skill-actions; do echo -n "$c: "; npx tsx scripts/check-tob-$c.ts 2>&1 | tail -1; done
   ```
   Expected counts: 83, 48, 68, 94, 7/7, 43, 44, 67, 17, 24, 307, 33, 53, 73, 27, 59, 84, 10, 31, 156.
   They are independent: `ls scripts/check-tob-*.ts | xargs -P 7 -I{} npx tsx {}` is much quicker.
4. Playtests (long; run in the background):
   - `npx tsx scripts/playtest-tob-contract-routes.ts all CONTRACTS-8`: count `| ok |`, expect 8.
   - `npx tsx scripts/playtest-tob-questline.ts QUESTLINE-8`: expect `outcome: complete`.
   - `npx tsx scripts/playtest-tob-routes.ts all ROUTES-9`: count `outcome: complete`, expect 8.
   - `npx tsx scripts/playtest-tob-companion.ts all TALLY-1` and `npx tsx scripts/playtest-tob-golem.ts all HATCH-2`: every scenario `complete`. (On `HATCH-1` a Chrome Pyramid now breaks the Golem in `sump`, reported as `STUCK: no Golem to board`: a lost fight, 1 seed of 6.) They exit 1 otherwise.
   - `npx tsx scripts/playtest-tob-act3.ts BENCH-n honest` and the same with `fugitive`, n = 1 to 8 (run several at once): no line says `STUCK`. Expect some deaths (table above).
5. `npm run build`.
6. Commit the source first (`feat:`/`fix:`), then `dist/` alone as `chore: sync stable build`.
   - Revert any `package-lock.json` churn the build makes.
   - `dist/index.html` is written with plain LF by `plainLineEndings` in `vite.config.ts`.
   - `deploy.sh` publishes.

## The bot pass after Act III

The bot now plays Act III on every branch. It found hunters held for good by one pillar. The same pass cut dismemberment, gave the Pyramid's shield a recharge, stopped hiking costing double, and re-measured the stairs (none cut off in 4,320 zones; 17 need a step or two of acid). Details are in the roadmap's last section.

## After the quest test

Nothing is agreed. Suggested, not accepted: the user's own playthrough for feel, and contracts that answer each verdict, Usurp first.

## Invariants to keep (all also in CLAUDE.md)

- **Generation.** A 40x25 zone generates byte-identically. Sump spawns read `getSpawnDepth` (depth + 5), never `state.depth`, and only under the Sump.
- **State.** `state.sump` changes only through `patchSump` (copy-on-write); its flags are one-way.
- **Bosses.** Ask `isCherub` for the Cherub's own rules and `bossId === 'cistern_mind'` for the Mind's; `isBoss` covers only generic boss rules.
- **Telegraphs.** Every one sets `windup.firesAt` and is read through `getStrikeTurn`/`getTelegraphs`. The Mind's two strikes give a full two-turn window.
- **Deaths.** Every death goes through `handleEnemyDeath` or `clearBlastDead`.
- **Sump layout.** `joinStairsToArrival` must keep skipping `deep_sump`. The Deep Sump is charted only through `chartDeepSump`, never at worldgen.
- **Late Act III effects.** Shatter's effects are read where they apply (`applyEndingToFreshZone`, `pyramidCap`, `cherubBroken`). The audit leaves at the top of `advanceAct3`, which runs even after Act III is closed.
- **Lore.** It stays original to Tob. Chrome Templars = `chrome_zealots`; Water Guild = `merchants`. There is no Oakhaven.
- **The Fugitive.** Usurp is theirs alone. The unlock lives only in `tob_unlocks_v1`. `TobItem.bound` never leaves its bearer. Machine standing is held by `keepLedgerTerms`. Nothing placed for a Fugitive draws the run's RNG (`buildHashedEnemy`).

## Tuning notes (honest L16 to L19 pilgrims, from step 3)

**The Cistern-Mind** (400 HP, AV 14):
- **Strikes:** blast 46-64 and sweep 38-52, minus AV; ward every 14 turns for 3 turns; mends 10 at each vent pulse while the Governor runs.
- **Straight fight:** 100-370 turns and up to 15 tonics. With the Null Name: 75-130 turns, no tonics.

**The console** (16 turns of work, 6-turn lapse, setback 3):
- **Tanking it:** an AV 27-30 pilgrim pays about a third of their HP; a fresh pilgrim dies.
- **Dodging:** dodging and coming back fits inside the lapse.

**Fight sims.** Snapshots for fight sims are not in the repo. Regenerate them with an honest questline run (`new Pilgrim(state, { assist: false })` plus `runMainline`, then `serializeTobPayload`).

## Loose threads (outside the current scope)

- **Act III, honest runs** (default build, 8 plain and 8 Fugitive seeds): 7 of 8 finish by Ratify and 6 of 8 by Usurp; the Flood's throat is the hardest place (2 of 8 die to the brood fighting it head on; meat, beguiling and a borrowed body are the other ways in, and the bot tries none of them).
- **Chrome Pyramids** still kill a few honest runs in the deep. The bot never retreats and never uses EMP, Normality or a Phase Cannon, so judge them by hand before tuning again.
- Audit clearance was bought in 2 of 8 polite runs; in the rest Templar standing was below 0. The bot has never opened the Flood's throat without a fight.
- The old failures on CONTRACTS-9 (`hunt-spared`, `depth-scried`) and CONTRACTS-1 (`fetch-stall`) were the bot's and are fixed: it killed the quarry's packmates as pests, greeted a merchant in a doorway for ever (greeting costs no turn), and searched a whole town for a sleeper's door. ROUTES-10 `filter-heart-baited` is no failure: the stratum kills Marrowgrin first there. All eight contract routes pass on seeds CONTRACTS-1 to 24. Merchants and elders still cannot be stepped past; in 128 town visits, day and night, the only ground they ever sealed was one merchant's own bedroom while asleep, never stairs.
- The Null Name is spoken the turn after the Mind first comes into view, because sight updates at the end of the action. Harmless.

## Persona and preferences (from the user)

- Tone: deadpan, coy and unsycophantic, like a veteran collaborator. Keep replies brief unless the details matter.
- Never end with offers, follow-up questions or "Would you like me to...". The one exception: ask before deploying.
