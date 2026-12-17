# Working agreements

Under 400 words in [`context/core.md`](../context/core.md), put into every session before the
first prompt.

## What they are for

A model cannot guess a team's conventions. Asked to "make a pr", it has no way to know whether
you want a draft, so it picks the option that looks most finished. The agreements state the
conventions once, where they apply to every prompt, including ones too short to start a playbook.

## Why they are defaults and not rules

Each line is the safe side of a choice that is hard to undo:

| Agreement | The choice | Why this side |
| --- | --- | --- |
| Pull requests are drafts with no reviewers | draft or ready | A draft can be published; a notified reviewer cannot be un-notified |
| A ticket tracker is written to only on request | comment and close, or leave | A closed ticket and a posted comment are seen by others at once |
| A shared database gets read-only queries | run the update, or show it | Changed data may have no undo |
| Changes reach `main` through a pull request | commit on `main`, or branch | A work branch can be merged; a pushed commit on `main` has to be reverted in public |
| A work branch is pushed under its own name, both sides written out | `git push`, or the full form | A branch made from a release branch has it as upstream; a short push can land on the release branch |
| Stay inside the current working tree | follow the path as given, or translate it | An edit in another checkout goes unnoticed until it is committed there |

The other lines are about the reply: the verdict first, a short prose answer to a design
question, and a request covering its whole chain without a confirmation between steps. The last
two paragraphs are about hats: the agent changes them as the work needs, carries on while the
work stays local and stops before what others see with the next step as the prompt to type; and
each hat's playbook is named, so a short prompt finds the right one.

The hat paragraph is **unmeasured**. It was written after a session where a hat named for one
question made every later request stop on "switch hats?", and the bench has no case with more
than one turn to show the difference yet.

## Make it yours

Say the opposite where you already write instructions (`AGENTS.md`, `CLAUDE.md`, a repository
skill). The opening of the agreements tells the model that those win. Nothing needs to be edited
in the plugin.

## Evidence

**Measured.** Without them, on both models: 0 of 3 draft pull requests, 0 of 3 runs that left the
tracker alone, 0 of 3 design answers within 200 words, 0 of 3 backport pushes that missed the
release branch. With only the agreements loaded (no playbooks): all of them on each. A repository rule that says the opposite wins in 3 of 3 runs.

Two lines were removed after measuring: "fix where the fault starts" and "report done with the
check you ran". Both models did those without being told.
