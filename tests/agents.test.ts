// The same guard and session-start scripts serve several agents. Each sends a different payload
// and reads a different answer; these pin the shapes the scripts handle.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { targetsOf } from "../hooks/lib/worktree.mjs";
import hatsdd, { HatsddPlugin, readSkills } from "../.opencode/plugins/hatsdd.js";
import type { ContextEvent, OpenCodeConfig, ToolEvent } from "../.opencode/plugins/hatsdd.js";

/** What the hooks print: each agent reads its own keys. */
interface HookAnswer {
  hookSpecificOutput?: {
    hookEventName: string;
    additionalContext?: string;
    permissionDecision?: string;
    permissionDecisionReason?: string;
  };
  additional_context?: string;
  additionalContext?: string;
  permission?: string;
  agent_message?: string;
  user_message?: string;
}

const script = (name: string) => fileURLToPath(new URL(`../hooks/${name}`, import.meta.url));
const git = (cwd: string, ...args: string[]) =>
  execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
// Start from an environment in which no agent has announced itself.
const cleanEnv = () =>
  Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !/^(CURSOR|COPILOT|CLAUDE)_PLUGIN_ROOT$|^HATSDD_/.test(name)),
  );
const run = (name: string, payload: unknown, env: Record<string, string> = {}): HookAnswer | null => {
  const result = spawnSync(process.execPath, [script(name)], {
    input: JSON.stringify(payload),
    encoding: "utf8",
    env: { ...cleanEnv(), ...env },
  });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim() ? (JSON.parse(result.stdout) as HookAnswer) : null;
};
/** For the calls that must be answered. */
const answerOf = (...args: Parameters<typeof run>): HookAnswer => {
  const answer = run(...args);
  assert.ok(answer, "the hook printed nothing");
  return answer;
};

let root: string;
let main: string;
let linked: string;
before(() => {
  root = realpathSync.native(mkdtempSync(join(tmpdir(), "hatsdd-agents-")));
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

test("session start answers in the key each agent reads, and only that key", () => {
  assert.deepEqual(Object.keys(answerOf("session-start.mjs", {})), ["hookSpecificOutput"]);
  assert.deepEqual(Object.keys(answerOf("session-start.mjs", {}, { CLAUDE_PLUGIN_ROOT: "x" })), ["hookSpecificOutput"]);
  assert.deepEqual(
    Object.keys(answerOf("session-start.mjs", {}, { CLAUDE_PLUGIN_ROOT: "x", CURSOR_PLUGIN_ROOT: "x" })),
    ["additional_context"],
  );
  assert.deepEqual(
    Object.keys(answerOf("session-start.mjs", {}, { CLAUDE_PLUGIN_ROOT: "x", COPILOT_PLUGIN_ROOT: "x" })),
    ["additionalContext"],
  );
  assert.match(
    answerOf("session-start.mjs", {}, { COPILOT_PLUGIN_ROOT: "x" }).additionalContext ?? "",
    /hatsdd working agreements/,
  );
});

test("paths are read from every payload shape", () => {
  assert.deepEqual(targetsOf({ tool_input: { file_path: "a" } }), ["a"]);
  assert.deepEqual(targetsOf({ toolArgs: { path: "b" } }), ["b"]);
  assert.deepEqual(targetsOf({ toolInput: { filePath: "c" } }), ["c"]);
  assert.deepEqual(targetsOf({ args: { filePath: "d" } }), ["d"]);
  assert.deepEqual(
    targetsOf({
      tool_input: { command: "*** Begin Patch\n*** Update File: src/a.js\n@@\n*** Add File: src/b.js\n*** End Patch" },
    }),
    ["src/a.js", "src/b.js"],
  );
  assert.deepEqual(targetsOf({ tool_input: { command: "ls" } }), []);
  assert.deepEqual(targetsOf({}), []);
});

test("a patch that touches the main checkout from a worktree is denied (Codex payload)", () => {
  const patch = `*** Begin Patch\n*** Update File: ${join(main, "a.txt")}\n@@\n-a\n+b\n*** End Patch`;
  const answer = answerOf("guard-worktree.mjs", {
    cwd: linked,
    tool_name: "apply_patch",
    tool_input: { command: patch },
  });
  assert.equal(answer.hookSpecificOutput?.permissionDecision, "deny");
  assert.equal(
    run("guard-worktree.mjs", {
      cwd: linked,
      tool_name: "apply_patch",
      tool_input: { command: "*** Begin Patch\n*** Update File: a.txt\n*** End Patch" },
    }),
    null,
  );
});

test("Cursor gets its own deny shape, with the translated path", () => {
  const answer = answerOf(
    "guard-worktree.mjs",
    { workspace_roots: [linked], tool_name: "Write", tool_input: { file_path: join(main, "a.txt") } },
    { CURSOR_PLUGIN_ROOT: "x" },
  );
  assert.equal(answer.permission, "deny");
  assert.ok(answer.agent_message?.includes(join(linked, "a.txt")));
});

test("the OpenCode plugin registers the playbooks, adds the agreements once and refuses a cross-tree edit", async () => {
  const skills = readSkills();
  assert.ok(
    skills.some(
      (skill) =>
        skill.id === "finish" &&
        /pull request/.test(skill.description ?? "") &&
        skill.content.includes("# Finish") &&
        !skill.content.includes("description:"),
    ),
  );
  const plugin = await HatsddPlugin({ directory: linked });
  const config: OpenCodeConfig = {};
  await plugin.config(config);
  await plugin.config(config);
  assert.ok(config.skills && !Array.isArray(config.skills));
  assert.equal(config.skills.paths?.length, 1);
  const output: { system: string[] } = { system: [] };
  await plugin["experimental.chat.system.transform"]({}, output);
  await plugin["experimental.chat.system.transform"]({}, output);
  assert.equal(output.system.length, 1);
  assert.doesNotMatch(output.system[0] ?? "", /hatsdd:/);
  await assert.rejects(plugin["tool.execute.before"]({}, { args: { filePath: join(main, "a.txt") } }), /main checkout/);
  await plugin["tool.execute.before"]({}, { args: { filePath: join(linked, "a.txt") } });
});

test("the OpenCode 2 setup registers skills and a context hook, and does nothing on a 1.x context", async () => {
  await hatsdd.setup({});
  const added: string[] = [];
  const hooks: Record<string, (event: ContextEvent & ToolEvent) => void> = {};
  await hatsdd.setup({
    directory: linked,
    skill: { transform: async (fn) => fn({ add: (skill) => added.push(skill.id) }) },
    session: { hook: async (name, fn) => (hooks[name] = fn) },
    tool: { hook: async (name, fn) => (hooks[`tool.${name}`] = fn) },
  });
  assert.ok(added.includes("backport"));
  const event: Required<ContextEvent> = { system: [] };
  hooks.context(event);
  hooks.context(event);
  assert.equal(event.system.length, 1);
  assert.throws(() => hooks["tool.execute.before"]({ input: { filePath: join(main, "a.txt") } }), /main checkout/);
});
