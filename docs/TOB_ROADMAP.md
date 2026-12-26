# Caverns of Tob — Roadmap from Phase 15

One phase per pass. Each lists the owner's question, what the code does today (audited at `6b9124b`, before Phase 15), and the work.
Qud figures come from wiki.cavesofqud.com; match the depth, keep the prose and lore original.

## Phase 15 — Bottom bar and honest readouts (done)

- **Bottom row always looked like a prototype.** It changed height with the ability count, sized every button differently and cut names to "Cha…", "J…". Now `TobActionBar`: two fixed rows of identical cells that never move.
- **Damage of all equipped weapons.** Every weapon that swings is listed with PV and dice, above the bar and in the pack.
- **Overburdened seemed to do nothing.** It halved Move Speed, but the tooltip blamed Quickness and nothing announced it. Now it logs when you cross the limit, rules out Sprint, Charge and Juke, and doubles overworld travel time. (Qud forbids moving at all; Tob does not.)
- **Barter lists were unsorted.** Both sides now use the pack's categories, then name, with stats and weight on your own goods.
- **Does ammunition weigh anything?** No, and it does not in Qud either (arrows and slugs are 0 lbs). Left alone; the weight tooltip now says so.

## Phase 16 — Line of fire and motion (done)

- **Missiles fired from angles they should not.** Confirmed: only the target tile's visibility was checked, so about 5% of shots in test towns crossed something solid, and creatures in between were ignored. Now every shot is traced by one rule, `checkShot`, for both sides.
  - Walls, pillars, shut doors and force walls stop bolts; light passes force walls; throws clear bodies but not walls.
  - The first hostile on the line takes your shot. A friend or bystander in the way holds it, at no cost in ammunition or time. Creatures never shoot through anything.
  - Whoever can shoot you, you can shoot back. Mental powers still need only sight.
  - Aiming draws the path, marks what blocks it and names it in the prompt. The cursor starts on a clear target.
- **Crude animations like Qud's.** `TobEffectsLayer` draws shot trails, hit flashes, rising text, and flickering fire and water. Struck creatures no longer stay white until your next action. Switch it off in the System Menu; it starts off if the system asks for reduced motion.

## Phase 17 — Roads, reputation and living biomes (done)

- **Ambushes, getting lost and war-bands were too common.** One step is now interrupted 2-3% of the time on dunes and river, 4% in groves, 7% in jungle, reef, canyon and steppe, 10% in mountains, ruins and marsh (was 6/13/21/32%). Four jungle steps: 21%, was 61%.
  - After any interruption the next 5 legs are quiet. The map line says how many are left.
  - Sightings (5-8% a step) are optional: a resting creature, a trader's camp or an abandoned pack. Enter investigates, Space passes by, walking on also passes by. Go To journeys wait for the answer. Nothing found this way is hunting you.
  - An ambush nobody hostile could spring no longer drops you into the zone (it did in Wander mode).
- **Reputation was not balanced.** Killing a creature already hostile to you now costs nothing, a peaceful one 5, a legendary one 25 as before. Rituals, legendary kills, quests and crimes are the real levers.
  - Standings below their starting point recover 15 a day, except for an Oathbreaker. Old crimes stop drawing bounty wardens after 10 clean days.
  - War-bands still hunt at -250, but ordinary hunting can no longer get you there. Older saves are lifted to -240 once.
- **Enemies were generic across biomes.** One table, `CREATURE_HABITATS`, now decides who lives where, for zones and roads alike. 70-90% of surface creatures are natives; each stratum down mixes more. Landmarks keep their own company. In "Deadly" biomes, natives of the first stratum also hunt on the surface.
  - 13 new surface creatures with their own art and lore, so every biome has some.
  - Two bugs found: baboons and plantains had an AI role the engine ignores and never threw anything (they do now), and two grove plants belonged to factions that do not exist.

## Phase 18 — Companions (done)

- **How do allies work, can we equip them?** They come from Beguiling, Water Ritual recruiting and a few items. They could not be given anything. Now `'` (or the handshake pill) opens the companion window.
  - It shows health, AV/DV, weapon, wounds and orders for each companion, their gear, and your pack. One click gives or takes. Each exchange takes a turn and they must stand within 2 tiles.
  - They wear whatever beats what they have, and each item in your pack says in advance whether they would wear, drink or only carry it. Unidentified gear is carried, not worn.
  - 30 kinds of creature have no hands. They carry but cannot wear, and their own body parts do not come off.
  - Companions with a missile weapon shoot it, using shots you pass them ten at a time. Baboons, drones and turrets on your side now use their own bolts. Nobody fires through you.
  - They drink a healing draught below 40% health, and mend slowly when no foe is in sight (they never healed at all before).
  - What they wore and carried drops when they die. It used to vanish.
- Bugs found and fixed on the way:
  - A recruited companion bleeding to death made you an Oathbreaker (-150 with every faction).
  - A Hologram Decoy, or a wall woken with Spray-a-Brain, crashed the turn when a foe stood beside it.
  - A boss killed by a grenade did not count as beaten.

## Phase 19 — Tinkering that does what it says (done)

- **Do mods and reverse engineering work as intended?** They do now.
  - Every mod gives its promised numbers in any of the 3 slots, in melee and on missile weapons. PV mods raise the PV cap too: Overloaded used to give a strong fighter nothing. Sharp and Masterwork no longer count twice when fitted first.
  - Nanon can be fitted (it was missing from the list) and severs more often. Jacked goes on energy weapons and fires them off a Biodynamic Power Plant, or off Electrical Generation's stored charge. Flaming and Freezing exclude each other.
  - Reverse engineering teaches a blueprint you can build from in the Tinkering tab, or unlocks the matching recipe. It refuses items you already know or that cannot be copied, instead of destroying them. Scrapping pays more bits.
  - Salvage grades (A/B/C/D) are spent: one per mod or power cell, two or more per blueprint. A finer piece can stand in for a coarser one. Building never earns more than it costs at any trader.
- Found and fixed on the way:
  - Power cells socketed into guns and Recoilers did nothing. One charge is now one shot (a Recoiler jump takes 2), spent before loose cells. Bracelets asked for a fresh cell but could not take one.
  - Gear that raises Strength or Agility gave no penetration or accuracy. The top bar now shows all six attributes with gear counted.
  - Roleplay checkpoints skipped every save upgrade since Phase 11. They now load like any other save.

## Phase 20 — Quests with a spine (done)

- **What should players start with?** One errand from their home elder, and the main quest. The two standing pilgrimages are gone; the main quest covers the same ground.
- **Is there a main quest?** Yes: The Falling Water. Any town elder explains why the wells are dropping. Three Sultan relics, one stratum under their tombs, each carry a name, and reading one charts the next tomb. An elder then says what the names are for: five strata down, each name known takes 1 AV and 15 HP off the Chrome Cherub once it sees you. Breaking it and carrying word back to an elder ends the quest, and points at Spindle Spire for anyone who wants more.
- **How are contracts given?** Each townsperson (not elders, not travelling peddlers) offers one piece of work in the talk window, with the pay shown: hunts, recoveries, deliveries, soundings and shrine rubbings. Work scales with level, stays within reach of town, and is paid by that person when you return (a delivery pays on arrival). Three open at most; giving one up costs 10 Water Guild rep.
- **How are they tracked?** The journal shows the next step, where it is, how far and which way, with Travel (on the overworld) and On map. The overworld flies a gold pennant for the main quest and teal for other work, with a green tag where going there finishes it. In town, a gold mark means a word with that person moves a quest; a teal pip means they have work. Go To lists quest places first.
- Found and fixed on the way:
  - The shrine contract asked for lore known + 2 but counted shrines read. It now asks for 2 unread shrines from the day it was taken, old saves included.
  - Every charted Sultan site (Ω) was forgotten when a save was loaded.
  - Killing the Cherub or riding the Pylon ticked every open quest as done, unpaid. A second Cherub waited five strata under every other tile; now there is one, and the Sanctum stands open after it.
  - Town elders' errands named a tomb but did not chart it, and paid the moment the relic was picked up. A tomb's relic could fail to appear.

## Phase 21 — Items and early strategies (done)

- **Can we add more items?** 28 new ones, 241 in all, on the shelves that were thin: 9 missile weapons, 5 short blades, 4 boots, 3 for the arms, 3 shields, 3 body armours and a sun hat. Four new rules, one per family:
  - Volley guns fire 2 to 4 slugs a pull. Each shot is rolled and paid for on its own. They beat the aimed weapons of their tier on soft targets and lose to them on plate.
  - Off-hand blades have no accuracy penalty in an off hand, and strike from there more often (75% against 55%).
  - Aiming bracers add to hit with missile weapons. Trail boots lower the odds of getting lost.
- **Do the early strategies work here, and does the game teach them?** Measured, then fixed where they did not:
  - Four True Kin castes could not reach 6 AV in half the towns at any price. Every settlement now always sells cheap plate for head, face, arm and feet, a Scrap Pistol, a Salve Injector and a Brinefat Lamp; the Recoiler and slugs were already always there. All twelve starts can afford 6 AV with their starting drams.
  - Crossing sands along their edges now helps: with other country in sight, the odds of getting lost are halved, and the map line says so. By night they were already worse.
  - Breaking line of sight already worked: a hunter goes to where it last saw you, then gives up.
  - Taught by a Road kit list in the journal (what you lack, who here sells it, the price), by advice from each town's residents, and by the first-steps card. The list and the advice stop after level 5.
