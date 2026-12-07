# Follow-Up Verification Report (`21bb064` → `fix/megastructure-followup`)

- **Branch:** `fix/megastructure-followup` (branched from `21bb064`; `main` is untouched and not pushed)
- **Baseline commit:** `4f01d0e`
- **Prior commit under audit:** `21bb064` (`fix(fps): rigid 2D non-Euclidean portals, Zealot bulkhead & megalock unlock, stalker toggle, and TurboFan renderer optimization`)

---

## 1. Root Causes (No Code Changes Needed for This Part)

### 1.1 Bulkhead Softlock (`zealot-mega-breach`)

#### What failed in `4f01d0e` (Exact File, Lines, and Mechanism)
Before `21bb064`, interacting with the Zealot bulkhead (`id: 'zealot-mega-breach'`, tile `9` on the north wall of the West/East nave corridors at `doorX = 6` or `18`, `y = 7`) froze the player permanently after entering Sector 00 through a four-part UI/lifecycle bug:

1. **Incomplete shutter transition timer chain (`4f01d0e:src/components/FirstPersonTestScreen.tsx:1032-1059`):**
   - Pressing `[E]` called `triggerBulkheadOrExit(tgt.bulkhead)` on `bh?.id === 'zealot-mega-breach'`, set `simRef.current.exited = true`, set `floorTransition = { phase: 'ARMING', label: bh.label, direction: 'DESCEND' }`, scheduled `tClose` (`20 ms` → `phase: 'CLOSING'`), and scheduled `tEnd` (`720 ms` → `onExit('ENTER_MEGASTRUCTURE')`).
   - It pushed only `[tClose, tEnd]` into `transitionTimersRef.current` and **never scheduled `'HOLD'`, `'OPENING'`, or `setFloorTransition(null)`**.
2. **Unkeyed React component reuse (`4f01d0e:src/App.tsx:11409`):**
   - `<FirstPersonTestScreen ... />` had no `key` prop. Calling `onExit('ENTER_MEGASTRUCTURE')` switched `dungeonSession` from `mode: 'POST_BOSS'` to `mode: 'SANDBOX'` while `screen` remained `'FIRST_PERSON_TEST'`.
   - React reused the mounted component instance and kept `floorTransition.phase === 'CLOSING'` alive across the floor swap.
3. **Permanent input/physics freeze (`4f01d0e:src/components/FirstPersonTestScreen.tsx:755-765`):**
   - `modalPausedRef.current` stayed `true` whenever `floorTransition?.phase` was `'ARMING'`, `'CLOSING'`, or `'HOLD'`.
   - Because the simulation tick gates movement, turning, and physics behind `if (!modalPausedRef.current && !sim.exited)`, the player spawned in Sector 00 behind a closed transition shutter with all controls permanently locked.
4. **Layout-reset effect and stale reveal timers did not clear it (`4f01d0e:src/components/FirstPersonTestScreen.tsx:799-921`, `4f01d0e:src/App.tsx:397-405`):**
   - `FirstPersonTestScreen`'s layout-change `useEffect` reset `exited = false`, geometry, and camera, but did not reset `floorTransition`. Meanwhile `enterMegastructure` in `src/App.tsx` did not cancel pending `postBossTimersRef.current`.

#### How `21bb064` / Current Branch Fixed It
- `src/components/FirstPersonTestScreen.tsx:1218-1260`: `zealot-mega-breach` now schedules the full shutter sequence: `tClose` (`20 ms` → `'CLOSING'`), `tHold` (`480 ms` → `'HOLD'` with `'SECTOR 00 // SEATING SEALS'` and `onExit('ENTER_MEGASTRUCTURE')`), `tOpen` (`720 ms` → `'OPENING'`), and `tDone` (`1180 ms` → `null`).
- `src/components/FirstPersonTestScreen.tsx:977-980`: the layout-change `useEffect` clears any non-`'OPENING'` `floorTransition` when `transitionTimersRef.current.length === 0`.
- `src/App.tsx:400-410`: `enterMegastructure` clears `megaExitingRef.current = false`, clears `postBossTimersRef.current`, clears `postBossReveal`, writes the persistent lock (`writeMegastructureLock(clampDepth)`), and switches `dungeonSession` to `{ mode: 'SANDBOX', act: nextAct, ... }`.

#### Proof Both Entry Routes Share the Exact Same Completion Path
1. **Dev Menu (`Zealot Gate`):**
   - `src/components/DevMenuScreen.tsx:1296` invokes `devTriggerPostBossReveal('Zealot')` (`src/App.tsx:433-473`).
   - It sets `dungeonSession = { mode: 'POST_BOSS', bossKey: 'Zealot', act: 2 }`, runs the `5300 ms` `postBossReveal` cadence (`WIPE` → `GLYPH` → `SLIDE` → `ENTER` → `null`), and mounts `<FirstPersonTestScreen mode="POST_BOSS" bossKey="Zealot" ... />` (`src/App.tsx:11428`).
2. **Fresh Run (Zealot Boss Victory):**
   - Beating Zealot triggers `initCardChoice(true)` (`src/App.tsx:6694`) and transitions via `returnToMap` (`src/App.tsx:7898-7935`, `currMap.completedBoss && currMap.act < 4`).
   - It sets `dungeonSession = { mode: 'POST_BOSS', bossKey: 'Zealot', act: nextAct, pendingNextAct, pendingNextMap }`, runs the identical `5300 ms` `postBossReveal`, and mounts the identical `<FirstPersonTestScreen mode="POST_BOSS" bossKey="Zealot" ... />`.
