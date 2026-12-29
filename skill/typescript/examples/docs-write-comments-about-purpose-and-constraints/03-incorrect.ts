export const buildOrderSaveRequest = (draft: OrderDraft): OrderSaveRequest => ({
	// [!code error]
	// 2026-10-07에 서버가 정수로만 받게 되어 반올림을 추가했습니다.
	quantity: Math.round(draft.quantity),
	// [!code error]
	// 서버가 200자에서 자릅니다(2026-10-14).
	memo: draft.memo.slice(0, order_memo_limit),
});
