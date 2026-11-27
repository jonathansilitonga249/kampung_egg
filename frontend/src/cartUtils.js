export function getRemainingCartStock(cart, product, batch) {
  const productId = String(product.product_id);
  const productQuantityInCart = cart
    .filter((line) => String(line.product_id) === productId)
    .reduce((total, line) => total + Number(line.quantity), 0);
  const productRemaining = Math.max(
    0,
    Number(product.stock_quantity ?? product.available_quantity) - productQuantityInCart,
  );
  if (!batch) return productRemaining;

  const batchQuantityInCart = cart
    .filter((line) => String(line.product_id) === productId && String(line.batch_id) === String(batch.batch_id))
    .reduce((total, line) => total + Number(line.quantity), 0);
  return Math.min(productRemaining, Math.max(0, Number(batch.current_quantity) - batchQuantityInCart));
}

export function groupCartLinesByFarm(lines) {
  return Array.from(lines.reduce((groups, line) => {
    const key = String(line.farm_id ?? line.farm_name ?? "unknown-farm");
    const group = groups.get(key) || { farm_id: line.farm_id, farm_name: line.farm_name, lines: [] };
    group.lines.push(line);
    groups.set(key, group);
    return groups;
  }, new Map()).values());
}
