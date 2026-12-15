// test/fold/fold.e2e.spec.ts
import { expect, test } from "@test/_fixture/test";

test("접힌 구역의 제목을 누르면 내용이 펼쳐진다", async ({ page }) => {
	// GIVEN 접힌 구역이 있는 주문 화면
	// [!code error]
	await page.goto("/orders/order-1");

	// WHEN 구역 제목 클릭
	await page.getByRole("button", { name: "배송 정보" }).click();

	// THEN 펼쳐진 내용
	await expect(page.getByRole("region", { name: "배송 정보" })).toBeVisible();
});
