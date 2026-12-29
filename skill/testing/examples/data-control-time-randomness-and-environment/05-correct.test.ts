// test/reports/reports.integration.spec.ts
import { expect, test } from "@playwright/test";
import dayjs from "dayjs";

import { Given, Then, When } from "@test/_fixture/scenario";

const scenario_clock = {
	instant: "2026-03-01T12:00:00+09:00",
	date: "2026-03-01",
} as const;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트의 브라우저 설정
//
// @caution    서비스 워커에서 처리된 요청은 page.route로 변경할 수 없으므로, 서비스 워커를 차단합니다.
// @exception  공유 핸들러의 목록이 없는 프로젝트이므로, 테스트에서 응답을 직접 지정합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
test.use({ serviceWorkers: "block", timezoneId: "Asia/Seoul" });

test("응답과 화면이 같은 기준 날짜를 사용합니다", async ({ page }) => {
	Given("브라우저 시각과 조회 응답이 같은 기준 날짜를 씁니다");
	await page.clock.setFixedTime(dayjs(scenario_clock.instant).toDate());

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
