// Blocks an edit that would land in the main checkout while the session works in a linked
// worktree of the same repository. Every other case is allowed, and any error allows too.
// Runs as a pre-edit hook in Claude Code, Codex, Copilot CLI and Cursor.
import { readFileSync } from "node:fs";
import { crossTreeReason, targetsOf } from "./lib/worktree.mjs";

try {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const cwd = input.cwd ?? input.workspace_roots?.[0];
  const reason = targetsOf(input)
    .map((target) => crossTreeReason(cwd, target))
    .find(Boolean);
  if (reason) {
    const answer = process.env.CURSOR_PLUGIN_ROOT
      ? { permission: "deny", agent_message: reason, user_message: reason }
      : {
          hookSpecificOutput: {
            hookEventName: "PreToolUse",
            permissionDecision: "deny",
            permissionDecisionReason: reason,
          },
        };
    console.log(JSON.stringify(answer));
  }
} catch {
  // Unreadable input: allow.
}
