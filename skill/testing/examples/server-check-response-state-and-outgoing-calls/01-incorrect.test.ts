// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { saveTestOrder } from "@test/_fixture/save-test-order";
import { Given, Then, When } from "@test/_fixture/scenario";
import { signIn } from "@test/_fixture/sign-in";

import type { TestDatabase } from "@test/_fixture/create-test-database";

import { createApp } from "@/app";

let database: TestDatabase;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	database = await createTestDatabase();
	app = createApp(database);
});

test("주문을 취소합니다", async () => {
	Given("kim이 주문했고, 로그인했습니다");
	await saveTestOrder(database, { id: "order-1", owner: "kim", status: "placed" });
	const cookie = await signIn(app, "kim");

	When("kim이 그 주문을 취소합니다");
	const response = await app.request("/orders/order-1", { method: "DELETE", headers: { cookie } });

	Then("204를 받습니다");
	// [!code error]
	expect(response.status).toBe(204);
});
