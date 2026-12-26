# Caverns of Tob: handoff for the rest of the plan

For whoever picks this up next, Claude or Gemini. Read `CLAUDE.md` (the rules) first, then this, then `docs/TOB_HANDOFF.md` for how the bots and the gate work.

**The goal, in the user's words:** "have everything qud does, if we can't match the sheer number of things we can get damn close on every system/mechanic at least." As Tob's own work: match the depth, write everything else fresh.

## Start here: brief for Antigravity

You are taking over Caverns of Tob for the next phase. In this order:

1. `git pull`, then `git status -sb`. If there are changes you did not make, stop and ask the user. Commits ahead of origin are the user's to push.
2. Read `CLAUDE.md` in full. Its "Definition of Done" is the bar. Then read the first section of `docs/TOB_HANDOFF.md`.
3. Run `npm run tob:gate` before you touch anything, so you know it was green. It takes under a minute.
4. Agree with the user what the phase contains before you write code. What is parked: side quests, codex turn-ins, junk worth hoarding, and last a Daily leaderboard. Do not invent more.

While you work:

- **Nothing is done because its check passes.** The last phases came back "done" with cooking nobody could learn, gases nothing let out and a recoiler nobody sold, and every creature drawn as the pilgrim. All green. Give each new thing a source in a normal run, a control, a line on screen that matches the rule, and a way out. Then open the game and look at it.
- **Have the bots meet it.** Bench before and after, 168 runs: `npx tsx scripts/playtest-tob-questline.ts bench 6 <preset> from=<1|7|13|19>`, for the seven builds, about nine at a time. The last column says what each run caught. If nobody caught your new thing in 168 runs, it has no source yet, whatever the code says.
- **The numbers to beat:** 294 of 336 honest runs finish (146 of 168 on seeds 1-24, 148 of 168 on 25-48). A `STUCK` is always a bug.
- `scripts/tob-wiring-known.txt` has no gaps in it. Keep it so: a new line needs the user's yes.
- No `deploy.sh` and no `SKIP_TOB_GATE` unless the user says so. Source and `dist/` go in separate commits.

When you hand back, the first line says what is unfinished. "Engine done, UI next" is unfinished.

## Where things stand

- `main` holds everything up to the nine redrawn classes and Step 1 (Skills and attributes, balance pass included).
- **All 7 steps (1, 2, 3A, 3B, 4, 5, 6, and 7)** are implemented and gated (`check-tob-anatomy.ts`, `check-tob-body.ts`, `check-tob-matter.ts`, `check-tob-mind.ts`, `check-tob-wildcards.ts`, `check-tob-companion-arc.ts`, `check-tob-golem.ts`).
- The bots are retuned and Tally-00 and the Golem have playtests of their own (`docs/TOB_HANDOFF.md`, first section, which also lists what no player can reach yet). Tally-00's errands, writs, the Golem's recipe and the spared Cistern-Mind are built as the user decided, with screens.
- Every verb now has a control. The GAP list in `scripts/tob-wiring-known.txt` is empty. Next: parked distractions (side quests, codex turn-ins, Daily leaderboard).
- Gemini's sprite work is in the repo. The playable classes are being redrawn one at a time: see `docs/TOB_SPRITE_HANDOFF.md`.
- Never build or commit `dist/` in the cloud: the Supabase keys live only in the user's `.env.local`. The user deploys with `deploy.sh`.

## Rules for every step

1. One step per pass, with its own `scripts/check-tob-<name>.ts`, wired into what already exists (Look card, talk card, saves, bot) rather than beside it.
2. Pure words and numbers in `src/utils/tob/tob<Name>.ts`, rules in `src/utils/tob/engine/`. New file: a line in the engine `README.md`. New public name: a line in `tobEngine.ts`.
3. Anything the UI asks on every render touches neither the RNG nor `nextId`.
4. Old saves must load: new state is optional, or filled in by `hydrateTobPayload`.
5. After a balance change, measure both arms: a bot that builds, and the same body with `PILGRIM_BUILD=0`, which is meant to lose.
6. Do not fetch the Qud wiki: its robots.txt turns AI tools away. The user pastes from it when a detail matters.
7. Work through "Definition of Done" in `CLAUDE.md` for everything a step adds. Steps 2 to 7 were handed over as done with these missing: Rapid Advancement, committing a vision and exotic cooking had no control; no ingredient could be found; two dishes gave bonuses no rule read; stuns did nothing to the pilgrim; a mute pilgrim could not reach the cure; a peddler could seal the only way down. Every check was green. `npm run tob:gate` now prints what is still unfinished.
8. Leave `tobActorSprites.ts`, `tobLocalTiles.ts` and `tobOverworldArt.ts` alone while Gemini is working in them. A new creature needs a sprite, so agree who adds it.

