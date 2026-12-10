# Hooks

Two scripts in [`hooks/`](../hooks). A hook runs whether or not the model thinks of it, costs no
context, and cannot be talked out of its answer, so anything that can be a hook should be one.

## Session start

[`session-start.mjs`](../hooks/session-start.mjs) prints the
[working agreements](working-agreements.md) at the start of a session, and again after the
conversation is cleared or compacted, so a long session does not lose them.

Each agent reads that text from a different key, and Claude Code reads more than one, so the
script prints exactly one: the one for the agent that started it.

**Measured**, as part of the working agreements: they only work if they are loaded, and this is
what loads them.

## Worktree guard

[`guard-worktree.mjs`](../hooks/guard-worktree.mjs) runs before an edit. It refuses one case: the
session works in a linked git worktree and the file is in the main checkout of the same
repository. The refusal names the same file inside the worktree, so the next attempt lands in
the right place. Everything else is allowed, including when git is missing or the folder is not
a repository.

Why it exists: with several worktrees of one repository, a path that comes back from a search,
a ticket or a subagent may point at the main checkout. An edit there succeeds, the tests in the
worktree still fail, and the mistake shows up much later.

Set `HATSDD_ALLOW_CROSS_TREE=1` to switch it off for a session that edits both on purpose.

**Unmeasured.** In the one-prompt cases both models translated the path themselves in every run,
so the hook never fired. It is kept as a net for long sessions, and its logic is pinned by unit
tests in [`tests/`](../tests).
