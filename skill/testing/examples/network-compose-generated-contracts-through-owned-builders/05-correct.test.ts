// test/orders/orders.integration.spec.ts
import { Given, Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

import { createGetOrdersStatus500 } from "@/service/__kubb/mock/orders/get-orders";
import { getOrdersHandler, getOrdersHandlerResponse500 } from "@/service/__kubb/msw/orders/get-orders-handler";

test("주문 조회가 실패하면 오류 안내가 표시됩니다", async ({ mockApi, page }) => {
	Given("서버가 주문 조회에만 500으로 응답합니다");
	// [!code ++]
	mockApi.use(getOrdersHandler(() => getOrdersHandlerResponse500(createGetOrdersStatus500({ message: "목록을 불러오지 못했습니다" }))));

	When("주문 화면에 진입합니다");
	await page.goto("/orders");

	Then("오류 안내가 표시됩니다");
	await expect(page.getByRole("alert")).toHaveText("목록을 불러오지 못했습니다");
});
