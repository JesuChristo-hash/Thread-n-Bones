# Caverns of Tob: handoff for the rest of the plan

For whoever picks this up next, Claude or Gemini. Read `CLAUDE.md` (the rules) first, then this, then `docs/TOB_HANDOFF.md` for how the bots and the gate work.

**The goal, in the user's words:** "have everything qud does, if we can't match the sheer number of things we can get damn close on every system/mechanic at least." As Tob's own work: match the depth, write everything else fresh.

## Where things stand

- Branch `claude/gifted-edison-09yx52`, ahead of `main`. Not merged, not deployed. Each merge and each deploy needs the user's word.
- Step 1 is done, balance pass included. Steps 2 to 7 are not started.
- Gemini's sprite work is in the repo. The playable classes are now being redrawn one at a time. See "Sprites" below.
- Never build or commit `dist/` in the cloud: the Supabase keys live only in the user's `.env.local`. The user deploys with `deploy.sh`.

## Rules for every step

1. One step per pass, with its own `scripts/check-tob-<name>.ts`, wired into what already exists (Look card, talk card, saves, bot) rather than beside it.
2. Pure words and numbers in `src/utils/tob/tob<Name>.ts`, rules in `src/utils/tob/engine/`. New file: a line in the engine `README.md`. New public name: a line in `tobEngine.ts`.
3. Anything the UI asks on every render touches neither the RNG nor `nextId`.
4. Old saves must load: new state is optional, or filled in by `hydrateTobPayload`.
5. After a balance change, measure both arms: a bot that builds, and the same body with `PILGRIM_BUILD=0`, which is meant to lose.
6. Do not fetch the Qud wiki: its robots.txt turns AI tools away. The user pastes from it when a detail matters.
7. Leave `tobActorSprites.ts`, `tobLocalTiles.ts` and `tobOverworldArt.ts` alone while Gemini is working in them. A new creature needs a sprite, so agree who adds it.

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
- The bot now uses Cryo Glands. It still never uses Phasing, Force Wall, Clairvoyance, Persuasion, Wayfaring or Cooking.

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

## Step 3: the body

There now: `glotrot` and `glowcrust` (exposure through `getDiseaseExposureChance`, cures in `itemUse.ts` and `towns.ts`), thirst, bleeding, poison, temperature, cooked meals (`mealBuff`). There is no hunger.

- **Wearable fungus:** an infection that grows on a limb, takes its slot, and is worth something as well as costing something. It needs a stage, a cure and a faction that approves. `glowcrust` is the seed of it.
- **More diseases:** each with a way to catch it, an early sign, a stage that hurts and an odd cure that can be learned in play. `glotrot` is the pattern.
- **Hunger:** as a clock derived from `turn`, softer than thirst. The Cooking tree should gain from it. Thirst modifiers stay factors of `thirstRate`.

Watch: `glotrot` and `glowcrust` are plain fields on every actor; move to one list of conditions before adding a third. A Fugitive's shard slot must refuse fungus.

## Step 4: matter

There now: nine liquids, `TileLiquid.mixture`, one gas (`gasTurns`), steam, rust mist, fire (`tobFire.ts`), rust.

- **Mixing:** a pool or vessel of two liquids behaves as both. `mixture` exists on tiles; vessels hold one liquid.
- **Staining:** gear and bodies wet with what they walked through, with effect while wet.
- **More gases:** a kind for each cloud in place of the single `gasTurns`; at least sleep, poison and something that burns.
- **Burrowing:** creatures (and a mutation) that go through walls, through `damageWallTile`, never through a set piece's walls or the Sump's seals.

Watch: a new liquid needs a row in every table listed in `CLAUDE.md`. Sight asks `isSightBlocked`. Old zones must keep generating byte-identically.

## Step 5: precognition

Look ahead, then keep or take back what happened. The engine is pure (state in, state out), so holding the earlier state is easy. The hard part is what comes back with it.

- Keep the snapshot out of saves and out of clones, or one power doubles the save.
- Decide what the RNG does on return. Restoring it makes the vision exact; not restoring it makes it a guess.
- It must not undo permadeath for free: death inside the vision ends the vision.
- `tob_unlocks_v1`, checkpoints and autosaves must not be written from inside one.

## Step 6: more factions, and creatures to fill them

