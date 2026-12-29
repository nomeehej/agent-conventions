// test/_fixture/e2e-test.ts
import { test as base, expect } from "@playwright/test";

import type { ConsoleMessage } from "@playwright/test";

import { mock_unhandled_api_prefix } from "@/service/msw/_constant/mock";

interface Fixtures {
	mockApiFailures: undefined;
}

export { expect };

// -----------------------------------------------------------------------------------------------------------------------------------------
// 처리되지 않은 요청을 확인하는 테스트
//
// @desc     처리되지 않은 모의 API 요청이 있는 경우, 테스트가 종료되는 시점에 실패로 처리합니다.
// @caution  브라우저에 저장된 기록은 문서가 교체되면 삭제되므로, 요청의 기록은 Node에 저장합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const test = base.extend<Fixtures>({
	mockApiFailures: [async ({ page }, use) => {
		const unhandled: string[] = [];

		const collectMockError = (message: ConsoleMessage) => {
			if (message.type() === "error" && message.text().startsWith(mock_unhandled_api_prefix)) unhandled.push(message.text());
		};
		page.on("console", collectMockError);
		try {
			await use(undefined);
			// [!code ++]
			expect(unhandled, "미처리 mock API 요청").toStrictEqual([]);
		} finally {
			page.off("console", collectMockError);
		}
	}, { auto: true }],
});
