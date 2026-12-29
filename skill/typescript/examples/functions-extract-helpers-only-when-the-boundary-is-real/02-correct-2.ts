// page/orders/_function/build-order-summary.ts

// ----------------------------------------------------------------------------------------
// 주문 요약 영역의 표시 데이터
//
// 재고 카드는 재고 수량이 있을 때만 만듭니다.
// ----------------------------------------------------------------------------------------
export const buildOrderSummary = (params: BuildOrderSummaryParams): OrderSummaryContent => {
	// ----------------------------------------------------------------------------------------
	// 비교 행
	//
	// 선택한 기간 기준으로 갱신되는 수치입니다.
	// ----------------------------------------------------------------------------------------
	const metrics = [
		{id: "orderAmount", label: "주문 금액", value: formatAmount(params.orderSummary.orderAmount)},
		{id: "orderCount", label: "주문 건수", value: params.orderSummary.orderCount},
	];

	// ----------------------------------------------------------------------------------------
	// 상태 그룹
	//
	// 설명이 비면 그룹 제목만 보입니다.
	// ----------------------------------------------------------------------------------------
	const statusGroups = [
		{
			id: "product-status",
			title: "상품 상태",
			description: params.orderSummary.statusDescription,
			total: formatAmount(params.orderSummary.totalAmount),
			rows: metrics,
		},
	];

	// ----------------------------------------------------------------------------------------
	// 재고 수량
	//
	// 값이 없으면 undefined를 그대로 전달합니다.
	// ----------------------------------------------------------------------------------------
	return {metrics, statusGroups, stockCount: params.stockCount};
};
