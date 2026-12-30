# CLAUDE.md — Sacrificial Scales / Caverns of Tob

## Project Overview
Browser-based React + TypeScript + Vite + Tailwind CSS game suite (`Sacrificial-Scales`) with procedural Web Audio (`ChiptuneAudio`) and Supabase integration.
- **Core mode:** *Sacrificial Scales* (retro tabletop roguelike deckbuilder).
- **Primary active development:** *Caverns of Tob* — a deep systemic traditional roguelike inspired mechanically by *Caves of Qud* (limb trees, AV/DV/PV penetration math, water economy, faction rituals, seeded Sultan history, mutations/cybernetics, tinkering).
- **Other modes:** *The Megastructure*, *Sacrificial Pit*, *Bone Stud*, multiplayer word game, and RTS prototypes. Do not break shared shell/audio/routing hooks when working in a single mode.
- **Howdah** (prototype, one fight): an FTL-style, pausable duel between two living beasts. Opens from `?howdah` or the dev menu's Archive tab. Words and numbers are pure in `src/utils/howdah/howdahDefs.ts`, rules in `howdahEngine.ts` (both beasts run on the same code, seeded, no DOM), art in `src/components/howdah/howdahDraw.ts`, which only reads the fight. Text on screen quotes the constants, never its own numbers. After touching either rules file run `npx tsx scripts/check-howdah.ts 300 <asleep|newcomer|careless|expert>`, the four side by side: each bot's win rate has a band it must stay in.

## Creative & Scope Guardrails
- *Caverns of Tob* is original work mechanically inspired by *Caves of Qud*, not a clone. Match Qud's systemic depth and interlocking mechanics; keep prose, lore, item flavor, and worldbuilding original to Tob.
- Respect active phase/segment boundaries. Do not drive-by refactor unrelated systems or adjacent planned segments.

## Git & Dual-Environment Workflow
The repo is worked on from two environments: a local home clone and GitHub Codespaces, using `main` as the single handoff point.
1. **Always run `git pull` before starting work** so local/Codespaces states stay synced.
2. **Run deploy.sh after a set of tasks are complete to commit and send the current build to the live website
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

For Caverns of Tob, also run `npx tsx scripts/check-tob-invariance.ts`: legacy 40×25 generation and turn-1 start zones must match `scripts/tob-invariance-baseline.txt` (rewrite it with `--write` only when a change is meant to move generation, and say so in the commit). `docs/TOB_HANDOFF.md` holds the current handoff and the full gate.

For Caverns of Tob, `npm run tob:gate` runs all of it at once: type check, build and every `scripts/check-tob-*.ts`. `deploy.sh` runs it too and stops if anything fails; `SKIP_TOB_GATE=1` is the user's to use, never an agent's.

### Definition of Done (Caverns of Tob)
A feature is done when a player can meet it, feel it and get out of it. Engine code that passes its own check is not a feature. Before calling anything done, or handing over, answer each line for every status, effect, item, ingredient, creature, liquid, gas, power and verb you added:
1. **Source:** what in a normal run gives it to the pilgrim, and how often? Name the function that places, drops, sells or inflicts it. Setting it by hand in a check does not count.
2. **Effect:** which rule reads it? A timer that only counts down does nothing.
3. **Screen:** which key, button or card reaches it, and where does the player read what it does? Every verb needs a control, every status a row in `getEffectRows`.
4. **Words:** does every number and promise in the text match the rule? Have the check compare the text with the constant.
5. **Way out:** what ends or cures it, and can the pilgrim still get there while they have it (mute, frozen, broke, hated in town)? Nothing may seal the way on.
6. **Saves:** does an old save load without it, and does a new one keep it?
7. **Played:** does a bot use it in honest runs? Bench before and after (`playtest-tob-questline.ts bench`, 7 builds by 24 seeds) and report both numbers; no `STUCK`. Then click through it in the browser.
8. **Handoff:** list what is not reachable, not played or not seen on screen. "Engine done, UI next" is an unfinished phase: say so in the first line.

`scripts/check-tob-wiring.ts` catches the common misses (a rule nobody calls, a verb with no control or no script, a field nothing sets or reads, a gas nothing releases, a list that `onMouseEnter` can move under a resting mouse). When it fails, wire the thing up or delete it. A line in `scripts/tob-wiring-known.txt` needs the user's yes first; it is not a way to make the check pass. The check reads text, so passing it does not prove any line above.

For Caverns of Tob engine/math/spawn changes, also run a quick Node verification script exercising the changed formulas or edge cases (e.g., low vs. high stats, Monte Carlo loot rolls) before committing.

## Architecture & Key Files (Caverns of Tob)

