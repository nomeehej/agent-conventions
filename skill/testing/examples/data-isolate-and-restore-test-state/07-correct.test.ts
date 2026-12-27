// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

test("다른 사용자가 주문을 취소하면 열어 둔 목록의 상태가 바뀐다", async ({ browser, page }) => {
	// GIVEN 주문 목록을 연 사용자와 따로 로그인한 관리자
	await page.goto("/orders");
	const managerContext = await browser.newContext({
		baseURL: "https://app.example.test",
		storageState: "test/_fixture/session/manager.json",
	});
	try {
		// WHEN 관리자의 주문 취소
		const managerPage = await managerContext.newPage();
		await managerPage.goto("/orders/order-1");
		await managerPage.getByRole("button", { name: "주문 취소", exact: true }).click();

		// THEN 먼저 열어 둔 목록에 표시된 취소 상태
		await expect(page.getByRole("row", { name: "order-1" })).toContainText("취소됨");
	} finally {
		// [!code ++]
		await managerContext.close();
	}
});
