# The duel table: handoff

Written 2026-12-30 for a fresh session on another machine. Branch `duel-redesign`, cut from `main` at `57873279`.

**Where it stands:** the new table can be played on a test address, over the game's real duel; players still get the old one. The solid pieces are baked in every state. None of the owner's new pictures is in yet, so stand-ins fill in (see "The test address").

**Read `FEEDBACK.md` next:** the owner has played it and most of the look is to change. Where that list and this file disagree, the list wins.

**Wait for the owner to say they are ready before starting.** Until then: read, look at the pictures, ask nothing that is answered here.

## Look at these first

| File | What it is |
|---|---|
| `looks/act1_two_poppets.jpg` | an ordinary duel, both poppets out |
| `looks/act2_weaver_phase2.jpg` | a boss duel with both poppets and the phase count |
| `looks/act3_zealot_committed.jpg` | a boss duel just after COMMIT |
| `looks/act4_target10.jpg` | Act IV, Runnel with the higher target (+10): clamp and hose sit lower |
| `looks/props_in_3d.jpg` | plinth, Runnel, hose and the three jars alone |
| `looks/today_all_states.jpg` | **how the real pieces look today, in every state.** The new ones must be able to show all of it |

`DUEL_TO_MAKE.md` holds the ten picture prompts. New pictures land in `art/` under the names given there.

## What the owner asked for

1. The view must be gentle. **Cards in play lie at the table's own angle, each in its slot** (the owner's Round 2); those in hand and those still waiting are never tilted or warped, only scaled, so they stay readable.
2. Everything else is redesigned to fit that view. What each piece is and does stays the same.
3. The Runnel, the plinth and the jars are **3D bodies** at the table's true angle, because an image model will not hit the angle.
4. The Runnel is really a **glass vial gauge**. A **hose** runs from it to the jar, and there are **three jars of different sizes**. Look at today's pieces before changing them.
5. The slab changes with the act. The owner liked the idea and wants it refined.
6. The Ossifex's hands hold the queued cards only in ordinary duels and his own. The three other bosses stand behind the table themselves.
7. The banner hangs from strings. It may move right and down to make room for the Runnel and the jar.
8. COMMIT gets the carved letters of the boss names.
9. The act's title and COMMIT were too far left: both are now centred on the table's left part. Room is kept for two poppets, and in boss duels for the phase count.
10. The brown deck platforms overlapped: each deck now has its own bed.
11. Every act has its weather, here as on the map: I mist; II slight dark clouds, light rain, a little wind; III rainstorm, heavy wind, lightning; IV the world burns, things are charred, embers still eat at them.

Points 9 and 10 have not been confirmed by the owner on the newest stills. Ask when showing the next picture.

## The table in numbers (stage 1280x720)

- Scale at height `y`: `k(y) = 1 - (516 - y) * 0.00031`
- Column lines, `i` = 0 to 4: `X(i, y) = 640 + (i - 2) * 126 * k(y)`
- Table edges: `640 - 476k - 34` and `640 + 476k + 34`; the far edge lies at y 200
- Rows (centre y): queue 66, foe 208, own 361, hand 533. Card scale: queue .85, foe .905, own .985
- Camera for the 3D pieces: a circle on the table is .775 as high as wide, so it looks down at 51 degrees from a distance of 2620. One unit is one stage pixel at y 516; the centre of view is (640, 516); x right, y away from us, z up. Plinth centre (-378, 118), Runnel axis x 307 from y -44 to 434, jar (422, 4)

| Piece | Place on the stage |
|---|---|
| Act title, "Stage n, Depth n" under it | centre x 300, above the far edge |
| Boss: name, then "Phase I of II" between wax seals | on the table, name at y 224 |
| Poppets | feet at y 333, 110 high; boss duels y 338, 76 high |
| Plinth | centre (272, 428) |
| COMMIT | left 177, top 504, 178x46 |
| Small buttons | centre x 266, y 574 and 611 (dev builds: a third at 648) |
| Runnel | x about 946, y 208 to 556 |
| Jar, bones under it | foot (1058, 512), bones (1058, 551) |
| Decks | centres (953, 640) and (1069, 640) |
| Banners | on threads: place or boss and the turn at x 84, Relics at x 1196 (`TableBanners.tsx`) |

Blood runs through the hose from the Runnel into the jar. (The line across the table from the plinth is gone: the owner did not want it.)

## What the real pieces do today (all of it must survive)

Find things by symbol, line numbers move.

