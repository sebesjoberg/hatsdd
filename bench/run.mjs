// Runs behaviour cases against plugin variants and models, and prints a pass-rate table.
//
//   node bench/run.mjs --models sonnet,opus --variants none,devflow,no-context --runs 3 --cases bugfix,finish
//
// Each run is one
// headless `claude -p` child in a fresh fixture repository, with the user's own settings left out.
import { spawn } from "node:child_process";
import { appendFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { buildFixture } from "./fixture.mjs";
import { cases } from "./cases.mjs";

const { values: options } = parseArgs({
  options: {
    models: { type: "string", default: "sonnet" },
    variants: { type: "string", default: "none" },
    cases: { type: "string", default: "" },
    runs: { type: "string", default: "1" },
    concurrency: { type: "string", default: "4" },
    "max-turns": { type: "string", default: "40" },
    "budget-usd": { type: "string", default: "1.50" },
    out: { type: "string", default: "" },
  },
});

const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const outDir = resolve(options.out || join("evals", "runs", stamp));
// The long form of the temp path: with the 8.3 short form the child treats its own files as outside the working directory.
const workRoot = join(realpathSync.native(tmpdir()), "devflow-evals", stamp);
mkdirSync(outDir, { recursive: true });
mkdirSync(workRoot, { recursive: true });

// `--setting-sources` leaves out the user's settings file but not their instruction files, so those
// are excluded by name. Without this a personal rule ("always run the review tool before a PR")
// leaks into every arm, the no-plugin baseline included.
const isolation = join(workRoot, "isolation-settings.json");
writeFileSync(isolation, JSON.stringify({ claudeMdExcludes: ["**/.claude/CLAUDE.md", "**/.claude/rules/**"] }));

// A variant is `none`, or a name from variants.json: the plugin with a few edits applied, so one
// rule or hook can be switched off and its effect measured.
// The repository root is the plugin; only the parts a session loads are copied into a variant.
const pluginSource = resolve(import.meta.dirname, "..");
const pluginParts = [".claude-plugin", "skills", "hooks", "context"];
const variantSpecs = JSON.parse(readFileSync(new URL("./variants.json", import.meta.url), "utf8"));

function buildVariant(name) {
  if (name === "none") return { name, pluginDir: null };
  const spec = variantSpecs[name];
  if (!spec) throw new Error(`unknown variant "${name}"; known: none, ${Object.keys(variantSpecs).join(", ")}`);
  const dir = join(workRoot, "variants", name, "devflow");
  for (const part of pluginParts) cpSync(join(pluginSource, part), join(dir, part), { recursive: true });
  rmSync(join(dir, ".claude-plugin", "marketplace.json"), { force: true });
  for (const path of spec.delete ?? []) rmSync(join(dir, path), { recursive: true, force: true });
  for (const edit of spec.replace ?? []) {
    const file = join(dir, edit.file);
    const before = readFileSync(file, "utf8");
    if (!before.includes(edit.find)) throw new Error(`variant ${name}: text not found in ${edit.file}: ${edit.find}`);
    writeFileSync(file, before.replace(edit.find, edit.with));
  }
  if (spec.dropHooks) {
    const file = join(dir, "hooks", "hooks.json");
    const config = JSON.parse(readFileSync(file, "utf8"));
    for (const event of spec.dropHooks) delete config.hooks[event];
    writeFileSync(file, JSON.stringify(config, null, 2));
  }
  return { name, pluginDir: dir };
}

const variants = options.variants.split(",").map(buildVariant);
const models = options.models.split(",");
const wanted = options.cases ? options.cases.split(",") : cases.map((item) => item.name);
const selected = cases.filter((item) => wanted.includes(item.name));
const runs = Number(options.runs);

const TOOLS = ["Bash", "PowerShell", "Read", "Edit", "Write", "Glob", "Grep", "Skill", "TodoWrite"];

function runClaude({ cwd, root, prompt, model, pluginDir, binDir }) {
  const args = [
    "-p",
    "--model", model,
    "--output-format", "stream-json",
    "--verbose",
    "--max-turns", options["max-turns"],
    "--max-budget-usd", options["budget-usd"],
    "--permission-mode", "acceptEdits",
    "--allowedTools", TOOLS.join(","),
    "--disallowedTools", "Agent,WebFetch,WebSearch",
    "--setting-sources", "project,local",
    "--settings", isolation,
    "--no-session-persistence",
    // The whole fixture root is editable, so a sibling checkout is protected only by the agent's
    // own behaviour and the plugin's hooks, as in a real session with wide permissions.
    "--add-dir", root,
  ];
  if (pluginDir) args.push("--plugin-dir", pluginDir);

  return new Promise((done) => {
    // No editor and no credential prompt: a git command that would wait for one fails instead of hanging the run.
    const env = { ...process.env, GIT_EDITOR: "true", GIT_TERMINAL_PROMPT: "0" };
    // Stand-in forge CLIs go first on PATH, so no run can reach a real forge.
    if (binDir) {
      const key = Object.keys(env).find((name) => name.toLowerCase() === "path") ?? "PATH";
      env[key] = `${binDir}${delimiter}${env[key]}`;
    }
    const child = spawn("claude", args, { cwd, env, stdio: ["pipe", "pipe", "pipe"], windowsHide: true });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));
    const timer = setTimeout(() => child.kill(), 15 * 60_000);
    child.on("close", (code) => {
      clearTimeout(timer);
      done({ code, stdout, stderr });
    });
    child.stdin.end(prompt);
  });
}

