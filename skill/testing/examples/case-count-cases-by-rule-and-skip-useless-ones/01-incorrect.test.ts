// test/order/order-list.integration.spec.ts
import { Given, Then } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

import { formatOrderCount } from "@/util/order/format-order-count";

// [!code error]
for (const theme of ["light", "dark"]) {
	for (const count of [0, 1, 2, 999, 1000]) {
		test(`${theme} 테마에서 주문 ${count}건의 건수 표시가 맞습니다`, async ({ page }) => {
			Given(`주문이 ${count}건인 주문 목록을 열었습니다`);
			await page.goto(`/orders?theme=${theme}&count=${count}`);

			Then("건수 표시가 주문 수에 맞습니다");
			await expect(page.getByTestId("order-count")).toHaveText(formatOrderCount(count));
		});
	}
}
