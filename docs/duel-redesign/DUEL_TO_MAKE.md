# Duel pictures to make

Written 2026-12-30. Ten pictures for the new duel table. Each prompt goes into a **new chat**.

**The idea:** one stone table holds everything, seen from a gentle angle. The table changes with the act.

**What changed since the first list:** the plinth, the Runnel with its hose, the clamp and the three jars are no longer painted. They are real 3D bodies, seen by the table's own camera, so their angle is always right. They only need a surface to wrap on. Brass comes from your `gold_surface.jpg`, bone from your `bone_surface.jpg`, slate is in the game already. **Only iron is missing.**

## How to do it

1. **Number 1 comes first.** All others copy their drawing style from it.
2. **Never attach a picture of the duel,** neither the game's nor one of the stills. The model copies it. Attach only what a prompt asks for.
3. **From above means from above.** If a slab, the tray or the plate comes out at a slant, it can't be used, however good it is.
4. Save what you keep under the name given, at full size. Do not trim or sharpen anything. At home that is `new title_art/chat copies`; for a remote session put it in `docs/duel-redesign/art`.
5. A small fault: ask for an edit ("Change only the left corner. Do not change anything else."). A wrong angle: new chat.
6. If something that should be see-through comes out filled in, keep it anyway. It can be cut open.

**If you run short of tries,** make 1 to 4 first. With those Act I can be finished. The rest can come one at a time.

**You don't need to make:** the plinth, the Runnel, its hose, the clamp, the jars, COMMIT and the letters on the decks (your own block letters, filled with your bone surface, as with the bosses' names), the cards and their backs, the cords, the slots, the blood, all numbers and words, the hands, the bosses, the poppets, the weather.

---

## 1. `duel_slab1.png`: the table of Act I, a grave slab

Everything else copies its drawing style from this one, so make it first and take your time over it.

**Settings:** 16:9, 2K, background `transparent`, PNG. **Attach:** nothing

```text
A wide landscape picture in 16:9, almost twice as wide as it is high. Not upright, not square.

One single, huge stone grave slab that has been lifted from a tomb and lies flat. It is a long rectangle with a chipped, broken outer edge; one corner has cracked off and lies a finger's width away from its place. A plain, worn border line is cut into the stone near the edge, half filled with black moss. Lichen in dull green-grey creeps in from two corners. The stone is cold grey with a trace of green.

Seen from exactly above, like a map: no perspective, no slant, no visible sides. The slab fills nearly the whole picture, with a narrow empty strip all round it.

Its surface is calm: broad, quiet areas with a few long cracks, because playing cards will lie on it. All the detail sits in the outer edge and the corners. The whole slab is rather dark, darker than the middle grey. Nothing lies on it: no objects, no holes, no carved pictures, no signs, no writing.

Style: a dark fantasy woodcut coloured by hand. Heavy black ink contours of uneven weight, dense hatching in the shadows, flat muted colour in three or four clear steps from dark to light. Everything is old, worn and filthy. It is a drawing, not a photo and not a 3D render. No paper texture, no border.

Light: dull, neutral light from the top left. Upper left edges catch it, the rest is in half shadow. No coloured light, no glow, no fog, no rain, no sparks, no flames: the game adds those.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow.
```

**Keep it only if:** it is flat from above, the middle is empty and quiet, and it is dark enough that a pale card would stand out on it.

---

## 2. `duel_iron.png`: old iron, a surface only

I wrap it round the plinth, the Runnel, the clamp and the cage of the great jar, so it must have no shape of its own.

**Settings:** 1:1, 2K, background opaque, PNG. **Attach:** `duel_slab1.png`

