// test/orders/orders-filter.integration.spec.ts
// [!code ++]
import { orderRow, statusFilter } from "@test/_fixture/orders";
import { Given, Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

test("상태를 선택하면 그 상태의 주문만 남습니다", async ({ page }) => {
	Given("주문 목록을 열었습니다");
	await page.goto("/orders");

	When("상태 필터에서 결제 완료를 선택합니다");
	await statusFilter(page).selectOption({ label: "결제 완료" });

	Then("목록에 결제 완료 주문만 남습니다");
	await expect(orderRow(page, "order-1")).toBeVisible();
	await expect(orderRow(page, "order-2")).toBeHidden();
});
