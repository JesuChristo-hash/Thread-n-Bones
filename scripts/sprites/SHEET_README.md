# Caverns of Tob: sprite pack

Rendered by the game's own drawing code. Sprites are not image files in the game: they are drawn from code.

## Files
- `labelled_1_actors.png`, `labelled_2_tiles_and_items.png`, `labelled_3_worldmap.png`: enlarged, with names. Look at these.
- `actors.png`, `tiles.png`, `items.png`, `worldmap.png`: actual size, no labels, no gaps, 16 cells per row. Edit these.
- `sprite_map.json`: name, group and pixel position of every cell in the actual-size sheets.

## Actors: `src/utils/tob/tobActorSprites.ts`
- Drawn 16 wide x 20 high. The game adds a 1px dark outline (#05080c), so cells here are 18x22. Do not draw the outline.
- Each sprite is 20 strings of 16 characters plus up to five colours: `.` clear, `0` ink (#070c10), `1` main, `2` second, `3` highlight, `4` accent (eyes, blades), `5` second accent (optional).
- Transparent background, one frame, no animation.
- Status tints recolour slots 1-5, so keep to those slots or tints will break.
- Overlays (wings, horns, implants) are painted at fixed pixel positions on top of all 12 player bodies. If the bodies change pose or proportions, the overlays must move too. Most change only 2-7 pixels, so they barely read today.
- Keep the sprite ids.

## Local tiles and ground items: `src/utils/tob/tobLocalTiles.ts`
- Cells are 22 wide x 26 high. Tiles are opaque, with the ground baked in; ground items are transparent.
- Objects (furniture, containers, plants, stairs, items) are character grids like the actors. Ground, walls, liquids, doors, fences, huts, pillars and paths are drawn by code.
- Letters on walls, fences, hedges and liquids are the sides that join a neighbour. Edges must keep lining up.
- Objects are shown on salt dune ground; in play they sit on the local ground. Ground is kept very dark so that creatures stand out.
- One item shape serves a whole category; slot `2` takes the item's own colour. The colours shown are samples.
- Not shown: the dimmed copy used for remembered ground, inner-corner pieces, and spare wall, hut, hedge and liquid variants (one of each shown).

## World map: `src/utils/tob/tobOverworldArt.ts`
- Drawn as vector shapes on a 24x24 unit square and scaled to the screen. The 48x48 cells here are a sample size.
- Terrain varies by position, so the four variants are examples. Caravan tracks, quest pennants and the pilgrim marker are not shown.
