// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Then, When } from "@test/_fixture/scenario";

test("조회가 끝나면 완료 문구가 표시됩니다", async ({ page }) => {
	When("주문 화면에 진입하고 1초를 기다립니다");
	await page.goto("/orders");
	// [!code error]
	await page.waitForTimeout(1000);

	Then("조회 완료 문구가 표시됩니다");
	expect(await page.getByRole("status").textContent()).toBe("조회했습니다");
});
