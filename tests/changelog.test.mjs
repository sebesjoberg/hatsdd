import assert from "node:assert/strict";
import { test } from "node:test";
import { check, section } from "../tools/changelog.mjs";

const log = [
  "# Changelog",
  "",
  "## [Unreleased]",
  "",
  "### Added",
  "",
  "- something new",
  "",
  "## [1.2.0] - 2026-01-02",
  "",
  "- second",
  "",
  "## [1.1.0] - 2026-01-01",
  "",
].join("\n");

test("section returns the body of one version, without neighbours", () => {
  assert.equal(section(log, "1.2.0"), "- second");
  assert.equal(section(log, "Unreleased"), "### Added\n\n- something new");
});

test("section tells a missing version from an empty one", () => {
  assert.equal(section(log, "9.9.9"), null);
  assert.equal(section(log, "1.1.0"), "");
});

test("section reads a changelog with Windows line endings", () => {
  assert.equal(section(log.replaceAll("\n", "\r\n"), "1.2.0"), "- second");
});

test("check passes when the version has a filled section", () => {
  assert.deepEqual(check(log, "1.2.0"), []);
  assert.deepEqual(check(log, "1.2.0", "v1.2.0"), []);
});

test("check reports a missing section, an empty section and a tag that differs", () => {
  assert.match(check(log, "2.0.0").join(), /no section for 2\.0\.0/);
  assert.match(check(log, "1.1.0").join(), /section 1\.1\.0 is empty/);
  assert.match(check(log, "1.2.0", "v1.3.0").join(), /tag v1\.3\.0 does not match/);
});

test("check rejects a version that is not three numbers", () => {
  assert.match(check(log, "1.2").join(), /not MAJOR\.MINOR\.PATCH/);
});