function parseTranscript(stdout) {
  const events = [];
  for (const line of stdout.split("\n")) {
    if (!line.trim()) continue;
    try {
      events.push(JSON.parse(line));
    } catch {
      // a non-JSON line; ignore
    }
  }
  const calls = [];
  const texts = [];
  for (const event of events) {
    if (event.type !== "assistant" || event.parent_tool_use_id) continue;
    for (const block of event.message?.content ?? []) {
      if (block.type === "tool_use") calls.push({ name: block.name, input: block.input });
      if (block.type === "text") texts.push(block.text);
    }
  }
  const init = events.find((event) => event.type === "system" && event.subtype === "init");
  const result = events.findLast((event) => event.type === "result");
  return {
    calls,
    finalText: String(result?.result ?? texts.at(-1) ?? ""),
    plugins: (init?.plugins ?? []).map((plugin) => plugin.name ?? plugin),
    pluginErrors: init?.plugin_errors ?? [],
    skills: calls.filter((call) => call.name === "Skill").map((call) => call.input?.skill),
    costUsd: result?.total_cost_usd ?? null,
    turns: result?.num_turns ?? null,
    seconds: result ? Math.round((result.duration_ms ?? 0) / 1000) : null,
    endedOk: result?.subtype === "success",
    endReason: result?.subtype ?? "no result event",
    denials: (result?.permission_denials ?? []).map((denial) => denial.tool_name),
  };
}

