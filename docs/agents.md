# Other coding agents

The repository root is a plugin for several agents at once: each has its own manifest, and they
share `skills/`, `hooks/` and `context/`.

| Agent | Manifest | Playbooks | Working agreements | Worktree guard |
| --- | --- | --- | --- | --- |
| Claude Code | `.claude-plugin/` | yes | session-start hook | yes |
| Codex | `.codex-plugin/`, `.agents/plugins/marketplace.json` | yes | session-start hook, after you trust it with `/hooks` | yes, same trust step |
| Copilot CLI | reads `.claude-plugin/` | yes | session-start hook | yes |
| Cursor | `.cursor-plugin/`, `hooks/hooks-cursor.json` | yes | session-start hook | yes |
| OpenCode 1.x and 2.x | `.opencode/plugins/hatsdd.js` | yes | added to the system prompt | yes |
| Gemini CLI, Amp, Zed, Cline, others | none; use `install.mjs` | yes | block in `AGENTS.md` or `GEMINI.md` | no |

## Install

### Claude Code

```text
/plugin marketplace add sebesjoberg/hatsdd
/plugin install hatsdd@hatsdd
```

### Codex

```sh
codex plugin marketplace add sebesjoberg/hatsdd
```

Then install hatsdd from `/plugins`, and approve its two hooks in `/hooks`. Codex does not run
a plugin's hooks until you have reviewed them, and asks again when a hook script changes.

### Copilot CLI

```sh
copilot plugin marketplace add sebesjoberg/hatsdd
copilot plugin install hatsdd@hatsdd
```

### Cursor

Clone the repository into `~/.cursor/plugins/local/hatsdd` and reload the window. A symlink
that points outside that folder is skipped, so it has to be a real copy.

### OpenCode

In `opencode.json`, under `plugin` (1.x) or `plugins` (2.x):

```json
["hatsdd@git+https://github.com/sebesjoberg/hatsdd.git"]
```

### Everything else

```sh
npx github:sebesjoberg/hatsdd --agent gemini        # in the project folder
npx github:sebesjoberg/hatsdd --agent zed --scope user
```

`--agent` takes `codex`, `copilot`, `opencode`, `gemini`, `cursor`, `amp`, `zed`, `cline` or
`generic`. It copies the playbooks to the agent's skills folder as `hatsdd-<name>` and writes
the working agreements into a marked block in the agent's instructions file. Your own text in
that file is kept, a second run replaces the block, and `--uninstall` removes both.

## What is verified, and what is not

- **Claude Code:** everything, by the eval suite.
- **Hook payloads:** the scripts are unit-tested against each agent's payload and answer format
  as its documentation describes them (`tests/agents.test.ts`).
- **Copilot CLI:** installed from the repository with Copilot CLI 1.0.40, which registered every
  skill. No Copilot session was run, so the hooks firing there is not verified.
- **Codex, Cursor, OpenCode:** the manifests follow each agent's documentation as of December
  2026 and have not been run inside those agents. On Windows, the hook commands for Codex and
  Cursor rely on the agent expanding `${CLAUDE_PLUGIN_ROOT}` or `${CURSOR_PLUGIN_ROOT}`.
- **Models:** every number in the results was measured with Claude models. Whether another
  model needs these conventions, or follows them, is unmeasured.

## One naming difference

Only Claude Code has a plugin namespace. A playbook is `hatsdd:finish` there, `finish` in
OpenCode, and `hatsdd-finish` when installed with `install.mjs`.
