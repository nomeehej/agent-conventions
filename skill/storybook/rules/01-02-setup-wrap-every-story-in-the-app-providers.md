---
title: Wrap Every Story in the App Providers from One Preview Decorator
titleKo: 앱 provider를 preview 데코레이터 하나에 배치
impact: HIGH
impactDescription: 테마, 글꼴, 전역 CSS가 앱과 같아 story에서 본 모습이 화면에서 본 모습과 같습니다
appliesWhen:
  - `.storybook/preview.tsx`의 데코레이터, 전역 CSS, `parameters.layout`을 추가하거나 바꿀 때
  - story나 meta에 provider를 감싸는 데코레이터를 넣으려 할 때
tags: setup, preview, providers, decorators
---

## Wrap Every Story in the App Providers from One Preview Decorator

**Impact: HIGH (테마, 글꼴, 전역 CSS가 앱과 같아 story에서 본 모습이 화면에서 본 모습과 같습니다)**

`.storybook/preview.tsx`의 데코레이터 하나가 앱 진입점과 같은 `AppProviders`로 모든 story를 감쌉니다.
전역 CSS와 글꼴도 앱 진입점이 가져오는 파일을 preview에서 한 번 가져옵니다.
story와 meta는 provider를 다시 감싸지 않습니다.
부모 폭과 문맥을 재현하는 데코레이터는 `story-reproduce-parent-context-with-copied-values`가 정합니다.

### 구성

| 설정 | 값 |
| --- | --- |
| 데코레이터 | `AppProviders` 하나. story만 쓰는 테마를 따로 만들지 않습니다 |
| 전역 CSS, 글꼴 | 앱 진입점이 가져오는 파일과 같은 파일입니다 |
| `parameters.layout` | `centered`로 둡니다. meta에서 바꾸는 부품은 아래 판단 기준의 둘입니다 |

### 판단 기준

| 부품 | meta의 `parameters.layout` |
| --- | --- |
| 부모 폭을 채우는 부품 | `padded` |
| 창의 가장자리에 붙는 부품(모달, 옆 패널, 상단 바) | `fullscreen` |

### story용 provider

앱의 provider를 story에서 그대로 쓸 수 없으면 그 provider만 story용으로 바꿉니다.
바꾼 조합은 `.storybook/story-providers.tsx`의 `StoryProviders` 하나에 둡니다.
preview 데코레이터는 `AppProviders` 대신 `StoryProviders`로 감쌉니다.
바꾼 provider마다 이유를 `StoryProviders`의 상자에 `@exception`으로 적습니다.

| 앱의 provider가 하는 일 | story용 provider |
| --- | --- |
| 라우터가 모든 화면을 가져와서 서버를 읽는 코드가 story에 실립니다 | 빈 루트 라우트 하나와 메모리 history로 만든 라우터입니다 |
| query client가 실패한 읽기를 다시 시도해서 오류 상태가 늦게 그려집니다 | 다시 시도하지 않는 client입니다 |
| 전역 오류 경계가 story의 렌더 오류를 잡아 story 테스트에서 감춥니다 | 경계를 끈 라우터입니다 |

story용 provider는 story마다 새로 만듭니다.
그래서 한 story의 캐시와 주소가 다음 story에 남지 않습니다.
테마, 다국어처럼 모습을 정하는 provider는 앱의 provider를 그대로 씁니다.

참고: [Storybook 문서: 전역 데코레이터](https://storybook.js.org/docs/writing-stories/decorators#global-decorators),
[Storybook 문서: story 배치](https://storybook.js.org/docs/configure/story-layout).

**Incorrect 1 (story마다 provider 일부를 따로 감싸 앱과 다른 테마로 렌더합니다):**

<<< ../examples/setup-wrap-every-story-in-the-app-providers/01-incorrect.stories.tsx

**Correct 1 (preview 데코레이터 하나가 앱과 같은 provider와 전역 CSS로 모든 story를 감쌉니다):**

<<< ../examples/setup-wrap-every-story-in-the-app-providers/02-correct.tsx

**Correct (앱의 query client를 story에서 쓸 수 없어 `StoryProviders`가 story용 client로 바꿉니다):**

<<< ../examples/setup-wrap-every-story-in-the-app-providers/03-correct.tsx
