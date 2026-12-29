// test/reports/reports.integration.spec.ts
import { Then, When } from "@test/_fixture/scenario";
import { expect, test } from "@test/_fixture/test";

const ranges = [
	{ start: "2026-03-01", end: "2026-01-01" },
	{ start: "2026-04-01", end: "2026-02-01" },
	{ start: "2026-05-01", end: "2026-03-01" },
];

for (const range of ranges) {
	test(`뒤집힌 기간 ${range.start}를 보정합니다`, async ({ page }) => {
		When("뒤집힌 기간이 있는 URL로 보고서 화면에 진입합니다");
		await page.goto(`/reports?startDate=${range.start}&endDate=${range.end}`);

		Then("시작일과 종료일이 제 순서로 표시됩니다");
		await expect(page.getByLabel("시작일")).toHaveValue(range.end);
		await expect(page.getByLabel("종료일")).toHaveValue(range.start);
	});
}
