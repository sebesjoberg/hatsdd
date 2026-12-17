---
name: review
description: >-
  A thorough review of a branch or pull request, with every finding verified
  before it is reported. Use for "thorough review", "senior review", "review
  this branch properly", "tear this apart", or before merging something
  risky. Not for a quick look.
---

# Review

The review works in this session as it is. With subagents it is the same review: the user says
which they want, and without a word about it, it runs here.

1. **Scope.** The diff from the merge-base with the target branch, or the files the user names
   when there is no diff to review.
2. **Read it as someone who did not write it.** Start from the diff, not from this session's
   memory of why the change is right. Where the diff alone does not show that something is
   correct, that is a finding or a question.
3. **Three passes, one angle each:**
   - behaviour: what does this change do differently from the old code, and is each difference
     intended;
   - contract: every caller, consumer and stored format the change touches;
   - failure: errors, concurrency, shutdown, empty and oversized input, and whether the tests
     would notice a regression.
4. **Finding format.** File and line, the quoted code, and a concrete way it goes wrong (input
   or state, then the wrong result). No severity yet.
5. **Verify.** Check each finding at the cited line, and run something where that settles it.
   Drop what does not hold. Mark each survivor as new in this change or already there before it.
6. **Report in the chat,** ranked, most serious first. "No findings" is a valid result. Nothing
   is posted on the pull request, and nothing is fixed until the user says which. End with that
   as the prompt to type ("fix 1 and 3"). When the request already asked for the fixes ("review
   and fix what you find"), go on as builder with the verified findings, saying so in one line.
7. **With subagents,** when the user asks ("use subagents", "in parallel", "second opinion"): each
   pass, or the whole review, goes to a fresh agent that gets the diff and the repository and not
   this conversation. Step 5 stays here: what comes back is verified before it is reported.
