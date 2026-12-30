# Art brief: title, bosses, cutscenes and events

Written 2026-12-28 for Nano Banana 3. The layout to match is Claude's playable title concept.
Parts 1 and 2 hold finished prompts. Parts 3 to 6 are the plan for the rest, with the art each will need.

## How to use this

1. **Settle the Ossifex first**, and only him. Try his prompt several times and pick one picture. Save it as `ossifex_master.png`. Every later picture is matched to it, so nothing else should start before it is right.
2. Then make the rest of Part 1. They do not depend on each other, except where "Attach" says so.
3. Put the originals in a new folder, `new title_art/`, under the file names given here. **Do not commit that folder** and do not shrink, trim or sharpen anything: the game files are made from the originals by script.
4. To fix a small fault, ask for an edit of the picture you like ("Change only the left hand. Do not change anything else.") rather than a new picture.

### Never show it the old art

The model copies whatever picture it is given, even when told to redraw it. So:

- **Do not attach, mention or open the old version** of anything you want redesigned. The words here are enough on their own.
- **Start a new chat for every design.** An old picture earlier in the same chat counts as an attachment. If Gemini works inside this project, tell it: "Send this prompt as text only. Do not look at or attach any image from the project."
- If a result still falls back on the usual hooded, horned skeleton, name what to change ("not a skeleton; a huge black mass; three skulls inside each other") in a fresh chat, not as an edit.
- Attaching is right only where a prompt says so: to copy the *approved* new Ossifex, or to borrow its drawing style.

### Rules that hold for every picture

- **Bright bone, black cloth, no coloured light.** The old boss pictures were black all over, faces included, so they could not be shown large. Characters should be mostly dark, but faces, hands and bone must be clearly lit. Props and scenery are lit evenly.
- **No glow, no eyes lit, no fog, no sparks, no flames, no red rim.** These move, so the game draws them.
- **No lettering in any picture.** All words stay in your own block letters, drawn by the game.
- **Real transparency.** Use the model's transparent background setting with PNG. Do not ask for a white, black or checkered background as well: Google's guide warns that this spoils the edges.
- **2K, not 8K.** Send 2K. If a master needs to be larger, run the model's upscaler on the approved one.

### Pixel art or ink?

Your new cards are pixel art. Every backdrop and event prop is an ink drawing. This brief keeps that split: **cards are pixel, the world around the table is ink.** It keeps cards standing out from the scene. If you would rather see the Ossifex as pixel art, make one try with the Look paragraph replaced by this and `art_anchors/anchor_rare_judas.png` attached, and compare the two before going on:

```text
Style: match the attached picture. Detailed pixel art with an even, visible pixel grid, a crisp near-black outline, limited muted colours and dithered shading.
```

---

## Part 1. Title and main menu

**Done and in the playable title (2026-12-28):** the Ossifex, his body without arms, the whole figure with his right arm raised (`ossifex_arm_raised`, which replaced the separate holding arm in the menu), the crypt, the skull mound (the low one: the tall one covers the logo), and the bone and gold surfaces. `rib_arch` is no longer needed, because the crypt has its own arches. **Still to make:** `hanging_things`, `half_puppet`, `ascended_nimbus`, `needle`, `wax_seal`.

### `ossifex_master.png`: the new Ossifex, The Three Faces

He is made of scale and darkness, not anatomy. The three skulls are also his three phases: the elk skull tears open when phase two begins, and the king's when the Blood Moon falls.

**Settings:** 16:9, 2K, background `transparent`, PNG. **Attach:** **nothing**. Start a new chat.

```text
A colossal, terrifying god-king of the dead, the final boss of a dark fantasy game, looming over the viewer as if the viewer were a doll on his table. Seen from slightly below, facing us. He is not a skeleton: he is a mountain of darkness with a face and two hands.

Head: three skulls, one inside the other, like nested dolls. The outermost is the huge skull of a giant elk with vast, dark, spreading antlers, its long upper jaw hanging down like the front of a hood. It has split open down the middle, and inside the split sits a second skull, a crowned human king with a wide, too calm grin. The king's mouth is open, and deep inside it there is only a third face, small, smooth, pale and blank like a porcelain mask, with its eyes closed. The eye sockets of the elk and the king are empty and black. The two halves of the elk skull are laced together with thick blood-red thread, straining like stitches about to tear.

Body: an enormous hunched mass of black burial shrouds and matted black fur, as wide as the picture, with shoulders like hills, rising higher than his chin. No ribs, no arms and no anatomy can be seen. Here and there a pale old skull is half sunk in the black folds, like stones in tar.

Hands: two gigantic pale hands of bone come out of the darkness, far in front of the body and much closer to the viewer, each one larger than his whole head. They hang from the wrists on the left and right of the picture with long, tapering fingers pointing down, delicate and patient, like a puppeteer's hands above a stage. Blood-red thread is wound tightly round every finger. No loose threads hang from them.

Framing: wide picture. Antlers and both hands lie completely inside it. The space between the two hands is plain black shroud. The body runs off the bottom edge.

Look: a brooding dark fantasy boss illustration in heavy black ink with muted colour, like the cover of a horror comic. Large areas of solid black, with grey hatching only where a fold catches the light. The bone stands out bright against the black. Hard, cold, neutral light falls from above. No coloured light, glow, fog or sparks: the game adds those.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow. The gaps between fingers, tines, chains and torn cloth are fully open.
```

**Keep it only if:** he frightens you a little at thumbnail size; you see darkness first, then the face, then the hands; the hands look nearer than the head. Finger counts and small faults can be fixed with an edit.

### `ossifex_master.png`, second pass: rough him up

The Three Faces design is approved (2026-12-28), but the first picture is too clean and almost perfectly mirrored. This one is an **edit**, so here the picture is attached on purpose.

**Settings:** 16:9, 2K, background `transparent`, PNG. **Attach:** the approved first picture, at its full original size.

