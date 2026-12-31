# Caverns of Tob — System Rules & Invariants

Per-system rules extracted from `CLAUDE.md`. Read the heading for the system you are changing (`awk '/^## /{p=0} /^## <Heading>/{p=1} p' docs/TOB_RULES.md`). Universal rules (RNG, render-safe readers, `cloneForMutation`, `advanceScheduler`, `MAP_W`/`MAP_H`, `handleEnemyDeath`/`killPlayer`/`soakWard`, `ITEM_TEMPLATES`, `hydrateTobPayload`, LF EOL) stay in `CLAUDE.md`.

---

## Architecture & Docs

- `src/utils/tob/` modular domain helpers (original roster; additional pure helpers are cited under their system headings below): `tobActorSprites.ts`, `tobArsenal.ts`, `tobArtifacts.ts`, `tobBestiary.ts`, `tobBuilds.ts`, `tobCamera.ts`, `tobCatalog.ts`, `tobChrono.ts`, `tobCombat.ts`, `tobCooking.ts`, `tobCrime.ts`, `tobEndgame.ts`, `tobErrand.ts`, `tobFactions.ts`, `tobGadgets.ts`, `tobGuardians.ts`, `tobHistory.ts`, `tobKeymap.ts`, `tobLiquids.ts`, `tobLocalTiles.ts`, `tobLoot.ts`, `tobLore.ts`, `tobMind.ts`, `tobMutations.ts`, `tobOverworldArt.ts`, `tobPathfinding.ts`, `tobQuests.ts`, `tobStorage.ts`, `tobTime.ts`, `tobTrade.ts`, `tobVillages.ts`, `tobZones.ts`.
- `docs/TOB_SPRITE_HANDOFF.md` — class sprite redraw: house style, progress, and how a round goes; `scripts/tob-sprite-try.ts` draws drafts beside the roster and puts one in.
- `docs/TOB_PLAN_HANDOFF.md` — step-by-step plan and attachment points. `node scripts/export-tob-sprites.mjs [outDir]` draws every sprite to PNG sheets with the game's own code.
- `docs/TOB_ROADMAP.md` — phase plan from Phase 15 on, with audit findings behind each item. One phase per pass; update it when a phase lands.
- `docs/TOB_QUIRK_AUDIT.md` — verb-by-system audit and batch order; land one batch per pass with a check.

---

## Maps, Camera & Edge-Stepping

### Local Map Size (Phase 24A)
- New surface zones (towns and landmarks too) are `SURFACE_MAP_W`×`SURFACE_MAP_H` (64×40); strata are `STRATUM_MAP_W`×`STRATUM_MAP_H` (56×36) via `getZoneDims`. `LEGACY_MAP_*` (40×25) lives on only in old saves and must keep generating byte-identically.
- `cloneForMutation` rebinds `MAP_W`/`MAP_H` to its state, and so do direct UI readers (`getAutoExploreStep`, `getClickWalkPath`, `getTravelTargets`, `checkShot`); any new exported grid reader called by the UI outside an action must call `bindStateMap(state)` first.
- Every `CachedZone`, `CompressedZoneRecord`, and saved state carries `mapW`/`mapH`; read them through `getMapDims` (infers missing size from tile count; no size = 40×25).
- `buildBaseTilesForZone` takes the zone's own dims: rebuild a cached zone's base with `getMapDims(zone)`, never the live size, or its deltas land on the wrong tiles.
- Towns and landmarks are built at 40×25 and framed in the middle (`frameLegacySetPiece`); anything placed by town coordinates adds `getSetPieceFrame()`'s `ox`/`oy`.
- Creature, loose item, and container counts go through `scaleForZoneSize`. A step across a screen edge between sizes lands through `rescaleEdgeEntry`.

### Camera (Phase 24A)
- `src/utils/tob/tobCamera.ts` is pure LF (no engine import, no RNG).
- The playfield shows `VIEW_COLS`×`VIEW_ROWS` (46×23) tiles, a shape that must match its 1023×601 box because the canvas stretches to fill it and any other shape squashes every sprite.
- `getCamera` centres a whole-tile origin on the pilgrim (or on a Look/aim cursor that has left the view) and clamps it to the map; a map smaller than the view is centred with a negative origin (40×25 has a strip on each side and scrolls only two rows).
- Every playfield layer and pointer test converts through `tileToScreen`/`screenToTile`: the main canvas draws in map pixels under the camera's translate, `TobEffectsLayer` takes the same `camera` prop, and map loops are culled with `getViewBounds`. Never position playfield art or read a click with raw `x * TILE_W` outside that translate.
- The minimap draws the whole map at device pixels with rounded cell edges and frames the view.

### World Map & Far Shore
- `OW_W`×`OW_H` is 50×25. The first `LEGACY_OW_W` (40) columns are the old world and must never move (`check-tob-invariance.ts` guards them; no `--write` needed for work on the new land).
- Columns 40–49 (the Far Shore) come from `addFarShore` in `worldgen.ts`, drawn by hash from the seed and never the run's RNG; `hydrateTobPayload` gives the same land to older saves. It holds a second `frontier_village`, so never take the first one found as the starting hamlet.
- The three named landmarks are set last by `spreadLandmarks` (`LANDMARK_SITES`: region, ground, and gap; hash only, new worlds only, never on load), so they stand elsewhere in every world, Far Shore included: find one by `landmarkId`, never by coordinates.
- A new fixed town or tomb needs a row in `FIXED_SITES`. `scripts/check-tob-far-shore.ts` guards all of it.

### Edge-Stepping (Phase 24B)
- On the surface (`depth === 0`), walking off a local map's edge enters the neighbouring overworld tile's (1,1) zone one-to-one (`performScreenEdgeTransition`); the 3×3 sub-screens are retired for new ground (old sub-screen zones in saves still load and can be walked out of). Strata stay walled in.
- A crossing is refused, costing no time, at the world's edge or while a hostile is in sight (`hasVisibleHostile`).
- Crossing caches the departing zone at its own size, marks only the destination tile `visited` (copy-on-write on `overworld`), charges one overworld step less the turns already walked since the last crossing (`getEdgeCrossingTurns`: turns since `hikeSince` count toward the step, and any world-map step clears `hikeSince`; charges a dram unless the walk covered it, climate, `easeGrudges`), lands through `rescaleEdgeEntry` then snaps to the nearest free open tile within 4 (carving only as a last resort), and brings companions along.
- 64×40 surface maps open their border wherever the ground inside is open, carve 3-wide trailheads at the middle of each edge, and `joinStrandedBorderPockets` links every open border pocket to the main ground through plain walls, never through a town's frame (`check-tob-phase24b.ts` samples zones for this). None of it runs on 40×25 maps or strata.
- In the UI, held-key repeats stop at the border (`stepLocal`), so crossing takes a fresh tap, and a zone change clears the Look cursor, walk path, targeting, auto-explore, and auto-attack.

---

## Movement, Digging & Held States

