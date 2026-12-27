// test/reports/reports.integration.spec.ts
import { expect, test } from "@playwright/test";
import dayjs from "dayjs";

const scenario_clock = {
	instant: "2026-03-01T12:00:00+09:00",
	date: "2026-03-01",
} as const;

// service worker가 처리한 요청은 page.route가 가로채지 못하므로 차단한다.
test.use({ serviceWorkers: "block", timezoneId: "Asia/Seoul" });

test("응답과 화면이 같은 기준 날짜를 사용한다", async ({ page }) => {
	// GIVEN 브라우저와 Node가 공유하는 날짜
	await page.clock.setFixedTime(dayjs(scenario_clock.instant).toDate());

	// 공유 handler 목록이 없는 프로젝트라서 응답을 직접 덮어쓴다.
	await page.route("**/api/reports/range", async (route) => {
		await route.fulfill({
			json: { startDate: scenario_clock.date, endDate: scenario_clock.date },
		});
	});

	// WHEN 기간 화면 진입
	await page.goto("/reports");

	// THEN 시나리오 기준 날짜로 표시된 종료일
	await expect(page.getByLabel("종료일")).toHaveValue("2026-03-01");
});
