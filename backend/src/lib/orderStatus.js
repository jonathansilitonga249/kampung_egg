export function canTransitionOrder(role, userId, order, nextStatus) {
  const isBuyer = role === "BUYER" && order.buyer_id === userId;
  const isFarmer = role === "FARMER" && order.farmer_user_id === userId;

  if (isBuyer) return order.order_status === "PENDING" && nextStatus === "CANCELLED";
  if (isFarmer) {
    return (order.order_status === "PENDING" && nextStatus === "PAID") ||
      (order.order_status === "PAID" && nextStatus === "DELIVERED");
  }
  return false;
}