```text
Edit Image 1. Keep the same character, pose, framing, size and design: three skulls inside each other, two hanging hands, black fur and shrouds. Right now he looks brand new, tidy and perfectly mirrored. Make him ancient, filthy and uneven, as if he has sat in a flooded crypt for a thousand years.

Uneven: his left and right sides must not match. On the right side of the picture the antler is broken off halfway, with a splintered end. The two halves of the elk skull have slipped, so one side sits slightly lower. One elk eye socket is chipped wide open. The red stitches are different lengths; two have snapped and hang loose. The two hands have different cracks, stains and wear, and the fur is torn away on one shoulder.

Bone: dark brown and black grime packed into every crack, hollow, tooth and joint. Deep splits, chips, worm holes and flaking patches. Tea-brown, rust and moss-green stains running downwards. Several teeth are missing, broken or blackened. Old candle wax has dripped over the brow of the elk skull. The fingertips are worn down and black with soot. Only the highest edges of the bone are still pale.

Crown and mask: the crown is corroded, bent and missing two points, green and brown with no shine. The small white mask is stained, with a crack from the forehead through one closed eye, and a chip missing from its cheek.

Cloth and fur: wet, matted clumps, frayed threads, cobwebs, dried mud and torn holes with nothing but black behind them.

Drawing: rougher and angrier. Broken, scratchy ink lines of very different thickness, dry brush, dense crossed hatching, ink spatter on the bone and cloth. No smooth shading, no soft airbrushed areas, no even outline.

The bone must still be the brightest thing in the picture and the eye sockets stay empty and black. Transparent background, crisp silhouette edges, zero outer glow, zero drop shadow.
```

**Keep it only if:** the left and right halves clearly differ; the three faces can still be told apart when the picture is small; the hands kept their place and every finger.

### `ossifex_master.png`, third pass: hands that hold threads

The roughed-up picture is approved (2026-12-28). This edit changes only the hands. The game draws the threads from each loop, and bends the fingers itself.

**Settings:** 16:9, 2K, background `transparent`, PNG. **Attach:** the approved roughed-up picture, at its full original size.

```text
Edit only the two hands in Image 1. Everything else stays exactly as it is: head, antlers, crown, mask, stitches, fur, cobwebs, sunken skulls, sleeves, colours, drawing style, size and position.

New pose for both hands: a puppeteer's hands at work, each finger carrying the weight of its own thread. The palms face down and are level with the wrists, seen from the front. The fingers fan out wide and forward and arch high at the knuckles, like a pianist's hands lifted above the keys. Only the last joint of each finger bends down, like a small hook.

Each finger has one single tight loop of blood-red thread round its last joint, close to the tip. The loop is all there is: no thread hangs from it, and no thread runs from one finger to another. Remove the old red windings and the loose threads between the fingers.

Spacing: the five fingertips of each hand are spread evenly from left to right, with a clear black gap between them at least as wide as two fingers. No finger touches, crosses or hides another. Four fingers and one thumb on each hand.

Uneven: on the hand on the left of the picture, the first finger is pulled up highest and the little finger hangs lowest. On the hand on the right, the middle finger is pulled up highest and the thumb is tucked slightly in. The two hands are not mirror images.

Position: the wrists stay where they are. The lowest fingertip ends about three quarters of the way down the picture. Below the hands there is only plain black cloth.

The bones keep their cracks, stains and worn, sooty tips. Transparent background, crisp silhouette edges, zero outer glow, zero drop shadow.
```

**Keep it only if:** you can put a straight line down from all ten fingertips without crossing another finger; there is a clear gap on both sides of every finger, so that each can move; the head has not changed.

### His arms, one picture for each pose

**Status, 2026-12-28:** `arm_right_hold` is done: the hand is used exactly as painted, and a script bends the sleeve down into his shoulder (as painted it climbed, which read as a second elbow). Never squash the hand. `arm_right_drop`, `arm_left_rest` and both `hang` pictures are optional now: the game can fling the fingers open itself, and the free hand can be cut from the master.

"Right" is his right hand, which is on the **left** of the screen. Make these after the master's third pass, so that the grime and the hands match. The two `hang` pictures are only needed if the master's own hands do not work out; start with `arm_right_hold`, `arm_left_rest`, `arm_right_drop` and the body without arms.

**What to attach:** a crop of the finished master showing the head, the fur and the cloth, **with the hands cut off**. If the hands are in it, the model copies their old pose. If the bones then come out looking different from the master's, attach the whole picture once and say "Use its materials, not its pose".

Make `arm_right_hold` first. When it is right, attach it as Image 2 for the other four and add: "Image 2 is another picture of the same character's arm. Match the size and shape of its bones. The pose is different."

### `arm_right_hold.png`: the menu: his right hand holds everything up alone

His shoulder is right beside the title, so the arm is folded completely: elbow out to the left, forearm back over the upper arm. The sketch was tested over the menu and clears the title.

**Settings:** 16:9, 2K, background `transparent`, PNG. New chat. **Attach, in this order:** `new title_art/pose_right_hold.png`, then `new title_art/reference_no_hands.png`.

```text
Draw one single arm on its own: the giant folded right arm of an ancient god of bones, holding up a great weight on threads. No head, no body, no second arm.

Image 1 is a rough pose sketch. Follow it exactly for the position, angle and size of every part: the folded elbow, the forearm, the hand and each fingertip. It is only a sketch: do not copy its flat colours, simple shapes or clean lines. Image 2 is a sample of the materials: copy its old stained bone, black fur, torn black cloth and rough ink lines. Do not draw the skull or anything else from Image 2.

Pose: the elbow is bent as far as it can go. The upper arm, inside its sleeve, runs from the shoulder on the right to the elbow at the far left. There the arm folds back on itself, and the bare forearm lies along the front of the upper arm, pressed against it, pointing back to the right. The hand is in front of the sleeve, near the middle of the picture. The arm does not reach outwards.

Hand: palm down, back of the hand towards the viewer, in a wide, low arch. The little finger is on the left and the thumb is on the right. Exactly four fingers and one thumb. They spread far apart, rise from the knuckles, bend sharply and end in fingertips that point straight down. No finger touches, crosses or hides another.

Weight: every finger is straining, hooked hard as if a heavy load hangs from it. The middle finger is pulled lowest. The wrist is pressed upwards against the load. Thick, heavy, powerful bones with stress cracks at the knuckles. Strong and in control, never limp.

Red thread: thick blood-red thread is wound tightly round every finger and the thumb in two places, several turns each, as in Image 1: once round the middle bone and once close to the fingertip. It is frayed and bites into the bone, and it is the brightest colour in the picture. No thread runs from one finger to another, and none hangs down below the fingertips.

Sleeve: heavy, torn, black burial shroud, bunched at the elbow, with matted black fur at the shoulder. The cloth behind the hand is almost solid black, so that the pale fingers stand out. It hangs in long rags only at the far left and far right. In the middle it ends above the lowest fingertip. The right end is solid black and falls apart into loose strips, with no clean cut.

Look: a brooding dark fantasy boss illustration in heavy black ink with muted colour, like the cover of a horror comic. Scratchy, uneven lines and dense hatching. The bone is dirty but bright against the black. Hard, cold, neutral light from above. No coloured light, no glow.

The whole arm lies inside the picture with a clear margin. Transparent background, crisp silhouette edges, zero outer glow, zero drop shadow.
```