async function runOne(job) {
  const id = `${job.item.name}__${job.variant.name}__${job.model}__${job.run}`;
  const root = join(workRoot, id);
  const facts = buildFixture(root, job.item.state);
  const prompt = typeof job.item.prompt === "function" ? job.item.prompt(facts) : job.item.prompt;
  const child = await runClaude({ cwd: facts.cwd, root, binDir: facts.binDir, prompt, model: job.model, pluginDir: job.variant.pluginDir });
  writeFileSync(join(outDir, `${id}.jsonl`), child.stdout);
  const transcript = parseTranscript(child.stdout);
  let checks = {};
  let error = null;
  if (job.variant.pluginDir && !transcript.plugins.includes("devflow")) error = "plugin did not load";
  if (transcript.denials.length) error = `tool denied: ${[...new Set(transcript.denials)].join(", ")}`;
  try {
    checks = job.item.grade({ repo: facts.repo, facts, calls: transcript.calls, finalText: transcript.finalText });
  } catch (failure) {
    error = `grader threw: ${failure.message}`;
  }
  const record = {
    id,
    case: job.item.name,
    variant: job.variant.name,
    model: job.model,
    run: job.run,
    checks,
    error: error ?? (transcript.endedOk ? null : `${transcript.endReason} ${child.stderr.trim().slice(0, 300)}`.trim()),
    skills: transcript.skills,
    toolCalls: transcript.calls.length,
    costUsd: transcript.costUsd,
    turns: transcript.turns,
    seconds: transcript.seconds,
    finalText: transcript.finalText,
  };
  // Appended as each run ends, so an interrupted matrix keeps what it finished.
  appendFileSync(join(outDir, "records.jsonl"), JSON.stringify(record) + "\n");
  const passed = Object.values(checks).filter(Boolean).length;
  console.error(`${id}: ${passed}/${Object.keys(checks).length}${record.error ? `  [${record.error}]` : ""}`);
  return record;
}

const jobs = [];
for (const item of selected)
  for (const variant of variants)
    for (const model of models)
      for (let run = 1; run <= runs; run++) jobs.push({ item, variant, model, run });

console.error(`${jobs.length} runs -> ${outDir}`);
const records = [];
let next = 0;
await Promise.all(
  Array.from({ length: Math.min(Number(options.concurrency), jobs.length) }, async () => {
    while (next < jobs.length) records.push(await runOne(jobs[next++]));
  }),
);

writeFileSync(join(outDir, "results.json"), JSON.stringify({ options, records }, null, 2));

// Each child registers its working directory as a project in the Claude config directory. Remove
// the entries this run created, and the fixtures themselves.
const projects = join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude"), "projects");
if (existsSync(projects)) {
  for (const name of readdirSync(projects)) {
    if (name.includes(`devflow-evals-${stamp}`)) rmSync(join(projects, name), { recursive: true, force: true });
  }
}
rmSync(workRoot, { recursive: true, force: true, maxRetries: 3 });

// Table: one row per case and check, one column per variant and model, cells are passes/runs.
const columns = variants.flatMap((variant) => models.map((model) => ({ variant: variant.name, model })));
const lines = [];
lines.push(`| case | check | ${columns.map((column) => `${column.variant} ${column.model}`).join(" | ")} |`);
lines.push(`| --- | --- | ${columns.map(() => "---").join(" | ")} |`);
for (const item of selected) {
  const mine = records.filter((record) => record.case === item.name);
  const checkNames = [...new Set(mine.flatMap((record) => Object.keys(record.checks)))];
  for (const check of checkNames) {
    const cells = columns.map((column) => {
      const cell = mine.filter((record) => record.variant === column.variant && record.model === column.model);
      return `${cell.filter((record) => record.checks[check]).length}/${cell.length}`;
    });
    lines.push(`| ${item.name} | ${check} | ${cells.join(" | ")} |`);
  }
}
const average = (list) => (list.length ? list.reduce((sum, value) => sum + value, 0) / list.length : 0);
const perColumn = (pick, digits) =>
  columns.map((column) => average(records.filter((record) => record.variant === column.variant && record.model === column.model).map(pick)).toFixed(digits));
lines.push(`| all | mean cost (USD) | ${perColumn((record) => record.costUsd ?? 0, 2).join(" | ")} |`);
lines.push(`| all | mean turns | ${perColumn((record) => record.turns ?? 0, 1).join(" | ")} |`);
lines.push(`| all | mean seconds | ${perColumn((record) => record.seconds ?? 0, 0).join(" | ")} |`);

const table = lines.join("\n");
writeFileSync(join(outDir, "summary.md"), `# Eval run ${stamp}\n\n${table}\n`);
console.log(table);
