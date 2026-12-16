// test/orders/orders-filter.integration.spec.ts
import { expect, test } from "@test/_fixture/test";

// [!code error]
test.describe("주문 필터", () => {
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

	test.describe("좁은 창", () => {
		test.use({ viewport: { width: 390, height: 844 } });

		test("필터 버튼을 누르면 상태 필터가 표시된다", async ({ page }) => {
			// GIVEN 좁은 창의 주문 목록
			await page.goto("/orders");

			// WHEN 필터 버튼 클릭
			await page.getByRole("button", { name: "필터", exact: true }).click();

			// THEN 상태 필터
			await expect(
				page.getByRole("combobox", { name: "상태", exact: true }),
			).toBeVisible();
		});
	});
});
