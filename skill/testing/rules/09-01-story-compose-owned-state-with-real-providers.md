---
title: Compose Owned State with Real Providers
titleKo: Gallery story는 실제 화면과 provider로 재현할 상태를 구성합니다
impact: HIGH
impactDescription: 화면의 실제 처리 흐름을 유지하면서 상태를 작게 재현합니다
appliesWhen:
  - gallery story export, harness의 provider, 초기 라우트, 프롭스와 콜백 구성을 만들거나 바꿀 때
  - 제외: 부품 옆 `*.stories.tsx`만 바꾸는 경우
tags: testing, story, react
---

## Compose Owned State with Real Providers

**Impact: HIGH (화면의 실제 처리 흐름을 유지하면서 상태를 작게 재현합니다)**

gallery story는 `page`가 소유한 화면 구역의 특정 상태를 만드는 브라우저 지원 코드입니다.
Playwright 문서에서는 gallery 방식을 component testing이라 부릅니다.
이 규칙에서는 gallery 방식을 화면 구역 integration 층으로 봅니다.
실제 컴포넌트와 provider를 사용하고 hook, mapper를 대체해 정답 화면을 만들지 않습니다.
provider는 기본적으로 story가 감쌉니다.
gallery가 이미 제공하는 프로젝트에서만 story에서 빼 중복 설치하지 않습니다.

| 구성 | 책임 |
| --- | --- |
| named export | 기본, 긴 이름, 선택 상태처럼 의미 있는 재현 상태 하나 |
| `props` | `mount`가 넘기는 같은 상태의 값 차이. Node에서 넘길 때 직렬화 가능해야 합니다 |
| router | 실제로 읽는 경로, params, search와 이동에 필요한 경계 |
| provider | 앱과 같은 query, theme, modal 등 실제 문맥 |
| gallery | `window.mount`, `window.unmount` 구현으로 story 발견, 렌더, 갱신과 렌더 실패의 전파 |

상태가 있는 `page` 소유자부터 story를 만듭니다.
`ui`, `widget`의 프롭스와 콜백은 gallery story로 만들지 않습니다.
component 층이 맡기 때문입니다.
서드파티 자체의 속성이나 단순 래퍼를 모두 별도 story로 만들지 않습니다.
구역이 부모의 콜백을 받아야 하면 콜백은 브라우저 story 안에서 만들고 결과를 DOM, URL 등으로 남깁니다.
Node spy나 함수를 `mount`의 `props`로 넘겨 놓고 브라우저에서 실행되리라 가정하지 않습니다.

story 파일은 앱의 production 진입 경로로 가져오지 않고 테스트 gallery에서만 발견합니다.
story 하나에 모든 앱 여정을 붙이지 않고 세션과 라우트 트리 자체가 대상일 때만 범위를 넓힙니다.
Storybook story(`*.stories.tsx`)는 component 층입니다.
gallery story는 화면 구역 integration 층입니다.
서로 가져오지 않고 두 목록을 따로 관리합니다.
파일 형식이 다르기 때문입니다.
같은 상태를 두 층에서 보지 않고 현재 프로젝트의 gallery와 story ID 계약을 유지합니다.

참고: [Playwright 문서: 컴포넌트 테스트의 story와 gallery](https://playwright.dev/docs/test-components#how-it-works),
[Testing Library 문서: custom render](https://testing-library.com/docs/react-testing-library/setup#custom-render).

**Incorrect 1 (실제 화면 대신 기대 문구만 렌더합니다):**

<<< ../examples/story-compose-owned-state-with-real-providers/01-incorrect.story.tsx

**Correct 1 (실제 화면을 앱 provider와 초기 라우트 안에 렌더합니다):**

<<< ../examples/story-compose-owned-state-with-real-providers/02-correct.story.tsx

**Correct (같은 화면에 URL 입력만 바꾼 상태를 프롭스로 받습니다):**

<<< ../examples/story-compose-owned-state-with-real-providers/03-correct.story.tsx
