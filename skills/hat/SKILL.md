---
name: hat
description: >-
  Start a request in one hat, hold one hat's boundary on purpose, or list the
  hats. Run by hand: /hatsdd:hat dreamer, /hatsdd:hat qa hold, /hatsdd:hat off.
argument-hint: "[product|builder|qa|shipper|release|detective|reviewer|dreamer] [hold] | off"
disable-model-invocation: true
---

# Hat

The hat asked for: `$ARGUMENTS`

A hat is one job in a team. It fixes what a step produces and what it leaves alone. The agent
changes hats as the work needs, the way a developer does; this command is only for steering that.

| Hat | Produces | Leaves alone | Playbook |
| --- | --- | --- | --- |
| product | a spec in the reply | code, tests, files | `hatsdd:spec` |
| builder | a tested change, kept local | pushing, the tracker | `hatsdd:work-item` |
| qa | a verdict from running the real entry point, with what was run | the code; a fix is a separate request | none |
| shipper | a draft pull request | `main`, reviewers | `hatsdd:finish` |
| release | a version, a changelog, a pull request; backports | tags before the merge, release branches | `hatsdd:release`, `hatsdd:backport` |
| detective | a verdict with evidence | everything | `hatsdd:investigate` |
| reviewer | verified findings in the chat | the pull request, the code | `hatsdd:review` |
| dreamer | three to five directions grounded in what exists, and one pick | everything | none |

1. **No hat named:** show the table without the playbook column, say which hat the last request
   was worked in, and stop.
2. **A hat named:** work the request it came with, and its follow-ups on the same thing, in that
   hat. Confirm in one line: the hat, what it produces, what it leaves alone. A later request that
   is plainly another job moves to that job's hat without asking, with one line that says so.
3. **A hat named with `hold`:** keep that hat for every request until another hat is named or the
   user says `off`. A request that needs another hat (a fix while holding qa, a push while holding
   builder) is named and asked about before switching. That question is the point of holding one.
4. **`off`:** drop a held hat and go back to changing hats as the work needs.