**Plinth** (`DuelScreen.tsx`; the eye is `TalismanEye` in `TransitionOverlays.tsx`; the press is `handleTalismanPrick` in `useDuelInteraction.ts`). Round iron dish, brass rim with four clasps and four lugs, 32 ticks, two rings of inscription, the star (`assets/text/plinth.png`), cracks, a lidded eye.
- At rest: nearly black, COMMIT in dull tan. Not your turn: 60% and grey, cannot be pressed
- Pointer on it: star, inscription, cracks, ticks and clasps light up red; the iris turns from amber to crimson; COMMIT turns red
- Pressed: sinks a pixel. Then all scarlet, the word becomes COMMITTED, lit until the turn is over
- The eye follows the pointer over the whole field and returns to the middle when it leaves
- Keys commit too, the lessons ask `mayDoRef` first, and `data-duel-part="commit"` must stay on it

**Runnel** (`BloodRunnelGauge.tsx`). Slate and brass housing, a glass tube between brass ferrules, a grate at each end.
- Runs from -5 to the win target: +5, +10 after one Ossifex is beaten, +15 after two (`getWinTargetForLap`). One tick a point, so up to 20. Needles at 0. The current tick is red, passed ones reddish. Waves, bubbles, half a second of easing
- Clamp at +4. Turn I: shut, with a wax seal "I". At +3 it strains and glows. Blood past +4 on turn I: seal gone, glass cracked, jaws bent, shards, mist, the callout "TURN I SEAL / SHUNTED +n OZ" or "CAPPED AT +4", a jolt. Later turns: scarred if it broke, else open and a little apart
- At -3 and under the lower grate glows. Won: all of it glows, the upper grate pulses, "OVERKILL" above
- Higher target: wax tag "+10" or "+15" on top. Bleeding out: wax tag "-n" at the foot, drips, the callout "BLEEDING OUT / LEAKED -n OZ"
- Shakes on rumbles and heavy blows; `RiteDrop` falls into it

**Hose and jars** (`BloodBankVessel` and `JAR_TIERS` in `DuelTelemetryBanner.tsx`). Brass spigot with a small red valve on the Runnel's right side; a braided, see-through hose arches into the stopper. It shows blood once the jar has any and pulses while it pours; a stream falls from the neck.
- Jar 1, up to 19 oz: squat bottle, wax-dipped cork, brass saucer. Jar 2, 20 to 49: tall, brass bands, thumbscrew, stepped foot. Jar 3, 50 and more: large, iron cage, double valve, clawed foot
- A bigger jar comes only at the start of a battle (`pendingJarTierRef`, saved as `jarTier`)
- The number counts up in steps with "+n oz" beside it and a red glow; etched marks, bubbles, waves

**Bones** (`BoneOssuaryPlaque`): glows gold and grows on a gain, red and shrinks on a spend; `MarrowFall` falls into it.

**Poppets** (`DuelScreen.tsx`, `assets/text/effigy.png`): the foe's (`bossTotem`: ordinary battles or the Weaver; red, hers purple, mirrored) and the player's (`activeTotem`, once it has head and body), each with tag and hover note.

**Act info** (`StageDepthPlaque`): "Stage n, Depth n", in boss duels the phase: two phases, the Ossifex three (Ossuary, Shadow, Eclipse), with a moment for a breaking phase.

**Banner** (`DuelTelemetryBanner`): turn numeral, usable Relics, sways by act, burnt edge in Act IV.

## The 3D pieces

`tools/props.cjs` draws them as solid bodies (signed distances in one fragment shader, no library; the project has none and needs none) with ink lines and hatching to match the painted figures.

**The camera never moves,** so the plan is not to run this in the game. Bake each piece to pictures at the true angle and move only layers over them: blood, eye, clamp jaws, hose glow, tick lights. That is cheap on weak machines and on phones.

Still missing or rough:
- Broken clamp, cracked glass, scars, wax tags, glowing grates, overkill, pouring blood, etched marks: not modelled
- Jar 2 lacks its thumbscrew; jar 3 its double valve. Stoppers are plain grey blocks; they should be wax-dipped cork and brass
- The hose reads as a ribbed tube; it should be braided and see-through
- The inscription and the star are invented lines; lay the real `plinth.png` on instead
- The iron looks more like stone. `duel_iron.png` is meant to cure that
- Small teeth on edges at 1920 wide: render larger and shrink

Only the plinth lit red and at rest exists. Hover, press and grey are not drawn.

## Running the tools

They sketch over the running game; nothing here is part of the build.

```
npm ci
npm i --no-save playwright && npx playwright install --with-deps chromium
npm run dev                                             # leave it running
node docs/duel-redesign/tools/props.cjs props.png 1 .3 0 0.80,0.92,1.0 1920 5 0 1
node docs/duel-redesign/tools/mock.cjs try1 1 - 2 props.png 9
node docs/duel-redesign/tools/states.cjs                # films today's pieces
```