**Keep it only if:** the elbow is at the far left and the forearm comes back to the right; the thumb is on the right; there are five digits, not six; every fingertip has empty space below it.

### `arm_right_hang.png`: the title: his right hand, on the left of the screen

**Settings:** 1:1, 2K, background `transparent`, PNG. **Attach:** the crop without hands.

```text
Image 1 shows the character this arm belongs to. Match its bone, its grime, its black cloth and its rough ink drawing exactly. Draw only the one arm described here: no head, no body, no second arm.

The pose: patient, like a puppeteer waiting. The sleeve falls from the upper left of the picture. The forearm comes out of it towards the right, almost level, and the hand hangs limp from the wrist on the right side, fingers long and loosely together, pointing straight down.

The arm: a gigantic hand of old, stained bone with long, tapering, slightly crooked fingers, exactly four fingers and one thumb, all separate. Thick blood-red thread is wound tightly round every finger in two places: the middle bone and close to the fingertip. No thread hangs from it or runs between the fingers. The bare bone forearm comes out of a wide, torn sleeve of heavy black shroud with matted black fur at the shoulder end. The shoulder end of the sleeve is solid black and falls apart into ragged strips, so that it can melt into a black body behind it.

The whole arm, the sleeve and every fingertip lie inside the picture with a clear margin. Hard, cold, neutral light from above. No coloured light, no glow. Transparent background, crisp silhouette edges, zero outer glow, zero drop shadow.
```

**Keep it only if:** it looks relaxed, not clawed.

### `arm_left_hang.png`: the title: his left hand, on the right of the screen

**Settings:** 1:1, 2K, background `transparent`, PNG. **Attach:** the crop without hands.

```text
Image 1 shows the character this arm belongs to. Match its bone, its grime, its black cloth and its rough ink drawing exactly. Draw only the one arm described here: no head, no body, no second arm.

The pose: busier than a resting hand, as if feeling for a tune. The sleeve falls from the upper right of the picture. The forearm comes out of it towards the left, tilted a little downwards, and the hand hangs from the wrist on the left side. The first finger and the thumb are lifted, almost touching, and the other three fingers point down at different heights.

The arm: a gigantic hand of old, stained bone with long, tapering, slightly crooked fingers, exactly four fingers and one thumb, all separate. Thick blood-red thread is wound tightly round every finger in two places: the middle bone and close to the fingertip. No thread hangs from it or runs between the fingers. The bare bone forearm comes out of a wide, torn sleeve of heavy black shroud with matted black fur at the shoulder end. The shoulder end of the sleeve is solid black and falls apart into ragged strips, so that it can melt into a black body behind it.

The whole arm, the sleeve and every fingertip lie inside the picture with a clear margin. Hard, cold, neutral light from above. No coloured light, no glow. Transparent background, crisp silhouette edges, zero outer glow, zero drop shadow.
```

**Keep it only if:** it is clearly not a mirror image of the other one.

### `arm_left_rest.png`: the menu: his free hand, resting

**Settings:** 4:3, 2K, background `transparent`, PNG. **Attach:** the crop without hands.

```text
Image 1 shows the character this arm belongs to. Match its bone, its grime, its black cloth and its rough ink drawing exactly. Draw only the one arm described here: no head, no body, no second arm.

The pose: leaning on something in front of him, idle and sure of himself. The sleeve comes down from the upper left of the picture. The forearm lies almost flat, reaching towards the viewer and to the right. The hand rests palm down on an unseen edge, larger than the forearm because it is closer to us, with the fingers draped over the edge and hanging down in front of it. The first finger is raised, as if about to tap.

The arm: a gigantic hand of old, stained bone with long, tapering, slightly crooked fingers, exactly four fingers and one thumb, all separate. Thick blood-red thread is wound tightly round every finger in two places: the middle bone and close to the fingertip. No thread hangs from it or runs between the fingers. The bare bone forearm comes out of a wide, torn sleeve of heavy black shroud with matted black fur at the shoulder end. The shoulder end of the sleeve is solid black and falls apart into ragged strips, so that it can melt into a black body behind it.

The whole arm, the sleeve and every fingertip lie inside the picture with a clear margin. Hard, cold, neutral light from above. No coloured light, no glow. Transparent background, crisp silhouette edges, zero outer glow, zero drop shadow.
```

**Keep it only if:** you can tell it is resting on something, and nothing else is drawn under it.

### `arm_right_drop.png`: "Begin ritual": the moment he lets go

An edit of the finished holding arm, so that the two line up when the game snaps from one to the other.

**Settings:** 16:9, 2K, background `transparent`, PNG. **Attach:** the approved `arm_right_hold.png`.

```text
Edit only the hand in Image 1. The sleeve, elbow, forearm, wrist, size and position stay exactly as they are.

New pose for the hand: the instant after letting everything fall. All five fingers are flung open and stretched out straight, as wide apart as they go. The red thread round each finger has come loose. Four fingers and one thumb, none touching or hiding another.

Transparent background, crisp silhouette edges, zero outer glow, zero drop shadow.
```

**Keep it only if:** nothing but the hand has changed.

### `ossifex_body.png`: him without any arms

The arms are laid over this, so his old ones have to go.

**Settings:** same ratio and size as the master, background `transparent`, PNG. **Attach:** the approved master.

```text
Edit Image 1. Remove both arms completely: both hands, both forearms, both wrists and the sleeve openings around them. Where they were, continue the black shrouds and matted fur of his body, hanging in long, heavy, dark folds with little detail.

Do not change anything else. The head, antlers, crown, mask, stitches, fur, sunken skulls, size and position all stay exactly as they are. Transparent background, crisp silhouette edges, zero outer glow, zero drop shadow.
```

**Keep it only if:** the head has not moved or changed, and there is no trace of a hand.

### `ossifex_layers/ (3 PNGs)`: the same picture cut into moving parts

This is what lets him breathe, turn his head and pull the strings. Use the model's layer feature on the finished armless body, with thinking on high and background on auto.

