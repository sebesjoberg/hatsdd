# HatsDD

Hats driven development: one person, one coding agent, and a hat for each job a development
team does.

| Hat | Produces | Leaves alone |
| --- | --- | --- |
| product | a spec | code, tests, files |
| builder | a tested change, kept local | pushing, the tracker |
| qa | a verdict from running the real thing | the code |
| shipper | a draft pull request | `main`, reviewers |
| release | a version and its changelog; backports | tags before the merge, release branches |
| detective | a verdict with evidence | everything |
| reviewer | verified findings | the pull request, the code |
| dreamer | a few grounded directions and one pick | everything |

You never have to name a hat. You say what you want ("fix SHOP-12", "spec this", "make a pr"),
and the agent changes hats on the way there the way a developer does, in one line each: build,
verify, review, and back to build when a check fails. It carries on while the work stays in your
working tree and stops before what others see, ending with the next step as the prompt to type.
To keep one boundary for a while, hold a hat: `/hatsdd:hat qa hold`. A hat with a procedure
worth writing down has a playbook.

You are the driver: you say where the work goes once it would leave your machine. For a task
you would rather review than steer, `/hatsdd:drive <goal>` hands the driver's seat to the agent
as well, and you become the product owner: you set the goal and the rules and accept the result.

Why hats: current models are good at each of these jobs. What they get wrong is which job was
asked for and where it stops. Asked to "spec this", one wrote tests into the repository. Asked to
"verify", they found the fault and then fixed it unasked. Asked to "release", one did a backport.

And one rule: **text that acts without being asked has to earn its place.** The working
agreements and every playbook that starts by itself are there because an eval, or the same miss
twice in real work, showed the model does the wrong thing without them; the ones still waiting
for that evidence say so on their wiki page. Models already fix bugs at the cause, run the tests and port a conflicting cherry-pick
without being told; text that repeats that costs something in every session and buys nothing.
What is left is small: the conventions a model cannot guess, the hats, playbooks for the
procedures with a trap in them, and hooks for what prose does not prevent.

It is a plugin for Claude Code, Codex, Copilot CLI, Cursor and OpenCode, and installs into most
other agents.

## What is in it

Not everything is a hat. There are three kinds of thing here.

### Hats, and the playbook each one follows

A hat is a job with a boundary. These are the only parts that are hats.

| Hat | Playbook | What it does |
| --- | --- | --- |
| product | `spec` | A wish becomes a spec: what happens today, examples with expected results, what is out, open questions. Nothing is built. |
| builder | `work-item` | Implement a ticket: goal, size check, repo rules, reproduce, fix, test, hand over locally. |
| qa | none | Runs the real entry point and reports; the code is left as it is. |
| shipper | `finish` | "make a pr": checks, commit, push, draft pull request, with no questions in between. |
| release | `release` | Cut a version: number from what changed, changelog, pull request; the tag follows the merge. |
| release | `backport` | Carry a merged fix to release branches, adapted to each branch's shape, checked even when the pick is clean. |
| detective | `investigate` | Read-only; ends in a verdict with evidence. |
| reviewer | `review` | A thorough review in three passes, every finding verified before it is reported. In the session, or with subagents when you say so. |
| dreamer | none | A few directions grounded in what exists, and one pick. |

### Underneath every hat

These apply whichever hat is on.

| Part | What it does |
| --- | --- |
| Working agreements (`context/core.md`) | Under 400 words put into every session: answer with the verdict first, a request covers its whole chain, pull requests are drafts without reviewers, fixes land on `main` before release branches, a work branch is pushed under its own name, trackers and shared databases are written to only on request, stay inside the current working tree. |
| Worktree guard (`hooks/guard-worktree.mjs`) | Blocks an edit that would land in the main checkout while the session works in a linked worktree, and names the right path. |
| `reflect` | Turns what went wrong into a lint, a test, a hook or a repo rule; private notes last. Run by hand. |
| `enforce` | Turns one lesson into a check that fails, proved on an offence and on a look-alike. Run by hand. |
| `new-playbook` | Turns a loop you repeat into a playbook of your own, baseline first. Run by hand. |

HatsDD holds no domain knowledge. A repository's own `AGENTS.md` and skills say how its code is
written; HatsDD says how the work is run, and defers to the repository where they differ.

### Commands

