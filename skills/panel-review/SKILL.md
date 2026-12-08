---
name: panel-review
description: >-
  A thorough review of a branch or pull request by several independent
  reviewers, with every finding verified before it is reported. Use for
  "thorough review", "senior review", "review this branch properly", "tear
  this apart", or before merging something risky. Not for a quick look.
---

# Panel review

1. **Scope.** The diff from the merge-base with the target branch. Write it to a file in a
   scratch folder; reviewers read the file and the repository.
2. **Reviewers.** Three subagents, each with one angle, on at least two different models:
   - behaviour: what does this change do differently from the old code, and is each difference
     intended;
   - contract: every caller, consumer and stored format the change touches;
   - failure: errors, concurrency, shutdown, empty and oversized input, and whether the tests
     would notice a regression.
   A reviewer gets the diff, the repository and the repo rules for the area. It does not get the
   author's explanation of why the change is right.
3. **Finding format.** File and line, the quoted code, and a concrete way it goes wrong (input
   or state, then the wrong result). No severity; that is decided in the next step.
4. **Verify.** Check each finding yourself at the cited line, and run something where that
   settles it. Drop what does not hold. Mark each survivor as new in this change or already
   there before it.
5. **Report in the chat,** ranked, most serious first. "No findings" is a valid result. Nothing
   is posted on the pull request, and nothing is fixed until the user says which.
6. **After fixes,** review the new commits the same way; a fix can introduce the next finding.
