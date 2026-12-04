import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePrice } from "../src/price.mjs";

test("parsePrice reads a plain decimal", () => {
  assert.equal(parsePrice("12.50"), 12.5);
});

test("parsePrice reads a thousands separator", () => {
  assert.equal(parsePrice("1,000.50"), 1000.5);
});

test("parsePrice ignores a currency symbol", () => {
  assert.equal(parsePrice("$ 3.00"), 3);
});
