# CLAUDE.md — Sacrificial Scales / Caverns of Tob

## Project Overview
Browser-based React + TypeScript + Vite + Tailwind CSS game suite (`Sacrificial-Scales`) with procedural Web Audio (`ChiptuneAudio`) and Supabase integration.
- **Core mode:** *Sacrificial Scales* (retro tabletop roguelike deckbuilder).
- **Primary active development:** *Caverns of Tob* — a deep systemic traditional roguelike inspired mechanically by *Caves of Qud* (limb trees, AV/DV/PV penetration math, water economy, faction rituals, seeded Sultan history, mutations/cybernetics, tinkering).
- **Other modes:** *The Megastructure*, *Sacrificial Pit*, *Bone Stud*, multiplayer word game, and RTS prototypes. Do not break shared shell/audio/routing hooks when working in a single mode.

## Creative & Scope Guardrails
- *Caverns of Tob* is original work mechanically inspired by *Caves of Qud*, not a clone. Match Qud's systemic depth and interlocking mechanics; keep prose, lore, item flavor, and worldbuilding original to Tob.
- Respect active phase/segment boundaries. Do not drive-by refactor unrelated systems or adjacent planned segments.

## Git & Dual-Environment Workflow
The repo is worked on from two environments: a local home clone and GitHub Codespaces, using `main` as the single handoff point.
1. **Always run `git pull` before starting work** so local/Codespaces states stay synced.
2. **Commit straight to `main`** unless explicitly asked to branch.
3. **Never mix source edits and `dist/` in the same commit:**
   - First commit source changes with a clear conventional commit message (`feat:`, `fix:`, `refactor:`).
   - Then run a clean build and commit `dist/` separately as `chore: sync stable build`.
4. **If `dist/` conflicts after switching machines:** do not manually resolve minified bundles—discard the conflict (`git checkout --theirs dist/` or reset) and regenerate cleanly with `npm run build`.

## Verification Gate (Required Before Every Commit)
Always run:
```bash
npx tsc --noEmit && npm run build
```
Zero TypeScript errors, zero Vite build failures.

For Caverns of Tob engine/math/spawn changes, also run a quick Node verification script exercising the changed formulas or edge cases (e.g., low vs. high stats, Monte Carlo loot rolls) before committing.

