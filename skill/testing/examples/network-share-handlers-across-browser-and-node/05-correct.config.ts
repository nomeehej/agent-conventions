// playwright.config.ts
import { defineConfig } from "@playwright/test";

// -----------------------------------------------------------------------------------------------------------------------------------------
// Playwright의 설정
//
// command  모의 API를 사용하는 앱을 테스트용으로 빌드하고 실행하는 명령입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export default defineConfig({
	projects: [
		{
			name: "e2e",
			testMatch: "**/*.e2e.spec.ts",
			use: { baseURL: "http://localhost:5175" },
		},
		{
			name: "integration",
			testMatch: "**/*.integration.spec.ts",
			// [!code ++]
			use: { baseURL: "http://localhost:5175", serviceWorkers: "block" },
		},
	],
	webServer: {
		command: "npm run preview:test",
		url: "http://localhost:5175",
	},
});
