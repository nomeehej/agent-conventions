// test/orders/orders.integration.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then, When } from "@test/_fixture/scenario";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트의 브라우저 설정
//
// @caution  서비스 워커에서 처리된 요청은 page.route로 변경할 수 없으므로, 서비스 워커를 차단합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
test.use({ serviceWorkers: "block" });

test("빈 주문 목록에 안내가 표시됩니다", async ({ page }) => {
	Given("서버가 빈 주문 목록을 응답합니다");
	// [!code ++]
	await page.route("**/api/orders", async (route) => {
		await route.fulfill({ json: { items: [], total: 0 } });
	});

	When("주문 화면에 진입합니다");
	await page.goto("/orders");

	Then("빈 목록 안내가 표시됩니다");
	await expect(page.getByRole("status")).toHaveText("주문이 없습니다");
});
