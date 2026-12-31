# Caverns of Tob — Current Handoff

Start every session with `git pull` and `git status -sb` (commits ahead of `origin/main` are local only). Read this file for live state, numbers, and commands; `CLAUDE.md` for universal rules; and the matching heading in `docs/TOB_RULES.md` before touching any subsystem. For sprite redraws, read only `docs/TOB_SPRITE_HANDOFF.md`. Historical pass logs live unchanged in `docs/TOB_HANDOFF_ARCHIVE.md`.

## Current State

- **Scope built:** All three acts (Act I Chrome Cherub, Act II guarded parts + Fourth Name + Spindle Spire Pylon, Act III Deep Sump + Cistern-Mind + Weir/Flood/Fugitive verdicts), 12 callings/castes with distinct starting packs, 52 skills across 14 trees (dual-gated Tinkering: `Tinker I` + INT 18, `Tinker II` + INT 22, `Tinker III` + INT 26), 6 Vows + Bearing + Teeth, mutations & True Kin implants, exotic cooking, foul air & rust, authored side quests, hoardable salvage/curios/gadgets, codex turn-ins, Tally-00's arc, pilotable Golem, sculpted 2D diagnostic paper-doll, embedded Quests map, 11×7 Chronicle snapshots, radial lighting, and room props.
- **Parked (do not start without owner's word):** Daily leaderboard, mod support, new factions/creatures, larger world map, sprite redraws, anything rewriting `scripts/tob-invariance-baseline.txt` or adding a line to `scripts/tob-wiring-known.txt`. (Note: `docs/TOB_PLAN_HANDOFF.md` still lists side quests, hoardable junk, and codex turn-ins as parked—all three are built.)
- **Gate & wiring:** `npm run tob:gate` passes **45/45** (`check-tob-invariance.ts` **3,792/3,792**; `check-tob-wiring.ts`: **0 new, 0 out of date, 0 known gaps, 20 `OK` lines** in `scripts/tob-wiring-known.txt`).

## Numbers to Beat (Honest Baselines)

**Difficulty targets** (`playtest-tob-bench.ts --skill=expert,careless,newcomer`): Expert **80–90%**, Careless **~50%**, Newcomer **seldom**. Zero `STUCK` everywhere.

| Arm / Bench | Wins | Notes |
| --- | --- | --- |
| Expert (`BENCH-1..8`, 7 builds, 56 runs) | **52/56 (93%)** | 1.7 HP bars lost/run (spot check: 13/14) |
| Careless (`BENCH-1..8`, 7 builds, 56 runs) | **37/56 (66%)** | 2.5 HP bars lost/run (spot check: 9/14) |
| Newcomer (`BENCH-1..8`, 7 builds, 56 runs) | **2/56 (4%)** | 2.8 HP bars lost/run (measured just before guardians eased) |
| 12 roles (`MATRIX-1..4`, pre-guardian ease) | **40/48** | Thin builds post-ease (`MATRIX-1..12`): Consul **8/12**, Hydrarch **7/12** |
| Contract routes (`CONTRACTS-8`) | **8/8** | `deliver-opened` passes |
| Systems runner (`SYS-1..8`) | **5/5** | Becoming Nook, edge-hiking, burrow-recoiler, survival-arts, checkpoint-reload |
| Odd routes + mainline routes | **21/24** | `sump-gently` completes; 3 `DIED` (2 Chrome Templar Squire, `heist` to Warden Ysolde) |
| Tally-00 (`TALLY-1`) & Golem (`HATCH-2`) | **all complete** | On `HATCH-1`, a Pyramid can break the Golem in `sump` (`1/6` seeds) |

**Current enemy/boss tuning:**
- **Teeth (`src/utils/tob/tobTeeth.ts`):** starts at stratum -2, +4 in the Souring, 6 HP/point. Surface and stratum -1 are untouched.
- **Chrome Pyramid:** hull 260; 3×3 salvo 32–52 (ignores armor; Force Bubble stops it); arm's-length distortion 6–16 (ignores armor; Force Bubble stops it); salvo at pilgrim opens its shield for `PYRAMID_SHIELD_REST`, and past `PYRAMID_RACK` (4) costs `PYRAMID_FORGE_COST` (15) hull; immune to Parley, Win Over, and Beguiling (still dominates). Median **36t** TTK, **64 HP** mean lost, worst **91t**. Causes **15 of 23** expert/careless deaths and **28 of 54** newcomer deaths (and 5 of 6 in the latest spot check).
- **Act II Guardians (`src/utils/tob/tobGuardians.ts`):** ignored by wild (0 unseen deaths); 2-turn telegraphed blows (Oxblood red tide, Marrowgrin 3×3 leap). Oxblood teeth 1 / HP ×3.2; Marrowgrin teeth 0 / HP ×2.4; ~6t median TTK.
- **Cistern-Mind (Act III):** 400 HP, AV 14; telegraphed blast 46–64 / sweep 38–52; 100–370t straight fight (75–130t with Null Name); console override 16t work / 6t lapse / setback 3.
- **Tried and dropped (do not repeat):** 3 teeth/stratum with full damage (expert fell to 7/15); 3/4 teeth as damage (Marrowgrin killed 3/3 Consuls); 4 extra teeth on Marrowgrin (killed 15/24 Consuls).

## Commands: Gate, Benches, Playtests & Deploys

- **Full gate (~45s, required before every commit):** `npm run tob:gate` — runs `tsc --noEmit`, `check-tob-invariance.ts` (3,792 fingerprints), all `scripts/check-tob-*.ts`, `check-tob-wiring.ts`, and `npm run build`. Faster parallel check run: `ls scripts/check-tob-*.ts | xargs -P 7 -I{} npx tsx {}`.
- **Difficulty bench (not in gate):** `npx tsx scripts/playtest-tob-bench.ts smoke --group=presets --seeds=8 --skill=expert,careless,newcomer`. Flags: `--lanes=N` (default 10), `--build=ID,ID`, `--act3`, `--ablation`, `--mode=classic|roleplay|wander|daily`, `--reload-every=N`, `--json`.
- **Manual playtests:** `playtest-tob-questline.ts QUESTLINE-8` (`act1`, `honest`, `bench [runs] [preset]`), `playtest-tob-routes.ts all ROUTES-9`, `playtest-tob-oddroutes.ts all ODD-1`, `playtest-tob-act3.ts BENCH-1 honest` (or `fugitive`), `playtest-tob-contract-routes.ts all CONTRACTS-8`, `playtest-tob-contracts.ts`, `playtest-tob-side-quests.ts`, `playtest-tob-systems.ts`, `playtest-tob-companion.ts all TALLY-1`, `playtest-tob-golem.ts all HATCH-2`.
- **Bot capabilities (`scripts/tob-pilgrim-bot.ts`):** `Pilgrim` retreats over stairs (`retreat()`, max 3/stratum), throws grenades including EMP/normality (`throwGrenade()`), parleys/courts (`Pilgrim.parley`, `PILGRIM_PARLEY=0`), fits Tinker mods, swaps cells, cooks exotic dishes, and supports `PILGRIM_RELOAD_EVERY=N`, `PILGRIM_BUILD=0`, `PILGRIM_POWERS=0`, `PILGRIM_ACTIONS=0`, `PILGRIM_HEED=0.5`, and `PILGRIM_WITHOUT=gear,points,tonics,shots,cooking,vaults`.
- **Deploying (build locally, never in the cloud/Codespaces):** `.env.local` holds the Supabase keys (untracked). Cloud/Codespaces builds without it compile `supabase` to `null` and break online multiplayer. Check `dist/assets/supabaseClient-*.js`: **~219 KB** with keys, **24 bytes** without. Commit source (`feat:`/`fix:`) separately from `dist/` (`chore: sync stable build`). Revert any `package-lock.json` churn. `dist/index.html` is LF-only via `plainLineEndings()` in `vite.config.ts`. Always ask the owner before running `deploy.sh`.

## Operational Invariants Not in `CLAUDE.md`

- **Lore & faction IDs:** Keep prose and worldbuilding original to Tob. Chrome Templars = `chrome_zealots`; Water Guild = `merchants`. **Oakhaven Cistern** is a real starting town (retire any older note claiming otherwise).
- **Split layout:** `tobEngine.ts` (re-export door) and `CavernsOfTobScreen.tsx` (state/keys only) were mechanically split into `src/utils/tob/engine/` and `src/components/tob/`. Never restore the old monoliths or inline new windows.
- **Bot & test hygiene:** Check `spentTime(before)` after any verb that can refuse (refusals cost 0 time and freeze naive loops). Move staged test pilgrims only with `placePilgrim` so sight updates. Regenerate fight-sim snapshots via `new Pilgrim(state, { assist: false })`, `runMainline`, and `serializeTobPayload`.
- **Wiring ledger (`scripts/tob-wiring-known.txt`):** 20 `OK` lines, 0 `GAP` lines (9 obsolete helpers slated for removal, 5 untested live UI verbs, 6 intentional test/contract hooks). Never add a line to silence the check without the owner's yes.

## Open Problems

1. **Difficulty curve:** Expert (93%) and careless (66%) are slightly soft, while Chrome Pyramids at Spindle Spire -5/-6 cause ~2/3 of deaths. Need careless play to hurt more across Acts I–III without buffing the Pyramid or touching the surface or stratum -1. (If real first-timers still bounce off the Pyramid, lower `PYRAMID_SALVO_DAMAGE` first.)
2. **`heist` odd route deaths:** `ODD-1` and `ODD-2` both end with Warden Ysolde killing the thief. Determine whether that is fair justice, a bot refusing to flee, or an inescapable town.
3. **Daily seed timezone bug:** `getDailyTobSeed` reads local date instead of UTC, breaking the shared daily world across time zones.
4. **Small cleanups:** Unused compiler symbols (`rollExplodingD10Minus2`, `SkillId`, `fitsCount`, `TobTradeWindow` locals), 9 dead helpers in `scripts/tob-wiring-known.txt`, optional `Math.random` default args on 4 helpers in `engine/stats.ts`, and `Folded Carbide Battleaxe` / `Fullerite Battleaxe` missing `weaponClass: 'axe'`.
5. **Low-priority / browser gaps:** Pyramid Parley/Win Over/Beguiling refusal text not yet eyeballed in Chromium; bot fights Flood throat brood head-on rather than trying meat/beguiling/borrowed body; Null Name speaks 1 turn after Cistern-Mind enters sight (harmless).

## Owner Preferences

- Tone: deadpan, coy, brief, unsycophantic—veteran collaborator.
- Never end with offers, follow-up questions, or "Would you like me to...". Only exception: ask before deploying.