### Movement & Digging (Phase 22)
- OS key-repeat is throttled in `onKeyDown` to `HELD_KEY_STEP_MS` (80ms average, and never while the last step is still unpainted); taps are never delayed, and keyup/blur reset it.
- Walking into a wall never damages it: digging and smashing go only through `performMoveOrAttack(..., forceAttack = true)` or, for a plain interior wall with a pickaxe in hand, `performBurrowStep` (steps into the gap), both reached by Ctrl + direction or the `-` Dig verb then a direction, and both landing the blow with `strikeWall`, which also makes `DIG_NOISE`.
- Blows are small on purpose (`getStrengthBreachDamage`: a plain pickaxe takes 5 on salt, 8 on stone); whole chrome needs Strength 20 (`CHROME_DIG_MOD`), a vibro pick, or acid/a charge to crack it first. `scripts/check-tob-digging.ts` guards it.
- `getWallDig` holds the dig rules (pickaxe, vault door, cracked wall, salt against STR or PV 8); the first workable wall bumped logs a hint once (`state.digHintShown`).
- A forced blow on a wall, pillar, or vault door that `getWallDig` turns away does nothing and costs no time (`getWallSmashRefusal`); walls lose HP only through `damageWallTile`, and only doors smash outside it (`DOOR_HP`).
- Anything that walks a creature must respect `pinnedTurns`.
- `getClickWalkPath` goes to the Pylon or round it, never through.

### Stuns & Freezing (`engine/held.ts`)
- Set `stunTurns`/`freezeTurns` on the player as on anyone; `advanceScheduler` spends them before the action returns (that many extra `runTurn`s), so they are always 0 between actions and a UI chip for them would never show: `getBracedTurns` is what is left to show.
- Test `isBraced(state, a)` before rolling a save or freezing solid. Anything that clears a stun should call `bracePilgrim`.
- Code that needs one turn of the world calls `advanceScheduler` once, never `runTurn`. `scripts/check-tob-held.ts` guards it.

---

## Time, Climate & Thirst

- `src/utils/tob/tobTime.ts` — pure clock/calendar derived from `state.turn` (50 turns = 1 hour, 1,200 = 1 day, turn 1 = Day 1 08:00), clock phases, overworld step durations, diurnal biome climate (ambient temp, heat-thirst multiplier, chill), and surface night-vision modifiers. Never store clock state; derive it from `turn`.
- Body temperature is clamped to `BODY_TEMP_MIN`..`BODY_TEMP_MAX`.
- Every thirst modifier is a factor of `thirstRate` in `advanceScheduler`; never add thirst per turn anywhere else.
- Glimmer hunter odds come only from `getGlimmerHunterChance` in `tobMind.ts` (20+ glimmer, level 6+).
- `scripts/check-tob-playtest-fixes.ts` guards both thirst and Glimmer hunters.

---

## Liquids, Vessels, Foul Air & Rust

### Liquids & Vessels (`src/utils/tob/tobLiquids.ts`)
- `VESSEL_DEFS`: Waterskin 16 / Alloy Canteen 24 / Glass Phial 4 / Lead-Lined Thermos 12, with per-vessel `safe` lists.
- Vessels are inventory items (`kind: 'waterskin'` + `vesselKind`, one liquid at a time); `player.waterDrams` stays the hydration/currency ledger and `actor.flasks` is a legacy pool migrated on hydrate.
- Update vessels copy-on-write (`fillVessel`/`drainVessel`), which also rename phials and thermoses for their contents (`relabelVessel`) and adjust `valueDrams` (found contents lose value as they drain; added liquid is worth `SCOOPED_DRAM_VALUE`, kept <= 1 so pools cannot be farmed).
- Show vessel text with `getVesselBlurb`, never `item.description`.
- Phase 22 `brackish_water`: counts as water to fire, lava, ice, and conduction (`isWaterLike`), but only `isPotableLiquid` (fresh `water`) slakes thirst or joins `waterDrams`. Wild pools pick their kind through `getWildWaterKind` (marsh, reef, canyon, and 3 in 4 underground pools brackish; rivers, other surface puddles, landmark wells, and `civicWater` cisterns fresh), decided from the pool's existing roll so seeds keep their layouts. Drinking it adds `BRACKISH_THIRST` and risks nausea; `performBoilBrackish` (campfire) turns it into fresh reserve at `getBoiledYield`.
- A new liquid needs rows in `LIQUID_DEFS`, `ALL_LIQUID_KINDS`, `LIQUID_ART_PALETTES`, `ALL_LIQUID_KINDS_ART`, `LIQUID_COLORS`, `DRINK_WARNINGS`, every vessel `safe` list it belongs on, and `GOLEM_CATALYSTS` (see Golem).

### Foul Air & Tainted Wounds (`src/utils/tob/tobFoulAir.ts`, `engine/foulAir.ts`)
- Words, odds, and clouds are pure in `tobFoulAir.ts`; rules in `engine/foulAir.ts`.
- Ask `isFoulAirFor(actor, tile)` (render-safe) before walking anyone into gas, never `gasTurns`.
- A new gas is a `CLOUDS` row released through `releaseCloud`, with rows in `GAS_DEFS` and `GAS_LOOK`.
- A creature whose wounds leave something is a `WOUND_TAINT` row, which the Look card reads too (`getWoundNote`).
- What is behind a wall is a hash (`ventBreach`, from `damageWallTile`), never a roll.
- The one Reprogrammable Recoiler is stocked by `stockRecoiler`.
- `scripts/check-tob-foul-air.ts` guards it.

