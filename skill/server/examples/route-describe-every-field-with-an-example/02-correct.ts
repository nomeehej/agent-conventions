// src/module/order/order.schema.ts
import {z} from "@hono/zod-openapi";

import {coupon_code_length_max} from "@/module/coupon/_constant/coupon";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 결제 요청의 스키마
//
// @desc  주문 결제 API의 본문에 사용합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const payOrderSchema = z
	.object({
		couponCode: z.string().min(1).max(coupon_code_length_max).optional().openapi({
			// [!code ++]
			description: "할인에 사용할 쿠폰의 코드. 지정하지 않은 경우, 쿠폰 없이 결제합니다.",
			example: "WELCOME",
		}),
		pointAmount: z.number().int().min(1).optional().openapi({
			// [!code ++]
			description: "할인에 사용할 포인트. 1포인트는 1원입니다.",
			example: 3000,
		}),
		receiptEmail: z.email().optional().openapi({
			// [!code ++]
			description: "영수증을 받을 주소. 지정하지 않은 경우, 영수증을 보내지 않습니다.",
			example: "mina@example.com",
		}),
	})
	.refine((body) => body.couponCode === undefined || body.pointAmount === undefined, {path: ["pointAmount"]})
	.openapi("PayOrderBody", {example: {couponCode: "WELCOME", receiptEmail: "mina@example.com"}});