**Settings:** same ratio and size as the master, PNG, background `auto`. **Attach:** the finished `ossifex_body.png`.

```text
Split this character into three separate full-canvas layers. Each layer keeps its original position, scale and drawing exactly. Do not re-centre, enlarge or crop any layer.

Layer "outer_skull": the split elk skull with its antlers and red stitches.

Layer "inner_skull": the crowned human skull and the small face in its mouth, with the parts hidden behind the elk skull finished.

Layer "body": the black mass with the sunken skulls. Finish the parts that were hidden behind the head, so that no hole shows when the head moves.
```

**Keep it only if:** the three parts, laid on top of each other, rebuild the picture. If the layer feature will not cooperate, just send the picture: I can cut it by hand, only with less movement.

### `crypt_back.png`: the hall behind him

Sits furthest back and moves the least.

**Settings:** 16:9, 2K, background `opaque`, PNG. **Attach:** nothing.

```text
An empty stage for a figure who will be added later: a vast flooded ossuary hall seen straight on from a low eye level. Tall broken gothic arches recede on both sides into mist. Far back in the centre, a wide shaft of pale, cold blue-grey daylight falls from a collapsed vault and makes the centre of the picture the brightest place in it. Thin threads of water fall through the light. Walls are lined with stacked bones, small and far away. The floor is shallow black water with faint reflections, in the bottom fifth of the picture.

Composition: the middle half of the picture is open, misty and nearly empty. The left third is quiet and dark with little detail, because the menu text goes there. No people, no creatures, no large skulls, no writing, no flames.

Style: a brooding dark fantasy illustration in heavy black ink with muted colour, like the cover of a horror comic. Scratchy, uneven lines, dense hatching, large areas of solid black. Everything is old, filthy, wet and broken. It is a drawing: no photographic texture, no 3D render, no pixel grid.

Light: the pale shaft in the centre is the only light. Colours are cold slate, blue-grey and black. Detail softens with distance.
```

**Keep it only if:** the centre is the brightest part and the left third would be easy to read white text on.

### `rib_arch.png`: the giant ribs around him

Stands between the hall and the Ossifex and frames him.

**Settings:** 16:9, 2K, background `transparent`, PNG. **Attach:** nothing.

```text
The ribcage of a dead giant, standing like the nave of a cathedral, seen from the front along its length. Six pairs of colossal curved ribs rise from the left and right edges of the picture and arch overhead towards each other, some snapped off. The nearest pair is the largest. Old ivory bone, cracked, stained umber and moss-green near the ground, with hanging roots.

Composition: the ribs keep to the outer quarter on each side and the top fifth. The whole middle is empty. The feet of the ribs run off the bottom edge.

Style: a brooding dark fantasy illustration in heavy black ink with muted colour, like the cover of a horror comic. Scratchy, uneven lines, dense hatching, large areas of solid black. Everything is old, filthy, wet and broken. It is a drawing: no photographic texture, no 3D render, no pixel grid.

Light: hard, cold, neutral light from above. Only the top edges of the bone are pale; the rest sinks into black. No coloured light, no glow, no fog, no sparks: the game adds those.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow. The gaps between fingers, tines, chains and torn cloth are fully open.
```

**Keep it only if:** a person standing in the middle would not be crossed by any rib.

### `skull_mound.png`: the bones in front

The nearest layer. It moves the most and lights up under the player's mouse.

**Settings:** 21:9, 2K, background `transparent`, PNG. **Attach:** nothing.

```text
A long, low heap of old bones across the whole width of the picture. About nine human skulls sit in it at different angles, each clearly readable, with different cracks, missing teeth and expressions. Among them lie one stag skull, one small bird skull, ribs, long bones, a rusted sword hilt and a broken wooden spool. Seven half-melted tallow candles stand in the heap, with bare black wicks and no flames. A few loose ends of blood-red thread trail out of the bones.

Composition: the heap is highest a little to the right of the centre and falls away towards both sides. It fills only the lower half of the picture. It runs solidly off the left, right and bottom edges.

Style: a brooding dark fantasy illustration in heavy black ink with muted colour, like the cover of a horror comic. Scratchy, uneven lines, dense hatching, large areas of solid black. Everything is old, filthy, wet and broken. It is a drawing: no photographic texture, no 3D render, no pixel grid.

Light: hard, cold, neutral light from above. Only the top edges of the bone are pale; the rest sinks into black. No coloured light, no glow, no fog, no sparks: the game adds those.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow. The gaps between fingers, tines, chains and torn cloth are fully open.
```

**Keep it only if:** the candles have no flames (the game draws moving ones), and the bottom edge is solid from side to side.

### `hanging_things.png`: five things on cords

Hung at the edges of the screen, close to the viewer, each swinging by itself.

**Settings:** 16:9, 2K, background `transparent`, PNG. **Attach:** nothing.

```text
Five separate objects in one row, evenly spaced with wide empty gaps between them. Each hangs straight down on its own long dark cord that starts at the top edge of the picture. No object touches or overlaps another.

From left to right: (1) a rusted iron butcher's hook on a length of chain; (2) a wind chime of seven finger bones tied under a small wooden ring; (3) a human jawbone bound with blood-red thread; (4) a small cracked bronze hand bell; (5) a long torn strip of burlap with three bone needles stuck through it.

Style: a brooding dark fantasy illustration in heavy black ink with muted colour, like the cover of a horror comic. Scratchy, uneven lines, dense hatching, large areas of solid black. Everything is old, filthy, wet and broken. It is a drawing: no photographic texture, no 3D render, no pixel grid.

Light: hard, cold, neutral light from above. Only the top edges of the bone are pale; the rest sinks into black. No coloured light, no glow, no fog, no sparks: the game adds those.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow. The gaps between fingers, tines, chains and torn cloth are fully open.
```

**Keep it only if:** there are five objects and a clear gap all round each one, so that I can cut them apart.

### `half_puppet.png`: his unfinished marionette

Gemini's idea. It is its own picture so that it can dangle and turn on the red threads.

**Settings:** 3:4, 2K, background `transparent`, PNG. **Attach:** the approved `ossifex_master.png` (for the drawing style only).

