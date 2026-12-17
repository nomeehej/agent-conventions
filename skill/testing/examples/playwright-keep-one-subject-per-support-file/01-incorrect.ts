// test/_fixture/helpers.ts
import type { Page } from "@playwright/test";

// [!code error]
export const reportRow = (page: Page, reportName: string) => page
	.getByRole("table", { name: "보고서 목록" })
	.getByRole("row")
	.filter({ hasText: reportName });

export const periodFilter = (page: Page) => page.getByRole("combobox", { name: "기간", exact: true });

// [!code error]
export const selectDate = async (page: Page, label: string, day: string) => {
	await page.getByRole("button", { name: label, exact: true }).click();
	await page
		.getByRole("dialog", { name: label })
		.getByRole("gridcell", { name: day, exact: true })
		.click();
};