3. **Shared Convergence Point:**
   - Inside `<FirstPersonTestScreen>`, both paths run identical unseal logic (`src/components/FirstPersonTestScreen.tsx:2319-2351`): standing in either the West wing (`cam.x <= 7.5`) or East wing (`cam.x >= 17.5`) with `7.8 <= cam.y <= 9.2` while `hasZealotMegastructureTriad(masterDeck)` is true (`Red Behemoth`, `Dogman`/`The Daus`, `Wendigo`/`Demon Elk`) unseals tile `9` (`zealot-mega-breach`) at `y = 7` (`doorX = 6` or `18`).
   - Pressing `[E]` runs `triggerBulkheadOrExit(tgt.bulkhead)` (`FirstPersonTestScreen.tsx:1218-1260`) → `onExit('ENTER_MEGASTRUCTURE')` → `src/App.tsx:11470-11473` (`if (outcome === 'ENTER_MEGASTRUCTURE') { enterMegastructure(0); return; }`) → `enterMegastructure(0)` (`src/App.tsx:400-410`). Because `App.tsx:11472` returns immediately on `'ENTER_MEGASTRUCTURE'`, `pendingNextAct`/`pendingNextMap` from a live run never diverge this path.
   - **Verified E2E (`verify_e2e_chrome.py`):** both `Priority 3A` (Dev `Zealot Gate` → `moved 1.03`) and `Priority 3B` (Fresh Run Zealot boss victory → `floorTransitionPhase: None`, moved cleanly in Sector 00), plus all 22 portal crossing directions (`verify_e2e_chrome.py --only=portals`), pass on the rebuilt `dist/` bundle.

---

### 1.2 Megalock: Real Bug vs. Dev Artifact, and Complete Exit Audit

#### Diagnosis: Real Bug (Not a Dev-Entry Artifact)
The intermittent failure to clear the megalock on exit in `4f01d0e` was a **real race bug on normal gameplay exits (`onExit('RETURN' | 'NEXT_ACT')`)**, not a dev-menu artifact:

