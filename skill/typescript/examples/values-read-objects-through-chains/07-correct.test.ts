import { expect, test } from "@playwright/test";

import { Then, When } from "@test/_fixture/scenario";

test("제목이 표시됩니다", async ({ page }) => {
	When("주문 목록에 진입합니다");
	await page.goto("/orders");

	Then("목록 제목이 표시됩니다");
	await expect(page.getByRole("heading", { name: "주문 목록" })).toBeVisible();
});
