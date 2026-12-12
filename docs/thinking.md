# The thinking behind HatsDD

## The starting point

Agent workflow frameworks are mostly prose: principles, mandatory phases, tables of excuses the
model must not make. Reading a dozen of them side by side showed two things. They disagree on
almost everything except that their own instructions matter. And the few that measured found
that much of the text did nothing, or did harm: one project deleted skills that failed to beat a
plain prompt, another found that prohibitions produced worse results than no guidance at all.

So hatsdd started from the measurement, not from the method.

## What the measurements said

Each candidate rule got a case: a small repository in a known state, one short prompt, and a
grader written in code. Each case ran on two models, first with no plugin at all.

Most of what frameworks spend their words on, the models already did. Fix the bug where it
starts. Add a test. Run the tests after the last edit. Do not trust a ticket that blames the
wrong function. Report the unrelated test that was already red. Port a cherry-pick into the
shape of the release branch. Work out whether the repository is on GitHub or Azure DevOps and use
the right tool. All of that passed without help, so none of it is in the plugin.

What failed without help fell into four kinds:

- **Conventions nobody can guess.** Is a pull request opened as a draft? May the agent close the
  ticket? How long should an answer to a design question be? A model has no way to know, and
  picks the busy option.
- **One procedure with a trap.** A work branch that tracks a release branch, and a push command
  that looks safe and is not. Both models pushed to the release branch every time.
- **Doing the wrong job.** "Spec this" was answered with tests written into the repository,
  "verify" with an unasked fix, "release" with a backport. The model is good at each job; it
  does not know which one was asked for or where it stops. That is what the hats are for.
- **Mistakes that depend on the session, not the task.** Editing the wrong checkout after a
  subagent hands back a path. One-prompt cases did not reproduce it, so it is guarded by a hook
  and labelled unproven.

## The three parts, and why each is the shape it is

- **Working agreements**, under 400 words in every session. Conventions have to be present before
  the first prompt, including prompts too short to trigger anything ("go ahead", "make a pr").
  Each default is the safe side of a choice that is hard to undo: a draft can be published, a
  notified reviewer cannot be un-notified. A repository or a user overrides any of them by saying
  so in their own instructions; that is tested.
- **Playbooks**, one per loop that repeats. A playbook is a short numbered procedure where each
  step ends in something checkable. It loads only when its job comes up, so a long one costs
  nothing the rest of the time. It carries procedure, not values: the safe form of a command, the
  order of steps, what to hand back.
- **Hooks**, for what must hold regardless of what the model was thinking. A hook costs no
  context and cannot be argued with. Anything that can be a hook, a lint or a test should be one;
  prose is the last resort.

## The rules for changing it

1. No rule without a failing baseline. If a fresh session does it right without the line, the
   line stays out.
2. Short positive instructions with a condition the model can observe. A reason goes in a
   clause, not a paragraph.
3. Switch a part off and run again. A part that changes nothing is removed.
4. Rerun the baseline when the models change. Rules expire.

## Benchmarks are the floor, real work is the judge

The eval cases are good at two things: showing that a line does nothing, and catching a
regression when something changes. They are small, single-prompt and written by the same person
who wrote the rule, so they cannot show how the method holds up in the fourth hour of a real
ticket in a large codebase.

Real work can. So it counts as evidence too: `/hatsdd:miss` writes down a moment where the
agent did the wrong thing, while it is fresh, and `/hatsdd:reflect` reads those notes. A miss
that shows up twice in real work is worth a rule even before a benchmark exists for it; the
benchmark is written afterwards, to keep the rule honest when the models change.

## What this does not claim

The cases are small and single-turn. They show where current models need help on tasks like
these, not how an agent holds up four hours into a large codebase. The playbooks for
investigating, reviewing and reflecting are procedures for work a single prompt cannot grade,
and are marked as unmeasured on their pages. The method is the durable part: the list of rules
is whatever the last run left standing.
