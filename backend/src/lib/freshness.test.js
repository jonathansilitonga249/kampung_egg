import test from "node:test";
import assert from "node:assert/strict";
import { getBatchStateForAge, getFreshness, getSellableBatch } from "./freshness.js";

const today = new Date("2026-11-25T12:00:00.000Z");

test("classifies freshness at each boundary", () => {
  assert.equal(getFreshness("2026-11-25", today).status, "FRESH");
  assert.equal(getFreshness("2026-11-16", today).status, "FRESH");
  assert.equal(getFreshness("2026-11-15", today).status, "DISCOUNTED");
  assert.equal(getFreshness("2026-11-11", today).status, "DISCOUNTED");
  assert.equal(getFreshness("2026-11-10", today).status, "EXPIRED");
  assert.equal(getFreshness("2026-11-26", today).status, "FUTURE");
});

test("applies batch discount only during promo window", () => {
  const promo = getSellableBatch({ harvest_date: "2026-11-15", discount_rate: 20 }, 3000, today);
  const fresh = getSellableBatch({ harvest_date: "2026-11-25", discount_rate: 20 }, 3000, today);
  assert.equal(promo.unit_price, 2400);
  assert.equal(fresh.unit_price, 3000);
});

test("uses database-calculated batch age when available", () => {
  const expired = getSellableBatch({
    harvest_date: "2026-11-15",
    age_days: 15,
    discount_rate: 20,
  }, 3000, today);
  assert.equal(expired.status, "EXPIRED");
  assert.equal(expired.ageDays, 15);
});

test("normalizes persisted batch discount by freshness age", () => {
  assert.deepEqual(getBatchStateForAge(9, 20), { ageDays: 9, status: "FRESH", discount_rate: 0 });
  assert.deepEqual(getBatchStateForAge(10, 0), { ageDays: 10, status: "DISCOUNTED", discount_rate: 15 });
  assert.deepEqual(getBatchStateForAge(14, 25), { ageDays: 14, status: "DISCOUNTED", discount_rate: 25 });
  assert.deepEqual(getBatchStateForAge(15, 25), { ageDays: 15, status: "EXPIRED", discount_rate: 25 });
});
