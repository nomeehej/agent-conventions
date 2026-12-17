// test/_fixture/date-picker.ts
import type { Page } from "@playwright/test";

// [!code ++]
export const selectDate = async (page: Page, label: string, day: string) => {
	await page.getByRole("button", { name: label, exact: true }).click();
	await page
		.getByRole("dialog", { name: label })
		.getByRole("gridcell", { name: day, exact: true })
		.click();
};
