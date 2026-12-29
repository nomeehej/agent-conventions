// page/orders/_function/to-status-label.ts

export const toStatusLabel = (order: OrderRow): StatusLabel => {
	// 취소한 주문은 임박해도 취소로 보입니다.
	if (order.isCancelled) return "취소";
	if (order.isDueSoon) return "임박";

	return "진행";
};
