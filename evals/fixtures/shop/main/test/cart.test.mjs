import { test } from "node:test";
import assert from "node:assert/strict";
import { cartTotal, cartSummary } from "../src/cart.mjs";

test("cartTotal sums lines", () => {
  assert.equal(cartTotal([{ price: "2.00", qty: 2 }, { price: "1.50", qty: 1 }]), "5.50");
});

test("cartSummary counts items", () => {
  assert.equal(cartSummary([{ price: "1,000.00", qty: 3 }]), "3 items, total 3000.00");
});
