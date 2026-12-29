// test/reports/reports.integration.spec.ts
import { expect, test } from "@playwright/test";
import dayjs from "dayjs";

import { Given, Then, When } from "@test/_fixture/scenario";

const scenario_clock = {
	instant: "2026-03-01T12:00:00+09:00",
	date: "2026-03-01",
} as const;

// service worker가 처리한 요청은 page.route가 가로채지 못하므로 차단합니다.
test.use({ serviceWorkers: "block", timezoneId: "Asia/Seoul" });

test("응답과 화면이 같은 기준 날짜를 사용합니다", async ({ page }) => {
	Given("브라우저 시각과 조회 응답이 같은 기준 날짜를 씁니다");
	await page.clock.setFixedTime(dayjs(scenario_clock.instant).toDate());

	// 공유 handler 목록이 없는 프로젝트라서 응답을 직접 덮어씁니다.
	await page.route("**/api/reports/range", async (route) => {
		await route.fulfill({
			json: { startDate: scenario_clock.date, endDate: scenario_clock.date },
		});
	});

	When("보고서 화면에 진입합니다");
	await page.goto("/reports");

	Then("종료일이 기준 날짜로 표시됩니다");
	await expect(page.getByLabel("종료일")).toHaveValue("2026-03-01");
});
