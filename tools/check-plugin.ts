// Structural checks on the plugin that markdownlint cannot make. Runs in CI without the Claude CLI;
// when the CLI is on PATH it also runs `claude plugin validate`.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { isRecord } from "./changelog.ts";

const root = resolve(import.meta.dirname, "..");
const pluginDir = root;
const problems: string[] = [];
const fail = (file: string, message: string) =>
  problems.push(`${file.replace(root, ".").replaceAll("\\", "/")}: ${message}`);

const MAX_SKILL_LINES = 120;
const MAX_DESCRIPTION = 600;

/** The JSON object in a file. Anything else is reported and read as an empty object. */
function readJson(file: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(readFileSync(file, "utf8"));
    if (isRecord(value)) return value;
    fail(file, "not a JSON object");
  } catch (error) {
    fail(file, `not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  return {};
}

function frontmatter(file: string, text: string): Partial<Record<string, string>> {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
  if (!match) {
    fail(file, "no frontmatter");
    return {};
  }
  const fields: Partial<Record<string, string>> = {};
  let key: string | null = null;
  for (const line of (match[1] ?? "").split(/\r?\n/)) {
    const pair = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (pair) {
      const [, name = "", value = ""] = pair;
      key = name;
      fields[key] = value.replace(/^>-?$|^\|-?$/, "").replace(/^["']|["']$/g, "");
    } else if (key && /^\s+\S/.test(line)) {
      fields[key] = `${fields[key]} ${line.trim()}`.trim();
    }
  }
  return fields;
}

function checkLinks(file: string, text: string) {
  for (const match of text.matchAll(/\]\(([^)#\s]+)(#[^)]*)?\)/g)) {
    const target = match[1];
    if (target === undefined || /^[a-z]+:/i.test(target)) continue;
    if (!existsSync(resolve(dirname(file), target))) fail(file, `link to missing file ${target}`);
  }
}

const plugin = readJson(join(pluginDir, ".claude-plugin", "plugin.json"));
const marketplace = readJson(join(root, ".claude-plugin", "marketplace.json"));
if (plugin.name !== "hatsdd") fail(join(pluginDir, ".claude-plugin", "plugin.json"), "name must be hatsdd");
const listed = Array.isArray(marketplace.plugins) ? marketplace.plugins.filter(isRecord) : [];
const entry = listed.find((item) => item.name === plugin.name);
if (!entry) fail(join(root, ".claude-plugin", "marketplace.json"), "plugin is not listed");
else if (typeof entry.source !== "string" || !existsSync(join(root, entry.source, ".claude-plugin", "plugin.json")))
  fail(join(root, ".claude-plugin", "marketplace.json"), `source ${entry.source} has no plugin.json`);

for (const file of [
  ".codex-plugin/plugin.json",
  ".cursor-plugin/plugin.json",
  ".agents/plugins/marketplace.json",
  "hooks/hooks-cursor.json",
]) {
  const manifest = readJson(join(root, file));
  if (file.endsWith("plugin.json") && manifest.name !== plugin.name)
    fail(join(root, file), `name must be ${plugin.name}`);
  for (const key of ["skills", "hooks"]) {
    const target = manifest[key];
    if (typeof target === "string" && !existsSync(join(root, target)))
      fail(join(root, file), `${key} points at ${target}, which does not exist`);
  }
}

const skillsDir = join(pluginDir, "skills");
const seenDescriptions = new Map<string | undefined, string>();
for (const name of existsSync(skillsDir) ? readdirSync(skillsDir) : []) {
  const dir = join(skillsDir, name);
  if (!statSync(dir).isDirectory()) continue;
  const file = join(dir, "SKILL.md");
  if (!existsSync(file)) {
    fail(dir, "no SKILL.md");
    continue;
  }
  const text = readFileSync(file, "utf8");
  const fields = frontmatter(file, text);
  if (fields.name !== name) fail(file, `frontmatter name "${fields.name}" does not match folder "${name}"`);
  if (!fields.description) fail(file, "no description");
  else if (fields.description.length > MAX_DESCRIPTION)
    fail(file, `description is ${fields.description.length} characters, limit ${MAX_DESCRIPTION}`);
  if (seenDescriptions.has(fields.description))
    fail(file, `same description as ${seenDescriptions.get(fields.description)}`);
  seenDescriptions.set(fields.description, name);
  const lines = text.split(/\r?\n/).length;
  if (lines > MAX_SKILL_LINES) fail(file, `${lines} lines, limit ${MAX_SKILL_LINES}; move detail to a reference file`);
  checkLinks(file, text);
}

for (const name of ["hooks/hooks.json"]) {
  const file = join(pluginDir, name);
  if (existsSync(file)) readJson(file);
}

const cli = spawnSync("claude", ["--version"], { encoding: "utf8" });
if (cli.status === 0) {
  for (const target of [root]) {
    const result = spawnSync("claude", ["plugin", "validate", target], { encoding: "utf8" });
    if (result.status !== 0) fail(target, `claude plugin validate failed:\n${(result.stdout + result.stderr).trim()}`);
  }
} else {
  console.log("claude CLI not found; skipped `claude plugin validate`");
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("plugin checks passed");
