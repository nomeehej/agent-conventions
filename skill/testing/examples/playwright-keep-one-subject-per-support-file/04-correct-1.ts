// test/_fixture/orders.ts
import type { Page } from "@playwright/test";

// [!code ++]
export const orderRow = (page: Page, orderId: string) => page
	.getByRole("table", { name: "주문 목록" })
	.getByRole("row")
	.filter({ hasText: orderId });

// [!code ++]
export const statusFilter = (page: Page) => page.getByRole("combobox", { name: "상태", exact: true });
