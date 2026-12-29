// page/orders/_function/build-order-summary.ts

export const buildOrderSummary = (params: BuildOrderSummaryParams): OrderSummaryContent => {
	const metrics = [
		{id: "orderAmount", label: "주문 금액", value: formatAmount(params.orderSummary.orderAmount)},
		{id: "orderCount", label: "주문 건수", value: params.orderSummary.orderCount},
	];

	const statusGroups = [
		{
			id: "product-status",
			title: "상품 상태",
			description: params.orderSummary.statusDescription,
			total: formatAmount(params.orderSummary.totalAmount),
			rows: metrics,
		},
	];

	return {metrics, statusGroups, stockCount: params.stockCount};
};
