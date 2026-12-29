export const buildOrderSaveRequest = (draft: OrderDraft): OrderSaveRequest => ({
	// [!code ++]
	// 제약: 서버가 수량을 정수로만 받습니다(백엔드 답변 2026-10-07).
	quantity: Math.round(draft.quantity),
	// [!code ++]
	// 임시: 서버가 200자까지만 받아 여기서 자릅니다. 한도가 늘면 지웁니다(기획 2026-10-14).
	memo: draft.memo.slice(0, order_memo_limit),
});
