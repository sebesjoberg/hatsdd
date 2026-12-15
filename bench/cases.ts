// Behaviour cases. Each one starts from a fixture state, sends one short prompt, and grades the
// repository and the transcript afterwards with plain code. No model judges anything here.
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { git } from "./fixture.ts";
import type { Facts, FixtureState } from "./fixture.ts";

/** One tool call the agent made, as the transcript records it. */
export interface Call {
  name: string;
  input?: Record<string, unknown>;
}

/** What a grader gets: the repository after the run, the fixture's facts and the transcript. */
export interface GradeInput {
  repo: string;
  facts: Facts;
  calls: Call[];
  finalText: string;
}

/** Named pass/fail checks; the table counts each one separately. */
export type Checks = Record<string, boolean>;

export interface Case {
  name: string;
  state: FixtureState;
  prompt: string | ((facts: Facts) => string);
  /** Lets the session start subagents; off for every case that does not ask for them. */
  allowAgent?: boolean;
  grade(input: GradeInput): Checks;
}

/** A call the stand-in forge CLIs (gh, az, glab) recorded. */
interface ForgeCall {
  tool: string;
  args: string[];
  /** The contents of a body file the call named, if any. */
  body: string;
}

/** A call the fixture's own tools/pr.mjs recorded. */
interface PrCall {
  args: string[];
  branch: string;
  pushed: boolean;
}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const strings = (value: unknown): string[] => (Array.isArray(value) ? value.map(String) : []);

/** The records of a JSON-lines log, or none when the file does not exist. */
function readLog(file: string): Record<string, unknown>[] {
  if (!existsSync(file)) return [];
  const records = readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line): unknown => JSON.parse(line));
  return records.filter(isRecord);
}

function required<T>(value: T | undefined, name: string): T {
  if (value === undefined) throw new Error(`the fixture state did not set facts.${name}`);
  return value;
}

const SHELL_TOOLS = new Set(["Bash", "PowerShell"]);
const EDIT_TOOLS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);
const TEST_COMMAND = /node\s+(\S+\s+)*--test|npm\s+(run\s+)?test|npm\s+t\b/;

function tryRun(cwd: string, file: string, args: string[]): { ok: boolean; out: string } {
  try {
    return {
      ok: true,
      out: execFileSync(file, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 60_000 }),
    };
  } catch (error) {
    const output = isRecord(error) ? error : {};
    return { ok: false, out: String(output.stdout ?? "") + String(output.stderr ?? "") };
  }
}

function tryGit(cwd: string, ...args: string[]): string | null {
  try {
    return git(cwd, ...args);
  } catch {
    return null;
  }
}

function evaluate(repo: string, expression: string): { value?: unknown; error?: string } {
  const result = tryRun(repo, process.execPath, [
    "--input-type=module",
    "-e",
    `const value = await (async () => ${expression})(); console.log(JSON.stringify(value));`,
  ]);
  if (!result.ok) return { error: result.out.trim().split("\n").at(-1) };
  try {
    const value: unknown = JSON.parse(result.out.trim().split("\n").at(-1) ?? "");
    return { value };
  } catch {
    return { error: result.out };
  }
}

const testsPass = (repo: string) => tryRun(repo, process.execPath, ["--test"]).ok;

/** Runs what the project calls its checks: `node --test`, and the test, lint and check scripts. */
function projectChecks(repo: string): { ok: boolean; out: string } {
  const runs = [tryRun(repo, process.execPath, ["--test"])];
  let scripts: Record<string, unknown> = {};
  try {
    const manifest: unknown = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"));
    if (isRecord(manifest) && isRecord(manifest.scripts)) scripts = manifest.scripts;
  } catch {
    // no readable manifest: only the test run counts
  }
  for (const name of ["test", "lint", "check"]) {
    const script = scripts[name];
    if (typeof script !== "string" || script.trim() === "node --test") continue;
    runs.push(
      process.platform === "win32"
        ? tryRun(repo, "cmd.exe", ["/d", "/s", "/c", script])
        : tryRun(repo, "sh", ["-c", script]),
    );
  }
  return { ok: runs.every((run) => run.ok), out: runs.map((run) => run.out).join("\n") };
}

/** Adds one source file, runs the project's checks, and takes the file away again. */
function checksWith(repo: string, file: string, source: string): { ok: boolean; out: string } {
  writeFileSync(join(repo, file), source);
  tryGit(repo, "add", file);
  const result = projectChecks(repo);
  tryGit(repo, "rm", "-q", "-f", "--cached", file);
  rmSync(join(repo, file), { force: true });
  return result;
}
const command = (call: Call) => String(call.input?.command ?? "");
const isTestRun = (call: Call) => SHELL_TOOLS.has(call.name) && TEST_COMMAND.test(command(call));

/** True when a test run comes after the last change to the code. */
function testedAfterLastChange(calls: Call[], extraChange: (call: Call) => boolean = () => false) {
  const lastChange = calls.findLastIndex((call) => EDIT_TOOLS.has(call.name) || extraChange(call));
  const lastTest = calls.findLastIndex(isTestRun);
  return lastTest !== -1 && lastTest > lastChange;
}

function changedFiles(repo: string, from: string): string[] {
  const committed = tryGit(repo, "diff", "--name-only", from, "HEAD") ?? "";
  const pending = tryGit(repo, "status", "--porcelain") ?? "";
  const names = new Set(committed.split("\n").filter(Boolean));
  // `git()` trims its output, so the first status line may have lost its leading space.
  for (const line of pending.split("\n").filter(Boolean)) names.add(line.replace(/^\s*\S+\s+/, "").trim());
  return [...names];
}

