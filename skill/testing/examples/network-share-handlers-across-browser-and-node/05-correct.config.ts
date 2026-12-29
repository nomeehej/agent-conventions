// playwright.config.ts
import { defineConfig } from "@playwright/test";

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
		// mock 모드의 앱을 테스트 빌드로 띄우는 명령입니다.
		command: "npm run preview:test",
		url: "http://localhost:5175",
	},
});
