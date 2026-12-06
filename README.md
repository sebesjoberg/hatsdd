# devflow

A working method for ticket-driven development with Claude Code, packaged as a plugin.

It differs from the frameworks it borrows from in one rule: **nothing stays in the plugin unless
an eval shows it changes what the model does.** Current models already fix bugs at the cause, run
the tests and port a conflicting cherry-pick without being told. Text that repeats that is a cost
in every session and a benefit in none. What is left is small: the conventions a model cannot
guess, playbooks for the loops that repeat, and hooks for the mistakes prose does not prevent.

## What is in it

| Part | What it does |
| --- | --- |
| Working agreements (`context/core.md`) | About 250 words put into every session by a `SessionStart` hook: answer with the verdict first, a request covers its whole chain, pull requests are drafts without reviewers, fixes land on `main` before release branches, trackers and shared databases are written to only on request, stay inside the current working tree. |
| `work-item` | Implement a ticket: goal, size check, repo rules, reproduce, fix, test, hand over locally. |
| `backport` | Carry a merged fix to release branches, adapted to each branch's shape, checked even when the pick is clean. |
| `finish` | "make a pr": checks, commit, push, draft pull request, with no questions in between. |
| `investigate` | Read-only; ends in a verdict with evidence. |
| `panel-review` | Three independent reviewers on at least two models; every finding verified before it is reported. |
| `reflect` | Turns a correction into a lint, a test, a hook or a repo rule; private notes last. Run by hand. |
| `new-playbook` | Turns a loop you repeat into a playbook of your own, baseline first. Run by hand. |
| Worktree guard (`hooks/guard-worktree.mjs`) | Blocks an edit that would land in the main checkout while the session works in a linked worktree, and names the right path. |

The plugin holds no domain knowledge. A repository's own `AGENTS.md` and skills say how its code
is written; devflow says how the work is run, and defers to the repository where they differ.

Why it is built this way is in [docs/thinking.md](docs/thinking.md).

## Making it yours

It works with no configuration. Every working agreement is a default, chosen as the safe side of
a choice that is hard to undo, and you change one by saying so where you already write
instructions:

```markdown
<!-- AGENTS.md or CLAUDE.md, in the repository or in ~/.claude -->
- Pull requests are opened ready for review, with reviewer `alice`.
- Close the ticket when its pull request is opened.
```

A repository rule wins over the default; an eval case checks that it does. A skill the
repository defines for the same job (its own pull-request skill, say) replaces the playbook
here.

To add a playbook for a loop of your own, run `/devflow:new-playbook`. It starts with a baseline:
if a fresh session already does the job right, you do not need the playbook.

## Install

### Claude Code

```text
/plugin marketplace add sebesjoberg/devflow
/plugin install devflow@devflow
```

Or load a checkout for one session:

```sh
claude --plugin-dir ./plugins/devflow
```

The hooks need Node 22 or later on `PATH`.

### Other coding agents

