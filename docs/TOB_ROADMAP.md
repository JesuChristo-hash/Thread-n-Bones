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

## Phase 17 — Roads, reputation and living biomes

- **Are ambushes, getting lost and war-bands meant to be this common?** No, it is too much. Chance that one step is interrupted, for an average pilgrim: salt and river 6%, grove 13%, jungle/reef/canyon/steppe 21%, mountains/ruins/marsh 32%. Four jungle steps are interrupted 61% of the time. Qud's only forced stop on its map page is getting lost (12% a step, 10% in the dunes); encounters there are an optional prompt.
  - Cut ambush odds, add a breather after each interruption, and offer "investigate or pass by" for what is not hunting you.
- **How does reputation work, is it balanced?** Not balanced. Every ordinary kill costs 25 with that faction, and at -250 its war-bands hunt you on every road. Beasts start at -150, so four rats are enough, and hardly anything wins it back. Make ordinary kills cost little or nothing, keep legendary kills, rituals, quests and crimes as the real levers, and let hatred fade.
- **Are enemies generic across biomes?** Yes. `populateStratum` picks by depth alone; only road ambushes look at the biome. Weight spawns by biome (and landmark) the way loot already is, and fill gaps in the bestiary.

## Phase 18 — Companions

- **How do allies work, can we equip them?** They come from Beguiling, Water Ritual recruiting and a few items. They follow, fight with what they carry, focus your target, and hold on `;`. They cannot be given anything: bumping one swaps places. Qud lets you hand over items, and the companion wears what is better.
  - Give/take window in the barter shell, automatic equipping of upgrades, a companion panel with health and gear.

## Phase 19 — Tinkering that does what it says

- **Do mods and reverse engineering work as intended?** Partly.
  - Sharp and Overloaded never add their promised damage. Jacked does nothing. Masterwork's wider crit and Sharp's extra point only count if it was the first mod fitted.
  - Reverse engineering logs a "blueprint" nothing ever reads, so you lose the item for bits and XP.
  - Tiered bits (A/B/C/D) are collected and shown but never spent.
  - Fix every mod in any slot, for missiles too; make blueprints craftable; make tiers matter or remove them.

## Phase 20 — Quests with a spine

- **How are quests given and tracked, is there a main quest, what should players start with?** New pilgrims start with one errand in their home village plus two standing pilgrimages; merchants hand out contracts from a button; all are tracked in the journal. There is no main quest, although the game has an ending to aim at.
  - Contracts come in two kinds only and pay out on the spot. Bug: the shrine contract counts shrines visited against a goal taken from lore known, so it can ask for far more than it says.
  - Add a main quest in original Tob lore, more contract kinds with a return to the giver, and journal markers on the map.

## Phase 21 — Items and early strategies

- **Item count against Qud, can we add more?** Tob has 213 item templates (34 melee weapons, 14 missile, 61 armour, 51 consumables, 37 relics). Qud's wiki gives no reliable total; it is certainly larger. Fill the thin shelves first: missile weapons, gloves, boots, early armour, and at most one new mechanic per family.
- **Early strategies to recreate** (from the Qud wiki's early-game checklist): reach 6 AV first; get a firearm and save its slugs for armoured foes; stock healing; carry a light; look before you fight and walk away from the worst; break line of sight to escape; carry a way home; cross deserts by day along the edges. Check each is affordable within the first hour in Tob, then teach them through shops, villagers and tips.

Order: 16 changes combat fairness and 17 changes difficulty, so both come before adding companions, mods and items that would need rebalancing.
