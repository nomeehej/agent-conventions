// test/_fixture/test.ts
import { test as base, expect } from "@playwright/test";
import { createMockRoute } from "@test/_fixture/create-mock-route";

import type { RequestHandler } from "msw";

import { mockHandlers } from "@/service/msw/handlers";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 테스트의 fixture
//
// use  테스트에서 사용할 핸들러를 추가합니다. page.goto보다 먼저 호출해야 첫 조회에 반영됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
interface Fixtures {
	mockApi: {
		use: (...handlers: RequestHandler[]) => void;
	};
}

export { expect };

// -----------------------------------------------------------------------------------------------------------------------------------------
// 모의 API를 사용하는 테스트
//
// @desc     테스트마다 공유 핸들러로 모의 API를 시작하며, 테스트가 종료되면 해제합니다.
// @caution  앞에 있는 핸들러가 먼저 사용되므로, 테스트에서 추가한 핸들러는 공유 핸들러의 앞에 둡니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const test = base.extend<Fixtures>({
	mockApi: [async ({ page }, use) => {
		const handlers: RequestHandler[] = [...mockHandlers];
		const route = createMockRoute(handlers);
		await page.route("**/api/**", route);
		try {
			await use({
				use: (...overrides) => {
					// [!code ++]
					handlers.unshift(...overrides);
				},
			});
		} finally {
			await page.unroute("**/api/**", route);
		}
	}, { auto: true }],
});
