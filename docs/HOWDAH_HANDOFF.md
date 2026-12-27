# Howdah handoff

One playable, pausable FTL-style fight between two living beasts. Live at `?howdah`. Placeholder art, no map.

## Rules of the code
- `howdahDefs.ts`: every word and number. Screen text quotes these constants; never type a number into a sentence.
- `howdahEngine.ts`: the rules. Pure, seeded (`rand(s)`, never `Math.random`), no DOM. `stepFight` changes the state in place, 20 steps a second. Both beasts run the same code; the foe's orders come from `commandCrew` and `thinkFor`.
- Functions named `get...` are read on every draw: they must not change state or roll.
- An order that is refused returns the reason as text, or `''` when it worked, and costs nothing.
- `howdahDraw.ts` only reads the fight. Rooms are placed by `getRoomRect`; the clickable buttons in `HowdahScreen.tsx` use it too.
- Drawing must stay cheap: no canvas filters or shadows, and motion stops when `pic.still` is set.
- A new organ needs a row in `OrganId`, `ORGANS` and a beast's `rooms`; a new weapon in `WeaponId` and `WEAPONS`. Weapon slots are three (Q, W, E) on the screen.

## Balance
Bots must stay in their bands (`AIM` in `check-howdah.ts`): asleep 0-16%, newcomer 3-30%, careless 35-65%, expert 78-96%. Now 10, 6, 47, 88.
Whoever loses their gut first tends to collapse, so the strongest levers are the foe's `gut`, `scab` and `heart` parts and `MEND_TIME`. More blood barely changes a fight.

## Next, if the fight is fun (not agreed yet)
1. Grafting: after a win, choose one organ for your beast, then a second, harder foe. `createFight(seed, you, foe)` already takes any two `BeastDef`s, so a graft can be a pure function `BeastDef -> BeastDef` with no engine change. Carry blood and living crew over.
2. More foes: a foe is only a `BeastDef`. The screen now assumes `FOE` is 6 cells wide and 3 high (`LEFT` in `howdahDraw.ts`).
3. A map and events, last.
