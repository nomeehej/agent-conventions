// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { saveTestOrder } from "@test/_fixture/save-test-order";
import { signIn } from "@test/_fixture/sign-in";

import type { TestDatabase } from "@test/_fixture/create-test-database";

import { createApp } from "@/app";
import { orderListSchema } from "@/module/order/order.schema";

let database: TestDatabase;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	database = await createTestDatabase();
	app = createApp(database);
});

test("결제한 주문만 돌려준다", async () => {
	// GIVEN kim의 결제한 주문과 취소한 주문, kim의 로그인
	// [!code ++]
	await saveTestOrder(database, { id: "order-1", owner: "kim", status: "paid" });
	await saveTestOrder(database, { id: "order-2", owner: "kim", status: "canceled" });
	const cookie = await signIn(app, "kim");

	// WHEN 결제한 주문 조회
	const response = await app.request("/orders?status=paid", { headers: { cookie } });

	// THEN 결제한 주문 하나
	const body: unknown = await response.json();
	orderListSchema.parse(body);
	expect(body).toStrictEqual({ orders: [{ id: "order-1", status: "paid" }] });
});
