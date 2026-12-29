// src/module/order/_function/validate-order-quantity-change.ts
import type {Order} from "@/module/order/_type/order";
import type {Actor} from "@/module/session/_type/actor";

interface OrderQuantityChangeParams {
	order: Order;
	actor: Actor;
	quantity: number;
}

export const validateOrderQuantityChange = (params: OrderQuantityChangeParams) => {
	if (params.order.owner !== params.actor.id) return {status: "not-owner"} as const;
	if (params.order.status !== "placed") return {status: "not-changeable"} as const;

	// 주문할 때의 단가를 그대로 씁니다. 지금 가격으로 다시 계산하지 않습니다.
	const price = params.order.total / params.order.quantity;

	return {status: "accepted", stockChange: params.order.quantity - params.quantity, total: price * params.quantity} as const;
};
