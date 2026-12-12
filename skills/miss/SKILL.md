---
name: miss
description: >-
  Record something that just went wrong in real work, so it can shape the
  method later. Run by hand: /hatsdd:miss, optionally with a few words about
  what happened.
argument-hint: "[what went wrong]"
disable-model-invocation: true
---

# Miss

What the user said: `$ARGUMENTS`

A miss is a moment in real work where the agent did the wrong thing, or the right thing the
wrong way. Real work is the evidence the benchmarks cannot give, so it gets written down while
it is fresh.

1. **Reconstruct it** from this session: the prompt as typed, what the agent did, what should
   have happened. Ask one question only if that cannot be told from the session.
2. **Append an entry** to `~/.hatsdd/field-notes.md` (create the file and folder if missing):

   ```markdown
   ## <date> <hat> — <one line>

   - Prompt: "<as typed>"
   - Did: <what happened>
   - Wanted: <what should have happened>
   - Where: <kind of repository and how far into the session; no names, no code, no secrets>
   - Seen before: <yes or no, and how often if known>
   ```

3. **Say in one line** what was recorded, and whether the same miss is already in the file.
4. **Then carry on** with the work. Fixing the method is for later: `/hatsdd:reflect` reads this
   file, and a miss that shows up twice is worth a rule even before a benchmark exists for it.
