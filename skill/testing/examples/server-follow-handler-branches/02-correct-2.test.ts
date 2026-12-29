// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { saveTestOrder } from "@test/_fixture/save-test-order";
import { Given, Then, When } from "@test/_fixture/scenario";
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
test("수량이 범위를 벗어난 주문은 400입니다", async () => {
	Given("kim이 로그인했습니다");
	const cookie = await signIn(app, "kim");

	When("수량이 0인 주문을 만듭니다");
	const response = await app.request("/orders", {
		method: "POST",
		headers: { "content-type": "application/json", cookie },
		body: JSON.stringify({ productId: "product-1", quantity: 0 }),
	});

	Then("400을 받고, 주문은 만들어지지 않습니다");
	expect(response.status).toBe(400);
	const list = await app.request("/orders", { headers: { cookie } });
	expect(orderListSchema.parse(await list.json()).orders).toStrictEqual([]);
});

// [!code ++]
test("남의 주문은 취소할 수 없습니다", async () => {
	Given("kim이 주문했고, kim과 lee가 로그인했습니다");
	await saveTestOrder(database, { id: "order-1", owner: "kim", status: "placed" });
	const ownerCookie = await signIn(app, "kim");
	const otherCookie = await signIn(app, "lee");

	When("lee가 kim의 주문을 취소합니다");
	const response = await app.request("/orders/order-1", { method: "DELETE", headers: { cookie: otherCookie } });

	Then("403을 받고, kim의 주문은 그대로 남아 있습니다");
	expect(response.status).toBe(403);
	const read = await app.request("/orders/order-1", { headers: { cookie: ownerCookie } });
	expect(orderSchema.parse(await read.json()).status).toBe("placed");
});
