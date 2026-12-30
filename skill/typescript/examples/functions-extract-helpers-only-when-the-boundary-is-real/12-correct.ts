// page/orders/_function/build-order-status-metric.ts

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 상태의 요약 행 변환
//
// @desc        주문의 취소 여부와 마감 임박 여부에 따라 상태 문구를 정하며, 요약 행을 반환합니다.
// @constraint  취소된 주문은 마감이 임박한 경우에도 취소로 표시됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const buildOrderStatusMetric = (row: OrderRow): SummaryMetric => {
// [!code ++]
	const getStatusLabel = (): StatusLabel => {
		if (row.isCancelled) return "취소";
		if (row.isDueSoon) return "임박";

		return "진행";
	};

	return {id: row.id, label: row.name, value: getStatusLabel()};
};