## Step 1, as it landed

Skills: 52 in 14 trees, 25 of them actions. Attributes gate the deeper ones. The balance pass then changed two things:

- **Fewer points.** The creation pool is 10 (was 18), and True Kin start from 17 (was 18). Presets total 108 to 115 across six scores (were 115 to 128). Pilgrims already in play keep their scores.
- **More of a calling.** Every calling and caste starts with three skills (`startingSkills` in `engine/chargen.ts`, the only list; `newGame.ts` grants them). They are known whatever the scores. No two sets are alike.

Measured, honest runs to the Pylon:

| | Won |
| --- | --- |
| Presets and default, with a build | 26/28 (was 18/21) |
| The same, no build | 4/21 (was 7/21) |
| Even spread | 6/6 |
| One score at 23, rest 16: STR, AGI, TOU, EGO | 6/6 each |
| ...WIL | 4/6 |
| ...INT | 3/6 |
| STR, INT, WIL or EGO at 24, paid for by selling others | 6/6 each |

- The INT runs were Pilgrims by calling, with none of the tinker's starting skills. Artifex and Static Apostle, who have them, won 7 of 8.
- Selling EGO, INT or WIL costs the bot nothing, because it never trades on them, talks or forages. Do not read those 6/6 as proof that dump stats are free.
- The bot now uses Cryo Glands. It still never uses Phasing, Force Wall, Clairvoyance, Persuasion or Wayfaring. It cooks (`scripts/tob-bot-kitchen.ts`).

**Left open from step 1:** Heightened Quickness, Tonic Allergy and Socially Repugnant have no Tob counterpart; no calling starts liked by a faction; no caste starts with a resistance; Toughness gives no offence.

## Step 2: the companion and the one good ending

**Design it with the user before writing any code.** What they have said:

- A companion from a group that is hard to befriend. Several quests before they open up, then a loyalty quest about their own goals, which ends in death, coming to terms, or growth.
- The best outcome teaches a skill that permanently disables the final boss's shield.
- Only one good ending. Very hard to earn and never signposted. "When you do something right in the real world, sometimes people won't think you've done anything at all." Everything else is a range of bad endings.
- "I like subverting tropes." And a boss undone by one cheap trick is a loophole, not a toolbox.

What has been pitched, and not agreed: the companion is a machine that once served the ledger; no morality meter; the Null Name's strip of the ward shrinks to a short opening, so that the companion's lesson matters.

Where it would attach:

- The shield is the Cistern-Mind's ward: `runCisternMind` in `engine/sump.ts`, `MIND_WARD_PERIOD` and `MIND_WARD_TURNS` in `tobSump.ts`. Today `sump.nameSpoken` ends it for good.
- Endings: `tobEndings.ts`, `performResolveVerdict`, `getVerdictOutcomeOf`, `VERDICT_CONSEQUENCES`. Show only what the rules really do.
- Quests with a giver: `tobQuests.ts` and `completeQuest`. Companions: `tobCompanions.ts` and `engine/companions.ts`. A taught skill: `grantSkill`.
- They must not be cloned, beguiled away, sold a contract against or lost to a zone change; `placeRetinueNearPlayer` is the only thing that moves followers.

Questions for the user: who the companion is; whether they can die outside the loyalty quest; whether the existing endings become "bad" as written or are reworked; whether the game ever admits which ending was the good one.

## Step 3A: Creature symmetry (the keystone)

Every creature obeys the same anatomical and stat rules as the pilgrim:

