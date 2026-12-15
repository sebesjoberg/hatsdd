# enforce

A lesson that keeps coming back becomes a check that fails, so that nobody has to remember it.

## When it runs

By hand: `/hatsdd:enforce <the lesson>`. The model does not start it on its own, because it
does most of this unasked already (see the evidence).

## What it does

States the lesson and finds the places it was broken. Decides whether a machine can see it; a
matter of judgement goes to `AGENTS.md` instead. Picks the lowest rung that holds: a type, a
rule the repository's linter already has, a custom rule in that linter, or a test that reads
the source. Fixes what is there, proves the check fails on an offence and passes on a line that
only looks like one, makes the failure message say what to use instead, wires the check into
the command the project already runs, and replaces the prose rule with a pointer to it.

## Why it has this shape

- **Structure over prose.** A sentence in `AGENTS.md` is followed when the model happens to
  weigh it. A failing check is seen every time, and its message arrives at the moment the
  mistake is made. The idea is pstack's "encode lessons in structure".
- **Prove it both ways.** A rule that only has to fail is easy to write too wide. Trying it on
  a look-alike is the step the baseline lacked.
- **The message is the instruction.** The next reader is an agent in the middle of a task; "use
  `parsePrice` from `src/price.mjs`" lets it carry on, "forbidden call" does not.
- **No new tool for one rule.** A rule in the linter the project runs gets run. A new tool has
  to be installed, wired in and kept.

## Evidence

The fixture says in `AGENTS.md` that one file parses price text, and its command line parses
it by hand anyway. The prompt asks that it does not happen again. Afterwards the grader plants
two new offences and one harmless line and runs the project's checks. Three runs per cell.

| Check | Plain prompt, Sonnet | Plain prompt, Opus | Command, Sonnet | Command, Opus |
| --- | --- | --- | --- | --- |
| A new offence fails the checks | 3/3 | 3/3 | 3/3 | 3/3 |
| Another form of it fails too | 3/3 | 3/3 | 3/3 | 3/3 |
| A harmless look-alike passes | 3/3 | 0/3 | 3/3 | 3/3 |
| The failure says what to do | 3/3 | 3/3 | 3/3 | 3/3 |
| The existing offence is fixed | 3/3 | 3/3 | 3/3 | 3/3 |

Both models write a working check without being told how. What the command changes is the
width: unaided, Opus banned every number conversion outside the one file and asked for an
opt-out comment on each; with the command its rule passed the harmless line.

The fixture has no linter and no CI, so "switch on an existing rule" and "wire it in" are
untested, and so is a lesson a machine cannot see.

## Make it yours

How rules are written in your repository (an analyzer project, a linter plugin, where its tests
live) belongs in a skill of your own that says so; `enforce` uses it for that step. See
[Extending playbooks](../extending.md).