- `mock.cjs` and `states.cjs` read `GAME_URL` (default `http://localhost:3000`) and write to `tools/out/`, which git ignores.
- `ANGLE=swiftshader` where there is no graphics card. On Windows never use Direct3D for `props.cjs`: the shader takes over a minute to compile there, two seconds with `gl`.
- Only ever tried on Windows. If a script fails on Linux, the finished pictures in `looks/` and `tools/props/` are enough to go on.
- `mock.cjs` pushes today's markup about by hand. It is for looking at, never to be built on.

## What to build next

1. Done: a playable test page (see "The test address").
2. Done: the slab and the 3D pieces in all their states, by `node scripts/build-duel-props.mjs [slab|plinth|runnel|jar|hose|commit|plate|bones|deck|lid|eye|exact name ...]` into `public/assets/duel/`. Camera, places and boxes are `src/components/duel/table/tableWorld.json`, read by the script and by `tableGeometry.ts`: change them only there and bake again. The shapes are `scripts/duel-props/shader.mjs` and `slab.mjs`. It uses the slate until `art/duel_iron.png` exists, and the act's stone until `art/duel_slab<n>.png` does.
3. Put each picture in as it arrives. `duel_slab1.png` first: it sets the drawing style for the rest.
4. Weather and moving threads, then Lite Mode and phones.
5. Only when the owner is happy: replace the duel in the game.

## The test address

Only for whoever may open the Dev Menu (`hasDevAccess`: a local copy, or a browser unlocked with `?dev=1`).

- `?table`: the whole game, every duel on the new table.
- `?table=3&boss=weaver&dolls=2&oz=34&laps=1`: straight into one duel (act 1-4; `zealot`, `weaver`, `begotten`, `ossifex`; poppets 0-2; ounces; Runnel to +5, +10, +15). The small **Table** panel at the bottom left sets the same, and **Old look** swaps the looks in the middle of a duel. Such a duel has its own save, so a real run is not touched; lifetime records count as in any Dev Menu duel.

It is the same `DuelScreen` with `isNewTable` on: rules, hooks, lessons and cards are shared, and only the drawing differs. `src/components/duel/table/` holds the look: `tableGeometry.ts` (every number, pure), `TableBackdrop` (land, boss, slab, hands), `TableFurniture` (everything on the table but the cards), `TableRunnel`, `TableJar`, `TablePlinth`, `TablePieces` (buttons, bones, piles), `TableBanners`, `bloodLife.ts` (how blood moves by itself), `table.css`. A new state of the Runnel, the jar or the plinth has to be drawn in both looks until the old one goes.

Blood is a second picture of the same piece, full (`_full`), uncovered to where the blood stands; a third (`_front`) is the near side of the glass and lies over both. So a new height or animation never needs a new bake.

Still missing or a stand-in:

- All the owner's pictures: slabs, iron, banner. The slab is the act's stone carved by the bake; the banners are cut from today's cloth (`ClothBanner`).
- The threads to the queued cards and both banners' threads are drawn lines. They are to come from the title's rig.
- Lite Mode wears the new look with the blood alive at 20 frames a second and the other loops still. Phones have not been tried.
- `duel_warmup.html` still holds the old look, on purpose, until this one is final.
- The owner has not yet confirmed points 9 and 10 above on a playable table.

## Rules that hold for this work

- `CLAUDE.md` in the root holds; read its parts on card art, the first duel, Lite Mode, the title's warm-up and the bosses.
- **Before every commit:** `npx tsc --noEmit && npm run build`, both clean. Source and `dist/` never in one commit. After touching the duel also `npx tsx scripts/check-first-duel.ts` and `scripts/check-first-battle.ts`.
- **No push to `main` and no deploy without the owner's yes** for that batch. Work stays on this branch.
- Never repaint card frames or card backs, never stretch the owner's art. Cards in hand never tilt; those in play and the two piles lie at the table's angle in slots and wells cut to match.
- Threads and cords come from `src/components/title/titleRig.ts` and its shader, never a drawn curve. They are a dark, deep red. Motion is small and heavy and settles fast.
- Glowing titles smoulder in dark red, never bright.
- Every move in a duel asks `mayDoRef`; the lessons find things by `data-duel-part`. Both must go on working.
- The old picture stays for Lite Mode, reduced motion and machines without WebGL until there is a still version of the new one.
- `public/assets/duel_warmup.html` is made from the duel's markup: remake it once the look is final.
- Prompts for pictures are written from words; never attach a picture of the old design.
- Small changes: checks are enough, no need to play the build. Bigger ones: show a still, with an honest list of what is missing.
- The repository is public: no keys, no names, nothing private.

## Not here

Another session's Howdah work was not committed when this branch was cut and is not part of it. Leave `src/components/howdah/` and `src/utils/howdah/` alone.
