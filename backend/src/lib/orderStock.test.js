import test from "node:test";
import assert from "node:assert/strict";
import { validateRequestedStock } from "./orderStock.js";

test("validates poultry product stock and egg batch stock", () => {
  assert.deepEqual(validateRequestedStock({ requested: 5, productStock: 5 }), { ok: true, available: 5 });
  assert.deepEqual(validateRequestedStock({ requested: 6, productStock: 5 }), {
    ok: false, code: "INSUFFICIENT_PRODUCT_STOCK", available: 5,
  });
  assert.deepEqual(validateRequestedStock({ requested: 4, productStock: 8, batchStock: 3 }), {
    ok: false, code: "INSUFFICIENT_BATCH_STOCK", available: 3,
  });
});

test("accounts for repeated items already requested in the same order", () => {
  assert.deepEqual(validateRequestedStock({
    requested: 3, productStock: 5, batchStock: 4, priorProductQuantity: 2, priorBatchQuantity: 2,
  }), {
    ok: false, code: "INSUFFICIENT_BATCH_STOCK", available: 2,
  });
});
