import test from "node:test";
import assert from "node:assert/strict";
import { getFarmerImpactMetrics } from "./farmerMetrics.js";

test("summarizes completed revenue, promo-age egg units, and non-cancelled buyers", () => {
  const metrics = getFarmerImpactMetrics([
    {
      order_status: "PAID",
      total_amount: "110.50",
      buyer_id: 7,
      created_at: "2026-04-15 09:00:00",
      items: [
        { batch_id: 1, harvest_date: "2026-04-05", quantity: 3 },
        { batch_id: 2, harvest_date: "2026-04-06", quantity: 8 },
      ],
    },
    {
      order_status: "DELIVERED",
      total_amount: 50,
      buyer_id: "7",
      created_at: "2026-04-19 10:00:00",
      items: [{ batch_id: 3, harvest_date: "2026-04-05", quantity: 2 }],
    },
    {
      order_status: "PENDING",
      total_amount: 20,
      buyer_id: 8,
      created_at: "2026-04-19 10:00:00",
      items: [{ batch_id: 4, harvest_date: "2026-04-05", quantity: 5 }],
    },
    {
      order_status: "CANCELLED",
      total_amount: 70,
      buyer_id: 9,
      created_at: "2026-04-19 10:00:00",
      items: [{ batch_id: 5, harvest_date: "2026-04-05", quantity: 7 }],
    },
  ]);

  assert.deepEqual(metrics, {
    completedRevenue: 160.5,
    completedOrders: 2,
    rescuedDiscountEggUnits: 5,
    uniqueBuyers: 2,
  });
});

test("counts only batches sold at ages 10 through 14 days", () => {
  const metrics = getFarmerImpactMetrics([{
    order_status: "PAID",
    total_amount: 100,
    buyer_id: 1,
    created_at: "2026-04-20",
    items: [
      { batch_id: 1, harvest_date: "2026-04-11", quantity: 1 },
      { batch_id: 2, harvest_date: "2026-04-10", quantity: 2 },
      { batch_id: 3, harvest_date: "2026-04-06", quantity: 3 },
      { batch_id: 4, harvest_date: "2026-04-05", quantity: 4 },
      { batch_id: 5, harvest_date: "invalid", quantity: 99 },
      { batch_id: null, harvest_date: "2026-04-05", quantity: 99 },
    ],
  }]);

  assert.equal(metrics.rescuedDiscountEggUnits, 5);
});
