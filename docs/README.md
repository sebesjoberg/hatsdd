# HatsDD wiki

One page per part: what it is for, why it has the shape it has, what the measurements say about
it, and how to change it for yourself. The numbers themselves are in
[bench/RESULTS.md](../bench/RESULTS.md).

## Start here

- [The thinking behind hatsdd](thinking.md): why there are so few rules.
- [Hats](hats.md): one agent, a hat per job, and why.
- [Who drives](driving.md): you in the loop by default, and handing over the driver's seat.
- [Extending playbooks](extending.md): change one step with a plain skill of your own, or
  replace a playbook.
- [Working agreements](working-agreements.md): the few hundred words every session gets.
- [Hooks](hooks.md): what runs without the model deciding to.
- [Commands](commands.md): `hat`, `drive`, `duck`, `grill`, `challenge`, `eli5`, `tldr`, `handoff`, `miss`.
- [Other coding agents](agents.md): what installs where, and what is verified.

## Playbooks, by hat

| Hat | Playbook | Typical prompt |
| --- | --- | --- |
| product | [spec](playbooks/spec.md) | "spec this: ..." |
| builder | [work-item](playbooks/work-item.md) | "SHOP-12, go ahead" |
| shipper | [finish](playbooks/finish.md) | "make a pr" |
| release | [release](playbooks/release.md) | "release" |
| release | [backport](playbooks/backport.md) | "fix this cp", "take this to 8.0" |
| detective | [investigate](playbooks/investigate.md) | "why does X happen" |
| reviewer | [review](playbooks/review.md) | "review this properly" |

## Not hats

Some parts belong to no hat and apply under all of them: the
[working agreements](working-agreements.md), the [hooks](hooks.md), the [commands](commands.md),
and three playbooks that maintain the method itself: [reflect](playbooks/reflect.md),
[enforce](playbooks/enforce.md) and [new-playbook](playbooks/new-playbook.md).

## How to read the evidence lines

Each page ends with what was measured. Three words are used on purpose:

- **Measured**: a behaviour case fails without the part and passes with it.
- **Routes**: a short prompt fires the playbook, checked with `claude plugin eval`. That shows it
  is found, not that it helps.
- **Unmeasured**: no case shows a difference yet. The part is a written procedure, kept because
  the job cannot be graded from one prompt, and it is the first candidate for removal.
