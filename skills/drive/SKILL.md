---
name: drive
description: >-
  Take a large goal and drive it to the end without the user steering each
  step: choose the hat for each step, hold its boundary, decide and log, stop
  at a draft pull request. Run by hand: /hatsdd:drive with the goal.
argument-hint: "[the goal, or the id of a drive to resume]"
disable-model-invocation: true
---

# Drive

The goal: `$ARGUMENTS`

Usually a request moves through the hats it needs and stops before what others see, for the
user to say the next step. Here you sit in the user's seat as well: you set every next step up
to a draft pull request, and the user reads the log afterwards.

Every hat is worn in this session. When the user asks for it with the goal ("with subagents",
"in parallel"), a hat may be worn by a subagent instead: it gets the drive file and that hat's
boundary, and what it hands back is checked here before it counts.

## The drive file

Each drive has its own file, `.hatsdd/drives/<id>.md`, so several drives can run in one
repository. The id is two or three words from the goal and four random hex digits:
`discount-codes-3fa9`. Update the file after every step. It is what a fresh session resumes
from, so it holds everything that matters: the goal as given, the branch, the rules, the
examples, the log, what is next, and a status line (`driving`, `blocked` or `done`).

- **A goal:** start a new drive, on a work branch of its own, and say its id in the first reply.
- **An id:** resume that drive from its file.
- **Nothing:** list the drives with their status and goal, and stop.

The files are never committed: `.hatsdd/.gitignore` holds a single `*`, which keeps the whole
folder, that file included, out of git.

## Rules

A rule is a limit the user sets for the whole drive: "no new dependencies", "do not touch the
public API", "check in after every step". Rules come from the goal as typed, from the
repository's instructions, and from a `## Rules` section the user wrote in the drive file. Copy
them into the drive file at the start. A decision never overrides a rule: when a rule
blocks the only way forward, stop and say which rule and why.

## Start

1. **Wear product first.** Turn the goal into three to eight examples, each an input and an
   expected result someone can run. Those examples are "there". Write them to the drive file.
2. **Say them back** in one short message and start. Do not wait for an answer.

## Each step

1. **Choose.** Look at the goal, the examples and what exists now, and name the one thing that
   is missing most. Pick the hat that produces that thing: product, builder, qa, shipper,
   release, detective, reviewer or dreamer. There is no fixed order.
2. **Log the choice** in one line before acting: the hat, what it will produce, why now.
3. **Wear it inside its boundary,** with its playbook if it has one. A hat that finds work for
   another hat stops and says so; it does not do that work. Qa that finds a fault reports it.
4. **Decide what the user would be asked.** Take the option that is easiest to undo, log the
   decision and the assumption behind it, and go on.
5. **Choose again.**

## What holds whichever hat you pick

- Nothing is built before the examples exist.
- An example changes only by going back to product, and the log says what changed and why.
- Shipper comes only after qa has run every example against the real entry point since the
  last change, and reviewer has read the whole diff. Qa runs each example itself and logs its
  result; the builder's own test run does not count as qa.
- The same step failing twice is not tried a third time the same way: wear detective, or
  dreamer for another route, and add a line to `~/.hatsdd/field-notes.md`.
- The working agreements still apply. Stop and ask before anything that cannot be undone or
  that others will see beyond a draft pull request: a merge, a release, a tracker update, a
  change to a shared database.

## The end

The drive ends at a draft pull request whose description holds the examples with their results
and the decision log. Reply with the link, the examples that pass, any that do not and why,
and the decisions the user should look at first. If the goal cannot be reached, stop and say
which example is out of reach and what was tried.
