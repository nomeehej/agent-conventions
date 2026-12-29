// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { mailServer } from "@test/_fixture/mail-server";
import { saveTestOrder } from "@test/_fixture/save-test-order";
import { Given, Then, When } from "@test/_fixture/scenario";
import { signIn } from "@test/_fixture/sign-in";

import type { TestDatabase } from "@test/_fixture/create-test-database";

import { createApp } from "@/app";
import { orderSchema } from "@/module/order/order.schema";

let database: TestDatabase;
let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	database = await createTestDatabase();
	app = createApp(database);
});

test("주문을 취소하면 주문의 상태가 바뀌고 취소 메일이 나갑니다", async () => {
	Given("kim이 주문했고, 로그인했습니다");
	await saveTestOrder(database, { id: "order-1", owner: "kim", status: "placed" });
	const cookie = await signIn(app, "kim");

	When("kim이 그 주문을 취소합니다");
	const response = await app.request("/orders/order-1", { method: "DELETE", headers: { cookie } });

	Then("204를 받고, 주문이 취소 상태로 바뀌고, 취소 메일이 하나 나갑니다");
	expect(response.status).toBe(204);
	const read = await app.request("/orders/order-1", { headers: { cookie } });
	// [!code ++]
	expect(orderSchema.parse(await read.json()).status).toBe("canceled");
	// [!code ++]
	expect(mailServer.sent).toStrictEqual([{ to: "kim@example.com", template: "order-canceled" }]);
});