```text
A square picture, filled from edge to edge.

Image 1 shows only how to draw: its ink, its hatching, its muted colours and its worn stone. Do not copy the object in it.

Nothing but the surface of old black iron, seen from exactly above, as if a camera hung a hand's width over a big iron plate. Forged and beaten by hand: shallow hammer marks, fine pits, thin scratches in all directions, a few patches of dull brown rust, and a little dried blood, nearly black, in the deepest pits.

It looks the same everywhere: no part is lighter, darker or busier than another, and nothing draws the eye. No edges, no rivets, no seams, no plates, no object, no signs, no writing.

The light is perfectly even, with no bright side and no reflection.

Style: a dark fantasy woodcut coloured by hand. Heavy black ink contours of uneven weight, dense hatching in the shadows, flat muted colour in three or four clear steps from dark to light. Everything is old, worn and filthy. It is a drawing, not a photo and not a 3D render. No paper texture, no border.
```

**Keep it only if:** it could be cut anywhere and still look the same, and no single spot stands out.

---

## 3. `duel_eye.png`: the eye that goes into the plinth

It is its own picture because it follows the mouse.

**Settings:** 1:1, 2K, background `transparent`, PNG. **Attach:** `duel_slab1.png`

```text
A square picture.

Image 1 shows only how to draw: its ink, its hatching, its muted colours and its worn stone. Do not copy the object in it.

One single eyeball on its own, perfectly round, looking straight at us. The white is yellowed and threaded with fine dark red veins towards the edge. The iris is a dull amber with a narrow, upright black slit for a pupil, exactly in the centre. No eyelids, no lashes, no skin, no second eye, no nerve hanging from it.

The eyeball fills three quarters of the picture.

Style: a dark fantasy woodcut coloured by hand. Heavy black ink contours of uneven weight, dense hatching in the shadows, flat muted colour in three or four clear steps from dark to light. Everything is old, worn and filthy. It is a drawing, not a photo and not a 3D render. No paper texture, no border.

Light: dull, neutral light from the top left. Upper left edges catch it, the rest is in half shadow. No coloured light, no glow, no fog, no rain, no sparks, no flames: the game adds those.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow.
```

**Keep it only if:** it is round, looks straight ahead, and has nothing round it.

---

## 4. `duel_banner.png`: the banner for the turn and the Relics

It hangs from red cords that I make from the same threads as the menu, so it needs a rod to tie them to.

**Settings:** 9:16, 2K, background `transparent`, PNG. **Attach:** `duel_slab1.png`

```text
A tall, upright picture in 9:16, almost twice as high as it is wide.

Image 1 shows only how to draw: its ink, its hatching, its muted colours and its worn stone. Do not copy the object in it.

One narrow banner hanging from a short wooden rod. The rod is a crooked, dark branch with the bark worn off, a little wider than the cloth, with a deep notch near each end where a cord can be tied. The cloth is laced to it with coarse black stitches.

The cloth is thick wool in a dark, dried-blood red. It hangs straight down, three times as high as it is wide, with two or three soft, shallow folds. Both long edges are frayed and mended, and the bottom ends in a ragged fringe. The whole front is plain and empty: no pattern, no picture, no sign, no writing.

Seen exactly from the front, at eye level, with no perspective. No cords, no hands, no wall, no hooks. The rod and the cloth fill nine tenths of the height.

Style: a dark fantasy woodcut coloured by hand. Heavy black ink contours of uneven weight, dense hatching in the shadows, flat muted colour in three or four clear steps from dark to light. Everything is old, worn and filthy. It is a drawing, not a photo and not a 3D render. No paper texture, no border.

Light: dull, neutral light from the top left. Upper left edges catch it, the rest is in half shadow. No coloured light, no glow, no fog, no rain, no sparks, no flames: the game adds those.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow.
```

**Keep it only if:** the cloth is empty and dark, and the rod has room at both ends for the cords.

---

## 5. `duel_bones.png`: the dish for your bones

The number stands beside it, in your letters.

**Settings:** 16:9, 2K, background `transparent`, PNG. **Attach:** `duel_slab1.png`

