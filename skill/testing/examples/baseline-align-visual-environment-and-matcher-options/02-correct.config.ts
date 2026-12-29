// playwright.config.ts
import { defineConfig } from "@playwright/test";

// -----------------------------------------------------------------------------------------------------------------------------------------
// Playwright의 설정
//
// @constraint  이 프로젝트에서는 이미지 Buffer를 expect(buffer).toMatchSnapshot()으로도 비교합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export default defineConfig({
	expect: {
		toHaveScreenshot: { maxDiffPixelRatio: 0.01 },
		// [!code ++]
		toMatchSnapshot: { maxDiffPixelRatio: 0.01 },
	},
	use: { viewport: { width: 1280, height: 720 }, timezoneId: "Asia/Seoul" },
});
