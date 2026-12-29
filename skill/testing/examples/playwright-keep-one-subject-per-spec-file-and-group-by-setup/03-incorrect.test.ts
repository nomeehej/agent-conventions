// test/orders/orders-filter.integration.spec.ts
import { Given, Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

// [!code error]
test.describe("주문 필터", () => {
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

	test.describe("좁은 창", () => {
		test.use({ viewport: { width: 390, height: 844 } });

		test("필터 버튼을 누르면 상태 필터가 표시됩니다", async ({ page }) => {
			Given("좁은 창에서 주문 목록을 열었습니다");
			await page.goto("/orders");

			When("필터 버튼을 누릅니다");
			await page.getByRole("button", { name: "필터", exact: true }).click();

			Then("상태 필터가 표시됩니다");
			await expect(
				page.getByRole("combobox", { name: "상태", exact: true }),
			).toBeVisible();
		});
	});
});
