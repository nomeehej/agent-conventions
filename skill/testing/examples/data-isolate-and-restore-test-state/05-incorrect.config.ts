// vitest.config.ts
import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		// [!code error]
		isolate: false,
		include: ["src/**/*.test.ts"],
	},
});