### Rust (Phase 23, `src/utils/tob/tobRust.ts`)
- Pure module; `isRustProne` reads metal from the item name (bone, wood, leather, glass, chrome, crysteel, and gold never rust).
- `TobItem.rusted` is the only state. Penalties come from `getRustPenalty` where stats are read (`getActorWeapons`, `getMissileProfile`, `getActorAV`/`DV`, and the UI's `itemStatLine`), never baked into the item, so Phase 19 mod stats are never counted twice and a repair only clears the flag.
- Triggers go through `rustActorGear`, which draws from the RNG only when something could rust: acid pools, acid splashes and grenades, corrosive gas, Rust Wells water, and creatures in `RUST_TOUCH` (their touch and their hide). Nothing rusts with time.
- Repairs: `performRepairRust` (`RUST_REPAIR_COST` via `payTinkerCost`) and `performTownRepair` (`canScourRust` folk, `RUST_SERVICE_DRAMS`).

---

## Combat, Line of Fire, Buildcrafting & Skills

### Line of Fire (Phase 16, `src/utils/tob/tobLineOfFire.ts`)
- Pure, symmetric shot tracing. Every shot goes through `checkShot(state, shooter, x, y, style)` (`bolt`, `beam`, or `lob`; verdict `clear`, `wall`, `friend`, or `foe`); NPC bolts use `hasClearShot`.
- Never gate a new ranged attack on `visible` or `hasTileLineOfSight` alone. Aiming cursors start from `getAimCandidate`. Mental powers need only sight.
- Combat maths reads `getActorEffectiveStr`/`Agi`, never raw `attrs`.

### Severing & Displacement
- Severing odds come only from `getSeverChance` (`tobCombat.ts`); creatures sever the pilgrim's side far less often, and `limbGuardUntil` holds off a second limb.
- Anything that throws the pilgrim about at random must keep to ground they could walk to, as a Blinking Tic does (`getTicGround`): strata hold pockets sealed in plain stone.

### Buildcrafting: Bearing, Vows & Teeth (`tobVows.ts`, `engine/vows.ts`, `tobTeeth.ts`)
- **Bearing (`getBearing`):** the pilgrim's worn AV counts in full up to it, then one point in three (none under Wind, Still Mind, and Long Eye); applied only in `getActorAV`, only to `id === 'player'` (never creatures, companions, or dominated hosts), and never to skin, implants, or the Floating slot. A new source of worn AV must go through `getWornAV`.
- **Vows (`player.vow`):** one per run from `VOW_MIN_LEVEL`, sworn only through `performSwearVow`; ask `getVowRefusal` (render-safe).
- **Teeth (`src/utils/tob/tobTeeth.ts`):** `TobActor.teeth`, set in `buildTemplateEnemy` from `getSpawnDepth` and the act, is added when a blow or bolt is read, never baked into a weapon (drops would inherit it); stratum -1 in Act I and the whole surface have none.
- `scripts/check-tob-builds.ts` guards buildcrafting.

### Skills (`src/utils/tob/tobSkills.ts`, `engine/skills.ts`)
- Tables, gates, and numbers are pure in `tobSkills.ts`; rules in `engine/skills.ts`.
- A skill with `active` is used only through `performUseSkill(state, id, x?, y?)`; `getSkillRefusal`, `getSkillTargets`, and `getWinOverRefusal` run on every render (no RNG, no `nextId`), and a refusal costs nothing.
- Rests live in `actor.skillCooldowns` and lasting effects in `actor.skillTurns`, both ticked by `tickSkills`: read them where the stat is read, never bake them in.
- A skill needs one of its tree's attributes (`SKILL_TREE_ATTRS`, `SKILL_GATES`), judged on base scores by `isSkillUnlockable`; one already known is kept. A new tree needs a `FACTION_CURRICULA` teacher.
- `killPlayer` asks `refuseToDie` (Unbroken).
- A Field Turret is an `isTemporalClone` with `clonedExpiresAt`, so it leaves nothing.
- Scores can be sold down to `getChargenAttrFloor` at creation, and `getChargenAttrSpent` may be negative.
- Starting skills are `startingSkills` on each calling and caste (three each, no two sets alike), granted by `newGame.ts` through `grantSkill`, which ignores scores.
- In the UI, skills and powers share `targetingAbility`; the ids must never overlap.
- `scripts/check-tob-skill-actions.ts` guards it.

---

## Mutations, Implants & Anatomy

- `src/utils/tob/tobMutations.ts` & `src/utils/tob/tobBuilds.ts` — pure rank-scaling curves (incl. Phase 13.3: `multiple_legs`, `photosynthetic_skin`, `cryo_glands`, `corrosive_gas`, `sunder_mind`, `clairvoyance`, `mental_mirror`, `force_wall`, all active durations enforcing `+5t` cooldown floors) and dynamic anatomy sync (`grantedByItemId` + `grantedByCyberneticId`, supporting `equipment_rack` and Becoming Nook extraction via `performUninstallCybernetic`).
- **Mutation ranks:** `getBaseMutationRank`/`getMutationRank` give the rank that works now and are the only ones an effect may read; `getOwnedMutationRank` counts every rank held and `getBoughtMutationRank` the ones points paid for (at most `BOUGHT_RANK_MAX`). Rapid Advancement comes at 5, 15, 25 and so on (`isRapidAdvanceLevel`), is recorded in `mutationSurges`, and works only up to `getSurgeRankLimit(level)`; bought ranks are never held back. Charge pools follow through `syncRankPools`.
- **Floating slot:** every body with a torso has a `floating` part (Floating Nearby, never severable, never a hit location); the Ontological Anchor is worn there. Saves gain it through `seatFloatingGear` in `hydrateTobPayload`, which also moves floating gear off any other limb.

---

## Items, Tinkering, Outfit & Exotic Cooking

### Tinkering (Phase 19, `src/utils/tob/tobArtifacts.ts`)
- `fitWeaponMod` writes a mod's PV, cap, damage, and hit into the item's own stats, so never add them again when reading a weapon; read the other effects with `getItemMods`/`WeaponProfile.mods`, never `item.mod` or the name.
- A new mod needs a row in `WEAPON_MOD_DEFS` and `UI_MOD_ORDER`.
- Costs go through `getCostBar`/`payTinkerCost` (bits plus salvage by grade, `paySalvage`).
- Use `getShotsLeft`/`spendShot` for ammunition, not `ammoPool`.

### Outfit & Item Catalogue (Phase 21, `src/utils/tob/tobOutfit.ts`)
- Four rules: `volley` (fire only through `looseVolley`, which pays for and rolls each shot), `offhand` (ask `getOffhandTerms`, never hard-code the penalty or chance), `aimBonus`, and `wayfinding`.
- When a template's stats change, add a row to `ITEM_RETUNES` (`field`, `old`, `new`) so saved copies catch up through `retuneSavedItem`.
- `scripts/check-tob-cleanup.ts` fails if any weapon or armour is beaten in every way by a cheaper one (keep the catalogue clean; a disguise or elemental mod does not count as a merit there). Print dice with `formatDice`.
- Scrap Junk spares crysteel, zetachrome, and anything worth `SCRAP_JUNK_MAX_VALUE`+.
- Ask `isOneOfAKind` (`tobChrono.ts`) before copying any item.
- **Sultan relics:** each Sultan's named relic is made once per run (`createSultanRelic` records it in `relicsMinted`); a stray floor relic must pass `isFloorRelicFree` (tomb Sultans' relics lie only in their tombs).

### Exotic Cooking (`src/utils/tob/tobRecipes.ts`, `tobMatter.ts`, `engine/recipes.ts`)
- Words, prices, and sources are pure in `tobRecipes.ts` (dishes in `EXOTIC_COOK_DEFS`, `tobMatter.ts`); rules in `engine/recipes.ts`.
- The four ingredients are made only by `createExoticItem`, never added to `ITEM_TEMPLATES`.
- What a fresh body gives is `getButcherPart`; `CorpseInfo.legendary` is set in `dropCorpse`.
- `settleRecipes` (from `settleOnArrival`) lays nectar in unopened Chrome Caches and the leaf on reachable floor, by hash.
- Ask `knowsRecipe(state, kind)` before cooking or naming a dish: an unknown one is never named on screen, only hinted at. Learn only through `learnRecipe`. `getRecipeOffer` runs on every render (render-safe).
- Nectar has no `RECIPE_SOURCES` row and must never get one (it is found, not sold); it and the leaf are one of a kind (`isOneOfAKind`).
- `scripts/check-tob-cooking.ts` guards it.

---

## Overworld Art, Sprites, Local Tiles & Effects

