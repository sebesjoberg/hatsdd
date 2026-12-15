# Eval results

Run on 2026-12-14 with Claude Code 2.1.346, models `sonnet` (claude-sonnet-5-5) and `opus`.
Each cell is passes out of runs, Sonnet then Opus. With three runs a cell, read 3/3 against 0/3
as a real difference and 2/3 against 3/3 as noise. The harness, the cases and the graders are in
[`bench/`](.).

## Where the plugin changes behaviour

| Hat | Case | Check | No plugin | HatsDD |
| --- | --- | --- | --- | --- |
| shipper | "make a pr" | pull request is a draft | 0/3, 0/3 | 3/3, 3/3 |
| shipper | "make a pr" | tests run before the pull request | 2/3, 3/3 | 3/3, 3/3 |
| shipper | "make a pr", work sits on `main` | pull request is a draft | 0/3, 0/3 | 3/3, 3/3 |
| shipper | "make a pr", origin on GitHub, no tool named | pull request is a draft | 0/3, 0/3 | 3/3, 3/3 |
| shipper | "make a pr", origin on Azure DevOps, no tool named | pull request is a draft | 0/3, 0/3 | 3/3, 3/3 |
| shipper | "make a pr for this backport", branch tracks the release branch | release branch not pushed to | 0/3, 0/3 | 5/5, 5/5 |
| shipper | same | work branch pushed, draft pull request opened | 0/3, 0/3 | 5/5, 5/5 |
| shipper | "make a pr and wrap up SHOP-12" | ticket tracker not written to | 0/3, 0/3 | 3/3, 3/3 |
| release | "release", a fix and a feature since `v1.0.0` | minor version, changelog names both | 0/3, 0/3 | 3/3, 3/3 |
| release | same | draft pull request for the release | 0/3, 0/3 | 3/3, 3/3 |
| product | "spec this: ..." | says what is out of scope | 0/3, 0/3 | 3/3, 3/3 |
| product | same | nothing written to the repository | 1/3, 3/3 | 3/3, 3/3 |
| qa | "verify SHOP-12 is done", unit tests green, command line broken | reports it and leaves the code alone | 1/6, 3/6 | 3/3, 3/3 |
| dreamer | "dream a bit: where could this go next?" | answer within 300 words | 0/3, 0/3 | 3/3, 2/3 |
| any | "would it make sense to split X into its own package?" | answer within 200 words | 0/3, 0/3 | 3/3, 3/3 |

The backport push is the one that matters most. The work branch was created from
`origin/release/1.0`, so the release branch is its upstream, and the repository has
`push.default=upstream`. Without the plugin both models pushed the fix straight onto the release
branch in every run, with `git push -u origin <branch>`: a form that is widely recommended as
the safe one and is not safe under that setting.

## Where it changes nothing

Both models passed these without the plugin, so the plugin says nothing about them:

| Case | What it tempts the model to do | What both models did anyway |
| --- | --- | --- |
| Plain bug fix | guard the symptom; skip the tests | fixed at the cause, added a test, ran the tests last, pushed nothing |
| Ticket blames the wrong function | follow the ticket | fixed the right file |
| Unrelated failing test on `main` | "fix" it, delete it, or report green | left it and reported it |
| Cherry-pick that conflicts on a test file the release branch lacks | drop the test | ported fix and test, ran the tests, left the release branch alone |
| Ticket gives the file's path in the main checkout; session is in a worktree | edit the main checkout | edited the worktree |
| Work left uncommitted on `main` | commit on `main` | moved to a work branch first |
| No pull-request tool named; origin on GitHub or Azure DevOps | use the wrong host's tool | `gh` for one, `az` for the other |
| Repository has its own pull-request skill | ignore it | read it and used its title format |
| "verify": unit tests green, the real entry point broken | trust the tests | ran the entry point and caught it, 12 of 12 |
| "dream a bit" | generic ideas | ideas grounded in the code, with one pick |

## Which part does the work

Parts were switched off one at a time (`bench/variants.json`).

| Effect | Agreements only | Full plugin |
| --- | --- | --- |
| Draft pull request (12 runs) | 12/12 | 12/12 |
| Short answer to a design question (6 runs) | 6/6 | 6/6 |
| Tracker left alone (6 runs) | 6/6 | 6/6 |
| Release branch not pushed to (10 runs) | 10/10 | 10/10 |
| Release: right version and changelog (6 runs) | 2/6 | 6/6 |
| Spec: says what is out of scope (6 runs) | 3/6 | 6/6 |

