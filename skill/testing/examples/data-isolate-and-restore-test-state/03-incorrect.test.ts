// test/session/session.e2e.spec.ts
import { expect, test } from "@playwright/test";

import { Given, Then, When } from "@test/_fixture/scenario";

test("세션이 없으면 인증 안내가 표시됩니다", async ({ browser }) => {
	Given("세션이 없는 context를 열었습니다");
	const context = await browser.newContext({ baseURL: "https://app.example.test" });

	When("주문 화면에 진입합니다");
	const page = await context.newPage();
	await page.goto("/orders");

	Then("인증 안내가 표시됩니다");
	// [!code error]
	await expect(page.getByRole("alert")).toHaveText("로그인이 필요합니다");
	await context.close();
});
