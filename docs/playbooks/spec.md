# spec

The product hat: a wish goes in, a spec someone can build and test from comes out. Nothing is
built.

## When it runs

"spec this", "write a spec", "write a user story for", "refine this ticket", "acceptance
criteria for", "what would it take to".

## What it does

Observes what happens today and states it with the result. Says in one sentence who gets what.
Gives three to six examples as input and expected result, one of them a case that must keep
working. Says what is out of scope. Lists only the open questions whose answer changes what
gets built, each with the assumption to use if nobody answers. About 300 words, in the reply,
ending with building it as the prompt to type; when the request also asked for the build, it
goes on into [work-item](work-item.md).

## Why it has this shape

- **The spec is the reply, not a file or a test.** Without that line, "spec this" was read as
  "write the spec as failing tests", and files were changed.
- **Today first, observed.** A spec that starts from what the code does now cannot drift into
  describing a system that does not exist.
- **Examples are the acceptance tests.** They are the part a builder and a tester both use.
- **Out of scope is a section.** It is the first thing dropped when an answer is kept short,
  and the thing that prevents building too much.

## Evidence

**Measured**, partly. "Says what is out of scope": 0 of 6 runs without the plugin, 3 of 6 with
only the working agreements, 6 of 6 with the playbook. "Nothing written to the repository":
Sonnet changed files in 2 of 3 runs without the plugin and, in one of two rounds, in 3 of 3
runs with only the agreements; with the playbook, 0 of 6 changed anything. Observed behaviour
today, concrete examples and the ambiguity were in the answer in nearly every run without help.
The length limit is not met by Opus (over 350 words in 3 of 3).

## Make it yours

A team's own ticket template (a user-story skill, a required heading order) belongs in the
repository and replaces the format here.
