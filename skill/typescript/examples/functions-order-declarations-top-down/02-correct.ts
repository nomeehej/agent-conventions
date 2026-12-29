// page/orders/_function/to-summary-rows.ts

export interface ToSummaryRowsParams {
	response: OrderSummaryResponse;
	emptyLabel: string;
}

// [!code ++]
export const toSummaryRows = (params: ToSummaryRowsParams): SummaryRow[] => {
// [!code ++]
	return params.response.items.map((item) => ({id: item.id, label: item.name.trim() || params.emptyLabel}));
// [!code ++]
};
