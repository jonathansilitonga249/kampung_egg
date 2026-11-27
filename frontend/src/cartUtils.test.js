import test from "node:test";
import assert from "node:assert/strict";
import { getRemainingCartStock, groupCartLinesByFarm } from "./cartUtils.js";

test("limits additional quantities by product stock across batches and selected batch stock", () => {
  const cart = [
    { product_id: 7, batch_id: 11, quantity: 4 },
    { product_id: 7, batch_id: 12, quantity: 3 },
  ];

  assert.equal(getRemainingCartStock(cart, { product_id: 7, stock_quantity: 12 }, { batch_id: 11, current_quantity: 8 }), 4);
  assert.equal(getRemainingCartStock(cart, { product_id: 7, stock_quantity: 12 }, { batch_id: 13, current_quantity: 20 }), 5);
  assert.equal(getRemainingCartStock(cart, { product_id: 7, stock_quantity: 8 }, null), 1);
});

test("groups cart lines by farm while preserving lines and store order", () => {
  const lines = [
    { farm_id: 1, farm_name: "Farm A", key: "a" },
    { farm_id: 2, farm_name: "Farm B", key: "b" },
    { farm_id: 1, farm_name: "Farm A", key: "c" },
  ];
  const groups = groupCartLinesByFarm(lines);

  assert.deepEqual(groups.map(({ farm_id, farm_name, lines: groupedLines }) => ({
    farm_id, farm_name, keys: groupedLines.map((line) => line.key),
  })), [
    { farm_id: 1, farm_name: "Farm A", keys: ["a", "c"] },
    { farm_id: 2, farm_name: "Farm B", keys: ["b"] },
  ]);
});
