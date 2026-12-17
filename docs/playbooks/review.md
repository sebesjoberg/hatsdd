# review

The reviewer hat: a change is read as if by someone who did not write it, and every finding is
checked before it is reported.

## When it runs

"thorough review", "senior review", "review this branch properly", "tear this apart". Not for a
quick look.

## What it does

Takes the diff from the merge-base. Reads it without leaning on the session's memory of why the
change is right. Makes three passes, one angle each: what behaves differently, which callers and
stored formats are touched, and how it fails. Checks every finding at the cited line, drops what
does not hold, and reports the rest in the chat, ranked, ending with which to fix as the prompt
to type; when the request asked for the fixes too, it goes on as builder. It runs in the session you are in; say "use subagents" or
"second opinion" and the passes go to fresh agents instead, with the findings still verified
here.

## Why it has this shape

- **In the session or with subagents, your call.** In the session it costs one session and you
  can watch it. With subagents the reviewers have not seen the author's reasoning, which is worth
  having on a risky change. The playbook is the same; it does not choose for you.
- **Start from the diff.** The author of a change, human or model, reads what they meant to
  write. Starting from the diff is the cheapest way to read what is there.
- **One angle per pass.** A single read-through finds what it happens to notice.
- **Verify before reporting.** An unverified finding costs the reader more than it saves.
- **Nothing is posted or fixed.** The user decides which findings matter.

## Evidence

**Routes.** The procedure is **unmeasured**.

## Make it yours

A team's own review checklist belongs in the repository and is read as part of the repo rules
for the area.
