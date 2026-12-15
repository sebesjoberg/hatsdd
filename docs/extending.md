# Extending playbooks

A playbook is an outline: what the hat produces, what it leaves alone, and a list of named
steps. You can use it as it is, extend one step, or replace it.

| You want | You write | What happens |
| --- | --- | --- |
| One step done your way | A skill whose description opens with `Extends hatsdd:<playbook>, the <step> step:` | The playbook runs; that step follows your skill |
| The whole job done your way | A skill of your own for the same job | Yours replaces the one here |
| A job nothing covers | A new playbook, with `/hatsdd:new-playbook` | It stands beside the others |

## An extension

```markdown
---
name: writing-specs
description: >-
  Extends hatsdd:spec, the Examples step: how acceptance examples are written
  in this repository.
---

# Writing specs

## Examples

Each example is numbered AC-1, AC-2 and so on, as Given, When, Then lines.
```

It lives where your skills live: `.claude/skills/` in a repository for the team, or your user
skills folder for yourself. It holds only the step it changes. The playbook's boundary is not
something an extension changes: `spec` still builds nothing, `investigate` still changes
nothing.

Because the playbook stays in the plugin, an update to it reaches you; your extension is the
only part you maintain.

## Evidence

Bench case `extends`: a repository skill extends the Examples step of `spec` with its own
format. With the plugin, 3 of 3 runs on Sonnet and on Opus wrote the examples in that format,
changed no files and kept the other steps. No text in the plugin was needed for this; the
description line is what the model goes by. One format, one playbook, so treat it as a start.
