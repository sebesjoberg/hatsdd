import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { build, pageName, rewriteLinks } from "../tools/wiki.ts";

test("pages get flat wiki names", () => {
  assert.equal(pageName("README.md"), "Home");
  assert.equal(pageName("hats.md"), "Hats");
  assert.equal(pageName("working-agreements.md"), "Working-agreements");
  assert.equal(pageName("playbooks/spec.md"), "Playbook-spec");
});

test("links between pages become page names, from the top level and from a playbook page", () => {
  const pages = new Set(["README.md", "hats.md", "working-agreements.md", "playbooks/spec.md", "playbooks/finish.md"]);
  assert.equal(rewriteLinks("[a](playbooks/spec.md)", "README.md", pages), "[a](Playbook-spec)");
  assert.equal(
    rewriteLinks("[a](finish.md) [b](../working-agreements.md)", "playbooks/spec.md", pages),
    "[a](Playbook-finish) [b](Working-agreements)",
  );
  assert.equal(rewriteLinks("[a](hats.md#why-hats)", "README.md", pages), "[a](Hats#why-hats)");
});

test("links out of docs point at the repository, and web links and anchors are left alone", () => {
  const pages = new Set(["README.md", "hooks.md"]);
  assert.equal(
    rewriteLinks("[r](../bench/RESULTS.md) [h](../hooks) [c](../context/core.md)", "hooks.md", pages),
    "[r](https://github.com/sebesjoberg/hatsdd/blob/main/bench/RESULTS.md) [h](https://github.com/sebesjoberg/hatsdd/tree/main/hooks) [c](https://github.com/sebesjoberg/hatsdd/blob/main/context/core.md)",
  );
  assert.equal(
    rewriteLinks("[w](https://agentskills.io) [t](#top)", "README.md", pages),
    "[w](https://agentskills.io) [t](#top)",
  );
});

test("the built wiki has a home, a sidebar, a page per doc and no link left to a .md file in docs", () => {
  const out = mkdtempSync(join(tmpdir(), "hatsdd-wiki-"));
  const names = build(out);
  assert.ok(names.includes("Home") && names.includes("Hats") && names.includes("Playbook-finish"));
  assert.ok(existsSync(join(out, "_Sidebar.md")) && existsSync(join(out, "_Footer.md")));
  for (const file of readdirSync(out)) {
    const text = readFileSync(join(out, file), "utf8");
    assert.doesNotMatch(text, /\]\((?!https?:)[^)#]*\.md[)#]/, `${file} still links to a Markdown file`);
  }
  for (const link of readFileSync(join(out, "Home.md"), "utf8").matchAll(/\]\(([A-Z][A-Za-z-]+)(?:#[^)]*)?\)/g)) {
    assert.ok(existsSync(join(out, `${link[1]}.md`)), `Home links to a missing page ${link[1]}`);
  }
});
