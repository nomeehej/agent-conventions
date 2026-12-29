// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { Given, Then, When } from "@test/_fixture/scenario";
import { signIn } from "@test/_fixture/sign-in";

import { createApp } from "@/app";

let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	app = createApp(await createTestDatabase());
});

// [!code error]
test.each([0, -1, 1.5, 1001, 100_000])("수량 %s는 400입니다", async (quantity) => {
	Given("kim이 로그인했습니다");
	const cookie = await signIn(app, "kim");

	When(`수량이 ${quantity}인 주문을 만듭니다`);
	const response = await app.request("/orders", {
		method: "POST",
		headers: { "content-type": "application/json", cookie },
		body: JSON.stringify({ productId: "product-1", quantity }),
	});

	Then("400을 받습니다");
	expect(response.status).toBe(400);
});
