// test/reports/reports.integration.spec.ts
import { Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

test("뒤집힌 URL 기간이 입력란에 보정돼 표시됩니다", async ({ page }) => {
	When("뒤집힌 기간이 있는 URL로 보고서 화면에 진입합니다");
	await page.goto("/reports?startDate=2026-03-01&endDate=2026-01-01");

	Then("시작일과 종료일이 제 순서로 표시됩니다");
	// [!code ++]
	await expect(page.getByLabel("시작일")).toHaveValue("2026-01-01");
	await expect(page.getByLabel("종료일")).toHaveValue("2026-03-01");
});
