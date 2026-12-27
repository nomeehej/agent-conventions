---
title: Keep Env Files and API Addresses Out of the Storybook Build
titleKo: Storybook 빌드의 env 값과 API 주소 제외
impact: HIGH
impactDescription: 공유하는 정적 빌드에 내부 주소가 새지 않고 앱 빌드 설정이 바뀌어도 story 빌드가 깨지지 않습니다
appliesWhen:
  - `.storybook/vite.config.ts`, `viteFinal`, `framework.options.builder` 설정을 추가하거나 바꿀 때
  - `.storybook/preview.tsx`에서 모듈을 대체하거나 story에 env 값, API 주소를 넘기려 할 때
tags: setup, vite, env, mock
---

## Keep Env Files and API Addresses Out of the Storybook Build

**Impact: HIGH (공유하는 정적 빌드에 내부 주소가 새지 않고 앱 빌드 설정이 바뀌어도 story 빌드가 깨지지 않습니다)**

`framework.options.builder.viteConfigPath`로 Storybook 전용 vite 설정을 가리킵니다.
따로 정하지 않으면 Storybook이 루트 `vite.config.ts`를 읽기 때문입니다.
Storybook 전용 vite 설정에는 부품 렌더에 필요한 별칭과 플러그인만 둡니다.
`envPrefix`는 `"STORYBOOK_"` 하나로 두어 앱의 `VITE_` 값을 빌드에서 뺍니다.
정하지 않으면 코드가 참조하는 `VITE_` 값이 빌드 결과에 그대로 적히기 때문입니다.

### 구성

| 대상 | 처리 |
| --- | --- |
| `@/` 별칭, SVG 같은 렌더 플러그인 | Storybook 전용 vite 설정에 둡니다 |
| `STORYBOOK_`으로 시작하는 env 값 | 내부 주소와 비밀 값을 두지 않습니다. 이 접두사는 설정으로 뺄 수 없습니다. 코드나 `preview-head.html`이 참조하거나 코드가 `import.meta.env`를 통째로 읽으면 빌드 결과에 들어갑니다 |
| `config/env.ts`가 읽는 `VITE_` 값 | 부품이 렌더에 필요로 하면 Storybook 전용 vite 설정의 `define`에 `import.meta.env.VITE_이름`을 가짜 값으로 정합니다. 실제 주소는 쓰지 않습니다 |
| `envDir: false` | env 값을 막는 수단으로 쓰지 않습니다. Storybook이 루트 env 파일을 환경 변수로 올리고 Vite는 `envDir`와 상관없이 환경 변수를 읽습니다 |
| `public`, `staticDirs`의 파일 | 내부 주소와 비밀 값이 든 파일을 두지 않습니다. 빌드 결과에 그대로 복사됩니다 |
| `loadEnv`, API 주소, 프록시 | 싣지 않습니다. `ui`, `widget`은 서버를 부르지 않습니다. 프로젝트 계약이 직접 조회를 정한 부품의 요청에는 story mock API가 답합니다 |
| CLI가 Storybook 전용 vite 설정에 넣은 Vitest `storybook` project | 루트 vite 설정의 `test.projects`로 옮기고 `extends: true`로 루트 설정을 물려받게 합니다. Vitest는 Storybook 전용 vite 설정을 읽지 않습니다. project를 둘 위치는 `testing/scope-place-tests-by-owner-and-separate-runner-globs`가 정합니다 |

env 값의 동작은 Storybook 10의 Vite 빌더 기준입니다.
설정을 바꾸면 빌드 결과에서 내부 주소를 검색해 없는지 확인합니다.

### 모듈 대체

모듈 대체는 `.storybook/preview.tsx`의 `sb.mock`에서만 `{spy: true}`로 등록합니다.
그러면 값을 정하지 않은 story는 원래 구현을 씁니다.

- story가 정한 값은 preview의 `beforeEach`에서 되돌립니다(`test-fix-the-time-a-story-reads`).
- 모듈 경로는 preview 기준 상대 경로에 확장자까지 씁니다. `@/` 별칭은 받지 않습니다.

참고: [Storybook 문서: Vite 설정](https://storybook.js.org/docs/builders/vite#override-the-default-configuration),
[Storybook 문서: 환경 변수](https://storybook.js.org/docs/configure/environment-variables),
[Vite 문서: envPrefix](https://vite.dev/config/shared-options#envprefix),
[Storybook 문서: mock 모듈](https://storybook.js.org/docs/writing-stories/mocking-data-and-modules/mocking-modules).

**Incorrect 1 (`envDir`만 끄고 API 프록시를 Storybook 빌드 설정에 싣습니다):**

<<< ../examples/setup-keep-env-and-api-addresses-out-of-the-build/01-incorrect.ts

**Correct 1 (Storybook 전용 설정에 `envPrefix`와 별칭만 두고 `main.ts`가 그 파일을 가리킵니다):**

<<< ../examples/setup-keep-env-and-api-addresses-out-of-the-build/02-correct-1.ts

<<< ../examples/setup-keep-env-and-api-addresses-out-of-the-build/02-correct-2.ts

**Correct (모듈 대체는 preview에서 상대 경로로 등록하고 되돌리며 값은 story가 정합니다):**

<<< ../examples/setup-keep-env-and-api-addresses-out-of-the-build/03-correct.tsx
