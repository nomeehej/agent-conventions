// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then, When } from "@test/_fixture/scenario";

test("다운로드를 클릭하면 주문 파일을 받습니다", async ({ page }) => {
	Given("주문 목록을 열었습니다");
	await page.goto("/orders");

	When("다운로드 버튼을 누릅니다");
	// [!code ++]
	const pendingDownload = page.waitForEvent("download");
	await page.getByRole("button", { name: "다운로드", exact: true }).click();
	const download = await pendingDownload;

	Then("orders.xlsx 파일을 받습니다");
	expect(download.suggestedFilename()).toBe("orders.xlsx");
});
