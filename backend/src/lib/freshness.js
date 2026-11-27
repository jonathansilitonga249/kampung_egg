const EGG_CATEGORY_IDS = new Set([1, 2, 3]);

export function getFreshness(harvestDate, now = new Date()) {
  const harvest = new Date(`${String(harvestDate).slice(0, 10)}T00:00:00.000Z`);
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const ageDays = Math.floor((today.getTime() - harvest.getTime()) / 86_400_000);

  return getBatchStateForAge(ageDays);
}

export function getBatchStateForAge(ageDays, requestedDiscountRate = 0) {
  const parsedDiscountRate = Number(requestedDiscountRate || 0);
  const discountRate = Number.isFinite(parsedDiscountRate)
    ? Math.min(100, Math.max(0, parsedDiscountRate))
    : 0;
  if (ageDays < 0) {
    return { ageDays, status: "FUTURE", discount_rate: discountRate };
  }
  if (ageDays <= 9) {
    return { ageDays, status: "FRESH", discount_rate: 0 };
  }
  if (ageDays <= 14) {
    return { ageDays, status: "DISCOUNTED", discount_rate: discountRate || 15 };
  }
  return { ageDays, status: "EXPIRED", discount_rate: discountRate };
}

export function getSellableBatch(batch, productPrice, now = new Date()) {
  const { age_days: databaseAgeDays, ...batchData } = batch;
  const freshness = getBatchStateForAge(
    databaseAgeDays == null
      ? getFreshness(batch.harvest_date, now).ageDays
      : Number(databaseAgeDays),
    batch.discount_rate,
  );
  const discountRate = freshness.discount_rate;
  return {
    ...batchData,
    ...freshness,
    discount_rate: discountRate,
    unit_price:
      freshness.status === "DISCOUNTED"
        ? Number((Number(productPrice) * (1 - discountRate / 100)).toFixed(2))
        : Number(productPrice),
  };
}

export function isEggCategory(categoryId) {
  return EGG_CATEGORY_IDS.has(Number(categoryId));
}
