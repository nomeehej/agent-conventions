// [!code ++]
// page/orders/_type/summary-snapshot.ts

// [!code ++]
interface SummarySnapshot {
	rows: OrderRow[];
	filters: OrderFilters;
}

// [!code ++]
const summarySnapshot: SummarySnapshot = responseOrderSummarySuspense.data;
