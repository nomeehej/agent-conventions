// src/route/order/order.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";

import { createApp } from "@/app";
import { orderListSchema } from "@/route/order/order-schema";

let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	// [!code ++]
	app = createApp(await createTestDatabase());
});

test("주문이 없으면 빈 목록을 돌려준다", async () => {
	// WHEN 주문 목록 조회
	const response = await app.request("/orders");

	// THEN 200과 빈 목록
	expect(response.status).toBe(200);
	const body: unknown = await response.json();
	orderListSchema.parse(body);
	expect(body).toStrictEqual({ orders: [] });
});
