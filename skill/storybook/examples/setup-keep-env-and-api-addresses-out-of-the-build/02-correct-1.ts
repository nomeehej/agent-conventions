// .storybook/vite.config.ts
import {fileURLToPath} from "node:url";
import {defineConfig} from "vite";

// -----------------------------------------------------------------------------------------------------------------------------------------
// Storybook의 Vite 설정
//
// envPrefix  지정하지 않은 경우, 코드에서 참조하는 VITE_ 환경 변수의 값이 공유용 정적 빌드에 포함됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export default defineConfig({
	// [!code ++]
	envPrefix: "STORYBOOK_",
	resolve: {alias: {"@": fileURLToPath(new URL("../src", import.meta.url))}},
});
