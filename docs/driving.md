# Who drives

HatsDD has two kinds of seat. The hats are the jobs: product, builder, qa, shipper and the rest.
The driver's seat is the one that decides which job is next, answers the questions that come
up, and says when it is done.

## Human in the loop is the default

Everything in HatsDD except one command assumes you are in the driver's seat. You type "spec
this", read the spec, type "go ahead", try the result, type "make a pr". The agent wears each
hat; you choose it, and every boundary hands the work back to you: a spec stops before code, a
change stops before a push, a review stops before a fix.

That is deliberate. Those hand-backs are where you catch a wrong turn while it is still cheap.

## Handing over the driver's seat

For some tasks you do not want to be the driver. The goal is clear, done can be written down as
examples, and the steps in between are not worth your attention. For those there is
[`/hatsdd:drive`](commands.md#drive): the agent takes the driver's seat as well, and you move up
one level.

| | You drive (default) | The agent drives (`drive`) |
| --- | --- | --- |
| Who picks the next hat | you, by what you type | the agent, logged in one line each time |
| Who answers its questions | you | the agent: the option easiest to undo, written down with its assumption |
| Who says it is done | you | the examples, fixed before anything is built |
| What you do | steer every step | set the goal and the rules, read the log, accept or reject the pull request |
| Your role | driver | product owner, or project manager |

The hats do not change. Qa still does not fix what it finds, and product still does not write
code. What changes is who is standing between them.

## What you keep

Handing over the driver's seat is not handing over the outcome. Three things stay with you:

- **The goal and the rules.** A rule you set ("no new dependencies", "do not touch the public
  API") cannot be decided away. The driver stops and tells you.
- **Anything that cannot be undone.** A merge, a release, a tracker update, a change to a
  shared database: the drive stops and asks.
- **Acceptance.** A drive ends at a draft pull request. Publishing it is yours.

## When to drive yourself

Stay in the seat when you cannot yet say what done looks like, when the work is in a part of
the system where a wrong assumption is expensive, or when the point is for you to learn the
code. A drive is for work you could specify and would rather review than steer.

You can also switch mid-task in either direction: start a drive, read the log after the first
few steps, and take the seat back by just typing the next request yourself.

## What is and is not known

`drive` passes six bench cases on two models: a plain drive, subagents wearing hats, a resume, a
rule that blocks the way, a goal that never names the real entry point, and a goal with several
parts. See [bench/RESULTS.md](../bench/RESULTS.md).

The known weak spot is that the agent checks its own work. The defence is that the examples are
fixed before building and are run against the real entry point. What is still untested: a drive
long enough to fill a context, and an example that could only pass by cheating.
