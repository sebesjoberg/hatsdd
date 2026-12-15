# Extending playbooks

A playbook is an outline: what the hat produces, what it leaves alone, and a list of named
steps. You can use it as it is, change one step, or replace it. None of this ties your skills
to HatsDD: a skill never has to name the plugin or a playbook.

| You want | You write | What happens |
| --- | --- | --- |
| One step done your way | A skill that says in plain words what it is for | The playbook runs; that step follows your skill |
| The whole job done your way | A skill of your own for the same job | Yours replaces the one here |
| A job nothing covers | A new playbook, with `/hatsdd:new-playbook` | It stands beside the others |

## A step skill

```markdown
---
name: acceptance-examples
description: How acceptance examples are written in this repository.
---

# Acceptance examples

Each example is numbered AC-1, AC-2 and so on, as Given, When, Then lines.
```

That is the whole of it. The description is what gets it picked, so use the words of the step
it is about. The same skill works without HatsDD and with any other set of playbooks.

| Playbook | Steps a skill of yours can take |
| --- | --- |
| `spec` | today, wanted, examples, out of scope, open questions |
| `work-item` | repo rules, reproducing a bug, tests, checks, hand-over |
| `finish` | checks, pre-PR review, commit message, push, pull request |

The other playbooks list their steps on their own pages.

It lives where your skills live: in the repository for the team, or in your user skills folder
for yourself. A step skill does not change the playbook's boundary: `spec` still builds
nothing, `investigate` still changes nothing.

Because the playbook stays in the plugin, an update to it reaches you; your step skill is the
only part you maintain.

## Evidence

Two bench cases on `spec`, three runs each on Sonnet and Opus, all passing with the plugin:

- `extends-plain`: the skill's description is only "How acceptance examples are written in this
  repository". The examples came out in its format, no files changed, the other steps were kept.
- `extends`: the same with a description that names the playbook. No better, so naming it is
  not needed.

No text in the plugin was needed for this. Untested: a skill in the user's own folder, and a
step in the middle of `work-item`. `finish` handing the pull request to a repository's own
skill is the bench case `repo-skill`.
