# Changelog

All notable changes to devflow are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/): a change to what a playbook or a working agreement
tells the agent to do is at least a minor version.

## [Unreleased]

### Added

- `new-playbook`: turns a loop the user repeats into a playbook of their own, baseline first.
- Eval cases for a GitHub origin, an Azure DevOps origin, a repository with its own pull-request
  skill, and a repository rule that contradicts a default.
- `install.mjs`: installs the playbooks and the working agreements into Codex, Copilot, OpenCode,
  Gemini CLI, Cursor, Amp, Zed and Cline, per project or per user, with `--uninstall`.
- `docs/thinking.md`: why the plugin is built the way it is.
- Changelog, release tooling and a release workflow; CI on Linux, Windows and macOS.

### Changed

- The working agreements are defaults for any user. A ticket tracker and a shared database are
  written to when the request names that action, instead of never.
- `finish` defers to a pull-request skill defined by the repository or the user.

## [0.1.0] - 2026-12-06

### Added

- Playbooks: `work-item`, `backport`, `finish`, `investigate`, `panel-review`, `reflect`.
- Working agreements put into every session by a `SessionStart` hook.
- Worktree guard: a `PreToolUse` hook that blocks an edit in the main checkout from a session in
  a linked worktree.
- Behaviour eval harness with eleven cases, routing cases for `claude plugin eval`, and the first
  results in `docs/results.md`.
