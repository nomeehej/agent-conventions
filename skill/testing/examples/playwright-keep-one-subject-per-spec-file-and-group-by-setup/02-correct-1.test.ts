// test/orders/orders-filter.integration.spec.ts
import { expect, test } from "@test/_fixture/test";

// [!code ++]
test("상태를 선택하면 주소에 그 상태가 남는다", async ({ page }) => {
	// GIVEN 주문 목록
	await page.goto("/orders");

	// WHEN 상태 필터에서 결제 완료 선택
	await page
		.getByRole("combobox", { name: "상태", exact: true })
		.selectOption({ label: "결제 완료" });

	// THEN 주소의 상태 값
	await expect(page).toHaveURL("/orders?status=paid");
});
