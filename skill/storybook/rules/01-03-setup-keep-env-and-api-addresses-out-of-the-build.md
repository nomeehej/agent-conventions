---
layer: full
readWhen: Storybook의 vite 설정이나 `storybook` project를 바꾸거나, env 값이 필요하거나 모듈을 대체할 때
---

# Storybook 빌드의 env 값과 API 주소 제외

Storybook 전용 vite 설정(`viteConfigPath`)에는 렌더에 필요한 별칭,
플러그인과 `envPrefix: "STORYBOOK_"`만 두어 앱의 `VITE_` 값을 뺍니다.
Vitest `storybook` project는 루트 vite 설정의 `test.projects`에 둡니다.
API 주소, 프록시, `loadEnv`, 비밀 값은 싣지 않고 모듈 대체는 preview의 `sb.mock`(`{spy: true}`)에서만 합니다.

`framework.options.builder.viteConfigPath`로 가리키지 않으면 Storybook이 루트 `vite.config.ts`를 읽기 때문입니다.
`envPrefix`를 정하지 않으면 코드가 참조하는 `VITE_` 값이 빌드 결과에 그대로 적히기 때문입니다.

## 구성

| 대상 | 처리 |
| --- | --- |
| `@/` 별칭, SVG 같은 렌더 플러그인 | Storybook 전용 vite 설정에 둡니다 |
| `STORYBOOK_`으로 시작하는 env 값 | 내부 주소와 비밀 값을 두지 않습니다. 이 접두사는 설정으로 뺄 수 없습니다. 코드나 `preview-head.html`이 참조하거나 코드가 `import.meta.env`를 통째로 읽으면 빌드 결과에 들어갑니다 |
| `config/env.ts`가 읽는 `VITE_` 값 | 부품이 렌더에 필요로 하면 Storybook 전용 vite 설정의 `define`에 `import.meta.env.VITE_이름`을 가짜 값으로 정합니다. 실제 주소는 쓰지 않습니다 |
| `envDir: false` | env 값을 막는 수단으로 쓰지 않습니다. Storybook이 루트 env 파일을 환경 변수로 올리고 Vite는 `envDir`와 상관없이 환경 변수를 읽습니다 |
| `public`, `staticDirs`의 파일 | 내부 주소와 비밀 값이 든 파일을 두지 않습니다. 빌드 결과에 그대로 복사됩니다 |
| `loadEnv`, API 주소, 프록시 | 싣지 않습니다. `ui`, `widget`은 서버를 부르지 않습니다. 프로젝트 계약이 직접 조회를 정한 부품의 요청에는 story mock API가 답합니다 |
| CLI가 Storybook 전용 vite 설정에 넣은 Vitest `storybook` project | 루트 vite 설정의 `test.projects`로 옮기고 `extends: true`로 루트 설정을 물려받게 합니다. Vitest는 Storybook 전용 vite 설정을 읽지 않습니다. project를 둘 위치는 testing 1.3이 정합니다 |

env 값의 동작은 Storybook 10의 Vite 빌더 기준입니다.
설정을 바꾸면 빌드 결과에서 내부 주소를 검색해 없는지 확인합니다.

## 모듈 대체

모듈 대체는 `.storybook/preview.tsx`의 `sb.mock`에서만 `{spy: true}`로 등록합니다.
그러면 값을 정하지 않은 story는 원래 구현을 씁니다.

- story가 정한 값은 preview의 `beforeEach`에서 되돌립니다(6.4).
- 모듈 경로는 preview 기준 상대 경로에 확장자까지 씁니다. `@/` 별칭은 받지 않습니다.

참고: [Storybook 문서: Vite 설정](https://storybook.js.org/docs/builders/vite#override-the-default-configuration),
[Storybook 문서: 환경 변수](https://storybook.js.org/docs/configure/environment-variables),
[Vite 문서: envPrefix](https://vite.dev/config/shared-options#envprefix),
[Storybook 문서: mock 모듈](https://storybook.js.org/docs/writing-stories/mocking-data-and-modules/mocking-modules).

**Incorrect 1 (`envDir`만 끄고 API 프록시를 Storybook 빌드 설정에 싣습니다):**

```ts
// .storybook/vite.config.ts
import {fileURLToPath} from "node:url";
import {defineConfig} from "vite";

export default defineConfig({
	envDir: false,
	resolve: {alias: {"@": fileURLToPath(new URL("../src", import.meta.url))}},
	server: {proxy: {"/api": "https://admin-api.example.com"}},
});
```

**Correct 1 (Storybook 전용 설정에 `envPrefix`와 별칭만 두고 `main.ts`가 그 파일을 가리킵니다):**

```ts
// .storybook/vite.config.ts
import {fileURLToPath} from "node:url";
import {defineConfig} from "vite";

// -----------------------------------------------------------------------------------------------------------------------------------------
// Storybook의 Vite 설정
//
// envPrefix  지정하지 않은 경우, 코드에서 참조하는 VITE_ 환경 변수의 값이 공유용 정적 빌드에 포함됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export default defineConfig({
	envPrefix: "STORYBOOK_",
	resolve: {alias: {"@": fileURLToPath(new URL("../src", import.meta.url))}},
});
```

```ts
// .storybook/main.ts
import type {StorybookConfig} from "@storybook/react-vite";

const config: StorybookConfig = {
	stories: ["../src/component/**/*.stories.tsx"],
	addons: ["@storybook/addon-designs", "@storybook/addon-vitest", "@storybook/addon-a11y"],
	framework: {
		name: "@storybook/react-vite",
		options: {builder: {viteConfigPath: ".storybook/vite.config.ts"}},
	},
	core: {disableTelemetry: true},
};

export default config;
```

**Correct (모듈 대체는 preview에서 상대 경로로 등록하고 되돌리며 값은 story가 정합니다):**

```tsx
// .storybook/preview.tsx
import type {Preview} from "@storybook/react-vite";
import {mocked, sb} from "storybook/test";

import {AppProviders} from "@/app-providers";
import {getToday} from "@/util/date/get-today";

import "@/style/token.css";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 오늘 날짜의 모의 함수
//
// @constraint  값은 story의 beforeEach에서 지정하며, 지정하지 않은 경우 원래의 함수가 실행됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
sb.mock("../src/util/date/get-today.ts", {spy: true});

// -----------------------------------------------------------------------------------------------------------------------------------------
// 모든 story의 공통 설정
//
// beforeEach  story에서 지정한 값을 초기화합니다. Storybook의 자동 초기화에는 호출 기록만 포함됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const preview: Preview = {
	parameters: {layout: "centered"},
	decorators: [
		(Story) => (
			<AppProviders>
				<Story />
			</AppProviders>
		),
	],
	beforeEach: () => {
		mocked(getToday).mockReset();
	},
};

export default preview;
```
