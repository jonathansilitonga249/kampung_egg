const COMPLETED_STATUSES = new Set(["PAID", "DELIVERED"]);

function utcDay(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ""));
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return Math.floor(date.getTime() / 86400000);
}

export function getFarmerImpactMetrics(orders) {
  const completedOrders = orders.filter((order) => COMPLETED_STATUSES.has(order.order_status));
  const completedRevenue = completedOrders.reduce((total, order) => {
    const amount = Number(order.total_amount);
    return total + (Number.isFinite(amount) ? amount : 0);
  }, 0);
  const rescuedDiscountEggUnits = completedOrders.reduce((total, order) => {
    const orderDay = utcDay(order.created_at);
    if (orderDay === null) return total;

    return total + (order.items || []).reduce((units, item) => {
      if (item.batch_id == null) return units;
      const harvestDay = utcDay(item.harvest_date);
      if (harvestDay === null) return units;
      const ageAtSale = orderDay - harvestDay;
      const quantity = Number(item.quantity);
      return ageAtSale >= 10 && ageAtSale <= 14 && Number.isFinite(quantity) && quantity > 0
        ? units + quantity
        : units;
    }, 0);
  }, 0);
  const uniqueBuyers = new Set(
    orders
      .filter((order) => order.order_status !== "CANCELLED" && order.buyer_id != null)
      .map((order) => String(order.buyer_id)),
  ).size;

  return {
    completedRevenue,
    completedOrders: completedOrders.length,
    rescuedDiscountEggUnits,
    uniqueBuyers,
  };
}
