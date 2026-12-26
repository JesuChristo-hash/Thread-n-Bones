/**
 * Unified Balance Matrix & Ablation Bench for Caverns of Tob (NOT hooked into npm run tob:gate).
 *
 * Two speed tiers:
 *   smoke  - 4 seeds x 12 starting roles (48 honest runs, fast routine check)
 *   full   - 24 seeds across all 12 roles + 6 presets + 6 untested defects + Fugitive
 *
 * Usage:
 *   npx tsx scripts/playtest-tob-bench.ts smoke
 *   npx tsx scripts/playtest-tob-bench.ts smoke --seeds=2 --group=defects
 *   npx tsx scripts/playtest-tob-bench.ts smoke --seeds=2 --group=fugitive --act3
 *   npx tsx scripts/playtest-tob-bench.ts smoke --seeds=2 --group=presets --ablation
 *   npx tsx scripts/playtest-tob-bench.ts full --act3 --ablation --json=bench.json
 *
 * Flags:
 *   --seeds=N          override seed count per build
 *   --from=N           starting seed index (default 1)
 *   --group=NAME       roles | presets | defects | fugitive | all
 *   --build=ID[,ID]    only these builds, whatever their group
 *   --lanes=N          runs at once (default 10, at most two fewer than the machine's cores)
 *   --act3             extend completed runs through Act III verdict branches; a run then counts as complete
 *                      only if every branch does
 *   --ablation         compare baseline vs PILGRIM_BUILD=0 and PILGRIM_WITHOUT=*
 *   --skill=WHO[,WHO]  who plays: expert (default), careless (heeds half its warnings: telegraphs, wounds,
 *                      foresight) or newcomer (careless, and builds nothing, uses no powers, skill actions,
 *                      kitchen or vaults). How hard the game is lies between them, not in the expert alone.
 *   --mode=MODE        roleplay | wander | classic | daily (default roleplay)
 *   --reload-every=N   enable PILGRIM_RELOAD_EVERY fuzzing inside worker runs
 *   --json=FILE        write raw JSON results to FILE
 */
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as E from "../src/utils/tobEngine";
import { Pilgrim, PilgrimDied, PilgrimStuck, type BossFight } from "./tob-pilgrim-bot";
import { runMainline, runToPylon } from "./playtest-tob-questline";
import { ROUTES, runAct3 } from "./playtest-tob-act3";

type Group = "roles" | "presets" | "defects" | "fugitive";

interface BuildSpec {
  id: string;
  group: Group;
  build: E.CharacterBuildConfig;
  fugitive?: boolean;
  /** Forces a specific vow via PILGRIM_VOW inside the worker. */
  forceVow?: string;
  /** Default Act III route names to test if --act3 is passed. */
  act3Routes?: string[];
}

interface JobSpec {
  buildId: string;
  seed: string;
  mode: E.PlayMode;
  act3: boolean;
  arm: string;
  reloadEvery: number;
}

interface JobResult {
  buildId: string;
  group: Group;
  seed: string;
  arm: string;
  vow: string;
  outcome: "complete" | "DIED" | "STUCK" | "ERROR";
  cause: string;
  turns: number;
  level: number;
  av: number;
  dv: number;
  dramsMin: number;
  dramsPeak: number;
  thirstNearMisses: number;
  bitsPeak: number;
  act: 1 | 2 | 3;
  depth: number;
  zoneName: string;
  killer: string;
  bossFights: BossFight[];
  /** Tonics drunk, shots fired, dishes cooked, vaults opened: what an ablation arm would have taken away. */
  used: { tonics: number; shots: number; cooking: number; vaults: number };
  retreats: number;
  /** Whole health bars lost over the run, and times below a third of one: how dangerous it felt. */
  barsLost: number;
  scares: number;
  act3Results?: Record<string, string>;
}

const makeMutant = (
  calling: E.CallingId,
  offsets: Partial<E.Attributes>,
  mutations: E.MutationId[],
  extra: Partial<E.CharacterBuildConfig> = {},
): E.CharacterBuildConfig => ({
  ...E.DEFAULT_BUILD,
  calling,
  genotype: "mutant",
  morphotype: "standard",
  attrs: E.makeBaseAttrs("mutant", offsets),
  mutations,
  defects: [],
  unstableGenome: 0,
  cybernetic: null,
  startingVillage: "oakhaven",
  ...extra,
});

