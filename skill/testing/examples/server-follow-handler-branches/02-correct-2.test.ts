// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { saveTestOrder } from "@test/_fixture/save-test-order";
import { signIn } from "@test/_fixture/sign-in";

import type { TestDatabase } from "@test/_fixture/create-test-database";

import { createApp } from "@/app";
import { orderListSchema, orderSchema } from "@/module/order/order.schema";

let database: TestDatabase;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	database = await createTestDatabase();
	app = createApp(database);
});

// [!code ++]
test("수량이 범위를 벗어난 주문은 400이다", async () => {
	// GIVEN 로그인한 요청
	const cookie = await signIn(app, "kim");

	// WHEN 수량 0으로 주문 생성
	const response = await app.request("/orders", {
		method: "POST",
		headers: { "content-type": "application/json", cookie },
		body: JSON.stringify({ productId: "product-1", quantity: 0 }),
	});

	// THEN 400이고 만든 주문이 없음
	expect(response.status).toBe(400);
	const list = await app.request("/orders", { headers: { cookie } });
	expect(orderListSchema.parse(await list.json()).orders).toStrictEqual([]);
});

// [!code ++]
test("남의 주문은 취소하지 못한다", async () => {
	// GIVEN kim의 주문, kim과 lee의 로그인
	await saveTestOrder(database, { id: "order-1", owner: "kim", status: "placed" });
	const ownerCookie = await signIn(app, "kim");
	const otherCookie = await signIn(app, "lee");

	// WHEN lee가 그 주문을 취소
	const response = await app.request("/orders/order-1", { method: "DELETE", headers: { cookie: otherCookie } });

	// THEN 403이고 kim의 주문은 그대로
	expect(response.status).toBe(403);
	const read = await app.request("/orders/order-1", { headers: { cookie: ownerCookie } });
	expect(orderSchema.parse(await read.json()).status).toBe("placed");
});