- Found and fixed on the way:
  - Two blades were both called Vibrokhopesh, so a blueprint from the better one built the cheaper. The one that never vibrated is now the Resonant Khopesh, in old saves too.
  - Carbide Greaves and Vambraces cost three times as much as starter gear for the same 1 AV. They are now 2 AV, -1 DV.

## Phase 22 — Core feel, survival and readability (done)

- **Holding a key chugged.** OS key-repeat arrives faster than a turn renders, so held keys queued and stuttered. Repeats now step at most every 80ms on average, and never while the previous step is still unpainted; single taps are untouched. In tests, a key held 1.2 seconds at 60 repeats a second took 16 steps instead of 65, with no long tasks.
- **Walking into walls broke them.** A pickaxe, a cracked wall, salt or a vault door was dug by any bump, held keys included. Bumping never digs now. Ctrl + direction, or `-` (Dig) then a direction, digs or smashes; the first workable wall bumped says so once. `-` exists because Ctrl+W closes a browser tab and Ctrl+arrows switch desktops on a Mac.
- **Fresh water was everywhere.** Over half of all wild puddles were drinkable water, scooped straight into the reserve. Now `brackish_water` fills the marshes, brine reefs, salt canyons and three in four pools underground. It douses fire and cools lava like any water, but drinking it costs 15 thirst and may sicken you. A campfire boils it down to fresh at half yield. Rivers, ordinary surface puddles, landmark wells and every town cistern stay fresh. Seeds keep their layouts; only the water changes.
- **The overworld started black.** Terrain, rivers and caravan roads are now drawn everywhere from turn 1; walked ground sits a shade brighter. Sultan sites stay hidden until charted, and hovering an uncharted one no longer shows its name (it did before, even in the fog).
- **The Look card was thin.** It now shows a larger portrait, attitude, faction, difficulty, Lv, HP, AV/DV/MA, what they wield and wear, mutations, implants, severed limbs and status. Liquids say fresh, town water or undrinkable.
- **Character screens were separate windows.** Skills, Equipment, Tinkering, Journal (the Sultan chronicle), Quests, Reputation and a new full Message Log share one tabbed window: `[`/`]` or a click to move, I/K/J/F to jump straight in. The sidebar's "Message log" heading opens the log tab.

## Phase 23 — Deep UI, dialogue and gear friction (done)

- **The Equipment tab was a limb tree beside a long list.** It is now two panes. The body reads head to toe (Head, Face, Body, Back, Arms, Hands, Feet, Floating, Missile, Thrown), and extra arms, hands or feet from mutations and implants appear in their region. The pack is filed under Melee, Missile, Armor, Meds, Tools, Liquids, Trade Goods, Quest Items and Misc. Each section folds and shows its weight; carry weight sits in the header. Enter or a click opens a popup with the item's actions (Equip, Use, Drink, Boil, Fill, Pour, Splash, Mod, Mend rust, Scrap, Reverse engineer, Drop, Look). There was no way to drop an item before this.
- **Chests spilled on the floor.** Chests, lockers, urns and packs now open a window: Get, Take All, Store from the pack, and take-and-equip or take-and-read. Contents stay in the container across turns, zone changes and saves. Opening owned stores is still a crime, judged once, when you open them; a searched container reopens without costing a turn. Auto-explore stops when one opens.
- **Bumping a townsperson opened the barter table.** Anyone friendly now opens a dialogue card: a portrait, their title, what they say, and up to six numbered choices (advice or lore, work on offer, the Water Ritual and its gifts, their service, scouring rust, Trade). Only merchants offer Trade. Anyone else used to barter away the gear they were wearing. Leaving the barter table returns to the card. Work is still paid only in conversation, and nothing on the card moves the RNG.
- **Gear never wore.** Metal weapons and armour now rust, but only when something attacks the metal: failing to sidestep acid (boots first), acid splashed or thrown on you, corrosive gas, wading in the Rust Wells' water, a Caustic Ooze or Chrome Beetle landing a blow, or striking one with a metal weapon. Nothing rusts with time. Bone, wood, leather, hide, glass, chrome, crysteel and gold never rust. A rusted weapon loses 1 PV, 1 from its PV cap and 1 damage. Rusted armour loses 1 AV, or 1 DV if it gives no AV. The penalty applies where stats are read, so mods are never counted twice. You can mend rust at your own bench (2 bits and 1 A salvage, in the Tinkering tab or the item popup) or pay a town tinker, smith or armourer 4 drams a piece (2 for a water-sib).

## Post-Phase 23 cleanup (done)

- **Six items were beaten in every way by something cheaper.** Each now has a reason to carry it, and nothing else became dominated (`scripts/check-tob-cleanup.ts` checks every weapon and armour):
  - Brine-Salt Sabre: +3 to hit (was +1). The accurate long blade.
  - Coral Flensing Axe: +2 to hit, weight 5.5 (was 6.5), 52 drams (was 74). Coral never rusts.
  - Marrow Jaw-Axe: weight 5 (was 6), 38 drams (was 72). The cheap bone axe that bites deeper than a Bone Cleaver.
  - Obsidian Sun-Axe: 1d12+2 (was 1d10+2), PV cap 13 (was 11), 110 drams (was 145).
  - Carbide Plate: weight 10 (was 14). The lightest 4 AV cuirass; the True Kin start keeps its AV and DV.
  - Flawless Crysteel Shardmail: AV 7 (was 6).
  - Old saves catch up on load (`ITEM_RETUNES`, `retuneSavedItem`): a field still at its old value takes the new one, so a mod that changed that field keeps its own number.
- **Ctrl + direction still chewed through any wall.** When `getWallDig` turned a wall away, an older smash took over at a flat 34 HP, on its own scale, and its first blow counted as a crack, so digging then carried on. Chrome bulkheads, the boss sanctum and the chrome caches fell to bare hands. Now such a blow does nothing, costs no time and says what would work (`getWallSmashRefusal`). Pillars never give. Walls lose HP only through `damageWallTile`. Pickaxes, cracked walls, salt and vault doors dig exactly as before, and shut doors still smash on the same 14 HP a pursuer's claws use.
- Twelve older items were still beaten in every way by something cheaper; the pre-Phase 24 retune below dealt with them.

## Pre-Phase 24 retune (done)

- **No weapon or armour is beaten in every way by a cheaper one any more.** `scripts/check-tob-cleanup.ts` now fails on any such item in the whole catalogue (137 weapons and armour), with or without rust immunity counted. A disguise or an elemental mod does not count as a merit there: each item earns its place on plain stats.
  - Carbide Longsword: 1d8+2 (was +1), weight 5.5. The longblade's heavier cousin.
  - Electrobow: PV cap 10 (was 9), weight 5. Lighter and deeper-biting than the Issachar Rifle.
  - Freezing Ray: PV cap 12 (was 10).
  - Dune Carbine: 1d10+1 (was 1d9+1), PV cap 11 (was 10), 72 drams (was 92).
  - Snapjaw Visage: weight 2, a mask rather than a helm.
  - Ape-Fur Mantle: AV 2, DV 0 (was 1/1). Thick fur that soaks a blow.
  - Templar Tabard: +1 Ego, weight 6 (cloth, not plate).
  - Automaton Chassis Shell: AV 3 (was 2).
  - Crysteel Visored Helm: DV 1 (was 0), as its description always promised.
  - Crysteel Brigandine: weight 9 (was 12). The lightest 5 AV coat.
  - Crysteel Lamellar Cape: AV 3, DV 1 (was 2/2).
  - Every change has an `ITEM_RETUNES` row. Old copies catch up in packs, shops, on the ground, inside chests and in cached zones.
- **The Floating slot was empty for everyone.** Every body with a torso now has a Floating Nearby slot that cannot be struck off and is never a hit location. The Ontological Anchor is worn there (AV 0, was a 1 AV arm bracer), so it no longer costs an arm. In an old save, an Anchor worn on an arm moves into the Floating slot; a second one goes to the pack (`seatFloatingGear`).

## Phase 24A — Larger local maps and a scrolling camera (done)

