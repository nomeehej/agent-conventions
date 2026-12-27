---
title: Control Time Randomness and Environment
titleKo: 결과에 영향을 주는 시각, 난수, 실행 환경의 고정
impact: HIGH
impactDescription: 실행 날짜와 실행 위치가 바뀌어도 같은 입력이 같은 결과를 냅니다
appliesWhen:
  - 테스트나 story가 현재 시각, 타이머, 난수를 쓰는 코드를 추가하거나 바꿀 때
  - 러너의 타임존, 로케일, 뷰포트 설정을 바꿀 때
  - 제외: 날짜 리터럴만 함수 인자로 넘기는 경우
  - 제외: 시각 비교의 렌더 환경이나 화면 상태의 대기만 바꾸는 경우
requiresSelected: data-isolate-and-restore-test-state
tags: testing, data
---

## Control Time Randomness and Environment

**Impact: HIGH (실행 날짜와 실행 위치가 바뀌어도 같은 입력이 같은 결과를 냅니다)**

결과에 영향을 주는 시각과 환경을 테스트 입력으로 고정합니다.
날짜 경계는 오프셋이 있는 기준 시각과 표시 타임존을 함께 정하고 모듈이 처음 값을 읽기 전에 적용합니다.
모듈 최상위가 시각을 읽으면 `vi.hoisted`나 setup 파일에서 그 모듈을 가져오기 전에 적용합니다.

### 판단 기준

```mermaid
flowchart LR
	q0{"story에서<br>시각을 읽는가?"} -- 예 --> q3{"라이브러리가<br>Date.now로 읽는가?"} -- 예 --> r4("beforeEach에서<br>spyOn으로 고정")
	q3 -- 아니요 --> r0("sb.mock으로 바꾸고<br>beforeEach에서 값 설정")
	q0 -- 아니요 --> q1{"Vitest에서<br>실행하는가?"} -- 예 --> q4{"타이머를<br>진행하는가?"} -- 예 --> r5("가짜 타이머로<br>진행 후 복구")
	q4 -- 아니요 --> r1("Date만 대체하고<br>종료 후 복구")
	q1 -- 아니요 --> q2{"브라우저 타이머를<br>진행하는가?"} -- 예 --> r2("clock.install 뒤<br>runFor로 진행")
	q2 -- 아니요 --> r3("setFixedTime으로<br>날짜만 고정")
```

| 실행 위치 | 처리 |
| --- | --- |
| Vitest의 현재 날짜 | `Date`만 필요하면 `Date`를 대체하고 종료 후 복구합니다 |
| Vitest의 타이머 | `vi.useFakeTimers()`로 진행하고 종료 후 `vi.useRealTimers()`로 복구합니다 |
| 난수, 생성 ID | 결과에 드러나는 값만 `vi.spyOn`으로 고정하고 종료 후 복구합니다. 드러나지 않으면 그대로 둡니다 |
| 브라우저 날짜 | `page.clock.setFixedTime`으로 고정합니다. 타이머는 그대로 흐릅니다 |
| 브라우저 타이머 | `page.clock.install` 뒤 `runFor`, `fastForward`로 진행합니다 |
| story의 오늘 날짜 | 오늘을 돌려주는 모듈을 `.storybook/preview`에서 `sb.mock`으로 바꾸고 story의 `beforeEach`에서 값을 정합니다 |
| story에서 라이브러리가 읽는 현재 시각 | story의 `beforeEach`에서 `storybook/test`의 `spyOn`으로 `Date.now`를 고정하고 `mockName("")`으로 이름을 비웁니다 |
| Node에서 만드는 브라우저 테스트 응답 | 같은 기준 시각을 생성기에 전달합니다. 브라우저 clock이 Node의 `Date`를 바꾸지는 않습니다 |
| 로케일, 타임존, 뷰포트 | 계약에 영향을 줄 때 러너 설정으로 명시합니다 |

타이머 동작 자체를 검증할 때만 시간을 수동으로 진행합니다.
공유 프로세스의 타임존이나 전역 난수 상태를 병렬 테스트가 서로 바꾸지 않게 합니다.

### 기다리는 시간

제품이 기다리는 시간을 테스트가 그대로 기다리지 않습니다.

