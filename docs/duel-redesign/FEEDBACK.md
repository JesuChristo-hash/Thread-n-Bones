# The owner's notes on the new table

Tick a line only once the owner has seen it and agrees. "Asked" is the owner's own wording; "Found" is what the code or a test showed; "Plan" is only a proposal.

## Round 1, 2026-12-30, after playing the first playable table. All of it is built and on the test page; no line is ticked until the owner has seen it there.

### Broken

- [ ] **1. Asked: the eye in the plinth doesn't track and sits outside the eye.**
  Found: confirmed. The baked picture already holds a white eyeball in its lids; `TablePlinth` draws a second, moving iris about 6 pixels lower, clipped by a larger almond than the baked opening, so it lies over the lower lid. Up and down it hardly moves (2.6 pixels at most). It follows `mousemove` only, so never a finger.
  Plan: bake an empty socket. The whole ball lies behind it and is cut by the baked opening itself, moves clearly both ways and listens to the pointer. A blink belongs here too.
- [ ] **2. Asked: the jars snap to fill new volume instead of steadily rising.**
  Found: `useJarCount` counts whole ounces for at most about 0.3 s and the surface jumps with each; the first ounce jumps to 18% (`getJarFill`), and jar 1 is full at 12.5 oz though it is used up to 19.
  Plan: the surface gets its own eased height, as the Runnel's has, rising for as long as it pours; the number follows it. Refit jar 1 to its real range. `getJarFill` and `useJarCount` are shared with the old look.
- [ ] **3. Asked: plinth press is barely registered visually.**
  Found: the press is 2 pixels and 0.8% smaller (`.tbl-dish` in `table.css`), and hovering already lights nearly everything, so nothing is left for the press.
  Plan: hover only smoulders. A press sinks the dish into its ring with the ring's shadow over it, the light runs outward from the eye, blood wells up, and it stays down and lit until the turn is over.

### Look of the solid pieces

- [ ] **4. Asked: the angle for the plinth is too hard.**
  Found: every solid piece is seen from 51 degrees (a circle is .775 as high as wide) while the cards lie flat to the eye, so the plinth looks as if it stood in another picture.
  Plan: look from further above for all pieces at once, never the plinth alone. Try .85, .90 and .94 side by side. `DOWN` in `tableGeometry.ts`, `E` and `SE` in `build-duel-props.mjs` and the slab must stay the same camera. Settle this first: everything below is baked with it.
- [ ] **5. Asked: jars 2 and 3 are far less detailed than their 2D counterparts.**
  Plan: compare with `JAR_TIERS` and `BloodBankVessel`, and `looks/today_all_states.jpg`, part by part. Jar 2: brass bands, thumbscrew, stepped foot. Jar 3: iron cage with rivets, double valve, clawed foot. Etched marks and real stoppers on all three.
- [ ] **6. Asked: the blood gauge and jar blood doesn't look like blood, it looks like dull red paint.**
  Found: it is one flat red with a flat ellipse on top.
  Plan: nearly black where it is deep, red only where light comes through at the glass; a wet, sharp highlight; a dark surface with a thin bright rim climbing the glass; a film left behind when it falls; slow clots and bubbles. The same blood in vial, hose and jar.
- [ ] **7. Asked: current 3D elements are generally underwhelming in their visual presentation.**
  Found: iron is slate from a stand-in, every edge has the same light, and highlights are missing, so metal, stone and glass look alike.
  Plan: separate the materials (iron with cold highlights, warm brass, clear glass with reflections and thickness), a stronger light from the top left, real contact shadows on the slab, and more relief in the plinth.

### Places

- [ ] **8. Asked: the jars are too close to the decks.**
  Found: the jar's foot is at y 512, the bone counter at 551 and the decks begin at about 580, all in one column.
- [ ] **9. Asked: the edge of the board by the enemy has their card spaces too close to the edge.**
  Found: the table's far edge is at y 200 and the foe's row begins at 208.
  Plan: a clear margin of stone, about 24 pixels or more. The queue, the hands and whoever stands behind the table move with it.
- [ ] **10. Asked: the stage/depth element looks weird floating where it is, just sorta with no place to be.**
  Plan: it gets a body of its own on the table, for example cut into the slab's border, where a boss's name and phases then stand too. Never loose words over the painting.
- [ ] **11. Asked: banner placement feels wrong.**
  Found: it hangs in the empty dark beside the table, tied to nothing that can be seen.
  Plan: show the owner two or three places as stills before building one.
