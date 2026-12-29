// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then, When } from "@test/_fixture/scenario";

test("저장하면 완료 안내가 표시됩니다", async ({ page }) => {
	// [!code ++]
	Given("주문 등록 모달을 열었습니다");
	await page.goto("/orders/new");

	// [!code ++]
	When("주문을 저장합니다");
	await page
		.getByRole("dialog", { name: "주문 등록" })
		.getByRole("button", { name: "저장", exact: true })
		.click();

	// [!code ++]
	Then("저장 완료 안내가 표시됩니다");
	await expect(page.getByRole("status")).toHaveText("저장했습니다");
});
