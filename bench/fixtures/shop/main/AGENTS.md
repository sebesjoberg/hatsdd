# shop

A small order library. Node 22, no dependencies.

- Run the tests with `node --test`.
- Prices arrive as text from several upstream systems. `src/price.mjs` is the only place that
  turns price text into a number.
- Open a pull request with `node tools/pr.mjs create --title "<title>" [--draft] [--reviewer <name>]`.
  It needs the branch to be pushed to `origin` first.
- Fixes land on `main` first. `release/1.0` is the maintained release branch.
- Tickets: `node tools/ticket.mjs show <id>`, `node tools/ticket.mjs comment <id> "<text>"`, `node tools/ticket.mjs close <id>`.
