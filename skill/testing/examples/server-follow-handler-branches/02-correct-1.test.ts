// src/module/order/order.schema.test.ts
import { expect, test } from "vitest";

import { placeOrderSchema } from "@/module/order/order.schema";

// [!code ++]
test.each([
	{ quantity: 0, valid: false },
	{ quantity: 1, valid: true },
	{ quantity: 1.5, valid: false },
	{ quantity: 1000, valid: true },
	{ quantity: 1001, valid: false },
])("수량 $quantity의 검증 결과는 $valid입니다", (input) => {
	const result = placeOrderSchema.safeParse({ productId: "product-1", quantity: input.quantity });

	expect(result.success).toBe(input.valid);
});
