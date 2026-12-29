import {Given, Then, When} from "@test/_fixture/scenario";
import {expect, test} from "@test/_fixture/test";

test("배송 정보의 제목을 클릭하면 내용이 표시됩니다", async ({page}) => {
	// [!code ++]
	Given("배송 정보가 접힌 주문 페이지가 열려 있습니다");
	await page.goto("/orders/order-1");

	When("배송 정보의 제목을 클릭합니다");
	await page.getByRole("button", {name: "배송 정보"}).click();

	Then("배송 정보의 내용이 표시됩니다");
	await expect(page.getByRole("region", {name: "배송 정보"})).toBeVisible();
});
