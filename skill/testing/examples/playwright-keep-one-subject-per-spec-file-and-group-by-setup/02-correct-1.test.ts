// test/orders/orders-filter.integration.spec.ts
import { Given, Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

// [!code ++]
test("상태를 선택하면 주소에 그 상태가 남습니다", async ({ page }) => {
	Given("주문 목록을 열었습니다");
	await page.goto("/orders");

	When("상태 필터에서 결제 완료를 선택합니다");
	await page
		.getByRole("combobox", { name: "상태", exact: true })
		.selectOption({ label: "결제 완료" });

	Then("주소에 결제 완료 상태가 남습니다");
	await expect(page).toHaveURL("/orders?status=paid");
});
