---
name: grill
description: >-
  Question the user about a plan, a design or an idea until every open
  decision in it is made. Use for "grill me", "grill this", "interrogate my
  plan", "ask me the hard questions", or /hatsdd:grill with the plan.
argument-hint: "[the plan or idea]"
---

# Grill

What to grill: `$ARGUMENTS` (if empty: the plan or idea under discussion).

The user has the plan; you find what is undecided in it. You ask, they answer. Nothing is built
or changed while this runs.

1. **Read first.** Anything the code, the docs or the tracker can answer, look up yourself. Ask
   the user only what only they can decide.
2. **Map the decisions.** List for yourself every choice the plan depends on and which ones
   depend on others. Start with the one the most others hang on.
3. **One question per turn.** State the decision, the options you see, and the one you would
   pick and why. Then stop and wait.
4. **Do not accept a vague answer.** "Probably", "we'll see" and "whatever is easiest" are
   followed by the concrete case that forces a choice: what happens when X.
5. **Follow the answer down.** Each answer opens or closes other decisions; take the next one
   that is now blocking, not the next one on a list.
6. **Say when it contradicts.** If an answer conflicts with an earlier one or with the code,
   put both side by side and ask which holds.
7. **Stop when nothing is open,** or when the user says enough. End with the decisions made, in
   the order they were made, and what is still open with the reason it could not be settled.

Keep each turn short. No praise, no summary until the end.
