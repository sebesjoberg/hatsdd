// The worktree guard is a safety net the behaviour evals do not trigger (the models kept to the
// right checkout on their own), so its logic is pinned here.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const hook = fileURLToPath(new URL("../hooks/guard-worktree.mjs", import.meta.url));
let root: string;
let main: string;
let linked: string;

interface Decision {
  permissionDecision: string;
  permissionDecisionReason: string;
}

const git = (cwd: string, ...args: string[]) =>
  execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

function run(cwd: string, filePath: string, env: Record<string, string> = {}): Decision | null {
  const result = spawnSync(process.execPath, [hook], {
    input: JSON.stringify({ cwd, tool_name: "Edit", tool_input: { file_path: filePath } }),
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
  assert.equal(result.status, 0);
  return result.stdout.trim()
    ? (JSON.parse(result.stdout) as { hookSpecificOutput: Decision }).hookSpecificOutput
    : null;
}

before(() => {
  root = realpathSync.native(mkdtempSync(join(tmpdir(), "hatsdd-guard-")));
  main = join(root, "repo");
  linked = join(root, "repo-ticket");
  git(root, "init", "-q", "-b", "main", main);
  git(main, "config", "user.name", "Test");
  git(main, "config", "user.email", "test@example.invalid");
  writeFileSync(join(main, "a.txt"), "a\n");
  git(main, "add", "-A");
  git(main, "commit", "-q", "-m", "init");
  git(main, "worktree", "add", "-q", "-b", "dev/ticket", linked, "main");
});

after(() => rmSync(root, { recursive: true, force: true, maxRetries: 3 }));

test("denies an edit in the main checkout from a linked worktree and names the right path", () => {
  const output = run(linked, join(main, "a.txt"));
  assert.ok(output, "the guard allowed the edit");
  assert.equal(output.permissionDecision, "deny");
  assert.ok(output.permissionDecisionReason.includes(join(linked, "a.txt")));
});

test("allows an edit inside the linked worktree, by absolute or relative path", () => {
  assert.equal(run(linked, join(linked, "a.txt")), null);
  assert.equal(run(linked, "a.txt"), null);
  assert.equal(run(linked, join(linked, "new", "b.txt")), null);
});

test("allows a session in the main checkout to edit a linked worktree", () => {
  assert.equal(run(main, join(linked, "a.txt")), null);
});

test("allows a file outside every checkout", () => {
  assert.equal(run(linked, join(root, "notes.txt")), null);
});

test("allows everything when the override is set", () => {
  assert.equal(run(linked, join(main, "a.txt"), { HATSDD_ALLOW_CROSS_TREE: "1" }), null);
});

test("allows when the directory is not a git repository", () => {
  assert.equal(run(root, join(root, "x.txt")), null);
});
