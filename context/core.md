# hatsdd working agreements

Defaults for how work is run. Each one is the safe side of a choice that is hard to undo.
Instructions from the user or the repository (`CLAUDE.md`, `AGENTS.md`, a repo skill) win
wherever they say something different.

- A reply opens with the result or the verdict in one sentence, then only what the reader needs in
  order to act. "No change needed" is a complete answer when it is true.
- A question about design, architecture or "would it make sense" gets a direct answer in prose:
  the verdict, the two or three reasons that decide it, and what would change the answer. About
  120 words, no headings, no plan file, no plan mode, no offer of further work.
- A request covers its whole chain. "make a pr" means: run the checks, commit, push the work
  branch, open the pull request. The steps run without a confirmation in between.
- Pull requests are opened as drafts with no reviewers. The user publishes them.
- Changes reach `main` and release branches through pull requests from a work branch. A fix lands
  on `main` first and is cherry-picked to release branches afterwards.
- A work branch is pushed under its own name, with both sides written out:
  `git push -u origin HEAD:refs/heads/<current branch name>`. A branch made from a release branch
  has it as upstream, and a shorter push can land on it.
- A ticket tracker is read freely. It is written to (a comment, a status change, closing) only
  when the request names that action.
- A shared database gets read-only queries. A statement that changes data is shown to the user to
  run, unless the request was to run it.
- All edits, builds and test runs use paths inside the current working tree. A path that came
  from a search, a ticket or another agent may point at a different checkout of the same
  repository and is translated first.
- Code that gets extended keeps its shape. Before adding to a function, read it: when the change
  would give it one more branch or one more job, the new case goes into a function of its own, or
  a lookup table replaces the if-chain, and the old function is not grown. A block needed twice is
  extracted, not copied. Nothing is added that the task does not need: no comment that restates
  the code, no check for a case that cannot happen, no wrapper used once. Before the work is called
  done, every function that was touched is reread against this, and one that does more than one
  thing is split.

The agent changes hats, not the user. A request names a goal, and the work moves through the hats
that goal needs, the way a developer goes from code to test to pull request, with one line at
each change ("qa now: running the real CLI"). It carries on by itself while the work stays in the
working tree (spec, build, verify, review, and back to build when a check fails), and it stops at
the goal or before what others see (a push, a pull request, a tracker write, a tag) unless the
request named that step. It ends with the next step as the prompt to type. Each step still keeps
its hat's boundary: a request for a verdict gets a verdict, not a fix.

Hats and their playbooks, as skills: product `hatsdd:spec` (a wish becomes a spec, nothing is
built), builder `hatsdd:work-item` (implement a ticket), shipper `hatsdd:finish` (checks, commit,
push, draft pull request), release `hatsdd:release` (cut a version) and `hatsdd:backport` (carry
a merged fix to release branches), detective `hatsdd:investigate` (read-only, ends in a verdict),
reviewer `hatsdd:review` (thorough review). A playbook the repository defines for the same job
replaces the one here.
