# backport

Maintaining releases: a fix that is merged on `main` is carried to release branches.

## When it runs

"cp", "cherry-pick", "backport", "fix this cp", "take this to 8.0 and 8.1", or a cherry-pick
or rebase that stopped on a conflict.

## What it does

Finds the commit on `main`. For each release line, creates a work branch from the release
branch without tracking it, picks with `-x`, resolves a conflict into the release branch's
names and files, builds and tests there even after a clean pick, and notes every place the
result differs from the original commit. The release branch itself is never pushed to.

## Why it has this shape

- **`--no-track`.** It removes the trap that [finish](finish.md) guards against at the source:
  the work branch never has the release branch as its upstream.
- **Test after a clean pick.** A pick that applies cleanly can still call something the release
  branch does not have.
- **Adaptations are listed.** A reviewer of a backport needs the differences from the reviewed
  change, not the change again.

## Evidence

**Routes.** The procedure itself is **unmeasured**: on a pick that conflicts on a test file the
release branch does not have, both models ported the fix and the test, ran the tests and left
the release branch alone in 3 of 3 runs without the playbook. The measured failure in this area
is the push, covered by [finish](finish.md).

## Make it yours

Branch naming and which release lines are maintained belong in the repository's `AGENTS.md`.