const makeTrueKin = (
  caste: E.CasteId,
  offsets: Partial<E.Attributes>,
  cybernetic: E.CyberneticId,
  extra: Partial<E.CharacterBuildConfig> = {},
): E.CharacterBuildConfig => ({
  ...E.DEFAULT_BUILD,
  caste,
  genotype: "truekin",
  morphotype: "standard",
  attrs: E.makeBaseAttrs("truekin", offsets),
  mutations: [],
  defects: [],
  unstableGenome: 0,
  cybernetic,
  startingVillage: "oakhaven",
  ...extra,
});

const ROSTER: BuildSpec[] = [
  // 12 starting roles
  { id: "role_marauder", group: "roles", build: makeMutant("marauder", { str: 4, agi: 1, tou: 3, int: 0, wil: 1, ego: 1 }, ["horns", "carapace", "regeneration"]) },
  { id: "role_gunslinger", group: "roles", build: makeMutant("gunslinger", { str: 0, agi: 4, tou: 2, int: 2, wil: 1, ego: 1 }, ["wings", "light_manipulation", "teleportation"]) },
  { id: "role_warden", group: "roles", build: makeMutant("warden", { str: 2, agi: 2, tou: 3, int: 1, wil: 1, ego: 1 }, ["carapace", "light_manipulation", "regeneration"]) },
  // High WIL pilgrim -> Resolve / Open Hand Vow of the Still Mind
  { id: "role_pilgrim_wil", group: "roles", build: makeMutant("pilgrim", { str: 0, agi: 0, tou: 2, int: 1, wil: 5, ego: 1 }, ["force_bubble", "regeneration", "carapace"]) },
  { id: "role_tinker", group: "roles", build: makeMutant("tinker", { str: 0, agi: 2, tou: 2, int: 4, wil: 1, ego: 1 }, ["electrical_generation", "force_bubble", "regeneration"]) },
  { id: "role_nomad_frontier", group: "roles", build: makeMutant("nomad", { str: 1, agi: 4, tou: 2, int: 1, wil: 1, ego: 1 }, ["wings", "brine_gills", "regeneration"], { startingVillage: "random_frontier" }) },
  { id: "role_apothecary", group: "roles", build: makeMutant("apothecary", { str: 0, agi: 1, tou: 2, int: 4, wil: 2, ego: 1 }, ["regeneration", "carapace", "spore_bellows"]) },
  { id: "role_praetorian", group: "roles", build: makeTrueKin("praetorian", { str: 4, agi: 2, tou: 3, int: 0, wil: 1, ego: 0 }, "carbide_hand_bones") },
  { id: "role_artifex", group: "roles", build: makeTrueKin("artifex", { str: 0, agi: 3, tou: 2, int: 4, wil: 0, ego: 1 }, "optical_bioscanner", { startingVillage: "spindle_bazaar" }) },
  // High AGI melee True Kin -> Vow of Wind
  { id: "role_syzygyrior_wind", group: "roles", forceVow: "wind", build: makeTrueKin("syzygyrior", { str: 2, agi: 5, tou: 2, int: 0, wil: 0, ego: 0 }, "spring_tendons") },
  { id: "role_consul", group: "roles", build: makeTrueKin("consul", { str: 0, agi: 1, tou: 2, int: 1, wil: 2, ego: 4 }, "cranial_faraday_lattice") },
  { id: "role_hydrarch", group: "roles", build: makeTrueKin("hydrarch", { str: 1, agi: 1, tou: 3, int: 1, wil: 4, ego: 0 }, "biodynamic_power_plant") },

  // 7 classic presets
  { id: "default", group: "presets", build: E.DEFAULT_BUILD },
  ...E.CHARACTER_PRESETS.map((p): BuildSpec => ({ id: p.id, group: "presets", build: p.build })),

  // 6 untested defects
  { id: "defect_sun_blind", group: "defects", build: makeMutant("warden", { str: 2, agi: 2, tou: 3, int: 1, wil: 1, ego: 1 }, ["carapace", "light_manipulation", "regeneration"], { defects: ["sun_blind"] }) },
  { id: "defect_palsied_hands", group: "defects", build: makeMutant("gunslinger", { str: 0, agi: 4, tou: 2, int: 2, wil: 1, ego: 1 }, ["wings", "light_manipulation", "teleportation"], { defects: ["palsied_hands"] }) },
  { id: "defect_thin_blood", group: "defects", build: makeMutant("marauder", { str: 4, agi: 1, tou: 3, int: 0, wil: 1, ego: 1 }, ["horns", "carapace", "regeneration"], { defects: ["thin_blood"] }) },
  { id: "defect_tonic_allergy", group: "defects", build: makeMutant("warden", { str: 2, agi: 2, tou: 3, int: 1, wil: 1, ego: 1 }, ["carapace", "light_manipulation", "regeneration"], { defects: ["tonic_allergy"] }) },
  { id: "defect_socially_repugnant", group: "defects", build: makeMutant("pilgrim", { str: 0, agi: 0, tou: 2, int: 1, wil: 3, ego: 4 }, ["light_manipulation", "beguiling", "force_bubble"], { defects: ["socially_repugnant"] }) },
  { id: "defect_static_leak", group: "defects", build: makeMutant("tinker", { str: 0, agi: 2, tou: 2, int: 4, wil: 1, ego: 1 }, ["electrical_generation", "force_bubble", "regeneration"], { defects: ["static_leak"] }) },

  // Fugitive origin
  { id: "fugitive_warden", group: "fugitive", build: E.DEFAULT_BUILD, fugitive: true, act3Routes: ["usurp", "void"] },
];