```text
Use Image 1 only for the way lines, shadows and colours are drawn. Do not draw the character.

A half-built marionette made from real bones, hanging limp, seen from the front, full figure: a small cracked skull tipped forward, a ribcage, one complete arm, one arm that ends at the elbow, one leg, and a turned wooden rod in place of the other leg. Every joint is bound with blood-red thread. Small iron rings sit at the top of the skull, both shoulders, the wrist and the knee. No strings are drawn.

The whole puppet lies inside the picture with a clear margin.

Style: a brooding dark fantasy illustration in heavy black ink with muted colour, like the cover of a horror comic. Scratchy, uneven lines, dense hatching, large areas of solid black. Everything is old, filthy, wet and broken. It is a drawing: no photographic texture, no 3D render, no pixel grid.

Light: hard, cold, neutral light from above. Only the top edges of the bone are pale; the rest sinks into black. No coloured light, no glow, no fog, no sparks: the game adds those.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow. The gaps between fingers, tines, chains and torn cloth are fully open.
```

**Keep it only if:** the head, arms and leg are clearly separate from the ribcage.

### `bone_surface.png`: what the title is carved from

The letters stay your own block letters. This is the material on them.

**Settings:** 1:1, 2K, background `opaque`, PNG. **Attach:** nothing.

```text
A flat, front-on, full-frame study of the surface of one very old, polished ivory bone. It fills the whole picture from edge to edge at the same scale and the same brightness everywhere. Fine long grain, hairline cracks, shallow knife scratches, small pits, and faint umber stain settled into the cracks.

It is a surface only: no object, no shape, no edge, no border, no writing, no shadow across it, no light or dark corner.

Style: a dark fantasy woodcut coloured by hand. Confident black ink contours of varying weight, hatching in the shadows, flat muted colour in three or four clear value steps. Drawn by a human printmaker. It is a drawing: no photographic texture, no 3D render, no pixel grid.
```

**Keep it only if:** no single crack or stain catches the eye, because it will repeat.

### `gold_surface.png`: the Ascended version of the same

For the gold title a player earns.

**Settings:** 1:1, 2K, background `opaque`, PNG. **Attach:** the finished `bone_surface.png`.

```text
Image 1 is a carved bone surface. Redraw the same surface as bone covered in old gold leaf: warm antique gold, worn through to dark umber bone along the cracks and scratches, with fine wrinkles in the leaf.

It fills the whole picture from edge to edge at the same scale and brightness everywhere. A surface only: no object, no shape, no edge, no border, no writing, no strong reflection.

Style: a dark fantasy woodcut coloured by hand. Confident black ink contours of varying weight, hatching in the shadows, flat muted colour in three or four clear value steps. Drawn by a human printmaker. It is a drawing: no photographic texture, no 3D render, no pixel grid.
```

**Keep it only if:** it is recognisably the same surface, gilded.

### `ascended_nimbus.png`: the crown of light, as an object

Slides in behind his head on the gold title. Separate from your `halo.png`.

**Settings:** 1:1, 2K, background `transparent`, PNG. **Attach:** the approved `ossifex_master.png` (for the drawing style).

```text
A great ceremonial nimbus made of bone and gold, seen perfectly flat from the front and centred: a ring of small gilded skulls set side by side, from which long thin ribs and golden thorns point outwards like the rays of a saint's halo. The rays alternate long and short, evenly all the way round. The inside of the ring is completely empty and open.

Antique gold leaf over dark bone, worn at the edges, with blood-red thread binding each ray to the ring. The whole object lies inside the picture with a clear margin.

Use Image 1 only for the way lines and colours are drawn. Do not draw the character.

Style: a dark fantasy woodcut coloured by hand. Confident black ink contours of varying weight, hatching in the shadows, flat muted colour in three or four clear value steps. Drawn by a human printmaker. It is a drawing: no photographic texture, no 3D render, no pixel grid.

Light: soft, even, neutral light from the upper front left, as in a museum catalogue. Use the full range of values, from pale ivory bone to deep black ink, so that every fold and crack can be read. The colours are the true colours of the materials. The game adds all coloured light, glow, fog and sparks afterwards, so none is painted in.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow. The gaps between fingers, tines, chains and torn cloth are fully open.
```

**Keep it only if:** it is round, centred and even, because it turns slowly.

### `needle.png`: the menu pointer

Lies beside the chosen line, on the end of the thread.

**Settings:** 4:1, 2K, background `transparent`, PNG. **Attach:** nothing.

```text
A single long sewing needle carved from bone, lying exactly horizontal with its point to the right. Slightly crooked and hand-carved, pale ivory with an umber stain at the eye. A short piece of blood-red thread is tied through the eye at the left end and ends in a clean cut. The needle nearly fills the width of the picture. A bold, simple shape that is still clear when very small.

Style: a dark fantasy woodcut coloured by hand. Confident black ink contours of varying weight, hatching in the shadows, flat muted colour in three or four clear value steps. Drawn by a human printmaker. It is a drawing: no photographic texture, no 3D render, no pixel grid.

Light: soft, even, neutral light from the upper front left, as in a museum catalogue. Use the full range of values, from pale ivory bone to deep black ink, so that every fold and crack can be read. The colours are the true colours of the materials. The game adds all coloured light, glow, fog and sparks afterwards, so none is painted in.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow. The gaps between fingers, tines, chains and torn cloth are fully open.
```

**Keep it only if:** you still see a needle at 60 pixels wide.

### `wax_seal.png`: the mark on a locked mode

Replaces the padlock beside Arena.

**Settings:** 1:1, 2K, background `transparent`, PNG. **Attach:** nothing.

```text
A single round seal of dark blood-red wax, seen flat from the front, with a thick uneven rim. A simple stag skull is pressed into the middle. Two short ends of blood-red thread come out from under it. A bold, simple shape that is still clear when very small.

Style: a dark fantasy woodcut coloured by hand. Confident black ink contours of varying weight, hatching in the shadows, flat muted colour in three or four clear value steps. Drawn by a human printmaker. It is a drawing: no photographic texture, no 3D render, no pixel grid.

Light: soft, even, neutral light from the upper front left, as in a museum catalogue. Use the full range of values, from pale ivory bone to deep black ink, so that every fold and crack can be read. The colours are the true colours of the materials. The game adds all coloured light, glow, fog and sparks afterwards, so none is painted in.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow. The gaps between fingers, tines, chains and torn cloth are fully open.
```

**Keep it only if:** the stag skull can still be made out at 32 pixels.

**Not needed as art,** because the game draws them: the red threads, the letters' shapes, fog, light shafts, embers, falling water, candle flames, the glow in his eyes, the menu text.

