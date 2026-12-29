// test/orders/orders.integration.spec.ts
import { Given, Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

test("빈 주문 목록에 안내가 표시됩니다", async ({ page }) => {
	Given("주문 화면을 열었습니다");
	await page.goto("/orders");

	When("빈 목록 안내를 DOM에 직접 넣습니다");
	// [!code error]
	await page.getByRole("main").evaluate((element) => {
		element.innerHTML = '<p role="status">주문이 없습니다</p>';
	});

	Then("빈 목록 안내가 표시됩니다");
	await expect(page.getByRole("status")).toHaveText("주문이 없습니다");
});
