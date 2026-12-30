// page/orders/_function/build-order-summary.ts

export const buildOrderSummary = (params: BuildOrderSummaryParams): OrderSummaryContent => {
	return {
		metrics: buildComparisonRows(params),
		statusGroups: buildStatusGroups(params),
		stockCount: buildStockCard(params),
	};
};
