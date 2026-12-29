// src/util/date/normalize-date-range.test.ts
import dayjs from "dayjs";
import { afterEach, expect, test, vi } from "vitest";

import { normalizeDateRange } from "@/util/date/normalize-date-range";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트의 시각 초기화
//
// @constraint  Node의 시간대는 러너를 시작하기 전에 TZ=Asia/Seoul로 지정합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
afterEach(() => {
	vi.useRealTimers();
});

test("빈 기간의 종료일은 오늘입니다", () => {
	// [!code ++]
	vi.useFakeTimers({ toFake: ["Date"] });
	vi.setSystemTime(dayjs("2026-03-01T12:00:00+09:00").toDate());

	const range = normalizeDateRange({ startDate: "", endDate: "" });

	expect(range.endDate).toBe("2026-03-01");
});