## Architecture & Key Files (Caverns of Tob)
- `src/components/CavernsOfTobScreen.tsx` — monolithic UI/canvas/modal host (~7,500+ lines).
- `src/utils/tobEngine.ts` — central simulation state, turn loop, actions, and worldgen.
- `src/utils/tob/` — modular domain helpers (`tobActorSprites.ts`, `tobArsenal.ts`, `tobArtifacts.ts`, `tobBestiary.ts`, `tobBuilds.ts`, `tobCatalog.ts`, `tobChrono.ts`, `tobCombat.ts`, `tobCooking.ts`, `tobCrime.ts`, `tobEndgame.ts`, `tobErrand.ts`, `tobFactions.ts`, `tobGadgets.ts`, `tobHistory.ts`, `tobKeymap.ts`, `tobLiquids.ts`, `tobLocalTiles.ts`, `tobLoot.ts`, `tobLore.ts`, `tobMind.ts`, `tobMutations.ts`, `tobOverworldArt.ts`, `tobPathfinding.ts`, `tobStorage.ts`, `tobTime.ts`, `tobTrade.ts`, `tobVillages.ts`, `tobZones.ts`).
- `src/utils/tob/tobTime.ts` — pure Tob clock/calendar derived from `state.turn` (50 turns = 1 hour, 1,200 = 1 day, turn 1 = Day 1 08:00), clock phases, overworld step durations, diurnal biome climate (ambient temp, heat-thirst multiplier, chill) and surface night-vision modifiers. Never store clock state; derive it from `turn`.
- `src/utils/tob/tobLiquids.ts` — liquids, pools, and utility vessels (`VESSEL_DEFS`: Waterskin 16 / Alloy Canteen 24 / Glass Phial 4 / Lead-Lined Thermos 12, per-vessel safety lists). Vessels are inventory items (kind `waterskin` + `vesselKind`, one liquid at a time); `player.waterDrams` stays the hydration/currency ledger and `actor.flasks` is a legacy pool migrated on hydrate. Update vessels copy-on-write (`fillVessel`/`drainVessel`), which also rename phials and thermoses for their contents (`relabelVessel`) and adjust `valueDrams` (found contents lose value as they drain; added liquid is worth `SCOOPED_DRAM_VALUE`, kept ≤ 1 so pools cannot be farmed); show vessel text with `getVesselBlurb`, never `item.description`; `cloneForMutation` copies every tile cell, so never mutate `prev.tiles`.
- `src/utils/tob/tobMutations.ts` & `src/utils/tob/tobBuilds.ts` — pure rank-scaling curves (incl. Phase 13.3: `multiple_legs`, `photosynthetic_skin`, `cryo_glands`, `corrosive_gas`, `sunder_mind`, `clairvoyance`, `mental_mirror`, `force_wall`, all active durations enforcing `+5t` cooldown floors) and dynamic anatomy sync (`grantedByItemId` + `grantedByCyberneticId`, supporting `equipment_rack` and Becoming Nook extraction via `performUninstallCybernetic`).
- `src/utils/tob/tobOverworldArt.ts` — pure overworld canvas art (4-bit autotiling plus corner links for rivers, per-biome motifs, settlement/landmark/Ω emblems, fog, caravan tracks). Visual variety comes only from `hashTile`/`hashUnit`; it never reads or writes sim RNG. The renderer tables are `Record`s over `OverworldBiome`/`LandmarkId`/`SettlementId`, so a new id fails `tsc` until it has art. Draw sites via `isSiteCharted`, never `tile.glyph`/`tile.color`, which leak uncharted Sultan sites. `CavernsOfTobScreen` caches the terrain layer by `getOverworldArtKey`; add anything new that changes terrain visuals to that key.
- `src/utils/tob/tobActorSprites.ts` (Phase 14.1) — pure LF 16×20 Qud-style negative-space actor pixel calligraphy rasterized 1:1 to 18×22 offscreen canvases with a 4-neighbor `#05080c` contrast halo. Covers all 7 Mutant callings, 5 True Kin castes (with morphotype, mutation, and cybernetic overlays), 17 settlement/caravan/warden NPC roles, and 34 enemy/boss/special silhouettes (unwrapping `Clone of` and `(Legendary ...)` names). Zero runtime `tobEngine.ts` imports, strictly deterministic. Used by both local canvas blitting (`drawActorSpriteOnCanvas`) and SVG portraits (`ActorPortrait` / `buildActorPortraitRects`).
- `src/utils/tob/tobLocalTiles.ts` (Phase 14.2) — pure LF native 22×26 cached offscreen-canvas local playfield tileset matching `tobOverworldArt.ts` and `tobActorSprites.ts` (zero runtime `tobEngine.ts` imports, zero `Math.random()`). Covers all 11 overworld biomes + subterranean strata with dark negative-space grounds and deterministic micro-variation, 4-bit cardinal (+ diagonal corner) autotiling for liquids (with civic cistern curbs), cavern/masonry/chrome/salt/sanctum walls, hut walls, fences, and hedges, multi-variant flora/harvestables, open/closed containers, settlement props, oriented doorways, and haloed ground items.
- `src/utils/tob/tobErrand.ts` — text for the first errand (one per starting settlement). Its state lives in `tobEngine.ts` as a `TobQuest` of kind `errand` (1 spoken, 2 item in hand, 3 returned); items carrying `questId` cannot be sold or scrapped. While `getErrandHere(state)` is true, that stratum gets no legendary, no glimmer hunter and nothing rated Risky or worse: keep new spawns behind the same check.
- `src/utils/tob/tobKeymap.ts` — key remapping as swaps over physical keys (localStorage `tob_keymap`). `onKeyDown` reads the translated key everywhere except the pack, trade, Go To and Remap windows. A new letter command needs a row in `REMAPPABLE_KEYS`.
- `docs/TOB_ROADMAP.md` — phase plan from Phase 15 on, with the audit findings behind each item. One phase per pass; update it when a phase lands.
- `src/utils/tob/tobLineOfFire.ts` (Phase 16) — pure, symmetric shot tracing. In `tobEngine.ts` every shot goes through `checkShot(state, shooter, x, y, style)` (`bolt`, `beam` or `lob`; verdict `clear`, `wall`, `friend` or `foe`); NPC bolts use `hasClearShot`. Never gate a new ranged attack on `visible` or `hasTileLineOfSight` alone. Aiming cursors start from `getAimCandidate`. Mental powers need only sight.
- `src/utils/tob/tobHabitats.ts` (Phase 17) — who lives where. `CREATURE_HABITATS` weights every creature by biome (1 or more = native, `any` = elsewhere) and feeds zone spawns (`getHabitatWeight`), ambushes and sightings (`isRoadNative`). A new creature needs a row here, a sprite in `tobActorSprites.ts` and a blurb in `tobLore.ts`. The only ranged role is `skirmisher` with `rangedRange`, plus an optional `bolt`.
- `src/utils/tob/tobCompanions.ts` & `src/components/TobCompanionWindow.tsx` (Phase 18) — companion gear, opened with `'`. Every change to a companion's pack goes through `performGiveToCompanion`, `performTakeFromCompanion` or `performPassAmmo`, which re-dress it with `refitCompanion`; never set a companion's `equipped` by hand. A new creature without hands needs a row in `HANDLESS_CREATURES`. List companions with `getCompanions` (skips holograms, `aiRole: 'decoy'`). A companion shoots only from its own `ammoPool`. Any code that kills actors must end in `handleEnemyDeath` or `clearBlastDead`, or companion gear is lost. A summoned actor needs every field a turn reads (`naturalWeapon`, `quickness`, `baseAV`, `baseDV`, `bodyParts`).
- Tinkering (Phase 19): the rules are in `src/utils/tob/tobArtifacts.ts`. `fitWeaponMod` writes a mod's PV, cap, damage and hit into the item's own stats, so never add them again when reading a weapon; read the other effects with `getItemMods`/`WeaponProfile.mods`, never `item.mod` or the name. A new mod needs a row in `WEAPON_MOD_DEFS` and `UI_MOD_ORDER`. Costs go through `getCostBar`/`payTinkerCost` (bits plus salvage by grade, `paySalvage`). Use `getShotsLeft`/`spendShot` for ammunition, not `ammoPool`. Combat maths reads `getActorEffectiveStr`/`Agi`, never `attrs`. All saves, checkpoints included, load through `hydrateTobPayload`.
- Roads and standing (Phase 17): odds live in `tobCrime.ts`. Any forced stop on the overworld sets `roadCalm`; `roadOffer` is an optional sighting that only `performEnterHere` opens and `performPassBy` or the next step clears. UI code calls `performEnterHere`, never `performEnterZone`. Ordinary kills go through `getKillRepCost`; `easeGrudges` must run wherever `turn` advances.
- `src/utils/tob/tobEffects.ts` & `src/components/TobEffectsLayer.tsx` (Phase 16) — cosmetic motion on a second canvas over the local map. Reads `recentPopups` and `recentShots` (add one with `noteShot`; both transient, cleared in `cloneForMutation`, never saved); variety comes from tile hashes, never sim RNG. Must keep working with motion off (localStorage `tob_motion`), when popups stand still. A popup starting `-<number>` also flashes its tile.
- `src/components/TobActionBar.tsx` (Phase 15) — the bottom action bar: a 10-column grid, always two 20px rows (ability slots 1-9 + Wait; Target x2, Attack, Auto, Fire, Stance, Charge, Juke, Disarm, Sprint). Every cell is an `ActionCellSpec` (key, label, status). Never add a one-off button: a new command is another cell, its label at most 10 characters, and a new active mutation needs a row in `ABILITY_BAR_LABELS`.
- Tob HUD (Phase 13.4, 15): fixed heights inside the 1280×720 stage — vitals ribbon 26px, attributes/status chips/`NavPill` keys 22px, inspect or `targetPrompt` line 20px, action bar always 50px, sidebar 256px. Only the pilgrim name, zone name and the target's name may truncate.