```text
A wide landscape picture in 16:9.

Image 1 shows only how to draw: its ink, its hatching, its muted colours and its worn stone. Do not copy the object in it.

One shallow, long tray carved from a single piece of dark, worn wood, with rounded ends. Its left third is a small round hollow in which three little finger bones lie crossed over each other. The other two thirds are one plain, empty, sunken field.

Seen from exactly above, like a map: no perspective, no slant, no visible sides. The tray is three times as wide as it is high and fills most of the width.

Style: a dark fantasy woodcut coloured by hand. Heavy black ink contours of uneven weight, dense hatching in the shadows, flat muted colour in three or four clear steps from dark to light. Everything is old, worn and filthy. It is a drawing, not a photo and not a 3D render. No paper texture, no border.

Light: dull, neutral light from the top left. Upper left edges catch it, the rest is in half shadow. No coloured light, no glow, no fog, no rain, no sparks, no flames: the game adds those.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow.
```

**Keep it only if:** the right two thirds are empty, and the bones are small and clear.

---

## 6. `duel_plate.png`: the plate for the small buttons

One plate for all of them; the words are set by the game.

**Settings:** 16:9, 2K, background `transparent`, PNG. **Attach:** `duel_slab1.png`

```text
A wide landscape picture in 16:9.

Image 1 shows only how to draw: its ink, its hatching, its muted colours and its worn stone. Do not copy the object in it.

One long, narrow coffin plate of black iron with clipped corners, five times as wide as it is high. A thin raised rim runs round it, and at each end one square brass nail holds it down. Between the nails the plate is plain, smooth and empty. No writing, no ornament.

Seen from exactly above, like a map: no perspective, no slant, no visible sides. The plate fills nearly the whole width.

Style: a dark fantasy woodcut coloured by hand. Heavy black ink contours of uneven weight, dense hatching in the shadows, flat muted colour in three or four clear steps from dark to light. Everything is old, worn and filthy. It is a drawing, not a photo and not a 3D render. No paper texture, no border.

Light: dull, neutral light from the top left. Upper left edges catch it, the rest is in half shadow. No coloured light, no glow, no fog, no rain, no sparks, no flames: the game adds those.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow.
```

**Keep it only if:** the middle is plain and dark enough for pale words.

---

## 7. `duel_slab2.png`: the table of Act II, bone

**Settings:** 16:9, 2K, background `transparent`, PNG. **Attach:** `duel_slab1.png`

```text
A wide landscape picture in 16:9, almost twice as wide as it is high. Not upright, not square.

Image 1 shows only how to draw: its ink, its hatching, its muted colours and its worn stone. Do not copy the object in it.

One single, huge flat plate of bone, like the shoulder blade of a giant that has been sawn into a table top. It is a long rectangle, but its outer edge is grown, not cut: it swells and thins, and along the top edge the broken honeycomb inside of the bone shows. The bone is old, brown-grey and stained, never white, with fine, long cracks. Wet black mud has dried in the corners.

Seen from exactly above, like a map: no perspective, no slant, no visible sides. The slab fills nearly the whole picture, with a narrow empty strip all round it.

Its surface is calm: broad, quiet areas with a few long cracks, because playing cards will lie on it. All the detail sits in the outer edge and the corners. The whole slab is rather dark, darker than the middle grey. Nothing lies on it: no objects, no holes, no carved pictures, no signs, no writing.

Style: a dark fantasy woodcut coloured by hand. Heavy black ink contours of uneven weight, dense hatching in the shadows, flat muted colour in three or four clear steps from dark to light. Everything is old, worn and filthy. It is a drawing, not a photo and not a 3D render. No paper texture, no border.

Light: dull, neutral light from the top left. Upper left edges catch it, the rest is in half shadow. No coloured light, no glow, no fog, no rain, no sparks, no flames: the game adds those.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow.
```

**Keep it only if:** you see at once that it is bone, and it is still darker than the cards.

---

## 8. `duel_slab3.png`: the table of Act III, an altar

**Settings:** 16:9, 2K, background `transparent`, PNG. **Attach:** `duel_slab1.png`

