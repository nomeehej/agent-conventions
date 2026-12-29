// [!code ++]
// 예외: GET /orders의 P, C, D 코드를 화면 상태로 바꾸는 API 계약이라 조회표를 씁니다.
const order_status_by_api_code = {
	P: "pending",
	C: "completed",
	D: "cancelled",
} as const satisfies Record<OrderStatusCode, OrderStatus>;
