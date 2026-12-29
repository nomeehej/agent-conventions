// src/service/orders.test.ts
import { expect, test } from "vitest";

import { getOrder } from "@/service/orders";

test("없는 주문은 오류로 거부됩니다", async () => {
	const request = getOrder("missing");

	// [!code error]
	await request.catch((error: unknown) => {
		expect(error).toBeDefined();
	});
});
