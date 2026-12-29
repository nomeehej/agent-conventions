// .storybook/vite.config.ts
import {fileURLToPath} from "node:url";
import {defineConfig} from "vite";

export default defineConfig({
	// 정하지 않으면 코드가 참조하는 VITE_ 값도 공유하는 정적 빌드에 들어갑니다.
	// [!code ++]
	envPrefix: "STORYBOOK_",
	resolve: {alias: {"@": fileURLToPath(new URL("../src", import.meta.url))}},
});
