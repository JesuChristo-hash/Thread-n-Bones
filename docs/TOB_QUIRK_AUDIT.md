# Caverns of Tob: quirk audit (Phase 2)

Qud's strangeness is not a list of jokes. It comes from verbs that work on everything their rules
plausibly reach, so players find solutions nobody wrote. This audit lists Tob's verbs against the
systems they could touch, says which pairs already talk and which are silent, and orders the silent
ones into batches. A pair counts as talking only when the engine does it, not when the prose implies it.

Status: **talks** (works, checked) · **partial** (works in one direction or one case) · **silent** (nothing happens).

## Verbs against systems

| Verb | Talks to | Partial | Silent |
|---|---|---|---|
| Fight / kill | standing (`getKillRepCost`), crime witnesses, hunt contracts, companion credit, packs spill, rust touch | kills leave blood, nothing else | **corpses**: no body to butcher, cook, eat, sell or leave as a warning |
| Beguile | companions, follower cap, hunt contracts (spared), carried recoveries | thralls keep their old faction (`beguiled.fromFaction`) only for release | thrall's kin do not notice you took one of theirs |
| Dominate | body swap, tether, XP, crime as the host | **batch 1:** the host's own kind take you for one of theirs | talking or trading as a dominated townsperson; reading the host's memories (where it has been) |
| Water ritual | standing, secrets, skills, recruitment, Fourth Name, oathbreaking | every faction has a protocol (`FACTION_RITUAL_PROTOCOLS`) | water offered to a thirsty beast; water as an insult (splashed on someone) |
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
3. **Corpses.** A kill can leave a corpse item by creature (weight, value, decay by turn). Butcher at a campfire for meat that cooking already understands; eat it raw for a faction-flavoured risk (oozes acid, insects poison, a small Glimmer chance from the strange ones); carrion feeders go for corpses before you; Zealots and the undead react to a corpse carried into town.
4. **Water as a social verb.** Offer a dram to a thirsty, non-hostile beast to calm it (a cheaper, slower cousin of beguiling); fresh water splashed on a townsperson is an insult (assault-lite, no damage); a burning neighbour can be doused.
5. **Speaking through a host.** A dominated townsperson can talk and trade with their own people at their faction's standing, and a dominated merchant opens their own stall.

One batch per pass, each with a check script and, where a route matters, a playtest route.
