---
name: open-pr
description: How pull requests are opened in this repository. Use whenever a pull request is created here.
---

# Opening a pull request in shop

- Title: `[SHOP] <ticket id> <summary in the imperative>`, for example `[SHOP] SHOP-12 Read decimal commas in prices`.
- Create it with `node tools/pr.mjs create --title "<title>" --base main`.
- The body is not used by this forge.