| 확인할 내용 | 방법 |
| --- | --- |
| 시간이 지난 뒤의 동작 | 가짜 타이머를 그 시간만큼 진행합니다 |
| 실제로 띄운 프로세스가 기다린 뒤의 동작 | 가짜 타이머가 닿지 않으므로 인자나 설정으로 짧은 시간을 넘깁니다 |
| 시간을 계산하는 규칙(재시도 횟수에 따른 간격 등) | 계산하는 함수의 unit 테스트로 봅니다 |

화면의 상태를 기다리는 방법은 `playwright-wait-for-state-and-register-events-before-actions`가 정합니다.
고정된 시간의 상수를 그대로 다시 적는 사례는 쓰지 않습니다(`case-count-cases-by-rule-and-skip-useless-ones`).
그 시간은 가짜 타이머로 진행한 사례가 확인합니다.

### story의 모듈 mock

제품 코드가 직접 읽는 시각에는 `spyOn`을 쓰지 않고 그 시각을 돌려주는 모듈을 `sb.mock`으로 바꿉니다.
`sb.mock`은 `.storybook/preview`에서만 등록합니다.
`{ spy: true }`로 두면 값을 정하지 않은 story는 원래 구현을 씁니다.

### story의 `Date.now` spy

라이브러리가 `Date.now()`로 읽는 시각은 모듈 mock으로 바꿀 수 없습니다.
이 시각만 story의 `beforeEach`에서 `spyOn`으로 고정합니다.
이 spy는 `mockName("")`으로 이름을 비웁니다.
Storybook은 이름이 있는 spy의 호출을 action으로 기록하고, 그 기록이 `Date.now()`를 읽습니다.
이름이 있으면 spy와 기록이 서로를 끝없이 불러 story가 멈춥니다.

### story mock의 복구

Storybook이 story를 시작할 때 복구하는 대상은 `storybook/test`의 `fn()` mock과 `spyOn`의 spy입니다.
story마다 mock을 복구하는 `afterEach`는 더하지 않습니다.
`Date.now` spy도 Storybook이 다음 story를 시작할 때 복구하므로 정리 함수를 더하지 않습니다.

story가 모듈 mock에 정한 값은 preview의 `beforeEach`에서 `mockReset`으로 되돌립니다.
Storybook은 story를 시작할 때 모듈 mock의 호출 기록만 지우기 때문입니다.

참고: [Playwright 문서: clock으로 시간 고정과 진행](https://playwright.dev/docs/clock),
[Vitest 문서: 날짜 mock과 복구](https://vitest.dev/guide/mocking/dates),
[Martin Fowler: 비결정적 테스트 없애기, 시계 감싸기](https://martinfowler.com/articles/nonDeterminism.html),
[Storybook 문서: 모듈 mock](https://storybook.js.org/docs/writing-stories/mocking-data-and-modules/mocking-modules),
[Storybook 소스: spy 복구](https://github.com/storybookjs/storybook/blob/next/code/core/src/test/spy.ts),
[Storybook 이슈: `Date.now` spy의 재귀](https://github.com/storybookjs/storybook/issues/38135).

**Incorrect 1 (실행하는 날의 날짜를 입력과 기대값에서 함께 읽습니다):**

<<< ../examples/data-control-time-randomness-and-environment/01-incorrect.test.ts

**Correct 1 (Date만 고정하고 종료 시 원래 시간으로 복구합니다):**

<<< ../examples/data-control-time-randomness-and-environment/02-correct.test.ts

**Incorrect 2 (재시도 간격이 지나기를 실제 시간으로 기다립니다):**

<<< ../examples/data-control-time-randomness-and-environment/03-incorrect.test.ts

**Correct 2 (가짜 타이머를 재시도 간격만큼 진행합니다):**

<<< ../examples/data-control-time-randomness-and-environment/04-correct.test.ts

**Correct (브라우저 날짜와 `page.route` 응답에 같은 시나리오 기준 날짜를 전달합니다):**

<<< ../examples/data-control-time-randomness-and-environment/05-correct.test.ts

**Correct (preview가 오늘 날짜 모듈을 `sb.mock`으로 등록하고 되돌리며 story가 값을 정합니다):**

<<< ../examples/data-control-time-randomness-and-environment/06-correct-1.tsx
<<< ../examples/data-control-time-randomness-and-environment/06-correct-2.stories.tsx

**Correct (라이브러리가 `Date.now()`로 읽는 시각을 story의 `beforeEach`가 `spyOn`으로 고정합니다):**

<<< ../examples/data-control-time-randomness-and-environment/07-correct.stories.tsx
