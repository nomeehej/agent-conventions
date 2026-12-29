// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then, When } from "@test/_fixture/scenario";

test("다른 사용자가 주문을 취소하면 열어 둔 목록의 상태가 바뀝니다", async ({ browser, page }) => {
	Given("사용자가 주문 목록을 열었고, 관리자가 따로 로그인했습니다");
	await page.goto("/orders");
	const managerContext = await browser.newContext({
		baseURL: "https://app.example.test",
		storageState: "test/_fixture/session/manager.json",
	});
	try {
		When("관리자가 주문을 취소합니다");
		const managerPage = await managerContext.newPage();
		await managerPage.goto("/orders/order-1");
		await managerPage.getByRole("button", { name: "주문 취소", exact: true }).click();

		Then("열어 둔 목록에 취소 상태가 표시됩니다");
		await expect(page.getByRole("row", { name: "order-1" })).toContainText("취소됨");
	} finally {
		// [!code ++]
		await managerContext.close();
	}
});
