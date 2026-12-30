// test/_fixture/date-picker.ts
import type { Page } from "@playwright/test";

// [!code ++]
export const setDay = async (page: Page, day: string) => {
	await page.getByRole("button", { name: "날짜 선택", exact: true }).click();
	await page
		.getByRole("dialog", { name: "날짜 선택" })
		.getByRole("gridcell", { name: day, exact: true })
		.click();
};