- **Why Dev Menu jumps behaved differently:** Navigating directly to `'DEV_MENU'` or `'SPLASH'` via `isMenuScreen(targetScreen)` (`src/App.tsx:373-374`) unmounts `FirstPersonTestScreen` synchronously. Normal gameplay exits (`onExit('NEXT_ACT' | 'RETURN')` from a surface bulkhead such as `bh-00a` or `bh-05a`) navigate `'FIRST_PERSON_TEST' → 'EVENT_CROSSROADS'` (or `'SPLASH'` on non-run exits), which runs the **320 ms `'IN'` smoke crossfade (`src/App.tsx:502-513`)**. During those `320 ms`, `<FirstPersonTestScreen>` stays mounted with `screen === 'FIRST_PERSON_TEST'` and `dungeonSession?.mode === 'SANDBOX'`.
- **What `4f01d0e` skipped:**
  1. `4f01d0e:src/App.tsx:407-411` (`handleClearMegaLock`) cleared the 6 `megastructureLock` storage surfaces and called `setMegaLockDepth(null)`, **but did not clear `RUN_SAVE_KEY.inMegastructure`** in `localStorage['thread_bones_run_save']`.
  2. `4f01d0e:src/App.tsx:11453-11455` called `handleClearMegaLock()` on exit, **but did not set an exiting guard (`megaExitingRef`) or clear `dungeonSession` synchronously**.
  3. Because `setMegaLockDepth(null)` changed a dependency of the run auto-save `useEffect` (`4f01d0e:src/App.tsx:1618`) **while `screen === 'FIRST_PERSON_TEST'` and `dungeonSession?.mode === 'SANDBOX'` were still true inside the 320 ms smoke veil**, `4f01d0e:src/App.tsx:1608` re-wrote `inMegastructure: true` to `RUN_SAVE_KEY` (`thread_bones_run_save`) on disk.
  4. On subsequent reload/Title (`Begin Ritual`), `App.tsx` saw `data.inMegastructure === true` (and `FirstPersonTestScreen`'s `onMegaDepthChange` at `4f01d0e:src/App.tsx:11418-11422` was also unguarded during any re-render inside the 320 ms window, allowing `writeMegastructureLock(depth)` to re-arm the 6-layer lock).
- **Fix verified in `21bb064`:** Added `megaExitingRef` (`src/App.tsx:298,401,11439,11475`), scrubbed `parsed.inMegastructure = false` inside `handleClearMegaLock` (`src/App.tsx:412-428`), gated auto-save `inMegastructure` with `!megaExitingRef.current` (`src/App.tsx:1624`), gated `onMegaDepthChange` (`src/App.tsx:11439`), and cleared `setDungeonSession(null)` (`src/App.tsx:11477`).

#### Complete Megastructure Exit Audit (Every Sector, Bulkhead, Menu, and System Path)

All 6 megalock storage layers (`src/utils/megastructureLock.ts`): `localStorage` primary (`tb_sub_lock_v1`), `localStorage` secondary (`thread_bones_subsurface_seal`), cookie (`tb_sub_lock`), `window.name` (`__TB_SUB_LOCK__:1:`), URL hash, IndexedDB (`tb_infra_db`/`seal`/`state`), and CacheStorage (`tb-infra-cache-v1`), plus `RUN_SAVE_KEY` (`thread_bones_run_save.inMegastructure`).

| Exit / Trigger | Source Location | Role / Destination | Clears Megalock + `inMegastructure`? |
| --- | --- | --- | --- |
| **`bh-00a`** (`00-A`, `(7,6)` / wall `(7,5)`) | `dungeonLayouts.ts:283-295`, `FirstPersonTestScreen.tsx:1275-1302`, `App.tsx:11474-11520` | `SURFACE_A`, `advancesAct: true` → `onExit('NEXT_ACT')` | **YES — Clears all 6 layers + `RUN_SAVE_KEY.inMegastructure`** (advances act in run or returns to Title/Dev Menu). |
| **`bh-00b`** (`00-B`, `(14,2)` / wall `(14,1)`) | `dungeonLayouts.ts:487-498` | `DESCENT_B`, `targetDepth: 1` → Sector 01 `(16,27)` | **NO — Updates/Preserves (`depth = 1`).** |
| **`bh-01a`** (`01-A`/`01-B`, `(15,5)` / wall `(15,4)`) | `dungeonLayouts.ts:684-694` | `SURFACE_A`, `targetDepth: 0` → Sector 00 `(25,12)` | **NO — Updates/Preserves (`depth = 0`).** |
| **`bh-01b`** (`01-B`, `(6,9)` / wall `(5,9)`) | `dungeonLayouts.ts:696-706` | `DESCENT_B`, `targetDepth: 2` → Sector 02 `(16,27)` | **NO — Updates/Preserves (`depth = 2`).** |
| **`bh-02a`** (`02-A`/`02-B`, `(16,7)` / wall `(16,6)`) | `dungeonLayouts.ts:1009-1019` | `SURFACE_A`, `targetDepth: 1` → Sector 01 `(9,14)` | **NO — Updates/Preserves (`depth = 1`).** |
| **`bh-02b`** (`02-B`, `(16,18)` / wall `(16,17)`) | `dungeonLayouts.ts:1021-1031` | `DESCENT_B`, `targetDepth: 3` → Sector 03 `(16,24)` | **NO — Updates/Preserves (`depth = 3`).** |
| **`bh-03a`** (`03-A`/`03-B`, `(16,26)` / wall `(16,27)`) | `dungeonLayouts.ts:1276-1286` | `SURFACE_A`, `targetDepth: 2` → Sector 02 `(16,9)` | **NO — Updates/Preserves (`depth = 2`).** |
| **`bh-03b`** (`03-B`, `(16,13)` / wall `(16,12)`) | `dungeonLayouts.ts:1288-1298` | `DESCENT_B`, `targetDepth: 4` → Sector 04 `(16,27)` | **NO — Updates/Preserves (`depth = 4`).** |
| **`bh-04a`** (`04-A`/`04-B`, `(16,28)` / wall `(16,29)`) | `dungeonLayouts.ts:1535-1545` | `SURFACE_A`, `targetDepth: 3` → Sector 03 `(16,24)` | **NO — Updates/Preserves (`depth = 3`).** |
| **`bh-04b`** (`04-B`, `(16,16)` / wall `(16,15)`) | `dungeonLayouts.ts:1547-1557` | `DESCENT_B`, `targetDepth: 5` → Sector 05 `(16,29)` | **NO — Updates/Preserves (`depth = 5`).** |
| **`bh-05a`** (`05-A`, `(16,13)` / wall `(16,12)`) | `dungeonLayouts.ts:1856-1865`, `FirstPersonTestScreen.tsx:1275-1302`, `App.tsx:11474-11520` | `SURFACE_A`, `advancesAct: true` → `onExit('NEXT_ACT')` | **YES — Clears all 6 layers + `RUN_SAVE_KEY.inMegastructure`** (verified E2E `Priority 4B`). |
| **`bh-05b`** (`05-A`, `(16,2)` / wall `(16,1)`) | `dungeonLayouts.ts:1867-1877` | `DESCENT_B`, `targetDepth: 0` → Sector 00 `(25,12)` | **NO — Updates/Preserves (`depth = 0`).** |
| Undefined-bulkhead fallback in `triggerBulkheadOrExit()` | `FirstPersonTestScreen.tsx:1275-1302` | If `!bh \|\| bh.advancesAct \|\| bh.targetDepth === undefined`, calls `onExit('RETURN' \| 'NEXT_ACT')` | **YES** (triggers `App.tsx:11474-11477` `handleClearMegaLock()`); in practice every bulkhead on S00–S05 is explicitly typed above. |
| **Surface exit tile (`layout.exit`) & HUD `Return` / `Reseed`** | `FirstPersonTestScreen.tsx:1262-1265,3087,3669,3747` | Disabled when `layout.megastructure` (`isMega`); HUD `Return`/`Reseed` omitted | N/A inside Megastructure (only active in non-mega FPS layouts). |
| **Sanctuary Pause Menu → `Compendium`, `Ledger`, `End Ritual`** | `App.tsx:11648-11765` | Buttons `disabled` when `screen === 'FIRST_PERSON_TEST' && dungeonSession?.mode === 'SANDBOX'` | Blocked while in Megastructure. |
| **Sanctuary Pause Menu → `Postpone Ritual`** | `App.tsx:11687-11739` | Explicitly calls `writeMegastructureLock(megaDepthRef.current)`, saves `inMegastructure: true`, returns to `'SPLASH'` | **NO — Preserves lock** (`SplashScreen.tsx:560-563` `Begin Ritual` resumes Megastructure via `onResumeMegastructure`). |
| **`[N]` Depth Selector / Dev Menu `Clear Mega Lock`** | `FirstPersonTestScreen.tsx:1198-1214`, `DevMenuScreen.tsx:1360-1373` | `[N]` jumps between S00–S05; Dev `Clear Mega Lock` calls `handleClearMegaLock()` | `[N]` updates/preserves depth; **`Clear Mega Lock` clears all 6 layers + `RUN_SAVE_KEY`**. |
| **Page reload / partial browser storage wipe** | `megastructureLock.ts`, `App.tsx:6871` | `readMegastructureLockSync` / `rehydrateMegastructureLockAsync` | **NO — Re-heals all 6 surfaces** from any surviving layer. |
| **Dev Menu direct screen jumps** | `DevMenuScreen.tsx:230,385,544,625` | Jump directly to Splash / Duel / Deck without `onExit` | **NO — Preserves** any existing lock until `Clear Mega Lock` or bulkhead exit `bh-00a`/`bh-05a`. |

---

## 2. Portal Visuals

All **42 screenshots across 24 capture entries** covering every portal group (`zealot`, `S00 booth`, `S00 tower ±90°`, `S01 01-A/01-B`, `S02 02-A/02-B`, `S03`, `S04`, `S05 180°`) were captured on headless Chrome (`1280×720`) via `capture_angled.py` (`$SCRATCH/shots2/`, `capture_results.json`) and **individually opened and visually inspected via `view_file`**. Off-axis angled shots range from **`30.9°` to `39.0°`**, and close-range shots sit **`0.58` to `0.70` world units** from the portal plane.

### Summary by Portal Group (Observed Orientation, Scale, Occlusion & Minor Defects)

1. **`zealot` (`post-boss-zealot`: `zealot-east-to-west`, `zealot-west-to-east`) — 4 PNGs**
   - *Positions:* `zealot-east-to-west` angled `(19.15, 8.79, -0.54, 0.85u, 30.9°)` & close `(19.42, 8.5, 0.0, 0.58u)`; `zealot-west-to-east` angled `(4.85, 8.21, 2.602, 0.85u, 30.9°)` & close `(4.58, 8.5, 3.142, 0.58u)`.
   - *Verified behavior:* Marble corridor floor tiles, ceiling coffers, red wall light strips, left-wall torch props, side alcove decals, and the distant Nave shrine/pillar billboards render upright, scaled properly with distance, and clip cleanly behind doorway corners across `X=20` and `X=4`.
   - *Minor defects observed:* In both angled shots, there is a **sharp vertical lantern-lighting discontinuity at the `X=20` and `X=4` jambs**: the foreground wall face illuminated by the player lantern (`coral-pink`) drops abruptly to near-black past the portal plane because virtual lantern distance shifts behind the threshold wall.

2. **`S00 booth` (`00-A` `booth-in`, `00-B` `booth-out`) — 4 PNGs**
   - *Positions:* `booth-in` angled `(12.15, 13.79, -0.54, 0.85u, 30.9°)` & close `(12.42, 13.5, 0.0, 0.58u)`; `booth-out` angled `(14.6, 12.76, 2.602, 1.6u, 30.9°)` & close `(13.58, 13.5, 3.142, 0.58u)`.
   - *Verified behavior:* `booth-in` frames the dark control-booth grate window, red LED, and glowing green terminal cleanly inside `00-B`. `booth-out` frames the `00-B` foreground terminal/window on the left while projecting the Sump hall (`X=13`), wall louvers, stencil, and ceiling light strip smoothly on the right without stretching or clipping props through walls.
   - *Minor defects observed:* Subtle floor/wall shading seam along `X=13` in `booth-out_angled` and `booth-out_close`; distant sector stencil through fog reads pixelated/cropped (appears `'33'`-like at distance).

3. **`S00 tower ±90°` (`00-A`: `tower-00-up` `+90°`, `tower-00-dn` `-90°`) — 4 PNGs**
   - *Positions:* `tower-00-up` angled `(4.74, 7.6, -2.111, 1.6u, 30.9°, eyeZ=1.7)` & close `(4.0, 6.7, -1.571, 0.7u, eyeZ=1.7)`; `tower-00-dn` angled `(13.6, 2.26, 2.602, 1.6u, 30.9°, eyeZ=4.1)` & close `(12.7, 3.0, 3.142, 0.7u, eyeZ=4.1)`.
   - *Verified behavior:*
     - `tower-00-up` (`+90°`) rotates the ray cleanly onto the upper NE tower deck (`eyeZ` `+2.4m` offset): `CONDUIT_STACK` on the right and cyan terminal glow render upright, scaled properly, and depth-clipped by the doorway jamb and upper beam, with the foreground `y=6` riser step spanning continuously across the lower foreground.
     - `tower-00-dn` (`-90°`) maps WSW rays (`2.602`) onto the West Tower East interior wall (`x=5`) seamlessly across the floor grating, while past the open tower doorway on the left a distant upright `SIGNAL_PYLON` with red beacon on the sump deck below is correctly oriented and floor-grounded.
   - *Minor defects observed:* In `tower-00-up_close`, a ~4px cyan/white emissive sliver appears near the left dark wall (`~18%` x, `~59%` y) and a tiny horizontal green dash sits bottom-right behind the conduit near the lantern. In `tower-00-dn_angled`, the upper-right `minSpan=2` boundary forms a crisp vertical dark-jamb contrast line against the bright portal-projected interior wall; `tower-00-dn_close` down the enclosed West tower stairwell is very dark (`curLanX` virtual offset + no local fixture in stairwell), though green marker and wall seams remain visible.

4. **`S01 Bunker` (`01-A` & `01-B`: `bunker-w-to-e`, `bunker-e-to-w`) — 8 PNGs**
   - *Positions:* `bunker-w-to-e` angled `(9.4, 18.18, 2.602, 3.4u, 30.9°, eyeZ=1.85)` & close `(6.7, 20.0, 3.142, 0.7u)`; `bunker-e-to-w` angled `(22.6, 21.82, -0.54, 3.4u, 30.9°, eyeZ=1.85)` & close `(25.3, 20.0, 0.0, 0.7u)`.
   - *Verified behavior:* Looking through `X=6` (`w-to-e`) and `X=26` (`e-to-w`) at close range frames the open trench shaft cleanly: the teal industrial facade, upright red lattice `MEGA_CRANE` / truss pylon with top square red beacon, dark overhead suspended gantry, and mid-span catwalk brace render upright, scaled accurately, and cleanly occluded by the foreground bunker doorway jambs and lintel. Floor tile grooves align cleanly in the angled shots.
   - *Minor defects observed:* Close shots (`bunker-e-to-w_close`, `bunker-w-to-e_close`) show a **clear horizontal floor hue/brightness boundary** (`row ~74–76%`) where the dusty purple bunker corridor floor meets the warmer reddish-brown trench deck across the portal plane, slightly jagged ceiling beam step silhouettes near the compass, and 1–2px bright white/green isolated emissive pixels near the base of the distant teal wall (plus small lantern-contrast difference vs shadowed interior louvers in angled views).

5. **`S02 Gallery` (`02-A ↔ 02-B`: `scale-up-e`/`scale-dn-e`, `scale-up-w`/`scale-dn-w`) — 6 PNGs**
   - *Positions:* East corridor angled `(26.75, 19.6, -0.951, 35.5°)` (`02-A` & `02-B`), close `(27.5, 18.65, -1.571, 0.65u)` (`02-A`); West corridor angled `(5.25, 19.6, -2.191, 35.5°)` (`02-A` & `02-B`), close `(4.5, 18.65, -1.571, 0.65u)` (`02-A`).
   - *Verified behavior:* Comparing `02-A` vs `02-B` angled pairs at both East (`scale-up-e` vs `scale-dn-e`) and West (`scale-up-w` vs `scale-dn-w`) corridors shows identical framing, floor alignment, strip lights, depth-gauge ticks, and distant fluted walls across the transition — confirming no visible wall-change pop when switching layers.
   - *Minor defects observed:*
     - **Mirrored West-wall stencil (`'S0'` instead of `'02'`):** On `02-A_scale-up-w_angled`, `02-A_scale-up-w_close`, and `02-B_scale-dn-w_angled`, the wall stencil on the West corridor interior wall is horizontally mirrored and reads `'S0'` instead of `'02'` (a general DDA wall-face `u`-coordinate handedness artifact also visible on East/West facing walls outside portals, whereas the East corridor reads `'02'` normally).
     - In `02-A_scale-up-e_close`, there is a dark horizontal floor shading band mid-corridor (`row ~68%`) and a corresponding upper trim step where the `02-A → 02-B` scale shift meets the corridor.

6. **`S03 Loop` (`03-A`: `loop-forward-stretch`) — 2 PNGs**
   - *Positions:* angled `(14.2, 5.21, 2.542, 2.2u, 34.4°)`; close `(12.7, 6.5, 3.142, 0.7u)`.
   - *Verified behavior:* Concrete wall panels, ribbed louvers, floor joints, overhead concrete beams, and the green/red wall terminal stitch seamlessly across `X=12` (`offsetX: +10`) with consistent brightness and scale.
   - *Minor defect observed:* A tiny ~2px bright white emissive speck on the far right louvered wall visible in both shots.

7. **`S04 Helix` (`penrose-spiral-wrap`, `helix-tower-e-to-w`, `helix-tower-w-to-e`, `helix-apex-up`, `helix-apex-dn`) — 10 PNGs**
   - *Positions:* `penrose-spiral-wrap` angled `(6.8, 27.79, -0.6, 2.2u, 34.4°, eyeZ=3.3)` & close `(8.3, 26.5, 0.0, 0.7u)`; `helix-tower-e-to-w` angled `(26.8, 17.78, -0.68, 2.2u, 39.0°, eyeZ=1.9)` & close `(28.3, 16.0, 0.0, 0.7u)`; `helix-tower-w-to-e` angled `(5.2, 14.22, 2.462, 2.2u, 39.0°, eyeZ=3.3)` & close `(3.7, 16.0, 3.142, 0.7u)`; `helix-apex-up` angled `(16.74, 3.6, -2.111, 1.6u, 30.9°, eyeZ=3.85)` & close `(16.0, 2.7, -1.571, 0.7u)`; `helix-apex-dn` angled `(14.22, 16.8, 0.891, 2.2u, 39.0°, eyeZ=4.1)` & close `(16.0, 18.3, 1.571, 0.7u)`.
   - *Verified behavior:* `SIGNAL_PYLON` with red beacon, `bh-04a` / `bh-04b` doors, weathered shaft window, raised Apex deck/riser, and hanging `MEGA_CHAIN` billboards all remain upright, accurately scaled, and cleanly occluded behind foreground tower jambs, riser lips, and overhead beams.
   - *Minor defects observed:*
     - **Floor lighting & dither discontinuities:** Sharp diagonal/vertical brightness step across `X=9` in `penrose-spiral-wrap_angled` (darker foreground deck vs brighter dithered deck beyond) and purplish-red to cool-grey tint shifts across `X=29` (`helix-tower-e-to-w_angled` & `close`), `X=3` (`helix-tower-w-to-e_close`), and `helix-apex-up_angled`/`_close` (thin dark horizontal riser strip along bottom of `helix-apex-up_close`).
     - **Mirrored / grazing wall stencils:** In `helix-tower-w-to-e_angled`, the West foreground right wall shows `'04'` horizontally mirrored (`reversed 4 + reversed 0`); on the far-left grazing panel of `helix-tower-e-to-w_angled`, edge sampling makes the `'04'` stencil look `'34'`-like while the two closer panels clearly read `'04'`.
     - **Distant chasm specks & jamb edge pixel:** Stray 1–2px red/white/green emissive specks appear across the dark central void (`penrose-spiral-wrap`, `helix-tower-e-to-w`, `helix-apex-dn_close` including a short vertical white bar left-of-center); in `helix-apex-dn_angled`, a 2px red-white emissive dot sits right on the inner doorway crease next to the right foreground block (occluded by it, not bleeding over it).

8. **`S05 180°` (`05-A`: `abyss-west-north-fold`, `abyss-north-west-fold`) — 4 PNGs**
   - *Positions:* `abyss-west-north-fold` angled `(4.6, 15.26, 2.602, 1.6u, 30.9°, eyeZ=0.5)` & close `(3.7, 16.0, 3.142, 0.7u)`; `abyss-north-west-fold` angled `(15.6, 2.26, 2.602, 1.6u, 30.9°, eyeZ=1.9)` & close `(14.7, 3.0, 3.142, 0.7u)`.
   - *Verified behavior:* The rigid `180°` orientation flip (`+1.4m` / `-1.4m` vertical offset) renders the rotated North Gantry seamlessly from the West catwalk: floor grating aligns across `X=3`, `'05'` stencil is upright, `bh-05b` crimson door (`[16,1]`) sits flush in the north wall, and in reverse (`abyss-north-west-fold` across `X=14`) the hanging `MEGA_CHAIN` billboards and distant red pylon beacons render upright, scaled properly, and cleanly occluded behind the upper lintel (`apertureMaxZ = 3.10`) and doorway jambs.
   - *Minor defects observed:*
     - Sharp ambient brightness jump across `X=3` (`abyss-west-north-fold_angled` & `_close`) where the darker West catwalk meets the brighter North Gantry interior.
     - In `abyss-west-north-fold_close`, distant east-end shaft red LEDs/pylons peek slightly past the far-right gantry wall corner inside the wide opening.
     - In `abyss-north-west-fold_angled`, there is stair-stepping on the upper-right ceiling/beam silhouette and a bright horizontal slit artifact on the foreground far-left gantry wall.

---

## 3. Stalker Toggle

- **Additional guard fixed (`src/components/FirstPersonTestScreen.tsx:2557-2559`):** Fall-arrest reset previously wrote `stalkerRef.current.blackoutAlpha = 1.0` unconditionally. Guarded with `if (stalkerEnabledRef.current && stalkerRef.current)` so fall-arrest cannot trigger a blackout flash while Stalker is `OFF`.
- **7-Zone & Bidirectional Toggle Verification (`$SCRATCH/stalker_e2e.py`, Playwright headless Chrome, zero `pageerror`s):**
  - Confirmed Dev Menu defaults: `Mega Stalker: ON` and `Mega Debug [J/U/N]: OFF`.
  - With `Mega Stalker: OFF`, walked and turned naturally across **all 7 zones** (`post-boss-zealot`, `S00`, `S01`, `S02`, `S03`, `S04`, `S05`). In every zone: `active === false`, `phase === 'DORMANT'`, `agitation === 0`, `stareTimer === 0`, `blackoutAlpha === 0`, `alertMode === 'IDLE'`, **zero WebAudio calls** (`{step: 0, stare: 0, hum: 0, shift: 0}`), and normal canvas luminance (`luma`: Zealot `30.66`, S00 `26.33`, S01 `26.17`, S02 `28.27`, S03 `103.70`, S04 `28.97`, S05 `19.94`).
  - **Bidirectional runtime toggling (`S00` & `S05`):**
    - `OFF → ON` spawns clean `DORMANT` state (`{active: true, phase: 'DORMANT', x: 29.5, y: 13.5, agitation: 0, stareTimer: 0, blackoutAlpha: 0, alertMode: 'IDLE'}`).
    - Forced active chase/blackout darkened the canvas (`S00`: `26.54 → 9.67`; `S05`: `23.60 → 10.12`).
    - Toggling `ON → OFF` mid-chase immediately reset all Stalker state back to dormant zeros, stopped all step/stare/hum audio (`0` calls), cleared blackout (`luma` recovered to `24.73` in `S00` and `25.77` in `S05`), and toggling `OFF → ON` again resumed cleanly with zero residual agitation/stare/blackout (`STALKER_7ZONE_AND_TOGGLE_OK`).

---

## 4. Performance: Real Numbers

### Honest Caveat on Headless SwiftShader Numbers
Headless Chrome with `--use-angle=swiftshader` runs software 2D canvas compositing inside Chrome (`putImageData` + CSS-scaled presentation + compositor sync) that adds **~40–45 ms/frame** outside JS execution on `1280×720` display (`640×360` software framebuffer). Headless SwiftShader FPS therefore hits a ~19–20 fps software-compositor ceiling and **does not demonstrate real hardware GPU frame times** on its own. Use the new on-screen perf overlay in a headed browser on your GPU to measure real hardware headroom.

### Perf Overlay (URL Flag + Dev Menu Toggle)
- **Files:** `src/utils/perfOverlay.ts`, `src/components/DevMenuScreen.tsx:1323-1339`, `src/utils/fpsRenderer.ts:3391,3738-3761,6435-6439`, `src/components/FirstPersonTestScreen.tsx:3435-3468,3662-3666`.
- **How to enable in headed Chrome:**
  1. Append `?perf=1` to the URL (e.g., `http://localhost:5173/?perf=1`), **or**
  2. Open **Dev Menu → Archive** and toggle **`Perf Overlay: OFF` → `Perf Overlay: ON`** (persisted in `sessionStorage['tnb_perf_overlay']` only; default `OFF`, zero timing overhead when disabled).
- **Readout (`[data-testid="perf-overlay"]`, updated every 500 ms skipping paused/gap frames):**
  `fps`, `frame` (rAF ms mean), `p95` (frame ms), `js(total)`, `raycast` (`fpsPerfProbe.rayMs`), `upload` (`fpsPerfProbe.putMs`), `blit` (`fpsPerfProbe.drawMs`), `overlay` (`fpsPerfProbe.overlayMs`), `automap`, `n`.
- **Headless Chrome 158 SwiftShader `?perf=1` Sample (final rebuilt `dist/` check):**
  - `S00`: `fps 19.5 | frame 51.3ms | p95 85.7ms | js(total) 9.07ms | raycast 6.76 | upload 0.12 | blit 0.43 | overlay 0.56 | automap 0.08` (`n=10`)
  - `S01`: `fps 19.6 | frame 51.1ms | p95 94.2ms | js(total) 8.86ms | raycast 7.64 | upload 0.30 | blit 0.01 | overlay 0.11 | automap 0.09` (`n=10`)
  - `S04`: `fps 20.5 | frame 48.8ms | p95 82.5ms | js(total) 7.77ms | raycast 6.45 | upload 0.31 | blit 0.04 | overlay 0.07 | automap 0.19` (`n=11`)
  - `S05`: `fps 20.4 | frame 48.9ms | p95 58.4ms | js(total) 8.26ms | raycast 7.25 | upload 0.11 | blit 0.01 | overlay 0.08 | automap 0.05` (`n=11`)
  - By comparison, running the same perf probe logic against **`21bb064`** showed **`raycast 51.90–59.69 ms`** (`S01`: `raycast 59.69ms / frame 74.0ms`) because V8 rejected optimization of `renderHeightmapDda`.

### Root Cause of Sector 01 Regression (`17.4 → 11.6 fps` on Chrome, While Node Sped Up 19×)
1. **Why Node 22 got ~19× faster (`220.59 ms → 11.12 ms`) while Chrome regressed (`17.1–17.4 → 13.7–14.7 fps`, with cold runs dipping to `11.6` / `7.0` / `5.6` fps):**
   - Running Chromium 158 with `--js-flags="--trace-opt --trace-deopt"` (`$SCRATCH/trace_raw.txt` & `$SCRATCH/trace_old_raw.txt`) captured the exact difference:
   - In **`4f01d0e`**, the monolithic `renderDungeonFrame` stayed in **`MAGLEV`** (`completed compiling renderDungeonFrame (target MAGLEV)`).
   - In **`21bb064`**, extracting `renderHeightmapDda` (1,013 lines) made it small enough for Node 22's TurboFan and for Chrome 158 to **attempt `TURBOFAN_JS` OSR**, where Chrome 158 V8 immediately **aborted and blacklisted it**:
     - `[aborted optimizing <JSFunction renderHeightmapDda> (target TURBOFAN_JS) OSR because: Function is too big to be optimized - took 0.007, 246.248, 0.000 ms]`
     - `[disabled optimization for <SharedFunctionInfo renderHeightmapDda>, reason: Function is too big to be optimized]`
   - After Maglev deopt on S00→S01, `renderHeightmapDda` was permanently trapped unoptimized in Ignition/Sparkplug in Chrome 158, inflating `raycast` alone to **~52–60 ms/frame**.
2. **Fix in `fix/megastructure-followup` (`src/utils/fpsRenderer.ts:4234-4860,5048-5800`):**
   - Decomposed `renderHeightmapDda`'s hot inner loops into 6 monomorphic module-level helpers (`drawHeightmapFloorSpan`, `drawHeightmapCeilSpan`, `drawHeightmapWallSpan`, `drawHeightmapCeilDropSpan`, `drawHeightmapRiserSpan`, `compositeHeightmapBeams`) and pruned dead locals.
   - Re-running Chrome 158 `--trace-opt --trace-deopt` (`$SCRATCH/trace_new_raw.txt`) confirmed **0** `"Function is too big"` aborts and **successful `TURBOFAN_JS` compilation** of `renderHeightmapDda`, `drawHeightmapFloorSpan`, `drawHeightmapWallSpan`, `drawHeightmapRiserSpan`, and `compositeHeightmapBeams`.
   - `checksum_node.cjs` confirmed **`ALL 263a972a`** bit-for-bit identical pixel output across all test scenes vs pre-refactor `21bb064`.

### Multi-Run Variance Numbers (`4f01d0e` vs `21bb064` vs `fix/megastructure-followup`)

**1. Node 22 CPU Software Renderer (`640×360`, `N=160` frames, `node --expose-gc`):**

| Scene | `4f01d0e` avg | `21bb064` avg | `fix` avg (p50 / p95) |
| --- | --- | --- | --- |
| Zealot East Wing | 233.87 ms | 15.10 ms | **14.80 ms** (p50 14.49 / p95 16.16) |
| Sector 00 (`00-A`) | 197.73 ms | 17.05 ms | **16.45 ms** (p50 16.34 / p95 17.47) |
| Sector 01 (`01-A`) | 220.59 ms | 11.12 ms | **11.51 ms** (p50 11.29 / p95 14.14) |
| Sector 04 (`04-A`) | 163.12 ms | 14.50 ms | **14.11 ms** (p50 13.85 / p95 17.12) |
| Sector 05 (`05-A`) | 173.29 ms | 14.07 ms | **14.19 ms** (p50 13.98 / p95 15.37) |

**2. Headless Chrome 158 SwiftShader — Balanced Interleaved `n=6` Production Builds (`1280×720`, 2.8s/sector, per-trial stats):**

*(Earlier unfixed `21bb064` vs `4f01d0e` `ab_log.txt` `n=6` run showed `S01: 16.77±0.25 vs 14.22±0.38 fps`, `S04: 15.75±0.94 vs 13.34±2.87 fps [min 6.98]`, `S05: 16.87±0.65 vs 13.02±3.33 fps [min 5.58]`, proving the regression was real, deterministic V8 optimization loss—not measurement noise. Combined 3-way `n=6` A/B/C runs (`abc_log.txt` trials 0–3 + `abc_log2.txt` trials 0–1) below:)*

| Sector | `4f01d0e` (`old`) FPS (`mean ± sd`, `[min..max]`, `med`) / ms | `21bb064` (`c21bb`) FPS (`mean ± sd`, `[min..max]`, `med`) / ms | `fix/megastructure-followup` (`fix`) FPS (`mean ± sd`, `[min..max]`, `med`) / ms |
| --- | --- | --- | --- |
| **S00** | `16.88 ± 1.11` `[14.5..17.8]` med `17.30` / `59.51±4.34ms` | `15.07 ± 1.47` `[14.1..18.3]` med `14.60` / `66.92±5.61ms` | **`19.05 ± 0.39`** `[18.4..19.6]` med `19.05` / **`52.52±1.08ms`** |
| **S01** | `17.13 ± 0.59` `[16.3..17.8]` med `17.20` / `58.44±2.02ms` | `14.18 ± 0.33` `[13.7..14.7]` med `14.10` / `70.54±1.65ms` | **`19.17 ± 0.48`** `[18.3..19.9]` med `19.20` / **`52.21±1.32ms`** |
| **S04** | `17.00 ± 0.88` `[15.8..18.3]` med `17.00` / `58.98±3.04ms` | `14.50 ± 0.37` `[13.7..14.8]` med `14.65` / `69.01±1.83ms` | **`18.92 ± 0.64`** `[18.0..20.0]` med `18.80` / **`52.92±1.78ms`** |
| **S05** | `17.62 ± 0.33` `[17.1..18.1]` med `17.70` / `56.78±1.08ms` | `14.50 ± 0.06` `[14.4..14.6]` med `14.50` / `68.97±0.27ms` | **`19.15 ± 0.54`** `[18.3..20.0]` med `19.25` / **`52.26±1.47ms`** |

### Automap Throttle Evaluation & Adaptive Fix
- **Visible effect of <=20 Hz fixed throttling:** Drawing the `136×136` minimap at <=20 Hz visibly stepped/stuttered against a 60 Hz 3D viewport whenever rotating or walking because the heading arrow and tile grid lagged behind camera rotation by up to `50 ms` (~2–3 rendered frames). Meanwhile profiling (`?perf=1`) measured `drawAutomapCanvas` at under `0.6 ms` (`<4%` of a 16.6 ms budget).
- **Adaptive automap implemented (`src/components/FirstPersonTestScreen.tsx:3414-3433`):**
  - Redraws **1:1 every frame** whenever `Math.abs(cam.x - lastAutomapX) > 0.002`, `Math.abs(cam.y - lastAutomapY) > 0.002`, `Math.abs(normalizeAngleDiff(cam.angle, lastAutomapAng)) > 0.002`, or `activeGeo.layerId !== lastAutomapLayer`.
  - Throttles to **`>= 100 ms` (~10 Hz)** when stationary.
  - **Verified (`$SCRATCH/check_automap.py` on rebuilt `dist/`):** `IDLE_2S` `draws=16 / frames=40` (`automap 0.25ms`); `WALK_1.5S` `draws=26 / frames=26` (`automap 0.13ms`); `TURN_2S` `draws=32 / frames=32` (`automap 0.15ms`) (`ADAPTIVE_AUTOMAP_OK`).

---

## 5. Cleanup & Complete List of Out-of-Scope Changes

### `choiceIsRare` Post-Boss Reward Fix
- **Root cause:** `src/hooks/useEventHandlers.ts` called `initCardChoice(isRare)` (`setChoiceIsRare(isRare)`), and `src/components/EventScreens.tsx:5410-5612` expected `ctx.choiceIsRare`, **but `src/App.tsx` passed `choiceIsRare` only to `CombatScreens` and omitted it from `<EventScreens ctx={{ ... }}>`**. `ctx.choiceIsRare` was always `undefined`, causing post-boss reward screens to render `"Take Creature"` instead of `"Claim Rare Vessel"` / `"Spoils of the Slain"`.
- **Fix:** Added `choiceIsRare,` to `<EventScreens ctx={{ ... }}>` at **`src/App.tsx:8640`**.
- **Verified E2E (`verify_e2e_chrome.py` `p3b`):** `PASS Priority 5: Post-boss reward displays 'Claim Rare Vessel' & 'Spoils of the Slain'.`

### Everything Changed That Was Not in the Original Request
Separated transparently between `21bb064` and `fix/megastructure-followup`:

#### In `21bb064`:
1. **`src/utils/portalMath.ts` (new, 176 lines):** Rigid 2D portal plane intersection (`testSegmentPlaneCrossing`, `signedDistToPlane`) and orientation/velocity transform helpers (`PortalPlaneSpec`, `getPlaneLeftAnchor`, `computePortalTransform`, `applyPortalX`, `applyPortalY`).
2. **`src/utils/fpsRenderer.ts`:** Decomposed `renderDungeonFrame` into module-level helpers, added fast texture/color LUTs, pooled sprite/prop arrays to avoid per-frame allocations, and cached the vignette canvas.
3. **`src/data/dungeonLayouts.ts`:** Added `visualPlane` / `exitPlane` symmetry fixes (including `buildBunkerPortals` and `buildHelixPortals`), plus portal aperture/ceiling/floor height refinements so 90°/180° portals align seamlessly.
4. **`src/data/megastructureTracker.ts`:** Updated `summary`/`verifyNote` copy on 4 entries (`01-A/B`, `03-A`, `04-A/B`, `05-A`) to reflect exact coordinates and exit planes.
5. **`src/components/FirstPersonTestScreen.tsx`:** Added dev-only `window.__megaDebugHarness` inspection/teleport API and updated portal crossing / visual plane logic.
6. **`src/components/DevMenuScreen.tsx` & `src/App.tsx`:** Wired the Dev Menu **Archive** `Mega Stalker: ON/OFF` toggle (`megaStalkerEnabled` prop) alongside `Mega Debug [J/U/N]`.

#### In `fix/megastructure-followup`:
1. **`src/utils/fpsRenderer.ts`:** Further extracted 6 heightmap inner-loop helpers (`drawHeightmapFloorSpan`, `drawHeightmapCeilSpan`, `drawHeightmapWallSpan`, `drawHeightmapCeilDropSpan`, `drawHeightmapRiserSpan`, `compositeHeightmapBeams`) from `renderHeightmapDda` specifically to stay below Chrome 158 V8's TurboFan OSR bytecode limit, plus added the `fpsPerfProbe` timing struct.
2. **`src/utils/perfOverlay.ts`, `src/components/DevMenuScreen.tsx`, `src/components/FirstPersonTestScreen.tsx`:** Added dev-only `?perf=1` URL flag + Archive `Perf Overlay: ON/OFF` toggle (`sessionStorage` only), `<pre data-testid="perf-overlay">` timing accumulator, and adaptive automap redraw cadence.
3. **`src/components/FirstPersonTestScreen.tsx`:**
   - Guarded fall-arrest `blackoutAlpha = 1.0` with `if (stalkerEnabledRef.current && stalkerRef.current)` (`L2557-2559`).
   - Extended dev-only `window.__megaDebugHarness` with `blackoutAlpha`, `audio` reference, and `forceStalker` helper (`L709,713-720`) used for automated Stalker audio/luminance/toggle verification.
4. **`REPORT2.md`:** This verification report in the repository root.
