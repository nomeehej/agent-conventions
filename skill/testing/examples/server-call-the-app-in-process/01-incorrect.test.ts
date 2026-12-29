// src/module/order/order.route.integration.test.ts
import { serve } from "@hono/node-server";
import { afterEach, beforeEach, expect, test } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { Given, Then, When } from "@test/_fixture/scenario";
import { signIn } from "@test/_fixture/sign-in";

import { createApp } from "@/app";
import { orderListSchema } from "@/module/order/order.schema";

let app: ReturnType<typeof createApp>;
let server: ReturnType<typeof serve>;

beforeEach(async () => {
	app = createApp(await createTestDatabase());
	// [!code error]
	server = serve({ fetch: app.fetch, port: 4010 });
});

afterEach(() => {
	server.close();
});

test("주문이 없으면 빈 목록을 돌려줍니다", async () => {
	Given("kim이 로그인했습니다");
	const cookie = await signIn(app, "kim");

	When("주문 목록을 조회합니다");
	const response = await fetch("http://localhost:4010/orders", { headers: { cookie } });

	Then("200과 빈 목록을 받습니다");
	expect(response.status).toBe(200);
	const body: unknown = await response.json();
	orderListSchema.parse(body);
	expect(body).toStrictEqual({ orders: [] });
});