- **`bodyPlan` on `EnemyTemplate`** (`src/utils/tob/tobAnatomy.ts`, `engine/population.ts`): replace universal `buildBodyParts(false)` with real layouts (`humanoid`, `quadruped`, `insect`, `avian`, `serpent`, `ooze`, `flora`, `construct`, `turret`). Insects get 3 pairs of feet and no hands; oozes get mass + floating; constructs get chassis + floating.
- **Species stats & `genotype`:** give templates real `tou/int/wil/ego` spreads and explicit `genotype` (`mutant` or `truekin`) so trapped hosts can level, mutate, or implant naturally rather than hitting `genotype === undefined`.
- **Real-slot `actorHasHands`:** replace string-matching `HANDLESS_CREATURES` checks in `tobCompanions.ts`, `engine/companions.ts`, and `engine/corpses.ts` with `actorHasHands(actor)` reading live `bodyParts` (keep `hasHands(name)` exported for backwards compatibility).
- **Bearing on `actor.isPlayer`:** `getActorAV` in `engine/stats.ts` checks `actor.isPlayer` rather than `actor.id === 'player'`, closing the uncapped-AV monster exploit on swapped bodies while leaving NPCs unbound.

## Step 3B: The body & build spikes

There now: `glotrot` and `glowcrust` (exposure through `getDiseaseExposureChance`, cures in `itemUse.ts` and `towns.ts`), thirst, bleeding, poison, temperature, cooked meals (`mealBuff`). There is no hunger.

- **Wearable fungus:** an infection that grows on a limb, takes its slot, and is worth something as well as costing something. It needs a stage, a cure and a faction that approves. `glowcrust` is the seed of it.
- **More diseases:** each with a way to catch it, an early sign, a stage that hurts and an odd cure that can be learned in play. `glotrot` is the pattern.
- **Hunger:** as a clock derived from `turn`, softer than thirst. The Cooking tree should gain from it. Thirst modifiers stay factors of `thirstRate`.
- **Chargen defects & Rapid Advancement:** defects (*Tonic Allergy*, *Socially Repugnant*, *Static Leak/EMP*, etc.) to fund greedier builds, and Rapid Advancement (+3 ranks to a physical mutation every 5 levels for mutants).

Watch: `glotrot` and `glowcrust` are plain fields on every actor; move to one list of conditions before adding a third. A Fugitive's shard slot must refuse fungus.

## Step 4: Matter, destructive chemistry & exotic cooking

There now: nine liquids, `TileLiquid.mixture`, one gas (`gasTurns`), steam, rust mist, fire (`tobFire.ts`), rust.

- **Mixing & currency seam:** a pool or vessel of two liquids behaves as both. Keep `player.waterDrams` strictly pure currency, refuse or warn before contaminating a fresh-water vessel, and keep tile `mixture` sparse so 64×40 IndexedDB saves do not double in weight.
- **Staining:** gear and bodies wet with what they walked through, with effect while wet.
- **More gases & wall erosion:** a kind for each cloud in place of the single `gasTurns`; at least sleep, poison and something that burns. Let high-rank `corrosive_gas`, acid, and blasts erode plain walls through `damageWallTile` (never set pieces or Sump seals).
- **Burrowing:** creatures (and a mutation) that go through walls, through `damageWallTile`, never through a set piece's walls or the Sump's seals.
- **Exotic cooking bridges:** extend `tobCooking.ts` so rare world items (pheromone/love resin, nectar drops, fungal spores, butchered organs) cook into cross-system effects (+Ego, temporary Beguile, rare permanent stat procs, disease cues).

Watch: a new liquid needs a row in every table listed in `CLAUDE.md`. Sight asks `isSightBlocked`. Old zones must keep generating byte-identically.

## Step 5: Mind, precognition & sandbox powers

