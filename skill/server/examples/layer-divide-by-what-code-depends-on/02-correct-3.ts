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

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 취소의 가능 여부 확인
//
// @desc        주문의 소유자, 상태, 경과 시간에 따라 취소할 수 있는지 확인하며, 확인 결과를 반환합니다.
// @constraint  결제된 주문은 취소할 수 없으며, 환불로 처리합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
// [!code ++]
export const validateOrderCancellation = (params: OrderCancellationParams) => {
	if (params.order.owner !== params.actor.id) return {status: "not-owner"} as const;
	if (params.order.status === "canceled") return {status: "already-canceled"} as const;
	if (params.order.status === "paid") return {status: "already-paid"} as const;

	const limit = dayjs(params.order.placedAt).add(order_cancel_limit_hours, "hour");
	if (dayjs(params.now).isAfter(limit)) return {status: "too-late"} as const;

	return {status: "accepted"} as const;
};
