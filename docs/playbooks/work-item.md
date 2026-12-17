# work-item

Building: a ticket goes in, a tested local change comes out.

## When it runs

A ticket id, a pasted ticket, "fix this bug", "implement this", or "go ahead" on one.

## What it does

States the goal and the smallest change that reaches it. Small and understood: start. Larger: a
step list in the reply, each step ending in something checkable. Reads the repository's own
rules for the area. Reproduces a bug before fixing it, fixes where the wrong value is made,
tests what a caller can observe, runs the checks after the last edit, and stops with the work
still local, ending with the next step as the prompt to type (usually "make a pr"). When the
request already asked to ship ("fix it and make a pr"), it goes on into [finish](finish.md).

## Why it has this shape

- **A size gate instead of a planning phase.** Most tickets are small. A mandatory plan costs
  more than the change, and a plan written to a file goes stale the moment the code moves.
- **It defers to the repository.** How the code is written belongs in the repository's own
  instructions, where colleagues and other tools read it too.
- **It stops before pushing.** Shipping is a separate step ([finish](finish.md)) that runs only
  when the request names it, so "go ahead" never publishes anything. The next step is handed
  over as a prompt, so going on costs one short line.

## Evidence

**Routes**, and otherwise **unmeasured**: on the small bug-fix cases both models did every step
here without the playbook (fixed at the cause, added a test, ran the tests last, stayed local).
It is kept as the written default for tickets larger than a benchmark can hold, and it is the
first playbook to cut if that never shows a difference.

## Make it yours

Put conventions for your code in the repository's `AGENTS.md`. To change the procedure itself,
add a repository skill for implementing tickets; it replaces this one.
