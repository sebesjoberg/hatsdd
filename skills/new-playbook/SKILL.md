---
name: new-playbook
description: >-
  Turn a loop the user repeats into a playbook of their own, kept only if it
  changes what the model does. Run by hand with /hatsdd:new-playbook.
disable-model-invocation: true
---

# New playbook

A playbook is a skill: a short numbered procedure for one job that comes back, written so each
step ends in something that can be checked.

It comes in two shapes. A **new playbook** covers a job nothing covers yet. A **step skill**
changes one step of a playbook that exists: an ordinary skill whose description says in plain
words what it is for ("how acceptance examples are written here", "how pull requests are opened
here"), holding only that step. It names no plugin and no playbook; the playbook picks it up by
what it covers and runs its other steps as before. Prefer the step skill when only a step
differs.

1. **The loop.** Ask what the user keeps typing and what keeps going wrong, in their own words.
   One job per playbook. Collect the two or three short prompts that should start it.
2. **Baseline first.** Start a fresh session without the playbook (a new terminal, or
   `claude -p`, in a scratch copy of the repository), give it one of those prompts, and look at
   what it does. Note only what it gets wrong. If it gets nothing wrong, say so and stop: the
   playbook is not needed.
3. **Write it** for what the baseline got wrong, and nothing else:
   - the description states when to use it, with the user's own trigger phrases; it does not
     summarise the steps;
   - five to eight numbered steps, each a positive instruction with a condition the model can
     observe, in the order they happen;
   - a convention the model cannot guess is stated once, with the reason in a clause;
   - a command that has a safe and an unsafe form shows the safe form in full;
   - the last step says what to hand back.
4. **Where it lives.** In the repository, at `.claude/skills/<name>/SKILL.md`, when it is about
   this codebase; colleagues and subagents then read it too. In `~/.claude/skills/` when it is
   about how this user works everywhere.
5. **Run the same prompt again** with the playbook in place, three times. Keep the playbook if
   the baseline mistakes are gone; cut every step whose removal changes nothing.
6. **Report** the before and after, and the final text.
