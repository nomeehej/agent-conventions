// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test, vi } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { signIn } from "@test/_fixture/sign-in";

import { createApp } from "@/app";
import { orderListSchema } from "@/module/order/order.schema";

// [!code error]
vi.mock("@/module/order/_query/load-orders", () => ({
	loadOrders: vi.fn().mockResolvedValue([{ id: "order-1", status: "paid" }]),
}));

let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	app = createApp(await createTestDatabase());
});

test("결제한 주문만 돌려준다", async () => {
	// GIVEN 로그인한 요청
	const cookie = await signIn(app, "kim");

	// WHEN 결제한 주문 조회
	const response = await app.request("/orders?status=paid", { headers: { cookie } });

	// THEN 대체한 조회 함수가 돌려준 주문
	const body: unknown = await response.json();
	orderListSchema.parse(body);
	expect(body).toStrictEqual({ orders: [{ id: "order-1", status: "paid" }] });
});