**Before touching any Tob system, read its heading in `docs/TOB_RULES.md`** (one self-contained section per system; pull a single heading with `awk '/^## /{p=0} /^## <Heading>/{p=1} p' docs/TOB_RULES.md`). Headings: `Architecture & Docs`, `Maps, Camera & Edge-Stepping`, `Movement, Digging & Held States`, `Time, Climate & Thirst`, `Liquids, Vessels, Foul Air & Rust`, `Combat, Line of Fire, Buildcrafting & Skills`, `Mutations, Implants & Anatomy`, `Items, Tinkering, Outfit & Exotic Cooking`, `Overworld Art, Sprites, Local Tiles & Effects`, `UI, HUD, Character Window, Equipment & Title`, `Containers, Dialogue, Towns, Roads & Crime`, `Quirk Systems`, `Habitats, Companions, Tally-00 & Golem`, `Quests, Errands, Contracts & Sultan Secrets`, `Main Questline, Bosses & Act II`, `Act III`, `Saves, Checkpoints & Bots`.

### File Map
- `src/components/CavernsOfTobScreen.tsx` — the Tob screen: all UI state, key/pointer handling, and which window is open.
- `src/components/tob/` — stateless windows and tabs, plus `tobPlayfield.ts` (canvas drawing) and `tobScreenShared.tsx` (shared tables, portraits, types). Put any new window here, never inline in the screen; never import the screen from here. Where notes say a renderer table or window is in `CavernsOfTobScreen`, grep both.
- `src/utils/tobEngine.ts` — the one door into the engine: re-exports only, no rules. Everything outside the engine (UI, scripts, bots) imports from it only.
- `src/utils/tob/engine/` — simulation state, turn loop, actions, and worldgen (~50 files by subject; `README.md` there lists what each holds). Where notes say a rule "lives in `tobEngine.ts`", grep this folder. Engine files import each other directly, never the door; a new public name needs a line in the door. Circular function imports are fine, but a top-level `const` may be worked out only from `model`, `core`, `defs`, `itemTemplates`, or `enemyTemplates` (which import nothing leading back). Assign a top-level `let` only in the file that declares it. `scripts/check-tob-engine-layout.ts` guards all of this, component size caps, and a 1,600-line engine file cap.
- `src/utils/tob/tob*.ts` — pure domain tables, words, numbers, and helpers (no engine state mutation; zero runtime `tobEngine.ts` imports in art/tile/camera modules).