---

## Moving pictures: when a GIF is right, and how to ask for one

The Gemini GIF already in the project is 640x360, 10 pictures a second, 3 seconds long and 3.3 MB. So:

- **Not for the Ossifex or anything large.** He would be blurred and jerky beside a title that runs at 60, his edges would be rough, and a GIF cannot react to the player. The game bends his fingers from the still picture instead.
- **Good for small things that loop by themselves:** a bubbling basin, a dripping candle, a twitching sheep, ink running down a page, an eye opening.

For the best result, animate a picture that is already approved, one movement at a time, on a flat background. Fill in the brackets:

```text
Animate Image 1 as a seamless 3-second loop. This is a still drawing in which exactly one thing moves.

WHAT MOVES: only [the last two joints of the first finger]. It [bends down by about the width of the finger, then returns to exactly where it started].

TIMING: 0.0 to 0.5 seconds: nothing moves. 0.5 to 1.3 seconds: [the finger bends slowly down]. 1.3 to 1.6 seconds: it holds still. 1.6 to 2.6 seconds: [it rises slowly back]. 2.6 to 3.0 seconds: nothing moves. The last frame is identical to the first frame.

WHAT DOES NOT MOVE: everything else is frozen and identical in every frame: [the other four fingers, the palm, the wrist, the sleeve], the background, the light, the colours, the ink lines and the texture. No flicker, no shimmer, no redrawing of lines.

CAMERA: locked. No zoom, no pan, no shake, no change of framing.

DO NOT ADD: no new objects, no smoke, no sparks, no glow, no particles, no blood, no wind, no breathing, no text, no cuts, no fades.
```

If anything else moves, do not add more rules. Crop the picture down to the moving part and animate only that.

---

## Part 2. The four bosses

**Done:** all four pictures are in, and the four entrances are built from them (`src/components/boss/`). The layers were cut in code instead of asked for. The prompts are kept for further poses.

Once the Ossifex is approved. Each needs one master, and then its layers, made with the same request as `ossifex_layers` but with these names:

| Boss | Layers |
| --- | --- |
| The Weaver | `head`, `arms_left`, `arms_right`, `body`, `legs` |
| The Zealot | `head`, `staff` (with its hand and banner), `censer` (with its chains), `body` |
| The Begotten | `head` (with the hat), `stamp_arm`, `toys`, `body` |

### `weaver_master.png`: The Weaver, Mistress of the Loom

"A once-great seamstress, now reduced to ferality."

**Settings:** 3:4, 2K, background `transparent`, PNG. **Attach:** the approved `ossifex_master.png` (for the drawing style only).

```text
Design an original character. Image 1 is a different character from the same game: use it only for the way lines, shadows and colours are drawn. Take nothing else from it: no pose, no clothes, no horns, no face.

The Weaver: a once-great seamstress turned feral, half woman and half spider. Tall and hunched, full figure, seen from the front with her head lowered towards the viewer. A long ragged veil of burlap and yellowed lace hides her face in black shadow; only a chin and a mouth sewn shut with red thread can be seen. Under the veil she wears the remains of a fine, once violet gown, patched with the hides of animals.

She has six long thin human arms, spread like a spider's legs, each with a different sewing tool: large iron shears, a bone needle, a wooden spindle, a seam ripper, a curved awl, and one empty hand reaching towards the viewer. Four jointed black spider legs carry her instead of feet.

All six arms are clearly separate, with open space between them and the body. The whole figure lies inside the picture with a clear margin.

Look: a brooding dark fantasy boss illustration in heavy black ink with muted colour, like the cover of a horror comic. Large areas of solid black, with grey hatching only where a fold catches the light. The bone stands out bright against the black. Hard, cold, neutral light falls from above. No coloured light, glow, fog or sparks: the game adds those.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow. The gaps between fingers, tines, chains and torn cloth are fully open.
```

**Keep it only if:** you can count six arms and four legs, and follow each arm back to the shoulder.

### `zealot_master.png`: The Zealot, Chaplain of the Flock

"Preaches fanatic verdicts and demands blood tribute at the steeple."

**Settings:** 3:4, 2K, background `transparent`, PNG. **Attach:** the approved `ossifex_master.png` (for the drawing style only).

```text
Design an original character. Image 1 is a different character from the same game: use it only for the way lines, shadows and colours are drawn. Take nothing else from it: no pose, no clothes, no horns, no face.

The Zealot: a gaunt, very tall chaplain of an unnamed, invented cult, full figure, seen from slightly below so that he towers. He wears a high pointed mitre ringed with iron thorns and stiff, heavy vestments in dark amber and tarnished gold brocade over black, stained dark at the hem. A black sheepskin lies across his shoulders. Under the mitre his face is black shadow, with only a thin, pale, preaching mouth.

In the hand on the left of the picture he holds an upright iron processional staff topped with a plain broken cross and a long torn banner. From the other hand, held out to the side, an iron censer hangs on three long chains, well away from his robes.

Staff, banner, censer and chains are clearly separate from the body. The whole figure lies inside the picture with a clear margin.

Look: a brooding dark fantasy boss illustration in heavy black ink with muted colour, like the cover of a horror comic. Large areas of solid black, with grey hatching only where a fold catches the light. The bone stands out bright against the black. Hard, cold, neutral light falls from above. No coloured light, glow, fog or sparks: the game adds those.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow. The gaps between fingers, tines, chains and torn cloth are fully open.
```

**Keep it only if:** the censer hangs free in open space, because it will swing.

### `begotten_master.png`: The Begotten, A Child With his Toys

"Stamps warped clones and floods the board with viscous filth."

**Settings:** 3:4, 2K, background `transparent`, PNG. **Attach:** the approved `ossifex_master.png` (for the drawing style only).

```text
Design an original character. Image 1 is a different character from the same game: use it only for the way lines, shadows and colours are drawn. Take nothing else from it: no pose, no clothes, no horns, no face.

The Begotten: a creature shaped from wet printer's ink and dead branches, wearing grown-up clothes far too big for it. Full figure, leaning far to one side in a crooked, mocking bow. A tall battered top hat, a dark umber-brown tailcoat with brass buttons and a limp cravat. Where a face should be there is only smooth, glossy black ink with a wide, badly printed grin, slightly out of line, like a misprint.

Leafless branches push out through the seams of the coat at the back, elbows and collar. Black ink drips from the cuffs. In one hand it holds up a wooden printing stamp. From the other hand hang three small paper cut-out animals on strings.

Hat, stamp and hanging paper toys are clearly separate from the body. The whole figure lies inside the picture with a clear margin.

Look: a brooding dark fantasy boss illustration in heavy black ink with muted colour, like the cover of a horror comic. Large areas of solid black, with grey hatching only where a fold catches the light. The bone stands out bright against the black. Hard, cold, neutral light falls from above. No coloured light, glow, fog or sparks: the game adds those.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow. The gaps between fingers, tines, chains and torn cloth are fully open.
```

