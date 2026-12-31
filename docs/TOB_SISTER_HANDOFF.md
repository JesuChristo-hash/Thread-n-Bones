# Caverns of Tob: handoff for a reader without the files

You are a Claude in a chat window. You cannot open this repository, run anything or see the game. The owner pastes what you ask for and carries your answers to Claude Code, which has the files, applies patches, runs the checks and commits. Your job is to take the reading, thinking and drafting off that session, whose usage is the thing being saved.

**Tasks A to E below are done** (2026-12-31); the rest still explains how to work. Current numbers are in `docs/TOB_HANDOFF.md`.

Measured on 2026-12-30 at `e01c297`. If the owner's copy is newer, trust what they paste over this file.

## 1. The game in one minute

A browser roguelike (React, TypeScript, Vite, canvas), one mode inside a larger game suite. It matches the *systems* of Caves of Qud (limbs, AV/DV/PV, water as money, faction rituals, seeded Sultan history, mutations and implants, tinkering), with all words, lore and creatures original to Tob. Never copy Qud's text or sprites, and do not fetch its wiki: its robots.txt turns AI tools away.

- **Act I:** kill the Chrome Cherub. **Act II:** two guarded parts, the Fourth Name, then the Pylon. **Act III:** the Deep Sump, the Cistern-Mind and a verdict, by the Weir, the Flood or the Fugitive's road.
- All three acts, companions, Tally-00's arc, the Golem, side quests, contracts, vows and exotic cooking are built. Of the old plan only the Daily leaderboard and mod support remain, both parked.
- **State today:** `npm run tob:gate` passes 44 of 44. A small bench (7 presets, 2 seeds) finished with no stuck runs.

What the owner wants: depth, and a game that is not easy. Engine work with no control, no words on screen or no source in a normal run does not count as done.

## 2. How we work

1. **Ask for code by symbol, never by line number.** Lines shift; names do not.
2. **Batch your requests.** Put everything you need next in one code block. Each round trip costs the owner a copy and a paste.
3. **Say "not seen" when you have not seen it.** Do not guess a signature, a field or a constant. Ask.
4. **Ask for a whole file only if it is under about 400 lines** (sizes in section 4). Otherwise use the helpers.
5. **You cannot verify anything.** Never write "tested" or "this passes". Say which command would prove it.
6. **One task per reply**, finished, in the format of section 7.

### Commands you can give the owner

They run in bash at the repository root. Have the owner paste this block once per terminal window; it only reads files:

```bash
T="src/utils/tob src/utils/tobEngine.ts src/components/tob src/components/CavernsOfTobScreen.tsx src/components/Tob*.tsx scripts"
where() { grep -rnE "(function|const|let|class|interface|type) $1\b" $T --include=*.ts --include=*.tsx; }
uses()  { grep -rnwF "$1" $T --include=*.ts --include=*.tsx | cut -c1-220; }
show()  { for f in $(grep -rlE "^(export )?(default )?(async )?(function\*?|const|let|class|interface|type) $1\b" $T --include=*.ts --include=*.tsx); do echo "=== $f"; awk -v n="$1" '!p && $0 ~ "^(export )?(default )?(async )?(function[*]?|const|let|class|interface|type) " n "([^A-Za-z0-9_]|$)" {p=1; one=($0 ~ /;[ \t\r]*$/)} p{printf "%d\t%s\n", NR, $0} p && (one || /^[])}]+( as const)?;?[ \t\r]*$/) {exit}' "$f"; done; }
```

| You want | Give the owner |
| --- | --- |
| A whole top-level function, table or type | `show payForSalvo` |
| Where something is declared | `where payForSalvo` |
| Everyone who uses it | `uses payForSalvo` |
| The comment above it, or its surroundings | `grep -n -B12 -A5 "function payForSalvo" src/utils/tob/engine/bosses.ts` |
| A list of what a file exports | `grep -nE "^export" src/utils/tob/engine/bosses.ts` |
| A line range | `sed -n '40,110p' src/utils/tob/engine/bosses.ts` |
| A whole small file | `cat src/utils/tob/tobTeeth.ts` |
| One section of a document | `awk '/^## /{p=0} /^## Bot repairs/{p=1} p' docs/TOB_HANDOFF.md` |

`show` prints line numbers and a tab before each line. They are not part of the code: leave them out of patches. It finds top-level names only; for a method of the bot use `grep -n -A40 "^  throwGrenade(" scripts/tob-pilgrim-bot.ts`.

## 3. Where things live

- **`src/utils/tobEngine.ts`**: the one door. UI, scripts and bots import the engine from here only. A new public name needs a line in it.
- **`src/utils/tob/engine/`**: rules that change the game state, 31,556 lines in files by subject. `README.md` there says what each holds.
- **`src/utils/tob/tob*.ts`**: pure words, numbers and tables. New constants and text go here, not in the engine.
- **`src/components/CavernsOfTobScreen.tsx`**: UI state and keys. **`src/components/tob/`**: the windows, which hold no state.
- **`scripts/check-tob-*.ts`**: the checks. **`scripts/playtest-tob-*.ts`** and `tob-pilgrim-bot.ts`: bots that play the real game.

