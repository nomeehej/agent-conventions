// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then, When } from "@test/_fixture/scenario";

test("목록의 주문 링크로 상세에 진입합니다", async ({ page }) => {
	Given("주문 목록을 열었습니다");
	await page.goto("/orders");

	When("주문 order-1의 링크를 누릅니다");
	// [!code ++]
	await page.getByRole("link", { name: "주문 order-1", exact: true }).click();

	Then("그 주문의 상세 화면이 표시됩니다");
	await expect(
		page.getByRole("heading", { name: "주문 order-1" }),
	).toBeVisible();
});