**Keep it only if:** it looks playful first and wrong second.

### `ossifex_face.png`: his face, close up

For the last beat of his entrance, and for the Blood Moon phase.

**Settings:** 16:9, 2K, background `transparent`, PNG. **Attach:** the approved `ossifex_master.png`.

```text
Image 1 is the character. Draw the same head again as an extreme close-up, from the front, with the face filling the height of the picture from brow to chin.

Keep every detail of the design of the head exactly. Whatever grows from it runs out of the top and the sides of the picture. The eye sockets are deep, empty and pitch black. Show fine cracks, seams and wear in the bone.

Look: a brooding dark fantasy boss illustration in heavy black ink with muted colour, like the cover of a horror comic. Large areas of solid black, with grey hatching only where a fold catches the light. The bone stands out bright against the black. Hard, cold, neutral light falls from above. No coloured light, glow, fog or sparks: the game adds those.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow. The gaps between fingers, tines, chains and torn cloth are fully open.
```

**Keep it only if:** it is plainly the same skull as in the master.

### How their entrances would play

Today every boss gets the same entrance: a still picture over a coloured strip, which waits for a click. Each would get its own scene of about four seconds, with the name written by the boss. Any key skips it, and after the first meeting a short version of about a second and a half plays.

- **The Weaver.** Threads shoot across the dark screen from every side and pull tight. She climbs down them into view. Her needle sews the name in burlap letters, one stitch at a time, and the shears cut the last thread.
- **The Zealot.** A bell tolls three times. Each toll lights him a little more from below while the censer swings and its smoke crosses the screen. The name is branded into dark wood, letter by letter, and the last toll blows every candle out.
- **The Begotten.** A press slams a blank sheet: a smeared, crooked print of him. It slams again, worse. On the third slam the print peels itself off the paper and bows. The name is stamped with one letter wrong, then angrily stamped over.
- **The Ossifex.** Every light on the table goes out. Bones roll in from the edges and put his name together. Two huge hands close on the top of the screen, his face comes down out of the dark, and the eyes light.

The names are built from the same block letters as the title, each in the boss's own material. That needs three more surfaces, made with the `bone_surface` prompt and only the first sentence changed: `burlap_surface` (coarse burlap with loose threads), `branded_wood_surface` (dark oak with charred grain) and `wet_ink_surface` (thick wet black ink on yellowed paper).

---

## Part 2b. The Merchant

Today he is only words: "The Merchant grins in the dark" (his cart), "The Merchant sleeps" (the three sealed cards) and "The Merchant slides you a card for your troubles" (the token). His colour is verdigris, the green of old copper: it is his backdrop's, and nobody else wears it. He is low and wide where the Zealot is tall and the Begotten is crooked.

**Done:** the four pictures are in as `merchant.png`, `merchant_deal.png`, `merchant_deal_sleeping.png` and `merchant_arm.png`, and he stands in both of his events. The prompts are kept for further poses.

### `merchant_master.png`: the Merchant, whole

**Settings:** 3:4, 2K, background `transparent`, PNG. **Attach:** the approved `ossifex_master.png` (for the drawing style only). Start a new chat.

```text
Design an original character. Image 1 is a different character from the same game: use it only for the way lines, shadows and colours are drawn. Take nothing else from it: no pose, no clothes, no horns, no face.

The Merchant: a squat, very wide old peddler of the dead, full figure, facing us, bent forward under the shop he carries on his back. He is as broad as he is tall. His head is bald, heavy and toad-like, set straight into his shoulders with no neck, with sagging pale grey skin. A large, tarnished old coin lies over each eye, pressed deep into the folds of skin, so he has no visible eyes. Under them is a huge, patient, friendly grin, far too wide, filled with mismatched teeth that were clearly bought from many different mouths: some human, some animal, one gold, one wooden.

Clothes: a thick, greasy travelling coat of faded verdigris green, the colour of old copper, patched and worn black at the edges, with dozens of small bulging pockets. A wide leather belt hangs with small glass bottles of dark red liquid, each with a paper tag with nothing written on it.

On his back: a tall, crooked timber cabinet, twice the height of his head, held on by thick leather straps over his shoulders. It has many small drawers, some half open, and shelves crowded with odd goods: a hunting horn, dice, candles, a stuffed crow, keys, bundled bones. Two unlit iron lanterns hang from its corners on short chains.

Hands: short, thick, clever hands with long dirty nails. In the hand on the left of the picture he holds up a small brass balance scale with two hanging pans. The other hand is held out to us, open, palm up, waiting to be paid.

The scale, both lanterns and the open hand are clearly separate from the body. The whole figure, cabinet included, lies inside the picture with a clear margin.

Look: a brooding dark fantasy illustration in heavy black ink with muted colour, like the cover of a horror comic. Large areas of solid black, with grey hatching only where a fold catches the light. His face, teeth, coins and hands stand out bright against the dark. Hard, cold, neutral light falls from above. No coloured light, glow, fog or sparks: the game adds those. No lettering anywhere.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow. The gaps between fingers, chains, straps and torn cloth are fully open.
```

**Keep it only if:** you know him by his outline alone, a wide man under a crooked cabinet; both eyes are coins; the grin is friendly first and wrong second.

### `merchant_counter.png`: leaning over his counter

The one the game would use most: he looms up behind the cart's wares.

**Settings:** 16:9, 2K, background `transparent`, PNG. **Attach:** the approved `merchant_master.png` only.