## Codebase Conventions & Known Pitfalls
- **Locate by symbol, never by line number.** `CavernsOfTobScreen.tsx` and `tobEngine.ts` shift constantly; always inspect exact anchors before patching.
- **Check `src/utils/tob/*` before adding logic to `tobEngine.ts`.** Keep specialized subsystems modular and avoid writing duplicate helpers or competing `useEffect` hooks.
- **Deterministic RNG only.** Use the state's seeded RNG (`nextRand`, `randInt`, `pickOne`) for all simulation, combat, and worldgen rolls—never `Math.random()`.
- **Unified Modal Chrome:** All Tob modals (Inventory, Campfire, Journal, Factions, Trade, Skills) share the dark-teal monospace shell (`bg-[#08151a]`, `#1f444f` dividers, compact `px-3 py-1.5` header bar, independent scroll panes, footer keycap hints, `[ESC]` close). Match this shell on any new or edited modal.
- **Encoding hygiene:** Preserve UTF-8 cleanly when editing via scripts (watch for mojibake `?` artifacts replacing em-dashes, middots, or glyphs like `Ω`).

## Multi-Agent Handoff Discipline
Work alternates between Claude Code and Gemini across separate context windows. When completing a milestone or phase segment, provide a concise handoff summary containing:
1. Files modified and commit status.
2. New exported helpers/types and their contracts.
3. Invariants the next segment must preserve (e.g., avoiding double-applied stat modifiers).
4. Any out-of-scope bugs spotted along the way.
