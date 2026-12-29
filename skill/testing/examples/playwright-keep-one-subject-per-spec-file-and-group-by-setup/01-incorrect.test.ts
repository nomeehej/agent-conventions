// test/orders/orders.integration.spec.ts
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
});

// [!code error]
test.describe("주문 등록", () => {
	test("저장하면 완료 안내가 표시됩니다", async ({ page }) => {
		Given("주문 등록 모달을 열었습니다");
		await page.goto("/orders/new");

		When("주문을 저장합니다");
		await page
			.getByRole("dialog", { name: "주문 등록" })
			.getByRole("button", { name: "저장", exact: true })
			.click();

		Then("저장 완료 안내가 표시됩니다");
		await expect(page.getByRole("status")).toHaveText("저장했습니다");
	});
});
