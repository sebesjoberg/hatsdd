---
name: investigate
description: >-
  Find out why something happens without changing anything. Use for "why does
  X happen", "is this a bug or intended", "how does X work", "the customer
  reports ...", a stack trace or log to explain, or any question that should
  end in a verdict rather than a change.
---

# Investigate

Read-only: no edits, no commits, nothing written to any outside system.

1. **Question.** Restate it as one thing that is either true or false.
2. **Evidence.** Read the code that runs, not the code that looks related. Where you can run
   something that settles it (a test, a query that only reads, a small script in a scratch
   folder), run it.
3. **Verdict first:** a bug, working as intended, or not determinable from what you can see.
   Then the evidence, each point with `file:line` or the command and its output.
4. **Label** each claim as observed (you ran or read it) or inferred.
5. **Stop.** A fix is a separate request. If there is an obvious one, name it in one sentence and
   end with it as the prompt to type. When the request also asked for the fix ("find out why and
   fix it"), the verdict comes first and then the work goes on as builder, saying so in one line.
