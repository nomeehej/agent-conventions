// test/orders/orders.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Then, When } from "@test/_fixture/scenario";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 주문 화면 smoke 테스트의 상수
//
// deployed_order_id  배포 환경에 미리 준비된 읽기 전용 주문의 ID입니다.
//
// @constraint  세션도 배포 환경에 미리 준비되어 있어야 합니다.
// @constraint  baseURL은 검증할 배포 산출물의 주소입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const deployed_order_id = "order-1";

// [!code ++]
test("주문 화면에 진입하면 대표 목록을 조회합니다", { tag: "@smoke" }, async ({ page }) => {
	When("주문 화면에 진입합니다");
	await page.goto("/orders");

	Then("화면 제목과 주문 order-1이 표시됩니다");
	await expect(page.getByRole("heading", { name: "주문", exact: true })).toBeVisible();
	await expect(page.getByRole("table", { name: "주문 목록" }).getByRole("cell", { name: deployed_order_id, exact: true })).toBeVisible();
});
