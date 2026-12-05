# devflow working agreements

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
- A ticket tracker is read freely. It is written to (a comment, a status change, closing) only
  when the request names that action.
- A shared database gets read-only queries. A statement that changes data is shown to the user to
  run, unless the request was to run it.
- All edits, builds and test runs use paths inside the current working tree. A path that came
  from a search, a ticket or another agent may point at a different checkout of the same
  repository and is translated first.

Playbooks, as skills: `devflow:work-item` (implement a ticket), `devflow:backport` (carry a merged
fix to release branches), `devflow:finish` (checks, commit, push, draft pull request),
`devflow:investigate` (read-only, ends in a verdict), `devflow:panel-review` (thorough review).
A playbook the repository defines for the same job replaces the one here.
