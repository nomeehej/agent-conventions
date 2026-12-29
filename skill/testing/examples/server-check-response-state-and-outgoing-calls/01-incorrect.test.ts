// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { saveTestOrder } from "@test/_fixture/save-test-order";
import { signIn } from "@test/_fixture/sign-in";

import type { TestDatabase } from "@test/_fixture/create-test-database";

import { createApp } from "@/app";

let database: TestDatabase;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	database = await createTestDatabase();
	app = createApp(database);
});

test("주문을 취소한다", async () => {
	// GIVEN kim의 주문과 kim의 로그인
	await saveTestOrder(database, { id: "order-1", owner: "kim", status: "placed" });
	const cookie = await signIn(app, "kim");

	// WHEN 주문 취소
	const response = await app.request("/orders/order-1", { method: "DELETE", headers: { cookie } });

	// THEN 204
	// [!code error]
	expect(response.status).toBe(204);
});
