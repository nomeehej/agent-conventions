// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then, When } from "@test/_fixture/scenario";

test("수량은 소수 두 자리로 표시됩니다", async ({ page }) => {
	Given("주문 등록 화면을 열었습니다");
	await page.goto("/orders/new");

	When("수량에 1234를 입력합니다");
	await page.getByLabel("수량").fill("1234");

	Then("수량이 1,234.00으로 표시됩니다");
	await expect(page.getByRole("status")).toHaveText("1,234.00");
});
