import {fileURLToPath} from "node:url";
import {defineConfig} from "vitest/config";

export default defineConfig({
	resolve: {
		alias: {"@test": fileURLToPath(new URL("./test", import.meta.url)), "@": fileURLToPath(new URL("./src", import.meta.url))},
	},
	test: {
		projects: [
			{extends: true, test: {name: "unit", include: ["src/**/*.test.ts"], exclude: ["src/**/*.integration.test.ts"]}},
			{extends: true, test: {name: "integration", include: ["src/**/*.integration.test.ts"]}},
		],
	},
});