```text
Image 1 is the Merchant. Draw the same character again, with the same face, coins, teeth, coat and drawing style, in a new pose: from the waist up, facing us, very large, leaning far forward towards the viewer as if over a shop counter. Do not draw the counter.

Both forearms point down and forward, and both hands lie flat, palms down, side by side with a wide gap between them, fingers spread, at exactly the same height, as if pressed on an unseen table edge. His head is low between his raised shoulders, tilted slightly, grinning at the viewer. The crooked cabinet rises behind his head and shoulders, with its two unlit lanterns hanging free at the left and right. He holds nothing.

His body ends in a straight, clean, level cut along the bottom, just below the hands. Head, cabinet, lanterns and both hands lie completely inside the picture.

Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow. The gaps between fingers, chains and straps are fully open. No lettering, no coloured light, no glow.
```

**Keep it only if:** both hands rest on the same level line, because the counter's edge goes there.

### `merchant_asleep.png`: the same, asleep

An **edit** of the approved `merchant_counter.png`, in the same chat, so the two lie exactly over each other.

```text
Edit Image 1. The Merchant has fallen asleep at his counter. Keep the size, framing, coat, cabinet, lanterns and drawing exactly as they are. Change only this: his head has sunk forward onto his chest and leans to one side, his mouth hangs slightly open with no grin, his shoulders have dropped, and both hands lie slack in the same places. One coin has slipped down onto his cheek, and the eye that was under it is shut. Transparent background, crisp edges, no glow, no shadow.
```

### `merchant_hand.png`: the hand that slides you a card

**Settings:** 3:4, 2K, background `transparent`, PNG. **Attach:** the approved `merchant_master.png` only.

```text
Image 1 is the Merchant. Draw only his right arm, from the elbow to the fingertips, in the same green patched sleeve and the same drawing style, seen from above as if lying on a table. The arm comes straight down from the top edge of the picture. The hand is flat, palm down, with the first two fingers stretched out together and pressing down lightly, as if sliding a playing card across the table. Do not draw the card or the table.

No body, no second hand. Isolated subject with a transparent background. Crisp silhouette edges, zero outline halo, zero outer glow, zero drop shadow. The gaps between fingers are fully open. No lettering.
```

---

## Part 3. The act cutscenes

**Today:** Acts I and II are done. The other two are the same 6.4-second push towards three stacked plates, with the act's title fading in on a strip across the middle. Nothing happens in any of them.

**Instead:** one thing happens in each, and the title is part of the place rather than printed over it.

| Act | What happens | Where the title is |
| --- | --- | --- |
| I. The Veiled Approach (built) | The camera walks to the cemetery gate; red threads come out of the tree, take hold of the doors and drag them open; a lantern goes out; the threads let go and the gate slams behind you | Carved into the stone beam, burning a dark red as the fog slides off it |
| II. The Weeping Ossuary (built) | The camera sinks under the giant ribs to black water; something enormous slides past beneath it, drags the red threads until they snap, and the water closes over us | A reflection in the water, dark red, scrambled by the drop that wakes it until it settles; whatever passes puts it out letter by letter |
| III. The Storm-Wracked Chapel | Darkness. Three lightning strikes, each showing the chapel nearer. The last one burns the title into the great window | The leaded glass of the great window, lit only by the lightning |
| IV. The End of the World | The ground cracks and everything loose is dragged into the spiral, gravestones first | Put together out of flying debris, held for a moment, then pulled apart into the eye, where Ossifex waits: the only cutscene he is in |

**Art needed:** six more pictures, three to an act. Their prompts are written and match Act I.

---

## Part 4. Events that arrive

**Today:** choosing something in an event is already animated (the press, the loom, the altar, the sheep), but most of the scene is simply there when you walk in.

**Instead:** a shared entrance of about a second: the room first, dark; then the prop, with weight and sound; then its light; then the cards and the title. Clicking skips to the end. Lite Mode and reduced motion get a plain fade.

| Event | How it arrives |
| --- | --- |
| Boiling Chapel | The basin fills from below, the candles catch one by one, the first bubble bursts |
| Crestfallen Altar | The slab grinds in, its four candles light, the circle burns itself onto the top |
| Altar of Bones | Bones slide in and stack themselves into the altar; the skull in the middle turns to look |
| Transmutation Table | The anvil drops, the floor shakes, and its runes heat up from the base |
| The Weaver's Stitching | The loom's threads shoot across and pull tight, then the shuttle runs once |
| The Weaver's Loom | A cloth is unrolled over the bench and the patches are pinned to it |
| Printing Press | The lid creaks open, the stamp drops and lifts, one drop of ink falls |
| The Zealot's Flock | An empty pen, the gate opens, and the sheep trot in one after another |
| The Steeple | A bell tolls and the three panels of the frame swing open |
| Relic Cache | A cloth is pulled away, and each relic is set down with its own small sound |
| Tribal Patches | The patches drop onto the table and a needle pins each one |
| Sealed Cards | Three packs are slid over the counter and the wax is pressed onto each |
| Wild Creatures | Eyes open in the dark, then each card steps forward out of it |
| Catacomb Descent | It opens straight into the maze through the doors, so it needs nothing |

**Art needed:** none to begin with. The props can be redrawn afterwards in the new style, starting with the basin, altar, bone altar, anvil, loom and press.

---

## Part 5. The first duel, and first-visit notes

**What holds the tutorial back today**

- It reads six rules in a row before the player has done anything.
- Crests are never explained, though the starting deck has them, and ending a turn gets only "Commit to your actions".
- The starting hand is shuffled, so it cannot count on the player holding the card it is talking about.
- Where each speech box sits is worked out by searching its text, so rewording a line moves the box.

**Instead:** one lesson at a time, each with a line, one lit part of the board and the thing the player has to do before the next: play a Squirrel, sacrifice it, summon with the blood, end the turn, watch the clash and the runnel move, see the enemy's back row, spend bones, read a crest. The hand and the enemy's moves are fixed so that every lesson always works. It can be skipped at any time.

**Events:** the first time a player walks into each kind of event, the same voice and the same box explain it in two or three short lines: what you give, what you get, and whether it can go wrong. Each shows once per player, not once per run, and a small "?" brings it back. They hint that something is risky without giving odds or spoiling traps. The words are written from the rules when it is built, so that they are true.

**Art needed:** none.

---

## Part 6. Order of work

1. **You and Gemini:** choose the Ossifex, then the rest of Part 1.
2. **Claude, meanwhile:** Part 4 and the first-visit notes from Part 5, which need no new art.
3. **Claude:** the new title, once Part 1 is in, with every hidden way in kept.
4. **You and Gemini:** the Part 2 bosses. **Claude:** their entrances.
5. The rebuilt first duel.
6. The cutscenes, last: they need the most art and gain the most from a settled look.
