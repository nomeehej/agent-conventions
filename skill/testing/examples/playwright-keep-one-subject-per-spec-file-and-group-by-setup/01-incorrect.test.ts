// test/orders/orders.integration.spec.ts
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
});

// [!code error]
test.describe("주문 등록", () => {
	test("저장하면 완료 안내가 표시된다", async ({ page }) => {
		// GIVEN 주문 등록 모달이 열린 화면
		await page.goto("/orders/new");

		// WHEN 주문 저장
		await page
			.getByRole("dialog", { name: "주문 등록" })
			.getByRole("button", { name: "저장", exact: true })
			.click();

		// THEN 저장 완료 안내
		await expect(page.getByRole("status")).toHaveText("저장했습니다");
	});
});
