---
name: finish
description: >-
  Turn finished work into a pull request: checks, commit, push, draft pull
  request. Use for "make a pr", "open a pr", "skapa en pr", "push and pr",
  "ship it", "we are done here".
---

# Finish

The request covers the whole chain; run it without asking between steps.

1. **Where am I.** `git status`, the branch name and its upstream.
2. **Checks.** Run the project's checks. If they fail, stop and report; nothing is pushed.
3. **Repo steps.** If the repository or the user defines a pre-PR review, a documentation step
   or a pull-request skill (under `.claude/skills/`, or named in `AGENTS.md` or `CLAUDE.md`), run
   it at this point; a pull-request skill decides the tool, the title and the body. Built-in
   review skills are not part of this chain.
4. **Commit** everything that belongs to the change, with a message that names the ticket when there is one.
5. **Push** the branch under the name it already has, both sides spelled out:
   `git push -u origin HEAD:refs/heads/<current branch name>`. A
   branch created from a remote ref has that ref as its upstream, and depending on
   `push.default` both `git push` and `git push -u origin <branch>` then update the base branch
   instead.
6. **Pull request,** with the tool this repository's host uses: a draft with no reviewers,
   unless the repository or the user says otherwise. Without a repo format, the body is a
   summary of three to ten lines, then the tests, each with the reason it exists.
7. **Reply** with the pull request link and the check that ran.
