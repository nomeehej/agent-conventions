// service/order/build-order-save-request.ts

// ----------------------------------------------------------------------------------------
// 주문 저장 요청
//
// 2026-10-07에 서버가 수량을 정수로만 받게 되어 반올림을 추가했습니다.
// 배송 메모는 서버가 200자에서 자릅니다(2026-10-14).
// ----------------------------------------------------------------------------------------
export const buildOrderSaveRequest = (draft: OrderDraft): OrderSaveRequest => {
	return {
		quantity: Math.round(draft.quantity),
		memo: draft.memo.slice(0, order_memo_limit),
	};
};
