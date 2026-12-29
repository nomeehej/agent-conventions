// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { signIn } from "@test/_fixture/sign-in";

import { createApp } from "@/app";
import { orderListSchema } from "@/module/order/order.schema";

let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	// [!code ++]
	app = createApp(await createTestDatabase());
});

test("주문이 없으면 빈 목록을 돌려준다", async () => {
	// GIVEN 로그인한 요청
	const cookie = await signIn(app, "kim");

	// WHEN 주문 목록 조회
	const response = await app.request("/orders", { headers: { cookie } });

	// THEN 200과 빈 목록
	expect(response.status).toBe(200);
	const body: unknown = await response.json();
	orderListSchema.parse(body);
	expect(body).toStrictEqual({ orders: [] });
});
