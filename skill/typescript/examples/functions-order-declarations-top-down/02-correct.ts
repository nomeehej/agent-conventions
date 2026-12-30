// page/orders/_function/build-summary-row.ts

export interface BuildSummaryRowParams {
	item: OrderSummaryItem;
	emptyLabel: string;
}

// [!code ++]
export const buildSummaryRow = (params: BuildSummaryRowParams): SummaryRow => ({
// [!code ++]
	id: params.item.id,
// [!code ++]
	label: params.item.name.trim() || params.emptyLabel,
// [!code ++]
});