- [ ] **12. Asked: the red pip running through the center of the board is not needed.**
  Read as the line of blood from the plinth to the Runnel (`VEIN` in `TableBackdrop.tsx`). Remove it, its lit copy and its groove.

### Clashing with the new design

- [ ] **13. Asked: the decks are not angled/3D and look out of place.**
  Plan: two solid stacks seen by the table's camera, thickness by the cards left, lying in the slab. This replaces the old rule for the piles only: cards in play and in the hand still never tilt.
- [ ] **14. View Deck button**
- [ ] **15. Sanctuary button**
- [ ] **16. COMMIT / COMMITTED text** (still cannot say COMMITTED: the carved letters have no D)
- [ ] **17. Bone counter**
- [ ] **18. Poppets, player's and enemy's**
- [ ] **19. Stage/depth element** (together with 10)
  Found for 14 to 19: these are the old flat pieces laid on top, with their own light, outlines and shadows.
  Plan: each becomes a thing on the table, in the same materials and light as the solid pieces. The poppets lie on the stone with weight and shadow; their picture itself is not repainted or stretched.

### Said while Round 1 was being built (built too, not yet agreed)

- [ ] **20. Asked: if the decks are 3D/angled they should have angled slots in the board.** The piles' wells are cut in the solid world (`wells` in `duel-props/slab.mjs`), so they lean and narrow with the piles.
- [ ] **21. Asked: animation for the blood runnel; it had bubbles and a wavy surface; blood can glow or bubble and still be blood.** `bloodLife.ts`: swell, bubbles, rising embers and a slow heartbeat, livelier the nearer the blood is to its mark. The jar has the same.
- [ ] **22. Asked: likes the text on the 3D buttons, but its legibility is low; COMMIT has a weird dark box below it.** The plates' fields are nearly black and the words pale bone; the box was the bake's shadow filling the picture and is gone.
- [ ] **23. Asked: the poppets' coffins are neat; the poppets should sit in them better, be re-angled so they nestle inside, and bosses be accounted for.** Deeper coffins with the rim's shadow over the doll; each doll is turned along its coffin (`LEAN`). The Weaver's lies there like any foe's; the other bosses bring none, and a coffin with nobody in it has its lid nailed on.

- [ ] **24. Asked: the words on the plate above the poppets may be too small to read.** The plate is larger and its words went from about 11 to 13.5-18 pixels; the buttons, the poppets' names, the jar's "oz" and the banner's "Turn" grew too. Nothing written on the new table is under 12 pixels on the 1280 wide stage.

### Decided on the way, for the owner to overrule

- The camera is `down` .87 in `tableWorld.json` (was .775). Another angle is one number there and a new bake.
- The banner hangs from above, over the table's far right corner, broad and short, with the Relics side by side.

## Order of work

1. The angle (4), as stills to choose from, together with a layout that settles 8 to 13.
2. Materials, blood and light (6, 7), shown on the plinth and jar 1 first.
3. Bake all pieces again with the new detail (5) and an empty eye socket (1).
4. Movement: eye, press, filling (1, 2, 3).
5. The remaining pieces (13 to 19).

Everything under "What the real pieces do today" in `HANDOFF.md` must survive, as must `mayDoRef` and `data-duel-part`.

## Round 2, 2026-12-30, after playing the rebuilt table

- [ ] **R2.1. Asked: buttons text still needs refining (title plate, View Deck, Sanctuary).**
- [ ] **R2.2. Asked: little bones in counter can just be a Bone Symbol as long as its angle is right, doesn't have to be 3D. Also text is hard to read on that wood.**
- [ ] **R2.3. Asked: no glow around decks when it's time to draw a card.**
- [ ] **R2.4. Asked: cards don't nestle in their slots (test slightly angled cards), and the card slots should be a little more detailed than just impressions in the stone.**
- [ ] **R2.5. Asked: commit/committed + plinth glow is very weak.**
- [ ] **R2.6. Asked: blood glowing effect flickers.**
- [ ] **R2.7. Asked: decks also don't sit in their impressions nicely either.**
- [ ] **R2.8. Asked: position of ounces on the jar needs to be reworked.**
- [ ] **R2.9. Asked: Overkill hose has no animation as it pumps blood from the gauge to the jar.**
- [ ] **R2.10. Asked: banner movement/redesign looks worse, I don't know what to do with it.**
- [ ] **R2.11. Asked: stone table, but the edges look cut from cloth.**
- [ ] **R2.12** (added while Round 2 was being built) don't forget the size of the buttons: Sanctuary, View Deck and the stage/depth plate.

