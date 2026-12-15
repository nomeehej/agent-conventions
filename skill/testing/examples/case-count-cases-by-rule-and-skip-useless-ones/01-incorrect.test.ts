// test/order/order-list.integration.spec.ts
import { expect, test } from "@test/_fixture/test";

import { formatOrderCount } from "@/util/order/format-order-count";

// [!code error]
for (const theme of ["light", "dark"]) {
	for (const count of [0, 1, 2, 999, 1000]) {
		test(`${theme} 테마에서 주문 ${count}건의 건수 표시가 맞다`, async ({ page }) => {
			// GIVEN 주문이 count건인 주문 목록 화면
			await page.goto(`/orders?theme=${theme}&count=${count}`);

			// THEN 건수 표시
			await expect(page.getByTestId("order-count")).toHaveText(formatOrderCount(count));
		});
	}
}
