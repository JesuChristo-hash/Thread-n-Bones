# The Caverns of Tob engine

These files are one engine, cut up by subject. Everything outside this folder imports from `src/utils/tobEngine.ts`, the one door; files in here import each other directly.

- **Find things by name:** `grep -rn "function performStairs" src/utils/tob/engine`.
- **A new public name** needs a line in `tobEngine.ts`. A name only the engine uses stays out of it.
- **Rules that need no game state** belong one folder up, in the pure `tob*.ts` helpers.
- **Files import each other in circles, and that is fine for functions.** It is not fine for a top-level `const` that is worked out from another file's `const` or function while loading: only `model`, `core`, `defs`, `itemTemplates` and `enemyTemplates` are safe to read that way, and they import nothing that leads back to them.
- **`MAP_W` and `MAP_H`** are live bindings. Only `core.ts` may set them (`bindMapDims`).

## The data: types, definitions and templates

| File | What it holds |
| --- | --- |
| `model.ts` | The types: tiles, items, actors, quests and the whole game state. No code. |
| `core.ts` | The ground floor: map size bindings, seeded RNG, tile tests, the log, cloneForMutation. It imports no other engine code. |
| `defs.ts` | Definition tables: skills, mutations, cybernetics, recipes, ammunition. |
| `itemTemplates.ts` | Every item template. |
| `enemyTemplates.ts` | Every creature template, and the biome table. |

## Stats, items and stock

| File | What it holds |
| --- | --- |
| `stats.ts` | What a body adds up to: attributes, AV, DV, speed, weapons, carrying weight, sight and field of view. |
| `items.ts` | An item made from its template, and weighted picks. |
| `hoard.ts` | Junk worth hoarding: salvage oddments, collector curios, floating curios, gadgets, wearables, and hash placement. |
| `merchants.ts` | Merchants: stock, purses, restocking, town essentials and the road kit. |
| `population.ts` | Who and what is put in a zone: creatures, legendaries, feuds, patrols, containers, growing things. |

## The ground: worldgen, set pieces and walls

| File | What it holds |
| --- | --- |
| `walls.ts` | Wall materials, digging, smashing and breaching. |
| `joinery.ts` | Walkable ground: what counts as reachable, and joining stairs and border pockets to it. |
| `setPieces.ts` | Towns, vaults and landmarks laid over generated ground. |
| `worldgen.ts` | The overworld and the zones: generation, and what an ending does to fresh ground. |

## New runs and Sultans

| File | What it holds |
| --- | --- |
| `chargen.ts` | Character creation: callings, castes, defects, costs and presets. |
| `newGame.ts` | CreateInitialTobState: a new run from a seed and a build. |
| `sultans.ts` | Sultans, relics, shrines, codices and secrets, and how people take to your body. |

## Quests

| File | What it holds |
| --- | --- |
| `quests.ts` | The main quest and Act II: steps, elders, places, markers, checkQuestProgress. |
| `sideQuests.ts` | Authored side quests with staggered depths, fork rewards, world perks, and legacy Far Shore guards. |
| `contracts.ts` | Paid work: offers, hunts, parcels, fences. |
| `errand.ts` | The first errand. |
| `containers.ts` | Containers: furnishing, opening, taking and storing. |

## Act III and the endings

| File | What it holds |
| --- | --- |
| `act3.ts` | Act III above ground: the news, the shard, the lease, and advanceAct3. |
| `sump.ts` | The Deep Sump: strata, hazards, seals, the Cistern-Mind and the verdict. |
| `bosses.ts` | Boss rules and telegraphs: the Cherub, the Chrome Pyramid, the vault. |
| `endings.ts` | The Pylon and its endings. |

## Towns, crime and trade

| File | What it holds |
| --- | --- |
| `towns.ts` | Townsfolk: provocation, talking, routines and services. |
| `stealth.ts` | Being noticed: shadow, spotting, noise, and lifting from pockets. |
| `crime.ts` | Witnesses, reports and theft. |
| `trade.ts` | The water ritual and barter. |
| `rituals.ts` | What a water-sib gives: lore, secrets, lessons, arts, recruitment. |

## Combat, creatures and companions

| File | What it holds |
| --- | --- |
| `combat.ts` | Melee, penetration, dismemberment, experience, and every death (handleEnemyDeath). |
| `missiles.ts` | Missile weapons and the one line-of-fire rule (checkShot). |
| `grenades.ts` | Thrown grenades and what they do. |
| `powers.ts` | Active mutations: performUseAbility. |
| `domination.ts` | Wearing another body, and coming home from it. |
| `precog.ts` | Precognition timeline anchor and Metamorphosis form exit. |
| `held.ts` | Stuns and freezing on the pilgrim: the turns they cost and the bracing after. |
| `tactics.ts` | Targeting and the combat verbs: charge, juke, disarm. |
| `creatures.ts` | How a creature takes its turn. |
| `companions.ts` | Companion orders and gear. |
| `companionArc.ts` | Tally-00: met at the Rust Wells, its two errands, the Auditor and the reckoning. |
| `golem.ts` | Raising Tob's Golem at the Pylon, what its catalyst does, and piloting it. |
| `peril.ts` | Ground about to be struck, and how companions step off it. |
| `corpses.ts` | Corpses, carrion, and Spray-a-Brain. |

## The turn, the pilgrim and the way about

| File | What it holds |
| --- | --- |
| `chemistry.ts` | Fire, acid, steam, electricity, and statuses. |
| `scheduler.ts` | AdvanceScheduler: time passing. |
| `doors.ts` | Doors: shutting, opening and breaking them. |
| `actions.ts` | The pilgrim’s basic acts: move, wait, rest, drop, pick up. |
| `travel.ts` | Leaving a zone: the overworld, stairs, screen edges, vortices and recoilers. |
| `explore.ts` | Auto-explore and pathfinding for the pilgrim. |
| `look.ts` | What the Look card says. |

## Items in use, crafting and saves

| File | What it holds |
| --- | --- |
| `itemUse.ts` | Using and wearing items. |
| `liquids.ts` | Vessels, pouring, splashing, drinking and boiling. |
| `cooking.ts` | Campfire meals. |
| `foulAir.ts` | Gas let out by broken vaults, walls and puffers, and what a wound, brine or smoke leaves in the pilgrim. |
| `recipes.ts` | Rare ingredients, learned recipes, who sells them, and where nectar and its leaf are laid. |
| `implants.ts` | Cybernetics and Becoming Nooks. |
| `growth.ts` | Spending points: skills and mutations. |
| `body.ts` | Conditions, wearable fungus, hunger helpers, and Rapid Advancement. |
| `skills.ts` | Skill actions: whom they can be aimed at, why not, what they do, and how they rest. |
| `vows.ts` | The pilgrim's one vow: swearing it, and each vow's rule where a blow lands. |
| `wildcards.ts` | Stat Drain physicker cures, Blank Faction-Rep Writs, and the Reprogrammable Recoiler (its one stall included). |
| `tinkering.ts` | Examining, scrapping, building, modding and repairing. |
| `saves.ts` | Saving, loading, checkpoints and cloud sync, and mending old saves. |
