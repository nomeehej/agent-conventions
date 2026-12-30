// page/orders/_function/build-summary-row.ts
// [!code error]
export const buildSummaryRow = (params: BuildSummaryRowParams): SummaryRow => ({
// [!code error]
	id: params.item.id,
// [!code error]
	label: params.item.name.trim() || params.emptyLabel,
// [!code error]
});

export interface BuildSummaryRowParams {
	item: OrderSummaryItem;
	emptyLabel: string;
}