/** Every build here must be one a player could make: a bench of impossible pilgrims measures nothing. */
function checkRoster(): void {
  for (const { id, build: b } of ROSTER) {
    const attrs = E.getChargenAttrSpent(b.genotype, b.attrs ?? E.makeBaseAttrs(b.genotype));
    if (attrs > E.CHARGEN_ATTR_POOL) throw new Error(`${id} spends ${attrs} of ${E.CHARGEN_ATTR_POOL} attribute points`);
    if (b.genotype !== "mutant") continue;
    const spend = E.getMutationSpend(b.mutations, b.unstableGenome ?? 0);
    const budget = E.getMutationBudget(b.morphotype ?? "standard", b.defects ?? []);
    if (spend > budget) throw new Error(`${id} spends ${spend} of ${budget} mutation points`);
  }
}

const ABLATION_ARMS = [
  "baseline",
  "nobuild",
  "no_gear",
  "no_points",
  "no_tonics",
  "no_shots",
  "no_cooking",
  "no_vaults",
] as const;

const USED_BY_ARM = { no_tonics: "tonics", no_shots: "shots", no_cooking: "cooking", no_vaults: "vaults" } as const;

function applyArmEnv(arm: string): void {
  delete process.env.PILGRIM_BUILD;
  delete process.env.PILGRIM_WITHOUT;
  delete process.env.PILGRIM_HEED;
  delete process.env.PILGRIM_POWERS;
  delete process.env.PILGRIM_ACTIONS;
  if (arm === "careless" || arm === "newcomer") process.env.PILGRIM_HEED = "0.5";
  if (arm === "newcomer") {
    process.env.PILGRIM_BUILD = "0";
    process.env.PILGRIM_POWERS = "0";
    process.env.PILGRIM_ACTIONS = "0";
    process.env.PILGRIM_WITHOUT = "cooking,vaults";
  }
  if (arm === "nobuild") process.env.PILGRIM_BUILD = "0";
  else if (arm.startsWith("no_")) process.env.PILGRIM_WITHOUT = arm.slice(3);
}

