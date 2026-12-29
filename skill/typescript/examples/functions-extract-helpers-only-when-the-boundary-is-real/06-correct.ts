// page/orders/_function/build-order-metrics.ts

export const buildOrderMetrics = (summary: OrderSummary): SummaryMetric[] => {
	return [
// [!code ++]
		{id: "orderAmount", label: "주문 금액", value: summary.orderAmount.value.toFixed(2)},
// [!code ++]
		{id: "totalAmount", label: "총 금액", value: summary.totalAmount.value.toFixed(2)},
	];
};
