// Blocks an edit that would land in the main checkout while the session works in a linked
// worktree of the same repository. Every other case is allowed, and any error allows too.
import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { dirname, isAbsolute, resolve, sep } from "node:path";

function real(path) {
  // The file may not exist yet: resolve the nearest existing parent.
  let current = resolve(path);
  const tail = [];
  for (;;) {
    try {
      return [realpathSync.native(current), ...tail].join(sep);
    } catch {
      const parent = dirname(current);
      if (parent === current) return resolve(path);
      tail.unshift(current.slice(parent.length).replace(/^[\\/]/, ""));
      current = parent;
    }
  }
}

const fold = (path) => (process.platform === "win32" ? path.toLowerCase() : path);
const inside = (path, root) => fold(path) === fold(root) || fold(path).startsWith(fold(root) + sep);

try {
  if (process.env.DEVFLOW_ALLOW_CROSS_TREE === "1") process.exit(0);
  const input = JSON.parse(readFileSync(0, "utf8"));
  const target = input.tool_input?.file_path ?? input.tool_input?.notebook_path;
  if (!target || !input.cwd) process.exit(0);

  const listing = execFileSync("git", ["worktree", "list", "--porcelain"], { cwd: input.cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const roots = [...listing.matchAll(/^worktree (.+)$/gm)].map((match) => real(match[1].trim()));
  if (roots.length < 2) process.exit(0);

  const owner = (path) => roots.filter((root) => inside(path, root)).sort((a, b) => b.length - a.length)[0];
  const main = roots[0];
  const here = owner(real(input.cwd));
  const file = real(isAbsolute(target) ? target : resolve(input.cwd, target));
  const there = owner(file);

  if (here && there && here !== main && there === main) {
    const translated = here + file.slice(main.length);
    console.log(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "deny",
          permissionDecisionReason: `This session works in the worktree ${here}, and ${file} is in the main checkout. The same file in this worktree is ${translated}.`,
        },
      }),
    );
  }
} catch {
  // Not a git repository, git missing, unreadable input: allow.
}