```text
A wide landscape picture in 16:9, almost twice as wide as it is high. Not upright, not square.

Image 1 shows only how to draw: its ink, its hatching, its muted colours and its worn stone. Do not copy the object in it.

One single, huge altar slab from a chapel, of dark blue-grey slate. It is a long rectangle with a heavy, stepped edge like a church altar; a good part of the lower edge has been struck off, and one long crack runs from there in a zigzag through the stone, narrow as a hair. It is wet: thin, pale edges of water lie in the crack and in the shallow dips. In two corners the stumps of burnt-down black candles have melted onto the stone.

Seen from exactly above, like a map: no perspective, no slant, no visible sides. The slab fills nearly the whole picture, with a narrow empty strip all round it.

Its surface is calm: broad, quiet areas with a few long cracks, because playing cards will lie on it. All the detail sits in the outer edge and the corners. The whole slab is rather dark, darker than the middle grey. Nothing lies on it: no objects, no holes, no carved pictures, no signs, no writing.

Style: a dark fantasy woodcut coloured by hand. Heavy black ink contours of uneven weight, dense hatching in the shadows, flat muted colour in three or four clear steps from dark to light. Everything is old, worn and filthy. It is a drawing, not a photo and not a 3D render. No paper texture, no border.

Light: dull, neutral light from the top left. Upper left edges catch it, the rest is in half shadow. No coloured light, no glow, no fog, no rain, no sparks, no flames: the game adds those.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow.
```

**Keep it only if:** the edge says altar, the stone looks wet, and the middle is still quiet.

---

## 9. `duel_slab4.png`: the table of Act IV, charred

The game makes the cracks glow, so they should be dark in the picture.

**Settings:** 16:9, 2K, background `transparent`, PNG. **Attach:** `duel_slab1.png`

```text
A wide landscape picture in 16:9, almost twice as wide as it is high. Not upright, not square.

Image 1 shows only how to draw: its ink, its hatching, its muted colours and its worn stone. Do not copy the object in it.

One single, huge slab of stone that has been through a great fire. It is a long rectangle whose outer edge has burst and flaked off; pieces have broken away all round and lie a finger's width from their places. The surface is charred black and dark brown, covered in places by a net of shrinkage cracks like burnt wood. The cracks are deep and black, not glowing. Grey ash has gathered along the border.

Seen from exactly above, like a map: no perspective, no slant, no visible sides. The slab fills nearly the whole picture, with a narrow empty strip all round it.

Its surface is calm: broad, quiet areas with a few long cracks, because playing cards will lie on it. All the detail sits in the outer edge and the corners. The whole slab is rather dark, darker than the middle grey. Nothing lies on it: no objects, no holes, no carved pictures, no signs, no writing.

Style: a dark fantasy woodcut coloured by hand. Heavy black ink contours of uneven weight, dense hatching in the shadows, flat muted colour in three or four clear steps from dark to light. Everything is old, worn and filthy. It is a drawing, not a photo and not a 3D render. No paper texture, no border.

Light: dull, neutral light from the top left. Upper left edges catch it, the rest is in half shadow. No coloured light, no glow, no fog, no rain, no sparks, no flames: the game adds those.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow.
```

**Keep it only if:** the cracks are dark and clear, and nothing in it glows.

---

## 10. `duel_banner4.png`: the banner of Act IV, burnt

**Settings:** 9:16, 2K, background `transparent`, PNG. **Attach:** `duel_banner.png`

```text
A tall, upright picture in 9:16, almost twice as high as it is wide.

Image 1 is a banner. Draw the same banner after a fire, in the same place, the same size and the same drawing style: the same rod, now charred black and cracked, with the same two notches, and the same cloth. The lower quarter of the cloth has burnt away and ends in a ragged, black edge that rises and falls. Above it are a few small burnt holes near the edges. The middle of the cloth is whole, plain and empty, darkened by soot.

Seen exactly from the front, at eye level, with no perspective. No flames, no glowing edges, no smoke: the game adds those.

Style: a dark fantasy woodcut coloured by hand. Heavy black ink contours of uneven weight, dense hatching in the shadows, flat muted colour in three or four clear steps from dark to light. Everything is old, worn and filthy. It is a drawing, not a photo and not a 3D render. No paper texture, no border.

Light: dull, neutral light from the top left. Upper left edges catch it, the rest is in half shadow. No coloured light, no glow, no fog, no rain, no sparks, no flames: the game adds those.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow.
```

**Keep it only if:** it lines up with the first banner, and the middle is still whole.

