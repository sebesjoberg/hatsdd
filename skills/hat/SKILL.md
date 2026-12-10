---
name: hat
description: >-
  Put on one hat for the rest of the session, or list the hats. Run by hand:
  /hatsdd:hat qa, /hatsdd:hat product, /hatsdd:hat off.
argument-hint: "[product|builder|qa|shipper|release|detective|reviewer|dreamer|off]"
disable-model-invocation: true
---

# Hat

The hat asked for: `$ARGUMENTS`

A hat is one job in a team. It fixes what a request produces and what it leaves alone.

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

1. **No hat named:** show the table without the playbook column, say which hat the session has
   been wearing, and stop.
2. **A hat named:** wear it for every request from here on, until another hat is named or the
   user says `off`. Confirm in one line: the hat, what it produces, what it leaves alone.
3. **A request that needs another hat** (a fix while wearing qa, a push while wearing builder):
   say which hat it needs and ask before switching. That question is the point of wearing one.
4. **`off`:** go back to picking the hat from each request.
