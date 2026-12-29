// test/_fixture/test.ts
import { test as base, expect } from "@playwright/test";
import { createMockRoute } from "@test/_fixture/create-mock-route";

import type { RequestHandler } from "msw";

import { mockHandlers } from "@/service/msw/handlers";

// use는 `page.goto` 전에 부릅니다. 나중에 부르면 첫 조회에 반영되지 않습니다.
interface Fixtures {
	mockApi: {
		use: (...handlers: RequestHandler[]) => void;
	};
}

export { expect };

export const test = base.extend<Fixtures>({
	mockApi: [async ({ page }, use) => {
		const handlers: RequestHandler[] = [...mockHandlers];
		const route = createMockRoute(handlers);
		await page.route("**/api/**", route);
		try {
			await use({
				use: (...overrides) => {
					// 앞에 있는 handler가 먼저 해석되므로 공유 handler보다 앞에 넣습니다.
					// [!code ++]
					handlers.unshift(...overrides);
				},
			});
		} finally {
			await page.unroute("**/api/**", route);
		}
	}, { auto: true }],
});