- **Precognition (RNG contract):** exact `rngState` restore on return, no nesting, and cooldown + Glimmer billed onto the returned anchor. Keep the snapshot out of saves and clones; death inside the vision ends the vision; `tob_unlocks_v1`, checkpoints and autosaves must not be written from inside one.
- **Chaotic/tactical powers:** Tob's own *Burgeoning* (autonomous volatile flora/spores), *Teleport Other*, and *Metamorphosis*. Give Glimmer Hunter kills a small chance for permanent `+1 Ego` (or equivalent psychic resonance).
- **Merchant/NPC Domination (locked in):** allow dominating merchants with respectable Willpower/level resistance, and let piloted craftfolk use their own tinkering and skill flags. Any stock forced out onto the floor stays stamped `ownedBy` their faction (no laundering via `stolenFrom` bypass). On snap-back, exempt the puppeted merchant from `snapBackFromDomination`'s `blamesHost` forgiveness: immediate crime flag, warden grudge, and permanent trade refusal from that merchant.

## Step 6: More factions, asymmetric creatures & wildcards

There now: 14 factions besides the pilgrim's (`FactionId`), three of them Sultan cults.

- **Factions & creatures:** expand `ALL_NON_PLAYER_FACTIONS`, curricula, feuds, fungal folk (Step 3B), burrowers (Step 4), starting faction likes on callings, and resistances on castes. Every new creature needs a template, `bodyPlan`, `CREATURE_HABITATS` row, sprite, and `tobLore.ts` blurb.
- **Persistent, friction-curable Stat Drain (locked in):** Tob's Stat-Sap equivalent drains attributes persistently (tracked in a separate `attrDrain` map, no decay timer, ignores rest and normal salves) and is curable only through real friction: a pricey Physicker procedure, a Step 3B odd-cure ritual, or an exotic Step 4 nectar/organ dish.
- **Bounded duplicator & stripped clones (locked in):** a rare, single-use item duplicator catalyst hard-blocked from copying itself, `questId` items, `TobItem.bound` items, minted Sultan relics, or containers holding any of them. If creature cloning is added, cloned merchants spawn as bare actors with no `isMerchant` / `shopStock` and no restock ticker.
- **Rep & travel wildcards:** rare blank faction-rep writs and reprogrammable recoilers.

Watch: new templates change what zones roll. Prove old-size zones with `check-tob-invariance.ts`, and say so in the commit if the start zones move.

## Step 7: Big set pieces & Tob's golem

Tob's own answer to the golem: something the pilgrim builds from what they have gathered—real limb plan (Step 3A), exotic liquid catalyst (Step 4), faction/creature trophy (Step 6), and chosen armament—that changes how the last act can be played. Design the shape with the user first.

- Set pieces go through `applyArchitecturalSetPieces`; fixed plans follow `getSumpPlan`.
- Whatever is built is a companion for the engine's purposes (`placeRetinueNearPlayer`, `handleEnemyDeath`).

**After that (parked):** distractions from the main quest (side quests, hoardable codex library turn-ins, junk worth hoarding). Daily score formula / Supabase leaderboard is lowest priority. Mod support waits until the rules stop moving.

## Sprites

Gemini is reworking `tobActorSprites.ts`, `tobLocalTiles.ts` and `tobOverworldArt.ts`.

- **To hand work over:** push it to its own branch on GitHub, or paste the changed files whole.
- **To take it in:** bring in only those three files, compare the exported names with what the game imports, then run `tsc`, the suites and the export.
- **To see it:** `node scripts/export-tob-sprites.mjs [outDir]` writes raw sheets, a coordinate map, labelled sheets and notes. It draws with the game's own code, lists sprites from the art files, and exits 1 if one is blank. It needs Playwright with a Chromium.
- Mutations and implants are not drawn on the pilgrim: no shared art fits twelve different bodies. The Look card names them.

### Redrawing the classes (in progress)

Everything needed to carry on is in `docs/TOB_SPRITE_HANDOFF.md`: what is done, the house style, how a round goes and the tool.

## New names from this pass

- `CALLING_DEFS[id].startingSkills`, `CASTE_DEFS[id].startingSkills`: `SkillId[]`, three each, in an order they could be learned. Replaces `startingSkill`.
- `SKILL_MAX_HP`: exported, so the creation screen's HP preview counts a starting Hardy.
- Keep: `performUnlockSkill` checks scores, `grantSkill` does not. Only creation, lessons and quests may call `grantSkill`.
