// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { Given, Then, When } from "@test/_fixture/scenario";
import { signIn } from "@test/_fixture/sign-in";

import { createApp } from "@/app";
import { orderSchema } from "@/module/order/order.schema";

let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	app = createApp(await createTestDatabase());
});

test("주문을 만들면 201과 만든 주문을 돌려줍니다", async () => {
	Given("kim이 로그인했습니다");
	const cookie = await signIn(app, "kim");

	When("주문을 만듭니다");
	const response = await app.request("/orders", {
		method: "POST",
		headers: { "content-type": "application/json", cookie },
		body: JSON.stringify({ productId: "product-1", quantity: 2 }),
	});

	Then("201과 스키마에 맞는 주문을 받습니다");
	expect(response.status).toBe(201);
	const body: unknown = await response.json();
	// [!code ++]
	orderSchema.parse(body);
	// [!code ++]
	expect(body).toStrictEqual({ id: expect.any(String), productId: "product-1", quantity: 2, status: "placed" });
});