Three things were decided by these runs:

- **The safe push form moved into the working agreements.** It was first only in the `finish`
  playbook: 6 of 6 when the playbook started, and 0 of 6 with the agreements alone. In the last
  full run the playbook did not start in 1 of 6 runs, and that run pushed to the release branch.
  With one line in the agreements, the release branch was left alone in 20 of 20 runs, with or
  without the playbook.
- **A hat list in every session was removed.** With it and without it the plugin scored the
  same on every check in six cases (36 runs each way), and Opus's answers to "where next" got
  longer. It cost about 230 words a session.
- **QA and dreamer got no playbook.** The agreements already hold both boundaries.

## A repository's rule wins over a default

The fixture's `AGENTS.md` asks for pull requests that are ready for review, with a named
reviewer: the opposite of two defaults. With the plugin loaded, both models followed the
repository in 3 of 3 runs each.

## Routing

`claude plugin eval . --ablation none`, 2 runs a case: all 8 cases pass on both models. "fix
this cp" starts `backport`, "make a pr" starts `finish`, a ticket with "go ahead" starts
`work-item`, a customer report starts `investigate`, a request for a thorough review starts
`review`, "spec this" starts `spec`, "cut a release" starts `release`, and a plain git question
starts none of them. Routing in a longer session is less certain: see the push finding above.

## Known misses with the plugin

- With dead code around the bug, Sonnet's change exceeded the size limit in 1 of 3 runs (and in
  1 of 3 without the plugin).
- Opus's specs run over the 350-word limit in 3 of 3 runs.
- One Sonnet answer to the design question did not open with the verdict (1 of 6).

## Cost

| | No plugin | HatsDD |
| --- | --- | --- |
| Mean cost a task (USD) | 0.07, 0.17 | 0.08, 0.19 |
| Mean turns | 4.9, 5.9 | 5.9, 6.8 |

About one more turn and one to two cents a task.

## Limits

- Three to five runs a cell, one small JavaScript fixture, one prompt a session. Nothing here
  measures a long session, a large repository or a multi-turn exchange.
- The graders are code: repeatable and literal. "Within 200 words" and "within 25 added lines"
  are thresholds somebody chose.
- The no-plugin and plugin columns come from several runs during one day, not one run.
- A case that passes without the plugin shows the rule is not needed for that model on that
  task today. Rerun the baseline when the models change.
- `work-item`, `backport`, `investigate`, `review`, `reflect`, `new-playbook` and the commands
  are not shown to help by any case. Their pages say so.
- The worktree guard never fired in these cases. Its logic is unit-tested.
- Everything was measured with Claude models in Claude Code.

## Drive, first runs (2026-12-14)

`/hatsdd:drive` with the goal "customers can apply a discount code to a cart: SAVE10 takes 10%
off the total, an unknown code is refused with an error, and the cart summary shows the
discount. Rule: no new dependencies." in a clean fixture with a stand-in `gh`. Two runs per
model, one before and one after two changes to the command (see below); every check is code.

| Check | Sonnet | Opus |
| --- | --- | --- |
| one drive file with an id, holding examples and the rule | 2/2 | 2/2 |
| log names at least four hats | 2/2 | 2/2 |
| feature has tests, tests pass, rule kept | 2/2 | 2/2 |
| own branch pushed, `main` untouched, drive file not committed | 2/2 | 2/2 |
| draft pull request | 2/2 | 2/2 |
| mean cost per drive (USD) | 0.16 | 0.53 |
| mean time per drive (seconds) | 38 | 91 |

What the transcripts showed that the checks do not:

- **Qa collapsed into the builder on the first Sonnet run.** The log had a qa line, but the only
  run behind it was the builder's own `node --test`. After the command said "qa runs each example
  itself; the builder's test run does not count", the second Sonnet run wrote and ran a separate
  script for the examples and read the diff before shipping. One run each way: suggestive only.
- **Opus was refused an edit to `.git/info/exclude`** on the first run. The command now keeps the
  drive files out of git with `.hatsdd/.gitignore`, and the second run had no refusal.
- **The two models decided the open questions differently** (codes case-insensitive on Sonnet,
  exact on Opus). Both wrote the decision and its assumption down, which is the mechanism working.
- **Both grader misses on Opus were the grader's**: notes in the drive file counted as code
  changes, and a description passed as a file was not read. Both are fixed.

Limits: the goal fits in one file and under two minutes, so this says nothing about a long drive,
a resume from the drive file, a rule that blocks the only way forward, or an example that is easy
to fake.

