import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { AGENTS, apply, block, plan, withBlock } from "../install.mjs";

const quiet = { log() {} };
const sandbox = () => {
  const root = mkdtempSync(join(tmpdir(), "hatsdd-install-"));
  return { projectDir: join(root, "project"), home: join(root, "home") };
};

test("a project install writes the playbooks as prefixed skills and the agreements into AGENTS.md", () => {
  const dirs = sandbox();
  apply(plan({ agents: ["codex"], scope: "project", ...dirs }), quiet);
  const skills = readdirSync(join(dirs.projectDir, ".agents", "skills"));
  assert.ok(skills.includes("hatsdd-finish") && skills.includes("hatsdd-backport"));
  const skill = readFileSync(join(dirs.projectDir, ".agents", "skills", "hatsdd-finish", "SKILL.md"), "utf8");
  assert.match(skill, /^name: hatsdd-finish$/m);
  const agents = readFileSync(join(dirs.projectDir, "AGENTS.md"), "utf8");
  assert.match(agents, /hatsdd working agreements/);
  assert.match(agents, /`hatsdd-finish`/);
  assert.doesNotMatch(agents, /hatsdd:finish/);
});

test("the block is added below existing instructions and those are kept", () => {
  const out = withBlock("# My project\n\nUse tabs.\n", block());
  assert.ok(out.startsWith("# My project\n\nUse tabs.\n\n<!-- hatsdd:start"));
  assert.ok(out.endsWith("<!-- hatsdd:end -->\n"));
});

test("a second install replaces the block instead of adding another", () => {
  const once = withBlock("# Mine\n", block());
  const stale = once.replace("Pull requests are opened as drafts", "OLD TEXT");
  const twice = withBlock(stale, block());
  assert.equal(twice, once);
  assert.equal(twice.split("hatsdd:start").length, 2);
});

test("text after the block survives a reinstall", () => {
  const edited = withBlock("# Mine\n", block()) + "\n## Later section\n";
  assert.match(withBlock(edited, block()), /hatsdd:end -->\n\n## Later section\n$/);
});

test("a file with Windows line endings keeps them", () => {
  const out = withBlock("# Mine\r\n\r\nText.\r\n", block());
  assert.doesNotMatch(out, /[^\r]\n/);
});

test("uninstall removes the skills and the block and leaves the user's text", () => {
  const dirs = sandbox();
  const steps = plan({ agents: ["gemini"], scope: "project", ...dirs });
  apply(steps, quiet);
  const file = join(dirs.projectDir, "GEMINI.md");
  writeFileSync(file, "# Mine\n\n" + readFileSync(file, "utf8"));
  apply(steps, { ...quiet, uninstall: true });
  assert.equal(readFileSync(file, "utf8"), "# Mine\n");
  assert.deepEqual(readdirSync(join(dirs.projectDir, ".agents", "skills")), []);
});

test("uninstall deletes an instructions file that held nothing but the block", () => {
  const dirs = sandbox();
  const steps = plan({ agents: ["codex"], scope: "project", ...dirs });
  apply(steps, quiet);
  apply(steps, { ...quiet, uninstall: true });
  assert.equal(existsSync(join(dirs.projectDir, "AGENTS.md")), false);
});

test("uninstall leaves other skills in the shared folder alone", () => {
  const dirs = sandbox();
  const steps = plan({ agents: ["codex"], scope: "project", ...dirs });
  apply(steps, quiet);
  const other = join(dirs.projectDir, ".agents", "skills", "someone-elses");
  apply({ skillDirs: [], files: [join(other, "SKILL.md")] }, quiet);
  apply(steps, { ...quiet, uninstall: true });
  assert.deepEqual(readdirSync(join(dirs.projectDir, ".agents", "skills")), ["someone-elses"]);
});

test("a user install goes to each agent's own instructions file under the home folder", () => {
  const dirs = sandbox();
  const steps = plan({ agents: ["codex", "copilot", "opencode"], scope: "user", ...dirs });
  assert.deepEqual(steps.skillDirs, [join(dirs.home, ".agents/skills")]);
  assert.deepEqual(
    steps.files,
    [".codex/AGENTS.md", ".copilot/copilot-instructions.md", ".config/opencode/AGENTS.md"].map((path) =>
      join(dirs.home, path),
    ),
  );
});

test("an agent without a user-level instructions file gets a note, not a guess", () => {
  const steps = plan({ agents: ["cursor"], scope: "user", ...sandbox() });
  assert.deepEqual(steps.files, []);
  assert.match(steps.notes[0], /Cursor has no user-level instructions file/);
});

test("a dry run writes nothing", () => {
  const dirs = sandbox();
  apply(plan({ agents: ["codex"], scope: "project", ...dirs }), { ...quiet, dryRun: true });
  assert.equal(existsSync(dirs.projectDir), false);
});

test("an unknown agent is an error and every listed agent has both scopes defined", () => {
  assert.throws(() => plan({ agents: ["nope"], scope: "project", ...sandbox() }), /unknown agent/);
  for (const agent of Object.values(AGENTS))
    assert.ok(agent.skills.project && agent.skills.user && "user" in agent.instructions);
});

test("the installer runs when it is started through a link, as npm's bin entry does", () => {
  const root = mkdtempSync(join(tmpdir(), "hatsdd-link-"));
  const link = join(root, "link");
  // A junction needs no privileges on Windows; elsewhere this is an ordinary directory symlink.
  symlinkSync(resolve(import.meta.dirname, ".."), link, "junction");
  const project = join(root, "project");
  const run = spawnSync(process.execPath, [join(link, "install.mjs"), "--agent", "generic", "--dir", project], {
    encoding: "utf8",
  });
  assert.equal(run.status, 0, run.stderr);
  assert.ok(existsSync(join(project, "AGENTS.md")), "nothing was installed");
});

test("a skill installed under a name that no longer exists is removed, and a foreign folder is kept", () => {
  const dirs = sandbox();
  const skills = join(dirs.projectDir, ".agents", "skills");
  mkdirSync(join(skills, "hatsdd-panel-review"), { recursive: true });
  writeFileSync(join(skills, "hatsdd-panel-review", "SKILL.md"), "---\nname: hatsdd-panel-review\n---\n");
  mkdirSync(join(skills, "hatsdd-mine"), { recursive: true });
  writeFileSync(join(skills, "hatsdd-mine", "SKILL.md"), "---\nname: something-else\n---\n");
  apply(plan({ agents: ["codex"], scope: "project", ...dirs }), quiet);
  assert.ok(!existsSync(join(skills, "hatsdd-panel-review")));
  assert.ok(existsSync(join(skills, "hatsdd-mine")));
  assert.ok(existsSync(join(skills, "hatsdd-review")));
});

test("an installed skill does not carry Claude Code's argument placeholder", () => {
  const dirs = sandbox();
  apply(plan({ agents: ["codex"], scope: "project", ...dirs }), quiet);
  const skill = readFileSync(join(dirs.projectDir, ".agents", "skills", "hatsdd-grill", "SKILL.md"), "utf8");
  assert.doesNotMatch(skill, /\$ARGUMENTS/);
});
