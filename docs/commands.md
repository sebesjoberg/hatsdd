# Commands

Nine things to type when you want them. They are skills like the playbooks, but they describe
a kind of answer, not a procedure, and none of them changes your code (`miss` writes one note in your home folder).

| Command | Also starts on | What you get |
| --- | --- | --- |
| `/hatsdd:hat <name> [hold]` | by hand only | That hat for the request it comes with; a later request for another job moves on with one line. With `hold`, the hat stays until `off`, and work outside it is asked about first. No name lists the hats. |
| `/hatsdd:eli5 [topic]` | "eli5", "in plain words", "I don't get it" | One true sentence, one everyday comparison and where it breaks, the file where it happens, why anyone cares. Under 150 words. |
| `/hatsdd:tldr` | "where are we", "status", "catch me up" | Six lines read from the repository: what the branch is for, committed, uncommitted, checks, what is left, the next prompt to type. |
| `/hatsdd:handoff` | "hand this over", "I'm done for today" | A note for a reader who saw none of the session: goal, state, decisions, what was tried and dropped, what is open, traps. |
| `/hatsdd:duck [level] [topic]` | "rubber duck", "talk this through with me" | A senior developer to think out loud with, one short turn at a time, each ending in one question. The level is `gentle`, `straight` (the default) or `harsh`; "gentler" and "harsher" change it, "thanks duck" ends it. |
| `/hatsdd:miss [what]` | by hand only | Writes down something that just went wrong in real work, in `~/.hatsdd/field-notes.md`, and carries on. `reflect` reads the notes later. |
| `/hatsdd:drive <goal>` | never by itself | Drives a large goal to a draft pull request without you steering each step. See below. |
| `/hatsdd:grill [plan]` | "grill me", "ask me the hard questions" | One question per turn about a plan, each with the options and the one it would pick, until nothing is undecided. Ends with the decisions made and what is still open. |
| `/hatsdd:challenge [what]` | "poke holes", "what am I missing" | The three strongest objections, each concrete, the cheapest alternative, and a verdict. If the plan holds up, it says so. |

## Why these are not held to the eval rule

The rule is for text that acts without being asked: the working agreements, the hats, a
playbook that starts on its own. Its cost is paid in every session, so it has to prove itself.
A command runs when you type it and you see at once whether you like the answer. These are
**unmeasured** and stay as long as they get used.

## Wearing a hat on purpose

Normally you never name a hat: the agent changes hats as the work needs and stops before what
others see (see [Hats](hats.md)). `/hatsdd:hat dreamer` steers one request into a hat it would
not have picked, and the session moves on from it when the next request is plainly another job.
`/hatsdd:hat qa hold` is for when you want the boundary held for a while: a testing session
where nothing should be fixed, a reading session where nothing should change. The agent then
asks before doing work that belongs to another hat, until `/hatsdd:hat off`.

## The duck's levels

The level changes how something is said, never whether it is true. `gentle` asks before
telling and raises one thing per turn. `straight` states the problem and the reason. `harsh` is
a reviewer with no time: the weakest point first, in a sentence, and why it will hurt. At every
level the criticism is about the work and comes with a reason, and a sound idea gets "this is
fine".

Duck, grill or challenge? `challenge` is one answer: the case against a plan, and a verdict.
`grill` asks you the questions until the plan has no undecided parts. `duck` is a conversation
in which you do the thinking and it keeps you honest.

## Drive

Most of the time the agent changes hats on its own and stops before anything others will see,
for you to say the next step. `drive` is for the times you want to hand over that seat as well:
you give a goal, and the agent sets every next step until a draft pull request.
[Who drives](driving.md) explains the idea and when to use it.

- **No fixed order.** At each step it names what is missing most and picks the hat that produces
  it. Choosing the hat is the job being handed over, so a fixed pipeline would miss the point.
- **Boundaries still hold.** Qa that finds a fault reports it and does not fix it; the driver
  then switches to builder, and that switch is a line in the log.
- **Done is fixed before building.** The first step turns the goal into runnable examples. They
  change only by going back to the product hat, with the change logged.
- **Three orderings, nothing more:** examples before building; qa on every example and a review
  of the whole diff before shipping; a step that failed twice is not retried the same way.
- **It stops where you would want a say:** at a draft pull request, with the examples, their
  results and the decision log in the description.
- **Each drive has its own file,** `.hatsdd/drives/<id>.md`, so several can run in one repository,
  a long one survives a full context, and `/hatsdd:drive <id>` resumes it in a new session.
  With no argument the command lists the drives.

Evidence: six bench cases, passing on Sonnet and Opus: a plain drive, hats worn by subagents, a
resume from the drive file, a rule that blocks the only way forward, a goal that never names
the real entry point, and a goal with several parts. The numbers and the one real miss (a drive
file left behind the work) are in [bench/RESULTS.md](../bench/RESULTS.md). Every drive so far
took under three minutes, so a drive long enough to fill a context is still untested.

Two things you set when you start a drive:

- **Rules.** Limits for the whole drive, typed with the goal or written under `## Rules` in the
  drive file: "no new dependencies", "check in after every step". The driver can decide many
  things on its own, but it cannot decide its way past a rule; it stops and tells you.
- **Subagents.** Off unless you ask. Say "with subagents" and a hat may be worn by a subagent,
  which gets the drive file and that hat's boundary. What it hands back is checked in your
  session before it counts.
