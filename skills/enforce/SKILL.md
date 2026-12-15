---
name: enforce
description: >-
  Turn a lesson that keeps coming back into a check that fails, so that nobody
  has to remember it. Run by hand with /hatsdd:enforce and the lesson.
argument-hint: "[the lesson, or the mistake that keeps happening]"
disable-model-invocation: true
---

# Enforce

The lesson: `$ARGUMENTS`

A rule in prose works when someone reads it. A rule in a check works every time, and its failure
message is read at the moment it matters, by people and by agents.

1. **The lesson** in one sentence, and the places it was broken: in the tree now, and in the
   history or review comments when they are at hand. With no real place, say so and stop: a rule
   for a mistake nobody made is noise.
2. **Can a machine see it?** A pattern in the code, the file layout, the names or the
   dependencies can be checked. A matter of judgement cannot; it belongs in `AGENTS.md`, and
   this stops here.
3. **The lowest rung that holds:** a type or an interface that makes the mistake impossible to
   write; else a rule the repository's linter already has, switched on; else a custom rule in
   that linter; else a test that reads the source. No new tool or dependency for one rule.
4. **Fix what is there,** so the tree passes. When there are too many places, the rule starts
   with those listed as known offences, and the reply says how many.
5. **Prove it both ways.** The checks fail with an offence put back. They pass on a line that
   looks like the offence and is fine: name one and try it. Narrow the rule until both hold; an
   opt-out comment is the last resort.
6. **The message is the instruction.** It says what to use instead and where that lives, in one
   line: the next reader is in the middle of a task.
7. **Wire it in** to the command the project already runs for its checks, locally and in CI. A
   rule that needs a command of its own does not get run.
8. **Replace the prose.** The line in `AGENTS.md` or the style guide now points at the check, or
   goes.
9. **Hand back** the rule, where it runs, the offence it failed on, the look-alike it passed and
   what was fixed. The work stays local.
