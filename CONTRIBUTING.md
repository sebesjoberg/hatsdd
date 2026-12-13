# Contributing

Ideas, fixes and new playbooks are welcome. An issue describing a prompt you type often and
what went wrong is already a useful contribution: it is exactly what a new eval case is made
from.

## What needs evidence, and what does not

HatsDD tries to stay small, so text that acts without being asked has to show that it helps.

| Change | What it needs |
| --- | --- |
| A line in the working agreements, a playbook that starts on its own, a hook | An eval case that fails without it and passes with it, or a miss seen twice in real work (`/hatsdd:miss`) with a case to follow |
| Removing such text | The cases still pass without it |
| A command you run by hand (`duck`, `eli5`, ...) | Nothing; try it and see if you like the answers |
| Docs, tests, tooling, support for another agent | Nothing beyond the usual checks |

If you have an idea and no way to run the evals, open the pull request anyway and say so. The
runs start real model sessions (about 0.07 USD each on Sonnet and 0.18 USD on Opus), and a
maintainer can run them for you.

## Trying a change to what the plugin says

1. Write or pick the case in `bench/cases.ts` (behaviour) or `evals/` (routing).
2. Run it without the plugin: `npm run eval -- --variants none --cases <case>`. If it already
   passes, the model does not need the change, which is good news and saves you the work.
3. Make the change and run `npm run eval -- --variants none,hatsdd --cases <case>` on both
   models. To test one part on its own, add a variant to `bench/variants.json`.
4. Add a line under `[Unreleased]` in `CHANGELOG.md`.
5. Update `bench/RESULTS.md` and the part's wiki page if a number changed.

## Checks

| Command | What it checks |
| --- | --- |
| `npm run lint` | Markdown style, plugin manifests, skill frontmatter, links, `claude plugin validate` when the CLI is installed; then oxlint, the type check (`tsc --noEmit`) and the format check (oxfmt) on the code |
| `npm test` | The hooks, the installer and the release tooling |
| `node tools/changelog.ts check` | Every manifest has the same version, and it has a changelog section |

CI runs all three on every pull request, the tests on Linux and Windows, and reminds you about
the changelog when the plugin or the installer changed.

## Releasing

1. On a clean `main`, run `npm run release -- patch` (or `minor`, `major`, or a version). It
   moves `[Unreleased]` into a dated section, sets the version in every manifest, commits and
   tags.
2. `git push --follow-tags`. The tag starts the release workflow, which reruns the checks,
   confirms that the tag, the manifests and the changelog agree, and publishes a GitHub release
   with that changelog section as its notes.

Versions: a change to what a playbook or a working agreement tells the agent to do is a minor
version; a fix that changes no instruction is a patch; removing a playbook or changing a default
to its opposite is a major version.
