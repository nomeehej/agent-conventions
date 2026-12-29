// test/orders/orders-form.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then, When } from "@test/_fixture/scenario";

test("주문을 등록하면 목록 맨 위에 그 주문이 표시됩니다", async ({ page }) => {
	Given("주문 목록을 열었습니다");
	await page.goto("/orders");

	// [!code ++]
	When("상품과 수량을 넣어 주문을 등록합니다");
	await page.getByRole("link", { name: "주문 등록", exact: true }).click();
	await page.getByLabel("상품").fill("사과");
	await page.getByLabel("수량").fill("3");
	await page.getByRole("button", { name: "저장", exact: true }).click();

	Then("목록 맨 위에 그 주문이 표시됩니다");
	await expect(page.getByRole("table", { name: "주문 목록" }).getByRole("row").nth(1)).toContainText("사과");
});
