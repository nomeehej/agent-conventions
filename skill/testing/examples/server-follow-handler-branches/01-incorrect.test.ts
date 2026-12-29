// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { signIn } from "@test/_fixture/sign-in";

import { createApp } from "@/app";

let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	app = createApp(await createTestDatabase());
});

// [!code error]
test.each([0, -1, 1.5, 1001, 100_000])("수량 %s는 400이다", async (quantity) => {
	// GIVEN 로그인한 요청
	const cookie = await signIn(app, "kim");

	// WHEN 범위를 벗어난 수량으로 주문 생성
	const response = await app.request("/orders", {
		method: "POST",
		headers: { "content-type": "application/json", cookie },
		body: JSON.stringify({ productId: "product-1", quantity }),
	});

	// THEN 400
	expect(response.status).toBe(400);
});
