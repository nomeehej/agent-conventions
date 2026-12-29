// test/orders/orders-table.integration.spec.ts
import { Given, Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

// [!code ++]
test("좁은 창에서도 주문 표가 가로로 넘치지 않습니다", { tag: "@layout" }, async ({ page }) => {
	Given("창의 폭이 1024px입니다");
	await page.setViewportSize({ width: 1024, height: 768 });

	When("주문 화면에 진입합니다");
	await page.goto("/orders");

	Then("표의 내용이 보이는 폭을 넘지 않습니다");
	const table = page.getByRole("table", { name: "주문 목록" });
	await expect.poll(() => table.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
});
