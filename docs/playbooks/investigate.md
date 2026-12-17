# investigate

Support and debugging: a question goes in, a verdict with evidence comes out, and nothing is
changed.

## When it runs

"why does X happen", "is this a bug or intended", "how does X work", "the customer reports...",
a stack trace or a log to explain.

## What it does

Restates the question as one thing that is true or false, reads the code that actually runs,
runs something read-only where that settles it, and answers with the verdict first: a bug,
working as intended, or not determinable. Each claim is marked as observed or inferred. It
stops there; a fix is a separate request, named as the prompt to type. When the request asked
for the fix as well ("find out why and fix it"), the verdict comes first and then the work goes
on as builder.

## Why it has this shape

- **Read-only by contract.** An investigation that also "quickly fixes" something has changed
  the thing it was asked about.
- **Observed or inferred.** The reader of a diagnosis needs to know which parts someone ran and
  which parts someone reasoned.
- **Three verdicts, one of them "cannot tell".** Without it, a guess gets written up as a
  finding.

## Evidence

**Routes.** The procedure is **unmeasured**: grading a diagnosis by code needs a case with a
known wrong answer that looks right, which does not exist here yet.

## Make it yours

A repository skill for troubleshooting (where the logs are, which database is safe to read)
replaces or extends this one.
