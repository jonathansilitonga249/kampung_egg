import test from "node:test";
import assert from "node:assert/strict";
import { canTransitionOrder } from "./orderStatus.js";

const pendingOrder = { buyer_id: 7, farmer_user_id: 2, order_status: "PENDING" };

test("buyers can cancel only their own pending orders", () => {
  assert.equal(canTransitionOrder("BUYER", 7, pendingOrder, "CANCELLED"), true);
  assert.equal(canTransitionOrder("BUYER", 8, pendingOrder, "CANCELLED"), false);
  assert.equal(canTransitionOrder("BUYER", 7, { ...pendingOrder, order_status: "PAID" }, "CANCELLED"), false);
});

test("farmers can confirm and complete orders for their farm only", () => {
  assert.equal(canTransitionOrder("FARMER", 2, pendingOrder, "PAID"), true);
  assert.equal(canTransitionOrder("FARMER", 2, { ...pendingOrder, order_status: "PAID" }, "DELIVERED"), true);
  assert.equal(canTransitionOrder("FARMER", 3, pendingOrder, "PAID"), false);
  assert.equal(canTransitionOrder("FARMER", 2, pendingOrder, "DELIVERED"), false);
});
