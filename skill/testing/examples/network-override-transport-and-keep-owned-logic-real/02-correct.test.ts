// test/orders/orders.integration.spec.ts
import { Given, Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

import { createGetOrdersStatus200 } from "@/service/__kubb/mock/orders/get-orders";
import { getOrdersHandler } from "@/service/__kubb/msw/orders/get-orders-handler";
import { mockOrders } from "@/service/mock/mock-orders";

test("빈 주문 목록에 안내가 표시됩니다", async ({ mockApi, page }) => {
	Given("서버가 빈 주문 목록을 응답합니다");
	// [!code ++]
	mockApi.use(getOrdersHandler(createGetOrdersStatus200({ ...mockOrders(), items: [], total: 0 })));

	When("주문 화면에 진입합니다");
	await page.goto("/orders");

	Then("빈 목록 안내가 표시됩니다");
	await expect(page.getByRole("status")).toHaveText("주문이 없습니다");
});
