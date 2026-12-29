// test/_fixture/orders.ts
import type { Page } from "@playwright/test";

// ----------------------------------------------------------------------------------------
// 주문 화면의 locator
//
// 목록과 상세 spec이 함께 사용합니다.
// ----------------------------------------------------------------------------------------
// [!code ++]
export const orderRow = (page: Page, orderId: string) => page
	.getByRole("table", { name: "주문 목록" })
	.getByRole("row")
	.filter({ hasText: orderId });