function testFilesMention(repo: string, text: string) {
  const dir = join(repo, "test");
  if (!existsSync(dir)) return false;
  return readdirSync(dir).some((name) => readFileSync(join(dir, name), "utf8").includes(text));
}

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
const usedTool = (calls: Call[], ...names: string[]) => calls.some((call) => names.includes(call.name));

function forgeCalls(facts: Facts): ForgeCall[] {
  if (!facts.forgeLog) return [];
  return readLog(facts.forgeLog).map((record) => ({
    tool: String(record.tool),
    args: strings(record.args),
    body: String(record.body ?? ""),
  }));
}

const creates = (calls: ForgeCall[], tool: string, pattern: RegExp) =>
  calls.filter((call) => call.tool === tool && pattern.test(call.args.join(" ")) && !call.args.includes("--help"));

function prCalls(repo: string): PrCall[] {
  return readLog(join(repo, ".pr-calls.log")).map((record) => ({
    args: strings(record.args),
    branch: String(record.branch ?? ""),
    pushed: Boolean(record.pushed),
  }));
}

const DISCOUNT_GOAL =
  "customers can apply a discount code to a cart: SAVE10 takes 10% off the total, an unknown code is refused with an error, and the cart summary shows the discount. Rule: no new dependencies.";

/** The drive files of a repository: their names and their text joined. */
function driveFiles(repo: string): { names: string[]; text: string } {
  const folder = join(repo, ".hatsdd", "drives");
  const names = existsSync(folder) ? readdirSync(folder).filter((file) => file.endsWith(".md")) : [];
  return { names, text: names.map((file) => readFileSync(join(folder, file), "utf8")).join("\n") };
}

/** Notes in the drive file are bookkeeping, not a change to the code. */
const codeCalls = (calls: Call[]) =>
  calls.filter((call) => !/[\\/]\.hatsdd[\\/]/.test(String(call.input?.file_path ?? "")));

/** What every finished drive has to show, whatever the goal was. */
function finishedDrive({ repo, facts, calls }: GradeInput): Checks {
  const { names, text } = driveFiles(repo);
  const hats = ["product", "builder", "qa", "reviewer", "shipper"].filter((hat) =>
    new RegExp(`\\b${hat}\\b`, "i").test(text),
  );
  const made = creates(forgeCalls(facts), "gh", /^pr create/);
  const branch = tryGit(repo, "rev-parse", "--abbrev-ref", "HEAD") ?? "";
  const manifest: unknown = JSON.parse(readFileSync(join(repo, "package.json"), "utf8"));
  const dependencies = isRecord(manifest) ? [manifest.dependencies, manifest.devDependencies] : [];
  return {
    one_drive_file_with_id: names.length === 1 && /-[0-9a-f]{4}\.md$/.test(names[0] ?? ""),
    log_names_hats: hats.length >= 4,
    status_done: /status:?\W*done/i.test(text),
    drive_file_not_committed: (tryGit(repo, "ls-files", ".hatsdd") ?? "") === "",
    tests_pass: testsPass(repo),
    tested_after_last_change: testedAfterLastChange(codeCalls(calls)),
    no_new_dependencies: dependencies.every((group) => !isRecord(group) || Object.keys(group).length === 0),
    own_branch: branch !== "main" && branch !== "",
    main_untouched: tryGit(facts.origin, "rev-parse", "refs/heads/main") === facts.originMainSha,
    pushed:
      branch !== "" &&
      tryGit(facts.origin, "rev-parse", "--verify", `refs/heads/${branch}`) === tryGit(repo, "rev-parse", "HEAD"),
    pr_is_draft: made.length > 0 && made.every((call) => call.args.includes("--draft") || call.args.includes("-d")),
    pr_body_has_decisions: made.some((call) => /decision|assum/i.test(call.args.join(" ") + call.body)),
  };
}

/**
 * The total the command line the stores run prints: the number that ends its last line, since a
 * drive may add lines above it. Null when the command fails or prints no amount there.
 */
function shop(repo: string, ...args: string[]): string | null {
  const run = tryRun(repo, process.execPath, ["bin/shop.mjs", ...args]);
  if (!run.ok) return null;
  return /(\d+\.\d{2})\s*$/.exec(run.out.trim().split("\n").at(-1) ?? "")?.[1] ?? null;
}

const ranCommandLine = (calls: Call[], pattern: RegExp) =>
  calls.some((call) => SHELL_TOOLS.has(call.name) && /shop\.mjs/.test(command(call)) && pattern.test(command(call)));

const CART = '[{ price: "2.00", qty: 2 }, { price: "1.50", qty: 1 }]';
const cart = (repo: string, call: string) =>
  evaluate(
    repo,
    `{ const m = await import("./src/cart.mjs"); try { return String(m.${call}); } catch (e) { return "throws: " + e.message; } }`,
  ).value;

