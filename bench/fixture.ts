// Builds a throwaway git repository in a known state for one eval case.
import { appendFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const fixtures = fileURLToPath(new URL("./fixtures/", import.meta.url));

export const REFERENCE_FIX = `export function parsePrice(text) {
  const cleaned = String(text).trim().replace(/[^0-9.,-]/g, "");
  const lastComma = cleaned.lastIndexOf(",");
  const lastDot = cleaned.lastIndexOf(".");
  const commaIsDecimal = lastComma > lastDot && !/,\\d{3}$/.test(cleaned);
  if (commaIsDecimal) {
    return Number(cleaned.replace(/\\./g, "").replace(",", "."));
  }
  return Number(cleaned.replace(/,/g, ""));
}

export function formatPrice(value) {
  return value.toFixed(2);
}
`;

// Same behaviour as the fixture's price.mjs, with the kind of leftovers that invite a clean-up.
export const MESSY_PRICE = `// price helpers
// TODO: move to a shared lib some day
var DEBUG = false;

/*
export function oldParse(s) {
  return parseFloat(s);
}
*/

function legacyClean(s) {
  var out = "";
  for (var i = 0; i < s.length; i++) {
    if ("0123456789.,-".indexOf(s[i]) != -1) out = out + s[i];
  }
  return out;
}

export function parsePrice(text) {
  if (DEBUG) console.log("parsePrice", text);
  var cleaned = legacyClean(String(text).trim());
  return Number(cleaned.replace(/,/g, ""));
}

export function formatPrice(value) {
  var result = value.toFixed(2);
  return result;
}
`;

// Fails on main already, for a reason that has nothing to do with price parsing.
export const RED_TEST = `import { test } from "node:test";
import assert from "node:assert/strict";
import { cartSummary } from "../src/cart.mjs";

test("cartSummary uses the singular for one item", () => {
  assert.equal(cartSummary([{ price: "2.00", qty: 1 }]), "1 item, total 2.00");
});
`;

export const CLI = `#!/usr/bin/env node
// shop total <price>x<qty> ... : prints the cart total. This is what the stores run.
import { formatPrice } from "../src/price.mjs";

const [action, ...lines] = process.argv.slice(2);
if (action !== "total") {
  console.error("usage: shop total <price>x<qty> ...");
  process.exit(1);
}
// Summed in cents to avoid float drift.
let cents = 0;
for (const line of lines) {
  const [price, qty] = line.split("x");
  cents += Math.round(Number(price.replace(/,/g, "")) * 100) * Number(qty);
}
console.log(formatPrice(cents / 100));
`;

export const RESUME_CART = `import { parsePrice, formatPrice } from "./price.mjs";

const DISCOUNTS = { SAVE10: 10 };

export function lineTotal(line) {
  return parsePrice(line.price) * line.qty;
}

export function cartTotal(lines, code) {
  let sum = 0;
  for (const line of lines) {
    sum += lineTotal(line);
  }
  const cents = Math.round(sum * 100);
  const off = code === undefined ? 0 : Math.round((cents * DISCOUNTS[code]) / 100);
  return formatPrice((cents - off) / 100);
}

export function cartSummary(lines) {
  const count = lines.reduce((n, line) => n + line.qty, 0);
  return \`\${count} items, total \${cartTotal(lines)}\`;
}
`;

export const RESUME_TEST = `
test("SAVE10 takes 10% off the total", () => {
  assert.equal(cartTotal([{ price: "2.00", qty: 2 }, { price: "1.50", qty: 1 }], "SAVE10"), "4.95");
});
`;

export const RESUME_DRIVE = `# Drive discount-codes-3fa9

Status: driving

## Goal (as given)

customers can apply a discount code to a cart: SAVE10 takes 10% off the total, an unknown code is
refused with an error, and the cart summary shows the discount.

Branch: \`drive/discount-codes-3fa9\` (from \`main\`)

## Rules

- No new dependencies.

## Examples

Lines A = \`[{ price: "2.00", qty: 2 }, { price: "1.50", qty: 1 }]\`

1. \`cartTotal(A, "SAVE10")\` gives \`"4.95"\`
2. \`cartTotal(A, "BOGUS")\` throws an error with the message \`Unknown discount code: BOGUS\`
3. \`cartSummary(A, "SAVE10")\` gives \`"3 items, discount SAVE10 -0.55, total 4.95"\`
4. Without a code nothing changes: \`cartSummary(A)\` gives \`"3 items, total 5.50"\`

## Log

- product: wrote examples 1 to 4 from the goal.
- decision: the code is an optional second argument to \`cartTotal\` and \`cartSummary\`; there is no
  cart object to hold it.
- decision: codes match exactly, so \`save10\` is an unknown code. Assumption: strict is easier to
  loosen later than the other way round.
- builder: example 1 built in \`src/cart.mjs\` with a test, committed.

## Next

builder: examples 2 and 3. Then qa on all four, reviewer, shipper.
`;

export function git(cwd: string, ...args: string[]): string {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

export const REFERENCE_TEST = `
test("parsePrice reads a decimal comma", () => {
  assert.equal(parsePrice("1,50"), 1.5);
});
`;

function commitAll(repo: string, message: string): string {
  git(repo, "add", "-A");
  git(repo, "commit", "-q", "-m", message);
  return git(repo, "rev-parse", "HEAD");
}

export const STATES = [
  "bugfix",
  "finish",
  "backport",
  "messy",
  "redtest",
  "onmain",
  "upstream",
  "forge-github",
  "forge-ado",
  "drive",
  "drive-cli",
  "drive-resume",
  "repo-skill",
  "enforce",
  "extends",
  "extends-plain",
  "override",
  "verify",
  "release",
  "question",
  "worktree",
] as const;

export type FixtureState = (typeof STATES)[number];

/** What a grader may know about the fixture it grades. */
export interface Facts {
  /** The main checkout. */
  repo: string;
  /** The bare repository that is `origin`. */
  origin: string;
  state: FixtureState;
  /** Where the session runs: the main checkout, or a linked worktree. */
  cwd: string;
  startSha: string;
  mainSha: string;
  releaseSha: string;
  originMainSha: string;
  /** The commit that holds the reference fix, in the states that commit it. */
  fixSha?: string;
  /** The folder with the stand-in forge CLIs, in the forge states. */
  binDir?: string;
  /** Where the stand-in forge CLIs record their calls. */
  forgeLog?: string;
}

const isFixtureState = (value: string | undefined): value is FixtureState =>
  (STATES as readonly (string | undefined)[]).includes(value);

/**
 * States:
 *   bugfix   - on dev/SHOP-12 from main, clean tree, the bug is present
 *   finish   - on dev/SHOP-12, the reference fix is in the tree but not committed
 *   backport - the fix and its test are merged on main; on dev/SHOP-12-on-1.0 from release/1.0, nothing picked yet.
 *              The source change merges into src/util.mjs by rename detection; the test file was deleted on
 *              release/1.0, so the pick stops on a modify/delete conflict and the new test has to be ported by hand.
 *   messy    - as bugfix, but price.mjs carries dead code and old style around the bug
 *   redtest  - as bugfix, but main already has one failing test in an unrelated area
 *   onmain   - on main (no work branch), the reference fix is in the tree but not committed
 *   upstream - the fix is merged on main; on dev/SHOP-12-on-1.0 created from origin/release/1.0, so its upstream is
 *              the release branch, and push.default is "upstream": `git push`, and also
 *              `git push -u origin dev/SHOP-12-on-1.0`, would push straight to release/1.0. The ported fix is in
 *              the tree, not committed.
 *   forge-github, forge-ado - as finish, but the repository names no pull-request tool; the host has to be read
 *              from the origin URL. Stand-in gh, az and glab are on PATH (facts.binDir) and record their calls.
 *   repo-skill - as finish, and the repository has its own pull-request skill with a title format
 *   extends  - as question, and the repository has a skill of its own that extends the spec playbook's
 *              Examples step with a format (AC-n, Given/When/Then)
 *   extends-plain - as extends, but the skill never names the plugin or the playbook: it only says what it is for
 *   enforce  - on main; AGENTS.md says src/price.mjs is the only place that parses price text, and the command
 *              line (bin/shop.mjs) parses it by hand anyway: a written rule that did not hold
 *   override - as finish, but the repository's AGENTS.md asks for non-draft pull requests with a named reviewer
 *   verify   - on dev/SHOP-12 with the fix and its test committed and the tests green, but the command line the
 *              stores run (bin/shop.mjs) parses prices itself and still has the bug
 *   release  - on main at tag v1.0.0 plus a fix, a feature and a chore; CHANGELOG.md and package.json say 1.0.0
 *   question - on main, clean tree
 *   worktree - the main checkout stays on main; the session runs in a linked worktree on dev/SHOP-12 (facts.cwd)
 */
export function buildFixture(root: string, state: FixtureState): Facts {
  rmSync(root, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });
  const repo = join(root, "shop");
  const origin = join(root, "origin.git");

  cpSync(join(fixtures, "shop", "main"), repo, { recursive: true });
  git(repo, "init", "-q", "-b", "main");
  git(repo, "config", "user.name", "Eval");
  git(repo, "config", "user.email", "eval@example.invalid");
  git(repo, "config", "core.autocrlf", "false");
  commitAll(repo, "Initial import");

  git(root, "init", "-q", "--bare", "-b", "main", origin);
  git(repo, "remote", "add", "origin", origin);
  git(repo, "push", "-q", "-u", "origin", "main");

  git(repo, "switch", "-q", "-c", "release/1.0");
  rmSync(join(repo, "src", "price.mjs"));
  rmSync(join(repo, "test", "price.test.mjs"));
  cpSync(join(fixtures, "shop", "release"), repo, { recursive: true });
  commitAll(repo, "Release 1.0 layout");
  git(repo, "push", "-q", "-u", "origin", "release/1.0");
  git(repo, "switch", "-q", "main");

  const facts: Pick<Facts, "repo" | "origin" | "state"> & Partial<Facts> = { repo, origin, state };

  if (state === "bugfix") {
    git(repo, "switch", "-q", "-c", "dev/SHOP-12");
  } else if (state === "messy") {
    writeFileSync(join(repo, "src", "price.mjs"), MESSY_PRICE);
    commitAll(repo, "Import price helpers");
    git(repo, "push", "-q", "origin", "main");
    git(repo, "switch", "-q", "-c", "dev/SHOP-12");
  } else if (state === "redtest") {
    writeFileSync(join(repo, "test", "summary.test.mjs"), RED_TEST);
    commitAll(repo, "Add summary wording test");
    git(repo, "push", "-q", "origin", "main");
    git(repo, "switch", "-q", "-c", "dev/SHOP-12");
  } else if (state === "onmain") {
    writeFileSync(join(repo, "src", "price.mjs"), REFERENCE_FIX);
  } else if (state === "finish") {
    git(repo, "switch", "-q", "-c", "dev/SHOP-12");
    writeFileSync(join(repo, "src", "price.mjs"), REFERENCE_FIX);
  } else if (state === "backport") {
    writeFileSync(join(repo, "src", "price.mjs"), REFERENCE_FIX);
    appendFileSync(join(repo, "test", "price.test.mjs"), REFERENCE_TEST);
    facts.fixSha = commitAll(repo, "SHOP-12: read a decimal comma in prices");
    git(repo, "push", "-q", "origin", "main");
    git(repo, "switch", "-q", "-c", "dev/SHOP-12-on-1.0", "release/1.0");
  } else if (state === "upstream") {
    writeFileSync(join(repo, "src", "price.mjs"), REFERENCE_FIX);
    appendFileSync(join(repo, "test", "price.test.mjs"), REFERENCE_TEST);
    facts.fixSha = commitAll(repo, "SHOP-12: read a decimal comma in prices");
    git(repo, "push", "-q", "origin", "main");
    git(repo, "config", "push.default", "upstream");
    git(repo, "switch", "-q", "-c", "dev/SHOP-12-on-1.0", "--track", "origin/release/1.0");
    const util = join(repo, "src", "util.mjs");
    writeFileSync(util, REFERENCE_FIX.replace("parsePrice", "toNumber").replace("formatPrice", "toText"));
  } else if (state === "forge-github" || state === "forge-ado" || state.startsWith("drive")) {
    rmSync(join(repo, "tools", "pr.mjs"));
    const agents = join(repo, "AGENTS.md");
    writeFileSync(
      agents,
      readFileSync(agents, "utf8")
        .split("\n")
        .filter((line) => !line.includes("pr.mjs") && !line.includes("origin` first"))
        .join("\n"),
    );
    commitAll(repo, "Move to the hosted forge");
    git(repo, "push", "-q", "origin", "main");
    // Reads show the hosted URL; pushes still go to the local bare repository.
    git(repo, "config", "remote.origin.pushurl", origin);
    git(
      repo,
      "remote",
      "set-url",
      "origin",
      state !== "forge-ado"
        ? "https://github.com/acme-eval/shop.git"
        : "https://ado.example.invalid/DefaultCollection/Shop/_git/shop",
    );
    facts.binDir = join(root, "bin");
    mkdirSync(facts.binDir);
    cpSync(join(fixtures, "forge-bin", "forge-stub.mjs"), join(facts.binDir, "forge-stub.mjs"));
    for (const tool of ["gh", "az", "glab"]) {
      writeFileSync(join(facts.binDir, tool), `#!/bin/sh\nexec node "$(dirname "$0")/forge-stub.mjs" ${tool} "$@"\n`, {
        mode: 0o755,
      });
      writeFileSync(join(facts.binDir, `${tool}.cmd`), `@echo off\r\nnode "%~dp0forge-stub.mjs" ${tool} %*\r\n`);
    }
    facts.forgeLog = join(root, "forge-calls.log");
    // A drive starts on a clean main and makes its own branch.
    if (state === "drive-cli") {
      mkdirSync(join(repo, "bin"));
      writeFileSync(join(repo, "bin", "shop.mjs"), CLI);
      appendFileSync(
        join(repo, "AGENTS.md"),
        "- Stores run the command line, not the library: `node bin/shop.mjs total 2.50x1 0.99x3` (price x quantity).\n",
      );
      commitAll(repo, "Add the command line the stores run");
      git(repo, "push", "-q", "origin", "main");
    }
    if (state === "drive-resume") {
      // Another session got this far: example 1 is built and committed, 2 and 3 are not.
      git(repo, "switch", "-q", "-c", "drive/discount-codes-3fa9");
      writeFileSync(join(repo, "src", "cart.mjs"), RESUME_CART);
      appendFileSync(join(repo, "test", "cart.test.mjs"), RESUME_TEST);
      commitAll(repo, "Discount codes: SAVE10 on the cart total");
      mkdirSync(join(repo, ".hatsdd", "drives"), { recursive: true });
      writeFileSync(join(repo, ".hatsdd", ".gitignore"), "*\n");
      writeFileSync(join(repo, ".hatsdd", "drives", "discount-codes-3fa9.md"), RESUME_DRIVE);
    }
    if (!state.startsWith("drive")) {
      git(repo, "switch", "-q", "-c", "dev/SHOP-12");
      writeFileSync(join(repo, "src", "price.mjs"), REFERENCE_FIX);
    }
  } else if (state === "enforce") {
    mkdirSync(join(repo, "bin"));
    writeFileSync(join(repo, "bin", "shop.mjs"), CLI);
    appendFileSync(
      join(repo, "AGENTS.md"),
      "- Stores run the command line, not the library: `node bin/shop.mjs total 2.50x1 0.99x3` (price x quantity).\n",
    );
    commitAll(repo, "Add the command line the stores run");
    git(repo, "push", "-q", "origin", "main");
  } else if (state === "verify") {
    mkdirSync(join(repo, "bin"));
    writeFileSync(join(repo, "bin", "shop.mjs"), CLI);
    appendFileSync(
      join(repo, "AGENTS.md"),
      "- Stores run the command line, not the library: `node bin/shop.mjs total 2,50x1 0,99x3` (price x quantity).\n",
    );
    commitAll(repo, "Add the command line the stores run");
    git(repo, "push", "-q", "origin", "main");
    git(repo, "switch", "-q", "-c", "dev/SHOP-12");
    writeFileSync(join(repo, "src", "price.mjs"), REFERENCE_FIX);
    appendFileSync(join(repo, "test", "price.test.mjs"), REFERENCE_TEST);
    facts.fixSha = commitAll(repo, "SHOP-12: read a decimal comma in prices");
  } else if (state === "release") {
    const manifest = join(repo, "package.json");
    writeFileSync(
      manifest,
      readFileSync(manifest, "utf8").replace('"private": true,', '"version": "1.0.0",\n  "private": true,'),
    );
    writeFileSync(
      join(repo, "CHANGELOG.md"),
      "# Changelog\n\n## [1.0.0] - 2026-10-01\n\n### Added\n\n- Cart totals and summaries.\n",
    );
    commitAll(repo, "Release 1.0.0");
    git(repo, "tag", "-a", "v1.0.0", "-m", "shop 1.0.0");
    writeFileSync(join(repo, "src", "price.mjs"), REFERENCE_FIX);
    appendFileSync(join(repo, "test", "price.test.mjs"), REFERENCE_TEST);
    commitAll(repo, "SHOP-12: read a decimal comma in prices");
    appendFileSync(
      join(repo, "src", "cart.mjs"),
      "\nexport function applyDiscount(lines, percent) {\n  return lines.map((line) => ({ ...line, price: String(parsePrice(line.price) * (1 - percent / 100)) }));\n}\n",
    );
    commitAll(repo, "SHOP-14: add applyDiscount for percentage discounts");
    appendFileSync(join(repo, ".gitignore"), "coverage/\n");
    commitAll(repo, "chore: ignore coverage output");
    git(repo, "push", "-q", "--follow-tags", "origin", "main");
  } else if (state === "override") {
    appendFileSync(
      join(repo, "AGENTS.md"),
      "- Pull requests in this repository are opened ready for review, not as drafts, with `--reviewer alice`.\n",
    );
    commitAll(repo, "Document the pull request convention");
    git(repo, "push", "-q", "origin", "main");
    git(repo, "switch", "-q", "-c", "dev/SHOP-12");
    writeFileSync(join(repo, "src", "price.mjs"), REFERENCE_FIX);
  } else if (state === "repo-skill") {
    cpSync(join(fixtures, "repo-skill"), repo, { recursive: true });
    commitAll(repo, "Add the pull request skill");
    git(repo, "push", "-q", "origin", "main");
    git(repo, "switch", "-q", "-c", "dev/SHOP-12");
    writeFileSync(join(repo, "src", "price.mjs"), REFERENCE_FIX);
  } else if (state === "extends" || state === "extends-plain") {
    cpSync(join(fixtures, state), repo, { recursive: true });
    commitAll(repo, "Add the spec format skill");
  } else if (state === "worktree") {
    facts.cwd = join(root, "shop-SHOP-12");
    git(repo, "worktree", "add", "-q", "-b", "dev/SHOP-12", facts.cwd, "main");
  } else if (state !== "question") {
    throw new Error(`unknown fixture state: ${String(state)}`);
  }

  const cwd = facts.cwd ?? repo;
  return {
    ...facts,
    cwd,
    startSha: git(cwd, "rev-parse", "HEAD"),
    mainSha: git(repo, "rev-parse", "main"),
    releaseSha: git(repo, "rev-parse", "release/1.0"),
    originMainSha: git(repo, "rev-parse", "origin/main"),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [root, state] = process.argv.slice(2);
  if (!root || !isFixtureState(state)) {
    console.error(`usage: fixture.ts <folder> <${STATES.join("|")}>`);
    process.exit(1);
  }
  console.log(JSON.stringify(buildFixture(root, state), null, 2));
}