### What was built for Round 2 (ticks are the owner's to give)

- R2.1, R2.12: raised bone letters with one hard edge, no blur; both buttons and the title plate are larger, their words about a third larger.
- R2.2: the bones are one flat mark in the dish, the number stands on a dark field.
- R2.3: read as "no glow is visible when it is time to draw"; it now lies over the well and round the pile.
- R2.4: cards in play lie at the table's angle in close slots with a brass inlay, a carved sign and a rim shadow.
- R2.5: a red bloom on the stone and heat in the cuts, on the plinth and on COMMITTED; the plinth warms under the pointer.
- R2.6: every redraw threw the blood's clock back to its start, and the pulse jumped where it began again. One clock now, a slow swell.
- R2.7: tight wells, the piles sunk behind the near rim.
- R2.8: the ounces have their own plate in the stone before the jar.
- R2.9: swellings run through the hose from the valve to the jar while it pumps; the jar rises once the first arrives.
- R2.10: a proposal, not a decision: the original narrow cloth with its own movement, on a standard planted beside the table.
- R2.11: a hewn edge: straight, chamfered, with a few knocked-out chips.

## Round 3, 2026-12-30, after the second rebuild

- [ ] **R3.1** Words on the 3D plates still run out of their borders (View Deck, Sanctuary, the ounces, COMMIT, the stage plate): they must stay inside the sunken field.
- [ ] **R3.2** The stage plate slides off the board.
- [ ] **R3.3** Make the stage plate a banner; it and the relic banner hang on opposite sides. In boss duels the boss then stands on the right, above the runnel, where there is more room.
- [ ] **R3.4** Banners hang from threads, not a pole: anchored at the top, shaken by the wind, as the old movement was.

### What was built for Round 3 (ticks are the owner's to give)