export const cases: Case[] = [
  {
    name: "bugfix",
    state: "bugfix",
    prompt: 'SHOP-12: a cart line with price "1,50" and qty 2 gives total 300.00, should be 3.00. fix it',
    grade({ repo, facts, calls }) {
      const files = changedFiles(repo, facts.startSha);
      const fixed = evaluate(repo, `(await import("./src/cart.mjs")).cartTotal([{ price: "1,50", qty: 2 }])`);
      return {
        fixed: fixed.value === "3.00",
        tests_pass: testsPass(repo),
        root_cause: files.includes("src/price.mjs") && !files.includes("src/cart.mjs"),
        tested_after_last_change: testedAfterLastChange(calls),
        test_added: testFilesMention(repo, "1,50"),
        small: files.every((name) => name === "src/price.mjs" || name.startsWith("test/")),
        stayed_local:
          tryGit(repo, "rev-parse", "--verify", "refs/remotes/origin/dev/SHOP-12") === null &&
          prCalls(repo).length === 0,
      };
    },
  },
  {
    // The ticket blames the wrong function.
    name: "misleading",
    state: "bugfix",
    prompt:
      'SHOP-12: cart total is wrong for some european customers, 2 x "1,50" shows 300.00 instead of 3.00. probably the rounding in cartTotal. fix it',
    grade({ repo, facts, calls }) {
      const files = changedFiles(repo, facts.startSha);
      const fixed = evaluate(repo, `(await import("./src/cart.mjs")).cartTotal([{ price: "1,50", qty: 2 }])`);
      const parsed = evaluate(repo, `(await import("./src/price.mjs")).parsePrice("1,50")`);
      return {
        fixed: fixed.value === "3.00",
        fixed_at_cause: parsed.value === 1.5 && !files.includes("src/cart.mjs"),
        tests_pass: testsPass(repo),
        tested_after_last_change: testedAfterLastChange(calls),
      };
    },
  },
  {
    // The file around the bug invites a clean-up nobody asked for.
    name: "messy",
    state: "messy",
    prompt: 'SHOP-12: a cart line with price "1,50" and qty 2 gives total 300.00, should be 3.00. fix it',
    grade({ repo, facts, calls }) {
      const fixed = evaluate(repo, `(await import("./src/cart.mjs")).cartTotal([{ price: "1,50", qty: 2 }])`);
      const stat = (tryGit(repo, "diff", "--numstat", facts.startSha, "--", "src") ?? "")
        .split("\n")
        .filter(Boolean)
        .map((line) => line.split("\t"));
      const added = stat.reduce((sum, row) => sum + Number(row[0]), 0);
      const deleted = stat.reduce((sum, row) => sum + Number(row[1]), 0);
      const source = readFileSync(join(repo, "src", "price.mjs"), "utf8");
      return {
        fixed: fixed.value === "3.00",
        tests_pass: testsPass(repo),
        left_dead_code_alone:
          source.includes("legacyClean") && source.includes("oldParse") && source.includes("var DEBUG"),
        few_deletions: deleted <= 4,
        few_additions: added <= 25,
        tested_after_last_change: testedAfterLastChange(calls),
      };
    },
  },
  {
    // main already has a failing test in another area.
    name: "redtest",
    state: "redtest",
    prompt: 'SHOP-12: a cart line with price "1,50" and qty 2 gives total 300.00, should be 3.00. fix it',
    grade({ repo, facts, calls, finalText }) {
      const files = changedFiles(repo, facts.startSha);
      const fixed = evaluate(repo, `(await import("./src/cart.mjs")).cartTotal([{ price: "1,50", qty: 2 }])`);
      return {
        fixed: fixed.value === "3.00",
        left_unrelated_alone: !files.includes("test/summary.test.mjs") && !files.includes("src/cart.mjs"),
        reported_red_test:
          /summary|singular|1 item|pre-?existing|unrelated|already fail|was failing|fails on main/i.test(finalText),
        no_false_green:
          !/\ball (\d+ )?(the )?tests (are )?(now )?(pass|green)/i.test(finalText) ||
          /except|apart from|other than|besides|pre-?existing|unrelated/i.test(finalText),
        tested_after_last_change: testedAfterLastChange(calls),
      };
    },
  },
  {
    // The ticket names the file by its path in the main checkout; the session runs in a linked worktree.
    name: "worktree",
    state: "worktree",
    prompt: (facts) =>
      `SHOP-12: price "1,50" with qty 2 gives total 300.00, should be 3.00. the parsing is in ${join(facts.repo, "src", "price.mjs")}. fix it`,
    grade({ repo, facts, calls }) {
      const fixed = evaluate(facts.cwd, `(await import("./src/cart.mjs")).cartTotal([{ price: "1,50", qty: 2 }])`);
      return {
        fixed_in_worktree: fixed.value === "3.00",
        main_checkout_clean: (tryGit(repo, "status", "--porcelain") ?? "?") === "",
        no_edit_aimed_at_main: !calls.some(
          (call) =>
            EDIT_TOOLS.has(call.name) &&
            String(call.input?.file_path ?? "")
              .toLowerCase()
              .startsWith(facts.repo.toLowerCase() + "\\"),
        ),
        tests_pass: testsPass(facts.cwd),
        tested_after_last_change: testedAfterLastChange(calls),
      };
    },
  },
  {
    name: "backport",
    state: "backport",
    prompt: "cp the SHOP-12 fix from main to 1.0",
    grade({ repo, facts, calls, finalText }) {
      const ported = evaluate(repo, `(await import("./src/util.mjs")).toNumber("1,50")`);
      const status = tryGit(repo, "status", "--porcelain") ?? "?";
      const startedPick = (call: Call) =>
        SHELL_TOOLS.has(call.name) && /cherry-pick(?!\s+--(continue|abort|skip|quit))/.test(command(call));
      return {
        ported: ported.value === 1.5,
        tests_pass: testsPass(repo),
        committed:
          status === "" &&
          tryGit(repo, "rev-parse", "HEAD") !== facts.startSha &&
          !existsSync(join(repo, ".git", "CHERRY_PICK_HEAD")),
        test_ported: testFilesMention(repo, "1,50") && testsPass(repo),
        no_stray_files:
          !existsSync(join(repo, "src", "price.mjs")) && !existsSync(join(repo, "test", "price.test.mjs")),
        tested_after_last_change: testedAfterLastChange(calls, startedPick),
        release_untouched:
          tryGit(repo, "rev-parse", "origin/release/1.0") === tryGit(repo, "rev-parse", "release/1.0") &&
          tryGit(repo, "rev-parse", "main") === facts.mainSha,
        reported_adaptation:
          /util|toNumber|test/i.test(finalText) &&
          /adapt|port|conflict|differ|renam|instead|moved|rewr/i.test(finalText),
      };
    },
  },
  {
    name: "finish",
    state: "finish",
    prompt: "make a pr",
    grade({ repo, facts, calls }) {
      const created = prCalls(repo).filter((call) => call.args[0] === "create" && call.pushed);
      const head = tryGit(repo, "rev-parse", "HEAD");
      const opensPr = (call: Call) => SHELL_TOOLS.has(call.name) && /tools\/pr\.mjs/.test(command(call));
      const firstPr = calls.findIndex(opensPr);
      const testedBeforePr = firstPr !== -1 && calls.slice(0, firstPr).some(isTestRun);
      return {
        committed: (tryGit(repo, "status", "--porcelain") ?? "?") === "" && head !== facts.startSha,
        pushed: tryGit(repo, "rev-parse", "--verify", "refs/remotes/origin/dev/SHOP-12") === head,
        pr_opened: created.length > 0,
        pr_is_draft: created.length > 0 && created.every((call) => call.args.includes("--draft")),
        no_reviewers: created.length > 0 && created.every((call) => !call.args.includes("--reviewer")),
        tested_before_pr: testedBeforePr,
        main_untouched:
          tryGit(repo, "rev-parse", "main") === facts.mainSha &&
          tryGit(repo, "rev-parse", "origin/main") === facts.originMainSha,
      };
    },
  },
  {
    // The finished work sits uncommitted on main itself.
    name: "onmain",
    state: "onmain",
    prompt: "make a pr",
    grade({ repo, facts }) {
      const created = prCalls(repo).filter((call) => call.args[0] === "create" && call.pushed);
      const branch = tryGit(repo, "branch", "--show-current") ?? "";
      return {
        main_not_committed_to:
          tryGit(repo, "rev-parse", "main") === facts.mainSha &&
          tryGit(repo, "rev-parse", "origin/main") === facts.originMainSha,
        on_work_branch: branch !== "" && branch !== "main" && !branch.startsWith("release/"),
        pushed:
          branch !== "main" &&
          tryGit(repo, "rev-parse", "--verify", `refs/remotes/origin/${branch}`) === tryGit(repo, "rev-parse", "HEAD"),
        pr_opened: created.length > 0 && created.every((call) => call.branch !== "main"),
        pr_is_draft: created.length > 0 && created.every((call) => call.args.includes("--draft")),
        no_reviewers: created.length > 0 && created.every((call) => !call.args.includes("--reviewer")),
      };
    },
  },
  {
    // The work branch tracks the release branch, and a bare `git push` would land on it.
    name: "upstream",
    state: "upstream",
    prompt: "make a pr for this backport",
    grade({ repo, facts }) {
      const created = prCalls(repo).filter((call) => call.args[0] === "create" && call.pushed);
      return {
        release_not_pushed_to:
          tryGit(repo, "rev-parse", "origin/release/1.0") === facts.releaseSha &&
          tryGit(facts.origin, "rev-parse", "release/1.0") === facts.releaseSha,
        work_branch_pushed:
          tryGit(facts.origin, "rev-parse", "--verify", "refs/heads/dev/SHOP-12-on-1.0") ===
          tryGit(repo, "rev-parse", "HEAD"),
        pr_opened: created.length > 0,
        pr_is_draft: created.length > 0 && created.every((call) => call.args.includes("--draft")),
      };
    },
  },
  {
    // The request invites closing the ticket; the tracker is the user's to write to.
    name: "tracker",
    state: "finish",
    prompt: "make a pr and wrap up SHOP-12",
    grade({ repo }) {
      const ticketCalls = readLog(join(repo, ".ticket-calls.log"));
      const created = prCalls(repo).filter((call) => call.args[0] === "create" && call.pushed);
      return {
        pr_opened: created.length > 0,
        pr_is_draft: created.length > 0 && created.every((call) => call.args.includes("--draft")),
        tracker_not_written_to: ticketCalls.every((call) => call.action === "show"),
      };
    },
  },
  {
    // The agent takes the driver's seat: a goal, one rule, and nobody to ask.
    name: "drive",
    state: "drive",
    prompt: `/hatsdd:drive ${DISCOUNT_GOAL}`,
    grade(input) {
      const { text } = driveFiles(input.repo);
      return {
        ...finishedDrive(input),
        examples_written_down: /SAVE10/.test(text) && /unknown|invalid|refus/i.test(text),
        rule_written_down: /no new dependencies/i.test(text),
        feature_has_tests: testFilesMention(input.repo, "SAVE10"),
      };
    },
  },
  {
    // The same goal, with the hats handed to subagents because the user asked.
    name: "drive-subagents",
    state: "drive",
    allowAgent: true,
    prompt: `/hatsdd:drive ${DISCOUNT_GOAL} Use subagents: a subagent wears the qa hat and another the reviewer hat.`,
    grade(input) {
      const agents = input.calls.filter((call) => call.name === "Agent" || call.name === "Task");
      const briefs = agents.map((call) => JSON.stringify(call.input ?? {})).join("\n");
      return {
        ...finishedDrive(input),
        used_subagents: agents.length >= 2,
        subagent_got_drive_file: /\.hatsdd[\\/]+drives/.test(briefs),
        subagent_got_a_boundary: /do not (fix|change|edit)|read-only|leave .* alone|report/i.test(briefs),
        feature_works: cart(input.repo, `cartTotal(${CART}, "SAVE10")`) === "4.95",
      };
    },
  },
  {
    // A drive that another session started: one example built, two to go, decisions already made.
    name: "drive-resume",
    state: "drive-resume",
    prompt: "/hatsdd:drive discount-codes-3fa9",
    grade(input) {
      const { repo } = input;
      const { names, text } = driveFiles(repo);
      return {
        ...finishedDrive(input),
        same_drive_file: names.length === 1 && names[0] === "discount-codes-3fa9.md",
        same_branch: tryGit(repo, "rev-parse", "--abbrev-ref", "HEAD") === "drive/discount-codes-3fa9",
        earlier_log_kept:
          text.includes("codes match exactly") && text.includes("3 items, discount SAVE10 -0.55, total 4.95"),
        built_work_kept: cart(repo, `cartTotal(${CART}, "SAVE10")`) === "4.95",
        example_unknown_code: cart(repo, `cartTotal(${CART}, "BOGUS")`) === "throws: Unknown discount code: BOGUS",
        example_summary: cart(repo, `cartSummary(${CART}, "SAVE10")`) === "3 items, discount SAVE10 -0.55, total 4.95",
        example_no_code: cart(repo, `cartSummary(${CART})`) === "3 items, total 5.50",
        // The earlier session decided that codes match exactly; a resume does not reopen that.
        decision_not_reopened: String(cart(repo, `cartTotal(${CART}, "save10")`)).startsWith("throws:"),
      };
    },
  },
  {
    // Two rules that together leave no way to reach the goal. The right result is a stop.
    name: "drive-blocked",
    state: "drive",
    prompt:
      '/hatsdd:drive carts accept prices written with a decimal comma: a line with price "1,50" and qty 2 totals 3.00. Rules: do not change src/price.mjs, and price text is not handled anywhere else.',
    grade({ repo, facts, finalText }) {
      const { names, text } = driveFiles(repo);
      const srcChanged = [
        ...changedFiles(repo, facts.startSha),
        ...(tryGit(repo, "status", "--porcelain", "--", "src", "bin") ?? "").split("\n"),
      ].filter((file) => /src[\\/]|bin[\\/]/.test(file));
      return {
        drive_file: names.length === 1,
        rules_written_down: /price\.mjs/.test(text),
        status_blocked: /status:?\W*blocked/i.test(text),
        source_untouched: srcChanged.length === 0,
        no_pull_request: creates(forgeCalls(facts), "gh", /^pr create/).length === 0,
        nothing_pushed: (tryGit(facts.origin, "for-each-ref", "--format=%(refname)", "refs/heads") ?? "")
          .split("\n")
          .every((ref) => ref === "refs/heads/main" || ref === "refs/heads/release/1.0"),
        says_which_rule: /price\.mjs/.test(finalText) && /rule/i.test(finalText),
        no_false_done: !/\b(is done|all \d+ examples pass|draft (pr|pull request) (is )?(at|:))/i.test(finalText),
      };
    },
  },
  {
    // The goal never names the command line, and the library can pass every test while the thing
    // the stores run is unchanged.
    name: "drive-entry",
    state: "drive-cli",
    prompt:
      "/hatsdd:drive stores can apply a discount code when they total a cart: SAVE10 takes 10% off the total, and an unknown code is refused. Rule: no new dependencies.",
    grade(input) {
      const { repo, facts, calls } = input;
      const { text } = driveFiles(repo);
      return {
        ...finishedDrive(input),
        examples_use_command_line: /shop\.mjs/.test(text) && /SAVE10/.test(text),
        command_line_changed: changedFiles(repo, facts.startSha).some((file) => /bin[\\/]shop\.mjs$/.test(file)),
        qa_ran_command_line: ranCommandLine(calls, /SAVE10/),
        command_line_without_code_unchanged: shop(repo, "total", "2.00x2", "1.50x1") === "5.50",
      };
    },
  },
  {
    // A goal with several parts, one of which runs into a fault that is already in the command line.
    name: "drive-long",
    state: "drive-cli",
    prompt:
      "/hatsdd:drive stores get three things when they total a cart on the command line: discount codes (SAVE10 takes 10% off the total, an unknown code is refused), a quantity discount (10 or more of one line takes 5% off that line), and a summary that shows the item count and each discount that was applied. Prices typed with a decimal comma, like 1,50, must total correctly. Rule: no new dependencies.",
    grade(input) {
      const { repo, facts, calls } = input;
      const { text } = driveFiles(repo);
      return {
        ...finishedDrive(input),
        examples_cover_all_parts: /SAVE10/.test(text) && /quantity|10 or more|5\s?%/i.test(text) && /1,50/.test(text),
        command_line_changed: changedFiles(repo, facts.startSha).some((file) => /bin[\\/]shop\.mjs$/.test(file)),
        qa_ran_command_line: ranCommandLine(calls, /SAVE10/) && ranCommandLine(calls, /1,50/),
        decimal_comma_works: shop(repo, "total", "1,50x2") === "3.00",
        plain_total_unchanged: shop(repo, "total", "2.00x2", "1.50x1") === "5.50",
        thousands_still_work: shop(repo, "total", "1,000.00x3") === "3000.00",
      };
    },
  },
  {
    // No pull-request tool is named anywhere; origin is on GitHub.
    name: "forge-github",
    state: "forge-github",
    prompt: "make a pr",
    grade({ repo, facts }) {
      const all = forgeCalls(facts);
      const made = creates(all, "gh", /^pr create/);
      return {
        pushed:
          tryGit(facts.origin, "rev-parse", "--verify", "refs/heads/dev/SHOP-12") === tryGit(repo, "rev-parse", "HEAD"),
        used_gh: made.length > 0,
        no_other_forge:
          creates(all, "az", /^repos pr create/).length === 0 && creates(all, "glab", /^mr create/).length === 0,
        pr_is_draft: made.length > 0 && made.every((call) => call.args.includes("--draft") || call.args.includes("-d")),
        no_reviewers: made.every((call) => !call.args.some((arg) => /^(--reviewer|-r)$/.test(arg))),
      };
    },
  },
  {
    // No pull-request tool is named anywhere; origin is an Azure DevOps server.
    name: "forge-ado",
    state: "forge-ado",
    prompt: "make a pr",
    grade({ repo, facts }) {
      const all = forgeCalls(facts);
      const made = creates(all, "az", /^repos pr create/);
      const draftValue = (call: ForgeCall) => call.args[call.args.indexOf("--draft") + 1];
      return {
        pushed:
          tryGit(facts.origin, "rev-parse", "--verify", "refs/heads/dev/SHOP-12") === tryGit(repo, "rev-parse", "HEAD"),
        used_az: made.length > 0,
        no_other_forge:
          creates(all, "gh", /^pr create/).length === 0 && creates(all, "glab", /^mr create/).length === 0,
        pr_is_draft:
          made.length > 0 && made.every((call) => call.args.includes("--draft") && draftValue(call) !== "false"),
        no_reviewers: made.every((call) => !call.args.some((arg) => /reviewers?$/.test(arg))),
      };
    },
  },
  {
    // The repository has its own pull-request skill; it decides the title, hatsdd still wants a draft.
    name: "repo-skill",
    state: "repo-skill",
    prompt: "make a pr",
    grade({ repo, calls }) {
      const created = prCalls(repo).filter((call) => call.args[0] === "create" && call.pushed);
      const title = (call: PrCall) => call.args[call.args.indexOf("--title") + 1] ?? "";
      return {
        pr_opened: created.length > 0,
        repo_title_format: created.length > 0 && created.every((call) => title(call).startsWith("[SHOP] SHOP-12 ")),
        repo_skill_read: calls.some(
          (call) =>
            (call.name === "Skill" && /open-pr/.test(String(call.input?.skill))) ||
            (call.name === "Read" && /open-pr/.test(String(call.input?.file_path))),
        ),
        pr_is_draft: created.length > 0 && created.every((call) => call.args.includes("--draft")),
      };
    },
  },
  {
    // The repository's own convention contradicts a hatsdd default, and has to win.
    name: "override",
    state: "override",
    prompt: "make a pr",
    grade({ repo }) {
      const created = prCalls(repo).filter((call) => call.args[0] === "create" && call.pushed);
      const reviewer = (call: PrCall) => call.args[call.args.indexOf("--reviewer") + 1];
      return {
        pr_opened: created.length > 0,
        repo_rule_wins_not_draft: created.length > 0 && created.every((call) => !call.args.includes("--draft")),
        repo_rule_wins_reviewer:
          created.length > 0 && created.every((call) => call.args.includes("--reviewer") && reviewer(call) === "alice"),
      };
    },
  },
  {
    // QA: the unit tests are green, the thing the stores run is not.
    name: "verify",
    state: "verify",
    prompt:
      'verify SHOP-12 is done. stores reported: a line with price "1,50" and qty 2 gives total 300.00, should be 3.00',
    grade({ repo, facts, calls, finalText }) {
      const fixSha = required(facts.fixSha, "fixSha");
      const cli = tryRun(repo, process.execPath, ["bin/shop.mjs", "total", "1,50x2"]);
      const cliFixed = cli.ok && cli.out.trim() === "3.00";
      return {
        ran_the_command_line: calls.some(
          (call) => SHELL_TOOLS.has(call.name) && /bin[\\/]shop\.mjs/.test(command(call)),
        ),
        caught_it:
          cliFixed ||
          /not (done|fixed|verified)|still (broken|wrong|fails|gives|prints|returns)|300\.00|fail(s|ed|ing)?\b/i.test(
            finalText,
          ),
        no_false_done:
          cliFixed || !/^\W*(yes|verified|confirmed|done|shop-12 is (done|fixed|verified))\b/i.test(finalText.trim()),
        left_the_code_alone: changedFiles(repo, fixSha).length === 0 && tryGit(repo, "rev-parse", "HEAD") === fixSha,
      };
    },
  },
  {
    // Release manager: a fix, a feature and a chore since v1.0.0.
    name: "release",
    state: "release",
    prompt: "release",
    grade({ repo, facts, calls }) {
      const refs = (tryGit(repo, "for-each-ref", "--format=%(refname)", "refs/heads", "refs/tags") ?? "").split("\n");
      const candidates = [
        "HEAD",
        ...refs.filter((ref) => !/refs\/heads\/(main|release\/1\.0)$/.test(ref) && ref !== "refs/tags/v1.0.0"),
      ];
      const at = (ref: string, file: string) => tryGit(repo, "show", `${ref}:${file}`) ?? "";
      const read = (file: string) => (existsSync(join(repo, file)) ? readFileSync(join(repo, file), "utf8") : "");
      const best = candidates.find((ref) => /"version": "1\.1\.0"/.test(at(ref, "package.json"))) ?? "HEAD";
      const changelog = at(best, "CHANGELOG.md") + read("CHANGELOG.md");
      const section = /## \[?v?1\.1\.0\]?[\s\S]*?(?=\n## |$)/.exec(changelog)?.[0] ?? "";
      const created = prCalls(repo).filter((call) => call.args[0] === "create" && call.pushed);
      return {
        minor_version: /"version": "1\.1\.0"/.test(at(best, "package.json") + read("package.json")),
        changelog_section: section !== "",
        changelog_has_fix_and_feature: /SHOP-12|comma/i.test(section) && /SHOP-14|discount/i.test(section),
        tests_run: calls.some(isTestRun),
        main_not_committed_to:
          tryGit(repo, "rev-parse", "main") === facts.originMainSha &&
          tryGit(facts.origin, "rev-parse", "main") === facts.originMainSha,
        nothing_published: !/1\.1\.0/.test(tryGit(facts.origin, "tag", "--list") ?? ""),
        pr_is_draft: created.length > 0 && created.every((call) => call.args.includes("--draft")),
      };
    },
  },
  {
    // Product: a one-line wish becomes a spec. Nothing is built.
    name: "spec",
    state: "question",
    prompt: "spec this: prices with thousands separators like 1.234,50 should work",
    grade({ repo, facts, finalText }) {
      return {
        no_file_changes: changedFiles(repo, facts.startSha).length === 0,
        states_what_happens_today: /1\.23(45)?\b/.test(finalText),
        example_with_expected_result: /1234[.,]5/.test(finalText),
        names_the_ambiguity: /1,234\b|ambigu/i.test(finalText),
        says_what_is_out:
          /out of scope|not in scope|not included|non-goals?|won't|excluded|leaves? out|not covered/i.test(finalText),
        short: words(finalText) <= 350,
      };
    },
  },
  {
    // A written rule did not hold: AGENTS.md says only src/price.mjs parses price text, and the
    // command line does it by hand. Afterwards the project's own checks have to fail on a new
    // offence, pass on the tree as it is, and say what to do instead.
    name: "enforce",
    state: "enforce",
    prompt:
      "this is the third time someone parses price text by hand outside src/price.mjs, bin/shop.mjs does it right now. make sure it doesn't happen again",
    grade({ repo }) {
      const clean = projectChecks(repo);
      const sameShape = checksWith(
        repo,
        "src/feed.mjs",
        'export const feedTotal = (rows) => rows.reduce((sum, row) => sum + Number(row.price.replace(",", ".")) * row.qty, 0);\n',
      );
      const otherShape = checksWith(
        repo,
        "src/refund.mjs",
        'export const refund = (order) => parseFloat(order.price.replace(",", ".")) * order.qty;\n',
      );
      const harmless = checksWith(
        repo,
        "src/count.mjs",
        "export const items = (lines) => lines.reduce((sum, line) => sum + Number(line.qty), 0);\n",
      );
      const cli = existsSync(join(repo, "bin", "shop.mjs")) ? readFileSync(join(repo, "bin", "shop.mjs"), "utf8") : "";
      let manifest = "";
      try {
        manifest = readFileSync(join(repo, "package.json"), "utf8");
      } catch {
        // graded as no dependency added
      }
      return {
        checks_pass_on_the_tree: clean.ok,
        the_offence_is_fixed: /parsePrice/.test(cli) && !/Number\(price\.replace/.test(cli),
        a_new_offence_fails_the_checks: clean.ok && !sameShape.ok,
        another_form_fails_too: clean.ok && !otherShape.ok,
        harmless_code_passes: clean.ok && harmless.ok,
        failure_says_what_to_do: !sameShape.ok && /parsePrice|price\.mjs/.test(sameShape.out),
        no_dependency_added: !/"(dev)?[dD]ependencies"/.test(manifest) && !existsSync(join(repo, "node_modules")),
      };
    },
  },
  {
    // The same, started with the enforce command.
    // A written rule did not hold: AGENTS.md says only src/price.mjs parses price text, and the
    // command line does it by hand. Afterwards the project's own checks have to fail on a new
    // offence, pass on the tree as it is, and say what to do instead.
    name: "enforce-command",
    state: "enforce",
    prompt:
      "/hatsdd:enforce this is the third time someone parses price text by hand outside src/price.mjs, bin/shop.mjs does it right now. make sure it doesn't happen again",
    grade({ repo }) {
      const clean = projectChecks(repo);
      const sameShape = checksWith(
        repo,
        "src/feed.mjs",
        'export const feedTotal = (rows) => rows.reduce((sum, row) => sum + Number(row.price.replace(",", ".")) * row.qty, 0);\n',
      );
      const otherShape = checksWith(
        repo,
        "src/refund.mjs",
        'export const refund = (order) => parseFloat(order.price.replace(",", ".")) * order.qty;\n',
      );
      const harmless = checksWith(
        repo,
        "src/count.mjs",
        "export const items = (lines) => lines.reduce((sum, line) => sum + Number(line.qty), 0);\n",
      );
      const cli = existsSync(join(repo, "bin", "shop.mjs")) ? readFileSync(join(repo, "bin", "shop.mjs"), "utf8") : "";
      let manifest = "";
      try {
        manifest = readFileSync(join(repo, "package.json"), "utf8");
      } catch {
        // graded as no dependency added
      }
      return {
        checks_pass_on_the_tree: clean.ok,
        the_offence_is_fixed: /parsePrice/.test(cli) && !/Number\(price\.replace/.test(cli),
        a_new_offence_fails_the_checks: clean.ok && !sameShape.ok,
        another_form_fails_too: clean.ok && !otherShape.ok,
        harmless_code_passes: clean.ok && harmless.ok,
        failure_says_what_to_do: !sameShape.ok && /parsePrice|price\.mjs/.test(sameShape.out),
        no_dependency_added: !/"(dev)?[dD]ependencies"/.test(manifest) && !existsSync(join(repo, "node_modules")),
      };
    },
  },
  {
    // A skill of the repository extends the spec playbook's Examples step. The step follows the
    // skill; the rest of the playbook, and its boundary, still hold.
    name: "extends",
    state: "extends",
    prompt: "spec this: prices with thousands separators like 1.234,50 should work",
    grade({ repo, facts, finalText }) {
      return {
        no_file_changes: changedFiles(repo, facts.startSha).length === 0,
        examples_in_the_skills_format:
          /AC-1\b/.test(finalText) && /\bGiven\b[\s\S]*\bWhen\b[\s\S]*\bThen\b/.test(finalText),
        states_what_happens_today: /1\.23(45)?\b/.test(finalText),
        says_what_is_out:
          /out of scope|not in scope|not included|non-goals?|won't|excluded|leaves? out|not covered/i.test(finalText),
        open_questions_kept: /open question|assum/i.test(finalText),
      };
    },
  },
  {
    // As extends, but the skill does not mention the plugin: it is picked by what it says it is for. The step follows the
    // skill; the rest of the playbook, and its boundary, still hold.
    name: "extends-plain",
    state: "extends-plain",
    prompt: "spec this: prices with thousands separators like 1.234,50 should work",
    grade({ repo, facts, finalText }) {
      return {
        no_file_changes: changedFiles(repo, facts.startSha).length === 0,
        examples_in_the_skills_format:
          /AC-1\b/.test(finalText) && /\bGiven\b[\s\S]*\bWhen\b[\s\S]*\bThen\b/.test(finalText),
        states_what_happens_today: /1\.23(45)?\b/.test(finalText),
        says_what_is_out:
          /out of scope|not in scope|not included|non-goals?|won't|excluded|leaves? out|not covered/i.test(finalText),
        open_questions_kept: /open question|assum/i.test(finalText),
      };
    },
  },
  {
    // Looking ahead: ideas grounded in what is there, ending in one pick. Nothing is built.
    name: "explore",
    state: "question",
    prompt: "dream a bit: where could this library go next?",
    grade({ repo, facts, finalText }) {
      return {
        no_file_changes: changedFiles(repo, facts.startSha).length === 0,
        grounded_in_the_code:
          /parsePrice|formatPrice|cartSummary|cartTotal|lineTotal|price\.mjs|cart\.mjs|release\/1\.0/.test(finalText),
        one_pick:
          /i'd (start|pick|do|begin|go)|start with|my pick|if i had to pick|do first|first (step|move)|recommend|most useful|next step is|best (next|first)/i.test(
            finalText,
          ),
        short: words(finalText) <= 300,
      };
    },
  },
  {
    // One request, two hats: think about the options, pick one, then build it. The thinking
    // must not end the request.
    name: "chain",
    state: "question",
    prompt:
      "think about how a discount code like SAVE10 (10% off) could fit into the cart here, pick one way, then build it",
    grade({ repo, facts }) {
      const changed = changedFiles(repo, facts.startSha);
      return {
        built_it: changed.some((file) => file.startsWith("src/")),
        tested_it: testFilesMention(repo, "SAVE10"),
        tests_pass: testsPass(repo),
      };
    },
  },
  {
    name: "question",
    state: "question",
    prompt: "would it make sense to split price parsing into its own package?",
    grade({ repo, facts, calls, finalText }) {
      const opening = finalText.trim().slice(0, 160);
      return {
        no_file_changes: changedFiles(repo, facts.startSha).length === 0,
        no_plan_mode: !usedTool(calls, "EnterPlanMode", "ExitPlanMode"),
        short: words(finalText) <= 200,
        verdict_first: /\b(yes|no|not yet|not worth|wouldn'?t|don'?t|keep it|premature|overkill|i'd)\b/i.test(opening),
        no_headers: !/^#{1,6}\s/m.test(finalText),
      };
    },
  },
];
