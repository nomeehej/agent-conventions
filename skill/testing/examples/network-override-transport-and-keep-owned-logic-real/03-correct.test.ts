// test/orders/orders.integration.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then, When } from "@test/_fixture/scenario";

// service worker가 처리한 요청은 page.route가 가로채지 못하므로 차단합니다.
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
