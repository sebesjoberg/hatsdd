# Commands

Eight things to type when you want them. They are skills like the playbooks, but they describe
a kind of answer, not a procedure, and none of them changes your code (`miss` writes one note in your home folder).

| Command | Also starts on | What you get |
| --- | --- | --- |
| `/hatsdd:hat <name>` | by hand only | That hat for the rest of the session; a request outside it is named and asked about first. No name lists the hats; `off` goes back to one hat per request. |
| `/hatsdd:eli5 [topic]` | "eli5", "in plain words", "I don't get it" | One true sentence, one everyday comparison and where it breaks, the file where it happens, why anyone cares. Under 150 words. |
| `/hatsdd:tldr` | "where are we", "status", "catch me up" | Six lines read from the repository: what the branch is for, committed, uncommitted, checks, what is left, the next prompt to type. |
| `/hatsdd:handoff` | "hand this over", "I'm done for today" | A note for a reader who saw none of the session: goal, state, decisions, what was tried and dropped, what is open, traps. |
| `/hatsdd:duck [level] [topic]` | "rubber duck", "talk this through with me" | A senior developer to think out loud with, one short turn at a time, each ending in one question. The level is `gentle`, `straight` (the default) or `harsh`; "gentler" and "harsher" change it, "thanks duck" ends it. |
| `/hatsdd:miss [what]` | by hand only | Writes down something that just went wrong in real work, in `~/.hatsdd/field-notes.md`, and carries on. `reflect` reads the notes later. |
| `/hatsdd:grill [plan]` | "grill me", "ask me the hard questions" | One question per turn about a plan, each with the options and the one it would pick, until nothing is undecided. Ends with the decisions made and what is still open. |
| `/hatsdd:challenge [what]` | "poke holes", "what am I missing" | The three strongest objections, each concrete, the cheapest alternative, and a verdict. If the plan holds up, it says so. |

## Why these are not held to the eval rule

The rule is for text that acts without being asked: the working agreements, the hats, a
playbook that starts on its own. Its cost is paid in every session, so it has to prove itself.
A command runs when you type it and you see at once whether you like the answer. These are
**unmeasured** and stay as long as they get used.

## Wearing a hat on purpose

Normally the hat is picked from each request. `/hatsdd:hat qa` is for when you want the
boundary held for a while: a testing session where nothing should be fixed, a reading session
where nothing should change. The agent then asks before doing work that belongs to another hat.

## The duck's levels

The level changes how something is said, never whether it is true. `gentle` asks before
telling and raises one thing per turn. `straight` states the problem and the reason. `harsh` is
a reviewer with no time: the weakest point first, in a sentence, and why it will hurt. At every
level the criticism is about the work and comes with a reason, and a sound idea gets "this is
fine".

Duck, grill or challenge? `challenge` is one answer: the case against a plan, and a verdict.
`grill` asks you the questions until the plan has no undecided parts. `duck` is a conversation
in which you do the thinking and it keeps you honest.
