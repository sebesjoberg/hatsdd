# Changelog

All notable changes to HatsDD are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/): a change to what a playbook or a working agreement
tells the agent to do is at least a minor version.

## [Unreleased]

## [0.6.0] - 2026-12-17

### Added

- Working agreement for code that gets extended: a new case goes into a function of its own, a
  repeated block is extracted, and touched functions are reread before the work is called done.
  On SlopCodeBench (Opus 5.5, five problems, two runs) erosion fell from 0.75 to 0.32 and 0.25
  with the same tests passing and the same cost.

### Changed

- The agent changes hats, not the user. A request moves through the hats its goal needs with one
  line at each change, carries on while the work stays in the working tree, and stops at the goal
  or before what others see (push, pull request, tracker, tag), ending with the next step as the
  prompt to type. Spec, work-item, investigate and review end that way, and go on into the next
  playbook when the request already asked for it. Unmeasured: the bench has no case with more
  than one turn yet.
- `/hatsdd:hat <name>` steers the request it comes with instead of the rest of the session; a
  later request for another job moves on with one line. `/hatsdd:hat <name> hold` keeps the old
  behaviour: the hat stays until `off`, and work outside it is asked about first.

## [0.5.0] - 2026-12-15

### Added

- `/hatsdd:enforce`: a lesson that keeps coming back becomes a check that fails, proved on an
  offence and on a look-alike. `reflect` points at it. Bench cases `enforce` and
  `enforce-command`.
- Bench case `chain`: one request that asks to think, pick and then build is built, with and
  without the plugin.
- Playbooks can be extended: a plain skill that says what it is for takes that step of a
  playbook and leaves the rest, without naming the plugin. Documented in `docs/extending.md`,
  offered by `new-playbook`, and measured by the bench cases `extends` and `extends-plain`.

## [0.4.0] - 2026-12-14

### Added

- Command `drive`: the agent chooses the hat for each step of a large goal, logs its decisions
  and stops at a draft pull request. Each drive has its own file, `.hatsdd/drives/<id>.md`.

## [0.3.0] - 2026-12-14

### Added

- Command `grill`: questions the user about a plan until every open decision in it is made.
- MIT license.
- The GitHub wiki is published from `docs/` by a workflow.

### Fixed

- The installer did nothing, without an error, when started through `npx` on Linux and macOS.
- A reinstall removes skills that an earlier version installed under a name that no longer
  exists.
- Skills installed into other agents no longer carry Claude Code's argument placeholder.

### Changed

- `review` also covers files the user names when there is no diff; `finish` names the ticket
  in the commit only when there is one.
- The README and the wiki index separate the hats from what applies under every hat and from
  the commands.

## [0.2.0] - 2026-12-14

### Added

- Hats: the playbooks are organised by the job they do in a team (product, builder, qa, shipper,
  release, detective, reviewer, dreamer). `/hatsdd:hat <name>` holds one for the session.
- Playbooks `spec` (a wish becomes a spec, nothing is built) and `release` (version, changelog,
  pull request; the tag follows the merge).
- Commands `duck`, `eli5`, `tldr`, `handoff`, `challenge` and `miss`. A miss recorded twice in
  real work counts as evidence for a rule.
- Native plugin files for Codex, Cursor and OpenCode; Copilot CLI installs the Claude Code
  plugin. `install.mjs` covers Gemini CLI, Amp, Zed, Cline and others.
- `new-playbook`: turns a loop the user repeats into a playbook of their own, baseline first.
- A wiki under `docs/` with a page for each part.
- Changelog, release tooling and a release workflow; CI on Linux and Windows, and the hooks on
  Node 18.

### Changed

- Renamed from devflow to HatsDD. Skills are now `hatsdd:<name>`, and the override variable is
  `HATSDD_ALLOW_CROSS_TREE`.
- The repository root is the plugin. The behaviour harness moved to `bench/`, with its results
  in `bench/RESULTS.md`.
- The safe push form is part of the working agreements, so it holds when `finish` does not
  start. The branch is pushed under the name it already has.
- The working agreements are defaults for any user. A ticket tracker and a shared database are
  written to when the request names that action, instead of never.
- `panel-review` is now `review`: three passes in the session, or with subagents when asked.
- `finish` defers to a pull-request skill defined by the repository or the user.
- The hooks need Node 18, not 22.
- The harness, the tooling and the tests are TypeScript, run directly by Node (22.18 or newer) with
  no build step; oxlint and oxfmt check the code. The hooks and the installer stay plain JavaScript.

## [0.1.0] - 2026-12-06

### Added

- Playbooks: `work-item`, `backport`, `finish`, `investigate`, `panel-review`, `reflect`.
- Working agreements put into every session by a `SessionStart` hook.
- Worktree guard: a `PreToolUse` hook that blocks an edit in the main checkout from a session in
  a linked worktree.
- Behaviour eval harness with eleven cases, routing cases for `claude plugin eval`, and the first
  results in `bench/RESULTS.md`.
