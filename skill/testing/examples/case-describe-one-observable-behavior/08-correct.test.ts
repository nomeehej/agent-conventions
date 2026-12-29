// test/orders/orders-sort.integration.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then, When } from "@test/_fixture/scenario";

// [!code ++]
test("정렬이 없을 때 금액 헤더를 누르면 오름차순이 됩니다", async ({ page }) => {
	Given("정렬이 없는 주문 목록을 열었습니다");
	await page.goto("/orders");

	When("금액 헤더를 누릅니다");
	await page.getByRole("button", { name: "금액", exact: true }).click();

	Then("오름차순으로 바뀝니다");
	await expect(page).toHaveURL(/sort=amount&order=asc/);
});

// [!code ++]
test("오름차순일 때 금액 헤더를 누르면 내림차순이 됩니다", async ({ page }) => {
	Given("금액 오름차순으로 정렬된 주문 목록을 열었습니다");
	await page.goto("/orders?sort=amount&order=asc");

	When("금액 헤더를 누릅니다");
	await page.getByRole("button", { name: "금액", exact: true }).click();

	Then("내림차순으로 바뀝니다");
	await expect(page).toHaveURL(/sort=amount&order=desc/);
});

// [!code ++]
test("내림차순일 때 금액 헤더를 누르면 정렬이 없어집니다", async ({ page }) => {
	Given("금액 내림차순으로 정렬된 주문 목록을 열었습니다");
	await page.goto("/orders?sort=amount&order=desc");

	When("금액 헤더를 누릅니다");
	await page.getByRole("button", { name: "금액", exact: true }).click();

	Then("정렬이 없어집니다");
	await expect(page).not.toHaveURL(/sort=/);
});
