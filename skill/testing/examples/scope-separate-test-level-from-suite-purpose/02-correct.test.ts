// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Then, When } from "@test/_fixture/scenario";

// baseURL은 검증할 배포 산출물입니다.
// 세션과 읽기 전용 order-1 데이터는 그 환경에 준비돼 있습니다.
// [!code ++]
test("주문 화면에 진입하면 대표 목록을 조회합니다", { tag: "@smoke" }, async ({ page }) => {
	When("주문 화면에 진입합니다");
	await page.goto("/orders");

	Then("화면 제목과 주문 order-1이 표시됩니다");
	await expect(page.getByRole("heading", { name: "주문", exact: true })).toBeVisible();
	await expect(page.getByRole("table", { name: "주문 목록" }).getByRole("cell", { name: "order-1", exact: true })).toBeVisible();
});
