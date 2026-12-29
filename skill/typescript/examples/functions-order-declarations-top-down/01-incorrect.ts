// page/orders/_function/to-summary-rows.ts
// [!code error]
export const toSummaryRows = (params: ToSummaryRowsParams): SummaryRow[] => {
// [!code error]
	return params.response.items.map((item) => ({id: item.id, label: item.name.trim() || params.emptyLabel}));
// [!code error]
};

export interface ToSummaryRowsParams {
	response: OrderSummaryResponse;
	emptyLabel: string;
}
