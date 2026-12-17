---
name: work-item
description: >-
  Implement a ticket: a user story, a feature or a bug fix. Use when the user
  gives a ticket id or pastes a ticket and wants it built or fixed ("US 123",
  "PROJ-456: ...", "fix this bug", "implement this"), or says "go ahead" on one.
---

# Work item

1. **Goal.** Say in one sentence what will be true when this is done, and the smallest change
   that gets there.
2. **Size.** If the cause is known and the change fits in about three files, start. Otherwise
   list the steps in the reply, each ending in something you can check, and start. The list
   lives in the reply, not in a file.
3. **Repo rules.** Read the nearest `AGENTS.md` for the area. Follow every repo skill that covers
   the code you touch (tests, texts, serialization, database updates).
4. **Reproduce a bug first.** A failing test or a command whose output shows the symptom.
5. **Fix where the fault starts.** If the symptom shows in one place and the wrong value is made
   in another, the change goes in the other.
6. **Test the behaviour** a caller or user can observe.
7. **Run the project's checks after the last edit** and read the result.
8. **Hand over.** The work stays local: no push and no pull request until asked. Reply with what
   changed, the check you ran and its result, and what is worth trying by hand, and end with the
   next step as the prompt to type (usually "make a pr"). When the request already asked for it
   ("fix it and make a pr"), go on as shipper with `hatsdd:finish` instead, saying so in one line.
