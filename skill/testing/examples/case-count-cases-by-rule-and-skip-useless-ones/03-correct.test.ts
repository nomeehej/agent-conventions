// test/order/order-list.integration.spec.ts
import { expect, test } from "@test/_fixture/test";

// [!code ++]
test("주문을 상태로 거르면 목록과 건수 표시가 함께 바뀐다", async ({ page }) => {
	// GIVEN 주문 세 건이 있는 주문 목록 화면
	await page.goto("/orders");
	await expect(page.getByRole("list", { name: "주문 목록" }).getByRole("listitem")).toHaveCount(3);
	await expect(page.getByText("주문 3건")).toBeVisible();

	// WHEN 상태를 '배송 중'으로 거르기
	await page.getByRole("combobox", { name: "상태" }).selectOption("배송 중");

	// THEN 거른 결과를 따르는 목록과 건수 표시
	await expect(page.getByRole("list", { name: "주문 목록" }).getByRole("listitem")).toHaveCount(1);
	await expect(page.getByText("주문 1건")).toBeVisible();
});
