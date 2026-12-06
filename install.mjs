#!/usr/bin/env node
// Installs devflow into coding agents other than Claude Code (which installs it as a plugin).
//
//   node install.mjs --agent codex                    into the project in the current folder
//   node install.mjs --agent codex,copilot --scope user   for every project of this user
//   node install.mjs --agent codex --uninstall
//   node install.mjs --list
//
// It writes two things: the playbooks as Agent Skills, and the working agreements as a marked
// block in the file the agent reads at the start of a session. Nothing else is touched, and a
// second run replaces what the first one wrote.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const plugin = join(dirname(fileURLToPath(import.meta.url)), "plugins", "devflow");
const START = "<!-- devflow:start (managed by devflow install; edit outside these markers) -->";
const END = "<!-- devflow:end -->";

// Where each agent reads skills and session-start instructions, relative to the project folder
// or to the home folder. `null` means the agent has no such file at that scope.
const shared = { project: ".agents/skills", user: ".agents/skills" };
export const AGENTS = {
  codex: { label: "OpenAI Codex CLI", skills: shared, instructions: { project: "AGENTS.md", user: ".codex/AGENTS.md" } },
  copilot: { label: "GitHub Copilot (CLI, VS Code agent mode, cloud agent)", skills: shared, instructions: { project: "AGENTS.md", user: ".copilot/copilot-instructions.md" } },
  opencode: { label: "OpenCode", skills: shared, instructions: { project: "AGENTS.md", user: ".config/opencode/AGENTS.md" } },
  gemini: { label: "Gemini CLI", skills: shared, instructions: { project: "GEMINI.md", user: ".gemini/GEMINI.md" } },
  cursor: { label: "Cursor", skills: shared, instructions: { project: "AGENTS.md", user: null } },
  amp: { label: "Amp", skills: shared, instructions: { project: "AGENTS.md", user: ".config/amp/AGENTS.md" } },
  zed: { label: "Zed agent", skills: shared, instructions: { project: "AGENTS.md", user: ".config/zed/AGENTS.md" } },
  cline: { label: "Cline", skills: { project: ".cline/skills", user: ".cline/skills" }, instructions: { project: "AGENTS.md", user: ".agents/AGENTS.md" } },
  generic: { label: "Any agent that reads AGENTS.md and .agents/skills", skills: shared, instructions: { project: "AGENTS.md", user: null } },
};

// Outside Claude Code there is no plugin namespace, so `devflow:finish` becomes `devflow-finish`.
const rename = (text) => text.replaceAll("devflow:", "devflow-");
const skillNames = () => readdirSync(join(plugin, "skills"), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);

export function block() {
  const body = rename(readFileSync(join(plugin, "context", "core.md"), "utf8")).trim().replace(/^# /, "## ");
  return `${START}\n${body}\n${END}`;
}

/** The file's text with the devflow block replaced, appended, or (for null) removed. */
export function withBlock(text, replacement) {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const start = text.indexOf(START);
  const end = text.indexOf(END);
  let before = text;
  let after = "";
  if (start !== -1 && end > start) {
    before = text.slice(0, start);
    after = text.slice(end + END.length);
  }
  before = before.trimEnd();
  after = after.trimStart();
  const parts = [before, replacement?.replaceAll("\n", eol), after].filter(Boolean);
  return parts.length ? parts.join(eol + eol).trimEnd() + eol : "";
}

export function plan({ agents, scope, projectDir, home }) {
  const base = scope === "user" ? home : projectDir;
  const skillDirs = new Set();
  const files = new Set();
  const notes = [];
  for (const name of agents) {
    const agent = AGENTS[name];
    if (!agent) throw new Error(`unknown agent "${name}"; run with --list`);
    skillDirs.add(join(base, agent.skills[scope]));
    if (agent.instructions[scope]) files.add(join(base, agent.instructions[scope]));
    else notes.push(`${agent.label} has no ${scope}-level instructions file: the playbooks are installed, the working agreements are not. Install with --scope project for those.`);
  }
  return { skillDirs: [...skillDirs], files: [...files], notes };
}

export function apply({ skillDirs, files }, { uninstall = false, dryRun = false, log = console.log } = {}) {
  for (const dir of skillDirs) {
    for (const name of skillNames()) {
      const target = join(dir, `devflow-${name}`);
      if (uninstall) {
        if (!existsSync(target)) continue;
        log(`remove  ${target}`);
        if (!dryRun) rmSync(target, { recursive: true });
        continue;
      }
      log(`skill   ${target}`);
      if (dryRun) continue;
      rmSync(target, { recursive: true, force: true });
      cpSync(join(plugin, "skills", name), target, { recursive: true });
      const file = join(target, "SKILL.md");
      writeFileSync(file, rename(readFileSync(file, "utf8")).replace(/^name: .*$/m, `name: devflow-${name}`));
    }
  }
  for (const file of files) {
    const before = existsSync(file) ? readFileSync(file, "utf8") : "";
    const after = withBlock(before, uninstall ? null : block());
    if (after === before) continue;
    log(`${uninstall ? "unblock" : "block  "} ${file}`);
    if (dryRun) continue;
    if (after === "") rmSync(file);
    else {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, after);
    }
  }
}

function main(argv) {
  const value = (flag) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : undefined);
  if (argv.includes("--list") || argv.includes("--help") || !value("--agent")) {
    console.log("usage: install.mjs --agent <name[,name]> [--scope project|user] [--dir <project>] [--dry-run] [--uninstall]\n");
    for (const [name, agent] of Object.entries(AGENTS)) console.log(`  ${name.padEnd(9)} ${agent.label}`);
    console.log("\nClaude Code installs devflow as a plugin instead; see the README.");
    return argv.includes("--list") || argv.includes("--help") ? 0 : 1;
  }
  const scope = value("--scope") ?? "project";
  if (scope !== "project" && scope !== "user") throw new Error("--scope is project or user");
  const steps = plan({ agents: value("--agent").split(","), scope, projectDir: resolve(value("--dir") ?? "."), home: homedir() });
  apply(steps, { uninstall: argv.includes("--uninstall"), dryRun: argv.includes("--dry-run") });
  for (const note of steps.notes) console.log(`note    ${note}`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exit(main(process.argv.slice(2)));
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
