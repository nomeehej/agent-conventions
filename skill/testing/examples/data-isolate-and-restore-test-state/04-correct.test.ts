// test/session/session.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then, When } from "@test/_fixture/scenario";

// [!code ++]
test.use({ storageState: { cookies: [], origins: [] } });

test("세션이 없으면 인증 안내가 표시됩니다", async ({ page }) => {
	Given("세션이 없습니다");

	When("주문 화면에 진입합니다");
	await page.goto("/orders");

	Then("인증 안내가 표시됩니다");
	await expect(page.getByRole("alert")).toHaveText("로그인이 필요합니다");
});
