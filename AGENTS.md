# AGENTS.md

`CLAUDE.md` in this folder holds the project rules for every agent, not only Claude. This file only points to it: put new rules there, never here.

Before any work:

1. Run `git pull`, then `git status -sb`. If there are uncommitted changes you did not make, another agent may be mid-task: ask the user before editing.
2. Read `CLAUDE.md` in full and follow it, above all the Git workflow, the Verification Gate and the Codebase Conventions.
3. For Caverns of Tob, read `docs/TOB_HANDOFF.md` for where the work stands, and work through "Definition of Done" in `CLAUDE.md` before calling anything finished. `npm run tob:gate` must pass.

Do not run `deploy.sh` unless the user says so, and never with `SKIP_TOB_GATE`.

Before handing over, follow "Multi-Agent Handoff Discipline" in `CLAUDE.md`, and update `docs/TOB_HANDOFF.md` if you worked on Caverns of Tob.