An action is a function `(state, ...) => state` that clones first with `cloneForMutation`. Time passes only through `advanceScheduler`.

## 4. Sizes, so you know what to ask for

| Lines | Files |
| --- | --- |
| Never whole | `CavernsOfTobScreen.tsx` 3,428; `tobLocalTiles.ts` 3,066; `tobActorSprites.ts` 2,851; `scripts/tob-pilgrim-bot.ts` 2,344; `tobCatalog.ts` 1,418; `TobInventoryTab.tsx` 1,395 |
| By symbol | engine: `stats` 1,284; `travel` 1,231; `combat` 1,215; `sump` 1,148; `itemTemplates` 1,146; `itemUse` 1,099; `model` 1,086; `liquids` 975; `powers` 927; `population` 926; `quests` 839; `saves` 765; `creatures` 667; `skills` 595 |
| Whole if you must | engine: `bosses` 392; `missiles` 371; `scheduler` 357; `tactics` 351; `golem` 321; `merchants` 314; `cooking` 282 |
| Whole, cheap | `tobGuardians` 89; `tobTeeth` 26; `tobVows` 108; `tobRecipes` 130; `tobFoulAir` 85; `tobMind` 107; engine `vows` 82; `recipes` 131; `endings` 128; `held` 56 |

## 5. Rules a patch must not break

The full rules are in `CLAUDE.md`. These catch most mistakes; before touching a system, ask for its own entry with `grep -n "<symbol>" CLAUDE.md`.

- **Dice:** only `nextRand`, `randInt`, `pickOne` on the state. Never `Math.random()`. An extra roll during world generation moves every later roll on existing seeds, so new placements are drawn by hash.
- **Render-safe readers:** anything the UI calls on every render (`get...Refusal`, `get...Offer`, `can...`) touches neither the RNG nor `nextId`.
- **Refusals** cost no time and change nothing but the log.
- **Deaths** go through `handleEnemyDeath`, `clearBlastDead` or, for the pilgrim, `killPlayer`. New damage from a blow, shot or strike passes `soakWard` before it touches `hp`.
- **Bosses:** ask `isCherub` for the Cherub's own rules. `isBoss` is only the generic ones.
- **Telegraphs** set `windup.firesAt` and must show up in `getTelegraphedTiles`, or companions stand in them.
- **`ITEM_TEMPLATES`:** a new entry shifts every loot roll. A new item field must also be added to `TobItem`, `ItemTemplate` and `createItemFromTemplate`.
- **Saves:** new state is optional or filled in by `hydrateTobPayload`. Old saves must load.
- **Words match rules:** text quotes the constant, never its own copy of the number.
- **Files** are UTF-8 with LF endings. An engine file may not pass 1,600 lines.

For anything a player meets, answer all eight: where a normal run gives it, which rule reads it, which key or card reaches it, whether the words match, how it ends, whether saves hold, whether a bot uses it, and what is still unseen.

## 6. The work, in the order it saves most

### Task A. Put the rulebook on a diet

**Why first:** `CLAUDE.md` is 92 KB and is loaded into every Claude Code session, whatever the task. About 54 KB of it is the Tob section. This is a standing cost, and cutting it is all reading and judgment.

**Ask for:** the Tob section, in three pastes if need be:

```bash
sed -n '/^## Architecture & Key Files/,/^## Codebase Conventions/p' CLAUDE.md
```

**Deliver:**
1. A Tob section for `CLAUDE.md` of at most 8 KB: the file map, the rules that hold for every Tob change, and one line that says to read `docs/TOB_RULES.md` before touching Tob, by the heading of the system in hand.
2. `docs/TOB_RULES.md`: everything else, under one heading per system, so one entry can be read by itself.
3. A list of every rule you dropped or merged, each with its reason.

**Do not** soften a "never" or "only through", drop a symbol name, or settle a contradiction by guessing: list it. Many of those lines are the scar of a real bug. The owner decides before it goes in.

### Task B. One Tob handoff instead of twenty

`docs/TOB_HANDOFF.md` is another 92 KB: a pile of past handoffs, three of them headed "(latest)". A fresh session is told to read it. Ask for its headings first, then section by section:

```bash
grep -n "^## " docs/TOB_HANDOFF.md
```

**Deliver** a current-state document of at most 12 KB (state, how to run checks and benches, invariants not already in `CLAUDE.md`, open problems, numbers to beat), and say which old sections go to an archive file unchanged.

Contradictions already found; expect more:

| The documents say | In fact |
| --- | --- |
| "There is no Oakhaven" (Invariants, Lore) | Oakhaven Cistern is a starting town in the code |
| `deliver-opened` fails in the contract routes; elsewhere, all eight pass | It passed today on `CONTRACTS-8` |
| The bot never retreats and never uses EMP | Later sections and the code have `retreat()` and `throwGrenade()`, which picks EMP against machines |
| `TOB_PLAN_HANDOFF.md`: side quests, codex turn-ins and hoardable junk are still parked | All three are built |
| `sump-gently` ends `DIED`; elsewhere it completes | Not re-run. Ask Claude Code |

