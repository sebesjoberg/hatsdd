---
name: backport
description: >-
  Carry a fix that is merged on main to one or more release branches. Use for
  "cp", "cherry-pick", "backport", "fix this cp", "take this to 8.0 and 8.1",
  "port to the release branch", and for a cherry-pick or rebase that stopped
  on a conflict.
---

# Backport

1. **Source.** Find the commit on `main`. If the fix is not merged there yet, say so: the
   backport follows the merge.
2. **Branch.** For each release line, a work branch `dev/<ticket>-on-<version>` from
   `origin/release/<version>`, created with `--no-track` so that its upstream is not the
   release branch. Several lines at once: one worktree per line.
3. **Pick** with `git cherry-pick -x <sha>`.
4. **Conflict.** Resolve into the release branch's shape: its names, its paths, its APIs. A test
   whose file does not exist there is ported into the test file that covers the same code. A
   file the release branch does not have comes along only when the fix needs it.
5. **Check, also after a clean pick.** Build and run the tests on the release branch. A pick
   that applies cleanly can still call something the release branch does not have.
6. **Note every adaptation**: each place the result differs from the commit on `main`, and why.
7. **Leave it local** on the work branch. The release branch itself is never pushed to; a pull
   request with the release branch as base is opened when the user asks for one, and its
   description lists the adaptations. A backport of an already reviewed change needs no new
   review.
8. **Report per release line:** clean or adapted, the check and its result, the adaptations.
