---
layer: brief
---

# 부품 story 수집 경로와 설치할 addon의 제한

`stories`는 `../src/component/**/*.stories.tsx` 하나만 두고 CLI가 만든 예제 story, MDX, 쓰지 않는 addon을 지웁니다.
addon은 `addon-designs`, `addon-vitest`, `addon-a11y` 셋이고 `core.disableTelemetry`는 `true`입니다.
패키지는 모두 `^` 없이 고정하되 `storybook`, `@storybook/react-vite`, 공식 addon은 같은 버전,
CLI가 적은 `playwright: "latest"`는 `@playwright/test`와 같은 버전입니다.

| 설정 | 값 |
| --- | --- |
| `stories` | `../src/component/**/*.stories.tsx`. story는 `ui`, `widget`에만 둡니다 |
| `addons` | `@storybook/addon-designs`(design 링크), `@storybook/addon-vitest`(story 테스트), `@storybook/addon-a11y`(접근성 검사) |
| `core.disableTelemetry` | `true`로 두어 사용 통계를 보내지 않습니다 |
| `storybook`, `@storybook/react-vite`, 공식 addon | 모두 같은 버전을 `^` 없이 적습니다 |
| CLI가 적은 `playwright: "latest"` | `@playwright/test`와 같은 버전으로 고정합니다 |
| CLI가 더한 `@storybook/addon-docs`, `@chromatic-com/storybook`, `@storybook/addon-onboarding` | 지웁니다. 문서 페이지를 두지 않는 이유는 5.1이 정합니다 |

참고: [Storybook 문서: telemetry 끄기](https://storybook.js.org/docs/configure/telemetry),
[Storybook 문서: Vitest addon](https://storybook.js.org/docs/writing-tests/integrations/vitest-addon).

**Incorrect 1 (CLI가 만든 MDX와 예제 경로, 쓰지 않는 addon을 그대로 둡니다):**

```ts
// .storybook/main.ts
import type {StorybookConfig} from "@storybook/react-vite";

const config: StorybookConfig = {
	stories: ["../src/**/*.mdx", "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"],
	addons: [
		"@chromatic-com/storybook",
		"@storybook/addon-vitest",
		"@storybook/addon-a11y",
		"@storybook/addon-docs",
		"@storybook/addon-onboarding",
	],
	framework: "@storybook/react-vite",
};

export default config;
```

**Correct 1 (부품 story만 모으고 쓰는 addon 셋과 telemetry 끄기만 둡니다):**

```ts
// .storybook/main.ts
import type {StorybookConfig} from "@storybook/react-vite";

const config: StorybookConfig = {
	stories: ["../src/component/**/*.stories.tsx"],
	addons: ["@storybook/addon-designs", "@storybook/addon-vitest", "@storybook/addon-a11y"],
	framework: "@storybook/react-vite",
	core: {disableTelemetry: true},
};

export default config;
```

**Incorrect 2 (Storybook 패키지 버전이 범위로 갈리고 CLI가 적은 `latest`가 남습니다):**

```json
{
	"devDependencies": {
		"@playwright/test": "1.63.0",
		"@storybook/addon-a11y": "^10.6.5",
		"@storybook/addon-designs": "^12.0.0",
		"@storybook/addon-vitest": "^10.6.7",
		"@storybook/react-vite": "^10.6.5",
		"playwright": "latest",
		"storybook": "^10.6.5"
	}
}
```

**Correct 2 (Storybook 패키지를 한 버전으로, Playwright를 테스트 러너와 같은 버전으로 고정합니다):**

```json
{
	"devDependencies": {
		"@playwright/test": "1.63.0",
		"@storybook/addon-a11y": "10.6.7",
		"@storybook/addon-designs": "12.0.0",
		"@storybook/addon-vitest": "10.6.7",
		"@storybook/react-vite": "10.6.7",
		"playwright": "1.63.0",
		"storybook": "10.6.7"
	}
}
```
