// Cuts a release: moves [Unreleased] to a dated version section, bumps plugin.json, commits and
// tags. Pushing is left to you; the tag starts the release workflow.
//
//   npm run release -- minor        (or patch, major, or an explicit 1.2.3)
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { VERSION_FILES, isRecord, pluginVersion, section } from "./changelog.ts";

const root = resolve(import.meta.dirname, "..");
const git = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
function stop(message: string): never {
  console.error(message);
  process.exit(1);
}

const bump = process.argv[2];
const current = pluginVersion();
const [major = 0, minor = 0, patch = 0] = current.split(".").map(Number);
const steps: Record<string, string> = {
  major: `${major + 1}.0.0`,
  minor: `${major}.${minor + 1}.0`,
  patch: `${major}.${minor}.${patch + 1}`,
};
const next = (bump === undefined ? undefined : steps[bump]) ?? bump;
if (next === undefined || !/^\d+\.\d+\.\d+$/.test(next)) stop("usage: npm run release -- patch|minor|major|X.Y.Z");

if (git("status", "--porcelain") !== "") stop("the working tree is not clean");
if (git("branch", "--show-current") !== "main") stop("releases are cut from main");
if (git("tag", "--list", `v${next}`) !== "") stop(`tag v${next} already exists`);

const changelogPath = resolve(root, "CHANGELOG.md");
const changelog = readFileSync(changelogPath, "utf8");
if (!section(changelog, "Unreleased")) stop("[Unreleased] is empty: nothing to release");
const today = new Date().toISOString().slice(0, 10);
writeFileSync(changelogPath, changelog.replace("## [Unreleased]", `## [Unreleased]\n\n## [${next}] - ${today}`));

// Every manifest states the version, and so does the lock file.
type Manifest = Record<string, unknown>;
const setVersion = (file: string, edit: (json: Manifest) => void) => {
  const path = resolve(root, file);
  const text = readFileSync(path, "utf8");
  const json: unknown = JSON.parse(text);
  if (!isRecord(json)) return stop(`${file} is not a JSON object`);
  edit(json);
  const short = (match: string) => match.replace(/\s+/g, " ").replace("[ ", "[").replace(" ]", "]");
  // Keep short string arrays on one line, as the manifests are written.
  writeFileSync(
    path,
    JSON.stringify(json, null, 2).replace(/\[\n\s+"[^\]{}]*?\]/g, (match) =>
      short(match).length < 100 && !file.startsWith("package") ? short(match) : match,
    ) + "\n",
  );
  return path;
};
const paths = VERSION_FILES.map((file) => setVersion(file, (json) => (json.version = next)));
paths.push(
  setVersion("package-lock.json", (json) => {
    json.version = next;
    const rootPackage = isRecord(json.packages) ? json.packages[""] : undefined;
    if (!isRecord(rootPackage)) return stop("package-lock.json has no root package");
    rootPackage.version = next;
  }),
);

git("add", "CHANGELOG.md", ...paths);
git("commit", "-q", "-m", `Release ${next}`);
git("tag", "-a", `v${next}`, "-m", `hatsdd ${next}`);
console.log(`Released ${current} -> ${next} locally. Publish with:\n  git push --follow-tags`);
