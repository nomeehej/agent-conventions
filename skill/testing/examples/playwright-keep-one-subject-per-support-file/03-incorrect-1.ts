// test/_fixture/orders-page.ts
import type { Page } from "@playwright/test";

// [!code error]
export class OrdersPage {
	constructor(private readonly page: Page) {}

	orderRow(orderId: string) {
		return this.page
			.getByRole("table", { name: "주문 목록" })
			.getByRole("row")
			.filter({ hasText: orderId });
	}

	statusFilter() {
		return this.page.getByRole("combobox", { name: "상태", exact: true });
	}
}
