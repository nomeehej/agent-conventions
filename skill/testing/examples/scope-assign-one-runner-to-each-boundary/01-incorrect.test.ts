// test/fold/fold.e2e.spec.ts
import { Given, Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

test("접힌 구역의 제목을 누르면 내용이 펼쳐집니다", async ({ page }) => {
	Given("배송 정보 구역이 접힌 주문 화면을 열었습니다");
	// [!code error]
	await page.goto("/orders/order-1");

	When("구역 제목을 누릅니다");
	await page.getByRole("button", { name: "배송 정보" }).click();

	Then("배송 정보의 내용이 표시됩니다");
	await expect(page.getByRole("region", { name: "배송 정보" })).toBeVisible();
});
