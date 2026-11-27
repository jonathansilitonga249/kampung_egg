export function validateRequestedStock({
  requested,
  productStock,
  batchStock = null,
  priorProductQuantity = 0,
  priorBatchQuantity = 0,
}) {
  const productAvailable = Math.max(0, Number(productStock) - Number(priorProductQuantity));
  const batchAvailable = batchStock === null
    ? productAvailable
    : Math.max(0, Number(batchStock) - Number(priorBatchQuantity));
  const available = Math.min(productAvailable, batchAvailable);

  if (Number(requested) > productAvailable) {
    return { ok: false, code: "INSUFFICIENT_PRODUCT_STOCK", available: productAvailable };
  }
  if (Number(requested) > batchAvailable) {
    return { ok: false, code: "INSUFFICIENT_BATCH_STOCK", available: batchAvailable };
  }
  return { ok: true, available };
}