- **Every local map was a 40×25 room.** New surface zones (towns and landmarks included) are 64×40 and new strata are 56×36. The engine reads the live size through `MAP_W`/`MAP_H`, which follow the map in play (`bindStateMap`, `installZoneMap`, `withMapDims`). Each state and cached zone records its own `mapW`/`mapH`, so a zone keeps its size for good. Saves without a size are 40×25 and load as such: old zones stay 40×25, and ground never visited before is generated at the new sizes. Generating a 40×25 zone is byte-identical to the code before Phase 24A (checked across 3,784 zones), because cached zones are saved as changes against a regenerated base.
- **Towns and landmarks.** Their 40×25 layouts are built unchanged, then set in the middle of the larger map with open wild ground around them (`getSetPieceFrame`). Every pocket of wild ground is carved through to the town, except sealed vaults. Stray stairs and loose water outside a town's frame are cleared, so towns gain no free wells. Folk stand where they always stood, shifted by the frame's offset.
- **Population.** Creatures, loose items and containers scale with the square root of the map's area (`scaleForZoneSize`): a 64×40 field holds about 1.6 times what a 40×25 one did.
- **The camera.** The playfield shows 46×23 tiles (40×25 until December 2026, which stretched every sprite about 26% too wide), centred on the pilgrim and clamped to the map. A 40×25 map from an old save is centred between two empty strips and scrolls only two rows. A Look or aiming cursor that leaves the view takes the camera with it. `src/utils/tob/tobCamera.ts` is pure. Terrain, items, creatures, cursors, aim lines, the effects layer (trails, flashes, damage numbers, ambient fire and water) and every pointer test convert through `tileToScreen`/`screenToTile`. Only the tiles in view are drawn. The minimap shows the whole map, unstretched, with a frame round the playfield's view.
- **Screen edges between sizes.** Walking off one map onto a map of another size lands on the matching edge, with the other coordinate scaled (`rescaleEdgeEntry`). Between maps of the same size it lands exactly where it always did.
- Out of scope, seen along the way: some strata have a down stair walled off from the up stair (2–4% of strata; 40×25 strata had it too). Phase 24B is one-to-one overworld edge-stepping.

## Phase 24B — One-to-one overworld edge-stepping (done)

- **The surface was a 3×3 grid of screens per overworld tile.** Walking off a surface map now enters the neighbouring overworld tile directly; there are no more sub-screens for new ground. Strata stay walled in. You cannot cross at the edge of the world or with a hostile in sight. A crossing costs one overworld step of time and water, the same as travelling there on the map. You land on the matching spot of the far edge, nudged to open ground nearby, and your companions come with you. A held key stops at the border, so crossing takes a deliberate tap.
- **Borders.** 64×40 surface maps are open wherever the ground inside reaches the edge, with a 3-wide trail at the middle of every side. In about 3% of zones (mostly mountains), a trail used to stop short of open ground and leave a dead-end stub. Arriving there left you nowhere to go but back. Every such pocket is now joined to the main ground through plain rock, never through a town or landmark (`joinStrandedBorderPockets`). 40×25 maps and strata are untouched.
- Out of scope, seen along the way: a crossing charges a full overworld step on top of the turns spent walking the map, so hiking costs more time and water than travelling on the map does; worth judging in a real run. The guard against impassable overworld tiles never fires, since no tile is marked impassable.

## Pre-playtest fixes (done)

Found by a simple bot (192 early runs: no shopping, refills, powers or retreats) sent ahead of the full playtest.

- **Amphibious drained water about 2.4 times as fast, not 1.5.** A flat extra point every other turn sat on top of the normal rate. It is now a x1.5 factor in the same sum as heat and Brine Gills. Of 32 bot hikes with the two presets that have it, 16 used to end in death by thirst; none do now.
- **Glimmer hunters came for level 2 espers.** Past 20 glimmer every new stratum had a 48% chance of one, at any level. They now start at level 6 with 12%, rising 9% a level to 48% at level 10 (`getGlimmerHunterChance`). The GLIM readout says so.
- **Brine Gills never said they let you drink brackish water.** The card and the Look card now do.
- **Three check suites failed on Windows** because git checks files out as CRLF there. They now ask whether the file is committed as LF (`scripts/tobSourceEol.ts`).
- To judge in the playtest: surface foes are nearly all Trifling for armoured starts, while most bot delves ended on strata 2-4, often to foes rated Hopeless.

## Post-playtest fixes (done)

Found in the first full run to the end of Act II.

- **Reloading a Roleplay checkpoint brought the Chrome Cherub back.** Checkpoints were raw JSON in localStorage, which a 64x40 run overflows after about 23 cached zones; every later write failed silently, so a reload restored a much older run. They now go through the main save's compressed IndexedDB path (`saveTobGame(state, true)`), with a small marker key for the death screen. A 34-zone run's checkpoint went from 7.0M characters (over the quota) to 0.43M.
- **Scrap Junk broke down a Crysteel Kite.** Crysteel, zetachrome and anything worth 150 drams or more is never junk (`SCRAP_JUNK_SPARED_MATERIAL`, `SCRAP_JUNK_MAX_VALUE`).
- **The Chrome Pyramid filled the log from out of sight.** Its forcefield line and popup now need the tile in view, like the puffer's spores; the roll itself is unchanged.
- **Auto-explore stuck on, keys seemed eaten.** A clicked button kept focus, so Space or Enter pressed it as well as driving the game. The key handler now lets go of a focused button first. The same fix covers Escape out of the pack.
- **Duplicate named relics.** A stray stratum relic picked any of four Sultans on 65% of strata, so one world held about 19 copies of each. Every relic is now made once (`relicsMinted`), tomb Sultans' relics lie only in their tombs (`isFloorRelicFree`), and a drop with no free relic becomes an ordinary cache find (5.22 loose items a stratum, against 5.33 before). Old saves count the relics already in the world.
- **Mend rows were not buttons.** They are now `<button>`s, `aria-disabled` when unaffordable.

## Questline playtest (done)

The main questline, Act I and Act II, was played end to end by an engine-level pilgrim (`scripts/tob-pilgrim-bot.ts`): the conventional order (`scripts/playtest-tob-questline.ts`) and seven out-of-order routes (`scripts/playtest-tob-routes.ts`), on five seeds. Before the fixes, 12 of 35 route runs ended in a soft-lock or a lost quest. After them, 31 of 35 finish; the other four are deaths when the Cherub is rushed under-levelled, which is a fight, not a lock. The conventional order takes about 12,500 to 14,300 turns (10 to 12 days), level 14 to 17. `scripts/check-tob-questline.ts` (26 checks, including one whole run) keeps it so.

