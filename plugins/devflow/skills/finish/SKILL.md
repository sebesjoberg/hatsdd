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
3. **Repo steps.** If the repository itself defines a pre-PR review, documentation or PR skill
   (under its own `.claude/skills/`, or named in its `AGENTS.md`), run it at this point and let
   it decide the title and body format. Built-in review skills are not part of this chain.
4. **Commit** everything that belongs to the change, with a message that names the ticket.
5. **Push** with `git push -u origin HEAD:refs/heads/<branch>`, both sides spelled out. A
   branch created from a remote ref has that ref as its upstream, and depending on
   `push.default` both `git push` and `git push -u origin <branch>` then update the base branch
   instead.
6. **Pull request:** a draft, with no reviewers. Without a repo format, the body is a summary of
   three to ten lines, then the tests, each with the reason it exists.
7. **Reply** with the pull request link and the check that ran.
