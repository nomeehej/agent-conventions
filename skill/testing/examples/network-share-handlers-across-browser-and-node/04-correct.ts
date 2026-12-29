// test/_fixture/test.ts
import { test as base, expect } from "@playwright/test";
import { createMockRoute } from "@test/_fixture/create-mock-route";

import type { RequestHandler } from "msw";

import { mockHandlers } from "@/service/msw/handlers";

// ----------------------------------------------------------------------------------------
// 사례별 응답 덮어쓰기
//
// 등록한 handler는 공유 handler보다 먼저 해석됩니다.
// ----------------------------------------------------------------------------------------
interface Fixtures {
	mockApi: {
		use: (...handlers: RequestHandler[]) => void;
	};
}

export { expect };

// ----------------------------------------------------------------------------------------
// 공유 handler를 쓰는 test
//
// 테스트마다 공유 handler 목록을 복사하고 끝나면 route를 해제합니다.
// 새 context 사용을 기본값으로 유지합니다.
//
//   mockApi.use
//      `page.goto` 전에 호출합니다.
//      화면을 연 뒤 등록한 handler는 첫 조회에 반영되지 않습니다.
// ----------------------------------------------------------------------------------------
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
