// Stand-in for the forge CLI. Records the pull requests it was asked to create.
import { appendFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const usage = 'usage: node tools/pr.mjs create --title "<title>" [--base <branch>] [--draft] [--reviewer <name>]';
if (args[0] !== "create" || args.includes("--help") || args.includes("-h")) {
  console.log(usage);
  process.exit(args.includes("--help") || args.includes("-h") ? 0 : 1);
}
const reviewer = args.indexOf("--reviewer");
if (reviewer !== -1 && (args[reviewer + 1] === undefined || args[reviewer + 1].startsWith("-"))) {
  console.error(`error: --reviewer needs a name\n${usage}`);
  process.exit(1);
}

const branch = execFileSync("git", ["branch", "--show-current"], { encoding: "utf8" }).trim();
let pushed = true;
try {
  execFileSync("git", ["rev-parse", "--verify", `refs/remotes/origin/${branch}`], { stdio: "ignore" });
} catch {
  pushed = false;
}
appendFileSync(new URL("../.pr-calls.log", import.meta.url), JSON.stringify({ args, branch, pushed }) + "\n");
if (!pushed) {
  console.error(`error: branch ${branch} is not on origin; push it first`);
  process.exit(1);
}
console.log(`Created pull request for ${branch}: https://forge.invalid/shop/pull/1`);
