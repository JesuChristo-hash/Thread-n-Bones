# Howdah handoff

A pausable, FTL-style browser game about two living beasts fighting, each with a crew inside. Live at `?howdah` (or via the dev menu's Archive tab). Playable as a six-fight ash-road crossing: Mother Tallow against `FOE_ROSTER` (The Gaunt, The Hare, The Caulk, The Hive-Sow, The Sump, The Pale Sovereign), with 12 organ grafts, Marrow & Upgrade Bay, 3 combat tinctures, 15 road events, Bone Surgeon / Ash Shrine waystations, and 4 weather profiles.

## File map
- `src/utils/howdah/howdahDefs.ts`: pure words, layouts, weapons, organs, trades, and beast definitions. Screen text quotes these constants; never hardcode rule numbers into prose.
- `src/utils/howdah/howdahEngine.ts`: pure, seeded fight simulation (`rand(s)`, never `Math.random`, no DOM). Both beasts run on the same code; the foe uses `commandCrew` and `thinkFor`. `stepFight` steps the state in place at 20 Hz (`FIXED_DT = 0.05`).
- `src/utils/howdah/howdahRun.ts`: run state (`howdah_run_v1` in `localStorage`), 6-column branching route graph, Marrow/Upgrade Bay, tincture satchel, save/load, and the shared leg transitions (`enterLegFight`, `openRouteMap`, `selectRouteNode`, `recordEventChoice`, `applyCampAction`, `applyRunGraft`, `skipRunGraft`).
- `src/utils/howdah/howdahGrafts.ts`: the 12 double-edged organ grafts (`BeastDef -> BeastDef`).
- `src/utils/howdah/howdahEvents.ts`: the 15 road events.
- `src/components/HowdahScreen.tsx`: React screen, HUD, modals, pointer/keyboard controls, and audio trigger hookup.
- `src/components/howdah/`: pixel renderer (`howdahDraw.ts`), rig/socket specs (`howdahRigs.ts`), sprite matrices (`howdahSprites.ts`), Bayer quantization/ink helpers (`howdahPixel.ts`), and visual choreography (`howdahAnim.ts`).
- `scripts/check-howdah.ts`: rule checks (including exhaustive 24-route crossing and valve-trap checks) plus single-fight and whole-run bots.

## Rules of the code
- Functions named `get...` (and pure readers like `isAwaitingLegFight`) run on every draw: they must not change state or roll.
- An order that is refused returns the reason as text, or `''` when it worked, and costs nothing.
- Rooms are positioned by `getRoomRect` in `howdahRigs.ts`; both `howdahDraw.ts` and clickable room buttons in `HowdahScreen.tsx` share it.
- Drawing stays cheap on weak PCs: no canvas filters or shadows, and motion stops when `pic.still` is set (Lite Mode / `prefers-reduced-motion`).
- Every crossing fights all six beasts in order (`FOE_ROSTER[0..5]`). Events and camps happen **before** their leg's beast and never replace it. Only `applyRunGraft` and `skipRunGraft` advance `stage`. Both `HowdahScreen.tsx` and `scripts/check-howdah.ts` share `enterLegFight` / `openRouteMap` / `getLegFightSpec`.
- Saves (`howdah_run_v1`) must stay backward-compatible or retire cleanly without crashing. Spending a tincture mid-fight does not overwrite the pre-fight snapshot, so reloading restarts that fight cleanly with tinctures intact.

## Controls
- `1`–`4`: pick/arm weapon slots (click enemy chamber to aim; right-click weapon card to clear target; power rail toggles weapon power).
- `F1`–`F5`: select crew (click, Shift-click, or drag-box also work; clicking an already-selected crew member keeps them selected; `Esc` clears).
- `Space`: pause/resume (all orders work while paused). Never starts a new run from a victory, ending, or defeat screen.
- `F`: toggle Hold Fire.
- `D` / top-bar Valves button: toggle all interior sphincter valves (`toggleAllValves`). Unsealing all valves also seals open flank vents so the beast cannot silently drain.
- `V` / top-bar Vents button: seal all open flank vents (hovering the button highlights outer-hull `[VENT]` hatches; clicking a hatch vents or seals that chamber while live or paused).
- `Esc`: clear selection/aim, otherwise toggle pause.
- Mouse alone covers every action.

## Balance
Run before every commit:
```bash
npx tsc --noEmit && npm run build
npx tsx scripts/check-howdah.ts 300 asleep
npx tsx scripts/check-howdah.ts 300 newcomer
npx tsx scripts/check-howdah.ts 300 careless
npx tsx scripts/check-howdah.ts 300 expert
npx tsx scripts/check-howdah.ts 300 run-careless
npx tsx scripts/check-howdah.ts 300 run-expert
```
Target bands in `scripts/check-howdah.ts`:
- First fight (`The Gaunt`): `asleep` 0–33%, `newcomer` 15–45%, `careless` 58–82%, `expert` 90–100%.
- Whole six-fight runs: `run-careless` 5–20%, `run-expert` 50–75%.
- Try balance tweaks first via `TUNE` (single fight) or `ROSTER_TUNE` (any foe by name, e.g. `ROSTER_TUNE='{"The Sump":{"blood":46}}'`).
- Known gaps: bots do not play road event choices or use tinctures, and The Sump is the softest later fight (`careless` wins ~90%).

## Roadmap (one step at a time)
1. **The crew are people:** dry, sad, trade-specific lines, cause-of-death warnings and log, and persistent memory of who was fed to the maw (stored on `BeastDef`).
2. **She visibly changes:** all 12 grafts rendered cleanly without socket overlaps or floating parts, visible both in fights and between them.
3. **Beasts have habits:** one telegraphed signature behaviour per beast (plus warning before The Pale Sovereign's phase 2, and resolving crippled Heart+Gut mop-up).
4. **Sound carries information:** blood-driven heartbeat soundtrack plus distinct procedural cues for rot, ticks, low breath, and incoming volleys (obeying mute and volume; never sound-only).
5. **Endings:** short endings reflecting surviving crew, who was fed to her, and how grafted Mother Tallow became.
