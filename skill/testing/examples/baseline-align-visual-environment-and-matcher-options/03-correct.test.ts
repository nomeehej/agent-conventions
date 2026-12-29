// test/orders/chart.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then } from "@test/_fixture/scenario";

test("차트 이미지가 기준값과 같습니다", async ({ page }) => {
	Given("고정 데이터로 그린 수량 차트가 렌더를 마쳤습니다");
	await page.goto("/orders/chart");
	const chart = page.getByTestId("quantity-chart");
	await expect(chart).toHaveAttribute("data-state", "ready");

	Then("차트 이미지가 기준값과 같습니다");
	// [!code ++]
	await expect(chart).toHaveScreenshot("quantity-chart.png");
});
