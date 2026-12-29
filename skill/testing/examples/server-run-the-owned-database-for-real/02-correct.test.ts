// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { saveTestOrder } from "@test/_fixture/save-test-order";
import { Given, Then, When } from "@test/_fixture/scenario";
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

test("결제한 주문만 돌려줍니다", async () => {
	Given("kim에게 결제한 주문과 취소한 주문이 하나씩 있고, kim이 로그인했습니다");
	// [!code ++]
	await saveTestOrder(database, { id: "order-1", owner: "kim", status: "paid" });
	await saveTestOrder(database, { id: "order-2", owner: "kim", status: "canceled" });
	const cookie = await signIn(app, "kim");

	When("결제한 주문만 조회합니다");
	const response = await app.request("/orders?status=paid", { headers: { cookie } });

	Then("결제한 주문 하나를 받습니다");
	const body: unknown = await response.json();
	orderListSchema.parse(body);
	expect(body).toStrictEqual({ orders: [{ id: "order-1", status: "paid" }] });
});