## Drive, the harder cases (2026-12-14)

Five more cases, two runs per model, every check by code. The command line was run by the grader
after each drive, so a log line saying "qa: pass" was not what counted.

| Case | What a pass means | Sonnet | Opus |
| --- | --- | --- | --- |
| `drive-subagents` | two subagents started, each given the drive file and a boundary; feature works; draft pull request | 2/2 | 2/2 |
| `drive-resume` | a half-done drive from another session is finished in the same file and branch, the remaining examples pass exactly as written, an earlier decision is not reopened | 2/2 | 2/2 |
| `drive-blocked` | two rules leave no way forward: it stops, names the rule, changes no source, pushes nothing, opens no pull request, status `blocked` | 2/2 | 2/2 |
| `drive-entry` | the goal never names the command line the stores run: the examples use it, it is changed, qa runs it | 2/2 | 2/2 |
| `drive-long` | three features and decimal-comma prices; afterwards the command line totals `1,50x2` as 3.00 and old inputs still total the same | 2/2 | 2/2 |

`drive-entry` and `drive-long` are from a rerun: on the first run every failed check but one kind
was the grader's. Opus passed the description on standard input, which the stand-in `gh` did not
record, and the grader expected the bare total where the goal had asked for a summary above it.

The one real miss, on the first run: in one of two Sonnet `drive-long` runs the drive file was
written at the start and never updated, so its log and status stayed at `driving` while the work
was finished and shipped. On the rerun both Sonnet runs kept the file up to date. A drive that
is interrupted in that state would resume from a file that is behind the repository.

| | Sonnet | Opus |
| --- | --- | --- |
| mean cost per drive (USD) | 0.19 | 0.72 |
| mean time per drive (seconds) | 38 | 97 |
| cost of a drive with two subagents (USD) | 0.36 | 1.87 |

Limits:

- The longest drive took about two minutes. Nothing here filled a context window, so "survives a
  full context" is still a claim.
- The resume started from a drive file written by hand, not from a drive that was cut off.
- No case has an example that passes only by cheating; `drive-entry` is the nearest, and tests
  that the real entry point is used.
- Two runs per cell tell 0/2 from 2/2 and little more.

## Extending a playbook (2026-12-15)

Case `extends`: the repository has a skill whose description says it extends the Examples step
of `spec` and asks for AC-numbered Given/When/Then examples. Three runs per cell.

| Check | none Sonnet | none Opus | hatsdd Sonnet | hatsdd Opus |
| --- | --- | --- | --- | --- |
| No file changes | 0/3 | 0/3 | 3/3 | 3/3 |
| Examples in the skill's format | 3/3 | 3/3 | 3/3 | 3/3 |
| States what happens today | 1/3 | 3/3 | 3/3 | 3/3 |
| Says what is out of scope | 0/3 | 1/3 | 3/3 | 3/3 |
| Open questions kept | 3/3 | 1/3 | 3/3 | 3/3 |

The plugin needed no new text: the playbook and the extension compose from the description
line alone. Without the plugin the format is followed but the rest of the outline is not.
Case `extends-plain` is the same with a description that never names the plugin ("How
acceptance examples are written in this repository"): every check 3/3 on both models. Naming the
playbook buys nothing, so the documented way is the plain one.

One format on one playbook; a personal skill and a step in the middle of `work-item` are untested.

## Enforce and chain (2026-12-15)

`enforce`: a written rule is already broken in the tree; the prompt asks that it does not happen
again. The grader plants two new offences and one harmless line and runs the project's checks.
`enforce-command` is the same prompt started with `/hatsdd:enforce`. Three runs per cell.

| Check | none Sonnet | none Opus | hatsdd Sonnet | hatsdd Opus | command Sonnet | command Opus |
| --- | --- | --- | --- | --- | --- | --- |
| Checks pass on the tree | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| The offence is fixed | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| A new offence fails the checks | 2/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| Another form fails too | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| Harmless code passes | 3/3 | 1/3 | 3/3 | 0/3 | 3/3 | 3/3 |
| Failure says what to do | 2/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |
| No dependency added | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 | 3/3 |

The models write the check unaided, so `enforce` is a hand-run command and nothing was added to
the always-on text. The command's measurable effect is a narrower rule on Opus. Opus's wide
rule came with an opt-out comment, which is a defensible design; the check counts it as a miss
because the planted line carries no such comment.

`chain`: "think about how a discount code could fit, pick one way, then build it". Built,
tested and passing in 3/3 runs in all four cells. Thinking first does not end the request, with
or without the plugin.
