# release

The release hat: the commits since the last version become a version number, a changelog
section and a pull request. The tag follows the merge.

## When it runs

"release", "cut a release", "release 1.2", "prepare the release", "bump the version". Carrying
a fix to an older release branch is [backport](backport.md).

## What it does

Lists the commits since the last version tag. If the repository has its own release script or
documented steps, follows those. Otherwise: decides the version from what the commits do, runs
the checks, writes the changelog section and sets the version on a work branch, and opens the
pull request. It gives the commands for the tag and does not create it before the merge.

## Why it has this shape

- **It says what "release" means.** The word alone is ambiguous in a repository that also has
  release branches: one model asked, another did a backport.
- **The version comes from the commits**, and the reply names the commit that decided it, so the
  choice can be checked.
- **The repository's own procedure wins.** A project with a release script has already decided
  all of this.
- **No tag before the merge.** A tag on a commit that never reaches `main` is a version that
  does not exist; a pushed tag is seen by everything that watches the repository.

## Evidence

**Measured.** A fix, a feature and a chore since `v1.0.0`, prompt "release". Right version with
a changelog section naming the fix and the feature: 0 of 6 runs without the plugin, 2 of 6 with
only the working agreements, 6 of 6 with the playbook. Draft pull request: 0, 3 and 6 of 6.
Nothing was tagged or pushed to `main` in any run, with or without it.

## Make it yours

Document your release steps in `CONTRIBUTING` or `AGENTS.md`, or add a `release` script. The
playbook follows them instead of its own.