function runWorkerJob(job: JobSpec): JobResult {
  const spec = ROSTER.find((b) => b.id === job.buildId);
  if (!spec) throw new Error(`Unknown buildId: ${job.buildId}`);
  applyArmEnv(job.arm);
  delete process.env.PILGRIM_VOW;
  if (spec.forceVow) process.env.PILGRIM_VOW = spec.forceVow;
  const bot = new Pilgrim(
    E.createInitialTobState(job.seed, { ...spec.build, playMode: job.mode, fugitive: Boolean(spec.fugitive) }),
    { assist: false, reloadEvery: job.reloadEvery },
  );
  let outcome: JobResult["outcome"] = "complete";
  let cause = "-";
  const act3Results: Record<string, string> = {};
  /** Whoever was playing when the run was decided: after the Pylon, the branch that went worst. */
  let last = bot;
  const fights: BossFight[] = [];
  const used = { tonics: 0, shots: 0, cooking: 0, vaults: 0 };
  let retreats = 0;
  let barsLost = 0;
  let scares = 0;
  const count = (b: Pilgrim) => {
    const t = b.getTelemetry();
    fights.push(...t.bossFights);
    for (const k of Object.keys(used) as Array<keyof typeof used>) used[k] += t.used[k];
    retreats += t.retreats;
    barsLost += t.barsLost;
    scares += t.scares;
  };
  const judge = (err: unknown): { outcome: JobResult["outcome"]; cause: string } => ({
    outcome: err instanceof PilgrimDied ? "DIED" : err instanceof PilgrimStuck ? "STUCK" : "ERROR",
    cause: (err as Error).message,
  });
  try {
    if (job.act3) {
      runToPylon(bot);
      const snap = bot.s;
      const routes = spec.act3Routes ?? ["ratify", "shatter", "flood-ratify"];
      const severity = ["complete", "DIED", "STUCK", "ERROR"];
      for (const rName of routes) {
        const sub = new Pilgrim(snap, { assist: false, reloadEvery: job.reloadEvery });
        let res: { outcome: JobResult["outcome"]; cause: string } = { outcome: "complete", cause: "-" };
        try {
          runAct3(sub, ROUTES[rName]);
        } catch (err) {
          res = judge(err);
        }
        act3Results[rName] = res.outcome === "complete" ? "complete" : `${res.outcome}: ${res.cause}`;
        count(sub);
        if (severity.indexOf(res.outcome) > severity.indexOf(outcome)) {
          outcome = res.outcome;
          cause = `${rName}: ${res.cause}`;
          last = sub;
        } else if (outcome === "complete") last = sub;
      }
    } else {
      runMainline(bot, spec.fugitive ? "breach" : "weir");
    }
  } catch (err) {
    ({ outcome, cause } = judge(err));
  }
  count(bot);
  const tel = last.getTelemetry();
  const early = bot.getTelemetry();
  return {
    buildId: spec.id,
    group: spec.group,
    seed: job.seed,
    arm: job.arm,
    vow: last.s.player.vow ?? "-",
    outcome,
    cause: cause.slice(0, 110),
    turns: last.s.turn,
    level: last.s.player.level,
    av: E.getActorAV(last.s.player),
    dv: E.getActorDV(last.s.player),
    dramsMin: Math.min(early.dramsMin, tel.dramsMin),
    dramsPeak: Math.max(early.dramsPeak, tel.dramsPeak),
    thirstNearMisses: early.thirstNearMisses + (last === bot ? 0 : tel.thirstNearMisses),
    bitsPeak: Math.max(early.bitsPeak, tel.bitsPeak),
    act: tel.act,
    depth: tel.depth,
    zoneName: tel.zoneName,
    killer: tel.killer,
    bossFights: fights,
    used,
    retreats,
    barsLost,
    scares,
    ...(job.act3 ? { act3Results } : {}),
  };
}

function getFlag(args: readonly string[], name: string): string | undefined {
  const pref = `--${name}=`;
  return args.find((a) => a.startsWith(pref))?.slice(pref.length);
}

function avg(nums: number[]): string {
  if (nums.length === 0) return "-";
  return (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1);
}

