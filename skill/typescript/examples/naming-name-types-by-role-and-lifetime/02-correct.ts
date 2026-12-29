// [!code ++]
// page/orders/_type/summary-snapshot.ts
// [!code ++]
// 폴더 이름이 이미 orders이므로 파일 이름에 다시 쓰지 않습니다.

// [!code ++]
interface SummarySnapshot {
	rows: OrderRow[];
	filters: OrderFilters;
}

// [!code ++]
const summarySnapshot: SummarySnapshot = responseOrderSummarySuspense.data;