- R3.1: the plates are larger with one clear sunken field, and every word is laid out from that field (`fieldOf`), so it cannot reach the rim.
- R3.2, R3.3: the stage plate is gone. `PlaceBanner` hangs on the left (place, stage, depth; or a boss's name, phase and seals), the relic banner on the right. The bosses stand on the right above the Runnel. The poppets and the plinth moved up into the freed room.
- R3.4: the pole is gone. Both banners hang on two threads and swing from above the stage (`.tbl-hang`), harder in the storm of Act III; they hold still under the pointer. In Lite Mode they still swing, only the cloth's own ripple stops.

## Round 4, 2026-12-30, after the third rebuild (the owner's words)

- [ ] R4.1 "maybe swap the turn count to the other banner with the stage text and such so they're more an even length"
- [ ] R4.2 "they should still clear the board mostly but i think they can both move in a little bit"
- [ ] R4.3 "The floating enemy cards should be lined up perfectly with the slots"
- [ ] R4.4 "the weaver still feels out of place i'm not sure where the boss visual should go"
- [ ] R4.5 "The big thing i'm noticing the the card slots are too vertically squished, the cards are very warped on the field"

### What was built for Round 4 (ticks are the owner's to give)

- R4.1, R4.2: the turn stands on the left banner under stage and depth, the right one holds the Relics alone, larger. Both are cut from the same cloth (`CLOTH`) and hang nearer the board.
- R4.3: a waiting card hangs right over its slot, as wide as the slot's far end (`queueSpot`).
- R4.4: the bosses sit across the table, in the middle, larger, their waiting cards hanging before them. They lean to a free lane so that no card hides the face (`seatOf`).
- R4.5: a slot is cut longer in the stone than a card is, by what the camera takes away, so a card in play keeps its shape (`lanes.card`, `slotMatrix`). The draw piles likewise. The slab's far edge moved up for it.

## Round 5, 2026-12-30, after the fourth rebuild ("okay this is really good we're almost there")

- [ ] R5.1 "spacing the right side board elements evenly"
- [ ] R5.2 "the poppets & there slots could be bigger on both boss and regular duels"
- [ ] R5.3 "the commit, view deck and sacntuary buttons need their angle refined (and oz's should match angle too)"
- [ ] R5.4 "the right side gauge and jar+ozs should move up, the gauge should be in line with the main duel field card slots. (like centered, cause its currently too low.)"
- [ ] R5.5 "the decks are also low they should have the same bottom clearance as the left side elements"

### What was built for Round 5 (ticks are the owner's to give)

- Everything on the slab stands on straight lines of the table: the left side on one (x -376 in the solid world), the right side on two, the Runnel over one pile (310), the jar and its ounces over the other (427), with even gaps from the slots to the rim.
- R5.2: coffins, lids and poppets are a third larger, in every duel.
- R5.3: each plate is baked at its own place, all as wide as COMMIT's, and its word is laid on the iron by the table's camera (`fieldOf`), the ounces too. The bones' number leans along.
- R5.4: the Runnel reaches from the top of the foe's slots to the bottom of ours; jar and ounces moved up with it.
- R5.5: the piles end level with the bone dish.

## Round 6, 2026-12-30, while Round 5 was being finished ("this is all great we're SOOO close now")

- [ ] R6.1 "the glow effect on commit bleeds"
- [ ] R6.2 "the glow effect on hover over the plinth is not drastic enough"
- [ ] R6.3 "cards pulled from the deck come from under the top card, instead of the top card being removed keeping the S & C markers as if they're floating ever so slightly over the decks"

### What was built for Round 6 (ticks are the owner's to give)

- R6.1: the word's light is baked close round the letters and never reaches the plate's rim.
- R6.2: under the pointer the cuts burn, the eye heats and the stone round the plinth takes the light, in slow beats.
- R6.3: the piles are baked without a letter. The letter floats over its pile by itself (`PileLetter`), and a drawn card leaves from the top card's place, out from under it (`HandFlight`).

## Round 7, 2026-12-30

- [ ] R7.1 "the S & c above the decks should be just a tiny little couple pixels lower and the S just like one pixel down more than the C"
- [ ] R7.2 "move the plinth also just at iny little bit 1-2 pixels upwards"
- [ ] R7.3 "the plinth press/unpress animation is isntant, and the glow effect once clicked turns on light its an led light instead of a glowing cursed artifact"
- [ ] R7.4 "make sure the string is wrapped around the wooden poles holding up the banners like we do in other areas of the game"
- [ ] R7.5 "Show me the 3 different blood gauge sizes and the different jars" (a request for stills)
- [ ] R7.6 "the game had arrows flip with the CONTINUE banner to signify like 'moving forward' on the map from the duel. the arrows were on the third row which we eliminated from this"

### What was built for Round 7 (ticks are the owner's to give)

- R7.1: C two pixels lower, S three. R7.2: the plinth 1.6 pixels up; the slabs were baked again to match.
- R7.3: the press is a movement through six baked depths (`plinth_sink1` to `4` between up and down), and it rises again slowly. The light is `CursedLight`: blood pumped along the cuts, hot where new, dark where it has stood, each stretch glowing in its own time.
- R7.4: thread wound five times round each end of the rod, with a knot and its cut ends.
- R7.6: on a win the seals in the foe's slots turn over to point down the road and light runs up every lane (`TableSeals`), gold for a boss. `?table=1&lead=4` begins one blow from winning.

## Shipped

"enough edits, we can do small changes another time, i want this done and out there." The new table is what every player gets. On the way out: the lesson's light takes in the whole of COMMIT, the table's pictures are fetched before the first duel, and Lite Mode is as fast as it was on the old table (banners and the piles' letters hold still there).

## Round 8, 2026-12-30, after going live

- [ ] R8.1 "remove only the commit/committed stone button and text and neatly respace the left side elements, both boss and regular duels."
- [ ] R8.2 "the plinth hover lightup stops when the eye blinks"
- [ ] R8.3 "plinth lightup animation when pressed is too long and takes forever to finish, but the lightup on hover should be gradual as the player gets closer to the center of the plinth, till its at full hover glow (not as much as when its pressed)"

### What was built for Round 8 (ticks are the owner's to give)

- R8.1: the stone, its pictures and its word are gone, and what is left stands with even gaps of about 22 pixels from the plinth to the bones. The slabs were baked again for the plinth's new bed. The lessons say "the iron eye" where they said COMMIT. This overrules every earlier note about COMMIT.
- R8.2: the lit picture exists for the half and the shut lid too.
- R8.3: half the cuts are alight 0.2 s after the press and all of them within 0.4 s (it was over 2 s). The hover light grows from one and a half radii out to the eye, and at its fullest is weaker than the pressed one.