### Rules That Hold for Every Tob Change
- **Determinism & RNG:** draw only from `nextRand`, `randInt`, or `pickOne` on state; never `Math.random()`. New worldgen or arrival placements must draw by hash (never the run's RNG) so existing seeds stay invariant (`check-tob-invariance.ts`).
- **Render-safe readers & refusals:** anything the UI calls on every render (`get...Refusal`, `get...Offer`, `can...`, `getEffectRows`, etc.) must never touch sim RNG or `nextId`. Refusals cost no time and change nothing but the log.
- **Mutation, time & visions:** actions clone first with `cloneForMutation` (copies every tile cell; never mutate `prev.tiles`). Time passes only through `advanceScheduler`, never `runTurn` directly; `easeGrudges` must run wherever `turn` advances. `killPlayer` inside a Precognition vision sets `timelineReverted` and reverts the state: code after it in the scheduler must stop through `dropRevertedTurn`.
- **Map size bindings:** `MAP_W`/`MAP_H` are `let` exports bound to the active map, not constants. Install a zone's tiles only through `installZoneMap(state, tiles, mapW, mapH)`, never `state.tiles = ...`; work on another size inside `withMapDims(w, h, fn)`; read zone sizes via `getMapDims`. Any exported grid reader called directly by the UI outside an action must call `bindStateMap(state)` first.
- **Deaths, damage, bosses & telegraphs:** every actor death, elements included, goes through `handleEnemyDeath` or `clearBlastDead`; every way to kill the pilgrim goes through `killPlayer`. Any new damage from a blow, shot, or strike must pass through `soakWard` before touching `hp`. Ask `isCherub` for Cherub-only rules (`isBoss` is generic; a new boss needs a `BossId`). Every telegraph sets `windup.firesAt` and must show up in `getTelegraphedTiles` (or companions stand in it).
- **Items & templates:** adding to `ITEM_TEMPLATES` shifts every loot roll (use dedicated builders/hashed placement instead). Any new item field must be added to `TobItem`, `ItemTemplate`, and `createItemFromTemplate`, or it is silently dropped. Item names must be unique (blueprints look up by name). Items carrying `questId` cannot be sold, scrapped, or destroyed by failed examine.
- **Saves & EOL:** all saves and IndexedDB checkpoints load through `hydrateTobPayload`; never store whole state in `localStorage`. Never store clock state (derive from `turn`) or transient fields (`openContainer`, `activeTalkNpcId`, `recentPopups`, `recentShots`). Source files are UTF-8 LF; LF checks must use `isCommittedLf` (`scripts/tobSourceEol.ts`), never the working copy (Windows checks out CRLF).
- **Words match rules:** UI and lore text must quote constants and teach only what the rules really do.

## Codebase Conventions & Known Pitfalls
- **Screen changes go through `setScreen` only** (`src/hooks/useScreenTransition.ts`), for every mode. It covers (smoke by default, `via: 'curtains'` for the start of a duel, `'bossCurtains'` for a boss, `'doors'` for the dungeon; a new cover needs a row in `COVER_MS`, `COVER_SOUNDS` and `COVER_OVERLAYS` plus a Lite Mode and a reduced-motion version), swaps once the cover is painted shut, and lifts when the new screen has been presented (`src/utils/transitionGate.ts`), locking clicks and keys meanwhile. Whatever visibly undoes the screen being left goes in `onSwap`, never beside the call. A lazily loaded screen uses `<ScreenLoading />` as its Suspense fallback; anything else that needs time behind the cover calls `holdTransition()`. `via: 'cut'` is only for a scene that brings its own transition. The cover layer must stay outside `#game-container`, which is hidden in first-person areas.
- **The map pawn walks before anything changes** (`src/components/MapPawnWalk.tsx`): a click on a map node starts the walk, and `onSelectNode` (the run's own state, the save, `setScreen`) runs only once it has landed. Every moving part is a Web Animation on one timeline (transform and opacity, bar the blood trail), so a skip is a jump to `WALK_MS` and a busy main thread cannot stall the landing; anything new in it must join that list.
- **Menus leave as smoothly as they come** (`src/components/MenuFade.tsx`): wrap `{isOpen && <div ...>}` in `<MenuFade>`, whose one child is the backdrop. It keeps the last picture up for `MENU_CLOSE_MS`, inert, while the game already counts the menu as closed. Anything around it that depends on the same flag (a parent that mounts it, a rule that hides the screen behind) must ask `useLingering` or `useSettled` instead, or the fade is cut short. Tob's own windows do not use it.
- **The title takes keys** (`SplashScreen.tsx`): any key moves the intro on, arrows move between the buttons, Enter or Space presses. A new title button goes inside `menuRef` and needs a `focus-visible` look to match its hover; never put `outline-none` beside `focus-visible:outline`, which cancels it.
- **The title's secrets are laid out by hand** (`SplashScreen.tsx`): THREAD (3 clicks, Occult RTS), & (hold 4 s, Bone Stud), BONES (3 clicks, Nacht co-op), the bottom-left corner (3 clicks, Tob), the badge's passcode button (hold 4 s, Scrabble), the top-centre strip (dev menu) and four key chords. The logo's boxes are `WORD_BOX`, not its ink, and `MENU_ROOM` keeps them still whatever the menu holds: change neither without firing every one again, in red and in gold (`isAscended`). The lettering is `SplashLettering.tsx`; menu colours are the variables on `.splash-menu`.
- **Lite Mode holds the backdrop still** (`html[data-lite]`, rules under "LITE MODE" in `src/index.css`; on by default). On a weak machine the cost is not an effect's own size but what lies under it: anything that drifts across the screen makes every `filter` and shadow beneath it redraw each frame. So new ambient motion is marked `lite-still` (a loop that stops), `lite-hide` (scenery that only drifts) or `lite-plain` (a filter shed); small local motion that says something may stay. Never leave a `filter` in the last keyframe of a `forwards` animation, which keeps it for good. Measure without a graphics card (Chromium `--disable-gpu`), where the title, map, duels and bosses should hold 55 or more at rest.
- **Locate by symbol, never by line number.** `CavernsOfTobScreen.tsx` and the engine files shift constantly; always inspect exact anchors before patching.
- **Check `src/utils/tob/*` before adding logic to the engine.** Keep specialized subsystems modular and avoid writing duplicate helpers or competing `useEffect` hooks.
- **Deterministic RNG only.** Use the state's seeded RNG (`nextRand`, `randInt`, `pickOne`) for all simulation, combat, and worldgen rolls—never `Math.random()`.
- **Unified Modal Chrome:** All Tob modals (the character window's tabs, Campfire, Trade, Nook) share the dark-teal monospace shell (`bg-[#08151a]`, `#1f444f` dividers, compact `px-3 py-1.5` header bar, independent scroll panes, footer keycap hints, `[ESC]` close). Match this shell on any new or edited modal.
- **Encoding hygiene:** Preserve UTF-8 cleanly when editing via scripts (watch for mojibake `?` artifacts replacing em-dashes, middots, or glyphs like `Ω`).

## Multi-Agent Handoff Discipline
Work alternates between Claude Code and Gemini across separate context windows. When completing a milestone or phase segment, provide a concise handoff summary containing:
1. Files modified and commit status.
2. New exported helpers/types and their contracts.
3. Invariants the next segment must preserve (e.g., avoiding double-applied stat modifiers).
4. Any out-of-scope bugs spotted along the way.
