import { test } from "node:test";
import assert from "node:assert/strict";
import { cartTotal } from "../src/cart.mjs";

test("cartTotal sums lines", () => {
  assert.equal(cartTotal([{ price: "2.00", qty: 2 }, { price: "1.50", qty: 1 }]), "5.50");
});
