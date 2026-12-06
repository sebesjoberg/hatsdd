# Contributing

## The one rule

A line, a playbook or a hook goes in only with an eval case that fails without it. A change that
removes text needs the opposite: the cases still pass without it.

## Changing what the plugin says

1. Write or pick the case in `evals/cases.mjs` (behaviour) or `plugins/devflow/evals/` (routing).
2. Run it without the plugin: `npm run eval -- --variants none --cases <case>`. If it passes,
   the change is not needed.
3. Make the change, then run `npm run eval -- --variants none,devflow --cases <case>` on both
   models. To test one part, add a variant to `evals/variants.json`.
4. Add a line under `[Unreleased]` in `CHANGELOG.md`. CI fails a pull request that changes
   `plugins/` or the installer without one.
5. Update `docs/results.md` when a number in it changed.

Eval runs start real model sessions and cost money: about 0.07 USD a run on Sonnet and 0.18 USD
on Opus.

## Checks

| Command | What it checks |
| --- | --- |
| `npm run lint` | Markdown style, plugin manifests, skill frontmatter, links, `claude plugin validate` when the CLI is installed |
| `npm test` | The hooks, the installer and the release tooling |
| `node tools/changelog.mjs check` | The plugin version has a changelog section |

CI runs all three on every pull request, the tests on Linux, Windows and macOS.

## Releasing

1. On a clean `main`, run `npm run release -- patch` (or `minor`, `major`, or a version). It
   moves `[Unreleased]` into a dated section, sets the version in `plugin.json`, commits and
   tags.
2. `git push --follow-tags`. The tag starts the release workflow, which reruns the checks,
   confirms that the tag, `plugin.json` and the changelog agree, and publishes a GitHub release
   with that changelog section as its notes.

Versions: a change to what a playbook or a working agreement tells the agent to do is a minor
version; a fix that changes no instruction is a patch; removing a playbook or changing a default
to its opposite is a major version.
