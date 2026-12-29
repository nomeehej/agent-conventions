// test/order/order-list.integration.spec.ts
import { Given, Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

// [!code ++]
test("주문을 상태로 거르면 목록과 건수 표시가 함께 바뀝니다", async ({ page }) => {
	Given("주문 세 건이 있는 주문 목록을 열었습니다");
	await page.goto("/orders");
	await expect(page.getByRole("list", { name: "주문 목록" }).getByRole("listitem")).toHaveCount(3);
	await expect(page.getByText("주문 3건")).toBeVisible();

	When("상태를 '배송 중'으로 거릅니다");
	await page.getByRole("combobox", { name: "상태" }).selectOption("배송 중");

	Then("목록과 건수 표시가 주문 한 건으로 바뀝니다");
	await expect(page.getByRole("list", { name: "주문 목록" }).getByRole("listitem")).toHaveCount(1);
	await expect(page.getByText("주문 1건")).toBeVisible();
});
