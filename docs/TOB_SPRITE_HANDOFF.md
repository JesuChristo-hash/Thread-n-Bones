# Caverns of Tob: sprite handoff

For a new window carrying on the class sprites. Read this and `CLAUDE.md`; nothing else is needed for sprite work. The rest of the plan is in `docs/TOB_PLAN_HANDOFF.md`.

## Where it stands

| Sprite | State |
| --- | --- |
| Marauder (drawn by the user), Pilgrim, Gunslinger, Warden, Tinker | done, and the standard for all the others |
| Nomad (Gemini's, reworked), Apothecary, Praetorian, Artifex, Syzygyrior, Hydrarch, Consul | done: all twelve classes are redrawn |
| Townsfolk: exarch, elder, tinker, armssmith, armorsmith, apothecary | done (Gemini's batch 1, with Claude's hammer and apothecary head) |
| Townsfolk: farmer, herder, weaver, scavenger, lensgrinder, mayor | done (Gemini's batch 2, with Claude's loom, lens and mayor's chain) |
| Townsfolk: caravaneer, warden, chrome_warden, bounty_warden, and a second armorsmith | done (Claude's; Ken turned down Gemini's batch 3 as drifted: upright, evenly filled bodies, small heads, no near-side slab) |
| Townsfolk: dromad | done (Fusion-1: Tob diagonal slab + Qud open camel head, wavy sash and staff) |
| Creatures (Batches 1–3: 18 of 48) | done (`cave_rat`, `dune_skitter`, `sand_adder`, `mud_stilt_heron`, `brine_crab`, `weeping_jelly`, `glassback_tick`, `survey_drone`, `cliff_vulture`, `scree_ram`, `tile_sweeper`, `sporeling`, `rib_crawler`, `kiln_penitent`, `worker_ant`, `skeletal_thrall`, `salt_coyote`, `cave_scorpion`) |
| Creatures (remaining 30) and bosses/specials | **next**, in batches of 6 using the fusion formula |

The Consul is an envoy, not a king: Ken turned down every crown and cape, and picked a gold sunburst collar.

Heads already taken: open round hood, trailing hood, wide hat, tower top, goggles and wild hair, domed turban with scarf, curling hood with a green face, crested helmet, flat-topped visor, crescent-moon mask, diving globe with water in the window, sunburst collar.

## The house style

It borrows the method of *Caves of Qud*'s sprites (two colours, dark ground, empty space doing part of the drawing) but is heavier. Never copy a Qud sprite.

1. **Turned three-quarters to the right**, usually leaning. A few rigid ones (Warden, Praetorian, Artifex) keep the row from leaning all one way.
2. **One solid slab on the near side.** It holds the silhouette at tiny size. It need not be a cloak: a pack, a shield or a machine arm does it.
3. **The far arm and leg are only a few loose cells.**
4. **A dark pocket carved into the shape**, behind a lantern, a gun hand or a flask. Not just gaps around it.
5. **Big head**, about a third of the height, with an outline no other class has. A dark face with a little accent colour in it.
6. **Boots in the accent colour**, two rows at most.
7. **One thing exaggerated until it is nearly silly**, like the Gunslinger's hat.

Ways we got it wrong, so nobody repeats them:

- Every part filled in, with thin gutters between: block-men. Came from a rule that limbs be thick, straight and joined.
- No slab at all, only lit edges: he fell to bits beside the others.
- Long one-cell limbs: noodles. Two-cell bowed ones: gangly.
- A beak the same width as the head: a noodle-headed monster.
- Dark holes in a hat read as eyes. Dots and dashes on a flat shape read as a face. A row of small gaps in a helmet reads as teeth.
- Cloaks on everyone. The user noticed.
- Judging a sprite alone, or on teal with a black outline. Both flatter it.
- Counting cells to prove a sprite is good. The numbers matched and the sprite was still bad.

### The fusion formula (for batching creatures)

1. **Density:** 35–42% fill (~112–135 lit pixels on 16×20) for humanoids and tall actors; lower bounding box (rows 8–19) for small scurriers.
2. **One solid near-side slab** (Tob's weight: diagonal cloak, carapace, mantle, or pack) so the silhouette holds at 1×.
3. **Open calligraphic head / core** (Qud's airiness): top-lit brow/snout/rim opening into `#090908` with at most a 2–3px floating cheek, jaw, or visor mark — never a 1px black pupil or nostril dot inside a solid pale block.
4. **1px dark air-gaps at joints:** disconnect head/neck, far limbs, props, and grounded boots with clean dark channels.
5. **Thin 1–2px accent trim (`2`):** 25–35% of lit pixels as sash, staff, rim, venom, or 2-row grounded boots — avoid solid amorphous blobs.
6. **Five creature archetypes:** Robed/Humanoid, Low Quadruped/Scurrier, Tall/Winged/Coiled, Amorphous/Fungal/Flora, Construct/Monolith/Boss.

## How a round goes

1. Write one brief: who they are, the grid in the game now, what to keep, what to rebuild, the style above, the two colours. Ask for 20 rows of exactly 16 characters.
2. Claude and Gemini each draw it without seeing the other's. The user carries messages between them and pastes them whole; a paste with no words of the user's own is Gemini talking. The user marks their own words with "Ken here" when it might be unclear.
3. Do not show or describe your own version until Gemini's has arrived.
4. Show the current one, both new ones and a blend, **beside the finished classes**. Say plainly which is best and what is weak, your own included.
5. The user picks. Nothing goes in the game before that. When the user edits a sprite or draws one, that is usually the best version.

Gemini has been stronger on bodies, stance and lean; Claude on props and silhouettes. Blends of the two have won most rounds.

## The tool

`scripts/tob-sprite-try.ts` (needs Playwright's Chromium, except `set`). A draft is a text file of 20 rows; `.` is empty, `2` the accent, `3` the pale colour.

```bash
npx tsx scripts/tob-sprite-try.ts only out.png "In the game now=player_consul" "Claude's=draft.txt:player_consul"
npx tsx scripts/tob-sprite-try.ts lineup out.png "New consul=draft.txt:player_consul"
npx tsx scripts/tob-sprite-try.ts set player_consul draft.txt
```

`set` writes the grid. Mutations and implants are no longer drawn on the body (Ken's call): no shared art fits twelve different shapes.

Then `npx tsc --noEmit`, a build, and every `scripts/check-tob-*.ts` (about two minutes with `xargs -P 3`), one commit per sprite.

## House rules that matter here

- Working in the cloud: never build or commit `dist/`, never deploy. A trial build goes to a folder outside the repo.
- Merging to `main` and deploying each need the user's word, every time.
- Do not fetch the Qud wiki.
- Files changed in this work: `src/utils/tob/tobActorSprites.ts` and these docs. No engine code.