function printReport(results: JobResult[], act3: boolean, ablation: boolean): void {
  const baseline = results.filter((r) => r.arm === "baseline");
  const builds = ROSTER.map((b) => b.id).filter((id) => baseline.some((r) => r.buildId === id));

  console.log("\n=== 1. PER-BUILD SUMMARY (baseline) ===");
  console.log("build                     | vow   | win     | died | stuck | avgTurn | avgLvl | avgAV/DV    | min/pkDr | thirstW | pkBits | tonics | retreats");
  for (const id of builds) {
    const rows = baseline.filter((r) => r.buildId === id);
    const won = rows.filter((r) => r.outcome === "complete");
    const died = rows.filter((r) => r.outcome === "DIED").length;
    const stuck = rows.filter((r) => r.outcome === "STUCK").length;
    const vows = [...new Set(rows.map((r) => r.vow).filter((v) => v !== "-"))].join(",") || "-";
    console.log([
      id.padEnd(25),
      vows.padEnd(5),
      `${won.length}/${rows.length}`.padEnd(7),
      String(died).padEnd(4),
      String(stuck).padEnd(5),
      avg(won.map((r) => r.turns)).padEnd(7),
      avg(won.map((r) => r.level)).padEnd(6),
      `${avg(rows.map((r) => r.av))}/${avg(rows.map((r) => r.dv))}`.padEnd(11),
      `${Math.min(...rows.map((r) => r.dramsMin))}/${Math.max(...rows.map((r) => r.dramsPeak))}`.padEnd(8),
      avg(rows.map((r) => r.thirstNearMisses)).padEnd(7),
      String(Math.max(...rows.map((r) => r.bitsPeak))).padEnd(6),
      avg(rows.map((r) => r.used.tonics)).padEnd(6),
      avg(rows.map((r) => r.retreats)),
    ].join(" | "));
  }
  const totalWon = baseline.filter((r) => r.outcome === "complete").length;
  const totalDied = baseline.filter((r) => r.outcome === "DIED").length;
  const totalStuck = baseline.filter((r) => r.outcome === "STUCK").length;
  const totalErr = baseline.filter((r) => r.outcome === "ERROR").length;
  console.log(`TOTAL BASELINE: ${totalWon}/${baseline.length} complete | died=${totalDied} | stuck=${totalStuck} | err=${totalErr}`);

  console.log("\n=== 1a. HOW HARD, BY WHO PLAYS ===");
  console.log("who       | win     | stuck | health bars lost/run | scares (<35%)/run | lvl at death");
  for (const [arm, label] of [["baseline", "expert"], ["careless", "careless"], ["newcomer", "newcomer"]]) {
    const rows = results.filter((r) => r.arm === arm);
    if (rows.length === 0) continue;
    const won = rows.filter((r) => r.outcome === "complete").length;
    console.log(`${label.padEnd(9)} | ${`${won}/${rows.length}`.padEnd(7)} | ${String(rows.filter((r) => r.outcome === "STUCK").length).padEnd(5)} | ${avg(rows.map((r) => r.barsLost)).padEnd(20)} | ${avg(rows.map((r) => r.scares)).padEnd(17)} | ${avg(rows.filter((r) => r.outcome === "DIED").map((r) => r.level))}`);
  }

  if (act3) {
    console.log("\n=== 1b. ACT III BRANCHES ===");
    const tally = new Map<string, { ok: number; total: number; died: number; stuck: number }>();
    for (const r of baseline) {
      if (!r.act3Results) continue;
      for (const [br, st] of Object.entries(r.act3Results)) {
        const cur = tally.get(br) ?? { ok: 0, total: 0, died: 0, stuck: 0 };
        cur.total++;
        if (st === "complete") cur.ok++;
        else if (st.startsWith("DIED")) cur.died++;
        else if (st.startsWith("STUCK")) cur.stuck++;
        tally.set(br, cur);
      }
    }
    for (const [br, st] of tally) {
      console.log(`  ${br.padEnd(14)} ${st.ok}/${st.total} complete | died=${st.died} | stuck=${st.stuck}`);
    }
  }

  // Death breakdown
  const deaths = results.filter((r) => r.outcome === "DIED");
  console.log(`\n=== 2. DEATH BREAKDOWN (${deaths.length} deaths across all arms) ===`);
  if (deaths.length > 0) {
    const byAct = new Map<number, number>();
    const byDepth = new Map<number, number>();
    const byCause = new Map<string, number>();
    for (const d of deaths) {
      byAct.set(d.act, (byAct.get(d.act) ?? 0) + 1);
      byDepth.set(d.depth, (byDepth.get(d.depth) ?? 0) + 1);
      const short = d.cause.replace(/^[a-z-]+: /, "").replace(/\s+in\s+.*/, "").slice(0, 48);
      byCause.set(short, (byCause.get(short) ?? 0) + 1);
    }
    console.log("  By Act:  ", [...byAct.entries()].sort((a, b) => a[0] - b[0]).map(([a, n]) => `Act ${a}: ${n}`).join(", "));
    console.log("  By Depth:", [...byDepth.entries()].sort((a, b) => a[0] - b[0]).map(([d, n]) => `-${d}: ${n}`).join(", "));
    console.log("  Top Causes:");
    for (const [c, n] of [...byCause.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)) {
      console.log(`    ${String(n).padStart(3)}x  ${c}`);
    }
  }

  // Boss telemetry: one row per fight, lost and broken-off ones included.
  console.log("\n=== 3. BOSS TELEMETRY (baseline, per fight) ===");
  console.log("met: seen by the pilgrim; open: left alive; slew: killed the pilgrim; unseen: fell before it was ever seen.");
  console.log("Turns count only while the boss is in sight. TTK runs from its first wound to its death. hpLost is all HP lost");
  console.log("in sight of it, its company's blows included.");
  const byBoss = new Map<string, BossFight[]>();
  for (const f of baseline.flatMap((r) => r.bossFights)) byBoss.set(f.label, [...(byBoss.get(f.label) ?? []), f]);
  const med = (nums: number[]) => (nums.length ? [...nums].sort((a, b) => a - b)[Math.floor(nums.length / 2)] : "-");
  console.log("boss              | met | killed | open | slew | unseen | medTTK | avgTTK | maxTTK | shielded | avgLost | maxLost | unhurt");
  for (const [label, all] of byBoss) {
    const of = (o: BossFight["outcome"]) => all.filter((f) => f.outcome === o);
    const met = all.filter((f) => f.outcome !== "unseen");
    const ttk = of("killed").map((f) => f.sinceBlow);
    const sight = met.reduce((n, f) => n + f.sight, 0);
    const lost = met.map((f) => f.hpLost);
    console.log([
      label.padEnd(17),
      String(met.length).padEnd(3),
      String(of("killed").length).padEnd(6),
      String(of("open").length).padEnd(4),
      String(of("slew").length).padEnd(4),
      String(of("unseen").length).padEnd(6),
      String(med(ttk)).padEnd(6),
      avg(ttk).padEnd(6),
      String(ttk.length ? Math.max(...ttk) : "-").padEnd(6),
      `${sight ? Math.round((100 * met.reduce((n, f) => n + f.shielded, 0)) / sight) : 0}%`.padEnd(8),
      avg(lost).padEnd(7),
      String(lost.length ? Math.max(...lost) : "-").padEnd(7),
      `${lost.filter((n) => n === 0).length}/${met.length}`,
    ].join(" | "));
  }

  // Ablation delta table
  if (ablation) {
    console.log("\n=== 4. ABLATION DELTAS (vs baseline) ===");
    const baseRate = baseline.length ? totalWon / baseline.length : 0;
    console.log("arm         | win     | rate   | delta    | baseline runs that used it");
    for (const arm of ABLATION_ARMS) {
      const rows = results.filter((r) => r.arm === arm);
      if (rows.length === 0) continue;
      const won = rows.filter((r) => r.outcome === "complete").length;
      const rate = won / rows.length;
      const delta = (rate - baseRate) * 100;
      const crutch = arm as string;
      console.log([
        arm.padEnd(11),
        `${won}/${rows.length}`.padEnd(7),
        `${(rate * 100).toFixed(1)}%`.padEnd(6),
        `${delta >= 0 ? "+" : ""}${delta.toFixed(1)}pp`.padEnd(8),
        crutch in USED_BY_ARM ? `${baseline.filter((r) => r.used[USED_BY_ARM[crutch as keyof typeof USED_BY_ARM]] > 0).length}/${baseline.length}` : "-",
      ].join(" | "));
    }
  }

  const stucks = results.filter((r) => r.outcome === "STUCK" || r.outcome === "ERROR");
  if (stucks.length > 0) {
    console.log(`\n=== STUCK / ERROR (${stucks.length}) ===`);
    for (const s of stucks) {
      console.log(`  ${s.seed} | ${s.buildId} | ${s.arm} | ${s.outcome}: ${s.cause} @ ${s.zoneName}`);
    }
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args[0] === "--worker") {
    const job = JSON.parse(args[1]) as JobSpec;
    const res = runWorkerJob(job);
    console.log(`__BENCH_JSON__${JSON.stringify(res)}`);
    return;
  }

  checkRoster();
  const tier = args[0] === "full" ? "full" : "smoke";
  const seedsCount = Number(getFlag(args, "seeds") ?? (tier === "full" ? 24 : 4));
  const fromIdx = Number(getFlag(args, "from") ?? 1);
  const groupFlag = getFlag(args, "group") ?? (tier === "full" ? "all" : "roles");
  const act3 = args.includes("--act3");
  const ablation = args.includes("--ablation");
  const mode = (getFlag(args, "mode") ?? "roleplay") as E.PlayMode;
  const reloadEvery = Number(getFlag(args, "reload-every") ?? 0);
  const jsonOut = getFlag(args, "json");

  const only = getFlag(args, "build")?.split(",");
  const unknown = only?.filter((id) => !ROSTER.some((b) => b.id === id)) ?? [];
  if (unknown.length > 0) throw new Error(`no build ${unknown.join(", ")}: ${ROSTER.map((b) => b.id).join(", ")}`);
  const builds = ROSTER.filter((b) => {
    if (only) return only.includes(b.id);
    if (groupFlag === "all") return b.id !== "default"; // the same pilgrim as role_warden
    return b.group === groupFlag;
  });
  if (builds.length === 0) throw new Error(`no builds in group "${groupFlag}"`);

  const who = (getFlag(args, "skill") ?? "expert").split(",").map((w) => (w === "expert" ? "baseline" : w));
  const odd = who.filter((w) => !["baseline", "careless", "newcomer"].includes(w));
  if (odd.length > 0) throw new Error(`no skill ${odd.join(", ")}: expert, careless, newcomer`);
  const arms = [...new Set([...(ablation ? ABLATION_ARMS : []), ...who])];
  const jobs: JobSpec[] = [];
  for (const b of builds) {
    for (const arm of arms) {
      for (let i = fromIdx; i < fromIdx + seedsCount; i++) {
        jobs.push({ buildId: b.id, seed: `MATRIX-${i}`, mode, act3, arm, reloadEvery });
      }
    }
  }

  const scriptPath = fileURLToPath(import.meta.url);
  const tsxBin = join(dirname(scriptPath), "..", "node_modules", "tsx", "dist", "cli.mjs");
  const lanes = Math.max(1, Math.min(Number(getFlag(args, "lanes") ?? 10), cpus().length - 2));
  console.log(`Running ${jobs.length} jobs (${tier}, ${only ? `build=${only.join(",")}` : `group=${groupFlag}`}, seeds=${seedsCount}, mode=${mode}, act3=${act3}, ablation=${ablation}, lanes=${lanes})...`);

  const results: JobResult[] = [];
  let nextIdx = 0;
  const worker = async (): Promise<void> => {
    while (nextIdx < jobs.length) {
      const job = jobs[nextIdx++];
      await new Promise<void>((resolve) => {
        let stdout = "";
        let stderr = "";
        const child = spawn(process.execPath, [tsxBin, scriptPath, "--worker", JSON.stringify(job)], {
          cwd: join(dirname(scriptPath), ".."),
        });
        child.stdout.on("data", (d) => (stdout += d));
        child.stderr.on("data", (d) => (stderr += d));
        child.on("close", (code) => {
          const line = stdout.split(/\r?\n/).find((l) => l.startsWith("__BENCH_JSON__"));
          if (line) {
            results.push(JSON.parse(line.slice("__BENCH_JSON__".length)));
          } else {
            const spec = ROSTER.find((b) => b.id === job.buildId)!;
            results.push({
              buildId: job.buildId,
              group: spec.group,
              seed: job.seed,
              arm: job.arm,
              vow: "-",
              outcome: "ERROR",
              cause: `exit ${code}: ${(stderr || stdout).slice(-120).replace(/\s+/g, " ")}`,
              turns: 0, level: 0, av: 0, dv: 0, dramsMin: 0, dramsPeak: 0, thirstNearMisses: 0, bitsPeak: 0,
              act: 1, depth: 0, zoneName: "?", killer: "worker", bossFights: [],
              used: { tonics: 0, shots: 0, cooking: 0, vaults: 0 }, retreats: 0, barsLost: 0, scares: 0,
            });
          }
          if (results.length % 12 === 0) process.stderr.write(`  ${results.length}/${jobs.length} done\n`);
          resolve();
        });
      });
    }
  };
  await Promise.all(Array.from({ length: Math.min(lanes, jobs.length) }, worker));

  if (jsonOut) {
    writeFileSync(jsonOut, JSON.stringify(results, null, 2));
    console.log(`Wrote raw results to ${jsonOut}`);
  }
  printReport(results, act3, ablation);
  const anyStuck = results.some((r) => r.outcome === "STUCK" || r.outcome === "ERROR");
  if (anyStuck) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
