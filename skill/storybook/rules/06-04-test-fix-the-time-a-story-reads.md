---
title: Fix the Time a Story Reads
titleKo: story가 읽는 현재 시각의 고정과 복구
impact: HIGH
impactDescription: 실행하는 날이 바뀌어도 story가 같은 모양으로 렌더되고 한 story의 시각이 다음 story에 남지 않습니다
appliesWhen:
  - story나 preview에서 현재 시각을 읽는 부품의 값을 정하거나 되돌릴 때
  - story에서 `Date.now`나 시각을 읽는 모듈을 대체할 때
  - 제외: 날짜를 `args`로만 넘기는 경우
reviewWith: testing/data-control-time-randomness-and-environment
tags: story, test, time
---

## Fix the Time a Story Reads

**Impact: HIGH (실행하는 날이 바뀌어도 story가 같은 모양으로 렌더되고 한 story의 시각이 다음 story에 남지 않습니다)**

부품이 현재 시각을 읽으면 story의 `beforeEach`에서 그 시각을 정합니다.
정하는 방법은 누가 시각을 읽는지에 따라 다릅니다.

### 판단 기준

| 시각을 읽는 코드 | 방법 | 되돌리는 곳 |
| --- | --- | --- |
| 제품 코드 | 시각을 돌려주는 모듈을 `.storybook/preview`에서 `sb.mock`으로 등록하고 story의 `beforeEach`에서 값을 정합니다 | preview의 `beforeEach`에서 `mockReset`을 부릅니다 |
| 라이브러리가 부르는 `Date.now()` | story의 `beforeEach`에서 `storybook/test`의 `spyOn`으로 고정하고 `mockName("")`으로 이름을 비웁니다 | Storybook이 다음 story를 시작할 때 되돌립니다. 정리 함수를 더하지 않습니다 |

제품 코드가 직접 읽는 시각에는 `spyOn`을 쓰지 않습니다.
story 테스트는 Vitest에서 실행되지만 `vi`의 가짜 시간은 쓰지 않습니다.
Storybook 화면에는 Vitest가 없어 story가 렌더되지 않기 때문입니다.
모듈을 등록하는 방법은 `setup-keep-env-and-api-addresses-out-of-the-build`가 정합니다.

### 이름을 비우는 이유

Storybook은 이름이 있는 spy의 호출을 action으로 기록하고, 그 기록이 `Date.now()`를 읽습니다.
이름이 있으면 spy와 기록이 서로를 끝없이 불러 story가 멈춥니다.

### mock의 복구

Storybook이 story를 시작할 때 되돌리는 대상은 `storybook/test`의 `fn()` mock과 `spyOn`의 spy입니다.
모듈 mock은 호출 기록만 지우고 story가 정한 값은 남깁니다.
그래서 모듈 mock의 값만 preview에서 되돌립니다.
story마다 mock을 되돌리는 `afterEach`는 더하지 않습니다.

참고: [Storybook 문서: 모듈
mock](https://storybook.js.org/docs/writing-stories/mocking-data-and-modules/mocking-modules),
[Storybook 소스: spy 복구](https://github.com/storybookjs/storybook/blob/next/code/core/src/test/spy.ts),
[Storybook 이슈: `Date.now` spy의 재귀](https://github.com/storybookjs/storybook/issues/38135).

**Incorrect 1 (실행하는 날의 날짜를 기대값에서도 읽습니다):**

<<< ../examples/test-fix-the-time-a-story-reads/01-incorrect.stories.tsx

**Correct 1 (preview가 오늘 날짜 모듈을 등록하고 되돌리며 story가 값을 정합니다):**

<<< ../examples/test-fix-the-time-a-story-reads/02-correct-1.tsx
<<< ../examples/test-fix-the-time-a-story-reads/02-correct-2.stories.tsx

**Correct (라이브러리가 `Date.now()`로 읽는 시각을 story의 `beforeEach`가 고정합니다):**

<<< ../examples/test-fix-the-time-a-story-reads/03-correct.stories.tsx
