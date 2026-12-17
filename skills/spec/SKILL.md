---
name: spec
description: >-
  Turn a wish, an idea or a rough ticket into a spec someone can build and
  test from, without building it. Use for "spec this", "write a spec", "write
  a user story for", "refine this ticket", "acceptance criteria for", "what
  would it take to".
---

# Spec

The spec is the reply. No file, no test and no code is written; building it is a separate
request.

1. **Today.** Run or read what happens now for the case in question, and state it with the
   result you observed.
2. **Wanted.** One sentence: who gets what.
3. **Examples.** Three to six concrete cases as input and expected result, written out in full,
   one of them a case that must keep working as it does today. These are the acceptance tests.
4. **Out of scope.** What this does not cover, so that nobody builds it by accident.
5. **Open questions.** Only those whose answer changes what gets built. For each, the
   assumption you would make if nobody answers.
6. **Size.** About 300 words: a table for the examples, short lines for the rest.
7. **Next.** End with building it as the prompt to type. When the request also asked for the build
   ("spec it and build it"), go on as builder with `hatsdd:work-item`, saying so in one line.