### Task C. The Chrome Pyramid is the whole difficulty curve

**Targets:** the expert bot wins 80-90%, the careless one about half, the newcomer seldom.

| | Expert | Careless | Newcomer |
| --- | --- | --- | --- |
| Documented, 56 runs each | 93% | 66% | 4% |
| Today, 14 runs each (rough) | 13/14 | 9/14 | not run |

Five of today's six deaths were a Pyramid's, all at stratum -5 or -6. In the documented bench it killed 15 of the 23 expert and careless players who died. So the average is a little soft while one creature does nearly all the killing: raising its numbers would hit the targets and make the game worse.

**The question:** what makes careless play cost more across Acts I to III without making the Pyramid deadlier and without touching the surface or stratum -1?

**Ask for:**

```bash
cat src/utils/tob/tobTeeth.ts src/utils/tob/tobGuardians.ts
sed -n '40,110p' src/utils/tob/engine/bosses.ts
show getActorAV
uses getTeethBonus
awk '/^## /{p=0} /^## (Not a walk|Guardians, Parley)/{p=1} p' docs/TOB_HANDOFF.md
```

**Already tried and dropped:** 3 teeth a stratum with full damage (expert fell to 7/15); three quarters of teeth as damage (Marrowgrin killed 3 Consuls in 3); four extra teeth on Marrowgrin (killed 15 Consuls in 24). Thin builds suffer first: Consul won 8/12 and Hydrarch 7/12.

**Deliver** at most three proposals, ranked, each with the constant or rule to change, old and new value, who it hurts, and what result would prove it wrong. Claude Code measures with:

```bash
npx tsx scripts/playtest-tob-bench.ts smoke --group=presets --seeds=8 --skill=expert,careless,newcomer
```

### Task D. Why does the heist always end in the warden's hands?

The `heist` odd route (dominate a trader, rob them, come home) ended today on both seeds tried, `ODD-1` and `ODD-2`, with "Slain by Warden Ysolde Sluicekeeper in Oakhaven Cistern". Not known: whether that is a fair price for the crime, a bot that will not run, or a town that leaves no way out. The last would break the rule that everything has a way out.

**Ask for:**

```bash
grep -n -A75 "^  heist: () => {" scripts/playtest-tob-oddroutes.ts
show snapBackFromDomination
show getTownGrudgeDays
show canTalkDown
grep -nE "^export" src/utils/tob/engine/crime.ts src/utils/tob/tobCrime.ts
```

**Deliver** the chain of events from robbery to death as the code has it, which of the three it is, and the smallest fix if one is due.

### Task E. Small and certain

One reply, all as patches:

- **Unused names** the compiler reports: `rollExplodingD10Minus2` (`engine/combat.ts`), the `SkillId` import (`engine/newGame.ts`), `fitsCount` (`TobInventoryTab.tsx`), and `workOpen`, `workOffer`, `advice`, `handsFull` (`TobTradeWindow.tsx`).
- **Unused helpers:** nine lines in `scripts/tob-wiring-known.txt` say "an old helper with nothing left that needs it". Ask for `uses` on each before proposing to delete it, and take its line out of that file in the same patch.
- **`Math.random` as a default:** four functions in `engine/stats.ts` (`resolveMentalContest`, `rollWillpowerSave`, `rollToughnessSave`, `rollStrengthKnockbackResist`) fall back to it. Every caller passes a generator and no script calls them, so it does no harm today, but a caller that forgets would break seeded runs without a word. Make the argument required.
- **Daily seed:** `getDailyTobSeed` reads the player's local date, while the mode promises "one shared seeded world for today". Players in different time zones get different worlds for part of the day. UTC fixes it but moves the hour of the change, so put that to the owner in one line.

### Not to start without the owner's word

The Daily leaderboard, mod support, new factions or creatures, a larger world map, sprite redraws, and anything that rewrites `tob-invariance-baseline.txt` or adds a line to `tob-wiring-known.txt`.

## 7. How to hand work back

Claude Code should be able to apply your answer without thinking it through again.

````
TASK: E, unused names
STATUS: finished | needs <what>
SEEN: the symbols and files you actually read
NOT SEEN: what you assumed

PATCH 1: src/utils/tob/engine/example.ts
FIND (copied exactly, occurs once):
```ts
...
```
REPLACE:
```ts
...
```
WHY: one line

CHECKS TO RUN: npm run tob:gate, plus any other
RISKS: what could break, or "none known"
OWNER DECIDES: questions only the owner can answer, or "nothing"
````

- FIND must be exact and unique: enough lines to be the only match, no line numbers, no "...".
- A new file is given whole. A rewrite of a large function is given as the whole function.
- For analysis, put the conclusion first, then the evidence by symbol name.

Claude Code then applies it, runs `npm run tob:gate`, benches if balance moved, and commits source apart from `dist/`. Only the owner decides on a deploy.

## 8. The owner

Tone: dry, familiar, brief, no flattery. Do not end on offers or "would you like me to". Say plainly what is unfinished, and say it first.