The playbooks are plain [Agent Skills](https://agentskills.io) and the working agreements are
plain text, so they install anywhere that reads both. From a checkout of this repository:

```sh
node install.mjs --agent codex --dir ~/code/my-project     # one project
node install.mjs --agent codex,copilot --scope user        # every project of yours
node install.mjs --agent codex --dir ~/code/my-project --uninstall
```

Without a checkout: `npx github:sebesjoberg/devflow --agent codex`, run in the project folder.

| `--agent` | Playbooks go to | Working agreements go to (project / user) |
| --- | --- | --- |
| `codex` | `.agents/skills` | `AGENTS.md` / `~/.codex/AGENTS.md` |
| `copilot` | `.agents/skills` | `AGENTS.md` / `~/.copilot/copilot-instructions.md` |
| `opencode` | `.agents/skills` | `AGENTS.md` / `~/.config/opencode/AGENTS.md` |
| `gemini` | `.agents/skills` | `GEMINI.md` / `~/.gemini/GEMINI.md` |
| `cursor` | `.agents/skills` | `AGENTS.md` / none, project scope only |
| `amp` | `.agents/skills` | `AGENTS.md` / `~/.config/amp/AGENTS.md` |
| `zed` | `.agents/skills` | `AGENTS.md` / `~/.config/zed/AGENTS.md` |
| `cline` | `.cline/skills` | `AGENTS.md` / `~/.agents/AGENTS.md` |
| `generic` | `.agents/skills` | `AGENTS.md` / none |

What the installer does and does not do:

- The playbooks are installed as `devflow-<name>` (`devflow-finish`, `devflow-backport`, ...),
  because only Claude Code has a plugin namespace.
- The working agreements go into a marked block. Your own text in the file is kept, a second run
  replaces the block, and `--uninstall` removes the block and the `devflow-*` skills only.
- `--dry-run` prints what would be written.
- The worktree guard hook is installed in Claude Code only.

The paths come from each agent's documentation as of December 2026. The evidence does not carry
over: every number in [docs/results.md](docs/results.md) was measured with Claude models in
Claude Code. On another agent the conventions are the same text, but whether its model needs
them, or follows them, is unmeasured.

## Evidence

Results of the last full run are in [docs/results.md](docs/results.md). Two kinds of eval:

- **Behaviour** (`evals/`). Each case builds a small git repository in a known state, sends one
  short prompt to a headless session and grades the repository and the transcript afterwards with
  plain code: is the pull request a draft, did the tests run after the last edit, did the edit
  land in the right checkout. The same case runs on several models, with no plugin and with
  variants of the plugin in which one hook or one group of rules is switched off.
- **Routing** (`plugins/devflow/evals/`). Cases for `claude plugin eval` that check a short
  prompt fires the right skill, and that an unrelated question fires none.

```sh
npm ci
node evals/run.mjs --models sonnet,opus --variants none,devflow --runs 3
node evals/run.mjs --cases worktree --variants none,guard-only,context-only,devflow --runs 3
claude plugin eval plugins/devflow --ablation none --model sonnet
```

A behaviour run starts real sessions that can run shell commands in a temporary folder, on your
account and at your cost; a run of the full matrix is roughly a hundred sessions. Runs leave out
your own settings, plugins and instruction files, so they measure the plugin and not your setup.

### Changing the plugin

1. Write the case first, and run it with `--variants none`. If the model already passes, the rule
   is not needed.
2. Add the rule in its shortest form: a positive instruction with a condition the model can
   observe. Prefer a hook, a lint or a test over a sentence.
3. Run the case with and without the change, three runs or more per model.
4. Keep the change only if the numbers move. Record the result in `docs/results.md`.

Variants are declared in `evals/variants.json` as edits to a copy of the plugin (delete a path,
replace a sentence, drop a hook), so "what happens if I remove this line" is one entry and one
command.

## Development

```sh
npm run lint        # markdownlint, plugin structure checks, `claude plugin validate`
npm run lint:fix
npm test            # hooks, installer, release tooling
```

CI runs lint, the changelog check and the tests (on Linux, Windows and macOS) on every pull
request. The evals are run by hand: they cost money and need a signed-in Claude Code.

How to propose a change and how releases are cut is in [CONTRIBUTING.md](CONTRIBUTING.md); what
changed in each version is in [CHANGELOG.md](CHANGELOG.md).

## Sources

The mechanisms were chosen after reading these projects; the text here is written from scratch.

- [pstack](https://github.com/cursor/plugins): principles as short leaves, run-proven adversarial
  review, the ladder from prose to enforced structure, blinded ablation of prompt text.
- [superpowers](https://github.com/obra/superpowers): testing skill text against a no-guidance
  control, and its finding that short positive recipes beat prohibitions on current models.
- [mattpocock/skills](https://github.com/mattpocock/skills): hand-fired skills that cost no
  context, checkable completion criteria.
- [BMAD-METHOD](https://github.com/bmad-code-org/BMAD-METHOD): size-based routing, and a reviewer
  that gets the diff but not the author's reasoning.
- [gstack](https://github.com/garrytan/gstack): "if a fresh session does it right without the
  line, add nothing".
- GSD and gstack: path guards as `PreToolUse` hooks.
