// test/orders/orders-sort.integration.spec.ts
import { expect, test } from "@playwright/test";

test("금액 헤더를 누를 때마다 오름차순, 내림차순, 정렬 없음 순으로 바뀐다", async ({ page }) => {
	// GIVEN 주문 목록 화면
	await page.goto("/orders");

	// [!code ++]
	await test.step("한 번 누르면 오름차순이 된다", async () => {
		await page.getByRole("button", { name: "금액", exact: true }).click();
		await expect(page).toHaveURL(/sort=amount&order=asc/);
	});

	// [!code ++]
	await test.step("두 번 누르면 내림차순이 된다", async () => {
		await page.getByRole("button", { name: "금액", exact: true }).click();
		await expect(page).toHaveURL(/sort=amount&order=desc/);
	});

	// [!code ++]
	await test.step("세 번 누르면 정렬이 없어진다", async () => {
		await page.getByRole("button", { name: "금액", exact: true }).click();
		await expect(page).not.toHaveURL(/sort=/);
	});
});
