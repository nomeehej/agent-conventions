// test/orders/orders-sort.integration.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then, When } from "@test/_fixture/scenario";

test("금액 헤더를 누를 때마다 오름차순, 내림차순, 정렬 없음 순으로 바뀝니다", async ({ page }) => {
	Given("정렬이 없는 주문 목록을 열었습니다");
	await page.goto("/orders");

	When("금액 헤더를 누릅니다");
	await page.getByRole("button", { name: "금액", exact: true }).click();

	Then("오름차순으로 바뀝니다");
	await expect(page).toHaveURL(/sort=amount&order=asc/);

	// [!code error]
	When("금액 헤더를 한 번 더 누릅니다");
	await page.getByRole("button", { name: "금액", exact: true }).click();

	// [!code error]
	Then("내림차순으로 바뀝니다");
	await expect(page).toHaveURL(/sort=amount&order=desc/);

	// [!code error]
	When("금액 헤더를 한 번 더 누릅니다");
	await page.getByRole("button", { name: "금액", exact: true }).click();

	// [!code error]
	Then("정렬이 없어집니다");
	await expect(page).not.toHaveURL(/sort=/);
});
