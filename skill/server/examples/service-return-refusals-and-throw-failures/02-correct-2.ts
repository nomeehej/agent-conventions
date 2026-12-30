// src/module/order/_function/validate-order-quantity-change.ts
import type {Order} from "@/module/order/_type/order";
import type {Actor} from "@/module/session/_type/actor";

interface OrderQuantityChangeParams {
	order: Order;
	actor: Actor;
	quantity: number;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 수량의 변경 가능 여부 확인
//
// @desc        주문의 소유자와 상태에 따라 수량을 변경할 수 있는지 확인하며, 재고의 변동량과 총 금액을 반환합니다.
// @constraint  총 금액은 현재의 가격이 아니라 주문 시점의 단가로 계산합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const validateOrderQuantityChange = (params: OrderQuantityChangeParams) => {
	if (params.order.owner !== params.actor.id) return {status: "not_owner"} as const;
	if (params.order.status !== "placed") return {status: "not_changeable"} as const;

	const price = params.order.total / params.order.quantity;

	return {status: "accepted", stockChange: params.order.quantity - params.quantity, total: price * params.quantity} as const;
};