- **The Cherub could vanish unbroken.** Deaths from the elements (fire, acid, poison) skipped `handleEnemyDeath`, so a Cherub that burned out left the roster with no victory and no `cherubBroken`, and its Sanctum was cached without it: Act I could never end. Those deaths now go through `handleEnemyDeath` like a bleed (companions dying this way no longer lose their gear either), and `restoreLostCherub` re-guards a Sanctum lost this way in an old save.
- **The Cherub greeted Zealot friends.** It is filed under `zealots`, so good standing made it peaceful and a bump opened small talk. `areActorsHostile` now keeps any `isBoss` hostile to the player side.
- **Act II parts never appeared on ground explored early.** They were placed only when Rust Wells -2 and Golgotha Pit -3 were first generated during the PARTS step. `placeAct2Parts` now sets a part down on arrival whenever it is nowhere in the world (pack, ground, boxes, actors, cached zones), with no RNG.
- **A fumbled examine could slag the Fourth-Reign Slate.** A failed examine never destroys an item with a `questId`.
- **Water-bonds counted only in the zone in play.** The text promised bonds anywhere. `waterBondCount` counts every bond in the run, and two give the Fourth Name as soon as Act II asks for it, whenever they were made. Old saves count the bonds they hold.
- **The Cherub broken first still sent the pilgrim to three tombs.** An elder asked afterwards ends Act I, and breaking it mid-hunt skips to carrying word.
- **Stairs walled off from the arrival.** 49 of 3,636 new-size zones (Spire -5 on one seed) had no walk from the arrival to the way down; `joinStairsToArrival` carves the cheapest wall path (new-size maps only, so legacy 40x25 generation is byte-identical). A Sultan shrine no longer plugs a one-tile corridor (it prefers a spot with all eight neighbours open). 0 of 4,848 cut off now.
- **Chrome Pyramids.** The Swarm Rack landed 8 to 9 penetrations a blow (75 a turn on average, 166 at worst); it is now 2d8 PV 10/13 (`retunePyramid` updates saved ones), and a zone holds at most two (one in the Cherub's Sanctum), where Spire -6 held three on average and up to seven. Capped picks reroll among the other deep creatures, so the enemy count is unchanged.
- **Body heat had no ceiling.** A turret's laser (+85 a hit) against 8 a turn of cooling stacked a pilgrim to 117,360 degrees, burning for thousands of turns. `BODY_TEMP_MAX`/`BODY_TEMP_MIN` (240 / -120) hold it to about 18 turns of burning once the source is gone.
- **A peaceful creature in a one-tile corridor or on the stairs blocked the way for good.** A bump only opens the talk card. The card now offers "Step past them" (`canStepPast`/`performStepPast`: trade places for one step) to anyone peaceful who is not a merchant, elder, companion or boss.
- **Auto-explore said "everything within reach is explored" with acid in the only way on.** It still never wades acid, but now says the rest of the floor lies past it.

## Act II deepened (done)

The design issues the playtest left open, worked from a four-module plan. On five seeds every conventional run and all 21 route runs now finish (QUESTLINE-5, which died to the Cherub at L11, completes); `scripts/check-tob-questline.ts` has 53 checks.

- **The Cherub telegraphs.** Its everyday halberd is PV 9/12 (was 13/17: 37 a turn on average against AV 3, 113 at worst; now about 20 / 61). The burst is the Gilded Reaping: beside its prey and off cooldown it raises the halberd (`windup`: locked tiles and the turn), logged, drawn as a red ring on the playfield and shown as a Look-card chip, and swings on its next action, never before the pilgrim has had a turn. Whatever still stands on a marked tile takes 40 to 60 (+10 in phase II) less AV; a Force Bubble stops it. Four Cherub turns between Reapings. `getTelegraphedTiles` is the one reader.
- **The Pylon is deaf until Act II is done.** Weir, ascend and flood alike need Act II at its Pylon step, both parts and the Fourth Name (`getPylonMissing`, read by the engine and the modal), and every ending spends the hardware.
- **Contested parts.** `placeAct2Parts` gives each part to a named guardian (Oxblood the Rust-Warden, a Caustic Ooze; Marrowgrin the Chute-Stalker, an Ossuary Hound), `isGuardian`, always hostile, never a boss; killing it spills the part. Still placed on arrival and only when the part is nowhere in the world, so a lost part comes back with a new guardian.
- **Three paths to the Fourth Name, none a single click.** Water: two bonds (unchanged). Slate: Examine makes it legible; it reads only beside a Sultan Shrine or a Becoming Nook (every town keeps a shrine). Bought: a water-sibling with 50+ standing sells it for 80 drams and 100 Zealot standing (`performRitualBuyFourthName`, a ritual choice shown only while Act II asks). Killing a Legendary or a Chrome Pyramid no longer gives it (guardians would have made it free), and an ordinary bought secret no longer carries it. `fourthNamePath` records the way.
- **Endings with consequences** (`src/utils/tob/tobEndings.ts`), applied to surface zones generated afterwards, never to ground already walked: Weir, wild brackish pools run fresh and the Zealots' standing rises to at least neutral. Flood, hash-placed brackish basins on open surface floor, a third more surface creatures, and brine drinks clean (`drinksBrineClean`). Ascend, the run ends (no "Continue Delving") with an epitaph from mutations, implants, charted Sultan ground, names spoken and how the Fourth Name was learned. The ending card lists what changed.

Next: a full unassisted run before the next phase is chosen.

## Pilgrim tactics and Sultan secrets (done)

- **Sultan secrets.** The "Ask for a Sultan secret" ritual choice ran dry after two deeds a Sultan. Each Sultan now also has five secrets (`src/utils/tob/tobSecrets.ts`): two lines of its domain, its relic's pull on its cult (a true rule: carrying the relic is worth +100 standing with them), where its tomb lies (buying it charts the site) and how it fell. A sibling speaks of their own cult's Sultan first. 28 in a four-Sultan run, no line twice; when all are known the choice says so. The Chronicle shows each Sultan's secrets as they are learned.
- **The pilgrim bot fights in order** (`scripts/tob-bot-tactics.ts`, Gemini's priority stack fitted to the engine): dodge a telegraphed ring, triage, shoot what it cannot reach, then melee; strict gear upgrades and water upkeep between fights; it breaks out of two-tile bounces against a foe it can see but not reach. Assisted runs: 5 of 5 conventional and 21 of 21 routes complete.
- **Found by the bot:** the stratum -5 vault was carved over the stairs, and about one stratum -5 in five had no way back up (BENCH-8 was stranded in Spindle Spire after breaking the Cherub). The vault now puts both stairs back; legacy depth -5 zones change only by the restored stair.
- **Contracts played through** (`scripts/playtest-tob-contracts.ts`): every kind, at levels 1, 5 and 9, on six seeds: 89 of 90 paid (the bot once failed to find its way into a recipient's house). Recovery, sounding, rubbings and delivery all pay. Hunts could become unfinishable: the pack was dropped wherever, and Banana Groves' roaming Sunder-Banana Trees or a Legendary Silverback camped nearby ate it before the pilgrim arrived, and only the pilgrim's kills count. Now the den keeps clear of legendaries, bosses and guardians that would prey on it, the pack drives off predators near it first, and a pack lost to the wild restocks (twice at most).
- **Honest benchmark** (`playtest-tob-questline.ts bench`): every unassisted death so far is a Chrome Pyramid on Spindle Spire -5 or -6, mostly its Swarm Rack salvo, at L10 to L16 and AV 18 to 22. That is the next balance question: the salvo, or teaching the bot to break line of sight.

## Contracts that listen (done)

Pass 1 of three (contracts, then Qud-style quirk, then an Act III plan). Every kind of side work now has a second way through, and some a twist, so it listens to the systems around it:

- **Hunt.** A quarry beguiled or recruited counts as one fewer (`noteQuarrySpared`, `TobQuest.spared`); kills by companions were already credited. A third of beast hunts are **runaways** (`sparedBonus`): the giver raised them and pays more for each one spared.
- **Recovery.** A quarter of the time something on the stratum **carries** the lost thing (`whereLost: 'carried'`, `carrierName`): only a creature on walkable ground that the threat rating does not call Risky or worse. Kill it and it spills, or beguile it and take it as from any companion. A quarter of the time it was **sold on** to a stall in another town (`whereLost: 'stall'`): buy it back; the pay covers the price. Quest goods survive a merchant's restock and spill if the merchant dies.
- **Delivery.** A parcel can be **opened** (item popup, O): each has its own contents (`PARCEL_CONTENTS`: a phial, a Sultan secret in the letters, a chem cell, witchwood bark, a gem, a survey drone let out of the reed pipe). Four of the six show it, and their recipient pays half and tells the Guild. Half of deliveries name a **fence** in a third town who pays better (`getFenceOffer`, `performSellToFence`): the contract is dropped, the Guild loses `FENCED_PARCEL_REP` and it counts as a theft.
- **Sounding.** A fall counts (it always did); so does Clairvoyance cast above the place within `SCRY_SOUNDING_REACH` strata.
- **Rubbings.** Codices read for the first time count as well as shrines (`codicesRead`).
- **Fixed on the way:** a thing bought or taken counted only after the next turn, so going straight to the giver was not paid. Trading and talking to a giver now count first.
- `scripts/playtest-tob-contract-routes.ts [route|all] [seed]` plays each other way (eight routes) and checks the pay; `scripts/check-tob-contracts.ts` checks the parcels and how often the variants are offered.

Order: 16 changes combat fairness and 17 changes difficulty, so both come before adding companions, mods and items that would need rebalancing.

## Qud-style quirk, batch 1 (done)

Pass 2 of three. `docs/TOB_QUIRK_AUDIT.md` lists every verb against the systems it could touch and orders the silent pairs into batches (fire that travels, corpses, water as a social verb, speaking through a host). Batch 1:

- **Companion orders.** `;` cycles follow, hold and stand down (`getCompanionOrder`, `COMPANION_ORDER_LABELS`); standing down, companions follow and strike only the marked foe (target lock). Whatever the order, they leave an open runaway hunt's quarry alone unless it is marked, so they no longer kill what the pilgrim is paid to spare.
- **A host among its kind.** While the pilgrim pilots a dominated host, the host's own faction takes them for one of theirs until one of them is wronged (`isKinOfHost` in `areActorsHostile`); bumping kin trades places. Bosses and guardians are never fooled.
- `scripts/check-tob-quirks.ts` (14 checks).

## Qud-style quirk, batch 2: fire that travels (done)

- `src/utils/tob/tobFire.ts` (pure, no RNG): `getFuel`, `burnOut`, `survivesFire`, `hasUndergrowth`. Jungle and grove surfaces have dry undergrowth on three ground tiles in four; wood burns anywhere. Fire spreads on a clock (`FIRE_SPREAD_AT`), about a tile every two turns, and a test fire burns about half a jungle zone's dry ground before it dies, leaving islands. Wet, frozen, paved and scorched tiles never catch.
- Burned out: scorched ground (drawn black with ash), doors become doorways that cannot be shut, chests keep only fireproof contents (quest goods always). A burning creature lights the undergrowth under it; a quarry the fire kills counts for a hunt.
- `scripts/check-tob-quirks.ts` now 33 checks.

## Qud-style quirk, batch 3: feuds (done)

- The wild already fought itself (beasts against apes in nearly every zone; about a quarter of a zone's creatures died to each other within 100 turns). What was missing was sapient war the pilgrim could walk into and take a side in.
- `src/utils/tob/tobFeuds.ts` (pure, hash-only): `FEUDS`, `pickFeud`, `getFeudBandSize`, `getFeudAid`. `placeFeud` in `populateStratum` (after legendary promotion, never with an errand or in the Sanctum) sets two bands of two to four in sight of each other, clears the wildlife around their camps, and logs what the pilgrim hears. Standoff until the pilgrim is within 12 or their side draws blood; taking a side pays standing while the other band still stands.
- Batches 4 to 7 reordered to the design note: water-ritual teaching, verb collisions, pickpocketing, corpses. Liquid mixing and trigger cooking stay out.
- `scripts/check-tob-quirks.ts` now 48 checks.

## Qud-style quirk, batch 4: water-ritual teaching (done)

- Before: any water-sib taught the first unlockable skill in the list (always Long Blade Stances first) for 100 standing.
- `src/utils/tob/tobTeaching.ts` (pure): curricula by faction and by trade, masters for third-tier skills and the finest schematics, two or three hash-picked schematics per teacher, prices by depth. Engine: `getLessonsFrom` (render-safe), `performRitualLearnSkill` (now only what the teacher knows), `performRitualLearnSchematic`. Talk card: The ritual's gifts, then Be taught (up to six lessons). The trade window's old Learn button is gone.
- Arts (`src/utils/tob/tobArts.ts`): The Dry Fast (thirst at 60%), Rustless Hand (no rust, +1 hit and PV in melee), Salt-Road Stride (never lost, +15 move), Stanching Hands (+10 max HP, wounds close after one bleed), Brine Ward (+2 AV and DV). Each has one master, a standing gate and a `trial` quest; `getArtOffersFrom` (render-safe), `performAskForTrial`, `performLearnArt`, `hasArt` at each rule's hook. The talk card names a master; the Skills tab lists the arts, unknown ones as ? ? ?.
- Companion orders read follow / hold / yield in the sidebar.
- `scripts/check-tob-quirks.ts` now 82 checks.

## Qud-style quirk, batch 5: verb collisions (done)

`src/utils/tob/tobCollisions.ts` (pure, hash-only) holds the rules; the engine applies them where two verbs meet.
- Stolen goods: `TobItem.stolenFrom` marks anything lifted from guarded stores (owned floor goods, a store broken into, `container.forced`). It survives the pack, a drop, a companion and being worn. Merchants of that faction will not buy it (`isKnownStolen`, filtered in `quoteBarterTrade`; the trade window says so and names the fence). Every town has one fence (`getTownFence`, picked by hash among stallholders who are not elders, wardens, healers, tinkers, art masters or water-keepers) who buys it at half its worth with no record (`getStolenGoodsOffer`, `performFenceStolenGoods`). Putting it back in its owners' store clears the mark. Scrapping or reverse-engineering it in front of its owners is theft (`judgeStolenBreakup`, warns first); out of sight it is only a waste. Scrap Junk leaves it alone.
- No arson-laundering: a burned or acid-melted guarded store leaves its survivors on the floor still owned (`spillStore`), so lifting them is theft.
- Acid: poured on a door it eats it; on a wall or vault door it does `ACID_WALL_DAMAGE` per pour (a vault door takes 3 pours, a chrome bulkhead 5); poured or thrown on a store it melts it (`meltContainer`, `survivesAcid`). Never on the map's border.
- Steam: water on a burning tile, a burning creature or lava, a burning creature stepping into water and a thermal blast on water raise `TileCell.steamTurns` (`STEAM_TURNS` 4) over a plus shape. `isSightBlocked` is what the FOV, crime witnesses and creature targeting ask; shots pass. Drawn on the main canvas, so it shows with motion off.
- Water as manners (`answerWater`): fresh water poured beside a beast or insect calms it for `WATER_CALM_TURNS` (`calmTurns`, read by `areActorsHostile`); striking it ends that without a crime. Water thrown in a dry, peaceful person's face costs `WATER_INSULT_REP` and provokes them; thrown on a burning one it is a rescue.
- Hosts: a crime done in a dominated body records nothing on the pilgrim and costs no standing; its witnesses carry `blamesHost` and forget the pilgrim on the way home. A merchant of the host's own kind talks and trades at kin terms (`KIN_TRADE_REP`). Stallholders still cannot be dominated; wardens can.
- Rustless Hand now also guards `rustWieldedWeapon` (a rusting hide no longer rusts the blade).
- `scripts/check-tob-quirks.ts` now 129 checks.

## Qud-style quirk, batch 6: noticing, routines and lifting (done)

`src/utils/tob/tobStealth.ts` (pure, hash-only) holds the rules.
- Noticing: no dice per tick. `getNpcSpotRange` shortens a creature's first sighting of the pilgrim's side in the dark when the pilgrim carries no light (`SPOT_RANGE` 9 to `DARK_SPOT_RANGE` 5); eyeless oozes always 3; robots, hives and the dead (and anything with lantern eyes or night-vision implants) see in the dark; someone at their work sees 3. A creature already hunting, or hurt, sees at 9. Witnesses use the same rule on `WITNESS_RADIUS`, and sleepers witness nothing.
- Noise (`makeNoise`, `spreadNoise`): walking distance through open ground, stopped by walls and shut doors. A fight wakes sleepers within 8; a loud shot (anything but a bow, sling or thrown thing) alerts hostiles within 8; a botched lift wakes and alerts within 4. A feud's standoff keeps its own earshot rule.
- Routines: derived from the clock and a hash of the person (`getRoutine`), never stored but for `post` (where they work) and `asleep`. Traders and residents of a town at peace work by day (two hours in three, distracted), go to bed between 21:00 and 23:00 and rise between 05:00 and 06:30; wardens keep the watch. Beds (the tile beside each) are dealt by town index (`dealSleepSpots`), then hearths; anyone left sleeps at their post. They walk there (`walkTowardTile`), and on arrival in a town everyone is already where the hour puts them (`settleOnArrival`, once per zone entry; `installZoneMap` clears `routineZoneKey`). A bump wakes a sleeper gently: talk card, no grudge, no crime.
- Lifting (`=` then a direction, `performLift`): `getLiftRefusal` and `getLiftOdds` are render-safe and shown on the Look card. Never a companion, boss or the pilgrim's own body; beasts, insects, machines and hives have no pockets (a hound carries its prize in its jaws); a hostile only while it has not noticed you. One roll: a clean lift takes one thing from their own pack or a slice of the purse once (`PURSE_CAP` 8), never `shopStock`; goods lifted from the peaceful carry `stolenFrom`. A botch provokes the mark, is a theft on the record and makes noise; a water-sib who catches you breaks the bond for good (`bondBroken`, `BOND_BREAK_REP`), and `waterBondCount` keeps its lifetime tally so the bond cannot be farmed. Reaching into an ooze burns and may rust the arm's gear, clean or not.
- Act I: each town's archive keeps one rubbing of a tomb Sultan's epitaph in a guarded store (the elder's chest first), dealt by a seeded permutation so no two towns share a name; a fourth town keeps none (`dealArchiveRubbings`, `placeArchiveRubbing`). Carried, a rubbing (`TobItem.rubbingOf`) gives the name, never the relic's standing pull. The Cherub's Reaping gives whatever it cuts and leaves standing a `grudgeId` (hostile in `areActorsHostile`, whatever the factions), so a Chrome Pyramid can finish the Cherub. A chrome conduit sealed behind one bulkhead on the Cherub's stratum (`placeCherubConduit`, logged with a direction) halves the Reaping's cadence when torn open (`CONDUIT_REAP_FACTOR`), never its telegraph.
- Act II: a water-sib carries the Fourth Name on a liturgy strip while Act II asks for it (path `stolen`). In a warden host the pilgrim may ask a townsperson for the Name as one of their own (`isHostKin`; kin standing; the pilgrim's own drams; the Zealot penalty still lands); the talk card reuses the ritual's slot for it. Oxblood the Rust-Warden can be reached into while unaware; Marrowgrin cannot be lifted from.
- Route checks (in `scripts/check-tob-quirks.ts`, not the bot's routes: the pilgrim bot does not sneak): steal-regulator-unaware, burglarize-fourth-name, host-buy-fourth-name, rubbings-three-towns, bond-break-no-refarm, cherub-reap-civil-war. Now 196 checks.

## Qud-style quirk, batch 7: reactions and dialogue (done)

`src/utils/tob/tobReactions.ts` (pure, hash-only) holds the rules; the engine reads the pilgrim's body (the host's while dominating) through `getPilgrimMarks`, `getBodyStandingWith` and `getBodyRemarkFor`, all render-safe.
- Marks (`getVisibleMarks`): a second head, extra arms, wings, extra legs, lantern eyes and chrome outside the skin always show; horns, carapace, glowing skin, a tail and gills show unless a faction disguise is worn (`CLOTH_HIDES`).
- Standing (`getBodyStanding`): Chrome Templars -30 per visible mutation (floor -90), +40 for True Kin, +20 for chrome; machines +20 for chrome. Counted in trade terms, the Fourth Name seller's gate and the arts' standing gates, never in `buildEffectiveFactionRep`, so nobody attacks on sight for it. A heavily mutated pilgrim reaches the Exarch's Rustless Hand by hiding what cloth hides or by earning the standing.
- Remarks: a Templar speaks to mutation or kinship, and about two townsfolk in three flinch at a second head, extra arms, wings or extra legs; one line on the talk card, by hash.
- No talk-card row was added. A telepath (beguiling, domination, sunder mind, clairvoyance or mental mirror) trades `MIND_TRADE_NUDGE` better, inside the usual clamps, said in the Trade line and the trade window's terms; while Act II asks for the Name, the advice slot becomes a Will contest for it (`performPullFourthName`, once per mind; failure provokes them and costs `FOURTH_NAME_PRICE.zealotRep`; path `pulled`). The first bump on someone provoked over a quarrel, unhurt, with a mind, opens a standoff card instead of a blow (`canTalkDown`, `performTalkDown`: Ego against Willpower, once; `talkDownOffered` makes later bumps strike).
- The slate: identified with Intelligence 18+, the log says how near it came; Intelligence 24, a neural coprocessor or an optical bioscanner reads it anywhere (`canReadSlateHere`, checked each turn by `decodeSlateNearby`).
- Route checks: telepath-pulls-name, int-decodes-slate. Now 234 checks.

## Qud-style quirk, batch 8: corpses and Spray-a-Brain (done)

`src/utils/tob/tobCorpses.ts` and `src/utils/tob/tobAnimate.ts` are pure; the engine keeps `dropCorpse`, `feedOnCarrion`, `performEatCorpse`, `performButcherCorpse`, `performThrowItem` and `performSprayABrain`.
- Corpses: `leavesCorpse(seed, source)` decides by hash (`getCorpseChance`: 0 for robots, oozes, undead, the woken, clones, bosses, turrets and decoys; 100 for guardians and legendaries; 50 for 8 HP or less; 70 otherwise). The item carries `corpse: CorpseInfo` (base, faction, level, HP, glyph, weapon, AV/DV, quickness, `diedTurn`); weight `maxHp/3` (2 to 40), worth nothing. Freshness is derived from `diedTurn` (`getCorpseState`: fresh to 600 turns, turning to 1800, rotten), and `rotAwayCorpses` clears ground corpses past 3600 every 50 turns. Pick-up and auto-gather take a corpse last.
- Uses: E eats raw (`getRawMeal`: heal 2 to 10 fresh, halved turning, none rotten; Toughness against DC 10/14/18 or poison; turning and rotten meat carry glotrot at 5% and 20%). B butchers at a campfire (`getButcherYield`, `BUTCHER_TURNS` 20, no hostile in sight) into jerky. T throws it as bait (`getCorpseThrowRange`: 6 less a tile per 10 lb, at least 2; a lob).
- Carrion feeders (`CARRION_FEEDERS`: Cave Rat, Cliff Vulture, Ossuary Hound, Salt Coyote, Red Stray, Rib Crawler, Snapjaw Scavenger, Brine Crab) go for meat they can see within `CARRION_SCENT` 7 that is nearer than their target, or meat at their feet even mid-fight; at the meat they eat `FEED_TURNS` 10 of their own turns, stopping only if wounded. A handless feeder sets down its pack beside the meal and takes it up again when fed, if it is still there. Marrowgrin carries the Filter-Heart in its jaws, so one coyote thrown at its feet is a way past Act II's guardian with no kill.
- Spray-a-Brain: aimed by direction (the pack's Spray, then a direction). `FEATURE_ANIMATION` and `KIND_ANIMATION` are `Record`s over every `TileFeature` and `TileKind`, so a new feature or kind fails `tsc` until it says what it wakes as or why it refuses; refusals (`getSprayRefusal`, render-safe) cost nothing and keep the canister. A woken thing is an independent `newly_sentient` actor (`buildAnimatedActor`), not a companion, with no reputation gift; its body scales with depth (`getAnimatedBody`). Rooted hedges and witchwood strike only what is adjacent and refuse beguiling, domination and the ritual; chests keep their loot as a pack (owned loot stays owned); doors walk; torches leave fire behind them (`trailFire`). A corpse rises as "Risen X" (`getRisenBody`: half HP, DV-2, slower), crumbles after 400/250/120 turns by freshness, and leaves no corpse. A town's walls, owned furniture and guarded containers are theft (warned first). The canister's text is `SPRAY_A_BRAIN_TEXT`, and old copies are retold by `retuneSavedItem`.
- Route checks: filter-heart-baited (the pilgrim throws meat at Marrowgrin and leaves with the Filter-Heart, Marrowgrin alive; on a seed where the stratum kills Marrowgrin first it says the bait was not on offer). Baited on five seeds of six tried (ROUTES-5 to 10). Now 298 checks.

## Post-audit friction (done)

The eight-batch collision audit (code plus an 8-seed honest bench) found most feared exploits already priced. What changed:
- Chrome Pyramid: the Swarm Rack salvo is telegraphed through the same `windup` as the Gilded Reaping. It locks the 3x3 round its mark (`getPyramidSalvoTiles`), fires `PYRAMID_LOCK_TURNS` (2) turns later, enough for two steps out of the middle, and a stale lock lapses. The bot's `pickTelegraphEscapeStep` takes a two-step way out for a Pyramid lock. Honest bench `bench 8`: 1 of 8 complete before (five deaths to the Pyramid at Spindle -5, L11-12), 5 of 8 after (one Pyramid death late at -6, one laser turret, the old Hematic Vault bleed).
- Fire belongs to whoever lit it: `TileCell.fireBy` names the creature (never the pilgrim's side) that lit a tile, carried by spread and by burning creatures (`TobActor.burnBy`). A burn death goes to `getFireKiller`, so a woken torch's trail pays no XP, hunt, feud aid or standing to the pilgrim. Untagged fires are the pilgrim's or nobody's, credited as before.
- Lids are loud: forcing an owned container makes `LID_NOISE` (5 steps, stopped by walls and shut doors) when someone sleeps in earshot, before the theft is judged, so a household woken in sight of it witnesses it. The warning names sleepers in earshot (`getSleepersInEarshot`, render-safe). A town has one warden, so this, not the patrol, is what burglary must read.
- The Cherub is nobody's prey but the pilgrim's: bosses and other NPCs ignore each other unless a Reaping grudge makes it personal (`areActorsHostile`), and the Cherub takes no harm from burning or acid ground. Before, a wandering Pyramid broke it unaided on one seed in six, and on another it burned itself to half HP on its own braziers with no one in the room.
- Pacifist Cherub, priced: with nobody acting, it stands untouched for 600 turns on six of six seeds. Luring the stratum into the Reaping alone leaves it at 67-150 of 195 after 3,000 turns. Woken walls kept round it, standing in reach for each wind-up: 9 to 16 canisters with three names spoken, 18 to 25 without, while the pilgrim soaks 200 to 1,200 damage. Possible, never cheap.
- Left alone on purpose: canister and disk rarity, acid (3 pours a vault door, 5 a bulkhead), bait, steam, and the Arts (570 Guild standing across 13 to 15 contracts for all five).
- Bench fixes after the audit: a severed arm takes its hand and whatever it held (`attemptDismember`), and a body with hands but none left fights with a kick, or a headbutt once the feet are gone too (`isArmless`; beasts without hands keep their own weapons). The bot takes a stair it stands on before fighting (a hound once pulled it a tile off the Rust Wells stair four times running). Honest bench `bench 8`: 7 of 8 complete; the one death is a Pyramid at -6 at L16. Dismemberment itself is unchanged: a crit, or 35% on two or more penetrations, from a weapon that can sever. One d2 Mantis Stalker took five limbs from an L6 pilgrim, so the rate is worth a look later.

## Act III, step 1: groundwork (done)

Act III ("The Aquifer's Reply") is built in six steps: this groundwork; a Weir-only slice (entry and three seals, each with a straight way and a systemic one); the Sump strata, the governor room and the Cistern-Mind; the Ratify and Shatter verdicts; the Flood world state; and last the Fugitive start with Usurp (Fugitive-only, unlocked in `tob_unlocks_v1`). What landed:
- Later deeds (`src/utils/tob/tobDeeds.ts`, pure): two favours with strings attached per Sultan, none repeated in a run, plus the water-lease. The Fourth Sultan (index 3, no tomb) signs it; the other three each keep one fragment of who it was signed with (title, the head of the name, its tail), so the Counter-Signatory is found only by cross-referencing. No single deed names them whole. They are drawn from their own stream (`hashSeed(seed + ':deeds')`) by `layerLaterDeeds`, after worldgen and on every load, so no roll of the run moves: start zones (creatures, loot, tiles, `rngState`) are byte-identical before and after, and an old save gains exactly what a fresh run of its seed has. The shrine deeds and `performRitualBuySecret` are untouched; nothing tells the later deeds yet (step 2 decides who does).
- Boss identity: `TobActor.bossId` (`BossId`: `cherub`, `cistern_mind`), set on the Sanctum's Cherub and given to old saves' bosses on load. `isCherub` gates everything that is the Cherub's own: the Reaping, phase II, the halberd charge, speaking names, the conduit, `restoreLostCherub`, the Halberd drop with victory and `cherubBroken`, and the Cherub sprite. Generic boss rules stay on `isBoss` (always hostile, no lift or domination, ignored by wildlife, ground-hazard immunity).
- Telegraphs know when they land: `windup.firesAt` (Reaping turn + 1, Swarm Rack lock turn + `PYRAMID_LOCK_TURNS`), read through `getStrikeTurn` (a missing one means turn + 1) and `getTelegraphs` (`movesLeft`). The bot's two-step escape reads `movesLeft` instead of the Pyramid's name; the Look card says how many moves are left.
- The Deep Sump: `LandmarkId` `deep_sump` with its emblem. It is never placed at worldgen. `pickDeepSumpTile` (pure, seed hash) picks low wet ground that is no town, landmark or Sultan site, not by the pilgrim and never cached at any depth; `chartDeepSump` puts it on the map copy-on-write. The overworld art key now counts landmarks, so a mid-run chart redraws. Its ground is built on first entry (plain biome ground until step 3).
- Checks: `scripts/check-tob-act3-groundwork.ts` (33). Bench `bench 8` unchanged at 7 of 8.

## Act III, step 2: the Weir slice (done)

A Weir ending now leads somewhere. Words and numbers are in `src/utils/tob/tobSump.ts` (pure); state is `state.sump` (`SumpState`, copy-on-write, every flag one-way).
- The chime: `performResolvePylon('weir')` sets `sump.chimeAt` (+`SUMP_CHIME_TURNS`, an hour); a Weir save from before this gets the same on load. When it comes due, `advanceAct3` (inside `checkQuestProgress`) charts the Deep Sump and opens the `act3` quest (giver "the chime", journal card above Act II, marker on the map). Flood and Ascend hear nothing yet.
- The collar: a 40x25 `deep_sump` set piece framed in the middle of the 64x40 ground (`SUMP_LAYOUT`). A chrome collar, two thick on the west, with the throat through it; a stone shaft room inside with the Pressure Gate and the stairs down. `joinStairsToArrival` skips the Sump, so nothing but the seals stands between arrival and shaft (checked by flood fill).
- The audit: on first arrival `placeSumpAudit` clears whatever wildlife rolled inside the collar or in the camp, then posts five Chrome Templars under `auditTruce` (at peace with the pilgrim's side whatever their standing, until provoked; one provoked provokes all), with the Lead Auditor carrying the Lease Folio and the engineer the Valve Key-Rod. They hold their posts unless something hostile comes within three, and walk back after. A Sump-Keeper (Mycelial Stalker) is shut in the collar.
- The cordon: stepping into the collar's ground in sight of an auditor at truce (fixed sight, `getNpcSpotRange` and line of sight, no dice) is refused once with a warning at no cost; the second time the step is taken and the band draws. By night, or six tiles off, nobody sees you. Clearance from the Lead Auditor's talk card (advice slot, `getClearanceOffer` render-safe, `performBuyClearance`): Templar standing 0+ with body marks counted, or Ego 22; 40 drams and 40 Water Guild standing.
- Seal 1, the Bio-Plug: bump to hack (weapon dice against 60; every blow that leaves it standing coughs spores, 2-5 and poison), or burn it (flotsam in the throat, fuel by tile rule). Open when the tile is gone or the pilgrim has been inside the collar.
- Seal 2, the Null Name: the lease-stone wants the Counter-Signatory. Three lease fragments, or two for a mind that reads ciphers (the slate's thresholds, `canReadSlateHere`), or the Lease Folio carried (lifted, or taken from the body). During Act III water-sibs tell the lease's lines first (`getNextSecretFrom`), and favours once every older secret is told; a codex of a fragment-holder read or re-read gives up its fragment. Speaking the name drains the shaft (+150 XP).
- Seal 3, the Pressure Gate: furniture, not a vault door, so it cannot be bashed. The key-rod opens it (and stays in the housing), or INT 20 and 4 bits; or go round it through the shaft room's plain stone (pickaxe, acid, anything that takes a stone wall). Standing inside the room counts.
- All three open moves the quest to its descent (+400 XP). The stairs down refuse only while the shaft is flooded.
- Checks: `scripts/check-tob-act3-weir.ts` (53): chime and old saves, the sealed layout, posts, truce, cordon by day and night, clearance, both ways through each seal, teaching and codices.

## Act III, step 3: the Sump strata and the Cistern-Mind (done)

The drained shaft goes down three strata (56x36, drawn from fixed plans in `tobSump.ts`, `getSumpPlan`, the same on every seed). Creatures there come as if `SUMP_DEPTH_OFFSET` (5) strata deeper (`getSpawnDepth`; identical everywhere else, so start zones and every other stratum are byte-identical), at `SUMP_CROWD_FACTOR` (0.6) of the usual count.
- -1, the Spillway: four leveed channels, fresh and brackish, with crossings. No Chrome Pyramid. Its feud is always fought (`SPILLWAY_FEUD`: Chrome Templars stripping Eater machines off the sluice-works), kept out of `FEUDS` so no existing seed's feuds move. Whichever side the pilgrim helped is remembered (`sump.spillwaySide`); once the other side is wiped out, the survivors stand down under `auditTruce` and take posts within three of the up-stair (`spillwayHeld`). The payoff stays on -1.
- -2, the Thermal Manifold: chrome galleries and shafts, one Pyramid at most. Heat vents breathe every `VENT_PERIOD` (8) turns, scalding the vent and its four neighbours (+`VENT_HEAT` body heat; warned a turn before); rust vents breathe a mist (`TileCell.mistTurns`, a diamond of radius 2) that rusts gear through `rustActorGear` (Rustless Hand keeps it). Bosses keep their own heat. The Manifold Governor sits in a sealed room behind a chrome vault door (5 acid pours, like any bulkhead) whose west wall is plain stone (dig or 2 pours). Blows (weapon dice) scald the striker; acid eats it (`corrodeWithAcid`, `performPourLiquid`). At 0 of `GOVERNOR_HP` (45) it dies (+120 XP): the vents go cold, the mist and the sanctum's sluices slow. Nothing spawns in its room, which keeps a cache.
- -3, the Cistern Sanctum: an antechamber, a passage, and an oval arena ringed in chrome, with three sluice runs that cycle dry, fresh and brackish (`getSluicePhase`; water through a burning sluice douses it into steam), heat and rust vents, and pillars. Arriving moves the quest to SANCTUM. The Cistern-Mind (`bossId` `cistern_mind`, `isBoss`, robots, 400 HP, AV 14, its own sprite) waits on the far rim before the Verdict Console. Its turn (`runCisternMind`): a pressure blast on the 3x3 round its mark (range 8) and a sweep of the ring two and three tiles out, each marked `MIND_WINDUP_TURNS` (2) turns ahead through `windup` (`kind` blast or sweep), so two steps clear always save you; strikes do 46-64 and 38-52 less AV, and turn any creature caught on its side. Every `MIND_WARD_PERIOD` (14) turns its ward closes for 3 (a Force Bubble). While the Governor runs it mends `MIND_MEND` (10) at every vent pulse.
- Ways through: a straight fight (honest L16-19 bot snapshots win in 100-370 turns, the worst using 15 tonics); the Null Name, spoken by itself once the Mind is in sight (`nameSpoken`: AV halved, the ward never closes again; 75-130 turns, no tonics); the Governor (no mending: QUESTLINE-8 from 270 to 178 turns); or the console. The console needs the Null Name and INT `CONSOLE_INT` (20) or a mind that reads minds (`readsMinds`), and `CONSOLE_WORK` (16) bumps; leave it more than `CONSOLE_LAPSE` (6) turns and it times out; a strike knocks it back `CONSOLE_SETBACK` (3). Done, the Mind folds into the sluice (`mindSilenced: 'override'`, +600 XP, not a kill). Tanked by AV 27-30 snapshots: 25 turns and a third of their HP; a fresh pilgrim who tanks it dies. Dodging and coming back fits inside the lapse, so a careful pacifist pays in turns, not blood. A kill sets `mindSilenced: 'broken'`. Either moves the quest to VERDICT (+300 XP); the console then offers the verdict (step 4).
- Old saves: an `act3` quest's `targetCount` becomes `ACT3_STEP.DONE` on load. Arriving under the Sump runs `checkQuestProgress` at once.
- Checks: `scripts/check-tob-act3-sump.ts` (63). FP and start zones unchanged; bench `bench 8` unchanged at 7 of 8.

## Act III, step 4: the verdict (done, Weir branch)

Once the Cistern-Mind is silenced, bumping the Verdict Console opens the verdict (`verdictPromptOpen`; no time passes until a choice is made; Esc steps back). Words and numbers are in `tobSump.ts`; state is `sump.verdict` (and `sump.ledger`). Either verdict takes one action, gives `VERDICT_XP` (500) and closes Act III (its own 800 XP, no stray Guild reward), stills the Sump's machinery (`tickSumpHazards` stops; sluices settle), and shows the Act III card (`verdictCardClosed`).
- Ratify: sign the lease as its other party, so it needs the Null Name (`getVerdictRefusal`, render-safe). A broken Mind can still be ratified: the lease outlives its meter. The ledger goes by effective Templar standing at signing (`getVerdictLedger`, render-safe; the modal shows it first): `CHARTER_STANDING` (0) or more, the Chrome Templars hold it under charter (+100 Templars, -40 Guild); under it, the towns hold it through the Water Guild (+100 Guild, -100 Templars). The Weir's sweetening of new ground stays for good.
- Shatter the Ledger: always open once the Mind is silent. New surface ground is no longer sweetened (`applyEndingToFreshZone` skips the Weir); no Chrome Pyramid spawns in any zone generated afterwards (`pyramidCap` 0); `cherubBroken` is set; the audit leaves the collar on the next visit, even after Act III is closed (the Spillway's holders, who are not the audit, stay); Templars -100, Guild -50.
- UI: the verdict modal (dark-teal shell, [1] Ratify, [2] Shatter, [ESC]) lists each verdict's real consequences (`VERDICT_CONSEQUENCES`); the Act III card mirrors the Pylon's victory card; the journal's finished entry names the verdict.
- Flood's own Ratify (an amphibious basin) is step 5, below.
- Checks: `scripts/check-tob-act3-verdict.ts` (27). FP and start zones unchanged; contracts 8/8, routes 8/8, questline complete, bench `bench 8` unchanged at 7 of 8.

## Act III, step 5: the Flood world state (done)

A run that ended Act II by the Flood (`isFloodRun`) now has an Act III of its own. The quest, collar, name, gate, strata, Mind and console are the Weir's; the news, the tenants of the surface, the Spillway's feud and the verdict are not.
- The news: `performResolvePylon('flood')` sets `sump.chimeAt` like the Weir (and hydrate does for old Flood saves). A drowned Templar scout brings it (`FLOOD_ACT3_WORDS`). Ascend still hears nothing.
- The anathema (`declareAnathema`, once, `sump.anathema`): Kiln Zealots -150, Water Guild -300 but never through 0 (`getAnathemaGuildRep`; honest pilgrims finish Act II at 250 to 400). Below `SHUN_GUILD_REP` (50) the towns give no work and mend nothing (`isShunnedByTowns`), and say so through `getTownAdvice`. They still trade, contracts already taken still pay, and no visited wall moves. Standing or a verdict ends it.
- The intake: `dressFloodIntake` redresses the same 40x25 collar after generation (so cached zones keep it as deltas): no plug or flotsam, brine over the threshold, flood basins outside. `placeFloodBand` posts five Kiln Zealots in the drowned audit's camp (Kiln-Prior Asher has the Lease Folio, Lock-Breaker Toll the key-rod) and a brood of brine crabs: the Intake-Mother in the throat, two before it.
- Holding a place (`TobActor.holds`, `keepHeldPlace`): the brood leaves its place only for a foe within `HOLD_REACH` (3), or once hurt; the Zealots (`watch`) also for the pilgrim on sight. So the two bands do not fight until someone brings them together.
- Ways past the throat (`openFloodThroat` sets `plugOpen`): kill the Mother; pour fresh water on it (it goes to its pool); throw meat (one at a meal draws the whole brood); walk in as a dominated crab; or beguile it. Once the pilgrim is inside, the brood moves to its pools for good.
- The Spillway's feud is Salt Beasts against Carapace Insects (`FLOOD_SPILLWAY_FEUD`), also kept out of `FEUDS`.
- The verdict: Ratify is `basin` (no holder: Beasts and Insects +150 each, Zealots -100, Guild -50; fresh ground keeps flooding; the sluices settle on brine). Shatter is `ebb` (fresh ground no longer floods or grows wilder; no Pyramids or Cherub; Zealots and Guild +60, Templars -100, Insects -50). Brine drinks clean after either. Texts are read through `getVerdictOutcomeOf`.
- `unwrapActorBaseName` now unwraps any "Name (Base)", not only legendaries, so such creatures keep their base's sprite, appetite and touch.
- Tuning (three honest L16 to L18 pilgrims, AV 25 to 29): the brood takes 43 to 63 turns and at worst half the pilgrim's health; the Zealots 35 to 49 turns and a tenth.
- Checks: `scripts/check-tob-act3-flood.ts` (59). Fingerprints unchanged.

## Act III, step 6: the Fugitive and Usurp (done)

The last of the six steps. The Ontological Fugitive is an origin in the Pilgrim Architect's first step, over any build, opened for good by one Ascension on any seed (`tob_unlocks_v1`, a localStorage key of its own; not the save summary, which every save rewrites).

- The start: a bound Unindexed Shard in Floating Nearby (+1 DV, +1 Willpower, no light); Zealots -200, Eater machines -200, Guild 25, whatever the caste would add. Grudges fade toward these, not the ordinary start. Machines read the shard: no disguise or relic lifts them above -100. Under 50 Guild standing the towns trade but offer no paid work or rust repair (the Flood's rule). Errands and the main quest still work.
- Purge Patrols: about one new stratum in five (`getPurgePatrol`, a hash), one or two drones at -1 and -2, Salvage Automata deeper, already hunting. Never in a town, on the errand's stratum, in the Spire's sanctum or under the Sump. The run's RNG does not move.
- The Pylon offers only Force the Breach: it spends the parts, turns no water, pays no Guild standing, and opens Act III the same turn with an Eviction Notice.
- The Purge Cordon: four hostile Survey Drones and Ledger-Bailiff Corvane, a Chrome Templar who carries both folio and key-rod and does not draw first. Their pocket can be picked; a telepath can read the lease's other name out of them (once; failing turns them hostile). No clearance is sold. The Spillway is Templars against machines over jurisdiction.
- The verdict: Ratify is refused. Shatter is `voided` (eviction over, machines back to -125, no Pyramids or Cherub, Guild +25, Templars -100, the shard goes inert). Usurp is `usurped` (machines 250 and held there, Zealots at least 50, Templars at most -200, Guild +50 and at least 50; the shard becomes the Signatory Seal, +2 AV and +2 Ego on top of what it gave; fresh wild ground runs clear and has two sentries). Ground already walked is not rewritten.
- The build now writes `dist/index.html` with plain line endings (`plainLineEndings` in `vite.config.ts`).
- Bot: a Fugitive plays Act I to the breach (`playtest-tob-questline.ts SEED default assisted fugitive`); honest bench 7 of 8 (`bench 8 default fugitive`), the same as an ordinary pilgrim. The one death is a Chrome Pyramid at Spindle -5.
- Checks: `scripts/check-tob-act3-fugitive.ts` (84). Fingerprints unchanged.

## After Act III: the bot plays it through (done)

`scripts/playtest-tob-act3.ts` plays Acts I and II once per seed, then every Act III branch from the same moment at the Pylon: ratify, shatter, polite (lifted papers), console and governor for the Weir, both Flood verdicts, and Usurp and void for the Fugitive. After the verdict it climbs out, goes home and walks a new stratum.

- **No dead ends.** Every branch can be finished. Runs that do not finish end in a fight.
- **Hunters stood behind pillars.** A creature only ever stepped straight at its mark, so one pillar held it for good. Blocked by terrain, it now takes the short way round (up to 6 steps). Creatures still queue behind each other.
- **Dismemberment.** A Mantis Stalker took about one limb per three-turn fight. Creatures now sever the pilgrim's side on 10% of deep wounds and 35% of crits (was 35% and always), and no second limb goes for 12 turns: about one limb in six fights. The pilgrim's own axes are unchanged.
- **Chrome Pyramids.** Once down, the forcefield needs 4 turns before it can snap back, and the log says so. Since they also walk round cover now, they kill about as many honest runs as before.
- **Hiking.** Turns walked since the last crossing count toward the overworld step (never less than a quarter of it), so crossing the land on foot costs about what the map does.
- **Stairs.** Re-measured: 0 of 4,320 zones cut off, 17 joined only through a step or two of acid, never lava.
- **Words.** "The The Cistern-Mind" and "a Malkor's Chrome Cherub" are gone.

## Buildcrafting: Bearing, vows and teeth (done)

Found armour alone used to carry any class to the end. Worn AV is now limited by Bearing, each pilgrim swears one of six vows, and creatures of the deep strata and of Act II onward are harder than their kind. Unbuilt pilgrims reach the Pylon in 5 of 21 untouched honest runs, built ones in 18 of 21. Rules in `CLAUDE.md`, figures in `docs/TOB_HANDOFF.md`, guard in `scripts/check-tob-builds.ts`.

## Skills and attributes (done)

Most skills were small passive bonuses, and nothing about a body decided which it could learn. Now:

- **Actions.** 25 of 52 skills are things to do, each with a rest that Willpower shortens. A refusal says why and costs nothing.
- **Trees.** Fourteen, seven of them new. Every one has a teacher.
- **Attributes decide.** A skill needs one of its tree's attributes at 16, 19 or 22. What is already known is kept, so old saves lose nothing.
- **Dump stats.** Four points below base may be sold, a point a step. Low Toughness gives as little as 2 health a level, low Intelligence some levels with no skill point, Willpower under 16 longer rests.
- **One-stat bodies.** Short blades go in by Agility. Open Hand strikes by Willpower, and the Still Mind can be sworn on it.
- **Passives halved** where a skill gained an action, so the presets are about as strong as before.
- **Balance pass.** Pilgrims started good at everything and with one skill or none. Creation now gives 10 points (was 18), True Kin start from 17 (was 18), and every calling and caste starts with three skills of its own.

## The plan from here (matching Qud's systems, as Tob's own)

Each step's notes are in `docs/TOB_PLAN_HANDOFF.md`.

1. Skills and attributes (done, above).
2. The companion and the one good ending. Design it with the user before building anything.
3A. Creature symmetry: `bodyPlan` anatomy, species stats & `genotype`, real-slot `actorHasHands`, Bearing on `actor.isPlayer`.
3B. The body & build spikes: wearable fungus, more diseases, hunger, chargen defects, Rapid Advancement.
4. Matter, destructive chemistry & exotic cooking: mixing/staining liquids (pure `waterDrams` + sparse `mixture`), typed gases + wall erosion, burrowing, world-item cooking.
5. Mind, precognition & sandbox powers: Precognition (exact `rngState` restore), Burgeoning / Teleport Other / Metamorphosis, Glimmer Ego payoff, Merchant Domination (`ownedBy` + snap-back grudge).
6. More factions, asymmetric creatures & wildcards: fungal/burrowing factions, persistent friction-curable Stat Drain, bounded item duplicator (no storefront cloning), blank rep writs.
7. Big set pieces, including Tob's answer to the golem.

Later: distractions from the main quest (side quests, hoardable codex turn-ins, junk worth hoarding); Daily leaderboard (lowest priority). Mod support waits until the rules stop moving.
