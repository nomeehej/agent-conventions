// test/orders/orders-table.integration.spec.ts
import { expect, test } from "@test/_fixture/test";

// [!code error]
test("좁은 창에서도 주문 표가 가로로 넘치지 않는다", async ({ page }) => {
	// GIVEN 폭이 좁은 창
	await page.setViewportSize({ width: 1024, height: 768 });

	// WHEN 주문 화면 진입
	await page.goto("/orders");

	// THEN 표의 내용 폭이 보이는 폭 이하
	const table = page.getByRole("table", { name: "주문 목록" });
	await expect.poll(() => table.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
});
