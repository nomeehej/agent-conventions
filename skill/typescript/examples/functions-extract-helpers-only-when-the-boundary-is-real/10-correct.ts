// page/orders/_function/to-order-status-metric.ts

export const toOrderStatusMetric = (row: OrderRow): SummaryMetric => {
// [!code ++]
	const toStatusLabel = (): StatusLabel => {
		// 취소한 주문은 임박해도 취소로 보입니다.
		if (row.isCancelled) return "취소";
		if (row.isDueSoon) return "임박";

		return "진행";
	};

	return {id: row.id, label: row.name, value: toStatusLabel()};
};
