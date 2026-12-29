// page/orders/_function/build-order-summary.ts

export const buildOrderSummary = (params: BuildOrderSummaryParams): OrderSummaryContent => {
	return {
		metrics: toComparisonRows(params),
		statusGroups: buildStatusGroups(params),
		stockCount: buildStockCard(params),
	};
};
