// src/module/order/order.route.integration.test.ts
import { beforeEach, expect, test, vi } from "vitest";

import { createTestDatabase } from "@test/_fixture/create-test-database";
import { Given, Then, When } from "@test/_fixture/scenario";
import { signIn } from "@test/_fixture/sign-in";

import { createApp } from "@/app";
import { orderListSchema } from "@/module/order/order.schema";

// [!code error]
vi.mock("@/module/order/_query/load-orders", () => ({
	loadOrders: vi.fn().mockResolvedValue([{ id: "order-1", status: "paid" }]),
}));

let app: ReturnType<typeof createApp>;

beforeEach(async () => {
	app = createApp(await createTestDatabase());
});

test("결제한 주문만 돌려줍니다", async () => {
	Given("kim이 로그인했습니다");
	const cookie = await signIn(app, "kim");

	When("결제한 주문만 조회합니다");
	const response = await app.request("/orders?status=paid", { headers: { cookie } });

	Then("결제한 주문 하나를 받습니다");
	const body: unknown = await response.json();
	orderListSchema.parse(body);
	expect(body).toStrictEqual({ orders: [{ id: "order-1", status: "paid" }] });
});
