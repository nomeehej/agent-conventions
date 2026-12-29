// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Then, When } from "@test/_fixture/scenario";

test("조회가 끝나면 완료 문구가 표시됩니다", async ({ page }) => {
	When("주문 화면에 진입합니다");
	await page.goto("/orders");

	Then("조회 완료 문구가 표시됩니다");
	// [!code ++]
	await expect(page.getByRole("status")).toHaveText("조회했습니다");
});
