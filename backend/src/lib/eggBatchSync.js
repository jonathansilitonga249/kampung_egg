import { isEggCategory } from "./freshness.js";

async function updateBatchFreshness(connection, productId = null) {
  const productFilter = productId === null ? "" : "AND p.product_id = ?";
  const parameters = productId === null ? [] : [productId];
  await connection.execute(
    `UPDATE egg_batches b
     JOIN products p ON p.product_id = b.product_id
     SET
       b.status = CASE
         WHEN DATEDIFF(CURDATE(), b.harvest_date) BETWEEN 0 AND 9 THEN 'FRESH'
         WHEN DATEDIFF(CURDATE(), b.harvest_date) BETWEEN 10 AND 14 THEN 'DISCOUNTED'
         WHEN DATEDIFF(CURDATE(), b.harvest_date) > 14 THEN 'EXPIRED'
         ELSE b.status
       END,
       b.discount_rate = CASE
         WHEN DATEDIFF(CURDATE(), b.harvest_date) BETWEEN 0 AND 9 THEN 0.00
         WHEN DATEDIFF(CURDATE(), b.harvest_date) BETWEEN 10 AND 14
           THEN CASE WHEN COALESCE(b.discount_rate, 0) = 0 THEN 15.00 ELSE b.discount_rate END
         ELSE b.discount_rate
       END,
       b.current_quantity = CASE
         WHEN DATEDIFF(CURDATE(), b.harvest_date) > 14 THEN 0
         ELSE b.current_quantity
       END
     WHERE p.category_id IN (1, 2, 3)
       AND DATEDIFF(CURDATE(), b.harvest_date) >= 0
       ${productFilter}
       AND (
         NOT (b.status <=> CASE
           WHEN DATEDIFF(CURDATE(), b.harvest_date) BETWEEN 0 AND 9 THEN 'FRESH'
           WHEN DATEDIFF(CURDATE(), b.harvest_date) BETWEEN 10 AND 14 THEN 'DISCOUNTED'
           WHEN DATEDIFF(CURDATE(), b.harvest_date) > 14 THEN 'EXPIRED'
           ELSE b.status
         END)
         OR NOT (b.discount_rate <=> CASE
           WHEN DATEDIFF(CURDATE(), b.harvest_date) BETWEEN 0 AND 9 THEN 0.00
           WHEN DATEDIFF(CURDATE(), b.harvest_date) BETWEEN 10 AND 14
             THEN CASE WHEN COALESCE(b.discount_rate, 0) = 0 THEN 15.00 ELSE b.discount_rate END
           ELSE b.discount_rate
         END)
         OR (DATEDIFF(CURDATE(), b.harvest_date) > 14 AND b.current_quantity <> 0)
       )`,
    parameters,
  );
}

async function recalculateEggProductStock(connection, productId = null) {
  const productFilter = productId === null ? "" : "AND p.product_id = ?";
  const parameters = productId === null ? [] : [productId];
  await connection.execute(
    `UPDATE products p
     SET p.stock_quantity = (
       SELECT COALESCE(SUM(batch.current_quantity), 0)
       FROM egg_batches batch WHERE batch.product_id = p.product_id
     )
     WHERE p.category_id IN (1, 2, 3)
       ${productFilter}
       AND p.stock_quantity <> (
         SELECT COALESCE(SUM(batch.current_quantity), 0)
         FROM egg_batches batch WHERE batch.product_id = p.product_id
       )`,
    parameters,
  );
}

export async function syncEggProductBatches(connection, productId) {
  const [rows] = await connection.execute(
    "SELECT category_id FROM products WHERE product_id = ? FOR UPDATE",
    [productId],
  );
  if (!rows.length || !isEggCategory(rows[0].category_id)) return false;

  await updateBatchFreshness(connection, productId);
  await recalculateEggProductStock(connection, productId);
  return true;
}

export async function syncEggBatchFreshness(pool) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute(
      "SELECT product_id FROM products WHERE category_id IN (1, 2, 3) ORDER BY product_id FOR UPDATE",
    );
    await updateBatchFreshness(connection);
    await recalculateEggProductStock(connection);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
