#!/usr/bin/env node
// Installs hatsdd into coding agents other than Claude Code (which installs it as a plugin).
//
//   node install.mjs --agent codex                    into the project in the current folder
//   node install.mjs --agent codex,copilot --scope user   for every project of this user
//   node install.mjs --agent codex --uninstall
//   node install.mjs --list
//
// It writes two things: the playbooks as Agent Skills, and the working agreements as a marked
// block in the file the agent reads at the start of a session. Nothing else is touched, and a
// second run replaces what the first one wrote.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { sessionContext } from "./hooks/lib/context.mjs";

const plugin = dirname(fileURLToPath(import.meta.url));
const START = "<!-- hatsdd:start (managed by hatsdd install; edit outside these markers) -->";
const END = "<!-- hatsdd:end -->";

// Where each agent reads skills and session-start instructions, relative to the project folder
// or to the home folder. `null` means the agent has no such file at that scope.
const shared = { project: ".agents/skills", user: ".agents/skills" };

/**
 * @typedef {"project" | "user"} Scope
 * @typedef {{ label: string, skills: Record<Scope, string>, instructions: Record<Scope, string | null> }} Agent
 * @typedef {{ skillDirs: string[], files: string[] }} Steps
 */

/** @type {Record<string, Agent>} */
export const AGENTS = {
  codex: {
    label: "OpenAI Codex CLI",
    skills: shared,
    instructions: { project: "AGENTS.md", user: ".codex/AGENTS.md" },
  },
  copilot: {
    label: "GitHub Copilot (CLI, VS Code agent mode, cloud agent)",
    skills: shared,
    instructions: { project: "AGENTS.md", user: ".copilot/copilot-instructions.md" },
  },
  opencode: {
    label: "OpenCode",
    skills: shared,
    instructions: { project: "AGENTS.md", user: ".config/opencode/AGENTS.md" },
  },
  gemini: { label: "Gemini CLI", skills: shared, instructions: { project: "GEMINI.md", user: ".gemini/GEMINI.md" } },
  cursor: { label: "Cursor", skills: shared, instructions: { project: "AGENTS.md", user: null } },
  amp: { label: "Amp", skills: shared, instructions: { project: "AGENTS.md", user: ".config/amp/AGENTS.md" } },
  zed: { label: "Zed agent", skills: shared, instructions: { project: "AGENTS.md", user: ".config/zed/AGENTS.md" } },
  cline: {
    label: "Cline",
    skills: { project: ".cline/skills", user: ".cline/skills" },
    instructions: { project: "AGENTS.md", user: ".agents/AGENTS.md" },
  },
  generic: {
    label: "Any agent that reads AGENTS.md and .agents/skills",
    skills: shared,
    instructions: { project: "AGENTS.md", user: null },
  },
};

// Outside Claude Code there is no plugin namespace, so `hatsdd:finish` becomes `hatsdd-finish`.
/** @param {string} text */
const rename = (text) => text.replaceAll("hatsdd:", "hatsdd-");
// `$ARGUMENTS` is filled in by Claude Code only; elsewhere the skill is told where to look.
/** @param {string} text */
const withoutPlaceholder = (text) => text.replaceAll("`$ARGUMENTS`", "the text given with the request");

/**
 * Skills an earlier version installed under a name this version no longer has (a renamed or
 * removed playbook). Only folders that carry our prefix and our name line are counted.
 * @param {string} dir
 * @param {string[]} current
 */
function leftovers(dir, current) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.startsWith("hatsdd-"))
    .filter((entry) => !current.includes(entry.name.slice("hatsdd-".length)))
    .filter((entry) => {
      const file = join(dir, entry.name, "SKILL.md");
      return existsSync(file) && new RegExp(`^name: ${entry.name}$`, "m").test(readFileSync(file, "utf8"));
    })
    .map((entry) => join(dir, entry.name));
}
const skillNames = () =>
  readdirSync(join(plugin, "skills"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

export function block() {
  const body = rename(sessionContext()).trim().replace(/^# /, "## ");
  return `${START}\n${body}\n${END}`;
}

/**
 * The file's text with the hatsdd block replaced, appended, or (for null) removed.
 * @param {string} text
 * @param {string | null} replacement
 */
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

/** @param {{ agents: string[], scope: Scope, projectDir: string, home: string }} options */
export function plan({ agents, scope, projectDir, home }) {
  const base = scope === "user" ? home : projectDir;
  /** @type {Set<string>} */
  const skillDirs = new Set();
  /** @type {Set<string>} */
  const files = new Set();
  const notes = [];
  for (const name of agents) {
    const agent = AGENTS[name];
    if (!agent) throw new Error(`unknown agent "${name}"; run with --list`);
    skillDirs.add(join(base, agent.skills[scope]));
    if (agent.instructions[scope]) files.add(join(base, agent.instructions[scope]));
    else
      notes.push(
        `${agent.label} has no ${scope}-level instructions file: the playbooks are installed, the working agreements are not. Install with --scope project for those.`,
      );
  }
  return { skillDirs: [...skillDirs], files: [...files], notes };
}

/**
 * @param {Steps} steps
 * @param {{ uninstall?: boolean, dryRun?: boolean, log?: (line: string) => void }} [options]
 */
export function apply({ skillDirs, files }, { uninstall = false, dryRun = false, log = console.log } = {}) {
  for (const dir of skillDirs) {
    for (const stale of leftovers(dir, skillNames())) {
      log(`remove  ${stale}`);
      if (!dryRun) rmSync(stale, { recursive: true });
    }
    for (const name of skillNames()) {
      const target = join(dir, `hatsdd-${name}`);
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
      const text = withoutPlaceholder(rename(readFileSync(file, "utf8")));
      writeFileSync(file, text.replace(/^name: .*$/m, `name: hatsdd-${name}`));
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

/** @param {string[]} argv */
function main(argv) {
  /** @param {string} flag */
  const value = (flag) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : undefined);
  if (argv.includes("--list") || argv.includes("--help") || !value("--agent")) {
    console.log(
      "usage: install.mjs --agent <name[,name]> [--scope project|user] [--dir <project>] [--dry-run] [--uninstall]\n",
    );
    for (const [name, agent] of Object.entries(AGENTS)) console.log(`  ${name.padEnd(9)} ${agent.label}`);
    console.log("\nClaude Code installs hatsdd as a plugin instead; see the README.");
    return argv.includes("--list") || argv.includes("--help") ? 0 : 1;
  }
  const scope = value("--scope") ?? "project";
  if (scope !== "project" && scope !== "user") throw new Error("--scope is project or user");
  const steps = plan({
    agents: /** @type {string} */ (value("--agent")).split(","),
    scope,
    projectDir: resolve(value("--dir") ?? "."),
    home: homedir(),
  });
  apply(steps, { uninstall: argv.includes("--uninstall"), dryRun: argv.includes("--dry-run") });
  for (const note of steps.notes) console.log(`note    ${note}`);
  return 0;
}

// npm starts this file through a symlink in node_modules/.bin, so both sides are resolved first.
/** @param {string} path */
const actual = (path) => {
  try {
    return realpathSync(path);
  } catch {
    return resolve(path);
  }
};
if (process.argv[1] && actual(process.argv[1]) === actual(fileURLToPath(import.meta.url))) {
  try {
    process.exit(main(process.argv.slice(2)));
  } catch (error) {
    console.error(/** @type {Error} */ (error).message);
    process.exit(1);
  }
}
