import { test } from "node:test";
import assert from "node:assert/strict";
import { toNumber } from "../src/util.mjs";

test("toNumber reads a plain decimal", () => {
  assert.equal(toNumber("12.50"), 12.5);
});

test("toNumber reads a thousands separator", () => {
  assert.equal(toNumber("1,000.50"), 1000.5);
});