### Overworld Art (`src/utils/tob/tobOverworldArt.ts`)
- Pure overworld canvas art (4-bit autotiling plus corner links for rivers, per-biome motifs, settlement/landmark/Ω emblems, fog, caravan tracks).
- Every biome sits on one shared ground (`QUD_MAP_GROUND`, filled once under the whole map), so a motif may spill over its tile but must never paint a full-tile backing.
- Visual variety comes only from `hashTile`/`hashUnit`; it never reads or writes sim RNG.
- Renderer tables are `Record`s over `OverworldBiome`/`LandmarkId`/`SettlementId`, so a new id fails `tsc` until it has art.
- Draw sites via `isSiteCharted`, never `tile.glyph`/`tile.color`, which leak uncharted Sultan sites.
- `CavernsOfTobScreen` caches the terrain layer by `getOverworldArtKey`; add anything new that changes terrain visuals to that key.
- Phase 22: terrain, rivers, and caravan tracks are drawn for every tile from turn 1; `visited` only lifts `UNWALKED_WASH` and draws the survey line. Never set `visited` to reveal ground (it charts Sultan sites); name a tile on screen with `getOverworldTileName`, which hides an uncharted site's name.
- Draw upright overworld art through `upright` or `squash` in `tobOverworldArt.ts` so it keeps its shape if a tile is not square.

### Actor Sprites (Phase 14.1, `src/utils/tob/tobActorSprites.ts`)
- Pure LF 16×20 Qud-style negative-space actor pixel calligraphy rasterized 1:1 to 18×22 offscreen canvases with a 4-neighbor `#05080c` contrast halo.
- Covers all 7 Mutant callings, 5 True Kin castes, 17 settlement/caravan/warden NPC roles, and 34 enemy/boss/special silhouettes (unwrapping `Clone of` and `(Legendary ...)` names). Zero runtime `tobEngine.ts` imports, strictly deterministic.
- Used by both local canvas blitting (`drawActorSpriteOnCanvas`) and SVG portraits (`ActorPortrait` / `buildActorPortraitRects`).
- Mutations, morphotypes, and implants are never drawn on the body (no shared art fits twelve different shapes); the Look card names them.
- Every creature has a `genotype`: only a calling or caste makes a pilgrim (`isPilgrimActor`). Only the legendary crown and status tints change a sprite.

### Local Tiles (Phase 14.2, `src/utils/tob/tobLocalTiles.ts`)
- Pure LF native 22×26 cached offscreen-canvas local playfield tileset matching `tobOverworldArt.ts` and `tobActorSprites.ts` (zero runtime `tobEngine.ts` imports, zero `Math.random()`).
- Covers all 11 overworld biomes + subterranean strata with dark negative-space grounds and deterministic micro-variation, 4-bit cardinal (+ diagonal corner) autotiling for liquids (with civic cistern curbs), cavern/masonry/chrome/salt/sanctum walls, hut walls, fences, and hedges, multi-variant flora/harvestables, open/closed containers, settlement props, oriented doorways, and haloed ground items.

### Cosmetic Effects (Phase 16, `src/utils/tob/tobEffects.ts` & `src/components/TobEffectsLayer.tsx`)
- Cosmetic motion on a second canvas over the local map. Reads `recentPopups` and `recentShots` (add one with `noteShot`; both transient, cleared in `cloneForMutation`, never saved); variety comes from tile hashes, never sim RNG.
- Must keep working with motion off (localStorage `tob_motion`), when popups stand still. A popup starting `-<number>` also flashes its tile.

---

## UI, HUD, Character Window, Equipment & Title

### Keymap & Playfield Input (`src/utils/tob/tobKeymap.ts`)
- Key remapping works as swaps over physical keys (localStorage `tob_keymap`). `onKeyDown` reads the translated key everywhere except the pack, trade, Go To, and Remap windows.
- A new letter command needs a row in `REMAPPABLE_KEYS`. Every letter is taken; `-` is Dig (Phase 22), and physical `[`/`]` are reserved for the character window's tabs.
- The playfield key handler blurs a focused button before acting (Space and Enter would otherwise press it too); keep it ahead of any new key branch.

### Title Menu (`TobTitleScreen`, `tobTitleArt.ts`)
- Keeps to a left column so the painting shows; its lights (`.tob-title-*` in `src/index.css`) sit at stage pixels on that painting, so a new picture means moving them.
- Picture is `tob_title.webp` (`tobTitleArt.ts`), fetched with the mode's code and held for by the screen cover; `tob_bg.jpeg` is the full-size original.
- A new row goes in `RowId`, `rows`, and `hints`. `TobSaveMeta.look` draws the saved pilgrim beside Continue and is missing from older saves.

### Character Window & Afflictions (Phase 22)
- Skills, Equipment, Tinkering, Journal, Quests, Reputation, Afflictions, and Message Log are tabs of one shell (`CHAR_TABS`, each a view of an `activePanel`).
- Open tabs with `openCharTab`/`toggleCharTab`, never by setting panel booleans; I, K, J, and F go straight to their tab; `[`/`]` cycle; every tab's frame is `max-w-[1100px] max-h-[640px]` with `renderCharTabs()` as its first child. A new info screen is a new `CHAR_TABS` row, not a new modal.
- Top-bar effect chips and the Afflictions tab are both drawn from `getEffectRows` (`src/components/tob/tobEffectRows.ts`, render-safe): a new status needs a row there saying what it does, how long it lasts, and what cures it, and every line must match the rules (`scripts/check-tob-afflictions.ts`).

### Equipment Tab (Phase 23, `src/utils/tob/tobEquipment.ts`)
- Pure module: `getBodyRegions` lays out the body diagram (Head, Face, Body, Back, Arms, Hands, Feet, Floating, Missile, Thrown; extra limbs join the region of their slot) and `getPackSection` files the pack under `PACK_SECTIONS` (quest goods always go under Quest Items).
- Enter or a click on an item opens the centred popup (`invPopup`; actions built by `popupActions`, each with a one-letter hotkey). Pack shortcuts still work without it: F fill, D drink, P pour, S splash, X scrap, R reverse engineer, E use/equip, G drop.
- `[`/`]` and K/J are blocked while the popup or the swap list is open; a new popup state must join both checks and the keyboard effect's deps.
- `performDropItem` is the only drop.

