# finish

Shipping: finished work becomes a pull request.

## When it runs

"make a pr", "open a pr", "push and pr", "ship it", "we are done here".

## What it does

Looks at the branch and its upstream, runs the checks and stops if they fail, runs whatever
pre-PR steps the repository defines, commits, pushes the work branch, and opens a draft pull
request with the tool the repository's host uses. No confirmation between the steps.

## Why it has this shape

- **One request, the whole chain.** "make a pr" typed for the hundredth time means all of it.
- **The push spells out both sides**: `git push -u origin HEAD:refs/heads/<current branch name>`. A branch
  created from a release branch has that branch as its upstream. With `push.default=upstream`,
  `git push`, and also the commonly recommended `git push -u origin <branch>`, update the
  release branch instead of creating the work branch.
- **It does not pick the tool.** Both models already use `gh` for a GitHub origin and `az` for
  an Azure DevOps one, and follow a repository's own pull-request skill, so the playbook only
  adds what they cannot guess: draft, no reviewers.

## Evidence

**Measured.** Backport branch tracking the release branch, `push.default=upstream`: without the
plugin both models pushed onto the release branch in 3 of 3 runs. With the playbook started: 0
of 16, and the work branch and a draft pull request were created each time.

The playbook does not always start. In one run of six it did not, and that run pushed to the
release branch. So the push form is now also one line in the
[working agreements](../working-agreements.md), where it holds without the playbook (10 of 10).

## Make it yours

A repository's own pull-request skill decides the tool, the title and the body. A line such as
"pull requests are opened ready for review with reviewer alice" in `AGENTS.md` overrides the
draft default.
