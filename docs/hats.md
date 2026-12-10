# Hats

One person drives one agent, and the agent wears the hat of whichever team member the request
is for. A hat is a boundary: what the request produces, and what it leaves alone.

| Hat | You type | Produces | Leaves alone | Playbook |
| --- | --- | --- | --- | --- |
| product | "spec this", "refine" | a spec in the reply | code, tests, files | [spec](playbooks/spec.md) |
| builder | a ticket, "fix", "go ahead" | a tested change, kept local | pushing, the tracker | [work-item](playbooks/work-item.md) |
| qa | "verify", "test this", "is it done" | a verdict from running the real entry point | the code | none |
| shipper | "make a pr" | a draft pull request | `main`, reviewers | [finish](playbooks/finish.md) |
| release | "release", "cp", "backport" | a version and changelog, or a carried fix | tags before the merge, release branches | [release](playbooks/release.md), [backport](playbooks/backport.md) |
| detective | "why", "how does", "is this a bug" | a verdict with evidence | everything | [investigate](playbooks/investigate.md) |
| reviewer | "review this properly" | verified findings in the chat | the pull request, the code | [review](playbooks/review.md) |
| dreamer | "ideas", "where next", "dream" | a few grounded directions and one pick | everything | none |

The hats are not a list the agent is made to read in every session. They are how the playbooks
are organised, what `/hatsdd:hat` holds the agent to when you want a boundary kept, and the
last lines of the [working agreements](working-agreements.md), which name each hat's playbook.

## Why hats

The measurements kept showing the same kind of mistake. The model is good at each job. What it
gets wrong is which job was asked for, and where that job stops:

- "spec this" was answered with failing tests written into the repository;
- "verify" found the fault, and then fixed it without being asked;
- "release" became a backport.

A procedure does not fix that. A boundary does: this request produces a verdict, and the code
stays as it is.

## How this differs from agent teams

Systems with many standing agents (a planner, workers, a merger, a supervisor) put each role in
its own agent and pass work between them through queues. That suits a factory that runs without
anyone watching. HatsDD is for the other case: you are there, driving one agent, and you change
jobs many times an hour. The hat changes per request, there is nothing to coordinate, and the
person stays the one who decides when a spec becomes a build and a build becomes a release.

Every playbook works in one session, and every playbook can also be run with subagents. Which
one is yours to say: without a word about it the work is done here, and "use subagents" or "in
parallel" hands steps out. The steps are the same either way, and whatever comes back from
another agent is checked here before it is reported.

## Two hats have no playbook

QA and dreamer are a boundary and nothing else. Both models already run the real entry point
when asked to verify, and already ground their ideas in the code. A playbook would repeat what
they do.

## Evidence

A full hat list in every session was tried and removed. With the list and without it, both
models scored the same on every check in six cases (36 runs each way), the answers to an open
"where next" question got longer on Opus, and it cost about 230 words per session. The
boundaries that matter were already held by the working agreements and by the spec, release
and finish playbooks. See [bench/RESULTS.md](../bench/RESULTS.md).