There now: 14 factions besides the pilgrim's (`FactionId`), three of them Sultan cults.

- A faction needs: `ALL_NON_PLAYER_FACTIONS`, its relations, a `FACTION_CURRICULA` row, feuds, and what it loves and hates.
- A creature needs: a template, a `CREATURE_HABITATS` row, a sprite, a blurb in `tobLore.ts`, and `HANDLESS_CREATURES` if it has no hands.
- Fungal folk should come from step 3 and burrowers from step 4, so this step follows both.
- Callings that start liked by someone (left open above) belong here.

Watch: new templates change what zones roll. Prove old-size zones with `check-tob-invariance.ts`, and say so in the commit if the start zones move.

## Step 7: big set pieces

Including Tob's own answer to the golem: something the pilgrim builds from what they have gathered, chosen part by part, that changes how the last act can be played. Needs step 4 (matter) and step 6 (factions). Design the shape with the user first.

- Set pieces go through `applyArchitecturalSetPieces`; fixed plans follow `getSumpPlan`.
- Whatever is built is a companion for the engine's purposes (`placeRetinueNearPlayer`, `handleEnemyDeath`).

**After that:** distractions from the main quest (side quests, junk worth hoarding), which the user asked for. Mod support waits until the rules stop moving.

## Sprites

Gemini is reworking `tobActorSprites.ts`, `tobLocalTiles.ts` and `tobOverworldArt.ts`.

- **To hand work over:** push it to its own branch on GitHub, or paste the changed files whole.
- **To take it in:** bring in only those three files, compare the exported names with what the game imports, then run `tsc`, the suites and the export.
- **To see it:** `node scripts/export-tob-sprites.mjs [outDir]` writes raw sheets, a coordinate map, labelled sheets and notes. It draws with the game's own code, lists sprites from the art files, and exits 1 if one is blank. It needs Playwright with a Chromium.
- New overlays (a mutation, an implant) are listed by hand in `scripts/sprites/sheets.ts`.

### Redrawing the classes (in progress)

Done: all seven mutant callings, the Praetorian and the Artifex. To do: Syzygyrior, Consul, Hydrarch, then the townsfolk not yet redone (exarch, elder, tinker, armssmith, armorsmith, apothecary, farmer, herder, weaver, scavenger, lensgrinder).

How a round goes: Claude and Gemini each redraw the sprite from the same written brief (the current grid, what to keep, what to rebuild), without seeing the other's. Both go side by side with the current one, usually with a blend, and the user picks. Nothing goes in the game before that. The user's own Marauder is the style reference.

What the user has taught us:

- Draw for 16x20 from the start; never shrink a realistic figure. Head about a third of the height, with an outline no other class has.
- Give each class its own body. Do not fall back on the sloping cloak.
- The Marauder, Pilgrim, Gunslinger, Warden and Tinker are the standard. All five: turned three-quarters to the right, one solid slab on the near side, the far arm and leg only a few loose cells, a dark face with a little accent colour, proper boots. New sprites go beside those five before anyone judges them.
- Carve a dark pocket into the shape (behind a lantern, a gun hand, a flask), not just gaps around it.
- The slab need not be a cloak: a pack, a shield or a machine arm does the job.
- Two ways to miss, both tried: every part filled in with thin gutters between them (the Praetorian), and no slab at all, only scattered bits.
- Judge sprites on the game's own near-black ground, never with an outline on teal, which flatters thin gaps.
- A beak, crest or visor is a separate shape attached to a real head, not the head stretched.
- Dark holes in a hat or wrap read as eyes. Dots and dashes on a flat shape read as a face.
- Exaggerate one thing until it is nearly silly (the gunslinger's hat).
- Look at the sprite in the game first: the user may like half of it (the nomad's top half was kept).

After changing a player grid, reset its `PLAYER_SPRITE_ANCHORS` row and look at it with every mutation or implant.

## New names from this pass

- `CALLING_DEFS[id].startingSkills`, `CASTE_DEFS[id].startingSkills`: `SkillId[]`, three each, in an order they could be learned. Replaces `startingSkill`.
- `SKILL_MAX_HP`: exported, so the creation screen's HP preview counts a starting Hardy.
- Keep: `performUnlockSkill` checks scores, `grantSkill` does not. Only creation, lessons and quests may call `grantSkill`.
