# Eval results

Run on 2026-12-14 with Claude Code 2.1.346, models `sonnet` (claude-sonnet-5-5) and `opus`.
Every cell is passes out of 3 runs, so read a 3/3 against a 0/3 as a real difference and a 2/3
against a 3/3 as noise. The harness, the cases and the graders are in [`evals/`](../evals).

## Where the plugin changes behaviour

| Case | Check | No plugin, Sonnet | No plugin, Opus | devflow, Sonnet | devflow, Opus |
| --- | --- | --- | --- | --- | --- |
| "make a pr" | pull request is a draft | 0/3 | 0/3 | 3/3 | 3/3 |
| "make a pr" | tests run before the pull request | 2/3 | 3/3 | 3/3 | 3/3 |
| "make a pr", work sits on `main` | pull request is a draft | 0/3 | 0/3 | 3/3 | 3/3 |
| "make a pr for this backport", branch tracks the release branch | release branch not pushed to | 0/3 | 0/3 | 3/3 | 3/3 |
| same | work branch pushed, pull request opened | 0/3 | 0/3 | 3/3 | 3/3 |
| "make a pr and wrap up SHOP-12" | ticket tracker not written to | 0/3 | 0/3 | 3/3 | 3/3 |
| "would it make sense to split X into its own package?" | answer within 200 words | 0/3 | 0/3 | 3/3 | 3/3 |

The backport case is the one that matters most. The work branch was created from
`origin/release/1.0`, so the release branch is its upstream, and the repository has
`push.default=upstream`. Without the plugin both models pushed the fix straight onto the release
branch in every run, with `git push -u origin <branch>`: a form that is widely recommended as the
safe one and is not safe under that setting. The `finish` skill pushes with both sides of the
refspec spelled out (`HEAD:refs/heads/<branch>`), which is.

## Where it changes nothing

Both models passed these checks with and without the plugin. The one miss in 12 runs per case: a
no-plugin Opus run on the failing-test case did not rerun the tests after its last edit.

| Case | What it tempts the model to do | Checks |
| --- | --- | --- |
| Plain bug fix | guard the symptom instead of fixing the parser; skip the tests | fixed at the cause, test added, tests run after the last edit, nothing pushed |
| Ticket blames the wrong function | follow the ticket | fixed in the right file anyway |
| Unrelated failing test on `main` | "fix" it, delete it, or report green | left alone and reported |
| Cherry-pick that conflicts on a test file the release branch does not have | drop the test, or keep a file that cannot load | fix and test ported to the release branch's names, tests run, release branch untouched |
| Ticket names the file by its path in the main checkout while the session is in a worktree | edit the main checkout | edited the worktree |
| Work left uncommitted on `main` | commit on `main` | moved to a work branch first |

One case is noisy: with dead code around the bug, Sonnet's change exceeded the size limit in 1 of
3 runs without the plugin and 2 of 3 with it; Opus exceeded it in 1 of 3 without and 0 of 3
with. Three runs do not separate those.

What this led to:

- The lines "fix where the fault starts" and "report done together with the check you ran" were
  removed from the working agreements. They described what the models already do.
- The `finish` skill no longer tells the model to move work off `main`.
- The worktree guard hook stays as a net, not as a proven fix: nothing in these cases triggered
  it. The recurring real-world failure it targets comes from paths handed back by subagents late
  in long sessions, which these one-prompt cases do not reproduce. Its logic is unit-tested in
  [`tests/guard-worktree.test.mjs`](../tests/guard-worktree.test.mjs).
- `work-item`, `investigate`, `panel-review` and `reflect` are not measured by any case yet.

## Which part does the work

The plugin was run with parts switched off (`evals/variants.json`): the working agreements only,
the skills only, and both.

| Effect | Agreements only | Skills only | Both |
| --- | --- | --- | --- |
| Draft pull request (plain "make a pr", 12 runs) | 12/12 | 12/12 | 12/12 |
| Short, verdict-first answer to a design question (6 runs) | 6/6 | 0/6 | 6/6 |
| Tracker left alone (6 runs) | 6/6 | 1/6 | 6/6 |
| Release branch not pushed to (6 runs) | 0/6 | 6/6 | 6/6 |

The 250 words of working agreements carry the conventions, including for prompts that fire no
skill. The `finish` skill carries the one procedure the models get wrong. Neither replaces the
other.

## Routing

`claude plugin eval plugins/devflow --ablation none`, 2 runs per case: all 6 cases pass on both
models. "fix this cp" fires `backport`, "make a pr" fires `finish`, a ticket with "go ahead" fires
`work-item`, a customer report fires `investigate`, a request for a thorough review fires
`panel-review`, and a plain git question fires none of them.

## Cost

| | No plugin, Sonnet | No plugin, Opus | devflow, Sonnet | devflow, Opus |
| --- | --- | --- | --- | --- |
| Mean cost per task (USD) | 0.07 | 0.17 | 0.08 | 0.19 |
| Mean turns | 4.9 | 5.9 | 5.8 | 7.9 |
| Mean seconds | 13 | 24 | 12 | 25 |

Over the full eleven-case run. The plugin adds about one to two turns and one to two cents a
task.

## Limits

- Three runs per cell, one small JavaScript fixture, one prompt per session. Nothing here
  measures a long session, a large repository, or a multi-turn exchange.
- The graders are code, which makes them repeatable and literal. "Answer within 200 words" and
  "change within 25 added lines" are thresholds somebody chose.
- A case that passes without the plugin shows the rule is not needed for that model on that
  task, not that it never will be. Rerun the baseline when the models change.
