# Caverns of Tob: quirk audit (Phase 2)

Qud's strangeness is not a list of jokes. It comes from verbs that work on everything their rules
plausibly reach, so players find solutions nobody wrote. This audit lists Tob's verbs against the
systems they could touch, says which pairs already talk and which are silent, and orders the silent
ones into batches. A pair counts as talking only when the engine does it, not when the prose implies it.

Status: **talks** (works, checked) · **partial** (works in one direction or one case) · **silent** (nothing happens).

## Verbs against systems

| Verb | Talks to | Partial | Silent |
|---|---|---|---|
| Fight / kill | standing (`getKillRepCost`), **batch 3:** feuds pay the side you helped, crime witnesses, hunt contracts, companion credit, packs spill, rust touch | kills leave blood, nothing else | **corpses**: no body to butcher, cook, eat, sell or leave as a warning |
| Beguile | companions, follower cap, hunt contracts (spared), carried recoveries | thralls keep their old faction (`beguiled.fromFaction`) only for release | thrall's kin do not notice you took one of theirs |
| Dominate | body swap, tether, XP, crime as the host | **batch 1:** the host's own kind take you for one of theirs | talking or trading as a dominated townsperson; reading the host's memories (where it has been) |
| Water ritual | standing, secrets, **batch 4:** skills and schematics by who teaches them, recruitment, Fourth Name, oathbreaking | every faction has a protocol (`FACTION_RITUAL_PROTOCOLS`) | water offered to a thirsty beast; water as an insult (splashed on someone) |
| Splash / pour liquids | fire, lava, ice, conduction, acid rust, pools | oil burns, but only on the ground | oil on a creature then fire; fresh water to put out a burning creature next to you |
| Fire | oil, **batch 2:** undergrowth, wood, doors, chests, burning creatures; a fire's kills count for hunts | | arson in town is not a crime yet; smoke does not block sight |
| Dig | walls, vaults, cracked walls, salt, shortcuts past guardians | | digging under a town's cistern floods it; collapsing a tunnel on a pursuer |
| Open (containers, parcels) | theft at opening, contracts | parcels only | trapped chests; a container that is a creature |
| Read | shrines, codices, slates, secrets, rubbings contracts | | a codex read aloud to a companion or a Zealot |
| Trade | standing terms, restock, stall recoveries, fences | | selling a creature's corpse or part; buying a beast from a herder |
| Companions | gear, ammo, hold, mark, **batch 1:** stand down, spare runaways | | ordering one to fetch, guard a door or carry a parcel alone |
| Mutations | combat, Clairvoyance sounds contracts | Clairvoyance only | Brine Gills to cross a flooded tunnel as a route; Lantern Eyes or Dowsing to find a contract's lost thing |

## Batches

1. **Companions and hosts (done).** Companions follow, hold or stand down (`;` cycles, `getCompanionOrder`); standing down they strike only the marked foe. They leave a runaway hunt's quarry alone unless it is marked. A dominated host's own kind take the pilgrim for one of theirs until one is wronged (`isKinOfHost` in `areActorsHostile`), and make way when bumped. Bosses and guardians are never fooled.
2. **Fire that travels (done).** `src/utils/tob/tobFire.ts`. Jungle and grove surfaces carry dry undergrowth on three ground tiles in four (bare ground variant 0 does not); wood (doors, furniture, chests, packs, hedges, fences, crops, witchwood) burns anywhere. A burning tile lights its neighbours when down to `FIRE_SPREAD_AT` turns, so a front moves about a tile every two turns, no RNG. Wet, frozen, paved and scorched ground never catch. Burned out, wood and undergrowth leave scorched ground; a door leaves a doorway that cannot be shut; a chest keeps only what is fireproof (metal, stone, glass, bone, quest goods). A burning creature lights the undergrowth it stands on. A fire kills with no killer, so a quarry it kills counts as the pilgrim's: burning a den finishes a hunt.
3. **Feuds (done).** `src/utils/tob/tobFeuds.ts` (pure, hash-chosen, no RNG). About one stratum in five holds two rival sapient bands (`FEUDS`: only pairs already at war in the pairwise table) set six to eight tiles apart in sight of each other, at least 14 from the arrival. They hold a standoff, ignored by the wild, until the pilgrim comes within `FEUD_WAKE_RANGE` or the pilgrim's side draws blood, so a feud is met in progress (7 to 26 turns once it breaks). Killing a member of one band while the other still stands earns `FEUD_AID_REP` with the other, up to `FEUD_AID_CAP` per feud (`state.feudAid`).
4. **Water-ritual teaching (done).** `src/utils/tob/tobTeaching.ts` (pure, hash-only). A water-sib teaches what their kind knows (`FACTION_CURRICULA`: skill trees plus a taste in schematics; creatures teach no schematics) and townsfolk add their trade (arms, armour, tinker, apothecary and the like). Masters (elders, legendaries, water-priests, tinkers) teach a tree's third tier and the finest schematics; others stop short. Each teacher knows two schematics (a master three), stable per seed and person. Lessons cost standing (`getSkillLessonPrice` 60/100/140 by skill cost, `getSchematicLessonPrice` 40 to 100 by tier), so standing earned in feuds, lore and contracts becomes a build. On the talk card: The ritual's gifts, then Be taught. **Arts** (`src/utils/tob/tobArts.ts`): five powerful skills no skill point buys, each known to one master in one town (Elder Mehmed: The Dry Fast; the Spindle Exarch: Rustless Hand; Caravan-Master Halim: Salt-Road Stride; Physicker Lin-4: Stanching Hands; the frontier elder: Brine Ward). A master asks for water, then standing (Guild +200 to +300, the Exarch also Chrome Templars 0+), then sets a trial (a `trial` quest counting deeds from its baseline: work for their town, parcels delivered, water-bonds, standing won in feuds), and teaches for a price in standing once the pilgrim reports back. The water-as-social-verb ideas moved to batch 5, being liquid-verb collisions.
5. **Verb collisions (done).** `src/utils/tob/tobCollisions.ts`. Tob has no locks, so acid became a second key for doors, walls and vault doors, and it melts stores. Water on fire makes steam that blocks sight. A dram calms a beast; water thrown in a person's face is an insult. A host's crimes stay with the host, and the host's own kind trade with it. Stolen goods carry `stolenFrom`: their owners will not buy them back, each town's fence will, and burning or melting a guarded store no longer launders its contents. Digging or melting into a sealed room is a clean way in (checked by walking through an acid-opened vault).
6. **Pickpocketing.** A lift from a pocket, judged like theft at opening, pairing with the fences of the contracts pass.
7. **Corpses.** A kill can leave a corpse item by creature (weight, value, decay by turn). Butcher at a campfire for meat that cooking already understands; eat it raw for a faction-flavoured risk; carrion feeders go for corpses.

**Left alone on purpose:** arbitrary liquid mixing (fresh and brackish water with rust and acid already carry the survival tension) and Qud-style trigger cooking (a second combat engine on top of the first).

One batch per pass, each with a check script and, where a route matters, a playtest route.
