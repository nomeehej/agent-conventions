// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then, When } from "@test/_fixture/scenario";

test("목록에 주문이 표시됩니다", async ({ page }) => {
	When("주문 목록에 진입합니다");
	await page.goto("/orders");

	Then("목록에 주문 order-1이 표시됩니다");
	await expect(page
		.getByRole("table", { name: "주문 목록" })
		.getByRole("row")
		.filter({ hasText: "order-1" })).toBeVisible();
});

test("주문을 누르면 상세로 이동합니다", async ({ page }) => {
	Given("주문 order-1이 있는 목록을 열었습니다");
	await page.goto("/orders");

	When("주문 order-1의 링크를 누릅니다");
	await page
		.getByRole("table", { name: "주문 목록" })
		.getByRole("row")
		.filter({ hasText: "order-1" }).getByRole("link").click();

	Then("그 주문의 상세 주소로 이동합니다");
	await expect(page).toHaveURL(/\/orders\/order-1$/);
});
