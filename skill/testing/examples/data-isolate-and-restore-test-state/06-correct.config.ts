// vitest.config.ts
import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		projects: [
			{
				test: {
					name: "unit",
					isolate: false,
					// [!code ++]
					setupFiles: ["./test/_setup/restore-state.ts"],
					include: ["src/**/*.test.ts"],
					exclude: ["src/**/*.isolated.test.ts", "src/**/*.integration.test.ts", "src/**/*.e2e.test.ts"],
				},
			},
			{
				test: {
					// [!code ++]
					name: "unit-isolated",
					include: ["src/**/*.isolated.test.ts"],
				},
			},
		],
	},
});
