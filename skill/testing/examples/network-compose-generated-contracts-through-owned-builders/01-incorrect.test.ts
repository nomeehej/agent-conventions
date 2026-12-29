// test/orders/orders.integration.spec.ts
import { http, HttpResponse } from "msw";

import { Given, Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

test("기본 주문 목록의 수량을 표시합니다", async ({ mockApi, page }) => {
	Given("서버가 수량이 1234인 주문 하나를 응답합니다");
	// [!code error]
	mockApi.use(http.get("*/api/orders", () => {
		return HttpResponse.json({ items: [{ id: "order-1", quantity: 1234 }], total: 1 });
	}));

	When("주문 화면에 진입합니다");
	await page.goto("/orders");

	Then("수량이 1,234.00으로 표시됩니다");
	await expect(page.getByRole("cell", { name: "1,234.00", exact: true })).toBeVisible();
});
