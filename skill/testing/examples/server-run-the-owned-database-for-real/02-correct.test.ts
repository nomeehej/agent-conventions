// src/route/order/order.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";

import type { TestDatabase } from "@test/_fixture/create-test-database";

import { createApp } from "@/app";
import { saveOrder } from "@/database/order/save-order";
import { orderListSchema } from "@/route/order/order-schema";

let database: TestDatabase;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	database = await createTestDatabase();
	app = createApp(database);
});

test("결제한 주문만 돌려준다", async () => {
	// GIVEN 결제한 주문 하나와 취소한 주문 하나
	// [!code ++]
	await saveOrder(database, { id: "order-1", status: "paid" });
	await saveOrder(database, { id: "order-2", status: "canceled" });

	// WHEN 결제한 주문 조회
	const response = await app.request("/orders?status=paid");

	// THEN 결제한 주문 하나
	const body: unknown = await response.json();
	orderListSchema.parse(body);
	expect(body).toStrictEqual({ orders: [{ id: "order-1", status: "paid" }] });
});
