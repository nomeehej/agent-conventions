// test/_fixture/reports.ts
import type { Page } from "@playwright/test";

// [!code ++]
export const reportRow = (page: Page, reportName: string) => page
	.getByRole("table", { name: "보고서 목록" })
	.getByRole("row")
	.filter({ hasText: reportName });

export const periodFilter = (page: Page) => page.getByRole("combobox", { name: "기간", exact: true });
