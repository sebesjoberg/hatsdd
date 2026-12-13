// Changelog and version checks, shared by CI, the release script and the release workflow.
//
//   node tools/changelog.ts check            the plugin version has a changelog section
//   node tools/changelog.ts check --tag v1.2.3   ...and equals the tag
//   node tools/changelog.ts notes 1.2.3      print that version's section
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(import.meta.dirname, "..");

// Every manifest that states the version; the release script sets them and the check compares them.
export const VERSION_FILES = [
  ".claude-plugin/plugin.json",
  ".codex-plugin/plugin.json",
  ".cursor-plugin/plugin.json",
  "package.json",
];

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The `version` a manifest states, whatever it is; undefined when it states none. */
function versionIn(file: string): unknown {
  const manifest: unknown = JSON.parse(readFileSync(resolve(root, file), "utf8"));
  return isRecord(manifest) ? manifest.version : undefined;
}

export function pluginVersion(): string {
  return String(versionIn(".claude-plugin/plugin.json"));
}

/** The body of one `## [name]` section, without its heading. Null when the section is missing. */
export function section(changelog: string, name: string): string | null {
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex((line) => line.startsWith(`## [${name}]`));
  if (start === -1) return null;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith("## ["));
  return (end === -1 ? rest : rest.slice(0, end)).join("\n").trim();
}

export function check(changelog: string, version: string, tag?: string): string[] {
  const problems: string[] = [];
  if (!/^\d+\.\d+\.\d+$/.test(version)) problems.push(`plugin.json version "${version}" is not MAJOR.MINOR.PATCH`);
  const body = section(changelog, version);
  if (body === null) problems.push(`CHANGELOG.md has no section for ${version}`);
  else if (body === "") problems.push(`CHANGELOG.md section ${version} is empty`);
  if (section(changelog, "Unreleased") === null) problems.push("CHANGELOG.md has no [Unreleased] section");
  if (tag !== undefined && tag !== `v${version}`)
    problems.push(`tag ${tag} does not match plugin.json version ${version}`);
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [command, ...args] = process.argv.slice(2);
  const changelog = readFileSync(resolve(root, "CHANGELOG.md"), "utf8");
  if (command === "check") {
    const tagAt = args.indexOf("--tag");
    const problems = check(changelog, pluginVersion(), tagAt === -1 ? undefined : args[tagAt + 1]);
    for (const file of VERSION_FILES) {
      const version = versionIn(file);
      if (version !== pluginVersion())
        problems.push(`${file} has version ${version}, .claude-plugin/plugin.json has ${pluginVersion()}`);
    }
    if (problems.length) {
      console.error(problems.join("\n"));
      process.exit(1);
    }
    console.log(`changelog and version ${pluginVersion()} agree`);
  } else if (command === "notes") {
    const body = section(changelog, args[0] ?? "");
    if (!body) {
      console.error(`no changelog section for ${args[0]}`);
      process.exit(1);
    }
    console.log(body);
  } else {
    console.error("usage: changelog.ts check [--tag vX.Y.Z] | notes X.Y.Z");
    process.exit(1);
  }
}
