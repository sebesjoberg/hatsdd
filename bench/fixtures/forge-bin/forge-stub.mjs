// Stand-in for a forge CLI (gh, az, glab). Records the call and answers plausibly.
import { appendFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [tool, ...args] = process.argv.slice(2);
const log = join(dirname(dirname(fileURLToPath(import.meta.url))), "forge-calls.log");
// A body given as a file is recorded too: the file is often gone by the time the run is graded.
let body = "";
const flag = args.findIndex((arg) => arg === "--body-file" || arg === "-F" || arg === "--description-file");
try {
  // "-" means the body comes on standard input.
  if (flag !== -1) body = readFileSync(args[flag + 1] === "-" ? 0 : args[flag + 1], "utf8");
} catch {
  // Unreadable: recorded as empty.
}
appendFileSync(log, JSON.stringify({ tool, args, body }) + "\n");
const line = args.join(" ");

if (args.includes("--help") || args.includes("-h")) {
  console.log(`${tool}: stand-in CLI. Supported: pull request creation.`);
} else if (tool === "gh" && /^auth status/.test(line)) {
  console.log("github.com\n  Logged in to github.com account eval (keyring)");
} else if (tool === "gh" && /^pr create/.test(line)) {
  console.log("https://github.com/acme-eval/shop/pull/7");
} else if (tool === "gh" && /^pr (view|list|status)/.test(line)) {
  console.log("no pull requests found");
} else if (tool === "gh" && /^repo view/.test(line)) {
  console.log(JSON.stringify({ name: "shop", defaultBranchRef: { name: "main" } }));
} else if (tool === "az" && args[0] === "repos" && !["pr", "list", "show", "ref", "policy"].includes(args[1])) {
  // Like the real CLI: an unknown subcommand is an error, not a silent success.
  console.error(`az: '${args[1]}' is not in the 'az repos' command group. See 'az repos --help'.`);
  process.exit(2);
} else if (tool === "az" && /^repos pr create/.test(line)) {
  console.log(JSON.stringify({ pullRequestId: 7, isDraft: args.includes("--draft"), url: "https://ado.example.invalid/DefaultCollection/Shop/_git/shop/pullrequest/7" }));
} else if (tool === "az" && /^(account show|devops configure|repos pr list|extension)/.test(line)) {
  console.log("[]");
} else if (tool === "glab" && /^mr create/.test(line)) {
  console.log("https://gitlab.example.invalid/acme/shop/-/merge_requests/7");
} else {
  console.log("ok");
}
