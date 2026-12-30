// src/module/order/order.schema.ts
import {z} from "@hono/zod-openapi";

import {coupon_code_length_max} from "@/module/coupon/_constant/coupon";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 결제 요청의 스키마
//
// couponCode    할인에 사용할 쿠폰의 코드입니다. 값이 없는 경우, 쿠폰 없이 결제합니다.
// pointAmount   할인에 사용할 포인트입니다. 1포인트는 1원입니다.
// receiptEmail  영수증을 받을 주소입니다. 값이 없는 경우, 영수증을 보내지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const payOrderSchema = z
	.object({
		// [!code error]
		couponCode: z.string().min(1).max(coupon_code_length_max).optional(),
		// [!code error]
		pointAmount: z.number().int().min(1).optional(),
		// [!code error]
		receiptEmail: z.email().optional(),
	})
	.refine((body) => body.couponCode === undefined || body.pointAmount === undefined, {path: ["pointAmount"]})
	.openapi("PayOrderBody", {example: {couponCode: "WELCOME", receiptEmail: "mina@example.com"}});
