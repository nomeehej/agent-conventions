// page/orders/_function/group-orders-by-status.ts

export const groupOrdersByStatus = (rows: OrderRow[]): SummaryStatusGroup[] => {
// [!code ++]
	const buildStatusGroup = (status: OrderStatus, title: string): SummaryStatusGroup => {
		const statusRows = rows.filter((row) => row.status === status);
		return {
			id: status,
			title,
			description: `${statusRows.length}건`,
			total: String(sumBy(statusRows, (row) => row.total)),
			rows: statusRows.map((row) => ({id: row.id, label: row.name, value: row.total})),
		};
	};

// [!code ++]
	return [buildStatusGroup("paid", "결제"), buildStatusGroup("cancelled", "취소")];
};