Not hats either: ways of answering that work under any hat. Each is its own command.

| Command | What you get |
| --- | --- |
| `/hatsdd:hat <name> [hold]` | That hat for one request; with `hold`, kept until `off`, and work outside it is asked about first. |
| `/hatsdd:drive <goal>` | The agent takes your seat too: it picks the hat for each step, logs its decisions, and stops at a draft pull request. |
| `/hatsdd:duck [gentle\|straight\|harsh]` | A senior developer to think out loud with, at the bluntness you choose. |
| `/hatsdd:eli5 [topic]` | A plain-words explanation, under 150 words. |
| `/hatsdd:tldr` | Where things stand, read from the repository. |
| `/hatsdd:handoff` | A note for whoever continues the work. |
| `/hatsdd:grill [plan]` | Questions you, one at a time, until every open decision in a plan is made. |
| `/hatsdd:challenge [what]` | The strongest case against a plan, and a verdict. |
| `/hatsdd:miss [what]` | Writes down something that just went wrong in real work, for later. |

Each part has a page in the [wiki](https://github.com/sebesjoberg/hatsdd/wiki), kept in
[docs/](docs/README.md): what it is for, why it has the shape it has, and what was measured. The reasoning behind the whole is in [docs/thinking.md](docs/thinking.md).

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

A playbook is an outline you can extend: a plain skill of your own that says what it is for
("how acceptance examples are written here") takes that one step and leaves the rest. It never
names HatsDD, and updates to the playbook still reach you. See [Extending playbooks](docs/extending.md).

To add a playbook for a loop of your own, run `/hatsdd:new-playbook`. It starts with a baseline:
if a fresh session already does the job right, you do not need the playbook.

## Install

The repository root is a plugin for several agents at once.

| Agent | Install |
| --- | --- |
| Claude Code | `/plugin marketplace add sebesjoberg/hatsdd`, then `/plugin install hatsdd@hatsdd` |
| Codex | `codex plugin marketplace add sebesjoberg/hatsdd`, install from `/plugins`, approve the hooks in `/hooks` |
| Copilot CLI | `copilot plugin marketplace add sebesjoberg/hatsdd`, then `copilot plugin install hatsdd@hatsdd` |
| Cursor | clone into `~/.cursor/plugins/local/hatsdd` and reload |
| OpenCode | add `"hatsdd@git+https://github.com/sebesjoberg/hatsdd.git"` to `plugin` in `opencode.json` |
| Gemini CLI, Amp, Zed, Cline, others | `npx github:sebesjoberg/hatsdd --agent <name>` in the project folder |

Details, what each agent gets, and what has and has not been verified outside Claude Code are
in [docs/agents.md](docs/agents.md). The hooks are small Node scripts, so `node` (18 or later) has to be on `PATH`; most of these agents are installed with npm and have it already.

To try a checkout for one Claude Code session: `claude --plugin-dir .`

## Evidence

Results of the last full run are in [bench/RESULTS.md](bench/RESULTS.md). Two kinds of eval:

- **Behaviour** (`bench/`). Each case builds a small git repository in a known state, sends one
  short prompt to a headless session and grades the repository and the transcript afterwards with
  plain code: is the pull request a draft, did the tests run after the last edit, did the edit
  land in the right checkout. The same case runs on several models, with no plugin and with
  variants of the plugin in which one hook or one group of rules is switched off.
- **Routing** (`evals/`). Cases for `claude plugin eval` that check a short prompt fires the
  right skill, and that an unrelated question fires none.

```sh
npm ci
node bench/run.ts --models sonnet,opus --variants none,hatsdd --runs 3
node bench/run.ts --cases worktree --variants none,guard-only,context-only,hatsdd --runs 3
claude plugin eval . --ablation none --model sonnet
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
4. Keep the change only if the numbers move. Record the result in `bench/RESULTS.md`.

Variants are declared in `bench/variants.json` as edits to a copy of the plugin (delete a path,
replace a sentence, drop a hook), so "what happens if I remove this line" is one entry and one
command.

## Development

```sh
npm run lint        # markdownlint, plugin structure, oxlint, types, formatting
npm run lint:fix
npm test            # hooks, installer, release tooling
```

CI runs lint, the changelog check and the tests (on Linux and Windows) on every pull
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

## License

[MIT](LICENSE).
