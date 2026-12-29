// src/module/order/_function/validate-order-cancellation.ts
import dayjs from "dayjs";

import type {Order} from "@/module/order/_type/order";
import type {Actor} from "@/module/session/_type/actor";

const order_cancel_limit_hours = 24;

interface OrderCancellationParams {
	order: Order;
	actor: Actor;
	now: Date;
}

// [!code ++]
export const validateOrderCancellation = (params: OrderCancellationParams) => {
	if (params.order.owner !== params.actor.id) return {status: "not-owner"} as const;
	if (params.order.status === "canceled") return {status: "already-canceled"} as const;
	// 결제한 주문은 취소가 아니라 환불로 받습니다.
	if (params.order.status === "paid") return {status: "already-paid"} as const;

	const limit = dayjs(params.order.placedAt).add(order_cancel_limit_hours, "hour");

	if (dayjs(params.now).isAfter(limit)) return {status: "too-late"} as const;

	return {status: "accepted"} as const;
};