### Look Card (Phase 22)
- Hover/Look card shows a 56px `ActorPortrait`, attitude (Friendly/Neutral/Hostile from hostility and standing), faction, difficulty (`getThreatRating`'s own labels), HP/AV/DV/MA, wielded weapons (`formatDice`), worn gear, mutations, implants, severed limbs, and status chips. Liquids say whether they can be drunk.

### Action Bar & HUD (Phase 13.4, 15)
- `src/components/TobActionBar.tsx` — bottom action bar: a 10-column grid, always two 20px rows (ability slots 1–9 + Wait; Target x2, Attack, Auto, Fire, Stance, Charge, Juke, Disarm, Sprint). Every cell is an `ActionCellSpec` (key, label, status). Never add a one-off button: a new command is another cell, its label at most 10 characters, and a new active mutation needs a row in `ABILITY_BAR_LABELS`.
- Tob HUD: fixed heights inside the 1280×720 stage — vitals ribbon 26px, attributes/status chips/`NavPill` keys 22px, inspect or `targetPrompt` line 20px, action bar always 50px, sidebar 256px (local maps only: the overworld map takes the full width, which is why it is 50 columns). Only the pilgrim name, zone name, and the target's name may truncate.
- `pushLog` drops the doubled article from names such as "The Cistern-Mind".

---

## Containers, Dialogue, Towns, Roads & Crime

### Containers (Phase 23)
- Bumping a container calls `openDungeonContainer`, which marks it `opened`, keeps its `loot`, and sets `state.openContainer` (`{x, y, zoneKey}`). Opening owned stores is judged as theft once, at opening.
- Read the window through `getOpenContainer` (null once out of reach or in another zone) and change it only through `performTakeFromContainer(state, id | 'all')` and `performStoreInContainer`. Both are copy-on-write on the tile and its `container`, and each costs one action.
- Contents persist through the zone cache and saves. `openContainer` and `activeTalkNpcId` are never saved. UI: `TobContainerWindow`.

### Dialogue (Phase 23)
- Bumping a friendly NPC sets `activeTalkNpcId`, never `activeTradeNpcId`.
- `TobTalkCard` lists up to nine numbered choices, Trade last. Trade appears only when `canTradeWith` is true (merchants), and opens through `performOpenTrade`. `performLeaveTrade` returns to the card and `performEndTalk` closes both.
- Anything that ends a conversation (provocation, leaving the zone, recruitment) clears both ids.
- `getContractOffer`, `getTownAdvice`, and `getTownRepairQuote` run on every render (render-safe).

### Towns, Step-Past, Elders & Road Kit (`tobRoadKit.ts`)
- Anyone peaceful except a companion, a boss, an elder, or a trader in town can be stepped past from the talk card (`canStepPast`/`performStepPast`), by a mute pilgrim too: anyone who never moves and is not in a town must stay passable.
- All townsfolk are `merchants`, so Water Guild standing below 0 shuts every town and elder at once: ask `getTownGrudgeDays` (render-safe) and say it with `describeTownGrudge`.
- A town without a living elder gets one in `seatNewElder` (`tookElderSeat`, called from `settleOnArrival`), so ask `isTownElder`, never the `mayor-` id.
- `src/utils/tob/tobRoadKit.ts` (Phase 21) — early-game kit, wares every settlement must stock (`TOWN_ESSENTIALS`, kept by `stockTownEssentials` at worldgen and restock), and the words that teach them. `getRoadKit` and `getTownAdvice` are render-safe. Pass the tile to `getOverworldLostChance` so `isSandEdge` counts.

### Roads & Standing (Phase 17, `tobCrime.ts`)
- Any forced stop on the overworld sets `roadCalm`; `roadOffer` is an optional sighting that only `performEnterHere` opens and `performPassBy` or the next step clears. UI code calls `performEnterHere`, never `performEnterZone`.
- Ordinary kills go through `getKillRepCost`; `easeGrudges` must run wherever `turn` advances.
- **Personal grudges:** a townsperson's own `provoked` cools on arrival (`coolTownGrudges`, from `settleOnArrival`) `PERSONAL_GRUDGE_DAYS` after `provokedAt`, only while their people bear no grudge (`canGrudgeCool`): never for an Oathbreaker, a bounty warden, a boss or a guardian. Provoke through `provokeActor`, or set `provokedAt` beside `provoked`. `tradeRefused` never cools. `getPersonalGrudgeDays` is render-safe (Look card, failed talk-down). `scripts/check-tob-grudges.ts` guards it.

---

## Quirk Systems

From `docs/TOB_QUIRK_AUDIT.md` (Phase 2, batches 1–8):

- **Batch 1 — Companion orders & dominated kin (`scripts/check-tob-quirks.ts`):** Companion orders cycle with `performToggleCompanionHold` (follow, hold via `holdZone`, stand down via `standDown` — note: on screen the order label is `yield`, never `stand_down`); read them with `getCompanionOrder`. Companion targeting filters out an open runaway hunt's quarry unless it is the locked target. A dominated host's kin are not hostile (`isKinOfHost`, checked inside `areActorsHostile`, never for bosses or guardians, ended by `provoked`) and trade places when bumped.
- **Batch 2 — Fire (`src/utils/tob/tobFire.ts`, pure, no RNG):** Oil catches at once in `tickChemistryAndStatuses`; everything else catches from `getFuel` (undergrowth only on jungle and grove surfaces, `isUndergrowthHere`) when a neighbour is down to `FIRE_SPREAD_AT`, and burns out through `burnOutTile` (`burnOut` plus `survivesFire` for container loot). `TileCell.scorched` never burns again; it is drawn in `tobLocalTiles` and is part of the floor cache key.
- **Batch 3 — Feuds (`src/utils/tob/tobFeuds.ts`, pure, hash-only):** `placeFeud` runs in `populateStratum`; which feud, where, and who are hash-only, but its fighters are built with `buildTemplateEnemy`, whose small rolls (energy, drams) draw the run's RNG (leave it: changing it moves later rolls on existing seeds; new hashed placements use `buildHashedEnemy`). Band members carry `feud` (`rival`, `key`, `waiting`). While `waiting`, `areActorsHostile` lets only the player side count as a foe, and `takeNpcTurn` holds them until the pilgrim is within `FEUD_WAKE_RANGE` or one is hurt. Feud aid is paid in `handleEnemyDeath` through `getFeudAid` into `state.feudAid`.
- **Batch 4 — Teaching & Arts (`src/utils/tob/tobTeaching.ts`, `src/utils/tob/tobArts.ts`, pure, hash-only):** Ask `getLessonsFrom(state, npc)` (render-safe) for what a water-sib teaches; `performRitualLearnSkill` and `performRitualLearnSchematic` refuse anything not in it. A new faction needs a `FACTION_CURRICULA` row. Each rule in `ARTS` is applied where `hasArt` is asked (AV/DV, move speed, weapon skill bonus, `rustActorGear`, thirst rate, lost chance, the player's bleed tick), so change both together. Trials are `TobQuest` kind `trial` (`artId`, `baseline`), counted by `getArtDeedCount` in `checkQuestProgress` and closed in person like contracts; `getArtOffersFrom` is render-safe.
- **Batch 5 — Verb collisions (`src/utils/tob/tobCollisions.ts`, pure, hash-only):** `TobItem.stolenFrom` marks stolen goods and is cleared only by a fence (`performFenceStolenGoods`) or by storing them back with their owners; never clear it elsewhere. A burned or melted guarded store spills through `spillStore`, which keeps floor goods owned. Anything that hides sight asks `isSightBlocked` (opaque tiles and `steamTurns`), never `isOpaqueTile`, except shot tracing. `getTownFence` and `getStolenGoodsOffer` are render-safe. A crime in a dominated host goes on the host (`blamesHost`), never the pilgrim.
- **Batch 6 — Noticing, routines & lifting (`src/utils/tob/tobStealth.ts`, pure, hash-only):** Creatures' first sighting goes through `getNpcSpotRange` and witnesses through the same `getSpotRange` (never a dice roll per tick); noise only through `makeNoise`. Town routines are derived from the clock (`getRoutineOf`, render-safe); only `post` and `asleep` are stored, and arrival work goes in `settleOnArrival` (called beside every `'stairs'` arrival sound). Lifts go through `performLift`; `getLiftRefusal`/`getLiftOdds` are render-safe. Never lift from `shopStock`. `waterBondCount` never goes down; a caught lift sets `bondBroken`, which refuses the ritual for good.
- **Batch 7 — Reactions (`src/utils/tob/tobReactions.ts`, pure, hash-only):** Body standing (`getBodyStandingWith`) is added only where people choose how to deal with you (trade terms, `getSellerStanding`, art gates), never to `buildEffectiveFactionRep` or hostility. `getBodyRemarkFor`, `canTalkDown`, `getTalkDownOdds`, `getMindPullRefusal`, `getMindPullOdds`, and `canReadSlateHere` are render-safe. Batch 7 added no talk-card row: the mind-pull takes the advice slot, and the talk-down replaces the card for the provoked; keep it that way.
- **Batch 8 — Corpses & Spray-a-Brain (`src/utils/tob/tobCorpses.ts`, `src/utils/tob/tobAnimate.ts`, pure):** Whether a death leaves a corpse is `leavesCorpse` (hash, no RNG; only the item id uses `nextId`); freshness is derived from `corpse.diedTurn` (`getCorpseFreshness`, render-safe); throws go through `performThrowItem` (grenades and corpses); carrion feeding runs through `feedOnCarrion` in `takeNpcTurn`. `FEATURE_ANIMATION`/`KIND_ANIMATION` are `Record`s, so a new `TileFeature` or `TileKind` needs a row saying what it wakes as or why it refuses. Spraying goes only through `performSprayABrain(state, itemId, dx, dy)`; `getSprayRefusal` is render-safe and a refusal costs nothing. What wakes is `newly_sentient` and independent (never a follower); `animated.rooted` refuses beguiling, domination, and recruitment; a Risen body crumbles at `animated.crumblesAt` through `handleEnemyDeath`.

---

## Habitats, Companions, Tally-00 & Golem

### Habitats (Phase 17, `src/utils/tob/tobHabitats.ts`)
- `CREATURE_HABITATS` weights every creature by biome (1 or more = native, `any` = elsewhere) and feeds zone spawns (`getHabitatWeight`), ambushes, and sightings (`isRoadNative`).
- A new creature needs a row here, a sprite in `tobActorSprites.ts`, and a blurb in `tobLore.ts`.
- The only ranged role is `skirmisher` with `rangedRange`, plus an optional `bolt`.

### Companions (Phase 18, `src/utils/tob/tobCompanions.ts` & `src/components/TobCompanionWindow.tsx`)
- Companion gear window opens with `'`. Every change to a companion's pack goes through `performGiveToCompanion`, `performTakeFromCompanion`, or `performPassAmmo`, which re-dress it with `refitCompanion`; never set a companion's `equipped` by hand.
- A new creature without hands needs a row in `HANDLESS_CREATURES`.
- List companions with `getCompanions` (skips holograms, `aiRole: 'decoy'`). A companion shoots only from its own `ammoPool`.
- Any code that kills actors must end in `handleEnemyDeath` or `clearBlastDead`, or companion gear is lost.
- A summoned actor needs every field a turn reads (`naturalWeapon`, `quickness`, `baseAV`, `baseDV`, `bodyParts`).
- `populateStratum` must never keep followers: every caller places its own with `placeRetinueNearPlayer`, or they double.
- Followers step off announced blows and vents through `stepOffPeril` (`engine/peril.ts`): a new telegraph must show up in `getTelegraphedTiles` or they will stand in it.
- Once `taughtWardUnbind` is learned the pilgrim's side spares the Cistern-Mind until it is marked or `struck`: ask `isMindSpared` in any new way companions hit things. On screen the order is `yield`, never `stand_down`.

### Tally-00, Writs, Golem & Visions (Steps 2, 5, 7)
- **Tally-00 & errands:** waits at the Rust Wells and joins at `robots` standing 0 (`TALLY_MIN_ROBOT_REP`); a Fugitive bypasses it (off the ledger too). Returns from repairs only through `returnTally` (from `settleOnArrival`). Both errands are done by standing somewhere, never by a talk-card click: the reading at any `isSlateReadingSpot` (`advanceTally`), then Reckoner-9, placed by `placeReckoner` with hashed draws only, on the first unvisited stratum -2 to -4. It keeps `auditTruce` until provoked; words go through `performFaceReckoner` (`getReckoningTerms` is render-safe). `settleReckoning` is the only way the arc ends, and Tally-00 dies for good only in that fight.
- **Reputation writs:** `performUseRepWrit` (`REP_WRIT_BONUS`) come only from `findShrineWrit`, `findRelicWrit`, and the one ever stocked (`stockWrit`); one per faction, `getWritRefusal` is render-safe.
- **Golem cockpit & recipe:** while piloted, the pilgrim's body is `state.domination.cockpit`, in no roster: read it through `getPilotBody`/`getOriginalBody`, never by looking for `originalBodyId` in `enemies`, and never let anything outside target it. Water and hunger cross the hatch through `carryProvisions`. `performAssembleGolem(state, recipe)` works only at an open Pylon prompt and spends all four parts; `getGolemStores`, `getGolemBar`, and `previewGolem` are render-safe, stats come only from `getGolemStats`, a new liquid needs a `GOLEM_CATALYSTS` row, and no Golem code may add HP or AV elsewhere.
- **Precognition visions:** zone caches hold `Uint8Array`s, so a snapshot goes through `freezeAnchor`/`thawAnchor`, not plain JSON.
- `scripts/playtest-tob-companion.ts` and `scripts/playtest-tob-golem.ts` play them; `BotOptions.watch` checks a rule after every action. Verbs still without UI are listed in `docs/TOB_HANDOFF.md`.

---

## Quests, Errands, Contracts & Sultan Secrets

### First Errand (`src/utils/tob/tobErrand.ts`)
- Text for the first errand (one per starting settlement). State lives in `tobEngine.ts` as a `TobQuest` of kind `errand` (1 spoken, 2 item in hand, 3 returned).
- While `getErrandHere(state)` is true, that stratum gets no legendary, no glimmer hunter, and nothing rated Risky or worse: keep new spawns behind the same check.

### Quests (Phase 20, `src/utils/tob/tobQuests.ts`)
- Main quest words, steps (`MAIN_STEP`), and pure contract maker `draftContract`; state stays in `tobEngine.ts`.
- Offers come from `getContractOffer` (render-safe). Quests with a giver (`homeX` set) pay only through `talkToQuestFolk` -> `completeQuest`; never set `completed` by hand.
- Ask `getQuestPlace`/`getQuestTask`/`isQuestReady` for where, what, and whether done; markers (`getQuestMarkers`) are drawn by `drawOverworldMarkers`, outside the cached terrain layer, and must never show an uncharted tomb.
- Put a quest's item or pack in the world through `placeContractThings` (on arrival, not at worldgen).
- `state.sultanNames` remembers relics read even after they are sold; `state.cherubBroken` means no further Cherub spawns.
- A new quest kind needs a case in `checkQuestProgress`, `getQuestPlace`, and `getQuestTask`.

### Contracts (Side Work)
- A parcel is paid by its recipient on delivery (`isQuestReady` is never true for `deliver`).
- A hunt's pack is placed on arrival by `placeContractThings`: the den keeps 10+ tiles from any legendary, boss, or guardian that would prey on it, and the pack drives off predators within 12 first, then the nearest others. Only the pilgrim's kills count (`noteQuarryKill`); a quarry killed at its den by anything else restocks the den out of sight up to what is owed, at most `HUNT_DEN_REFILLS` times (`TobQuest.refills`).
- Alternate routes: beguiled or recruited quarry counts (`noteQuarrySpared`; runaways pay `sparedBonus` each); a recovery may be `carried` by a fair, reachable creature (preferring one with nothing hostile within 8, never within 10 of a legendary, boss, or guardian; may be peaceful) or on a `stall` in another town (quest goods survive restock and spill on the merchant's death); parcels open (`PARCEL_CONTENTS`, `performOpenParcel`; noticed ones pay half) or go to a `fence` (`performSellToFence`); Clairvoyance sounds within `SCRY_SOUNDING_REACH`; codices count as rubbings (`codicesRead`).
- `getFenceOffer` and `canOpenParcel` are render-safe.
- `scripts/playtest-tob-contracts.ts [seed] [level...]`, `scripts/playtest-tob-contract-routes.ts`, and `scripts/check-tob-contracts.ts` guard them.

### Sultan Secrets (`src/utils/tob/tobSecrets.ts`)
- Pure module: each Sultan has two deeds and five secrets (`SECRET_KINDS`: two of its domain, its relic's pull, its tomb, its fall).
- Lines are picked by slot from `getSecretSalt(seed)` so none repeats within a run, and the relic line states a real rule (+100 effective standing).
- Read them through `getSultanSecretsIn` and `getNextSecretFrom` (pure: no RNG, no `nextId`); the tomb secret charts the site through `revealHistoricSiteForSultan`.
- `scripts/check-tob-secrets.ts` guards it.

---

## Main Questline, Bosses & Act II

- **Parts & Pylon:** Act II's parts are set down on arrival by `placeAct2Parts` (from `checkQuestProgress`) whenever they are nowhere in the world, so never place them at zone generation. Every Pylon ending needs `getPylonMissing(state)` empty (Act II at PYLON, both parts, the Fourth Name); the modal reads the same helper.
- **Guardians (`src/utils/tob/tobGuardians.ts`):** Each part is carried by an `isGuardian` actor (always hostile to the pilgrim's side, never `isBoss`, left alone by the wild as bosses are) set by `placeAct2Parts`. Its marked blow, teeth, and health are a row in `GUARDIAN_BLOWS` (pure, keyed by actor id), marked and landed by `markGuardianBlow`/`landGuardianBlow` (`engine/bosses.ts`); measure thin-armoured builds (Consul, Hydrarch) after touching the numbers. How hard careless play is punished is set by how long these fights and the Cherub's (`CHERUB_HP`) last: a short one asks nothing of anybody. Every blow landed through `landMarkedBlow` (the Reaping and the guardians') counts only one point of AV in `MARKED_BLOW_AV`; the Look card says so from `MARKED_BLOW_NOTE`. `scripts/check-tob-guardians.ts` guards it; an actor's pack spills on every death, `clearBlastDead` included.
- **Fourth Name:** comes only through `unlockFourthName(state, line, path)`: two water-bonds (`waterBondCount`), the identified slate beside a shrine or Becoming Nook (`isSlateReadingSpot`), or `performRitualBuyFourthName` (`FOURTH_NAME_PRICE`; `getFourthNameRefusal` returns `'Not now'` when the choice should be hidden). Kills never give it.
- **Bosses & Cherub:** `isBoss` actors are always hostile to the player side, whatever their faction's standing. Bosses and other NPCs ignore each other unless a grudge makes it personal, and the Cherub takes no harm from burning or acid ground, so nothing breaks Act I for an absent pilgrim. `restoreLostCherub` repairs old saves where a Cherub left outside `handleEnemyDeath`. The Cherub's Gilded Reaping is a one-turn telegraph (`windup` on the actor, read through `getTelegraphedTiles`); a new boss burst should telegraph the same way.
- **Chrome Pyramid:** a zone holds at most two Chrome Pyramids (one in the Cherub's Sanctum). Its Swarm Rack uses `windup` (a 3×3, `PYRAMID_LOCK_TURNS` = 2); a salvo at the pilgrim's side (`windup.atPilgrim`) opens its own forcefield and, past `PYRAMID_RACK`, costs it hull (`payForSalvo`). Its shield rests `PYRAMID_SHIELD_REST` turns once down (`shieldDownAt`). Its salvo (`PYRAMID_SALVO_DAMAGE`) and the field that folds whoever it strikes at arm's length (`distortNeighbour`, `PYRAMID_DISTORTION`) ignore armour on purpose; a Force Bubble stops both, and it cannot be parleyed, won over, or beguiled.
- **Stairs & vaults:** new-size maps join their arrival to their down-stairs (`joinStairsToArrival`); the stratum -5 vault puts back any stair it was carved over.
- **Fire attribution & lock forcing:** fire carries who lit it: set `TileCell.fireBy` wherever a creature lights a tile and clear it wherever the pilgrim does; burn deaths are attributed through `getFireKiller`. Forcing an owned container makes `LID_NOISE` before the theft is judged (`getSleepersInEarshot` is render-safe).
- **Ending consequences (`src/utils/tob/tobEndings.ts`):** pure, hash-only; touch only surface zones generated afterwards, through `applyEndingToFreshZone` at the top of `populateStratum`. Brine drinking asks `drinksBrineClean`. An ascended run cannot be dismissed (`performDismissVictory`).

---

## Act III

### Groundwork (`src/utils/tob/tobDeeds.ts`, `scripts/check-tob-act3-groundwork.ts`)
- Later deeds and the water-lease are pure in `tobDeeds.ts`, drawn only from `hashSeed(seed + ':deeds')` by `layerLaterDeeds` (after worldgen and in `hydrateTobPayload`), never from the run's RNG; bump `DEEDS_VERSION` when the pools change. No deed names the Counter-Signatory whole (`state.lease`).
- Ask `isCherub`, never `isBoss`, for anything that is the Cherub's own (Reaping, names, conduit, victory, `cherubBroken`); `isBoss` is only the generic boss rules, and a new boss needs a `BossId`.
- Every telegraph sets `windup.firesAt`; read it through `getStrikeTurn`/`getTelegraphs`.
- The Deep Sump (`deep_sump`) is charted only through `chartDeepSump`, on a tile from `pickDeepSumpTile` that has never been cached; never place it at worldgen.

### Weir Slice (`src/utils/tob/tobSump.ts`, `scripts/check-tob-act3-weir.ts`)
- Words and numbers in `tobSump.ts` (pure); state in `state.sump` (`SumpState`), replaced copy-on-write through `patchSump`, never mutated.
- The chime is set only by the Weir ending (and hydrate for old Weir saves); `advanceAct3` (in `checkQuestProgress`) charts the Sump, opens the `act3` quest, places the audit on first arrival, and opens seals.
- The Sump's layout is drawn on the 40×25 frame (`SUMP_LAYOUT`; read it on the live map through `getSetPieceFrame`), and `joinStairsToArrival` must keep skipping `deep_sump`.
- `auditTruce` actors are at peace with the pilgrim's side until provoked (`areActorsHostile`) and hold post in `takeNpcTurn`; the cordon (`checkSumpCordon`) uses fixed sight, never a roll.
- Seals are bumped through `workSumpSeal` in `performMoveOrAttack`; the Pressure Gate is furniture so it cannot be bashed, and its room's walls stay plain stone so it can be dug round.
- The name comes only through `resolveCounterSignatory` (three fragments, two with `canReadSlateHere`, or the folio); `getClearanceOffer`, `getSumpSeals`, and `getKnownCounterSignatory` are render-safe.

### Sump Strata (`scripts/check-tob-act3-sump.ts`)
- The three strata under `deep_sump` are fixed 56×36 plans (`getSumpPlan`, built by `buildSumpStratum` in `applyArchitecturalSetPieces`); ask `getSumpStratumHere(state)` which one you are on.
- Spawns there read `getSpawnDepth` (depth + `SUMP_DEPTH_OFFSET`), never `state.depth`, which stays the stratum's own; outside the Sump it is identical, so keep it that way.
- The Spillway's feud is forced through `placeFeud(..., SPILLWAY_FEUD)` and must stay out of `FEUDS`.
- Hazards tick only in `tickSumpHazards` (vents, rust mist `mistTurns`, sanctum sluices); the Governor takes damage only through `damageGovernor`.
- The Cistern-Mind is `bossId` `cistern_mind` (ask the id, never `isCherub`), acts through `runCisternMind`, and is silenced only by `handleEnemyDeath` (`broken`) or the console in `workSumpSeal` (`override`); `sump.mindSilenced` keeps it from respawning. It is anchored against vortices (`isAnchored` in `stepSpaceTimeVortices`): no single thrown item may settle it. Its strikes are `windup` telegraphs with `firesAt` two turns on.

### Verdict (`scripts/check-tob-act3-verdict.ts`)
- The Verdict Console opens `verdictPromptOpen` once `sump.mindSilenced` is set; the verdict is given only through `performResolveVerdict(state, 'ratify' | 'shatter')`, whose refusals come from `getVerdictRefusal` (render-safe, like `getVerdictLedger`).
- Ratify needs the Null Name and sets `sump.ledger` by effective Templar standing (`getLedgerHolder`). A verdict stills `tickSumpHazards`.
- Shatter's world effects are read where they apply (`applyEndingToFreshZone`, `pyramidCap`, `cherubBroken`, the audit's departure at the top of `advanceAct3`, which runs even after Act III is closed); show only what `VERDICT_CONSEQUENCES` says the rules do.

### Flood (`scripts/check-tob-act3-flood.ts`)
- Ask `isFloodRun(state)`, never a sump flag, for which branch a run is on.
- The Flood's Sump is the Weir's layout redressed by `dressFloodIntake` from `applyEndingToFreshZone` (never in `generateStratumMap`, whose base must not depend on the ending) and tenanted by `placeFloodBand`.
- `TobActor.holds` keeps an actor at a tile through `keepHeldPlace`, which must run after `feedOnCarrion`; `plugOpen` is set under the Flood only by `openFloodThroat`.
- Standing backlash is `declareAnathema`, once; refused services ask `isShunnedByTowns` (render-safe). Read verdict texts through `getVerdictOutcomeOf(state, v)`, never from `ledger` directly.
- A creature named `"Name (Base)"` takes its base's sprite, appetite, and rust touch.

### Fugitive (`src/utils/tob/tobFugitive.ts`, `tobUnlocks.ts`, `scripts/check-tob-act3-fugitive.ts`)
- Words and numbers in `tobFugitive.ts` (pure, hash-only); the unlock is `tob_unlocks_v1` in `src/utils/tob/tobUnlocks.ts`, which nothing that saves or wipes a run may touch.
- `CharacterBuildConfig.fugitive` starts one (only the screen asks for the unlock) and sets `state.fugitive`; ask `isEvicted(state)` for what ends with the verdict.
- `TobItem.bound` is the shard (`shard`, `spent`, `seal`): never unequipped, swapped, dropped, or cloned; change it only in `performResolveVerdict`, through `findBoundPart`.
- Machine standing is held every turn by `keepLedgerTerms` (capped while evicted, 250 after Usurp), and `buildEffectiveFactionRep` ignores disguises and relics for robots while the shard is worn.
- Purge Patrols, cordon drones, and sentries are built with `buildHashedEnemy`, which leaves the run's RNG alone.
- The Pylon's `breach` is theirs only and opens Act III the same turn.
- Usurp's `ledgerSworn` machines share the pilgrim's enemies (`areActorsHostile`; never bosses or guardians); orders go through `performOrderMachine`; brackish water is drawn fresh where `bearsSeal` is asked.

---

## Saves, Checkpoints & Bots

### Saves & Checkpoints
- Roleplay checkpoints live in IndexedDB (slot `checkpoint`), written from the same payload as the main save (`saveTobGame(state, true)`); never put a whole state in `localStorage`, which a 64×40 run overflows. `loadTobCheckpoint` is async.
- All saves and checkpoints load through `hydrateTobPayload` (migrates legacy `actor.flasks`, `addFarShore`, `seatFloatingGear`, `layerLaterDeeds`, `retuneSavedItem`, and old Weir chimes).

### Bots & Benchmarks
- `scripts/tob-pilgrim-bot.ts` (`Pilgrim`; `assist` starts each action at full health so only quest logic is tested). `Pilgrim.fetchAct2Part` and `Pilgrim.readSlateAtShrine` are the single shared copies called by questline and route scripts. `stepToward` goes round terrain (`findDetourStep`, 6 steps, or toward the nearest reachable tile when further; no RNG) but still queues behind creatures.
- `scripts/tob-bot-tactics.ts` (pure, no engine import): `Pilgrim.fight()` dodges a telegraph, then triages (tonic worth the beat, Force Bubble, away over known stairs), then shoots (`checkShot` clear or foe, turrets and skirmishers first), then melees; quiet moments equip strict upgrades and keep water up.
- `scripts/tob-bot-kitchen.ts` (`bot.kitchen`), called from `explore()` and `goTo()`: a new dish, ingredient, or source needs a line there, and its counts print in every bench row.
- `scripts/tob-bot-builds.ts`: drives build progression; `PILGRIM_BUILD=0` plays the same body with no vow, skills, or mutation ranks (meant to lose most honest runs: measure both arms after any balance change). `PILGRIM_POWERS=0`, `PILGRIM_ACTIONS=0` (`useSkill`), and `PILGRIM_WITHOUT=gear,points,tonics,shots,cooking,vaults` ablate crutches.
- Runners:
  - `scripts/playtest-tob-questline.ts [seed] [preset] [honest]` (`act1` stops after Act I; `bench [runs] [preset]` prints one honest line per seed) & `scripts/playtest-tob-routes.ts [scenario|all] [seed]` (guarded by `scripts/check-tob-questline.ts`).
  - `scripts/playtest-tob-act3.ts [seed] [honest] [fugitive] [preset=id] [branch...]` (`ROUTES`); `STUCK` is a bug in the game or bot, `DIED` is a fight.
  - `scripts/playtest-tob-oddroutes.ts [route|all] [seed] [honest]` (staged gifts labelled in milestones; `STUCK` is a bug).
  - `scripts/playtest-tob-bench.ts --skill=expert,careless,newcomer` (`PILGRIM_HEED=0.5` heeds half its warnings). Target: expert wins 80–90%, careless about half, newcomer seldom; an expert that never loses means the game has gone soft.
