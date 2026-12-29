// .storybook/vite.config.ts
import {fileURLToPath} from "node:url";
import {defineConfig} from "vite";

// ----------------------------------------------------------------------------------------
// Storybook 전용 vite 설정
//
// 부품 렌더에 필요한 별칭만 사용합니다.
//
//   envPrefix
//      env 값 중에서는 STORYBOOK_ 값만 빌드에 들어갑니다.
//      정하지 않으면 코드가 참조하는 VITE_ 값도 공유하는 정적 빌드에 들어갑니다.
// ----------------------------------------------------------------------------------------
export default defineConfig({
	// [!code ++]
	envPrefix: "STORYBOOK_",
	resolve: {alias: {"@": fileURLToPath(new URL("../src", import.meta.url))}},
});
